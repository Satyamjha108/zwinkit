const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const SERVER_PATH = path.join(__dirname, '..', 'server.js');

function spawnServer(extraEnv = {}) {
  return new Promise((resolve, reject) => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'zwinkit-test-'));
    const dataDir = path.join(tmpRoot, 'data');
    const uploadsDir = path.join(tmpRoot, 'uploads');
    fs.mkdirSync(dataDir, { recursive: true });
    fs.mkdirSync(uploadsDir, { recursive: true });

    const child = spawn(process.execPath, [SERVER_PATH], {
      env: {
        ...process.env,
        PORT: '0',
        NODE_ENV: 'production',
        DATA_DIR: dataDir,
        UPLOADS_DIR: uploadsDir,
        MONGODB_URI: 'mongodb://127.0.0.1:1/zwinkit-disabled-for-test',
        LOG_SILENT: '0',
        ...extraEnv
      },
      stdio: ['ignore', 'pipe', 'pipe']
    });

    let stdoutBuf = '';
    let settled = false;
    const timeout = setTimeout(() => {
      if (!settled) {
        settled = true;
        child.kill('SIGKILL');
        fs.rmSync(tmpRoot, { recursive: true, force: true });
        reject(new Error(`Server did not start in time. stdout=${stdoutBuf}`));
      }
    }, 10000);

    child.stdout.on('data', (chunk) => {
      stdoutBuf += chunk.toString();
      const match = stdoutBuf.match(/http:\/\/localhost:(\d+)/);
      if (match && !settled) {
        settled = true;
        clearTimeout(timeout);
        resolve({
          baseUrl: `http://127.0.0.1:${match[1]}`,
          tmpRoot,
          dataDir,
          uploadsDir,
          stop: () =>
            new Promise((done) => {
              if (child.exitCode !== null) {
                fs.rmSync(tmpRoot, { recursive: true, force: true });
                return done();
              }
              child.once('exit', () => {
                fs.rmSync(tmpRoot, { recursive: true, force: true });
                done();
              });
              child.kill('SIGTERM');
            })
        });
      }
    });

    child.on('exit', (code) => {
      if (!settled) {
        settled = true;
        clearTimeout(timeout);
        fs.rmSync(tmpRoot, { recursive: true, force: true });
        reject(new Error(`Server exited early with code ${code}. stdout=${stdoutBuf}`));
      }
    });
  });
}

describe('Zwinkit production hardening', () => {
  let ctx;

  before(async () => {
    ctx = await spawnServer({ RATE_LIMIT_MAX: '100' });
  });

  after(async () => {
    await ctx.stop();
  });

  it('sets security headers and removes x-powered-by', async () => {
    const res = await fetch(`${ctx.baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-powered-by'), null);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.equal(res.headers.get('permissions-policy'), 'camera=(), microphone=(), geolocation=()');
    assert.match(res.headers.get('strict-transport-security') || '', /max-age=31536000/);

    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.runtime, 'nodejs-express');
    assert.equal(body.database, 'json-fallback');
  });

  it('generates and propagates X-Request-Id', async () => {
    const res1 = await fetch(`${ctx.baseUrl}/api/health`);
    const generatedId = res1.headers.get('x-request-id');
    assert.ok(generatedId && generatedId.length >= 8);

    const customId = 'req-trace-abc-123';
    const res2 = await fetch(`${ctx.baseUrl}/api/health`, {
      headers: { 'x-request-id': customId }
    });
    assert.equal(res2.headers.get('x-request-id'), customId);
  });

  it('supports pagination on GET /api/orders while preserving response shape', async () => {
    const res = await fetch(`${ctx.baseUrl}/api/orders?page=1&limit=2`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(Array.isArray(body.orders));
    assert.equal(body.orders.length, 2);
    assert.ok(body.metrics && typeof body.metrics.totalOrders === 'number');
    assert.equal(body.database, 'json-fallback');
    assert.deepEqual(
      {
        page: body.pagination.page,
        limit: body.pagination.limit,
        total: body.pagination.total,
        hasNext: body.pagination.hasNext,
        hasPrev: body.pagination.hasPrev
      },
      {
        page: 1,
        limit: 2,
        total: 3,
        hasNext: true,
        hasPrev: false
      }
    );

    const page2Res = await fetch(`${ctx.baseUrl}/api/orders?page=2&limit=2`);
    const page2 = await page2Res.json();
    assert.equal(page2.orders.length, 1);
    assert.equal(page2.pagination.hasPrev, true);
    assert.equal(page2.pagination.hasNext, false);
  });

  it('deduplicates POST /api/orders with Idempotency-Key', async () => {
    const key = 'idem-order-test-001';
    const payload = {
      studentName: 'Test Student',
      studentPhone: '9800000000',
      locationId: 'soet',
      roomNote: 'Lab 101',
      items: [{ id: 'pen-single', qty: 2 }],
      paymentMethod: 'UPI'
    };

    const res1 = await fetch(`${ctx.baseUrl}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': key
      },
      body: JSON.stringify(payload)
    });
    assert.equal(res1.status, 201);
    const body1 = await res1.json();

    const res2 = await fetch(`${ctx.baseUrl}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': key
      },
      body: JSON.stringify(payload)
    });
    assert.equal(res2.status, 201);
    assert.equal(res2.headers.get('x-idempotency-replay'), 'true');
    const body2 = await res2.json();
    assert.equal(body2.order.id, body1.order.id);

    const listRes = await fetch(`${ctx.baseUrl}/api/orders`);
    const listBody = await listRes.json();
    const matches = listBody.orders.filter((o) => o.id === body1.order.id);
    assert.equal(matches.length, 1);
  });

  it('rejects path traversal on /api/uploads/:filename', async () => {
    const res = await fetch(`${ctx.baseUrl}/api/uploads/..%2Fserver.js`);
    assert.ok(res.status === 400 || res.status === 404, `expected 400 or 404, got ${res.status}`);
    const body = await res.json();
    assert.ok(body.error);
  });

  it('exposes rolling latency metrics including p95 on GET /api/metrics', async () => {
    const res = await fetch(`${ctx.baseUrl}/api/metrics`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(typeof body.requestCount === 'number' && body.requestCount >= 1);
    assert.ok(typeof body.status4xx === 'number');
    assert.ok(typeof body.status5xx === 'number');
    assert.ok(body.latencyMs && typeof body.latencyMs.p50 === 'number');
    assert.ok(typeof body.latencyMs.p95 === 'number');
    assert.ok(typeof body.latencyMs.p99 === 'number');
  });

  it('enforces rate limiting and returns 429 with Retry-After', async () => {
    const limited = await spawnServer({ RATE_LIMIT_MAX: '3' });
    try {
      for (let i = 0; i < 3; i += 1) {
        const res = await fetch(`${limited.baseUrl}/api/health`);
        assert.equal(res.status, 200);
      }
      const blocked = await fetch(`${limited.baseUrl}/api/health`);
      assert.equal(blocked.status, 429);
      const retryAfter = Number(blocked.headers.get('retry-after'));
      assert.ok(Number.isFinite(retryAfter) && retryAfter >= 1);
      const body = await blocked.json();
      assert.match(body.error, /too many requests/i);
    } finally {
      await limited.stop();
    }
  });
});
