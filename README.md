# HealthSphere — Healthcare & Occupational Health Management Platform

Preview https://drive.google.com/file/d/1pJrYxkUvX9TVgGGJBl-Xijc6X6ktbucL/view?usp=sharing


HealthSphere is an enterprise-grade **Healthcare Management & Occupational Health System** inspired by industrial occupational health solutions (such as Esquare Biztech Solutions).

It enables corporate health departments, hospitals, and industrial facilities to digitize healthcare documentation, manage employee medical histories, schedule periodic occupational health checkups, track medicine and medical device inventories, and audit biomedical waste from generation through certified destruction.

---

## 🌟 Key Highlights & Architectural Strengths

- **Full-Stack, Real Database Architecture**: Connected to MongoDB with 18 relational Mongoose models. Zero hardcoded UI statistics—every KPI, chart, and alert is dynamically computed from live database records.
- **Zero-Friction Local Execution**: If an external MongoDB instance is not detected, HealthSphere automatically initializes an in-memory `MongoMemoryServer` fallback without failure or downtime.
- **7-Tier Role-Based Access Control (RBAC)**: Strict server-side permission enforcement with granular permissions.
- **Clinical Confidentiality Firewall**: Dedicated redaction middleware automatically strips confidential diagnoses, clinical notes, and physician observations for HR users while exposing permitted workplace fitness outcomes.
- **Biomedical Waste 7-Step Lifecycle**: Strict sequential chain-of-custody tracking (`Generated` $\to$ `Segregated` $\to$ `Stored` $\to$ `Ready for Collection` $\to$ `Transferred` $\to$ `Disposed` $\to$ `Closed`) with mandatory manifest verification.
- **Document Management System (DMS)**: Virtual folder hierarchy, version control, cryptographic SHA-256 hash validation, and authenticated streaming file downloads from isolated private storage.
- **Automated Pharmacy Inventory & Dispensing**: Batch-wise stock management, near-expiry alerts, low-stock warnings, and automatic inventory stock deduction when medicines are dispensed during clinical visits.
- **Executive Reporting & Analytics**: Departmental checkup compliance, outpatient visit summaries, pharmacy valuation reports, and instant CSV downloads with printable views.

---

## 🛠️ Technology Stack

### Frontend
- **Framework**: React 19 with Vite
- **Styling**: Tailwind CSS with custom healthcare palette and dark/light mode toggle
- **State Management**: Redux Toolkit (`authSlice`, `themeSlice`, `notificationSlice`)
- **Routing**: React Router v7 with RBAC `ProtectedRoute` and `AppLayout`
- **Charts & Visualizations**: Recharts
- **Icons**: Lucide React
- **HTTP Client**: Axios with credentials (`withCredentials: true`)

### Backend
- **Runtime**: Node.js (ES Modules)
- **Framework**: Express.js REST API
- **Database**: MongoDB Atlas / local MongoDB with Mongoose ODM
- **Authentication**: JWT tokens stored in HTTP-only, secure cookies
- **Password Hashing**: bcryptjs (12 salt rounds)
- **File Uploads**: Multer with isolated private storage (`./uploads/private`)
- **Background Jobs**: Node-cron (daily 07:00 & 08:00 checkup & expiry scans)
- **Security**: Helmet, CORS origin control, audit logging, input sanitization
- **Testing**: Vitest with supertest and mongodb-memory-server

---

## 👥 Built-in Roles & Demo Credentials

HealthSphere provides pre-seeded accounts for each of the 7 supported user roles:

| Role | Email | Password | Primary Capabilities |
|---|---|---|---|
| **Super Admin** | `admin@healthsphere.local` | `Admin123!` | Global administration, user management, audit logs, and settings |
| **Occupational Doctor** | `doctor@healthsphere.local` | `Doctor123!` | Clinical examinations, vitals, medical visits, and fitness decisions |
| **Nurse / Medical Staff** | `nurse@healthsphere.local` | `Nurse123!` | Vitals, first aid, checkup scheduling, and routine documentation |
| **HR Manager** | `hr@healthsphere.local` | `HrManager123!` | Directory oversight and checkup compliance (*Clinical notes redacted*) |
| **Inventory Manager** | `inventory@healthsphere.local` | `Inventory123!` | Pharmacy catalog, batch receipts, stock moves, and device calibration |
| **Employee** | `employee@healthsphere.local` | `Employee123!` | Personal medical profile, upcoming checkups, and self records |
| **Waste Staff** | `waste@healthsphere.local` | `WasteStaff123!` | Hazardous waste logging, segregation, transfers, and disposal |

