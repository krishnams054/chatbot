export default function Logo({ size = 'md', showWordmark = true }) {
  const boxSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-xl' : 'text-base';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${boxSize} flex shrink-0 items-center justify-center rounded-xl bg-[#173F32] text-[#A9C5A0] shadow-sm ring-1 ring-[#A9C5A0]/25`}
      >
        {/* Original FarmGrid AI inline SVG: precision field grid + leaf motif */}
        <svg viewBox="0 0 36 36" className="h-[68%] w-[68%]" fill="none" aria-hidden="true">
          <rect
            x="4"
            y="4"
            width="28"
            height="28"
            rx="7"
            stroke="#A9C5A0"
            strokeOpacity="0.4"
            strokeWidth="1.5"
          />
          <path
            d="M14 5v26M22 5v26M5 14h26M5 22h26"
            stroke="#A9C5A0"
            strokeOpacity="0.22"
            strokeWidth="1.2"
          />
          <path
            d="M26.5 9.5C18.5 9.5 11.5 15 11.5 23.2c0 1.2.2 2.2.5 3.3 8.2-.4 14.5-6.8 14.5-15v-2Z"
            fill="#A9C5A0"
          />
          <path
            d="M10.5 26.5c3-4.6 7-8.4 12.2-10.8"
            stroke="#173F32"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {showWordmark && (
        <span
          className={`${textSize} font-bold tracking-tight text-[#173F32] dark:text-[#EAF1EC]`}
        >
          FarmGrid <span className="font-semibold text-[#245B43] dark:text-[#A9C5A0]">AI</span>
        </span>
      )}
    </div>
  );
}

