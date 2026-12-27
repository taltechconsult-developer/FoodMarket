import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  query,
  where,
  limit,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  orderBy,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from './firebase.ts';
import {
  DEFAULT_PLATFORM_SETTINGS,
  DEMO_PROMO_CODES,
  INITIAL_CATEGORIES,
  DEMO_SELLERS,
  DEMO_PRODUCTS,
  DEMO_PRODUCT_IMAGE_BY_ID,
  slugify,
} from './constants.ts';
import type {
  AppNotification,
  AuditLog,
  BulkQuote,
  BulkQuoteStatus,
  Category,
  MarketPriceItem,
  Order,
  OrderItemSnapshot,
  OrderMessage,
  OrderTrackingSnapshot,
  PaymentMethod,
  PaymentProof,
  PayoutRequest,
  PlatformSettings,
  Product,
  ProductStatus,
  PromoCode,
  RefundRequest,
  Review,
  SavedAddress,
  SellerPrivate,
  SellerProfile,
  SellerStatus,
  SubOrder,
  SubOrderStatus,
  TransactionRecord,
  UserProfile,
} from '../types/marketplace.ts';

function normalizeDoc<T>(id: string, data: Record<string, unknown>): T {
  return { id, ...data } as T;
}

export async function fetchPlatformSettings(): Promise<PlatformSettings> {
  const path = 'settings/platform';
  try {
    const snap = await getDoc(doc(db, 'settings', 'platform'));
    if (!snap.exists()) return DEFAULT_PLATFORM_SETTINGS;
    return { ...DEFAULT_PLATFORM_SETTINGS, ...(snap.data() as Partial<PlatformSettings>) };
  } catch (error) {
    console.warn('Using default platform settings:', error);
    return DEFAULT_PLATFORM_SETTINGS;
  }
}

export async function savePlatformSettings(
  settings: Omit<PlatformSettings, 'updatedAt'>,
): Promise<void> {
  const path = 'settings/platform';
  try {
    const cleanPayload: Record<string, unknown> = {
      brandName: settings.brandName.trim().slice(0, 80),
      tagline: (settings.tagline || '').trim().slice(0, 160),
      supportEmail: (settings.supportEmail || '').trim().slice(0, 180),
      supportPhone: (settings.supportPhone || '').trim().slice(0, 40),
      commissionRate: Number(settings.commissionRate),
      defaultDeliveryFee: Number(settings.defaultDeliveryFee),
      freeDeliveryThreshold: Number(settings.freeDeliveryThreshold),
      deliveryPolicy: (settings.deliveryPolicy || '').trim().slice(0, 800),
      paystackMode: settings.paystackMode,
      bankName: (settings.bankName || '').trim().slice(0, 100),
      accountName: (settings.accountName || '').trim().slice(0, 120),
      accountNumber: (settings.accountNumber || '').replace(/\s+/g, '').slice(0, 20),
      updatedAt: serverTimestamp(),
    };
    if (settings.logoUrl && settings.logoUrl.trim()) {
      cleanPayload.logoUrl = settings.logoUrl.trim().slice(0, 500);
    }
    await setDoc(doc(db, 'settings', 'platform'), cleanPayload);
    await writeAuditLog('UPDATE_SETTINGS', 'settings', 'platform', `Updated commission rate to ${settings.commissionRate}% and platform settings.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function writeAuditLog(
  action: string,
  targetType: string,
  targetId: string,
  summary: string,
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await addDoc(collection(db, 'audit_logs'), {
      actorId: user.uid,
      actorEmail: user.email || 'unknown@foodmarket.ng',
      action: action.slice(0, 100),
      targetType: targetType.slice(0, 60),
      targetId: targetId.slice(0, 128),
      summary: summary.slice(0, 400),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Audit log write skipped:', error);
  }
}

export async function syncUserProfile(user: {
  uid: string;
  displayName: string | null;
  email: string | null;
  isAdminEmail: boolean;
}): Promise<UserProfile> {
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data() as UserProfile;
      return existing;
    }
    const profile: UserProfile = {
      uid: user.uid,
      fullName: (user.displayName || user.email?.split('@')[0] || 'FoodMarkets Customer').slice(0, 120),
      email: user.email || '',
      phone: '',
      role: user.isAdminEmail ? 'admin' : 'customer',
    };
    await setDoc(ref, {
      ...profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function updateUserProfile(uid: string, fullName: string, phone: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      fullName: fullName.trim().slice(0, 120),
      phone: phone.trim().slice(0, 32),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---- Addresses ----
export async function listUserAddresses(uid: string): Promise<SavedAddress[]> {
  const path = `users/${uid}/addresses`;
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'addresses'), limit(20)));
    return snap.docs.map((d) => normalizeDoc<SavedAddress>(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addUserAddress(
  uid: string,
  payload: Omit<SavedAddress, 'id' | 'ownerId' | 'createdAt'>,
): Promise<string> {
  const path = `users/${uid}/addresses`;
  try {
    const ref = await addDoc(collection(db, 'users', uid, 'addresses'), {
      ownerId: uid,
      label: payload.label.trim().slice(0, 60),
      recipientName: payload.recipientName.trim().slice(0, 120),
      phone: payload.phone.trim().slice(0, 32),
      street: payload.street.trim().slice(0, 240),
      city: payload.city.trim().slice(0, 80),
      state: payload.state.trim().slice(0, 80),
      instructions: (payload.instructions || '').trim().slice(0, 300),
      isDefault: payload.isDefault,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteUserAddress(uid: string, addressId: string): Promise<void> {
  const path = `users/${uid}/addresses/${addressId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'addresses', addressId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Public Catalog ----
export async function listCategories(): Promise<Category[]> {
  try {
    const snap = await getDocs(query(collection(db, 'categories'), orderBy('sortOrder', 'asc'), limit(40)));
    if (snap.empty) return INITIAL_CATEGORIES;
    return snap.docs.map((d) => normalizeDoc<Category>(d.id, d.data()));
  } catch (error) {
    console.warn('Fallback to initial categories:', error);
    return INITIAL_CATEGORIES;
  }
}

export async function saveCategory(cat: Omit<Category, 'id'> & { id?: string }): Promise<void> {
  const id = cat.id || slugify(cat.name);
  const path = `categories/${id}`;
  try {
    await setDoc(doc(db, 'categories', id), {
      name: cat.name.trim().slice(0, 80),
      slug: slugify(cat.slug || cat.name),
      description: cat.description.trim().slice(0, 240),
      imageUrl: cat.imageUrl.trim().slice(0, 500),
      sortOrder: Number(cat.sortOrder) || 1,
    });
    await writeAuditLog('SAVE_CATEGORY', 'category', id, `Saved category ${cat.name}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeCategory(id: string): Promise<void> {
  const path = `categories/${id}`;
  try {
    await deleteDoc(doc(db, 'categories', id));
    await writeAuditLog('DELETE_CATEGORY', 'category', id, `Deleted category ${id}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

const LEGACY_IMAGE_PATHS = new Set([
  '/src/assets/images/hero_nigerian_market_1797929626329.jpg',
  '/src/assets/images/v2_ofada_rice_1798059235792.jpg',
  '/src/assets/images/v2_foreign_rice_1798059239167.jpg',
  '/src/assets/images/v2_local_rice_1798059236981.jpg',
  '/src/assets/images/v2_ijebu_garri_1798059237446.jpg',
  '/src/assets/images/v2_honey_beans_1798059237395.jpg',
  '/src/assets/images/v2_white_beans_1798059251130.jpg',
  '/src/assets/images/v2_palm_oil_1798059252277.jpg',
  '/src/assets/images/v2_groundnut_oil_1798059251413.jpg',
  '/src/assets/images/v2_egusi_seeds_1798059252877.jpg',
  '/src/assets/images/v2_smoked_crayfish_1798059253209.jpg',
  '/src/assets/images/v2_dried_fish_1798059266531.jpg',
  '/src/assets/images/v2_yam_flour_1798059264790.jpg',
  '/src/assets/images/v2_semovita_1798059266255.jpg',
  '/src/assets/images/v2_cassava_flour_1798059267187.jpg',
  '/src/assets/images/v2_puna_yam_1798059267832.jpg',
  '/src/assets/images/prod_instant_noodles_1798059011135.jpg',
  '/src/assets/images/prod_spaghetti_pasta_1798059012343.jpg',
  '/src/assets/images/prod_evaporated_milk_1798059011822.jpg',
  '/src/assets/images/prod_cocoa_beverage_1798059010585.jpg',
  '/src/assets/images/prod_breakfast_cereal_1798059024556.jpg',
  '/src/assets/images/prod_canned_goods_1798059026580.jpg',
  '/src/assets/images/prod_seasoning_spices_1798059027123.jpg',
  '/src/assets/images/prod_household_consumables_1798059024728.jpg',
  '/src/assets/images/prod_cassava_flour_1798053709083.jpg',
  '/src/assets/images/prod_dried_fish_1798051125538.jpg',
  '/src/assets/images/prod_egusi_seeds_1798051125980.jpg',
  '/src/assets/images/prod_foreign_rice_1798051126171.jpg',
  '/src/assets/images/prod_groundnut_oil_1798051126863.jpg',
  '/src/assets/images/prod_honey_beans_1798051123533.jpg',
  '/src/assets/images/prod_local_rice_1798053706647.jpg',
  '/src/assets/images/prod_semovita_flour_1798053707985.jpg',
  '/src/assets/images/prod_white_beans_1798053706514.jpg',
  '/src/assets/images/prod_yam_flour_1798051126012.jpg',
  '/src/assets/images/product_garri_beans_1797929627921.jpg',
  '/src/assets/images/product_ofada_rice_1797929626584.jpg',
  '/src/assets/images/product_palm_oil_1797929628028.jpg',
  '/src/assets/images/product_seafood_spices_1797929626108.jpg',
  '/src/assets/images/product_yam_produce_1797929626113.jpg',
]);

function resolveProductImage(p: Product): Product {
  const syncedImage = DEMO_PRODUCT_IMAGE_BY_ID[p.id];
  if (syncedImage && (!p.imageUrl || LEGACY_IMAGE_PATHS.has(p.imageUrl))) {
    return { ...p, imageUrl: syncedImage };
  }
  return p;
}

export async function listApprovedProducts(): Promise<Product[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'products'), where('status', '==', 'approved'), limit(100)),
    );
    const dbProducts = snap.docs.map((d) => resolveProductImage(normalizeDoc<Product>(d.id, d.data())));
    if (dbProducts.length === 0) return DEMO_PRODUCTS;
    const existingIds = new Set(dbProducts.map((p) => p.id));
    const missingStarter = DEMO_PRODUCTS.filter((p) => !existingIds.has(p.id));
    return [...dbProducts, ...missingStarter];
  } catch (error) {
    console.warn('Fallback to demo catalog:', error);
    return DEMO_PRODUCTS;
  }
}

export async function listApprovedSellers(): Promise<SellerProfile[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'sellers'), where('status', '==', 'approved'), limit(50)),
    );
    const dbSellers = snap.docs.map((d) => normalizeDoc<SellerProfile>(d.id, d.data()));
    return dbSellers.length > 0 ? dbSellers : DEMO_SELLERS;
  } catch (error) {
    console.warn('Fallback to demo sellers:', error);
    return DEMO_SELLERS;
  }
}

