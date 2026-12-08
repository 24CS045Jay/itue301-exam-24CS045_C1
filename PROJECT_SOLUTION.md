# SwiftParcel Courier Booking & Tracking System — Complete Project Solution Blueprint

**Course / Exam:** ITUE301 · Open-Book Practical Examination · CSPIT, CHARUSAT (SET A)  
**Target Repository Name:** `itue301-exam-[roll-number]-[batch]`

---

## 1. Target Repository & Folder Architecture

```text
itue301-exam-[roll-number]-[batch]/
├── .env.example                    # Template environment variables (MONGO_URI, JWT_SECRET, PORT, VITE_API_URL)
├── README.md                       # Setup steps, Richardson level, bundle-size table, cache table, scaling analysis
├── PROJECT_SOLUTION.md             # This architectural & implementation blueprint
├── backend/
│   ├── package.json
│   ├── .env                        # Local backend secrets (ignored by git)
│   ├── server.js                   # Express app bootstrap, middleware pipeline, DB connect, listener registration
│   ├── config/
│   │   ├── db.js                   # Mongoose connection using MONGO_URI
│   │   └── cache.js                # Shared node-cache instance (stdTTL: 60)
│   ├── models/
│   │   ├── Customer.js             # Customer schema & model
│   │   ├── Hub.js                  # Hub schema & model
│   │   └── Parcel.js               # Parcel schema, compound index & model
│   ├── middleware/
│   │   ├── requestLogger.js        # Global [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms] logger via res.on('finish')
│   │   ├── authGuard.js            # Bearer JWT verifier attaching req.user = { id, role }
│   │   ├── authorize.js            # Role-based access guard authorize(...roles)
│   │   ├── validateParcel.js       # Pre-DB validation for POST /api/v1/parcels
│   │   └── errorHandler.js         # 404 handler + global error mapper (ValidationError, 11000, CastError)
│   ├── events/
│   │   └── parcelEvents.js         # Custom EventEmitter subclass + singleton export
│   ├── listeners/
│   │   └── notificationListener.js # Async 2s simulated SMS notification listener for 'parcel-booked'
│   ├── routes/
│   │   ├── authRoutes.js           # /api/v1/auth/*
│   │   ├── hubRoutes.js            # /api/v1/hubs/*
│   │   └── parcelRoutes.js         # /api/v1/parcels/*
│   ├── utils/
│   │   └── chargeCalculator.js     # Deterministic server-side charge & trackingId utilities
│   └── seed.js                     # Seed >= 3 hubs (1 with isOperational: false) + sample agent account
└── frontend/                       # Vite + React frontend (can reuse/move existing practical/ scaffold)
    ├── package.json
    ├── .env                        # VITE_API_URL=http://localhost:5000/api/v1
    ├── index.html
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx                 # BrowserRouter, AuthProvider, Routes, React.lazy + Suspense
        ├── index.css
        ├── context/
        │   └── AuthContext.jsx     # { customer, token, role } + login() + logout()
        ├── components/
        │   ├── NavBar.jsx          # Navigation bar using React Router <Link>
        │   ├── ProtectedRoute.jsx  # Auth & role guard redirecting unauthenticated/unauthorized users
        │   └── ParcelCard.jsx      # Pure presentational parcel card with status pill, EXPRESS tag & Cancel button
        └── pages/
            ├── LoginPage.jsx       # Login / Registration view (/)
            ├── BookParcelPage.jsx  # Controlled booking form + derived live charge estimate (/book)
            ├── MyParcelsPage.jsx   # Customer parcel list, status filter, cancel action (/my-parcels)
            └── AgentPanel.jsx      # Lazy-loaded agent dashboard (/agent)
```

---

## 2. Database Design & Business Rules (Task 4)

### 2.1 MongoDB Connection
- Connect via Mongoose in `backend/config/db.js` using `process.env.MONGO_URI`.

### 2.2 Mongoose Schemas (all with `{ timestamps: true }`)

