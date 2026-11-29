<div align="center">

# 🚗 Autovia: Car Rental Booking Platform

**A full-stack MERN marketplace where customers book cars in seconds and owners run their fleet from a dedicated dashboard.**

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20+-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_9-47A248?logo=mongodb&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT-000000?logo=jsonwebtokens&logoColor=white)
![ImageKit](https://img.shields.io/badge/Media-ImageKit-0A66FF)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [System Architecture](#system-architecture)
- [Core Workflows](#core-workflows)
- [Data Model](#data-model)
- [Project Structure](#project-structure)
- [API Reference](#api-reference)
- [Engineering Highlights](#engineering-highlights)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Deployment (Vercel)](#deployment-vercel)
- [Known Limitations & Roadmap](#known-limitations--roadmap)
- [Author](#author)

---

## Overview

**Autovia** is a two-sided car rental platform built on the MERN stack.

- **Customers** search cars by pickup city and date range, see only the vehicles that are genuinely free for those dates, and reserve one with a single click.
- **Owners** list their own vehicles with photos, toggle availability, and manage incoming reservations (confirm or cancel) from a dashboard with live fleet and revenue stats.

Any registered user can switch to an **owner** account from the navbar, so the same login serves both sides of the marketplace.

The project is split into two independently deployable apps, a **React SPA** (`client/`) and a **REST API** (`server/`), both configured for Vercel.

---

## Key Features

### For customers
- **Date-aware search**: pick a city, pickup date and return date; the API returns only cars with no overlapping active booking.
- **Browse and filter**: full catalogue with instant client-side search across brand, model, category, fuel type, transmission and location.
- **Car details page** with specs, description, per-day pricing and a sticky booking panel.
- **One-click reservation** with automatic total-price calculation (days × daily rate); no payment details required to reserve.
- **My Bookings**: track every reservation with its status (`pending`, `confirmed`, `cancelled`), rental period, pickup location and total.
- **JWT authentication** with a modal login / sign-up flow built on the native `<dialog>` element.

### For owners
- **Dashboard** with total cars, total bookings, pending and confirmed counts, recent bookings, and revenue for the current month.
- **Add car** with image upload (validated and stored on ImageKit's CDN).
- **Manage cars**: show/hide a car from search with one click, or remove a listing.
- **Manage bookings**: review requests and change status with a dropdown.
- **Profile photo upload** from the sidebar.

---

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | React 19, Vite 8 | SPA and build tooling |
| | React Router 7 | Client-side routing with lazy-loaded pages |
| | Tailwind CSS 4 | Utility-first styling with custom theme tokens |
| | Motion | Page and element animations |
| | Axios, react-hot-toast | HTTP client and notifications |
| **Backend** | Node.js (ES modules), Express 5 | REST API |
| | MongoDB, Mongoose 9 | Database and ODM (with multi-document transactions) |
| | JSON Web Tokens, bcrypt | Stateless auth and password hashing |
| | Multer, file-type | In-memory uploads and magic-byte image validation |
| | ImageKit | Image hosting, CDN and on-the-fly transformations |
| **Tooling** | Oxlint, Nodemon | Linting and dev server reload |
| **Hosting** | Vercel (two projects) | Static SPA + Node serverless API |

---

## System Architecture

```mermaid
flowchart LR
    subgraph Client["Browser"]
        SPA["React SPA<br/>(Vite build)"]
    end

    subgraph VercelFE["Vercel: Frontend project"]
        Static["Static assets<br/>SPA rewrite to index.html"]
    end

    subgraph VercelBE["Vercel: API project"]
        API["Express 5 API<br/>CORS allow-list, JSON parser"]
        MW["Middleware<br/>JWT protect, Multer"]
        CTRL["Controllers<br/>user, owner, booking"]
        API --> MW --> CTRL
    end

    DB[("MongoDB<br/>Users, Cars, Bookings")]
    IK[["ImageKit<br/>Storage + CDN"]]

    SPA -- "loads app" --> Static
    SPA -- "REST / JSON<br/>Authorization: token" --> API
    CTRL -- "Mongoose<br/>(transactions)" --> DB
    CTRL -- "upload / delete" --> IK
    SPA -. "optimised images<br/>(WebP, auto quality)" .-> IK
```

### Architecture at a glance

| Concern | Approach |
|---|---|
| **Separation** | Frontend and API are independent deployables communicating only over HTTPS/JSON. |
| **API style** | REST under `/api/user`, `/api/owner` and `/api/bookings`. Every response follows `{ success, message, ...data }`. |
| **Layering (server)** | `routes` → `middlewares` → `controllers` → `models`, with `config` for DB and ImageKit clients. |
| **State (client)** | A single `AppContext` provider holds auth, user, role, car list and search dates. Pages fetch their own data. |
| **Routing (client)** | Public customer pages and an owner area (`/owner/*`) nested under a shared layout. All routes are code-split with `React.lazy`. |
| **Auth** | Login returns a 7-day JWT stored in `localStorage` and attached to every Axios request. The server re-loads the user on each protected request. |
| **Media** | Images never touch the database or disk. They are streamed to ImageKit and only the CDN URL is stored. |

---

## Core Workflows

### 1. Searching for available cars

```mermaid
sequenceDiagram
    actor U as Customer
    participant C as React Client
    participant S as Express API
    participant DB as MongoDB

    U->>C: Choose city + pickup/return dates
    C->>S: POST /api/bookings/check-availability
    S->>S: Validate date range (return > pickup)
    S->>DB: Find cars in city where isAvailable = true
    loop for each car
        S->>DB: Any pending/confirmed booking overlapping the range?
    end
    S-->>C: availableCars[]
    C-->>U: Render matching cars
```

### 2. Creating a booking (concurrency-safe)

```mermaid
sequenceDiagram
    actor U as Customer
    participant C as React Client
    participant S as Express API
    participant DB as MongoDB

    U->>C: Click "Book Now"
    C->>S: POST /api/bookings/create (JWT)
    S->>S: protect() verifies token and loads user
    S->>S: Validate ObjectId and date range
    S->>DB: START TRANSACTION
    S->>DB: Lock car: findOneAndUpdate(isAvailable) + $inc reservationVersion
    S->>DB: Re-check overlapping bookings (inside transaction)
    alt Car is free
        S->>DB: Insert booking (price = ceil(days) x pricePerDay)
        S->>DB: COMMIT
        S-->>C: 201 Booking created
    else Conflict / unavailable
        S->>DB: ABORT
        S-->>C: 409 Car is not available
    end
```

### 3. Booking status lifecycle

```mermaid
stateDiagram-v2
    [*] --> pending: Customer books
    pending --> confirmed: Owner confirms
    confirmed --> pending: Owner reverts
    pending --> cancelled: Owner cancels
    confirmed --> cancelled: Owner cancels
    cancelled --> [*]: Terminal (cannot be reactivated)
```

Both `pending` and `confirmed` bookings block the car for overlapping dates; `cancelled` bookings free it again.

### 4. Image upload pipeline

```mermaid
flowchart LR
    A["Owner selects image<br/>(max 4 MB, checked in UI)"] --> B["Multer<br/>memory storage, 1 file"]
    B --> C{"file-type<br/>magic-byte check:<br/>is it a real image?"}
    C -- No --> X["400 Rejected"]
    C -- Yes --> D["Validate car fields<br/>(Mongoose validate)"]
    D --> E["Upload to ImageKit<br/>/cars or /users"]
    E --> F["Save CDN URL<br/>w-1280, q-auto, f-webp"]
    F -- "DB save fails" --> G["Delete orphaned image<br/>from ImageKit"]
    F -- "Success" --> H["201 Created"]
```

---

## Data Model

```mermaid
erDiagram
    USER ||--o{ CAR : "owns"
    USER ||--o{ BOOKING : "makes (user)"
    USER ||--o{ BOOKING : "receives (owner)"
    CAR  ||--o{ BOOKING : "is reserved in"

    USER {
        ObjectId _id
        string name
        string email "unique"
        string password "bcrypt hash"
        string role "user | owner"
        string image
        date createdAt
    }
    CAR {
        ObjectId _id
        ObjectId owner FK
        string brand
        string model
        number year
        string category
        number seating_capacity
        string fuel_type
        string transmission
        number pricePerDay
        string location
        string description
        string image "ImageKit URL"
        boolean isAvailable
        number reservationVersion "hidden, concurrency guard"
    }
    BOOKING {
        ObjectId _id
        ObjectId car FK
        ObjectId user FK
        ObjectId owner FK
        date pickupDate
        date returnDate
        string status "pending | confirmed | cancelled"
        number price
    }
```

All collections use Mongoose `timestamps`. The database name is `car-rental`.

---

## Project Structure

```text
Autovia_Car_Rental_Booking_App_MERN/
├── client/                         # React + Vite single-page app
│   ├── public/                     # Favicon
│   ├── src/
│   │   ├── assets/                 # Icons, images, city list, menu config
│   │   ├── components/             # Navbar, Hero, Carcard, Login, Footer, ...
│   │   │   └── owner/              # Owner navbar, sidebar (profile upload), title
│   │   ├── context/AppContext.jsx  # Global auth / cars / dates state + Axios setup
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── Cars.jsx            # Search results + client-side filter
│   │   │   ├── CarDetails.jsx      # Booking form
│   │   │   ├── MyBookings.jsx
│   │   │   └── owner/              # Layout, Dashboard, Addcar, ManageCars, ManageBookings
│   │   ├── App.jsx                 # Route table (lazy-loaded)
│   │   ├── main.jsx                # Providers: Router, AppContext, MotionConfig
│   │   └── index.css               # Tailwind + theme tokens
│   ├── vercel.json                 # SPA rewrite rule
│   ├── vite.config.js              # Env validation at build time
│   └── .env.example
│
├── server/                         # Express REST API
│   ├── config/
│   │   ├── db.js                   # Mongoose connection
│   │   └── ImageKit.js             # ImageKit client + URL builder
│   ├── controllers/
│   │   ├── userControllers.js      # register, login, profile, public car list
│   │   ├── ownerControllers.js     # cars CRUD, dashboard, role switch, avatar
│   │   └── bookingControllers.js   # availability, create, list, status change
│   ├── middlewares/
│   │   ├── auth.js                 # JWT `protect` middleware
│   │   └── multer.js               # Upload limits (memory storage)
│   ├── models/                     # User.js, Car.js, booking.js
│   ├── routes/                     # userRoutes, ownerRoutes, bookingRoutes
│   ├── server.js                   # App bootstrap, CORS, error handler
│   ├── vercel.json                 # Serverless function routing
│   └── .env.example
│
└── README.md
```

---

## API Reference

Base URL: `http://localhost:7000` (local) · All bodies are JSON unless noted.
🔒 = requires `Authorization` header (`Bearer <token>` or the raw token).

### Auth and users: `/api/user`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/register` | | Create an account. Body: `name`, `email`, `password` (8–72 bytes). Returns a JWT. |
| `POST` | `/login` | | Authenticate. Body: `email`, `password`. Returns a JWT. |
| `GET` | `/data` | 🔒 | Current user profile (password excluded). |
| `GET` | `/cars` | | All cars where `isAvailable = true`. |

### Owner: `/api/owner`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/change-role` | 🔒 | Promote the current user to `owner`. |
| `POST` | `/add-car` | 🔒 owner | `multipart/form-data`: `image` (file) + `carData` (JSON string). |
| `GET` | `/cars` | 🔒 | Cars belonging to the current owner. |
| `POST` | `/toggle-car` | 🔒 owner of car | Flip `isAvailable`. Body: `carId`. |
| `DELETE` | `/delete-car` | 🔒 owner of car | Unlist a car (soft delete). Body: `carId`. |
| `GET` | `/dashboard` | 🔒 owner | Totals, pending/confirmed counts, 3 recent bookings, current-month revenue. |
| `POST` | `/update-image` | 🔒 | `multipart/form-data`: `image`. Updates the profile photo. |

### Bookings: `/api/bookings`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/check-availability` | | Body: `location`, `pickupDate`, `returnDate`. Returns cars free for the range. |
| `POST` | `/create` | 🔒 | Body: `car`, `pickupDate`, `returnDate`. Transactional reservation. |
| `GET` | `/user` | 🔒 | Bookings made by the current user, newest first. |
| `GET` | `/owner` | 🔒 owner | Bookings received by the current owner, with customer details. |
| `POST` | `/change-status` | 🔒 owner of booking | Body: `bookingId`, `status` (`pending` / `confirmed` / `cancelled`). |

**Standard response shape**

```json
{ "success": true, "message": "Booking created successfully." }
```

```json
{ "success": false, "message": "Car is not available for these dates." }
```

Typical status codes: `200/201` success · `400` validation · `401` unauthenticated · `403` not the resource owner · `404` not found · `409` booking conflict · `413` file too large · `500` server error.

---

## Engineering Highlights

**Correctness under concurrency**
- Booking creation runs inside a **MongoDB transaction**. A hidden `reservationVersion` counter on the car is incremented first, so two simultaneous requests for the same car contend on the same document write and cannot both pass the overlap check.
- Overlap detection treats only `pending` and `confirmed` bookings as blocking, so cancellations release the car automatically.
- Totals are computed **server-side** (`ceil(days) × pricePerDay`); the client never supplies a price.

**Security**
- Passwords hashed with **bcrypt**; inputs are type-checked, and passwords are capped at 72 bytes to match bcrypt's real limit.
- The server **refuses to start** unless `JWT_SECRET` is at least 32 characters, and in production unless `CLIENT_URLS` is set.
- **Strict CORS allow-list** (comma-separated exact origins), with localhost defaults only in development.
- **Ownership checks** on every mutating owner/booking route; role checks enforced on the server, not just hidden in the UI.
- Uploads are limited to **4 MB / 1 file** and verified by **magic bytes** (`file-type`), not by the client-supplied MIME type. JSON bodies are capped at 1 MB.
- `.env` files are git-ignored; only `.env.example` templates are committed.

**Data integrity**
- If a car's database insert fails after its image was uploaded, the **orphaned ImageKit file is deleted**.
- "Delete car" is a **soft delete** (owner cleared and car hidden), so historical bookings that reference it remain intact.
- Cancelled bookings cannot be reactivated.

**Frontend quality**
- Route-level **code splitting** (`React.lazy` + `Suspense`).
- **`AbortController`** cancels in-flight availability and car requests, preventing stale results from overwriting newer ones.
- Build-time guard in `vite.config.js` fails the production build if `VITE_BASE_URL` is missing or not HTTP(S).
- Accessible details: native `<dialog>` modal with labelled title, `aria-live` search status, proper `<label>` associations, and `aria-busy` on the booking button.
- Object URLs for image previews are revoked on change and unmount to avoid memory leaks.
- Images are served from ImageKit as **WebP with automatic quality** (`w-1280` for cars, `w-400` for avatars).

---

## Getting Started

### Prerequisites

- **Node.js 20.19+** (LTS recommended) and **Yarn** (the repo ships `yarn.lock`; npm also works)
- A **MongoDB** deployment that supports transactions. **MongoDB Atlas** (free tier) works out of the box.
  > ⚠️ Bookings use multi-document transactions, which require a **replica set**. A plain standalone `mongod` will fail with *"Transaction numbers are only allowed on a replica set member or mongos"*. Use Atlas, or start a local single-node replica set (`mongod --replSet rs0`, then run `rs.initiate()` once in `mongosh`).
- A free **[ImageKit](https://imagekit.io)** account for image storage

### 1. Clone

```bash
git clone https://github.com/Ayush-verma25/Autovia_Car_Rental_Booking_App_MERN.git
cd Autovia_Car_Rental_Booking_App_MERN
```

### 2. Configure and start the API

```bash
cd server
cp .env.example .env        # then fill in your values (see below)
yarn install
yarn server                 # dev: nodemon with auto-reload
# or: yarn start            # plain node
```

The API listens on **http://localhost:7000**. Visiting `/` returns `Server is Up and Running!`.

### 3. Configure and start the client

```bash
cd ../client
cp .env.example .env.local  # VITE_BASE_URL=http://localhost:7000
yarn install
yarn dev
```

Open **http://localhost:5173**.

### 4. Try it out

1. Click **Login → Sign up** and create an account.
2. Click **List cars** in the navbar to upgrade to an owner, then add a car from the dashboard (the search uses the cities *New York, Los Angeles, Houston, Chicago*, so use one of these as the car's location).
3. Register a second account, search by that city and dates, and book the car.
4. Switch back to the owner account and confirm the booking from **Manage Bookings**.

### Useful scripts

| Where | Command | What it does |
|---|---|---|
| `client` | `yarn dev` | Start Vite dev server |
| `client` | `yarn build` | Production build to `dist/` |
| `client` | `yarn preview` | Serve the production build locally |
| `client` | `yarn lint` | Lint with Oxlint |
| `server` | `yarn server` | Start API with Nodemon |
| `server` | `yarn start` | Start API with Node |

---

## Environment Variables

### `server/.env`

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | ✅ | MongoDB connection string (must support transactions) |
| `JWT_SECRET` | ✅ | Random secret, **at least 32 characters** |
| `IMAGEKIT_PRIVATE_KEY` | ✅ | ImageKit private API key |
| `IMAGEKIT_URL_ENDPOINT` | ✅ | e.g. `https://ik.imagekit.io/your_id` |
| `IMAGEKIT_PUBLIC_KEY` | optional | ImageKit public key |
| `CLIENT_URLS` | ✅ in production | Comma-separated list of allowed frontend origins |
| `PORT` | optional | Defaults to `7000` |

### `client/.env.local`

| Variable | Required | Description |
|---|---|---|
| `VITE_BASE_URL` | ✅ | Public URL of the API, no trailing slash |
| `VITE_CURRENCY` | optional | Currency symbol shown in the UI, e.g. `$` |

> 🔐 `VITE_*` values are embedded in the public browser bundle, so **never put secrets in them**. Never commit `.env` files, and rotate any credential that has ever been committed or shared.

---

## Deployment (Vercel)

Create **two Vercel projects** from the same repository.

**API project**
1. Set the **Root Directory** to `server`. The included `vercel.json` routes all requests to the Express app through `@vercel/node`.
2. Add `MONGODB_URI`, `JWT_SECRET`, `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_URL_ENDPOINT` and `CLIENT_URLS` (plus optionally `IMAGEKIT_PUBLIC_KEY`).
3. Set `CLIENT_URLS` to the exact frontend origin(s), including any preview URLs that need API access.
4. Deploy (or redeploy after changing environment variables).

**Frontend project**
1. Set the **Root Directory** to `client`, **Build Command** to `yarn build` and **Output Directory** to `dist`.
2. Set `VITE_BASE_URL` to the deployed API URL (no trailing slash) and `VITE_CURRENCY` to your display currency.
3. Redeploy after changing any `VITE_` variable, since Vite bakes them in at build time. The included `vercel.json` rewrites all paths to `index.html` so client-side routes work on refresh.

---

## Known Limitations & Roadmap

This project intentionally focuses on the booking and fleet-management core. Planned improvements:

- [ ] **Payments** (e.g. Stripe) and a deposit / refund flow. Reservations currently need no payment.
- [ ] **Customer-initiated cancellation** (only owners can change status today).
- [ ] **Email / in-app notifications** for booking requests and status changes.
- [ ] **Dynamic locations** managed in the database instead of a fixed four-city list.
- [ ] **Server-side search, filtering and pagination** for large catalogues.
- [ ] **Reviews and ratings**, plus per-car feature lists (currently a static list on the details page).
- [ ] **Automated tests** (API integration tests and component tests) and a CI pipeline.
- [ ] **Rate limiting and security headers** (`express-rate-limit`, `helmet`) on the API.
- [ ] **Role approval flow** for owners (currently any user can self-upgrade).
- [ ] **Newsletter backend** (the signup form is currently a demo and stores nothing).

<!--
📸 SCREENSHOTS: add images to docs/screenshots/ and uncomment this block.

## Screenshots

| Home | Search Results |
|:---:|:---:|
| ![Home](docs/screenshots/home.png) | ![Cars](docs/screenshots/cars.png) |

| Car Details | My Bookings |
|:---:|:---:|
| ![Details](docs/screenshots/car-details.png) | ![Bookings](docs/screenshots/my-bookings.png) |

| Owner Dashboard | Add Car |
|:---:|:---:|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Add car](docs/screenshots/add-car.png) |
-->

---

## Author

**Ayush Verma**

[![GitHub](https://img.shields.io/badge/GitHub-Ayush--verma25-181717?logo=github&logoColor=white)](https://github.com/Ayush-verma25)

If you found this project useful or interesting, consider giving it a ⭐

---

<div align="center">

Released under the **MIT License**. Built with React, Express and MongoDB.

</div>