export function subscribeApprovedSellers(
  onData: (sellers: SellerProfile[]) => void,
  onError?: (error: unknown) => void,
): () => void {
  const q = query(collection(db, 'sellers'), where('status', '==', 'approved'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const dbSellers = snap.docs.map((d) => normalizeDoc<SellerProfile>(d.id, d.data()));
      onData(dbSellers.length > 0 ? dbSellers : DEMO_SELLERS);
    },
    (error) => {
      console.warn('Real-time sellers listener fallback:', error);
      onError?.(error);
    },
  );
}

export async function listProductReviews(productId: string): Promise<Review[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'reviews'), where('productId', '==', productId), limit(50)),
    );
    return snap.docs.map((d) => normalizeDoc<Review>(d.id, d.data()));
  } catch (error) {
    console.warn('Could not load reviews:', error);
    return [];
  }
}

// ---- Seller Registration & Management ----
export async function getMySellerProfile(uid: string): Promise<{
  publicProfile: SellerProfile | null;
  privateProfile: SellerPrivate | null;
}> {
  try {
    const pubSnap = await getDoc(doc(db, 'sellers', uid));
    const privSnap = await getDoc(doc(db, 'seller_private', uid));
    return {
      publicProfile: pubSnap.exists() ? normalizeDoc<SellerProfile>(pubSnap.id, pubSnap.data()) : null,
      privateProfile: privSnap.exists() ? (privSnap.data() as SellerPrivate) : null,
    };
  } catch (error) {
    console.warn('Seller profile lookup:', error);
    return { publicProfile: null, privateProfile: null };
  }
}

