/* Fast Pattern-Stamped Canvas 2D Procedural PBR Textures (512x512 & 1024x1024, map + bumpMap + roughnessMap) */
(function () {
  'use strict';

  const NS = (window.YuokeApp = window.YuokeApp || {});
  const oklchCss = NS.oklchCss;
  const oklchToSrgb = NS.oklchToSrgb;

  function makeRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function createCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  // Reusable 128x128 seamless noise stamp tile for ultra-fast GPU/CPU Canvas2D pattern stamping (< 3ms)
  let cachedNoiseTile = null;
  function getNoiseTile() {
    if (cachedNoiseTile) return cachedNoiseTile;
    const sz = 128;
    const c = createCanvas(sz, sz);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(sz, sz);
    const d = img.data;
    const rng = makeRng(98765);
    const grid = new Float32Array(sz * sz);
    for (let i = 0; i < grid.length; i++) grid[i] = rng();

    for (let y = 0; y < sz; y++) {
      const y1 = (y + 1) & (sz - 1);
      const y4 = (y + 4) & (sz - 1);
      for (let x = 0; x < sz; x++) {
        const x1 = (x + 1) & (sz - 1);
        const x4 = (x + 4) & (sz - 1);
        const fine = (grid[y * sz + x] + grid[y * sz + x1] + grid[y1 * sz + x]) / 3;
        const med = (grid[(y & ~3) * sz + (x & ~3)] + grid[y4 * sz + x4]) * 0.5;
        const v = Math.max(0, Math.min(255, Math.round((fine * 0.55 + med * 0.45) * 255)));
        const idx = (y * sz + x) * 4;
        d[idx] = d[idx + 1] = d[idx + 2] = v;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    cachedNoiseTile = c;
    return c;
  }

  function stampGrainOverlay(ctx, w, h, alpha, scaleX, scaleY) {
    const tile = getNoiseTile();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = 'overlay';
    ctx.scale(scaleX || 1, scaleY || 1);
    const pat = ctx.createPattern(tile, 'repeat');
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, w / (scaleX || 1), h / (scaleY || 1));
    }
    ctx.restore();
  }

  function makeThreeTex(canvas, repeatX, repeatY, isColor) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX || 1, repeatY || 1);
    tex.anisotropy = 4;
    if (isColor && THREE.sRGBEncoding) {
      tex.encoding = THREE.sRGBEncoding;
    }
    tex.needsUpdate = true;
    return tex;
  }

  // Derive bumpMap & roughnessMap at 512x512 (or native size) in a single fast typed-array pass
  function buildPbrTriplet(colorCanvas, opts) {
    const srcW = colorCanvas.width;
    const srcH = colorCanvas.height;
    // Sample at 512x512 for crisp bump/roughness maps with minimal memory & CPU footprint
    const mapSize = Math.max(512, Math.min(srcW, 512));
    const workC = srcW === mapSize ? colorCanvas : createCanvas(mapSize, mapSize);
    if (workC !== colorCanvas) {
      workC.getContext('2d').drawImage(colorCanvas, 0, 0, mapSize, mapSize);
    }

    const src = workC.getContext('2d').getImageData(0, 0, mapSize, mapSize).data;
    const bumpCanvas = createCanvas(mapSize, mapSize);
    const roughCanvas = createCanvas(mapSize, mapSize);
    const bCtx = bumpCanvas.getContext('2d');
    const rCtx = roughCanvas.getContext('2d');
    const bImg = bCtx.createImageData(mapSize, mapSize);
    const rImg = rCtx.createImageData(mapSize, mapSize);
    const bData = bImg.data;
    const rData = rImg.data;

    const bumpContrast = opts.bumpContrast !== undefined ? opts.bumpContrast : 1.3;
    const bumpBias = opts.bumpBias !== undefined ? opts.bumpBias : 128;
    const roughBase = opts.roughBase !== undefined ? opts.roughBase : 140;
    const roughSpan = opts.roughSpan !== undefined ? opts.roughSpan : 95;
    const invertRough = !!opts.invertRough;

    for (let i = 0, n = mapSize * mapSize * 4; i < n; i += 4) {
      const lum = (src[i] * 77 + src[i + 1] * 150 + src[i + 2] * 29) >> 8;
      let bv = ((lum - 128) * bumpContrast + bumpBias) | 0;
      if (bv < 0) bv = 0; else if (bv > 255) bv = 255;

      const norm = invertRough ? lum * 0.0039215686 : 1.0 - lum * 0.0039215686;
      let rv = (roughBase + (norm - 0.5) * roughSpan) | 0;
      if (rv < 12) rv = 12; else if (rv > 250) rv = 250;

      bData[i] = bData[i + 1] = bData[i + 2] = bv;
      bData[i + 3] = 255;

      rData[i] = rData[i + 1] = rData[i + 2] = rv;
      rData[i + 3] = 255;
    }

    bCtx.putImageData(bImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    const rx = opts.repeatX || 1;
    const ry = opts.repeatY || 1;
    return {
      map: makeThreeTex(colorCanvas, rx, ry, true),
      bumpMap: makeThreeTex(bumpCanvas, rx, ry, false),
      roughnessMap: makeThreeTex(roughCanvas, rx, ry, false)
    };
  }

  // 1. Ground Wet Onsen Slate Stone Tile (1024x1024)
  function generateGroundStoneTexture() {
    const size = 1024;
    const c = createCanvas(size, size);
    const ctx = c.getContext('2d');
    const rng = makeRng(101);

    ctx.fillStyle = oklchCss(0.22, 0.02, 235);
    ctx.fillRect(0, 0, size, size);

    const cols = 4;
    const rows = 4;
    const pad = 8;
    const cw = size / cols;
    const ch = size / rows;

    for (let ry = 0; ry < rows; ry++) {
      const stagger = (ry % 2) * (cw * 0.5);
      for (let rx = -1; rx <= cols; rx++) {
        const x0 = rx * cw + stagger + pad * 0.5;
        const y0 = ry * ch + pad * 0.5;
        const tw = cw - pad;
        const th = ch - pad;

        const baseL = 0.31 + (rng() - 0.5) * 0.06;
        const baseH = 228 + (rng() - 0.5) * 26;
        const grad = ctx.createLinearGradient(x0, y0, x0 + tw, y0 + th);
        grad.addColorStop(0, oklchCss(baseL + 0.04, 0.032, baseH));
        grad.addColorStop(0.5, oklchCss(baseL, 0.028, baseH + 5));
        grad.addColorStop(1, oklchCss(baseL - 0.04, 0.035, baseH - 6));

        ctx.fillStyle = grad;
        ctx.fillRect(x0, y0, tw, th);

        for (let v = 0; v < 5; v++) {
          ctx.strokeStyle = oklchCss(baseL + (rng() > 0.5 ? 0.07 : -0.06), 0.03, baseH, 0.30);
          ctx.lineWidth = 2 + rng() * 4;
          ctx.beginPath();
          const sy = y0 + rng() * th;
          ctx.moveTo(x0, sy);
          ctx.bezierCurveTo(
            x0 + tw * 0.35, sy + (rng() - 0.5) * 28,
            x0 + tw * 0.68, sy + (rng() - 0.5) * 28,
            x0 + tw, sy + (rng() - 0.5) * 16
          );
          ctx.stroke();
        }

        ctx.strokeStyle = oklchCss(baseL + 0.10, 0.03, baseH, 0.42);
        ctx.lineWidth = 3;
        ctx.strokeRect(x0 + 1.5, y0 + 1.5, tw - 3, th - 3);
      }
    }
    stampGrainOverlay(ctx, size, size, 0.22, 2.0, 2.0);

    return buildPbrTriplet(c, {
      repeatX: 4,
      repeatY: 4,
      bumpContrast: 1.55,
      roughBase: 135,
      roughSpan: 110
    });
  }

  // 2. Interior Bathtub Celadon Ceramic Mosaic Tile (1024x1024)
  function generateBathMosaicTexture() {
    const size = 1024;
    const c = createCanvas(size, size);
    const ctx = c.getContext('2d');
    const rng = makeRng(202);

    ctx.fillStyle = oklchCss(0.74, 0.035, 82);
    ctx.fillRect(0, 0, size, size);

    const grid = 8;
    const cell = size / grid;
    const gap = 7;

    for (let gy = 0; gy < grid; gy++) {
      for (let gx = 0; gx < grid; gx++) {
        const x = gx * cell + gap * 0.5;
        const y = gy * cell + gap * 0.5;
        const w = cell - gap;
        const h = cell - gap;

        const L = 0.53 + (rng() - 0.5) * 0.08;
        const C = 0.088 + (rng() - 0.5) * 0.025;
        const hue = 194 + (rng() - 0.5) * 16;

        const g = ctx.createRadialGradient(
          x + w * 0.38, y + h * 0.36, w * 0.06,
          x + w * 0.5, y + h * 0.5, w * 0.72
        );
        g.addColorStop(0, oklchCss(L + 0.11, C * 0.9, hue));
        g.addColorStop(0.65, oklchCss(L, C, hue));
        g.addColorStop(1, oklchCss(L - 0.09, C * 1.15, hue + 6));

        ctx.fillStyle = g;
        ctx.fillRect(x, y, w, h);

        ctx.strokeStyle = oklchCss(L + 0.16, C * 0.65, hue - 4, 0.55);
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
      }
    }
    stampGrainOverlay(ctx, size, size, 0.12, 1.5, 1.5);

    return buildPbrTriplet(c, {
      repeatX: 3,
      repeatY: 2,
      bumpContrast: 1.4,
      roughBase: 58,
      roughSpan: 115
    });
  }

  // 3. Japanese Hinoki Cypress Wood Grain (512x512)
  function generateHinokiWoodTexture() {
    const size = 512;
    const c = createCanvas(size, size);
    const ctx = c.getContext('2d');
    const rng = makeRng(303);

    const baseG = ctx.createLinearGradient(0, 0, size, 0);
    baseG.addColorStop(0.0, oklchCss(0.68, 0.118, 72));
    baseG.addColorStop(0.5, oklchCss(0.64, 0.124, 69));
    baseG.addColorStop(1.0, oklchCss(0.68, 0.118, 72));
    ctx.fillStyle = baseG;
    ctx.fillRect(0, 0, size, size);

    // Annual cypress wood grain curves & stave joints
    for (let i = 0; i < 86; i++) {
      const x = (i / 86) * size;
      const dark = i % 2 === 0;
      ctx.strokeStyle = oklchCss(dark ? 0.56 : 0.74, 0.12, dark ? 66 : 75, 0.36);
      ctx.lineWidth = 1.5 + rng() * 3.2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(
        x + (rng() - 0.5) * 18, size * 0.33,
        x + (rng() - 0.5) * 18, size * 0.66,
        x, size
      );
      ctx.stroke();
    }

    // Stave plank seams
    ctx.fillStyle = oklchCss(0.46, 0.10, 62, 0.55);
    for (let s = 0; s < 4; s++) {
      ctx.fillRect(s * 128, 0, 2.5, size);
    }

    stampGrainOverlay(ctx, size, size, 0.18, 0.4, 3.2);

    return buildPbrTriplet(c, {
      repeatX: 2,
      repeatY: 1,
      bumpContrast: 1.45,
      roughBase: 118,
      roughSpan: 75
    });
  }

  // 4. Brushed Copper & Brass Metal Hoop Texture (512x512)
  function generateCopperMetalTexture(L0, C0, h0, seed) {
    const size = 512;
    const c = createCanvas(size, size);
    const ctx = c.getContext('2d');
    const rng = makeRng(seed || 404);

    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0.0, oklchCss(L0 - 0.05, C0, h0 - 4));
    g.addColorStop(0.5, oklchCss(L0 + 0.06, C0 * 1.05, h0 + 3));
    g.addColorStop(1.0, oklchCss(L0 - 0.05, C0, h0 - 4));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 110; i++) {
      const y = rng() * size;
      ctx.strokeStyle = oklchCss(L0 + (rng() - 0.5) * 0.16, C0, h0, 0.26);
      ctx.lineWidth = 1 + rng() * 2.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y + (rng() - 0.5) * 4);
      ctx.stroke();
    }
    stampGrainOverlay(ctx, size, size, 0.18, 3.0, 0.5);

    return buildPbrTriplet(c, {
      repeatX: 2,
      repeatY: 1,
      bumpContrast: 1.2,
      roughBase: 58,
      roughSpan: 68
    });
  }

  // 5. Natural Green-Gold Bamboo Spout Texture (512x512)
  function generateBambooTexture() {
    const size = 512;
    const c = createCanvas(size, size);
    const ctx = c.getContext('2d');
    const rng = makeRng(505);

    ctx.fillStyle = oklchCss(0.58, 0.125, 134);
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 95; i++) {
      const x = (i / 95) * size;
      ctx.strokeStyle = oklchCss(0.52 + rng() * 0.14, 0.13, 128 + rng() * 14, 0.35);
      ctx.lineWidth = 1.5 + rng() * 2.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + (rng() - 0.5) * 6, size);
      ctx.stroke();
    }

    // Bamboo nodes
    for (let ny of [128, 384]) {
      const ng = ctx.createLinearGradient(0, ny - 14, 0, ny + 14);
      ng.addColorStop(0.0, 'rgba(40,55,25,0)');
      ng.addColorStop(0.45, oklchCss(0.38, 0.09, 125, 0.72));
      ng.addColorStop(0.65, oklchCss(0.70, 0.11, 118, 0.55));
      ng.addColorStop(1.0, 'rgba(40,55,25,0)');
      ctx.fillStyle = ng;
      ctx.fillRect(0, ny - 14, size, 28);
    }

    stampGrainOverlay(ctx, size, size, 0.16, 0.5, 2.5);

    return buildPbrTriplet(c, {
      repeatX: 1,
      repeatY: 1,
      bumpContrast: 1.35,
      roughBase: 92,
      roughSpan: 75
    });
  }

  // 6. Woven Japanese Bath Towel Cloth Texture (512x512)
  function generateWovenClothTexture() {
    const size = 512;
    const c = createCanvas(size, size);
    const ctx = c.getContext('2d');

    ctx.fillStyle = oklchCss(0.80, 0.055, 82);
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = oklchCss(0.46, 0.125, 244);
    ctx.fillRect(0, 44, size, 18);
    ctx.fillRect(0, 70, size, 8);
    ctx.fillRect(0, size - 62, size, 18);
    ctx.fillRect(0, size - 78, size, 8);

    // Fast 16x16 terry-cloth weave pattern stamp
    const patC = createCanvas(16, 16);
    const pCtx = patC.getContext('2d');
    for (let y = 0; y < 16; y += 4) {
      for (let x = 0; x < 16; x += 4) {
        const chk = (((x >> 2) + (y >> 2)) & 1) === 0;
        pCtx.fillStyle = chk ? 'rgba(255,250,240,0.20)' : 'rgba(65,52,38,0.16)';
        pCtx.fillRect(x, y, 3, 3);
      }
    }
    ctx.fillStyle = ctx.createPattern(patC, 'repeat');
    ctx.fillRect(0, 0, size, size);
    stampGrainOverlay(ctx, size, size, 0.16, 1.5, 1.5);

    return buildPbrTriplet(c, {
      repeatX: 2,
      repeatY: 2,
      bumpContrast: 1.75,
      roughBase: 210,
      roughSpan: 55
    });
  }

  // 7. Bathhouse Plaster & Cut Granite Wall Texture (512x512)
  function generateWallPlasterStoneTexture() {
    const size = 512;
    const c = createCanvas(size, size);
    const ctx = c.getContext('2d');
    const rng = makeRng(707);

    ctx.fillStyle = oklchCss(0.64, 0.048, 76);
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 45; i++) {
      const cx = rng() * size;
      const cy = rng() * size;
      const r = 30 + rng() * 85;
      const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      rg.addColorStop(0, oklchCss(0.64 + (rng() - 0.5) * 0.11, 0.05, 76, 0.32));
      rg.addColorStop(1, 'rgba(160,150,135,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    stampGrainOverlay(ctx, size, size, 0.25, 2.0, 2.0);

    return buildPbrTriplet(c, {
      repeatX: 3,
      repeatY: 1,
      bumpContrast: 1.35,
      roughBase: 175,
      roughSpan: 65
    });
  }

  // 8. Rubber Duck Soft Vinyl Texture (512x512)
  function generateVinylTexture(L0, C0, h0, seed) {
    const size = 512;
    const c = createCanvas(size, size);
    const ctx = c.getContext('2d');
    const rng = makeRng(seed || 808);

    const g = ctx.createRadialGradient(size * 0.4, size * 0.35, 24, size * 0.5, size * 0.5, size * 0.7);
    g.addColorStop(0, oklchCss(Math.min(0.92, L0 + 0.05), C0, h0));
    g.addColorStop(1, oklchCss(Math.max(0.12, L0 - 0.04), C0 * 1.04, h0 + 2));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = oklchCss(L0 + (rng() - 0.5) * 0.06, C0, h0, 0.18);
      ctx.beginPath();
      ctx.arc(rng() * size, rng() * size, 16 + rng() * 42, 0, Math.PI * 2);
      ctx.fill();
    }
    stampGrainOverlay(ctx, size, size, 0.14, 2.0, 2.0);

    return buildPbrTriplet(c, {
      repeatX: 1,
      repeatY: 1,
      bumpContrast: 1.1,
      roughBase: 90,
      roughSpan: 46
    });
  }

  // 9. Marbled Glass Bath Bead Texture (512x512)
  function generateGlassBeadTexture() {
    const size = 512;
    const c = createCanvas(size, size);
    const ctx = c.getContext('2d');
    const rng = makeRng(909);

    ctx.fillStyle = 'rgb(214, 218, 224)';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 28; i++) {
      const y = (i / 28) * size;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.42)' : 'rgba(150,158,168,0.34)';
      ctx.lineWidth = 6 + rng() * 14;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(
        size * 0.33, y + (rng() - 0.5) * 90,
        size * 0.66, y + (rng() - 0.5) * 90,
        size, y
      );
      ctx.stroke();
    }
    stampGrainOverlay(ctx, size, size, 0.10, 1.0, 1.0);

    return buildPbrTriplet(c, {
      repeatX: 1,
      repeatY: 1,
      bumpContrast: 0.85,
      roughBase: 24,
      roughSpan: 32
    });
  }

  // 10. Water Surface Ripple & Caustic Texture (512x512)
  function generateWaterRippleTexture() {
    const size = 512;
    const c = createCanvas(size, size);
    const ctx = c.getContext('2d');
    const rng = makeRng(1010);

    ctx.fillStyle = oklchCss(0.68, 0.065, 204);
    ctx.fillRect(0, 0, size, size);

    // Tileable caustic ripple rings (wrapped across 3x3 periodic offsets)
    ctx.strokeStyle = oklchCss(0.88, 0.045, 198, 0.34);
    for (let i = 0; i < 38; i++) {
      const cx = rng() * size;
      const cy = rng() * size;
      const r = 22 + rng() * 58;
      ctx.lineWidth = 2.5 + rng() * 4.0;
      for (let ox = -size; ox <= size; ox += size) {
        for (let oy = -size; oy <= size; oy += size) {
          ctx.beginPath();
          ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }
    stampGrainOverlay(ctx, size, size, 0.14, 1.5, 1.5);

    return buildPbrTriplet(c, {
      repeatX: 2,
      repeatY: 2,
      bumpContrast: 1.5,
      roughBase: 26,
      roughSpan: 40
    });
  }

  // 11. River Pebble Stone Texture (512x512)
  function generateRiverPebbleTexture() {
    const size = 512;
    const c = createCanvas(size, size);
    const ctx = c.getContext('2d');
    const rng = makeRng(1111);

    ctx.fillStyle = oklchCss(0.42, 0.032, 222);
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = oklchCss(0.32 + rng() * 0.22, 0.03, 215 + rng() * 25, 0.32);
      ctx.beginPath();
      ctx.arc(rng() * size, rng() * size, 4 + rng() * 22, 0, Math.PI * 2);
      ctx.fill();
    }
    stampGrainOverlay(ctx, size, size, 0.26, 2.0, 2.0);

    return buildPbrTriplet(c, {
      repeatX: 1,
      repeatY: 1,
      bumpContrast: 1.25,
      roughBase: 86,
      roughSpan: 64
    });
  }

  function generateContactShadowTexture() {
    const size = 512;
    const c = createCanvas(size, size);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(
      size * 0.5, size * 0.5, size * 0.05,
      size * 0.5, size * 0.5, size * 0.48
    );
    g.addColorStop(0.0, 'rgba(14, 10, 8, 0.68)');
    g.addColorStop(0.45, 'rgba(18, 13, 10, 0.36)');
    g.addColorStop(0.78, 'rgba(20, 15, 12, 0.10)');
    g.addColorStop(1.0, 'rgba(20, 15, 12, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function generateSkyGradientTexture() {
    const size = 512;
    const c = createCanvas(size, size);
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0.0, oklchCss(0.26, 0.065, 248));
    g.addColorStop(0.36, oklchCss(0.42, 0.082, 232));
    g.addColorStop(0.64, oklchCss(0.58, 0.095, 48));
    g.addColorStop(0.82, oklchCss(0.68, 0.115, 62));
    g.addColorStop(1.0, oklchCss(0.48, 0.055, 58));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  NS.createProceduralTextureSuite = function () {
    return {
      groundStone: generateGroundStoneTexture(),
      bathMosaic: generateBathMosaicTexture(),
      hinokiWood: generateHinokiWoodTexture(),
      copperMetal: generateCopperMetalTexture(0.60, 0.135, 56, 404),
      brassCrownMetal: generateCopperMetalTexture(0.77, 0.155, 84, 415),
      bamboo: generateBambooTexture(),
      wovenCloth: generateWovenClothTexture(),
      wallPlaster: generateWallPlasterStoneTexture(),
      duckYellowVinyl: generateVinylTexture(0.78, 0.165, 86, 808),
      duckOrangeVinyl: generateVinylTexture(0.63, 0.195, 44, 818),
      duckEyeGloss: generateVinylTexture(0.20, 0.02, 240, 828),
      glassBead: generateGlassBeadTexture(),
      waterRipple: generateWaterRippleTexture(),
      riverPebble: generateRiverPebbleTexture(),
      contactShadowTex: generateContactShadowTexture(),
      skyGradientTex: generateSkyGradientTexture()
    };
  };
})();
