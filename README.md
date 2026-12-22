# DarshanEase – Hassle-Free Temple Darshan Booking System

A complete full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) web application designed to replace scattered or manual temple darshan reservations with one unified, role-based platform for **Devotees**, **Temple Organizers**, and **Platform Administrators**.

---

## 1. Project Overview & Key Features

### Devotee
- Register and log in securely with JWT authentication
- Browse listed temples and search by temple name or location
- View rich temple profiles (description, location, operating timings, image gallery)
- Explore available darshan categories (**Normal Darshan** & **VIP Darshan**) with ticket pricing
- Book darshan tickets with live itemized price calculation (`price × quantity + convenience charges`) displayed before confirmation
- View booking confirmation page with embedded verification QR code
- Access booking history (`My Bookings`) and download official **PDF e-tickets containing QR codes**

### Temple Organizer
- Register as an organizer and access a dedicated Organizer Dashboard
- Create and edit temple profiles with multi-image uploads (`.jpg`, `.jpeg`, `.png`, `.webp` up to 5MB each)
- Configure and update **Normal** and **VIP** darshan services, descriptions, pricing, and active status for owned temples
- View bookings made exclusively for their own temples along with **MongoDB-aggregated per-temple booking counts and revenue analytics** (devotee personal identities remain restricted to Administrators)

### Administrator
- Sign in with seeded admin credentials (self-registration for admins is disabled)
- View **MongoDB-aggregated platform statistics** (user counts by role, temples, total bookings, tickets sold, revenue, category breakdown, top temples)
- View and edit registered **Devotees** and **Temple Organizers**
- Oversee all platform temples and booking records (update booking statuses, manage temple records)

---

## 2. Tech Stack

- **Frontend**: React.js 18 + Vite, React Router v6, Axios (with JWT interceptor), Bootstrap 5 & React-Bootstrap, Bootstrap Icons, `qrcode.react`
- **Backend**: Node.js, Express.js (MVC: `routes`, `controllers`, `models`, `middleware`, `config`, `utils`), Socket.IO real-time messaging server
- **Real-Time & Extras**: Socket.IO (`socket.io` + `socket.io-client`) for Pilgrim Live Chat & live review updates, verified post-booking Feedback & Star Ratings, Daily Slot Availability & Panchang APIs, Gate Pass Verification, and Devotee Booking Cancellation
- **Payments & QR Pass Scanner**: Razorpay Checkout integration (Orders API + HMAC-SHA256 verification + UPI QR & Sandbox Test Mode fallback), plus `html5-qrcode` live camera & image file QR pass scanner on Organizer and Admin dashboards
- **Maps & Location Intelligence**: Server-side Google Places API (New) integration (`GOOGLE_MAPS_API_KEY`) providing verified temple addresses, GPS coordinates, interactive map embed, Google ratings, and nearby stays/transit/dining on temple pages
- **Database**: MongoDB + Mongoose (schemas, references, single/compound/text indexes, aggregation pipelines)
- **Authentication & Security**: JWT (`jsonwebtoken`), `bcryptjs` password hashing, role-based middleware (`protect`, `authorize`), `express-validator`, centralized error handling, CORS configured for Vite client
- **File Uploads**: `multer` disk storage with file type & size validation
- **PDF and QR Code**: `qrcode` + `pdfkit` on the backend (`GET /api/bookings/:id/pdf`)
- **AI Assistant & Voice Commands**: Google Gemini REST API (`GEMINI_API_KEY` kept server-side) powering the voice-enabled **DarshanSaathi AI Chatbot** (Web Speech API voice input/output + navigable AI actions), **AI Pilgrim Visit Guide**, and organizer **AI Description / Darshan Inclusions** generator
- **24/7 Pilgrim Helpline**: Phone `+91 9014760662` • Email `vaseemmohammad2104@gmail.com` (featured in navbar, footer, support cards, PDF e-tickets, and AI assistant)

---

## 3. Folder Structure

