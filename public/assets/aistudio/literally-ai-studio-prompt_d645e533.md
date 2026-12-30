# Google AI Studio Build Prompt — Literally

Copy and paste the prompt below directly into **Google AI Studio** to build **Literally** as a playable 2D browser game.

---

```text
Build a charming, interactive 2D browser game called "Literally" — a game where you teach a tiny alien how Earth works by giving everyday instructions, watching literal misunderstandings play out, and saving reusable lessons.

### Core Concept & Opening Scene
- **Setting:** A warm, toy-like 2D kitchen counter viewed from a slightly elevated angle.
- **Character:** A tiny, expressive alien wearing an oversized kitchen apron. On load, the alien looks at the empty plate, then at the player, and says: *"I have been on Earth for eleven minutes. I would like to make lunch."*
- **Goal Corner Card:** Always show a small picture of the goal in the corner: a buttered cucumber sandwich on the plate. No login or tutorial required.
- **Kitchen Props (with exact states):**
  1. `bread_packet`: Sealed plastic bread bag containing 4 slices (`slice_1` to `slice_4`).
  2. `butter_tub`: Closed butter tub with a removable lid and butter inside.
  3. `spreader`: Clean blunt spreader on the counter (can pick up, scoop butter, spread, put down).
  4. `cucumber_slice`: On a small cutting board (can pick up, place on bread).
  5. `plate`: Empty plate with `plate_left`, `plate_right`, and `plate_center` contact slots.

### Architecture: LLM Interprets, Scene Engine Decides
Separate the AI interpreter from the deterministic game state:
1. **Gemini Interpreter (Structured JSON Output):**
   - Inputs: Player instruction, current scene state JSON (containers, open/closed, positions, alien's hands, ingredient layers), recent actions, and confirmed lessons from the **Things Humans Do** notebook.
   - Output: Either a short sequence of valid scene actions OR a targeted clarification question.
   - **Action Vocabulary:** `OPEN <target>`, `CLOSE <target>`, `TAKE <item> FROM <container>`, `PICK_UP <item>`, `PLACE <item> ON <target>`, `SCOOP_BUTTER`, `SPREAD_BUTTER ON <target>`, `PUT_DOWN <item>`, `ASK_CLARIFICATION <question>`.
   - **Literal Comedy Rule:** If the player gives an underspecified instruction AND no learned lesson covers it yet, interpret it *literally* using what's possible (e.g., *"Put the bread on the plate"* -> `PICK_UP bread_packet`, `PLACE bread_packet ON plate_center`, alien salutes proudly). If the player gives precise instructions upfront, execute them accurately on the first try!
   - **Fairness Rules:**
     - If the player says *"put it there"* with two plausible targets, ask: *"The plate or the board?"*
     - If the player says *"spread the butter"* while `butter_tub` is sealed (and no lesson exists), tap the lid and ask how to reach the butter.
     - If the player asks for an object not in the kitchen, point at available objects and explain what's missing.
     - Direct instructions always override remembered shortcuts (e.g., if explicitly asked to move the bread packet, move the packet).

2. **Deterministic Scene Engine & Undo:**
   - Validate every action step-by-step before applying it. If step 3 of a 5-step command is impossible (e.g., trying to take a slice from a sealed packet), execute steps 1–2, stop cleanly at step 3, highlight the obstacle, and explain why.
   - Never invent imaginary objects or falsely mark the mission complete.
   - **Undo:** Restore the exact previous scene snapshot.
   - **Win Condition:** Two unpackaged bread slices stacked on the plate with butter and cucumber between them, and NO container or utensil in the stack. When won, the alien takes a photo and awards itself a paper chef's hat.

### "Things Humans Do" — Alien Memory & Learning Proof
- **Lesson Notebook:** When the player corrects a literal misunderstanding and succeeds, the alien proposes a plain-language rule in an illustrated **Things Humans Do** drawer (e.g., *"Lesson 01 · Bread: When making a sandwich, use slices from inside the packet. Open the packet first if it is sealed."*). The player can **Keep**, **Edit**, or **Forget** each lesson.
- **Two Modes (Persisted in localStorage):**
  - **My Alien:** Keeps confirmed lessons.
  - **Fresh Arrival:** Blank notebook so anyone can try the original challenge.
- **Test-That-It-Learned Reset:** Include a **"Reset Kitchen (Keep Notebook)"** button that scrambles the bread packet and butter tub to the opposite side of the counter without clearing the notebook, so the player can repeat *"Put the bread on the plate"* and watch the alien open the packet and lay out two slices automatically.

### Controls, Audio & Replay
- **Mobile-friendly bottom bar:** Text input, **Sample Command** quick-chips (e.g., *"Put the bread on the plate"*, *"Put butter on the bread"*), hold-to-speak **Microphone** button (Web Speech API with editable transcript before sending, plus full text fallback if mic is denied/muted), **Undo**, and **Replay**.
- **Replay & End Card:** Record action logs so replays run deterministically with zero extra API calls. At mission end, show a replay of the funniest misunderstanding vs. the corrected attempt, with an end card like *"Seven instructions. Two misunderstandings. One sandwich."* and a **"Challenge a Friend"** reset link.
- **Fallback Demo Mode:** If no Gemini API key is set, support the 7-turn sandwich walkthrough and common variations with a built-in deterministic rule parser so the game is immediately playable.
```
