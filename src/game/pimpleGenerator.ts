import { FaceZone, Pimple, PimpleType } from './types';

export const CANVAS_WIDTH = 420;
export const CANVAS_HEIGHT = 540;

interface ZoneQuota {
  zone: FaceZone;
  count: number;
}

const ZONE_QUOTAS: ZoneQuota[] = [
  { zone: 'forehead', count: 15 },
  { zone: 'nose', count: 9 },
  { zone: 'leftCheek', count: 12 },
  { zone: 'rightCheek', count: 12 },
  { zone: 'chin', count: 2 },
];

/**
 * Checks if a candidate point (x, y) lies cleanly inside the requested anatomical zone
 * while keeping clear of eyes, eyebrows, nostrils, lips, and outer jawline edges.
 */
function isPointInZone(x: number, y: number, zone: FaceZone): boolean {
  // Keep away from closed eyes and eyebrows
  const distLeftEye = Math.hypot((x - 146) / 34, (y - 224) / 26);
  const distRightEye = Math.hypot((x - 274) / 34, (y - 224) / 26);
  if (distLeftEye < 1 || distRightEye < 1) return false;

  // Keep away from lips
  const distMouth = Math.hypot((x - 210) / 46, (y - 382) / 24);
  if (distMouth < 1) return false;

  // Keep away from nostrils
  const distLeftNostril = Math.hypot(x - 190, y - 315);
  const distRightNostril = Math.hypot(x - 230, y - 315);
  if (distLeftNostril < 11 || distRightNostril < 11) return false;

  // Overall face boundary check (oval-tapered jaw)
  const faceDx = (x - 210) / 128;
  const faceDy = (y - 272) / 176;
  if (faceDx * faceDx + faceDy * faceDy > 0.92) return false;

  switch (zone) {
    case 'forehead': {
      // Smooth arch below spa headband (y > 122) and above eyebrows (y < 188)
      if (y < 123 || y > 188) return false;
      const archCurve = 123 + Math.pow((x - 210) / 106, 2) * 20;
      if (y < archCurve) return false;
      return x >= 112 && x <= 308;
    }
    case 'nose': {
      // Nose bridge + nose tip + nasal wings
      if (y >= 224 && y <= 286) {
        return Math.abs(x - 210) <= 15;
      }
      if (y > 286 && y <= 318) {
        return Math.abs(x - 210) <= 22;
      }
      return false;
    }
    case 'leftCheek': {
      const dx = (x - 134) / 43;
      const dy = (y - 312) / 56;
      return dx * dx + dy * dy <= 1 && x <= 176 && y >= 256 && y <= 368;
    }
    case 'rightCheek': {
      const dx = (x - 286) / 43;
      const dy = (y - 312) / 56;
      return dx * dx + dy * dy <= 1 && x >= 244 && y >= 256 && y <= 368;
    }
    case 'chin': {
      const dx = (x - 210) / 38;
      const dy = (y - 422) / 18;
      return dx * dx + dy * dy <= 1 && y >= 406 && y <= 438;
    }
  }
}

function sampleCandidatePoint(zone: FaceZone): { x: number; y: number } {
  switch (zone) {
    case 'forehead':
      return {
        x: 112 + Math.random() * 196,
        y: 124 + Math.random() * 64,
      };
    case 'nose':
      return {
        x: 186 + Math.random() * 48,
        y: 224 + Math.random() * 94,
      };
    case 'leftCheek':
      return {
        x: 90 + Math.random() * 88,
        y: 256 + Math.random() * 112,
      };
    case 'rightCheek':
      return {
        x: 242 + Math.random() * 88,
        y: 256 + Math.random() * 112,
      };
    case 'chin':
      return {
        x: 174 + Math.random() * 72,
        y: 406 + Math.random() * 32,
      };
  }
}

/**
 * Generates 50 distinct randomized pimples across forehead, nose, cheeks, and chin
 * with guaranteed minimum spacing and varied stages/sizes.
 */
