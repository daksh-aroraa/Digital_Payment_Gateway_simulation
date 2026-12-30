# FINNOVA – Digital Payment Gateway Simulation

**FINNOVA** is a full-stack academic simulation of a digital payment gateway built with **React + Vite + Tailwind CSS + Recharts**, **FastAPI + SQLAlchemy + Pydantic + Argon2 + JWT**, and **PostgreSQL**.

> **Academic Simulation Notice:** FINNOVA is strictly for educational demonstration. It does **not** process real payments, connect to banking/UPI/card networks, or request real UPI PINs, card numbers, CVVs, or banking credentials.

## Team

- **Team Name:** Finova
- **Members:**
  - Daksh Arora
  - Anubhav Sharma

## Project Status

**Status:** Implemented & Verified (Full-Stack Application Complete)

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, Tailwind CSS, Axios, React Router v6, Lucide React, Recharts |
| **Backend** | Python 3.12, FastAPI, SQLAlchemy 2.x, Pydantic v2, PyJWT, Argon2 (`argon2-cffi`), Uvicorn |
| **Database** | PostgreSQL 16 (with `Decimal`/`Numeric(12,2)` for monetary amounts) |

---

## Project Structure

```text
sedp_exp/
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI entrypoint, CORS, health check, router registration
│   │   ├── core/                    # Config (.env), DB session, Argon2/JWT security, RBAC deps
│   │   ├── models/                  # SQLAlchemy ORM models (User, Merchant, Transaction)
│   │   ├── auth/                    # /auth/register, /auth/login, /auth/me
│   │   ├── users/                   # /users (admin-only directory)
│   │   ├── merchants/               # /merchants, /merchants/me
│   │   ├── payments/                # Configurable payment simulator & safe reference formatter
│   │   ├── fraud_detection/         # Rule-based fraud scoring engine (0-100, LOW/MEDIUM/HIGH)
│   │   ├── transactions/            # /transactions/payment, /transactions, /transactions/{id}
│   │   ├── dashboards/              # /dashboard/customer, /dashboard/merchant, /dashboard/admin
│   │   └── analytics/               # /analytics/overview, /transactions, /payment-methods
│   ├── scripts/
│   │   ├── init_db.py               # Creates PostgreSQL tables
│   │   └── seed.py                  # Idempotent demo seed (admin, customers, merchants, 32 txns)
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/client.js            # Axios client with JWT interceptor & error helper
│   │   ├── context/AuthContext.jsx  # Authentication state & /auth/me hydration
│   │   ├── components/              # Layout, BrandLogo, StatCard, StatusBadge, Table, Modal, Guards
│   │   ├── pages/                   # Landing, Login, Register, Customer, Pay, History, Merchant, Admin
│   │   └── utils/format.js          # INR currency & date formatters
│   ├── package.json
│   └── .env.example
└── README.md
```

---

## Demo Login Credentials

Seeded automatically by `backend/scripts/seed.py`:

| Role | Name / Business | Email | Password |
| --- | --- | --- | --- |
| **Administrator** | Ananya Verma | `admin@finnova.edu` | `Admin@Finnova2026` |
| **Customer** | Aarav Sharma | `customer@finnova.edu` | `Customer@2026` |
| **Merchant** | NovaMart Electronics | `merchant@finnova.edu` | `Merchant@2026` |

Additional seeded customers: `priya.nair@finnova.edu`, `rohan.mehta@finnova.edu`, `sneha.k@finnova.edu` (password: `Customer@2026`).  
Additional seeded merchants: `campusbrew@finnova.edu`, `edubooks@finnova.edu`, `swifttransit@finnova.edu`, `cloudgrid@finnova.edu` (password: `Merchant@2026`).

---

## Local Setup & Execution

### 1. Environment Configuration

Copy the example environment files (already configured locally if set up in this workspace):

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Update `DATABASE_URL` and `JWT_SECRET_KEY` in `backend/.env` as needed.

### 2. PostgreSQL Setup

Make sure PostgreSQL is running and contains the `finnova_db` database.

- **If using the local conda `finnova` environment created on this Mac:**
  ```bash
  conda activate finnova
  pg_ctl -D .pgdata -l .pgdata/postgres.log -o "-k /tmp -p 5432" start
  ```
- **If using a standard system PostgreSQL installation:**
  ```sql
  CREATE ROLE finnova WITH LOGIN PASSWORD 'your_password' CREATEDB;
  CREATE DATABASE finnova_db OWNER finnova;
  ```
  Update `DATABASE_URL` in `backend/.env` to match.

### 3. Backend Setup & Run

```bash
cd backend
conda activate finnova              # or activate your Python 3.10+ venv
pip install -r requirements.txt
python scripts/init_db.py           # Create tables (optional; seed.py also ensures tables exist)
python scripts/seed.py              # Seed demo admin, customers, merchants, and 32 transactions
uvicorn app.main:app --reload       # Starts API at http://localhost:8000
```

Interactive Swagger API documentation is available at: `http://localhost:8000/docs`  
Health & database check: `http://localhost:8000/health`

### 4. Frontend Setup & Run

In a second terminal:

```bash
cd frontend
conda activate finnova              # provides Node.js 22 & npm on this machine
npm install
npm run dev                         # Starts UI at http://localhost:5173
```

---

## Rule-Based Fraud Detection Rules

Every simulated payment passes through `backend/app/fraud_detection/engine.py` before settlement:

| Rule | Condition | Score Added |
| --- | --- | --- |
| Very High Amount | `amount >= ₹75,000` | `+45` |
| High Amount | `amount >= ₹25,000` | `+25` |
| Rapid Succession | Previous transaction `< 60 seconds` ago | `+25` |
| High Velocity Burst | `>= 4` transactions in `5 minutes` (`3` adds `+15`) | `+30` |
| Repeated Failures | `>= 2` failed attempts in `15 minutes` (`1` adds `+10`) | `+25` |

Risk classification (score clamped `0–100`):
- **LOW RISK**: `0 – 29`
- **MEDIUM RISK**: `30 – 59`
- **HIGH RISK**: `60 – 100`

Thresholds and simulator probabilities (`SIMULATION_SUCCESS_RATE`, `SIMULATION_PENDING_RATE`, `SIMULATION_FAILED_RATE`) are configurable via `backend/.env`.

---

## Key REST API Endpoints

| Area | Method & Endpoint | Access |
| --- | --- | --- |
| Auth | `POST /auth/register` | Public (customer/merchant only) |
| Auth | `POST /auth/login` | Public |
| Auth | `GET /auth/me` | Authenticated |
| Users | `GET /users` | Admin only |
| Merchants | `GET /merchants`, `GET /merchants/me` | Authenticated / Merchant |
| Payments | `POST /transactions/payment` | Customer only |
| Transactions | `GET /transactions`, `GET /transactions/{transaction_id}` | Role-scoped |
| Dashboards | `GET /dashboard/customer`, `/merchant`, `/admin` | Role-enforced |
| Analytics | `GET /analytics/overview`, `/transactions`, `/payment-methods` | Role-scoped |

---

## Notes & Known Limitations

- Payment outcomes are generated by controlled probabilities rather than an external payment gateway.
- Refund management, QR payments, PDF receipts, email/SMS alerts, and password reset flows are intentionally out of scope for this academic simulation.
- For production use beyond a college practical, rotate `JWT_SECRET_KEY`, enforce HTTPS, configure strict CORS origins, and use Alembic migrations instead of `create_all`.
