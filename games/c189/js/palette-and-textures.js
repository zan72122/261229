/* ============================================================================
 * palette-and-textures.js
 * OKLCH二分探索ガマットマッピング・PMREM用RoomEnvironment・
 * Sobel接空間法線マップ(normalMap)＋物理目標値直出力roughnessMap＋アルベドmapの
 * Canvas2DプロシージャルPBRテクスチャライブラリ（1024x1024 / 512x512）
 * - 14列非周期板目アーチ/柾目切り替え＋春目夏目非対称木目＋擦れ傷roughness連動の舞台床
 * - 色相88°〜172°・明度0.22〜0.72の9段階フェルト葉パレット＆色温度ゆらぎ起毛マップ
 * - 3トーン肌色・王子多層衣装（内ベスト・カボチャパンツ・半艶シルクサッシュ）・2層小川水面
 * ============================================================================ */
(function (global) {
  'use strict';

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function linearToSrgb(c) {
    c = clamp01(c);
    return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  }

  function oklchToLinearRgb(L, C, cosH, sinH) {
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

  function isLinearRgbInGamut(rgb, L) {
    const minLin = L > 0.12 ? 0.0085 : 0.0;
    const maxLin = 0.985;
    return (
      rgb[0] >= minLin && rgb[0] <= maxLin &&
      rgb[1] >= minLin && rgb[1] <= maxLin &&
      rgb[2] >= minLin && rgb[2] <= maxLin
    );
  }

  // OKLCH (L: 0..0.84拡散上限推奨, C: 0..0.4, hDeg: 0..360)
  function oklch(L, C, hDeg) {
    const Lc = clamp(L, 0.0, 0.96);
    const Cc = Math.max(0.0, C);
    const hRad = (hDeg * Math.PI) / 180;
    const cosH = Math.cos(hRad);
    const sinH = Math.sin(hRad);

    let rgb = oklchToLinearRgb(Lc, Cc, cosH, sinH);
    if (!isLinearRgbInGamut(rgb, Lc)) {
      let lo = 0.0;
      let hi = Cc;
      for (let iter = 0; iter < 12; iter++) {
        const mid = (lo + hi) * 0.5;
        const candidate = oklchToLinearRgb(Lc, mid, cosH, sinH);
        if (isLinearRgbInGamut(candidate, Lc)) {
          lo = mid;
        } else {
          hi = mid;
        }
      }
      rgb = oklchToLinearRgb(Lc, lo, cosH, sinH);
    }

    const R = Math.round(linearToSrgb(rgb[0]) * 255);
    const G = Math.round(linearToSrgb(rgb[1]) * 255);
    const B = Math.round(linearToSrgb(rgb[2]) * 255);
    const hex = (R << 16) | (G << 8) | B;
    return {
      r: R,
      g: G,
      b: B,
      hex: hex,
      css: 'rgb(' + R + ',' + G + ',' + B + ')'
    };
  }

  // 全拡散アルベド明度 L <= 0.84 を厳守し、スポット照射時の白飛びと色飽和潰れを防止
  const PALETTE = {
    auditoriumFog: oklch(0.13, 0.030, 278),
    skyZenith: oklch(0.14, 0.045, 272),
    skyMid: oklch(0.26, 0.068, 258),
    skyHorizon: oklch(0.46, 0.105, 58),

    stageWoodLight: oklch(0.63, 0.105, 70),
    stageWoodMid: oklch(0.51, 0.098, 63),
    stageWoodDark: oklch(0.34, 0.072, 54),

    turntableWoodLight: oklch(0.65, 0.108, 73),
    turntableWoodMid: oklch(0.53, 0.096, 65),
    turntableWoodDark: oklch(0.37, 0.078, 56),

    darkApronOakLight: oklch(0.33, 0.044, 60),
    darkApronOakBase: oklch(0.27, 0.038, 58),
    darkApronOakDeep: oklch(0.19, 0.028, 52),

    rawLauanLight: oklch(0.71, 0.078, 76),
    rawLauanMid: oklch(0.61, 0.074, 69),
    rawLauanDark: oklch(0.46, 0.062, 60),

    velvetCrimson: oklch(0.44, 0.165, 22),
    velvetDeep: oklch(0.20, 0.088, 18),
    velvetSheen: oklch(0.62, 0.155, 27),
    curtainGoldTrim: oklch(0.76, 0.145, 84),

    cardboardLight: oklch(0.64, 0.096, 67),
    cardboardMid: oklch(0.53, 0.088, 59),
    cardboardDark: oklch(0.36, 0.068, 49),
    cardboardHoneyTint: oklch(0.83, 0.045, 76),
    cardboardOchreTint: oklch(0.78, 0.055, 82),
    cardboardRussetTint: oklch(0.73, 0.058, 46),
    cardboardShadowInner: oklch(0.28, 0.048, 50),

    // 樹冠フェルト・画用紙葉の拡張パレット（色相 88°〜172°、明度差 0.22〜0.72）
    feltLeafSunYellow: oklch(0.72, 0.164, 102),
    feltLeafChartreuse: oklch(0.67, 0.158, 116),
    feltLeafAmberOlive: oklch(0.60, 0.132, 88),
    feltLeafOurChild: oklch(0.66, 0.158, 128),
    feltOurLeaf: oklch(0.66, 0.158, 128),
    feltLeafBright: oklch(0.61, 0.148, 136),
    feltLeafMid: oklch(0.48, 0.136, 146),
    feltLeafOlive: oklch(0.55, 0.122, 122),
    feltLeafMoss: oklch(0.40, 0.112, 156),
    feltLeafShadow: oklch(0.33, 0.094, 158),
    feltLeafDeepShade: oklch(0.27, 0.086, 165),
    feltLeafPineCore: oklch(0.22, 0.068, 172),

    ourFlowerPetal: oklch(0.72, 0.175, 10),
    ourFlowerCenter: oklch(0.82, 0.155, 84),

    // 王子衣装の多色分けパレット
    prince1Tunic: oklch(0.47, 0.148, 258),
    prince2Tunic: oklch(0.48, 0.135, 166),
    prince3Tunic: oklch(0.46, 0.155, 326),
    princeVestCreamGold: oklch(0.79, 0.062, 82),
    princeBreeches1: oklch(0.34, 0.105, 255),
    princeBreeches2: oklch(0.35, 0.095, 162),
    princeBreeches3: oklch(0.33, 0.112, 324),
    princeSashCrimson: oklch(0.52, 0.176, 22),
    princeSashGold: oklch(0.77, 0.148, 82),
    princeSashRoyal: oklch(0.50, 0.158, 258),
    princeCape: oklch(0.42, 0.158, 23),
    princeCrownGold: oklch(0.79, 0.152, 83),
    princeTightsCream: oklch(0.82, 0.028, 82),
    princeGloveWhite: oklch(0.84, 0.014, 85),
    princeBootLeather: oklch(0.29, 0.046, 48),

    // 子どもの肌色3トーン展開
    skinBisqueFair: oklch(0.82, 0.056, 48),
    skinBisque: oklch(0.79, 0.066, 58),
    skinBisqueTan: oklch(0.75, 0.078, 53),
    cheekRose: oklch(0.68, 0.148, 19),
    lipRose: oklch(0.57, 0.142, 18),
    mouthCavity: oklch(0.21, 0.055, 16),
    toothIvory: oklch(0.84, 0.018, 86),
    tongueCoral: oklch(0.54, 0.145, 22),
    eyeSclera: oklch(0.84, 0.016, 84),

    hairSoftBlack: oklch(0.23, 0.018, 265),
    hairDarkUmber: oklch(0.28, 0.042, 52),
    hairChestnut: oklch(0.37, 0.074, 50),
    hairGoldenBrown: oklch(0.52, 0.098, 68),

    gemSapphire: oklch(0.52, 0.165, 256),
    gemEmerald: oklch(0.56, 0.152, 160),
    gemRuby: oklch(0.50, 0.178, 20),

    brassBright: oklch(0.75, 0.132, 82),
    brassDark: oklch(0.44, 0.082, 74),
    steelMid: oklch(0.52, 0.020, 255),
    steelDark: oklch(0.26, 0.018, 255),

    auditoriumBrick: oklch(0.28, 0.052, 34),
    auditoriumMortar: oklch(0.19, 0.022, 40),
    seatFabric: oklch(0.30, 0.092, 295),
    kurokoCloth: oklch(0.20, 0.016, 270),
    maskingBlack: oklch(0.12, 0.010, 270),
    sandbagBurlap: oklch(0.56, 0.068, 74),

    parentOutfit1: oklch(0.23, 0.036, 262),
    parentOutfit2: oklch(0.24, 0.014, 250),
    parentOutfit3: oklch(0.22, 0.046, 312),
    parentOutfit4: oklch(0.24, 0.038, 52),
    parentOutfit5: oklch(0.25, 0.028, 215),

    groundRowPine: oklch(0.22, 0.046, 186),
    groundRowMountain: oklch(0.18, 0.048, 264),
    wingFlatBark: oklch(0.31, 0.056, 54),
    wingFlatFoliage: oklch(0.28, 0.082, 154),

    // 小川用の深層・水面・土手・太鼓橋パレット
    brookBedDeep: oklch(0.27, 0.098, 234),
    brookBedShallow: oklch(0.46, 0.118, 214),
    brookBankEarth: oklch(0.35, 0.062, 58),
    bridgeVermilion: oklch(0.49, 0.165, 27),
    cattailBrown: oklch(0.34, 0.072, 52),

    spotWarm: oklch(0.83, 0.145, 74),
    spotCool: oklch(0.78, 0.132, 242),
    spotColor: oklch(0.72, 0.185, 336)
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

  // 256x256 シームレスFBM LUT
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

  // 3x3 Sobelオペレータによる高精度接空間法線マップ生成
  function buildNormalCanvasFromHeight(heightBuf, size, strength) {
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(size, size);
    const d = img.data;
    const mask = size - 1;
    const s = strength || 2.2;

    for (let y = 0; y < size; y++) {
      const ym = (y - 1) & mask;
      const yp = (y + 1) & mask;
      const rowOff = y * size;
      const umOff = ym * size;
      const dpOff = yp * size;
      for (let x = 0; x < size; x++) {
        const xm = (x - 1) & mask;
        const xp = (x + 1) & mask;

        const tl = heightBuf[umOff + xm];
        const tc = heightBuf[umOff + x];
        const tr = heightBuf[umOff + xp];
        const ml = heightBuf[rowOff + xm];
        const mr = heightBuf[rowOff + xp];
        const bl = heightBuf[dpOff + xm];
        const bc = heightBuf[dpOff + x];
        const br = heightBuf[dpOff + xp];

        const dU = ((tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl)) * 0.125;
        const dV = ((tl + 2.0 * tc + tr) - (bl + 2.0 * bc + br)) * 0.125;

        const nx = -dU * s;
        const ny = -dV * s;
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

  // 全テクスチャ組に map + normalMap (Sobel) + roughnessMap (+ 互換用 bumpMap) を統一生成
  function buildTextureTripletFromBuffers(size, colorData, heightBuf, roughBuf, repX, repY, sobelStrength) {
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
      let b0 = heightBuf[i];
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

    const cNorm = buildNormalCanvasFromHeight(heightBuf, size, sobelStrength || 2.6);

    return {
      map: wrapCanvasTexture(cMap, true, repX, repY),
      normalMap: wrapCanvasTexture(cNorm, false, repX, repY),
      roughnessMap: wrapCanvasTexture(cRough, false, repX, repY),
      bumpMap: wrapCanvasTexture(cBump, false, repX, repY)
    };
  }

  // 線分への最短距離2乗（舞台床のキャスター跡・擦れ傷SDF描画用）
  function distToSegmentSq(px, py, ax, ay, bx, by) {
    const vx = bx - ax;
    const vy = by - ay;
    const wx = px - ax;
    const wy = py - ay;
    const len2 = vx * vx + vy * vy;
    let t = len2 > 1e-8 ? (wx * vx + wy * vy) / len2 : 0.0;
    if (t < 0.0) t = 0.0;
    else if (t > 1.0) t = 1.0;
    const dx = px - (ax + t * vx);
    const dy = py - (ay + t * vy);
    return dx * dx + dy * dy;
  }

  // 1. 舞台床ニス塗り木目フローリング (1024x1024, 1タイル6.4m = 14列×板幅約0.457m)
  // 単一サイン波を完全廃止し、板ごとに板目(カテドラルアーチ)55%／柾目45%、春目・夏目の非対称年輪(pow 3.2)、
  // 板別OKLCH色相・明度・彩度シフト、2箇所千鳥バットジョイント＆釘頭4点、18本のキャスター擦れ傷(roughness連動)を描画
  function generateStageWoodTexture(size) {
    const N = size || 1024;
    const fbmLow = buildSeamlessFbmLut(3, 3, 211);
    const fbmGrain = buildSeamlessFbmLut(8, 3, 223);
    const fbmScuff = buildSeamlessFbmLut(16, 3, 251);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);
    const planks = 14;
    const invN = 1 / N;

    // 14列それぞれの独立パラメータと隣接列から0.22以上離れた2箇所の千鳥継ぎ目
    const jointPairs = [
      [0.11, 0.59],
      [0.36, 0.84],
      [0.14, 0.63],
      [0.41, 0.89],
      [0.18, 0.67],
      [0.44, 0.92],
      [0.09, 0.56],
      [0.33, 0.81],
      [0.12, 0.60],
      [0.38, 0.86],
      [0.15, 0.64],
      [0.42, 0.90],
      [0.17, 0.68],
      [0.40, 0.87]
    ];

    const plankConfigs = [];
    for (let p = 0; p < planks; p++) {
      const s0 = hash2(p, 11, 109);
      const sA = hash2(p, 23, 127);
      const sB = hash2(p, 37, 149);
      const sC = hash2(p, 53, 173);
      const sL = hash2(p, 67, 191);
      const sH = hash2(p, 79, 211);
      const sCh = hash2(p, 97, 229);

      // 約55% (8/14枚) を板目(カテドラルアーチ)、約45% (6/14枚) を柾目・追い柾に分岐
      const isCathedral = (p % 5 === 0 || p % 5 === 1 || p % 5 === 3);

      // 板1枚ごとのOKLCHシフト: L_offset ∈ [-0.075, +0.075], h_offset ∈ [-9°, +10°], C_offset ∈ [-0.018, +0.018]
      const lOff = (sL - 0.5) * 0.15;
      const hOff = -9.0 + sH * 19.0;
      const cOff = (sCh - 0.5) * 0.036;

      const cEarly = oklch(clamp(0.62 + lOff, 0.46, 0.72), clamp(0.102 + cOff, 0.068, 0.132), 70 + hOff);
      const cMid = oklch(clamp(0.50 + lOff * 0.92, 0.36, 0.61), clamp(0.095 + cOff, 0.062, 0.124), 63 + hOff);
      const cLate = oklch(clamp(0.33 + lOff * 0.78, 0.21, 0.45), clamp(0.072 + cOff * 0.8, 0.045, 0.098), 54 + hOff);

      plankConfigs.push({
        isCathedral: isCathedral,
        seedA: sA,
        seedB: sB,
        seedC: sC,
        phaseOff: s0 * Math.PI * 2.0,
        // 板内セグメントごとのカテドラル頂点
        apexU0: 0.22 + sA * 0.24,
        apexU1: 0.68 + sB * 0.22,
        centerV0: 0.20 + sB * 0.60,
        centerV1: 0.20 + sC * 0.60,
        archFreq: 16.0 + sC * 12.0,
        // 柾目パラメータ（隣の板と傾き符号・空間周波数が絶対に揃わない）
        slopeDir: (p % 2 === 0 ? 1 : -1) * (0.35 + sB * 0.95),
        freq: 7.5 + sC * 11.0,
        j1: jointPairs[p][0],
        j2: jointPairs[p][1],
        hasKnot: (p % 3 === 1),
        knotU: (jointPairs[p][0] + 0.23) % 1.0,
        knotV: 0.26 + sA * 0.48,
        cEarly: cEarly,
        cMid: cMid,
        cLate: cLate
      });
    }

    // 舞台の使用傷・キャスター車輪の擦れ筋（18本の弧状・斜め線分SDF）
    const scratches = [];
    for (let s = 0; s < 18; s++) {
      const su = hash2(s, 1, 701);
      const sv = hash2(s, 2, 709);
      const ang = (hash2(s, 3, 719) - 0.5) * 1.45 + (s % 2 === 0 ? 0.18 : -0.22);
      const len = 0.10 + hash2(s, 4, 727) * 0.22;
      const halfW = 0.0016 + hash2(s, 5, 733) * 0.0024;
      scratches.push({
        ax: su - Math.cos(ang) * len * 0.5,
        ay: sv - Math.sin(ang) * len * 0.5,
        bx: su + Math.cos(ang) * len * 0.5,
        by: sv + Math.sin(ang) * len * 0.5,
        bend: (hash2(s, 6, 739) - 0.5) * 0.024,
        invW2: 1.0 / (halfW * halfW),
        strength: 0.55 + hash2(s, 7, 743) * 0.45
      });
    }

    for (let y = 0; y < N; y++) {
      const v = y * invN;
      const plankIdx = Math.min(planks - 1, (v * planks) | 0);
      const cfg = plankConfigs[plankIdx];
      const plankFrac = v * planks - plankIdx;
      const seamV = plankFrac < 1.0 - plankFrac ? plankFrac : 1.0 - plankFrac;

      const lyLow = ((y >> 2) + plankIdx * 29) & LUT_MASK;
      const lyGr = ((y >> 2) + plankIdx * 43) & LUT_MASK;
      const lySc = ((y >> 1) & LUT_MASK) * LUT_SIZE;
      const gy = (y & LUT_MASK) * LUT_SIZE;

      for (let x = 0; x < N; x++) {
        const u = x * invN;

        // 2箇所のバットジョイント（長さ方向継ぎ目）との距離とセグメント判定
        let dJ1 = Math.abs(u - cfg.j1);
        if (dJ1 > 0.5) dJ1 = 1.0 - dJ1;
        let dJ2 = Math.abs(u - cfg.j2);
        if (dJ2 > 0.5) dJ2 = 1.0 - dJ2;
        const endSeam = dJ1 < dJ2 ? dJ1 : dJ2;
        const inSeg1 = u >= cfg.j1 && u < cfg.j2;

        // セグメントで木目が不連続に切り替わるようUVオフセットを変える
        const segOff = inSeg1 ? 61 : 0;
        const lx = (x >> 2) & LUT_MASK;
        const nMacro = fbmLow[lyLow * LUT_SIZE + ((lx + segOff) & LUT_MASK)];
        const nGrain = fbmGrain[lyGr * LUT_SIZE + ((lx + plankIdx * 37 + segOff) & LUT_MASK)];
        const nScuff = fbmScuff[lySc + ((x >> 1) & LUT_MASK)];

        // 木目節（ノット）の渦歪み
        let knotSwirl = 0.0;
        let knotDark = 0.0;
        if (cfg.hasKnot) {
          let kdu = Math.abs(u - cfg.knotU);
          if (kdu > 0.5) kdu = 1.0 - kdu;
          const kdv = (plankFrac - cfg.knotV) * 0.24;
          const kd2 = kdu * kdu + kdv * kdv;
          if (kd2 < 0.010) {
            const kd = Math.sqrt(kd2);
            knotSwirl = Math.exp(-kd2 * 480) * 1.35;
            knotDark = Math.exp(-kd2 * 1600) * (0.58 + 0.34 * Math.cos(kd * 170));
          }
        }

        // 板目（カテドラルアーチ） vs 柾目・追い柾の年輪位相計算
        let phase;
        if (cfg.isCathedral) {
          const apexU = inSeg1 ? cfg.apexU1 : cfg.apexU0;
          const centerV = inSeg1 ? cfg.centerV1 : cfg.centerV0;
          // 周期境界を考慮したu距離
          let duApex = Math.abs(u - apexU);
          if (duApex > 0.5) duApex = 1.0 - duApex;
          const arch =
            Math.pow((plankFrac - centerV) * 2.1, 2.0) +
            Math.pow(duApex + 0.04, 0.86) * (1.2 + cfg.seedA * 1.4);
          phase = arch * cfg.archFreq + nGrain * 2.2 + knotSwirl + cfg.phaseOff + (inSeg1 ? 2.4 : 0.0);
        } else {
          const segSlope = inSeg1 ? -cfg.slopeDir * 0.82 : cfg.slopeDir;
          const uShift = u * segSlope + Math.sin(u * 6.28318 + cfg.phaseOff) * 0.035;
          phase = (plankFrac + uShift * 0.22 + nGrain * 0.14) * cfg.freq * 6.28318 + knotSwirl * 3.0 + cfg.phaseOff;
        }

        // 春目（早材：広い明色）と夏目（晩材：細い濃色線）の非対称プロファイル
        const rawRing = 0.5 + 0.5 * Math.sin(phase);
        const lateWood = Math.pow(rawRing, 3.2);
        const fineFiber = (GRAIN_LUT[gy + ((x >> 1) & LUT_MASK)] - 0.5) * 0.075;

        // 継ぎ目両脇の小さな暗色ビス／釘頭4点判定
        let nailMask = 0.0;
        const nearJointSigned = dJ1 < dJ2
          ? (u - cfg.j1 > 0.5 ? u - cfg.j1 - 1.0 : u - cfg.j1 < -0.5 ? u - cfg.j1 + 1.0 : u - cfg.j1)
          : (u - cfg.j2 > 0.5 ? u - cfg.j2 - 1.0 : u - cfg.j2 < -0.5 ? u - cfg.j2 + 1.0 : u - cfg.j2);
        const adxNail = Math.abs(Math.abs(nearJointSigned) - 0.015);
        const adyNail = Math.min(Math.abs(plankFrac - 0.23), Math.abs(plankFrac - 0.77));
        if (adxNail < 0.005 && adyNail < 0.045) {
          const nd2 = (adxNail / 0.0038) * (adxNail / 0.0038) + (adyNail / 0.036) * (adyNail / 0.036);
          if (nd2 < 1.0) {
            nailMask = 1.0 - nd2;
          }
        }

        // 18本の弧状スクラッチ傷・キャスター跡マスク
        let scratchMask = 0.0;
        for (let s = 0; s < 18; s++) {
          const sc = scratches[s];
          // わずかな弧の湾曲オフセット
          const arcV = v + sc.bend * Math.sin(u * 12.566);
          const d2 = distToSegmentSq(u, arcV, sc.ax, sc.ay, sc.bx, sc.by) * sc.invW2;
          if (d2 < 1.0) {
            const w = (1.0 - d2) * sc.strength * (0.55 + 0.65 * nScuff);
            if (w > scratchMask) scratchMask = w;
          }
        }
        scratchMask = clamp01(scratchMask);

        const cE = cfg.cEarly;
        const cM = cfg.cMid;
        const cD = cfg.cLate;

        let r, g, b, hVal, rVal;
        if (seamV < 0.018 || endSeam < 0.0055) {
          // 明確な板目地・バットジョイント暗溝
          r = cD.r * 0.44;
          g = cD.g * 0.44;
          b = cD.b * 0.44;
          hVal = 0.10;
          rVal = 0.86;
        } else {
          // 早材(0) → 中間 → 晩材(1) の補間
          const darkWeight = clamp01(lateWood * 0.78 + (1.0 - nMacro) * 0.18 + knotDark * 0.62 - fineFiber);
          if (darkWeight < 0.45) {
            const k = darkWeight / 0.45;
            r = cE.r + (cM.r - cE.r) * k;
            g = cE.g + (cM.g - cE.g) * k;
            b = cE.b + (cM.b - cE.b) * k;
          } else {
            const k = (darkWeight - 0.45) / 0.55;
            r = cM.r + (cD.r - cM.r) * k;
            g = cM.g + (cD.g - cM.g) * k;
            b = cM.b + (cD.b - cM.b) * k;
          }

          hVal = 0.58 - lateWood * 0.20 + fineFiber * 0.35 - knotDark * 0.18;
          // 通常ニス面 roughness 0.30〜0.44
          rVal = clamp(0.30 + lateWood * 0.08 + (1.0 - nMacro) * 0.05 + knotDark * 0.06, 0.30, 0.44);

          // 板端 0.012 幅の面取り傾斜ハイライト＆段差エッジ
          const chamV = (seamV - 0.018) / 0.014;
          const chamU = (endSeam - 0.0055) / 0.008;
          const bevelT = Math.min(clamp01(chamV), clamp01(chamU));
          if (bevelT < 1.0) {
            const edgeHi = plankFrac < 0.5 ? 1.07 : 0.91;
            const mixH = 1.0 + (edgeHi - 1.0) * (1.0 - bevelT);
            r *= mixH;
            g *= mixH;
            b *= mixH;
            hVal -= (1.0 - bevelT) * 0.26;
            rVal = clamp(rVal + (1.0 - bevelT) * 0.12, 0.30, 0.65);
          }

          // 釘頭4点の暗色金属凹み
          if (nailMask > 0.01) {
            const nk = nailMask * 0.72;
            r = r * (1.0 - nk) + 38 * nk;
            g = g * (1.0 - nk) + 32 * nk;
            b = b * (1.0 - nk) + 28 * nk;
            hVal -= nailMask * 0.24;
            rVal = clamp(rVal + nailMask * 0.22, 0.30, 0.76);
          }

          // 舞台の使用傷・キャスター擦れ跡（白っぽく乾いた木肌色 +12〜22、bump -0.12凹み、roughness 0.62〜0.76へ跳ね上がり）
          if (scratchMask > 0.02) {
            const lift = (12.0 + 10.0 * scratchMask) * scratchMask;
            r += lift * 1.05;
            g += lift * 0.98;
            b += lift * 0.88;
            hVal -= 0.12 * scratchMask;
            const scuffRough = 0.62 + 0.14 * nScuff;
            rVal = rVal + (scuffRough - rVal) * clamp01(scratchMask * 1.25);
          }
        }

        const idx = y * N + x;
        const p = idx << 2;
        color[p] = clamp(r, 0, 236);
        color[p + 1] = clamp(g, 0, 236);
        color[p + 2] = clamp(b, 0, 236);
        color[p + 3] = 255;
        bump[idx] = clamp01(hVal);
        rough[idx] = clamp(rVal, 0.28, 0.88);
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 1, 1, 2.7);
  }

  // 2. 回転舞台デッキ：非対称年輪(pow 3.0)＋ストリップ別色相シフト＋回転方向の同心円弧スクラッチ傷 (1024x1024)
  function generateTurntableParquetTexture(size) {
    const N = size || 1024;
    const fbm = buildSeamlessFbmLut(6, 3, 277);
    const fbmLow = buildSeamlessFbmLut(3, 2, 283);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);
    const invN = 1 / N;
    const strips = 18;
    const stripJoints = [0.18, 0.71, 0.41, 0.88, 0.27, 0.63, 0.12, 0.81, 0.49, 0.23, 0.76, 0.35, 0.91, 0.15, 0.58, 0.84, 0.31, 0.67];

    const stripPalettes = [];
    for (let s = 0; s < strips; s++) {
      const sL = (hash2(s, 13, 331) - 0.5) * 0.12;
      const sH = -8.0 + hash2(s, 29, 347) * 17.0;
      const sFreq = 7.0 + hash2(s, 41, 359) * 10.0;
      const isArch = (s % 3 !== 1);
      stripPalettes.push({
        cL: oklch(clamp(0.64 + sL, 0.50, 0.73), 0.105, 73 + sH),
        cM: oklch(clamp(0.52 + sL * 0.9, 0.39, 0.62), 0.095, 65 + sH),
        cD: oklch(clamp(0.36 + sL * 0.8, 0.24, 0.46), 0.078, 56 + sH),
        freq: sFreq,
        slope: (s % 2 === 0 ? 1 : -1) * (0.4 + hash2(s, 53, 367) * 0.9),
        isArch: isArch,
        centerV: 0.25 + hash2(s, 61, 379) * 0.50
      });
    }

    const rimL = PALETTE.turntableWoodLight;
    const rimM = PALETTE.turntableWoodMid;
    const rimD = PALETTE.turntableWoodDark;

    for (let y = 0; y < N; y++) {
      const v = y * invN;
      const dy = v - 0.5;
      const stripIdx = Math.min(strips - 1, (v * strips) | 0);
      const sp = stripPalettes[stripIdx];
      const stripFrac = v * strips - stripIdx;
      const seamV = Math.min(stripFrac, 1.0 - stripFrac);
      const stripSeed = hash2(stripIdx, 23, 331);
      const jointU = stripJoints[stripIdx];
      const ly = ((y >> 2) + stripIdx * 19) & LUT_MASK;
      const gy = (y & LUT_MASK) * LUT_SIZE;

      for (let x = 0; x < N; x++) {
        const u = x * invN;
        const dx = u - 0.5;
        const rad = Math.sqrt(dx * dx + dy * dy) * 2.0;
        const ang = Math.atan2(dy, dx);
        const lx = (x >> 2) & LUT_MASK;
        const nVal = fbm[ly * LUT_SIZE + lx];
        const nMac = fbmLow[((y >> 2) & LUT_MASK) * LUT_SIZE + lx];
        const fiber = (GRAIN_LUT[gy + (x & LUT_MASK)] - 0.5) * 0.07;

        const isOuterBorder = rad > 0.89;
        const ringSeam = Math.abs(rad - 0.89);
        const duJ = Math.abs(u - jointU);
        const endSeam = Math.min(duJ, 1.0 - duJ);

        // 回転舞台ならではの同心円弧キャスター・靴擦れ傷
        const arcRing1 = Math.exp(-Math.pow((rad - 0.52) / 0.014, 2.0)) * clamp01(Math.sin(ang * 3.0 + 0.8) * 0.8 + 0.3);
        const arcRing2 = Math.exp(-Math.pow((rad - 0.71) / 0.011, 2.0)) * clamp01(Math.cos(ang * 4.0 - 0.5) * 0.8 + 0.3);
        const rotaryScuff = clamp01((arcRing1 + arcRing2) * (0.55 + 0.6 * nVal));

        let r, g, b, hVal, rVal;
        if (ringSeam < 0.0045 || (!isOuterBorder && (seamV < 0.022 || endSeam < 0.0045))) {
          r = rimD.r * 0.52;
          g = rimD.g * 0.52;
          b = rimD.b * 0.52;
          hVal = 0.14;
          rVal = 0.80;
        } else if (isOuterBorder) {
          const rimLate = Math.pow(0.5 + 0.5 * Math.sin((rad * 22.0 + nVal * 1.3) * 6.28318), 3.0);
          const t = clamp01(1.0 - rimLate * 0.72 + (nMac - 0.5) * 0.25);
          r = rimD.r + (rimM.r - rimD.r) * clamp01(t * 1.4) + (rimL.r - rimM.r) * clamp01((t - 0.5) * 1.6);
          g = rimD.g + (rimM.g - rimD.g) * clamp01(t * 1.4) + (rimL.g - rimM.g) * clamp01((t - 0.5) * 1.6);
          b = rimD.b + (rimM.b - rimD.b) * clamp01(t * 1.4) + (rimL.b - rimM.b) * clamp01((t - 0.5) * 1.6);
          hVal = 0.56 - rimLate * 0.20;
          rVal = clamp(0.36 + rimLate * 0.12, 0.36, 0.54);
        } else {
          let phase;
          if (sp.isArch) {
            const arch = Math.pow((stripFrac - sp.centerV) * 2.0, 2.0) + Math.abs(u - 0.48) * 1.5;
            phase = arch * sp.freq * 2.2 + nVal * 2.0 + stripSeed * 6.28;
          } else {
            phase = (stripFrac + u * sp.slope * 0.22 + nVal * 0.15) * sp.freq * 6.28318 + stripSeed * 6.28;
          }
          const late = Math.pow(0.5 + 0.5 * Math.sin(phase), 3.0);
          const t = clamp01(1.0 - late * 0.76 + (nMac - 0.5) * 0.24 + fiber);
          r = sp.cD.r + (sp.cM.r - sp.cD.r) * clamp01(t * 1.55) + (sp.cL.r - sp.cM.r) * clamp01((t - 0.45) * 1.75);
          g = sp.cD.g + (sp.cM.g - sp.cD.g) * clamp01(t * 1.55) + (sp.cL.g - sp.cM.g) * clamp01((t - 0.45) * 1.75);
          b = sp.cD.b + (sp.cM.b - sp.cD.b) * clamp01(t * 1.55) + (sp.cL.b - sp.cM.b) * clamp01((t - 0.45) * 1.75);
          hVal = 0.56 - late * 0.20 + fiber * 0.3;
          rVal = clamp(0.35 + late * 0.10 + (1.0 - nMac) * 0.05, 0.35, 0.52);

          if (rotaryScuff > 0.02) {
            const lift = 16.0 * rotaryScuff;
            r += lift;
            g += lift * 0.96;
            b += lift * 0.88;
            hVal -= 0.10 * rotaryScuff;
            rVal = clamp(rVal + rotaryScuff * 0.28, 0.35, 0.74);
          }
        }

        const idx = y * N + x;
        const p = idx << 2;
        color[p] = clamp(r, 0, 234);
        color[p + 1] = clamp(g, 0, 234);
        color[p + 2] = clamp(b, 0, 234);
        color[p + 3] = 255;
        bump[idx] = clamp01(hVal);
        rough[idx] = rVal;
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 1, 1, 2.4);
  }

  // 3. エプロン前縁・台車・小川木枠用の濃色ステインオーク (512x512, 実効roughness 0.54〜0.68)
  function generateDarkStainedOakTexture(size) {
    const N = size || 512;
    const fbm = buildSeamlessFbmLut(6, 3, 353);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);
    const invN = 1 / N;
    const cL = PALETTE.darkApronOakLight;
    const cM = PALETTE.darkApronOakBase;
    const cD = PALETTE.darkApronOakDeep;

    for (let y = 0; y < N; y++) {
      const v = y * invN;
      const ly = ((y >> 1) & LUT_MASK) * LUT_SIZE;
      const gy = (y & LUT_MASK) * LUT_SIZE;
      for (let x = 0; x < N; x++) {
        const u = x * invN;
        const nVal = fbm[ly + ((x >> 1) & LUT_MASK)];
        const oakPore = GRAIN_LUT[gy + ((x >> 2) & LUT_MASK)];
        const wave = 1.0 - Math.pow(0.5 + 0.5 * Math.sin((v * 7.0 + u * 0.6 + nVal * 1.1) * 18.8495), 2.8);
        const poreDip = oakPore < 0.16 ? 0.18 : 0.0;
        const t = clamp01(wave * 0.55 + nVal * 0.35 - poreDip);

        const idx = y * N + x;
        const p = idx << 2;
        color[p] = cD.r + (cM.r - cD.r) * clamp01(t * 1.7) + (cL.r - cM.r) * clamp01((t - 0.5) * 1.8);
        color[p + 1] = cD.g + (cM.g - cD.g) * clamp01(t * 1.7) + (cL.g - cM.g) * clamp01((t - 0.5) * 1.8);
        color[p + 2] = cD.b + (cM.b - cD.b) * clamp01(t * 1.7) + (cL.b - cM.b) * clamp01((t - 0.5) * 1.8);
        color[p + 3] = 255;
        bump[idx] = 0.52 + wave * 0.24 - poreDip * 1.2;
        rough[idx] = clamp(0.54 + (1.0 - t) * 0.10 + poreDip * 0.22, 0.54, 0.68);
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 1, 1, 2.2);
  }

  // 4. 中央書き割り大道具：ベニヤ下地に学芸会絵の具で手描きされた古城石造アーチ＆遠景の丘・蔦 (1024x1024)
  function generateSceneryArchPaintedWoodTexture(size) {
    const N = size || 1024;
    const fbm = buildSeamlessFbmLut(8, 4, 389);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);
    const invN = 1 / N;

    const stoneTones = [
      oklch(0.62, 0.052, 72),
      oklch(0.57, 0.055, 63),
      oklch(0.66, 0.045, 78),
      oklch(0.54, 0.048, 55)
    ];
    const mortarCol = oklch(0.42, 0.036, 60);
    const archTrimCol = oklch(0.50, 0.055, 62);
    const skyTop = oklch(0.58, 0.072, 240);
    const skyWarm = oklch(0.72, 0.068, 78);
    const hillFar = oklch(0.55, 0.112, 138);
    const hillNear = oklch(0.46, 0.105, 145);
    const pathCol = oklch(0.70, 0.078, 76);
    const ivyCol = oklch(0.48, 0.125, 140);

    for (let y = 0; y < N; y++) {
      const vUp = 1.0 - y * invN;
      const ly = ((y >> 2) & LUT_MASK) * LUT_SIZE;
      const gy = (y & LUT_MASK) * LUT_SIZE;

      for (let x = 0; x < N; x++) {
        const u = x * invN;
        const lx = (x >> 2) & LUT_MASK;
        const nPlywood = fbm[ly + lx];
        const woodUnder = 0.5 + 0.5 * Math.sin((u * 5.0 + nPlywood * 1.3) * 18.8495);
        const brush = 0.5 + 0.5 * Math.sin((vUp * 46.0 + nPlywood * 3.8) * 6.28318);
        const grain = GRAIN_LUT[gy + (x & LUT_MASK)];

        const dxArch = (u - 0.5) / 0.165;
        const archCapY = 0.64 + Math.sqrt(Math.max(0.0, 1.0 - dxArch * dxArch)) * 0.21;
        const inWindow = Math.abs(dxArch) < 1.0 && vUp > 0.23 && vUp < archCapY;
        const inArchBorder = !inWindow && Math.abs(dxArch) < 1.18 && vUp > 0.21 && vUp < archCapY + 0.055;

        let cr, cg, cb, hBase;
        if (inWindow) {
          const hill1Y = 0.45 + 0.05 * Math.sin(u * 11.0 + 0.4);
          const hill2Y = 0.36 + 0.04 * Math.cos(u * 9.0 - 0.6);
          if (vUp < hill2Y) {
            const pathCenter = 0.50 + Math.sin((vUp - 0.23) * 16.0) * 0.035;
            const pathHalfW = 0.014 + (0.38 - vUp) * 0.11;
            if (Math.abs(u - pathCenter) < pathHalfW) {
              cr = pathCol.r; cg = pathCol.g; cb = pathCol.b;
            } else {
              cr = hillNear.r; cg = hillNear.g; cb = hillNear.b;
            }
          } else if (vUp < hill1Y) {
            cr = hillFar.r; cg = hillFar.g; cb = hillFar.b;
          } else {
            const st = clamp01((vUp - 0.40) / 0.44);
            cr = skyWarm.r + (skyTop.r - skyWarm.r) * st;
            cg = skyWarm.g + (skyTop.g - skyWarm.g) * st;
            cb = skyWarm.b + (skyTop.b - skyWarm.b) * st;
          }
          hBase = 0.42;
        } else if (inArchBorder) {
          const ang = Math.atan2(vUp - 0.56, u - 0.5);
          const voussoirJoint = Math.abs(Math.sin(ang * 9.0)) < 0.08;
          const c = voussoirJoint ? mortarCol : archTrimCol;
          cr = c.r; cg = c.g; cb = c.b;
          hBase = voussoirJoint ? 0.25 : 0.66;
        } else {
          const rows = 9.0;
          const cols = 6.5;
          const rPos = vUp * rows;
          const rIdx = rPos | 0;
          const rFrac = rPos - rIdx;
          const cPos = u * cols + (rIdx & 1) * 0.5;
          const cIdx = cPos | 0;
          const cFrac = cPos - cIdx;
          const isMortar = rFrac < 0.085 || rFrac > 0.915 || cFrac < 0.055 || cFrac > 0.945;

          if (isMortar) {
            cr = mortarCol.r; cg = mortarCol.g; cb = mortarCol.b;
            hBase = 0.22;
          } else {
            const stTone = stoneTones[(rIdx * 5 + cIdx * 3) & 3];
            const stoneVar = 0.93 + hash2(cIdx, rIdx, 397) * 0.14;
            const hi = (rFrac > 0.80 || cFrac < 0.14) ? 1.08 : 1.0;
            cr = stTone.r * stoneVar * hi;
            cg = stTone.g * stoneVar * hi;
            cb = stTone.b * stoneVar * hi;
            hBase = 0.58;
          }

          for (let side = -1; side <= 1; side += 2) {
            const vineU = (side < 0 ? 0.19 : 0.81) + Math.sin(vUp * 11.0 + side) * 0.025;
            if (vUp > 0.24 && vUp < 0.82 && Math.abs(u - vineU) < 0.018 + 0.012 * Math.sin(vUp * 28.0)) {
              cr = ivyCol.r; cg = ivyCol.g; cb = ivyCol.b;
              hBase = 0.64;
            }
          }
        }

        const mul = 0.92 + woodUnder * 0.07 + (brush - 0.5) * 0.08 + (grain - 0.5) * 0.05;
        const idx = y * N + x;
        const p = idx << 2;
        color[p] = clamp(cr * mul, 0, 232);
        color[p + 1] = clamp(cg * mul, 0, 232);
        color[p + 2] = clamp(cb * mul, 0, 232);
        color[p + 3] = 255;

        bump[idx] = clamp01(hBase + woodUnder * 0.14 + brush * 0.12 + grain * 0.05);
        rough[idx] = clamp(0.68 + (1.0 - brush) * 0.09 + grain * 0.07, 0.68, 0.84);
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 1, 1, 2.7);
  }

  // 5. 無塗装ラワン合板・木枠角材テクスチャ（書き割り外枠・裏面桟・控え脚・太鼓橋デッキ用 512x512）
  function generateRawLauanWoodTexture(size) {
    const N = size || 512;
    const fbm = buildSeamlessFbmLut(6, 3, 401);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);
    const invN = 1 / N;
    const cL = PALETTE.rawLauanLight;
    const cM = PALETTE.rawLauanMid;
    const cD = PALETTE.rawLauanDark;

    for (let y = 0; y < N; y++) {
      const v = y * invN;
      const ly = ((y >> 1) & LUT_MASK) * LUT_SIZE;
      const gy = (y & LUT_MASK) * LUT_SIZE;
      for (let x = 0; x < N; x++) {
        const u = x * invN;
        const nVal = fbm[ly + ((x >> 1) & LUT_MASK)];
        const straightGrain = 1.0 - Math.pow(0.5 + 0.5 * Math.sin((u * 12.0 + v * 0.8 + nVal * 1.2) * 12.566), 2.6);
        const fiber = GRAIN_LUT[gy + (x & LUT_MASK)] * 0.14;
        const t = clamp01(straightGrain * 0.52 + nVal * 0.34 + fiber);

        const idx = y * N + x;
        const p = idx << 2;
        color[p] = cD.r + (cM.r - cD.r) * clamp01(t * 1.7) + (cL.r - cM.r) * clamp01((t - 0.45) * 1.8);
        color[p + 1] = cD.g + (cM.g - cD.g) * clamp01(t * 1.7) + (cL.g - cM.g) * clamp01((t - 0.45) * 1.8);
        color[p + 2] = cD.b + (cM.b - cD.b) * clamp01(t * 1.7) + (cL.b - cM.b) * clamp01((t - 0.45) * 1.8);
        color[p + 3] = 255;
        bump[idx] = 0.44 + straightGrain * 0.30 + fiber;
        rough[idx] = clamp(0.70 + (1.0 - straightGrain) * 0.09 + fiber * 0.4, 0.70, 0.85);
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 1, 1, 2.4);
  }

  // 6. 舞台ベルベット幕・マント布地（不規則ドレープ陰影＋織り起毛＋Sobel法線 512x512）
  function generateVelvetFabricTexture(size, cMain, cShadow, cSheen, repX, repY) {
    const N = size || 512;
    const fbm = buildSeamlessFbmLut(8, 3, 411);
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
        const pleat1 = Math.sin(u * Math.PI * 10 + Math.sin(v * 3.1) * 0.25);
        const pleat2 = Math.sin(u * Math.PI * 18 + 1.1) * 0.32;
        const drapeNoise = fbm[ly + ((x >> 1) & LUT_MASK)] * 0.28;
        const fold = clamp01(0.52 + 0.30 * pleat1 + 0.14 * pleat2 + (drapeNoise - 0.14));
        const nap = ((x + y) & 1) * 0.035 + GRAIN_LUT[gy + (x & LUT_MASK)] * 0.09;

        const sheenCurve = fold * fold;
        const r = cShadow.r + (cMain.r - cShadow.r) * fold + (cSheen.r - cMain.r) * sheenCurve * 0.38;
        const g = cShadow.g + (cMain.g - cShadow.g) * fold + (cSheen.g - cMain.g) * sheenCurve * 0.38;
        const b = cShadow.b + (cMain.b - cShadow.b) * fold + (cSheen.b - cMain.b) * sheenCurve * 0.38;
        const hVal = fold * 0.72 + nap;
        const rVal = clamp(0.90 - sheenCurve * 0.16 + nap * 0.18, 0.74, 0.92);

        const idx = y * N + x;
        const p = idx << 2;
        color[p] = clamp(r, 0, 235);
        color[p + 1] = clamp(g, 0, 235);
        color[p + 2] = clamp(b, 0, 235);
        color[p + 3] = 255;
        bump[idx] = hVal;
        rough[idx] = rVal;
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, repX || 2, repY || 1, 3.0);
  }

  // 7. 手作り段ボール木の幹（中芯フルート周期56＋クレヨン・ポスターカラー縦筆致＋紙繊維 512x512）
  function generateCardboardBarkTexture(size) {
    const N = size || 512;
    const fbm = buildSeamlessFbmLut(8, 4, 521);
    const fbmStroke = buildSeamlessFbmLut(16, 3, 547);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);
    const cL = PALETTE.cardboardLight;
    const cM = PALETTE.cardboardMid;
    const cD = PALETTE.cardboardDark;
    const invN = 1 / N;

    for (let y = 0; y < N; y++) {
      const ly = ((y >> 1) & LUT_MASK) * LUT_SIZE;
      const lySlow = ((y >> 3) & LUT_MASK) * LUT_SIZE;
      const gy = (y & LUT_MASK) * LUT_SIZE;
      for (let x = 0; x < N; x++) {
        const u = x * invN;
        const flute = 0.5 + 0.5 * Math.sin(u * Math.PI * 2.0 * 56.0);
        const barkStroke = fbm[ly + (x & LUT_MASK)];
        const vertBrush = fbmStroke[lySlow + ((x >> 1) & LUT_MASK)];
        const paperGrain = GRAIN_LUT[gy + (x & LUT_MASK)];
        const crayonSkip = paperGrain > 0.74 && vertBrush > 0.52 ? 0.14 : 0.0;
        const barkGroove = Math.pow(Math.abs(Math.sin((u * 7.0 + barkStroke * 1.35) * Math.PI)), 0.65);

        const t = clamp01(barkGroove * 0.46 + flute * 0.18 + vertBrush * 0.30 + crayonSkip - paperGrain * 0.10);
        const hi = t > 0.52 ? (t - 0.52) * 1.45 : 0;

        const idx = y * N + x;
        const p = idx << 2;
        color[p] = cD.r + (cM.r - cD.r) * t + (cL.r - cM.r) * hi;
        color[p + 1] = cD.g + (cM.g - cD.g) * t + (cL.g - cM.g) * hi;
        color[p + 2] = cD.b + (cM.b - cD.b) * t + (cL.b - cM.b) * hi;
        color[p + 3] = 255;
        bump[idx] = clamp01(barkGroove * 0.50 + flute * 0.28 + vertBrush * 0.14 + paperGrain * 0.12);
        rough[idx] = clamp(0.78 + (1.0 - flute) * 0.07 + paperGrain * 0.07, 0.78, 0.92);
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 1, 1, 3.2);
  }

  // 8. 羊毛フェルト・色画用紙葉テクスチャ (512x512, Sobel強度 3.6)
  // 低周波パッチ(周期4〜7)による染めムラ(明暗 132〜246)＋黄みパッチ(R+12,B-16)と青緑パッチ(R-12,B+10)の色温度ゆらぎ＋針刺し起毛
  function generateWoolFeltFoliageTexture(size) {
    const N = size || 512;
    const fbmPatch = buildSeamlessFbmLut(5, 3, 607);
    const fbmTemp = buildSeamlessFbmLut(6, 2, 619);
    const fbmFine = buildSeamlessFbmLut(32, 3, 641);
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
        const lx = (x >> 1) & LUT_MASK;
        const dapple = fbmPatch[ly + lx];
        const tempNoise = fbmTemp[ly + ((lx + 83) & LUT_MASK)];
        const finePatch = fbmFine[((y & LUT_MASK) * LUT_SIZE) + (x & LUT_MASK)];

        // フェルト端切れ・色画用紙パッチ境界の柔らかな段差感
        const patchStep = Math.sin((u * 4.0 + dapple * 0.85) * Math.PI * 2.0) * Math.cos((v * 5.0 + tempNoise * 0.85) * Math.PI * 2.0);

        // 5方向の等方短繊維絡み＆ニードルパンチ起毛ディンプル
        const f1 = Math.sin((u * 37.0 + v * 19.0 + dapple * 2.4) * 6.28318);
        const f2 = Math.sin((u * -23.0 + v * 41.0 + finePatch * 2.1) * 6.28318);
        const f3 = Math.sin((u * 31.0 - v * 29.0 + dapple * 1.7) * 6.28318);
        const fibers = (f1 * f2 + f2 * f3) * 0.068;
        const needleDimple = finePatch < 0.22 ? -0.10 : 0.0;
        const woolNap = (GRAIN_LUT[gy + (x & LUT_MASK)] - 0.5) * 0.18;

        // 明暗レンジ 132〜246 の豊かな染めムラ
        const tone = clamp01(0.50 + (dapple - 0.5) * 0.56 + patchStep * 0.12 + (finePatch - 0.5) * 0.24 + fibers + woolNap + needleDimple * 0.4);
        const lum = clamp(Math.round(132 + tone * 114), 132, 246);

        // 黄みパッチ(warmShift > 0: R+12, B-16) と青緑パッチ(warmShift < 0: R-12, B+10) の色温度ゆらぎ
        const warmShift = clamp((tempNoise - 0.5) * 2.4 + patchStep * 0.35, -1.0, 1.0);
        const dR = warmShift >= 0 ? warmShift * 12.0 : warmShift * 12.0;
        const dG = warmShift >= 0 ? warmShift * 4.0 : -warmShift * 2.0;
        const dB = warmShift >= 0 ? -warmShift * 16.0 : -warmShift * 10.0;

        const idx = y * N + x;
        const p = idx << 2;
        color[p] = clamp(Math.round(lum + dR), 118, 248);
        color[p + 1] = clamp(Math.round(lum + 3 + dG), 124, 249);
        color[p + 2] = clamp(Math.round(lum * 0.96 + dB), 108, 246);
        color[p + 3] = 255;

        bump[idx] = clamp01(0.50 + fibers * 2.2 + woolNap * 1.35 + (finePatch - 0.5) * 0.38 + patchStep * 0.08 + needleDimple);
        rough[idx] = clamp(0.84 + (1.0 - finePatch) * 0.08 + Math.abs(woolNap) * 0.25, 0.84, 0.96);
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 2, 2, 3.6);
  }

  // 9. 子ども・王子の肌専用テクスチャ skinBisque (512x512, 実効roughness 0.52〜0.64)
  function generateSkinBisqueTexture(size) {
    const N = size || 512;
    const fbm = buildSeamlessFbmLut(8, 3, 677);
    const fbmPore = buildSeamlessFbmLut(24, 2, 691);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);

    for (let y = 0; y < N; y++) {
      const ly = ((y >> 1) & LUT_MASK) * LUT_SIZE;
      const py = (y & LUT_MASK) * LUT_SIZE;
      for (let x = 0; x < N; x++) {
        const soft = fbm[ly + ((x >> 1) & LUT_MASK)];
        const microClay = fbmPore[py + (x & LUT_MASK)];
        const grain = (GRAIN_LUT[py + (x & LUT_MASK)] - 0.5) * 0.03;

        const base = clamp(Math.round(234 + (soft - 0.5) * 14 + (microClay - 0.5) * 7), 220, 248);
        const idx = y * N + x;
        const p = idx << 2;
        color[p] = base;
        color[p + 1] = Math.round(base * 0.985);
        color[p + 2] = Math.round(base * 0.972);
        color[p + 3] = 255;

        bump[idx] = clamp01(0.50 + (soft - 0.5) * 0.16 + (microClay - 0.5) * 0.14 + grain);
        rough[idx] = clamp(0.52 + (1.0 - soft) * 0.07 + microClay * 0.05, 0.52, 0.64);
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 1, 1, 1.4);
  }

  // 10A. 王子衣装・客席布・黒子装束用の綾織り（ツイル）布地 (512x512, 実効roughness 0.68〜0.84)
  function generateCraftClothTwillTexture(size) {
    const N = size || 512;
    const fbm = buildSeamlessFbmLut(8, 3, 907);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);

    for (let y = 0; y < N; y++) {
      const ly = ((y >> 1) & LUT_MASK) * LUT_SIZE;
      const gy = (y & LUT_MASK) * LUT_SIZE;
      for (let x = 0; x < N; x++) {
        const diagPhase = ((x * 2 + y) % 8) / 8.0;
        const twillRidge = 0.5 + 0.5 * Math.sin(diagPhase * Math.PI * 2.0);
        const warpWeft = 0.5 + 0.25 * Math.sin(x * 1.5708) + 0.25 * Math.sin(y * 1.5708);
        const soft = fbm[ly + ((x >> 1) & LUT_MASK)];
        const fuzz = (GRAIN_LUT[gy + (x & LUT_MASK)] - 0.5) * 0.07;

        const lum = clamp(Math.round(206 + soft * 24 + twillRidge * 15 + warpWeft * 6), 188, 246);
        const idx = y * N + x;
        const p = idx << 2;
        color[p] = lum;
        color[p + 1] = Math.round(lum * 0.99);
        color[p + 2] = Math.round(lum * 0.975);
        color[p + 3] = 255;
        bump[idx] = clamp01(0.32 + twillRidge * 0.38 + warpWeft * 0.16 + soft * 0.12 + fuzz);
        rough[idx] = clamp(0.68 + (1.0 - twillRidge) * 0.09 + (1.0 - soft) * 0.07, 0.68, 0.84);
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 3, 3, 2.8);
  }

  // 10B. 王子の斜め掛けタスキ・内ベスト用の半艶サテンシルク布地 satinSilk (512x512, 実効roughness 0.28〜0.38)
  function generateSatinSilkTexture(size) {
    const N = size || 512;
    const fbm = buildSeamlessFbmLut(6, 3, 919);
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
        const sheenWave = 0.5 + 0.5 * Math.sin((u * 3.0 + v * 5.0 + fbm[ly + ((x >> 1) & LUT_MASK)] * 0.8) * Math.PI * 2.0);
        const fineThread = 0.5 + 0.5 * Math.sin((x * 0.9 + y * 0.3) * 1.5708);
        const micro = (GRAIN_LUT[gy + (x & LUT_MASK)] - 0.5) * 0.03;

        const lum = clamp(Math.round(212 + sheenWave * 28 + fineThread * 6), 198, 248);
        const idx = y * N + x;
        const p = idx << 2;
        color[p] = lum;
        color[p + 1] = Math.round(lum * 0.992);
        color[p + 2] = Math.round(lum * 0.985);
        color[p + 3] = 255;
        bump[idx] = clamp01(0.45 + sheenWave * 0.22 + fineThread * 0.12 + micro);
        rough[idx] = clamp(0.28 + (1.0 - sheenWave) * 0.08 + (1.0 - fineThread) * 0.02, 0.28, 0.38);
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 2, 2, 1.8);
  }

  // 11A. ヘアライン真鍮・黒染めスチール金属 (512x512, 実効roughness 0.38〜0.52)
  function generateBrushedMetalTexture(size) {
    const N = size || 512;
    const fbm = buildSeamlessFbmLut(8, 3, 733);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);

    for (let y = 0; y < N; y++) {
      const rowScratch = hash2(3, y, 709) * 0.24 + hash2(7, y >> 1, 719) * 0.16;
      const ly = ((y >> 1) & LUT_MASK) * LUT_SIZE;
      const gy = (y & LUT_MASK) * LUT_SIZE;

      for (let x = 0; x < N; x++) {
        const streak = fbm[ly + ((x >> 3) & LUT_MASK)];
        const micro = (GRAIN_LUT[gy + (x & LUT_MASK)] - 0.5) * 0.06;
        const val = clamp01(0.60 + rowScratch * 0.45 + (streak - 0.5) * 0.20 + micro);
        const byte = clamp(Math.round(182 + val * 62), 168, 246);

        const idx = y * N + x;
        const p = idx << 2;
        color[p] = byte;
        color[p + 1] = byte;
        color[p + 2] = Math.round(byte * 0.985);
        color[p + 3] = 255;
        bump[idx] = clamp01(0.42 + rowScratch * 0.55 + micro);
        rough[idx] = clamp(0.38 + (1.0 - val) * 0.14, 0.38, 0.52);
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 2, 2, 2.0);
  }

  // 11B. 王冠・金モール用の折り目＆槌目金箔クラフト金属 (512x512, 実効roughness 0.24〜0.36)
  function generateGoldFoilCraftTexture(size) {
    const N = size || 512;
    const fbm = buildSeamlessFbmLut(8, 3, 761);
    const fbmFacet = buildSeamlessFbmLut(16, 2, 773);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);
    const invN = 1 / N;

    for (let y = 0; y < N; y++) {
      const v = y * invN;
      const ly = ((y >> 1) & LUT_MASK) * LUT_SIZE;
      const fy = (y & LUT_MASK) * LUT_SIZE;
      for (let x = 0; x < N; x++) {
        const u = x * invN;
        const hammer = fbmFacet[fy + (x & LUT_MASK)];
        const soft = fbm[ly + ((x >> 1) & LUT_MASK)];
        const crease1 = Math.abs(Math.sin((u * 5.0 + v * 3.0 + soft * 0.5) * Math.PI));
        const crease2 = Math.abs(Math.sin((u * -4.0 + v * 6.0 + hammer * 0.4) * Math.PI));
        const foil = clamp01(0.48 + hammer * 0.28 + crease1 * 0.14 + crease2 * 0.12);
        const byte = clamp(Math.round(202 + foil * 46), 192, 248);

        const idx = y * N + x;
        const p = idx << 2;
        color[p] = byte;
        color[p + 1] = Math.round(byte * 0.98);
        color[p + 2] = Math.round(byte * 0.93);
        color[p + 3] = 255;
        bump[idx] = clamp01(0.30 + hammer * 0.36 + crease1 * 0.18 + crease2 * 0.16);
        rough[idx] = clamp(0.24 + (1.0 - foil) * 0.12, 0.24, 0.36);
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 2, 2, 2.4);
  }

  // 12. 講堂プロセニアムレンガ・石積み壁 (512x512, 実効roughness 0.74〜0.92)
  function generateBrickMasonryTexture(size) {
    const N = size || 512;
    const fbm = buildSeamlessFbmLut(16, 3, 829);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);
    const rows = 10;
    const cols = 5;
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
        const edgeDist = Math.min(fx, 1.0 - fx, (fy * 0.65), (1.0 - fy) * 0.65);
        const mortar = fx < 0.048 || fx > 0.952 || fy < 0.082 || fy > 0.918;
        const grain = fbm[ly + (x & LUT_MASK)];

        let r, g, b, hVal, rVal;
        if (mortar) {
          const m = 0.86 + grain * 0.28;
          r = cMortar.r * m;
          g = cMortar.g * m;
          b = cMortar.b * m;
          hVal = 0.14 + grain * 0.12;
          rVal = 0.92;
        } else {
          const brickTint = hash2(col % cols, row, 811) * 0.24 - 0.12;
          const bevel = clamp01(edgeDist * 14.0);
          const k = clamp(0.92 + brickTint + (grain - 0.5) * 0.24, 0.68, 1.24);
          r = cBrick.r * k;
          g = cBrick.g * k;
          b = cBrick.b * k;
          hVal = 0.35 + bevel * 0.38 + grain * 0.22;
          rVal = clamp(0.74 + (1.0 - grain) * 0.14, 0.74, 0.90);
        }

        const idx = y * N + x;
        const p = idx << 2;
        color[p] = clamp(r, 0, 230);
        color[p + 1] = clamp(g, 0, 230);
        color[p + 2] = clamp(b, 0, 230);
        color[p + 3] = 255;
        bump[idx] = hVal;
        rough[idx] = rVal;
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 1, 1, 3.1);
  }

  // 13A. カメラレンズ・瞳・宝石用の滑らかな光学コーティングマップ opticalLensCoat (512x512)
  function generateOpticalLensCoatTexture(size) {
    const N = size || 512;
    const fbm = buildSeamlessFbmLut(4, 2, 967);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);
    const invN = 1 / N;

    for (let y = 0; y < N; y++) {
      const v = y * invN - 0.5;
      const ly = ((y >> 1) & LUT_MASK) * LUT_SIZE;
      for (let x = 0; x < N; x++) {
        const u = x * invN - 0.5;
        const r2 = clamp01((u * u + v * v) * 2.2);
        const polish = fbm[ly + ((x >> 1) & LUT_MASK)];
        const coat = 0.86 + (1.0 - r2) * 0.10 + (polish - 0.5) * 0.04;

        const idx = y * N + x;
        const p = idx << 2;
        color[p] = Math.round(215 * coat);
        color[p + 1] = Math.round(234 * coat);
        color[p + 2] = Math.round(248 * coat);
        color[p + 3] = 255;
        bump[idx] = 0.50 + (1.0 - r2) * 0.06 + (polish - 0.5) * 0.02;
        rough[idx] = clamp(0.06 + r2 * 0.04 + (1.0 - polish) * 0.02, 0.06, 0.12);
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 1, 1, 0.6);
  }

  // 13B. 舞台手前の小川大道具用：深藍青緑〜澄んだ青緑〜鋭い白銀リボン波頭の高反射水面 waterStreamFilm (512x512, roughness 0.05〜0.16, Sobel 3.4)
  function generateWaterStreamFilmTexture(size) {
    const N = size || 512;
    const fbm = buildSeamlessFbmLut(8, 3, 983);
    const fbmFine = buildSeamlessFbmLut(16, 2, 997);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);
    const invN = 1 / N;
    const cDeep = oklch(0.32, 0.112, 236);
    const cMid = oklch(0.57, 0.132, 224);
    const cCrest = oklch(0.84, 0.042, 210);

    for (let y = 0; y < N; y++) {
      const v = y * invN;
      const ly = ((y >> 1) & LUT_MASK) * LUT_SIZE;
      const fy = (y & LUT_MASK) * LUT_SIZE;
      for (let x = 0; x < N; x++) {
        const u = x * invN;
        const nFlow = fbm[ly + ((x >> 2) & LUT_MASK)];
        const nRipple = fbmFine[fy + ((x >> 1) & LUT_MASK)];

        // 横方向（U軸）に蛇行しながら流れる複数の鋭い水流リボン波
        const ribbon1 = 0.5 + 0.5 * Math.sin((v * 5.0 + Math.sin(u * Math.PI * 4.0) * 0.30 + nFlow * 0.85) * Math.PI * 2.0);
        const ribbon2 = 0.5 + 0.5 * Math.sin((v * 11.0 - Math.cos(u * Math.PI * 6.0) * 0.24 + nFlow * 1.15) * Math.PI * 2.0);
        const ribbon3 = 0.5 + 0.5 * Math.sin((v * 17.0 + u * 3.0 + nRipple * 1.2) * Math.PI * 2.0);

        const waveBody = clamp01(ribbon1 * 0.50 + ribbon2 * 0.34 + ribbon3 * 0.16);
        const crest1 = Math.pow(ribbon1, 6.0);
        const crest2 = Math.pow(ribbon2, 6.0) * 0.82;
        const silverCrest = clamp01(crest1 + crest2);

        const midMix = Math.pow(waveBody, 1.35);
        let r = cDeep.r + (cMid.r - cDeep.r) * midMix;
        let g = cDeep.g + (cMid.g - cDeep.g) * midMix;
        let b = cDeep.b + (cMid.b - cDeep.b) * midMix;

        r = r + (cCrest.r - r) * silverCrest * 0.92;
        g = g + (cCrest.g - g) * silverCrest * 0.92;
        b = b + (cCrest.b - b) * silverCrest * 0.92;

        const idx = y * N + x;
        const p = idx << 2;
        color[p] = clamp(r, 0, 244);
        color[p + 1] = clamp(g, 0, 246);
        color[p + 2] = clamp(b, 0, 248);
        color[p + 3] = 255;

        bump[idx] = clamp01(0.24 + ribbon1 * 0.34 + ribbon2 * 0.26 + ribbon3 * 0.10 + silverCrest * 0.14);
        rough[idx] = clamp(0.05 + (1.0 - waveBody) * 0.08 + (1.0 - nRipple) * 0.03 - silverCrest * 0.03, 0.05, 0.16);
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 1, 1, 3.4);
  }

  // 接触影AO用ソフト放射グラデーション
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
        d[p] = 7;
        d[p + 1] = 5;
        d[p + 2] = 14;
        d[p + 3] = (a * 255) | 0;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  // 台車・書き割り壁用の角丸矩形ソフト接地AOテクスチャ
  function generateRoundedRectShadowTexture(size) {
    const N = size || 256;
    const c = makeCanvas(N, N);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(N, N);
    const d = img.data;
    for (let y = 0; y < N; y++) {
      const dy = Math.abs((y / (N - 1)) * 2 - 1);
      for (let x = 0; x < N; x++) {
        const dx = Math.abs((x / (N - 1)) * 2 - 1);
        const qx = Math.max(0.0, dx - 0.36) / 0.64;
        const qy = Math.max(0.0, dy - 0.36) / 0.64;
        const dist = Math.sqrt(qx * qx + qy * qy);
        const a = dist >= 1.0 ? 0.0 : Math.pow(1.0 - dist * dist, 1.95);
        const p = (y * N + x) << 2;
        d[p] = 6;
        d[p + 1] = 4;
        d[p + 2] = 12;
        d[p + 3] = (a * 255) | 0;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  // スポットライト床光だまり (512x512)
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
        let vr = 0, vg = 0, vb = 0, va = 0;
        if (r2 < 1.0) {
          const r = Math.sqrt(r2);
          const cosTerm = Math.cos(r * Math.PI * 0.5);
          const falloff = Math.pow(Math.max(0, cosTerm), 3.0) * Math.exp(-r2 * 1.4);
          const fringe = Math.pow(r, 1.6) * (1.0 - r);
          vr = clamp01(falloff * (1.0 + fringe * 0.42)) * 255;
          vg = clamp01(falloff * (1.0 + fringe * 0.14)) * 255;
          vb = clamp01(falloff * (1.0 - fringe * 0.28)) * 255;
          va = clamp01(falloff) * 255;
        }
        const p = (y * N + x) << 2;
        d[p] = vr | 0;
        d[p + 1] = vg | 0;
        d[p + 2] = vb | 0;
        d[p + 3] = va | 0;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
    else if ('encoding' in tex) tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  // 初回タッチ前の床面投影ソフトピンスポットガイドテクスチャ
  function generatePinSpotHaloTexture(size) {
    const N = size || 256;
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
          const core = Math.exp(-r2 * 2.8) * 0.72;
          const softHalo = Math.exp(-Math.pow((r - 0.48) / 0.22, 2.0)) * 0.28 * (1.0 - r);
          val = clamp01((core + softHalo) * Math.pow(1.0 - r2, 1.5)) * 255;
        }
        const p = (y * N + x) << 2;
        d[p] = 255;
        d[p + 1] = 228;
        d[p + 2] = 162;
        d[p + 3] = val | 0;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
    else if ('encoding' in tex) tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  // 劇場の光束内を漂う微細な埃（ダストモート）用ソフト円形スプライト (64x64)
  function generateDustMoteSpriteTexture() {
    const N = 64;
    const c = makeCanvas(N, N);
    const ctx = c.getContext('2d');
    const rg = ctx.createRadialGradient(N * 0.5, N * 0.5, 0, N * 0.5, N * 0.5, N * 0.5);
    rg.addColorStop(0.0, 'rgba(255, 248, 232, 1.0)');
    rg.addColorStop(0.35, 'rgba(255, 242, 215, 0.52)');
    rg.addColorStop(1.0, 'rgba(255, 238, 205, 0.0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, N, N);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  // ホリゾント幕（cycMesh）：深い夜空 → 宵茜アンバー ＋ 布の縦継ぎ目 ＋ 下部ホリゾントライト照射
  function generateSkyGradientTexture() {
    const W = 1024;
    const H = 512;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(W, H);
    const d = img.data;

    const c0 = PALETTE.skyZenith;
    const c1 = oklch(0.19, 0.056, 266);
    const c2 = PALETTE.skyMid;
    const c3 = oklch(0.37, 0.088, 42);
    const c4 = PALETTE.skyHorizon;
    const stops = [
      { t: 0.00, c: c0 },
      { t: 0.48, c: c1 },
      { t: 0.72, c: c2 },
      { t: 0.88, c: c3 },
      { t: 1.00, c: c4 }
    ];

    for (let y = 0; y < H; y++) {
      const ty = y / (H - 1);
      let sA = stops[0], sB = stops[stops.length - 1];
      for (let k = 0; k < stops.length - 1; k++) {
        if (ty >= stops[k].t && ty <= stops[k + 1].t) {
          sA = stops[k];
          sB = stops[k + 1];
          break;
        }
      }
      const f = (ty - sA.t) / Math.max(0.0001, sB.t - sA.t);
      const baseR = sA.c.r + (sB.c.r - sA.c.r) * f;
      const baseG = sA.c.g + (sB.c.g - sA.c.g) * f;
      const baseB = sA.c.b + (sB.c.b - sA.c.b) * f;

      for (let x = 0; x < W; x++) {
        const u = x / W;
        let r = baseR;
        let g = baseG;
        let b = baseB;

        if (ty > 0.48) {
          const lampPos = (u * 9.0) % 1.0 - 0.5;
          const lampIdx = (u * 9.0) | 0;
          const dy = (1.0 - ty) * 2.1;
          const glow = Math.exp(-(lampPos * lampPos * 5.2 + dy * dy * 2.4));
          if ((lampIdx & 1) === 0) {
            r += 54 * glow; g += 34 * glow; b += 14 * glow;
          } else {
            r += 18 * glow; g += 28 * glow; b += 52 * glow;
          }
        }

        const seamDist = Math.abs(((u * 8.0) % 1.0) - 0.5);
        if (seamDist > 0.498) {
          r *= 0.95; g *= 0.95; b *= 0.96;
        }

        const p = (y * W + x) << 2;
        d[p] = clamp(r, 0, 245);
        d[p + 1] = clamp(g, 0, 245);
        d[p + 2] = clamp(b, 0, 245);
        d[p + 3] = 255;
      }
    }

    for (let i = 0; i < 64; i++) {
      const sx = Math.floor(hash2(i, 1, 991) * (W - 12)) + 6;
      const sy = Math.floor(hash2(i, 2, 991) * (H * 0.56)) + 6;
      const rad = 2 + Math.floor(hash2(i, 3, 991) * 3);
      for (let dy = -rad; dy <= rad; dy++) {
        for (let dx = -rad; dx <= rad; dx++) {
          const d2 = (dx * dx + dy * dy) / (rad * rad + 0.5);
          if (d2 <= 1.0) {
            const w = (1.0 - d2) * 0.46;
            const p = ((sy + dy) * W + (sx + dx)) << 2;
            d[p] = Math.min(250, d[p] + Math.round(255 * w));
            d[p + 1] = Math.min(246, d[p + 1] + Math.round(245 * w));
            d[p + 2] = Math.min(238, d[p + 2] + Math.round(218 * w));
          }
        }
      }
    }

    ctx.putImageData(img, 0, 0);
    return wrapCanvasTexture(c, true, 1, 1);
  }

  class RoomEnvironment extends THREE.Scene {
    constructor() {
      super();
      const boxGeo = new THREE.BoxGeometry(1, 1, 1);
      boxGeo.deleteAttribute('uv');

      const roomMat = new THREE.MeshStandardMaterial({
        side: THREE.BackSide,
        color: oklch(0.18, 0.036, 36).hex,
        roughness: 0.90,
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

      makeAreaPanel(PALETTE.spotWarm.hex, 3.5, -8.5, 8.8, 4.8, 4.5, 2.5, 0.2);
      makeAreaPanel(PALETTE.spotCool.hex, 2.9, 7.5, 8.5, 5.0, 4.5, 2.5, 0.2);
      makeAreaPanel(PALETTE.spotColor.hex, 2.7, 0.5, 9.6, -6.8, 5.5, 2.2, 0.2);
      makeAreaPanel(0xfff0d8, 1.8, -2.5, 10.6, 1.5, 8.5, 0.2, 5.5);
      // 床側バウンスは控えめに抑え、樹冠の下懐や台車下を白っぽく持ち上げすぎない
      makeAreaPanel(PALETTE.darkApronOakBase.hex, 0.48, 0.0, -9.8, 0.0, 16.0, 0.2, 14.0);
    }
  }

  function createProceduralMaterialLibrary() {
    const texSets = {
      stageWood: generateStageWoodTexture(1024),
      turntableWood: generateTurntableParquetTexture(1024),
      darkApronWood: generateDarkStainedOakTexture(512),
      sceneryArchWood: generateSceneryArchPaintedWoodTexture(1024),
      rawLauanWood: generateRawLauanWoodTexture(512),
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
      skinBisque: generateSkinBisqueTexture(512),
      craftCloth: generateCraftClothTwillTexture(512),
      satinSilk: generateSatinSilkTexture(512),
      brushedMetal: generateBrushedMetalTexture(512),
      goldFoilCraft: generateGoldFoilCraftTexture(512),
      brickWall: generateBrickMasonryTexture(512),
      opticalLensCoat: generateOpticalLensCoatTexture(512),
      waterStreamFilm: generateWaterStreamFilmTexture(512),

      contactShadowTex: generateSoftRadialShadowTexture(256, 2.2),
      rectShadowTex: generateRoundedRectShadowTexture(256),
      multiShadowTex: generateSoftRadialShadowTexture(256, 1.75),
      spotlightPoolTex: generateSpotlightPoolTexture(512),
      pinSpotHaloTex: generatePinSpotHaloTexture(256),
      dustMoteTex: generateDustMoteSpriteTexture(),
      skyGradTex: generateSkyGradientTexture()
    };

    const registry = [];

    function makeStdMat(name, texKey, opts) {
      const set = texSets[texKey];
      const o = Object.assign({}, opts || {});
      const nScale = o.normalScale || new THREE.Vector2(0.55, 0.55);
      delete o.normalScale;
      delete o.useNormalMap;
      delete o.bumpScale;

      const params = Object.assign(
        {
          name: name,
          map: set.map,
          normalMap: set.normalMap,
          normalScale: nScale,
          roughnessMap: set.roughnessMap,
          roughness: 1.0,
          metalness: 0.02
        },
        o
      );
      const mat = new THREE.MeshStandardMaterial(params);
      registry.push({
        name: name,
        texKey: texKey,
        hasMap: !!mat.map,
        hasNormal: !!mat.normalMap,
        hasRoughness: !!mat.roughnessMap
      });
      return mat;
    }

    // 1. 舞台床の非周期ワールド板変調マクロシェーダー
    // ワールド座標(x,z)から板番号 wPlank / セグメント番号 wSeg を算出し、板1枚ごとに明度 0.86〜1.12・赤緑色味・粗さ±0.09を非周期変調
    function applyStageFloorMacroShader(material) {
      material.onBeforeCompile = function (shader) {
        shader.vertexShader =
          'varying vec3 vStageWorldPos;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nvStageWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
          );
        shader.fragmentShader =
          'varying vec3 vStageWorldPos;\n' +
          shader.fragmentShader
            .replace(
              '#include <map_fragment>',
              [
                '#include <map_fragment>',
                'float wPlank = floor((vStageWorldPos.z + 16.0) / 0.4571428);',
                'float wSeg = floor((vStageWorldPos.x + 16.0) / 2.9 + fract(sin(wPlank * 91.7) * 43758.5) * 0.8);',
                'float bHash = fract(sin(wPlank * 127.1 + wSeg * 311.7) * 43758.5453);',
                'float bHash2 = fract(sin(wPlank * 269.5 + wSeg * 183.3) * 43758.5453);',
                'float boardLum = mix(0.86, 1.12, bHash);',
                'vec3 boardTint = vec3(1.0 + (bHash2 - 0.5) * 0.08, 1.0, 1.0 - (bHash2 - 0.5) * 0.07);',
                'float centerDist = length(vStageWorldPos.xz * vec2(0.13, 0.17));',
                'float stageVignette = clamp(1.04 - smoothstep(0.45, 1.18, centerDist) * 0.15, 0.88, 1.05);',
                'diffuseColor.rgb *= boardLum * stageVignette * boardTint;'
              ].join('\n')
            )
            .replace(
              '#include <roughnessmap_fragment>',
              [
                '#include <roughnessmap_fragment>',
                'float wPlankR = floor((vStageWorldPos.z + 16.0) / 0.4571428);',
                'float wSegR = floor((vStageWorldPos.x + 16.0) / 2.9 + fract(sin(wPlankR * 91.7) * 43758.5) * 0.8);',
                'float rHash = fract(sin(wPlankR * 419.2 + wSegR * 173.9) * 43758.5453);',
                'float scuffZone = exp(-dot(vStageWorldPos.xz - vec2(0.0, 1.1), vStageWorldPos.xz - vec2(0.0, 1.1)) * 0.08);',
                'roughnessFactor = clamp(roughnessFactor + (rHash - 0.5) * 0.18 + scuffZone * 0.06, 0.28, 0.84);'
              ].join('\n')
            );
      };
      material.customProgramCacheKey = function () {
        return 'stage-floor-macro-v4';
      };
      return material;
    }

    // 2. ベルベット幕・マントの異方性起毛リム＆深みシェーダー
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
              'float grazingVelvet = pow( 1.0 - ndvVelvet, 2.5 );',
              'float litEnergyV = clamp( dot( gl_FragColor.rgb, vec3(0.333) ) * 3.2, 0.05, 1.15 );',
              'float coreDepthVelvet = mix( 0.70, 1.05, smoothstep( 0.08, 0.76, ndvVelvet ) );',
              'gl_FragColor.rgb = gl_FragColor.rgb * coreDepthVelvet + uVelvetSheen * (grazingVelvet * 0.22 * litEnergyV);',
              '#include <dithering_fragment>'
            ].join('\n')
          );
      };
      material.customProgramCacheKey = function () {
        return 'velvet-depth-v4-' + sheenColorHex.toString(16);
      };
      return material;
    }

    // 3. 羊毛フェルト葉のソフト起毛リム散乱シェーダー
    // 暗部を潰さないよう softWrap を 0.04 に抑え、光が当たっている明部(lightGate = smoothstep(0.18, 0.65, feltLum))にのみ色系統別リムを乗せる
    function applyWoolFeltScatterShader(material, rimColorHex, cacheTag) {
      const rimCol = new THREE.Color(rimColorHex);
      material.onBeforeCompile = function (shader) {
        shader.uniforms.uFeltRim = { value: rimCol };
        shader.fragmentShader =
          'uniform vec3 uFeltRim;\n' +
          shader.fragmentShader.replace(
            '#include <dithering_fragment>',
            [
              'vec3 vViewDirFelt = normalize( vViewPosition );',
              'float ndvFelt = clamp( abs( dot( normal, vViewDirFelt ) ), 0.0, 1.0 );',
              'float feltRim = pow( 1.0 - ndvFelt, 2.3 ) * 0.15;',
              'float feltLum = dot( gl_FragColor.rgb, vec3( 0.299, 0.587, 0.114 ) );',
              'float softWrap = smoothstep( 0.02, 0.24, feltLum ) * ( 1.0 - smoothstep( 0.24, 0.65, feltLum ) );',
              'float lightGate = smoothstep( 0.18, 0.65, feltLum );',
              'gl_FragColor.rgb += gl_FragColor.rgb * ( softWrap * 0.04 ) + uFeltRim * ( feltRim * lightGate );',
              '#include <dithering_fragment>'
            ].join('\n')
          );
      };
      material.customProgramCacheKey = function () {
        return 'wool-felt-scatter-v4-' + cacheTag;
      };
      return material;
    }

    // 4. 子ども・王子の肌サブサーフェス風ラップ拡散シェーダー
    function applySkinSubsurfaceShader(material, cacheTag) {
      const sssCol = new THREE.Color(oklch(0.66, 0.135, 24).hex);
      material.onBeforeCompile = function (shader) {
        shader.uniforms.uSkinSSS = { value: sssCol };
        shader.fragmentShader =
          'uniform vec3 uSkinSSS;\n' +
          shader.fragmentShader.replace(
            '#include <dithering_fragment>',
            [
              'vec3 vViewDirSkin = normalize( vViewPosition );',
              'float ndvSkin = clamp( abs( dot( normal, vViewDirSkin ) ), 0.0, 1.0 );',
              'float skinLum = dot( gl_FragColor.rgb, vec3( 0.299, 0.587, 0.114 ) );',
              'float terminator = smoothstep( 0.015, 0.22, skinLum ) * ( 1.0 - smoothstep( 0.26, 0.72, skinLum ) );',
              'float skinRim = pow( 1.0 - ndvSkin, 2.1 ) * 0.055 * clamp( skinLum * 2.6, 0.0, 1.0 );',
              'gl_FragColor.rgb += uSkinSSS * ( terminator * 0.15 + skinRim );',
              '#include <dithering_fragment>'
            ].join('\n')
          );
      };
      material.customProgramCacheKey = function () {
        return 'skin-sss-v4-' + cacheTag;
      };
      return material;
    }

    const sunFeltRimHex = oklch(0.78, 0.160, 102).hex;
    const warmFeltRimHex = oklch(0.73, 0.150, 124).hex;
    const coolFeltRimHex = oklch(0.58, 0.120, 148).hex;
    const deepFeltRimHex = oklch(0.42, 0.088, 162).hex;
    const petalFeltRimHex = oklch(0.78, 0.135, 14).hex;

    const mats = {
      stageFloor: applyStageFloorMacroShader(
        makeStdMat('mat_stage_floor_varnished_wood', 'stageWood', {
          color: 0xffffff,
          roughness: 1.0,
          metalness: 0.03,
          normalScale: new THREE.Vector2(0.58, 0.58),
          envMapIntensity: 0.96
        })
      ),
      turntableDeck: makeStdMat('mat_turntable_deck_wood', 'turntableWood', {
        color: 0xffffff,
        roughness: 1.0,
        metalness: 0.03,
        normalScale: new THREE.Vector2(0.48, 0.48),
        envMapIntensity: 0.90
      }),
      darkApronTrim: makeStdMat('mat_stage_apron_dark_wood', 'darkApronWood', {
        color: 0xffffff,
        roughness: 1.0,
        metalness: 0.02,
        normalScale: new THREE.Vector2(0.42, 0.42),
        envMapIntensity: 0.65
      }),
      backdropDividerWood: makeStdMat('mat_turntable_divider_panel', 'sceneryArchWood', {
        color: 0xffffff,
        roughness: 1.0,
        metalness: 0.01,
        normalScale: new THREE.Vector2(0.65, 0.65),
        envMapIntensity: 0.48
      }),
      rawLauanFrameWood: makeStdMat('mat_scenery_back_lauan_wood', 'rawLauanWood', {
        color: 0xffffff,
        roughness: 1.0,
        metalness: 0.01,
        normalScale: new THREE.Vector2(0.52, 0.52),
        envMapIntensity: 0.45
      }),
      velvetCurtain: applyVelvetDepthShader(
        makeStdMat('mat_velvet_stage_curtain', 'velvetCurtain', {
          color: 0xffffff,
          roughness: 1.0,
          metalness: 0.02,
          normalScale: new THREE.Vector2(1.0, 0.85),
          side: THREE.DoubleSide,
          envMapIntensity: 0.55
        }),
        PALETTE.velvetSheen.hex
      ),
      princeCape: applyVelvetDepthShader(
        makeStdMat('mat_prince_velvet_cape', 'velvetCurtain', {
          color: 0xffdfe4,
          roughness: 1.0,
          metalness: 0.03,
          normalScale: new THREE.Vector2(0.75, 0.75),
          side: THREE.DoubleSide,
          envMapIntensity: 0.60
        }),
        PALETTE.spotColor.hex
      ),

      // 段ボール幹 3色バリエーション ＋ 我が子ハニークラフト ＋ 顔出し穴内側影
      treeTrunkCardboard: makeStdMat('mat_tree_trunk_cardboard', 'cardboardBark', {
        color: 0xffffff,
        roughness: 1.0,
        metalness: 0.01,
        normalScale: new THREE.Vector2(0.88, 0.88),
        envMapIntensity: 0.34
      }),
      treeTrunkCardboardOchre: makeStdMat('mat_tree_trunk_cardboard_ochre', 'cardboardBark', {
        color: PALETTE.cardboardOchreTint.hex,
        roughness: 1.0,
        metalness: 0.01,
        normalScale: new THREE.Vector2(0.88, 0.88),
        envMapIntensity: 0.34
      }),
      treeTrunkCardboardRusset: makeStdMat('mat_tree_trunk_cardboard_russet', 'cardboardBark', {
        color: PALETTE.cardboardRussetTint.hex,
        roughness: 1.0,
        metalness: 0.01,
        normalScale: new THREE.Vector2(0.88, 0.88),
        envMapIntensity: 0.34
      }),
      ourTreeTrunkCardboard: makeStdMat('mat_our_child_trunk_cardboard', 'cardboardBark', {
        color: PALETTE.cardboardHoneyTint.hex,
        roughness: 1.0,
        metalness: 0.01,
        normalScale: new THREE.Vector2(0.88, 0.88),
        envMapIntensity: 0.38
      }),
      cardboardHoleInterior: makeStdMat('mat_cardboard_cutout_interior', 'cardboardBark', {
        color: PALETTE.cardboardShadowInner.hex,
        roughness: 1.0,
        metalness: 0.0,
        normalScale: new THREE.Vector2(0.55, 0.55),
        side: THREE.DoubleSide,
        envMapIntensity: 0.12
      }),
      stumpVertexWoodMat: makeStdMat('mat_prop_stump_bark_wood', 'cardboardBark', {
        color: 0xffffff,
        vertexColors: true,
        roughness: 1.0,
        metalness: 0.01,
        normalScale: new THREE.Vector2(0.80, 0.80),
        envMapIntensity: 0.35
      }),

      // 羊毛フェルト・色画用紙葉の9段階マテリアル（黄色み若葉〜オリーブ〜深青緑コア影まで色相・リム色を分離）
      feltFoliageSunYellow: applyWoolFeltScatterShader(
        makeStdMat('mat_tree_felt_foliage_sun_yellow', 'woolFelt', {
          color: PALETTE.feltLeafSunYellow.hex,
          roughness: 1.0,
          metalness: 0.0,
          normalScale: new THREE.Vector2(0.85, 0.85),
          envMapIntensity: 0.34
        }),
        sunFeltRimHex,
        'sunyellow'
      ),
      feltFoliageChartreuse: applyWoolFeltScatterShader(
        makeStdMat('mat_tree_felt_foliage_chartreuse', 'woolFelt', {
          color: PALETTE.feltLeafChartreuse.hex,
          roughness: 1.0,
          metalness: 0.0,
          normalScale: new THREE.Vector2(0.85, 0.85),
          envMapIntensity: 0.33
        }),
        sunFeltRimHex,
        'chartreuse'
      ),
      feltFoliageAmberOlive: applyWoolFeltScatterShader(
        makeStdMat('mat_tree_felt_foliage_amber_olive', 'woolFelt', {
          color: PALETTE.feltLeafAmberOlive.hex,
          roughness: 1.0,
          metalness: 0.0,
          normalScale: new THREE.Vector2(0.85, 0.85),
          envMapIntensity: 0.30
        }),
        sunFeltRimHex,
        'amberolive'
      ),
      feltFoliageOurChild: applyWoolFeltScatterShader(
        makeStdMat('mat_our_child_felt_foliage', 'woolFelt', {
          color: PALETTE.feltLeafOurChild.hex,
          roughness: 1.0,
          metalness: 0.0,
          normalScale: new THREE.Vector2(0.85, 0.85),
          envMapIntensity: 0.35
        }),
        sunFeltRimHex,
        'our'
      ),
      feltFoliageBright: applyWoolFeltScatterShader(
        makeStdMat('mat_tree_felt_foliage_bright', 'woolFelt', {
          color: PALETTE.feltLeafBright.hex,
          roughness: 1.0,
          metalness: 0.0,
          normalScale: new THREE.Vector2(0.85, 0.85),
          envMapIntensity: 0.32
        }),
        warmFeltRimHex,
        'bright'
      ),
      feltFoliageMain: applyWoolFeltScatterShader(
        makeStdMat('mat_tree_felt_foliage', 'woolFelt', {
          color: PALETTE.feltLeafMid.hex,
          roughness: 1.0,
          metalness: 0.0,
          normalScale: new THREE.Vector2(0.85, 0.85),
          envMapIntensity: 0.28
        }),
        coolFeltRimHex,
        'mid'
      ),
      feltFoliageOlive: applyWoolFeltScatterShader(
        makeStdMat('mat_tree_felt_foliage_olive', 'woolFelt', {
          color: PALETTE.feltLeafOlive.hex,
          roughness: 1.0,
          metalness: 0.0,
          normalScale: new THREE.Vector2(0.85, 0.85),
          envMapIntensity: 0.28
        }),
        warmFeltRimHex,
        'olive'
      ),
      feltFoliageMoss: applyWoolFeltScatterShader(
        makeStdMat('mat_tree_felt_foliage_moss', 'woolFelt', {
          color: PALETTE.feltLeafMoss.hex,
          roughness: 1.0,
          metalness: 0.0,
          normalScale: new THREE.Vector2(0.85, 0.85),
          envMapIntensity: 0.25
        }),
        coolFeltRimHex,
        'moss'
      ),
      feltFoliageShadow: applyWoolFeltScatterShader(
        makeStdMat('mat_tree_felt_foliage_shadow', 'woolFelt', {
          color: PALETTE.feltLeafDeepShade.hex,
          roughness: 1.0,
          metalness: 0.0,
          normalScale: new THREE.Vector2(0.85, 0.85),
          envMapIntensity: 0.20
        }),
        deepFeltRimHex,
        'deepshade'
      ),
      feltFoliageDeepShade: applyWoolFeltScatterShader(
        makeStdMat('mat_tree_felt_foliage_deep_shade', 'woolFelt', {
          color: PALETTE.feltLeafDeepShade.hex,
          roughness: 1.0,
          metalness: 0.0,
          normalScale: new THREE.Vector2(0.85, 0.85),
          envMapIntensity: 0.18
        }),
        deepFeltRimHex,
        'deepshade2'
      ),
      feltFoliagePineCore: applyWoolFeltScatterShader(
        makeStdMat('mat_tree_felt_foliage_pine_core', 'woolFelt', {
          color: PALETTE.feltLeafPineCore.hex,
          roughness: 1.0,
          metalness: 0.0,
          normalScale: new THREE.Vector2(0.85, 0.85),
          envMapIntensity: 0.14
        }),
        deepFeltRimHex,
        'pinecore'
      ),
      feltPropBushes: applyWoolFeltScatterShader(
        makeStdMat('mat_instanced_prop_bushes_felt', 'woolFelt', {
          color: 0xffffff,
          vertexColors: true,
          roughness: 1.0,
          metalness: 0.0,
          normalScale: new THREE.Vector2(0.82, 0.82),
          envMapIntensity: 0.28
        }),
        coolFeltRimHex,
        'instbush'
      ),
      feltInstancedLeafMat: applyWoolFeltScatterShader(
        makeStdMat('mat_instanced_leaf_clusters_felt', 'woolFelt', {
          color: 0xffffff,
          roughness: 1.0,
          metalness: 0.0,
          normalScale: new THREE.Vector2(0.82, 0.82),
          side: THREE.DoubleSide,
          envMapIntensity: 0.30
        }),
        sunFeltRimHex,
        'instleaf'
      ),
      ourFlowerPetalMat: applyWoolFeltScatterShader(
        makeStdMat('mat_our_child_flower_petal_felt', 'woolFelt', {
          color: PALETTE.ourFlowerPetal.hex,
          emissive: PALETTE.ourFlowerPetal.hex,
          emissiveIntensity: 0.08,
          roughness: 1.0,
          metalness: 0.01,
          normalScale: new THREE.Vector2(0.60, 0.60),
          envMapIntensity: 0.42
        }),
        petalFeltRimHex,
        'petal'
      ),
      ourFlowerCenterMat: makeStdMat('mat_our_child_flower_center_felt', 'woolFelt', {
        color: PALETTE.ourFlowerCenter.hex,
        emissive: PALETTE.ourFlowerCenter.hex,
        emissiveIntensity: 0.10,
        roughness: 1.0,
        metalness: 0.02,
        normalScale: new THREE.Vector2(0.65, 0.65),
        envMapIntensity: 0.45
      }),
      craftAccentRedFelt: makeStdMat('mat_craft_ornament_red_felt', 'woolFelt', {
        color: oklch(0.56, 0.175, 24).hex,
        roughness: 1.0,
        metalness: 0.0,
        normalScale: new THREE.Vector2(0.65, 0.65)
      }),
      craftAccentBlueFelt: makeStdMat('mat_craft_ornament_blue_felt', 'woolFelt', {
        color: oklch(0.58, 0.135, 236).hex,
        roughness: 1.0,
        metalness: 0.0,
        normalScale: new THREE.Vector2(0.65, 0.65)
      }),
      cattailHeadFeltMat: makeStdMat('mat_brook_cattail_brown_felt', 'woolFelt', {
        color: PALETTE.cattailBrown.hex,
        roughness: 1.0,
        metalness: 0.0,
        normalScale: new THREE.Vector2(0.75, 0.75),
        envMapIntensity: 0.22
      }),
      waterFoamRibbonMat: makeStdMat('mat_brook_foam_felt_ribbon', 'woolFelt', {
        color: oklch(0.83, 0.028, 215).hex,
        roughness: 0.80,
        metalness: 0.05,
        normalScale: new THREE.Vector2(0.45, 0.45),
        envMapIntensity: 0.65
      }),
      craftTapeYellowMat: makeStdMat('mat_stage_spike_tape_yellow', 'skinBisque', {
        color: oklch(0.79, 0.145, 86).hex,
        roughness: 0.85,
        metalness: 0.02,
        normalScale: new THREE.Vector2(0.15, 0.15)
      }),
      craftTapePinkMat: makeStdMat('mat_stage_spike_tape_pink', 'skinBisque', {
        color: oklch(0.71, 0.165, 10).hex,
        roughness: 0.85,
        metalness: 0.02,
        normalScale: new THREE.Vector2(0.15, 0.15)
      }),

      // 金属系
      brushedBrass: makeStdMat('mat_brushed_brass_hardware', 'brushedMetal', {
        color: PALETTE.brassBright.hex,
        roughness: 1.0,
        metalness: 0.78,
        normalScale: new THREE.Vector2(0.42, 0.42),
        envMapIntensity: 1.25
      }),
      princeCrownFoil: makeStdMat('mat_prince_gold_foil_crown', 'goldFoilCraft', {
        color: PALETTE.princeCrownGold.hex,
        emissive: PALETTE.princeCrownGold.hex,
        emissiveIntensity: 0.05,
        roughness: 1.0,
        metalness: 0.86,
        normalScale: new THREE.Vector2(0.48, 0.48),
        envMapIntensity: 1.55
      }),
      curtainGoldFringeMat: makeStdMat('mat_curtain_gold_bullion_fringe', 'goldFoilCraft', {
        color: PALETTE.curtainGoldTrim.hex,
        roughness: 1.0,
        metalness: 0.76,
        normalScale: new THREE.Vector2(0.55, 0.55),
        envMapIntensity: 1.35
      }),
      darkSteelRigging: makeStdMat('mat_dark_steel_rigging_tripod', 'brushedMetal', {
        color: PALETTE.steelDark.hex,
        roughness: 1.0,
        metalness: 0.78,
        normalScale: new THREE.Vector2(0.40, 0.40),
        envMapIntensity: 1.05
      }),
      musicNoteGold: makeStdMat('mat_singing_music_notes_brass', 'goldFoilCraft', {
        color: PALETTE.ourFlowerCenter.hex,
        emissive: PALETTE.spotWarm.hex,
        emissiveIntensity: 0.28,
        roughness: 1.0,
        metalness: 0.78,
        normalScale: new THREE.Vector2(0.35, 0.35),
        envMapIntensity: 1.35
      }),
      footlightBulbGlow: makeStdMat('mat_apron_footlight_filament', 'opticalLensCoat', {
        color: 0xffe6b8,
        emissive: PALETTE.spotWarm.hex,
        emissiveIntensity: 1.45,
        roughness: 1.0,
        metalness: 0.05,
        normalScale: new THREE.Vector2(0.10, 0.10)
      }),

      // 建築壁・背景書き割り・大樹袖パネル・太鼓橋朱塗り欄干
      prosceniumBrickWall: makeStdMat('mat_auditorium_brick_wall', 'brickWall', {
        color: 0xffffff,
        roughness: 1.0,
        metalness: 0.02,
        normalScale: new THREE.Vector2(0.75, 0.75),
        envMapIntensity: 0.38
      }),
      groundRowPineMat: makeStdMat('mat_upstage_ground_row_pine', 'rawLauanWood', {
        color: PALETTE.groundRowPine.hex,
        roughness: 1.0,
        metalness: 0.01,
        normalScale: new THREE.Vector2(0.45, 0.45),
        envMapIntensity: 0.25
      }),
      groundRowMountainMat: makeStdMat('mat_upstage_ground_row_mountain', 'rawLauanWood', {
        color: PALETTE.groundRowMountain.hex,
        emissive: oklch(0.24, 0.055, 58).hex,
        emissiveIntensity: 0.14,
        roughness: 1.0,
        metalness: 0.01,
        normalScale: new THREE.Vector2(0.35, 0.35),
        envMapIntensity: 0.20
      }),
      wingTreeFlatTrunkMat: makeStdMat('mat_wing_scenery_tree_trunk_wood', 'rawLauanWood', {
        color: PALETTE.wingFlatBark.hex,
        roughness: 1.0,
        metalness: 0.01,
        normalScale: new THREE.Vector2(0.55, 0.55),
        envMapIntensity: 0.28
      }),
      wingTreeFlatFoliageMat: applyWoolFeltScatterShader(
        makeStdMat('mat_wing_scenery_tree_foliage_felt', 'woolFelt', {
          color: PALETTE.wingFlatFoliage.hex,
          roughness: 1.0,
          metalness: 0.0,
          normalScale: new THREE.Vector2(0.75, 0.75),
          envMapIntensity: 0.22
        }),
        coolFeltRimHex,
        'wingfoliage'
      ),
      bridgeVermilionWoodMat: makeStdMat('mat_brook_bridge_vermilion_wood', 'rawLauanWood', {
        color: PALETTE.bridgeVermilion.hex,
        roughness: 0.82,
        metalness: 0.03,
        normalScale: new THREE.Vector2(0.40, 0.40),
        envMapIntensity: 0.62
      }),
      wingMaskingBlackMat: makeStdMat('mat_stage_wing_black_masking', 'craftCloth', {
        color: PALETTE.maskingBlack.hex,
        roughness: 1.0,
        metalness: 0.0,
        normalScale: new THREE.Vector2(0.45, 0.45),
        side: THREE.DoubleSide,
        envMapIntensity: 0.12
      }),

      // 肌3トーン・顔・歯・舌・髪マテリアル群
      childSkinBisqueFair: applySkinSubsurfaceShader(
        makeStdMat('mat_child_skin_craft_bisque_fair', 'skinBisque', {
          color: PALETTE.skinBisqueFair.hex,
          roughness: 1.0,
          metalness: 0.01,
          normalScale: new THREE.Vector2(0.18, 0.18),
          envMapIntensity: 0.42
        }),
        'fair'
      ),
      childSkinBisque: applySkinSubsurfaceShader(
        makeStdMat('mat_child_skin_craft_bisque', 'skinBisque', {
          color: PALETTE.skinBisque.hex,
          roughness: 1.0,
          metalness: 0.01,
          normalScale: new THREE.Vector2(0.18, 0.18),
          envMapIntensity: 0.42
        }),
        'base'
      ),
      childSkinBisqueTan: applySkinSubsurfaceShader(
        makeStdMat('mat_child_skin_craft_bisque_tan', 'skinBisque', {
          color: PALETTE.skinBisqueTan.hex,
          roughness: 1.0,
          metalness: 0.01,
          normalScale: new THREE.Vector2(0.18, 0.18),
          envMapIntensity: 0.42
        }),
        'tan'
      ),
      childCheekRose: applySkinSubsurfaceShader(
        makeStdMat('mat_child_rosy_cheek', 'skinBisque', {
          color: PALETTE.cheekRose.hex,
          roughness: 1.0,
          metalness: 0.01,
          normalScale: new THREE.Vector2(0.14, 0.14),
          envMapIntensity: 0.38
        }),
        'cheek'
      ),
      characterLipRose: makeStdMat('mat_character_lip_rose', 'skinBisque', {
        color: PALETTE.lipRose.hex,
        roughness: 0.80,
        metalness: 0.02,
        normalScale: new THREE.Vector2(0.15, 0.15)
      }),
      characterMouthCavity: makeStdMat('mat_character_mouth_cavity', 'skinBisque', {
        color: PALETTE.mouthCavity.hex,
        roughness: 1.0,
        metalness: 0.0,
        normalScale: new THREE.Vector2(0.10, 0.10),
        envMapIntensity: 0.06
      }),
      characterToothIvory: makeStdMat('mat_character_tooth_ivory', 'opticalLensCoat', {
        color: PALETTE.toothIvory.hex,
        roughness: 1.0,
        metalness: 0.02,
        normalScale: new THREE.Vector2(0.05, 0.05),
        envMapIntensity: 0.75
      }),
      characterTongueCoral: makeStdMat('mat_character_tongue_coral', 'skinBisque', {
        color: PALETTE.tongueCoral.hex,
        roughness: 0.76,
        metalness: 0.02,
        normalScale: new THREE.Vector2(0.14, 0.14),
        envMapIntensity: 0.35
      }),
      eyeScleraIvory: makeStdMat('mat_character_eye_sclera', 'opticalLensCoat', {
        color: PALETTE.eyeSclera.hex,
        roughness: 1.0,
        metalness: 0.02,
        normalScale: new THREE.Vector2(0.06, 0.06),
        envMapIntensity: 0.95
      }),
      eyeDarkGloss: makeStdMat('mat_character_eye_enamel', 'opticalLensCoat', {
        color: 0x231920,
        roughness: 1.0,
        metalness: 0.08,
        normalScale: new THREE.Vector2(0.08, 0.08),
        envMapIntensity: 1.55
      }),
      eyeCatchlightWhite: new THREE.MeshBasicMaterial({
        name: 'fx_eye_catchlight_spec',
        color: 0xfffaf2
      }),

      hairSoftBlackMat: makeStdMat('mat_child_hair_soft_black', 'woolFelt', {
        color: PALETTE.hairSoftBlack.hex,
        roughness: 0.86,
        metalness: 0.03,
        normalScale: new THREE.Vector2(0.45, 0.45),
        envMapIntensity: 0.55
      }),
      hairDarkUmberMat: makeStdMat('mat_child_hair_dark_umber', 'woolFelt', {
        color: PALETTE.hairDarkUmber.hex,
        roughness: 0.85,
        metalness: 0.03,
        normalScale: new THREE.Vector2(0.45, 0.45),
        envMapIntensity: 0.58
      }),
      hairChestnutMat: makeStdMat('mat_child_hair_chestnut', 'woolFelt', {
        color: PALETTE.hairChestnut.hex,
        roughness: 0.84,
        metalness: 0.04,
        normalScale: new THREE.Vector2(0.45, 0.45),
        envMapIntensity: 0.62
      }),
      hairGoldenBrownMat: makeStdMat('mat_child_hair_golden_brown', 'woolFelt', {
        color: PALETTE.hairGoldenBrown.hex,
        roughness: 0.82,
        metalness: 0.04,
        normalScale: new THREE.Vector2(0.45, 0.45),
        envMapIntensity: 0.65
      }),

      // 王子の多層衣装マテリアル（ジャケット3色・金糸ベスト・カボチャパンツ濃色3色・半艶シルクサッシュ3色）
      princeTunic1: makeStdMat('mat_prince_1_sapphire_tunic', 'craftCloth', {
        color: PALETTE.prince1Tunic.hex,
        roughness: 1.0,
        metalness: 0.04,
        normalScale: new THREE.Vector2(0.55, 0.55),
        envMapIntensity: 0.52
      }),
      princeTunic2: makeStdMat('mat_prince_2_emerald_tunic', 'craftCloth', {
        color: PALETTE.prince2Tunic.hex,
        roughness: 1.0,
        metalness: 0.04,
        normalScale: new THREE.Vector2(0.55, 0.55),
        envMapIntensity: 0.52
      }),
      princeTunic3: makeStdMat('mat_prince_3_magenta_tunic', 'craftCloth', {
        color: PALETTE.prince3Tunic.hex,
        roughness: 1.0,
        metalness: 0.04,
        normalScale: new THREE.Vector2(0.55, 0.55),
        envMapIntensity: 0.52
      }),
      princeVestMat: makeStdMat('mat_prince_vest_cream_gold_brocade', 'satinSilk', {
        color: PALETTE.princeVestCreamGold.hex,
        roughness: 1.0,
        metalness: 0.08,
        normalScale: new THREE.Vector2(0.42, 0.42),
        envMapIntensity: 0.88
      }),
      princeBreeches1: makeStdMat('mat_prince_1_navy_breeches', 'craftCloth', {
        color: PALETTE.princeBreeches1.hex,
        roughness: 1.0,
        metalness: 0.02,
        normalScale: new THREE.Vector2(0.58, 0.58),
        envMapIntensity: 0.36
      }),
      princeBreeches2: makeStdMat('mat_prince_2_forest_breeches', 'craftCloth', {
        color: PALETTE.princeBreeches2.hex,
        roughness: 1.0,
        metalness: 0.02,
        normalScale: new THREE.Vector2(0.58, 0.58),
        envMapIntensity: 0.36
      }),
      princeBreeches3: makeStdMat('mat_prince_3_plum_breeches', 'craftCloth', {
        color: PALETTE.princeBreeches3.hex,
        roughness: 1.0,
        metalness: 0.02,
        normalScale: new THREE.Vector2(0.58, 0.58),
        envMapIntensity: 0.36
      }),
      princeSatinSash1: makeStdMat('mat_prince_satin_sash_crimson', 'satinSilk', {
        color: PALETTE.princeSashCrimson.hex,
        roughness: 1.0,
        metalness: 0.08,
        normalScale: new THREE.Vector2(0.38, 0.38),
        envMapIntensity: 1.18
      }),
      princeSatinSash2: makeStdMat('mat_prince_satin_sash_gold', 'satinSilk', {
        color: PALETTE.princeSashGold.hex,
        roughness: 1.0,
        metalness: 0.12,
        normalScale: new THREE.Vector2(0.38, 0.38),
        envMapIntensity: 1.24
      }),
      princeSatinSash3: makeStdMat('mat_prince_satin_sash_royal', 'satinSilk', {
        color: PALETTE.princeSashRoyal.hex,
        roughness: 1.0,
        metalness: 0.08,
        normalScale: new THREE.Vector2(0.38, 0.38),
        envMapIntensity: 1.18
      }),
      princeWhiteCloth: makeStdMat('mat_prince_ruffle_glove_cloth', 'craftCloth', {
        color: PALETTE.princeGloveWhite.hex,
        roughness: 1.0,
        metalness: 0.01,
        normalScale: new THREE.Vector2(0.50, 0.50),
        side: THREE.DoubleSide,
        envMapIntensity: 0.42
      }),
      princeTightsMat: makeStdMat('mat_prince_cream_tights_cloth', 'craftCloth', {
        color: PALETTE.princeTightsCream.hex,
        roughness: 1.0,
        metalness: 0.01,
        normalScale: new THREE.Vector2(0.45, 0.45),
        envMapIntensity: 0.38
      }),
      princeBootLeatherMat: makeStdMat('mat_prince_leather_boots', 'darkApronWood', {
        color: 0xd8c3b0,
        roughness: 0.86,
        metalness: 0.05,
        normalScale: new THREE.Vector2(0.32, 0.32),
        envMapIntensity: 0.78
      }),
      crownGemSapphire: makeStdMat('mat_crown_cabochon_sapphire', 'opticalLensCoat', {
        color: PALETTE.gemSapphire.hex,
        emissive: PALETTE.gemSapphire.hex,
        emissiveIntensity: 0.16,
        roughness: 1.0,
        metalness: 0.15,
        normalScale: new THREE.Vector2(0.10, 0.10),
        envMapIntensity: 2.2
      }),
      crownGemEmerald: makeStdMat('mat_crown_cabochon_emerald', 'opticalLensCoat', {
        color: PALETTE.gemEmerald.hex,
        emissive: PALETTE.gemEmerald.hex,
        emissiveIntensity: 0.16,
        roughness: 1.0,
        metalness: 0.15,
        normalScale: new THREE.Vector2(0.10, 0.10),
        envMapIntensity: 2.2
      }),
      crownGemRuby: makeStdMat('mat_crown_cabochon_ruby', 'opticalLensCoat', {
        color: PALETTE.gemRuby.hex,
        emissive: PALETTE.gemRuby.hex,
        emissiveIntensity: 0.16,
        roughness: 1.0,
        metalness: 0.15,
        normalScale: new THREE.Vector2(0.10, 0.10),
        envMapIntensity: 2.2
      }),

      sandbagBurlapMat: makeStdMat('mat_scenery_sandbag_burlap', 'craftCloth', {
        color: PALETTE.sandbagBurlap.hex,
        roughness: 1.0,
        metalness: 0.0,
        normalScale: new THREE.Vector2(0.75, 0.75),
        envMapIntensity: 0.25
      }),
      audienceSeatUpholstery: makeStdMat('mat_audience_seat_upholstery', 'craftCloth', {
        color: 0xffffff,
        vertexColors: true,
        roughness: 1.0,
        metalness: 0.02,
        normalScale: new THREE.Vector2(0.55, 0.55),
        envMapIntensity: 0.35
      }),
      audienceParentSilhouette: makeStdMat('mat_audience_parent_cloth', 'craftCloth', {
        color: 0xffffff,
        vertexColors: true,
        roughness: 1.0,
        metalness: 0.02,
        normalScale: new THREE.Vector2(0.50, 0.50),
        envMapIntensity: 0.30
      }),
      kurokoTeacherCloth: makeStdMat('mat_kuroko_teacher_garment', 'craftCloth', {
        color: PALETTE.kurokoCloth.hex,
        roughness: 1.0,
        metalness: 0.01,
        normalScale: new THREE.Vector2(0.55, 0.55),
        envMapIntensity: 0.25
      }),
      cameraOpticalLens: makeStdMat('mat_camera_optical_lens_glass', 'opticalLensCoat', {
        color: 0x8ad2fc,
        roughness: 1.0,
        metalness: 0.18,
        normalScale: new THREE.Vector2(0.08, 0.08),
        envMapIntensity: 2.35
      }),

      // 小川の2層構造マテリアル（半透明高反射水面・頂点カラー掘り込み川底・土手・3トーン川石）
      stageBrookWaterProp: makeStdMat('mat_stage_brook_water_prop', 'waterStreamFilm', {
        color: 0xffffff,
        emissive: oklch(0.36, 0.092, 226).hex,
        emissiveIntensity: 0.22,
        transparent: true,
        opacity: 0.84,
        roughness: 1.0,
        metalness: 0.10,
        normalScale: new THREE.Vector2(0.88, 0.88),
        envMapIntensity: 2.65
      }),
      brookBedTroughMat: makeStdMat('mat_stage_brook_bed_painted_wood', 'rawLauanWood', {
        color: 0xffffff,
        vertexColors: true,
        roughness: 1.0,
        metalness: 0.01,
        normalScale: new THREE.Vector2(0.48, 0.48),
        envMapIntensity: 0.22
      }),
      brookBankEarthMat: makeStdMat('mat_stage_brook_bank_earth_wood', 'darkApronWood', {
        color: PALETTE.brookBankEarth.hex,
        roughness: 1.0,
        metalness: 0.02,
        normalScale: new THREE.Vector2(0.55, 0.55),
        envMapIntensity: 0.35
      }),
      brookPebbleStoneMat: makeStdMat('mat_brook_border_pebble_stone', 'brickWall', {
        color: 0xffffff,
        vertexColors: true,
        roughness: 1.0,
        metalness: 0.02,
        normalScale: new THREE.Vector2(0.55, 0.55),
        envMapIntensity: 0.38
      }),
      casterRubberBlackMat: makeStdMat('mat_dolly_caster_rubber', 'darkApronWood', {
        color: oklch(0.20, 0.010, 260).hex,
        roughness: 1.0,
        metalness: 0.04,
        normalScale: new THREE.Vector2(0.25, 0.25),
        envMapIntensity: 0.35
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
