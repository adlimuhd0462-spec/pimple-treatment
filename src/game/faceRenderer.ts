import { CANVAS_HEIGHT, CANVAS_WIDTH } from './pimpleGenerator';
import {
  GameStage,
  LotionDrop,
  Particle,
  Pimple,
  PointerState,
  Stage1ToolId,
  Stage2ToolId,
  ViewTransform,
} from './types';

/**
 * Pre-renders a high-resolution, painterly, 3D-lit close-up portrait onto an offscreen canvas
 * using multi-layered organic brush strokes, directional studio key-lighting, subsurface warm
 * redness around the nose/cheeks, soft ambient occlusion shadows, realistic iris/lash details,
 * and procedural skin-grain noise.
 */
export function createBaseFaceCanvas(renderScale = 3): HTMLCanvasElement {
  const offscreen = document.createElement('canvas');
  offscreen.width = Math.round(CANVAS_WIDTH * renderScale);
  offscreen.height = Math.round(CANVAS_HEIGHT * renderScale);
  const ctx = offscreen.getContext('2d');
  if (!ctx) return offscreen;

  ctx.scale(renderScale, renderScale);

  // 1. Warm Studio Backdrop with Painterly Depth
  const bgGrad = ctx.createRadialGradient(
    CANVAS_WIDTH * 0.36,
    CANVAS_HEIGHT * 0.28,
    18,
    CANVAS_WIDTH * 0.52,
    CANVAS_HEIGHT * 0.52,
    CANVAS_HEIGHT * 0.78
  );
  bgGrad.addColorStop(0, '#FCF6EF');
  bgGrad.addColorStop(0.48, '#EFE2D6');
  bgGrad.addColorStop(1, '#D7C1B0');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Soft directional studio key glow behind upper-left silhouette
  drawSoftRadial(ctx, 178, 232, 235, 'rgba(255, 248, 240, 0.76)');
  drawSoftRadial(ctx, 320, 380, 170, 'rgba(176, 134, 110, 0.14)');

  // 2. Painterly Dark Espresso Hair Framing Headband & Temples
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(210, 246, 168, 192, 0, Math.PI * 0.88, Math.PI * 2.12);
  const hairGrad = ctx.createLinearGradient(70, 50, 355, 330);
  hairGrad.addColorStop(0, '#594033');
  hairGrad.addColorStop(0.45, '#3D2920');
  hairGrad.addColorStop(1, '#221510');
  ctx.fillStyle = hairGrad;
  ctx.fill();

  // Organic hair strand highlights on left key-lit side
  ctx.strokeStyle = 'rgba(130, 94, 74, 0.28)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    ctx.beginPath();
    ctx.moveTo(64 + t * 24, 150 + t * 14);
    ctx.quadraticCurveTo(50 + t * 14, 235, 62 + t * 18, 325);
    ctx.stroke();
  }
  ctx.restore();

  // 3. Sculpted 3D Neck, Clavicles & Ambient Cast Shadows
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(142, 402);
  ctx.quadraticCurveTo(146, 464, 112, 496);
  ctx.lineTo(24, 540);
  ctx.lineTo(396, 540);
  ctx.lineTo(308, 496);
  ctx.quadraticCurveTo(274, 464, 278, 402);
  ctx.closePath();

  const neckGrad = ctx.createLinearGradient(148, 408, 276, 535);
  neckGrad.addColorStop(0, '#C88D6E');
  neckGrad.addColorStop(0.28, '#E0A88A');
  neckGrad.addColorStop(0.6, '#EEBF9F');
  neckGrad.addColorStop(1, '#CE9174');
  ctx.fillStyle = neckGrad;
  ctx.fill();

  // Painterly neck plane shading (key light left, warm shadow right)
  drawSoftRadial(ctx, 174, 476, 40, 'rgba(255, 238, 224, 0.30)');
  drawSoftRadial(ctx, 256, 468, 44, 'rgba(136, 74, 54, 0.24)');
  drawSoftRadial(ctx, 210, 494, 26, 'rgba(145, 82, 60, 0.22)');

  // Deep ambient occlusion shadow cast by jawline onto upper neck
  const jawAO = ctx.createRadialGradient(210, 434, 22, 210, 448, 86);
  jawAO.addColorStop(0, 'rgba(96, 44, 28, 0.52)');
  jawAO.addColorStop(0.5, 'rgba(124, 66, 46, 0.24)');
  jawAO.addColorStop(1, 'rgba(124, 66, 46, 0)');
  ctx.fillStyle = jawAO;
  ctx.fill();

  // Soft Spa Terrycloth Robe Collar
  ctx.beginPath();
  ctx.moveTo(12, 540);
  ctx.quadraticCurveTo(116, 492, 210, 515);
  ctx.quadraticCurveTo(304, 492, 408, 540);
  ctx.closePath();
  const robeGrad = ctx.createLinearGradient(160, 495, 270, 540);
  robeGrad.addColorStop(0, '#FFFFFF');
  robeGrad.addColorStop(0.55, '#F3ECE5');
  robeGrad.addColorStop(1, '#DDD0C5');
  ctx.fillStyle = robeGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(155, 122, 106, 0.24)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();

  // 4. Sculpted Ears with Rim Warmth
  drawEar(ctx, 70, 268, -1);
  drawEar(ctx, 350, 268, 1);

  // 5. Face Contour Path (sculpted cheekbone & jawline silhouette)
  const drawFacePath = () => {
    ctx.beginPath();
    ctx.moveTo(210, 74);
    ctx.bezierCurveTo(302, 74, 350, 142, 347, 236);
    ctx.bezierCurveTo(346, 312, 326, 386, 282, 426);
    ctx.bezierCurveTo(256, 451, 232, 459, 210, 459);
    ctx.bezierCurveTo(188, 459, 164, 451, 138, 426);
    ctx.bezierCurveTo(94, 386, 74, 312, 73, 236);
    ctx.bezierCurveTo(70, 142, 118, 74, 210, 74);
    ctx.closePath();
  };

  // Ambient studio drop shadow behind head
  ctx.save();
  ctx.shadowColor = 'rgba(98, 54, 36, 0.24)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 12;
  drawFacePath();
  ctx.fillStyle = '#EBBCA3';
  ctx.fill();
  ctx.restore();

  // Clip inside face for multi-layered 3D painterly rendering
  ctx.save();
  drawFacePath();
  ctx.clip();

  // Layer A: Base 3D spherical lighting gradient (directional top-left key light)
  const skinBase = ctx.createRadialGradient(168, 188, 22, 216, 280, 236);
  skinBase.addColorStop(0, '#FFE8D8');
  skinBase.addColorStop(0.32, '#F7CDB4');
  skinBase.addColorStop(0.68, '#EAB293');
  skinBase.addColorStop(1, '#CE8B6B');
  ctx.fillStyle = skinBase;
  ctx.fillRect(55, 65, 310, 410);

  // Layer B: Painterly organic brush strokes building facial planes
  // Forehead frontal plane & brow ridge light
  paintSoftBrushPlane(ctx, 198, 148, 86, 38, -0.05, 'rgba(255, 247, 240, 0.44)');
  paintSoftBrushPlane(ctx, 152, 156, 36, 22, -0.25, 'rgba(255, 244, 236, 0.26)');
  paintSoftBrushPlane(ctx, 268, 156, 36, 22, 0.25, 'rgba(222, 158, 132, 0.20)');

  // Right-side shadow plane (turning away from top-left studio key light)
  const rightShadowPlane = ctx.createLinearGradient(230, 140, 352, 340);
  rightShadowPlane.addColorStop(0, 'rgba(155, 88, 64, 0)');
  rightShadowPlane.addColorStop(0.65, 'rgba(155, 88, 64, 0.14)');
  rightShadowPlane.addColorStop(1, 'rgba(128, 66, 46, 0.30)');
  ctx.fillStyle = rightShadowPlane;
  ctx.fillRect(210, 75, 145, 390);

  // Subtle cool-warm studio rim bounce light on right cheekbone edge
  paintSoftBrushPlane(ctx, 336, 282, 12, 48, 0.12, 'rgba(255, 236, 224, 0.24)');

  // Layer C: Subsurface warm redness around cheeks, nose, and chin
  drawSoftRadial(ctx, 126, 304, 56, 'rgba(226, 114, 102, 0.27)');
  drawSoftRadial(ctx, 294, 304, 56, 'rgba(222, 110, 98, 0.24)');
  drawSoftRadial(ctx, 209, 302, 26, 'rgba(228, 124, 110, 0.18)');
  drawSoftRadial(ctx, 184, 314, 16, 'rgba(218, 112, 100, 0.15)');
  drawSoftRadial(ctx, 236, 314, 16, 'rgba(218, 112, 100, 0.15)');
  drawSoftRadial(ctx, 210, 426, 24, 'rgba(224, 126, 114, 0.12)');

  // Layer D: Malar cheekbone studio specular highlights & zygomatic hollow shadows
  paintSoftBrushPlane(ctx, 122, 274, 34, 13, -0.34, 'rgba(255, 249, 244, 0.48)');
  paintSoftBrushPlane(ctx, 296, 274, 30, 12, 0.34, 'rgba(255, 247, 240, 0.34)');

  // Sub-cheekbone & temple ambient occlusion
  paintSoftBrushPlane(ctx, 94, 344, 34, 24, 0.55, 'rgba(148, 84, 62, 0.22)');
  paintSoftBrushPlane(ctx, 326, 344, 34, 24, -0.55, 'rgba(142, 78, 58, 0.28)');
  paintSoftBrushPlane(ctx, 84, 204, 24, 38, -0.15, 'rgba(154, 90, 68, 0.20)');
  paintSoftBrushPlane(ctx, 336, 204, 24, 38, 0.15, 'rgba(148, 84, 62, 0.26)');

  // Nasolabial soft contour & mentolabial chin cleft AO
  paintSoftBrushPlane(ctx, 174, 348, 12, 24, -0.32, 'rgba(156, 92, 70, 0.13)');
  paintSoftBrushPlane(ctx, 246, 348, 12, 24, 0.32, 'rgba(156, 92, 70, 0.16)');
  drawSoftRadial(ctx, 210, 405, 17, 'rgba(142, 78, 58, 0.24)');

  // Orbital eye socket 3D shading & brow-bone highlight
  drawSoftRadial(ctx, 146, 224, 42, 'rgba(162, 98, 76, 0.25)');
  drawSoftRadial(ctx, 274, 224, 42, 'rgba(158, 94, 72, 0.28)');
  paintSoftBrushPlane(ctx, 146, 209, 25, 6.5, -0.08, 'rgba(255, 249, 244, 0.36)');
  paintSoftBrushPlane(ctx, 274, 209, 25, 6.5, 0.08, 'rgba(255, 247, 240, 0.28)');

  // Layer E: Sculpted 3D Nose Bridge, Tip, Wings & Nostrils
  // Lateral bridge slope shadows
  paintSoftBrushPlane(ctx, 193, 270, 9, 36, 0.08, 'rgba(162, 98, 76, 0.14)');
  paintSoftBrushPlane(ctx, 226, 272, 11, 38, -0.1, 'rgba(148, 84, 62, 0.26)');

  // Nose bridge crisp key light ridge
  const bridgeLight = ctx.createLinearGradient(204, 226, 211, 310);
  bridgeLight.addColorStop(0, 'rgba(255, 249, 244, 0.45)');
  bridgeLight.addColorStop(0.62, 'rgba(255, 252, 248, 0.68)');
  bridgeLight.addColorStop(1, 'rgba(255, 248, 242, 0.12)');
  ctx.strokeStyle = bridgeLight;
  ctx.lineWidth = 5.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(207.5, 228);
  ctx.quadraticCurveTo(206.5, 268, 208.5, 298);
  ctx.stroke();

  // Nasal tip 3D specular sphere + alar wing bounce lights
  drawSoftRadial(ctx, 207.5, 303, 13, 'rgba(255, 251, 246, 0.56)');
  drawSoftRadial(ctx, 187, 307, 8, 'rgba(255, 246, 240, 0.30)');
  drawSoftRadial(ctx, 231, 307, 8, 'rgba(255, 244, 238, 0.20)');

  // Deep ambient occlusion under nasal tip & nostrils
  drawSoftRadial(ctx, 210, 323, 23, 'rgba(128, 66, 46, 0.34)');

  for (const side of [-1, 1]) {
    const nx = 210 + side * 16.5;
    const ny = 315.5;
    ctx.strokeStyle = 'rgba(255, 236, 226, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(nx, ny + 0.9, 7, 3.8, side * 0.22, 0, Math.PI);
    ctx.stroke();

    const nGrad = ctx.createRadialGradient(nx, ny - 0.6, 0.5, nx, ny, 6.8);
    nGrad.addColorStop(0, 'rgba(58, 24, 16, 0.84)');
    nGrad.addColorStop(0.68, 'rgba(104, 52, 38, 0.64)');
    nGrad.addColorStop(1, 'rgba(142, 82, 62, 0.1)');
    ctx.fillStyle = nGrad;
    ctx.beginPath();
    ctx.ellipse(nx, ny, 6.5, 3.4, side * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  // Alar wing creases
  ctx.strokeStyle = 'rgba(144, 82, 62, 0.38)';
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(189, 311, 10.5, Math.PI * 0.68, Math.PI * 1.42);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(231, 311, 10.5, -Math.PI * 0.42, Math.PI * 0.32);
  ctx.stroke();

  // Philtrum columns & gentle trough shadow
  drawSoftRadial(ctx, 210, 346, 11, 'rgba(154, 92, 70, 0.20)');
  ctx.strokeStyle = 'rgba(255, 245, 238, 0.34)';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(204, 330);
  ctx.lineTo(205, 366);
  ctx.moveTo(216, 330);
  ctx.lineTo(215, 366);
  ctx.stroke();

  // Layer F: Realistic Open Calm Eyes with Detailed Iris, Catchlights, Eyelids & Lashes
  drawRealisticEye(ctx, 146, 228, -1);
  drawRealisticEye(ctx, 274, 228, 1);

  drawEyebrow(ctx, 146, 198, -1);
  drawEyebrow(ctx, 274, 198, 1);

  // Layer G: Painterly 3D Lips with Cupid's Bow & Subsurface Sheen
  drawLips(ctx, 210, 380);

  // Chin mentalis 3D dome highlight
  drawSoftRadial(ctx, 206, 424, 21, 'rgba(255, 249, 244, 0.38)');

  // Layer H: Procedural Micro-Pore & Organic Skin-Grain Noise
  // Apply subtle pixel-level luminance noise inside the skin face bounds so it reads like
  // real tactile human skin texture rather than smooth flat vector gradients!
  applyProceduralSkinGrain(ctx, offscreen.width, offscreen.height, renderScale);

  // Layer I: Soft Terrycloth Spa Headband with Fabric Folds & Ambient Occlusion
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(58, 166);
  ctx.bezierCurveTo(96, 112, 155, 95, 210, 95);
  ctx.bezierCurveTo(265, 95, 324, 112, 362, 166);
  ctx.lineTo(362, 54);
  ctx.lineTo(58, 54);
  ctx.closePath();

  const bandGrad = ctx.createLinearGradient(160, 56, 260, 148);
  bandGrad.addColorStop(0, '#FFFFFF');
  bandGrad.addColorStop(0.52, '#FAF5F0');
  bandGrad.addColorStop(1, '#E2D5CB');
  ctx.fillStyle = bandGrad;
  ctx.fill();

  // Ambient occlusion cast by headband onto forehead
  ctx.strokeStyle = 'rgba(116, 66, 48, 0.28)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(72, 152);
  ctx.bezierCurveTo(106, 112, 160, 97, 210, 97);
  ctx.bezierCurveTo(260, 97, 314, 112, 348, 152);
  ctx.stroke();

  // Subtle woven folds
  ctx.strokeStyle = 'rgba(196, 178, 166, 0.34)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(210, 58);
  ctx.lineTo(210, 95);
  ctx.moveTo(148, 64);
  ctx.quadraticCurveTo(156, 86, 152, 102);
  ctx.moveTo(272, 64);
  ctx.quadraticCurveTo(264, 86, 268, 102);
  ctx.stroke();
  ctx.restore();

  ctx.restore(); // end face clip

  // Soft outer studio edge occlusion
  ctx.save();
  drawFacePath();
  ctx.strokeStyle = 'rgba(148, 88, 64, 0.22)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  return offscreen;
}

function applyProceduralSkinGrain(
  ctx: CanvasRenderingContext2D,
  pixelW: number,
  pixelH: number,
  scale: number
): void {
  // Subtle organic micro-pores & fine skin grain using deterministic noise dots
  // (fast & respects active face clip without mutating non-skin pixels)
  ctx.save();
  for (let i = 0; i < 1600; i++) {
    const s1 = Math.sin(i * 12.9898 + 1.1) * 43758.5453;
    const s2 = Math.sin(i * 78.233 + 2.7) * 43758.5453;
    const s3 = Math.sin(i * 45.164 + 0.4) * 43758.5453;
    const rx = 74 + (s1 - Math.floor(s1)) * 272;
    const ry = 100 + (s2 - Math.floor(s2)) * 356;
    const v = s3 - Math.floor(s3);

    // Keep noise away from eye interiors & lip interiors
    if (Math.hypot((rx - 146) / 28, (ry - 228) / 14) < 1) continue;
    if (Math.hypot((rx - 274) / 28, (ry - 228) / 14) < 1) continue;
    if (Math.hypot((rx - 210) / 36, (ry - 380) / 18) < 1) continue;

    const nearTZone = Math.abs(rx - 210) < 46 && ry > 140 && ry < 330;
    const r = nearTZone ? 0.58 : 0.44;
    ctx.fillStyle =
      v > 0.42
        ? `rgba(164, 100, 74, ${nearTZone ? 0.065 : 0.042})`
        : `rgba(255, 246, 238, ${nearTZone ? 0.06 : 0.04})`;
    ctx.beginPath();
    ctx.arc(rx, ry, r, 0, Math.PI * 2);
    ctx.fill();
  }
  void pixelW;
  void pixelH;
  void scale;
  ctx.restore();
}

function drawSoftRadial(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string
): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function paintSoftBrushPlane(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot: number,
  color: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(1, ry / rx);
  drawSoftRadial(ctx, 0, 0, rx, color);
  ctx.restore();
}

function drawEar(ctx: CanvasRenderingContext2D, x: number, y: number, dir: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 30, 0.14, 0, Math.PI * 2);
  const g = ctx.createLinearGradient(-10, -25, 12, 25);
  g.addColorStop(0, '#EFC2A8');
  g.addColorStop(1, '#CC8B6B');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 88, 66, 0.30)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(1, -2, 8.5, -Math.PI * 0.42, Math.PI * 0.68);
  ctx.strokeStyle = 'rgba(132, 74, 54, 0.40)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

