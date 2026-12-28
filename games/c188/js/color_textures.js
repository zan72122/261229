/* ============================================================================
 * color_textures.js
 * - OKLCH -> sRGB mathematical color engine (rich midtones & deep shadows)
 * - Fast runtime Canvas 2D procedural texture generators (>=512x512, Ground 1024x1024)
 * - Every material texture set produces { map, bumpMap, roughnessMap } from the same pass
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

  // Exact OKLCH (L in 0..1, C in 0..0.4, h in degrees) to sRGB conversion
  function oklchToRgb(L, C, hDeg) {
    const hRad = (hDeg * Math.PI) / 180;
    const a = C * Math.cos(hRad);
    const b = C * Math.sin(hRad);

    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;

    const rLin = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    const gLin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    const bLin = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

    return {
      r: Math.round(linearToSrgb(rLin) * 255),
      g: Math.round(linearToSrgb(gLin) * 255),
      b: Math.round(linearToSrgb(bLin) * 255)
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
    const c = new THREE.Color(oklchHex(L, C, hDeg));
    return c;
  }

  // Deterministic PRNG for procedural textures
  function makeRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // Precomputed tileable multi-scale noise stamp (128x128) for instant Canvas 2D stamping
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
    const grid16 = new Float32Array(16 * 16);
    for (let i = 0; i < 256; i++) grid16[i] = rng();

    for (let y = 0; y < sz; y++) {
      const gy = (y / sz) * 16;
      const y0 = Math.floor(gy) & 15;
      const y1 = (y0 + 1) & 15;
      const fy = gy - Math.floor(gy);
      for (let x = 0; x < sz; x++) {
        const gx = (x / sz) * 16;
        const x0 = Math.floor(gx) & 15;
        const x1 = (x0 + 1) & 15;
        const fx = gx - Math.floor(gx);
        const a = grid16[y0 * 16 + x0] * (1 - fx) + grid16[y0 * 16 + x1] * fx;
        const b = grid16[y1 * 16 + x0] * (1 - fx) + grid16[y1 * 16 + x1] * fx;
        const smooth = a * (1 - fy) + b * fy;
        const fine = rng();
        const v = Math.round((smooth * 0.68 + fine * 0.32) * 255);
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
    const pat = ctx.createPattern(tile, 'repeat');
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, size, size);
    ctx.restore();
  }

  function finalizeTextureSet(pack, repeatX, repeatY) {
    const rx = repeatX || 1;
    const ry = repeatY || 1;
    const map = new THREE.CanvasTexture(pack.mapCv);
    const bumpMap = new THREE.CanvasTexture(pack.bumpCv);
    const roughnessMap = new THREE.CanvasTexture(pack.roughCv);

    map.encoding = THREE.sRGBEncoding;
    [map, bumpMap, roughnessMap].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      t.needsUpdate = true;
    });
    return { map, bumpMap, roughnessMap };
  }

  // -------------------------------------------------------------------------
  // 1. Ground Texture Generator (1024x1024): Mossy Meadow + Earth + Cobblestone Streets
  // -------------------------------------------------------------------------
  function generateGroundTextureSet(size, stageLayout) {
    const p = makeCanvasPair(size || 1024);
    const { mCtx, bCtx, rCtx } = p;
    const S = p.size;
    const rng = makeRng(104729 + (stageLayout ? stageLayout.id * 97 : 0));

    // Base rich spring meadow soil-grass gradient in OKLCH
    const grad = mCtx.createRadialGradient(S * 0.5, S * 0.48, S * 0.08, S * 0.5, S * 0.5, S * 0.65);
    grad.addColorStop(0, oklchCss(0.64, 0.075, 88));
    grad.addColorStop(0.55, oklchCss(0.55, 0.11, 134));
    grad.addColorStop(1, oklchCss(0.42, 0.115, 140));
    mCtx.fillStyle = grad;
    mCtx.fillRect(0, 0, S, S);

    bCtx.fillStyle = 'rgb(118,118,118)';
    bCtx.fillRect(0, 0, S, S);
    rCtx.fillStyle = 'rgb(225,225,225)';
    rCtx.fillRect(0, 0, S, S);

    // Grass tufts & soil dapples
    for (let i = 0; i < 420; i++) {
      const x = rng() * S;
      const y = rng() * S;
      const rad = 10 + rng() * 28;
      const isMoss = rng() > 0.32;
      mCtx.fillStyle = isMoss
        ? oklchCss(0.47 + rng() * 0.14, 0.11 + rng() * 0.04, 128 + rng() * 20, 0.36)
        : oklchCss(0.52 + rng() * 0.10, 0.07, 74 + rng() * 14, 0.30);
      mCtx.beginPath();
      mCtx.arc(x, y, rad, 0, Math.PI * 2);
      mCtx.fill();

      bCtx.fillStyle = isMoss ? 'rgba(155,155,155,0.28)' : 'rgba(96,96,96,0.24)';
      bCtx.beginPath();
      bCtx.arc(x, y, rad * 0.8, 0, Math.PI * 2);
      bCtx.fill();
    }

    // World [-16..16] x [-14..14] mapped onto UV [0..1]
    function worldToPx(wx, wz) {
      return {
        px: ((wx + 16) / 32) * S,
        py: ((wz + 14) / 28) * S
      };
    }

    // Packed warm earth under cobblestone lanes & town plaza
    const roads = (stageLayout && stageLayout.roads) || [
      { x1: -10, z1: 1.4, x2: 10, z2: 1.4, w: 3.4 },
      { x1: 0, z1: -9, x2: 0, z2: 9, w: 3.4 }
    ];

    roads.forEach((rd) => {
      const a = worldToPx(rd.x1, rd.z1);
      const b = worldToPx(rd.x2, rd.z2);
      const pw = (rd.w / 32) * S;

      // Packed earth roadbed
      mCtx.strokeStyle = oklchCss(0.58, 0.068, 76);
      mCtx.lineWidth = pw * 1.18;
      mCtx.lineCap = 'round';
      mCtx.beginPath();
      mCtx.moveTo(a.px, a.py);
      mCtx.lineTo(b.px, b.py);
      mCtx.stroke();

      // Mortar base
      mCtx.strokeStyle = oklchCss(0.46, 0.045, 72);
      mCtx.lineWidth = pw * 0.94;
      mCtx.beginPath();
      mCtx.moveTo(a.px, a.py);
      mCtx.lineTo(b.px, b.py);
      mCtx.stroke();

      bCtx.strokeStyle = 'rgb(84,84,84)';
      bCtx.lineWidth = pw * 0.96;
      bCtx.lineCap = 'round';
      bCtx.beginPath();
      bCtx.moveTo(a.px, a.py);
      bCtx.lineTo(b.px, b.py);
      bCtx.stroke();

      rCtx.strokeStyle = 'rgb(196,196,196)';
      rCtx.lineWidth = pw;
      rCtx.lineCap = 'round';
      rCtx.beginPath();
      rCtx.moveTo(a.px, a.py);
      rCtx.lineTo(b.px, b.py);
      rCtx.stroke();

      // Stamp individual rounded river cobblestones along the lane
      const dx = b.px - a.px;
      const dy = b.py - a.py;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy;
      const ny = ux;
      const step = 15;
      const cols = Math.max(2, Math.floor((pw * 0.82) / 14));

      for (let t = -pw * 0.3; t <= len + pw * 0.3; t += step) {
        for (let c = 0; c < cols; c++) {
          const off = ((c + 0.5) / cols - 0.5) * pw * 0.82 + (rng() - 0.5) * 4;
          const cx = a.px + ux * (t + (c % 2) * 6) + nx * off;
          const cy = a.py + uy * (t + (c % 2) * 6) + ny * off;
          const rx = 5.2 + rng() * 3.2;
          const ry = 4.4 + rng() * 2.6;
          const rot = rng() * Math.PI;
          const lum = 0.58 + (rng() - 0.5) * 0.14;
          const hue = 65 + rng() * 35;

          mCtx.save();
          mCtx.translate(cx, cy);
          mCtx.rotate(rot);
          mCtx.fillStyle = oklchCss(lum, 0.032 + rng() * 0.025, hue);
          mCtx.beginPath();
          mCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          mCtx.fill();
          mCtx.restore();

          bCtx.save();
          bCtx.translate(cx, cy);
          bCtx.rotate(rot);
          bCtx.fillStyle = `rgb(${182 + Math.round(rng() * 48)},${182 + Math.round(rng() * 48)},${182 + Math.round(rng() * 48)})`;
          bCtx.beginPath();
          bCtx.ellipse(0, 0, rx * 0.9, ry * 0.9, 0, 0, Math.PI * 2);
          bCtx.fill();
          bCtx.restore();

          rCtx.save();
          rCtx.translate(cx, cy);
          rCtx.rotate(rot);
          rCtx.fillStyle = `rgb(${135 + Math.round(rng() * 35)},${135 + Math.round(rng() * 35)},${135 + Math.round(rng() * 35)})`;
          rCtx.beginPath();
          rCtx.ellipse(0, 0, rx * 0.88, ry * 0.88, 0, 0, Math.PI * 2);
          rCtx.fill();
          rCtx.restore();
        }
      }
    });

    overlayNoise(mCtx, S, 0.16, 'overlay');
    overlayNoise(bCtx, S, 0.22, 'overlay');
    overlayNoise(rCtx, S, 0.18, 'overlay');

    return finalizeTextureSet(p, 1, 1);
  }

  // -------------------------------------------------------------------------
  // 2. Wood Texture Generator (512x512): Cedar Timber / Lacquered Statue / Kokeshi
  // -------------------------------------------------------------------------
  function generateWoodTextureSet(size, variant) {
    const p = makeCanvasPair(size || 512);
    const { mCtx, bCtx, rCtx } = p;
    const S = p.size;
    const rng = makeRng(variant === 'lacquerStatue' ? 3319 : variant === 'kokeshi' ? 8821 : 5507);

    if (variant === 'lacquerStatue') {
      // Rich carved vermilion-and-ebony auspicious wood statue with gold motifs
      const g = mCtx.createLinearGradient(0, 0, 0, S);
      g.addColorStop(0, oklchCss(0.54, 0.19, 29));
      g.addColorStop(0.55, oklchCss(0.47, 0.185, 27));
      g.addColorStop(1, oklchCss(0.32, 0.11, 32));
      mCtx.fillStyle = g;
      mCtx.fillRect(0, 0, S, S);

      bCtx.fillStyle = 'rgb(128,128,128)';
      bCtx.fillRect(0, 0, S, S);
      rCtx.fillStyle = 'rgb(92,92,92)';
      rCtx.fillRect(0, 0, S, S);

      // Wood grain rings under lacquer
      for (let i = 0; i < 64; i++) {
        const y = (i / 64) * S;
        mCtx.strokeStyle = oklchCss(0.39 + (i % 3) * 0.04, 0.15, 28, 0.28);
        mCtx.lineWidth = 2 + rng() * 2.5;
        mCtx.beginPath();
        mCtx.moveTo(0, y);
        mCtx.bezierCurveTo(S * 0.33, y + (rng() - 0.5) * 18, S * 0.66, y + (rng() - 0.5) * 18, S, y);
        mCtx.stroke();

        bCtx.strokeStyle = 'rgba(165,165,165,0.25)';
        bCtx.lineWidth = 2;
        bCtx.stroke();
      }

      // Gilded auspicious medallion bands & cheerful painted brow/belly arcs (no text!)
      mCtx.fillStyle = oklchCss(0.86, 0.045, 84);
      mCtx.beginPath();
      mCtx.ellipse(S * 0.5, S * 0.30, S * 0.24, S * 0.14, 0, 0, Math.PI * 2);
      mCtx.fill();

      // Bold happy curved eyes (kokeshi/daruma smile arcs)
      mCtx.strokeStyle = oklchCss(0.24, 0.03, 45);
      mCtx.lineWidth = 9;
      mCtx.lineCap = 'round';
      [-0.1, 0.1].forEach((ox) => {
        mCtx.beginPath();
        mCtx.arc(S * (0.5 + ox), S * 0.30, S * 0.045, Math.PI * 1.15, Math.PI * 1.85);
        mCtx.stroke();
      });

      // Gold gilded belly waves
      mCtx.strokeStyle = oklchCss(0.79, 0.145, 84);
      mCtx.lineWidth = 7;
      for (let r = 0; r < 3; r++) {
        mCtx.beginPath();
        mCtx.arc(S * 0.5, S * (0.62 + r * 0.07), S * (0.18 - r * 0.03), 0.15 * Math.PI, 0.85 * Math.PI);
        mCtx.stroke();

        bCtx.strokeStyle = 'rgb(215,215,215)';
        bCtx.lineWidth = 7;
        bCtx.stroke();

        rCtx.strokeStyle = 'rgb(58,58,58)';
        rCtx.lineWidth = 8;
        rCtx.stroke();
      }
    } else if (variant === 'kokeshi') {
      // Turned pale mizuki wood head + patterned kimono body for villagers
      mCtx.fillStyle = oklchCss(0.84, 0.055, 76);
      mCtx.fillRect(0, 0, S, S * 0.42);
      // Kimono body base (white-warm so per-instance OKLCH color tints kimono vividly)
      mCtx.fillStyle = oklchCss(0.76, 0.04, 78);
      mCtx.fillRect(0, S * 0.42, S, S * 0.58);

      bCtx.fillStyle = 'rgb(132,132,132)';
      bCtx.fillRect(0, 0, S, S);
      rCtx.fillStyle = 'rgb(126,126,126)';
      rCtx.fillRect(0, 0, S, S);

      // Obi sash & collar stripes
      mCtx.fillStyle = oklchCss(0.42, 0.12, 28);
      mCtx.fillRect(0, S * 0.41, S, S * 0.05);
      mCtx.fillStyle = oklchCss(0.78, 0.135, 82);
      mCtx.fillRect(0, S * 0.63, S, S * 0.09);

      bCtx.fillStyle = 'rgb(175,175,175)';
      bCtx.fillRect(0, S * 0.63, S, S * 0.09);

      // Smiling eyes & rosy cheeks on front face (u ~ 0.5)
      mCtx.fillStyle = oklchCss(0.70, 0.15, 22, 0.55);
      mCtx.beginPath();
      mCtx.arc(S * 0.41, S * 0.27, S * 0.032, 0, Math.PI * 2);
      mCtx.arc(S * 0.59, S * 0.27, S * 0.032, 0, Math.PI * 2);
      mCtx.fill();

      mCtx.strokeStyle = oklchCss(0.24, 0.03, 50);
      mCtx.lineWidth = 6;
      mCtx.lineCap = 'round';
      mCtx.beginPath();
      mCtx.arc(S * 0.43, S * 0.23, S * 0.028, Math.PI * 1.1, Math.PI * 1.9);
      mCtx.stroke();
      mCtx.beginPath();
      mCtx.arc(S * 0.57, S * 0.23, S * 0.028, Math.PI * 1.1, Math.PI * 1.9);
      mCtx.stroke();
      // Smile
      mCtx.beginPath();
      mCtx.arc(S * 0.50, S * 0.26, S * 0.026, Math.PI * 0.15, Math.PI * 0.85);
      mCtx.stroke();

      // Fine lathe wood grain rings
      for (let y = 0; y < S; y += 6) {
        mCtx.fillStyle = 'rgba(110,75,45,0.06)';
        mCtx.fillRect(0, y, S, 2);
        bCtx.fillStyle = 'rgba(155,155,155,0.14)';
        bCtx.fillRect(0, y, S, 2);
      }
    } else {
      // Warm hinoki/cedar architectural timber planks
      mCtx.fillStyle = oklchCss(0.56, 0.095, 62);
      mCtx.fillRect(0, 0, S, S);
      bCtx.fillStyle = 'rgb(138,138,138)';
      bCtx.fillRect(0, 0, S, S);
      rCtx.fillStyle = 'rgb(188,188,188)';
      rCtx.fillRect(0, 0, S, S);

      const planks = 6;
      const pw = S / planks;
      for (let i = 0; i < planks; i++) {
        const x0 = i * pw;
        mCtx.fillStyle = oklchCss(0.52 + (rng() - 0.5) * 0.10, 0.092 + rng() * 0.025, 58 + rng() * 10);
        mCtx.fillRect(x0 + 2, 0, pw - 4, S);

        // Plank seam groove
        mCtx.fillStyle = oklchCss(0.30, 0.06, 52);
        mCtx.fillRect(x0, 0, 3, S);
        bCtx.fillStyle = 'rgb(42,42,42)';
        bCtx.fillRect(x0, 0, 4, S);
        rCtx.fillStyle = 'rgb(240,240,240)';
        rCtx.fillRect(x0, 0, 4, S);

        // Flowing wood grain fibers
        for (let g = 0; g < 18; g++) {
          const gx = x0 + 5 + rng() * (pw - 10);
          mCtx.strokeStyle = oklchCss(0.43 + rng() * 0.12, 0.085, 56, 0.35);
          mCtx.lineWidth = 1.2 + rng() * 2.2;
          mCtx.beginPath();
          mCtx.moveTo(gx, 0);
          mCtx.bezierCurveTo(
            gx + (rng() - 0.5) * 14, S * 0.33,
            gx + (rng() - 0.5) * 14, S * 0.66,
            gx, S
          );
          mCtx.stroke();

          bCtx.strokeStyle = 'rgba(105,105,105,0.35)';
          bCtx.lineWidth = 1.5;
          bCtx.stroke();
        }
      }
    }

    overlayNoise(mCtx, S, 0.13, 'overlay');
    overlayNoise(bCtx, S, 0.20, 'overlay');
    overlayNoise(rCtx, S, 0.16, 'overlay');

    return finalizeTextureSet(p, 1, 1);
  }

  // -------------------------------------------------------------------------
  // 3. Plaster & Stone Masonry Texture Generator (512x512)
  // -------------------------------------------------------------------------
  function generatePlasterStoneTextureSet(size, variant) {
    const p = makeCanvasPair(size || 512);
    const { mCtx, bCtx, rCtx } = p;
    const S = p.size;
    const rng = makeRng(variant === 'masonry' ? 9187 : variant === 'heroPlaster' ? 4412 : 6713);

    if (variant === 'masonry') {
      // Ashlar stone blocks & mortar
      mCtx.fillStyle = oklchCss(0.40, 0.025, 75);
      mCtx.fillRect(0, 0, S, S);
      bCtx.fillStyle = 'rgb(48,48,48)';
      bCtx.fillRect(0, 0, S, S);
      rCtx.fillStyle = 'rgb(232,232,232)';
      rCtx.fillRect(0, 0, S, S);

      const rows = 8;
      const rh = S / rows;
      for (let r = 0; r < rows; r++) {
        const cols = 4;
        const cw = S / cols;
        const shift = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const bx = c * cw + shift + 3;
          const by = r * rh + 3;
          const bw = cw - 6;
          const bh = rh - 6;
          const L = 0.54 + (rng() - 0.5) * 0.13;
          mCtx.fillStyle = oklchCss(L, 0.024 + rng() * 0.02, 75 + rng() * 35);
          mCtx.fillRect(bx, by, bw, bh);

          const bv = 165 + Math.round(rng() * 55);
          bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
          bCtx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);

          const rv = 175 + Math.round(rng() * 40);
          rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
          rCtx.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
        }
      }
    } else {
      // Shikkui architectural plaster upper wall + wooden wainscot lower wall + lattice window detail
      const isHero = variant === 'heroPlaster';
      mCtx.fillStyle = isHero ? oklchCss(0.84, 0.042, 84) : oklchCss(0.82, 0.028, 82);
      mCtx.fillRect(0, 0, S, S);
      bCtx.fillStyle = 'rgb(148,148,148)';
      bCtx.fillRect(0, 0, S, S);
      rCtx.fillStyle = 'rgb(205,205,205)';
      rCtx.fillRect(0, 0, S, S);

      // Lower timber wainscot (bottom 38% of wall texture)
      const wy = S * 0.62;
      mCtx.fillStyle = isHero ? oklchCss(0.46, 0.088, 56) : oklchCss(0.54, 0.065, 60);
      mCtx.fillRect(0, wy, S, S - wy);

      for (let x = 0; x < S; x += 24) {
        mCtx.fillStyle = 'rgba(40,24,12,0.28)';
        mCtx.fillRect(x, wy, 2, S - wy);
        bCtx.fillStyle = 'rgb(85,85,85)';
        bCtx.fillRect(x, wy, 3, S - wy);
      }

      // Horizontal timber beam band
      mCtx.fillStyle = oklchCss(0.38, 0.075, 54);
      mCtx.fillRect(0, wy - 10, S, 12);
      bCtx.fillStyle = 'rgb(195,195,195)';
      bCtx.fillRect(0, wy - 10, S, 12);

      // Warm glowing shoji lattice window panels
      const winPositions = [S * 0.22, S * 0.72];
      winPositions.forEach((wx) => {
        const ww = S * 0.18;
        const wh = S * 0.22;
        const wTop = S * 0.26;
        // Frame
        mCtx.fillStyle = oklchCss(0.35, 0.07, 54);
        mCtx.fillRect(wx - ww / 2 - 5, wTop - 5, ww + 10, wh + 10);
        // Warm interior lantern paper glow
        mCtx.fillStyle = oklchCss(0.87, 0.11, 78);
        mCtx.fillRect(wx - ww / 2, wTop, ww, wh);
        // Shoji mullions
        mCtx.strokeStyle = oklchCss(0.38, 0.07, 54);
        mCtx.lineWidth = 3;
        mCtx.beginPath();
        mCtx.moveTo(wx, wTop);
        mCtx.lineTo(wx, wTop + wh);
        mCtx.moveTo(wx - ww / 2, wTop + wh * 0.5);
        mCtx.lineTo(wx + ww / 2, wTop + wh * 0.5);
        mCtx.stroke();

        bCtx.fillStyle = 'rgb(96,96,96)';
        bCtx.fillRect(wx - ww / 2, wTop, ww, wh);
        rCtx.fillStyle = 'rgb(140,140,140)';
        rCtx.fillRect(wx - ww / 2, wTop, ww, wh);
      });
    }

    overlayNoise(mCtx, S, 0.14, 'overlay');
    overlayNoise(bCtx, S, 0.22, 'overlay');
    overlayNoise(rCtx, S, 0.16, 'overlay');

    return finalizeTextureSet(p, 1, 1);
  }

  // -------------------------------------------------------------------------
  // 4. Kawara Clay Roof Tile Texture Generator (512x512)
  // -------------------------------------------------------------------------
  function generateRoofTileTextureSet(size) {
    const p = makeCanvasPair(size || 512);
    const { mCtx, bCtx, rCtx } = p;
    const S = p.size;

    mCtx.fillStyle = oklchCss(0.68, 0.02, 245);
    mCtx.fillRect(0, 0, S, S);
    bCtx.fillStyle = 'rgb(128,128,128)';
    bCtx.fillRect(0, 0, S, S);
    rCtx.fillStyle = 'rgb(140,140,140)';
    rCtx.fillRect(0, 0, S, S);

    const cols = 12;
    const rows = 10;
    const cw = S / cols;
    const rh = S / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw;
        const y = r * rh;
        const g = mCtx.createLinearGradient(x, y, x + cw, y);
        g.addColorStop(0, oklchCss(0.52, 0.02, 245));
        g.addColorStop(0.45, oklchCss(0.76, 0.02, 240));
        g.addColorStop(1, oklchCss(0.44, 0.02, 250));
        mCtx.fillStyle = g;
        mCtx.fillRect(x, y, cw, rh - 2);

        // Tile lip shadow
        mCtx.fillStyle = 'rgba(20,24,30,0.42)';
        mCtx.fillRect(x, y + rh - 4, cw, 4);

        const bg = bCtx.createLinearGradient(x, y, x + cw, y);
        bg.addColorStop(0, 'rgb(75,75,75)');
        bg.addColorStop(0.5, 'rgb(232,232,232)');
        bg.addColorStop(1, 'rgb(65,65,65)');
        bCtx.fillStyle = bg;
        bCtx.fillRect(x, y, cw, rh - 2);
        bCtx.fillStyle = 'rgb(35,35,35)';
        bCtx.fillRect(x, y + rh - 4, cw, 4);

        rCtx.fillStyle = (r + c) % 2 === 0 ? 'rgb(120,120,120)' : 'rgb(142,142,142)';
        rCtx.fillRect(x, y, cw, rh);
      }
    }

    overlayNoise(mCtx, S, 0.10, 'overlay');
    overlayNoise(bCtx, S, 0.14, 'overlay');
    overlayNoise(rCtx, S, 0.16, 'overlay');

    return finalizeTextureSet(p, 2, 2);
  }

  // -------------------------------------------------------------------------
  // 5. Woven Fabric Texture Generator (512x512): Quilted Futon & Mizuhiki Ribbon
  // -------------------------------------------------------------------------
  function generateFabricTextureSet(size, variant) {
    const p = makeCanvasPair(size || 512);
    const { mCtx, bCtx, rCtx } = p;
    const S = p.size;

    if (variant === 'mizuhiki') {
      // Twisted festive crimson & pearl-gold mizuhiki cords
      mCtx.fillStyle = oklchCss(0.55, 0.21, 27);
      mCtx.fillRect(0, 0, S, S);
      bCtx.fillStyle = 'rgb(128,128,128)';
      bCtx.fillRect(0, 0, S, S);
      rCtx.fillStyle = 'rgb(150,150,150)';
      rCtx.fillRect(0, 0, S, S);

      for (let i = -S; i < S * 2; i += 28) {
        mCtx.strokeStyle = oklchCss(0.92, 0.035, 86);
        mCtx.lineWidth = 10;
        mCtx.beginPath();
        mCtx.moveTo(i, 0);
        mCtx.lineTo(i + S * 0.6, S);
        mCtx.stroke();

        mCtx.strokeStyle = oklchCss(0.79, 0.14, 84);
        mCtx.lineWidth = 4;
        mCtx.beginPath();
        mCtx.moveTo(i + 10, 0);
        mCtx.lineTo(i + 10 + S * 0.6, S);
        mCtx.stroke();

        bCtx.strokeStyle = 'rgb(210,210,210)';
        bCtx.lineWidth = 9;
        bCtx.beginPath();
        mCtx.moveTo(i, 0);
        bCtx.moveTo(i, 0);
        bCtx.lineTo(i + S * 0.6, S);
        bCtx.stroke();
      }
    } else {
      // Plush Japanese quilted futon: warm madder-crimson & indigo border + cream cotton center + diamond quilt stitches
      mCtx.fillStyle = oklchCss(0.52, 0.175, 24);
      mCtx.fillRect(0, 0, S, S);

      // Decorative indigo brocade border
      mCtx.fillStyle = oklchCss(0.35, 0.095, 256);
      mCtx.fillRect(0, 0, S, S * 0.14);
      mCtx.fillStyle = oklchCss(0.35, 0.095, 256);
      mCtx.fillRect(0, S * 0.86, S, S * 0.14);

      // Soft ivory-cream shikibuton cotton panel accent
      mCtx.fillStyle = oklchCss(0.90, 0.035, 84);
      mCtx.fillRect(S * 0.16, S * 0.22, S * 0.68, S * 0.56);

      bCtx.fillStyle = 'rgb(168,168,168)';
      bCtx.fillRect(0, 0, S, S);
      rCtx.fillStyle = 'rgb(224,224,224)';
      rCtx.fillRect(0, 0, S, S);

      // Woven thread cross-hatch + geometric floral dots
      const step = 48;
      for (let y = 0; y < S; y += step) {
        for (let x = 0; x < S; x += step) {
          // Diamond quilt stitch lines
          mCtx.strokeStyle = 'rgba(70,35,28,0.22)';
          mCtx.lineWidth = 2;
          mCtx.beginPath();
          mCtx.moveTo(x, y);
          mCtx.lineTo(x + step, y + step);
          mCtx.moveTo(x + step, y);
          mCtx.lineTo(x, y + step);
          mCtx.stroke();

          bCtx.strokeStyle = 'rgb(75,75,75)';
          bCtx.lineWidth = 3;
          bCtx.beginPath();
          bCtx.moveTo(x, y);
          bCtx.lineTo(x + step, y + step);
          bCtx.moveTo(x + step, y);
          bCtx.lineTo(x, y + step);
          bCtx.stroke();

          // Small flower rosette in brocade
          mCtx.fillStyle = oklchCss(0.76, 0.135, 78, 0.65);
          mCtx.beginPath();
          mCtx.arc(x + step * 0.5, y + step * 0.5, 5, 0, Math.PI * 2);
          mCtx.fill();
        }
      }
    }

    overlayNoise(mCtx, S, 0.18, 'overlay');
    overlayNoise(bCtx, S, 0.25, 'overlay');
    overlayNoise(rCtx, S, 0.15, 'overlay');

    return finalizeTextureSet(p, 1, 1);
  }

  // -------------------------------------------------------------------------
  // 6. Botanical / Organic Rind Generator (512x512): Bamboo Shoot, Watermelon, Foliage
  // -------------------------------------------------------------------------
  function generateBotanicalTextureSet(size, variant) {
    const p = makeCanvasPair(size || 512);
    const { mCtx, bCtx, rCtx } = p;
    const S = p.size;
    const rng = makeRng(variant === 'watermelon' ? 7723 : variant === 'bambooShoot' ? 1907 : 6143);

    if (variant === 'watermelon') {
      // Vivid spring watermelon green + dark jagged meridian stripes
      mCtx.fillStyle = oklchCss(0.60, 0.165, 142);
      mCtx.fillRect(0, 0, S, S);
      bCtx.fillStyle = 'rgb(142,142,142)';
      bCtx.fillRect(0, 0, S, S);
      rCtx.fillStyle = 'rgb(78,78,78)';
      rCtx.fillRect(0, 0, S, S);

      const stripes = 10;
      const sw = S / stripes;
      for (let i = 0; i < stripes; i++) {
        const cx = (i + 0.5) * sw;
        mCtx.fillStyle = oklchCss(0.32, 0.095, 146);
        mCtx.beginPath();
        mCtx.moveTo(cx - sw * 0.22, 0);
        for (let y = 0; y <= S; y += 16) {
          const jag = Math.sin(y * 0.18 + i) * 6 + (rng() - 0.5) * 5;
          mCtx.lineTo(cx - sw * 0.20 + jag, y);
        }
        for (let y = S; y >= 0; y -= 16) {
          const jag = Math.cos(y * 0.18 + i) * 6 + (rng() - 0.5) * 5;
          mCtx.lineTo(cx + sw * 0.20 + jag, y);
        }
        mCtx.closePath();
        mCtx.fill();

        bCtx.fillStyle = 'rgb(112,112,112)';
        bCtx.fill();
        rCtx.fillStyle = 'rgb(64,64,64)';
        rCtx.fill();
      }
    } else if (variant === 'bambooShoot') {
      // Fresh dug takenoko: creamy ivory-chartreuse base -> overlapping umber-ochre husk scales -> green-gold tip
      const g = mCtx.createLinearGradient(0, S, 0, 0);
      g.addColorStop(0, oklchCss(0.86, 0.065, 96));
      g.addColorStop(0.24, oklchCss(0.66, 0.115, 76));
      g.addColorStop(0.76, oklchCss(0.45, 0.095, 62));
      g.addColorStop(1, oklchCss(0.54, 0.125, 118));
      mCtx.fillStyle = g;
      mCtx.fillRect(0, 0, S, S);

      bCtx.fillStyle = 'rgb(130,130,130)';
      bCtx.fillRect(0, 0, S, S);
      rCtx.fillStyle = 'rgb(172,172,172)';
      rCtx.fillRect(0, 0, S, S);

      // Overlapping diagonal husk sheath ridges
      for (let r = 0; r < 9; r++) {
        const y = S * (0.14 + r * 0.09);
        mCtx.strokeStyle = oklchCss(0.34, 0.075, 56, 0.55);
        mCtx.lineWidth = 5;
        mCtx.beginPath();
        for (let x = 0; x <= S; x += 32) {
          const wy = y + Math.sin((x / S) * Math.PI * 4 + r) * 14;
          if (x === 0) mCtx.moveTo(x, wy);
          else mCtx.lineTo(x, wy);
        }
        mCtx.stroke();

        bCtx.strokeStyle = 'rgb(205,205,205)';
        bCtx.lineWidth = 6;
        bCtx.stroke();
      }
      // Fine vertical bamboo fibers
      for (let x = 0; x < S; x += 7) {
        mCtx.fillStyle = 'rgba(65,42,20,0.10)';
        mCtx.fillRect(x, 0, 2, S);
        bCtx.fillStyle = 'rgba(165,165,165,0.18)';
        bCtx.fillRect(x, 0, 2, S);
      }
    } else {
      // Lush spring tree foliage clusters
      mCtx.fillStyle = oklchCss(0.50, 0.135, 138);
      mCtx.fillRect(0, 0, S, S);
      bCtx.fillStyle = 'rgb(115,115,115)';
      bCtx.fillRect(0, 0, S, S);
      rCtx.fillStyle = 'rgb(196,196,196)';
      rCtx.fillRect(0, 0, S, S);

      for (let i = 0; i < 340; i++) {
        const x = rng() * S;
        const y = rng() * S;
        const rx = 10 + rng() * 16;
        const ry = 7 + rng() * 11;
        const rot = rng() * Math.PI;
        const L = 0.42 + rng() * 0.24;
        mCtx.save();
        mCtx.translate(x, y);
        mCtx.rotate(rot);
        mCtx.fillStyle = oklchCss(L, 0.13 + rng() * 0.04, 128 + rng() * 22, 0.82);
        mCtx.beginPath();
        mCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        mCtx.fill();
        mCtx.restore();

        const bv = Math.round(90 + (L - 0.42) * 520);
        bCtx.save();
        bCtx.translate(x, y);
        bCtx.rotate(rot);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.beginPath();
        bCtx.ellipse(0, 0, rx * 0.85, ry * 0.85, 0, 0, Math.PI * 2);
        bCtx.fill();
        bCtx.restore();
      }
    }

    overlayNoise(mCtx, S, 0.14, 'overlay');
    overlayNoise(bCtx, S, 0.18, 'overlay');
    overlayNoise(rCtx, S, 0.15, 'overlay');

    return finalizeTextureSet(p, 1, 1);
  }

  // -------------------------------------------------------------------------
  // 7. Hammered Metal Texture Generator (512x512): Brass Railings/Bells & Colossal Gold Ornament
  // -------------------------------------------------------------------------
  function generateMetalTextureSet(size, variant) {
    const p = makeCanvasPair(size || 512);
    const { mCtx, bCtx, rCtx } = p;
    const S = p.size;
    const rng = makeRng(variant === 'festiveGold' ? 9923 : 4219);

    const isFestive = variant === 'festiveGold';
    const g = mCtx.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, isFestive ? oklchCss(0.82, 0.15, 84) : oklchCss(0.75, 0.125, 80));
    g.addColorStop(0.5, isFestive ? oklchCss(0.74, 0.16, 76) : oklchCss(0.64, 0.11, 74));
    g.addColorStop(1, isFestive ? oklchCss(0.85, 0.14, 88) : oklchCss(0.72, 0.12, 82));
    mCtx.fillStyle = g;
    mCtx.fillRect(0, 0, S, S);

    bCtx.fillStyle = 'rgb(136,136,136)';
    bCtx.fillRect(0, 0, S, S);
    rCtx.fillStyle = 'rgb(62,62,62)';
    rCtx.fillRect(0, 0, S, S);

    // Hammered tsuchime dimples
    for (let i = 0; i < 280; i++) {
      const x = rng() * S;
      const y = rng() * S;
      const r = 8 + rng() * 14;
      mCtx.fillStyle = oklchCss(0.78 + (rng() - 0.5) * 0.12, 0.13, 82, 0.30);
      mCtx.beginPath();
      mCtx.arc(x, y, r, 0, Math.PI * 2);
      mCtx.fill();

      const bv = 115 + Math.round(rng() * 85);
      bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.45)`;
      bCtx.beginPath();
      bCtx.arc(x, y, r * 0.9, 0, Math.PI * 2);
      bCtx.fill();

      const rv = 48 + Math.round(rng() * 42);
      rCtx.fillStyle = `rgba(${rv},${rv},${rv},0.5)`;
      rCtx.beginPath();
      rCtx.arc(x, y, r * 0.9, 0, Math.PI * 2);
      rCtx.fill();
    }

    if (isFestive) {
      // Vermilion ceremonial lacquer bands around the colossal golden ornament
      [0.24, 0.52, 0.78].forEach((fy) => {
        mCtx.fillStyle = oklchCss(0.53, 0.20, 27);
        mCtx.fillRect(0, S * fy, S, S * 0.085);
        bCtx.fillStyle = 'rgb(205,205,205)';
        bCtx.fillRect(0, S * fy, S, S * 0.085);
        rCtx.fillStyle = 'rgb(96,96,96)';
        rCtx.fillRect(0, S * fy, S, S * 0.085);
      });
    }

    overlayNoise(mCtx, S, 0.10, 'overlay');
    overlayNoise(bCtx, S, 0.16, 'overlay');
    overlayNoise(rCtx, S, 0.14, 'overlay');

    return finalizeTextureSet(p, 1, 1);
  }

  // -------------------------------------------------------------------------
  // 8. Canal Water Ripple Texture Generator (512x512)
  // -------------------------------------------------------------------------
  function generateWaterTextureSet(size) {
    const p = makeCanvasPair(size || 512);
    const { mCtx, bCtx, rCtx } = p;
    const S = p.size;
    const rng = makeRng(314159);

    const g = mCtx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, oklchCss(0.52, 0.105, 206));
    g.addColorStop(0.5, oklchCss(0.58, 0.115, 198));
    g.addColorStop(1, oklchCss(0.49, 0.10, 210));
    mCtx.fillStyle = g;
    mCtx.fillRect(0, 0, S, S);

    bCtx.fillStyle = 'rgb(128,128,128)';
    bCtx.fillRect(0, 0, S, S);
    rCtx.fillStyle = 'rgb(32,32,32)';
    rCtx.fillRect(0, 0, S, S);

    // Tileable sine wavelet caustics
    for (let row = 0; row < 28; row++) {
      const yBase = (row / 28) * S;
      mCtx.strokeStyle = oklchCss(0.76, 0.075, 196, 0.24);
      mCtx.lineWidth = 3 + (row % 3) * 1.5;
      mCtx.beginPath();
      for (let x = 0; x <= S; x += 16) {
        const wy = yBase + Math.sin((x / S) * Math.PI * 4 + row * 0.9) * 8;
        if (x === 0) mCtx.moveTo(x, wy);
        else mCtx.lineTo(x, wy);
      }
      mCtx.stroke();

      bCtx.strokeStyle = 'rgba(210,210,210,0.38)';
      bCtx.lineWidth = 6;
      bCtx.stroke();
    }

    for (let i = 0; i < 90; i++) {
      const x = rng() * S;
      const y = rng() * S;
      const rx = 14 + rng() * 24;
      bCtx.strokeStyle = 'rgba(185,185,185,0.25)';
      bCtx.lineWidth = 2.5;
      bCtx.beginPath();
      bCtx.ellipse(x, y, rx, rx * 0.42, 0, 0, Math.PI * 2);
      bCtx.stroke();
    }

    overlayNoise(bCtx, S, 0.14, 'overlay');
    return finalizeTextureSet(p, 3, 1);
  }

  // -------------------------------------------------------------------------
  // 9. Soft Cloud/Pinwheel & Radial AO Contact Shadow / Ring Textures (512x512)
  // -------------------------------------------------------------------------
  function generateCloudPinwheelTextureSet(size) {
    const p = makeCanvasPair(size || 512);
    const { mCtx, bCtx, rCtx } = p;
    const S = p.size;

    mCtx.fillStyle = oklchCss(0.93, 0.02, 90);
    mCtx.fillRect(0, 0, S, S);
    bCtx.fillStyle = 'rgb(140,140,140)';
    bCtx.fillRect(0, 0, S, S);
    rCtx.fillStyle = 'rgb(195,195,195)';
    rCtx.fillRect(0, 0, S, S);

    for (let i = 0; i < 16; i++) {
      const y = (i / 16) * S;
      mCtx.fillStyle = i % 2 === 0 ? oklchCss(0.95, 0.02, 86) : oklchCss(0.86, 0.035, 82);
      mCtx.fillRect(0, y, S, S / 16);
      bCtx.fillStyle = i % 2 === 0 ? 'rgb(162,162,162)' : 'rgb(120,120,120)';
      bCtx.fillRect(0, y, S, S / 16);
    }
    overlayNoise(mCtx, S, 0.14, 'overlay');
    overlayNoise(bCtx, S, 0.18, 'overlay');
    return finalizeTextureSet(p, 1, 1);
  }

  function generateRadialAOTexture(size) {
    const S = size || 512;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const ctx = cv.getContext('2d');
    const g = ctx.createRadialGradient(S * 0.5, S * 0.5, S * 0.04, S * 0.5, S * 0.5, S * 0.49);
    g.addColorStop(0, 'rgba(18, 22, 18, 0.62)');
    g.addColorStop(0.48, 'rgba(20, 24, 20, 0.34)');
    g.addColorStop(0.82, 'rgba(22, 26, 22, 0.10)');
    g.addColorStop(1, 'rgba(22, 26, 22, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  function generateIndicatorRingTexture(size) {
    const S = size || 512;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const ctx = cv.getContext('2d');
    const g = ctx.createRadialGradient(S * 0.5, S * 0.5, S * 0.26, S * 0.5, S * 0.5, S * 0.50);
    g.addColorStop(0, 'rgba(255, 238, 190, 0.0)');
    g.addColorStop(0.55, 'rgba(255, 236, 178, 0.25)');
    g.addColorStop(0.82, 'rgba(255, 244, 205, 0.92)');
    g.addColorStop(0.95, 'rgba(255, 195, 120, 0.45)');
    g.addColorStop(1, 'rgba(255, 195, 120, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  global.ColorTextures = {
    oklchToRgb,
    oklchCss,
    oklchHex,
    oklchThreeColor,
    generateGroundTextureSet,
    generateWoodTextureSet,
    generatePlasterStoneTextureSet,
    generateRoofTileTextureSet,
    generateFabricTextureSet,
    generateBotanicalTextureSet,
    generateMetalTextureSet,
    generateWaterTextureSet,
    generateCloudPinwheelTextureSet,
    generateRadialAOTexture,
    generateIndicatorRingTexture
  };
})(window);
