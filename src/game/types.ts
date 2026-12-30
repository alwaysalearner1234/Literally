export type PropId =
  | 'bread_packet'
  | 'slice_1'
  | 'slice_2'
  | 'slice_3'
  | 'slice_4'
  | 'butter_tub'
  | 'spreader'
  | 'cucumber_slice';

export type SliceId = 'slice_1' | 'slice_2' | 'slice_3' | 'slice_4';

export type ContainerId = 'bread_packet' | 'butter_tub';

export type SlotId =
  | 'plate_left'
  | 'plate_center'
  | 'plate_right'
  | 'cutting_board'
  | 'bread_home'
  | 'butter_home'
  | 'spreader_home'
  | 'counter_front';

export type SurfaceTarget = SlotId | SliceId | PropId | 'plate';

export type LayoutVariant = 'normal' | 'scrambled';

export type GameMode = 'my_alien' | 'fresh_arrival';

export type AlienEmotion =
  | 'idle'
  | 'curious'
  | 'working'
  | 'proud'
  | 'confused'
  | 'tapping'
  | 'pointing'
  | 'celebrating';

export type LessonTopic = 'bread' | 'butter' | 'cucumber' | 'utensil';

export type MisunderstandingKind =
  | 'bread_packet_on_plate'
  | 'sealed_bread_blocked'
  | 'butter_tub_on_plate'
  | 'butter_tub_on_bread'
  | 'sealed_butter_question'
  | 'spreader_on_plate'
  | 'cucumber_under_bread'
  | 'ambiguous_target'
  | 'missing_object';

export interface BreadPacketState {
  id: 'bread_packet';
  isOpen: boolean;
  containedSlices: SliceId[];
  location: SlotId | 'hand';
}

export interface SliceState {
  id: SliceId;
  inPacket: boolean;
  hasButter: boolean;
  location: SlotId | 'hand' | 'packet';
}

export interface ButterTubState {
  id: 'butter_tub';
  isOpen: boolean;
  butterRemaining: number;
  location: SlotId | 'hand';
}

export interface SpreaderState {
  id: 'spreader';
  butterOnBlade: boolean;
  location: SlotId | 'hand';
}

export interface CucumberState {
  id: 'cucumber_slice';
  location: SlotId | 'hand';
}

export interface SceneState {
  layout: LayoutVariant;
  bread_packet: BreadPacketState;
  slices: Record<SliceId, SliceState>;
  butter_tub: ButterTubState;
  spreader: SpreaderState;
  cucumber_slice: CucumberState;
  /** Ordered bottom -> top stacks for every slot on the counter/plate/board */
  stacks: Record<SlotId, PropId[]>;
  holding: PropId | null;
  won: boolean;
}

export type SceneAction =
  | { type: 'OPEN'; target: ContainerId }
  | { type: 'CLOSE'; target: ContainerId }
  | { type: 'TAKE'; item: SliceId; from: 'bread_packet' }
  | { type: 'PICK_UP'; item: PropId }
  | { type: 'PLACE'; item: PropId; on: SurfaceTarget }
  | { type: 'SCOOP_BUTTER' }
  | { type: 'SPREAD_BUTTER'; on: SurfaceTarget }
  | { type: 'PUT_DOWN'; item: PropId }
  | { type: 'ASK_CLARIFICATION'; question: string };

export interface ActionStepResult {
  action: SceneAction;
  ok: boolean;
  label: string;
  message: string;
  nextState: SceneState;
  emotion: AlienEmotion;
  obstaclePropId?: PropId | 'plate' | 'cutting_board' | null;
  highlightPropId?: PropId | 'plate' | 'cutting_board' | null;
  tapLid?: boolean;
  sound?: 'wood' | 'crinkle' | 'pop' | 'spread' | 'pickup' | 'boop' | 'tap' | 'win';
}

export interface Lesson {
  id: string;
  number: string;
  topic: LessonTopic;
  title: string;
  rule: string;
  confirmedAt: string;
}

export interface TurnLog {
  id: string;
  turnNumber: number;
  instruction: string;
  source: 'gemini' | 'demo';
  actions: SceneAction[];
  stepResults: ActionStepResult[];
  snapshotBefore: SceneState;
  snapshotAfter: SceneState;
  alienLine: string;
  emotion: AlienEmotion;
  misunderstandingKind?: MisunderstandingKind;
  correctedTopic?: LessonTopic;
  hadObstacle: boolean;
  obstacleMessage?: string;
  timestamp: number;
}

export interface InterpreterResponse {
  source: 'gemini' | 'demo';
  actions: SceneAction[];
  alienLine: string;
  emotion: AlienEmotion;
  highlightTargets?: (PropId | 'plate' | 'cutting_board')[];
  tapLid?: boolean;
  misunderstandingKind?: MisunderstandingKind;
  error?: string;
}
