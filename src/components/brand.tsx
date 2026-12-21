import Link from "next/link";

type BrandProps = {
  href?: string;
  compact?: boolean;
  className?: string;
  iconSize?: number;
};

function BrandMark({ size }: { size: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 96 96" width={size} height={size} fill="none" className="shrink-0">
      <rect x="3" y="3" width="90" height="90" rx="25" fill="#173C2C" />
      <path d="M23 17.5h29l13 13V69a7 7 0 0 1-7 7H23a7 7 0 0 1-7-7V24.5a7 7 0 0 1 7-7Z" fill="#FBFAF6" />
      <path d="M52 18v12h12" stroke="#173C2C" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M26 42h25M26 51h17M26 60h12" stroke="#8A9B8D" strokeWidth="4" strokeLinecap="round" />
      <path d="M48 45.5c0-5.25 4.25-9.5 9.5-9.5h18c5.25 0 9.5 4.25 9.5 9.5v12c0 5.25-4.25 9.5-9.5 9.5H66l-8 7v-7h-.5c-5.25 0-9.5-4.25-9.5-9.5v-12Z" fill="#D9F078" stroke="#173C2C" strokeWidth="3" />
      <path d="M59 48.5c0-2 1.4-3.5 3.2-3.5 1.7 0 2.8 1.3 2.8 3v1M70 48.5c0-2 1.4-3.5 3.2-3.5 1.7 0 2.8 1.3 2.8 3v1" stroke="#173C2C" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M58.5 55.5h17" stroke="#173C2C" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

export function Brand({ href = "/", compact = false, className = "", iconSize = 38 }: BrandProps) {
  return (
    <Link href={href} aria-label="Citable home" className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandMark size={iconSize} />
      {!compact && <span className="text-[21px] font-semibold tracking-[-.065em] text-[#17231b] dark:text-[#f0f4f1]">citable<span className="text-[#5c956c]">.</span></span>}
    </Link>
  );
}
