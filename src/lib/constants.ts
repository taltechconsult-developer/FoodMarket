import type { Category, PlatformSettings, Product, SellerProfile } from '../types/marketplace.ts';

export const IMAGES = {
  logo: '/src/assets/images/foodmarket_logo_1797931956289.jpg',
  hero: '/src/assets/images/hero_nigerian_market_1797929626329.jpg',
  rice: '/src/assets/images/v2_ofada_rice_1798059235792.jpg',
  foreignRice: '/src/assets/images/v2_foreign_rice_1798059239167.jpg',
  localRice: '/src/assets/images/v2_local_rice_1798059236981.jpg',
  garriBeans: '/src/assets/images/v2_ijebu_garri_1798059237446.jpg',
  honeyBeans: '/src/assets/images/v2_honey_beans_1798059237395.jpg',
  whiteBeans: '/src/assets/images/v2_white_beans_1798059251130.jpg',
  oils: '/src/assets/images/v2_palm_oil_1798059252277.jpg',
  groundnutOil: '/src/assets/images/v2_groundnut_oil_1798059251413.jpg',
  egusiSeeds: '/src/assets/images/v2_egusi_seeds_1798059252877.jpg',
  seafoodSpices: '/src/assets/images/v2_smoked_crayfish_1798059253209.jpg',
  driedFish: '/src/assets/images/v2_dried_fish_1798059266531.jpg',
  yamFlour: '/src/assets/images/v2_yam_flour_1798059264790.jpg',
  semovitaFlour: '/src/assets/images/v2_semovita_1798059266255.jpg',
  cassavaFlour: '/src/assets/images/v2_cassava_flour_1798059267187.jpg',
  yamProduce: '/src/assets/images/v2_puna_yam_1798059267832.jpg',
  instantNoodles: '/src/assets/images/prod_instant_noodles_1798059011135.jpg',
  spaghettiPasta: '/src/assets/images/prod_spaghetti_pasta_1798059012343.jpg',
  evaporatedMilk: '/src/assets/images/prod_evaporated_milk_1798059011822.jpg',
  cocoaBeverage: '/src/assets/images/prod_cocoa_beverage_1798059010585.jpg',
  breakfastCereal: '/src/assets/images/prod_breakfast_cereal_1798059024556.jpg',
  cannedGoods: '/src/assets/images/prod_canned_goods_1798059026580.jpg',
  seasoningSpices: '/src/assets/images/prod_seasoning_spices_1798059027123.jpg',
  householdConsumables: '/src/assets/images/prod_household_consumables_1798059024728.jpg',
} as const;

export const ORDER_PHONE_PRIMARY = '08070630514';
export const ORDER_PHONE_SECONDARY = '08185124969';

export const NIGERIAN_STATES = [
  'Lagos',
  'Ogun',
  'Oyo',
  'Abuja (FCT)',
  'Rivers',
  'Kano',
  'Enugu',
  'Kaduna',
  'Delta',
  'Anambra',
];

export const LAGOS_CITIES = [
  'Ikeja',
  'Lekki',
  'Victoria Island',
  'Ikoyi',
  'Yaba',
  'Surulere',
  'Gbagada',
  'Ajah',
  'Ogba',
  'Festac Town',
  'Maryland',
  'Ikorodu',
  'Badagry',
  'Magodo',
];

export const LAGOS_DELIVERY_ZONES = [
  {
    id: 'mainland',
    label: 'Lagos Mainland',
    fee: 2000,
    cities: ['Ikeja', 'Yaba', 'Surulere', 'Gbagada', 'Ogba', 'Maryland', 'Magodo', 'Ketu', 'Festac Town'],
  },
  {
    id: 'island',
    label: 'Lagos Island',
    fee: 3000,
    cities: ['Victoria Island', 'Ikoyi'],
  },
  {
    id: 'lekki-ajah',
    label: 'Lekki & Ajah Corridor',
    fee: 3500,
    cities: ['Lekki', 'Ajah'],
  },
  {
    id: 'outskirts',
    label: 'Ikorodu & Badagry',
    fee: 4500,
    cities: ['Ikorodu', 'Badagry'],
  },
  {
    id: 'interstate',
    label: 'Outside Lagos (Interstate)',
    fee: 6000,
    cities: [],
  },
];

export function getDeliveryZone(state: string, city: string) {
  if (state !== 'Lagos') return LAGOS_DELIVERY_ZONES[4];
  const found = LAGOS_DELIVERY_ZONES.find((z) =>
    z.cities.some((c) => c.toLowerCase() === city.toLowerCase()),
  );
  return found || LAGOS_DELIVERY_ZONES[0];
}

