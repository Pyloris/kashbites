import { describe, it, after } from 'node:test';
import assert from 'node:assert';
import { SettingsService, DEFAULT_SITE_SETTINGS } from '../src/services/settings.service.js';
import { OrderService } from '../src/services/order.service.js';
import { productsStore } from '../src/data/store.js';

describe('Global Site Settings & Dynamic Shipping Threshold Suite', () => {
    after(async () => {
        await SettingsService.updateSettings(DEFAULT_SITE_SETTINGS);
    });

    it('1. Returns default global site settings', async () => {
        const settings = await SettingsService.getSettings();
        assert.strictEqual(settings.freeShippingThreshold, 999);
        assert.strictEqual(settings.standardShippingFee, 99);
        assert.strictEqual(settings.firstOrderPromoCode, 'FIRST10');
        assert.strictEqual(settings.firstOrderDiscountPercent, 10);
    });

    it('2. Updates global site settings and applies them to order shipping fee calculation', async () => {
        const product = productsStore[0];
        assert.ok(product, 'Expected at least one product in productsStore');
        const weightObj = product.netWeights[0];
        const unitPrice = Number(weightObj.price);

        // Set threshold above 1x unitPrice but below 2x unitPrice (or high threshold 1499)
        const updated = await SettingsService.updateSettings({
            freeShippingThreshold: 1499,
            standardShippingFee: 149,
        });
        assert.strictEqual(updated.freeShippingThreshold, 1499);
        assert.strictEqual(updated.standardShippingFee, 149);

        const qtyBelow = Math.max(1, Math.floor(1498 / unitPrice));
        const resBelow = await OrderService.validateAndPriceItems({
            items: [{ productId: product._id, weight: weightObj.weight, quantity: qtyBelow }],
        });
        if (resBelow.subtotal < 1499) {
            assert.strictEqual(resBelow.shippingFee, 149);
        }

        const qtyAbove = Math.ceil(1500 / unitPrice);
        const resAbove = await OrderService.validateAndPriceItems({
            items: [{ productId: product._id, weight: weightObj.weight, quantity: qtyAbove }],
        });
        assert.ok(resAbove.subtotal >= 1499);
        assert.strictEqual(resAbove.shippingFee, 0);
    });
});
