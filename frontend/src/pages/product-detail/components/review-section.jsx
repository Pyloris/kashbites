import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Card, Badge, Button, Alert, OptimizedImage, normalizeMediaUrl } from '../../../components/ui/index.js';
import { Star, CheckCircle2, MessageSquarePlus, MapPin, ChevronLeft, ChevronRight, X, Play } from 'lucide-react';

export const ReviewSection = ({
  reviews = [],
  canWriteReview = false,
  showReviewForm,
  onToggleReviewForm,
  reviewSubmitSuccess,
  children,
}) => {
  const [selectedRating, setSelectedRating] = useState(0);
  const trackRef = useRef(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const [activePage, setActivePage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [lightbox, setLightbox] = useState(null); // { items: [{ kind, url }], index: number, author: string }

  useEffect(() => {
    if (!lightbox) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setLightbox(null);
      } else if (e.key === 'ArrowLeft' && lightbox.items.length > 1) {
        setLightbox((prev) =>
          prev ? { ...prev, index: (prev.index - 1 + prev.items.length) % prev.items.length } : null
        );
      } else if (e.key === 'ArrowRight' && lightbox.items.length > 1) {
        setLightbox((prev) =>
          prev ? { ...prev, index: (prev.index + 1) % prev.items.length } : null
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightbox]);

  const openReviewMedia = (review, targetKind, targetIdx) => {
    const items = [
      ...(review.images || []).map((url) => ({ kind: 'image', url })),
      ...(review.videos || []).map((url) => ({ kind: 'video', url })),
    ];
    if (items.length === 0) return;
    const offset = targetKind === 'video' ? (review.images?.length || 0) + targetIdx : targetIdx;
    setLightbox({
      items,
      index: Math.max(0, Math.min(items.length - 1, offset)),
      author: review.author || 'Verified Customer',
    });
  };

  const stats = useMemo(() => {
    const total = reviews.length;
    if (total === 0) {
      return { avg: 0, total: 0, counts: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } };
    }
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let sum = 0;
    for (const r of reviews) {
      const val = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 5)));
      counts[val] += 1;
      sum += val;
    }
    return {
      avg: (sum / total).toFixed(1),
      total,
      counts,
    };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    if (!selectedRating) return reviews;
    return reviews.filter((r) => Math.round(Number(r.rating) || 5) === selectedRating);
  }, [reviews, selectedRating]);

  const syncCarouselState = () => {
    const el = trackRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollPrev(scrollLeft > 4);
    setCanScrollNext(scrollLeft + clientWidth < scrollWidth - 4);
    const pages = clientWidth > 0 ? Math.max(1, Math.ceil((scrollWidth - 4) / clientWidth)) : 1;
    setTotalPages(pages);
    if (pages <= 1) {
      setActivePage(0);
    } else {
      const maxScroll = Math.max(1, scrollWidth - clientWidth);
      const progress = Math.min(1, Math.max(0, scrollLeft / maxScroll));
      setActivePage(Math.round(progress * (pages - 1)));
    }
  };

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollTo({ left: 0, behavior: 'auto' });
    syncCarouselState();
    const onResize = () => syncCarouselState();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [filteredReviews]);

  const scrollByPage = (direction) => {
    const el = trackRef.current;
    if (!el) return;
    const step = el.clientWidth;
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  const scrollToPage = (pageIdx) => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const targetLeft = totalPages > 1 ? (pageIdx / (totalPages - 1)) * maxScroll : 0;
    el.scrollTo({ left: targetLeft, behavior: 'smooth' });
  };

  return (
    <section className="mt-12 pt-10 border-t border-brand-sand space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif-brand text-2xl sm:text-3xl font-bold text-brand-text-display">
            Customer Experiences &amp; Verification
          </h2>
          <p className="text-xs text-brand-text-muted mt-1">
            Real feedback from connoisseurs across India
          </p>
        </div>

        {canWriteReview && (
          <Button
            variant="primary"
            size="md"
            onClick={onToggleReviewForm}
            leftIcon={<MessageSquarePlus className="w-4 h-4" />}
          >
            {showReviewForm ? 'Cancel Review' : 'Write a Review'}
          </Button>
        )}
      </div>

      {canWriteReview && showReviewForm && children}

      {reviewSubmitSuccess && (
        <Alert variant="success">
          Thank you! Your verified review has been published.
        </Alert>
      )}

      {reviews.length === 0 ? (
        <div className="bg-white rounded-2xl border border-brand-sand p-8 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-full bg-brand-gold-tint flex items-center justify-center text-brand-gold-dark">
            <Star className="w-6 h-6" />
          </div>
          <h3 className="font-serif-brand text-lg font-bold text-brand-text-display">
            No reviews yet
          </h3>
          <p className="text-xs text-brand-text-muted max-w-sm mx-auto">
            Have you tried this Kashmir harvest? Share your tasting notes and help fellow connoisseurs.
          </p>
        </div>
      ) : (
        <>
          {/* Rating Summary & Star Breakdown */}
          <div className="bg-white rounded-2xl border border-brand-sand p-5 sm:p-6 shadow-2xs grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-4 flex items-center gap-4 md:border-r md:border-brand-sand md:pr-6">
              <div className="text-center">
                <div className="font-mono text-4xl font-bold text-brand-emerald leading-none">
                  {stats.avg}
                </div>
                <div className="flex items-center justify-center gap-0.5 mt-2">
                  {[...Array(5)].map((_, s) => (
                    <Star
                      key={s}
                      className={`w-3.5 h-3.5 ${
                        s < Math.round(Number(stats.avg))
                          ? 'fill-current text-brand-gold'
                          : 'text-gray-200'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[11px] text-brand-text-muted block mt-1">
                  {stats.total} {stats.total === 1 ? 'review' : 'reviews'}
                </span>
              </div>
              <div className="text-xs text-brand-text-muted leading-relaxed">
                <strong className="text-brand-text-display block">100% Verified Harvests</strong>
                Reviewed by customers who ordered from Srinagar.
              </div>
            </div>

            <div className="md:col-span-8 space-y-1.5">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = stats.counts[star] || 0;
                const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                const isActive = selectedRating === star;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setSelectedRating(isActive ? 0 : star)}
                    className={`w-full flex items-center gap-3 text-xs py-0.5 px-2 rounded-lg transition-colors cursor-pointer ${
                      isActive ? 'bg-brand-emerald-tint/60' : 'hover:bg-brand-canvas/60'
                    }`}
                  >
                    <span className="w-8 font-semibold text-brand-text-display text-left flex items-center gap-1">
                      {star} <Star className="w-3 h-3 fill-current text-brand-gold" />
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-brand-sand/50 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-brand-emerald transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-10 text-right font-mono text-[11px] text-brand-text-muted">
                      {count}
                    </span>
                  </button>
                );
              })}
              {selectedRating > 0 && (
                <div className="pt-1 text-right">
                  <button
                    type="button"
                    onClick={() => setSelectedRating(0)}
                    className="text-[11px] font-bold text-brand-emerald hover:underline cursor-pointer"
                  >
                    Show all {stats.total} reviews
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Review Cards Carousel */}
          {filteredReviews.length === 0 ? (
            <div className="bg-white rounded-2xl border border-brand-sand p-6 text-center space-y-2">
              <p className="text-xs text-brand-text-muted">
                No {selectedRating}-star reviews for this product yet.
              </p>
              <button
                type="button"
                onClick={() => setSelectedRating(0)}
                className="text-xs font-bold text-brand-emerald hover:underline cursor-pointer"
              >
                Show all {stats.total} reviews
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {totalPages > 1 && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs text-brand-text-muted">
                    Showing {filteredReviews.length} {selectedRating ? `${selectedRating}-star ` : ''}
                    {filteredReviews.length === 1 ? 'review' : 'reviews'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => scrollByPage(-1)}
                      disabled={!canScrollPrev}
                      aria-label="Previous reviews"
                      className="w-9 h-9 rounded-full border border-brand-sand bg-white flex items-center justify-center text-brand-text-display hover:bg-brand-canvas disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollByPage(1)}
                      disabled={!canScrollNext}
                      aria-label="Next reviews"
                      className="w-9 h-9 rounded-full border border-brand-sand bg-white flex items-center justify-center text-brand-text-display hover:bg-brand-canvas disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              <div
                ref={trackRef}
                onScroll={syncCarouselState}
                className="flex gap-4 sm:gap-5 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
              >
                {filteredReviews.map((r, i) => {
                  const authorName = r.author || 'Verified Customer';
                  const initial = authorName.trim().charAt(0).toUpperCase();
                  return (
                    <Card
                      key={r._id || i}
                      className="w-full md:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-0.834rem)] shrink-0 snap-start p-5 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-0.5">
                            {[...Array(5)].map((_, s) => (
                              <Star
                                key={s}
                                className={`w-3.5 h-3.5 ${
                                  s < r.rating ? 'fill-current text-brand-gold' : 'text-gray-200'
                                }`}
                              />
                            ))}
                          </div>
                          <Badge variant="origin" size="sm">
                            <CheckCircle2 className="w-3 h-3 mr-1" /> Verified Buyer
                          </Badge>
                        </div>

                        {r.title && (
                          <h4 className="font-serif-brand text-base font-bold text-brand-text-display leading-snug">
                            {r.title}
                          </h4>
                        )}

                        <p className="text-xs text-brand-text-muted leading-relaxed">
                          &ldquo;{r.comment}&rdquo;
                        </p>

                        {((r.images && r.images.length > 0) || (r.videos && r.videos.length > 0)) && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {r.images?.map((img, imgIdx) => (
                              <button
                                key={`img-${imgIdx}`}
                                type="button"
                                onClick={() => openReviewMedia(r, 'image', imgIdx)}
                                aria-label="View review photo in full size"
                                className="w-16 h-16 rounded-xl overflow-hidden border border-brand-sand hover:border-brand-emerald transition-colors cursor-zoom-in shrink-0"
                              >
                                <OptimizedImage
                                  src={img}
                                  alt="Review attachment"
                                  variant="thumb"
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            ))}
                            {r.videos?.map((vid, vidIdx) => (
                              <button
                                key={`vid-${vidIdx}`}
                                type="button"
                                onClick={() => openReviewMedia(r, 'video', vidIdx)}
                                aria-label="Play review video in full view"
                                className="relative w-20 h-16 rounded-xl overflow-hidden border border-brand-sand hover:border-brand-emerald transition-colors bg-black cursor-pointer shrink-0 group"
                              >
                                <video
                                  src={normalizeMediaUrl(vid)}
                                  muted
                                  playsInline
                                  preload="metadata"
                                  className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity"
                                />
                                <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                                  <span className="w-7 h-7 rounded-full bg-white/90 text-brand-emerald flex items-center justify-center shadow">
                                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                                  </span>
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-brand-sand/70 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded-full bg-brand-emerald-tint text-brand-emerald font-bold text-xs flex items-center justify-center shrink-0">
                            {initial}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-brand-text-display truncate">
                              {authorName}
                            </div>
                            {r.location && (
                              <div className="text-[10px] text-brand-text-subtle flex items-center gap-0.5 truncate">
                                <MapPin className="w-2.5 h-2.5 shrink-0" />
                                <span>{r.location}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {r.createdAt && (
                          <span className="text-[10px] text-brand-text-subtle shrink-0">
                            {new Date(r.createdAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-1.5 pt-1">
                  {Array.from({ length: totalPages }).map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => scrollToPage(idx)}
                      aria-label={`Go to review page ${idx + 1}`}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        activePage === idx
                          ? 'w-6 bg-brand-emerald'
                          : 'w-2 bg-brand-sand hover:bg-brand-emerald/40'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Full-detail Media Lightbox */}
      {lightbox && lightbox.items[lightbox.index] && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative max-w-4xl w-full flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between text-white/90 text-xs px-1">
              <span>
                Reviewed by <strong>{lightbox.author}</strong>
                {lightbox.items.length > 1 && ` • ${lightbox.index + 1} / ${lightbox.items.length}`}
              </span>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label="Close media preview"
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative w-full flex items-center justify-center">
              {lightbox.items.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightbox((prev) =>
                      prev ? { ...prev, index: (prev.index - 1 + prev.items.length) % prev.items.length } : null
                    )
                  }
                  aria-label="Previous media"
                  className="absolute left-2 z-10 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              {lightbox.items[lightbox.index].kind === 'video' ? (
                <video
                  key={lightbox.items[lightbox.index].url}
                  src={normalizeMediaUrl(lightbox.items[lightbox.index].url)}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-[82vh] max-w-full rounded-2xl bg-black shadow-2xl"
                />
              ) : (
                <img
                  src={normalizeMediaUrl(lightbox.items[lightbox.index].url)}
                  alt="Review media full view"
                  className="max-h-[82vh] max-w-full object-contain rounded-2xl shadow-2xl"
                />
              )}

              {lightbox.items.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightbox((prev) =>
                      prev ? { ...prev, index: (prev.index + 1) % prev.items.length } : null
                    )
                  }
                  aria-label="Next media"
                  className="absolute right-2 z-10 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default ReviewSection;
