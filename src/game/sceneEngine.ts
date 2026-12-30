import type {
  ActionStepResult,
  AlienEmotion,
  ContainerId,
  LayoutVariant,
  Lesson,
  LessonTopic,
  MisunderstandingKind,
  PropId,
  SceneAction,
  SceneState,
  SliceId,
  SlotId,
  SurfaceTarget,
} from './types.ts';

export const ALL_SLICES: SliceId[] = ['slice_1', 'slice_2', 'slice_3', 'slice_4'];

export const PLATE_SLOTS: SlotId[] = ['plate_left', 'plate_center', 'plate_right'];

export function cloneState(state: SceneState): SceneState {
  return {
    layout: state.layout,
    bread_packet: {
      ...state.bread_packet,
      containedSlices: [...state.bread_packet.containedSlices],
    },
    slices: {
      slice_1: { ...state.slices.slice_1 },
      slice_2: { ...state.slices.slice_2 },
      slice_3: { ...state.slices.slice_3 },
      slice_4: { ...state.slices.slice_4 },
    },
    butter_tub: { ...state.butter_tub },
    spreader: { ...state.spreader },
    cucumber_slice: { ...state.cucumber_slice },
    stacks: {
      plate_left: [...state.stacks.plate_left],
      plate_center: [...state.stacks.plate_center],
      plate_right: [...state.stacks.plate_right],
      cutting_board: [...state.stacks.cutting_board],
      bread_home: [...state.stacks.bread_home],
      butter_home: [...state.stacks.butter_home],
      spreader_home: [...state.stacks.spreader_home],
      counter_front: [...state.stacks.counter_front],
    },
    holding: state.holding,
    won: state.won,
  };
}

export function createInitialState(layout: LayoutVariant = 'normal'): SceneState {
  return {
    layout,
    bread_packet: {
      id: 'bread_packet',
      isOpen: false,
      containedSlices: ['slice_1', 'slice_2', 'slice_3', 'slice_4'],
      location: 'bread_home',
    },
    slices: {
      slice_1: { id: 'slice_1', inPacket: true, hasButter: false, location: 'packet' },
      slice_2: { id: 'slice_2', inPacket: true, hasButter: false, location: 'packet' },
      slice_3: { id: 'slice_3', inPacket: true, hasButter: false, location: 'packet' },
      slice_4: { id: 'slice_4', inPacket: true, hasButter: false, location: 'packet' },
    },
    butter_tub: {
      id: 'butter_tub',
      isOpen: false,
      butterRemaining: 4,
      location: 'butter_home',
    },
    spreader: {
      id: 'spreader',
      butterOnBlade: false,
      location: 'spreader_home',
    },
    cucumber_slice: {
      id: 'cucumber_slice',
      location: 'cutting_board',
    },
    stacks: {
      plate_left: [],
      plate_center: [],
      plate_right: [],
      cutting_board: ['cucumber_slice'],
      bread_home: ['bread_packet'],
      butter_home: ['butter_tub'],
      spreader_home: ['spreader'],
      counter_front: [],
    },
    holding: null,
    won: false,
  };
}

export function isSliceId(id: string): id is SliceId {
  return id === 'slice_1' || id === 'slice_2' || id === 'slice_3' || id === 'slice_4';
}

export function isSlotId(id: string): id is SlotId {
  return (
    id === 'plate_left' ||
    id === 'plate_center' ||
    id === 'plate_right' ||
    id === 'cutting_board' ||
    id === 'bread_home' ||
    id === 'butter_home' ||
    id === 'spreader_home' ||
    id === 'counter_front'
  );
}

export function findPropSlot(state: SceneState, prop: PropId): SlotId | null {
  for (const slot of Object.keys(state.stacks) as SlotId[]) {
    if (state.stacks[slot].includes(prop)) {
      return slot;
    }
  }
  return null;
}

