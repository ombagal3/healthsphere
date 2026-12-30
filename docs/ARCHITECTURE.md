# HealthSphere — Architectural Design & Specification

HealthSphere is engineered as an enterprise-grade SaaS healthcare and occupational health platform modeled on industrial occupational health centers (OHCs) and corporate health departments.

```
+-----------------------------------------------------------------------------------+
|                                 CLIENT TIER                                       |
|  React 19 + Vite + Tailwind CSS + Redux Toolkit + Recharts + Lucide Icons         |
|  - AppLayout (Collapsible Sidebar, TopNavbar, Breadcrumbs, QuickRoleSwitcher)     |
|  - 14 Modules (Dashboard, Employees, Health Records, Visits, Checkups, DMS, etc.)|
+-----------------------------------------------------------------------------------+
                                         |
                            HTTP/REST + JWT Cookie
                                         v
+-----------------------------------------------------------------------------------+
|                                 SERVER TIER                                       |
|  Node.js + Express.js REST API                                                    |
|  - Security: Helmet, CORS origin restriction, RateLimiter, bcryptjs               |
|  - Authentication: JWT in HTTP-Only secure cookies                               |
|  - RBAC: 7 Roles, granular permissions, clinical observation redaction for HR    |
|  - Multer: Private disk adapter, randomized identifiers, SHA-256 integrity hashes |
|  - Scheduled Background Worker: Node-cron (daily at 07:00 & 08:00)               |
|  - Tamper-evident Audit Logger: Captures all writes & clinical record views       |
+-----------------------------------------------------------------------------------+
                                         |
                                  Mongoose ODM
                                         v
+-----------------------------------------------------------------------------------+
|                                 DATABASE TIER                                     |
|  MongoDB Atlas / Primary Mongo Connection with zero-downtime MemoryServer fallback|
|  - 18 Related Collections: User, Employee, HealthRecord, MedicalVisit,            |
|    HealthCheckup, Document, Medicine, Equipment, WasteRecord, AuditLog, etc.      |
+-----------------------------------------------------------------------------------+
```

---

## 1. Domain Entities & Data Relationships

### A. Employee Directory & Profiles
- **`Employee`**: Core worker entity linked to an internal code, department, work location (Headquarters, Manufacturing, Logistics), work mode (office, hybrid, field), and emergency contact.
- Linked one-to-many with `HealthRecord`, `MedicalVisit`, `HealthCheckup`, and `FitnessAssessment`.

### B. Clinical Health Records & Medical Visits
- **`HealthRecord`**: Clinical observations, past medical history, baseline vitals, and attached diagnostic reports.
- **`MedicalVisit`**: Outpatient consultations, occupational injury reports, triage vitals, confidential physician diagnoses, and auto-dispensed medicines.
- **`FitnessAssessment`**: Separate work-fitness outcomes (`fit_for_work`, `fit_with_restrictions`, `temporarily_unfit`, `unfit_for_work`) and physical restrictions designed specifically for HR visibility without exposing clinical diagnoses.

### C. Occupational Checkup Cohorts
- **`HealthCheckup`**: Periodic, annual, and pre-employment health screenings. Supports single employee bookings and batch scheduling for entire departments.

### D. Document Management System (DMS)
- **`DocumentFolder`**: Virtual directory hierarchy supporting nested organizational paths.
- **`Document`**: Metadata, category, tags, and active version reference.
- **`DocumentVersion`**: Version number, editor, SHA-256 hash, and private storage identifier.
- **`DocumentComment`**: Collaboration notes and review decisions.

### E. Pharmacy & Equipment Asset Management
- **`Medicine` & `MedicineBatch`**: Batch-wise tracking of stock, expiry dates, purchase costs, and thresholds.
- **`InventoryTransaction`**: Immutable ledger of receipts, disbursements, returns, and write-offs.
- **`Equipment` & `EquipmentMaintenance`**: Device calibration schedules, maintenance logs, and asset allocations.

### F. Biomedical Waste Lifecycle Tracking
- **`WasteRecord`**: Strict 7-stage chain of custody:
  `generated` $\to$ `segregated` $\to$ `stored` $\to$ `ready_for_collection` $\to$ `transferred` $\to$ `disposed` $\to$ `closed`.
- Enforces manifest numbers and authorized collectors on transfer; facility names and certificates on disposal.

---

## 2. Security & RBAC Boundary Enforcement

HealthSphere enforces server-side Role-Based Access Control on every API endpoint:

| Role | Operational Scope & Privacy Boundary |
|---|---|
| **`super_admin`** | Unrestricted system oversight, user provisioning, global settings, and audit log inspection. |
| **`doctor`** | Full clinical privileges: vital exams, confidential diagnoses, prescription dispensing, and fitness assessments. |
| **`nurse`** | Triage vitals, outpatient medical visits, first aid, checkup scheduling, and basic documentation. |
| **`hr`** | Directory administration, departmental compliance statistics, and work fitness outcomes. **Explicitly denied clinical diagnoses, physician notes, and examination observations.** |
| **`inventory_manager`** | Pharmacy batches, medicine receipts/dispensations, equipment calibrations, and stock valuations. |
| **`employee`** | Self-service portal: personal health profile, upcoming checkup schedule, and authorized personal medical reports. |
| **`waste_staff`** | Biomedical waste generation, segregation verification, bay storage, vendor handovers, and disposal manifests. |

---

## 3. Background Services & Cron Scheduling

HealthSphere includes an automated background cron daemon (`server/src/jobs/scheduledJobs.js`):
1. **08:00 AM Daily**: Evaluates checkups due in the next 7 days, detects overdue screenings, and issues targeted notifications.
2. **07:00 AM Daily**: Scans medicine batches expiring within the configured threshold (default 60 days), flags expired stock, and scans equipment due for calibration.
