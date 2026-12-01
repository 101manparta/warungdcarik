import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  getSeedCategoriesAsState,
  getSeedMenuItemsAsState,
  seedAuthenticMenuToFirestore,
} from '../data/authenticMenuSeed';
import { db, handleFirestoreError, OperationType, testConnection } from '../lib/firebase';
import { computePackagePricing, computePromoPriceForItem, normalizeWhatsappNumber } from '../lib/pricing';
import type {
  CartEntry,
  Category,
  ComputedMenuPrice,
  FoodPackage,
  MenuItem,
  Promotion,
  SiteSettings,
  TikTokReview,
} from '../types/restaurant';
import { useAuth } from './AuthContext';

export const DEFAULT_LOGO_ASSET = '/assets/aistudio/image_7cb7c587.png';
export const DEFAULT_HERO_ASSET = '/src/assets/images/hero_warung_liquid_glass_1796033402177.jpg';
export const DEFAULT_ABOUT_ASSET = '/src/assets/images/about_balinese_craft_1796033402568.jpg';
export const DEFAULT_LOCATION_ASSET = '/src/assets/images/location_sanur_ambiance_1796033403053.jpg';

const BASE_SITE_SETTINGS: SiteSettings = {
  restaurantName: 'Warung D’carik Soeper',
  tagline: 'Sajian Autentik di Sanur Kaja, Denpasar Selatan, Bali',
  logoUrl: DEFAULT_LOGO_ASSET,
  heroImageUrl: DEFAULT_HERO_ASSET,
  aboutImageUrl: DEFAULT_ABOUT_ASSET,
  locationImageUrl: DEFAULT_LOCATION_ASSET,
  description: '',
  address: 'Sanur Kaja, Denpasar Selatan, Bali',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Warung+D%27carik+Soeper+Sanur+Kaja+Denpasar+Selatan+Bali',
  mapsEmbedUrl: 'https://maps.google.com/maps?q=Sanur%20Kaja,%20Denpasar%20Selatan,%20Bali&t=&z=14&ie=UTF8&iwloc=&output=embed',
  whatsapp: '',
  whatsappOrderingEnabled: false,
  instagram: '',
  openingHours: '',
  footerNote: 'Warung D’carik Soeper · Sanur Kaja, Denpasar Selatan, Bali',
  contactEmail: '',
};

interface RestaurantContextValue {
  siteSettings: SiteSettings;
  hasSavedSettings: boolean;
  categories: Category[];
  menuItems: MenuItem[];
  promotions: Promotion[];
  packages: FoodPackage[];
  tiktokReviews: TikTokReview[];
  isLoading: boolean;
  isUsingInitialMenuBook: boolean;
  syncingMenuBook: boolean;
  syncMenuBookToFirestore: () => Promise<void>;
  connectionOk: boolean;
  getMenuPricing: (item: MenuItem) => ComputedMenuPrice;
  getCategoryName: (categoryId: string) => string;
  cart: CartEntry[];
  cartCount: number;
  cartTotal: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addMenuToCart: (item: MenuItem, qty?: number) => void;
  addPackageToCart: (pkg: FoodPackage, qty?: number) => void;
  updateCartQuantity: (type: 'menu' | 'package', id: string, qty: number) => void;
  clearCart: () => void;
  buildWhatsAppOrderUrl: (customerName?: string, notes?: string) => string | null;
}

const RestaurantContext = createContext<RestaurantContextValue | null>(null);

