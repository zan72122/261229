/* ============================================================================
 * palette-and-textures.js
 * OKLCH色空間ユーティリティ・PMREM用RoomEnvironment・Canvas2Dプロシージャルテクスチャ8種
 * 高速シームレスFBM-LUT方式により 1024x1024 / 512x512 の全テクスチャ組（map / bumpMap / roughnessMap / normalMap）を瞬時に生成
 * ============================================================================ */
(function (global) {
  'use strict';

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function linearToSrgb(c) {
    c = clamp01(c);
    return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  }

  // OKLCH (L: 0..1, C: 0..0.4, hDeg: 0..360) -> { r, g, b, hex, css }
  function oklch(L, C, hDeg) {
    const hRad = (hDeg * Math.PI) / 180;
    const a = C * Math.cos(hRad);
    const b = C * Math.sin(hRad);

    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;

    const lr = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    const lg = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    const lb = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

    const R = Math.round(linearToSrgb(lr) * 255);
    const G = Math.round(linearToSrgb(lg) * 255);
    const B = Math.round(linearToSrgb(lb) * 255);
    const hex = (R << 16) | (G << 8) | B;
    return {
      r: R,
      g: G,
      b: B,
      hex: hex,
      css: 'rgb(' + R + ',' + G + ',' + B + ')'
    };
  }

  const PALETTE = {
    auditoriumFog: oklch(0.18, 0.038, 282),
    skyZenith: oklch(0.22, 0.075, 272),
    skyMid: oklch(0.36, 0.105, 254),
    skyHorizon: oklch(0.56, 0.115, 52),

    stageWoodLight: oklch(0.62, 0.115, 70),
    stageWoodMid: oklch(0.51, 0.110, 62),
    stageWoodDark: oklch(0.33, 0.075, 52),

    turntableWoodLight: oklch(0.66, 0.120, 74),
    turntableWoodDark: oklch(0.38, 0.085, 56),

    velvetCrimson: oklch(0.43, 0.175, 21),
    velvetDeep: oklch(0.21, 0.105, 17),
    velvetSheen: oklch(0.62, 0.185, 26),
    curtainGoldTrim: oklch(0.76, 0.155, 84),

    cardboardLight: oklch(0.63, 0.102, 66),
    cardboardMid: oklch(0.52, 0.096, 58),
    cardboardDark: oklch(0.36, 0.074, 48),

    feltLeafBright: oklch(0.62, 0.165, 138),
    feltLeafMid: oklch(0.50, 0.150, 146),
    feltLeafShadow: oklch(0.34, 0.105, 152),
    feltOurLeaf: oklch(0.66, 0.175, 132),

    ourFlowerPetal: oklch(0.72, 0.200, 10),
    ourFlowerCenter: oklch(0.83, 0.165, 84),

    prince1Tunic: oklch(0.48, 0.170, 258),
    prince2Tunic: oklch(0.49, 0.155, 168),
    prince3Tunic: oklch(0.47, 0.175, 322),
    princeCape: oklch(0.42, 0.172, 24),
    princeCrownGold: oklch(0.80, 0.162, 83),
    skinBisque: oklch(0.79, 0.072, 58),
    cheekRose: oklch(0.68, 0.165, 18),

    brassBright: oklch(0.75, 0.135, 82),
    brassDark: oklch(0.44, 0.085, 74),
    steelMid: oklch(0.54, 0.020, 255),
    steelDark: oklch(0.28, 0.020, 255),

    auditoriumBrick: oklch(0.31, 0.055, 34),
    auditoriumMortar: oklch(0.21, 0.025, 40),
    seatFabric: oklch(0.34, 0.110, 295),
    kurokoCloth: oklch(0.22, 0.020, 270),

    spotWarm: oklch(0.84, 0.155, 74),
    spotCool: oklch(0.78, 0.140, 242),
    spotColor: oklch(0.72, 0.215, 336)
  };

  function hash2(x, y, seed) {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function valueNoise(x, y, period, seed) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const x0 = ((xi % period) + period) % period;
    const y0 = ((yi % period) + period) % period;
    const x1 = (x0 + 1) % period;
    const y1 = (y0 + 1) % period;
    const n00 = hash2(x0, y0, seed);
    const n10 = hash2(x1, y0, seed);
    const n01 = hash2(x0, y1, seed);
    const n11 = hash2(x1, y1, seed);
    return (n00 * (1 - u) + n10 * u) * (1 - v) + (n01 * (1 - u) + n11 * u) * v;
  }

  // 256x256 シームレスFBMルックアップテーブル（1024x1024テクスチャ生成を20倍高速化）
  const LUT_SIZE = 256;
  const LUT_MASK = LUT_SIZE - 1;
  function buildSeamlessFbmLut(baseFreq, octaves, seed) {
    const lut = new Float32Array(LUT_SIZE * LUT_SIZE);
    for (let y = 0; y < LUT_SIZE; y++) {
      const v = y / LUT_SIZE;
      for (let x = 0; x < LUT_SIZE; x++) {
        const u = x / LUT_SIZE;
        let sum = 0;
        let amp = 0.5;
        let freq = baseFreq;
        let norm = 0;
        for (let o = 0; o < octaves; o++) {
          sum += amp * valueNoise(u * freq, v * freq, freq, seed + o * 97);
          norm += amp;
          amp *= 0.5;
          freq *= 2;
        }
        lut[y * LUT_SIZE + x] = sum / norm;
      }
    }
    return lut;
  }

  // 高速ホワイトノイズLUT
  const GRAIN_LUT = new Float32Array(LUT_SIZE * LUT_SIZE);
  for (let i = 0; i < LUT_SIZE * LUT_SIZE; i++) {
    GRAIN_LUT[i] = hash2(i & LUT_MASK, i >> 8, 1337);
  }

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function wrapCanvasTexture(canvas, isColor, repeatX, repeatY) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX || 1, repeatY || 1);
    tex.anisotropy = 4;
    if (isColor) {
      if ('colorSpace' in tex) {
        tex.colorSpace = THREE.SRGBColorSpace;
      } else if ('encoding' in tex) {
        tex.encoding = THREE.sRGBEncoding;
      }
    }
    tex.needsUpdate = true;
    return tex;
  }

  function buildNormalCanvasFromHeight(heightBuf, size, strength) {
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(size, size);
    const d = img.data;
    const mask = size - 1;
    for (let y = 0; y < size; y++) {
      const ym = (y - 1) & mask;
      const yp = (y + 1) & mask;
      const rowOff = y * size;
      const umOff = ym * size;
      const dpOff = yp * size;
      for (let x = 0; x < size; x++) {
        const xm = (x - 1) & mask;
        const xp = (x + 1) & mask;
        const nx = (heightBuf[rowOff + xm] - heightBuf[rowOff + xp]) * strength;
        const ny = (heightBuf[umOff + x] - heightBuf[dpOff + x]) * strength;
        const inv = 127.5 / Math.sqrt(nx * nx + ny * ny + 1.0);
        const idx = (rowOff + x) << 2;
        d[idx] = (nx * inv + 127.5) | 0;
        d[idx + 1] = (ny * inv + 127.5) | 0;
        d[idx + 2] = (1.0 * inv + 127.5) | 0;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  function buildTextureTripletFromBuffers(size, colorData, bumpBuf, roughBuf, repX, repY, withNormalStrength) {
    const cMap = makeCanvas(size, size);
    const cBump = makeCanvas(size, size);
    const cRough = makeCanvas(size, size);
    const ctxM = cMap.getContext('2d');
    const ctxB = cBump.getContext('2d');
    const ctxR = cRough.getContext('2d');

    const imgM = ctxM.createImageData(size, size);
    const imgB = ctxB.createImageData(size, size);
    const imgR = ctxR.createImageData(size, size);
    imgM.data.set(colorData);

    const dB = imgB.data;
    const dR = imgR.data;
    const len = size * size;
    for (let i = 0; i < len; i++) {
      let b0 = bumpBuf[i];
      if (b0 < 0) b0 = 0; else if (b0 > 1) b0 = 1;
      let r0 = roughBuf[i];
      if (r0 < 0) r0 = 0; else if (r0 > 1) r0 = 1;
      const bv = (b0 * 255) | 0;
      const rv = (r0 * 255) | 0;
      const p = i << 2;
      dB[p] = dB[p + 1] = dB[p + 2] = bv;
      dB[p + 3] = 255;
      dR[p] = dR[p + 1] = dR[p + 2] = rv;
      dR[p + 3] = 255;
    }
    ctxM.putImageData(imgM, 0, 0);
    ctxB.putImageData(imgB, 0, 0);
    ctxR.putImageData(imgR, 0, 0);

    const out = {
      map: wrapCanvasTexture(cMap, true, repX, repY),
      bumpMap: wrapCanvasTexture(cBump, false, repX, repY),
      roughnessMap: wrapCanvasTexture(cRough, false, repX, repY)
    };
    if (withNormalStrength) {
      const cNorm = buildNormalCanvasFromHeight(bumpBuf, size, withNormalStrength);
      out.normalMap = wrapCanvasTexture(cNorm, false, repX, repY);
    }
    return out;
  }

  // 1. 舞台床・回転舞台用のニス塗り木目フローリング (1024x1024)
  function generateVarnishedWoodTexture(size, cLight, cMid, cDark, repX, repY, seedBase) {
    const N = size || 1024;
    const fbm = buildSeamlessFbmLut(8, 3, seedBase || 210);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);
    const planks = 8;
    const invN = 1 / N;

    for (let y = 0; y < N; y++) {
      const v = y * invN;
      const plankIdx = (v * planks) | 0;
      const plankFrac = v * planks - plankIdx;
      const seamV = plankFrac < 1 - plankFrac ? plankFrac : 1 - plankFrac;
      const plankSeed = hash2(plankIdx, 13, 101);
      const uShift = (plankSeed * N * 0.65) | 0;
      const ly = ((y >> 2) + plankIdx * 31) & LUT_MASK;
      const gy = (y & LUT_MASK) * LUT_SIZE;

      for (let x = 0; x < N; x++) {
        const xs = (x + uShift) & (N - 1);
        const u = xs * invN;
        const endSeam = u < 1 - u ? u : 1 - u;
        const lx = (xs >> 2) & LUT_MASK;
        const nLow = fbm[ly * LUT_SIZE + lx];
        const grainWave = Math.sin((u * 3.5 + nLow * 1.4) * 31.4159 + plankSeed * 6.28);
        const ring = 0.5 + 0.5 * grainWave;
        const fineFiber = GRAIN_LUT[gy + ((x >> 1) & LUT_MASK)] * 0.12;

        let r, g, b, hVal, rVal;
        if (seamV < 0.020 || endSeam < 0.007) {
          r = cDark.r * 0.62;
          g = cDark.g * 0.62;
          b = cDark.b * 0.62;
          hVal = 0.12;
          rVal = 0.78;
        } else {
          const t = clamp01(ring * 0.62 + nLow * 0.28 + fineFiber + (plankSeed - 0.5) * 0.18);
          if (t < 0.5) {
            const k = t * 2;
            r = cDark.r + (cMid.r - cDark.r) * k;
            g = cDark.g + (cMid.g - cDark.g) * k;
            b = cDark.b + (cMid.b - cDark.b) * k;
          } else {
            const k = (t - 0.5) * 2;
            r = cMid.r + (cLight.r - cMid.r) * k;
            g = cMid.g + (cLight.g - cMid.g) * k;
            b = cMid.b + (cLight.b - cMid.b) * k;
          }
          hVal = 0.48 + ring * 0.34 + fineFiber * 0.5;
          rVal = 0.13 + (1 - ring) * 0.15 + nLow * 0.08;
        }

        const idx = y * N + x;
        const p = idx << 2;
        color[p] = r;
        color[p + 1] = g;
        color[p + 2] = b;
        color[p + 3] = 255;
        bump[idx] = hVal;
        rough[idx] = rVal;
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, repX || 3, repY || 3, 0);
  }

  // 2. 舞台ベルベット幕・マント布地（ひだの陰影＋織り起毛＋法線マップ 512x512）
  function generateVelvetFabricTexture(size, cMain, cShadow, cSheen, repX, repY) {
    const N = size || 512;
    const fbm = buildSeamlessFbmLut(8, 3, 411);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);
    const invN = 1 / N;
    const gold = PALETTE.curtainGoldTrim;

    for (let y = 0; y < N; y++) {
      const v = y * invN;
      const hemGold = v > 0.945;
      const ly = ((y >> 1) & LUT_MASK) * LUT_SIZE;
      const gy = (y & LUT_MASK) * LUT_SIZE;

      for (let x = 0; x < N; x++) {
        const u = x * invN;
        const pleat1 = Math.sin(u * Math.PI * 12);
        const pleat2 = Math.sin(u * Math.PI * 24 + 0.7) * 0.35;
        const drapeNoise = fbm[ly + ((x >> 1) & LUT_MASK)] * 0.25;
        const fold = clamp01(0.5 + 0.38 * pleat1 + 0.16 * pleat2 + (drapeNoise - 0.12));
        const weave = ((x + y) & 1) * 0.05 + GRAIN_LUT[gy + (x & LUT_MASK)] * 0.08;

        let r, g, b, hVal, rVal;
        if (hemGold) {
          const braid = 0.5 + 0.5 * Math.sin((u * 48 + v * 24) * 6.28318);
          const k = 0.72 + 0.28 * braid;
          r = gold.r * k;
          g = gold.g * k;
          b = gold.b * k;
          hVal = 0.65 + 0.3 * braid;
          rVal = 0.32 + (1 - braid) * 0.2;
        } else {
          const sheenCurve = fold * fold;
          r = cShadow.r + (cMain.r - cShadow.r) * fold + (cSheen.r - cMain.r) * sheenCurve * 0.45;
          g = cShadow.g + (cMain.g - cShadow.g) * fold + (cSheen.g - cMain.g) * sheenCurve * 0.45;
          b = cShadow.b + (cMain.b - cShadow.b) * fold + (cSheen.b - cMain.b) * sheenCurve * 0.45;
          hVal = fold * 0.82 + weave;
          rVal = 0.88 - sheenCurve * 0.26 + weave * 0.25;
        }

        const idx = y * N + x;
        const p = idx << 2;
        color[p] = r;
        color[p + 1] = g;
        color[p + 2] = b;
        color[p + 3] = 255;
        bump[idx] = hVal;
        rough[idx] = rVal;
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, repX || 2, repY || 1, 3.2);
  }

  // 3. 手作り段ボール木の幹 (512x512)
  function generateCardboardBarkTexture(size) {
    const N = size || 512;
    const fbm = buildSeamlessFbmLut(8, 4, 521);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);
    const cL = PALETTE.cardboardLight;
    const cM = PALETTE.cardboardMid;
    const cD = PALETTE.cardboardDark;
    const invN = 1 / N;

    for (let y = 0; y < N; y++) {
      const ly = ((y >> 1) & LUT_MASK) * LUT_SIZE;
      const gy = (y & LUT_MASK) * LUT_SIZE;
      for (let x = 0; x < N; x++) {
        const u = x * invN;
        const flute = 0.5 + 0.5 * Math.sin(u * Math.PI * 72);
        const barkStroke = fbm[ly + (x & LUT_MASK)];
        const crayonGrain = GRAIN_LUT[gy + (x & LUT_MASK)] * 0.14;
        const barkGroove = Math.sqrt(Math.abs(Math.sin((u * 9 + barkStroke * 1.8) * Math.PI)));

        const t = clamp01(barkGroove * 0.55 + flute * 0.2 + barkStroke * 0.25 - crayonGrain * 0.3);
        const hi = t > 0.5 ? (t - 0.5) * 1.4 : 0;
        const idx = y * N + x;
        const p = idx << 2;
        color[p] = cD.r + (cM.r - cD.r) * t + (cL.r - cM.r) * hi;
        color[p + 1] = cD.g + (cM.g - cD.g) * t + (cL.g - cM.g) * hi;
        color[p + 2] = cD.b + (cM.b - cD.b) * t + (cL.b - cM.b) * hi;
        color[p + 3] = 255;
        bump[idx] = barkGroove * 0.6 + flute * 0.25 + crayonGrain;
        rough[idx] = 0.76 + (1 - flute) * 0.14 + crayonGrain * 0.3;
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 1, 1, 0);
  }

  // 4. 羊毛フェルト葉・花飾り (512x512)
  function generateWoolFeltFoliageTexture(size) {
    const N = size || 512;
    const fbm = buildSeamlessFbmLut(8, 4, 613);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);
    const invN = 1 / N;

    for (let y = 0; y < N; y++) {
      const v = y * invN;
      const ly = ((y >> 1) & LUT_MASK) * LUT_SIZE;
      const gy = (y & LUT_MASK) * LUT_SIZE;
      for (let x = 0; x < N; x++) {
        const u = x * invN;
        const dapple = fbm[ly + ((x >> 1) & LUT_MASK)];
        const fiber = Math.sin((u * 42 + v * 17 + dapple * 5) * 6.283) * Math.cos((u * 19 - v * 39) * 6.283);
        const fuzz = GRAIN_LUT[gy + (x & LUT_MASK)] * 0.22 + fiber * 0.08;
        const du = (u - 0.5) * 3.0;
        const vein = Math.exp(-du * du * 18) * 0.16;
        const tone = clamp01(0.38 + dapple * 0.45 + fuzz + vein);
        const lum = (150 + tone * 102) | 0;

        const idx = y * N + x;
        const p = idx << 2;
        color[p] = lum;
        color[p + 1] = lum < 250 ? lum + 3 : 255;
        color[p + 2] = (lum * 0.96) | 0;
        color[p + 3] = 255;
        bump[idx] = 0.42 + fuzz * 1.3 + vein * 1.5;
        rough[idx] = 0.84 + (0.5 - dapple) * 0.14 + fuzz * 0.2;
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 2, 2, 0);
  }

  // 5. ヘアライン金属（真鍮・スチール・王冠 512x512）
  function generateBrushedMetalTexture(size) {
    const N = size || 512;
    const fbm = buildSeamlessFbmLut(8, 3, 733);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);
    const invN = 1 / N;

    for (let y = 0; y < N; y++) {
      const rowScratch = hash2(3, y, 709) * 0.28 + hash2(7, y >> 1, 719) * 0.18;
      const v = y * invN;
      const ry = ((v * 4) % 1) - 0.5;
      const ly = ((y >> 1) & LUT_MASK) * LUT_SIZE;
      const gy = (y & LUT_MASK) * LUT_SIZE;

      for (let x = 0; x < N; x++) {
        const u = x * invN;
        const streak = fbm[ly + ((x >> 3) & LUT_MASK)];
        const micro = GRAIN_LUT[gy + (x & LUT_MASK)] * 0.08;
        const rx = ((u * 4) % 1) - 0.5;
        const isRivet = rx * rx + ry * ry < 0.003;

        const val = clamp01(0.62 + rowScratch * 0.5 + (streak - 0.5) * 0.22 + micro + (isRivet ? 0.18 : 0));
        const byte = (165 + val * 88) | 0;

        const idx = y * N + x;
        const p = idx << 2;
        color[p] = byte;
        color[p + 1] = byte;
        color[p + 2] = (byte * 0.98) | 0;
        color[p + 3] = 255;
        bump[idx] = isRivet ? 0.92 : 0.45 + rowScratch * 0.7 + micro;
        rough[idx] = isRivet ? 0.22 : 0.20 + (1 - val) * 0.32;
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 2, 2, 0);
  }

  // 6. 講堂レンガ・石積み壁 (512x512)
  function generateBrickMasonryTexture(size) {
    const N = size || 512;
    const fbm = buildSeamlessFbmLut(16, 3, 829);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);
    const rows = 12;
    const cols = 6;
    const cBrick = PALETTE.auditoriumBrick;
    const cMortar = PALETTE.auditoriumMortar;
    const invN = 1 / N;

    for (let y = 0; y < N; y++) {
      const v = y * invN;
      const row = (v * rows) | 0;
      const fy = v * rows - row;
      const stag = (row & 1) * 0.5;
      const ly = (y & LUT_MASK) * LUT_SIZE;

      for (let x = 0; x < N; x++) {
        const u = x * invN;
        const colF = u * cols + stag;
        const col = colF | 0;
        const fx = colF - col;
        const mortar = fx < 0.055 || fx > 0.945 || fy < 0.09 || fy > 0.91;
        const grain = fbm[ly + (x & LUT_MASK)];

        let r, g, b, hVal, rVal;
        if (mortar) {
          const m = 0.85 + grain * 0.3;
          r = cMortar.r * m;
          g = cMortar.g * m;
          b = cMortar.b * m;
          hVal = 0.18 + grain * 0.15;
          rVal = 0.92;
        } else {
          const brickTint = hash2(col % cols, row, 811) * 0.26 - 0.13;
          const k = clamp01(0.88 + brickTint + (grain - 0.5) * 0.28) * 1.25;
          r = cBrick.r * k;
          g = cBrick.g * k;
          b = cBrick.b * k;
          hVal = 0.62 + grain * 0.28;
          rVal = 0.72 + (1 - grain) * 0.18;
        }

        const idx = y * N + x;
        const p = idx << 2;
        color[p] = r;
        color[p + 1] = g;
        color[p + 2] = b;
        color[p + 3] = 255;
        bump[idx] = hVal;
        rough[idx] = rVal;
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 3, 3, 0);
  }

  // 7. 衣装布・客席ファブリック＆張り子クラフト肌質 (512x512)
  function generateCraftClothBisqueTexture(size) {
    const N = size || 512;
    const fbm = buildSeamlessFbmLut(8, 3, 907);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);

    for (let y = 0; y < N; y++) {
      const ly = ((y >> 1) & LUT_MASK) * LUT_SIZE;
      for (let x = 0; x < N; x++) {
        const twill = 0.5 + 0.5 * Math.sin((x + y) * 0.7);
        const soft = fbm[ly + ((x >> 1) & LUT_MASK)];
        const lum = (212 + soft * 30 + twill * 12) | 0;

        const idx = y * N + x;
        const p = idx << 2;
        color[p] = lum;
        color[p + 1] = (lum * 0.99) | 0;
        color[p + 2] = (lum * 0.97) | 0;
        color[p + 3] = 255;
        bump[idx] = 0.45 + twill * 0.25 + soft * 0.2;
        rough[idx] = 0.58 + (1 - soft) * 0.22;
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 2, 2, 0);
  }

  // 8. 光学レンズガラス＆小川水面波紋テクスチャ (512x512)
  function generateWaterLensGlassTexture(size) {
    const N = size || 512;
    const fbm = buildSeamlessFbmLut(8, 3, 977);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);
    const invN = 1 / N;

    for (let y = 0; y < N; y++) {
      const v = y * invN - 0.5;
      const ly = ((y >> 1) & LUT_MASK) * LUT_SIZE;
      for (let x = 0; x < N; x++) {
        const u = x * invN - 0.5;
        const rad = Math.sqrt(u * u + v * v);
        const wave1 = Math.sin(rad * 38.0) * 0.5 + 0.5;
        const wave2 = fbm[ly + ((x >> 1) & LUT_MASK)];
        const coat = clamp01(0.65 + wave1 * 0.18 + wave2 * 0.17);

        const idx = y * N + x;
        const p = idx << 2;
        color[p] = (165 * coat) | 0;
        color[p + 1] = (215 * coat) | 0;
        color[p + 2] = (248 * coat) | 0;
        color[p + 3] = 255;
        bump[idx] = 0.35 + wave1 * 0.35 + wave2 * 0.3;
        rough[idx] = 0.05 + (1 - coat) * 0.14;
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 1, 1, 0);
  }

  function generateSoftRadialShadowTexture(size, softnessPow) {
    const N = size || 256;
    const c = makeCanvas(N, N);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(N, N);
    const d = img.data;
    const pw = softnessPow || 2.1;
    for (let y = 0; y < N; y++) {
      const dy = (y / (N - 1)) * 2 - 1;
      for (let x = 0; x < N; x++) {
        const dx = (x / (N - 1)) * 2 - 1;
        const r2 = dx * dx + dy * dy;
        const a = r2 >= 1 ? 0 : Math.pow(1 - r2, pw);
        const p = (y * N + x) << 2;
        d[p] = 10;
        d[p + 1] = 8;
        d[p + 2] = 18;
        d[p + 3] = (a * 255) | 0;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function generateSpotlightPoolTexture(size) {
    const N = size || 512;
    const c = makeCanvas(N, N);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(N, N);
    const d = img.data;
    for (let y = 0; y < N; y++) {
      const dy = (y / (N - 1)) * 2 - 1;
      for (let x = 0; x < N; x++) {
        const dx = (x / (N - 1)) * 2 - 1;
        const r2 = dx * dx + dy * dy;
        let val = 0;
        if (r2 < 1.0) {
          const r = Math.sqrt(r2);
          const falloff = clamp01(Math.exp(-r2 * 3.1) * 0.68 + Math.pow(1 - r, 2.2) * 0.48);
          val = (falloff * 255) | 0;
        }
        const p = (y * N + x) << 2;
        d[p] = val;
        d[p + 1] = val;
        d[p + 2] = val;
        d[p + 3] = val;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
    else if ('encoding' in tex) tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  function generateSkyGradientTexture() {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, PALETTE.skyZenith.css);
    grad.addColorStop(0.55, PALETTE.skyMid.css);
    grad.addColorStop(1.0, PALETTE.skyHorizon.css);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 42; i++) {
      const sx = hash2(i, 1, 991) * 512;
      const sy = hash2(i, 2, 991) * 300;
      const sr = 1.5 + hash2(i, 3, 991) * 3.0;
      const rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * 3);
      rg.addColorStop(0, 'rgba(255,245,215,0.42)');
      rg.addColorStop(1, 'rgba(255,245,215,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(sx, sy, sr * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    return wrapCanvasTexture(c, true, 1, 1);
  }

  class RoomEnvironment extends THREE.Scene {
    constructor() {
      super();
      const boxGeo = new THREE.BoxGeometry(1, 1, 1);
      boxGeo.deleteAttribute('uv');

      const roomMat = new THREE.MeshStandardMaterial({
        side: THREE.BackSide,
        color: PALETTE.auditoriumBrick.hex,
        roughness: 0.85,
        metalness: 0.0
      });
      const room = new THREE.Mesh(boxGeo, roomMat);
      room.scale.set(30, 22, 32);
      this.add(room);

      const makeAreaPanel = (hex, intensity, px, py, pz, sx, sy, sz) => {
        const m = new THREE.MeshBasicMaterial({
          color: new THREE.Color(hex).multiplyScalar(intensity)
        });
        const mesh = new THREE.Mesh(boxGeo, m);
        mesh.position.set(px, py, pz);
        mesh.scale.set(sx, sy, sz);
        this.add(mesh);
      };

      makeAreaPanel(PALETTE.spotWarm.hex, 3.8, -7.5, 8.5, 5.0, 4.5, 2.5, 0.2);
      makeAreaPanel(PALETTE.spotCool.hex, 3.4, 7.5, 8.5, 5.0, 4.5, 2.5, 0.2);
      makeAreaPanel(PALETTE.spotColor.hex, 2.8, 0.0, 9.5, -6.5, 5.5, 2.2, 0.2);
      makeAreaPanel(0xfff2dc, 2.2, 0.0, 10.6, 1.5, 9.0, 0.2, 6.0);
      makeAreaPanel(PALETTE.stageWoodLight.hex, 1.1, 0.0, -9.5, 0.0, 16.0, 0.2, 14.0);
    }
  }

  function createProceduralMaterialLibrary() {
    const texSets = {
      stageWood: generateVarnishedWoodTexture(
        1024,
        PALETTE.stageWoodLight,
        PALETTE.stageWoodMid,
        PALETTE.stageWoodDark,
        3,
        2,
        210
      ),
      turntableWood: generateVarnishedWoodTexture(
        1024,
        PALETTE.turntableWoodLight,
        PALETTE.stageWoodMid,
        PALETTE.turntableWoodDark,
        2,
        2,
        277
      ),
      velvetCurtain: generateVelvetFabricTexture(
        512,
        PALETTE.velvetCrimson,
        PALETTE.velvetDeep,
        PALETTE.velvetSheen,
        2,
        1
      ),
      cardboardBark: generateCardboardBarkTexture(512),
      woolFelt: generateWoolFeltFoliageTexture(512),
      brushedMetal: generateBrushedMetalTexture(512),
      brickWall: generateBrickMasonryTexture(512),
      craftCloth: generateCraftClothBisqueTexture(512),
      waterLensGlass: generateWaterLensGlassTexture(512),
      contactShadowTex: generateSoftRadialShadowTexture(256, 2.2),
      multiShadowTex: generateSoftRadialShadowTexture(256, 1.7),
      spotlightPoolTex: generateSpotlightPoolTexture(512),
      skyGradTex: generateSkyGradientTexture()
    };

    const registry = [];

    function makeStdMat(name, texKey, opts) {
      const set = texSets[texKey];
      const params = Object.assign(
        {
          name: name,
          map: set.map,
          bumpMap: set.bumpMap,
          bumpScale: 0.025,
          roughnessMap: set.roughnessMap,
          roughness: 0.7,
          metalness: 0.04
        },
        opts || {}
      );
      if (set.normalMap && opts && opts.useNormalMap) {
        delete params.useNormalMap;
        params.normalMap = set.normalMap;
        params.normalScale = opts.normalScale || new THREE.Vector2(0.85, 0.85);
      }
      const mat = new THREE.MeshStandardMaterial(params);
      registry.push({
        name: name,
        texKey: texKey,
        hasMap: !!mat.map,
        hasBump: !!mat.bumpMap,
        hasRoughness: !!mat.roughnessMap,
        hasNormal: !!mat.normalMap
      });
      return mat;
    }

    function applyVelvetDepthShader(material, sheenColorHex) {
      const sheenCol = new THREE.Color(sheenColorHex);
      material.onBeforeCompile = function (shader) {
        shader.uniforms.uVelvetSheen = { value: sheenCol };
        shader.fragmentShader =
          'uniform vec3 uVelvetSheen;\n' +
          shader.fragmentShader.replace(
            '#include <dithering_fragment>',
            [
              'vec3 vViewDirVelvet = normalize( vViewPosition );',
              'float ndvVelvet = clamp( abs( dot( normal, vViewDirVelvet ) ), 0.0, 1.0 );',
              'float grazingVelvet = pow( 1.0 - ndvVelvet, 2.6 );',
              'float coreDepthVelvet = mix( 0.68, 1.06, smoothstep( 0.08, 0.78, ndvVelvet ) );',
              'gl_FragColor.rgb = gl_FragColor.rgb * coreDepthVelvet + uVelvetSheen * grazingVelvet * 0.24;',
              '#include <dithering_fragment>'
            ].join('\n')
          );
      };
      material.customProgramCacheKey = function () {
        return 'velvet-depth-v2-' + sheenColorHex.toString(16);
      };
      return material;
    }

    const mats = {
      stageFloor: makeStdMat('mat_stage_floor_varnished_wood', 'stageWood', {
        color: 0xffffff,
        roughness: 0.20,
        metalness: 0.07,
        bumpScale: 0.014,
        envMapIntensity: 1.35
      }),
      turntableDeck: makeStdMat('mat_turntable_deck_wood', 'turntableWood', {
        color: 0xffffff,
        roughness: 0.18,
        metalness: 0.08,
        bumpScale: 0.015,
        envMapIntensity: 1.45
      }),
      darkApronTrim: makeStdMat('mat_stage_apron_dark_wood', 'stageWood', {
        color: PALETTE.stageWoodDark.hex,
        roughness: 0.34,
        metalness: 0.06,
        bumpScale: 0.02
      }),
      velvetCurtain: applyVelvetDepthShader(
        makeStdMat('mat_velvet_stage_curtain', 'velvetCurtain', {
          color: 0xffffff,
          roughness: 0.82,
          metalness: 0.04,
          bumpScale: 0.038,
          useNormalMap: true,
          normalScale: new THREE.Vector2(1.05, 0.85),
          side: THREE.DoubleSide
        }),
        PALETTE.velvetSheen.hex
      ),
      princeCape: applyVelvetDepthShader(
        makeStdMat('mat_prince_velvet_cape', 'velvetCurtain', {
          color: 0xffd8df,
          roughness: 0.78,
          metalness: 0.05,
          bumpScale: 0.028,
          useNormalMap: true,
          normalScale: new THREE.Vector2(0.75, 0.75),
          side: THREE.DoubleSide
        }),
        PALETTE.spotColor.hex
      ),
      treeTrunkCardboard: makeStdMat('mat_tree_trunk_cardboard', 'cardboardBark', {
        color: 0xffffff,
        roughness: 0.88,
        metalness: 0.02,
        bumpScale: 0.042
      }),
      ourTreeTrunkCardboard: makeStdMat('mat_our_child_trunk_cardboard', 'cardboardBark', {
        color: 0xfff0dc,
        roughness: 0.84,
        metalness: 0.03,
        bumpScale: 0.042
      }),
      backdropDividerWood: makeStdMat('mat_turntable_divider_panel', 'cardboardBark', {
        color: 0xd8c6ae,
        roughness: 0.82,
        metalness: 0.03,
        bumpScale: 0.03
      }),
      feltFoliageMain: makeStdMat('mat_tree_felt_foliage', 'woolFelt', {
        color: PALETTE.feltLeafMid.hex,
        roughness: 0.91,
        metalness: 0.01,
        bumpScale: 0.035
      }),
      feltFoliageOurChild: makeStdMat('mat_our_child_felt_foliage', 'woolFelt', {
        color: PALETTE.feltOurLeaf.hex,
        roughness: 0.88,
        metalness: 0.02,
        bumpScale: 0.035
      }),
      feltPropBushes: makeStdMat('mat_instanced_prop_bushes_felt', 'woolFelt', {
        color: PALETTE.feltLeafBright.hex,
        roughness: 0.92,
        metalness: 0.01,
        bumpScale: 0.032
      }),
      ourFlowerPetalMat: makeStdMat('mat_our_child_flower_petal_felt', 'woolFelt', {
        color: PALETTE.ourFlowerPetal.hex,
        emissive: PALETTE.ourFlowerPetal.hex,
        emissiveIntensity: 0.16,
        roughness: 0.76,
        metalness: 0.03,
        bumpScale: 0.025
      }),
      ourFlowerCenterMat: makeStdMat('mat_our_child_flower_center_felt', 'woolFelt', {
        color: PALETTE.ourFlowerCenter.hex,
        emissive: PALETTE.ourFlowerCenter.hex,
        emissiveIntensity: 0.22,
        roughness: 0.70,
        metalness: 0.05,
        bumpScale: 0.025
      }),
      brushedBrass: makeStdMat('mat_brushed_brass_hardware', 'brushedMetal', {
        color: PALETTE.brassBright.hex,
        roughness: 0.25,
        metalness: 0.88,
        bumpScale: 0.016,
        envMapIntensity: 1.5
      }),
      princeCrownFoil: makeStdMat('mat_prince_gold_foil_crown', 'brushedMetal', {
        color: PALETTE.princeCrownGold.hex,
        emissive: PALETTE.princeCrownGold.hex,
        emissiveIntensity: 0.08,
        roughness: 0.20,
        metalness: 0.90,
        bumpScale: 0.014,
        envMapIntensity: 1.65
      }),
      darkSteelRigging: makeStdMat('mat_dark_steel_rigging_tripod', 'brushedMetal', {
        color: PALETTE.steelDark.hex,
        roughness: 0.36,
        metalness: 0.82,
        bumpScale: 0.018,
        envMapIntensity: 1.25
      }),
      musicNoteGold: makeStdMat('mat_singing_music_notes_brass', 'brushedMetal', {
        color: PALETTE.ourFlowerCenter.hex,
        emissive: PALETTE.spotWarm.hex,
        emissiveIntensity: 0.35,
        roughness: 0.22,
        metalness: 0.75,
        bumpScale: 0.01
      }),
      prosceniumBrickWall: makeStdMat('mat_auditorium_brick_wall', 'brickWall', {
        color: 0xffffff,
        roughness: 0.85,
        metalness: 0.03,
        bumpScale: 0.045
      }),
      childSkinBisque: makeStdMat('mat_child_skin_craft_bisque', 'craftCloth', {
        color: PALETTE.skinBisque.hex,
        roughness: 0.66,
        metalness: 0.02,
        bumpScale: 0.008
      }),
      childCheekRose: makeStdMat('mat_child_rosy_cheek', 'craftCloth', {
        color: PALETTE.cheekRose.hex,
        roughness: 0.62,
        metalness: 0.02,
        bumpScale: 0.006
      }),
      eyeDarkGloss: makeStdMat('mat_character_eye_enamel', 'waterLensGlass', {
        color: 0x221b24,
        roughness: 0.12,
        metalness: 0.10,
        bumpScale: 0.003,
        envMapIntensity: 1.6
      }),
      princeTunic1: makeStdMat('mat_prince_1_sapphire_tunic', 'craftCloth', {
        color: PALETTE.prince1Tunic.hex,
        roughness: 0.64,
        metalness: 0.06,
        bumpScale: 0.02
      }),
      princeTunic2: makeStdMat('mat_prince_2_emerald_tunic', 'craftCloth', {
        color: PALETTE.prince2Tunic.hex,
        roughness: 0.64,
        metalness: 0.06,
        bumpScale: 0.02
      }),
      princeTunic3: makeStdMat('mat_prince_3_magenta_tunic', 'craftCloth', {
        color: PALETTE.prince3Tunic.hex,
        roughness: 0.64,
        metalness: 0.06,
        bumpScale: 0.02
      }),
      audienceSeatUpholstery: makeStdMat('mat_audience_seat_upholstery', 'craftCloth', {
        color: PALETTE.seatFabric.hex,
        roughness: 0.80,
        metalness: 0.03,
        bumpScale: 0.022
      }),
      audienceParentSilhouette: makeStdMat('mat_audience_parent_cloth', 'craftCloth', {
        color: 0x3b3548,
        roughness: 0.82,
        metalness: 0.03,
        bumpScale: 0.018
      }),
      kurokoTeacherCloth: makeStdMat('mat_kuroko_teacher_garment', 'craftCloth', {
        color: PALETTE.kurokoCloth.hex,
        roughness: 0.84,
        metalness: 0.02,
        bumpScale: 0.02
      }),
      cameraOpticalLens: makeStdMat('mat_camera_optical_lens_glass', 'waterLensGlass', {
        color: 0x8fd6ff,
        roughness: 0.06,
        metalness: 0.18,
        bumpScale: 0.008,
        envMapIntensity: 2.3
      }),
      stageBrookWaterProp: makeStdMat('mat_stage_brook_water_prop', 'waterLensGlass', {
        color: 0x62b8e8,
        roughness: 0.09,
        metalness: 0.14,
        bumpScale: 0.024,
        envMapIntensity: 1.95
      })
    };

    return {
      PALETTE: PALETTE,
      texSets: texSets,
      mats: mats,
      registry: registry
    };
  }

  global.StagePaletteAndTextures = {
    oklch: oklch,
    PALETTE: PALETTE,
    RoomEnvironment: RoomEnvironment,
    createProceduralMaterialLibrary: createProceduralMaterialLibrary
  };
})(window);
