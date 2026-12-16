import { describe, it, after } from 'node:test';
import assert from 'node:assert';
import { AdminService, computeVariationPricing } from '../src/services/admin.service.js';
import { migrateProductVariationsDocument } from '../src/database/migrations/migrate-product-variations.js';

describe('Pack-Based Variation Pricing & Migration Suite', () => {
    let createdProductId = null;

    after(async () => {
        if (createdProductId) {
            await AdminService.deleteProduct({ id: createdProductId }).catch(() => {});
        }
    });

    it('1. Computes variation prices from product base price, packs, and percentage/amount discounts', () => {
        const single = computeVariationPricing({
            basePrice: 500,
            baseOriginalPrice: 700,
            variation: { weight: 'Single Pack', packs: 1, discountType: 'PERCENTAGE', discountValue: 0 },
        });
        assert.strictEqual(single.price, 500);
        assert.strictEqual(single.originalPrice, 700);
        assert.strictEqual(single.packs, 1);

        const family = computeVariationPricing({
            basePrice: 500,
            baseOriginalPrice: 700,
            variation: { weight: 'Family Pack', packs: 3, discountType: 'PERCENTAGE', discountValue: 10 },
        });
        assert.strictEqual(family.price, 1350); // 1500 - 10%
        assert.strictEqual(family.originalPrice, 2100); // 3 * 700

        const bulk = computeVariationPricing({
            basePrice: 500,
            baseOriginalPrice: 700,
            variation: { weight: 'Bulk Pack', packs: 5, discountType: 'AMOUNT', discountValue: 300 },
        });
        assert.strictEqual(bulk.price, 2200); // 2500 - 300
        assert.strictEqual(bulk.originalPrice, 3500); // 5 * 700
    });

    it('2. Creates and updates a product with product-level price and calculated variations', async () => {
        const created = await AdminService.createProduct({
            name: 'Test Pack-Based Walnuts',
            category: 'walnuts',
            price: 400,
            originalPrice: 600,
            netWeights: [
                { weight: 'Single Pack', packs: 1, discountType: 'PERCENTAGE', discountValue: 0 },
                { weight: 'Family Pack', packs: 3, discountType: 'AMOUNT', discountValue: 150 },
            ],
        });
        createdProductId = created._id;

        assert.strictEqual(created.price, 400);
        assert.strictEqual(created.originalPrice, 600);
        assert.strictEqual(created.netWeights[0].price, 400);
        assert.strictEqual(created.netWeights[1].packs, 3);
        assert.strictEqual(created.netWeights[1].price, 1050);
        assert.strictEqual(created.netWeights[1].originalPrice, 1800);

        const updated = await AdminService.updateProduct({
            id: createdProductId,
            updates: { price: 500, originalPrice: 750 },
        });
        assert.strictEqual(updated.netWeights[0].price, 500);
        assert.strictEqual(updated.netWeights[1].price, 1350); // 500*3 - 150
        assert.strictEqual(updated.netWeights[1].originalPrice, 2250);
    });

    it('3. Migrates legacy product netWeights to pack-based variations without descriptions', () => {
        const legacy = {
            price: 520,
            originalPrice: 900,
            netWeights: [
                { weight: 'Single Pack', price: 520, subtitle: '1 x 250g pouch' },
                { weight: 'Family Pack', price: 1470, subtitle: '3 x 250g, ₹490 a pouch' },
            ],
        };

        const migrated = migrateProductVariationsDocument(legacy);
        assert.strictEqual(migrated.price, 520);
        assert.strictEqual(migrated.originalPrice, 900);

        assert.strictEqual(migrated.netWeights[0].packs, 1);
        assert.strictEqual(migrated.netWeights[0].price, 520);
        assert.strictEqual(migrated.netWeights[0].subtitle, undefined);

        assert.strictEqual(migrated.netWeights[1].packs, 3);
        assert.strictEqual(migrated.netWeights[1].discountType, 'AMOUNT');
        assert.strictEqual(migrated.netWeights[1].discountValue, 90); // 1560 - 1470
        assert.strictEqual(migrated.netWeights[1].price, 1470);
        assert.strictEqual(migrated.netWeights[1].originalPrice, 2700);
        assert.strictEqual(migrated.netWeights[1].subtitle, undefined);
    });
});
