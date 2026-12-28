// src/textures.js
// Runtime Canvas2D procedural PBR texture synthesis:
// - Tangent-space Sobel normalMap generator + roughnessMap + diffuse map on all material sets
// - Dedicated strawberrySkin (1024, zero painted 2D dots, 1:1 matched 42 Fibonacci seed pit normals & ripeness gradient),
//   leafBotanical (512), savoryFruitSkin (512), waferCookie (512), characterSkin (512), characterHair (512),
//   spatulated whippedCream (1024), warm bone-china porcelain (1024), and 8x8 low-frequency-varied patisserieFloor (1024)
// - MeshPhysicalMaterial clearcoat on porcelain, berries/fruits, and glass vs matte cream/sponge/linen contrast.
(function (global) {
  'use strict';

  const P = global.OKLCH.PALETTE;

  // Deterministic fast hash LUT (4096 entries)
  const HASH_SIZE = 4096;
  const HASH_LUT = new Float32Array(HASH_SIZE);
  (function initLut() {
    let seed = 133742;
    for (let i = 0; i < HASH_SIZE; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      HASH_LUT[i] = (seed & 0xffff) / 65535;
    }
  })();

  function hashInt(n) {
    return HASH_LUT[((n * 2654435761) >>> 0) & (HASH_SIZE - 1)];
  }

  function noise2D(x, y) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const idx00 = ((xi * 73856093) ^ (yi * 19349663)) & (HASH_SIZE - 1);
    const idx10 = (((xi + 1) * 73856093) ^ (yi * 19349663)) & (HASH_SIZE - 1);
    const idx01 = ((xi * 73856093) ^ ((yi + 1) * 19349663)) & (HASH_SIZE - 1);
    const idx11 = (((xi + 1) * 73856093) ^ ((yi + 1) * 19349663)) & (HASH_SIZE - 1);
    const n0 = HASH_LUT[idx00] * (1 - u) + HASH_LUT[idx10] * u;
    const n1 = HASH_LUT[idx01] * (1 - u) + HASH_LUT[idx11] * u;
    return n0 * (1 - v) + n1 * v;
  }

  // Shared 42-point golden-angle Fibonacci spiral coordinates for 1:1 Strawberry 3D Geometry + Normal/Roughness Map sync!
  const STRAWBERRY_SEED_COUNT = 42;
  const STRAWBERRY_SEEDS_UV = (function computeStrawberryFibonacciSeeds() {
    const arr = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5)); // ~2.399963 rad
    const twoPi = Math.PI * 2;
    for (let i = 0; i < STRAWBERRY_SEED_COUNT; i++) {
      const t = (i + 0.5) / STRAWBERRY_SEED_COUNT;
      // Height y spans 0.07m .. 0.41m along the 0.48m tall berry
      const y = 0.07 + Math.pow(t, 0.92) * 0.34;
      const theta = ((i * goldenAngle) % twoPi + twoPi) % twoPi;
      // In Three.js LatheGeometry: x = r*sin(phi), z = r*cos(phi), u = phi / (2*PI), v = y / 0.48
      const u = theta / twoPi;
      const v = y / 0.48;
      arr.push({ index: i, u: u, v: v, y: y, phi: theta });
    }
    return arr;
  })();

  function makeCanvas(size) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    return c;
  }

  function wrapTexture(canvas, repeatX, repeatY, isColor) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX || 1, repeatY || 1);
    if (isColor && THREE.sRGBEncoding) {
      tex.encoding = THREE.sRGBEncoding;
    }
    tex.needsUpdate = true;
    return tex;
  }

  // Tangent-space normal map synthesizer from heightCanvas using 3x3 wrap-around Sobel filter
  function generateNormalCanvasFromHeight(heightCanvas, strength) {
    const size = heightCanvas.width;
    const mask = size - 1;
    const isPow2 = (size & mask) === 0;
    const hData = heightCanvas.getContext('2d').getImageData(0, 0, size, size).data;

    const nCanvas = makeCanvas(size);
    const nCtx = nCanvas.getContext('2d');
    const nImg = nCtx.createImageData(size, size);
    const nData = nImg.data;
    const s = (strength !== undefined ? strength : 2.2) / 255.0;

    const wrapIdx = isPow2
      ? function (x, y) { return (((y & mask) * size) + (x & mask)) * 4; }
      : function (x, y) {
          const wx = ((x % size) + size) % size;
          const wy = ((y % size) + size) % size;
          return (wy * size + wx) * 4;
        };

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const tl = hData[wrapIdx(x - 1, y - 1)];
        const t  = hData[wrapIdx(x,     y - 1)];
        const tr = hData[wrapIdx(x + 1, y - 1)];
        const l  = hData[wrapIdx(x - 1, y)];
        const r  = hData[wrapIdx(x + 1, y)];
        const bl = hData[wrapIdx(x - 1, y + 1)];
        const b  = hData[wrapIdx(x,     y + 1)];
        const br = hData[wrapIdx(x + 1, y + 1)];

        const dX = ((tr + 2 * r + br) - (tl + 2 * l + bl)) * s;
        const dY = ((bl + 2 * b + br) - (tl + 2 * t + tr)) * s;

        // OpenGL / Three.js tangent-space convention (+X right, +Y up in UV -> -dY when canvas Y goes down)
        let nx = -dX;
        let ny = dY;
        let nz = 1.0;
        const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
        nx *= invLen;
        ny *= invLen;
        nz *= invLen;

        const outIdx = (y * size + x) * 4;
        nData[outIdx]     = Math.round((nx * 0.5 + 0.5) * 255);
        nData[outIdx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        nData[outIdx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        nData[outIdx + 3] = 255;
      }
    }
    nCtx.putImageData(nImg, 0, 0);
    return nCanvas;
  }

  // Builds complete PBR texture set { map, normalMap, bumpMap, roughnessMap, colorCanvas, heightCanvas, normalCanvas, roughCanvas }
  function buildMapsFromHeightAndColor(colorCanvas, heightCanvas, roughBias, roughContrast, repX, repY, normalStrength, customRoughCanvas) {
    const size = heightCanvas.width;
    let roughCanvas = customRoughCanvas;

    if (!roughCanvas) {
      roughCanvas = makeCanvas(size);
      const hCtx = heightCanvas.getContext('2d');
      const rCtx = roughCanvas.getContext('2d');
      const hData = hCtx.getImageData(0, 0, size, size).data;
      const rImg = rCtx.createImageData(size, size);
      const rData = rImg.data;

      for (let i = 0; i < hData.length; i += 4) {
        const hNorm = hData[i] / 255;
        const rVal = Math.max(12, Math.min(248, Math.round((roughBias + (0.5 - hNorm) * roughContrast) * 255)));
        rData[i] = rVal;
        rData[i + 1] = rVal;
        rData[i + 2] = rVal;
        rData[i + 3] = 255;
      }
      rCtx.putImageData(rImg, 0, 0);
    }

    const normalCanvas = generateNormalCanvasFromHeight(heightCanvas, normalStrength || 2.4);

    return {
      colorCanvas: colorCanvas,
      heightCanvas: heightCanvas,
      normalCanvas: normalCanvas,
      roughCanvas: roughCanvas,
      map: wrapTexture(colorCanvas, repX, repY, true),
      normalMap: wrapTexture(normalCanvas, repX, repY, false),
      bumpMap: wrapTexture(heightCanvas, repX, repY, false),
      roughnessMap: wrapTexture(roughCanvas, repX, repY, false)
    };
  }

  // 1. Oak Wood Tabletop & Cabinetry (1024x1024)
  function generateOakWoodTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    const tile = 256;
    const tc = makeCanvas(tile);
    const th = makeCanvas(tile);
    const tcCtx = tc.getContext('2d');
    const thCtx = th.getContext('2d');
    const cImg = tcCtx.createImageData(tile, tile);
    const hImg = thCtx.createImageData(tile, tile);

    for (let y = 0; y < tile; y++) {
      for (let x = 0; x < tile; x++) {
        const idx = (y * tile + x) * 4;
        const warp = noise2D(x * 0.035, y * 0.012) * 5.5;
        const ring = Math.sin((x * 0.16 + warp) * Math.PI) * 0.5 + 0.5;
        const fine = noise2D(x * 0.42, y * 0.08);
        const macro = noise2D(x * 0.015, y * 0.015) * 0.16 - 0.08;
        const t = Math.max(0, Math.min(1, ring * 0.62 + fine * 0.38 + macro));

        const midMix = t < 0.5
          ? {
              r: P.oakDark.r + (P.oakMid.r - P.oakDark.r) * (t * 2),
              g: P.oakDark.g + (P.oakMid.g - P.oakDark.g) * (t * 2),
              b: P.oakDark.b + (P.oakMid.b - P.oakDark.b) * (t * 2)
            }
          : {
              r: P.oakMid.r + (P.oakLight.r - P.oakMid.r) * ((t - 0.5) * 2),
              g: P.oakMid.g + (P.oakLight.g - P.oakMid.g) * ((t - 0.5) * 2),
              b: P.oakMid.b + (P.oakLight.b - P.oakMid.b) * ((t - 0.5) * 2)
            };

        cImg.data[idx]     = Math.round(midMix.r);
        cImg.data[idx + 1] = Math.round(midMix.g);
        cImg.data[idx + 2] = Math.round(midMix.b);
        cImg.data[idx + 3] = 255;

        const hv = Math.round(98 + t * 128);
        hImg.data[idx] = hv;
        hImg.data[idx + 1] = hv;
        hImg.data[idx + 2] = hv;
        hImg.data[idx + 3] = 255;
      }
    }
    tcCtx.putImageData(cImg, 0, 0);
    thCtx.putImageData(hImg, 0, 0);

    cCtx.drawImage(tc, 0, 0, size, size);
    hCtx.drawImage(th, 0, 0, size, size);

    // Subtle beveled plank joints & fine wood vessels
    const plankW = size / 5;
    for (let p = 0; p < 5; p++) {
      const px = Math.round(p * plankW);
      cCtx.fillStyle = 'rgba(34, 20, 12, 0.42)';
      cCtx.fillRect(px, 0, 3, size);
      hCtx.fillStyle = 'rgb(36,36,36)';
      hCtx.fillRect(px, 0, 4, size);
    }

    cCtx.strokeStyle = 'rgba(46, 26, 14, 0.15)';
    hCtx.strokeStyle = 'rgba(72, 72, 72, 0.28)';
    cCtx.lineWidth = 1.3;
    hCtx.lineWidth = 1.4;
    for (let i = 0; i < 240; i++) {
      const sx = (i * 97) % size;
      const sy = (i * 151) % size;
      const len = 55 + (i % 7) * 26;
      cCtx.beginPath();
      cCtx.moveTo(sx, sy);
      cCtx.bezierCurveTo(sx + 3, sy + len * 0.3, sx - 3, sy + len * 0.7, sx + 1, sy + len);
      cCtx.stroke();
      hCtx.beginPath();
      hCtx.moveTo(sx, sy);
      hCtx.lineTo(sx + 1, sy + len);
      hCtx.stroke();
    }

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.48, 0.30, 1, 1, 2.4);
  }

  // 2. Patisserie Floor: 8x8 Grouted Terracotta & Limestone Tiles with Per-Tile Jitter, Veins & Low-Frequency Macro Variation (1024x1024)
  function generatePatisserieFloorTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    const cells = 8;
    const cell = size / cells;

    for (let gy = 0; gy < cells; gy++) {
      for (let gx = 0; gx < cells; gx++) {
        const isTerra = (gx + gy) % 2 === 0;
        const base = isTerra ? P.floorTerra : P.floorLimestone;
        const tileSeed = gy * 13 + gx * 29;
        // Per-tile +/-6% luminance & subtle warmth jitter so no two tiles look cloned
        const lumJitter = 1.0 + (hashInt(tileSeed) - 0.5) * 0.12;
        const warmShift = (hashInt(tileSeed + 7) - 0.5) * 10;

        const tr = Math.max(20, Math.min(235, Math.round(base.r * lumJitter + warmShift)));
        const tg = Math.max(20, Math.min(232, Math.round(base.g * lumJitter)));
        const tb = Math.max(20, Math.min(230, Math.round(base.b * lumJitter - warmShift * 0.6)));

        const x0 = gx * cell;
        const y0 = gy * cell;
        cCtx.fillStyle = 'rgb(' + tr + ',' + tg + ',' + tb + ')';
        cCtx.fillRect(x0, y0, cell, cell);

        const baseH = Math.round((isTerra ? 182 : 198) + (hashInt(tileSeed + 19) - 0.5) * 18);
        hCtx.fillStyle = 'rgb(' + baseH + ',' + baseH + ',' + baseH + ')';
        hCtx.fillRect(x0, y0, cell, cell);

        // Natural mineral veins across each stone tile
        cCtx.save();
        hCtx.save();
        cCtx.beginPath();
        cCtx.rect(x0 + 5, y0 + 5, cell - 10, cell - 10);
        cCtx.clip();
        hCtx.beginPath();
        hCtx.rect(x0 + 5, y0 + 5, cell - 10, cell - 10);
        hCtx.clip();

        for (let v = 0; v < 4; v++) {
          const vx0 = x0 + hashInt(tileSeed + v * 11) * cell;
          const vy0 = y0 + hashInt(tileSeed + v * 17 + 3) * cell;
          const vx1 = x0 + hashInt(tileSeed + v * 23 + 5) * cell;
          const vy1 = y0 + hashInt(tileSeed + v * 31 + 9) * cell;
          cCtx.strokeStyle = isTerra ? 'rgba(245, 218, 195, 0.12)' : 'rgba(135, 120, 106, 0.14)';
          cCtx.lineWidth = 1.5 + (v % 2) * 1.2;
          cCtx.beginPath();
          cCtx.moveTo(vx0, vy0);
          cCtx.quadraticCurveTo((vx0 + vx1) * 0.5 + 14, (vy0 + vy1) * 0.5 - 12, vx1, vy1);
          cCtx.stroke();

          hCtx.strokeStyle = 'rgba(135, 135, 135, 0.25)';
          hCtx.lineWidth = 1.8;
          hCtx.beginPath();
          hCtx.moveTo(vx0, vy0);
          hCtx.quadraticCurveTo((vx0 + vx1) * 0.5 + 14, (vy0 + vy1) * 0.5 - 12, vx1, vy1);
          hCtx.stroke();
        }

        // Subtle stone pores & mottling
        for (let s = 0; s < 18; s++) {
          const rx = x0 + 8 + hashInt(tileSeed + s * 37) * (cell - 16);
          const ry = y0 + 8 + hashInt(tileSeed + s * 43 + 2) * (cell - 16);
          const rad = 5 + (s % 4) * 5;
          cCtx.fillStyle = (s % 2 === 0) ? 'rgba(255,246,232,0.06)' : 'rgba(46,34,48,0.06)';
          cCtx.beginPath();
          cCtx.arc(rx, ry, rad, 0, Math.PI * 2);
          cCtx.fill();
        }
        cCtx.restore();
        hCtx.restore();

        // Deep chamfered mortar grout joint
        cCtx.strokeStyle = 'rgba(72, 60, 70, 0.72)';
        cCtx.lineWidth = 4.5;
        cCtx.strokeRect(x0 + 2.25, y0 + 2.25, cell - 4.5, cell - 4.5);

        hCtx.strokeStyle = 'rgb(42, 42, 42)';
        hCtx.lineWidth = 6.0;
        hCtx.strokeRect(x0 + 3, y0 + 3, cell - 6, cell - 6);
      }
    }

    // Global low-frequency 2D macro wear & sunlit patisserie patina (+/-10%) breaking repetition across the entire 1024 canvas
    const cImg = cCtx.getImageData(0, 0, size, size);
    const cd = cImg.data;
    const twoPi = Math.PI * 2;
    for (let y = 0; y < size; y++) {
      const ny = y / size;
      const cy1 = Math.cos(ny * twoPi);
      const sy2 = Math.sin(ny * twoPi * 2.0 + 1.1);
      for (let x = 0; x < size; x++) {
        const nx = x / size;
        // Seamless periodic low-frequency modulation (periods 1 and 2)
        const wave = Math.sin(nx * twoPi + 0.4) * cy1 * 0.6 + Math.cos(nx * twoPi * 2.0 - 0.7) * sy2 * 0.4;
        const mod = 1.0 + wave * 0.10;
        const idx = (y * size + x) * 4;
        cd[idx]     = Math.max(16, Math.min(238, Math.round(cd[idx] * mod)));
        cd[idx + 1] = Math.max(16, Math.min(236, Math.round(cd[idx + 1] * mod)));
        cd[idx + 2] = Math.max(16, Math.min(234, Math.round(cd[idx + 2] * mod)));
      }
    }
    cCtx.putImageData(cImg, 0, 0);

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.46, 0.34, 2.5, 2.5, 3.2);
  }

  // 3. Woven Linen Tablecloth & Folded Napkin (1024x1024)
  function generateLinenClothTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    cCtx.fillStyle = 'rgb(' + P.linenBase.r + ',' + P.linenBase.g + ',' + P.linenBase.b + ')';
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = 'rgb(142,142,142)';
    hCtx.fillRect(0, 0, size, size);

    const band = size / 8;
    cCtx.fillStyle = 'rgba(' + P.linenStripe.r + ',' + P.linenStripe.g + ',' + P.linenStripe.b + ', 0.17)';
    for (let i = 0; i < 8; i += 2) {
      cCtx.fillRect(i * band, 0, band * 0.44, size);
      cCtx.fillRect(0, i * band, size, band * 0.44);
    }

    const step = 6;
    for (let i = 0; i < size; i += step) {
      cCtx.fillStyle = (i % 12 === 0) ? 'rgba(255,251,244,0.18)' : 'rgba(116,96,84,0.10)';
      cCtx.fillRect(i, 0, 2.5, size);
      cCtx.fillRect(0, i, size, 2.5);

      hCtx.fillStyle = (i % 12 === 0) ? 'rgba(218,218,218,0.45)' : 'rgba(86,86,86,0.38)';
      hCtx.fillRect(i, 0, 2.5, size);
      hCtx.fillRect(0, i + 3, size, 2.5);
    }
    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.88, 0.18, 2, 2, 2.1);
  }

  // 4. Warm Bone-China Porcelain Plate with Double Relief Ring & Champagne-Gold Hairline Rim (1024x1024)
  function generatePorcelainTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const rCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');
    const rCtx = rCanvas.getContext('2d');

    const cx = size / 2;
    const cy = size / 2;
    const maxR = size * 0.5;

    // Warm ivory bone-china base (strictly warm h=80..84, zero cold blue tint, L <= 0.85)
    const grad = cCtx.createRadialGradient(cx, cy, size * 0.04, cx, cy, maxR);
    grad.addColorStop(0.00, 'rgb(' + P.porcelainBase.r + ',' + P.porcelainBase.g + ',' + P.porcelainBase.b + ')');
    grad.addColorStop(0.64, 'rgb(' + P.porcelainBase.r + ',' + P.porcelainBase.g + ',' + P.porcelainBase.b + ')');
    grad.addColorStop(0.76, 'rgb(' + P.porcelainRim.r + ',' + P.porcelainRim.g + ',' + P.porcelainRim.b + ')');
    grad.addColorStop(0.96, 'rgb(' + (P.porcelainBase.r - 3) + ',' + (P.porcelainBase.g - 3) + ',' + (P.porcelainBase.b - 4) + ')');
    grad.addColorStop(1.00, 'rgb(' + P.porcelainRim.r + ',' + P.porcelainRim.g + ',' + P.porcelainRim.b + ')');
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, 0, size, size);

    // Subtle glaze roughness mottling (0.12 .. 0.22)
    rCtx.fillStyle = 'rgb(38, 38, 38)';
    rCtx.fillRect(0, 0, size, size);
    for (let i = 0; i < 320; i++) {
      const x = (i * 131) % size;
      const y = (i * 197) % size;
      const rad = 18 + (i % 6) * 10;
      rCtx.fillStyle = (i % 2 === 0) ? 'rgba(56,56,56,0.14)' : 'rgba(28,28,28,0.14)';
      rCtx.beginPath();
      rCtx.arc(x, y, rad, 0, Math.PI * 2);
      rCtx.fill();
    }

    // Height relief: smooth dished well + delicate double relief ring at rim transition
    const hGrad = hCtx.createRadialGradient(cx, cy, size * 0.05, cx, cy, maxR);
    hGrad.addColorStop(0.00, 'rgb(142,142,142)');
    hGrad.addColorStop(0.68, 'rgb(146,146,146)');
    hGrad.addColorStop(0.76, 'rgb(192,192,192)');
    hGrad.addColorStop(0.96, 'rgb(212,212,212)');
    hGrad.addColorStop(1.00, 'rgb(185,185,185)');
    hCtx.fillStyle = hGrad;
    hCtx.fillRect(0, 0, size, size);

    // Delicate double relief rings on rim
    const ringRadii = [maxR * 0.75, maxR * 0.93];
    for (let k = 0; k < ringRadii.length; k++) {
      hCtx.strokeStyle = 'rgb(236, 236, 236)';
      hCtx.lineWidth = 3.2;
      hCtx.beginPath();
      hCtx.arc(cx, cy, ringRadii[k], 0, Math.PI * 2);
      hCtx.stroke();

      hCtx.strokeStyle = 'rgb(118, 118, 118)';
      hCtx.lineWidth = 1.6;
      hCtx.beginPath();
      hCtx.arc(cx, cy, ringRadii[k] - 2.4, 0, Math.PI * 2);
      hCtx.stroke();
    }

    // Refined champagne-gold hairline trim (2.5px, OKLCH(0.76, 0.095, 82))
    const goldStr = 'rgba(' + P.porcelainGold.r + ',' + P.porcelainGold.g + ',' + P.porcelainGold.b + ', 0.82)';
    cCtx.strokeStyle = goldStr;
    cCtx.lineWidth = 2.5;
    cCtx.beginPath();
    cCtx.arc(cx, cy, maxR * 0.945, 0, Math.PI * 2);
    cCtx.stroke();

    cCtx.strokeStyle = 'rgba(' + P.porcelainGold.r + ',' + P.porcelainGold.g + ',' + P.porcelainGold.b + ', 0.42)';
    cCtx.lineWidth = 1.4;
    cCtx.beginPath();
    cCtx.arc(cx, cy, maxR * 0.745, 0, Math.PI * 2);
    cCtx.stroke();

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.16, 0.08, 1, 1, 1.8, rCanvas);
  }

  // 5. Sponge Cake & Baked Pizza Dough Crust (512x512)
  function generateSpongePastryTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    cCtx.fillStyle = 'rgb(' + P.spongeGold.r + ',' + P.spongeGold.g + ',' + P.spongeGold.b + ')';
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = 'rgb(180,180,180)';
    hCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 860; i++) {
      const x = (i * 73 + 19) % size;
      const y = (i * 127 + 41) % size;
      const r = 1.6 + (i % 6) * 1.5;
      const dark = i % 3 === 0;
      cCtx.fillStyle = dark
        ? 'rgba(' + P.spongeCrust.r + ',' + P.spongeCrust.g + ',' + P.spongeCrust.b + ', 0.46)'
        : 'rgba(244, 222, 168, 0.32)';
      cCtx.beginPath();
      cCtx.arc(x, y, r, 0, Math.PI * 2);
      cCtx.fill();

      hCtx.fillStyle = dark ? 'rgb(68,68,68)' : 'rgb(224,224,224)';
      hCtx.beginPath();
      hCtx.arc(x, y, r, 0, Math.PI * 2);
      hCtx.fill();
    }
    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.88, 0.20, 2, 2, 2.8);
  }

  // 6. Whipped Cream: Palette-Knife Arcuate Nappe Strokes (64 radial-swirl strokes around top center) + Micro Air Pores (1024x1024)
  function generateWhippedCreamTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const rCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');
    const rCtx = rCanvas.getContext('2d');

    const cx = size * 0.5;
    const cy = size * 0.5;

    cCtx.fillStyle = 'rgb(' + P.whippedCream.r + ',' + P.whippedCream.g + ',' + P.whippedCream.b + ')';
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = 'rgb(162, 162, 162)';
    hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = 'rgb(154, 154, 154)'; // ~0.60 base roughness
    rCtx.fillRect(0, 0, size, size);

    // 64 palette-knife curved nappe strokes swirling out from top-surface center (512, 512)
    for (let i = 0; i < 64; i++) {
      const baseAngle = (i / 64) * Math.PI * 2 + (hashInt(i * 11) - 0.5) * 0.08;
      const rStart = size * (0.03 + (i % 5) * 0.045);
      const rEnd = size * (0.30 + ((i * 7) % 6) * 0.042);
      const swirlTwist = 0.42 + (i % 3) * 0.14;

      const x0 = cx + Math.cos(baseAngle) * rStart;
      const y0 = cy + Math.sin(baseAngle) * rStart;
      const xm = cx + Math.cos(baseAngle + swirlTwist * 0.55) * ((rStart + rEnd) * 0.54);
      const ym = cy + Math.sin(baseAngle + swirlTwist * 0.55) * ((rStart + rEnd) * 0.54);
      const x1 = cx + Math.cos(baseAngle + swirlTwist) * rEnd;
      const y1 = cy + Math.sin(baseAngle + swirlTwist) * rEnd;

      const strokeW = 10 + (i % 4) * 5;

      // Soft warm cream ridge & subtle shadow furrow
      cCtx.strokeStyle = (i % 2 === 0) ? 'rgba(238, 231, 218, 0.34)' : 'rgba(212, 204, 194, 0.24)';
      cCtx.lineWidth = strokeW;
      cCtx.lineCap = 'round';
      cCtx.beginPath();
      cCtx.moveTo(x0, y0);
      cCtx.quadraticCurveTo(xm, ym, x1, y1);
      cCtx.stroke();

      // Raised palette-knife edge ridge in heightmap
      hCtx.strokeStyle = (i % 2 === 0) ? 'rgba(222, 222, 222, 0.50)' : 'rgba(114, 114, 114, 0.42)';
      hCtx.lineWidth = strokeW * 0.72;
      hCtx.lineCap = 'round';
      hCtx.beginPath();
      hCtx.moveTo(x0, y0);
      hCtx.quadraticCurveTo(xm, ym, x1, y1);
      hCtx.stroke();

      // Slight sheen variation along smoothed knife sweep (roughness 0.52 .. 0.72)
      rCtx.strokeStyle = (i % 2 === 0) ? 'rgba(133, 133, 133, 0.45)' : 'rgba(182, 182, 182, 0.38)';
      rCtx.lineWidth = strokeW * 0.8;
      rCtx.lineCap = 'round';
      rCtx.beginPath();
      rCtx.moveTo(x0, y0);
      rCtx.quadraticCurveTo(xm, ym, x1, y1);
      rCtx.stroke();
    }

    // Concentric turntable finishing rings near cake crown edge
    for (let k = 0; k < 6; k++) {
      const rr = size * (0.14 + k * 0.062);
      hCtx.strokeStyle = (k % 2 === 0) ? 'rgba(210,210,210,0.28)' : 'rgba(124,124,124,0.24)';
      hCtx.lineWidth = 5;
      hCtx.beginPath();
      hCtx.arc(cx, cy, rr, k * 0.7, k * 0.7 + Math.PI * 1.45);
      hCtx.stroke();
    }

    // Micro whipped-cream air pores
    for (let p = 0; p < 620; p++) {
      const px = hashInt(p * 19 + 5) * size;
      const py = hashInt(p * 31 + 13) * size;
      const pr = 1.0 + (p % 3) * 0.75;
      cCtx.fillStyle = 'rgba(196, 188, 178, 0.20)';
      cCtx.beginPath();
      cCtx.arc(px, py, pr, 0, Math.PI * 2);
      cCtx.fill();

      hCtx.fillStyle = 'rgba(92, 92, 92, 0.48)';
      hCtx.beginPath();
      hCtx.arc(px, py, pr * 1.15, 0, Math.PI * 2);
      hCtx.fill();

      rCtx.fillStyle = 'rgba(186, 186, 186, 0.55)';
      rCtx.beginPath();
      rCtx.arc(px, py, pr * 1.2, 0, Math.PI * 2);
      rCtx.fill();
    }

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.60, 0.20, 1, 1, 2.5, rCanvas);
  }

  // 7. Strawberry Skin (1024x1024):
  // - ZERO yellow 2D seed dots in diffuse map!
  // - Natural V-axis ripeness gradient (deep ruby/scarlet body -> warm coral shoulder -> pale ivory-green calyx collar) + fine skin fibers
  // - 42 Gaussian seed dimple depressions placed at exact 1:1 Fibonacci spiral UVs matching 3D InstancedMesh seeds!
  // - Roughness separated: glossy skin 0.16 vs matte dimple pit bottom 0.65.
  function generateStrawberrySkinTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const rCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');
    const rCtx = rCanvas.getContext('2d');

    // Note on Canvas Y vs Three.js UV V:
    // By default flipY=true on THREE.CanvasTexture: v=1 (top/calyx) corresponds to canvas y=0, and v=0 (tip/bottom) corresponds to canvas y=size.
    // Neutral-warm carrier tinted by per-berry material.color, with natural calyx-collar ivory-green transition at top (y=0..0.14*size)
    const vGrad = cCtx.createLinearGradient(0, size, 0, 0);
    vGrad.addColorStop(0.00, 'rgb(206, 184, 182)'); // Deep ripe berry tip
    vGrad.addColorStop(0.45, 'rgb(232, 222, 218)'); // Full juicy mid-body carrier
    vGrad.addColorStop(0.78, 'rgb(244, 216, 198)'); // Bright coral-orange shoulder
    vGrad.addColorStop(0.91, 'rgb(236, 228, 198)'); // Pale nectar transition near calyx
    vGrad.addColorStop(1.00, 'rgb(208, 224, 182)'); // Pale ivory-green directly under calyx leaves
    cCtx.fillStyle = vGrad;
    cCtx.fillRect(0, 0, size, size);

    // Fine longitudinal berry skin micro-fibers (zero seed dots!)
    for (let i = 0; i < 420; i++) {
      const fx = hashInt(i * 23 + 3) * size;
      const fy = hashInt(i * 41 + 9) * size;
      const flen = 18 + (i % 5) * 10;
      cCtx.strokeStyle = (i % 2 === 0) ? 'rgba(255, 240, 232, 0.08)' : 'rgba(155, 110, 105, 0.08)';
      cCtx.lineWidth = 1.2;
      cCtx.beginPath();
      cCtx.moveTo(fx, fy);
      cCtx.lineTo(fx + (hashInt(i) - 0.5) * 6, fy + flen);
      cCtx.stroke();
    }

    // Glossy berry skin baseline height (215) & low roughness (0.16 -> ~41/255)
    hCtx.fillStyle = 'rgb(218, 218, 218)';
    hCtx.fillRect(0, 0, size, size);

    const glossVal = Math.round(0.16 * 255); // 41
    const pitVal = Math.round(0.65 * 255);   // 166
    rCtx.fillStyle = 'rgb(' + glossVal + ',' + glossVal + ',' + glossVal + ')';
    rCtx.fillRect(0, 0, size, size);

    // Stamp 42 Gaussian depressions at exact 1:1 Fibonacci seed UVs (radius 14px, seamless across U wrap)
    const pitRadPx = 14 * (size / 1024) * 1.15;
    for (let i = 0; i < STRAWBERRY_SEEDS_UV.length; i++) {
      const sd = STRAWBERRY_SEEDS_UV[i];
      const py = (1.0 - sd.v) * size; // flipY=true mapping: canvasY = (1 - v) * size
      const basePx = sd.u * size;

      // Wrap U horizontally at seam (-size, 0, +size)
      for (let wrap = -1; wrap <= 1; wrap++) {
        const px = basePx + wrap * size;
        if (px < -pitRadPx * 2 || px > size + pitRadPx * 2) continue;

        // Subtle organic skin shading inside pit (still red skin, NO yellow dot!)
        const cg = cCtx.createRadialGradient(px, py, 0, px, py, pitRadPx * 1.15);
        cg.addColorStop(0.00, 'rgba(138, 72, 68, 0.30)');
        cg.addColorStop(0.55, 'rgba(165, 95, 88, 0.14)');
        cg.addColorStop(0.85, 'rgba(255, 238, 230, 0.08)');
        cg.addColorStop(1.00, 'rgba(232, 222, 218, 0.0)');
        cCtx.fillStyle = cg;
        cCtx.beginPath();
        cCtx.arc(px, py, pitRadPx * 1.15, 0, Math.PI * 2);
        cCtx.fill();

        // Smooth Gaussian dimple height depression + subtle rim swell for crisp specular ring!
        const hg = hCtx.createRadialGradient(px, py, 0, px, py, pitRadPx * 1.25);
        hg.addColorStop(0.00, 'rgb(38, 38, 38)');
        hg.addColorStop(0.38, 'rgb(88, 88, 88)');
        hg.addColorStop(0.72, 'rgb(192, 192, 192)');
        hg.addColorStop(0.88, 'rgb(236, 236, 236)');
        hg.addColorStop(1.00, 'rgba(218, 218, 218, 0)');
        hCtx.fillStyle = hg;
        hCtx.beginPath();
        hCtx.arc(px, py, pitRadPx * 1.25, 0, Math.PI * 2);
        hCtx.fill();

        // Matte pit interior (0.65) vs glossy fruit skin (0.16)
        const rg = rCtx.createRadialGradient(px, py, 0, px, py, pitRadPx);
        rg.addColorStop(0.00, 'rgb(' + pitVal + ',' + pitVal + ',' + pitVal + ')');
        rg.addColorStop(0.55, 'rgb(122, 122, 122)');
        rg.addColorStop(1.00, 'rgba(' + glossVal + ',' + glossVal + ',' + glossVal + ', 0)');
        rCtx.fillStyle = rg;
        rCtx.beginPath();
        rCtx.arc(px, py, pitRadPx, 0, Math.PI * 2);
        rCtx.fill();
      }
    }

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.20, 0.30, 1, 1, 3.2, rCanvas);
  }

  // 8. Leaf Botanical (512x512): Strawberry Calyx & Basil Leaf with Midrib + 6 Pairs of Lateral Veins
  function generateLeafBotanicalTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    const cx = size * 0.5;
    // Leaf blade edge-to-center lightness gradient
    const bg = cCtx.createRadialGradient(cx, size * 0.5, size * 0.05, cx, size * 0.5, size * 0.55);
    bg.addColorStop(0.0, 'rgb(228, 238, 214)');
    bg.addColorStop(0.7, 'rgb(206, 222, 194)');
    bg.addColorStop(1.0, 'rgb(174, 196, 166)');
    cCtx.fillStyle = bg;
    cCtx.fillRect(0, 0, size, size);

    hCtx.fillStyle = 'rgb(148, 148, 148)';
    hCtx.fillRect(0, 0, size, size);

    // Central midrib
    cCtx.strokeStyle = 'rgba(242, 250, 224, 0.55)';
    cCtx.lineWidth = 6;
    cCtx.lineCap = 'round';
    cCtx.beginPath();
    cCtx.moveTo(cx, size * 0.06);
    cCtx.lineTo(cx, size * 0.94);
    cCtx.stroke();

    hCtx.strokeStyle = 'rgb(226, 226, 226)';
    hCtx.lineWidth = 7;
    hCtx.lineCap = 'round';
    hCtx.beginPath();
    hCtx.moveTo(cx, size * 0.06);
    hCtx.lineTo(cx, size * 0.94);
    hCtx.stroke();

    // 6 pairs of arched lateral veins + fine tertiary veinlets
    for (let p = 0; p < 6; p++) {
      const yStart = size * (0.16 + p * 0.125);
      const span = size * (0.36 - Math.abs(p - 2.3) * 0.045);
      for (let side = -1; side <= 1; side += 2) {
        cCtx.strokeStyle = 'rgba(238, 248, 220, 0.42)';
        cCtx.lineWidth = 3.2;
        cCtx.beginPath();
        cCtx.moveTo(cx, yStart);
        cCtx.quadraticCurveTo(cx + side * span * 0.55, yStart - size * 0.03, cx + side * span, yStart - size * 0.09);
        cCtx.stroke();

        hCtx.strokeStyle = 'rgb(208, 208, 208)';
        hCtx.lineWidth = 4.2;
        hCtx.beginPath();
        hCtx.moveTo(cx, yStart);
        hCtx.quadraticCurveTo(cx + side * span * 0.55, yStart - size * 0.03, cx + side * span, yStart - size * 0.09);
        hCtx.stroke();
      }
    }

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.46, 0.22, 1, 1, 2.6);
  }

  // 9. Savory & Smooth Fruit Skin (512x512): Cherry Tomato, Glossy Cherry, Melon Flesh & Shrimp Shell (NO polka dots!)
  function generateSavoryFruitSkinTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    const grad = cCtx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0.0, 'rgb(236, 232, 226)');
    grad.addColorStop(0.5, 'rgb(226, 222, 216)');
    grad.addColorStop(1.0, 'rgb(208, 202, 196)');
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, 0, size, size);

    hCtx.fillStyle = 'rgb(172, 172, 172)';
    hCtx.fillRect(0, 0, size, size);

    // Subtle organic pulp fibers & gentle natural ribs (zero seed dots)
    for (let i = 0; i < 160; i++) {
      const y = (i / 160) * size;
      cCtx.strokeStyle = (i % 2 === 0) ? 'rgba(255,252,246,0.10)' : 'rgba(150,140,132,0.08)';
      cCtx.lineWidth = 2.0;
      cCtx.beginPath();
      cCtx.moveTo(0, y);
      cCtx.bezierCurveTo(size * 0.33, y + 6, size * 0.66, y - 6, size, y);
      cCtx.stroke();

      hCtx.strokeStyle = (i % 2 === 0) ? 'rgba(192,192,192,0.22)' : 'rgba(152,152,152,0.22)';
      hCtx.lineWidth = 2.4;
      hCtx.beginPath();
      hCtx.moveTo(0, y);
      hCtx.bezierCurveTo(size * 0.33, y + 6, size * 0.66, y - 6, size, y);
      hCtx.stroke();
    }

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.22, 0.14, 1, 1, 1.8);
  }

  // 10. Crisp Wafer Cookie: Sharp Pyramidal Waffle Lattice Emboss (24px pitch, toasted grooves vs golden peaks, 512x512)
  function generateWaferCookieTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    const cImg = cCtx.createImageData(size, size);
    const hImg = hCtx.createImageData(size, size);
    const pitch = 24;
    const valley = P.waferValley;
    const peak = P.waferPeak;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        // 45-degree rotated pyramidal waffle grid
        const rx = (x + y) * 0.70710678;
        const ry = (x - y + size * 2) * 0.70710678;
        const fx = Math.abs(((rx % pitch) / pitch) * 2.0 - 1.0); // 0 at groove center, 1 at ridge
        const fy = Math.abs(((ry % pitch) / pitch) * 2.0 - 1.0);
        // Sharp waffle cell pocket (recessed square pockets separated by crisp pyramidal ridges)
        const ridge = Math.max(fx, fy);
        const pyramid = Math.pow(ridge, 1.35);
        const crumb = (noise2D(x * 0.35, y * 0.35) - 0.5) * 0.10;
        const hNorm = Math.max(0, Math.min(1, pyramid + crumb));

        const idx = (y * size + x) * 4;
        cImg.data[idx]     = Math.round(valley.r + (peak.r - valley.r) * hNorm);
        cImg.data[idx + 1] = Math.round(valley.g + (peak.g - valley.g) * hNorm);
        cImg.data[idx + 2] = Math.round(valley.b + (peak.b - valley.b) * hNorm);
        cImg.data[idx + 3] = 255;

        const hv = Math.round(36 + hNorm * 208);
        hImg.data[idx]     = hv;
        hImg.data[idx + 1] = hv;
        hImg.data[idx + 2] = hv;
        hImg.data[idx + 3] = 255;
      }
    }
    cCtx.putImageData(cImg, 0, 0);
    hCtx.putImageData(hImg, 0, 0);

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.86, 0.18, 1, 1, 3.4);
  }

  // 11. Tempered Chocolate, Macaron Shell & Salami Grain (512x512, subtle organic sheen/grain without plate/wafer grid)
  function generateChocoCookieTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    cCtx.fillStyle = 'rgb(226, 218, 210)';
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = 'rgb(166, 166, 166)';
    hCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 480; i++) {
      const x = (i * 67) % size;
      const y = (i * 113) % size;
      const r = 1.8 + (i % 5) * 1.6;
      cCtx.fillStyle = (i % 2 === 0) ? 'rgba(250,244,236,0.22)' : 'rgba(122,102,92,0.20)';
      cCtx.beginPath();
      cCtx.arc(x, y, r, 0, Math.PI * 2);
      cCtx.fill();

      hCtx.fillStyle = (i % 2 === 0) ? 'rgba(202,202,202,0.34)' : 'rgba(128,128,128,0.34)';
      hCtx.beginPath();
      hCtx.arc(x, y, r, 0, Math.PI * 2);
      hCtx.fill();
    }
    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.40, 0.22, 1, 1, 2.0);
  }

  // 12. Character Skin (512x512): Smooth natural complexion with warm rosy cheek/nose blush (replaces porcelain rings!)
  function generateCharacterSkinTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    const grad = cCtx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0.0, 'rgb(238, 226, 218)');
    grad.addColorStop(0.48, 'rgb(242, 220, 210)'); // Gentle warm mid-face subsurface warmth
    grad.addColorStop(1.0, 'rgb(228, 210, 202)');
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, 0, size, size);

    // Subtle rosy blush band around mid-equator (cheeks & nose bridge)
    const blush = cCtx.createRadialGradient(size * 0.5, size * 0.52, size * 0.04, size * 0.5, size * 0.52, size * 0.36);
    blush.addColorStop(0.0, 'rgba(235, 168, 158, 0.22)');
    blush.addColorStop(1.0, 'rgba(235, 168, 158, 0.0)');
    cCtx.fillStyle = blush;
    cCtx.fillRect(0, 0, size, size);

    hCtx.fillStyle = 'rgb(160, 160, 160)';
    hCtx.fillRect(0, 0, size, size);
    // Ultra-fine soft skin micro-texture
    for (let i = 0; i < 300; i++) {
      const x = hashInt(i * 17) * size;
      const y = hashInt(i * 29 + 3) * size;
      hCtx.fillStyle = (i % 2 === 0) ? 'rgba(168,168,168,0.35)' : 'rgba(152,152,152,0.35)';
      hCtx.fillRect(x, y, 3, 3);
    }

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.58, 0.08, 1, 1, 0.9);
  }

  // 13. Character Hair (512x512): Silky crown-to-tip hair strand flow & sheen (replaces oakWood plank seams!)
  function generateCharacterHairTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    cCtx.fillStyle = 'rgb(214, 202, 194)';
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = 'rgb(150, 150, 150)';
    hCtx.fillRect(0, 0, size, size);

    // Subtle angel-halo hair sheen band across mid-crown
    const halo = cCtx.createLinearGradient(0, 0, 0, size);
    halo.addColorStop(0.0, 'rgba(170, 155, 146, 0.30)');
    halo.addColorStop(0.38, 'rgba(255, 246, 236, 0.32)');
    halo.addColorStop(0.52, 'rgba(214, 202, 194, 0.05)');
    halo.addColorStop(1.0, 'rgba(150, 135, 126, 0.32)');
    cCtx.fillStyle = halo;
    cCtx.fillRect(0, 0, size, size);

    // Fine vertical hair strands from crown to tips
    for (let i = 0; i < 420; i++) {
      const x = (i / 420) * size;
      const wave = Math.sin(i * 0.37) * 5;
      const isLight = (i % 3 === 0);
      cCtx.strokeStyle = isLight ? 'rgba(252, 242, 232, 0.24)' : 'rgba(128, 108, 98, 0.22)';
      cCtx.lineWidth = 1.4 + (i % 2) * 0.8;
      cCtx.beginPath();
      cCtx.moveTo(x, 0);
      cCtx.bezierCurveTo(x + wave, size * 0.33, x - wave, size * 0.66, x, size);
      cCtx.stroke();

      hCtx.strokeStyle = isLight ? 'rgb(214, 214, 214)' : 'rgb(92, 92, 92)';
      hCtx.lineWidth = 1.6;
      hCtx.beginPath();
      hCtx.moveTo(x, 0);
      hCtx.bezierCurveTo(x + wave, size * 0.33, x - wave, size * 0.66, x, size);
      hCtx.stroke();
    }

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.52, 0.22, 1, 1, 2.5);
  }

  // 14. Brushed Silver & Brass Metal (512x512)
  function generateBrushedMetalTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    cCtx.fillStyle = 'rgb(224, 228, 234)';
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = 'rgb(164, 164, 164)';
    hCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 380; i++) {
      const y = (i / 380) * size;
      const lum = 204 + ((i * 37) % 36);
      cCtx.fillStyle = 'rgba(' + lum + ',' + (lum + 2) + ',' + (lum + 4) + ', 0.42)';
      cCtx.fillRect(0, y, size, 1.6);
      const hv = 138 + ((i * 29) % 58);
      hCtx.fillStyle = 'rgb(' + hv + ',' + hv + ',' + hv + ')';
      hCtx.fillRect(0, y, size, 1.4);
    }
    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.15, 0.10, 1, 1, 1.5);
  }

  // 15. Patisserie Warm Plaster & Brick Wall (512x512)
  function generatePlasterBrickTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    cCtx.fillStyle = 'rgb(224, 215, 204)';
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = 'rgb(174, 174, 174)';
    hCtx.fillRect(0, 0, size, size);

    const rows = 8;
    const cols = 4;
    const bh = size / rows;
    const bw = size / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * bw + off;
        const by = r * bh;
        const shade = 206 + ((r * 17 + c * 31) & 23);
        cCtx.fillStyle = 'rgb(' + shade + ',' + (shade - 8) + ',' + (shade - 15) + ')';
        cCtx.fillRect(bx + 3, by + 3, bw - 6, bh - 6);
        hCtx.fillStyle = 'rgb(204, 204, 204)';
        hCtx.fillRect(bx + 3, by + 3, bw - 6, bh - 6);
      }
    }
    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.80, 0.22, 2, 2, 2.2);
  }

  // 16. Fluted Parfait Glass & Glossy Syrup Ripple (512x512)
  function generateGlassSyrupTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    cCtx.fillStyle = 'rgb(236, 242, 248)';
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = 'rgb(175, 175, 175)';
    hCtx.fillRect(0, 0, size, size);

    const flutes = 16;
    const fw = size / flutes;
    for (let i = 0; i < flutes; i++) {
      const x = i * fw;
      const g = cCtx.createLinearGradient(x, 0, x + fw, 0);
      g.addColorStop(0, 'rgba(205, 220, 242, 0.32)');
      g.addColorStop(0.5, 'rgba(250, 252, 255, 0.50)');
      g.addColorStop(1, 'rgba(205, 220, 242, 0.32)');
      cCtx.fillStyle = g;
      cCtx.fillRect(x, 0, fw, size);

      const hg = hCtx.createLinearGradient(x, 0, x + fw, 0);
      hg.addColorStop(0, 'rgb(124,124,124)');
      hg.addColorStop(0.5, 'rgb(232,232,232)');
      hg.addColorStop(1, 'rgb(124,124,124)');
      hCtx.fillStyle = hg;
      hCtx.fillRect(x, 0, fw, size);
    }
    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.07, 0.06, 1, 1, 1.6);
  }

  // Two-tier tight Contact AO radial shadow texture (256x256):
  // Core (0.0..0.32): deep blue-violet-umber OKLCH(0.18, 0.075, 284), alpha 0.78 -> 0.52
  // Ambient falloff (0.32..1.0): alpha 0.52 -> 0.0
  function createContactShadowTexture() {
    const size = 256;
    const canvas = makeCanvas(size);
    const ctx = canvas.getContext('2d');
    const c = size / 2;
    const sv = global.OKLCH.oklchToRGB(0.18, 0.075, 284);
    const grad = ctx.createRadialGradient(c, c, size * 0.01, c, c, size * 0.495);
    const rgba = function (a) {
      return 'rgba(' + sv.r + ',' + sv.g + ',' + sv.b + ',' + a.toFixed(3) + ')';
    };
    grad.addColorStop(0.00, rgba(0.78));
    grad.addColorStop(0.20, rgba(0.66));
    grad.addColorStop(0.32, rgba(0.52));
    grad.addColorStop(0.56, rgba(0.26));
    grad.addColorStop(0.80, rgba(0.08));
    grad.addColorStop(1.00, rgba(0.00));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // Patisserie Exterior Sky Dome vertical gradient texture (512x512)
  function createSkyGradientTexture() {
    const size = 512;
    const canvas = makeCanvas(size);
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0.00, global.OKLCH.oklchCss(0.62, 0.085, 246)); // Clear afternoon Paris blue sky
    grad.addColorStop(0.38, global.OKLCH.oklchCss(0.78, 0.055, 232));
    grad.addColorStop(0.56, global.OKLCH.oklchCss(0.84, 0.052, 76));  // Warm sunlit street horizon
    grad.addColorStop(1.00, global.OKLCH.oklchCss(0.50, 0.060, 278));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // Central Material Registry assigning map + normalMap + roughnessMap (+ clearcoat on MeshPhysicalMaterial)
  const MaterialRegistry = {
    sets: {},
    materials: {},

    initAll: function () {
      this.sets.oakWood = generateOakWoodTexture(1024);
      this.sets.patisserieFloor = generatePatisserieFloorTexture(1024);
      this.sets.linenCloth = generateLinenClothTexture(1024);
      this.sets.porcelain = generatePorcelainTexture(1024);
      this.sets.spongePastry = generateSpongePastryTexture(512);
      this.sets.whippedCream = generateWhippedCreamTexture(1024);
      this.sets.strawberrySkin = generateStrawberrySkinTexture(1024);
      this.sets.leafBotanical = generateLeafBotanicalTexture(512);
      this.sets.savoryFruitSkin = generateSavoryFruitSkinTexture(512);
      this.sets.waferCookie = generateWaferCookieTexture(512);
      this.sets.chocoCookie = generateChocoCookieTexture(512);
      this.sets.characterSkin = generateCharacterSkinTexture(512);
      this.sets.characterHair = generateCharacterHairTexture(512);
      this.sets.brushedMetal = generateBrushedMetalTexture(512);
      this.sets.plasterBrick = generatePlasterBrickTexture(512);
      this.sets.glassSyrup = generateGlassSyrupTexture(512);
      // Keep backward-compatible alias if any external code queries sets.fruitBerry
      this.sets.fruitBerry = this.sets.savoryFruitSkin;

      this.contactShadowTex = createContactShadowTexture();
      this.skyGradientTex = createSkyGradientTexture();

      this._buildCoreMaterials();
      return this;
    },

    createMappedStandard: function (id, setKey, opts) {
      const set = this.sets[setKey];
      const nScale = (opts && opts.normalScaleScalar !== undefined) ? opts.normalScaleScalar : 0.75;
      const cleanOpts = Object.assign({}, opts || {});
      delete cleanOpts.normalScaleScalar;

      const params = Object.assign({
        map: set.map,
        normalMap: set.normalMap,
        normalScale: new THREE.Vector2(nScale, nScale),
        roughnessMap: set.roughnessMap,
        roughness: 0.5,
        metalness: 0.0
      }, cleanOpts);
      const mat = new THREE.MeshStandardMaterial(params);
      mat.name = id;
      this.materials[id] = { material: mat, setKey: setKey };
      return mat;
    },

    createMappedPhysical: function (id, setKey, opts) {
      const set = this.sets[setKey];
      const nScale = (opts && opts.normalScaleScalar !== undefined) ? opts.normalScaleScalar : 0.75;
      const cleanOpts = Object.assign({}, opts || {});
      delete cleanOpts.normalScaleScalar;

      const params = Object.assign({
        map: set.map,
        normalMap: set.normalMap,
        normalScale: new THREE.Vector2(nScale, nScale),
        roughnessMap: set.roughnessMap,
        roughness: 0.18,
        metalness: 0.0,
        clearcoat: 0.7,
        clearcoatRoughness: 0.12
      }, cleanOpts);
      const MatCtor = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
      const mat = new MatCtor(params);
      mat.name = id;
      this.materials[id] = { material: mat, setKey: setKey };
      return mat;
    },

    _buildCoreMaterials: function () {
      const rgbHex = (c) => (c.r << 16) | (c.g << 8) | c.b;

      // Environment, architectural trim & exterior scenery
      this.createMappedStandard('mat_oak_table', 'oakWood', {
        roughness: 0.46, metalness: 0.02, normalScaleScalar: 0.80, envMapIntensity: 0.55
      });
      this.createMappedStandard('mat_patisserie_floor', 'patisserieFloor', {
        roughness: 0.48, metalness: 0.02, normalScaleScalar: 1.10, envMapIntensity: 0.45
      });
      this.createMappedStandard('mat_linen_cloth', 'linenCloth', {
        roughness: 0.90, metalness: 0.0, normalScaleScalar: 0.72, envMapIntensity: 0.22
      });
      this.createMappedStandard('mat_wall_plaster', 'plasterBrick', {
        color: rgbHex(P.wallPlaster), roughness: 0.84, metalness: 0.0, normalScaleScalar: 0.60, envMapIntensity: 0.25
      });
      this.createMappedStandard('mat_wall_brick', 'plasterBrick', {
        color: rgbHex(P.wallBrick), roughness: 0.86, metalness: 0.0, normalScaleScalar: 0.85, envMapIntensity: 0.24
      });
      this.createMappedStandard('mat_canopy_red', 'linenCloth', {
        color: rgbHex(P.canopyRed), roughness: 0.86, metalness: 0.0, normalScaleScalar: 0.55, envMapIntensity: 0.22
      });
      this.createMappedStandard('mat_foliage_deep', 'leafBotanical', {
        color: rgbHex(P.foliageDeep), roughness: 0.68, metalness: 0.0, normalScaleScalar: 0.70, envMapIntensity: 0.35
      });
      this.createMappedStandard('mat_foliage_mid', 'leafBotanical', {
        color: rgbHex(P.foliageMid), roughness: 0.62, metalness: 0.0, normalScaleScalar: 0.70, envMapIntensity: 0.38
      });
      this.createMappedStandard('mat_foliage_sun', 'leafBotanical', {
        color: rgbHex(P.foliageSun), roughness: 0.58, metalness: 0.0, normalScaleScalar: 0.70, envMapIntensity: 0.42
      });
      this.createMappedStandard('mat_exterior_stone', 'plasterBrick', {
        color: rgbHex(P.buildingStone), roughness: 0.86, metalness: 0.0, normalScaleScalar: 0.55, envMapIntensity: 0.25
      });
      this.createMappedStandard('mat_exterior_roof', 'plasterBrick', {
        color: rgbHex(P.buildingRoof), roughness: 0.72, metalness: 0.05, normalScaleScalar: 0.50, envMapIntensity: 0.35
      });
      this.createMappedStandard('mat_pendant_lamp', 'glassSyrup', {
        color: 0xfff5e2,
        emissive: global.OKLCH.oklchHex(0.90, 0.08, 78),
        emissiveIntensity: 0.65,
        roughness: 0.22,
        metalness: 0.0,
        normalScaleScalar: 0.25,
        envMapIntensity: 0.8
      });
      this.createMappedStandard('mat_iron_railing', 'brushedMetal', {
        color: 0x2c3038, roughness: 0.42, metalness: 0.78, normalScaleScalar: 0.45, envMapIntensity: 0.85
      });

      // Dishes, glass, utensils (MeshPhysicalMaterial clearcoat contrast!)
      this.createMappedPhysical('mat_porcelain_plate', 'porcelain', {
        roughness: 0.15,
        metalness: 0.0,
        clearcoat: 0.88,
        clearcoatRoughness: 0.08,
        reflectivity: 0.9,
        normalScaleScalar: 0.45,
        envMapIntensity: 0.85
      });
      this.createMappedPhysical('mat_parfait_glass', 'glassSyrup', {
        color: 0xeef5fc,
        roughness: 0.06,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        normalScaleScalar: 0.50,
        transparent: true,
        opacity: 0.36,
        envMapIntensity: 1.55,
        depthWrite: false
      });
      this.createMappedPhysical('mat_cloche_glass', 'glassSyrup', {
        color: 0xf0f6fc,
        roughness: 0.06,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        normalScaleScalar: 0.42,
        transparent: true,
        opacity: 0.36,
        envMapIntensity: 1.55,
        depthWrite: false
      });
      this.createMappedStandard('mat_silver_metal', 'brushedMetal', {
        color: rgbHex(P.silverMetal), roughness: 0.15, metalness: 0.92, normalScaleScalar: 0.45, envMapIntensity: 1.35
      });
      this.createMappedStandard('mat_gold_bell', 'brushedMetal', {
        color: rgbHex(P.goldBell), roughness: 0.15, metalness: 0.92, normalScaleScalar: 0.48, envMapIntensity: 1.35
      });

      // Culinary bases & bridges (matte sponge/cream vs glossy fruit)
      this.createMappedStandard('mat_sponge_cake', 'spongePastry', {
        color: rgbHex(P.spongeGold), roughness: 0.88, metalness: 0.0, normalScaleScalar: 0.88, envMapIntensity: 0.22
      });
      this.createMappedStandard('mat_pizza_crust', 'spongePastry', {
        color: rgbHex(P.pizzaDough), roughness: 0.90, metalness: 0.0, normalScaleScalar: 0.92, envMapIntensity: 0.22
      });
      this.createMappedStandard('mat_tomato_sauce', 'whippedCream', {
        color: rgbHex(P.tomatoSauce), roughness: 0.34, metalness: 0.0, normalScaleScalar: 0.55, envMapIntensity: 0.55
      });
      this.createMappedStandard('mat_whipped_cream', 'whippedCream', {
        color: 0xfffcf4, roughness: 0.60, metalness: 0.0, normalScaleScalar: 0.68, envMapIntensity: 0.42
      });

      this.createMappedStandard('mat_bridge_cream', 'whippedCream', {
        color: 0xfffcf4, roughness: 0.58, metalness: 0.0, normalScaleScalar: 0.68, vertexColors: true, envMapIntensity: 0.42
      });
      this.createMappedStandard('mat_bridge_cheese', 'whippedCream', {
        color: rgbHex(P.mozzarella), roughness: 0.34, metalness: 0.0, normalScaleScalar: 0.58, vertexColors: true, envMapIntensity: 0.55
      });
      this.createMappedPhysical('mat_bridge_custard', 'glassSyrup', {
        color: rgbHex(P.custardBridge), roughness: 0.20, metalness: 0.0, clearcoat: 0.55, clearcoatRoughness: 0.14,
        normalScaleScalar: 0.45, vertexColors: true, envMapIntensity: 0.95
      });
      this.createMappedStandard('mat_bridge_sponge_strip', 'spongePastry', {
        color: rgbHex(P.spongeGold), roughness: 0.86, metalness: 0.0, normalScaleScalar: 0.78, envMapIntensity: 0.22
      });

      // Toppings: 4 ripeness grades of clearcoat Strawberries + dedicated botanical/wafer/savory maps!
      const sbGrades = [
        { id: 'mat_strawberry_0', col: P.strawberryRuby },
        { id: 'mat_strawberry_1', col: P.strawberryScarlet },
        { id: 'mat_strawberry_2', col: P.strawberryVermilion },
        { id: 'mat_strawberry_3', col: P.strawberryCoral }
      ];
      for (let g = 0; g < sbGrades.length; g++) {
        this.createMappedPhysical(sbGrades[g].id, 'strawberrySkin', {
          color: rgbHex(sbGrades[g].col),
          roughness: 0.20,
          metalness: 0.0,
          clearcoat: 0.62,
          clearcoatRoughness: 0.16,
          normalScaleScalar: 1.25,
          envMapIntensity: 0.95
        });
      }
      // Default alias mat_strawberry -> standard scarlet grade
      this.materials['mat_strawberry'] = this.materials['mat_strawberry_1'];

      this.createMappedStandard('mat_berry_calyx', 'leafBotanical', {
        color: rgbHex(P.strawberryLeaf), roughness: 0.48, metalness: 0.0, normalScaleScalar: 0.85, envMapIntensity: 0.45
      });
      this.createMappedStandard('mat_seed_pearl', 'chocoCookie', {
        color: 0xe8cf82, roughness: 0.34, metalness: 0.04, normalScaleScalar: 0.35, envMapIntensity: 0.70
      });
      this.createMappedPhysical('mat_chocolate', 'chocoCookie', {
        color: rgbHex(P.chocolateDark), roughness: 0.28, metalness: 0.02, clearcoat: 0.38, clearcoatRoughness: 0.22,
        normalScaleScalar: 0.55, envMapIntensity: 0.75
      });
      this.createMappedStandard('mat_butter_cookie', 'waferCookie', {
        color: 0xffffff, roughness: 0.88, metalness: 0.0, normalScaleScalar: 1.15, envMapIntensity: 0.22
      });
      this.createMappedStandard('mat_salami', 'chocoCookie', {
        color: rgbHex(P.salamiRuby), roughness: 0.40, metalness: 0.02, normalScaleScalar: 0.65, envMapIntensity: 0.55
      });
      this.createMappedPhysical('mat_cherry_tomato', 'savoryFruitSkin', {
        color: rgbHex(P.tomatoCherry), roughness: 0.18, metalness: 0.0, clearcoat: 0.68, clearcoatRoughness: 0.14,
        normalScaleScalar: 0.45, envMapIntensity: 0.95
      });
      this.createMappedStandard('mat_basil_leaf', 'leafBotanical', {
        color: rgbHex(P.basilEmerald), roughness: 0.44, metalness: 0.0, normalScaleScalar: 0.85, envMapIntensity: 0.48
      });
      this.createMappedStandard('mat_mushroom', 'spongePastry', {
        color: rgbHex(P.mushroomCap), roughness: 0.78, metalness: 0.0, normalScaleScalar: 0.65, envMapIntensity: 0.26
      });
      this.createMappedPhysical('mat_shrimp', 'savoryFruitSkin', {
        color: rgbHex(P.shrimpCoral), roughness: 0.28, metalness: 0.0, clearcoat: 0.45, clearcoatRoughness: 0.18,
        normalScaleScalar: 0.62, envMapIntensity: 0.80
      });
      this.createMappedPhysical('mat_melon', 'savoryFruitSkin', {
        color: rgbHex(P.melonGreen), roughness: 0.24, metalness: 0.0, clearcoat: 0.48, clearcoatRoughness: 0.18,
        normalScaleScalar: 0.58, envMapIntensity: 0.82
      });
      this.createMappedPhysical('mat_cherry_gloss', 'savoryFruitSkin', {
        color: rgbHex(P.cherryCrimson), roughness: 0.16, metalness: 0.0, clearcoat: 0.72, clearcoatRoughness: 0.12,
        normalScaleScalar: 0.35, envMapIntensity: 0.98
      });
      this.createMappedStandard('mat_banana', 'whippedCream', {
        color: rgbHex(P.bananaCream), roughness: 0.62, metalness: 0.0, normalScaleScalar: 0.48, envMapIntensity: 0.38
      });
      this.createMappedStandard('mat_macaron_rose', 'chocoCookie', {
        color: rgbHex(P.macaronRose), roughness: 0.46, metalness: 0.0, normalScaleScalar: 0.50, envMapIntensity: 0.48
      });
      this.createMappedStandard('mat_macaron_pistachio', 'chocoCookie', {
        color: rgbHex(P.macaronPistachio), roughness: 0.46, metalness: 0.0, normalScaleScalar: 0.50, envMapIntensity: 0.48
      });
      this.createMappedStandard('mat_icecream_berry', 'whippedCream', {
        color: rgbHex(P.iceCreamBerry), roughness: 0.64, metalness: 0.0, normalScaleScalar: 0.68, envMapIntensity: 0.36
      });
      this.createMappedStandard('mat_icecream_vanilla', 'whippedCream', {
        color: rgbHex(P.iceCreamVanilla), roughness: 0.64, metalness: 0.0, normalScaleScalar: 0.68, envMapIntensity: 0.36
      });

      // Friend character materials (dedicated characterSkin & characterHair!)
      this.createMappedStandard('mat_friend_skin', 'characterSkin', {
        color: rgbHex(P.friendSkin), roughness: 0.58, metalness: 0.0, normalScaleScalar: 0.30, envMapIntensity: 0.35
      });
      this.createMappedStandard('mat_friend_cheek', 'characterSkin', {
        color: rgbHex(P.friendCheek), roughness: 0.56, metalness: 0.0, normalScaleScalar: 0.25, envMapIntensity: 0.35
      });
      this.createMappedStandard('mat_friend_collar', 'linenCloth', {
        color: rgbHex(P.friendCollar), roughness: 0.84, metalness: 0.0, normalScaleScalar: 0.55, envMapIntensity: 0.24
      });
      this.createMappedStandard('mat_friend_apron', 'linenCloth', {
        color: rgbHex(P.friendApron), roughness: 0.84, metalness: 0.0, normalScaleScalar: 0.62, envMapIntensity: 0.24
      });
      this.createMappedStandard('mat_friend_beret', 'linenCloth', {
        color: rgbHex(P.friendBeret), roughness: 0.86, metalness: 0.0, normalScaleScalar: 0.68, envMapIntensity: 0.22
      });
      this.createMappedStandard('mat_friend_hair', 'characterHair', {
        color: rgbHex(P.friendHair), roughness: 0.52, metalness: 0.02, normalScaleScalar: 0.75, envMapIntensity: 0.48
      });
      this.createMappedPhysical('mat_friend_eye', 'characterSkin', {
        color: 0x221830, roughness: 0.12, metalness: 0.04, clearcoat: 0.9, clearcoatRoughness: 0.06,
        normalScaleScalar: 0.15, envMapIntensity: 1.0
      });

      // Interactive visual ring indicator (subtle gold halo, opacity 0.55)
      this.createMappedStandard('mat_hint_ring', 'glassSyrup', {
        color: 0xffe28a, emissive: 0xd99b26, emissiveIntensity: 0.48,
        roughness: 0.20, metalness: 0.25, normalScaleScalar: 0.25, transparent: true, opacity: 0.55, depthWrite: false
      });

      // Sky & Contact AO projection materials
      this.materials['mat_sky_dome'] = {
        material: new THREE.MeshBasicMaterial({ map: this.skyGradientTex, side: THREE.BackSide, fog: false }),
        setKey: 'skyGradient'
      };
      this.materials['mat_sky_dome'].material.name = 'mat_sky_dome';

      this.materials['mat_contact_ao'] = {
        material: new THREE.MeshBasicMaterial({
          map: this.contactShadowTex,
          transparent: true,
          opacity: 0.88,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2
        }),
        setKey: 'contactShadowAO'
      };
      this.materials['mat_contact_ao'].material.name = 'mat_contact_ao';
    },

    get: function (id) {
      return this.materials[id].material;
    },

    createContactDisc: function (radius) {
      const geo = new THREE.CircleGeometry(radius, 36);
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, this.get('mat_contact_ao'));
      mesh.renderOrder = 1;
      return mesh;
    }
  };

  global.Textures = {
    MaterialRegistry: MaterialRegistry,
    makeCanvas: makeCanvas,
    generateNormalCanvasFromHeight: generateNormalCanvasFromHeight,
    STRAWBERRY_SEED_COUNT: STRAWBERRY_SEED_COUNT,
    STRAWBERRY_SEEDS_UV: STRAWBERRY_SEEDS_UV
  };
})(window);
