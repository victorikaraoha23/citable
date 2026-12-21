import Link from "next/link";

type BrandProps = {
  href?: string;
  compact?: boolean;
  className?: string;
  iconSize?: number;
};

export function Brand({ href = "/", compact = false, className = "", iconSize = 38 }: BrandProps) {
  const mark = (
    <svg aria-hidden="true" viewBox="0 0 64 64" width={iconSize} height={iconSize} fill="none" className="shrink-0">
      <rect width="64" height="64" rx="18" fill="#173C2C" />
      <path d="M41.5 17.5a19 19 0 1 0 0 29" stroke="#FBFAF6" strokeWidth="7" strokeLinecap="round" />
      <path d="M42 17.5h-7.5M42 46.5h-7.5" stroke="#FBFAF6" strokeWidth="5" strokeLinecap="round" />
      <circle cx="45.5" cy="17.5" r="5.5" fill="#D9F078" />
      <path d="M22 32h12" stroke="#D9F078" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );

  const content = (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      {mark}
      {!compact && <span className="text-[21px] font-semibold tracking-[-.065em] text-[#17231b] dark:text-[#f0f4f1]">citable<span className="text-[#5c956c]">.</span></span>}
    </span>
  );

  return <Link href={href} aria-label="Citable home" className="inline-flex">{content}</Link>;
}
