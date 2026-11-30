/**
 * Adversarial Security Rules Specification Tests ("Dirty Dozen")
 * Can be executed against Firebase Emulator Suite when @firebase/rules-unit-testing is installed.
 */

export const DIRTY_DOZEN_PAYLOADS = [
  {
    name: '1. Unauthenticated Menu Creation',
    collection: 'menu_items',
    auth: null,
    payload: { id: 'hack1', name: 'Hack Dish', slug: 'hack-dish', categoryId: 'cat1', price: 10000, isAvailable: true, isBestSeller: false, isActive: true, sortOrder: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Self-Assigned Admin Role',
    collection: 'users',
    auth: { uid: 'attacker1', email: 'attacker@example.com', email_verified: true },
    payload: { uid: 'attacker1', email: 'attacker@example.com', role: 'ADMIN' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Unverified Email Spoofing',
    collection: 'site_settings',
    auth: { uid: 'spoof1', email: 'manparta0101@gmail.com', email_verified: false },
    payload: { restaurantName: 'Spoofed', whatsappOrderingEnabled: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Shadow Ghost Field Injection',
    collection: 'menu_items',
    auth: { uid: 'admin1', email: 'manparta0101@gmail.com', email_verified: true },
    payload: { id: 'item1', name: 'Valid', slug: 'valid', categoryId: 'cat1', price: 15000, isAvailable: true, isBestSeller: false, isActive: true, sortOrder: 1, isVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Negative Price Tampering',
    collection: 'menu_items',
    auth: { uid: 'admin1', email: 'manparta0101@gmail.com', email_verified: true },
    payload: { id: 'item2', name: 'Neg', slug: 'neg', categoryId: 'cat1', price: -5000, isAvailable: true, isBestSeller: false, isActive: true, sortOrder: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Percentage Discount > 100%',
    collection: 'promotions',
    auth: { uid: 'admin1', email: 'manparta0101@gmail.com', email_verified: true },
    payload: { id: 'p1', name: 'Bad Promo', menuItemIds: ['item1'], discountType: 'percentage', discountValue: 150, isActive: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Package Promo Exceeding Normal Price',
    collection: 'packages',
    auth: { uid: 'admin1', email: 'manparta0101@gmail.com', email_verified: true },
    payload: { id: 'pkg1', name: 'Bad Pkg', items: [{ menuItemId: 'item1', quantity: 1 }], normalPrice: 50000, promotionalPrice: 80000, isActive: true, isBestSeller: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Orphaned Menu Item Referencing Missing Category',
    collection: 'menu_items',
    auth: { uid: 'admin1', email: 'manparta0101@gmail.com', email_verified: true },
    payload: { id: 'item3', name: 'Orphan', slug: 'orphan', categoryId: 'non_existent_category', price: 20000, isAvailable: true, isBestSeller: false, isActive: true, sortOrder: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. ID Poisoning Path Injection',
    collection: 'categories',
    auth: { uid: 'admin1', email: 'manparta0101@gmail.com', email_verified: true },
    docId: '../../etc/passwd',
    payload: { id: '../../etc/passwd', name: 'Poison', slug: 'poison', sortOrder: 1, isActive: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Client-Spoofed Timestamp',
    collection: 'categories',
    auth: { uid: 'admin1', email: 'manparta0101@gmail.com', email_verified: true },
    payload: { id: 'cat2', name: 'SpoofTime', slug: 'spooftime', sortOrder: 1, isActive: true, createdAt: '2000-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Inactive Item Scraping via Public List',
    collection: 'categories',
    auth: null,
    query: 'list all without isActive == true',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. PII Leak on Users Collection',
    collection: 'users',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    docId: 'userB',
    expected: 'PERMISSION_DENIED',
  },
];
