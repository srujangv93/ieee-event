export function CircuitHeroBg() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Grid mesh */}
      <div className="circuit-grid absolute inset-0 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_35%,#000_45%,transparent_100%)]" />

      {/* Animated PCB signal traces */}
      <svg
        className="absolute left-1/2 top-0 h-[560px] w-[1400px] -translate-x-1/2 opacity-45"
        viewBox="0 0 1400 560"
        fill="none"
      >
        <path
          d="M0 120 H220 L270 170 H440 L480 130 H620"
          stroke="rgba(34,211,238,0.2)"
          strokeWidth="1.5"
        />
        <path
          d="M0 120 H220 L270 170 H440 L480 130 H620"
          stroke="#22d3ee"
          strokeWidth="2"
          className="animate-signal"
        />

        <path
          d="M1400 160 H1160 L1110 210 H940 L890 160 H780"
          stroke="rgba(56,189,248,0.2)"
          strokeWidth="1.5"
        />
        <path
          d="M1400 160 H1160 L1110 210 H940 L890 160 H780"
          stroke="#38bdf8"
          strokeWidth="2"
          className="animate-signal"
          style={{ animationDelay: "1.6s" }}
        />

        <path
          d="M120 420 H340 L390 370 H540 L590 420 H710"
          stroke="rgba(52,211,153,0.18)"
          strokeWidth="1.5"
        />
        <path
          d="M120 420 H340 L390 370 H540 L590 420 H710"
          stroke="#34d399"
          strokeWidth="2"
          className="animate-signal"
          style={{ animationDelay: "3.1s" }}
        />

        <path
          d="M1280 390 H1060 L1010 340 H860"
          stroke="rgba(34,211,238,0.18)"
          strokeWidth="1.5"
        />
        <path
          d="M1280 390 H1060 L1010 340 H860"
          stroke="#22d3ee"
          strokeWidth="2"
          className="animate-signal"
          style={{ animationDelay: "2.3s" }}
        />

        {/* Nodes */}
        {[
          [220, 120],
          [440, 170],
          [620, 130],
          [1160, 160],
          [940, 210],
          [780, 160],
          [340, 420],
          [540, 370],
          [1060, 390],
        ].map(([cx, cy]) => (
          <g key={`${cx}-${cy}`}>
            <circle cx={cx} cy={cy} r="5" fill="#050811" stroke="#22d3ee" strokeWidth="1.5" />
            <circle cx={cx} cy={cy} r="2" fill="#22d3ee" />
          </g>
        ))}
      </svg>

      {/* Ambient glow orbs */}
      <div className="absolute -top-24 left-1/2 h-[380px] w-[780px] -translate-x-1/2 rounded-full bg-sky-500/15 blur-[110px]" />
      <div className="absolute right-[10%] top-[180px] h-[220px] w-[220px] rounded-full bg-cyan-400/12 blur-[90px]" />
      <div className="absolute left-[8%] top-[240px] h-[220px] w-[220px] rounded-full bg-emerald-400/8 blur-[90px]" />
    </div>
  );
}
