import { memo } from 'react';
import { OWNERS, TOPICS } from '../../lib/roundtable';

const N = TOPICS.length;
const SEG = 360 / N;
const R = 192;
const STEEL = '#1A2332';
const RUST = '#E07F3E';

function polar(rad: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [200 + rad * Math.sin(a), 200 - rad * Math.cos(a)];
}

function slicePath(i: number) {
  const [x0, y0] = polar(R, i * SEG);
  const [x1, y1] = polar(R, (i + 1) * SEG);
  return `M 200 200 L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${R} ${R} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
}

const Faces = memo(function Faces() {
  return (
    <>
      {TOPICS.map((t, i) => {
        const o = OWNERS[t.owner];
        const mid = (i + 0.5) * SEG;
        const [cx, cy] = polar(128, mid);
        const blockH = 13 + t.label.length * 13;
        const y = cy - blockH / 2 + 10;
        return (
          <g key={i} data-seg={i}>
            <path d={slicePath(i)} fill={o.fill} />
            {/* Turned to face outwards, so the topic under the pointer always reads upright. */}
            <text textAnchor="middle" fontFamily="Archivo, sans-serif" transform={`rotate(${mid.toFixed(2)} ${cx.toFixed(2)} ${cy.toFixed(2)})`}>
              <tspan x={cx} y={y} fontWeight={800} fontSize={8.5} letterSpacing={1.2} fill={o.accent}>
                {o.name.toUpperCase()}
              </tspan>
              {t.label.map((line) => (
                <tspan key={line} x={cx} dy={13} fontWeight={800} fontSize={line.length > 11 ? 9.2 : 10.5} letterSpacing={-0.1} fill={o.text}>
                  {line}
                </tspan>
              ))}
            </text>
          </g>
        );
      })}
      {TOPICS.map((_, i) => {
        const [x, y] = polar(R, i * SEG);
        return <line key={i} x1={200} y1={200} x2={x} y2={y} stroke="#FFFFFF" strokeWidth={2.5} />;
      })}
      <circle cx={200} cy={200} r={194} fill="none" stroke={STEEL} strokeWidth={4} />
      <circle cx={200} cy={200} r={30} fill={STEEL} stroke={RUST} strokeWidth={3} />
      <rect x={191} y={191} width={18} height={18} fill="none" stroke={RUST} strokeWidth={2.5} transform="rotate(45 200 200)" />
    </>
  );
});

export function Wheel({ rotation, animMs, covered, landed }: { rotation: number; animMs: number; covered: number[]; landed: number | null }) {
  return (
    <div className="relative w-full aspect-square">
      {/* Pointer */}
      <div className="absolute left-1/2 -top-3 -translate-x-1/2 z-10 flex flex-col items-center">
        <div className="w-0 h-0 border-l-[16px] border-r-[16px] border-t-[28px] border-l-transparent border-r-transparent border-t-rust-base drop-shadow-[0_3px_4px_rgb(26_35_50/0.35)]" />
      </div>
      <svg
        viewBox="0 0 400 400"
        role="img"
        aria-label="Topic wheel"
        className="w-full h-full block"
        style={{
          transform: `rotate(${rotation}deg)`,
          transition: animMs > 0 ? `transform ${animMs}ms cubic-bezier(.16,.72,.15,1)` : 'none',
          filter: 'drop-shadow(0 10px 18px rgb(26 35 50 / 0.18))',
        }}
      >
        <Faces />
        {/* Fade topics already covered. */}
        {covered.map((i) => (
          <path key={i} d={slicePath(i)} fill="#EEF1F4" opacity={0.72} pointerEvents="none" />
        ))}
        {/* Outline the topic that just landed, keeping the rest of the wheel bright. */}
        {landed !== null && (
          <path d={slicePath(landed)} fill="none" stroke="#E07F3E" strokeWidth={6} strokeLinejoin="round" pointerEvents="none" className="animate-pulse" />
        )}
      </svg>
    </div>
  );
}