| Collection / Model | Field | Rules & Constraints |
| :--- | :--- | :--- |
| **Customer** | `name` | `String`, `required: true`, `trim: true` |
| | `email` | `String`, `required: true`, `unique: true`, `lowercase: true`, `trim: true` |
| | `password` | `String`, `required: true`, `select: false` (never returned in API responses) |
| | `phone` | `String` |
| | `role` | `String`, `enum: ['customer', 'agent', 'admin']`, `default: 'customer'` |
| **Hub** | `name` | `String`, `required: true`, `trim: true` |
| | `city` | `String`, `required: true`, `trim: true` |
| | `pincode` | `String`, `required: true`, `match: [/^\d{6}$/, 'Pincode must be 6 digits']` |
| | `isOperational` | `Boolean`, `default: true` |
| **Parcel** | `trackingId` | `String`, `required: true`, `unique: true` |
| | `customerId` | `ObjectId`, `ref: 'Customer'`, `required: true` |
| | `originHubId` | `ObjectId`, `ref: 'Hub'`, `required: true` |
| | `destinationCity` | `String`, `required: true`, `trim: true` |
| | `weightKg` | `Number`, `required: true`, `min: 0.1`, `max: 30` |
| | `serviceType` | `String`, `enum: ['standard', 'express']`, `default: 'standard'` |
| | `charge` | `Number`, `min: 0` |
| | `status` | `String`, `enum: ['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled']`, `default: 'booked'` |

**Compound Index on `Parcel`:**
```js
parcelSchema.index({ customerId: 1, createdAt: -1 });
```

### 2.3 Business Rules
1. **Charge Formula (Server & Frontend Live Preview):**
   $$\text{charge} = \text{round}\big((50 + 20 \times \text{weightKg}) \times (\text{serviceType} === \text{'express'} \;?\; 1.5 : 1)\big)$$
   - Example: `2 kg`, `express` $\rightarrow (50 + 40) \times 1.5 = \text{₹}135$.
   - The backend must always compute `charge` on the server and ignore any `charge` sent in the request body.
2. **Tracking ID Generation:**
   - Format: `SP${Date.now()}${Math.floor(100 + Math.random() * 900)}` (unique string).
3. **Origin Hub Validation (`POST /api/v1/parcels`):**
   - Query `Hub.findById(originHubId)`. If not found or `isOperational === false`, return `400`.
4. **Cancel Rule (`PATCH /api/v1/parcels/:id/cancel`):**
   - Only the parcel owner (`parcel.customerId.toString() === req.user.id`) may cancel (`403` otherwise).
   - Allowed **only** when `parcel.status === 'booked'` (`400` otherwise).
5. **Status Transition Rule (`PATCH /api/v1/parcels/:id/status`):**
   - Strict forward sequence:
     ```js
     const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];
     ```
   - Transition is valid **only** when `FLOW.indexOf(nextStatus) === FLOW.indexOf(parcel.status) + 1`; backward, skipped, or invalid moves return `400`.
6. **Customer Parcels Query (`GET /api/v1/parcels/my`):**
   - Filter by `{ customerId: req.user.id }`, `.sort({ createdAt: -1 })`, and `.populate('originHubId', 'name city')`.
7. **Database Error Mapping:**
   - `ValidationError` $\rightarrow$ `400` with `{ success: false, message, errors: [...] }`
   - Duplicate key (`err.code === 11000`) $\rightarrow$ `409` with `{ success: false, message: 'Duplicate field value...' }`
   - `CastError` $\rightarrow$ `400` with `{ success: false, message: 'Invalid ID format' }`
8. **Seeding (`seed.js`):**
   - Seed at least 3 `Hub` documents (at least one with `isOperational: false`) and an `agent` account (`role: 'agent'`, bcrypt-hashed password) so `/agent` flows can be tested immediately.

---

## 3. Express REST API & Middleware Pipeline (Task 3)

