# Task Flow — REST API Reference

Base URL in dev: `http://localhost:8000` (or `/api` through the Vite proxy).

All protected endpoints require `Authorization: Bearer <jwt>`. The four-step
security pipeline (see `architecture.md` §4) runs for every protected request.

Error responses share this shape:

```json
{ "error": { "code": "forbidden", "message": "..." } }
```

| Code              | HTTP |
|-------------------|------|
| `unauthorized`    | 401  |
| `forbidden`       | 403  |
| `not_found`       | 404  |
| `conflict`        | 409  |
| `validation_error`| 422  |

---

## Authentication — `/auth`

| Method | Path             | Access  | Body                                        | Returns |
|--------|------------------|---------|---------------------------------------------|---------|
| POST   | `/auth/register` | Anyone  | `{ name, email, password }`                 | AuthResponse |
| POST   | `/auth/login`    | Anyone  | `{ email, password }`                       | AuthResponse |
| POST   | `/auth/logout`   | Any auth| —                                           | 204 |
| GET    | `/auth/me`       | Any auth| —                                           | AuthResponse (token field empty) |

`AuthResponse`: `{ token, userId, email, role, companyId, name }`

---

## Admin — `/admin/*` (role=Admin)

### Users
| Method | Path | Body | Notes |
|---|---|---|---|
| GET | `/admin/users` | — | Users in caller's tenant |
| GET | `/admin/users/search?email=` | — | `{ status, user? }` |
| PATCH | `/admin/users/{id}/role` | `{ role }` | Cannot set to `Admin` |
| PATCH | `/admin/users/{id}/deactivate` | — | |
| DELETE | `/admin/users/{id}` | — | Removes from workspace |

### Projects
| Method | Path | Body |
|---|---|---|
| GET | `/admin/projects` | — |
| POST | `/admin/projects` | `{ name, description?, pmId }` |
| DELETE | `/admin/projects/{id}` | — |
| PATCH | `/admin/projects/{id}/archive` | — |
| PATCH | `/admin/projects/{id}/reassign` | `{ pmId }` |

### Invites
| Method | Path | Body |
|---|---|---|
| POST | `/admin/invites` | `{ email, role, projectId? }` |
| GET | `/admin/invites` | — |
| DELETE | `/admin/invites/{id}` | — |

### Reports
| Method | Path |
|---|---|
| GET | `/admin/reports` |

---

## Project Manager — `/projects`, `/pm`, `/tasks`

`/projects` and `/users/search` accept either Admin or PM. PM-specific
authorisation (own project, no role choice on invites) is enforced inside
the domain services.

### Projects
| Method | Path | Body | Notes |
|---|---|---|---|
| GET | `/projects` | — | Admin sees all; PM sees owned; TM sees joined |
| POST | `/projects` | `{ name, description? }` | PM becomes owner; Admin must pass `pmId` |
| GET | `/projects/{id}` | — | |
| GET | `/projects/{id}/tasks` | — | |
| POST | `/projects/{id}/tasks` | `{ title, description?, assigneeId?, dueDate? }` |
| GET | `/projects/{id}/members` | — | |
| DELETE | `/projects/{id}/members/{userId}` | — | |
| GET | `/projects/{id}/progress` | — | `{ total, done, inProgress, completion }` |

### PM invites
| Method | Path | Body |
|---|---|---|
| POST | `/pm/invites` | `{ email, projectId }` |
| DELETE | `/pm/invites/{id}` | — |

### Tasks
| Method | Path | Body |
|---|---|---|
| PATCH | `/tasks/{id}` | `{ title?, description?, status?, assigneeId?, dueDate? }` |
| DELETE | `/tasks/{id}` | — |
| PATCH | `/tasks/{id}/status` | `{ status }` |

---

## Team Member — `/my`, `/invites`

| Method | Path | Body | Notes |
|---|---|---|---|
| GET | `/my/tasks` | — | Tasks assigned to caller |
| GET | `/my/projects` | — | Projects caller belongs to |
| GET | `/invites/my` | — | Pending invites for caller |
| PATCH | `/invites/{id}/accept` | — | Sets `companyId` + role |
| PATCH | `/invites/{id}/reject` | — | |

---

## Response models

### Project
```json
{
  "id": 1,
  "name": "Website Redesign",
  "description": null,
  "pmId": 7,
  "companyId": 3,
  "status": "Active",
  "createdAt": "2025-01-15T09:00:00Z"
}
```

### Task
```json
{
  "id": 42,
  "title": "Write landing copy",
  "description": null,
  "status": "InProgress",
  "projectId": 1,
  "assigneeId": 12,
  "companyId": 3,
  "dueDate": null,
  "createdAt": "...",
  "updatedAt": "..."
}
```

### Invite
```json
{
  "id": 9,
  "fromUserId": 2,
  "toUserId": 12,
  "companyId": 3,
  "projectId": 1,
  "role": "TeamMember",
  "status": "Pending",
  "sentAt": "...",
  "respondedAt": null
}
```