export function propLabel(id: PropId | SlotId | 'plate'): string {
  switch (id) {
    case 'bread_packet':
      return 'bread packet';
    case 'slice_1':
      return 'bread slice 1';
    case 'slice_2':
      return 'bread slice 2';
    case 'slice_3':
      return 'bread slice 3';
    case 'slice_4':
      return 'bread slice 4';
    case 'butter_tub':
      return 'butter tub';
    case 'spreader':
      return 'spreader';
    case 'cucumber_slice':
      return 'cucumber slice';
    case 'plate':
    case 'plate_center':
      return 'plate';
    case 'plate_left':
      return 'left side of plate';
    case 'plate_right':
      return 'right side of plate';
    case 'cutting_board':
      return 'cutting board';
    case 'bread_home':
      return 'counter';
    case 'butter_home':
      return 'counter';
    case 'spreader_home':
      return 'counter';
    case 'counter_front':
      return 'counter';
  }
}

export function formatActionLabel(action: SceneAction): string {
  switch (action.type) {
    case 'OPEN':
      return `OPEN ${action.target}`;
    case 'CLOSE':
      return `CLOSE ${action.target}`;
    case 'TAKE':
      return `TAKE ${action.item} FROM ${action.from}`;
    case 'PICK_UP':
      return `PICK_UP ${action.item}`;
    case 'PLACE':
      return `PLACE ${action.item} ON ${action.on}`;
    case 'SCOOP_BUTTER':
      return 'SCOOP_BUTTER';
    case 'SPREAD_BUTTER':
      return `SPREAD_BUTTER ON ${action.on}`;
    case 'PUT_DOWN':
      return `PUT_DOWN ${action.item}`;
    case 'ASK_CLARIFICATION':
      return `ASK_CLARIFICATION`;
  }
}

function removeFromAllStacks(state: SceneState, prop: PropId) {
  for (const slot of Object.keys(state.stacks) as SlotId[]) {
    state.stacks[slot] = state.stacks[slot].filter((p) => p !== prop);
  }
}

function setPropLocation(state: SceneState, prop: PropId, loc: SlotId | 'hand') {
  if (prop === 'bread_packet') {
    state.bread_packet.location = loc;
  } else if (prop === 'butter_tub') {
    state.butter_tub.location = loc;
  } else if (prop === 'spreader') {
    state.spreader.location = loc;
  } else if (prop === 'cucumber_slice') {
    state.cucumber_slice.location = loc;
  } else {
    state.slices[prop].location = loc;
    if (loc !== 'hand' || state.slices[prop].inPacket) {
      state.slices[prop].inPacket = false;
    }
  }
}

function resolveSurfaceSlot(state: SceneState, target: SurfaceTarget): SlotId {
  if (target === 'plate') return 'plate_center';
  if (isSlotId(target)) return target;
  const slot = findPropSlot(state, target as PropId);
  if (slot) return slot;
  if (target === 'bread_packet') return 'bread_home';
  if (target === 'butter_tub') return 'butter_home';
  if (target === 'cucumber_slice') return 'cutting_board';
  return 'plate_center';
}

function homeSlotForProp(prop: PropId): SlotId {
  if (prop === 'bread_packet') return 'bread_home';
  if (prop === 'butter_tub') return 'butter_home';
  if (prop === 'spreader') return 'spreader_home';
  if (prop === 'cucumber_slice') return 'cutting_board';
  return 'counter_front';
}

export function getSlicesOnPlate(state: SceneState): SliceId[] {
  const result: SliceId[] = [];
  for (const slot of PLATE_SLOTS) {
    for (const item of state.stacks[slot]) {
      if (isSliceId(item)) result.push(item);
    }
  }
  return result;
}

export function isAnyForeignPropOnPlate(state: SceneState): PropId | null {
  for (const slot of PLATE_SLOTS) {
    for (const item of state.stacks[slot]) {
      if (item === 'bread_packet' || item === 'butter_tub' || item === 'spreader') {
        return item;
      }
    }
  }
  return null;
}

/**
 * Deterministic Win Condition:
 * Two unpackaged bread slices stacked on the plate with butter and cucumber
 * between them, and NO container or utensil on the plate.
 */
