import React, { useState } from 'react';
import { ArrowRight, ShieldCheck, Award, Mountain, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { Button } from '../../../components/ui/index.js';

/**
 * Add new hero videos here. When multiple videos are present,
 * the hero automatically advances on video end and renders switcher pills.
 */
const HERO_VIDEOS = [
  {
    id: 'kashmiri-almonds',
    kicker: 'DIRECT FROM KASHMIR VALLEY ORCHARDS',
    title: 'Pure Kashmiri Mamra Almonds & Valley Harvests',
    subtitle:
      'Centennial Himalayan orchard harvests naturally rich in virgin oils and authentic crunch. Hand-picked, unbleached, and sealed fresh in Srinagar.',
    badge: 'Mamra Almonds',
    videoSrc: '/assets/videos/almond.mp4',
    ctaText: 'Explore Full Catalog',
  },
];

export const HeroSectionV2 = ({ onExplore }) => {
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);

  const currentVideo = HERO_VIDEOS[currentVideoIndex];
  const hasMultipleVideos = HERO_VIDEOS.length > 1;

  const handleVideoEnded = () => {
    if (hasMultipleVideos) {
      setCurrentVideoIndex((prev) => (prev + 1) % HERO_VIDEOS.length);
    }
  };

  return (
    <section className="relative overflow-hidden text-brand-text-light min-h-[540px] lg:min-h-[620px] flex flex-col justify-between bg-brand-emerald-darker">
      {/* Full-bleed Hero Background Video */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <video
          key={currentVideo.videoSrc}
          src={currentVideo.videoSrc}
          autoPlay
          muted={isMuted}
          loop={!hasMultipleVideos}
          playsInline
          onEnded={handleVideoEnded}
          className="w-full h-full object-cover object-center"
        />

        {/* Dual-layer scrim overlay to guarantee text legibility & contrast */}
        <div className="absolute inset-0 bg-gradient-to-r from-brand-emerald-darker/90 via-brand-emerald-darker/70 to-brand-emerald-darker/35"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-brand-emerald-darker/80 via-transparent to-black/30"></div>
      </div>

      {/* Main Hero Content */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-24 relative z-10 flex-1 flex items-center">
        <div className="max-w-2xl flex flex-col justify-center">
          <div className="inline-flex items-center gap-2 mb-5">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-brand-gold bg-brand-emerald-dark/90 backdrop-blur-sm px-3.5 py-1.5 rounded-full border border-brand-gold/30">
              <Sparkles className="w-3.5 h-3.5 text-brand-gold" />
              {currentVideo.kicker}
            </span>
          </div>

          <h1 className="font-serif-brand text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-brand-text-light leading-[1.12] mb-5">
            {currentVideo.title}
          </h1>

          <p className="text-base sm:text-lg text-brand-sand-light leading-relaxed max-w-xl mb-8 font-normal">
            {currentVideo.subtitle}
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <Button
              variant="gold"
              size="lg"
              onClick={() => onExplore?.('all')}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              {currentVideo.ctaText}
            </Button>
          </div>

          {hasMultipleVideos && (
            <div className="flex flex-wrap items-center gap-2 mt-10 pt-6 border-t border-brand-emerald/40">
              <span className="text-xs text-brand-text-subtle font-medium mr-2">Now Playing:</span>
              {HERO_VIDEOS.map((video, idx) => (
                <button
                  key={video.id}
                  type="button"
                  onClick={() => setCurrentVideoIndex(idx)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    currentVideoIndex === idx
                      ? 'bg-brand-gold text-brand-emerald-dark font-bold shadow-sm'
                      : 'bg-brand-emerald-dark/80 text-brand-sand-light hover:bg-brand-emerald'
                  }`}
                >
                  {video.badge}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sound Toggle */}
        <button
          type="button"
          onClick={() => setIsMuted((prev) => !prev)}
          aria-label={isMuted ? 'Unmute background video' : 'Mute background video'}
          className="absolute bottom-6 right-4 sm:right-6 lg:right-8 p-2.5 rounded-full bg-brand-emerald-dark/80 hover:bg-brand-emerald-dark text-brand-sand-light border border-brand-gold/30 backdrop-blur-sm transition-colors cursor-pointer"
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-brand-gold" />}
        </button>
      </div>

      {/* Bottom Trust Strip */}
      <div className="relative z-10 border-t border-brand-emerald/30 bg-brand-emerald-deep/95 backdrop-blur-sm py-4 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-around gap-4 text-xs text-brand-emerald-light">
          <div className="flex items-center gap-2">
            <Mountain className="w-4 h-4 text-brand-gold" />
            <span>100% Kashmir Valley Harvest</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-brand-gold" />
            <span>FSSAI & Directorate of Horticulture Certified</span>
          </div>
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-brand-gold" />
            <span>Hermetic Cold Nitrogen Packing in Srinagar</span>
          </div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-brand-gold" />
            <span>Air Express Direct to Your Doorstep</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSectionV2;
