import React from 'react';

export type WatermarkVariant = 'mic' | 'breath' | 'coach' | 'radio' | 'challenge' | 'progress' | 'instrument';

interface SectionWatermarkProps {
  variant: WatermarkVariant;
  className?: string;
}

export default function SectionWatermark({ variant, className = '' }: SectionWatermarkProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute -bottom-6 -left-6 text-[#E9BE82] opacity-[0.06] ${className}`}
    >
      {variant === 'mic' && (
        /* Vintage Studio Ribbon/Condenser Microphone */
        <svg viewBox="0 0 220 260" className="w-48 h-56" fill="none" stroke="currentColor" strokeWidth="3">
          <rect x="74" y="22" width="72" height="114" rx="36" />
          <line x1="78" y1="48" x2="142" y2="48" />
          <line x1="74" y1="66" x2="146" y2="66" />
          <line x1="74" y1="84" x2="146" y2="84" />
          <line x1="74" y1="102" x2="146" y2="102" />
          <line x1="78" y1="120" x2="142" y2="120" />
          <line x1="110" y1="22" x2="110" y2="136" strokeOpacity="0.55" />
          <path d="M46 82 v26 c0 35 28 62 64 62 s64-27 64-62 V82" strokeLinecap="round" />
          <circle cx="46" cy="94" r="6" fill="currentColor" />
          <circle cx="174" cy="94" r="6" fill="currentColor" />
          <line x1="110" y1="170" x2="110" y2="226" strokeWidth="4" />
          <path d="M64 234 h92" strokeWidth="5" strokeLinecap="round" />
          <path d="M80 226 h60" strokeWidth="3" strokeLinecap="round" />
        </svg>
      )}

      {variant === 'breath' && (
        /* Concentric Diaphragmatic & Harmonic Waves */
        <svg viewBox="0 0 240 240" className="w-52 h-52" fill="none" stroke="currentColor" strokeWidth="2.5">
          <circle cx="120" cy="120" r="32" />
          <circle cx="120" cy="120" r="58" strokeDasharray="8 6" />
          <circle cx="120" cy="120" r="84" />
          <circle cx="120" cy="120" r="108" strokeDasharray="4 8" />
          <path d="M20 120 Q70 70 120 120 T220 120" strokeWidth="3" />
          <path d="M20 120 Q70 170 120 120 T220 120" strokeOpacity="0.6" />
        </svg>
      )}

      {variant === 'coach' && (
        /* Acoustic Soundboard & Harmonic Resonance Strings */
        <svg viewBox="0 0 240 240" className="w-52 h-52" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M60 190 c-25-28 -25-78 8-105 c28-23 70-18 92 10 c22 28 18 76-12 102 c-26 22-65 20-88-7 Z" />
          <circle cx="114" cy="138" r="24" />
          <circle cx="114" cy="138" r="12" strokeDasharray="3 4" />
          <line x1="114" y1="18" x2="114" y2="114" strokeWidth="4" />
          <line x1="106" y1="22" x2="106" y2="195" strokeOpacity="0.5" />
          <line x1="114" y1="22" x2="114" y2="195" strokeOpacity="0.5" />
          <line x1="122" y1="22" x2="122" y2="195" strokeOpacity="0.5" />
          <path d="M168 48 c16 14 24 36 22 58" strokeLinecap="round" />
          <path d="M186 36 c22 20 32 50 30 82" strokeLinecap="round" />
        </svg>
      )}

      {variant === 'radio' && (
        /* Vintage Vinyl Disc + Broadcast Radio Tower */
        <svg viewBox="0 0 240 240" className="w-52 h-52" fill="none" stroke="currentColor" strokeWidth="2.5">
          <circle cx="112" cy="128" r="88" />
          <circle cx="112" cy="128" r="66" strokeOpacity="0.7" />
          <circle cx="112" cy="128" r="46" strokeOpacity="0.5" />
          <circle cx="112" cy="128" r="24" />
          <circle cx="112" cy="128" r="6" fill="currentColor" />
          <path d="M174 36 A50 50 0 0 1 214 76" strokeLinecap="round" strokeWidth="3" />
          <path d="M182 20 A70 70 0 0 1 228 66" strokeLinecap="round" strokeWidth="3" />
        </svg>
      )}

      {variant === 'challenge' && (
        /* Classical Laurel & Tuning Fork Crest */
        <svg viewBox="0 0 240 240" className="w-52 h-52" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M100 44 v76 c0 16 40 16 40 0 V44" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="120" y1="132" x2="120" y2="200" strokeWidth="4" strokeLinecap="round" />
          <circle cx="120" cy="208" r="8" />
          <path d="M72 178 C42 152 38 106 58 70" strokeLinecap="round" />
          <path d="M168 178 C198 152 202 106 182 70" strokeLinecap="round" />
          <path d="M52 132 l14 -6 M48 106 l14 -2 M54 82 l12 4" strokeLinecap="round" />
          <path d="M188 132 l-14 -6 M192 106 l-14 -2 M186 82 l-12 4" strokeLinecap="round" />
        </svg>
      )}

      {variant === 'progress' && (
        /* Acoustic Chart & Feather Quill */
        <svg viewBox="0 0 240 220" className="w-52 h-48" fill="none" stroke="currentColor" strokeWidth="2.5">
          <polyline points="24,168 68,128 108,144 152,88 206,54" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="68" cy="128" r="5" fill="currentColor" />
          <circle cx="108" cy="144" r="5" fill="currentColor" />
          <circle cx="152" cy="88" r="5" fill="currentColor" />
          <circle cx="206" cy="54" r="6" fill="currentColor" />
          <line x1="24" y1="186" x2="214" y2="186" strokeOpacity="0.6" />
          <line x1="24" y1="36" x2="24" y2="186" strokeOpacity="0.6" />
        </svg>
      )}

      {variant === 'instrument' && (
        /* Acoustic Lyre & String Resonance Crest */
        <svg viewBox="0 0 240 240" className="w-52 h-52" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M72 48 C48 92 54 156 120 198 C186 156 192 92 168 48" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M58 54 h124" strokeWidth="4" strokeLinecap="round" />
          <line x1="92" y1="54" x2="92" y2="178" strokeOpacity="0.7" />
          <line x1="110" y1="54" x2="110" y2="192" strokeOpacity="0.7" />
          <line x1="128" y1="54" x2="128" y2="192" strokeOpacity="0.7" />
          <line x1="146" y1="54" x2="146" y2="178" strokeOpacity="0.7" />
          <circle cx="120" cy="134" r="24" strokeDasharray="5 5" />
          <rect x="88" y="198" width="64" height="14" rx="7" />
        </svg>
      )}
    </div>
  );
}
