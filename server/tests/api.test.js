import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_32_characters_long';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_32_characters_long';
process.env.MONGODB_URI = 'mongodb://localhost:27017/focusflow_test';

const { default: app } = await import('../src/app.js');
const { signAccessToken, verifyAccessToken, hashToken } = await import('../src/utils/jwt.js');
const { requireAuth } = await import('../src/middleware/auth.js');

describe('FocusFlow API & Auth Integration', () => {
  let server;
  let baseUrl;

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('GET /api/health returns degraded 503 when DB is disconnected', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 503);
    const body = await res.json();
    assert.equal(body.status, 'degraded');
    assert.equal(body.database, 'disconnected');
  });

  it('returns consistent 503 JSON envelope for API routes when DB is disconnected', async () => {
    const res = await fetch(`${baseUrl}/api/tasks`);
    assert.equal(res.status, 503);
    const body = await res.json();
    assert.equal(body.error.code, 'DATABASE_UNAVAILABLE');
    assert.ok(body.error.message);
  });

  it('JWT access token signing, verification, and SHA-256 hashing work cleanly', () => {
    const token = signAccessToken('user_123');
    const payload = verifyAccessToken(token);
    assert.equal(payload.sub, 'user_123');
    assert.equal(payload.type, 'access');
    assert.equal(hashToken('abc'), hashToken('abc'));
    assert.notEqual(hashToken('abc'), 'abc');
  });

  it('requireAuth middleware blocks missing/invalid tokens and sets req.userId on valid token', () => {
    const missingReq = { headers: {} };
    let capturedErr = null;
    requireAuth(missingReq, {}, (err) => {
      capturedErr = err;
    });
    assert.equal(capturedErr.statusCode, 401);
    assert.equal(capturedErr.code, 'UNAUTHORIZED');

    const token = signAccessToken('user_456');
    const validReq = { headers: { authorization: `Bearer ${token}` } };
    let nextArg = 'unset';
    requireAuth(validReq, {}, (arg) => {
      nextArg = arg;
    });
    assert.equal(nextArg, undefined);
    assert.equal(validReq.userId, 'user_456');
  });
});
