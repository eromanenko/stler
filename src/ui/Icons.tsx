interface IconProps {
  className?: string;
  size?: number;
}

const MEEPLE_PATH =
  'M120.31 0 L192.87 0.29 L193.81 0.37 L195.53 0.77 L205.57 4.88 L207.74 6.07 L217.14 12.74 L218.39 13.84 L226.11 21.55 L226.66 22.19 L227.66 23.57 L233.34 33.32 L234.38 35.57 L237.84 46.13 L238.15 47.91 L239.82 64.54 L240.1 65.3 L240.58 65.83 L241.24 66.15 L255.68 67.8 L277.06 69.93 L278.72 70.23 L289.28 72.66 L290.1 72.91 L291.75 73.57 L299.25 77.32 L299.99 77.77 L301.19 78.76 L305.31 83.63 L305.71 84.28 L306.05 85.04 L306.33 85.9 L307.43 90.77 L307.54 91.69 L307.55 92.57 L307.45 93.39 L305.55 100.31 L305.18 101.01 L304.67 101.62 L304.01 102.15 L296.72 106.26 L295.15 106.92 L294.39 107.12 L287.72 108.15 L285.17 108.31 L238.41 107.89 L237.69 108.11 L237.21 108.56 L236.95 109.25 L236.78 115.54 L235.93 124.16 L235.58 125.67 L234.07 130.08 L233.31 131.55 L229.18 138.21 L228.66 138.94 L227.45 140.36 L221.19 146.62 L220.86 147.22 L220.91 147.71 L221.32 148.11 L239.36 154.98 L262.07 163.81 L263.7 164.62 L293.3 181.27 L294.08 181.77 L295.58 182.93 L304.92 191.46 L305.59 192.14 L306.75 193.57 L311.25 200.32 L311.94 201.76 L312.13 202.44 L312.88 208.44 L312.9 209.11 L312.75 210.44 L311.25 216.44 L310.99 217.08 L310.19 218.26 L304.76 223.62 L303.63 224.44 L298.38 227.44 L297.08 228.06 L289.53 230.71 L288.72 230.89 L286.95 230.99 L262.94 229.06 L261.05 228.71 L260.13 228.44 L251.88 225.44 L250.94 225.19 L249 224.94 L243.1 225 L241.61 225.29 L238.62 226.44 L238.05 226.75 L236.95 227.59 L234.38 230.28 L233.95 230.86 L233.62 231.49 L233.37 232.18 L232.47 236.59 L232.32 238.21 L232.17 242.51 L232.21 244.25 L233.86 260.12 L234.22 261.87 L234.48 262.73 L242.83 284.98 L247.45 296.36 L254.22 310.85 L271.21 343.74 L275.38 350.44 L276.36 351.79 L285.06 361.41 L286.18 362.84 L292.49 373.33 L292.84 374.08 L293.23 375.59 L293.68 382.41 L293.53 383.11 L293.17 383.76 L292.61 384.35 L288.79 387.06 L287.97 387.46 L287.1 387.73 L286.16 387.87 L221.93 387.87 L221.14 387.68 L220.54 387.31 L220.15 386.75 L217.61 377.06 L216.77 374.76 L213.18 366.86 L209.34 359.11 L208.16 357.17 L203.7 351.25 L202.69 350.12 L197.85 345.18 L196.1 343.68 L189.76 339.18 L188.25 338.32 L180.75 334.57 L179.89 334.21 L178.09 333.66 L165.91 331.23 L163 330.94 L145.08 330.99 L143.5 331.19 L137.5 332.69 L135.28 333.51 L123.95 338.77 L122.56 339.6 L114.44 345.29 L112.56 347.01 L106.36 354.08 L105.38 355.44 L101.23 362.13 L100.52 363.57 L96.07 374.1 L95.61 375.68 L93.31 386.34 L92.93 386.95 L92.36 387.37 L91.59 387.58 L28.06 387.89 L26.52 387.65 L23.24 386.67 L22.65 386.4 L21.65 385.64 L19.61 383.18 L19.31 382.66 L19.1 382.1 L19 381.51 L19 378.38 L19.19 377.1 L21.63 370.44 L21.94 369.76 L22.79 368.36 L40.21 344.53 L41.2 342.98 L65.33 296.73 L66.5 294.19 L70.15 285.04 L74.83 272.87 L77.63 264.57 L78.25 262.19 L79.75 254.69 L79.96 252.94 L80 235.87 L79.91 234.97 L79.72 234.12 L79.44 233.32 L77.56 229.57 L77.17 228.93 L76.34 227.98 L74.16 226.41 L72.98 225.9 L72.25 225.69 L64.75 224.19 L63.89 224.15 L63 224.23 L62.09 224.43 L53.62 227.34 L51.85 227.85 L40.69 229.75 L38.95 229.91 L25 229.94 L24.04 229.88 L22.25 229.57 L14.75 227.32 L13.96 227.01 L12.52 226.24 L3.98 220.15 L3.4 219.58 L2.88 218.91 L2.44 218.13 L0.56 213.76 L0.09 211.91 L0 210.94 L0 205.94 L0.06 205.01 L0.38 203.32 L1.63 199.57 L2.31 198.16 L2.75 197.51 L5.25 194.38 L6.39 193.12 L13.19 186.76 L14.52 185.6 L23.54 178.68 L24.97 177.71 L38.36 170.15 L51.55 163.46 L53.08 162.75 L62.1 159.11 L73.15 154.8 L82.11 151.13 L83.81 150.57 L91.62 148.33 L92.1 147.99 L92.22 147.57 L91.98 147.05 L84.11 139.18 L83.02 137.8 L82.52 137.01 L76.61 126.08 L76.25 125.24 L75.82 123.56 L74.61 109.21 L74.31 108.58 L73.78 108.16 L73.03 107.94 L24.97 107.94 L24.02 107.88 L22.19 107.57 L16.2 105.82 L9.23 103.34 L8.65 102.98 L8.17 102.5 L7.8 101.91 L5.4 95.51 L5.07 94.08 L5 93.37 L5.01 86.91 L5.12 86.21 L5.34 85.52 L5.68 84.86 L9.72 79.03 L10.27 78.44 L10.94 77.92 L11.72 77.46 L23.21 72.27 L24.11 71.95 L25.94 71.52 L71.58 66.26 L72.28 65.95 L72.75 65.44 L72.99 64.73 L73.03 62.91 L73.19 61.13 L75.81 42.76 L76.22 41.02 L76.51 40.16 L79.94 31.6 L80.82 30.05 L85.75 22.85 L86.73 21.59 L91.12 16.49 L92.14 15.43 L97.67 10.66 L98.97 9.74 L110.28 3.6 L111.98 2.78 L117.45 0.55 L118.38 0.27 Z';

