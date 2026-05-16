# Task Flow — Frontend

React + Vite + TypeScript + Tailwind SPA that consumes the Task Flow REST API.

## Layout

```
src/
├── api/        # Thin fetch wrappers per role (auth, admin, pm, tm)
├── auth/       # AuthProvider + ProtectedRoute guard
├── components/ # Shared Layout, ErrorBanner
├── pages/
│   ├── LoginSplit.tsx     # Admin vs Normal User split UX
│   ├── LoginAdmin.tsx
│   ├── LoginUser.tsx
│   ├── Register.tsx
│   ├── WaitingDashboard.tsx
│   ├── admin/             # Admin workspace tools
│   ├── pm/                # PM-owned project views
│   └── member/            # Read-only TM dashboard
└── types/      # Shared types mirroring backend schemas
```

## Setup

```bash
cd frontend
npm install
npm run dev   # → http://localhost:5173 (proxies /api → http://localhost:8000)
```

The route guard (`ProtectedRoute`) is a UX layer only — authorization is
enforced server-side on every request (see `backend/app/control/middleware`).
