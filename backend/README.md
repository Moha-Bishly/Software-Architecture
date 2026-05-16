# Task Flow — Backend

FastAPI + SQLAlchemy + PostgreSQL implementation, organised as a strict N-tier
architecture (see `/docs/architecture.md`).

## Layer map

```
app/
├── presentation/   # Pydantic DTOs (request/response schemas)
├── control/        # FastAPI routers + auth/role middleware
├── domain/         # Business logic services
├── resource/       # SQLAlchemy ORM + repositories
└── common/         # Config, JWT, password hashing, exceptions, enums
```

A request flows top-down through these layers; data flows back up.

## Setup

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env       # then edit DATABASE_URL and JWT_SECRET
createdb taskflow          # or use your existing Postgres instance
python seed.py --company "TechCorp" \
    --admin-name "John Admin" \
    --admin-email admin@techcorp.test \
    --admin-password "Str0ngPass!"
uvicorn app.main:app --reload --port 8000
```

Swagger UI is available at `http://localhost:8000/docs`.

## Security pipeline

Every protected endpoint runs the four-step check from §9 of the spec:

1. JWT validity & expiry  → 401
2. Role permitted for the endpoint → 403
3. Resource belongs to the JWT's `companyId` → 403
4. PM ownership check (when applicable) → 403

Steps 1–2 live in `app/control/middleware/auth_middleware.py`; steps 3–4 are
enforced inside the Domain services so the tenant/ownership invariant cannot
be bypassed by adding a new route.
