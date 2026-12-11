# ChainPulse Security Specification

## 1. Data Invariants
1. **Private Profile Ownership**: A `UserProfile` document at `/users/{userId}/private/{docId}` (specifically `profile`) can only be read or written by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`), with `uid == userId`, bounded string sizes, and server timestamps (`request.time`).
2. **Saved Views Ownership**: A `SavedView` document at `/users/{userId}/savedViews/{viewId}` can only be read, listed, created, or deleted by `request.auth.uid == userId && request.auth.token.email_verified == true`, with `ownerId == userId`, valid document ID format, bounded string lengths, numeric `otifRate`, and server timestamp `createdAt == request.time`.
3. **Immutability**: On `UserProfile` updates, `uid` and `createdAt` are immutable (`incoming().uid == existing().uid && incoming().createdAt == existing().createdAt`).
4. **Default Deny**: All other paths and operations return `false`.

## 2. Adversarial Payloads Covered
- Unauthenticated read/write on `/users/{uid}/private/profile` -> Denied
- Unverified email (`email_verified: false`) create/update -> Denied
- Cross-user read/write (`auth.uid != userId`) -> Denied
- Identity spoofing (`uid` or `ownerId` != `request.auth.uid`) -> Denied
- Shadow field injection (`role: "admin"`, `isAdmin: true`, `extraField: 1`) -> Denied by `keys().hasOnly(...)`
- Oversized string DoS (`title.size() > 100`, `headline.size() > 240`) -> Denied
- Invalid path ID (`viewId` > 128 chars or containing invalid symbols) -> Denied by `isValidId`
- Spoofed client timestamp (`createdAt != request.time`) -> Denied
- Mutating `createdAt` or `uid` on profile update -> Denied
- Unscoped `list` across another user's `savedViews` -> Denied (`resource.data.ownerId == request.auth.uid`)
