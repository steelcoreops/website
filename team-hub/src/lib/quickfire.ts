// Quick-fire round: one person in the hot seat answers as many as they can before time runs out.
// Questions are one-breath answers. Add, cut or reword freely; the order is shuffled each session.

import { QF_COUNTDOWN_MS, type QuickFire } from './roundtable';

export const QUESTIONS: string[] = [
  'Hire or automate?',
  'One tool you would never give up?',
  'Slack or email?',
  'The worst meeting in business?',
  'The task founders hold on to longest?',
  'Biggest time-waster in a small team?',
  'Systems or people first?',
  'First thing you would automate in any business?',
  'Spreadsheet or software?',
  'One word for a great client?',
  'Most overrated business advice?',
  'Best decision you made this year?',
  'Morning person or night owl?',
  'One process every business should write down?',
  'Fastest way to lose a good client?',
  'Delegate it or do it yourself?',
  'Your most-used app?',
  'One habit that saves you an hour a week?',
  'Inbox zero: yes or no?',
  'Biggest red flag in a new hire?',
  'Calls or voice notes?',
  'What should founders stop doing tomorrow?',
  'One sign a business has outgrown its founder?',
  'Best money you ever spent on the business?',
  'Worst money you ever spent on the business?',
  'AI: overhyped or underused?',
  'Four-day week: yes or no?',
  'Your go-to productivity trick?',
  'One thing clients never see but always feel?',
  'Hardest job to hand over?',
  'Plan the week on Sunday or Monday?',
  'Best question to ask a new client?',
  'Price rise: email or call?',
  'Biggest myth about scaling?',
  'One rule every team should have?',
  'Something you wish you had done sooner?',
  'Fix it fast or fix it properly?',
  'Best part of running your own business?',
  'One word to describe this year?',
  'Your founder superpower?',
  'Checklist or gut feel?',
  'The one report you actually read?',
];

/** A shuffled order for a bank of n questions. */
export const shuffled = (n: number) => {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
};

/** The question at this point in the deck. Falls back to the first if a question was cut after shuffling. */
export const questionAt = (q: QuickFire, questions: string[]) => questions[q.deck[q.pos] ?? -1] ?? questions[0] ?? '';

export type Phase = 'choose' | 'ready' | 'countdown' | 'live' | 'done';

export function phaseOf(q: QuickFire, now: number): Phase {
  if (!q.player) return 'choose';
  if (q.startAt === null || q.endsAt === null) return 'ready';
  if (now < q.startAt) return 'countdown';
  if (now < q.endsAt) return 'live';
  return 'done';
}

/** Scores including a round that has just finished but not been filed yet. */
export function allScores(q: QuickFire, now: number) {
  return q.player && phaseOf(q, now) === 'done' ? { ...q.scores, [q.player]: q.answered } : q.scores;
}

/** Files a finished round's score and clears the hot seat. */
export function fileRound(q: QuickFire, now: number): QuickFire {
  return { ...q, scores: allScores(q, now), player: null, startAt: null, endsAt: null, answered: 0, passed: 0 };
}

export const startRound = (q: QuickFire, now: number): QuickFire => {
  const startAt = now + QF_COUNTDOWN_MS;
  return { ...q, startAt, endsAt: startAt + q.seconds * 1000, answered: 0, passed: 0 };
};

/** Moves to the next question, reshuffling when the deck runs out. */
export function advance(q: QuickFire, answered: boolean, n: number): QuickFire {
  // deckKey is left as it is: the same questions, just a new order.
  const next = { ...q, answered: q.answered + (answered ? 1 : 0), passed: q.passed + (answered ? 0 : 1), pos: q.pos + 1 };
  if (next.pos >= next.deck.length) return { ...next, deck: shuffled(n), pos: 0 };
  return next;
}
