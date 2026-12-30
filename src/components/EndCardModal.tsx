import { useState } from 'react';
import { Check, Link2, Play, RotateCcw, X } from 'lucide-react';
import { numberToWord } from '../game/sceneEngine.ts';
import type { TurnLog } from '../game/types.ts';
import { SandwichIcon } from './GoalCard.tsx';

interface EndCardModalProps {
  open: boolean;
  onClose: () => void;
  logs: TurnLog[];
  misunderstandingCount: number;
  funniestTurn: TurnLog | null;
  correctedTurn: TurnLog | null;
  onReplayTurn: (turn: TurnLog) => void;
  onReplayFull: () => void;
  onResetKitchenKeepNotebook: () => void;
  onChallengeFriend: () => void;
}

export function EndCardModal({
  open,
  onClose,
  logs,
  misunderstandingCount,
  funniestTurn,
  correctedTurn,
  onReplayTurn,
  onReplayFull,
  onResetKitchenKeepNotebook,
  onChallengeFriend,
}: EndCardModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const instructionCount = logs.length;
  const headline = `${numberToWord(instructionCount)} ${
    instructionCount === 1 ? 'instruction' : 'instructions'
  }. ${numberToWord(misunderstandingCount)} ${
    misunderstandingCount === 1 ? 'misunderstanding' : 'misunderstandings'
  }. One sandwich.`;

  const handleCopyChallenge = () => {
    const url = `${window.location.origin}${window.location.pathname}?mode=fresh`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Lunch complete summary">
      <button
        type="button"
        onClick={onClose}
        className="fixed inset-0 bg-ink/45 backdrop-blur-[2px] cursor-default"
        aria-label="Close summary"
      />

      <div className="relative z-10 w-full max-w-[560px] bg-cream border border-[#cfc2ab] rounded-2xl shadow-[0_24px_60px_rgba(42,35,28,0.28)] overflow-hidden animate-pop-in">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 p-2 rounded-lg text-cocoa hover:text-ink hover:bg-paper transition-colors cursor-pointer"
          aria-label="Close summary"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Polaroid victory card */}
        <div className="px-6 pt-7 pb-6 text-center space-y-5">
          <div className="mx-auto w-[210px] bg-white p-3 pb-4 rounded-xl border border-[#e0d6c4] shadow-[0_10px_24px_rgba(42,35,28,0.12)] -rotate-1">
            <div className="bg-[#e1ebe2] rounded-lg pt-3 pb-2 px-3 flex flex-col items-center">
              {/* Mini celebratory alien with chef hat */}
              <svg viewBox="0 0 120 74" className="w-28 h-[68px]" aria-hidden="true">
                {/* Chef hat */}
                <path
                  d="M42 26 C34 12 44 4 53 7 C57 -2 69 -2 71 8 C80 4 88 14 78 26 Z"
                  fill="#ffffff"
                  stroke="#b5a68e"
                  strokeWidth="1.6"
                />
                <rect x="44" y="23" width="32" height="8" rx="2.5" fill="#f7f1e3" stroke="#b5a68e" strokeWidth="1.4" />
                {/* Head */}
                <ellipse cx="60" cy="48" rx="26" ry="21" fill="#46b57a" stroke="#245d3f" strokeWidth="2" />
                <circle cx="51" cy="46" r="6" fill="#faf6ee" stroke="#245d3f" strokeWidth="1.5" />
                <circle cx="69" cy="46" r="6" fill="#faf6ee" stroke="#245d3f" strokeWidth="1.5" />
                <circle cx="51" cy="46" r="2.8" fill="#1e2421" />
                <circle cx="69" cy="46" r="2.8" fill="#1e2421" />
                <path d="M52 55 Q60 63 68 55 Z" fill="#1f4d34" />
              </svg>
              <SandwichIcon className="w-28 h-[66px] -mt-2" />
            </div>
            <p className="mt-2 font-display text-xs text-cocoa">
              Eleven minutes later · Chef certified
            </p>
          </div>

          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink text-balance leading-tight">
              {headline}
            </h2>
            <p className="text-sm text-cocoa">
              Official photo saved. Paper chef&apos;s hat awarded.
            </p>
          </div>

          {/* Replay funniest misunderstanding vs corrected attempt */}
          {funniestTurn && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReplayTurn(funniestTurn);
                }}
                className="group p-3.5 rounded-xl bg-[#fbf2ec] border border-[#e6c9ba] hover:border-coral transition-colors text-left space-y-1.5 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-coral-dark">
                    Funniest misunderstanding
                  </span>
                  <Play className="w-3.5 h-3.5 text-coral-dark" />
                </div>
                <p className="text-xs font-medium text-ink line-clamp-2">
                  &ldquo;{funniestTurn.instruction}&rdquo;
                </p>
                <p className="text-[11px] text-cocoa">Watch turn {funniestTurn.turnNumber}</p>
              </button>

              {correctedTurn ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onReplayTurn(correctedTurn);
                  }}
                  className="group p-3.5 rounded-xl bg-[#eff7f1] border border-[#bddcc6] hover:border-mint-dark transition-colors text-left space-y-1.5 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-mint-dark">
                      Corrected attempt
                    </span>
                    <Play className="w-3.5 h-3.5 text-mint-dark" />
                  </div>
                  <p className="text-xs font-medium text-ink line-clamp-2">
                    &ldquo;{correctedTurn.instruction}&rdquo;
                  </p>
                  <p className="text-[11px] text-cocoa">Watch turn {correctedTurn.turnNumber}</p>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onReplayFull();
                  }}
                  className="p-3.5 rounded-xl bg-[#eff7f1] border border-[#bddcc6] hover:border-mint-dark transition-colors text-left space-y-1.5 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-mint-dark">
                      Full kitchen replay
                    </span>
                    <Play className="w-3.5 h-3.5 text-mint-dark" />
                  </div>
                  <p className="text-xs text-cocoa">
                    Replay all {instructionCount} steps with zero API calls.
                  </p>
                </button>
              )}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onResetKitchenKeepNotebook();
              }}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-mint-dark text-white rounded-xl hover:opacity-95 transition-opacity cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Test What It Learned
            </button>

            <button
              type="button"
              onClick={() => {
                handleCopyChallenge();
                onChallengeFriend();
                onClose();
              }}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-paper border border-[#cfc2ab] text-ink rounded-xl hover:bg-white transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-mint-dark" /> : <Link2 className="w-4 h-4" />}
              <span>{copied ? 'Link copied!' : 'Challenge a Friend'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onReplayFull();
            }}
            className="text-xs font-medium text-cocoa hover:text-ink underline underline-offset-4 cursor-pointer"
          >
            Watch full replay ({instructionCount} {instructionCount === 1 ? 'turn' : 'turns'})
          </button>
        </div>
      </div>
    </div>
  );
}
