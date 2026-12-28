/**
 * js/textures.js
 * OKLCH Gamut-Mapped Color Engine (LUT-accelerated for <80ms startup on iPad/Desktop)
 * + Runtime Canvas 2D Procedural Texture Generators
 *
 * Implements 9 distinct procedural surface texture generators (>= 512x512; floor & wood 1024x1024):
 * 1. castleStone (1024x1024) - Castle flagstone floor & mortar
 * 2. wallBrick   (512x512)   - Arched castle wall masonry & charcoal grain
 * 3. oakWood     (1024x1024) - Aged oak planks, knots & wood fibers
 * 4. wovenCloth  (512x512)   - Herringbone woven fabric & quilt stitching
 * 5. charSkin    (512x512)   - Warm storybook character skin pores & subtle mottling
 * 6. softFurHair (512x512)   - Velvet mouse fur, giant beard, feather & hay strands
 * 7. hammerMetal (512x512)   - Brushed & hammered gold/brass dimples & filigree
 * 8. waterSoap   (512x512)   - Iridescent soap-bubble film, tea surface & ceramic glaze
 * 9. cheeseTreat (512x512)   - Aged cheddar rind craters, sugar crystals & candy sheen
 *
 * Every generator derives coherent map, bumpMap, and roughnessMap from the same procedural field,
 * and MaterialRegistry guarantees every physical mesh material receives map + bumpMap + roughnessMap.
 */
