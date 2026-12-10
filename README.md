# PawConnect — Pet Welfare and Care System

## Quick start (one command)

Requirements: Node.js 18+ and an internet connection for the first run.

```bash
npm run dev
```

On the first run this creates the `.env` files (with a random JWT secret), installs both apps, loads the demo data
and starts the API (http://localhost:5000) and the website (http://localhost:5173). On Windows you can also
double-click `start.bat` (macOS/Linux: `./start.sh`).

Database: if MongoDB is running on your PC it is used. If not, a built-in development MongoDB starts automatically
and stores its data in `server/.mongo-data` (the first run downloads it once, about 100 MB). To use Atlas instead,
set `MONGO_URI` in `server/.env`. Reset the demo data with `npm run reseed`.


**PawConnect** is a full-stack MERN platform bringing pet parents, veterinarians, field rescuers, animal shelters, volunteers, donors, and community moderators into a single coordinated animal welfare system.

---

## Key Features & Modules

1. **Authentication & Role-Based Access (`auth`, 7 roles)**
   - Cookie-based `httpOnly` JWT sessions (`pawconnect_token`), CSRF-safe `sameSite` cookies, and Axios `withCredentials: true`.
   - 7 roles: `owner`, `adopter`, `rescuer` (combined Rescuer / Volunteer), `vet`, `shelter`, `donor`, `admin` (public self-registration cannot assign `admin`).
   - Password reset token flow, strength meter, and profile settings.
2. **Digital Pet Profiles & Pet ID Cards (`/my-pets`)**
   - Multi-pet profiles across 7 species (`dog`, `cat`, `bird`, `rabbit`, `hamster`, `fish`, `turtle`) with vaccination records, allergies, emergency contacts, wellness score (`0–100`), and printable Digital Pet ID cards.
3. **Care Scheduler, Calendar & Species Care Guides (`/care-planner`, `/care-guides`)**
   - Recurring routines (`daily`, `weekly`, `monthly`) that automatically schedule the next occurrence upon completion.
   - Filterable care calendar and 7 built-in species care encyclopedias.
4. **Vet Finder, Slot-Based Appointments & Emergency Triage (`/vets`, `/appointments`, `/emergency`)**
   - Interactive clustered Leaflet clinic map with specialization, 24/7 emergency, and radius filters.
   - Per-doctor weekly availability time slots (`GET /appointments/slots`) with server-side double-booking conflict rejection (`409 Conflict`).
   - One-tap Emergency Triage & Helpline Directory.
5. **Stray & Rescue Reporting (`/rescue`, `/rescue/report`, `/rescue/:id`)**
   - Multi-photo rescue intake with interactive Leaflet pin drop, GPS lookup, and color-coded status pins.
   - Strict forward-only rescue pipeline (`reported → rescuer-assigned → transported → at-vet-clinic → recovering → ready-for-adoption → resolved`) enforced server-side.
6. **Lost & Found Pet Matcher (`/lost-found`)**
   - Weighted matching engine (`server/src/utils/matcher.js`) evaluating species (hard filter), microchip ID, collar tags, breed, color, size, gender, geo proximity, and special marks.
   - Sends notifications when a `> 60%` match is discovered.
7. **Adoption & Foster Matchmaker (`/adoption`)**
   - Compatibility scoring (`server/src/utils/compatibility.js`) against household preferences (apartment/house, children, other pets, daily hours, budget), plus shelter approval workflows.
8. **Donation & Sponsorship Campaigns (Simulated) (`/donate`)**
   - Atomic `$inc` updates on `collectedAmount` and `donorCount`, automatic target-completion closure, linked rescue case donation sync, supplies pledges, and printable receipts. *(Simulated payments only — no real payment gateway is charged.)*
9. **Volunteer Dispatch & Impact Badges (`/volunteer`)**
   - Volunteer skill profiles, shift sign-ups/withdrawals, hour tracking, and community badges.
10. **Admin Dashboard, Content Flagging & Audit Log (`/admin`)**
    - Recharts analytics overview, user management, approval queues (clinics, adoptions, campaigns, rescues, lost/found), flagged content review, and immutable `AuditLog` tracking.

---

## Tech Stack

- **Backend**: Node.js (ESM), Express 4, MongoDB + Mongoose 8, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `express-validator`, `helmet`, `express-rate-limit`, `express-mongo-sanitize`, `xss`, `hpp`, `multer`, optional `cloudinary`.
- **Frontend**: React 18, Vite, Tailwind CSS, Framer Motion (with `useReducedMotion` support), React Router v6, Recharts (lazy-loaded), Leaflet + `leaflet.markercluster`, Lucide Icons, `canvas-confetti`, Axios (`withCredentials: true`).
- **Testing & Tooling**: Jest (`--experimental-vm-modules`), Supertest, `mongodb-memory-server`, ESLint 9 (`eslint-plugin-react`, `eslint-plugin-react-hooks`).

---

## Folder Structure

```text
Pet welfare and care system/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── api/                # Axios instance & module API helpers
│   │   ├── components/         # UI kit, layout, maps, modals, admin charts
│   │   ├── constants/          # Curated images, species & module metadata
│   │   ├── context/            # Auth, Theme, Toast, Accessibility context
│   │   ├── hooks/              # Custom hooks
│   │   ├── pages/              # Feature & role dashboard pages
│   │   └── routes/             # Route definitions & role guards
│   ├── eslint.config.js
│   ├── tailwind.config.js
│   └── .env.example
├── server/                     # Express + Mongoose API
│   ├── src/
│   │   ├── config/             # env.js, db.js
│   │   ├── controllers/        # Route controllers with ownership/IDOR checks
│   │   ├── data/               # Seed datasets (guides, clinics, rescues, etc.)
│   │   ├── middleware/         # auth, error, role, sanitize, upload, validateObjectId
│   │   ├── models/             # 16 Mongoose schemas
│   │   ├── routes/             # Express routers (/api/v1/*)
│   │   ├── utils/              # matcher, compatibility, careTaskHelpers, seed, seedDestroy
│   │   ├── app.js              # Exported Express app (used by server & Jest)
│   │   └── server.js           # Process entrypoint & DB boot
│   ├── tests/                  # Jest + Supertest integration & unit tests
│   ├── uploads/.gitkeep
│   ├── jest.config.js
│   └── .env.example
├── pawconnect.http             # REST Client collection covering all API endpoints
└── README.md
```

---

## Environment Variables

Copy `.env.example` to `.env` in both `/server` and `/client` before starting local servers (`.env` files are git-ignored; `server/src/config/env.js` provides safe development defaults if `.env` is omitted):

### `server/.env`
| Variable | Default / Example | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | `development` | Environment (`development`, `production`, `test`) |
| `PORT` | `5000` | API listen port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/pawconnect` | MongoDB connection string |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS frontend origin |
| `JWT_SECRET` | `replace_with_a_long_random_secret...` | Signing secret for JWT cookies |
| `JWT_EXPIRES_IN` | `30d` | JWT & cookie lifetime |
| `RATE_LIMIT_WINDOW_MS` | `900000` | API rate-limit window (ms) |
| `RATE_LIMIT_MAX` | `200` | Max requests per IP window |
| `CLOUDINARY_CLOUD_NAME` | *(optional)* | Cloudinary cloud name (falls back to `/uploads` locally) |
| `CLOUDINARY_API_KEY` | *(optional)* | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | *(optional)* | Cloudinary API secret |

### `client/.env`
| Variable | Default / Example | Description |
| :--- | :--- | :--- |
| `VITE_API_URL` | `http://localhost:5000/api/v1` | Backend REST API base URL |

---

## Setup & Running Locally

1. **Install dependencies**:
   ```bash
   cd server
   npm install

   cd ../client
   npm install
   ```
2. **Ensure MongoDB is running locally** (`mongodb://127.0.0.1:27017/pawconnect`) and optionally copy `.env.example` to `.env`.
3. **Seed demo data** (safe and idempotent — run again anytime, or wipe with `npm run seed:destroy`):
   ```bash
   cd server
   npm run seed
   ```
4. **Start backend and frontend dev servers**:
   ```bash
   # Terminal 1
   cd server
   npm run dev

   # Terminal 2
   cd client
   npm run dev
   ```
5. **Run tests, lint, and production build**:
   ```bash
   # Backend Jest + Supertest + mongodb-memory-server suite
   cd server
   npm test

   # Frontend lint & build
   cd ../client
   npm run lint
   npm run build
   ```

---

## Seeded Demo Credentials (One Per Role)

| Role | Email | Password | Primary Purpose |
| :--- | :--- | :--- | :--- |
| `owner` | `owner@pawconnect.com` | `Owner@123` | Pet profiles, routines, vet booking |
| `adopter` | `adopter@pawconnect.com` | `Adopter@123` | Adoption matchmaker & applications |
| `rescuer` | `rescuer@pawconnect.com` | `Rescuer@123` | Rescue dispatch & forward pipeline |
| `rescuer` (volunteer demo) | `volunteer@pawconnect.com` | `Volunteer@123` | Shift sign-ups & badge tracking |
| `vet` | `vet@pawconnect.com` | `Vet@1234` | Clinic management & appointment triage |
| `shelter` | `shelter@pawconnect.com` | `Shelter@123` | Adoptions, volunteers, rescue campaigns |
| `donor` | `donor@pawconnect.com` | `Donor@123` | Campaigns, simulated donations & receipts |
| `admin` | `admin@pawconnect.com` | `Admin@123` | Moderation queues, flags & analytics |

---

## API Endpoints Overview (`/api/v1`)

See [`pawconnect.http`](./pawconnect.http) for runnable request templates for every endpoint.

| Domain | Endpoints |
| :--- | :--- |
| **Health & Public** | `GET /health`, `GET /stats/public` |
| **Auth** | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PUT /auth/profile`, `PUT /auth/change-password`, `POST /auth/forgot-password`, `POST /auth/reset-password/:token` |
| **Pets** | `GET /pets`, `POST /pets`, `GET /pets/:id`, `PUT /pets/:id`, `DELETE /pets/:id`, `POST /pets/:id/photo` |
| **Care Tasks & Guides** | `GET /guides`, `GET /guides/:species`, `GET /tasks`, `GET /tasks/stats`, `GET /tasks/calendar`, `POST /tasks`, `POST /tasks/default-routine/:petId`, `PUT /tasks/:id`, `PATCH /tasks/:id/complete`, `DELETE /tasks/:id`, `GET /notifications`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read` |
| **Clinics & Appointments** | `GET /clinics`, `GET /clinics/my`, `GET /clinics/:id`, `POST /clinics`, `PUT /clinics/:id`, `DELETE /clinics/:id`, `POST /clinics/:id/reviews`, `GET /appointments/slots`, `POST /appointments`, `GET /appointments/my`, `GET /appointments/clinic`, `PATCH /appointments/:id/status` |
| **Emergency** | `GET /emergency/contacts`, `POST /emergency/contacts`, `PUT /emergency/contacts/:id` |
| **Stray & Rescue** | `GET /rescues`, `POST /rescues`, `GET /rescues/:id`, `PUT /rescues/:id`, `DELETE /rescues/:id`, `PATCH /rescues/:id/status`, `PATCH /rescues/:id/assign`, `POST /rescues/:id/updates` |
| **Lost & Found** | `GET /lostfound`, `POST /lostfound`, `GET /lostfound/:id`, `GET /lostfound/:id/matches`, `PUT /lostfound/:id`, `PATCH /lostfound/:id/status`, `DELETE /lostfound/:id` |
| **Adoption & Foster** | `GET /adoptions`, `GET /adoptions/recommended`, `PUT /adoptions/preferences`, `GET /adoptions/:id`, `POST /adoptions`, `PUT /adoptions/:id`, `DELETE /adoptions/:id`, `POST /adoptions/:id/request`, `GET /adoptions/requests/mine`, `GET /adoptions/requests/received`, `PATCH /adoptions/requests/:requestId/status` |
| **Campaigns & Donations** | `GET /campaigns`, `GET /campaigns/:id`, `GET /campaigns/:id/supporters`, `POST /campaigns`, `PUT /campaigns/:id`, `DELETE /campaigns/:id`, `POST /campaigns/:id/donate`, `GET /donations/mine` |
| **Volunteering** | `GET /volunteers/profile/me`, `PUT /volunteers/profile/me`, `GET /volunteers/history`, `GET /volunteers/opportunities`, `POST /volunteers/opportunities`, `PUT /volunteers/opportunities/:id`, `DELETE /volunteers/opportunities/:id`, `POST /volunteers/opportunities/:id/signup`, `POST /volunteers/opportunities/:id/withdraw`, `POST /volunteers/opportunities/:id/complete` |
| **Flags & Admin** | `POST /flags`, `GET /admin/stats`, `GET /admin/users`, `PATCH /admin/users/:id/status`, `PATCH /admin/users/:id/role`, `DELETE /admin/users/:id`, `GET /admin/moderation`, `PATCH /admin/moderation/:type/:id`, `DELETE /admin/moderation/:type/:id`, `PATCH /admin/flags/:id`, `GET /admin/audit-logs` |

---

## How to Replace Curated Images

All photography and visual fallback URLs live in `client/src/constants/images.js` (`IMAGES` & `SPECIES_IMAGE_MAP`) and render through `<SafeImage />` (`client/src/components/common/SafeImage.jsx`) with automatic fallback handling. Replace any URL in `IMAGES` or swap files in `server/src/data/*` and re-run `npm run seed:destroy && npm run seed`.

---

## Future Scope

- Real payment gateway integration (Stripe/JazzCash/Easypaisa webhooks) replacing simulated demo donations
- Real-time WebSocket push notifications and live rescuer GPS tracking
- Automated email/SMS reminders via SMTP / Twilio for overdue vaccinations and lost-pet alerts
- Multi-language localization (English / Urdu) and offline PWA caching
