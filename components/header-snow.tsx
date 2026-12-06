'use client'

import { useEffect, useState } from 'react'

function isChristmasSeason(d: Date) {
  const m = d.getMonth() + 1
  const day = d.getDate()
  return m === 12 || (m === 1 && day <= 6)
}

type Flake = { left: number; size: number; duration: number; delay: number; drift: number; opacity: number }

function makeFlakes(count: number): Flake[] {
  return Array.from({ length: count }, () => ({
    left: Math.random() * 100,
    size: 2 + Math.random() * 3,
    duration: 6 + Math.random() * 8,
    delay: -Math.random() * 14,
    drift: (Math.random() - 0.5) * 40,
    opacity: 0.35 + Math.random() * 0.5,
  }))
}

export function HeaderSnow() {
  const [flakes, setFlakes] = useState<Flake[] | null>(null)

  useEffect(() => {
    if (isChristmasSeason(new Date())) setFlakes(makeFlakes(60))
  }, [])

  if (!flakes) return null

  return (
    <div aria-hidden="true" className="header-snow pointer-events-none absolute inset-0 overflow-hidden">
      {flakes.map((f, i) => (
        <span
          key={i}
          className="header-snowflake absolute -top-2 rounded-full bg-[#f4f1ea]"
          style={
            {
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              opacity: f.opacity,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              '--drift': `${f.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
      <style>{`
        @keyframes header-snow-fall {
          0% { transform: translate3d(0, -10px, 0); }
          100% { transform: translate3d(var(--drift), 320px, 0); }
        }
        .header-snowflake {
          animation-name: header-snow-fall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
          filter: blur(0.3px);
        }
        @media (prefers-reduced-motion: reduce) {
          .header-snow { display: none; }
        }
      `}</style>
    </div>
  )
}
