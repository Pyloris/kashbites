import React, { useEffect, useMemo, useState } from 'react';

const RAISIN_VARIANTS = [
  { fill: '#D4A853', highlight: '#F3D899', stroke: '#9F7425' }, // Golden Kishmish
  { fill: '#C58F32', highlight: '#E7BF71', stroke: '#8A5E14' }, // Amber Raisin
  { fill: '#8DB654', highlight: '#BEDC8C', stroke: '#5A7F28' }, // Green Kashmiri Raisin
  { fill: '#6E4726', highlight: '#9D6D44', stroke: '#4A2D15' }, // Black/Sun-dried Raisin
];

const RaisinSvg = ({ variant, size }) => (
  <svg
    width={size}
    height={size * 1.3}
    viewBox="0 0 24 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M12 2C7.2 2 4 7.5 4 15.5C4 23.5 7.5 30 12 30C16.5 30 20 23.5 20 15.5C20 7.5 16.8 2 12 2Z"
      fill={variant.fill}
      stroke={variant.stroke}
      strokeWidth="1.2"
    />
    <path
      d="M8.5 9C7.8 12.2 7.8 17.5 9 21.5"
      stroke={variant.highlight}
      strokeWidth="1.8"
      strokeLinecap="round"
      opacity="0.75"
    />
    <path
      d="M14.5 11C15.2 14 15 18 14 21"
      stroke={variant.stroke}
      strokeWidth="1"
      strokeLinecap="round"
      opacity="0.45"
    />
  </svg>
);

export const RaisinConfetti = () => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 6000);
    return () => clearTimeout(timer);
  }, []);

  const particles = useMemo(
    () =>
      Array.from({ length: 34 }, (_, idx) => {
        const left = ((idx * 29 + 7) % 96) + 2;
        const delay = ((idx * 13) % 20) * 0.12;
        const duration = 3.2 + ((idx * 7) % 14) * 0.15;
        const size = 14 + (idx % 4) * 3;
        const sway = (idx % 2 === 0 ? 1 : -1) * (18 + (idx % 5) * 8);
        const rotate = (idx % 2 === 0 ? 1 : -1) * (180 + (idx % 4) * 90);
        const variant = RAISIN_VARIANTS[idx % RAISIN_VARIANTS.length];
        return { id: idx, left, delay, duration, size, sway, rotate, variant };
      }),
    []
  );

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 pointer-events-none z-50 overflow-hidden"
      aria-hidden="true"
    >
      <style>{`
        @keyframes kashbites-raisin-fall {
          0% {
            transform: translate3d(0, -10vh, 0) rotate(0deg);
            opacity: 0;
          }
          10% {
            opacity: 0.95;
          }
          85% {
            opacity: 0.9;
          }
          100% {
            transform: translate3d(var(--sway), 108vh, 0) rotate(var(--rot));
            opacity: 0;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .kashbites-raisin-particle {
            display: none;
          }
        }
      `}</style>

      {particles.map((p) => (
        <div
          key={p.id}
          className="kashbites-raisin-particle absolute -top-10"
          style={{
            left: `${p.left}%`,
            '--sway': `${p.sway}px`,
            '--rot': `${p.rotate}deg`,
            animation: `kashbites-raisin-fall ${p.duration}s cubic-bezier(0.25, 0.46, 0.45, 0.94) ${p.delay}s forwards`,
          }}
        >
          <RaisinSvg variant={p.variant} size={p.size} />
        </div>
      ))}
    </div>
  );
};

export default RaisinConfetti;