```text
Darshanease/
├── backend/
│   ├── config/
│   │   └── db.js                      # MongoDB connection setup
│   ├── controllers/
│   │   ├── adminController.js         # Admin stats (aggregations) & user/record management
│   │   ├── authController.js          # Register, login, profile (/me)
│   │   ├── bookingController.js       # Bookings, PDF download, organizer aggregations
│   │   ├── darshanController.js       # Normal/VIP darshan service management
│   │   └── templeController.js        # Public listing/search & organizer temple CRUD
│   ├── middleware/
│   │   ├── authMiddleware.js          # JWT protect & role-based authorize middleware
│   │   ├── errorMiddleware.js         # Centralized error handler & 404 handler
│   │   ├── uploadMiddleware.js        # Multer image upload validation (type/size)
│   │   └── validateMiddleware.js      # express-validator error formatter
│   ├── models/
│   │   ├── Booking.js                 # Booking schema & indexes
│   │   ├── DarshanService.js          # DarshanService schema & compound unique index
│   │   ├── Temple.js                  # Temple schema, organizer index & text search index
│   │   └── User.js                    # User schema, email index, bcrypt pre-save hook
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── bookingRoutes.js
│   │   ├── darshanRoutes.js
│   │   └── templeRoutes.js
│   ├── seeds/
│   │   └── seed.js                    # Seeds admin, organizers, devotees, temples & bookings
│   ├── uploads/
│   │   └── temples/                   # Uploaded & seeded temple images
│   ├── utils/
│   │   ├── AppError.js                # Operational error class
│   │   ├── generateBookingId.js       # Unique DE-YYYYMMDD-XXXXXX reference generator
│   │   └── pdfGenerator.js            # PDFKit + QRCode e-ticket stream generator
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── assets/styles/theme.css    # Saffron, maroon & cream responsive theme
│   │   ├── components/
│   │   │   ├── admin/                 # EditUserModal
│   │   │   ├── common/                # Navbar, Footer, TempleCard, LoadingSpinner
│   │   │   ├── devotee/               # PriceSummaryCard
│   │   │   └── organizer/             # TempleFormModal, DarshanManagerModal
│   │   ├── context/                   # AuthContext, ToastContext
│   │   ├── pages/
│   │   │   ├── admin/                 # AdminDashboardPage
│   │   │   ├── devotee/               # BookDarshanPage, BookingSuccessPage, MyBookingsPage
│   │   │   ├── organizer/             # OrganizerDashboardPage
│   │   │   ├── HomePage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── NotFoundPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── TempleDetailsPage.jsx
│   │   │   └── TempleListPage.jsx
│   │   ├── routes/                    # AppRoutes, ProtectedRoute
│   │   ├── services/                  # Axios instance & API modules
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── postman/
│   └── DarshanEase.postman_collection.json
└── README.md
```

---

## 4. Environment Variables

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env`:

| Variable | Default / Example | Description |
| :--- | :--- | :--- |
| `PORT` | `5001` | Express server port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/darshanease` | MongoDB connection string |
| `JWT_SECRET` | `replace_with_a_strong_jwt_secret` | Secret key for signing JWT tokens |
| `JWT_EXPIRES_IN` | `7d` | JWT expiration duration |
| `CONVENIENCE_CHARGE_PERCENT` | `5` | Platform convenience fee percentage applied to bookings |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin for Vite client |
| `GEMINI_API_KEY` | `your_google_gemini_api_key` | Server-side Google Gemini API key for AI chatbot & helper tools |
| `GEMINI_MODEL` | `gemini-3.1-flash-lite` | Default Gemini text model (with automatic fallback chain) |
| `RAZORPAY_KEY_ID` | *(optional)* | Razorpay Test/Live Key ID (uses built-in Razorpay Test Sandbox modal if blank) |
| `RAZORPAY_KEY_SECRET` | *(optional)* | Razorpay Test/Live Key Secret for HMAC signature verification |
| `GOOGLE_MAPS_API_KEY` | *(optional)* | Server-side Google Places API (New) key for live temple map, directions & nearby places |

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:

| Variable | Default / Example | Description |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `http://localhost:5001/api` | Base URL for backend REST API |
| `VITE_ASSET_BASE_URL` | `http://localhost:5001` | Base URL for uploaded temple images |
| `VITE_SOCKET_URL` | `http://localhost:5001` | Socket.IO server URL for real-time chat & live updates |

---

## 5. Local Setup & Run Instructions

### Quick 1-Command Startup (Outside Antigravity)
Run the included standalone launcher script from the project root (automatically starts MongoDB in `.data/mongodb`, auto-seeds on first run, starts backend `5001`, and starts Vite frontend `5173`):
```bash
./start-darshanease.sh
```
*(Pass `./start-darshanease.sh --seed` anytime to reset/re-seed demo data.)*

