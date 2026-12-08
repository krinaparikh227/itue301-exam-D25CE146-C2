# MediSlot — Clinic Appointment Booking System

ITUE301: Advanced Web Development Frameworks (Set B)

## Frontend Run Instructions

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure environment variables (`frontend/.env`):
   ```env
   VITE_API_URL=http://localhost:5000/api/v1
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Build for production:
   ```bash
   npm run build
   ```

## Backend Run Instructions

1. Navigate to `backend/` and install dependencies:
   ```bash
   cd backend
   npm install
   ```
2. Copy `backend/.env.example` to `backend/.env` and set `PORT`, `MONGO_URI`, `JWT_SECRET`, and `CORS_ORIGIN`.
3. Start the server (must start with `node server.js` or `npm start`):
   ```bash
   npm start
   ```

## Richardson Maturity Model

**Level 2 (Resources + HTTP Verbs & Status Codes):**
The MediSlot API structures routes around resource URIs (`/api/v1/auth`, `/api/v1/doctors`, `/api/v1/appointments`) and uses semantic HTTP verbs (`GET`, `POST`, `PATCH`) with proper status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It stops at Level 2 because responses return clean JSON payloads without HATEOAS hypermedia controls.

---

## Task 5: Caching, Event-Driven Background Work & Scaling Analysis

### 1. In-Memory Caching (`node-cache`)
- **Configuration (`backend/config/cache.js`):** Shared `NodeCache` instance configured with `stdTTL: 60` (60-second TTL) and single key `doctors:all`.
- **Cache Behavior (`GET /api/v1/doctors`):** Returns cached doctors immediately with header `X-Cache: HIT` when `doctors:all` exists; otherwise queries MongoDB Atlas, caches the array for 60 seconds, and responds with `X-Cache: MISS`.
- **Cache Invalidation (`PATCH /api/v1/doctors/:id`):** Deletes `doctors:all` via `cache.del('doctors:all')` only after the MongoDB update succeeds, so the next `GET /api/v1/doctors` returns `X-Cache: MISS` with updated availability.

### 2. Measured Cache Response Times (`GET /api/v1/doctors`)
Measured locally on Windows 11 (`Node.js v24.11.1`, `localhost:5000`) against MongoDB Atlas (`ap-south` cluster):

| Request | Cache Status | Response Time |
|---|---|---|
| 1 | MISS | 80.18 ms |
| 2 | HIT | 1.80 ms |
| 3 | HIT | 1.58 ms |
| 4 | MISS | 47.33 ms |
| 5 | HIT | 3.41 ms |
| 6 | MISS | 22.88 ms |

- **Average MISS response time:** `(80.18 + 47.33 + 22.88) / 3 = 50.13 ms`
- **Average HIT response time:** `(1.80 + 1.58 + 3.41) / 3 = 2.26 ms`
- **Interpretation:** Serving `doctors:all` directly from Node.js memory (`2.26 ms` average) eliminated the MongoDB Atlas network round-trip and query latency (`50.13 ms` average), making cached reads roughly 22× faster.

### 3. Event-Driven Asynchronous Reminder (`EventEmitter`)
- **Shared Emitter (`backend/events/appointmentEvents.js`):** Exports a single `AppointmentEvents` instance extending Node.js `EventEmitter`.
- **Listener (`backend/listeners/reminderListener.js`):** Registered once in `backend/server.js` via `require('./listeners/reminderListener')`, listens for `appointment-booked` (`appointmentNo`, `doctorName`, `date`, `timeSlot`), logs `[REMINDER] start`, simulates a 2-second SMS delay via `setTimeout`, logs `[REMINDER] done`, and wraps all work in `try/catch` so errors never crash Express.
- **Non-Blocking Booking (`POST /api/v1/appointments`):** Emits `appointment-booked` after saving the appointment and returns HTTP `201` immediately (`110.67 ms` client response) without waiting for the 2-second reminder.
- **Actual Console Evidence ([appointment-background-reminder.txt](file:///c:/Users/krina/OneDrive/Desktop/AWF%20PRACTICAL/evidence/task5/appointment-background-reminder.txt)):**
  ```text
  [REMINDER] start | 15:01:33
  [POST] /api/v1/appointments 201 107ms
  [REMINDER] done | 15:01:35 | Your MediSlot appointment MS17967222934612300 is booked with Dr. Aarav Shah on 28/12/2026 at 10:30.
  ```
  *(To capture screenshots manually: run `npm --prefix backend start`, inspect `X-Cache` headers in Postman for `GET /api/v1/doctors`, and screenshot the terminal console log after booking to `evidence/task5/appointment-background-reminder.png`.)*

### 4. Three-Instance Scaling Analysis (Stateless Service Design)
When MediSlot runs across 3 load-balanced instances, each instance holds an isolated `node-cache`, causing stale reads and missed invalidations across nodes—replace it with a shared distributed cache like **Redis**. An in-process `EventEmitter` only fires inside the node that handled the booking (and loses pending timers on restart), so replace it with a durable message broker or job queue such as **BullMQ**, **Redis Streams**, or **RabbitMQ**. Two instances checking slot availability concurrently can both read an empty slot and attempt to book it simultaneously, requiring an atomic database-level lock (such as our `SlotLock` unique key inside a MongoDB transaction or a unique partial index). Overall, **stateless service design** requires keeping zero shared application state in process memory and externalizing caching, asynchronous job queues, and concurrency locks to shared infrastructure.

---

## Task 4: MongoDB Collections, Schemas, Indexes & Business Rules

### 1. MongoDB Collections
- **`User`** (`models/User.js`, `{ timestamps: true }`)
- **`Doctor`** (`models/Doctor.js`, `{ timestamps: true }`)
- **`Appointment`** (`models/Appointment.js`, `{ timestamps: true }`)
- **`SlotLock`** (`models/SlotLock.js`, auxiliary collection): Stores a unique `slotKey` (`doctorId_dateISO_timeSlot`) for active non-cancelled appointments inside MongoDB transactions to prevent concurrent double-booking without making the `Appointment` compound index unique.

### 2. Schema Fields & Validations
- **User:** `name` (required, trimmed), `email` (required, unique, lowercase, trimmed, email regex), `password` (required, `select: false`, bcrypt hashed), `phone` (required, 10-digit regex `/^\d{10}$/`), `role` (enum `patient | doctor | admin`, default `'patient'`).
- **Doctor:** `name` (required, trimmed), `specialization` (required, trimmed), `consultationFee` (Number, required, `min: 100`, `max: 5000`), `isAvailable` (Boolean, default `true`), optional `userId` (ref `User`) for doctor ownership verification.
- **Appointment:** `appointmentNo` (required, unique), `patientId` (ObjectId ref `User`, required), `doctorId` (ObjectId ref `Doctor`, required), `date` (Date, required), `timeSlot` (enum `09:00`–`12:30` across 8 slots, required), `visitType` (enum `in-person | video`, default `'in-person'`), `fee` (Number, required, `min: 0`), `status` (enum `booked | checked-in | in-consultation | completed | cancelled`, default `'booked'`).

### 3. Compound Indexes (`Appointment`)
- `{ doctorId: 1, date: 1, timeSlot: 1 }` (**non-unique**): Accelerates slot-clash queries (`Appointment.findOne({ doctorId, date, timeSlot, status: { $ne: 'cancelled' } })`) while allowing cancelled slots to be booked again by another patient.
- `{ patientId: 1, date: -1 }`: Optimizes `GET /api/v1/appointments/my` filtered by `patientId` and sorted newest date first.

### 4. Business Rules, Date Normalization & Fee Calculation
- **Date Normalization:** Input dates (`YYYY-MM-DD`) are normalized to midnight UTC (`YYYY-MM-DDT00:00:00.000Z`) so bookings on the same calendar day compare equal; past dates are rejected with `400`.
- **Booking Pipeline (`POST /api/v1/appointments`):** `validateAppointment` validates input before DB access → verify doctor exists and `isAvailable === true` (`400` otherwise) → check non-cancelled clash (`409` if taken) → calculate fee on server (`in-person` = `consultationFee`; `video` = `Math.round(consultationFee * 0.8)`) → generate unique `appointmentNo` (`MS<timestamp><digits>`) → save inside a MongoDB transaction (`201`).
- **Concurrent Double Booking Protection:** Simultaneous booking requests for the same doctor/date/timeSlot run inside `session.withTransaction(...)` creating both `Appointment` and `SlotLock` (`slotKey` unique index). MongoDB aborts the racing second transaction (`11000` / `WriteConflict`) and returns HTTP `409`, ensuring only one active appointment is persisted. *(On standalone MongoDB deployments without replica-set transactions, the controller falls back to atomic `SlotLock.create` with rollback cleanup.)*
- **Cancellation (`PATCH /api/v1/appointments/:id/cancel`):** Patient owner only (`403` for non-owners), allowed only when `status === 'booked'` (`400` otherwise); marks `status: 'cancelled'` and deletes the `SlotLock` inside the transaction so the slot can be booked again.
- **Doctor Status Transitions (`PATCH /api/v1/appointments/:id/status`):** Doctor role + ownership check (`403` if another doctor's appointment); strictly enfo
rces forward-only transitions `booked → checked-in → in-consultation → completed` (`400` on skipped, backward, or terminal-state updates).

### 5. Database Error Handling (`middleware/errorHandler.js`)
- `ValidationError` → HTTP `400` returning `{ success: false, message, errors: [...] }`.
- Duplicate Key (`code 11000`) → HTTP `409` (e.g., `"Email already registered."`, `"This doctor already has an appointment at the selected time slot."`).
- `CastError` → HTTP `400` (`"Invalid ID format provided."`).
- Actual observed validation error response (`POST /api/v1/auth/register` with invalid 5-digit phone):
  ```json
  {
    "success": false,
    "message": "Phone number must be a valid 10-digit number.",
    "errors": ["Phone number must be a valid 10-digit number."]
  }
  ```

### 6. MongoDB Seed Instructions
Run the idempotent seed script inside `backend/` (inserts 4 doctors including 1 unavailable doctor and doctor login accounts with `role: 'doctor'` without creating duplicates on repeated runs):
```bash
cd backend
npm run seed
```

---

## Task 2: Lazy Loading Bundle Size Comparison

`DoctorPanel` is loaded dynamically using `React.lazy(() => import('./pages/DoctorPanel'))` wrapped inside `<Suspense fallback={<DoctorPanelFallback />}>` (`"Loading doctor tools…"`).

| Build Version | Main JS Bundle Size | Separate DoctorPanel Chunk |
|---|---|---|
| Before Lazy Loading | 321.32 kB (gzip: 96.82 kB) | None (bundled in main JS) |
| After Lazy Loading | 318.93 kB (gzip: 96.99 kB) | `DoctorPanel-CLo3_sup.js` — 5.59 kB (gzip: 1.91 kB) |

- **Actual Main JS Bundle Reduction (Task 2):** `2.39 kB` (`321.32 kB` → `318.93 kB`, ~`0.74%` reduction in main bundle, with the `5.59 kB` `DoctorPanel` chunk deferred until `/doctor` is opened). *(After adding live role-based login, interactive `DoctorPanel`, and lazy-loaded `AdminPanel`, the final main bundle is `index-fJwjDG3b.js` `326.36 kB`, with lazy chunks `DoctorPanel-DEPYdNe3.js` `9.82 kB` and `AdminPanel-DVOHBvIx.js` `8.09 kB`.)*
- **Other Generated Assets:**
  - `dist/index.html` — `0.65 kB` (`gzip: 0.40 kB`)
  - `dist/assets/index-DGyohMgh.css` — `36.48 kB` (`gzip: 7.28 kB`)

### Manual Slow 3G Network Verification Steps

1. Start the frontend (`cd frontend && npm run dev` or `npm run preview`).
2. Open Chrome DevTools → **Network** tab.
3. Set throttling to **Slow 3G**.
4. Open `/` (and sign in as a doctor or navigate across `/` and `/book`).
5. Confirm the `DoctorPanel` chunk is **not** downloaded initially.
6. Navigate to `/doctor` and confirm the separate `DoctorPanel` chunk downloads on demand while `<Suspense>` displays `"Loading doctor tools…"`.
7. Save the build output screenshot to `evidence/task2/lazy-loading-build.png` and the DevTools Network screenshot to `evidence/task2/doctor-lazy-network.png`.