/**
 * Renders a detailed 3D-shaded eye with sclera ambient occlusion, detailed fibrous iris,
 * limbal ring, crisp studio catchlights, eyelid crease, and individually tapered lashes.
 */
function drawRealisticEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  dir: number
): void {
  ctx.save();

  const eyePath = () => {
    ctx.beginPath();
    ctx.moveTo(cx - 22 * dir, cy + 1.5);
    ctx.bezierCurveTo(cx - 12 * dir, cy - 10, cx + 10 * dir, cy - 9.5, cx + 21 * dir, cy + 1);
    ctx.bezierCurveTo(cx + 11 * dir, cy + 8.5, cx - 10 * dir, cy + 8.5, cx - 22 * dir, cy + 1.5);
    ctx.closePath();
  };

  // Upper eyelid 3D spherical crease shadow & lid highlight
  paintSoftBrushPlane(ctx, cx, cy - 5, 20, 7, 0, 'rgba(255, 240, 230, 0.26)');
  ctx.strokeStyle = 'rgba(138, 76, 54, 0.46)';
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 23 * dir, cy - 4);
  ctx.quadraticCurveTo(cx, cy - 15.5, cx + 23 * dir, cy - 3);
  ctx.stroke();

  // Clip to almond eye aperture for sclera + iris
  ctx.save();
  eyePath();
  ctx.clip();

  // 1. Sclera base + spherical corner ambient occlusion
  const scleraGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 24);
  scleraGrad.addColorStop(0, '#FCF9F7');
  scleraGrad.addColorStop(0.68, '#EAE0DB');
  scleraGrad.addColorStop(1, '#CDBBB4');
  ctx.fillStyle = scleraGrad;
  ctx.fillRect(cx - 26, cy - 14, 52, 28);

  // Inner caruncle (tear duct) soft pink warmth
  drawSoftRadial(ctx, cx - 20 * dir, cy + 1.5, 5.5, 'rgba(208, 118, 108, 0.65)');

  // 2. Detailed Warm Hazel-Espresso Iris
  const irisX = cx;
  const irisY = cy - 0.5;
  const irisR = 8.4;

  // Outer iris limbal ring & base gradient
  const irisGrad = ctx.createRadialGradient(irisX, irisY, 1.5, irisX, irisY, irisR);
  irisGrad.addColorStop(0, '#785032');
  irisGrad.addColorStop(0.45, '#5E3D24');
  irisGrad.addColorStop(0.82, '#3D2516');
  irisGrad.addColorStop(1, '#23140B');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(irisX, irisY, irisR, 0, Math.PI * 2);
  ctx.fill();

  // Radial iris fiber strokes for photorealistic iris texture
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const shade = i % 2 === 0 ? 'rgba(176, 128, 82, 0.34)' : 'rgba(218, 174, 118, 0.22)';
    ctx.strokeStyle = shade;
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(irisX + Math.cos(a) * 2.8, irisY + Math.sin(a) * 2.8);
    ctx.lineTo(irisX + Math.cos(a) * (irisR - 1.1), irisY + Math.sin(a) * (irisR - 1.1));
    ctx.stroke();
  }

  // Deep Pupil
  ctx.fillStyle = '#120C09';
  ctx.beginPath();
  ctx.arc(irisX, irisY, 3.3, 0, Math.PI * 2);
  ctx.fill();

  // Upper eyelid cast shadow across top of sclera & iris
  const lidShadow = ctx.createLinearGradient(cx, cy - 10, cx, cy + 2);
  lidShadow.addColorStop(0, 'rgba(54, 28, 20, 0.54)');
  lidShadow.addColorStop(0.55, 'rgba(54, 28, 20, 0.22)');
  lidShadow.addColorStop(1, 'rgba(54, 28, 20, 0)');
  ctx.fillStyle = lidShadow;
  ctx.fillRect(cx - 25, cy - 12, 50, 14);

  // Studio Softbox Catchlight (top-left key light reflection) + tiny secondary bounce
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.beginPath();
  ctx.ellipse(irisX - 2.6, irisY - 2.4, 1.85, 1.35, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 252, 246, 0.65)';
  ctx.beginPath();
  ctx.arc(irisX + 2.3, irisY + 2.1, 0.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore(); // end eye clip

  // Lower waterline subtle light & lower lash shadow
  ctx.strokeStyle = 'rgba(235, 188, 174, 0.72)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(cx - 18 * dir, cy + 2.5);
  ctx.bezierCurveTo(cx - 9 * dir, cy + 8, cx + 9 * dir, cy + 8, cx + 19 * dir, cy + 2);
  ctx.stroke();

  // Upper lash line
  ctx.strokeStyle = '#2B1913';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 22 * dir, cy + 1.5);
  ctx.bezierCurveTo(cx - 12 * dir, cy - 10, cx + 10 * dir, cy - 9.5, cx + 21 * dir, cy + 1);
  ctx.stroke();

  // Individually tapered curved upper eyelashes
  ctx.strokeStyle = '#24140F';
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    const lx = cx + (-18 + t * 38) * dir;
    const arch = Math.sin(t * Math.PI);
    const ly = cy + 0.5 - arch * 8.2;
    const len = 4.2 + t * 3.8 + arch * 1.4;
    ctx.lineWidth = 0.75 + t * 0.45;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.quadraticCurveTo(
      lx + (t * 4.5 + 1.2) * dir,
      ly - len * 0.65,
      lx + (t * 7.2 + 2.4) * dir,
      ly - len
    );
    ctx.stroke();
  }

  // Delicate subtle lower lashes
  ctx.strokeStyle = 'rgba(54, 34, 26, 0.55)';
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const lx = cx + (-12 + t * 26) * dir;
    const ly = cy + 4.8 + Math.sin(t * Math.PI) * 2.2;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + (t * 2.5 + 0.5) * dir, ly + 2.8);
    ctx.stroke();
  }

  ctx.restore();
}

