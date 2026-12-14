// The question bank: every topic prompt and quick-fire question the game can show.
// It starts from the defaults in roundtable.ts and quickfire.ts. Once anyone saves an edit, the
// saved copy lives in the roundtable table under id 'bank' (same admin-only access as the game).

import { useCallback, useEffect, useState } from 'react';
import { QUESTIONS } from './quickfire';
import { TOPICS } from './roundtable';
import { supabase } from './supabase';

const ROW = 'bank';

export type Bank = {
  /** Prompts for each wheel topic, in TOPICS order. */
  prompts: string[][];
  questions: string[];
};

export const DEFAULT_BANK: Bank = { prompts: TOPICS.map((t) => [...t.prompts]), questions: [...QUESTIONS] };

const clean = (list: unknown, fallback: string[]) => {
  const out = Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string').map((x) => x.trim()).filter(Boolean) : [];
  return out.length ? out : fallback;
};

/** Never returns an empty topic or an empty question list, so the game always has something to show. */
export function normaliseBank(raw: unknown): Bank {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Bank>;
  return {
    prompts: TOPICS.map((t, i) => clean(Array.isArray(r.prompts) ? r.prompts[i] : null, t.prompts)),
    questions: clean(r.questions, QUESTIONS),
  };
}

/** A short fingerprint of the quick-fire questions, so the game can tell when they have changed. */
export function questionsKey(questions: string[]) {
  let h = 0;
  for (const ch of questions.join('\u0001')) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0;
  return `${questions.length}:${h >>> 0}`;
}

/** The saved bank, kept up to date on every screen. */
export function useBank() {
  const [bank, setBank] = useState<Bank>(DEFAULT_BANK);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('roundtable').select('state, updated_at').eq('id', ROW).maybeSingle();
    if (error) return setError(error.message);
    setSaved(Boolean(data));
    setBank(normaliseBank(data?.state));
  }, []);

  useEffect(() => {
    load();
    const channel = supabase
      .channel(`bank-${crypto.randomUUID()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'roundtable', filter: `id=eq.${ROW}` }, (payload) => {
        const row = payload.new as { state?: unknown } | undefined;
        if (row && 'state' in row) {
          setSaved(true);
          setBank(normaliseBank(row.state));
        }
      })
      .subscribe((status) => {
        // Catch up on anything saved while this screen was asleep or offline.
        if (status === 'SUBSCRIBED') load();
      });
    const onVisible = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      supabase.removeChannel(channel);
    };
  }, [load]);

  const save = useCallback(async (next: Bank) => {
    const tidy = normaliseBank(next);
    const { error } = await supabase.from('roundtable').upsert({ id: ROW, state: tidy });
    if (error) {
      setError(`Could not save: ${error.message}`);
      return false;
    }
    setError('');
    setSaved(true);
    setBank(tidy);
    return true;
  }, []);

  return { bank, saved, error, save };
}