*Tip: The login page includes a **One-Click Quick Login** bar to test any role instantly.*

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- Node.js v18.0.0 or higher
- npm v9+

### 2. Installation

Clone and install dependencies for both the backend and frontend:

```bash
# Clone the repository
git clone https://github.com/your-org/healthsphere.git
cd healthsphere

# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 3. Environment Configuration

Create a `.env` file in `server/` (refer to `healthsphere/.env.example`):

```bash
cd ../server
cp ../.env.example .env
```

*Note: If no external MongoDB URI is provided or reachable, the application seamlessly activates an embedded `MongoMemoryServer`.*

### 4. Seed Demonstration Data

Populate the database with realistic demonstration departments, employees, checkups, medicine batches, equipment, and waste records:

```bash
npm run seed
```

### 5. Running the Application

Open two terminal windows:

**Terminal 1 (Backend Server):**
```bash
cd server
npm run dev
# Running on http://localhost:5000
```

**Terminal 2 (Frontend Client):**
```bash
cd client
npm run dev
# Running on http://localhost:5173
```

Navigate to `http://localhost:5173` in your browser.

---

## 🧪 Testing & Validation

### Run Backend Integration Tests
Execute the automated test suite testing authentication, role-based redactions, biomedical waste sequential lifecycle enforcement, and dashboard aggregations:

```bash
cd server
npm test
```
*Result: 9 of 9 integration tests pass.*

### Run Client Production Build
Verify the frontend production bundle:

```bash
cd client
npm run build
```
*Result: Vite production build completes cleanly with zero errors.*

---

## 📂 Project Structure

```
healthsphere/
├── client/                     # React Frontend SPA
│   ├── src/
│   │   ├── app/                # Redux Toolkit store & slices
│   │   ├── components/common/  # Reusable UI components (DataTable, Modal, StatusBadge, etc.)
│   │   ├── features/           # Feature modules
│   │   │   ├── auth/           # Login, Forgot/Reset Password, Profile
│   │   │   ├── dashboard/      # Dynamic KPIs & Recharts analytics
│   │   │   ├── employees/      # Employee Directory & CSV import/export
│   │   │   ├── health-records/ # Confidential medical records & vitals
│   │   │   ├── medical-visits/ # Clinical visits & auto-dispense
│   │   │   ├── checkups/       # Scheduling & fitness assessments
│   │   │   ├── documents/      # DMS folders, uploads & versioning
│   │   │   ├── medicines/      # Pharmacy batches & stock transactions
│   │   │   ├── equipment/      # Maintenance schedules & allocations
│   │   │   ├── waste-management/# 7-stage biomedical waste tracking
│   │   │   ├── notifications/  # System alert center
│   │   │   ├── reports/        # Compliance reports & CSV exports
│   │   │   ├── audit-logs/     # Security log viewer
│   │   │   ├── users/          # User administration
│   │   │   └── settings/       # OHC & organization configurations
│   │   ├── services/           # Axios API service integrations
│   │   ├── App.jsx             # React Router hierarchy & RBAC guards
│   │   └── main.jsx
├── server/                     # Express.js REST API
│   ├── src/
│   │   ├── config/             # Roles, permissions, database setup
│   │   ├── controllers/        # REST controllers
│   │   ├── middleware/         # Auth, RBAC, audit logger, Multer
│   │   ├── models/             # 18 Mongoose data models
│   │   ├── routes/             # API routes
│   │   ├── jobs/               # Scheduled cron jobs
│   │   ├── scripts/seed.js     # Demo environment seeder
│   │   ├── app.js
│   │   └── server.js
│   └── tests/                  # Integration test suite
├── docs/                       # Technical Specifications
│   ├── API.md                  # Comprehensive API documentation
│   ├── ARCHITECTURE.md         # Domain model & system diagrams
│   ├── DEPLOYMENT.md           # Production deployment & NGINX guide
│   └── SECURITY.md             # Confidentiality & privacy design
└── README.md
```

---

## 🔒 Confidentiality & Medical Notice

HealthSphere does not provide automated automated diagnoses or make autonomous clinical decisions using AI. All work fitness decisions, medical assessments, and prescription disbursements require validation by licensed healthcare professionals.

---

## 📄 License
MIT License. Created for enterprise occupational health management.