function drawEyebrow(ctx: CanvasRenderingContext2D, cx: number, cy: number, dir: number): void {
  ctx.save();
  ctx.fillStyle = 'rgba(66, 42, 32, 0.36)';
  ctx.beginPath();
  ctx.moveTo(cx - 26 * dir, cy + 4);
  ctx.quadraticCurveTo(cx - 2 * dir, cy - 7, cx + 27 * dir, cy + 2);
  ctx.quadraticCurveTo(cx - 2 * dir, cy - 0.5, cx - 26 * dir, cy + 7);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(48, 30, 22, 0.82)';
  ctx.lineWidth = 1.0;
  ctx.lineCap = 'round';
  for (let i = 0; i < 20; i++) {
    const t = i / 19;
    const bx = cx + (-24 + t * 49) * dir;
    const archY = cy + 4 - Math.sin(t * Math.PI) * 6.2;
    ctx.beginPath();
    ctx.moveTo(bx, archY + 2.6);
    ctx.lineTo(bx + (3.2 + t * 2.8) * dir, archY - 3.4 + t * 1.5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLips(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save();

  drawSoftRadial(ctx, cx - 35, cy + 1, 8.5, 'rgba(130, 64, 52, 0.30)');
  drawSoftRadial(ctx, cx + 35, cy + 1, 8.5, 'rgba(130, 64, 52, 0.30)');

  // Upper lip
  ctx.beginPath();
  ctx.moveTo(cx - 35, cy + 1);
  ctx.quadraticCurveTo(cx - 16, cy - 10, cx - 5, cy - 6);
  ctx.quadraticCurveTo(cx, cy - 4, cx + 5, cy - 6);
  ctx.quadraticCurveTo(cx + 16, cy - 10, cx + 35, cy + 1);
  ctx.quadraticCurveTo(cx, cy + 4, cx - 35, cy + 1);
  ctx.closePath();

  const upperGrad = ctx.createLinearGradient(cx, cy - 10, cx, cy + 3);
  upperGrad.addColorStop(0, '#DA857C');
  upperGrad.addColorStop(0.65, '#C06861');
  upperGrad.addColorStop(1, '#A44F49');
  ctx.fillStyle = upperGrad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 240, 234, 0.48)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx - 9, cy - 7.5);
  ctx.quadraticCurveTo(cx, cy - 4.2, cx + 9, cy - 7.5);
  ctx.stroke();

  // Lower lip
  ctx.beginPath();
  ctx.moveTo(cx - 33, cy + 1);
  ctx.quadraticCurveTo(cx, cy + 4, cx + 33, cy + 1);
  ctx.bezierCurveTo(cx + 25, cy + 20, cx - 25, cy + 20, cx - 33, cy + 1);
  ctx.closePath();

  const lowerGrad = ctx.createLinearGradient(cx, cy + 1, cx, cy + 19);
  lowerGrad.addColorStop(0, '#CE776E');
  lowerGrad.addColorStop(0.45, '#E99F96');
  lowerGrad.addColorStop(0.85, '#CF7971');
  lowerGrad.addColorStop(1, '#B45F58');
  ctx.fillStyle = lowerGrad;
  ctx.fill();

  // Subtle organic vertical lip texture creases
  ctx.strokeStyle = 'rgba(148, 66, 62, 0.16)';
  ctx.lineWidth = 0.75;
  for (let i = -4; i <= 4; i++) {
    const lx = cx + i * 5.2;
    ctx.beginPath();
    ctx.moveTo(lx, cy + 3);
    ctx.quadraticCurveTo(lx + i * 0.4, cy + 9, lx + i * 0.6, cy + 15);
    ctx.stroke();
  }

  // Center mouth occlusion
  ctx.strokeStyle = 'rgba(104, 38, 34, 0.68)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy + 1);
  ctx.quadraticCurveTo(cx, cy + 4.8, cx + 34, cy + 1);
  ctx.stroke();

  // Moist studio specular highlight on lower lip
  paintSoftBrushPlane(ctx, cx - 4, cy + 9.5, 11, 3.2, -0.05, 'rgba(255, 247, 244, 0.48)');
  paintSoftBrushPlane(ctx, cx + 9, cy + 9, 4.5, 1.8, 0.1, 'rgba(255, 250, 248, 0.36)');

  // Ambient occlusion under lower lip
  drawSoftRadial(ctx, cx, cy + 21, 19, 'rgba(134, 72, 54, 0.28)');
  ctx.restore();
}

/**
 * Renders the full zoomed/panned dynamic scene + touchscreen offset magnifier loupe.
 */
export function renderGameScene(
  ctx: CanvasRenderingContext2D,
  baseFaceCanvas: HTMLCanvasElement,
  _dpr: number,
  stage: GameStage,
  pimples: Pimple[],
  lotionDrops: LotionDrop[],
  particles: Particle[],
  pointer: PointerState,
  view: ViewTransform,
  stage1Tool: Stage1ToolId,
  stage2Tool: Stage2ToolId,
  timeSec: number,
  resultGlowProgress: number,
  lockedPimpleId: number | null
): void {
  // 1. Apply camera zoom & pan transform
  ctx.save();
  ctx.translate(CANVAS_WIDTH / 2 + view.panX, CANVAS_HEIGHT / 2 + view.panY);
  ctx.scale(view.zoom, view.zoom);
  ctx.translate(-CANVAS_WIDTH / 2, -CANVAS_HEIGHT / 2);

  ctx.drawImage(baseFaceCanvas, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  renderWorldContent(
    ctx,
    stage,
    pimples,
    lotionDrops,
    particles,
    stage1Tool,
    stage2Tool,
    timeSec,
    resultGlowProgress,
    lockedPimpleId
  );

  // Active tool cursor inside zoomed world coordinates
  if (stage !== 'STAGE_3_RESULT' && pointer.isInside && !view.panMode) {
    if (stage === 'STAGE_1_EXTRACT') {
      drawStage1ToolCursor(ctx, stage1Tool, pointer, timeSec, view.zoom);
    } else if (stage === 'STAGE_2_SOOTHE') {
      drawStage2ToolCursor(ctx, stage2Tool, pointer, timeSec, view.zoom);
    }
  }

  ctx.restore();

  // 2. Touchscreen Offset Crosshair & Live Optical Magnifier Loupe
  if (
    stage !== 'STAGE_3_RESULT' &&
    pointer.isInside &&
    pointer.pointerType === 'touch' &&
    pointer.active &&
    !view.panMode
  ) {
    drawTouchMagnifierLoupe(
      ctx,
      baseFaceCanvas,
      stage,
      pimples,
      lotionDrops,
      particles,
      pointer,
      view,
      stage1Tool,
      stage2Tool,
      timeSec,
      resultGlowProgress,
      lockedPimpleId
    );
  }
}

function renderWorldContent(
  ctx: CanvasRenderingContext2D,
  stage: GameStage,
  pimples: Pimple[],
  lotionDrops: LotionDrop[],
  particles: Particle[],
  _stage1Tool: Stage1ToolId,
  _stage2Tool: Stage2ToolId,
  timeSec: number,
  resultGlowProgress: number,
  lockedPimpleId: number | null
): void {
  if (stage === 'STAGE_3_RESULT') {
    const glowAlpha = 0.18 * Math.min(1, resultGlowProgress);
    drawSoftRadial(ctx, 145, 290, 56, `rgba(255, 250, 244, ${glowAlpha * 1.4})`);
    drawSoftRadial(ctx, 275, 290, 56, `rgba(255, 250, 244, ${glowAlpha * 1.3})`);
    drawSoftRadial(ctx, 208, 156, 76, `rgba(255, 250, 244, ${glowAlpha})`);
  }

  for (const p of pimples) {
    drawPimpleOrRecoverySpot(ctx, p, stage, timeSec, p.id === lockedPimpleId);
  }

  if (stage === 'STAGE_2_SOOTHE') {
    for (const drop of lotionDrops) {
      drawLotionDrop(ctx, drop);
    }
  }

  for (const pt of particles) {
    drawParticle(ctx, pt);
  }
}

function drawTouchMagnifierLoupe(
  ctx: CanvasRenderingContext2D,
  baseFaceCanvas: HTMLCanvasElement,
  stage: GameStage,
  pimples: Pimple[],
  lotionDrops: LotionDrop[],
  particles: Particle[],
  pointer: PointerState,
  view: ViewTransform,
  stage1Tool: Stage1ToolId,
  stage2Tool: Stage2ToolId,
  timeSec: number,
  resultGlowProgress: number,
  lockedPimpleId: number | null
): void {
  const toView = (wx: number, wy: number) => ({
    vx: (wx - CANVAS_WIDTH / 2) * view.zoom + CANVAS_WIDTH / 2 + view.panX,
    vy: (wy - CANVAS_HEIGHT / 2) * view.zoom + CANVAS_HEIGHT / 2 + view.panY,
  });

  const targetV = toView(pointer.x, pointer.y);
  const fingerV = toView(pointer.rawX, pointer.rawY);

  const loupeR = 35;
  const loupeVx = Math.max(loupeR + 8, Math.min(CANVAS_WIDTH - loupeR - 8, targetV.vx));
  const loupeVy = Math.max(loupeR + 8, targetV.vy - 50);

  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.74)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(fingerV.vx, fingerV.vy, 10, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = 'rgba(122, 92, 76, 0.45)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(fingerV.vx, fingerV.vy - 10);
  ctx.lineTo(targetV.vx, targetV.vy);
  ctx.stroke();
  ctx.setLineDash([]);

  // Exact pinpoint crosshair at tool tip
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(targetV.vx, targetV.vy, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(77, 139, 118, 0.95)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(targetV.vx - 9, targetV.vy);
  ctx.lineTo(targetV.vx - 3, targetV.vy);
  ctx.moveTo(targetV.vx + 3, targetV.vy);
  ctx.lineTo(targetV.vx + 9, targetV.vy);
  ctx.moveTo(targetV.vx, targetV.vy - 9);
  ctx.lineTo(targetV.vx, targetV.vy - 3);
  ctx.moveTo(targetV.vx, targetV.vy + 3);
  ctx.lineTo(targetV.vx, targetV.vy + 9);
  ctx.stroke();

  // Magnifier Shadow
  ctx.save();
  ctx.shadowColor = 'rgba(48, 30, 20, 0.28)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(loupeVx, loupeVy, loupeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Live Optical Magnifier View centered on (pointer.x, pointer.y)
  ctx.save();
  ctx.beginPath();
  ctx.arc(loupeVx, loupeVy, loupeR, 0, Math.PI * 2);
  ctx.clip();

  const magScale = Math.max(1.9, view.zoom * 1.65);
  ctx.translate(loupeVx, loupeVy);
  ctx.scale(magScale, magScale);
  ctx.translate(-pointer.x, -pointer.y);

  ctx.drawImage(baseFaceCanvas, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  renderWorldContent(
    ctx,
    stage,
    pimples,
    lotionDrops,
    particles,
    stage1Tool,
    stage2Tool,
    timeSec,
    resultGlowProgress,
    lockedPimpleId
  );

  // Fine reticle inside magnifier
  ctx.strokeStyle = 'rgba(77, 139, 118, 0.85)';
  ctx.lineWidth = 1.1 / magScale;
  ctx.beginPath();
  ctx.arc(pointer.x, pointer.y, 5 / magScale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Crisp Glass Rim
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(loupeVx, loupeVy, loupeR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(128, 98, 82, 0.36)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(loupeVx, loupeVy, loupeR + 1.2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawPimpleOrRecoverySpot(
  ctx: CanvasRenderingContext2D,
  p: Pimple,
  stage: GameStage,
  timeSec: number,
  isLocked: boolean
): void {
  const { x, y, radius } = p;

  if (stage === 'STAGE_2_SOOTHE') {
    const effectiveRed = Math.max(
      0,
      p.redness * (1 - p.lotionAmount * 0.22 - p.blendedAmount * 0.36 - p.cooledAmount * 0.45)
    );

    if (effectiveRed > 0.02) {
      const rHalo = radius * 1.95;
      const redGrad = ctx.createRadialGradient(x, y, 0, x, y, rHalo);
      redGrad.addColorStop(0, `rgba(214, 86, 76, ${0.42 * effectiveRed})`);
      redGrad.addColorStop(0.55, `rgba(220, 106, 94, ${0.22 * effectiveRed})`);
      redGrad.addColorStop(1, 'rgba(220, 106, 94, 0)');
      ctx.fillStyle = redGrad;
      ctx.beginPath();
      ctx.arc(x, y, rHalo, 0, Math.PI * 2);
      ctx.fill();
    }

    if (p.blendedAmount > 0.05) {
      const sheenR = radius * (1.55 + p.blendedAmount * 0.95);
      const sheenGrad = ctx.createRadialGradient(x, y, 0, x, y, sheenR);
      sheenGrad.addColorStop(
        0,
        `rgba(255, 253, 250, ${0.30 * p.blendedAmount * (1 - p.cooledAmount * 0.55)})`
      );
      sheenGrad.addColorStop(1, 'rgba(255, 253, 250, 0)');
      ctx.fillStyle = sheenGrad;
      ctx.beginPath();
      ctx.arc(x, y, sheenR, 0, Math.PI * 2);
      ctx.fill();
    }

    if (p.cooledAmount > 0.4) {
      ctx.fillStyle = `rgba(255, 252, 248, ${0.22 * p.cooledAmount})`;
      ctx.beginPath();
      ctx.arc(x - 1.5, y - 1.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (stage === 'STAGE_3_RESULT') {
    return;
  }

  // Stage 1: Wiped clean
  if (p.state === 'wiped') {
    const recoil = p.recoilSpring;
    const rScale = 1 + recoil * 0.25;
    const calmGrad = ctx.createRadialGradient(x, y, 0, x, y, radius * 1.35 * rScale);
    calmGrad.addColorStop(0, 'rgba(218, 120, 108, 0.22)');
    calmGrad.addColorStop(1, 'rgba(218, 120, 108, 0)');
    ctx.fillStyle = calmGrad;
    ctx.beginPath();
    ctx.arc(x, y, radius * 1.35 * rScale, 0, Math.PI * 2);
    ctx.fill();

    if (p.wipeSheen > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.42 * p.wipeSheen})`;
      ctx.beginPath();
      ctx.arc(x - 1, y - 1, radius * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // Stage 1: Extracted (with elastic recoil + realistic open pore & residue requiring wipe)
  if (p.state === 'extracted') {
    const recoil = p.recoilSpring;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1 + recoil * 0.28, 1 - recoil * 0.22);

    const haloR = radius * 1.65;
    const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, haloR);
    halo.addColorStop(0, 'rgba(212, 80, 72, 0.48)');
    halo.addColorStop(0.55, 'rgba(216, 98, 88, 0.18)');
    halo.addColorStop(1, 'rgba(216, 98, 88, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, haloR, 0, Math.PI * 2);
    ctx.fill();

    // Extracted open pore pit with subtle shadow rim
    ctx.fillStyle = `rgba(138, 52, 46, ${0.38 + Math.abs(recoil) * 0.3})`;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.24, 0, Math.PI * 2);
    ctx.fill();

    if (p.residue > 0.05) {
      const resR = radius * (0.52 + p.residue * 0.32);
      ctx.rotate(p.angle);

      // Realistic creamy + serum-tinted residue smudge requiring tissue wipe
      const resGrad = ctx.createRadialGradient(-resR * 0.25, -resR * 0.25, 0.5, 0, 0, resR);
      resGrad.addColorStop(0, `rgba(255, 250, 232, ${0.96 * p.residue})`);
      resGrad.addColorStop(0.6, `rgba(244, 224, 188, ${0.88 * p.residue})`);
      resGrad.addColorStop(1, `rgba(220, 168, 146, ${0.32 * p.residue})`);
      ctx.fillStyle = resGrad;
      ctx.beginPath();
      ctx.ellipse(1.2, 1.2, resR * 1.2, resR * 0.88, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tiny glossy fluid reflection on residue
      ctx.fillStyle = `rgba(255, 255, 255, ${0.82 * p.residue})`;
      ctx.beginPath();
      ctx.arc(-resR * 0.28, -resR * 0.22, Math.max(1.3, resR * 0.26), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Unpopped, Compressing, Extruding, Gripping, Suctioning, or Patching
  ctx.save();
  ctx.translate(x, y);

  // Subtle single-target lock ring when actively targeted
  if (isLocked) {
    ctx.strokeStyle = 'rgba(77, 139, 118, 0.58)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.55, 0, Math.PI * 2);
    ctx.stroke();
  }

  const indent = p.skinIndent;
  const tent = p.skinTent;
  const suc = p.suctionLift;
  const rise = p.coreRise;

  // 1. Inward Skin Compression / Dimpling (Squeeze & Loop Extractor)
  if (indent > 0.02) {
    const indentR = radius * (2.05 - indent * 0.42);
    const indentGrad = ctx.createRadialGradient(0, 0, radius * 0.28, 0, 0, indentR);
    indentGrad.addColorStop(0, `rgba(136, 60, 48, ${0.48 * indent})`);
    indentGrad.addColorStop(0.55, `rgba(162, 88, 70, ${0.28 * indent})`);
    indentGrad.addColorStop(1, 'rgba(162, 88, 70, 0)');
    ctx.fillStyle = indentGrad;
    ctx.beginPath();
    ctx.arc(0, 0, indentR, 0, Math.PI * 2);
    ctx.fill();

    // Pinched skin fold highlights flanking the compression dimple
    ctx.strokeStyle = `rgba(255, 240, 230, ${0.48 * indent})`;
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, radius * (1.42 - indent * 0.28), -0.92, 0.92);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, radius * (1.42 - indent * 0.28), Math.PI - 0.92, Math.PI + 0.92);
    ctx.stroke();
  }

  // 2. Tweezers Skin Tenting & Upward Stretch
  if (tent > 0.02) {
    const pullY = -tent * 12;
    const tentGrad = ctx.createLinearGradient(-radius, 2, radius, pullY);
    tentGrad.addColorStop(0, `rgba(244, 192, 170, ${0.92 * tent})`);
    tentGrad.addColorStop(0.55, `rgba(232, 166, 144, ${0.94 * tent})`);
    tentGrad.addColorStop(1, `rgba(202, 122, 102, ${0.92 * tent})`);

    ctx.fillStyle = tentGrad;
    ctx.beginPath();
    ctx.moveTo(-radius * 1.25, 2);
    ctx.quadraticCurveTo(-radius * 0.36, pullY * 0.62, -2.8, pullY);
    ctx.lineTo(2.8, pullY);
    ctx.quadraticCurveTo(radius * 0.36, pullY * 0.62, radius * 1.25, 2);
    ctx.closePath();
    ctx.fill();

    // Key-lit left tent ridge & shaded right tent ridge
    ctx.strokeStyle = `rgba(255, 244, 236, ${0.72 * tent})`;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-radius * 1.05, 1);
    ctx.quadraticCurveTo(-radius * 0.32, pullY * 0.62, -2.2, pullY);
    ctx.stroke();

    ctx.strokeStyle = `rgba(142, 74, 56, ${0.52 * tent})`;
    ctx.beginPath();
    ctx.moveTo(radius * 1.05, 1);
    ctx.quadraticCurveTo(radius * 0.32, pullY * 0.62, 2.2, pullY);
    ctx.stroke();
  }

  // 3. Suction Dome Lift (Vacuum)
  if (suc > 0.02) {
    const domeLiftY = -suc * 6.5;
    const domeShadow = ctx.createRadialGradient(0, 1.5, radius * 0.2, 0, 1.5, radius * 1.65);
    domeShadow.addColorStop(0, `rgba(148, 80, 64, ${0.38 * suc})`);
    domeShadow.addColorStop(1, 'rgba(148, 80, 64, 0)');
    ctx.fillStyle = domeShadow;
    ctx.beginPath();
    ctx.arc(0, 1.5, radius * 1.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(0, domeLiftY);
    ctx.scale(1 - suc * 0.08, 1 + suc * 0.26);
  } else if (indent > 0) {
    ctx.scale(1 - indent * 0.18, 1 + indent * 0.14);
  }

  // 4. Soft Outer Erythema (Redness) Halo
  const haloRadius =
    p.type === 'stubborn' ? radius * 2.15 : p.type === 'blemish' ? radius * 1.85 : radius * 1.55;
  const haloGrad = ctx.createRadialGradient(0, 0, radius * 0.22, 0, 0, haloRadius);
  if (p.type === 'stubborn') {
    haloGrad.addColorStop(0, 'rgba(186, 48, 44, 0.68)');
    haloGrad.addColorStop(0.5, 'rgba(208, 78, 66, 0.32)');
    haloGrad.addColorStop(1, 'rgba(208, 78, 66, 0)');
  } else if (p.type === 'blemish') {
    haloGrad.addColorStop(0, 'rgba(206, 68, 60, 0.56)');
    haloGrad.addColorStop(0.52, 'rgba(220, 102, 90, 0.24)');
    haloGrad.addColorStop(1, 'rgba(220, 102, 90, 0)');
  } else {
    haloGrad.addColorStop(0, 'rgba(218, 96, 88, 0.40)');
    haloGrad.addColorStop(0.58, 'rgba(228, 128, 118, 0.15)');
    haloGrad.addColorStop(1, 'rgba(228, 128, 118, 0)');
  }
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
  ctx.fill();

  // 5. 3D Base Contact AO Shadow (bottom-right offset opposite top-left studio key light)
  const domeR = radius * (0.74 + indent * 0.14);
  ctx.fillStyle = 'rgba(116, 46, 36, 0.28)';
  ctx.beginPath();
  ctx.ellipse(domeR * 0.18, domeR * 0.22, domeR * 0.98, domeR * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();

  // 6. Raised 3D Swollen Dome with Subsurface Scattering
  const domeGrad = ctx.createRadialGradient(
    -domeR * 0.34,
    -domeR * 0.34,
    domeR * 0.08,
    0,
    0,
    domeR
  );
  if (p.type === 'stubborn') {
    domeGrad.addColorStop(0, '#F7BEA8');
    domeGrad.addColorStop(0.45, '#DC7662');
    domeGrad.addColorStop(0.82, '#B64D40');
    domeGrad.addColorStop(1, '#8A332A');
  } else if (p.type === 'blemish') {
    domeGrad.addColorStop(0, '#FCE5D0');
    domeGrad.addColorStop(0.48, '#E6917B');
    domeGrad.addColorStop(0.84, '#C46253');
    domeGrad.addColorStop(1, '#9E463B');
  } else {
    domeGrad.addColorStop(0, '#FFF6EA');
    domeGrad.addColorStop(0.55, '#F0BDA6');
    domeGrad.addColorStop(0.88, '#D28270');
    domeGrad.addColorStop(1, '#B36252');
  }
  ctx.fillStyle = domeGrad;
  ctx.beginPath();
  ctx.arc(0, 0, domeR, 0, Math.PI * 2);
  ctx.fill();

  // 7. Tiny Translucent Core Underneath + Emerging Extrusion Column
  const coreOffsetY = -tent * 12 - rise * 12.5;
  const coreR =
    p.type === 'whitehead'
      ? domeR * 0.50
      : p.type === 'blemish'
        ? domeR * 0.42
        : domeR * 0.36;

  if (rise > 0.04 || tent > 0.15) {
    const topY = coreOffsetY;
    const colW = coreR * (0.85 - rise * 0.25);
    const colGrad = ctx.createLinearGradient(0, 0, 0, topY);
    colGrad.addColorStop(0, p.type === 'stubborn' ? '#C49164' : '#F2DAA6');
    colGrad.addColorStop(1, p.type === 'stubborn' ? '#EED5AC' : '#FFFDF5');
    ctx.fillStyle = colGrad;
    ctx.beginPath();
    ctx.moveTo(-colW * 0.78, 0);
    ctx.quadraticCurveTo(-colW * 0.52, topY * 0.5, -colW * 0.42, topY);
    ctx.lineTo(colW * 0.42, topY);
    ctx.quadraticCurveTo(colW * 0.52, topY * 0.5, colW * 0.78, 0);
    ctx.closePath();
    ctx.fill();
  }

  ctx.save();
  ctx.translate(0, coreOffsetY);
  // Soft translucent membrane blending core beneath skin
  const coreGrad = ctx.createRadialGradient(-coreR * 0.24, -coreR * 0.24, 0.2, 0, 0, coreR);
  if (p.type === 'whitehead') {
    coreGrad.addColorStop(0, 'rgba(255, 255, 252, 0.95)');
    coreGrad.addColorStop(0.62, 'rgba(255, 244, 214, 0.82)');
    coreGrad.addColorStop(1, 'rgba(232, 202, 166, 0.25)');
  } else if (p.type === 'blemish') {
    coreGrad.addColorStop(0, 'rgba(255, 252, 240, 0.90)');
    coreGrad.addColorStop(0.65, 'rgba(244, 216, 168, 0.76)');
    coreGrad.addColorStop(1, 'rgba(214, 158, 118, 0.22)');
  } else {
    coreGrad.addColorStop(0, 'rgba(246, 224, 192, 0.88)');
    coreGrad.addColorStop(0.55, 'rgba(196, 142, 98, 0.78)');
    coreGrad.addColorStop(1, 'rgba(116, 68, 50, 0.28)');
  }
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, coreR, coreR * (1 + rise * 0.35 + tent * 0.3), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 8. Glossy Specular Highlight on Swollen Dome (sharp softbox glint)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.beginPath();
  ctx.ellipse(
    -domeR * 0.34,
    -domeR * 0.34,
    Math.max(1.2, domeR * 0.22),
    Math.max(0.9, domeR * 0.14),
    -0.6,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // 9. Hydrocolloid Patch with 2D Perspective Curl-Back Peel Animation
  if (p.state === 'patching') {
    const patchR = Math.max(11.5, radius * 1.38) * p.patchScale;
    const peel = p.peelingTimer;

    if (peel <= 0.01) {
      const patchGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, patchR);
      const absorbedAlpha = 0.25 + p.patchProgress * 0.58;
      patchGrad.addColorStop(0, `rgba(255, 252, 244, ${absorbedAlpha})`);
      patchGrad.addColorStop(0.45, `rgba(252, 248, 240, ${0.42 + p.patchProgress * 0.25})`);
      patchGrad.addColorStop(0.85, 'rgba(248, 244, 238, 0.35)');
      patchGrad.addColorStop(1, 'rgba(255, 255, 255, 0.55)');

      ctx.fillStyle = patchGrad;
      ctx.beginPath();
      ctx.arc(0, 0, patchR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle =
        p.patchProgress >= 0.95
          ? `rgba(105, 168, 142, ${0.65 + Math.sin(timeSec * 6) * 0.25})`
          : 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = p.patchProgress >= 0.95 ? 1.6 : 1.1;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, 0, patchR * 0.78, -Math.PI * 0.85, -Math.PI * 0.35);
      ctx.stroke();
    } else {
      ctx.save();
      ctx.rotate(p.peelAngle);

      const foldX = patchR * (1 - peel * 2.1);

      ctx.save();
      ctx.beginPath();
      ctx.rect(-patchR * 1.4, -patchR * 1.4, foldX + patchR * 1.4, patchR * 2.8);
      ctx.clip();

      ctx.fillStyle = 'rgba(252, 248, 240, 0.55)';
      ctx.beginPath();
      ctx.arc(0, 0, patchR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

      const shadowW = Math.max(2, (patchR - foldX) * 0.55);
      ctx.fillStyle = `rgba(110, 62, 46, ${0.24 * (1 - peel * 0.6)})`;
      ctx.beginPath();
      ctx.ellipse(foldX - 2, 2, shadowW, patchR * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();

      const liftSpan = Math.min(patchR * 1.9, (patchR - foldX) * 0.92);
      const liftY = -peel * 12;
      ctx.save();
      ctx.translate(foldX, liftY * 0.25);
      ctx.scale(0.85, 1 - peel * 0.15);

      const flapGrad = ctx.createLinearGradient(0, 0, -liftSpan, -6);
      flapGrad.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
      flapGrad.addColorStop(0.4, 'rgba(244, 238, 228, 0.86)');
      flapGrad.addColorStop(1, 'rgba(255, 252, 246, 0.74)');
      ctx.fillStyle = flapGrad;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 1.2;

      ctx.beginPath();
      ctx.ellipse(
        -liftSpan * 0.45,
        liftY * 0.45,
        liftSpan * 0.52,
        patchR * 0.88,
        -0.18,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.stroke();

      if (peel > 0.2) {
        ctx.fillStyle = '#FFF7DE';
        ctx.beginPath();
        ctx.arc(-liftSpan * 0.45, liftY * 0.45, coreR * 0.95, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.restore();
    }
  }

  ctx.restore();
}

function drawLotionDrop(ctx: CanvasRenderingContext2D, drop: LotionDrop): void {
  const { x, y, radius, thickness, spread, dropScale, spreadAngle, stretchX, stretchY } = drop;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dropScale, dropScale);

  if (spread > 0.03) {
    ctx.save();
    ctx.rotate(spreadAngle);
    const veilRx = radius * (1.15 + spread * 2.2) * stretchX;
    const veilRy = radius * (1.1 + spread * 1.45) * stretchY;
    const veilAlpha = Math.min(0.34, spread * 0.34) * (0.28 + thickness * 0.72);

    ctx.scale(1, veilRy / Math.max(1, veilRx));
    const veilGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, veilRx);
    veilGrad.addColorStop(0, `rgba(255, 253, 250, ${veilAlpha})`);
    veilGrad.addColorStop(0.55, `rgba(250, 248, 244, ${veilAlpha * 0.6})`);
    veilGrad.addColorStop(1, 'rgba(250, 248, 244, 0)');
    ctx.fillStyle = veilGrad;
    ctx.beginPath();
    ctx.arc(0, 0, veilRx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (thickness > 0.03) {
    ctx.save();
    ctx.rotate(spread > 0.1 ? spreadAngle : drop.angle);
    const rx = radius * (0.4 + thickness * 0.65) * (1 + spread * 0.55);
    const ry = radius * (0.35 + thickness * 0.56) * (1 - spread * 0.12);

    ctx.fillStyle = `rgba(148, 96, 74, ${0.15 * thickness})`;
    ctx.beginPath();
    ctx.ellipse(1.5, 2.2, rx * 1.04, ry * 0.96, 0, 0, Math.PI * 2);
    ctx.fill();

    const creamGrad = ctx.createRadialGradient(-rx * 0.25, -ry * 0.25, rx * 0.08, 0, 0, rx);
    creamGrad.addColorStop(0, `rgba(255, 255, 255, ${0.98 * thickness})`);
    creamGrad.addColorStop(0.65, `rgba(250, 246, 240, ${0.93 * thickness})`);
    creamGrad.addColorStop(1, `rgba(232, 224, 214, ${0.84 * thickness})`);
    ctx.fillStyle = creamGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(255, 255, 255, ${0.86 * thickness})`;
    ctx.beginPath();
    ctx.ellipse(-rx * 0.26, -ry * 0.24, rx * 0.28, ry * 0.18, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawParticle(ctx: CanvasRenderingContext2D, pt: Particle): void {
  const t = Math.max(0, pt.life / pt.maxLife);
  const alpha = pt.alpha * t;
  if (alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(pt.x, pt.y);
  if (pt.angle) ctx.rotate(pt.angle);

  if (pt.kind === 'sparkle') {
    const r = pt.radius * (0.65 + 0.35 * Math.sin((1 - t) * Math.PI));
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.26, Math.sin(a + Math.PI / 4) * r * 0.26);
    }
    ctx.closePath();
    ctx.fill();
  } else if (pt.kind === 'ring') {
    ctx.strokeStyle = pt.color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, pt.radius * (1 + (1 - t) * 1.4), 0, Math.PI * 2);
    ctx.stroke();
  } else if (pt.kind === 'ribbon') {
    ctx.strokeStyle = pt.color;
    ctx.lineWidth = pt.radius;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, 2);
    ctx.quadraticCurveTo(0, -4, 5, 1);
    ctx.stroke();
  } else {
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(0, 0, pt.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawStage1ToolCursor(
  ctx: CanvasRenderingContext2D,
  tool: Stage1ToolId,
  pointer: PointerState,
  timeSec: number,
  zoom: number
): void {
  const { x, y, active } = pointer;
  const invZ = 1 / Math.max(1, zoom * 0.85);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(invZ, invZ);

  // Subtle pinpoint crosshair center dot so player always knows exact lock tip
  ctx.fillStyle = 'rgba(77, 139, 118, 0.78)';
  ctx.beginPath();
  ctx.arc(0, 0, 1.5, 0, Math.PI * 2);
  ctx.fill();

  switch (tool) {
    case 'finger': {
      const spread = active ? 8 : 14;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * spread, 9);
        ctx.rotate(side * (active ? -0.34 : -0.18));
        ctx.fillStyle = 'rgba(243, 198, 174, 0.94)';
        ctx.strokeStyle = 'rgba(166, 108, 84, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(-7, -11, 14, 26, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 245, 240, 0.85)';
        ctx.beginPath();
        ctx.roundRect(-4.5, -9, 9, 8, 4);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'loop': {
      ctx.rotate(-0.55);
      const steelGrad = ctx.createLinearGradient(0, -4, 0, 4);
      steelGrad.addColorStop(0, '#E8ECEF');
      steelGrad.addColorStop(0.5, '#FFFFFF');
      steelGrad.addColorStop(1, '#AEB8C2');
      ctx.fillStyle = steelGrad;
      ctx.strokeStyle = '#6B7785';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(8, -2.5, 42, 5, 2.5);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = active ? '#4C5966' : '#7B8794';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, active ? 7.2 : 8.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(0, 0, active ? 7.2 : 8.5, -Math.PI * 0.8, -Math.PI * 0.2);
      ctx.stroke();
      break;
    }

    case 'lancet': {
      ctx.rotate(-0.48);
      const pinch = active ? 1.3 : 5.2;
      ctx.strokeStyle = '#6B7785';
      ctx.fillStyle = '#E6EBF0';
      ctx.lineWidth = 1.1;

      ctx.beginPath();
      ctx.moveTo(0, -pinch * 0.5);
      ctx.lineTo(44, -6);
      ctx.lineTo(44, -2);
      ctx.lineTo(4, -pinch * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, pinch * 0.5);
      ctx.lineTo(44, 6);
      ctx.lineTo(44, 2);
      ctx.lineTo(4, pinch * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(200, 109, 94, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'vacuum': {
      if (active) {
        ctx.strokeStyle = 'rgba(130, 196, 182, 0.55)';
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 2; i++) {
          const r = 10 + ((timeSec * 24 + i * 9) % 14);
          ctx.globalAlpha = Math.max(0, 1 - (r - 10) / 14);
          ctx.beginPath();
          ctx.arc(0, 0, 24 - r, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      const nozzleGrad = ctx.createRadialGradient(-4, -4, 1.5, 0, 0, 14);
      nozzleGrad.addColorStop(0, 'rgba(255, 255, 255, 0.36)');
      nozzleGrad.addColorStop(0.7, 'rgba(205, 238, 232, 0.22)');
      nozzleGrad.addColorStop(1, 'rgba(135, 190, 178, 0.35)');
      ctx.fillStyle = nozzleGrad;
      ctx.strokeStyle = active ? '#4D8B76' : 'rgba(110, 130, 128, 0.72)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.rotate(-0.6);
      ctx.fillStyle = 'rgba(245, 252, 250, 0.75)';
      ctx.strokeStyle = 'rgba(130, 155, 152, 0.75)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(11, -4.5, 36, 9, 4);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'patch': {
      ctx.fillStyle = 'rgba(255, 253, 246, 0.65)';
      ctx.strokeStyle = '#73A690';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([3, 2]);
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }

    case 'tissue': {
      ctx.rotate(-0.22);
      ctx.shadowColor = 'rgba(110, 80, 65, 0.14)';
      ctx.shadowBlur = 8;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.strokeStyle = 'rgba(195, 182, 174, 0.75)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-18, -14, 36, 28, 8);
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(218, 208, 200, 0.55)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-11, -7);
      ctx.lineTo(11, -7);
      ctx.moveTo(-13, 0);
      ctx.lineTo(13, 0);
      ctx.moveTo(-11, 7);
      ctx.lineTo(11, 7);
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

function drawStage2ToolCursor(
  ctx: CanvasRenderingContext2D,
  tool: Stage2ToolId,
  pointer: PointerState,
  _timeSec: number,
  zoom: number
): void {
  const { x, y, active, rollerPhase } = pointer;
  const invZ = 1 / Math.max(1, zoom * 0.85);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(invZ, invZ);

  switch (tool) {
    case 'lotion': {
      ctx.rotate(-0.52);
      ctx.fillStyle = '#F7F3EE';
      ctx.strokeStyle = '#B8AAA0';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(14, -10, 34, 20, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#6E9F8B';
      ctx.fillRect(22, -9, 14, 18);

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(3, -3.5);
      ctx.lineTo(14, -6);
      ctx.lineTo(14, 6);
      ctx.lineTo(3, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, active ? 5.5 : 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(180, 165, 155, 0.5)';
      ctx.stroke();
      break;
    }

    case 'spatula': {
      ctx.rotate(-0.48);
      ctx.fillStyle = '#E7D8CE';
      ctx.strokeStyle = '#B49F92';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(12, -3.5, 36, 7, 3.5);
      ctx.fill();
      ctx.stroke();

      const bladeGrad = ctx.createLinearGradient(-16, -9, 14, 9);
      bladeGrad.addColorStop(0, '#96C5B2');
      bladeGrad.addColorStop(1, '#689F8A');
      ctx.fillStyle = bladeGrad;
      ctx.strokeStyle = '#4B7D6A';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(-16, -9, 28, 18, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.roundRect(-12, -6, 18, 3.5, 2);
      ctx.fill();
      break;
    }

    case 'roller': {
      ctx.rotate(-0.45);
      const goldGrad = ctx.createLinearGradient(14, -3, 14, 3);
      goldGrad.addColorStop(0, '#F0CBB8');
      goldGrad.addColorStop(0.5, '#D8A28B');
      goldGrad.addColorStop(1, '#B37A64');
      ctx.fillStyle = goldGrad;
      ctx.beginPath();
      ctx.roundRect(12, -3.2, 36, 6.4, 3);
      ctx.fill();

      ctx.strokeStyle = '#C9907A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(6, 0);
      ctx.lineTo(6, -18);
      ctx.lineTo(-2, -18);
      ctx.stroke();

      const jadeGrad = ctx.createLinearGradient(-9, -18, 9, 18);
      jadeGrad.addColorStop(0, '#78B89C');
      jadeGrad.addColorStop(0.45, '#4F9176');
      jadeGrad.addColorStop(0.85, '#3E7A61');
      jadeGrad.addColorStop(1, '#66A68B');
      ctx.fillStyle = jadeGrad;
      ctx.strokeStyle = '#336751';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(-10, -19, 16, 38, 6);
      ctx.fill();
      ctx.stroke();

      const stripeY = ((rollerPhase * 12) % 24) - 12;
      ctx.fillStyle = 'rgba(212, 245, 228, 0.38)';
      ctx.beginPath();
      ctx.roundRect(-8, stripeY - 2, 12, 4, 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}
