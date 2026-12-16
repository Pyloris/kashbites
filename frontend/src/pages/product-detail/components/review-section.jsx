import React, { useMemo, useState } from 'react';
import { Card, Badge, Button, Alert, OptimizedImage } from '../../../components/ui/index.js';
import { Star, CheckCircle2, MessageSquarePlus, MapPin } from 'lucide-react';

export const ReviewSection = ({
  reviews = [],
  showReviewForm,
  onToggleReviewForm,
  reviewSubmitSuccess,
  children,
}) => {
  const [selectedRating, setSelectedRating] = useState(0);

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

  const gridColsClass =
    filteredReviews.length === 1
      ? 'grid-cols-1 max-w-2xl'
      : filteredReviews.length === 2
      ? 'grid-cols-1 md:grid-cols-2'
      : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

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

        <Button
          variant="primary"
          size="md"
          onClick={onToggleReviewForm}
          leftIcon={<MessageSquarePlus className="w-4 h-4" />}
        >
          {showReviewForm ? 'Cancel Review' : 'Write a Review'}
        </Button>
      </div>

      {showReviewForm && children}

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

          {/* Review Cards */}
          <div className={`grid ${gridColsClass} gap-4 sm:gap-5`}>
            {filteredReviews.map((r, i) => {
              const authorName = r.author || 'Verified Customer';
              const initial = authorName.trim().charAt(0).toUpperCase();
              return (
                <Card
                  key={r._id || i}
                  className="p-5 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow"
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

                    {r.images && r.images.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {r.images.map((img, imgIdx) => (
                          <OptimizedImage
                            key={imgIdx}
                            src={img}
                            alt="Review attachment"
                            variant="thumb"
                            className="w-14 h-14 object-cover rounded-xl border border-brand-sand"
                          />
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
        </>
      )}
    </section>
  );
};

export default ReviewSection;
