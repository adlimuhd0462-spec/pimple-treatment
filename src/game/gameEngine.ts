import { audioEngine } from './audio';
import { createBaseFaceCanvas, renderGameScene } from './faceRenderer';
import { CANVAS_HEIGHT, CANVAS_WIDTH, generateFiftyPimples } from './pimpleGenerator';
import {
  GameStage,
  HudSnapshot,
  LotionDrop,
  Particle,
  Pimple,
  PointerState,
  Stage1ToolId,
  Stage2ToolId,
  ViewTransform,
} from './types';

const MIN_ZOOM = 1.0;
const MAX_ZOOM = 2.75;
const TOUCH_CROSSHAIR_OFFSET_PX = 34;

interface TrackedPointer {
  id: number;
  clientX: number;
  clientY: number;
  pointerType: string;
}

export class SkincareGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr: number;
  private baseFaceCanvas: HTMLCanvasElement;

  private stage: GameStage = 'STAGE_1_EXTRACT';
  private activeStage1Tool: Stage1ToolId = 'finger';
  private activeStage2Tool: Stage2ToolId = 'lotion';

  private pimples: Pimple[] = [];
  private lotionDrops: LotionDrop[] = [];
  private particles: Particle[] = [];

  private view: ViewTransform = {
    zoom: 1,
    panX: 0,
    panY: 0,
    panMode: false,
  };

  private pointer: PointerState = {
    active: false,
    pointerType: 'mouse',
    x: CANVAS_WIDTH / 2,
    y: CANVAS_HEIGHT / 2,
    prevX: CANVAS_WIDTH / 2,
    prevY: CANVAS_HEIGHT / 2,
    rawX: CANVAS_WIDTH / 2,
    rawY: CANVAS_HEIGHT / 2,
    speed: 0,
    isInside: false,
    rollerPhase: 0,
  };

  // Multi-touch pinch/pan tracking
  private activePointers = new Map<number, TrackedPointer>();
  private lastPinchDist = 0;
  private lastPinchCenterX = 0;
  private lastPinchCenterY = 0;
  private isPanning = false;
  private lastPanClientX = 0;
  private lastPanClientY = 0;

  // Strict Single-Target Locking state
  private lockedPimpleId: number | null = null;
  private lockActionTriggered = false;
  private lastActionTime = 0;

  private rafId: number | null = null;
  private lastFrameTime = 0;
  private elapsedTime = 0;
  private resultGlowProgress = 0;

  private stage1ChimePlayed = false;
  private stage2ChimePlayed = false;
  private lastLotionDropX = -999;
  private lastLotionDropY = -999;
  private nextDropId = 1;
  private sparkleAccumulator = 0;

  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private lastHudKey = '';

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (snapshot: HudSnapshot) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.onHudUpdate = onHudUpdate;

    this.resizeCanvas();
    this.baseFaceCanvas = createBaseFaceCanvas(Math.max(3, this.dpr));
    this.resetSession();
  }

  private resizeCanvas(): void {
    this.canvas.width = CANVAS_WIDTH * this.dpr;
    this.canvas.height = CANVAS_HEIGHT * this.dpr;
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastFrameTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    audioEngine.stopVacuumHum();
  }

  public resetSession(): void {
    audioEngine.stopVacuumHum();
    this.stage = 'STAGE_1_EXTRACT';
    this.activeStage1Tool = 'finger';
    this.activeStage2Tool = 'lotion';
    this.pimples = generateFiftyPimples();
    this.lotionDrops = [];
    this.particles = [];
    this.stage1ChimePlayed = false;
    this.stage2ChimePlayed = false;
    this.resultGlowProgress = 0;
    this.clearTargetLock();
    this.resetView();
    this.emitHud(true);
  }

  private clearTargetLock(): void {
    this.lockedPimpleId = null;
    this.lockActionTriggered = false;
  }

  // ----------------- ZOOM & PAN CONTROLS -----------------

  public zoomIn(): void {
    this.setZoom(this.view.zoom + 0.45);
  }

  public zoomOut(): void {
    this.setZoom(this.view.zoom - 0.45);
  }

  public resetView(): void {
    this.view.zoom = 1;
    this.view.panX = 0;
    this.view.panY = 0;
    this.view.panMode = false;
    this.emitHud();
  }

  public togglePanMode(): void {
    if (this.view.zoom <= 1.02) {
      this.view.panMode = false;
      return;
    }
    this.view.panMode = !this.view.panMode;
    this.emitHud();
  }

  public setZoom(nextZoom: number, focalClientX?: number, focalClientY?: number): void {
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextZoom));
    if (Math.abs(clamped - this.view.zoom) < 0.001) return;

    if (focalClientX !== undefined && focalClientY !== undefined) {
      const rect = this.canvas.getBoundingClientRect();
      const vx = ((focalClientX - rect.left) / Math.max(1, rect.width)) * CANVAS_WIDTH;
      const vy = ((focalClientY - rect.top) / Math.max(1, rect.height)) * CANVAS_HEIGHT;

      const worldX = (vx - CANVAS_WIDTH / 2 - this.view.panX) / this.view.zoom + CANVAS_WIDTH / 2;
      const worldY = (vy - CANVAS_HEIGHT / 2 - this.view.panY) / this.view.zoom + CANVAS_HEIGHT / 2;

      this.view.zoom = clamped;
      this.view.panX = vx - CANVAS_WIDTH / 2 - (worldX - CANVAS_WIDTH / 2) * clamped;
      this.view.panY = vy - CANVAS_HEIGHT / 2 - (worldY - CANVAS_HEIGHT / 2) * clamped;
    } else {
      const ratio = clamped / this.view.zoom;
      this.view.zoom = clamped;
      this.view.panX *= ratio;
      this.view.panY *= ratio;
    }

    if (this.view.zoom <= 1.02) {
      this.view.zoom = 1;
      this.view.panX = 0;
      this.view.panY = 0;
      this.view.panMode = false;
    } else {
      this.clampPan();
    }
    this.emitHud();
  }

  private clampPan(): void {
    const maxPanX = ((this.view.zoom - 1) * CANVAS_WIDTH) / 2;
    const maxPanY = ((this.view.zoom - 1) * CANVAS_HEIGHT) / 2;
    this.view.panX = Math.max(-maxPanX, Math.min(maxPanX, this.view.panX));
    this.view.panY = Math.max(-maxPanY, Math.min(maxPanY, this.view.panY));
  }

  public handleWheel(deltaY: number, clientX: number, clientY: number): void {
    const zoomFactor = deltaY < 0 ? 1.12 : 0.89;
    this.setZoom(this.view.zoom * zoomFactor, clientX, clientY);
  }

  // ----------------- STAGE & TOOL SWITCHING -----------------

  public setStage1Tool(tool: Stage1ToolId): void {
    this.view.panMode = false;
    this.clearTargetLock();
    if (this.activeStage1Tool === tool) {
      this.emitHud();
      return;
    }
    audioEngine.unlock();
    audioEngine.playUiClick();
    if (tool !== 'vacuum') {
      audioEngine.stopVacuumHum();
    }
    this.activeStage1Tool = tool;
    this.emitHud(true);
  }

  public setStage2Tool(tool: Stage2ToolId): void {
    this.view.panMode = false;
    this.clearTargetLock();
    if (this.activeStage2Tool === tool) {
      this.emitHud();
      return;
    }
    audioEngine.unlock();
    audioEngine.playUiClick();
    this.activeStage2Tool = tool;
    this.emitHud(true);
  }

  public advanceToStage2(): void {
    audioEngine.unlock();
    audioEngine.playUiClick();
    audioEngine.stopVacuumHum();
    this.clearTargetLock();
    this.stage = 'STAGE_2_SOOTHE';
    this.activeStage2Tool = 'lotion';
    this.view.panMode = false;
    this.lotionDrops = [];
    this.particles = [];
    for (const p of this.pimples) {
      p.state = 'wiped';
      p.residue = 0;
      p.skinIndent = 0;
      p.skinTent = 0;
      p.suctionLift = 0;
      p.coreRise = 0;
      p.recoilSpring = 0;
      p.recoilVel = 0;
      p.redness = 0.78 + Math.random() * 0.2;
      p.lotionAmount = 0;
      p.blendedAmount = 0;
      p.cooledAmount = 0;
    }
    this.emitHud(true);
  }

  public finishToResult(): void {
    audioEngine.unlock();
    this.clearTargetLock();
    this.stage = 'STAGE_3_RESULT';
    this.resetView();
    this.lotionDrops = [];
    this.particles = [];
    this.resultGlowProgress = 0;
    audioEngine.playFinalChime();

    for (let i = 0; i < 14; i++) {
      this.spawnResultSparkle();
    }
    this.emitHud(true);
  }

  // ----------------- COORDINATE CALIBRATION -----------------

  private clientToCanvasView(clientX: number, clientY: number): { vx: number; vy: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      vx: ((clientX - rect.left) / Math.max(1, rect.width)) * CANVAS_WIDTH,
      vy: ((clientY - rect.top) / Math.max(1, rect.height)) * CANVAS_HEIGHT,
    };
  }

  private clientToWorld(
    clientX: number,
    clientY: number,
    pointerType: string
  ): { x: number; y: number; rawX: number; rawY: number } {
    const { vx, vy } = this.clientToCanvasView(clientX, clientY);
    const rawX = (vx - CANVAS_WIDTH / 2 - this.view.panX) / this.view.zoom + CANVAS_WIDTH / 2;
    const rawY = (vy - CANVAS_HEIGHT / 2 - this.view.panY) / this.view.zoom + CANVAS_HEIGHT / 2;

    const yOffsetWorld =
      pointerType === 'touch' ? TOUCH_CROSSHAIR_OFFSET_PX / this.view.zoom : 0;

    return {
      x: rawX,
      y: rawY - yOffsetWorld,
      rawX,
      rawY,
    };
  }

  // ----------------- POINTER & MULTI-TOUCH HANDLERS -----------------

  public handlePointerDown(
    pointerId: number,
    clientX: number,
    clientY: number,
    pointerType: string,
    button: number
  ): void {
    audioEngine.unlock();
    this.activePointers.set(pointerId, { id: pointerId, clientX, clientY, pointerType });

    if (this.activePointers.size === 2) {
      this.pointer.active = false;
      this.clearTargetLock();
      audioEngine.stopVacuumHum();
      const pts = Array.from(this.activePointers.values());
      this.lastPinchDist = Math.hypot(pts[1].clientX - pts[0].clientX, pts[1].clientY - pts[0].clientY);
      this.lastPinchCenterX = (pts[0].clientX + pts[1].clientX) / 2;
      this.lastPinchCenterY = (pts[0].clientY + pts[1].clientY) / 2;
      return;
    }

    if (this.view.panMode || button === 1 || button === 2) {
      this.isPanning = true;
      this.lastPanClientX = clientX;
      this.lastPanClientY = clientY;
      return;
    }

    const { x, y, rawX, rawY } = this.clientToWorld(clientX, clientY, pointerType);
    this.pointer.active = true;
    this.pointer.pointerType = pointerType;
    this.pointer.isInside = true;
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.prevX = x;
    this.pointer.prevY = y;
    this.pointer.rawX = rawX;
    this.pointer.rawY = rawY;
    this.pointer.speed = 0;

    this.clearTargetLock();
    this.lastLotionDropX = -999;
    this.lastLotionDropY = -999;

    if (this.stage === 'STAGE_1_EXTRACT') {
      if (this.activeStage1Tool === 'vacuum') {
        audioEngine.startVacuumHum();
        this.lockSingleTarget(x, y, 'vacuum');
      } else if (this.activeStage1Tool === 'finger') {
        this.lockSingleTarget(x, y, 'finger');
      } else if (this.activeStage1Tool === 'loop') {
        this.lockSingleTarget(x, y, 'loop');
      } else if (this.activeStage1Tool === 'lancet') {
        this.tryLockedLancetGrip(x, y);
      } else if (this.activeStage1Tool === 'patch') {
        this.tryLockedPatchTapOrPeel(x, y);
      } else if (this.activeStage1Tool === 'tissue') {
        this.wipeAt(x, y, 6);
      }
    } else if (this.stage === 'STAGE_2_SOOTHE') {
      if (this.activeStage2Tool === 'lotion') {
        this.tryPlaceLotionDrop(x, y);
      } else if (this.activeStage2Tool === 'spatula') {
        this.blendWithSpatula(x, y, 0, 0, 4);
      } else if (this.activeStage2Tool === 'roller') {
        this.rollWithJade(x, y, 0, 0, 4);
      }
    }
  }

  public handlePointerMove(
    pointerId: number,
    clientX: number,
    clientY: number,
    pointerType: string
  ): void {
    if (this.activePointers.has(pointerId)) {
      this.activePointers.set(pointerId, { id: pointerId, clientX, clientY, pointerType });
    }

    if (this.activePointers.size >= 2) {
      const pts = Array.from(this.activePointers.values());
      const dist = Math.hypot(pts[1].clientX - pts[0].clientX, pts[1].clientY - pts[0].clientY);
      const cx = (pts[0].clientX + pts[1].clientX) / 2;
      const cy = (pts[0].clientY + pts[1].clientY) / 2;

      if (this.lastPinchDist > 5) {
        const scaleRatio = dist / this.lastPinchDist;
        this.setZoom(this.view.zoom * scaleRatio, cx, cy);
      }

      const rect = this.canvas.getBoundingClientRect();
      const dVx = ((cx - this.lastPinchCenterX) / Math.max(1, rect.width)) * CANVAS_WIDTH;
      const dVy = ((cy - this.lastPinchCenterY) / Math.max(1, rect.height)) * CANVAS_HEIGHT;
      this.view.panX += dVx;
      this.view.panY += dVy;
      this.clampPan();

      this.lastPinchDist = dist;
      this.lastPinchCenterX = cx;
      this.lastPinchCenterY = cy;
      return;
    }

    if (this.isPanning) {
      const rect = this.canvas.getBoundingClientRect();
      const dVx = ((clientX - this.lastPanClientX) / Math.max(1, rect.width)) * CANVAS_WIDTH;
      const dVy = ((clientY - this.lastPanClientY) / Math.max(1, rect.height)) * CANVAS_HEIGHT;
      this.view.panX += dVx;
      this.view.panY += dVy;
      this.clampPan();
      this.lastPanClientX = clientX;
      this.lastPanClientY = clientY;
      return;
    }

    const { x, y, rawX, rawY } = this.clientToWorld(clientX, clientY, pointerType);
    const dx = x - this.pointer.x;
    const dy = y - this.pointer.y;
    const dist = Math.hypot(dx, dy);

    this.pointer.prevX = this.pointer.x;
    this.pointer.prevY = this.pointer.y;
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.rawX = rawX;
    this.pointer.rawY = rawY;
    this.pointer.pointerType = pointerType;
    this.pointer.isInside = true;
    this.pointer.speed = dist;

    if (!this.pointer.active) return;

    if (this.stage === 'STAGE_1_EXTRACT') {
      switch (this.activeStage1Tool) {
        case 'finger':
          this.dragLockedSqueezeOrLoop(x, y, dist, 'finger');
          break;
        case 'loop':
          if (dist > 2) {
            audioEngine.playLoopGlide(dist);
          }
          this.dragLockedSqueezeOrLoop(x, y, dist, 'loop');
          break;
        case 'lancet':
          // Strict single-target locking: only lock if no action has fired during this press
          if (!this.lockActionTriggered && this.lockedPimpleId === null && dist > 1) {
            this.tryLockedLancetGrip(x, y);
          }
          break;
        case 'patch':
          if (!this.lockActionTriggered && this.lockedPimpleId === null && dist > 1) {
            this.tryLockedPatchTapOrPeel(x, y);
          }
          break;
        case 'tissue':
          this.wipeAt(x, y, dist);
          break;
        case 'vacuum':
          if (this.lockedPimpleId === null && performance.now() - this.lastActionTime > 120) {
            this.lockSingleTarget(x, y, 'vacuum');
          }
          break;
      }
    } else if (this.stage === 'STAGE_2_SOOTHE') {
      switch (this.activeStage2Tool) {
        case 'lotion':
          if (Math.hypot(x - this.lastLotionDropX, y - this.lastLotionDropY) >= 26) {
            this.tryPlaceLotionDrop(x, y);
          }
          break;
        case 'spatula':
          this.blendWithSpatula(x, y, dx, dy, dist);
          break;
        case 'roller':
          this.pointer.rollerPhase += dist * 0.08;
          this.rollWithJade(x, y, dx, dy, dist);
          break;
      }
    }
  }

  public handlePointerUp(pointerId: number, pointerType: string): void {
    this.activePointers.delete(pointerId);
    if (this.activePointers.size < 2) {
      this.lastPinchDist = 0;
    }
    this.isPanning = false;
    this.pointer.active = false;
    if (pointerType === 'touch') {
      this.pointer.isInside = false;
    }
    this.clearTargetLock();
    audioEngine.stopVacuumHum();
  }

  public handlePointerLeave(): void {
    this.activePointers.clear();
    this.isPanning = false;
    this.pointer.isInside = false;
    this.pointer.active = false;
    this.clearTargetLock();
    audioEngine.stopVacuumHum();
  }

  // ----------------- STRICT SINGLE-TARGET LOCKING HELPERS -----------------

  /**
   * Tight hit-radius matching ONLY the exact center of the crosshair tip.
   * Picks only the single closest eligible pimple directly under (x, y).
   */
  private findSingleTarget(x: number, y: number, tool: Stage1ToolId): Pimple | null {
    let closest: Pimple | null = null;
    let closestDist = Infinity;

    for (const p of this.pimples) {
      // Check eligibility
      if (tool === 'patch') {
        if (p.state !== 'unpopped' && !(p.state === 'patching' && p.peelingTimer === 0)) {
          continue;
        }
      } else if (tool === 'vacuum') {
        if (p.state !== 'unpopped' && !(p.state === 'extracted' && p.residue > 0.04)) {
          continue;
        }
      } else {
        if (p.state !== 'unpopped') continue;
      }

      // Tight precision hit-radius matching the center crosshair tip
      const tightHitR =
        tool === 'vacuum' ? Math.max(10.5, p.radius * 1.25) : Math.max(8.5, p.radius * 1.12);

      const d = Math.hypot(p.x - x, p.y - y);
      if (d <= tightHitR && d < closestDist) {
        closest = p;
        closestDist = d;
      }
    }

    return closest;
  }

  private lockSingleTarget(x: number, y: number, tool: Stage1ToolId): Pimple | null {
    const target = this.findSingleTarget(x, y, tool);
    if (target) {
      this.lockedPimpleId = target.id;
      return target;
    }
    return null;
  }

  private getLockedPimple(): Pimple | null {
    if (this.lockedPimpleId === null) return null;
    return this.pimples.find((p) => p.id === this.lockedPimpleId) ?? null;
  }

  // ----------------- FRAME UPDATE & MULTI-STAGE PHYSICS (0.4s - 0.6s) -----------------

  private update(dt: number): void {
    this.elapsedTime += dt;

    for (const drop of this.lotionDrops) {
      if (drop.dropScale < 1) {
        drop.dropScale = Math.min(1, drop.dropScale + dt * 5.8);
      }
    }

    for (const p of this.pimples) {
      if (p.wipeSheen > 0) {
        p.wipeSheen = Math.max(0, p.wipeSheen - dt * 1.4);
      }

      // Elastic spring recoil physics after extraction
      if (Math.abs(p.recoilSpring) > 0.002 || Math.abs(p.recoilVel) > 0.002) {
        const stiffness = 175;
        const damping = 13.5;
        const force = -stiffness * p.recoilSpring - damping * p.recoilVel;
        p.recoilVel += force * dt;
        p.recoilSpring += p.recoilVel * dt;
        if (Math.abs(p.recoilSpring) < 0.002 && Math.abs(p.recoilVel) < 0.01) {
          p.recoilSpring = 0;
          p.recoilVel = 0;
        }
      }

      // Multi-stage Squeeze / Loop / Vacuum Extrusion Phase (~0.26s after ~0.24s indent = ~0.50s total)
      if (p.state === 'extruding') {
        p.extractPhase += dt * 3.85;
        p.coreRise = Math.min(1, p.extractPhase * 1.1);
        p.skinIndent = Math.max(0, p.skinIndent - dt * 1.6);
        p.suctionLift = Math.max(0, p.suctionLift - dt * 1.8);

        if (p.extractPhase >= 1) {
          this.finalizeExtraction(p, p.extractTool ?? 'finger');
        }
        continue;
      }

      // Multi-stage Tweezers Grip & Skin Tenting Phase (~0.48s fluid pull)
      if (p.state === 'gripping') {
        p.gripProgress += dt * 2.1;
        p.skinTent = Math.sin(Math.min(1, p.gripProgress) * (Math.PI / 2));

        if (p.gripProgress >= 1) {
          p.skinTent = 0;
          this.finalizeExtraction(p, 'lancet');
        }
        continue;
      }

      // Hydrocolloid Patch Stick Bounce, Absorption & 2D Peel-Back (~0.46s curl)
      if (p.state === 'patching') {
        if (p.patchScale > 1) {
          p.patchScale = Math.max(1, p.patchScale - dt * 2.2);
        }
        if (p.peelingTimer > 0) {
          p.peelingTimer += dt * 2.18;
          if (p.peelingTimer >= 1) {
            p.peelingTimer = 0;
            p.state = 'wiped';
            p.residue = 0;
            p.wipeSheen = 0.7;
            p.recoilVel = -6.8;
            this.spawnMist(p.x, p.y, 4, '#F5FAF7');
            this.emitHud();
          }
        } else if (p.patchProgress < 1) {
          p.patchProgress = Math.min(1, p.patchProgress + dt * 1.65);
        }
        continue;
      }

      // Decay skin indentation / suction lift smoothly when not locked onto this pimple
      if (p.state === 'unpopped') {
        const isLockedHere =
          this.pointer.active &&
          this.stage === 'STAGE_1_EXTRACT' &&
          this.lockedPimpleId === p.id;

        if (!isLockedHere) {
          p.skinIndent = Math.max(0, p.skinIndent - dt * 4.5);
          p.suctionLift = Math.max(0, p.suctionLift - dt * 4.5);
          p.actionProgress = Math.max(0, p.actionProgress - dt * 2.0);
        }
      }
    }

    // Continuous hold interactions ONLY on the single locked pimple
    if (this.pointer.active && this.stage === 'STAGE_1_EXTRACT') {
      const { x, y } = this.pointer;
      if (this.activeStage1Tool === 'finger') {
        this.holdLockedSqueezeOrLoop(x, y, dt, 'finger');
      } else if (this.activeStage1Tool === 'loop') {
        this.holdLockedSqueezeOrLoop(x, y, dt, 'loop');
      } else if (this.activeStage1Tool === 'vacuum') {
        this.applyLockedVacuum(x, y, dt);
      }
    }

    if (this.stage === 'STAGE_3_RESULT') {
      this.resultGlowProgress = Math.min(1, this.resultGlowProgress + dt * 1.2);
      this.sparkleAccumulator += dt;
      if (this.sparkleAccumulator >= 0.24) {
        this.sparkleAccumulator = 0;
        this.spawnResultSparkle();
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.kind === 'droplet' || pt.kind === 'core' || pt.kind === 'ribbon') {
        pt.vy += 170 * dt;
        pt.vx *= 0.96;
      }
      if (pt.spin && pt.angle !== undefined) {
        pt.angle += pt.spin * dt;
      }
    }

    const hud = this.computeHud();
    if (this.stage === 'STAGE_1_EXTRACT' && hud.stage1Complete && !this.stage1ChimePlayed) {
      this.stage1ChimePlayed = true;
      audioEngine.stopVacuumHum();
      audioEngine.playStageChime();
    }
    if (this.stage === 'STAGE_2_SOOTHE' && hud.stage2Complete && !this.stage2ChimePlayed) {
      this.stage2ChimePlayed = true;
      audioEngine.playStageChime();
    }

    this.emitHud();
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    ctx.scale(this.dpr, this.dpr);
    renderGameScene(
      ctx,
      this.baseFaceCanvas,
      this.dpr,
      this.stage,
      this.pimples,
      this.lotionDrops,
      this.particles,
      this.pointer,
      this.view,
      this.activeStage1Tool,
      this.activeStage2Tool,
      this.elapsedTime,
      this.resultGlowProgress,
      this.lockedPimpleId
    );

    ctx.restore();
  }

  // ----------------- STAGE 1 LOCKED TOOL MECHANICS -----------------

  private holdLockedSqueezeOrLoop(
    x: number,
    y: number,
    dt: number,
    tool: 'finger' | 'loop'
  ): void {
    if (this.lockActionTriggered) return;

    let target = this.getLockedPimple();
    if (!target || target.state !== 'unpopped') {
      if (performance.now() - this.lastActionTime < 160) return;
      target = this.lockSingleTarget(x, y, tool);
      if (!target) return;
    }

    const d = Math.hypot(target.x - x, target.y - y);
    const tetherR = Math.max(14, target.radius * 1.9);
    if (d > tetherR) {
      // Pointer moved off the locked pimple before triggering: release lock cleanly
      this.lockedPimpleId = null;
      return;
    }

    // Build visible inward dimpling (~0.24s) before core extrudes (~0.26s)
    target.skinIndent = Math.min(tool === 'finger' ? 1.0 : 0.88, target.skinIndent + dt * 4.4);
    const rate = tool === 'finger' ? (target.type === 'stubborn' ? 3.2 : 4.2) : (target.type === 'blemish' ? 4.6 : 4.0);
    target.actionProgress += dt * rate;
    if (target.actionProgress >= 1) {
      this.beginExtrusion(target, tool);
    }
  }

  private dragLockedSqueezeOrLoop(
    x: number,
    y: number,
    dist: number,
    tool: 'finger' | 'loop'
  ): void {
    if (dist < 0.8 || this.lockActionTriggered) return;

    let target = this.getLockedPimple();
    if (!target || target.state !== 'unpopped') {
      if (performance.now() - this.lastActionTime < 160) return;
      target = this.lockSingleTarget(x, y, tool);
      if (!target) return;
    }

    const d = Math.hypot(target.x - x, target.y - y);
    const tetherR = Math.max(14, target.radius * 1.9);
    if (d > tetherR) {
      this.lockedPimpleId = null;
      return;
    }

    target.skinIndent = Math.min(
      tool === 'finger' ? 1.0 : 0.88,
      target.skinIndent + 0.16 + dist * 0.032
    );
    const boost = tool === 'finger' ? dist * 0.044 : dist * 0.048;
    target.actionProgress += boost;
    if (target.actionProgress >= 1) {
      this.beginExtrusion(target, tool);
    }
  }

  private tryLockedLancetGrip(x: number, y: number): void {
    const target = this.lockSingleTarget(x, y, 'lancet');
    if (!target) return;
    this.lockActionTriggered = true;
    target.state = 'gripping';
    target.gripProgress = 0.04;
    target.skinTent = 0.06;
  }

  private applyLockedVacuum(x: number, y: number, dt: number): void {
    let target = this.getLockedPimple();
    if (
      !target ||
      (target.state !== 'unpopped' && !(target.state === 'extracted' && target.residue > 0.04))
    ) {
      if (performance.now() - this.lastActionTime < 120) return;
      target = this.lockSingleTarget(x, y, 'vacuum');
      if (!target) return;
    }

    const d = Math.hypot(target.x - x, target.y - y);
    if (d > Math.max(14, target.radius * 1.75)) {
      this.lockedPimpleId = null;
      return;
    }

    if (target.state === 'unpopped') {
      target.suctionLift = Math.min(1, target.suctionLift + dt * 4.4);
      const rate = target.type === 'stubborn' ? 3.5 : 4.3;
      target.actionProgress += dt * rate;
      if (target.actionProgress >= 1) {
        this.beginExtrusion(target, 'vacuum');
      }
    } else if (target.state === 'extracted' && target.residue > 0.04) {
      target.residue = Math.max(0, target.residue - dt * 2.8);
      if (target.residue <= 0.04) {
        target.residue = 0;
        target.state = 'wiped';
        target.wipeSheen = 0.5;
        this.lockedPimpleId = null;
        this.lastActionTime = performance.now();
        this.emitHud();
      }
    }
  }

  private tryLockedPatchTapOrPeel(x: number, y: number): void {
    const target = this.lockSingleTarget(x, y, 'patch');
    if (!target) return;
    this.lockActionTriggered = true;

    if (target.state === 'patching' && target.peelingTimer === 0) {
      target.peelingTimer = 0.02;
      audioEngine.playPatchPeel();
      return;
    }

    if (target.state === 'unpopped') {
      target.state = 'patching';
      target.patchProgress = 0.1;
      target.patchScale = 1.18;
      target.peelingTimer = 0;
      audioEngine.playPatchStick();
      this.emitHud();
    }
  }

  private wipeAt(x: number, y: number, dist: number): void {
    const padRadius = 22;
    let touchedResidue = false;

    for (const p of this.pimples) {
      if (p.state !== 'extracted') continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d <= padRadius + p.radius * 0.35) {
        touchedResidue = true;
        p.residue = Math.max(0, p.residue - Math.max(0.45, dist * 0.075));
        if (p.residue <= 0.04) {
          p.residue = 0;
          p.state = 'wiped';
          p.wipeSheen = 1.0;
          this.spawnMist(p.x, p.y, 4, '#FFFFFF');
        }
      }
    }

    if (touchedResidue || dist > 3.5) {
      audioEngine.playTissueWipe(dist);
    }
    if (touchedResidue) {
      this.emitHud();
    }
  }

  private beginExtrusion(p: Pimple, tool: Stage1ToolId): void {
    p.state = 'extruding';
    p.extractTool = tool;
    p.extractPhase = 0.02;
    p.coreRise = 0.05;
    // Prevent Squeeze from immediately chaining into a neighbor without intent
    if (tool === 'finger') {
      this.lockActionTriggered = true;
    }
  }

  private finalizeExtraction(p: Pimple, tool: Stage1ToolId): void {
    p.state = 'extracted';
    p.skinIndent = 0;
    p.coreRise = 0;
    p.suctionLift = 0;
    p.skinTent = 0;
    p.actionProgress = 1;
    p.recoilSpring = tool === 'lancet' ? -0.48 : 0.45;
    p.recoilVel = tool === 'lancet' ? 10.2 : -9.6;

    this.lastActionTime = performance.now();
    if (this.lockedPimpleId === p.id) {
      this.lockedPimpleId = null;
    }

    if (tool === 'finger') {
      p.residue = 1.0;
      audioEngine.playPop(p.type === 'stubborn' ? 1.15 : 0.95);
      this.spawnExtractionParticles(p, 'droplet', 8);
    } else if (tool === 'loop') {
      p.residue = 0.9;
      audioEngine.playLoopExtract();
      this.spawnExtractionParticles(p, 'ribbon', 5);
    } else if (tool === 'lancet') {
      p.residue = 0.8;
      audioEngine.playTweezerPluck();
      this.spawnExtractionParticles(p, 'core', 5);
    } else if (tool === 'vacuum') {
      p.residue = 0.65;
      audioEngine.playVacuumSuck();
      this.spawnMist(p.x, p.y, 5, '#DDF3EE');
    }

    this.particles.push({
      x: p.x,
      y: p.y,
      vx: 0,
      vy: 0,
      radius: p.radius * 0.8,
      alpha: 0.55,
      life: 0.25,
      maxLife: 0.25,
      color: 'rgba(255, 248, 242, 0.85)',
      kind: 'ring',
    });

    this.emitHud();
  }

  // ----------------- STAGE 2 TOOL MECHANICS -----------------

  private isInsideFaceBounds(x: number, y: number): boolean {
    const dx = (x - 210) / 132;
    const dy = (y - 275) / 176;
    return dx * dx + dy * dy <= 1.0;
  }

  private tryPlaceLotionDrop(x: number, y: number): void {
    if (!this.isInsideFaceBounds(x, y)) return;

    this.lastLotionDropX = x;
    this.lastLotionDropY = y;
    audioEngine.playLotionDab();

    this.lotionDrops.push({
      id: this.nextDropId++,
      x,
      y,
      radius: 11.5 + Math.random() * 4.5,
      thickness: 1,
      spread: 0,
      dropScale: 0.45,
      angle: Math.random() * Math.PI * 2,
      spreadAngle: Math.random() * Math.PI * 2,
      stretchX: 1,
      stretchY: 1,
    });

    if (this.lotionDrops.length > 55) {
      this.lotionDrops.shift();
    }

    for (const p of this.pimples) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d <= 52) {
        const falloff = Math.max(0.35, 1 - d / 56);
        p.lotionAmount = Math.min(1, p.lotionAmount + 0.9 * falloff);
      }
    }
    this.emitHud();
  }

  private blendWithSpatula(x: number, y: number, dx: number, dy: number, dist: number): void {
    if (!this.isInsideFaceBounds(x, y)) return;
    if (dist > 2) {
      audioEngine.playSpatulaGlide(dist);
    }

    const reach = 56;
    const strokeAngle = dist > 1 ? Math.atan2(dy, dx) : 0;
    let anyLotionNearby = false;

    for (const drop of this.lotionDrops) {
      const d = Math.hypot(drop.x - x, drop.y - y);
      if (d <= reach) {
        anyLotionNearby = true;
        if (dist > 1) {
          drop.spreadAngle = strokeAngle;
          drop.stretchX = Math.min(1.9, drop.stretchX + dist * 0.025);
          drop.stretchY = Math.max(0.72, drop.stretchY - dist * 0.008);
        }
        drop.thickness = Math.max(0.05, drop.thickness - 0.11 - dist * 0.01);
        drop.spread = Math.min(1, drop.spread + 0.16 + dist * 0.013);
      }
    }

    for (const p of this.pimples) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d <= reach) {
        if (anyLotionNearby && p.lotionAmount < 1) {
          p.lotionAmount = Math.min(1, p.lotionAmount + 0.28);
        }
        if (p.lotionAmount > 0.08) {
          p.blendedAmount = Math.min(1, p.blendedAmount + 0.18 + dist * 0.016);
        }
      }
    }

    if (anyLotionNearby && Math.random() < 0.35) {
      this.spawnMist(x, y, 2, 'rgba(255, 253, 250, 0.85)');
    }
    this.checkAutoSnapStage2();
    this.emitHud();
  }

  private rollWithJade(x: number, y: number, dx: number, dy: number, dist: number): void {
    if (!this.isInsideFaceBounds(x, y)) return;
    if (dist > 2) {
      audioEngine.playJadeRoll(dist);
    }

    const reach = 58;
    const strokeAngle = dist > 1 ? Math.atan2(dy, dx) : 0;
    for (const drop of this.lotionDrops) {
      const d = Math.hypot(drop.x - x, drop.y - y);
      if (d <= reach) {
        if (dist > 1) {
          drop.spreadAngle = strokeAngle;
          drop.stretchX = Math.min(2.1, drop.stretchX + dist * 0.02);
        }
        drop.thickness = Math.max(0, drop.thickness - 0.13 - dist * 0.012);
        drop.spread = Math.min(1, drop.spread + 0.14);
      }
    }

    for (const p of this.pimples) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d <= reach) {
        const hasCream = p.lotionAmount > 0.08 || this.lotionDrops.length > 0;
        if (hasCream) {
          p.lotionAmount = Math.min(1, p.lotionAmount + 0.14);
          p.blendedAmount = Math.min(1, p.blendedAmount + 0.18 + dist * 0.012);
          const coolBoost = p.blendedAmount > 0.35 ? 0.16 + dist * 0.015 : 0.09 + dist * 0.009;
          p.cooledAmount = Math.min(1, p.cooledAmount + coolBoost);
        }
      }
    }

    if (dist > 3 && Math.random() < 0.4) {
      this.spawnMist(x, y, 1, 'rgba(182, 232, 206, 0.8)');
    }
    this.checkAutoSnapStage2();
    this.emitHud();
  }

  private checkAutoSnapStage2(): void {
    if (this.pimples.length === 0) return;
    let sum = 0;
    for (const p of this.pimples) {
      sum += 0.2 * p.lotionAmount + 0.35 * p.blendedAmount + 0.45 * p.cooledAmount;
    }
    const avg = sum / this.pimples.length;
    if (avg >= 0.96) {
      for (const p of this.pimples) {
        p.lotionAmount = 1;
        p.blendedAmount = 1;
        p.cooledAmount = 1;
      }
      for (const drop of this.lotionDrops) {
        drop.thickness = 0;
        drop.spread = 1;
      }
    }
  }

  // ----------------- PARTICLE SPAWNERS -----------------

  private spawnExtractionParticles(
    p: Pimple,
    kind: 'droplet' | 'core' | 'ribbon',
    count: number
  ): void {
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const spd = 45 + Math.random() * 85;
      this.particles.push({
        x: p.x + (Math.random() - 0.5) * 3,
        y: p.y - 7 + (Math.random() - 0.5) * 3,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 15,
        radius: kind === 'core' ? 2.6 : 1.8 + Math.random() * 1.8,
        alpha: 0.95,
        life: 0.32 + Math.random() * 0.2,
        maxLife: 0.5,
        color: kind === 'core' ? '#EED7A8' : '#FFF8E4',
        kind,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 8,
      });
    }
  }

  private spawnMist(x: number, y: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 14 + Math.random() * 24;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 12,
        radius: 2.5 + Math.random() * 3,
        alpha: 0.55,
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
        color,
        kind: 'mist',
      });
    }
  }

  private spawnResultSparkle(): void {
    const spots = [
      { cx: 138, cy: 292, rx: 32, ry: 24 },
      { cx: 282, cy: 292, rx: 32, ry: 24 },
      { cx: 210, cy: 155, rx: 64, ry: 22 },
      { cx: 209, cy: 278, rx: 10, ry: 28 },
    ];
    const s = spots[Math.floor(Math.random() * spots.length)];
    const x = s.cx + (Math.random() - 0.5) * s.rx * 2;
    const y = s.cy + (Math.random() - 0.5) * s.ry * 2;

    this.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 8,
      vy: -10 - Math.random() * 14,
      radius: 5 + Math.random() * 5.5,
      alpha: 0.85,
      life: 1.1 + Math.random() * 0.7,
      maxLife: 1.8,
      color: '#FFFDF6',
      kind: 'sparkle',
      angle: Math.random() * 0.4,
      spin: 0.6,
    });
  }

  // ----------------- HUD SNAPSHOT -----------------

  private computeHud(): HudSnapshot {
    const total = this.pimples.length || 50;
    let removedCount = 0;
    let unwipedCount = 0;
    let lotionSum = 0;
    let sootheSum = 0;

    for (const p of this.pimples) {
      if (p.state === 'extracted' || p.state === 'wiped') {
        removedCount++;
      }
      if (p.state === 'extracted' && p.residue > 0.04) {
        unwipedCount++;
      }
      lotionSum += p.lotionAmount;
      sootheSum += 0.2 * p.lotionAmount + 0.35 * p.blendedAmount + 0.45 * p.cooledAmount;
    }

    const remainingCount = Math.max(0, total - removedCount);
    const stage1Complete = removedCount === total && unwipedCount === 0;

    const lotionCoveredPercent = Math.round((lotionSum / total) * 100);
    const soothedPercent = Math.min(100, Math.round((sootheSum / total) * 100));
    const stage2Complete = soothedPercent >= 100;

    let hintText = '';
    if (this.stage === 'STAGE_1_EXTRACT') {
      if (stage1Complete) {
        hintText = 'All 50 blemishes extracted & wiped clean!';
      } else if (remainingCount === 0 && unwipedCount > 0) {
        hintText = `All 50 extracted — use Soft Tissue & Alcohol Wipe (${unwipedCount} left)`;
      } else {
        const toolHints: Record<Stage1ToolId, string> = {
          finger: 'Pinch directly on a single pimple to pop it',
          loop: 'Press & glide the metal loop onto a raised blemish',
          lancet: 'Tap a stubborn spot to grip, tent & pluck the core',
          vacuum: 'Hold directly over a spot to lift & suction',
          patch: 'Tap a spot to stick a patch, tap again to peel',
          tissue: 'Dab & wipe across popped areas to clean residue',
        };
        hintText = toolHints[this.activeStage1Tool];
      }
    } else if (this.stage === 'STAGE_2_SOOTHE') {
      if (stage2Complete) {
        hintText = 'Skin fully calmed, hydrated, and glowing!';
      } else if (lotionCoveredPercent < 35 && this.activeStage2Tool !== 'lotion') {
        hintText = 'Dab Calming Lotion drops onto red spots first';
      } else {
        const toolHints: Record<Stage2ToolId, string> = {
          lotion: 'Tap or drag to dab creamy calming lotion drops',
          spatula: 'Glide Silicone Spatula to spread & blend evenly',
          roller: 'Roll Cooling Jade Roller to calm all redness to 100%',
        };
        hintText = toolHints[this.activeStage2Tool];
      }
    } else {
      hintText = 'Fresh, calm & radiant complexion achieved';
    }

    return {
      stage: this.stage,
      removedCount,
      remainingCount,
      unwipedCount,
      stage1Complete,
      soothedPercent,
      stage2Complete,
      lotionCoveredPercent,
      activeStage1Tool: this.activeStage1Tool,
      activeStage2Tool: this.activeStage2Tool,
      hintText,
      zoom: Number(this.view.zoom.toFixed(2)),
      panMode: this.view.panMode,
    };
  }

  private emitHud(force = false): void {
    const snap = this.computeHud();
    const key = JSON.stringify(snap);
    if (force || key !== this.lastHudKey) {
      this.lastHudKey = key;
      this.onHudUpdate(snap);
    }
  }
}
