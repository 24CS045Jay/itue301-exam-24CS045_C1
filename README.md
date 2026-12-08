# SwiftParcel — Courier Booking & Tracking System

**Course:** Advanced Web Development Frameworks (ITUE301) · CSPIT, CHARUSAT  
**Set:** SET A — Open-Book Practical Examination

---

## 1. Project Title
**SwiftParcel Courier Booking & Tracking System**

---

## 2. Project Description
- **What it does:** SwiftParcel is a full-stack web platform where customers can register, log in, book courier parcels from operational hubs, see live price estimates, track their booked parcels, and cancel bookings. Delivery agents have a protected panel and API access to update parcel statuses step-by-step and toggle hub availability.
- **Why we are creating it:** Previously, SwiftParcel booked parcels over the phone and tracked them in spreadsheets, causing lost updates and slow hub lookups. This application replaces the spreadsheet with MongoDB, secures actions with JWT authentication, speeds up hub reads with `node-cache`, and sends booking notifications asynchronously using Node.js `EventEmitter`.

---

## 3. Technologies Used
1. **React (with Vite):** Builds the user interface out of small reusable pieces called components and bundles them fast.
2. **React Router (`react-router-dom`):** Handles page navigation (`/`, `/book`, `/my-parcels`, `/agent`) on the client side without refreshing the browser.
3. **Node.js & Express:** Runs our JavaScript backend server and defines REST API endpoints.
4. **MongoDB & Mongoose:** Stores `Customer`, `Hub`, and `Parcel` data in a cloud database and validates every field using schemas.
5. **JWT (`jsonwebtoken`) & `bcryptjs`:** Encrypts user passwords safely before storing them and issues login tokens to verify user identity.
6. **`node-cache`:** Saves the hub list in server memory for 60 seconds so repeated requests do not have to wait for MongoDB.
7. **Node.js `EventEmitter`:** Runs background tasks (like sending a 2-second SMS notification) without making the user wait for the API response.

---

## 4. Project Folder Structure

```text
itue301-exam-24CS045_C1/
├── .env.example                    # Example environment variables template
├── README.md                       # Complete exam documentation & revision guide
├── backend/
│   ├── .env                        # Secret MongoDB URI, JWT secret, and Port
│   ├── package.json                # Backend dependencies and scripts
│   ├── server.js                   # Main Express server file (starts app & middleware)
│   ├── seed.js                     # Script to insert sample hubs and an agent user
│   ├── config/
│   │   ├── db.js                   # Connects Express to MongoDB
│   │   └── cache.js                # Creates shared 60-second node-cache object
│   ├── models/
│   │   ├── Customer.js             # Customer schema (name, email, password, phone, role)
│   │   ├── Hub.js                  # Hub schema (name, city, pincode, isOperational)
│   │   └── Parcel.js               # Parcel schema (trackingId, weightKg, charge, status)
│   ├── middleware/
│   │   ├── requestLogger.js        # Logs method, URL, status code, and time in ms
│   │   ├── authGuard.js            # Checks Bearer JWT token and sets req.user
│   │   ├── authorize.js            # Checks if req.user.role is allowed (403 if not)
│   │   ├── validateParcel.js       # Validates parcel POST input before database call
│   │   └── errorHandler.js         # 404 handler and clean JSON error mapper
│   ├── events/
│   │   └── parcelEvents.js         # Custom EventEmitter class + single shared instance
│   ├── listeners/
│   │   └── notificationListener.js # Listens for 'parcel-booked' and simulates 2s SMS
│   └── routes/
│       ├── authRoutes.js           # /api/v1/auth/register and /api/v1/auth/login
│       ├── hubRoutes.js            # /api/v1/hubs (GET cached, PATCH agent toggle)
│       └── parcelRoutes.js         # /api/v1/parcels (book, my, cancel, status)
└── frontend/
    ├── .env                        # Frontend VITE_API_URL setting
    ├── package.json                # Frontend dependencies and Vite scripts
    ├── index.html                  # Main HTML entry file
    └── src/
        ├── main.jsx                # Mounts React App into index.html
        ├── App.jsx                 # Sets up AuthProvider, NavBar, Routes & React.lazy
        ├── index.css               # Neo-Brutalism / Neomorphism UI styles
        ├── context/
        │   └── AuthContext.jsx     # Stores global customer, token, role, login(), logout()
        ├── components/
        │   ├── NavBar.jsx          # Top navigation bar using <Link>
        │   ├── ProtectedRoute.jsx  # Blocks unauthenticated or wrong-role users
        │   └── ParcelCard.jsx      # Reusable card showing parcel details & Cancel button
        └── pages/
            ├── LoginPage.jsx       # Login & customer registration form (/)
            ├── BookParcelPage.jsx  # Parcel booking form with live charge estimate (/book)
            ├── MyParcelsPage.jsx   # Customer parcels list, filter & cancel (/my-parcels)
            └── AgentPanel.jsx      # Lazy-loaded agent operations page (/agent)
```

---

## 5. Installation Steps

1. **Install backend packages** (run inside `backend/`):
   ```bash
   cd backend
   npm install
   ```
