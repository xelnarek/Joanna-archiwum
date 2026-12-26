import React from 'react';

const PETALS = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${4 + (i * 5.2) % 92}%`,
  delay: `${(i % 6) * 0.16}s`,
  duration: `${2.4 + (i % 5) * 0.28}s`,
  drift: `${(i % 2 === 0 ? 1 : -1) * (25 + (i % 4) * 18)}px`,
  spin: `${280 + (i % 5) * 90}deg`,
  size: 12 + (i % 4) * 4,
  color: i % 3 === 0 ? '#7A1E2C' : i % 3 === 1 ? '#C44257' : '#D98A8A',
}));

export function RosePetals({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
      {PETALS.map((p) => (
        <span
          key={p.id}
          className="animate-petal absolute top-0 block"
          style={
            {
              left: p.left,
              width: p.size,
              height: p.size * 1.25,
              borderRadius: '65% 35% 60% 40% / 55% 45% 55% 45%',
              backgroundColor: p.color,
              boxShadow: '0 2px 6px rgba(91, 20, 32, 0.2)',
              '--delay': p.delay,
              '--duration': p.duration,
              '--drift': p.drift,
              '--spin': p.spin,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
