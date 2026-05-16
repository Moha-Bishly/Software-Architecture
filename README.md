# Task Flow

Multi-tenant Task & Project Management Tool for a university Software
Architecture course.

- **Architecture style:** REST API.
- **Layering:** N-tier (Presentation → Control → Domain → Resource → Common).
- **Multi-tenancy:** every table includes `company_id`; every query filters on
  the `companyId` claim taken **only** from the JWT.
- **Auth:** JWT bearer tokens. Four-step security middleware (token →
  role → tenant → ownership) runs on every protected endpoint.

```
task-flow/
├── backend/   # FastAPI + SQLAlchemy + PostgreSQL
├── frontend/  # React + Vite + TypeScript + Tailwind
└── docs/      # SAD, 4+1 views, ERD, API reference
```

## Quick start

```bash
# 1. Backend
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
createdb taskflow
python seed.py --company "TechCorp" \
    --admin-name "John Admin" \
    --admin-email admin@techcorp.test \
    --admin-password "Str0ngPass!"
uvicorn app.main:app --reload --port 8000

# 2. Frontend (new terminal)
cd ../frontend
npm install
npm run dev   # → http://localhost:5173
```

See [`docs/architecture.md`](docs/architecture.md) for the SAD,
[`docs/4+1-views.md`](docs/4+1-views.md) for the RUP 4+1 view model, and
[`docs/api-reference.md`](docs/api-reference.md) for the API contract.
