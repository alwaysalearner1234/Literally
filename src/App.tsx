import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Sparkles, Volume2, VolumeX, Trophy } from 'lucide-react';
import { KitchenScene } from './components/KitchenScene.tsx';
import { CommandBar } from './components/CommandBar.tsx';
import { NotebookDrawer } from './components/NotebookDrawer.tsx';
import { EndCardModal } from './components/EndCardModal.tsx';
import {
  applyAction,
  buildLessonProposal,
  cloneState,
  createInitialState,
  detectMisunderstandingFromResults,
  getSlicesOnPlate,
  isAnyForeignPropOnPlate,
  isSliceId,
  PLATE_SLOTS,
  propLabel,
  topicForMisunderstanding,
} from './game/sceneEngine.ts';
import { runFallbackInterpreter } from './game/fallbackParser.ts';
import { playSound } from './game/sound.ts';
import type {
  ActionStepResult,
  AlienEmotion,
  GameMode,
  InterpreterResponse,
  Lesson,
  LessonTopic,
  PropId,
  SceneState,
  TurnLog,
} from './game/types.ts';

const STORAGE_MODE_KEY = 'literally_mode';
const STORAGE_LESSONS_KEY = 'literally_my_alien_lessons';
const STORAGE_MUTED_KEY = 'literally_muted';

const OPENING_LINE =
  'I have been on Earth for eleven minutes. I would like to make lunch.';

function loadSavedMode(): GameMode {
  if (typeof window === 'undefined') return 'my_alien';
  const params = new URLSearchParams(window.location.search);
  if (params.get('mode') === 'fresh') return 'fresh_arrival';
  const saved = window.localStorage.getItem(STORAGE_MODE_KEY);
  return saved === 'fresh_arrival' ? 'fresh_arrival' : 'my_alien';
}

