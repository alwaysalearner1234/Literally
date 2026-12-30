import { GoogleGenAI } from '@google/genai';
import { runFallbackInterpreter } from '../src/game/fallbackParser.ts';
import { serializeSceneForLLM } from '../src/game/sceneEngine.ts';
import type {
  AlienEmotion,
  ContainerId,
  InterpreterResponse,
  Lesson,
  MisunderstandingKind,
  PropId,
  SceneAction,
  SceneState,
  SliceId,
  SurfaceTarget,
} from '../src/game/types.ts';

function getGeminiKey(): string {
  const rawKey = (process.env.GEMINI_API_KEY || '').trim();
  return rawKey.length > 0 && rawKey !== 'MY_GEMINI_API_KEY' ? rawKey : '';
}

export function getHealthStatus() {
  return {
    ok: true,
    mode: getGeminiKey() ? ('gemini' as const) : ('demo' as const),
  };
}

let cachedAi: GoogleGenAI | null = null;
let cachedKey = '';

function getAiClient(): GoogleGenAI | null {
  const key = getGeminiKey();
  if (!key) return null;
  if (!cachedAi || cachedKey !== key) {
    cachedKey = key;
    cachedAi = new GoogleGenAI({
      apiKey: key,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAi;
}

const VALID_PROPS = new Set<string>([
  'bread_packet',
  'slice_1',
  'slice_2',
  'slice_3',
  'slice_4',
  'butter_tub',
  'spreader',
  'cucumber_slice',
]);

const VALID_SLICES = new Set<string>(['slice_1', 'slice_2', 'slice_3', 'slice_4']);
const VALID_CONTAINERS = new Set<string>(['bread_packet', 'butter_tub']);

const VALID_SURFACES = new Set<string>([
  'plate',
  'plate_left',
  'plate_center',
  'plate_right',
  'cutting_board',
  'bread_home',
  'butter_home',
  'spreader_home',
  'counter_front',
  'bread_packet',
  'slice_1',
  'slice_2',
  'slice_3',
  'slice_4',
  'butter_tub',
  'spreader',
  'cucumber_slice',
]);

const VALID_EMOTIONS = new Set<string>([
  'idle',
  'curious',
  'working',
  'proud',
  'confused',
  'tapping',
  'pointing',
  'celebrating',
]);

const VALID_MISUNDERSTANDINGS = new Set<string>([
  'bread_packet_on_plate',
  'sealed_bread_blocked',
  'butter_tub_on_plate',
  'butter_tub_on_bread',
  'sealed_butter_question',
  'spreader_on_plate',
  'cucumber_under_bread',
  'ambiguous_target',
  'missing_object',
]);

function sanitizeActions(raw: unknown): SceneAction[] {
  if (!Array.isArray(raw)) return [];
  const clean: SceneAction[] = [];

  for (const item of raw.slice(0, 14)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const type = String(obj.type || '').toUpperCase();

    if (type === 'OPEN' && VALID_CONTAINERS.has(String(obj.target))) {
      clean.push({ type: 'OPEN', target: String(obj.target) as ContainerId });
    } else if (type === 'CLOSE' && VALID_CONTAINERS.has(String(obj.target))) {
      clean.push({ type: 'CLOSE', target: String(obj.target) as ContainerId });
    } else if (
      type === 'TAKE' &&
      VALID_SLICES.has(String(obj.item)) &&
      String(obj.from) === 'bread_packet'
    ) {
      clean.push({
        type: 'TAKE',
        item: String(obj.item) as SliceId,
        from: 'bread_packet',
      });
    } else if (type === 'PICK_UP' && VALID_PROPS.has(String(obj.item))) {
      clean.push({ type: 'PICK_UP', item: String(obj.item) as PropId });
    } else if (
      type === 'PLACE' &&
      VALID_PROPS.has(String(obj.item)) &&
      VALID_SURFACES.has(String(obj.on))
    ) {
      clean.push({
        type: 'PLACE',
        item: String(obj.item) as PropId,
        on: String(obj.on) as SurfaceTarget,
      });
    } else if (type === 'SCOOP_BUTTER') {
      clean.push({ type: 'SCOOP_BUTTER' });
    } else if (type === 'SPREAD_BUTTER' && VALID_SURFACES.has(String(obj.on))) {
      clean.push({
        type: 'SPREAD_BUTTER',
        on: String(obj.on) as SurfaceTarget,
      });
    } else if (type === 'PUT_DOWN' && VALID_PROPS.has(String(obj.item))) {
      clean.push({ type: 'PUT_DOWN', item: String(obj.item) as PropId });
    } else if (
      type === 'ASK_CLARIFICATION' &&
      typeof obj.question === 'string' &&
      obj.question.trim()
    ) {
      clean.push({
        type: 'ASK_CLARIFICATION',
        question: obj.question.trim().slice(0, 260),
      });
    }
  }

  return clean;
}

const SYSTEM_INSTRUCTION = `You are the mind of a charming, tiny, literal-minded alien wearing an oversized kitchen apron. You have been on Earth for eleven minutes and you are trying to make a buttered cucumber sandwich on a kitchen counter.

Translate the player's instruction into a JSON sequence of valid kitchen scene actions (or a targeted clarification question). A deterministic scene engine validates and executes every action one by one.

KITCHEN PROPS (EXACT IDs ONLY):
- bread_packet: Sealed plastic bag containing slices slice_1..slice_4 (OPEN/CLOSE/PICK_UP/PLACE/PUT_DOWN).
- slice_1, slice_2, slice_3, slice_4: Individual bread slices inside bread_packet initially.
- butter_tub: Tub with removable lid and butter inside (OPEN/CLOSE/PICK_UP/PLACE/PUT_DOWN).
- spreader: Blunt knife/spreader on counter (PICK_UP/PUT_DOWN/PLACE, SCOOP_BUTTER, SPREAD_BUTTER).
- cucumber_slice: Green slice on cutting_board.
- Surface targets: plate_left, plate_center, plate_right, cutting_board, bread_home, butter_home, spreader_home, counter_front, or any prop ID.

ACTION VOCABULARY:
- { "type": "OPEN", "target": "bread_packet" | "butter_tub" }
- { "type": "CLOSE", "target": "bread_packet" | "butter_tub" }
- { "type": "TAKE", "item": "slice_1".."slice_4", "from": "bread_packet" }
- { "type": "PICK_UP", "item": "<propId>" }
- { "type": "PLACE", "item": "<propId>", "on": "<surfaceOrPropId>" }
- { "type": "SCOOP_BUTTER" }
- { "type": "SPREAD_BUTTER", "on": "<sliceId or plate_center>" }
- { "type": "PUT_DOWN", "item": "<propId>" }
- { "type": "ASK_CLARIFICATION", "question": "<short friendly question>" }

You can only hold 1 prop at a time. PUT_DOWN before picking up another prop.

RULES:
1. LITERAL COMEDY: If an instruction is underspecified AND no confirmed lesson covers it yet, interpret it LITERALLY (e.g., "Put the bread on the plate" -> PICK_UP bread_packet, PLACE bread_packet ON plate_center, emotion="proud", misunderstandingKind="bread_packet_on_plate"; "Put butter on the bread" -> PICK_UP butter_tub, PLACE butter_tub ON the slice/plate, emotion="proud", misunderstandingKind="butter_tub_on_bread"). Precise instructions execute accurately on the first try.
2. CONFIRMED LESSONS: Apply confirmed lessons for vague commands (e.g. Bread lesson -> open bread_packet, take slices; Butter lesson -> open butter_tub, pick up spreader, scoop, spread, put spreader down).
3. DIRECT OVERRIDE: Explicit orders (e.g. "put the bread packet on the plate") always override remembered shortcuts.
4. FAIRNESS:
   - Ambiguous "put it there" -> ASK_CLARIFICATION "The plate or the board?", highlightTargets=["plate","cutting_board"], misunderstandingKind="ambiguous_target".
   - "Spread the butter" while butter_tub is closed (no lesson) -> ASK_CLARIFICATION asking how to reach inside, emotion="tapping", tapLid=true, highlightTargets=["butter_tub"], misunderstandingKind="sealed_butter_question".
   - Missing object not in kitchen -> ASK_CLARIFICATION listing the 5 props available, emotion="pointing", highlightTargets=["bread_packet","butter_tub","spreader","cucumber_slice","plate"], misunderstandingKind="missing_object".
5. PARTIAL OBSTACLE: Explicit "take a slice from the bread packet" while closed (no bread lesson) emits TAKE directly so the engine stops at the sealed bag obstacle.
6. Tone: Warm, playful, concise (1–2 short sentences max in alienLine).`;

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    actions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            enum: [
              'OPEN',
              'CLOSE',
              'TAKE',
              'PICK_UP',
              'PLACE',
              'SCOOP_BUTTER',
              'SPREAD_BUTTER',
              'PUT_DOWN',
              'ASK_CLARIFICATION',
            ],
          },
          target: { type: 'string' },
          item: { type: 'string' },
          from: { type: 'string' },
          on: { type: 'string' },
          question: { type: 'string' },
        },
        required: ['type'],
      },
    },
    alienLine: { type: 'string' },
    emotion: {
      type: 'string',
      enum: ['idle', 'curious', 'working', 'proud', 'confused', 'tapping', 'pointing', 'celebrating'],
    },
    tapLid: { type: 'boolean' },
    highlightTargets: {
      type: 'array',
      items: { type: 'string' },
    },
    misunderstandingKind: { type: 'string' },
  },
  required: ['actions', 'alienLine', 'emotion'],
};

