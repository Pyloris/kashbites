import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { ProductService } from '../src/services/product.service.js';

describe('Random Products Across Categories Suite', () => {
    before(async () => {
        if (mongoose.connection.readyState === 0) {
            await mongoose.connect('mongodb://localhost:27017/kashbites').catch(() => {});
        }
    });

    after(async () => {
        await mongoose.disconnect().catch(() => {});
    });

    it('1. getRandomProducts returns up to n distinct products across categories', async () => {
        const results = await ProductService.getRandomProducts({ limit: 3 });
        assert.ok(Array.isArray(results));
        assert.equal(results.length, 3);

        const ids = new Set(results.map((p) => String(p._id || p.slug)));
        assert.equal(ids.size, 3, 'All returned products should be distinct');

        const categories = new Set(results.map((p) => String(p.category).toLowerCase()));
        assert.equal(categories.size, 3, 'When >=3 categories exist, each product should come from a different category');
    });

    it('2. getRandomProducts respects custom limit and clamps bounds', async () => {
        const two = await ProductService.getRandomProducts({ limit: 2 });
        assert.equal(two.length, 2);

        const clampedHigh = await ProductService.getRandomProducts({ limit: 50 });
        assert.ok(clampedHigh.length <= 20);
    });
});
