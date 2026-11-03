# VolunTech Backend API

VolunTech is an AI-powered volunteer management platform connecting Students, NGOs, and University Admins. It features QR/TOTP geo-fenced attendance, volunteer recommendations, and verified hour transcripts.

This repository contains the Node.js/Express REST API backend.

---

## Tech Stack

- **Runtime:** Node.js (CommonJS, `require`)
- **Framework:** Express.js 4
- **Database:** MongoDB Atlas + Mongoose
- **Authentication & Security:** JSON Web Tokens (`jsonwebtoken`), `bcrypt` (cost factor 12), `cookie-parser`, `helmet`, `cors`
- **Validation:** `express-validator`
- **Logging:** `winston` + `morgan`
- **Development:** `nodemon`

---

## Folder Structure

```
voluntech-backend/
├── logs/                         # Application log files (gitignored)
│   ├── combined.log
│   └── error.log
├── src/
│   ├── config/
│   │   └── db.js                 # MongoDB Mongoose connection
│   ├── controllers/              # Request handling & response dispatching
│   ├── middleware/
│   │   ├── authMiddleware.js     # JWT verification middleware
│   │   ├── errorHandler.js       # Centralized error handler & 404 handler
│   │   ├── rbacMiddleware.js     # Role-based access control middleware
│   │   └── validate.js           # Express-validator result checker
│   ├── models/                   # Mongoose schemas & models
│   │   ├── NGOProfile.js
│   │   ├── StudentProfile.js
│   │   ├── UniversityAdminProfile.js
│   │   └── User.js
│   ├── routes/
│   │   └── index.js              # Central API v1 router
│   ├── seed/
│   │   └── seed.js               # Initial database seed script
│   ├── services/                 # Core business logic
│   ├── utils/
│   │   ├── AppError.js           # Custom operational error class
│   │   ├── asyncHandler.js       # Async wrapper for controllers
│   │   ├── jwtHelper.js          # JWT sign/verify utilities
│   │   ├── logger.js             # Winston structured logging
│   │   └── response.js           # Standardized JSON response envelope
│   ├── app.js                    # Express app configuration & middlewares
│   └── server.js                 # Server entry point & graceful shutdown
├── .env.example                  # Template for environment variables
├── .gitignore                    # Ignored files (node_modules, .env, logs)
├── package.json
└── README.md
```

---

## Standard API Response Envelope

Every endpoint in VolunTech adheres to a standard JSON envelope:

### Success Response (2xx)
```json
{
  "success": true,
  "data": { ... },
  "message": "Operation description"
}
```

### Error Response (4xx, 5xx)
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error explanation"
  }
}
```

---

## Getting Started

### 1. Prerequisites
- Node.js (v18 or higher recommended)
- MongoDB instance (MongoDB Atlas connection string or local MongoDB)

### 2. Installation
Clone the repository and install dependencies:
```bash
npm install
```

### 3. Environment Configuration
Copy the `.env.example` file to `.env`:
```bash
cp .env.example .env
```
Update the `.env` file with your credentials:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/voluntech?retryWrites=true&w=majority
JWT_ACCESS_SECRET=your_jwt_access_secret_key
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your_jwt_refresh_secret_key
JWT_REFRESH_EXPIRES_IN=7d
BCRYPT_SALT_ROUNDS=12
```

### 4. Running the Server

#### Development Mode (with hot-reloading via Nodemon):
```bash
npm run dev
```

#### Production Mode:
```bash
npm start
```

---

## Available Endpoints (Sprint 1 - VT-BE-01)

### Health Check
- **Endpoint:** `GET /api/v1/health`
- **Description:** Verifies server uptime, health status, and environment.
- **Access:** Public
- **Sample Response:**
```json
{
  "success": true,
  "data": {
    "status": "UP",
    "uptime": "12 seconds",
    "timestamp": "2026-11-03T18:25:00.000Z",
    "environment": "development"
  },
  "message": "Server is healthy and running smoothly"
}
```

---

## Git Workflow
- Development branch: `develop`
- Feature branches: `feature/VT-BE-0X-<feature-name>`
- Each feature branch is branched from `develop`, tested, committed, and pushed.
