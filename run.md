# IssueFlow – Setup and Run Guide

This guide explains how to install, configure, and run the IssueFlow backend locally.

## Prerequisites

- **Node.js** 18+ and **npm**
- **Docker Desktop** (for PostgreSQL via Docker Compose)

## 1. Install dependencies

From the project root:

```bash
npm install
```

## 2. Environment configuration

Copy the example environment file and adjust if needed:

```bash
copy .env.example .env
```

On Linux/macOS:

```bash
cp .env.example .env
```

Default database settings (aligned with `compose.yml`):

| Variable | Default | Notes |
|----------|---------|--------|
| `POSTGRES_HOST` | `localhost` | |
| `POSTGRES_PORT` | `5433` | Host port **5433** avoids conflict with a local PostgreSQL on 5432 |
| `POSTGRES_USER` | `issueflow` | |
| `POSTGRES_PASSWORD` | `issueflow` | |
| `POSTGRES_DB` | `issueflow` | |

Also set `JWT_SECRET` for authentication.

## 3. Start the database

```bash
docker compose up -d
```

Verify the container is running:

```bash
docker compose ps
```

You should see port mapping `0.0.0.0:5433->5432/tcp`.

## 4. Run database migrations

```bash
npm run migration:run
```

This starts Docker (if not already up) and applies all TypeORM migrations.

Other migration commands:

```bash
npm run migration:show    # list migration status
npm run migration:revert  # revert last migration
```

## 5. Build the project

```bash
npm run build
```

## 6. Run the application

**Development (watch mode):**

```bash
npm run start:dev
```

The API listens on **http://localhost:3000**.

**Production build:**

```bash
npm run start:prod
```

## 7. Run automated tests

**Unit tests (business logic and controllers):**

```bash
npm run test
```

**End-to-end tests:**

```bash
npm run test:e2e
```

**Test coverage:**

```bash
npm run test:cov
```

## Quick start checklist

```bash
npm install
copy .env.example .env
docker compose up -d
npm run migration:run
npm run start:dev
```

In another terminal:

```bash
npm run test
```

## API entry points

| Endpoint | Description |
|----------|-------------|
| `GET /` | Health message (public) |
| `POST /auth/login` | Obtain JWT (public) |
| `GET /auth/me` | Current user (authenticated) |

All other routes require `Authorization: Bearer <token>`.

## Troubleshooting

**Migration fails with “password authentication failed”**

- Ensure Docker Postgres is running on port **5433**.
- Confirm `.env` matches `compose.yml` credentials.
- Stop a conflicting local PostgreSQL on port 5432, or keep using port 5433.

**File uploads**

- Attachments are stored under `uploads/attachments/` (created automatically).