export interface FoodBundleItem {
  name: string;
  measure: string;
}

export interface FoodBundle {
  id: string;
  title: string;
  price: number;
  items: FoodBundleItem[];
  productIds: string[];
}

export const WHATSAPP_ORDER_NUMBER = '2348070630514';

export const PANTRY_BUNDLES: FoodBundle[] = [
  {
    id: 'bundle-family-food',
    title: 'Family Food Bundle',
    price: 25000,
    items: [
      { name: 'Rice', measure: '1 Paint + 2 Derica' },
      { name: 'Beans', measure: '6 Derica' },
      { name: 'Garri', measure: '1 Paint' },
      { name: 'Groundnut Oil', measure: '1L' },
      { name: 'Seasoning', measure: '1 pack' },
    ],
    productIds: [],
  },
  {
    id: 'bundle-student',
    title: 'Student Bundle',
    price: 12500,
    items: [
      { name: 'Rice', measure: '6 Derica' },
      { name: 'Beans', measure: '4 Derica' },
      { name: 'Garri', measure: '1 Paint' },
      { name: 'Groundnut', measure: '1 bottle' },
    ],
    productIds: [],
  },
  {
    id: 'bundle-soup',
    title: 'Soup Bundle',
    price: 15000,
    items: [
      { name: 'Garri', measure: '1 Paint' },
      { name: 'Egusi', measure: '2 Derica' },
      { name: 'Palm Oil', measure: '1L' },
      { name: 'Crayfish', measure: '1 Paint' },
      { name: 'Seasoning', measure: '2 packs' },
    ],
    productIds: [],
  },
  {
    id: 'bundle-breakfast',
    title: 'Breakfast Bundle',
    price: 9500,
    items: [
      { name: 'Garri', measure: '1 Paint' },
      { name: 'Sugar', measure: '2 Derica' },
      { name: 'Milk', measure: '1 tin' },
      { name: 'Groundnut', measure: '1 bottle' },
    ],
    productIds: [],
  },
  {
    id: 'bundle-jollof',
    title: 'Jollof Bundle',
    price: 18000,
    items: [
      { name: 'Rice', measure: '1 Paint' },
      { name: 'Oil', measure: '1L' },
      { name: 'Tomato Paste', measure: '3 tins' },
      { name: 'Seasoning', measure: '2 packs' },
      { name: 'Onion', measure: '1 Paint' },
    ],
    productIds: [],
  },
  {
    id: 'bundle-swallow',
    title: 'Swallow Bundle',
    price: 14000,
    items: [
      { name: 'Garri', measure: '2 Paints' },
      { name: 'Egusi', measure: '2 Derica' },
      { name: 'Palm Oil', measure: '1L' },
      { name: 'Stockfish', measure: 'small' },
      { name: 'Pepper', measure: '2 Derica' },
    ],
    productIds: [],
  },
  {
    id: 'bundle-big-family',
    title: 'Big Family Bundle',
    price: 45000,
    items: [
      { name: 'Rice', measure: '2 Paints + 4 Derica' },
      { name: 'Beans', measure: '10 Derica' },
      { name: 'Garri', measure: '2 Paints' },
      { name: 'Oil', measure: '2L' },
      { name: 'Seasoning', measure: '3 packs' },
    ],
    productIds: [],
  },
  {
    id: 'bundle-bachelor',
    title: 'Bachelor Bundle',
    price: 7500,
    items: [
      { name: 'Rice', measure: '4 Derica' },
      { name: 'Beans', measure: '2 Derica' },
      { name: 'Garri', measure: '1 Paint' },
      { name: 'Seasoning', measure: '1 pack' },
    ],
    productIds: [],
  },
];

export function buildBundleWhatsAppUrl(bundle: FoodBundle): string {
  const itemLines = bundle.items.map((item) => `- ${item.name}: ${item.measure}`).join('\n');
  const message = `Hello FoodMarket, I would like to order the ${bundle.title} (${formatNaira(bundle.price)}):\n${itemLines}\n\nPlease confirm availability and Lagos delivery.`;
  return `https://wa.me/${WHATSAPP_ORDER_NUMBER}?text=${encodeURIComponent(message)}`;
}

export type BuilderCategory = 'all' | 'grains' | 'soup' | 'extras';

export interface BuilderStaple {
  id: string;
  name: string;
  measure: string;
  price: number;
  category: Exclude<BuilderCategory, 'all'>;
}

