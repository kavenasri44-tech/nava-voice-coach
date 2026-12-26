import React from 'react';
import {
  AudioWaveform,
  BookOpen,
  Bookmark,
  Compass,
  Disc3,
  Feather,
  Headphones,
  Mic,
  MoonStar,
  Radio,
  Sparkles,
  Star,
  Sun,
  Trophy,
  Users,
  Wind,
} from 'lucide-react';

/**
 * Dedicated minimal line marks for every Nava program and section.
 * One amber accent, no emoji icons, no decorative initial letters.
 */
export type NavaMarkName =
  | 'night-story'
  | 'book-summary'
  | 'poet-week'
  | 'radio'
  | 'hafez'
  | 'voice-card'
  | 'challenge'
  | 'studio'
  | 'coaches'
  | 'karaoke'
  | 'instrument'
  | 'poetry'
  | 'discover'
  | 'community'
  | 'morning'
  | 'education'
  | 'talk'
  | 'night'
  | 'dawn'
  | 'breath';

const LUCIDE_MARKS: Partial<
  Record<NavaMarkName, React.ComponentType<{ className?: string; strokeWidth?: number }>>
> = {
  'night-story': MoonStar,
  'book-summary': Bookmark,
  'poet-week': Feather,
  radio: Radio,
  hafez: Star,
  'voice-card': AudioWaveform,
  challenge: Trophy,
  studio: Disc3,
  coaches: Headphones,
  karaoke: Mic,
  poetry: BookOpen,
  discover: Compass,
  community: Users,
  morning: Sun,
  education: Sparkles,
  talk: BookOpen,
  night: MoonStar,
  dawn: Wind,
  breath: Wind,
};

/** Hand-drawn tanbur (long-neck lute) line mark for instrument studies. */
function TanburMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M14.5 3.5 20 2l1.5 1.5L20 9" />
      <path d="m14.5 3.5 5 5" />
      <path d="M14.5 3.5 9 9" />
      <path d="M9 9c-2.8.6-5.5 3-5.5 6.2 0 3.1 2.4 5.3 5.3 5.3 3.2 0 5.7-2.7 6.2-5.5" />
      <circle cx="9.2" cy="15" r="1.6" />
      <path d="m12.5 11.5 2 2" />
    </svg>
  );
}

export function NavaMark({
  name,
  className = 'w-6 h-6',
}: {
  name: NavaMarkName;
  className?: string;
}) {
  if (name === 'instrument') return <TanburMark className={className} />;
  const Icon = LUCIDE_MARKS[name] || Radio;
  return <Icon className={className} strokeWidth={1.7} />;
}

/** Amber ring badge used on program/section covers. */
export function NavaMarkBadge({
  name,
  size = 'md',
}: {
  name: NavaMarkName;
  size?: 'sm' | 'md' | 'lg';
}) {
  const box =
    size === 'lg' ? 'w-16 h-16' : size === 'sm' ? 'w-10 h-10' : 'w-12 h-12';
  const icon = size === 'lg' ? 'w-8 h-8' : size === 'sm' ? 'w-5 h-5' : 'w-6 h-6';
  return (
    <span
      className={`${box} rounded-full border border-[#F5B544]/45 bg-[#0A0A0C]/70 text-[#F5B544] flex items-center justify-center shrink-0`}
    >
      <NavaMark name={name} className={icon} />
    </span>
  );
}
