// Roundtable: the topic wheel used when the team films content together.
// Topics and prompts live here. Change a prompt, push, and it is live after the deploy.

export type Owner = 'toni' | 'shari' | 'rhiannon' | 'everyone';

export const OWNERS: Record<Owner, { name: string; fill: string; text: string; accent: string }> = {
  rhiannon: { name: 'Rhiannon', fill: '#E07F3E', text: '#1A2332', accent: '#1A2332' },
  shari: { name: 'Shari', fill: '#1A2332', text: '#FFFFFF', accent: '#E07F3E' },
  toni: { name: 'Toni', fill: '#E9B44C', text: '#1A2332', accent: '#C8631F' },
  everyone: { name: 'Everyone', fill: '#F5F7F9', text: '#1A2332', accent: '#C8631F' },
};

export type Topic = { title: string; label: string[]; owner: Owner; prompts: string[] };

// Order alternates owners round the wheel, alphabetically: Rhiannon, Shari, Toni.
export const TOPICS: Topic[] = [
  {
    title: 'Founder dependency',
    label: ['FOUNDER', 'DEPENDENCY'],
    owner: 'rhiannon',
    prompts: [
      'What is the one thing in your business that would fall over if you took a month off?',
      'Why do so many founders secretly like being the bottleneck?',
      'How do you tell the difference between being needed and being indispensable?',
      'What is the first role a founder should design themselves out of?',
      'Can a business be valuable if it cannot run without its owner?',
    ],
  },
  {
    title: 'Capacity issues',
    label: ['CAPACITY', 'ISSUES'],
    owner: 'shari',
    prompts: [
      'Is a capacity problem ever really a capacity problem, or a systems problem in disguise?',
      'When should a business hire, and when should it automate instead?',
      'What breaks first when a team is stretched too thin?',
      'How do you grow output without just adding more hours or more heads?',
      'What is the warning sign that you are at capacity, before it becomes a crisis?',
    ],
  },
  {
    title: 'Digital transformation',
    label: ['DIGITAL', 'TRANSFORMATION'],
    owner: 'toni',
    prompts: [
      'What does digital transformation actually mean for a business that sells expertise, not products?',
      'Where do most transformation projects quietly fail: the tech, the people, or the process?',
      'Is AI a real transformation, or just the latest tool everyone is rushing to bolt on?',
      'What is the first thing a founder should change, and what should they leave well alone?',
      'How do you tell real transformation from expensive box-ticking?',
    ],
  },
  {
    title: 'Communication gaps',
    label: ['COMMUNICATION', 'GAPS'],
    owner: 'rhiannon',
    prompts: [
      'Where do most messages get lost: between people, between tools, or between meetings?',
      "What is the real cost of ‘I thought someone else was handling that’?",
      'Does more communication fix gaps, or just create more noise?',
      'How much of a communication problem is actually a documentation problem?',
      'What is one thing every team assumes is written down somewhere but is not?',
    ],
  },
  {
    title: 'Accountability',
    label: ['ACCOUNTABILITY'],
    owner: 'shari',
    prompts: [
      'Who owns a result when everyone technically touched it?',
      'Does accountability come from systems, culture, or the person at the top?',
      'What is the difference between accountability and blame, and where do teams confuse them?',
      'How do you hold people accountable without micromanaging them?',
      'What happens to a business when the founder is accountable to no one?',
    ],
  },
  {
    title: 'Tech stack simplification',
    label: ['TECH STACK', 'SIMPLIFICATION'],
    owner: 'toni',
    prompts: [
      'How many tools is too many before the stack starts running the business instead of the other way round?',
      'What is the most overrated piece of software founders refuse to let go of?',
      'If you could rip out one category of tool tomorrow, what would it be?',
      'Does every new hire bring a new subscription, and how do you stop that?',
      'What is the real cost of a bloated stack that never shows up on an invoice?',
    ],
  },
  {
    title: 'Team inefficiencies',
    label: ['TEAM', 'INEFFICIENCIES'],
    owner: 'everyone',
    prompts: [
      'What is the most common bottleneck you see inside small teams?',
      'Is the problem usually the people, the process, or the lack of one?',
      'Which meeting could most teams cancel tomorrow with zero consequence?',
      "When does ‘we have always done it this way’ cost the most?",
      'What is one inefficiency founders create themselves without realising?',
    ],
  },
];

export const SPIN_MS = 4400;

/** Time per topic, chosen at the start of the session. */
export const TOPIC_LENGTHS = [180, 300];

export type TopicTimer = {
  /** When the current topic's time runs out (ms since epoch). Null while paused or before the first spin. */
  endsAt: number | null;
  /** Seconds left while paused. */
  pausedLeft: number | null;
};

export type Player = Exclude<Owner, 'everyone'>;
export const PLAYERS: Player[] = ['rhiannon', 'shari', 'toni'];
export const QF_LENGTHS = [30, 60, 90];
export const QF_COUNTDOWN_MS = 3000;

