export const Logo = ({ className = '' }: { className?: string }) => (
  <svg className={`logo ${className}`} viewBox="0 0 120 120" aria-hidden="true">
    <rect className="logo__tile" width="120" height="120" rx="27" />
    <g transform="rotate(-7 60 62)">
      <rect className="logo__card" x="27" y="24" width="62" height="76" rx="5" />
      <path className="logo__line" d="M37 44c5-3 9 3 14 0s9 3 14 0 8 2 12 0M37 56c5-3 9 3 14 0s9 3 14 0M37 68c5-3 9 3 14 0s8 2 12 0" />
    </g>
    <g transform="rotate(38 84 78)">
      <rect className="logo__spoon" x="80" y="40" width="8" height="58" rx="4" />
      <ellipse className="logo__spoon-bowl" cx="84" cy="36" rx="11" ry="15" />
    </g>
    <circle className="logo__fruit" cx="38" cy="88" r="12" />
    <path className="logo__leaf" d="M40 77c3-8 11-10 16-8-3 6-9 9-16 8z" />
  </svg>
);
