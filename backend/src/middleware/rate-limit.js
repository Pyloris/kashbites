import Redis from 'ioredis';
import { ApiError } from '../errors/api-error.js';
import { redisConnection } from '../config/redis.js';

let redisClient = null;
let redisAvailable = false;

const getRedisClient = () => {
    if (redisClient) return redisClient;

    try {
        redisClient = new Redis({
            host: redisConnection.host,
            port: redisConnection.port,
            ...(redisConnection.password ? { password: redisConnection.password } : {}),
            lazyConnect: true,
            enableOfflineQueue: false,
            maxRetriesPerRequest: 1,
            retryStrategy: (times) => (times > 2 ? null : Math.min(times * 200, 1000)),
        });

        redisClient.on('ready', () => {
            redisAvailable = true;
        });

        redisClient.on('error', () => {
            redisAvailable = false;
        });

        redisClient.on('end', () => {
            redisAvailable = false;
        });

        redisClient.connect().catch(() => {
            redisAvailable = false;
        });
    } catch {
        redisAvailable = false;
    }

    return redisClient;
};

/**
 * In-memory fixed-window store used as fallback when Redis is unavailable.
 */
class MemoryRateLimitStore {
    constructor() {
        this.hits = new Map();
    }

    _pruneExpired(now) {
        if (this.hits.size < 1000) return;
        for (const [key, entry] of this.hits.entries()) {
            if (entry.resetAt <= now) {
                this.hits.delete(key);
            }
        }
    }

    increment(key, windowMs) {
        const now = Date.now();
        this._pruneExpired(now);

        const existing = this.hits.get(key);
        if (!existing || existing.resetAt <= now) {
            const entry = { count: 1, resetAt: now + windowMs };
            this.hits.set(key, entry);
            return { count: 1, ttlMs: windowMs };
        }

        existing.count += 1;
        return { count: existing.count, ttlMs: Math.max(0, existing.resetAt - now) };
    }

    decrement(key) {
        const existing = this.hits.get(key);
        if (!existing) return;
        if (existing.count <= 1) {
            this.hits.delete(key);
        } else {
            existing.count -= 1;
        }
    }

    reset(key) {
        this.hits.delete(key);
    }
}

const memoryStore = new MemoryRateLimitStore();

// Initialize Redis connection eagerly so it is ready before incoming requests
getRedisClient();

const incrementCounter = async (key, windowMs, store = 'auto') => {
    if (store !== 'memory') {
        const client = getRedisClient();
        if (client && redisAvailable && client.status === 'ready') {
            try {
                const count = await client.incr(key);
                let ttlMs = await client.pttl(key);
                if (count === 1 || ttlMs < 0) {
                    await client.pexpire(key, windowMs);
                    ttlMs = windowMs;
                }
                return { count, ttlMs };
            } catch {
                // Fall back to in-memory store if Redis command fails
            }
        }
    }

    return memoryStore.increment(key, windowMs);
};

const decrementCounter = async (key, store = 'auto') => {
    if (store !== 'memory') {
        const client = getRedisClient();
        if (client && redisAvailable && client.status === 'ready') {
            try {
                const count = await client.decr(key);
                if (count <= 0) {
                    await client.del(key);
                }
                return;
            } catch {
                // Fall back to in-memory store
            }
        }
    }

    memoryStore.decrement(key);
};

/**
 * Extract client IP respecting Express `trust proxy`.
 */
export const getClientIp = (req) => {
    return req.ip || req.socket?.remoteAddress || 'unknown';
};

/**
 * Create a rate-limiting Express middleware backed by Redis with an in-memory fallback.
 *
 * @param {Object} options
 * @param {number} [options.windowMs=900000] - Window duration in milliseconds (default 15 min)
 * @param {number} [options.max=10] - Maximum requests allowed in the window
 * @param {string} [options.keyPrefix='rl'] - Key namespace prefix
 * @param {Function} [options.keyGenerator] - Custom key builder `(req) => string`
 * @param {string} [options.message] - Error message on 429
 * @param {boolean} [options.skipSuccessfulRequests=false] - Decrement counter when response status < 400
 * @returns {Function} Express middleware
 */
