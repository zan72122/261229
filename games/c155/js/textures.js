(function (global) {
  'use strict';

  const KC = global.KonnyakuColor;

  function makeRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // Pre-bake a seamless 256x256 smooth multi-octave tileable noise LUT once (< 4 ms)
  function buildSeamlessFbmLUT(seed) {
    const G = 32;
    const rng = makeRng(seed);
    const base = new Float32Array(G * G);
    for (let i = 0; i < G * G; i++) base[i] = rng();

    function sampleGrid(u, v, freq) {
      const s = freq;
      const x = u * s;
      const y = v * s;
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const fx = x - xi;
      const fy = y - yi;
      const sx = fx * fx * (3 - 2 * fx);
      const sy = fy * fy * (3 - 2 * fy);
      const x0 = ((xi % s) + s) % s;
      const y0 = ((yi % s) + s) % s;
      const x1 = (x0 + 1) % s;
      const y1 = (y0 + 1) % s;
      const c00 = base[(y0 % G) * G + (x0 % G)];
      const c10 = base[(y0 % G) * G + (x1 % G)];
      const c01 = base[(y1 % G) * G + (x0 % G)];
      const c11 = base[(y1 % G) * G + (x1 % G)];
      const a = c00 + (c10 - c00) * sx;
      const b = c01 + (c11 - c01) * sx;
      return a + (b - a) * sy;
    }

    const N = 256;
    const lut = new Float32Array(N * N);
    const fine = new Float32Array(N * N);
    for (let y = 0; y < N; y++) {
      const v = y / N;
      for (let x = 0; x < N; x++) {
        const u = x / N;
        const idx = (y << 8) | x;
        lut[idx] = 0.56 * sampleGrid(u, v, 4) +
                   0.30 * sampleGrid(u, v, 8) +
                   0.14 * sampleGrid(u, v, 16);
        fine[idx] = sampleGrid(u, v, 32);
      }
    }
    return { fbm: lut, fine: fine };
  }

  const LUT_A = buildSeamlessFbmLUT(13579);
  const LUT_B = buildSeamlessFbmLUT(24681);

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function createTripletBuffers(size) {
    const mCan = makeCanvas(size, size);
    const bCan = makeCanvas(size, size);
    const rCan = makeCanvas(size, size);
    const mCtx = mCan.getContext('2d');
    const bCtx = bCan.getContext('2d');
    const rCtx = rCan.getContext('2d');
    const mImg = mCtx.createImageData(size, size);
    const bImg = bCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);
    return {
      size: size,
      mCan: mCan, bCan: bCan, rCan: rCan,
      mCtx: mCtx, bCtx: bCtx, rCtx: rCtx,
      mImg: mImg, bImg: bImg, rImg: rImg,
      m32: new Uint32Array(mImg.data.buffer),
      b32: new Uint32Array(bImg.data.buffer),
      r32: new Uint32Array(rImg.data.buffer)
    };
  }

  function packRGBA(r, g, b) {
    const cr = r < 0 ? 0 : r > 255 ? 255 : (r | 0);
    const cg = g < 0 ? 0 : g > 255 ? 255 : (g | 0);
    const cb = b < 0 ? 0 : b > 255 ? 255 : (b | 0);
    return (255 << 24) | (cb << 16) | (cg << 8) | cr;
  }

  function packGray(val01) {
    const g = val01 <= 0 ? 0 : val01 >= 1 ? 255 : ((val01 * 255) | 0);
    return (255 << 24) | (g << 16) | (g << 8) | g;
  }

  function commitTriplet(tb, repeatX, repeatY) {
    tb.mCtx.putImageData(tb.mImg, 0, 0);
    tb.bCtx.putImageData(tb.bImg, 0, 0);
    tb.rCtx.putImageData(tb.rImg, 0, 0);

    const map = new THREE.CanvasTexture(tb.mCan);
    const bumpMap = new THREE.CanvasTexture(tb.bCan);
    const roughnessMap = new THREE.CanvasTexture(tb.rCan);

    map.encoding = THREE.sRGBEncoding;
    [map, bumpMap, roughnessMap].forEach(function (t) {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeatX || 1, repeatY || 1);
      t.anisotropy = 4;
      t.needsUpdate = true;
    });
    return { map: map, bumpMap: bumpMap, roughnessMap: roughnessMap };
  }

  // 1. Aged Zelkova Kitchen Countertop / Ground Wood (1024x1024)
  function createTableWoodTextures() {
    const size = 1024;
    const tb = createTripletBuffers(size);
    const m32 = tb.m32, b32 = tb.b32, r32 = tb.r32;
    const fbm = LUT_A.fbm, fine = LUT_A.fine;

    const cDark = KC.oklchToRgb01(0.24, 0.048, 45);
    const cMid = KC.oklchToRgb01(0.35, 0.066, 52);
    const cLight = KC.oklchToRgb01(0.45, 0.072, 58);

    const plankCount = 5;
    for (let y = 0; y < size; y++) {
      const v = y / size;
      const plankIdx = (v * plankCount) | 0;
      const plankLocalV = (v * plankCount) - plankIdx;
      const seamDist = plankLocalV < 1 - plankLocalV ? plankLocalV : 1 - plankLocalV;
      const seamFactor = seamDist < 0.014 ? seamDist / 0.014 : 1.0;
      const shiftX = plankIdx * 67;
      const ny1 = (y >> 1) & 255;
      const ny2 = (y >> 2) & 255;
      const rowOff = y * size;

      for (let x = 0; x < size; x++) {
        const n = fbm[(ny1 << 8) | (((x >> 2) + shiftX) & 255)];
        const f = fine[(ny2 << 8) | (((x * 3) + shiftX) & 255)];
        const ringWave = 0.5 + 0.5 * Math.sin((v * 26.0 + plankIdx * 2.1 + n * 5.2) * 3.14159265);
        const t = ringWave * 0.68 + f * 0.32;

        let r, g, b;
        if (t < 0.5) {
          const k = t * 2;
          r = cDark[0] + (cMid[0] - cDark[0]) * k;
          g = cDark[1] + (cMid[1] - cDark[1]) * k;
          b = cDark[2] + (cMid[2] - cDark[2]) * k;
        } else {
          const k = (t - 0.5) * 2;
          r = cMid[0] + (cLight[0] - cMid[0]) * k;
          g = cMid[1] + (cLight[1] - cMid[1]) * k;
          b = cMid[2] + (cLight[2] - cMid[2]) * k;
        }

        const shade = (0.42 + 0.58 * seamFactor) * 255;
        const idx = rowOff + x;
        m32[idx] = packRGBA(r * shade, g * shade, b * shade);
        b32[idx] = packGray(seamFactor * (0.35 + 0.52 * t + 0.13 * f));
        r32[idx] = packGray(0.42 + 0.36 * (1 - t) + (1 - seamFactor) * 0.22);
      }
    }
    return commitTriplet(tb, 2, 2);
  }

  // 2. Japanese Hinoki Cypress Cutting Board Wood (512x512)
  function createHinokiWoodTextures() {
    const size = 512;
    const tb = createTripletBuffers(size);
    const m32 = tb.m32, b32 = tb.b32, r32 = tb.r32;
    const fbm = LUT_B.fbm, fine = LUT_B.fine;

    const cPale = KC.oklchToRgb01(0.79, 0.064, 81);
    const cWarm = KC.oklchToRgb01(0.70, 0.084, 73);

    for (let y = 0; y < size; y++) {
      const v = y / size;
      const dy = v - 0.5;
      const ny = (y >> 1) & 255;
      const nyCut = (y * 3) & 255;
      const rowOff = y * size;

      for (let x = 0; x < size; x++) {
        const u = x / size;
        const dx = u - 0.5;
        const warp = fbm[(ny << 8) | ((x >> 2) & 255)];
        const s = 0.5 + 0.5 * Math.sin((v * 34.0 + warp * 3.1) * 3.14159265);
        const grain = s * s;
        const scratchVal = fine[(nyCut << 8) | ((x >> 1) & 255)];
        const microCut = (scratchVal > 0.485 && scratchVal < 0.515) ? 0.12 : 0.0;
        const dampCenter = Math.exp(-(dx * dx + dy * dy) * 7.0);

        const mod = (1 - 0.08 * dampCenter - microCut * 0.35) * 255;
        const r = (cPale[0] * (1 - grain) + cWarm[0] * grain) * mod;
        const g = (cPale[1] * (1 - grain) + cWarm[1] * grain) * mod;
        const b = (cPale[2] * (1 - grain) + cWarm[2] * grain) * mod;

        const idx = rowOff + x;
        m32[idx] = packRGBA(r, g, b);
        b32[idx] = packGray(0.62 + 0.25 * (1 - grain) - microCut * 1.4);
        r32[idx] = packGray(0.62 - 0.32 * dampCenter + 0.14 * grain);
      }
    }
    return commitTriplet(tb, 1, 1);
  }

  // 3. Omi Red Konnyaku Organic Surface (512x512) - Neutral bright tint modulated by vertexColors
  function createKonnyakuTextures() {
    const size = 512;
    const tb = createTripletBuffers(size);
    const m32 = tb.m32, b32 = tb.b32, r32 = tb.r32;
    const fbm = LUT_A.fbm, fine = LUT_B.fine;

    for (let y = 0; y < size; y++) {
      const ny1 = y & 255;
      const ny2 = (y * 2) & 255;
      const ny3 = (y * 5) & 255;
      const rowOff = y * size;

      for (let x = 0; x < size; x++) {
        const cloud = fbm[(ny1 << 8) | (x & 255)];
        const dimple = fbm[(ny2 << 8) | ((x * 2) & 255)];
        const pore = fine[(ny3 << 8) | ((x * 5) & 255)];

        const lightSpeck = pore > 0.90 ? 0.15 : 0.0;
        const darkSpeck = pore < 0.06 ? -0.09 : 0.0;
        const baseLum = 0.88 + (cloud - 0.5) * 0.18 + lightSpeck + darkSpeck;

        const idx = rowOff + x;
        m32[idx] = packRGBA(baseLum * 255, (baseLum * 0.96 + lightSpeck * 0.2) * 255, (baseLum * 0.94 + lightSpeck * 0.24) * 255);
        b32[idx] = packGray(0.52 + (dimple - 0.5) * 0.30 + (cloud - 0.5) * 0.18 - (pore < 0.07 ? 0.12 : 0));
        r32[idx] = packGray(0.12 + 0.18 * (1 - dimple) + (lightSpeck > 0 ? 0.12 : 0));
      }
    }
    return commitTriplet(tb, 1.4, 1.4);
  }

  // 4. Forged Tamahagane Katana Blade Steel with Wavy Hamon (512x512)
  function createSteelTextures() {
    const size = 512;
    const tb = createTripletBuffers(size);
    const m32 = tb.m32, b32 = tb.b32, r32 = tb.r32;
    const fbm = LUT_A.fbm, fine = LUT_A.fine;

    const cSpine = KC.oklchToRgb01(0.64, 0.014, 248);
    const cEdge = KC.oklchToRgb01(0.88, 0.008, 240);
    const cHamon = KC.oklchToRgb01(0.95, 0.010, 85);

    const waveLut = new Float32Array(size);
    for (let x = 0; x < size; x++) {
      const u = x / size;
      waveLut[x] = 0.34 + 0.055 * Math.sin(u * Math.PI * 10.0) + 0.025 * Math.sin(u * Math.PI * 23.0 + 1.1);
    }

    for (let y = 0; y < size; y++) {
      const v = y / size;
      const ny = y & 255;
      const rowOff = y * size;
      for (let x = 0; x < size; x++) {
        const brush = fine[(ny << 8) | ((x * 4) & 255)];
        const hadaN = fbm[((y * 2) & 255) << 8 | (x & 255)];
        const distHamon = v - waveLut[x];
        const edgeMask = 1 / (1 + Math.exp(distHamon * 36.0));
        const hamonBand = Math.exp(-(distHamon * distHamon) / 0.0011);

        const hada = 0.94 + 0.06 * hadaN + (brush - 0.5) * 0.04;
        let r = (cSpine[0] * (1 - edgeMask) + cEdge[0] * edgeMask) * hada;
        let g = (cSpine[1] * (1 - edgeMask) + cEdge[1] * edgeMask) * hada;
        let b = (cSpine[2] * (1 - edgeMask) + cEdge[2] * edgeMask) * hada;

        r = r * (1 - 0.35 * hamonBand) + cHamon[0] * 0.35 * hamonBand;
        g = g * (1 - 0.35 * hamonBand) + cHamon[1] * 0.35 * hamonBand;
        b = b * (1 - 0.35 * hamonBand) + cHamon[2] * 0.35 * hamonBand;

        const idx = rowOff + x;
        m32[idx] = packRGBA(r * 255, g * 255, b * 255);
        b32[idx] = packGray(0.5 + (brush - 0.5) * 0.16 + edgeMask * 0.12);
        r32[idx] = packGray(0.07 * edgeMask + 0.28 * (1 - edgeMask) + hamonBand * 0.18);
      }
    }
    return commitTriplet(tb, 1, 1);
  }

  // 5. Braided Indigo Tsuka Silk Fabric & Ray-Skin Weave (512x512)
  function createFabricTextures() {
    const size = 512;
    const tb = createTripletBuffers(size);
    const m32 = tb.m32, b32 = tb.b32, r32 = tb.r32;
    const fine = LUT_B.fine;

    const cIndigoDark = KC.oklchToRgb01(0.21, 0.068, 258);
    const cIndigoBright = KC.oklchToRgb01(0.35, 0.092, 254);
    const cPearl = KC.oklchToRgb01(0.80, 0.032, 82);

    for (let y = 0; y < size; y++) {
      const v = (y / size) * 6.0;
      const ny = (y * 3) & 255;
      const rowOff = y * size;
      for (let x = 0; x < size; x++) {
        const u = (x / size) * 6.0;
        const s1 = (u + v) - Math.floor(u + v);
        const s2 = (u - v) - Math.floor(u - v);
        const d1 = Math.abs(s1 - 0.5) * 2.0;
        const d2 = Math.abs(s2 - 0.5) * 2.0;
        const strap = d1 < d2 ? d1 : d2;
        const idx = rowOff + x;

        if (strap < 0.56) {
          const thread = 0.5 + 0.5 * Math.sin((u * 18 + (d1 < d2 ? v : -v) * 18) * 3.14159265);
          const arch = Math.sin((strap / 0.56) * 3.14159265);
          const lum = 0.35 + 0.45 * arch + 0.20 * thread;
          m32[idx] = packRGBA(
            (cIndigoDark[0] * (1 - lum) + cIndigoBright[0] * lum) * 255,
            (cIndigoDark[1] * (1 - lum) + cIndigoBright[1] * lum) * 255,
            (cIndigoDark[2] * (1 - lum) + cIndigoBright[2] * lum) * 255
          );
          b32[idx] = packGray(0.42 + 0.45 * arch + 0.10 * thread);
          r32[idx] = packGray(0.68 + 0.20 * (1 - thread));
        } else {
          const nodule = fine[(ny << 8) | ((x * 3) & 255)];
          const shade = (0.68 + 0.32 * nodule) * 255;
          m32[idx] = packRGBA(cPearl[0] * shade, cPearl[1] * shade, cPearl[2] * shade);
          b32[idx] = packGray(0.20 + 0.32 * nodule);
          r32[idx] = packGray(0.35 + 0.28 * (1 - nodule));
        }
      }
    }
    return commitTriplet(tb, 2, 2);
  }

  // 6. Woven Split-Bamboo Colander Texture (512x512)
  function createBambooTextures() {
    const size = 512;
    const tb = createTripletBuffers(size);
    const m32 = tb.m32, b32 = tb.b32, r32 = tb.r32;
    const fine = LUT_A.fine;

    const cLight = KC.oklchToRgb01(0.75, 0.098, 86);
    const cMid = KC.oklchToRgb01(0.62, 0.104, 80);
    const cGap = KC.oklchToRgb01(0.32, 0.065, 68);
    const gapPacked = packRGBA(cGap[0] * 255, cGap[1] * 255, cGap[2] * 255);
    const gapBump = packGray(0.08);
    const gapRough = packGray(0.92);

    const strips = 12;
    for (let y = 0; y < size; y++) {
      const sv = (y / size) * strips;
      const iy = sv | 0;
      const fy = sv - iy;
      const sinFy = Math.sin(fy * 3.14159265);
      const rowOff = y * size;

      for (let x = 0; x < size; x++) {
        const su = (x / size) * strips;
        const ix = su | 0;
        const fx = su - ix;
        const idx = rowOff + x;

        if ((fx < 0.08 || fx > 0.92) && (fy < 0.08 || fy > 0.92)) {
          m32[idx] = gapPacked;
          b32[idx] = gapBump;
          r32[idx] = gapRough;
        } else {
          const overH = ((ix + iy) & 1) === 0;
          const prof = overH ? sinFy : Math.sin(fx * 3.14159265);
          const fiber = overH
            ? fine[((y >> 1) & 255) << 8 | ((x * 2) & 255)]
            : fine[((y * 2) & 255) << 8 | ((x >> 1) & 255)];
          const shade = 0.35 + 0.50 * prof + 0.15 * fiber;
          m32[idx] = packRGBA(
            (cMid[0] * (1 - shade) + cLight[0] * shade) * 255,
            (cMid[1] * (1 - shade) + cLight[1] * shade) * 255,
            (cMid[2] * (1 - shade) + cLight[2] * shade) * 255
          );
          b32[idx] = packGray(0.28 + 0.62 * prof + 0.08 * fiber);
          r32[idx] = packGray(0.45 + 0.30 * (1 - prof));
        }
      }
    }
    return commitTriplet(tb, 3, 2);
  }

  // 7. Celadon Glazed Stone / Ceramic & Whetstone Mineral Texture (512x512)
  function createStoneCeramicTextures(isWhetstone) {
    const size = 512;
    const tb = createTripletBuffers(size);
    const m32 = tb.m32, b32 = tb.b32, r32 = tb.r32;
    const lut = isWhetstone ? LUT_B : LUT_A;
    const fbm = lut.fbm, fine = lut.fine;

    const cBase = isWhetstone
      ? KC.oklchToRgb01(0.52, 0.045, 58)
      : KC.oklchToRgb01(0.56, 0.062, 166);
    const cDark = isWhetstone
      ? KC.oklchToRgb01(0.38, 0.038, 52)
      : KC.oklchToRgb01(0.41, 0.054, 170);

    for (let y = 0; y < size; y++) {
      const v = y / size;
      const ny = y & 255;
      const nyF = (y * 3) & 255;
      const rowOff = y * size;
      for (let x = 0; x < size; x++) {
        const n = fbm[(ny << 8) | (x & 255)];
        const grit = fine[(nyF << 8) | ((x * 3) & 255)];
        const ring = isWhetstone ? 0.5 : (0.5 + 0.5 * Math.sin((v * 18.0 + n * 2.0) * 3.14159265));
        const mix = n * 0.65 + grit * 0.20 + ring * 0.15;

        const idx = rowOff + x;
        m32[idx] = packRGBA(
          (cDark[0] * (1 - mix) + cBase[0] * mix) * 255,
          (cDark[1] * (1 - mix) + cBase[1] * mix) * 255,
          (cDark[2] * (1 - mix) + cBase[2] * mix) * 255
        );
        b32[idx] = packGray(0.40 + 0.35 * n + 0.25 * grit);
        r32[idx] = packGray(isWhetstone ? (0.68 + 0.24 * grit) : (0.18 + 0.22 * (1 - mix)));
      }
    }
    return commitTriplet(tb, 1, 1);
  }

  // 8. Clear Water Ripple & Caustic Surface Texture (512x512)
  function createWaterTextures() {
    const size = 512;
    const tb = createTripletBuffers(size);
    const m32 = tb.m32, b32 = tb.b32, r32 = tb.r32;
    const fbm = LUT_A.fbm;

    const cDeep = KC.oklchToRgb01(0.62, 0.055, 198);
    const cHighlight = KC.oklchToRgb01(0.89, 0.025, 202);

    for (let y = 0; y < size; y++) {
      const dy = y / size - 0.5;
      const ny = y & 255;
      const rowOff = y * size;
      for (let x = 0; x < size; x++) {
        const dx = x / size - 0.5;
        const rad = Math.sqrt(dx * dx + dy * dy);
        const n = fbm[(ny << 8) | (x & 255)];
        const ripple = 0.5 + 0.5 * Math.sin(rad * 38.0 - n * 4.2);
        const caustic = ripple * ripple;

        const idx = rowOff + x;
        m32[idx] = packRGBA(
          (cDeep[0] * (1 - caustic) + cHighlight[0] * caustic) * 255,
          (cDeep[1] * (1 - caustic) + cHighlight[1] * caustic) * 255,
          (cDeep[2] * (1 - caustic) + cHighlight[2] * caustic) * 255
        );
        b32[idx] = packGray(0.35 + 0.55 * ripple);
        r32[idx] = packGray(0.04 + 0.08 * (1 - caustic));
      }
    }
    return commitTriplet(tb, 1, 1);
  }

  // Radial Contact Shadow (AO Grounding Decal Texture 256x256)
  function createContactShadowTexture() {
    const size = 256;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.06, size / 2, size / 2, size * 0.49);
    grad.addColorStop(0.0, 'rgba(18, 10, 6, 0.72)');
    grad.addColorStop(0.45, 'rgba(22, 12, 7, 0.38)');
    grad.addColorStop(0.78, 'rgba(24, 14, 8, 0.11)');
    grad.addColorStop(1.0, 'rgba(24, 14, 8, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  function generateAllTextures() {
    return {
      tableWood: createTableWoodTextures(),
      hinokiWood: createHinokiWoodTextures(),
      konnyaku: createKonnyakuTextures(),
      steel: createSteelTextures(),
      fabric: createFabricTextures(),
      bamboo: createBambooTextures(),
      celadonCeramic: createStoneCeramicTextures(false),
      whetstone: createStoneCeramicTextures(true),
      water: createWaterTextures(),
      contactShadow: createContactShadowTexture()
    };
  }

  global.KonnyakuTextures = {
    generateAllTextures: generateAllTextures
  };
})(window);
