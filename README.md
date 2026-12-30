# Literally — Life on Earth, with Pip

Ask Pip to put bread on a plate. Did you mean a slice, or the whole packet?

**Literally** is a 3D browser game for the **Everyday Life and Learning** track. Pip is an alien who takes your words literally. Give him an instruction, watch what he does, and try a clearer explanation. Six optional missions let you practice communication, planning and budgeting as you explore one connected home.

![Pip waves in the kitchen beside the sandwich ingredients](docs/images/kitchen.jpg)

## Inside the game

| Meet Pip | Explore the lounge |
| --- | --- |
| ![The start screen introduces Pip and the goal of the game](docs/images/welcome.jpg) | ![Pip in the lounge with the conversation bar below](docs/images/lounge.jpg) |
| **Choose a mission** | **Find your way around** |
| ![The mission sidebar shows the sandwich checklist and five other challenges](docs/images/missions.jpg) | ![Overhead view of the kitchen, lounge, bedroom and study](docs/images/house.jpg) |

## Run locally

Use Node.js 22.14 or newer and a browser with WebGL 2 and hardware acceleration.

```sh
git clone https://github.com/alwaysalearner1234/Literally.git
cd Literally
npm ci
npm run build
npm start
```

Open [Literally](http://127.0.0.1:4173) or the local address printed by the server. On Windows you can also start the game with `Play.cmd` after building it.

**Explore without a key.** Choose **Enter Pip’s home** and open the upper-left menu or press **M**. You can walk, switch rooms, try animations and browse the missions. Close the sidebar with its X, a click outside, or Escape.

**Enable conversations and missions.** Copy `.env.example` to `.env` in the project root. Set `OPENAI_API_KEY`, `SARVAM_API_KEY`, or both for automatic failover. Keep `.env` private. The server reads it on each submitted instruction. Existing process environment values take precedence.

## Explore the house

- Drag to orbit 360° around Pip. Drag up or down to change the camera height. Scroll or pinch to zoom. The top-right button toggles browser fullscreen when available.
- Tap the floor or use the four arrow keys to walk relative to the camera. Use the sidebar’s **House** tab to choose a room, zoom or reset the view. **View entire house** shows all four rooms from above. Tap a destination in this view and select **Back to Pip** to follow him again.
- **Missions** shows optional tasks and the current checklist. **Animations** offers Wave, Dance, Jump, Spin, Bow and Stretch. Explicitly selecting a gesture plays it once, even when automatic motion is off. Turn off **Let Pip wander** to keep Pip in place between instructions.
- The same menu has the notebook, passport, conversation replay, undo and settings. Press **/** to focus the conversation field.

Type an instruction or a question. The microphone uses browser dictation when available. Check the transcript before sending. Depending on the browser, speech recognition may use its own service. To keep audio local, use typed input. Only **Send** or Enter submits a nonempty instruction to the game server. Pip’s optional idle walks, menus, camera controls, lessons, undo and replay do not use a language model.

The build also generates `Literally.html`, a self-contained visual preview for exploring the apartment. Use the server version for conversations and mission play.

## How players learn

| Optional mission | What the player practices |
| --- | --- |
| Make a sandwich | Distinguish a packet from a slice. Identify an assumption and explain a sequence clearly. |
| Lunch for ₹100 | Compare loaf prices and stay within a simulated grocery budget. |
| One slice left | Adapt the plan to different ingredients and a smaller portion. |
| Save it for tomorrow | Distinguish similar objects and preserve one for later. |
| Pack for school | Coordinate order, placement and an exclusion. |
| A quiet evening | Carry a book across the room, arrange the lighting and settle in to read. |

The notebook stores lessons you choose to keep. The Skills Passport saves a replay of the last few turns leading to each stamp. The passport records what you practiced. It does not grade your skills. Resetting the home leaves lessons and stamps intact. **Clear saved progress** removes this version’s home, lessons, stamps and conversation from the current browser. Older versions’ separate saved data stays untouched.

## Response and privacy model

- `POST /api/turn` receives the instruction, current world state, optional mission, up to five recent exchanges and up to sixteen saved lessons. Keys stay on the server. The share link carries the mission number only. A localhost link works on the same device.
- The server tries OpenAI Responses (`gpt-4.1-mini`) first, then Sarvam GLM (`glm5.3`) if the first provider is unavailable, times out or returns an unusable response. A single configured provider works alone. Each provider gets at most one attempt per submission. Provider billing and data policies apply.
- There is no local language interpreter, prefabricated reply or background conversation. With no valid reply the draft stays in the input and the home stays unchanged. Settings identifies the source of the latest successful reply.
- The model proposes speech, a possible lesson and up to twenty ordered actions. Only known game events change objects or mission completion. Broader requests can be handled through conversation and general interaction poses. Objects, purchases and orders exist only inside the game.
- The browser stores progress and up to forty recent turns locally. The Node server has an in-memory request limit and binds to localhost by default. Do not expose a personal API key through a publicly accessible demo server. Protect shared deployments with access controls and usage limits.

## Develop and test

```sh
npm ci
npm run dev
```

Stop the development server before running another server on the same port. To build, test and run the production version, use the commands below. Browser tests require installed Chrome.

```sh
npm run build
npm test
npm run qa
npm start
```

The tests use simulated provider responses, without spending API credits. They cover mission paths, physical state, invalid events, timeouts, provider failover, error recovery, request counts, saved lessons, replay, desktop and phone views and the self-contained preview. Browser test captures go in `qa`. After building, run `node tools/screenshots.mjs` to refresh the five screenshots in `docs/images` using Chrome.

## Art and code

- The live scene uses Three.js and WebGL 2 in `src/house.js`, `src/model.js` and `src/props.js`. The Blender Python sources in `art/` generate editable `.blend` scenes locally. Git ignores these generated files because Blender can embed local file paths.
- `art/walker.py` builds `art/Pip-walker.blend` and `src/pip.glb` from the original character. The runtime uses articulated rigid parts and procedural limbs, with foot contacts, hip sway, opposing arm swing, head and antenna motion in `src/pip.js` and `src/stride.js`. The character has 29,912 Blender triangles. `src/navigation.js` plans routes around furniture, using doorway clearances and rounded corners.
- `art/apartment.py`, `art/visitor.py` and `art/studio.py` generate the apartment, character and landing image in Blender 5.2. Rebuilding the website uses the included renders. No rendering step is needed to play.
- `src/game.js` describes game state and mission checks. `src/stage.js` animates travel and props. `src/app.js` handles controls and persistence. `src/alien.mjs` and `server.mjs` handle model access. `dist/LICENSES.txt` covers Three.js, the bundled fonts and icons.

To regenerate the character model and original landing art from the project root with Blender on PATH, use these background commands. Run the build afterwards.

```sh
blender --background --factory-startup --python art/walker.py
blender --background --factory-startup --python art/apartment.py
blender --background --factory-startup --python art/visitor.py
blender --background --factory-startup --python art/visitor.py -- cover
blender --background --factory-startup --python art/build.py -- sandwich
```
