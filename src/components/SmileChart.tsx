/**
 * SmileChart.tsx
 * Token-driven. Tabular nums. Pose-to-pose timing.
 * Honors: squash/stretch, anticipation, staging, ease, arcs,
 * secondary action, follow-through, exaggerated feedback.
 */

const POINTS = [
  { x: 40, y: 260, value: '12' },
  { x: 111, y: 291, value: '47' },
  { x: 185, y: 303, value: '84' },
  { x: 261, y: 296, value: '142' },
  { x: 340, y: 270, value: '240' },
  { x: 475, y: 200, value: '1.2K' },
  { x: 560, y: 130, value: '2.4M' },
]

const PATH = 'M 40 260 Q 180 340 340 270 T 560 130'

export function SmileChart() {
  return (
    <div className="relative w-full max-w-2xl h-72">
      <svg
        viewBox="0 0 600 340"
        className="h-full w-full overflow-visible"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="ki-glow" cx="50%" cy="100%" r="60%">
            <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0" />
          </radialGradient>
        </defs>

        <ellipse cx="300" cy="290" rx="300" ry="70" fill="url(#ki-glow)" />

        <line
          x1="20"
          y1="330"
          x2="580"
          y2="330"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="1"
          strokeDasharray="2 6"
        />

        {/* Glow layer */}
        <path
          d={PATH}
          fill="none"
          stroke="var(--color-primary)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.15"
          className="ki-smile-path"
        />

        {/* Crisp layer — pose-to-pose via three keyframe segments */}
        <path
          d={PATH}
          fill="none"
          stroke="var(--color-primary)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="ki-smile-path"
        />

        {POINTS.map((p, i) => (
          <g
            key={`dot-${i}`}
            className="ki-smile-dot"
            style={{ animationDelay: `${0.4 + i * 0.14}s` }}
          >
            <circle cx={p.x} cy={p.y} r="14" fill="var(--color-primary)" opacity="0.12" />
            <circle cx={p.x} cy={p.y} r="6" fill="var(--color-primary)" opacity="0.4" />
            <circle cx={p.x} cy={p.y} r="3" fill="var(--color-primary)" />
          </g>
        ))}

        {POINTS.map((p, i) => (
          <text
            key={`num-${i}`}
            x={p.x}
            y={p.y - 16}
            textAnchor="middle"
            fontFamily="'Space Mono', ui-monospace, monospace"
            fontSize="11"
            fontWeight="700"
            fill="var(--color-primary)"
            letterSpacing="0.08em"
            style={{ fontVariantNumeric: 'tabular-nums' }}
            className="ki-smile-num"
          >
            {p.value}
          </text>
        ))}
      </svg>

      <style>{`
        .ki-smile-path {
          stroke-dasharray: 900;
          stroke-dashoffset: 900;
          /* Pose-to-pose: hesitate → commit → settle */
          animation: ki-smile-draw 1.6s cubic-bezier(0.6, 0.05, 0.15, 1) forwards;
        }
        @keyframes ki-smile-draw {
          0%   { stroke-dashoffset: 900; }
          20%  { stroke-dashoffset: 880; }   /* anticipation hesitation */
          100% { stroke-dashoffset: 0; }
        }

        .ki-smile-dot {
          opacity: 0;
          transform-box: fill-box;
          transform-origin: center;
          animation: ki-smile-dot-in 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
        @keyframes ki-smile-dot-in {
          0%   { opacity: 0; transform: scale(0.3); }
          70%  { opacity: 1; transform: scale(1.08); }   /* squash/stretch overshoot */
          100% { opacity: 1; transform: scale(1); }      /* settle = follow-through */
        }

        .ki-smile-num {
          opacity: 0;
          animation: ki-smile-num-rise 6s ease-out infinite;
        }
        @keyframes ki-smile-num-rise {
          0%   { opacity: 0;   transform: translateY(8px); }
          10%  { opacity: 1;   transform: translateY(-4px); }
          20%  { opacity: 1;   transform: translateY(-16px); }
          60%  { opacity: 0.9; transform: translateY(-52px); }
          80%  { opacity: 0;   transform: translateY(-60px); }
          100% { opacity: 0;   transform: translateY(8px); }
        }

        @media (prefers-reduced-motion: reduce) {
          .ki-smile-path { animation: none; stroke-dashoffset: 0; }
          .ki-smile-dot  { animation: none; opacity: 1; transform: scale(1); }
          .ki-smile-num  { animation: none; opacity: 1; transform: translateY(-8px); }
        }
      `}</style>
    </div>
  )
}
