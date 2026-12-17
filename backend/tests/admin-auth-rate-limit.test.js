import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import jwt from 'jsonwebtoken';
import { createRateLimiter } from '../src/middleware/rate-limit.js';
import { errorHandler } from '../src/middleware/error-handler.js';
import { AdminService } from '../src/services/admin.service.js';
import { adminsStore } from '../src/data/store.js';

const startTestApp = (middleware, handler) => {
    const app = express();
    app.use(express.json());
    app.post('/login', middleware, handler);
    app.use(errorHandler);
    return new Promise((resolve) => {
        const server = app.listen(0, '127.0.0.1', () => {
            const { port } = server.address();
            resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
        });
    });
};

test('createRateLimiter enforces max attempts and sets Retry-After / RateLimit headers', async () => {
    const limiter = createRateLimiter({
        windowMs: 60_000,
        max: 3,
        keyPrefix: `test-rl-${Date.now()}`,
        keyGenerator: () => '1.2.3.4',
        message: 'Rate limit exceeded',
        store: 'memory',
    });

    const { server, baseUrl } = await startTestApp(limiter, (_req, res) => {
        res.status(200).json({ success: true });
    });

    try {
        for (let i = 1; i <= 3; i += 1) {
            const res = await fetch(`${baseUrl}/login`, { method: 'POST' });
            assert.equal(res.status, 200);
            assert.equal(res.headers.get('ratelimit-limit'), '3');
            assert.equal(res.headers.get('ratelimit-remaining'), String(3 - i));
        }

        const blocked = await fetch(`${baseUrl}/login`, { method: 'POST' });
        assert.equal(blocked.status, 429);
        assert.ok(Number(blocked.headers.get('retry-after')) >= 1);
        const body = await blocked.json();
        assert.equal(body.success, false);
        assert.equal(body.message, 'Rate limit exceeded');
        assert.ok(body.data?.retryAfterSeconds >= 1);
    } finally {
        await new Promise((resolve) => server.close(resolve));
    }
});

test('createRateLimiter with skipSuccessfulRequests does not count 2xx responses', async () => {
    const limiter = createRateLimiter({
        windowMs: 60_000,
        max: 2,
        keyPrefix: `test-skip-${Date.now()}`,
        keyGenerator: () => '5.6.7.8',
        skipSuccessfulRequests: true,
        store: 'memory',
    });

    const { server, baseUrl } = await startTestApp(limiter, (req, res) => {
        if (req.body?.ok) {
            return res.status(200).json({ success: true });
        }
        return res.status(401).json({ success: false });
    });

    try {
        // 3 successful logins should all pass
        for (let i = 0; i < 3; i += 1) {
            const res = await fetch(`${baseUrl}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ok: true }),
            });
            assert.equal(res.status, 200);
        }

        // 2 failed logins allowed, 3rd failed login blocked
        for (let i = 0; i < 2; i += 1) {
            const res = await fetch(`${baseUrl}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ok: false }),
            });
            assert.equal(res.status, 401);
        }

        const blocked = await fetch(`${baseUrl}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ok: false }),
        });
        assert.equal(blocked.status, 429);
    } finally {
        await new Promise((resolve) => server.close(resolve));
    }
});

test('AdminService.login validates input types and issues 12h JWT on valid credentials', async () => {
    const testAdmin = {
        _id: 'test_admin_id',
        username: 'hardened_admin',
        password: 'SuperSecretPassword!2026',
        email: 'admin@kashbites.com',
        role: 'superadmin',
    };
    adminsStore.push(testAdmin);

    try {
        await assert.rejects(
            () => AdminService.login({ username: { $ne: '' }, password: 'x' }),
            (err) => err.statusCode === 400
        );

        await assert.rejects(
            () => AdminService.login({ username: 'hardened_admin', password: 'wrong' }),
            (err) => err.statusCode === 401 && err.message === 'Invalid admin credentials'
        );

        const result = await AdminService.login({
            username: '  HARDENED_ADMIN ',
            password: 'SuperSecretPassword!2026',
        });

        assert.ok(result.token);
        assert.equal(result.admin.password, undefined);
        const decoded = jwt.decode(result.token);
        assert.equal(decoded.role, 'superadmin');
        assert.equal(decoded.isAdmin, true);
        // 12 hours = 43200 seconds
        assert.equal(decoded.exp - decoded.iat, 12 * 60 * 60);
    } finally {
        const idx = adminsStore.indexOf(testAdmin);
        if (idx !== -1) adminsStore.splice(idx, 1);
    }
});
