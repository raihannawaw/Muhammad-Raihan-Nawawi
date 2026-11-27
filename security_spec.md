# Security Specification — Edu Admin Firestore

## 1. Data Invariants
1. **Authentication & Verification**: All write operations require an authenticated user with verified email (`request.auth != null && request.auth.token.email_verified == true`).
2. **No Self-Assigned Privilege Escalation**: Newly registered users creating their own `user_profiles/{uid}` document can only set `role == 'siswa'` and `uid == request.auth.uid`. Only an existing verified Admin (via `/admins/{uid}` or bootstrapped admin `raihannawawi6@gmail.com`) can grant `'admin'` or `'guru'` roles or write to `/admins/{uid}`.
3. **PII Isolation**: User emails, phone numbers, and home addresses are isolated in `user_private/{uid}` (readable/writable only by `uid == request.auth.uid` or Admin). Public-within-school directory `user_profiles/{uid}` contains no email/phone/address.
4. **Immutable Ownership & Timestamps**: `createdAt` and owner/creator UID fields (`uid`, `ownerUid`, `studentUid`, `teacherId`, `authorId`) are immutable after creation. Both `createdAt` and `updatedAt` are validated against `request.time`.
5. **Strict Key & Size Boundaries**: Every write validates `keys().hasAll(...)` and `keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update, and `.size()` limits on all strings and bounded arrays (`<= 20` items).
6. **Terminal State Locking**: Finalized records (`leave_requests` with status `Disetujui`/`Ditolak`, `spp_bills` with status `Lunas`) cannot be modified by students; only Admin/Guru (or Admin for SPP) may override.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Promote to Admin**: User creates `/user_profiles/{uid}` with `role: "admin"`. Expected: `PERMISSION_DENIED`.
2. **Shadow Ghost Field**: User creates `/students/{id}` with extra field `isSuperAdmin: true`. Expected: `PERMISSION_DENIED`.
3. **Unverified Email Spoof**: Unverified user (`email_verified: false`) attempts write to `/announcements/{id}`. Expected: `PERMISSION_DENIED`.
4. **Cross-User PII Read**: Student reads `/user_private/other_user_uid`. Expected: `PERMISSION_DENIED`.
5. **Resource Exhaustion ID Poisoning**: User writes `/classes/<1500-char-id>`. Expected: `PERMISSION_DENIED`.
6. **Student Approving Own Leave**: Student updates `/leave_requests/{id}` changing `status` to `"Disetujui"`. Expected: `PERMISSION_DENIED`.
7. **Student Marking Own SPP Lunas**: Student updates `/spp_bills/{id}` setting `status: "Lunas"`. Expected: `PERMISSION_DENIED`.
8. **Guru Modifying SPP Bill**: Guru updates `/spp_bills/{id}` amount or status (Guru is Read-Only on SPP). Expected: `PERMISSION_DENIED`.
9. **Spoofed Timestamp**: Client sends `createdAt` different from `request.time`. Expected: `PERMISSION_DENIED`.
10. **Mutating Immutable Owner**: Update `/teacher_journals/{id}` changing `teacherId` to another teacher's UID. Expected: `PERMISSION_DENIED`.
11. **Oversized String Payload**: Student submits `/habits_logs/{id}` with 10KB `reflection` string. Expected: `PERMISSION_DENIED`.
12. **Unbounded Array Injection**: Teacher creates `/lms_items/{id}` with 100 quiz questions (`> 20`). Expected: `PERMISSION_DENIED`.
13. **GTK Self-Check-In Isolation & Role Guard**: Student attempts to create `/gtk_attendance/{id}` or Guru modifies another teacher's GTK attendance. Expected: `PERMISSION_DENIED`.
14. **Student Modifying Extracurricular Grade**: Student attempts write to `/extracurricular_grades/{id}`. Expected: `PERMISSION_DENIED`.
15. **Cross-Teacher Portfolio Tampering**: Guru A attempts to read, update, or delete Guru B's `/teacher_portfolios/{id}`, or student reads `/teacher_portfolios/{id}`. Expected: `PERMISSION_DENIED`.