export function checkWinCondition(state: SceneState): boolean {
  if (isAnyForeignPropOnPlate(state)) return false;

  for (const slot of PLATE_SLOTS) {
    const stack = state.stacks[slot];
    if (stack.length < 3) continue;

    const firstSliceIdx = stack.findIndex((p) => isSliceId(p));
    let lastSliceIdx = -1;
    for (let i = stack.length - 1; i >= 0; i--) {
      if (isSliceId(stack[i])) {
        lastSliceIdx = i;
        break;
      }
    }
    const cucumberIdx = stack.indexOf('cucumber_slice');

    if (
      firstSliceIdx === 0 &&
      lastSliceIdx === stack.length - 1 &&
      lastSliceIdx > firstSliceIdx &&
      cucumberIdx > firstSliceIdx &&
      cucumberIdx < lastSliceIdx
    ) {
      const slicesInStack = stack.filter((p): p is SliceId => isSliceId(p));
      const hasButterBetween = slicesInStack.some((sid) => state.slices[sid].hasButter);
      const hasNoForeign = stack.every((p) => isSliceId(p) || p === 'cucumber_slice');
      if (slicesInStack.length >= 2 && hasButterBetween && hasNoForeign) {
        return true;
      }
    }
  }

  return false;
}

function getBlockedTop(state: SceneState, prop: PropId): PropId | null {
  const slot = findPropSlot(state, prop);
  if (!slot) return null;
  const stack = state.stacks[slot];
  const idx = stack.indexOf(prop);
  if (idx === -1 || idx === stack.length - 1) return null;
  return stack[stack.length - 1];
}

