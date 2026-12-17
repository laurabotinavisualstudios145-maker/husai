import React from 'react';
import { Sparkles } from 'lucide-react';

interface BrandMarkProps {
  name: string;
  subtitle?: string;
  logoUrl?: string | null;
  compact?: boolean;
  dark?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  name,
  subtitle,
  logoUrl,
  compact = false,
  dark = true,
}) => {
  return (
    <div className="flex items-center gap-3">
      {logoUrl ? (
        <img
          src={logoUrl}
          alt={`Logo de ${name}`}
          className="h-10 w-10 rounded-xl object-cover ring-2 ring-gold-400/50 shadow-sm"
        />
      ) : (
        <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-royal-600 via-royal-700 to-midnight-900 text-gold-300 shadow-glow ring-1 ring-gold-400/40">
          <Sparkles className="h-5 w-5" aria-hidden="true" />
        </div>
      )}
      {!compact && (
        <div className="leading-tight">
          <span
            className={`block font-display text-lg font-extrabold tracking-tight ${
              dark ? 'text-white' : 'text-midnight-900'
            }`}
          >
            {name}
          </span>
          {subtitle && (
            <span
              className={`hidden sm:block text-[11px] font-medium ${
                dark ? 'text-gold-200/90' : 'text-slate-500'
              }`}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