2. **Configure environment variables:**
   - Copy `.env.example` values into `backend/.env` (`MONGO_URI`, `JWT_SECRET`, `PORT=5000`).
   - Confirm `frontend/.env` has `VITE_API_URL=http://localhost:5000/api/v1`.
3. **Seed sample hubs and agent user** (run inside `backend/`):
   ```bash
   node seed.js
   ```
   This inserts 4 hubs (1 non-operational) and an agent account (`agent@swiftparcel.com` / `agent123`).
4. **Install frontend packages** (run inside `frontend/`):
   ```bash
   cd ../frontend
   npm install
   ```

---

## 6. How to Run the Project

1. **Terminal 1 — Start the Backend Server:**
   ```bash
   cd backend
   npm start
   ```
   Expected terminal output:
   ```text
   SwiftParcel backend running on http://localhost:5000
   MongoDB connected successfully
   ```
2. **Terminal 2 — Start the Frontend Dev Server:**
   ```bash
   cd frontend
   npm run dev
   ```
3. Open the browser URL shown by Vite (usually `http://localhost:5173`).

---

## 7. Application Flow
1. A new customer opens `/` (`LoginPage`), clicks **New customer? Create account**, registers, and logs in.
2. The backend checks the password with `bcrypt`, creates a JWT token containing `{ id, role }`, and sends it back.
3. React stores `{ customer, token, role }` inside `AuthContext` and redirects to `/my-parcels`.
4. The customer clicks **Book Parcel** (`/book`), selects an operational origin hub, enters destination city, weight, and service type (`standard` or `express`).
5. As the customer types, React calculates the live **Estimated charge** immediately during render.
6. Submitting the form sends `POST /api/v1/parcels` with `Authorization: Bearer <token>`. The backend computes the final charge, generates a `trackingId`, saves the parcel to MongoDB, fires the `parcel-booked` event in the background, and returns `201`.
7. On `/my-parcels`, React fetches `GET /api/v1/parcels/my`, lets the user filter parcels locally by status, and lets the user cancel any `booked` parcel via `PATCH /api/v1/parcels/:id/cancel`.
8. If an agent logs in (`agent@swiftparcel.com`), React lazy-loads the separate `AgentPanel` JavaScript chunk only when `/agent` is opened.

---

## 8. Code Flow
1. **Backend startup (`backend/server.js`):**
   - Loads `.env` -> registers `notificationListener.js` -> registers `requestLogger` -> registers `cors()` and `express.json()` -> mounts `/api/v1/auth`, `/api/v1/hubs`, `/api/v1/parcels` -> mounts `notFoundHandler` (404) and `errorHandler` last -> connects to MongoDB and starts listening on port `5000`.
2. **Request pipeline:**
   - Every request first enters `requestLogger.js` (which waits for `res.on('finish')` to print status and time).
   - Protected routes pass through `authGuard.js` (verifies JWT) and `authorize(...roles)` (verifies role).
   - `POST /api/v1/parcels` also passes through `validateParcel.js` before touching MongoDB.
3. **Frontend startup (`frontend/src/main.jsx` -> `App.jsx`):**
   - `AuthProvider` wraps `BrowserRouter`.
   - `ProtectedRoute` checks `token` and `role` before showing `/book`, `/my-parcels`, or `/agent`.
   - `ParcelCard` receives props from `MyParcelsPage` and calls `onCancel(trackingId)` when Cancel is clicked.

---

## 9. Important Functions
- **`requestLogger(req, res, next)` (`backend/middleware/requestLogger.js`):** Records start time and logs `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]` when the response finishes.
- **`authGuard(req, res, next)` (`backend/middleware/authGuard.js`):** Reads the `Bearer` token, verifies it with `jwt.verify`, and attaches `req.user = { id, role }`.
- **`authorize(...allowedRoles)` (`backend/middleware/authorize.js`):** Returns `403` if `req.user.role` is not in `allowedRoles`.
- **`calculateCharge(weightKg, serviceType)` (`backend/routes/parcelRoutes.js`):** Computes `Math.round((50 + 20 * weightKg) * (serviceType === 'express' ? 1.5 : 1))` on the server.
- **`errorHandler(err, req, res, next)` (`backend/middleware/errorHandler.js`):** Converts Mongoose `ValidationError` (400), duplicate key `11000` (409), and `CastError` (400) into clean JSON without stack traces.
- **`login()` & `logout()` (`frontend/src/context/AuthContext.jsx`):** Saves or clears user details, JWT token, and role in state and `localStorage`.

---

## 10. API Endpoints & Richardson Maturity Model

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register customer (bcrypt hash, role always `customer`) |
| `POST` | `/api/v1/auth/login` | Public | Verify password and return JWT (`1h` expiry) |
| `GET` | `/api/v1/hubs` | Public | List hubs (`X-Cache: MISS` or `HIT`, 60s TTL) |
| `PATCH` | `/api/v1/hubs/:id` | Agent | Toggle hub `isOperational` and delete cache key |
| `POST` | `/api/v1/parcels` | Customer | Validate hub, compute charge, save parcel, emit event |
| `GET` | `/api/v1/parcels/my` | Customer | List logged-in customer's parcels sorted newest first |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Owner | Cancel own `booked` parcel (`403` if not owner) |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent | Advance status (`booked → in-transit → out-for-delivery → delivered`) |

