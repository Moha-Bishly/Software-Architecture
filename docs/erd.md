# Task Flow — Entity-Relationship Diagram

```
┌──────────────────┐
│   companies      │
├──────────────────┤
│ id PK            │◄────────────────┐
│ name             │                 │
│ created_at       │                 │
└──────────────────┘                 │
        ▲                            │
        │ 1:N                        │
        │                            │
┌──────────────────┐                 │
│     users        │                 │
├──────────────────┤                 │
│ id PK            │◄────┐           │
│ name             │     │           │
│ email UK         │     │           │
│ password_hash    │     │ assignee  │
│ role             │     │           │
│ company_id FK NULL──┐  │           │
│ is_active        │  │  │           │
│ created_at       │  │  │           │
└──────────────────┘  │  │           │
                      │  │           │
                      ▼  │           │
                ┌──────────────────┐ │
                │    projects      │ │
                ├──────────────────┤ │
                │ id PK            │ │
                │ name             │ │
                │ description      │ │
                │ company_id FK    │─┤
                │ pm_id FK ────────┘ │
                │ status           │ │
                │ created_at       │ │
                └──────────────────┘ │
                          ▲          │
                          │ 1:N      │
                          │          │
                ┌──────────────────┐ │
                │      tasks       │ │
                ├──────────────────┤ │
                │ id PK            │ │
                │ title            │ │
                │ description      │ │
                │ status           │ │
                │ project_id FK    │ │
                │ assignee_id FK ──┘ │
                │ company_id FK    │─┤  (denormalised for fast tenant filter)
                │ due_date         │ │
                │ created_at       │ │
                │ updated_at       │ │
                └──────────────────┘ │
                                     │
                ┌──────────────────┐ │
                │ project_members  │ │
                ├──────────────────┤ │
                │ id PK            │ │
                │ project_id FK    │ │
                │ user_id FK       │ │
                │ company_id FK    │─┤
                │ joined_at        │ │
                │ UQ(project,user) │ │
                └──────────────────┘ │
                                     │
                ┌──────────────────┐ │
                │     invites      │ │
                ├──────────────────┤ │
                │ id PK            │ │
                │ from_user_id FK  │ │
                │ to_user_id FK    │ │
                │ company_id FK    │─┘
                │ project_id FK NL │
                │ role             │
                │ status           │
                │ sent_at          │
                │ responded_at     │
                └──────────────────┘
```

Notes:
- `users.company_id` is nullable: new self-registrations sit outside any
  tenant until they accept an invite.
- `tasks.company_id` and `project_members.company_id` are denormalised so
  every query can filter on a single indexed column without a join.
- Every FK that points into `companies` cascades on delete — removing a
  company tears down its entire workspace.