export type QuickFire = {
  /** Round length in seconds. */
  seconds: number;
  /** Who is in the hot seat, or null while choosing. */
  player: Player | null;
  /** When the 3-2-1 ends and questions start (ms since epoch). Null until Go is pressed. */
  startAt: number | null;
  /** When the round ends. Null until Go is pressed. */
  endsAt: number | null;
  answered: number;
  passed: number;
  /** Shuffled question order, shared by every player so nobody gets a repeat. */
  deck: number[];
  pos: number;
  /** Fingerprint of the questions the deck was shuffled from. A different one means reshuffle. */
  deckKey: string;
  /** Final scores for players who have finished a round. */
  scores: Partial<Record<Player, number>>;
};

export type RoundtableState = {
  /** Goes up by one on every change, so a screen can ignore echoes of older saves. */
  seq: number;
  /** Which open tab made this change, so a tab can spot late echoes of its own saves. */
  writer: string | null;
  mode: 'wheel' | 'quickfire';
  covered: number[];
  /** Total wheel rotation in degrees. Only ever grows, so every spin turns forwards. */
  rotation: number;
  /** The topic the wheel landed on, or null between topics. */
  current: number | null;
  prompt: number;
  spinId: string | null;
  spunAt: number;
  spunBy: string | null;
  topicSeconds: number;
  timer: TopicTimer;
  qf: QuickFire;
};

export const freshQuickFire = (seconds = 60): QuickFire => ({
  seconds,
  player: null,
  startAt: null,
  endsAt: null,
  answered: 0,
  passed: 0,
  deck: [],
  pos: 0,
  deckKey: '',
  scores: {},
});

export const freshState = (): RoundtableState => ({
  seq: 0,
  writer: null,
  mode: 'wheel',
  covered: [],
  rotation: 0,
  current: null,
  prompt: 0,
  spinId: null,
  spunAt: 0,
  spunBy: null,
  topicSeconds: 180,
  timer: { endsAt: null, pausedLeft: null },
  qf: freshQuickFire(),
});

/** Fills gaps in a stored state (an empty row, or one saved by an older version). */
export function normalise(raw: unknown): RoundtableState {
  const base = freshState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<RoundtableState>;
  const s: RoundtableState = { ...base, ...r, qf: { ...base.qf, ...(r.qf ?? {}) } };
  s.mode = s.mode === 'quickfire' ? 'quickfire' : 'wheel';
  s.covered = Array.isArray(s.covered) ? s.covered.filter((i) => Number.isInteger(i) && i >= 0 && i < TOPICS.length) : [];
  if (s.current !== null && !(s.current >= 0 && s.current < TOPICS.length)) s.current = null;
  if (s.qf.player !== null && !PLAYERS.includes(s.qf.player)) s.qf.player = null;
  if (typeof s.seq !== 'number') s.seq = 0;
  if (!TOPIC_LENGTHS.includes(s.topicSeconds)) s.topicSeconds = 180;
  // Older saves used a different timer shape; keep only what this version understands.
  const t = (r.timer ?? {}) as Partial<TopicTimer>;
  s.timer = { endsAt: typeof t.endsAt === 'number' ? t.endsAt : null, pausedLeft: typeof t.pausedLeft === 'number' ? t.pausedLeft : null };
  s.qf.deck = Array.isArray(s.qf.deck) ? s.qf.deck.filter((i) => Number.isInteger(i) && i >= 0) : [];
  if (s.qf.pos >= s.qf.deck.length) s.qf.pos = 0;
  if (!s.qf.scores || typeof s.qf.scores !== 'object') s.qf.scores = {};
  return s;
}

const SEG = 360 / TOPICS.length;

/** Seconds left on the current topic. Shows the full length while the wheel is still turning. */
export function topicLeft(s: RoundtableState, now: number) {
  if (s.timer.pausedLeft !== null) return s.timer.pausedLeft;
  if (s.timer.endsAt === null) return s.topicSeconds;
  return Math.min(s.topicSeconds, Math.max(0, Math.ceil((s.timer.endsAt - now) / 1000)));
}

/** Picks an uncovered topic and the rotation that lands the pointer on it. Null when all are covered. */
export function planSpin(state: RoundtableState, reduceMotion: boolean): { target: number; rotation: number } | null {
  const open = TOPICS.map((_, i) => i).filter((i) => !state.covered.includes(i));
  if (!open.length) return null;
  const target = open[Math.floor(Math.random() * open.length)]!;
  const mid = (target + 0.5) * SEG;
  let rotation = state.rotation + (reduceMotion ? 1 : 5) * 360;
  const wantMod = (((-mid) % 360) + 360) % 360;
  const haveMod = ((rotation % 360) + 360) % 360;
  rotation += (wantMod - haveMod + 360) % 360;
  rotation += (Math.random() * 2 - 1) * (SEG / 2 - 6);
  return { target, rotation };
}

/** "Rhiannon and Shari", or "Rhiannon, Shari and Toni". */
export const joinNames = (names: string[]) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

/** Who reads the questions and presses Next / Pass for a player: the next person along. */
export const readerFor = (p: Player): Player => PLAYERS[(PLAYERS.indexOf(p) + 1) % PLAYERS.length]!;
