import React, { useId } from 'react';

/** The mark: an H crossed by a wave of data. Its bars take the text color of the parent. */
const HesaflowMark: React.FC<{ className?: string }> = ({ className }) => {
  const gid = useId();
  return (
    <svg
      viewBox="0 0 44 40"
      role="img"
      aria-label="Hesaflow"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={`${gid}-wave`} x1="8" y1="16" x2="36" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2563eb" />
          <stop offset="1" stopColor="#60a5fa" />
        </linearGradient>
      </defs>

      {/* Incoming data */}
      <g fill={`url(#${gid}-wave)`}>
        <rect x="1.5" y="20.5" width="3.6" height="3.6" rx="1" />
        <rect x="6" y="25.5" width="2.7" height="2.7" rx="0.8" opacity="0.8" />
        <rect x="1" y="27" width="2.1" height="2.1" rx="0.6" opacity="0.55" />
      </g>

      {/* Bars of the H */}
      <rect x="13" y="6" width="6" height="28" rx="3" fill="currentColor" />
      <rect x="27" y="6" width="6" height="28" rx="3" fill="currentColor" />

      {/* Wave */}
      <path
        d="M9 25.5 C 13 20.5, 17 20.5, 21 24 C 25 27.5, 29 27.5, 34 22.5"
        fill="none"
        stroke="#93c5fd"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.75"
      />
      <path
        d="M9 21 C 13 15.5, 17 15.5, 21 19.5 C 25 23.5, 29 23.5, 34 18"
        fill="none"
        stroke={`url(#${gid}-wave)`}
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
};

export default HesaflowMark;
