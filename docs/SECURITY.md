# HealthSphere — Security & Privacy Architecture

As an occupational health and medical record platform, HealthSphere adheres to strict data privacy principles, least-privilege role boundaries, and defense-in-depth security practices.

---

## 1. Clinical Data Privacy & HR Separation

HealthSphere implements a strict architectural firewall between administrative human resource functions and medical health records:

1. **Server-Side Clinical Redaction (`sanitizeClinicalRecord`)**:
   - When HR users request health records or medical visits, the backend middleware intercepts the payload and automatically strips:
     - `clinicalObservations`
     - `medicalHistory`
     - `diagnosis`
     - Detailed physician treatment notes
   - HR users only receive occupational fitness classifications (`fit_for_work`, `fit_with_restrictions`) and checkup compliance metrics.
2. **Access History Auditing**:
   - Every read and write to a clinical record is appended to the patient's immutable access log, recording the practitioner ID, timestamp, and purpose of access.
3. **Separate Work Fitness Model**:
   - The `FitnessAssessment` entity decouples workplace physical restrictions (e.g. "No heavy lifting > 15kg") from the underlying clinical diagnosis, allowing safe management communication without violating medical confidentiality.

---

## 2. Authentication & Session Security

- **HTTP-Only Cookies**: JWT tokens are transmitted via the `healthsphere_token` cookie with `httpOnly: true`, `sameSite: 'lax'`, and `secure: true` in production, preventing XSS-based credential theft.
- **Password Protection**: Passwords are salted and hashed using `bcryptjs` with a cost factor of 12. Plaintext passwords or hashes are never exposed in user responses (`select: false` on Mongoose schema).
- **Session Revocation**: User deactivation immediately invalidates incoming requests via the active status check in the `authenticate` middleware.

---

## 3. Secure File Storage & Document Protection

- **Private Disk Isolation**: All uploaded medical reports, certificates, and invoices are written to `./uploads/private/` outside of public web roots.
- **Randomized Storage Filenames**: Files are saved with cryptographically random UUIDs (`${uuidv4()}-${sanitizedExt}`) rather than trusting client-supplied file names.
- **Executable Blocking**: File extensions such as `.exe`, `.bat`, `.cmd`, `.sh`, `.js`, and `.msi` are strictly blocked at the Multer filter layer.
- **SHA-256 Integrity Checksums**: Every document version stores a cryptographic SHA-256 hash calculated at upload to detect file tampering.
- **Authenticated Streaming**: Documents can only be retrieved through authenticated `/api/documents/:id/download` endpoints that verify read permissions.

---

## 4. Biomedical Waste Chain-of-Custody

- **Sequential Transition Guards**: Waste lifecycle progression is strictly enforced. Attempts to transition directly from `generated` to `disposed` are rejected with HTTP 400.
- **Regulatory Manifest Validation**: Transitions to `transferred` require a validated `manifestNumber` and `authorizedCollector`.
- **Disposal Verification**: Final transitions require an authorized `treatmentFacility` and verified `disposalMethod`.

---

## 5. Security Checklist for Production

- [ ] Change `JWT_SECRET` in `server/.env` to a high-entropy 64-character secret.
- [ ] Ensure `NODE_ENV=production` is set so cookies enforce the `secure: true` flag.
- [ ] Enforce HTTPS termination at the reverse proxy (NGINX/Cloudflare).
- [ ] Configure rate limiters on `/api/auth/login` to prevent brute force attempts.
- [ ] Schedule regular automated backups of the MongoDB Atlas database.
- [ ] Review system audit logs at `/audit-logs` periodically for anomalous access patterns.
