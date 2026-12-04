# EGYFLIX Firestore Security Specification

## 1. Data Invariants
1. Public visitors can read `media_items` (catalog overrides) and `site_config` (ad settings) without PII exposure.
2. Only verified admins (`request.auth.token.email_verified == true` and bootstrapped email `mmmi10na1010@gmail.com` or existing `/admins/{uid}` record) can create, update, or delete catalog items, site configuration, or admin entries.
3. Document IDs in `media_items`, `site_config`, and `admins` must match `^[a-zA-Z0-9_\\-]+$` and stay `<= 128` characters.
4. No shadow/ghost fields are allowed (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update).
5. Server timestamps (`createdAt == request.time`, `serverUpdatedAt == request.time`) and `updatedBy == request.auth.uid` are enforced; `createdAt` and `id` are immutable after creation.

## 2. Dirty Dozen Attack Vectors (Expected: PERMISSION_DENIED)
1. Unauthenticated `setDoc` on `media_items/hack`
2. Unverified-email (`email_verified: false`) user spoofing `mmmi10na1010@gmail.com`
3. Non-admin authenticated user attempting `create`/`update`/`delete` on `media_items` or `site_config`
4. Admin writing an extra ghost field (`isVerifiedAdmin: true`) in `media_items`
5. Admin attempting to forge `updatedBy` to another UID
6. Admin supplying a client-forged `createdAt` or `serverUpdatedAt` not equal to `request.time`
7. Oversized `title` (`> 200` chars) or `synopsis` (`> 2000` chars) resource poisoning
8. Oversized `genres` array (`> 10` items) or `servers` array (`> 6` items)
9. Invalid document ID containing path traversal or > 128 chars
10. Modifying immutable `id` or `createdAt` during an update on `media_items`
11. Non-admin reading `/admins/{otherUid}` (PII isolation breach)
12. Any write to `test/connection` or unknown collections (caught by global deny rule)
