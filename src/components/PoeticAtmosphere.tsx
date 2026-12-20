import React from 'react';

interface FloatingMote {
  id: number;
  right: string;
  top: string;
  size: number;
  kind: 'glow' | 'petal';
  color: string;
  opacity: number;
  duration: string;
  delay: string;
  drift: string;
}

const MOTES: FloatingMote[] = [
  { id: 1, right: '6%', top: '24%', size: 6, kind: 'glow', color: '#E9BE82', opacity: 0.42, duration: '15s', delay: '0s', drift: '-22px' },
  { id: 2, right: '14%', top: '52%', size: 9, kind: 'petal', color: '#E07A8F', opacity: 0.24, duration: '19s', delay: '-4s', drift: '28px' },
  { id: 3, right: '26%', top: '76%', size: 5, kind: 'glow', color: '#F0B6C2', opacity: 0.3, duration: '17s', delay: '-8s', drift: '-16px' },
  { id: 4, right: '42%', top: '18%', size: 4, kind: 'glow', color: '#E9BE82', opacity: 0.35, duration: '21s', delay: '-2s', drift: '18px' },
  { id: 5, right: '68%', top: '34%', size: 10, kind: 'petal', color: '#E8A5B4', opacity: 0.22, duration: '22s', delay: '-9s', drift: '-30px' },
  { id: 6, right: '78%', top: '66%', size: 6, kind: 'glow', color: '#E9BE82', opacity: 0.38, duration: '16s', delay: '-6s', drift: '22px' },
  { id: 7, right: '88%', top: '42%', size: 8, kind: 'petal', color: '#C9A4EB', opacity: 0.2, duration: '20s', delay: '-11s', drift: '-18px' },
  { id: 8, right: '54%', top: '82%', size: 5, kind: 'glow', color: '#FAF3EA', opacity: 0.26, duration: '18s', delay: '-3s', drift: '20px' },
];

/**
 * Lightweight, compositor-only ambient twilight aura with subtle golden motes
 * and delicate blossom petals drifting slowly behind content.
 */
export default function PoeticAtmosphere() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
    >
      {/* Warm candlelit rose aura (top right) */}
      <div
        className="nava-aura absolute -top-28 -right-24 w-[28rem] h-[28rem] rounded-full blur-[110px]"
        style={{ background: 'rgba(212, 106, 132, 0.22)' }}
      />

      {/* Soft amber moonlight aura (top left) */}
      <div
        className="nava-aura-slow absolute top-16 -left-32 w-[26rem] h-[26rem] rounded-full blur-[120px]"
        style={{ background: 'rgba(233, 190, 130, 0.14)' }}
      />

      {/* Velvety twilight iris mist (lower center) */}
      <div
        className="nava-aura absolute bottom-[-10rem] left-1/3 w-[34rem] h-[24rem] rounded-full blur-[130px]"
        style={{ background: 'rgba(138, 86, 168, 0.16)' }}
      />

      {/* Subtle floating starlight motes & delicate blossom petals */}
      {MOTES.map((m) => {
        const style = {
          right: m.right,
          top: m.top,
          width: `${m.size}px`,
          height: `${m.kind === 'petal' ? Math.round(m.size * 1.4) : m.size}px`,
          backgroundColor: m.color,
          boxShadow: m.kind === 'glow' ? `0 0 ${m.size * 2.5}px ${m.color}` : 'none',
          borderRadius: m.kind === 'petal' ? '80% 10% 80% 10%' : '9999px',
          '--mote-opacity': String(m.opacity),
          '--mote-duration': m.duration,
          '--mote-delay': m.delay,
          '--mote-drift': m.drift,
        } as React.CSSProperties;

        return <span key={m.id} className="nava-mote absolute block opacity-0" style={style} />;
      })}
    </div>
  );
}
