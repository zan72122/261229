// src/textures.js
// Runtime Canvas2D procedural texture synthesis (11 distinct material families, >=512x512, floor/table/cloth 1024x1024)
// Generates matched map, bumpMap, and roughnessMap from shared height/feature synthesis + central MaterialRegistry.
(function (global) {
  'use strict';

  const P = global.OKLCH.PALETTE;

  // Deterministic fast hash LUT (4096 entries) so 512x512 & 1024x1024 synthesis runs in <90ms total
  const HASH_SIZE = 4096;
  const HASH_LUT = new Float32Array(HASH_SIZE);
  (function initLut() {
    let seed = 133742;
    for (let i = 0; i < HASH_SIZE; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      HASH_LUT[i] = (seed & 0xffff) / 65535;
    }
  })();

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

  // Converts a synthesized height canvas + color canvas into { map, bumpMap, roughnessMap, colorCanvas }
  function buildMapsFromHeightAndColor(colorCanvas, heightCanvas, roughBias, roughContrast, repX, repY) {
    const size = heightCanvas.width;
    const roughCanvas = makeCanvas(size);
    const hCtx = heightCanvas.getContext('2d');
    const rCtx = roughCanvas.getContext('2d');
    const hData = hCtx.getImageData(0, 0, size, size).data;
    const rImg = rCtx.createImageData(size, size);
    const rData = rImg.data;

    for (let i = 0; i < hData.length; i += 4) {
      const hNorm = hData[i] / 255;
      // Deeper crevices are rougher; raised polished peaks are smoother (or modulated by contrast)
      const rVal = Math.max(12, Math.min(248, Math.round((roughBias + (0.5 - hNorm) * roughContrast) * 255)));
      rData[i] = rVal;
      rData[i + 1] = rVal;
      rData[i + 2] = rVal;
      rData[i + 3] = 255;
    }
    rCtx.putImageData(rImg, 0, 0);

    return {
      colorCanvas: colorCanvas,
      heightCanvas: heightCanvas,
      roughCanvas: roughCanvas,
      map: wrapTexture(colorCanvas, repX, repY, true),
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

    // Synthesize 256x256 seamless grain buffer and scale smoothly + crisp plank & fiber strokes at 1024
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
        const fine = noise2D(x * 0.35, y * 0.06);
        const t = Math.max(0, Math.min(1, ring * 0.68 + fine * 0.32));

        const r = P.oakDark.r + (P.oakLight.r - P.oakDark.r) * t;
        const g = P.oakDark.g + (P.oakLight.g - P.oakDark.g) * t;
        const b = P.oakDark.b + (P.oakLight.b - P.oakDark.b) * t;
        cImg.data[idx] = r;
        cImg.data[idx + 1] = g;
        cImg.data[idx + 2] = b;
        cImg.data[idx + 3] = 255;

        const hv = Math.round(95 + t * 135);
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

    // High-res 1024px plank seams and wood pore strokes
    const plankW = size / 4;
    for (let p = 0; p < 4; p++) {
      const px = p * plankW;
      cCtx.fillStyle = 'rgba(42, 24, 14, 0.55)';
      cCtx.fillRect(px, 0, 4, size);
      hCtx.fillStyle = 'rgb(30,30,30)';
      hCtx.fillRect(px, 0, 5, size);
    }
    cCtx.strokeStyle = 'rgba(58, 34, 18, 0.16)';
    hCtx.strokeStyle = 'rgba(70, 70, 70, 0.25)';
    cCtx.lineWidth = 1.4;
    hCtx.lineWidth = 1.4;
    for (let i = 0; i < 180; i++) {
      const sx = ((i * 97) % size);
      const sy = ((i * 151) % size);
      const len = 60 + (i % 7) * 24;
      cCtx.beginPath();
      cCtx.moveTo(sx, sy);
      cCtx.bezierCurveTo(sx + 4, sy + len * 0.3, sx - 4, sy + len * 0.7, sx + 1, sy + len);
      cCtx.stroke();
      hCtx.beginPath();
      hCtx.moveTo(sx, sy);
      hCtx.lineTo(sx + 1, sy + len);
      hCtx.stroke();
    }

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.52, 0.32, 1, 1);
  }

  // 2. Patisserie Checkerboard Terracotta & Limestone Floor (1024x1024)
  function generatePatisserieFloorTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    const cells = 4;
    const cell = size / cells;
    for (let gy = 0; gy < cells; gy++) {
      for (let gx = 0; gx < cells; gx++) {
        const isTerra = (gx + gy) % 2 === 0;
        const base = isTerra ? P.floorTerra : P.floorLimestone;
        cCtx.fillStyle = 'rgb(' + base.r + ',' + base.g + ',' + base.b + ')';
        cCtx.fillRect(gx * cell, gy * cell, cell, cell);
        hCtx.fillStyle = isTerra ? 'rgb(185,185,185)' : 'rgb(205,205,205)';
        hCtx.fillRect(gx * cell, gy * cell, cell, cell);

        // Stone mottling
        for (let s = 0; s < 48; s++) {
          const rx = gx * cell + ((s * 53 + gx * 31) % (cell - 16)) + 8;
          const ry = gy * cell + ((s * 79 + gy * 47) % (cell - 16)) + 8;
          const rad = 10 + (s % 5) * 9;
          cCtx.fillStyle = (s % 2 === 0) ? 'rgba(255,245,230,0.08)' : 'rgba(40,28,45,0.07)';
          cCtx.beginPath();
          cCtx.arc(rx, ry, rad, 0, Math.PI * 2);
          cCtx.fill();
          hCtx.fillStyle = (s % 2 === 0) ? 'rgba(230,230,230,0.14)' : 'rgba(130,130,130,0.14)';
          hCtx.beginPath();
          hCtx.arc(rx, ry, rad, 0, Math.PI * 2);
          hCtx.fill();
        }
        // Grout joint
        cCtx.strokeStyle = 'rgba(65, 52, 68, 0.72)';
        cCtx.lineWidth = 7;
        cCtx.strokeRect(gx * cell + 3.5, gy * cell + 3.5, cell - 7, cell - 7);
        hCtx.strokeStyle = 'rgb(45,45,45)';
        hCtx.lineWidth = 8;
        hCtx.strokeRect(gx * cell + 4, gy * cell + 4, cell - 8, cell - 8);
      }
    }
    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.44, 0.36, 5, 5);
  }

  // 3. Woven Linen Tablecloth (1024x1024)
  function generateLinenClothTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    cCtx.fillStyle = 'rgb(' + P.linenBase.r + ',' + P.linenBase.g + ',' + P.linenBase.b + ')';
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = 'rgb(145,145,145)';
    hCtx.fillRect(0, 0, size, size);

    // Soft bistro berry woven border check bands
    const band = size / 8;
    cCtx.fillStyle = 'rgba(' + P.linenStripe.r + ',' + P.linenStripe.g + ',' + P.linenStripe.b + ', 0.20)';
    for (let i = 0; i < 8; i += 2) {
      cCtx.fillRect(i * band, 0, band * 0.48, size);
      cCtx.fillRect(0, i * band, size, band * 0.48);
    }

    // Crisp warp & weft linen threads
    const step = 8;
    for (let i = 0; i < size; i += step) {
      cCtx.fillStyle = (i % 16 === 0) ? 'rgba(255,252,245,0.22)' : 'rgba(120,98,88,0.10)';
      cCtx.fillRect(i, 0, 3, size);
      cCtx.fillRect(0, i, size, 3);

      hCtx.fillStyle = (i % 16 === 0) ? 'rgba(225,225,225,0.45)' : 'rgba(90,90,90,0.35)';
      hCtx.fillRect(i, 0, 3, size);
      hCtx.fillRect(0, i + 4, size, 3);
    }
    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.86, 0.22, 2, 2);
  }

  // 4. Glazed Porcelain Ceramic Plate (512x512)
  function generatePorcelainTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    const cx = size / 2;
    const cy = size / 2;
    const grad = cCtx.createRadialGradient(cx, cy, size * 0.08, cx, cy, size * 0.5);
    grad.addColorStop(0, 'rgb(' + P.porcelainBase.r + ',' + P.porcelainBase.g + ',' + P.porcelainBase.b + ')');
    grad.addColorStop(0.84, 'rgb(228, 226, 232)');
    grad.addColorStop(0.91, 'rgb(' + P.porcelainRim.r + ',' + P.porcelainRim.g + ',' + P.porcelainRim.b + ')');
    grad.addColorStop(1.0, 'rgb(236, 234, 238)');
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, 0, size, size);

    const hGrad = hCtx.createRadialGradient(cx, cy, size * 0.1, cx, cy, size * 0.5);
    hGrad.addColorStop(0, 'rgb(150,150,150)');
    hGrad.addColorStop(0.80, 'rgb(155,155,155)');
    hGrad.addColorStop(0.88, 'rgb(220,220,220)');
    hGrad.addColorStop(1.0, 'rgb(195,195,195)');
    hCtx.fillStyle = hGrad;
    hCtx.fillRect(0, 0, size, size);

    // Subtle kiln mineral speckles & lathe concentric glaze rings
    cCtx.strokeStyle = 'rgba(130, 145, 185, 0.28)';
    cCtx.lineWidth = 3;
    cCtx.beginPath();
    cCtx.arc(cx, cy, size * 0.43, 0, Math.PI * 2);
    cCtx.stroke();

    for (let i = 0; i < 220; i++) {
      const x = (i * 89) % size;
      const y = (i * 137) % size;
      cCtx.fillStyle = 'rgba(145, 138, 152, 0.14)';
      cCtx.fillRect(x, y, 2, 2);
    }

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.20, 0.14, 1, 1);
  }

  // 5. Sponge Cake & Baked Pizza Dough Crust (512x512)
  function generateSpongePastryTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    cCtx.fillStyle = 'rgb(' + P.spongeGold.r + ',' + P.spongeGold.g + ',' + P.spongeGold.b + ')';
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = 'rgb(185,185,185)';
    hCtx.fillRect(0, 0, size, size);

    // Airy crumb pockets & toasted crust blisters
    for (let i = 0; i < 720; i++) {
      const x = (i * 73 + 19) % size;
      const y = (i * 127 + 41) % size;
      const r = 2 + (i % 6) * 1.8;
      const dark = i % 3 === 0;
      cCtx.fillStyle = dark
        ? 'rgba(' + P.spongeCrust.r + ',' + P.spongeCrust.g + ',' + P.spongeCrust.b + ', 0.45)'
        : 'rgba(252, 232, 178, 0.36)';
      cCtx.beginPath();
      cCtx.arc(x, y, r, 0, Math.PI * 2);
      cCtx.fill();

      hCtx.fillStyle = dark ? 'rgb(75,75,75)' : 'rgb(225,225,225)';
      hCtx.beginPath();
      hCtx.arc(x, y, r, 0, Math.PI * 2);
      hCtx.fill();
    }
    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.82, 0.25, 2, 2);
  }

  // 6. Whipped Cream, Melted Mozzarella & Custard Ridges (512x512)
  function generateWhippedCreamTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    cCtx.fillStyle = 'rgb(' + P.whippedCream.r + ',' + P.whippedCream.g + ',' + P.whippedCream.b + ')';
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = 'rgb(165,165,165)';
    hCtx.fillRect(0, 0, size, size);

    // Silky piped star-nozzle ridges & spatulated swirls
    for (let i = 0; i < 36; i++) {
      const y = (i / 36) * size;
      const g = cCtx.createLinearGradient(0, y, 0, y + size / 36);
      g.addColorStop(0, 'rgba(255,253,248,0.45)');
      g.addColorStop(0.5, 'rgba(214,205,222,0.22)');
      g.addColorStop(1, 'rgba(255,253,248,0.45)');
      cCtx.fillStyle = g;
      cCtx.fillRect(0, y, size, size / 36);

      const hg = hCtx.createLinearGradient(0, y, 0, y + size / 36);
      hg.addColorStop(0, 'rgb(225,225,225)');
      hg.addColorStop(0.5, 'rgb(105,105,105)');
      hg.addColorStop(1, 'rgb(225,225,225)');
      hCtx.fillStyle = hg;
      hCtx.fillRect(0, y, size, size / 36);
    }
    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.46, 0.24, 1, 1);
  }

  // 7. Berry & Fruit Dimpled Gloss Skin (512x512)
  function generateFruitBerryTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    // Neutral high-luminance carrier so material.color tints cleanly to strawberry/melon/tomato/leaf while keeping real albedo contrast!
    cCtx.fillStyle = 'rgb(232, 224, 224)';
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = 'rgb(195, 195, 195)';
    hCtx.fillRect(0, 0, size, size);

    const rows = 14;
    const cols = 14;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = ((c + (r % 2) * 0.5) / cols) * size;
        const cy = ((r + 0.5) / rows) * size;
        // Dimple pit + bright seed highlight
        const dg = cCtx.createRadialGradient(cx, cy, 1, cx, cy, 12);
        dg.addColorStop(0, 'rgb(252, 236, 175)');
        dg.addColorStop(0.28, 'rgb(168, 145, 152)');
        dg.addColorStop(1, 'rgba(232, 224, 224, 0)');
        cCtx.fillStyle = dg;
        cCtx.beginPath();
        cCtx.arc(cx, cy, 12, 0, Math.PI * 2);
        cCtx.fill();

        const hg = hCtx.createRadialGradient(cx, cy, 1, cx, cy, 12);
        hg.addColorStop(0, 'rgb(245,245,245)');
        hg.addColorStop(0.35, 'rgb(70,70,70)');
        hg.addColorStop(1, 'rgba(195,195,195,0)');
        hCtx.fillStyle = hg;
        hCtx.beginPath();
        hCtx.arc(cx, cy, 12, 0, Math.PI * 2);
        hCtx.fill();
      }
    }
    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.28, 0.24, 1, 1);
  }

  // 8. Tempered Chocolate, Butter Cookie, Wafer & Savory Topping Grain (512x512)
  function generateChocoCookieTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    cCtx.fillStyle = 'rgb(225, 216, 206)';
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = 'rgb(165, 165, 165)';
    hCtx.fillRect(0, 0, size, size);

    // Embossed pastry crosshatch & cocoa crystal flecks
    cCtx.strokeStyle = 'rgba(140, 120, 108, 0.30)';
    hCtx.strokeStyle = 'rgba(95, 95, 95, 0.48)';
    cCtx.lineWidth = 3;
    hCtx.lineWidth = 4;
    const step = 32;
    for (let i = -size; i < size * 2; i += step) {
      cCtx.beginPath();
      cCtx.moveTo(i, 0);
      cCtx.lineTo(i + size, size);
      cCtx.stroke();
      cCtx.beginPath();
      cCtx.moveTo(i + size, 0);
      cCtx.lineTo(i, size);
      cCtx.stroke();

      hCtx.beginPath();
      hCtx.moveTo(i, 0);
      hCtx.lineTo(i + size, size);
      hCtx.stroke();
      hCtx.beginPath();
      hCtx.moveTo(i + size, 0);
      hCtx.lineTo(i, size);
      hCtx.stroke();
    }

    for (let i = 0; i < 420; i++) {
      const x = (i * 67) % size;
      const y = (i * 113) % size;
      const r = 2 + (i % 4) * 1.5;
      cCtx.fillStyle = (i % 2 === 0) ? 'rgba(255,248,238,0.28)' : 'rgba(110,90,82,0.24)';
      cCtx.beginPath();
      cCtx.arc(x, y, r, 0, Math.PI * 2);
      cCtx.fill();
    }
    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.45, 0.28, 1, 1);
  }

  // 9. Brushed Silver & Brass Metal (512x512)
  function generateBrushedMetalTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    cCtx.fillStyle = 'rgb(228, 232, 238)';
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = 'rgb(165, 165, 165)';
    hCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 380; i++) {
      const y = (i / 380) * size;
      const lum = 205 + ((i * 37) % 45);
      cCtx.fillStyle = 'rgba(' + lum + ',' + (lum + 2) + ',' + (lum + 5) + ', 0.45)';
      cCtx.fillRect(0, y, size, 1.8);
      hCtx.fillStyle = 'rgb(' + (135 + ((i * 29) % 70)) + ',' + (135 + ((i * 29) % 70)) + ',' + (135 + ((i * 29) % 70)) + ')';
      hCtx.fillRect(0, y, size, 1.5);
    }
    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.19, 0.15, 1, 1);
  }

  // 10. Patisserie Warm Plaster & Brick Wall / Matte Woven Fabric (512x512)
  function generatePlasterBrickTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    cCtx.fillStyle = 'rgb(228, 218, 206)';
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = 'rgb(175, 175, 175)';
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
        const shade = 208 + ((r * 17 + c * 31) & 31);
        cCtx.fillStyle = 'rgb(' + shade + ',' + (shade - 10) + ',' + (shade - 18) + ')';
        cCtx.fillRect(bx + 4, by + 4, bw - 8, bh - 8);
        hCtx.fillStyle = 'rgb(205, 205, 205)';
        hCtx.fillRect(bx + 4, by + 4, bw - 8, bh - 8);
      }
    }
    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.78, 0.24, 2, 2);
  }

  // 11. Fluted Parfait Glass & Glossy Syrup Ripple (512x512)
  function generateGlassSyrupTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d');
    const hCtx = hCanvas.getContext('2d');

    cCtx.fillStyle = 'rgb(242, 246, 252)';
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = 'rgb(175, 175, 175)';
    hCtx.fillRect(0, 0, size, size);

    // Fluted vertical glass facets & subtle caustic ripples
    const flutes = 16;
    const fw = size / flutes;
    for (let i = 0; i < flutes; i++) {
      const x = i * fw;
      const g = cCtx.createLinearGradient(x, 0, x + fw, 0);
      g.addColorStop(0, 'rgba(205, 220, 245, 0.35)');
      g.addColorStop(0.5, 'rgba(255, 255, 255, 0.55)');
      g.addColorStop(1, 'rgba(205, 220, 245, 0.35)');
      cCtx.fillStyle = g;
      cCtx.fillRect(x, 0, fw, size);

      const hg = hCtx.createLinearGradient(x, 0, x + fw, 0);
      hg.addColorStop(0, 'rgb(120,120,120)');
      hg.addColorStop(0.5, 'rgb(235,235,235)');
      hg.addColorStop(1, 'rgb(120,120,120)');
      hCtx.fillStyle = hg;
      hCtx.fillRect(x, 0, fw, size);
    }
    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.11, 0.10, 1, 1);
  }

  // Dark Blue-Violet Contact AO radial shadow texture (256x256)
  function createContactShadowTexture() {
    const size = 256;
    const canvas = makeCanvas(size);
    const ctx = canvas.getContext('2d');
    const c = size / 2;
    const sv = global.OKLCH.oklchToRGB(0.22, 0.105, 286); // Dark blue-violet AO
    const grad = ctx.createRadialGradient(c, c, size * 0.04, c, c, size * 0.49);
    grad.addColorStop(0.0, 'rgba(' + sv.r + ',' + sv.g + ',' + sv.b + ', 0.62)');
    grad.addColorStop(0.45, 'rgba(' + sv.r + ',' + sv.g + ',' + sv.b + ', 0.32)');
    grad.addColorStop(0.78, 'rgba(' + sv.r + ',' + sv.g + ',' + sv.b + ', 0.09)');
    grad.addColorStop(1.0, 'rgba(' + sv.r + ',' + sv.g + ',' + sv.b + ', 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // Patisserie Atrium Sky Dome vertical gradient texture (512x512)
  function createSkyGradientTexture() {
    const size = 512;
    const canvas = makeCanvas(size);
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0.0, global.OKLCH.oklchCss(0.54, 0.095, 252)); // Upper cool blue sky
    grad.addColorStop(0.42, global.OKLCH.oklchCss(0.76, 0.062, 232));
    grad.addColorStop(0.68, global.OKLCH.oklchCss(0.83, 0.065, 68));  // Warm horizon sunlight
    grad.addColorStop(1.0, global.OKLCH.oklchCss(0.48, 0.075, 282));  // Lower blue-violet ground bounce
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // Central Material Registry guaranteeing map + bumpMap + roughnessMap on every physical/standard material
  const MaterialRegistry = {
    sets: {},
    materials: {},

    initAll: function () {
      this.sets.oakWood = generateOakWoodTexture(1024);
      this.sets.patisserieFloor = generatePatisserieFloorTexture(1024);
      this.sets.linenCloth = generateLinenClothTexture(1024);
      this.sets.porcelain = generatePorcelainTexture(512);
      this.sets.spongePastry = generateSpongePastryTexture(512);
      this.sets.whippedCream = generateWhippedCreamTexture(512);
      this.sets.fruitBerry = generateFruitBerryTexture(512);
      this.sets.chocoCookie = generateChocoCookieTexture(512);
      this.sets.brushedMetal = generateBrushedMetalTexture(512);
      this.sets.plasterBrick = generatePlasterBrickTexture(512);
      this.sets.glassSyrup = generateGlassSyrupTexture(512);
      this.contactShadowTex = createContactShadowTexture();
      this.skyGradientTex = createSkyGradientTexture();

      this._buildCoreMaterials();
      return this;
    },

    createMappedStandard: function (id, setKey, opts) {
      const set = this.sets[setKey];
      const params = Object.assign({
        map: set.map,
        bumpMap: set.bumpMap,
        bumpScale: 0.018,
        roughnessMap: set.roughnessMap,
        roughness: 0.5,
        metalness: 0.02
      }, opts || {});
      const mat = new THREE.MeshStandardMaterial(params);
      mat.name = id;
      this.materials[id] = { material: mat, setKey: setKey };
      return mat;
    },

    _buildCoreMaterials: function () {
      const rgbHex = (c) => (c.r << 16) | (c.g << 8) | c.b;

      // Environment & furniture
      this.createMappedStandard('mat_oak_table', 'oakWood', { roughness: 0.48, metalness: 0.03, bumpScale: 0.022 });
      this.createMappedStandard('mat_patisserie_floor', 'patisserieFloor', { roughness: 0.45, metalness: 0.04, bumpScale: 0.025 });
      this.createMappedStandard('mat_linen_cloth', 'linenCloth', { roughness: 0.88, metalness: 0.0, bumpScale: 0.016 });
      this.createMappedStandard('mat_wall_plaster', 'plasterBrick', { color: rgbHex(P.wallPlaster), roughness: 0.82, metalness: 0.0, bumpScale: 0.028 });
      this.createMappedStandard('mat_wall_brick', 'plasterBrick', { color: rgbHex(P.wallBrick), roughness: 0.85, metalness: 0.0, bumpScale: 0.035 });

      // Dishes, glass, utensils
      this.createMappedStandard('mat_porcelain_plate', 'porcelain', { roughness: 0.18, metalness: 0.05, bumpScale: 0.008, envMapIntensity: 1.15 });
      this.createMappedStandard('mat_parfait_glass', 'glassSyrup', {
        color: 0xeaf3ff, roughness: 0.08, metalness: 0.10, bumpScale: 0.010,
        transparent: true, opacity: 0.46, envMapIntensity: 1.45, depthWrite: false
      });
      this.createMappedStandard('mat_cloche_glass', 'glassSyrup', {
        color: 0xeef6ff, roughness: 0.07, metalness: 0.12, bumpScale: 0.008,
        transparent: true, opacity: 0.42, envMapIntensity: 1.5, depthWrite: false
      });
      this.createMappedStandard('mat_silver_metal', 'brushedMetal', {
        color: rgbHex(P.silverMetal), roughness: 0.18, metalness: 0.88, bumpScale: 0.010, envMapIntensity: 1.4
      });
      this.createMappedStandard('mat_gold_bell', 'brushedMetal', {
        color: rgbHex(P.goldBell), roughness: 0.20, metalness: 0.86, bumpScale: 0.012, envMapIntensity: 1.45
      });

      // Culinary bases & bridges (vertexColors enabled on bridge materials for 3-stage radiosity bleed!)
      this.createMappedStandard('mat_sponge_cake', 'spongePastry', { color: rgbHex(P.spongeGold), roughness: 0.84, metalness: 0.0, bumpScale: 0.032 });
      this.createMappedStandard('mat_pizza_crust', 'spongePastry', { color: rgbHex(P.pizzaDough), roughness: 0.86, metalness: 0.0, bumpScale: 0.034 });
      this.createMappedStandard('mat_tomato_sauce', 'whippedCream', { color: rgbHex(P.tomatoSauce), roughness: 0.36, metalness: 0.02, bumpScale: 0.018 });
      this.createMappedStandard('mat_whipped_cream', 'whippedCream', { color: 0xffffff, roughness: 0.56, metalness: 0.01, bumpScale: 0.022 });

      this.createMappedStandard('mat_bridge_cream', 'whippedCream', {
        color: 0xffffff, roughness: 0.50, metalness: 0.01, bumpScale: 0.024, vertexColors: true
      });
      this.createMappedStandard('mat_bridge_cheese', 'whippedCream', {
        color: rgbHex(P.mozzarella), roughness: 0.34, metalness: 0.02, bumpScale: 0.020, vertexColors: true
      });
      this.createMappedStandard('mat_bridge_custard', 'glassSyrup', {
        color: rgbHex(P.custardBridge), roughness: 0.22, metalness: 0.04, bumpScale: 0.016, vertexColors: true, envMapIntensity: 1.25
      });
      this.createMappedStandard('mat_bridge_sponge_strip', 'spongePastry', {
        color: rgbHex(P.spongeGold), roughness: 0.80, metalness: 0.0, bumpScale: 0.026
      });

      // Toppings
      this.createMappedStandard('mat_strawberry', 'fruitBerry', { color: rgbHex(P.strawberry), roughness: 0.25, metalness: 0.03, bumpScale: 0.026, envMapIntensity: 1.2 });
      this.createMappedStandard('mat_berry_calyx', 'fruitBerry', { color: rgbHex(P.strawberryLeaf), roughness: 0.52, metalness: 0.0, bumpScale: 0.018 });
      this.createMappedStandard('mat_seed_pearl', 'chocoCookie', { color: 0xf7e6a4, roughness: 0.36, metalness: 0.05, bumpScale: 0.010 });
      this.createMappedStandard('mat_chocolate', 'chocoCookie', { color: rgbHex(P.chocolateDark), roughness: 0.34, metalness: 0.05, bumpScale: 0.020 });
      this.createMappedStandard('mat_butter_cookie', 'chocoCookie', { color: rgbHex(P.cookieButter), roughness: 0.76, metalness: 0.0, bumpScale: 0.028 });
      this.createMappedStandard('mat_salami', 'chocoCookie', { color: rgbHex(P.salamiRuby), roughness: 0.44, metalness: 0.02, bumpScale: 0.022 });
      this.createMappedStandard('mat_cherry_tomato', 'fruitBerry', { color: rgbHex(P.tomatoCherry), roughness: 0.18, metalness: 0.04, bumpScale: 0.014, envMapIntensity: 1.3 });
      this.createMappedStandard('mat_basil_leaf', 'fruitBerry', { color: rgbHex(P.basilEmerald), roughness: 0.46, metalness: 0.01, bumpScale: 0.020 });
      this.createMappedStandard('mat_mushroom', 'spongePastry', { color: rgbHex(P.mushroomCap), roughness: 0.72, metalness: 0.0, bumpScale: 0.022 });
      this.createMappedStandard('mat_shrimp', 'fruitBerry', { color: rgbHex(P.shrimpCoral), roughness: 0.32, metalness: 0.03, bumpScale: 0.020 });
      this.createMappedStandard('mat_melon', 'fruitBerry', { color: rgbHex(P.melonGreen), roughness: 0.28, metalness: 0.02, bumpScale: 0.022 });
      this.createMappedStandard('mat_cherry_gloss', 'glassSyrup', { color: rgbHex(P.cherryCrimson), roughness: 0.12, metalness: 0.06, bumpScale: 0.008, envMapIntensity: 1.4 });
      this.createMappedStandard('mat_banana', 'whippedCream', { color: rgbHex(P.bananaCream), roughness: 0.58, metalness: 0.0, bumpScale: 0.018 });
      this.createMappedStandard('mat_macaron_rose', 'chocoCookie', { color: rgbHex(P.macaronRose), roughness: 0.48, metalness: 0.02, bumpScale: 0.018 });
      this.createMappedStandard('mat_macaron_pistachio', 'chocoCookie', { color: rgbHex(P.macaronPistachio), roughness: 0.48, metalness: 0.02, bumpScale: 0.018 });
      this.createMappedStandard('mat_icecream_berry', 'whippedCream', { color: rgbHex(P.iceCreamBerry), roughness: 0.62, metalness: 0.0, bumpScale: 0.026 });
      this.createMappedStandard('mat_icecream_vanilla', 'whippedCream', { color: rgbHex(P.iceCreamVanilla), roughness: 0.62, metalness: 0.0, bumpScale: 0.026 });

      // Friend character materials (all procedural mapped!)
      this.createMappedStandard('mat_friend_skin', 'porcelain', { color: rgbHex(P.friendSkin), roughness: 0.64, metalness: 0.0, bumpScale: 0.006 });
      this.createMappedStandard('mat_friend_cheek', 'porcelain', { color: rgbHex(P.friendCheek), roughness: 0.60, metalness: 0.0, bumpScale: 0.005 });
      this.createMappedStandard('mat_friend_apron', 'linenCloth', { color: rgbHex(P.friendApron), roughness: 0.82, metalness: 0.0, bumpScale: 0.016 });
      this.createMappedStandard('mat_friend_beret', 'linenCloth', { color: rgbHex(P.friendBeret), roughness: 0.84, metalness: 0.0, bumpScale: 0.018 });
      this.createMappedStandard('mat_friend_hair', 'oakWood', { color: rgbHex(P.friendHair), roughness: 0.68, metalness: 0.02, bumpScale: 0.014 });
      this.createMappedStandard('mat_friend_eye', 'porcelain', { color: 0x231934, roughness: 0.14, metalness: 0.08, bumpScale: 0.004 });

      // Interactive visual ring indicator (mapped!)
      this.createMappedStandard('mat_hint_ring', 'glassSyrup', {
        color: 0xffe28a, emissive: 0xd99b26, emissiveIntensity: 0.55,
        roughness: 0.18, metalness: 0.25, bumpScale: 0.008, transparent: true, opacity: 0.82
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
          opacity: 0.85,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2
        }),
        setKey: 'contactShadowAO'
      };
      this.materials['mat_contact_ao'].material.name = 'mat_contact_ao';
    },

    get: function (id) {
      return this.materials[id].material;
    },

    createContactDisc: function (radius) {
      const geo = new THREE.CircleGeometry(radius, 28);
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, this.get('mat_contact_ao'));
      mesh.renderOrder = 1;
      return mesh;
    }
  };

  global.Textures = {
    MaterialRegistry: MaterialRegistry,
    makeCanvas: makeCanvas
  };
})(window);
