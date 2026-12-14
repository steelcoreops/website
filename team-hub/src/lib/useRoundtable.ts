import { useCallback, useEffect, useRef, useState } from 'react';
import { normalise, type RoundtableState } from './roundtable';
import { supabase } from './supabase';

const ROW = 'main';
/** This tab's id. Changes made here carry it. */
const TAB = crypto.randomUUID();

/**
 * The shared Roundtable session. Every open screen loads the same row and listens for changes,
 * so an action on any laptop shows on all of them. Changes save straight away; the last one wins.
 */
export function useRoundtable() {
  const [state, setState] = useState<RoundtableState | null>(null);
  const [live, setLive] = useState(false);
  const [error, setError] = useState('');
  const latest = useRef<RoundtableState | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const apply = useCallback((raw: unknown) => {
    const next = normalise(raw);
    // A late echo of one of this tab's own earlier saves: keep what we have. Changes from other
    // screens always win, so a laptop that fell behind can never freeze everyone else.
    if (latest.current && next.writer === TAB && next.seq < latest.current.seq) return;
    latest.current = next;
    setState(next);
  }, []);

  // While catching up (first load, return to the tab, reconnect), saves wait for the fresh copy.
  const loading = useRef<Promise<void>>(Promise.resolve());
  const load = useCallback(() => {
    loading.current = read();
    return loading.current;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const read = async () => {
    const { data, error } = await supabase.from('roundtable').select('state').eq('id', ROW).maybeSingle();
    if (error) {
      setError(
        error.code === '42P01' || /roundtable/.test(error.message)
          ? 'The Roundtable is not set up in the database yet. Run supabase/roundtable.sql in Supabase.'
          : error.message,
      );
      return;
    }
    setError('');
    // A fresh read from the database is the truth, even if this tab had run ahead offline.
    latest.current = null;
    apply(data?.state);
  };

  useEffect(() => {
    load();
    const channel = supabase
      .channel(`roundtable-${crypto.randomUUID()}`) // own name per screen, so a remount never reuses a channel still leaving
      .on('postgres_changes', { event: '*', schema: 'public', table: 'roundtable', filter: `id=eq.${ROW}` }, (payload) => {
        const row = payload.new as { state?: unknown } | undefined;
        if (row && 'state' in row) apply(row.state);
      })
      .subscribe((status) => {
        setLive(status === 'SUBSCRIBED');
        // Catch up on anything missed while the connection was down.
        if (status === 'SUBSCRIBED') load();
      });
    const onVisible = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      supabase.removeChannel(channel);
    };
  }, [apply, load]);

  const update = useCallback(
    async (change: (s: RoundtableState) => RoundtableState) => {
      await loading.current;
      if (!latest.current) return;
      const next = { ...change(latest.current), seq: latest.current.seq + 1, writer: TAB };
      latest.current = next;
      setState(next);
      // One save at a time, so they reach the database in the order they were made.
      queue.current = queue.current.then(async () => {
        const { error } = await supabase.from('roundtable').upsert({ id: ROW, state: latest.current });
        setError(error ? `Could not save: ${error.message}` : '');
      });
      await queue.current;
    },
    [],
  );

  return { state, live, error, update };
}
