interface PulseBridgeLogoProps {
  size?: 'sm' | 'md';
}

export function PulseBridgeLogo({ size = 'md' }: PulseBridgeLogoProps) {
  const iconSize = size === 'sm' ? 'h-6 w-8' : 'h-7 w-9';
  const textSize = size === 'sm' ? 'text-lg' : 'text-[22px]';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 40 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={iconSize}
        aria-hidden="true"
      >
        {/* Soft sunlit backdrop arc */}
        <path
          d="M5 22C9.5 11.5 16.5 7 24 7C29.5 7 33.5 9.5 36 14"
          stroke="#EBE6F8"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Delicate double-arch bridge deck & arches */}
        <path
          d="M3 21.5H37"
          stroke="#7663A8"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="M5.5 21.5C5.5 14.8 10.5 10.5 16.5 10.5C20.8 10.5 23.5 13.5 24 21.5"
          stroke="#7663A8"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="M17.5 21.5C18 14.5 22.5 10.5 28 10.5C32.5 10.5 35 14.2 35 21.5"
          stroke="#8AA899"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        {/* Gentle center ripple dot */}
        <circle cx="20.5" cy="6.5" r="1.8" fill="#7663A8" opacity="0.8" />
      </svg>
      <span
        className={`font-editorial ${textSize} font-medium tracking-[-0.02em] text-[#303344]`}
      >
        PulseBridge
      </span>
    </span>
  );
}
