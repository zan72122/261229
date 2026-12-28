/* ============================================================================
 * palette-and-textures.js
 * OKLCH二分探索ガマットマッピング・PMREM用RoomEnvironment・
 * Sobel接空間法線マップ(normalMap)＋物理目標値直出力roughnessMap＋アルベドmapの
 * Canvas2DプロシージャルPBRテクスチャライブラリ（1024x1024 / 512x512）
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
    // 実在の布・塗料アルベドが単一RGBチャネル反射率0%（R=0/G=0の色潰れ）にならない物理色域マージン
    const minLin = L > 0.12 ? 0.0085 : 0.0;
    const maxLin = 0.985;
    return (
      rgb[0] >= minLin && rgb[0] <= maxLin &&
      rgb[1] >= minLin && rgb[1] <= maxLin &&
      rgb[2] >= minLin && rgb[2] <= maxLin
    );
  }

  // OKLCH (L: 0..0.84拡散上限推奨, C: 0..0.4, hDeg: 0..360)
  // 線形sRGB [0,1] を外れた場合、L と hDeg を固定したまま彩度 C を [0, C] で12回二分探索してガマット内に収める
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

    // 5系統の羊毛フェルトグリーン（明度 L <= 0.72）
    feltLeafBright: oklch(0.63, 0.148, 136),
    feltLeafMid: oklch(0.51, 0.138, 145),
    feltLeafShadow: oklch(0.36, 0.098, 152),
    feltLeafMoss: oklch(0.47, 0.118, 160),
    feltLeafOlive: oklch(0.55, 0.122, 122),
    feltOurLeaf: oklch(0.66, 0.156, 132),

    ourFlowerPetal: oklch(0.72, 0.175, 10),
    ourFlowerCenter: oklch(0.82, 0.155, 84),

    prince1Tunic: oklch(0.47, 0.148, 258),
    prince2Tunic: oklch(0.48, 0.135, 166),
    prince3Tunic: oklch(0.46, 0.155, 326),
    princeCape: oklch(0.42, 0.158, 23),
    princeCrownGold: oklch(0.79, 0.152, 83),
    princeTightsCream: oklch(0.82, 0.028, 82),
    princeGloveWhite: oklch(0.84, 0.014, 85),
    princeBootLeather: oklch(0.29, 0.046, 48),

    skinBisque: oklch(0.80, 0.064, 58),
    cheekRose: oklch(0.68, 0.148, 19),
    lipRose: oklch(0.57, 0.142, 18),
    mouthCavity: oklch(0.21, 0.055, 16),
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

    parentOutfit1: oklch(0.23, 0.036, 262), // 濃紺
    parentOutfit2: oklch(0.24, 0.014, 250), // チャコール
    parentOutfit3: oklch(0.22, 0.046, 312), // 深紫
    parentOutfit4: oklch(0.24, 0.038, 52),  // 濃茶
    parentOutfit5: oklch(0.25, 0.028, 215), // スレート

    groundRowPine: oklch(0.22, 0.046, 186),
    groundRowMountain: oklch(0.18, 0.048, 264),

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

  // 3x3 Sobelオペレータによる高精度接空間法線マップ生成（OpenGL +Y up / flipY=true 整合）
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

        // du: 右(+x)方向勾配, dv: 上(-y, flipY=trueでの+V)方向勾配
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

  // 1. 舞台床ニス塗り木目フローリング (1024x1024, 1タイル3.2m = 8列×幅0.40m, 千鳥目地, 実効roughness 0.36〜0.52)
  function generateStageWoodTexture(size) {
    const N = size || 1024;
    const fbmLow = buildSeamlessFbmLut(3, 3, 211);
    const fbmGrain = buildSeamlessFbmLut(8, 3, 223);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);
    const planks = 8;
    const invN = 1 / N;
    const cL = PALETTE.stageWoodLight;
    const cM = PALETTE.stageWoodMid;
    const cD = PALETTE.stageWoodDark;

    // 隣り合う板の縦継ぎ目（endSeam）が絶対に揃わない千鳥配置オフセット
    const buttJoints = [0.13, 0.64, 0.37, 0.86, 0.22, 0.73, 0.49, 0.94];

    for (let y = 0; y < N; y++) {
      const v = y * invN;
      const plankIdx = Math.min(planks - 1, (v * planks) | 0);
      const plankFrac = v * planks - plankIdx;
      const seamV = plankFrac < 1 - plankFrac ? plankFrac : 1 - plankFrac;
      const plankSeed = hash2(plankIdx, 17, 109);
      const plankTone = 1.0 + (plankSeed - 0.5) * 0.20; // 板ごとの明度差 ±10%
      const jointU = (buttJoints[plankIdx] + plankSeed * 0.04) % 1.0;
      const knotU = (jointU + 0.47) % 1.0;
      const knotV = 0.28 + hash2(plankIdx, 29, 131) * 0.44;
      const hasKnot = (plankIdx & 1) === 0;

      const lyLow = ((y >> 2) + plankIdx * 29) & LUT_MASK;
      const lyGr = ((y >> 2) + plankIdx * 43) & LUT_MASK;
      const gy = (y & LUT_MASK) * LUT_SIZE;

      for (let x = 0; x < N; x++) {
        const u = x * invN;
        const duJoint = Math.abs(u - jointU);
        const endSeam = duJoint < 1.0 - duJoint ? duJoint : 1.0 - duJoint;

        const lx = (x >> 2) & LUT_MASK;
        const nMacro = fbmLow[lyLow * LUT_SIZE + lx];
        const nGrain = fbmGrain[lyGr * LUT_SIZE + ((lx + plankIdx * 37) & LUT_MASK)];

        // 木目節（ノット）の渦歪み
        let knotSwirl = 0.0;
        let knotDark = 0.0;
        if (hasKnot) {
          let kdu = Math.abs(u - knotU);
          if (kdu > 0.5) kdu = 1.0 - kdu;
          const kdv = (plankFrac - knotV) * 0.26;
          const kd2 = kdu * kdu + kdv * kdv;
          if (kd2 < 0.012) {
            const kd = Math.sqrt(kd2);
            knotSwirl = Math.exp(-kd2 * 420) * 0.45;
            knotDark = Math.exp(-kd2 * 1400) * (0.55 + 0.35 * Math.cos(kd * 160));
          }
        }

        const grainArg = (plankFrac * 2.1 + u * 0.85 + nGrain * 0.95 + knotSwirl) * 25.1327 + plankSeed * 6.28;
        const ring = 0.5 + 0.5 * Math.sin(grainArg);
        const fineFiber = (GRAIN_LUT[gy + ((x >> 1) & LUT_MASK)] - 0.5) * 0.09;

        let r, g, b, hVal, rVal;
        if (seamV < 0.016 || endSeam < 0.0028) {
          r = cD.r * 0.56;
          g = cD.g * 0.56;
          b = cD.b * 0.56;
          hVal = 0.14;
          rVal = 0.82; // 目地溝 roughness 0.82
        } else {
          const t = clamp01(ring * 0.46 + nMacro * 0.34 + nGrain * 0.18 + fineFiber - knotDark * 0.48);
          if (t < 0.5) {
            const k = t * 2.0;
            r = cD.r + (cM.r - cD.r) * k;
            g = cD.g + (cM.g - cD.g) * k;
            b = cD.b + (cM.b - cD.b) * k;
          } else {
            const k = (t - 0.5) * 2.0;
            r = cM.r + (cL.r - cM.r) * k;
            g = cM.g + (cL.g - cM.g) * k;
            b = cM.b + (cL.b - cM.b) * k;
          }
          r = clamp(r * plankTone, 0, 235);
          g = clamp(g * plankTone, 0, 235);
          b = clamp(b * plankTone, 0, 235);
          hVal = 0.52 + ring * 0.26 + fineFiber * 0.4 - knotDark * 0.18;
          // 実効roughness 0.36〜0.52
          rVal = clamp(0.36 + (1.0 - ring) * 0.09 + nMacro * 0.06 + knotDark * 0.08, 0.36, 0.52);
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
    return buildTextureTripletFromBuffers(N, color, bump, rough, 1, 1, 2.5);
  }

  // 2. 回転舞台デッキ：円形外周縁木＋細幅寄木調の塗装合板木目 (1024x1024, 実効roughness 0.40〜0.56)
  function generateTurntableParquetTexture(size) {
    const N = size || 1024;
    const fbm = buildSeamlessFbmLut(6, 3, 277);
    const fbmLow = buildSeamlessFbmLut(3, 2, 283);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);
    const invN = 1 / N;
    const cL = PALETTE.turntableWoodLight;
    const cM = PALETTE.turntableWoodMid;
    const cD = PALETTE.turntableWoodDark;
    const strips = 18;
    const stripJoints = [0.18, 0.71, 0.41, 0.88, 0.27, 0.63, 0.12, 0.81, 0.49, 0.23, 0.76, 0.35, 0.91, 0.15, 0.58, 0.84, 0.31, 0.67];

    for (let y = 0; y < N; y++) {
      const v = y * invN;
      const dy = v - 0.5;
      const stripIdx = Math.min(strips - 1, (v * strips) | 0);
      const stripFrac = v * strips - stripIdx;
      const seamV = Math.min(stripFrac, 1.0 - stripFrac);
      const stripSeed = hash2(stripIdx, 23, 331);
      const stripTone = 1.0 + (stripSeed - 0.5) * 0.11;
      const jointU = stripJoints[stripIdx];
      const ly = ((y >> 2) + stripIdx * 19) & LUT_MASK;
      const gy = (y & LUT_MASK) * LUT_SIZE;

      for (let x = 0; x < N; x++) {
        const u = x * invN;
        const dx = u - 0.5;
        const rad = Math.sqrt(dx * dx + dy * dy) * 2.0; // 0..1 at disc edge
        const lx = (x >> 2) & LUT_MASK;
        const nVal = fbm[ly * LUT_SIZE + lx];
        const nMac = fbmLow[((y >> 2) & LUT_MASK) * LUT_SIZE + lx];
        const fiber = (GRAIN_LUT[gy + (x & LUT_MASK)] - 0.5) * 0.07;

        const isOuterBorder = rad > 0.89;
        const ringSeam = Math.abs(rad - 0.89);
        const duJ = Math.abs(u - jointU);
        const endSeam = Math.min(duJ, 1.0 - duJ);

        let r, g, b, hVal, rVal;
        if (ringSeam < 0.004 || (!isOuterBorder && (seamV < 0.022 || endSeam < 0.003))) {
          r = cD.r * 0.66;
          g = cD.g * 0.66;
          b = cD.b * 0.66;
          hVal = 0.20;
          rVal = 0.74;
        } else if (isOuterBorder) {
          // 外周の円形縁木バンド
          const rimGrain = 0.5 + 0.5 * Math.sin((rad * 32.0 + nVal * 1.2) * 6.28318);
          const t = clamp01(rimGrain * 0.42 + nMac * 0.35 + 0.10);
          r = cD.r + (cM.r - cD.r) * t;
          g = cD.g + (cM.g - cD.g) * t;
          b = cD.b + (cM.b - cD.b) * t;
          hVal = 0.50 + rimGrain * 0.22;
          rVal = clamp(0.42 + (1.0 - rimGrain) * 0.10, 0.40, 0.56);
        } else {
          // 細幅寄木ストリップの自然な木目
          const grain = 0.5 + 0.5 * Math.sin((stripFrac * 1.8 + u * 1.4 + nVal * 1.05 + stripSeed * 4.0) * 22.0);
          const t = clamp01(grain * 0.44 + nMac * 0.32 + nVal * 0.18 + fiber + 0.08);
          r = (cD.r + (cM.r - cD.r) * clamp01(t * 1.55) + (cL.r - cM.r) * clamp01((t - 0.42) * 1.75)) * stripTone;
          g = (cD.g + (cM.g - cD.g) * clamp01(t * 1.55) + (cL.g - cM.g) * clamp01((t - 0.42) * 1.75)) * stripTone;
          b = (cD.b + (cM.b - cD.b) * clamp01(t * 1.55) + (cL.b - cM.b) * clamp01((t - 0.42) * 1.75)) * stripTone;
          hVal = 0.50 + grain * 0.24 + fiber * 0.3;
          rVal = clamp(0.40 + (1.0 - grain) * 0.10 + nMac * 0.06, 0.40, 0.56);
        }

        const idx = y * N + x;
        const p = idx << 2;
        color[p] = clamp(r, 0, 232);
        color[p + 1] = clamp(g, 0, 232);
        color[p + 2] = clamp(b, 0, 232);
        color[p + 3] = 255;
        bump[idx] = hVal;
        rough[idx] = rVal;
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 1, 1, 2.2);
  }

  // 3. エプロン前縁・台車用の濃色ステインオーク (512x512, oklch(0.27,0.038,58)ベース直描き, 実効roughness 0.54〜0.68)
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
        const wave = 0.5 + 0.5 * Math.sin((v * 7.0 + u * 1.2 + nVal * 1.1) * 18.8495);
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

  // 4. 中央書き割り大道具：ベニヤ下地に学芸会絵の具で手描きされた古城石造アーチ＆遠景の丘・蔦 (1024x1024, 実効roughness 0.68〜0.84)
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
      // Canvas image y=0 is top (v=1), y=N-1 is bottom (v=0)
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

        // 中央アーチ風景窓領域判定 (u: 0.34..0.66, vUp: 0.23..0.85)
        const dxArch = (u - 0.5) / 0.165;
        const archCapY = 0.64 + Math.sqrt(Math.max(0.0, 1.0 - dxArch * dxArch)) * 0.21;
        const inWindow = Math.abs(dxArch) < 1.0 && vUp > 0.23 && vUp < archCapY;
        const inArchBorder = !inWindow && Math.abs(dxArch) < 1.18 && vUp > 0.21 && vUp < archCapY + 0.055;

        let cr, cg, cb, hBase;
        if (inWindow) {
          // 手描きの空と2段の緑の丘と小道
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
          // アーチ周囲の迫石（ヴソワール）縁取り
          const ang = Math.atan2(vUp - 0.56, u - 0.5);
          const voussoirJoint = Math.abs(Math.sin(ang * 9.0)) < 0.08;
          const c = voussoirJoint ? mortarCol : archTrimCol;
          cr = c.r; cg = c.g; cb = c.b;
          hBase = voussoirJoint ? 0.25 : 0.66;
        } else {
          // 温かみのある手描き古城石積みブロック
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

          // 左右の手描き蔦ペイント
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

  // 5. 無塗装ラワン合板・木枠角材テクスチャ（書き割り外枠・裏面桟・控え脚用 512x512, 実効roughness 0.70〜0.85）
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
        const straightGrain = 0.5 + 0.5 * Math.sin((u * 14.0 + v * 1.1 + nVal * 1.2) * 12.566);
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

  // 6. 舞台ベルベット幕・マント布地（不規則ドレープ陰影＋織り起毛＋Sobel法線 512x512, 実効roughness 0.74〜0.92）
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
        // 周期の揃わない緩やかな織り起毛とドレープ陰影（裾フリンジは立体ジオメトリ化するため平面黄線は廃止）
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

  // 7. 手作り段ボール木の幹（中芯フルート周期56＋クレヨン・ポスターカラー縦筆致＋紙繊維 512x512, 実効roughness 0.78〜0.92）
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
        // 縦の段ボール中芯フルート凹凸（周期56）
        const flute = 0.5 + 0.5 * Math.sin(u * Math.PI * 2.0 * 56.0);
        const barkStroke = fbm[ly + (x & LUT_MASK)];
        // 縦長に引き伸ばしたポスターカラー＆クレヨンの筆致ムラ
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

  // 8. 羊毛フェルト・クラフト葉（メロン縦筋 vein を完全削除！多方向短繊維ノイズ＋起毛凹凸 512x512, 実効roughness 0.84〜0.96）
  function generateWoolFeltFoliageTexture(size) {
    const N = size || 512;
    const fbm = buildSeamlessFbmLut(8, 4, 613);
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
        const dapple = fbm[ly + ((x >> 1) & LUT_MASK)];
        const finePatch = fbmFine[((y & LUT_MASK) * LUT_SIZE) + (x & LUT_MASK)];

        // 5方向の非直交短繊維フィールド合成（極座標や平面でも一切の縞・メロン筋を生まない等方フェルト絡み）
        const f1 = Math.sin((u * 37.0 + v * 19.0 + dapple * 2.4) * 6.28318);
        const f2 = Math.sin((u * -23.0 + v * 41.0 + finePatch * 2.1) * 6.28318);
        const f3 = Math.sin((u * 31.0 - v * 29.0 + dapple * 1.7) * 6.28318);
        const fibers = (f1 * f2 + f2 * f3) * 0.055;
        const woolNap = (GRAIN_LUT[gy + (x & LUT_MASK)] - 0.5) * 0.16;

        const tone = clamp01(0.54 + (dapple - 0.5) * 0.34 + (finePatch - 0.5) * 0.20 + fibers + woolNap);
        const lum = clamp(Math.round(166 + tone * 76), 145, 244);

        const idx = y * N + x;
        const p = idx << 2;
        color[p] = lum;
        color[p + 1] = Math.min(248, lum + 3);
        color[p + 2] = Math.round(lum * 0.96);
        color[p + 3] = 255;
        bump[idx] = clamp01(0.50 + fibers * 1.8 + woolNap * 1.2 + (finePatch - 0.5) * 0.32);
        rough[idx] = clamp(0.84 + (1.0 - finePatch) * 0.08 + Math.abs(woolNap) * 0.25, 0.84, 0.96);
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 2, 2, 2.9);
  }

  // 9. 子ども・王子の肌専用テクスチャ skinBisque（布目ゼロ・微細な紙粘土/ビスクマット肌質 512x512, 実効roughness 0.52〜0.64）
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

        // マテリアルcolor乗算用に均一でほんのり温かみのある高明度ニュートラルベース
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

  // 10. 王子衣装・客席布・黒子装束用の綾織り（ツイル）布地 (512x512, 実効roughness 0.68〜0.84)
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
        // 綾織り（2/2ツイル）斜め畝＋縦横糸の交差凹凸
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
        // 手作り金紙らしい柔らかな折り目ファセット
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

  // 13A. カメラレンズ・瞳・宝石用の滑らかな光学コーティングマップ opticalLensCoat (512x512, 同心円波紋ゼロ, 実効roughness 0.06〜0.12)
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
        // 光学マルチコートの極めて滑らかな周辺減光と反射色味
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

  // 13B. 舞台手前の小川小道具用：横方向へ流れるセロファン・水彩波紋 waterStreamFilm (512x512, 同心円ターゲット模様ゼロ, 実効roughness 0.16〜0.28)
  function generateWaterStreamFilmTexture(size) {
    const N = size || 512;
    const fbm = buildSeamlessFbmLut(8, 3, 983);
    const color = new Uint8ClampedArray(N * N * 4);
    const bump = new Float32Array(N * N);
    const rough = new Float32Array(N * N);
    const invN = 1 / N;
    const cDeep = oklch(0.54, 0.108, 232);
    const cMid = oklch(0.68, 0.102, 222);
    const cFoam = oklch(0.82, 0.048, 214);

    for (let y = 0; y < N; y++) {
      const v = y * invN;
      const ly = ((y >> 1) & LUT_MASK) * LUT_SIZE;
      for (let x = 0; x < N; x++) {
        const u = x * invN;
        const nFlow = fbm[ly + ((x >> 2) & LUT_MASK)];
        // 横方向（U軸）に流れる穏やかな水彩リボン波紋とセロファンの折り艶
        const ribbon1 = 0.5 + 0.5 * Math.sin((v * 7.0 + Math.sin(u * Math.PI * 4.0) * 0.28 + nFlow * 0.85) * Math.PI * 2.0);
        const ribbon2 = 0.5 + 0.5 * Math.sin((v * 13.0 - Math.cos(u * Math.PI * 6.0) * 0.22 + nFlow * 1.1) * Math.PI * 2.0);
        const cellophaneCrease = Math.pow(ribbon1 * 0.62 + ribbon2 * 0.38, 1.5);
        const sparkle = cellophaneCrease > 0.76 ? (cellophaneCrease - 0.76) * 2.6 : 0.0;

        const idx = y * N + x;
        const p = idx << 2;
        color[p] = clamp(cDeep.r + (cMid.r - cDeep.r) * cellophaneCrease + (cFoam.r - cMid.r) * sparkle, 0, 238);
        color[p + 1] = clamp(cDeep.g + (cMid.g - cDeep.g) * cellophaneCrease + (cFoam.g - cMid.g) * sparkle, 0, 240);
        color[p + 2] = clamp(cDeep.b + (cMid.b - cDeep.b) * cellophaneCrease + (cFoam.b - cMid.b) * sparkle, 0, 245);
        color[p + 3] = 255;

        bump[idx] = clamp01(0.32 + ribbon1 * 0.34 + ribbon2 * 0.22 + nFlow * 0.12);
        rough[idx] = clamp(0.16 + (1.0 - cellophaneCrease) * 0.10 + (1.0 - nFlow) * 0.02, 0.16, 0.28);
      }
    }
    return buildTextureTripletFromBuffers(N, color, bump, rough, 1, 1, 2.2);
  }

  // 接触影AO用ソフト放射グラデーション（角丸・楕円スケール対応）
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
        // 角丸ボックスSDF減衰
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

  // スポットライト床光だまり：段差ゼロの cos^3 * exp(-1.4 r^2) 減衰＋外縁の温かいレンズ色収差ニュアンス (512x512)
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
          // 外縁ペナンブラにほんのり温かい色収差ニュアンス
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

  // 初回タッチ前の床面投影ソフトピンスポットガイドテクスチャ（トーラス輪ではなく中心から溶けるガウス光輪）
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

  // ホリゾント幕（cycMesh）：深い夜空 oklch(0.14,0.045,272) → 宵茜アンバー oklch(0.46,0.105,58) ＋ 布の縦継ぎ目 ＋ 下部ホリゾントライト照射
  function generateSkyGradientTexture() {
    const W = 1024;
    const H = 512;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(W, H);
    const d = img.data;

    const c0 = PALETTE.skyZenith;                 // 0.00
    const c1 = oklch(0.19, 0.056, 266);           // 0.48
    const c2 = PALETTE.skyMid;                    // 0.72
    const c3 = oklch(0.37, 0.088, 42);            // 0.88
    const c4 = PALETTE.skyHorizon;                // 1.00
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

        // 下部ロアーホリゾントライトの柔らかいスキャロップ照射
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

        // ホリゾント反物の極細縦継ぎ目（かすかな布反物のニュアンスのみ、縞模様に見せない）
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

    // 淡く瞬く背景ホリゾントの描き星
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
        color: PALETTE.auditoriumBrick.hex,
        roughness: 0.88,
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

      makeAreaPanel(PALETTE.spotWarm.hex, 3.4, -7.5, 8.5, 5.0, 4.5, 2.5, 0.2);
      makeAreaPanel(PALETTE.spotCool.hex, 3.0, 7.5, 8.5, 5.0, 4.5, 2.5, 0.2);
      makeAreaPanel(PALETTE.spotColor.hex, 2.5, 0.0, 9.5, -6.5, 5.5, 2.2, 0.2);
      makeAreaPanel(0xfff0d8, 1.9, 0.0, 10.6, 1.5, 9.0, 0.2, 6.0);
      makeAreaPanel(PALETTE.stageWoodMid.hex, 0.9, 0.0, -9.5, 0.0, 16.0, 0.2, 14.0);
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

    // 全PBRマテリアルを map + normalMap (Sobel) + roughnessMap の3マップ構成かつ roughness: 1.0 基準に統一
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

    // 1. 舞台床の大域踏み擦れ・周辺減光シェーダー（ワールド座標 (x,z) 周期5.5m 明度0.90〜1.06・粗さ+0.08変調）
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
                'float macroWave = 0.5 + 0.5 * sin(vStageWorldPos.x * 1.1424 + 0.4) * cos(vStageWorldPos.z * 1.1424 - 0.3);',
                'float macroWave2 = 0.5 + 0.5 * sin((vStageWorldPos.x - vStageWorldPos.z) * 0.71);',
                'float centerDist = length(vStageWorldPos.xz * vec2(0.14, 0.18));',
                'float stageVignette = clamp(1.04 - smoothstep(0.42, 1.15, centerDist) * 0.14, 0.90, 1.06);',
                'float macroLum = clamp(stageVignette * (0.95 + 0.07 * macroWave + 0.04 * macroWave2), 0.90, 1.06);',
                'diffuseColor.rgb *= macroLum;'
              ].join('\n')
            )
            .replace(
              '#include <roughnessmap_fragment>',
              [
                '#include <roughnessmap_fragment>',
                'float scuffZone = exp(-dot(vStageWorldPos.xz - vec2(0.0, 1.2), vStageWorldPos.xz - vec2(0.0, 1.2)) * 0.09);',
                'float scuffWave = 0.5 + 0.5 * sin(vStageWorldPos.x * 1.1424) * sin(vStageWorldPos.z * 1.1424);',
                'roughnessFactor = clamp(roughnessFactor + (scuffZone * 0.55 + scuffWave * 0.45) * 0.08, 0.34, 0.78);'
              ].join('\n')
            );
      };
      material.customProgramCacheKey = function () {
        return 'stage-floor-macro-v3';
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
        return 'velvet-depth-v3-' + sheenColorHex.toString(16);
      };
      return material;
    }

    // 3. 羊毛フェルト葉のソフト起毛リム散乱＆ハーフランバート風陰影遷移シェーダー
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
              'float feltRim = pow( 1.0 - ndvFelt, 2.2 ) * 0.16;',
              'float feltLum = dot( gl_FragColor.rgb, vec3( 0.299, 0.587, 0.114 ) );',
              'float softWrap = smoothstep( 0.008, 0.24, feltLum ) * ( 1.0 - smoothstep( 0.24, 0.65, feltLum ) );',
              'float lightGate = clamp( feltLum * 3.0 + 0.06, 0.0, 1.15 );',
              'gl_FragColor.rgb += gl_FragColor.rgb * ( softWrap * 0.22 ) + uFeltRim * ( feltRim * lightGate );',
              '#include <dithering_fragment>'
            ].join('\n')
          );
      };
      material.customProgramCacheKey = function () {
        return 'wool-felt-scatter-v3-' + cacheTag;
      };
      return material;
    }

    // 4. 子ども・王子の肌サブサーフェス風ラップ拡散シェーダー（明暗境界にほんのり桃色の温かみ）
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
        return 'skin-sss-v3-' + cacheTag;
      };
      return material;
    }

    const warmFeltRimHex = oklch(0.74, 0.155, 128).hex;
    const petalFeltRimHex = oklch(0.78, 0.135, 14).hex;

    const mats = {
      stageFloor: applyStageFloorMacroShader(
        makeStdMat('mat_stage_floor_varnished_wood', 'stageWood', {
          color: 0xffffff,
          roughness: 1.0,
          metalness: 0.03,
          normalScale: new THREE.Vector2(0.45, 0.45),
          envMapIntensity: 0.92
        })
      ),
      turntableDeck: makeStdMat('mat_turntable_deck_wood', 'turntableWood', {
        color: 0xffffff,
        roughness: 1.0,
        metalness: 0.03,
        normalScale: new THREE.Vector2(0.42, 0.42),
        envMapIntensity: 0.88
      }),
      darkApronTrim: makeStdMat('mat_stage_apron_dark_wood', 'darkApronWood', {
        color: 0xffffff,
        roughness: 1.0,
        metalness: 0.02,
        normalScale: new THREE.Vector2(0.38, 0.38),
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
        normalScale: new THREE.Vector2(0.50, 0.50),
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
        normalScale: new THREE.Vector2(0.85, 0.85),
        envMapIntensity: 0.35
      }),
      treeTrunkCardboardOchre: makeStdMat('mat_tree_trunk_cardboard_ochre', 'cardboardBark', {
        color: PALETTE.cardboardOchreTint.hex,
        roughness: 1.0,
        metalness: 0.01,
        normalScale: new THREE.Vector2(0.85, 0.85),
        envMapIntensity: 0.35
      }),
      treeTrunkCardboardRusset: makeStdMat('mat_tree_trunk_cardboard_russet', 'cardboardBark', {
        color: PALETTE.cardboardRussetTint.hex,
        roughness: 1.0,
        metalness: 0.01,
        normalScale: new THREE.Vector2(0.85, 0.85),
        envMapIntensity: 0.35
      }),
      ourTreeTrunkCardboard: makeStdMat('mat_our_child_trunk_cardboard', 'cardboardBark', {
        color: PALETTE.cardboardHoneyTint.hex,
        roughness: 1.0,
        metalness: 0.01,
        normalScale: new THREE.Vector2(0.85, 0.85),
        envMapIntensity: 0.40
      }),
      cardboardHoleInterior: makeStdMat('mat_cardboard_cutout_interior', 'cardboardBark', {
        color: PALETTE.cardboardShadowInner.hex,
        roughness: 1.0,
        metalness: 0.0,
        normalScale: new THREE.Vector2(0.55, 0.55),
        side: THREE.DoubleSide,
        envMapIntensity: 0.15
      }),
      stumpVertexWoodMat: makeStdMat('mat_prop_stump_bark_wood', 'cardboardBark', {
        color: 0xffffff,
        vertexColors: true,
        roughness: 1.0,
        metalness: 0.01,
        normalScale: new THREE.Vector2(0.80, 0.80),
        envMapIntensity: 0.35
      }),

      // 羊毛フェルト葉5色系統 ＋ Instancedカラー用白基準フェルト
      feltFoliageMain: applyWoolFeltScatterShader(
        makeStdMat('mat_tree_felt_foliage', 'woolFelt', {
          color: PALETTE.feltLeafMid.hex,
          roughness: 1.0,
          metalness: 0.0,
          normalScale: new THREE.Vector2(0.75, 0.75),
          envMapIntensity: 0.32
        }),
        warmFeltRimHex,
        'mid'
      ),
      feltFoliageBright: applyWoolFeltScatterShader(
        makeStdMat('mat_tree_felt_foliage_bright', 'woolFelt', {
          color: PALETTE.feltLeafBright.hex,
          roughness: 1.0,
          metalness: 0.0,
          normalScale: new THREE.Vector2(0.75, 0.75),
          envMapIntensity: 0.32
        }),
        warmFeltRimHex,
        'bright'
      ),
      feltFoliageShadow: applyWoolFeltScatterShader(
        makeStdMat('mat_tree_felt_foliage_shadow', 'woolFelt', {
          color: PALETTE.feltLeafShadow.hex,
          roughness: 1.0,
          metalness: 0.0,
          normalScale: new THREE.Vector2(0.75, 0.75),
          envMapIntensity: 0.28
        }),
        warmFeltRimHex,
        'shadow'
      ),
      feltFoliageMoss: applyWoolFeltScatterShader(
        makeStdMat('mat_tree_felt_foliage_moss', 'woolFelt', {
          color: PALETTE.feltLeafMoss.hex,
          roughness: 1.0,
          metalness: 0.0,
          normalScale: new THREE.Vector2(0.75, 0.75),
          envMapIntensity: 0.30
        }),
        warmFeltRimHex,
        'moss'
      ),
      feltFoliageOlive: applyWoolFeltScatterShader(
        makeStdMat('mat_tree_felt_foliage_olive', 'woolFelt', {
          color: PALETTE.feltLeafOlive.hex,
          roughness: 1.0,
          metalness: 0.0,
          normalScale: new THREE.Vector2(0.75, 0.75),
          envMapIntensity: 0.30
        }),
        warmFeltRimHex,
        'olive'
      ),
      feltFoliageOurChild: applyWoolFeltScatterShader(
        makeStdMat('mat_our_child_felt_foliage', 'woolFelt', {
          color: PALETTE.feltOurLeaf.hex,
          roughness: 1.0,
          metalness: 0.0,
          normalScale: new THREE.Vector2(0.75, 0.75),
          envMapIntensity: 0.35
        }),
        warmFeltRimHex,
        'our'
      ),
      feltPropBushes: applyWoolFeltScatterShader(
        makeStdMat('mat_instanced_prop_bushes_felt', 'woolFelt', {
          color: 0xffffff, // setColorAt + 頂点カラーで木枠・多色フェルトを表現
          vertexColors: true,
          roughness: 1.0,
          metalness: 0.0,
          normalScale: new THREE.Vector2(0.75, 0.75),
          envMapIntensity: 0.32
        }),
        warmFeltRimHex,
        'instbush'
      ),
      feltInstancedLeafMat: applyWoolFeltScatterShader(
        makeStdMat('mat_instanced_leaf_clusters_felt', 'woolFelt', {
          color: 0xffffff, // setColorAt で5色グラデーション
          roughness: 1.0,
          metalness: 0.0,
          normalScale: new THREE.Vector2(0.75, 0.75),
          side: THREE.DoubleSide,
          envMapIntensity: 0.34
        }),
        warmFeltRimHex,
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

      // 金属系（金箔クラフト vs ヘアライン真鍮・黒染めスチールを明確分離）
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

      // 建築壁・背景書き割り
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
      wingMaskingBlackMat: makeStdMat('mat_stage_wing_black_masking', 'craftCloth', {
        color: PALETTE.maskingBlack.hex,
        roughness: 1.0,
        metalness: 0.0,
        normalScale: new THREE.Vector2(0.45, 0.45),
        side: THREE.DoubleSide,
        envMapIntensity: 0.12
      }),

      // 肌・顔・髪・衣装マテリアル群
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
        roughness: 0.85,
        metalness: 0.02,
        normalScale: new THREE.Vector2(0.15, 0.15)
      }),
      characterMouthCavity: makeStdMat('mat_character_mouth_cavity', 'skinBisque', {
        color: PALETTE.mouthCavity.hex,
        roughness: 1.0,
        metalness: 0.0,
        normalScale: new THREE.Vector2(0.10, 0.10),
        envMapIntensity: 0.08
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
      princeWhiteCloth: makeStdMat('mat_prince_ruffle_glove_cloth', 'craftCloth', {
        color: PALETTE.princeGloveWhite.hex,
        roughness: 1.0,
        metalness: 0.01,
        normalScale: new THREE.Vector2(0.50, 0.50),
        side: THREE.DoubleSide,
        envMapIntensity: 0.40
      }),
      princeTightsMat: makeStdMat('mat_prince_cream_tights_cloth', 'craftCloth', {
        color: PALETTE.princeTightsCream.hex,
        roughness: 1.0,
        metalness: 0.01,
        normalScale: new THREE.Vector2(0.45, 0.45),
        envMapIntensity: 0.36
      }),
      princeBootLeatherMat: makeStdMat('mat_prince_leather_boots', 'darkApronWood', {
        color: 0xd8c3b0,
        roughness: 0.90,
        metalness: 0.04,
        normalScale: new THREE.Vector2(0.30, 0.30),
        envMapIntensity: 0.72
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
        color: 0xffffff, // 頂点カラーで座面布と木製背レール・ひじ掛けを染め分け
        vertexColors: true,
        roughness: 1.0,
        metalness: 0.02,
        normalScale: new THREE.Vector2(0.55, 0.55),
        envMapIntensity: 0.35
      }),
      audienceParentSilhouette: makeStdMat('mat_audience_parent_cloth', 'craftCloth', {
        color: 0xffffff, // setColorAt + 頂点カラーで個体差5色と髪トーンを表現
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
      stageBrookWaterProp: makeStdMat('mat_stage_brook_water_prop', 'waterStreamFilm', {
        color: 0xffffff,
        roughness: 1.0,
        metalness: 0.10,
        normalScale: new THREE.Vector2(0.48, 0.48),
        envMapIntensity: 1.55
      }),
      brookPebbleStoneMat: makeStdMat('mat_brook_border_pebble_stone', 'brickWall', {
        color: oklch(0.54, 0.028, 72).hex,
        roughness: 1.0,
        metalness: 0.02,
        normalScale: new THREE.Vector2(0.50, 0.50),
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