export async function registerSellerApplication(input: {
  uid: string;
  fullName: string;
  businessName: string;
  description: string;
  email: string;
  phone: string;
  businessAddress: string;
  city: string;
  state: string;
  deliveryFee: number;
  deliveryPolicy: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  idDocumentType: string;
  idDocumentRef: string;
}): Promise<void> {
  const path = `sellers/${input.uid}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'sellers', input.uid), {
      ownerId: input.uid,
      businessName: input.businessName.trim().slice(0, 120),
      slug: slugify(input.businessName) || input.uid.slice(0, 12),
      description: input.description.trim().slice(0, 600),
      city: input.city.trim().slice(0, 80),
      state: input.state.trim().slice(0, 80),
      deliveryFee: Math.max(0, Number(input.deliveryFee) || 2500),
      deliveryPolicy: input.deliveryPolicy.trim().slice(0, 400),
      status: 'pending',
      rating: 0,
      reviewCount: 0,
      isDemo: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'seller_private', input.uid), {
      ownerId: input.uid,
      fullName: input.fullName.trim().slice(0, 120),
      email: input.email.trim().slice(0, 180),
      phone: input.phone.trim().slice(0, 32),
      businessAddress: input.businessAddress.trim().slice(0, 240),
      bankName: input.bankName.trim().slice(0, 100),
      accountName: input.accountName.trim().slice(0, 120),
      accountNumber: input.accountNumber.trim().slice(0, 20),
      idDocumentType: input.idDocumentType.trim().slice(0, 60),
      idDocumentRef: input.idDocumentRef.trim().slice(0, 120),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateSellerStorefront(
  uid: string,
  data: Pick<SellerProfile, 'businessName' | 'description' | 'city' | 'state' | 'deliveryFee' | 'deliveryPolicy'>,
): Promise<void> {
  const path = `sellers/${uid}`;
  try {
    await updateDoc(doc(db, 'sellers', uid), {
      businessName: data.businessName.trim().slice(0, 120),
      slug: slugify(data.businessName) || uid.slice(0, 12),
      description: data.description.trim().slice(0, 600),
      city: data.city.trim().slice(0, 80),
      state: data.state.trim().slice(0, 80),
      deliveryFee: Math.max(0, Number(data.deliveryFee) || 0),
      deliveryPolicy: data.deliveryPolicy.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listSellerProducts(sellerId: string): Promise<Product[]> {
  const path = 'products';
  try {
    const snap = await getDocs(
      query(collection(db, 'products'), where('sellerId', '==', sellerId), limit(100)),
    );
    return snap.docs.map((d) => normalizeDoc<Product>(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createSellerProduct(
  seller: SellerProfile,
  data: {
    name: string;
    description: string;
    categoryId: string;
    categoryName: string;
    price: number;
    compareAtPrice?: number;
    unit: string;
    minOrderQty: number;
    stock: number;
    bulkMinQty?: number;
    bulkPrice?: number;
    imageUrl: string;
    location: string;
  },
): Promise<string> {
  const path = 'products';
  try {
    const ref = await addDoc(collection(db, 'products'), {
      sellerId: seller.ownerId,
      sellerName: seller.businessName,
      categoryId: data.categoryId,
      categoryName: data.categoryName,
      name: data.name.trim().slice(0, 160),
      description: data.description.trim().slice(0, 2000),
      price: Math.max(1, Math.round(data.price)),
      compareAtPrice: data.compareAtPrice ? Math.round(data.compareAtPrice) : 0,
      unit: data.unit.slice(0, 40),
      minOrderQty: Math.max(1, Math.round(data.minOrderQty)),
      stock: Math.max(0, Math.round(data.stock)),
      ...(data.bulkMinQty ? { bulkMinQty: Math.max(2, Math.round(data.bulkMinQty)) } : {}),
      ...(data.bulkPrice ? { bulkPrice: Math.max(1, Math.round(data.bulkPrice)) } : {}),
      imageUrl: data.imageUrl.trim().slice(0, 500),
      location: data.location.trim().slice(0, 80),
      featured: false,
      isBestSeller: false,
      isNewArrival: true,
      isSpecialOffer: Boolean(data.compareAtPrice && data.compareAtPrice > data.price),
      rating: 0,
      reviewCount: 0,
      status: 'pending',
      isDemo: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSellerProduct(
  productId: string,
  data: {
    name: string;
    description: string;
    categoryId: string;
    categoryName: string;
    price: number;
    compareAtPrice?: number;
    unit: string;
    minOrderQty: number;
    stock: number;
    bulkMinQty?: number;
    bulkPrice?: number;
    imageUrl: string;
    location: string;
    status: 'pending' | 'unavailable';
  },
): Promise<void> {
  const path = `products/${productId}`;
  try {
    await updateDoc(doc(db, 'products', productId), {
      name: data.name.trim().slice(0, 160),
      description: data.description.trim().slice(0, 2000),
      categoryId: data.categoryId,
      categoryName: data.categoryName,
      price: Math.max(1, Math.round(data.price)),
      compareAtPrice: data.compareAtPrice ? Math.round(data.compareAtPrice) : 0,
      unit: data.unit.slice(0, 40),
      minOrderQty: Math.max(1, Math.round(data.minOrderQty)),
      stock: Math.max(0, Math.round(data.stock)),
      ...(data.bulkMinQty ? { bulkMinQty: Math.max(2, Math.round(data.bulkMinQty)) } : {}),
      ...(data.bulkPrice ? { bulkPrice: Math.max(1, Math.round(data.bulkPrice)) } : {}),
      imageUrl: data.imageUrl.trim().slice(0, 500),
      location: data.location.trim().slice(0, 80),
      status: data.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProductDoc(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function buildOrderTrackingKey(orderNumber: string, phone: string): string | null {
  const cleanOrder = orderNumber.trim().toUpperCase().replace(/[^A-Z0-9\-]/g, '');
  const digits = phone.replace(/\D/g, '');
  if (cleanOrder.length < 3 || digits.length < 4) return null;
  return `${cleanOrder}_${digits.slice(-4)}`;
}

// ---- Orders & Multi-Vendor Splitting ----
export async function createMultiVendorOrder(input: {
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  city: string;
  state: string;
  deliveryInstructions: string;
  deliveryDate?: string;
  deliverySlot?: string;
  senderName?: string;
  senderBank?: string;
  transferRef?: string;
  paymentMethod: PaymentMethod;
  paymentReference: string;
  commissionRate: number;
  subtotal: number;
  deliveryFee: number;
  deliveryZone?: string;
  promoCode?: string;
  discountAmount?: number;
  total: number;
  commissionTotal: number;
  vendorSubOrders: {
    sellerId: string;
    sellerName: string;
    subtotal: number;
    deliveryFee: number;
    grossAmount: number;
    commissionRate: number;
    commissionAmount: number;
    netSellerAmount: number;
    items: OrderItemSnapshot[];
  }[];
  isDemo?: boolean;
}): Promise<{ orderId: string; orderNumber: string; trackingKey: string | null }> {
  const orderNumber = `FM-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 899999)}`;
  const orderRef = doc(collection(db, 'orders'));
  const trackingKey = buildOrderTrackingKey(orderNumber, input.customerPhone);
  const totalItems = input.vendorSubOrders.reduce(
    (sum, sub) => sum + sub.items.reduce((s, it) => s + it.quantity, 0),
    0,
  );
  const firstName = input.customerName.trim().split(/\s+/)[0]?.slice(0, 60) || '';

  try {
    const batch = writeBatch(db);
    batch.set(orderRef, {
      orderNumber,
      customerId: input.customerId,
      customerName: input.customerName.trim().slice(0, 120),
      customerEmail: input.customerEmail.trim().slice(0, 180),
      customerPhone: input.customerPhone.trim().slice(0, 32),
      deliveryAddress: input.deliveryAddress.trim().slice(0, 240),
      city: input.city.trim().slice(0, 80),
      state: input.state.trim().slice(0, 80),
      deliveryInstructions: input.deliveryInstructions.trim().slice(0, 400),
      ...(input.deliveryDate ? { deliveryDate: input.deliveryDate.trim().slice(0, 20) } : {}),
      ...(input.deliverySlot ? { deliverySlot: input.deliverySlot.trim().slice(0, 80) } : {}),
      subtotal: Math.round(input.subtotal),
      deliveryFee: Math.round(input.deliveryFee),
      ...(input.deliveryZone ? { deliveryZone: input.deliveryZone.slice(0, 80) } : {}),
      ...(input.promoCode ? { promoCode: input.promoCode.slice(0, 40) } : {}),
      discountAmount: Math.round(input.discountAmount || 0),
      total: Math.round(input.total),
      commissionRate: input.commissionRate,
      commissionTotal: Math.round(input.commissionTotal),
      paymentMethod: input.paymentMethod,
      paymentReference: input.paymentReference.slice(0, 100),
      paymentStatus: 'pending',
      hasPaymentProof: false,
      paymentProofStatus: 'none',
      ...(input.senderName?.trim() ? { senderName: input.senderName.trim().slice(0, 120) } : {}),
      ...(input.senderBank?.trim() ? { senderBank: input.senderBank.trim().slice(0, 100) } : {}),
      ...(input.transferRef?.trim() ? { transferRef: input.transferRef.trim().slice(0, 100) } : {}),
      status: 'pending',
      isDemo: Boolean(input.isDemo),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (trackingKey) {
      batch.set(doc(db, 'orderTracking', trackingKey), {
        orderNumber,
        customerId: input.customerId,
        ...(firstName ? { firstName } : {}),
        city: input.city.trim().slice(0, 80),
        state: input.state.trim().slice(0, 80),
        ...(input.deliveryDate ? { deliveryDate: input.deliveryDate.trim().slice(0, 20) } : {}),
        ...(input.deliverySlot ? { deliverySlot: input.deliverySlot.trim().slice(0, 80) } : {}),
        paymentMethod: input.paymentMethod,
        paymentStatus: 'pending',
        paymentProofStatus: 'none',
        orderStatus: 'pending',
        vendorCount: Math.max(1, input.vendorSubOrders.length),
        itemCount: Math.max(1, totalItems),
        total: Math.round(input.total),
        updatedAt: serverTimestamp(),
      });
    }

    for (const sub of input.vendorSubOrders) {
      const subRef = doc(collection(db, 'subOrders'));
      const deliveryPin = String(Math.floor(1000 + Math.random() * 9000));
      batch.set(subRef, {
        orderId: orderRef.id,
        orderNumber,
        customerId: input.customerId,
        customerName: input.customerName.trim().slice(0, 120),
        customerPhone: input.customerPhone.trim().slice(0, 32),
        deliveryAddress: input.deliveryAddress.trim().slice(0, 240),
        city: input.city.trim().slice(0, 80),
        sellerId: sub.sellerId,
        sellerName: sub.sellerName,
        subtotal: Math.round(sub.subtotal),
        deliveryFee: Math.round(sub.deliveryFee),
        grossAmount: Math.round(sub.grossAmount),
        commissionRate: sub.commissionRate,
        commissionAmount: Math.round(sub.commissionAmount),
        netSellerAmount: Math.round(sub.netSellerAmount),
        paymentStatus: 'pending',
        status: 'pending',
        items: sub.items,
        deliveryPin,
        pinVerified: false,
        commissionRecorded: false,
        isDemo: Boolean(input.isDemo),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    await createNotification(
      input.customerId,
      `Order ${orderNumber} placed`,
      `Your order across ${input.vendorSubOrders.length} vendor(s) has been saved. Complete payment verification to begin dispatch.`,
    );
    return { orderId: orderRef.id, orderNumber, trackingKey };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'orders');
  }
}

export async function listCustomerOrders(customerId: string): Promise<Order[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'orders'), where('customerId', '==', customerId), limit(50)),
    );
    return snap.docs.map((d) => normalizeDoc<Order>(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function listCustomerSubOrders(customerId: string): Promise<SubOrder[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'subOrders'), where('customerId', '==', customerId), limit(100)),
    );
    return snap.docs.map((d) => normalizeDoc<SubOrder>(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'subOrders');
  }
}

export async function cancelCustomerOrder(orderId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function listSellerSubOrders(sellerId: string): Promise<SubOrder[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'subOrders'), where('sellerId', '==', sellerId), limit(100)),
    );
    return snap.docs.map((d) => normalizeDoc<SubOrder>(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'subOrders');
  }
}

export async function updateSellerSubOrderStatus(
  subOrderId: string,
  status: Extract<SubOrderStatus, 'accepted' | 'rejected' | 'preparing' | 'ready' | 'dispatched' | 'delivered'>,
  extra?: { rejectionReason?: string; deliveryNote?: string; pinVerified?: boolean; customerId?: string; orderNumber?: string },
): Promise<void> {
  const path = `subOrders/${subOrderId}`;
  try {
    const payload: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (extra?.rejectionReason !== undefined) {
      payload.rejectionReason = extra.rejectionReason.trim().slice(0, 300);
    }
    if (extra?.deliveryNote !== undefined) {
      payload.deliveryNote = extra.deliveryNote.trim().slice(0, 300);
    }
    if (extra?.pinVerified !== undefined) {
      payload.pinVerified = extra.pinVerified;
    }
    await updateDoc(doc(db, 'subOrders', subOrderId), payload);
    if (extra?.customerId && extra?.orderNumber) {
      await createNotification(
        extra.customerId,
        `Order ${extra.orderNumber} updated`,
        `Vendor package status is now ${status}.${extra.pinVerified ? ' Delivery PIN verified.' : ''}`,
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listSellerTransactions(sellerId: string): Promise<TransactionRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'transactions'), where('sellerId', '==', sellerId), limit(100)),
    );
    return snap.docs.map((d) => normalizeDoc<TransactionRecord>(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'transactions');
  }
}

export async function listSellerPayouts(sellerId: string): Promise<PayoutRequest[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'payouts'), where('sellerId', '==', sellerId), limit(50)),
    );
    return snap.docs.map((d) => normalizeDoc<PayoutRequest>(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'payouts');
  }
}

export async function requestSellerPayout(input: {
  sellerId: string;
  sellerName: string;
  amount: number;
  bankName: string;
  accountName: string;
  accountNumber: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'payouts'), {
      sellerId: input.sellerId,
      sellerName: input.sellerName.slice(0, 120),
      amount: Math.round(input.amount),
      bankName: input.bankName.slice(0, 100),
      accountName: input.accountName.slice(0, 120),
      accountNumber: input.accountNumber.slice(0, 20),
      reference: `PAY-${Date.now().toString(36).toUpperCase()}`,
      status: 'pending',
      note: 'Awaiting administrator settlement approval.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'payouts');
  }
}

// ---- Refunds, Reviews & Messages ----
export async function createRefundRequest(input: {
  orderId: string;
  subOrderId: string;
  orderNumber: string;
  customerId: string;
  sellerId: string;
  amount: number;
  reason: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'refunds'), {
      orderId: input.orderId,
      subOrderId: input.subOrderId,
      orderNumber: input.orderNumber,
      customerId: input.customerId,
      sellerId: input.sellerId,
      amount: Math.round(input.amount),
      reason: input.reason.trim().slice(0, 500),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'refunds');
  }
}

export async function submitProductReview(input: {
  productId: string;
  sellerId: string;
  orderId: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'reviews'), {
      productId: input.productId,
      sellerId: input.sellerId,
      orderId: input.orderId,
      customerId: input.customerId,
      customerName: input.customerName.trim().slice(0, 120),
      rating: Math.min(5, Math.max(1, Math.round(input.rating))),
      comment: input.comment.trim().slice(0, 1000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'reviews');
  }
}

export async function listOrderMessages(
  subOrderId: string,
  scope?: { customerId?: string; sellerId?: string },
): Promise<OrderMessage[]> {
  try {
    const constraints = [where('subOrderId', '==', subOrderId)];
    if (scope?.customerId) {
      constraints.push(where('customerId', '==', scope.customerId));
    } else if (scope?.sellerId) {
      constraints.push(where('sellerId', '==', scope.sellerId));
    }
    const snap = await getDocs(
      query(collection(db, 'messages'), ...constraints, limit(50)),
    );
    const msgs = snap.docs.map((d) => normalizeDoc<OrderMessage>(d.id, d.data()));
    return msgs.sort((a, b) => {
      const aSec = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
      const bSec = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
      return aSec - bSec;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'messages');
  }
}

export async function sendOrderMessage(input: {
  subOrderId: string;
  customerId: string;
  sellerId: string;
  senderId: string;
  senderName: string;
  senderRole: 'customer' | 'seller' | 'admin';
  body: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'messages'), {
      ...input,
      body: input.body.trim().slice(0, 1000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'messages');
  }
}

// ---- Admin Operations ----
export async function loadAdminWorkspaceData() {
  try {
    const [
      usersSnap,
      sellersSnap,
      sellerPrivSnap,
      productsSnap,
      categoriesSnap,
      ordersSnap,
      subOrdersSnap,
      txSnap,
      payoutsSnap,
      refundsSnap,
      reviewsSnap,
      auditSnap,
    ] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(100))),
      getDocs(query(collection(db, 'sellers'), limit(100))),
      getDocs(query(collection(db, 'seller_private'), limit(100))),
      getDocs(query(collection(db, 'products'), limit(150))),
      getDocs(query(collection(db, 'categories'), orderBy('sortOrder', 'asc'), limit(40))),
      getDocs(query(collection(db, 'orders'), limit(100))),
      getDocs(query(collection(db, 'subOrders'), limit(150))),
      getDocs(query(collection(db, 'transactions'), limit(150))),
      getDocs(query(collection(db, 'payouts'), limit(100))),
      getDocs(query(collection(db, 'refunds'), limit(100))),
      getDocs(query(collection(db, 'reviews'), limit(100))),
      getDocs(query(collection(db, 'audit_logs'), limit(80))),
    ]);

    const dbProducts = productsSnap.docs.map((d) =>
      resolveProductImage(normalizeDoc<Product>(d.id, d.data())),
    );
    const existingProductIds = new Set(dbProducts.map((p) => p.id));
    const missingStarterProducts = DEMO_PRODUCTS.filter((p) => !existingProductIds.has(p.id));

    return {
      users: usersSnap.docs.map((d) => normalizeDoc<UserProfile>(d.id, d.data())),
      sellers: sellersSnap.docs.map((d) => normalizeDoc<SellerProfile>(d.id, d.data())),
      sellerPrivateMap: Object.fromEntries(
        sellerPrivSnap.docs.map((d) => [d.id, d.data() as SellerPrivate]),
      ),
      products: [...dbProducts, ...missingStarterProducts],
      categories: categoriesSnap.docs.map((d) => normalizeDoc<Category>(d.id, d.data())),
      orders: ordersSnap.docs.map((d) => normalizeDoc<Order>(d.id, d.data())),
      subOrders: subOrdersSnap.docs.map((d) => normalizeDoc<SubOrder>(d.id, d.data())),
      transactions: txSnap.docs.map((d) => normalizeDoc<TransactionRecord>(d.id, d.data())),
      payouts: payoutsSnap.docs.map((d) => normalizeDoc<PayoutRequest>(d.id, d.data())),
      refunds: refundsSnap.docs.map((d) => normalizeDoc<RefundRequest>(d.id, d.data())),
      reviews: reviewsSnap.docs.map((d) => normalizeDoc<Review>(d.id, d.data())),
      auditLogs: auditSnap.docs.map((d) => normalizeDoc<AuditLog>(d.id, d.data())),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_workspace');
  }
}

export async function adminUpdateSellerStatus(sellerId: string, status: SellerStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'sellers', sellerId), {
      status,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog('SELLER_STATUS', 'seller', sellerId, `Changed seller status to ${status}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `sellers/${sellerId}`);
  }
}

