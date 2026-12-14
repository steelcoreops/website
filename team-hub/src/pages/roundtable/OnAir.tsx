import { BookOpen, Maximize2, Play, Zap } from 'lucide-react';
import { Link } from 'react-router';
import { Badge, Eyebrow, Title } from '../../components/ui';

/** On Air: the team's filming area. Reached from a card on the hub, never from the nav. */
export function OnAir() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-16">
      <Eyebrow className="mb-6">Team only</Eyebrow>
      <Title text="On Air" className="text-[clamp(34px,6vw,56px)] mb-5" />
      <p className="text-lg text-steel-base max-w-[56ch]">
        Everything for filming content together. Everyone opens the game on their own laptop; whoever shares their screen on Zoom opens the stage view.
        Anything anyone presses shows on every screen.
      </p>

      <div className="grid lg:grid-cols-2 gap-5 mt-12">
        <div className="bg-white border border-line rounded-[18px] shadow-sm p-7">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-xs font-bold text-rust-base">01</span>
            <Badge tone="ok">Ready</Badge>
          </div>
          <h2 className="font-bold tracking-[-0.01em] text-2xl leading-snug mt-3 mb-2">Founder Roundtable</h2>
          <p className="text-[15px] text-steel-base leading-relaxed">
            Spin the wheel, land a topic, and get through as many prompts as you can before the clock runs out. Whoever owns the topic leads it.
          </p>
          <p className="mt-3 text-[15px] text-steel-base leading-relaxed flex gap-2">
            <Zap size={18} className="text-rust-base shrink-0 mt-0.5" />
            <span>
              Includes the <strong className="text-steel-dark">quick-fire round</strong>: a minute each in the hot seat, a point per answer, minus one for every pass. Switch to it from
              the top of the game.
            </span>
          </p>
          <div className="flex flex-wrap gap-3 mt-6">
            <Link to="/roundtable" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-rust-base hover:bg-rust-dark text-white text-sm font-bold shadow-sm">
              <Play size={15} /> Open the game
            </Link>
            <Link
              to="/roundtable/stage"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white border border-line hover:border-steel-base text-steel-dark text-sm font-bold"
            >
              <Maximize2 size={15} /> Stage view, for sharing
            </Link>
          </div>
        </div>

        <Link
          to="/on-air/bank"
          className="group block bg-white border border-line rounded-[18px] shadow-sm p-7 transition-all hover:shadow-md hover:border-rust-base/50 hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-xs font-bold text-rust-base">02</span>
            <BookOpen size={18} className="text-rust-base" />
          </div>
          <h2 className="font-bold tracking-[-0.01em] text-2xl leading-snug mt-3 mb-2 group-hover:text-rust-dark transition-colors">Question bank</h2>
          <p className="text-[15px] text-steel-base leading-relaxed">
            Every topic prompt and quick-fire question that could come up, to read ahead of filming. Change the wording, add new ones or cut any you
            don't like. Print it or save it as a PDF.
          </p>
          <span className="inline-flex items-center gap-1.5 mt-6 text-sm font-bold text-rust-dark">Open the bank →</span>
        </Link>
      </div>
    </div>
  );
}
