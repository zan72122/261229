/**
 * js/textures.js
 * OKLCH Gamut-Mapped Color Engine (LUT-accelerated for fast startup on iPad/Desktop)
 * + 14 Distinct Runtime Canvas 2D Procedural PBR Texture Generators + Material BRDF Shader Hooks (v3)
 *
 * Key v3 Enhancements:
 * - Oak Wood (`generateOakWoodSet`): Eliminated zebra alternating plank lightness (ΔL <= 0.028 across single log cut),
 *   softened bevel seam & patina, replaced horizontal parallel sine stripes with per-plank elliptical domain-warped
 *   cathedral/quarter-sawn grain flow, oak vessel pores, medullary rays, and beeswax center wipe polish (roughness 0.34..0.44).
 * - Thin-Film Breath Bubble (`attachThinFilmBubbleShader` & `sleepBubbleMat`): Ultra-thin membrane (center alpha 0.010,
 *   rim max alpha 0.34, broad soft window/candle specular lobes, subtle 25% sakura/gold interference over milky sky tint).
 * - Distinct Surface BRDF Responses:
 *   * Subsurface peach-red wrap scattering on skin (`giantSkinMat`, `giantNoseBlushMat`, `giantCheekBlushMat`, `mousePinkMat`)
 *   * Micro-nap grazing rim sheen on fur & velvet (`mouseFurMat`, `mouseBellyMat`, `giantWaistcoatMat`, `windowCurtainMat`, `royalTapestryMat`, `slipperPlushMat`)
 *   * Sharp clearcoat porcelain glaze (`roughness: 0.08`), creamy cheese paste vs glossy wax rind, and deeper nocturnal castle masonry (`L=0.38`).
 */
