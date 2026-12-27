# Production Readiness

## Completed Hardening

- **Runtime & HTTP Security** (`server.js`, `netlify.toml`):
  - Disabled `x-powered-by` header.
  - Added `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and production `Strict-Transport-Security`.
  - Hardened `/api/uploads/:filename` against path traversal.
  - Added clean JSON error handler that suppresses stack traces.
- **Observability**:
  - `X-Request-Id` generation and propagation on every request.
  - Structured JSON request logs with timestamp, requestId, method, path, status, durationMs, and IP.
  - Rolling 1,000-request latency window exposing `p50`, `p95`, `p99`, request count, and 4xx/5xx counts at `GET /api/metrics`.
- **Resilience & Performance**:
  - Built-in Brotli/gzip compression (Node `zlib`) for JSON/text responses ≥ 1 KB when accepted by the client.
  - Sliding-window rate limiter on `/api/*` (configurable via `RATE_LIMIT_MAX`, default 120/min/IP).
  - `Idempotency-Key` deduplication cache (10 min TTL, max 500 entries) on `POST /api/orders` and `POST /api/print-jobs`.
  - Pagination (`?page=&limit=`, defaults `page=1`, `limit=50`, max `100`) on `GET /api/orders`.
  - Atomic writes for `data/store.json` (temp file + `fs.renameSync`).
  - Configured HTTP timeouts (`requestTimeout`, `headersTimeout`, `keepAliveTimeout`) and graceful `SIGTERM`/`SIGINT` shutdown.
- **Backups & Verification**:
  - Added `scripts/backup.js` (`npm run backup`) storing timestamped copies in `data/backups/` and retaining the latest 10.
  - Added zero-dependency test suite `tests/security.test.js` (`npm test`).

## Remaining Items for Multi-Instance Production Scale

- **Authentication & Authorization**: Add student/vendor auth (e.g., Argon2id + signed sessions/JWT) and RBAC to protect shopkeeper status updates and uploaded documents.
- **Shared State**: Move rate limiting and idempotency caches from process memory to Redis (or equivalent shared store).
- **Database Scale**: Use managed MongoDB with replica set/read-replicas, proper indexes, and automated cloud backups instead of the local JSON fallback store.
- **Content Security Policy (CSP)**: Tune and enable a strict CSP after auditing inline scripts/styles in `public/`.
- **Object Storage**: Store uploaded print documents in S3/GCS/Blobs with signed download URLs instead of local disk.