export function applyAction(inputState: SceneState, action: SceneAction): ActionStepResult {
  const next = cloneState(inputState);
  const label = formatActionLabel(action);

  const fail = (
    message: string,
    obstaclePropId: PropId | 'plate' | 'cutting_board' | null,
    emotion: AlienEmotion = 'confused',
    tapLid = false,
  ): ActionStepResult => ({
    action,
    ok: false,
    label,
    message,
    nextState: inputState,
    emotion,
    obstaclePropId,
    highlightPropId: obstaclePropId,
    tapLid,
    sound: tapLid ? 'tap' : 'boop',
  });

  switch (action.type) {
    case 'ASK_CLARIFICATION': {
      return {
        action,
        ok: true,
        label,
        message: action.question,
        nextState: next,
        emotion: 'curious',
        sound: 'boop',
      };
    }

    case 'OPEN': {
      const target: ContainerId = action.target;
      if (target === 'bread_packet') {
        if (next.bread_packet.isOpen) {
          return fail(
            'The bread packet is already open.',
            'bread_packet',
            'curious',
          );
        }
        next.bread_packet.isOpen = true;
        return {
          action,
          ok: true,
          label,
          message: 'Opened the bread packet! Four soft slices inside.',
          nextState: next,
          emotion: 'working',
          highlightPropId: 'bread_packet',
          sound: 'crinkle',
        };
      }
      if (target === 'butter_tub') {
        if (next.butter_tub.isOpen) {
          return fail('The butter tub lid is already off.', 'butter_tub', 'curious');
        }
        next.butter_tub.isOpen = true;
        return {
          action,
          ok: true,
          label,
          message: 'Popped the lid off the butter tub.',
          nextState: next,
          emotion: 'working',
          highlightPropId: 'butter_tub',
          sound: 'pop',
        };
      }
      return fail('I do not know how to open that.', null);
    }

    case 'CLOSE': {
      const target: ContainerId = action.target;
      if (target === 'bread_packet') {
        if (!next.bread_packet.isOpen) {
          return fail('The bread packet is already closed.', 'bread_packet', 'curious');
        }
        next.bread_packet.isOpen = false;
        return {
          action,
          ok: true,
          label,
          message: 'Twisted the bread packet shut.',
          nextState: next,
          emotion: 'working',
          highlightPropId: 'bread_packet',
          sound: 'crinkle',
        };
      }
      if (target === 'butter_tub') {
        if (!next.butter_tub.isOpen) {
          return fail('The butter tub lid is already on.', 'butter_tub', 'curious');
        }
        next.butter_tub.isOpen = false;
        return {
          action,
          ok: true,
          label,
          message: 'Snapped the lid back on the butter tub.',
          nextState: next,
          emotion: 'working',
          highlightPropId: 'butter_tub',
          sound: 'pop',
        };
      }
      return fail('I cannot close that.', null);
    }

    case 'TAKE': {
      const { item, from } = action;
      if (from !== 'bread_packet') {
        return fail(`There is nothing called ${from} to take from.`, null);
      }
      if (!next.bread_packet.isOpen) {
        return fail(
          'The bread packet is sealed! Open the bread packet first to reach a slice.',
          'bread_packet',
          'confused',
        );
      }
      if (next.holding !== null) {
        return fail(
          `My hands are full holding the ${propLabel(next.holding)}. Put it down first.`,
          next.holding,
          'confused',
        );
      }
      if (!next.bread_packet.containedSlices.includes(item)) {
        // Fallback if specific slice was already taken, tell clearly
        const remaining = next.bread_packet.containedSlices;
        if (remaining.length === 0) {
          return fail('The bread packet is empty.', 'bread_packet', 'confused');
        }
        return fail(
          `${propLabel(item)} is already out of the packet.`,
          item,
          'curious',
        );
      }
      next.bread_packet.containedSlices = next.bread_packet.containedSlices.filter(
        (s) => s !== item,
      );
      next.slices[item].inPacket = false;
      next.slices[item].location = 'hand';
      next.holding = item;
      return {
        action,
        ok: true,
        label,
        message: `Took ${propLabel(item)} out of the bread packet.`,
        nextState: next,
        emotion: 'working',
        highlightPropId: item,
        sound: 'pickup',
      };
    }

    case 'PICK_UP': {
      const { item } = action;
      if (next.holding === item) {
        return fail(`I am already holding the ${propLabel(item)}.`, item, 'curious');
      }
      if (next.holding !== null) {
        return fail(
          `My hands are full holding the ${propLabel(next.holding)}. Put it down first.`,
          next.holding,
          'confused',
        );
      }
      if (isSliceId(item) && next.slices[item].inPacket) {
        if (!next.bread_packet.isOpen) {
          return fail(
            `I cannot pick up ${propLabel(item)} because the bread packet is sealed!`,
            'bread_packet',
            'confused',
          );
        }
        next.bread_packet.containedSlices = next.bread_packet.containedSlices.filter(
          (s) => s !== item,
        );
        next.slices[item].inPacket = false;
        next.slices[item].location = 'hand';
        next.holding = item;
        return {
          action,
          ok: true,
          label,
          message: `Picked up ${propLabel(item)} from the open bread packet.`,
          nextState: next,
          emotion: 'working',
          highlightPropId: item,
          sound: 'pickup',
        };
      }
      const blocker = getBlockedTop(next, item);
      if (blocker) {
        return fail(
          `I cannot grab the ${propLabel(item)} — the ${propLabel(blocker)} is sitting on top of it.`,
          blocker,
          'confused',
        );
      }
      removeFromAllStacks(next, item);
      setPropLocation(next, item, 'hand');
      next.holding = item;
      return {
        action,
        ok: true,
        label,
        message: `Picked up the ${propLabel(item)}.`,
        nextState: next,
        emotion: 'working',
        highlightPropId: item,
        sound: 'pickup',
      };
    }

    case 'PLACE': {
      const { item, on } = action;
      if (next.holding !== item) {
        return fail(
          `I am not holding the ${propLabel(item)} right now.`,
          item,
          'confused',
        );
      }
      // Prevent placing an item onto itself
      if (on === item) {
        return fail(`I cannot place the ${propLabel(item)} onto itself.`, item, 'confused');
      }
      const slot = resolveSurfaceSlot(next, on);
      removeFromAllStacks(next, item);
      next.stacks[slot].push(item);
      setPropLocation(next, item, slot);
      next.holding = null;
      const won = checkWinCondition(next);
      next.won = won;
      return {
        action,
        ok: true,
        label,
        message: won
          ? 'Two bread slices, butter, cucumber, zero plastic! Lunch achieved!'
          : `Placed ${propLabel(item)} on the ${propLabel(on)}.`,
        nextState: next,
        emotion: won ? 'celebrating' : 'working',
        highlightPropId: won ? null : item,
        sound: won ? 'win' : 'wood',
      };
    }

    case 'SCOOP_BUTTER': {
      if (next.holding !== 'spreader') {
        return fail(
          'I need to pick up the spreader before I can scoop butter.',
          'spreader',
          'confused',
        );
      }
      if (!next.butter_tub.isOpen) {
        return fail(
          'The butter tub is closed! I tapped the lid — how do I get inside?',
          'butter_tub',
          'tapping',
          true,
        );
      }
      if (next.butter_tub.butterRemaining <= 0) {
        return fail('Oh no, the butter tub is completely empty.', 'butter_tub', 'confused');
      }
      next.spreader.butterOnBlade = true;
      next.butter_tub.butterRemaining = Math.max(0, next.butter_tub.butterRemaining - 1);
      return {
        action,
        ok: true,
        label,
        message: 'Scooped a glossy curl of butter onto the spreader.',
        nextState: next,
        emotion: 'working',
        highlightPropId: 'spreader',
        sound: 'spread',
      };
    }

    case 'SPREAD_BUTTER': {
      if (next.holding !== 'spreader') {
        return fail(
          'I need the spreader in my hand to spread butter.',
          'spreader',
          'confused',
        );
      }
      if (!next.spreader.butterOnBlade) {
        if (!next.butter_tub.isOpen) {
          return fail(
            'The butter tub is closed! I have no butter on the spreader yet.',
            'butter_tub',
            'tapping',
            true,
          );
        }
        return fail(
          'My spreader is clean — I need to scoop butter first.',
          'butter_tub',
          'curious',
        );
      }

      let targetSlice: SliceId | null = null;
      if (isSliceId(action.on)) {
        if (next.slices[action.on].inPacket) {
          return fail(
            `Cannot spread butter on ${propLabel(action.on)} — it is still inside the bread packet!`,
            'bread_packet',
            'confused',
          );
        }
        targetSlice = action.on;
      } else {
        const slot = resolveSurfaceSlot(next, action.on);
        const stack = next.stacks[slot];
        for (let i = stack.length - 1; i >= 0; i--) {
          if (isSliceId(stack[i])) {
            targetSlice = stack[i] as SliceId;
            break;
          }
        }
      }

      if (!targetSlice) {
        return fail(
          'There is no unpackaged bread slice there to spread butter on.',
          action.on === 'plate' ? 'plate' : 'bread_packet',
          'confused',
        );
      }

      next.slices[targetSlice].hasButter = true;
      next.spreader.butterOnBlade = false;
      const won = checkWinCondition(next);
      next.won = won;
      return {
        action,
        ok: true,
        label,
        message: won
          ? 'Buttered the bread and finished the sandwich!'
          : `Spread smooth butter across ${propLabel(targetSlice)}.`,
        nextState: next,
        emotion: won ? 'celebrating' : 'working',
        highlightPropId: targetSlice,
        sound: won ? 'win' : 'spread',
      };
    }

    case 'PUT_DOWN': {
      const { item } = action;
      if (next.holding !== item) {
        return fail(`I am not holding the ${propLabel(item)}.`, item, 'curious');
      }
      const home = homeSlotForProp(item);
      removeFromAllStacks(next, item);
      next.stacks[home].push(item);
      setPropLocation(next, item, home);
      next.holding = null;
      return {
        action,
        ok: true,
        label,
        message: `Put the ${propLabel(item)} back down on the counter.`,
        nextState: next,
        emotion: 'idle',
        sound: 'wood',
      };
    }
  }
}