(function (global) {
  'use strict';

  const LIN_LUT_SIZE = 4096;
  const LIN_TO_SRGB_LUT = new Uint8Array(LIN_LUT_SIZE);
  for (let i = 0; i < LIN_LUT_SIZE; i++) {
    const c = i / (LIN_LUT_SIZE - 1);
    const v = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    LIN_TO_SRGB_LUT[i] = Math.max(0, Math.min(255, Math.round(v * 255)));
  }

  const TRIG_STEPS = 3600;
  const COS_LUT = new Float32Array(TRIG_STEPS);
  const SIN_LUT = new Float32Array(TRIG_STEPS);
  for (let i = 0; i < TRIG_STEPS; i++) {
    const rad = (i * 0.1 * Math.PI) / 180;
    COS_LUT[i] = Math.cos(rad);
    SIN_LUT[i] = Math.sin(rad);
  }

  function linToByteFast(c) {
    if (c <= 0) return 0;
    if (c >= 1) return 255;
    return LIN_TO_SRGB_LUT[(c * 4095 + 0.5) | 0];
  }

  function makeRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function oklchToRgbRawFast(L, C, cosH, sinH) {
    const a = C * cosH;
    const b = C * sinH;
    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;
    return [
      +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    ];
  }

  const _scratchRgb = [0, 0, 0];
  function oklchWriteRgb(L, C, hDeg, outArr, offset) {
    const safeL = L < 0.04 ? 0.04 : (L > 0.90 ? 0.90 : L);
    let hIdx = (((hDeg % 360) + 360) % 360 * 10) | 0;
    if (hIdx >= TRIG_STEPS) hIdx = 0;
    const cosH = COS_LUT[hIdx];
    const sinH = SIN_LUT[hIdx];

    let hi = C > 0 ? C : 0;
    const a0 = hi * cosH;
    const b0 = hi * sinH;
    const l0_ = safeL + 0.3963377774 * a0 + 0.2158037573 * b0;
    const m0_ = safeL - 0.1055613458 * a0 - 0.0638541728 * b0;
    const s0_ = safeL - 0.0894841775 * a0 - 1.2914855480 * b0;
    const l0 = l0_ * l0_ * l0_;
    const m0 = m0_ * m0_ * m0_;
    const s0 = s0_ * s0_ * s0_;
    let rLin = +4.0767416621 * l0 - 3.3077115913 * m0 + 0.2309699292 * s0;
    let gLin = -1.2684380046 * l0 + 2.6097574011 * m0 - 0.3413193965 * s0;
    let bLin = -0.0041960863 * l0 - 0.7034186147 * m0 + 1.7076147010 * s0;

    if (rLin < 0 || rLin > 1 || gLin < 0 || gLin > 1 || bLin < 0 || bLin > 1) {
      let lo = 0;
      for (let i = 0; i < 12; i++) {
        const mid = (lo + hi) * 0.5;
        const test = oklchToRgbRawFast(safeL, mid, cosH, sinH);
        if (test[0] >= -0.001 && test[0] <= 1.001 && test[1] >= -0.001 && test[1] <= 1.001 && test[2] >= -0.001 && test[2] <= 1.001) {
          lo = mid;
          rLin = test[0];
          gLin = test[1];
          bLin = test[2];
        } else {
          hi = mid;
        }
      }
    }
    outArr[offset] = linToByteFast(rLin);
    outArr[offset + 1] = linToByteFast(gLin);
    outArr[offset + 2] = linToByteFast(bLin);
  }

  function oklchToRgb(L, C, hDeg) {
    oklchWriteRgb(L, C, hDeg, _scratchRgb, 0);
    return [_scratchRgb[0], _scratchRgb[1], _scratchRgb[2]];
  }

  function oklchCss(L, C, hDeg) {
    oklchWriteRgb(L, C, hDeg, _scratchRgb, 0);
    return `rgb(${_scratchRgb[0]},${_scratchRgb[1]},${_scratchRgb[2]})`;
  }

  function oklchHex(L, C, hDeg) {
    oklchWriteRgb(L, C, hDeg, _scratchRgb, 0);
    return (_scratchRgb[0] << 16) | (_scratchRgb[1] << 8) | _scratchRgb[2];
  }

  function oklchThreeColor(L, C, hDeg) {
    return new THREE.Color(oklchHex(L, C, hDeg));
  }

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  function buildMapsFromField(size, colorCanvas, heightField, roughField, repeatX, repeatY, labelPrefix) {
    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext('2d');
    const bImg = bCtx.createImageData(size, size);
    const bData = bImg.data;

    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = size;
    roughCanvas.height = size;
    const rCtx = roughCanvas.getContext('2d');
    const rImg = rCtx.createImageData(size, size);
    const rData = rImg.data;

    const len = size * size;
    for (let i = 0; i < len; i++) {
      let hByte = (heightField[i] * 255 + 0.5) | 0;
      if (hByte < 0) hByte = 0; else if (hByte > 255) hByte = 255;
      let rByte = (roughField[i] * 255 + 0.5) | 0;
      if (rByte < 8) rByte = 8; else if (rByte > 255) rByte = 255;
      const i4 = i << 2;
      bData[i4] = bData[i4 + 1] = bData[i4 + 2] = hByte;
      bData[i4 + 3] = 255;
      rData[i4] = rData[i4 + 1] = rData[i4 + 2] = rByte;
      rData[i4 + 3] = 255;
    }
    bCtx.putImageData(bImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    const configureTex = (canvas, isColor) => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX || 1, repeatY || 1);
      if (isColor && THREE.sRGBEncoding) {
        tex.encoding = THREE.sRGBEncoding;
      }
      tex.needsUpdate = true;
      return tex;
    };

    return {
      key: labelPrefix,
      size,
      mapName: `${labelPrefix}_map (${size}x${size})`,
      bumpName: `${labelPrefix}_bump (${size}x${size})`,
      roughName: `${labelPrefix}_rough (${size}x${size})`,
      map: configureTex(colorCanvas, true),
      bumpMap: configureTex(bumpCanvas, false),
      roughnessMap: configureTex(roughCanvas, false)
    };
  }

  function makeTileNoise(gridSize, seed) {
    const rng = makeRng(seed);
    const grid = new Float32Array(gridSize * gridSize);
    for (let i = 0; i < grid.length; i++) grid[i] = rng();
    return function (u, v) {
      const uf = u - Math.floor(u);
      const vf = v - Math.floor(v);
      const x = uf * gridSize;
      const y = vf * gridSize;
      const x0 = x | 0;
      const y0 = y | 0;
      const x1 = x0 + 1 === gridSize ? 0 : x0 + 1;
      const y1 = y0 + 1 === gridSize ? 0 : y0 + 1;
      const fx = x - x0;
      const fy = y - y0;
      const sx = fx * fx * (3 - 2 * fx);
      const sy = fy * fy * (3 - 2 * fy);
      const row0 = y0 * gridSize;
      const row1 = y1 * gridSize;
      const n00 = grid[row0 + x0];
      const n10 = grid[row0 + x1];
      const n01 = grid[row1 + x0];
      const n11 = grid[row1 + x1];
      const nx0 = n00 + (n10 - n00) * sx;
      const nx1 = n01 + (n11 - n01) * sx;
      return nx0 + (nx1 - nx0) * sy;
    };
  }

  // 1. Castle Floor Stone (1024x1024)
  function generateCastleStoneSet() {
    const size = 1024;
    const inv = 1 / size;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const height = new Float32Array(size * size);
    const rough = new Float32Array(size * size);

    const nLow = makeTileNoise(8, 101);
    const nMid = makeTileNoise(24, 102);
    const nFine = makeTileNoise(96, 103);

    const rows = 6;
    const cols = 4;
    for (let y = 0; y < size; y++) {
      const v = y * inv;
      const row = (v * rows) | 0;
      const rowFrac = v * rows - row;
      const stagger = (row & 1) * 0.5;
      const rowBase = y * size;
      for (let x = 0; x < size; x++) {
        const u = x * inv;
        const colVal = (u * cols + stagger) % cols;
        const col = colVal | 0;
        const colFrac = colVal - col;

        const blockSeed = ((row * 17 + col * 31) % 19) * 0.05263;
        const warp = (nMid(u, v) - 0.5) * 0.038;
        const edgeY = (rowFrac < 0.5 ? rowFrac : 1 - rowFrac) + warp;
        const edgeX = (colFrac < 0.5 ? colFrac : 1 - colFrac) * 1.4 + warp;
        const edge = edgeX < edgeY ? edgeX : edgeY;

        let mortarMask = (edge - 0.042) * 28.0;
        if (mortarMask < 0) mortarMask = 0; else if (mortarMask > 1) mortarMask = 1;
        const grain = nFine(u, v) * 0.5 + nMid(u * 2, v * 2) * 0.35 + nLow(u, v) * 0.15;

        const idx = rowBase + x;
        height[idx] = mortarMask * (0.60 + grain * 0.36) + (1 - mortarMask) * (0.10 + grain * 0.10);
        rough[idx] = mortarMask * (0.56 + (1 - grain) * 0.28) + (1 - mortarMask) * 0.95;

        const L = mortarMask * (0.52 + (blockSeed - 0.5) * 0.10 + (grain - 0.5) * 0.08) + (1 - mortarMask) * 0.18;
        const C = mortarMask * (0.028 + blockSeed * 0.018) + (1 - mortarMask) * 0.015;
        const i4 = idx << 2;
        oklchWriteRgb(L, C, 65 + blockSeed * 30, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 3, 3, 'castleStone');
  }

  // 2. Castle Wall Brick / Masonry (512x512)
  function generateWallBrickSet() {
    const size = 512;
    const inv = 1 / size;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const height = new Float32Array(size * size);
    const rough = new Float32Array(size * size);

    const nMid = makeTileNoise(18, 201);
    const nFine = makeTileNoise(72, 202);
    const rows = 8;
    const cols = 4;

    for (let y = 0; y < size; y++) {
      const v = y * inv;
      const row = (v * rows) | 0;
      const rf = v * rows - row;
      const off = (row & 1) * 0.5;
      const rowBase = y * size;
      for (let x = 0; x < size; x++) {
        const u = x * inv;
        const cv = (u * cols + off) % cols;
        const col = cv | 0;
        const cf = cv - col;
        const bId = ((row * 13 + col * 29) % 17) * 0.05882;

        const w = (nMid(u, v) - 0.5) * 0.04;
        const ey = rf < 0.5 ? rf : 1 - rf;
        const ex = (cf < 0.5 ? cf : 1 - cf) * 1.8;
        const dEdge = (ex < ey ? ex : ey) + w;
        let brick = (dEdge - 0.055) * 26.0;
        if (brick < 0) brick = 0; else if (brick > 1) brick = 1;
        const g = nFine(u, v) * 0.62 + nMid(u, v) * 0.38;

        const idx = rowBase + x;
        height[idx] = brick * (0.58 + g * 0.38) + (1 - brick) * (0.12 + g * 0.09);
        rough[idx] = brick * (0.76 + (1 - g) * 0.18) + (1 - brick) * 0.96;

        const L = brick * (0.50 + (bId - 0.5) * 0.09 + (g - 0.5) * 0.09) + (1 - brick) * 0.20;
        const i4 = idx << 2;
        oklchWriteRgb(L, 0.036 + bId * 0.015, 255 + bId * 38, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 2, 2, 'wallBrick');
  }

  // 3. Harmonious Single-Log Aged Oak Planks (1024x1024, repeat 1x1 — ZERO zebra stripes!)
  function generateOakWoodSet() {
    const size = 1024;
    const inv = 1 / size;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const height = new Float32Array(size * size);
    const rough = new Float32Array(size * size);

    const nLow = makeTileNoise(10, 301);
    const nMid = makeTileNoise(28, 302);
    const nFiber = makeTileNoise(112, 303);
    const nRay = makeTileNoise(64, 306);
    const nScratchA = makeTileNoise(96, 304);
    const nScratchB = makeTileNoise(84, 305);

    const planks = 7;
    // Harmonious boards milled from the same oak log: ΔL <= 0.028, zero alternating pattern
    const presetL = [0.542, 0.530, 0.554, 0.546, 0.526, 0.550, 0.536];
    const presetC = [0.070, 0.075, 0.066, 0.072, 0.077, 0.068, 0.073];
    const presetH = [56, 54, 58, 56, 53, 57, 55];
    // Per-plank non-parallel milling centers (u0, v0), ellipse aspect, and slope -> cathedral arches & rift-sawn flows
    const presetU0 = [0.34, 0.72, 0.46, 0.22, 0.64, 0.80, 0.41];
    const presetV0 = [0.46, -0.28, 0.54, 1.24, 0.38, -0.32, 0.62];
    const presetAspect = [0.46, 0.26, 0.52, 0.24, 0.42, 0.28, 0.38];
    const presetSlope = [0.08, -0.11, -0.05, 0.13, 0.07, -0.09, 0.06];
    const presetFreq = [5.4, 6.6, 4.8, 7.1, 5.7, 6.3, 5.1];

    const plankSpecs = [];
    for (let p = 0; p < planks; p++) {
      const pRng = makeRng(3210 + p * 107);
      plankSpecs.push({
        baseL: presetL[p],
        baseC: presetC[p],
        baseH: presetH[p],
        u0: presetU0[p],
        v0: presetV0[p],
        aspect: presetAspect[p],
        grainSlope: presetSlope[p],
        ringFreq: presetFreq[p],
        phase: pRng() * 6.283185,
        grainAmp: 0.030 + pRng() * 0.009,
        hasKnot: (p === 1 || p === 4),
        knotU: p === 1 ? 0.29 : 0.71,
        knotV: p === 1 ? 0.44 : 0.56
      });
    }

    // Single faint, realistic mug stain contained strictly inside plank 2 (never crossing planks)
    const faintStain = { u: 0.63, v: 2.52 / planks, r: 0.019, w: 0.0045 };

    for (let y = 0; y < size; y++) {
      const v = y * inv;
      const pFloat = v * planks;
      const pIdx = Math.min(planks - 1, pFloat | 0);
      const pf = pFloat - pIdx;
      const sp = plankSpecs[pIdx];

      const seam = pf < 0.5 ? pf : 1.0 - pf;
      // Fine bevel groove & very subtle edge patina so zero horizontal zebra bands appear
      const grooveMask = smoothstep(0.003, 0.011, seam);
      const seamPatina = 1.0 - smoothstep(0.006, 0.032, seam);
      const knotDy = pf - sp.knotV;
      const rowBase = y * size;
      const pOff = pIdx * 0.317;

      for (let x = 0; x < size; x++) {
        const u = x * inv;

        const endDist = u < 0.5 ? u : 1.0 - u;
        const endPatina = 1.0 - smoothstep(0.010, 0.095, endDist);

        let knotSwirl = 0.0;
        let knotDark = 0.0;
        if (sp.hasKnot) {
          const kdx = (u - sp.knotU) * 2.8;
          const kdy = knotDy * 0.92;
          const kDist = Math.sqrt(kdx * kdx + kdy * kdy);
          if (kDist < 0.21) {
            const kt = 1.0 - kDist / 0.21;
            knotSwirl = kt * kt * 0.42;
            if (kDist < 0.052) {
              knotDark = (1.0 - kDist / 0.052) * 0.068;
            }
          }
        }

        // 2-octave domain warp + elliptical growth-ring distance field -> organic cathedral & rift grain
        const warpLow = (nLow(u * 0.85 + pOff, pf * 0.65 + pOff) - 0.5) * 0.21;
        const warpMid = (nMid(u * 2.2 + pOff, pf * 1.45 - pOff) - 0.5) * 0.075;
        const dxRing = (u - sp.u0) * sp.aspect;
        const dyRing = (pf - sp.v0) + (u - 0.5) * sp.grainSlope + warpLow + warpMid + knotSwirl;
        const ringCoord = Math.hypot(dxRing, dyRing) * sp.ringFreq + sp.phase;

        const rawWave = 0.5 + 0.5 * Math.sin(ringCoord * 6.283185);
        const latewoodLine = Math.pow(rawWave, 2.5);
        const springProfile = 1.0 - latewoodLine;

        // Short anisotropic oak vessel pores + silver medullary ray flecks (虎斑)
        const poreFine = nFiber(u * 0.48 + pOff, v * 5.4);
        const rayRaw = nRay(u * 3.8 + pOff, (pf + u * 0.12) * 0.9);
        const medullaryRay = rayRaw > 0.74 ? (rayRaw - 0.74) * 1.8 : 0.0;
        const midVar = nMid(u * 1.2 + pOff, v * 1.5) - 0.5;

        // Subtle fine cutlery micro-scratches
        const sc1 = nScratchA(u * 2.8 + v * 0.35, v * 22.0 - u * 1.4);
        const sc2 = nScratchB(u * 2.4 - v * 0.45, v * 19.0 + u * 1.7);
        const scratchMask = (sc1 > 0.915 ? (sc1 - 0.915) * 9.5 : 0.0) + (sc2 > 0.925 ? (sc2 - 0.925) * 10.0 : 0.0);
        const scratchClamped = scratchMask > 1.0 ? 1.0 : scratchMask;

        let stainDrop = 0.0;
        if (pIdx === 2) {
          const sdx = u - faintStain.u;
          const sdy = (v - faintStain.v) * 0.85;
          const sd = Math.sqrt(sdx * sdx + sdy * sdy);
          const rDiff = Math.abs(sd - faintStain.r);
          if (rDiff < faintStain.w) {
            const st = 1.0 - rDiff / faintStain.w;
            stainDrop = st * st * 0.013;
          }
        }

        const woodSignal = springProfile * 0.68 + poreFine * 0.24 + medullaryRay * 0.08;
        const patinaDrop = seamPatina * 0.016 + endPatina * 0.026;

        // Height field: smooth plank face with fine oak pores & shallow bevel seam
        let hVal = grooveMask * (0.60 + woodSignal * 0.22 - (1.0 - poreFine) * 0.05 - scratchClamped * 0.06) + (1.0 - grooveMask) * 0.26;
        if (hVal < 0) hVal = 0; else if (hVal > 1) hVal = 1;

        // Roughness: wiped beeswax sheen across tabletop center (0.34..0.44), drier near board ends/edges (0.58..0.74)
        const tableRad = Math.hypot((u - 0.5) * 1.42, (v - 0.5) * 1.48);
        const edgeDry = smoothstep(0.16, 0.88, tableRad);
        const centerRough = 0.34 + (1.0 - springProfile) * 0.055 + (1.0 - poreFine) * 0.042 - medullaryRay * 0.03;
        const outerRough = 0.58 + (1.0 - poreFine) * 0.11 + endPatina * 0.05;
        const surfaceRough = centerRough * (1.0 - edgeDry) + outerRough * edgeDry + scratchClamped * 0.10;
        const rVal = grooveMask * Math.min(0.76, Math.max(0.32, surfaceRough)) + (1.0 - grooveMask) * 0.78;

        // OKLCH color: compensated (+0.10) for oakFurnitureMat tint so tabletop sits naturally around L=0.52..0.55, groove L=0.36
        const plankL = (sp.baseL + 0.10)
          + (woodSignal - 0.60) * sp.grainAmp
          + medullaryRay * 0.014
          + midVar * 0.016
          - patinaDrop
          - knotDark
          - stainDrop
          - scratchClamped * 0.016;

        const finalL = grooveMask * plankL + (1.0 - grooveMask) * 0.43;
        const finalC = grooveMask * (sp.baseC * (1.0 - patinaDrop * 0.8)) + (1.0 - grooveMask) * 0.042;

        const idx = rowBase + x;
        height[idx] = hVal;
        rough[idx] = rVal;
        const i4 = idx << 2;
        oklchWriteRgb(finalL, finalC, sp.baseH - patinaDrop * 12, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 1, 1, 'oakWood');
  }

  // 4. Quilted Bed Duvet Cloth ONLY (512x512)
  function generateQuiltedClothSet() {
    const size = 512;
    const inv = 1 / size;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const height = new Float32Array(size * size);
    const rough = new Float32Array(size * size);

    const nLoft = makeTileNoise(12, 411);
    const nThread = makeTileNoise(96, 412);
    for (let y = 0; y < size; y++) {
      const v = y * inv;
      const rowBase = y * size;
      for (let x = 0; x < size; x++) {
        const u = x * inv;
        const curveWarp = Math.sin(u * 6.283185) * 0.035 + Math.cos(v * 6.283185) * 0.035;
        const q1 = Math.abs((((u + v + curveWarp) * 2.0) % 1 + 1) % 1 - 0.5) * 2.0;
        const q2 = Math.abs((((u - v + curveWarp + 2.0) * 2.0) % 1 + 1) % 1 - 0.5) * 2.0;
        const seamDist = q1 < q2 ? q1 : q2;
        const loft = smoothstep(0.02, 0.22, seamDist);
        const wrinkle = nLoft(u * 2, v * 2);
        const microWeave = nThread(u * 3, v * 3);

        const hVal = 0.36 + loft * 0.44 + wrinkle * 0.12 + microWeave * 0.08;
        const idx = rowBase + x;
        height[idx] = hVal;
        rough[idx] = 0.82 + (1.0 - microWeave) * 0.10;

        const i4 = idx << 2;
        oklchWriteRgb(0.76 + (loft - 0.7) * 0.06 + (wrinkle - 0.5) * 0.03, 0.016, 82, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 2, 2, 'quiltedCloth');
  }

  // 5. Plain-Weave Slub Linen & Cotton (512x512)
  function generateLinenWeaveSet() {
    const size = 512;
    const inv = 1 / size;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const height = new Float32Array(size * size);
    const rough = new Float32Array(size * size);

    const nFold = makeTileNoise(10, 421);
    const nSlubX = makeTileNoise(64, 422);
    const nSlubY = makeTileNoise(64, 423);

    for (let y = 0; y < size; y++) {
      const v = y * inv;
      const rowBase = y * size;
      const weftWave = 0.5 + 0.5 * Math.sin(v * 142.0 * 6.283185);
      for (let x = 0; x < size; x++) {
        const u = x * inv;
        const warpWave = 0.5 + 0.5 * Math.sin(u * 142.0 * 6.283185);
        const plainWeave = ((x + y) & 1) === 0
          ? warpWave * 0.65 + weftWave * 0.35
          : weftWave * 0.65 + warpWave * 0.35;

        const slub = nSlubX(u * 0.35, v * 3.8) * 0.5 + nSlubY(u * 3.8, v * 0.35) * 0.5;
        const softCrease = nFold(u * 1.5, v * 1.5);

        const hVal = 0.38 + plainWeave * 0.24 + slub * 0.20 + softCrease * 0.18;
        const idx = rowBase + x;
        height[idx] = hVal;
        rough[idx] = 0.88 + (1.0 - plainWeave) * 0.09;

        const i4 = idx << 2;
        oklchWriteRgb(0.79 + (softCrease - 0.5) * 0.045 + (slub - 0.5) * 0.035, 0.018, 82, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 2, 2, 'linenWeave');
  }

  // 6. Brushed Velvet & Satin Twill Sheen (512x512)
  function generateVelvetSatinSet() {
    const size = 512;
    const inv = 1 / size;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const height = new Float32Array(size * size);
    const rough = new Float32Array(size * size);

    const nSheen = makeTileNoise(12, 431);
    const nNap = makeTileNoise(128, 432);

    for (let y = 0; y < size; y++) {
      const v = y * inv;
      const rowBase = y * size;
      for (let x = 0; x < size; x++) {
        const u = x * inv;
        const twill = 0.5 + 0.5 * Math.sin((u * 160.0 + v * 80.0) * 6.283185);
        const nap = nNap(u * 1.2, v * 3.2);
        const brushSheen = nSheen(u * 1.4, v * 1.8);

        const hVal = 0.42 + brushSheen * 0.28 + nap * 0.18 + twill * 0.12;
        const idx = rowBase + x;
        height[idx] = hVal;
        rough[idx] = 0.72 + (1.0 - brushSheen) * 0.14;

        const i4 = idx << 2;
        oklchWriteRgb(0.77 + (brushSheen - 0.5) * 0.08 + (nap - 0.5) * 0.025, 0.022, 80, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 2, 2, 'velvetSatin');
  }

  // 7. Storybook Character Skin Pores, Warm Subsurface Blood-Flow Mottling & Sebum Highlight (512x512)
  function generateCharacterSkinSet() {
    const size = 512;
    const inv = 1 / size;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const height = new Float32Array(size * size);
    const rough = new Float32Array(size * size);

    const nSubsurface = makeTileNoise(8, 501);
    const nMottle = makeTileNoise(20, 502);
    const nPore = makeTileNoise(96, 503);
    for (let y = 0; y < size; y++) {
      const v = y * inv;
      const rowBase = y * size;
      for (let x = 0; x < size; x++) {
        const u = x * inv;
        const sub = nSubsurface(u, v);
        const mottle = nMottle(u, v);
        const pore = nPore(u, v);

        let micro = 0.62 + (pore - 0.5) * 0.24 + (mottle - 0.5) * 0.14;
        if (micro < 0) micro = 0; else if (micro > 1) micro = 1;

        const idx = rowBase + x;
        height[idx] = micro;
        rough[idx] = 0.48 + (1.0 - sub * 0.5 - pore * 0.5) * 0.18;

        const warmth = (1.0 - sub) * 0.6 + (1.0 - mottle) * 0.4;
        const L = 0.78 - warmth * 0.045 + (pore - 0.5) * 0.022;
        const C = 0.065 + warmth * 0.040;
        const h = 54.0 - warmth * 18.0;

        const i4 = idx << 2;
        oklchWriteRgb(L, C, h, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 1, 1, 'characterSkin');
  }

  // 8. Velvet Fur, Beard Hair & Feather Strands (512x512)
  function generateSoftFurHairSet() {
    const size = 512;
    const inv = 1 / size;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const height = new Float32Array(size * size);
    const rough = new Float32Array(size * size);

    const nWave = makeTileNoise(14, 601);
    const nStrand = makeTileNoise(96, 602);
    for (let y = 0; y < size; y++) {
      const v = y * inv;
      const rowBase = y * size;
      for (let x = 0; x < size; x++) {
        const u = x * inv;
        const wave = (nWave(u, v) - 0.5) * 0.04;
        const strand = nStrand((u + wave) * 2.2, v * 0.32);
        const tuft = 0.5 + 0.5 * Math.sin((u * 36 + nWave(u * 2, v * 2) * 2.2) * 6.283185);
        const hVal = strand * 0.65 + tuft * 0.35;

        const idx = rowBase + x;
        height[idx] = hVal;
        rough[idx] = 0.72 + (1 - hVal) * 0.22;

        const i4 = idx << 2;
        oklchWriteRgb(0.76 + (hVal - 0.5) * 0.14, 0.020, 76, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 2, 2, 'softFurHair');
  }

  // 9. Hammered Gold, Brushed Brass, Copper & Silver Cutlery Metal (512x512)
  function generateHammeredMetalSet() {
    const size = 512;
    const inv = 1 / size;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const height = new Float32Array(size * size);
    const rough = new Float32Array(size * size);

    const nDimple = makeTileNoise(22, 701);
    const nBrush = makeTileNoise(110, 702);
    for (let y = 0; y < size; y++) {
      const v = y * inv;
      const rowBase = y * size;
      for (let x = 0; x < size; x++) {
        const u = x * inv;
        const dimple = Math.sin(nDimple(u, v) * 3.14159);
        const brush = nBrush(u * 0.4, v * 2.5);
        const hVal = dimple * 0.70 + brush * 0.30;

        const idx = rowBase + x;
        height[idx] = hVal;
        rough[idx] = 0.14 + (1 - hVal) * 0.22;

        const i4 = idx << 2;
        oklchWriteRgb(0.81 + (hVal - 0.5) * 0.09, 0.025, 84, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 1, 1, 'hammeredMetal');
  }

  // 10. Ultra-Smooth Soap-Bubble Thin Film, Tea Liquid & Gem Sheen (512x512)
  function generateWaterSoapSet() {
    const size = 512;
    const inv = 1 / size;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const height = new Float32Array(size * size);
    const rough = new Float32Array(size * size);

    const nSwirl = makeTileNoise(10, 801);
    for (let y = 0; y < size; y++) {
      const v = y * inv;
      const rowBase = y * size;
      for (let x = 0; x < size; x++) {
        const u = x * inv;
        const swirl = nSwirl(u, v);
        const ripple = 0.5 + 0.5 * Math.sin((u * 2 + v * 2 + swirl * 1.4) * 6.283185);
        const idx = rowBase + x;
        height[idx] = 0.48 + ripple * 0.22;
        rough[idx] = 0.03 + (1 - ripple) * 0.07;

        const i4 = idx << 2;
        oklchWriteRgb(0.85, 0.030, 212 + ripple * 45 + swirl * 25, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 1, 1, 'waterSoap');
  }

  // 11. Creamy Dairy Cheese Paste & Aged Wax Rind (512x512)
  function generateCheeseRindPasteSet() {
    const size = 512;
    const inv = 1 / size;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const height = new Float32Array(size * size);
    const rough = new Float32Array(size * size);

    const nButter = makeTileNoise(16, 911);
    const nPore = makeTileNoise(64, 912);
    const nCrystal = makeTileNoise(128, 913);

    for (let y = 0; y < size; y++) {
      const v = y * inv;
      const rowBase = y * size;
      for (let x = 0; x < size; x++) {
        const u = x * inv;
        const butter = nButter(u, v);
        const pore = nPore(u, v);
        const crystalRaw = nCrystal(u, v);
        const crystalSpeck = crystalRaw > 0.87 ? (crystalRaw - 0.87) * 7.6 : 0.0;
        const microPin = pore < 0.14 ? (0.14 - pore) * 2.2 : 0.0;

        const hVal = Math.max(0.1, Math.min(1.0, 0.56 + (butter - 0.5) * 0.18 + crystalSpeck * 0.28 - microPin * 0.26));
        const idx = rowBase + x;
        height[idx] = hVal;
        rough[idx] = 0.42 + (1.0 - butter) * 0.12 - crystalSpeck * 0.10;

        const i4 = idx << 2;
        oklchWriteRgb(0.83 + (butter - 0.5) * 0.04 + crystalSpeck * 0.05 - microPin * 0.04, 0.032, 86, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 1, 1, 'cheeseRindPaste');
  }

  // 12. Polyhedral Crystal Sugar, Honey Biscuit Glaze & Sparkling Candy (512x512)
  function generateCrystalSugarCandySet() {
    const size = 512;
    const inv = 1 / size;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const height = new Float32Array(size * size);
    const rough = new Float32Array(size * size);

    const cells = 24;
    const rng = makeRng(1011);
    const jx = new Float32Array(cells * cells);
    const jy = new Float32Array(cells * cells);
    const facetTone = new Float32Array(cells * cells);
    for (let i = 0; i < cells * cells; i++) {
      jx[i] = 0.15 + rng() * 0.70;
      jy[i] = 0.15 + rng() * 0.70;
      facetTone[i] = rng();
    }
    const nSparkle = makeTileNoise(112, 1012);

    for (let y = 0; y < size; y++) {
      const v = y * inv;
      const gy = v * cells;
      const cy0 = gy | 0;
      const rowBase = y * size;

      for (let x = 0; x < size; x++) {
        const u = x * inv;
        const gx = u * cells;
        const cx0 = gx | 0;

        let d1 = 99.0;
        let d2 = 99.0;
        let bestTone = 0.5;
        for (let oy = -1; oy <= 1; oy++) {
          const ny = (cy0 + oy + cells) % cells;
          const nyOff = ny * cells;
          for (let ox = -1; ox <= 1; ox++) {
            const nx = (cx0 + ox + cells) % cells;
            const cIdx = nyOff + nx;
            const px = cx0 + ox + jx[cIdx];
            const py = cy0 + oy + jy[cIdx];
            const dx = gx - px;
            const dy = gy - py;
            const dSq = dx * dx + dy * dy;
            if (dSq < d1) {
              d2 = d1;
              d1 = dSq;
              bestTone = facetTone[cIdx];
            } else if (dSq < d2) {
              d2 = dSq;
            }
          }
        }
        const edge = Math.min(1.0, (Math.sqrt(d2) - Math.sqrt(d1)) * 2.4);
        const micro = nSparkle(u * 2, v * 2);
        const facetHeight = edge * (0.52 + bestTone * 0.36) + micro * 0.12;

        const idx = rowBase + x;
        height[idx] = facetHeight;
        rough[idx] = 0.14 + (1.0 - bestTone) * 0.14 + (1.0 - edge) * 0.06;

        const i4 = idx << 2;
        oklchWriteRgb(0.84 + (bestTone - 0.5) * 0.08 - (1.0 - edge) * 0.04, 0.014, 88, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 1, 1, 'crystalSugarCandy');
  }

  // 13. Wheel-Thrown Warm Ivory Porcelain Glaze (512x512)
  function generatePorcelainGlazeSet() {
    const size = 512;
    const inv = 1 / size;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const height = new Float32Array(size * size);
    const rough = new Float32Array(size * size);

    const nGlaze = makeTileNoise(16, 1111);
    for (let y = 0; y < size; y++) {
      const v = y * inv;
      const dy = v - 0.5;
      const rowBase = y * size;
      for (let x = 0; x < size; x++) {
        const u = x * inv;
        const dx = u - 0.5;
        const rad = Math.sqrt(dx * dx + dy * dy);
        const wheelRing = 0.5 + 0.5 * Math.sin(rad * 46.0 * 6.283185);
        const pool = nGlaze(u, v);

        const hVal = 0.50 + wheelRing * 0.16 + pool * 0.14;
        const idx = rowBase + x;
        height[idx] = hVal;
        rough[idx] = 0.06 + (1.0 - pool) * 0.05;

        const i4 = idx << 2;
        oklchWriteRgb(0.86 + (pool - 0.5) * 0.024, 0.020, 88, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 1, 1, 'porcelainGlaze');
  }

  // 14. Dry Charcoal Chalk Streak Grain & Beeswax (512x512)
  function generateCharcoalWaxSet() {
    const size = 512;
    const inv = 1 / size;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const height = new Float32Array(size * size);
    const rough = new Float32Array(size * size);

    const nStreak = makeTileNoise(48, 1211);
    const nGrain = makeTileNoise(128, 1212);
    for (let y = 0; y < size; y++) {
      const v = y * inv;
      const rowBase = y * size;
      for (let x = 0; x < size; x++) {
        const u = x * inv;
        const streak = nStreak(u * 0.45, v * 3.2);
        const dust = nGrain(u * 2.0, v * 2.0);
        const hVal = streak * 0.55 + dust * 0.45;

        const idx = rowBase + x;
        height[idx] = hVal;
        rough[idx] = 0.88 + (1.0 - hVal) * 0.10;

        const i4 = idx << 2;
        oklchWriteRgb(0.76 + (hVal - 0.5) * 0.14, 0.015, 260, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 1, 1, 'charcoalWax');
  }

  /**
   * Ultra-thin breath soap-film Fresnel shader (v3):
   * - Center alpha = 0.010 (99% transparent so skin tones & closed eyelids stay crystal clear)
   * - Rim alpha rises softly to 0.34 via pow(1 - N·V, 3.3)
   * - Broad soft candle/window highlights (pow 32 * 0.42 + pow 18 * 0.18, max alpha 0.48) instead of hard glass-ball dot
   * - Pale milky sky-blue base with delicate 25% sakura/pale-gold thin-film interference along the rim
   */
  function attachThinFilmBubbleShader(material) {
    material.onBeforeCompile = function (shader) {
      shader.vertexShader = 'varying float vBubbleAxial;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvBubbleAxial = dot( position, vec3( 0.5623, 0.3414, 0.7531 ) );'
      );

      shader.fragmentShader = 'varying float vBubbleAxial;\n' + shader.fragmentShader.replace(
        '#include <tonemapping_fragment>',
        [
          'vec3 nBub = normalize( vNormal );',
          'vec3 vBub = normalize( vViewPosition );',
          'float ndv = clamp( abs( dot( nBub, vBub ) ), 0.0, 1.0 );',
          'float fresnel = pow( 1.0 - ndv, 3.3 );',
          'vec3 reflDir = reflect( -vBub, nBub );',
          'float keySpec = pow( max( dot( reflDir, normalize( vec3( -0.44, 0.70, 0.56 ) ) ), 0.0 ), 32.0 ) * 0.42;',
          'float moonSpec = pow( max( dot( reflDir, normalize( vec3( 0.25, 0.52, -0.82 ) ) ), 0.0 ), 18.0 ) * 0.18;',
          'vec3 milkyBlue = vec3( 0.74, 0.88, 0.98 );',
          'vec3 filmSakura = vec3( 0.98, 0.72, 0.84 );',
          'vec3 filmGold = vec3( 0.98, 0.91, 0.68 );',
          'float filmT = clamp( ( 1.0 - ndv ) * 1.15 + vBubbleAxial * 0.45, 0.0, 1.0 );',
          'vec3 iridColor = mix( filmSakura, filmGold, smoothstep( 0.42, 0.92, filmT ) );',
          'vec3 filmColor = mix( milkyBlue, iridColor, 0.25 * smoothstep( 0.28, 0.94, fresnel ) );',
          'float rimAlpha = mix( 0.010, 0.34, fresnel );',
          'float specWeight = clamp( keySpec + moonSpec, 0.0, 1.0 );',
          'float outAlpha = clamp( max( rimAlpha, specWeight * 0.85 ), 0.010, 0.48 );',
          'vec3 outRgb = mix( gl_FragColor.rgb * 0.18 + milkyBlue * 0.20, filmColor * 0.82, fresnel );',
          'outRgb += vec3( 1.0, 0.97, 0.92 ) * ( keySpec * 0.95 + moonSpec * 0.72 );',
          'gl_FragColor = vec4( outRgb, outAlpha );',
          '#include <tonemapping_fragment>'
        ].join('\n')
      );
    };
    material.customProgramCacheKey = function () {
      return 'thin-film-fresnel-bubble-v3';
    };
  }

  /**
   * Lightweight Subsurface Wrap-Scattering Hook for Skin Materials:
   * Softly wraps warm blood-flow peach-red vec3(0.22, 0.05, 0.03) across the N·L light-shadow terminator
   * so sleeping cheeks, nose, hands, and mouse ears read as living translucent skin rather than plaster/clay.
   */
  function attachSubsurfaceSkinShader(material, strength, cacheId) {
    const strLit = (strength !== undefined ? strength : 0.36).toFixed(3);
    material.onBeforeCompile = function (shader) {
      shader.vertexShader = 'varying vec3 vSssKeyDir;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvSssKeyDir = normalize( ( viewMatrix * vec4( -0.46, 0.74, 0.49, 0.0 ) ).xyz );'
      );
      shader.fragmentShader = 'varying vec3 vSssKeyDir;\n' + shader.fragmentShader.replace(
        '#include <tonemapping_fragment>',
        [
          'float sssNdl = dot( normalize( normal ), normalize( vSssKeyDir ) );',
          'float sssTerm = exp( -pow( ( sssNdl + 0.06 ) * 2.5, 2.0 ) );',
          'float sssWrap = smoothstep( -0.62, 0.22, sssNdl ) * ( 1.0 - smoothstep( 0.08, 0.68, sssNdl ) );',
          'float sssAmt = clamp( sssTerm * 0.65 + sssWrap * 0.45, 0.0, 1.0 );',
          `gl_FragColor.rgb += vec3( 0.22, 0.05, 0.03 ) * ( sssAmt * ${strLit} );`,
          '#include <tonemapping_fragment>'
        ].join('\n')
      );
    };
    material.customProgramCacheKey = function () {
      return 'skin-subsurface-wrap-v3-' + (cacheId || strLit);
    };
  }

  /**
   * Micro-Nap Grazing Rim-Sheen Hook for Fur & Brushed Velvet Materials:
   * Keeps facing surfaces rich & matte while grazing silhouettes catch warm candlelight / cool moonlight rim sheen.
   */
  function attachVelvetFurRimShader(material, sheenVec, cacheId) {
    const r = sheenVec[0].toFixed(3);
    const g = sheenVec[1].toFixed(3);
    const b = sheenVec[2].toFixed(3);
    material.onBeforeCompile = function (shader) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <tonemapping_fragment>',
        [
          'float ndvNap = clamp( abs( dot( normalize( normal ), normalize( vViewPosition ) ) ), 0.0, 1.0 );',
          'float napRim = pow( 1.0 - ndvNap, 3.2 ) * 0.22;',
          'float napGate = clamp( dot( gl_FragColor.rgb, vec3( 0.3333 ) ) * 3.4 + 0.10, 0.0, 1.0 );',
          `gl_FragColor.rgb += ( gl_FragColor.rgb * 0.62 + vec3( ${r}, ${g}, ${b} ) * 0.38 ) * ( napRim * napGate );`,
          '#include <tonemapping_fragment>'
        ].join('\n')
      );
    };
    material.customProgramCacheKey = function () {
      return 'velvet-fur-rim-v3-' + cacheId;
    };
  }

  function createTextureAndMaterialLibrary() {
    const sets = {
      castleStone: generateCastleStoneSet(),
      wallBrick: generateWallBrickSet(),
      oakWood: generateOakWoodSet(),
      quiltedCloth: generateQuiltedClothSet(),
      linenWeave: generateLinenWeaveSet(),
      velvetSatin: generateVelvetSatinSet(),
      characterSkin: generateCharacterSkinSet(),
      softFurHair: generateSoftFurHairSet(),
      hammeredMetal: generateHammeredMetalSet(),
      waterSoap: generateWaterSoapSet(),
      cheeseRindPaste: generateCheeseRindPasteSet(),
      crystalSugarCandy: generateCrystalSugarCandySet(),
      porcelainGlaze: generatePorcelainGlazeSet(),
      charcoalWax: generateCharcoalWaxSet()
    };

    const registry = [];
    const materials = {};

    function registerMat(id, setKey, oklchTuple, opts) {
      const set = sets[setKey];
      const color = oklchThreeColor(oklchTuple[0], oklchTuple[1], oklchTuple[2]);
      const isPhysical = Boolean(opts && opts.physical);
      const MatClass = isPhysical ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;

      const matParams = {
        name: id,
        color,
        map: set.map,
        bumpMap: set.bumpMap,
        bumpScale: (opts && opts.bumpScale !== undefined) ? opts.bumpScale : 0.02,
        roughnessMap: set.roughnessMap,
        roughness: (opts && opts.roughness !== undefined) ? opts.roughness : 0.72,
        metalness: (opts && opts.metalness !== undefined) ? opts.metalness : 0.02,
        envMapIntensity: (opts && opts.envMapIntensity !== undefined) ? opts.envMapIntensity : 0.32,
        side: (opts && opts.side) || THREE.FrontSide
      };

      if (opts && opts.transparent) {
        matParams.transparent = true;
        matParams.opacity = opts.opacity !== undefined ? opts.opacity : 0.55;
        if (opts.depthWrite !== undefined) matParams.depthWrite = opts.depthWrite;
      }
      if (opts && opts.emissiveOklch) {
        matParams.emissive = oklchThreeColor(opts.emissiveOklch[0], opts.emissiveOklch[1], opts.emissiveOklch[2]);
        matParams.emissiveIntensity = opts.emissiveIntensity !== undefined ? opts.emissiveIntensity : 0.25;
      }
      if (isPhysical) {
        matParams.clearcoat = opts.clearcoat !== undefined ? opts.clearcoat : 0.9;
        matParams.clearcoatRoughness = opts.clearcoatRoughness !== undefined ? opts.clearcoatRoughness : 0.08;
      }

      const mat = new MatClass(matParams);
      materials[id] = mat;
      registry.push({
        id,
        setKey,
        map: set.mapName,
        bumpMap: set.bumpName,
        roughnessMap: set.roughName,
        roughness: matParams.roughness,
        metalness: matParams.metalness,
        envMapIntensity: matParams.envMapIntensity
      });
      return mat;
    }

    // --- Architecture, Furniture & Drapery Materials (deepened wall & floor darks preserve OKLCH L < 0.12 room corners!) ---
    registerMat('castleFloorMat', 'castleStone', [0.46, 0.030, 70], { roughness: 0.80, metalness: 0.02, bumpScale: 0.045, envMapIntensity: 0.18 });
    registerMat('castleWallMat', 'wallBrick', [0.38, 0.038, 270], { roughness: 0.90, metalness: 0.02, bumpScale: 0.042, envMapIntensity: 0.18 });
    registerMat('carvedStoneMat', 'castleStone', [0.54, 0.028, 258], { roughness: 0.78, metalness: 0.02, bumpScale: 0.030, envMapIntensity: 0.22 });
    registerMat('oakFurnitureMat', 'oakWood', [0.84, 0.035, 60], { roughness: 0.44, metalness: 0.03, bumpScale: 0.015, envMapIntensity: 0.34 });
    registerMat('darkTimberMat', 'oakWood', [0.44, 0.055, 48], { roughness: 0.62, metalness: 0.03, bumpScale: 0.018, envMapIntensity: 0.24 });

    const royalTapestryMat = registerMat('royalTapestryMat', 'velvetSatin', [0.48, 0.165, 20], { roughness: 0.78, metalness: 0.02, bumpScale: 0.022, envMapIntensity: 0.28, side: THREE.DoubleSide });
    attachVelvetFurRimShader(royalTapestryMat, [0.88, 0.42, 0.36], 'tapestry');

    const windowCurtainMat = registerMat('windowCurtainMat', 'velvetSatin', [0.32, 0.110, 258], { roughness: 0.82, metalness: 0.02, bumpScale: 0.024, envMapIntensity: 0.24, side: THREE.DoubleSide });
    attachVelvetFurRimShader(windowCurtainMat, [0.48, 0.66, 0.96], 'curtain');

    registerMat('bedQuiltMat', 'quiltedCloth', [0.55, 0.120, 248], { roughness: 0.86, metalness: 0.01, bumpScale: 0.028, envMapIntensity: 0.26, side: THREE.DoubleSide });
    registerMat('pillowLinenMat', 'linenWeave', [0.84, 0.032, 84], { roughness: 0.92, metalness: 0.01, bumpScale: 0.018, envMapIntensity: 0.24, side: THREE.DoubleSide });
    registerMat('napkinClothMat', 'linenWeave', [0.80, 0.085, 52], { roughness: 0.92, metalness: 0.01, bumpScale: 0.018, envMapIntensity: 0.24, side: THREE.DoubleSide });
    registerMat('bookCoverMat', 'linenWeave', [0.82, 0.025, 82], { roughness: 0.76, metalness: 0.02, bumpScale: 0.018, envMapIntensity: 0.26 });

    // --- Giant Character Materials (with Subsurface Wrap & Sebum/Velvet Differentiation) ---
    const giantSkinMat = registerMat('giantSkinMat', 'characterSkin', [0.82, 0.055, 50], { roughness: 0.60, metalness: 0.01, bumpScale: 0.013, envMapIntensity: 0.30 });
    attachSubsurfaceSkinShader(giantSkinMat, 0.34, 'giantSkin');

    const giantNoseBlushMat = registerMat('giantNoseBlushMat', 'characterSkin', [0.72, 0.115, 34], { roughness: 0.42, metalness: 0.01, bumpScale: 0.013, envMapIntensity: 0.36 });
    attachSubsurfaceSkinShader(giantNoseBlushMat, 0.44, 'giantNose');

    const giantCheekBlushMat = registerMat('giantCheekBlushMat', 'characterSkin', [0.74, 0.105, 32], { roughness: 0.42, metalness: 0.01, bumpScale: 0.012, envMapIntensity: 0.36 });
    attachSubsurfaceSkinShader(giantCheekBlushMat, 0.40, 'giantCheek');

    registerMat('giantBeardMat', 'softFurHair', [0.85, 0.030, 80], { roughness: 0.82, metalness: 0.01, bumpScale: 0.038, envMapIntensity: 0.26, side: THREE.DoubleSide });
    registerMat('giantShirtMat', 'linenWeave', [0.83, 0.035, 86], { roughness: 0.90, metalness: 0.01, bumpScale: 0.018, envMapIntensity: 0.25, side: THREE.DoubleSide });

    const giantWaistcoatMat = registerMat('giantWaistcoatMat', 'velvetSatin', [0.46, 0.115, 152], { roughness: 0.80, metalness: 0.02, bumpScale: 0.022, envMapIntensity: 0.30, side: THREE.DoubleSide });
    attachVelvetFurRimShader(giantWaistcoatMat, [0.44, 0.82, 0.56], 'waistcoat');

    registerMat('giantNightcapMat', 'linenWeave', [0.56, 0.125, 266], { roughness: 0.86, metalness: 0.01, bumpScale: 0.018, envMapIntensity: 0.26 });

    const bubbleMat = registerMat('sleepBubbleMat', 'waterSoap', [0.86, 0.035, 214], {
      physical: true,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      roughness: 0.05,
      metalness: 0.0,
      clearcoat: 0.85,
      clearcoatRoughness: 0.05,
      bumpScale: 0.0004,
      envMapIntensity: 0.20,
      side: THREE.FrontSide
    });
    attachThinFilmBubbleShader(bubbleMat);

    // --- Mouse & Cozy Burrow Materials ---
    const mouseFurMat = registerMat('mouseFurMat', 'softFurHair', [0.60, 0.052, 255], { roughness: 0.80, metalness: 0.01, bumpScale: 0.032, envMapIntensity: 0.28 });
    attachVelvetFurRimShader(mouseFurMat, [0.78, 0.84, 0.96], 'mouseFur');

    const mouseBellyMat = registerMat('mouseBellyMat', 'softFurHair', [0.82, 0.032, 78], { roughness: 0.84, metalness: 0.01, bumpScale: 0.025, envMapIntensity: 0.26 });
    attachVelvetFurRimShader(mouseBellyMat, [0.95, 0.90, 0.80], 'mouseBelly');

    const mousePinkMat = registerMat('mousePinkMat', 'characterSkin', [0.76, 0.125, 18], { roughness: 0.48, metalness: 0.01, bumpScale: 0.012, envMapIntensity: 0.32, side: THREE.DoubleSide });
    attachSubsurfaceSkinShader(mousePinkMat, 0.42, 'mousePink');

    registerMat('darkEyeMat', 'waterSoap', [0.16, 0.020, 260], { physical: true, roughness: 0.06, metalness: 0.04, clearcoat: 1.0, bumpScale: 0.002, envMapIntensity: 1.05 });
    registerMat('burrowHayMat', 'softFurHair', [0.76, 0.130, 84], { roughness: 0.86, metalness: 0.01, bumpScale: 0.036, envMapIntensity: 0.26 });

    // --- 6 Treasure Types & Varied Artisanal Food/Metal Materials ---
    registerMat('agedCheeseMat', 'cheeseRindPaste', [0.83, 0.155, 86], { roughness: 0.44, metalness: 0.01, bumpScale: 0.015, envMapIntensity: 0.40 });
    registerMat('goudaCheeseMat', 'cheeseRindPaste', [0.78, 0.165, 74], { roughness: 0.44, metalness: 0.01, bumpScale: 0.015, envMapIntensity: 0.40 });
    registerMat('cheeseRindMat', 'cheeseRindPaste', [0.46, 0.165, 32], { physical: true, roughness: 0.28, metalness: 0.02, clearcoat: 0.45, bumpScale: 0.014, envMapIntensity: 0.62 });
    registerMat('amberRindMat', 'cheeseRindPaste', [0.50, 0.145, 56], { physical: true, roughness: 0.28, metalness: 0.02, clearcoat: 0.45, bumpScale: 0.014, envMapIntensity: 0.60 });
    registerMat('sugarCubeMat', 'crystalSugarCandy', [0.86, 0.020, 88], { physical: true, roughness: 0.22, metalness: 0.02, clearcoat: 0.72, bumpScale: 0.022, envMapIntensity: 0.82 });
    registerMat('roseSugarMat', 'crystalSugarCandy', [0.78, 0.092, 20], { physical: true, roughness: 0.22, metalness: 0.02, clearcoat: 0.72, bumpScale: 0.022, envMapIntensity: 0.82 });
    registerMat('honeyBiscuitMat', 'crystalSugarCandy', [0.66, 0.145, 66], { physical: true, roughness: 0.38, metalness: 0.01, clearcoat: 0.28, bumpScale: 0.018, envMapIntensity: 0.46 });
    registerMat('goldTreasureMat', 'hammeredMetal', [0.81, 0.155, 82], { roughness: 0.18, metalness: 0.93, bumpScale: 0.024, envMapIntensity: 1.58 });
    registerMat('silverCutleryMat', 'hammeredMetal', [0.84, 0.015, 245], { roughness: 0.15, metalness: 0.95, bumpScale: 0.014, envMapIntensity: 1.52 });
    registerMat('strawberryCandyMat', 'crystalSugarCandy', [0.54, 0.210, 18], { physical: true, roughness: 0.06, metalness: 0.02, clearcoat: 1.0, bumpScale: 0.008, envMapIntensity: 1.02 });
    registerMat('raspberryCandyMat', 'crystalSugarCandy', [0.56, 0.200, 350], { physical: true, roughness: 0.06, metalness: 0.02, clearcoat: 1.0, bumpScale: 0.008, envMapIntensity: 1.02 });
    registerMat('milkSwirlMat', 'porcelainGlaze', [0.86, 0.032, 86], { physical: true, roughness: 0.08, metalness: 0.01, clearcoat: 0.98, bumpScale: 0.005, envMapIntensity: 0.95 });
    registerMat('candyCellophaneMat', 'crystalSugarCandy', [0.86, 0.018, 225], {
      physical: true,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      roughness: 0.08,
      metalness: 0.04,
      clearcoat: 1.0,
      bumpScale: 0.009,
      envMapIntensity: 1.08,
      side: THREE.DoubleSide
    });
    registerMat('rubyGemMat', 'waterSoap', [0.52, 0.215, 20], { physical: true, roughness: 0.05, metalness: 0.08, clearcoat: 1.0, bumpScale: 0.008, envMapIntensity: 1.58 });

    // --- Prank Tools, Tableware, Candlesticks & Hiding Spot Materials ---
    registerMat('charcoalDoodleMat', 'charcoalWax', [0.17, 0.018, 260], { roughness: 0.95, metalness: 0.01, bumpScale: 0.022, envMapIntensity: 0.20 });
    registerMat('candleWaxMat', 'charcoalWax', [0.84, 0.052, 84], { roughness: 0.46, metalness: 0.01, bumpScale: 0.010, envMapIntensity: 0.36 });
    registerMat('ribbonClothMat', 'velvetSatin', [0.58, 0.195, 16], { roughness: 0.32, metalness: 0.06, bumpScale: 0.014, envMapIntensity: 0.68, side: THREE.DoubleSide });
    registerMat('whiteFeatherMat', 'softFurHair', [0.86, 0.022, 92], { roughness: 0.74, metalness: 0.01, bumpScale: 0.032, envMapIntensity: 0.28, side: THREE.DoubleSide });
    registerMat('paperCrownMat', 'velvetSatin', [0.82, 0.145, 86], { roughness: 0.44, metalness: 0.10, bumpScale: 0.016, envMapIntensity: 0.55, side: THREE.DoubleSide });
    registerMat('ceramicGlazeMat', 'porcelainGlaze', [0.86, 0.020, 88], { physical: true, roughness: 0.08, metalness: 0.02, clearcoat: 1.0, clearcoatRoughness: 0.04, bumpScale: 0.004, envMapIntensity: 1.05, side: THREE.DoubleSide });
    registerMat('teaLiquidMat', 'waterSoap', [0.46, 0.140, 52], { physical: true, transparent: true, opacity: 0.88, roughness: 0.05, metalness: 0.04, clearcoat: 1.0, bumpScale: 0.006, envMapIntensity: 1.02 });

    const slipperPlushMat = registerMat('slipperPlushMat', 'velvetSatin', [0.56, 0.135, 36], { roughness: 0.82, metalness: 0.01, bumpScale: 0.024, envMapIntensity: 0.28, side: THREE.DoubleSide });
    attachVelvetFurRimShader(slipperPlushMat, [0.92, 0.62, 0.44], 'slipper');

    registerMat('leatherPouchMat', 'velvetSatin', [0.42, 0.095, 48], { roughness: 0.62, metalness: 0.03, bumpScale: 0.022, envMapIntensity: 0.34, side: THREE.DoubleSide });
    registerMat('waxPaperMat', 'linenWeave', [0.84, 0.038, 86], { physical: true, transparent: true, opacity: 0.86, roughness: 0.46, metalness: 0.01, clearcoat: 0.35, bumpScale: 0.010, envMapIntensity: 0.42, side: THREE.DoubleSide });
    registerMat('pepperGlassMat', 'waterSoap', [0.66, 0.055, 148], { physical: true, transparent: true, opacity: 0.72, roughness: 0.08, metalness: 0.08, clearcoat: 0.98, bumpScale: 0.008, envMapIntensity: 1.02 });
    registerMat('brassAccentMat', 'hammeredMetal', [0.72, 0.125, 74], { roughness: 0.25, metalness: 0.88, bumpScale: 0.022, envMapIntensity: 1.45 });
    registerMat('copperPotMat', 'hammeredMetal', [0.62, 0.135, 44], { roughness: 0.27, metalness: 0.87, bumpScale: 0.022, envMapIntensity: 1.40 });
    registerMat('mirrorGlassMat', 'waterSoap', [0.85, 0.018, 230], { physical: true, roughness: 0.03, metalness: 0.96, clearcoat: 1.0, bumpScale: 0.002, envMapIntensity: 1.65 });

    return { sets, materials, registry };
  }

  global.TextureSystem = {
    oklchToRgb,
    oklchCss,
    oklchHex,
    oklchThreeColor,
    createTextureAndMaterialLibrary
  };
})(window);
