# User Activity Tracker

High-traffic User Activity Tracking System built with Node.js, Fastify, Redis, and PostgreSQL.

## Architecture

- **Framework**: Fastify (Low overhead, high performance)
- **Database**: PostgreSQL (Structured data, scalable)
- **Cache/Queue**: Redis (Rate limiting, hot storage, buffering)
- **ORM**: Prisma (Type-safe database access)

## Setup

1.  Copy `.env.example` to `.env` and configure:
    ```bash
    cp .env.example .env
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Generate Prisma Client:
    ```bash
    npx prisma generate
    ```
4.  Run Server:
    ```bash
    npm run dev
    ```

## Design Decisions & Trade-offs (Refactoring Notes)

- **Deterministic API Keys**: We use SHA-256 hashing for API keys (`api_key`). This allows for O(1) database lookups by hash, unlike `bcrypt` which is too slow and non-deterministic (requires checking every record). This improves `findFirst` performance from O(N) to O(1).
- **Graceful Degradation**:
    - If **Redis** fails, the system continues to process logs by skipping rate-limiting/caching steps, ensuring data is not lost (Availability > Consistency for stats).
    - If **PostgreSQL** is slow, writing logs is properly awaited to ensure data integrity, though high-throughput scenarios might consider moving this to a Redis Queue (BullMQ) for background processing.
- **Atomic Operations**: Redis counters use atomic pipelines or safeguards to prevent race conditions during concurrent high-load bursts.
- **Centralized Config**: All environment variables are validated at startup using `Zod`. If a required key is missing, the app fails fast (Crash-only software design).

## Testing

We use **Vitest** for unit and integration testing.

### Prerequisites
- Ensure PostgreSQL and Redis are running.
- Ensure `.env` is configured (or use `.env.test`).
- Run `npx prisma generate` to ensure the client is ready.

### Running Tests
```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage
```

### Testing Strategy
- **Unit Tests**: Cover utilities like crypto hashing.
- **Integration Tests**: Verify the full flow of Register -> Auth -> Log -> Usage including DB and Redis interactions.
- **Stress Tests**: `concurrency.spec.ts` verifies that the system handles parallel requests (atomic Redis ops) without race conditions.

## Deployment (Docker)

To run the full stack (App + DB + Redis) using Docker:

1.  Build and Run:
    ```bash
    docker-compose up --build
    ```
2.  **Initialize Database** (First time only):
    ```bash
    docker-compose exec app npx prisma db push
    ```
3.  The API will be available at `http://localhost:3000`.
3.  To shut down:
    ```bash
    docker-compose down
    ```

**Note**: The Docker environment comes pre-configured with `NODE_ENV=production` and its own secure secrets. Data is persisted in Docker volumes.

