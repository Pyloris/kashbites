import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  ChevronLeft,
  ChevronRight,
  X,
  Instagram,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useGetReelsQuery } from '../../../services/reels.api.js';
import { normalizeMediaUrl } from '../../../components/ui/OptimizedImage.jsx';

export const ReelsSection = ({
  className = 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-6',
}) => {
  const { data: reels = [], isLoading } = useGetReelsQuery(20);
  const trackRef = useRef(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const [activeIndex, setActiveIndex] = useState(null);
  const [isMuted, setIsMuted] = useState(false);

  const syncScrollState = () => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollPrev(el.scrollLeft > 4);
    setCanScrollNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    syncScrollState();
    window.addEventListener('resize', syncScrollState);
    return () => window.removeEventListener('resize', syncScrollState);
  }, [reels]);

  useEffect(() => {
    if (activeIndex === null) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActiveIndex(null);
      } else if (e.key === 'ArrowLeft' && reels.length > 1) {
        setActiveIndex((prev) => (prev === null ? null : (prev - 1 + reels.length) % reels.length));
      } else if (e.key === 'ArrowRight' && reels.length > 1) {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % reels.length));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, reels.length]);

  const scrollTrack = (direction) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * Math.max(280, el.clientWidth * 0.75), behavior: 'smooth' });
  };

  if (isLoading || reels.length === 0) {
    return null;
  }

  const activeReel = activeIndex !== null ? reels[activeIndex] : null;

  return (
    <section className={className}>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-brand-emerald">
            Community Reels
          </span>
          <h2 className="font-serif-brand text-2xl sm:text-4xl font-bold text-brand-text-display">
            Unboxed by Our Customers
          </h2>
          <p className="text-xs sm:text-sm text-brand-text-muted">
            Real moments, recipes, and unboxing reels from KashBites lovers across India.
          </p>
        </div>

        {(canScrollPrev || canScrollNext) && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollTrack(-1)}
              disabled={!canScrollPrev}
              aria-label="Previous reels"
              className="w-9 h-9 rounded-full border border-brand-sand bg-white flex items-center justify-center text-brand-text-display hover:bg-brand-sand-light disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollTrack(1)}
              disabled={!canScrollNext}
              aria-label="Next reels"
              className="w-9 h-9 rounded-full border border-brand-sand bg-white flex items-center justify-center text-brand-text-display hover:bg-brand-sand-light disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Horizontal 9:16 Reel Track */}
      <div
        ref={trackRef}
        onScroll={syncScrollState}
        className="flex gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
        {reels.map((reel, idx) => (
          <button
            key={reel._id || idx}
            type="button"
            onClick={() => setActiveIndex(idx)}
            className="group relative w-[260px] sm:w-[300px] lg:w-[310px] shrink-0 snap-start rounded-2xl overflow-hidden bg-black aspect-[9/16] text-left border border-brand-sand/60 shadow-sm hover:shadow-xl transition-all cursor-pointer"
          >
            <video
              src={normalizeMediaUrl(reel.videoUrl)}
              poster={normalizeMediaUrl(reel.thumbnailUrl) || undefined}
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />

            {/* Top/bottom subtle scrim */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/20" />

            {/* Instagram Handle Pill */}
            {reel.instaHandle && (
              <span className="absolute top-3.5 left-3.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-xs text-white text-[11px] font-semibold">
                <Instagram className="w-3.5 h-3.5" />
                @{reel.instaHandle.replace(/^@+/, '')}
              </span>
            )}

            {/* Subtle hover-only play/expand button since video auto-plays */}
            <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <span className="w-12 h-12 rounded-full bg-white/90 text-brand-emerald flex items-center justify-center shadow-lg">
                <Play className="w-5 h-5 fill-current ml-0.5" />
              </span>
            </span>

            {/* Bottom Meta */}
            <div className="absolute bottom-0 inset-x-0 p-4 text-white space-y-1">
              <p className="text-xs font-semibold text-brand-gold line-clamp-1">
                {reel.customerName}
              </p>
              <h3 className="font-serif-brand text-base font-bold leading-snug line-clamp-2">
                {reel.title}
              </h3>
              {reel.description && (
                <p className="text-xs text-white/85 line-clamp-2 leading-snug">
                  {reel.description}
                </p>
              )}
            </div>
          </button>
        ))}
      </div>

      {/* Full-Screen Reel Player Modal */}
      {activeReel && (
        <div
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setActiveIndex(null)}
        >
          {/* Close button - fixed top-right on mobile so it never overlaps the video or mute toggle */}
          <button
            type="button"
            onClick={() => setActiveIndex(null)}
            aria-label="Close reel"
            className="fixed top-3 right-3 z-60 w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer md:hidden"
          >
            <X className="w-5 h-5" />
          </button>

          <div
            className="relative w-full max-w-4xl my-auto flex flex-col md:flex-row items-center md:items-stretch justify-center gap-3 md:gap-4 pt-10 md:pt-0 pb-2 md:pb-0"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close (desktop) */}
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              aria-label="Close reel"
              className="hidden md:flex absolute -top-11 right-0 z-20 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Video Container */}
            <div className="relative h-[58dvh] sm:h-[64dvh] md:h-auto md:w-[360px] md:max-h-[82vh] aspect-[9/16] rounded-2xl overflow-hidden bg-black shadow-2xl shrink-0">
              <video
                key={activeReel.videoUrl}
                src={normalizeMediaUrl(activeReel.videoUrl)}
                controls
                autoPlay
                loop
                muted={isMuted}
                playsInline
                className="w-full h-full object-cover"
              />

              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/55 hover:bg-black/75 text-white flex items-center justify-center cursor-pointer"
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              {reels.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveIndex((prev) => (prev - 1 + reels.length) % reels.length)}
                    aria-label="Previous reel"
                    className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveIndex((prev) => (prev + 1) % reels.length)}
                    aria-label="Next reel"
                    className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {/* Side / Bottom Info Card */}
            <div className="w-full max-w-[360px] md:max-w-xs bg-white/10 border border-white/15 backdrop-blur-md rounded-2xl p-4 sm:p-5 text-white flex flex-col justify-between gap-3">
              <div className="space-y-3">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-brand-gold uppercase tracking-wider">
                    {activeReel.customerName}
                  </p>
                  {activeReel.instaHandle && (
                    <a
                      href={activeReel.instaUrl || `https://instagram.com/${activeReel.instaHandle.replace(/^@+/, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-white/85 hover:text-brand-gold transition-colors"
                    >
                      <Instagram className="w-3.5 h-3.5" />
                      <span>@{activeReel.instaHandle.replace(/^@+/, '')}</span>
                    </a>
                  )}
                </div>

                <h3 className="font-serif-brand text-xl font-bold leading-snug">
                  {activeReel.title}
                </h3>

                {activeReel.description && (
                  <p className="text-xs text-white/80 leading-relaxed whitespace-pre-line">
                    {activeReel.description}
                  </p>
                )}
              </div>

              {reels.length > 1 && (
                <div className="pt-3 border-t border-white/15 text-[11px] text-white/60">
                  Reel {activeIndex + 1} of {reels.length} &middot; Use arrow keys to browse
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default ReelsSection;
