import React from 'react';

interface StaticUniverseFallbackProps {
  activeScene: number;
}

export const StaticUniverseFallback: React.FC<StaticUniverseFallbackProps> = ({
  activeScene
}) => {
  const accentRotation = activeScene === 0 ? 0 : activeScene === 1 ? 14 : -14;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#07111F]"
    >
      {/* Subtle cobalt & gold atmospheric glow positioned over the right/center stage */}
      <div className="absolute right-[-10%] top-1/2 h-[560px] w-[560px] -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(59,130,246,0.22)_0%,rgba(196,154,54,0.14)_36%,transparent_72%)] sm:right-[4%] lg:right-[7%]" />

      {/* Vector globe & multi-angle metallic orbital silhouette */}
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 900 720"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full opacity-80"
      >
        <defs>
          <radialGradient id="u360-globe-fill" cx="42%" cy="38%" r="60%">
            <stop offset="0%" stopColor="#1D4478" />
            <stop offset="55%" stopColor="#0D2242" />
            <stop offset="100%" stopColor="#06101F" />
          </radialGradient>
          <radialGradient id="u360-atmo" cx="50%" cy="50%" r="54%">
            <stop offset="72%" stopColor="rgba(59,130,246,0)" />
            <stop offset="92%" stopColor="rgba(96,165,250,0.3)" />
            <stop offset="100%" stopColor="rgba(217,182,93,0.18)" />
          </radialGradient>
          <linearGradient id="u360-gold-ring" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E6C979" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#C49A36" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.65" />
          </linearGradient>
        </defs>

        <g transform={`translate(625, 345) rotate(${accentRotation})`}>
          {/* Outer atmospheric halo */}
          <circle r="176" fill="url(#u360-atmo)" />

          {/* Sphere base */}
          <circle r="144" fill="url(#u360-globe-fill)" stroke="rgba(217,182,93,0.34)" strokeWidth="1.2" />

          {/* Stylized continent silhouettes */}
          <g fill="#1D477D" stroke="rgba(217,182,93,0.36)" strokeWidth="0.9">
            <path d="M-82,-64 C-52,-78 -18,-68 -8,-44 C4,-20 -12,4 -34,10 C-62,16 -88,-6 -96,-34 Z" />
            <path d="M12,-76 C44,-82 88,-56 96,-22 C104,10 74,48 42,54 C14,60 -8,28 2,-4 C8,-24 -2,-54 12,-76 Z" />
            <path d="M-46,34 C-18,26 8,44 12,74 C14,96 -14,114 -38,104 C-60,94 -64,54 -46,34 Z" />
            <path d="M62,56 C86,52 106,68 102,90 C96,108 66,110 54,94 C44,82 48,60 62,56 Z" />
          </g>

          {/* Latitude/longitude lines */}
          <ellipse rx="144" ry="48" fill="none" stroke="rgba(148,197,255,0.14)" strokeWidth="0.9" />
          <ellipse rx="72" ry="144" fill="none" stroke="rgba(148,197,255,0.14)" strokeWidth="0.9" />

          {/* Three tilted orbital rings */}
          <ellipse
            rx="218"
            ry="68"
            transform="rotate(-18)"
            fill="none"
            stroke="url(#u360-gold-ring)"
            strokeWidth="1.6"
          />
          <ellipse
            rx="252"
            ry="82"
            transform="rotate(24)"
            fill="none"
            stroke="rgba(217,182,93,0.42)"
            strokeWidth="1.2"
          />
          <ellipse
            rx="286"
            ry="94"
            transform="rotate(-42)"
            fill="none"
            stroke="rgba(96,165,250,0.36)"
            strokeWidth="1.1"
            strokeDasharray="6 7"
          />

          {/* Static glowing orbital nodes */}
          <circle cx="-192" cy="48" r="5" fill="#E6C979" />
          <circle cx="204" cy="-36" r="4.5" fill="#E6C979" />
          <circle cx="148" cy="118" r="4" fill="#60A5FA" />
          <circle cx="-130" cy="-148" r="4" fill="#E6C979" />
          <circle cx="52" cy="-214" r="3.5" fill="#60A5FA" />
        </g>
      </svg>
    </div>
  );
};
