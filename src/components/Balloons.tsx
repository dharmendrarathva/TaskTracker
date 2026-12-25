"use client";

import { useState } from "react";

const COLORS = ["#ef4444", "#f59e0b", "#22c55e", "#06b6d4", "#8b5cf6", "#ec4899"];

export default function Balloons() {
  const [balloons] = useState(() =>
    Array.from({ length: 40 }, (_, i) => {
const duration = (4 + Math.random() * 3) / 1.2; 
      return {
        left: Math.random() * 95,
        size: 36 + Math.random() * 28,
        duration,
        delay: Math.random() * (5 - duration), // all finish within 5s
        drift: Math.random() * 120 - 60,
        color: COLORS[i % COLORS.length],
      };
    })
  );

  return (
<div aria-hidden="true" className="fixed inset-0 z-[9999] overflow-hidden pointer-events-none backdrop-blur-[3px]">      <style>{`
        @keyframes balloon-rise {
          from { transform: translate(0, 0) rotate(-5deg); }
          50%  { transform: translate(var(--drift), -65vh) rotate(5deg); }
          to   { transform: translate(0, -130vh) rotate(-5deg); }
        }
        @keyframes incredible-flash {
          0%   { opacity: 0; transform: scale(0.5); }
          15%, 40%, 65% { opacity: 1; transform: scale(1.1); }
          27%, 52% { opacity: 0.3; transform: scale(1); }
          85%  { opacity: 1; transform: scale(1); }
          100% { opacity: 0; transform: scale(1); visibility: hidden; }
        }
      `}</style>

      {/* big text, gone after 3 seconds */}
    <div
  className="absolute inset-0 z-10 flex items-center justify-center"
  style={{ animation: "window-slide 5s ease-in-out forwards" }}
>
  <span className="flex items-center gap-3 whitespace-nowrap text-[12vw] font-black text-white">
    <span className="flex items-center gap-3 whitespace-nowrap text-[12vw] font-black">
  {"Incredible".split("").map((letter, index) => {
    const colors = [
      "#FF3B30",
      "#FF9500",
      "#FFCC00",
      "#34C759",
      "#00C7BE",
      "#007AFF",
      "#5856D6",
      "#AF52DE",
      "#FF2D55",
      "#FF3B30",
    ];

    return (
      <span key={index} style={{ color: colors[index] }}>
        {letter}
      </span>
    );
  })}

  {/* Keep your SVG here */}
</span>

    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      className="w-[12vw] h-[12vw] shrink-0"
    >
      <circle cx="50" cy="50" r="45" fill="#FFD93D" stroke="#222" strokeWidth="3" />

      <path
        d="M29 27 L34 39 L47 40 L37 49 L40 62 L29 55 L18 62 L21 49 L11 40 L24 39 Z"
        fill="#222"
      />

      <path
        d="M71 27 L76 39 L89 40 L79 49 L82 62 L71 55 L60 62 L63 49 L53 40 L66 39 Z"
        fill="#222"
      />

      <path
        d="M28 68 Q50 94 72 68"
        fill="none"
        stroke="#222"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  </span>
</div>

      {balloons.map((b, i) => (
        <div
          key={i}
          style={
            {
              position: "absolute",
              top: "100%",
              left: `${b.left}%`,
              width: b.size,
              "--drift": `${b.drift}px`,
              animation: `balloon-rise ${b.duration}s linear ${b.delay}s both`,
            } as React.CSSProperties
          }
        >
          <svg viewBox="0 0 40 80" width="100%">
            <ellipse cx="20" cy="24" rx="19" ry="23" fill={b.color} />
            <ellipse cx="13" cy="15" rx="4" ry="7" fill="#fff" opacity="0.35" />
            <path d="M20 46 l-4 6 h8 z" fill={b.color} />
            <path d="M20 52 q-6 8 0 14 t0 13" stroke="#9ca3af" fill="none" />
          </svg>
        </div>
      ))}
    </div>
  );
}