<<<<<<< Updated upstream
# ParikshaHub

Reliable distributed examination management platform built for the Algohire Software Engineer take-home assessment.

ParikshaHub provides candidate registration, examination applications, payments and fee waivers, centre and shift allocation, admit cards, attendance, answer-sheet processing, scoring, objections, refunds, merit lists and results.
=======
# ParikshaHub infrastructure

This repository contains the infrastructure foundation for the three-service platform. Business features are intentionally outside this setup task.

## Development setup

Requires Node 22+, Docker Compose, and npm. Copy `.env.example` to `.env`, then start dependencies with `docker compose up -d`. Existing named volumes are persistent and are not reset by this command. The services listen on application `4101`, exam `4102`, and assessment `4103`.

Run `npm run dev` for all services. Each service validates required infrastructure configuration before opening its port. `/health` is liveness; `/ready` checks PostgreSQL and RabbitMQ.

## Architecture

Each service owns a Prisma PostgreSQL database and uses the transactional outbox. The shared relay publishes durable events with publisher confirms, leases rows, retries with exponential backoff, and records failures. The shared consumer runtime validates envelopes and invokes `processInboxEvent` in the same transaction as the handler, making delivery idempotent. Failed deliveries use three delayed retry queues and a durable DLQ.

Redis and Silo/MinIO-compatible object storage are local persistent dependencies. Shared storage helpers ensure the configured bucket exists and provide upload/download operations.

## Commands

`npm run typecheck`, `npm run build`, `npm test`, `npm run verify:rabbitmq`, and `npm run test:integration` (the latter requires running dependencies and is intentionally separate from unit tests).

Apply only new Prisma migrations with the relevant service's Prisma command. Do not delete volumes or edit applied migrations.

## Troubleshooting

If readiness is 503, inspect `docker compose ps` and `docker compose logs postgres redis rabbitmq minio`. Check `.env` ports (5434, 6380, 5673, 9000), credentials, and that no unrelated process owns 4101–4103. RabbitMQ management is at `http://localhost:15673`; Silo/MinIO console is at `http://localhost:9001`.

## Application Service API

The application service runs on port 4101. Register with `POST /auth/register`, authenticate with `POST /auth/login`, rotate credentials with `POST /auth/refresh`, and use the returned bearer access token for candidate and application routes. Applications move from draft to payment-pending via `POST /applications/:id/submit`; initiate the fixed ₹500 fee with `POST /applications/:id/payments` and a unique `idempotencyKey`. The payment simulator runs on port 4201 and accepts `POST /payments/:paymentId/simulate` with `status`, `delayMs`, `duplicates`, and `retries`. Waivers use `POST /applications/:id/waiver` and require annual income at or below ₹250,000. Refunds use `POST /payments/:id/refund` and are exactly-once by refund reference.

## Exam Service API

The exam service runs on port 4102. Administrative requests require `x-admin-role: admin` and create districts, centres, schedules, and shifts through `/admin/districts`, `/admin/centres`, `/admin/schedules`, and `/admin/shifts`. Eligible `payment.succeeded` and `application.waived` events are consumed idempotently from RabbitMQ, allocated deterministically, and published as seat events. Administrators issue cards with `/admin/allocations/:id/admit-card`; QR attendance is recorded at `/attendance/verify` with an offline `source` and client `syncKey`. Candidate access uses the Application Service bearer token for `/allocation/me` and `/admit-cards/me`.
## Assessment Service API

The assessment service runs on port 4103. Candidates upload answer data with `POST /answer-sheets`; SHA-256 checksums, duplicate candidate/shift prevention, and S3-compatible object storage are enforced. Administrators create and finalize versioned answer keys with `/admin/answer-keys`, process scans with `/admin/answer-sheets/:id/scan`, score with `/admin/answer-sheets/:id/score`, review objections with `/admin/objections/:id/review`, and create/publish numbered revisions with `/admin/publications` and `/admin/publications/:id/publish`. Assessment consumers use Inbox idempotency on `assessment.events`; published results are available through `/results/me`.

## Web application

The React/Vite frontend is in `apps/web`. Copy the `VITE_*` API variables from `.env.example`, then run `npm run dev --workspace=@parikshahub/apps-web`. The candidate portal covers authentication, applications, allocation, admit cards, answer-sheet upload and results. The admin console covers connected centre and assessment operations. Build with `npm run build --workspace=@parikshahub/apps-web`.
>>>>>>> Stashed changes
