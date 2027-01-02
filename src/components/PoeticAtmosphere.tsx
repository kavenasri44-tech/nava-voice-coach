import React from 'react';

/**
 * Minimal dark backdrop: one soft amber aura drifting slowly behind content.
 * Compositor-only and disabled under prefers-reduced-motion (see index.css).
 */
export default function PoeticAtmosphere() {
  return (
    <div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      <div
        className="nava-aura absolute -top-32 -right-24 w-[26rem] h-[26rem] rounded-full blur-[120px]"
        style={{ background: 'rgba(245, 181, 68, 0.08)' }}
      />
      <div
        className="nava-aura-slow absolute bottom-[-12rem] left-1/4 w-[24rem] h-[24rem] rounded-full blur-[130px]"
        style={{ background: 'rgba(245, 181, 68, 0.05)' }}
      />
    </div>
  );
}