export function MeepleLogo({ className, size = 36 }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="-52 -16 416.9 419.89"
      fill="none"
      aria-hidden="true"
    >
      <path
        d={MEEPLE_PATH}
        fill="url(#meepleGold)"
        stroke="#2b170a"
        strokeWidth="15"
        strokeLinejoin="round"
      />
      <path
        d="M126 18 L188 18"
        stroke="#fff3c4"
        strokeWidth="10"
        strokeLinecap="round"
        opacity="0.65"
      />
      <defs>
        <linearGradient
          id="meepleGold"
          x1="40"
          y1="10"
          x2="280"
          y2="380"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ffd966" />
          <stop offset="55%" stopColor="#f5b82e" />
          <stop offset="100%" stopColor="#d99116" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function MeepleMascot({ className, size = 76 }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="-30 -16 420 436"
      fill="none"
      aria-hidden="true"
    >
      {/* Shadow */}
      <ellipse
        className="mascot-shadow"
        cx="156"
        cy="396"
        rx="135"
        ry="20"
        fill="rgba(22, 11, 5, 0.45)"
      />
      <g className="mascot-body">
        {/* Mascot body from examples/maskot.svg */}
        <path
          d={MEEPLE_PATH}
          fill="url(#mascotGold)"
          stroke="#2b170a"
          strokeWidth="15"
          strokeLinejoin="round"
        />
        <path
          d="M126 18 L188 18"
          stroke="#fff3c4"
          strokeWidth="10"
          strokeLinecap="round"
          opacity="0.65"
        />
        {/* Cute face under the hat brim */}
        <circle className="mascot-eye" cx="132" cy="125" r="10" fill="#2b170a" />
        <circle className="mascot-eye" cx="180" cy="125" r="10" fill="#2b170a" />
        <path
          d="M138 142 C146 151 166 151 174 142"
          stroke="#2b170a"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <ellipse cx="113" cy="136" rx="12" ry="6.5" fill="#e87938" opacity="0.5" />
        <ellipse cx="199" cy="136" rx="12" ry="6.5" fill="#e87938" opacity="0.5" />
        {/* Mini print bed card held near right hand */}
        <g transform="translate(280 135) rotate(12)">
          <g className="mascot-card">
            <rect
              x="0"
              y="0"
              width="84"
              height="64"
              rx="12"
              fill="#2d3340"
              stroke="#2b170a"
              strokeWidth="10"
            />
            <path
              d="M14 22H70M14 42H70M32 10V54M52 10V54"
              stroke="#64748b"
              strokeWidth="4.5"
            />
          </g>
        </g>
      </g>
      <defs>
        <linearGradient
          id="mascotGold"
          x1="40"
          y1="10"
          x2="280"
          y2="380"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ffe07d" />
          <stop offset="55%" stopColor="#f5b82e" />
          <stop offset="100%" stopColor="#d48814" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function DownloadIcon({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CubeIcon({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3L4.5 7.3v9.4L12 21l7.5-4.3V7.3L12 3z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M4.5 7.3L12 11.6l7.5-4.3M12 11.6V21" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export function RefreshIcon({ size = 17 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M20 12a8 8 0 11-2.34-5.66L20 8.7M20 4v4.7h-4.7"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HelpIcon({ size = 20 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M9.4 9.2a2.8 2.8 0 115.2 1.4c-.6.8-1.8 1.4-2.2 2.2-.3.5-.4 1-.4 1.6"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="12" cy="18.2" r="1.3" fill="currentColor" />
    </svg>
  );
}

export function ImageIcon({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" stroke="currentColor" strokeWidth="2" />
      <circle cx="9" cy="10" r="1.5" fill="currentColor" />
      <path
        d="M4.5 16.5l4.2-4.2 3.2 3.2 2.6-2.6 5 4.8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function VectorIcon({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4.5 17.5C6.5 9.5 10.5 6.5 12 6.5s5.5 3 7.5 11"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M4.5 6.5h15" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 2" />
      <rect
        x="2.5"
        y="16"
        width="4"
        height="4"
        rx="1"
        fill="currentColor"
      />
      <rect
        x="17.5"
        y="16"
        width="4"
        height="4"
        rx="1"
        fill="currentColor"
      />
      <circle cx="12" cy="6.5" r="2.2" fill="currentColor" />
    </svg>
  );
}

export function SlidersIcon({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 7h10m4 0h2M4 12h4m4 0h8M4 17h12m4 0h0"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="16" cy="7" r="2" fill="currentColor" />
      <circle cx="10" cy="12" r="2" fill="currentColor" />
      <circle cx="18" cy="17" r="2" fill="currentColor" />
    </svg>
  );
}

export function SparklesIcon({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path d="M18.5 16l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8z" fill="currentColor" />
    </svg>
  );
}

export function WireframeIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="2.5" stroke="currentColor" strokeWidth="2" />
      <path d="M4 12h16M12 4v16M4 4l16 16" stroke="currentColor" strokeWidth="1.5" opacity="0.85" />
    </svg>
  );
}

export function EyeIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="2.7" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export function CheckCircleIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="#16a34a" />
      <path
        d="M8 12.4l2.6 2.6L16.2 9.4"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function WaterDropIcon({ size = 15 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3.2S6 10.2 6 14.5a6 6 0 0012 0C18 10.2 12 3.2 12 3.2z"
        fill="currentColor"
      />
    </svg>
  );
}

export function UndoIcon({ size = 15 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 010 11H12"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RedoIcon({ size = 15 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 000 11H12"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
