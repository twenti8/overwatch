import { useState } from 'react';
import type { HeroRole } from '../types/overwatch';

interface HeroPortraitProps {
  src?: string;
  name: string;
  role: HeroRole;
  className?: string;
  roundedClass?: string;
}

const ROLE_BG: Record<HeroRole, string> = {
  Tank: 'from-sky-100 to-slate-200 text-slate-700',
  Damage: 'from-amber-100 to-orange-100 text-slate-800',
  Support: 'from-emerald-100 to-teal-100 text-slate-800',
};

function getInitials(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9\s]/g, ' ').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (cleaned.slice(0, 2) || 'OW').toUpperCase();
}

export function HeroPortrait({
  src,
  name,
  role,
  className = 'w-16 h-16',
  roundedClass = 'rounded-xl',
}: HeroPortraitProps) {
  const [hasError, setHasError] = useState(false);
  const showFallback = !src || hasError;

  if (showFallback) {
    return (
      <div
        className={`${className} ${roundedClass} bg-gradient-to-br ${ROLE_BG[role]} flex items-center justify-center border border-slate-200/80 select-none shrink-0`}
        role="img"
        aria-label={name}
      >
        <span className="font-bold tracking-tight text-xs sm:text-sm">
          {getInitials(name)}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      loading="lazy"
      decoding="async"
      onError={() => setHasError(true)}
      className={`${className} ${roundedClass} object-cover bg-slate-100 shrink-0`}
    />
  );
}
