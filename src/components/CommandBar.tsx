import { useRef } from 'react';
import { Mic, MicOff, Play, RotateCcw, Send, Undo2 } from 'lucide-react';
import { useSpeechInput } from '../game/useSpeech.ts';

const SAMPLE_COMMANDS = [
  'Put the bread on the plate',
  'Open the bread packet',
  'Put butter on the bread',
  'Open the butter tub and spread butter',
  'Put the cucumber slice on top',
];

interface CommandBarProps {
  value: string;
  onChange: (v: string) => void;
  onSubmit: (instruction?: string) => void;
  onUndo: () => void;
  onReplay: () => void;
  onResetKeepNotebook: () => void;
  canUndo: boolean;
  canReplay: boolean;
  isBusy: boolean;
  isReplaying: boolean;
  hasLogs: boolean;
}

export function CommandBar({
  value,
  onChange,
  onSubmit,
  onUndo,
  onReplay,
  onResetKeepNotebook,
  canUndo,
  canReplay,
  isBusy,
  isReplaying,
  hasLogs,
}: CommandBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { supported, listening, error, clearError, start, stop } = useSpeechInput(
    (transcript) => {
      onChange(transcript);
      // Focus input so transcript is editable before sending!
      inputRef.current?.focus();
    },
  );

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim() || isBusy || isReplaying) return;
    clearError();
    onSubmit();
  };

  return (
    <div className="w-full max-w-[1040px] mx-auto space-y-2.5">
      {/* Sample command quick chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
        <span className="text-[11px] font-medium text-cocoa shrink-0 pr-1">Try:</span>
        {SAMPLE_COMMANDS.map((cmd) => (
          <button
            key={cmd}
            type="button"
            disabled={isBusy || isReplaying}
            onClick={() => {
              onChange(cmd);
              onSubmit(cmd);
            }}
            className="shrink-0 px-3 py-1.5 text-xs font-medium text-ink bg-cream/90 border border-[#d6c9b3] rounded-full hover:bg-white hover:border-apron transition-colors whitespace-nowrap disabled:opacity-50 cursor-pointer"
          >
            {cmd}
          </button>
        ))}
      </div>

      {/* Main bottom input & controls bar */}
      <div className="bg-cream border border-[#cfc2ab] rounded-2xl p-2 sm:p-2.5 shadow-[0_8px_24px_rgba(42,35,28,0.1)]">
        <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
          {/* Hold-to-speak microphone button */}
          <button
            type="button"
            disabled={isBusy || isReplaying}
            onPointerDown={(e) => {
              e.preventDefault();
              if (!listening) start();
            }}
            onPointerUp={() => {
              if (listening) stop();
            }}
            onPointerLeave={() => {
              if (listening) stop();
            }}
            onClick={() => {
              // Keyboard/click toggle fallback
              if (!supported) {
                start();
              }
            }}
            title={
              supported
                ? 'Hold to speak (edit transcript before sending)'
                : 'Voice not available — use text input'
            }
            aria-label={listening ? 'Listening — release to stop' : 'Hold to speak'}
            className={`shrink-0 h-11 w-11 rounded-xl flex items-center justify-center border transition-all cursor-pointer disabled:opacity-45 ${
              listening
                ? 'bg-coral text-white border-coral-dark scale-95 shadow-inner'
                : supported
                  ? 'bg-paper text-ink border-[#d2c5ae] hover:bg-white'
                  : 'bg-paper/60 text-cocoa/60 border-[#dfd5c3]'
            }`}
          >
            {supported ? <Mic className="w-5 h-5" /> : <MicOff className="w-4 h-4" />}
          </button>

          {/* Text input */}
          <input
            ref={inputRef}
            type="text"
            value={value}
            disabled={isBusy || isReplaying}
            onChange={(e) => {
              clearError();
              onChange(e.target.value);
            }}
            placeholder={
              listening
                ? 'Listening… speak your instruction'
                : isReplaying
                  ? 'Replaying actions…'
                  : 'Tell the alien what to do…'
            }
            className="flex-1 min-w-0 h-11 bg-transparent px-2 text-sm sm:text-[15px] text-ink placeholder:text-cocoa/65 focus:outline-none disabled:opacity-60"
          />

          {/* Send button */}
          <button
            type="submit"
            disabled={!value.trim() || isBusy || isReplaying}
            className="shrink-0 h-11 px-4 sm:px-5 rounded-xl bg-coral text-white text-sm font-semibold flex items-center gap-1.5 hover:bg-coral-dark transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>

        {/* Quiet voice error / transcript hint */}
        {error && (
          <p className="px-2 pt-2 text-xs text-coral-dark">{error}</p>
        )}
        {listening && !error && (
          <p className="px-2 pt-2 text-xs text-cocoa">
            Listening — release to review and edit your words before sending.
          </p>
        )}

        {/* Secondary utility strip: Undo, Replay, Reset Kitchen */}
        <div className="mt-2 pt-2 border-t border-[#e7dece] flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo || isBusy || isReplaying}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink bg-paper/70 hover:bg-paper rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Undo
            </button>
            <button
              type="button"
              onClick={onReplay}
              disabled={!canReplay || isBusy || isReplaying}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink bg-paper/70 hover:bg-paper rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              Replay
            </button>
            <button
              type="button"
              onClick={onResetKeepNotebook}
              disabled={isBusy || isReplaying}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink bg-paper/70 hover:bg-paper rounded-lg disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Kitchen (Keep Notebook)
            </button>
          </div>

          {hasLogs && (
            <span className="text-[11px] text-cocoa hidden sm:inline">
              Click any prop to inspect it
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
