export function GeometricBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden opacity-[0.04]"
    >
      <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern
            id="islamic-octagram-lattice"
            width="96"
            height="96"
            patternUnits="userSpaceOnUse"
          >
            <g fill="none" stroke="#1B4332" strokeWidth="0.9">
              {/* Outer square & rotated 45-degree square forming Rub el Hizb */}
              <rect x="24" y="24" width="48" height="48" />
              <rect
                x="24"
                y="24"
                width="48"
                height="48"
                transform="rotate(45 48 48)"
              />
              {/* Subtle connecting corner lines */}
              <path d="M0 48 L14 48 M82 48 L96 48 M48 0 L48 14 M48 82 L48 96" />
              <circle cx="48" cy="48" r="10" stroke="#C5A059" strokeWidth="0.8" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#islamic-octagram-lattice)" />
      </svg>
    </div>
  );
}

export function GoldGeometricDivider({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center gap-3 ${className}`}
    >
      <span className="h-px flex-1 max-w-28 bg-gradient-to-r from-transparent to-[#C5A059]/60" />
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 text-[#C5A059]"
      >
        <rect
          x="5.5"
          y="5.5"
          width="13"
          height="13"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <rect
          x="5.5"
          y="5.5"
          width="13"
          height="13"
          transform="rotate(45 12 12)"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <circle cx="12" cy="12" r="2" fill="currentColor" />
      </svg>
      <span className="h-px flex-1 max-w-28 bg-gradient-to-l from-transparent to-[#C5A059]/60" />
    </div>
  );
}
