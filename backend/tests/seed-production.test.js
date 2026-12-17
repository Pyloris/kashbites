import test from 'node:test';
import assert from 'node:assert/strict';
import {
    categoriesStore,
    productsStore,
    couponsStore,
    offersStore,
    usersStore,
    ordersStore,
    reviewsStore,
    webhookLogsStore,
} from '../src/data/store.js';
import { isStrongAdminPassword } from '../src/workers/seed.worker.js';

test('production store arrays are empty (no pre-seeded demo data)', () => {
    assert.equal(categoriesStore.length, 0);
    assert.equal(productsStore.length, 0);
    assert.equal(couponsStore.length, 0);
    assert.equal(offersStore.length, 0);
    assert.equal(usersStore.length, 0);
    assert.equal(ordersStore.length, 0);
    assert.equal(reviewsStore.length, 0);
    assert.equal(webhookLogsStore.length, 0);
});

test('isStrongAdminPassword enforces length and character complexity', () => {
    assert.equal(isStrongAdminPassword('admin123'), false);
    assert.equal(isStrongAdminPassword('alllowercasepassword1!'), false);
    assert.equal(isStrongAdminPassword('NoSpecialChar1234'), false);
    assert.equal(isStrongAdminPassword('Short1!Aa'), false);
    assert.equal(isStrongAdminPassword('KashBites#Admin2026!'), true);
});
