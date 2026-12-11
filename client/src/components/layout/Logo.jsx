export function Logo({ size = 34 }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="40" height="40" rx="11" fill="#131C31" />
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="10"
          stroke="#F59E0B"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        <path
          d="M12 10.5C12 9.12 13.12 8 14.5 8H25.5C26.88 8 28 9.12 28 10.5V22.5C28 24.43 26.43 26 24.5 26H15.5C13.57 26 12 24.43 12 22.5V10.5Z"
          fill="#F59E0B"
          fillOpacity="0.16"
          stroke="#F59E0B"
          strokeWidth="2"
        />
        <rect x="15" y="11.5" width="10" height="6" rx="1.5" fill="#F59E0B" />
        <circle cx="16" cy="21.5" r="1.5" fill="#F8FAFC" />
        <circle cx="24" cy="21.5" r="1.5" fill="#F8FAFC" />
        <path
          d="M15.5 26L11.5 32M24.5 26L28.5 32M13.5 29.5H26.5"
          stroke="#38BDF8"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <div className="leading-tight">
        <span className="block text-lg font-bold tracking-tight text-slate-50">
          Rail<span className="text-amber-400">Saathi</span>
        </span>
        <span className="block text-[11px] font-medium text-slate-400">
          Independent Rail Companion
        </span>
      </div>
    </div>
  );
}
