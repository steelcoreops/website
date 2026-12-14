import { Maximize2, Minimize2, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Logo } from '../../components/Logo';
import { Notice, Spinner } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { fileRound, phaseOf } from '../../lib/quickfire';
import { freshState, TOPICS, type RoundtableState } from '../../lib/roundtable';
import { sound } from '../../lib/sound';
import { useRoundtable } from '../../lib/useRoundtable';
import { useBank } from '../../lib/bank';
import { QuickFireRound } from './QuickFireRound';
import { WheelRound } from './WheelRound';

export function Roundtable({ stage = false }: { stage?: boolean }) {
  const { profile } = useAuth();
  const { state, live, error, update } = useRoundtable();
  const [now, setNow] = useState(() => Date.now());
  const [soundOn, setSoundOn] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const fullscreen = useFullscreen();
  const { bank } = useBank();

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, []);

  if (!state) {
    return error ? (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <Notice tone="error">{error}</Notice>
      </div>
    ) : (
      <Spinner />
    );
  }

  const me = profile?.full_name?.split(' ')[0] || null;
  const setMode = (mode: RoundtableState['mode']) =>
    update((s) => {
      const at = Date.now();
      // Leaving a finished quick-fire round files its score first.
      const qf = phaseOf(s.qf, at) === 'done' ? fileRound(s.qf, at) : s.qf;
      return { ...s, mode, qf };
    });

  const resetSession = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 4000);
      return;
    }
    setConfirmReset(false);
    update((s) => ({ ...freshState(), rotation: s.rotation, topicSeconds: s.topicSeconds, qf: { ...freshState().qf, seconds: s.qf.seconds } }));
  };

  const props = { state, update, now, soundOn, stage, me, bank };
  const pad = stage ? 'px-6 lg:px-10' : '';

  return (
    <div className={stage ? 'min-h-screen flex flex-col bg-cloud' : 'max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-12'}>
      {/* Top bar */}
      <div className={`flex flex-wrap items-center gap-x-5 gap-y-3 ${stage ? `${pad} pt-6 pb-2` : 'mb-8'}`}>
        {stage ? (
          <>
            <Logo />
            <span className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-steel-base border-l border-line pl-5">Founder Roundtable</span>
          </>
        ) : (
          <div>
            <Link to="/on-air" className="inline-block text-[13px] font-bold text-steel-base hover:text-rust-dark mb-1.5">
              ← On Air
            </Link>
            <h1 className="font-bold leading-[1.05] tracking-[-0.025em] text-[clamp(30px,5vw,44px)]">
              Founder <span className="text-rust-base">roundtable</span>
            </h1>
          </div>
        )}
        <div className="flex-1" />
        <div className="inline-flex p-1 rounded-full bg-white border border-line">
          <ModeTab on={state.mode === 'wheel'} onClick={() => setMode('wheel')}>
            Wheel <span className="opacity-60 font-semibold">{state.covered.length}/{TOPICS.length}</span>
          </ModeTab>
          <ModeTab on={state.mode === 'quickfire'} onClick={() => setMode('quickfire')}>
            Quick-fire
          </ModeTab>
        </div>
        <LiveDot live={live} />
        <ToolButton
          onClick={() => {
            sound.unlock();
            setSoundOn((v) => !v);
          }}
          label={soundOn ? 'Sound on' : 'Sound off'}
        >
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
        <div className={stage ? pad : 'mb-6'}>
          <Notice tone="error">{error}</Notice>
        </div>
      )}

      <div className={stage ? `flex-1 flex flex-col justify-center ${pad} py-6` : ''}>
        {state.mode === 'wheel' ? <WheelRound {...props} /> : <QuickFireRound {...props} />}
      </div>

      <div className={`flex flex-wrap items-center justify-between gap-3 text-[13px] text-steel-base ${stage ? `${pad} pb-5` : 'mt-10'}`}>
        <span>{state.mode === 'wheel' ? 'Space spins · arrows change the prompt · T pauses the clock' : 'Space starts and moves on · P passes'}</span>
        <button type="button" onClick={resetSession} className={`font-semibold underline underline-offset-4 ${confirmReset ? 'text-danger' : 'hover:text-rust-dark'}`}>
          {confirmReset ? 'Click again to reset for everyone' : 'Reset whole session'}
        </button>
      </div>
    </div>
  );
}

function ModeTab({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[13px] font-bold transition-colors ${
        on ? 'bg-steel-dark text-white' : 'text-steel-base hover:text-steel-dark'
      }`}
    >
      {children}
    </button>
  );
}

function LiveDot({ live }: { live: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 text-[13px] font-bold text-steel-base" title={live ? 'Changes from any screen show here straight away' : 'Reconnecting'}>
      <span className={`w-2 h-2 rounded-full ${live ? 'bg-ok' : 'bg-rust-base animate-pulse'}`} />
      {live ? 'Live' : 'Connecting'}
    </span>
  );
}

function ToolButton({ onClick, label, children }: { onClick: () => void; label: string; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="inline-flex items-center gap-1.5 px-3 py-2 border border-line bg-white rounded-full text-[13px] font-bold text-steel-base hover:text-steel-dark hover:border-steel-dark"
    >
      {children}
      <span className="hidden sm:inline">{label}</span>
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