### Manual Setup Prerequisites
- **Node.js** (v18+ recommended) & **npm**
- **MongoDB** running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas URI)

### Step 1: Start MongoDB
Ensure MongoDB is running locally (for example, via `mongod --dbpath /path/to/data` or Homebrew service).

### Step 2: Setup & Seed Backend
```bash
cd backend
cp .env.example .env   # Skip if .env already exists and is configured
npm install
npm run seed           # Seeds admin, organizers, devotees, temples, services & sample bookings
npm run dev            # Starts Express server on http://localhost:5001
```

### Step 3: Setup & Run Frontend
Open a second terminal:
```bash
cd frontend
cp .env.example .env   # Skip if .env already exists
npm install
npm run dev            # Starts Vite client on http://localhost:5173
```

Open **http://localhost:5173** in your browser.

---

## 6. Demo Credentials

The seed script populates **3 Administrators**, **6 Temple Organizers**, **8 Devotees**, **15 iconic temples**, **30 darshan services**, and **22 sample bookings** (all viewable directly on the `/login` page):

| Role | Email(s) | Password | Notes |
| :--- | :--- | :--- | :--- |
| **Administrator (3)** | `admin@darshanease.com`, `ops.admin@darshanease.com`, `support.admin@darshanease.com` | `Admin@123` | Seeded accounts (admins cannot self-register) |
| **Temple Organizer (6)** | `organizer@darshanease.com`, `devasthanam@darshanease.com`, `himalayandham@darshanease.com`, `coastalshrines@darshanease.com`, `dakshin@darshanease.com`, `shaktipeeth@darshanease.com` | `Organizer@123` | Each manages 2–3 regional temples |
| **Devotee Client (8)** | `devotee@darshanease.com`, `meera@darshanease.com`, `rohan@darshanease.com`, `ananya@darshanease.com`, `vikram@darshanease.com`, `kabir@darshanease.com`, `priya@darshanease.com`, `siddharth@darshanease.com` | `Devotee@123` | Pre-seeded with booking histories & QR PDF passes |

---

## 7. REST API Endpoints Reference

Base URL: `http://localhost:5001/api`

### Authentication
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new `devotee` or `organizer` |
| `POST` | `/api/auth/login` | Public | Authenticate user (any role) and receive JWT |
| `GET` | `/api/auth/me` | Protected | Fetch currently authenticated user's profile |

### Temples
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/temples` | Public | List all temples (supports `?search=` by name/location) |
| `GET` | `/api/temples/:id` | Public | Get temple details and active darshan categories |
| `GET` | `/api/temples/mine` | Organizer | List temples owned by authenticated organizer |
| `POST` | `/api/temples` | Organizer | Create temple profile with multi-image upload (`images`) |
| `PUT` | `/api/temples/:id` | Organizer | Update owned temple details and images (`PUT /api/temples` also supported) |

### Darshan Services
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/temples/:id/darshan` | Public | List darshan services (`Normal` / `VIP`) for a temple |
| `POST` | `/api/darshan` | Organizer | Create a darshan service for an owned temple |
| `PUT` | `/api/darshan/:id` | Organizer | Update darshan service price/description/status (`PUT /api/darshan` also supported) |

### Bookings & PDF Passes
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/bookings` | Devotee | Create darshan booking with server-calculated convenience fees |
| `GET` | `/api/bookings/my` | Devotee | List authenticated devotee's booking history |
| `GET` | `/api/bookings/:id` | Devotee | Fetch single booking owned by devotee |
| `GET` | `/api/bookings/:id/pdf` | Devotee | Download PDF confirmation with QR code for devotee's booking |
| `GET` | `/api/bookings/organizer` | Organizer | List bookings & aggregated per-temple revenue for owned temples |

### Administration
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/stats` | Admin | Platform-wide metrics using MongoDB aggregation pipelines |
| `GET` | `/api/admin/devotees` | Admin | List all registered devotees with booking stats |
| `GET` | `/api/admin/organizers` | Admin | List all registered organizers with temple counts |
| `GET` | `/api/admin/admins` | Admin | List all administrator accounts |
| `PUT` | `/api/admin/users/:id` | Admin | Update devotee or organizer profile details |
| `GET` | `/api/admin/temples` | Admin | List all temples across the platform |
| `GET` | `/api/admin/bookings` | Admin | List all bookings across the platform |
| `PUT` | `/api/admin/bookings/:id/status` | Admin | Update booking status (`Confirmed`, `Completed`, `Cancelled`) |
| `DELETE` | `/api/admin/temples/:id` | Admin | Delete temple record (when no booking records exist) |

