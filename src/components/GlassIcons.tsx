import React from 'react';

export type GlassIconName =
  | 'menu'
  | 'star'
  | 'tag'
  | 'package'
  | 'location'
  | 'clock'
  | 'search'
  | 'plus'
  | 'check'
  | 'bell'
  | 'user'
  | 'heart'
  | 'card'
  | 'bookmark'
  | 'play'
  | 'camera';

interface GlassIconProps {
  name: GlassIconName;
  size?: number;
  className?: string;
}

/**
 * Monochrome Black & White Liquid Glass duotone icon set
 * harmonized with the Warung D'Carik Soeper Black & White logo
 * and the frosted layered glass aesthetic.
 */
export const GlassIcon: React.FC<GlassIconProps> = ({
  name,
  size = 44,
  className = '',
}) => {
  const uid = React.useId().replace(/:/g, '');
  const glassGradId = `bwGlass-${uid}`;
  const silverGradId = `bwSilver-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={silverGradId} x1="8" y1="8" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="55%" stopColor="#D4D4D8" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#71717A" stopOpacity="0.65" />
        </linearGradient>
        <linearGradient id={glassGradId} x1="10" y1="10" x2="38" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
          <stop offset="50%" stopColor="#E4E4E7" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#18181B" stopOpacity="0.72" />
        </linearGradient>
      </defs>

      {/* Monochrome Black & White Frosted Container */}
      <rect
        x="1.5"
        y="1.5"
        width="45"
        height="45"
        rx="11"
        fill="#0B0B0B"
        stroke="rgba(255,255,255,0.16)"
        strokeWidth="1"
      />
      <rect
        x="4.5"
        y="4.5"
        width="39"
        height="39"
        rx="8"
        stroke="rgba(255,255,255,0.06)"
        strokeWidth="0.75"
      />

      {name === 'play' && (
        <>
          <circle cx="20" cy="20" r="9" fill={`url(#${silverGradId})`} />
          <circle cx="26" cy="26" r="10.5" fill={`url(#${glassGradId})`} stroke="rgba(255,255,255,0.42)" strokeWidth="1" />
          <path d="M23.5 21.8L30.5 26L23.5 30.2V21.8Z" fill="#FFFFFF" />
        </>
      )}

      {name === 'camera' && (
        <>
          <path d="M31 19L39 14.5V33.5L31 29V19Z" fill={`url(#${silverGradId})`} />
          <rect x="9" y="14" width="23" height="20" rx="5.5" fill={`url(#${glassGradId})`} stroke="rgba(255,255,255,0.42)" strokeWidth="1" />
          <line x1="13.5" y1="19" x2="19.5" y2="19" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {name === 'menu' && (
        <>
          <circle cx="19" cy="18" r="8" fill={`url(#${silverGradId})`} />
          <path
            d="M12 22.5C12 19.8 14.2 17.5 17 17.5H31C33.8 17.5 36 19.8 36 22.5V31.5C36 34.3 33.8 36.5 31 36.5H17C14.2 36.5 12 34.3 12 31.5V22.5Z"
            fill={`url(#${glassGradId})`}
            stroke="rgba(255,255,255,0.42)"
            strokeWidth="1"
          />
          <line x1="18" y1="25" x2="30" y2="25" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <line x1="18" y1="30" x2="27" y2="30" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {name === 'check' && (
        <>
          <rect x="12" y="11" width="17" height="17" rx="5" fill={`url(#${silverGradId})`} />
          <rect x="16" y="15" width="21" height="21" rx="6" fill={`url(#${glassGradId})`} stroke="rgba(255,255,255,0.44)" strokeWidth="1" />
          <path d="M21.5 25.8L25 29.2L32 21.8" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {name === 'search' && (
        <>
          <rect x="11" y="12" width="16" height="16" rx="5" fill={`url(#${silverGradId})`} />
          <circle cx="24" cy="23" r="9.5" fill={`url(#${glassGradId})`} stroke="rgba(255,255,255,0.44)" strokeWidth="1" />
          <line x1="31" y1="30" x2="37" y2="36" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}

      {name === 'package' && (
        <>
          <rect x="12" y="21" width="19" height="14" rx="4.5" fill={`url(#${silverGradId})`} />
          <rect x="16" y="13" width="21" height="15" rx="4.5" fill={`url(#${glassGradId})`} stroke="rgba(255,255,255,0.42)" strokeWidth="1" />
          <line x1="21" y1="18.5" x2="31" y2="18.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="21" y1="22.5" x2="27" y2="22.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}

      {name === 'plus' && (
        <>
          <rect x="21" y="20" width="16" height="16" rx="5" fill={`url(#${silverGradId})`} />
          <rect x="12" y="12" width="20" height="20" rx="6" fill={`url(#${glassGradId})`} stroke="rgba(255,255,255,0.44)" strokeWidth="1" />
          <path d="M22 17.5V26.5M17.5 22H26.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {name === 'star' && (
        <>
          <path d="M18 26L15 39L24 34.5L33 39L30 26H18Z" fill={`url(#${silverGradId})`} />
          <circle cx="24" cy="20" r="10.5" fill={`url(#${glassGradId})`} stroke="rgba(255,255,255,0.44)" strokeWidth="1" />
          <path
            d="M24 14L25.8 17.8L30 18.4L27 21.3L27.7 25.5L24 23.5L20.3 25.5L21 21.3L18 18.4L22.2 17.8L24 14Z"
            fill="#FFFFFF"
          />
        </>
      )}

      {name === 'tag' && (
        <>
          <path d="M11 35L21 17L31 35H11Z" fill={`url(#${silverGradId})`} />
          <rect x="17" y="12" width="19" height="19" rx="5" fill={`url(#${glassGradId})`} stroke="rgba(255,255,255,0.42)" strokeWidth="1" />
          <circle cx="30.5" cy="17.5" r="2" fill="#FFFFFF" />
        </>
      )}

      {name === 'bell' && (
        <>
          <circle cx="24" cy="34" r="4.5" fill={`url(#${silverGradId})`} />
          <path
            d="M24 11C18.8 11 15 15 15 20V26L12 30.5H36L33 26V20C33 15 29.2 11 24 11Z"
            fill={`url(#${glassGradId})`}
            stroke="rgba(255,255,255,0.44)"
            strokeWidth="1"
          />
          <line x1="24" y1="8.5" x2="24" y2="12" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {name === 'card' && (
        <>
          <circle cx="24" cy="29" r="8.5" fill={`url(#${silverGradId})`} />
          <rect x="11" y="12" width="26" height="17" rx="4.5" fill={`url(#${glassGradId})`} stroke="rgba(255,255,255,0.44)" strokeWidth="1" />
          <line x1="15.5" y1="18" x2="32.5" y2="18" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <line x1="15.5" y1="23" x2="20" y2="23" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {name === 'bookmark' && (
        <>
          <circle cx="19.5" cy="26" r="8.5" fill={`url(#${silverGradId})`} />
          <path
            d="M21 12H33C34.7 12 36 13.3 36 15V37L28.5 31.8L21 37V12Z"
            fill={`url(#${glassGradId})`}
            stroke="rgba(255,255,255,0.44)"
            strokeWidth="1"
          />
          <circle cx="31" cy="17.5" r="2" fill="#FFFFFF" />
        </>
      )}

      {name === 'user' && (
        <>
          <circle cx="16" cy="24" r="6.5" fill={`url(#${silverGradId})`} />
          <circle cx="25.5" cy="16" r="4.5" fill="#FFFFFF" />
          <ellipse cx="26" cy="30.5" rx="10.5" ry="6.5" fill={`url(#${glassGradId})`} stroke="rgba(255,255,255,0.44)" strokeWidth="1" />
        </>
      )}

      {name === 'location' && (
        <>
          <rect x="13" y="25" width="22" height="11" rx="4.5" fill={`url(#${silverGradId})`} />
          <path
            d="M24 10C18.5 10 14 14.3 14 19.6C14 26.8 24 35.5 24 35.5C24 35.5 34 26.8 34 19.6C34 14.3 29.5 10 24 10Z"
            fill={`url(#${glassGradId})`}
            stroke="rgba(255,255,255,0.44)"
            strokeWidth="1"
          />
          <circle cx="24" cy="19.5" r="3" fill="#FFFFFF" />
        </>
      )}

      {name === 'clock' && (
        <>
          <rect x="16" y="25" width="16" height="13" rx="4.5" fill={`url(#${silverGradId})`} />
          <rect x="12" y="13" width="24" height="19" rx="5" fill={`url(#${glassGradId})`} stroke="rgba(255,255,255,0.44)" strokeWidth="1" />
          <line x1="18" y1="10.5" x2="18" y2="14.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <line x1="30" y1="10.5" x2="30" y2="14.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <circle cx="18.5" cy="20" r="1.4" fill="#FFFFFF" />
          <circle cx="24" cy="20" r="1.4" fill="#FFFFFF" />
          <circle cx="29.5" cy="20" r="1.4" fill="#FFFFFF" />
          <circle cx="18.5" cy="25.5" r="1.4" fill="#FFFFFF" />
          <circle cx="24" cy="25.5" r="1.4" fill="#FFFFFF" />
          <circle cx="29.5" cy="25.5" r="1.4" fill="#FFFFFF" />
        </>
      )}

      {name === 'heart' && (
        <>
          <path
            d="M25 36L14.5 25.5C11.5 22.5 11.5 17.5 14.5 14.5C17.5 11.5 22.3 11.5 25 14.5C27.7 11.5 32.5 11.5 35.5 14.5C38.5 17.5 38.5 22.5 35.5 25.5L25 36Z"
            fill={`url(#${silverGradId})`}
          />
          <path
            d="M22.5 36.5L13 27C10.2 24.2 10.2 19.6 13 16.8C15.8 14 20.4 14 23.2 16.8L29.5 23.1L22.5 36.5Z"
            fill={`url(#${glassGradId})`}
            stroke="rgba(255,255,255,0.42)"
            strokeWidth="1"
          />
        </>
      )}
    </svg>
  );
};
