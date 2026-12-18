import React from 'react';
import { Star, CheckCircle2, MapPin } from 'lucide-react';
import { useGetTopReviewsQuery } from '../../../services/reviews.api.js';
import { Badge, Card } from '../../../components/ui/index.js';

export const HomeTestimonials = () => {
  const { data: reviews = [], isLoading } = useGetTopReviewsQuery(3);

  if (isLoading) {
    return (
      <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-7 w-64 bg-brand-sand/50 rounded animate-pulse mb-6" />
        <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar gap-4 -mx-4 px-4 scroll-px-4 sm:-mx-6 sm:px-6 sm:scroll-px-6 pb-2 md:mx-0 md:px-0 md:scroll-px-0 md:pb-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible">
          {[1, 2, 3].map((n) => (
            <div key={n} className="shrink-0 w-[85%] sm:w-[68%] snap-start md:w-auto h-44 rounded-2xl bg-white border border-brand-sand animate-pulse" />
          ))}
        </div>
      </section>
    );
  }

  if (!reviews || reviews.length === 0) {
    return null;
  }

  return (
    <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-7">
        <span className="text-[11px] font-bold uppercase tracking-wider text-brand-gold-dark block mb-1">
          Verified Customer Stories
        </span>
        <h2 className="font-serif-brand text-2xl sm:text-3xl font-bold text-brand-text-display">
          What our customers say
        </h2>
      </div>

      <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar gap-4 -mx-4 px-4 scroll-px-4 sm:-mx-6 sm:px-6 sm:scroll-px-6 pb-2 md:mx-0 md:px-0 md:scroll-px-0 md:pb-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible">
        {reviews.map((r, idx) => {
          const author = r.author || 'Verified Customer';
          const initial = author.trim().charAt(0).toUpperCase();
          return (
            <Card
              key={r._id || idx}
              className="shrink-0 w-[85%] sm:w-[68%] snap-start md:w-auto p-5 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow"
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
                    <CheckCircle2 className="w-3 h-3 mr-1" /> Verified
                  </Badge>
                </div>

                {r.title && (
                  <h3 className="font-serif-brand text-base font-bold text-brand-text-display leading-snug">
                    {r.title}
                  </h3>
                )}

                <p className="text-xs text-brand-text-muted leading-relaxed line-clamp-3">
                  &ldquo;{r.comment}&rdquo;
                </p>
              </div>

              <div className="pt-3 border-t border-brand-sand/70 flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-brand-emerald-tint text-brand-emerald font-bold text-xs flex items-center justify-center shrink-0">
                  {initial}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-brand-text-display truncate">
                    {author}
                  </div>
                  <div className="text-[10px] text-brand-text-subtle flex items-center gap-1 truncate">
                    {r.location && (
                      <span className="inline-flex items-center gap-0.5">
                        <MapPin className="w-2.5 h-2.5 shrink-0" />
                        {r.location}
                      </span>
                    )}
                    {r.productName && (
                      <span>
                        {r.location ? '· ' : ''}bought {r.productName}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
};

export default HomeTestimonials;
