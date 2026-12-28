// src/geometries.js
// High-subdivision stylized PBR geometry builders:
// - Fixed CCW bottom-to-top LatheGeometry winding on createPorcelainPlateGeometry (64 segs, foot-ring, top normal.y > +0.95)
// - 44x28 Strawberry mesh with 3 organic shape variants, 42 real 3D vertex dimple depressions + 42 3D teardrop seeds,
//   and 2-tier cupped curling botanical calyx (6 outer + 5 inner sepals + central stem)
// - 64-segment nappe-rippled RoundCakeGeometry + star-nozzle piped whipped rosette & bottom shell border builders
// - Grounded 3-layer wafer cookie & chocolate plaque resting in piped cream rosette pillows (zero floating!)
// - Classic curved 4-tine silver pastry fork.
(function (global) {
  'use strict';

  function detRand(seed) {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  // Beveled rounded block via ExtrudeGeometry (replaces raw BoxGeometry everywhere)
  function createBeveledBlock(width, height, depth, radius, curveSegs) {
    const r = Math.min(radius || 0.06, width * 0.35, depth * 0.35, height * 0.35);
    const segs = Math.max(6, curveSegs || 8);
    const w = Math.max(0.004, width - r * 2);
    const d = Math.max(0.004, depth - r * 2);
    const hw = w / 2;
    const hd = d / 2;

    const shape = new THREE.Shape();
    shape.moveTo(-hw, -hd - r);
    shape.lineTo(hw, -hd - r);
    shape.absarc(hw, -hd, r, -Math.PI / 2, 0, false);
    shape.lineTo(hw + r, hd);
    shape.absarc(hw, hd, r, 0, Math.PI / 2, false);
    shape.lineTo(-hw, hd + r);
    shape.absarc(-hw, hd, r, Math.PI / 2, Math.PI, false);
    shape.lineTo(-hw - r, -hd);
    shape.absarc(-hw, -hd, r, Math.PI, Math.PI * 1.5, false);

    const extrudeDepth = Math.max(0.006, height - r * 1.4);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: extrudeDepth,
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: r * 0.7,
      bevelThickness: r * 0.7,
      curveSegments: segs
    });
    geo.rotateX(-Math.PI / 2);
    geo.center();
    geo.computeVertexNormals();
    return geo;
  }

  // Rimmed Bone-China Porcelain Plate via LatheGeometry (64 radial segments):
  // CRITICAL WINDING ORDER: Bottom center -> Foot-ring -> Outer wall -> Rim crest -> Inner well -> Top center!
  // Guarantees outward/upward (+Y, normal.y > +0.95) normals across the entire top well & rim so FrontSide never culls!
  function createPorcelainPlateGeometry(outerRadius, height) {
    const r = outerRadius || 1.85;
    const h = height || 0.18;
    const pts = [
      new THREE.Vector2(0.0,      0.0),         // 1. Bottom center
      new THREE.Vector2(r * 0.56, 0.0),         // 2. Bottom base -> foot-ring inner
      new THREE.Vector2(r * 0.60, 0.0),         //    Foot-ring contact pad
      new THREE.Vector2(r * 0.62, h * 0.16),    //    Foot-ring outer step
      new THREE.Vector2(r * 0.78, h * 0.34),    // 3. Outer underside curve
      new THREE.Vector2(r * 0.95, h * 0.76),
      new THREE.Vector2(r * 1.00, h * 0.96),    //    Outer edge
      new THREE.Vector2(r * 0.99, h * 1.00),    // 4. Rounded rim crest
      new THREE.Vector2(r * 0.93, h * 0.95),
      new THREE.Vector2(r * 0.75, h * 0.38),    // 5. Inner well slope
      new THREE.Vector2(r * 0.64, h * 0.19),
      new THREE.Vector2(r * 0.54, h * 0.16),
      new THREE.Vector2(0.0,      h * 0.155)    // 6. Top well center (y ~= 0.0279m when h=0.18)
    ];

    const geo = new THREE.LatheGeometry(pts, 64);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      uv.setXY(i, 0.5 + px / (r * 2.0), 0.5 + pz / (r * 2.0));
    }
    uv.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  // Round Shortcake Base (64 radial segments) with gentle 3-band palette-knife nappe undulation (+/-0.008m) & planar top UVs
  function createRoundCakeGeometry(radius, height) {
    const r = radius || 1.35;
    const h = height || 0.58;
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(r * 0.985, 0.0)
    ];

    // Subdivided side wall with 3 subtle spatulated nappe waves (+/-0.008m scaled proportionally)
    const sideSteps = 14;
    const waveAmp = Math.min(0.008, r * 0.006);
    for (let s = 1; s <= sideSteps; s++) {
      const t = s / sideSteps;
      const y = h * (0.06 + t * 0.86);
      const nappeWave = Math.sin(t * Math.PI * 6.0) * waveAmp;
      // Slight creamy swell above & below the mid-height sponge peek band
      const creamLip = Math.exp(-Math.pow((t - 0.36) / 0.10, 2)) * (waveAmp * 0.9) +
                       Math.exp(-Math.pow((t - 0.64) / 0.10, 2)) * (waveAmp * 0.9);
      pts.push(new THREE.Vector2(r + nappeWave + creamLip, y));
    }

    // Softly rounded whipped cream top shoulder -> flat top center
    pts.push(new THREE.Vector2(r * 0.985, h * 0.965));
    pts.push(new THREE.Vector2(r * 0.945, h * 0.992));
    pts.push(new THREE.Vector2(r * 0.880, h * 1.000));
    pts.push(new THREE.Vector2(r * 0.450, h * 1.000));
    pts.push(new THREE.Vector2(0.0,       h * 1.000));

    const geo = new THREE.LatheGeometry(pts, 64);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      uv.setXY(i, 0.5 + px / (r * 2.05), 0.5 + pz / (r * 2.05));
    }
    uv.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  // Star-nozzle piped whipped cream rosette geometry (24x18 segments with 8 twisted star-tip flutes)
  function createCreamRosetteGeometry(radius, height) {
    const r = radius || 0.115;
    const h = height || 0.088;
    const radSegs = 24;
    const heightSegs = 18;
    const geo = new THREE.SphereGeometry(1.0, radSegs, heightSegs);
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);

      // Map sphere [-1..+1] to piped rosette [0..h]
      const t = Math.max(0, Math.min(1, (vy + 1.0) * 0.5));
      const ang = Math.atan2(vz, vx);
      const twist = t * 1.85; // Spiral star-nozzle twist toward peak
      const starRib = Math.cos((ang + twist) * 8.0);

      // Plump base tapering to a delicate piped peak swirl
      const profileR = Math.pow(Math.sin(Math.min(0.98, t * 0.88 + 0.12) * Math.PI), 0.68) * (1.0 - t * 0.35);
      const ribAmp = 0.15 * (1.0 - t * 0.25) * Math.sin(t * Math.PI);
      const finalR = r * Math.max(0.02, profileR * (1.0 + starRib * ribAmp));
      const finalY = h * Math.pow(t, 0.86);

      pos.setXYZ(i, Math.cos(ang) * finalR, finalY, Math.sin(ang) * finalR);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  // Piped shell border puff for bottom cake-to-plate seam (20x14 segments)
  function createCreamShellPuffGeometry(radius) {
    const r = radius || 0.075;
    const geo = createCreamRosetteGeometry(r, r * 0.78);
    geo.scale(1.18, 0.82, 0.92);
    geo.computeVertexNormals();
    return geo;
  }

  // Fluted Tall Parfait Glass via LatheGeometry (48 segments, CCW outer->rim->inner well)
  function createParfaitGlassGeometry() {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.66, 0.0),
      new THREE.Vector2(0.62, 0.08),
      new THREE.Vector2(0.20, 0.18),
      new THREE.Vector2(0.16, 0.52),
      new THREE.Vector2(0.38, 0.78),
      new THREE.Vector2(0.68, 1.38),
      new THREE.Vector2(0.95, 2.05),
      new THREE.Vector2(1.02, 2.16),
      new THREE.Vector2(0.96, 2.16),
      new THREE.Vector2(0.88, 1.98),
      new THREE.Vector2(0.60, 1.34),
      new THREE.Vector2(0.30, 0.78),
      new THREE.Vector2(0.0, 0.65)
    ];
    const geo = new THREE.LatheGeometry(pts, 48);
    geo.computeVertexNormals();
    return geo;
  }

  // Patisserie Glass Cloche Dome (seals remaining toppings on incomplete 1-bite!)
  function createGlassClocheMesh(registry, radius) {
    const r = radius || 1.72;
    const group = new THREE.Group();
    const pts = [];
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const ang = t * (Math.PI * 0.5);
      const rx = Math.cos(ang) * r;
      const ry = Math.sin(ang) * (r * 0.92) + (1 - t) * 0.18;
      pts.push(new THREE.Vector2(Math.max(0.001, rx), ry));
    }
    const domeGeo = new THREE.LatheGeometry(pts, 44);
    domeGeo.computeVertexNormals();
    const dome = new THREE.Mesh(domeGeo, registry.get('mat_cloche_glass'));
    dome.renderOrder = 4;
    group.add(dome);

    const rimGeo = new THREE.TorusGeometry(r, 0.045, 24, 48);
    rimGeo.rotateX(Math.PI / 2);
    const rim = new THREE.Mesh(rimGeo, registry.get('mat_gold_bell'));
    rim.position.y = 0.045;
    group.add(rim);

    const knobGeo = new THREE.SphereGeometry(0.16, 28, 24);
    const knob = new THREE.Mesh(knobGeo, registry.get('mat_gold_bell'));
    knob.position.y = r * 0.92 + 0.14;
    knob.castShadow = true;
    group.add(knob);

    return group;
  }

  // Wooden Pizza Peel Paddle (Beveled ExtrudeGeometry)
  function createPizzaPaddleMesh(registry, radius) {
    const r = radius || 1.95;
    const shape = new THREE.Shape();
    shape.absarc(0, 0, r, 0.16, Math.PI * 2 - 0.16, false);
    shape.lineTo(r + 0.95, 0.24);
    shape.absarc(r + 0.95, 0, 0.24, Math.PI / 2, -Math.PI / 2, true);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.10,
      bevelEnabled: true,
      bevelSegments: 4,
      bevelSize: 0.04,
      bevelThickness: 0.04,
      curveSegments: 44
    });
    geo.rotateX(-Math.PI / 2);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, registry.get('mat_oak_table'));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // Evaluates smooth organic strawberry silhouette radius at height y in [0..0.48m] for variant 0, 1, 2
  function evalStrawberryProfile(y, variantIdx) {
    const t = Math.max(0, Math.min(1, y / 0.48));
    // Base strawberry curve: rounded base -> plump wide shoulder around t=0.28..0.34 -> conical taper -> rounded crown
    let r;
    if (variantIdx === 0) {
      // Variant 0: Plump wide-shoulder berry
      r = 0.258 * Math.pow(Math.sin(Math.pow(t, 0.62) * Math.PI), 0.72) * (1.0 + 0.12 * Math.sin(t * Math.PI));
    } else if (variantIdx === 1) {
      // Variant 1: Classic patisserie conical berry
      r = 0.242 * Math.pow(Math.sin(Math.pow(t, 0.58) * Math.PI), 0.78) * (1.04 - 0.10 * t);
    } else {
      // Variant 2: Slightly elongated organic sweet berry
      r = 0.236 * Math.pow(Math.sin(Math.pow(t, 0.60) * Math.PI), 0.74) * (1.02 - 0.06 * t);
    }
    return Math.max(0.0015, r);
  }

  // Builds one of 3 organic 44x28 Strawberry geometries with 42 real 3D Fibonacci dimple depressions & matched 3D seed transforms!
  function buildStrawberryVariantData(variantIdx) {
    const radialSegs = 44;
    const heightSegs = 28;
    const totalH = 0.48;
    const seedsUV = global.Textures.STRAWBERRY_SEEDS_UV;

    const pts = [];
    for (let j = 0; j <= heightSegs; j++) {
      const y = (j / heightSegs) * totalH;
      pts.push(new THREE.Vector2(evalStrawberryProfile(y, variantIdx), y));
    }

    const geo = new THREE.LatheGeometry(pts, radialSegs);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;

    // Organic asymmetry function shared between vertex surface & 42 seed sockets
    function applyOrganicWarp(x, y, z, phi) {
      const t = y / totalH;
      let wx = x;
      let wz = z;
      // Subtle organic 3-lobe / 2-lobe cross-section undulation (+/-0.006m..0.012m)
      const lobe = Math.sin(phi * 3.0 + variantIdx * 1.7) * 0.0055 * Math.sin(t * Math.PI);
      const rad = Math.hypot(wx, wz);
      if (rad > 0.002) {
        const scale = (rad + lobe) / rad;
        wx *= scale;
        wz *= scale;
      }
      // Variant 2 has a gentle natural tip bend (+/-0.012m)
      if (variantIdx === 2) {
        wx += Math.pow(t, 2.1) * 0.014;
        wz -= Math.pow(t, 1.9) * 0.008;
      } else if (variantIdx === 0) {
        wx -= Math.pow(t, 2.2) * 0.006;
      }
      return { x: wx, y: y, z: wz };
    }

    // 1. Precompute 3D seed socket centers & outward surface normals for all 42 Fibonacci seeds
    const seedSockets = [];
    for (let s = 0; s < seedsUV.length; s++) {
      const sd = seedsUV[s];
      const rSurf = evalStrawberryProfile(sd.y, variantIdx);
      // Match Three.js LatheGeometry convention: x = r * sin(phi), z = r * cos(phi)
      const rawX = rSurf * Math.sin(sd.phi);
      const rawZ = rSurf * Math.cos(sd.phi);
      const warped = applyOrganicWarp(rawX, sd.y, rawZ, sd.phi);

      // Finite-difference profile slope dr/dy for accurate surface normal
      const dy = 0.005;
      const rUp = evalStrawberryProfile(Math.min(totalH, sd.y + dy), variantIdx);
      const rDn = evalStrawberryProfile(Math.max(0, sd.y - dy), variantIdx);
      const drdy = (rUp - rDn) / (2 * dy);
      const nVec = new THREE.Vector3(Math.sin(sd.phi), -drdy, Math.cos(sd.phi)).normalize();

      seedSockets.push({
        surfacePos: new THREE.Vector3(warped.x, warped.y, warped.z),
        normal: nVec,
        u: sd.u,
        v: sd.v
      });
    }

    // 2. Apply organic warp + real 3D Gaussian seed-pit vertex displacement:
    //    depth = 0.015 * exp(-(d * d) / (2 * 0.024 * 0.024)) meters inward along surface normal!
    geo.computeVertexNormals();
    const normAttr = geo.attributes.normal;
    const twoSigmaSq = 2.0 * 0.024 * 0.024;
    const vTmp = new THREE.Vector3();
    const nTmp = new THREE.Vector3();

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const uCoord = uv.getX(i);
      const phi = uCoord * Math.PI * 2.0;

      // Normalize V explicitly to y / totalH so 3D vertex pits and 1024x1024 normalMap pits align 1:1!
      uv.setXY(i, uCoord, Math.max(0, Math.min(1, vy / totalH)));

      const warped = applyOrganicWarp(vx, vy, vz, phi);
      vTmp.set(warped.x, warped.y, warped.z);
      nTmp.fromBufferAttribute(normAttr, i).normalize();

      // Find nearest seed distance d
      let minDistSq = 999.0;
      for (let s = 0; s < seedSockets.length; s++) {
        const dSq = vTmp.distanceToSquared(seedSockets[s].surfacePos);
        if (dSq < minDistSq) minDistSq = dSq;
      }

      if (minDistSq < 0.0065) {
        const depth = 0.015 * Math.exp(-minDistSq / twoSigmaSq);
        vTmp.addScaledVector(nTmp, -depth);
      }

      pos.setXYZ(i, vTmp.x, vTmp.y, vTmp.z);
    }

    pos.needsUpdate = true;
    uv.needsUpdate = true;
    geo.computeVertexNormals();

    return {
      geometry: geo,
      seedSockets: seedSockets
    };
  }

  // Builds a single curved botanical sepal leaf mesh geometry that hugs the berry shoulder and curls upward at its tip
  function createCurledSepalGeometry(length, width, curlUp) {
    const segU = 8;
    const segV = 10;
    const geo = new THREE.PlaneGeometry(width, length, segU, segV);
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      // Plane Y is [-length/2 .. +length/2] -> remap t in [0..1] from stem base to leaf tip
      const t = (pos.getY(i) + length * 0.5) / length;
      // Taper leaf blade silhouette: narrow base -> broad mid-blade -> pointed tip
      const bladeWidthFactor = Math.sin(Math.pow(t, 0.72) * Math.PI) * (1.12 - 0.25 * t) + 0.14 * (1.0 - t);
      const x = px * bladeWidthFactor;

      // Arch downward over berry shoulder first, then curl gracefully outward & upward at tip!
      const shoulderHug = -Math.sin(t * Math.PI * 0.82) * 0.042;
      const tipFlip = Math.pow(Math.max(0, t - 0.52) / 0.48, 2.1) * (curlUp || 0.055);
      // Subtle V-fold gutter along leaf midrib
      const midribFold = Math.abs(px / (width * 0.5)) * 0.008 * (1.0 - t * 0.4);
      const y = shoulderHug + tipFlip + midribFold;
      const z = t * length;

      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  // Shared cached topping & pastry decoration geometries
  const GeoCache = {};
  function ensureGeoCache() {
    if (GeoCache.ready) return;

    // 3 organic 44x28 dimpled Strawberry variants
    GeoCache.strawberryVariants = [
      buildStrawberryVariantData(0),
      buildStrawberryVariantData(1),
      buildStrawberryVariantData(2)
    ];

    // 2-tier curled sepal geometries + central stem for realistic 3D strawberry calyx
    GeoCache.sepalOuter = createCurledSepalGeometry(0.195, 0.095, 0.058);
    GeoCache.sepalInner = createCurledSepalGeometry(0.145, 0.072, 0.068);
    GeoCache.berryStem = new THREE.CylinderGeometry(0.014, 0.022, 0.062, 16);

    // Teardrop Achene Seed (12x10 sphere, oriented & scaled into 42 dimple bottoms)
    GeoCache.seed = new THREE.SphereGeometry(0.015, 12, 10);

    // Piped Whipped Cream Rosette & Shell Puff (for cake crown, bottom border, and wafer/chocolate pillows!)
    GeoCache.creamRosette = createCreamRosetteGeometry(0.125, 0.092);
    GeoCache.creamPillow = createCreamRosetteGeometry(0.145, 0.088);
    GeoCache.creamShell = createCreamShellPuffGeometry(0.076);
    GeoCache.strawberrySliceChip = createBeveledBlock(0.16, 0.075, 0.036, 0.012, 6);

    // Tempered Chocolate Plaque (beveled block with delicate recessed border feel)
    GeoCache.chocolate = createBeveledBlock(0.42, 0.062, 0.30, 0.022, 8);

    // 3-Layer Crispy Wafer Cookie parts (top & bottom waffle wafer sheets + vanilla cream filling core)
    GeoCache.waferSheet = createBeveledBlock(0.40, 0.026, 0.28, 0.012, 8);
    GeoCache.waferCreamCore = createBeveledBlock(0.385, 0.024, 0.265, 0.010, 6);

    // Salami disc (cupped LatheGeometry, 36 segments, CCW bottom-to-top)
    const salPts = [
      new THREE.Vector2(0.0,  0.005),
      new THREE.Vector2(0.22, 0.008),
      new THREE.Vector2(0.28, 0.052),
      new THREE.Vector2(0.27, 0.078),
      new THREE.Vector2(0.20, 0.044),
      new THREE.Vector2(0.0,  0.038)
    ];
    GeoCache.salami = new THREE.LatheGeometry(salPts, 36);
    GeoCache.salami.computeVertexNormals();

    // Cherry Tomato / Glossy Cherry (36x28 sphere)
    GeoCache.roundFruit = new THREE.SphereGeometry(0.185, 36, 28);

    // Plump arched Basil Leaf (3D curved blade instead of flat plank)
    GeoCache.basil = createCurledSepalGeometry(0.38, 0.24, 0.035);
    GeoCache.basil.center();

    // Sliced Mushroom (ExtrudeGeometry silhouette)
    const msShape = new THREE.Shape();
    msShape.moveTo(-0.07, -0.18);
    msShape.lineTo(0.07, -0.18);
    msShape.lineTo(0.08, -0.02);
    msShape.lineTo(0.22, -0.02);
    msShape.absarc(0, -0.02, 0.22, 0, Math.PI, false);
    msShape.lineTo(-0.08, -0.02);
    msShape.closePath();
    GeoCache.mushroom = new THREE.ExtrudeGeometry(msShape, {
      depth: 0.065, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.018, bevelThickness: 0.018, curveSegments: 28
    });
    GeoCache.mushroom.rotateX(-Math.PI / 2);
    GeoCache.mushroom.center();
    GeoCache.mushroom.computeVertexNormals();

    // Curled Plump Shrimp (TubeGeometry along C-curve, 32 tubular x 24 radial)
    const shPts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const a = t * Math.PI * 1.35;
      const rad = 0.17 - t * 0.05;
      shPts.push(new THREE.Vector3(Math.cos(a) * rad, Math.sin(t * Math.PI) * 0.032, Math.sin(a) * rad));
    }
    GeoCache.shrimp = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(shPts), 32, 0.068, 24, false);

    // Melon Wedge (crescent arc ExtrudeGeometry)
    const mlShape = new THREE.Shape();
    mlShape.absarc(0, 0, 0.28, 0.15, Math.PI - 0.15, false);
    mlShape.quadraticCurveTo(0, 0.12, 0.27, 0.04);
    GeoCache.melon = new THREE.ExtrudeGeometry(mlShape, {
      depth: 0.09, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.022, bevelThickness: 0.022, curveSegments: 32
    });
    GeoCache.melon.center();
    GeoCache.melon.computeVertexNormals();

    // Banana Coin Slice (32-segment Lathe, CCW bottom->outer->top)
    const bnPts = [
      new THREE.Vector2(0.0,  0.0),
      new THREE.Vector2(0.16, 0.0),
      new THREE.Vector2(0.18, 0.03),
      new THREE.Vector2(0.18, 0.08),
      new THREE.Vector2(0.15, 0.11),
      new THREE.Vector2(0.0,  0.11)
    ];
    GeoCache.banana = new THREE.LatheGeometry(bnPts, 32);
    GeoCache.banana.computeVertexNormals();

    // French Macaron Shell (36-segment Lathe, CCW bottom->pied->dome->top)
    const mcPts = [
      new THREE.Vector2(0.0,  0.0),
      new THREE.Vector2(0.20, 0.0),
      new THREE.Vector2(0.225, 0.04),
      new THREE.Vector2(0.20, 0.11),
      new THREE.Vector2(0.20, 0.14),
      new THREE.Vector2(0.225, 0.18),
      new THREE.Vector2(0.19, 0.24),
      new THREE.Vector2(0.0,  0.26)
    ];
    GeoCache.macaron = new THREE.LatheGeometry(mcPts, 36);
    GeoCache.macaron.computeVertexNormals();

    // Ice Cream Scoop with ruffled skirt (36-segment Lathe, CCW)
    const icPts = [
      new THREE.Vector2(0.0,  0.0),
      new THREE.Vector2(0.27, 0.0),
      new THREE.Vector2(0.295, 0.06),
      new THREE.Vector2(0.25, 0.14),
      new THREE.Vector2(0.24, 0.24),
      new THREE.Vector2(0.16, 0.34),
      new THREE.Vector2(0.0,  0.38)
    ];
    GeoCache.iceScoop = new THREE.LatheGeometry(icPts, 36);
    GeoCache.iceScoop.computeVertexNormals();

    GeoCache.ready = true;
  }

  // Helper building a 2-tier 3D botanical calyx (6 outer curled sepals + 5 inner sepals + central stem)
  function createStrawberryCalyxGroup(registry, indexSeed) {
    const calyxGrp = new THREE.Group();
    const leafMat = registry.get('mat_berry_calyx');
    leafMat.side = THREE.DoubleSide;

    // 6 outer sepals hugging shoulder and curling up at tips
    for (let i = 0; i < 6; i++) {
      const sep = new THREE.Mesh(GeoCache.sepalOuter, leafMat);
      const ang = (i / 6) * Math.PI * 2 + detRand(indexSeed * 13 + i) * 0.18;
      sep.rotation.y = ang;
      sep.rotation.x = 0.06 + (detRand(indexSeed * 7 + i) - 0.5) * 0.08;
      sep.castShadow = true;
      calyxGrp.add(sep);
    }

    // 5 smaller inner sepals offset by 30 deg and lifted slightly
    for (let j = 0; j < 5; j++) {
      const sepIn = new THREE.Mesh(GeoCache.sepalInner, leafMat);
      const ang = (j / 5) * Math.PI * 2 + 0.32;
      sepIn.position.y = 0.012;
      sepIn.rotation.y = ang;
      sepIn.rotation.x = -0.14;
      sepIn.castShadow = true;
      calyxGrp.add(sepIn);
    }

    // Short central stem (height ~0.06m) tilted naturally
    const stem = new THREE.Mesh(GeoCache.berryStem, leafMat);
    stem.position.set(0.005, 0.032, 0.0);
    stem.rotation.z = -0.14 + (detRand(indexSeed * 19) - 0.5) * 0.16;
    stem.castShadow = true;
    calyxGrp.add(stem);

    return calyxGrp;
  }

  // Builds a rich 3D topping mesh + tight contact AO shadow + metadata
  function createToppingMesh(registry, kind, indexSeed) {
    ensureGeoCache();
    const root = new THREE.Group();
    let mainMesh = null;
    let pigmentKey = 'strawberry';
    let aoRadius = 0.28;
    let aoOffsetX = 0;
    let aoOffsetZ = 0;
    let mass = 1.0;

    if (kind === 'strawberry') {
      pigmentKey = 'strawberry';
      aoRadius = 0.31;
      mass = 1.15;

      // Per-berry deterministic shape variant (0..2), ripeness material (0..3), anisotropic scale & natural tilt!
      const variantIdx = indexSeed % 3;
      const matIdx = (indexSeed * 3 + 1) % 4;
      const vData = GeoCache.strawberryVariants[variantIdx];

      const berryWrap = new THREE.Group();
      // Slightly sink base (-0.014m) into whipped cream so tilted berries never expose a bottom gap
      berryWrap.position.y = -0.014;

      const sx = 0.90 + detRand(indexSeed * 11 + 1) * 0.23; // 0.90 .. 1.13
      const sy = 0.92 + detRand(indexSeed * 17 + 2) * 0.23; // 0.92 .. 1.15
      const sz = 0.90 + detRand(indexSeed * 23 + 3) * 0.23; // 0.90 .. 1.13
      berryWrap.scale.set(sx, sy, sz);

      // Gentle outward lean & natural head tilt (-0.16..+0.20 rad X, -0.15..+0.15 rad Z)
      const tiltX = -0.16 + detRand(indexSeed * 29 + 4) * 0.36;
      const tiltZ = -0.15 + detRand(indexSeed * 37 + 5) * 0.30;
      berryWrap.rotation.set(tiltX, detRand(indexSeed * 41) * 0.5, tiltZ);

      mainMesh = new THREE.Mesh(vData.geometry, registry.get('mat_strawberry_' + matIdx));
      mainMesh.castShadow = true;
      mainMesh.receiveShadow = true;
      berryWrap.add(mainMesh);

      // 2-tier 3D curled calyx + stem
      const calyxGrp = createStrawberryCalyxGroup(registry, indexSeed);
      calyxGrp.position.y = 0.458;
      if (variantIdx === 2) {
        calyxGrp.position.x = 0.013;
        calyxGrp.position.z = -0.007;
      }
      berryWrap.add(calyxGrp);

      // 42 3D teardrop seeds seated snugly at the bottom of the 42 real 3D vertex dimples!
      const seeds = new THREE.InstancedMesh(GeoCache.seed, registry.get('mat_seed_pearl'), vData.seedSockets.length);
      const dummy = new THREE.Object3D();
      const upVec = new THREE.Vector3(0, 1, 0);
      const quat = new THREE.Quaternion();
      const tangQuat = new THREE.Quaternion();

      for (let s = 0; s < vData.seedSockets.length; s++) {
        const sock = vData.seedSockets[s];
        // Seat seed center 0.0115m inward inside the 0.015m deep vertex pit so its upper half gleams inside the cavity
        dummy.position.copy(sock.surfacePos).addScaledVector(sock.normal, -0.0115);

        // Align seed long axis tangentially along berry meridian while facing outward along normal
        quat.setFromUnitVectors(upVec, sock.normal);
        tangQuat.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI * 0.44);
        dummy.quaternion.copy(quat).multiply(tangQuat);
        dummy.scale.set(0.62, 1.18, 0.55);
        dummy.updateMatrix();
        seeds.setMatrixAt(s, dummy.matrix);
      }
      seeds.instanceMatrix.needsUpdate = true;
      berryWrap.add(seeds);

      root.add(berryWrap);

    } else if (kind === 'chocolate') {
      pigmentKey = 'chocolate';
      aoRadius = 0.32;
      mass = 1.0;

      // Supporting piped whipped-cream rosette pillow anchored directly on cake top (y = -0.012m)
      const pillow = new THREE.Mesh(GeoCache.creamPillow, registry.get('mat_whipped_cream'));
      pillow.position.set(0, -0.012, 0);
      pillow.scale.set(1.08, 0.96, 1.08);
      pillow.castShadow = true;
      pillow.receiveShadow = true;
      root.add(pillow);

      // Tempered chocolate plaque nestled deep into the cream pillow (lowest edge <= -0.02m, zero floating!)
      mainMesh = new THREE.Mesh(GeoCache.chocolate, registry.get('mat_chocolate'));
      mainMesh.position.set(0, 0.078, 0.015);
      mainMesh.rotation.set(0.42, indexSeed * 1.1 + 0.3, 0.18);
      mainMesh.castShadow = true;
      mainMesh.receiveShadow = true;
      root.add(mainMesh);

    } else if (kind === 'cookie') {
      pigmentKey = 'cookie';
      aoRadius = 0.32;
      mass = 0.95;

      // Supporting piped whipped-cream rosette pillow on cake top
      const pillow = new THREE.Mesh(GeoCache.creamPillow, registry.get('mat_whipped_cream'));
      pillow.position.set(0, -0.012, 0);
      pillow.scale.set(1.12, 1.0, 1.12);
      pillow.castShadow = true;
      pillow.receiveShadow = true;
      root.add(pillow);

      // 3-Layer Crispy Wafer Cookie (top & bottom pyramidal waffle wafer sheets + vanilla cream layer)
      // Lowered to y = 0.082m with tilt so its lower corner embeds >= 0.025m into the cream pillow & cake top (lowest Y <= -0.018m)!
      const waferGrp = new THREE.Group();
      waferGrp.position.set(0, 0.082, 0.01);
      waferGrp.rotation.set(0.34, indexSeed * 0.75 + 0.2, -0.22);

      const topSheet = new THREE.Mesh(GeoCache.waferSheet, registry.get('mat_butter_cookie'));
      topSheet.position.y = 0.024;
      topSheet.castShadow = true;
      topSheet.receiveShadow = true;
      waferGrp.add(topSheet);

      const creamFill = new THREE.Mesh(GeoCache.waferCreamCore, registry.get('mat_whipped_cream'));
      creamFill.position.y = 0.0;
      creamFill.castShadow = true;
      waferGrp.add(creamFill);

      const botSheet = new THREE.Mesh(GeoCache.waferSheet, registry.get('mat_butter_cookie'));
      botSheet.position.y = -0.024;
      botSheet.castShadow = true;
      botSheet.receiveShadow = true;
      waferGrp.add(botSheet);

      mainMesh = topSheet;
      root.add(waferGrp);

    } else if (kind === 'salami') {
      pigmentKey = 'salami';
      aoRadius = 0.32;
      mass = 0.9;
      mainMesh = new THREE.Mesh(GeoCache.salami, registry.get('mat_salami'));
      mainMesh.castShadow = true;
      mainMesh.receiveShadow = true;
      root.add(mainMesh);
    } else if (kind === 'tomato') {
      pigmentKey = 'tomato';
      aoRadius = 0.24;
      mass = 1.05;
      mainMesh = new THREE.Mesh(GeoCache.roundFruit, registry.get('mat_cherry_tomato'));
      mainMesh.position.y = 0.145;
      mainMesh.scale.set(1.05, 0.88, 1.05);
      mainMesh.castShadow = true;
      mainMesh.receiveShadow = true;
      root.add(mainMesh);
      const calyx = createStrawberryCalyxGroup(registry, indexSeed + 20);
      calyx.position.y = 0.295;
      calyx.scale.setScalar(0.62);
      root.add(calyx);
    } else if (kind === 'basil') {
      pigmentKey = 'basil';
      aoRadius = 0.24;
      mass = 0.45;
      const leafMat = registry.get('mat_basil_leaf');
      leafMat.side = THREE.DoubleSide;
      mainMesh = new THREE.Mesh(GeoCache.basil, leafMat);
      mainMesh.position.y = 0.045;
      mainMesh.rotation.set(0.12, indexSeed * 1.3, 0.10);
      mainMesh.castShadow = true;
      root.add(mainMesh);
    } else if (kind === 'mushroom') {
      pigmentKey = 'mushroom';
      aoRadius = 0.26;
      mass = 0.75;
      mainMesh = new THREE.Mesh(GeoCache.mushroom, registry.get('mat_mushroom'));
      mainMesh.position.y = 0.038;
      mainMesh.rotation.y = indexSeed * 1.7;
      mainMesh.castShadow = true;
      root.add(mainMesh);
    } else if (kind === 'shrimp') {
      pigmentKey = 'shrimp';
      aoRadius = 0.28;
      mass = 1.1;
      mainMesh = new THREE.Mesh(GeoCache.shrimp, registry.get('mat_shrimp'));
      mainMesh.position.y = 0.068;
      mainMesh.rotation.y = indexSeed * 1.4;
      mainMesh.castShadow = true;
      root.add(mainMesh);
    } else if (kind === 'melon') {
      pigmentKey = 'melon';
      aoRadius = 0.30;
      mass = 1.25;
      mainMesh = new THREE.Mesh(GeoCache.melon, registry.get('mat_melon'));
      mainMesh.position.y = 0.15;
      mainMesh.rotation.y = indexSeed * 0.9;
      mainMesh.castShadow = true;
      root.add(mainMesh);
    } else if (kind === 'cherry') {
      pigmentKey = 'cherry';
      aoRadius = 0.22;
      mass = 0.85;
      mainMesh = new THREE.Mesh(GeoCache.roundFruit, registry.get('mat_cherry_gloss'));
      mainMesh.position.y = 0.15;
      mainMesh.scale.setScalar(0.88);
      mainMesh.castShadow = true;
      root.add(mainMesh);
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.27, 0),
        new THREE.Vector3(0.05, 0.44, 0.02),
        new THREE.Vector3(0.14, 0.55, 0.05)
      ]);
      const stemGeo = new THREE.TubeGeometry(stemCurve, 16, 0.014, 12, false);
      const stem = new THREE.Mesh(stemGeo, registry.get('mat_berry_calyx'));
      root.add(stem);
    } else if (kind === 'banana') {
      pigmentKey = 'banana';
      aoRadius = 0.24;
      mass = 0.8;
      mainMesh = new THREE.Mesh(GeoCache.banana, registry.get('mat_banana'));
      mainMesh.position.y = -0.008;
      mainMesh.rotation.set(0.24, indexSeed * 1.1, 0.16);
      mainMesh.castShadow = true;
      root.add(mainMesh);
    } else if (kind === 'macaron') {
      const isRose = (indexSeed % 2 === 0);
      pigmentKey = isRose ? 'macaronRose' : 'macaronPistachio';
      aoRadius = 0.28;
      mass = 0.95;
      mainMesh = new THREE.Mesh(GeoCache.macaron, registry.get(isRose ? 'mat_macaron_rose' : 'mat_macaron_pistachio'));
      mainMesh.position.y = -0.01;
      mainMesh.rotation.set(0.30, indexSeed * 0.8, 0.15);
      mainMesh.castShadow = true;
      root.add(mainMesh);
    } else if (kind === 'icecream') {
      const isBerry = (indexSeed % 2 === 0);
      pigmentKey = isBerry ? 'iceBerry' : 'iceVanilla';
      aoRadius = 0.34;
      mass = 1.35;
      mainMesh = new THREE.Mesh(GeoCache.iceScoop, registry.get(isBerry ? 'mat_icecream_berry' : 'mat_icecream_vanilla'));
      mainMesh.position.y = -0.01;
      mainMesh.castShadow = true;
      root.add(mainMesh);
    }

    // Tightly flush contact AO shadow disc (y = 0.004m) centered directly under actual resting contact footprint
    const aoDisc = registry.createContactDisc(aoRadius);
    aoDisc.position.set(aoOffsetX, 0.004, aoOffsetZ);
    root.add(aoDisc);

    return {
      group: root,
      mainMesh: mainMesh,
      aoDisc: aoDisc,
      pigmentKey: pigmentKey,
      mass: mass,
      aoRadius: aoRadius
    };
  }

  // Classic Curved 4-Tine Silver Pastry Fork (36-seg flattened heirloom handle + S-curved neck + 4 tapered rounded tines)
  // Local coordinate convention: tine tips at y ~= 0.0, top of handle at y ~= 1.36 (compatible with both vertical spearing & horizontal cutlery-rest pose!)
  function createSilverForkMesh(registry) {
    const fork = new THREE.Group();
    const mat = registry.get('mat_silver_metal');

    // 1. Classic contoured silverware handle (36-seg CCW LatheGeometry flattened on Z to 0.42)
    const handlePts = [
      new THREE.Vector2(0.0,   0.0),
      new THREE.Vector2(0.026, 0.01),
      new THREE.Vector2(0.032, 0.14),  // Slender neck waist
      new THREE.Vector2(0.056, 0.42),  // Mid swell
      new THREE.Vector2(0.044, 0.58),  // Classic fiddle waist
      new THREE.Vector2(0.082, 0.78),  // Broad teardrop pommel
      new THREE.Vector2(0.064, 0.85),
      new THREE.Vector2(0.0,   0.87)
    ];
    const handleGeo = new THREE.LatheGeometry(handlePts, 36);
    handleGeo.scale(1.0, 1.0, 0.42);
    handleGeo.computeVertexNormals();
    const handle = new THREE.Mesh(handleGeo, mat);
    handle.position.set(0, 0.50, -0.015);
    handle.rotation.x = 0.06;
    handle.castShadow = true;
    fork.add(handle);

    // 2. Gentle S-curve neck connecting handle to fork shoulder
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.53, -0.015),
      new THREE.Vector3(0, 0.45,  0.016),
      new THREE.Vector3(0, 0.37,  0.004)
    ]);
    const neckGeo = new THREE.TubeGeometry(neckCurve, 16, 0.024, 18, false);
    neckGeo.scale(1.15, 1.0, 0.58);
    neckGeo.computeVertexNormals();
    const neck = new THREE.Mesh(neckGeo, mat);
    neck.castShadow = true;
    fork.add(neck);

    // 3. Sculpted fork shoulder bar
    const shoulder = new THREE.Mesh(createBeveledBlock(0.205, 0.046, 0.032, 0.014, 8), mat);
    shoulder.position.set(0, 0.365, 0.002);
    shoulder.castShadow = true;
    fork.add(shoulder);

    // 4. Four subtly curved, sharply tapered pastry tines
    const tineOffsets = [-0.072, -0.024, 0.024, 0.072];
    for (let i = 0; i < 4; i++) {
      const ox = tineOffsets[i];
      // Tapered curved tine via 4-ring custom lathe/cylinder segments along gentle bowl curve
      const tinePts = [
        new THREE.Vector2(0.0,    0.0),
        new THREE.Vector2(0.0042, 0.012), // Pointed tip
        new THREE.Vector2(0.0105, 0.14),
        new THREE.Vector2(0.0148, 0.355),
        new THREE.Vector2(0.0,    0.365)
      ];
      const tGeo = new THREE.LatheGeometry(tinePts, 18);
      tGeo.scale(0.88, 1.0, 0.72);
      // Slight spoon-like scoop curvature along Z
      const tPos = tGeo.attributes.position;
      for (let v = 0; v < tPos.count; v++) {
        const py = tPos.getY(v);
        const u = py / 0.365;
        const curveZ = Math.sin(u * Math.PI) * 0.014;
        tPos.setZ(v, tPos.getZ(v) + curveZ);
      }
      tPos.needsUpdate = true;
      tGeo.computeVertexNormals();

      const tine = new THREE.Mesh(tGeo, mat);
      tine.position.set(ox, 0.0, 0.0);
      tine.castShadow = true;
      fork.add(tine);
    }

    return fork;
  }

  // 3D Golden Service Bell (CCW exterior winding + wood base + plunger + tight AO)
  function createGoldenBellMesh(registry) {
    const group = new THREE.Group();
    const baseGeo = new THREE.CylinderGeometry(0.40, 0.44, 0.075, 36);
    const base = new THREE.Mesh(baseGeo, registry.get('mat_oak_table'));
    base.position.y = 0.038;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const bellPts = [
      new THREE.Vector2(0.35, 0.075),
      new THREE.Vector2(0.37, 0.10),
      new THREE.Vector2(0.35, 0.22),
      new THREE.Vector2(0.25, 0.35),
      new THREE.Vector2(0.10, 0.43),
      new THREE.Vector2(0.001, 0.445)
    ];
    const domeGeo = new THREE.LatheGeometry(bellPts, 44);
    domeGeo.computeVertexNormals();
    const dome = new THREE.Mesh(domeGeo, registry.get('mat_gold_bell'));
    dome.castShadow = true;
    group.add(dome);

    const plungerGeo = new THREE.CylinderGeometry(0.058, 0.036, 0.11, 24);
    const plunger = new THREE.Mesh(plungerGeo, registry.get('mat_silver_metal'));
    plunger.position.y = 0.485;
    plunger.castShadow = true;
    group.add(plunger);

    const ao = registry.createContactDisc(0.50);
    ao.position.y = 0.003;
    group.add(ao);

    return { group: group, dome: dome, plunger: plunger };
  }

  // Dynamic Catenary Bridge Ribbon Segment (piped cream/cheese/custard + thin sponge strip underneath)
  function createBridgeSegmentEntity(registry, pA, pB, styleMode, toppingsForBleed) {
    const group = new THREE.Group();
    const baseRGB = styleMode === 'cheese'
      ? global.OKLCH.PALETTE.mozzarella
      : (styleMode === 'custard' ? global.OKLCH.PALETTE.custardBridge : global.OKLCH.PALETTE.whippedCream);
    const matId = styleMode === 'cheese'
      ? 'mat_bridge_cheese'
      : (styleMode === 'custard' ? 'mat_bridge_custard' : 'mat_bridge_cream');

    const span = pA.distanceTo(pB);
    const mid = pA.clone().add(pB).multiplyScalar(0.5);
    const initialArch = span > 1.2 ? -Math.min(0.35, span * 0.07) : 0.038;
    mid.y += initialArch;

    const curve = new THREE.CatmullRomCurve3([pA.clone(), mid.clone(), pB.clone()]);
    const radius = styleMode === 'cheese' ? 0.056 : 0.068;
    const tubeGeo = new THREE.TubeGeometry(curve, 24, radius, 24, false);

    // Bake distance-attenuated Radiosity vertex color bleed once at creation time
    const posAttr = tubeGeo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);
    const tmpV = new THREE.Vector3();
    for (let i = 0; i < posAttr.count; i++) {
      tmpV.fromBufferAttribute(posAttr, i);
      const c = global.Radiosity.computeVertexBleedRGB(tmpV, toppingsForBleed || [], baseRGB);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    tubeGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const ribbonMesh = new THREE.Mesh(tubeGeo, registry.get(matId));
    ribbonMesh.castShadow = true;
    ribbonMesh.receiveShadow = true;
    group.add(ribbonMesh);

    let spongeMesh = null;
    if (styleMode === 'cream') {
      const spGeo = createBeveledBlock(Math.max(0.14, span * 0.88), 0.034, 0.11, 0.014, 6);
      spongeMesh = new THREE.Mesh(spGeo, registry.get('mat_bridge_sponge_strip'));
      spongeMesh.position.copy(pA).add(pB).multiplyScalar(0.5);
      spongeMesh.position.y -= 0.028;
      spongeMesh.lookAt(pB);
      spongeMesh.rotateY(Math.PI / 2);
      spongeMesh.castShadow = true;
      group.add(spongeMesh);
    }

    return {
      group: group,
      ribbonMesh: ribbonMesh,
      spongeMesh: spongeMesh,
      styleMode: styleMode,
      startLocal: pA.clone(),
      endLocal: pB.clone(),
      curA: pA.clone(),
      curB: pB.clone(),
      span: span,
      radius: radius,
      savedVertexColors: colors,

      updateCatenaryEnds: function (worldA, worldB, sagAmount, tremorPhase) {
        this.curA.copy(worldA);
        this.curB.copy(worldB);
        const m = worldA.clone().add(worldB).multiplyScalar(0.5);
        const wobble = Math.sin(tremorPhase) * sagAmount * 0.14;
        m.y -= (sagAmount + wobble);
        m.x += Math.cos(tremorPhase * 1.3) * sagAmount * 0.05;

        const q1 = worldA.clone().lerp(m, 0.55);
        q1.y -= sagAmount * 0.22;
        const q2 = worldB.clone().lerp(m, 0.55);
        q2.y -= sagAmount * 0.22;

        const newCurve = new THREE.CatmullRomCurve3([worldA, q1, m, q2, worldB]);
        const newGeo = new THREE.TubeGeometry(newCurve, 24, this.radius * 0.92, 24, false);
        if (newGeo.attributes.position.count === this.savedVertexColors.length / 3) {
          newGeo.setAttribute('color', new THREE.BufferAttribute(this.savedVertexColors, 3));
        } else {
          const fallback = new Float32Array(newGeo.attributes.position.count * 3);
          fallback.fill(0.92);
          newGeo.setAttribute('color', new THREE.BufferAttribute(fallback, 3));
        }
        this.ribbonMesh.geometry.dispose();
        this.ribbonMesh.geometry = newGeo;

        if (this.spongeMesh) {
          this.spongeMesh.position.copy(m);
          this.spongeMesh.position.y -= 0.026;
          this.spongeMesh.lookAt(worldB);
          this.spongeMesh.rotateY(Math.PI / 2);
        }
      }
    };
  }

  global.Geometries = {
    createBeveledBlock: createBeveledBlock,
    createPorcelainPlateGeometry: createPorcelainPlateGeometry,
    createRoundCakeGeometry: createRoundCakeGeometry,
    createCreamRosetteGeometry: createCreamRosetteGeometry,
    createCreamShellPuffGeometry: createCreamShellPuffGeometry,
    createParfaitGlassGeometry: createParfaitGlassGeometry,
    createGlassClocheMesh: createGlassClocheMesh,
    createPizzaPaddleMesh: createPizzaPaddleMesh,
    createToppingMesh: createToppingMesh,
    createSilverForkMesh: createSilverForkMesh,
    createGoldenBellMesh: createGoldenBellMesh,
    createBridgeSegmentEntity: createBridgeSegmentEntity,
    ensureGeoCache: ensureGeoCache,
    GeoCache: GeoCache
  };
})(window);