### Richardson Maturity Model Level
Our API reaches **Level 2** of the Richardson Maturity Model because it organizes distinct resources under clear URIs (`/auth`, `/hubs`, `/parcels`) and uses proper HTTP methods (`GET`, `POST`, `PATCH`) together with meaningful HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because responses do not include HATEOAS hypermedia links for next actions.

---

## 11. Database Flow
- **Insert:** `Customer.create(...)` adds new customers with hashed passwords; `Parcel.create(...)` saves new bookings with `customerId` and `originHubId` references.
- **Retrieve:** `Hub.find()` fetches hubs on cache miss; `Parcel.find({ customerId: req.user.id }).sort({ createdAt: -1 }).populate('originHubId', 'name city')` retrieves customer parcels using the `{ customerId: 1, createdAt: -1 }` compound index.
- **Update:** `hub.save()` toggles `isOperational`; `parcel.save()` updates status to `cancelled` or advances along `FLOW`.

---

## 12. Performance Measurements & Scaling Analysis

### Lazy Loading Bundle Size Comparison (`npm run build`)
Measured from `vite build` on this project:

| Build Mode | Main JS Bundle (`index-*.js`) | Separate `AgentPanel` Chunk | Notes |
| :--- | :--- | :--- | :--- |
| **Before `React.lazy`** (eager import) | `271.21 kB` (`85.40 kB` gzip) | None (bundled inside main JS) | All routes downloaded upfront |
| **After `React.lazy` + `Suspense`** | `274.61 kB` (`86.56 kB` gzip) | `AgentPanel-CKiWMapB.js` (`0.82 kB`, `0.43 kB` gzip) | `AgentPanel` chunk downloads only when `/agent` is opened |

### Cache Response-Time Table (`GET /api/v1/hubs`)
Measured across 3 cache `MISS` requests (hitting MongoDB Atlas) and 3 cache `HIT` requests (served from `node-cache` RAM):

| Trial | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| :--- | :--- | :--- |
| Trial 1 | `54.83 ms` | `3.03 ms` |
| Trial 2 | `79.85 ms` | `5.72 ms` |
| Trial 3 | `61.99 ms` | `1.47 ms` |
| **Average** | **`65.56 ms`** | **`3.41 ms`** |

**Interpretation:** Cache `HIT` responses are roughly 19x faster (`3.41 ms` vs `65.56 ms`) because `node-cache` serves the hub list directly from server RAM instead of making a network round-trip to MongoDB Atlas.

### Scaling Analysis (3 Backend Instances Behind a Load Balancer)
When running 3 backend instances behind a load balancer, each instance has its own separate RAM, so `node-cache` causes stale/inconsistent reads across instances (an agent updating a hub on Instance 1 only clears Instance 1's cache while Instances 2 and 3 keep serving outdated hub data for up to 60 seconds). Similarly, an in-process `EventEmitter` only runs listeners inside the single instance that emitted the event and loses uncompleted notifications if that instance crashes. To maintain true stateless service design where every instance behaves identically, replace `node-cache` with a shared centralized cache like **Redis** and replace `EventEmitter` with a distributed message queue/broker like **Redis Pub/Sub, BullMQ, or RabbitMQ**.

---

## 13. Expected Output & Practical Demonstration

### Expected Output
- **Frontend:** A high-contrast Neo-Brutalist interface with bold borders, coloured status pills (`booked` blue, `in-transit` orange, `out-for-delivery` purple, `delivered` green, `cancelled` grey), an `EXPRESS` badge for express parcels, and a live `Estimated charge: ₹___` box while typing weight or changing service type.
- **Backend Terminal:** Prints `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]` for every request, and on `POST /api/v1/parcels` logs `[POST] [/api/v1/parcels] [201]` immediately while `[NOTIFY] done` prints ~2 seconds later.
- **Database:** MongoDB Atlas stores `customers`, `hubs`, and `parcels` documents.

### Step-by-Step Practical Demonstration Order
1. Show `node seed.js` output and MongoDB Compass/Atlas collections (`customers`, `hubs`, `parcels`).
2. Open the React app (`/`), register a customer, log in, and visit `/book` to demonstrate live charge calculation (`2 kg express = ₹135`) and parcel booking.
3. Visit `/my-parcels` to show `ParcelCard` badges, status dropdown filtering, and cancelling a `booked` parcel.
4. Show `POST /api/v1/parcels` in Postman (`201`) and terminal logs proving `[NOTIFY] done` finishes after the `201` response.
5. Show a `400` or `409` JSON error in Postman (e.g., weight `50 kg` or duplicate email).
6. Show `GET /api/v1/hubs` headers in Postman (`X-Cache: MISS` then `X-Cache: HIT`).
7. Show `npm run build` output (`AgentPanel-*.js` chunk) and Chrome DevTools Network tab (Slow 3G) loading `AgentPanel` only when visiting `/agent` as `agent@swiftparcel.com`.
