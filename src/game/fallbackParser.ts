import type {
  InterpreterResponse,
  Lesson,
  LessonTopic,
  SceneAction,
  SceneState,
  SliceId,
} from './types.ts';
import { PLATE_SLOTS, findPropSlot, getSlicesOnPlate, isSliceId } from './sceneEngine.ts';

function hasLesson(lessons: Lesson[], topic: LessonTopic): boolean {
  return lessons.some((l) => l.topic === topic);
}

function nextSliceInPacket(state: SceneState): SliceId | null {
  return state.bread_packet.containedSlices[0] ?? null;
}

function firstUnbutteredSliceOnPlate(state: SceneState): SliceId | null {
  const slices = getSlicesOnPlate(state);
  return slices.find((s) => !state.slices[s].hasButter) ?? slices[0] ?? null;
}

function slotWithSlices(state: SceneState) {
  for (const slot of PLATE_SLOTS) {
    if (state.stacks[slot].some((p) => isSliceId(p))) {
      return slot;
    }
  }
  return 'plate_center' as const;
}

function putDownIfHolding(state: SceneState, except?: string): SceneAction[] {
  if (state.holding && state.holding !== except) {
    return [{ type: 'PUT_DOWN', item: state.holding }];
  }
  return [];
}

/**
 * Built-in deterministic interpreter used in Demo Mode when no Gemini API key is configured.
 * Supports the full 7-turn sandwich walkthrough, literal misunderstandings,
 * fairness rules, direct overrides, lesson application, and natural phrasings.
 */
