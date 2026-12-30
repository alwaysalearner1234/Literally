import { useState } from 'react';
import type {
  AlienEmotion,
  LayoutVariant,
  PropId,
  SceneState,
  SlotId,
} from '../game/types.ts';
import { isSliceId, propLabel } from '../game/sceneEngine.ts';
import { GoalCard } from './GoalCard.tsx';

interface Point {
  x: number;
  y: number;
}

function getSlotCoords(slot: SlotId, layout: LayoutVariant): Point {
  const scrambled = layout === 'scrambled';
  switch (slot) {
    case 'plate_left':
      return { x: 438, y: 404 };
    case 'plate_center':
      return { x: 500, y: 406 };
    case 'plate_right':
      return { x: 562, y: 404 };
    case 'cutting_board':
      return scrambled ? { x: 225, y: 398 } : { x: 765, y: 398 };
    case 'bread_home':
      return scrambled ? { x: 842, y: 388 } : { x: 158, y: 388 };
    case 'butter_home':
      return scrambled ? { x: 698, y: 430 } : { x: 300, y: 430 };
    case 'spreader_home':
      return scrambled ? { x: 148, y: 462 } : { x: 845, y: 462 };
    case 'counter_front':
      return scrambled ? { x: 625, y: 472 } : { x: 375, y: 472 };
  }
}

function propHeightOffset(id: PropId): number {
  switch (id) {
    case 'bread_packet':
      return 34;
    case 'butter_tub':
      return 28;
    case 'spreader':
      return 10;
    case 'cucumber_slice':
      return 9;
    default:
      return 14; // bread slice
  }
}

interface KitchenSceneProps {
  scene: SceneState;
  alienLine: string;
  emotion: AlienEmotion;
  lookTarget: PropId | 'plate' | 'cutting_board' | 'player';
  highlightTargets?: (PropId | 'plate' | 'cutting_board')[];
  obstacleTarget?: PropId | 'plate' | 'cutting_board' | null;
  obstacleReason?: string | null;
  tapLid?: boolean;
  flashActive?: boolean;
  isBusy?: boolean;
  isReplayMode?: boolean;
  onPropClick?: (prop: PropId | 'plate' | 'cutting_board') => void;
}

