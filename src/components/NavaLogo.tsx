import React from 'react';

interface NavaLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

export default function NavaLogo({ size = 'md' }: NavaLogoProps) {
  const dimensions =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-14 h-14' : 'w-9 h-9';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${dimensions} shrink-0`}
      aria-label="نشان نوا"
    >
      <rect width="64" height="64" rx="18" fill="#17171B" stroke="#F5B544" strokeOpacity="0.32" strokeWidth="1.75" />
      {/* Acoustic heart-wave silhouette in dusty rose, candlelit amber & soft ivory */}
      <rect x="11" y="21" width="6" height="17" rx="3" fill="#F5B544" />
      <rect x="20" y="14" width="6" height="31" rx="3" fill="#F5B544" />
      <rect x="29" y="20" width="6" height="31" rx="3" fill="#F5F5F2" />
      <rect x="38" y="14" width="6" height="31" rx="3" fill="#F5B544" />
      <rect x="47" y="21" width="6" height="17" rx="3" fill="#F5B544" />
    </svg>
  );
}
