 # 🤝 VOLUNTECH

**AI-Powered Volunteer Management Platform**

> Connecting university students with NGOs for verified, skill-matched volunteering opportunities.

[![JavaScript](https://img.shields.io/badge/Backend-Node.js-339933?logo=node.js&logoColor=white)]()
[![Express](https://img.shields.io/badge/Framework-Express%204-000000?logo=express)]()
[![MongoDB](https://img.shields.io/badge/Database-MongoDB-47A248?logo=mongodb&logoColor=white)]()
[![License](https://img.shields.io/badge/License-ISC-blue)]()

---

## 📋 Table of Contents

- [About](#-about)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [API Reference](#-api-reference)
- [Sprint Progress](#-sprint-progress)
- [Contributors](#-contributors)

---

## 🎯 About

**VOLUNTECH** is a full-stack platform designed to streamline volunteer management between universities, NGOs, and students. The system provides:

- **Role-based access** for Students, NGOs, University Admins, and System Admins
- **NGO verification pipeline** with admin approval workflows and email notifications
- **Event discovery** with GeoJSON location search, skill-tag filtering, and cursor pagination
- **Atomic RSVP system** with concurrency-safe capacity management
- **Immutable audit logging** for all privileged operations
- **JWT authentication** with secure refresh-token rotation (HttpOnly cookies)

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Runtime** | Node.js |
| **Framework** | Express 4 |
| **Database** | MongoDB + Mongoose ODM |
| **Auth** | JWT (access + refresh tokens), bcrypt (cost 12) |
| **File Upload** | Multer (local storage / AWS S3) |
| **Email** | SendGrid |
| **Security** | Helmet, CORS, HttpOnly cookies |
| **Logging** | Winston + Morgan |
| **Validation** | express-validator |

---

## 📁 Project Structure

```
VOLUNTECH/
├── backend/
│   ├── src/
│   │   ├── config/          # Database connection
│   │   │   └── db.js
│   │   ├── controllers/     # Route handlers
│   │   │   ├── authController.js
│   │   │   ├── adminNgoController.js
│   │   │   ├── skillTagController.js
│   │   │   ├── studentProfileController.js
│   │   │   ├── eventController.js
│   │   │   └── rsvpController.js
│   │   ├── middleware/       # Auth, RBAC, validation, errors
│   │   │   ├── authMiddleware.js
│   │   │   ├── rbacMiddleware.js
│   │   │   ├── validate.js
│   │   │   └── errorHandler.js
│   │   ├── models/           # Mongoose schemas
│   │   │   ├── User.js
│   │   │   ├── StudentProfile.js
│   │   │   ├── NGOProfile.js
│   │   │   ├── UniversityAdminProfile.js
│   │   │   ├── SkillTag.js
│   │   │   ├── Event.js
│   │   │   ├── RSVP.js
│   │   │   ├── AuditLog.js
│   │   │   └── Otp.js
│   │   ├── routes/           # Express routers
│   │   │   ├── index.js
│   │   │   ├── authRoutes.js
│   │   │   ├── adminRoutes.js
│   │   │   ├── skillTagRoutes.js
│   │   │   ├── studentRoutes.js
│   │   │   ├── eventRoutes.js
│   │   │   └── rsvpRoutes.js
│   │   ├── services/         # Business logic
│   │   │   ├── authService.js
│   │   │   └── auditLogger.js
│   │   ├── seed/             # Database seeding
│   │   │   └── seed.js
│   │   ├── utils/            # Helpers & utilities
│   │   │   ├── AppError.js
│   │   │   ├── asyncHandler.js
│   │   │   ├── emailHelper.js
│   │   │   ├── fileUpload.js
│   │   │   ├── jwtHelper.js
│   │   │   ├── logger.js
│   │   │   └── response.js
│   │   ├── app.js            # Express app setup
│   │   └── server.js         # Entry point
│   ├── uploads/              # Local file uploads (gitignored)
│   ├── logs/                 # Winston log files
│   ├── .env                  # Environment variables (not committed)
│   ├── .env.example          # Template for .env
│   └── package.json
├── frontend/                 # React app (coming soon)
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18+
- **MongoDB** (local or Atlas)
- **Git**

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/voluntechfyp-gif/VOLUNTECH.git
cd VOLUNTECH/backend

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env
# Edit .env with your values (see section below)

# 4. Seed the database (creates admin accounts)
npm run seed

# 5. Start the development server
npm run dev
```

The server will start at `http://localhost:5000`.  
Health check: `GET http://localhost:5000/api/v1/health`

---

## 🔐 Environment Variables

Create a `.env` file in `backend/` with the following:

```env
# Server
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000

# Database
MONGODB_URI=mongodb://localhost:27017/voluntech

# JWT
JWT_SECRET=your_jwt_access_secret
JWT_ACCESS_SECRET=your_jwt_access_secret
JWT_ACCESS_EXPIRES_IN=1h
JWT_REFRESH_SECRET=your_jwt_refresh_secret
JWT_REFRESH_EXPIRES_IN=7d

# Security
BCRYPT_SALT_ROUNDS=12

# Seed Credentials
SEED_SYSTEM_ADMIN_EMAIL=admin@voluntech.org
SEED_SYSTEM_ADMIN_PASSWORD=AdminPassword123!
SEED_UNI_ADMIN_EMAIL=uniadmin@nust.edu.pk
SEED_UNI_ADMIN_PASSWORD=UniAdminPassword123!

# File Upload (Sprint 2)
MULTER_STORAGE=local
LOCAL_UPLOAD_PATH=uploads/
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_REGION=
AWS_S3_BUCKET=

# Email (Sprint 2)
SENDGRID_API_KEY=
FROM_EMAIL=no-reply@voluntech.org

# OTP (Sprint 2)
OTP_EXPIRY_MIN=15
```

---

## 📡 API Reference

Base URL: `http://localhost:5000/api/v1`

### 🏥 Health Check

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/health` | Public | Server status and uptime |

### 🔑 Authentication

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `POST` | `/auth/register` | Public | Register (Student or NGO) |
| `POST` | `/auth/login` | Public | Login → access token + refresh cookie |
| `POST` | `/auth/refresh` | Public | Rotate refresh token |
| `POST` | `/auth/logout` | Public | Clear refresh cookie |
| `GET` | `/auth/me` | Private | Get current user + profile |

### 🔖 Skill Tags

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/skill-tags` | Public | List all active tags (filter: `?category=`) |
| `POST` | `/admin/skill-tags` | Admin | Create a tag |
| `PATCH` | `/admin/skill-tags/:id` | Admin | Update a tag |
| `DELETE` | `/admin/skill-tags/:id` | Admin | Deactivate a tag |

### 🎓 Student Profile

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/students/profile` | Student | Get my profile |
| `PATCH` | `/students/profile` | Student | Update profile (validates tags against taxonomy) |

### 🏢 Admin – NGO Review

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/admin/ngo/pending` | Admin | List pending NGO registrations |
| `PATCH` | `/admin/ngo/:id/approve` | Admin | Approve NGO (sends email) |
| `PATCH` | `/admin/ngo/:id/reject` | Admin | Reject NGO (sends email) |

### 📄 NGO Document Upload

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `POST` | `/ngo/upload-doc` | NGO | Upload registration document (PDF/image) |

### 🔒 Password Recovery & Suspension

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `POST` | `/auth/forgot-password` | Public | Request OTP via email |
| `POST` | `/auth/reset-password` | Public | Reset password with OTP |
| `PATCH` | `/admin/user/:id/suspend` | Admin | Toggle user suspension |

### 📅 Events

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/events` | Public | List events (cursor pagination, geo-search, filters) |
| `GET` | `/events/:id` | Public | Get event details |
| `POST` | `/events` | NGO (Approved) | Create an event |
| `PATCH` | `/events/:id` | NGO (Owner) | Update an event |
| `DELETE` | `/events/:id` | NGO (Owner) | Cancel an event |

**Events query parameters:**
- `cursor` – last item `_id` from previous page
- `limit` – page size (default 20, max 100)
- `city` – filter by city
- `skillTag` – filter by SkillTag ObjectId
- `lng`, `lat`, `radius` – geo-search (radius in km, default 50)

### 🎟 RSVP & Applicant Management

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `POST` | `/rsvp/:eventId/apply` | Student | Apply to event (atomic capacity check) |
| `DELETE` | `/rsvp/:eventId/withdraw` | Student | Withdraw RSVP |
| `GET` | `/rsvp/my-applications` | Student | List my applications |
| `GET` | `/rsvp/:eventId/applicants` | NGO (Owner) | List applicants for an event |
| `PATCH` | `/rsvp/:eventId/respond/:rsvpId` | NGO (Owner) | Accept or reject applicant |

### 📍 Attendance, QR & Geofence (Anti-Fraud)

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/attendance/qr-generate/:eventId` | NGO (Owner) | Generate rotating 30s TOTP QR code (base64) |
| `POST` | `/attendance/check-in/:eventId` | Student | Check in with TOTP token + GPS (50m geofence, accuracy ≤ 20m) |
| `POST` | `/attendance/check-out/:eventId` | Student | Check out with TOTP token + GPS (50m geofence, accuracy ≤ 20m) |
| `POST` | `/attendance/manual-override` | NGO / Admin | Manual attendance override with audit trail (`method: 'manual_override'`) |
| `GET` | `/attendance/live/:eventId` | Public | Live attendance count & stats |

### 🤖 AI Recommendations Feed

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/recommendations` | Student | Get AI-ranked event feed based on TF-IDF & Cosine Similarity with City Boost (response ≤ 2.0s) |

### 🏛️ University Approvals & Hours Verification

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/university/approvals` | Uni / System Admin | List pending volunteer attendance records awaiting institutional approval |
| `PATCH` | `/university/batch-approve` | Uni / System Admin | High-performance batch approval (`updateMany`) + auto milestone badge awarding |
| `PATCH` | `/university/dispute/:id` | Uni / System Admin | Dispute attendance record with reason & immutable AuditLog record |

### 📜 Signed PDF Transcripts & Public Verification

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/portfolio/transcript/download` | Student | Stream official volunteer service transcript signed with UUID v4 + HMAC-SHA256 |
| `GET` | `/portfolio/verify/:trackingId` | Public | Verify authenticity and tamper integrity of any issued transcript credential |

### 📊 Reports & Dashboard Stats

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/events/:id/roster.csv` | NGO / Admin | Export event attendee roster in CSV format (`json2csv`) |
| `GET` | `/ngo/dashboard/stats` | NGO | View organization volunteer metrics, hours delivered & attendance rates |
| `GET` | `/admin/stats` | Uni / System Admin | View university & system-wide participation metrics and hours approved |

---

## 📊 Sprint Progress

### ✅ Sprint 1 – Foundation & Auth
> Server setup, models, JWT auth flow, RBAC middleware, admin seeding

| Ticket | Feature | Status |
|--------|---------|--------|
| VT-BE-01 | Server & DB setup, health check | ✅ Done |
| VT-BE-02 | User, Student, NGO, UniversityAdmin models | ✅ Done |
| VT-BE-03 | Register, login, refresh, logout with JWT | ✅ Done |
| VT-BE-04 | RBAC middleware & admin seeding script | ✅ Done |

### ✅ Sprint 2 – File Upload, Audit & Admin Workflows
> Multer uploads, immutable audit log, NGO approval pipeline, password recovery

| Ticket | Feature | Status |
|--------|---------|--------|
| VT-BE-05 | Multer file upload service (local/S3) | ✅ Done |
| VT-BE-06 | Write-once audit logger | ✅ Done |
| VT-BE-07 | Admin NGO review + SendGrid emails | ✅ Done |
| VT-BE-08 | Password recovery (OTP) & user suspension | ✅ Done |

### ✅ Sprint 3 – Profiles, Events & RSVPs
> Skill taxonomy, student profiles, GeoJSON events, atomic RSVPs

| Ticket | Feature | Status |
|--------|---------|--------|
| VT-BE-09 | SkillTags taxonomy CRUD | ✅ Done |
| VT-BE-10 | Student profile management | ✅ Done |
| VT-BE-11 | Events CRUD with GeoJSON & cursor pagination | ✅ Done |
| VT-BE-12 | Atomic RSVP & applicant management | ✅ Done |

### ✅ Sprint 4 – QR Attendance & WebSockets
> 30s rotating TOTP QR codes, check-in/out, live Socket.io broadcaster

| Ticket | Feature | Status |
|--------|---------|--------|
| VT-BE-13 | Rotating TOTP QR secret & image generator | ✅ Done |
| VT-BE-14 | Check-in & check-out endpoints with idempotency | ✅ Done |
| VT-BE-15 | Socket.io real-time attendance broadcaster | ✅ Done |

### ✅ Sprint 5 – Geolocation & Anti-Fraud Engine
> Haversine 50m geofence, GPS accuracy ≤ 20m anti-spoofing, NGO manual override

| Ticket | Feature | Status |
|--------|---------|--------|
| VT-BE-16 | Haversine distance calculation & anti-spoofing service | ✅ Done |
| VT-BE-17 | NGO manual override endpoint & audit trail | ✅ Done |

### ✅ Sprint 6 – In-App AI Recommendation Module
> TF-IDF vectorization + cosine similarity, city boost, trending fallback (≤ 2.0s)

| Ticket | Feature | Status |
|--------|---------|--------|
| VT-BE-18 | TF-IDF vectorization & cosine similarity service | ✅ Done |
| VT-BE-19 | Student AI recommendation endpoint (`GET /recommendations`) | ✅ Done |

### ✅ Sprint 7 – University Approvals, Badges & PDF Transcripts
> Batch approvals, milestone badges (Bronze/Silver/Gold), signed PDF transcript, CSV exports & stats

| Ticket | Feature | Status |
|--------|---------|--------|
| VT-BE-20 | University admin batch approval & dispute APIs | ✅ Done |
| VT-BE-21 | Verified hours aggregator & milestone badge engine | ✅ Done |
| VT-BE-22 | PDFkit signed transcript & public verification (`/portfolio/verify/:trackingId`) | ✅ Done |
| VT-BE-23 | Event roster CSV export & dashboard stats | ✅ Done |

### ✅ Sprint 8 – Cron Reminders, Security Hardening & Postman QA
> 24h event reminder cron, WebSockets cancellation broadcast, rate limiting, NoSQL sanitization, master seed data & 30+ endpoint Postman collection

| Ticket | Feature | Status |
|--------|---------|--------|
| VT-BE-24 | Node-Cron 24h event reminder service & cancellation broadcast hook | ✅ Done |
| VT-BE-25 | Rate limiting (express-rate-limit), NoSQL sanitization (express-mongo-sanitize) & security audit | ✅ Done |
| VT-BE-26 | Master seed script (skill tags, NGOs, events, students) & Postman collection (30+ endpoints) | ✅ Done |

---

## 📮 Postman Collection & Testing Guide

A complete, production-ready Postman collection with pre-configured requests and environments is included in the [`postman/`](./postman) folder:

1. **Import Files into Postman**:
   - Open Postman -> Click **Import** (top-left).
   - Select both files:
     - `postman/VOLUNTECH_API_Collection.json`
     - `postman/VOLUNTECH_Environment.json`
2. **Select the Environment**:
   - In the top-right environment selector in Postman, choose **VOLUNTECH Development Environment**.
3. **Database Seeding (One-Click Setup)**:
   - Run in terminal: `npm run seed` (inside `backend/`).
   - Pre-seeds SystemAdmin, UniAdmin, Approved NGOs (Edhi, Al-Khidmat), events with coordinates, and demo students.
4. **Auto-Token Capture**:
   - Simply run any Login request (e.g., `02. Authentication & Session -> Login - Student`).
   - The test script automatically saves the JWT token into your environment as `{{studentToken}}` and `{{accessToken}}`—no manual copying required!

---

## 👥 Contributors

| Name | Role | GitHub |
|------|------|--------|
| **Abu Bakar Rasheed** | Backend Lead Developer | [@AbubakarTechy](https://github.com/AbubakarTechy) |
| **Muhammad Mutiullah** | Backend Contributor | [@muhammadmutiullah](https://github.com/muhammadmutiullah) |
| **Team Member** | Frontend Developer | Coming soon |

---

## 📄 License

This project is licensed under the **ISC License**.

---

<p align="center">
  Built with ❤️ for the Final Year Project
</p>
