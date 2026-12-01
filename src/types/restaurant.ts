import type { Timestamp } from 'firebase/firestore';

export type DiscountType = 'percentage' | 'nominal' | 'manual';

export interface AdminDoc {
  uid: string;
  email: string;
  createdAt: Timestamp;
}

export interface UserDoc {
  uid: string;
  email: string;
  role: 'ADMIN' | 'STAFF';
  createdAt: Timestamp;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface MenuItem {
  id: string;
  name: string;
  slug: string;
  description?: string;
  categoryId: string;
  imageUrl?: string;
  price: number;
  isAvailable: boolean;
  isBestSeller: boolean;
  isActive: boolean;
  needsConfirmation?: boolean;
  priceConfirmed?: boolean;
  sortOrder: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Promotion {
  id: string;
  name: string;
  menuItemIds: string[];
  discountType: DiscountType;
  discountValue: number;
  startAt: Timestamp;
  endAt: Timestamp;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface PackageItemEntry {
  menuItemId: string;
  name: string;
  quantity: number;
}

export interface FoodPackage {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  items: PackageItemEntry[];
  normalPrice: number;
  promotionalPrice?: number | null;
  startAt?: Timestamp | null;
  endAt?: Timestamp | null;
  isActive: boolean;
  isBestSeller: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface SiteSettings {
  restaurantName: string;
  tagline?: string;
  logoUrl?: string;
  heroImageUrl?: string;
  aboutImageUrl?: string;
  locationImageUrl?: string;
  description?: string;
  address?: string;
  mapsUrl?: string;
  mapsEmbedUrl?: string;
  whatsapp?: string;
  whatsappOrderingEnabled: boolean;
  instagram?: string;
  openingHours?: string;
  footerNote?: string;
  contactEmail?: string;
  updatedAt?: Timestamp;
}

export interface ComputedMenuPrice {
  normalPrice: number;
  finalPrice: number;
  hasActivePromo: boolean;
  activePromotion: Promotion | null;
  discountLabel: string | null;
  savingsAmount: number;
}

export interface CartEntry {
  type: 'menu' | 'package';
  id: string;
  name: string;
  unitPrice: number;
  normalPrice: number;
  quantity: number;
  imageUrl?: string;
}

export interface TikTokReview {
  id: string;
  tiktokUrl: string;
  videoId?: string;
  title: string;
  authorName?: string;
  thumbnailUrl?: string;
  caption?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

