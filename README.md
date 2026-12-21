# ProjectHub

**Discover Opportunities. Build Together. Grow Together.**

ProjectHub is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) student project collaboration and opportunity management platform connecting college students, startups, software companies, and independent project providers.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Main Features](#2-main-features)
3. [Technology Stack](#3-technology-stack)
4. [Folder Structure](#4-folder-structure)
5. [Local MongoDB Community Server Setup](#5-local-mongodb-community-server-setup)
6. [MongoDB Compass Connection](#6-mongodb-compass-connection)
7. [Environment Configuration](#7-environment-configuration)
8. [Installation & Database Initialization](#8-installation--database-initialization)
9. [Running the Application](#9-running-the-application)
10. [API Documentation](#10-api-documentation)
11. [Testing Instructions](#11-testing-instructions)
12. [Deployment Guidance](#12-deployment-guidance)

---

## 1. Project Overview

ProjectHub bridges the gap between academic learning and real-world software engineering by enabling:

- **Students** to discover vetted projects, publish their own project ideas, form cross-college teams, collaborate inside milestone-driven workspaces, submit completed deliverables, and grow verified public portfolios.
- **Organizations** (startups, software companies, research labs, NGOs) to publish technical opportunities, review individual or team applications, manage active teams, monitor milestones, review final submissions, and earn an Admin-verified organization badge.
- **Administrators** to verify organizations, moderate project listings, investigate user reports, suspend/reactivate accounts, audit activity logs, and monitor platform analytics.

---

## 2. Main Features

- **Role-Based Authentication & Security**: JWT access tokens + rotating HTTP-only refresh token cookies, bcrypt password hashing (12 rounds), email verification tokens, password reset flow, Helmet headers, CORS restriction, Express rate limiting, Zod schema validation, and recursive NoSQL/XSS request sanitization.
- **Student & Organization Profiles**: Profile completion calculation, avatar/logo uploads, skills & tech stack tagging, Public/Private student visibility, and organization verification requests.
- **Project Marketplace & 6-Step Creation Wizard**: Search by title/technology, filter by 13 categories, 5 project types, skills, duration, participation type, and status; sort by newest, popularity, or deadline; bookmark projects; and publish via a 6-step wizard with banner upload and draft saving.
- **Skill-Based Recommendation Engine**: Calculates matching percentage, matching skills, and missing skills for open opportunities on the student dashboard.
- **Application & Team Formation**: Individual and team applications, duplicate application prevention, capacity enforcement, team creation, role assignment (`Team Leader`, `Frontend Developer`, `Backend Developer`, `UI/UX Designer`, `Database Developer`, `Other`), teammate search with complementary skill prioritization, and invitation/join request workflows.
- **Project Workspace, Milestones & Tasks**: Automatic progress percentage calculation from tasks and approved milestones, Kanban-style task statuses (`To Do`, `In Progress`, `Completed`), milestone submission & review feedback, workspace updates feed, and file attachments.
- **Submissions & Public Portfolios**: Final submission workflow (GitHub URL, live URL, documentation, screenshots, supporting files) with owner approval before appearing on the student's unique shareable portfolio URL (`/portfolio/:slug`).
- **Notifications, Reviews & Admin Analytics**: Persistent MongoDB notifications + optional Nodemailer transactional emails, post-completion 1–5 star peer/owner reviews, content reporting, and Recharts visual analytics for admins and organizations.

---

## 3. Technology Stack

- **Frontend**: React.js 18, Vite, Tailwind CSS, React Router DOM, Axios, Lucide React, React Hook Form, Zod, Recharts
- **Backend**: Node.js, Express.js, Mongoose ODM, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Multer, Nodemailer, Helmet, `express-rate-limit`, CORS, Zod
- **Database**: Local **MongoDB Community Server** (`mongodb://127.0.0.1:27017/projecthub_db`), inspected with **MongoDB Compass**
- **Optional Cloud Storage**: Cloudinary (automatically falls back to local disk storage in `server/uploads/` when Cloudinary keys are not set)

---

## 4. Folder Structure

```text
projecthub/
|-- client/
|   |-- public/
|   |-- src/
|       |-- assets/
|       |-- components/
|       |-- layouts/
|       |-- pages/
|       |-- hooks/
|       |-- context/
|       |-- services/
|       |-- utils/
|       |-- routes/
|       |-- App.jsx
|       |-- main.jsx
|   |-- package.json
|
|-- server/
|   |-- config/
|   |-- controllers/
|   |-- models/
|   |-- routes/
|   |-- middleware/
|   |-- services/
|   |-- validators/
|   |-- utils/
|   |-- uploads/
|   |-- scripts/
|   |-- app.js
|   |-- server.js
|   |-- package.json
|
|-- DEVELOPMENT_STATUS.md
|-- .gitignore
|-- README.md
```

---

## 5. Local MongoDB Community Server Setup

> **Important:** MongoDB Compass is a graphical inspection tool—it does **not** run the database engine itself. You must have **MongoDB Community Server** installed and running locally on port `27017`. ProjectHub explicitly blocks MongoDB Atlas (`mongodb+srv://`) and never switches to another database silently.

### Installing MongoDB Community Server (Windows)

1. Download **MongoDB Community Server** (`.msi` installer) from the official MongoDB Download Center.
2. Run the installer with **Install MongoDB as a Service** checked (default service name: `MongoDB`).
3. Verify or start the Windows service from an elevated PowerShell / Command Prompt:
   ```powershell
   Get-Service -Name "*mongo*"
   net start MongoDB
   ```
4. Confirm TCP port `27017` is listening:
   ```powershell
   Test-NetConnection -ComputerName 127.0.0.1 -Port 27017
   ```

### macOS / Linux

```bash
# macOS (Homebrew)
brew services start mongodb-community

# Ubuntu / Debian
sudo systemctl start mongod
sudo systemctl enable mongod
```

---

## 6. MongoDB Compass Connection

1. Open **MongoDB Compass**.
2. Click **New Connection** and enter:
   ```text
   mongodb://127.0.0.1:27017
   ```
3. Click **Connect**.
4. After running `npm run seed:admin` or using the application, open the database:
   ```text
   projecthub_db
   ```
5. You will see collections created by Mongoose (`users`, `studentprofiles`, `organizationprofiles`, `projects`, `applications`, `teams`, `teaminvitations`, `projectworkspaces`, `milestones`, `tasks`, `submissions`, `notifications`, `reviews`, `reports`, `verificationrequests`, `activitylogs`).

---

## 7. Environment Configuration

### Backend (`server/.env`)

Copy `server/.env.example` to `server/.env` and customize secrets:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/projecthub_db

JWT_SECRET=replace_with_secure_random_secret
JWT_REFRESH_SECRET=replace_with_another_secure_secret
JWT_EXPIRE=15m
JWT_REFRESH_EXPIRE=7d

CLIENT_URL=http://localhost:5173

# Optional Cloudinary (leave empty to use local server/uploads storage)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# Optional Nodemailer SMTP (leave empty to rely on in-app MongoDB notifications)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=
EMAIL_PASS=
EMAIL_FROM="ProjectHub <noreply@projecthub.local>"

# Initial Admin Seed Credentials
ADMIN_EMAIL=admin@projecthub.local
ADMIN_PASSWORD=Admin@ProjectHub2026!
ADMIN_NAME=ProjectHub Administrator
```

### Frontend (`client/.env`)

```env
VITE_API_URL=http://localhost:5000/api
```

---

## 8. Installation & Database Initialization

### 1. Install Backend Dependencies

```bash
cd server
npm install
```

### 2. Initialize Administrator Account

Public administrator registration is disabled. Seed the initial admin account using `server/.env` credentials:

```bash
npm run seed:admin
```

### 3. (Optional) Seed Demonstration Data

If you want sample students, verified organizations, projects, teams, and completed portfolio records for evaluation:

```bash
npm run seed:demo
```

Sample demo credentials created by `seed:demo`:
- Student: `aarav.sharma@mit.edu` / `DemoPass@2026`
- Organization: `projects@novatechlabs.io` / `DemoPass@2026`

### 4. Install Frontend Dependencies

```bash
cd ../client
npm install
```

---

## 9. Running the Application

Start the backend and frontend in separate terminals:

**Terminal 1 — Backend:**
```bash
cd server
npm run dev
```

**Terminal 2 — Frontend:**
```bash
cd client
npm run dev
```

### Local Addresses

- **Frontend App**: `http://localhost:5173`
- **Backend Server**: `http://localhost:5000`
- **REST API Base**: `http://localhost:5000/api`
- **Health Check**: `http://localhost:5000/api/health`
- **MongoDB**: `mongodb://127.0.0.1:27017/projecthub_db`

---

## 10. API Documentation

All responses follow a consistent JSON envelope:

```json
{
  "success": true,
  "message": "Action completed",
  "data": {}
}
```

### Route Groups

| Prefix | Highlights |
| --- | --- |
| `/api/health` | Local MongoDB connectivity & server uptime check |
| `/api/auth` | `POST /register/student`, `POST /register/organization`, `POST /login`, `POST /refresh`, `POST /logout`, `GET /me`, `POST /verify-email`, `POST /forgot-password`, `POST /reset-password`, `POST /change-password` |
| `/api/users` | `GET /me`, `PATCH /me` |
| `/api/students` | `GET /me`, `PUT /me`, `POST /me/avatar`, `GET /` (Find Teammates), `GET /portfolio/:slug`, `GET /:id` |
| `/api/organizations` | `GET /me`, `PUT /me`, `POST /me/logo`, `POST /me/verification-request`, `GET /`, `GET /:id` |
| `/api/projects` | `GET /stats/public`, `GET /recommendations/for-me`, `GET /mine`, `GET /bookmarks`, `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `PATCH /:id/status`, `DELETE /:id`, `POST /:id/banner`, `POST /:id/bookmark` |
| `/api/applications` | `POST /`, `GET /mine`, `GET /owner/all`, `GET /project/:projectId`, `PATCH /:id/withdraw`, `PATCH /:id/status` |
| `/api/teams` | `GET /mine`, `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `PATCH /:id/members/:memberId/role`, `DELETE /:id/leave`, `DELETE /:id/members/:memberId`, `DELETE /:id` |
| `/api/invitations` | `GET /mine`, `POST /`, `PATCH /:id/respond` |
| `/api/workspaces` | `GET /mine`, `GET /:id`, `PATCH /:id`, `POST /:id/updates`, `POST /:id/attachments` |
| `/api/milestones` | `POST /`, `PUT /:id`, `DELETE /:id`, `POST /:id/submit`, `PATCH /:id/review` |
| `/api/tasks` | `POST /`, `PUT /:id`, `PATCH /:id`, `DELETE /:id` |
| `/api/submissions` | `POST /`, `GET /project/:projectId`, `PATCH /:id/review` |
| `/api/notifications` | `GET /`, `PATCH /read-all`, `PATCH /:id/read`, `DELETE /:id` |
| `/api/reviews` | `POST /`, `GET /user/:userId`, `PATCH /:id/report` |
| `/api/reports` | `POST /`, `GET /mine` |
| `/api/admin` | `GET /overview`, `GET /users`, `PATCH /users/:id/suspend`, `PATCH /users/:id/reactivate`, `GET /organizations`, `GET /verifications`, `PATCH /verifications/:id`, `GET /projects`, `PATCH /projects/:id/moderation`, `GET /reports`, `PATCH /reports/:id`, `GET /logs` |
| `/api/analytics` | `GET /admin`, `GET /student`, `GET /organization` |
| `/api/discussions` | `GET /project/:projectId`, `POST /project/:projectId`, `PATCH /:id/pin`, `DELETE /:id`, `GET /workspace/:workspaceId`, `POST /workspace/:workspaceId` |
| `/api/certificates` | `GET /mine`, `GET /verify/:code` |
| `/api/search` | `GET /?q=...`, `GET /saved`, `POST /saved`, `DELETE /saved/:id` |

---

## 11. Testing Instructions

### Automated Backend & MongoDB Integration Suite

Run the end-to-end API integration test suite against local MongoDB `projecthub_db`:

```bash
cd server
npm run test:integration
```

This tests health checks, student/organization registration, RBAC enforcement, refresh token rotation, profile completion, project creation/search/bookmarking, skill recommendations, teams & invitations, duplicate/capacity application validation, workspace tasks/milestones/progress recalculation, final submissions, public portfolio rendering, reviews, notifications, verification approval, and admin analytics—cleaning up its temporary test records automatically afterward.

### Frontend Production Build Check

```bash
cd client
npm run build
```

---

## 12. Deployment Guidance

1. Provision a production **MongoDB** instance (self-hosted or managed replica set for full multi-document transaction support) and update `MONGODB_URI`.
2. Set strong unique values for `JWT_SECRET` and `JWT_REFRESH_SECRET` and set `NODE_ENV=production`.
3. Configure `CLIENT_URL` to your deployed frontend origin for strict CORS and secure cookies.
4. Add Cloudinary (`CLOUDINARY_*`) and SMTP (`EMAIL_*`) credentials so uploaded media and transactional emails persist outside ephemeral server disks.
5. Build the client (`npm run build` in `client/`) and serve behind Nginx/CDN while running `node server.js` under PM2 or Docker.
