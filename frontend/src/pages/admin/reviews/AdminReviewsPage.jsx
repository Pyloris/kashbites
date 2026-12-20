import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Star,
  Pencil,
  Trash2,
  Search,
  X,
  Camera,
  Video,
  Play,
  Loader2,
  CheckCircle2,
  MapPin,
  Image as ImageIcon,
} from 'lucide-react';
import { adminApi } from '../../../services/admin.api.js';
import { AdminHeader } from '../components/AdminHeader.jsx';
import { normalizeMediaUrl } from '../../../components/ui/OptimizedImage.jsx';

const MAX_MEDIA_BYTES = 25 * 1024 * 1024;

export const AdminReviewsPage = () => {
  const [reviews, setReviews] = useState([]);
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [productFilter, setProductFilter] = useState('all');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Edit modal state
  const [editingReview, setEditingReview] = useState(null);
  const [author, setAuthor] = useState('');
  const [location, setLocation] = useState('');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [verifiedBuyer, setVerifiedBuyer] = useState(true);
  const [images, setImages] = useState([]);
  const [videos, setVideos] = useState([]);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  // Lightbox preview state
  const [previewMedia, setPreviewMedia] = useState(null);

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

  const loadData = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [revRes, prodRes] = await Promise.all([
        adminApi.getReviews(),
        adminApi.getProducts(),
      ]);
      if (revRes.success && Array.isArray(revRes.data)) {
        setReviews(revRes.data);
      } else if (!revRes.success) {
        showError(revRes.message || 'Failed to load reviews');
      }
      if (prodRes.success && Array.isArray(prodRes.data)) {
        setProducts(prodRes.data);
      }
    } catch (err) {
      console.error('Error loading reviews:', err);
      showError('Failed to load reviews');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredReviews = useMemo(() => {
    return reviews.filter((r) => {
      if (productFilter !== 'all' && String(r.productId) !== String(productFilter)) {
        return false;
      }
      if (ratingFilter !== 'all' && Math.round(Number(r.rating) || 5) !== Number(ratingFilter)) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${r.author || ''} ${r.title || ''} ${r.comment || ''} ${r.location || ''} ${r.productName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [reviews, productFilter, ratingFilter, searchQuery]);

  const openEditModal = (review) => {
    setEditingReview(review);
    setAuthor(review.author || '');
    setLocation(review.location || 'India');
    setRating(Number(review.rating) || 5);
    setTitle(review.title || '');
    setComment(review.comment || '');
    setVerifiedBuyer(review.verifiedBuyer !== false);
    setImages(Array.isArray(review.images) ? review.images : []);
    setVideos(Array.isArray(review.videos) ? review.videos : []);
    setModalError('');
  };

  const closeEditModal = () => {
    setEditingReview(null);
    setModalError('');
  };

  const handleMediaUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setModalError('');
    setIsUploadingMedia(true);

    try {
      for (const file of files) {
        const isImage = file.type.startsWith('image/');
        const isVideo = file.type.startsWith('video/');
        if (!isImage && !isVideo) {
          setModalError('Only image and video files are supported.');
          continue;
        }
        if (file.size > MAX_MEDIA_BYTES) {
          setModalError(`"${file.name}" exceeds the 25MB limit.`);
          continue;
        }
        const res = await adminApi.uploadMedia(file, 'reviews');
        const uploadedUrl = res?.data?.url;
        if (res?.success && uploadedUrl) {
          if (isVideo) {
            setVideos((prev) => [...prev, uploadedUrl]);
          } else {
            setImages((prev) => [...prev, uploadedUrl]);
          }
        } else {
          setModalError(res?.message || `Failed to upload "${file.name}".`);
        }
      }
    } catch (err) {
      console.error('Admin review media upload error:', err);
      setModalError('Failed to upload media. Please try again.');
    } finally {
      setIsUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handleSaveReview = async (e) => {
    e.preventDefault();
    if (!editingReview || isUploadingMedia) return;
    if (!author.trim() || !title.trim() || !comment.trim()) {
      setModalError('Author, headline, and review details are required.');
      return;
    }

    setIsSubmitting(true);
    setModalError('');
    try {
      const res = await adminApi.updateReview(editingReview._id, {
        author: author.trim(),
        location: location.trim() || 'India',
        rating: Number(rating),
        title: title.trim(),
        comment: comment.trim(),
        verifiedBuyer,
        images,
        videos,
      });

      if (res.success && res.data) {
        setReviews((prev) =>
          prev.map((r) => (r._id === editingReview._id ? res.data : r))
        );
        closeEditModal();
        showNotice('Review updated cleanly.');
      } else {
        setModalError(res.message || 'Failed to update review.');
      }
    } catch (err) {
      console.error('Error saving review:', err);
      setModalError('Failed to update review.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteReview = async (review) => {
    if (!window.confirm(`Delete review by "${review.author}" on "${review.productName}"?`)) {
      return;
    }
    try {
      const res = await adminApi.deleteReview(review._id);
      if (res.success) {
        setReviews((prev) => prev.filter((r) => r._id !== review._id));
        showNotice('Review deleted.');
      } else {
        showError(res.message || 'Failed to delete review.');
      }
    } catch (err) {
      console.error('Error deleting review:', err);
      showError('Failed to delete review.');
    }
  };

  return (
    <div className="min-h-screen bg-brand-canvas pb-16">
      <AdminHeader
        title="Customer Reviews"
        subtitle="Pick any review, edit copy, and enrich with unboxing photos & videos"
        onRefresh={loadData}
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

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-brand-sand p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-brand-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by reviewer name, city, headline, or review text..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-brand-sand bg-brand-canvas focus:outline-none focus:border-brand-emerald"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
              className="text-xs px-3 py-2 rounded-xl border border-brand-sand bg-brand-canvas text-brand-text-display focus:outline-none focus:border-brand-emerald"
            >
              <option value="all">All Products ({reviews.length})</option>
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>

            <select
              value={ratingFilter}
              onChange={(e) => setRatingFilter(e.target.value)}
              className="text-xs px-3 py-2 rounded-xl border border-brand-sand bg-brand-canvas text-brand-text-display focus:outline-none focus:border-brand-emerald"
            >
              <option value="all">All Ratings</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </select>
          </div>
        </div>

        {/* Reviews Grid */}
        {isLoading ? (
          <div className="bg-white rounded-2xl border border-brand-sand p-12 text-center text-xs text-brand-text-muted">
            Loading customer reviews...
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="bg-white rounded-2xl border border-brand-sand p-12 text-center space-y-2">
            <p className="text-sm font-semibold text-brand-text-display">No reviews match your filter</p>
            <p className="text-xs text-brand-text-muted">Try clearing your search or selecting another product.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredReviews.map((r) => {
              const imgCount = r.images?.length || 0;
              const vidCount = r.videos?.length || 0;
              return (
                <div
                  key={r._id}
                  className="bg-white rounded-2xl border border-brand-sand p-5 flex flex-col justify-between gap-4 shadow-2xs hover:shadow-md transition-shadow"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-brand-emerald-tint text-brand-emerald truncate max-w-[200px]">
                        {r.productName}
                      </span>
                      <div className="flex items-center gap-0.5 shrink-0">
                        {[...Array(5)].map((_, s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s < r.rating ? 'fill-current text-brand-gold' : 'text-gray-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <h3 className="font-serif-brand text-sm font-bold text-brand-text-display leading-snug">
                        {r.title}
                      </h3>
                      <p className="text-xs text-brand-text-muted leading-relaxed mt-1 line-clamp-3">
                        &ldquo;{r.comment}&rdquo;
                      </p>
                    </div>

                    {(imgCount > 0 || vidCount > 0) && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {r.images?.map((img, idx) => (
                          <button
                            key={`img-${idx}`}
                            type="button"
                            onClick={() => setPreviewMedia({ kind: 'image', url: img })}
                            className="w-12 h-12 rounded-lg overflow-hidden border border-brand-sand cursor-zoom-in"
                          >
                            <img src={normalizeMediaUrl(img)} alt="Review" className="w-full h-full object-cover" />
                          </button>
                        ))}
                        {r.videos?.map((vid, idx) => (
                          <button
                            key={`vid-${idx}`}
                            type="button"
                            onClick={() => setPreviewMedia({ kind: 'video', url: vid })}
                            className="relative w-14 h-12 rounded-lg overflow-hidden border border-brand-sand bg-black cursor-pointer"
                          >
                            <video
                              src={normalizeMediaUrl(vid)}
                              muted
                              playsInline
                              preload="metadata"
                              className="w-full h-full object-cover opacity-80"
                            />
                            <span className="absolute inset-0 flex items-center justify-center">
                              <span className="w-5 h-5 rounded-full bg-white/90 text-brand-emerald flex items-center justify-center">
                                <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                              </span>
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-brand-sand/70 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-brand-text-display truncate">
                        {r.author}
                      </div>
                      <div className="text-[10px] text-brand-text-subtle flex items-center gap-1 truncate">
                        <MapPin className="w-2.5 h-2.5 shrink-0" />
                        <span>{r.location || 'India'}</span>
                        <span>&bull;</span>
                        <span className="inline-flex items-center gap-0.5">
                          <ImageIcon className="w-2.5 h-2.5" /> {imgCount + vidCount}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(r)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-brand-emerald-tint text-brand-emerald hover:bg-brand-emerald hover:text-white transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteReview(r)}
                        aria-label="Delete review"
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Edit Review Modal */}
      {editingReview && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={closeEditModal}
        >
          <div
            className="bg-white rounded-3xl border border-brand-sand shadow-xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-serif-brand text-xl font-bold text-brand-text-display">
                  Edit Review
                </h2>
                <p className="text-xs text-brand-text-muted mt-0.5">
                  {editingReview.productName} &bull; Updates cleanly with no edit badge or timestamp trace
                </p>
              </div>
              <button
                type="button"
                onClick={closeEditModal}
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

            <form onSubmit={handleSaveReview} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-brand-text-muted block mb-1">
                    Reviewer Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-brand-sand bg-brand-canvas focus:outline-none focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-brand-text-muted block mb-1">
                    City / Location
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-brand-sand bg-brand-canvas focus:outline-none focus:border-brand-emerald"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <div>
                  <label className="text-[11px] font-bold text-brand-text-muted block mb-1">
                    Star Rating
                  </label>
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="w-full text-xs p-2.5 rounded-xl border border-brand-sand bg-brand-canvas focus:outline-none focus:border-brand-emerald"
                  >
                    <option value={5}>5 Stars</option>
                    <option value={4}>4 Stars</option>
                    <option value={3}>3 Stars</option>
                    <option value={2}>2 Stars</option>
                    <option value={1}>1 Star</option>
                  </select>
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-brand-text-display p-2.5 rounded-xl border border-brand-sand bg-brand-canvas cursor-pointer">
                  <input
                    type="checkbox"
                    checked={verifiedBuyer}
                    onChange={(e) => setVerifiedBuyer(e.target.checked)}
                    className="rounded accent-brand-emerald"
                  />
                  Verified Buyer Badge
                </label>
              </div>

              <div>
                <label className="text-[11px] font-bold text-brand-text-muted block mb-1">
                  Review Headline *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-brand-sand bg-brand-canvas focus:outline-none focus:border-brand-emerald"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-brand-text-muted block mb-1">
                  Review Details *
                </label>
                <textarea
                  required
                  rows={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-brand-sand bg-brand-canvas focus:outline-none focus:border-brand-emerald"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-brand-text-muted block mb-1">
                  Photos &amp; Videos
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3 py-2 bg-brand-canvas hover:bg-brand-sand-light text-brand-emerald rounded-xl text-xs font-semibold cursor-pointer border border-brand-gold/40">
                    {isUploadingMedia ? (
                      <Loader2 className="w-4 h-4 text-brand-gold animate-spin" />
                    ) : (
                      <span className="flex items-center gap-1">
                        <Camera className="w-4 h-4 text-brand-gold" />
                        <Video className="w-4 h-4 text-brand-gold" />
                      </span>
                    )}
                    <span>{isUploadingMedia ? 'Uploading...' : 'Add Photos / Videos'}</span>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      multiple
                      onChange={handleMediaUpload}
                      disabled={isUploadingMedia}
                      className="hidden"
                    />
                  </label>
                  <span className="text-[10px] text-brand-text-subtle">
                    Supports images &amp; videos (max 25MB each)
                  </span>
                </div>

                {(images.length > 0 || videos.length > 0) && (
                  <div className="flex flex-wrap gap-2.5 mt-3">
                    {images.map((img, idx) => (
                      <div
                        key={`edit-img-${idx}`}
                        className="relative w-20 h-20 rounded-xl overflow-hidden border border-brand-gold/60 bg-brand-canvas"
                      >
                        <button
                          type="button"
                          onClick={() => setPreviewMedia({ kind: 'image', url: img })}
                          className="w-full h-full block cursor-zoom-in"
                        >
                          <img src={normalizeMediaUrl(img)} alt="Review" className="w-full h-full object-cover" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                          aria-label="Remove image"
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/65 hover:bg-black text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                    {videos.map((vid, idx) => (
                      <div
                        key={`edit-vid-${idx}`}
                        className="relative w-20 h-20 rounded-xl overflow-hidden border border-brand-gold/60 bg-black"
                      >
                        <button
                          type="button"
                          onClick={() => setPreviewMedia({ kind: 'video', url: vid })}
                          className="relative w-full h-full block cursor-pointer"
                        >
                          <video
                            src={normalizeMediaUrl(vid)}
                            muted
                            playsInline
                            preload="metadata"
                            className="w-full h-full object-cover opacity-85"
                          />
                          <span className="absolute inset-0 flex items-center justify-center">
                            <span className="w-7 h-7 rounded-full bg-white/90 text-brand-emerald flex items-center justify-center">
                              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                            </span>
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setVideos((prev) => prev.filter((_, i) => i !== idx))}
                          aria-label="Remove video"
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/65 hover:bg-black text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-brand-sand">
                <button
                  type="button"
                  onClick={closeEditModal}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-brand-text-muted hover:bg-brand-canvas cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isUploadingMedia}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-brand-emerald text-white hover:bg-brand-emerald-dark disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full-size Media Preview Modal */}
      {previewMedia && (
        <div
          className="fixed inset-0 z-60 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewMedia(null)}
        >
          <div
            className="relative max-w-3xl w-full flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewMedia(null)}
                aria-label="Close preview"
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {previewMedia.kind === 'video' ? (
              <video
                src={normalizeMediaUrl(previewMedia.url)}
                controls
                autoPlay
                playsInline
                className="max-h-[82vh] max-w-full rounded-2xl bg-black shadow-2xl"
              />
            ) : (
              <img
                src={normalizeMediaUrl(previewMedia.url)}
                alt="Review media preview"
                className="max-h-[82vh] max-w-full object-contain rounded-2xl shadow-2xl"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminReviewsPage;
