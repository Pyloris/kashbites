import React, { useState, useEffect, useCallback } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { adminApi } from '../../../services/admin.api.js';
import { AdminHeader } from '../components/AdminHeader.jsx';

export const AdminCategoriesPage = () => {
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [modalError, setModalError] = useState('');

  const [id, setId] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const showNotice = (msg) => {
    setErrorMessage('');
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const showError = (msg) => {
    setToastMessage('');
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(''), 5000);
  };

  const loadCategories = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const res = await adminApi.getCategories();
      if (res.success && Array.isArray(res.data)) {
        setCategories(res.data);
      } else if (!res.success) {
        showError(res.message || 'Failed to load categories');
      }
    } catch (err) {
      console.error('Error loading categories:', err);
      showError('Failed to load categories');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openCreateModal = () => {
    setEditingCategory(null);
    setId('');
    setName('');
    setDescription('');
    setModalError('');
    setShowModal(true);
  };

  const openEditModal = (cat) => {
    setEditingCategory(cat);
    setId(cat.id || cat.slug || '');
    setName(cat.name || '');
    setDescription(cat.description || '');
    setModalError('');
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingCategory(null);
    setModalError('');
  };

  const handleSubmitCategory = async (e) => {
    e.preventDefault();
    if (!name.trim() || (!editingCategory && !id.trim())) return;

    setIsSubmitting(true);
    setModalError('');

    try {
      const res = editingCategory
        ? await adminApi.updateCategory(editingCategory.id || editingCategory._id, {
            name: name.trim(),
            description: description.trim(),
          })
        : await adminApi.createCategory({
            id: id.trim().toLowerCase(),
            name: name.trim(),
            description: description.trim(),
          });

      if (res.success) {
        showNotice(
          editingCategory
            ? `Category "${name.trim()}" updated successfully`
            : `Category "${name.trim()}" added successfully`
        );
        closeModal();
        loadCategories();
      } else {
        setModalError(
          res.message ||
            (editingCategory ? 'Failed to update category' : 'Failed to create category')
        );
      }
    } catch (err) {
      console.error('Save category error:', err);
      setModalError('Unexpected error while saving category');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    const productCount = cat.productCount ?? cat.count ?? 0;
    if (productCount > 0) {
      showError(
        `Cannot delete "${cat.name}" because ${productCount} product(s) are assigned to it.`
      );
      return;
    }

    const catId = cat.id || cat._id;
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;

    try {
      const res = await adminApi.deleteCategory(catId);
      if (res.success) {
        showNotice(`Deleted category "${cat.name}"`);
        loadCategories();
      } else {
        showError(res.message || 'Failed to delete category');
      }
    } catch (err) {
      console.error('Delete category error:', err);
      showError('Failed to delete category');
    }
  };

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Category Architecture"
        subtitle="Manage product classification, descriptions and harvest collection groupings"
        onRefresh={loadCategories}
        isRefreshing={isRefreshing}
        actions={
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-brand-emerald hover:bg-brand-emerald-dark text-brand-gold text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Category</span>
          </button>
        }
      />

      <div className="p-6 space-y-6 max-w-7xl mx-auto">
        {toastMessage && (
          <div className="p-3.5 rounded-xl bg-brand-emerald-tint border border-brand-emerald/30 text-xs text-brand-emerald font-semibold">
            {toastMessage}
          </div>
        )}

        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
            {errorMessage}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-brand-sand/70 shadow-2xs overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-brand-canvas text-brand-text-muted uppercase text-[10px] tracking-wider border-b border-brand-sand/70">
              <tr>
                <th className="py-3 px-4 font-bold">Category Identifier</th>
                <th className="py-3 px-4 font-bold">Display Name</th>
                <th className="py-3 px-4 font-bold">Description</th>
                <th className="py-3 px-4 font-bold">Products Count</th>
                <th className="py-3 px-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-sand/60">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-8 px-4 text-center text-brand-text-muted">
                    Loading categories...
                  </td>
                </tr>
              ) : categories.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-4 text-center text-brand-text-muted">
                    No categories found. Click "Add Category" to create one.
                  </td>
                </tr>
              ) : (
                categories.map((c) => {
                  const productCount = c.productCount ?? c.count ?? 0;
                  const hasProducts = productCount > 0;
                  return (
                    <tr key={c._id || c.id} className="hover:bg-brand-canvas/50 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-brand-emerald">
                        {c.id || c.slug}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-brand-text-display">
                        {c.name}
                      </td>
                      <td className="py-3.5 px-4 text-brand-text-muted max-w-md">
                        {c.description || '—'}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-brand-text-display">
                        {productCount} items
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => openEditModal(c)}
                            className="p-1.5 rounded-lg text-brand-text-subtle hover:text-brand-emerald hover:bg-brand-emerald-tint transition-colors cursor-pointer"
                            title="Edit category"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteCategory(c)}
                            disabled={hasProducts}
                            className={`p-1.5 rounded-lg transition-colors ${
                              hasProducts
                                ? 'text-brand-text-subtle/40 cursor-not-allowed'
                                : 'text-brand-text-subtle hover:text-red-600 hover:bg-red-50 cursor-pointer'
                            }`}
                            title={
                              hasProducts
                                ? `Cannot delete: ${productCount} product(s) assigned`
                                : 'Delete category'
                            }
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-brand-sand">
            <div className="flex items-center justify-between pb-3 border-b border-brand-sand">
              <h3 className="font-serif-brand text-lg font-bold text-brand-text-display">
                {editingCategory ? 'Edit Category' : 'Create New Category'}
              </h3>
              <button
                onClick={closeModal}
                className="text-brand-text-subtle hover:text-brand-text-display cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitCategory} className="pt-4 space-y-4 text-xs">
              {modalError && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 font-semibold">
                  {modalError}
                </div>
              )}

              <div>
                <label className="font-bold text-brand-emerald uppercase tracking-wider block mb-1">
                  Category ID / Slug
                </label>
                <input
                  type="text"
                  required
                  disabled={Boolean(editingCategory)}
                  placeholder="e.g. saffron or dry-fruits"
                  value={id}
                  onChange={(e) => setId(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border border-brand-sand text-xs focus:outline-none focus:border-brand-emerald lowercase ${
                    editingCategory ? 'bg-brand-canvas text-brand-text-muted cursor-not-allowed' : ''
                  }`}
                />
                {editingCategory && (
                  <p className="mt-1 text-[11px] text-brand-text-muted">
                    Category identifier cannot be changed after creation.
                  </p>
                )}
              </div>

              <div>
                <label className="font-bold text-brand-emerald uppercase tracking-wider block mb-1">
                  Display Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kashmiri Mongra Saffron"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-brand-sand text-xs focus:outline-none focus:border-brand-emerald"
                />
              </div>

              <div>
                <label className="font-bold text-brand-emerald uppercase tracking-wider block mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Short provenance or product highlight description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-brand-sand text-xs focus:outline-none focus:border-brand-emerald"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-xl border border-brand-sand text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-brand-emerald text-brand-gold font-bold text-xs shadow-md cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting
                    ? 'Saving...'
                    : editingCategory
                      ? 'Save Changes'
                      : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCategoriesPage;