export const DEFAULT_BUILDER_STAPLES: BuilderStaple[] = [
  { id: 'rice-derica', name: 'Rice', measure: '1 Derica', price: 2500, category: 'grains' },
  { id: 'rice-paint', name: 'Rice', measure: '1 Paint', price: 9000, category: 'grains' },
  { id: 'beans-derica', name: 'Beans', measure: '1 Derica', price: 2200, category: 'grains' },
  { id: 'garri-paint', name: 'Garri', measure: '1 Paint', price: 3800, category: 'grains' },
  { id: 'egusi-derica', name: 'Egusi', measure: '1 Derica', price: 3500, category: 'soup' },
  { id: 'palm-oil-1l', name: 'Palm Oil', measure: '1L', price: 2800, category: 'soup' },
  { id: 'groundnut-oil-1l', name: 'Groundnut Oil', measure: '1L', price: 3200, category: 'soup' },
  { id: 'crayfish-paint', name: 'Crayfish', measure: '1 Paint', price: 4200, category: 'soup' },
  { id: 'pepper-derica', name: 'Pepper', measure: '1 Derica', price: 2000, category: 'soup' },
  { id: 'onion-paint', name: 'Onion', measure: '1 Paint', price: 2500, category: 'soup' },
  { id: 'tomato-paste', name: 'Tomato Paste', measure: '1 Tin', price: 1200, category: 'soup' },
  { id: 'seasoning-pack', name: 'Seasoning', measure: '1 Pack', price: 1800, category: 'soup' },
  { id: 'sugar-derica', name: 'Sugar', measure: '1 Derica', price: 1900, category: 'extras' },
  { id: 'milk-tin', name: 'Milk', measure: '1 Tin', price: 1200, category: 'extras' },
  { id: 'groundnut-bottle', name: 'Groundnut', measure: '1 Bottle', price: 1500, category: 'extras' },
];

export const DEMO_PROMO_CODES = [
  {
    id: 'WELCOME5',
    code: 'WELCOME5',
    discountType: 'percent' as const,
    value: 5,
    minOrderAmount: 15000,
    active: true,
    description: '5% off orders from ₦15,000 for Lagos shoppers.',
  },
  {
    id: 'LAGOS2000',
    code: 'LAGOS2000',
    discountType: 'fixed' as const,
    value: 2000,
    minOrderAmount: 35000,
    active: true,
    description: '₦2,000 instant savings on pantry orders above ₦35,000.',
  },
];

export function getEffectiveUnitPrice(product: {
  price: number;
  bulkMinQty?: number;
  bulkPrice?: number;
}, quantity: number): number {
  if (product.bulkMinQty && product.bulkPrice && product.bulkPrice > 0 && quantity >= product.bulkMinQty) {
    return product.bulkPrice;
  }
  return product.price;
}

export const NIGERIAN_BANKS = [
  'Access Bank',
  'First Bank of Nigeria',
  'Guaranty Trust Bank (GTBank)',
  'United Bank for Africa (UBA)',
  'Zenith Bank',
  'Fidelity Bank',
  'First City Monument Bank (FCMB)',
  'Stanbic IBTC Bank',
  'Sterling Bank',
  'Union Bank',
  'Wema Bank',
  'Kuda Bank',
  'OPay',
  'Moniepoint MFB',
];

export const PRODUCT_UNITS = [
  '1kg',
  '2kg',
  '5kg',
  '10kg',
  '25kg',
  '50kg',
  '1 litre',
  '5 litres',
  '25 litres',
  'Per bag',
  'Per carton',
  'Per piece',
];

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  brandName: 'FoodMarket',
  logoUrl: IMAGES.logo,
  tagline: 'Fresh Nigerian foodstuff delivered from verified Lagos vendors.',
  supportEmail: 'support@foodmarket.ng',
  supportPhone: `${ORDER_PHONE_PRIMARY} / ${ORDER_PHONE_SECONDARY}`,
  commissionRate: 10,
  defaultDeliveryFee: 2500,
  freeDeliveryThreshold: 120000,
  deliveryPolicy:
    'Vendors arrange direct dispatch across Lagos within 24–48 hours of confirmed payment. Inspect perishables upon delivery and report issues within 12 hours.',
  paystackMode: 'test',
};

