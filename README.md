# Scrap X – Vehicle Scrapping Marketplace and Management System

**Scrap X** is a full-stack MERN (MongoDB, Express.js, React 18 + Vite, Node.js) web application that connects vehicle owners (**Clients**) with registered vehicle scrapping facilities (**Companies**) under centralized **Admin** governance. It streamlines vehicle registration, document uploads, shared scrap valuation, competitive offer comparison, 6-stage live job tracking via Socket.IO, Certificate of Deposit (CoD) generation, and scrap-payout / road-tax rebate claims.

---

## Features by Role

### 1. Client (Vehicle Owner — `user`)
- Register and log in securely with JWT authentication.
- Register vehicles (`make`, `model`, `year`, `vehicleType`, `fuelType`, `weightKg`, `chassisNumber`, `condition`) and upload documents (RC Book, Insurance, ID Proof, PUC) via Multer.
- Preview estimated scrap value and road-tax rebate using the **Shared Valuation Formula**.
- Publish scrap requests with pickup address and preferred pickup date.
- Compare competing offers from approved scrapping companies side-by-side and accept the best offer.
- Track scrapping progress across **6 live stages** (`Document Verification` → `Pickup Scheduled` → `Vehicle Inspection` → `Depollution` → `Dismantling` → `Certificate Generated`) with real-time **Socket.IO** updates.
- View/print verifiable **Certificates of Deposit (CoD)**.
- Check claim eligibility and submit claims for **Scrap Value Payout**, **Road-Tax Rebate**, or **Combined** payout.

### 2. Scrapping Company (`company`)
- Register as a Scrapping Company with registration (CIN) and RVSF license credentials (starts in `pending` status) and upload compliance documents.
- Once **approved by Admin**, browse open marketplace scrap requests with search/filters and inspect vehicle specs/documents.
- Submit or update offers bounded by the platform's shared valuation formula range, or withdraw pending offers.
- Manage assigned scrapping jobs sequentially through all 6 stages while recording inspection, battery removal, fluid drainage, and salvage weight logs.
- Automatically generate and issue verifiable Certificates of Deposit upon completing dismantling.

### 3. Administrator (`admin`)
- Sign in via the dedicated **Admin Portal** (`/admin/login`) using seeded admin credentials.
- Review company profiles and compliance documents, and **Approve** or **Reject** (with reason) scrapping companies.
- View and filter all registered users and **Activate / Suspend** non-admin accounts.
- Monitor all scrap requests and scrapping job timelines across the marketplace.
- Review client claims (`under_review`, `approved`, `rejected`) and execute a simulated **Mock Payout** that marks claims `paid` and generates a unique `TXN-SCRAPX-...` transaction ID.
- Configure the **Shared Vehicle Valuation Rules** (scrap rate per kg, condition multipliers, fuel multipliers, age depreciation, offer variance bounds, and road-tax rebate percentage).

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS (dark slate + indigo/emerald theme), React Router v6, Axios, Lucide React, Socket.IO Client
- **Backend:** Node.js (ES Modules), Express.js, Mongoose ODM, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Multer, Socket.IO
- **Database:** MongoDB

---

## Folder Structure (Strict MVC Pattern)

```text
ScrapX/
├── .gitignore
├── README.md
├── client/                         # React + Vite Frontend (View & Client Services)
│   ├── .env.example
│   ├── vite.config.js              # Proxies /api, /uploads, and /socket.io to :5000
│   └── src/
│       ├── components/             # Reusable UI components (Table, Modal, Badge, StageTimeline, etc.)
│       ├── context/                # AuthContext & SocketContext (real-time notifications)
│       ├── layouts/                # DashboardLayout wrapper
│       ├── pages/                  # Role-specific React Views (Client, Company, Admin)
│       ├── services/               # Axios API modules routed through services/api.js
│       └── utils/                  # Shared formatters, stage constants, badge maps
└── server/                         # Node + Express Backend (Models, Controllers, Routes)
    ├── .env.example
    ├── app.js                      # Express setup, /uploads static serving, route mounting, error handlers
    ├── server.js                   # HTTP server, MongoDB connection, Socket.IO bootstrap
    ├── seed.js                     # Database seed script for demo accounts & realistic sample data
    ├── config/db.js                # Mongoose connection helper
    ├── controllers/                # Business logic only (try/catch + next(error))
    ├── middleware/                 # JWT protect, authorize(...roles), Multer upload, global errorHandler
    ├── models/                     # Mongoose schemas & relationships (ObjectId refs)
    ├── routes/                     # Express URL-to-controller mappings
    ├── uploads/                    # Multer uploaded documents (ignored by git except .gitkeep)
    └── utils/                      # JWT generator, pagination, shared valuation formula, Socket.IO & notifications
```

### How MVC Is Organized
- **Models (`server/models/`):** Pure Mongoose schemas, validation rules, and ObjectId relationships (`User`, `CompanyProfile`, `Vehicle`, `ValuationRule`, `ScrapRequest`, `Offer`, `ScrapJob`, `Certificate`, `Claim`, `Notification`).
- **Controllers (`server/controllers/`):** Pure request/business logic handlers returning standardized `{ success, message, data }` JSON (and `{ items, total, page, pages }` for paginated lists).
- **Routes (`server/routes/`):** Map HTTP methods and paths to middleware (`protect`, `authorize`, Multer) and controllers without inline business logic.
- **Views (`client/src/pages/` & `components/`):** React components consuming backend APIs exclusively through `client/src/services/`.

---

## Setup & Installation Steps

### Prerequisites
- Node.js v18+ and npm
- Local MongoDB instance running on `127.0.0.1:27017` (or MongoDB Atlas URI)

