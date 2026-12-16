import { Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Logo({
  to = '/',
  compact = false,
  showTagline = false,
}: {
  to?: string;
  compact?: boolean;
  showTagline?: boolean;
}) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-zinc-950 shadow-amber-glow transition-transform group-hover:scale-105 shrink-0">
        <Sparkles className="h-5 w-5 stroke-[2.2]" />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-lg font-extrabold tracking-tight text-text-primary">
            Rozgaar<span className="text-amber-500">Hub</span>
          </span>
          {showTagline && (
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-text-muted mt-0.5">
              AI Platform
            </span>
          )}
        </div>
      )}
    </Link>
  );
}