export const INITIAL_CATEGORIES: Category[] = [
  { id: 'rice-grains', name: 'Rice & Grains', slug: 'rice-grains', description: 'Ofada, local parboiled, foreign long-grain rice, millet, and guinea corn.', imageUrl: '', sortOrder: 1 },
  { id: 'beans-legumes', name: 'Beans & Legumes', slug: 'beans-legumes', description: 'Oloyin honey beans, white drum beans, brown beans, and soy beans.', imageUrl: '', sortOrder: 2 },
  { id: 'garri-cassava', name: 'Garri & Cassava Products', slug: 'garri-cassava', description: 'Crispy Ijebu garri, Bendel yellow garri, cassava flour (lafun), and starch.', imageUrl: '', sortOrder: 3 },
  { id: 'oils', name: 'Palm Oil & Groundnut Oil', slug: 'oils', description: 'Unrefined red palm oil, cold-pressed groundnut oil, and vegetable oil.', imageUrl: '', sortOrder: 4 },
  { id: 'cooking-ingredients', name: 'Cooking Ingredients', slug: 'cooking-ingredients', description: 'Egusi melon seeds, ogbono, iru locust beans, and tomato paste.', imageUrl: '', sortOrder: 5 },
  { id: 'yam-yam-flour', name: 'Yam & Yam Flour', slug: 'yam-yam-flour', description: 'Fresh Puna yam tubers, Benue yam, and finely milled elubo yam flour.', imageUrl: '', sortOrder: 6 },
  { id: 'semovita-wheat', name: 'Semovita & Wheat Products', slug: 'semovita-wheat', description: 'Semovita, wheat meal, poundo yam flour, and whole grain oats.', imageUrl: '', sortOrder: 7 },
  { id: 'spices-seasonings', name: 'Spices & Seasonings', slug: 'spices-seasonings', description: 'Cameroon pepper, suya spice, curry, thyme, ginger, and stock cubes.', imageUrl: '', sortOrder: 8 },
  { id: 'crayfish-seafood', name: 'Crayfish & Dried Seafood', slug: 'crayfish-seafood', description: 'Whole smoked crayfish, dried cat fish, stockfish, and bonga fish.', imageUrl: '', sortOrder: 9 },
  { id: 'tubers-vegetables', name: 'Tubers & Vegetables', slug: 'tubers-vegetables', description: 'Sweet potatoes, plantain, fresh ata rodo, tatashe, and onions.', imageUrl: '', sortOrder: 10 },
  { id: 'packaged-food', name: 'Packaged Food Products', slug: 'packaged-food', description: 'Noodles, pasta, milk, beverages, cereals, and canned goods.', imageUrl: '', sortOrder: 11 },
  { id: 'household-consumables', name: 'Other Household Consumables', slug: 'household-consumables', description: 'Everyday pantry staples, baking supplies, sugar, salt, and provisions.', imageUrl: '', sortOrder: 12 },
];

export const DEMO_SELLERS: SellerProfile[] = [
  {
    id: 'demo-seller-mile12',
    ownerId: 'demo-seller-mile12',
    businessName: 'Mile 12 Harvest Co.',
    slug: 'mile-12-harvest-co',
    description: 'Direct bulk grains, fresh tubers, and stone-free Ofada rice sourced weekly from Ogun and Benue farming cooperatives.',
    city: 'Ketu',
    state: 'Lagos',
    deliveryFee: 2500,
    deliveryPolicy: 'Same-day dispatch for orders confirmed before 11am on Lagos Mainland and Island.',
    status: 'approved',
    rating: 4.9,
    reviewCount: 48,
    isDemo: true,
  },
  {
    id: 'demo-seller-edo-oils',
    ownerId: 'demo-seller-edo-oils',
    businessName: 'Bini Pure Oils & Spices',
    slug: 'bini-pure-oils-spices',
    description: 'Unadulterated red palm oil pressed in Edo State, clean groundnut oil, smoked crayfish, and hand-picked soup ingredients.',
    city: 'Yaba',
    state: 'Lagos',
    deliveryFee: 2000,
    deliveryPolicy: 'Sealed leak-proof jerrycans and glass bottles delivered across Lagos within 24 hours.',
    status: 'approved',
    rating: 4.8,
    reviewCount: 36,
    isDemo: true,
  },
  {
    id: 'demo-seller-ijebu-pantry',
    ownerId: 'demo-seller-ijebu-pantry',
    businessName: 'Ijebu Roots Pantry',
    slug: 'ijebu-roots-pantry',
    description: 'Crisp sour Ijebu garri, dried honey beans, pure yam flour (elubo), and everyday family swallow staples.',
    city: 'Lekki',
    state: 'Lagos',
    deliveryFee: 3000,
    deliveryPolicy: 'Direct rider delivery around Lekki, Ajah, Victoria Island, Ikoyi, and Surulere.',
    status: 'approved',
    rating: 4.7,
    reviewCount: 29,
    isDemo: true,
  },
];

