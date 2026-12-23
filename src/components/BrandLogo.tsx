import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Bespoke HireIQ AI Brand Mark:
 * Two rising geometric signal pillars ("H" for Hire) bridged by an optical talent-match
 * diamond node (AI intelligence) inside a crisp aurora prism squircle.
 */
export function BrandLogo({ compact = false, size = 'md' }: BrandLogoProps) {
  const iconSize = size === 'lg' ? 'h-11 w-11' : size === 'sm' ? 'h-8 w-8' : 'h-10 w-10';
  const textSize = size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-sm' : 'text-[16px]';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className={`relative shrink-0 ${iconSize}`}>
        {/* Soft ambient aurora halo */}
        <div
          aria-hidden="true"
          className="absolute -inset-0.5 rounded-[14px] bg-gradient-to-tr from-violet-600 via-fuchsia-500 to-cyan-400 opacity-35 blur-md"
        />
        <svg
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative h-full w-full drop-shadow-sm"
          role="img"
          aria-label="HireIQ AI logo"
        >
          <defs>
            <linearGradient id="hiq-bg" x1="2" y1="2" x2="46" y2="46" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4F46E5" />
              <stop offset="48%" stopColor="#7C3AED" />
              <stop offset="82%" stopColor="#EC4899" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
            <linearGradient id="hiq-shine" x1="0" y1="0" x2="0" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.32" />
              <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="hiq-spark" x1="20" y1="16" x2="29" y2="31" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#67E8F9" />
              <stop offset="100%" stopColor="#34D399" />
            </linearGradient>
          </defs>

          {/* Rounded squircle body */}
          <rect x="2" y="2" width="44" height="44" rx="13" fill="url(#hiq-bg)" />
          <rect x="2" y="2" width="44" height="44" rx="13" fill="url(#hiq-shine)" />
          <rect x="2.75" y="2.75" width="42.5" height="42.5" rx="12.25" stroke="white" strokeOpacity="0.28" strokeWidth="1.2" />

          {/* Subtle inner neural orbit */}
          <circle cx="24" cy="24" r="15.5" stroke="white" strokeOpacity="0.16" strokeWidth="1" strokeDasharray="3 3" />

          {/* Left H pillar (Candidate) */}
          <rect x="11.5" y="13" width="5.5" height="22" rx="2.75" fill="#FFFFFF" />
          {/* Right H pillar (Role) */}
          <rect x="31" y="13" width="5.5" height="22" rx="2.75" fill="#FFFFFF" />

          {/* AI Optical Spark Bridge (Exact Match Node) */}
          <path
            d="M24 15.5L26.8 21.2L32.5 24L26.8 26.8L24 32.5L21.2 26.8L15.5 24L21.2 21.2L24 15.5Z"
            fill="url(#hiq-spark)"
            stroke="white"
            strokeOpacity="0.65"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />

          {/* Tiny verified AI crown dot */}
          <circle cx="38" cy="10" r="3" fill="#34D399" stroke="#FFFFFF" strokeWidth="1.2" />
        </svg>
      </div>

      {!compact && (
        <div className="min-w-0 leading-none">
          <div className="flex items-center gap-1.5">
            <span className={`font-display font-extrabold tracking-tight text-slate-900 dark:text-white ${textSize}`}>
              Hire<span className="bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-500 bg-clip-text text-transparent dark:from-violet-400 dark:via-pink-400 dark:to-cyan-300">IQ</span>
            </span>
            <span className="rounded-full bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-500 px-1.5 py-0.5 text-[8.5px] font-extrabold uppercase tracking-[0.09em] text-white shadow-sm">
              AI
            </span>
          </div>
          <p className="mt-1 truncate text-[10px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">
            Talent Intelligence OS
          </p>
        </div>
      )}
    </div>
  );
}
