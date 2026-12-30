# HealthSphere API Documentation

HealthSphere exposes a comprehensive, RESTful API architecture powered by Express.js with JSON payloads, HTTP-only cookie authentication, and granular Role-Based Access Control (RBAC).

## Base URL
`/api`

---

## 1. Authentication (`/api/auth`)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/api/auth/login` | Authenticate with email & password, sets `healthsphere_token` HTTP-only cookie and returns user profile | Public |
| `POST` | `/api/auth/logout` | Clears authentication cookie and session | Authenticated |
| `GET` | `/api/auth/me` | Fetch currently authenticated user session | Authenticated |
| `POST` | `/api/auth/forgot-password` | Issue secure password reset token | Public |
| `POST` | `/api/auth/reset-password` | Set new password with valid reset token | Public |
| `PUT` | `/api/auth/profile` | Update user profile (name, phone) | Authenticated |
| `PUT` | `/api/auth/change-password` | Change current password | Authenticated |
| `GET` | `/api/auth/demo-users` | Fetch list of demo user credentials for one-click testing | Public (Dev/Demo) |

---

## 2. Employee Directory (`/api/employees`)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/employees` | List employees with filters (dept, location, status, search, pagination) | `EMPLOYEE_VIEW` |
| `GET` | `/api/employees/:id` | Get single employee details | `EMPLOYEE_VIEW` |
| `POST` | `/api/employees` | Create employee record | `EMPLOYEE_CREATE` |
| `PUT` | `/api/employees/:id` | Update employee information | `EMPLOYEE_EDIT` |
| `DELETE` | `/api/employees/:id` | Soft-archive employee record | `EMPLOYEE_DELETE` |
| `POST` | `/api/employees/import` | Bulk import employees from validated CSV | `EMPLOYEE_CREATE` |
| `GET` | `/api/employees/export/csv` | Export permitted employee directory to CSV | `EMPLOYEE_VIEW` |

---

## 3. Clinical Health Records (`/api/health-records`)

*Confidentiality Guard: Clinical observations and diagnoses are strictly redacted for HR users.*

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/health-records` | List health records (filtered by employee, recordType, date) | `HEALTH_RECORD_VIEW` |
| `GET` | `/api/health-records/:id` | Get detailed clinical record (logs access audit) | `HEALTH_RECORD_VIEW` |
| `POST` | `/api/health-records` | Record clinical examination, vitals, and fitness recommendation | `HEALTH_RECORD_CREATE` |
| `PUT` | `/api/health-records/:id` | Amend record with revision history preservation | `HEALTH_RECORD_EDIT` |
| `DELETE` | `/api/health-records/:id` | Archive medical record | `HEALTH_RECORD_DELETE` |

---

## 4. Medical Visits & First Aid (`/api/medical-visits`)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/medical-visits` | List outpatient and emergency visits | `VISIT_VIEW` |
| `GET` | `/api/medical-visits/:id` | Get medical visit details | `VISIT_VIEW` |
| `POST` | `/api/medical-visits` | Log visit, vitals, diagnosis, and auto-dispense medicines | `VISIT_CREATE` |
| `PUT` | `/api/medical-visits/:id/follow-up` | Update follow-up status | `VISIT_EDIT` |

---

## 5. Occupational Health Checkups (`/api/checkups`)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/checkups` | List scheduled checkups (filter by dept, status, type) | `CHECKUP_VIEW` |
| `POST` | `/api/checkups` | Schedule individual employee checkup | `CHECKUP_SCHEDULE` |
| `POST` | `/api/checkups/department-batch` | Schedule department-wide checkup cohort | `CHECKUP_SCHEDULE` |
| `PUT` | `/api/checkups/:id/status` | Complete checkup with fitness outcome and restrictions | `CHECKUP_MANAGE` |

---

## 6. Document Management System (`/api/documents`)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/documents` | List documents (filter by folder, category, search) | `DOC_VIEW` |
| `GET` | `/api/documents/folders` | Retrieve folder hierarchy | `DOC_VIEW` |
| `POST` | `/api/documents/folders` | Create nested document folder | `DOC_MANAGE` |
| `POST` | `/api/documents/upload` | Upload document (private storage with SHA-256 hash) | `DOC_UPLOAD` |
| `GET` | `/api/documents/:id/download` | Authenticated stream download of current version | `DOC_VIEW` |
| `POST` | `/api/documents/:id/versions` | Upload new version of document | `DOC_UPLOAD` |
| `POST` | `/api/documents/:id/restore/:version`| Restore historical version as current | `DOC_MANAGE` |
| `POST` | `/api/documents/:id/comments` | Add collaboration comment / review note | `DOC_VIEW` |