export const DEMO_PRODUCTS: Product[] = [
  {
    id: 'demo-prod-ofada-5kg',
    sellerId: 'demo-seller-mile12',
    sellerName: 'Mile 12 Harvest Co.',
    categoryId: 'rice-grains',
    categoryName: 'Rice & Grains',
    name: 'Stone-Free Ofada Rice',
    description: 'Aromatic unpolished brown Ofada rice harvested in Ogun State. Thoroughly destoned, triple-cleaned, and ideal for classic Ayamase and Ofada sauce.',
    price: 18500,
    compareAtPrice: 21000,
    unit: '5kg',
    minOrderQty: 1,
    stock: 64,
    bulkMinQty: 4,
    bulkPrice: 17200,
    imageUrl: IMAGES.rice,
    location: 'Ketu, Lagos',
    featured: true,
    isBestSeller: true,
    isSpecialOffer: true,
    rating: 4.9,
    reviewCount: 31,
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-prod-foreign-rice-50kg',
    sellerId: 'demo-seller-mile12',
    sellerName: 'Mile 12 Harvest Co.',
    categoryId: 'rice-grains',
    categoryName: 'Rice & Grains',
    name: 'Long-Grain Parboiled Foreign Rice',
    description: 'Clean non-sticky long-grain parboiled rice packed in durable 50kg sacks for households, caterers, and offices.',
    price: 82000,
    unit: '50kg',
    minOrderQty: 1,
    stock: 22,
    imageUrl: IMAGES.foreignRice,
    location: 'Ketu, Lagos',
    isBestSeller: true,
    rating: 4.8,
    reviewCount: 19,
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-prod-local-rice-25kg',
    sellerId: 'demo-seller-mile12',
    sellerName: 'Mile 12 Harvest Co.',
    categoryId: 'rice-grains',
    categoryName: 'Rice & Grains',
    name: 'Nigerian Local Parboiled Rice',
    description: 'Freshly milled local Nigerian rice with zero stones and sweet aroma. Perfect for everyday jollof, fried rice, and white rice.',
    price: 39500,
    unit: '25kg',
    minOrderQty: 1,
    stock: 30,
    imageUrl: IMAGES.localRice,
    location: 'Ketu, Lagos',
    isNewArrival: true,
    rating: 4.6,
    reviewCount: 14,
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-prod-garri-ijebu-10kg',
    sellerId: 'demo-seller-ijebu-pantry',
    sellerName: 'Ijebu Roots Pantry',
    categoryId: 'garri-cassava',
    categoryName: 'Garri & Cassava Products',
    name: 'Crispy White Garri Ijebu',
    description: 'Traditionally roasted, dry, tangy Ijebu cassava granules with zero chaff. Great for soaking cold with groundnuts or making smooth eba.',
    price: 12500,
    compareAtPrice: 14000,
    unit: '10kg',
    minOrderQty: 1,
    stock: 80,
    bulkMinQty: 5,
    bulkPrice: 11500,
    imageUrl: IMAGES.garriBeans,
    location: 'Lekki, Lagos',
    featured: true,
    isBestSeller: true,
    isSpecialOffer: true,
    rating: 4.9,
    reviewCount: 42,
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-prod-brown-beans-5kg',
    sellerId: 'demo-seller-ijebu-pantry',
    sellerName: 'Ijebu Roots Pantry',
    categoryId: 'beans-legumes',
    categoryName: 'Beans & Legumes',
    name: 'Sweet Oloyin Honey Beans',
    description: 'Sorted, weevil-free Nigerian brown honey beans that cook soft and sweet quickly without excessive water.',
    price: 14800,
    unit: '5kg',
    minOrderQty: 1,
    stock: 48,
    imageUrl: IMAGES.honeyBeans,
    location: 'Lekki, Lagos',
    featured: true,
    rating: 4.8,
    reviewCount: 27,
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-prod-white-beans-5kg',
    sellerId: 'demo-seller-ijebu-pantry',
    sellerName: 'Ijebu Roots Pantry',
    categoryId: 'beans-legumes',
    categoryName: 'Beans & Legumes',
    name: 'Clean White Drum Beans',
    description: 'Carefully picked white beans ideal for fluffy moimoi, crispy akara, and hearty porridge.',
    price: 13200,
    unit: '5kg',
    minOrderQty: 1,
    stock: 39,
    imageUrl: IMAGES.whiteBeans,
    location: 'Lekki, Lagos',
    isNewArrival: true,
    rating: 4.7,
    reviewCount: 16,
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-prod-palm-oil-5l',
    sellerId: 'demo-seller-edo-oils',
    sellerName: 'Bini Pure Oils & Spices',
    categoryId: 'oils',
    categoryName: 'Palm Oil & Groundnut Oil',
    name: 'Unrefined Red Palm Oil',
    description: 'Rich, bright red Edo palm oil with zero additives or dyes. Bottled fresh in tamper-evident 5-litre containers.',
    price: 15500,
    compareAtPrice: 17200,
    unit: '5 litres',
    minOrderQty: 1,
    stock: 54,
    bulkMinQty: 4,
    bulkPrice: 14400,
    imageUrl: IMAGES.oils,
    location: 'Yaba, Lagos',
    featured: true,
    isBestSeller: true,
    isSpecialOffer: true,
    rating: 4.9,
    reviewCount: 38,
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-prod-groundnut-oil-5l',
    sellerId: 'demo-seller-edo-oils',
    sellerName: 'Bini Pure Oils & Spices',
    categoryId: 'oils',
    categoryName: 'Palm Oil & Groundnut Oil',
    name: 'Pure Golden Groundnut Oil',
    description: 'Clean, light-tasting cold-pressed groundnut cooking oil for frying, stews, and everyday home cooking.',
    price: 19200,
    unit: '5 litres',
    minOrderQty: 1,
    stock: 41,
    imageUrl: IMAGES.groundnutOil,
    location: 'Yaba, Lagos',
    isNewArrival: true,
    rating: 4.8,
    reviewCount: 22,
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-prod-egusi-2kg',
    sellerId: 'demo-seller-edo-oils',
    sellerName: 'Bini Pure Oils & Spices',
    categoryId: 'cooking-ingredients',
    categoryName: 'Cooking Ingredients',
    name: 'Hand-Peeled Egusi Melon Seeds',
    description: 'Dry, bright, freshly shelled whole egusi seeds ready to blend thick and rich for traditional Nigerian soups.',
    price: 9400,
    unit: '2kg',
    minOrderQty: 1,
    stock: 60,
    imageUrl: IMAGES.egusiSeeds,
    location: 'Yaba, Lagos',
    featured: true,
    rating: 4.8,
    reviewCount: 25,
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-prod-crayfish-1kg',
    sellerId: 'demo-seller-edo-oils',
    sellerName: 'Bini Pure Oils & Spices',
    categoryId: 'crayfish-seafood',
    categoryName: 'Crayfish & Dried Seafood',
    name: 'Whole Smoked Oron Crayfish',
    description: 'Sand-free, aromatic whole dried crayfish carefully sorted and packaged to preserve natural umami flavour.',
    price: 11800,
    unit: '1kg',
    minOrderQty: 1,
    stock: 35,
    imageUrl: IMAGES.seafoodSpices,
    location: 'Yaba, Lagos',
    featured: true,
    isBestSeller: true,
    rating: 4.9,
    reviewCount: 33,
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-prod-dried-fish-1kg',
    sellerId: 'demo-seller-edo-oils',
    sellerName: 'Bini Pure Oils & Spices',
    categoryId: 'crayfish-seafood',
    categoryName: 'Crayfish & Dried Seafood',
    name: 'Oven-Dried Mangala Fish',
    description: 'Crisp, clean oven-dried fish with rich smoky aroma. Ready for egusi, okro, vegetable soup, and beans porridge.',
    price: 14500,
    unit: '1kg',
    minOrderQty: 1,
    stock: 19,
    imageUrl: IMAGES.driedFish,
    location: 'Yaba, Lagos',
    isNewArrival: true,
    rating: 4.7,
    reviewCount: 15,
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-prod-yam-flour-5kg',
    sellerId: 'demo-seller-ijebu-pantry',
    sellerName: 'Ijebu Roots Pantry',
    categoryId: 'yam-yam-flour',
    categoryName: 'Yam & Yam Flour',
    name: 'Oke-Ogun Yam Flour (Elubo)',
    description: 'Smoothly milled pure yam flour with zero cassava fillers. Produces silky, lump-free amala every time.',
    price: 13800,
    unit: '5kg',
    minOrderQty: 1,
    stock: 46,
    imageUrl: IMAGES.yamFlour,
    location: 'Lekki, Lagos',
    isBestSeller: true,
    rating: 4.8,
    reviewCount: 28,
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-prod-semovita-5kg',
    sellerId: 'demo-seller-ijebu-pantry',
    sellerName: 'Ijebu Roots Pantry',
    categoryId: 'semovita-wheat',
    categoryName: 'Semovita & Wheat Products',
    name: 'Fortified Golden Semovita',
    description: 'Vitamin-enriched smooth semovita meal sealed in moisture-resistant 5kg bags for quick, nourishing swallow.',
    price: 9800,
    unit: '5kg',
    minOrderQty: 1,
    stock: 72,
    imageUrl: IMAGES.semovitaFlour,
    location: 'Lekki, Lagos',
    rating: 4.7,
    reviewCount: 21,
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-prod-cassava-flour-5kg',
    sellerId: 'demo-seller-mile12',
    sellerName: 'Mile 12 Harvest Co.',
    categoryId: 'garri-cassava',
    categoryName: 'Garri & Cassava Products',
    name: 'White Cassava Flour (Lafun)',
    description: 'Sun-dried, finely sifted white cassava flour sourced directly from Ogun farms for smooth everyday lafun.',
    price: 8900,
    unit: '5kg',
    minOrderQty: 1,
    stock: 44,
    imageUrl: IMAGES.cassavaFlour,
    location: 'Ketu, Lagos',
    isNewArrival: true,
    rating: 4.6,
    reviewCount: 11,
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-prod-puna-yam-piece',
    sellerId: 'demo-seller-mile12',
    sellerName: 'Mile 12 Harvest Co.',
    categoryId: 'tubers-vegetables',
    categoryName: 'Tubers & Vegetables',
    name: 'Large Benue Puna Yam Tuber',
    description: 'Sweet, dense white-flesh Benue yam tuber carefully selected for boiling, pounding, frying, or roasting.',
    price: 4200,
    unit: 'Per piece',
    minOrderQty: 1,
    stock: 95,
    imageUrl: IMAGES.yamProduce,
    location: 'Ketu, Lagos',
    isSpecialOffer: true,
    compareAtPrice: 4900,
    rating: 4.9,
    reviewCount: 24,
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-prod-noodles-carton',
    sellerId: 'demo-seller-ijebu-pantry',
    sellerName: 'Ijebu Pantry Staples',
    categoryId: 'packaged-food',
    categoryName: 'Packaged Food Products',
    name: 'Indomie Chicken Noodles Carton (70g × 40)',
    description: 'Full sealed carton of Nigerian instant chicken-flavour noodles containing 40 individual 70g packs with seasoning sachets inside — ideal for families, students, and quick meals.',
    price: 11500,
    unit: 'Per carton',
    minOrderQty: 1,
    stock: 72,
    imageUrl: IMAGES.instantNoodles,
    location: 'Yaba, Lagos',
    isNewArrival: true,
    isSpecialOffer: true,
    compareAtPrice: 12800,
    rating: 4.9,
    reviewCount: 38,
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-prod-spaghetti-pasta',
    sellerId: 'demo-seller-ijebu-pantry',
    sellerName: 'Ijebu Pantry Staples',
    categoryId: 'packaged-food',
    categoryName: 'Packaged Food Products',
    name: 'Golden Durum Spaghetti Pasta (500g × 10)',
    description: 'Value bundle of 10 sealed 500g packets of firm, non-sticky durum wheat spaghetti. Cooks evenly for Nigerian stir-fry spaghetti, jollof pasta, or tomato stew.',
    price: 8800,
    unit: 'Pack of 10',
    minOrderQty: 1,
    stock: 64,
    imageUrl: IMAGES.spaghettiPasta,
    location: 'Yaba, Lagos',
    rating: 4.7,
    reviewCount: 19,
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-prod-evaporated-milk',
    sellerId: 'demo-seller-ijebu-pantry',
    sellerName: 'Ijebu Pantry Staples',
    categoryId: 'packaged-food',
    categoryName: 'Packaged Food Products',
    name: 'Creamy Evaporated Milk (12 Tins Pack)',
    description: 'Rich, vitamin-fortified full-cream evaporated milk packed in 12 easy-store tins. Perfect for garri soaking, breakfast tea, custard, pap, oats, and baking.',
    price: 9600,
    unit: 'Pack of 12',
    minOrderQty: 1,
    stock: 58,
    imageUrl: IMAGES.evaporatedMilk,
    location: 'Yaba, Lagos',
    rating: 4.8,
    reviewCount: 27,
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-prod-cocoa-beverage',
    sellerId: 'demo-seller-ijebu-pantry',
    sellerName: 'Ijebu Pantry Staples',
    categoryId: 'packaged-food',
    categoryName: 'Packaged Food Products',
    name: 'Rich Cocoa Malt Beverage Tin (800g)',
    description: 'Smooth chocolate malt beverage drink mix packed in a sealed 800g family tin. Dissolves easily in hot or cold water and milk for energizing morning breakfasts.',
    price: 6900,
    unit: '800g tin',
    minOrderQty: 1,
    stock: 50,
    imageUrl: IMAGES.cocoaBeverage,
    location: 'Yaba, Lagos',
    isNewArrival: true,
    rating: 4.8,
    reviewCount: 22,
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-prod-breakfast-cereal',
    sellerId: 'demo-seller-ijebu-pantry',
    sellerName: 'Ijebu Pantry Staples',
    categoryId: 'packaged-food',
    categoryName: 'Packaged Food Products',
    name: 'Golden Toasted Corn Flakes Cereal (500g)',
    description: 'Crispy, golden maize corn flakes breakfast cereal sealed inside a fresh 500g box. Ready in seconds with cold or warm milk for kids, students, and busy workdays.',
    price: 4800,
    unit: '500g box',
    minOrderQty: 1,
    stock: 60,
    imageUrl: IMAGES.breakfastCereal,
    location: 'Yaba, Lagos',
    rating: 4.6,
    reviewCount: 15,
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-prod-canned-goods',
    sellerId: 'demo-seller-mile12',
    sellerName: 'Mile 12 Harvest Co.',
    categoryId: 'packaged-food',
    categoryName: 'Packaged Food Products',
    name: 'Pantry Canned Essentials (Tomato, Sardines & Beans)',
    description: 'Convenient 10-tin assortment containing 4 tins of rich tomato paste, 4 tins of sardines in oil, and 2 tins of baked beans in tomato sauce — ready for everyday cooking.',
    price: 10200,
    unit: '10 tins pack',
    minOrderQty: 1,
    stock: 42,
    imageUrl: IMAGES.cannedGoods,
    location: 'Ketu, Lagos',
    isSpecialOffer: true,
    compareAtPrice: 11500,
    rating: 4.8,
    reviewCount: 16,
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-prod-seasoning-mix',
    sellerId: 'demo-seller-edo-oils',
    sellerName: 'Bini Pure Oils & Produce',
    categoryId: 'spices-seasonings',
    categoryName: 'Spices & Seasonings',
    name: 'Seasoning Cubes & Nigerian Spice Set',
    description: 'Complete kitchen flavour pack containing 1 pack of bouillon seasoning cubes (100 cubes), golden curry powder, dried thyme, ground dry pepper, and aromatic bay leaves for jollof, stews, and soups.',
    price: 4500,
    unit: 'Combo pack',
    minOrderQty: 1,
    stock: 85,
    imageUrl: IMAGES.seasoningSpices,
    location: 'Surulere, Lagos',
    isNewArrival: true,
    rating: 4.9,
    reviewCount: 31,
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-prod-household-soap',
    sellerId: 'demo-seller-ijebu-pantry',
    sellerName: 'Ijebu Pantry Staples',
    categoryId: 'household-consumables',
    categoryName: 'Other Household Consumables',
    name: 'Kitchen Care & Laundry Consumables Pack',
    description: 'Everyday home essentials bundle containing lemon grease-cutting dishwashing liquid (500ml), fresh-scent laundry detergent box (2kg), soft kitchen paper towel roll, and scouring dish sponge.',
    price: 5200,
    unit: '4-item pack',
    minOrderQty: 1,
    stock: 54,
    imageUrl: IMAGES.householdConsumables,
    location: 'Yaba, Lagos',
    rating: 4.7,
    reviewCount: 14,
    status: 'approved',
    isDemo: true,
  },
];