export async function adminSaveSeller(
  seller: SellerProfile,
  syncProductNames = false,
): Promise<void> {
  const ref = doc(db, 'sellers', seller.id);
  const cleanName = seller.businessName.trim().slice(0, 120);
  const cleanSlug = slugify(cleanName) || seller.slug;
  const payload: Record<string, unknown> = {
    ownerId: seller.ownerId,
    businessName: cleanName,
    slug: cleanSlug.slice(0, 120),
    description: (seller.description || '').trim().slice(0, 600),
    city: seller.city.trim().slice(0, 80),
    state: seller.state.trim().slice(0, 80),
    deliveryFee: Math.max(0, Math.min(500000, Math.round(Number(seller.deliveryFee) || 0))),
    deliveryPolicy: (seller.deliveryPolicy || '').trim().slice(0, 400),
    status: seller.status,
    rating: Math.max(0, Math.min(5, Number(seller.rating) || 0)),
    reviewCount: Math.max(0, Math.min(1000000, Math.round(Number(seller.reviewCount) || 0))),
    isDemo: Boolean(seller.isDemo),
    updatedAt: serverTimestamp(),
  };

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }

    if (syncProductNames) {
      const prodSnap = await getDocs(
        query(collection(db, 'products'), where('sellerId', '==', seller.id), limit(150)),
      );
      if (!prodSnap.empty) {
        const batch = writeBatch(db);
        for (const pDoc of prodSnap.docs) {
          batch.update(pDoc.ref, {
            sellerName: cleanName,
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      }
    }

    await writeAuditLog(
      'SELLER_EDIT',
      'seller',
      seller.id,
      `Updated vendor ${cleanName} (${seller.status}, demo=${Boolean(seller.isDemo)})`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `sellers/${seller.id}`);
  }
}

export async function adminUpdateProduct(
  productId: string,
  updates: Partial<{ status: ProductStatus; featured: boolean; isSpecialOffer: boolean }>,
  fallbackProduct?: Product,
): Promise<void> {
  const ref = doc(db, 'products', productId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...updates,
        updatedAt: serverTimestamp(),
      });
    } else if (fallbackProduct) {
      const merged: Product = { ...fallbackProduct, ...updates };
      await adminSaveProduct(merged);
      return;
    } else {
      throw new Error('Product document does not exist in Firestore.');
    }
    await writeAuditLog('PRODUCT_MODERATE', 'product', productId, `Moderated product: ${JSON.stringify(updates)}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${productId}`);
  }
}

