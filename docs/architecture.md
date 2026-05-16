# Task Flow — Software Architecture Document

## 1. Architecture style

REST API. The backend exposes a stateless HTTP/JSON interface; the frontend
is a single-page application that consumes that interface.

## 2. N-Tier layering (Responsibility Model)

```
┌────────────────────────────────────────────────────────┐
│ Presentation Layer  (app/presentation/schemas/*)        │
│ — Pydantic DTOs: request/response shape only.           │
├────────────────────────────────────────────────────────┤
│ Control Layer       (app/control/{routes,middleware}/*) │
│ — FastAPI routers, JWT auth middleware, role gates,     │
│   exception → HTTP translation.                         │
├────────────────────────────────────────────────────────┤
│ Domain Layer        (app/domain/services/*)             │
│ — Business logic, authorization decisions, validation.  │
├────────────────────────────────────────────────────────┤
│ Resource Layer      (app/resource/{orm,repositories}/*) │
│ — SQLAlchemy ORM, repositories (data access).           │
└────────────────────────────────────────────────────────┘
                  Common (app/common/*)
   Config · Security (JWT, bcrypt) · Enums · Exceptions
```

Dependency rule: each layer depends only on the layers below it and on
Common. The Resource layer has no knowledge of HTTP. The Domain layer has
no knowledge of FastAPI or Pydantic. The Control layer never touches the
ORM directly — it always goes through a Domain service.

## 3. Multi-tenant isolation

- Every business table carries a non-null `company_id` (`companies`, `users`,
  `projects`, `tasks`, `project_members`, `invites`). `users.company_id` is
  nullable because new self-registrations live without a tenant until they
  accept an invite.
- The authenticated user's `company_id` is taken **only** from the JWT
  (which is itself re-validated against the DB on every request). It is
  never read from request bodies, query strings, or path parameters.
- Every repository read method that returns rows exposes a `company_id`
  filter so the Domain layer can enforce tenant isolation.

## 4. Security pipeline (per request)

| # | Check                                                | Failure |
|---|------------------------------------------------------|---------|
| 1 | JWT signature + expiry valid                         | 401     |
| 2 | Caller's role is permitted on this endpoint          | 403     |
| 3 | Resource's `company_id` matches JWT's `companyId`    | 403     |
| 4 | For PM actions, PM owns the project                  | 403     |

- Steps 1–2 are reusable FastAPI dependencies in
  [`auth_middleware.py`](../backend/app/control/middleware/auth_middleware.py).
- Steps 3–4 live in the Domain services so they cannot be skipped by adding
  a new route. They raise `ForbiddenError`, which the central exception
  handler in [`error_handlers.py`](../backend/app/control/middleware/error_handlers.py)
  translates to HTTP 403.
- The JWT is treated as a hint, never as ground truth: `get_current_principal`
  re-reads `role`, `company_id`, and `is_active` from the database on every
  request. Stolen or stale tokens cannot grant rights the user no longer has.

## 5. Anti-privilege-escalation invariants

- `/auth/register` always sets `role = TeamMember` and `company_id = NULL`,
  ignoring any client-supplied values.
- `PATCH /admin/users/{id}/role` rejects any request that would set the
  role to `Admin` (one Admin per company, seeded only).
- Admin cannot change their own role through the standard endpoint.
- PM invites are server-enforced to always offer `role = TeamMember` for
  the PM's own project; the client payload role is ignored.
- TM `PATCH /tasks/{id}/status` requires `task.assignee_id == jwt.userId`.

## 6. Frontend role-based routing

`AuthContext` stores the authenticated user and computes the home route from
the role:

| Role        | Home                |
|-------------|---------------------|
| Admin       | `/admin/dashboard`  |
| PM          | `/pm/dashboard`     |
| TeamMember (no company) | `/waiting`     |
| TeamMember (in company) | `/member/dashboard` |

`ProtectedRoute` is a UX guard only — bypassing it does not bypass the
backend security pipeline.

## 7. Repository layout

```
task-flow/
├── backend/   # FastAPI, SQLAlchemy, Postgres
├── frontend/  # React + Vite + TS + Tailwind SPA
└── docs/      # This file + 4+1 views + API reference
```
