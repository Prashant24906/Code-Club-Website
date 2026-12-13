# CoDE Club Firestore Security Specification

## 1. Data Invariants
1. **Master Admin Authority**: Only verified admins (`request.auth.token.email_verified == true` AND either `request.auth.token.email == "rajfulsundar18@gmail.com"` or `/admins/{uid}` exists) can create, update, or delete club content (`events`, `communities`, `members`, `quizzes`, `settings`), inspect all users, view contact submissions, or view all event registrations.
2. **PII Isolation**: User profiles (`/users/{userId}`), event registrations (`/events/{eventId}/registrations/{registrationId}`), and contact messages (`/contacts/{contactId}`) contain PII (`email`, `phone`). Blanket `isSignedIn()` reads are forbidden; `get`/`list` are strictly restricted to document owners (via `userId == uid` or `resource.data.ownerId == uid`) or verified admins.
3. **Referential Integrity (`exists()`)**: An event registration in `/events/{eventId}/registrations/{registrationId}` cannot be created unless parent `/events/{eventId}` exists (`exists(...)`) and `data.eventId == eventId`. A quiz result in `/quizResults/{resultId}` cannot be created unless parent `/quizzes/{quizId}` exists.
4. **No Self-Assigned RBAC or Shadow Fields**: `/users/{userId}` forbids `role`, `isAdmin`, or any unapproved key via strict `keys().hasAll(...) && keys().hasOnly(...)` on `create` and `affectedKeys().hasOnly(...)` on `update`.
5. **Temporal Integrity & Immortal Fields**: Server timestamps (`== request.time`) are enforced on `createdAt`/`updatedAt` at creation and `updatedAt` on update. `createdAt`, `uid`, `ownerId`, and `createdBy` remain immutable after creation.
6. **Bounded Arrays & Strings**: All IDs satisfy `isValidId()` (`^[a-zA-Z0-9_\\-]+$`, `<= 128`). All strings have explicit `.size()` bounds. Arrays (`images <= 10`, `prizePool <= 10`, `teammates <= 19`, `tags <= 20`, `questions <= 100`) are explicitly capped and element-typed at index 0.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Admin Email Spoof (`events` create)**: `auth = { uid: "att1", token: { email: "rajfulsundar18@gmail.com", email_verified: false } }` -> MUST return `PERMISSION_DENIED`.
2. **Self-Assigned Admin Role (`users/att1` create)**: `{ uid: "att1", email: "att@example.com", username: "att", role: "admin", isAdmin: true, createdAt: serverTimestamp, updatedAt: serverTimestamp }` -> MUST return `PERMISSION_DENIED`.
3. **Shadow Field Injection (`events/ev1` update)**: Non-admin or admin injecting `ghostField: true` -> MUST return `PERMISSION_DENIED`.
4. **ID Poisoning (`events/<1.5KB-junk-with-spaces>` create)**: Oversized or invalid-char document ID -> MUST return `PERMISSION_DENIED`.
5. **Cross-User PII Read (`users/victim` get & list)**: Authenticated non-admin `att1` attempts `get(/users/victim)` or `list(/users)` -> MUST return `PERMISSION_DENIED`.
6. **Unauthenticated / Unverified Write (`contacts/c1` create)**: Anonymous or `email_verified: false` caller -> MUST return `PERMISSION_DENIED`.
7. **Orphaned Registration (`events/nonexistent/registrations/r1` create)**: Missing parent `/events/nonexistent` -> MUST return `PERMISSION_DENIED`.
8. **Registration Identity Spoof (`events/ev1/registrations/r1` create)**: Caller `att1` sets `ownerId: "victim"` -> MUST return `PERMISSION_DENIED`.
9. **Quiz Score Out-of-Bounds / Forged Timestamp (`quizResults/qr1` create)**: `score: 999, total: 5` or client-supplied past timestamp in `createdAt` -> MUST return `PERMISSION_DENIED`.
10. **Non-Admin Deletion of Public Registration (`events/ev1/registrations/victimReg` delete)**: `att1` attempts to delete `victim`'s registration -> MUST return `PERMISSION_DENIED`.
11. **Oversized String / Unbounded Array Exhaustion (`communities/c1` create)**: `tags` with 25 items or non-string element -> MUST return `PERMISSION_DENIED`.
12. **Contact Messages Scraping (`contacts` list)**: Verified regular student `att1` tries to `list(/contacts)` -> MUST return `PERMISSION_DENIED`.
