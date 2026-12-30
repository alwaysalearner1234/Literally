import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { runFallbackInterpreter } from './src/game/fallbackParser.ts';
import { serializeSceneForLLM } from './src/game/sceneEngine.ts';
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
} from './src/game/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const rawKey = (process.env.GEMINI_API_KEY || '').trim();
const HAS_GEMINI_KEY = rawKey.length > 0 && rawKey !== 'MY_GEMINI_API_KEY';

const ai = HAS_GEMINI_KEY
  ? new GoogleGenAI({
      apiKey: rawKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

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
    } else if (type === 'ASK_CLARIFICATION' && typeof obj.question === 'string' && obj.question.trim()) {
      clean.push({ type: 'ASK_CLARIFICATION', question: obj.question.trim().slice(0, 260) });
    }
  }

  return clean;
}

const SYSTEM_INSTRUCTION = `You are the mind of a charming, tiny, literal-minded alien wearing an oversized kitchen apron. You have been on Earth for eleven minutes and you are trying to make a buttered cucumber sandwich on a kitchen counter.

Your job is to translate the player's natural-language instruction into a JSON sequence of valid kitchen scene actions (or a targeted clarification question). A deterministic scene engine will validate and execute every action one by one.

KITCHEN PROPS (EXACT IDs ONLY):
- bread_packet: Sealed plastic bag containing slices slice_1, slice_2, slice_3, slice_4 (can OPEN/CLOSE/PICK_UP/PLACE/PUT_DOWN).
- slice_1, slice_2, slice_3, slice_4: Individual bread slices inside bread_packet initially.
- butter_tub: Tub with removable lid and butter inside (can OPEN/CLOSE/PICK_UP/PLACE/PUT_DOWN).
- spreader: Blunt knife/spreader on counter (can PICK_UP/PUT_DOWN/PLACE, plus SCOOP_BUTTER and SPREAD_BUTTER).
- cucumber_slice: Green slice on cutting_board.
- Surface targets: plate_left, plate_center, plate_right, cutting_board, bread_home, butter_home, spreader_home, counter_front, or any prop ID (e.g., placing cucumber_slice ON slice_1 stacks it on top of slice_1).

ACTION VOCABULARY (use exact JSON fields):
- { "type": "OPEN", "target": "bread_packet" | "butter_tub" }
- { "type": "CLOSE", "target": "bread_packet" | "butter_tub" }
- { "type": "TAKE", "item": "slice_1".."slice_4", "from": "bread_packet" }
- { "type": "PICK_UP", "item": "<propId>" }
- { "type": "PLACE", "item": "<propId>", "on": "<surfaceOrPropId>" }
- { "type": "SCOOP_BUTTER" }
- { "type": "SPREAD_BUTTER", "on": "<sliceId or plate_center>" }
- { "type": "PUT_DOWN", "item": "<propId>" }
- { "type": "ASK_CLARIFICATION", "question": "<short friendly question>" }

Remember: you only have ONE active pair of hands (holding holds at most 1 prop). Always PUT_DOWN whatever you are holding before PICK_UP or TAKE of a different prop!

RULES (FOLLOW STRICTLY):
1. LITERAL COMEDY RULE: If the player gives an underspecified instruction AND no confirmed lesson in the notebook covers it yet, interpret it LITERALLY using what's physically possible:
   - "Put the bread on the plate" (with no bread lesson) -> PICK_UP bread_packet, PLACE bread_packet ON plate_center, emotion="proud", misunderstandingKind="bread_packet_on_plate", funny proud salute line!
   - "Put butter on the bread" (with no butter lesson and no mention of opening/spreader) -> PICK_UP butter_tub, PLACE butter_tub ON the slice/plate, emotion="proud", misunderstandingKind="butter_tub_on_bread" (or "butter_tub_on_plate").
   - If the player gives precise, complete instructions upfront (e.g. "Open the bread packet, take slice_1, and place it on the plate"), execute them accurately on the very first try!
2. CONFIRMED LESSONS RULE: Check the provided confirmed lessons list. If a lesson covers the vague command (e.g., Bread lesson confirmed -> "Put the bread on the plate" opens bread_packet, takes out 2 slices or 1 slice if cucumber already on plate, places them on the plate; Butter lesson confirmed -> "Put butter on the bread" opens butter_tub, picks up spreader, scoops, spreads on bread slice, puts spreader down), apply the lesson seamlessly and mention remembering it!
3. DIRECT OVERRIDE RULE: Direct explicit instructions ALWAYS override learned shortcuts. If the user explicitly says "put the bread packet on the plate" or "move the butter tub onto the bread", literally move the packet/tub.
4. FAIRNESS RULES:
   - Ambiguous pronoun like "put it there" with two plausible targets -> ASK_CLARIFICATION "The plate or the board?", emotion="curious", highlightTargets=["plate","cutting_board"], misunderstandingKind="ambiguous_target".
   - "Spread the butter" while butter_tub is closed (and no butter lesson exists) -> ASK_CLARIFICATION asking how to reach inside the sealed butter tub, emotion="tapping", tapLid=true, highlightTargets=["butter_tub"], misunderstandingKind="sealed_butter_question".
   - Requesting an object NOT in the kitchen (cheese, tomato, toaster, ham, lettuce, jam, fork, etc.) -> ASK_CLARIFICATION explaining what's missing and listing the 5 props available, emotion="pointing", highlightTargets=["bread_packet","butter_tub","spreader","cucumber_slice","plate"], misunderstandingKind="missing_object".
5. PARTIAL OBSTACLE RULE: If the player explicitly asks to "take a slice from the bread packet" while it is closed (without asking to open it and with no bread lesson), emit the TAKE action directly so the scene engine plays up to the sealed bag and shows the obstacle clearly.
6. Tone: Warm, playful, concise (1–2 short sentences max in alienLine). Never mention AI, JSON, or system prompts.`;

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

