import { describe, it, after } from 'node:test';
import assert from 'node:assert';
import { AdminService } from '../src/services/admin.service.js';
import { ProductService } from '../src/services/product.service.js';
import { ReviewService } from '../src/services/review.service.js';

describe('Product Detail Page Enhancements & Delivery Estimator Suite', () => {
    let createdId = null;

    after(async () => {
        if (createdId) {
            await AdminService.deleteProduct({ id: createdId }).catch(() => {});
        }
    });

    it('1. Estimates delivery windows for J&K, metro, and other serviceable PIN codes', async () => {
        const jk = await ProductService.estimateDelivery({ pincode: '190001' });
        assert.strictEqual(jk.serviceable, true);
        assert.strictEqual(jk.estimatedDays, '1–2 business days');
        assert.strictEqual(jk.codAvailable, true);

        const delhi = await ProductService.estimateDelivery({ pincode: '110001' });
        assert.strictEqual(delhi.estimatedDays, '2–3 business days');

        const other = await ProductService.estimateDelivery({ pincode: '452001' });
        assert.strictEqual(other.estimatedDays, '3–5 business days');

        await assert.rejects(
            () => ProductService.estimateDelivery({ pincode: '123' }),
            /valid 6-digit Indian PIN code/i
        );
    });

    it('2. Persists ingredients, allergenInfo, highlights, usageWays, faqs, and weight tags', async () => {
        const created = await AdminService.createProduct({
            name: 'Test Mamra Almonds',
            category: 'almonds',
            tagline: 'High-oil valley harvest',
            price: 750,
            netWeights: [
                {
                    weight: '500g',
                    price: 750,
                    originalPrice: 950,
                    tag: 'Most popular',
                    subtitle: '1 × 500g pouch',
                    inStock: true,
                    stockQuantity: 30,
                },
            ],
            ingredients: '100% Kashmiri Mamra almond kernels',
            allergenInfo: 'Contains tree nuts',
            highlights: [{ title: 'Glacier-fed valleys', description: 'High altitude orchards' }],
            usageWays: [{ title: 'Breakfast', description: 'Soaked overnight' }],
            faqs: [{ question: 'Are they unbleached?', answer: 'Yes, 100% natural.' }],
        });

        createdId = created._id;
        assert.strictEqual(created.ingredients, '100% Kashmiri Mamra almond kernels');
        assert.strictEqual(created.allergenInfo, 'Contains tree nuts');
        assert.strictEqual(created.netWeights[0].tag, 'Most popular');
        assert.strictEqual(created.netWeights[0].subtitle, '1 × 500g pouch');
        assert.strictEqual(created.highlights.length, 1);
        assert.strictEqual(created.usageWays.length, 1);
        assert.strictEqual(created.faqs.length, 1);
    });

    it('3. Returns top reviews enriched with productName via ReviewService.getTop()', async () => {
        const top = await ReviewService.getTop({ limit: 3 });
        assert.ok(Array.isArray(top), 'getTop should return an array');
        assert.ok(top.length <= 3, 'getTop should respect limit');
        if (top.length > 0) {
            assert.ok(top[0].productName, 'Each top review should include productName');
        }
    });
});
