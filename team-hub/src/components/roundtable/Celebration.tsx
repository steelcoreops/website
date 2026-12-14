import { useEffect, useRef } from 'react';
import { joinNames, OWNERS, type Player } from '../../lib/roundtable';

/**
 * How each photo sits in the round frame, and where the crown lands. Zoom brings faces to a similar
 * size (Rhiannon's photo is taken from further back); headX/headTop are the top of the head in the
 * frame, in per cent, after zooming. Crown width is a share of the frame.
 */
const PORTRAITS: Record<Player, { src: string; zoom: number; origin: string; headX: number; headTop: number; crown: number }> = {
  toni: { src: '/team/toni.jpg', zoom: 1.05, origin: '53% 35%', headX: 53, headTop: 4, crown: 40 },
  shari: { src: '/team/shari.png', zoom: 1.1, origin: '50% 40%', headX: 50, headTop: 5, crown: 46 },
  rhiannon: { src: '/team/rhiannon.jpeg', zoom: 1.7, origin: '54% 25%', headX: 54, headTop: 5, crown: 40 },
};

/** Full-screen winner moment: confetti, the winner's photo with a crown, and their score. */
export function Celebration({ winners, score, onClose }: { winners: Player[]; score: string; onClose: () => void }) {
  // The page re-renders many times a second, so keep the latest onClose in a ref and set the
  // timer once; otherwise it would restart on every render and never close by itself.
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Not Escape: on the stage laptop that would also knock the browser out of full screen.
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        e.stopImmediatePropagation();
        close.current();
      }
    };
    window.addEventListener('keydown', onKey, true);
    const t = setTimeout(() => close.current(), 12000);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      clearTimeout(t);
    };
  }, []);

  const tie = winners.length > 1;
  const names = winners.map((p) => OWNERS[p].name);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-steel-dark/80 backdrop-blur-sm rt-fade-in cursor-pointer"
      onClick={() => close.current()}
      role="dialog"
      aria-label={tie ? `It's a tie: ${joinNames(names)}` : `${names[0]} wins`}
    >
      <Confetti />
      <div className="relative flex flex-col items-center text-center px-6">
        <div className={`text-[13px] font-bold uppercase tracking-[0.18em] text-rust-base ${tie ? 'mb-20' : 'mb-28'}`}>{tie ? 'Quick-fire champions' : 'Quick-fire champion'}</div>
        <div className={`flex items-end justify-center ${tie ? 'gap-10' : ''}`}>
          {winners.map((p, i) => (
            <Portrait key={p} player={p} size={tie ? 'min(30vh, 260px)' : 'min(44vh, 380px)'} delay={i * 150} />
          ))}
        </div>
        <h2 className="mt-8 font-bold text-white leading-[1.02] tracking-[-0.03em] text-[clamp(44px,7vw,92px)] rt-pop" style={{ animationDelay: '300ms' }}>
          {tie ? "It's a tie!" : `${names[0]} wins!`}
        </h2>
        <p className="mt-3 text-[clamp(18px,2vw,26px)] font-bold text-white/80">
          {tie ? `${joinNames(names)}, ${score} each` : score}
        </p>
        <p className="mt-8 text-[13px] text-white/50">Click anywhere to close</p>
      </div>
    </div>
  );
}

function Portrait({ player, size, delay }: { player: Player; size: string; delay: number }) {
  const p = PORTRAITS[player];
  const o = OWNERS[player];
  return (
    <div className="relative rt-pop" style={{ width: size, height: size, animationDelay: `${delay}ms` }}>
      <div className="absolute inset-0 rounded-full overflow-hidden border-[6px] shadow-[0_20px_60px_-10px_rgb(0_0_0/0.6)]" style={{ borderColor: o.fill === '#1A2332' ? '#E07F3E' : o.fill }}>
        <img src={p.src} alt={o.name} className="w-full h-full object-cover" style={{ transform: `scale(${p.zoom})`, transformOrigin: p.origin }} />
      </div>
      <div
        className="absolute rt-crown"
        style={{ left: `${p.headX}%`, top: `${p.headTop}%`, width: `${p.crown}%`, animationDelay: `${delay + 650}ms` }}
      >
        <Crown />
      </div>
    </div>
  );
}

