import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { AdminService } from '../src/services/admin.service.js';
import { Category } from '../src/database/models/categories.model.js';
import { Product } from '../src/database/models/products.model.js';
import { categoriesStore, productsStore } from '../src/data/store.js';

describe('Admin Categories CRUD & Guarded Delete Suite', () => {
    const testCatId = `test-cat-${Date.now()}`;
    const testProductSlug = `test-prod-for-cat-${Date.now()}`;
    let createdProductId = null;

    before(async () => {
        if (mongoose.connection.readyState === 0) {
            await mongoose.connect('mongodb://localhost:27017/kashbites').catch(() => {});
        }
    });

    after(async () => {
        if (createdProductId) {
            await AdminService.deleteProduct({ id: createdProductId }).catch(() => {});
        }
        if (mongoose.connection.readyState === 1) {
            await Product.deleteOne({ slug: testProductSlug }).catch(() => {});
            await Category.deleteOne({ id: testCatId }).catch(() => {});
        }
        const pIdx = productsStore.findIndex((p) => p.slug === testProductSlug);
        if (pIdx !== -1) productsStore.splice(pIdx, 1);
        const cIdx = categoriesStore.findIndex((c) => c.id === testCatId);
        if (cIdx !== -1) categoriesStore.splice(cIdx, 1);

        await mongoose.disconnect().catch(() => {});
    });

    it('1. createCategory creates a new category and rejects duplicates', async () => {
        const created = await AdminService.createCategory({
            id: testCatId,
            name: 'Test Saffron Category',
            description: 'Initial test description',
        });

        assert.equal(created.id, testCatId);
        assert.equal(created.name, 'Test Saffron Category');
        assert.equal(created.description, 'Initial test description');
        assert.equal(created.productCount, 0);

        await assert.rejects(
            () => AdminService.createCategory({ id: testCatId, name: 'Duplicate' }),
            (err) => err.statusCode === 409
        );
    });

    it('2. updateCategory updates name and description while preserving id', async () => {
        const updated = await AdminService.updateCategory({
            id: testCatId,
            name: 'Updated Kashmiri Saffron',
            description: 'Updated provenance description',
        });

        assert.equal(updated.id, testCatId);
        assert.equal(updated.name, 'Updated Kashmiri Saffron');
        assert.equal(updated.description, 'Updated provenance description');

        await assert.rejects(
            () => AdminService.updateCategory({ id: 'non-existent-cat-xyz', name: 'Nope' }),
            (err) => err.statusCode === 404
        );
    });

    it('3. deleteCategory rejects deletion when a product is assigned to the category', async () => {
        const product = await AdminService.createProduct({
            name: 'Test Saffron Product',
            slug: testProductSlug,
            category: testCatId,
            tagline: 'Pure Pampore Saffron',
            description: 'Test product for category delete guard',
            price: 999,
            originalPrice: 1299,
        });
        createdProductId = product._id || product.id || testProductSlug;

        await assert.rejects(
            () => AdminService.deleteCategory({ id: testCatId }),
            (err) => err.statusCode === 400 && /product\(s\) are assigned/i.test(err.message)
        );
    });

    it('4. deleteCategory succeeds once all products in the category are removed', async () => {
        if (createdProductId) {
            await AdminService.deleteProduct({ id: createdProductId });
            createdProductId = null;
        }

        const result = await AdminService.deleteCategory({ id: testCatId });
        assert.equal(result.deleted, true);
        assert.equal(result.id, testCatId);

        const list = await AdminService.getCategories();
        assert.equal(list.some((c) => c.id === testCatId), false);
    });
});