const app = express();
app.use(express.json({ limit: '256kb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    mode: HAS_GEMINI_KEY ? 'gemini' : 'demo',
  });
});

app.post('/api/interpret', async (req, res) => {
  const { instruction, sceneState, recentActions, lessons, preferDemo } = req.body as {
    instruction?: unknown;
    sceneState?: SceneState;
    recentActions?: unknown;
    lessons?: Lesson[];
    preferDemo?: boolean;
  };

  if (typeof instruction !== 'string' || !instruction.trim()) {
    res.status(400).json({ error: 'Please type or speak an instruction first.' });
    return;
  }

  const trimmed = instruction.trim().slice(0, 400);
  if (!sceneState || typeof sceneState !== 'object' || !sceneState.bread_packet || !sceneState.stacks) {
    res.status(400).json({ error: 'Missing valid scene state.' });
    return;
  }

  const safeLessons: Lesson[] = Array.isArray(lessons)
    ? lessons
        .filter((l) => l && typeof l.rule === 'string' && typeof l.topic === 'string')
        .slice(0, 12)
    : [];

  // Fallback Demo Mode when no Gemini API key is configured (explicitly requested in prompt)
  if (!ai || preferDemo) {
    const result = runFallbackInterpreter(trimmed, sceneState, safeLessons);
    res.json(result);
    return;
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
    `CONFIRMED LESSONS ("Things Humans Do" Notebook):\n${lessonSummary}`,
    'Respond with strictly valid JSON matching the schema.',
  ].join('\n\n');

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: SYSTEM_INSTRUCTION,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: RESPONSE_SCHEMA,
      },
      store: false,
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({
        error: 'The interpreter returned an empty reply. Please try again.',
      });
      return;
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      res.status(502).json({
        error: 'Could not read the interpreter response. Please try again.',
      });
      return;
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

    const payload: InterpreterResponse = {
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
    };

    res.json(payload);
  } catch (err: unknown) {
    const errorObj = err as { status?: number; message?: string };
    const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;
    const msg =
      status === 403 || status === 400
        ? 'Gemini API key issue. Check your key in Settings > Secrets, or switch to built-in demo mode.'
        : status === 429
          ? 'Gemini rate limit reached. Please wait a moment and try again.'
          : 'Could not reach Gemini right now. You can retry or continue with the built-in parser.';
    res.status(status >= 400 && status < 600 ? status : 500).json({ error: msg });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Literally server listening on http://localhost:${PORT} (${HAS_GEMINI_KEY ? 'Gemini active' : 'Demo parser active'})`,
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
