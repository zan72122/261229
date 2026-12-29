/* ============================================================================
 * color_textures.js
 * - OKLCH -> sRGB mathematical color engine with 10-step binary-search chroma
 *   gamut mapping and strict diffuse albedo ceiling (L <= 0.77; accents <= 0.84)
 * - Tangent-space 3x3 + 2px-macro Sobel normalMap generator + anisotropy
 * - 2048x2048 Multi-Zone Satoyama Ground:
 *     * Zone A: Packed warm earthen aprons & fine gravel under house eaves/porches
 *     * Zone B: Moist deep moss & rich dark humus along fences, trees & canal banks
 *     * Zone C: Wide-dynamic-range domain-warped grass/clover/peeking-soil with 3D rim relief
 *     * Zone D: 28,000 density-masked anisotropic grass blades + 1,400 angular pebbles + clover/blossoms
 *     * Irregular 5-7 vertex polygonal cobblestone lanes (zero circular polka-dot stamps)
 * - 512x512 Hillside Canopy & Mountain Slope PBR Texture Set (micro-AO, Sobel normal, roughness)
 * - 512x512 4-Quadrant Botanical Flora Atlas (grass blades, clover rosettes, white & pink/yellow blossoms)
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

  function smoothstep(edge0, edge1, x) {
    const t = clamp01((x - edge0) / (edge1 - edge0 || 1e-6));
    return t * t * (3 - 2 * t);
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
    const gx = (u - Math.floor(u)) * P;
    const gy = (v - Math.floor(v)) * P;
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
        const tl = lum[idxAt(x - 1, y - 1)];
        const tc = lum[idxAt(x, y - 1)];
        const tr = lum[idxAt(x + 1, y - 1)];
        const ml = lum[idxAt(x - 1, y)];
        const mr = lum[idxAt(x + 1, y)];
        const bl = lum[idxAt(x - 1, y + 1)];
        const bc = lum[idxAt(x, y + 1)];
        const br = lum[idxAt(x + 1, y + 1)];

        const dX1 = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
        const dV1 = (tl + 2 * tc + tr) - (bl + 2 * bc + br);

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

  // Helper: Draw a small angular 4-6 vertex gravel pebble (strictly polygonal, zero circular stamps)
  function drawAngularPebble(mCtx, bCtx, rCtx, cx, cy, radPx, rot, nVerts, rng, lum, chr, hue) {
    const tracePoly = (ctx, sc) => {
      ctx.beginPath();
      for (let k = 0; k < nVerts; k++) {
        const ang = rot + (k / nVerts) * Math.PI * 2 + (k % 2 === 0 ? 0.14 : -0.11);
        const r = radPx * sc * (k % 2 === 0 ? 1.08 : 0.78);
        const px = cx + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    tracePoly(mCtx, 1.12);
    mCtx.fillStyle = oklchCss(Math.max(0.18, lum - 0.13), chr * 0.8, hue, 0.88);
    mCtx.fill();

    tracePoly(mCtx, 0.88);
    mCtx.fillStyle = oklchCss(lum, chr, hue, 0.95);
    mCtx.fill();

    const bh = 185 + Math.round(rng() * 40);
    tracePoly(bCtx, 1.0);
    bCtx.fillStyle = `rgb(${bh},${bh},${bh})`;
    bCtx.fill();

    const rv = Math.round((0.50 + rng() * 0.12) * 255);
    tracePoly(rCtx, 1.0);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fill();
  }

  // Static perimeter tree positions matching town_simulation.js for Zone B root moss anchoring
  const STATIC_PERIMETER_TREE_PTS = [
    [-14.2, -11.4], [-9.2, -11.8], [-3.8, -11.6], [3.8, -11.7], [9.4, -11.5], [14.2, -11.2],
    [-14.4, -5.8], [-14.3, 0.4], [-14.1, 6.4],
    [14.4, -5.6], [14.3, 0.8], [14.0, 6.6],
    [-8.8, 13.8], [8.8, 13.8],
    [-11.8, -11.2], [-6.5, -11.9], [6.6, -11.8], [11.9, -11.1],
    [-14.0, -8.8], [14.0, -8.8],
    [-13.8, 3.4], [13.8, 3.5],
    [-12.6, 9.2], [12.6, 9.2],
    [-4.2, 13.7], [4.2, 13.7]
  ];

  // Signed distance to road segments for ground texture zone evaluation
  function signedDistRoads(wx, wz, roads) {
    let minSdf = 1e6;
    for (let i = 0; i < roads.length; i++) {
      const r = roads[i];
      const vx = r.x2 - r.x1;
      const vz = r.z2 - r.z1;
      const lenSq = vx * vx + vz * vz || 1e-6;
      const t = Math.max(0, Math.min(1, ((wx - r.x1) * vx + (wz - r.z1) * vz) / lenSq));
      const px = r.x1 + vx * t;
      const pz = r.z1 + vz * t;
      const d = Math.hypot(wx - px, wz - pz) - r.w * 0.5;
      if (d < minSdf) minSdf = d;
    }
    return minSdf;
  }

  // -------------------------------------------------------------------------
  // 1. Ground Texture Generator (2048x2048):
  //    4-Zone Location-Aware Satoyama Ground + 28,000 Density-Masked Blades +
  //    1,400 Angular Gravel Pebbles + Micro Clover/Blossoms + Cobblestone Lanes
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

    const roads = (stageLayout && stageLayout.roads) || [
      { x1: -8.0, z1: 2.2, x2: 7.2, z2: 2.2, w: 3.1 }
    ];
    const heroDef = (stageLayout && stageLayout.hero) || { x: -6.2, z: 2.2, rotY: Math.PI * 0.5 };
    const houseDefs = (stageLayout && stageLayout.houses) || [];

    // Precompute building eave & porch anchors for Zone A (tamped earth aprons)
    const buildingAnchors = [];
    {
      const fx = Math.sin(heroDef.rotY);
      const fz = Math.cos(heroDef.rotY);
      buildingAnchors.push({
        x: heroDef.x,
        z: heroDef.z,
        cosR: Math.cos(heroDef.rotY),
        sinR: Math.sin(heroDef.rotY),
        rx: 2.35,
        rz: 2.22,
        porchX: heroDef.x + fx * 1.85,
        porchZ: heroDef.z + fz * 1.85,
        porchR: 1.45
      });
    }
    houseDefs.forEach((hd) => {
      const fx = Math.sin(hd.rotY);
      const fz = Math.cos(hd.rotY);
      buildingAnchors.push({
        x: hd.x,
        z: hd.z,
        cosR: Math.cos(hd.rotY),
        sinR: Math.sin(hd.rotY),
        rx: 1.98,
        rz: 1.88,
        porchX: hd.x + fx * 1.68,
        porchZ: hd.z + fz * 1.68,
        porchR: 1.35
      });
    });

    // Precompute 64x64 Zone C Grass/Clover/Peeking-Earth LUT with 3D sod-rim height step
    // sunT: 0 = deep shaded turf oklch(0.25, 0.088, 146) -> 0.5 = mid grass oklch(0.38, 0.112, 136) -> 1 = sunlit clover grass oklch(0.50, 0.128, 123)
    const LUT_N = 64;
    const lutR = new Uint8Array(LUT_N * LUT_N);
    const lutG = new Uint8Array(LUT_N * LUT_N);
    const lutB = new Uint8Array(LUT_N * LUT_N);
    const lutH = new Uint8Array(LUT_N * LUT_N);
    const lutRough = new Uint8Array(LUT_N * LUT_N);

    for (let j = 0; j < LUT_N; j++) {
      const soilT = j / (LUT_N - 1);
      for (let i = 0; i < LUT_N; i++) {
        const sunT = i / (LUT_N - 1);
        let L, C, h;
        if (sunT < 0.5) {
          const k0 = sunT * 2.0;
          L = 0.25 + k0 * 0.13;
          C = 0.088 + k0 * 0.024;
          h = 146 - k0 * 10;
        } else {
          const k1 = (sunT - 0.5) * 2.0;
          L = 0.38 + k1 * 0.12;
          C = 0.112 + k1 * 0.016;
          h = 136 - k1 * 13;
        }
        let rough = 0.93 - sunT * 0.08;
        let heightVal = 104 + sunT * 36; // 104..140

        // Irregular peeking-soil patches (~14% area where soilT > 0.63) with crisp sod-edge bump step (144 -> 68)
        let eSmooth = 0;
        if (soilT > 0.57 && soilT <= 0.65) {
          // Raised grassy sod lip bordering the bare soil depression
          const rimT = Math.sin(((soilT - 0.57) / 0.08) * Math.PI);
          heightVal += rimT * 14;
          L = Math.max(0.22, L - rimT * 0.025);
        }
        if (soilT > 0.62) {
          const earthMix = Math.min(1, (soilT - 0.62) / 0.22);
          eSmooth = earthMix * earthMix * (3 - 2 * earthMix);
          const soilL = 0.34 + sunT * 0.07; // 0.34..0.41
          L = L * (1 - eSmooth) + soilL * eSmooth;
          C = C * (1 - eSmooth) + 0.065 * eSmooth;
          h = h * (1 - eSmooth) + 66 * eSmooth;
          rough = rough * (1 - eSmooth) + 0.72 * eSmooth;
          heightVal = heightVal * (1 - eSmooth) + 68 * eSmooth;
        }

        const rgb = oklchToRgb(L, C, h);
        const k = j * LUT_N + i;
        lutR[k] = rgb.r;
        lutG[k] = rgb.g;
        lutB[k] = rgb.b;
        lutH[k] = Math.max(30, Math.min(245, Math.round(heightVal)));
        lutRough[k] = Math.round(clamp01(rough) * 255);
      }
    }

    // Precompute 32-step Zone A (warm tamped earth apron) and Zone B (moist deep moss & dark humus) ramps
    const earthRampR = new Uint8Array(32), earthRampG = new Uint8Array(32), earthRampB = new Uint8Array(32);
    const mossRampR = new Uint8Array(32), mossRampG = new Uint8Array(32), mossRampB = new Uint8Array(32);
    for (let i = 0; i < 32; i++) {
      const t = i / 31;
      const eRgb = oklchToRgb(0.35 + t * 0.08, 0.064, 68 + t * 8); // L=0.35..0.43, C=0.064, h=68..76
      earthRampR[i] = eRgb.r; earthRampG[i] = eRgb.g; earthRampB[i] = eRgb.b;

      const mRgb = oklchToRgb(0.21 + t * 0.08, 0.082 + t * 0.016, 142 + (1 - t) * 8); // L=0.21..0.29, C=0.082..0.098, h=142..150
      mossRampR[i] = mRgb.r; mossRampG[i] = mRgb.g; mossRampB[i] = mRgb.b;
    }

    // Periodic grids (periods 3, 8, 19, 43) + domain-warp grids
    const g3 = makePeriodicGrid(3, 3109 + stageId * 11);
    const g8 = makePeriodicGrid(8, 8117 + stageId * 17);
    const g19 = makePeriodicGrid(19, 19139 + stageId * 23);
    const g43 = makePeriodicGrid(43, 43151 + stageId * 31);
    const w5 = makePeriodicGrid(5, 5227 + stageId * 19);
    const w13 = makePeriodicGrid(13, 13259 + stageId * 29);
    const s9 = makePeriodicGrid(9, 9311 + stageId * 37);
    const s23 = makePeriodicGrid(23, 23333 + stageId * 41);

    // Precompute domain-warped FBM Sun, Soil & MicroGrain on a 513x513 grid for <120ms synthesis
    const NG = 512;
    const fbmSunGrid = new Float32Array((NG + 1) * (NG + 1));
    const fbmSoilGrid = new Float32Array((NG + 1) * (NG + 1));
    const microGrid = new Float32Array((NG + 1) * (NG + 1));
    for (let ny = 0; ny <= NG; ny++) {
      const nv = ny / NG;
      for (let nx = 0; nx <= NG; nx++) {
        const nu = nx / NG;
        const warpU = (samplePeriodicGrid(w5, nu, nv) - 0.5) * 0.055 + (samplePeriodicGrid(w13, nu, nv) - 0.5) * 0.022;
        const warpV = (samplePeriodicGrid(w5, nu + 0.37, nv + 0.61) - 0.5) * 0.055 + (samplePeriodicGrid(w13, nu + 0.19, nv + 0.43) - 0.5) * 0.022;
        const wu = nu + warpU;
        const wv = nv + warpV;
        const rawSun =
          samplePeriodicGrid(g3, wu, wv) * 0.38 +
          samplePeriodicGrid(g8, wu, wv) * 0.30 +
          samplePeriodicGrid(g19, wu, wv) * 0.20 +
          samplePeriodicGrid(g43, nu, nv) * 0.12;
        const kIdx = ny * (NG + 1) + nx;
        fbmSunGrid[kIdx] = smoothstep(0.19, 0.81, rawSun);
        fbmSoilGrid[kIdx] = clamp01(
          samplePeriodicGrid(s9, wu + 0.23, wv + 0.47) * 0.60 +
          samplePeriodicGrid(s23, nu * 1.1, nv * 1.1) * 0.40
        );
        microGrid[kIdx] = samplePeriodicGrid(g43, nu * 2.0, nv * 2.0);
      }
    }

    // Evaluate spatial Zone A (earthMask), Zone B (mossMask), and Zone D grass density on a 257x257 grid
    // and bilinearly interpolate across 2048x2048 for fast (<35ms) organic spatial zoning
    const ZG = 256;
    const earthGrid = new Float32Array((ZG + 1) * (ZG + 1));
    const mossGrid = new Float32Array((ZG + 1) * (ZG + 1));
    const roadDistGrid = new Float32Array((ZG + 1) * (ZG + 1));

    for (let gy = 0; gy <= ZG; gy++) {
      const v = gy / ZG;
      const wz = -14.0 + v * 28.0;
      for (let gx = 0; gx <= ZG; gx++) {
        const u = gx / ZG;
        const wx = -16.0 + u * 32.0;

        // Keep outer meadow sub-patch [u: 0.0..0.18, v: 0.0..0.18] (top-left canvas -> UV v: 0.82..1.0) pure grass!
        // Note: Canvas y=0 corresponds to UV v=1.0, so top-left (u < 0.16, v < 0.16) is wx in [-16..-10.9], wz in [-14..-9.5].
        const inPureMeadowPatch = (u <= 0.22 && v <= 0.19) || (u >= 0.58 && u <= 0.88 && v <= 0.19);

        const nJitter = (samplePeriodicGrid(g19, u * 1.3, v * 1.3) - 0.5) * 0.55;
        const rSdf = signedDistRoads(wx, wz, roads);
        roadDistGrid[gy * (ZG + 1) + gx] = rSdf;

        // Zone A: Under-eave earthen aprons & porch thresholds
        let eMask = 0;
        if (!inPureMeadowPatch) {
          for (let b = 0; b < buildingAnchors.length; b++) {
            const ba = buildingAnchors[b];
            const dx = wx - ba.x;
            const dz = wz - ba.z;
            const lx = dx * ba.cosR - dz * ba.sinR;
            const lz = dx * ba.sinR + dz * ba.cosR;
            const ellD = Math.hypot(lx / ba.rx, lz / ba.rz) + nJitter * 0.22;
            const m1 = 1.0 - smoothstep(0.68, 1.12, ellD);
            const pD = Math.hypot(wx - ba.porchX, wz - ba.porchZ) / ba.porchR + nJitter * 0.20;
            const m2 = 1.0 - smoothstep(0.50, 1.08, pD);
            eMask = Math.max(eMask, m1, m2 * 0.92);
          }
        }

        // Zone B: Moist deep moss & humus along north fence (z=-10.2), east/west fences (|x|=12.9),
        // south canal bank (z=9.0..10.1), and static perimeter tree roots
        let mMask = 0;
        if (!inPureMeadowPatch) {
          // North fence band (excluding center gate |x|<1.8)
          if (Math.abs(wx) > 1.55 && Math.abs(wx) < 13.4) {
            const dNF = Math.abs(wz - (-10.15)) + nJitter * 0.42;
            mMask = Math.max(mMask, (1.0 - smoothstep(0.35, 1.85, dNF)) * 0.88);
          }
          // East & West fence bands (|z| in 3.3..9.8)
          if (Math.abs(wz) > 3.2 && wz > -10.2 && wz < 9.5) {
            const dEF = Math.abs(Math.abs(wx) - 12.85) + nJitter * 0.42;
            mMask = Math.max(mMask, (1.0 - smoothstep(0.35, 1.75, dEF)) * 0.86);
          }
          // South canal moist bank (z = 8.4..10.3)
          if (wz > 7.9 && wz < 10.6 && Math.abs(wx) > 1.45) {
            const dCB = Math.abs(wz - 9.55) + nJitter * 0.36;
            mMask = Math.max(mMask, (1.0 - smoothstep(0.35, 1.55, dCB)) * 0.92);
          }
          // Perimeter tree root humus circles
          for (let t = 0; t < STATIC_PERIMETER_TREE_PTS.length; t++) {
            const tp = STATIC_PERIMETER_TREE_PTS[t];
            const dT = Math.hypot(wx - tp[0], wz - tp[1]) + nJitter * 0.35;
            if (dT < 2.2) {
              mMask = Math.max(mMask, (1.0 - smoothstep(0.55, 1.95, dT)) * 0.90);
            }
          }
          // Suppress moss directly on packed porch earth
          mMask *= (1.0 - eMask * 0.75);
        }

        earthGrid[gy * (ZG + 1) + gx] = clamp01(eMask);
        mossGrid[gy * (ZG + 1) + gx] = clamp01(mMask);
      }
    }

    const mImg = mCtx.createImageData(S, S);
    const bImg = bCtx.createImageData(S, S);
    const rImg = rCtx.createImageData(S, S);
    const mD = mImg.data;
    const bD = bImg.data;
    const rD = rImg.data;

    // Coarse 512x512 grass blade density map for Zone D (0..1)
    const DENS_SZ = 512;
    const bladeDensity = new Float32Array(DENS_SZ * DENS_SZ);

    for (let y = 0; y < S; y++) {
      const v = y / S;
      const gyF = v * ZG;
      const gy0 = Math.min(ZG - 1, gyF | 0);
      const fyZ = gyF - gy0;
      const rowZ0 = gy0 * (ZG + 1);
      const rowZ1 = (gy0 + 1) * (ZG + 1);

      const nyF = v * NG;
      const ny0 = Math.min(NG - 1, nyF | 0);
      const fyN = nyF - ny0;
      const rowN0 = ny0 * (NG + 1);
      const rowN1 = (ny0 + 1) * (NG + 1);

      for (let x = 0; x < S; x++) {
        const u = x / S;
        const nxF = u * NG;
        const nx0 = Math.min(NG - 1, nxF | 0);
        const fxN = nxF - nx0;

        const fbmSun =
          (fbmSunGrid[rowN0 + nx0] * (1 - fxN) + fbmSunGrid[rowN0 + nx0 + 1] * fxN) * (1 - fyN) +
          (fbmSunGrid[rowN1 + nx0] * (1 - fxN) + fbmSunGrid[rowN1 + nx0 + 1] * fxN) * fyN;
        const fbmSoil =
          (fbmSoilGrid[rowN0 + nx0] * (1 - fxN) + fbmSoilGrid[rowN0 + nx0 + 1] * fxN) * (1 - fyN) +
          (fbmSoilGrid[rowN1 + nx0] * (1 - fxN) + fbmSoilGrid[rowN1 + nx0 + 1] * fxN) * fyN;

        const iSun = Math.min(LUT_N - 1, (fbmSun * (LUT_N - 1)) | 0);
        const iSoil = Math.min(LUT_N - 1, (fbmSoil * (LUT_N - 1)) | 0);
        const k = iSoil * LUT_N + iSun;

        let cr = lutR[k];
        let cg = lutG[k];
        let cb = lutB[k];
        let hv = lutH[k];
        let rv = lutRough[k];

        // Bilinear sample Zone A (earthMask) & Zone B (mossMask)
        const gxF = u * ZG;
        const gx0 = Math.min(ZG - 1, gxF | 0);
        const fxZ = gxF - gx0;

        const eVal =
          (earthGrid[rowZ0 + gx0] * (1 - fxZ) + earthGrid[rowZ0 + gx0 + 1] * fxZ) * (1 - fyZ) +
          (earthGrid[rowZ1 + gx0] * (1 - fxZ) + earthGrid[rowZ1 + gx0 + 1] * fxZ) * fyZ;
        const mVal =
          (mossGrid[rowZ0 + gx0] * (1 - fxZ) + mossGrid[rowZ0 + gx0 + 1] * fxZ) * (1 - fyZ) +
          (mossGrid[rowZ1 + gx0] * (1 - fxZ) + mossGrid[rowZ1 + gx0 + 1] * fxZ) * fyZ;

        const microGrain =
          (microGrid[rowN0 + nx0] * (1 - fxN) + microGrid[rowN0 + nx0 + 1] * fxN) * (1 - fyN) +
          (microGrid[rowN1 + nx0] * (1 - fxN) + microGrid[rowN1 + nx0 + 1] * fxN) * fyN;

        // Blend Zone B: Moist deep moss & black humus along fences, trees & canal
        if (mVal > 0.01) {
          const mi = Math.min(31, ((fbmSun * 0.55 + microGrain * 0.45) * 31) | 0);
          const mH = 90 + microGrain * 34;
          const mRough = Math.round((0.56 + microGrain * 0.14) * 255);
          cr = Math.round(cr * (1 - mVal) + mossRampR[mi] * mVal);
          cg = Math.round(cg * (1 - mVal) + mossRampG[mi] * mVal);
          cb = Math.round(cb * (1 - mVal) + mossRampB[mi] * mVal);
          hv = Math.round(hv * (1 - mVal) + mH * mVal);
          rv = Math.round(rv * (1 - mVal) + mRough * mVal);
        }

        // Blend Zone A: Warm tamped earthen apron under house eaves & porch steps
        if (eVal > 0.01) {
          const ei = Math.min(31, ((fbmSun * 0.45 + microGrain * 0.55) * 31) | 0);
          const eH = 74 + microGrain * 18;
          const eRough = Math.round((0.68 + microGrain * 0.08) * 255);
          cr = Math.round(cr * (1 - eVal) + earthRampR[ei] * eVal);
          cg = Math.round(cg * (1 - eVal) + earthRampG[ei] * eVal);
          cb = Math.round(cb * (1 - eVal) + earthRampB[ei] * eVal);
          hv = Math.round(hv * (1 - eVal) + eH * eVal);
          rv = Math.round(rv * (1 - eVal) + eRough * eVal);
        }

        const idx = (y * S + x) * 4;
        mD[idx] = cr;
        mD[idx + 1] = cg;
        mD[idx + 2] = cb;
        mD[idx + 3] = 255;

        bD[idx] = hv;
        bD[idx + 1] = hv;
        bD[idx + 2] = hv;
        bD[idx + 3] = 255;

        rD[idx] = rv;
        rD[idx + 1] = rv;
        rD[idx + 2] = rv;
        rD[idx + 3] = 255;

        if ((x & 3) === 0 && (y & 3) === 0) {
          const soilBare = fbmSoil > 0.65 ? smoothstep(0.65, 0.84, fbmSoil) : 0.0;
          let dens = 0.42 + fbmSun * 0.54 + mVal * 0.24;
          dens *= (1.0 - soilBare * 0.90);
          dens *= (1.0 - eVal * 0.91);
          bladeDensity[(y >> 2) * DENS_SZ + (x >> 2)] = Math.max(0.05, Math.min(1.25, dens));
        }
      }
    }

    mCtx.putImageData(mImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    // Zone D1: 28,000 Density-Masked Anisotropic Grass Blade Strokes
    const TOTAL_BLADES = 28000;
    const BUCKETS = 28;
    const BLADES_PER_BUCKET = TOTAL_BLADES / BUCKETS;
    const baseWindRad = (-18 * Math.PI) / 180;
    const spreadRad = (24 * Math.PI) / 180;

    mCtx.lineCap = 'round';
    bCtx.lineCap = 'round';

    for (let b = 0; b < BUCKETS; b++) {
      const frac = b / (BUCKETS - 1);
      const lw = 1.0 + (b % 4) * 0.38;
      const hue = 124 + (b % 6) * 4.2;
      const rootColor = oklchCss(0.18 + frac * 0.08, 0.088, hue + 9, 0.76);
      const tipColor = oklchCss(0.39 + frac * 0.15, 0.122, hue, 0.86);

      mCtx.beginPath();
      bCtx.beginPath();
      const tips = [];

      let accepted = 0;
      let tries = 0;
      while (accepted < BLADES_PER_BUCKET && tries < BLADES_PER_BUCKET * 3) {
        tries++;
        const x0 = rng() * S;
        const y0 = rng() * S;
        const dIdx = (((y0 | 0) >> 2) % DENS_SZ) * DENS_SZ + (((x0 | 0) >> 2) % DENS_SZ);
        const dens = bladeDensity[dIdx];
        if (rng() > dens) continue;
        accepted++;

        const len = (4.5 + rng() * 8.5) * (0.72 + dens * 0.42);
        const ang = baseWindRad - Math.PI * 0.5 + (rng() * 2 - 1) * spreadRad;
        const bend = (0.18 + rng() * 0.26) * len;
        const mx = x0 + Math.cos(ang) * len * 0.5;
        const my = y0 + Math.sin(ang) * len * 0.5;
        const x1 = x0 + Math.cos(ang + 0.22) * len + bend * 0.35;
        const y1 = y0 + Math.sin(ang + 0.22) * len;

        mCtx.moveTo(x0, y0);
        mCtx.lineTo(mx, my);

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

      const bh = 148 + Math.round(frac * 58);
      bCtx.strokeStyle = `rgba(${bh},${bh},${bh},0.64)`;
      bCtx.lineWidth = lw;
      bCtx.stroke();
    }

    // Zone D2: Micro 3-leaf Clover clusters & subtle Spring White/Dandelion flower specks in lush grass zones
    for (let c = 0; c < 1850; c++) {
      const cx = rng() * S;
      const cy = rng() * S;
      const dIdx = (((cy | 0) >> 2) % DENS_SZ) * DENS_SZ + (((cx | 0) >> 2) % DENS_SZ);
      const dens = bladeDensity[dIdx];
      if (dens < 0.72) continue;

      const rot0 = rng() * Math.PI * 2;
      const leafR = 1.6 + rng() * 1.3;
      const cLum = 0.36 + rng() * 0.14;
      mCtx.fillStyle = oklchCss(cLum, 0.118, 128 + rng() * 12, 0.88);
      bCtx.fillStyle = 'rgba(176,176,176,0.7)';
      for (let lf = 0; lf < 3; lf++) {
        const a = rot0 + lf * ((Math.PI * 2) / 3);
        const lx = cx + Math.cos(a) * (leafR * 0.95);
        const ly = cy + Math.sin(a) * (leafR * 0.95);
        mCtx.beginPath();
        mCtx.moveTo(cx, cy);
        mCtx.lineTo(lx + Math.cos(a + 0.55) * leafR, ly + Math.sin(a + 0.55) * leafR);
        mCtx.lineTo(lx + Math.cos(a) * leafR * 1.25, ly + Math.sin(a) * leafR * 1.25);
        mCtx.lineTo(lx + Math.cos(a - 0.55) * leafR, ly + Math.sin(a - 0.55) * leafR);
        mCtx.closePath();
        mCtx.fill();
        bCtx.fillRect(lx - 1, ly - 1, 2.2, 2.2);
      }

      // 1 in 6 lush clover patches gets a tiny 5-petal white clover or dandelion blossom speck (diameter 2.5..4.5px)
      if (c % 6 === 0) {
        const isDandelion = c % 18 === 0;
        const fR = 1.3 + rng() * 0.95; // radius 1.3..2.25 -> diameter 2.6..4.5px
        const fx = cx + (rng() - 0.5) * 6;
        const fy = cy + (rng() - 0.5) * 6;
        mCtx.fillStyle = isDandelion
          ? oklchCss(0.71, 0.135, 84, 0.92)
          : oklchCss(0.76, 0.030, 88, 0.90);
        mCtx.beginPath();
        for (let pt = 0; pt < 5; pt++) {
          const pa = rot0 + (pt / 5) * Math.PI * 2;
          const rOut = fR;
          const rIn = fR * 0.48;
          const paMid = pa + Math.PI / 5;
          if (pt === 0) mCtx.moveTo(fx + Math.cos(pa) * rOut, fy + Math.sin(pa) * rOut);
          else mCtx.lineTo(fx + Math.cos(pa) * rOut, fy + Math.sin(pa) * rOut);
          mCtx.lineTo(fx + Math.cos(paMid) * rIn, fy + Math.sin(paMid) * rIn);
        }
        mCtx.closePath();
        mCtx.fill();
        bCtx.fillStyle = 'rgb(208,208,208)';
        bCtx.fill();
      }
    }

    // World [-16..16] x [-14..14] mapped onto UV [0..1]
    function worldToPx(wx, wz) {
      return {
        px: ((wx + 16) / 32) * S,
        py: ((wz + 14) / 28) * S
      };
    }

    // Pass 1: Earth & pebble road shoulders (width + 0.68m = 0.34m per side)
    roads.forEach((rd) => {
      const a = worldToPx(rd.x1, rd.z1);
      const b = worldToPx(rd.x2, rd.z2);
      const pw = (rd.w / 32) * S;
      const shoulderPx = (0.34 / 32) * S * 2;

      mCtx.strokeStyle = oklchCss(0.34, 0.058, 70, 0.86);
      mCtx.lineWidth = pw + shoulderPx;
      mCtx.lineCap = 'round';
      mCtx.beginPath();
      mCtx.moveTo(a.px, a.py);
      mCtx.lineTo(b.px, b.py);
      mCtx.stroke();

      rCtx.strokeStyle = 'rgb(198,198,198)';
      rCtx.lineWidth = pw + shoulderPx;
      rCtx.lineCap = 'round';
      rCtx.beginPath();
      mCtx.moveTo(a.px, a.py);
      rCtx.moveTo(a.px, a.py);
      rCtx.lineTo(b.px, b.py);
      rCtx.stroke();
    });

    // Zone D3: ~1,400 Angular 4-6 Sided Small Gravel Pebbles (3..7px diameter) along road shoulders & house aprons
    let placedPebbles = 0;
    let pebbleAttempts = 0;
    while (placedPebbles < 1420 && pebbleAttempts < 7500) {
      pebbleAttempts++;
      let wx, wz;
      if (pebbleAttempts % 3 !== 0) {
        // Road shoulder band (0.15m .. 0.75m outside road edge)
        const rd = roads[pebbleAttempts % roads.length];
        const t = rng();
        const side = rng() > 0.5 ? 1 : -1;
        const dx = rd.x2 - rd.x1;
        const dz = rd.z2 - rd.z1;
        const len = Math.hypot(dx, dz) || 1;
        const off = rd.w * 0.5 + 0.14 + rng() * 0.62;
        wx = rd.x1 + dx * t + (-dz / len) * side * off;
        wz = rd.z1 + dz * t + (dx / len) * side * off;
        if (signedDistRoads(wx, wz, roads) < 0.08) continue;
      } else {
        // House under-eave & porch apron gravel
        const ba = buildingAnchors[pebbleAttempts % buildingAnchors.length];
        const ang = rng() * Math.PI * 2;
        const rad = 1.05 + rng() * 1.15;
        wx = ba.x + Math.cos(ang) * rad * 1.08;
        wz = ba.z + Math.sin(ang) * rad;
      }
      if (Math.abs(wx) > 14.8 || wz < -9.4 || wz > 9.8) continue;
      const pt = worldToPx(wx, wz);
      const diam = 3.0 + rng() * 4.0; // 3..7px
      const nVerts = 4 + ((rng() * 3) | 0); // 4..6 angular vertices
      const lum = 0.42 + rng() * 0.15;
      const hue = 65 + rng() * 30;
      const chr = 0.020 + rng() * 0.018;
      drawAngularPebble(mCtx, bCtx, rCtx, pt.px, pt.py, diam * 0.5, rng() * Math.PI * 2, nVerts, rng, lum, chr, hue);
      placedPebbles++;
    }
    void roadDistGrid;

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

          const major = (11 + rng() * 13) * 0.52;
          const minor = (8 + rng() * 9) * 0.52;
          const rot = rng() * Math.PI * 2;
          const nVerts = 5 + ((rng() * 3) | 0);
          const lum = 0.39 + rng() * 0.18;
          const hue = 56 + rng() * 40;
          const chr = 0.024 + rng() * 0.032;
          drawIrregularCobble(mCtx, bCtx, rCtx, cx, cy, major, minor, rot, nVerts, rng, lum, chr, hue);
        }
      }
    });

    overlayNoise(mCtx, S, 0.08, 'overlay');
    overlayNoise(bCtx, S, 0.10, 'overlay');

    const texSet = finalizeTextureSet(p, 1, 1, 1.95, false);
    groundTexCache[cacheKey] = texSet;
    return texSet;
  }

  // -------------------------------------------------------------------------
  // 1b. Satoyama Hillside Canopy & Slope Micro-Relief PBR Texture Set (512x512)
  //     - Periodic multi-octave FBM (periods 6, 15, 34) + ~900 crown clumps
  //     - High-value micro-AO & hue-flutter albedo (sRGB ~196..250) so Linear
  //       OKLCH vertex colors remain pure while gaining rich tree-crown relief
  // -------------------------------------------------------------------------
  function generateHillsideCanopyTextureSet(size) {
    const S = size || 512;
    const p = makeCanvasPair(S);
    const { mCtx, bCtx, rCtx } = p;
    const rng = makeRng(774109);

    const g6 = makePeriodicGrid(6, 6103);
    const g15 = makePeriodicGrid(15, 15217);
    const g34 = makePeriodicGrid(34, 34301);

    const mImg = mCtx.createImageData(S, S);
    const bImg = bCtx.createImageData(S, S);
    const rImg = rCtx.createImageData(S, S);
    const mD = mImg.data;
    const bD = bImg.data;
    const rD = rImg.data;

    for (let y = 0; y < S; y++) {
      const v = y / S;
      for (let x = 0; x < S; x++) {
        const u = x / S;
        const fbm =
          samplePeriodicGrid(g6, u, v) * 0.44 +
          samplePeriodicGrid(g15, u, v) * 0.34 +
          samplePeriodicGrid(g34, u, v) * 0.22;
        const cVal = smoothstep(0.16, 0.84, fbm);

        // Neutral-warm-green micro-AO modulation (sRGB 196..248 -> ~0.77..0.97)
        const baseV = 196 + cVal * 52;
        const warmShift = (samplePeriodicGrid(g15, u + 0.41, v + 0.23) - 0.5) * 12;
        const idx = (y * S + x) * 4;
        mD[idx] = Math.max(182, Math.min(252, Math.round(baseV + warmShift * 0.6)));
        mD[idx + 1] = Math.max(188, Math.min(254, Math.round(baseV + 3)));
        mD[idx + 2] = Math.max(176, Math.min(248, Math.round(baseV - warmShift * 0.7)));
        mD[idx + 3] = 255;

        const hv = Math.round(78 + cVal * 116);
        bD[idx] = hv;
        bD[idx + 1] = hv;
        bD[idx + 2] = hv;
        bD[idx + 3] = 255;

        // Roughness: deep cedar shadow 0.92 -> sunlit crown 0.76
        const rv = Math.round((0.92 - cVal * 0.16) * 255);
        rD[idx] = rv;
        rD[idx + 1] = rv;
        rD[idx + 2] = rv;
        rD[idx + 3] = 255;
      }
    }

    mCtx.putImageData(mImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    // Stamp ~920 tile-wrapped organic tree-crown tufts for tactile Satoyama forest canopy bump
    const drawCrownClump = (cx, cy, rad, isSunlit) => {
      const bg = bCtx.createRadialGradient(cx - rad * 0.18, cy - rad * 0.18, rad * 0.08, cx, cy, rad);
      const peakH = isSunlit ? 210 + Math.round(rng() * 32) : 156 + Math.round(rng() * 28);
      bg.addColorStop(0.0, `rgba(${peakH},${peakH},${peakH},0.42)`);
      bg.addColorStop(0.65, `rgba(${peakH - 22},${peakH - 22},${peakH - 22},0.22)`);
      bg.addColorStop(1.0, 'rgba(92,92,92,0.0)');
      bCtx.fillStyle = bg;
      bCtx.beginPath();
      bCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      bCtx.fill();

      const mg = mCtx.createRadialGradient(cx - rad * 0.2, cy - rad * 0.2, rad * 0.1, cx, cy, rad);
      mg.addColorStop(0.0, isSunlit ? 'rgba(246,252,236,0.24)' : 'rgba(182,194,178,0.22)');
      mg.addColorStop(1.0, 'rgba(210,218,206,0.0)');
      mCtx.fillStyle = mg;
      mCtx.beginPath();
      mCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      mCtx.fill();
    };

    for (let i = 0; i < 920; i++) {
      const cx = rng() * S;
      const cy = rng() * S;
      const rad = 5.5 + rng() * 13.5;
      const isSunlit = i >= 420;
      drawCrownClump(cx, cy, rad, isSunlit);

      // Seamless wrap across tile borders
      const wrapX = cx < rad ? S : cx > S - rad ? -S : 0;
      const wrapY = cy < rad ? S : cy > S - rad ? -S : 0;
      if (wrapX !== 0) drawCrownClump(cx + wrapX, cy, rad, isSunlit);
      if (wrapY !== 0) drawCrownClump(cx, cy + wrapY, rad, isSunlit);
      if (wrapX !== 0 && wrapY !== 0) drawCrownClump(cx + wrapX, cy + wrapY, rad, isSunlit);
    }

    overlayNoise(mCtx, S, 0.05, 'overlay');
    overlayNoise(bCtx, S, 0.10, 'overlay');

    return finalizeTextureSet(p, 1, 1, 1.75, false);
  }

  // -------------------------------------------------------------------------
  // 2. 4-Quadrant Multi-Region Architecture Atlas (1024x1024)
  // -------------------------------------------------------------------------
  function generateArchitectureAtlasSet(size) {
    const S = size || 1024;
    const H = S * 0.5;
    const p = makeCanvasPair(S);
    const { mCtx, bCtx, rCtx } = p;
    const rng = makeRng(20260418);

    bCtx.fillStyle = 'rgb(128,128,128)';
    bCtx.fillRect(0, 0, S, S);
    rCtx.fillStyle = 'rgb(208,208,208)';
    rCtx.fillRect(0, 0, S, S);

    // --- Q0: Exterior Plaster Wall (top 76%) & Cut-Stone Foundation (bottom 24%) ---
    {
      const fndTop = Math.round(H * 0.76);
      const wg = mCtx.createLinearGradient(0, 0, 0, fndTop);
      wg.addColorStop(0.0, oklchCss(0.66, 0.018, 82));
      wg.addColorStop(0.14, oklchCss(0.73, 0.018, 84));
      wg.addColorStop(0.72, oklchCss(0.70, 0.020, 82));
      wg.addColorStop(0.90, oklchCss(0.52, 0.025, 76));
      wg.addColorStop(1.0, oklchCss(0.34, 0.028, 72));
      mCtx.fillStyle = wg;
      mCtx.fillRect(0, 0, H, fndTop);

      bCtx.fillStyle = 'rgb(148,148,148)';
      bCtx.fillRect(0, 0, H, fndTop);
      rCtx.fillStyle = 'rgb(212,212,212)';
      rCtx.fillRect(0, 0, H, fndTop);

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

      mCtx.fillStyle = oklchCss(0.18, 0.02, 72);
      mCtx.fillRect(0, fndTop, H, H - fndTop);
      bCtx.fillStyle = 'rgb(34,34,34)';
      bCtx.fillRect(0, fndTop, H, H - fndTop);
      rCtx.fillStyle = 'rgb(228,228,228)';
      rCtx.fillRect(0, fndTop, H, H - fndTop);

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

      const dx0 = 648;
      const dw = 200;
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

      mCtx.fillStyle = oklchCss(0.34, 0.075, 56);
      mCtx.fillRect(dx0, 0, 14, H);
      mCtx.fillRect(dx0 + dw - 14, 0, 14, H);
      mCtx.fillRect(dx0 + dw * 0.5 - 5, 0, 10, H);
      [0, H * 0.21, H * 0.42, waistY - 6, H - 14].forEach((ry) => {
        mCtx.fillStyle = oklchCss(0.34, 0.075, 56);
        mCtx.fillRect(dx0, ry, dw, 12);
        bCtx.fillStyle = 'rgb(198,198,198)';
        bCtx.fillRect(dx0, ry, dw, 12);
      });
      bCtx.fillStyle = 'rgb(212,212,212)';
      bCtx.fillRect(dx0, 0, 14, H);
      bCtx.fillRect(dx0 + dw - 14, 0, 14, H);
      bCtx.fillRect(dx0 + dw * 0.5 - 5, 0, 10, H);

      for (let m = 1; m <= 7; m++) {
        const mx = dx0 + 14 + ((dw - 28) * m) / 8 - 3.5;
        mCtx.fillStyle = oklchCss(0.36, 0.078, 57);
        mCtx.fillRect(mx, 10, 7, waistY - 14);
        mCtx.fillStyle = oklchCss(0.16, 0.03, 52);
        mCtx.fillRect(mx + 7, 10, 2.5, waistY - 14);

        bCtx.fillStyle = 'rgb(220,220,220)';
        bCtx.fillRect(mx, 10, 7, waistY - 14);
      }

      const nx0 = 848;
      const nw = S - nx0;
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

        for (let wy = panel.y0; wy < panel.y0 + 256; wy += 5) {
          bCtx.fillStyle = wy % 10 === 0 ? 'rgba(182,182,182,0.45)' : 'rgba(102,102,102,0.45)';
          bCtx.fillRect(nx0, wy, nw, 2);
        }
        for (let wx = nx0; wx < S; wx += 5) {
          bCtx.fillStyle = wx % 10 === 0 ? 'rgba(176,176,176,0.38)' : 'rgba(108,108,108,0.38)';
          bCtx.fillRect(wx, panel.y0, 2, 256);
        }

        [nx0 + nw * 0.33, nx0 + nw * 0.67].forEach((sx) => {
          mCtx.fillStyle = oklchCss(0.15, 0.03, panel.baseH);
          mCtx.fillRect(sx - 2, panel.y0 + 38, 4, 218);
          bCtx.fillStyle = 'rgb(36,36,36)';
          bCtx.fillRect(sx - 2, panel.y0 + 38, 4, 218);
        });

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

    // --- Q2: Hon-Gawara Clay Roof Tiles ---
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
          const dL = (rng() - 0.5) * 0.10;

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

          mCtx.fillStyle = 'rgba(12, 15, 18, 0.62)';
          mCtx.fillRect(x, y + rh - 5, cw, 5);
          bCtx.fillStyle = 'rgb(28,28,28)';
          bCtx.fillRect(x, y + rh - 5, cw, 5);

          const pr = Math.round((0.44 + rng() * 0.18) * 255);
          const cr = Math.round((0.36 + rng() * 0.14) * 255);
          rCtx.fillStyle = `rgb(${pr},${pr},${pr})`;
          rCtx.fillRect(x, y, panW, rh);
          rCtx.fillStyle = `rgb(${cr},${cr},${cr})`;
          rCtx.fillRect(capX, y, capW, rh);
        }
      }
    }

    // --- Q3: Warm Washi Shoji Window + Brick/Stone Chimney ---
    {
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
        const sootFactor = r < 3 ? (3 - r) * 0.055 : 0;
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
  // 3. Tree Atlas Generator (1024x1024)
  // -------------------------------------------------------------------------
  function generateTreeAtlasSet(size) {
    const S = size || 1024;
    const H = S * 0.5;
    const p = makeCanvasPair(S);
    const { mCtx, bCtx, rCtx } = p;
    const rng = makeRng(884217);

    mCtx.fillStyle = oklchCss(0.20, 0.065, 146);
    mCtx.fillRect(0, 0, S, H);
    bCtx.fillStyle = 'rgb(52,52,52)';
    bCtx.fillRect(0, 0, S, H);
    rCtx.fillStyle = 'rgb(172,172,172)';
    rCtx.fillRect(0, 0, S, H);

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

    mCtx.fillStyle = oklchCss(0.31, 0.055, 58);
    mCtx.fillRect(0, H, S, H);
    bCtx.fillStyle = 'rgb(136,136,136)';
    bCtx.fillRect(0, H, S, H);
    rCtx.fillStyle = 'rgb(230,230,230)';
    rCtx.fillRect(0, H, S, H);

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
  // 4. Villager & Carrier Multi-Region Atlas (1024x1024)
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

    // Q0: Face Skin & Cheerful Expression
    {
      mCtx.fillStyle = oklchCss(0.76, 0.055, 72);
      mCtx.fillRect(0, 0, H, H);
      rCtx.fillStyle = 'rgb(156,156,156)';
      rCtx.fillRect(0, 0, H, H);

      [204, 308].forEach((cx) => {
        const cg = mCtx.createRadialGradient(cx, 286, 2, cx, 286, 26);
        cg.addColorStop(0, oklchCss(0.65, 0.135, 24, 0.65));
        cg.addColorStop(1, oklchCss(0.76, 0.055, 72, 0.0));
        mCtx.fillStyle = cg;
        mCtx.beginPath();
        mCtx.arc(cx, 286, 26, 0, Math.PI * 2);
        mCtx.fill();
      });

      mCtx.strokeStyle = oklchCss(0.18, 0.025, 48);
      mCtx.lineCap = 'round';
      mCtx.lineWidth = 7.5;
      [216, 296].forEach((ex) => {
        mCtx.beginPath();
        mCtx.arc(ex, 262, 16, Math.PI * 1.12, Math.PI * 1.88);
        mCtx.stroke();
      });
      mCtx.lineWidth = 4.5;
      [214, 298].forEach((ex, idx) => {
        mCtx.beginPath();
        mCtx.arc(ex, 236, 15, Math.PI * (idx === 0 ? 1.18 : 1.12), Math.PI * (idx === 0 ? 1.88 : 1.82));
        mCtx.stroke();
      });
      mCtx.strokeStyle = oklchCss(0.36, 0.11, 24);
      mCtx.lineWidth = 5.5;
      mCtx.beginPath();
      mCtx.arc(256, 284, 13, Math.PI * 0.16, Math.PI * 0.84);
      mCtx.stroke();
    }

    // Q1: Woven Kimono Fabric
    {
      mCtx.fillStyle = oklchCss(0.68, 0.008, 82);
      mCtx.fillRect(H, 0, H, H);
      bCtx.fillStyle = 'rgb(132,132,132)';
      bCtx.fillRect(H, 0, H, H);
      rCtx.fillStyle = 'rgb(218,218,218)';
      rCtx.fillRect(H, 0, H, H);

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
      for (let t = 0; t < H; t += 4) {
        bCtx.fillStyle = t % 8 === 0 ? 'rgba(154,154,154,0.30)' : 'rgba(104,104,104,0.30)';
        bCtx.fillRect(H, t, H, 2);
      }
    }

    // Q2: Dark Hair + Woven Bamboo Basket
    {
      mCtx.fillStyle = oklchCss(0.19, 0.018, 250);
      mCtx.fillRect(0, H, 256, H);
      bCtx.fillStyle = 'rgb(124,124,124)';
      bCtx.fillRect(0, H, 256, H);
      rCtx.fillStyle = 'rgb(108,108,108)';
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

    // Q3: Brocade Obi & Collar + White Tabi & Wooden Geta
    {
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

      mCtx.fillStyle = oklchCss(0.76, 0.018, 84);
      mCtx.fillRect(768, H, 256, 256);
      mCtx.fillStyle = oklchCss(0.45, 0.125, 27);
      mCtx.fillRect(768, H + 180, 256, 76);

      mCtx.fillStyle = oklchCss(0.75, 0.015, 84);
      mCtx.fillRect(H, 768, 256, 256);
      rCtx.fillStyle = 'rgb(220,220,220)';
      rCtx.fillRect(H, 768, 256, 256);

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
  // 5. Stone & Irregular Cobblestone Atlas (1024x1024) for stageMasonryMesh
  // -------------------------------------------------------------------------
  function generateStoneCobbleAtlasSet(size) {
    const S = size || 1024;
    const H = S * 0.5;
    const p = makeCanvasPair(S);
    const { mCtx, bCtx, rCtx } = p;
    const rng = makeRng(918733);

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
        if (cx < 32) {
          drawIrregularCobble(mCtx, bCtx, rCtx, cx + S, cy, rx, ry, rot, nVerts, rng, lum, chr, hue);
        } else if (cx > S - 32) {
          drawIrregularCobble(mCtx, bCtx, rCtx, cx - S, cy, rx, ry, rot, nVerts, rng, lum, chr, hue);
        }
      }
    }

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

    const set = finalizeTextureSet(p, 1, 1, 2.25, false);
    [set.map, set.normalMap, set.bumpMap, set.roughnessMap].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
    });
    return set;
  }

  // -------------------------------------------------------------------------
  // 6. Wood Texture Generator (512x512): Cedar+Stone Fence/Bridge/Props & Lacquered Statue
  // -------------------------------------------------------------------------
  function generateWoodTextureSet(size, variant) {
    const p = makeCanvasPair(size || 512);
    const { mCtx, bCtx, rCtx } = p;
    const S = p.size;
    const rng = makeRng(variant === 'lacquerStatue' ? 3319 : 5507);

    if (variant === 'lacquerStatue') {
      const g = mCtx.createLinearGradient(0, 0, 0, S);
      g.addColorStop(0, oklchCss(0.49, 0.175, 29));
      g.addColorStop(0.55, oklchCss(0.43, 0.170, 27));
      g.addColorStop(1, oklchCss(0.28, 0.105, 32));
      mCtx.fillStyle = g;
      mCtx.fillRect(0, 0, S, S);

      bCtx.fillStyle = 'rgb(128,128,128)';
      bCtx.fillRect(0, 0, S, S);
      rCtx.fillStyle = 'rgb(68,68,68)';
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

      mCtx.fillStyle = oklchCss(0.75, 0.055, 80);
      mCtx.beginPath();
      mCtx.ellipse(S * 0.5, S * 0.30, S * 0.24, S * 0.14, 0, 0, Math.PI * 2);
      mCtx.fill();

      mCtx.strokeStyle = oklchCss(0.20, 0.03, 45);
      mCtx.lineWidth = 9;
      mCtx.lineCap = 'round';
      [-0.1, 0.1].forEach((ox) => {
        mCtx.beginPath();
        mCtx.arc(S * (0.5 + ox), S * 0.30, S * 0.045, Math.PI * 1.15, Math.PI * 1.85);
        mCtx.stroke();
      });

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
      mCtx.fillStyle = oklchCss(0.47, 0.155, 25);
      mCtx.fillRect(0, 0, S, S);

      mCtx.fillStyle = oklchCss(0.31, 0.088, 255);
      mCtx.fillRect(0, 0, S, S * 0.14);
      mCtx.fillRect(0, S * 0.86, S, S * 0.14);

      mCtx.fillStyle = oklchCss(0.75, 0.034, 84);
      mCtx.fillRect(S * 0.16, S * 0.22, S * 0.68, S * 0.56);

      bCtx.fillStyle = 'rgb(174,174,174)';
      bCtx.fillRect(0, 0, S, S);
      rCtx.fillStyle = 'rgb(234,234,234)';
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
  // 8. Botanical Texture Generator (512x512):
  //    - Takenoko Bamboo Shoot
  //    - Watermelon
  //    - 4-Quadrant Meadow Flora Atlas ('grassBlade'):
  //        Q0 (Canvas 0..H, 0..H -> u:0..0.5, v:0.5..1.0): Veined grass blade (root L=0.19 -> tip L=0.54)
  //        Q1 (Canvas H..S, 0..H -> u:0.5..1.0, v:0.5..1.0): Clover & broadleaf rosette leaf with veins
  //        Q2 (Canvas 0..H, H..S -> u:0..0.5, v:0.0..0.5): White clover cream blossom + yamabuki gold center
  //        Q3 (Canvas H..S, H..S -> u:0.5..1.0, v:0.0..0.5): Left half Renge pink-violet, Right half Dandelion yellow
  // -------------------------------------------------------------------------
  function generateBotanicalTextureSet(size, variant) {
    const p = makeCanvasPair(size || 512);
    const { mCtx, bCtx, rCtx } = p;
    const S = p.size;
    const rng = makeRng(variant === 'watermelon' ? 7723 : variant === 'bambooShoot' ? 1907 : 6143);

    if (variant === 'watermelon') {
      mCtx.fillStyle = oklchCss(0.53, 0.148, 142);
      mCtx.fillRect(0, 0, S, S);
      bCtx.fillStyle = 'rgb(142,142,142)';
      bCtx.fillRect(0, 0, S, S);
      rCtx.fillStyle = 'rgb(64,64,64)';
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

      const sheathBands = 7;
      for (let r = 0; r < sheathBands; r++) {
        const yCenter = yTipEnd + ((yBaseStart - yTipEnd) * (r + 0.4)) / sheathBands;
        const bandH = (yBaseStart - yTipEnd) / sheathBands;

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
      // 4-Quadrant Meadow Flora Atlas (512x512)
      const H = S * 0.5;
      bCtx.fillStyle = 'rgb(128,128,128)';
      bCtx.fillRect(0, 0, S, S);
      rCtx.fillStyle = 'rgb(188,188,188)';
      rCtx.fillRect(0, 0, S, S);

      // Q0 (0..H, 0..H -> u:0..0.5, v:0.5..1.0): Veined grass blade (root L=0.19 at y=H -> tip L=0.54 at y=0)
      {
        const gg = mCtx.createLinearGradient(0, H, 0, 0);
        gg.addColorStop(0.0, oklchCss(0.19, 0.075, 144));
        gg.addColorStop(0.38, oklchCss(0.35, 0.112, 136));
        gg.addColorStop(0.75, oklchCss(0.47, 0.125, 130));
        gg.addColorStop(1.0, oklchCss(0.54, 0.130, 125));
        mCtx.fillStyle = gg;
        mCtx.fillRect(0, 0, H, H);
        rCtx.fillStyle = 'rgb(176,176,176)';
        rCtx.fillRect(0, 0, H, H);

        // Parallel blade ribs + central midrib
        for (let x = 8; x < H; x += 14) {
          const isMid = Math.abs(x - H * 0.5) < 10;
          mCtx.strokeStyle = isMid ? oklchCss(0.58, 0.115, 124, 0.65) : oklchCss(0.28, 0.09, 140, 0.35);
          mCtx.lineWidth = isMid ? 4 : 2;
          mCtx.beginPath();
          mCtx.moveTo(x, H);
          mCtx.lineTo(x, 0);
          mCtx.stroke();

          bCtx.fillStyle = isMid ? 'rgb(212,212,212)' : 'rgb(168,168,168)';
          bCtx.fillRect(x - 1, 0, isMid ? 5 : 3, H);
        }
      }

      // Q1 (H..S, 0..H -> u:0.5..1.0, v:0.5..1.0): Clover & broadleaf rosette leaf with pale V-chevron & veins
      {
        const cg = mCtx.createRadialGradient(H * 1.5, H * 0.55, 10, H * 1.5, H * 0.5, H * 0.62);
        cg.addColorStop(0.0, oklchCss(0.28, 0.095, 140));
        cg.addColorStop(0.62, oklchCss(0.42, 0.122, 133));
        cg.addColorStop(1.0, oklchCss(0.48, 0.125, 128));
        mCtx.fillStyle = cg;
        mCtx.fillRect(H, 0, H, H);
        rCtx.fillStyle = 'rgb(166,166,166)';
        rCtx.fillRect(H, 0, H, H);

        // Characteristic white-clover pale crescent chevron mark
        mCtx.strokeStyle = oklchCss(0.62, 0.075, 122, 0.52);
        mCtx.lineWidth = 11;
        mCtx.lineCap = 'round';
        mCtx.beginPath();
        mCtx.arc(H * 1.5, H * 0.58, H * 0.24, Math.PI * 1.15, Math.PI * 1.85);
        mCtx.stroke();

        // Branching leaf veins
        mCtx.strokeStyle = oklchCss(0.24, 0.08, 142, 0.45);
        mCtx.lineWidth = 3;
        mCtx.beginPath();
        mCtx.moveTo(H * 1.5, H - 8);
        mCtx.lineTo(H * 1.5, 12);
        mCtx.stroke();
        bCtx.strokeStyle = 'rgb(196,196,196)';
        bCtx.lineWidth = 4;
        bCtx.stroke();

        for (let k = 1; k <= 5; k++) {
          const vy = H - k * (H / 6);
          [-1, 1].forEach((s) => {
            mCtx.beginPath();
            mCtx.moveTo(H * 1.5, vy);
            mCtx.lineTo(H * 1.5 + s * H * 0.36, vy - H * 0.10);
            mCtx.stroke();
            bCtx.beginPath();
            bCtx.moveTo(H * 1.5, vy);
            bCtx.lineTo(H * 1.5 + s * H * 0.36, vy - H * 0.10);
            bCtx.stroke();
          });
        }
      }

      // Q2 (0..H, H..S -> u:0..0.5, v:0.0..0.5): White clover / spring cream blossom + yamabuki gold center
      {
        const cx = H * 0.5;
        const cy = H * 1.5;
        const fg = mCtx.createRadialGradient(cx, cy, 6, cx, cy, H * 0.52);
        fg.addColorStop(0.0, oklchCss(0.70, 0.140, 82));
        fg.addColorStop(0.24, oklchCss(0.73, 0.095, 84));
        fg.addColorStop(0.46, oklchCss(0.75, 0.038, 88));
        fg.addColorStop(1.0, oklchCss(0.77, 0.030, 88));
        mCtx.fillStyle = fg;
        mCtx.fillRect(0, H, H, H);
        rCtx.fillStyle = 'rgb(172,172,172)';
        rCtx.fillRect(0, H, H, H);

        // Radial petal ridges
        for (let a = 0; a < 16; a++) {
          const ang = (a / 16) * Math.PI * 2;
          mCtx.strokeStyle = oklchCss(0.66, 0.035, 85, 0.35);
          mCtx.lineWidth = 3;
          mCtx.beginPath();
          mCtx.moveTo(cx + Math.cos(ang) * 24, cy + Math.sin(ang) * 24);
          mCtx.lineTo(cx + Math.cos(ang) * (H * 0.48), cy + Math.sin(ang) * (H * 0.48));
          mCtx.stroke();

          bCtx.strokeStyle = 'rgb(206,206,206)';
          bCtx.lineWidth = 5;
          bCtx.stroke();
        }
      }

      // Q3 (H..S, H..S -> u:0.5..1.0, v:0.0..0.5):
      // Left sub-half (u:0.50..0.75): Renge-sou pink-violet petals oklch(0.64, 0.125, 348)
      // Right sub-half (u:0.75..1.00): Dandelion warm yellow petals oklch(0.72, 0.145, 84)
      {
        const subW = H * 0.5;
        // Left: Renge pink-violet
        const rg = mCtx.createLinearGradient(0, S, 0, H);
        rg.addColorStop(0.0, oklchCss(0.72, 0.045, 88));
        rg.addColorStop(0.35, oklchCss(0.60, 0.130, 346));
        rg.addColorStop(1.0, oklchCss(0.66, 0.122, 350));
        mCtx.fillStyle = rg;
        mCtx.fillRect(H, H, subW, H);

        // Right: Dandelion golden yellow
        const dg = mCtx.createLinearGradient(0, S, 0, H);
        dg.addColorStop(0.0, oklchCss(0.62, 0.145, 76));
        dg.addColorStop(0.45, oklchCss(0.70, 0.148, 83));
        dg.addColorStop(1.0, oklchCss(0.74, 0.140, 86));
        mCtx.fillStyle = dg;
        mCtx.fillRect(H + subW, H, subW, H);

        rCtx.fillStyle = 'rgb(168,168,168)';
        rCtx.fillRect(H, H, H, H);

        for (let x = H + 6; x < S; x += 10) {
          bCtx.fillStyle = 'rgb(198,198,198)';
          bCtx.fillRect(x, H + 4, 4, H - 8);
        }
      }
    }

    overlayNoise(mCtx, S, 0.08, 'overlay');
    overlayNoise(bCtx, S, 0.12, 'overlay');

    return finalizeTextureSet(p, 1, 1, 1.9, variant === 'bambooShoot' || variant === 'grassBlade');
  }

  // -------------------------------------------------------------------------
  // 9. Hammered Metal Texture Generator (512x512)
  // -------------------------------------------------------------------------
  function generateMetalTextureSet(size, variant) {
    const p = makeCanvasPair(size || 512);
    const { mCtx, bCtx, rCtx } = p;
    const S = p.size;
    const rng = makeRng(variant === 'festiveGold' ? 9923 : 4219);
    const isFestive = variant === 'festiveGold';

    const g = mCtx.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, isFestive ? oklchCss(0.75, 0.145, 83) : oklchCss(0.69, 0.120, 80));
    g.addColorStop(0.5, isFestive ? oklchCss(0.68, 0.150, 76) : oklchCss(0.61, 0.110, 74));
    g.addColorStop(1, isFestive ? oklchCss(0.76, 0.138, 86) : oklchCss(0.67, 0.118, 82));
    mCtx.fillStyle = g;
    mCtx.fillRect(0, 0, S, S);

    bCtx.fillStyle = 'rgb(136,136,136)';
    bCtx.fillRect(0, 0, S, S);
    rCtx.fillStyle = 'rgb(54,54,54)';
    rCtx.fillRect(0, 0, S, S);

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
  // 10. Canal Water Ripple Texture Generator (512x512)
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
    rCtx.fillStyle = 'rgb(26,26,26)';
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
  // 11. FBM Cloud Smoke Texture (512x512)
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

    const rampR = new Uint8Array(64);
    const rampG = new Uint8Array(64);
    const rampB = new Uint8Array(64);
    for (let i = 0; i < 64; i++) {
      const t = i / 63;
      const L = 0.62 + t * 0.21;
      const C = 0.022 - t * 0.010;
      const h = 216 * (1 - t) + 84 * t;
      const rgb = oklchToRgb(L, C, h);
      rampR[i] = rgb.r;
      rampG[i] = rgb.g;
      rampB[i] = rgb.b;
    }

    for (let y = 0; y < S; y++) {
      const v = y / S;
      const vBias = (1 - v) * 0.22;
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
    generateHillsideCanopyTextureSet,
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
