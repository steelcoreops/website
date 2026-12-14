// Quick-fire round: one person in the hot seat answers as many as they can before time runs out.
// Questions are one-breath answers. Add, cut or reword freely; the order is shuffled each session.

import { QF_COUNTDOWN_MS, type QuickFire } from './roundtable';

export const QUESTIONS: string[] = [
  // Business and operations
  'Hire or automate?',
  'One tool you would never give up?',
  'Slack or email?',
  'The meeting you would scrap first?',
  'The task founders hold on to longest?',
  'Biggest time-waster in a small team?',
  'Systems or people first?',
  'First thing you would automate in any business?',
  'Spreadsheet or software?',
  'One word for a great client?',
  'Most overrated business advice?',
  'One process every business should write down?',
  'Fastest way to lose a good client?',
  'Delegate it or do it yourself?',
  'Inbox zero: yes or no?',
  'Biggest red flag in a new hire?',
  'Calls or voice notes?',
  'What should founders stop doing tomorrow?',
  'One sign a business has outgrown its founder?',
  'Best money you ever spent on the business?',
  'Worst money you ever spent on the business?',
  'AI: overhyped or underused?',
  'Four-day week: yes or no?',
  'One thing clients never see but always feel?',
  'Hardest job to hand over?',
  'Best question to ask a new client?',
  'Price rise: email or call?',
  'Biggest myth about scaling?',
  'One rule every team should have?',
  'Fix it fast or fix it properly?',
  'Checklist or gut feel?',
  'The one report you actually read?',
  'The number every founder should know by heart?',
  'Retainer or project?',
  'Niche down or stay broad?',
  'Best way to say no to a client?',
  'Discount or add value?',
  'Biggest leak in most sales processes?',
  'One thing to do the day a client signs?',
  'Raise prices or win more clients?',
  'What makes a new process actually stick?',
  'Weekly team meeting: keep or kill?',
  'Async or in the room?',
  'Hardest part of managing people?',
  'First hire every founder should make?',
  'Freelancer or employee?',
  'Training: video or written?',
  'Who should write the processes: the founder or the team?',
  'Best way to get a testimonial?',
  'One number you check every week?',
  'Busy or productive: how do you tell?',
  'Long-term client or high-paying client?',
  'The thing clients thank you for most?',
  'Biggest mistake in a client handover?',
  'One question to ask before buying any new tool?',

  // Working life
  'Morning person or night owl?',
  'Your go-to productivity trick?',
  'Plan the week on Sunday or Monday?',
  'One habit that saves you an hour a week?',
  'Something you wish you had done sooner?',
  'Best part of running your own business?',
  'One word to describe this year?',
  'Your founder superpower?',
  'Your most-used app?',
  'Coffee or tea?',
  'Notebook or notes app?',
  'First thing you do when you start work?',
  'How do you switch off at the end of the day?',
  'Best piece of advice you were ever given?',
  'Worst piece of advice you were ever given?',
  'Your biggest distraction?',
  'One boundary you will not budge on?',
  'Office, home or coffee shop?',
  'Music on or silence while you work?',

  // Getting to know you
  'Your first ever job?',
  'What did you want to be when you were ten?',
  'The career you nearly had?',
  'The moment you decided to go it alone?',
  'A job you would never do again?',
  'Who taught you the most about business?',
  'A book that changed how you work?',
  'A podcast you have on repeat?',
  'Your hidden talent?',
  'Favourite place you have ever worked from?',
  'Something people would be surprised to learn about you?',
  'Your proudest work moment?',
  'Your worst ever job interview?',
  'A skill you are learning right now?',
  'What would you do with a free Friday?',
  'Holiday: beach, city or mountains?',
  'The hobby that keeps you sane?',
  'Your go-to karaoke song?',
  'Dream dinner guest?',
  'Best gig or live event you have been to?',
  'What are you reading right now?',
  'Your comfort TV show?',
  'One thing on your bucket list?',
  'Your best ever boss, in one word?',
  'An industry you would love to work in for a day?',
  'A risk that paid off?',
  'Something you have changed your mind about?',
  'What do you love most about where you live?',
  'Your morning routine in three words?',
  'What were you known for at your first job?',
  'A skill you rely on that nobody taught you?',
  'Best thing about working with these two?',
  'Your perfect weekend?',
  'The first thing you bought with your own money?',
  'A place you would move to tomorrow?',
  'Who would play you in the film of your life?',
  'The best compliment a client has ever given you?',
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

/** A point for every answer, minus a point for every pass. */
export const points = (q: QuickFire) => q.answered - q.passed;

/** Scores including a round that has just finished but not been filed yet. */
export function allScores(q: QuickFire, now: number) {
  return q.player && phaseOf(q, now) === 'done' ? { ...q.scores, [q.player]: points(q) } : q.scores;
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
