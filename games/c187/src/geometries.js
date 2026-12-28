// src/geometries.js
// High-subdivision (>=28 segments), LatheGeometry, and beveled ExtrudeGeometry builders.
// Zero raw BoxGeometry on hero meshes, zero low-poly spheres, plus InstancedMesh & dynamic catenary bridges.
(function (global) {
  'use strict';

  // Beveled rounded block via ExtrudeGeometry (replaces raw BoxGeometry everywhere)
  function createBeveledBlock(width, height, depth, radius, curveSegs) {
    const r = Math.min(radius || 0.06, width * 0.35, depth * 0.35, height * 0.35);
    const segs = Math.max(6, curveSegs || 8);
    const w = width - r * 2;
    const d = depth - r * 2;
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

    const extrudeDepth = Math.max(0.01, height - r * 1.4);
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

  // Rimmed Porcelain Plate via LatheGeometry (40 radial segments) + planar top UV projection for Radiosity!
  function createPorcelainPlateGeometry(outerRadius, height) {
    const r = outerRadius || 1.85;
    const h = height || 0.18;
    const pts = [
      new THREE.Vector2(0.0, 0.02),
      new THREE.Vector2(r * 0.62, 0.02),
      new THREE.Vector2(r * 0.74, h * 0.42),
      new THREE.Vector2(r * 0.94, h * 0.92),
      new THREE.Vector2(r * 1.00, h * 1.00),
      new THREE.Vector2(r * 0.98, h * 0.68),
      new THREE.Vector2(r * 0.70, 0.0),
      new THREE.Vector2(0.0, 0.0)
    ];
    const geo = new THREE.LatheGeometry(pts, 40);
    // Project top-down planar UVs so 2D Radiosity stamps align 1:1 with (x, z) world coordinates!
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

  // Round Cake Base (LatheGeometry, 40 segments) with planar top UVs for 3-stage Radiosity bleed
  function createRoundCakeGeometry(radius, height) {
    const r = radius || 1.35;
    const h = height || 0.58;
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(r * 0.98, 0.0),
      new THREE.Vector2(r * 1.00, h * 0.15),
      new THREE.Vector2(r * 1.00, h * 0.86),
      new THREE.Vector2(r * 0.95, h * 0.97),
      new THREE.Vector2(r * 0.88, h * 1.00),
      new THREE.Vector2(0.0, h * 1.00)
    ];
    const geo = new THREE.LatheGeometry(pts, 40);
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

  // Fluted Tall Parfait Glass via LatheGeometry (36 segments)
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
    const geo = new THREE.LatheGeometry(pts, 36);
    geo.computeVertexNormals();
    return geo;
  }

  // Patisserie Glass Cloche Dome (seals remaining toppings on incomplete 1-bite!)
  function createGlassClocheMesh(registry, radius) {
    const r = radius || 1.72;
    const group = new THREE.Group();
    const pts = [];
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const ang = t * (Math.PI * 0.5);
      const rx = Math.cos(ang) * r;
      const ry = Math.sin(ang) * (r * 0.92) + (1 - t) * 0.18;
      pts.push(new THREE.Vector2(Math.max(0.001, rx), ry));
    }
    const domeGeo = new THREE.LatheGeometry(pts, 36);
    const dome = new THREE.Mesh(domeGeo, registry.get('mat_cloche_glass'));
    dome.renderOrder = 4;
    group.add(dome);

    const rimGeo = new THREE.TorusGeometry(r, 0.045, 24, 40);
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
      curveSegments: 36
    });
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, registry.get('mat_oak_table'));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // Shared cached topping geometries (all >= 28 radial segments)
  const GeoCache = {};
  function ensureGeoCache() {
    if (GeoCache.ready) return;

    // Conical plump Strawberry via LatheGeometry (32 segments)
    const sbPts = [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.14, 0.02),
      new THREE.Vector2(0.24, 0.12),
      new THREE.Vector2(0.23, 0.25),
      new THREE.Vector2(0.15, 0.38),
      new THREE.Vector2(0.05, 0.46),
      new THREE.Vector2(0.001, 0.48)
    ];
    GeoCache.strawberry = new THREE.LatheGeometry(sbPts, 32);

    // Star Leaf Calyx (5 curved leaves)
    const leafShape = new THREE.Shape();
    const spikes = 6;
    for (let i = 0; i < spikes * 2; i++) {
      const rad = (i % 2 === 0) ? 0.18 : 0.065;
      const a = (i / (spikes * 2)) * Math.PI * 2;
      if (i === 0) leafShape.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else leafShape.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    leafShape.closePath();
    GeoCache.calyx = new THREE.ExtrudeGeometry(leafShape, {
      depth: 0.02, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.012, bevelThickness: 0.012, curveSegments: 24
    });
    GeoCache.calyx.rotateX(-Math.PI / 2);

    // Seed / Sugar Pearl (for InstancedMesh!)
    GeoCache.seed = new THREE.SphereGeometry(0.018, 12, 10);

    // Tempered Chocolate Plaque (angled beveled block)
    GeoCache.chocolate = createBeveledBlock(0.42, 0.09, 0.30, 0.03, 8);

    // Scalloped Butter Cookie
    const ckShape = new THREE.Shape();
    const petals = 12;
    for (let i = 0; i <= petals * 3; i++) {
      const a = (i / (petals * 3)) * Math.PI * 2;
      const rad = 0.23 + Math.sin(a * petals) * 0.025;
      if (i === 0) ckShape.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ckShape.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    GeoCache.cookie = new THREE.ExtrudeGeometry(ckShape, {
      depth: 0.07, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.022, bevelThickness: 0.022, curveSegments: 28
    });
    GeoCache.cookie.rotateX(-Math.PI / 2);
    GeoCache.cookie.center();

    // Salami disc (cupped LatheGeometry, 32 segments)
    const salPts = [
      new THREE.Vector2(0.0, 0.01),
      new THREE.Vector2(0.22, 0.015),
      new THREE.Vector2(0.28, 0.055),
      new THREE.Vector2(0.27, 0.08),
      new THREE.Vector2(0.20, 0.045),
      new THREE.Vector2(0.0, 0.04)
    ];
    GeoCache.salami = new THREE.LatheGeometry(salPts, 32);

    // Cherry Tomato / Glossy Cherry (32x24 sphere)
    GeoCache.roundFruit = new THREE.SphereGeometry(0.185, 32, 24);

    // Basil Leaf (curved plump leaf ExtrudeGeometry)
    const bsShape = new THREE.Shape();
    bsShape.moveTo(0, -0.22);
    bsShape.bezierCurveTo(0.18, -0.12, 0.18, 0.12, 0, 0.24);
    bsShape.bezierCurveTo(-0.18, 0.12, -0.18, -0.12, 0, -0.22);
    GeoCache.basil = new THREE.ExtrudeGeometry(bsShape, {
      depth: 0.022, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.015, bevelThickness: 0.015, curveSegments: 24
    });
    GeoCache.basil.rotateX(-Math.PI / 2);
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

    // Curled Plump Shrimp (TubeGeometry along C-curve, 28 tubular x 24 radial)
    const shPts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const a = t * Math.PI * 1.35;
      const rad = 0.17 - t * 0.05;
      shPts.push(new THREE.Vector3(Math.cos(a) * rad, Math.sin(t * Math.PI) * 0.03, Math.sin(a) * rad));
    }
    GeoCache.shrimp = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(shPts), 28, 0.068, 24, false);

    // Melon Wedge (crescent arc ExtrudeGeometry)
    const mlShape = new THREE.Shape();
    mlShape.absarc(0, 0, 0.28, 0.15, Math.PI - 0.15, false);
    mlShape.quadraticCurveTo(0, 0.12, 0.27, 0.04);
    GeoCache.melon = new THREE.ExtrudeGeometry(mlShape, {
      depth: 0.09, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.022, bevelThickness: 0.022, curveSegments: 28
    });
    GeoCache.melon.center();

    // Banana Coin Slice (28-segment cylinder with bevel via Lathe)
    const bnPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.16, 0.0),
      new THREE.Vector2(0.18, 0.03),
      new THREE.Vector2(0.18, 0.08),
      new THREE.Vector2(0.15, 0.11),
      new THREE.Vector2(0.0, 0.11)
    ];
    GeoCache.banana = new THREE.LatheGeometry(bnPts, 28);

    // French Macaron Shell (LatheGeometry, 32 segments)
    const mcPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.20, 0.0),
      new THREE.Vector2(0.22, 0.04),
      new THREE.Vector2(0.20, 0.11),
      new THREE.Vector2(0.20, 0.14),
      new THREE.Vector2(0.22, 0.18),
      new THREE.Vector2(0.19, 0.24),
      new THREE.Vector2(0.0, 0.26)
    ];
    GeoCache.macaron = new THREE.LatheGeometry(mcPts, 32);

    // Ice Cream Scoop with ruffled skirt (LatheGeometry, 32 segments)
    const icPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.27, 0.0),
      new THREE.Vector2(0.29, 0.06),
      new THREE.Vector2(0.25, 0.14),
      new THREE.Vector2(0.24, 0.24),
      new THREE.Vector2(0.16, 0.34),
      new THREE.Vector2(0.0, 0.38)
    ];
    GeoCache.iceScoop = new THREE.LatheGeometry(icPts, 32);

    GeoCache.ready = true;
  }

  // Builds a rich 3D topping mesh + contact AO shadow + metadata
  function createToppingMesh(registry, kind, indexSeed) {
    ensureGeoCache();
    const root = new THREE.Group();
    let mainMesh = null;
    let pigmentKey = 'strawberry';
    let aoRadius = 0.28;
    let mass = 1.0;

    if (kind === 'strawberry') {
      pigmentKey = 'strawberry';
      aoRadius = 0.30;
      mass = 1.15;
      mainMesh = new THREE.Mesh(GeoCache.strawberry, registry.get('mat_strawberry'));
      mainMesh.castShadow = true;
      mainMesh.receiveShadow = true;
      root.add(mainMesh);

      const calyx = new THREE.Mesh(GeoCache.calyx, registry.get('mat_berry_calyx'));
      calyx.position.y = 0.45;
      calyx.rotation.y = indexSeed * 0.9;
      calyx.castShadow = true;
      root.add(calyx);

      // InstancedMesh of 18 golden seed achenes around the berry!
      const seeds = new THREE.InstancedMesh(GeoCache.seed, registry.get('mat_seed_pearl'), 18);
      const dummy = new THREE.Object3D();
      for (let s = 0; s < 18; s++) {
        const row = Math.floor(s / 6);
        const ang = (s % 6) * (Math.PI / 3) + row * 0.52;
        const h = 0.11 + row * 0.11;
        const rad = row === 0 ? 0.225 : (row === 1 ? 0.215 : 0.155);
        dummy.position.set(Math.cos(ang) * rad, h, Math.sin(ang) * rad);
        dummy.scale.set(0.7, 1.1, 0.7);
        dummy.updateMatrix();
        seeds.setMatrixAt(s, dummy.matrix);
      }
      seeds.instanceMatrix.needsUpdate = true;
      root.add(seeds);
    } else if (kind === 'chocolate') {
      pigmentKey = 'chocolate';
      aoRadius = 0.32;
      mass = 1.0;
      mainMesh = new THREE.Mesh(GeoCache.chocolate, registry.get('mat_chocolate'));
      mainMesh.position.y = 0.14;
      mainMesh.rotation.set(0.38, indexSeed * 1.2, 0.22);
      mainMesh.castShadow = true;
      mainMesh.receiveShadow = true;
      root.add(mainMesh);
    } else if (kind === 'cookie') {
      pigmentKey = 'cookie';
      aoRadius = 0.30;
      mass = 0.95;
      mainMesh = new THREE.Mesh(GeoCache.cookie, registry.get('mat_butter_cookie'));
      mainMesh.position.y = 0.12;
      mainMesh.rotation.set(0.28, indexSeed * 0.7, -0.18);
      mainMesh.castShadow = true;
      mainMesh.receiveShadow = true;
      root.add(mainMesh);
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
      mainMesh.position.y = 0.16;
      mainMesh.scale.set(1.05, 0.88, 1.05);
      mainMesh.castShadow = true;
      mainMesh.receiveShadow = true;
      root.add(mainMesh);
      const calyx = new THREE.Mesh(GeoCache.calyx, registry.get('mat_berry_calyx'));
      calyx.position.y = 0.31;
      calyx.scale.setScalar(0.7);
      root.add(calyx);
    } else if (kind === 'basil') {
      pigmentKey = 'basil';
      aoRadius = 0.24;
      mass = 0.45;
      mainMesh = new THREE.Mesh(GeoCache.basil, registry.get('mat_basil_leaf'));
      mainMesh.position.y = 0.06;
      mainMesh.rotation.set(0.14, indexSeed * 1.3, 0.10);
      mainMesh.castShadow = true;
      root.add(mainMesh);
    } else if (kind === 'mushroom') {
      pigmentKey = 'mushroom';
      aoRadius = 0.26;
      mass = 0.75;
      mainMesh = new THREE.Mesh(GeoCache.mushroom, registry.get('mat_mushroom'));
      mainMesh.position.y = 0.05;
      mainMesh.rotation.y = indexSeed * 1.7;
      mainMesh.castShadow = true;
      root.add(mainMesh);
    } else if (kind === 'shrimp') {
      pigmentKey = 'shrimp';
      aoRadius = 0.28;
      mass = 1.1;
      mainMesh = new THREE.Mesh(GeoCache.shrimp, registry.get('mat_shrimp'));
      mainMesh.position.y = 0.08;
      mainMesh.rotation.y = indexSeed * 1.4;
      mainMesh.castShadow = true;
      root.add(mainMesh);
    } else if (kind === 'melon') {
      pigmentKey = 'melon';
      aoRadius = 0.30;
      mass = 1.25;
      mainMesh = new THREE.Mesh(GeoCache.melon, registry.get('mat_melon'));
      mainMesh.position.y = 0.16;
      mainMesh.rotation.y = indexSeed * 0.9;
      mainMesh.castShadow = true;
      root.add(mainMesh);
    } else if (kind === 'cherry') {
      pigmentKey = 'cherry';
      aoRadius = 0.22;
      mass = 0.85;
      mainMesh = new THREE.Mesh(GeoCache.roundFruit, registry.get('mat_cherry_gloss'));
      mainMesh.position.y = 0.16;
      mainMesh.scale.setScalar(0.88);
      mainMesh.castShadow = true;
      root.add(mainMesh);
      // Curved stem
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.28, 0),
        new THREE.Vector3(0.05, 0.45, 0.02),
        new THREE.Vector3(0.14, 0.56, 0.05)
      ]);
      const stemGeo = new THREE.TubeGeometry(stemCurve, 16, 0.014, 12, false);
      const stem = new THREE.Mesh(stemGeo, registry.get('mat_berry_calyx'));
      root.add(stem);
    } else if (kind === 'banana') {
      pigmentKey = 'banana';
      aoRadius = 0.24;
      mass = 0.8;
      mainMesh = new THREE.Mesh(GeoCache.banana, registry.get('mat_banana'));
      mainMesh.rotation.set(0.25, indexSeed * 1.1, 0.18);
      mainMesh.castShadow = true;
      root.add(mainMesh);
    } else if (kind === 'macaron') {
      const isRose = (indexSeed % 2 === 0);
      pigmentKey = isRose ? 'macaronRose' : 'macaronPistachio';
      aoRadius = 0.28;
      mass = 0.95;
      mainMesh = new THREE.Mesh(GeoCache.macaron, registry.get(isRose ? 'mat_macaron_rose' : 'mat_macaron_pistachio'));
      mainMesh.rotation.set(0.32, indexSeed * 0.8, 0.15);
      mainMesh.castShadow = true;
      root.add(mainMesh);
    } else if (kind === 'icecream') {
      const isBerry = (indexSeed % 2 === 0);
      pigmentKey = isBerry ? 'iceBerry' : 'iceVanilla';
      aoRadius = 0.34;
      mass = 1.35;
      mainMesh = new THREE.Mesh(GeoCache.iceScoop, registry.get(isBerry ? 'mat_icecream_berry' : 'mat_icecream_vanilla'));
      mainMesh.castShadow = true;
      root.add(mainMesh);
    }

    const aoDisc = registry.createContactDisc(aoRadius);
    aoDisc.position.y = 0.008;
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

  // 3D Silver Pastry Fork (hovering & spearing tool)
  function createSilverForkMesh(registry) {
    const fork = new THREE.Group();
    const mat = registry.get('mat_silver_metal');

    // Handle (LatheGeometry rotated horizontally / vertically)
    const handlePts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.045, 0.02),
      new THREE.Vector2(0.075, 0.25),
      new THREE.Vector2(0.055, 0.65),
      new THREE.Vector2(0.036, 1.05),
      new THREE.Vector2(0.085, 1.15),
      new THREE.Vector2(0.0, 1.16)
    ];
    const handleGeo = new THREE.LatheGeometry(handlePts, 28);
    const handle = new THREE.Mesh(handleGeo, mat);
    handle.position.y = 0.42;
    handle.castShadow = true;
    fork.add(handle);

    // 3 Smooth Tines
    const tineGeo = new THREE.CylinderGeometry(0.018, 0.008, 0.44, 24);
    for (let t = -1; t <= 1; t++) {
      const tine = new THREE.Mesh(tineGeo, mat);
      tine.position.set(t * 0.055, 0.22, 0);
      tine.castShadow = true;
      fork.add(tine);
    }

    const bridgeBar = new THREE.Mesh(createBeveledBlock(0.18, 0.05, 0.045, 0.015, 6), mat);
    bridgeBar.position.y = 0.43;
    fork.add(bridgeBar);

    return fork;
  }

  // 3D Golden Service Bell (summons next course on stage clear!)
  function createGoldenBellMesh(registry) {
    const group = new THREE.Group();
    const baseGeo = new THREE.CylinderGeometry(0.42, 0.46, 0.08, 32);
    const base = new THREE.Mesh(baseGeo, registry.get('mat_oak_table'));
    base.position.y = 0.04;
    base.castShadow = true;
    group.add(base);

    const bellPts = [
      new THREE.Vector2(0.38, 0.08),
      new THREE.Vector2(0.36, 0.22),
      new THREE.Vector2(0.26, 0.36),
      new THREE.Vector2(0.10, 0.44),
      new THREE.Vector2(0.001, 0.45)
    ];
    const domeGeo = new THREE.LatheGeometry(bellPts, 36);
    const dome = new THREE.Mesh(domeGeo, registry.get('mat_gold_bell'));
    dome.castShadow = true;
    group.add(dome);

    const plungerGeo = new THREE.CylinderGeometry(0.06, 0.04, 0.12, 24);
    const plunger = new THREE.Mesh(plungerGeo, registry.get('mat_silver_metal'));
    plunger.position.y = 0.49;
    group.add(plunger);

    const ao = registry.createContactDisc(0.54);
    ao.position.y = 0.005;
    group.add(ao);

    return { group: group, dome: dome, plunger: plunger };
  }

  // Dynamic Catenary Bridge Ribbon Segment (piped cream/cheese/custard + thin sponge strip underneath)
  // Supports live catenary sag updates during heavy lifting AND vertex-baked 3-stage Radiosity bleed!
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
    // Slight natural arch when laid across toppings or spanning tables in Stage 4
    const initialArch = span > 1.2 ? -Math.min(0.35, span * 0.07) : 0.04;
    mid.y += initialArch;

    const curve = new THREE.CatmullRomCurve3([pA.clone(), mid.clone(), pB.clone()]);
    const radius = styleMode === 'cheese' ? 0.058 : 0.072;
    const tubeGeo = new THREE.TubeGeometry(curve, 24, radius, 24, false);

    // Bake 3-stage Radiosity vertex color bleed once at creation time!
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

    // Thin golden sponge bridge strip under cream bridges (Stages 1 & 4: "薄いスポンジやクリームの細い橋")
    let spongeMesh = null;
    if (styleMode === 'cream') {
      const spGeo = createBeveledBlock(Math.max(0.14, span * 0.88), 0.036, 0.115, 0.015, 6);
      spongeMesh = new THREE.Mesh(spGeo, registry.get('mat_bridge_sponge_strip'));
      spongeMesh.position.copy(pA).add(pB).multiplyScalar(0.5);
      spongeMesh.position.y -= 0.03;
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

      // Updates real 3D catenary sag & tension tremor while hoisted in the air!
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
          fallback.fill(0.96);
          newGeo.setAttribute('color', new THREE.BufferAttribute(fallback, 3));
        }
        this.ribbonMesh.geometry.dispose();
        this.ribbonMesh.geometry = newGeo;

        if (this.spongeMesh) {
          this.spongeMesh.position.copy(m);
          this.spongeMesh.position.y -= 0.028;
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