export async function adminSaveProduct(product: Product): Promise<void> {
  const ref = doc(db, 'products', product.id);
  const cleanPayload: Record<string, unknown> = {
    sellerId: product.sellerId.trim().slice(0, 128),
    sellerName: product.sellerName.trim().slice(0, 120),
    categoryId: product.categoryId.trim().slice(0, 128),
    categoryName: product.categoryName.trim().slice(0, 80),
    name: product.name.trim().slice(0, 160),
    description: product.description.trim().slice(0, 2000),
    price: Math.max(1, Math.min(100000000, Math.round(Number(product.price) || 1))),
    unit: product.unit.trim().slice(0, 40),
    minOrderQty: Math.max(1, Math.min(1000, Math.round(Number(product.minOrderQty) || 1))),
    stock: Math.max(0, Math.min(1000000, Math.round(Number(product.stock) || 0))),
    imageUrl: product.imageUrl.trim().slice(0, 500),
    location: product.location.trim().slice(0, 80),
    status: product.status,
    featured: Boolean(product.featured),
    isBestSeller: Boolean(product.isBestSeller),
    isNewArrival: Boolean(product.isNewArrival),
    isSpecialOffer: Boolean(product.isSpecialOffer),
    rating: Math.max(0, Math.min(5, Number(product.rating) || 0)),
    reviewCount: Math.max(0, Math.min(1000000, Math.round(Number(product.reviewCount) || 0))),
    updatedAt: serverTimestamp(),
  };

  if (product.compareAtPrice !== undefined && Number(product.compareAtPrice) > 0) {
    cleanPayload.compareAtPrice = Math.min(100000000, Math.round(Number(product.compareAtPrice)));
  }
  if (product.bulkMinQty !== undefined && Number(product.bulkMinQty) >= 1) {
    cleanPayload.bulkMinQty = Math.min(1000, Math.round(Number(product.bulkMinQty)));
  }
  if (product.bulkPrice !== undefined && Number(product.bulkPrice) > 0) {
    cleanPayload.bulkPrice = Math.min(100000000, Math.round(Number(product.bulkPrice)));
  }
  if (product.isDemo !== undefined) {
    cleanPayload.isDemo = Boolean(product.isDemo);
  }

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const updatePayload: Record<string, unknown> = { ...cleanPayload };
      if (cleanPayload.compareAtPrice === undefined) updatePayload.compareAtPrice = deleteField();
      if (cleanPayload.bulkMinQty === undefined) updatePayload.bulkMinQty = deleteField();
      if (cleanPayload.bulkPrice === undefined) updatePayload.bulkPrice = deleteField();
      await updateDoc(ref, updatePayload);
    } else {
      await setDoc(ref, {
        ...cleanPayload,
        createdAt: serverTimestamp(),
      });
    }
    await writeAuditLog(
      'PRODUCT_EDIT',
      'product',
      product.id,
      `Edited ${cleanPayload.name} (${cleanPayload.unit}) — ₦${Number(cleanPayload.price).toLocaleString('en-NG')}`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `products/${product.id}`);
  }
}

