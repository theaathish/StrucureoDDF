"use client";

import React from "react";

interface Dot {
  cx: number;
  cy: number;
  r: number;
  color: string;
}

function generateDots(): Dot[] {
  const dots: Dot[] = [];
  const center = 140;

  const rings = [
    { radius: 74, count: 24, dotRadius: 4.1 },
    { radius: 92, count: 28, dotRadius: 4.5 },
    { radius: 111, count: 32, dotRadius: 4.8 },
  ];

  // Smooth Apple-like spectrum starting top-right cyan -> blue -> purple -> magenta -> coral -> amber -> sage
  const getColor = (angleDeg: number) => {
    // Shift hue so 0 deg (top) is teal/cyan-gold, clockwise into blue, violet, magenta, coral, warm orange
    const normalized = ((angleDeg + 360) % 360);
    const hue = (175 + normalized * 0.92) % 360;
    const sat = 82;
    const light = 57;
    return `hsl(${hue.toFixed(0)}, ${sat}%, ${light}%)`;
  };

  rings.forEach((ring, ringIdx) => {
    const offset = ringIdx * 6;
    for (let i = 0; i < ring.count; i++) {
      const angleDeg = (i * 360) / ring.count + offset;
      const angleRad = ((angleDeg - 90) * Math.PI) / 180;
      const cx = center + ring.radius * Math.cos(angleRad);
      const cy = center + ring.radius * Math.sin(angleRad);
      dots.push({
        cx,
        cy,
        r: ring.dotRadius,
        color: getColor(angleDeg),
      });
    }
  });

  return dots;
}

const DOTS = generateDots();

export function RainbowDotRing({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex items-center justify-center w-[240px] h-[240px] sm:w-[270px] sm:h-[270px] select-none">
      <svg
        viewBox="0 0 280 280"
        className="w-full h-full animate-[spin_48s_linear_infinite]"
        aria-hidden="true"
      >
        {DOTS.map((dot, idx) => (
          <circle
            key={idx}
            cx={dot.cx}
            cy={dot.cy}
            r={dot.r}
            fill={dot.color}
            opacity="0.92"
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-[82px] h-[82px] sm:w-[92px] sm:h-[92px] rounded-full bg-white flex items-center justify-center shadow-[0_2px_14px_rgba(0,0,0,0.06)]">
          {children}
        </div>
      </div>
    </div>
  );
}
