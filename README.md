# 🤝 VOLUNTECH

**AI-Powered Volunteer Management & Verification Platform**

> Connecting university students, verified NGOs, and academic administrations across Pakistan for skill-matched community service, anti-fraud QR/GPS attendance, and tamper-proof volunteer transcripts.

[![Live App](https://img.shields.io/badge/Live%20Demo-voluntechai.vercel.app-2563EB?style=flat-square&logo=vercel&logoColor=white)](https://voluntechai.vercel.app)
[![React](https://img.shields.io/badge/Frontend-React%2019%20%2B%20Vite-61DAFB?style=flat-square&logo=react&logoColor=black)]()
[![Tailwind CSS](https://img.shields.io/badge/Styling-Tailwind%20CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)]()
[![Node.js](https://img.shields.io/badge/Backend-Node.js%2022%20%2B%20Express%204-339933?style=flat-square&logo=node.js&logoColor=white)]()
[![MongoDB](https://img.shields.io/badge/Database-MongoDB%20Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white)]()
[![License](https://img.shields.io/badge/License-ISC-blue?style=flat-square)]()

---

## 📋 Table of Contents

- [About](#-about)
- [Screenshots](#-screenshots)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [API Reference](#-api-reference)
- [Postman Testing Guide](#-postman-testing-guide)
- [Contributors](#-contributors)
- [License](#-license)

---

## 🎯 About

**VOLUNTECH** replaces scattered social-media volunteer calls and manual paper logs with one unified web and mobile-ready PWA platform:

- **Role-Based Portals (`RBAC`):** Dedicated dashboards for **Students**, **NGOs**, **University Admins**, and **System Admins** backed by JWT access tokens and HttpOnly refresh cookies.
- **Verified NGO Pipeline:** Newly registered NGOs submit registration documents and require System Admin accreditation before publishing events, with automated SendGrid email notifications.
- **AI Opportunity Matching:** In-app **TF-IDF + Cosine Similarity** recommendation engine with city boost matches students to relevant opportunities in real time.
- **GeoJSON Discovery & Atomic RSVP:** Cursor-paginated event feeds with Mapbox GL pins, 2dsphere GeoJSON radius queries, and concurrency-safe capacity locking.
- **Anti-Fraud QR & GPS Attendance:** NGOs display 30-second rotating **TOTP** QR codes (`speakeasy`) while students check in/out via in-app `jsQR` camera scanning validated against a 50-meter Haversine GPS geofence and live **Socket.io** attendance counters.
- **University Approval & Signed Transcripts:** University Admins batch-approve logged hours and resolve disputes with immutable `AuditLog` trails; students unlock milestone badges and download **PDFKit** transcripts signed with UUID v4 + HMAC-SHA256 and publicly verifiable at `/verify`.

---

## 📸 Screenshots

### Web Portal (Desktop)

| Student AI Dashboard | NGO Management Dashboard |
| :---: | :---: |
| ![Student Dashboard](./poster/screenshots/web-student-dashboard.png) | ![NGO Dashboard](./poster/screenshots/web-ngo-dashboard.png) |

| NGO Rotating TOTP QR & Live Attendance |
| :---: |
| ![NGO QR Attendance](./poster/screenshots/web-ngo-qr.png) |

### Mobile Web & PWA Views

| Student Dashboard | Opportunities Discovery | In-App QR + GPS Scanner |
| :---: | :---: | :---: |
| ![Mobile Student Dashboard](./poster/screenshots/mobile-student-dashboard.png) | ![Mobile Opportunities](./poster/screenshots/mobile-opportunities.png) | ![Mobile QR Scanner](./poster/screenshots/mobile-qr-scanner.png) |

---

## 🛠 Tech Stack

| Layer | Technologies |
|-------|-------------|
| **Frontend & PWA** | React 19, Vite 8, React Router v7, Tailwind CSS, Lucide Icons, `vite-plugin-pwa` (Workbox) |
| **Maps, QR & Real-Time UI** | Mapbox GL JS (lazy-loaded), `jsQR`, `qrcode`, Socket.io Client, Axios |
| **Backend Runtime & API** | Node.js (22.x), Express 4, `express-validator`, Helmet, CORS, Rate Limiting, NoSQL Sanitization |
| **Database & Geospatial** | MongoDB Atlas, Mongoose ODM, GeoJSON `2dsphere` Spatial Indexing |
| **AI, Auth & Documents** | `natural` (TF-IDF + Cosine Similarity), JWT + bcrypt, `speakeasy` (TOTP), PDFKit, `json2csv`, Multer, SendGrid |
| **Deployment & Hosting** | Vercel Serverless (`backend/api/index.js`) & Static Edge (`frontend/`), Netlify / AWS Amplify configs |

---

## 📁 Project Structure

```
VOLUNTECH/
├── backend/
│   ├── api/
│   │   └── index.js                  # Vercel serverless Express entry wrapper
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js                 # MongoDB Atlas / local connection helper
│   │   │   └── socketio.js           # Socket.io initialization & room broadcaster
│   │   ├── controllers/
│   │   │   ├── adminNgoController.js
│   │   │   ├── attendanceController.js
│   │   │   ├── authController.js
│   │   │   ├── eventController.js
│   │   │   ├── modelTestController.js
│   │   │   ├── portfolioController.js
│   │   │   ├── recommendationController.js
│   │   │   ├── rsvpController.js
│   │   │   ├── skillTagController.js
│   │   │   ├── statsController.js
│   │   │   ├── studentProfileController.js
│   │   │   └── universityController.js
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js     # JWT verification & user hydration
│   │   │   ├── errorHandler.js       # Global Express error formatter
│   │   │   ├── rateLimiter.js        # API & auth rate limiting
│   │   │   ├── rbacMiddleware.js     # Role-based access guards
│   │   │   └── validate.js           # express-validator runner
│   │   ├── models/
│   │   │   ├── AttendanceLog.js
│   │   │   ├── AuditLog.js
│   │   │   ├── Event.js
│   │   │   ├── NGOProfile.js
│   │   │   ├── Otp.js
│   │   │   ├── RSVP.js
│   │   │   ├── SkillTag.js
│   │   │   ├── StudentProfile.js
│   │   │   ├── Transcript.js
│   │   │   ├── UniversityAdminProfile.js
│   │   │   ├── User.js
│   │   │   └── index.js
│   │   ├── routes/
│   │   │   ├── index.js              # API v1 router (/api/v1/*)
│   │   │   ├── adminRoutes.js
│   │   │   ├── adminSkillTagRoutes.js
│   │   │   ├── attendanceRoutes.js
│   │   │   ├── authRoutes.js
│   │   │   ├── eventRoutes.js
│   │   │   ├── modelTestRoutes.js
│   │   │   ├── ngoRoutes.js
│   │   │   ├── ngoUploadRoutes.js
│   │   │   ├── portfolioRoutes.js
│   │   │   ├── recommendationRoutes.js
│   │   │   ├── rsvpRoutes.js
│   │   │   ├── skillTagRoutes.js
│   │   │   ├── studentRoutes.js
│   │   │   └── universityRoutes.js
│   │   ├── seed/
│   │   │   └── seed.js               # Master database seeder (admins, NGOs, events, students)
│   │   ├── services/
│   │   │   ├── auditLogger.js        # Immutable audit trail writer
│   │   │   ├── authService.js        # Registration, login, token rotation
│   │   │   ├── badgeService.js       # Approved hours & milestone badges
│   │   │   ├── pdfService.js         # Signed PDFKit transcript generator
│   │   │   ├── recommendationService.js # TF-IDF + cosine similarity engine
│   │   │   └── reminderService.js    # Node-Cron 24h event reminders
│   │   ├── utils/
│   │   │   ├── AppError.js
│   │   │   ├── asyncHandler.js
│   │   │   ├── emailHelper.js        # SendGrid mailer
│   │   │   ├── fileUpload.js         # Multer upload config (local / S3)
│   │   │   ├── haversine.js          # 50m GPS geofence validator
│   │   │   ├── jwtHelper.js
│   │   │   ├── logger.js             # Winston logger
│   │   │   └── response.js
│   │   ├── app.js                    # Express app, CORS, Helmet & middleware setup
│   │   └── server.js                 # HTTP + Socket.io server entry point
│   ├── vercel.json
│   └── package.json
├── frontend/
│   ├── public/
│   │   ├── favicon.svg
│   │   ├── logo.svg
│   │   ├── pwa-192x192.png           # PWA & Android launcher icon
│   │   ├── pwa-512x512.png
│   │   ├── pwa-maskable-512x512.png
│   │   ├── robots.txt
│   │   └── _redirects
│   ├── src/
│   │   ├── api/                      # Axios client, Socket.io & domain API modules
│   │   ├── assets/                   # UI illustrations & static media
│   │   ├── components/               # Auth, layout, maps, NGO, portfolio, student & UI components
│   │   ├── constants/                # Roles & verification constants
│   │   ├── context/                  # AuthContext & NotificationsContext
│   │   ├── hooks/                    # useAuth, useGeolocation, useLiveAttendance, useNotifications
│   │   ├── pages/
│   │   │   ├── admin/                # Admin Dashboard, NGO Verification, Batch Approval, Disputes, Taxonomy, Analytics, Users
│   │   │   ├── auth/                 # Login, Register, Forgot Password, Reset Password
│   │   │   ├── common/               # Notifications, Public Transcript Verifier (/verify), Status & 404 pages
│   │   │   ├── ngo/                  # NGO Dashboard, Events, Create Event, Applicants, QR Attendance, Roster, Broadcasts, Analytics, Settings
│   │   │   └── student/              # Student Dashboard, Opportunities, Events, Details, QR Scanner, Achievements, Profile
│   │   ├── routes/                   # AppRoutes, ProtectedRoute, PublicOnlyRoute
│   │   ├── tests/                    # Frontend unit & config test suites
│   │   ├── utils/                    # AI discovery, geolocation, QR/TOTP, portfolio, analytics helpers
│   │   ├── App.jsx
│   │   ├── main.jsx                  # React entry & Workbox PWA registration
│   │   └── sw.js                     # Custom Workbox Service Worker
│   ├── index.html
│   ├── vite.config.js
│   ├── vercel.json
│   └── package.json
├── postman/
│   ├── VOLUNTECH_API_Collection.json
│   └── VOLUNTECH_Environment.json
├── amplify.yml
├── netlify.toml
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v20+ (22.x recommended)
- **MongoDB** (Local MongoDB Community Server or MongoDB Atlas)
- **Git**

### 1. Clone the Repository

```bash
git clone https://github.com/voluntechfyp-gif/VOLUNTECH.git
cd VOLUNTECH
```

### 2. Backend Setup

```bash
cd backend
npm install

# Configure your local .env based on backend/.env.example
# Seed demo admins, verified NGOs, events, skill tags & students
npm run seed

# Start Express + Socket.io dev server (http://localhost:5000)
npm run dev
```

Health check: `GET http://localhost:5000/api/v1/health`

### 3. Frontend Setup

```bash
cd frontend
npm install

# Configure your local .env based on frontend/.env.example
# Start Vite dev server (http://localhost:3000)
npm run dev
```

Open **`http://localhost:3000`** in your browser.

---

## 🔐 Environment Variables

> Environment variables are intentionally hidden in this public repository for security.  
> Refer to `backend/.env.example` and `frontend/.env.example` locally to configure your keys before running or deploying.

---

## 📡 API Reference

Base URL: `/api/v1` (Local: `http://localhost:5000/api/v1`)

| Module | Key Endpoints | Access | Description |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /health` | Public | Server status and uptime |
| **Auth** | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` | Public / Private | JWT + HttpOnly refresh cookie auth |
| **Password Reset** | `POST /auth/forgot-password`, `POST /auth/reset-password` | Public | Email OTP password recovery |
| **Skill Tags** | `GET /skill-tags`, `POST/PATCH/DELETE /admin/skill-tags` | Public / Admin | Global skill & cause taxonomy |
| **Students** | `GET /students/profile`, `PATCH /students/profile` | Student | Profile, skills & location preferences |
| **NGO Upload & Admin** | `POST /ngo/upload-doc`, `GET /admin/ngo/pending`, `PATCH /admin/ngo/:id/approve\|reject`, `PATCH /admin/user/:id/suspend` | NGO / Admin | Document upload, NGO review & user suspension |
| **Events** | `GET /events`, `GET /events/:id`, `POST/PATCH/DELETE /events` | Public / NGO | Cursor pagination, GeoJSON radius & CRUD |
| **AI Recommendations** | `GET /recommendations` | Student | TF-IDF & Cosine Similarity ranked feed |
| **RSVP** | `POST /rsvp/:eventId/apply`, `DELETE /rsvp/:eventId/withdraw`, `GET /rsvp/my-applications`, `GET /rsvp/:eventId/applicants`, `PATCH /rsvp/:eventId/respond/:rsvpId` | Student / NGO | Atomic capacity reservation & applicant review |
| **QR & GPS Attendance** | `GET /attendance/qr-generate/:eventId`, `POST /attendance/check-in\|check-out/:eventId`, `POST /attendance/manual-override`, `GET /attendance/live/:eventId` | NGO / Student / Public | 30s TOTP QR, 50m Haversine GPS & live stats |
| **University Approvals** | `GET /university/approvals`, `PATCH /university/batch-approve`, `PATCH /university/dispute/:id` | Uni / System Admin | Batch hour approval & dispute audit log |
| **Portfolio & Verify** | `GET /portfolio/transcript/download`, `GET /portfolio/verify/:trackingId` | Student / Public | Signed PDFKit transcript & public verification |
| **Analytics & Exports** | `GET /events/:id/roster.csv`, `GET /ngo/dashboard/stats`, `GET /admin/stats` | NGO / Admin | CSV roster export & portal metrics |

---

## 📮 Postman Testing Guide

A ready-to-use Postman collection is available in [`postman/`](./postman):

1. Open Postman → **Import** → select both:
   - `postman/VOLUNTECH_API_Collection.json`
   - `postman/VOLUNTECH_Environment.json`
2. Select **VOLUNTECH Development Environment** in the top-right dropdown.
3. Run `npm run seed` inside `backend/` once, then run any login request (`Login - Student`, `Login - NGO`, etc.) to auto-capture `{{accessToken}}`.

---

## 👥 Contributors

| Name | Roll / Reg # | Role | GitHub |
|------|--------------|------|--------|
| **Abu Bakar Rasheed** | `L1F23BSSE0371` | Full-Stack Developer & Lead | [@AbubakarTechy](https://github.com/AbubakarTechy) |
| **Ashfaq Haider Khan** | `L1F21BSSE0014` | Full-Stack Developer | — |
| **Muhammad Mutiullah** | `L1F22BSSE0280` | Backend Developer | [@muhammadmutiullah](https://github.com/muhammadmutiullah) |

---

## 📄 License

This project is licensed under the **ISC License**.

---

<p align="center">
  Built for Final Year Project (Group S26SE021) — University of Central Punjab
</p>
