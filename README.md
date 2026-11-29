<div align="center">

<img src="docs/assets/logo.png" alt="Autovia Car Rental logo" width="380" />

### A full-stack car rental marketplace where customers book vehicles and owners run their fleet, built with the MERN stack.

<p>
  <img alt="React" src="https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" />
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-20+-339933?logo=nodedotjs&logoColor=white" />
  <img alt="Express" src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white" />
  <img alt="MongoDB" src="https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white" />
  <img alt="ImageKit" src="https://img.shields.io/badge/ImageKit-CDN-0A66C2" />
  <img alt="Vercel" src="https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel&logoColor=white" />
  <img alt="License" src="https://img.shields.io/badge/License-MIT-F59E0B" />
</p>

<p>
  <a href="#-features">Features</a> ·
  <a href="#-system-architecture">Architecture</a> ·
  <a href="#-api-reference">API</a> ·
  <a href="#-getting-started">Getting Started</a> ·
  <a href="#-deployment">Deployment</a>
</p>

</div>

---

## 📖 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [System Architecture](#-system-architecture)
- [How Booking Works](#-how-booking-works)
- [Data Model](#-data-model)
- [Project Structure](#-project-structure)
- [API Reference](#-api-reference)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Deployment](#-deployment)
- [Security Highlights](#-security-highlights)
- [Roadmap](#-roadmap)
- [Author](#-author)

---

## 🚗 Overview

**Autovia** is a two-sided car rental platform. **Customers** search for vehicles by city and travel dates, see only the cars that are genuinely free for that window, and reserve them in a couple of clicks. **Owners** list their own cars, upload photos, switch availability on and off, and confirm or cancel incoming reservations from a dedicated dashboard.

Any registered user can become an owner with a single click ("List Your Car"), so the same account can rent *and* lend vehicles.

The project is split into two independently deployable apps:

| App | Folder | What it is |
| --- | --- | --- |
| **Client** | [`/client`](./client) | React 19 single-page app built with Vite and styled with Tailwind CSS 4 |
| **Server** | [`/server`](./server) | Express 5 REST API backed by MongoDB (Mongoose), with ImageKit for media |

---

## ✨ Features

### For customers

- **Date-aware search**: pick a pickup city, pickup date and return date on the home page; the API returns only cars that are free for the whole window.
- **Browse the fleet**: a searchable catalogue (brand, model, category, fuel, transmission, location) with animated car cards.
- **Car detail page**: full specs (seats, fuel, transmission, location), description, feature list and a sticky booking form with live date validation.
- **Reserve without a card**: bookings are created as `pending` and priced automatically (`price per day × number of days`).
- **My Bookings**: every reservation with its car, rental period, pickup location, total and colour-coded status (`pending` / `confirmed` / `cancelled`).
- **JWT login & signup**: modal-based authentication that keeps the session across reloads.

### For car owners

- **Become an owner instantly**: one click upgrades a customer account to the owner role.
- **Owner dashboard**: total cars, total bookings, pending and confirmed counts, monthly revenue, and the three most recent bookings.
- **Add a car**: image upload with preview, plus brand, model, year, daily price, category, transmission, fuel type, seats, location and description.
- **Manage cars**: toggle a car between *Available* and *Unavailable*, or remove a listing.
- **Manage bookings**: review incoming requests and confirm or cancel pending ones.
- **Profile photo**: update the avatar from the owner sidebar.

### Engineering highlights

- **Race-condition-safe reservations**: booking creation runs inside a MongoDB transaction with an optimistic version counter, so two customers can't grab the same car for overlapping dates.
- **Hardened uploads**: 4 MB limit, in-memory handling, **magic-byte** type verification (not just the file extension), and automatic cleanup of the uploaded image if the database write fails.
- **Optimised media**: images are served from the ImageKit CDN as auto-quality WebP.
- **Code-split frontend**: every page is lazy-loaded with `React.lazy` + `Suspense`.
- **Fail-fast configuration**: the server refuses to start with a weak `JWT_SECRET`, a missing database URI or missing ImageKit credentials, and production builds refuse to compile without `VITE_BASE_URL`.

---

## 🧰 Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, Vite 8, React Router 7, Tailwind CSS 4, Motion (animations), Axios, react-hot-toast |
| **Backend** | Node.js, Express 5, Mongoose 9, JSON Web Tokens, bcrypt, Multer, file-type, CORS, dotenv |
| **Database** | MongoDB (Atlas), database name `car-rental` |
| **Media** | ImageKit (upload SDK + CDN transformations) |
| **Tooling** | Yarn, oxlint, nodemon |
| **Hosting** | Vercel (two projects: static client + serverless API) |

---

## 🏛 System Architecture

<p align="center">
  <img src="docs/assets/architecture.svg" alt="Autovia system architecture diagram" width="100%" />
</p>

The browser talks to the Express API over REST/JSON and authenticates with a JWT. The API owns all business rules, persists data in MongoDB through Mongoose, and pushes images to ImageKit. Only the resulting image URLs are stored in the database, and the browser loads pictures straight from the ImageKit CDN.

### Request lifecycle

```mermaid
flowchart LR
    A[React page] -->|Axios + JWT| B[CORS allow-list]
    B --> C[express.json]
    C --> D{Protected route?}
    D -- yes --> E["protect middleware<br/>verify JWT, load user"]
    D -- no --> F[Controller]
    E --> F
    F -->|Mongoose| G[(MongoDB)]
    F -->|Owner uploads| H[(ImageKit)]
    F --> I["JSON response<br/>success / message / data"]
    I --> A
```

### Roles & access

```mermaid
flowchart TB
    V[Visitor] -->|Browse cars, search availability| P[Public endpoints]
    V -->|Register / Login| U[User]
    U -->|Create & view own bookings| P2[Authenticated endpoints]
    U -->|"Click 'List Your Car'"| O[Owner]
    O -->|"Add / toggle / remove cars<br/>Dashboard, confirm or cancel bookings"| P3[Owner-only endpoints]
```

---

## 🔄 How Booking Works

The booking flow is the heart of the app, so it gets extra care on the server.

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant UI as React client
    participant API as Express API
    participant DB as MongoDB

    C->>UI: Choose city + pickup / return dates
    UI->>API: POST /api/bookings/check-availability
    API->>DB: Cars in city, minus those with overlapping bookings
    DB-->>API: Available cars
    API-->>UI: availableCars[]
    C->>UI: Open a car, click "Book Now"
    UI->>API: POST /api/bookings/create (JWT)
    API->>DB: Start transaction
    API->>DB: Lock car (increment reservationVersion)
    API->>DB: Re-check overlapping pending / confirmed bookings
    alt car is free
        API->>DB: Insert booking (status = pending, price = days × rate)
        API->>DB: Commit
        API-->>UI: 201 Booking created
    else already reserved
        API->>DB: Abort
        API-->>UI: 409 Car is not available for these dates
    end
    Note over C,API: The owner later confirms or cancels from the dashboard
```

**Rules enforced by the API**

- Pickup and return dates must both be valid, and the return must be after the pickup.
- A car with `pending` or `confirmed` bookings that overlap the requested window is unavailable; `cancelled` bookings free the car again.
- The rental price is calculated server-side as `pricePerDay × ceil(days)`. The client never sends a price.
- Only the owner of a car can change the status of its bookings, and a cancelled booking can't be reactivated.
- Payments are currently handled **offline**: the owner's booking table labels every booking's payment as *Offline*.

---

## 🗄 Data Model

```mermaid
erDiagram
    USER ||--o{ CAR : "owns"
    USER ||--o{ BOOKING : "rents (user)"
    USER ||--o{ BOOKING : "receives (owner)"
    CAR  ||--o{ BOOKING : "is reserved in"

    USER {
        ObjectId _id PK
        string name
        string email UK
        string password "bcrypt hash"
        string role "user | owner"
        string image
        date createdAt
    }
    CAR {
        ObjectId _id PK
        ObjectId owner FK
        string brand
        string model
        string image "ImageKit URL"
        number year
        string category
        number seating_capacity
        string fuel_type
        string transmission
        number pricePerDay
        string location
        string description
        boolean isAvailable
        number reservationVersion "hidden"
    }
    BOOKING {
        ObjectId _id PK
        ObjectId car FK
        ObjectId user FK
        ObjectId owner FK
        date pickupDate
        date returnDate
        string status "pending | confirmed | cancelled"
        number price
    }
```

---

## 📁 Project Structure

```text
Autovia_Car_Rental_Booking_App_MERN/
├── client/                         # React + Vite frontend
│   ├── public/                     # Favicon
│   ├── src/
│   │   ├── assets/                 # Logo, icons, images, city list
│   │   ├── components/             # Navbar, Hero, Carcard, Banner, Login, Footer, ...
│   │   │   └── owner/              # Owner sidebar, navbar, title
│   │   ├── context/AppContext.jsx  # Global auth / cars / date state + Axios setup
│   │   ├── pages/                  # Home, Cars, CarDetails, MyBookings
│   │   │   └── owner/              # Layout, Dashboard, Addcar, ManageCars, ManageBookings
│   │   ├── App.jsx                 # Routes (lazy-loaded)
│   │   └── main.jsx                # App entry point
│   ├── vite.config.js
│   └── vercel.json                 # SPA rewrite
│
├── server/                         # Express + MongoDB backend
│   ├── config/                     # db.js (Mongoose), ImageKit.js
│   ├── controllers/                # user, owner and booking business logic
│   ├── middlewares/                # auth.js (JWT guard), multer.js (uploads)
│   ├── models/                     # User, Car, Booking schemas
│   ├── routes/                     # userRoutes, ownerRoutes, bookingRoutes
│   ├── server.js                   # App bootstrap, CORS, error handling
│   └── vercel.json                 # Serverless function routing
│
└── docs/assets/                    # README logo + architecture diagram
```

---

## 🔌 API Reference

Base URL (local): `http://localhost:7000`. Protected routes expect an `Authorization` header carrying the JWT (`Bearer <token>` is supported).

All responses follow the shape `{ "success": boolean, "message"?: string, ...data }`.

### Auth & public: `/api/user`

| Method | Endpoint | Auth | Description |
| --- | --- | :---: | --- |
| `POST` | `/register` | - | Create an account (`name`, `email`, `password` ≥ 8 chars) and return a JWT |
| `POST` | `/login` | - | Log in with `email` + `password` and return a JWT |
| `GET` | `/data` | 🔒 | Return the current user (without the password hash) |
| `GET` | `/cars` | - | List every car marked available |

### Owner: `/api/owner`

| Method | Endpoint | Auth | Description |
| --- | --- | :---: | --- |
| `POST` | `/change-role` | 🔒 | Upgrade the current user to `owner` |
| `POST` | `/add-car` | 🔒 Owner | Add a car (`multipart/form-data`: `image` file + `carData` JSON) |
| `GET` | `/cars` | 🔒 | List the owner's cars |
| `POST` | `/toggle-car` | 🔒 Car owner | Flip a car's `isAvailable` flag |
| `DELETE` | `/delete-car` | 🔒 Car owner | Remove a listing (detached from the owner and made unavailable) |
| `GET` | `/dashboard` | 🔒 Owner | Totals, pending / confirmed counts, monthly revenue, recent bookings |
| `POST` | `/update-image` | 🔒 | Upload a new profile image (`multipart/form-data`: `image`) |

### Bookings: `/api/bookings`

| Method | Endpoint | Auth | Description |
| --- | --- | :---: | --- |
| `POST` | `/check-availability` | - | Cars available in a `location` between `pickupDate` and `returnDate` |
| `POST` | `/create` | 🔒 | Create a booking for `car`, `pickupDate`, `returnDate` (transactional) |
| `GET` | `/user` | 🔒 | The current user's bookings, newest first |
| `GET` | `/owner` | 🔒 Owner | Bookings on the owner's cars, with customer details |
| `POST` | `/change-status` | 🔒 Booking owner | Set a booking to `pending`, `confirmed` or `cancelled` |

<details>
<summary><b>Example: create a booking</b></summary>

```http
POST /api/bookings/create
Authorization: Bearer <jwt>
Content-Type: application/json

{
  "car": "64f1c0a1b2c3d4e5f6a7b8c9",
  "pickupDate": "2026-12-20",
  "returnDate": "2026-12-23"
}
```

```json
{ "success": true, "message": "Booking created successfully." }
```

| Status | Meaning |
| --- | --- |
| `400` | Invalid dates or car ID |
| `401` | Missing / invalid token |
| `404` | Car not found |
| `409` | Car unavailable for the chosen dates |

</details>

---

## 🚀 Getting Started

### Prerequisites

- **Node.js 20+** and **Yarn**
- A **MongoDB Atlas** cluster (or any MongoDB *replica set*; booking uses transactions, which a standalone `mongod` does not support)
- A free **[ImageKit](https://imagekit.io)** account for image uploads

### 1. Clone the repository

```bash
git clone https://github.com/Ayush-verma25/Autovia_Car_Rental_Booking_App_MERN.git
cd Autovia_Car_Rental_Booking_App_MERN
```

### 2. Configure and start the API

```bash
cd server
cp .env.example .env      # then fill in your own values (see table below)
yarn install
yarn start                # or: yarn server   (auto-reload with nodemon)
```

The API starts on **http://localhost:7000**.

### 3. Configure and start the client

```bash
cd ../client
cp .env.example .env.local
yarn install
yarn dev
```

The app opens on **http://localhost:5173**.

### 4. Try it out

1. Register an account from the **Login** modal.
2. Click **List Your Car** to become an owner, then open the dashboard and add a car with a photo.
3. Register a second account (or log out), search by city and dates, and book the car.
4. Switch back to the owner account and confirm the booking in **Manage Bookings**.

> The database starts empty and there is no seed script, so add a few cars to see the catalogue come to life. The built-in city list is **New York, Los Angeles, Houston and Chicago**.

---

## 🔐 Environment Variables

### Server: `server/.env`

| Variable | Required | Description |
| --- | :---: | --- |
| `PORT` | - | API port (default `7000`) |
| `MONGODB_URI` | ✅ | MongoDB connection string (the database name `car-rental` is set in code) |
| `JWT_SECRET` | ✅ | Random secret of **at least 32 characters**; the server won't start otherwise |
| `IMAGEKIT_PRIVATE_KEY` | ✅ | ImageKit private key |
| `IMAGEKIT_URL_ENDPOINT` | ✅ | e.g. `https://ik.imagekit.io/your_imagekit_id` |
| `IMAGEKIT_PUBLIC_KEY` | - | ImageKit public key |
| `CLIENT_URLS` | ✅ in production | Comma-separated list of allowed frontend origins for CORS |

### Client: `client/.env.local`

| Variable | Required | Description |
| --- | :---: | --- |
| `VITE_BASE_URL` | ✅ | Public URL of the API, without a trailing slash (e.g. `http://localhost:7000`) |
| `VITE_CURRENCY` | - | Currency symbol shown in the UI (e.g. `$`) |

> ⚠️ `VITE_*` values are embedded in the public browser bundle, so never put secrets in them.

---

## 🌐 Deployment

Autovia is deployed as **two separate Vercel projects** from the same repository.

| | Frontend | API |
| --- | --- | --- |
| **Root directory** | `client` | `server` |
| **Build** | `yarn build` → `dist` | `@vercel/node` serverless function (`server.js`) |
| **Routing** | SPA rewrite to `index.html` (`vercel.json`) | All routes forwarded to `server.js` (`vercel.json`) |
| **Env vars** | `VITE_BASE_URL`, `VITE_CURRENCY` | `MONGODB_URI`, `JWT_SECRET`, `IMAGEKIT_*`, `CLIENT_URLS` |

**Order of operations**

1. Deploy the API first and copy its public URL.
2. Set `VITE_BASE_URL` on the client project to that URL, then deploy the client.
3. Add the client's production (and any preview) origin to `CLIENT_URLS` on the API project and redeploy.

Redeploy the client after changing any `VITE_` variable, because Vite inlines them at build time.

---

## 🛡 Security Highlights

- **Passwords** are hashed with bcrypt (10 rounds); inputs longer than bcrypt's 72-byte limit are rejected rather than silently truncated.
- **JWTs** expire after 7 days, and every protected request re-loads the user from the database, so a deleted user loses access immediately.
- **CORS allow-list** driven by `CLIENT_URLS`; production refuses to boot without it.
- **Authorization checks** on every owner action: a user can only toggle, remove or manage bookings for cars that belong to them.
- **Upload hardening**: size and field limits, in-memory processing, and file-type detection from the file's actual bytes.
- **Request size limit** of 1 MB on JSON bodies.
- **Secrets stay out of Git**: `.env` files are git-ignored and only `.env.example` templates are tracked. Never commit real credentials, and rotate any key that has ever been pushed.

---

## 🗺 Roadmap

Ideas for taking Autovia further:

- [ ] Online payments (Stripe / Razorpay) in place of the current offline payment flow
- [ ] Email or in-app notifications when a booking is confirmed or cancelled
- [ ] Customer-side booking cancellation
- [ ] Real customer reviews and ratings (the home-page testimonials are currently static)
- [ ] Server-side pagination, sorting and richer filters (price range, category, fuel type)
- [ ] Per-car features and image galleries
- [ ] Automated tests (API integration + component tests) and a CI pipeline
- [ ] Seed script with demo data

---

## 👤 Author

**Ayush Verma**

[![GitHub](https://img.shields.io/badge/GitHub-Ayush--verma25-181717?logo=github&logoColor=white)](https://github.com/Ayush-verma25)

If you found this project useful or interesting, a ⭐ on the repository is always appreciated!

---

<div align="center">
  <sub>Built with ❤️ using React, Node.js, Express and MongoDB.</sub>
</div>

<!--
  SCREENSHOTS (optional): add images to docs/screenshots/ and uncomment this section.

## 📸 Screenshots

| Home | Browse cars |
| --- | --- |
| ![Home](docs/screenshots/home.png) | ![Cars](docs/screenshots/cars.png) |

| Car details | My bookings |
| --- | --- |
| ![Car details](docs/screenshots/car-details.png) | ![My bookings](docs/screenshots/my-bookings.png) |

| Owner dashboard | Manage bookings |
| --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Manage bookings](docs/screenshots/manage-bookings.png) |
-->
