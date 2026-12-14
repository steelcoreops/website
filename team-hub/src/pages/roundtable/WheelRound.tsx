import { ChevronLeft, ChevronRight, Zap } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { useKeys } from '../../components/roundtable/useKeys';
import { Wheel } from '../../components/roundtable/Wheel';
import { OWNERS, planSpin, SPIN_MS, TOPICS } from '../../lib/roundtable';
import { sound } from '../../lib/sound';
import { CircleButton, type RoundProps } from './parts';

const reduceMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function WheelRound({ state, update, now, soundOn, stage, me }: RoundProps) {
  // A spin started on any screen animates on every screen. A screen that joins after the spin
  // has finished shows where it landed without spinning.
  const spinId = state.spinId;
  const anim = useMemo(() => {
    if (!state.spinId) return { ms: 0, revealAt: 0 };
    const elapsed = Date.now() - state.spunAt;
    if (elapsed > SPIN_MS + 2000) return { ms: 0, revealAt: 0 };
    const ms = Math.min(SPIN_MS, Math.max(1500, SPIN_MS - elapsed));
    return { ms, revealAt: Date.now() + ms };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinId]);

  const spinning = now < anim.revealAt;
  const landed = !spinning ? state.current : null;
  const allDone = state.covered.length >= TOPICS.length;

  const landedSound = useRef<string | null>(null);
  useEffect(() => {
    if (soundOn && landed !== null && spinId && landedSound.current !== spinId) sound.land();
    if (landed !== null) landedSound.current = spinId;
  }, [landed, spinId, soundOn]);

  // Spin always moves the show on: it marks the open topic as covered and spins for the next.
  // Once all seven are covered it opens the quick-fire round.
  const spin = () => {
    if (spinning) return;
    update((s) => {
      if (s.covered.length >= TOPICS.length) return { ...s, mode: 'quickfire' };
      const covered = s.current !== null && !s.covered.includes(s.current) ? [...s.covered, s.current] : s.covered;
      const plan = planSpin({ ...s, covered }, reduceMotion);
      if (!plan) return { ...s, covered, current: null };
      return { ...s, covered, rotation: plan.rotation, current: plan.target, prompt: 0, spinId: crypto.randomUUID(), spunAt: Date.now(), spunBy: me };
    });
  };

  const stepPrompt = (by: number) =>
    landed !== null &&
    update((s) => {
      if (s.current === null) return s;
      const n = TOPICS[s.current]!.prompts.length;
      return { ...s, prompt: (s.prompt + by + n) % n };
    });

  useKeys({ ' ': spin, ArrowRight: () => stepPrompt(1), ArrowLeft: () => stepPrompt(-1) });

  const topic = landed !== null ? TOPICS[landed]! : null;
  const owner = topic ? OWNERS[topic.owner] : null;
  const lastOpen = state.covered.length === TOPICS.length - 1 && landed !== null;

  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] gap-8 lg:gap-12 items-center">
      <div className="flex flex-col items-center">
        <div className={`w-full ${stage ? 'max-w-[min(600px,66vh)]' : 'max-w-[460px]'}`}>
          <Wheel rotation={state.rotation} animMs={anim.ms} covered={state.covered} landed={landed} />
        </div>
        <CircleButton onClick={spin} busy={spinning} className="mt-8">
          {spinning ? 'Spinning…' : allDone ? (
            <>
              <Zap size={22} /> Quick-fire round
            </>
          ) : landed !== null ? (lastOpen ? 'Finish' : 'Spin next') : 'Spin'}
        </CircleButton>
        <div className="h-6 mt-3 text-[13px] text-steel-base">{state.spunBy && state.spinId && !allDone ? `Spun by ${state.spunBy}` : ''}</div>
      </div>

      <div className="bg-white border border-line rounded-[18px] shadow-[0_10px_30px_-12px_rgb(26_35_50/0.18)] p-6 md:p-8">
        {!topic ? (
          <div className="py-6">
            <div className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-steel-base mb-3">
              {spinning ? 'Round and round' : allDone ? 'All seven covered' : 'Founder roundtable'}
            </div>
            <h2 className={`font-bold leading-[1.05] tracking-[-0.025em] text-[clamp(32px,4.5vw,52px)] mb-4 ${allDone ? 'text-rust-dark' : ''}`}>
              {spinning ? 'Where will it land?' : allDone ? "That's a wrap" : state.covered.length ? 'Spin again' : 'Spin to begin'}
            </h2>
            <p className="text-[16px] leading-relaxed text-steel-base max-w-[44ch]">
              {allDone
                ? 'Every topic is covered. Finish with the quick-fire round: sixty seconds each in the hot seat.'
                : 'Land a topic, read the prompt out and talk it through. Whoever owns the topic leads it. Spin again when you are ready to move on.'}
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3 mb-5">
              <span
                className="px-4 py-1.5 rounded-full font-bold text-[15px] border"
                style={{ background: owner!.fill, color: owner!.text, borderColor: topic.owner === 'everyone' ? '#1A2332' : owner!.fill }}
              >
                {topic.owner === 'everyone' ? 'Everyone' : `${owner!.name} leads`}
              </span>
              <span className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-steel-base">{topic.title}</span>
            </div>
            <div className="relative overflow-hidden bg-paper border border-line rounded-sm pl-7 pr-5 py-5">
              <span className="absolute left-0 top-0 bottom-0 w-1 bg-rust-base" />
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-steel-base">
                  Prompt {state.prompt + 1} / {topic.prompts.length}
                </span>
                <span className="flex gap-1">
                  <RoundIcon onClick={() => stepPrompt(-1)} label="Previous prompt">
                    <ChevronLeft size={16} />
                  </RoundIcon>
                  <RoundIcon onClick={() => stepPrompt(1)} label="Next prompt">
                    <ChevronRight size={16} />
                  </RoundIcon>
                </span>
              </div>
              <p className={`font-bold leading-snug text-steel-dark ${stage ? 'text-[clamp(24px,2.4vw,34px)] min-h-[3.9em]' : 'text-[22px] min-h-[4em]'}`}>
                {topic.prompts[state.prompt]}
              </p>
            </div>
            <p className="mt-5 text-[14px] text-steel-base">
              {lastOpen ? 'Last topic. Press Finish when you are done.' : 'Press Spin next when you are ready for the next topic.'}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function RoundIcon({ onClick, label, children }: { onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="inline-flex w-8 h-8 items-center justify-center border border-line bg-white rounded-full text-steel-base hover:text-steel-dark hover:border-steel-dark"
    >
      {children}
    </button>
  );
}
