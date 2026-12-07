export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0 shadow-[var(--sh-sm)]"
    >
      <rect x="0.5" y="0.5" width="31" height="31" rx="8" fill="#111114" stroke="#27272A" strokeWidth="1" />
      <rect x="6" y="6.5" width="20" height="4.5" rx="1.5" fill="#FAFAFA" />
      <rect x="6" y="13.25" width="5.5" height="12.25" rx="1.5" fill="#52525B" />
      <rect x="13.75" y="13.25" width="4.5" height="12.25" rx="1.5" fill="#FAFAFA" />
      <rect x="20.5" y="13.25" width="5.5" height="12.25" rx="1.5" fill="#2563EB" />
      <rect x="20.5" y="13.25" width="5.5" height="4.25" rx="1.5" fill="#60A5FA" />
    </svg>
  );
}
