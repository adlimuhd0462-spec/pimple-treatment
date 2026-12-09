export type GameStage = 'STAGE_1_EXTRACT' | 'STAGE_2_SOOTHE' | 'STAGE_3_RESULT';

export type Stage1ToolId =
  | 'finger'
  | 'loop'
  | 'lancet'
  | 'vacuum'
  | 'patch'
  | 'tissue';

export type Stage2ToolId = 'lotion' | 'spatula' | 'roller';

export type PimpleType = 'whitehead' | 'blemish' | 'stubborn';

export type PimpleState =
  | 'unpopped'
  | 'extruding'
  | 'gripping'
  | 'patching'
  | 'extracted'
  | 'wiped';

export type FaceZone = 'forehead' | 'nose' | 'leftCheek' | 'rightCheek' | 'chin';

export interface Pimple {
  id: number;
  x: number;
  y: number;
  radius: number;
  type: PimpleType;
  zone: FaceZone;
  state: PimpleState;
  /** 0..1 progress while squeezing/looping/vacuuming */
  actionProgress: number;
  /** 0..1 residue remaining after extraction (needs tissue wipe) */
  residue: number;
  /** 0..1 redness/inflammation intensity (used in Stage 1 & Stage 2) */
  redness: number;
  /** 0..1 lotion coverage in Stage 2 */
  lotionAmount: number;
  /** 0..1 blended smoothness in Stage 2 */
  blendedAmount: number;
  /** 0..1 jade cooling soothing in Stage 2 */
  cooledAmount: number;
  /** 0..1 patch absorption progress */
  patchProgress: number;
  /** Visual angle variation */
  angle: number;

  // Multi-stage 2D physics animation properties
  /** 0..1 inward skin compression/indent for Squeeze & Loop */
  skinIndent: number;
  /** 0..1 upward core push during extrusion */
  coreRise: number;
  /** 0..1 extrusion animation progress */
  extractPhase: number;
  /** Tool that triggered extraction for animation style */
  extractTool: Stage1ToolId | null;
  /** 0..1 skin tenting & upward tug for Tweezers */
  skinTent: number;
  /** 0..1 gripping progress before tweezers pluck */
  gripProgress: number;
  /** -1..1 elastic spring displacement after release */
  recoilSpring: number;
  /** Spring velocity for elastic recoil */
  recoilVel: number;
  /** 0..1 suction dome lift inside vacuum nozzle */
  suctionLift: number;
  /** Patch stick bounce scale */
  patchScale: number;
  /** Patch peel-back progress 0..1 */
  peelingTimer: number;
  /** Direction angle of patch peel */
  peelAngle: number;
  /** Evaporating alcohol shine timer after wipe */
  wipeSheen: number;
}

export interface LotionDrop {
  id: number;
  x: number;
  y: number;
  radius: number;
  /** 1 = thick creamy drop, 0 = fully blended into serum film */
  thickness: number;
  /** 0..1 translucent spread radius factor */
  spread: number;
  /** Initial drop bounce scale */
  dropScale: number;
  angle: number;
  /** Directional smear angle when blended by spatula/roller */
  spreadAngle: number;
  stretchX: number;
  stretchY: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'droplet' | 'core' | 'mist' | 'sparkle' | 'ring' | 'ribbon';
  angle?: number;
  spin?: number;
}

export interface PointerState {
  active: boolean;
  pointerType: string;
  /** Calibrated world coordinate of the precision tool tip (includes touch offset when on touch) */
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** Raw world coordinate directly under the finger/mouse before touch offset */
  rawX: number;
  rawY: number;
  speed: number;
  isInside: boolean;
  /** Rolling wheel rotation angle for Jade Roller */
  rollerPhase: number;
}

export interface ViewTransform {
  zoom: number;
  panX: number;
  panY: number;
  panMode: boolean;
}

export interface HudSnapshot {
  stage: GameStage;
  removedCount: number;
  remainingCount: number;
  unwipedCount: number;
  stage1Complete: boolean;
  soothedPercent: number;
  stage2Complete: boolean;
  lotionCoveredPercent: number;
  activeStage1Tool: Stage1ToolId;
  activeStage2Tool: Stage2ToolId;
  hintText: string;
  zoom: number;
  panMode: boolean;
}