export async function adminConfirmPaymentAndRecordCommission(order: Order, subOrders: SubOrder[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', order.id), {
      paymentStatus: 'paid',
      status: 'confirmed',
      ...(order.hasPaymentProof ? { paymentProofStatus: 'approved' } : {}),
      updatedAt: serverTimestamp(),
    });

    for (const sub of subOrders) {
      batch.update(doc(db, 'subOrders', sub.id), {
        paymentStatus: 'paid',
        status: sub.status === 'pending' ? 'accepted' : sub.status,
        commissionRecorded: true,
        updatedAt: serverTimestamp(),
      });

      // Prevent duplicate commission deductions!
      if (!sub.commissionRecorded) {
        const commTx = doc(collection(db, 'transactions'));
        batch.set(commTx, {
          orderId: order.id,
          subOrderId: sub.id,
          sellerId: sub.sellerId,
          sellerName: sub.sellerName,
          customerId: order.customerId,
          type: 'commission',
          amount: sub.grossAmount,
          commissionAmount: sub.commissionAmount,
          netAmount: sub.netSellerAmount,
          reference: `${order.paymentReference}-${sub.sellerId.slice(0, 5)}`,
          status: 'completed',
          note: `${sub.commissionRate}% marketplace commission recorded on verified order ${order.orderNumber}.`,
          isDemo: Boolean(order.isDemo),
          createdAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();

    if (order.hasPaymentProof) {
      try {
        const proofSnap = await getDoc(doc(db, 'paymentProofs', order.id));
        if (proofSnap.exists()) {
          await updateDoc(doc(db, 'paymentProofs', order.id), {
            status: 'approved',
            adminNote: 'Payment verified and confirmed.',
            updatedAt: serverTimestamp(),
          });
        }
      } catch (proofErr) {
        console.warn('Payment proof approve sync skipped:', proofErr);
      }
    }

    const trackingKey = buildOrderTrackingKey(order.orderNumber, order.customerPhone);
    if (trackingKey) {
      try {
        const tSnap = await getDoc(doc(db, 'orderTracking', trackingKey));
        if (tSnap.exists()) {
          await updateDoc(doc(db, 'orderTracking', trackingKey), {
            paymentStatus: 'paid',
            orderStatus: 'confirmed',
            ...(order.hasPaymentProof ? { paymentProofStatus: 'approved' } : {}),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (tErr) {
        console.warn('Order tracking sync skipped:', tErr);
      }
    }

    // Automatically deduct purchased stock levels on verified payment.
    for (const sub of subOrders) {
      for (const item of sub.items) {
        try {
          const pRef = doc(db, 'products', item.productId);
          const pSnap = await getDoc(pRef);
          if (pSnap.exists()) {
            const currentStock = Number(pSnap.data().stock || 0);
            const nextStock = Math.max(0, currentStock - item.quantity);
            await updateDoc(pRef, {
              stock: nextStock,
              ...(nextStock === 0 ? { status: 'unavailable' } : {}),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (stockErr) {
          console.warn('Stock deduction skipped for', item.productId, stockErr);
        }
      }
      await createNotification(
        sub.sellerId,
        `New paid order ${order.orderNumber}`,
        `${order.customerName} paid ${sub.grossAmount.toLocaleString('en-NG')} NGN. Please prepare items for dispatch.`,
      );
    }
    await createNotification(
      order.customerId,
      `Payment confirmed: ${order.orderNumber}`,
      'Your payment is verified and vendors are preparing your foodstuff items.',
    );

    await writeAuditLog('CONFIRM_PAYMENT', 'order', order.id, `Verified payment, deducted stock, and recorded commission for ${order.orderNumber}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `orders/${order.id}`);
  }
}

export async function adminUpdatePayoutStatus(
  payout: PayoutRequest,
  status: PayoutRequest['status'],
  note: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'payouts', payout.id), {
      status,
      note: note.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
    if (status === 'completed') {
      batch.set(doc(collection(db, 'transactions')), {
        sellerId: payout.sellerId,
        sellerName: payout.sellerName,
        type: 'payout',
        amount: payout.amount,
        commissionAmount: 0,
        netAmount: payout.amount,
        reference: payout.reference,
        status: 'completed',
        note: `Seller payout settled to ${payout.bankName}.`,
        isDemo: false,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
    await writeAuditLog('PAYOUT_STATUS', 'payout', payout.id, `Updated payout ${payout.reference} to ${status}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `payouts/${payout.id}`);
  }
}

export async function adminUpdateRefundStatus(
  refund: RefundRequest,
  status: RefundRequest['status'],
  adminNote: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'refunds', refund.id), {
      status,
      adminNote: adminNote.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
    if (status === 'processed') {
      batch.update(doc(db, 'subOrders', refund.subOrderId), {
        status: 'refunded',
        paymentStatus: 'refunded',
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(collection(db, 'transactions')), {
        orderId: refund.orderId,
        subOrderId: refund.subOrderId,
        sellerId: refund.sellerId,
        customerId: refund.customerId,
        type: 'refund',
        amount: refund.amount,
        commissionAmount: 0,
        netAmount: 0,
        reference: `REF-${refund.orderNumber}`,
        status: 'completed',
        note: `Refund processed: ${refund.reason.slice(0, 120)}`,
        isDemo: false,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
    await writeAuditLog('REFUND_STATUS', 'refund', refund.id, `Updated refund for ${refund.orderNumber} to ${status}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `refunds/${refund.id}`);
  }
}

export async function seedDemoMarketplaceData(): Promise<{
  addedSettings: boolean;
  addedCategories: number;
  addedSellers: number;
  addedProducts: number;
  addedPromos: number;
  skipped: number;
}> {
  const [settingsSnap, catsSnap, sellersSnap, prodsSnap, promosSnap] = await Promise.all([
    getDoc(doc(db, 'settings', 'platform')),
    getDocs(query(collection(db, 'categories'), limit(100))),
    getDocs(query(collection(db, 'sellers'), limit(100))),
    getDocs(query(collection(db, 'products'), limit(200))),
    getDocs(query(collection(db, 'promoCodes'), limit(100))),
  ]);

  const existingCatIds = new Set(catsSnap.docs.map((d) => d.id));
  const existingSellerIds = new Set(sellersSnap.docs.map((d) => d.id));
  const existingProdIds = new Set(prodsSnap.docs.map((d) => d.id));
  const existingPromoIds = new Set(promosSnap.docs.map((d) => d.id));

  const batch = writeBatch(db);
  let addedSettings = false;
  let addedCategories = 0;
  let addedSellers = 0;
  let addedProducts = 0;
  let addedPromos = 0;
  let skipped = 0;

  if (!settingsSnap.exists()) {
    batch.set(doc(db, 'settings', 'platform'), {
      ...DEFAULT_PLATFORM_SETTINGS,
      updatedAt: serverTimestamp(),
    });
    addedSettings = true;
  } else {
    skipped += 1;
  }

  for (const cat of INITIAL_CATEGORIES) {
    if (existingCatIds.has(cat.id)) {
      skipped += 1;
      continue;
    }
    batch.set(doc(db, 'categories', cat.id), {
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      imageUrl: cat.imageUrl,
      sortOrder: cat.sortOrder,
    });
    addedCategories += 1;
  }

  for (const s of DEMO_SELLERS) {
    if (existingSellerIds.has(s.id)) {
      skipped += 1;
      continue;
    }
    batch.set(doc(db, 'sellers', s.id), {
      ownerId: s.ownerId,
      businessName: s.businessName,
      slug: s.slug,
      description: s.description,
      city: s.city,
      state: s.state,
      deliveryFee: s.deliveryFee,
      deliveryPolicy: s.deliveryPolicy,
      status: s.status,
      rating: s.rating,
      reviewCount: s.reviewCount,
      isDemo: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    addedSellers += 1;
  }

  for (const p of DEMO_PRODUCTS) {
    if (existingProdIds.has(p.id)) {
      skipped += 1;
      continue;
    }
    batch.set(doc(db, 'products', p.id), {
      sellerId: p.sellerId,
      sellerName: p.sellerName,
      categoryId: p.categoryId,
      categoryName: p.categoryName,
      name: p.name,
      description: p.description,
      price: p.price,
      compareAtPrice: p.compareAtPrice || 0,
      unit: p.unit,
      minOrderQty: p.minOrderQty,
      stock: p.stock,
      ...(p.bulkMinQty ? { bulkMinQty: p.bulkMinQty } : {}),
      ...(p.bulkPrice ? { bulkPrice: p.bulkPrice } : {}),
      imageUrl: p.imageUrl,
      location: p.location,
      featured: Boolean(p.featured),
      isBestSeller: Boolean(p.isBestSeller),
      isNewArrival: Boolean(p.isNewArrival),
      isSpecialOffer: Boolean(p.isSpecialOffer),
      rating: p.rating,
      reviewCount: p.reviewCount,
      status: p.status,
      isDemo: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    addedProducts += 1;
  }

  for (const promo of DEMO_PROMO_CODES) {
    if (existingPromoIds.has(promo.id)) {
      skipped += 1;
      continue;
    }
    batch.set(doc(db, 'promoCodes', promo.id), {
      code: promo.code,
      discountType: promo.discountType,
      value: promo.value,
      minOrderAmount: promo.minOrderAmount,
      active: promo.active,
      description: promo.description,
    });
    addedPromos += 1;
  }

  const totalAdded = (addedSettings ? 1 : 0) + addedCategories + addedSellers + addedProducts + addedPromos;
  if (totalAdded > 0) {
    try {
      await batch.commit();
      await writeAuditLog(
        'SEED_MISSING',
        'marketplace',
        'global',
        `Added ${addedCategories} categories, ${addedSellers} sellers, ${addedProducts} products, and ${addedPromos} promos (kept ${skipped} existing records untouched).`,
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'seed_demo');
    }
  }

  return { addedSettings, addedCategories, addedSellers, addedProducts, addedPromos, skipped };
}

// ---- Promo Codes ----
export async function listPromoCodes(): Promise<PromoCode[]> {
  try {
    const snap = await getDocs(query(collection(db, 'promoCodes'), limit(30)));
    if (snap.empty) return DEMO_PROMO_CODES;
    return snap.docs.map((d) => normalizeDoc<PromoCode>(d.id, d.data()));
  } catch (error) {
    console.warn('Fallback to default promo codes:', error);
    return DEMO_PROMO_CODES;
  }
}

export async function savePromoCode(promo: Omit<PromoCode, 'id' | 'createdAt'>): Promise<void> {
  const code = promo.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 40);
  if (!code) return;
  try {
    await setDoc(doc(db, 'promoCodes', code), {
      code,
      discountType: promo.discountType,
      value: Number(promo.value),
      minOrderAmount: Math.max(0, Number(promo.minOrderAmount)),
      active: Boolean(promo.active),
      description: promo.description.trim().slice(0, 200),
    });
    await writeAuditLog('SAVE_PROMO', 'promo', code, `Saved promo voucher ${code}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `promoCodes/${code}`);
  }
}

export async function deletePromoCode(code: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'promoCodes', code));
    await writeAuditLog('DELETE_PROMO', 'promo', code, `Deleted promo voucher ${code}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `promoCodes/${code}`);
  }
}

// ---- Live Market Prices ----
export async function listMarketPrices(): Promise<MarketPriceItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'marketPrices'), limit(100)));
    return snap.docs.map((d) => normalizeDoc<MarketPriceItem>(d.id, d.data()));
  } catch (error) {
    console.warn('Using default market prices:', error);
    return [];
  }
}

export async function saveMarketPrice(
  item: Omit<MarketPriceItem, 'updatedAt'>,
): Promise<void> {
  const path = `marketPrices/${item.id}`;
  const cleanPrice = Math.max(50, Math.min(50000000, Math.round(Number(item.price) || 0)));
  const payload: Record<string, unknown> = {
    itemType: item.itemType,
    name: item.name.trim().slice(0, 120),
    measure: item.measure.trim().slice(0, 60),
    category: item.category.trim().slice(0, 40),
    price: cleanPrice,
    updatedAt: serverTimestamp(),
  };
  if (item.previousPrice && item.previousPrice >= 50 && item.previousPrice !== cleanPrice) {
    payload.previousPrice = Math.round(item.previousPrice);
  }
  try {
    await setDoc(doc(db, 'marketPrices', item.id), payload);
    const diffLabel =
      typeof payload.previousPrice === 'number'
        ? ` (was ₦${payload.previousPrice.toLocaleString('en-NG')})`
        : '';
    await writeAuditLog(
      'UPDATE_MARKET_PRICE',
      'marketPrice',
      item.id,
      `Updated ${item.name} (${item.measure}) to ₦${cleanPrice.toLocaleString('en-NG')}${diffLabel}`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function resetMarketPrice(itemId: string, label: string): Promise<void> {
  const path = `marketPrices/${itemId}`;
  try {
    await deleteDoc(doc(db, 'marketPrices', itemId));
    await writeAuditLog('RESET_MARKET_PRICE', 'marketPrice', itemId, `Reset ${label} to default market price`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Notifications ----
export async function createNotification(userId: string, title: string, body: string): Promise<void> {
  if (!userId || userId.startsWith('demo-')) return;
  try {
    await addDoc(collection(db, 'notifications'), {
      userId,
      title: title.slice(0, 120),
      body: body.slice(0, 400),
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Notification write skipped:', error);
  }
}

export async function listUserNotifications(userId: string): Promise<AppNotification[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'notifications'), where('userId', '==', userId), limit(40)),
    );
    return snap.docs.map((d) => normalizeDoc<AppNotification>(d.id, d.data()));
  } catch (error) {
    console.warn('Could not load notifications:', error);
    return [];
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (error) {
    console.warn('Mark notification read skipped:', error);
  }
}

export async function downloadTransactionsCsv(rows: {
  reference: string;
  type: string;
  sellerName: string;
  amount: number;
  commissionAmount: number;
  netAmount: number;
  status: string;
  date: string;
}[]): Promise<void> {
  const res = await fetch('/api/reports/transactions-csv', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rows }),
  });
  if (!res.ok) {
    throw new Error('Could not export CSV report.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'foodmarket-transactions.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ---- Payment Proof Upload & Admin Review ----
export async function uploadPaymentProof(input: {
  orderId: string;
  orderNumber: string;
  customerId: string;
  customerPhone: string;
  imageDataUrl: string;
  fileName?: string;
  senderName?: string;
  senderBank?: string;
  transferRef?: string;
}): Promise<void> {
  const proofRef = doc(db, 'paymentProofs', input.orderId);
  try {
    const existingSnap = await getDoc(proofRef);
    const cleanSender = (input.senderName || '').trim().slice(0, 120);
    const cleanBank = (input.senderBank || '').trim().slice(0, 100);
    const cleanRef = (input.transferRef || '').trim().slice(0, 100);
    const cleanFile = (input.fileName || 'receipt.jpg').trim().slice(0, 160);

    if (existingSnap.exists()) {
      await updateDoc(proofRef, {
        imageDataUrl: input.imageDataUrl,
        fileName: cleanFile,
        ...(cleanSender ? { senderName: cleanSender } : {}),
        ...(cleanBank ? { senderBank: cleanBank } : {}),
        ...(cleanRef ? { transferRef: cleanRef } : {}),
        status: 'submitted',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(proofRef, {
        orderId: input.orderId,
        orderNumber: input.orderNumber,
        customerId: input.customerId,
        imageDataUrl: input.imageDataUrl,
        fileName: cleanFile,
        ...(cleanSender ? { senderName: cleanSender } : {}),
        ...(cleanBank ? { senderBank: cleanBank } : {}),
        ...(cleanRef ? { transferRef: cleanRef } : {}),
        status: 'submitted',
        uploadedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const orderUpdate: Record<string, unknown> = {
      hasPaymentProof: true,
      paymentProofStatus: 'submitted',
      updatedAt: serverTimestamp(),
    };
    if (cleanSender) orderUpdate.senderName = cleanSender;
    if (cleanBank) orderUpdate.senderBank = cleanBank;
    if (cleanRef) orderUpdate.transferRef = cleanRef;
    await updateDoc(doc(db, 'orders', input.orderId), orderUpdate);

    const trackingKey = buildOrderTrackingKey(input.orderNumber, input.customerPhone);
    if (trackingKey) {
      try {
        const tSnap = await getDoc(doc(db, 'orderTracking', trackingKey));
        if (tSnap.exists()) {
          await updateDoc(doc(db, 'orderTracking', trackingKey), {
            paymentProofStatus: 'submitted',
            updatedAt: serverTimestamp(),
          });
        }
      } catch (tErr) {
        console.warn('Order tracking proof sync skipped:', tErr);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `paymentProofs/${input.orderId}`);
  }
}

export async function getPaymentProof(orderId: string): Promise<PaymentProof | null> {
  try {
    const snap = await getDoc(doc(db, 'paymentProofs', orderId));
    if (!snap.exists()) return null;
    return normalizeDoc<PaymentProof>(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `paymentProofs/${orderId}`);
  }
}

export async function adminRejectPaymentProof(order: Order, adminNote: string): Promise<void> {
  const note = adminNote.trim().slice(0, 300) || 'Receipt could not be verified. Please re-upload a clearer screenshot.';
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'paymentProofs', order.id), {
      status: 'rejected',
      adminNote: note,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'orders', order.id), {
      paymentProofStatus: 'rejected',
      paymentProofNote: note,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    const trackingKey = buildOrderTrackingKey(order.orderNumber, order.customerPhone);
    if (trackingKey) {
      try {
        const tSnap = await getDoc(doc(db, 'orderTracking', trackingKey));
        if (tSnap.exists()) {
          await updateDoc(doc(db, 'orderTracking', trackingKey), {
            paymentProofStatus: 'rejected',
            updatedAt: serverTimestamp(),
          });
        }
      } catch (tErr) {
        console.warn('Order tracking reject sync skipped:', tErr);
      }
    }

    await createNotification(
      order.customerId,
      `Transfer receipt needs re-upload (${order.orderNumber})`,
      note,
    );
    await writeAuditLog('REJECT_PAYMENT_PROOF', 'order', order.id, `Rejected transfer receipt for ${order.orderNumber}: ${note}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `paymentProofs/${order.id}`);
  }
}

// ---- Bulk / Corporate / Event Quote Requests ----
export async function submitBulkQuote(input: {
  contactName: string;
  organization?: string;
  phone: string;
  email: string;
  buyerType: BulkQuote['buyerType'];
  preferredDate?: string;
  deliveryArea: string;
  itemsSummary: string;
  notes?: string;
}): Promise<{ quoteId: string; quoteNumber: string }> {
  const quoteNumber = `QT-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`;
  const quoteRef = doc(collection(db, 'bulkQuotes'));
  try {
    await setDoc(quoteRef, {
      quoteNumber,
      contactName: input.contactName.trim().slice(0, 120),
      ...(input.organization?.trim() ? { organization: input.organization.trim().slice(0, 120) } : {}),
      phone: input.phone.trim().slice(0, 32),
      email: input.email.trim().slice(0, 180),
      buyerType: input.buyerType,
      ...(input.preferredDate?.trim() ? { preferredDate: input.preferredDate.trim().slice(0, 20) } : {}),
      deliveryArea: input.deliveryArea.trim().slice(0, 160),
      itemsSummary: input.itemsSummary.trim().slice(0, 2000),
      ...(input.notes?.trim() ? { notes: input.notes.trim().slice(0, 600) } : {}),
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { quoteId: quoteRef.id, quoteNumber };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'bulkQuotes');
  }
}

export async function listBulkQuotes(): Promise<BulkQuote[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'bulkQuotes'), orderBy('createdAt', 'desc'), limit(100)),
    );
    return snap.docs.map((d) => normalizeDoc<BulkQuote>(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bulkQuotes');
  }
}

export async function adminUpdateBulkQuote(
  quoteId: string,
  updates: { status: BulkQuoteStatus; quotedAmount?: number; adminNote?: string },
): Promise<void> {
  try {
    const payload: Record<string, unknown> = {
      status: updates.status,
      updatedAt: serverTimestamp(),
    };
    if (updates.quotedAmount !== undefined && Number.isFinite(updates.quotedAmount)) {
      payload.quotedAmount = Math.max(0, Math.round(updates.quotedAmount));
    }
    if (updates.adminNote !== undefined) {
      payload.adminNote = updates.adminNote.trim().slice(0, 400);
    }
    await updateDoc(doc(db, 'bulkQuotes', quoteId), payload);
    await writeAuditLog('UPDATE_BULK_QUOTE', 'bulkQuote', quoteId, `Updated bulk quote status to ${updates.status}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bulkQuotes/${quoteId}`);
  }
}

// ---- Public Order Tracking (Exact Order# + Last 4 Phone Digits) ----
export async function lookupOrderTracking(
  orderNumber: string,
  phone: string,
): Promise<OrderTrackingSnapshot | null> {
  const key = buildOrderTrackingKey(orderNumber, phone);
  if (!key) return null;
  try {
    const snap = await getDoc(doc(db, 'orderTracking', key));
    if (!snap.exists()) return null;
    return normalizeDoc<OrderTrackingSnapshot>(snap.id, snap.data());
  } catch (error) {
    console.warn('Order tracking lookup failed:', error);
    return null;
  }
}

