<div align="center">

<img src="docs/logo.svg" alt="Autovia Car Rental logo" width="360" />

### Drive Anywhere, Book in Seconds

A full-stack **MERN** car-rental marketplace where customers search real-time availability and book in a few clicks, and car owners list vehicles and manage reservations from a dedicated dashboard.

<br />

![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-000000?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT-000000?style=flat-square&logo=jsonwebtokens&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-F59E0B?style=flat-square)

[Features](#-features) · [Architecture](#-architecture) · [Data Model](#-data-model) · [API Reference](#-api-reference) · [Getting Started](#-getting-started) · [Deployment](#-deployment)

</div>

<!--
  LIVE DEMO: once deployed, add a line here, for example:
  **Live demo:** https://your-autovia-app.vercel.app
-->

---

## 📖 Table of Contents

1. [Overview](#-overview)
2. [Features](#-features)
3. [Tech Stack](#-tech-stack)
4. [Architecture](#-architecture)
5. [Booking Engine](#-booking-engine)
6. [Data Model](#-data-model)
7. [Project Structure](#-project-structure)
8. [API Reference](#-api-reference)
9. [Getting Started](#-getting-started)
10. [Environment Variables](#-environment-variables)
11. [Deployment](#-deployment)
12. [Security](#-security)
13. [Roadmap](#-roadmap)
14. [Author](#-author)

---

## 🚗 Overview

**Autovia** connects people who need a car with people who own one.

- **Customers** pick a city and a date range, see only the cars that are actually free for those dates, and book instantly.
- **Owners** turn any account into a listing account with one click, upload cars with photos, track bookings, confirm or cancel requests, and watch their monthly revenue on a dashboard.

The project is split into two independently deployable apps, a **React + Vite** single-page client and an **Express 5 + MongoDB** REST API, both hosted on Vercel.

---

## ✨ Features

### For customers
- **Availability search**: choose pickup city, pickup date, and return date; the API returns only cars with no overlapping reservations.
- **Browse and filter**: free-text search across brand, model, category, fuel type, transmission, and location.
- **Car details page**: photo, specs (seats, fuel, transmission, location), description, and a live booking panel with the daily price.
- **One-click booking** with date validation (no past dates, return must be after pickup) and an automatic total price.
- **My Bookings**: full history with a colour-coded status badge (`pending`, `confirmed`, `cancelled`), rental period, and total price.
- **Email + password accounts** with a combined login / sign-up modal and a persistent session.

### For owners
- **Become an owner** from the navbar ("List Cars") without creating a second account.
- **Add Car**: image upload plus brand, model, year, daily price, category, transmission, fuel type, seating capacity, location, and description.
- **Manage Cars**: toggle a car's availability on or off, or remove a listing.
- **Manage Bookings**: review incoming requests and confirm or cancel pending ones.
- **Dashboard**: total cars, total bookings, pending and confirmed counts, the three most recent bookings, and revenue for the current month.
- **Profile photo upload** from the owner sidebar.

### Engineering highlights
- **Transaction-based booking** that is designed to prevent overlapping reservations when requests arrive at the same time (see [Booking Engine](#-booking-engine)).
- **Role-based access control** (`user` / `owner`) with ownership checks on every mutating owner endpoint.
- **Secure image pipeline**: uploads are held in memory, validated by their real file signature, stored on **ImageKit**, and served as resized WebP through the CDN.
- **Code-split frontend**: every route is lazy-loaded, and in-flight requests on the search and details pages are cancelled with `AbortController` when the inputs change.
- **Serverless-ready API**: the Express app is exported for Vercel and only calls `listen()` outside Vercel.

---

## 🧰 Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, Vite, React Router 7, Context API, Axios, Tailwind CSS 4, Motion (animations), react-hot-toast |
| **Backend** | Node.js, Express 5, Mongoose 9, JSON Web Tokens, bcrypt, Multer, file-type |
| **Database** | MongoDB (Atlas), database name `car-rental` |
| **Media** | ImageKit (upload SDK + CDN transformations) |
| **Tooling** | oxlint, nodemon, Yarn |
| **Hosting** | Vercel (two projects: static client and Node serverless API) |

---

## 🏗 Architecture

<div align="center">
  <img src="docs/architecture.svg" alt="Autovia system architecture diagram" width="100%" />
</div>

### How a request flows

1. The **React SPA** keeps auth state, the car list and the search dates in a single `AppContext`. Axios attaches the JWT to every request.
2. The **Express API** applies a CORS allow-list and JSON parsing, then routes to `/api/user`, `/api/owner` or `/api/bookings`.
3. Protected routes pass through the `protect` middleware, which verifies the token and loads the user from MongoDB. Image routes additionally pass through Multer.
4. **Controllers** run the business logic through Mongoose models. Booking creation runs inside a database transaction.
5. Car and profile images are uploaded to **ImageKit**. Only the resulting CDN URL is stored in MongoDB, and the browser loads images straight from the CDN.

### Booking request lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant UI as React SPA
    participant API as Express API
    participant DB as MongoDB

    C->>UI: Choose car and dates, click Book
    UI->>API: POST /api/bookings/create (JWT)
    API->>API: Protect middleware verifies JWT and loads user
    API->>API: Validate dates and car ID
    API->>DB: Start session and transaction
    API->>DB: Lock car (increment reservationVersion)
    API->>DB: Find overlapping pending/confirmed bookings
    alt Car unavailable or dates overlap
        API-->>UI: 409 Conflict
    else Dates are free
        API->>DB: Save booking (status pending, price = days x daily price)
        API-->>UI: 201 Created
        UI-->>C: Redirect to My Bookings
    end
```

---

## ⚙️ Booking Engine

Preventing two customers from renting the same car on the same days is the heart of the app. `createBooking` handles it like this:

1. **Validate input**: both dates must be valid, and the return date must be after the pickup date; the car ID must be a valid ObjectId.
2. **Open a MongoDB transaction** so all of the following steps succeed or fail together.
3. **Claim the car**: `findOneAndUpdate` on the car increments a hidden `reservationVersion` counter. Two simultaneous bookings for the same car both write to the same document, so they conflict instead of both slipping through.
4. **Check overlap**: any existing booking for that car with status `pending` or `confirmed` whose range intersects the requested range rejects the request with `409`.
5. **Price it**: `price = pricePerDay × ceil(days)`.
6. **Save** the booking as `pending`.

**Booking status lifecycle**

```mermaid
stateDiagram-v2
    [*] --> pending: Customer books
    pending --> confirmed: Owner confirms
    pending --> cancelled: Owner cancels
    cancelled --> [*]: Terminal state
```

- Only the **owner of the car** can change a booking's status.
- A `cancelled` booking can never be reactivated.
- Cancelled bookings stop blocking the calendar, so the car becomes bookable again for those dates.

---

## 🗄 Data Model

```mermaid
erDiagram
    USER ||--o{ CAR : "owns"
    USER ||--o{ BOOKING : "books as customer"
    USER ||--o{ BOOKING : "receives as owner"
    CAR  ||--o{ BOOKING : "is reserved in"

    USER {
        ObjectId _id PK
        string name
        string email UK
        string password "bcrypt hash"
        string role "user or owner"
        string image "ImageKit URL"
    }

    CAR {
        ObjectId _id PK
        ObjectId owner FK
        string brand
        string model
        number year
        string category "Sedan, SUV, Van, Crossover, Hatchback, 4x4"
        number seating_capacity
        string fuel_type "Petrol, Diesel, Hybrid, EV, LPG/CNG"
        string transmission "Manual, Automatic, CVT, Semi-Automatic"
        number pricePerDay
        string location
        string description
        string image "ImageKit URL"
        boolean isAvailable
        number reservationVersion "hidden, used for booking locks"
    }

    BOOKING {
        ObjectId _id PK
        ObjectId car FK
        ObjectId user FK
        ObjectId owner FK
        date pickupDate
        date returnDate
        string status "pending, confirmed, cancelled"
        number price
    }
```

All three collections use Mongoose `timestamps` (`createdAt`, `updatedAt`).

---

## 📁 Project Structure

```text
Autovia_Car_Rental_Booking_App_MERN/
├── client/                         # React + Vite single-page app
│   ├── public/                     # favicon
│   ├── src/
│   │   ├── assets/                 # logo, icons, images, assets.js (city list, menu links)
│   │   ├── components/
│   │   │   ├── owner/              # Sidebar, owner navbar, owner title
│   │   │   ├── Hero.jsx            # availability search form
│   │   │   ├── Carcard.jsx         # car tile
│   │   │   ├── FeaturedSection.jsx, Banner.jsx, Testimonials.jsx, Newsletter.jsx
│   │   │   ├── Navbar.jsx, Footer.jsx, Login.jsx, Loader.jsx, Title.jsx
│   │   ├── context/AppContext.jsx  # auth, user, cars, search dates, axios setup
│   │   ├── pages/
│   │   │   ├── Home.jsx, Cars.jsx, CarDetails.jsx, MyBookings.jsx
│   │   │   └── owner/              # Layout, Dashboard, AddCar, ManageCars, ManageBookings
│   │   ├── App.jsx                 # lazy-loaded routes
│   │   └── main.jsx
│   ├── vercel.json                 # SPA rewrite to index.html
│   └── vite.config.js
│
├── server/                         # Express REST API
│   ├── config/
│   │   ├── db.js                   # MongoDB connection
│   │   └── ImageKit.js             # ImageKit client + URL helper
│   ├── controllers/                # userControllers, ownerControllers, bookingControllers
│   ├── middlewares/
│   │   ├── auth.js                 # JWT "protect" middleware
│   │   └── multer.js               # in-memory uploads, 4 MB limit
│   ├── models/                     # User, Car, booking
│   ├── routes/                     # userRoutes, ownerRoutes, bookingRoutes
│   ├── server.js                   # app entry point
│   └── vercel.json                 # routes all traffic to the Express function
│
└── README.md
```

---

## 🔌 API Reference

Base URL: `http://localhost:7000` in development. Protected routes expect the JWT in the `Authorization` header (`Bearer <token>` is accepted).

All responses follow the shape `{ "success": boolean, ... }` and include a `message` on failure.

### Users: `/api/user`

| Method | Endpoint | Auth | Description |
| --- | --- | :---: | --- |
| `POST` | `/register` | – | Create an account (`name`, `email`, `password` of at least 8 characters). Returns a JWT. |
| `POST` | `/login` | – | Log in with `email` and `password`. Returns a JWT. |
| `GET` | `/data` | ✅ | Get the logged-in user's profile (without password). |
| `GET` | `/cars` | – | List all cars currently marked available. |

### Owner: `/api/owner`

| Method | Endpoint | Auth | Description |
| --- | --- | :---: | --- |
| `POST` | `/change-role` | ✅ | Upgrade the current user to `owner`. |
| `POST` | `/add-car` | ✅ owner | Create a listing. `multipart/form-data` with `image` (file) and `carData` (JSON string). |
| `GET` | `/cars` | ✅ | List the current owner's cars. |
| `POST` | `/toggle-car` | ✅ owner of car | Flip a car's `isAvailable` flag (`carId`). |
| `DELETE` | `/delete-car` | ✅ owner of car | Remove a listing (`carId`). The car is detached from the owner and marked unavailable, which keeps booking history intact. |
| `GET` | `/dashboard` | ✅ owner | Totals, pending and confirmed counts, recent bookings, monthly revenue. |
| `POST` | `/update-image` | ✅ | Upload a new profile photo (`image` file). |

### Bookings: `/api/bookings`

| Method | Endpoint | Auth | Description |
| --- | --- | :---: | --- |
| `POST` | `/check-availability` | – | Cars in a `location` that are free between `pickupDate` and `returnDate`. |
| `POST` | `/create` | ✅ | Create a booking (`car`, `pickupDate`, `returnDate`). Transactional. |
| `GET` | `/user` | ✅ | The current user's bookings, newest first, with car details. |
| `GET` | `/owner` | ✅ owner | Bookings received for the owner's cars, with customer details. |
| `POST` | `/change-status` | ✅ owner of car | Set a booking to `pending`, `confirmed` or `cancelled` (`bookingId`, `status`). |

**Common status codes:** `400` invalid input · `401` not authorized · `403` not the resource owner · `404` not found · `409` conflict (car or dates unavailable) · `413` image over 4 MB.

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** (current LTS, 20.19 or newer recommended)
- **Yarn** (the repo ships `yarn.lock` files)
- A **MongoDB** deployment that supports transactions: a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster works out of the box (a local standalone `mongod` does not, because booking creation uses a transaction; use a local replica set if you go local)
- An [ImageKit](https://imagekit.io) account (free tier is enough) for image uploads

### 1. Clone the repository

```bash
git clone https://github.com/Ayush-verma25/Autovia_Car_Rental_Booking_App_MERN.git
cd Autovia_Car_Rental_Booking_App_MERN
```

### 2. Configure the API

```bash
cd server
cp .env.example .env      # then fill in your own values (see Environment Variables)
yarn install
yarn start                # production-style start on http://localhost:7000
# or: yarn server         # auto-reload with nodemon
```

### 3. Configure the client

```bash
cd ../client
cp .env.example .env.local
yarn install
yarn dev                  # http://localhost:5173
```

Open **http://localhost:5173**. Create an account, click **List Cars** to become an owner, add a car, then log in with a second account (or log out) to book it.

> **Tip:** generate a strong `JWT_SECRET` with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

---

## 🔐 Environment Variables

### `server/.env`

| Variable | Required | Description |
| --- | :---: | --- |
| `PORT` | – | API port (default `7000`). |
| `MONGODB_URI` | ✅ | MongoDB connection string. The app uses the `car-rental` database. |
| `JWT_SECRET` | ✅ | Secret used to sign tokens. **Must be at least 32 characters**; the server refuses to start otherwise. |
| `IMAGEKIT_PRIVATE_KEY` | ✅ | ImageKit private key (server-side only). |
| `IMAGEKIT_URL_ENDPOINT` | ✅ | Your ImageKit URL endpoint, e.g. `https://ik.imagekit.io/your_id`. |
| `IMAGEKIT_PUBLIC_KEY` | – | ImageKit public key. |
| `CLIENT_URLS` | ✅ in production | Comma-separated list of exact frontend origins allowed by CORS. In development, it defaults to the local Vite ports. |

### `client/.env.local`

| Variable | Required | Description |
| --- | :---: | --- |
| `VITE_BASE_URL` | ✅ | Public URL of the API, with no trailing slash (e.g. `http://localhost:7000`). |
| `VITE_CURRENCY` | – | Currency symbol shown next to prices (e.g. `$`). |

> ⚠️ Variables starting with `VITE_` are embedded in the public browser bundle. Never put secrets in them.

---

## ☁️ Deployment

Autovia is deployed as **two Vercel projects** from the same repository.

**Frontend (`client`)**

1. Set the project **Root Directory** to `client`.
2. Build command: `yarn build`; output directory: `dist`.
3. Add `VITE_BASE_URL` (the deployed API URL) and `VITE_CURRENCY`.
4. `client/vercel.json` rewrites every path to `index.html` so deep links such as `/car-details/:id` work on refresh.

**Backend (`server`)**

1. Set the project **Root Directory** to `server`. `server/vercel.json` routes all requests to the Express app as a Node function.
2. Add `MONGODB_URI`, `JWT_SECRET`, `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_URL_ENDPOINT`, and `CLIENT_URLS` (your frontend origin, plus any preview origins that need API access).
3. In MongoDB Atlas, allow Vercel's outbound traffic under **Network Access**.

Redeploy after changing environment variables. The `VITE_` values are baked in at build time.

---

## 🛡 Security

- **Passwords** are hashed with bcrypt (cost factor 10); length is validated (8 characters minimum, 72 bytes maximum, which is bcrypt's limit).
- **JWTs** expire after 7 days. The server verifies the signature and reloads the user on each protected request, so a deleted user's token stops working.
- **CORS** uses an exact-origin allow-list. In production, the server refuses to boot without `CLIENT_URLS`.
- **Authorization checks**: owners can only modify their own cars and the bookings made on them; booking status changes are validated against the allowed set.
- **Uploads** are limited to one 4 MB file, kept in memory, and verified by magic bytes rather than by trusting the file extension. If saving a car fails after the image was uploaded, the orphaned image is removed from ImageKit.
- **Secrets** live in environment variables. `.env` files are git-ignored and only `.env.example` templates are committed.

---

## 🗺 Roadmap

Ideas for taking Autovia further:

- [ ] Online payments (Stripe or Razorpay) and a deposit step
- [ ] Ratings and reviews after a completed rental
- [ ] More filters: price range, category, seats, fuel type
- [ ] Multiple photos per car and an image gallery
- [ ] Email notifications for booking confirmation and cancellation
- [ ] Automated tests (API integration tests and component tests) and a CI pipeline
- [ ] Customer-side booking cancellation

---

<!--
  SCREENSHOTS: add images to docs/screenshots/ and uncomment this block.

## 📸 Screenshots

| Home | Browse Cars |
| :---: | :---: |
| ![Home](docs/screenshots/home.png) | ![Cars](docs/screenshots/cars.png) |

| Car Details | Owner Dashboard |
| :---: | :---: |
| ![Details](docs/screenshots/car-details.png) | ![Dashboard](docs/screenshots/dashboard.png) |
-->

## 👨‍💻 Author

**Ayush Verma**, Full-Stack Developer (React, Next.js, Node.js, TypeScript)

[![GitHub](https://img.shields.io/badge/GitHub-Ayush--verma25-181717?style=flat-square&logo=github)](https://github.com/Ayush-verma25)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Ayush_Verma-0A66C2?style=flat-square&logo=linkedin&logoColor=white)](https://linkedin.com/in/ayush-verma-2b8223329)

If you found this project useful, consider giving it a ⭐ on GitHub.

---

<div align="center">

Released under the [MIT License](LICENSE).

</div>
