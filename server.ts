import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);

// Trust reverse proxy headers so rate limiting & IP resolution work accurately behind Cloud Run.
app.set('trust proxy', 1);

// Capture raw body for Paystack webhook HMAC-SHA512 signature verification.
app.use(
  express.json({
    limit: '1mb',
    verify: (req: Request & { rawBody?: Buffer }, _res: Response, buf: Buffer) => {
      req.rawBody = buf;
    },
  }),
);

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 90,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down and try again.' },
});

app.use('/api', apiLimiter);

// In-memory idempotency store to prevent duplicate webhook processing within a server instance.
// Production multi-instance deployments should persist references in Firestore/Redis transactions.
const processedWebhookReferences = new Set<string>();

const splitItemSchema = z.object({
  productId: z.string().min(1).max(128),
  sellerId: z.string().min(1).max(128),
  sellerName: z.string().min(1).max(120),
  name: z.string().min(1).max(160),
  unit: z.string().min(1).max(40),
  imageUrl: z.string().max(500).default(''),
  price: z.number().finite().positive().max(100_000_000),
  quantity: z.number().int().positive().max(1000),
  deliveryFee: z.number().finite().min(0).max(500_000).optional(),
});

const calculateSplitSchema = z.object({
  commissionRate: z.number().finite().min(0).max(50).default(10),
  defaultDeliveryFee: z.number().finite().min(0).max(500_000).default(2500),
  freeDeliveryThreshold: z.number().finite().min(0).max(100_000_000).default(120000),
  items: z.array(splitItemSchema).min(1).max(50),
});

interface VendorSplit {
  sellerId: string;
  sellerName: string;
  subtotal: number;
  deliveryFee: number;
  grossAmount: number;
  commissionRate: number;
  commissionAmount: number;
  netSellerAmount: number;
  items: {
    productId: string;
    name: string;
    unit: string;
    imageUrl: string;
    price: number;
    quantity: number;
    lineTotal: number;
    commissionAmount: number;
    netSellerAmount: number;
  }[];
}

function computeMultiVendorSplit(input: z.infer<typeof calculateSplitSchema>) {
  const vendorMap = new Map<string, VendorSplit>();
  const rate = input.commissionRate / 100;

  for (const item of input.items) {
    const lineTotal = Math.round(item.price * item.quantity);
    const itemCommission = Math.round(lineTotal * rate);
    const itemNet = lineTotal - itemCommission;

    let group = vendorMap.get(item.sellerId);
    if (!group) {
      group = {
        sellerId: item.sellerId,
        sellerName: item.sellerName,
        subtotal: 0,
        deliveryFee: item.deliveryFee ?? input.defaultDeliveryFee,
        grossAmount: 0,
        commissionRate: input.commissionRate,
        commissionAmount: 0,
        netSellerAmount: 0,
        items: [],
      };
      vendorMap.set(item.sellerId, group);
    }

    group.subtotal += lineTotal;
    group.commissionAmount += itemCommission;
    group.netSellerAmount += itemNet;
    group.items.push({
      productId: item.productId,
      name: item.name,
      unit: item.unit,
      imageUrl: item.imageUrl,
      price: item.price,
      quantity: item.quantity,
      lineTotal,
      commissionAmount: itemCommission,
      netSellerAmount: itemNet,
    });
  }

  const vendorSubOrders = Array.from(vendorMap.values());
  const subtotal = vendorSubOrders.reduce((acc, g) => acc + g.subtotal, 0);
  const qualifiesFreeDelivery =
    input.freeDeliveryThreshold > 0 && subtotal >= input.freeDeliveryThreshold;

  for (const group of vendorSubOrders) {
    if (qualifiesFreeDelivery) {
      group.deliveryFee = 0;
    }
    group.grossAmount = group.subtotal + group.deliveryFee;
  }

  const deliveryFee = vendorSubOrders.reduce((acc, g) => acc + g.deliveryFee, 0);
  const commissionTotal = vendorSubOrders.reduce((acc, g) => acc + g.commissionAmount, 0);
  const sellerNetTotal = vendorSubOrders.reduce((acc, g) => acc + g.netSellerAmount, 0);
  const total = subtotal + deliveryFee;

  return {
    commissionRate: input.commissionRate,
    subtotal,
    deliveryFee,
    total,
    commissionTotal,
    sellerNetTotal,
    qualifiesFreeDelivery,
    vendorSubOrders,
  };
}