### 3.1 Middleware Execution Order (`server.js`)
```text
app.use(requestLogger)
  → app.use(cors())
  → app.use(express.json())
  → app.use('/api/v1/auth', authRoutes)
  → app.use('/api/v1/hubs', hubRoutes)
  → app.use('/api/v1/parcels', parcelRoutes)
  → 404 Not Found Handler ({ success: false, message: 'Route not found' })
  → Global Error Handler ({ success: false, message })  // never exposes stack trace
```

### 3.2 Custom Middleware Modules (`/backend/middleware/`)
1. **`requestLogger.js`**: Records `Date.now()` on entry; hooks `res.on('finish', ...)` to log `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]`.
2. **`authGuard.js`**: Extracts `Authorization: Bearer <token>`, verifies JWT with `JWT_SECRET`, sets `req.user = { id: decoded.id, role: decoded.role }`. Missing, invalid, or expired token returns `401`.
3. **`authorize.js`**: Factory `authorize(...roles)` returning middleware that checks `roles.includes(req.user.role)`; returns `403` if disallowed.
4. **`validateParcel.js`**: Validates `POST /api/v1/parcels` body before DB calls (`destinationCity` non-empty string, `weightKg` numeric and within `0.1`–`30`, `serviceType` in `['standard', 'express']`, `originHubId` present); returns `400` on invalid input.

### 3.3 REST Endpoints (`/api/v1/`)

| Method | Endpoint | Middleware / Access | Purpose & Status Codes |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register customer (bcrypt hash, **always** force `role: 'customer'`, ignore client `role`); `201`, `400`, `409` |
| `POST` | `/api/v1/auth/login` | Public | Verify email & password with bcrypt, issue JWT `{ id, role }` (`expiresIn: '1h'`), exclude password hash; `200`, `400`, `401` |
| `GET` | `/api/v1/hubs` | Public | List hubs (cached 60s with `node-cache`, sets `X-Cache: MISS \| HIT`); `200` |
| `PATCH` | `/api/v1/hubs/:id` | `authGuard`, `authorize('agent')` | Toggle `isOperational` & invalidate `'hubs:all'` cache key; `200`, `400`, `401`, `403`, `404` |
| `POST` | `/api/v1/parcels` | `authGuard`, `authorize('customer')`, `validateParcel` | Validate operational hub, compute charge, generate `trackingId`, save parcel, emit `parcel-booked`, return `201` immediately |
| `GET` | `/api/v1/parcels/my` | `authGuard`, `authorize('customer')` | Return logged-in customer's parcels sorted newest-first with populated `originHubId` (`name`, `city`); `200` |
| `PATCH` | `/api/v1/parcels/:id/cancel` | `authGuard` (Owner only) | Verify ownership (`403` if not owner) and `status === 'booked'` (`400` otherwise), update to `'cancelled'`; `200`, `404` |
| `PATCH` | `/api/v1/parcels/:id/status` | `authGuard`, `authorize('agent')` | Advance parcel status along `FLOW` (`booked → in-transit → out-for-delivery → delivered`); `200`, `400`, `401`, `403`, `404` |

