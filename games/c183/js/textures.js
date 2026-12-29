/**
 * js/textures.js
 * OKLCH Gamut-Mapped Color Engine (LUT-accelerated for fast startup on iPad/Desktop)
 * + 14 Distinct Runtime Canvas 2D Procedural PBR Texture Generators
 *
 * Generators (>= 512x512; floor & aged oak planks 1024x1024):
 *  1. castleStone       (1024x1024) - Castle flagstone floor, carved window stone & mortar
 *  2. wallBrick         (512x512)   - Castle masonry stone/brick & soot mortar
 *  3. oakWood           (1024x1024) - 7 unique aged oak planks (varied ring freq 3.6-7.4, asymmetric spring/latewood, edge patina, cutlery scratches & cup rings, repeat 1x1)
 *  4. quiltedCloth      (512x512)   - Soft curved quilt stitching (bedQuiltMat ONLY)
 *  5. linenWeave        (512x512)   - Fine plain-weave slub linen/cotton & gentle folds (zero waffle grid)
 *  6. velvetSatin       (512x512)   - Anisotropic brushed velvet & glossy satin twill sheen (zero waffle grid)
 *  7. characterSkin     (512x512)   - Storybook skin pores, warm subsurface blood-flow mottling & sebum sheen
 *  8. softFurHair       (512x512)   - Mouse fur, giant flowing beard, feather barbs & hay strands
 *  9. hammeredMetal     (512x512)   - Brushed & hammered gold, brass, copper & silver cutlery
 * 10. waterSoap         (512x512)   - Ultra-smooth soap film, tea surface, ruby & mirror sheen
 * 11. cheeseRindPaste   (512x512)   - Creamy dairy cheese paste with lactic crystals & aged wax rind
 * 12. crystalSugarCandy (512x512)   - Polyhedral Voronoi sugar crystal facets, honey glaze & cellophane
 * 13. porcelainGlaze    (512x512)   - Wheel-thrown concentric ivory porcelain glaze
 * 14. charcoalWax       (512x512)   - Dry charcoal chalk streak grain & beeswax surface
 *
 * Every generator derives coherent map, bumpMap, and roughnessMap from the same procedural field,
 * and MaterialRegistry binds map + bumpMap + roughnessMap + calibrated envMapIntensity on every physical material.
 */