function Crown() {
  return (
    <svg viewBox="0 0 120 84" className="w-full h-auto drop-shadow-[0_6px_8px_rgb(0_0_0/0.45)]" aria-hidden="true">
      <defs>
        <linearGradient id="rt-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE08A" />
          <stop offset="0.55" stopColor="#F4B73A" />
          <stop offset="1" stopColor="#D48F14" />
        </linearGradient>
      </defs>
      <path
        d="M8 70 L4 22 L32 44 L60 6 L88 44 L116 22 L112 70 Z"
        fill="url(#rt-gold)"
        stroke="#A86A06"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <rect x="8" y="64" width="104" height="14" rx="4" fill="url(#rt-gold)" stroke="#A86A06" strokeWidth="3" />
      <circle cx="4" cy="22" r="6" fill="#FFE08A" stroke="#A86A06" strokeWidth="2.5" />
      <circle cx="60" cy="6" r="6" fill="#FFE08A" stroke="#A86A06" strokeWidth="2.5" />
      <circle cx="116" cy="22" r="6" fill="#FFE08A" stroke="#A86A06" strokeWidth="2.5" />
      <circle cx="35" cy="71" r="4.5" fill="#E07F3E" />
      <circle cx="60" cy="71" r="5" fill="#1A2332" />
      <circle cx="85" cy="71" r="4.5" fill="#E07F3E" />
      <path d="M60 30 l7 10 -7 10 -7 -10 z" fill="#E07F3E" stroke="#A86A06" strokeWidth="2" />
    </svg>
  );
}

/** Lightweight confetti on a canvas: a burst from the middle, then a few seconds of falling pieces. */
function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    const dpr = window.devicePixelRatio || 1;
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
    };
    resize();
    window.addEventListener('resize', resize);
    const W = () => canvas.width;
    const H = () => canvas.height;
    const colours = ['#E07F3E', '#F3B48A', '#F4B73A', '#FFFFFF', '#5E7387', '#EEF1F4', '#C8631F'];
    type Piece = { x: number; y: number; vx: number; vy: number; r: number; vr: number; w: number; h: number; c: string; life: number };
    const pieces: Piece[] = [];
    const add = (x: number, y: number, burst: boolean) => {
      const a = burst ? Math.random() * Math.PI * 2 : Math.PI / 2;
      const speed = burst ? (6 + Math.random() * 12) * dpr : (1 + Math.random() * 2) * dpr;
      pieces.push({
        x,
        y,
        vx: Math.cos(a) * speed + (burst ? 0 : (Math.random() - 0.5) * 2 * dpr),
        vy: Math.sin(a) * speed - (burst ? 6 * dpr : 0),
        r: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        w: (6 + Math.random() * 6) * dpr,
        h: (10 + Math.random() * 8) * dpr,
        c: colours[Math.floor(Math.random() * colours.length)]!,
        life: 0,
      });
    };
    for (let i = 0; i < 220; i++) add(W() / 2, H() * 0.45, true);
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const elapsed = t - start;
      if (elapsed < 4500) for (let i = 0; i < 4; i++) add(Math.random() * W(), -20 * dpr, false);
      ctx.clearRect(0, 0, W(), H());
      for (let i = pieces.length - 1; i >= 0; i--) {
        const p = pieces[i]!;
        p.vy += 0.22 * dpr;
        p.vx *= 0.99;
        p.vy = Math.min(p.vy, 7 * dpr);
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        p.life++;
        if (p.y > H() + 40 * dpr) {
          pieces.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.scale(1, Math.cos(p.life * 0.12));
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (pieces.length || elapsed < 4500) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);
  return <canvas ref={ref} className="fixed inset-0 w-full h-full pointer-events-none" />;
}