export function generateFiftyPimples(): Pimple[] {
  // Shuffle type pool of exact 50 items:
  // 20 small whiteheads, 18 raised blemishes, 12 stubborn spots
  const typePool: PimpleType[] = [
    ...Array<PimpleType>(20).fill('whitehead'),
    ...Array<PimpleType>(18).fill('blemish'),
    ...Array<PimpleType>(12).fill('stubborn'),
  ];
  for (let i = typePool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [typePool[i], typePool[j]] = [typePool[j], typePool[i]];
  }

  const pimples: Pimple[] = [];
  let typeIdx = 0;

  for (const quota of ZONE_QUOTAS) {
    let placed = 0;
    let attempts = 0;
    let minSpacing = quota.zone === 'nose' ? 16 : 20;

    while (placed < quota.count && attempts < 2000) {
      attempts++;
      if (attempts === 900) {
        minSpacing = Math.max(13, minSpacing - 3);
      }
      const pt = sampleCandidatePoint(quota.zone);
      if (!isPointInZone(pt.x, pt.y, quota.zone)) continue;

      const tooClose = pimples.some(
        (existing) => Math.hypot(existing.x - pt.x, existing.y - pt.y) < minSpacing
      );
      if (tooClose) continue;

      const type = typePool[typeIdx % typePool.length];
      typeIdx++;

      let radius = 7;
      if (type === 'whitehead') {
        radius = 5.4 + Math.random() * 2.1;
      } else if (type === 'blemish') {
        radius = 7.6 + Math.random() * 2.4;
      } else {
        radius = 9.0 + Math.random() * 2.6;
      }

      pimples.push({
        id: pimples.length + 1,
        x: pt.x,
        y: pt.y,
        radius,
        type,
        zone: quota.zone,
        state: 'unpopped',
        actionProgress: 0,
        residue: 0,
        redness: type === 'stubborn' ? 0.95 : type === 'blemish' ? 0.8 : 0.65,
        lotionAmount: 0,
        blendedAmount: 0,
        cooledAmount: 0,
        patchProgress: 0,
        angle: Math.random() * Math.PI * 2,
        skinIndent: 0,
        coreRise: 0,
        extractPhase: 0,
        extractTool: null,
        skinTent: 0,
        gripProgress: 0,
        recoilSpring: 0,
        recoilVel: 0,
        suctionLift: 0,
        patchScale: 1,
        peelingTimer: 0,
        peelAngle: -0.65 + (Math.random() - 0.5) * 0.4,
        wipeSheen: 0,
      });
      placed++;
    }
  }

  // Safety fallback if tight random spacing placed < 50
  let safetyAttempts = 0;
  while (pimples.length < 50 && safetyAttempts < 1500) {
    safetyAttempts++;
    const fallbackZones: FaceZone[] = ['forehead', 'leftCheek', 'rightCheek'];
    const z = fallbackZones[safetyAttempts % fallbackZones.length];
    const pt = sampleCandidatePoint(z);
    if (!isPointInZone(pt.x, pt.y, z)) continue;
    const tooClose = pimples.some(
      (existing) => Math.hypot(existing.x - pt.x, existing.y - pt.y) < 13
    );
    if (tooClose) continue;
    const type = typePool[pimples.length % typePool.length];
    pimples.push({
      id: pimples.length + 1,
      x: pt.x,
      y: pt.y,
      radius: type === 'whitehead' ? 6.2 : type === 'blemish' ? 8.4 : 9.8,
      type,
      zone: z,
      state: 'unpopped',
      actionProgress: 0,
      residue: 0,
      redness: 0.8,
      lotionAmount: 0,
      blendedAmount: 0,
      cooledAmount: 0,
      patchProgress: 0,
      angle: Math.random() * Math.PI * 2,
      skinIndent: 0,
      coreRise: 0,
      extractPhase: 0,
      extractTool: null,
      skinTent: 0,
      gripProgress: 0,
      recoilSpring: 0,
      recoilVel: 0,
      suctionLift: 0,
      patchScale: 1,
      peelingTimer: 0,
      peelAngle: -0.65,
      wipeSheen: 0,
    });
  }

  return pimples;
}
