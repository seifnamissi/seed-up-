'use client';

import Link from 'next/link';
import { cn } from '@/lib/utils';

type BrandLogoProps = {
  href?: string;
  className?: string;
  showTagline?: boolean;
  tone?: 'dark' | 'light';
};

export function BrandLogo({
  href = '/home',
  className,
  showTagline = false,
  tone = 'dark',
}: BrandLogoProps) {
  const isLight = tone === 'light';

  return (
    <Link
      href={href}
      className={cn('inline-flex items-center gap-3 transition-opacity hover:opacity-90', className)}
      aria-label="Seedup"
    >
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className={cn('h-10 w-10 shrink-0', isLight ? 'text-white' : 'text-slate-900')}
      >
        <g fill="currentColor">
          <path d="M31.7 12.2c2.6 1.1 4.7 3.2 5.8 5.8c-2.9.5-5.4 1.8-7.3 3.7c-2 2-3.2 4.4-3.7 7.3c-2.6-1.1-4.7-3.2-5.8-5.8c-1.1-2.6-1.1-5.7 0-8.3c1.1-2.6 3.2-4.7 5.8-5.8c2.6-1.1 5.7-1.1 8.2.3Z" />
          <path d="M52.2 31.7c-1.1 2.6-3.2 4.7-5.8 5.8c-.5-2.9-1.8-5.4-3.7-7.3c-2-2-4.4-3.2-7.3-3.7c1.1-2.6 3.2-4.7 5.8-5.8c2.6-1.1 5.7-1.1 8.3 0c2.6 1.1 4.7 3.2 5.8 5.8c1.1 2.6 1.1 5.7 0 8.2Z" />
          <path d="M12.2 31.7c1.1-2.6 3.2-4.7 5.8-5.8c.5 2.9 1.8 5.4 3.7 7.3c2 2 4.4 3.2 7.3 3.7c-1.1 2.6-3.2 4.7-5.8 5.8c-2.6 1.1-5.7 1.1-8.3 0c-2.6-1.1-4.7-3.2-5.8-5.8c-1.1-2.6-1.1-5.7 0-8.2Z" />
          <path d="M32.3 52.2c-2.6-1.1-4.7-3.2-5.8-5.8c2.9-.5 5.4-1.8 7.3-3.7c2-2 3.2-4.4 3.7-7.3c2.6 1.1 4.7 3.2 5.8 5.8c1.1 2.6 1.1 5.7 0 8.3c-1.1 2.6-3.2 4.7-5.8 5.8c-2.6 1.1-5.7 1.1-8.2 0Z" />
        </g>
      </svg>

      <span className="flex flex-col leading-tight">
        <span className={cn('text-2xl font-semibold tracking-tight', isLight ? 'text-white' : 'text-slate-900')}>
          Seedup
        </span>
        {showTagline ? (
          <span className={cn('hidden lg:block text-[10px] uppercase tracking-[0.08em]', isLight ? 'text-slate-300' : 'text-slate-500')}>
            Là où les projets prennent racine
          </span>
        ) : null}
      </span>
    </Link>
  );
}