### 3.4 Richardson Maturity Model Level (for `README.md`)
- **Level 2 (HTTP Verbs & Status Codes over Resource URIs):** The API models distinct resources (`/hubs`, `/parcels`, `/auth`) and uses appropriate HTTP methods (`GET`, `POST`, `PATCH`) along with semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`), without implementing Level 3 HATEOAS hypermedia controls.

---

## 4. Caching, Event-Driven Processing & Scaling Analysis (Task 5)

### 4.1 In-Memory Caching (`node-cache`)
- Configure `NodeCache({ stdTTL: 60 })` in `backend/config/cache.js`.
- Single cache key: `'hubs:all'`.
- **`GET /api/v1/hubs`**:
  - Cache hit $\rightarrow$ `res.set('X-Cache', 'HIT')`, return cached hubs immediately.
  - Cache miss $\rightarrow$ query `Hub.find()`, store in cache (`cache.set('hubs:all', hubs)`), `res.set('X-Cache', 'MISS')`, return hubs.
- **`PATCH /api/v1/hubs/:id`**:
  - Update hub in MongoDB, then call `cache.del('hubs:all')` so the next `GET /api/v1/hubs` is a `MISS` with fresh data.

### 4.2 Event-Driven Background Notifications
- **`backend/events/parcelEvents.js`**:
  - Defines `class ParcelEmitter extends EventEmitter {}` and exports a single shared instance `new ParcelEmitter()`.
- **`backend/listeners/notificationListener.js`**:
  - Required once at startup in `server.js` (`require('./listeners/notificationListener')`).
  - Subscribes to `parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, email }) => { ... })`.
  - Wraps body in `try/catch` so listener errors are logged and never crash the Node process.
  - Logs `[NOTIFY] start` with ISO timestamp, awaits a 2-second simulated SMS delay (`new Promise(r => setTimeout(r, 2000))`), and logs `[NOTIFY] done` with ISO timestamp.
- **`POST /api/v1/parcels` flow**:
  - Saves parcel $\rightarrow$ emits `parcelEvents.emit('parcel-booked', { trackingId, destinationCity, email })` $\rightarrow$ immediately sends `201` response.
  - Console proves `requestLogger` logs `POST /api/v1/parcels 201 ...ms` **before** `[NOTIFY] done`.

### 4.3 Scaling Analysis (3 Instances Behind Load Balancer — for `README.md`)
When running 3 backend instances behind a load balancer, each process maintains its own isolated RAM, so `node-cache` leads to inconsistent/stale reads across instances (an invalidation on instance A leaves instances B and C serving stale hubs for up to 60s), and an in-process `EventEmitter` only executes listeners inside the originating instance and loses pending notifications if that process restarts. To preserve stateless service design where any instance can serve any request identically, replace `node-cache` with a shared external cache such as **Redis** and replace `EventEmitter` with a durable distributed message queue/broker such as **Redis Pub/Sub / BullMQ / RabbitMQ**.

---

## 5. React Frontend Architecture & API Integration (Tasks 1 & 2)

### 5.1 Environment & State
- `.env`: `VITE_API_URL=http://localhost:5000/api/v1`
- **`AuthContext.jsx`**:
  - Holds `{ customer, token, role }` (persisted in `localStorage` so refresh keeps state cleanly, or initialized from `localStorage`).
  - Exposes `login(customerData, jwtToken)` and `logout()`.

### 5.2 Routing & Lazy Loading (`App.jsx`)
| Route | Component | Protection / Loading |
| :--- | :--- | :--- |
| `/` | `LoginPage` | Public (login + customer register toggle) |
| `/book` | `BookParcelPage` | Wrapped in `<ProtectedRoute>` (requires `token`) |
| `/my-parcels` | `MyParcelsPage` | Wrapped in `<ProtectedRoute>` (requires `token`) |
| `/agent` | `AgentPanel` | Lazy-loaded with `React.lazy(() => import('./pages/AgentPanel'))` + `<Suspense fallback={<div>Loading agent tools…</div>}>`; `<ProtectedRoute requiredRole="agent">` redirects non-agents to `/my-parcels` |

### 5.3 Component Responsibilities
- **`NavBar.jsx`**: Uses React Router `<Link>` (no `<a>` full-page reloads) for `/`, `/book`, `/my-parcels`, `/agent` (shown for agent), and a Logout button.
- **`ProtectedRoute.jsx`**:
  - If `!token` $\rightarrow$ `<Navigate to="/" replace />`.
  - If `requiredRole` is set and `role !== requiredRole` $\rightarrow$ `<Navigate to="/my-parcels" replace />`.
- **`ParcelCard.jsx`** (purely presentational — zero API calls):
  - Props: `trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel`.
  - Displays all 6 data values.
  - Status pill badge rendered via a colour-map object (`booked` -> blue, `in-transit` -> orange, `out-for-delivery` -> purple, `delivered` -> green, `cancelled` -> grey).
  - `"EXPRESS"` tag rendered only when `serviceType === 'express'`.
  - `"Cancel"` button rendered only when `status === 'booked'`, invoking `onCancel(trackingId)` on click.
