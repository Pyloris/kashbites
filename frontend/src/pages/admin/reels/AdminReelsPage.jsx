import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Video,
  Camera,
  Play,
  Loader2,
  CheckCircle2,
  Instagram,
  Eye,
  EyeOff,
} from 'lucide-react';
import { adminApi } from '../../../services/admin.api.js';
import { AdminHeader } from '../components/AdminHeader.jsx';

const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export const AdminReelsPage = () => {
  const [reels, setReels] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingReel, setEditingReel] = useState(null);
  const [customerName, setCustomerName] = useState('');
  const [instaHandle, setInstaHandle] = useState('');
  const [instaUrl, setInstaUrl] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [isUploadingThumb, setIsUploadingThumb] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  // Preview modal
  const [previewReel, setPreviewReel] = useState(null);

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

  const loadReels = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const res = await adminApi.getReels();
      if (res.success && Array.isArray(res.data)) {
        setReels(res.data);
      } else if (!res.success) {
        showError(res.message || 'Failed to load reels');
      }
    } catch (err) {
      console.error('Error loading reels:', err);
      showError('Failed to load reels');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadReels();
  }, [loadReels]);

  const openCreateModal = () => {
    setEditingReel(null);
    setCustomerName('');
    setInstaHandle('');
    setInstaUrl('');
    setTitle('');
    setDescription('');
    setVideoUrl('');
    setThumbnailUrl('');
    setSortOrder(0);
    setIsActive(true);
    setModalError('');
    setShowModal(true);
  };

  const openEditModal = (reel) => {
    setEditingReel(reel);
    setCustomerName(reel.customerName || '');
    setInstaHandle(reel.instaHandle || '');
    setInstaUrl(reel.instaUrl || '');
    setTitle(reel.title || '');
    setDescription(reel.description || '');
    setVideoUrl(reel.videoUrl || '');
    setThumbnailUrl(reel.thumbnailUrl || '');
    setSortOrder(Number(reel.sortOrder) || 0);
    setIsActive(reel.isActive !== false);
    setModalError('');
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingReel(null);
    setModalError('');
  };

  const handleVideoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setModalError('');
    if (!file.type.startsWith('video/')) {
      setModalError('Please select a valid video file (MP4, WebM, MOV).');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setModalError(`"${file.name}" exceeds the 50MB video limit.`);
      e.target.value = '';
      return;
    }

    setIsUploadingVideo(true);
    try {
      const res = await adminApi.uploadMedia(file, 'reels');
      const url = res?.data?.url;
      if (res?.success && url) {
        setVideoUrl(url);
      } else {
        setModalError(res?.message || 'Failed to upload video.');
      }
    } catch (err) {
      console.error('Reel video upload error:', err);
      setModalError('Failed to upload video.');
    } finally {
      setIsUploadingVideo(false);
      e.target.value = '';
    }
  };

  const handleThumbUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setModalError('');
    if (!file.type.startsWith('image/')) {
      setModalError('Please select a valid image file for the cover thumbnail.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setModalError(`"${file.name}" exceeds the 10MB image limit.`);
      e.target.value = '';
      return;
    }

    setIsUploadingThumb(true);
    try {
      const res = await adminApi.uploadMedia(file, 'reels');
      const url = res?.data?.url;
      if (res?.success && url) {
        setThumbnailUrl(url);
      } else {
        setModalError(res?.message || 'Failed to upload cover image.');
      }
    } catch (err) {
      console.error('Reel thumbnail upload error:', err);
      setModalError('Failed to upload cover image.');
    } finally {
      setIsUploadingThumb(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isUploadingVideo || isUploadingThumb) return;
    if (!customerName.trim() || !title.trim() || !videoUrl.trim()) {
      setModalError('Customer name, title, and video are required.');
      return;
    }

    setIsSubmitting(true);
    setModalError('');
    const payload = {
      customerName: customerName.trim(),
      instaHandle: instaHandle.trim(),
      instaUrl: instaUrl.trim(),
      title: title.trim(),
      description: description.trim(),
      videoUrl: videoUrl.trim(),
      thumbnailUrl: thumbnailUrl.trim(),
      sortOrder: Number(sortOrder) || 0,
      isActive,
    };

    try {
      const res = editingReel
        ? await adminApi.updateReel(editingReel._id, payload)
        : await adminApi.createReel(payload);

      if (res.success && res.data) {
        if (editingReel) {
          setReels((prev) => prev.map((r) => (r._id === editingReel._id ? res.data : r)));
          showNotice('Reel updated successfully.');
        } else {
          setReels((prev) => [res.data, ...prev]);
          showNotice('Reel published successfully.');
        }
        closeModal();
      } else {
        setModalError(res.message || 'Failed to save reel.');
      }
    } catch (err) {
      console.error('Save reel error:', err);
      setModalError('Failed to save reel.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (reel) => {
    try {
      const res = await adminApi.updateReel(reel._id, { isActive: !reel.isActive });
      if (res.success && res.data) {
        setReels((prev) => prev.map((r) => (r._id === reel._id ? res.data : r)));
        showNotice(res.data.isActive ? 'Reel is now visible on storefront.' : 'Reel hidden from storefront.');
      }
    } catch {
      showError('Failed to update reel visibility.');
    }
  };

  const handleDelete = async (reel) => {
    if (!window.confirm(`Delete reel "${reel.title}" by ${reel.customerName}?`)) {
      return;
    }
    try {
      const res = await adminApi.deleteReel(reel._id);
      if (res.success) {
        setReels((prev) => prev.filter((r) => r._id !== reel._id));
        showNotice('Reel deleted.');
      } else {
        showError(res.message || 'Failed to delete reel.');
      }
    } catch {
      showError('Failed to delete reel.');
    }
  };

  return (
    <div className="min-h-screen bg-brand-canvas pb-16">
      <AdminHeader
        title="Customer Reels"
        subtitle="Upload unboxing reels with customer name, Instagram handle, title, description & video"
        onRefresh={loadReels}
        isRefreshing={isRefreshing}
      />

      <div className="max-w-7xl mx-auto px-6 py-6 space-y-6">
        {toastMessage && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}
        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
            {errorMessage}
          </div>
        )}

        <div className="flex items-center justify-between gap-4">
          <p className="text-xs text-brand-text-muted font-medium">
            {reels.length} {reels.length === 1 ? 'reel' : 'reels'} uploaded
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-emerald text-white text-xs font-bold hover:bg-brand-emerald-dark transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Upload Reel
          </button>
        </div>

        {isLoading ? (
          <div className="bg-white rounded-2xl border border-brand-sand p-12 text-center text-xs text-brand-text-muted">
            Loading reels...
          </div>
        ) : reels.length === 0 ? (
          <div className="bg-white rounded-2xl border border-brand-sand p-12 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-brand-emerald-tint text-brand-emerald flex items-center justify-center">
              <Video className="w-6 h-6" />
            </div>
            <h3 className="font-serif-brand text-lg font-bold text-brand-text-display">
              No reels uploaded yet
            </h3>
            <p className="text-xs text-brand-text-muted max-w-sm mx-auto">
              Upload customer unboxing videos or Instagram reels to display in the Reels carousel below &ldquo;Buy more, pay less&rdquo;.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-emerald text-white text-xs font-bold hover:bg-brand-emerald-dark cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Upload First Reel
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {reels.map((reel) => (
              <div
                key={reel._id}
                className="bg-white rounded-2xl border border-brand-sand overflow-hidden shadow-2xs flex flex-col justify-between"
              >
                <button
                  type="button"
                  onClick={() => setPreviewReel(reel)}
                  className="relative aspect-[9/16] max-h-80 w-full bg-black overflow-hidden cursor-pointer group"
                >
                  {reel.thumbnailUrl ? (
                    <img
                      src={reel.thumbnailUrl}
                      alt={reel.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <video
                      src={reel.videoUrl}
                      muted
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity"
                    />
                  )}
                  <span className="absolute inset-0 bg-black/25 flex items-center justify-center">
                    <span className="w-11 h-11 rounded-full bg-white/90 text-brand-emerald flex items-center justify-center shadow">
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </span>
                  </span>
                  <span
                    className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      reel.isActive
                        ? 'bg-emerald-500 text-white'
                        : 'bg-black/65 text-white/90'
                    }`}
                  >
                    {reel.isActive ? 'Live' : 'Hidden'}
                  </span>
                </button>

                <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-brand-emerald truncate">{reel.customerName}</span>
                      {reel.instaHandle && (
                        <span className="inline-flex items-center gap-0.5 text-brand-text-subtle truncate">
                          <Instagram className="w-3 h-3 shrink-0" />
                          @{reel.instaHandle.replace(/^@+/, '')}
                        </span>
                      )}
                    </div>
                    <h3 className="font-serif-brand text-sm font-bold text-brand-text-display line-clamp-1">
                      {reel.title}
                    </h3>
                    {reel.description && (
                      <p className="text-[11px] text-brand-text-muted line-clamp-2">
                        {reel.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-2.5 border-t border-brand-sand/70 flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(reel)}
                      title={reel.isActive ? 'Hide from storefront' : 'Show on storefront'}
                      className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold text-brand-text-muted hover:bg-brand-canvas cursor-pointer"
                    >
                      {reel.isActive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      {reel.isActive ? 'Hide' : 'Show'}
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(reel)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-brand-emerald-tint text-brand-emerald hover:bg-brand-emerald hover:text-white transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(reel)}
                        aria-label="Delete reel"
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upload / Edit Reel Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={closeModal}
        >
          <div
            className="bg-white rounded-3xl border border-brand-sand shadow-xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-serif-brand text-xl font-bold text-brand-text-display">
                  {editingReel ? 'Edit Reel' : 'Upload Customer Reel'}
                </h2>
                <p className="text-xs text-brand-text-muted mt-0.5">
                  Shown in the Reels carousel right below &ldquo;Buy more, pay less&rdquo;.
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="w-8 h-8 rounded-full hover:bg-brand-canvas flex items-center justify-center text-brand-text-muted cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                {modalError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-brand-text-muted block mb-1">
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Owais Majeed"
                    className="w-full text-xs p-2.5 rounded-xl border border-brand-sand bg-brand-canvas focus:outline-none focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-brand-text-muted block mb-1">
                    Instagram Handle
                  </label>
                  <input
                    type="text"
                    value={instaHandle}
                    onChange={(e) => setInstaHandle(e.target.value)}
                    placeholder="e.g. @owais.majeed"
                    className="w-full text-xs p-2.5 rounded-xl border border-brand-sand bg-brand-canvas focus:outline-none focus:border-brand-emerald"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-brand-text-muted block mb-1">
                  Instagram Link (optional)
                </label>
                <input
                  type="url"
                  value={instaUrl}
                  onChange={(e) => setInstaUrl(e.target.value)}
                  placeholder="https://instagram.com/reel/... (auto-links to handle if empty)"
                  className="w-full text-xs p-2.5 rounded-xl border border-brand-sand bg-brand-canvas focus:outline-none focus:border-brand-emerald"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-brand-text-muted block mb-1">
                  Reel Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Fresh Mamra Almonds Unboxing"
                  className="w-full text-xs p-2.5 rounded-xl border border-brand-sand bg-brand-canvas focus:outline-none focus:border-brand-emerald"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-brand-text-muted block mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short caption or story about this customer reel..."
                  className="w-full text-xs p-2.5 rounded-xl border border-brand-sand bg-brand-canvas focus:outline-none focus:border-brand-emerald"
                />
              </div>

              {/* Video Upload */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-brand-text-muted block">
                  Reel Video * (MP4 / WebM / MOV, max 50MB)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-brand-canvas hover:bg-brand-sand-light text-brand-emerald rounded-xl text-xs font-semibold cursor-pointer border border-brand-gold/40">
                    {isUploadingVideo ? (
                      <Loader2 className="w-4 h-4 text-brand-gold animate-spin" />
                    ) : (
                      <Video className="w-4 h-4 text-brand-gold" />
                    )}
                    <span>{isUploadingVideo ? 'Uploading Video...' : videoUrl ? 'Replace Video' : 'Upload Video'}</span>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handleVideoUpload}
                      disabled={isUploadingVideo}
                      className="hidden"
                    />
                  </label>
                  {videoUrl && (
                    <span className="text-[11px] text-emerald-700 font-medium">
                      Video uploaded &amp; ready
                    </span>
                  )}
                </div>

                {videoUrl && (
                  <div className="relative w-28 aspect-[9/16] rounded-xl overflow-hidden border border-brand-gold/60 bg-black mt-2">
                    <video src={videoUrl} muted playsInline preload="metadata" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setVideoUrl('')}
                      aria-label="Remove video"
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              {/* Optional Cover Thumbnail Upload */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-brand-text-muted block">
                  Cover Thumbnail (optional, image max 10MB)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-brand-canvas hover:bg-brand-sand-light text-brand-emerald rounded-xl text-xs font-semibold cursor-pointer border border-brand-sand">
                    {isUploadingThumb ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Camera className="w-4 h-4" />
                    )}
                    <span>{isUploadingThumb ? 'Uploading Cover...' : thumbnailUrl ? 'Replace Cover' : 'Upload Cover'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleThumbUpload}
                      disabled={isUploadingThumb}
                      className="hidden"
                    />
                  </label>
                  {thumbnailUrl && (
                    <div className="relative w-12 h-16 rounded-lg overflow-hidden border border-brand-sand">
                      <img src={thumbnailUrl} alt="Cover" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setThumbnailUrl('')}
                        aria-label="Remove cover"
                        className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div>
                  <label className="text-[11px] font-bold text-brand-text-muted block mb-1">
                    Sort Order (lower shows first)
                  </label>
                  <input
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-brand-sand bg-brand-canvas focus:outline-none focus:border-brand-emerald"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-brand-text-display p-2.5 rounded-xl border border-brand-sand bg-brand-canvas cursor-pointer mt-4 sm:mt-5">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="rounded accent-brand-emerald"
                  />
                  Show on Storefront
                </label>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-brand-sand">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-brand-text-muted hover:bg-brand-canvas cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isUploadingVideo || isUploadingThumb}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-brand-emerald text-white hover:bg-brand-emerald-dark disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : editingReel ? 'Save Changes' : 'Publish Reel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Video Preview Modal */}
      {previewReel && (
        <div
          className="fixed inset-0 z-60 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewReel(null)}
        >
          <div
            className="relative max-w-sm w-full flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between text-white text-xs">
              <span className="font-semibold truncate">{previewReel.title}</span>
              <button
                type="button"
                onClick={() => setPreviewReel(null)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <video
              src={previewReel.videoUrl}
              controls
              autoPlay
              loop
              playsInline
              className="w-full aspect-[9/16] max-h-[82vh] rounded-2xl bg-black object-cover shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminReelsPage;
