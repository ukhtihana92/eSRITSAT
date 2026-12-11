# e-SRITSAT Firestore Security Specification

## 1. Data Invariants
1. **Verified Authentication**: Every read/write requires an authenticated user with `request.auth.token.email_verified == true`.
2. **PII Isolation**: Staff emails and phone numbers are isolated in `/staffPrivate/{staffId}`. Non-admin teachers can read only their own `staffPrivate` record (matching their verified email); admins can read all for WhatsApp reminders and school operations. No passwords or IC numbers are stored in Firestore.
3. **Role Hierarchy (Zero Client Trust)**:
   - **Bootstrapped Admins**: Verified emails `ukhtihana92@gmail.com` (PK Pentadbiran) and `motoex5ku@gmail.com` (Guru Besar) have full administrative access.
   - **PK Tahfiz & Diniah**: Verified email `fatin.msarif@gmail.com` can monitor and update all `/hafazanClasses` records.
   - **HEM & Kaunselor**: Verified email `kaunselor@sritsat.edu.my` can read all `/studentDiscipline` records and update `hemStatus`.
   - **Guru (Teachers)**: Can read their own `/erpmSheets`, `/hafazanClasses`, `/leaveRequests`, `/staffPrivate`, and `/studentDiscipline` entries; can create new `/studentDiscipline` and `/leaveRequests` entries with their own `uid`; can update their own `/hafazanClasses` progress (`monthlyStatus`, `sampaitarget`, `updatedAt`).
4. **Confidential HR Data**: `/teacherDiscipline` is strictly readable and writable by Admins only.
5. **Temporal Integrity & Immutability**: `createdAt` must equal `request.time` on creation and remain immutable on update. `updatedAt` must equal `request.time` on writes. Ownership UIDs (`reportedByUid`, `requesterUid`, `recordedByUid`) are immutable after creation.
6. **Terminal State Locking**: Once a `/leaveRequests` record reaches `'Diluluskan'` or `'Ditolak'`, non-admins cannot modify it; admins may correct if needed.
7. **Relational & Atomicity Checks**: Creating a `/reliefs` document with a `leaveId` requires the referenced `/leaveRequests/{leaveId}` document to exist (or be updated atomically via `existsAfter`).
8. **Secure List Queries**: No `get()` or `exists()` inside `allow list`, and every `allow list` validates `resource.data` or verified role email.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read**: Read `/erpmSheets/SHEET_01` with `auth = null` -> `PERMISSION_DENIED`.
2. **Unverified Admin Email Spoof**: Write `/teacherDiscipline/TDIS_X` with `email: "ukhtihana92@gmail.com"`, `email_verified: false` -> `PERMISSION_DENIED`.
3. **PII Cross-Read**: Non-admin teacher reads `/staffPrivate/STF001` belonging to another teacher -> `PERMISSION_DENIED`.
4. **Teacher Discipline Exfiltration**: Non-admin teacher reads `/teacherDiscipline/TDIS001` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection**: Teacher creates `/studentDiscipline/SDIS_99` with extra ghost key `isAdminApproved: true` -> `PERMISSION_DENIED`.
6. **Identity Spoofing on Create**: Teacher creates `/leaveRequests/LEAVE_99` with `requesterUid: "OTHER_UID"` -> `PERMISSION_DENIED`.
7. **Self-Approving Leave Request**: Teacher creates `/leaveRequests/LEAVE_100` with `status: "Diluluskan"` -> `PERMISSION_DENIED`.
8. **Client-Forged Timestamp**: Teacher creates `/studentDiscipline/SDIS_100` with client-provided `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
9. **ID Poisoning**: Write to `/studentDiscipline/invalid$id!with*spaces` -> `PERMISSION_DENIED`.
10. **Value Poisoning / Size Overflow**: Teacher creates `/studentDiscipline/SDIS_101` with 2000-character `incident` string -> `PERMISSION_DENIED`.
11. **Unauthorized Field Mutation on Hafazan**: Assigned teacher tries to change `teacherEmail` or `juzukTarget` on `/hafazanClasses/HFZ_1IS` -> `PERMISSION_DENIED`.
12. **Array Overflow on e-RPM**: Admin or user tries to save `missingWeeks` with > 20 elements or non-string first element -> `PERMISSION_DENIED`.
