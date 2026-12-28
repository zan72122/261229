/**
 * Runtime Canvas 2D Procedural Texture & Material Registry (Ultra-Fast Uint32 + Incremental Filigree)
 * - 8 distinct procedural material texture generators (Ground 1024x1024; 7 materials at 512x512)
 * - Every set generates synchronized map (sRGB), bumpMap, and roughnessMap from the same procedural draw
 * - Incremental O(1) progressive castle texture micro-detail enrichment as castleDetailLevel increases (0 -> N)
 * - Includes radial gradient contact shadow (AO) generator
 */
(function (global) {
  'use strict';

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  /**
   * Fast Uint32Array derivation of synchronized bumpMap & roughnessMap from colorCanvas + heightOverlayCanvas.
   */
  function deriveBumpAndRoughness(colorCanvas, heightOverlayCanvas, baseRough, roughContrast, invertRough) {
    var w = colorCanvas.width;
    var h = colorCanvas.height;
    var cCtx = colorCanvas.getContext('2d');
    var src = cCtx.getImageData(0, 0, w, h).data;
    var hData = heightOverlayCanvas ? heightOverlayCanvas.getContext('2d').getImageData(0, 0, w, h).data : null;

    var bumpCanvas = makeCanvas(w, h);
    var roughCanvas = makeCanvas(w, h);
    var bCtx = bumpCanvas.getContext('2d');
    var rCtx = roughCanvas.getContext('2d');
    var bImg = bCtx.createImageData(w, h);
    var rImg = rCtx.createImageData(w, h);
    var b32 = new Uint32Array(bImg.data.buffer);
    var r32 = new Uint32Array(rImg.data.buffer);

    var baseR255 = baseRough * 255;
    var contrast255 = roughContrast * 255;
    var n = w * h;

    for (var p = 0; p < n; p++) {
      var idx = p << 2;
      var lum = (src[idx] * 77 + src[idx + 1] * 150 + src[idx + 2] * 29) >> 8; // 0..255
      var hVal = hData ? hData[idx] : lum;
      var bByte = (lum * 115 + hVal * 141) >> 8;
      if (bByte < 0) bByte = 0;
      else if (bByte > 255) bByte = 255;

      var rNorm = invertRough ? (255 - bByte) : bByte;
      var rByte = (baseR255 + ((rNorm - 128) * contrast255) / 255) | 0;
      if (rByte < 12) rByte = 12;
      else if (rByte > 250) rByte = 250;

      b32[p] = 0xFF000000 | (bByte << 16) | (bByte << 8) | bByte;
      r32[p] = 0xFF000000 | (rByte << 16) | (rByte << 8) | rByte;
    }

    bCtx.putImageData(bImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    return { bumpCanvas: bumpCanvas, roughCanvas: roughCanvas };
  }

  function wrapTextureTriple(setKey, colorCanvas, heightCanvas, baseRough, roughContrast, invertRough, repeatX, repeatY) {
    var derived = deriveBumpAndRoughness(colorCanvas, heightCanvas, baseRough, roughContrast, invertRough);

    var map = new THREE.CanvasTexture(colorCanvas);
    map.encoding = THREE.sRGBEncoding;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(repeatX || 1, repeatY || 1);
    map.anisotropy = 4;

    var bumpMap = new THREE.CanvasTexture(derived.bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(repeatX || 1, repeatY || 1);

    var roughnessMap = new THREE.CanvasTexture(derived.roughCanvas);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(repeatX || 1, repeatY || 1);

    // Snapshot clean base images for instant O(1) stage reset
    var baseColorSnap = makeCanvas(colorCanvas.width, colorCanvas.height);
    baseColorSnap.getContext('2d').drawImage(colorCanvas, 0, 0);
    var baseBumpSnap = makeCanvas(derived.bumpCanvas.width, derived.bumpCanvas.height);
    baseBumpSnap.getContext('2d').drawImage(derived.bumpCanvas, 0, 0);
    var baseRoughSnap = makeCanvas(derived.roughCanvas.width, derived.roughCanvas.height);
    baseRoughSnap.getContext('2d').drawImage(derived.roughCanvas, 0, 0);

    return {
      key: setKey,
      width: colorCanvas.width,
      height: colorCanvas.height,
      colorCanvas: colorCanvas,
      bumpCanvas: derived.bumpCanvas,
      roughCanvas: derived.roughCanvas,
      baseColorSnap: baseColorSnap,
      baseBumpSnap: baseBumpSnap,
      baseRoughSnap: baseRoughSnap,
      map: map,
      bumpMap: bumpMap,
      roughnessMap: roughnessMap
    };
  }

  // 1. Ground Meadow, Earth & Cobblestone Plaza (1024x1024)
  function createGroundMeadowCobbleTexture() {
    var P = global.GameColors.PALETTE;
    var size = 1024;
    var col = makeCanvas(size, size);
    var hgt = makeCanvas(size, size);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(10101);

    ctx.fillStyle = P.meadowBase;
    ctx.fillRect(0, 0, size, size);
    htx.fillStyle = '#7c7c7c';
    htx.fillRect(0, 0, size, size);

    for (var i = 0; i < 650; i++) {
      var gx = rand() * size;
      var gy = rand() * size;
      var gr = 14 + rand() * 38;
      ctx.fillStyle = rand() > 0.48 ? P.meadowHighlight : P.meadowDark;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();

      htx.fillStyle = rand() > 0.5 ? '#989898' : '#646464';
      htx.globalAlpha = 0.25;
      ctx.beginPath();
      htx.beginPath();
      htx.arc(gx, gy, gr * 0.7, 0, Math.PI * 2);
      htx.fill();
    }

    ctx.globalAlpha = 0.36;
    htx.globalAlpha = 0.36;
    for (var b = 0; b < 1100; b++) {
      var bx = rand() * size;
      var by = rand() * size;
      var bh = 6 + rand() * 10;
      ctx.fillStyle = rand() > 0.4 ? P.meadowHighlight : P.meadowDark;
      ctx.fillRect(bx, by - bh, 2.2, bh);
      htx.fillStyle = '#b4b4b4';
      htx.fillRect(bx, by - bh, 2.0, bh);
    }

    ctx.globalAlpha = 1.0;
    htx.globalAlpha = 1.0;
    var cx = size * 0.60;
    var cy = size * 0.56;
    var plazaGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 310);
    plazaGrad.addColorStop(0, P.cobbleMortar);
    plazaGrad.addColorStop(0.82, P.earthPath);
    plazaGrad.addColorStop(1, 'rgba(90,85,65,0)');
    ctx.fillStyle = plazaGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 310, 0, Math.PI * 2);
    ctx.fill();

    for (var ring = 1; ring <= 14; ring++) {
      var rad = ring * 19;
      var count = Math.max(8, Math.floor((2 * Math.PI * rad) / 22));
      for (var k = 0; k < count; k++) {
        var ang = (k / count) * Math.PI * 2 + (ring % 2) * 0.12;
        var sx = cx + Math.cos(ang) * rad + (rand() - 0.5) * 3;
        var sy = cy + Math.sin(ang) * rad + (rand() - 0.5) * 3;
        ctx.fillStyle = rand() > 0.45 ? P.cobbleLight : P.cobbleMid;
        ctx.beginPath();
        ctx.arc(sx, sy, 6.8, 0, Math.PI * 2);
        ctx.fill();

        htx.fillStyle = '#dcdcdc';
        htx.beginPath();
        htx.arc(sx, sy, 6.2, 0, Math.PI * 2);
        htx.fill();
      }
    }

    return wrapTextureTriple('ground_meadow_cobble_1024', col, hgt, 0.88, 0.24, true, 1, 1);
  }

  // 2. Castle Ashlar Marble & Progressive Filigree Stone (512x512)
  function createCastleAshlarMarbleTexture() {
    var P = global.GameColors.PALETTE;
    var w = 512, h = 512;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(20202);

    ctx.fillStyle = P.castleMarbleBase;
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = '#c8c8c8';
    htx.fillRect(0, 0, w, h);

    for (var v = 0; v < 40; v++) {
      ctx.strokeStyle = v % 2 === 0 ? P.castleMarbleVein : P.castleMarbleShadow;
      ctx.globalAlpha = 0.15;
      ctx.lineWidth = 1.5 + rand() * 2.8;
      ctx.beginPath();
      var x = rand() * w;
      var y = rand() * h;
      ctx.moveTo(x, y);
      for (var st = 0; st < 4; st++) {
        x += (rand() - 0.35) * 70;
        y += (rand() - 0.5) * 55;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1.0;

    var rows = 8, cols = 4;
    var rh = h / rows, cw = w / cols;
    for (var r = 0; r < rows; r++) {
      var offset = (r % 2) * (cw * 0.5);
      for (var c = -1; c <= cols; c++) {
        var bx = c * cw + offset;
        var by = r * rh;
        ctx.strokeStyle = P.castleMarbleShadow;
        ctx.lineWidth = 3;
        ctx.strokeRect(bx + 1.5, by + 1.5, cw - 3, rh - 3);
        ctx.strokeStyle = 'rgba(255,250,245,0.45)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx + 3.5, by + 3.5, cw - 7, rh - 7);

        htx.strokeStyle = '#484848';
        htx.lineWidth = 4;
        htx.strokeRect(bx + 1, by + 1, cw - 2, rh - 2);
        htx.fillStyle = rand() > 0.5 ? '#d4d4d4' : '#c2c2c2';
        htx.fillRect(bx + 4, by + 4, cw - 8, rh - 8);
      }
    }
    return wrapTextureTriple('castle_ashlar_marble_512', col, hgt, 0.36, 0.22, true, 2, 2);
  }

  // 3. Town Aged Brick, Ochre Plaster & Timber Studs (512x512)
  function createTownBrickPlasterTexture() {
    var P = global.GameColors.PALETTE;
    var w = 512, h = 512;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(30303);

    ctx.fillStyle = P.townPlasterWarm;
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = '#9e9e9e';
    htx.fillRect(0, 0, w, h);

    for (var i = 0; i < 420; i++) {
      var px = rand() * w;
      var py = rand() * h;
      var pr = 8 + rand() * 22;
      ctx.fillStyle = rand() > 0.5 ? P.townPlasterShade : 'rgba(245,224,192,0.35)';
      ctx.globalAlpha = 0.18;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();

      htx.fillStyle = rand() > 0.5 ? '#b2b2b2' : '#828282';
      htx.globalAlpha = 0.2;
      htx.beginPath();
      htx.arc(px, py, pr * 0.8, 0, Math.PI * 2);
      htx.fill();
    }
    ctx.globalAlpha = 1.0;
    htx.globalAlpha = 1.0;

    var brickStart = Math.floor(h * 0.62);
    var bRows = 6, bCols = 8;
    var brh = (h - brickStart) / bRows;
    var bcw = w / bCols;
    ctx.fillStyle = '#4f4238';
    ctx.fillRect(0, brickStart, w, h - brickStart);
    htx.fillStyle = '#3c3c3c';
    htx.fillRect(0, brickStart, w, h - brickStart);

    for (var r = 0; r < bRows; r++) {
      var boff = (r % 2) * (bcw * 0.5);
      for (var c = -1; c <= bCols; c++) {
        var x = c * bcw + boff + 2;
        var y = brickStart + r * brh + 2;
        ctx.fillStyle = P.townBrickRed;
        ctx.fillRect(x, y, bcw - 4, brh - 4);
        if (rand() > 0.5) {
          ctx.fillStyle = 'rgba(60,30,18,0.18)';
          ctx.fillRect(x, y, bcw - 4, brh - 4);
        }
        htx.fillStyle = '#c4c4c4';
        htx.fillRect(x + 1, y + 1, bcw - 6, brh - 6);
      }
    }

    ctx.fillStyle = P.townTimberBase;
    htx.fillStyle = '#d8d8d8';
    var beamW = 22;
    ctx.fillRect(0, 0, beamW, brickStart);
    ctx.fillRect(w * 0.5 - beamW * 0.5, 0, beamW, brickStart);
    ctx.fillRect(0, brickStart - 16, w, 16);
    htx.fillRect(0, 0, beamW, brickStart);
    htx.fillRect(w * 0.5 - beamW * 0.5, 0, beamW, brickStart);
    htx.fillRect(0, brickStart - 16, w, 16);

    return wrapTextureTriple('town_brick_plaster_512', col, hgt, 0.84, 0.20, true, 1, 1);
  }

  // 4. Timber Wood Grain & Planks (512x512)
  function createTimberWoodGrainTexture() {
    var P = global.GameColors.PALETTE;
    var w = 512, h = 512;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(40404);

    ctx.fillStyle = P.townTimberBase;
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = '#969696';
    htx.fillRect(0, 0, w, h);

    var planks = 6;
    var pw = w / planks;
    for (var p = 0; p < planks; p++) {
      var x0 = p * pw;
      ctx.fillStyle = p % 2 === 0 ? 'rgba(255,225,190,0.06)' : 'rgba(20,10,5,0.12)';
      ctx.fillRect(x0, 0, pw, h);

      for (var g = 0; g < 44; g++) {
        var gx = x0 + 3 + rand() * (pw - 6);
        ctx.strokeStyle = g % 3 === 0 ? P.townTimberDark : 'rgba(195,148,102,0.22)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx + (rand() - 0.5) * 6, h);
        ctx.stroke();

        htx.fillStyle = g % 2 === 0 ? '#747474' : '#b8b8b8';
        htx.fillRect(gx, 0, 1.4, h);
      }

      ctx.fillStyle = P.townTimberDark;
      ctx.fillRect(x0, 0, 3, h);
      htx.fillStyle = '#303030';
      htx.fillRect(x0, 0, 4, h);
    }

    return wrapTextureTriple('timber_wood_grain_512', col, hgt, 0.76, 0.22, true, 1, 1);
  }

  // 5. Scalloped Roof Tile & Slate Shingles (512x512)
  function createRoofTileSlateTexture() {
    var w = 512, h = 512;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(50505);

    ctx.fillStyle = '#c8c2c6';
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = '#808080';
    htx.fillRect(0, 0, w, h);

    var rows = 12, cols = 10;
    var rh = h / rows, cw = w / cols;

    for (var r = 0; r <= rows; r++) {
      var y = r * rh;
      var off = (r % 2) * (cw * 0.5);
      for (var c = -1; c <= cols; c++) {
        var x = c * cw + off;
        var shade = 185 + Math.floor((rand() - 0.5) * 44);
        ctx.fillStyle = 'rgb(' + shade + ',' + (shade - 4) + ',' + (shade + 2) + ')';
        ctx.strokeStyle = 'rgb(95,88,96)';
        ctx.lineWidth = 2.4;

        ctx.beginPath();
        ctx.rect(x, y - rh * 0.4, cw, rh * 0.75);
        ctx.arc(x + cw * 0.5, y + rh * 0.35, cw * 0.5, 0, Math.PI);
        ctx.fill();
        ctx.stroke();

        var hShade = 150 + Math.floor((rand() - 0.5) * 40);
        htx.fillStyle = 'rgb(' + hShade + ',' + hShade + ',' + hShade + ')';
        htx.strokeStyle = '#383838';
        htx.lineWidth = 3;
        htx.beginPath();
        htx.arc(x + cw * 0.5, y + rh * 0.35, cw * 0.48, 0, Math.PI);
        htx.fill();
        htx.stroke();
      }
    }

    return wrapTextureTriple('roof_tile_slate_512', col, hgt, 0.56, 0.25, true, 2, 2);
  }

  // 6. Woven Silk Brocade & Striped Awning Fabric (512x512)
  function createSilkBrocadeFabricTexture() {
    var w = 512, h = 512;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');

    ctx.fillStyle = '#dcd4d8';
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = '#8e8e8e';
    htx.fillRect(0, 0, w, h);

    var stripes = 8;
    var sw = w / stripes;
    for (var s = 0; s < stripes; s++) {
      ctx.fillStyle = s % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(90,70,85,0.20)';
      ctx.fillRect(s * sw, 0, sw, h);
      htx.fillStyle = s % 2 === 0 ? '#a8a8a8' : '#7c7c7c';
      htx.fillRect(s * sw, 0, sw, h);
    }

    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    htx.fillStyle = '#bcbcbc';
    for (var y = 0; y < h; y += 8) {
      ctx.fillRect(0, y, w, 1);
      htx.fillRect(0, y, w, 1);
    }
    ctx.fillStyle = 'rgba(70,50,65,0.14)';
    for (var x = 0; x < w; x += 8) {
      ctx.fillRect(x, 0, 1, h);
    }

    return wrapTextureTriple('silk_brocade_fabric_512', col, hgt, 0.62, 0.22, false, 1, 1);
  }

  // 7. Hammered Filigree Gold & Brass Metal (512x512)
  function createFiligreeMetalGoldTexture() {
    var P = global.GameColors.PALETTE;
    var w = 512, h = 512;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(70707);

    var grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, P.castleGoldHighlight);
    grad.addColorStop(0.5, P.castleGoldBase);
    grad.addColorStop(1, P.castleGoldDark);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    htx.fillStyle = '#9a9a9a';
    htx.fillRect(0, 0, w, h);

    for (var i = 0; i < 280; i++) {
      var dx = rand() * w;
      var dy = rand() * h;
      var dr = 5 + rand() * 14;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,248,215,0.16)' : 'rgba(110,72,18,0.16)';
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();

      htx.fillStyle = rand() > 0.5 ? '#c6c6c6' : '#747474';
      htx.beginPath();
      htx.arc(dx, dy, dr * 0.85, 0, Math.PI * 2);
      htx.fill();
    }

    ctx.strokeStyle = P.castleGoldHighlight;
    ctx.lineWidth = 3;
    htx.strokeStyle = '#efefef';
    htx.lineWidth = 3.5;
    for (var gy = 64; gy < h; gy += 128) {
      for (var gx = 64; gx < w; gx += 128) {
        ctx.beginPath();
        ctx.arc(gx, gy, 36, 0, Math.PI * 2);
        ctx.stroke();
        htx.beginPath();
        htx.arc(gx, gy, 36, 0, Math.PI * 2);
        htx.stroke();
      }
    }

    return wrapTextureTriple('filigree_metal_gold_512', col, hgt, 0.24, 0.18, true, 2, 2);
  }

  // 8. Rippled Water, Crystal Facets & Stained Glass (512x512)
  function createRippledWaterCrystalTexture() {
    var w = 512, h = 512;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(80808);

    ctx.fillStyle = '#d4e6f2';
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = '#888888';
    htx.fillRect(0, 0, w, h);

    for (var i = 0; i < 150; i++) {
      var wx = rand() * w;
      var wy = rand() * h;
      var wr = 18 + rand() * 52;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.34)' : 'rgba(110,155,190,0.24)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(wx, wy, wr, wr * 0.55, rand() * Math.PI, 0, Math.PI * 2);
      ctx.stroke();

      htx.strokeStyle = i % 2 === 0 ? '#e2e2e2' : '#585858';
      htx.lineWidth = 2.6;
      htx.beginPath();
      htx.ellipse(wx, wy, wr, wr * 0.55, 0, 0, Math.PI * 2);
      htx.stroke();
    }

    return wrapTextureTriple('rippled_water_crystal_512', col, hgt, 0.12, 0.14, true, 2, 2);
  }

  function createContactShadowTexture() {
    var size = 256;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.05, size * 0.5, size * 0.5, size * 0.49);
    g.addColorStop(0.0, 'rgba(14, 10, 24, 0.62)');
    g.addColorStop(0.48, 'rgba(16, 12, 28, 0.30)');
    g.addColorStop(0.82, 'rgba(18, 14, 30, 0.08)');
    g.addColorStop(1.0, 'rgba(18, 14, 30, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(c);
  }

  function stampSingleFiligreeStep(bank, stepIndex) {
    var P = global.GameColors.PALETTE;
    var marble = bank.castleMarble;
    var gold = bank.filigreeGold;
    var silk = bank.silkBrocade;

    var gx = ((stepIndex * 137) % 440) + 36;
    var gy = ((stepIndex * 193) % 440) + 36;
    var radius = 10 + (stepIndex % 4) * 4;

    // Stamp onto color, bump & roughness directly (instant < 0.2ms Canvas 2D operation!)
    var mCol = marble.colorCanvas.getContext('2d');
    var mBmp = marble.bumpCanvas.getContext('2d');
    var mRgh = marble.roughCanvas.getContext('2d');
    mCol.strokeStyle = P.castleGoldBase;
    mCol.lineWidth = 1.8;
    mBmp.strokeStyle = '#f2f2f2';
    mBmp.lineWidth = 2.2;
    mRgh.strokeStyle = '#303030'; // glossy gold inlay in smooth roughness map
    mRgh.lineWidth = 2.0;

    for (var p = 0; p < 6; p++) {
      var ang = (p / 6) * Math.PI * 2;
      var px = gx + Math.cos(ang) * radius * 0.55;
      var py = gy + Math.sin(ang) * radius * 0.55;
      var pr = radius * 0.45;
      [mCol, mBmp, mRgh].forEach(function (c) {
        c.beginPath();
        c.arc(px, py, pr, 0, Math.PI * 2);
        c.stroke();
      });
    }

    var gCol = gold.colorCanvas.getContext('2d');
    var gBmp = gold.bumpCanvas.getContext('2d');
    var gRgh = gold.roughCanvas.getContext('2d');
    gCol.strokeStyle = '#fff5cf';
    gCol.lineWidth = 1.5;
    gBmp.strokeStyle = '#ffffff';
    gBmp.lineWidth = 1.8;
    gRgh.strokeStyle = '#242424';
    gRgh.lineWidth = 1.6;
    [gCol, gBmp, gRgh].forEach(function (c) {
      c.beginPath();
      c.arc(gx, gy, radius * 1.15, 0, Math.PI * 2);
      c.stroke();
    });

    var sCol = silk.colorCanvas.getContext('2d');
    var sBmp = silk.bumpCanvas.getContext('2d');
    var sRgh = silk.roughCanvas.getContext('2d');
    sCol.strokeStyle = 'rgba(255,232,165,0.6)';
    sBmp.strokeStyle = '#e4e4e4';
    sRgh.strokeStyle = '#484848';
    [sCol, sBmp, sRgh].forEach(function (c) {
      c.lineWidth = 1.6;
      c.strokeRect(gx - 8, gy - 8, 16, 16);
    });
  }

  function createTextureBank() {
    var bank = {
      groundMeadowCobble: createGroundMeadowCobbleTexture(),
      castleMarble: createCastleAshlarMarbleTexture(),
      townBrickPlaster: createTownBrickPlasterTexture(),
      timberWood: createTimberWoodGrainTexture(),
      roofTileSlate: createRoofTileSlateTexture(),
      silkBrocade: createSilkBrocadeFabricTexture(),
      filigreeGold: createFiligreeMetalGoldTexture(),
      waterCrystal: createRippledWaterCrystalTexture(),
      contactShadow: createContactShadowTexture()
    };

    var appliedCastleLevel = 0;

    function upgradeCastleTexturesToLevel(targetLevel) {
      if (targetLevel === appliedCastleLevel) return;

      var sets = [bank.castleMarble, bank.filigreeGold, bank.silkBrocade];
      if (targetLevel < appliedCastleLevel) {
        sets.forEach(function (s) {
          s.colorCanvas.getContext('2d').drawImage(s.baseColorSnap, 0, 0);
          s.bumpCanvas.getContext('2d').drawImage(s.baseBumpSnap, 0, 0);
          s.roughCanvas.getContext('2d').drawImage(s.baseRoughSnap, 0, 0);
        });
        appliedCastleLevel = 0;
      }

      while (appliedCastleLevel < targetLevel) {
        appliedCastleLevel += 1;
        stampSingleFiligreeStep(bank, appliedCastleLevel);
      }

      sets.forEach(function (s) {
        s.map.needsUpdate = true;
        s.bumpMap.needsUpdate = true;
        s.roughnessMap.needsUpdate = true;
      });
    }

    var materialCatalog = {};

    function registerStandardMaterial(materialName, texSet, opts) {
      var cfg = Object.assign({
        map: texSet.map,
        bumpMap: texSet.bumpMap,
        roughnessMap: texSet.roughnessMap,
        bumpScale: 0.035,
        roughness: 0.65,
        metalness: 0.05
      }, opts || {});

      var mat = cfg.usePhysical
        ? new THREE.MeshPhysicalMaterial((function () { delete cfg.usePhysical; return cfg; })())
        : new THREE.MeshStandardMaterial(cfg);

      mat.name = materialName;
      materialCatalog[materialName] = {
        name: materialName,
        textureSet: texSet.key,
        resolution: texSet.width + 'x' + texSet.height,
        hasMap: !!mat.map,
        hasBumpMap: !!mat.bumpMap,
        hasRoughnessMap: !!mat.roughnessMap,
        roughness: mat.roughness,
        metalness: mat.metalness
      };
      return mat;
    }

    var P = global.GameColors.PALETTE;

    var materials = {
      groundTerrainMat: registerStandardMaterial('groundTerrainMat', bank.groundMeadowCobble, {
        color: 0xffffff,
        roughness: 0.90,
        metalness: 0.0,
        bumpScale: 0.055
      }),
      hillCliffStoneMat: registerStandardMaterial('hillCliffStoneMat', bank.townBrickPlaster, {
        color: P.cliffStoneHex,
        roughness: 0.88,
        metalness: 0.02,
        bumpScale: 0.065
      }),
      castleMarbleWallMat: registerStandardMaterial('castleMarbleWallMat', bank.castleMarble, {
        color: 0xffffff,
        roughness: 0.34,
        metalness: 0.06,
        bumpScale: 0.03,
        envMapIntensity: 0.55
      }),
      castleRoseRoofMat: registerStandardMaterial('castleRoseRoofMat', bank.roofTileSlate, {
        color: P.castleRoofRoseHex,
        roughness: 0.38,
        metalness: 0.10,
        bumpScale: 0.04,
        envMapIntensity: 0.65
      }),
      castlePlumRoofMat: registerStandardMaterial('castlePlumRoofMat', bank.roofTileSlate, {
        color: P.castleRoofPlumHex,
        roughness: 0.42,
        metalness: 0.12,
        bumpScale: 0.04,
        envMapIntensity: 0.60
      }),
      castleFiligreeGoldMat: registerStandardMaterial('castleFiligreeGoldMat', bank.filigreeGold, {
        color: P.castleGoldHex,
        roughness: 0.22,
        metalness: 0.88,
        bumpScale: 0.035,
        envMapIntensity: 1.35
      }),
      castleSilkRibbonMat: registerStandardMaterial('castleSilkRibbonMat', bank.silkBrocade, {
        color: P.castleSilkRibbonHex,
        roughness: 0.52,
        metalness: 0.06,
        bumpScale: 0.025,
        side: THREE.DoubleSide
      }),
      castleJewelRubyMat: registerStandardMaterial('castleJewelRubyMat', bank.waterCrystal, {
        usePhysical: true,
        color: P.jewelRubyHex,
        emissive: P.jewelRubyHex,
        emissiveIntensity: 0.28,
        roughness: 0.09,
        metalness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        bumpScale: 0.02,
        envMapIntensity: 1.65
      }),
      castleJewelSapphireMat: registerStandardMaterial('castleJewelSapphireMat', bank.waterCrystal, {
        usePhysical: true,
        color: P.jewelSapphireHex,
        emissive: P.jewelSapphireHex,
        emissiveIntensity: 0.25,
        roughness: 0.09,
        metalness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        bumpScale: 0.02,
        envMapIntensity: 1.65
      }),
      castleRoseWaterMat: registerStandardMaterial('castleRoseWaterMat', bank.waterCrystal, {
        usePhysical: true,
        color: P.roseWaterHex,
        emissive: P.roseWaterHex,
        emissiveIntensity: 0.22,
        roughness: 0.08,
        metalness: 0.12,
        clearcoat: 0.9,
        bumpScale: 0.03,
        transparent: true,
        opacity: 0.88,
        envMapIntensity: 1.5
      }),
      castleStainedGlassMat: registerStandardMaterial('castleStainedGlassMat', bank.waterCrystal, {
        color: P.stainedGlassGlowHex,
        emissive: P.stainedGlassGlowHex,
        emissiveIntensity: 0.55,
        roughness: 0.14,
        metalness: 0.10,
        bumpScale: 0.02,
        envMapIntensity: 1.3
      }),
      townWallPlasterMat: registerStandardMaterial('townWallPlasterMat', bank.townBrickPlaster, {
        color: 0xffffff,
        roughness: 0.86,
        metalness: 0.02,
        bumpScale: 0.05
      }),
      townTimberWoodMat: registerStandardMaterial('townTimberWoodMat', bank.timberWood, {
        color: 0xffffff,
        roughness: 0.78,
        metalness: 0.02,
        bumpScale: 0.045
      }),
      townRoofSlateMat: registerStandardMaterial('townRoofSlateMat', bank.roofTileSlate, {
        color: P.townRoofSlateHex,
        roughness: 0.68,
        metalness: 0.05,
        bumpScale: 0.05
      }),
      townRoofRussetMat: registerStandardMaterial('townRoofRussetMat', bank.roofTileSlate, {
        color: P.townRoofRussetHex,
        roughness: 0.66,
        metalness: 0.04,
        bumpScale: 0.05
      }),
      townWindowLitMat: registerStandardMaterial('townWindowLitMat', bank.waterCrystal, {
        color: P.townWindowLitHex,
        emissive: P.townWindowLitEmissiveHex,
        emissiveIntensity: 0.95,
        roughness: 0.18,
        metalness: 0.08,
        bumpScale: 0.015
      }),
      townWindowDarkMat: registerStandardMaterial('townWindowDarkMat', bank.waterCrystal, {
        color: P.townWindowUnlitHex,
        emissive: 0x000000,
        emissiveIntensity: 0.0,
        roughness: 0.42,
        metalness: 0.12,
        bumpScale: 0.015
      }),
      townCanalWaterMat: registerStandardMaterial('townCanalWaterMat', bank.waterCrystal, {
        usePhysical: true,
        color: P.townCanalWaterHex,
        roughness: 0.10,
        metalness: 0.14,
        clearcoat: 0.9,
        bumpScale: 0.035,
        transparent: true,
        opacity: 0.86,
        envMapIntensity: 1.25
      }),
      townAwningCoralMat: registerStandardMaterial('townAwningCoralMat', bank.silkBrocade, {
        color: P.townAwningCoralHex,
        roughness: 0.66,
        metalness: 0.03,
        bumpScale: 0.03,
        side: THREE.DoubleSide
      }),
      townAwningTealMat: registerStandardMaterial('townAwningTealMat', bank.silkBrocade, {
        color: P.townAwningTealHex,
        roughness: 0.66,
        metalness: 0.03,
        bumpScale: 0.03,
        side: THREE.DoubleSide
      }),
      treeFoliageMat: registerStandardMaterial('treeFoliageMat', bank.groundMeadowCobble, {
        color: P.treeFoliageMidHex,
        roughness: 0.82,
        metalness: 0.0,
        bumpScale: 0.04
      }),
      blossomFlowerMat: registerStandardMaterial('blossomFlowerMat', bank.silkBrocade, {
        color: P.blossomCoralHex,
        roughness: 0.55,
        metalness: 0.02,
        bumpScale: 0.025
      }),
      chimneySmokeMat: registerStandardMaterial('chimneySmokeMat', bank.castleMarble, {
        color: P.smokeWarmHex,
        roughness: 0.95,
        metalness: 0.0,
        bumpScale: 0.01,
        transparent: true,
        opacity: 0.58
      }),
      citizenGarmentMat: registerStandardMaterial('citizenGarmentMat', bank.silkBrocade, {
        color: 0xffffff,
        roughness: 0.64,
        metalness: 0.03,
        bumpScale: 0.025
      }),
      citizenHeadWoodMat: registerStandardMaterial('citizenHeadWoodMat', bank.timberWood, {
        color: P.citizenSkinHex,
        roughness: 0.52,
        metalness: 0.02,
        bumpScale: 0.02
      }),
      harmonySkyLanternMat: registerStandardMaterial('harmonySkyLanternMat', bank.silkBrocade, {
        color: P.townWindowLitHex,
        emissive: P.townWindowLitEmissiveHex,
        emissiveIntensity: 0.88,
        roughness: 0.45,
        metalness: 0.04,
        bumpScale: 0.02
      })
    };

    return {
      bank: bank,
      materials: materials,
      materialCatalog: materialCatalog,
      upgradeCastleTexturesToLevel: upgradeCastleTexturesToLevel
    };
  }

  global.GameTextures = {
    createTextureBank: createTextureBank
  };
})(window);
