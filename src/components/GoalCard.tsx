export function SandwichIcon({ className = 'w-16 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 82" className={className} aria-hidden="true">
      {/* Plate shadow & stoneware plate */}
      <ellipse cx="60" cy="63" rx="52" ry="15" fill="rgba(42,35,28,0.14)" />
      <ellipse cx="60" cy="59" rx="50" ry="14" fill="#faf6ee" stroke="#c8bda9" strokeWidth="2" />
      <ellipse cx="60" cy="58" rx="37" ry="9" fill="none" stroke="#dfd5c3" strokeWidth="1.2" />

      {/* Bottom bread slice */}
      <path
        d="M27 51 C25 41 34 36 60 36 C86 36 95 41 93 51 L91 58 C91 61 29 61 29 58 Z"
        fill="#a86d37"
        stroke="#4d331d"
        strokeWidth="1.8"
      />
      <path
        d="M30 48 C30 41 39 38 60 38 C81 38 90 41 90 48 C90 54 81 56 60 56 C39 56 30 54 30 48 Z"
        fill="#f7ead0"
      />

      {/* Glossy butter layer */}
      <path
        d="M35 45 C42 40 76 40 85 45 C86 49 74 52 59 52 C43 52 33 49 35 45 Z"
        fill="#f5c63c"
        stroke="#c99512"
        strokeWidth="1.2"
      />

      {/* Crisp cucumber slices peeking out */}
      <ellipse cx="47" cy="43" rx="14" ry="5.5" fill="#4f9640" stroke="#2c5c22" strokeWidth="1.4" />
      <ellipse cx="47" cy="42.5" rx="11.2" ry="3.9" fill="#d3ecc0" />
      <ellipse cx="47" cy="42.5" rx="5.5" ry="1.8" fill="#a8d68d" />

      <ellipse cx="73" cy="43" rx="14" ry="5.5" fill="#4f9640" stroke="#2c5c22" strokeWidth="1.4" />
      <ellipse cx="73" cy="42.5" rx="11.2" ry="3.9" fill="#d3ecc0" />
      <ellipse cx="73" cy="42.5" rx="5.5" ry="1.8" fill="#a8d68d" />

      {/* Top bread slice */}
      <path
        d="M27 32 C24 20 35 14 60 14 C85 14 96 20 93 32 L92 38 C92 41 28 41 28 38 Z"
        fill="#b8783d"
        stroke="#4d331d"
        strokeWidth="1.8"
      />
      <path
        d="M30 28 C29 20 39 16 60 16 C81 16 91 20 90 28 C89 35 79 38 60 38 C41 38 31 35 30 28 Z"
        fill="#f9eed6"
      />
      {/* Subtle bread pores */}
      <circle cx="48" cy="25" r="1.4" fill="#d8c39e" />
      <circle cx="67" cy="23" r="1.2" fill="#d8c39e" />
      <circle cx="58" cy="30" r="1.1" fill="#d8c39e" />
      <circle cx="74" cy="29" r="1.3" fill="#d8c39e" />
    </svg>
  );
}

export function GoalCard({ won, compact = false }: { won: boolean; compact?: boolean }) {
  if (compact) {
    return (
      <div className="bg-cream/95 border border-[#d6c9b3] rounded-xl px-2 py-1.5 shadow-[0_4px_12px_rgba(42,35,28,0.08)] flex flex-col items-center select-none">
        <div className="bg-[#efe9dc] rounded-lg px-1.5 py-0.5 border border-[#e3d8c4]">
          <SandwichIcon className="w-[54px] h-[36px]" />
        </div>
        <p className="mt-1 text-[10px] font-semibold text-ink whitespace-nowrap leading-none">
          {won ? 'Done!' : 'Goal'}
        </p>
      </div>
    );
  }

  return (
    <div
      className="bg-cream/95 backdrop-blur-sm border border-[#d6c9b3] rounded-xl px-2.5 py-2 shadow-[0_6px_18px_rgba(42,35,28,0.12)] flex flex-col items-center select-none transition-transform duration-200 hover:-translate-y-0.5"
      style={{ transform: 'rotate(1.5deg)' }}
    >
      <div className="bg-[#efe9dc] rounded-lg px-2 py-1 border border-[#e3d8c4]">
        <SandwichIcon className="w-[74px] h-[50px] sm:w-[92px] sm:h-[62px]" />
      </div>
      <div className="mt-1.5 text-center leading-tight">
        <p className="text-[10px] font-medium text-cocoa tracking-wide">
          {won ? 'Goal complete' : 'Goal'}
        </p>
        <p className="text-[11px] font-semibold text-ink whitespace-nowrap">
          Cucumber sandwich
        </p>
      </div>
    </div>
  );
}
