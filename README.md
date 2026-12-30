# Literally

> *“I have been on Earth for eleven minutes. I would like to make lunch.”*

**Literally** is a charming 2D browser game where you teach a tiny, apron-wearing alien how Earth works by giving everyday kitchen instructions, watching literal misunderstandings play out, and saving reusable lessons in its **Things Humans Do** notebook.

---

## Demo Video

![Literally Gameplay Demo](docs/literally-demo.gif)

Watch the full high-resolution recording **with voice-over narration** (`1280×800`, H.264 MP4 + stereo AAC): **[`docs/literally-demo.mp4`](docs/literally-demo.mp4)**

The 25-second demo walks through:
1. The opening kitchen counter scene and Goal Corner Card.
2. Literal comedy: *"Put the bread on the plate"* → alien places the entire sealed plastic bag on the plate and salutes proudly.
3. Undo & step-by-step obstacle feedback: trying to grab a slice from a sealed packet highlights the bag and stops cleanly.
4. Correcting the mistake → alien proposes **Lesson 01 · Bread**.
5. Second misunderstanding: *"Put butter on the bread"* → alien places the whole butter tub right on top of the slice.
6. Opening the butter tub, spreading butter with the spreader, stacking the cucumber slice, and saving **Lesson 02 · Butter**.
7. Reviewing the illustrated **Things Humans Do** notebook drawer.
8. Finishing the sandwich → paper chef's hat, camera flash, Polaroid victory card, and side-by-side misunderstanding replay.
9. Clicking **Test What It Learned** (`Reset Kitchen (Keep Notebook)`) → bread and butter move to the opposite side of the counter, and repeating *"Put the bread on the plate"* automatically opens the packet and lays out two slices.

---

## Screenshots

### Opening Scene
The sunlit kitchen counter with the bread packet, closed butter tub, blunt spreader, cucumber slice on a cutting board, empty plate, and Goal Corner Card.

![Opening Scene](docs/screenshots/01-opening-scene.png)

### Literal Comedy & Obstacles
| Literal Bread Packet | Sealed Packet Obstacle |
| :---: | :---: |
| ![Literal Bread Packet](docs/screenshots/02-literal-bread-packet.png) | ![Sealed Packet Obstacle](docs/screenshots/03-sealed-obstacle.png) |
| *"Put the bread on the plate"* — the entire sealed bag lands on the plate with a proud salute. | *"Take a slice from the bread packet"* — stops cleanly on the impossible step and highlights the sealed bag. |

### Learning & Literal Butter
| Lesson Proposal | Literal Butter Tub |
| :---: | :---: |
| ![Lesson Proposal](docs/screenshots/04-lesson-proposed.png) | ![Literal Butter Tub](docs/screenshots/05-literal-butter-tub.png) |
| After correcting a misunderstanding, the alien proposes a plain-language rule to **Keep**, **Edit**, or **Forget**. | *"Put butter on the bread"* — before learning Lesson 02, the whole butter tub sits right on top of the slice. |

### Building the Sandwich & Notebook Memory
| Buttered Cucumber Stack | Things Humans Do Notebook |
| :---: | :---: |
| ![Buttered Cucumber Stack](docs/screenshots/06-buttered-cucumber-stack.png) | ![Things Humans Do Notebook](docs/screenshots/07-things-humans-do-notebook.png) |
| Butter spread smoothly across the slice with the cucumber wheel stacked neatly on top. | Slide-over spiral notebook with confirmed lessons, **My Alien** / **Fresh Arrival** mode switch, and scrambled reset. |

### Victory Polaroid & Proof of Learning
| Victory End Card | Scrambled Kitchen Test |
| :---: | :---: |
| ![Victory End Card](docs/screenshots/08-victory-end-card.png) | ![Scrambled Kitchen Test](docs/screenshots/09-scrambled-test-learned.png) |
| Polaroid photo with a paper chef's hat, dynamic summary, side-by-side replay, and **Challenge a Friend** reset link. | Bread and butter swap sides of the counter — repeating *"Put the bread on the plate"* opens the bag and lays out two slices automatically. |

### Mobile Layout
Responsive touch-friendly layout with the speech bubble and compact Goal Card positioned cleanly above the kitchen stage and wrapped utility controls.

<p align="center">
  <img src="docs/screenshots/10-mobile-view.png" alt="Literally Mobile View" width="320" />
</p>

---

## Features

- **LLM Interprets, Scene Engine Decides:** Server-side Gemini structured JSON interpreter (`@google/genai` Interactions API) paired with a pure deterministic kitchen engine that validates every step (`OPEN`, `CLOSE`, `TAKE`, `PICK_UP`, `PLACE`, `SCOOP_BUTTER`, `SPREAD_BUTTER`, `PUT_DOWN`, `ASK_CLARIFICATION`).
- **Literal Comedy & Fairness Rules:** Underspecified instructions play out literally when no lesson exists yet, precise commands work on the first try, direct orders override learned shortcuts, ambiguous pronouns ask *"The plate or the board?"*, sealed butter taps the lid, and missing objects are politely pointed out.
- **Things Humans Do Notebook:** Plain-language lesson proposals with **Keep**, **Edit**, and **Forget**, persisted in `localStorage` with two modes (**My Alien** and **Fresh Arrival**).
- **Test-That-It-Learned Reset:** **Reset Kitchen (Keep Notebook)** scrambles the bread packet and butter tub to the opposite side of the counter so you can prove the alien generalized what it learned.
- **Controls, Voice & Audio:** Sample command chips, hold-to-speak microphone input (Web Speech API with editable transcript before sending), synthesized Web Audio kitchen sound effects with mute toggle, Undo snapshots, and click-to-inspect props.
- **Zero-API-Call Replays:** Recorded action logs power deterministic full-session replays and the Victory End Card's *Funniest misunderstanding* vs. *Corrected attempt* comparison.
- **Built-in Demo Mode:** Automatically uses a deterministic fallback rule parser whenever `GEMINI_API_KEY` is not set so the entire sandwich walkthrough plays immediately.

---

## Architecture

```text
server.ts                     Express server + /api/interpret (Gemini Interactions API) & /api/health
src/
  App.tsx                     Game loop, animated step runner, Undo, Replay, localStorage persistence
  index.css                   Tailwind v4 theme tokens, animations, and notebook/kitchen textures
  components/
    KitchenScene.tsx          2D elevated SVG kitchen counter, alien with apron & articulated hands
    GoalCard.tsx              Always-visible cucumber sandwich Goal Corner Card (regular + compact)
    CommandBar.tsx            Sample chips, hold-to-speak mic, text input, Undo, Replay, Reset
    NotebookDrawer.tsx        "Things Humans Do" slide-over drawer with lesson CRUD & mode switch
    EndCardModal.tsx          Polaroid victory card, side-by-side replay, Challenge a Friend link
  game/
    types.ts                  Shared scene, action, lesson, and replay log types
    sceneEngine.ts            Deterministic reducer, obstacle validator, win check, lesson proposals
    fallbackParser.ts         Built-in deterministic parser for demo mode
    sound.ts                  Web Audio API toy kitchen sound synthesizer
    useSpeech.ts              Hold-to-speak Web Speech API hook with text fallback
docs/
  literally-demo.mp4          Short HD gameplay demo video (1280×800, H.264)
  literally-demo.gif          Inline README gameplay demo GIF
  screenshots/                All gameplay screenshots (01–10)
```

---

## Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Optional: configure `GEMINI_API_KEY` in your environment (copied from `.env.example`). If omitted, **Literally** runs seamlessly using its built-in demo rule parser.
3. Start the full-stack dev server on port 3000:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```
