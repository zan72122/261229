// src/textures.js
// Runtime Canvas2D procedural PBR texture synthesis (v3 full visual overhaul):
// - Physical direct-value roughnessMap (material.roughness = 1.0 across all mapped materials, zero double-multiplication)
// - Seamless 1024x1024 5-plank long-grain satin oakWood + onBeforeCompile world-space macro modulation + separate mat_wainscot_wood
// - Dedicated treeBark (512) & 3-layer 280-leaflet canopyFoliage (512) with leaf backlight translucency shader
// - 6 Strawberry ripeness/clearcoat grades, sun-kissed U-axis blush, nappage/wax/collar/pit roughness separation & pulp subsurface shader
// - Whipped cream top swirl + unfolded side turntable ribbon strokes + milk-fat subsurface & velvet rim shader
// - Wordless/numberless 2x2 illustrated Cafe Digital Menu Tablet screen (512), anodized aluminum, obsidian glass, and herringbone napkin weave.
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

  // Strictly seamless periodic 2D lattice noise with periods (px, py)
  function periodicNoise2D(x, y, px, py, seedOff) {
    const s = seedOff || 0;
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const x0 = (((xi % px) + px) % px) + s * 131;
    const x1 = (((xi + 1) % px + px) % px) + s * 131;
    const y0 = (((yi % py) + py) % py) + s * 197;
    const y1 = (((yi + 1) % py + py) % py) + s * 197;
    const idx00 = ((x0 * 73856093) ^ (y0 * 19349663)) & (HASH_SIZE - 1);
    const idx10 = ((x1 * 73856093) ^ (y0 * 19349663)) & (HASH_SIZE - 1);
    const idx01 = ((x0 * 73856093) ^ (y1 * 19349663)) & (HASH_SIZE - 1);
    const idx11 = ((x1 * 73856093) ^ (y1 * 19349663)) & (HASH_SIZE - 1);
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
      const y = 0.07 + Math.pow(t, 0.92) * 0.34;
      const theta = ((i * goldenAngle) % twoPi + twoPi) % twoPi;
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
    const hData = heightCanvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, size, size).data;

    const nCanvas = makeCanvas(size);
    const nCtx = nCanvas.getContext('2d', { willReadFrequently: true });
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

  // Builds complete PBR texture set { map, normalMap, bumpMap, roughnessMap, ... }
  function buildMapsFromHeightAndColor(colorCanvas, heightCanvas, roughBias, roughContrast, repX, repY, normalStrength, customRoughCanvas) {
    const size = heightCanvas.width;
    let roughCanvas = customRoughCanvas;

    if (!roughCanvas) {
      roughCanvas = makeCanvas(size);
      const hCtx = heightCanvas.getContext('2d', { willReadFrequently: true });
      const rCtx = roughCanvas.getContext('2d', { willReadFrequently: true });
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

  // =========================================================================
  // Custom Stylized PBR Shader Injections (Three.js r128 compatible)
  // =========================================================================

  // 1. World-space long-wavelength macro variation + outer tabletop edge vignette on Oak Tabletop
  function applyOakTableMacroShader(material) {
    material.customProgramCacheKey = function () { return 'oak_table_macro_v3'; };
    material.onBeforeCompile = function (shader) {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vOakWorldPos;'
        )
        .replace(
          '#include <project_vertex>',
          [
            '#include <project_vertex>',
            'vec4 oakLocalPos = vec4( transformed, 1.0 );',
            '#ifdef USE_INSTANCING',
            '  oakLocalPos = instanceMatrix * oakLocalPos;',
            '#endif',
            'vOakWorldPos = ( modelMatrix * oakLocalPos ).xyz;'
          ].join('\n')
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vOakWorldPos;'
        )
        .replace(
          '#include <map_fragment>',
          [
            '#include <map_fragment>',
            'float oakMacro = sin( vOakWorldPos.x * 1.46 + vOakWorldPos.z * 0.92 ) * 0.5',
            '               + cos( vOakWorldPos.x * 0.78 - vOakWorldPos.z * 1.85 ) * 0.5;',
            'diffuseColor.rgb *= ( 1.0 + oakMacro * 0.065 );',
            'diffuseColor.rgb *= ( 1.0 - smoothstep( 1.4, 3.2, length( vOakWorldPos.xz - vec2( 0.10, 0.18 ) ) ) * 0.08 );'
          ].join('\n')
        );
    };
  }

  // 2. Botanical Canopy Foliage Backlight Translucency (sunlit window leaf glow without candy gloss)
  function applyFoliageTranslucencyShader(material) {
    material.customProgramCacheKey = function () { return 'foliage_translucency_v3'; };
    material.onBeforeCompile = function (shader) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        [
          '#include <lights_fragment_end>',
          '#if ( NUM_DIR_LIGHTS > 0 )',
          'for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {',
          '  vec3 fLightDir = directionalLights[ i ].direction;',
          '  float fBack = max( 0.0, dot( -geometry.viewDir, fLightDir ) );',
          '  float fThin = pow( fBack, 1.5 ) * ( 0.40 + 0.60 * max( 0.0, -dot( geometry.normal, fLightDir ) ) );',
          '  reflectedLight.directDiffuse += directionalLights[ i ].color * diffuseColor.rgb * vec3( 0.72, 0.92, 0.36 ) * ( fBack * 0.18 + fThin * 0.10 );',
          '}',
          '#endif'
        ].join('\n')
      );
    };
  }

  // 3. Strawberry Pulp Subsurface Terminator Wrap & Backlit Rim Translucency
  function applyStrawberrySubsurfaceShader(material) {
    material.customProgramCacheKey = function () { return 'strawberry_pulp_sss_v3'; };
    material.onBeforeCompile = function (shader) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        [
          '#include <lights_fragment_end>',
          '#if ( NUM_DIR_LIGHTS > 0 )',
          '{',
          '  vec3 sbLightDir = directionalLights[ 0 ].direction;',
          '  float sbNdotL = dot( geometry.normal, sbLightDir );',
          '  float sbTermWrap = smoothstep( -0.35, 0.25, sbNdotL ) * ( 1.0 - smoothstep( 0.15, 0.75, sbNdotL ) );',
          '  float sbBackRim = pow( max( 0.0, dot( -geometry.viewDir, sbLightDir ) ), 2.0 ) * 0.45;',
          '  #if ( NUM_DIR_LIGHTS > 2 )',
          '    vec3 sbRimDir = directionalLights[ 2 ].direction;',
          '    sbBackRim += pow( max( 0.0, dot( -geometry.viewDir, sbRimDir ) ), 2.0 ) * 0.55;',
          '  #endif',
          '  reflectedLight.directDiffuse += vec3( 0.42, 0.035, 0.025 ) * ( sbTermWrap * 0.95 + sbBackRim * 0.52 );',
          '}',
          '#endif'
        ].join('\n')
      );
    };
  }

  // 4. Whipped Cream Milk-Fat Subsurface Scattering & Soft Velvet Aerated Rim
  function applyWhippedCreamSubsurfaceShader(material) {
    material.customProgramCacheKey = function () { return 'whipped_cream_milkfat_v3'; };
    material.onBeforeCompile = function (shader) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        [
          '#include <lights_fragment_end>',
          '#if ( NUM_DIR_LIGHTS > 0 )',
          '{',
          '  float crNdotL = dot( geometry.normal, directionalLights[ 0 ].direction );',
          '  float crWrap = smoothstep( -0.30, 0.35, crNdotL ) * ( 1.0 - smoothstep( 0.28, 0.88, crNdotL ) * 0.52 );',
          '  reflectedLight.directDiffuse += vec3( 1.00, 0.95, 0.86 ) * ( 0.14 * crWrap );',
          '}',
          '#endif',
          '{',
          '  float crRim = pow( 1.0 - max( 0.0, dot( geometry.normal, geometry.viewDir ) ), 3.0 );',
          '  reflectedLight.indirectDiffuse += vec3( 1.00, 0.97, 0.90 ) * ( crRim * 0.09 );',
          '}'
        ].join('\n')
      );
    };
  }

  // =========================================================================
  // Procedural Texture Generators
  // =========================================================================

  // 1. Satin Wide-Plank Oak / Walnut Wood (1024x1024, strictly periodic seamless, long-grain along U/X, 5 unequal wide boards)
  function generateOakWoodTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const rCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });
    const rCtx = rCanvas.getContext('2d', { willReadFrequently: true });

    const cImg = cCtx.createImageData(size, size);
    const hImg = hCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);

    // 5 wide unequal boards across V (each ~26..32cm wide when scaleV = 1 / 1.45m)
    const vBounds = [0.00, 0.19, 0.41, 0.60, 0.81, 1.00];
    const boardLumOff = [-0.035, 0.025, -0.015, 0.032, -0.010];
    const boardWarmOff = [-3.2, 2.6, -1.8, 3.8, -2.0];
    const boardPhaseU = [0.09, 0.43, 0.74, 0.26, 0.61];
    const boardCenterV = [-0.16, 0.20, -0.09, 0.14, -0.22];
    const boardRingFreq = [2.45, 3.10, 2.75, 3.35, 2.60];
    const buttJoints = [0.23, 0.71, 0.44, 0.86, 0.12];

    const twoPi = Math.PI * 2;

    for (let y = 0; y < size; y++) {
      const v = y / size;
      let b = 4;
      for (let k = 0; k < 5; k++) {
        if (v >= vBounds[k] && v < vBounds[k + 1]) {
          b = k;
          break;
        }
      }
      const v0 = vBounds[b];
      const v1 = vBounds[b + 1];
      const vSpan = v1 - v0;
      const vLocal = ((v - v0) / vSpan) * 2.0 - 1.0; // -1 .. +1 across board width

      // Distance in pixels to longitudinal plank joint (including y=0/size wrap!)
      const distSeamPx = Math.min(
        Math.abs(v - v0) * size,
        Math.abs(v1 - v) * size
      );

      for (let x = 0; x < size; x++) {
        const u = x / size;
        const idx = (y * size + x) * 4;

        // Staggered butt joint per board (subtle tone & phase shift across end-grain join)
        const uJoint = buttJoints[b];
        const seg = (u >= uJoint) ? 1 : 0;
        const distButtPx = Math.min(
          Math.abs(u - uJoint) * size,
          (1.0 - Math.abs(u - uJoint)) * size
        );

        const seedBase = b * 7 + seg * 3;
        const phaseU = boardPhaseU[b] + seg * 0.37;
        const vOff = boardCenterV[b] + (seg ? 0.18 : -0.06);

        // Gentle seamless low-amplitude warp (<= 0.65, zero busy wavy stripes!)
        const warp = (periodicNoise2D(u * 3, v * 6, 3, 6, seedBase) - 0.5) * 0.52
                   + (periodicNoise2D(u * 7, v * 12, 7, 12, seedBase + 2) - 0.5) * 0.22;

        // Long-stretched cathedral + quarter-sawn grain along U (2.2 .. 3.4 gentle growth curves across board width)
        const dv = vLocal - vOff;
        const duWave = Math.sin((u + phaseU) * twoPi) * 0.42;
        const rGrain = Math.sqrt(dv * dv * 2.4 + duWave * duWave);
        const ring = Math.pow(0.5 + 0.5 * Math.sin((rGrain * boardRingFreq[b] + warp) * twoPi), 1.6);

        // Fine longitudinal wood pore fibers & vessels stretched along U
        const pores = periodicNoise2D(u * 16, v * 180, 16, 180, seedBase + 5);
        const fineVessels = periodicNoise2D(u * 28, v * 320, 28, 320, seedBase + 9);
        const gentleCloud = (periodicNoise2D(u * 2, v * 4, 2, 4, seedBase + 11) - 0.5) * 0.10;

        // Controlled ΔL <= 0.12 blend
        const lumOff = boardLumOff[b] + (seg ? 0.012 : -0.008);
        let t = 0.46 + (ring - 0.5) * 0.36 + (pores - 0.5) * 0.20 + (fineVessels - 0.5) * 0.11 + gentleCloud + lumOff * 1.5;
        t = Math.max(0.0, Math.min(1.0, t));

        let cr, cg, cb;
        if (t < 0.5) {
          const k2 = t * 2.0;
          cr = P.oakDark.r + (P.oakMid.r - P.oakDark.r) * k2;
          cg = P.oakDark.g + (P.oakMid.g - P.oakDark.g) * k2;
          cb = P.oakDark.b + (P.oakMid.b - P.oakDark.b) * k2;
        } else {
          const k2 = (t - 0.5) * 2.0;
          cr = P.oakMid.r + (P.oakLight.r - P.oakMid.r) * k2;
          cg = P.oakMid.g + (P.oakLight.g - P.oakMid.g) * k2;
          cb = P.oakMid.b + (P.oakLight.b - P.oakMid.b) * k2;
        }

        const wShift = boardWarmOff[b];
        cr += wShift;
        cb -= wShift * 0.55;

        // Delicate pore darkening in deep open-grain vessels
        const isDeepPore = (fineVessels < 0.22 && pores < 0.42);
        let hVal = 148 + (ring - 0.5) * 18 + (pores - 0.5) * 16;
        // Satin varnish physical roughness: 0.34 (87) on smooth late-wood, 0.48 (122) in open pores
        let rVal = 87 + (1.0 - ring) * 14 + (1.0 - pores) * 18;

        if (isDeepPore) {
          cr -= 8;
          cg -= 7;
          cb -= 6;
          hVal -= 16;
          rVal = 124; // ~0.486
        }

        // Restrained 2px plank bevel seam & 1.5px staggered butt joint
        if (distSeamPx < 1.15) {
          const seamMix = 0.24 * (1.0 - distSeamPx / 1.15);
          cr = cr * (1.0 - seamMix) + 38 * seamMix;
          cg = cg * (1.0 - seamMix) + 24 * seamMix;
          cb = cb * (1.0 - seamMix) + 14 * seamMix;
          hVal -= 26 * (1.0 - distSeamPx / 1.15);
          rVal = 158; // ~0.62
        } else if (distButtPx < 0.95) {
          const buttMix = 0.18 * (1.0 - distButtPx / 0.95);
          cr = cr * (1.0 - buttMix) + 38 * buttMix;
          cg = cg * (1.0 - buttMix) + 24 * buttMix;
          cb = cb * (1.0 - buttMix) + 14 * buttMix;
          hVal -= 18 * (1.0 - distButtPx / 0.95);
          rVal = 148;
        }

        cImg.data[idx]     = Math.max(12, Math.min(242, Math.round(cr)));
        cImg.data[idx + 1] = Math.max(12, Math.min(240, Math.round(cg)));
        cImg.data[idx + 2] = Math.max(12, Math.min(238, Math.round(cb)));
        cImg.data[idx + 3] = 255;

        const hv = Math.max(20, Math.min(240, Math.round(hVal)));
        hImg.data[idx]     = hv;
        hImg.data[idx + 1] = hv;
        hImg.data[idx + 2] = hv;
        hImg.data[idx + 3] = 255;

        const rv = Math.max(68, Math.min(180, Math.round(rVal)));
        rImg.data[idx]     = rv;
        rImg.data[idx + 1] = rv;
        rImg.data[idx + 2] = rv;
        rImg.data[idx + 3] = 255;
      }
    }

    cCtx.putImageData(cImg, 0, 0);
    hCtx.putImageData(hImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.38, 0.14, 1, 1, 1.5, rCanvas);
  }

  // 2. Patisserie Floor: 8x8 Grouted Terracotta & Limestone Tiles with Low-Frequency Macro Variation (1024x1024)
  function generatePatisserieFloorTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });

    const cells = 8;
    const cell = size / cells;

    for (let gy = 0; gy < cells; gy++) {
      for (let gx = 0; gx < cells; gx++) {
        const isTerra = (gx + gy) % 2 === 0;
        const base = isTerra ? P.floorTerra : P.floorLimestone;
        const tileSeed = gy * 13 + gx * 29;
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

        cCtx.strokeStyle = 'rgba(66, 54, 64, 0.76)';
        cCtx.lineWidth = 4.5;
        cCtx.strokeRect(x0 + 2.25, y0 + 2.25, cell - 4.5, cell - 4.5);

        hCtx.strokeStyle = 'rgb(42, 42, 42)';
        hCtx.lineWidth = 6.0;
        hCtx.strokeRect(x0 + 3, y0 + 3, cell - 6, cell - 6);
      }
    }

    const cImg = cCtx.getImageData(0, 0, size, size);
    const cd = cImg.data;
    const twoPi = Math.PI * 2;
    for (let y = 0; y < size; y++) {
      const ny = y / size;
      const cy1 = Math.cos(ny * twoPi);
      const sy2 = Math.sin(ny * twoPi * 2.0 + 1.1);
      for (let x = 0; x < size; x++) {
        const nx = x / size;
        const wave = Math.sin(nx * twoPi + 0.4) * cy1 * 0.6 + Math.cos(nx * twoPi * 2.0 - 0.7) * sy2 * 0.4;
        const mod = 1.0 + wave * 0.10;
        const idx = (y * size + x) * 4;
        cd[idx]     = Math.max(16, Math.min(238, Math.round(cd[idx] * mod)));
        cd[idx + 1] = Math.max(16, Math.min(236, Math.round(cd[idx + 1] * mod)));
        cd[idx + 2] = Math.max(16, Math.min(234, Math.round(cd[idx + 2] * mod)));
      }
    }
    cCtx.putImageData(cImg, 0, 0);

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.48, 0.28, 2.5, 2.5, 3.2);
  }

  // 3. Woven Linen Center Placemat Runner & Bistro Tablecloth (1024x1024)
  function generateLinenClothTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });

    cCtx.fillStyle = 'rgb(' + P.linenBase.r + ',' + P.linenBase.g + ',' + P.linenBase.b + ')';
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = 'rgb(142,142,142)';
    hCtx.fillRect(0, 0, size, size);

    const band = size / 8;
    cCtx.fillStyle = 'rgba(' + P.linenStripe.r + ',' + P.linenStripe.g + ',' + P.linenStripe.b + ', 0.16)';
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
    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.88, 0.14, 2, 2, 2.1);
  }

  // 3B. Dedicated Ecru Herringbone Linen Napkin Weave with Drawnwork Hemstitch Border (512x512)
  function generateNapkinWeaveTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const rCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });
    const rCtx = rCanvas.getContext('2d', { willReadFrequently: true });

    const base = P.napkinEcru;
    const cImg = cCtx.createImageData(size, size);
    const hImg = hCtx.createImageData(size, size);

    // Fine herringbone linen warp & weft micro-weave
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const zig = Math.abs(((x >> 3) & 3) - 1.5);
        const thread = ((x + y + Math.round(zig * 2)) % 4 === 0) ? 1.0 : (((x - y) % 4 === 0) ? -0.8 : 0.1);
        const slub = (periodicNoise2D(x * 0.04, y * 0.22, 20, 112, 3) - 0.5) * 8 +
                     (periodicNoise2D(x * 0.22, y * 0.04, 112, 20, 7) - 0.5) * 8;

        const dr = thread * 4.5 + slub;
        cImg.data[idx]     = Math.max(40, Math.min(242, Math.round(base.r + dr)));
        cImg.data[idx + 1] = Math.max(40, Math.min(240, Math.round(base.g + dr * 0.95)));
        cImg.data[idx + 2] = Math.max(40, Math.min(235, Math.round(base.b + dr * 0.88)));
        cImg.data[idx + 3] = 255;

        const hv = Math.max(40, Math.min(235, Math.round(148 + thread * 34 + slub * 1.6)));
        hImg.data[idx]     = hv;
        hImg.data[idx + 1] = hv;
        hImg.data[idx + 2] = hv;
        hImg.data[idx + 3] = 255;
      }
    }
    cCtx.putImageData(cImg, 0, 0);
    hCtx.putImageData(hImg, 0, 0);

    // Matte natural linen roughness 0.88 .. 0.95 (RGB 224 .. 242)
    rCtx.fillStyle = 'rgb(232, 232, 232)';
    rCtx.fillRect(0, 0, size, size);

    // Delicate drawnwork / hemstitch border 24px inside outer edge
    const m = Math.round(size * (24 / 512));
    cCtx.strokeStyle = 'rgba(138, 122, 104, 0.42)';
    cCtx.lineWidth = 2.2;
    cCtx.strokeRect(m, m, size - m * 2, size - m * 2);

    hCtx.strokeStyle = 'rgb(74, 74, 74)';
    hCtx.lineWidth = 3.0;
    hCtx.strokeRect(m, m, size - m * 2, size - m * 2);

    // Tiny hemstitch eyelet perforations along the drawnwork seam
    cCtx.fillStyle = 'rgba(116, 100, 84, 0.45)';
    hCtx.fillStyle = 'rgb(52, 52, 52)';
    for (let t = m + 6; t <= size - m - 6; t += 8) {
      cCtx.fillRect(t - 1, m - 1, 2.2, 2.2);
      cCtx.fillRect(t - 1, size - m - 1, 2.2, 2.2);
      cCtx.fillRect(m - 1, t - 1, 2.2, 2.2);
      cCtx.fillRect(size - m - 1, t - 1, 2.2, 2.2);

      hCtx.fillRect(t - 1.2, m - 1.2, 2.5, 2.5);
      hCtx.fillRect(t - 1.2, size - m - 1.2, 2.5, 2.5);
      hCtx.fillRect(m - 1.2, t - 1.2, 2.5, 2.5);
      hCtx.fillRect(size - m - 1.2, t - 1.2, 2.5, 2.5);
    }

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.91, 0.08, 1, 1, 2.0, rCanvas);
  }

  // 4. Warm Bone-China Porcelain Plate with Double Relief Ring & Champagne-Gold Hairline Rim (1024x1024)
  function generatePorcelainTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const rCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });
    const rCtx = rCanvas.getContext('2d', { willReadFrequently: true });

    const cx = size / 2;
    const cy = size / 2;
    const maxR = size * 0.5;

    const grad = cCtx.createRadialGradient(cx, cy, size * 0.04, cx, cy, maxR);
    grad.addColorStop(0.00, 'rgb(' + P.porcelainBase.r + ',' + P.porcelainBase.g + ',' + P.porcelainBase.b + ')');
    grad.addColorStop(0.64, 'rgb(' + P.porcelainBase.r + ',' + P.porcelainBase.g + ',' + P.porcelainBase.b + ')');
    grad.addColorStop(0.76, 'rgb(' + P.porcelainRim.r + ',' + P.porcelainRim.g + ',' + P.porcelainRim.b + ')');
    grad.addColorStop(0.96, 'rgb(' + (P.porcelainBase.r - 3) + ',' + (P.porcelainBase.g - 3) + ',' + (P.porcelainBase.b - 4) + ')');
    grad.addColorStop(1.00, 'rgb(' + P.porcelainRim.r + ',' + P.porcelainRim.g + ',' + P.porcelainRim.b + ')');
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, 0, size, size);

    // Physical bone-china glaze roughness (0.09 .. 0.16 -> RGB 23 .. 41, metallic gold trim even crisper at 0.08)
    rCtx.fillStyle = 'rgb(33, 33, 33)';
    rCtx.fillRect(0, 0, size, size);
    for (let i = 0; i < 320; i++) {
      const x = (i * 131) % size;
      const y = (i * 197) % size;
      const rad = 18 + (i % 6) * 10;
      rCtx.fillStyle = (i % 2 === 0) ? 'rgba(42,42,42,0.16)' : 'rgba(23,23,23,0.16)';
      rCtx.beginPath();
      rCtx.arc(x, y, rad, 0, Math.PI * 2);
      rCtx.fill();
    }

    const hGrad = hCtx.createRadialGradient(cx, cy, size * 0.05, cx, cy, maxR);
    hGrad.addColorStop(0.00, 'rgb(142,142,142)');
    hGrad.addColorStop(0.68, 'rgb(146,146,146)');
    hGrad.addColorStop(0.76, 'rgb(192,192,192)');
    hGrad.addColorStop(0.96, 'rgb(212,212,212)');
    hGrad.addColorStop(1.00, 'rgb(185,185,185)');
    hCtx.fillStyle = hGrad;
    hCtx.fillRect(0, 0, size, size);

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

    const goldStr = 'rgba(' + P.porcelainGold.r + ',' + P.porcelainGold.g + ',' + P.porcelainGold.b + ', 0.88)';
    cCtx.strokeStyle = goldStr;
    cCtx.lineWidth = 2.8;
    cCtx.beginPath();
    cCtx.arc(cx, cy, maxR * 0.945, 0, Math.PI * 2);
    cCtx.stroke();

    rCtx.strokeStyle = 'rgb(20, 20, 20)';
    rCtx.lineWidth = 3.0;
    rCtx.beginPath();
    rCtx.arc(cx, cy, maxR * 0.945, 0, Math.PI * 2);
    rCtx.stroke();

    cCtx.strokeStyle = 'rgba(' + P.porcelainGold.r + ',' + P.porcelainGold.g + ',' + P.porcelainGold.b + ', 0.48)';
    cCtx.lineWidth = 1.6;
    cCtx.beginPath();
    cCtx.arc(cx, cy, maxR * 0.745, 0, Math.PI * 2);
    cCtx.stroke();

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.13, 0.06, 1, 1, 1.8, rCanvas);
  }

  // 5. Sponge Cake & Baked Pizza Dough Crust (512x512)
  function generateSpongePastryTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });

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
    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.86, 0.18, 2, 2, 2.8);
  }

  // 6. Whipped Cream (1024x1024):
  // - Top center (0..0.34*size): 72 swirling arcuate palette-knife strokes
  // - Unfolded shoulder & vertical side wall (0.30..0.50*size): 28 overlapping asymmetric turntable ribbon strokes
  // - Direct physical roughnessMap: 0.28..0.34 on smoothed butterfat knife sweeps vs 0.52..0.62 on aerated whipped pores!
  function generateWhippedCreamTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const rCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });
    const rCtx = rCanvas.getContext('2d', { willReadFrequently: true });

    const cx = size * 0.5;
    const cy = size * 0.5;

    cCtx.fillStyle = 'rgb(' + P.whippedCream.r + ',' + P.whippedCream.g + ',' + P.whippedCream.b + ')';
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = 'rgb(158, 158, 158)';
    hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = 'rgb(116, 116, 116)'; // ~0.455 base butterfat sheen
    rCtx.fillRect(0, 0, size, size);

    // A. 72 palette-knife curved nappe strokes swirling across cake top surface (0 .. 0.34 * size)
    for (let i = 0; i < 72; i++) {
      const baseAngle = (i / 72) * Math.PI * 2 + (hashInt(i * 11) - 0.5) * 0.08;
      const rStart = size * (0.025 + (i % 5) * 0.042);
      const rEnd = size * (0.25 + ((i * 7) % 6) * 0.018);
      const swirlTwist = 0.44 + (i % 3) * 0.14;

      const x0 = cx + Math.cos(baseAngle) * rStart;
      const y0 = cy + Math.sin(baseAngle) * rStart;
      const xm = cx + Math.cos(baseAngle + swirlTwist * 0.55) * ((rStart + rEnd) * 0.54);
      const ym = cy + Math.sin(baseAngle + swirlTwist * 0.55) * ((rStart + rEnd) * 0.54);
      const x1 = cx + Math.cos(baseAngle + swirlTwist) * rEnd;
      const y1 = cy + Math.sin(baseAngle + swirlTwist) * rEnd;

      const strokeW = 9 + (i % 4) * 4.5;

      cCtx.strokeStyle = (i % 2 === 0) ? 'rgba(244, 238, 226, 0.34)' : 'rgba(208, 200, 188, 0.22)';
      cCtx.lineWidth = strokeW;
      cCtx.lineCap = 'round';
      cCtx.beginPath();
      cCtx.moveTo(x0, y0);
      cCtx.quadraticCurveTo(xm, ym, x1, y1);
      cCtx.stroke();

      // Asymmetric knife ridge (crisp raised lip naast smooth sweep)
      hCtx.strokeStyle = (i % 2 === 0) ? 'rgba(232, 232, 232, 0.56)' : 'rgba(102, 102, 102, 0.48)';
      hCtx.lineWidth = strokeW * 0.65;
      hCtx.lineCap = 'round';
      hCtx.beginPath();
      hCtx.moveTo(x0, y0);
      hCtx.quadraticCurveTo(xm, ym, x1, y1);
      hCtx.stroke();

      // Burnished butterfat knife sheen (0.28..0.34 -> RGB 71..87) vs aerated ridge (0.52 -> RGB 133)
      rCtx.strokeStyle = (i % 2 === 0) ? 'rgba(76, 76, 76, 0.62)' : 'rgba(136, 136, 136, 0.44)';
      rCtx.lineWidth = strokeW * 0.78;
      rCtx.lineCap = 'round';
      rCtx.beginPath();
      rCtx.moveTo(x0, y0);
      rCtx.quadraticCurveTo(xm, ym, x1, y1);
      rCtx.stroke();
    }

    // B. 28 overlapping asymmetric turntable palette-knife ribbon strokes across unfolded shoulder & side wall (0.29 .. 0.49 * size)
    for (let s = 0; s < 28; s++) {
      const rr = size * (0.29 + (s / 28) * 0.20);
      const startA = hashInt(s * 17 + 3) * Math.PI * 2;
      const spanA = Math.PI * (0.85 + hashInt(s * 29 + 7) * 0.85);
      const ribbonW = 9 + (s % 3) * 4;

      // Broad smoothed creamy ribbon sweep (gradual side of sawtooth)
      cCtx.strokeStyle = (s % 2 === 0) ? 'rgba(245, 239, 228, 0.28)' : 'rgba(210, 201, 189, 0.22)';
      cCtx.lineWidth = ribbonW;
      cCtx.lineCap = 'round';
      cCtx.beginPath();
      cCtx.arc(cx, cy, rr, startA, startA + spanA);
      cCtx.stroke();

      hCtx.strokeStyle = 'rgba(198, 198, 198, 0.45)';
      hCtx.lineWidth = ribbonW * 0.85;
      hCtx.beginPath();
      cCtx.lineCap = 'round';
      hCtx.arc(cx, cy, rr, startA, startA + spanA);
      hCtx.stroke();

      // Smoothed knife sweep sheen (roughness ~0.29 -> RGB 74)
      rCtx.strokeStyle = 'rgba(74, 74, 74, 0.65)';
      rCtx.lineWidth = ribbonW * 0.82;
      rCtx.beginPath();
      rCtx.arc(cx, cy, rr, startA, startA + spanA);
      rCtx.stroke();

      // Sharp asymmetric palette-knife step edge on outer side of ribbon (steep side of sawtooth!)
      hCtx.strokeStyle = 'rgba(242, 242, 242, 0.62)';
      hCtx.lineWidth = 2.6;
      hCtx.beginPath();
      hCtx.arc(cx, cy, rr + ribbonW * 0.36, startA + 0.03, startA + spanA - 0.03);
      hCtx.stroke();

      hCtx.strokeStyle = 'rgba(84, 84, 84, 0.58)';
      hCtx.lineWidth = 2.4;
      hCtx.beginPath();
      hCtx.arc(cx, cy, rr + ribbonW * 0.48, startA + 0.03, startA + spanA - 0.03);
      hCtx.stroke();
    }

    // C. Micro whipped-cream air pores (matte aerated pockets: roughness 0.54..0.62 -> RGB 138..158)
    for (let p = 0; p < 760; p++) {
      const px = hashInt(p * 19 + 5) * size;
      const py = hashInt(p * 31 + 13) * size;
      const pr = 1.0 + (p % 3) * 0.8;
      cCtx.fillStyle = 'rgba(196, 188, 178, 0.19)';
      cCtx.beginPath();
      cCtx.arc(px, py, pr, 0, Math.PI * 2);
      cCtx.fill();

      hCtx.fillStyle = 'rgba(84, 84, 84, 0.52)';
      hCtx.beginPath();
      hCtx.arc(px, py, pr * 1.15, 0, Math.PI * 2);
      hCtx.fill();

      const poreR = 138 + (p % 3) * 10; // 138..158 (0.54..0.62)
      rCtx.fillStyle = 'rgba(' + poreR + ',' + poreR + ',' + poreR + ', 0.72)';
      rCtx.beginPath();
      rCtx.arc(px, py, pr * 1.35, 0, Math.PI * 2);
      rCtx.fill();
    }

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.45, 0.22, 1, 1, 3.6, rCanvas);
  }

  // 7. Strawberry Skin (1024x1024):
  // - ZERO painted 2D seed dots!
  // - V-axis ripeness gradient + seamless U-axis sun-ripened one-sided blush (-8% darker ripe face vs +9% fresh coral face)
  // - Direct physical roughnessMap: 0.08..0.14 wet nappage gloss, 0.19..0.34 natural skin wax patches,
  //   0.46..0.58 matte calyx collar neck, and 0.66 matte seed dimple bottoms!
  function generateStrawberrySkinTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const rCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });
    const rCtx = rCanvas.getContext('2d', { willReadFrequently: true });

    // 1. Base V-axis ripeness carrier (flipY=true: y=0 is v=1 calyx top, y=size is v=0 berry base/tip)
    const vGrad = cCtx.createLinearGradient(0, size, 0, 0);
    vGrad.addColorStop(0.00, 'rgb(198, 174, 172)'); // Deep ripe juice base
    vGrad.addColorStop(0.44, 'rgb(232, 220, 216)'); // Full juicy mid-body carrier
    vGrad.addColorStop(0.77, 'rgb(245, 214, 194)'); // Warm coral shoulder
    vGrad.addColorStop(0.87, 'rgb(236, 228, 196)'); // Nectar transition near calyx
    vGrad.addColorStop(1.00, 'rgb(218, 228, 186)'); // Pale cream-green calyx collar
    cCtx.fillStyle = vGrad;
    cCtx.fillRect(0, 0, size, size);

    // 2. Apply U-axis sun-kissed one-sided ripeness gradient + multi-zone physical roughness base pixel-by-pixel
    const cImg = cCtx.getImageData(0, 0, size, size);
    const rImg = rCtx.createImageData(size, size);
    const cd = cImg.data;
    const rd = rImg.data;
    const twoPi = Math.PI * 2;

    for (let y = 0; y < size; y++) {
      const v = 1.0 - (y / size); // Three.js UV v in [0..1]
      // Collar fade (0 on main berry body, 1 at calyx neck v = 0.85..1.0)
      const collarT = Math.max(0.0, Math.min(1.0, (v - 0.82) / 0.16));
      const collarSmooth = collarT * collarT * (3.0 - 2.0 * collarT);
      // Sun-blush weakens right under calyx leaves
      const blushMask = 1.0 - collarSmooth * 0.65;

      for (let x = 0; x < size; x++) {
        const u = x / size;
        const idx = (y * size + x) * 4;

        // Seamless U-axis sun exposure: +1 on sun-ripened face (u=0/1), -1 on shaded coral face (u=0.5)
        const sunSide = Math.cos(u * twoPi) * blushMask;
        const subtleMottle = (periodicNoise2D(u * 5, v * 6, 5, 6, 2) - 0.5) * 0.08;
        const exposure = sunSide + subtleMottle;

        let cr = cd[idx];
        let cg = cd[idx + 1];
        let cb = cd[idx + 2];

        if (exposure >= 0) {
          // Sun-ripened side: -8% deeper ruby luminance & stronger red chroma
          cr *= (1.0 - exposure * 0.045);
          cg *= (1.0 - exposure * 0.145);
          cb *= (1.0 - exposure * 0.135);
        } else {
          // Shaded fresh side: +9% lighter warm coral-nectar blush
          const sh = -exposure;
          cr *= (1.0 + sh * 0.065);
          cg *= (1.0 + sh * 0.125);
          cb *= (1.0 + sh * 0.095);
        }

        cd[idx]     = Math.max(16, Math.min(252, Math.round(cr)));
        cd[idx + 1] = Math.max(16, Math.min(248, Math.round(cg)));
        cd[idx + 2] = Math.max(16, Math.min(244, Math.round(cb)));

        // Direct physical roughness:
        // Wet nappage swell (0.08..0.13) + 2-octave natural fruit-skin wax micro-patches (up to 0.19..0.33)
        const wax1 = periodicNoise2D(u * 6, v * 7, 6, 7, 11);
        const wax2 = periodicNoise2D(u * 18, v * 10, 18, 10, 17);
        const waxPatch = Math.max(0.0, wax1 * 0.65 + wax2 * 0.35 - 0.44) / 0.56; // 0 in glazed areas, 0..1 in natural wax patches
        let roughPhys = 0.09 + (1.0 - Math.sin(Math.min(1.0, v * 1.15) * Math.PI)) * 0.035 + waxPatch * 0.22;

        // Smooth transition to matte botanical neck under calyx (0.46..0.58)
        const neckRough = 0.48 + wax2 * 0.10;
        roughPhys = roughPhys * (1.0 - collarSmooth) + neckRough * collarSmooth;

        const rv = Math.max(18, Math.min(220, Math.round(roughPhys * 255)));
        rd[idx]     = rv;
        rd[idx + 1] = rv;
        rd[idx + 2] = rv;
        rd[idx + 3] = 255;
      }
    }
    cCtx.putImageData(cImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    // 3. Fine longitudinal berry skin micro-fibers (zero seed dots!)
    for (let i = 0; i < 460; i++) {
      const fx = hashInt(i * 23 + 3) * size;
      const fy = hashInt(i * 41 + 9) * size;
      const flen = 18 + (i % 5) * 11;
      cCtx.strokeStyle = (i % 2 === 0) ? 'rgba(255, 240, 232, 0.08)' : 'rgba(148, 98, 94, 0.08)';
      cCtx.lineWidth = 1.2;
      cCtx.beginPath();
      cCtx.moveTo(fx, fy);
      cCtx.lineTo(fx + (hashInt(i) - 0.5) * 6, fy + flen);
      cCtx.stroke();

      rCtx.strokeStyle = (i % 3 === 0) ? 'rgba(72, 72, 72, 0.18)' : 'rgba(24, 24, 24, 0.16)';
      rCtx.lineWidth = 1.3;
      rCtx.beginPath();
      rCtx.moveTo(fx, fy);
      rCtx.lineTo(fx + (hashInt(i) - 0.5) * 6, fy + flen);
      rCtx.stroke();
    }

    // 4. Baseline berry skin height (218) + 42 Gaussian Fibonacci seed dimples & wet meniscus rim / matte pit bottom
    hCtx.fillStyle = 'rgb(218, 218, 218)';
    hCtx.fillRect(0, 0, size, size);

    const pitVal = Math.round(0.66 * 255);     // 168 (matte dimple interior)
    const rimWetVal = Math.round(0.085 * 255); // 22  (sharp nappage meniscus ring around dimple rim!)
    const pitRadPx = 14 * (size / 1024) * 1.15;

    for (let i = 0; i < STRAWBERRY_SEEDS_UV.length; i++) {
      const sd = STRAWBERRY_SEEDS_UV[i];
      const py = (1.0 - sd.v) * size;
      const basePx = sd.u * size;

      for (let wrap = -1; wrap <= 1; wrap++) {
        const px = basePx + wrap * size;
        if (px < -pitRadPx * 2 || px > size + pitRadPx * 2) continue;

        const cg = cCtx.createRadialGradient(px, py, 0, px, py, pitRadPx * 1.15);
        cg.addColorStop(0.00, 'rgba(132, 66, 62, 0.32)');
        cg.addColorStop(0.55, 'rgba(162, 92, 86, 0.14)');
        cg.addColorStop(0.85, 'rgba(255, 238, 230, 0.09)');
        cg.addColorStop(1.00, 'rgba(232, 220, 216, 0.0)');
        cCtx.fillStyle = cg;
        cCtx.beginPath();
        cCtx.arc(px, py, pitRadPx * 1.15, 0, Math.PI * 2);
        cCtx.fill();

        const hg = hCtx.createRadialGradient(px, py, 0, px, py, pitRadPx * 1.28);
        hg.addColorStop(0.00, 'rgb(36, 36, 36)');
        hg.addColorStop(0.38, 'rgb(86, 86, 86)');
        hg.addColorStop(0.72, 'rgb(194, 194, 194)');
        hg.addColorStop(0.88, 'rgb(238, 238, 238)');
        hg.addColorStop(1.00, 'rgba(218, 218, 218, 0)');
        hCtx.fillStyle = hg;
        hCtx.beginPath();
        hCtx.arc(px, py, pitRadPx * 1.28, 0, Math.PI * 2);
        hCtx.fill();

        // Wet nappage rim (0.085) surrounding matte seed pit bottom (0.66)
        const rg = rCtx.createRadialGradient(px, py, 0, px, py, pitRadPx * 1.22);
        rg.addColorStop(0.00, 'rgb(' + pitVal + ',' + pitVal + ',' + pitVal + ')');
        rg.addColorStop(0.46, 'rgb(138, 138, 138)');
        rg.addColorStop(0.78, 'rgba(' + rimWetVal + ',' + rimWetVal + ',' + rimWetVal + ', 0.85)');
        rg.addColorStop(1.00, 'rgba(' + rimWetVal + ',' + rimWetVal + ',' + rimWetVal + ', 0.0)');
        rCtx.fillStyle = rg;
        rCtx.beginPath();
        rCtx.arc(px, py, pitRadPx * 1.22, 0, Math.PI * 2);
        rCtx.fill();
      }
    }

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.16, 0.28, 1, 1, 3.3, rCanvas);
  }

  // 8. Leaf Botanical (512x512): Strawberry Calyx & Basil Leaf with Midrib + 6 Pairs of Lateral Veins
  function generateLeafBotanicalTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });

    const cx = size * 0.5;
    const bg = cCtx.createRadialGradient(cx, size * 0.5, size * 0.05, cx, size * 0.5, size * 0.55);
    bg.addColorStop(0.0, 'rgb(228, 238, 214)');
    bg.addColorStop(0.7, 'rgb(206, 222, 194)');
    bg.addColorStop(1.0, 'rgb(174, 196, 166)');
    cCtx.fillStyle = bg;
    cCtx.fillRect(0, 0, size, size);

    hCtx.fillStyle = 'rgb(148, 148, 148)';
    hCtx.fillRect(0, 0, size, size);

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
        cCtx.beginPath();
        hCtx.moveTo(cx, yStart);
        hCtx.quadraticCurveTo(cx + side * span * 0.55, yStart - size * 0.03, cx + side * span, yStart - size * 0.09);
        hCtx.stroke();
      }
    }

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.46, 0.20, 1, 1, 2.6);
  }

  // 8B. Dedicated Tree Bark Texture (512x512): Natural grey-brown street & olive bark with vertical fissures & subtle moss
  function generateTreeBarkTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const rCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });
    const rCtx = rCanvas.getContext('2d', { willReadFrequently: true });

    const cImg = cCtx.createImageData(size, size);
    const hImg = hCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);

    const base = P.treeBarkBase;
    const groove = P.treeBarkGroove;
    const lichen = P.treeBarkLichen;

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const idx = (y * size + x) * 4;

        // Vertical bark fissures with organic meandering warp
        const warpU = (periodicNoise2D(u * 6, v * 5, 6, 5, 31) - 0.5) * 0.14;
        const ridge1 = periodicNoise2D((u + warpU) * 18, v * 4, 18, 4, 37);
        const ridge2 = periodicNoise2D((u - warpU * 0.5) * 36, v * 9, 36, 9, 41);
        const micro = periodicNoise2D(u * 72, v * 48, 72, 48, 43);

        // Sharp fissure valleys vs rough bark plates
        const plate = Math.pow(Math.max(0.0, Math.min(1.0, ridge1 * 0.62 + ridge2 * 0.28 + micro * 0.10)), 0.85);
        const fissure = Math.pow(plate, 1.45);

        let cr = groove.r + (base.r - groove.r) * fissure + (micro - 0.5) * 14;
        let cg = groove.g + (base.g - groove.g) * fissure + (micro - 0.5) * 13;
        let cb = groove.b + (base.b - groove.b) * fissure + (micro - 0.5) * 11;

        // ~6% subtle sunlit moss/lichen flecks on raised bark plates
        const mossN = periodicNoise2D(u * 10, v * 10, 10, 10, 53);
        if (mossN > 0.78 && fissure > 0.52) {
          const mMix = Math.min(0.42, (mossN - 0.78) * 1.9);
          cr = cr * (1.0 - mMix) + lichen.r * mMix;
          cg = cg * (1.0 - mMix) + lichen.g * mMix;
          cb = cb * (1.0 - mMix) + lichen.b * mMix;
        }

        cImg.data[idx]     = Math.max(12, Math.min(220, Math.round(cr)));
        cImg.data[idx + 1] = Math.max(12, Math.min(218, Math.round(cg)));
        cImg.data[idx + 2] = Math.max(12, Math.min(210, Math.round(cb)));
        cImg.data[idx + 3] = 255;

        const hv = Math.max(18, Math.min(242, Math.round(28 + fissure * 198)));
        hImg.data[idx]     = hv;
        hImg.data[idx + 1] = hv;
        hImg.data[idx + 2] = hv;
        hImg.data[idx + 3] = 255;

        // Completely matte rough bark: 0.86 .. 0.96 (RGB 219 .. 245)
        const rv = Math.round(245 - fissure * 26);
        rImg.data[idx]     = rv;
        rImg.data[idx + 1] = rv;
        rImg.data[idx + 2] = rv;
        rImg.data[idx + 3] = 255;
      }
    }

    cCtx.putImageData(cImg, 0, 0);
    hCtx.putImageData(hImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.91, 0.10, 1, 2, 3.2, rCanvas);
  }

  // 8C. Multi-Layered Canopy Foliage Texture (512x512):
  // 280 seamlessly-wrapped overlapping small botanical leaflets across 3 depth tiers (eliminating single-leaf candy sphere look!)
  function generateCanopyFoliageTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const rCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });
    const rCtx = rCanvas.getContext('2d', { willReadFrequently: true });

    // Deep interstitial branch/leaf-gap shadow base
    cCtx.fillStyle = 'rgb(74, 92, 70)';
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = 'rgb(24, 24, 24)';
    hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = 'rgb(232, 232, 232)'; // 0.91
    rCtx.fillRect(0, 0, size, size);

    const tiers = [
      // Tier 1: Deep interior shaded leaves (95 leaves)
      { count: 95,  seedOff: 100, rCol: 92,  gCol: 112, bCol: 86,  hBase: 52,  rByte: 224, showVein: false, showEdge: false },
      // Tier 2: Mid-canopy leaf cluster carrier (105 leaves)
      { count: 105, seedOff: 300, rCol: 168, gCol: 192, bCol: 152, hBase: 145, rByte: 189, showVein: true,  showEdge: false },
      // Tier 3: Sunlit outer young leaflets (80 leaves) -> Total = 280 leaflets!
      { count: 80,  seedOff: 600, rCol: 218, gCol: 234, bCol: 192, hBase: 228, rByte: 158, showVein: true,  showEdge: true  }
    ];

    function drawLeafletOnCtx(ctx, len, wid) {
      const hl = len * 0.5;
      const hw = wid * 0.5;
      ctx.beginPath();
      ctx.moveTo(-hl, 0);
      ctx.bezierCurveTo(-hl * 0.35, -hw * 1.12, hl * 0.38, -hw * 0.95, hl, 0);
      ctx.bezierCurveTo(hl * 0.38, hw * 0.95, -hl * 0.35, hw * 1.12, -hl, 0);
      ctx.closePath();
    }

    const scale = size / 512;
    for (let t = 0; t < tiers.length; t++) {
      const tr = tiers[t];
      for (let i = 0; i < tr.count; i++) {
        const s = tr.seedOff + i * 13;
        const bx = hashInt(s + 1) * size;
        const by = hashInt(s + 2) * size;
        const ang = hashInt(s + 3) * Math.PI * 2;
        const len = (22 + hashInt(s + 4) * 20) * scale; // 22..42px
        const wid = (12 + hashInt(s + 5) * 12) * scale; // 12..24px
        const jit = (hashInt(s + 6) - 0.5) * 20;

        const lr = Math.max(40, Math.min(246, Math.round(tr.rCol + jit)));
        const lg = Math.max(48, Math.min(250, Math.round(tr.gCol + jit)));
        const lb = Math.max(36, Math.min(236, Math.round(tr.bCol + jit * 0.8)));
        const lh = Math.max(24, Math.min(248, Math.round(tr.hBase + (hashInt(s + 7) - 0.5) * 22)));
        const lRough = Math.max(142, Math.min(238, Math.round(tr.rByte + (hashInt(s + 8) - 0.5) * 14)));

        // Seamless 3x3 tiling wrap across X and Y boundaries
        for (let wy = -1; wy <= 1; wy++) {
          const py = by + wy * size;
          if (py < -len || py > size + len) continue;
          for (let wx = -1; wx <= 1; wx++) {
            const px = bx + wx * size;
            if (px < -len || px > size + len) continue;

            // Color leaf silhouette + midrib + optional sunlit serrated edge highlight
            cCtx.save();
            cCtx.translate(px, py);
            cCtx.rotate(ang);
            drawLeafletOnCtx(cCtx, len, wid);
            cCtx.fillStyle = 'rgb(' + lr + ',' + lg + ',' + lb + ')';
            cCtx.fill();
            if (tr.showEdge) {
              cCtx.strokeStyle = 'rgba(242, 250, 218, 0.42)';
              cCtx.lineWidth = 1.1;
              cCtx.stroke();
            } else {
              cCtx.strokeStyle = 'rgba(56, 74, 52, 0.30)';
              cCtx.lineWidth = 0.9;
              cCtx.stroke();
            }
            if (tr.showVein) {
              cCtx.strokeStyle = 'rgba(240, 248, 216, 0.46)';
              cCtx.lineWidth = 1.2;
              cCtx.beginPath();
              cCtx.moveTo(-len * 0.42, 0);
              cCtx.lineTo(len * 0.38, 0);
              cCtx.stroke();
            }
            cCtx.restore();

            // Heightmap leaf relief (produces crisp individual leaflet normals via Sobel 3.4!)
            hCtx.save();
            hCtx.translate(px, py);
            hCtx.rotate(ang);
            drawLeafletOnCtx(hCtx, len, wid);
            hCtx.fillStyle = 'rgb(' + lh + ',' + lh + ',' + lh + ')';
            hCtx.fill();
            hCtx.strokeStyle = 'rgba(20, 20, 20, 0.45)';
            hCtx.lineWidth = 1.2;
            hCtx.stroke();
            if (tr.showVein) {
              const vh = Math.min(252, lh + 18);
              hCtx.strokeStyle = 'rgb(' + vh + ',' + vh + ',' + vh + ')';
              hCtx.lineWidth = 1.3;
              hCtx.beginPath();
              hCtx.moveTo(-len * 0.40, 0);
              hCtx.lineTo(len * 0.36, 0);
              hCtx.stroke();
            }
            hCtx.restore();

            // Roughness per leaflet (0.62 sunlit .. 0.88 deep shade)
            rCtx.save();
            rCtx.translate(px, py);
            rCtx.rotate(ang);
            drawLeafletOnCtx(rCtx, len, wid);
            rCtx.fillStyle = 'rgb(' + lRough + ',' + lRough + ',' + lRough + ')';
            rCtx.fill();
            rCtx.restore();
          }
        }
      }
    }

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.74, 0.22, 2, 2, 3.4, rCanvas);
  }

  // 9. Savory & Smooth Fruit Skin (512x512): Cherry Tomato, Glossy Cherry, Melon Flesh & Shrimp Shell
  function generateSavoryFruitSkinTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });

    const grad = cCtx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0.0, 'rgb(236, 232, 226)');
    grad.addColorStop(0.5, 'rgb(226, 222, 216)');
    grad.addColorStop(1.0, 'rgb(208, 202, 196)');
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, 0, size, size);

    hCtx.fillStyle = 'rgb(172, 172, 172)';
    hCtx.fillRect(0, 0, size, size);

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

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.20, 0.12, 1, 1, 1.8);
  }

  // 10. Crisp Wafer Cookie: Sharp Pyramidal Waffle Lattice Emboss (24px pitch, 512x512)
  function generateWaferCookieTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });

    const cImg = cCtx.createImageData(size, size);
    const hImg = hCtx.createImageData(size, size);
    const pitch = 24;
    const valley = P.waferValley;
    const peak = P.waferPeak;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const rx = (x + y) * 0.70710678;
        const ry = (x - y + size * 2) * 0.70710678;
        const fx = Math.abs(((rx % pitch) / pitch) * 2.0 - 1.0);
        const fy = Math.abs(((ry % pitch) / pitch) * 2.0 - 1.0);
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

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.86, 0.16, 1, 1, 3.4);
  }

  // 11. Tempered Chocolate, Macaron Shell & Salami Grain (512x512)
  function generateChocoCookieTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });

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
    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.38, 0.18, 1, 1, 2.0);
  }

  // 12. Character Skin (512x512)
  function generateCharacterSkinTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });

    const grad = cCtx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0.0, 'rgb(238, 226, 218)');
    grad.addColorStop(0.48, 'rgb(242, 220, 210)');
    grad.addColorStop(1.0, 'rgb(228, 210, 202)');
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, 0, size, size);

    const blush = cCtx.createRadialGradient(size * 0.5, size * 0.52, size * 0.04, size * 0.5, size * 0.52, size * 0.36);
    blush.addColorStop(0.0, 'rgba(235, 168, 158, 0.22)');
    blush.addColorStop(1.0, 'rgba(235, 168, 158, 0.0)');
    cCtx.fillStyle = blush;
    cCtx.fillRect(0, 0, size, size);

    hCtx.fillStyle = 'rgb(160, 160, 160)';
    hCtx.fillRect(0, 0, size, size);
    for (let i = 0; i < 300; i++) {
      const x = hashInt(i * 17) * size;
      const y = hashInt(i * 29 + 3) * size;
      hCtx.fillStyle = (i % 2 === 0) ? 'rgba(168,168,168,0.35)' : 'rgba(152,152,152,0.35)';
      hCtx.fillRect(x, y, 3, 3);
    }

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.58, 0.08, 1, 1, 0.9);
  }

  // 13. Character Hair (512x512)
  function generateCharacterHairTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });

    cCtx.fillStyle = 'rgb(214, 202, 194)';
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = 'rgb(150, 150, 150)';
    hCtx.fillRect(0, 0, size, size);

    const halo = cCtx.createLinearGradient(0, 0, 0, size);
    halo.addColorStop(0.0, 'rgba(170, 155, 146, 0.30)');
    halo.addColorStop(0.38, 'rgba(255, 246, 236, 0.32)');
    halo.addColorStop(0.52, 'rgba(214, 202, 194, 0.05)');
    halo.addColorStop(1.0, 'rgba(150, 135, 126, 0.32)');
    cCtx.fillStyle = halo;
    cCtx.fillRect(0, 0, size, size);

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

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.50, 0.20, 1, 1, 2.5);
  }

  // 14. Mirror-Polished Silverware & Brass Hairline Metal (512x512, roughness 0.09..0.18)
  function generateBrushedMetalTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });

    cCtx.fillStyle = 'rgb(228, 232, 238)';
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = 'rgb(164, 164, 164)';
    hCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 380; i++) {
      const y = (i / 380) * size;
      const lum = 210 + ((i * 37) % 32);
      cCtx.fillStyle = 'rgba(' + lum + ',' + (lum + 2) + ',' + (lum + 4) + ', 0.42)';
      cCtx.fillRect(0, y, size, 1.5);
      const hv = 144 + ((i * 29) % 44);
      hCtx.fillStyle = 'rgb(' + hv + ',' + hv + ',' + hv + ')';
      hCtx.fillRect(0, y, size, 1.3);
    }
    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.135, 0.09, 1, 1, 1.3);
  }

  // 14B. Bead-Blasted Anodized Aluminum & Wrought Iron Texture (512x512, physical roughness 0.24..0.34)
  function generateAnodizedMetalTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const rCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });
    const rCtx = rCanvas.getContext('2d', { willReadFrequently: true });

    const cImg = cCtx.createImageData(size, size);
    const hImg = hCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const idx = (y * size + x) * 4;
        const micro = periodicNoise2D(u * 128, v * 128, 128, 128, 71);
        const sheen = Math.sin((u + v) * Math.PI * 2) * 0.04;
        const lum = Math.round(224 + (micro - 0.5) * 16 + sheen * 255);
        cImg.data[idx]     = lum;
        cImg.data[idx + 1] = lum + 1;
        cImg.data[idx + 2] = lum + 3;
        cImg.data[idx + 3] = 255;

        const hv = Math.round(140 + micro * 38);
        hImg.data[idx]     = hv;
        hImg.data[idx + 1] = hv;
        hImg.data[idx + 2] = hv;
        hImg.data[idx + 3] = 255;

        // Satin anodized roughness 0.24 .. 0.34 (RGB 61 .. 87)
        const rv = Math.round(64 + micro * 22);
        rImg.data[idx]     = rv;
        rImg.data[idx + 1] = rv;
        rImg.data[idx + 2] = rv;
        rImg.data[idx + 3] = 255;
      }
    }
    cCtx.putImageData(cImg, 0, 0);
    hCtx.putImageData(hImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.29, 0.08, 1, 1, 1.1, rCanvas);
  }

  // 14C. Obsidian Smooth Optical Bezel Glass (512x512, flat mirror glass without parfait flutes, roughness 0.06..0.09)
  function generateTabletGlassTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const rCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });
    const rCtx = rCanvas.getContext('2d', { willReadFrequently: true });

    const g = cCtx.createLinearGradient(0, 0, size, size);
    g.addColorStop(0.0, 'rgb(232, 236, 244)');
    g.addColorStop(0.45, 'rgb(248, 250, 255)');
    g.addColorStop(1.0, 'rgb(226, 230, 240)');
    cCtx.fillStyle = g;
    cCtx.fillRect(0, 0, size, size);

    hCtx.fillStyle = 'rgb(160, 160, 160)';
    hCtx.fillRect(0, 0, size, size);

    rCtx.fillStyle = 'rgb(19, 19, 19)'; // ~0.075 physical Gorilla glass roughness
    rCtx.fillRect(0, 0, size, size);

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.075, 0.02, 1, 1, 0.6, rCanvas);
  }

  // 14D. Wordless & Numberless Cafe Digital Menu Tablet LCD Screen (512x512):
  // STRICTLY ZERO LETTERS, ZERO CHARACTERS, ZERO DIGITS! Pure Canvas2D geometric & culinary art icons!
  function generateTabletScreenTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const rCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });
    const rCtx = rCanvas.getContext('2d', { willReadFrequently: true });

    const s = size / 512;

    function roundRectPath(ctx, x, y, w, h, rad) {
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.lineTo(x + w - rad, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
      ctx.lineTo(x + w, y + h - rad);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      ctx.lineTo(x + rad, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
      ctx.closePath();
    }

    // 1. Warm Ivory Parchment UI Background
    const bg = cCtx.createLinearGradient(0, 0, 0, size);
    bg.addColorStop(0.0, 'rgb(' + (P.tabletParchment.r + 6) + ',' + (P.tabletParchment.g + 5) + ',' + (P.tabletParchment.b + 4) + ')');
    bg.addColorStop(1.0, 'rgb(' + (P.tabletParchment.r - 8) + ',' + (P.tabletParchment.g - 9) + ',' + (P.tabletParchment.b - 10) + ')');
    cCtx.fillStyle = bg;
    cCtx.fillRect(0, 0, size, size);

    // 2. Top 14% Dark Espresso Patisserie Header Bar + 3 Pill Decorative Dots + Crown Emblem (zero text!)
    const hdrH = 72 * s;
    cCtx.fillStyle = 'rgb(' + P.tabletEspresso.r + ',' + P.tabletEspresso.g + ',' + P.tabletEspresso.b + ')';
    cCtx.fillRect(0, 0, size, hdrH);
    cCtx.fillStyle = 'rgba(218, 178, 98, 0.85)';
    cCtx.fillRect(0, hdrH - 3 * s, size, 3 * s);

    // Three warm decorative pill/dot icons on left of header
    const dotCols = ['#e66858', '#f0be58', '#7cc27e'];
    for (let d = 0; d < 3; d++) {
      cCtx.fillStyle = dotCols[d];
      cCtx.beginPath();
      cCtx.arc((32 + d * 22) * s, hdrH * 0.5, 6.5 * s, 0, Math.PI * 2);
      cCtx.fill();
    }
    // Center decorative patisserie awning emblem in header (pure shapes)
    roundRectPath(cCtx, 196 * s, 21 * s, 120 * s, 28 * s, 14 * s);
    cCtx.fillStyle = 'rgba(255, 244, 224, 0.16)';
    cCtx.fill();
    for (let st = 0; st < 5; st++) {
      cCtx.fillStyle = (st % 2 === 0) ? '#d8564c' : '#f7efe0';
      cCtx.beginPath();
      cCtx.arc((216 + st * 20) * s, 35 * s, 7 * s, 0, Math.PI, false);
      cCtx.fill();
    }
    // Right bell silhouette icon in header
    cCtx.fillStyle = '#ecc062';
    cCtx.beginPath();
    cCtx.arc(466 * s, 42 * s, 11 * s, Math.PI, 0, false);
    cCtx.fill();
    cCtx.fillRect(452 * s, 42 * s, 28 * s, 3 * s);
    cCtx.beginPath();
    cCtx.arc(466 * s, 29 * s, 2.5 * s, 0, Math.PI * 2);
    cCtx.fill();

    // 3. 2x2 Grid of Rounded Visual Menu Cards (4 cards, zero numbers/letters!)
    const cards = [
      { x: 26 * s,  y: 94 * s,  w: 218 * s, h: 186 * s, kind: 'shortcake' },
      { x: 268 * s, y: 94 * s,  w: 218 * s, h: 186 * s, kind: 'pizza' },
      { x: 26 * s,  y: 298 * s, w: 218 * s, h: 186 * s, kind: 'parfait' },
      { x: 268 * s, y: 298 * s, w: 218 * s, h: 186 * s, kind: 'latte' }
    ];

    for (let i = 0; i < cards.length; i++) {
      const cd = cards[i];
      // Card drop shadow
      roundRectPath(cCtx, cd.x + 2 * s, cd.y + 5 * s, cd.w, cd.h, 18 * s);
      cCtx.fillStyle = 'rgba(54, 38, 26, 0.14)';
      cCtx.fill();

      // Cream card surface + champagne border
      roundRectPath(cCtx, cd.x, cd.y, cd.w, cd.h, 18 * s);
      cCtx.fillStyle = '#fcf7ed';
      cCtx.fill();
      cCtx.strokeStyle = 'rgba(198, 164, 108, 0.55)';
      cCtx.lineWidth = 2 * s;
      cCtx.stroke();

      // Soft circular pastel backdrop halo behind food illustration
      const icx = cd.x + cd.w * 0.5;
      const icy = cd.y + cd.h * 0.47;
      cCtx.fillStyle = (i === 0) ? 'rgba(244, 198, 196, 0.32)'
                     : (i === 1) ? 'rgba(245, 214, 168, 0.34)'
                     : (i === 2) ? 'rgba(198, 232, 212, 0.34)'
                     : 'rgba(222, 204, 186, 0.34)';
      cCtx.beginPath();
      cCtx.arc(icx, icy, 60 * s, 0, Math.PI * 2);
      cCtx.fill();

      // Decorative non-verbal rating/category pill bar at bottom of card (pure rounded bars & gold dots!)
      roundRectPath(cCtx, cd.x + 44 * s, cd.y + cd.h - 26 * s, 96 * s, 8 * s, 4 * s);
      cCtx.fillStyle = 'rgba(168, 146, 124, 0.28)';
      cCtx.fill();
      for (let gd = 0; gd < 2; gd++) {
        cCtx.fillStyle = '#e4ad46';
        cCtx.beginPath();
        cCtx.arc(cd.x + (158 + gd * 14) * s, cd.y + cd.h - 22 * s, 4 * s, 0, Math.PI * 2);
        cCtx.fill();
      }

      if (cd.kind === 'shortcake') {
        // Golden corner badge (pure circle + inner ring, no text!)
        cCtx.fillStyle = '#ebb242';
        cCtx.beginPath();
        cCtx.arc(cd.x + cd.w - 24 * s, cd.y + 24 * s, 12 * s, 0, Math.PI * 2);
        cCtx.fill();
        cCtx.fillStyle = '#fff5d8';
        cCtx.beginPath();
        cCtx.arc(cd.x + cd.w - 24 * s, cd.y + 24 * s, 5 * s, 0, Math.PI * 2);
        cCtx.fill();

        // Porcelain plate ellipse
        cCtx.fillStyle = '#e5ded2';
        cCtx.beginPath();
        cCtx.ellipse(icx, icy + 34 * s, 58 * s, 15 * s, 0, 0, Math.PI * 2);
        cCtx.fill();

        // Whipped cream shortcake cylinder + golden sponge stripe
        roundRectPath(cCtx, icx - 42 * s, icy - 10 * s, 84 * s, 42 * s, 10 * s);
        cCtx.fillStyle = '#fffaf0';
        cCtx.fill();
        cCtx.strokeStyle = '#dfd4c3';
        cCtx.lineWidth = 1.8 * s;
        cCtx.stroke();

        cCtx.fillStyle = '#e9bd72';
        cCtx.fillRect(icx - 40 * s, icy + 8 * s, 80 * s, 8 * s);
        cCtx.fillStyle = '#db4842';
        for (let sc = -2; sc <= 2; sc++) {
          cCtx.beginPath();
          cCtx.arc(icx + sc * 14 * s, icy + 12 * s, 3.5 * s, 0, Math.PI * 2);
          cCtx.fill();
        }

        // Cream rosettes & bright red strawberry on top
        for (let rs = -1; rs <= 1; rs++) {
          cCtx.fillStyle = '#fffdf8';
          cCtx.beginPath();
          cCtx.arc(icx + rs * 22 * s, icy - 12 * s, 9 * s, 0, Math.PI * 2);
          cCtx.fill();
        }
        cCtx.fillStyle = '#d93834';
        cCtx.beginPath();
        cCtx.moveTo(icx, icy - 38 * s);
        cCtx.bezierCurveTo(icx + 17 * s, icy - 32 * s, icx + 15 * s, icy - 10 * s, icx, icy - 8 * s);
        cCtx.bezierCurveTo(icx - 15 * s, icy - 10 * s, icx - 17 * s, icy - 32 * s, icx, icy - 38 * s);
        cCtx.fill();
        cCtx.fillStyle = '#4e9c48';
        cCtx.beginPath();
        cCtx.ellipse(icx, icy - 37 * s, 10 * s, 4 * s, 0, 0, Math.PI * 2);
        cCtx.fill();

      } else if (cd.kind === 'pizza') {
        // Wood-fired golden crust + red tomato sauce + melted cheese + salami & basil leaves
        cCtx.fillStyle = '#d89c52';
        cCtx.beginPath();
        cCtx.arc(icx, icy + 2 * s, 48 * s, 0, Math.PI * 2);
        cCtx.fill();

        cCtx.fillStyle = '#c93f2e';
        cCtx.beginPath();
        cCtx.arc(icx, icy + 2 * s, 39 * s, 0, Math.PI * 2);
        cCtx.fill();

        cCtx.fillStyle = '#faecc8';
        cCtx.beginPath();
        cCtx.arc(icx, icy + 2 * s, 33 * s, 0, Math.PI * 2);
        cCtx.fill();

        const pepOffsets = [[-15, -12], [16, -10], [-14, 14], [14, 15], [0, 1]];
        for (let p = 0; p < pepOffsets.length; p++) {
          cCtx.fillStyle = '#bf342b';
          cCtx.beginPath();
          cCtx.arc(icx + pepOffsets[p][0] * s, icy + 2 * s + pepOffsets[p][1] * s, 6.5 * s, 0, Math.PI * 2);
          cCtx.fill();
        }
        const leafAngles = [0.4, 2.5, 4.4];
        for (let lf = 0; lf < leafAngles.length; lf++) {
          const la = leafAngles[lf];
          cCtx.save();
          cCtx.translate(icx + Math.cos(la) * 18 * s, icy + 2 * s + Math.sin(la) * 18 * s);
          cCtx.rotate(la);
          cCtx.fillStyle = '#479848';
          cCtx.beginPath();
          cCtx.ellipse(0, 0, 8 * s, 4.2 * s, 0, 0, Math.PI * 2);
          cCtx.fill();
          cCtx.restore();
        }

      } else if (cd.kind === 'parfait') {
        // Parfait glass base & stem
        cCtx.fillStyle = '#cadbec';
        cCtx.beginPath();
        cCtx.ellipse(icx, icy + 42 * s, 24 * s, 6 * s, 0, 0, Math.PI * 2);
        cCtx.fill();
        cCtx.fillRect(icx - 4 * s, icy + 22 * s, 8 * s, 20 * s);

        // Fluted goblet bowl with pink berry & ivory layers
        cCtx.beginPath();
        cCtx.moveTo(icx - 32 * s, icy - 12 * s);
        cCtx.lineTo(icx + 32 * s, icy - 12 * s);
        cCtx.lineTo(icx + 14 * s, icy + 25 * s);
        cCtx.lineTo(icx - 14 * s, icy + 25 * s);
        cCtx.closePath();
        cCtx.fillStyle = '#e87888';
        cCtx.fill();
        cCtx.strokeStyle = '#c2d6ea';
        cCtx.lineWidth = 3 * s;
        cCtx.stroke();

        // Melon wedge + pink & vanilla scoops + cherry on top
        cCtx.fillStyle = '#7ec85c';
        cCtx.beginPath();
        cCtx.arc(icx - 20 * s, icy - 16 * s, 15 * s, Math.PI * 0.9, Math.PI * 1.9);
        cCtx.fill();

        cCtx.fillStyle = '#f6a4b4';
        cCtx.beginPath();
        cCtx.arc(icx + 10 * s, icy - 17 * s, 14 * s, 0, Math.PI * 2);
        cCtx.fill();

        cCtx.fillStyle = '#fff9ec';
        cCtx.beginPath();
        cCtx.arc(icx - 3 * s, icy - 24 * s, 15 * s, 0, Math.PI * 2);
        cCtx.fill();

        cCtx.fillStyle = '#cc2936';
        cCtx.beginPath();
        cCtx.arc(icx - 2 * s, icy - 40 * s, 7.5 * s, 0, Math.PI * 2);
        cCtx.fill();
        cCtx.strokeStyle = '#4f8e42';
        cCtx.lineWidth = 2 * s;
        cCtx.beginPath();
        cCtx.moveTo(icx - 2 * s, icy - 46 * s);
        cCtx.quadraticCurveTo(icx + 8 * s, icy - 56 * s, icx + 15 * s, icy - 52 * s);
        cCtx.stroke();

      } else {
        // Cafe Latte Cup + Rising Steam Curves + Two Colorful Macarons
        cCtx.fillStyle = '#e5ddd0';
        cCtx.beginPath();
        cCtx.ellipse(icx - 8 * s, icy + 28 * s, 44 * s, 11 * s, 0, 0, Math.PI * 2);
        cCtx.fill();

        // Cup handle
        cCtx.strokeStyle = '#ffffff';
        cCtx.lineWidth = 6 * s;
        cCtx.beginPath();
        cCtx.arc(icx + 22 * s, icy + 8 * s, 11 * s, -Math.PI * 0.5, Math.PI * 0.5);
        cCtx.stroke();

        // Ceramic cup body
        cCtx.fillStyle = '#fffdf8';
        cCtx.beginPath();
        cCtx.arc(icx - 8 * s, icy + 2 * s, 28 * s, 0, Math.PI, false);
        cCtx.fill();
        cCtx.strokeStyle = '#ded4c5';
        cCtx.lineWidth = 2 * s;
        cCtx.stroke();

        // Espresso crema surface + heart latte art
        cCtx.fillStyle = '#9c633b';
        cCtx.beginPath();
        cCtx.ellipse(icx - 8 * s, icy + 2 * s, 26 * s, 9 * s, 0, 0, Math.PI * 2);
        cCtx.fill();
        cCtx.fillStyle = '#faefe0';
        cCtx.beginPath();
        cCtx.arc(icx - 12 * s, icy + 1 * s, 4.5 * s, 0, Math.PI * 2);
        cCtx.arc(icx - 4 * s, icy + 1 * s, 4.5 * s, 0, Math.PI * 2);
        cCtx.fill();

        // Gentle steam waves (pure Bezier curves)
        cCtx.strokeStyle = 'rgba(185, 168, 152, 0.55)';
        cCtx.lineWidth = 2.4 * s;
        cCtx.lineCap = 'round';
        for (let st = -1; st <= 1; st += 2) {
          const sx = icx - 8 * s + st * 9 * s;
          cCtx.beginPath();
          cCtx.moveTo(sx, icy - 14 * s);
          cCtx.bezierCurveTo(sx - 6 * s, icy - 24 * s, sx + 6 * s, icy - 32 * s, sx, icy - 42 * s);
          cCtx.stroke();
        }

        // Rose & pistachio mini macarons resting on right of saucer
        cCtx.fillStyle = '#e7879b';
        cCtx.beginPath();
        cCtx.ellipse(icx + 34 * s, icy + 28 * s, 12 * s, 7 * s, -0.15, 0, Math.PI * 2);
        cCtx.fill();
        cCtx.fillStyle = '#8ec77d';
        cCtx.beginPath();
        cCtx.ellipse(icx + 24 * s, icy + 36 * s, 12 * s, 7 * s, 0.12, 0, Math.PI * 2);
        cCtx.fill();
      }
    }

    // 4. Diagonal Gorilla-Glass specular sheen band + 4px Bezel Inner Shadow
    const glassSheen = cCtx.createLinearGradient(0, 0, size, size * 0.85);
    glassSheen.addColorStop(0.00, 'rgba(255, 255, 255, 0.10)');
    glassSheen.addColorStop(0.36, 'rgba(255, 255, 255, 0.03)');
    glassSheen.addColorStop(0.46, 'rgba(255, 255, 255, 0.11)');
    glassSheen.addColorStop(0.58, 'rgba(255, 255, 255, 0.00)');
    glassSheen.addColorStop(1.00, 'rgba(220, 232, 255, 0.05)');
    cCtx.fillStyle = glassSheen;
    cCtx.fillRect(0, 0, size, size);

    cCtx.strokeStyle = 'rgba(18, 14, 28, 0.38)';
    cCtx.lineWidth = 8 * s;
    cCtx.strokeRect(0, 0, size, size);

    // Heightmap: ultra-smooth optical glass (160) with crisp inner bezel recess at border
    hCtx.fillStyle = 'rgb(160, 160, 160)';
    hCtx.fillRect(0, 0, size, size);
    hCtx.strokeStyle = 'rgb(112, 112, 112)';
    hCtx.lineWidth = 6 * s;
    hCtx.strokeRect(0, 0, size, size);

    // Gorilla-glass mirror smoothness: physical roughness 0.06 .. 0.09 (RGB 16 .. 23)
    rCtx.fillStyle = 'rgb(18, 18, 18)';
    rCtx.fillRect(0, 0, size, size);

    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.07, 0.02, 1, 1, 0.8, rCanvas);
  }

  // 15. Patisserie Warm Plaster & Brick Wall (512x512)
  function generatePlasterBrickTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });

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
    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.84, 0.18, 2, 2, 2.2);
  }

  // 16. Fluted Parfait Glass & Glossy Syrup Ripple (512x512)
  function generateGlassSyrupTexture(size) {
    const cCanvas = makeCanvas(size);
    const hCanvas = makeCanvas(size);
    const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });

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
    return buildMapsFromHeightAndColor(cCanvas, hCanvas, 0.07, 0.05, 1, 1, 1.6);
  }

  // Two-tier tight Contact AO radial shadow texture (256x256)
  function createContactShadowTexture() {
    const size = 256;
    const canvas = makeCanvas(size);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const c = size / 2;
    const sv = global.OKLCH.oklchToRGB(0.15, 0.070, 282);
    const grad = ctx.createRadialGradient(c, c, size * 0.01, c, c, size * 0.495);
    const rgba = function (a) {
      return 'rgba(' + sv.r + ',' + sv.g + ',' + sv.b + ',' + a.toFixed(3) + ')';
    };
    grad.addColorStop(0.00, rgba(0.84));
    grad.addColorStop(0.22, rgba(0.70));
    grad.addColorStop(0.36, rgba(0.54));
    grad.addColorStop(0.60, rgba(0.26));
    grad.addColorStop(0.82, rgba(0.08));
    grad.addColorStop(1.00, rgba(0.00));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // Rounded-Rectangle Contact AO shadow texture (256x256) for rectangular props (Tablet, Folded Napkin, Placemat Runner, Under-Table)
  function createRectContactShadowTexture() {
    const size = 256;
    const canvas = makeCanvas(size);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const img = ctx.createImageData(size, size);
    const sv = global.OKLCH.oklchToRGB(0.14, 0.068, 282);

    // Smooth signed-distance rounded box falloff
    const halfBox = 0.34;
    const cornerR = 0.08;
    const maxFade = 0.15;

    for (let y = 0; y < size; y++) {
      const py = Math.abs(y / size - 0.5);
      for (let x = 0; x < size; x++) {
        const px = Math.abs(x / size - 0.5);
        const qx = Math.max(0.0, px - (halfBox - cornerR));
        const qy = Math.max(0.0, py - (halfBox - cornerR));
        const sdf = Math.hypot(qx, qy) - cornerR; // <= 0 inside core footprint, > 0 outside
        const t = Math.max(0.0, Math.min(1.0, (sdf + 0.03) / maxFade));
        const alpha = Math.pow(1.0 - t, 2.0) * 0.84;

        const idx = (y * size + x) * 4;
        img.data[idx]     = sv.r;
        img.data[idx + 1] = sv.g;
        img.data[idx + 2] = sv.b;
        img.data[idx + 3] = Math.round(alpha * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // Linear Interior Wall-to-Floor / Ceiling Corner Crease AO Gradient Texture (128x128)
  function createCornerAOTexture() {
    const size = 128;
    const canvas = makeCanvas(size);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const sv = global.OKLCH.oklchToRGB(0.14, 0.062, 280);
    // Canvas y = size (v = 0, crease base) -> opaque dark; y = 0 (v = 1, open wall/floor) -> transparent
    const grad = ctx.createLinearGradient(0, size, 0, 0);
    grad.addColorStop(0.00, 'rgba(' + sv.r + ',' + sv.g + ',' + sv.b + ', 0.78)');
    grad.addColorStop(0.35, 'rgba(' + sv.r + ',' + sv.g + ',' + sv.b + ', 0.36)');
    grad.addColorStop(0.72, 'rgba(' + sv.r + ',' + sv.g + ',' + sv.b + ', 0.09)');
    grad.addColorStop(1.00, 'rgba(' + sv.r + ',' + sv.g + ',' + sv.b + ', 0.00)');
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
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0.00, global.OKLCH.oklchCss(0.60, 0.088, 246));
    grad.addColorStop(0.38, global.OKLCH.oklchCss(0.77, 0.056, 232));
    grad.addColorStop(0.56, global.OKLCH.oklchCss(0.84, 0.052, 76));
    grad.addColorStop(1.00, global.OKLCH.oklchCss(0.46, 0.060, 278));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // Central Material Registry assigning map + normalMap + roughnessMap (roughness = 1.0 physical direct drive!)
  const MaterialRegistry = {
    sets: {},
    materials: {},

    initAll: function () {
      this.sets.oakWood = generateOakWoodTexture(1024);
      this.sets.patisserieFloor = generatePatisserieFloorTexture(1024);
      this.sets.linenCloth = generateLinenClothTexture(1024);
      this.sets.napkinWeave = generateNapkinWeaveTexture(512);
      this.sets.porcelain = generatePorcelainTexture(1024);
      this.sets.spongePastry = generateSpongePastryTexture(512);
      this.sets.whippedCream = generateWhippedCreamTexture(1024);
      this.sets.strawberrySkin = generateStrawberrySkinTexture(1024);
      this.sets.leafBotanical = generateLeafBotanicalTexture(512);
      this.sets.treeBark = generateTreeBarkTexture(512);
      this.sets.canopyFoliage = generateCanopyFoliageTexture(512);
      this.sets.savoryFruitSkin = generateSavoryFruitSkinTexture(512);
      this.sets.waferCookie = generateWaferCookieTexture(512);
      this.sets.chocoCookie = generateChocoCookieTexture(512);
      this.sets.characterSkin = generateCharacterSkinTexture(512);
      this.sets.characterHair = generateCharacterHairTexture(512);
      this.sets.brushedMetal = generateBrushedMetalTexture(512);
      this.sets.anodizedMetal = generateAnodizedMetalTexture(512);
      this.sets.tabletGlass = generateTabletGlassTexture(512);
      this.sets.tabletScreen = generateTabletScreenTexture(512);
      this.sets.plasterBrick = generatePlasterBrickTexture(512);
      this.sets.glassSyrup = generateGlassSyrupTexture(512);
      this.sets.fruitBerry = this.sets.savoryFruitSkin;

      this.contactShadowTex = createContactShadowTexture();
      this.rectContactShadowTex = createRectContactShadowTexture();
      this.cornerAOTex = createCornerAOTexture();
      this.skyGradientTex = createSkyGradientTexture();

      this._buildCoreMaterials();
      return this;
    },

    createMappedStandard: function (id, setKey, opts) {
      const set = this.sets[setKey];
      const nScale = (opts && opts.normalScaleScalar !== undefined) ? opts.normalScaleScalar : 0.75;
      const cleanOpts = Object.assign({}, opts || {});
      delete cleanOpts.normalScaleScalar;

      // Default roughness = 1.0 so roughnessMap drives direct physical roughness without double-multiplying!
      const params = Object.assign({
        map: set.map,
        normalMap: set.normalMap,
        normalScale: new THREE.Vector2(nScale, nScale),
        roughnessMap: set.roughnessMap,
        roughness: 1.0,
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
        roughness: 1.0,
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

      // 1. Hero Tabletop Oak (satin finish + world-space macro modulation shader) & Midground Wainscot Wood
      const oakMat = this.createMappedStandard('mat_oak_table', 'oakWood', {
        roughness: 1.0, metalness: 0.02, normalScaleScalar: 0.26, envMapIntensity: 0.62
      });
      applyOakTableMacroShader(oakMat);

      this.createMappedStandard('mat_wainscot_wood', 'oakWood', {
        color: rgbHex(P.wainscotTint), roughness: 1.0, metalness: 0.02, normalScaleScalar: 0.32, envMapIntensity: 0.40
      });

      // 2. Architecture, Textiles, Bark & Botanical Canopy Foliage
      this.createMappedStandard('mat_patisserie_floor', 'patisserieFloor', {
        roughness: 1.0, metalness: 0.02, normalScaleScalar: 1.05, envMapIntensity: 0.45
      });
      this.createMappedStandard('mat_linen_cloth', 'linenCloth', {
        roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.72, envMapIntensity: 0.20
      });
      this.createMappedStandard('mat_napkin_cloth', 'napkinWeave', {
        roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.65, envMapIntensity: 0.18
      });
      this.createMappedStandard('mat_wall_plaster', 'plasterBrick', {
        color: rgbHex(P.wallPlaster), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.60, envMapIntensity: 0.24
      });
      this.createMappedStandard('mat_wall_brick', 'plasterBrick', {
        color: rgbHex(P.wallBrick), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.85, envMapIntensity: 0.22
      });
      this.createMappedStandard('mat_terracotta_pot', 'plasterBrick', {
        color: rgbHex(P.terracottaPot), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.48, envMapIntensity: 0.24
      });
      this.createMappedStandard('mat_pot_soil', 'spongePastry', {
        color: rgbHex(P.potSoil), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.95, envMapIntensity: 0.10
      });
      this.createMappedStandard('mat_canopy_red', 'linenCloth', {
        color: rgbHex(P.canopyRed), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.55, envMapIntensity: 0.22
      });

      this.createMappedStandard('mat_tree_bark', 'treeBark', {
        roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.95, envMapIntensity: 0.18
      });

      const folDeep = this.createMappedStandard('mat_foliage_deep', 'canopyFoliage', {
        color: rgbHex(P.foliageDeep), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.92, envMapIntensity: 0.18, side: THREE.DoubleSide
      });
      const folMid = this.createMappedStandard('mat_foliage_mid', 'canopyFoliage', {
        color: rgbHex(P.foliageMid), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.92, envMapIntensity: 0.22, side: THREE.DoubleSide
      });
      const folSun = this.createMappedStandard('mat_foliage_sun', 'canopyFoliage', {
        color: rgbHex(P.foliageSun), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.92, envMapIntensity: 0.24, side: THREE.DoubleSide
      });
      applyFoliageTranslucencyShader(folDeep);
      applyFoliageTranslucencyShader(folMid);
      applyFoliageTranslucencyShader(folSun);

      this.createMappedStandard('mat_exterior_stone', 'plasterBrick', {
        color: rgbHex(P.buildingStone), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.55, envMapIntensity: 0.24
      });
      this.createMappedStandard('mat_exterior_roof', 'plasterBrick', {
        color: rgbHex(P.buildingRoof), roughness: 1.0, metalness: 0.05, normalScaleScalar: 0.50, envMapIntensity: 0.34
      });
      this.createMappedStandard('mat_pendant_lamp', 'glassSyrup', {
        color: 0xfff5e2,
        emissive: global.OKLCH.oklchHex(0.90, 0.08, 78),
        emissiveIntensity: 0.68,
        roughness: 1.0,
        metalness: 0.0,
        normalScaleScalar: 0.25,
        envMapIntensity: 0.85
      });
      this.createMappedStandard('mat_iron_railing', 'anodizedMetal', {
        color: 0x282c34, roughness: 1.0, metalness: 0.80, normalScaleScalar: 0.42, envMapIntensity: 0.82
      });

      // 3. Dishes, Glassware, Silverware & Cafe Digital Menu Tablet
      this.createMappedPhysical('mat_porcelain_plate', 'porcelain', {
        roughness: 1.0,
        metalness: 0.0,
        clearcoat: 0.92,
        clearcoatRoughness: 0.07,
        reflectivity: 0.92,
        normalScaleScalar: 0.45,
        envMapIntensity: 0.90
      });
      this.createMappedPhysical('mat_parfait_glass', 'glassSyrup', {
        color: 0xeef5fc,
        roughness: 1.0,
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
        roughness: 1.0,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        normalScaleScalar: 0.42,
        transparent: true,
        opacity: 0.36,
        envMapIntensity: 1.55,
        depthWrite: false
      });
      this.createMappedPhysical('mat_silver_metal', 'brushedMetal', {
        color: rgbHex(P.silverMetal),
        roughness: 1.0,
        metalness: 0.95,
        clearcoat: 0.35,
        clearcoatRoughness: 0.10,
        normalScaleScalar: 0.34,
        envMapIntensity: 1.45
      });
      this.createMappedPhysical('mat_gold_bell', 'brushedMetal', {
        color: rgbHex(P.goldBell),
        roughness: 1.0,
        metalness: 0.93,
        clearcoat: 0.30,
        clearcoatRoughness: 0.12,
        normalScaleScalar: 0.38,
        envMapIntensity: 1.40
      });
      this.createMappedStandard('mat_tablet_aluminum', 'anodizedMetal', {
        color: rgbHex(P.tabletAluminum),
        roughness: 1.0,
        metalness: 0.88,
        normalScaleScalar: 0.30,
        envMapIntensity: 1.15
      });
      this.createMappedPhysical('mat_tablet_bezel', 'tabletGlass', {
        color: rgbHex(P.tabletBezel),
        roughness: 1.0,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        reflectivity: 0.95,
        normalScaleScalar: 0.15,
        envMapIntensity: 1.35
      });

      // 4. Culinary Bases & Bridges (Whipped Cream Milk-Fat Subsurface vs Matte Sponge)
      this.createMappedStandard('mat_sponge_cake', 'spongePastry', {
        color: rgbHex(P.spongeGold), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.88, envMapIntensity: 0.22
      });
      this.createMappedStandard('mat_pizza_crust', 'spongePastry', {
        color: rgbHex(P.pizzaDough), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.92, envMapIntensity: 0.22
      });
      this.createMappedStandard('mat_tomato_sauce', 'whippedCream', {
        color: rgbHex(P.tomatoSauce), roughness: 0.72, metalness: 0.0, normalScaleScalar: 0.55, envMapIntensity: 0.58
      });

      const whipMat = this.createMappedPhysical('mat_whipped_cream', 'whippedCream', {
        color: 0xfffcf4, roughness: 1.0, metalness: 0.0, clearcoat: 0.24, clearcoatRoughness: 0.28,
        normalScaleScalar: 0.92, envMapIntensity: 0.56
      });
      applyWhippedCreamSubsurfaceShader(whipMat);

      const bridgeCreamMat = this.createMappedPhysical('mat_bridge_cream', 'whippedCream', {
        color: 0xfffcf4, roughness: 1.0, metalness: 0.0, clearcoat: 0.24, clearcoatRoughness: 0.28,
        normalScaleScalar: 0.88, vertexColors: true, envMapIntensity: 0.56
      });
      applyWhippedCreamSubsurfaceShader(bridgeCreamMat);

      this.createMappedPhysical('mat_bridge_cheese', 'whippedCream', {
        color: rgbHex(P.mozzarella), roughness: 0.72, metalness: 0.0, clearcoat: 0.30, clearcoatRoughness: 0.18,
        normalScaleScalar: 0.58, vertexColors: true, envMapIntensity: 0.58
      });
      this.createMappedPhysical('mat_bridge_custard', 'glassSyrup', {
        color: rgbHex(P.custardBridge), roughness: 1.0, metalness: 0.0, clearcoat: 0.65, clearcoatRoughness: 0.12,
        normalScaleScalar: 0.45, vertexColors: true, envMapIntensity: 0.98
      });
      this.createMappedStandard('mat_bridge_sponge_strip', 'spongePastry', {
        color: rgbHex(P.spongeGold), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.78, envMapIntensity: 0.22
      });

      // 5. Toppings: 6 Distinct Ripeness & Clearcoat Strawberry Grades + Pulp Subsurface Shader!
      const sbGrades = [
        { id: 'mat_strawberry_0', col: P.strawberryDeepWine,  cc: 0.88, ccR: 0.06 },
        { id: 'mat_strawberry_1', col: P.strawberryRuby,      cc: 0.74, ccR: 0.11 },
        { id: 'mat_strawberry_2', col: P.strawberryCrimson,   cc: 0.62, ccR: 0.16 },
        { id: 'mat_strawberry_3', col: P.strawberryScarlet,   cc: 0.82, ccR: 0.09 },
        { id: 'mat_strawberry_4', col: P.strawberryVermilion, cc: 0.46, ccR: 0.24 },
        { id: 'mat_strawberry_5', col: P.strawberryCoral,     cc: 0.54, ccR: 0.19 }
      ];
      for (let g = 0; g < sbGrades.length; g++) {
        const sbMat = this.createMappedPhysical(sbGrades[g].id, 'strawberrySkin', {
          color: rgbHex(sbGrades[g].col),
          roughness: 1.0,
          metalness: 0.0,
          clearcoat: sbGrades[g].cc,
          clearcoatRoughness: sbGrades[g].ccR,
          normalScaleScalar: 1.28,
          envMapIntensity: 0.98
        });
        applyStrawberrySubsurfaceShader(sbMat);
      }
      this.materials['mat_strawberry'] = this.materials['mat_strawberry_3'];

      this.createMappedStandard('mat_berry_calyx', 'leafBotanical', {
        color: rgbHex(P.strawberryLeaf), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.85, envMapIntensity: 0.42
      });
      this.createMappedStandard('mat_seed_pearl', 'chocoCookie', {
        color: 0xe8cf82, roughness: 1.0, metalness: 0.04, normalScaleScalar: 0.35, envMapIntensity: 0.70
      });
      this.createMappedPhysical('mat_chocolate', 'chocoCookie', {
        color: rgbHex(P.chocolateDark), roughness: 1.0, metalness: 0.02, clearcoat: 0.42, clearcoatRoughness: 0.20,
        normalScaleScalar: 0.55, envMapIntensity: 0.78
      });
      this.createMappedStandard('mat_butter_cookie', 'waferCookie', {
        color: 0xffffff, roughness: 1.0, metalness: 0.0, normalScaleScalar: 1.15, envMapIntensity: 0.22
      });
      this.createMappedStandard('mat_salami', 'chocoCookie', {
        color: rgbHex(P.salamiRuby), roughness: 1.0, metalness: 0.02, normalScaleScalar: 0.65, envMapIntensity: 0.55
      });
      this.createMappedPhysical('mat_cherry_tomato', 'savoryFruitSkin', {
        color: rgbHex(P.tomatoCherry), roughness: 1.0, metalness: 0.0, clearcoat: 0.72, clearcoatRoughness: 0.12,
        normalScaleScalar: 0.45, envMapIntensity: 0.98
      });
      this.createMappedStandard('mat_basil_leaf', 'leafBotanical', {
        color: rgbHex(P.basilEmerald), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.85, envMapIntensity: 0.46
      });
      this.createMappedStandard('mat_mushroom', 'spongePastry', {
        color: rgbHex(P.mushroomCap), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.65, envMapIntensity: 0.24
      });
      this.createMappedPhysical('mat_shrimp', 'savoryFruitSkin', {
        color: rgbHex(P.shrimpCoral), roughness: 1.0, metalness: 0.0, clearcoat: 0.48, clearcoatRoughness: 0.16,
        normalScaleScalar: 0.62, envMapIntensity: 0.82
      });
      this.createMappedPhysical('mat_melon', 'savoryFruitSkin', {
        color: rgbHex(P.melonGreen), roughness: 1.0, metalness: 0.0, clearcoat: 0.52, clearcoatRoughness: 0.16,
        normalScaleScalar: 0.58, envMapIntensity: 0.84
      });
      this.createMappedPhysical('mat_cherry_gloss', 'savoryFruitSkin', {
        color: rgbHex(P.cherryCrimson), roughness: 1.0, metalness: 0.0, clearcoat: 0.78, clearcoatRoughness: 0.10,
        normalScaleScalar: 0.35, envMapIntensity: 1.00
      });
      this.createMappedStandard('mat_banana', 'whippedCream', {
        color: rgbHex(P.bananaCream), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.48, envMapIntensity: 0.38
      });
      this.createMappedStandard('mat_macaron_rose', 'chocoCookie', {
        color: rgbHex(P.macaronRose), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.50, envMapIntensity: 0.48
      });
      this.createMappedStandard('mat_macaron_pistachio', 'chocoCookie', {
        color: rgbHex(P.macaronPistachio), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.50, envMapIntensity: 0.48
      });
      this.createMappedStandard('mat_icecream_berry', 'whippedCream', {
        color: rgbHex(P.iceCreamBerry), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.68, envMapIntensity: 0.36
      });
      this.createMappedStandard('mat_icecream_vanilla', 'whippedCream', {
        color: rgbHex(P.iceCreamVanilla), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.68, envMapIntensity: 0.36
      });

      // 6. Friend Character Materials
      this.createMappedStandard('mat_friend_skin', 'characterSkin', {
        color: rgbHex(P.friendSkin), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.30, envMapIntensity: 0.35
      });
      this.createMappedStandard('mat_friend_cheek', 'characterSkin', {
        color: rgbHex(P.friendCheek), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.25, envMapIntensity: 0.35
      });
      this.createMappedStandard('mat_friend_collar', 'linenCloth', {
        color: rgbHex(P.friendCollar), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.55, envMapIntensity: 0.24
      });
      this.createMappedStandard('mat_friend_apron', 'linenCloth', {
        color: rgbHex(P.friendApron), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.62, envMapIntensity: 0.24
      });
      this.createMappedStandard('mat_friend_beret', 'linenCloth', {
        color: rgbHex(P.friendBeret), roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.68, envMapIntensity: 0.22
      });
      this.createMappedStandard('mat_friend_hair', 'characterHair', {
        color: rgbHex(P.friendHair), roughness: 1.0, metalness: 0.02, normalScaleScalar: 0.75, envMapIntensity: 0.48
      });
      this.createMappedPhysical('mat_friend_eye', 'characterSkin', {
        color: 0x20162e, roughness: 0.20, metalness: 0.04, clearcoat: 0.92, clearcoatRoughness: 0.05,
        normalScaleScalar: 0.15, envMapIntensity: 1.05
      });

      // 7. Interactive Ring Indicator, Sky Dome & Contact/Corner AO Decals
      this.createMappedStandard('mat_hint_ring', 'glassSyrup', {
        color: 0xffe28a, emissive: 0xd99b26, emissiveIntensity: 0.48,
        roughness: 1.0, metalness: 0.25, normalScaleScalar: 0.25, transparent: true, opacity: 0.55, depthWrite: false
      });

      this.materials['mat_sky_dome'] = {
        material: new THREE.MeshBasicMaterial({ map: this.skyGradientTex, side: THREE.BackSide, fog: false }),
        setKey: 'skyGradient'
      };
      this.materials['mat_sky_dome'].material.name = 'mat_sky_dome';

      this.materials['mat_contact_ao'] = {
        material: new THREE.MeshBasicMaterial({
          map: this.contactShadowTex,
          transparent: true,
          opacity: 0.90,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2
        }),
        setKey: 'contactShadowAO'
      };
      this.materials['mat_contact_ao'].material.name = 'mat_contact_ao';

      this.materials['mat_rect_contact_ao'] = {
        material: new THREE.MeshBasicMaterial({
          map: this.rectContactShadowTex,
          transparent: true,
          opacity: 0.90,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2
        }),
        setKey: 'rectContactShadowAO'
      };
      this.materials['mat_rect_contact_ao'].material.name = 'mat_rect_contact_ao';

      this.materials['mat_corner_ao'] = {
        material: new THREE.MeshBasicMaterial({
          map: this.cornerAOTex,
          transparent: true,
          opacity: 0.44,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2
        }),
        setKey: 'cornerShadowAO'
      };
      this.materials['mat_corner_ao'].material.name = 'mat_corner_ao';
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
    },

    createRectContactPlane: function (width, depth, customOpacity) {
      const geo = new THREE.PlaneGeometry(width, depth);
      geo.rotateX(-Math.PI / 2);
      let mat = this.get('mat_rect_contact_ao');
      if (customOpacity !== undefined) {
        mat = mat.clone();
        mat.opacity = customOpacity;
      }
      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = 1;
      return mesh;
    }
  };

  global.Textures = {
    MaterialRegistry: MaterialRegistry,
    makeCanvas: makeCanvas,
    generateNormalCanvasFromHeight: generateNormalCanvasFromHeight,
    applyWhippedCreamSubsurfaceShader: applyWhippedCreamSubsurfaceShader,
    STRAWBERRY_SEED_COUNT: STRAWBERRY_SEED_COUNT,
    STRAWBERRY_SEEDS_UV: STRAWBERRY_SEEDS_UV
  };
})(window);
