# PawConnect — Pet Welfare and Care System

PawConnect is a full-stack MERN web application that brings pet owners, adopters, rescuers and volunteers, veterinary clinics, shelters, donors and administrators onto one platform. Each role gets its own dashboard. The modules cover pet profiles and care planning, a vet finder with bookable time slots, an emergency centre, stray-animal rescue, lost-and-found matching, adoption and fostering, simulated donation campaigns and volunteering.

Built for the **Complex Engineering Problem (CEP)** of **Software Construction (SEL-311)**, Fall 2026, Department of Software Engineering, Bahria University Islamabad Campus.

| | |
|---|---|
| **Live API** | https://pawconnect-api.vercel.app/api/v1/health |
| **Live website** | `https://<your-client-project>.vercel.app` |
| **Demo video** | [Watch on OneDrive](https://1drv.ms/v/c/6c030136229d55f2/IQCGPvOoF67YTLb04htJdD9aAS2mRASNsbCYzLxM1KGf7Uw) |
| **Prototype (Figma)** | [Low-fidelity wireframes](https://www.figma.com/design/1OBXRCneHtq4icCvLniu2i/PET_WELFARE_CARE_SYSTEM?node-id=0-1&t=leManeKZIVlBHyo3-1) |
| **Documents** | [SRS](docs/) · [SDS](docs/) · [Low-fidelity prototype](docs/PawConnect_Low-Fidelity_Prototype.pdf) · [Project proposal](docs/Pet_Welfare_Project_Proposal.pdf) |

## Team

| Member | Registration No. | GitHub | Main area |
|---|---|---|---|
| Aiman Farooq | 09-131242-015 | [aiman015](https://github.com/aiman015) | Client: shared UI, dashboards, modules, deployment |
| Rohab Israr | 09-131242-077 | rohab israr | Client: public, account and community pages |
| Arhama Tariq | 09-131242-019 | [arhama-se](https://github.com/arhama-se) | Server: API, models, validation, tests |

**Instructor:** Engr. Saad Mazhar Khan

## Screenshots

| Home | Find a Vet |
|---|---|
| ![Home page](docs/screenshots/home.jpg) | ![Find a Vet with map and filters](docs/screenshots/find-a-vet.jpg) |
| **Rescue cases** | **Adopt or Foster** |
| ![Rescue cases](docs/screenshots/rescue-cases.jpg) | ![Adopt or Foster with compatibility scores](docs/screenshots/adopt-or-foster.jpg) |
| **Pet Owner dashboard** | **Admin dashboard** |
| ![Pet Owner dashboard](docs/screenshots/owner-dashboard.jpg) | ![Admin dashboard](docs/screenshots/admin-dashboard.jpg) |

## Quick Start (one command)

**Requirements:** Node.js 18 or later, and an internet connection for the first run.

```bash
npm run dev
```

The first run creates the `.env` files (with a random JWT secret), installs both apps, loads the demo data and starts:

- the API on http://localhost:5000 (health check: http://localhost:5000/api/v1/health)
- the website on http://localhost:5173

On Windows you can also double-click `start.bat` (macOS/Linux: `./start.sh`).

## Database Setup

PawConnect uses **MongoDB** through **Mongoose 8**, with **18 related collections** (users, pets, caretasks, clinics, appointments, rescuecases, lostfoundposts, adoptablepets, adoptionrequests, campaigns, donations, volunteeropportunities, volunteerprofiles, notifications, contentflags, auditlogs, careguides, emergencycontacts).

- **Local MongoDB:** if MongoDB is running on your PC (`mongodb://127.0.0.1:27017/pawconnect`), it is used.
- **No MongoDB installed:** a built-in development MongoDB starts automatically and keeps its data in `server/.mongo-data` (downloaded once on the first run, about 100 MB).
- **MongoDB Atlas:** set `MONGO_URI` in `server/.env`.

The database script is `server/src/utils/seed.js`. It loads care guides for seven species, sample clinics with doctors and time slots, adoption listings, rescue cases, campaigns, volunteer shifts and one demo account per role. It is safe to run again.

```bash
cd server
npm run seed            # load demo data
npm run seed:destroy    # remove demo data
# or, from the project root:
npm run reseed          # wipe and reload
```

## Manual Setup

1. Install dependencies:
   ```bash
   cd server && npm install
   cd ../client && npm install
   ```
2. Copy `.env.example` to `.env` in both `server/` and `client/` (see [Environment Variables](#environment-variables)).
3. Load the demo data: `cd server && npm run seed`
4. Start both apps in two terminals:
   ```bash
   cd server && npm run dev     # API on port 5000
   cd client && npm run dev     # website on port 5173
   ```

## Demo Accounts (one per role)

| Role | Email | Password |
|---|---|---|
| Pet Owner | owner@pawconnect.com | Owner@123 |
| Pet Adopter | adopter@pawconnect.com | Adopter@123 |
| Rescuer / Volunteer | rescuer@pawconnect.com | Rescuer@123 |
| Rescuer / Volunteer (volunteer demo) | volunteer@pawconnect.com | Volunteer@123 |
| Veterinary Clinic | vet@pawconnect.com | Vet@1234 |
| Shelter | shelter@pawconnect.com | Shelter@123 |
| Donor | donor@pawconnect.com | Donor@123 |
| Administrator | admin@pawconnect.com | Admin@123 |

The Administrator role cannot be chosen at sign-up; the admin account comes from the seed script.

## Features

- **Accounts and roles:** seven roles with a dashboard for each. Sessions use a JWT in the httpOnly, sameSite cookie `pawconnect_token`. Passwords are hashed with bcrypt, and password reset uses a single-use token.
- **Pet profiles:** multiple pets across seven species, with vaccinations, allergies, emergency contacts, a wellness score (0–100) and a printable digital pet ID card.
- **Care planner and guides:** daily, weekly and monthly routines that schedule their next occurrence when completed, a care calendar, an overdue-task count and seven species care guides.
- **Vet finder and appointments:** clinic search with filters and a map, plus per-doctor weekly time slots. A slot that is already booked is refused with `409 Conflict`.
- **Emergency centre:** emergency clinics, helplines and first-aid checklists, open without logging in.
- **Rescue reporting:** reports with photos and a map pin. Cases move through a forward-only pipeline: reported → rescuer-assigned → transported → at-vet-clinic → recovering → ready-for-adoption → resolved. Every change is recorded in the case history.
- **Lost and found:** a weighted matching engine (`server/src/utils/matcher.js`) that uses species as a hard filter and scores microchip, collar, breed, colour, size, gender, distance, date and marks. Both owners are notified when a match scores above 60.
- **Adoption and foster:** a compatibility score (`server/src/utils/compatibility.js`) against the adopter's saved preferences, and shelter approval of applications.
- **Donations (simulated):** campaigns with live progress. Totals change through an atomic `$inc`, and receipts can be printed. No real payment is taken.
- **Volunteering:** skill profiles, shift sign-up and withdrawal, hours and badges.
- **Administration:** analytics charts, user management, moderation queues, content reports and an audit log of every admin action.

## Technology

| Layer | Technology |
|---|---|
| Front end | React 18, Vite, Tailwind CSS, React Router 6, Axios (`withCredentials`), Recharts, Framer Motion, Lucide icons |
| Maps | Google Maps when `VITE_GOOGLE_MAPS_API_KEY` is set, otherwise Leaflet with OpenStreetMap (automatic fallback) |
| Server | Node.js (ES modules), Express 4, express-validator, helmet, express-rate-limit, express-mongo-sanitize, xss, hpp, multer |
| Database | MongoDB with Mongoose 8 (MongoDB Atlas in deployment) |
| Images | Cloudinary when configured, otherwise the local `server/uploads` folder |
| Testing | Jest, Supertest, mongodb-memory-server |
| Deployment | Vercel (website and API) with MongoDB Atlas |

## Architecture

The system is layered:

**Presentation** (React) → **API** (Express routes under `/api/v1` with `protect`, `authorizeRoles` and validation middleware) → **Business rules** (controllers and the rule modules in `server/src/utils`) → **Data access** (18 Mongoose model classes) → **MongoDB**.

All errors are thrown as `ApiError` (a subclass of `Error` that carries the HTTP status code). They are caught by one central `errorHandler`, so invalid input never crashes the server. On the client, `ErrorBoundary` and `SafeBoundary` (both subclasses of `React.Component`) keep the page alive if a component fails.

## Folder Structure

```text
pawconnect-pet-welfare-system/
├── client/                  # React + Vite website
│   └── src/
│       ├── api/             # Axios instance and one module per resource
│       ├── components/      # UI kit, layout, maps, cards, modals, admin charts
│       ├── constants/       # Images, species and module metadata
│       ├── context/         # Auth, theme, toast and accessibility contexts
│       ├── hooks/           # Custom hooks
│       ├── pages/           # One page per screen and role dashboards
│       └── routes/          # Route definitions and role guards
├── server/                  # Express + Mongoose API
│   ├── src/
│   │   ├── config/          # Environment and database connection
│   │   ├── controllers/     # One controller per resource
│   │   ├── data/            # Seed datasets
│   │   ├── middleware/      # auth, role, validate, sanitize, upload, error, notFound
│   │   ├── models/          # 18 Mongoose models
│   │   ├── routes/          # Routers mounted under /api/v1
│   │   └── utils/           # ApiError, matcher, compatibility, wellnessScore, seed scripts
│   └── tests/               # Jest + Supertest test suites
├── docs/                    # Proposal, SRS, SDS, prototype and screenshots
├── scripts/                 # One-command setup and dev scripts
├── pawconnect.http          # Ready-made requests for every API endpoint
└── README.md
```

## Environment Variables

`.env` files are git-ignored. Copy `.env.example` to `.env` in each app.

**`server/.env`**

| Variable | Example | Description |
|---|---|---|
| `NODE_ENV` | `development` | development, production or test |
| `PORT` | `5000` | API port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/pawconnect` | MongoDB connection string |
| `CLIENT_URL` | `http://localhost:5173` | Allowed website origin (CORS) |
| `JWT_SECRET` | a long random string | Secret used to sign the JWT |
| `JWT_EXPIRES_IN` | `30d` | Session lifetime |
| `RATE_LIMIT_WINDOW_MS` | `900000` | Rate-limit window in milliseconds |
| `RATE_LIMIT_MAX` | `1000` | Maximum requests per IP in one window |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | optional | Cloudinary image storage (local `/uploads` is used if empty) |

**`client/.env`**

| Variable | Example | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000/api/v1` | API base URL |
| `VITE_GOOGLE_MAPS_API_KEY` | optional | Enables Google Maps (Leaflet is used if empty) |
| `VITE_GOOGLE_MAP_ID` | optional | Your own Google Map ID |

## API Overview

All endpoints start with `/api/v1`. [`pawconnect.http`](pawconnect.http) contains a ready-to-run request for each one.

| Resource | Endpoints |
|---|---|
| Health and public stats | `GET /health`, `GET /stats/public` |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PUT /auth/profile`, `PUT /auth/change-password`, `POST /auth/forgot-password`, `POST /auth/reset-password/:token` |
| Pets | `GET, POST /pets`, `GET, PUT, DELETE /pets/:id`, `POST, DELETE /pets/:id/photo` |
| Care tasks, guides, notifications | `GET, POST /tasks`, `PUT, DELETE /tasks/:id`, `PATCH /tasks/:id/complete`, `GET /tasks/stats`, `GET /tasks/calendar`, `GET /guides`, `GET /guides/:species`, `GET /notifications`, `PATCH /notifications/:id/read` |
| Clinics and appointments | `GET, POST /clinics`, `GET, PUT, DELETE /clinics/:id`, `POST /clinics/:id/reviews`, `GET /appointments/slots`, `POST /appointments`, `GET /appointments/my`, `GET /appointments/clinic`, `PATCH /appointments/:id/status` |
| Emergency | `GET, POST /emergency/contacts`, `PUT /emergency/contacts/:id` |
| Rescue | `GET, POST /rescues`, `GET, PUT, DELETE /rescues/:id`, `PATCH /rescues/:id/status`, `PATCH /rescues/:id/assign`, `PATCH /rescues/:id/release`, `POST /rescues/:id/updates` |
| Lost and found | `GET, POST /lostfound`, `GET, PUT, DELETE /lostfound/:id`, `GET /lostfound/:id/matches`, `PATCH /lostfound/:id/status` |
| Adoption and foster | `GET, POST /adoptions`, `GET /adoptions/recommended`, `PUT /adoptions/preferences`, `POST /adoptions/:id/request`, `GET /adoptions/requests/mine`, `GET /adoptions/requests/received`, `PATCH /adoptions/requests/:requestId/status` |
| Campaigns and donations | `GET, POST /campaigns`, `GET /campaigns/:id/supporters`, `POST /campaigns/:id/donate`, `GET /donations/mine` |
| Volunteering | `GET, PUT /volunteers/profile/me`, `GET /volunteers/history`, `GET, POST /volunteers/opportunities`, `POST /volunteers/opportunities/:id/signup`, `POST /volunteers/opportunities/:id/withdraw` |
| Flags and admin | `POST /flags`, `GET /admin/stats`, `GET /admin/users`, `PATCH /admin/users/:id/status`, `GET /admin/moderation`, `PATCH /admin/moderation/:type/:id`, `GET /admin/audit-logs` |

## Testing

```bash
cd server
npm test          # Jest + Supertest against an in-memory MongoDB
```

The suites cover authentication and roles, pets and care tasks, rescue status rules and lost-and-found matching, and donations and appointment slots. They include invalid input, wrong login and rule-violation cases. The full test table and bug log are in the project report.

```bash
cd client
npm run lint      # ESLint
npm run build     # production build
```

## Version Control

- Each member works on a personal branch. Work reaches `main` only through pull requests merged with **Create a merge commit**.
- Commit messages use prefixes: `feat`, `fix`, `refactor`, `test`, `docs`.
- Secrets stay in `.env` files and are never committed.
- Weekly progress is recorded in [`PROGRESS_LOG.md`](PROGRESS_LOG.md).
- The final submitted version is tagged **`v1.0`**.

## Future Scope

- A real payment gateway (for example JazzCash or Easypaisa) in place of simulated donations
- Real-time push notifications and live rescuer tracking
- Email and SMS reminders for vaccinations and lost-pet alerts
- English and Urdu interface, and offline support
