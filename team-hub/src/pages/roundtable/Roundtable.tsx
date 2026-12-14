import { ChevronLeft, ChevronRight, Maximize2, Minimize2, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Logo } from '../../components/Logo';
import { Wheel } from '../../components/roundtable/Wheel';
import { Button, Notice, Spinner } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { freshState, mmss, OWNERS, planSpin, secondsLeft, SPIN_MS, TIMER_PRESETS, TOPICS, type RoundtableState } from '../../lib/roundtable';
import { sound } from '../../lib/sound';
import { useRoundtable } from '../../lib/useRoundtable';

const reduceMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Roundtable({ stage = false }: { stage?: boolean }) {
  const { profile } = useAuth();
  const { state, live, error, update } = useRoundtable();
  const [now, setNow] = useState(() => Date.now());
  const [soundOn, setSoundOn] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, []);

  // A spin started on any screen animates on every screen. A screen that joins after the spin
  // has finished shows where it landed without spinning.
  const spinId = state?.spinId ?? null;
  const anim = useMemo(() => {
    if (!state?.spinId) return { ms: 0, revealAt: 0 };
    const elapsed = Date.now() - state.spunAt;
    if (elapsed > SPIN_MS + 2000) return { ms: 0, revealAt: 0 };
    const ms = Math.min(SPIN_MS, Math.max(1500, SPIN_MS - elapsed));
    return { ms, revealAt: Date.now() + ms };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinId]);

  const spinning = now < anim.revealAt;
  const landed = state && !spinning ? state.current : null;
  const left = state ? secondsLeft(state.timer, now) : 0;
  const timeUp = Boolean(state?.timer.endsAt) && left === 0;
  const allDone = state ? state.covered.length >= TOPICS.length : false;

  // Sounds on this laptop only, so turn them on where the screen is shared.
  const landedSound = useRef<string | null>(null);
  useEffect(() => {
    if (soundOn && landed !== null && spinId && landedSound.current !== spinId) sound.land();
    if (landed !== null) landedSound.current = spinId;
  }, [landed, spinId, soundOn]);
  const timeUpSound = useRef<number | null>(null);
  useEffect(() => {
    const endsAt = state?.timer.endsAt ?? null;
    if (timeUp && endsAt && timeUpSound.current !== endsAt) {
      timeUpSound.current = endsAt;
      if (soundOn) sound.ding();
    }
  }, [timeUp, state?.timer.endsAt, soundOn]);

  const me = profile?.full_name?.split(' ')[0] || null;

  const stopTimer = (s: RoundtableState): RoundtableState => ({ ...s, timer: { ...s.timer, endsAt: null, remaining: s.timer.duration } });

  const spin = (markCurrent = false) => {
    if (!state || spinning) return;
    update((s) => {
      const covered = markCurrent && s.current !== null && !s.covered.includes(s.current) ? [...s.covered, s.current] : s.covered;
      const plan = planSpin({ ...s, covered }, reduceMotion);
      if (!plan) return stopTimer({ ...s, covered, current: null });
      return stopTimer({
        ...s,
        covered,
        rotation: plan.rotation,
        current: plan.target,
        prompt: 0,
        spinId: crypto.randomUUID(),
        spunAt: Date.now(),
        spunBy: me,
      });
    });
  };

  const stepPrompt = (by: number) =>
    landed !== null &&
    update((s) => {
      if (s.current === null) return s;
      const n = TOPICS[s.current]!.prompts.length;
      return { ...s, prompt: (s.prompt + by + n) % n };
    });

  const toggleTimer = () =>
    update((s) => {
      const t = s.timer;
      if (t.endsAt !== null && secondsLeft(t, Date.now()) > 0) {
        return { ...s, timer: { ...t, endsAt: null, remaining: secondsLeft(t, Date.now()) } };
      }
      const from = t.endsAt !== null || t.remaining <= 0 ? t.duration : t.remaining;
      return { ...s, timer: { ...t, endsAt: Date.now() + from * 1000, remaining: from } };
    });

  const setLength = (min: number) => update((s) => ({ ...s, timer: { duration: min * 60, endsAt: null, remaining: min * 60 } }));

  const resetSession = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 4000);
      return;
    }
    setConfirmReset(false);
    update((s) => ({ ...freshState(s.timer.duration), rotation: s.rotation }));
  };

  // Keyboard: Space spins, arrows change prompt, T starts or pauses the timer.
  const keys = useRef({ spin, stepPrompt, toggleTimer, landed });
  keys.current = { spin, stepPrompt, toggleTimer, landed };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest('input, textarea, [contenteditable="true"]') || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = keys.current;
      if (e.repeat) return;
      if (e.key === ' ') {
        // Never let Space click whichever button last had focus.
        e.preventDefault();
        if (k.landed === null) k.spin();
      } else if (e.key === 'ArrowRight') k.stepPrompt(1);
      else if (e.key === 'ArrowLeft') k.stepPrompt(-1);
      else if ((e.key === 't' || e.key === 'T') && k.landed !== null) k.toggleTimer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const fullscreen = useFullscreen();

  if (!state) {
    return error ? (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <Notice tone="error">{error}</Notice>
      </div>
    ) : (
      <Spinner />
    );
  }

  const topic = landed !== null ? TOPICS[landed]! : null;
  const owner = topic ? OWNERS[topic.owner] : null;

  return (
    <div className={stage ? 'min-h-screen flex flex-col bg-cloud' : 'max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-12'}>
      {/* Top bar */}
      <div className={`flex flex-wrap items-center gap-x-5 gap-y-3 ${stage ? 'px-6 lg:px-10 pt-6 pb-2' : 'mb-8'}`}>
        {stage ? (
          <Logo />
        ) : (
          <div>
            <div className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-steel-base mb-1.5">Filming</div>
            <h1 className="font-bold leading-[1.05] tracking-[-0.025em] text-[clamp(30px,5vw,44px)]">
              Founder <span className="text-rust-base">roundtable</span>
            </h1>
          </div>
        )}
        {stage && (
          <span className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-steel-base border-l border-line pl-5">Founder Roundtable</span>
        )}
        <div className="flex-1" />
        <LiveDot live={live} />
        <span className="text-[13px] font-bold text-steel-base">
          <span className="text-steel-dark">{String(state.covered.length).padStart(2, '0')}</span> / {String(TOPICS.length).padStart(2, '0')} covered
        </span>
        <ToolButton onClick={() => { sound.unlock(); setSoundOn((v) => !v); }} label={soundOn ? 'Sound on' : 'Sound off'}>
          {soundOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
        </ToolButton>
        {stage ? (
          <>
            <ToolButton onClick={fullscreen.toggle} label={fullscreen.on ? 'Exit full screen' : 'Full screen'}>
              {fullscreen.on ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </ToolButton>
            <Link to="/roundtable" className="text-[13px] font-bold text-steel-base hover:text-steel-dark">
              Leave stage
            </Link>
          </>
        ) : (
          <Link to="/roundtable/stage" className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-steel-dark text-white text-sm font-bold shadow-sm hover:bg-steel-base">
            <Maximize2 size={14} /> Stage view
          </Link>
        )}
      </div>

      {error && (
        <div className={stage ? 'px-6 lg:px-10' : 'mb-6'}>
          <Notice tone="error">{error}</Notice>
        </div>
      )}

      <div className={`grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] gap-8 lg:gap-12 items-center ${stage ? 'flex-1 px-6 lg:px-10 py-6' : ''}`}>
        {/* Wheel */}
        <div className="flex flex-col items-center">
          <div className={`w-full ${stage ? 'max-w-[min(600px,68vh)]' : 'max-w-[460px]'}`}>
            <Wheel rotation={state.rotation} animMs={anim.ms} covered={state.covered} landed={landed} />
          </div>
          <button
            type="button"
            onClick={() => spin(false)}
            disabled={spinning || allDone || landed !== null}
            className="mt-8 px-16 py-4 rounded-full bg-rust-base text-white font-bold text-2xl tracking-[-0.01em] shadow-[0_8px_20px_-6px_rgb(224_127_62/0.6)] hover:bg-rust-dark active:scale-[0.98] transition-all disabled:opacity-40 disabled:shadow-none disabled:pointer-events-none"
          >
            {spinning ? 'Spinning' : 'Spin'}
          </button>
          <div className="h-6 mt-3 text-[13px] text-steel-base">
            {state.spunBy && state.spinId ? `Spun by ${state.spunBy}` : ''}
          </div>
        </div>

        {/* Console */}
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
                  ? 'Every topic is covered. Reset the session below to run it again.'
                  : 'Land a topic, read the prompt out, talk it through on the timer, then spin again. Whoever owns the topic leads it.'}
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-3 mb-5">
                <span
                  className="px-4 py-1.5 rounded-full font-bold text-[15px] border"
                  style={{ background: owner!.fill, color: owner!.text, borderColor: owner!.fill === '#F5F7F9' ? '#1A2332' : owner!.fill }}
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
                    <ToolButton onClick={() => stepPrompt(-1)} label="Previous prompt" iconOnly>
                      <ChevronLeft size={16} />
                    </ToolButton>
                    <ToolButton onClick={() => stepPrompt(1)} label="Next prompt" iconOnly>
                      <ChevronRight size={16} />
                    </ToolButton>
                  </span>
                </div>
                <p className={`font-bold leading-snug text-steel-dark ${stage ? 'text-[clamp(22px,2.2vw,32px)] min-h-[3.9em]' : 'text-[22px] min-h-[4em]'}`}>
                  {topic.prompts[state.prompt]}
                </p>
              </div>

              <div className="flex flex-wrap items-end justify-between gap-4 mt-6 pt-6 border-t border-line">
                <div>
                  <div className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-steel-base mb-1">{timeUp ? "Time's up" : 'Discussion timer'}</div>
                  <div className={`font-bold leading-none tabular-nums tracking-[-0.03em] text-[clamp(48px,5vw,68px)] ${timeUp ? 'text-rust-dark animate-pulse' : ''}`}>{mmss(left)}</div>
                </div>
                <div className="flex gap-2">
                  <Button onClick={toggleTimer}>
                    {state.timer.endsAt !== null && !timeUp ? <Pause size={14} /> : <Play size={14} />}
                    {state.timer.endsAt !== null && !timeUp ? 'Pause' : 'Start'}
                  </Button>
                  <Button variant="outline" onClick={() => update(stopTimer)}>
                    <RotateCcw size={14} /> Reset
                  </Button>
                </div>
              </div>
              <div className="flex items-center gap-2 mt-4">
                <span className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-steel-base mr-1">Length</span>
                {TIMER_PRESETS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setLength(m)}
                    className={`px-3.5 py-1.5 text-[13px] font-bold border rounded-full ${
                      state.timer.duration === m * 60 ? 'bg-steel-dark border-steel-dark text-white' : 'bg-white border-line text-steel-dark hover:border-steel-dark'
                    }`}
                  >
                    {m} min
                  </button>
                ))}
              </div>

              <Button variant="secondary" className="w-full mt-6 py-3.5" onClick={() => spin(true)} disabled={spinning}>
                {state.covered.length + 1 >= TOPICS.length ? 'Done, that wraps it up' : 'Done, spin the next topic'}
              </Button>
            </>
          )}
        </div>
      </div>

      <div className={`flex flex-wrap items-center justify-between gap-3 text-[13px] text-steel-base ${stage ? 'px-6 lg:px-10 pb-5' : 'mt-10'}`}>
        <span>Space spins · arrows change prompt · T starts the timer</span>
        <button type="button" onClick={resetSession} className={`font-semibold underline underline-offset-4 ${confirmReset ? 'text-danger' : 'hover:text-rust-dark'}`}>
          {confirmReset ? 'Click again to reset for everyone' : 'Reset whole session'}
        </button>
      </div>
    </div>
  );
}

function LiveDot({ live }: { live: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-2 text-[13px] font-bold text-steel-base"
      title={live ? 'Changes from any screen show here straight away' : 'Reconnecting'}
    >
      <span className={`w-2 h-2 rounded-full ${live ? 'bg-ok' : 'bg-rust-base animate-pulse'}`} />
      {live ? 'Live' : 'Connecting'}
    </span>
  );
}

function ToolButton({ onClick, label, children, iconOnly }: { onClick: () => void; label: string; children: React.ReactNode; iconOnly?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`inline-flex items-center gap-1.5 border border-line bg-white rounded-full text-steel-base hover:text-steel-dark hover:border-steel-dark text-[13px] font-bold ${
        iconOnly ? 'w-8 h-8 justify-center' : 'px-3 py-2'
      }`}
    >
      {children}
      {!iconOnly && <span className="hidden sm:inline">{label}</span>}
    </button>
  );
}

function useFullscreen() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const sync = () => setOn(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  return {
    on,
    toggle: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()),
  };
}
