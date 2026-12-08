# MediSlot Backend — Express REST API

Express.js + MongoDB (Mongoose) backend for the MediSlot Clinic Appointment Booking System.

## Tech Stack & Dependencies

- `express` (`^4.21.2`) — REST routing and middleware pipeline
- `mongoose` (`^8.9.5`) — MongoDB ODM for `User`, `Doctor`, and `Appointment` collections
- `jsonwebtoken` (`^9.0.2`) — Stateless Bearer JWT authentication (`1h` expiry)
- `bcryptjs` (`^2.4.3`) — Password hashing and verification
- `dotenv` (`^16.4.7`) — Environment variable configuration
- `cors` (`^2.8.5`) — Cross-origin support for the React + Vite frontend

## Setup & Running the Server

1. Navigate to `backend/`:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure `.env` (never commit `.env`; use `.env.example` as template):
   ```env
   PORT=5000
   MONGO_URI=your_mongodb_connection_string
   JWT_SECRET=replace_with_a_long_random_secret
   CORS_ORIGIN=http://localhost:5173
   ```
4. Start the backend server (`node server.js` or `npm start`):
   ```bash
   npm start
   ```
   The server connects to MongoDB first and aborts startup if the database connection fails.

## Middleware Pipeline

- `requestLogger` (`middleware/requestLogger.js`): Global logger attached to `res.on('finish')` printing `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]`.
- `authGuard` (`middleware/authGuard.js`): Extracts `Authorization: Bearer <token>`, verifies JWT with `JWT_SECRET`, attaches `req.user = { id, role }`, and returns `401` on missing, invalid, or expired tokens.
- `authorize(...roles)` (`middleware/authorize.js`): Enforces role-based access (`patient`, `doctor`, `admin`) after `authGuard`, returning `403` when unauthorized.
- `validateAppointment` (`middleware/validateAppointment.js`): Validates `doctorId` (`ObjectId`), `date` (valid calendar date not in the past), `timeSlot` (8 morning slots `09:00`–`12:30`), and `visitType` (`in-person` | `video`) before any database call (`400`).
- `notFoundHandler` & `errorHandler` (`middleware/errorHandler.js`): Registered last to return structured `{ "success": false, "message": "..." }` JSON without stack traces or internal secrets.

## API Endpoints (`/api/v1`)

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/v1/health` | Public | Server health check |
| POST | `/api/v1/auth/register` | Public | Register a patient (`bcryptjs` hash, role always `patient`) |
| POST | `/api/v1/auth/login` | Public | Authenticate user and issue `1h` JWT `{ id, role }` |
| GET | `/api/v1/doctors` | Public | List doctors with `node-cache` (`doctors:all`, 60s TTL, `X-Cache` header) |
| PATCH | `/api/v1/doctors/:id` | Doctor / Admin | Toggle/update `isAvailable` and invalidate `doctors:all` cache |
| POST | `/api/v1/appointments` | Patient | Book appointment (atomic `SlotLock` transaction, server fee, emits `appointment-booked`) |
| GET | `/api/v1/appointments/my` | Patient | List logged-in patient appointments (populated doctor, newest first) |
| GET | `/api/v1/appointments/doctor` | Doctor | List appointments assigned to logged-in doctor |
| PATCH | `/api/v1/appointments/:id/cancel` | Patient (Owner) | Cancel a `booked` appointment and release `SlotLock` (`403` if not owner) |
| PATCH | `/api/v1/appointments/:id/status` | Doctor (Owner) | Advance status sequentially (`booked` → `checked-in` → `in-consultation` → `completed`) |
| GET | `/api/v1/admin/overview` | Admin | Clinic-wide overview of users, doctors, and appointments |

## Authentication Instructions

Include the JWT returned by `POST /api/v1/auth/login` in protected requests:
```http
Authorization: Bearer <your_jwt_token>
```

## Example API Requests

- **Register Patient:**
  ```json
  POST /api/v1/auth/register
  {
    "name": "Asha Patel",
    "email": "asha@medislot.in",
    "password": "Password123",
    "phone": "9876543210"
  }
  ```
- **Login:**
  ```json
  POST /api/v1/auth/login
  {
    "email": "asha@medislot.in",
    "password": "Password123"
  }
  ```
- **Book Appointment:**
  ```json
  POST /api/v1/appointments
  Authorization: Bearer <token>
  {
    "doctorId": "<doctor_object_id>",
    "date": "2026-12-10",
    "timeSlot": "09:30",
    "visitType": "video"
  }
  ```

## Richardson Maturity Model Level

**Level 2 (Resources + HTTP Verbs & Status Codes):**
The MediSlot API organizes endpoints around distinct domain resources (`/api/v1/auth`, `/api/v1/doctors`, `/api/v1/appointments`) and uses standard HTTP verbs (`GET`, `POST`, `PATCH`) paired with semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not implement Level 3 HATEOAS hypermedia links in JSON payloads.