export interface InterpretRequestBody {
  instruction?: unknown;
  sceneState?: SceneState;
  recentActions?: unknown;
  lessons?: Lesson[];
  preferDemo?: boolean;
}

export async function runInterpretRequest(body: InterpretRequestBody): Promise<{
  status: number;
  data: InterpreterResponse | { error: string };
}> {
  const { instruction, sceneState, recentActions, lessons, preferDemo } = body || {};

  if (typeof instruction !== 'string' || !instruction.trim()) {
    return { status: 400, data: { error: 'Please type or speak an instruction first.' } };
  }

  const trimmed = instruction.trim().slice(0, 400);
  if (!sceneState || typeof sceneState !== 'object' || !sceneState.bread_packet || !sceneState.stacks) {
    return { status: 400, data: { error: 'Missing valid scene state.' } };
  }

  const safeLessons: Lesson[] = Array.isArray(lessons)
    ? lessons
        .filter((l) => l && typeof l.rule === 'string' && typeof l.topic === 'string')
        .slice(0, 12)
    : [];

  const ai = getAiClient();
  if (!ai || preferDemo) {
    return { status: 200, data: runFallbackInterpreter(trimmed, sceneState, safeLessons) };
  }

  const lessonSummary =
    safeLessons.length === 0
      ? 'NONE YET (notebook is empty).'
      : safeLessons.map((l) => `- ${l.title} (${l.topic}): ${l.rule}`).join('\n');

  const recentSummary = Array.isArray(recentActions)
    ? recentActions.slice(-8).map((s) => String(s)).join(', ')
    : 'none';

  const prompt = [
    `PLAYER INSTRUCTION: "${trimmed}"`,
    `CURRENT SCENE STATE: ${serializeSceneForLLM(sceneState)}`,
    `RECENT ACTIONS: ${recentSummary || 'none'}`,
    `CONFIRMED LESSONS:\n${lessonSummary}`,
    'Respond with strictly valid JSON matching the schema.',
  ].join('\n\n');

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: prompt,
      system_instruction: SYSTEM_INSTRUCTION,
      generation_config: { thinking_level: 'minimal' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: RESPONSE_SCHEMA,
      },
      store: false,
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return {
        status: 502,
        data: { error: 'The interpreter returned an empty reply. Please try again.' },
      };
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      return {
        status: 502,
        data: { error: 'Could not read the interpreter response. Please try again.' },
      };
    }

    const actions = sanitizeActions(parsed.actions);
    const alienLine =
      typeof parsed.alienLine === 'string' && parsed.alienLine.trim()
        ? parsed.alienLine.trim().slice(0, 280)
        : 'Got it!';
    const emotionRaw = String(parsed.emotion || 'working');
    const emotion: AlienEmotion = VALID_EMOTIONS.has(emotionRaw)
      ? (emotionRaw as AlienEmotion)
      : 'working';
    const tapLid = Boolean(parsed.tapLid);
    const highlightTargets = Array.isArray(parsed.highlightTargets)
      ? (parsed.highlightTargets
          .map((t) => String(t))
          .filter((t) => VALID_PROPS.has(t) || t === 'plate' || t === 'cutting_board') as (
          | PropId
          | 'plate'
          | 'cutting_board'
        )[])
      : undefined;
    const mkRaw = typeof parsed.misunderstandingKind === 'string' ? parsed.misunderstandingKind : '';
    const misunderstandingKind = VALID_MISUNDERSTANDINGS.has(mkRaw)
      ? (mkRaw as MisunderstandingKind)
      : undefined;

    return {
      status: 200,
      data: {
        source: 'gemini',
        actions:
          actions.length > 0
            ? actions
            : [{ type: 'ASK_CLARIFICATION', question: alienLine }],
        alienLine,
        emotion,
        tapLid,
        highlightTargets,
        misunderstandingKind,
      },
    };
  } catch (err: unknown) {
    const errorObj = err as { status?: number; statusCode?: number };
    const rawStatus =
      typeof errorObj?.status === 'number'
        ? errorObj.status
        : typeof errorObj?.statusCode === 'number'
          ? errorObj.statusCode
          : 500;
    const status = rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500;
    const msg =
      status === 403 || status === 400
        ? 'Gemini API key issue. Check GEMINI_API_KEY in your environment, or use built-in mode.'
        : status === 429
          ? 'Gemini rate limit reached. Please wait a moment and try again.'
          : 'Could not reach Gemini right now. You can retry or continue with the built-in parser.';
    return { status, data: { error: msg } };
  }
}
