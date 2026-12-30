import { useState } from 'react';
import { Check, Pencil, RotateCcw, Trash2, X } from 'lucide-react';
import type { GameMode, Lesson, LessonTopic } from '../game/types.ts';

function TopicSketch({ topic }: { topic: LessonTopic }) {
  if (topic === 'bread') {
    return (
      <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
        <rect x="7" y="10" width="26" height="24" rx="5" fill="#e8f3f7" stroke="#6f8794" strokeWidth="1.8" />
        <path d="M12 16 C12 12 28 12 28 16 L27 30 L13 30 Z" fill="#f7ebd0" stroke="#9e6b3b" strokeWidth="1.5" />
        <rect x="13" y="5" width="14" height="6" rx="2" fill="#e8f3f7" stroke="#6f8794" strokeWidth="1.6" />
        <line x1="12" y1="10" x2="28" y2="10" stroke="#dc5b44" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (topic === 'butter') {
    return (
      <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
        <path d="M8 17 L32 17 L29 31 L11 31 Z" fill="#faf6ee" stroke="#5c4c3d" strokeWidth="1.8" />
        <rect x="10" y="21" width="20" height="6" fill="#f5c63c" />
        <ellipse cx="20" cy="17" rx="12" ry="4" fill="#f6ce4d" stroke="#c99512" strokeWidth="1.4" />
        <ellipse cx="20" cy="10" rx="12" ry="3.5" fill="#4978a6" stroke="#2c4d6e" strokeWidth="1.5" />
      </svg>
    );
  }
  if (topic === 'cucumber') {
    return (
      <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
        <ellipse cx="20" cy="21" rx="14" ry="9" fill="#4f9640" stroke="#234c1a" strokeWidth="1.8" />
        <ellipse cx="20" cy="20" rx="10.5" ry="6.2" fill="#d9f0c7" />
        <ellipse cx="20" cy="20" rx="5.5" ry="3" fill="#b3dc96" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
      <g transform="rotate(-35 20 20)">
        <path d="M4 18 C4 14 14 13 21 15 L21 22 C14 23 4 22 4 18 Z" fill="#d9e1e6" stroke="#5a6b75" strokeWidth="1.6" />
        <rect x="20" y="15" width="16" height="7" rx="3.5" fill="#b67641" stroke="#57351b" strokeWidth="1.6" />
      </g>
    </svg>
  );
}

interface NotebookDrawerProps {
  open: boolean;
  onClose: () => void;
  mode: GameMode;
  onChangeMode: (mode: GameMode) => void;
  lessons: Lesson[];
  pendingProposal: Lesson | null;
  onKeepProposal: (ruleOverride?: string) => void;
  onForgetProposal: () => void;
  onEditLesson: (id: string, newRule: string) => void;
  onForgetLesson: (id: string) => void;
  onResetKitchenKeepNotebook: () => void;
}

export function NotebookDrawer({
  open,
  onClose,
  mode,
  onChangeMode,
  lessons,
  pendingProposal,
  onKeepProposal,
  onForgetProposal,
  onEditLesson,
  onForgetLesson,
  onResetKitchenKeepNotebook,
}: NotebookDrawerProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftRule, setDraftRule] = useState('');
  const [editingProposal, setEditingProposal] = useState(false);
  const [proposalDraft, setProposalDraft] = useState('');

  if (!open) return null;

  const startEdit = (lesson: Lesson) => {
    setEditingId(lesson.id);
    setDraftRule(lesson.rule);
  };

  const commitEdit = (id: string) => {
    if (draftRule.trim()) {
      onEditLesson(id, draftRule.trim());
    }
    setEditingId(null);
  };

  const startProposalEdit = () => {
    if (!pendingProposal) return;
    setProposalDraft(pendingProposal.rule);
    setEditingProposal(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Things Humans Do notebook">
      {/* Subtle scrim */}
      <button
        type="button"
        onClick={onClose}
        className="fixed inset-0 bg-ink/30 backdrop-blur-[1px] cursor-default"
        aria-label="Close notebook"
      />

      {/* Spiral notebook panel */}
      <aside className="relative z-10 w-full max-w-[420px] h-full notebook-paper border-l-2 border-[#cfc2ab] shadow-[-16px_0_40px_rgba(42,35,28,0.18)] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-6 pt-6 pb-4 border-b border-[#d9ceb8] bg-cream/90">
          <div>
            <p className="text-[11px] font-medium text-cocoa">Alien Field Notes</p>
            <h2 className="font-display text-2xl font-semibold text-ink tracking-tight">
              Things Humans Do
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-cocoa hover:text-ink hover:bg-paper transition-colors cursor-pointer"
            aria-label="Close notebook"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode selector & test-learning reset */}
        <div className="px-6 py-4 border-b border-[#d9ceb8] bg-[#f6efe1]/80 space-y-3">
          <div className="flex items-center gap-1 p-1 bg-[#e9dfcd] rounded-lg">
            <button
              type="button"
              onClick={() => onChangeMode('my_alien')}
              className={`flex-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'my_alien'
                  ? 'bg-cream text-ink shadow-sm'
                  : 'text-cocoa hover:text-ink'
              }`}
            >
              My Alien
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('fresh_arrival')}
              className={`flex-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'fresh_arrival'
                  ? 'bg-cream text-ink shadow-sm'
                  : 'text-cocoa hover:text-ink'
              }`}
            >
              Fresh Arrival
            </button>
          </div>
          <p className="text-xs text-cocoa leading-relaxed">
            {mode === 'my_alien'
              ? 'My Alien keeps every confirmed lesson saved on this device.'
              : 'Fresh Arrival starts with a blank notebook so anyone can try the original challenge.'}
          </p>
          <button
            type="button"
            onClick={() => {
              onResetKitchenKeepNotebook();
              onClose();
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-ink bg-cream border border-[#cbbda4] rounded-lg hover:bg-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Kitchen (Keep Notebook)</span>
          </button>
        </div>

        {/* Content body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Pending Proposal */}
          {pendingProposal && (
            <div className="bg-[#fff8df] border border-[#dfc15b] rounded-xl p-4 shadow-sm animate-pop-in space-y-3">
              <div className="flex items-start gap-3">
                <TopicSketch topic={pendingProposal.topic} />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold text-[#876407]">
                    New lesson proposed
                  </p>
                  <h3 className="text-sm font-semibold text-ink">{pendingProposal.title}</h3>
                </div>
              </div>

              {editingProposal ? (
                <div className="space-y-2">
                  <textarea
                    value={proposalDraft}
                    onChange={(e) => setProposalDraft(e.target.value)}
                    rows={3}
                    className="w-full rounded-lg border border-[#d6be6b] bg-white px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-butter"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onKeepProposal(proposalDraft.trim() || pendingProposal.rule);
                        setEditingProposal(false);
                      }}
                      className="px-3 py-1.5 text-xs font-semibold bg-mint-dark text-white rounded-md hover:opacity-95 cursor-pointer"
                    >
                      Save & Keep
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingProposal(false)}
                      className="px-3 py-1.5 text-xs font-medium text-cocoa hover:text-ink cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-sm text-ink leading-relaxed">{pendingProposal.rule}</p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onKeepProposal()}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-mint-dark text-white rounded-md hover:opacity-95 transition-opacity cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Keep
                    </button>
                    <button
                      type="button"
                      onClick={startProposalEdit}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-cream border border-[#d3c295] text-ink rounded-md hover:bg-white cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={onForgetProposal}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-cocoa hover:text-coral ml-auto cursor-pointer"
                    >
                      Forget
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Confirmed lessons list */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-cocoa">
              <span className="font-semibold text-ink">Saved lessons</span>
              <span className="font-mono tabular-nums">{lessons.length}</span>
            </div>

            {lessons.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#cfc2ab] bg-cream/60 p-5 text-center space-y-1.5">
                <p className="font-display text-base text-ink">Blank page so far</p>
                <p className="text-xs text-cocoa leading-relaxed">
                  Give an everyday command, watch a literal mistake happen, then correct it. The alien will draft a rule here for you to keep.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {lessons.map((lesson) => (
                  <div
                    key={lesson.id}
                    className="rounded-xl bg-cream border border-[#d9ceb8] p-4 shadow-[0_2px_8px_rgba(42,35,28,0.05)] space-y-2.5"
                  >
                    <div className="flex items-start gap-3">
                      <TopicSketch topic={lesson.topic} />
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-semibold text-ink">{lesson.title}</h3>
                        {editingId === lesson.id ? (
                          <div className="mt-2 space-y-2">
                            <textarea
                              value={draftRule}
                              onChange={(e) => setDraftRule(e.target.value)}
                              rows={3}
                              className="w-full rounded-lg border border-[#c9bba2] bg-white px-2.5 py-2 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-apron"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => commitEdit(lesson.id)}
                                className="px-3 py-1 text-xs font-semibold bg-ink text-cream rounded-md cursor-pointer"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="px-2 py-1 text-xs text-cocoa hover:text-ink cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="mt-1 text-xs text-ink/90 leading-relaxed">{lesson.rule}</p>
                        )}
                      </div>
                    </div>

                    {editingId !== lesson.id && (
                      <div className="flex items-center justify-end gap-3 pt-1 border-t border-[#ece3d2]">
                        <button
                          type="button"
                          onClick={() => startEdit(lesson)}
                          className="flex items-center gap-1 text-xs font-medium text-cocoa hover:text-ink cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onForgetLesson(lesson.id)}
                          className="flex items-center gap-1 text-xs font-medium text-cocoa hover:text-coral cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          Forget
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
