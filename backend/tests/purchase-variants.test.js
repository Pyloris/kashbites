import { describe, it, after } from 'node:test';
import assert from 'node:assert';
import { AdminService } from '../src/services/admin.service.js';
import { ProductService } from '../src/services/product.service.js';
import { OrderService } from '../src/services/order.service.js';
import { couponsStore, productsStore } from '../src/data/store.js';

describe('Purchase Variants & Hidden Internal Coupon Suite', () => {
    let createdProductId = null;

    after(async () => {
        if (createdProductId) {
            await AdminService.deleteProduct({ id: createdProductId }).catch(() => {});
        }
    });

    it('1. Creates a product with purchaseVariants and generates unguessable internal coupons', async () => {
        const linked = productsStore[0];
        assert.ok(linked, 'Expected at least one seeded product in productsStore');

        const created = await AdminService.createProduct({
            name: 'Test Saffron Harvest',
            category: 'saffron',
            tagline: 'Pampore Mongra',
            price: 650,
            netWeights: [{ weight: '2g', price: 650, originalPrice: 800, inStock: true, stockQuantity: 20 }],
            purchaseVariants: [
                {
                    name: 'With Kashmiri Walnuts Combo',
                    description: 'Paired with crisp Kashmiri walnuts',
                    images: ['/assets/combo-walnuts.jpg'],
                    linkedProducts: [
                        {
                            productId: String(linked._id || linked.id),
                            name: linked.name,
                            weight: '500g',
                            regularPrice: Number(linked.price || 500),
                        },
                    ],
                    originalPrice: 1000,
                    discountType: 'PERCENTAGE',
                    discountValue: 15,
                    isActive: true,
                },
                {
                    name: 'Flat Discount Combo',
                    description: 'Flat ₹120 off',
                    images: ['/assets/combo-flat.jpg'],
                    linkedProducts: [
                        {
                            productId: String(linked._id || linked.id),
                            name: linked.name,
                            weight: '500g',
                            regularPrice: 1000,
                        },
                    ],
                    originalPrice: 1000,
                    discountType: 'FLAT',
                    discountValue: 120,
                    isActive: true,
                },
            ],
        });

        createdProductId = created._id;
        assert.strictEqual(created.purchaseVariants.length, 2);
        assert.strictEqual(created.purchaseVariants[0].discountedPrice, 850);
        assert.strictEqual(created.purchaseVariants[1].discountedPrice, 880);
        assert.strictEqual(created.purchaseVariants[0].internalCouponCode, undefined, 'Admin format must strip internalCouponCode');

        const storedProduct = productsStore.find((p) => String(p._id) === String(createdProductId));
        assert.ok(storedProduct, 'Product should exist in productsStore');
        const internalCodePct = storedProduct.purchaseVariants[0].internalCouponCode;
        const internalCodeFlat = storedProduct.purchaseVariants[1].internalCouponCode;
        assert.ok(internalCodePct && internalCodePct.startsWith('KBINT-') && internalCodePct.length >= 20, 'Internal coupon code should be random and long');

        const internalCouponPct = couponsStore.find((c) => c.code === internalCodePct);
        assert.ok(internalCouponPct, 'Percentage internal coupon should be registered in couponsStore');
        assert.strictEqual(internalCouponPct.isInternal, true);
        assert.strictEqual(internalCouponPct.discountType, 'PERCENTAGE');
        assert.strictEqual(internalCouponPct.discountValue, 15);

        const internalCouponFlat = couponsStore.find((c) => c.code === internalCodeFlat);
        assert.ok(internalCouponFlat, 'Flat internal coupon should be registered in couponsStore');
        assert.strictEqual(internalCouponFlat.isInternal, true);
        assert.strictEqual(internalCouponFlat.discountType, 'FLAT');
        assert.strictEqual(internalCouponFlat.discountValue, 120);
    });

    it('2. Hides internal coupons from AdminService.getCoupons() and ProductService.getById()', async () => {
        const publicCoupons = await AdminService.getCoupons();
        assert.ok(publicCoupons.every((c) => !c.isInternal), 'getCoupons() must not return internal coupons');

        const fetched = await ProductService.getById({ id: createdProductId });
        assert.strictEqual(fetched.purchaseVariants.length, 2);
        assert.strictEqual(fetched.purchaseVariants[0].internalCouponCode, undefined, 'Public getById must strip internalCouponCode');
    });

    it('3. Prices purchase variant items server-side using the hidden internal coupon discount', async () => {
        const storedProduct = productsStore.find((p) => String(p._id) === String(createdProductId));
        const variant = storedProduct.purchaseVariants[0];

        const { validatedItems, subtotal } = await OrderService.validateAndPriceItems({
            items: [
                {
                    purchaseVariantId: String(variant._id),
                    parentProductId: String(createdProductId),
                    name: variant.name,
                    quantity: 2,
                },
            ],
        });

        assert.strictEqual(validatedItems.length, 1);
        assert.strictEqual(validatedItems[0].price, variant.discountedPrice);
        assert.strictEqual(subtotal, variant.discountedPrice * 2);
    });
});