### 1. Configure Environment Variables
Create `.env` files from the provided `.env.example` templates:

**`server/.env`**
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/scrapx
JWT_SECRET=your_strong_secret_key_here
CLIENT_URL=http://localhost:5173
```

**`client/.env`**
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

### 2. Install Dependencies
```bash
cd server
npm install

cd ../client
npm install
```

### 3. Seed Sample Data
```bash
cd server
npm run seed
```

### 4. Run Both Servers in Development
In Terminal 1 (Backend + Socket.IO):
```bash
cd server
npm run dev
```

In Terminal 2 (Frontend Vite Dev Server):
```bash
cd client
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Seeded Login Accounts

| Role | Name | Email | Password | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | Vikram Sharma | `admin@scrapx.com` | `Password@123` | Login at `/admin/login` (or `/login`) |
| **Client (`user`)** | Arjun Nair | `client@scrapx.com` | `Password@123` | Has vehicles, open request with 2 offers, active job, and CoD ready for claim |
| **Client (`user`)** | Priya Menon | `priya@scrapx.com` | `Password@123` | Has open listing and an approved claim ready for Admin mock payout |
| **Company (Approved)** | Rajesh Verma (GreenMelt) | `company@scrapx.com` | `Password@123` | Approved RVSF with marketplace access & assigned job |
| **Company (Approved)** | Suresh Iyer (EcoSteel) | `ecosteel@scrapx.com` | `Password@123` | Approved RVSF with offers & issued CoD |
| **Company (Pending)** | Meera Deshmukh (NovaScrap) | `pendingcompany@scrapx.com` | `Password@123` | Pending Admin approval (useful for testing `/admin/companies`) |

---

## REST API Reference

| Method | Endpoint | Access | Controller |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public (Client / Company) | `registerUser` |
| `POST` | `/api/auth/login` | Public | `loginUser` |
| `GET` / `PUT` | `/api/auth/me` | Logged-in | `getUserProfile` / `updateUserProfile` |
| `GET` / `PUT` | `/api/companies/me` | `company` | `getMyCompanyProfile` / `upsertMyCompanyProfile` |
| `POST` | `/api/companies/me/documents` | `company` (Multer) | `uploadCompanyDocument` |
| `GET` | `/api/companies` | `admin` | `getAllCompanies` |
| `PATCH` | `/api/companies/:id/approval` | `admin` | `reviewCompanyApproval` |
| `GET` / `POST` | `/api/vehicles` | `user` (`GET` also `admin`) | `getVehicles` / `createVehicle` |
| `GET` / `PUT` / `DELETE` | `/api/vehicles/:id` | Owner / `admin` | `getVehicleById` / `updateVehicle` / `deleteVehicle` |
| `POST` / `DELETE` | `/api/vehicles/:id/documents` | Owner | `uploadVehicleDocument` / `deleteVehicleDocument` |
| `GET` | `/api/valuations/rules` | Logged-in | `getValuationRules` |
| `PUT` | `/api/valuations/rules/:vehicleType` | `admin` | `upsertValuationRule` |
| `POST` | `/api/valuations/calculate` | Logged-in | `calculateValuationPreview` |
| `GET` / `POST` | `/api/scrap-requests` | Role-scoped (`POST`: `user`) | `getScrapRequests` / `createScrapRequest` |
| `GET` / `PATCH` | `/api/scrap-requests/:id` (`.../cancel`) | Owner / Approved Co / `admin` | `getScrapRequestById` / `cancelScrapRequest` |
| `GET` | `/api/offers/my` | `company` | `getMyCompanyOffers` |
| `GET` | `/api/offers/request/:requestId` | Request owner / `admin` | `getOffersForRequest` |
| `POST` | `/api/offers` | Approved `company` | `createOrUpdateOffer` |
| `PATCH` | `/api/offers/:id/accept` | Request owner | `acceptOffer` |
| `PATCH` | `/api/offers/:id/withdraw` | Offer owner (`company`) | `withdrawOffer` |
| `GET` | `/api/jobs` & `/api/jobs/:id` | Owner / Assigned Co / `admin` | `getScrapJobs` / `getScrapJobById` |
| `PATCH` | `/api/jobs/:id/stage` | Assigned `company` | `advanceJobStage` |
| `GET` | `/api/certificates` & `/:id` | Owner / Issuer / `admin` | `getCertificates` / `getCertificateById` |
| `GET` | `/api/claims/eligibility/:certificateId` | Certificate owner / `admin` | `checkClaimEligibility` |
| `GET` / `POST` | `/api/claims` | `user` (`GET` also `admin`) | `getClaims` / `createClaim` |
| `PATCH` | `/api/claims/:id/review` | `admin` | `reviewClaim` |
| `PATCH` | `/api/claims/:id/pay` | `admin` | `processMockClaimPayout` |
| `GET` / `PATCH` | `/api/notifications` (`/:id/read`, `/read-all`) | Logged-in (own) | `notificationController` |
| `GET` | `/api/admin/stats` & `/api/admin/users` | `admin` | `getAdminDashboardStats` / `getAllUsers` |
| `PATCH` | `/api/admin/users/:id/status` | `admin` | `toggleUserStatus` |

---

## Screenshots

- `[Placeholder: Client Dashboard & Shared Valuation Estimator]`
- `[Placeholder: Vehicle Registration & Document Upload Modal]`
- `[Placeholder: Scrap Request Offer Comparison View]`
- `[Placeholder: 6-Stage Live Scrapping Job Tracker & Certificate of Deposit]`
- `[Placeholder: Company Marketplace & Stage Advancement Console]`
- `[Placeholder: Admin Company Approval, Valuation Rules & Mock Payout Console]`
#   s c r a p  
 #   s c r a p  
 