export function KitchenScene({
  scene,
  alienLine,
  emotion,
  lookTarget,
  highlightTargets = [],
  obstacleTarget,
  obstacleReason,
  tapLid,
  flashActive,
  isBusy,
  isReplayMode,
  onPropClick,
}: KitchenSceneProps) {
  const [hovered, setHovered] = useState<string | null>(null);

  const isHighlighted = (id: PropId | 'plate' | 'cutting_board') =>
    highlightTargets.includes(id) || obstacleTarget === id;

  const isObstacle = (id: PropId | 'plate' | 'cutting_board') => obstacleTarget === id;

  // Eye pupil offset based on lookTarget
  const getPupilOffset = (): { dx: number; dy: number } => {
    if (lookTarget === 'player') return { dx: 0, dy: 0 };
    if (lookTarget === 'plate') return { dx: 0, dy: 6 };
    if (lookTarget === 'cutting_board') {
      const p = getSlotCoords('cutting_board', scene.layout);
      return { dx: p.x < 500 ? -6 : 6, dy: 5 };
    }
    const loc =
      lookTarget === 'bread_packet'
        ? scene.bread_packet.location
        : lookTarget === 'butter_tub'
          ? scene.butter_tub.location
          : lookTarget === 'spreader'
            ? scene.spreader.location
            : lookTarget === 'cucumber_slice'
              ? scene.cucumber_slice.location
              : scene.slices[lookTarget].location;
    if (loc === 'hand') return { dx: 0, dy: 4 };
    if (loc === 'packet') {
      const bp = getSlotCoords(
        scene.bread_packet.location === 'hand' ? 'plate_center' : scene.bread_packet.location,
        scene.layout,
      );
      return { dx: bp.x < 500 ? -7 : 7, dy: 4 };
    }
    const pt = getSlotCoords(loc, scene.layout);
    return { dx: Math.max(-7, Math.min(7, (pt.x - 500) / 48)), dy: 5 };
  };

  const pupil = getPupilOffset();
  const boardPt = getSlotCoords('cutting_board', scene.layout);
  const breadHome = getSlotCoords('bread_home', scene.layout);
  const butterHome = getSlotCoords('butter_home', scene.layout);
  const isScrambled = scene.layout === 'scrambled';

  // Build ordered render list for all props resting on surfaces
  const renderItems: {
    id: PropId;
    x: number;
    y: number;
    zIndex: number;
  }[] = [];

  (Object.keys(scene.stacks) as SlotId[]).forEach((slot) => {
    let curY = getSlotCoords(slot, scene.layout).y;
    const baseX = getSlotCoords(slot, scene.layout).x;
    scene.stacks[slot].forEach((propId, idx) => {
      renderItems.push({
        id: propId,
        x: baseX,
        y: curY,
        zIndex: idx + (slot.startsWith('plate') ? 20 : 10),
      });
      curY -= propHeightOffset(propId);
    });
  });

  // Sort back-to-front by Y, then stack index
  renderItems.sort((a, b) => a.zIndex - b.zIndex || a.y - b.y);

  const hoverDescription = (target: PropId | 'plate' | 'cutting_board'): string => {
    if (target === 'bread_packet') {
      const count = scene.bread_packet.containedSlices.length;
      return `Bread packet (${scene.bread_packet.isOpen ? 'open' : 'sealed'} · ${count} ${count === 1 ? 'slice' : 'slices'})`;
    }
    if (target === 'butter_tub') {
      return `Butter tub (${scene.butter_tub.isOpen ? 'open' : 'closed lid'})`;
    }
    if (target === 'spreader') {
      return scene.spreader.butterOnBlade ? 'Spreader (with butter)' : 'Spreader (clean)';
    }
    if (target === 'cucumber_slice') {
      return 'Cucumber slice';
    }
    if (target === 'plate') {
      return 'Plate';
    }
    if (target === 'cutting_board') {
      return 'Cutting board';
    }
    const slice = scene.slices[target];
    return `${propLabel(target)}${slice.hasButter ? ' (buttered)' : ''}`;
  };

  // Renders an individual prop centered at local (0, 0) where y=0 is bottom contact point
  const renderPropGraphic = (id: PropId, inHand = false) => {
    const obs = isObstacle(id);
    const hl = isHighlighted(id);

    const commonWrap = (node: React.ReactNode, ringRx = 52, ringRy = 28, ringCy = -22) => (
      <g
        className={`cursor-pointer ${id === 'butter_tub' && tapLid ? 'animate-lid-tap' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          onPropClick?.(id);
        }}
        onMouseEnter={() => setHovered(hoverDescription(id))}
        onMouseLeave={() => setHovered(null)}
      >
        {(obs || hl) && (
          <ellipse
            cx="0"
            cy={ringCy}
            rx={ringRx}
            ry={ringRy}
            fill={obs ? 'rgba(220,91,68,0.14)' : 'rgba(244,198,61,0.18)'}
            stroke={obs ? '#dc5b44' : '#e0a418'}
            strokeWidth="3"
            strokeDasharray={obs ? '7 5' : '6 4'}
            className="animate-obstacle"
          />
        )}
        {node}
      </g>
    );

    if (id === 'bread_packet') {
      const open = scene.bread_packet.isOpen;
      const count = scene.bread_packet.containedSlices.length;
      return commonWrap(
        <g>
          {/* Contact shadow */}
          {!inHand && <ellipse cx="0" cy="4" rx="56" ry="13" fill="rgba(42,35,28,0.22)" />}
          {/* Back translucent bag */}
          <rect
            x="-46"
            y="-78"
            width="92"
            height="79"
            rx="16"
            fill="rgba(255,252,245,0.72)"
            stroke="#9fb3bd"
            strokeWidth="2"
          />
          {/* Visible slices stacked inside the bag */}
          {Array.from({ length: count }).map((_, i) => (
            <g key={i} transform={`translate(${(i - (count - 1) / 2) * 14}, 0)`}>
              <rect
                x="-19"
                y="-64"
                width="38"
                height="58"
                rx="9"
                fill="#b87b3e"
                stroke="#5c3a1d"
                strokeWidth="1.5"
              />
              <rect
                x="-15"
                y="-60"
                width="30"
                height="50"
                rx="7"
                fill="#f8ecd2"
              />
            </g>
          ))}
          {count === 0 && (
            <text
              x="0"
              y="-34"
              textAnchor="middle"
              fontSize="11"
              fill="#7c8f99"
              fontFamily="DM Sans, sans-serif"
            >
              Empty
            </text>
          )}
          {/* Crinkly plastic front sheen */}
          <rect
            x="-48"
            y="-78"
            width="96"
            height="79"
            rx="17"
            fill="rgba(232,244,248,0.34)"
            stroke="#8ea4b0"
            strokeWidth="2"
          />
          {/* Blue bakery band */}
          <rect x="-47" y="-44" width="94" height="22" fill="#4978a6" opacity="0.9" />
          <text
            x="0"
            y="-29"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="700"
            fill="#faf6ee"
            letterSpacing="0.06em"
            fontFamily="DM Sans, sans-serif"
          >
            BREAD
          </text>
          {/* Specular shine streaks */}
          <path d="M-34 -70 L-26 -14" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
          <path d="M26 -68 L30 -48" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.45" />
          {/* Bag neck: sealed twist-tie vs ruffled open */}
          {!open ? (
            <g>
              <path
                d="M-24 -78 L-10 -90 L-18 -104 L18 -104 L10 -90 L24 -78 Z"
                fill="rgba(232,244,248,0.78)"
                stroke="#8ea4b0"
                strokeWidth="2"
              />
              {/* Red twist-tie clip */}
              <rect x="-15" y="-92" width="30" height="7" rx="3.5" fill="#dc5b44" stroke="#8e2c1c" strokeWidth="1.2" />
            </g>
          ) : (
            <g>
              <path
                d="M-38 -78 L-44 -94 L-24 -86 L-10 -98 L8 -86 L28 -97 L42 -84 L38 -78"
                fill="rgba(232,244,248,0.58)"
                stroke="#8ea4b0"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </g>
          )}
        </g>,
        62,
        52,
        -45,
      );
    }

    if (id === 'butter_tub') {
      const open = scene.butter_tub.isOpen;
      const ratio = Math.max(0.25, scene.butter_tub.butterRemaining / 4);
      return commonWrap(
        <g>
          {!inHand && <ellipse cx="0" cy="4" rx="44" ry="11" fill="rgba(42,35,28,0.22)" />}
          {/* Lid resting beside tub when open */}
          {open && !inHand && (
            <g transform={`translate(${isScrambled ? -68 : 66}, -2)`}>
              <ellipse cx="0" cy="4" rx="34" ry="9" fill="rgba(42,35,28,0.16)" />
              <ellipse cx="0" cy="0" rx="34" ry="10" fill="#4978a6" stroke="#2c4d6e" strokeWidth="2" />
              <ellipse cx="0" cy="-2" rx="28" ry="6.5" fill="#6393c2" />
            </g>
          )}
          {/* Tub body */}
          <path
            d="M-36 -38 L36 -38 L30 0 C30 6 -30 6 -30 0 Z"
            fill="#faf6ee"
            stroke="#5c4c3d"
            strokeWidth="2"
          />
          {/* Gold label band */}
          <path d="M-34 -27 L34 -27 L32 -10 L-32 -10 Z" fill="#f4c63d" opacity="0.92" />
          <text
            x="0"
            y="-15"
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="700"
            fill="#4d3808"
            letterSpacing="0.06em"
            fontFamily="DM Sans, sans-serif"
          >
            BUTTER
          </text>
          {/* Open interior showing glossy butter */}
          {open ? (
            <g>
              <ellipse cx="0" cy="-38" rx="36" ry="11" fill="#ebe3d2" stroke="#5c4c3d" strokeWidth="2" />
              <ellipse
                cx="0"
                cy="-37"
                rx={29 * Math.min(1, ratio + 0.2)}
                ry="7.5"
                fill="#f6ce4d"
                stroke="#cfa01d"
                strokeWidth="1.2"
              />
              <path
                d="M-14 -38 C-6 -42 6 -34 15 -38"
                fill="none"
                stroke="#fff3b8"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </g>
          ) : (
            <g className={tapLid ? 'animate-lid-tap' : ''}>
              <ellipse cx="0" cy="-40" rx="39" ry="11.5" fill="#4978a6" stroke="#2c4d6e" strokeWidth="2" />
              <ellipse cx="0" cy="-42" rx="32" ry="7.8" fill="#6898c6" />
              <ellipse cx="-10" cy="-44" rx="10" ry="2.2" fill="#9bc0e0" opacity="0.7" />
            </g>
          )}
        </g>,
        50,
        36,
        -24,
      );
    }

    if (id === 'spreader') {
      const hasButter = scene.spreader.butterOnBlade;
      return commonWrap(
        <g transform={inHand ? 'rotate(-24)' : 'rotate(-16)'}>
          {!inHand && <ellipse cx="2" cy="5" rx="54" ry="8" fill="rgba(42,35,28,0.18)" />}
          {/* Blunt steel blade */}
          <path
            d="M-54 -4 C-54 -11 -42 -13 -8 -10 L-8 -1 C-42 3 -54 1 -54 -4 Z"
            fill="#d9e1e6"
            stroke="#5a6b75"
            strokeWidth="1.8"
          />
          <path d="M-47 -7 L-15 -7" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.75" />
          {/* Butter curl on blade tip */}
          {hasButter && (
            <g>
              <path
                d="M-52 -6 C-46 -19 -28 -19 -22 -8 C-26 -1 -46 0 -52 -6 Z"
                fill="#f6c93f"
                stroke="#c79514"
                strokeWidth="1.4"
              />
              <path d="M-44 -11 Q-35 -15 -29 -10" stroke="#fff3b8" strokeWidth="2" fill="none" strokeLinecap="round" />
            </g>
          )}
          {/* Wooden handle */}
          <rect
            x="-9"
            y="-11"
            width="60"
            height="12"
            rx="6"
            fill="#b67641"
            stroke="#57351b"
            strokeWidth="1.8"
          />
          {/* Brass rivets */}
          <circle cx="8" cy="-5" r="2.1" fill="#e5c163" stroke="#6b4e16" strokeWidth="0.7" />
          <circle cx="30" cy="-5" r="2.1" fill="#e5c163" stroke="#6b4e16" strokeWidth="0.7" />
        </g>,
        60,
        24,
        -6,
      );
    }

    if (id === 'cucumber_slice') {
      return commonWrap(
        <g>
          {!inHand && <ellipse cx="0" cy="3" rx="34" ry="9" fill="rgba(42,35,28,0.2)" />}
          {/* Thick cucumber rim */}
          <ellipse cx="0" cy="-2" rx="33" ry="13" fill="#3f8031" stroke="#234c1a" strokeWidth="1.8" />
          <ellipse cx="0" cy="-6" rx="33" ry="13" fill="#4f9640" stroke="#234c1a" strokeWidth="1.8" />
          {/* Crisp inner flesh */}
          <ellipse cx="0" cy="-6.5" rx="27" ry="9.8" fill="#d9f0c7" />
          {/* Seed core */}
          <ellipse cx="0" cy="-6.5" rx="14" ry="5" fill="#b3dc96" />
          {[
            [-7, -7],
            [-3, -9],
            [3, -9],
            [7, -7],
            [3, -4],
            [-3, -4],
          ].map(([sx, sy], i) => (
            <ellipse key={i} cx={sx} cy={sy} rx="2" ry="1" fill="#f3f9e8" />
          ))}
        </g>,
        42,
        20,
        -6,
      );
    }

    // Bread slice (slice_1 .. slice_4)
    const slice = scene.slices[id];
    return commonWrap(
      <g>
        {!inHand && <ellipse cx="0" cy="3" rx="44" ry="12" fill="rgba(42,35,28,0.2)" />}
        {/* Crust base */}
        <path
          d="M-43 -4 C-46 -22 -30 -30 0 -30 C30 -30 46 -22 43 -4 L41 2 C41 8 -41 8 -41 2 Z"
          fill="#b4753a"
          stroke="#54361d"
          strokeWidth="2"
        />
        {/* Soft inner crumb face */}
        <path
          d="M-38 -7 C-40 -21 -26 -27 0 -27 C26 -27 40 -21 38 -7 C36 2 24 4 0 4 C-24 4 -36 2 -38 -7 Z"
          fill="#f8ecd2"
        />
        {/* Subtle crumb texture */}
        <circle cx="-18" cy="-12" r="1.4" fill="#d9c49d" />
        <circle cx="14" cy="-16" r="1.2" fill="#d9c49d" />
        <circle cx="-4" cy="-3" r="1.1" fill="#d9c49d" />
        <circle cx="20" cy="-6" r="1.2" fill="#d9c49d" />
        {/* Smeared butter layer if buttered */}
        {slice.hasButter && (
          <g>
            <path
              d="M-30 -10 C-28 -21 -8 -23 12 -22 C28 -20 33 -12 29 -5 C21 0 -22 1 -30 -10 Z"
              fill="#f6c83b"
              stroke="#c99612"
              strokeWidth="1.2"
            />
            <path
              d="M-19 -14 C-10 -18 8 -18 20 -13"
              fill="none"
              stroke="#fff4bc"
              strokeWidth="2.8"
              strokeLinecap="round"
              opacity="0.85"
            />
            <path
              d="M-14 -7 C-4 -5 9 -6 18 -8"
              fill="none"
              stroke="#fff4bc"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.7"
            />
          </g>
        )}
      </g>,
      52,
      28,
      -12,
    );
  };

  // Determine hand positions based on alien emotion / holding
  const leftHandPos = scene.holding
    ? { x: 462, y: 312 }
    : emotion === 'pointing'
      ? { x: 392, y: 316 }
      : { x: 422, y: 296 };
  const rightHandPos = scene.holding
    ? { x: 538, y: 312 }
    : emotion === 'proud'
      ? { x: 562, y: 178 } // salute!
      : emotion === 'tapping'
        ? { x: isScrambled ? 660 : 340, y: 355 }
        : { x: 578, y: 296 };

  return (
    <div className="relative w-full max-w-[1040px] mx-auto select-none">
      {/* Mobile speech bubble + mini goal strip above stage so alien is never covered */}
      <div className="sm:hidden flex items-start justify-between gap-2.5 mb-2.5">
        <div
          className="flex-1 min-w-0 bg-cream/95 border border-[#cfc2ab] rounded-2xl px-3.5 py-2.5 shadow-[0_4px_12px_rgba(42,35,28,0.08)]"
          key={`mobile-${alienLine}`}
        >
          <p className="text-[13px] leading-snug text-ink font-medium">
            {isBusy ? 'Thinking about what you said…' : alienLine}
          </p>
        </div>
        <div className="shrink-0">
          <GoalCard won={scene.won} compact />
        </div>
      </div>

      {/* Main rounded stage container */}
      <div className="relative w-full overflow-hidden rounded-2xl border border-[#cfc4b1] shadow-[0_14px_38px_rgba(42,35,28,0.14)] bg-[#e2ebe3]">
        {/* Always-visible Goal Corner Card (desktop/tablet inside corner) */}
        <div className="hidden sm:block absolute top-3 right-3 z-30">
          <GoalCard won={scene.won} />
        </div>

        {/* Replay mode pill (only active during replay playback) */}
        {isReplayMode && (
          <div className="absolute top-3 left-3 z-30 bg-ink/85 text-cream px-3 py-1 rounded-full text-xs font-medium tracking-wide">
            Replaying session · 0 API calls
          </div>
        )}

        {/* Kitchen SVG Stage */}
        <svg
          viewBox="0 0 1000 540"
          className="block w-full h-auto"
          role="img"
          aria-label="Tiny alien in a kitchen counter scene making a buttered cucumber sandwich"
        >
          <defs>
            <linearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#dde8df" />
              <stop offset="100%" stopColor="#cfddd1" />
            </linearGradient>
            <linearGradient id="counterTopGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#dfb280" />
              <stop offset="60%" stopColor="#d19d68" />
              <stop offset="100%" stopColor="#c48e57" />
            </linearGradient>
            <linearGradient id="counterFrontGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#a97543" />
              <stop offset="100%" stopColor="#8c5e33" />
            </linearGradient>
            <linearGradient id="sunBeam" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fff9e2" stopOpacity="0.46" />
              <stop offset="100%" stopColor="#fff9e2" stopOpacity="0" />
            </linearGradient>
            <pattern id="tilePattern" width="48" height="48" patternUnits="userSpaceOnUse">
              <rect width="48" height="48" fill="none" stroke="#bccbc0" strokeWidth="1" />
            </pattern>
            <pattern id="gingham" width="16" height="16" patternUnits="userSpaceOnUse">
              <rect width="16" height="16" fill="#4978a6" />
              <rect width="8" height="16" fill="#5e8db9" opacity="0.55" />
              <rect width="16" height="8" fill="#5e8db9" opacity="0.55" />
              <rect width="8" height="8" fill="#37628c" opacity="0.4" />
            </pattern>
          </defs>

          {/* Back wall + subtle tile grid */}
          <rect x="0" y="0" width="1000" height="295" fill="url(#wallGrad)" />
          <rect x="0" y="0" width="1000" height="295" fill="url(#tilePattern)" />

          {/* Sunny kitchen window on far left */}
          <g transform="translate(36, 30)">
            <rect x="0" y="0" width="142" height="154" rx="10" fill="#fbf5e6" stroke="#b9c6bc" strokeWidth="5" />
            <rect x="10" y="10" width="56" height="62" rx="4" fill="#d9eef5" />
            <rect x="76" y="10" width="56" height="62" rx="4" fill="#d9eef5" />
            <rect x="10" y="82" width="56" height="62" rx="4" fill="#e8f3f7" />
            <rect x="76" y="82" width="56" height="62" rx="4" fill="#e8f3f7" />
            {/* Tiny potted plant on windowsill */}
            <path d="M22 146 L42 146 L39 124 L25 124 Z" fill="#c97455" stroke="#6b3826" strokeWidth="1.4" />
            <path d="M32 124 C22 108 18 98 28 106 C30 92 38 98 34 114 C44 102 48 112 36 124" fill="#57a147" stroke="#2d5f23" strokeWidth="1.2" />
            <rect x="-8" y="148" width="158" height="12" rx="4" fill="#efe6d4" stroke="#b8ab96" strokeWidth="2" />
          </g>

          {/* Soft sunlight beam */}
          <polygon points="40,35 180,35 610,490 250,490" fill="url(#sunBeam)" pointerEvents="none" />

          {/* Subtle wall shelf on left-mid behind alien */}
          <g transform="translate(222, 165)" opacity="0.9">
            <rect x="0" y="28" width="92" height="9" rx="3" fill="#c49464" stroke="#7d5936" strokeWidth="1.5" />
            <rect x="14" y="2" width="24" height="26" rx="5" fill="#faf6ee" stroke="#9e8f7e" strokeWidth="1.5" />
            <rect x="48" y="9" width="26" height="19" rx="4" fill="#e69e82" stroke="#854b35" strokeWidth="1.5" />
          </g>

          {/* ALIEN CHARACTER peeking over the counter */}
          <g className={emotion === 'celebrating' ? 'animate-celebrate-hop' : 'animate-gentle-float'}>
            {/* Arms behind hands */}
            <path
              d={`M438 242 Q408 265 ${leftHandPos.x} ${leftHandPos.y}`}
              fill="none"
              stroke="#3a9e69"
              strokeWidth="19"
              strokeLinecap="round"
            />
            <path
              d={`M562 242 Q595 255 ${rightHandPos.x} ${rightHandPos.y}`}
              fill="none"
              stroke="#3a9e69"
              strokeWidth="19"
              strokeLinecap="round"
            />

            {/* Torso + oversized kitchen apron */}
            <g transform="translate(500, 266)">
              {/* Mint body */}
              <ellipse cx="0" cy="-22" rx="64" ry="44" fill="#46b57a" stroke="#245d3f" strokeWidth="2.4" />
              {/* Apron shoulder straps */}
              <path d="M-36 -56 L-28 -26" stroke="#365c82" strokeWidth="8" strokeLinecap="round" />
              <path d="M36 -56 L28 -26" stroke="#365c82" strokeWidth="8" strokeLinecap="round" />
              {/* Apron bib */}
              <path
                d="M-36 -38 L36 -38 L46 28 L-46 28 Z"
                fill="url(#gingham)"
                stroke="#253f59"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              {/* Apron pocket with scribbled card peeking out */}
              <rect x="-15" y="-12" width="30" height="22" rx="4" fill="#faf6ee" opacity="0.22" stroke="#faf6ee" strokeWidth="1.5" />
              <rect x="-7" y="-20" width="16" height="12" rx="2" fill="#fbf3df" stroke="#85755e" strokeWidth="1" transform="rotate(6)" />
            </g>

            {/* Head & Antennae */}
            <g
              transform={
                emotion === 'curious'
                  ? 'translate(500, 172) rotate(-6)'
                  : emotion === 'proud'
                    ? 'translate(500, 169) rotate(3)'
                    : 'translate(500, 172)'
              }
            >
              {/* Left antenna */}
              <g transform="translate(-32, -52)">
                <g className={emotion === 'confused' ? 'animate-antenna-droop' : 'animate-antenna'}>
                  <path d="M0 0 Q-10 -22 -18 -34" fill="none" stroke="#2d8a58" strokeWidth="5" strokeLinecap="round" />
                  <circle cx="-19" cy="-37" r="9" fill={emotion === 'celebrating' ? '#f6c93f' : '#8ef0b2'} stroke="#245d3f" strokeWidth="2" />
                </g>
              </g>
              {/* Right antenna */}
              <g transform="translate(32, -52)">
                <g className={emotion === 'confused' ? 'animate-antenna-droop' : 'animate-antenna'}>
                  <path d="M0 0 Q10 -22 18 -34" fill="none" stroke="#2d8a58" strokeWidth="5" strokeLinecap="round" />
                  <circle cx="19" cy="-37" r="9" fill={emotion === 'celebrating' ? '#f6c93f' : '#8ef0b2'} stroke="#245d3f" strokeWidth="2" />
                </g>
              </g>

              {/* Main round head */}
              <ellipse cx="0" cy="0" rx="68" ry="56" fill="#46b57a" stroke="#245d3f" strokeWidth="2.6" />
              {/* Soft forehead highlight */}
              <ellipse cx="-22" cy="-28" rx="18" ry="9" fill="#77d6a1" opacity="0.55" transform="rotate(-18 -22 -28)" />
              {/* Rosy cheek dots */}
              <ellipse cx="-41" cy="14" rx="9" ry="5.5" fill="#e79c8e" opacity="0.48" />
              <ellipse cx="41" cy="14" rx="9" ry="5.5" fill="#e79c8e" opacity="0.48" />

              {/* Expressive glossy eyes */}
              <g className="animate-blink">
                <circle cx="-24" cy="-4" r="16" fill="#faf6ee" stroke="#245d3f" strokeWidth="2.2" />
                <circle cx="24" cy="-4" r="16" fill="#faf6ee" stroke="#245d3f" strokeWidth="2.2" />
                <g className="alien-eye-transition" transform={`translate(${pupil.dx}, ${pupil.dy})`}>
                  <circle cx="-24" cy="-4" r="7.5" fill="#1e2421" />
                  <circle cx="24" cy="-4" r="7.5" fill="#1e2421" />
                  <circle cx="-27" cy="-7" r="2.7" fill="#ffffff" />
                  <circle cx="21" cy="-7" r="2.7" fill="#ffffff" />
                </g>
              </g>

              {/* Mouth */}
              {emotion === 'proud' && (
                <path d="M-16 20 Q0 34 16 20" fill="none" stroke="#1f4d34" strokeWidth="3.2" strokeLinecap="round" />
              )}
              {emotion === 'celebrating' && (
                <path d="M-20 18 Q0 38 20 18 Z" fill="#1f4d34" stroke="#1f4d34" strokeWidth="2" />
              )}
              {(emotion === 'idle' || emotion === 'working' || emotion === 'pointing') && (
                <path d="M-12 22 Q0 30 12 22" fill="none" stroke="#1f4d34" strokeWidth="2.8" strokeLinecap="round" />
              )}
              {emotion === 'curious' && (
                <ellipse cx="0" cy="24" rx="6.5" ry="7" fill="#1f4d34" />
              )}
              {emotion === 'tapping' && (
                <path d="M-10 24 L10 24" stroke="#1f4d34" strokeWidth="2.8" strokeLinecap="round" />
              )}
              {emotion === 'confused' && (
                <path d="M-14 25 Q-7 19 0 25 Q7 31 14 25" fill="none" stroke="#1f4d34" strokeWidth="2.8" strokeLinecap="round" />
              )}

              {/* Question mark above head when confused */}
              {emotion === 'confused' && (
                <text
                  x="76"
                  y="-38"
                  fontFamily="Fraunces, serif"
                  fontWeight="700"
                  fontSize="36"
                  fill="#dc5b44"
                >
                  ?
                </text>
              )}

              {/* Paper Chef's Hat awarded on WIN! */}
              {scene.won && (
                <g transform="translate(0, -52) rotate(-5)">
                  <path
                    d="M-38 4 C-56 -24 -32 -48 -14 -40 C-8 -60 22 -58 22 -38 C44 -46 56 -16 38 4 Z"
                    fill="#fffdf8"
                    stroke="#b5a68e"
                    strokeWidth="2.4"
                  />
                  <rect x="-36" y="0" width="72" height="16" rx="4" fill="#f7f1e3" stroke="#b5a68e" strokeWidth="2.2" />
                  <path d="M-18 -2 L-16 -22 M0 -2 L0 -26 M18 -2 L16 -22" stroke="#dfd4c0" strokeWidth="1.8" strokeLinecap="round" />
                </g>
              )}
            </g>
          </g>

          {/* KITCHEN COUNTERTOP (Elevated slightly angled view) */}
          {/* Back trim / backsplash lip */}
          <rect x="0" y="280" width="1000" height="14" fill="#b88450" stroke="#7d5630" strokeWidth="1.5" />
          {/* Countertop surface */}
          <rect x="0" y="294" width="1000" height="202" fill="url(#counterTopGrad)" />
          {/* Butcher block plank seams */}
          {[330, 368, 408, 448, 488].map((py) => (
            <line key={py} x1="0" y1={py} x2="1000" y2={py} stroke="#b8834d" strokeWidth="1" opacity="0.45" />
          ))}
          {[140, 310, 520, 740, 880].map((px, i) => (
            <line
              key={px}
              x1={px}
              y1={294 + (i % 2) * 36}
              x2={px}
              y2={368 + (i % 2) * 80}
              stroke="#b8834d"
              strokeWidth="1"
              opacity="0.28"
            />
          ))}
          {/* Front bevel edge */}
          <rect x="0" y="496" width="1000" height="44" fill="url(#counterFrontGrad)" />
          <line x1="0" y1="496" x2="1000" y2="496" stroke="#f0c99d" strokeWidth="2" opacity="0.55" />

          {/* Subtle counter mat labels when scrambled so user notices the test reset */}
          {isScrambled && (
            <g opacity="0.72">
              <text x={breadHome.x} y="476" textAnchor="middle" fontSize="11" fill="#5e3e20" fontFamily="DM Sans, sans-serif">
                (moved here!)
              </text>
              <text x={butterHome.x} y="476" textAnchor="middle" fontSize="11" fill="#5e3e20" fontFamily="DM Sans, sans-serif">
                (moved here!)
              </text>
            </g>
          )}

          {/* CUTTING BOARD (stationary wooden surface on right or left when scrambled) */}
          <g
            transform={`translate(${boardPt.x}, ${boardPt.y})`}
            className="cursor-pointer prop-transition"
            onClick={() => onPropClick?.('cutting_board')}
            onMouseEnter={() => setHovered(hoverDescription('cutting_board'))}
            onMouseLeave={() => setHovered(null)}
          >
            {isHighlighted('cutting_board') && (
              <ellipse
                cx="0"
                cy="-2"
                rx="82"
                ry="38"
                fill="rgba(244,198,61,0.18)"
                stroke="#e0a418"
                strokeWidth="3"
                strokeDasharray="6 4"
                className="animate-obstacle"
              />
            )}
            <ellipse cx="0" cy="8" rx="68" ry="28" fill="rgba(42,35,28,0.22)" />
            {/* Handle */}
            <rect
              x={isScrambled ? -94 : 52}
              y="-10"
              width="42"
              height="18"
              rx="8"
              fill="#9e6d43"
              stroke="#52351c"
              strokeWidth="2"
            />
            <circle cx={isScrambled ? -78 : 78} cy="-1" r="4" fill="#d39e6a" />
            {/* Board surface */}
            <ellipse cx="0" cy="0" rx="66" ry="27" fill="#a8764a" stroke="#52351c" strokeWidth="2.2" />
            <ellipse cx="0" cy="-4" rx="64" ry="25" fill="#c39264" stroke="#634022" strokeWidth="1.5" />
          </g>

          {/* CENTER PLATE with plate_left, plate_center, plate_right slots */}
          <g
            transform="translate(500, 405)"
            className="cursor-pointer"
            onClick={() => onPropClick?.('plate')}
            onMouseEnter={() => setHovered(hoverDescription('plate'))}
            onMouseLeave={() => setHovered(null)}
          >
            {isHighlighted('plate') && (
              <ellipse
                cx="0"
                cy="2"
                rx="132"
                ry="56"
                fill="rgba(244,198,61,0.16)"
                stroke="#e0a418"
                strokeWidth="3"
                strokeDasharray="7 5"
                className="animate-obstacle"
              />
            )}
            <ellipse cx="0" cy="14" rx="122" ry="44" fill="rgba(42,35,28,0.26)" />
            <ellipse cx="0" cy="6" rx="122" ry="44" fill="#dcd2bf" stroke="#857865" strokeWidth="2.2" />
            <ellipse cx="0" cy="0" rx="120" ry="42" fill="#faf6ee" stroke="#998b76" strokeWidth="2" />
            <ellipse cx="0" cy="0" rx="88" ry="29" fill="#f3ede1" stroke="#dcd1bc" strokeWidth="1.6" />
            {/* Delicate stoneware speckles */}
            <circle cx="-68" cy="18" r="1.2" fill="#b8aa95" />
            <circle cx="72" cy="-16" r="1.4" fill="#b8aa95" />
            <circle cx="52" cy="24" r="1.1" fill="#b8aa95" />
            <circle cx="-86" cy="-8" r="1.3" fill="#b8aa95" />
          </g>

          {/* ALL RESTING PROPS (stacked cleanly back-to-front) */}
          {renderItems.map((item) => (
            <g
              key={item.id}
              className="prop-transition"
              transform={`translate(${item.x}, ${item.y})`}
            >
              {renderPropGraphic(item.id, false)}
            </g>
          ))}

          {/* HELD PROP IN ALIEN'S HANDS */}
          {scene.holding && (
            <g
              className="prop-transition"
              transform="translate(500, 326)"
            >
              {renderPropGraphic(scene.holding, true)}
            </g>
          )}

          {/* ALIEN ARTICULATED HANDS (rendered in front of held props edge) */}
          <g className="hand-transition" transform={`translate(${leftHandPos.x}, ${leftHandPos.y})`}>
            <circle cx="0" cy="0" r="13" fill="#52c788" stroke="#245d3f" strokeWidth="2.2" />
            <circle cx="-5" cy="-4" r="3" fill="#8ef0b2" opacity="0.6" />
          </g>
          <g className="hand-transition" transform={`translate(${rightHandPos.x}, ${rightHandPos.y})`}>
            <circle cx="0" cy="0" r="13" fill="#52c788" stroke="#245d3f" strokeWidth="2.2" />
            <circle cx="5" cy="-4" r="3" fill="#8ef0b2" opacity="0.6" />
          </g>

          {/* Obstacle explanation callout badge inside SVG */}
          {obstacleTarget && obstacleReason && (
            <g transform="translate(500, 519)">
              <rect
                x="-290"
                y="-15"
                width="580"
                height="28"
                rx="14"
                fill="#dc5b44"
              />
              <text
                x="0"
                y="4"
                textAnchor="middle"
                fontSize="12.5"
                fontWeight="600"
                fill="#faf6ee"
                fontFamily="DM Sans, sans-serif"
              >
                {obstacleReason.length > 78 ? `${obstacleReason.slice(0, 77)}…` : obstacleReason}
              </text>
            </g>
          )}
        </svg>

        {/* Comic-storybook Speech Bubble overlaid cleanly top-left next to alien (desktop/tablet) */}
        <div
          className="hidden sm:block absolute top-4 left-4 z-20 max-w-[330px] animate-pop-in"
          key={alienLine}
        >
          <div className="relative bg-cream/95 border border-[#cfc2ab] rounded-2xl px-4 py-3 shadow-[0_6px_16px_rgba(42,35,28,0.12)]">
            <p className="text-[14px] leading-snug text-ink font-medium">
              {isBusy ? 'Thinking about what you said…' : alienLine}
            </p>
            {/* Subtle speech tail pointing toward alien */}
            <div
              className="absolute -right-2 top-6 w-4 h-4 bg-cream border-r border-t border-[#cfc2ab] rotate-45"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Quiet hover tooltip in bottom-left corner of counter */}
        {hovered && !obstacleTarget && (
          <div className="pointer-events-none hidden sm:block absolute bottom-3 left-3 z-20 bg-ink/85 text-cream text-xs font-medium px-2.5 py-1 rounded-md">
            {hovered}
          </div>
        )}

        {/* Camera flash on victory! */}
        {flashActive && (
          <div className="pointer-events-none absolute inset-0 bg-white z-40 animate-camera-flash" />
        )}
      </div>
    </div>
  );
}
