# Security Specification — AEQUS CSR Impact Survey

## 1. Data Invariants
1. Every document in `/surveyResponses/{responseId}` belongs to an authenticated, email-verified user identified by `ownerId == request.auth.uid`.
2. `responseId` must match `^[a-zA-Z0-9_\-]+$` and be `<= 128` characters.
3. `objectiveType` must strictly be one of `['objective1', 'objective2', 'objective3']`.
4. `profile` must contain only the exact 11 allowed keys with strict type, range, enum, and length bounds (`respondentName` 1..120, `villageName` 1..120, `age` 10..120, `gender`, `education`, `occupation`, `annualIncome` 0..100000000, `incomeBeforeCSR` 0..100000000, `incomeAfterCSR` 0..100000000, `departmentRole` 0..120, `yearsAtAequs` 0..60).
5. `answers` must be a map with at most `40` entries.
6. `notes` must be a string with at most `500` characters.
7. `createdAt` must equal `request.time` on create and remain strictly immutable on update.
8. `updatedAt` must equal `request.time` on both create and update.
9. `ownerId` and `objectiveType` are strictly immutable on update.
10. List/get/update/delete access to `/surveyResponses` is strictly scoped to `resource.data.ownerId == request.auth.uid || isAdmin()`.
11. `/admins/{adminId}` is completely read-restricted to the matching admin or `isAdmin()` and write-denied from client SDKs.
12. Global default-deny catch-all closes all unlisted paths.

## 2. The Dirty Dozen Rejection Payloads
1. **Unauthenticated Create**: Create `/surveyResponses/r1` without `request.auth` → `PERMISSION_DENIED`.
2. **Unverified Email Admin Spoof**: Sign in with `email: sakthiprakash547@gmail.com` and `email_verified: false` → `PERMISSION_DENIED`.
3. **Identity Spoofing on Create**: Create with `ownerId: "victim_uid"` while signed in as `"attacker_uid"` → `PERMISSION_DENIED`.
4. **Shadow Ghost Field on Create**: Include extra key `isApproved: true` → rejected by `hasOnly(...)`.
5. **Shadow Ghost Field on Update**: Update payload adds `isAdmin: true` → rejected by `affectedKeys().hasOnly(...)`.
6. **ID Poisoning**: Create document with ID containing spaces or > 128 chars → rejected by `isValidId(responseId)`.
7. **Owner Mutation on Update**: Change `ownerId` during update → rejected by immutability gate.
8. **CreatedAt Tampering**: Pass historical client timestamp for `createdAt` on create → rejected by `incoming().createdAt == request.time`.
9. **Oversized Notes Attack**: Set `notes` to 10,000-character string → rejected by `data.notes.size() <= 500`.
10. **Invalid Objective Enum**: Set `objectiveType: "objective99"` → rejected by enum allowlist.
11. **Unbounded Answers Map**: Insert 100 keys inside `answers` map → rejected by `data.answers.size() <= 40`.
12. **Cross-User Read/Delete**: User A attempts `get`, `list`, `update`, or `delete` on User B's response → `PERMISSION_DENIED`.