- **`BookParcelPage.jsx`**:
  - Fetches hubs from `GET /api/v1/hubs` to populate origin hub dropdown.
  - Controlled `useState` inputs: `originHubId`, `destinationCity`, `weightKg`, `serviceType`.
  - Derived render-time charge (no separate `useState`):
    ```js
    const estimatedCharge = Math.round((50 + 20 * (Number(weightKg) || 0)) * (serviceType === 'express' ? 1.5 : 1));
    ```
  - Displays live `"Estimated charge: ₹{estimatedCharge}"`.
  - Submits `POST /api/v1/parcels` with `Authorization: Bearer <token>` and displays the returned `trackingId`.
- **`MyParcelsPage.jsx`**:
  - States: `parcels`, `loading`, `error`, `statusFilter` (`All | booked | in-transit | out-for-delivery | delivered | cancelled`).
  - `useEffect` fetches `GET /api/v1/parcels/my` with `Authorization: Bearer <token>`, resetting `loading` to `false` inside `finally`.
  - On `401`, calls `logout()` and redirects to `/`.
  - On failure, renders `"Unable to load your parcels. Please try again."`.
  - Client-side filter derived during render: `parcels.filter(p => statusFilter === 'All' || p.status === statusFilter)`.
  - `handleCancel(trackingId)` resolves the parcel's `_id`, sends `PATCH /api/v1/parcels/:id/cancel`, and updates that parcel in `parcels` state from the response without re-fetching.
- **`AgentPanel.jsx`**:
  - Heading + placeholder/UI for parcel status updates (kept in its own lazy chunk).

---

## 6. Execution Phases & Exam Evidence Checklist

### Development Sequence
1. **Phase 1 — Backend Core (Tasks 3 & 4):** Initialize `/backend`, configure MongoDB + Mongoose models (`Customer`, `Hub`, `Parcel`), seed hubs + agent user, implement middleware pipeline and all 8 `/api/v1/` endpoints.
2. **Phase 2 — Caching & Events (Task 5):** Add `node-cache` (`X-Cache` header + invalidation), `ParcelEmitter`, and `notificationListener`.
3. **Phase 3 — Frontend (Tasks 1 & 2):** Setup `/frontend` (Vite + React Router + `AuthContext`), build `NavBar`, `ProtectedRoute`, `ParcelCard`, `LoginPage`, `BookParcelPage`, `MyParcelsPage`, and lazy-loaded `AgentPanel`.
4. **Phase 4 — Verification & Evidence:** Measure eager vs. lazy `npm run build` bundle sizes, measure 3 `MISS` + 3 `HIT` Postman times, capture required logs and screenshots, finalize `README.md` and `[RollNo]_SetA_Report.pdf`.

### Required `README.md` Sections & Tables
- Run instructions (`/backend`, `/frontend`, seed script, `.env.example`)
- Richardson Maturity Model level + 2-line justification
- Vite `npm run build` main JS bundle size comparison table (Before vs. After `React.lazy`)
- Postman `GET /api/v1/hubs` cache timing table (3 `MISS`, 3 `HIT`, averages + 1-sentence interpretation)
- 3–5 line multi-instance scaling analysis (`node-cache` + `EventEmitter` vs. stateless design)

### Required Screenshots for `[RollNo]_SetA_Report.pdf`
1. `MyParcelsPage` showing `ParcelCard`s with coloured status badges and the status filter dropdown.
2. Postman showing `POST /api/v1/parcels` returning `201` with `trackingId` and server-calculated `charge`.
3. Postman showing a `400` or `409` error response mapped from Mongoose validation/duplicate error.
4. Terminal `npm run build` output showing the separate `AgentPanel` chunk **and** Chrome DevTools Network tab (Slow 3G) showing the chunk loads only upon visiting `/agent`.
5. Postman response headers showing `X-Cache: MISS` followed by `X-Cache: HIT`.
6. Backend console log showing `requestLogger` for `POST /api/v1/parcels` appearing **before** `[NOTIFY] done`.
7. MongoDB Compass / Atlas showing a saved `Parcel` document.
