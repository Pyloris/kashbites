import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { OrderService } from '../src/services/order.service.js';
import { Product } from '../src/database/models/products.model.js';
import { Order } from '../src/database/models/orders.model.js';
import { User } from '../src/database/models/users.model.js';

describe('5% Online Payment Discount & Security Suite', () => {
    let sampleProduct = null;
    const createdOrderNumbers = [];
    const testEmail = `cod-discount-test-${Date.now()}@example.com`;

    before(async () => {
        if (mongoose.connection.readyState === 0) {
            await mongoose.connect('mongodb://localhost:27017/kashbites').catch(() => {});
        }
        sampleProduct = await Product.findOne().lean();
    });

    after(async () => {
        for (const orderNumber of createdOrderNumbers) {
            await Order.deleteOne({ orderNumber }).catch(() => {});
        }
        await User.deleteOne({ email: testEmail }).catch(() => {});
        await mongoose.disconnect().catch(() => {});
    });

    it('1. calculateOnlinePaymentDiscount applies 5% on net item subtotal only when isOnline is true', () => {
        assert.equal(
            OrderService.calculateOnlinePaymentDiscount({ subtotal: 1000, couponDiscount: 0, isOnline: true }),
            50
        );
        assert.equal(
            OrderService.calculateOnlinePaymentDiscount({ subtotal: 1000, couponDiscount: 200, isOnline: true }),
            40
        );
        assert.equal(
            OrderService.calculateOnlinePaymentDiscount({ subtotal: 1000, couponDiscount: 0, isOnline: false }),
            0
        );
        assert.equal(
            OrderService.calculateOnlinePaymentDiscount({ subtotal: 500, couponDiscount: 600, isOnline: true }),
            0
        );
    });

    it('2. OrderService.create (COD) rejects ONLINE/CARD/UPI payment methods to prevent payment bypass', async () => {
        assert.ok(sampleProduct, 'Sample product must exist in DB');
        const weight = sampleProduct.netWeights?.[0]?.weight || 'Single Pack';

        for (const spoofedMethod of ['ONLINE', 'CARD', 'UPI']) {
            await assert.rejects(
                () =>
                    OrderService.create({
                        items: [{ productId: sampleProduct._id.toString(), weight, quantity: 1 }],
                        shippingAddress: {
                            fullName: 'Security Test User',
                            phone: '9876543210',
                            email: testEmail,
                            addressLine1: '123 Residency Road',
                            city: 'Srinagar',
                            state: 'Jammu & Kashmir',
                            pincode: '190001',
                        },
                        paymentMethod: spoofedMethod,
                    }),
                (err) => err.statusCode === 400
            );
        }
    });

    it('3. OrderService.create (COD) applies 0 onlineDiscount', async () => {
        assert.ok(sampleProduct, 'Sample product must exist in DB');
        const firstWeight = sampleProduct.netWeights?.[0];
        const weight = firstWeight?.weight || 'Single Pack';

        const order = await OrderService.create({
            items: [{ productId: sampleProduct._id.toString(), weight, quantity: 1 }],
            shippingAddress: {
                fullName: 'COD Test User',
                phone: '9876543210',
                email: testEmail,
                addressLine1: '123 Residency Road',
                city: 'Srinagar',
                state: 'Jammu & Kashmir',
                pincode: '190001',
            },
            paymentMethod: 'COD',
        });

        createdOrderNumbers.push(order.orderNumber);
        assert.equal(order.paymentMethod, 'COD');
        assert.equal(order.paymentStatus, 'Pending');
        assert.equal(order.onlineDiscount, 0);
        assert.equal(order.total, order.subtotal + order.shippingFee - order.discount);
    });
});
