# Task Flow — RUP 4+1 View Model

## Logical View — what the system is made of

The system is decomposed into four backend layers plus a frontend SPA.

```
                    ┌─────────────────┐
                    │  Common (utils, │
                    │  JWT, config)   │
                    └────────▲────────┘
                             │ used by all
   Presentation ──► Control ──► Domain ──► Resource ──► Database
   (Pydantic)       (FastAPI)   (services)  (SQLAlchemy)
```

Key domain entities:

- **Company** — tenant root.
- **User** — `role ∈ {Admin, PM, TeamMember}`; `company_id` nullable until invited.
- **Project** — owned by a single PM, scoped to a company.
- **Task** — belongs to a project, has an optional assignee, denormalises `company_id`.
- **ProjectMember** — N:N link between users and projects.
- **Invite** — internal notification; `Admin` invites choose role, `PM`
  invites always offer `TeamMember`.

## Process View — runtime interactions

A typical request follows this chain:

```
Browser ── HTTPS ──► FastAPI ── auth middleware (JWT + DB)
                          │
                          ├── role gate (allowed list)
                          │
                          ▼
                     Domain service
                          │
                          ├── tenant check (company_id == jwt.companyId)
                          ├── ownership check (PM owns project, TM owns task)
                          ▼
                     Repository
                          │
                          ▼
                     PostgreSQL
```

Key flows from the spec (each maps to an integration test):

1. **Create Project** — Admin → `/admin/projects` → `ProjectService.create`.
2. **Invite PM** — Admin → `/admin/invites` → recipient → `/invites/:id/accept`.
3. **Invite TM** — PM → `/pm/invites` → recipient → `/invites/:id/accept`.
4. **Assign Task** — PM → `/projects/:id/tasks` (assigneeId).
5. **Update Status** — TM → `PATCH /tasks/:id/status`.
6. **Track Progress** — PM → `GET /projects/:id/progress`.

## Development View — source modules

```
backend/app/
├── presentation/schemas/  # 5 DTO modules
├── control/
│   ├── middleware/        # auth + error handlers
│   └── routes/            # auth, admin, projects, tasks, tm
├── domain/
│   └── services/          # auth, user, project, task, invite
├── resource/
│   ├── orm/               # 6 SQLAlchemy models
│   └── repositories/      # 6 repositories
└── common/                # config, security, exceptions, constants

frontend/src/
├── api/                   # per-role HTTP wrappers
├── auth/                  # context + guard
├── components/            # Layout, ErrorBanner
└── pages/                 # LoginSplit + Admin/PM/Member screens
```

## Physical View — deployment

```
┌────────────┐   HTTPS   ┌──────────────┐   TCP/5432   ┌─────────────┐
│  Browser   │ ────────► │  FastAPI app │ ───────────► │ PostgreSQL  │
│  (Vite/    │           │  uvicorn :8000│              │             │
│   React)   │           └──────────────┘              └─────────────┘
└────────────┘
      │
      └── built bundle served by any static host (Nginx, Vercel, S3+CF…)
```

In dev, Vite at `:5173` proxies `/api/*` to the FastAPI app at `:8000`.

## Scenarios (the "+1")

### Scenario 1 — PM creates and assigns a task

1. PM logs in via `/login/user` → token contains role=PM.
2. PM opens `/pm/projects/:id`.
3. PM submits the "new task" form → `POST /projects/:id/tasks`.
4. Middleware: JWT OK → role allowed (Admin/PM) → service loads project,
   verifies `project.pm_id == jwt.userId`, validates assignee membership.
5. Task is persisted with `company_id` taken from the PM's JWT.

### Scenario 2 — TM updates a task they don't own (attack)

1. TM A inspects the DOM, finds a task assigned to TM B.
2. TM A sends `PATCH /tasks/<B-task>/status`.
3. Middleware: JWT OK → role allowed → service loads the task filtered by
   `company_id == jwt.companyId` (passes — same tenant) → checks
   `task.assignee_id == jwt.userId` (fails) → 403 `ForbiddenError`.

### Scenario 3 — Cross-tenant access (attack)

1. Admin of CompanyA crafts `GET /admin/projects/<projectId-from-CompanyB>`.
2. Middleware decodes JWT (companyId = A) and calls the service.
3. Service uses `get_in_company(project_id, company_id=A)` → returns None
   because that project's `company_id` is B → 404 `NotFoundError` (we choose
   not to leak the existence of cross-tenant rows).