function getPaystackSecret(): string {
  return (process.env.PAYSTACK_SECRET_KEY || '').trim();
}

app.get('/api/health', (_req: Request, res: Response) => {
  const secret = getPaystackSecret();
  const mode = !secret
    ? 'unconfigured'
    : secret.startsWith('sk_live_')
      ? 'live'
      : 'test';
  res.json({
    ok: true,
    paystackConfigured: Boolean(secret),
    paystackMode: mode,
  });
});

app.post('/api/orders/calculate-split', (req: Request, res: Response) => {
  const parsed = calculateSplitSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid order items for split calculation.' });
    return;
  }
  const split = computeMultiVendorSplit(parsed.data);
  res.json(split);
});

const initializePaymentSchema = z.object({
  email: z.string().email().max(180),
  amountNaira: z.number().finite().positive().max(100_000_000),
  orderNumber: z.string().min(3).max(40),
  customerName: z.string().min(1).max(120),
  paymentMethod: z.enum(['card', 'bank_transfer', 'paystack']).default('paystack'),
  callbackUrl: z.string().url().optional(),
  metadata: z
    .object({
      orderId: z.string().max(128).optional(),
      vendorCount: z.number().int().positive().max(20).optional(),
    })
    .optional(),
});

app.post('/api/payments/paystack/initialize', async (req: Request, res: Response) => {
  const parsed = initializePaymentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payment initialization payload.' });
    return;
  }

  const secretKey = getPaystackSecret();
  const reference = `FM-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const amountKobo = Math.round(parsed.data.amountNaira * 100);

  if (!secretKey) {
    res.status(200).json({
      mode: 'configuration_required',
      reference,
      amountKobo,
      message:
        'Paystack secret key is not configured on this server. Order has been saved as awaiting payment. Add PAYSTACK_SECRET_KEY in Settings -> Secrets to enable live/sandbox Paystack checkout.',
      requiredEnv: ['PAYSTACK_SECRET_KEY', 'PAYSTACK_WEBHOOK_SECRET'],
    });
    return;
  }

  try {
    const channels =
      parsed.data.paymentMethod === 'card'
        ? ['card']
        : parsed.data.paymentMethod === 'bank_transfer'
          ? ['bank_transfer', 'bank']
          : ['card', 'bank_transfer', 'bank', 'ussd', 'qr'];

    const callbackUrl =
      parsed.data.callbackUrl && parsed.data.callbackUrl.startsWith('https://')
        ? parsed.data.callbackUrl
        : undefined;

    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: parsed.data.email,
        amount: amountKobo,
        currency: 'NGN',
        reference,
        channels,
        callback_url: callbackUrl,
        metadata: {
          order_number: parsed.data.orderNumber,
          customer_name: parsed.data.customerName,
          order_id: parsed.data.metadata?.orderId,
          vendor_count: parsed.data.metadata?.vendorCount,
        },
      }),
    });

    const data = (await response.json()) as {
      status?: boolean;
      message?: string;
      data?: { authorization_url?: string; access_code?: string; reference?: string };
    };

    if (!response.ok || !data.status || !data.data?.reference) {
      res.status(502).json({
        error: data.message || 'Paystack could not initialize this payment.',
      });
      return;
    }

    res.json({
      mode: secretKey.startsWith('sk_live_') ? 'live' : 'test',
      reference: data.data.reference,
      accessCode: data.data.access_code,
      authorizationUrl: data.data.authorization_url,
    });
  } catch (error) {
    console.error('Paystack initialize error:', error);
    res.status(500).json({ error: 'Unable to reach Paystack right now.' });
  }
});

app.get('/api/payments/paystack/verify/:reference', async (req: Request, res: Response) => {
  const reference = String(req.params.reference || '').trim();
  if (!/^[a-zA-Z0-9_\-]{6,100}$/.test(reference)) {
    res.status(400).json({ error: 'Invalid payment reference format.' });
    return;
  }

  const secretKey = getPaystackSecret();
  if (!secretKey) {
    res.status(503).json({
      verified: false,
      status: 'unconfigured',
      error: 'PAYSTACK_SECRET_KEY is not configured on the server.',
    });
    return;
  }

  try {
    const response = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: {
          Authorization: `Bearer ${secretKey}`,
        },
      },
    );

    const payload = (await response.json()) as {
      status?: boolean;
      message?: string;
      data?: {
        status?: string;
        amount?: number;
        currency?: string;
        reference?: string;
        channel?: string;
        paid_at?: string;
      };
    };

    if (!response.ok || !payload.status || !payload.data) {
      res.status(400).json({
        verified: false,
        status: 'failed',
        error: payload.message || 'Payment verification failed.',
      });
      return;
    }

    const isSuccess = payload.data.status === 'success' && payload.data.currency === 'NGN';
    res.json({
      verified: isSuccess,
      status: payload.data.status,
      amountNaira: (payload.data.amount || 0) / 100,
      currency: payload.data.currency,
      reference: payload.data.reference,
      channel: payload.data.channel,
      paidAt: payload.data.paid_at,
    });
  } catch (error) {
    console.error('Paystack verify error:', error);
    res.status(500).json({ verified: false, error: 'Payment verification request failed.' });
  }
});

// Secure HMAC-SHA512 webhook endpoint for Paystack settlement events.
app.post(
  '/api/webhooks/paystack',
  (req: Request & { rawBody?: Buffer }, res: Response) => {
    const webhookSecret = (process.env.PAYSTACK_WEBHOOK_SECRET || getPaystackSecret()).trim();
    if (!webhookSecret) {
      res.status(503).json({ error: 'Webhook secret not configured.' });
      return;
    }

    const signature = req.header('x-paystack-signature') || '';
    const rawBody = req.rawBody;
    if (!signature || !rawBody) {
      res.status(401).json({ error: 'Missing webhook signature.' });
      return;
    }

    const expectedHex = crypto
      .createHmac('sha512', webhookSecret)
      .update(rawBody)
      .digest('hex');

    const sigBuffer = Buffer.from(signature, 'utf8');
    const expectedBuffer = Buffer.from(expectedHex, 'utf8');

    if (
      sigBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(sigBuffer, expectedBuffer)
    ) {
      res.status(401).json({ error: 'Invalid webhook signature.' });
      return;
    }

    const event = req.body as {
      event?: string;
      data?: { reference?: string; amount?: number; status?: string };
    };
    const reference = event.data?.reference || '';
    if (!reference) {
      res.status(400).json({ error: 'Missing transaction reference.' });
      return;
    }

    const idempotencyKey = `${event.event || 'event'}:${reference}`;
    if (processedWebhookReferences.has(idempotencyKey)) {
      res.status(200).json({ received: true, duplicate: true });
      return;
    }

    processedWebhookReferences.add(idempotencyKey);
    console.info('Verified Paystack webhook event:', event.event, reference);
    res.status(200).json({ received: true, event: event.event, reference });
  },
);

const csvRowSchema = z.object({
  rows: z
    .array(
      z.object({
        reference: z.string().max(120),
        type: z.string().max(60),
        sellerName: z.string().max(120),
        amount: z.number().finite(),
        commissionAmount: z.number().finite().default(0),
        netAmount: z.number().finite().default(0),
        status: z.string().max(40),
        date: z.string().max(60),
      }),
    )
    .max(500),
});

function escapeCsvCell(value: string | number): string {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

app.post('/api/reports/transactions-csv', (req: Request, res: Response) => {
  const parsed = csvRowSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid report rows.' });
    return;
  }

  const header = [
    'Reference',
    'Type',
    'Seller',
    'Gross Amount (NGN)',
    'Commission (NGN)',
    'Net Seller Amount (NGN)',
    'Status',
    'Date',
  ].join(',');

  const lines = parsed.data.rows.map((r) =>
    [
      escapeCsvCell(r.reference),
      escapeCsvCell(r.type),
      escapeCsvCell(r.sellerName),
      escapeCsvCell(r.amount),
      escapeCsvCell(r.commissionAmount),
      escapeCsvCell(r.netAmount),
      escapeCsvCell(r.status),
      escapeCsvCell(r.date),
    ].join(','),
  );

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="foodmarket-transactions.csv"');
  res.send([header, ...lines].join('\n'));
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found' });
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('App build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FoodMarket server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
