/* ============================================================================
 * color_textures.js
 * - OKLCH -> sRGB mathematical color engine with 10-step binary-search chroma
 *   gamut mapping and strict diffuse albedo ceiling (L <= 0.77; accents <= 0.84)
 * - Tangent-space 3x3 + 2px-macro Sobel normalMap generator + anisotropy
 * - 2048x2048 FBM meadow ground with 24,000 anisotropic grass blades &
 *   irregular polygonal cobblestone lanes (zero circular polka-dot stamps)
 * - 1024x1024 4-quadrant multi-region UV atlases for Architecture, Trees,
 *   Villagers, and Masonry/Cobblestones
 * ============================================================================ */
(function (global) {
  'use strict';

  let globalMaxAnisotropy = 8;

  function setMaxAnisotropy(val) {
    if (typeof val === 'number' && val >= 1) {
      globalMaxAnisotropy = Math.min(8, Math.max(1, Math.floor(val)));
    }
  }

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function linearToSrgb(c) {
    c = clamp01(c);
    return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  }

  function oklchToLinearRgbRaw(L, C, cosH, sinH) {
    const a = C * cosH;
    const b = C * sinH;

    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;

    return {
      r: +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      b: -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    };
  }

  function isLinearInGamut(rgb) {
    const eps = 1e-5;
    return (
      rgb.r >= -eps && rgb.r <= 1 + eps &&
      rgb.g >= -eps && rgb.g <= 1 + eps &&
      rgb.b >= -eps && rgb.b <= 1 + eps
    );
  }

  // Exact OKLCH -> sRGB with 10-iteration binary-search chroma gamut mapping
  function oklchToRgb(L, C, hDeg) {
    const cL = clamp01(L);
    if (cL <= 0.0001) return { r: 0, g: 0, b: 0 };
    if (cL >= 0.9999) return { r: 255, g: 255, b: 255 };

    const cOrig = Math.max(0, C || 0);
    const hRad = ((hDeg || 0) * Math.PI) / 180;
    const cosH = Math.cos(hRad);
    const sinH = Math.sin(hRad);

    let lin = oklchToLinearRgbRaw(cL, cOrig, cosH, sinH);
    if (!isLinearInGamut(lin)) {
      let lo = 0;
      let hi = cOrig;
      for (let iter = 0; iter < 10; iter++) {
        const mid = (lo + hi) * 0.5;
        const candidate = oklchToLinearRgbRaw(cL, mid, cosH, sinH);
        if (isLinearInGamut(candidate)) {
          lo = mid;
        } else {
          hi = mid;
        }
      }
      lin = oklchToLinearRgbRaw(cL, lo, cosH, sinH);
    }

    return {
      r: Math.round(linearToSrgb(lin.r) * 255),
      g: Math.round(linearToSrgb(lin.g) * 255),
      b: Math.round(linearToSrgb(lin.b) * 255)
    };
  }

  function oklchCss(L, C, hDeg, alpha) {
    const { r, g, b } = oklchToRgb(L, C, hDeg);
    return alpha !== undefined ? `rgba(${r},${g},${b},${alpha})` : `rgb(${r},${g},${b})`;
  }

  function oklchHex(L, C, hDeg) {
    const { r, g, b } = oklchToRgb(L, C, hDeg);
    return (r << 16) | (g << 8) | b;
  }

  function oklchThreeColor(L, C, hDeg) {
    return new THREE.Color(oklchHex(L, C, hDeg));
  }

  // Deterministic PRNG
  function makeRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // Periodic 2D Value Noise Grid for seamless FBM synthesis
  function makePeriodicGrid(period, seed) {
    const rng = makeRng(seed);
    const arr = new Float32Array(period * period);
    for (let i = 0; i < arr.length; i++) arr[i] = rng();
    return { period, arr };
  }

  function samplePeriodicGrid(grid, u, v) {
    const P = grid.period;
    const d = grid.arr;
    let gx = (u - Math.floor(u)) * P;
    let gy = (v - Math.floor(v)) * P;
    const x0 = Math.floor(gx) % P;
    const y0 = Math.floor(gy) % P;
    const x1 = (x0 + 1) % P;
    const y1 = (y0 + 1) % P;
    let fx = gx - Math.floor(gx);
    let fy = gy - Math.floor(gy);
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    const r0 = d[y0 * P + x0] * (1 - fx) + d[y0 * P + x1] * fx;
    const r1 = d[y1 * P + x0] * (1 - fx) + d[y1 * P + x1] * fx;
    return r0 * (1 - fy) + r1 * fy;
  }

  function precomputeAxisTable(size, period) {
    const i0 = new Int32Array(size);
    const i1 = new Int32Array(size);
    const f = new Float32Array(size);
    for (let i = 0; i < size; i++) {
      const g = (i / size) * period;
      const idx0 = Math.floor(g) % period;
      i0[i] = idx0;
      i1[i] = (idx0 + 1) % period;
      const t = g - Math.floor(g);
      f[i] = t * t * (3 - 2 * t);
    }
    return { i0, i1, f };
  }

  // Precomputed tileable fine grain noise stamp (128x128)
  let cachedNoiseTile = null;
  function getNoiseTile() {
    if (cachedNoiseTile) return cachedNoiseTile;
    const sz = 128;
    const cv = document.createElement('canvas');
    cv.width = sz;
    cv.height = sz;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(sz, sz);
    const d = img.data;
    const rng = makeRng(20261229);
    const g16 = makePeriodicGrid(16, 20261229);

    for (let y = 0; y < sz; y++) {
      for (let x = 0; x < sz; x++) {
        const smooth = samplePeriodicGrid(g16, x / sz, y / sz);
        const fine = rng();
        const v = Math.round((smooth * 0.62 + fine * 0.38) * 255);
        const idx = (y * sz + x) * 4;
        d[idx] = v;
        d[idx + 1] = v;
        d[idx + 2] = v;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    cachedNoiseTile = cv;
    return cv;
  }

  function makeCanvasPair(size) {
    const mapCv = document.createElement('canvas');
    const bumpCv = document.createElement('canvas');
    const roughCv = document.createElement('canvas');
    mapCv.width = bumpCv.width = roughCv.width = size;
    mapCv.height = bumpCv.height = roughCv.height = size;
    return {
      size,
      mapCv,
      bumpCv,
      roughCv,
      mCtx: mapCv.getContext('2d'),
      bCtx: bumpCv.getContext('2d'),
      rCtx: roughCv.getContext('2d')
    };
  }

  function overlayNoise(ctx, size, alpha, mode) {
    const tile = getNoiseTile();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = mode || 'overlay';
    ctx.fillStyle = ctx.createPattern(tile, 'repeat');
    ctx.fillRect(0, 0, size, size);
    ctx.restore();
  }

  // Tangent-space 3x3 Sobel + 35% 2px-stride macro Sobel normal map generator
  function heightCanvasToNormalTexture(heightCv, strength, repeatX, repeatY, clampWrap) {
    const W = heightCv.width;
    const H = heightCv.height;
    const srcCtx = heightCv.getContext('2d');
    const srcData = srcCtx.getImageData(0, 0, W, H).data;
    const lum = new Float32Array(W * H);
    for (let i = 0, p = 0; i < lum.length; i++, p += 4) {
      lum[i] = (srcData[p] * 0.299 + srcData[p + 1] * 0.587 + srcData[p + 2] * 0.114) * (1 / 255);
    }

    const normCv = document.createElement('canvas');
    normCv.width = W;
    normCv.height = H;
    const nCtx = normCv.getContext('2d');
    const outImg = nCtx.createImageData(W, H);
    const dst = outImg.data;

    const str = (strength !== undefined ? strength : 1.8);
    const isPow2 = (W & (W - 1)) === 0 && (H & (H - 1)) === 0;
    const maskX = W - 1;
    const maskY = H - 1;

    const idxAt = (x, y) => {
      let cx, cy;
      if (clampWrap) {
        cx = x < 0 ? 0 : x >= W ? W - 1 : x;
        cy = y < 0 ? 0 : y >= H ? H - 1 : y;
      } else if (isPow2) {
        cx = x & maskX;
        cy = y & maskY;
      } else {
        cx = ((x % W) + W) % W;
        cy = ((y % H) + H) % H;
      }
      return cy * W + cx;
    };

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        // 1px stride 3x3 Sobel
        const tl = lum[idxAt(x - 1, y - 1)];
        const tc = lum[idxAt(x, y - 1)];
        const tr = lum[idxAt(x + 1, y - 1)];
        const ml = lum[idxAt(x - 1, y)];
        const mr = lum[idxAt(x + 1, y)];
        const bl = lum[idxAt(x - 1, y + 1)];
        const bc = lum[idxAt(x, y + 1)];
        const br = lum[idxAt(x + 1, y + 1)];

        const dX1 = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
        // Canvas +Y is UV -V (flipY=true), so dH/dV = top - bottom
        const dV1 = (tl + 2 * tc + tr) - (bl + 2 * bc + br);

        // 2px stride macro Sobel (35% blend)
        const tl2 = lum[idxAt(x - 2, y - 2)];
        const tc2 = lum[idxAt(x, y - 2)];
        const tr2 = lum[idxAt(x + 2, y - 2)];
        const ml2 = lum[idxAt(x - 2, y)];
        const mr2 = lum[idxAt(x + 2, y)];
        const bl2 = lum[idxAt(x - 2, y + 2)];
        const bc2 = lum[idxAt(x, y + 2)];
        const br2 = lum[idxAt(x + 2, y + 2)];

        const dX2 = ((tr2 + 2 * mr2 + br2) - (tl2 + 2 * ml2 + bl2)) * 0.5;
        const dV2 = ((tl2 + 2 * tc2 + tr2) - (bl2 + 2 * bc2 + br2)) * 0.5;

        const gx = (dX1 * 0.65 + dX2 * 0.35) * str;
        const gv = (dV1 * 0.65 + dV2 * 0.35) * str;

        let nx = -gx;
        let ny = -gv;
        let nz = 1.0;
        const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
        nx *= invLen;
        ny *= invLen;
        nz *= invLen;

        const p = (y * W + x) * 4;
        dst[p] = Math.round((nx * 0.5 + 0.5) * 255);
        dst[p + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        dst[p + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        dst[p + 3] = 255;
      }
    }

    nCtx.putImageData(outImg, 0, 0);
    const rx = repeatX || 1;
    const ry = repeatY || 1;
    const wrapMode = clampWrap ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    const normalMap = new THREE.CanvasTexture(normCv);
    normalMap.wrapS = wrapMode;
    normalMap.wrapT = wrapMode;
    normalMap.repeat.set(rx, ry);
    normalMap.anisotropy = globalMaxAnisotropy;
    normalMap.needsUpdate = true;
    return normalMap;
  }

  function finalizeTextureSet(pack, repeatX, repeatY, normalStrength, clampWrap, maxAnisotropy) {
    if (typeof maxAnisotropy === 'number' && maxAnisotropy >= 1) {
      setMaxAnisotropy(maxAnisotropy);
    }
    const rx = repeatX || 1;
    const ry = repeatY || 1;
    const wrapMode = clampWrap ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;

    const map = new THREE.CanvasTexture(pack.mapCv);
    const bumpMap = new THREE.CanvasTexture(pack.bumpCv);
    const roughnessMap = new THREE.CanvasTexture(pack.roughCv);
    const normalMap = heightCanvasToNormalTexture(
      pack.bumpCv,
      normalStrength !== undefined ? normalStrength : 2.2,
      rx,
      ry,
      clampWrap
    );

    map.encoding = THREE.sRGBEncoding;
    [map, bumpMap, roughnessMap].forEach((t) => {
      t.wrapS = wrapMode;
      t.wrapT = wrapMode;
      t.repeat.set(rx, ry);
      t.anisotropy = globalMaxAnisotropy;
      t.needsUpdate = true;
    });
    return { map, normalMap, bumpMap, roughnessMap };
  }

  // Helper: Draw a single irregular rounded 5-7 vertex cobblestone with bevel onto map/bump/rough
  function drawIrregularCobble(mCtx, bCtx, rCtx, cx, cy, rx, ry, rot, nVerts, rng, lum, chroma, hue) {
    const pts = [];
    for (let k = 0; k < nVerts; k++) {
      const ang = (k / nVerts) * Math.PI * 2 + (rng() - 0.5) * (0.45 / nVerts) * Math.PI * 2;
      const radScale = 0.84 + rng() * 0.26;
      const lx = Math.cos(ang) * rx * radScale;
      const ly = Math.sin(ang) * ry * radScale;
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);
      pts.push({
        x: cx + lx * cosR - ly * sinR,
        y: cy + lx * sinR + ly * cosR
      });
    }

    const traceRoundedPoly = (ctx, scaleIn) => {
      ctx.beginPath();
      for (let k = 0; k < nVerts; k++) {
        const p0 = pts[k];
        const p1 = pts[(k + 1) % nVerts];
        const q0x = cx + (p0.x - cx) * scaleIn;
        const q0y = cy + (p0.y - cy) * scaleIn;
        const q1x = cx + (p1.x - cx) * scaleIn;
        const q1y = cy + (p1.y - cy) * scaleIn;
        const mx = (q0x + q1x) * 0.5;
        const my = (q0y + q1y) * 0.5;
        if (k === 0) {
          const pPrev = pts[nVerts - 1];
          const qPx = cx + (pPrev.x - cx) * scaleIn;
          const qPy = cy + (pPrev.y - cy) * scaleIn;
          ctx.moveTo((qPx + q0x) * 0.5, (qPy + q0y) * 0.5);
        }
        ctx.quadraticCurveTo(q0x, q0y, mx, my);
      }
      ctx.closePath();
    };

    // Dark stone rim bevel
    traceRoundedPoly(mCtx, 1.0);
    mCtx.fillStyle = oklchCss(Math.max(0.22, lum - 0.11), chroma * 0.9, hue);
    mCtx.fill();

    // Worn top stone face
    traceRoundedPoly(mCtx, 0.84);
    mCtx.fillStyle = oklchCss(lum, chroma, hue);
    mCtx.fill();

    // Subtle sunlit micro-highlight on upper-left facet
    traceRoundedPoly(mCtx, 0.52);
    mCtx.fillStyle = oklchCss(Math.min(0.60, lum + 0.045), chroma * 0.85, hue, 0.55);
    mCtx.fill();

    // Height bevel for Sobel normal map (mortar=45 -> rim=142 -> crown=212..244)
    const topH = 198 + Math.round(rng() * 44);
    traceRoundedPoly(bCtx, 1.0);
    bCtx.fillStyle = 'rgb(132,132,132)';
    bCtx.fill();
    traceRoundedPoly(bCtx, 0.80);
    bCtx.fillStyle = `rgb(${topH},${topH},${topH})`;
    bCtx.fill();

    // Worn stone top roughness 0.52..0.72 (rgb 133..184), clearly contrasting mortar 0.95 (rgb 242)
    const rv = Math.round((0.52 + rng() * 0.20) * 255);
    traceRoundedPoly(rCtx, 0.92);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fill();
  }

  // -------------------------------------------------------------------------
  // 1. Ground Texture Generator (2048x2048):
  //    3-Octave Periodic FBM Meadow + 24,000 Anisotropic Grass Blades +
  //    Irregular Polygonal Cobblestone Lanes & Gravel Shoulders
  // -------------------------------------------------------------------------
  const groundTexCache = {};

  function generateGroundTextureSet(size, stageLayout) {
    const S = size || 2048;
    const stageId = stageLayout && stageLayout.id !== undefined ? stageLayout.id : 0;
    const cacheKey = `${S}_${stageId}`;
    if (groundTexCache[cacheKey]) {
      return groundTexCache[cacheKey];
    }

    const p = makeCanvasPair(S);
    const { mCtx, bCtx, rCtx } = p;
    const rng = makeRng(104729 + stageId * 131);

    // Precompute 64x64 OKLCH FBM lookup table so 2048x2048 pixel synthesis runs <20ms
    const LUT_N = 64;
    const lutR = new Uint8Array(LUT_N * LUT_N);
    const lutG = new Uint8Array(LUT_N * LUT_N);
    const lutB = new Uint8Array(LUT_N * LUT_N);
    const lutH = new Uint8Array(LUT_N * LUT_N);
    const lutRough = new Uint8Array(LUT_N * LUT_N);

    for (let j = 0; j < LUT_N; j++) {
      const soilT = j / (LUT_N - 1); // 0 = lush grass/moss, 1 = peeking damp earth
      for (let i = 0; i < LUT_N; i++) {
        const sunT = i / (LUT_N - 1); // 0 = moist deep moss, 1 = sunlit young grass
        // Interpolate moss oklch(0.33, 0.095, 144) <-> sunlit grass oklch(0.47, 0.115, 132)
        let L = 0.33 + sunT * 0.14;
        let C = 0.095 + sunT * 0.020;
        let h = 144 - sunT * 12;
        let rough = 0.94 - sunT * 0.07; // 0.87..0.94

        // Blend peeking earth oklch(0.38, 0.065, 72) where soilPatch activates
        const earthMix = Math.max(0, (soilT - 0.58) / 0.42);
        const eSmooth = earthMix * earthMix * (3 - 2 * earthMix) * 0.78;
        if (eSmooth > 0) {
          L = L * (1 - eSmooth) + 0.38 * eSmooth;
          C = C * (1 - eSmooth) + 0.065 * eSmooth;
          h = h * (1 - eSmooth) + 72 * eSmooth;
          rough = rough * (1 - eSmooth) + 0.72 * eSmooth;
        }

        const rgb = oklchToRgb(L, C, h);
        const k = j * LUT_N + i;
        lutR[k] = rgb.r;
        lutG[k] = rgb.g;
        lutB[k] = rgb.b;
        lutH[k] = Math.round(98 + sunT * 38 - eSmooth * 26);
        lutRough[k] = Math.round(clamp01(rough) * 255);
      }
    }

    // 3-octave periodic Value/Perlin FBM grids (periods 4, 11, 29)
    const g4 = makePeriodicGrid(4, 4101 + stageId * 7);
    const g11 = makePeriodicGrid(11, 11027 + stageId * 13);
    const g29 = makePeriodicGrid(29, 29053 + stageId * 19);
    const s7 = makePeriodicGrid(7, 7043 + stageId * 23);
    const s19 = makePeriodicGrid(19, 19081 + stageId * 29);

    const ax4 = precomputeAxisTable(S, 4);
    const ax11 = precomputeAxisTable(S, 11);
    const ax29 = precomputeAxisTable(S, 29);
    const ax7 = precomputeAxisTable(S, 7);
    const ax19 = precomputeAxisTable(S, 19);

    const mImg = mCtx.createImageData(S, S);
    const bImg = bCtx.createImageData(S, S);
    const rImg = rCtx.createImageData(S, S);
    const mD = mImg.data;
    const bD = bImg.data;
    const rD = rImg.data;

    for (let y = 0; y < S; y++) {
      const y4_0 = ax4.i0[y] * 4, y4_1 = ax4.i1[y] * 4, fy4 = ax4.f[y];
      const y11_0 = ax11.i0[y] * 11, y11_1 = ax11.i1[y] * 11, fy11 = ax11.f[y];
      const y29_0 = ax29.i0[y] * 29, y29_1 = ax29.i1[y] * 29, fy29 = ax29.f[y];
      const y7_0 = ax7.i0[y] * 7, y7_1 = ax7.i1[y] * 7, fy7 = ax7.f[y];
      const y19_0 = ax19.i0[y] * 19, y19_1 = ax19.i1[y] * 19, fy19 = ax19.f[y];

      for (let x = 0; x < S; x++) {
        const x4_0 = ax4.i0[x], x4_1 = ax4.i1[x], fx4 = ax4.f[x];
        const v4 =
          (g4.arr[y4_0 + x4_0] * (1 - fx4) + g4.arr[y4_0 + x4_1] * fx4) * (1 - fy4) +
          (g4.arr[y4_1 + x4_0] * (1 - fx4) + g4.arr[y4_1 + x4_1] * fx4) * fy4;

        const x11_0 = ax11.i0[x], x11_1 = ax11.i1[x], fx11 = ax11.f[x];
        const v11 =
          (g11.arr[y11_0 + x11_0] * (1 - fx11) + g11.arr[y11_0 + x11_1] * fx11) * (1 - fy11) +
          (g11.arr[y11_1 + x11_0] * (1 - fx11) + g11.arr[y11_1 + x11_1] * fx11) * fy11;

        const x29_0 = ax29.i0[x], x29_1 = ax29.i1[x], fx29 = ax29.f[x];
        const v29 =
          (g29.arr[y29_0 + x29_0] * (1 - fx29) + g29.arr[y29_0 + x29_1] * fx29) * (1 - fy29) +
          (g29.arr[y29_1 + x29_0] * (1 - fx29) + g29.arr[y29_1 + x29_1] * fx29) * fy29;

        const x7_0 = ax7.i0[x], x7_1 = ax7.i1[x], fx7 = ax7.f[x];
        const vs7 =
          (s7.arr[y7_0 + x7_0] * (1 - fx7) + s7.arr[y7_0 + x7_1] * fx7) * (1 - fy7) +
          (s7.arr[y7_1 + x7_0] * (1 - fx7) + s7.arr[y7_1 + x7_1] * fx7) * fy7;

        const x19_0 = ax19.i0[x], x19_1 = ax19.i1[x], fx19 = ax19.f[x];
        const vs19 =
          (s19.arr[y19_0 + x19_0] * (1 - fx19) + s19.arr[y19_0 + x19_1] * fx19) * (1 - fy19) +
          (s19.arr[y19_1 + x19_0] * (1 - fx19) + s19.arr[y19_1 + x19_1] * fx19) * fy19;

        const fbmSun = clamp01(v4 * 0.50 + v11 * 0.32 + v29 * 0.18);
        const fbmSoil = clamp01(vs7 * 0.62 + vs19 * 0.38);

        const iSun = Math.min(LUT_N - 1, (fbmSun * (LUT_N - 1)) | 0);
        const iSoil = Math.min(LUT_N - 1, (fbmSoil * (LUT_N - 1)) | 0);
        const k = iSoil * LUT_N + iSun;

        const idx = (y * S + x) * 4;
        mD[idx] = lutR[k];
        mD[idx + 1] = lutG[k];
        mD[idx + 2] = lutB[k];
        mD[idx + 3] = 255;

        const hv = lutH[k];
        bD[idx] = hv;
        bD[idx + 1] = hv;
        bD[idx + 2] = hv;
        bD[idx + 3] = 255;

        const rv = lutRough[k];
        rD[idx] = rv;
        rD[idx + 1] = rv;
        rD[idx + 2] = rv;
        rD[idx + 3] = 255;
      }
    }

    mCtx.putImageData(mImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    // 24,000 Anisotropic Grass Blade Strokes (length 5..13px, width 1.0..2.2px,
    // wind angle -18 deg +/- 22 deg, root L=0.20 -> tip L=0.55)
    const TOTAL_BLADES = 24000;
    const BUCKETS = 24;
    const BLADES_PER_BUCKET = TOTAL_BLADES / BUCKETS;
    const baseWindRad = (-18 * Math.PI) / 180;
    const spreadRad = (22 * Math.PI) / 180;

    mCtx.lineCap = 'round';
    bCtx.lineCap = 'round';

    for (let b = 0; b < BUCKETS; b++) {
      const frac = b / (BUCKETS - 1);
      const lw = 1.0 + (b % 4) * 0.38;
      const hue = 127 + (b % 5) * 4.5;
      const rootColor = oklchCss(0.20 + frac * 0.07, 0.085, hue + 8, 0.72);
      const tipColor = oklchCss(0.42 + frac * 0.13, 0.118, hue, 0.84);

      mCtx.beginPath();
      bCtx.beginPath();
      const tips = [];

      for (let i = 0; i < BLADES_PER_BUCKET; i++) {
        const x0 = rng() * S;
        const y0 = rng() * S;
        const len = 5 + rng() * 8; // 5..13px
        const ang = baseWindRad - Math.PI * 0.5 + (rng() * 2 - 1) * spreadRad;
        const bend = (0.18 + rng() * 0.25) * len;
        const mx = x0 + Math.cos(ang) * len * 0.5;
        const my = y0 + Math.sin(ang) * len * 0.5;
        const x1 = x0 + Math.cos(ang + 0.22) * len + bend * 0.35;
        const y1 = y0 + Math.sin(ang + 0.22) * len;

        // Root half
        mCtx.moveTo(x0, y0);
        mCtx.lineTo(mx, my);

        // Full blade height stroke for Sobel normal map
        bCtx.moveTo(x0, y0);
        bCtx.quadraticCurveTo(mx, my, x1, y1);

        tips.push(mx, my, x1, y1);
      }

      mCtx.strokeStyle = rootColor;
      mCtx.lineWidth = lw * 1.15;
      mCtx.stroke();

      mCtx.beginPath();
      for (let t = 0; t < tips.length; t += 4) {
        mCtx.moveTo(tips[t], tips[t + 1]);
        mCtx.lineTo(tips[t + 2], tips[t + 3]);
      }
      mCtx.strokeStyle = tipColor;
      mCtx.lineWidth = lw * 0.88;
      mCtx.stroke();

      const bh = 148 + Math.round(frac * 54);
      bCtx.strokeStyle = `rgba(${bh},${bh},${bh},0.62)`;
      bCtx.lineWidth = lw;
      bCtx.stroke();
    }

    // World [-16..16] x [-14..14] mapped onto UV [0..1]
    function worldToPx(wx, wz) {
      return {
        px: ((wx + 16) / 32) * S,
        py: ((wz + 14) / 28) * S
      };
    }

    const roads = (stageLayout && stageLayout.roads) || [
      { x1: -8.0, z1: 2.2, x2: 7.2, z2: 2.2, w: 3.1 }
    ];

    // Pass 1: Earth & pebble road shoulders (width + 0.64m = 0.32m per side)
    roads.forEach((rd) => {
      const a = worldToPx(rd.x1, rd.z1);
      const b = worldToPx(rd.x2, rd.z2);
      const pw = (rd.w / 32) * S;
      const shoulderPx = (0.32 / 32) * S * 2;

      mCtx.strokeStyle = oklchCss(0.34, 0.055, 70, 0.85);
      mCtx.lineWidth = pw + shoulderPx;
      mCtx.lineCap = 'round';
      mCtx.beginPath();
      mCtx.moveTo(a.px, a.py);
      mCtx.lineTo(b.px, b.py);
      mCtx.stroke();

      rCtx.strokeStyle = 'rgb(212,212,212)';
      rCtx.lineWidth = pw + shoulderPx;
      rCtx.lineCap = 'round';
      rCtx.beginPath();
      rCtx.moveTo(a.px, a.py);
      rCtx.lineTo(b.px, b.py);
      rCtx.stroke();
    });

    // Pass 2: Packed dark-brown mortar roadbed (oklch(0.24, 0.045, 68), height 45, roughness 0.95)
    roads.forEach((rd) => {
      const a = worldToPx(rd.x1, rd.z1);
      const b = worldToPx(rd.x2, rd.z2);
      const pw = (rd.w / 32) * S;

      mCtx.strokeStyle = oklchCss(0.24, 0.045, 68);
      mCtx.lineWidth = pw * 0.98;
      mCtx.lineCap = 'round';
      mCtx.beginPath();
      mCtx.moveTo(a.px, a.py);
      mCtx.lineTo(b.px, b.py);
      mCtx.stroke();

      bCtx.strokeStyle = 'rgb(45,45,45)';
      bCtx.lineWidth = pw * 0.98;
      bCtx.lineCap = 'round';
      bCtx.beginPath();
      bCtx.moveTo(a.px, a.py);
      bCtx.lineTo(b.px, b.py);
      bCtx.stroke();

      rCtx.strokeStyle = 'rgb(242,242,242)';
      rCtx.lineWidth = pw * 0.98;
      rCtx.lineCap = 'round';
      rCtx.beginPath();
      rCtx.moveTo(a.px, a.py);
      rCtx.lineTo(b.px, b.py);
      rCtx.stroke();
    });

    // Pass 3: Irregular Voronoi-jittered 5-7 sided polygonal cobblestones
    // (long axis 11..24px, short axis 8..17px, L=0.39..0.57, hue=56..96)
    const placedCenters = [];
    roads.forEach((rd) => {
      const a = worldToPx(rd.x1, rd.z1);
      const b = worldToPx(rd.x2, rd.z2);
      const pw = (rd.w / 32) * S;
      const dx = b.px - a.px;
      const dy = b.py - a.py;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy;
      const ny = ux;

      const cellStep = 21;
      const halfSpan = pw * 0.45;
      let rowIdx = 0;
      for (let t = -pw * 0.36; t <= len + pw * 0.36; t += cellStep * 0.88) {
        rowIdx++;
        const stagger = (rowIdx % 2) * (cellStep * 0.5);
        for (let s = -halfSpan + stagger * 0.5; s <= halfSpan; s += cellStep * 0.92) {
          const jT = t + (rng() - 0.5) * cellStep * 0.52;
          const jS = s + (rng() - 0.5) * cellStep * 0.50;
          if (Math.abs(jS) > halfSpan * 1.04) continue;
          const cx = a.px + ux * jT + nx * jS;
          const cy = a.py + uy * jT + ny * jS;

          // Skip overlapping stones at road intersections
          let tooClose = false;
          for (let q = placedCenters.length - 1; q >= 0 && q >= placedCenters.length - 260; q -= 2) {
            const ddx = placedCenters[q] - cx;
            const ddy = placedCenters[q + 1] - cy;
            if (ddx * ddx + ddy * ddy < 165) {
              tooClose = true;
              break;
            }
          }
          if (tooClose) continue;
          placedCenters.push(cx, cy);

          const major = (11 + rng() * 13) * 0.52; // radius for 11..24px diameter
          const minor = (8 + rng() * 9) * 0.52;   // radius for 8..17px diameter
          const rot = rng() * Math.PI * 2;
          const nVerts = 5 + ((rng() * 3) | 0); // 5..7 vertices
          const lum = 0.39 + rng() * 0.18;
          const hue = 56 + rng() * 40;
          const chr = 0.024 + rng() * 0.032;
          drawIrregularCobble(mCtx, bCtx, rCtx, cx, cy, major, minor, rot, nVerts, rng, lum, chr, hue);
        }
      }
    });

    overlayNoise(mCtx, S, 0.08, 'overlay');
    overlayNoise(bCtx, S, 0.10, 'overlay');

    const texSet = finalizeTextureSet(p, 1, 1, 1.9, false);
    groundTexCache[cacheKey] = texSet;
    return texSet;
  }

  // -------------------------------------------------------------------------
  // 2. 4-Quadrant Multi-Region Architecture Atlas (1024x1024)
  //    Q0 (u:0..0.5, v:0.5..1.0) -> Canvas (0..512, 0..512): Plaster Wall + Ashlar Foundation
  //    Q1 (u:0.5..1.0, v:0.5..1.0) -> Canvas (512..1024, 0..512): Timber + 7-bar Sliding Door + Noren
  //    Q2 (u:0..0.5, v:0..0.5) -> Canvas (0..512, 512..1024): Hon-Gawara Clay Roof Tiles
  //    Q3 (u:0.5..1.0, v:0..0.5) -> Canvas (512..1024, 512..1024): Warm Shoji Window + Brick/Stone Chimney
  // -------------------------------------------------------------------------
  function generateArchitectureAtlasSet(size) {
    const S = size || 1024;
    const H = S * 0.5; // 512
    const p = makeCanvasPair(S);
    const { mCtx, bCtx, rCtx } = p;
    const rng = makeRng(20260418);

    bCtx.fillStyle = 'rgb(128,128,128)';
    bCtx.fillRect(0, 0, S, S);
    rCtx.fillStyle = 'rgb(208,208,208)';
    rCtx.fillRect(0, 0, S, S);

    // --- Q0: Exterior Plaster Wall (top 76%) & Cut-Stone Foundation (bottom 24%) ---
    {
      const fndTop = Math.round(H * 0.76); // y = 389
      // Plaster wall gradient: base L=0.73 -> rain-drip & mud-splash ground AO L=0.34 at bottom
      const wg = mCtx.createLinearGradient(0, 0, 0, fndTop);
      wg.addColorStop(0.0, oklchCss(0.66, 0.018, 82)); // subtle under-eave top shadow
      wg.addColorStop(0.14, oklchCss(0.73, 0.018, 84));
      wg.addColorStop(0.72, oklchCss(0.70, 0.020, 82));
      wg.addColorStop(0.90, oklchCss(0.52, 0.025, 76));
      wg.addColorStop(1.0, oklchCss(0.34, 0.028, 72));
      mCtx.fillStyle = wg;
      mCtx.fillRect(0, 0, H, fndTop);

      bCtx.fillStyle = 'rgb(148,148,148)';
      bCtx.fillRect(0, 0, H, fndTop);
      rCtx.fillStyle = 'rgb(212,212,212)'; // roughness ~0.83
      rCtx.fillRect(0, 0, H, fndTop);

      // Plaster trowel arcs & sand grain micro-relief
      for (let i = 0; i < 180; i++) {
        const tx = rng() * H;
        const ty = rng() * (fndTop - 12);
        const rad = 18 + rng() * 36;
        const isLight = rng() > 0.5;
        mCtx.strokeStyle = isLight ? 'rgba(220,215,204,0.12)' : 'rgba(90,82,70,0.10)';
        mCtx.lineWidth = 3 + rng() * 5;
        mCtx.beginPath();
        mCtx.arc(tx, ty, rad, rng() * Math.PI, rng() * Math.PI + 1.4);
        mCtx.stroke();

        const bh = isLight ? 166 : 132;
        bCtx.strokeStyle = `rgba(${bh},${bh},${bh},0.35)`;
        bCtx.lineWidth = 4;
        bCtx.stroke();
      }
      // Subtle rain-drip streaks near base of plaster
      for (let i = 0; i < 75; i++) {
        const sx = rng() * H;
        const len = 24 + rng() * 64;
        mCtx.strokeStyle = 'rgba(42,36,28,0.14)';
        mCtx.lineWidth = 1.5 + rng() * 2.5;
        mCtx.beginPath();
        mCtx.moveTo(sx, fndTop);
        mCtx.lineTo(sx + (rng() - 0.5) * 5, fndTop - len);
        mCtx.stroke();
      }

      // Lower 24%: Cut-stone foundation masonry (L=0.38..0.50, mortar grooves L=0.18)
      mCtx.fillStyle = oklchCss(0.18, 0.02, 72);
      mCtx.fillRect(0, fndTop, H, H - fndTop);
      bCtx.fillStyle = 'rgb(34,34,34)';
      bCtx.fillRect(0, fndTop, H, H - fndTop);
      rCtx.fillStyle = 'rgb(228,228,228)';
      bCtx.fillRect(0, fndTop, H, H - fndTop);

      const rows = 3;
      const rh = (H - fndTop) / rows;
      for (let r = 0; r < rows; r++) {
        const cols = 5;
        const cw = H / cols;
        const shift = (r % 2) * cw * 0.48;
        for (let c = -1; c <= cols; c++) {
          const bx = Math.max(0, c * cw + shift + 2.5);
          const bxEnd = Math.min(H, (c + 1) * cw + shift - 2.5);
          const bw = bxEnd - bx;
          if (bw <= 4) continue;
          const by = fndTop + r * rh + 2.5;
          const bh = rh - 5;
          const sL = 0.38 + rng() * 0.12;
          const sh = 68 + rng() * 32;
          mCtx.fillStyle = oklchCss(sL, 0.025, sh);
          mCtx.fillRect(bx, by, bw, bh);
          // Chiseled stone inner face
          mCtx.fillStyle = oklchCss(Math.min(0.52, sL + 0.03), 0.022, sh);
          mCtx.fillRect(bx + 3, by + 3, Math.max(1, bw - 6), Math.max(1, bh - 6));

          const bv = 165 + Math.round(rng() * 55);
          bCtx.fillStyle = 'rgb(115,115,115)';
          bCtx.fillRect(bx, by, bw, bh);
          bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
          bCtx.fillRect(bx + 3, by + 3, Math.max(1, bw - 6), Math.max(1, bh - 6));

          const rv = 196 + Math.round(rng() * 28);
          rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
          rCtx.fillRect(bx, by, bw, bh);
        }
      }
    }

    // --- Q1: Yakisugi/Hinoki Timber (512..648), 7-Bar Lattice Sliding Door (648..848), Noren (848..1024) ---
    {
      // Sub-band A: Aged dark hinoki / yakisugi beams & posts (x: 512..648, y: 0..512)
      mCtx.fillStyle = oklchCss(0.28, 0.055, 54);
      mCtx.fillRect(H, 0, 136, H);
      bCtx.fillStyle = 'rgb(122,122,122)';
      bCtx.fillRect(H, 0, 136, H);
      rCtx.fillStyle = 'rgb(198,198,198)';
      rCtx.fillRect(H, 0, 136, H);

      for (let g = 0; g < 46; g++) {
        const gx = H + 3 + rng() * 130;
        const lVal = 0.22 + rng() * 0.11;
        mCtx.strokeStyle = oklchCss(lVal, 0.052, 52 + rng() * 8, 0.55);
        mCtx.lineWidth = 1.4 + rng() * 2.4;
        mCtx.beginPath();
        mCtx.moveTo(gx, 0);
        mCtx.bezierCurveTo(gx + (rng() - 0.5) * 8, H * 0.33, gx + (rng() - 0.5) * 8, H * 0.66, gx, H);
        mCtx.stroke();

        const bh = Math.round(92 + (lVal - 0.22) * 520);
        bCtx.strokeStyle = `rgba(${bh},${bh},${bh},0.55)`;
        bCtx.lineWidth = 2;
        bCtx.stroke();
      }

      // Sub-band B: Lattice Sliding Entrance Door (格子引き戸, x: 648..848, y: 0..512)
      const dx0 = 648;
      const dw = 200;
      // Deep recess background behind mullions (L=0.16 lower, warm amber hint in upper lattice)
      const dg = mCtx.createLinearGradient(0, 0, 0, H * 0.66);
      dg.addColorStop(0, oklchCss(0.24, 0.045, 64));
      dg.addColorStop(0.5, oklchCss(0.32, 0.065, 68));
      dg.addColorStop(1, oklchCss(0.16, 0.03, 55));
      mCtx.fillStyle = dg;
      mCtx.fillRect(dx0, 0, dw, H);
      bCtx.fillStyle = 'rgb(44,44,44)';
      bCtx.fillRect(dx0, 0, dw, H);
      rCtx.fillStyle = 'rgb(186,186,186)';
      rCtx.fillRect(dx0, 0, dw, H);

      // Lower waist kick-board (腰板, bottom 34% of door)
      const waistY = Math.round(H * 0.64);
      mCtx.fillStyle = oklchCss(0.31, 0.070, 56);
      mCtx.fillRect(dx0 + 10, waistY, dw - 20, H - waistY - 10);
      bCtx.fillStyle = 'rgb(148,148,148)';
      bCtx.fillRect(dx0 + 10, waistY, dw - 20, H - waistY - 10);
      for (let px = dx0 + 16; px < dx0 + dw - 16; px += 22) {
        mCtx.fillStyle = oklchCss(0.20, 0.045, 52);
        mCtx.fillRect(px, waistY + 4, 2.5, H - waistY - 16);
        bCtx.fillStyle = 'rgb(75,75,75)';
        bCtx.fillRect(px, waistY + 4, 3, H - waistY - 16);
      }

      // Outer door stiles & horizontal transoms
      mCtx.fillStyle = oklchCss(0.34, 0.075, 56);
      // Left & right stiles + center meeting stile
      mCtx.fillRect(dx0, 0, 14, H);
      mCtx.fillRect(dx0 + dw - 14, 0, 14, H);
      mCtx.fillRect(dx0 + dw * 0.5 - 5, 0, 10, H);
      // Top, mid-rail, waist-rail, bottom rail
      [0, H * 0.21, H * 0.42, waistY - 6, H - 14].forEach((ry) => {
        mCtx.fillRect(dx0, ry, dw, 12);
        bCtx.fillStyle = 'rgb(198,198,198)';
        bCtx.fillRect(dx0, ry, dw, 12);
      });
      bCtx.fillStyle = 'rgb(212,212,212)';
      bCtx.fillRect(dx0, 0, 14, H);
      bCtx.fillRect(dx0 + dw - 14, 0, 14, H);
      bCtx.fillRect(dx0 + dw * 0.5 - 5, 0, 10, H);

      // 7 crisp vertical lattice mullions (縦桟7本)
      for (let m = 1; m <= 7; m++) {
        const mx = dx0 + 14 + ((dw - 28) * m) / 8 - 3.5;
        mCtx.fillStyle = oklchCss(0.36, 0.078, 57);
        mCtx.fillRect(mx, 10, 7, waistY - 14);
        // Side shadow along each mullion
        mCtx.fillStyle = oklchCss(0.16, 0.03, 52);
        mCtx.fillRect(mx + 7, 10, 2.5, waistY - 14);

        bCtx.fillStyle = 'rgb(220,220,220)';
        bCtx.fillRect(mx, 10, 7, waistY - 14);
      }

      // Sub-band C: Dyed Linen Noren Curtain (x: 848..1024, y: 0..512)
      // Top half (y: 0..256) Indigo (藍染め), Bottom half (y: 256..512) Madder (茜染め)
      const nx0 = 848;
      const nw = S - nx0; // 176
      [
        { y0: 0, baseL: 0.30, baseC: 0.082, baseH: 254 },
        { y0: 256, baseL: 0.40, baseC: 0.132, baseH: 27 }
      ].forEach((panel) => {
        const ng = mCtx.createLinearGradient(0, panel.y0, 0, panel.y0 + 256);
        ng.addColorStop(0, oklchCss(panel.baseL - 0.05, panel.baseC, panel.baseH));
        ng.addColorStop(0.35, oklchCss(panel.baseL + 0.03, panel.baseC, panel.baseH));
        ng.addColorStop(1, oklchCss(panel.baseL - 0.03, panel.baseC, panel.baseH));
        mCtx.fillStyle = ng;
        mCtx.fillRect(nx0, panel.y0, nw, 256);

        bCtx.fillStyle = 'rgb(142,142,142)';
        bCtx.fillRect(nx0, panel.y0, nw, 256);
        rCtx.fillStyle = 'rgb(228,228,228)';
        rCtx.fillRect(nx0, panel.y0, nw, 256);

        // Linen weave cross-threads
        for (let wy = panel.y0; wy < panel.y0 + 256; wy += 5) {
          bCtx.fillStyle = wy % 10 === 0 ? 'rgba(182,182,182,0.45)' : 'rgba(102,102,102,0.45)';
          bCtx.fillRect(nx0, wy, nw, 2);
        }
        for (let wx = nx0; wx < S; wx += 5) {
          bCtx.fillStyle = wx % 10 === 0 ? 'rgba(176,176,176,0.38)' : 'rgba(108,108,108,0.38)';
          bCtx.fillRect(wx, panel.y0, 2, 256);
        }

        // Noren split slits (3 panels) + wordless geometric ring emblem in center
        [nx0 + nw * 0.33, nx0 + nw * 0.67].forEach((sx) => {
          mCtx.fillStyle = oklchCss(0.15, 0.03, panel.baseH);
          mCtx.fillRect(sx - 2, panel.y0 + 38, 4, 218);
          bCtx.fillStyle = 'rgb(36,36,36)';
          bCtx.fillRect(sx - 2, panel.y0 + 38, 4, 218);
        });

        // Pure geometric ring & diamond crest (zero characters or digits!)
        const cx = nx0 + nw * 0.5;
        const cy = panel.y0 + 132;
        mCtx.strokeStyle = oklchCss(0.75, 0.025, 84, 0.86);
        mCtx.lineWidth = 5;
        mCtx.beginPath();
        mCtx.arc(cx, cy, 22, 0, Math.PI * 2);
        mCtx.stroke();
        mCtx.beginPath();
        mCtx.moveTo(cx, cy - 11);
        mCtx.lineTo(cx + 11, cy);
        mCtx.lineTo(cx, cy + 11);
        mCtx.lineTo(cx - 11, cy);
        mCtx.closePath();
        mCtx.stroke();
      });
    }

    // --- Q2: Hon-Gawara Clay Roof Tiles (x: 0..512, y: 512..1024 -> u:0..0.5, v:0..0.5) ---
    {
      mCtx.fillStyle = oklchCss(0.24, 0.015, 250);
      mCtx.fillRect(0, H, H, H);
      bCtx.fillStyle = 'rgb(52,52,52)';
      bCtx.fillRect(0, H, H, H);
      rCtx.fillStyle = 'rgb(122,122,122)';
      rCtx.fillRect(0, H, H, H);

      const cols = 9;
      const rows = 8;
      const cw = H / cols;
      const rh = H / rows;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * cw;
          const y = H + r * rh;
          const dL = (rng() - 0.5) * 0.10; // +/- 0.05 per-tile kiln variation

          // Flat pan tile (平瓦: concave trough valley L=0.18 -> mid L=0.46)
          const panW = cw * 0.68;
          const pg = mCtx.createLinearGradient(x, y, x + panW, y);
          pg.addColorStop(0.0, oklchCss(clamp01(0.22 + dL), 0.012, 248));
          pg.addColorStop(0.35, oklchCss(clamp01(0.45 + dL), 0.012, 245));
          pg.addColorStop(0.75, oklchCss(clamp01(0.48 + dL), 0.012, 245));
          pg.addColorStop(1.0, oklchCss(clamp01(0.18 + dL * 0.5), 0.012, 250));
          mCtx.fillStyle = pg;
          mCtx.fillRect(x, y, panW, rh - 3);

          const pbg = bCtx.createLinearGradient(x, y, x + panW, y);
          pbg.addColorStop(0.0, 'rgb(88,88,88)');
          pbg.addColorStop(0.5, 'rgb(138,138,138)');
          pbg.addColorStop(1.0, 'rgb(74,74,74)');
          bCtx.fillStyle = pbg;
          bCtx.fillRect(x, y, panW, rh - 3);

          // Round cap tile (丸瓦: high convex ridge crest L=0.62 -> deep flank valley L=0.18)
          const capX = x + panW * 0.88;
          const capW = cw - panW * 0.82;
          const cg = mCtx.createLinearGradient(capX, y, capX + capW, y);
          cg.addColorStop(0.0, oklchCss(0.18, 0.012, 250));
          cg.addColorStop(0.42, oklchCss(clamp01(0.62 + dL), 0.012, 242));
          cg.addColorStop(0.68, oklchCss(clamp01(0.54 + dL), 0.012, 245));
          cg.addColorStop(1.0, oklchCss(0.18, 0.012, 250));
          mCtx.fillStyle = cg;
          mCtx.fillRect(capX, y, capW, rh - 2);

          const cbg = bCtx.createLinearGradient(capX, y, capX + capW, y);
          cbg.addColorStop(0.0, 'rgb(64,64,64)');
          cbg.addColorStop(0.48, 'rgb(244,244,244)');
          cbg.addColorStop(1.0, 'rgb(58,58,58)');
          bCtx.fillStyle = cbg;
          bCtx.fillRect(capX, y, capW, rh - 2);

          // Course overlap step shadow at bottom of tile row
          mCtx.fillStyle = 'rgba(12, 15, 18, 0.62)';
          mCtx.fillRect(x, y + rh - 5, cw, 5);
          bCtx.fillStyle = 'rgb(28,28,28)';
          bCtx.fillRect(x, y + rh - 5, cw, 5);

          // Glaze sheen roughness variation (0.36..0.62 -> rgb 92..158)
          const pr = Math.round((0.44 + rng() * 0.18) * 255);
          const cr = Math.round((0.36 + rng() * 0.14) * 255);
          rCtx.fillStyle = `rgb(${pr},${pr},${pr})`;
          rCtx.fillRect(x, y, panW, rh);
          rCtx.fillStyle = `rgb(${cr},${cr},${cr})`;
          rCtx.fillRect(capX, y, capW, rh);
        }
      }
    }

    // --- Q3: Warm Washi Shoji Window (512..768, 512..1024) + Brick/Stone Chimney (768..1024, 512..1024) ---
    {
      // Left half: Shoji paper with warm interior lantern glow (center oklch(0.82,0.10,76) -> corner oklch(0.62,0.08,68))
      const sx0 = H;
      const sw = 256;
      const sg = mCtx.createRadialGradient(sx0 + sw * 0.5, H + H * 0.48, 16, sx0 + sw * 0.5, H + H * 0.5, sw * 0.72);
      sg.addColorStop(0.0, oklchCss(0.82, 0.10, 76));
      sg.addColorStop(0.55, oklchCss(0.73, 0.092, 73));
      sg.addColorStop(1.0, oklchCss(0.62, 0.08, 68));
      mCtx.fillStyle = sg;
      mCtx.fillRect(sx0, H, sw, H);

      bCtx.fillStyle = 'rgb(112,112,112)';
      bCtx.fillRect(sx0, H, sw, H);
      rCtx.fillStyle = 'rgb(184,184,184)';
      rCtx.fillRect(sx0, H, sw, H);

      // Shoji timber outer frame & delicate lattice grid
      mCtx.fillStyle = oklchCss(0.26, 0.055, 54);
      mCtx.fillRect(sx0, H, sw, 16);
      mCtx.fillRect(sx0, S - 16, sw, 16);
      mCtx.fillRect(sx0, H, 16, H);
      mCtx.fillRect(sx0 + sw - 16, H, 16, H);

      bCtx.fillStyle = 'rgb(208,208,208)';
      bCtx.fillRect(sx0, H, sw, 16);
      bCtx.fillRect(sx0, S - 16, sw, 16);
      bCtx.fillRect(sx0, H, 16, H);
      bCtx.fillRect(sx0 + sw - 16, H, 16, H);

      for (let c = 1; c <= 3; c++) {
        const mx = sx0 + (sw * c) / 4 - 3;
        mCtx.fillStyle = oklchCss(0.28, 0.055, 54);
        mCtx.fillRect(mx, H + 12, 6, H - 24);
        bCtx.fillStyle = 'rgb(188,188,188)';
        bCtx.fillRect(mx, H + 12, 6, H - 24);
      }
      for (let r = 1; r <= 4; r++) {
        const my = H + (H * r) / 5 - 2.5;
        mCtx.fillStyle = oklchCss(0.28, 0.055, 54);
        mCtx.fillRect(sx0 + 12, my, sw - 24, 5);
        bCtx.fillStyle = 'rgb(188,188,188)';
        bCtx.fillRect(sx0 + 12, my, sw - 24, 5);
      }

      // Right half: Soot-weathered red-brown brick / split-stone chimney (x: 768..1024, y: 512..1024)
      const cx0 = 768;
      const cw = 256;
      mCtx.fillStyle = oklchCss(0.18, 0.025, 42);
      mCtx.fillRect(cx0, H, cw, H);
      bCtx.fillStyle = 'rgb(34,34,34)';
      bCtx.fillRect(cx0, H, cw, H);
      rCtx.fillStyle = 'rgb(232,232,232)';
      rCtx.fillRect(cx0, H, cw, H);

      const bRows = 14;
      const brh = H / bRows;
      for (let r = 0; r < bRows; r++) {
        const bCols = 4;
        const bcw = cw / bCols;
        const shift = (r % 2) * bcw * 0.5;
        const sootFactor = r < 3 ? (3 - r) * 0.055 : 0; // Soot darkening near chimney top
        for (let c = -1; c <= bCols; c++) {
          const bx = Math.max(cx0 + 2, cx0 + c * bcw + shift + 2.5);
          const bxEnd = Math.min(S - 2, cx0 + (c + 1) * bcw + shift - 2.5);
          const bw = bxEnd - bx;
          if (bw <= 4) continue;
          const by = H + r * brh + 2.5;
          const bh = brh - 5;

          const bL = Math.max(0.20, 0.38 + (rng() - 0.5) * 0.11 - sootFactor);
          const bC = Math.max(0.03, 0.09 - sootFactor * 0.5 + (rng() - 0.5) * 0.025);
          const bH = 34 + (rng() - 0.5) * 12;
          mCtx.fillStyle = oklchCss(bL, bC, bH);
          mCtx.fillRect(bx, by, bw, bh);

          const hv = 172 + Math.round(rng() * 56);
          bCtx.fillStyle = 'rgb(112,112,112)';
          bCtx.fillRect(bx, by, bw, bh);
          bCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
          bCtx.fillRect(bx + 2, by + 2, Math.max(1, bw - 4), Math.max(1, bh - 4));

          const rv = 205 + Math.round(rng() * 30);
          rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
          rCtx.fillRect(bx, by, bw, bh);
        }
      }
    }

    overlayNoise(mCtx, S, 0.07, 'overlay');
    overlayNoise(bCtx, S, 0.09, 'overlay');

    return finalizeTextureSet(p, 1, 1, 2.35, true);
  }

  // -------------------------------------------------------------------------
  // 3. Tree Atlas Generator (1024x1024):
  //    Lower half (v:0..0.5 -> Canvas y:512..1024): Furrowed Bark, Knots & Root Moss
  //    Upper half (v:0.5..1.0 -> Canvas y:0..512): 3-Depth-Layer Leaf Clusters
  // -------------------------------------------------------------------------
  function generateTreeAtlasSet(size) {
    const S = size || 1024;
    const H = S * 0.5;
    const p = makeCanvasPair(S);
    const { mCtx, bCtx, rCtx } = p;
    const rng = makeRng(884217);

    // --- Upper Half (y: 0..512 -> v: 0.5..1.0): 3-Layer Foliage Canopy ---
    // Layer 1: Deep branch interior shadow (L=0.19..0.23)
    mCtx.fillStyle = oklchCss(0.20, 0.065, 146);
    mCtx.fillRect(0, 0, S, H);
    bCtx.fillStyle = 'rgb(52,52,52)';
    bCtx.fillRect(0, 0, S, H);
    rCtx.fillStyle = 'rgb(172,172,172)';
    rCtx.fillRect(0, 0, S, H);

    // Dark interior twigs
    for (let t = 0; t < 55; t++) {
      const tx = rng() * S;
      const ty = rng() * (H - 20);
      mCtx.strokeStyle = oklchCss(0.18, 0.035, 62, 0.75);
      mCtx.lineWidth = 3 + rng() * 4;
      mCtx.beginPath();
      mCtx.moveTo(tx, ty);
      mCtx.lineTo(tx + (rng() - 0.5) * 90, ty + (rng() - 0.5) * 70);
      mCtx.stroke();
    }

    const drawLeafBlade = (cx, cy, len, wid, rot, L, C, h, heightVal, roughVal) => {
      mCtx.save();
      mCtx.translate(cx, cy);
      mCtx.rotate(rot);
      mCtx.fillStyle = oklchCss(L, C, h, 0.94);
      mCtx.beginPath();
      mCtx.moveTo(-len * 0.5, 0);
      mCtx.quadraticCurveTo(-len * 0.1, -wid, len * 0.5, 0);
      mCtx.quadraticCurveTo(-len * 0.1, wid, -len * 0.5, 0);
      mCtx.closePath();
      mCtx.fill();

      // Leaf midrib highlight
      mCtx.strokeStyle = oklchCss(Math.min(0.60, L + 0.06), C * 0.85, h - 4, 0.65);
      mCtx.lineWidth = 1.3;
      mCtx.beginPath();
      mCtx.moveTo(-len * 0.42, 0);
      mCtx.lineTo(len * 0.38, 0);
      mCtx.stroke();
      mCtx.restore();

      bCtx.save();
      bCtx.translate(cx, cy);
      bCtx.rotate(rot);
      bCtx.fillStyle = `rgb(${heightVal},${heightVal},${heightVal})`;
      bCtx.beginPath();
      bCtx.moveTo(-len * 0.48, 0);
      bCtx.quadraticCurveTo(-len * 0.1, -wid * 0.9, len * 0.48, 0);
      bCtx.quadraticCurveTo(-len * 0.1, wid * 0.9, -len * 0.48, 0);
      bCtx.closePath();
      bCtx.fill();
      bCtx.restore();

      rCtx.save();
      rCtx.translate(cx, cy);
      rCtx.rotate(rot);
      rCtx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
      rCtx.fillRect(-len * 0.35, -wid * 0.7, len * 0.7, wid * 1.4);
      rCtx.restore();
    };

    // Layer 2: Mid-depth shaded foliage sprays (L=0.31..0.42)
    for (let i = 0; i < 620; i++) {
      const lx = rng() * S;
      const ly = 8 + rng() * (H - 18);
      drawLeafBlade(
        lx,
        ly,
        26 + rng() * 22,
        8 + rng() * 6,
        rng() * Math.PI * 2,
        0.31 + rng() * 0.11,
        0.105 + rng() * 0.025,
        136 + rng() * 14,
        118 + Math.round(rng() * 44),
        158
      );
    }

    // Layer 3: Sunlit outer leaf clusters (L=0.45..0.58, roughness=0.62 -> rgb 158)
    for (let i = 0; i < 540; i++) {
      const lx = rng() * S;
      const ly = 8 + rng() * (H - 18);
      drawLeafBlade(
        lx,
        ly,
        20 + rng() * 18,
        6.5 + rng() * 5,
        rng() * Math.PI * 2,
        0.45 + rng() * 0.13,
        0.120 + rng() * 0.025,
        128 + rng() * 14,
        182 + Math.round(rng() * 58),
        152 + Math.round(rng() * 14)
      );
    }

    // --- Lower Half (y: 512..1024 -> v: 0..0.5): Deeply Furrowed Bark & Mossy Root Base ---
    mCtx.fillStyle = oklchCss(0.31, 0.055, 58);
    mCtx.fillRect(0, H, S, H);
    bCtx.fillStyle = 'rgb(136,136,136)';
    bCtx.fillRect(0, H, S, H);
    rCtx.fillStyle = 'rgb(230,230,230)'; // roughness = 0.90
    rCtx.fillRect(0, H, S, H);

    // Vertical bark ridges & deep dark fissures (L=0.16)
    for (let i = 0; i < 190; i++) {
      const bx = rng() * S;
      const isFissure = i % 3 === 0;
      const bL = isFissure ? 0.16 + rng() * 0.04 : 0.34 + rng() * 0.08;
      const lw = isFissure ? 3.5 + rng() * 4.5 : 5 + rng() * 7;
      mCtx.strokeStyle = oklchCss(bL, isFissure ? 0.035 : 0.058, 54 + rng() * 10, 0.85);
      mCtx.lineWidth = lw;
      mCtx.beginPath();
      mCtx.moveTo(bx, H + 4);
      mCtx.bezierCurveTo(
        bx + (rng() - 0.5) * 26, H + H * 0.34,
        bx + (rng() - 0.5) * 26, H + H * 0.68,
        bx + (rng() - 0.5) * 14, S
      );
      mCtx.stroke();

      const hv = isFissure ? 38 + Math.round(rng() * 26) : 168 + Math.round(rng() * 52);
      bCtx.strokeStyle = `rgba(${hv},${hv},${hv},0.82)`;
      bCtx.lineWidth = lw;
      bCtx.stroke();
    }

    // Bark knots (節)
    for (let k = 0; k < 10; k++) {
      const kx = 40 + rng() * (S - 80);
      const ky = H + 50 + rng() * (H - 130);
      const kr = 12 + rng() * 14;
      mCtx.strokeStyle = oklchCss(0.17, 0.035, 50);
      mCtx.lineWidth = 4;
      mCtx.beginPath();
      mCtx.ellipse(kx, ky, kr * 0.72, kr * 1.3, 0, 0, Math.PI * 2);
      mCtx.stroke();

      bCtx.fillStyle = 'rgb(48,48,48)';
      bCtx.beginPath();
      bCtx.ellipse(kx, ky, kr * 0.5, kr * 0.9, 0, 0, Math.PI * 2);
      bCtx.fill();
    }

    // Velvety green moss creeping up root flare base (bottom of canvas -> v near 0)
    const mossG = mCtx.createLinearGradient(0, S - 110, 0, S);
    mossG.addColorStop(0, oklchCss(0.32, 0.085, 136, 0.0));
    mossG.addColorStop(0.55, oklchCss(0.32, 0.085, 136, 0.58));
    mossG.addColorStop(1, oklchCss(0.27, 0.075, 138, 0.92));
    mCtx.fillStyle = mossG;
    mCtx.fillRect(0, S - 110, S, 110);

    overlayNoise(mCtx, S, 0.08, 'overlay');
    overlayNoise(bCtx, S, 0.12, 'overlay');

    return finalizeTextureSet(p, 1, 1, 2.15, true);
  }

  // -------------------------------------------------------------------------
  // 4. Villager & Carrier Multi-Region Atlas (1024x1024):
  //    Q0 (u:0..0.5, v:0.5..1.0 -> Canvas 0..512, 0..512): Face Skin & Smiling Features
  //    Q1 (u:0.5..1.0, v:0.5..1.0 -> Canvas 512..1024, 0..512): Woven Kimono Pattern (Tintable)
  //    Q2 (u:0..0.5, v:0..0.5 -> Canvas 0..512, 512..1024): Dark Hair (left) + Woven Bamboo Basket/Hat (right)
  //    Q3 (u:0.5..1.0, v:0..0.5 -> Canvas 512..1024, 512..1024): Brocade Obi & Collar (top) + Tabi & Geta (bottom)
  // -------------------------------------------------------------------------
  function generateVillagerAtlasSet(size) {
    const S = size || 1024;
    const H = S * 0.5;
    const p = makeCanvasPair(S);
    const { mCtx, bCtx, rCtx } = p;
    const rng = makeRng(5152026);

    bCtx.fillStyle = 'rgb(128,128,128)';
    bCtx.fillRect(0, 0, S, S);
    rCtx.fillStyle = 'rgb(190,190,190)';
    rCtx.fillRect(0, 0, S, S);

    // --- Q0: Face Skin & Cheerful Expression (0..512, 0..512; front face at u=0.25, v=0.74 -> x=256, y=266) ---
    {
      mCtx.fillStyle = oklchCss(0.76, 0.055, 72);
      mCtx.fillRect(0, 0, H, H);
      rCtx.fillStyle = 'rgb(156,156,156)'; // smooth skin roughness ~0.61
      rCtx.fillRect(0, 0, H, H);

      // Rosy cheeks
      [204, 308].forEach((cx) => {
        const cg = mCtx.createRadialGradient(cx, 286, 2, cx, 286, 26);
        cg.addColorStop(0, oklchCss(0.65, 0.135, 24, 0.65));
        cg.addColorStop(1, oklchCss(0.76, 0.055, 72, 0.0));
        mCtx.fillStyle = cg;
        mCtx.beginPath();
        mCtx.arc(cx, 286, 26, 0, Math.PI * 2);
        mCtx.fill();
      });

      // Crisp dark smiling eye arcs + soft eyebrows + cute small mouth
      mCtx.strokeStyle = oklchCss(0.18, 0.025, 48);
      mCtx.lineCap = 'round';

      // Eyes
      mCtx.lineWidth = 7.5;
      [216, 296].forEach((ex) => {
        mCtx.beginPath();
        mCtx.arc(ex, 262, 16, Math.PI * 1.12, Math.PI * 1.88);
        mCtx.stroke();
      });
      // Eyebrows
      mCtx.lineWidth = 4.5;
      [214, 298].forEach((ex, idx) => {
        mCtx.beginPath();
        mCtx.arc(ex, 236, 15, Math.PI * (idx === 0 ? 1.18 : 1.12), Math.PI * (idx === 0 ? 1.88 : 1.82));
        mCtx.stroke();
      });
      // Small cheerful smile
      mCtx.strokeStyle = oklchCss(0.36, 0.11, 24);
      mCtx.lineWidth = 5.5;
      mCtx.beginPath();
      mCtx.arc(256, 284, 13, Math.PI * 0.16, Math.PI * 0.84);
      mCtx.stroke();
    }

    // --- Q1: Woven Kimono Fabric (512..1024, 0..512) - Neutral mid-light grey-ivory for per-instance tinting ---
    {
      mCtx.fillStyle = oklchCss(0.68, 0.008, 82);
      mCtx.fillRect(H, 0, H, H);
      bCtx.fillStyle = 'rgb(132,132,132)';
      bCtx.fillRect(H, 0, H, H);
      rCtx.fillStyle = 'rgb(218,218,218)'; // matte woven cotton/silk roughness ~0.85
      rCtx.fillRect(H, 0, H, H);

      // Subtle Ichimatsu + Asanoha / Seigaiha geometric weave motifs (text-free)
      const step = 32;
      for (let y = 8; y < H - 8; y += step) {
        for (let x = H + 8; x < S - 8; x += step) {
          if (((x / step + y / step) | 0) % 2 === 0) {
            mCtx.fillStyle = 'rgba(255,252,245,0.14)';
            mCtx.fillRect(x, y, step, step);
          }
          const cx = x + step * 0.5;
          const cy = y + step * 0.5;
          mCtx.strokeStyle = 'rgba(70,66,60,0.22)';
          mCtx.lineWidth = 1.6;
          mCtx.beginPath();
          mCtx.arc(cx, cy, step * 0.36, Math.PI, Math.PI * 2);
          mCtx.stroke();
          mCtx.beginPath();
          mCtx.arc(cx, cy, step * 0.20, Math.PI, Math.PI * 2);
          mCtx.stroke();

          bCtx.strokeStyle = 'rgb(168,168,168)';
          bCtx.lineWidth = 1.8;
          bCtx.beginPath();
          bCtx.arc(cx, cy, step * 0.36, Math.PI, Math.PI * 2);
          bCtx.stroke();
        }
      }
      // Fine cloth warp/weft thread lines
      for (let t = 0; t < H; t += 4) {
        bCtx.fillStyle = t % 8 === 0 ? 'rgba(154,154,154,0.30)' : 'rgba(104,104,104,0.30)';
        bCtx.fillRect(H, t, H, 2);
      }
    }

    // --- Q2: Glossy Dark Hair (0..256, 512..1024) + Woven Bamboo Basket / Sugegasa (256..512, 512..1024) ---
    {
      // Left: Glossy dark hair strands (L=0.19)
      mCtx.fillStyle = oklchCss(0.19, 0.018, 250);
      mCtx.fillRect(0, H, 256, H);
      bCtx.fillStyle = 'rgb(124,124,124)';
      bCtx.fillRect(0, H, 256, H);
      rCtx.fillStyle = 'rgb(108,108,108)'; // hair sheen roughness ~0.42
      rCtx.fillRect(0, H, 256, H);

      for (let s = 0; s < 95; s++) {
        const hx = rng() * 252;
        mCtx.strokeStyle = oklchCss(0.14 + rng() * 0.11, 0.02, 248, 0.65);
        mCtx.lineWidth = 2 + rng() * 2.5;
        mCtx.beginPath();
        mCtx.moveTo(hx, H);
        mCtx.lineTo(hx + (rng() - 0.5) * 10, S);
        mCtx.stroke();

        const hv = 96 + Math.round(rng() * 68);
        bCtx.strokeStyle = `rgb(${hv},${hv},${hv})`;
        bCtx.lineWidth = 2;
        bCtx.stroke();
      }

      // Right: Plaited bamboo basket & sedge weave (oklch(0.62, 0.088, 78))
      mCtx.fillStyle = oklchCss(0.24, 0.045, 64);
      mCtx.fillRect(256, H, 256, H);
      bCtx.fillStyle = 'rgb(48,48,48)';
      bCtx.fillRect(256, H, 256, H);
      rCtx.fillStyle = 'rgb(192,192,192)';
      rCtx.fillRect(256, H, 256, H);

      const strip = 16;
      for (let r = 0; r < H / strip; r++) {
        for (let c = 0; c < 256 / strip; c++) {
          const bx = 256 + c * strip;
          const by = H + r * strip;
          const horiz = (r + c) % 2 === 0;
          const bL = 0.56 + ((r * 7 + c * 3) % 5) * 0.028;
          mCtx.fillStyle = oklchCss(bL, 0.086, 78);
          if (horiz) {
            mCtx.fillRect(bx + 1, by + 2.5, strip - 2, strip - 5);
            bCtx.fillStyle = 'rgb(210,210,210)';
            bCtx.fillRect(bx + 1, by + 2.5, strip - 2, strip - 5);
          } else {
            mCtx.fillRect(bx + 2.5, by + 1, strip - 5, strip - 2);
            bCtx.fillStyle = 'rgb(176,176,176)';
            bCtx.fillRect(bx + 2.5, by + 1, strip - 5, strip - 2);
          }
        }
      }
    }

    // --- Q3: Brocade Obi & Collar (512..1024, 512..768) + White Tabi & Wooden Geta (512..1024, 768..1024) ---
    {
      // Top-left (512..768, 512..768): Brocade Obi sash
      mCtx.fillStyle = oklchCss(0.36, 0.115, 28);
      mCtx.fillRect(H, H, 256, 256);
      bCtx.fillStyle = 'rgb(144,144,144)';
      bCtx.fillRect(H, H, 256, 256);
      rCtx.fillStyle = 'rgb(150,150,150)';
      rCtx.fillRect(H, H, 256, 256);

      for (let y = H + 16; y < H + 240; y += 32) {
        for (let x = H + 16; x < H + 240; x += 32) {
          mCtx.strokeStyle = oklchCss(0.68, 0.125, 80, 0.85);
          mCtx.lineWidth = 3;
          mCtx.beginPath();
          mCtx.moveTo(x, y - 10);
          mCtx.lineTo(x + 10, y);
          mCtx.lineTo(x, y + 10);
          mCtx.lineTo(x - 10, y);
          mCtx.closePath();
          mCtx.stroke();

          bCtx.strokeStyle = 'rgb(212,212,212)';
          bCtx.lineWidth = 3;
          bCtx.stroke();
        }
      }

      // Top-right (768..1024, 512..768): Layered white under-collar (重ね襟, L=0.76)
      mCtx.fillStyle = oklchCss(0.76, 0.018, 84);
      mCtx.fillRect(768, H, 256, 256);
      mCtx.fillStyle = oklchCss(0.45, 0.125, 27);
      mCtx.fillRect(768, H + 180, 256, 76);

      // Bottom-left (512..768, 768..1024): White cotton Tabi socks (L=0.75)
      mCtx.fillStyle = oklchCss(0.75, 0.015, 84);
      mCtx.fillRect(H, 768, 256, 256);
      rCtx.fillStyle = 'rgb(220,220,220)';
      rCtx.fillRect(H, 768, 256, 256);

      // Bottom-right (768..1024, 768..1024): Dark cedar Geta sandals
      mCtx.fillStyle = oklchCss(0.30, 0.058, 55);
      mCtx.fillRect(768, 768, 256, 256);
      rCtx.fillStyle = 'rgb(196,196,196)';
      rCtx.fillRect(768, 768, 256, 256);
      for (let g = 0; g < 24; g++) {
        const gx = 772 + rng() * 248;
        mCtx.strokeStyle = oklchCss(0.23 + rng() * 0.10, 0.05, 54, 0.6);
        mCtx.lineWidth = 2;
        mCtx.beginPath();
        mCtx.moveTo(gx, 768);
        mCtx.lineTo(gx, S);
        mCtx.stroke();
      }
    }

    overlayNoise(mCtx, S, 0.05, 'overlay');
    overlayNoise(bCtx, S, 0.08, 'overlay');

    return finalizeTextureSet(p, 1, 1, 1.9, true);
  }

  // -------------------------------------------------------------------------
  // 5. Stone & Irregular Cobblestone Atlas (1024x1024) for stageMasonryMesh:
  //    Upper half (v:0.5..1.0 -> Canvas y:0..512): Irregular Polygonal Cobblestones
  //    Lower half (v:0.0..0.5 -> Canvas y:512..1024): Chiseled Cut-Stone Curbs & Canal Walls
  // -------------------------------------------------------------------------
  function generateStoneCobbleAtlasSet(size) {
    const S = size || 1024;
    const H = S * 0.5;
    const p = makeCanvasPair(S);
    const { mCtx, bCtx, rCtx } = p;
    const rng = makeRng(918733);

    // Upper half (y: 0..512): Irregular polygonal cobblestone pavement on dark mortar
    mCtx.fillStyle = oklchCss(0.24, 0.045, 68);
    mCtx.fillRect(0, 0, S, H);
    bCtx.fillStyle = 'rgb(45,45,45)';
    bCtx.fillRect(0, 0, S, H);
    rCtx.fillStyle = 'rgb(242,242,242)';
    rCtx.fillRect(0, 0, S, H);

    const stepX = 44;
    const stepY = 38;
    const rows = Math.ceil(H / stepY);
    const cols = Math.ceil(S / stepX);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = (c + 0.5 + (r % 2) * 0.5) * stepX + (rng() - 0.5) * 14;
        const cy = (r + 0.5) * stepY + (rng() - 0.5) * 12;
        if (cy < 14 || cy > H - 14) continue;
        const rx = 14 + rng() * 8;
        const ry = 11 + rng() * 6;
        const rot = rng() * Math.PI * 2;
        const nVerts = 5 + ((rng() * 3) | 0);
        const lum = 0.39 + rng() * 0.18;
        const hue = 56 + rng() * 40;
        const chr = 0.024 + rng() * 0.032;

        drawIrregularCobble(mCtx, bCtx, rCtx, cx, cy, rx, ry, rot, nVerts, rng, lum, chr, hue);
        // Horizontal wrap copy so world-space U tiling is seamless
        if (cx < 32) {
          drawIrregularCobble(mCtx, bCtx, rCtx, cx + S, cy, rx, ry, rot, nVerts, rng, lum, chr, hue);
        } else if (cx > S - 32) {
          drawIrregularCobble(mCtx, bCtx, rCtx, cx - S, cy, rx, ry, rot, nVerts, rng, lum, chr, hue);
        }
      }
    }

    // Lower half (y: 512..1024): Chiseled ashlar cut-stone curbs & canal retaining masonry
    mCtx.fillStyle = oklchCss(0.19, 0.022, 74);
    mCtx.fillRect(0, H, S, H);
    bCtx.fillStyle = 'rgb(38,38,38)';
    bCtx.fillRect(0, H, S, H);
    rCtx.fillStyle = 'rgb(232,232,232)';
    rCtx.fillRect(0, H, S, H);

    const aRows = 6;
    const arh = H / aRows;
    for (let r = 0; r < aRows; r++) {
      const aCols = 6;
      const acw = S / aCols;
      const shift = (r % 2) * acw * 0.5;
      for (let c = -1; c <= aCols; c++) {
        const bx = c * acw + shift + 3;
        const by = H + r * arh + 3;
        const bw = acw - 6;
        const bh = arh - 6;
        const sL = 0.40 + rng() * 0.14;
        const sh = 68 + rng() * 38;
        mCtx.fillStyle = oklchCss(sL, 0.024 + rng() * 0.018, sh);
        mCtx.fillRect(bx, by, bw, bh);
        mCtx.fillStyle = oklchCss(Math.min(0.56, sL + 0.03), 0.022, sh);
        mCtx.fillRect(bx + 4, by + 4, bw - 8, bh - 8);

        const bv = 166 + Math.round(rng() * 56);
        bCtx.fillStyle = 'rgb(112,112,112)';
        bCtx.fillRect(bx, by, bw, bh);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(bx + 4, by + 4, bw - 8, bh - 8);

        const rv = 194 + Math.round(rng() * 32);
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
      }
    }

    overlayNoise(mCtx, S, 0.08, 'overlay');
    overlayNoise(bCtx, S, 0.12, 'overlay');

    // Repeat horizontally, clamp vertically via UV bands
    const set = finalizeTextureSet(p, 1, 1, 2.25, false);
    [set.map, set.normalMap, set.bumpMap, set.roughnessMap].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
    });
    return set;
  }

  // -------------------------------------------------------------------------
  // 6. Wood Texture Generator (512x512): Cedar+Stone Fence/Bridge & Lacquered Statue
  // -------------------------------------------------------------------------
  function generateWoodTextureSet(size, variant) {
    const p = makeCanvasPair(size || 512);
    const { mCtx, bCtx, rCtx } = p;
    const S = p.size;
    const rng = makeRng(variant === 'lacquerStatue' ? 3319 : 5507);

    if (variant === 'lacquerStatue') {
      // Rich carved vermilion-and-ebony auspicious wood statue with warm gold accents (L <= 0.76)
      const g = mCtx.createLinearGradient(0, 0, 0, S);
      g.addColorStop(0, oklchCss(0.49, 0.175, 29));
      g.addColorStop(0.55, oklchCss(0.43, 0.170, 27));
      g.addColorStop(1, oklchCss(0.28, 0.105, 32));
      mCtx.fillStyle = g;
      mCtx.fillRect(0, 0, S, S);

      bCtx.fillStyle = 'rgb(128,128,128)';
      bCtx.fillRect(0, 0, S, S);
      rCtx.fillStyle = 'rgb(68,68,68)'; // glossy lacquer roughness ~0.27
      rCtx.fillRect(0, 0, S, S);

      for (let i = 0; i < 64; i++) {
        const y = (i / 64) * S;
        mCtx.strokeStyle = oklchCss(0.35 + (i % 3) * 0.035, 0.14, 28, 0.28);
        mCtx.lineWidth = 2 + rng() * 2.5;
        mCtx.beginPath();
        mCtx.moveTo(0, y);
        mCtx.bezierCurveTo(S * 0.33, y + (rng() - 0.5) * 18, S * 0.66, y + (rng() - 0.5) * 18, S, y);
        mCtx.stroke();

        bCtx.strokeStyle = 'rgba(158,158,158,0.28)';
        bCtx.lineWidth = 2;
        bCtx.stroke();
      }

      // Warm ivory-gold face medallion (strictly L <= 0.76, text-free)
      mCtx.fillStyle = oklchCss(0.75, 0.055, 80);
      mCtx.beginPath();
      mCtx.ellipse(S * 0.5, S * 0.30, S * 0.24, S * 0.14, 0, 0, Math.PI * 2);
      mCtx.fill();

      // Happy curved eyes
      mCtx.strokeStyle = oklchCss(0.20, 0.03, 45);
      mCtx.lineWidth = 9;
      mCtx.lineCap = 'round';
      [-0.1, 0.1].forEach((ox) => {
        mCtx.beginPath();
        mCtx.arc(S * (0.5 + ox), S * 0.30, S * 0.045, Math.PI * 1.15, Math.PI * 1.85);
        mCtx.stroke();
      });

      // Gold gilded belly waves
      mCtx.strokeStyle = oklchCss(0.72, 0.135, 82);
      mCtx.lineWidth = 7;
      for (let r = 0; r < 3; r++) {
        mCtx.beginPath();
        mCtx.arc(S * 0.5, S * (0.62 + r * 0.07), S * (0.18 - r * 0.03), 0.15 * Math.PI, 0.85 * Math.PI);
        mCtx.stroke();

        bCtx.strokeStyle = 'rgb(218,218,218)';
        bCtx.lineWidth = 7;
        bCtx.stroke();

        rCtx.strokeStyle = 'rgb(52,52,52)';
        rCtx.lineWidth = 8;
        rCtx.stroke();
      }
    } else {
      // Upper 72% (v: 0.28..1.0 -> y: 0..368): Weathered cedar/hinoki timber for fences & bridge
      // Lower 28% (v: 0.0..0.28 -> y: 368..512): Chiseled stone brace blocks (控え石)
      const splitY = Math.round(S * 0.72);
      mCtx.fillStyle = oklchCss(0.45, 0.078, 58);
      mCtx.fillRect(0, 0, S, splitY);
      bCtx.fillStyle = 'rgb(138,138,138)';
      bCtx.fillRect(0, 0, S, splitY);
      rCtx.fillStyle = 'rgb(206,206,206)';
      rCtx.fillRect(0, 0, S, splitY);

      const planks = 6;
      const pw = S / planks;
      for (let i = 0; i < planks; i++) {
        const x0 = i * pw;
        mCtx.fillStyle = oklchCss(0.42 + (rng() - 0.5) * 0.09, 0.075 + rng() * 0.02, 55 + rng() * 10);
        mCtx.fillRect(x0 + 2, 0, pw - 4, splitY);

        mCtx.fillStyle = oklchCss(0.22, 0.045, 50);
        mCtx.fillRect(x0, 0, 3, splitY);
        bCtx.fillStyle = 'rgb(42,42,42)';
        bCtx.fillRect(x0, 0, 4, splitY);
        rCtx.fillStyle = 'rgb(238,238,238)';
        rCtx.fillRect(x0, 0, 4, splitY);

        for (let g = 0; g < 18; g++) {
          const gx = x0 + 5 + rng() * (pw - 10);
          mCtx.strokeStyle = oklchCss(0.32 + rng() * 0.12, 0.07, 54, 0.42);
          mCtx.lineWidth = 1.3 + rng() * 2.2;
          mCtx.beginPath();
          mCtx.moveTo(gx, 0);
          mCtx.bezierCurveTo(
            gx + (rng() - 0.5) * 14, splitY * 0.33,
            gx + (rng() - 0.5) * 14, splitY * 0.66,
            gx, splitY
          );
          mCtx.stroke();

          bCtx.strokeStyle = 'rgba(98,98,98,0.45)';
          bCtx.lineWidth = 1.6;
          bCtx.stroke();
        }
      }

      // Brace stone block region (y: splitY..S)
      mCtx.fillStyle = oklchCss(0.43, 0.024, 78);
      mCtx.fillRect(0, splitY, S, S - splitY);
      bCtx.fillStyle = 'rgb(164,164,164)';
      bCtx.fillRect(0, splitY, S, S - splitY);
      rCtx.fillStyle = 'rgb(220,220,220)';
      rCtx.fillRect(0, splitY, S, S - splitY);
      for (let i = 0; i < 160; i++) {
        const sx = rng() * S;
        const sy = splitY + rng() * (S - splitY);
        const sr = 3 + rng() * 8;
        mCtx.fillStyle = oklchCss(0.34 + rng() * 0.16, 0.025, 72 + rng() * 40, 0.38);
        mCtx.fillRect(sx, sy, sr, sr * 0.7);
        const hv = 128 + Math.round(rng() * 72);
        bCtx.fillStyle = `rgba(${hv},${hv},${hv},0.45)`;
        bCtx.fillRect(sx, sy, sr, sr * 0.7);
      }
    }

    overlayNoise(mCtx, S, 0.10, 'overlay');
    overlayNoise(bCtx, S, 0.16, 'overlay');

    return finalizeTextureSet(p, 1, 1, 2.0, variant !== 'lacquerStatue');
  }

  // -------------------------------------------------------------------------
  // 7. Woven Fabric Texture Generator (512x512): Quilted Futon & Mizuhiki Ribbon
  // -------------------------------------------------------------------------
  function generateFabricTextureSet(size, variant) {
    const p = makeCanvasPair(size || 512);
    const { mCtx, bCtx, rCtx } = p;
    const S = p.size;

    if (variant === 'mizuhiki') {
      // Crimson (L=0.49), gold (L=0.71), and crisp white mizuhiki cord accent (L=0.83 <= 0.84)
      mCtx.fillStyle = oklchCss(0.49, 0.185, 27);
      mCtx.fillRect(0, 0, S, S);
      bCtx.fillStyle = 'rgb(128,128,128)';
      bCtx.fillRect(0, 0, S, S);
      rCtx.fillStyle = 'rgb(152,152,152)';
      rCtx.fillRect(0, 0, S, S);

      for (let i = -S; i < S * 2; i += 28) {
        mCtx.strokeStyle = oklchCss(0.83, 0.028, 86);
        mCtx.lineWidth = 9;
        mCtx.beginPath();
        mCtx.moveTo(i, 0);
        mCtx.lineTo(i + S * 0.6, S);
        mCtx.stroke();

        mCtx.strokeStyle = oklchCss(0.71, 0.135, 82);
        mCtx.lineWidth = 4;
        mCtx.beginPath();
        mCtx.moveTo(i + 10, 0);
        mCtx.lineTo(i + 10 + S * 0.6, S);
        mCtx.stroke();

        bCtx.strokeStyle = 'rgb(214,214,214)';
        bCtx.lineWidth = 9;
        bCtx.beginPath();
        bCtx.moveTo(i, 0);
        bCtx.lineTo(i + S * 0.6, S);
        bCtx.stroke();
      }
    } else {
      // Quilted cotton futon: madder crimson (L=0.47), indigo border (L=0.31), warm unbleached cotton (L=0.75 <= 0.77)
      mCtx.fillStyle = oklchCss(0.47, 0.155, 25);
      mCtx.fillRect(0, 0, S, S);

      mCtx.fillStyle = oklchCss(0.31, 0.088, 255);
      mCtx.fillRect(0, 0, S, S * 0.14);
      mCtx.fillRect(0, S * 0.86, S, S * 0.14);

      mCtx.fillStyle = oklchCss(0.75, 0.034, 84);
      mCtx.fillRect(S * 0.16, S * 0.22, S * 0.68, S * 0.56);

      bCtx.fillStyle = 'rgb(174,174,174)';
      bCtx.fillRect(0, 0, S, S);
      rCtx.fillStyle = 'rgb(234,234,234)'; // matte cotton roughness ~0.92
      rCtx.fillRect(0, 0, S, S);

      const step = 48;
      for (let y = 0; y < S; y += step) {
        for (let x = 0; x < S; x += step) {
          mCtx.strokeStyle = 'rgba(58,28,22,0.26)';
          mCtx.lineWidth = 2.2;
          mCtx.beginPath();
          mCtx.moveTo(x, y);
          mCtx.lineTo(x + step, y + step);
          mCtx.moveTo(x + step, y);
          mCtx.lineTo(x, y + step);
          mCtx.stroke();

          bCtx.strokeStyle = 'rgb(68,68,68)';
          bCtx.lineWidth = 3.5;
          bCtx.beginPath();
          bCtx.moveTo(x, y);
          bCtx.lineTo(x + step, y + step);
          bCtx.moveTo(x + step, y);
          bCtx.lineTo(x, y + step);
          bCtx.stroke();

          mCtx.fillStyle = oklchCss(0.68, 0.125, 78, 0.72);
          mCtx.beginPath();
          mCtx.arc(x + step * 0.5, y + step * 0.5, 5, 0, Math.PI * 2);
          mCtx.fill();
        }
      }
    }

    overlayNoise(mCtx, S, 0.14, 'overlay');
    overlayNoise(bCtx, S, 0.20, 'overlay');

    return finalizeTextureSet(p, 1, 1, 1.95, false);
  }

  // -------------------------------------------------------------------------
  // 8. Botanical Texture Generator (512x512): Takenoko Bamboo Shoot, Watermelon, Grass Blade
  // -------------------------------------------------------------------------
  function generateBotanicalTextureSet(size, variant) {
    const p = makeCanvasPair(size || 512);
    const { mCtx, bCtx, rCtx } = p;
    const S = p.size;
    const rng = makeRng(variant === 'watermelon' ? 7723 : variant === 'bambooShoot' ? 1907 : 6143);

    if (variant === 'watermelon') {
      // Glossy watermelon green rind (L=0.53) + dark jagged meridian stripes (L=0.26)
      mCtx.fillStyle = oklchCss(0.53, 0.148, 142);
      mCtx.fillRect(0, 0, S, S);
      bCtx.fillStyle = 'rgb(142,142,142)';
      bCtx.fillRect(0, 0, S, S);
      rCtx.fillStyle = 'rgb(64,64,64)'; // glossy rind roughness ~0.25
      rCtx.fillRect(0, 0, S, S);

      const stripes = 10;
      const sw = S / stripes;
      for (let i = 0; i < stripes; i++) {
        const cx = (i + 0.5) * sw;
        mCtx.fillStyle = oklchCss(0.26, 0.085, 146);
        mCtx.beginPath();
        mCtx.moveTo(cx - sw * 0.22, 0);
        for (let y = 0; y <= S; y += 14) {
          const jag = Math.sin(y * 0.18 + i) * 6.5 + (rng() - 0.5) * 5;
          mCtx.lineTo(cx - sw * 0.21 + jag, y);
        }
        for (let y = S; y >= 0; y -= 14) {
          const jag = Math.cos(y * 0.18 + i) * 6.5 + (rng() - 0.5) * 5;
          mCtx.lineTo(cx + sw * 0.21 + jag, y);
        }
        mCtx.closePath();
        mCtx.fill();

        bCtx.fillStyle = 'rgb(112,112,112)';
        bCtx.fill();
        rCtx.fillStyle = 'rgb(56,56,56)';
        rCtx.fill();
      }
    } else if (variant === 'bambooShoot') {
      // UV v=0 is bottom (Canvas y=S), v=1 is tip (Canvas y=0):
      // - Bottom 12% (v:0..0.12 -> y:0.88S..S): Freshly dug creamy-white cut base + crimson root dots
      // - Body 12%..78% (v:0.12..0.78 -> y:0.22S..0.88S): Dark umber downy streaks & overlapping husk sheaths (L=0.26..0.56, h=58)
      // - Tip 78%..100% (v:0.78..1.0 -> y:0..0.22S): Vivid fresh green apical shoot leaves oklch(0.54, 0.135, 132)
      const yTipEnd = Math.round(S * 0.22);
      const yBaseStart = Math.round(S * 0.88);

      const g = mCtx.createLinearGradient(0, S, 0, 0);
      g.addColorStop(0.0, oklchCss(0.75, 0.042, 92));
      g.addColorStop(0.11, oklchCss(0.72, 0.055, 86));
      g.addColorStop(0.14, oklchCss(0.55, 0.095, 64));
      g.addColorStop(0.50, oklchCss(0.41, 0.088, 58));
      g.addColorStop(0.77, oklchCss(0.32, 0.078, 58));
      g.addColorStop(0.81, oklchCss(0.48, 0.128, 128));
      g.addColorStop(1.0, oklchCss(0.54, 0.135, 132));
      mCtx.fillStyle = g;
      mCtx.fillRect(0, 0, S, S);

      bCtx.fillStyle = 'rgb(128,128,128)';
      bCtx.fillRect(0, 0, S, S);
      rCtx.fillStyle = 'rgb(186,186,186)';
      rCtx.fillRect(0, 0, S, S);

      // Diagonally overlapping bamboo husk sheath ridges on body (12%..78%)
      const sheathBands = 7;
      for (let r = 0; r < sheathBands; r++) {
        const yCenter = yTipEnd + ((yBaseStart - yTipEnd) * (r + 0.4)) / sheathBands;
        const bandH = (yBaseStart - yTipEnd) / sheathBands;

        // Sheath overlap gradient
        const sg = mCtx.createLinearGradient(0, yCenter - bandH * 0.4, 0, yCenter + bandH * 0.5);
        sg.addColorStop(0, oklchCss(0.26, 0.065, 55, 0.72));
        sg.addColorStop(0.35, oklchCss(0.48, 0.095, 60, 0.48));
        sg.addColorStop(1, oklchCss(0.56, 0.092, 63, 0.35));
        mCtx.fillStyle = sg;

        mCtx.beginPath();
        mCtx.moveTo(0, yCenter + bandH * 0.5);
        for (let x = 0; x <= S; x += 16) {
          const chevron = Math.sin((x / S) * Math.PI * 2 + r * 1.3) * 22;
          mCtx.lineTo(x, yCenter - bandH * 0.35 + chevron);
        }
        mCtx.lineTo(S, yCenter + bandH * 0.5);
        mCtx.closePath();
        mCtx.fill();

        // Crisp dark sheath lip edge + high Sobel ridge
        mCtx.strokeStyle = oklchCss(0.24, 0.058, 54, 0.85);
        mCtx.lineWidth = 4.5;
        mCtx.beginPath();
        for (let x = 0; x <= S; x += 16) {
          const wy = yCenter - bandH * 0.35 + Math.sin((x / S) * Math.PI * 2 + r * 1.3) * 22;
          if (x === 0) mCtx.moveTo(x, wy);
          else mCtx.lineTo(x, wy);
        }
        mCtx.stroke();

        bCtx.strokeStyle = 'rgb(224,224,224)';
        bCtx.lineWidth = 6.5;
        bCtx.stroke();
      }

      // Dark umber downy hair streaks (濃い焦茶の産毛筋) along body 12%..78%
      for (let i = 0; i < 360; i++) {
        const hx = rng() * S;
        const hy = yTipEnd + 6 + rng() * (yBaseStart - yTipEnd - 14);
        const hLen = 10 + rng() * 20;
        mCtx.strokeStyle = oklchCss(0.22 + rng() * 0.08, 0.055, 52, 0.55);
        mCtx.lineWidth = 1.4 + rng() * 1.6;
        mCtx.beginPath();
        mCtx.moveTo(hx, hy);
        mCtx.lineTo(hx + (rng() - 0.5) * 4, hy - hLen);
        mCtx.stroke();

        bCtx.strokeStyle = 'rgba(176,176,176,0.38)';
        bCtx.lineWidth = 1.6;
        bCtx.stroke();
      }

      // Vivid green apical leaf veins on top 22% (v: 0.78..1.0)
      rCtx.fillStyle = 'rgb(138,138,138)';
      rCtx.fillRect(0, 0, S, yTipEnd);
      for (let x = 0; x < S; x += 9) {
        mCtx.strokeStyle = oklchCss(0.42 + (x % 18 === 0 ? 0.16 : 0), 0.135, 134, 0.55);
        mCtx.lineWidth = 2;
        mCtx.beginPath();
        mCtx.moveTo(x, yTipEnd + 6);
        mCtx.lineTo(x + (rng() - 0.5) * 8, 0);
        mCtx.stroke();

        bCtx.strokeStyle = 'rgb(184,184,184)';
        bCtx.lineWidth = 2;
        bCtx.stroke();
      }

      // Crimson root dots (赤い根点) around the freshly dug white cut base (bottom 12%)
      for (let d = 0; d < 46; d++) {
        const rx = (d / 46) * S + (rng() - 0.5) * 7;
        const ry = yBaseStart + 8 + rng() * (S - yBaseStart - 16);
        const rr = 2.6 + rng() * 2.4;
        mCtx.fillStyle = oklchCss(0.45, 0.165, 23);
        mCtx.beginPath();
        mCtx.arc(rx, ry, rr, 0, Math.PI * 2);
        mCtx.fill();

        bCtx.fillStyle = 'rgb(206,206,206)';
        bCtx.beginPath();
        bCtx.arc(rx, ry, rr, 0, Math.PI * 2);
        bCtx.fill();
      }
    } else {
      // Grass Tuft blade & wildflower texture
      const gg = mCtx.createLinearGradient(0, S, 0, 0);
      gg.addColorStop(0, oklchCss(0.24, 0.085, 138));
      gg.addColorStop(0.5, oklchCss(0.42, 0.120, 134));
      gg.addColorStop(1, oklchCss(0.54, 0.130, 128));
      mCtx.fillStyle = gg;
      mCtx.fillRect(0, 0, S, S);
      bCtx.fillStyle = 'rgb(132,132,132)';
      bCtx.fillRect(0, 0, S, S);
      rCtx.fillStyle = 'rgb(198,198,198)';
      rCtx.fillRect(0, 0, S, S);
      for (let x = 0; x < S; x += 12) {
        bCtx.fillStyle = 'rgb(176,176,176)';
        bCtx.fillRect(x, 0, 4, S);
      }
    }

    overlayNoise(mCtx, S, 0.09, 'overlay');
    overlayNoise(bCtx, S, 0.14, 'overlay');

    return finalizeTextureSet(p, 1, 1, 1.9, variant === 'bambooShoot');
  }

  // -------------------------------------------------------------------------
  // 9. Hammered Metal Texture Generator (512x512): Brass Finials & Colossal Gold Ornament
  // -------------------------------------------------------------------------
  function generateMetalTextureSet(size, variant) {
    const p = makeCanvasPair(size || 512);
    const { mCtx, bCtx, rCtx } = p;
    const S = p.size;
    const rng = makeRng(variant === 'festiveGold' ? 9923 : 4219);
    const isFestive = variant === 'festiveGold';

    // Keep metallic base reflectance rich and strictly <= L=0.76
    const g = mCtx.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, isFestive ? oklchCss(0.75, 0.145, 83) : oklchCss(0.69, 0.120, 80));
    g.addColorStop(0.5, isFestive ? oklchCss(0.68, 0.150, 76) : oklchCss(0.61, 0.110, 74));
    g.addColorStop(1, isFestive ? oklchCss(0.76, 0.138, 86) : oklchCss(0.67, 0.118, 82));
    mCtx.fillStyle = g;
    mCtx.fillRect(0, 0, S, S);

    bCtx.fillStyle = 'rgb(136,136,136)';
    bCtx.fillRect(0, 0, S, S);
    rCtx.fillStyle = 'rgb(54,54,54)'; // roughness ~0.21
    rCtx.fillRect(0, 0, S, S);

    // Hammered tsuchime dimples
    for (let i = 0; i < 280; i++) {
      const x = rng() * S;
      const y = rng() * S;
      const r = 8 + rng() * 14;
      mCtx.fillStyle = oklchCss(0.68 + (rng() - 0.5) * 0.12, 0.125, 82, 0.30);
      mCtx.beginPath();
      mCtx.arc(x, y, r, 0, Math.PI * 2);
      mCtx.fill();

      const bv = 108 + Math.round(rng() * 92);
      bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.48)`;
      bCtx.beginPath();
      bCtx.arc(x, y, r * 0.9, 0, Math.PI * 2);
      bCtx.fill();

      const rv = 46 + Math.round(rng() * 28);
      rCtx.fillStyle = `rgba(${rv},${rv},${rv},0.5)`;
      rCtx.beginPath();
      rCtx.arc(x, y, r * 0.9, 0, Math.PI * 2);
      rCtx.fill();
    }

    if (isFestive) {
      [0.24, 0.52, 0.78].forEach((fy) => {
        mCtx.fillStyle = oklchCss(0.47, 0.185, 27);
        mCtx.fillRect(0, S * fy, S, S * 0.085);
        bCtx.fillStyle = 'rgb(208,208,208)';
        bCtx.fillRect(0, S * fy, S, S * 0.085);
        rCtx.fillStyle = 'rgb(74,74,74)';
        rCtx.fillRect(0, S * fy, S, S * 0.085);
      });
    }

    overlayNoise(mCtx, S, 0.08, 'overlay');
    overlayNoise(bCtx, S, 0.14, 'overlay');

    return finalizeTextureSet(p, 1, 1, 1.5, false);
  }

  // -------------------------------------------------------------------------
  // 10. Canal Water Ripple Texture Generator (512x512, repeat 12x1 across 130m canal)
  // -------------------------------------------------------------------------
  function generateWaterTextureSet(size) {
    const p = makeCanvasPair(size || 512);
    const { mCtx, bCtx, rCtx } = p;
    const S = p.size;
    const rng = makeRng(314159);

    const g = mCtx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, oklchCss(0.42, 0.088, 206));
    g.addColorStop(0.5, oklchCss(0.50, 0.102, 198));
    g.addColorStop(1, oklchCss(0.40, 0.085, 210));
    mCtx.fillStyle = g;
    mCtx.fillRect(0, 0, S, S);

    bCtx.fillStyle = 'rgb(128,128,128)';
    bCtx.fillRect(0, 0, S, S);
    rCtx.fillStyle = 'rgb(26,26,26)'; // roughness = 0.10
    rCtx.fillRect(0, 0, S, S);

    for (let row = 0; row < 28; row++) {
      const yBase = (row / 28) * S;
      mCtx.strokeStyle = oklchCss(0.68, 0.068, 196, 0.22);
      mCtx.lineWidth = 3 + (row % 3) * 1.5;
      mCtx.beginPath();
      for (let x = 0; x <= S; x += 16) {
        const wy = yBase + Math.sin((x / S) * Math.PI * 4 + row * 0.9) * 8;
        if (x === 0) mCtx.moveTo(x, wy);
        else mCtx.lineTo(x, wy);
      }
      mCtx.stroke();

      bCtx.strokeStyle = 'rgba(206,206,206,0.42)';
      bCtx.lineWidth = 6;
      bCtx.stroke();
    }

    for (let i = 0; i < 90; i++) {
      const x = rng() * S;
      const y = rng() * S;
      const rx = 14 + rng() * 24;
      bCtx.strokeStyle = 'rgba(182,182,182,0.28)';
      bCtx.lineWidth = 2.5;
      bCtx.beginPath();
      bCtx.ellipse(x, y, rx, rx * 0.42, 0, 0, Math.PI * 2);
      bCtx.stroke();
    }

    overlayNoise(bCtx, S, 0.12, 'overlay');
    return finalizeTextureSet(p, 12, 1, 1.4, false);
  }

  // -------------------------------------------------------------------------
  // 11. FBM Cloud Smoke Texture (512x512, soft billowy L=0.62..0.83, zero stripes!)
  // -------------------------------------------------------------------------
  function generateCloudPinwheelTextureSet(size) {
    const p = makeCanvasPair(size || 512);
    const { mCtx, bCtx, rCtx } = p;
    const S = p.size;

    const g3 = makePeriodicGrid(3, 9011);
    const g7 = makePeriodicGrid(7, 9029);
    const g15 = makePeriodicGrid(15, 9043);

    const mImg = mCtx.createImageData(S, S);
    const bImg = bCtx.createImageData(S, S);
    const mD = mImg.data;
    const bD = bImg.data;

    // Precompute 64-step warm cloud shade ramp (L = 0.62..0.83)
    const rampR = new Uint8Array(64);
    const rampG = new Uint8Array(64);
    const rampB = new Uint8Array(64);
    for (let i = 0; i < 64; i++) {
      const t = i / 63;
      const L = 0.62 + t * 0.21; // 0.62 .. 0.83
      const C = 0.022 - t * 0.010;
      const h = 216 * (1 - t) + 84 * t; // cool blue-grey cloud belly -> warm sunlit puff top
      const rgb = oklchToRgb(L, C, h);
      rampR[i] = rgb.r;
      rampG[i] = rgb.g;
      rampB[i] = rgb.b;
    }

    for (let y = 0; y < S; y++) {
      const v = y / S;
      const vBias = (1 - v) * 0.22; // slightly brighter on upper puff hemisphere
      for (let x = 0; x < S; x++) {
        const u = x / S;
        const fbm =
          samplePeriodicGrid(g3, u, v) * 0.52 +
          samplePeriodicGrid(g7, u, v) * 0.31 +
          samplePeriodicGrid(g15, u, v) * 0.17;
        const val = clamp01(fbm * 0.84 + vBias);
        const ri = Math.min(63, (val * 63) | 0);
        const idx = (y * S + x) * 4;
        mD[idx] = rampR[ri];
        mD[idx + 1] = rampG[ri];
        mD[idx + 2] = rampB[ri];
        mD[idx + 3] = 255;

        const hv = Math.round(92 + val * 136);
        bD[idx] = hv;
        bD[idx + 1] = hv;
        bD[idx + 2] = hv;
        bD[idx + 3] = 255;
      }
    }

    mCtx.putImageData(mImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);
    rCtx.fillStyle = 'rgb(224,224,224)';
    rCtx.fillRect(0, 0, S, S);

    return finalizeTextureSet(p, 1, 1, 1.35, false);
  }

  // -------------------------------------------------------------------------
  // 12. Grounded Contact Shadow AO Textures (Box SDF + Radial) & Dashed Indicator Ring
  // -------------------------------------------------------------------------
  function generateBoxAOTexture(size) {
    const S = size || 512;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(S, S);
    const d = img.data;

    // Unit plane covers [-1..1] x [-1..1]; inner building wall footprint at ~0.72,
    // rounded corner radius 0.16, decaying smoothly over outer ~0.28 (~0.38m in world) to 0.0
    const halfBox = 0.56;
    const cornerR = 0.14;
    const fadeWidth = 0.28;

    for (let y = 0; y < S; y++) {
      const py = (y / (S - 1)) * 2 - 1;
      for (let x = 0; x < S; x++) {
        const px = (x / (S - 1)) * 2 - 1;
        const qx = Math.abs(px) - halfBox;
        const qy = Math.abs(py) - halfBox;
        const outDist = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
        const inDist = Math.min(Math.max(qx, qy), 0);
        const sdf = outDist + inDist - cornerR;

        let alpha = 0;
        if (sdf <= 0) {
          alpha = 0.74;
        } else if (sdf < fadeWidth) {
          const t = 1 - sdf / fadeWidth;
          alpha = 0.74 * t * t * (3 - 2 * t);
        }

        const idx = (y * S + x) * 4;
        d[idx] = 14;
        d[idx + 1] = 18;
        d[idx + 2] = 15;
        d[idx + 3] = Math.round(alpha * 255);
      }
    }

    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = globalMaxAnisotropy;
    tex.needsUpdate = true;
    return tex;
  }

  function generateRadialAOTexture(size) {
    const S = size || 512;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const ctx = cv.getContext('2d');
    const g = ctx.createRadialGradient(S * 0.5, S * 0.5, S * 0.05, S * 0.5, S * 0.5, S * 0.49);
    g.addColorStop(0, 'rgba(14, 18, 15, 0.68)');
    g.addColorStop(0.45, 'rgba(16, 20, 17, 0.38)');
    g.addColorStop(0.80, 'rgba(18, 22, 18, 0.11)');
    g.addColorStop(1, 'rgba(18, 22, 18, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = globalMaxAnisotropy;
    tex.needsUpdate = true;
    return tex;
  }

  // Non-glowing 12-segment dashed circular arc ring (transparent center, soft outer fade)
  function generateIndicatorRingTexture(size) {
    const S = size || 512;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(S, S);
    const d = img.data;

    const rInner = 0.78;
    const rOuter = 0.92;
    const rMid = (rInner + rOuter) * 0.5;
    const rHalfW = (rOuter - rInner) * 0.5;
    const segments = 12;

    for (let y = 0; y < S; y++) {
      const py = (y / (S - 1)) * 2 - 1;
      for (let x = 0; x < S; x++) {
        const px = (x / (S - 1)) * 2 - 1;
        const r = Math.hypot(px, py);
        let alpha = 0;

        if (r >= rInner - 0.03 && r <= rOuter + 0.03) {
          const rDist = Math.abs(r - rMid) / (rHalfW + 0.025);
          if (rDist < 1) {
            const rFade = 1 - rDist * rDist;
            const ang = (Math.atan2(py, px) + Math.PI * 2) % (Math.PI * 2);
            const segPhase = ((ang / (Math.PI * 2)) * segments) % 1;
            // Dash occupies 0.14..0.86 of each 1/12th arc with soft rounded ends
            if (segPhase > 0.12 && segPhase < 0.88) {
              const edge = Math.min(segPhase - 0.12, 0.88 - segPhase) / 0.12;
              const aFade = Math.min(1, edge);
              alpha = 0.52 * rFade * aFade;
            }
          }
        }

        const idx = (y * S + x) * 4;
        d[idx] = 218;
        d[idx + 1] = 168;
        d[idx + 2] = 88;
        d[idx + 3] = Math.round(alpha * 255);
      }
    }

    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = globalMaxAnisotropy;
    tex.needsUpdate = true;
    return tex;
  }

  global.ColorTextures = {
    setMaxAnisotropy,
    oklchToRgb,
    oklchCss,
    oklchHex,
    oklchThreeColor,
    heightCanvasToNormalTexture,
    finalizeTextureSet,
    generateGroundTextureSet,
    generateArchitectureAtlasSet,
    generateTreeAtlasSet,
    generateVillagerAtlasSet,
    generateStoneCobbleAtlasSet,
    generateWoodTextureSet,
    generateFabricTextureSet,
    generateBotanicalTextureSet,
    generateMetalTextureSet,
    generateWaterTextureSet,
    generateCloudPinwheelTextureSet,
    generateBoxAOTexture,
    generateRadialAOTexture,
    generateIndicatorRingTexture
  };
})(window);
