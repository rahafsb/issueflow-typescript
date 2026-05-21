# AI Interaction History – IssueFlow Backend

## Tool used

This project was built **iteratively using [Cursor](https://cursor.com)** (AI-assisted IDE with agent mode). Each phase used structured prompts against the homework README requirements and the existing NestJS skeleton.

## Prompt progression

### Phase 1: User management and authentication

**Goals:** PostgreSQL via Docker, TypeORM, User entity, migrations, Users CRUD, JWT auth.

**Key prompts / outcomes:**

- Inspect skeleton and `package.json`; configure TypeORM with `compose.yml` credentials.
- User entity (`username`, `email`, `fullName`, `role`, `password` with bcrypt).
- Auth module: `POST /auth/login`, `POST /auth/logout` (token denylist), `GET /auth/me`.
- Global `JwtAuthGuard` and `RolesGuard` with `@Public()` and `@Roles()` decorators.

---

### Phase 2: Core projects and tickets (state machine)

**Goals:** Project and Ticket entities, full CRUD, ticket business rules.

**Key prompts / outcomes:**

- Project entity with `ownerId` and timestamps.
- Ticket entity with status/priority/type enums, optional `assigneeId` and `dueDate`.
- Status state machine: forward-only transitions (`TODO` → `IN_PROGRESS` → `IN_REVIEW` → `DONE`).
- `DONE` tickets cannot be updated.
- Optimistic locking via `@VersionColumn` on tickets.

---

### Phase 3: Comments, mentions, and audit logs

**Goals:** Comment CRUD, `@username` mentions, append-only audit trail.

**Key prompts / outcomes:**

- Comment entity with optimistic locking.
- Parse `@username` (case-insensitive), persist `comment_mentions`, refresh on update.
- `GET /users/:userId/mentions` with pagination.
- `AuditLog` entity; log USER vs SYSTEM actions for Users, Projects, Tickets, Comments.
- `GET /audit-logs` with filters (`entityType`, `entityId`, `action`, `actor`, `actorId`).

---

### Phase 4: Advanced ticket logic and admin features

**Goals:** Dependencies, soft delete, auto-assignment, escalation.

**Key prompts / outcomes:**

- Ticket dependencies: same project, no cycles, block `DONE` if blockers unresolved.
- Soft delete for projects/tickets; ADMIN-only list/restore endpoints.
- Auto-assign to least-loaded `DEVELOPER` in project; `AUTO_ASSIGN` audit entries.
- `GET /projects/:projectId/workload`.
- Overdue escalation (`POST /tickets/escalate`), `is_overdue` flag, manual priority reset.

**Infrastructure fix:** Docker Postgres published on port **5433** to avoid local PostgreSQL conflicts; `.env` + `dotenv` for migrations.

---

### Phase 5: Attachments and CSV import/export

**Goals:** File uploads, ticket CSV export/import.

**Key prompts / outcomes:**

- Attachment entity; `POST /tickets/:ticketId/attachments` (10 MB, allowed MIME types).
- `GET /tickets/export?projectId=` (quoted CSV via `csv-stringify`).
- `POST /tickets/import` with `{ created, failed, errors }` summary (`csv-parse`).

---

### Phase 6: Tests and submission docs (final)

**Goals:** Business-logic tests, `run.md`, `prompts.md`.

**Key prompts / outcomes:**

- Jest unit tests for DONE immutability, status transitions, dependency blocking, auto-assignment, optimistic locking (409 Conflict).
- Deployment guide and this AI interaction log.

## How Cursor was used effectively

1. **README-driven development** – Each phase mapped to README API tables.
2. **Incremental migrations** – One migration per schema change; `npm run migration:run` after each phase.
3. **Consistent patterns** – DTOs with `class-validator`, mappers for API responses, audit logging on mutations.
4. **Targeted verification** – Build + test runs after major changes.

## Representative prompt examples

> "Based on the requirements, configure TypeORM with PostgreSQL, create the User entity and Users module with class-validator."

> "Implement Authentication layer with JWT, bcrypt, JwtAuthGuard, and RolesGuard."

> "Build Project and Ticket management with forward-only status state machine and optimistic locking."

> "Implement Comment Management, @Mention mechanism, and Audit Log system."

> "Implement Advanced Ticket Logic: dependencies, soft delete, auto-assignment, escalation."

> "Implement Attachment Management and Ticket Export/Import."

> "Write business logic tests and generate run.md and prompts.md for submission."

## Notes

- AI generated the majority of boilerplate; human review adjusted port configuration (5433) and route ordering for NestJS controllers.
- All endpoints remain behind JWT unless marked `@Public()`.