export const RestaurantProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthReady, isBootstrappedOwner, isAdmin } = useAuth();
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(BASE_SITE_SETTINGS);
  const [hasSavedSettings, setHasSavedSettings] = useState(false);
  const [rawCategories, setRawCategories] = useState<Category[]>([]);
  const [rawMenuItems, setRawMenuItems] = useState<MenuItem[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [packages, setPackages] = useState<FoodPackage[]>([]);
  const [tiktokReviews, setTiktokReviews] = useState<TikTokReview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [connectionOk, setConnectionOk] = useState(true);
  const [syncingMenuBook, setSyncingMenuBook] = useState(false);
  const autoSeedAttemptedRef = useRef(false);

  const [cart, setCart] = useState<CartEntry[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    testConnection().then((ok) => setConnectionOk(ok));
  }, []);

  useEffect(() => {
    if (!isAuthReady) return;

    let pendingLoads = 6;
    const markDone = () => {
      pendingLoads -= 1;
      if (pendingLoads <= 0) {
        setIsLoading(false);
      }
    };

    const unsubSettings = onSnapshot(
      doc(db, 'site_settings', 'main'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as SiteSettings;
          setSiteSettings({
            ...BASE_SITE_SETTINGS,
            ...data,
            restaurantName: data.restaurantName || BASE_SITE_SETTINGS.restaurantName,
            logoUrl: data.logoUrl || DEFAULT_LOGO_ASSET,
            heroImageUrl: data.heroImageUrl || DEFAULT_HERO_ASSET,
            aboutImageUrl: data.aboutImageUrl || DEFAULT_ABOUT_ASSET,
            locationImageUrl: data.locationImageUrl || DEFAULT_LOCATION_ASSET,
            address: data.address || BASE_SITE_SETTINGS.address,
            mapsUrl: data.mapsUrl || BASE_SITE_SETTINGS.mapsUrl,
            mapsEmbedUrl: data.mapsEmbedUrl || BASE_SITE_SETTINGS.mapsEmbedUrl,
          });
          setHasSavedSettings(true);
        } else {
          setSiteSettings(BASE_SITE_SETTINGS);
          setHasSavedSettings(false);
        }
        markDone();
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'site_settings/main');
      }
    );

    const catQuery = isBootstrappedOwner
      ? collection(db, 'categories')
      : query(collection(db, 'categories'), where('isActive', '==', true));

    const unsubCategories = onSnapshot(
      catQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as Category)
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
        setRawCategories(list);
        markDone();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'categories');
      }
    );

    const menuQuery = isBootstrappedOwner
      ? collection(db, 'menu_items')
      : query(collection(db, 'menu_items'), where('isActive', '==', true));

    const unsubMenu = onSnapshot(
      menuQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as MenuItem)
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
        setRawMenuItems(list);
        markDone();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'menu_items');
      }
    );

    const promoQuery = isBootstrappedOwner
      ? collection(db, 'promotions')
      : query(collection(db, 'promotions'), where('isActive', '==', true));

    const unsubPromos = onSnapshot(
      promoQuery,
      (snap) => {
        setPromotions(snap.docs.map((d) => d.data() as Promotion));
        markDone();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'promotions');
      }
    );

    const pkgQuery = isBootstrappedOwner
      ? collection(db, 'packages')
      : query(collection(db, 'packages'), where('isActive', '==', true));

    const unsubPackages = onSnapshot(
      pkgQuery,
      (snap) => {
        setPackages(snap.docs.map((d) => d.data() as FoodPackage));
        markDone();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'packages');
      }
    );

    const reviewsQuery = isBootstrappedOwner
      ? collection(db, 'tiktok_reviews')
      : query(collection(db, 'tiktok_reviews'), where('isActive', '==', true));

    const unsubReviews = onSnapshot(
      reviewsQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as TikTokReview)
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
        setTiktokReviews(list);
        markDone();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'tiktok_reviews');
      }
    );

    return () => {
      unsubSettings();
      unsubCategories();
      unsubMenu();
      unsubPromos();
      unsubPackages();
      unsubReviews();
    };
  }, [isAuthReady, isBootstrappedOwner]);

  const isUsingInitialMenuBook = !isLoading && rawCategories.length === 0 && rawMenuItems.length === 0;

  const syncMenuBookToFirestore = async () => {
    if (!isAdmin) return;
    setSyncingMenuBook(true);
    try {
      await seedAuthenticMenuToFirestore();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'categories/menu_items');
    } finally {
      setSyncingMenuBook(false);
    }
  };

  // Automatically persist transcribed menu book items into Firestore once when an admin logs in and DB is empty
  useEffect(() => {
    if (
      isAuthReady &&
      isAdmin &&
      !isLoading &&
      rawCategories.length === 0 &&
      rawMenuItems.length === 0 &&
      !autoSeedAttemptedRef.current
    ) {
      autoSeedAttemptedRef.current = true;
      seedAuthenticMenuToFirestore().catch(() => {
        // Admin can still trigger manual sync from dashboard if interrupted
      });
    }
  }, [isAuthReady, isAdmin, isLoading, rawCategories.length, rawMenuItems.length]);

  const categories = useMemo(
    () => (isUsingInitialMenuBook ? getSeedCategoriesAsState() : rawCategories),
    [isUsingInitialMenuBook, rawCategories]
  );

  const menuItems = useMemo(
    () => (isUsingInitialMenuBook ? getSeedMenuItemsAsState() : rawMenuItems),
    [isUsingInitialMenuBook, rawMenuItems]
  );

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [categories]);

  const getCategoryName = (categoryId: string) => categoryMap.get(categoryId) || 'Umum';

  const getMenuPricing = (item: MenuItem) => computePromoPriceForItem(item, promotions);

  const addMenuToCart = (item: MenuItem, qty = 1) => {
    if (!item.isAvailable || !siteSettings.whatsappOrderingEnabled || item.priceConfirmed === false) {
      return;
    }
    const pricing = getMenuPricing(item);
    setCart((prev) => {
      const idx = prev.findIndex((e) => e.type === 'menu' && e.id === item.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: updated[idx].quantity + qty,
          unitPrice: pricing.finalPrice,
          normalPrice: pricing.normalPrice,
        };
        return updated;
      }
      return [
        ...prev,
        {
          type: 'menu',
          id: item.id,
          name: item.name,
          unitPrice: pricing.finalPrice,
          normalPrice: pricing.normalPrice,
          quantity: qty,
          imageUrl: item.imageUrl,
        },
      ];
    });
  };

  const addPackageToCart = (pkg: FoodPackage, qty = 1) => {
    if (!pkg.isActive || !siteSettings.whatsappOrderingEnabled) return;
    const pricing = computePackagePricing(pkg);
    setCart((prev) => {
      const idx = prev.findIndex((e) => e.type === 'package' && e.id === pkg.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: updated[idx].quantity + qty,
          unitPrice: pricing.finalPrice,
          normalPrice: pricing.normalPrice,
        };
        return updated;
      }
      return [
        ...prev,
        {
          type: 'package',
          id: pkg.id,
          name: `Paket: ${pkg.name}`,
          unitPrice: pricing.finalPrice,
          normalPrice: pricing.normalPrice,
          quantity: qty,
          imageUrl: pkg.imageUrl,
        },
      ];
    });
  };

  const updateCartQuantity = (type: 'menu' | 'package', id: string, qty: number) => {
    setCart((prev) => {
      if (qty <= 0) {
        return prev.filter((e) => !(e.type === type && e.id === id));
      }
      return prev.map((e) => (e.type === type && e.id === id ? { ...e, quantity: qty } : e));
    });
  };

  const clearCart = () => setCart([]);

  const cartCount = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);
  const cartTotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const buildWhatsAppOrderUrl = (customerName?: string, notes?: string): string | null => {
    const waDigits = normalizeWhatsappNumber(siteSettings.whatsapp);
    if (!siteSettings.whatsappOrderingEnabled || !waDigits || cart.length === 0) {
      return null;
    }

    const lines: string[] = [
      `Halo ${siteSettings.restaurantName}, saya ingin memesan:`,
      '',
    ];

    cart.forEach((entry, index) => {
      const subtotal = entry.unitPrice * entry.quantity;
      lines.push(
        `${index + 1}. ${entry.name} x${entry.quantity} — Rp ${subtotal.toLocaleString('id-ID')}`
      );
    });

    lines.push('');
    lines.push(`Total Perkiraan: Rp ${cartTotal.toLocaleString('id-ID')}`);
    if (customerName?.trim()) {
      lines.push(`Nama Pemesan: ${customerName.trim()}`);
    }
    if (notes?.trim()) {
      lines.push(`Catatan: ${notes.trim()}`);
    }

    const encoded = encodeURIComponent(lines.join('\n'));
    return `https://wa.me/${waDigits}?text=${encoded}`;
  };

  return (
    <RestaurantContext.Provider
      value={{
        siteSettings,
        hasSavedSettings,
        categories,
        menuItems,
        promotions,
        packages,
        tiktokReviews,
        isLoading,
        isUsingInitialMenuBook,
        syncingMenuBook,
        syncMenuBookToFirestore,
        connectionOk,
        getMenuPricing,
        getCategoryName,
        cart,
        cartCount,
        cartTotal,
        isCartOpen,
        setIsCartOpen,
        addMenuToCart,
        addPackageToCart,
        updateCartQuantity,
        clearCart,
        buildWhatsAppOrderUrl,
      }}
    >
      {children}
    </RestaurantContext.Provider>
  );
};

export function useRestaurant(): RestaurantContextValue {
  const ctx = useContext(RestaurantContext);
  if (!ctx) {
    throw new Error('useRestaurant must be used inside RestaurantProvider');
  }
  return ctx;
}
