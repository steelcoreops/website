import { ChevronLeft, ChevronRight, Pause, Play, Zap } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { useKeys } from '../../components/roundtable/useKeys';
import { Wheel } from '../../components/roundtable/Wheel';
import { OWNERS, planSpin, SPIN_MS, TOPIC_LENGTHS, topicLeft, TOPICS, type RoundtableState } from '../../lib/roundtable';
import { sound } from '../../lib/sound';
import { CircleButton, type RoundProps } from './parts';

const reduceMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function WheelRound({ state, update, now, soundOn, stage, me, bank }: RoundProps) {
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
  const left = topicLeft(state, now);
  const paused = state.timer.pausedLeft !== null;
  const timeUp = landed !== null && !paused && state.timer.endsAt !== null && left === 0;

  // The wheel clicks as each slice passes the pointer, on every screen that shows the spin.
  // A screen that opens after the spin, or comes back from quick-fire, stays quiet.
  const lastRotation = useRef(state.rotation);
  const stopClicks = useRef<(() => void) | null>(null);
  useEffect(() => {
    const from = lastRotation.current;
    if (!soundOn || anim.ms === 0 || from >= state.rotation) return;
    const stop = sound.spin(from, state.rotation, anim.ms, 360 / TOPICS.length);
    stopClicks.current = stop;
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinId]);
  // Turning sound off silences a spin that is already clicking.
  useEffect(() => {
    if (!soundOn) stopClicks.current?.();
  }, [soundOn]);
  useEffect(() => {
    lastRotation.current = state.rotation;
  }, [state.rotation]);
  const timeUpSound = useRef<string | null>(timeUp ? state.spinId : null);
  useEffect(() => {
    if (timeUp && spinId && timeUpSound.current !== spinId) {
      timeUpSound.current = spinId;
      if (soundOn) sound.ding();
    }
  }, [timeUp, spinId, soundOn]);

  // Spin always moves the show on: it marks the open topic as covered and spins for the next.
  // Once all seven are covered it opens the quick-fire round.
  const spin = () => {
    if (spinning) return;
    update((s) => {
      if (s.covered.length >= TOPICS.length) return { ...s, mode: 'quickfire' };
      const covered = s.current !== null && !s.covered.includes(s.current) ? [...s.covered, s.current] : s.covered;
      const plan = planSpin({ ...s, covered }, reduceMotion);
      if (!plan) return { ...s, covered, current: null, timer: { endsAt: null, pausedLeft: null } };
      const at = Date.now();
      // The topic clock starts by itself the moment the wheel stops.
      const timer = { endsAt: at + SPIN_MS + s.topicSeconds * 1000, pausedLeft: null };
      return { ...s, covered, rotation: plan.rotation, current: plan.target, prompt: 0, spinId: crypto.randomUUID(), spunAt: at, spunBy: me, timer };
    });
  };

  const stepPrompt = (by: number) =>
    landed !== null &&
    update((s) => {
      if (s.current === null) return s;
      const n = bank.prompts[s.current]!.length;
      return { ...s, prompt: (s.prompt + by + n) % n };
    });

  const togglePause = () =>
    landed !== null &&
    !timeUp &&
    update((s) => {
      const at = Date.now();
      if (s.timer.pausedLeft !== null) return { ...s, timer: { endsAt: at + s.timer.pausedLeft * 1000, pausedLeft: null } };
      if (s.timer.endsAt === null) return s;
      return { ...s, timer: { endsAt: null, pausedLeft: topicLeft(s, at) } };
    });

  // Changing the length mid-topic keeps the time already spent and moves the finish line.
  const setLength = (sec: number) =>
    update((s): RoundtableState => {
      const diff = (sec - s.topicSeconds) * 1000;
      if (s.current === null || diff === 0) return { ...s, topicSeconds: sec };
      const t = s.timer;
      return {
        ...s,
        topicSeconds: sec,
        timer: {
          endsAt: t.endsAt === null ? null : t.endsAt + diff,
          pausedLeft: t.pausedLeft === null ? null : Math.max(0, Math.min(sec, t.pausedLeft + diff / 1000)),
        },
      };
    });

  useKeys({ ' ': spin, ArrowRight: () => stepPrompt(1), ArrowLeft: () => stepPrompt(-1), t: togglePause });

  const topic = landed !== null ? TOPICS[landed]! : null;
  const owner = topic ? OWNERS[topic.owner] : null;
  const prompts = landed !== null ? bank.prompts[landed]! : [];
  const lastOpen = state.covered.length === TOPICS.length - 1 && landed !== null;

  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] gap-8 lg:gap-12 items-center">
      <div className="flex flex-col items-center">
        <div className={`w-full ${stage ? 'max-w-[min(600px,66vh)]' : 'max-w-[460px]'}`}>
          <Wheel rotation={state.rotation} animMs={anim.ms} covered={state.covered} landed={landed} />
        </div>
        <CircleButton onClick={spin} busy={spinning} nudge={timeUp} className="mt-8">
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
                : `Land a topic and get through as many prompts as you can in ${state.topicSeconds / 60} minutes. Whoever owns the topic leads it. The clock starts when the wheel stops.`}
            </p>
            {!allDone && (
              <div className="flex items-center gap-2 mt-7">
                <span className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-steel-base mr-1">Time per topic</span>
                <LengthChips value={state.topicSeconds} onChange={setLength} />
              </div>
            )}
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
                  Prompt {(state.prompt % prompts.length) + 1} / {prompts.length}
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
                {prompts[state.prompt % prompts.length]}
              </p>
            </div>
            <div className="mt-6 pt-6 border-t border-line">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <div className={`text-[11.5px] font-bold uppercase tracking-[0.1em] mb-1 ${timeUp ? 'text-rust-dark' : 'text-steel-base'}`}>
                    {timeUp ? (lastOpen ? "Time's up. Press Finish" : "Time's up. Spin next") : paused ? 'Paused' : 'Time on this topic'}
                  </div>
                  <div className={`font-bold leading-none tabular-nums tracking-[-0.03em] text-[clamp(44px,4.6vw,64px)] ${timeUp ? 'text-rust-dark' : left <= 30 ? 'text-rust-dark' : ''}`}>
                    {String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <LengthChips value={state.topicSeconds} onChange={setLength} />
                  {!timeUp && (
                    <button
                      type="button"
                      onClick={togglePause}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-line bg-white text-[13px] font-bold text-steel-dark hover:border-steel-dark"
                    >
                      {paused ? <Play size={14} /> : <Pause size={14} />} {paused ? 'Resume' : 'Pause'}
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-4 h-1.5 rounded-full bg-cloud overflow-hidden">
                <div
                  className={`h-full rounded-full ${timeUp || left <= 30 ? 'bg-rust-dark' : 'bg-rust-base'}`}
                  style={{ width: `${(left / state.topicSeconds) * 100}%`, transition: 'width .25s linear' }}
                />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function LengthChips({ value, onChange }: { value: number; onChange: (sec: number) => void }) {
  return (
    <>
      {TOPIC_LENGTHS.map((sec) => (
        <button
          key={sec}
          type="button"
          onClick={() => onChange(sec)}
          className={`px-3.5 py-1.5 text-[13px] font-bold border rounded-full ${
            value === sec ? 'bg-steel-dark border-steel-dark text-white' : 'bg-white border-line text-steel-dark hover:border-steel-dark'
          }`}
        >
          {sec / 60} min
        </button>
      ))}
    </>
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
