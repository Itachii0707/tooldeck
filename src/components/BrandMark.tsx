export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0 rounded-[8px] shadow-[var(--sh-sm)]"
    >
      <rect width="32" height="32" rx="8" fill="#18181B" />
      <rect x="0.5" y="0.5" width="31" height="31" rx="7.5" stroke="rgba(255,255,255,0.12)" />
      <rect x="7" y="8" width="18" height="3.2" rx="1.6" fill="#FAFAFA" />
      <rect x="7" y="14.4" width="11" height="3.2" rx="1.6" fill="#FAFAFA" />
      <rect x="20.5" y="14.4" width="4.5" height="3.2" rx="1.6" fill="#3B82F6" />
      <rect x="7" y="20.8" width="18" height="3.2" rx="1.6" fill="#FAFAFA" />
    </svg>
  );
}