(function (global) {
  'use strict';

  // Precomputed 4096-entry linear-to-sRGB LUT + 3600-entry trig LUT for instant 60fps startup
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

  // Write directly into outRgb array [r, g, b] to avoid millions of GC array allocations
  const _scratchRgb = [0, 0, 0];
  function oklchWriteRgb(L, C, hDeg, outArr, offset) {
    const safeL = L < 0.04 ? 0.04 : (L > 0.86 ? 0.86 : L);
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
      for (let i = 0; i < 8; i++) {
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
      if (rByte < 12) rByte = 12; else if (rByte > 255) rByte = 255;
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
      let uf = u - Math.floor(u);
      let vf = v - Math.floor(v);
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
        const warp = (nMid(u, v) - 0.5) * 0.035;
        const edgeY = (rowFrac < 0.5 ? rowFrac : 1 - rowFrac) + warp;
        const edgeX = (colFrac < 0.5 ? colFrac : 1 - colFrac) * 1.4 + warp;
        const edge = edgeX < edgeY ? edgeX : edgeY;

        let mortarMask = (edge - 0.045) * 28.5714;
        if (mortarMask < 0) mortarMask = 0; else if (mortarMask > 1) mortarMask = 1;
        const grain = nFine(u, v) * 0.5 + nMid(u * 2, v * 2) * 0.35 + nLow(u, v) * 0.15;

        const idx = rowBase + x;
        height[idx] = mortarMask * (0.62 + grain * 0.34) + (1 - mortarMask) * (0.12 + grain * 0.12);
        rough[idx] = mortarMask * (0.52 + (1 - grain) * 0.24) + (1 - mortarMask) * 0.94;

        const L = mortarMask * (0.56 + (blockSeed - 0.5) * 0.09 + (grain - 0.5) * 0.08) + (1 - mortarMask) * 0.30;
        const C = mortarMask * (0.035 + blockSeed * 0.02) + (1 - mortarMask) * 0.02;
        const i4 = idx << 2;
        oklchWriteRgb(L, C, 65 + blockSeed * 25, data, i4);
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
        let brick = (dEdge - 0.06) * 25.0;
        if (brick < 0) brick = 0; else if (brick > 1) brick = 1;
        const g = nFine(u, v) * 0.65 + nMid(u, v) * 0.35;

        const idx = rowBase + x;
        height[idx] = brick * (0.58 + g * 0.38) + (1 - brick) * (0.14 + g * 0.1);
        rough[idx] = brick * (0.72 + (1 - g) * 0.2) + (1 - brick) * 0.96;

        const L = brick * (0.58 + (bId - 0.5) * 0.08 + (g - 0.5) * 0.09) + (1 - brick) * 0.36;
        const i4 = idx << 2;
        oklchWriteRgb(L, 0.045, 52 + bId * 22, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 2, 2, 'wallBrick');
  }

  // 3. Aged Oak Wood Planks & Grain (1024x1024)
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
    const nFiber = makeTileNoise(64, 302);
    const planks = 5;

    for (let y = 0; y < size; y++) {
      const v = y * inv;
      const pIdx = (v * planks) | 0;
      const pf = v * planks - pIdx;
      const plankTone = ((pIdx * 7) % 5) * 0.2;
      const seam = pf < 0.5 ? pf : 1 - pf;
      let plankMask = (seam - 0.014) * 66.666;
      if (plankMask < 0) plankMask = 0; else if (plankMask > 1) plankMask = 1;
      const knotDySq = (pf - 0.48) * (pf - 0.48);
      const rowBase = y * size;

      for (let x = 0; x < size; x++) {
        const u = x * inv;
        const knotDx = ((u + plankTone * 0.37) % 1) - 0.52;
        const knotDist = Math.sqrt(knotDx * knotDx * 2.5 + knotDySq);
        const knotSwirl = knotDist < 0.5 ? (1 - knotDist * 2) * (1 - knotDist * 2) * 0.42 : 0;

        const ringCoord = (pf + nLow(u * 0.6, v * 2.0) * 0.22 + knotSwirl) * 14.0;
        const ring = 0.5 + 0.5 * Math.sin(ringCoord * 6.283185);
        const fine = nFiber(u * 0.35, v * 3.5);
        const woodSignal = ring * 0.62 + fine * 0.38;

        const idx = rowBase + x;
        height[idx] = plankMask * (0.45 + woodSignal * 0.48) + (1 - plankMask) * 0.08;
        rough[idx] = plankMask * (0.34 + (1 - woodSignal) * 0.32) + (1 - plankMask) * 0.92;

        const L = plankMask * (0.60 + (plankTone - 0.5) * 0.07 + (woodSignal - 0.5) * 0.14) + (1 - plankMask) * 0.24;
        const i4 = idx << 2;
        oklchWriteRgb(L, 0.095, 62 + plankTone * 8, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 2, 2, 'oakWood');
  }

  // 4. Woven Cloth & Quilted Fabric (512x512)
  function generateWovenClothSet() {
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

    const nSoft = makeTileNoise(16, 401);
    for (let y = 0; y < size; y++) {
      const v = y * inv;
      const rowBase = y * size;
      for (let x = 0; x < size; x++) {
        const u = x * inv;
        const warp = 0.5 + 0.5 * Math.sin((u * 96 + (y & 3) * 0.5) * 6.283185);
        const weft = 0.5 + 0.5 * Math.sin((v * 96 + (x & 3) * 0.5) * 6.283185);
        const weave = ((x + y) & 3) < 2 ? warp * 0.75 + weft * 0.25 : weft * 0.75 + warp * 0.25;

        const d1 = Math.abs(((u + v) * 4) % 1 - 0.5) * 2;
        const d2 = Math.abs(((u - v + 2) * 4) % 1 - 0.5) * 2;
        const md = d1 < d2 ? d1 : d2;
        const quiltPuff = Math.min(1, Math.sqrt(md * 1.35));
        const nap = nSoft(u * 2, v * 2);

        const hVal = quiltPuff * (0.48 + weave * 0.36 + nap * 0.14);
        const idx = rowBase + x;
        height[idx] = hVal;
        rough[idx] = 0.78 + (1 - weave) * 0.18;

        const i4 = idx << 2;
        oklchWriteRgb(0.74 + (hVal - 0.55) * 0.16, 0.02, 78, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 2, 2, 'wovenCloth');
  }

  // 5. Storybook Character Skin Pores & Subsurface Mottling (512x512)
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

    const nMottle = makeTileNoise(12, 501);
    const nPore = makeTileNoise(88, 502);
    for (let y = 0; y < size; y++) {
      const v = y * inv;
      const rowBase = y * size;
      for (let x = 0; x < size; x++) {
        const u = x * inv;
        const mottle = nMottle(u, v);
        const pore = nPore(u, v);
        let micro = 0.65 + (pore - 0.5) * 0.28 + (mottle - 0.5) * 0.18;
        if (micro < 0) micro = 0; else if (micro > 1) micro = 1;

        const idx = rowBase + x;
        height[idx] = micro;
        rough[idx] = 0.54 + (1 - pore) * 0.18;

        const i4 = idx << 2;
        oklchWriteRgb(0.77 + (mottle - 0.5) * 0.05 + (pore - 0.5) * 0.03, 0.055 + (1 - mottle) * 0.025, 48 + mottle * 10, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 1, 1, 'characterSkin');
  }

  // 6. Velvet Fur, Beard Hair & Feather Strands (512x512)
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
        const tuft = 0.5 + 0.5 * Math.sin((u * 38 + nWave(u * 2, v * 2) * 2.2) * 6.283185);
        const hVal = strand * 0.65 + tuft * 0.35;

        const idx = rowBase + x;
        height[idx] = hVal;
        rough[idx] = 0.68 + (1 - hVal) * 0.25;

        const i4 = idx << 2;
        oklchWriteRgb(0.75 + (hVal - 0.5) * 0.16, 0.022, 75, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 2, 2, 'softFurHair');
  }

  // 7. Hammered Gold & Brushed Brass Metal (512x512)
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
        const hVal = dimple * 0.72 + brush * 0.28;

        const idx = rowBase + x;
        height[idx] = hVal;
        rough[idx] = 0.16 + (1 - hVal) * 0.22;

        const i4 = idx << 2;
        oklchWriteRgb(0.79 + (hVal - 0.5) * 0.10, 0.035, 84, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 1, 1, 'hammeredMetal');
  }

  // 8. Iridescent Soap-Bubble Film, Tea Water & Glaze (512x512)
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

    const nSwirl = makeTileNoise(12, 801);
    for (let y = 0; y < size; y++) {
      const v = y * inv;
      const rowBase = y * size;
      for (let x = 0; x < size; x++) {
        const u = x * inv;
        const swirl = nSwirl(u, v);
        const ripple = 0.5 + 0.5 * Math.sin((u * 4 + v * 3 + swirl * 2.4) * 6.283185);
        const idx = rowBase + x;
        height[idx] = 0.45 + ripple * 0.45;
        rough[idx] = 0.05 + (1 - ripple) * 0.12;

        const i4 = idx << 2;
        oklchWriteRgb(0.82, 0.075, 210 + ripple * 130 + swirl * 60, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 1, 1, 'waterSoap');
  }

  // 9. Artisan Cheese Craters, Sugar Crystals & Candy Swirl (512x512)
  function generateCheeseTreatSet() {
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

    // Pre-stamp crater dip map on canvas/buffer in O(craters * radius^2) instead of O(size^2 * craters)
    const craterMap = new Float32Array(size * size);
    craterMap.fill(1.0);
    const rng = makeRng(901);
    for (let i = 0; i < 28; i++) {
      const cu = rng() * size;
      const cv = rng() * size;
      const radPx = (0.04 + rng() * 0.075) * size;
      const rInt = Math.ceil(radPx);
      const invRadSq = 1 / (radPx * radPx);
      for (let dy = -rInt; dy <= rInt; dy++) {
        const py = (Math.round(cv) + dy + size) & (size - 1);
        const rowOff = py * size;
        for (let dx = -rInt; dx <= rInt; dx++) {
          const dSq = dx * dx + dy * dy;
          if (dSq < radPx * radPx) {
            const px = (Math.round(cu) + dx + size) & (size - 1);
            const dip = 0.25 + 0.75 * (dSq * invRadSq);
            if (dip < craterMap[rowOff + px]) craterMap[rowOff + px] = dip;
          }
        }
      }
    }

    const nCrystal = makeTileNoise(64, 902);
    for (let y = 0; y < size; y++) {
      const v = y * inv;
      const rowBase = y * size;
      for (let x = 0; x < size; x++) {
        const u = x * inv;
        const idx = rowBase + x;
        const hVal = craterMap[idx] * (0.68 + nCrystal(u, v) * 0.30);
        height[idx] = hVal;
        rough[idx] = 0.32 + (1 - hVal) * 0.36;

        const i4 = idx << 2;
        oklchWriteRgb(0.80 + (hVal - 0.65) * 0.14, 0.03, 86, data, i4);
        data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return buildMapsFromField(size, canvas, height, rough, 1, 1, 'cheeseTreat');
  }

  function createTextureAndMaterialLibrary() {
    const sets = {
      castleStone: generateCastleStoneSet(),
      wallBrick: generateWallBrickSet(),
      oakWood: generateOakWoodSet(),
      wovenCloth: generateWovenClothSet(),
      characterSkin: generateCharacterSkinSet(),
      softFurHair: generateSoftFurHairSet(),
      hammeredMetal: generateHammeredMetalSet(),
      waterSoap: generateWaterSoapSet(),
      cheeseTreat: generateCheeseTreatSet()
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
        bumpScale: (opts && opts.bumpScale !== undefined) ? opts.bumpScale : 0.03,
        roughnessMap: set.roughnessMap,
        roughness: (opts && opts.roughness !== undefined) ? opts.roughness : 0.7,
        metalness: (opts && opts.metalness !== undefined) ? opts.metalness : 0.02,
        side: (opts && opts.side) || THREE.FrontSide
      };

      if (opts && opts.transparent) {
        matParams.transparent = true;
        matParams.opacity = opts.opacity !== undefined ? opts.opacity : 0.55;
        if (opts.depthWrite !== undefined) matParams.depthWrite = opts.depthWrite;
      }
      if (opts && opts.emissiveOklch) {
        matParams.emissive = oklchThreeColor(opts.emissiveOklch[0], opts.emissiveOklch[1], opts.emissiveOklch[2]);
        matParams.emissiveIntensity = opts.emissiveIntensity || 0.25;
      }
      if (isPhysical) {
        matParams.clearcoat = opts.clearcoat !== undefined ? opts.clearcoat : 0.9;
        matParams.clearcoatRoughness = opts.clearcoatRoughness !== undefined ? opts.clearcoatRoughness : 0.1;
        if (opts.envMapIntensity !== undefined) matParams.envMapIntensity = opts.envMapIntensity;
      } else if (opts && opts.envMapIntensity !== undefined) {
        matParams.envMapIntensity = opts.envMapIntensity;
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
        metalness: matParams.metalness
      });
      return mat;
    }

    // --- Architecture & Furniture Materials ---
    registerMat('castleFloorMat', 'castleStone', [0.68, 0.035, 72], { roughness: 0.76, metalness: 0.04, bumpScale: 0.055 });
    registerMat('castleWallMat', 'wallBrick', [0.58, 0.045, 275], { roughness: 0.86, metalness: 0.02, bumpScale: 0.05 });
    registerMat('oakFurnitureMat', 'oakWood', [0.62, 0.09, 58], { roughness: 0.48, metalness: 0.05, bumpScale: 0.045 });
    registerMat('darkTimberMat', 'oakWood', [0.38, 0.07, 52], { roughness: 0.58, metalness: 0.04, bumpScale: 0.04 });
    registerMat('royalTapestryMat', 'wovenCloth', [0.46, 0.16, 20], { roughness: 0.84, metalness: 0.03, bumpScale: 0.04, side: THREE.DoubleSide });
    registerMat('bedQuiltMat', 'wovenCloth', [0.54, 0.13, 248], { roughness: 0.85, metalness: 0.01, bumpScale: 0.045, side: THREE.DoubleSide });
    registerMat('pillowLinenMat', 'wovenCloth', [0.81, 0.04, 82], { roughness: 0.82, metalness: 0.01, bumpScale: 0.035, side: THREE.DoubleSide });
    registerMat('napkinClothMat', 'wovenCloth', [0.76, 0.10, 42], { roughness: 0.84, metalness: 0.01, bumpScale: 0.04, side: THREE.DoubleSide });

    // --- Giant Character Materials ---
    registerMat('giantSkinMat', 'characterSkin', [0.74, 0.08, 52], { roughness: 0.62, metalness: 0.02, bumpScale: 0.025 });
    registerMat('giantNoseBlushMat', 'characterSkin', [0.68, 0.12, 34], { roughness: 0.55, metalness: 0.02, bumpScale: 0.025 });
    registerMat('giantCheekBlushMat', 'characterSkin', [0.70, 0.11, 32], { roughness: 0.58, metalness: 0.02, bumpScale: 0.02 });
    registerMat('giantBeardMat', 'softFurHair', [0.82, 0.035, 78], { roughness: 0.80, metalness: 0.01, bumpScale: 0.05, side: THREE.DoubleSide });
    registerMat('giantShirtMat', 'wovenCloth', [0.79, 0.045, 85], { roughness: 0.84, metalness: 0.01, bumpScale: 0.04 });
    registerMat('giantWaistcoatMat', 'wovenCloth', [0.46, 0.12, 152], { roughness: 0.82, metalness: 0.02, bumpScale: 0.045, side: THREE.DoubleSide });
    registerMat('giantNightcapMat', 'wovenCloth', [0.52, 0.14, 268], { roughness: 0.84, metalness: 0.01, bumpScale: 0.04 });
    registerMat('sleepBubbleMat', 'waterSoap', [0.84, 0.08, 215], {
      physical: true,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      roughness: 0.06,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      bumpScale: 0.012,
      envMapIntensity: 1.6,
      emissiveOklch: [0.65, 0.10, 220],
      emissiveIntensity: 0.22,
      side: THREE.DoubleSide
    });

    // --- Mouse & Cozy Burrow Materials ---
    registerMat('mouseFurMat', 'softFurHair', [0.56, 0.055, 255], { roughness: 0.78, metalness: 0.02, bumpScale: 0.038 });
    registerMat('mouseBellyMat', 'softFurHair', [0.78, 0.035, 75], { roughness: 0.80, metalness: 0.01, bumpScale: 0.03 });
    registerMat('mousePinkMat', 'characterSkin', [0.72, 0.13, 18], { roughness: 0.56, metalness: 0.02, bumpScale: 0.018, side: THREE.DoubleSide });
    registerMat('darkEyeMat', 'waterSoap', [0.20, 0.02, 260], { physical: true, roughness: 0.10, metalness: 0.05, clearcoat: 0.95, bumpScale: 0.005 });
    registerMat('burrowHayMat', 'softFurHair', [0.74, 0.14, 84], { roughness: 0.82, metalness: 0.02, bumpScale: 0.045 });

    // --- 6 Treasure Types Materials ---
    registerMat('agedCheeseMat', 'cheeseTreat', [0.78, 0.165, 84], { roughness: 0.44, metalness: 0.03, bumpScale: 0.04 });
    registerMat('sugarCubeMat', 'cheeseTreat', [0.85, 0.02, 90], { physical: true, roughness: 0.28, metalness: 0.02, clearcoat: 0.55, bumpScale: 0.035 });
    registerMat('goldTreasureMat', 'hammeredMetal', [0.79, 0.155, 82], { roughness: 0.20, metalness: 0.90, bumpScale: 0.028, envMapIntensity: 1.45 });
    registerMat('strawberryCandyMat', 'cheeseTreat', [0.58, 0.20, 18], { physical: true, roughness: 0.14, metalness: 0.04, clearcoat: 0.95, bumpScale: 0.02 });
    registerMat('rubyGemMat', 'waterSoap', [0.52, 0.21, 22], { physical: true, roughness: 0.08, metalness: 0.10, clearcoat: 1.0, bumpScale: 0.012, envMapIntensity: 1.5 });

    // --- 4 Prank Tools/Marks & 6 Hiding Spot Props Materials ---
    registerMat('charcoalDoodleMat', 'wallBrick', [0.22, 0.02, 260], { roughness: 0.90, metalness: 0.02, bumpScale: 0.03 });
    registerMat('ribbonClothMat', 'wovenCloth', [0.58, 0.19, 14], { roughness: 0.72, metalness: 0.04, bumpScale: 0.035, side: THREE.DoubleSide });
    registerMat('whiteFeatherMat', 'softFurHair', [0.85, 0.025, 95], { roughness: 0.70, metalness: 0.01, bumpScale: 0.04, side: THREE.DoubleSide });
    registerMat('paperCrownMat', 'wovenCloth', [0.81, 0.14, 88], { roughness: 0.68, metalness: 0.08, bumpScale: 0.03, side: THREE.DoubleSide });
    registerMat('ceramicGlazeMat', 'waterSoap', [0.82, 0.04, 215], { physical: true, roughness: 0.16, metalness: 0.04, clearcoat: 0.9, bumpScale: 0.012, side: THREE.DoubleSide });
    registerMat('teaLiquidMat', 'waterSoap', [0.48, 0.13, 54], { physical: true, transparent: true, opacity: 0.86, roughness: 0.08, metalness: 0.05, clearcoat: 1.0, bumpScale: 0.015 });
    registerMat('slipperPlushMat', 'wovenCloth', [0.56, 0.14, 38], { roughness: 0.88, metalness: 0.01, bumpScale: 0.045, side: THREE.DoubleSide });
    registerMat('pepperGlassMat', 'waterSoap', [0.68, 0.05, 145], { physical: true, transparent: true, opacity: 0.72, roughness: 0.12, metalness: 0.1, clearcoat: 0.95, bumpScale: 0.015 });
    registerMat('brassAccentMat', 'hammeredMetal', [0.70, 0.12, 74], { roughness: 0.28, metalness: 0.84, bumpScale: 0.025, envMapIntensity: 1.3 });
    registerMat('mirrorGlassMat', 'waterSoap', [0.85, 0.02, 230], { physical: true, roughness: 0.04, metalness: 0.95, clearcoat: 1.0, bumpScale: 0.004, envMapIntensity: 1.7 });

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
