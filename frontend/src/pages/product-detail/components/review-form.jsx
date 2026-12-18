import React, { useEffect, useRef, useState } from 'react';
import { Card, Input, Select, Button } from '../../../components/ui/index.js';
import { Camera, Video, X, Loader2, UserCheck, Play } from 'lucide-react';
import { useUploadReviewMediaMutation } from '../../../services/media.api.js';

const MAX_MEDIA_BYTES = 25 * 1024 * 1024;

export const ReviewForm = ({ user, onSubmitReview }) => {
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [mediaItems, setMediaItems] = useState([]);
  const [uploadError, setUploadError] = useState('');
  const [previewItem, setPreviewItem] = useState(null);
  const objectUrlsRef = useRef([]);

  const addresses = Array.isArray(user?.addresses) ? user.addresses : [];
  const primaryAddress = addresses.find((a) => a.isDefault) || addresses[0];
  const displayName = user?.name || 'Verified Customer';
  const displayLocation = primaryAddress?.city || 'India';

  const [uploadReviewMediaMutation] = useUploadReviewMediaMutation();

  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const isUploadingMedia = mediaItems.some((item) => item.uploading);

  const handleReviewMediaUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadError('');

    for (const file of files) {
      const isImage = file.type.startsWith('image/');
      const isVideo = file.type.startsWith('video/');
      if (!isImage && !isVideo) {
        setUploadError('Please select only image or video files.');
        continue;
      }
      if (file.size > MAX_MEDIA_BYTES) {
        setUploadError(`"${file.name}" exceeds the 25MB size limit.`);
        continue;
      }

      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const previewUrl = URL.createObjectURL(file);
      objectUrlsRef.current.push(previewUrl);
      const kind = isVideo ? 'video' : 'image';

      setMediaItems((prev) => [...prev, { id, kind, previewUrl, url: null, uploading: true }]);

      try {
        const url = await uploadReviewMediaMutation({ file }).unwrap();
        if (!url) {
          throw new Error('Upload failed');
        }
        setMediaItems((prev) =>
          prev.map((item) => (item.id === id ? { ...item, url, uploading: false } : item))
        );
      } catch (err) {
        console.error('Error uploading media:', err);
        setUploadError(err?.data?.message || 'Failed to upload media. Please try again.');
        setMediaItems((prev) => prev.filter((item) => item.id !== id));
      }
    }

    e.target.value = '';
  };

  const handleRemoveMedia = (id) => {
    setMediaItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title || !comment || isUploadingMedia) return;
    const images = mediaItems.filter((m) => m.kind === 'image' && m.url).map((m) => m.url);
    const videos = mediaItems.filter((m) => m.kind === 'video' && m.url).map((m) => m.url);
    onSubmitReview({
      rating,
      title,
      comment,
      images,
      videos,
    });
  };

  return (
    <Card className="mb-8 p-6 space-y-4 max-w-xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-serif-brand text-base font-bold text-brand-emerald">
          Share Your Tasting Note
        </h3>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-brand-text-muted bg-brand-canvas px-2.5 py-1 rounded-full border border-brand-sand">
          <UserCheck className="w-3.5 h-3.5 text-brand-emerald" />
          {displayName} &bull; {displayLocation}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">

        <Select
          label="Rating (1 to 5 Stars)"
          value={rating}
          onChange={(e) => setRating(Number(e.target.value))}
          options={[
            { value: 5, label: '⭐⭐⭐⭐⭐ 5 Stars - Exceptional Kashmir Origin' },
            { value: 4, label: '⭐⭐⭐⭐ 4 Stars - Very Crisp and Fresh' },
            { value: 3, label: '⭐⭐⭐ 3 Stars - Average Quality' },
            { value: 2, label: '⭐⭐ 2 Stars - Below Expectation' },
            { value: 1, label: '⭐ 1 Star - Unsatisfactory' },
          ]}
        />

        <Input
          label="Review Headline"
          type="text"
          required
          placeholder="Crisp kernels with fragrant natural oil..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <div>
          <label className="text-[11px] font-bold text-brand-text-muted block mb-1">
            Review Details
          </label>
          <textarea
            required
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="w-full text-xs p-2.5 rounded-xl border border-brand-sand bg-brand-canvas focus:outline-none focus:border-brand-emerald"
            placeholder="Explain the texture, freshness, aroma, and packaging experience..."
          />
        </div>

        <div>
          <label className="text-[11px] font-bold text-brand-text-muted block mb-1">
            Attach Unboxing Photos &amp; Videos
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 px-3 py-2 bg-brand-canvas hover:bg-brand-sand-subtle text-brand-emerald rounded-lg text-xs font-semibold cursor-pointer border border-brand-gold/40">
              {isUploadingMedia ? (
                <Loader2 className="w-4 h-4 text-brand-gold animate-spin" />
              ) : (
                <span className="flex items-center gap-1">
                  <Camera className="w-4 h-4 text-brand-gold" />
                  <Video className="w-4 h-4 text-brand-gold" />
                </span>
              )}
              <span>{isUploadingMedia ? 'Uploading...' : 'Upload Image / Video'}</span>
              <input
                type="file"
                accept="image/*,video/*"
                multiple
                onChange={handleReviewMediaUpload}
                disabled={isUploadingMedia}
                className="hidden"
              />
            </label>
            <span className="text-[10px] text-brand-text-subtle">
              Optional photos or videos of your unboxing (max 25MB each)
            </span>
          </div>

          {uploadError && (
            <p className="text-[11px] text-red-600 mt-1.5">{uploadError}</p>
          )}

          {mediaItems.length > 0 && (
            <div className="flex flex-wrap gap-2.5 mt-3">
              {mediaItems.map((item) => (
                <div
                  key={item.id}
                  className="relative w-20 h-20 rounded-xl overflow-hidden border border-brand-gold/60 bg-brand-canvas group"
                >
                  {item.kind === 'video' ? (
                    <button
                      type="button"
                      onClick={() => !item.uploading && setPreviewItem(item)}
                      aria-label="Preview uploaded video"
                      className="relative w-full h-full block bg-black cursor-pointer group"
                    >
                      <video
                        src={item.url || item.previewUrl}
                        muted
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity"
                      />
                      {!item.uploading && (
                        <span className="absolute inset-0 flex items-center justify-center bg-black/20">
                          <span className="w-7 h-7 rounded-full bg-white/90 text-brand-emerald flex items-center justify-center shadow">
                            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                          </span>
                        </span>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => !item.uploading && setPreviewItem(item)}
                      aria-label="Preview uploaded image"
                      className="w-full h-full block cursor-zoom-in"
                    >
                      <img
                        src={item.url || item.previewUrl}
                        alt="Review upload preview"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  )}

                  {item.uploading && (
                    <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                      <Loader2 className="w-5 h-5 text-white animate-spin" />
                    </div>
                  )}

                  {!item.uploading && (
                    <button
                      type="button"
                      onClick={() => handleRemoveMedia(item.id)}
                      aria-label="Remove uploaded media"
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/65 hover:bg-black text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <Button type="submit" variant="primary" size="md" className="w-full" disabled={isUploadingMedia}>
          {isUploadingMedia ? 'Waiting for Media Upload...' : 'Submit Certified Review'}
        </Button>
      </form>

      {previewItem && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="relative max-w-3xl w-full flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Close preview"
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {previewItem.kind === 'video' ? (
              <video
                src={previewItem.url || previewItem.previewUrl}
                controls
                autoPlay
                playsInline
                className="max-h-[82vh] max-w-full rounded-2xl bg-black shadow-2xl"
              />
            ) : (
              <img
                src={previewItem.url || previewItem.previewUrl}
                alt="Review upload full preview"
                className="max-h-[82vh] max-w-full object-contain rounded-2xl shadow-2xl"
              />
            )}
          </div>
        </div>
      )}
    </Card>
  );
};

export default ReviewForm;