---

## 7. Pharmacy & Medicine Inventory (`/api/medicines`)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/medicines` | List medicine catalog with stock statuses | `INVENTORY_VIEW` |
| `POST` | `/api/medicines` | Create medicine catalog item | `INVENTORY_MANAGE` |
| `POST` | `/api/medicines/:id/batches` | Receive new batch with batch number & expiry date | `INVENTORY_MANAGE` |
| `POST` | `/api/medicines/:id/transaction` | Record auditable stock movement (issue, return, adjustment) | `INVENTORY_MANAGE` |
| `GET` | `/api/medicines/alerts/low-stock` | Get low stock warning list | `INVENTORY_VIEW` |
| `GET` | `/api/medicines/alerts/near-expiry`| Get batches expiring within threshold days | `INVENTORY_VIEW` |

---

## 8. Medical Equipment Management (`/api/equipment`)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/equipment` | List equipment assets, maintenance status, calibration | `EQUIPMENT_VIEW` |
| `POST` | `/api/equipment` | Register new equipment asset | `EQUIPMENT_MANAGE` |
| `POST` | `/api/equipment/:id/maintenance` | Record preventive/corrective maintenance or calibration | `EQUIPMENT_MANAGE` |
| `POST` | `/api/equipment/:id/allocation` | Allocate device to department/user or record return | `EQUIPMENT_MANAGE` |

---

## 9. Biomedical Waste Management (`/api/waste-records`)

*Strict Sequential Lifecycle Enforcement: `generated` $\to$ `segregated` $\to$ `stored` $\to$ `ready_for_collection` $\to$ `transferred` $\to$ `disposed` $\to$ `closed`.*

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/waste-records` | List waste records (filter by stream category, step) | `WASTE_VIEW` |
| `POST` | `/api/waste-records` | Generate new biomedical waste record | `WASTE_MANAGE` |
| `POST` | `/api/waste-records/:id/transition` | Advance lifecycle to next step (validates manifest/disposal details) | `WASTE_MANAGE` |
| `GET` | `/api/waste-records/stats` | Aggregate waste statistics by category & status | `WASTE_VIEW` |

---

## 10. Executive Reports (`/api/reports`)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/reports/checkup-compliance` | Departmental checkup completion rates | `REPORTS_VIEW` |
| `GET` | `/api/reports/medical-visits` | Clinic visit trends (redacts clinical notes for HR) | `REPORTS_VIEW` |
| `GET` | `/api/reports/inventory` | Medicine catalog valuation and batch tracking | `REPORTS_VIEW` |
| `GET` | `/api/reports/waste` | Hazardous waste generation and disposal audit | `REPORTS_VIEW` |
| `GET` | `/api/reports/export/:reportType` | Direct CSV file download for data auditing | `REPORTS_VIEW` |

---

## 11. Security Audit Logs (`/api/audit-logs`)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/audit-logs` | Immutable audit log of all system actions | `AUDIT_VIEW` (Super Admin) |

---

## 12. Organization Settings & Administration (`/api/settings`)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/settings` | Get organization profile, OHC centers, RBAC matrix | `SETTINGS_VIEW` |
| `PUT` | `/api/settings` | Update organization settings and warning thresholds | `Super Admin` |
| `GET` | `/api/settings/departments` | List active departments | Authenticated |
| `POST` | `/api/settings/departments` | Add organizational department | `Super Admin` |
| `GET` | `/api/settings/users` | List user accounts | `USERS_VIEW` |
| `POST` | `/api/settings/users` | Provision new user with assigned role | `USERS_MANAGE` |
| `PUT` | `/api/settings/users/:id/status`| Toggle active/inactive account status | `USERS_MANAGE` |
| `PUT` | `/api/settings/users/:id/role` | Change role assignment | `USERS_MANAGE` |
