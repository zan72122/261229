/**
 * Runtime Canvas 2D Procedural PBR Texture & Material Registry
 * - Synchronized 3-map workflow: map (sRGB) + 3x3 wrap-around Sobel tangent-space normalMap + roughnessMap
 * - Pure height buffers (0..255) decoupled from dark albedo stains for clean surface normals
 * - 13 dedicated seamless procedural generators with ZERO cross-material reuse:
 *     1. meadowGrass (1024x1024, 8x8)          - pure meadow grass, clover & organic mottling (no cobble dots)
 *     2. cobblestonePlaza (1024x1024, 5x5/2x10) - interlocking Voronoi rounded-polygon natural stone cobbles
 *     3. cliffRockStrata (1024x1024, 6x2)      - natural fractured cliff rock blocks, diagonal fissures & moss
 *     4. dressedFieldstone (512x512, 2x2)      - rusticated cut-stone masonry for retaining walls, stairs & plinths
 *     5. castleMarble (512x512, 2x2, staged)   - palace ashlar marble (L<=0.78 base, L=0.46 joints + local Sobel gold stamp)
 *     6. townBrickPlaster (512x512, 1x1)       - bottom 28% russet brick wainscot, timber beam, upper ochre plaster & eave shade
 *     7. timberWood (512x512, 1x1)             - dark oak beams, carved doors, window mullions & tree bark
 *     8. smoothTurnedWood (256x256, 1x1)       - seamless lathe-turned wood grain for peg-doll citizen heads
 *     9. roofTileSlate (512x512, 3x3)          - overlapping scalloped tiles/slates with height ramp & overlap shadow
 *    10. foliageCanopy (512x512, 2x2)          - 420+ 3-layer bright leaf clusters (avg ~0.68 luminance)
 *    11. mullionedWindow (256x256, 1x1)        - warm interior radial glow, diamond leaded cames & upper curtain shade
 *    12. softBillowSmoke (256x256, 1x1)        - soft billowing cloud noise for chimney smoke & sky clouds
 *    13. filigreeGold / silkBrocade / waterCrystal (512x512) - Sobel normalMap PBR sets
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
   * Draws an element across 3x3 periodic boundary offsets when near canvas edges for true seamless tiling.
   */
  function drawSeamless(w, h, cx, cy, pad, drawFn) {
    var xs = [0];
    var ys = [0];
    if (cx - pad < 0) xs.push(w);
    if (cx + pad > w) xs.push(-w);
    if (cy - pad < 0) ys.push(h);
    if (cy + pad > h) ys.push(-h);

    for (var ix = 0; ix < xs.length; ix++) {
      for (var iy = 0; iy < ys.length; iy++) {
        drawFn(xs[ix], ys[iy]);
      }
    }
  }

  /**
   * 3x3 Torus Wrap-Around Sobel Tangent-Space NormalMap + RoughnessMap Generator
   * Strictly derives normals from pure heightCanvas (0..255) without albedo dirt contamination.
   */
  function deriveNormalAndRoughness(heightCanvas, baseRough, roughContrast, invertRough, normalStrength) {
    var w = heightCanvas.width;
    var h = heightCanvas.height;
    var hCtx = heightCanvas.getContext('2d');
    var hRgba = hCtx.getImageData(0, 0, w, h).data;

    var nPixels = w * h;
    var hBuf = new Uint8Array(nPixels);
    for (var i = 0; i < nPixels; i++) {
      hBuf[i] = hRgba[i << 2];
    }

    var normalCanvas = makeCanvas(w, h);
    var roughCanvas = makeCanvas(w, h);
    var nCtx = normalCanvas.getContext('2d');
    var rCtx = roughCanvas.getContext('2d');
    var nImg = nCtx.createImageData(w, h);
    var rImg = rCtx.createImageData(w, h);
    var nData = nImg.data;
    var rData = rImg.data;

    var strength = typeof normalStrength === 'number' ? normalStrength : 2.2;
    var baseR255 = baseRough * 255;
    var contrast255 = roughContrast * 255;
    var invSobel = 1.0 / 765.0;

    for (var y = 0; y < h; y++) {
      var ym = y === 0 ? h - 1 : y - 1;
      var yp = y === h - 1 ? 0 : y + 1;
      var rowM = ym * w;
      var rowC = y * w;
      var rowP = yp * w;

      for (var x = 0; x < w; x++) {
        var xm = x === 0 ? w - 1 : x - 1;
        var xp = x === w - 1 ? 0 : x + 1;

        var tl = hBuf[rowM + xm];
        var tc = hBuf[rowM + x];
        var tr = hBuf[rowM + xp];
        var ml = hBuf[rowC + xm];
        var mc = hBuf[rowC + x];
        var mr = hBuf[rowC + xp];
        var bl = hBuf[rowP + xm];
        var bc = hBuf[rowP + x];
        var br = hBuf[rowP + xp];

        // CanvasTexture has flipY = true: +u is +x (right), +v is -y (up, towards ym)
        var dX = ((tr + 2 * mr + br) - (tl + 2 * ml + bl)) * invSobel;
        var dY = ((tl + 2 * tc + tr) - (bl + 2 * bc + br)) * invSobel;

        var nx = -dX * strength;
        var ny = -dY * strength;
        var nz = 1.0;
        var invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);

        var pIdx = (rowC + x) << 2;
        nData[pIdx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
        nData[pIdx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
        nData[pIdx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
        nData[pIdx + 3] = 255;

        var rNorm = invertRough ? (255 - mc) : mc;
        var rByte = (baseR255 + ((rNorm - 128) * contrast255) / 255) | 0;
        if (rByte < 12) rByte = 12;
        else if (rByte > 250) rByte = 250;

        rData[pIdx] = rByte;
        rData[pIdx + 1] = rByte;
        rData[pIdx + 2] = rByte;
        rData[pIdx + 3] = 255;
      }
    }

    nCtx.putImageData(nImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    return { normalCanvas: normalCanvas, roughCanvas: roughCanvas };
  }

  /**
   * Local Subregion Sobel Updater (< 0.25ms per incremental castle filigree stamp)
   */
  function recomputeNormalSubregion(texSet, x0, y0, patchW, patchH) {
    var w = texSet.width;
    var h = texSet.height;
    var rx0 = Math.max(0, Math.floor(x0) - 2);
    var ry0 = Math.max(0, Math.floor(y0) - 2);
    var rx1 = Math.min(w, Math.ceil(x0 + patchW) + 2);
    var ry1 = Math.min(h, Math.ceil(y0 + patchH) + 2);
    var rw = rx1 - rx0;
    var rh = ry1 - ry0;
    if (rw <= 2 || rh <= 2) return;

    var hCtx = texSet.heightCanvas.getContext('2d');
    var nCtx = texSet.normalCanvas.getContext('2d');
    var hImg = hCtx.getImageData(rx0, ry0, rw, rh).data;
    var nImgObj = nCtx.getImageData(rx0, ry0, rw, rh);
    var nData = nImgObj.data;
    var strength = texSet.normalStrength || 2.2;
    var invSobel = 1.0 / 765.0;

    for (var y = 1; y < rh - 1; y++) {
      for (var x = 1; x < rw - 1; x++) {
        var tl = hImg[((y - 1) * rw + (x - 1)) << 2];
        var tc = hImg[((y - 1) * rw + x) << 2];
        var tr = hImg[((y - 1) * rw + (x + 1)) << 2];
        var ml = hImg[(y * rw + (x - 1)) << 2];
        var mr = hImg[(y * rw + (x + 1)) << 2];
        var bl = hImg[((y + 1) * rw + (x - 1)) << 2];
        var bc = hImg[((y + 1) * rw + x) << 2];
        var br = hImg[((y + 1) * rw + (x + 1)) << 2];

        var dX = ((tr + 2 * mr + br) - (tl + 2 * ml + bl)) * invSobel;
        var dY = ((tl + 2 * tc + tr) - (bl + 2 * bc + br)) * invSobel;
        var nx = -dX * strength;
        var ny = -dY * strength;
        var nz = 1.0;
        var invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);

        var idx = (y * rw + x) << 2;
        nData[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
        nData[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
        nData[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
        nData[idx + 3] = 255;
      }
    }
    nCtx.putImageData(nImgObj, rx0, ry0);
  }

  function wrapTextureTriple(setKey, colorCanvas, heightCanvas, baseRough, roughContrast, invertRough, repeatX, repeatY, normalStrength, aniso, progressive) {
    var strength = typeof normalStrength === 'number' ? normalStrength : 2.2;
    var derived = deriveNormalAndRoughness(heightCanvas, baseRough, roughContrast, invertRough, strength);
    var targetAniso = Math.min(8, Math.max(1, aniso || 8));
    var rx = repeatX || 1;
    var ry = repeatY || 1;

    var map = new THREE.CanvasTexture(colorCanvas);
    map.encoding = THREE.sRGBEncoding;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(rx, ry);
    map.anisotropy = targetAniso;

    var normalMap = new THREE.CanvasTexture(derived.normalCanvas);
    normalMap.wrapS = THREE.RepeatWrapping;
    normalMap.wrapT = THREE.RepeatWrapping;
    normalMap.repeat.set(rx, ry);
    normalMap.anisotropy = targetAniso;

    var roughnessMap = new THREE.CanvasTexture(derived.roughCanvas);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(rx, ry);
    roughnessMap.anisotropy = targetAniso;

    var baseColorSnap = null;
    var baseHeightSnap = null;
    var baseNormalSnap = null;
    var baseRoughSnap = null;

    if (progressive) {
      baseColorSnap = makeCanvas(colorCanvas.width, colorCanvas.height);
      baseColorSnap.getContext('2d').drawImage(colorCanvas, 0, 0);
      baseHeightSnap = makeCanvas(heightCanvas.width, heightCanvas.height);
      baseHeightSnap.getContext('2d').drawImage(heightCanvas, 0, 0);
      baseNormalSnap = makeCanvas(derived.normalCanvas.width, derived.normalCanvas.height);
      baseNormalSnap.getContext('2d').drawImage(derived.normalCanvas, 0, 0);
      baseRoughSnap = makeCanvas(derived.roughCanvas.width, derived.roughCanvas.height);
      baseRoughSnap.getContext('2d').drawImage(derived.roughCanvas, 0, 0);
    }

    return {
      key: setKey,
      width: colorCanvas.width,
      height: colorCanvas.height,
      normalStrength: strength,
      colorCanvas: colorCanvas,
      heightCanvas: heightCanvas,
      normalCanvas: derived.normalCanvas,
      roughCanvas: derived.roughCanvas,
      baseColorSnap: baseColorSnap,
      baseHeightSnap: baseHeightSnap,
      baseNormalSnap: baseNormalSnap,
      baseRoughSnap: baseRoughSnap,
      map: map,
      normalMap: normalMap,
      roughnessMap: roughnessMap
    };
  }

  function cloneTextureSetWithRepeat(baseSet, newKey, repeatX, repeatY, aniso) {
    var targetAniso = Math.min(8, Math.max(1, aniso || 8));
    var map = new THREE.CanvasTexture(baseSet.colorCanvas);
    map.encoding = THREE.sRGBEncoding;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(repeatX, repeatY);
    map.anisotropy = targetAniso;

    var normalMap = new THREE.CanvasTexture(baseSet.normalCanvas);
    normalMap.wrapS = THREE.RepeatWrapping;
    normalMap.wrapT = THREE.RepeatWrapping;
    normalMap.repeat.set(repeatX, repeatY);
    normalMap.anisotropy = targetAniso;

    var roughnessMap = new THREE.CanvasTexture(baseSet.roughCanvas);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(repeatX, repeatY);
    roughnessMap.anisotropy = targetAniso;

    return {
      key: newKey,
      width: baseSet.width,
      height: baseSet.height,
      normalStrength: baseSet.normalStrength,
      colorCanvas: baseSet.colorCanvas,
      heightCanvas: baseSet.heightCanvas,
      normalCanvas: baseSet.normalCanvas,
      roughCanvas: baseSet.roughCanvas,
      map: map,
      normalMap: normalMap,
      roughnessMap: roughnessMap
    };
  }

  // 1. Pure Meadow Grass, Clover & Wild Herbs (1024x1024, repeat 8x8 — ZERO cobblestone dots!)
  function createMeadowGrassTexture(aniso) {
    var C = global.GameColors;
    var P = C.PALETTE;
    var size = 1024;
    var col = makeCanvas(size, size);
    var hgt = makeCanvas(size, size);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(10109);

    ctx.fillStyle = P.meadowBase;
    ctx.fillRect(0, 0, size, size);
    htx.fillStyle = '#6c6c6c';
    htx.fillRect(0, 0, size, size);

    // Low-frequency multi-octave organic pasture mottling to break up macro tiling
    for (var m = 0; m < 190; m++) {
      var mx = rand() * size;
      var my = rand() * size;
      var mr = 38 + rand() * 92;
      var mPick = rand();
      var mTone = mPick < 0.36 ? P.meadowHighlight : (mPick < 0.72 ? P.meadowDark : P.meadowClover);
      var mHgt = mPick < 0.36 ? '#888888' : '#585858';
      drawSeamless(size, size, mx, my, mr, function (ox, oy) {
        var g = ctx.createRadialGradient(mx + ox, my + oy, mr * 0.1, mx + ox, my + oy, mr);
        g.addColorStop(0, mTone);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.20;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(mx + ox, my + oy, mr, 0, Math.PI * 2);
        ctx.fill();

        htx.globalAlpha = 0.14;
        htx.fillStyle = mHgt;
        htx.beginPath();
        htx.arc(mx + ox, my + oy, mr * 0.72, 0, Math.PI * 2);
        htx.fill();
      });
    }

    // Fine underlying earth granules
    ctx.globalAlpha = 0.22;
    htx.globalAlpha = 0.24;
    for (var s = 0; s < 900; s++) {
      var sx = rand() * size;
      var sy = rand() * size;
      var sr = 1.4 + rand() * 2.6;
      ctx.fillStyle = rand() > 0.5 ? P.earthPath : P.meadowDark;
      ctx.fillRect(sx, sy, sr, sr);
      htx.fillStyle = '#4a4a4a';
      htx.fillRect(sx, sy, sr, sr);
    }

    // 2,800+ fine tapered grass blades & clover leaf tufts
    ctx.lineCap = 'round';
    htx.lineCap = 'round';
    for (var b = 0; b < 2850; b++) {
      var bx = rand() * size;
      var by = rand() * size;
      var bh = 7 + rand() * 14;
      var lean = (rand() - 0.5) * 8;
      var lw = 1.5 + rand() * 1.4;
      var lVal = 0.36 + rand() * 0.23;
      var hHue = 128 + rand() * 24;
      var bladeColor = C.oklchCss(lVal, 0.088 + rand() * 0.032, hHue);
      var hVal = Math.round(125 + (lVal - 0.36) * 390);
      var hGray = 'rgb(' + hVal + ',' + hVal + ',' + hVal + ')';

      drawSeamless(size, size, bx, by, 18, function (ox, oy) {
        ctx.globalAlpha = 0.68;
        ctx.strokeStyle = bladeColor;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(bx + ox, by + oy);
        ctx.quadraticCurveTo(bx + ox + lean * 0.4, by + oy - bh * 0.55, bx + ox + lean, by + oy - bh);
        ctx.stroke();

        htx.globalAlpha = 0.72;
        htx.strokeStyle = hGray;
        htx.lineWidth = lw + 0.3;
        htx.beginPath();
        htx.moveTo(bx + ox, by + oy);
        htx.quadraticCurveTo(bx + ox + lean * 0.4, by + oy - bh * 0.55, bx + ox + lean, by + oy - bh);
        htx.stroke();
      });
    }

    // Delicate clover leaf triads
    for (var cl = 0; cl < 360; cl++) {
      var cx = rand() * size;
      var cy = rand() * size;
      var cr = 2.6 + rand() * 2.2;
      var clCol = C.oklchCss(0.48 + rand() * 0.10, 0.095, 138 + rand() * 14);
      drawSeamless(size, size, cx, cy, 10, function (ox, oy) {
        ctx.globalAlpha = 0.75;
        ctx.fillStyle = clCol;
        htx.globalAlpha = 0.75;
        htx.fillStyle = '#c4c4c4';
        for (var lf = 0; lf < 3; lf++) {
          var la = (lf / 3) * Math.PI * 2 + cl;
          ctx.beginPath();
          ctx.arc(cx + ox + Math.cos(la) * cr * 0.85, cy + oy + Math.sin(la) * cr * 0.85, cr * 0.7, 0, Math.PI * 2);
          ctx.fill();
          htx.beginPath();
          htx.arc(cx + ox + Math.cos(la) * cr * 0.85, cy + oy + Math.sin(la) * cr * 0.85, cr * 0.68, 0, Math.PI * 2);
          htx.fill();
        }
      });
    }
    ctx.globalAlpha = 1.0;
    htx.globalAlpha = 1.0;

    return wrapTextureTriple('meadow_grass_1024', col, hgt, 0.90, 0.18, true, 8, 8, 1.85, aniso, false);
  }

  /**
   * Clips a convex polygon against half-plane (p - mid) . normal <= 0
   */
  function clipPolygonHalfPlane(poly, mx, my, nx, ny) {
    var out = [];
    var len = poly.length;
    if (len === 0) return out;
    for (var i = 0; i < len; i++) {
      var cur = poly[i];
      var nxt = poly[(i + 1) % len];
      var dCur = (cur[0] - mx) * nx + (cur[1] - my) * ny;
      var dNxt = (nxt[0] - mx) * nx + (nxt[1] - my) * ny;
      var inCur = dCur <= 0;
      var inNxt = dNxt <= 0;

      if (inCur && inNxt) {
        out.push(nxt);
      } else if (inCur && !inNxt) {
        var t1 = dCur / (dCur - dNxt);
        out.push([cur[0] + (nxt[0] - cur[0]) * t1, cur[1] + (nxt[1] - cur[1]) * t1]);
      } else if (!inCur && inNxt) {
        var t2 = dCur / (dCur - dNxt);
        out.push([cur[0] + (nxt[0] - cur[0]) * t2, cur[1] + (nxt[1] - cur[1]) * t2]);
        out.push(nxt);
      }
    }
    return out;
  }

  function traceRoundedPolygon(ctx, poly, ox, oy, cornerFrac) {
    var n = poly.length;
    if (n < 3) return;
    var cf = cornerFrac || 0.24;
    ctx.beginPath();
    for (var i = 0; i < n; i++) {
      var pPrev = poly[(i + n - 1) % n];
      var pCurr = poly[i];
      var pNext = poly[(i + 1) % n];
      var ax = pCurr[0] + (pPrev[0] - pCurr[0]) * cf + ox;
      var ay = pCurr[1] + (pPrev[1] - pCurr[1]) * cf + oy;
      var bx = pCurr[0] + (pNext[0] - pCurr[0]) * cf + ox;
      var by = pCurr[1] + (pNext[1] - pCurr[1]) * cf + oy;
      if (i === 0) ctx.moveTo(ax, ay);
      else ctx.lineTo(ax, ay);
      ctx.quadraticCurveTo(pCurr[0] + ox, pCurr[1] + oy, bx, by);
    }
    ctx.closePath();
  }

  // 2. Interlocking Rounded-Polygon Cobblestone Plaza & Road (1024x1024, ZERO polka dots, ZERO blue H=255!)
  function createCobblestonePlazaTexture(aniso) {
    var C = global.GameColors;
    var P = C.PALETTE;
    var size = 1024;
    var col = makeCanvas(size, size);
    var hgt = makeCanvas(size, size);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(20408);

    // Deep dark umber mortar joint background (L=0.21, C=0.022, H=65; height=25)
    ctx.fillStyle = P.cobbleMortar;
    ctx.fillRect(0, 0, size, size);
    htx.fillStyle = 'rgb(25,25,25)';
    htx.fillRect(0, 0, size, size);

    // 12 x 14 staggered running-bond jittered Voronoi grid (~0.185m per stone at repeat 5x5 on 11.2m plaza)
    var cols = 12;
    var rows = 14;
    var cellW = size / cols;
    var cellH = size / rows;
    var seeds = [];

    for (var r = 0; r < rows; r++) {
      seeds[r] = [];
      var rowShift = (r % 2) * 0.5;
      for (var c = 0; c < cols; c++) {
        var sx = ((c + rowShift + 0.5 + (rand() - 0.5) * 0.34) * cellW + size) % size;
        var sy = ((r + 0.5 + (rand() - 0.5) * 0.28) * cellH + size) % size;
        seeds[r][c] = { x: sx, y: sy };
      }
    }

    var mortarHalf = 2.1; // -> 4.2px mortar joints (strictly inside 3..5px)

    for (var r0 = 0; r0 < rows; r0++) {
      for (var c0 = 0; c0 < cols; c0++) {
        var s0 = seeds[r0][c0];
        var boxR = cellW * 1.15;
        var poly = [
          [s0.x - boxR, s0.y - boxR],
          [s0.x + boxR, s0.y - boxR],
          [s0.x + boxR, s0.y + boxR],
          [s0.x - boxR, s0.y + boxR]
        ];

        for (var dr = -2; dr <= 2; dr++) {
          for (var dc = -2; dc <= 2; dc++) {
            if (dr === 0 && dc === 0) continue;
            var rn = (r0 + dr + rows) % rows;
            var cn = (c0 + dc + cols) % cols;
            var sn = seeds[rn][cn];

            var dx = sn.x - s0.x;
            var dy = sn.y - s0.y;
            if (dx > size * 0.5) dx -= size;
            else if (dx < -size * 0.5) dx += size;
            if (dy > size * 0.5) dy -= size;
            else if (dy < -size * 0.5) dy += size;

            var dist = Math.hypot(dx, dy);
            if (dist < 0.001 || dist > cellW * 2.1) continue;
            var nx = dx / dist;
            var ny = dy / dist;
            var midDist = dist * 0.5 - mortarHalf;
            var mx = s0.x + nx * midDist;
            var my = s0.y + ny * midDist;
            poly = clipPolygonHalfPlane(poly, mx, my, nx, ny);
            if (poly.length < 3) break;
          }
        }
        if (poly.length < 3) continue;

        // Per-stone natural warm grey / sandstone beige / granite greige (OKLCH L=0.40..0.55, C=0.015..0.040, H=55..95)
        var isSlate = rand() < 0.20;
        var stL = 0.40 + rand() * 0.145;
        var stC = isSlate ? (0.010 + rand() * 0.009) : (0.016 + rand() * 0.022);
        var stH = isSlate ? (78 + rand() * 16) : (56 + rand() * 38);
        var stoneCrownCol = C.oklchCss(Math.min(0.55, stL + 0.03), stC, stH);
        var stoneEdgeCol = C.oklchCss(Math.max(0.35, stL - 0.055), stC * 0.9, stH);
        var peakH = Math.round(196 + rand() * 38); // 196..234 dome crown
        var rimH = Math.round(142 + rand() * 24);

        var radApprox = cellW * 0.54;
        drawSeamless(size, size, s0.x, s0.y, cellW * 0.95, function (ox, oy) {
          var gCol = ctx.createRadialGradient(
            s0.x + ox - radApprox * 0.18,
            s0.y + oy - radApprox * 0.18,
            radApprox * 0.08,
            s0.x + ox,
            s0.y + oy,
            radApprox
          );
          gCol.addColorStop(0, stoneCrownCol);
          gCol.addColorStop(1, stoneEdgeCol);
          ctx.fillStyle = gCol;
          traceRoundedPolygon(ctx, poly, ox, oy, 0.26);
          ctx.fill();

          // Subtle granite/sandstone mineral speckles inside stone
          ctx.save();
          ctx.clip();
          for (var sp = 0; sp < 9; sp++) {
            var ang = sp * 2.399 + r0 * 1.7 + c0;
            var rr = ((sp + 1) / 10) * radApprox * 0.78;
            ctx.fillStyle = sp % 2 === 0 ? 'rgba(255,248,235,0.09)' : 'rgba(28,22,16,0.12)';
            ctx.fillRect(s0.x + ox + Math.cos(ang) * rr, s0.y + oy + Math.sin(ang) * rr, 2.2, 2.2);
          }
          ctx.restore();

          // Pure domed heightfield (170..235 crown -> 142 rim -> 25 mortar)
          var gHgt = htx.createRadialGradient(s0.x + ox, s0.y + oy, radApprox * 0.10, s0.x + ox, s0.y + oy, radApprox);
          gHgt.addColorStop(0, 'rgb(' + peakH + ',' + peakH + ',' + peakH + ')');
          gHgt.addColorStop(0.76, 'rgb(' + (peakH - 22) + ',' + (peakH - 22) + ',' + (peakH - 22) + ')');
          gHgt.addColorStop(1, 'rgb(' + rimH + ',' + rimH + ',' + rimH + ')');
          htx.fillStyle = gHgt;
          traceRoundedPolygon(htx, poly, ox, oy, 0.26);
          htx.fill();
        });
      }
    }

    return wrapTextureTriple('cobblestone_plaza_1024', col, hgt, 0.86, 0.24, true, 5, 5, 2.85, aniso, false);
  }

  // 3. Natural Fractured Cliff Rock Strata & Mossy Crevices (1024x1024, repeat 6x2 — ZERO horizontal stripes/beams!)
  function createCliffRockStrataTexture(aniso) {
    var C = global.GameColors;
    var size = 1024;
    var col = makeCanvas(size, size);
    var hgt = makeCanvas(size, size);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(30909);

    // Deep ambient crevice base (L=0.20)
    ctx.fillStyle = C.oklchCss(0.20, 0.020, 66);
    ctx.fillRect(0, 0, size, size);
    htx.fillStyle = 'rgb(22,22,22)';
    htx.fillRect(0, 0, size, size);

    // Irregular fractured crag polygons (9 x 8 staggered rock blocks, NO horizontal rows)
    var cols = 9;
    var rows = 8;
    var cw = size / cols;
    var ch = size / rows;
    var seeds = [];
    for (var r = 0; r < rows; r++) {
      seeds[r] = [];
      for (var c = 0; c < cols; c++) {
        // Diagonal geological dip offset so rock blocks never align in horizontal bands
        var diagY = (c * 0.37) % 1.0;
        var sx = ((c + 0.5 + (rand() - 0.5) * 0.52) * cw + size) % size;
        var sy = ((r + diagY + (rand() - 0.5) * 0.46) * ch + size) % size;
        seeds[r][c] = { x: sx, y: sy };
      }
    }

    for (var r0 = 0; r0 < rows; r0++) {
      for (var c0 = 0; c0 < cols; c0++) {
        var s0 = seeds[r0][c0];
        var boxR = Math.max(cw, ch) * 1.25;
        var poly = [
          [s0.x - boxR, s0.y - boxR],
          [s0.x + boxR, s0.y - boxR],
          [s0.x + boxR, s0.y + boxR],
          [s0.x - boxR, s0.y + boxR]
        ];

        for (var dr = -2; dr <= 2; dr++) {
          for (var dc = -2; dc <= 2; dc++) {
            if (dr === 0 && dc === 0) continue;
            var sn = seeds[(r0 + dr + rows) % rows][(c0 + dc + cols) % cols];
            var dx = sn.x - s0.x;
            var dy = sn.y - s0.y;
            if (dx > size * 0.5) dx -= size;
            else if (dx < -size * 0.5) dx += size;
            if (dy > size * 0.5) dy -= size;
            else if (dy < -size * 0.5) dy += size;
            var dist = Math.hypot(dx, dy);
            if (dist < 0.001 || dist > boxR * 1.8) continue;
            var nx = dx / dist;
            var ny = dy / dist;
            var fissureHalf = 2.4 + ((r0 * 7 + c0 * 3) % 3) * 0.9;
            poly = clipPolygonHalfPlane(poly, s0.x + nx * (dist * 0.5 - fissureHalf), s0.y + ny * (dist * 0.5 - fissureHalf), nx, ny);
            if (poly.length < 3) break;
          }
        }
        if (poly.length < 3) continue;

        var rockL = 0.37 + rand() * 0.14;
        var rockC = 0.022 + rand() * 0.020;
        var rockH = 62 + rand() * 22;
        var ridgeCol = C.oklchCss(Math.min(0.58, rockL + 0.09), rockC * 0.92, rockH + 4);
        var midCol = C.oklchCss(rockL, rockC, rockH);
        var baseShadowCol = C.oklchCss(Math.max(0.24, rockL - 0.11), rockC * 0.85, rockH - 4);
        var topH = Math.round(185 + rand() * 52);
        var lowH = Math.round(108 + rand() * 38);

        drawSeamless(size, size, s0.x, s0.y, boxR, function (ox, oy) {
          var lg = ctx.createLinearGradient(s0.x + ox - 45, s0.y + oy - 55, s0.x + ox + 45, s0.y + oy + 65);
          lg.addColorStop(0.0, ridgeCol);
          lg.addColorStop(0.45, midCol);
          lg.addColorStop(1.0, baseShadowCol);
          ctx.fillStyle = lg;
          traceRoundedPolygon(ctx, poly, ox, oy, 0.10);
          ctx.fill();

          // Moss pocket tucked into lower rock crevice (~38% of crags)
          if (((r0 * 5 + c0 * 11) % 5) < 2) {
            ctx.save();
            ctx.clip();
            var mossGrad = ctx.createRadialGradient(s0.x + ox, s0.y + oy + 46, 6, s0.x + ox, s0.y + oy + 46, 52);
            mossGrad.addColorStop(0, C.oklchCss(0.34, 0.072, 144, 0.72));
            mossGrad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = mossGrad;
            ctx.fillRect(s0.x + ox - 80, s0.y + oy - 10, 160, 100);
            ctx.restore();
          }

          var hg = htx.createLinearGradient(s0.x + ox - 40, s0.y + oy - 50, s0.x + ox + 40, s0.y + oy + 55);
          hg.addColorStop(0, 'rgb(' + topH + ',' + topH + ',' + topH + ')');
          hg.addColorStop(1, 'rgb(' + lowH + ',' + lowH + ',' + lowH + ')');
          htx.fillStyle = hg;
          traceRoundedPolygon(htx, poly, ox, oy, 0.10);
          htx.fill();
        });
      }
    }

    // Diagonal cleavage fractures & surface mineral grit (strictly inclined 24..42 deg, never horizontal)
    ctx.lineCap = 'round';
    htx.lineCap = 'round';
    for (var f = 0; f < 85; f++) {
      var fx = rand() * size;
      var fy = rand() * size;
      var flen = 55 + rand() * 115;
      var fang = (0.42 + rand() * 0.34) * (rand() > 0.25 ? 1 : -1);
      var dxF = Math.cos(fang) * flen;
      var dyF = Math.sin(fang) * flen;
      drawSeamless(size, size, fx, fy, 130, function (ox, oy) {
        ctx.strokeStyle = C.oklchCss(0.22, 0.020, 64, 0.65);
        ctx.lineWidth = 1.6 + rand() * 1.8;
        ctx.beginPath();
        ctx.moveTo(fx + ox, fy + oy);
        ctx.quadraticCurveTo(fx + ox + dxF * 0.48, fy + oy + dyF * 0.62, fx + ox + dxF, fy + oy + dyF);
        ctx.stroke();

        htx.strokeStyle = 'rgb(34,34,34)';
        htx.lineWidth = 2.4;
        htx.beginPath();
        htx.moveTo(fx + ox, fy + oy);
        htx.quadraticCurveTo(fx + ox + dxF * 0.48, fy + oy + dyF * 0.62, fx + ox + dxF, fy + oy + dyF);
        htx.stroke();
      });
    }

    return wrapTextureTriple('cliff_rock_strata_1024', col, hgt, 0.91, 0.20, true, 6, 2, 2.95, aniso, false);
  }

  // 4. Rusticated Dressed Fieldstone Masonry (512x512, repeat 2x2 — retaining walls, 14-step stairs, plinths, gate, well, bridge)
  function createDressedFieldstoneTexture(aniso) {
    var C = global.GameColors;
    var P = C.PALETTE;
    var w = 512, h = 512;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(40507);

    ctx.fillStyle = P.dressedStoneDark;
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = 'rgb(24,24,24)';
    htx.fillRect(0, 0, w, h);

    var rowHeights = [72, 64, 80, 68, 76, 66, 86]; // sums to 512!
    var curY = 0;
    for (var r = 0; r < rowHeights.length; r++) {
      var rh = rowHeights[r];
      var blocks = (r % 2 === 0) ? 4 : 5;
      var bw = w / blocks;
      var xOff = (r * 47) % Math.floor(bw);

      for (var c = -1; c <= blocks; c++) {
        var bx = c * bw + xOff;
        var by = curY;
        var pad = 3.0;
        var sL = 0.43 + rand() * 0.13;
        var sC = 0.020 + rand() * 0.018;
        var sH = 62 + rand() * 22;

        ctx.fillStyle = C.oklchCss(sL, sC, sH);
        ctx.fillRect(bx + pad, by + pad, bw - pad * 2, rh - pad * 2);

        // Chiseled rusticated margin highlight & bottom shadow
        ctx.strokeStyle = C.oklchCss(Math.min(0.62, sL + 0.07), sC * 0.85, sH + 4, 0.55);
        ctx.lineWidth = 2;
        ctx.strokeRect(bx + pad + 2, by + pad + 2, bw - pad * 2 - 4, rh - pad * 2 - 4);

        // Outer beveled shoulder + raised rusticated face in heightCanvas
        var faceH = Math.round(188 + rand() * 38);
        htx.fillStyle = 'rgb(122,122,122)';
        htx.fillRect(bx + pad, by + pad, bw - pad * 2, rh - pad * 2);
        htx.fillStyle = 'rgb(' + faceH + ',' + faceH + ',' + faceH + ')';
        htx.fillRect(bx + pad + 5, by + pad + 5, bw - pad * 2 - 10, rh - pad * 2 - 10);
      }
      curY += rh;
    }

    // Subtle stone pitting speckles
    for (var p = 0; p < 520; p++) {
      var px = rand() * w;
      var py = rand() * h;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,248,236,0.08)' : 'rgba(22,18,14,0.11)';
      ctx.fillRect(px, py, 2, 2);
      htx.fillStyle = rand() > 0.5 ? 'rgba(245,245,245,0.14)' : 'rgba(70,70,70,0.14)';
      htx.fillRect(px, py, 2, 2);
    }

    return wrapTextureTriple('dressed_fieldstone_512', col, hgt, 0.86, 0.22, true, 2, 2, 2.65, aniso, false);
  }

  // 5. Castle Ashlar Marble & Progressive Filigree Stone (512x512, repeat 2x2 — base L<=0.78, joints L=0.46)
  function createCastleAshlarMarbleTexture(aniso) {
    var P = global.GameColors.PALETTE;
    var w = 512, h = 512;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(20202);

    ctx.fillStyle = P.castleMarbleBase;
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = 'rgb(204,204,204)';
    htx.fillRect(0, 0, w, h);

    for (var v = 0; v < 44; v++) {
      ctx.strokeStyle = v % 2 === 0 ? P.castleMarbleVein : P.castleMarbleShadow;
      ctx.globalAlpha = 0.16;
      ctx.lineWidth = 1.4 + rand() * 2.4;
      ctx.beginPath();
      var x = rand() * w;
      var y = rand() * h;
      ctx.moveTo(x, y);
      for (var st = 0; st < 4; st++) {
        x += (rand() - 0.35) * 68;
        y += (rand() - 0.5) * 52;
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
        ctx.lineWidth = 3.2;
        ctx.strokeRect(bx + 1.5, by + 1.5, cw - 3, rh - 3);
        ctx.strokeStyle = 'rgba(246,238,228,0.38)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx + 4, by + 4, cw - 8, rh - 8);

        htx.fillStyle = 'rgb(64,64,64)';
        htx.fillRect(bx, by, cw, 3);
        htx.fillRect(bx, by, 3, rh);
        var blockH = 202 + Math.floor((rand() - 0.5) * 20);
        htx.fillStyle = 'rgb(' + blockH + ',' + blockH + ',' + blockH + ')';
        htx.fillRect(bx + 4, by + 4, cw - 8, rh - 8);
      }
    }

    return wrapTextureTriple('castle_ashlar_marble_512', col, hgt, 0.36, 0.22, true, 2, 2, 2.35, aniso, true);
  }

  // 6. Town Half-Timber Ochre Plaster & Bottom 28% Russet Brick Wainscot (512x512, repeat 1x1)
  function createTownBrickPlasterTexture(aniso) {
    var C = global.GameColors;
    var P = C.PALETTE;
    var w = 512, h = 512;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(30303);

    // Upper 28..100% of wall height (Canvas y = 0 .. 0.72*h because flipY=true maps v=0 to Canvas bottom!)
    ctx.fillStyle = P.townPlasterWarm;
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = 'rgb(156,156,156)';
    htx.fillRect(0, 0, w, h);

    // Troweled lime-plaster texture & warm age patina
    for (var i = 0; i < 460; i++) {
      var px = rand() * w;
      var py = rand() * (h * 0.72);
      var pr = 7 + rand() * 20;
      ctx.fillStyle = rand() > 0.48 ? P.townPlasterShade : C.oklchCss(0.75, 0.062, 78);
      ctx.globalAlpha = 0.16;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();

      htx.fillStyle = rand() > 0.5 ? 'rgb(174,174,174)' : 'rgb(136,136,136)';
      htx.globalAlpha = 0.18;
      ctx.beginPath();
      htx.beginPath();
      htx.arc(px, py, pr * 0.75, 0, Math.PI * 2);
      htx.fill();
    }
    ctx.globalAlpha = 1.0;
    htx.globalAlpha = 1.0;

    // Top 12% under-eave ambient drip shadow (Canvas y = 0 .. 0.12*h => UV v = 0.88 .. 1.0)
    var eaveGrad = ctx.createLinearGradient(0, 0, 0, h * 0.14);
    eaveGrad.addColorStop(0, C.oklchCss(0.32, 0.045, 58, 0.46));
    eaveGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = eaveGrad;
    ctx.fillRect(0, 0, w, h * 0.14);

    // Bottom 0..28% russet brick wainscot (Canvas y = 0.72*h .. h => UV v = 0.0 .. 0.28)
    var brickStart = Math.floor(h * 0.72);
    var bRows = 5, bCols = 8;
    var brh = (h - brickStart) / bRows;
    var bcw = w / bCols;
    ctx.fillStyle = C.oklchCss(0.24, 0.025, 58);
    ctx.fillRect(0, brickStart, w, h - brickStart);
    htx.fillStyle = 'rgb(44,44,44)';
    htx.fillRect(0, brickStart, w, h - brickStart);

    for (var r = 0; r < bRows; r++) {
      var boff = (r % 2) * (bcw * 0.5);
      for (var c = -1; c <= bCols; c++) {
        var x = c * bcw + boff + 2;
        var y = brickStart + r * brh + 2;
        var bL = 0.43 + rand() * 0.08;
        ctx.fillStyle = C.oklchCss(bL, 0.108 + rand() * 0.02, 34 + rand() * 8);
        ctx.fillRect(x, y, bcw - 4, brh - 4);
        var bhVal = Math.round(186 + rand() * 28);
        htx.fillStyle = 'rgb(' + bhVal + ',' + bhVal + ',' + bhVal + ')';
        htx.fillRect(x + 1, y + 1, bcw - 6, brh - 6);
      }
    }

    // Half-timber oak framing: horizontal sill beam above brick wainscot + corner/center studs + eave plate
    ctx.fillStyle = P.townTimberBase;
    htx.fillStyle = 'rgb(218,218,218)';
    var beamW = 20;
    // Corner & center vertical studs
    ctx.fillRect(0, 0, beamW * 0.65, brickStart);
    ctx.fillRect(w - beamW * 0.65, 0, beamW * 0.65, brickStart);
    ctx.fillRect(w * 0.5 - beamW * 0.45, 0, beamW * 0.9, brickStart);
    // Horizontal waist beam & top wall plate
    ctx.fillRect(0, brickStart - 16, w, 16);
    ctx.fillRect(0, 0, w, 14);

    htx.fillRect(0, 0, beamW * 0.65, brickStart);
    htx.fillRect(w - beamW * 0.65, 0, beamW * 0.65, brickStart);
    htx.fillRect(w * 0.5 - beamW * 0.45, 0, beamW * 0.9, brickStart);
    htx.fillRect(0, brickStart - 16, w, 16);
    htx.fillRect(0, 0, w, 14);

    return wrapTextureTriple('town_brick_plaster_512', col, hgt, 0.87, 0.18, true, 1, 1, 2.2, aniso, false);
  }

  // 7. Carved Oak Timber Wood Grain & Planks (512x512)
  function createTimberWoodGrainTexture(aniso) {
    var P = global.GameColors.PALETTE;
    var w = 512, h = 512;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(40404);

    ctx.fillStyle = P.townTimberBase;
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = 'rgb(154,154,154)';
    htx.fillRect(0, 0, w, h);

    var planks = 6;
    var pw = w / planks;
    for (var p = 0; p < planks; p++) {
      var x0 = p * pw;
      ctx.fillStyle = p % 2 === 0 ? 'rgba(255,225,190,0.06)' : 'rgba(18,10,5,0.12)';
      ctx.fillRect(x0, 0, pw, h);

      for (var g = 0; g < 48; g++) {
        var gx = x0 + 3 + rand() * (pw - 6);
        var darkGrain = g % 3 === 0;
        ctx.strokeStyle = darkGrain ? P.townTimberDark : 'rgba(198,150,104,0.22)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.bezierCurveTo(gx + (rand() - 0.5) * 8, h * 0.33, gx + (rand() - 0.5) * 8, h * 0.66, gx, h);
        ctx.stroke();

        htx.strokeStyle = darkGrain ? 'rgb(112,112,112)' : 'rgb(184,184,184)';
        htx.lineWidth = 1.4;
        htx.beginPath();
        htx.moveTo(gx, 0);
        htx.lineTo(gx, h);
        htx.stroke();
      }

      ctx.fillStyle = P.townTimberDark;
      ctx.fillRect(x0, 0, 3, h);
      htx.fillStyle = 'rgb(42,42,42)';
      htx.fillRect(x0, 0, 4, h);
    }

    return wrapTextureTriple('timber_wood_grain_512', col, hgt, 0.78, 0.20, true, 1, 1, 1.75, aniso, false);
  }

  // 8. Smooth Lathe-Turned Maple/Beech Wood Grain (256x256 — citizen heads, ZERO dark plank seam lines!)
  function createSmoothTurnedWoodTexture(aniso) {
    var C = global.GameColors;
    var w = 256, h = 256;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(81818);

    // Neutral light warm-ivory wood base so citizenSkinHex tint produces clean turned beechwood
    ctx.fillStyle = C.oklchCss(0.80, 0.022, 74);
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = 'rgb(160,160,160)';
    htx.fillRect(0, 0, w, h);

    for (var i = 0; i < 64; i++) {
      var y = (i / 64) * h;
      var amp = 3.5 + rand() * 4.5;
      var phase = rand() * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,248,238,0.18)' : 'rgba(135,98,68,0.11)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (var x = 0; x <= w; x += 16) {
        var yy = y + Math.sin((x / w) * Math.PI * 2 + phase) * amp;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();

      var hv = i % 2 === 0 ? 'rgb(172,172,172)' : 'rgb(148,148,148)';
      htx.strokeStyle = hv;
      htx.lineWidth = 1.8;
      htx.beginPath();
      for (var xh = 0; xh <= w; xh += 16) {
        var yh = y + Math.sin((xh / w) * Math.PI * 2 + phase) * amp;
        if (xh === 0) htx.moveTo(xh, yh);
        else htx.lineTo(xh, yh);
      }
      htx.stroke();
    }

    return wrapTextureTriple('smooth_turned_wood_256', col, hgt, 0.44, 0.12, true, 1, 1, 1.35, aniso, false);
  }

  // 9. Scalloped Roof Tile & Slate Shingles (512x512, repeat 3x3 — clear overlap height ramp & per-tile variation)
  function createRoofTileSlateTexture(aniso) {
    var w = 512, h = 512;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(50505);

    ctx.fillStyle = '#aba4aa';
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = 'rgb(42,42,42)';
    htx.fillRect(0, 0, w, h);

    var rows = 10, cols = 8;
    var rh = h / rows, cw = w / cols;

    // Draw from top row down so lower courses naturally overlap upper courses?
    // Wait: with flipY = true, UV v=1 (ridge) is Canvas y=0, and UV v=0 (eave) is Canvas y=h!
    // Higher courses near ridge (smaller Canvas y) overlap ON TOP of... wait: in real roofs,
    // UPPER tiles (near ridge, y_canvas smaller) overlap OVER the top of LOWER tiles (y_canvas larger)!
    // So we draw from BOTTOM (y_canvas = h, eave) UP to TOP (y_canvas = 0, ridge), so each upper row's
    // rounded bottom lip casts a crisp overlap shadow onto the tile course below it!
    for (var r = rows; r >= -1; r--) {
      var yTop = r * rh;
      var off = ((r & 1) * 0.5) * cw;

      for (var c = -1; c <= cols; c++) {
        var x = c * cw + off;
        var delta = Math.floor((rand() - 0.5) * 34);
        var warmShift = Math.floor((rand() - 0.5) * 14);
        var baseG = Math.max(125, Math.min(220, 178 + delta));

        // Drop shadow under scalloped lip onto the lower row
        ctx.fillStyle = 'rgba(22, 16, 26, 0.42)';
        ctx.beginPath();
        ctx.arc(x + cw * 0.5, yTop + rh * 0.68 + 4, cw * 0.49, 0, Math.PI);
        ctx.fill();

        // Tile body gradient (darker tucked top, brighter thick exposed lip)
        var tg = ctx.createLinearGradient(x, yTop, x, yTop + rh * 1.15);
        tg.addColorStop(0.0, 'rgb(' + (baseG - 22 + warmShift) + ',' + (baseG - 24) + ',' + (baseG - 18 - warmShift) + ')');
        tg.addColorStop(0.75, 'rgb(' + (baseG + warmShift) + ',' + (baseG - 2) + ',' + (baseG - warmShift) + ')');
        tg.addColorStop(1.0, 'rgb(' + Math.min(232, baseG + 14) + ',' + Math.min(230, baseG + 12) + ',' + Math.min(234, baseG + 14) + ')');

        ctx.fillStyle = tg;
        ctx.strokeStyle = 'rgba(42, 36, 46, 0.68)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(x + 1, yTop);
        ctx.lineTo(x + cw - 1, yTop);
        ctx.lineTo(x + cw - 1, yTop + rh * 0.64);
        ctx.arc(x + cw * 0.5, yTop + rh * 0.64, cw * 0.5 - 1, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Pure overlap height ramp: low (88) at upper tucked edge -> high (230) at thick lower scalloped edge, with sharp drop (26) right underneath!
        htx.fillStyle = 'rgb(26,26,26)';
        htx.beginPath();
        htx.arc(x + cw * 0.5, yTop + rh * 0.66 + 3, cw * 0.5, 0, Math.PI);
        htx.fill();

        var hg = htx.createLinearGradient(x, yTop, x, yTop + rh * 1.14);
        var hBias = Math.floor((rand() - 0.5) * 18);
        hg.addColorStop(0.0, 'rgb(' + (92 + hBias) + ',' + (92 + hBias) + ',' + (92 + hBias) + ')');
        hg.addColorStop(0.85, 'rgb(' + (212 + hBias) + ',' + (212 + hBias) + ',' + (212 + hBias) + ')');
        hg.addColorStop(1.0, 'rgb(' + Math.min(242, 228 + hBias) + ',' + Math.min(242, 228 + hBias) + ',' + Math.min(242, 228 + hBias) + ')');
        htx.fillStyle = hg;
        htx.beginPath();
        htx.moveTo(x + 1.5, yTop);
        htx.lineTo(x + cw - 1.5, yTop);
        htx.lineTo(x + cw - 1.5, yTop + rh * 0.64);
        htx.arc(x + cw * 0.5, yTop + rh * 0.64, cw * 0.5 - 1.5, 0, Math.PI);
        htx.closePath();
        htx.fill();
      }
    }

    return wrapTextureTriple('roof_tile_slate_512', col, hgt, 0.54, 0.24, true, 3, 3, 2.65, aniso, false);
  }

  // 10. Lush 3-Layer Foliage Canopy Texture (512x512, repeat 2x2 — 420+ leaf clusters, avg gray ~0.68 for vibrant tinting!)
  function createFoliageCanopyTexture(aniso) {
    var w = 512, h = 512;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(61616);

    // Mid-bright neutral botanical base (~0.56) so recessed canopy pockets retain lush green depth without black crush
    ctx.fillStyle = 'rgb(138, 146, 134)';
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = 'rgb(54, 54, 54)';
    htx.fillRect(0, 0, w, h);

    // 3 layers x 145 leaf clusters = 435 overlapping botanical leaves
    var layers = [
      { count: 145, lumMin: 126, lumMax: 152, hMin: 78, hMax: 118, sizeScale: 1.18 },
      { count: 150, lumMin: 158, lumMax: 188, hMin: 132, hMax: 176, sizeScale: 1.00 },
      { count: 145, lumMin: 192, lumMax: 224, hMin: 186, hMax: 236, sizeScale: 0.84 }
    ];

    for (var L = 0; L < layers.length; L++) {
      var lay = layers[L];
      for (var i = 0; i < lay.count; i++) {
        var lx = rand() * w;
        var ly = rand() * h;
        var lr = (11 + rand() * 14) * lay.sizeScale;
        var lang = rand() * Math.PI * 2;
        var lum = Math.round(lay.lumMin + rand() * (lay.lumMax - lay.lumMin));
        var hVal = Math.round(lay.hMin + rand() * (lay.hMax - lay.hMin));

        var leafFill = 'rgb(' + (lum - 4) + ',' + Math.min(242, lum + 7) + ',' + (lum - 8) + ')';
        var leafRim = 'rgb(' + Math.max(85, lum - 28) + ',' + Math.max(92, lum - 20) + ',' + Math.max(82, lum - 30) + ')';
        var hFill = 'rgb(' + hVal + ',' + hVal + ',' + hVal + ')';

        drawSeamless(w, h, lx, ly, lr * 1.5, function (ox, oy) {
          ctx.save();
          ctx.translate(lx + ox, ly + oy);
          ctx.rotate(lang);
          ctx.fillStyle = leafFill;
          ctx.strokeStyle = leafRim;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(-lr, 0);
          ctx.quadraticCurveTo(0, -lr * 0.72, lr, 0);
          ctx.quadraticCurveTo(0, lr * 0.72, -lr, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          htx.save();
          htx.translate(lx + ox, ly + oy);
          htx.rotate(lang);
          htx.fillStyle = hFill;
          htx.beginPath();
          htx.moveTo(-lr * 0.95, 0);
          htx.quadraticCurveTo(0, -lr * 0.68, lr * 0.95, 0);
          htx.quadraticCurveTo(0, lr * 0.68, -lr * 0.95, 0);
          htx.closePath();
          htx.fill();
          htx.restore();
        });
      }
    }

    return wrapTextureTriple('foliage_canopy_512', col, hgt, 0.80, 0.18, true, 2, 2, 2.05, aniso, false);
  }

  // 11. Mullioned Diamond-Leaded Window Glass Texture (256x256 — warm lower hearth glow + leaded cames + upper curtain)
  function createMullionedWindowTexture(aniso) {
    var w = 256, h = 256;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');

    // Warm radial interior lamp glow emanating from lower-center (Canvas y = 0.72*h)
    var bg = ctx.createRadialGradient(w * 0.5, h * 0.72, 12, w * 0.5, h * 0.56, w * 0.72);
    bg.addColorStop(0.0, 'rgb(252, 240, 206)');
    bg.addColorStop(0.48, 'rgb(236, 198, 134)');
    bg.addColorStop(1.0, 'rgb(168, 122, 76)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    htx.fillStyle = 'rgb(124, 124, 124)';
    htx.fillRect(0, 0, w, h);

    // Subtle upper draped curtain shadow in top 22% (Canvas y = 0 .. 0.22*h)
    ctx.fillStyle = 'rgba(64, 38, 32, 0.34)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h * 0.24);
    ctx.quadraticCurveTo(w * 0.74, h * 0.13, w * 0.5, h * 0.09);
    ctx.quadraticCurveTo(w * 0.26, h * 0.13, 0, h * 0.24);
    ctx.closePath();
    ctx.fill();

    // Diagonal diamond leaded stained-glass cames
    var step = 64;
    ctx.strokeStyle = 'rgba(54, 42, 38, 0.48)';
    ctx.lineWidth = 3.2;
    htx.strokeStyle = 'rgb(228, 228, 228)';
    htx.lineWidth = 4.0;

    for (var k = -w; k <= w * 2; k += step) {
      ctx.beginPath();
      ctx.moveTo(k, 0);
      ctx.lineTo(k + h, h);
      ctx.moveTo(k, 0);
      ctx.lineTo(k - h, h);
      ctx.stroke();

      htx.beginPath();
      htx.moveTo(k, 0);
      htx.lineTo(k + h, h);
      htx.moveTo(k, 0);
      htx.lineTo(k - h, h);
      htx.stroke();
    }

    return wrapTextureTriple('mullioned_window_256', col, hgt, 0.18, 0.22, false, 1, 1, 1.65, aniso, false);
  }

  // 12. Soft Billowing Cloud / Chimney Smoke Texture (256x256 — ZERO marble ashlar grid!)
  function createSoftBillowSmokeTexture(aniso) {
    var w = 256, h = 256;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(92929);

    ctx.fillStyle = 'rgb(196, 192, 188)';
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = 'rgb(120, 120, 120)';
    htx.fillRect(0, 0, w, h);

    for (var i = 0; i < 120; i++) {
      var sx = rand() * w;
      var sy = rand() * h;
      var sr = 22 + rand() * 48;
      var bright = rand() > 0.42;
      var cStr = bright ? 'rgba(232, 228, 224, 0.18)' : 'rgba(148, 144, 150, 0.16)';
      var hStr = bright ? 'rgba(186, 186, 186, 0.18)' : 'rgba(84, 84, 84, 0.16)';

      drawSeamless(w, h, sx, sy, sr, function (ox, oy) {
        var g = ctx.createRadialGradient(sx + ox, sy + oy, sr * 0.1, sx + ox, sy + oy, sr);
        g.addColorStop(0, cStr);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx + ox, sy + oy, sr, 0, Math.PI * 2);
        ctx.fill();

        var hg = htx.createRadialGradient(sx + ox, sy + oy, sr * 0.1, sx + ox, sy + oy, sr);
        hg.addColorStop(0, hStr);
        hg.addColorStop(1, 'rgba(0,0,0,0)');
        htx.fillStyle = hg;
        htx.beginPath();
        htx.arc(sx + ox, sy + oy, sr, 0, Math.PI * 2);
        htx.fill();
      });
    }

    return wrapTextureTriple('soft_billow_smoke_256', col, hgt, 0.94, 0.08, true, 1, 1, 1.15, aniso, false);
  }

  // 13. Woven Silk Brocade & Striped Awning Fabric (512x512, Sobel normalMap)
  function createSilkBrocadeFabricTexture(aniso) {
    var w = 512, h = 512;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');

    ctx.fillStyle = '#d6ced4';
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = 'rgb(138,138,138)';
    htx.fillRect(0, 0, w, h);

    var stripes = 8;
    var sw = w / stripes;
    for (var s = 0; s < stripes; s++) {
      ctx.fillStyle = s % 2 === 0 ? 'rgba(255,255,255,0.24)' : 'rgba(84,64,80,0.20)';
      ctx.fillRect(s * sw, 0, sw, h);
      htx.fillStyle = s % 2 === 0 ? 'rgb(168,168,168)' : 'rgb(118,118,118)';
      htx.fillRect(s * sw, 0, sw, h);
    }

    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    htx.fillStyle = 'rgb(192,192,192)';
    for (var y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 1.5);
      htx.fillRect(0, y, w, 1.5);
    }
    ctx.fillStyle = 'rgba(66,48,62,0.14)';
    htx.fillStyle = 'rgb(104,104,104)';
    for (var x = 0; x < w; x += 6) {
      ctx.fillRect(x, 0, 1.5, h);
      htx.fillRect(x, 0, 1.5, h);
    }

    return wrapTextureTriple('silk_brocade_fabric_512', col, hgt, 0.62, 0.20, false, 1, 1, 1.65, aniso, true);
  }

  // 14. Hammered Filigree Gold & Brass Metal (512x512, Sobel normalMap)
  function createFiligreeMetalGoldTexture(aniso) {
    var P = global.GameColors.PALETTE;
    var w = 512, h = 512;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(70707);

    ctx.fillStyle = P.castleGoldBase;
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = 'rgb(148,148,148)';
    htx.fillRect(0, 0, w, h);

    for (var i = 0; i < 280; i++) {
      var dx = rand() * w;
      var dy = rand() * h;
      var dr = 6 + rand() * 14;
      var hi = rand() > 0.5;
      drawSeamless(w, h, dx, dy, dr, function (ox, oy) {
        ctx.fillStyle = hi ? 'rgba(255,244,205,0.15)' : 'rgba(102,66,16,0.16)';
        ctx.beginPath();
        ctx.arc(dx + ox, dy + oy, dr, 0, Math.PI * 2);
        ctx.fill();

        htx.fillStyle = hi ? 'rgb(186,186,186)' : 'rgb(116,116,116)';
        htx.beginPath();
        htx.arc(dx + ox, dy + oy, dr * 0.85, 0, Math.PI * 2);
        htx.fill();
      });
    }

    ctx.strokeStyle = P.castleGoldHighlight;
    ctx.lineWidth = 3;
    htx.strokeStyle = 'rgb(236,236,236)';
    htx.lineWidth = 3.8;
    for (var gy = 64; gy < h; gy += 128) {
      for (var gx = 64; gx < w; gx += 128) {
        ctx.beginPath();
        ctx.arc(gx, gy, 36, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(gx, gy, 18, 0, Math.PI * 2);
        ctx.stroke();

        htx.beginPath();
        htx.arc(gx, gy, 36, 0, Math.PI * 2);
        htx.stroke();
        htx.beginPath();
        htx.arc(gx, gy, 18, 0, Math.PI * 2);
        htx.stroke();
      }
    }

    return wrapTextureTriple('filigree_metal_gold_512', col, hgt, 0.20, 0.16, true, 2, 2, 1.85, aniso, true);
  }

  // 15. Rippled Water & Faceted Crystal Gem Texture (512x512, Sobel normalMap)
  function createRippledWaterCrystalTexture(aniso) {
    var w = 512, h = 512;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(80808);

    ctx.fillStyle = '#cce0ee';
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = 'rgb(134,134,134)';
    htx.fillRect(0, 0, w, h);

    for (var i = 0; i < 155; i++) {
      var wx = rand() * w;
      var wy = rand() * h;
      var wr = 18 + rand() * 48;
      var rot = rand() * Math.PI;
      var crest = i % 2 === 0;

      drawSeamless(w, h, wx, wy, wr, function (ox, oy) {
        ctx.strokeStyle = crest ? 'rgba(255,255,255,0.30)' : 'rgba(98,142,180,0.24)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(wx + ox, wy + oy, wr, wr * 0.54, rot, 0, Math.PI * 2);
        ctx.stroke();

        htx.strokeStyle = crest ? 'rgb(218,218,218)' : 'rgb(76,76,76)';
        htx.lineWidth = 3.0;
        htx.beginPath();
        htx.ellipse(wx + ox, wy + oy, wr, wr * 0.54, rot, 0, Math.PI * 2);
        htx.stroke();
      });
    }

    return wrapTextureTriple('rippled_water_crystal_512', col, hgt, 0.08, 0.12, true, 2, 2, 1.9, aniso, false);
  }

  // Radial Contact AO Decal (for round towers, columns, well, boulders & trees)
  function createContactShadowTexture() {
    var size = 256;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.04, size * 0.5, size * 0.5, size * 0.49);
    g.addColorStop(0.0, 'rgba(12, 9, 22, 0.66)');
    g.addColorStop(0.45, 'rgba(15, 11, 26, 0.34)');
    g.addColorStop(0.80, 'rgba(18, 14, 30, 0.09)');
    g.addColorStop(1.0, 'rgba(18, 14, 30, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(c);
  }

  // Rounded-Rectangle SDF Contact AO Decal (core opacity 0.68, fits rectangular houses, keep, gate, stairs & stalls!)
  function createRoundedRectShadowTexture() {
    var size = 256;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var img = ctx.createImageData(size, size);
    var data = img.data;
    var half = size * 0.5;
    var boxHalf = size * 0.30;
    var cornerR = size * 0.08;
    var feather = size * 0.18;

    for (var y = 0; y < size; y++) {
      var dy = Math.abs(y - half) - (boxHalf - cornerR);
      var qy = dy > 0 ? dy : 0;
      for (var x = 0; x < size; x++) {
        var dx = Math.abs(x - half) - (boxHalf - cornerR);
        var qx = dx > 0 ? dx : 0;
        var sdf = Math.hypot(qx, qy) - cornerR;
        var t = Math.max(0, Math.min(1, 1.0 - Math.max(0, sdf) / feather));
        // Smoothstep falloff with peak 0.68 opacity inside building footprint
        var smooth = t * t * (3 - 2 * t);
        var alpha = Math.round(smooth * 0.68 * 255);
        var idx = (y * size + x) << 2;
        data[idx] = 13;
        data[idx + 1] = 10;
        data[idx + 2] = 24;
        data[idx + 3] = alpha;
      }
    }
    ctx.putImageData(img, 0, 0);
    return new THREE.CanvasTexture(c);
  }

  /**
   * Synchronized O(1) Progressive Castle Filigree Stamper (color + height + local Sobel normal + roughness)
   */
  function stampSingleFiligreeStep(bank, stepIndex) {
    var P = global.GameColors.PALETTE;
    var marble = bank.castleMarble;
    var gold = bank.filigreeGold;
    var silk = bank.silkBrocade;

    var gx = ((stepIndex * 137) % 420) + 46;
    var gy = ((stepIndex * 193) % 420) + 46;
    var radius = 10 + (stepIndex % 4) * 4;
    var pad = Math.ceil(radius * 1.65) + 6;

    // 1. Marble gold inlay rosette
    var mCol = marble.colorCanvas.getContext('2d');
    var mHgt = marble.heightCanvas.getContext('2d');
    var mRgh = marble.roughCanvas.getContext('2d');
    mCol.strokeStyle = P.castleGoldBase;
    mCol.lineWidth = 1.8;
    mHgt.strokeStyle = 'rgb(244,244,244)';
    mHgt.lineWidth = 2.2;
    mRgh.strokeStyle = 'rgb(42,42,42)';
    mRgh.lineWidth = 2.0;

    for (var p = 0; p < 6; p++) {
      var ang = (p / 6) * Math.PI * 2;
      var px = gx + Math.cos(ang) * radius * 0.55;
      var py = gy + Math.sin(ang) * radius * 0.55;
      var pr = radius * 0.45;
      [mCol, mHgt, mRgh].forEach(function (c) {
        c.beginPath();
        c.arc(px, py, pr, 0, Math.PI * 2);
        c.stroke();
      });
    }
    recomputeNormalSubregion(marble, gx - pad, gy - pad, pad * 2, pad * 2);

    // 2. Filigree gold chasing ring
    var gCol = gold.colorCanvas.getContext('2d');
    var gHgt = gold.heightCanvas.getContext('2d');
    var gRgh = gold.roughCanvas.getContext('2d');
    gCol.strokeStyle = P.castleGoldHighlight;
    gCol.lineWidth = 1.5;
    gHgt.strokeStyle = 'rgb(250,250,250)';
    gHgt.lineWidth = 2.0;
    gRgh.strokeStyle = 'rgb(32,32,32)';
    gRgh.lineWidth = 1.6;
    [gCol, gHgt, gRgh].forEach(function (c) {
      c.beginPath();
      c.arc(gx, gy, radius * 1.15, 0, Math.PI * 2);
      c.stroke();
    });
    recomputeNormalSubregion(gold, gx - pad, gy - pad, pad * 2, pad * 2);

    // 3. Silk brocade gold embroidery diamond
    var sCol = silk.colorCanvas.getContext('2d');
    var sHgt = silk.heightCanvas.getContext('2d');
    var sRgh = silk.roughCanvas.getContext('2d');
    sCol.strokeStyle = 'rgba(248, 222, 154, 0.65)';
    sHgt.strokeStyle = 'rgb(228,228,228)';
    sRgh.strokeStyle = 'rgb(68,68,68)';
    [sCol, sHgt, sRgh].forEach(function (c) {
      c.lineWidth = 1.6;
      c.strokeRect(gx - 8, gy - 8, 16, 16);
    });
    recomputeNormalSubregion(silk, gx - 16, gy - 16, 32, 32);
  }

  function createTextureBank(maxAnisotropy) {
    var aniso = Math.min(8, Math.max(1, maxAnisotropy || 8));
    var cobblePlazaSet = createCobblestonePlazaTexture(aniso);
    var meadowSet = createMeadowGrassTexture(aniso);

    var bank = {
      meadowGrass: meadowSet,
      meadowSkirt: cloneTextureSetWithRepeat(meadowSet, 'meadow_grass_skirt_1024', 1, 1, aniso),
      cobblestonePlaza: cobblePlazaSet,
      cobblestoneRoad: cloneTextureSetWithRepeat(cobblePlazaSet, 'cobblestone_road_1024', 2, 10, aniso),
      cliffRockStrata: createCliffRockStrataTexture(aniso),
      dressedFieldstone: createDressedFieldstoneTexture(aniso),
      castleMarble: createCastleAshlarMarbleTexture(aniso),
      townBrickPlaster: createTownBrickPlasterTexture(aniso),
      timberWood: createTimberWoodGrainTexture(aniso),
      smoothTurnedWood: createSmoothTurnedWoodTexture(aniso),
      roofTileSlate: createRoofTileSlateTexture(aniso),
      foliageCanopy: createFoliageCanopyTexture(aniso),
      mullionedWindow: createMullionedWindowTexture(aniso),
      softBillowSmoke: createSoftBillowSmokeTexture(aniso),
      silkBrocade: createSilkBrocadeFabricTexture(aniso),
      filigreeGold: createFiligreeMetalGoldTexture(aniso),
      waterCrystal: createRippledWaterCrystalTexture(aniso),
      contactShadow: createContactShadowTexture(),
      roundedRectShadow: createRoundedRectShadowTexture()
    };

    var appliedCastleLevel = 0;

    function upgradeCastleTexturesToLevel(targetLevel) {
      if (targetLevel === appliedCastleLevel) return;

      var sets = [bank.castleMarble, bank.filigreeGold, bank.silkBrocade];
      if (targetLevel < appliedCastleLevel) {
        sets.forEach(function (s) {
          s.colorCanvas.getContext('2d').drawImage(s.baseColorSnap, 0, 0);
          s.heightCanvas.getContext('2d').drawImage(s.baseHeightSnap, 0, 0);
          s.normalCanvas.getContext('2d').drawImage(s.baseNormalSnap, 0, 0);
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
        s.normalMap.needsUpdate = true;
        s.roughnessMap.needsUpdate = true;
      });
    }

    var materialCatalog = {};

    function registerStandardMaterial(materialName, texSet, opts) {
      var extra = Object.assign({}, opts || {});
      var usePhys = !!extra.usePhysical;
      delete extra.usePhysical;
      var nScaleVal = typeof extra.normalScaleScalar === 'number' ? extra.normalScaleScalar : 1.0;
      delete extra.normalScaleScalar;

      var cfg = Object.assign({
        map: texSet.map,
        normalMap: texSet.normalMap,
        normalScale: new THREE.Vector2(nScaleVal, nScaleVal),
        roughnessMap: texSet.roughnessMap,
        roughness: 0.72,
        metalness: 0.0
      }, extra);

      var mat = usePhys
        ? new THREE.MeshPhysicalMaterial(cfg)
        : new THREE.MeshStandardMaterial(cfg);

      mat.name = materialName;
      materialCatalog[materialName] = {
        name: materialName,
        textureSet: texSet.key,
        resolution: texSet.width + 'x' + texSet.height,
        hasMap: !!mat.map,
        hasNormalMap: !!mat.normalMap,
        hasRoughnessMap: !!mat.roughnessMap,
        roughness: mat.roughness,
        metalness: mat.metalness
      };
      return mat;
    }

    var C = global.GameColors;
    var P = C.PALETTE;

    var materials = {
      groundTerrainMat: registerStandardMaterial('groundTerrainMat', bank.meadowGrass, {
        color: 0xffffff,
        roughness: 0.90,
        metalness: 0.0,
        normalScaleScalar: 0.95
      }),
      outerMeadowSkirtMat: registerStandardMaterial('outerMeadowSkirtMat', bank.meadowSkirt, {
        color: 0xf4f6ee,
        roughness: 0.92,
        metalness: 0.0,
        normalScaleScalar: 0.75
      }),
      townCobblePlazaMat: registerStandardMaterial('townCobblePlazaMat', bank.cobblestonePlaza, {
        color: 0xffffff,
        roughness: 0.86,
        metalness: 0.0,
        normalScaleScalar: 1.15
      }),
      townCobbleRoadMat: registerStandardMaterial('townCobbleRoadMat', bank.cobblestoneRoad, {
        color: 0xffffff,
        roughness: 0.87,
        metalness: 0.0,
        normalScaleScalar: 1.10
      }),
      cliffRockStrataMat: registerStandardMaterial('cliffRockStrataMat', bank.cliffRockStrata, {
        color: 0xffffff,
        roughness: 0.91,
        metalness: 0.0,
        normalScaleScalar: 1.20
      }),
      dressedFieldstoneMat: registerStandardMaterial('dressedFieldstoneMat', bank.dressedFieldstone, {
        color: 0xffffff,
        roughness: 0.86,
        metalness: 0.0,
        normalScaleScalar: 1.05
      }),
      castleMarbleWallMat: registerStandardMaterial('castleMarbleWallMat', bank.castleMarble, {
        color: 0xffffff,
        roughness: 0.36,
        metalness: 0.04,
        normalScaleScalar: 0.90,
        envMapIntensity: 0.52
      }),
      castleRoseRoofMat: registerStandardMaterial('castleRoseRoofMat', bank.roofTileSlate, {
        usePhysical: true,
        color: P.castleRoofRoseHex,
        roughness: 0.30,
        metalness: 0.06,
        clearcoat: 0.42,
        clearcoatRoughness: 0.24,
        normalScaleScalar: 0.95,
        envMapIntensity: 0.75
      }),
      castlePlumRoofMat: registerStandardMaterial('castlePlumRoofMat', bank.roofTileSlate, {
        usePhysical: true,
        color: P.castleRoofPlumHex,
        roughness: 0.30,
        metalness: 0.06,
        clearcoat: 0.42,
        clearcoatRoughness: 0.24,
        normalScaleScalar: 0.95,
        envMapIntensity: 0.72
      }),
      castleFiligreeGoldMat: registerStandardMaterial('castleFiligreeGoldMat', bank.filigreeGold, {
        color: P.castleGoldHex,
        roughness: 0.20,
        metalness: 0.90,
        normalScaleScalar: 0.95,
        envMapIntensity: 1.35
      }),
      socketBrassMedallionMat: registerStandardMaterial('socketBrassMedallionMat', bank.filigreeGold, {
        color: P.socketBrassHex,
        roughness: 0.28,
        metalness: 0.85,
        normalScaleScalar: 0.90,
        envMapIntensity: 1.15
      }),
      socketAmberHaloMat: registerStandardMaterial('socketAmberHaloMat', bank.filigreeGold, {
        color: P.socketAmberGlowHex,
        emissive: P.socketAmberGlowHex,
        emissiveIntensity: 0.22,
        roughness: 0.26,
        metalness: 0.25,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        normalScaleScalar: 0.55
      }),
      castleSilkRibbonMat: registerStandardMaterial('castleSilkRibbonMat', bank.silkBrocade, {
        color: P.castleSilkRibbonHex,
        roughness: 0.50,
        metalness: 0.04,
        normalScaleScalar: 0.85,
        side: THREE.DoubleSide
      }),
      castleJewelRubyMat: registerStandardMaterial('castleJewelRubyMat', bank.waterCrystal, {
        usePhysical: true,
        color: P.jewelRubyHex,
        emissive: P.jewelRubyHex,
        emissiveIntensity: 0.22,
        roughness: 0.06,
        metalness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        normalScaleScalar: 0.75,
        envMapIntensity: 1.65
      }),
      castleJewelSapphireMat: registerStandardMaterial('castleJewelSapphireMat', bank.waterCrystal, {
        usePhysical: true,
        color: P.jewelSapphireHex,
        emissive: P.jewelSapphireHex,
        emissiveIntensity: 0.20,
        roughness: 0.06,
        metalness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        normalScaleScalar: 0.75,
        envMapIntensity: 1.65
      }),
      castleRoseWaterMat: registerStandardMaterial('castleRoseWaterMat', bank.waterCrystal, {
        usePhysical: true,
        color: P.roseWaterHex,
        emissive: P.roseWaterHex,
        emissiveIntensity: 0.18,
        roughness: 0.06,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        normalScaleScalar: 0.85,
        transparent: true,
        opacity: 0.88,
        envMapIntensity: 1.50
      }),
      castleStainedGlassMat: registerStandardMaterial('castleStainedGlassMat', bank.mullionedWindow, {
        color: P.stainedGlassGlowHex,
        emissive: P.stainedGlassGlowHex,
        emissiveIntensity: 0.38,
        roughness: 0.16,
        metalness: 0.08,
        normalScaleScalar: 0.80,
        envMapIntensity: 1.20
      }),
      townWallPlasterMat: registerStandardMaterial('townWallPlasterMat', bank.townBrickPlaster, {
        color: 0xffffff,
        roughness: 0.88,
        metalness: 0.0,
        normalScaleScalar: 1.0
      }),
      townTerracottaMat: registerStandardMaterial('townTerracottaMat', bank.dressedFieldstone, {
        color: P.townTerracottaHex,
        roughness: 0.84,
        metalness: 0.0,
        normalScaleScalar: 0.90
      }),
      townTimberWoodMat: registerStandardMaterial('townTimberWoodMat', bank.timberWood, {
        color: 0xffffff,
        roughness: 0.78,
        metalness: 0.0,
        normalScaleScalar: 0.95
      }),
      townRoofSlateMat: registerStandardMaterial('townRoofSlateMat', bank.roofTileSlate, {
        color: P.townRoofSlateHex,
        roughness: 0.74,
        metalness: 0.0,
        normalScaleScalar: 1.05
      }),
      townRoofRussetMat: registerStandardMaterial('townRoofRussetMat', bank.roofTileSlate, {
        color: P.townRoofRussetHex,
        roughness: 0.72,
        metalness: 0.0,
        normalScaleScalar: 1.05
      }),
      townWindowLitMat: registerStandardMaterial('townWindowLitMat', bank.mullionedWindow, {
        color: P.townWindowLitHex,
        emissive: P.townWindowLitEmissiveHex,
        emissiveIntensity: 0.78,
        roughness: 0.18,
        metalness: 0.06,
        normalScaleScalar: 0.85
      }),
      townWindowDarkMat: registerStandardMaterial('townWindowDarkMat', bank.mullionedWindow, {
        color: P.townWindowUnlitHex,
        emissive: 0x000000,
        emissiveIntensity: 0.0,
        roughness: 0.36,
        metalness: 0.10,
        normalScaleScalar: 0.85
      }),
      townCanalWaterMat: registerStandardMaterial('townCanalWaterMat', bank.waterCrystal, {
        usePhysical: true,
        color: P.townCanalWaterHex,
        roughness: 0.06,
        metalness: 0.10,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        normalScaleScalar: 0.95,
        transparent: true,
        opacity: 0.86,
        envMapIntensity: 1.30
      }),
      townAwningCoralMat: registerStandardMaterial('townAwningCoralMat', bank.silkBrocade, {
        color: P.townAwningCoralHex,
        roughness: 0.72,
        metalness: 0.0,
        normalScaleScalar: 0.85,
        side: THREE.DoubleSide
      }),
      townAwningTealMat: registerStandardMaterial('townAwningTealMat', bank.silkBrocade, {
        color: P.townAwningTealHex,
        roughness: 0.72,
        metalness: 0.0,
        normalScaleScalar: 0.85,
        side: THREE.DoubleSide
      }),
      treeFoliageMat: registerStandardMaterial('treeFoliageMat', bank.foliageCanopy, {
        color: 0xffffff,
        roughness: 0.82,
        metalness: 0.0,
        normalScaleScalar: 0.95
      }),
      blossomFlowerMat: registerStandardMaterial('blossomFlowerMat', bank.silkBrocade, {
        color: P.blossomCoralHex,
        roughness: 0.56,
        metalness: 0.0,
        normalScaleScalar: 0.75
      }),
      chimneySmokeMat: registerStandardMaterial('chimneySmokeMat', bank.softBillowSmoke, {
        color: P.smokeWarmHex,
        roughness: 0.95,
        metalness: 0.0,
        normalScaleScalar: 0.45,
        transparent: true,
        opacity: 0.54,
        depthWrite: false
      }),
      citizenGarmentMat: registerStandardMaterial('citizenGarmentMat', bank.silkBrocade, {
        color: 0xffffff,
        roughness: 0.66,
        metalness: 0.02,
        normalScaleScalar: 0.80
      }),
      citizenHeadWoodMat: registerStandardMaterial('citizenHeadWoodMat', bank.smoothTurnedWood, {
        color: P.citizenSkinHex,
        roughness: 0.44,
        metalness: 0.02,
        normalScaleScalar: 0.65
      }),
      harmonySkyLanternMat: registerStandardMaterial('harmonySkyLanternMat', bank.silkBrocade, {
        color: P.townWindowLitHex,
        emissive: P.townWindowLitEmissiveHex,
        emissiveIntensity: 0.76,
        roughness: 0.48,
        metalness: 0.02,
        normalScaleScalar: 0.65
      }),
      farPastureHillMat: registerStandardMaterial('farPastureHillMat', bank.meadowSkirt, {
        color: P.farHillSageHex,
        roughness: 0.94,
        metalness: 0.0,
        normalScaleScalar: 0.55
      }),
      farMountainRangeMat: registerStandardMaterial('farMountainRangeMat', bank.cliffRockStrata, {
        color: P.farMountainDayHex,
        roughness: 0.95,
        metalness: 0.0,
        normalScaleScalar: 0.45
      }),
      skyCloudClusterMat: registerStandardMaterial('skyCloudClusterMat', bank.softBillowSmoke, {
        color: P.cloudDayHex,
        roughness: 0.96,
        metalness: 0.0,
        normalScaleScalar: 0.40,
        transparent: true,
        opacity: 0.86
      })
    };

    // Per-house subtle warm honey-to-amber lit window variants (H=62..78, L=0.78..0.84)
    var houseWindowLitVariants = [];
    for (var hv = 0; hv < 6; hv++) {
      var hHue = 62 + hv * 3.2;
      var hLight = 0.78 + (hv % 3) * 0.022;
      var vCol = C.oklchHex(hLight, 0.155, hHue);
      var vEmis = C.oklchHex(hLight - 0.05, 0.165, hHue - 3);
      var vMat = materials.townWindowLitMat.clone();
      vMat.name = 'townWindowLitVariant_' + hv;
      vMat.color.setHex(vCol);
      vMat.emissive.setHex(vEmis);
      vMat.emissiveIntensity = 0.74 + (hv % 3) * 0.06;
      houseWindowLitVariants.push(vMat);
    }

    return {
      bank: bank,
      materials: materials,
      houseWindowLitVariants: houseWindowLitVariants,
      materialCatalog: materialCatalog,
      upgradeCastleTexturesToLevel: upgradeCastleTexturesToLevel
    };
  }

  global.GameTextures = {
    createTextureBank: createTextureBank
  };
})(typeof window !== 'undefined' ? window : globalThis);
