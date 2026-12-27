# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in Zwinkit, please do not open a public GitHub issue. Report it privately by contacting the maintainer via GitHub security advisories or email with steps to reproduce and expected impact.

## Implemented Protections

- **HTTP Security Headers**: Disabled `X-Powered-By`, enforced `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and `Strict-Transport-Security` in production (both in Express middleware and `netlify.toml`).
- **Path Traversal Protection**: `/api/uploads/:filename` rejects any filename containing `/`, `\`, `..`, or null bytes and verifies that the resolved path stays inside `UPLOADS_DIR + path.sep`.
- **Upload Restrictions**: `multer` enforces a 15 MB size limit, extension allowlist, and sanitized filenames.
- **Rate Limiting**: Sliding-window per-IP rate limiter on `/api/*` (`RATE_LIMIT_MAX`, default 120 req/min/IP) returning HTTP `429` with `Retry-After`.
- **Idempotency**: `Idempotency-Key` support on `POST /api/orders` and `POST /api/print-jobs` prevents duplicate order creation on retries.
- **Safe Error Handling**: Express error middleware returns clean JSON payloads without exposing stack traces.
- **Atomic Persistence**: JSON fallback writes use a temporary file followed by atomic `rename` to prevent partial-write corruption.
- **Server Timeouts**: Configured `requestTimeout`, `headersTimeout`, and `keepAliveTimeout` alongside graceful `SIGTERM`/`SIGINT` shutdown.

## Scope & Known Limitations

- Zwinkit currently runs as a campus demo/prototype without user authentication, password hashing, or role-based access control (RBAC).
- Rate limiting and idempotency caches are in-memory and scoped to a single Node.js process.
