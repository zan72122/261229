// src/radiosity.js
// Prebaked 3-stage Radiosity color-bleed approximation (zero per-frame overhead).
// (1) Adjacent strawberries, chocolates, and colorful toppings bleed onto white cream & plates in 3 radial steps (stronger closer).
// (2) After lifting bridges & toppings, baked color-bleed traces remain permanently visible on the plate as visual accumulation.
(function (global) {
  'use strict';

  const P = global.OKLCH.PALETTE;

  // Explicit 3-stage radial bleed profile (半径3段階: 近接するほど濃い)
  const RADIOSITY_STEPS = [
    { innerStop: 0.00, outerStop: 0.34, alpha: 0.46 }, // Stage 1: tight contact bounce (strongest)
    { innerStop: 0.34, outerStop: 0.68, alpha: 0.23 }, // Stage 2: mid diffuse bounce
    { innerStop: 0.68, outerStop: 1.00, alpha: 0.09 }  // Stage 3: outer soft GI halo
  ];

  const PIGMENT_MAP = {
    strawberry: P.strawberry,
    chocolate: P.chocolateDark,
    cookie: P.cookieButter,
    salami: P.salamiRuby,
    tomato: P.tomatoCherry,
    basil: P.basilEmerald,
    mushroom: P.mushroomCap,
    shrimp: P.shrimpCoral,
    melon: P.melonGreen,
    cherry: P.cherryCrimson,
    banana: P.bananaCream,
    macaronRose: P.macaronRose,
    macaronPistachio: P.macaronPistachio,
    iceBerry: P.iceCreamBerry,
    iceVanilla: P.syrupAmber,
    bridgeCream: { r: 215, g: 168, b: 184 },   // Subtle berry-tinted cream trace left on plate
    bridgeCheese: { r: 226, g: 164, b: 68 },   // Golden mozzarella oil & tomato radiosity trace
    bridgeCustard: { r: 224, g: 156, b: 58 }   // Amber custard & syrup trace
  };

  // Precomputed 128x128 offscreen stamp canvases per pigment (computed once at startup)
  const STAMP_SIZE = 128;
  const prebakedStamps = {};

  function initPrebakedStamps() {
    const keys = Object.keys(PIGMENT_MAP);
    for (let k = 0; k < keys.length; k++) {
      const key = keys[k];
      const rgb = PIGMENT_MAP[key];
      const canvas = document.createElement('canvas');
      canvas.width = STAMP_SIZE;
      canvas.height = STAMP_SIZE;
      const ctx = canvas.getContext('2d');
      const c = STAMP_SIZE / 2;
      const maxR = STAMP_SIZE * 0.48;

      // Draw 3 concentric stepped radial bounce bands (smoothed slightly at step boundaries)
      const grad = ctx.createRadialGradient(c, c, 0, c, c, maxR);
      const cStr = (a) => 'rgba(' + rgb.r + ',' + rgb.g + ',' + rgb.b + ',' + a.toFixed(3) + ')';

      // Step 1 (0.00 -> 0.34): strongest bounce
      grad.addColorStop(0.00, cStr(RADIOSITY_STEPS[0].alpha));
      grad.addColorStop(0.30, cStr(RADIOSITY_STEPS[0].alpha * 0.90));
      // Step 2 (0.34 -> 0.68): medium bounce
      grad.addColorStop(0.36, cStr(RADIOSITY_STEPS[1].alpha));
      grad.addColorStop(0.64, cStr(RADIOSITY_STEPS[1].alpha * 0.86));
      // Step 3 (0.68 -> 1.00): soft outer bounce
      grad.addColorStop(0.70, cStr(RADIOSITY_STEPS[2].alpha));
      grad.addColorStop(0.92, cStr(RADIOSITY_STEPS[2].alpha * 0.45));
      grad.addColorStop(1.00, cStr(0.0));

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(c, c, maxR, 0, Math.PI * 2);
      ctx.fill();

      prebakedStamps[key] = canvas;
    }
  }

  // Creates a persistent radiosity-capable surface wrapping a dedicated CanvasTexture albedo
  // while sharing bumpMap and roughnessMap from MaterialRegistry.sets[baseSetKey]
  function createRadiositySurface(registry, matId, baseSetKey, size, worldHalfExtent, matOpts) {
    const baseSet = registry.sets[baseSetKey];
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(baseSet.colorCanvas, 0, 0, size, size);

    const mapTex = new THREE.CanvasTexture(canvas);
    if (THREE.sRGBEncoding) mapTex.encoding = THREE.sRGBEncoding;
    mapTex.needsUpdate = true;

    const material = new THREE.MeshStandardMaterial(Object.assign({
      map: mapTex,
      bumpMap: baseSet.bumpMap,
      bumpScale: 0.016,
      roughnessMap: baseSet.roughnessMap,
      roughness: 0.36,
      metalness: 0.02
    }, matOpts || {}));
    material.name = matId;

    // Register dynamic material family into MaterialRegistry so 100% of materials are tracked
    registry.materials[matId] = { material: material, setKey: baseSetKey + '+radiosity' };

    return {
      id: matId,
      canvas: canvas,
      ctx: ctx,
      baseColorCanvas: baseSet.colorCanvas,
      size: size,
      worldHalfExtent: worldHalfExtent,
      map: mapTex,
      material: material,
      traceCount: 0,

      resetToCleanBase: function () {
        this.ctx.globalCompositeOperation = 'source-over';
        this.ctx.globalAlpha = 1.0;
        this.ctx.drawImage(this.baseColorCanvas, 0, 0, this.size, this.size);
        this.traceCount = 0;
        this.map.needsUpdate = true;
      },

      // Stamps prebaked 3-stage radiosity color bleed at local (lx, lz) on the surface
      bakeBleedAtLocal: function (lx, lz, pigmentKey, worldRadius, strength, deferUpload) {
        const stamp = prebakedStamps[pigmentKey] || prebakedStamps.strawberry;
        const u = 0.5 + (lx / (this.worldHalfExtent * 2));
        const v = 0.5 + (lz / (this.worldHalfExtent * 2));
        if (u < -0.15 || u > 1.15 || v < -0.15 || v > 1.15) return;

        const px = u * this.size;
        const py = v * this.size;
        const radPx = Math.max(10, (worldRadius / (this.worldHalfExtent * 2)) * this.size);

        this.ctx.save();
        this.ctx.globalCompositeOperation = 'multiply';
        // Lighten carrier slightly toward pigment so dark chocolate & bright strawberry both tint naturally on white
        this.ctx.globalAlpha = Math.min(1.0, (strength || 1.0) * 0.85);
        this.ctx.drawImage(stamp, px - radPx, py - radPx, radPx * 2, radPx * 2);

        this.ctx.globalCompositeOperation = 'source-over';
        this.ctx.globalAlpha = Math.min(1.0, (strength || 1.0) * 0.52);
        this.ctx.drawImage(stamp, px - radPx, py - radPx, radPx * 2, radPx * 2);
        this.ctx.restore();

        this.traceCount++;
        if (!deferUpload) {
          this.map.needsUpdate = true;
        }
      },

      commitUpload: function () {
        this.map.needsUpdate = true;
      }
    };
  }

  // Precomputes 3-stage radial color bleed onto white cream / cheese / custard bridge vertices
  // from adjacent strawberries, chocolates, and colorful toppings (computed once at segment creation!)
  function computeVertexBleedRGB(worldPos, toppings, baseRGB) {
    let r = baseRGB.r / 255;
    let g = baseRGB.g / 255;
    let b = baseRGB.b / 255;

    // 3 radial distance thresholds in world units
    const R1 = 0.36;
    const R2 = 0.68;
    const R3 = 1.08;

    for (let i = 0; i < toppings.length; i++) {
      const t = toppings[i];
      if (t.state === 'STACKED_ON_SAUCER') continue;
      const dx = worldPos.x - t.homePos.x;
      const dy = worldPos.y - t.homePos.y;
      const dz = worldPos.z - t.homePos.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist > R3) continue;

      let bleedWeight = 0;
      if (dist <= R1) {
        bleedWeight = 0.42 * (1 - (dist / R1) * 0.25); // Step 1: closest, strongest
      } else if (dist <= R2) {
        bleedWeight = 0.22 * (1 - ((dist - R1) / (R2 - R1)) * 0.30); // Step 2: mid
      } else {
        bleedWeight = 0.09 * (1 - (dist - R2) / (R3 - R2)); // Step 3: outer halo
      }

      const pig = PIGMENT_MAP[t.pigmentKey] || PIGMENT_MAP.strawberry;
      const pr = pig.r / 255;
      const pg = pig.g / 255;
      const pb = pig.b / 255;

      r = r * (1 - bleedWeight) + pr * bleedWeight;
      g = g * (1 - bleedWeight) + pg * bleedWeight;
      b = b * (1 - bleedWeight) + pb * bleedWeight;
    }

    return { r: Math.min(1, r), g: Math.min(1, g), b: Math.min(1, b) };
  }

  global.Radiosity = {
    RADIOSITY_STEPS: RADIOSITY_STEPS,
    PIGMENT_MAP: PIGMENT_MAP,
    initPrebakedStamps: initPrebakedStamps,
    createRadiositySurface: createRadiositySurface,
    computeVertexBleedRGB: computeVertexBleedRGB
  };
})(window);
