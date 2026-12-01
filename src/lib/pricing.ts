import type { Timestamp } from 'firebase/firestore';
import type { ComputedMenuPrice, FoodPackage, MenuItem, Promotion } from '../types/restaurant';

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatDateTimeID(ts?: Timestamp | null): string {
  if (!ts) return '-';
  const date = ts.toDate();
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDateID(ts?: Timestamp | null): string {
  if (!ts) return '-';
  const date = ts.toDate();
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function slugify(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || `item-${Date.now()}`;
}

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const stamp = Date.now().toString(36);
  return `${prefix}_${stamp}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function sanitizeText(value: string, maxLength = 500): string {
  return value.replace(/[<>]/g, '').trim().slice(0, maxLength);
}

export function isSafeHttpUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/assets/') || trimmed.startsWith('/src/assets/')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const TIKTOK_URL_PATTERN = /^https:\/\/(www\.|vm\.|vt\.|m\.)?tiktok\.com\/.+$/;

export function isValidTikTokUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.length < 15 || trimmed.length > 500) return false;
  return TIKTOK_URL_PATTERN.test(trimmed);
}

export function extractTikTokVideoId(url?: string | null): string {
  if (!url) return '';
  const match = url.match(/\/video\/(\d{5,30})/);
  return match ? match[1] : '';
}

export function isPromotionCurrentlyActive(promo: Promotion, nowMs = Date.now()): boolean {
  if (!promo.isActive) return false;
  const startMs = promo.startAt?.toMillis?.() ?? 0;
  const endMs = promo.endAt?.toMillis?.() ?? 0;
  return nowMs >= startMs && nowMs <= endMs;
}

export function computePromoPriceForItem(
  item: MenuItem,
  promotions: Promotion[],
  nowMs = Date.now()
): ComputedMenuPrice {
  const normalPrice = item.price;
  const activePromos = promotions.filter(
    (p) => isPromotionCurrentlyActive(p, nowMs) && p.menuItemIds.includes(item.id)
  );

  if (activePromos.length === 0) {
    return {
      normalPrice,
      finalPrice: normalPrice,
      hasActivePromo: false,
      activePromotion: null,
      discountLabel: null,
      savingsAmount: 0,
    };
  }

  let bestFinal = normalPrice;
  let bestPromo: Promotion | null = null;
  let bestLabel: string | null = null;

  for (const promo of activePromos) {
    let candidatePrice = normalPrice;
    let label = promo.name;

    if (promo.discountType === 'percentage') {
      const pct = Math.min(100, Math.max(1, promo.discountValue));
      candidatePrice = Math.round(normalPrice * (1 - pct / 100));
      label = `Hemat ${pct}%`;
    } else if (promo.discountType === 'nominal') {
      const cut = Math.max(0, promo.discountValue);
      candidatePrice = Math.max(0, normalPrice - cut);
      label = `Potongan ${formatRupiah(cut)}`;
    } else if (promo.discountType === 'manual') {
      const manual = Math.max(0, promo.discountValue);
      if (manual <= normalPrice) {
        candidatePrice = manual;
        const pct = normalPrice > 0 ? Math.round(((normalPrice - manual) / normalPrice) * 100) : 0;
        label = pct > 0 ? `Promo ${pct}%` : 'Harga Promo';
      }
    }

    if (candidatePrice >= 0 && candidatePrice < bestFinal) {
      bestFinal = candidatePrice;
      bestPromo = promo;
      bestLabel = label;
    }
  }

  if (!bestPromo || bestFinal >= normalPrice) {
    return {
      normalPrice,
      finalPrice: normalPrice,
      hasActivePromo: false,
      activePromotion: null,
      discountLabel: null,
      savingsAmount: 0,
    };
  }

  return {
    normalPrice,
    finalPrice: bestFinal,
    hasActivePromo: true,
    activePromotion: bestPromo,
    discountLabel: bestLabel,
    savingsAmount: normalPrice - bestFinal,
  };
}

export function computePackagePricing(
  pkg: FoodPackage,
  nowMs = Date.now()
): {
  normalPrice: number;
  finalPrice: number;
  hasActivePromo: boolean;
  savingsAmount: number;
} {
  const normalPrice = pkg.normalPrice;
  const promoVal = pkg.promotionalPrice;

  if (typeof promoVal !== 'number' || promoVal < 0 || promoVal >= normalPrice) {
    return {
      normalPrice,
      finalPrice: normalPrice,
      hasActivePromo: false,
      savingsAmount: 0,
    };
  }

  if (pkg.startAt && nowMs < pkg.startAt.toMillis()) {
    return { normalPrice, finalPrice: normalPrice, hasActivePromo: false, savingsAmount: 0 };
  }
  if (pkg.endAt && nowMs > pkg.endAt.toMillis()) {
    return { normalPrice, finalPrice: normalPrice, hasActivePromo: false, savingsAmount: 0 };
  }

  return {
    normalPrice,
    finalPrice: promoVal,
    hasActivePromo: true,
    savingsAmount: normalPrice - promoVal,
  };
}

export function isPromoExpiringSoon(endAt?: Timestamp | null, withinHours = 72): boolean {
  if (!endAt) return false;
  const now = Date.now();
  const end = endAt.toMillis();
  return end > now && end - now <= withinHours * 3600 * 1000;
}

export function normalizeWhatsappNumber(raw?: string | null): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('62')) {
    return digits;
  }
  return digits;
}

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_INPUT_FILE_BYTES = 10 * 1024 * 1024; // 10 MB pre-compression limit
const MAX_UPLOAD_BYTES = 2.8 * 1024 * 1024; // 2.8 MB post-compression limit

export async function optimizeImageForUpload(file: File): Promise<Blob> {
  if (!ALLOWED_IMAGE_MIME.has(file.type)) {
    throw new Error('Format file harus JPG, JPEG, PNG, atau WebP.');
  }
  if (file.size > MAX_INPUT_FILE_BYTES) {
    throw new Error('Ukuran file sumber terlalu besar (maksimal 10 MB).');
  }

  const bitmap = await createImageBitmap(file);
  const maxDimension = 1400;
  let width = bitmap.width;
  let height = bitmap.height;

  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('Browser tidak mendukung pemrosesan gambar.');
  }

  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((result) => resolve(result), 'image/webp', 0.85);
  });

  if (!blob) {
    throw new Error('Gagal mengoptimalkan gambar.');
  }
  if (blob.size > MAX_UPLOAD_BYTES) {
    const fallbackBlob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), 'image/webp', 0.65);
    });
    if (!fallbackBlob || fallbackBlob.size > MAX_UPLOAD_BYTES) {
      throw new Error('Gambar setelah kompresi masih melebihi 2.8 MB.');
    }
    return fallbackBlob;
  }
  return blob;
}
