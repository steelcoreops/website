import { Check, SkipForward, Trophy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useKeys } from '../../components/roundtable/useKeys';
import { advance, allScores, fileRound, phaseOf, points, questionAt, shuffled, startRound } from '../../lib/quickfire';
import { joinNames, OWNERS, PLAYERS, readerFor, QF_LENGTHS, type Player, type QuickFire } from '../../lib/roundtable';
import { sound } from '../../lib/sound';
import { questionsKey } from '../../lib/bank';
import { Celebration } from '../../components/roundtable/Celebration';
import { CircleButton, type RoundProps } from './parts';

export function QuickFireRound({ state, update, now, soundOn, stage, bank }: RoundProps) {
  const n = bank.questions.length;
  const key = questionsKey(bank.questions);
  const q = state.qf;
  const phase = phaseOf(q, now);
  const scores = allScores(q, now);
  const secsLeft = q.endsAt ? Math.max(0, Math.ceil((q.endsAt - now) / 1000)) : q.seconds;
  const countdown = q.startAt ? Math.max(1, Math.ceil((q.startAt - now) / 1000)) : 3;
  const player = q.player ? OWNERS[q.player] : null;
  const [confirmClear, setConfirmClear] = useState(false);
  const clearScores = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      setTimeout(() => setConfirmClear(false), 4000);
      return;
    }
    setConfirmClear(false);
    setQf((cur) => ({ ...cur, scores: {} }));
  };

  const setQf = (change: (q: QuickFire, at: number) => QuickFire) => update((s) => ({ ...s, qf: change(s.qf, Date.now()) }));

  const choose = (p: Player) =>
    setQf((cur, at) => {
      // Never interrupt a round that someone has already started on another laptop.
      const ph = phaseOf(cur, at);
      if (ph === 'countdown' || ph === 'live') return cur;
      if (allScores(cur, at)[p] !== undefined) return cur;
      const filed = phaseOf(cur, at) === 'done' ? fileRound(cur, at) : cur;
      // A fresh shuffle if the questions changed since the last one, so edits and new questions come up.
      const same = filed.deckKey === key && filed.deck.length === n;
      return {
        ...filed,
        player: p,
        startAt: null,
        endsAt: null,
        answered: 0,
        passed: 0,
        deck: same ? filed.deck : shuffled(n),
        pos: same ? filed.pos : 0,
        deckKey: key,
      };
    });
  const go = () => setQf((cur, at) => (phaseOf(cur, at) === 'ready' ? startRound(cur, at) : cur));
  const next = (answered: boolean) => setQf((cur, at) => (phaseOf(cur, at) === 'live' ? advance(cur, answered, n) : cur));
  const toChoose = () => setQf((cur, at) => (phaseOf(cur, at) === 'done' ? fileRound(cur, at) : { ...cur, player: null, startAt: null, endsAt: null }));

  useKeys({
    ' ': () => (phase === 'ready' ? go() : phase === 'live' ? next(true) : undefined),
    p: () => phase === 'live' && next(false),
  });

  // Sounds: a tick for the last five seconds, a buzzer at the end, a blip per question.
  const last = useRef({ sec: -1, ended: 0, pos: q.pos });
  useEffect(() => {
    const l = last.current;
    if (phase === 'live' && secsLeft <= 5 && secsLeft !== l.sec) {
      l.sec = secsLeft;
      if (soundOn) sound.tick();
    }
    if (phase === 'done' && q.endsAt && l.ended !== q.endsAt) {
      l.ended = q.endsAt;
      if (soundOn && now - q.endsAt < 3000) sound.buzz();
    }
    if (q.pos !== l.pos) {
      l.pos = q.pos;
      if (soundOn && phase === 'live') sound.blip();
    }
  }, [phase, secsLeft, q.endsAt, q.pos, soundOn, now]);

  const played = PLAYERS.filter((p) => scores[p] !== undefined);
  const waiting = PLAYERS.filter((p) => scores[p] === undefined && p !== (phase === 'done' ? q.player : null));

  // The winner moment pops up on every screen when the last player's time runs out.
  // It can be brought back from the winner line afterwards.
  // Only fresh results pop up, and a closed one stays closed on this laptop through reloads
  // and switching between the wheel and quick-fire.
  const finalKey = phase === 'done' && waiting.length === 0 && q.endsAt && now - q.endsAt < 30000 ? q.endsAt : null;
  const [closedKey, setClosedKeyState] = useState<number | null>(() => Number(sessionStorage.getItem(CLOSED_KEY)) || null);
  const setClosedKey = (k: number | null) => {
    setClosedKeyState(k);
    if (k) sessionStorage.setItem(CLOSED_KEY, String(k));
  };
  const [replay, setReplay] = useState(false);
  const celebrating = replay || (finalKey !== null && closedKey !== finalKey);
  const fanfare = useRef<number | null>(null);
  useEffect(() => {
    if (!celebrating) return;
    const k = replay ? -1 : finalKey;
    if (fanfare.current === k) return;
    fanfare.current = k;
    if (soundOn) sound.win();
  }, [celebrating, replay, finalKey, soundOn]);
  const lead = leaders(scores);
  const overlay = celebrating && lead.winners.length > 0 && (
    <Celebration
      winners={lead.winners}
      score={pts(lead.top)}
      onClose={() => {
        sound.stopWin();
        setReplay(false);
        setClosedKey(finalKey);
        fanfare.current = null;
      }}
    />
  );

  // ---------------------------------------------------------------- choose who is in the hot seat
  if (phase === 'choose') {
    return (
      <div className="max-w-5xl mx-auto w-full text-center">
        <div className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-rust-dark mb-3">Quick-fire round</div>
        <h2 className="font-bold leading-[1.05] tracking-[-0.025em] text-[clamp(34px,5vw,60px)] mb-4">Who's in the hot seat?</h2>
        <p className="text-[17px] text-steel-base max-w-[48ch] mx-auto">
          {q.seconds} seconds in the hot seat. A point for every answer, minus a point for every pass. Most points wins.
        </p>
        <div className="grid sm:grid-cols-3 gap-4 mt-10">
          {PLAYERS.map((p) => (
            <PlayerCard key={p} player={p} score={scores[p]} onClick={() => choose(p)} />
          ))}
        </div>
        {played.length === PLAYERS.length && <Winner scores={scores} className="mt-10" onClick={() => setReplay(true)} />}
        {overlay}
        <div className="flex items-center justify-center gap-2 mt-10">
          <span className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-steel-base mr-1">Length</span>
          {QF_LENGTHS.map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => setQf((cur) => ({ ...cur, seconds: sec }))}
              className={`px-3.5 py-1.5 text-[13px] font-bold border rounded-full ${
                q.seconds === sec ? 'bg-steel-dark border-steel-dark text-white' : 'bg-white border-line text-steel-dark hover:border-steel-dark'
              }`}
            >
              {sec} sec
            </button>
          ))}
          {played.length > 0 && (
            <button type="button" onClick={clearScores} className={`ml-4 text-[13px] font-semibold underline underline-offset-4 ${confirmClear ? 'text-danger' : 'text-steel-base hover:text-rust-dark'}`}>
              {confirmClear ? 'Click again to clear for everyone' : 'Clear scores'}
            </button>
          )}
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------- the round itself
  const frac = phase === 'live' ? secsLeft / q.seconds : phase === 'done' ? 0 : 1;
  const hurry = phase === 'live' && secsLeft <= 10;

  return (
    <div className="grid lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-8 lg:gap-12 items-center">
      {overlay}
      {/* Clock */}
      <div className="flex flex-col items-center">
        <div className={`relative w-full ${stage ? 'max-w-[min(460px,58vh)]' : 'max-w-[380px]'} aspect-square`}>
          <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
            <circle cx="100" cy="100" r="88" fill="#FFFFFF" stroke="#D4D8DD" strokeWidth="12" />
            <circle
              cx="100"
              cy="100"
              r="88"
              fill="none"
              stroke={hurry ? '#C8631F' : player!.fill === '#1A2332' ? '#1A2332' : '#E07F3E'}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 88}
              strokeDashoffset={2 * Math.PI * 88 * (1 - frac)}
              style={{ transition: 'stroke-dashoffset .25s linear, stroke .3s' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {phase === 'countdown' ? (
              <span key={countdown} className="font-bold text-rust-base leading-none text-[clamp(90px,14vw,170px)] animate-pulse">{countdown}</span>
            ) : phase === 'done' ? (
              <>
                <span className="font-bold leading-none tracking-[-0.04em] text-[clamp(80px,12vw,150px)] text-rust-dark">{num(points(q))}</span>
                <span className="text-[15px] font-bold text-steel-base mt-1">{Math.abs(points(q)) === 1 ? 'point' : 'points'}</span>
              </>
            ) : (
              <>
                <span className={`font-bold leading-none tabular-nums tracking-[-0.04em] text-[clamp(80px,12vw,150px)] ${hurry ? 'text-rust-dark' : ''}`}>{secsLeft}</span>
                <span className="text-[15px] font-bold text-steel-base mt-1">{phase === 'live' ? `Score ${num(points(q))}` : 'seconds'}</span>
              </>
            )}
          </div>
        </div>
        <span className="mt-6 px-5 py-2 rounded-full font-bold text-[18px]" style={{ background: player!.fill, color: player!.text }}>
          {player!.name}'s in the hot seat
        </span>
        <span className="mt-3 text-[16px] font-semibold text-steel-base">{OWNERS[readerFor(q.player!)].name} reads the questions</span>
      </div>

      {/* Question, or result */}
      <div className="bg-white border border-line rounded-[18px] shadow-[0_10px_30px_-12px_rgb(26_35_50/0.18)] p-6 md:p-9">
        {phase === 'ready' && (
          <div className="py-4">
            <div className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-rust-dark mb-3">Quick-fire round</div>
            <h2 className="font-bold leading-[1.05] tracking-[-0.025em] text-[clamp(32px,4.5vw,54px)] mb-4">Ready, {player!.name}?</h2>
            <p className="text-[17px] text-steel-base mb-8">
              {q.seconds} seconds. First thing that comes to mind. Every pass costs a point.
            </p>
            <p className="text-[17px] text-steel-dark font-semibold -mt-5 mb-8">
              {OWNERS[readerFor(q.player!)].name} reads the questions out and presses Next or Pass.
            </p>
            <div className="flex flex-wrap items-center gap-5">
              <CircleButton onClick={go}>Go</CircleButton>
              <button type="button" onClick={toChoose} className="text-[14px] font-semibold text-steel-base underline underline-offset-4 hover:text-rust-dark">
                Pick someone else
              </button>
            </div>
          </div>
        )}

        {phase === 'countdown' && (
          <div className="py-10">
            <h2 className="font-bold leading-[1.05] tracking-[-0.025em] text-[clamp(32px,4.5vw,54px)]">Here we go…</h2>
          </div>
        )}

        {phase === 'live' && (
          <>
            <div className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-steel-base mb-4">Question {q.answered + q.passed + 1} · {OWNERS[readerFor(q.player!)].name} reading</div>
            <p key={q.pos} className={`font-bold leading-[1.1] tracking-[-0.02em] min-h-[2.3em] ${stage ? 'text-[clamp(34px,3.6vw,56px)]' : 'text-[clamp(30px,3.4vw,44px)]'}`}>
              {questionAt(q, bank.questions)}
            </p>
            <div className="flex flex-wrap gap-3 mt-8">
              <button
                type="button"
                onClick={() => next(true)}
                className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-rust-base hover:bg-rust-dark text-white font-bold text-xl shadow-[0_10px_24px_-8px_rgb(224_127_62/0.75)] active:scale-[0.97]"
              >
                <Check size={22} /> Next
              </button>
              <button
                type="button"
                onClick={() => next(false)}
                className="inline-flex items-center gap-2 px-7 py-4 rounded-full bg-white border border-line hover:border-steel-dark text-steel-dark font-bold text-xl active:scale-[0.97]"
              >
                <SkipForward size={20} /> Pass <span className="text-rust-dark">−1</span>
              </button>
            </div>
          </>
        )}

        {phase === 'done' && (
          <div className="py-2">
            <div className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-rust-dark mb-3">Time!</div>
            <h2 className="font-bold leading-[1.05] tracking-[-0.025em] text-[clamp(30px,4vw,48px)] mb-2">
              {player!.name}: {pts(points(q))}
            </h2>
            <p className="text-[16px] text-steel-base mb-7">
              {q.answered} answered{q.passed ? `, ${q.passed} passed (minus ${q.passed}).` : ', not a single pass.'}
            </p>
            <Scoreboard scores={scores} />
            {waiting.length === 0 && <Winner scores={scores} className="mt-6" onClick={() => setReplay(true)} />}
            <div className="flex flex-wrap items-center gap-3 mt-8">
              {waiting.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => choose(p)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-bold text-[16px] shadow-sm active:scale-[0.97]"
                  style={{ background: OWNERS[p].fill, color: OWNERS[p].text }}
                >
                  {OWNERS[p].name}'s turn
                </button>
              ))}
              <button type="button" onClick={toChoose} className="text-[14px] font-semibold text-steel-base underline underline-offset-4 hover:text-rust-dark">
                {waiting.length ? 'See all scores' : 'Back to the hot seat'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function PlayerCard({ player, score, onClick }: { player: Player; score?: number; onClick: () => void }) {
  const o = OWNERS[player];
  return (
    <button
      type="button"
      onClick={score === undefined ? onClick : undefined}
      aria-disabled={score !== undefined || undefined}
      className={`group rounded-[18px] p-7 text-left transition-all shadow-[0_10px_30px_-12px_rgb(26_35_50/0.35)] ${score === undefined ? 'hover:-translate-y-1' : 'cursor-default opacity-80'}`}
      style={{ background: o.fill, color: o.text }}
    >
      <div className="text-[11.5px] font-bold uppercase tracking-[0.1em] opacity-70 mb-2">{score === undefined ? 'Up next?' : 'Played'}</div>
      <div className="font-bold text-[34px] leading-none tracking-[-0.02em]">{o.name}</div>
      <div className="mt-5 text-[15px] font-bold">{score === undefined ? 'Take the hot seat' : pts(score)}</div>
    </button>
  );
}

function Scoreboard({ scores }: { scores: Partial<Record<Player, number>> }) {
  return (
    <div className="grid grid-cols-3 gap-3">
      {PLAYERS.map((p) => (
        <div key={p} className="rounded-sm border border-line bg-paper px-4 py-3">
          <div className="text-[13px] font-bold text-steel-base">{OWNERS[p].name}</div>
          <div className="font-bold text-[30px] leading-tight tabular-nums">{scores[p] === undefined ? '–' : num(scores[p]!)}</div>
        </div>
      ))}
    </div>
  );
}

const CLOSED_KEY = 'roundtable-winner-closed';

/** Everyone on the top score, so a tie shows them all. */
function leaders(scores: Partial<Record<Player, number>>) {
  const played = PLAYERS.filter((p) => scores[p] !== undefined);
  if (played.length < PLAYERS.length) return { winners: [] as Player[], top: 0 };
  const top = Math.max(...played.map((p) => scores[p]!));
  return { winners: played.filter((p) => scores[p] === top), top };
}

function Winner({ scores, className = '', onClick }: { scores: Partial<Record<Player, number>>; className?: string; onClick: () => void }) {
  const { winners, top } = leaders(scores);
  const names = winners.map((p) => OWNERS[p].name);
  return (
    <button
      type="button"
      onClick={onClick}
      title="Show the winner again"
      className={`inline-flex items-center gap-3 px-6 py-3 rounded-full bg-steel-dark hover:bg-steel-base text-white font-bold text-[18px] ${className}`}
    >
      <Trophy size={20} className="text-rust-base" />
      {winners.length === 1 ? `${names[0]} wins with ${pts(top)}` : `It's a tie: ${joinNames(names)} on ${pts(top)}`}
    </button>
  );
}

/** A score with a proper minus sign, as on the Pass button. */
const num = (n: number) => (n < 0 ? `\u2212${-n}` : String(n));
const pts = (n: number) => `${num(n)} ${Math.abs(n) === 1 ? 'point' : 'points'}`;
