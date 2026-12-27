# Security Specification — glax match Online Leaderboard

## 1. Data Invariants
- **Public Non-PII Read Model**: `leaderboard_entries` and `pilot_stats` contain zero emails, phone numbers, addresses, or auth tokens. Anyone can read rankings bounded by `limit <= 50`.
- **Verified Identity Writes**: Every write (`create`, `update`, `delete`) requires `request.auth != null && request.auth.token.email_verified == true`.
- **Ownership Integrity**: `incoming().ownerUid == request.auth.uid` on every create/update; `pilot_stats/{pilotUid}` requires `pilotUid == request.auth.uid`.
- **Immutability**: `leaderboard_entries` records are immutable once submitted (`allow update: if false`). `ownerUid` is immutable on `pilot_stats`.
- **Strict Keys & Bounds**: Every document enforces exact `hasAll` / `hasOnly` keys, string `.size()` limits, numeric bounds (`score <= 1000000`, `totalStars <= 3012`, `clearedSectors <= 1004`, `badgesUnlocked <= 18`), and regex checks on IDs and `dateKey`.
- **Server Timestamps**: `createdAt == request.time` and `updatedAt == request.time` on writes.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. Unauthenticated create on `/leaderboard_entries/e1`.
2. Verified user spoofing `ownerUid: "someone-else"` on `/leaderboard_entries/e2`.
3. Unverified email token (`email_verified: false`) writing `/leaderboard_entries/e3`.
4. Shadow field injection (`isAdmin: true`) on `/leaderboard_entries/e4`.
5. Score poisoning (`score: 999999999` or `score: -50`) on `/leaderboard_entries/e5`.
6. Invalid mode (`mode: "hacked"`) on `/leaderboard_entries/e6`.
7. Oversized `pilotName` (500 chars) on `/leaderboard_entries/e7`.
8. Malformed `dateKey` (`"2026/12/24"`) or client-forged `createdAt` timestamp on `/leaderboard_entries/e8`.
9. Updating an existing `/leaderboard_entries/e1` document (immutable runs).
10. Overwriting another user's `/pilot_stats/otherUid` document.
11. Poisoning `/pilot_stats/{uid}` with `totalStars: 99999` or extra shadow field `credits: 999999`.
12. Deleting another user's leaderboard entry or using an oversized/invalid path ID (`entryId` with spaces or >128 chars).
