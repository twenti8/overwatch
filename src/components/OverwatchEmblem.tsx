interface OverwatchEmblemProps {
  className?: string;
  size?: number;
}

export function OverwatchEmblem({ className = '', size = 48 }: OverwatchEmblemProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="30" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
      <path
        d="M14.5 19.2A22 22 0 0 1 49.5 19.2"
        stroke="#F99E1A"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M11.2 26.2A22 22 0 0 0 28.5 53.5V34.2L20.2 24.8"
        stroke="#1E293B"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M52.8 26.2A22 22 0 0 1 35.5 53.5V34.2L43.8 24.8"
        stroke="#1E293B"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