export const createRateLimiter = ({
    windowMs = 15 * 60 * 1000,
    max = 10,
    keyPrefix = 'rl',
    keyGenerator = (req) => getClientIp(req),
    message = 'Too many requests. Please try again later.',
    skipSuccessfulRequests = false,
    store = 'auto',
} = {}) => {
    return async (req, res, next) => {
        try {
            const rawKey = String(keyGenerator(req) || 'unknown');
            const key = `${keyPrefix}:${rawKey}`;
            const { count, ttlMs } = await incrementCounter(key, windowMs, store);

            const retryAfterSeconds = Math.max(1, Math.ceil(ttlMs / 1000));
            const remaining = Math.max(0, max - count);

            res.setHeader('RateLimit-Limit', String(max));
            res.setHeader('RateLimit-Remaining', String(remaining));
            res.setHeader('RateLimit-Reset', String(retryAfterSeconds));

            if (count > max) {
                res.setHeader('Retry-After', String(retryAfterSeconds));
                return next(
                    ApiError.tooManyRequests(message, {
                        retryAfterSeconds,
                    })
                );
            }

            if (skipSuccessfulRequests) {
                res.on('finish', () => {
                    if (res.statusCode < 400) {
                        decrementCounter(key, store).catch(() => {});
                    }
                });
            }

            return next();
        } catch (err) {
            return next(err);
        }
    };
};

/**
 * Strict rate limiter for admin login:
 * 1. Global IP ceiling (max 20 attempts per 15 min per IP across all usernames)
 * 2. Failed-attempt limiter (max 5 failed attempts per 15 min per IP + username)
 */
const adminIpLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 20,
    keyPrefix: 'rl:admin-login:ip',
    keyGenerator: (req) => getClientIp(req),
    message: 'Too many login attempts from this IP address. Please try again later.',
});

const adminAccountIpFailLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 5,
    keyPrefix: 'rl:admin-login:fail',
    keyGenerator: (req) => {
        const ip = getClientIp(req);
        const username = typeof req.body?.username === 'string'
            ? req.body.username.trim().toLowerCase().slice(0, 100)
            : 'anonymous';
        return `${ip}:${username || 'anonymous'}`;
    },
    message: 'Too many failed admin login attempts. Please wait before trying again.',
    skipSuccessfulRequests: true,
});

export const adminLoginRateLimiter = [adminIpLimiter, adminAccountIpFailLimiter];

/**
 * Rate limiter for coupon validation to prevent brute-forcing promo codes:
 * 1. Global IP ceiling (max 20 attempts per 15 min per IP)
 * 2. Per-actor ceiling (max 10 attempts per 10 min per authenticated user or IP)
 */
const couponIpLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 20,
    keyPrefix: 'rl:coupon-validate:ip',
    keyGenerator: (req) => getClientIp(req),
    message: 'Too many coupon attempts from this IP address. Please wait a few minutes and try again.',
});

const couponActorLimiter = createRateLimiter({
    windowMs: 10 * 60 * 1000,
    max: 10,
    keyPrefix: 'rl:coupon-validate:actor',
    keyGenerator: (req) => {
        if (req.user?.id) return `user:${req.user.id}`;
        const ip = getClientIp(req);
        const email = typeof req.body?.email === 'string'
            ? req.body.email.trim().toLowerCase().slice(0, 100)
            : '';
        return email ? `${ip}:${email}` : ip;
    },
    message: 'You are trying coupon codes too frequently. Please wait a few minutes before trying again.',
});

export const couponValidateRateLimiter = [couponIpLimiter, couponActorLimiter];

export default createRateLimiter;