### AI Assistant & Content Helpers
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/ai/chat` | Public / Optional JWT | Conversational AI chatbot (**DarshanSaathi**) grounded in live temple catalog & devotee bookings |
| `POST` | `/api/ai/generate-temple-content` | Organizer | Draft temple profile descriptions or darshan service inclusions with AI |
| `POST` | `/api/ai/visit-guide` | Public | Generate a tailored Pilgrim Visit Guide (best timing, Normal vs VIP, dress code, checklist) |

### Real-Time Messaging, Feedback & Utility APIs
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `WS` | `Socket.IO` (`join_room`, `send_message`, `typing`, `new_feedback`) | Public / JWT | Real-time pilgrim chat rooms, presence counts & live review updates |
| `GET` | `/api/messages` | Public | Fetch persisted chat messages for a room (`?room=general`) |
| `POST` | `/api/messages` | Public / JWT | Send & persist a chat message with live Socket.IO broadcast |
| `POST` | `/api/feedback` | Devotee | Submit rating (1–5) & review after completing a booking |
| `GET` | `/api/temples/:id/feedback` | Public | Get temple reviews & aggregated star ratings |
| `GET` | `/api/feedback/my` | Devotee | List devotee's submitted feedbacks |
| `GET` | `/api/temples/:id/availability` | Public | Estimate live slot capacity & crowd level (`?date=YYYY-MM-DD`) |
| `GET` | `/api/temples/:id/location-info` | Public | Fetch verified Google Places coordinates, map embed, directions & nearby essentials |
| `PATCH` | `/api/bookings/:id/cancel` | Devotee | Cancel own confirmed booking |
| `GET` | `/api/bookings/verify/:bookingId` | Organizer / Admin | Verify booking pass status at temple entry (non-PII for organizers) |
| `GET` | `/api/panchang` | Public | Daily auspicious Panchang, Muhurat timings & helpline details |
| `POST` | `/api/payments/create-order` | Devotee | Create a Razorpay payment order (live API or test sandbox) |
| `POST` | `/api/payments/verify-and-book` | Devotee | Verify Razorpay signature/payment and confirm booking |

---

## 8. Postman Collection
Import [DarshanEase.postman_collection.json](file:///Users/mohammadvaseem/Darshanease/postman/DarshanEase.postman_collection.json) into Postman. The login requests include test scripts that automatically populate `devoteeToken`, `organizerToken`, and `adminToken` collection variables.

---

## 9. Public Deployment (Shareable Link for Any Computer)

Included deployment configs: [render.yaml](file:///Users/mohammadvaseem/Darshanease/render.yaml), [frontend/vercel.json](file:///Users/mohammadvaseem/Darshanease/frontend/vercel.json), and [frontend/public/_redirects](file:///Users/mohammadvaseem/Darshanease/frontend/public/_redirects).

1. **MongoDB Atlas** (`https://cloud.mongodb.com`): Create a free `M0` cluster, allow network access (`0.0.0.0/0`), copy `MONGO_URI`, and seed it once from your terminal:
   ```bash
   MONGO_URI="mongodb+srv://<user>:<pass>@cluster.mongodb.net/darshanease" node backend/seeds/seed.js
   ```
2. **Backend (Node + Express + Socket.IO)** on **Render (`render.com`)**:
   - New Web Service → connect GitHub repo → Root Directory: `backend` → Build: `npm install` → Start: `node server.js`.
   - Set env vars: `MONGO_URI`, `JWT_SECRET`, `CONVENIENCE_CHARGE_PERCENT=5`, `CLIENT_URL` (your Vercel/frontend URL), `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.1-flash-lite`, `GOOGLE_MAPS_API_KEY` (and optional `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`).
3. **Frontend (React + Vite)** on **Vercel (`vercel.com`)** or **Render Static Site**:
   - Root Directory: `frontend` → Build: `npm run build` → Output: `dist`.
   - Set env vars pointing to your deployed backend URL:
     - `VITE_API_BASE_URL=https://<your-backend>.onrender.com/api`
     - `VITE_ASSET_BASE_URL=https://<your-backend>.onrender.com`
     - `VITE_SOCKET_URL=https://<your-backend>.onrender.com`

