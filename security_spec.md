# ThreatNova Firestore Security Specification

## 1. Data Invariants
1. **Owner-Only Profile & Vault Isolation**: `/users/{userId}` can only be read, created, updated, or deleted by the authenticated user where `request.auth.uid == userId`. Collection listing (`allow list`) is completely disabled to prevent user enumeration.
2. **Zero Plaintext PII in Handles**: `/handles/{handleId}` stores strictly `{ uid, handle, createdAt }` with zero emails, phone numbers, or names. Exact `get` lookup checks handle availability without enabling `list` scraping.
3. **Immutable Identity & Privilege Fields**: `uid`, `role` (`'analyst'`), and `createdAt` can never be modified after creation. Clients can never assign themselves `'admin'` or arbitrary roles.
4. **Strict Timestamp Integrity**: `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. **Client-Side Zero-Plaintext Vault**: Watchlist IDs and private analyst notes are encrypted client-side with **HKDF-SHA256 + AES-256-GCM** before writing `vaultCiphertext` / `vaultIv` / `vaultSalt` to Firestore.
6. **Handle Uniqueness**: `/handles/{handleId}` cannot be overwritten (`allow update: if false`) and requires `!exists(...)` on create, guaranteeing one owner per lowercase handle.

## 2. "Dirty Dozen" Attack Payloads (Expected: `PERMISSION_DENIED`)
1. **Cross-User Profile Read**: User A attempts `get /users/{userB}`.
2. **User Directory Scraping**: Signed-in user attempts `list /users`.
3. **Handle Enumeration**: Anonymous or signed-in user attempts `list /handles`.
4. **Privilege Escalation on Create**: User creates `/users/{uid}` with `role: "admin"`.
5. **Privilege Escalation on Update**: User updates `/users/{uid}` setting `role: "admin"`.
6. **Shadow Field Injection**: User creates `/users/{uid}` with extra field `isVerified: true`.
7. **Handle Hijacking**: User B attempts `create /handles/alice` when `/handles/alice` already exists.
8. **Handle Spoofing**: User A attempts `create /handles/bob` with `uid: "userB_uid"`.
9. **Immutable Timestamp Forgery**: User creates `/users/{uid}` with backdated `createdAt`.
10. **ID Poisoning**: User attempts `create /users/../../etc/passwd` or 500-char handle ID.
11. **Value Poisoning**: User updates `/users/{uid}` with `vaultCiphertext` exceeding 60,000 bytes or `themePalette: "hacked"`.
12. **PII Leak Attempt**: User attempts to write an `email` or `phone` field into `/handles/{handleId}`.

## 3. Rules Design Decision on Email Verification
New email/password signups must immediately reserve their handle and create their encrypted vault right after Firebase Auth creates the account (before the user opens their inbox to click the verification link). Ownership is strictly enforced (`request.auth.uid == userId` and `incoming().uid == request.auth.uid`), while the ThreatNova UI surfaces an email verification banner and resend control until verified.