(function (global) {
  'use strict';

  // Precomputed 4096-entry linear-to-sRGB LUT + 3600-entry trig LUT for fast startup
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

        const L = mortarMask * (0.54 + (blockSeed - 0.5) * 0.10 + (grain - 0.5) * 0.08) + (1 - mortarMask) * 0.22;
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

        const L = brick * (0.52 + (bId - 0.5) * 0.09 + (g - 0.5) * 0.09) + (1 - brick) * 0.25;
        const i4 = idx << 2;
        oklchWriteRgb(L, 0.036 + bId * 0.015, 255 + bId * 38, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 2, 2, 'wallBrick');
  }

  // 3. Aged 7-Plank Oak Wood with Patina, Asymmetric Growth Rings, Cutlery Scratches & Cup Rings (1024x1024, repeat 1x1)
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
    const nScratchA = makeTileNoise(96, 304);
    const nScratchB = makeTileNoise(84, 305);

    const planks = 7;
    const plankSpecs = [];
    // Hand-tuned + seeded per-plank diversity across 7 oak boards (ΔL up to 0.11, ringFreq 3.6..7.4)
    const presetL = [0.58, 0.48, 0.62, 0.51, 0.60, 0.47, 0.55];
    const presetC = [0.072, 0.088, 0.058, 0.084, 0.064, 0.091, 0.075];
    const presetH = [58, 50, 64, 53, 61, 48, 56];
    const presetFreq = [4.1, 6.8, 3.6, 7.3, 4.9, 6.2, 5.4];
    const presetArch = [0.10, 0.42, 0.06, 0.50, 0.18, 0.36, 0.12]; // quarter-sawn straight vs flat-sawn cathedral arch
    for (let p = 0; p < planks; p++) {
      const pRng = makeRng(3100 + p * 97);
      plankSpecs.push({
        baseL: presetL[p],
        baseC: presetC[p],
        baseH: presetH[p],
        ringFreq: presetFreq[p],
        archAmp: presetArch[p],
        archCenter: 0.32 + pRng() * 0.36,
        phase: pRng() * 6.283185,
        grainAmp: 0.035 + pRng() * 0.010, // 0.035..0.045 low-contrast natural wood grain
        hasKnot: (p === 1 || p === 4 || p === 6),
        knotU: 0.24 + pRng() * 0.52,
        knotV: 0.35 + pRng() * 0.30
      });
    }

    // 3 faint cup-ring stain circles from giant's mugs/goblets
    const cupStains = [
      { u: 0.28, v: 0.34, r: 0.062, w: 0.009 },
      { u: 0.67, v: 0.61, r: 0.054, w: 0.008 },
      { u: 0.44, v: 0.78, r: 0.048, w: 0.007 }
    ];

    for (let y = 0; y < size; y++) {
      const v = y * inv;
      const pFloat = v * planks;
      const pIdx = Math.min(planks - 1, pFloat | 0);
      const pf = pFloat - pIdx;
      const sp = plankSpecs[pIdx];

      const seam = pf < 0.5 ? pf : 1.0 - pf;
      const grooveMask = smoothstep(0.006, 0.022, seam);
      // Patina darkening near plank seams (seam < 0.06)
      const seamPatina = 1.0 - smoothstep(0.012, 0.075, seam);
      const knotDy = pf - sp.knotV;
      const rowBase = y * size;

      for (let x = 0; x < size; x++) {
        const u = x * inv;

        // End patina darkening at longitudinal board ends (u < 0.12 or u > 0.88)
        const endDist = u < 0.5 ? u : 1.0 - u;
        const endPatina = 1.0 - smoothstep(0.015, 0.13, endDist);

        // Optional organic wood knot swirl on select planks only
        let knotSwirl = 0.0;
        let knotDark = 0.0;
        if (sp.hasKnot) {
          const kdx = (u - sp.knotU) * 2.4;
          const kdy = knotDy * 0.85;
          const kDist = Math.sqrt(kdx * kdx + kdy * kdy);
          if (kDist < 0.24) {
            const kt = 1.0 - kDist / 0.24;
            knotSwirl = kt * kt * 0.55;
            if (kDist < 0.065) {
              knotDark = (1.0 - kDist / 0.065) * 0.085;
            }
          }
        }

        // Quarter-sawn linear vs flat-sawn cathedral arch growth-ring coordinate
        const duArch = u - sp.archCenter;
        const cathedral = sp.archAmp * (duArch * duArch * 2.2);
        const warp = (nLow(u * 0.8 + pIdx * 0.31, v * 1.4) - 0.5) * 0.18;
        const ringCoord = (pf + cathedral + warp + knotSwirl) * sp.ringFreq + sp.phase;

        // Asymmetric real-oak profile: wide bright springwood, narrow dark latewood vessel line
        const rawWave = 0.5 + 0.5 * Math.sin(ringCoord * 6.283185);
        const latewoodLine = Math.pow(rawWave, 2.4);
        const springProfile = 1.0 - latewoodLine; // 1 in wide springwood, 0 in narrow autumn pores

        // Fine elongated oak vessel pores & medullary rays
        const poreFine = nFiber(u * 0.42 + pIdx * 0.19, v * 4.2);
        const midVar = nMid(u * 1.3 + pIdx * 0.23, v * 1.7) - 0.5;

        // Fine cutlery surface scratches (high-frequency anisotropic diagonal micro-scratches)
        const sc1 = nScratchA(u * 2.8 + v * 0.35, v * 22.0 - u * 1.4);
        const sc2 = nScratchB(u * 2.4 - v * 0.45, v * 19.0 + u * 1.7);
        const scratchMask = (sc1 > 0.905 ? (sc1 - 0.905) * 10.5 : 0.0) + (sc2 > 0.915 ? (sc2 - 0.915) * 11.5 : 0.0);
        const scratchClamped = scratchMask > 1.0 ? 1.0 : scratchMask;

        // Subtle cup ring stains
        let stainDrop = 0.0;
        for (let s = 0; s < cupStains.length; s++) {
          const cs = cupStains[s];
          const dx = u - cs.u;
          const dy = (v - cs.v) * 0.72;
          const d = Math.sqrt(dx * dx + dy * dy);
          const ringDiff = Math.abs(d - cs.r);
          if (ringDiff < cs.w) {
            const st = 1.0 - ringDiff / cs.w;
            stainDrop += st * st * 0.036;
          }
        }

        const woodSignal = springProfile * 0.72 + poreFine * 0.28;
        const patinaDrop = seamPatina * 0.075 + endPatina * 0.105;

        // Height field: smooth plank surface with shallow vessel pores & cutlery scratches (-0.08)
        let hVal = grooveMask * (0.58 + woodSignal * 0.24 - scratchClamped * 0.08) + (1.0 - grooveMask) * 0.08;
        if (hVal < 0) hVal = 0; else if (hVal > 1) hVal = 1;

        // Roughness field: well-wiped center 0.36..0.46, seams/ends/scratches dry 0.64..0.86
        const edgeWear = Math.min(1.0, seamPatina * 0.75 + endPatina * 0.85 + scratchClamped * 0.8 + stainDrop * 6.0);
        const centerRough = 0.36 + (1.0 - springProfile) * 0.07 + (1.0 - poreFine) * 0.04;
        const rVal = grooveMask * (centerRough * (1.0 - edgeWear) + (0.68 + (1.0 - poreFine) * 0.16) * edgeWear) + (1.0 - grooveMask) * 0.88;

        // OKLCH color: low-contrast wood grain (0.034..0.046), rich plank-to-plank variety, aged patina
        // Raised slightly (+0.11) to compensate cleanly for oakFurnitureMat warm tint multiplier so final albedo sits at L=0.45..0.58
        const plankL = (sp.baseL + 0.11)
          + (woodSignal - 0.62) * sp.grainAmp
          + midVar * 0.024
          - patinaDrop
          - knotDark
          - stainDrop
          - scratchClamped * 0.022;

        const finalL = grooveMask * plankL + (1.0 - grooveMask) * 0.18;
        const finalC = grooveMask * (sp.baseC * (1.0 - patinaDrop * 1.4)) + (1.0 - grooveMask) * 0.025;

        const idx = rowBase + x;
        height[idx] = hVal;
        rough[idx] = rVal;
        const i4 = idx << 2;
        oklchWriteRgb(finalL, finalC, sp.baseH - patinaDrop * 22, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 1, 1, 'oakWood');
  }

  // 4. Quilted Bed Duvet Cloth ONLY (512x512 - gentle curved stitch lines, soft loft, <= 0.07 ΔL)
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
        // Soft curved quilting stitch channels (gentle wave, narrow stitch seam)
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

  // 5. Plain-Weave Slub Linen & Cotton (512x512 - ZERO diamond/waffle grid!)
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

        // Subtle anisotropic linen slub threads + soft low-frequency fabric crease shading
        const slub = nSlubX(u * 0.35, v * 3.8) * 0.5 + nSlubY(u * 3.8, v * 0.35) * 0.5;
        const softCrease = nFold(u * 1.5, v * 1.5);

        const hVal = 0.38 + plainWeave * 0.24 + slub * 0.20 + softCrease * 0.18;
        const idx = rowBase + x;
        height[idx] = hVal;
        rough[idx] = 0.84 + (1.0 - plainWeave) * 0.11;

        const i4 = idx << 2;
        oklchWriteRgb(0.79 + (softCrease - 0.5) * 0.045 + (slub - 0.5) * 0.035, 0.018, 82, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 2, 2, 'linenWeave');
  }

  // 6. Brushed Velvet & Satin Twill Sheen (512x512 - ZERO diamond/waffle grid!)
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
        // Fine diagonal satin twill micro-ridges + velvety anisotropic nap sheen
        const twill = 0.5 + 0.5 * Math.sin((u * 160.0 + v * 80.0) * 6.283185);
        const nap = nNap(u * 1.2, v * 3.2);
        const brushSheen = nSheen(u * 1.4, v * 1.8);

        const hVal = 0.42 + brushSheen * 0.28 + nap * 0.18 + twill * 0.12;
        const idx = rowBase + x;
        height[idx] = hVal;
        rough[idx] = 0.68 + (1.0 - brushSheen) * 0.14;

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

        // Micro-pore dimples + fine vellus down
        let micro = 0.62 + (pore - 0.5) * 0.24 + (mottle - 0.5) * 0.14;
        if (micro < 0) micro = 0; else if (micro > 1) micro = 1;

        const idx = rowBase + x;
        height[idx] = micro;
        // Subtle natural sebum highlight variation (0.46..0.64)
        rough[idx] = 0.46 + (1.0 - sub * 0.5 - pore * 0.5) * 0.18;

        // Warm blood-flow subsurface mottle: hue 36..54 deg, chroma 0.065..0.105
        const warmth = (1.0 - sub) * 0.6 + (1.0 - mottle) * 0.4;
        const L = 0.78 - warmth * 0.045 + (pore - 0.5) * 0.022;
        const C = 0.065 + warmth * 0.040;
        const h = 54.0 - warmth * 18.0; // shifts toward rosy peach 36° in warm zones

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
        rough[idx] = 0.70 + (1 - hVal) * 0.24;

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
        oklchWriteRgb(0.85, 0.035, 205 + ripple * 75 + swirl * 40, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 1, 1, 'waterSoap');
  }

  // 11. Creamy Dairy Cheese Paste & Aged Wax Rind (512x512 - NO dark fake craters; micro lactic crystals & pores)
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
        // Tiny sparkling white tyrosine/lactic crystals embedded in creamy paste
        const crystalSpeck = crystalRaw > 0.87 ? (crystalRaw - 0.87) * 7.6 : 0.0;
        const microPin = pore < 0.14 ? (0.14 - pore) * 2.2 : 0.0;

        const hVal = Math.max(0.1, Math.min(1.0, 0.56 + (butter - 0.5) * 0.18 + crystalSpeck * 0.28 - microPin * 0.26));
        const idx = rowBase + x;
        height[idx] = hVal;
        rough[idx] = 0.48 + (1.0 - butter) * 0.14 - crystalSpeck * 0.12;

        const i4 = idx << 2;
        oklchWriteRgb(0.83 + (butter - 0.5) * 0.04 + crystalSpeck * 0.05 - microPin * 0.04, 0.032, 86, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 1, 1, 'cheeseRindPaste');
  }

  // 12. Polyhedral Crystal Sugar, Honey Biscuit Glaze & Sparkling Candy (512x512 - Voronoi crystal facets)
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

    // Fast tiled 24x24 jittered Voronoi cellular grid for polyhedral sugar crystal facets!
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
        // Sparkling crystal facet roughness 0.14..0.34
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
        // Ultra-shallow concentric potter's wheel rings + warm ivory glaze pooling
        const wheelRing = 0.5 + 0.5 * Math.sin(rad * 46.0 * 6.283185);
        const pool = nGlaze(u, v);

        const hVal = 0.50 + wheelRing * 0.16 + pool * 0.14;
        const idx = rowBase + x;
        height[idx] = hVal;
        rough[idx] = 0.10 + (1.0 - pool) * 0.06;

        const i4 = idx << 2;
        oklchWriteRgb(0.86 + (pool - 0.5) * 0.024, 0.020, 88, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 1, 1, 'porcelainGlaze');
  }

  // 14. Dry Charcoal Chalk Streak Grain & Beeswax (512x512 - NO brick mortar joints!)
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
   * Apply custom Fresnel Thin-Film iridescence shader hook onto sleepBubbleMat
   * Center alpha = 0.035 (96.5% transparent so Giant's nose/eyes show cleanly without glass-ball milkiness),
   * Rim rises to 0.74 via pow(1 - N·V, 3.6) with cyan/sakura/gold thin-film tint + sharp key specular glint.
   */
  function attachThinFilmBubbleShader(material) {
    material.onBeforeCompile = function (shader) {
      shader.vertexShader = 'varying float vBubbleHeight;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvBubbleHeight = position.y;'
      );

      shader.fragmentShader = 'varying float vBubbleHeight;\n' + shader.fragmentShader.replace(
        '#include <tonemapping_fragment>',
        [
          'vec3 nBub = normalize( vNormal );',
          'vec3 vBub = normalize( vViewPosition );',
          'float ndv = clamp( abs( dot( nBub, vBub ) ), 0.0, 1.0 );',
          'float fresnel = pow( 1.0 - ndv, 3.6 );',
          'vec3 reflDir = reflect( -vBub, nBub );',
          'float keySpec = pow( max( dot( reflDir, normalize( vec3( -0.45, 0.72, 0.52 ) ) ), 0.0 ), 96.0 );',
          'float moonSpec = pow( max( dot( reflDir, normalize( vec3( 0.25, 0.52, -0.82 ) ) ), 0.0 ), 72.0 ) * 0.48;',
          'vec3 filmCyan = vec3( 0.40, 0.84, 1.00 );',
          'vec3 filmSakura = vec3( 1.00, 0.56, 0.78 );',
          'vec3 filmGold = vec3( 1.00, 0.90, 0.54 );',
          'float filmT = clamp( ( 1.0 - ndv ) * 1.35 + vBubbleHeight * 0.30, 0.0, 1.0 );',
          'vec3 filmColor = mix( filmCyan, filmSakura, smoothstep( 0.14, 0.60, filmT ) );',
          'filmColor = mix( filmColor, filmGold, smoothstep( 0.60, 0.96, filmT ) );',
          'float rimAlpha = mix( 0.035, 0.74, fresnel );',
          'float specWeight = clamp( keySpec + moonSpec, 0.0, 1.0 );',
          'float outAlpha = clamp( max( rimAlpha, specWeight * 0.90 ), 0.035, 0.90 );',
          'vec3 outRgb = mix( gl_FragColor.rgb * 0.25 + filmColor * 0.38, filmColor * 1.15, fresnel );',
          'outRgb += vec3( 1.0, 0.98, 0.94 ) * ( keySpec * 1.85 + moonSpec * 1.10 );',
          'gl_FragColor = vec4( outRgb, outAlpha );',
          '#include <tonemapping_fragment>'
        ].join('\n')
      );
    };
    material.customProgramCacheKey = function () {
      return 'thin-film-fresnel-bubble-v2';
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

    // --- Architecture, Furniture & Drapery Materials (low envMapIntensity on matte surfaces preserves deep darks!) ---
    registerMat('castleFloorMat', 'castleStone', [0.60, 0.032, 70], { roughness: 0.78, metalness: 0.03, bumpScale: 0.045, envMapIntensity: 0.26 });
    registerMat('castleWallMat', 'wallBrick', [0.50, 0.042, 272], { roughness: 0.88, metalness: 0.02, bumpScale: 0.042, envMapIntensity: 0.25 });
    registerMat('carvedStoneMat', 'castleStone', [0.62, 0.028, 258], { roughness: 0.76, metalness: 0.02, bumpScale: 0.030, envMapIntensity: 0.28 });
    registerMat('oakFurnitureMat', 'oakWood', [0.84, 0.035, 62], { roughness: 0.44, metalness: 0.03, bumpScale: 0.016, envMapIntensity: 0.34 });
    registerMat('darkTimberMat', 'oakWood', [0.46, 0.055, 50], { roughness: 0.60, metalness: 0.03, bumpScale: 0.018, envMapIntensity: 0.28 });
    registerMat('royalTapestryMat', 'velvetSatin', [0.48, 0.165, 20], { roughness: 0.74, metalness: 0.03, bumpScale: 0.022, envMapIntensity: 0.34, side: THREE.DoubleSide });
    registerMat('windowCurtainMat', 'velvetSatin', [0.34, 0.110, 258], { roughness: 0.76, metalness: 0.03, bumpScale: 0.024, envMapIntensity: 0.30, side: THREE.DoubleSide });
    registerMat('bedQuiltMat', 'quiltedCloth', [0.56, 0.125, 248], { roughness: 0.86, metalness: 0.01, bumpScale: 0.028, envMapIntensity: 0.30, side: THREE.DoubleSide });
    registerMat('pillowLinenMat', 'linenWeave', [0.84, 0.032, 84], { roughness: 0.88, metalness: 0.01, bumpScale: 0.018, envMapIntensity: 0.28, side: THREE.DoubleSide });
    registerMat('napkinClothMat', 'linenWeave', [0.80, 0.085, 52], { roughness: 0.88, metalness: 0.01, bumpScale: 0.018, envMapIntensity: 0.28, side: THREE.DoubleSide });
    registerMat('bookCoverMat', 'linenWeave', [0.82, 0.025, 82], { roughness: 0.78, metalness: 0.02, bumpScale: 0.018, envMapIntensity: 0.30 });

    // --- Giant Character Materials ---
    registerMat('giantSkinMat', 'characterSkin', [0.82, 0.055, 50], { roughness: 0.56, metalness: 0.01, bumpScale: 0.014, envMapIntensity: 0.32 });
    registerMat('giantNoseBlushMat', 'characterSkin', [0.72, 0.115, 34], { roughness: 0.50, metalness: 0.01, bumpScale: 0.014, envMapIntensity: 0.34 });
    registerMat('giantCheekBlushMat', 'characterSkin', [0.74, 0.105, 32], { roughness: 0.54, metalness: 0.01, bumpScale: 0.012, envMapIntensity: 0.32 });
    registerMat('giantBeardMat', 'softFurHair', [0.85, 0.030, 80], { roughness: 0.82, metalness: 0.01, bumpScale: 0.038, envMapIntensity: 0.28, side: THREE.DoubleSide });
    registerMat('giantShirtMat', 'linenWeave', [0.83, 0.035, 86], { roughness: 0.88, metalness: 0.01, bumpScale: 0.018, envMapIntensity: 0.28, side: THREE.DoubleSide });
    registerMat('giantWaistcoatMat', 'velvetSatin', [0.48, 0.115, 152], { roughness: 0.74, metalness: 0.02, bumpScale: 0.022, envMapIntensity: 0.34, side: THREE.DoubleSide });
    registerMat('giantNightcapMat', 'linenWeave', [0.56, 0.125, 266], { roughness: 0.86, metalness: 0.01, bumpScale: 0.018, envMapIntensity: 0.28 });

    const bubbleMat = registerMat('sleepBubbleMat', 'waterSoap', [0.86, 0.045, 212], {
      physical: true,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      roughness: 0.03,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      bumpScale: 0.0015,
      envMapIntensity: 0.50,
      side: THREE.FrontSide
    });
    attachThinFilmBubbleShader(bubbleMat);

    // --- Mouse & Cozy Burrow Materials ---
    registerMat('mouseFurMat', 'softFurHair', [0.60, 0.052, 255], { roughness: 0.80, metalness: 0.01, bumpScale: 0.032, envMapIntensity: 0.28 });
    registerMat('mouseBellyMat', 'softFurHair', [0.82, 0.032, 78], { roughness: 0.82, metalness: 0.01, bumpScale: 0.025, envMapIntensity: 0.28 });
    registerMat('mousePinkMat', 'characterSkin', [0.76, 0.125, 18], { roughness: 0.54, metalness: 0.01, bumpScale: 0.012, envMapIntensity: 0.32, side: THREE.DoubleSide });
    registerMat('darkEyeMat', 'waterSoap', [0.18, 0.020, 260], { physical: true, roughness: 0.08, metalness: 0.04, clearcoat: 0.98, bumpScale: 0.003, envMapIntensity: 0.95 });
    registerMat('burrowHayMat', 'softFurHair', [0.76, 0.135, 84], { roughness: 0.84, metalness: 0.01, bumpScale: 0.040, envMapIntensity: 0.28 });

    // --- 6 Treasure Types & Varied Artisanal Food/Metal Materials ---
    registerMat('agedCheeseMat', 'cheeseRindPaste', [0.83, 0.155, 86], { roughness: 0.54, metalness: 0.01, bumpScale: 0.015, envMapIntensity: 0.36 });
    registerMat('goudaCheeseMat', 'cheeseRindPaste', [0.78, 0.165, 74], { roughness: 0.50, metalness: 0.01, bumpScale: 0.015, envMapIntensity: 0.38 });
    registerMat('cheeseRindMat', 'cheeseRindPaste', [0.46, 0.165, 32], { physical: true, roughness: 0.34, metalness: 0.02, clearcoat: 0.35, bumpScale: 0.014, envMapIntensity: 0.58 });
    registerMat('amberRindMat', 'cheeseRindPaste', [0.50, 0.145, 56], { physical: true, roughness: 0.36, metalness: 0.02, clearcoat: 0.32, bumpScale: 0.014, envMapIntensity: 0.55 });
    registerMat('sugarCubeMat', 'crystalSugarCandy', [0.86, 0.020, 88], { physical: true, roughness: 0.24, metalness: 0.02, clearcoat: 0.68, bumpScale: 0.022, envMapIntensity: 0.78 });
    registerMat('roseSugarMat', 'crystalSugarCandy', [0.78, 0.092, 20], { physical: true, roughness: 0.24, metalness: 0.02, clearcoat: 0.68, bumpScale: 0.022, envMapIntensity: 0.78 });
    registerMat('honeyBiscuitMat', 'crystalSugarCandy', [0.66, 0.145, 66], { physical: true, roughness: 0.38, metalness: 0.01, clearcoat: 0.28, bumpScale: 0.018, envMapIntensity: 0.46 });
    registerMat('goldTreasureMat', 'hammeredMetal', [0.81, 0.155, 82], { roughness: 0.19, metalness: 0.92, bumpScale: 0.024, envMapIntensity: 1.55 });
    registerMat('silverCutleryMat', 'hammeredMetal', [0.84, 0.015, 245], { roughness: 0.16, metalness: 0.94, bumpScale: 0.014, envMapIntensity: 1.50 });
    registerMat('strawberryCandyMat', 'crystalSugarCandy', [0.54, 0.210, 18], { physical: true, roughness: 0.07, metalness: 0.02, clearcoat: 1.0, bumpScale: 0.008, envMapIntensity: 0.98 });
    registerMat('raspberryCandyMat', 'crystalSugarCandy', [0.56, 0.200, 350], { physical: true, roughness: 0.07, metalness: 0.02, clearcoat: 1.0, bumpScale: 0.008, envMapIntensity: 0.98 });
    registerMat('milkSwirlMat', 'porcelainGlaze', [0.86, 0.032, 86], { physical: true, roughness: 0.10, metalness: 0.01, clearcoat: 0.95, bumpScale: 0.005, envMapIntensity: 0.88 });
    registerMat('candyCellophaneMat', 'crystalSugarCandy', [0.86, 0.018, 225], {
      physical: true,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      roughness: 0.09,
      metalness: 0.04,
      clearcoat: 1.0,
      bumpScale: 0.009,
      envMapIntensity: 1.05,
      side: THREE.DoubleSide
    });
    registerMat('rubyGemMat', 'waterSoap', [0.52, 0.215, 20], { physical: true, roughness: 0.06, metalness: 0.08, clearcoat: 1.0, bumpScale: 0.008, envMapIntensity: 1.55 });

    // --- Prank Tools, Tableware, Candlesticks & Hiding Spot Materials ---
    registerMat('charcoalDoodleMat', 'charcoalWax', [0.18, 0.018, 260], { roughness: 0.94, metalness: 0.01, bumpScale: 0.022, envMapIntensity: 0.25 });
    registerMat('candleWaxMat', 'charcoalWax', [0.84, 0.052, 84], { roughness: 0.46, metalness: 0.01, bumpScale: 0.010, envMapIntensity: 0.36 });
    registerMat('ribbonClothMat', 'velvetSatin', [0.58, 0.195, 16], { roughness: 0.34, metalness: 0.06, bumpScale: 0.014, envMapIntensity: 0.65, side: THREE.DoubleSide });
    registerMat('whiteFeatherMat', 'softFurHair', [0.86, 0.022, 92], { roughness: 0.72, metalness: 0.01, bumpScale: 0.032, envMapIntensity: 0.30, side: THREE.DoubleSide });
    registerMat('paperCrownMat', 'velvetSatin', [0.82, 0.145, 86], { roughness: 0.44, metalness: 0.10, bumpScale: 0.016, envMapIntensity: 0.55, side: THREE.DoubleSide });
    registerMat('ceramicGlazeMat', 'porcelainGlaze', [0.85, 0.022, 88], { physical: true, roughness: 0.12, metalness: 0.02, clearcoat: 0.92, bumpScale: 0.005, envMapIntensity: 0.92, side: THREE.DoubleSide });
    registerMat('teaLiquidMat', 'waterSoap', [0.46, 0.135, 52], { physical: true, transparent: true, opacity: 0.88, roughness: 0.06, metalness: 0.04, clearcoat: 1.0, bumpScale: 0.008, envMapIntensity: 0.98 });
    registerMat('slipperPlushMat', 'velvetSatin', [0.56, 0.135, 36], { roughness: 0.78, metalness: 0.01, bumpScale: 0.024, envMapIntensity: 0.32, side: THREE.DoubleSide });
    registerMat('leatherPouchMat', 'velvetSatin', [0.42, 0.095, 48], { roughness: 0.62, metalness: 0.03, bumpScale: 0.022, envMapIntensity: 0.36, side: THREE.DoubleSide });
    registerMat('waxPaperMat', 'linenWeave', [0.84, 0.038, 86], { physical: true, transparent: true, opacity: 0.86, roughness: 0.46, metalness: 0.01, clearcoat: 0.35, bumpScale: 0.010, envMapIntensity: 0.42, side: THREE.DoubleSide });
    registerMat('pepperGlassMat', 'waterSoap', [0.66, 0.055, 148], { physical: true, transparent: true, opacity: 0.72, roughness: 0.10, metalness: 0.08, clearcoat: 0.96, bumpScale: 0.010, envMapIntensity: 0.95 });
    registerMat('brassAccentMat', 'hammeredMetal', [0.72, 0.125, 74], { roughness: 0.26, metalness: 0.86, bumpScale: 0.022, envMapIntensity: 1.42 });
    registerMat('copperPotMat', 'hammeredMetal', [0.62, 0.135, 44], { roughness: 0.28, metalness: 0.86, bumpScale: 0.022, envMapIntensity: 1.38 });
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