export function buildLessonProposal(
  topic: LessonTopic,
  existingLessons: Lesson[],
): Lesson {
  const num = String(existingLessons.length + 1).padStart(2, '0');
  const id = `lesson_${topic}_${Date.now()}`;
  switch (topic) {
    case 'bread':
      return {
        id,
        number: num,
        topic: 'bread',
        title: `Lesson ${num} · Bread`,
        rule: 'When making a sandwich, use slices from inside the packet. Open the packet first if it is sealed.',
        confirmedAt: new Date().toISOString(),
      };
    case 'butter':
      return {
        id,
        number: num,
        topic: 'butter',
        title: `Lesson ${num} · Butter`,
        rule: 'Open the butter tub, pick up the spreader, scoop butter, and spread it onto a bread slice—never place the tub on the bread.',
        confirmedAt: new Date().toISOString(),
      };
    case 'cucumber':
      return {
        id,
        number: num,
        topic: 'cucumber',
        title: `Lesson ${num} · Cucumber`,
        rule: 'Place the cucumber slice on top of the buttered bread slice before putting the second slice on top.',
        confirmedAt: new Date().toISOString(),
      };
    case 'utensil':
      return {
        id,
        number: num,
        topic: 'utensil',
        title: `Lesson ${num} · Tools`,
        rule: 'Put the spreader back down on the counter after spreading—do not leave utensils in the sandwich.',
        confirmedAt: new Date().toISOString(),
      };
  }
}