export function runFallbackInterpreter(
  rawInstruction: string,
  state: SceneState,
  lessons: Lesson[],
): InterpreterResponse {
  const text = rawInstruction.trim().toLowerCase();

  if (!text) {
    return {
      source: 'demo',
      actions: [{ type: 'ASK_CLARIFICATION', question: 'What should I do with the kitchen things?' }],
      alienLine: 'What should I do with the kitchen things?',
      emotion: 'curious',
    };
  }

  // 1. Fairness rule: Missing objects not in the kitchen
  const missingMatch = text.match(
    /\b(cheese|tomato|lettuce|ham|bacon|egg|toast|toaster|jam|jelly|mayo|mustard|salt|pepper|onion|avocado|fork|spoon|plate two|second plate|microwave|fridge)\b/,
  );
  if (missingMatch) {
    const missing = missingMatch[1];
    return {
      source: 'demo',
      actions: [
        {
          type: 'ASK_CLARIFICATION',
          question: `I scanned the counter and found no ${missing}. I only have a bread packet, a butter tub, a spreader, a cucumber slice, and one plate.`,
        },
      ],
      alienLine: `No ${missing} on this planet's counter! I only have bread, butter, a spreader, cucumber, and a plate.`,
      emotion: 'pointing',
      highlightTargets: ['bread_packet', 'butter_tub', 'spreader', 'cucumber_slice', 'plate'],
      misunderstandingKind: 'missing_object',
    };
  }

  // 2. Fairness rule: Ambiguous pronoun instruction ("put it there")
  if (
    /^(put|place|set|move)\s+(it|that|this)\s+(there|here|down there|over there)\.?$/.test(text) ||
    text === 'put it there'
  ) {
    return {
      source: 'demo',
      actions: [{ type: 'ASK_CLARIFICATION', question: 'The plate or the board?' }],
      alienLine: 'Wait — where is "there"? The plate or the cutting board?',
      emotion: 'curious',
      highlightTargets: ['plate', 'cutting_board'],
      misunderstandingKind: 'ambiguous_target',
    };
  }

  // 3. Direct Override: explicitly moving the bread packet or bag off/on the plate
  const mentionsPacketExplicitly = /\b(packet|bag|package|plastic|wrapper)\b/.test(text);
  const mentionsTubExplicitly = /\b(tub|container|jar|box)\b/.test(text);
  const wantsOffPlate = /\b(off|remove|take off|back|move.*counter|put.*back|away)\b/.test(text);

  if (mentionsPacketExplicitly && wantsOffPlate && !/\b(slice|slices|open|unseal|cut)\b/.test(text)) {
    const actions: SceneAction[] = [
      ...putDownIfHolding(state, 'bread_packet'),
      ...(state.holding === 'bread_packet' ? [] : [{ type: 'PICK_UP' as const, item: 'bread_packet' as const }]),
      { type: 'PUT_DOWN', item: 'bread_packet' },
    ];
    return {
      source: 'demo',
      actions,
      alienLine: 'Right away! Moving the whole bread packet back off the plate.',
      emotion: 'working',
    };
  }

  if (mentionsTubExplicitly && wantsOffPlate && !/\b(open|lid|unseal|scoop|spread)\b/.test(text)) {
    const actions: SceneAction[] = [
      ...putDownIfHolding(state, 'butter_tub'),
      ...(state.holding === 'butter_tub' ? [] : [{ type: 'PICK_UP' as const, item: 'butter_tub' as const }]),
      { type: 'PUT_DOWN', item: 'butter_tub' },
    ];
    return {
      source: 'demo',
      actions,
      alienLine: 'Putting the butter tub safely back on the counter.',
      emotion: 'working',
    };
  }

  // Direct command to put the packet on the plate (always overrides learned shortcuts!)
  if (
    mentionsPacketExplicitly &&
    /\b(put|place|move|set|drop)\b/.test(text) &&
    /\bplate\b/.test(text) &&
    !/\b(slice|slices|open|take.*out|from)\b/.test(text)
  ) {
    return {
      source: 'demo',
      actions: [
        ...putDownIfHolding(state, 'bread_packet'),
        ...(state.holding === 'bread_packet' ? [] : [{ type: 'PICK_UP' as const, item: 'bread_packet' as const }]),
        { type: 'PLACE', item: 'bread_packet', on: 'plate_center' },
      ],
      alienLine: 'Direct order received! Placing the bread packet squarely on the plate.',
      emotion: 'proud',
      misunderstandingKind: 'bread_packet_on_plate',
    };
  }

  // Direct command to put the butter tub on plate/bread (always overrides learned shortcuts!)
  if (
    mentionsTubExplicitly &&
    /\b(put|place|move|set|drop)\b/.test(text) &&
    /\b(plate|bread|slice)\b/.test(text) &&
    !/\b(open|lid|scoop|spread)\b/.test(text)
  ) {
    const target = /\b(bread|slice)\b/.test(text) ? slotWithSlices(state) : 'plate_center';
    return {
      source: 'demo',
      actions: [
        ...putDownIfHolding(state, 'butter_tub'),
        ...(state.holding === 'butter_tub' ? [] : [{ type: 'PICK_UP' as const, item: 'butter_tub' as const }]),
        { type: 'PLACE', item: 'butter_tub', on: target },
      ],
      alienLine: 'One butter tub, placed exactly as instructed.',
      emotion: 'proud',
      misunderstandingKind: /\b(bread|slice)\b/.test(text) ? 'butter_tub_on_bread' : 'butter_tub_on_plate',
    };
  }

  // 4. Close container commands
  if (/\bclose\b|\bseal\b|\bshut\b/.test(text)) {
    if (/\bbread|bag|packet\b/.test(text)) {
      return {
        source: 'demo',
        actions: [{ type: 'CLOSE', target: 'bread_packet' }],
        alienLine: 'Sealing the bread packet back up.',
        emotion: 'working',
      };
    }
    if (/\bbutter|tub|lid\b/.test(text)) {
      return {
        source: 'demo',
        actions: [{ type: 'CLOSE', target: 'butter_tub' }],
        alienLine: 'Putting the lid back on the butter tub.',
        emotion: 'working',
      };
    }
  }

  // 5. Complete sandwich instruction ("make a buttered cucumber sandwich" / "make lunch")
  if (
    /\b(make|build|assemble)\b/.test(text) &&
    /\b(sandwich|lunch)\b/.test(text)
  ) {
    if (hasLesson(lessons, 'bread') && hasLesson(lessons, 'butter')) {
      const actions: SceneAction[] = [...putDownIfHolding(state)];
      const packetOnPlate = PLATE_SLOTS.some((s) => state.stacks[s].includes('bread_packet'));
      if (packetOnPlate) {
        actions.push({ type: 'PICK_UP', item: 'bread_packet' });
        actions.push({ type: 'PUT_DOWN', item: 'bread_packet' });
      }
      const s1 = state.bread_packet.containedSlices[0] ?? 'slice_1';
      const s2 = state.bread_packet.containedSlices[1] ?? 'slice_2';
      if (!state.bread_packet.isOpen) actions.push({ type: 'OPEN', target: 'bread_packet' });
      if (getSlicesOnPlate(state).length === 0) {
        actions.push({ type: 'TAKE', item: s1, from: 'bread_packet' });
        actions.push({ type: 'PLACE', item: s1, on: 'plate_center' });
      }
      const targetSlice = firstUnbutteredSliceOnPlate(state) ?? s1;
      if (!state.butter_tub.isOpen) actions.push({ type: 'OPEN', target: 'butter_tub' });
      actions.push({ type: 'PICK_UP', item: 'spreader' });
      actions.push({ type: 'SCOOP_BUTTER' });
      actions.push({ type: 'SPREAD_BUTTER', on: targetSlice });
      actions.push({ type: 'PUT_DOWN', item: 'spreader' });
      actions.push({ type: 'PICK_UP', item: 'cucumber_slice' });
      actions.push({ type: 'PLACE', item: 'cucumber_slice', on: targetSlice });
      actions.push({ type: 'TAKE', item: s2, from: 'bread_packet' });
      actions.push({ type: 'PLACE', item: s2, on: 'cucumber_slice' });
      return {
        source: 'demo',
        actions,
        alienLine: 'Checking my Things Humans Do notebook... one proper cucumber sandwich coming right up!',
        emotion: 'working',
      };
    }
    return {
      source: 'demo',
      actions: [
        {
          type: 'ASK_CLARIFICATION',
          question: 'I would love to! Which step should I start with first — the bread, the butter, or the cucumber?',
        },
      ],
      alienLine: 'I want to make lunch too! Tell me the first step — bread, butter, or cucumber?',
      emotion: 'curious',
    };
  }

  // 6. Put spreader down / clear utensils off plate
  if (
    /\b(spreader|knife|utensil|tool)\b/.test(text) &&
    /\b(down|counter|away|off|put back|remove|clean|leave)\b/.test(text)
  ) {
    if (state.holding === 'spreader') {
      return {
        source: 'demo',
        actions: [{ type: 'PUT_DOWN', item: 'spreader' }],
        alienLine: 'Setting the spreader neatly back on the counter.',
        emotion: 'idle',
      };
    }
    return {
      source: 'demo',
      actions: [
        ...putDownIfHolding(state, 'spreader'),
        { type: 'PICK_UP', item: 'spreader' },
        { type: 'PUT_DOWN', item: 'spreader' },
      ],
      alienLine: 'Oops — utensils go on the counter, not in lunch!',
      emotion: 'working',
    };
  }

  // 7. Put cucumber slice on bread/plate
  if (/\bcucumber\b/.test(text)) {
    const platesSlices = getSlicesOnPlate(state);
    const wantsTopSliceToo = /\b(and|then)\b.*\b(slice|bread|top)\b/.test(text);
    const wantsUnder = /\bunder|below|beneath\b/.test(text);
    const onTarget = wantsUnder
      ? 'plate_center'
      : platesSlices.length > 0
        ? platesSlices[platesSlices.length - 1]
        : 'plate_center';

    const actions: SceneAction[] = [
      ...putDownIfHolding(state, 'cucumber_slice'),
      ...(state.holding === 'cucumber_slice'
        ? []
        : [{ type: 'PICK_UP' as const, item: 'cucumber_slice' as const }]),
      { type: 'PLACE', item: 'cucumber_slice', on: onTarget },
    ];

    if (wantsTopSliceToo) {
      const nextSlice = nextSliceInPacket(state);
      if (nextSlice) {
        if (!state.bread_packet.isOpen) actions.push({ type: 'OPEN', target: 'bread_packet' });
        actions.push({ type: 'TAKE', item: nextSlice, from: 'bread_packet' });
        actions.push({ type: 'PLACE', item: nextSlice, on: 'cucumber_slice' });
      }
    }

    const line =
      platesSlices.length > 0
        ? wantsUnder
          ? 'Sliding cucumber underneath... humans are mysterious.'
          : 'Ooh, crisp green wheel placed neatly on the bread!'
        : 'One cucumber slice placed squarely on the plate!';

    return {
      source: 'demo',
      actions,
      alienLine: line,
      emotion: wantsUnder ? 'proud' : 'working',
      misunderstandingKind: wantsUnder ? 'cucumber_under_bread' : undefined,
    };
  }

  // 8. Open butter tub explicitly (only if not also asking to spread or scoop)
  if (
    /\bopen\b|\bunseal\b|\btake.*lid\b|\bremove.*lid\b|\blid off\b/.test(text) &&
    /\bbutter|tub|lid\b/.test(text) &&
    !/\b(spread|scoop|smear|brush)\b/.test(text)
  ) {
    return {
      source: 'demo',
      actions: [{ type: 'OPEN', target: 'butter_tub' }],
      alienLine: 'Pop! Hello, smooth yellow slab.',
      emotion: 'working',
    };
  }

  // 9. Open bread packet explicitly
  if (
    (/\bopen\b|\bunseal\b|\bunwrap\b|\buntie\b/.test(text) && /\bbread|bag|packet|package\b/.test(text)) ||
    text === 'open it'
  ) {
    const target =
      text === 'open it' && state.bread_packet.isOpen && !state.butter_tub.isOpen
        ? 'butter_tub'
        : 'bread_packet';
    const wantsSlice = /\b(take|get|put|place|slice|slices)\b/.test(text);
    const actions: SceneAction[] = [{ type: 'OPEN', target }];

    if (target === 'bread_packet' && wantsSlice) {
      const wantTwo = /\b(two|2|both|second)\b/.test(text);
      const count = wantTwo ? 2 : 1;
      const available = state.bread_packet.containedSlices.slice(0, count);
      const cleanUpPacket = PLATE_SLOTS.some((s) => state.stacks[s].includes('bread_packet'));
      if (cleanUpPacket) {
        actions.push(...putDownIfHolding(state, 'bread_packet'));
        actions.push({ type: 'PICK_UP', item: 'bread_packet' });
        actions.push({ type: 'PUT_DOWN', item: 'bread_packet' });
      } else {
        actions.push(...putDownIfHolding(state));
      }
      const existingSlices = getSlicesOnPlate(state);
      for (const sid of available) {
        actions.push({ type: 'TAKE', item: sid, from: 'bread_packet' });
        if (existingSlices.length > 0 && state.slices[existingSlices[0]].hasButter && /\btop|on\b/.test(text)) {
          actions.push({ type: 'PLACE', item: sid, on: 'cucumber_slice' });
        } else {
          actions.push({ type: 'PLACE', item: sid, on: 'plate_center' });
        }
      }
    }

    return {
      source: 'demo',
      actions,
      alienLine:
        target === 'bread_packet'
          ? wantsSlice
            ? 'Opening the packet and taking out real bread slices!'
            : 'Ah! So the soft squares live *inside* the noisy plastic!'
          : 'Pop! Butter lid removed.',
      emotion: 'working',
    };
  }

  // 10. Butter actions ("put butter on the bread", "spread the butter", "scoop butter", etc.)
  const mentionsButter = /\bbutter\b/.test(text);
  const mentionsSpread = /\bspread|smear|brush|butter\b/.test(text);
  const mentionsScoop = /\bscoop|dip|get some butter\b/.test(text);

  if (mentionsButter || mentionsSpread || mentionsScoop) {
    const butterLearned = hasLesson(lessons, 'butter');
    const explicitSpreaderSteps =
      /\b(spreader|knife|scoop|utensil)\b/.test(text) ||
      (/\bopen\b/.test(text) && /\bbutter|tub\b/.test(text));
    const spreadOnly = /\bspread\b/.test(text) && !/\bopen\b|\bscoop\b/.test(text) && !butterLearned;

    // Fairness rule: if player says "spread the butter" while butter_tub is sealed (and no lesson exists)
    if (spreadOnly && !state.butter_tub.isOpen && !explicitSpreaderSteps) {
      return {
        source: 'demo',
        actions: [
          {
            type: 'ASK_CLARIFICATION',
            question: 'The butter tub is sealed shut! How should I reach the butter inside?',
          },
        ],
        alienLine: '*tap tap* This butter box is sealed! How do I get the butter out?',
        emotion: 'tapping',
        highlightTargets: ['butter_tub'],
        tapLid: true,
        misunderstandingKind: 'sealed_butter_question',
      };
    }

    // Literal comedy rule: "put butter on the bread" with NO lesson and NO explicit spreader/scoop instruction
    if (
      /\b(put|place|drop|set)\b/.test(text) &&
      /\bbutter\b/.test(text) &&
      !butterLearned &&
      !explicitSpreaderSteps
    ) {
      const targetSlot = getSlicesOnPlate(state).length > 0 ? slotWithSlices(state) : 'plate_center';
      return {
        source: 'demo',
        actions: [
          ...putDownIfHolding(state, 'butter_tub'),
          ...(state.holding === 'butter_tub' ? [] : [{ type: 'PICK_UP' as const, item: 'butter_tub' as const }]),
          { type: 'PLACE', item: 'butter_tub', on: targetSlot },
        ],
        alienLine: 'Butter: successfully located on top of the bread! Is this gourmet?',
        emotion: 'proud',
        misunderstandingKind:
          getSlicesOnPlate(state).length > 0 ? 'butter_tub_on_bread' : 'butter_tub_on_plate',
      };
    }

    // Proper buttering flow (either learned lesson OR explicit instruction OR tub already open)
    const actions: SceneAction[] = [];
    const targetSlice = firstUnbutteredSliceOnPlate(state);

    // Move tub off plate first if it was sitting on top of the bread
    const tubSlot = findPropSlot(state, 'butter_tub');
    if (tubSlot && PLATE_SLOTS.includes(tubSlot)) {
      actions.push(...putDownIfHolding(state, 'butter_tub'));
      actions.push({ type: 'PICK_UP', item: 'butter_tub' });
      actions.push({ type: 'PUT_DOWN', item: 'butter_tub' });
    }

    if (!state.butter_tub.isOpen && (butterLearned || /\bopen\b/.test(text))) {
      actions.push({ type: 'OPEN', target: 'butter_tub' });
    }

    if (!targetSlice) {
      if (state.butter_tub.isOpen || butterLearned || /\bopen\b/.test(text)) {
        actions.push(...putDownIfHolding(state, 'spreader'));
        if (state.holding !== 'spreader') actions.push({ type: 'PICK_UP', item: 'spreader' });
        actions.push({ type: 'SCOOP_BUTTER' });
        actions.push({ type: 'SPREAD_BUTTER', on: 'plate_center' });
        return {
          source: 'demo',
          actions,
          alienLine: 'Ready with butter — let me see if there is bread to spread it on.',
          emotion: 'working',
        };
      }
    }

    if (mentionsScoop && !/\bspread|put|on bread|on slice\b/.test(text)) {
      actions.push(...putDownIfHolding(state, 'spreader'));
      if (state.holding !== 'spreader') actions.push({ type: 'PICK_UP', item: 'spreader' });
      actions.push({ type: 'SCOOP_BUTTER' });
      return {
        source: 'demo',
        actions,
        alienLine: 'Scooping butter onto the blunt shiny paddle.',
        emotion: 'working',
      };
    }

    actions.push(...putDownIfHolding(state, 'spreader'));
    if (state.holding !== 'spreader') actions.push({ type: 'PICK_UP', item: 'spreader' });
    if (!state.spreader.butterOnBlade) actions.push({ type: 'SCOOP_BUTTER' });
    actions.push({ type: 'SPREAD_BUTTER', on: targetSlice ?? 'plate_center' });

    // Only keep spreader on plate if user literally didn't learn utensil rule & asked to leave it
    if (/\bput spreader on plate|leave spreader\b/.test(text)) {
      actions.push({ type: 'PLACE', item: 'spreader', on: 'plate_center' });
      return {
        source: 'demo',
        actions,
        alienLine: 'Leaving the shiny butter sword right inside the lunch.',
        emotion: 'proud',
        misunderstandingKind: 'spreader_on_plate',
      };
    }

    actions.push({ type: 'PUT_DOWN', item: 'spreader' });
    return {
      source: 'demo',
      actions,
      alienLine: butterLearned
        ? 'I remember the butter lesson! Open, scoop, spread, and set the spreader down.'
        : 'Smooth golden butter applied like a true Earth chef!',
      emotion: 'working',
    };
  }

  // 11. Put spreader explicitly on plate (fun literal test)
  if (/\bspreader|knife\b/.test(text) && /\bplate|sandwich|bread\b/.test(text)) {
    return {
      source: 'demo',
      actions: [
        ...putDownIfHolding(state, 'spreader'),
        { type: 'PICK_UP', item: 'spreader' },
        { type: 'PLACE', item: 'spreader', on: 'plate_center' },
      ],
      alienLine: 'Added extra metallic crunch to the plate!',
      emotion: 'proud',
      misunderstandingKind: 'spreader_on_plate',
    };
  }

  // 12. Pick up spreader
  if (/\b(pick up|grab|take|hold)\b/.test(text) && /\b(spreader|knife|paddle)\b/.test(text)) {
    return {
      source: 'demo',
      actions: [...putDownIfHolding(state, 'spreader'), { type: 'PICK_UP', item: 'spreader' }],
      alienLine: 'Got the blunt spreader ready.',
      emotion: 'working',
    };
  }

  // 13. Explicitly taking a slice out of the packet (tests partial failure if sealed!)
  if (/\bslice|slices|piece|pieces\b/.test(text) && /\bbread|packet|bag|plate|top|sandwich|cucumber\b/.test(text)) {
    const actions: SceneAction[] = [];
    const wantTwo = /\b(two|2|both|pair|couple)\b/.test(text);
    const wantTop = /\b(top|second|another|other|finish|close|on cucumber)\b/.test(text);
    const explicitTakeFromSealed = /\btake|pull|grab\b/.test(text) && /\bfrom|out of\b/.test(text) && !/\bopen\b/.test(text);
    const breadLearned = hasLesson(lessons, 'bread');

    // If bread packet is sitting on the plate, move it off first so slices have room
    const packetOnPlate = PLATE_SLOTS.some((s) => state.stacks[s].includes('bread_packet'));
    if (packetOnPlate && !explicitTakeFromSealed) {
      actions.push(...putDownIfHolding(state, 'bread_packet'));
      actions.push({ type: 'PICK_UP', item: 'bread_packet' });
      actions.push({ type: 'PUT_DOWN', item: 'bread_packet' });
    } else {
      actions.push(...putDownIfHolding(state));
    }

    // If user explicitly asks "take a slice from the bag" without opening and no lesson exists,
    // attempt TAKE directly so deterministic engine stops cleanly at the sealed obstacle!
    if (!state.bread_packet.isOpen && (breadLearned || !explicitTakeFromSealed)) {
      if (breadLearned || /\bopen\b|\bfirst\b/.test(text) || !explicitTakeFromSealed) {
        actions.push({ type: 'OPEN', target: 'bread_packet' });
      }
    }

    const slicesAvail = [...state.bread_packet.containedSlices];
    const plateSlices = getSlicesOnPlate(state);
    const cucumberOnPlate = PLATE_SLOTS.some((s) => state.stacks[s].includes('cucumber_slice'));

    const count = wantTwo ? Math.min(2, slicesAvail.length) : Math.min(1, slicesAvail.length);
    for (let i = 0; i < count; i++) {
      const sid = slicesAvail[i];
      if (!sid) break;
      actions.push({ type: 'TAKE', item: sid, from: 'bread_packet' });
      const target =
        wantTop && cucumberOnPlate
          ? 'cucumber_slice'
          : cucumberOnPlate && plateSlices.length >= 1
            ? 'cucumber_slice'
            : i === 0 && !wantTop && plateSlices.length === 0
              ? 'plate_center'
              : wantTwo && i === 1 && !cucumberOnPlate
                ? 'plate_right'
                : 'plate_center';
      actions.push({ type: 'PLACE', item: sid, on: target });
    }

    if (actions.length === 0) {
      return {
        source: 'demo',
        actions: [{ type: 'ASK_CLARIFICATION', question: 'The bread packet looks empty!' }],
        alienLine: 'I checked inside the packet — there are no more slices left!',
        emotion: 'confused',
      };
    }

    return {
      source: 'demo',
      actions,
      alienLine:
        wantTop && cucumberOnPlate
          ? 'Crowning the cucumber with a second bread slice!'
          : wantTwo
            ? 'Laying out two fresh bread slices!'
            : 'Taking a slice out of the bag and putting it on the plate.',
      emotion: 'working',
    };
  }

  // 14. Underspecified "Put the bread on the plate" (the signature Literal Comedy moment!)
  if (/\bbread\b/.test(text) && /\b(put|place|set|move|drop|plate|lunch)\b/.test(text)) {
    const breadLearned = hasLesson(lessons, 'bread');
    if (breadLearned) {
      // Proof that the alien learned!
      const actions: SceneAction[] = [...putDownIfHolding(state)];
      const packetOnPlate = PLATE_SLOTS.some((s) => state.stacks[s].includes('bread_packet'));
      if (packetOnPlate) {
        actions.push({ type: 'PICK_UP', item: 'bread_packet' });
        actions.push({ type: 'PUT_DOWN', item: 'bread_packet' });
      }
      if (!state.bread_packet.isOpen) {
        actions.push({ type: 'OPEN', target: 'bread_packet' });
      }
      const s1 = state.bread_packet.containedSlices[0];
      const s2 = state.bread_packet.containedSlices[1];
      const cucumberOnPlate = PLATE_SLOTS.some((s) => state.stacks[s].includes('cucumber_slice'));
      if (s1) {
        actions.push({ type: 'TAKE', item: s1, from: 'bread_packet' });
        actions.push({ type: 'PLACE', item: s1, on: cucumberOnPlate ? 'cucumber_slice' : 'plate_center' });
      }
      if (s2 && !cucumberOnPlate && getSlicesOnPlate(state).length === 0) {
        actions.push({ type: 'TAKE', item: s2, from: 'bread_packet' });
        actions.push({ type: 'PLACE', item: s2, on: 'plate_right' });
      }
      return {
        source: 'demo',
        actions,
        alienLine: 'Remembered Lesson 01! Opening the packet and taking out real slices automatically.',
        emotion: 'working',
      };
    }

    // No lesson yet -> LITERAL COMEDY! Put the entire sealed plastic bread bag on the plate and salute!
    return {
      source: 'demo',
      actions: [
        ...putDownIfHolding(state, 'bread_packet'),
        ...(state.holding === 'bread_packet' ? [] : [{ type: 'PICK_UP' as const, item: 'bread_packet' as const }]),
        { type: 'PLACE', item: 'bread_packet', on: 'plate_center' },
      ],
      alienLine: 'The bread is on the plate! Mission... mostly complete? *salutes proudly*',
      emotion: 'proud',
      misunderstandingKind: 'bread_packet_on_plate',
    };
  }

  // 15. General "put down"
  if (/\bput down|drop|set down\b/.test(text) && state.holding) {
    return {
      source: 'demo',
      actions: [{ type: 'PUT_DOWN', item: state.holding }],
      alienLine: 'Setting this back down.',
      emotion: 'idle',
    };
  }

  // Default polite clarification
  return {
    source: 'demo',
    actions: [
      {
        type: 'ASK_CLARIFICATION',
        question:
          'I am still learning Earth words! Could you say which item to move — the bread packet, a bread slice, the butter tub, the spreader, or the cucumber slice?',
      },
    ],
    alienLine:
      'My translator antenna is wobbling — could you name the bread, butter, spreader, or cucumber slice?',
    emotion: 'curious',
  };
}
