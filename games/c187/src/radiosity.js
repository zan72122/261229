// src/radiosity.js
// Continuous distance-attenuated Radiosity indirect color-bleed approximation (zero per-frame overhead):
// - High-lightness indirect bounce palette BLEED_TINT_MAP (soft rose-coral, warm cocoa, pistachio/golden GI halos)
// - 256x256 smooth power-law falloff stamps alpha(r) = 0.44 * (1 - r)^2.2 across 37 stops (zero stepped plateaus)
// - Dedicated bleedLayerCanvas composited cleanly once onto baseColorCanvas at clamped globalAlpha = 0.58 (<=40% max tint, zero dark multiply blotches)
// - Supports MeshPhysicalMaterial for Bone-China Porcelain (clearcoat 0.92), Whipped Cream (milk-fat subsurface + velvet rim),
//   and Gorilla-Glass Cafe Tablet Screen (clearcoat 1.0 + subtle LCD backlight emissiveMap) with roughness = 1.0 direct physical maps.
(function (global) {
  'use strict';

  const OK = global.OKLCH;

  // Continuous 3-zone reference descriptors (near 0..0.34, mid 0.34..0.68, far 0.68..1.00)
  const RADIOSITY_STEPS = [
    { innerStop: 0.00, outerStop: 0.34, alpha: 0.44 },
    { innerStop: 0.34, outerStop: 0.68, alpha: 0.18 },
    { innerStop: 0.68, outerStop: 1.00, alpha: 0.05 }
  ];

  // High-lightness indirect bounce color pairs (inner contact tint -> outer soft GI halo)
  const BLEED_TINT_MAP = {
    strawberry:       { inner: OK.oklchToRGB(0.75, 0.118, 25),  outer: OK.oklchToRGB(0.85, 0.042, 32) },
    chocolate:        { inner: OK.oklchToRGB(0.74, 0.058, 52),  outer: OK.oklchToRGB(0.84, 0.025, 62) },
    cookie:           { inner: OK.oklchToRGB(0.80, 0.072, 76),  outer: OK.oklchToRGB(0.85, 0.028, 82) },
    salami:           { inner: OK.oklchToRGB(0.74, 0.106, 26),  outer: OK.oklchToRGB(0.84, 0.038, 34) },
    tomato:           { inner: OK.oklchToRGB(0.76, 0.115, 30),  outer: OK.oklchToRGB(0.85, 0.042, 36) },
    basil:            { inner: OK.oklchToRGB(0.79, 0.082, 144), outer: OK.oklchToRGB(0.85, 0.030, 140) },
    mushroom:         { inner: OK.oklchToRGB(0.78, 0.042, 68),  outer: OK.oklchToRGB(0.85, 0.018, 74) },
    shrimp:           { inner: OK.oklchToRGB(0.79, 0.092, 38),  outer: OK.oklchToRGB(0.85, 0.035, 44) },
    melon:            { inner: OK.oklchToRGB(0.81, 0.095, 134), outer: OK.oklchToRGB(0.85, 0.034, 132) },
    cherry:           { inner: OK.oklchToRGB(0.74, 0.118, 22),  outer: OK.oklchToRGB(0.84, 0.040, 28) },
    banana:           { inner: OK.oklchToRGB(0.84, 0.072, 90),  outer: OK.oklchToRGB(0.86, 0.028, 88) },
    macaronRose:      { inner: OK.oklchToRGB(0.78, 0.098, 358), outer: OK.oklchToRGB(0.85, 0.035, 8) },
    macaronPistachio: { inner: OK.oklchToRGB(0.80, 0.078, 138), outer: OK.oklchToRGB(0.85, 0.028, 136) },
    iceBerry:         { inner: OK.oklchToRGB(0.78, 0.092, 14),  outer: OK.oklchToRGB(0.85, 0.034, 20) },
    iceVanilla:       { inner: OK.oklchToRGB(0.81, 0.075, 68),  outer: OK.oklchToRGB(0.85, 0.028, 78) },
    bridgeCream:      { inner: OK.oklchToRGB(0.82, 0.052, 26),  outer: OK.oklchToRGB(0.86, 0.020, 34) },
    bridgeCheese:     { inner: OK.oklchToRGB(0.81, 0.076, 74),  outer: OK.oklchToRGB(0.85, 0.030, 82) },
    bridgeCustard:    { inner: OK.oklchToRGB(0.80, 0.088, 78),  outer: OK.oklchToRGB(0.85, 0.034, 84) }
  };

  // Backward-compatible flat PIGMENT_MAP reference
  const PIGMENT_MAP = {};
  (function populatePigmentAlias() {
    const keys = Object.keys(BLEED_TINT_MAP);
    for (let i = 0; i < keys.length; i++) {
      PIGMENT_MAP[keys[i]] = BLEED_TINT_MAP[keys[i]].inner;
    }
  })();

  // Precomputed 256x256 smooth power-law stamps per pigment
  const STAMP_SIZE = 256;
  const prebakedStamps = {};

  function initPrebakedStamps() {
    const keys = Object.keys(BLEED_TINT_MAP);
    const numStops = 36;

    for (let k = 0; k < keys.length; k++) {
      const key = keys[k];
      const pair = BLEED_TINT_MAP[key];
      const canvas = document.createElement('canvas');
      canvas.width = STAMP_SIZE;
      canvas.height = STAMP_SIZE;
      const ctx = canvas.getContext('2d');
      const c = STAMP_SIZE * 0.5;
      const maxR = STAMP_SIZE * 0.49;

      const grad = ctx.createRadialGradient(c, c, 0, c, c, maxR);
      for (let s = 0; s <= numStops; s++) {
        const r = s / numStops;
        const alpha = 0.44 * Math.pow(Math.max(0, 1.0 - r), 2.2);
        const mix = Math.pow(r, 0.75);
        const cr = Math.round(pair.inner.r + (pair.outer.r - pair.inner.r) * mix);
        const cg = Math.round(pair.inner.g + (pair.outer.g - pair.inner.g) * mix);
        const cb = Math.round(pair.inner.b + (pair.outer.b - pair.inner.b) * mix);
        grad.addColorStop(r, 'rgba(' + cr + ',' + cg + ',' + cb + ',' + alpha.toFixed(4) + ')');
      }

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(c, c, maxR, 0, Math.PI * 2);
      ctx.fill();

      prebakedStamps[key] = canvas;
    }
  }

  // Creates a persistent radiosity-capable surface with clean clamped bleedLayerCanvas composition
  // Uses direct physical roughness = 1.0 + tailored MeshPhysicalMaterial shaders for porcelain, whippedCream, and tabletScreen.
  function createRadiositySurface(registry, matId, baseSetKey, size, worldHalfExtent, matOpts) {
    const baseSet = registry.sets[baseSetKey];
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(baseSet.colorCanvas, 0, 0, size, size);

    const bleedLayerCanvas = document.createElement('canvas');
    bleedLayerCanvas.width = size;
    bleedLayerCanvas.height = size;
    const bleedCtx = bleedLayerCanvas.getContext('2d');

    const mapTex = new THREE.CanvasTexture(canvas);
    if (THREE.sRGBEncoding) mapTex.encoding = THREE.sRGBEncoding;
    mapTex.needsUpdate = true;

    const opts = Object.assign({}, matOpts || {});
    const isPorcelain = (baseSetKey === 'porcelain');
    const isTabletScreen = (baseSetKey === 'tabletScreen');
    const isWhippedCream = (baseSetKey === 'whippedCream');
    const isMozzarella = (matId.indexOf('mozzarella') !== -1);

    const defaultNScale = isTabletScreen ? 0.12 : (isPorcelain ? 0.45 : (isWhippedCream ? 0.92 : 0.82));
    const nScaleVal = opts.normalScaleScalar !== undefined ? opts.normalScaleScalar : defaultNScale;
    delete opts.normalScaleScalar;
    delete opts.bumpScale;

    // Enforce physical roughnessMap direct values (roughness = 1.0 unless mozzarella wetness override)
    if (opts.roughness === undefined) {
      opts.roughness = 1.0;
    }

    const PhysCtor = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
    let material;

    if (isTabletScreen) {
      material = new PhysCtor(Object.assign({
        map: mapTex,
        normalMap: baseSet.normalMap,
        normalScale: new THREE.Vector2(nScaleVal, nScaleVal),
        roughnessMap: baseSet.roughnessMap,
        roughness: 1.0,
        metalness: 0.02,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        reflectivity: 0.95,
        envMapIntensity: 1.25,
        emissive: new THREE.Color(0xfff6e8),
        emissiveMap: mapTex,
        emissiveIntensity: 0.24
      }, opts));
    } else if (isPorcelain) {
      material = new PhysCtor(Object.assign({
        map: mapTex,
        normalMap: baseSet.normalMap,
        normalScale: new THREE.Vector2(nScaleVal, nScaleVal),
        roughnessMap: baseSet.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
        clearcoat: 0.92,
        clearcoatRoughness: 0.07,
        reflectivity: 0.92,
        envMapIntensity: 0.90
      }, opts));
    } else if (isWhippedCream) {
      material = new PhysCtor(Object.assign({
        map: mapTex,
        normalMap: baseSet.normalMap,
        normalScale: new THREE.Vector2(nScaleVal, nScaleVal),
        roughnessMap: baseSet.roughnessMap,
        roughness: isMozzarella ? 0.72 : 1.0,
        metalness: 0.0,
        clearcoat: isMozzarella ? 0.30 : 0.22,
        clearcoatRoughness: isMozzarella ? 0.18 : 0.28,
        envMapIntensity: 0.56
      }, opts));
      if (!isMozzarella && global.Textures && typeof global.Textures.applyWhippedCreamSubsurfaceShader === 'function') {
        global.Textures.applyWhippedCreamSubsurfaceShader(material);
      }
    } else {
      material = new THREE.MeshStandardMaterial(Object.assign({
        map: mapTex,
        normalMap: baseSet.normalMap,
        normalScale: new THREE.Vector2(nScaleVal, nScaleVal),
        roughnessMap: baseSet.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
        envMapIntensity: 0.32
      }, opts));
    }
    material.name = matId;

    registry.materials[matId] = { material: material, setKey: baseSetKey + '+radiosity' };

    return {
      id: matId,
      canvas: canvas,
      ctx: ctx,
      bleedLayerCanvas: bleedLayerCanvas,
      bleedCtx: bleedCtx,
      baseColorCanvas: baseSet.colorCanvas,
      size: size,
      worldHalfExtent: worldHalfExtent,
      map: mapTex,
      material: material,
      traceCount: 0,
      lastTrailLocalX: null,
      lastTrailLocalZ: null,

      _recompositeClean: function () {
        this.ctx.save();
        this.ctx.globalCompositeOperation = 'source-over';
        this.ctx.globalAlpha = 1.0;
        this.ctx.drawImage(this.baseColorCanvas, 0, 0, this.size, this.size);
        // Single clamped overlay of bleedLayerCanvas (globalAlpha = 0.58 -> max tint <= 40%, zero dark mud!)
        this.ctx.globalAlpha = 0.58;
        this.ctx.drawImage(this.bleedLayerCanvas, 0, 0, this.size, this.size);
        this.ctx.restore();
      },

      resetToCleanBase: function () {
        this.bleedCtx.clearRect(0, 0, this.size, this.size);
        this.ctx.globalCompositeOperation = 'source-over';
        this.ctx.globalAlpha = 1.0;
        this.ctx.drawImage(this.baseColorCanvas, 0, 0, this.size, this.size);
        this.traceCount = 0;
        this.lastTrailLocalX = null;
        this.lastTrailLocalZ = null;
        this.map.needsUpdate = true;
      },

      resetTrailThrottle: function () {
        this.lastTrailLocalX = null;
        this.lastTrailLocalZ = null;
      },

      // Stamps smooth continuous radiosity bounce onto bleedLayerCanvas and cleanly composites onto baseColorCanvas
      bakeBleedAtLocal: function (lx, lz, pigmentKey, worldRadius, strength, deferUpload, minSpacingMeters) {
        if (minSpacingMeters && this.lastTrailLocalX !== null) {
          const dx = lx - this.lastTrailLocalX;
          const dz = lz - this.lastTrailLocalZ;
          if ((dx * dx + dz * dz) < (minSpacingMeters * minSpacingMeters)) {
            return;
          }
        }
        if (minSpacingMeters) {
          this.lastTrailLocalX = lx;
          this.lastTrailLocalZ = lz;
        }

        const stamp = prebakedStamps[pigmentKey] || prebakedStamps.strawberry;
        const u = 0.5 + (lx / (this.worldHalfExtent * 2));
        const v = 0.5 + (lz / (this.worldHalfExtent * 2));
        if (u < -0.25 || u > 1.25 || v < -0.25 || v > 1.25) return;

        const px = u * this.size;
        const py = v * this.size;
        const radPx = Math.max(12, (worldRadius / (this.worldHalfExtent * 2)) * this.size);

        this.bleedCtx.save();
        this.bleedCtx.globalCompositeOperation = 'source-over';
        this.bleedCtx.globalAlpha = Math.max(0.05, Math.min(0.85, (strength !== undefined ? strength : 1.0) * 0.68));
        this.bleedCtx.drawImage(stamp, px - radPx, py - radPx, radPx * 2, radPx * 2);
        this.bleedCtx.restore();

        this.traceCount++;
        if (!deferUpload) {
          this._recompositeClean();
          this.map.needsUpdate = true;
        }
      },

      commitUpload: function () {
        this._recompositeClean();
        this.map.needsUpdate = true;
      }
    };
  }

  // Smooth continuous distance-attenuated color bleed onto bridge vertices from nearby toppings
  function computeVertexBleedRGB(worldPos, toppings, baseRGB) {
    let r = baseRGB.r / 255;
    let g = baseRGB.g / 255;
    let b = baseRGB.b / 255;

    const maxR = 0.96;
    let totalWeight = 0;
    let accR = 0;
    let accG = 0;
    let accB = 0;

    for (let i = 0; i < toppings.length; i++) {
      const t = toppings[i];
      if (t.state === 'STACKED_ON_SAUCER') continue;
      const dx = worldPos.x - t.homePos.x;
      const dy = worldPos.y - t.homePos.y;
      const dz = worldPos.z - t.homePos.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist >= maxR) continue;

      const normD = dist / maxR;
      const w = 0.36 * Math.pow(1.0 - normD, 2.0);
      const pair = BLEED_TINT_MAP[t.pigmentKey] || BLEED_TINT_MAP.strawberry;
      const pr = (pair.inner.r + (pair.outer.r - pair.inner.r) * normD) / 255;
      const pg = (pair.inner.g + (pair.outer.g - pair.inner.g) * normD) / 255;
      const pb = (pair.inner.b + (pair.outer.b - pair.inner.b) * normD) / 255;

      accR += pr * w;
      accG += pg * w;
      accB += pb * w;
      totalWeight += w;
    }

    if (totalWeight > 0.0001) {
      const clampedW = Math.min(0.40, totalWeight);
      const avgR = accR / totalWeight;
      const avgG = accG / totalWeight;
      const avgB = accB / totalWeight;
      r = r * (1.0 - clampedW) + avgR * clampedW;
      g = g * (1.0 - clampedW) + avgG * clampedW;
      b = b * (1.0 - clampedW) + avgB * clampedW;
    }

    return { r: Math.min(1, r), g: Math.min(1, g), b: Math.min(1, b) };
  }

  global.Radiosity = {
    RADIOSITY_STEPS: RADIOSITY_STEPS,
    BLEED_TINT_MAP: BLEED_TINT_MAP,
    PIGMENT_MAP: PIGMENT_MAP,
    initPrebakedStamps: initPrebakedStamps,
    createRadiositySurface: createRadiositySurface,
    computeVertexBleedRGB: computeVertexBleedRGB
  };
})(window);