function loadSavedLessons(): Lesson[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_LESSONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSavedMuted(): boolean {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem(STORAGE_MUTED_KEY) === 'true';
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function targetFromAction(action: ActionStepResult['action']): PropId | 'plate' | 'cutting_board' | 'player' {
  switch (action.type) {
    case 'OPEN':
    case 'CLOSE':
      return action.target;
    case 'TAKE':
      return 'bread_packet';
    case 'PICK_UP':
    case 'PUT_DOWN':
      return action.item;
    case 'PLACE':
      if (action.on.startsWith('plate')) return 'plate';
      if (action.on === 'cutting_board') return 'cutting_board';
      return action.item;
    case 'SCOOP_BUTTER':
      return 'butter_tub';
    case 'SPREAD_BUTTER':
      return action.on.startsWith('plate') ? 'plate' : 'bread_packet';
    case 'ASK_CLARIFICATION':
      return 'player';
  }
}

export default function App() {
  const [mode, setMode] = useState<GameMode>(loadSavedMode);
  const [myAlienLessons, setMyAlienLessons] = useState<Lesson[]>(loadSavedLessons);
  const [freshLessons, setFreshLessons] = useState<Lesson[]>([]);
  const [pendingProposal, setPendingProposal] = useState<Lesson | null>(null);
  const [pendingTopics, setPendingTopics] = useState<Set<LessonTopic>>(() => new Set());

  const [scene, setScene] = useState<SceneState>(() => createInitialState('normal'));
  const [history, setHistory] = useState<SceneState[]>([]);
  const [logs, setLogs] = useState<TurnLog[]>([]);
  const [recentActionLabels, setRecentActionLabels] = useState<string[]>([]);

  const [inputValue, setInputValue] = useState('');
  const [alienLine, setAlienLine] = useState(OPENING_LINE);
  const [emotion, setEmotion] = useState<AlienEmotion>('curious');
  const [lookTarget, setLookTarget] = useState<PropId | 'plate' | 'cutting_board' | 'player'>('plate');
  const [highlightTargets, setHighlightTargets] = useState<(PropId | 'plate' | 'cutting_board')[]>([]);
  const [obstacleTarget, setObstacleTarget] = useState<PropId | 'plate' | 'cutting_board' | null>(null);
  const [obstacleReason, setObstacleReason] = useState<string | null>(null);
  const [tapLid, setTapLid] = useState(false);
  const [flashActive, setFlashActive] = useState(false);

  const [isBusy, setIsBusy] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);
  const [notebookOpen, setNotebookOpen] = useState(false);
  const [endCardOpen, setEndCardOpen] = useState(false);
  const [muted, setMuted] = useState<boolean>(loadSavedMuted);
  const [serverMode, setServerMode] = useState<'gemini' | 'demo' | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [lastFailedInstruction, setLastFailedInstruction] = useState<string | null>(null);
  const [preferDemoOverride, setPreferDemoOverride] = useState(false);

  const replayCancelRef = useRef(false);

  const activeLessons = mode === 'my_alien' ? myAlienLessons : freshLessons;

  // Persist mode, My Alien lessons, and mute preference
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_MODE_KEY, mode);
    } catch {
      // ignore storage quota errors
    }
  }, [mode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_LESSONS_KEY, JSON.stringify(myAlienLessons));
    } catch {
      // ignore storage quota errors
    }
  }, [myAlienLessons]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_MUTED_KEY, String(muted));
    } catch {
      // ignore storage quota errors
    }
  }, [muted]);

  // Opening eye-glance choreography: look at empty plate, then look at player
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setLookTarget('player');
    }, 1150);
    return () => window.clearTimeout(timer);
  }, []);

  // Check server health to display live vs built-in mode quietly
  useEffect(() => {
    fetch('/api/health')
      .then(async (r) => {
        const ct = r.headers.get('content-type') || '';
        if (!r.ok || !ct.includes('application/json')) {
          setServerMode('demo');
          return;
        }
        const data = (await r.json()) as { mode?: 'gemini' | 'demo' };
        if (data.mode === 'gemini' || data.mode === 'demo') {
          setServerMode(data.mode);
        }
      })
      .catch(() => {
        setServerMode('demo');
      });
  }, []);

  const updateActiveLessons = useCallback(
    (updater: (prev: Lesson[]) => Lesson[]) => {
      if (mode === 'my_alien') {
        setMyAlienLessons(updater);
      } else {
        setFreshLessons(updater);
      }
    },
    [mode],
  );

  const handleModeChange = (nextMode: GameMode) => {
    if (nextMode === mode) return;
    replayCancelRef.current = true;
    setMode(nextMode);
    setPendingProposal(null);
    setPendingTopics(new Set());
    setApiError(null);
    setObstacleTarget(null);
    setObstacleReason(null);
    setHighlightTargets([]);
    setTapLid(false);
    setScene(createInitialState('normal'));
    setHistory([]);
    setLogs([]);
    setRecentActionLabels([]);
    setEndCardOpen(false);
    setEmotion('curious');
    setLookTarget('plate');
    setAlienLine(
      nextMode === 'fresh_arrival'
        ? 'Fresh arrival mode! Notebook is blank — teach me lunch from scratch.'
        : 'Welcome back! I still have my Things Humans Do notebook ready.',
    );
    window.setTimeout(() => setLookTarget('player'), 900);
  };

  const resetKitchenKeepNotebook = useCallback(() => {
    replayCancelRef.current = true;
    setIsReplaying(false);
    setApiError(null);
    setObstacleTarget(null);
    setObstacleReason(null);
    setHighlightTargets([]);
    setTapLid(false);
    setEndCardOpen(false);
    const nextLayout = scene.layout === 'normal' ? 'scrambled' : 'normal';
    setScene(createInitialState(nextLayout));
    setHistory([]);
    setRecentActionLabels([]);
    setEmotion('curious');
    setLookTarget('bread_packet');
    setAlienLine(
      nextLayout === 'scrambled'
        ? 'Everything moved to the other side of the counter! Try "Put the bread on the plate" to test what I learned.'
        : 'Kitchen reset and ready! My notebook is still intact.',
    );
    playSound('pop', muted);
    window.setTimeout(() => setLookTarget('player'), 1100);
  }, [scene.layout, muted]);

  const handleChallengeFriend = useCallback(() => {
    replayCancelRef.current = true;
    setIsReplaying(false);
    setMode('fresh_arrival');
    setFreshLessons([]);
    setPendingProposal(null);
    setPendingTopics(new Set());
    setScene(createInitialState('normal'));
    setHistory([]);
    setLogs([]);
    setRecentActionLabels([]);
    setObstacleTarget(null);
    setObstacleReason(null);
    setHighlightTargets([]);
    setTapLid(false);
    setApiError(null);
    setEmotion('curious');
    setLookTarget('plate');
    setAlienLine(OPENING_LINE);
    window.setTimeout(() => setLookTarget('player'), 1100);
  }, []);

  const handleUndo = useCallback(() => {
    if (history.length === 0 || isBusy || isReplaying) return;
    const prev = history[history.length - 1];
    setScene(cloneState(prev));
    setHistory((h) => h.slice(0, -1));
    setObstacleTarget(null);
    setObstacleReason(null);
    setHighlightTargets([]);
    setTapLid(false);
    setApiError(null);
    setEmotion('idle');
    setLookTarget('player');
    setAlienLine('Undone! Time rewound nicely.');
    playSound('pickup', muted);
  }, [history, isBusy, isReplaying, muted]);

  const handlePropClick = (prop: PropId | 'plate' | 'cutting_board') => {
    if (isBusy || isReplaying) return;
    setLookTarget(prop);
    playSound('blip', muted);
    if (prop === 'bread_packet') {
      const c = scene.bread_packet.containedSlices.length;
      setAlienLine(
        scene.bread_packet.isOpen
          ? `The bread packet is open. ${c} soft ${c === 1 ? 'slice' : 'slices'} left inside.`
          : `That is the bread packet. It is sealed shut with ${c} slices inside.`,
      );
    } else if (prop === 'butter_tub') {
      setAlienLine(
        scene.butter_tub.isOpen
          ? 'The butter tub is open! Yellow smooth fuel inside.'
          : 'That is the butter tub. The blue lid is snapped closed.',
      );
    } else if (prop === 'spreader') {
      setAlienLine(
        scene.spreader.butterOnBlade
          ? 'The spreader has butter ready on the blade!'
          : 'A blunt metal spreader. Clean and ready.',
      );
    } else if (prop === 'cucumber_slice') {
      setAlienLine('One crunchy green Earth wheel: a cucumber slice.');
    } else if (prop === 'plate') {
      setAlienLine('The lunch plate. Empty space waiting for a sandwich.');
    } else if (prop === 'cutting_board') {
      setAlienLine('The wooden cutting board.');
    } else {
      const sl = scene.slices[prop];
      setAlienLine(`${propLabel(prop)}${sl.hasButter ? ' with butter spread on it!' : ', soft and unbuttered.'}`);
    }
  };

  const maybeProposeLesson = (
    stateBefore: SceneState,
    stateAfter: SceneState,
    misunderstanding: ReturnType<typeof detectMisunderstandingFromResults>,
    currentPendingTopics: Set<LessonTopic>,
  ): LessonTopic | undefined => {
    const nextPending = new Set(currentPendingTopics);

    // Record newly observed misunderstanding topic
    if (misunderstanding) {
      const t = topicForMisunderstanding(misunderstanding);
      if (t && !activeLessons.some((l) => l.topic === t)) {
        nextPending.add(t);
      }
    }

    // Check if any pending topic was just corrected successfully!
    let corrected: LessonTopic | undefined;

    if (nextPending.has('bread')) {
      const packetRemoved =
        PLATE_SLOTS.some((s) => stateBefore.stacks[s].includes('bread_packet')) &&
        !PLATE_SLOTS.some((s) => stateAfter.stacks[s].includes('bread_packet'));
      const sliceAdded = getSlicesOnPlate(stateAfter).length > getSlicesOnPlate(stateBefore).length;
      if (sliceAdded || (packetRemoved && getSlicesOnPlate(stateAfter).length > 0)) {
        corrected = 'bread';
      }
    }

    if (!corrected && nextPending.has('butter')) {
      const butterAdded = (['slice_1', 'slice_2', 'slice_3', 'slice_4'] as const).some(
        (id) => !stateBefore.slices[id].hasButter && stateAfter.slices[id].hasButter,
      );
      if (butterAdded) {
        corrected = 'butter';
      }
    }

    if (!corrected && nextPending.has('cucumber')) {
      const cOnSlice = PLATE_SLOTS.some((slot) => {
        const st = stateAfter.stacks[slot];
        const ci = st.indexOf('cucumber_slice');
        const si = st.findIndex((p) => isSliceId(p));
        return ci !== -1 && si !== -1 && ci > si;
      });
      if (cOnSlice) corrected = 'cucumber';
    }

    if (!corrected && nextPending.has('utensil')) {
      const spreaderWasOnPlate = PLATE_SLOTS.some((s) => stateBefore.stacks[s].includes('spreader'));
      const spreaderNowOff = !PLATE_SLOTS.some((s) => stateAfter.stacks[s].includes('spreader'));
      if (spreaderWasOnPlate && spreaderNowOff && !isAnyForeignPropOnPlate(stateAfter)) {
        corrected = 'utensil';
      }
    }

    if (corrected && !activeLessons.some((l) => l.topic === corrected)) {
      nextPending.delete(corrected);
      setPendingProposal(buildLessonProposal(corrected, activeLessons));
      playSound('lesson', muted);
    }

    setPendingTopics(nextPending);
    return corrected;
  };

  const executeInstruction = async (overrideText?: string, forceDemo = false) => {
    const raw = (overrideText ?? inputValue).trim();
    if (!raw || isBusy || isReplaying) return;

    setApiError(null);
    setLastFailedInstruction(null);
    setObstacleTarget(null);
    setObstacleReason(null);
    setHighlightTargets([]);
    setTapLid(false);
    setIsBusy(true);
    playSound('blip', muted);

    const snapshotBefore = cloneState(scene);

    let responseData: InterpreterResponse;
    if (forceDemo || preferDemoOverride) {
      responseData = runFallbackInterpreter(raw, snapshotBefore, activeLessons);
    } else {
      try {
        const res = await fetch('/api/interpret', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            instruction: raw,
            sceneState: snapshotBefore,
            recentActions: recentActionLabels.slice(-8),
            lessons: activeLessons,
          }),
        });
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('application/json')) {
          // Static host without /api/interpret endpoint — seamlessly use built-in parser
          setServerMode('demo');
          responseData = runFallbackInterpreter(raw, snapshotBefore, activeLessons);
        } else {
          const json = (await res.json()) as InterpreterResponse & { error?: string };
          if (!res.ok) {
            setApiError(json.error || 'Could not interpret that instruction.');
            setLastFailedInstruction(raw);
            setIsBusy(false);
            return;
          }
          responseData = json;
        }
      } catch {
        setApiError('Connection issue reaching the interpreter. Try again or use built-in mode.');
        setLastFailedInstruction(raw);
        setIsBusy(false);
        return;
      }
    }

    setInputValue('');
    setHistory((h) => [...h.slice(-24), snapshotBefore]);
    setAlienLine(responseData.alienLine);
    setEmotion(responseData.emotion);
    if (responseData.highlightTargets?.length) {
      setHighlightTargets(responseData.highlightTargets);
    }
    if (responseData.tapLid) {
      setTapLid(true);
    }

    // Run deterministic engine step-by-step
    let runningState = cloneState(snapshotBefore);
    const stepResults: ActionStepResult[] = [];
    let hadObstacle = false;
    let obstacleMsg: string | undefined;

    for (let i = 0; i < responseData.actions.length; i++) {
      const action = responseData.actions[i];
      setLookTarget(targetFromAction(action));

      const step = applyAction(runningState, action);
      stepResults.push(step);

      if (step.sound) {
        playSound(step.sound, muted);
      }

      if (!step.ok) {
        hadObstacle = true;
        obstacleMsg = step.message;
        setObstacleTarget(step.obstaclePropId ?? null);
        setObstacleReason(step.message);
        setAlienLine(step.message);
        setEmotion(step.emotion);
        if (step.tapLid) setTapLid(true);
        break; // Stop cleanly at the impossible step!
      }

      runningState = step.nextState;
      setScene(cloneState(runningState));

      if (action.type === 'ASK_CLARIFICATION') {
        setAlienLine(action.question);
        setEmotion(responseData.emotion);
      }

      if (i < responseData.actions.length - 1) {
        await delay(500);
      }
    }

    // Restore final playful expression when completed cleanly without obstacle
    if (!hadObstacle) {
      if (runningState.won) {
        setEmotion('celebrating');
        setLookTarget('player');
        setAlienLine('I did it! Two bread slices, butter, cucumber, zero plastic!');
        setFlashActive(true);
        window.setTimeout(() => setFlashActive(false), 700);
        window.setTimeout(() => setEndCardOpen(true), 1050);
      } else {
        setEmotion(responseData.emotion);
        if (responseData.emotion === 'proud' || responseData.emotion === 'curious') {
          window.setTimeout(() => setLookTarget('player'), 600);
        }
      }
    }

    const misunderstanding = detectMisunderstandingFromResults(
      snapshotBefore,
      runningState,
      stepResults,
      responseData.misunderstandingKind,
    );

    const correctedTopic = maybeProposeLesson(
      snapshotBefore,
      runningState,
      misunderstanding,
      pendingTopics,
    );

    const newLog: TurnLog = {
      id: `turn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      turnNumber: logs.length + 1,
      instruction: raw,
      source: responseData.source,
      actions: responseData.actions,
      stepResults,
      snapshotBefore,
      snapshotAfter: cloneState(runningState),
      alienLine: hadObstacle && obstacleMsg ? obstacleMsg : responseData.alienLine,
      emotion: hadObstacle ? 'confused' : runningState.won ? 'celebrating' : responseData.emotion,
      misunderstandingKind: misunderstanding,
      correctedTopic,
      hadObstacle,
      obstacleMessage: obstacleMsg,
      timestamp: Date.now(),
    };

    setLogs((prev) => [...prev, newLog]);
    setRecentActionLabels((prev) => [
      ...prev,
      ...stepResults.map((r) => (r.ok ? r.label : `FAILED:${r.label}`)),
    ]);
    setIsBusy(false);
  };

  // Deterministic zero-API-call replay engine
  const playReplayTurns = async (turnsToPlay: TurnLog[], restoreAfter: boolean) => {
    if (turnsToPlay.length === 0 || isBusy) return;
    replayCancelRef.current = false;
    setIsReplaying(true);
    setObstacleTarget(null);
    setObstacleReason(null);
    setHighlightTargets([]);
    setTapLid(false);

    const savedLiveScene = cloneState(scene);
    const savedLiveLine = alienLine;
    const savedLiveEmotion = emotion;

    for (let t = 0; t < turnsToPlay.length; t++) {
      if (replayCancelRef.current) break;
      const turn = turnsToPlay[t];
      let st = cloneState(turn.snapshotBefore);
      setScene(cloneState(st));
      setAlienLine(`“${turn.instruction}”`);
      setEmotion('working');
      await delay(550);

      for (const step of turn.stepResults) {
        if (replayCancelRef.current) break;
        setLookTarget(targetFromAction(step.action));
        if (step.sound) playSound(step.sound, muted);
        if (!step.ok) {
          setObstacleTarget(step.obstaclePropId ?? null);
          setObstacleReason(step.message);
          setAlienLine(step.message);
          setEmotion(step.emotion);
          if (step.tapLid) setTapLid(true);
          await delay(950);
          break;
        }
        st = step.nextState;
        setScene(cloneState(st));
        await delay(460);
      }

      if (!replayCancelRef.current) {
        setObstacleTarget(null);
        setObstacleReason(null);
        setTapLid(false);
        setAlienLine(turn.alienLine);
        setEmotion(turn.emotion);
        setLookTarget('player');
        await delay(850);
      }
    }

    if (restoreAfter && !replayCancelRef.current) {
      setScene(savedLiveScene);
      setAlienLine(savedLiveLine);
      setEmotion(savedLiveEmotion);
    }

    setObstacleTarget(null);
    setObstacleReason(null);
    setHighlightTargets([]);
    setTapLid(false);
    setIsReplaying(false);
  };

  // Pick funniest misunderstanding & its corrected attempt for End Card
  const { misunderstandingCount, funniestTurn, correctedTurn } = useMemo(() => {
    const comedyRank: Record<string, number> = {
      bread_packet_on_plate: 5,
      butter_tub_on_bread: 5,
      butter_tub_on_plate: 4,
      spreader_on_plate: 4,
      cucumber_under_bread: 3,
      sealed_butter_question: 2,
      sealed_bread_blocked: 2,
    };

    const actualMistakes = logs.filter(
      (l) => l.misunderstandingKind && l.misunderstandingKind in comedyRank,
    );

    actualMistakes.sort(
      (a, b) =>
        (comedyRank[b.misunderstandingKind ?? ''] ?? 0) -
        (comedyRank[a.misunderstandingKind ?? ''] ?? 0),
    );

    const best = actualMistakes[0] ?? null;
    const topic = best?.misunderstandingKind ? topicForMisunderstanding(best.misunderstandingKind) : null;
    const fixed =
      topic
        ? logs.find(
            (l) =>
              best &&
              l.turnNumber > best.turnNumber &&
              (l.correctedTopic === topic || l.snapshotAfter.won),
          ) ?? null
        : null;

    return {
      misunderstandingCount: actualMistakes.length,
      funniestTurn: best,
      correctedTurn: fixed,
    };
  }, [logs]);

  const handleKeepProposal = (ruleOverride?: string) => {
    if (!pendingProposal) return;
    const finalized: Lesson = {
      ...pendingProposal,
      rule: ruleOverride?.trim() || pendingProposal.rule,
      confirmedAt: new Date().toISOString(),
    };
    updateActiveLessons((prev) => {
      if (prev.some((l) => l.topic === finalized.topic)) return prev;
      return [...prev, finalized];
    });
    setPendingProposal(null);
    setAlienLine(`Saved "${finalized.title}" in Things Humans Do!`);
    playSound('lesson', muted);
  };

  const handleEditLesson = (id: string, newRule: string) => {
    updateActiveLessons((prev) =>
      prev.map((l) => (l.id === id ? { ...l, rule: newRule } : l)),
    );
  };

  const handleForgetLesson = (id: string) => {
    updateActiveLessons((prev) => prev.filter((l) => l.id !== id));
  };

  const effectiveMode = preferDemoOverride ? 'demo' : serverMode;

  return (
    <div className="min-h-screen flex flex-col bg-[#ebe4d6] text-ink">
      {/* Clean single-row top bar */}
      <header className="w-full max-w-[1088px] mx-auto px-4 sm:px-6 pt-4 pb-3 flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-3 min-w-0">
          <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-ink whitespace-nowrap shrink-0">
            Literally
          </h1>
          <span className="hidden md:inline text-xs text-cocoa whitespace-nowrap">
            {mode === 'my_alien' ? 'My Alien' : 'Fresh Arrival'} ·{' '}
            <span className="font-mono tabular-nums">{activeLessons.length}</span>{' '}
            {activeLessons.length === 1 ? 'lesson' : 'lessons'}
            {effectiveMode === 'demo' && ' · Demo parser'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {scene.won && (
            <button
              type="button"
              onClick={() => setEndCardOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#755606] bg-[#fff4c9] border border-[#dfc15b] rounded-xl hover:bg-[#ffefc0] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Summary</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
            className="h-9 w-9 rounded-xl bg-cream border border-[#cfc2ab] flex items-center justify-center text-cocoa hover:text-ink hover:bg-white transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setNotebookOpen(true)}
            className="relative flex items-center gap-2 h-9 px-3.5 rounded-xl bg-cream border border-[#cfc2ab] text-xs font-semibold text-ink hover:bg-white transition-colors whitespace-nowrap cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-apron" />
            <span>Things Humans Do</span>
            {pendingProposal && (
              <span className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-butter border border-ink/20 flex items-center justify-center">
                <Sparkles className="w-2.5 h-2.5 text-ink" />
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Main playable stage */}
      <main className="flex-1 flex flex-col justify-center px-4 sm:px-6 pb-5 gap-3.5">
        <KitchenScene
          scene={scene}
          alienLine={alienLine}
          emotion={emotion}
          lookTarget={lookTarget}
          highlightTargets={highlightTargets}
          obstacleTarget={obstacleTarget}
          obstacleReason={obstacleReason}
          tapLid={tapLid}
          flashActive={flashActive}
          isBusy={isBusy}
          isReplayMode={isReplaying}
          onPropClick={handlePropClick}
        />

        {/* Subtle inline lesson proposal prompt (non-blocking!) */}
        {pendingProposal && !notebookOpen && (
          <div className="w-full max-w-[1040px] mx-auto bg-[#fff7dc] border border-[#dfc15b] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 animate-pop-in">
            <div className="text-xs sm:text-sm text-ink">
              <span className="font-semibold">{pendingProposal.title}:</span>{' '}
              <span className="text-ink/85">{pendingProposal.rule}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleKeepProposal()}
                className="px-3 py-1 text-xs font-semibold bg-mint-dark text-white rounded-lg hover:opacity-95 cursor-pointer"
              >
                Keep Lesson
              </button>
              <button
                type="button"
                onClick={() => setNotebookOpen(true)}
                className="px-3 py-1 text-xs font-semibold bg-cream border border-[#d6c289] text-ink rounded-lg hover:bg-white cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setPendingProposal(null)}
                className="px-2 py-1 text-xs text-cocoa hover:text-ink cursor-pointer"
              >
                Forget
              </button>
            </div>
          </div>
        )}

        {/* Explicit API error banner (never masks upstream errors silently!) */}
        {apiError && (
          <div className="w-full max-w-[1040px] mx-auto bg-[#fcebe7] border border-[#e3b5aa] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs sm:text-sm text-coral-dark">{apiError}</p>
            <div className="flex items-center gap-2 shrink-0">
              {lastFailedInstruction && (
                <>
                  <button
                    type="button"
                    onClick={() => executeInstruction(lastFailedInstruction, false)}
                    className="px-3 py-1 text-xs font-semibold bg-coral text-white rounded-lg hover:bg-coral-dark cursor-pointer"
                  >
                    Retry
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreferDemoOverride(true);
                      executeInstruction(lastFailedInstruction, true);
                    }}
                    className="px-3 py-1 text-xs font-semibold bg-cream border border-[#d9b8ae] text-ink rounded-lg hover:bg-white cursor-pointer"
                  >
                    Use built-in parser
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Mobile-friendly command bar */}
        <CommandBar
          value={inputValue}
          onChange={setInputValue}
          onSubmit={(cmd) => executeInstruction(cmd)}
          onUndo={handleUndo}
          onReplay={() => playReplayTurns(logs, true)}
          onResetKeepNotebook={resetKitchenKeepNotebook}
          canUndo={history.length > 0}
          canReplay={logs.length > 0}
          isBusy={isBusy}
          isReplaying={isReplaying}
          hasLogs={logs.length > 0}
        />
      </main>

      {/* Slide-over illustrated Things Humans Do notebook */}
      <NotebookDrawer
        open={notebookOpen}
        onClose={() => setNotebookOpen(false)}
        mode={mode}
        onChangeMode={handleModeChange}
        lessons={activeLessons}
        pendingProposal={pendingProposal}
        onKeepProposal={handleKeepProposal}
        onForgetProposal={() => setPendingProposal(null)}
        onEditLesson={handleEditLesson}
        onForgetLesson={handleForgetLesson}
        onResetKitchenKeepNotebook={resetKitchenKeepNotebook}
      />

      {/* Victory Polaroid End Card */}
      <EndCardModal
        open={endCardOpen}
        onClose={() => setEndCardOpen(false)}
        logs={logs}
        misunderstandingCount={misunderstandingCount}
        funniestTurn={funniestTurn}
        correctedTurn={correctedTurn}
        onReplayTurn={(turn) => playReplayTurns([turn], true)}
        onReplayFull={() => playReplayTurns(logs, true)}
        onResetKitchenKeepNotebook={resetKitchenKeepNotebook}
        onChallengeFriend={handleChallengeFriend}
      />
    </div>
  );
}
