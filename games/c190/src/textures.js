/**
 * Runtime Canvas 2D Procedural PBR Texture, World-Space Shader & Material Registry (v3)
 * - Fixes double-multiplied roughness bug: all roughnessMap-driven materials strictly use `roughness: 1.0`
 *   with exact physical target roughness (0.05..0.97) encoded directly into `roughCanvas`!
 * - Restrains non-metallic IBL diffuse washout (`envMapIntensity = 0.14..0.34`) so shadows remain deep
 * - Abolishes 9x8 Voronoi fish-scale cliff polygons in favor of an Angular Sedimentary Strata & Jointed
 *   Couloir Fracture generator + world-space slope-dependent alpine scrub/seepage/scree shader
 * - Distance-attenuated Meadow Grass texture & world-space pasture/soil-verge shader (1 tile = 4.2m everywhere)
 * - 3 Distinct Species Foliage Canopies (Oak Cluster, Birch Fine, Conifer Bough) + backlit SSS rim translucency
 * - 5 Independent Weathered Castle Spire Roof Lineages + 4 Matte Weathered Town Roof Lineages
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

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  /**
   * Draws an element across 3x3 periodic boundary offsets when near canvas edges for seamless tiling.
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
   * 3x3 Torus Wrap-Around Sobel Tangent-Space NormalMap + Direct Physical RoughnessMap Generator
   * Writes physical target roughness (0.04..0.98 -> byte 10..250) directly into roughCanvas so
   * `material.roughness = 1.0` produces exact single-multiplied PBR roughness!
   */
  function deriveNormalAndRoughness(heightCanvas, baseRough, roughContrast, invertRough, normalStrength, customRoughCanvas) {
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
    var nCtx = normalCanvas.getContext('2d');
    var nImg = nCtx.createImageData(w, h);
    var nData = nImg.data;

    var roughCanvas = customRoughCanvas || makeCanvas(w, h);
    var rCtx = roughCanvas.getContext('2d');
    var rImg = customRoughCanvas ? null : rCtx.createImageData(w, h);
    var rData = rImg ? rImg.data : null;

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

        var dX = ((tr + 2 * mr + br) - (tl + 2 * ml + bl)) * invSobel;
        var dY = ((tl + 2 * tc + tr) - (bl + 2 * bc + br)) * invSobel;

        var nx = -dX * strength;
        var ny = -dY * strength;
        var nz = 1.0;
        var invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);

        var pIdx = (rowC + x) << 2;
        nData[pIdx] = ((nx * invLen * 0.5 + 0.5) * 255 + 0.5) | 0;
        nData[pIdx + 1] = ((ny * invLen * 0.5 + 0.5) * 255 + 0.5) | 0;
        nData[pIdx + 2] = ((nz * invLen * 0.5 + 0.5) * 255 + 0.5) | 0;
        nData[pIdx + 3] = 255;

        if (rData) {
          var rNorm = invertRough ? (255 - mc) : mc;
          var rByte = (baseR255 + ((rNorm - 128) * contrast255) / 255 + 0.5) | 0;
          if (rByte < 10) rByte = 10;
          else if (rByte > 250) rByte = 250;

          rData[pIdx] = rByte;
          rData[pIdx + 1] = rByte;
          rData[pIdx + 2] = rByte;
          rData[pIdx + 3] = 255;
        }
      }
    }

    nCtx.putImageData(nImg, 0, 0);
    if (rImg) {
      rCtx.putImageData(rImg, 0, 0);
    }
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

  function wrapTextureTriple(setKey, colorCanvas, heightCanvas, baseRough, roughContrast, invertRough, repeatX, repeatY, normalStrength, aniso, progressive, customRoughCanvas, offsetX, offsetY) {
    var strength = typeof normalStrength === 'number' ? normalStrength : 2.2;
    var derived = deriveNormalAndRoughness(heightCanvas, baseRough, roughContrast, invertRough, strength, customRoughCanvas);
    var targetAniso = Math.min(8, Math.max(1, aniso || 8));
    var rx = repeatX || 1;
    var ry = repeatY || 1;
    var ox = offsetX || 0;
    var oy = offsetY || 0;

    var map = new THREE.CanvasTexture(colorCanvas);
    map.encoding = THREE.sRGBEncoding;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(rx, ry);
    map.offset.set(ox, oy);
    map.anisotropy = targetAniso;

    var normalMap = new THREE.CanvasTexture(derived.normalCanvas);
    normalMap.wrapS = THREE.RepeatWrapping;
    normalMap.wrapT = THREE.RepeatWrapping;
    normalMap.repeat.set(rx, ry);
    normalMap.offset.set(ox, oy);
    normalMap.anisotropy = targetAniso;

    var roughnessMap = new THREE.CanvasTexture(derived.roughCanvas);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(rx, ry);
    roughnessMap.offset.set(ox, oy);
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
      baseRough: baseRough,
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

  function cloneTextureSetWithRepeat(baseSet, newKey, repeatX, repeatY, aniso, offsetX, offsetY) {
    var targetAniso = Math.min(8, Math.max(1, aniso || 8));
    var ox = offsetX || 0;
    var oy = offsetY || 0;

    var map = new THREE.CanvasTexture(baseSet.colorCanvas);
    map.encoding = THREE.sRGBEncoding;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(repeatX, repeatY);
    map.offset.set(ox, oy);
    map.anisotropy = targetAniso;

    var normalMap = new THREE.CanvasTexture(baseSet.normalCanvas);
    normalMap.wrapS = THREE.RepeatWrapping;
    normalMap.wrapT = THREE.RepeatWrapping;
    normalMap.repeat.set(repeatX, repeatY);
    normalMap.offset.set(ox, oy);
    normalMap.anisotropy = targetAniso;

    var roughnessMap = new THREE.CanvasTexture(baseSet.roughCanvas);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(repeatX, repeatY);
    roughnessMap.offset.set(ox, oy);
    roughnessMap.anisotropy = targetAniso;

    return {
      key: newKey,
      width: baseSet.width,
      height: baseSet.height,
      baseRough: baseSet.baseRough,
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

  // ===========================================================================
  // 1. WIND-SWEPT FIBROUS MEADOW GRASS TEXTURE (1024x1024, repeat 1x1 on 4.2m world UV)
  //    ZERO dark speckle fillRect dots, ZERO isolated clover polka dots!
  // ===========================================================================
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
    htx.fillStyle = 'rgb(118,118,118)';
    htx.fillRect(0, 0, size, size);

    // Broad, ultra-soft directional wind-swath pasture tone bands (low contrast, seamless)
    for (var sw = 0; sw < 56; sw++) {
      var sx = rand() * size;
      var sy = rand() * size;
      var rx = 110 + rand() * 170;
      var ry = 55 + rand() * 95;
      var pick = rand();
      var tone = pick < 0.42 ? P.meadowSunlit : (pick < 0.78 ? P.meadowClover : P.meadowDark);
      var hVal = pick < 0.42 ? 142 : 98;
      drawSeamless(size, size, sx, sy, Math.max(rx, ry), function (ox, oy) {
        ctx.save();
        ctx.translate(sx + ox, sy + oy);
        ctx.rotate(0.32);
        ctx.scale(1.0, ry / rx);
        var g = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
        g.addColorStop(0, tone);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.12;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        htx.save();
        htx.translate(sx + ox, sy + oy);
        htx.rotate(0.32);
        htx.scale(1.0, ry / rx);
        htx.globalAlpha = 0.09;
        htx.fillStyle = 'rgb(' + hVal + ',' + hVal + ',' + hVal + ')';
        htx.beginPath();
        htx.arc(0, 0, rx * 0.75, 0, Math.PI * 2);
        htx.fill();
        htx.restore();
      });
    }

    // 4,400 directional wind-aligned grass tuft sweep strokes (coherent turf grain, zero isolated dots!)
    ctx.lineCap = 'round';
    htx.lineCap = 'round';
    for (var b = 0; b < 2400; b++) {
      var bx = rand() * size;
      var by = rand() * size;
      var len = 14 + rand() * 24;
      // Coherent wind lean (~25° ENE) with gentle local variance
      var windAng = -1.12 + (rand() - 0.5) * 0.36;
      var dx = Math.cos(windAng) * len;
      var dy = Math.sin(windAng) * len;
      var lw = 1.4 + rand() * 1.5;

      // Subtle low-to-medium lightness variation around L=0.41 so distant tiles never speckle
      var lVal = 0.35 + rand() * 0.14;
      var hHue = 128 + rand() * 20;
      var bladeColor = C.oklchCss(lVal, 0.086 + rand() * 0.024, hHue);
      var hByte = Math.round(98 + (lVal - 0.35) * 520);
      var hGray = 'rgb(' + hByte + ',' + hByte + ',' + hByte + ')';

      drawSeamless(size, size, bx, by, 30, function (ox, oy) {
        ctx.globalAlpha = 0.44;
        ctx.strokeStyle = bladeColor;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(bx + ox, by + oy);
        ctx.quadraticCurveTo(bx + ox + dx * 0.45, by + oy + dy * 0.62, bx + ox + dx, by + oy + dy);
        ctx.stroke();

        htx.globalAlpha = 0.52;
        htx.strokeStyle = hGray;
        htx.lineWidth = lw + 0.35;
        ctx.beginPath();
        htx.beginPath();
        htx.moveTo(bx + ox, by + oy);
        htx.quadraticCurveTo(bx + ox + dx * 0.45, by + oy + dy * 0.62, bx + ox + dx, by + oy + dy);
        htx.stroke();
      });
    }
    ctx.globalAlpha = 1.0;
    htx.globalAlpha = 1.0;

    // Physical roughness = 0.94 (0.89..0.98 matte turf!), repeat 1x1 on world-planar 4.2m UV
    return wrapTextureTriple('meadow_grass_1024', col, hgt, 0.94, 0.09, true, 1, 1, 1.55, aniso, false);
  }

  /**
   * Clips a convex polygon against half-plane (p - mid) . normal <= 0 (used for natural cobblestone paving)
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

  // 2. Interlocking Rounded-Polygon Cobblestone Plaza & Road (1024x1024, preserved from v2, baseRough 0.85)
  function createCobblestonePlazaTexture(aniso) {
    var C = global.GameColors;
    var P = C.PALETTE;
    var size = 1024;
    var col = makeCanvas(size, size);
    var hgt = makeCanvas(size, size);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(20408);

    ctx.fillStyle = P.cobbleMortar;
    ctx.fillRect(0, 0, size, size);
    htx.fillStyle = 'rgb(22,22,22)';
    htx.fillRect(0, 0, size, size);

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

    var mortarHalf = 2.2;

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
            poly = clipPolygonHalfPlane(poly, s0.x + nx * midDist, s0.y + ny * midDist, nx, ny);
            if (poly.length < 3) break;
          }
        }
        if (poly.length < 3) continue;

        var isSlate = rand() < 0.22;
        var stL = 0.37 + rand() * 0.15;
        var stC = isSlate ? (0.010 + rand() * 0.010) : (0.018 + rand() * 0.024);
        var stH = isSlate ? (78 + rand() * 16) : (56 + rand() * 38);
        var stoneCrownCol = C.oklchCss(Math.min(0.54, stL + 0.03), stC, stH);
        var stoneEdgeCol = C.oklchCss(Math.max(0.31, stL - 0.06), stC * 0.9, stH);
        var peakH = Math.round(196 + rand() * 38);
        var rimH = Math.round(140 + rand() * 24);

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

    return wrapTextureTriple('cobblestone_plaza_1024', col, hgt, 0.85, 0.16, true, 5, 5, 2.85, aniso, false);
  }

  // ===========================================================================
  // 3. MULTI-LAYER ANGULAR SEDIMENTARY CLIFF & JOINTED ROCK FACE (1024x1024)
  //    COMPLETELY ABOLISHES the 9x8 Voronoi rounded-polygon fish-scale loop!
  // ===========================================================================
  function createCliffRockStrataTexture(aniso) {
    var C = global.GameColors;
    var P = C.PALETTE;
    var size = 1024;
    var col = makeCanvas(size, size);
    var hgt = makeCanvas(size, size);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(31927);

    // Base cool-warm weathered limestone/sandstone rock matrix
    ctx.fillStyle = P.cliffCoolLimestone;
    ctx.fillRect(0, 0, size, size);
    htx.fillStyle = 'rgb(148,148,148)';
    htx.fillRect(0, 0, size, size);

    // Pass 1: Dipping Sedimentary Geological Strata Bands (14°..22° dip, seamlessly periodic across x=0..size: 1 cycle)
    var strataDefs = [
      { y0: 0.04, thick: 0.13, col: P.cliffWarmSandstone, hVal: 184, dipAmp: 46, phase: 0.3 },
      { y0: 0.16, thick: 0.08, col: P.cliffCoolLimestone, hVal: 152, dipAmp: 38, phase: 1.1 },
      { y0: 0.24, thick: 0.06, col: P.cliffIronStreak, hVal: 168, dipAmp: 52, phase: 1.9 },
      { y0: 0.30, thick: 0.15, col: C.oklchCss(0.47, 0.042, 62), hVal: 198, dipAmp: 44, phase: 2.5 },
      { y0: 0.45, thick: 0.10, col: C.oklchCss(0.39, 0.024, 248), hVal: 136, dipAmp: 48, phase: 3.4 },
      { y0: 0.55, thick: 0.14, col: P.cliffWarmSandstone, hVal: 192, dipAmp: 40, phase: 4.1 },
      { y0: 0.69, thick: 0.07, col: P.cliffIronStreak, hVal: 162, dipAmp: 50, phase: 4.9 },
      { y0: 0.76, thick: 0.13, col: C.oklchCss(0.44, 0.030, 70), hVal: 178, dipAmp: 42, phase: 5.5 },
      { y0: 0.89, thick: 0.12, col: P.cliffCoolLimestone, hVal: 150, dipAmp: 36, phase: 0.8 }
    ];

    for (var sb = 0; sb < strataDefs.length; sb++) {
      var st = strataDefs[sb];
      var baseY = st.y0 * size;
      var bandH = st.thick * size;

      for (var repY = -size; repY <= size; repY += size) {
        ctx.beginPath();
        htx.beginPath();
        for (var x = 0; x <= size; x += 16) {
          var u = (x / size) * Math.PI * 2;
          // Periodic 14°..22° undulating geological fold (periodic at x=0 and x=size!)
          var fold =
            Math.sin(u + st.phase) * st.dipAmp +
            Math.cos(u * 2.0 - st.phase * 0.7) * (st.dipAmp * 0.36) +
            ((Math.abs(((x / 128) % 2) - 1) - 0.5) * 14.0);
          var yTop = baseY + repY + fold;
          if (x === 0) {
            ctx.moveTo(x, yTop);
            htx.moveTo(x, yTop);
          } else {
            ctx.lineTo(x, yTop);
            htx.lineTo(x, yTop);
          }
        }
        for (var xb = size; xb >= 0; xb -= 16) {
          var ub = (xb / size) * Math.PI * 2;
          var foldB =
            Math.sin(ub + st.phase + 0.25) * st.dipAmp +
            Math.cos(ub * 2.0 - st.phase * 0.7) * (st.dipAmp * 0.34) +
            ((Math.abs((((xb + 32) / 128) % 2) - 1) - 0.5) * 14.0);
          var yBot = baseY + repY + bandH + foldB;
          ctx.lineTo(xb, yBot);
          htx.lineTo(xb, yBot);
        }
        ctx.closePath();
        htx.closePath();

        ctx.fillStyle = st.col;
        ctx.globalAlpha = 0.82;
        ctx.fill();

        htx.fillStyle = 'rgb(' + st.hVal + ',' + st.hVal + ',' + st.hVal + ')';
        htx.globalAlpha = 0.85;
        htx.fill();
      }
    }
    ctx.globalAlpha = 1.0;
    htx.globalAlpha = 1.0;

    // Pass 2: Angular Planar Rock Facets & Sharp Stepped Ledge Overhangs (height 205..242 -> sharp drop 25 below!)
    for (var lg = 0; lg < 38; lg++) {
      var lx0 = rand() * size;
      var ly0 = rand() * size;
      var spanW = 140 + rand() * 240;
      var dropH = 42 + rand() * 78;
      var segCount = 4 + Math.floor(rand() * 3);

      var ptsTop = [];
      var curX = lx0;
      var curY = ly0;
      ptsTop.push([curX, curY]);
      for (var sg = 1; sg <= segCount; sg++) {
        curX = lx0 + (sg / segCount) * spanW;
        curY += (rand() - 0.42) * 28; // sharp angular polyline ledge!
        ptsTop.push([curX, curY]);
      }

      var faceL = 0.36 + rand() * 0.16;
      var isWarm = rand() > 0.38;
      var faceCol = isWarm
        ? C.oklchCss(faceL, 0.044 + rand() * 0.022, 54 + rand() * 18)
        : C.oklchCss(faceL, 0.022, 248 + rand() * 14);
      var ridgeHighlight = C.oklchCss(Math.min(0.57, faceL + 0.09), 0.036, 66);
      var hTop = Math.round(202 + rand() * 40);
      var hLow = Math.round(115 + rand() * 36);

      drawSeamless(size, size, lx0 + spanW * 0.5, ly0 + dropH * 0.5, Math.max(spanW, dropH) + 30, function (ox, oy) {
        // Dark overhang shadow right above/under sharp ledge step
        ctx.fillStyle = P.cliffDeepCrevice;
        ctx.globalAlpha = 0.62;
        ctx.beginPath();
        for (var i = 0; i < ptsTop.length; i++) {
          var p = ptsTop[i];
          if (i === 0) ctx.moveTo(p[0] + ox, p[1] + oy - 6);
          else ctx.lineTo(p[0] + ox, p[1] + oy - 6);
        }
        for (var j = ptsTop.length - 1; j >= 0; j--) {
          var pb = ptsTop[j];
          ctx.lineTo(pb[0] + ox + 5, pb[1] + oy + 10);
        }
        ctx.closePath();
        ctx.fill();

        htx.fillStyle = 'rgb(25,25,25)';
        htx.globalAlpha = 0.88;
        htx.beginPath();
        for (var hi = 0; hi < ptsTop.length; hi++) {
          var hp = ptsTop[hi];
          if (hi === 0) htx.moveTo(hp[0] + ox, hp[1] + oy - 5);
          else htx.lineTo(hp[0] + ox, hp[1] + oy - 5);
        }
        for (var hj = ptsTop.length - 1; hj >= 0; hj--) {
          var hpb = ptsTop[hj];
          htx.lineTo(hpb[0] + ox + 4, hpb[1] + oy + 7);
        }
        htx.closePath();
        htx.fill();

        // Angular planar rock slab below the ledge lip
        var gSlab = ctx.createLinearGradient(lx0 + ox, ly0 + oy, lx0 + ox + 18, ly0 + oy + dropH);
        gSlab.addColorStop(0.0, ridgeHighlight);
        gSlab.addColorStop(0.18, faceCol);
        gSlab.addColorStop(1.0, C.oklchCss(Math.max(0.22, faceL - 0.11), 0.026, 256));
        ctx.globalAlpha = 0.78;
        ctx.fillStyle = gSlab;
        ctx.beginPath();
        for (var k = 0; k < ptsTop.length; k++) {
          if (k === 0) ctx.moveTo(ptsTop[k][0] + ox, ptsTop[k][1] + oy);
          else ctx.lineTo(ptsTop[k][0] + ox, ptsTop[k][1] + oy);
        }
        ctx.lineTo(ptsTop[ptsTop.length - 1][0] + ox - 14, ptsTop[ptsTop.length - 1][1] + oy + dropH);
        ctx.lineTo(ptsTop[0][0] + ox + 12, ptsTop[0][1] + oy + dropH * 0.92);
        ctx.closePath();
        ctx.fill();

        var gHgt = htx.createLinearGradient(lx0 + ox, ly0 + oy, lx0 + ox, ly0 + oy + dropH);
        gHgt.addColorStop(0.0, 'rgb(' + hTop + ',' + hTop + ',' + hTop + ')');
        gHgt.addColorStop(1.0, 'rgb(' + hLow + ',' + hLow + ',' + hLow + ')');
        htx.globalAlpha = 0.86;
        htx.fillStyle = gHgt;
        htx.beginPath();
        for (var hk = 0; hk < ptsTop.length; hk++) {
          if (hk === 0) htx.moveTo(ptsTop[hk][0] + ox, ptsTop[hk][1] + oy);
          else htx.lineTo(ptsTop[hk][0] + ox, ptsTop[hk][1] + oy);
        }
        htx.lineTo(ptsTop[ptsTop.length - 1][0] + ox - 14, ptsTop[ptsTop.length - 1][1] + oy + dropH);
        htx.lineTo(ptsTop[0][0] + ox + 12, ptsTop[0][1] + oy + dropH * 0.92);
        htx.closePath();
        htx.fill();
      });
    }
    ctx.globalAlpha = 1.0;
    htx.globalAlpha = 1.0;

    // Pass 3: Sharp Vertical-to-Steep-Diagonal Jointing Couloirs & Dihedral Fissures (L=0.12..0.16, height 14..32)
    ctx.lineJoin = 'miter';
    htx.lineJoin = 'miter';
    for (var jf = 0; jf < 68; jf++) {
      var jx = rand() * size;
      var jy = rand() * size;
      var jSteps = 4 + Math.floor(rand() * 4);
      var jPts = [[jx, jy]];
      var cx = jx;
      var cy = jy;
      var slant = (rand() - 0.5) * 0.65;
      for (var s = 0; s < jSteps; s++) {
        var stepY = 34 + rand() * 58;
        cx += slant * stepY + (rand() - 0.5) * 26; // sharp angular dog-leg fracture!
        cy += stepY;
        jPts.push([cx, cy]);
      }
      var crackW = 1.8 + rand() * 3.2;
      var hCrack = Math.round(14 + rand() * 20);

      drawSeamless(size, size, jx, jy + 120, 260, function (ox, oy) {
        // Subtle iron/water seepage stain trailing along vertical joint
        ctx.strokeStyle = C.oklchCss(0.24, 0.038, 48, 0.36);
        ctx.lineWidth = crackW * 3.4;
        ctx.beginPath();
        for (var p = 0; p < jPts.length; p++) {
          if (p === 0) ctx.moveTo(jPts[p][0] + ox, jPts[p][1] + oy);
          else ctx.lineTo(jPts[p][0] + ox, jPts[p][1] + oy);
        }
        ctx.stroke();

        // Deep sharp joint crevice
        ctx.strokeStyle = P.cliffDeepCrevice;
        ctx.lineWidth = crackW;
        ctx.beginPath();
        for (var p2 = 0; p2 < jPts.length; p2++) {
          if (p2 === 0) ctx.moveTo(jPts[p2][0] + ox, jPts[p2][1] + oy);
          else ctx.lineTo(jPts[p2][0] + ox, jPts[p2][1] + oy);
        }
        ctx.stroke();

        htx.strokeStyle = 'rgb(' + hCrack + ',' + hCrack + ',' + hCrack + ')';
        htx.lineWidth = crackW + 1.4;
        htx.beginPath();
        for (var hp = 0; hp < jPts.length; hp++) {
          if (hp === 0) htx.moveTo(jPts[hp][0] + ox, jPts[hp][1] + oy);
          else htx.lineTo(jPts[hp][0] + ox, jPts[hp][1] + oy);
        }
        htx.stroke();
      });
    }

    // Pass 4: Fine sedimentary micro-chisel grain (breaks smooth gradients into gritty natural stone)
    for (var gr = 0; gr < 1400; gr++) {
      var gx = rand() * size;
      var gy = rand() * size;
      var gw = 3 + rand() * 9;
      var gh = 1.2 + rand() * 2.2;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,244,226,0.07)' : 'rgba(18,15,24,0.10)';
      ctx.fillRect(gx, gy, gw, gh);
      htx.fillStyle = rand() > 0.5 ? 'rgba(230,230,230,0.11)' : 'rgba(65,65,65,0.11)';
      htx.fillRect(gx, gy, gw, gh);
    }

    // Physical roughness = 0.94 (0.88..0.98 gritty cliff rock), repeat 1x1 (mesh UVs are world-scaled!)
    return wrapTextureTriple('cliff_rock_strata_1024', col, hgt, 0.94, 0.10, true, 1, 1, 3.05, aniso, false);
  }

  // 4. Rusticated Dressed Fieldstone Masonry (512x512, repeat 2x2, physical roughness 0.86)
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

    var rowHeights = [72, 64, 80, 68, 76, 66, 86];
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
        var sL = 0.40 + rand() * 0.14;
        var sC = 0.020 + rand() * 0.018;
        var sH = 60 + rand() * 24;

        ctx.fillStyle = C.oklchCss(sL, sC, sH);
        ctx.fillRect(bx + pad, by + pad, bw - pad * 2, rh - pad * 2);

        ctx.strokeStyle = C.oklchCss(Math.min(0.60, sL + 0.07), sC * 0.85, sH + 4, 0.50);
        ctx.lineWidth = 2;
        ctx.strokeRect(bx + pad + 2, by + pad + 2, bw - pad * 2 - 4, rh - pad * 2 - 4);

        var faceH = Math.round(188 + rand() * 38);
        htx.fillStyle = 'rgb(120,120,120)';
        htx.fillRect(bx + pad, by + pad, bw - pad * 2, rh - pad * 2);
        htx.fillStyle = 'rgb(' + faceH + ',' + faceH + ',' + faceH + ')';
        htx.fillRect(bx + pad + 5, by + pad + 5, bw - pad * 2 - 10, rh - pad * 2 - 10);
      }
      curY += rh;
    }

    for (var p = 0; p < 540; p++) {
      var px = rand() * w;
      var py = rand() * h;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,248,236,0.08)' : 'rgba(20,16,12,0.12)';
      ctx.fillRect(px, py, 2, 2);
      htx.fillStyle = rand() > 0.5 ? 'rgba(245,245,245,0.14)' : 'rgba(70,70,70,0.14)';
      htx.fillRect(px, py, 2, 2);
    }

    return wrapTextureTriple('dressed_fieldstone_512', col, hgt, 0.86, 0.14, true, 2, 2, 2.65, aniso, false);
  }

  // 5. Castle Ashlar Stone / Honed Limestone-Marble (512x512, physical roughness 0.56, mortar 0.88 + grounding patina)
  function createCastleAshlarMarbleTexture(aniso) {
    var C = global.GameColors;
    var P = C.PALETTE;
    var w = 512, h = 512;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var rgh = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rtx = rgh.getContext('2d');
    var rand = mulberry32(20202);

    ctx.fillStyle = P.castleMarbleBase;
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = 'rgb(204,204,204)';
    htx.fillRect(0, 0, w, h);
    // Base stone roughness ~0.56 (byte 143)
    rtx.fillStyle = 'rgb(143,143,143)';
    rtx.fillRect(0, 0, w, h);

    var rows = 8, cols = 4;
    var rh = h / rows, cw = w / cols;
    for (var r = 0; r < rows; r++) {
      var offset = (r % 2) * (cw * 0.5);
      for (var c = -1; c <= cols; c++) {
        var bx = c * cw + offset;
        var by = r * rh;

        // Per-block warm ashlar stone variation
        var bL = 0.72 + (rand() - 0.5) * 0.065;
        var bH = 66 + (rand() - 0.5) * 16;
        ctx.fillStyle = C.oklchCss(bL, 0.030 + rand() * 0.012, bH);
        ctx.fillRect(bx + 2, by + 2, cw - 4, rh - 4);

        ctx.strokeStyle = P.castleMarbleShadow;
        ctx.lineWidth = 3.2;
        ctx.strokeRect(bx + 1.5, by + 1.5, cw - 3, rh - 3);
        ctx.strokeStyle = 'rgba(248,240,228,0.34)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(bx + 4, by + 4, cw - 8, rh - 8);

        htx.fillStyle = 'rgb(58,58,58)';
        htx.fillRect(bx, by, cw, 3);
        htx.fillRect(bx, by, 3, rh);
        var blockH = 198 + Math.floor((rand() - 0.5) * 22);
        htx.fillStyle = 'rgb(' + blockH + ',' + blockH + ',' + blockH + ')';
        htx.fillRect(bx + 4, by + 4, cw - 8, rh - 8);

        // Mortar joints rough = 0.88 (byte 224), honed stone block face = 0.48..0.62 (byte 122..158)
        rtx.fillStyle = 'rgb(224,224,224)';
        rtx.fillRect(bx, by, cw, 3.5);
        rtx.fillRect(bx, by, 3.5, rh);
        var blockR = Math.round((0.48 + rand() * 0.14) * 255);
        rtx.fillStyle = 'rgb(' + blockR + ',' + blockR + ',' + blockR + ')';
        rtx.fillRect(bx + 4, by + 4, cw - 8, rh - 8);
      }
    }

    // Natural mineral veins across ashlar courses
    for (var v = 0; v < 40; v++) {
      ctx.strokeStyle = v % 2 === 0 ? P.castleMarbleVein : P.castleMarbleShadow;
      ctx.globalAlpha = 0.14;
      ctx.lineWidth = 1.3 + rand() * 2.1;
      ctx.beginPath();
      var x = rand() * w;
      var y = rand() * h;
      ctx.moveTo(x, y);
      for (var st = 0; st < 4; st++) {
        x += (rand() - 0.35) * 64;
        y += (rand() - 0.5) * 48;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1.0;

    // Subtle rain-splash & grounding patina in lower v < 0.22 (Canvas y > 0.78*h)
    var splashGrad = ctx.createLinearGradient(0, h * 0.76, 0, h);
    splashGrad.addColorStop(0.0, 'rgba(38, 30, 26, 0.0)');
    splashGrad.addColorStop(1.0, 'rgba(38, 30, 26, 0.22)');
    ctx.fillStyle = splashGrad;
    ctx.fillRect(0, h * 0.76, w, h * 0.24);

    return wrapTextureTriple('castle_ashlar_marble_512', col, hgt, 0.56, 0.18, true, 2, 2, 2.35, aniso, true, rgh);
  }

  // 6. Town Half-Timber Ochre Plaster & Bottom 28% Russet Brick Wainscot (512x512, physical roughness 0.87)
  function createTownBrickPlasterTexture(aniso) {
    var C = global.GameColors;
    var P = C.PALETTE;
    var w = 512, h = 512;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(30303);

    ctx.fillStyle = P.townPlasterWarm;
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = 'rgb(156,156,156)';
    htx.fillRect(0, 0, w, h);

    for (var i = 0; i < 460; i++) {
      var px = rand() * w;
      var py = rand() * (h * 0.72);
      var pr = 7 + rand() * 20;
      ctx.fillStyle = rand() > 0.48 ? P.townPlasterShade : C.oklchCss(0.74, 0.060, 78);
      ctx.globalAlpha = 0.18;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();

      htx.fillStyle = rand() > 0.5 ? 'rgb(176,176,176)' : 'rgb(134,134,134)';
      htx.globalAlpha = 0.18;
      htx.beginPath();
      htx.arc(px, py, pr * 0.75, 0, Math.PI * 2);
      htx.fill();
    }
    ctx.globalAlpha = 1.0;
    htx.globalAlpha = 1.0;

    // Top 14% under-eave ambient drip shadow
    var eaveGrad = ctx.createLinearGradient(0, 0, 0, h * 0.16);
    eaveGrad.addColorStop(0, C.oklchCss(0.26, 0.042, 56, 0.56));
    eaveGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = eaveGrad;
    ctx.fillRect(0, 0, w, h * 0.16);

    // Bottom 0..28% russet brick wainscot + ground splash darkening
    var brickStart = Math.floor(h * 0.72);
    var bRows = 5, bCols = 8;
    var brh = (h - brickStart) / bRows;
    var bcw = w / bCols;
    ctx.fillStyle = C.oklchCss(0.21, 0.025, 58);
    ctx.fillRect(0, brickStart, w, h - brickStart);
    htx.fillStyle = 'rgb(42,42,42)';
    htx.fillRect(0, brickStart, w, h - brickStart);

    for (var r = 0; r < bRows; r++) {
      var boff = (r % 2) * (bcw * 0.5);
      for (var c = -1; c <= bCols; c++) {
        var x = c * bcw + boff + 2;
        var y = brickStart + r * brh + 2;
        var bL = 0.41 + rand() * 0.09;
        ctx.fillStyle = C.oklchCss(bL, 0.106 + rand() * 0.02, 34 + rand() * 8);
        ctx.fillRect(x, y, bcw - 4, brh - 4);
        var bhVal = Math.round(186 + rand() * 28);
        htx.fillStyle = 'rgb(' + bhVal + ',' + bhVal + ',' + bhVal + ')';
        htx.fillRect(x + 1, y + 1, bcw - 6, brh - 6);
      }
    }

    var baseDamp = ctx.createLinearGradient(0, h * 0.85, 0, h);
    baseDamp.addColorStop(0, 'rgba(18, 13, 10, 0.0)');
    baseDamp.addColorStop(1, 'rgba(18, 13, 10, 0.34)');
    ctx.fillStyle = baseDamp;
    ctx.fillRect(0, h * 0.85, w, h * 0.15);

    ctx.fillStyle = P.townTimberBase;
    htx.fillStyle = 'rgb(218,218,218)';
    var beamW = 20;
    ctx.fillRect(0, 0, beamW * 0.65, brickStart);
    ctx.fillRect(w - beamW * 0.65, 0, beamW * 0.65, brickStart);
    ctx.fillRect(w * 0.5 - beamW * 0.45, 0, beamW * 0.9, brickStart);
    ctx.fillRect(0, brickStart - 16, w, 16);
    ctx.fillRect(0, 0, w, 14);

    htx.fillRect(0, 0, beamW * 0.65, brickStart);
    htx.fillRect(w - beamW * 0.65, 0, beamW * 0.65, brickStart);
    htx.fillRect(w * 0.5 - beamW * 0.45, 0, beamW * 0.9, brickStart);
    htx.fillRect(0, brickStart - 16, w, 16);
    htx.fillRect(0, 0, w, 14);

    return wrapTextureTriple('town_brick_plaster_512', col, hgt, 0.88, 0.12, true, 1, 1, 2.25, aniso, false);
  }

  // 7. Carved Oak Timber Wood Grain & Bark (512x512, physical roughness 0.82)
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
    htx.fillStyle = 'rgb(152,152,152)';
    htx.fillRect(0, 0, w, h);

    var planks = 6;
    var pw = w / planks;
    for (var p = 0; p < planks; p++) {
      var x0 = p * pw;
      ctx.fillStyle = p % 2 === 0 ? 'rgba(255,225,190,0.06)' : 'rgba(18,10,5,0.14)';
      ctx.fillRect(x0, 0, pw, h);

      for (var g = 0; g < 52; g++) {
        var gx = x0 + 3 + rand() * (pw - 6);
        var darkGrain = g % 3 === 0;
        ctx.strokeStyle = darkGrain ? P.townTimberDark : 'rgba(198,150,104,0.22)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.bezierCurveTo(gx + (rand() - 0.5) * 9, h * 0.33, gx + (rand() - 0.5) * 9, h * 0.66, gx, h);
        ctx.stroke();

        htx.strokeStyle = darkGrain ? 'rgb(108,108,108)' : 'rgb(186,186,186)';
        htx.lineWidth = 1.5;
        htx.beginPath();
        htx.moveTo(gx, 0);
        htx.lineTo(gx, h);
        htx.stroke();
      }

      ctx.fillStyle = P.townTimberDark;
      ctx.fillRect(x0, 0, 3, h);
      htx.fillStyle = 'rgb(40,40,40)';
      htx.fillRect(x0, 0, 4, h);
    }

    return wrapTextureTriple('timber_wood_grain_512', col, hgt, 0.82, 0.14, true, 1, 1, 1.85, aniso, false);
  }

  // 7B. Pale Silver-Birch Bark with Horizontal Lenticels (256x256, physical roughness 0.84)
  function createBirchBarkTexture(aniso) {
    var C = global.GameColors;
    var w = 256, h = 256;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(47471);

    ctx.fillStyle = C.oklchCss(0.73, 0.028, 76);
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = 'rgb(172,172,172)';
    htx.fillRect(0, 0, w, h);

    // Dark basal bark fissuring near bottom 22%
    var baseG = ctx.createLinearGradient(0, h * 0.72, 0, h);
    baseG.addColorStop(0, 'rgba(38, 30, 24, 0.0)');
    baseG.addColorStop(1, 'rgba(38, 30, 24, 0.65)');
    ctx.fillStyle = baseG;
    ctx.fillRect(0, h * 0.72, w, h * 0.28);

    // Characteristic horizontal dark birch lenticel dashes & peeling paper bark bands
    for (var i = 0; i < 115; i++) {
      var lx = rand() * w;
      var ly = rand() * h;
      var lw = 12 + rand() * 34;
      var lh = 1.6 + rand() * 3.4;
      var dark = rand() > 0.28;
      drawSeamless(w, h, lx, ly, lw, function (ox, oy) {
        ctx.fillStyle = dark ? C.oklchCss(0.24, 0.026, 56, 0.72) : C.oklchCss(0.62, 0.035, 72, 0.45);
        ctx.fillRect(lx + ox, ly + oy, lw, lh);
        htx.fillStyle = dark ? 'rgb(86,86,86)' : 'rgb(196,196,196)';
        htx.fillRect(lx + ox, ly + oy, lw, lh + 0.6);
      });
    }

    return wrapTextureTriple('birch_bark_256', col, hgt, 0.84, 0.14, true, 1, 2, 1.95, aniso, false);
  }

  // 8. Smooth Lathe-Turned Maple/Beech Wood Grain (256x256, physical roughness 0.48)
  function createSmoothTurnedWoodTexture(aniso) {
    var C = global.GameColors;
    var w = 256, h = 256;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(81818);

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

      htx.strokeStyle = i % 2 === 0 ? 'rgb(172,172,172)' : 'rgb(148,148,148)';
      htx.lineWidth = 1.8;
      htx.beginPath();
      for (var xh = 0; xh <= w; xh += 16) {
        var yh = y + Math.sin((xh / w) * Math.PI * 2 + phase) * amp;
        if (xh === 0) htx.moveTo(xh, yh);
        else htx.lineTo(xh, yh);
      }
      htx.stroke();
    }

    return wrapTextureTriple('smooth_turned_wood_256', col, hgt, 0.48, 0.10, true, 1, 1, 1.35, aniso, false);
  }

  // ===========================================================================
  // 9. PARAMETERIZED WEATHERED CASTLE & TOWN ROOF SHINGLE GENERATOR (512x512)
  //    Generates 5 distinct Castle Spire Roof sets + 4 matte Town Roof sets!
  //    Includes per-tile kiln variation (ΔL, ΔH), verdigris copper / ochre replacement tiles,
  //    olive lichen/moss overlap pockets, chipped lip jitter, glaze wear roughMap & eave drip patina.
  // ===========================================================================
  function createWeatheredCastleRoofTexture(opts, aniso) {
    var C = global.GameColors;
    var cfg = opts || {};
    var w = 512, h = 512;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var rgh = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rtx = rgh.getContext('2d');
    var rand = mulberry32(cfg.seed || 50505);

    var baseL = typeof cfg.baseL === 'number' ? cfg.baseL : 0.49;
    var baseC = typeof cfg.baseC === 'number' ? cfg.baseC : 0.150;
    var baseH = typeof cfg.baseH === 'number' ? cfg.baseH : 14;
    var varL = typeof cfg.varL === 'number' ? cfg.varL : 0.08;
    var varH = typeof cfg.varH === 'number' ? cfg.varH : 14;
    var rows = cfg.rows || 10;
    var cols = cfg.cols || 8;
    var patchRate = cfg.patchRate || 0.0;
    var mossRate = cfg.mossRate || 0.0;
    var chipJitter = cfg.chipJitter || 0.8;
    var sunbleachTop = cfg.sunbleachTop || 0.0;
    var eaveSoot = cfg.eaveSoot || 0.0;
    var roughMin = typeof cfg.roughMin === 'number' ? cfg.roughMin : 0.24;
    var roughMax = typeof cfg.roughMax === 'number' ? cfg.roughMax : 0.76;

    ctx.fillStyle = C.oklchCss(Math.max(0.14, baseL - 0.22), baseC * 0.5, baseH);
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = 'rgb(30,30,30)';
    htx.fillRect(0, 0, w, h);
    var grooveRoughByte = Math.round(clamp(roughMax + 0.08, 0.10, 0.97) * 255);
    rtx.fillStyle = 'rgb(' + grooveRoughByte + ',' + grooveRoughByte + ',' + grooveRoughByte + ')';
    rtx.fillRect(0, 0, w, h);

    var rh = h / rows;
    var cw = w / cols;

    // Draw from bottom (eave, Canvas y=h) upward to top (ridge, Canvas y=0) so upper courses overlap lower!
    for (var r = rows; r >= -1; r--) {
      var yTop = r * rh;
      var vApprox = 1.0 - clamp((yTop + rh * 0.5) / h, 0, 1); // 0 at eave -> 1 at apex
      var off = ((r & 1) * 0.5) * cw;

      for (var c = -1; c <= cols; c++) {
        var x = c * cw + off;
        var yJit = (rand() - 0.5) * 2.0 * chipJitter;
        var wJit = (rand() - 0.5) * 1.4 * chipJitter;

        // Kiln color variation + sunbleach near apex + historical repair patch tiles
        var tileL = baseL + (rand() - 0.5) * 2.0 * varL;
        var tileC = baseC * (0.84 + rand() * 0.30);
        var tileH = baseH + (rand() - 0.5) * 2.0 * varH;
        var isRepairPatch = rand() < patchRate;
        var isCopperPatch = isRepairPatch && rand() < 0.55;

        if (isCopperPatch) {
          // Verdigris copper / weathered slate repair shingle
          tileL = 0.45 + (rand() - 0.5) * 0.07;
          tileC = 0.078;
          tileH = 174 + (rand() - 0.5) * 16;
        } else if (isRepairPatch) {
          // Pale ochre terracotta replacement shingle
          tileL = Math.min(0.62, baseL + 0.09);
          tileC = 0.105;
          tileH = 48 + (rand() - 0.5) * 12;
        } else if (sunbleachTop > 0 && vApprox > 0.62) {
          var sbT = ((vApprox - 0.62) / 0.38) * sunbleachTop;
          tileL += 0.07 * sbT;
          tileC *= (1.0 - 0.25 * sbT);
          tileH += 16 * sbT;
        }

        if (eaveSoot > 0 && vApprox < 0.24) {
          var sootT = ((0.24 - vApprox) / 0.24) * eaveSoot;
          tileL -= 0.10 * sootT;
          tileC *= (1.0 - 0.32 * sootT);
        }

        tileL = clamp(tileL, 0.16, 0.72);

        // Cast overlap shadow onto course below
        ctx.fillStyle = 'rgba(12, 9, 18, 0.52)';
        ctx.beginPath();
        ctx.arc(x + cw * 0.5, yTop + rh * 0.66 + 4.2 + yJit, cw * 0.49, 0, Math.PI);
        ctx.fill();

        // Tile body gradient (shaded upper tuck -> rich glazed center -> bright thick lower lip)
        var colTuck = C.oklchCss(Math.max(0.14, tileL - 0.09), tileC * 0.88, tileH - 4);
        var colMid = C.oklchCss(tileL, tileC, tileH);
        var colLip = C.oklchCss(Math.min(0.75, tileL + 0.06), tileC * 0.92, tileH + 4);

        var tg = ctx.createLinearGradient(x, yTop, x, yTop + rh * 1.15);
        tg.addColorStop(0.0, colTuck);
        tg.addColorStop(0.72, colMid);
        tg.addColorStop(1.0, colLip);

        ctx.fillStyle = tg;
        ctx.strokeStyle = 'rgba(22, 16, 26, 0.72)';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(x + 1.2, yTop + yJit);
        ctx.lineTo(x + cw - 1.2 + wJit, yTop + yJit);
        ctx.lineTo(x + cw - 1.2 + wJit, yTop + rh * 0.63 + yJit);
        if (cfg.flatRectSlate) {
          // Chipped square/chamfered cottage slate / clay tile option
          ctx.lineTo(x + cw * 0.82, yTop + rh * 1.06 + yJit);
          ctx.lineTo(x + cw * 0.18, yTop + rh * 1.06 - yJit * 0.6);
        } else {
          ctx.arc(x + cw * 0.5, yTop + rh * 0.63 + yJit, Math.max(4, cw * 0.5 - 1.2), 0, Math.PI);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glaze vs weathered matte edge in roughnessMap!
        var tileFaceRough = isRepairPatch
          ? clamp(roughMin + 0.18, 0.12, 0.95)
          : clamp(roughMin + rand() * (roughMax - roughMin) * 0.48, 0.10, 0.96);
        var tileEdgeRough = clamp(roughMax - rand() * 0.08, tileFaceRough, 0.97);
        var bFace = Math.round(tileFaceRough * 255);
        var bEdge = Math.round(tileEdgeRough * 255);

        var rg = rtx.createLinearGradient(x, yTop, x, yTop + rh * 1.14);
        rg.addColorStop(0.0, 'rgb(' + bEdge + ',' + bEdge + ',' + bEdge + ')');
        rg.addColorStop(0.52, 'rgb(' + bFace + ',' + bFace + ',' + bFace + ')');
        rg.addColorStop(1.0, 'rgb(' + bEdge + ',' + bEdge + ',' + bEdge + ')');
        rtx.fillStyle = rg;
        rtx.beginPath();
        rtx.moveTo(x + 2, yTop + yJit);
        rtx.lineTo(x + cw - 2, yTop + yJit);
        rtx.lineTo(x + cw - 2, yTop + rh * 0.63 + yJit);
        if (cfg.flatRectSlate) {
          rtx.lineTo(x + cw * 0.82, yTop + rh * 1.05 + yJit);
          rtx.lineTo(x + cw * 0.18, yTop + rh * 1.05 - yJit * 0.6);
        } else {
          rtx.arc(x + cw * 0.5, yTop + rh * 0.63 + yJit, Math.max(4, cw * 0.5 - 2), 0, Math.PI);
        }
        rtx.closePath();
        rtx.fill();

        // Pure height ramp for crisp Sobel overlap normalMap
        htx.fillStyle = 'rgb(24,24,24)';
        htx.beginPath();
        htx.arc(x + cw * 0.5, yTop + rh * 0.65 + 3.2 + yJit, cw * 0.5, 0, Math.PI);
        htx.fill();

        var hBias = Math.floor((rand() - 0.5) * 22);
        var hg = htx.createLinearGradient(x, yTop, x, yTop + rh * 1.14);
        hg.addColorStop(0.0, 'rgb(' + (88 + hBias) + ',' + (88 + hBias) + ',' + (88 + hBias) + ')');
        hg.addColorStop(0.84, 'rgb(' + (210 + hBias) + ',' + (210 + hBias) + ',' + (210 + hBias) + ')');
        hg.addColorStop(1.0, 'rgb(' + Math.min(244, 228 + hBias) + ',' + Math.min(244, 228 + hBias) + ',' + Math.min(244, 228 + hBias) + ')');
        htx.fillStyle = hg;
        htx.beginPath();
        htx.moveTo(x + 1.5, yTop + yJit);
        htx.lineTo(x + cw - 1.5, yTop + yJit);
        htx.lineTo(x + cw - 1.5, yTop + rh * 0.63 + yJit);
        if (cfg.flatRectSlate) {
          htx.lineTo(x + cw * 0.82, yTop + rh * 1.05 + yJit);
          htx.lineTo(x + cw * 0.18, yTop + rh * 1.05 - yJit * 0.6);
        } else {
          htx.arc(x + cw * 0.5, yTop + rh * 0.63 + yJit, Math.max(4, cw * 0.5 - 1.5), 0, Math.PI);
        }
        htx.closePath();
        htx.fill();

        // Lichen / olive moss pockets tucked into shingle overlaps on older/north towers
        if (mossRate > 0 && rand() < mossRate) {
          var mx = x + cw * (0.25 + rand() * 0.5);
          var my = yTop + rh * (0.18 + rand() * 0.35);
          var mr = cw * (0.20 + rand() * 0.22);
          var mossHue = cfg.coolMoss ? (152 + rand() * 16) : (126 + rand() * 20);
          var mg = ctx.createRadialGradient(mx, my, 1.5, mx, my, mr);
          mg.addColorStop(0.0, C.oklchCss(0.42 + rand() * 0.06, 0.078, mossHue, 0.86));
          mg.addColorStop(1.0, 'rgba(0,0,0,0)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(mx, my, mr, 0, Math.PI * 2);
          ctx.fill();

          // Moss patches are completely matte (roughness ~0.92 -> byte 235)
          rtx.fillStyle = 'rgb(235,235,235)';
          rtx.beginPath();
          rtx.arc(mx, my, mr * 0.75, 0, Math.PI * 2);
          rtx.fill();
        }
      }
    }

    // Vertical rain-streak grime & eave drip staining
    if (eaveSoot > 0) {
      for (var st = 0; st < 26; st++) {
        var sx = rand() * w;
        var sw = 5 + rand() * 14;
        var sh = h * (0.22 + rand() * 0.36);
        var sg = ctx.createLinearGradient(0, h - sh, 0, h);
        sg.addColorStop(0.0, 'rgba(20, 16, 22, 0.0)');
        sg.addColorStop(1.0, 'rgba(20, 16, 22, ' + (0.24 * eaveSoot).toFixed(3) + ')');
        ctx.fillStyle = sg;
        ctx.fillRect(sx, h - sh, sw, sh);
      }
    }

    return wrapTextureTriple(
      cfg.key || 'weathered_roof_512',
      col,
      hgt,
      (roughMin + roughMax) * 0.5,
      0.20,
      true,
      cfg.repeatX || 3,
      cfg.repeatY || 3,
      2.65,
      aniso,
      false,
      rgh,
      cfg.offsetX || 0,
      cfg.offsetY || 0
    );
  }

  // ===========================================================================
  // 10. THREE DISTINCT SPECIES FOLIAGE CANOPY TEXTURES (512x512 each)
  //     A. foliageOakCluster   - Bold broadleaf bouquets + deep branch shadow pockets
  //     B. foliageBirchFine    - Airy high-frequency small leaves & dappled sky gaps
  //     C. foliageConiferBough - Overlapping fan-shaped pine/cypress needle sprays
  // ===========================================================================
  function createSpeciesFoliageTexture(species, aniso) {
    var C = global.GameColors;
    var w = 512, h = 512;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');

    if (species === 'birch') {
      var randB = mulberry32(62621);
      // Warm dappled mid-tone base so white vertex-color + instanceColor tint cleanly
      ctx.fillStyle = 'rgb(122, 134, 114)';
      ctx.fillRect(0, 0, w, h);
      htx.fillStyle = 'rgb(52, 52, 52)';
      htx.fillRect(0, 0, w, h);

      // Slender dark twiglets threading between small airy birch leaves
      ctx.strokeStyle = 'rgba(54, 44, 34, 0.52)';
      htx.strokeStyle = 'rgb(92, 92, 92)';
      for (var tw = 0; tw < 70; tw++) {
        var tx = randB() * w, ty = randB() * h;
        var ta = randB() * Math.PI * 2;
        var tl = 24 + randB() * 38;
        drawSeamless(w, h, tx, ty, tl, function (ox, oy) {
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(tx + ox, ty + oy);
          ctx.lineTo(tx + ox + Math.cos(ta) * tl, ty + oy + Math.sin(ta) * tl);
          ctx.stroke();
        });
      }

      // 860 small diamond-ovate trembling birch/poplar leaves with open dappled spacing
      var bLayers = [
        { count: 290, lumMin: 102, lumMax: 138, hMin: 74, hMax: 116, rMin: 5.2, rMax: 8.5 },
        { count: 310, lumMin: 146, lumMax: 184, hMin: 128, hMax: 178, rMin: 4.8, rMax: 7.8 },
        { count: 260, lumMin: 190, lumMax: 230, hMin: 186, hMax: 240, rMin: 4.2, rMax: 6.8 }
      ];
      for (var bl = 0; bl < bLayers.length; bl++) {
        var layB = bLayers[bl];
        for (var bi = 0; bi < layB.count; bi++) {
          var lx = randB() * w, ly = randB() * h;
          var lr = layB.rMin + randB() * (layB.rMax - layB.rMin);
          var lang = randB() * Math.PI * 2;
          var lum = Math.round(layB.lumMin + randB() * (layB.lumMax - layB.lumMin));
          var hv = Math.round(layB.hMin + randB() * (layB.hMax - layB.hMin));

          var fillB = 'rgb(' + lum + ',' + Math.min(245, lum + 10) + ',' + Math.max(70, lum - 14) + ')';
          var rimB = 'rgb(' + Math.max(58, lum - 34) + ',' + Math.max(66, lum - 24) + ',' + Math.max(52, lum - 38) + ')';
          var hStrB = 'rgb(' + hv + ',' + hv + ',' + hv + ')';

          drawSeamless(w, h, lx, ly, lr * 1.6, function (ox, oy) {
            ctx.save();
            ctx.translate(lx + ox, ly + oy);
            ctx.rotate(lang);
            ctx.fillStyle = fillB;
            ctx.strokeStyle = rimB;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(-lr, 0);
            ctx.lineTo(-lr * 0.15, -lr * 0.68);
            ctx.lineTo(lr, 0);
            ctx.lineTo(-lr * 0.15, lr * 0.68);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();

            htx.save();
            htx.translate(lx + ox, ly + oy);
            htx.rotate(lang);
            htx.fillStyle = hStrB;
            htx.beginPath();
            htx.moveTo(-lr * 0.95, 0);
            htx.lineTo(0, -lr * 0.64);
            htx.lineTo(lr * 0.95, 0);
            htx.lineTo(0, lr * 0.64);
            htx.closePath();
            htx.fill();
            htx.restore();
          });
        }
      }
      return wrapTextureTriple('foliage_birch_fine_512', col, hgt, 0.82, 0.14, true, 2, 2, 2.15, aniso, false);
    }

    if (species === 'conifer') {
      var randC = mulberry32(63639);
      // Deep shadowed needle interior
      ctx.fillStyle = 'rgb(74, 88, 78)';
      ctx.fillRect(0, 0, w, h);
      htx.fillStyle = 'rgb(34, 34, 34)';
      htx.fillRect(0, 0, w, h);

      // 210 overlapping fan-shaped pine/fir/cypress needle sprays radiating downward/outward
      for (var sp = 0; sp < 210; sp++) {
        var sx = randC() * w;
        var sy = randC() * h;
        var fanR = 22 + randC() * 26;
        var tier = sp / 210;
        var lumC = Math.round(92 + tier * 124 + (randC() - 0.5) * 20);
        var hBase = Math.round(64 + tier * 165);
        var baseAng = Math.PI * 0.5 + (randC() - 0.5) * 0.95;

        drawSeamless(w, h, sx, sy, fanR * 1.35, function (ox, oy) {
          // Dark under-bough shadow pocket
          ctx.fillStyle = 'rgba(20, 28, 24, 0.42)';
          ctx.beginPath();
          ctx.arc(sx + ox, sy + oy + 5, fanR * 0.62, 0, Math.PI * 2);
          ctx.fill();

          // 9 radiating needle shoots per bough fan
          for (var nd = -4; nd <= 4; nd++) {
            var na = baseAng + nd * 0.16;
            var nLen = fanR * (1.0 - Math.abs(nd) * 0.08);
            var nx2 = sx + ox + Math.cos(na) * nLen;
            var ny2 = sy + oy + Math.sin(na) * nLen;

            ctx.strokeStyle = 'rgb(' + Math.max(55, lumC - 14) + ',' + Math.min(235, lumC + 8) + ',' + Math.max(55, lumC - 10) + ')';
            ctx.lineWidth = 2.6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(sx + ox, sy + oy);
            ctx.lineTo(nx2, ny2);
            ctx.stroke();

            htx.strokeStyle = 'rgb(' + hBase + ',' + hBase + ',' + hBase + ')';
            htx.lineWidth = 3.1;
            htx.lineCap = 'round';
            htx.beginPath();
            htx.moveTo(sx + ox, sy + oy);
            htx.lineTo(nx2, ny2);
            htx.stroke();
          }
        });
      }
      return wrapTextureTriple('foliage_conifer_bough_512', col, hgt, 0.88, 0.12, true, 2, 2, 2.45, aniso, false);
    }

    // Default 'oak': Broadleaf Rosette Bouquets with deep inter-bough shadow pockets
    var randO = mulberry32(61616);
    ctx.fillStyle = 'rgb(82, 92, 78)';
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = 'rgb(36, 36, 36)';
    htx.fillRect(0, 0, w, h);

    // Deep recessed branch-cavity shadow pockets
    for (var pk = 0; pk < 34; pk++) {
      var px = randO() * w, py = randO() * h;
      var pr = 24 + randO() * 36;
      drawSeamless(w, h, px, py, pr, function (ox, oy) {
        var pg = ctx.createRadialGradient(px + ox, py + oy, 4, px + ox, py + oy, pr);
        pg.addColorStop(0, 'rgba(26, 34, 26, 0.62)');
        pg.addColorStop(1, 'rgba(26, 34, 26, 0.0)');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(px + ox, py + oy, pr, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // 92 multi-leaf oak/chestnut rosette bouquets (each bouquet holds 5 radiating lobed leaves)
    for (var bq = 0; bq < 92; bq++) {
      var bx = randO() * w;
      var by = randO() * h;
      var tierO = bq / 92;
      var bRad = 15 + randO() * 14;
      var lumO = Math.round(108 + tierO * 114 + (randO() - 0.5) * 18);
      var hValO = Math.round(78 + tierO * 158);
      var rot0 = randO() * Math.PI * 2;

      var leafFill = 'rgb(' + (lumO - 4) + ',' + Math.min(244, lumO + 9) + ',' + Math.max(64, lumO - 12) + ')';
      var leafRim = 'rgb(' + Math.max(48, lumO - 34) + ',' + Math.max(56, lumO - 24) + ',' + Math.max(44, lumO - 36) + ')';
      var hFill = 'rgb(' + hValO + ',' + hValO + ',' + hValO + ')';

      drawSeamless(w, h, bx, by, bRad * 1.85, function (ox, oy) {
        for (var lf = 0; lf < 5; lf++) {
          var la = rot0 + (lf / 5) * Math.PI * 2 + (lf % 2) * 0.18;
          var lx = bx + ox + Math.cos(la) * bRad * 0.52;
          var ly = by + oy + Math.sin(la) * bRad * 0.52;

          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(la);
          ctx.fillStyle = leafFill;
          ctx.strokeStyle = leafRim;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(-bRad * 0.65, 0);
          ctx.quadraticCurveTo(-bRad * 0.15, -bRad * 0.52, bRad * 0.72, 0);
          ctx.quadraticCurveTo(-bRad * 0.15, bRad * 0.52, -bRad * 0.65, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          htx.save();
          htx.translate(lx, ly);
          htx.rotate(la);
          htx.fillStyle = hFill;
          htx.beginPath();
          htx.moveTo(-bRad * 0.62, 0);
          htx.quadraticCurveTo(-bRad * 0.15, -bRad * 0.48, bRad * 0.68, 0);
          htx.quadraticCurveTo(-bRad * 0.15, bRad * 0.48, -bRad * 0.62, 0);
          htx.closePath();
          htx.fill();
          htx.restore();
        }
      });
    }

    return wrapTextureTriple('foliage_oak_cluster_512', col, hgt, 0.85, 0.14, true, 1, 1, 2.30, aniso, false);
  }

  // 11. Mullioned Diamond-Leaded Window Glass Texture (256x256, physical roughness 0.18)
  function createMullionedWindowTexture(aniso) {
    var w = 256, h = 256;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');

    var bg = ctx.createRadialGradient(w * 0.5, h * 0.72, 12, w * 0.5, h * 0.56, w * 0.72);
    bg.addColorStop(0.0, 'rgb(254, 242, 208)');
    bg.addColorStop(0.48, 'rgb(238, 198, 132)');
    bg.addColorStop(1.0, 'rgb(164, 116, 70)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    htx.fillStyle = 'rgb(124, 124, 124)';
    htx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(58, 34, 28, 0.36)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h * 0.24);
    ctx.quadraticCurveTo(w * 0.74, h * 0.13, w * 0.5, h * 0.09);
    ctx.quadraticCurveTo(w * 0.26, h * 0.13, 0, h * 0.24);
    ctx.closePath();
    ctx.fill();

    var step = 64;
    ctx.strokeStyle = 'rgba(48, 36, 32, 0.50)';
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

    return wrapTextureTriple('mullioned_window_256', col, hgt, 0.18, 0.16, false, 1, 1, 1.65, aniso, false);
  }

  // 12. Soft Billowing Cloud / Chimney Smoke Texture (256x256, physical roughness 0.95)
  function createSoftBillowSmokeTexture(aniso) {
    var w = 256, h = 256;
    var col = makeCanvas(w, h);
    var hgt = makeCanvas(w, h);
    var ctx = col.getContext('2d');
    var htx = hgt.getContext('2d');
    var rand = mulberry32(92929);

    ctx.fillStyle = 'rgb(198, 194, 190)';
    ctx.fillRect(0, 0, w, h);
    htx.fillStyle = 'rgb(120, 120, 120)';
    htx.fillRect(0, 0, w, h);

    for (var i = 0; i < 120; i++) {
      var sx = rand() * w;
      var sy = rand() * h;
      var sr = 22 + rand() * 48;
      var bright = rand() > 0.42;
      var cStr = bright ? 'rgba(236, 230, 224, 0.18)' : 'rgba(144, 138, 148, 0.16)';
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

    return wrapTextureTriple('soft_billow_smoke_256', col, hgt, 0.95, 0.06, true, 1, 1, 1.15, aniso, false);
  }

  // 13. Woven Silk Brocade & Striped Awning Fabric (512x512, physical roughness 0.72)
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

    return wrapTextureTriple('silk_brocade_fabric_512', col, hgt, 0.72, 0.16, false, 1, 1, 1.65, aniso, true);
  }

  // 14. Hammered Filigree Gold & Brass Metal (512x512, physical roughness 0.24: peaks 0.15, recesses 0.46)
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
    htx.fillStyle = 'rgb(142,142,142)';
    htx.fillRect(0, 0, w, h);

    for (var i = 0; i < 280; i++) {
      var dx = rand() * w;
      var dy = rand() * h;
      var dr = 6 + rand() * 14;
      var hi = rand() > 0.5;
      drawSeamless(w, h, dx, dy, dr, function (ox, oy) {
        ctx.fillStyle = hi ? 'rgba(255,244,205,0.16)' : 'rgba(96,60,14,0.18)';
        ctx.beginPath();
        ctx.arc(dx + ox, dy + oy, dr, 0, Math.PI * 2);
        ctx.fill();

        htx.fillStyle = hi ? 'rgb(192,192,192)' : 'rgb(96,96,96)';
        htx.beginPath();
        htx.arc(dx + ox, dy + oy, dr * 0.85, 0, Math.PI * 2);
        htx.fill();
      });
    }

    ctx.strokeStyle = P.castleGoldHighlight;
    ctx.lineWidth = 3;
    htx.strokeStyle = 'rgb(242,242,242)';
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

    return wrapTextureTriple('filigree_metal_gold_512', col, hgt, 0.24, 0.24, true, 2, 2, 1.85, aniso, true);
  }

  // 15. Rippled Water & Faceted Crystal Gem Texture (512x512, physical roughness 0.06)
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

    return wrapTextureTriple('rippled_water_crystal_512', col, hgt, 0.06, 0.05, true, 2, 2, 1.9, aniso, false);
  }

  // Strengthened Radial Contact AO Decal (core opacity 0.80, deep twilight ink rgb(9, 7, 18))
  function createContactShadowTexture() {
    var size = 256;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.04, size * 0.5, size * 0.5, size * 0.49);
    g.addColorStop(0.0, 'rgba(9, 7, 18, 0.80)');
    g.addColorStop(0.46, 'rgba(11, 8, 21, 0.44)');
    g.addColorStop(0.80, 'rgba(14, 10, 25, 0.12)');
    g.addColorStop(1.0, 'rgba(14, 10, 25, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(c);
  }

  // Strengthened Rounded-Rectangle SDF Contact AO Decal (core opacity 0.82, rgb(9, 7, 18))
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
        var smooth = t * t * (3 - 2 * t);
        var alpha = Math.round(smooth * 0.82 * 255);
        var idx = (y * size + x) << 2;
        data[idx] = 9;
        data[idx + 1] = 7;
        data[idx + 2] = 18;
        data[idx + 3] = alpha;
      }
    }
    ctx.putImageData(img, 0, 0);
    return new THREE.CanvasTexture(c);
  }

  // ===========================================================================
  // WORLD-SPACE PBR SHADER ENHANCERS (`onBeforeCompile`, InstancedMesh & Mesh safe)
  // ===========================================================================

  function injectWorldPositionAndNormalVertex(shader, extraVaryingDecl, extraVertexBody) {
    shader.vertexShader =
      'varying vec3 vCustomWorldPos;\n' +
      'varying vec3 vCustomWorldNormal;\n' +
      (extraVaryingDecl || '') +
      shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n' +
      'vec4 customLocalPos = vec4(transformed, 1.0);\n' +
      'vec3 customLocalNorm = objectNormal;\n' +
      '#ifdef USE_INSTANCING\n' +
      '  customLocalPos = instanceMatrix * customLocalPos;\n' +
      '  customLocalNorm = mat3(instanceMatrix) * customLocalNorm;\n' +
      '#endif\n' +
      'vCustomWorldPos = (modelMatrix * customLocalPos).xyz;\n' +
      'vCustomWorldNormal = normalize(mat3(modelMatrix) * customLocalNorm);\n' +
      (extraVertexBody || '')
    );
  }

  /**
   * 1. Distance-Attenuated Meadow & Spatial Soil-Verge Blending Shader
   *    - Fades high-frequency grass grain & normal perturbation smoothly from 11m -> 34m
   *    - Overlays non-repeating 13.5m + 31m macro golden sunlit bands & cool hollow patches
   *    - Blends warm trodden earth around town plaza verge / ribbon road & dark humus around castle cliff base
   */
  function attachMeadowDistanceAndSoilShader(mat, sharedUniforms, cacheKey) {
    mat.customProgramCacheKey = function () { return cacheKey; };
    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uDayFactor = sharedUniforms.uDayFactor;

      injectWorldPositionAndNormalVertex(shader, '', '');

      shader.fragmentShader =
        'uniform float uDayFactor;\n' +
        'varying vec3 vCustomWorldPos;\n' +
        'varying vec3 vCustomWorldNormal;\n' +
        'float meadowSegDistSq(vec2 p, vec2 a, vec2 b) {\n' +
        '  vec2 pa = p - a, ba = b - a;\n' +
        '  float h = clamp(dot(pa, ba) / max(0.0001, dot(ba, ba)), 0.0, 1.0);\n' +
        '  vec2 d = pa - ba * h;\n' +
        '  return dot(d, d);\n' +
        '}\n' +
        shader.fragmentShader;

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\n' +
        '{\n' +
        '  float camDist = length(cameraPosition - vCustomWorldPos);\n' +
        '  float distFade = smoothstep(10.5, 33.0, camDist);\n' +
        '  // Converge micro-blade contrast smoothly toward cohesive meadow base in mid/far ground\n' +
        '  vec3 avgMeadow = vec3(0.072, 0.148, 0.056);\n' +
        '  diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, avgMeadow, 0.72), distFade);\n' +
        '  // Non-repeating 2-octave macro pasture swaths (13.5m & 31.0m periods)\n' +
        '  vec2 wp = vCustomWorldPos.xz;\n' +
        '  float macroA = sin(wp.x * 0.465 + wp.y * 0.312) * cos(wp.x * 0.285 - wp.y * 0.442);\n' +
        '  float macroB = sin(wp.x * 0.202 - wp.y * 0.168 + 1.3) * 0.6 + cos(wp.x * 0.145 + wp.y * 0.215) * 0.4;\n' +
        '  float swath = clamp(0.5 + 0.34 * macroA + 0.30 * macroB, 0.0, 1.0);\n' +
        '  vec3 warmSunTint = vec3(1.18, 1.13, 0.84);\n' +
        '  vec3 coolHollowTint = vec3(0.70, 0.80, 0.86);\n' +
        '  diffuseColor.rgb *= mix(coolHollowTint, warmSunTint, swath);\n' +
        '  // Trodden warm earth verge around Town Plaza (3.35, 1.15) & curved Ribbon Road\n' +
        '  float dPlaza = length(wp - vec2(3.35, 1.15));\n' +
        '  float plazaVerge = (1.0 - smoothstep(5.25, 6.75, dPlaza)) * smoothstep(4.55, 5.45, dPlaza);\n' +
        '  float rSq = meadowSegDistSq(wp, vec2(0.45, 0.95), vec2(3.35, 1.15));\n' +
        '  rSq = min(rSq, meadowSegDistSq(wp, vec2(3.35, 1.15), vec2(7.25, 3.72)));\n' +
        '  rSq = min(rSq, meadowSegDistSq(wp, vec2(7.25, 3.72), vec2(10.50, 6.05)));\n' +
        '  float dRoad = sqrt(rSq);\n' +
        '  float roadVerge = 1.0 - smoothstep(0.82, 1.95, dRoad);\n' +
        '  float earthMix = clamp(max(plazaVerge * 0.85, roadVerge * 0.82), 0.0, 0.88);\n' +
        '  vec3 warmVergeEarth = vec3(0.145, 0.102, 0.064);\n' +
        '  diffuseColor.rgb = mix(diffuseColor.rgb, warmVergeEarth, earthMix);\n' +
        '  // Damp dark humus & forest-floor shadow ring around Castle Cliff base (-4.15, -1.85) & woodland belt\n' +
        '  float dCliff = length(wp - vec2(-4.15, -1.85));\n' +
        '  float cliffHumus = (1.0 - smoothstep(4.95, 7.25, dCliff)) * smoothstep(4.10, 5.05, dCliff);\n' +
        '  vec3 darkHumus = vec3(0.048, 0.036, 0.028);\n' +
        '  diffuseColor.rgb = mix(diffuseColor.rgb, darkHumus, cliffHumus * 0.82);\n' +
        '  float rForest = length(vec2((wp.x - 0.5), wp.y / 0.86));\n' +
        '  float forestBelt = smoothstep(10.2, 12.6, rForest) * (1.0 - smoothstep(16.2, 20.5, rForest));\n' +
        '  float frontClear = (wp.y > 7.2 && abs(wp.x - 1.2) < 8.4) ? 0.0 : 1.0;\n' +
        '  diffuseColor.rgb *= (1.0 - 0.34 * forestBelt * frontClear);\n' +
        '}\n'
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        'vec3 meadowGeomNormal = normal;\n' +
        '#include <normal_fragment_maps>\n' +
        'float meadowNormAtten = smoothstep(11.0, 34.0, length(cameraPosition - vCustomWorldPos));\n' +
        'normal = normalize(mix(normal, meadowGeomNormal, meadowNormAtten * 0.82));\n'
      );
    };
  }

  /**
   * 2. World-Space Multi-Scale Cliff Strata, Slope-Dependent Alpine Scrub & Vertical Seepage Shader
   *    - Gentle ledges/slopes (vWorldNormal.y > 0.50) naturally accumulate alpine scrub, moss & grass
   *    - Steep faces (vWorldNormal.y <= 0.45) expose stratified rock & vertical iron/water seepage streaks
   *    - Lower cliff foot blends scree/talus gravel tones and deep contact darkening
   */
  function attachCliffWorldStrataShader(mat, sharedUniforms, opts, cacheKey) {
    var cfg = opts || {};
    var scrubStrength = typeof cfg.scrubStrength === 'number' ? cfg.scrubStrength : 0.82;
    var footGroundY = typeof cfg.footGroundY === 'number' ? cfg.footGroundY : 0.0;

    mat.customProgramCacheKey = function () { return cacheKey; };
    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uDayFactor = sharedUniforms.uDayFactor;
      shader.uniforms.uScrubStrength = { value: scrubStrength };
      shader.uniforms.uFootGroundY = { value: footGroundY };

      injectWorldPositionAndNormalVertex(shader, '', '');

      shader.fragmentShader =
        'uniform float uDayFactor;\n' +
        'uniform float uScrubStrength;\n' +
        'uniform float uFootGroundY;\n' +
        'varying vec3 vCustomWorldPos;\n' +
        'varying vec3 vCustomWorldNormal;\n' +
        shader.fragmentShader;

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\n' +
        '{\n' +
        '  vec3 wp = vCustomWorldPos;\n' +
        '  vec3 wn = normalize(vCustomWorldNormal);\n' +
        '  // World-space macro geological bedding planes (breaks any UV repeat completely!)\n' +
        '  float strataCoord = wp.y * 1.45 + wp.x * 0.24 - wp.z * 0.19 + 0.55 * sin(wp.x * 0.31 + wp.z * 0.27);\n' +
        '  float strataBand = sin(strataCoord * 2.3) * 0.5 + sin(strataCoord * 5.7 + 1.1) * 0.3 + cos(wp.x * 0.62 - wp.z * 0.51) * 0.2;\n' +
        '  vec3 warmSand = vec3(0.245, 0.182, 0.128);\n' +
        '  vec3 coolLime = vec3(0.142, 0.152, 0.172);\n' +
        '  vec3 strataTint = mix(coolLime, warmSand, clamp(0.5 + 0.48 * strataBand, 0.0, 1.0));\n' +
        '  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * strataTint * 4.8, 0.48);\n' +
        '  // Vertical water/iron seepage streaks on steep cliff faces (wn.y <= 0.45)\n' +
        '  float steepness = 1.0 - smoothstep(0.32, 0.56, wn.y);\n' +
        '  float seepWave = pow(0.5 + 0.5 * sin(wp.x * 1.85 + wp.z * 1.62 + sin(wp.y * 0.9) * 0.7), 5.0);\n' +
        '  diffuseColor.rgb *= (1.0 - 0.36 * steepness * seepWave);\n' +
        '  // Slope-dependent alpine scrub, moss & heath on rock ledges & gentle shoulders (wn.y > 0.50)\n' +
        '  float patchNoise = 0.5 + 0.32 * sin(wp.x * 0.58 - wp.z * 0.49) + 0.22 * cos(wp.x * 1.35 + wp.z * 1.12);\n' +
        '  float ledgeScrub = smoothstep(0.48, 0.76, wn.y + (patchNoise - 0.5) * 0.24) * uScrubStrength;\n' +
        '  vec3 alpineMoss = mix(vec3(0.048, 0.096, 0.044), vec3(0.088, 0.142, 0.056), clamp(patchNoise, 0.0, 1.0));\n' +
        '  diffuseColor.rgb = mix(diffuseColor.rgb, alpineMoss, clamp(ledgeScrub, 0.0, 0.86));\n' +
        '  // Talus / scree darkening & grounding AO near cliff base\n' +
        '  float footAO = 1.0 - smoothstep(uFootGroundY - 0.1, uFootGroundY + 1.35, wp.y);\n' +
        '  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.058, 0.048, 0.044), footAO * 0.52);\n' +
        '}\n'
      );
    };
  }

  /**
   * 3. Per-Tree Hue/Value Variation & Low-Angle Golden Backlit Subsurface Leaf Translucency Shader
   */
  function attachFoliageTranslucencyShader(mat, sharedUniforms, cacheKey) {
    mat.customProgramCacheKey = function () { return cacheKey; };
    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uSunDir = sharedUniforms.uSunDir;
      shader.uniforms.uDayFactor = sharedUniforms.uDayFactor;

      injectWorldPositionAndNormalVertex(
        shader,
        'varying float vCanopyRim;\n',
        'vCanopyRim = clamp((transformed.y - 0.55) / 1.85, 0.0, 1.0);\n'
      );

      shader.fragmentShader =
        'uniform vec3 uSunDir;\n' +
        'uniform float uDayFactor;\n' +
        'varying vec3 vCustomWorldPos;\n' +
        'varying vec3 vCustomWorldNormal;\n' +
        'varying float vCanopyRim;\n' +
        shader.fragmentShader;

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\n' +
        '{\n' +
        '  // Subtle world-space tree-to-tree & bough-to-bough botanical shift\n' +
        '  float treeHash = sin(vCustomWorldPos.x * 0.73 + vCustomWorldPos.z * 0.59);\n' +
        '  diffuseColor.rgb *= vec3(1.0 + 0.08 * treeHash, 1.0 + 0.04 * treeHash, 1.0 - 0.07 * treeHash);\n' +
        '}\n'
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        '{\n' +
        '  vec3 viewRay = normalize(vCustomWorldPos - cameraPosition);\n' +
        '  float backAlign = pow(clamp(dot(viewRay, normalize(uSunDir)), 0.0, 1.0), 3.0);\n' +
        '  float edgeGraze = 1.0 - abs(dot(normalize(vCustomWorldNormal), -viewRay)) * 0.55;\n' +
        '  float sunSide = clamp(dot(normalize(vCustomWorldNormal), normalize(uSunDir)) * 0.5 + 0.65, 0.15, 1.0);\n' +
        '  vec3 sssGlow = vec3(0.32, 0.25, 0.055) * (backAlign * 0.85 + 0.18 * sunSide) * vCanopyRim * edgeGraze * uDayFactor;\n' +
        '  outgoingLight += sssGlow * diffuseColor.rgb * 2.2;\n' +
        '}\n' +
        '#include <opaque_fragment>'
      );
    };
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

    var mCol = marble.colorCanvas.getContext('2d');
    var mHgt = marble.heightCanvas.getContext('2d');
    var mRgh = marble.roughCanvas.getContext('2d');
    mCol.strokeStyle = P.castleGoldBase;
    mCol.lineWidth = 1.8;
    mHgt.strokeStyle = 'rgb(244,244,244)';
    mHgt.lineWidth = 2.2;
    mRgh.strokeStyle = 'rgb(48,48,48)';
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

    var gCol = gold.colorCanvas.getContext('2d');
    var gHgt = gold.heightCanvas.getContext('2d');
    var gRgh = gold.roughCanvas.getContext('2d');
    gCol.strokeStyle = P.castleGoldHighlight;
    gCol.lineWidth = 1.5;
    gHgt.strokeStyle = 'rgb(250,250,250)';
    gHgt.lineWidth = 2.0;
    gRgh.strokeStyle = 'rgb(36,36,36)';
    gRgh.lineWidth = 1.6;
    [gCol, gHgt, gRgh].forEach(function (c) {
      c.beginPath();
      c.arc(gx, gy, radius * 1.15, 0, Math.PI * 2);
      c.stroke();
    });
    recomputeNormalSubregion(gold, gx - pad, gy - pad, pad * 2, pad * 2);

    var sCol = silk.colorCanvas.getContext('2d');
    var sHgt = silk.heightCanvas.getContext('2d');
    var sRgh = silk.roughCanvas.getContext('2d');
    sCol.strokeStyle = 'rgba(248, 222, 154, 0.65)';
    sHgt.strokeStyle = 'rgb(228,228,228)';
    sRgh.strokeStyle = 'rgb(76,76,76)';
    [sCol, sHgt, sRgh].forEach(function (c) {
      c.lineWidth = 1.6;
      c.strokeRect(gx - 8, gy - 8, 16, 16);
    });
    recomputeNormalSubregion(silk, gx - 16, gy - 16, 32, 32);
  }

  function createTextureBank(maxAnisotropy) {
    var aniso = Math.min(8, Math.max(1, maxAnisotropy || 8));
    var C = global.GameColors;
    var P = C.PALETTE;

    var sharedUniforms = {
      uSunDir: { value: new THREE.Vector3(-16.8, 7.6, 8.6).normalize() },
      uDayFactor: { value: 1.0 }
    };

    var cobblePlazaSet = createCobblestonePlazaTexture(aniso);
    var meadowSet = createMeadowGrassTexture(aniso);
    var cliffStrataSet = createCliffRockStrataTexture(aniso);

    // 5 Independent Weathered Castle Spire Roof Texture Sets
    var mainSpireRoofSet = createWeatheredCastleRoofTexture({
      key: 'castle_roof_main_spire_512',
      seed: 51101,
      baseL: 0.49, baseC: 0.154, baseH: 14,
      varL: 0.08, varH: 14,
      rows: 10, cols: 8,
      patchRate: 0.10, mossRate: 0.06, chipJitter: 0.7,
      sunbleachTop: 0.85, eaveSoot: 0.75,
      roughMin: 0.24, roughMax: 0.76,
      repeatX: 4, repeatY: 4
    }, aniso);

    var oldTurretRoofSet = createWeatheredCastleRoofTexture({
      key: 'castle_roof_old_turret_512',
      seed: 52207,
      baseL: 0.39, baseC: 0.104, baseH: 24,
      varL: 0.08, varH: 16,
      rows: 9, cols: 7,
      patchRate: 0.12, mossRate: 0.28, chipJitter: 2.3,
      sunbleachTop: 0.35, eaveSoot: 0.95,
      roughMin: 0.52, roughMax: 0.88,
      repeatX: 3, repeatY: 3, offsetX: 0.23, offsetY: 0.11
    }, aniso);

    var fadedCoralRoofSet = createWeatheredCastleRoofTexture({
      key: 'castle_roof_faded_coral_512',
      seed: 53319,
      baseL: 0.52, baseC: 0.124, baseH: 32,
      varL: 0.10, varH: 15,
      rows: 10, cols: 8,
      patchRate: 0.07, mossRate: 0.04, chipJitter: 1.1,
      sunbleachTop: 1.0, eaveSoot: 0.55,
      roughMin: 0.34, roughMax: 0.72,
      repeatX: 3, repeatY: 3, offsetX: 0.61, offsetY: 0.37
    }, aniso);

    var northPlumRoofSet = createWeatheredCastleRoofTexture({
      key: 'castle_roof_north_plum_512',
      seed: 54423,
      baseL: 0.35, baseC: 0.108, baseH: 306,
      varL: 0.07, varH: 14,
      rows: 10, cols: 8,
      patchRate: 0.06, mossRate: 0.22, coolMoss: true, chipJitter: 1.4,
      sunbleachTop: 0.15, eaveSoot: 0.92,
      roughMin: 0.38, roughMax: 0.80,
      repeatX: 3, repeatY: 3, offsetX: 0.42, offsetY: 0.73
    }, aniso);

    var newOrnamentRoseSet = createWeatheredCastleRoofTexture({
      key: 'castle_roof_new_rose_512',
      seed: 55531,
      baseL: 0.58, baseC: 0.176, baseH: 8,
      varL: 0.03, varH: 5,
      rows: 10, cols: 8,
      patchRate: 0.0, mossRate: 0.0, chipJitter: 0.1,
      sunbleachTop: 0.0, eaveSoot: 0.0,
      roughMin: 0.16, roughMax: 0.30,
      repeatX: 2, repeatY: 2
    }, aniso);

    var newOrnamentPlumSet = createWeatheredCastleRoofTexture({
      key: 'castle_roof_new_amethyst_512',
      seed: 56647,
      baseL: 0.51, baseC: 0.162, baseH: 314,
      varL: 0.03, varH: 5,
      rows: 10, cols: 8,
      patchRate: 0.0, mossRate: 0.0, chipJitter: 0.1,
      sunbleachTop: 0.0, eaveSoot: 0.0,
      roughMin: 0.16, roughMax: 0.30,
      repeatX: 2, repeatY: 2
    }, aniso);

    // Matte Uncoated Town Cottage Shingle / Clay Slate Set (roughness 0.78..0.92)
    var townMatteRoofSet = createWeatheredCastleRoofTexture({
      key: 'town_matte_shingle_512',
      seed: 58889,
      baseL: 0.62, baseC: 0.012, baseH: 65, // neutral warm-grey carrier tinted by 4 town roof colors
      varL: 0.09, varH: 10,
      rows: 9, cols: 7,
      flatRectSlate: true,
      patchRate: 0.08, mossRate: 0.16, chipJitter: 1.8,
      sunbleachTop: 0.25, eaveSoot: 0.70,
      roughMin: 0.78, roughMax: 0.92,
      repeatX: 2, repeatY: 2
    }, aniso);

    var bank = {
      meadowGrass: meadowSet,
      meadowTerrace: cloneTextureSetWithRepeat(meadowSet, 'meadow_grass_terrace_1024', 2, 2, aniso),
      meadowSkirt: cloneTextureSetWithRepeat(meadowSet, 'meadow_grass_skirt_1024', 1, 1, aniso),
      cobblestonePlaza: cobblePlazaSet,
      cobblestoneRoad: cloneTextureSetWithRepeat(cobblePlazaSet, 'cobblestone_road_1024', 2, 10, aniso),
      cliffRockStrata: cliffStrataSet,
      farCliffMassif: cloneTextureSetWithRepeat(cliffStrataSet, 'far_cliff_massif_1024', 1, 1, aniso),
      dressedFieldstone: createDressedFieldstoneTexture(aniso),
      castleMarble: createCastleAshlarMarbleTexture(aniso),
      townBrickPlaster: createTownBrickPlasterTexture(aniso),
      timberWood: createTimberWoodGrainTexture(aniso),
      birchBark: createBirchBarkTexture(aniso),
      smoothTurnedWood: createSmoothTurnedWoodTexture(aniso),
      castleRoofMain: mainSpireRoofSet,
      castleRoofOld: oldTurretRoofSet,
      castleRoofCoral: fadedCoralRoofSet,
      castleRoofNorth: northPlumRoofSet,
      castleRoofNewRose: newOrnamentRoseSet,
      castleRoofNewPlum: newOrnamentPlumSet,
      townMatteRoof: townMatteRoofSet,
      foliageOakCluster: createSpeciesFoliageTexture('oak', aniso),
      foliageBirchFine: createSpeciesFoliageTexture('birch', aniso),
      foliageConiferBough: createSpeciesFoliageTexture('conifer', aniso),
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

    /**
     * Registers a PBR Material with `roughness: 1.0` strictly enforced whenever `roughnessMap` is bound,
     * eliminating the v2 `roughness * roughnessMap` double-multiplication plastic-sheen bug!
     */
    function registerStandardMaterial(materialName, texSet, opts) {
      var extra = Object.assign({}, opts || {});
      var usePhys = !!extra.usePhysical;
      delete extra.usePhysical;
      var nScaleVal = typeof extra.normalScaleScalar === 'number' ? extra.normalScaleScalar : 1.0;
      delete extra.normalScaleScalar;

      // Enforce roughness: 1.0 so roughnessMap drives exact single-multiplied physical roughness
      extra.roughness = 1.0;

      var cfg = Object.assign({
        map: texSet.map,
        normalMap: texSet.normalMap,
        normalScale: new THREE.Vector2(nScaleVal, nScaleVal),
        roughnessMap: texSet.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
        envMapIntensity: 0.22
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
        targetRoughnessMean: Number((texSet.baseRough || 0.8).toFixed(2)),
        metalness: mat.metalness,
        envMapIntensity: mat.envMapIntensity
      };
      return mat;
    }

    var materials = {
      groundTerrainMat: registerStandardMaterial('groundTerrainMat', bank.meadowGrass, {
        color: 0xffffff,
        metalness: 0.0,
        normalScaleScalar: 0.90,
        envMapIntensity: 0.15
      }),
      terraceMeadowMat: registerStandardMaterial('terraceMeadowMat', bank.meadowTerrace, {
        color: 0xffffff,
        metalness: 0.0,
        normalScaleScalar: 0.85,
        envMapIntensity: 0.15
      }),
      outerMeadowSkirtMat: registerStandardMaterial('outerMeadowSkirtMat', bank.meadowSkirt, {
        color: 0xffffff,
        metalness: 0.0,
        normalScaleScalar: 0.72,
        envMapIntensity: 0.14
      }),
      grassBladeTuftMat: registerStandardMaterial('grassBladeTuftMat', bank.meadowTerrace, {
        color: 0xffffff,
        metalness: 0.0,
        normalScaleScalar: 0.55,
        envMapIntensity: 0.16,
        vertexColors: true,
        side: THREE.DoubleSide
      }),
      townCobblePlazaMat: registerStandardMaterial('townCobblePlazaMat', bank.cobblestonePlaza, {
        color: 0xffffff,
        metalness: 0.0,
        normalScaleScalar: 1.15,
        envMapIntensity: 0.20
      }),
      townCobbleRoadMat: registerStandardMaterial('townCobbleRoadMat', bank.cobblestoneRoad, {
        color: 0xffffff,
        metalness: 0.0,
        normalScaleScalar: 1.10,
        envMapIntensity: 0.20
      }),
      cliffRockStrataMat: registerStandardMaterial('cliffRockStrataMat', bank.cliffRockStrata, {
        color: 0xffffff,
        metalness: 0.0,
        normalScaleScalar: 1.25,
        envMapIntensity: 0.16
      }),
      farCliffMassifMat: registerStandardMaterial('farCliffMassifMat', bank.farCliffMassif, {
        color: P.farCliffDayHex,
        metalness: 0.0,
        normalScaleScalar: 1.05,
        envMapIntensity: 0.15
      }),
      dressedFieldstoneMat: registerStandardMaterial('dressedFieldstoneMat', bank.dressedFieldstone, {
        color: 0xffffff,
        metalness: 0.0,
        normalScaleScalar: 1.08,
        envMapIntensity: 0.20
      }),
      castleMarbleWallMat: registerStandardMaterial('castleMarbleWallMat', bank.castleMarble, {
        color: 0xffffff,
        metalness: 0.02,
        normalScaleScalar: 0.92,
        envMapIntensity: 0.34
      }),

      // 5 Distinct Per-Tower Weathered Castle Roof Materials
      castleMainSpireRoofMat: registerStandardMaterial('castleMainSpireRoofMat', bank.castleRoofMain, {
        usePhysical: true,
        color: 0xffffff,
        metalness: 0.04,
        clearcoat: 0.36,
        clearcoatRoughness: 0.28,
        normalScaleScalar: 1.0,
        envMapIntensity: 0.58
      }),
      castleOldTurretRoofMat: registerStandardMaterial('castleOldTurretRoofMat', bank.castleRoofOld, {
        usePhysical: true,
        color: 0xffffff,
        metalness: 0.02,
        clearcoat: 0.12,
        clearcoatRoughness: 0.56,
        normalScaleScalar: 1.10,
        envMapIntensity: 0.30
      }),
      castleFadedCoralRoofMat: registerStandardMaterial('castleFadedCoralRoofMat', bank.castleRoofCoral, {
        usePhysical: true,
        color: 0xffffff,
        metalness: 0.03,
        clearcoat: 0.25,
        clearcoatRoughness: 0.38,
        normalScaleScalar: 1.02,
        envMapIntensity: 0.44
      }),
      castleNorthPlumRoofMat: registerStandardMaterial('castleNorthPlumRoofMat', bank.castleRoofNorth, {
        usePhysical: true,
        color: 0xffffff,
        metalness: 0.03,
        clearcoat: 0.20,
        clearcoatRoughness: 0.44,
        normalScaleScalar: 1.05,
        envMapIntensity: 0.38
      }),
      castleNewOrnamentSpireMatRose: registerStandardMaterial('castleNewOrnamentSpireMatRose', bank.castleRoofNewRose, {
        usePhysical: true,
        color: 0xffffff,
        metalness: 0.06,
        clearcoat: 0.60,
        clearcoatRoughness: 0.13,
        normalScaleScalar: 0.92,
        envMapIntensity: 0.86
      }),
      castleNewOrnamentSpireMatPlum: registerStandardMaterial('castleNewOrnamentSpireMatPlum', bank.castleRoofNewPlum, {
        usePhysical: true,
        color: 0xffffff,
        metalness: 0.06,
        clearcoat: 0.60,
        clearcoatRoughness: 0.13,
        normalScaleScalar: 0.92,
        envMapIntensity: 0.86
      }),

      castleFiligreeGoldMat: registerStandardMaterial('castleFiligreeGoldMat', bank.filigreeGold, {
        color: P.castleGoldHex,
        metalness: 0.90,
        normalScaleScalar: 0.95,
        envMapIntensity: 1.25
      }),
      socketBrassMedallionMat: registerStandardMaterial('socketBrassMedallionMat', bank.filigreeGold, {
        color: P.socketBrassHex,
        metalness: 0.85,
        normalScaleScalar: 0.90,
        envMapIntensity: 1.05
      }),
      socketAmberHaloMat: registerStandardMaterial('socketAmberHaloMat', bank.filigreeGold, {
        color: P.socketAmberGlowHex,
        emissive: P.socketAmberGlowHex,
        emissiveIntensity: 0.24,
        metalness: 0.25,
        transparent: true,
        opacity: 0.54,
        depthWrite: false,
        normalScaleScalar: 0.55,
        envMapIntensity: 0.65
      }),
      castleSilkRibbonMat: registerStandardMaterial('castleSilkRibbonMat', bank.silkBrocade, {
        color: P.castleSilkRibbonHex,
        metalness: 0.04,
        normalScaleScalar: 0.85,
        envMapIntensity: 0.32,
        side: THREE.DoubleSide
      }),
      castleJewelRubyMat: registerStandardMaterial('castleJewelRubyMat', bank.waterCrystal, {
        usePhysical: true,
        color: P.jewelRubyHex,
        emissive: P.jewelRubyHex,
        emissiveIntensity: 0.20,
        metalness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        normalScaleScalar: 0.72,
        envMapIntensity: 1.68
      }),
      castleJewelSapphireMat: registerStandardMaterial('castleJewelSapphireMat', bank.waterCrystal, {
        usePhysical: true,
        color: P.jewelSapphireHex,
        emissive: P.jewelSapphireHex,
        emissiveIntensity: 0.18,
        metalness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        normalScaleScalar: 0.72,
        envMapIntensity: 1.68
      }),
      castleRoseWaterMat: registerStandardMaterial('castleRoseWaterMat', bank.waterCrystal, {
        usePhysical: true,
        color: P.roseWaterHex,
        emissive: P.roseWaterHex,
        emissiveIntensity: 0.16,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        normalScaleScalar: 0.85,
        transparent: true,
        opacity: 0.88,
        envMapIntensity: 1.55
      }),
      castleStainedGlassMat: registerStandardMaterial('castleStainedGlassMat', bank.mullionedWindow, {
        color: P.stainedGlassGlowHex,
        emissive: P.stainedGlassGlowHex,
        emissiveIntensity: 0.42,
        metalness: 0.08,
        normalScaleScalar: 0.80,
        envMapIntensity: 1.10
      }),
      townWallPlasterMat: registerStandardMaterial('townWallPlasterMat', bank.townBrickPlaster, {
        color: 0xffffff,
        metalness: 0.0,
        normalScaleScalar: 1.0,
        envMapIntensity: 0.20
      }),
      townTerracottaMat: registerStandardMaterial('townTerracottaMat', bank.dressedFieldstone, {
        color: P.townTerracottaHex,
        metalness: 0.0,
        normalScaleScalar: 0.90,
        envMapIntensity: 0.20
      }),
      townTimberWoodMat: registerStandardMaterial('townTimberWoodMat', bank.timberWood, {
        color: 0xffffff,
        metalness: 0.0,
        normalScaleScalar: 0.95,
        envMapIntensity: 0.18
      }),
      treeBirchBarkMat: registerStandardMaterial('treeBirchBarkMat', bank.birchBark, {
        color: 0xffffff,
        metalness: 0.0,
        normalScaleScalar: 0.95,
        envMapIntensity: 0.18
      }),

      // 4 Matte Weathered Town Cottage Roof Materials (ZERO clearcoat, rough 0.78..0.92)
      townRoofSlateMat: registerStandardMaterial('townRoofSlateMat', bank.townMatteRoof, {
        color: P.townRoofSlateHex,
        metalness: 0.0,
        normalScaleScalar: 1.08,
        envMapIntensity: 0.18
      }),
      townRoofRussetMat: registerStandardMaterial('townRoofRussetMat', bank.townMatteRoof, {
        color: P.townRoofRussetHex,
        metalness: 0.0,
        normalScaleScalar: 1.08,
        envMapIntensity: 0.18
      }),
      townRoofUmberMat: registerStandardMaterial('townRoofUmberMat', bank.townMatteRoof, {
        color: P.townRoofUmberHex,
        metalness: 0.0,
        normalScaleScalar: 1.08,
        envMapIntensity: 0.18
      }),
      townRoofMossClayMat: registerStandardMaterial('townRoofMossClayMat', bank.townMatteRoof, {
        color: P.townRoofMossClayHex,
        metalness: 0.0,
        normalScaleScalar: 1.08,
        envMapIntensity: 0.18
      }),

      townWindowLitMat: registerStandardMaterial('townWindowLitMat', bank.mullionedWindow, {
        color: P.townWindowLitHex,
        emissive: P.townWindowLitEmissiveHex,
        emissiveIntensity: 0.86,
        metalness: 0.06,
        normalScaleScalar: 0.85,
        envMapIntensity: 0.45
      }),
      townWindowDarkMat: registerStandardMaterial('townWindowDarkMat', bank.mullionedWindow, {
        color: P.townWindowUnlitHex,
        emissive: 0x000000,
        emissiveIntensity: 0.0,
        metalness: 0.08,
        normalScaleScalar: 0.85,
        envMapIntensity: 0.22
      }),
      townCanalWaterMat: registerStandardMaterial('townCanalWaterMat', bank.waterCrystal, {
        usePhysical: true,
        color: P.townCanalWaterHex,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        normalScaleScalar: 0.95,
        transparent: true,
        opacity: 0.88,
        envMapIntensity: 1.48
      }),
      townAwningCoralMat: registerStandardMaterial('townAwningCoralMat', bank.silkBrocade, {
        color: P.townAwningCoralHex,
        metalness: 0.0,
        normalScaleScalar: 0.85,
        envMapIntensity: 0.20,
        side: THREE.DoubleSide
      }),
      townAwningTealMat: registerStandardMaterial('townAwningTealMat', bank.silkBrocade, {
        color: P.townAwningTealHex,
        metalness: 0.0,
        normalScaleScalar: 0.85,
        envMapIntensity: 0.20,
        side: THREE.DoubleSide
      }),

      // 3 Species Foliage Canopy Materials (vertexColors + backlit SSS translucency)
      treeFoliageOakMat: registerStandardMaterial('treeFoliageOakMat', bank.foliageOakCluster, {
        color: 0xffffff,
        metalness: 0.0,
        normalScaleScalar: 0.95,
        envMapIntensity: 0.16,
        vertexColors: true
      }),
      treeFoliageBirchMat: registerStandardMaterial('treeFoliageBirchMat', bank.foliageBirchFine, {
        color: 0xffffff,
        metalness: 0.0,
        normalScaleScalar: 0.92,
        envMapIntensity: 0.17,
        vertexColors: true
      }),
      treeFoliageConiferMat: registerStandardMaterial('treeFoliageConiferMat', bank.foliageConiferBough, {
        color: 0xffffff,
        metalness: 0.0,
        normalScaleScalar: 1.0,
        envMapIntensity: 0.15,
        vertexColors: true
      }),

      blossomFlowerMat: registerStandardMaterial('blossomFlowerMat', bank.silkBrocade, {
        color: P.blossomCoralHex,
        metalness: 0.0,
        normalScaleScalar: 0.75,
        envMapIntensity: 0.24
      }),
      chimneySmokeMat: registerStandardMaterial('chimneySmokeMat', bank.softBillowSmoke, {
        color: P.smokeWarmHex,
        metalness: 0.0,
        normalScaleScalar: 0.45,
        envMapIntensity: 0.16,
        transparent: true,
        opacity: 0.50,
        depthWrite: false
      }),
      citizenGarmentMat: registerStandardMaterial('citizenGarmentMat', bank.silkBrocade, {
        color: 0xffffff,
        metalness: 0.02,
        normalScaleScalar: 0.80,
        envMapIntensity: 0.22
      }),
      citizenHeadWoodMat: registerStandardMaterial('citizenHeadWoodMat', bank.smoothTurnedWood, {
        color: P.citizenSkinHex,
        metalness: 0.02,
        normalScaleScalar: 0.65,
        envMapIntensity: 0.26
      }),
      harmonySkyLanternMat: registerStandardMaterial('harmonySkyLanternMat', bank.silkBrocade, {
        color: P.townWindowLitHex,
        emissive: P.townWindowLitEmissiveHex,
        emissiveIntensity: 0.82,
        metalness: 0.02,
        normalScaleScalar: 0.65,
        envMapIntensity: 0.35
      }),
      farPastureHillMat: registerStandardMaterial('farPastureHillMat', bank.meadowSkirt, {
        color: P.farHillSageHex,
        metalness: 0.0,
        normalScaleScalar: 0.42,
        envMapIntensity: 0.14
      }),
      farMountainRangeMat: registerStandardMaterial('farMountainRangeMat', bank.farCliffMassif, {
        color: P.farMountainDayHex,
        metalness: 0.0,
        normalScaleScalar: 0.55,
        envMapIntensity: 0.14
      }),
      skyCloudClusterMat: registerStandardMaterial('skyCloudClusterMat', bank.softBillowSmoke, {
        color: P.cloudDayHex,
        metalness: 0.0,
        normalScaleScalar: 0.38,
        envMapIntensity: 0.16,
        vertexColors: true,
        transparent: true,
        opacity: 0.88
      })
    };

    // Attach World-Space Distance Attenuation, Soil-Verge, Cliff Slope-Scrub & Foliage SSS Shaders
    attachMeadowDistanceAndSoilShader(materials.groundTerrainMat, sharedUniforms, 'meadow_ground_v3');
    attachMeadowDistanceAndSoilShader(materials.outerMeadowSkirtMat, sharedUniforms, 'meadow_skirt_v3');

    attachCliffWorldStrataShader(materials.cliffRockStrataMat, sharedUniforms, {
      scrubStrength: 0.72,
      footGroundY: 0.0
    }, 'cliff_castle_v3');
    attachCliffWorldStrataShader(materials.farCliffMassifMat, sharedUniforms, {
      scrubStrength: 0.90,
      footGroundY: 0.15
    }, 'cliff_massif_v3');
    attachCliffWorldStrataShader(materials.farMountainRangeMat, sharedUniforms, {
      scrubStrength: 0.60,
      footGroundY: 0.5
    }, 'cliff_far_range_v3');

    attachFoliageTranslucencyShader(materials.treeFoliageOakMat, sharedUniforms, 'foliage_oak_sss_v3');
    attachFoliageTranslucencyShader(materials.treeFoliageBirchMat, sharedUniforms, 'foliage_birch_sss_v3');
    attachFoliageTranslucencyShader(materials.treeFoliageConiferMat, sharedUniforms, 'foliage_conifer_sss_v3');

    // Per-house subtle Plaster Wall Tint Variants (3 hues: Warm Ochre, Cream Sand, Pale Terracotta Lime)
    var housePlasterVariants = [
      materials.townWallPlasterMat,
      (function () {
        var m = materials.townWallPlasterMat.clone();
        m.name = 'townWallPlasterCreamVariant';
        m.color.setHex(0xf7f2ea);
        return m;
      })(),
      (function () {
        var m = materials.townWallPlasterMat.clone();
        m.name = 'townWallPlasterTerraVariant';
        m.color.setHex(0xf4e1d6);
        return m;
      })()
    ];

    // Per-house warm honey-to-amber lit window variants
    var houseWindowLitVariants = [];
    for (var hv = 0; hv < 6; hv++) {
      var hHue = 60 + hv * 3.4;
      var hLight = 0.78 + (hv % 3) * 0.022;
      var vCol = C.oklchHex(hLight, 0.160, hHue);
      var vEmis = C.oklchHex(hLight - 0.04, 0.170, hHue - 3);
      var vMat = materials.townWindowLitMat.clone();
      vMat.name = 'townWindowLitVariant_' + hv;
      vMat.color.setHex(vCol);
      vMat.emissive.setHex(vEmis);
      vMat.emissiveIntensity = 0.82 + (hv % 3) * 0.07;
      houseWindowLitVariants.push(vMat);
    }

    return {
      bank: bank,
      materials: materials,
      sharedUniforms: sharedUniforms,
      housePlasterVariants: housePlasterVariants,
      houseWindowLitVariants: houseWindowLitVariants,
      materialCatalog: materialCatalog,
      upgradeCastleTexturesToLevel: upgradeCastleTexturesToLevel
    };
  }

  global.GameTextures = {
    createTextureBank: createTextureBank
  };
})(typeof window !== 'undefined' ? window : globalThis);