export function detectMisunderstandingFromResults(
  stateBefore: SceneState,
  stateAfter: SceneState,
  results: ActionStepResult[],
  explicitKind?: MisunderstandingKind,
): MisunderstandingKind | undefined {
  if (explicitKind) return explicitKind;

  // Check if bread packet ended up on plate (and wasn't already there)
  const packetWasOnPlate = PLATE_SLOTS.some((s) => stateBefore.stacks[s].includes('bread_packet'));
  const packetNowOnPlate = PLATE_SLOTS.some((s) => stateAfter.stacks[s].includes('bread_packet'));
  if (!packetWasOnPlate && packetNowOnPlate) {
    return 'bread_packet_on_plate';
  }

  // Check if butter tub ended up on plate
  const tubWasOnPlate = PLATE_SLOTS.some((s) => stateBefore.stacks[s].includes('butter_tub'));
  const tubNowOnPlate = PLATE_SLOTS.some((s) => stateAfter.stacks[s].includes('butter_tub'));
  if (!tubWasOnPlate && tubNowOnPlate) {
    const anySliceOnPlate = getSlicesOnPlate(stateAfter).length > 0;
    return anySliceOnPlate ? 'butter_tub_on_bread' : 'butter_tub_on_plate';
  }

  // Check if spreader ended up on plate
  const spreaderNowOnPlate = PLATE_SLOTS.some((s) => stateAfter.stacks[s].includes('spreader'));
  const spreaderWasOnPlate = PLATE_SLOTS.some((s) => stateBefore.stacks[s].includes('spreader'));
  if (!spreaderWasOnPlate && spreaderNowOnPlate) {
    return 'spreader_on_plate';
  }

  // Check cucumber directly beneath bottom bread slice
  for (const slot of PLATE_SLOTS) {
    const st = stateAfter.stacks[slot];
    const cIdx = st.indexOf('cucumber_slice');
    const sIdx = st.findIndex((p) => isSliceId(p));
    if (cIdx !== -1 && sIdx !== -1 && cIdx < sIdx) {
      return 'cucumber_under_bread';
    }
  }

  // Check failed obstacle steps
  for (const r of results) {
    if (!r.ok && r.obstaclePropId === 'bread_packet' && !stateBefore.bread_packet.isOpen) {
      return 'sealed_bread_blocked';
    }
    if (!r.ok && r.obstaclePropId === 'butter_tub' && !stateBefore.butter_tub.isOpen) {
      return 'sealed_butter_question';
    }
  }

  return undefined;
}

export function topicForMisunderstanding(kind: MisunderstandingKind): LessonTopic | null {
  switch (kind) {
    case 'bread_packet_on_plate':
    case 'sealed_bread_blocked':
      return 'bread';
    case 'butter_tub_on_plate':
    case 'butter_tub_on_bread':
    case 'sealed_butter_question':
      return 'butter';
    case 'cucumber_under_bread':
      return 'cucumber';
    case 'spreader_on_plate':
      return 'utensil';
    default:
      return null;
  }
}

export function serializeSceneForLLM(state: SceneState): string {
  const plateDesc = PLATE_SLOTS.map((slot) => {
    const items = state.stacks[slot].map((id) => {
      if (isSliceId(id)) {
        return `${id}(hasButter:${state.slices[id].hasButter})`;
      }
      return id;
    });
    return `${slot}: [${items.join(', ')}]`;
  }).join('; ');

  return JSON.stringify({
    layout: state.layout,
    holding: state.holding,
    bread_packet: {
      isOpen: state.bread_packet.isOpen,
      location: state.bread_packet.location,
      slicesInside: state.bread_packet.containedSlices,
    },
    butter_tub: {
      isOpen: state.butter_tub.isOpen,
      location: state.butter_tub.location,
      butterRemaining: state.butter_tub.butterRemaining,
    },
    spreader: {
      location: state.spreader.location,
      butterOnBlade: state.spreader.butterOnBlade,
    },
    cucumber_slice: {
      location: state.cucumber_slice.location,
    },
    plate: plateDesc,
    cutting_board: state.stacks.cutting_board,
    won: state.won,
  });
}

export function numberToWord(n: number): string {
  const words = [
    'Zero',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
    'Twenty',
  ];
  return words[n] ?? String(n);
}
