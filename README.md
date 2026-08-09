# Business Automation Demo

A small REST API that demonstrates automation registration, execution tracking,
and idempotent execution requests. Executions are simulated locally and move
immediately through `PENDING`, `RUNNING`, and `SUCCESS`; no external processes
or third-party services are called.

## Architecture

The project intentionally uses a simple structure:

```text
src/
  modules/
    automations/routes.ts
    executions/routes.ts
  shared/
    errors.ts
    prisma.ts
  server.ts
prisma/
  migrations/
  schema.prisma
```

Express routes contain the small demonstration workflow, Zod validates request
input, and Prisma persists data in PostgreSQL. A database unique constraint on
`automationId` and `idempotencyKey` prevents duplicate executions.

## Technologies

- Node.js 20
- TypeScript
- Express 5
- Zod
- Prisma 7
- PostgreSQL 16
- Docker Compose

## Running locally

Requirements: Node.js 20, npm, Docker, and Docker Compose.

```bash
npm install
cp .env.example .env
docker compose up -d
npx prisma migrate dev
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

The API listens on `http://localhost:3000`. PostgreSQL runs in Docker and is
published on host port `5435` to avoid common local PostgreSQL ports. The
development credentials in `.env.example` are intended only for this local
portfolio demo.

Useful commands:

```bash
npm run build
npm start
npm run prisma:validate
npm run prisma:generate
npm run prisma:migrate
```

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/health` | Check API health |
| `POST` | `/automations` | Create an automation |
| `GET` | `/automations` | List automations |
| `GET` | `/automations/:id` | Get an automation and its executions |
| `POST` | `/automations/:id/execute` | Simulate an execution |
| `GET` | `/executions` | List executions |
| `GET` | `/executions/:id` | Get an execution |

Missing resources return `404`, invalid input returns `400`, and unexpected
errors return `500`.

## Request examples

Check health:

```bash
curl http://localhost:3000/health
```

Create an automation:

```bash
curl -X POST http://localhost:3000/automations \
  -H "Content-Type: application/json" \
  -d '{"name":"Example Automation","description":"Portfolio demo automation"}'
```

Use the returned automation `id` to request an execution:

```bash
curl -X POST http://localhost:3000/automations/AUTOMATION_ID/execute \
  -H "Idempotency-Key: portfolio-demo-001"
```

Repeating that request with the same automation ID and `Idempotency-Key`
returns the existing execution instead of creating another one. Omitting the
header creates a new execution with a server-generated key.

List execution history:

```bash
curl http://localhost:3000/executions
```

## Scope and privacy

This repository is a standalone portfolio demonstration project.
It does not contain proprietary code or business rules from commercial
or private systems.
