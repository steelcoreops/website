import { Plus, Printer, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Button, Notice, Title } from '../../components/ui';
import { normaliseBank, useBank, type Bank } from '../../lib/bank';
import { OWNERS, TOPICS } from '../../lib/roundtable';

/** Every prompt and quick-fire question, to read ahead of filming and to edit. */
export function QuestionBank() {
  const { bank, error, save } = useBank();
  const [draft, setDraft] = useState<Bank>(bank);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [othersSaved, setOthersSaved] = useState(false);
  const seen = useRef(JSON.stringify(bank));

  // Take in saves from other people, unless this person is midway through their own edits.
  // Compared by content, so the echo of this person's own save is not mistaken for someone else's.
  useEffect(() => {
    const json = JSON.stringify(bank);
    if (json === seen.current) return;
    seen.current = json;
    if (dirty) setOthersSaved(true);
    else setDraft(bank);
  }, [bank, dirty]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    // Links inside the hub (back to On Air, the header) ask before throwing edits away.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest('a');
      if (!a || e.metaKey || e.ctrlKey || a.target === '_blank') return;
      if (!window.confirm('You have unsaved changes to the question bank. Leave without saving?')) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('beforeunload', warn);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('beforeunload', warn);
      document.removeEventListener('click', onClick, true);
    };
  }, [dirty]);

  const change = (next: Bank) => {
    setDraft(next);
    setDirty(true);
    setJustSaved(false);
  };
  const setPrompts = (t: number, list: string[]) => change({ ...draft, prompts: draft.prompts.map((p, i) => (i === t ? list : p)) });
  const setQuestions = (list: string[]) => change({ ...draft, questions: list });

  const blank = (list: string[]) => !list.some((x) => x.trim());
  const emptyList = draft.prompts.findIndex(blank);
  const emptyNote =
    emptyList >= 0 ? `${TOPICS[emptyList]!.title} needs at least one prompt.` : blank(draft.questions) ? 'Quick-fire needs at least one question.' : '';

  const onSave = async () => {
    if (emptyNote) return;
    setSaving(true);
    seen.current = JSON.stringify(normaliseBank(draft));
    const ok = await save(draft);
    setSaving(false);
    if (ok) {
      setDraft(normaliseBank(draft));
      setDirty(false);
      setOthersSaved(false);
      setJustSaved(true);
    }
  };
  const onDiscard = () => {
    setDraft(bank);
    setDirty(false);
    setOthersSaved(false);
  };

  const promptCount = draft.prompts.reduce((n, p) => n + p.length, 0);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 md:py-14">
      <Link to="/on-air" className="inline-block text-[13px] font-bold text-steel-base hover:text-rust-dark mb-4 print:hidden">
        ← On Air
      </Link>
      <Title text="Question bank" className="text-[clamp(34px,6vw,52px)] mb-4" />
      <p className="text-lg text-steel-base max-w-[60ch]">
        Everything that could come up: {promptCount} prompts across the seven wheel topics, and {draft.questions.length} quick-fire questions. Read
        ahead, or change anything you like.
      </p>
      <p className="mt-3 text-[14px] text-steel-base max-w-[60ch] print:hidden">
        Saved changes show in the game straight away, on every screen, so avoid saving while you are recording. The topics and who leads them
        are fixed, as they make up the wheel.
      </p>

      <div className="flex flex-wrap items-center gap-3 mt-6 print:hidden">
        <Button variant="outline" onClick={() => window.print()}>
          <Printer size={15} /> Print or save as PDF
        </Button>
        {justSaved && <span className="text-[14px] font-bold text-ok">Saved. The game is using these now.</span>}
      </div>

      {error && (
        <div className="mt-6">
          <Notice tone="error">{error}</Notice>
        </div>
      )}

      <h2 className="font-bold tracking-[-0.01em] text-2xl mt-12 mb-1">Roundtable topics</h2>
      <p className="text-[15px] text-steel-base mb-6">Whoever owns the topic leads it when the wheel lands there.</p>
      <div className="space-y-5">
        {TOPICS.map((t, ti) => {
          const o = OWNERS[t.owner];
          return (
            <section key={t.title} className="bg-white border border-line rounded-[18px] p-6 break-inside-avoid">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <span
                  className="px-3.5 py-1 rounded-full font-bold text-[13px] border"
                  style={{ background: o.fill, color: o.text, borderColor: t.owner === 'everyone' ? '#1A2332' : o.fill }}
                >
                  {t.owner === 'everyone' ? 'Everyone' : `${o.name} leads`}
                </span>
                <h3 className="font-bold text-xl tracking-[-0.01em]">{t.title}</h3>
              </div>
              <EditableList items={draft.prompts[ti]!} onChange={(list) => setPrompts(ti, list)} addLabel="Add a prompt" />
            </section>
          );
        })}
      </div>

      <h2 className="font-bold tracking-[-0.01em] text-2xl mt-14 mb-1">Quick-fire questions</h2>
      <p className="text-[15px] text-steel-base mb-6">One-breath answers. They come up in a random order, and nobody gets a repeat until they have all been used.</p>
      <section className="bg-white border border-line rounded-[18px] p-6">
        <EditableList items={draft.questions} onChange={setQuestions} addLabel="Add a question" />
      </section>

      {/* Save bar */}
      {dirty && (
        <div className="sticky bottom-4 mt-8 print:hidden">
          <div className="flex flex-wrap items-center gap-3 bg-steel-dark text-white rounded-full pl-6 pr-2 py-2 shadow-[0_12px_30px_-10px_rgb(26_35_50/0.6)]">
            <span className="text-[14px] font-bold flex-1">
              {emptyNote || (othersSaved ? 'Someone else saved changes while you were editing. Saving yours will replace theirs.' : 'You have unsaved changes.')}
            </span>
            <button type="button" onClick={onDiscard} className="px-4 py-2 text-[14px] font-bold text-white/75 hover:text-white">
              Discard
            </button>
            <Button onClick={onSave} disabled={saving || Boolean(emptyNote)}>
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function EditableList({ items, onChange, addLabel }: { items: string[]; onChange: (list: string[]) => void; addLabel: string }) {
  const set = (i: number, value: string) => onChange(items.map((x, j) => (j === i ? value : x)));
  const remove = (i: number) => onChange(items.filter((_, j) => j !== i));
  return (
    <>
      <ol className="space-y-2">
        {items.map((text, i) => (
          <li key={i} className="flex items-start gap-3 group">
            <span className="w-7 shrink-0 pt-2.5 text-right font-mono text-[12px] font-bold text-rust-base">{i + 1}</span>
            <textarea
              value={text}
              onChange={(e) => set(i, e.target.value)}
              rows={Math.max(1, Math.ceil(text.length / 72))}
              placeholder="Type a prompt"
              className="flex-1 resize-none bg-paper border border-transparent hover:border-line focus:border-steel-base focus:bg-white focus:ring-2 focus:ring-rust-base/15 outline-none rounded-sm px-3 py-2 text-[15.5px] leading-snug text-steel-dark print:hidden"
            />
            <p className="hidden print:block flex-1 py-1 text-[14px] leading-snug">{text}</p>
            <button
              type="button"
              onClick={() => remove(i)}
              disabled={items.length <= 1}
              aria-label="Delete"
              title={items.length <= 1 ? 'Each list needs at least one' : 'Delete'}
              className="mt-1.5 w-8 h-8 shrink-0 inline-flex items-center justify-center rounded-full text-steel-base/60 hover:text-danger hover:bg-danger/5 disabled:opacity-30 disabled:pointer-events-none print:hidden"
            >
              <Trash2 size={15} />
            </button>
          </li>
        ))}
      </ol>
      <button
        type="button"
        onClick={() => onChange([...items, ''])}
        className="mt-3 ml-10 inline-flex items-center gap-1.5 text-[14px] font-bold text-rust-dark hover:text-rust-base print:hidden"
      >
        <Plus size={15} /> {addLabel}
      </button>
    </>
  );
}
