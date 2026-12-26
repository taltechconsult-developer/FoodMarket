export type UserRole = 'customer' | 'seller' | 'admin';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedAddress {
  id: string;
  ownerId: string;
  label: string;
  recipientName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  instructions?: string;
  isDefault: boolean;
  createdAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
}

export type SellerStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export interface SellerProfile {
  id: string;
  ownerId: string;
  businessName: string;
  slug: string;
  description: string;
  city: string;
  state: string;
  deliveryFee: number;
  deliveryPolicy: string;
  status: SellerStatus;
  rating: number;
  reviewCount: number;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SellerPrivate {
  ownerId: string;
  fullName: string;
  email: string;
  phone: string;
  businessAddress: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  idDocumentType: string;
  idDocumentRef: string;
  updatedAt?: unknown;
}

export type ProductStatus = 'pending' | 'approved' | 'rejected' | 'unavailable';

export interface Product {
  id: string;
  sellerId: string;
  sellerName: string;
  categoryId: string;
  categoryName: string;
  name: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  unit: string;
  minOrderQty: number;
  stock: number;
  bulkMinQty?: number;
  bulkPrice?: number;
  imageUrl: string;
  images?: string[];
  location: string;
  featured?: boolean;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  isSpecialOffer?: boolean;
  rating: number;
  reviewCount: number;
  status: ProductStatus;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  unit: string;
  imageUrl: string;
  price: number;
  quantity: number;
  lineTotal: number;
  commissionAmount: number;
  netSellerAmount: number;
}

export type PaymentMethod = 'card' | 'bank_transfer' | 'paystack';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type OrderStatus = 'pending' | 'confirmed' | 'processing' | 'completed' | 'cancelled' | 'disputed';
export type SubOrderStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'preparing'
  | 'ready'
  | 'dispatched'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  city: string;
  state: string;
  deliveryInstructions?: string;
  deliveryDate?: string;
  deliverySlot?: string;
  subtotal: number;
  deliveryFee: number;
  deliveryZone?: string;
  promoCode?: string;
  discountAmount?: number;
  total: number;
  commissionRate: number;
  commissionTotal: number;
  paymentMethod: PaymentMethod;
  paymentReference: string;
  paymentStatus: PaymentStatus;
  hasPaymentProof?: boolean;
  paymentProofStatus?: 'none' | 'submitted' | 'approved' | 'rejected';
  paymentProofNote?: string;
  senderName?: string;
  senderBank?: string;
  transferRef?: string;
  status: OrderStatus;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type PaymentProofStatus = 'submitted' | 'approved' | 'rejected';

export interface PaymentProof {
  id: string;
  orderId: string;
  orderNumber: string;
  customerId: string;
  imageDataUrl: string;
  fileName?: string;
  senderName?: string;
  senderBank?: string;
  transferRef?: string;
  status: PaymentProofStatus;
  adminNote?: string;
  uploadedAt?: unknown;
  updatedAt?: unknown;
}

export type BulkQuoteStatus = 'new' | 'reviewing' | 'quoted' | 'closed';

export interface BulkQuote {
  id: string;
  quoteNumber: string;
  contactName: string;
  organization?: string;
  phone: string;
  email: string;
  buyerType: 'household' | 'restaurant' | 'corporate' | 'event' | 'reseller';
  preferredDate?: string;
  deliveryArea: string;
  itemsSummary: string;
  notes?: string;
  status: BulkQuoteStatus;
  quotedAmount?: number;
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderTrackingSnapshot {
  id: string;
  orderNumber: string;
  customerId: string;
  firstName?: string;
  city: string;
  state: string;
  deliveryDate?: string;
  deliverySlot?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentProofStatus?: 'none' | 'submitted' | 'approved' | 'rejected';
  orderStatus: OrderStatus;
  vendorCount: number;
  itemCount: number;
  total: number;
  updatedAt?: unknown;
}

export interface SubOrder {
  id: string;
  orderId: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  city: string;
  sellerId: string;
  sellerName: string;
  subtotal: number;
  deliveryFee: number;
  grossAmount: number;
  commissionRate: number;
  commissionAmount: number;
  netSellerAmount: number;
  paymentStatus: 'pending' | 'paid' | 'refunded';
  status: SubOrderStatus;
  items: OrderItemSnapshot[];
  rejectionReason?: string;
  deliveryNote?: string;
  deliveryPin?: string;
  pinVerified?: boolean;
  commissionRecorded: boolean;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TransactionRecord {
  id: string;
  orderId?: string;
  subOrderId?: string;
  sellerId: string;
  sellerName?: string;
  customerId?: string;
  type: 'payment' | 'commission' | 'seller_earning' | 'payout' | 'refund';
  amount: number;
  commissionAmount?: number;
  netAmount?: number;
  reference: string;
  status: 'pending' | 'completed' | 'failed';
  note?: string;
  isDemo?: boolean;
  createdAt?: unknown;
}

export interface PayoutRequest {
  id: string;
  sellerId: string;
  sellerName: string;
  amount: number;
  bankName: string;
  accountName: string;
  accountNumber: string;
  reference: string;
  status: 'pending' | 'approved' | 'completed' | 'rejected';
  note?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RefundRequest {
  id: string;
  orderId: string;
  subOrderId: string;
  orderNumber: string;
  customerId: string;
  sellerId: string;
  amount: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'processed';
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  productId: string;
  sellerId: string;
  orderId: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt?: unknown;
}

export interface OrderMessage {
  id: string;
  subOrderId: string;
  customerId: string;
  sellerId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  body: string;
  createdAt?: unknown;
}

export interface PlatformSettings {
  brandName: string;
  logoUrl?: string;
  tagline: string;
  supportEmail: string;
  supportPhone: string;
  commissionRate: number;
  defaultDeliveryFee: number;
  freeDeliveryThreshold: number;
  deliveryPolicy: string;
  paystackMode: 'test' | 'live';
  bankName?: string;
  accountName?: string;
  accountNumber?: string;
  updatedAt?: unknown;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt?: unknown;
}

export interface PromoCode {
  id: string;
  code: string;
  discountType: 'percent' | 'fixed';
  value: number;
  minOrderAmount: number;
  active: boolean;
  description: string;
  createdAt?: unknown;
}

export interface PantryBundle {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  productIds: string[];
  savingsLabel: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  read: boolean;
  createdAt?: unknown;
}

export interface DeliveryZoneOption {
  id: string;
  label: string;
  fee: number;
  cities: string[];
}

export type MarketPriceItemType = 'staple' | 'bundle';

export interface MarketPriceItem {
  id: string;
  itemType: MarketPriceItemType;
  name: string;
  measure: string;
  category: string;
  price: number;
  previousPrice?: number;
  updatedAt?: unknown;
}

export type AppRoute =
  | { page: 'home' }
  | { page: 'shop'; category?: string; search?: string; filter?: string }
  | { page: 'product'; productId: string }
  | { page: 'vendor'; sellerId: string }
  | { page: 'categories' }
  | { page: 'cart' }
  | { page: 'checkout' }
  | { page: 'auth' }
  | { page: 'seller-register' }
  | { page: 'bulk-orders' }
  | { page: 'track-order'; orderNumber?: string }
  | { page: 'customer-dashboard'; tab?: 'overview' | 'orders' | 'saved' | 'addresses' | 'notifications' | 'profile' }
  | { page: 'seller-dashboard'; tab?: 'overview' | 'products' | 'orders' | 'financials' | 'payouts' | 'notifications' | 'settings' }
  | { page: 'admin-dashboard'; tab?: 'overview' | 'sellers' | 'products' | 'categories' | 'market-prices' | 'promos' | 'orders' | 'quotes' | 'financials' | 'payouts' | 'refunds' | 'reviews' | 'settings' | 'audit' }
  | { page: 'info'; slug: 'about' | 'contact' | 'faq' | 'terms' | 'privacy' | 'refund-policy' };
