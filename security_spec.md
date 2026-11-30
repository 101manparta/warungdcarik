# Security Specification — Warung D’carik Soeper

## 1. Data Invariants
1. **Admin Authority**: Only verified administrators (`email_verified == true` and either bootstrapped owner email `manparta0101@gmail.com` or registered in `/admins/{uid}`) may create, update, or delete `categories`, `menu_items`, `promotions`, `packages`, `site_settings`, `admins`, or `users`.
2. **Public Read Isolation**: Unauthenticated and non-admin callers can only read active public records (`isActive == true` for `categories`, `menu_items`, `promotions`, `packages`, and `site_settings/main`). They can never read `/admins/*` or `/users/*`.
3. **Referential & Value Integrity**:
   - `menu_items.categoryId` must reference an existing document in `/categories/{categoryId}`.
   - `menu_items.price` must be a positive number (`> 0`).
   - `promotions.discountValue` must be bounded (`1..100` for percentage, `>= 0` for nominal/manual) and `menuItemIds` bounded (`1..50`).
   - `packages.normalPrice > 0`, optional `promotionalPrice >= 0 && promotionalPrice <= normalPrice`, `items` bounded (`1..30`).
4. **Temporal Integrity**: `createdAt == request.time` on creation and immutable on update; `updatedAt == request.time` on create and update.
5. **Path Variable & Payload Bounds**: Every document ID matches `^[a-zA-Z0-9_\-]+$` (max 128 chars), every string has explicit `.size()` limits, and `keys().hasOnly(...)` blocks shadow fields.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Menu Creation**: Anonymous POST to `/menu_items/hack1` -> `PERMISSION_DENIED`.
2. **Self-Assigned Admin Role**: Signed-in non-admin writes `/users/{uid}` with `{ role: 'ADMIN' }` -> `PERMISSION_DENIED`.
3. **Email Spoofing (Unverified Email)**: Caller with `email == 'manparta0101@gmail.com'` and `email_verified == false` writes `/site_settings/main` -> `PERMISSION_DENIED`.
4. **Shadow Ghost Field Injection**: Admin writes `/menu_items/item1` with extra `isVerified: true` field -> `PERMISSION_DENIED` (`hasOnly` rejection).
5. **Negative Price Tampering**: Write `/menu_items/item1` with `price: -5000` -> `PERMISSION_DENIED`.
6. **Percentage Discount > 100%**: Write `/promotions/p1` with `discountType: 'percentage', discountValue: 150` -> `PERMISSION_DENIED`.
7. **Package Promo Exceeding Normal Price**: Write `/packages/pkg1` with `normalPrice: 50000, promotionalPrice: 80000` -> `PERMISSION_DENIED`.
8. **Orphaned Menu Item**: Write `/menu_items/item2` referencing non-existent `categoryId: 'ghost_cat'` -> `PERMISSION_DENIED` (`exists()` check).
9. **ID Poisoning (Oversized/Invalid ID)**: Write `/categories/../../etc/passwd` or 200-char ID -> `PERMISSION_DENIED`.
10. **Client-Spoofed Timestamp**: Write `/categories/cat1` with `createdAt: Timestamp(2000-01-01)` instead of `request.time` -> `PERMISSION_DENIED`.
11. **Inactive Item Scraping via List**: Public user queries `categories` without `isActive == true` filter -> `PERMISSION_DENIED`.
12. **PII Leak on Users Collection**: Non-owner authenticated user reads `/users/otherUid` -> `PERMISSION_DENIED`.
