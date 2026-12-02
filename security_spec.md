# Security Specification — Tumkur Realtors Firestore Rules

## 1. Data Invariants
1. **Strict Identity & Email Verification**: All administrative operations (`properties` writes, `property_notes` reads/writes, `enquiries` reads/updates, `seller_submissions` reads/updates, `seller_media` reads, `mandates` reads/updates, `site_content` writes, `admin_users` reads/writes, `deleted_properties`, `system_backups`, `audit_logs`) require `request.auth != null && request.auth.token.email_verified == true`.
2. **Role-Based Access Control (RBAC)**:
   - Only Super Admins (`tumkur.realtors@gmail.com` or an explicitly registered `'SUPER ADMIN'` in `/admins/{uid}`) may revert a `'sold'` property back to `'published'`, reassign `propertyLead`, delete properties/submissions, restore/purge deleted properties, or manage `/admin_users` and `/admins`.
   - Property Leads (`'PROPERTY LEAD'` in `/admins/{uid}`) may create/update property drafts/listings, mark listings `'sold'`/`'unavailable'`/`'draft'`, upload/manage photos in `/property_media`, review `/seller_submissions`, and update `/enquiries`.
   - Unauthenticated visitors may ONLY read `'published'` and `'sold'` properties, read `/site_content`, read `/property_media`, and create new `/enquiries` (`status == 'new'`), `/seller_submissions` (`status == 'pending_review'`), `/seller_media` (images <= 850 KB), or `/mandates` (`status == 'Active'`) with strict schema checks.
3. **Internal Data & PII Isolation**:
   - Internal `saleRemarks` are isolated in `/property_notes/{propertyId}` (never publicly readable).
   - Customer phone numbers, emails, notes, and seller submission photographs in `/enquiries`, `/mandates`, `/seller_submissions`, and `/seller_media` are readable ONLY by verified admins.
4. **Immutable Audit & Temporal Integrity**:
   - Server timestamps (`serverCreatedAt == request.time`, `serverUpdatedAt == request.time`) are enforced on create/update, and `serverCreatedAt` is immutable after creation.
   - `/audit_logs` are append-only (`update` and `delete` denied even for admins).
5. **No `get()` / `exists()` in `allow list`**:
   - Every `allow list` rule evaluates only `resource.data` and `request.auth.token`, preventing O(n) read amplification and unauthorized scraping.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Property Create**: Anonymous user attempts `create /properties/prop-fake-1` -> Denied (`isAdmin()` false).
2. **Unverified Email Spoof**: User with `email: 'tumkur.realtors@gmail.com'` and `email_verified: false` attempts `update /properties/prop-ag-102` -> Denied (`isVerifiedEmail()` false).
3. **Ghost / Shadow Field Injection**: Admin or visitor sends an extra undocumented field `isVerifiedBySystem: true` on `create /enquiries/ENQ-9999` -> Denied (`keys().hasOnly(...)` fails).
4. **ID Poisoning**: Attacker targets `/properties/` + 300-char ID or invalid characters `../admin` -> Denied (`isValidId()` fails).
5. **Value Poisoning (Oversized Description)**: Payload passes `description` of 10,000 characters on `properties` -> Denied (`description.size() <= 4000` fails).
6. **Privilege Escalation on Admin Role**: Property Lead attempts `create /admins/{uid}` with `role: 'SUPER ADMIN'` -> Denied (`isSuperAdmin()` fails).
7. **Unauthorized Sold-to-Available Revert**: Property Lead (non-Super-Admin) attempts `update /properties/prop-ag-098` changing `status` from `'sold'` to `'published'` -> Denied (terminal lock requires `isSuperAdmin()`).
8. **Unauthorized Property Lead Reassignment**: Property Lead attempts to change `propertyLead` from `'Shwetha'` to `'Other'` -> Denied (`isSuperAdmin()` required).
9. **Public PII Scraping**: Unauthenticated visitor attempts `list /enquiries` or `get /enquiries/ENQ-4091` -> Denied.
10. **Public Draft Listing Leak**: Unauthenticated visitor attempts `get /properties/prop-ag-125` (`status == 'draft'`) or `list /properties` without `status in ['published', 'sold']` -> Denied.
11. **Internal Sale Remarks Leak**: Unauthenticated visitor attempts `get /property_notes/prop-ag-098` -> Denied.
12. **Audit Log Tampering / Timestamp Forgery**: Admin attempts `update /audit_logs/log-1` or sends `serverCreatedAt` != `request.time` -> Denied.