export const DEMO_PRODUCT_IMAGE_BY_ID: Record<string, string> = Object.fromEntries(
  DEMO_PRODUCTS.map((p) => [p.id, p.imageUrl]),
);

export const TESTIMONIALS = [
  {
    name: 'Adunni Adebayo',
    role: 'Home Cook & Caterer',
    location: 'Surulere, Lagos',
    quote:
      'I bought Ofada rice from Mile 12 Harvest and palm oil from Bini Pure Oils in one checkout. Both vendors delivered the next morning, clean and accurately weighed.',
  },
  {
    name: 'Chinedu Okafor',
    role: 'Restaurant Operations Lead',
    location: 'Victoria Island, Lagos',
    quote:
      'FoodMarket replaced our chaotic weekly market runs. Having clear Naira unit weights, separate vendor sub-orders, and verified receipts saves our kitchen six hours every week.',
  },
  {
    name: 'Folake Balogun',
    role: 'Household Manager',
    location: 'Lekki Phase 1, Lagos',
    quote:
      'The Ijebu garri and Oron crayfish actually arrived dry, sand-free, and sealed properly. Knowing every vendor is reviewed by the marketplace team gives real peace of mind.',
  },
];

export function formatNaira(amount: number): string {
  return `₦${Math.round(amount).toLocaleString('en-NG')}`;
}

export function formatDate(value: unknown): string {
  if (!value) return '—';
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toLocaleDateString('en-NG', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
  const parsed = new Date(String(value));
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function isSafeUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
