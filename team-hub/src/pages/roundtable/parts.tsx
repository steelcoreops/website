import type { ReactNode } from 'react';
import type { Bank } from '../../lib/bank';
import type { RoundtableState } from '../../lib/roundtable';

export type RoundProps = {
  state: RoundtableState;
  update: (change: (s: RoundtableState) => RoundtableState) => Promise<void>;
  now: number;
  soundOn: boolean;
  stage: boolean;
  me: string | null;
  bank: Bank;
};

/** The big rust action button. Never greys out: while busy it keeps its colour and ignores clicks. */
export function CircleButton({
  onClick,
  busy,
  nudge,
  className = '',
  tone = 'rust',
  children,
}: {
  onClick: () => void;
  busy?: boolean;
  /** Pulses with a halo to say "time to move on". */
  nudge?: boolean;
  className?: string;
  tone?: 'rust' | 'dark';
  children: ReactNode;
}) {
  const colours =
    tone === 'rust'
      ? 'bg-rust-base hover:bg-rust-dark shadow-[0_10px_24px_-8px_rgb(224_127_62/0.75)]'
      : 'bg-steel-dark hover:bg-steel-base shadow-[0_10px_24px_-8px_rgb(26_35_50/0.6)]';
  return (
    <button
      type="button"
      onClick={busy ? undefined : onClick}
      aria-disabled={busy || undefined}
      className={`inline-flex items-center justify-center gap-2.5 min-w-[220px] px-14 py-4 rounded-full text-white font-bold text-2xl tracking-[-0.01em] transition-all ${colours} ${
        busy ? 'cursor-progress' : 'active:scale-[0.97] hover:-translate-y-0.5'
      } ${nudge ? 'rt-halo' : ''} ${className}`}
    >
      {children}
    </button>
  );
}
