// src/stages.js
// Exact 4-stage progression matching core specification counts with v3 Stylized PBR visual overhaul:
// - Center dishes seated cleanly on the 0.008m woven center placemat runner with crisp visible plateAO decals
// - Continuous unfolded cake side UVs synchronized 1:1 with Radiosity (worldHalfExtent = r * 1.55)
// - 6 distinct organic Strawberry variants & 6 ripeness/clearcoat grades with hand-placed jitter & cream dimple collars
// Stage 1: Shortcake (10 toppings: 6 strawberries, 2 chocolates, 2 cookies) - cream & sponge bridge
// Stage 2: Wood-fired Pizza (16 toppings: 5 salami, 4 tomatoes, 3 basil, 2 mushrooms, 2 shrimp) - mozzarella bridge
// Stage 3: Giant Fruit Parfait (24 toppings: 5 melon, 6 cherries, 5 bananas, 4 macarons, 4 ice cream scoops) - custard & syrup 3D bridge
// Stage 4: Patisserie Shop Finale (44 toppings >= 40 across 7 desserts on 3 tables + 2-tier showcase) - aerial long-span cream & sponge bridges
(function (global) {
  'use strict';

  const RUNNER_THICKNESS = 0.008;

  function detJitter(seed) {
    const x = Math.sin(seed * 91.7 + 173.3) * 43758.5453;
    return (x - Math.floor(x)) * 2.0 - 1.0; // [-1 .. +1]
  }

  const STAGE_DEFS = [
    {
      id: 'stage_1_shortcake',
      bridgeStyle: 'cream',
      bridgePigment: 'bridgeCream',
      totalToppings: 10,
      cameraPreset: { radius: 5.35, phi: 1.04, theta: 0.00, target: [0.06, 1.86, -0.35] },
      friendPos: [0.00, 0.68, -2.05],
      friendZ: -2.05,
      clocheRadius: 1.72,
      worldSnapRadius: 0.56,
      screenSnapPx: 46
    },
    {
      id: 'stage_2_pizza',
      bridgeStyle: 'cheese',
      bridgePigment: 'bridgeCheese',
      totalToppings: 16,
      cameraPreset: { radius: 5.55, phi: 1.00, theta: 0.00, target: [0.06, 1.82, -0.35] },
      friendPos: [0.00, 0.68, -2.10],
      friendZ: -2.10,
      clocheRadius: 1.96,
      worldSnapRadius: 0.54,
      screenSnapPx: 45
    },
    {
      id: 'stage_3_parfait',
      bridgeStyle: 'custard',
      bridgePigment: 'bridgeCustard',
      totalToppings: 24,
      cameraPreset: { radius: 7.10, phi: 1.06, theta: -0.08, target: [-0.05, 2.38, -0.32] },
      friendPos: [-1.12, 0.68, -2.18],
      friendZ: -2.18,
      clocheRadius: 1.65,
      worldSnapRadius: 0.62,
      screenSnapPx: 48
    },
    {
      id: 'stage_4_patisserie_shop',
      bridgeStyle: 'cream',
      bridgePigment: 'bridgeCream',
      totalToppings: 44,
      cameraPreset: { radius: 11.80, phi: 1.02, theta: 0.00, target: [0.15, 2.05, -1.25] },
      friendPos: [0.00, 0.68, -4.35],
      friendZ: -4.35,
      clocheRadius: 2.15,
      worldSnapRadius: 0.92,
      screenSnapPx: 54
    }
  ];

  // Builds 10-flute piped whipped-cream top crown rosettes, bottom shell border puffs, and sponge-layer strawberry chips
  function decoratePatisserieCake(parentWrap, registry, cakeBottomY, cakeR, cakeH, crownCount, shellCount, includeSideSlices) {
    global.Geometries.ensureGeoCache();
    const GC = global.Geometries.GeoCache;
    const creamMat = registry.get('mat_whipped_cream');
    const dummy = new THREE.Object3D();

    // 1. Top outer rim crown of star-nozzle whipped cream rosettes seated on the raised nappe crown lip
    if (crownCount > 0) {
      const rosettes = new THREE.InstancedMesh(GC.creamRosette, creamMat, crownCount);
      const rScale = Math.max(0.58, Math.min(1.0, cakeR / 1.35));
      const crownR = cakeR * 0.852;
      for (let i = 0; i < crownCount; i++) {
        const a = (i / crownCount) * Math.PI * 2;
        dummy.position.set(
          Math.cos(a) * crownR,
          cakeBottomY + cakeH + 0.001,
          Math.sin(a) * crownR
        );
        dummy.rotation.set(0, -a, 0);
        const sJit = 1.0 + detJitter(i * 7 + 3) * 0.08;
        dummy.scale.set(rScale * sJit, rScale * (0.95 + detJitter(i * 11) * 0.09), rScale * sJit);
        dummy.updateMatrix();
        rosettes.setMatrixAt(i, dummy.matrix);
      }
      rosettes.castShadow = true;
      rosettes.receiveShadow = true;
      rosettes.instanceMatrix.needsUpdate = true;
      parentWrap.add(rosettes);
    }

    // 2. Bottom cake-to-plate piped shell border sealing the grounding seam
    if (shellCount > 0) {
      const shells = new THREE.InstancedMesh(GC.creamShell, creamMat, shellCount);
      const sScale = Math.max(0.58, Math.min(1.0, cakeR / 1.35));
      const borderR = cakeR * 1.002;
      for (let j = 0; j < shellCount; j++) {
        const a = (j / shellCount) * Math.PI * 2;
        dummy.position.set(
          Math.cos(a) * borderR,
          cakeBottomY - 0.002,
          Math.sin(a) * borderR
        );
        dummy.rotation.set(0, -a + Math.PI * 0.5, 0);
        dummy.scale.set(sScale, sScale, sScale);
        dummy.updateMatrix();
        shells.setMatrixAt(j, dummy.matrix);
      }
      shells.castShadow = true;
      shells.receiveShadow = true;
      shells.instanceMatrix.needsUpdate = true;
      parentWrap.add(shells);
    }

    // 3. Patisserie layered sponge band + 12 peeking red strawberry cross-section chips
    if (includeSideSlices) {
      const bandY = cakeBottomY + cakeH * 0.48;
      const spongeBandGeo = new THREE.CylinderGeometry(cakeR * 1.004, cakeR * 1.004, cakeH * 0.165, 64, 1, true);
      const spongeBand = new THREE.Mesh(spongeBandGeo, registry.get('mat_sponge_cake'));
      spongeBand.position.y = bandY;
      spongeBand.receiveShadow = true;
      parentWrap.add(spongeBand);

      const chipCount = 12;
      const chips = new THREE.InstancedMesh(GC.strawberrySliceChip, registry.get('mat_strawberry_3'), chipCount);
      for (let c = 0; c < chipCount; c++) {
        const a = (c / chipCount) * Math.PI * 2 + 0.14;
        dummy.position.set(
          Math.cos(a) * (cakeR * 0.996),
          bandY + detJitter(c * 13) * 0.006,
          Math.sin(a) * (cakeR * 0.996)
        );
        dummy.rotation.set(0, -a + Math.PI * 0.5, 0);
        dummy.scale.set(1.0, 1.0, 1.0);
        dummy.updateMatrix();
        chips.setMatrixAt(c, dummy.matrix);
      }
      chips.instanceMatrix.needsUpdate = true;
      parentWrap.add(chips);
    }
  }

  // Builds Stage 1..4 3D dishes, collider surfaces, radiosity canvases, and exact topping placements
  function buildStageContent(stageIndex, registry, tableTopY) {
    const def = STAGE_DEFS[stageIndex];
    const stageGroup = new THREE.Group();
    const dishColliders = [];
    const radiositySurfaces = [];
    const toppings = [];
    const archiveDishes = [];
    const centerDishY = tableTopY + RUNNER_THICKNESS; // Flush on top of the 8mm center woven placemat runner!

    function addTopping(kind, worldX, worldY, worldZ, rotY, hostRadSurface, localRx, localRz) {
      const idx = toppings.length;
      const built = global.Geometries.createToppingMesh(registry, kind, idx);
      built.group.position.set(worldX, worldY, worldZ);
      if (rotY) built.group.rotation.y = rotY;
      stageGroup.add(built.group);

      if (hostRadSurface) {
        const isWideBleed = (
          kind === 'strawberry' || kind === 'cherry' || kind === 'tomato' ||
          kind === 'salami' || kind === 'melon' || kind === 'icecream'
        );
        const bleedRadius = isWideBleed ? 0.76 : 0.62;
        hostRadSurface.bakeBleedAtLocal(localRx, localRz, built.pigmentKey, bleedRadius, 0.95, true);
      }

      const anchorOffset = (kind === 'strawberry' || kind === 'icecream') ? 0.22 : 0.14;
      toppings.push({
        id: idx,
        kind: kind,
        group: built.group,
        mainMesh: built.mainMesh,
        aoDisc: built.aoDisc,
        aoBaseRadius: built.aoRadius,
        pigmentKey: built.pigmentKey,
        mass: built.mass,
        homePos: new THREE.Vector3(worldX, worldY, worldZ),
        bridgeAnchorPos: new THREE.Vector3(worldX, worldY + anchorOffset, worldZ),
        hostRadiosity: hostRadSurface,
        localRadX: localRx,
        localRadZ: localRz,
        state: 'ON_DISH',
        bounceY: 0,
        bounceVel: 0,
        shimmerPhase: 0
      });
    }

    if (stageIndex === 0) {
      // STAGE 1: Shortcake on Bone-China Porcelain Plate (10 toppings: 6 strawberries, 2 chocolates, 2 cookies)
      const dishWrap = new THREE.Group();
      dishWrap.position.set(0, centerDishY, 0);
      stageGroup.add(dishWrap);

      const plateRad = global.Radiosity.createRadiositySurface(
        registry, 'mat_rad_s1_plate', 'porcelain', 1024, 1.85,
        { roughness: 1.0, metalness: 0.0, clearcoat: 0.92, clearcoatRoughness: 0.07, envMapIntensity: 0.90 }
      );
      radiositySurfaces.push(plateRad);

      const plateMesh = new THREE.Mesh(global.Geometries.createPorcelainPlateGeometry(1.85, 0.18), plateRad.material);
      plateMesh.castShadow = true;
      plateMesh.receiveShadow = true;
      dishWrap.add(plateMesh);
      dishColliders.push({ mesh: plateMesh, radSurface: plateRad, originX: 0, originZ: 0 });

      // Plate-to-runner contact AO strictly 2mm above runner top (100% visible, never buried under runner!)
      const plateAO = registry.createContactDisc(2.04);
      plateAO.position.y = 0.0020;
      dishWrap.add(plateAO);

      // Dedicated Cake-to-Plate Contact AO Decal right on plate well (y = 0.029m)
      const cakeToPlateAO = registry.createContactDisc(1.56);
      cakeToPlateAO.position.y = 0.029;
      dishWrap.add(cakeToPlateAO);

      // Whipped-cream shortcake with unfolded continuous side UVs (worldHalfExtent = 1.35 * 1.55)
      const cakeR = 1.35;
      const cakeH = 0.58;
      const cakeBottomY = 0.026;
      const cakeRad = global.Radiosity.createRadiositySurface(
        registry, 'mat_rad_s1_cream', 'whippedCream', 1024, cakeR * 1.55,
        { color: 0xfffcf4, roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.92, envMapIntensity: 0.56 }
      );
      radiositySurfaces.push(cakeRad);

      const cakeMesh = new THREE.Mesh(global.Geometries.createRoundCakeGeometry(cakeR, cakeH), cakeRad.material);
      cakeMesh.position.y = cakeBottomY;
      cakeMesh.castShadow = true;
      cakeMesh.receiveShadow = true;
      dishWrap.add(cakeMesh);
      dishColliders.push({ mesh: cakeMesh, radSurface: cakeRad, originX: 0, originZ: 0 });

      decoratePatisserieCake(dishWrap, registry, cakeBottomY, cakeR, cakeH, 18, 24, true);

      const cakeTopY = centerDishY + cakeBottomY + cakeH;
      // 6 Strawberries with organic hand-placed radial/angular jitter (each receives unique shape 0..5 & ripeness 0..5!)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.25 + detJitter(i * 19 + 5) * 0.075;
        const rad = 0.86 + detJitter(i * 23 + 9) * 0.045;
        const rx = Math.cos(a) * rad;
        const rz = Math.sin(a) * rad;
        addTopping('strawberry', rx, cakeTopY, rz, -a + detJitter(i * 31) * 0.28, cakeRad, rx, rz);
      }
      // 2 Tempered Chocolate Plaques nestled on cream rosette pillows
      addTopping('chocolate', -0.35, cakeTopY, -0.22, 0.42, cakeRad, -0.35, -0.22);
      addTopping('chocolate',  0.35, cakeTopY,  0.24, -0.52, cakeRad,  0.35,  0.24);
      // 2 3-Layer Crispy Wafer Cookies nestled on cream rosette pillows
      addTopping('cookie',  0.33, cakeTopY, -0.32,  0.24, cakeRad,  0.33, -0.32);
      addTopping('cookie', -0.33, cakeTopY,  0.32, -0.32, cakeRad, -0.33,  0.32);

      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.25;
        plateRad.bakeBleedAtLocal(Math.cos(a) * 1.32, Math.sin(a) * 1.32, 'strawberry', 0.42, 0.35, true);
      }

      plateRad.commitUpload();
      cakeRad.commitUpload();
      archiveDishes.push(dishWrap);

    } else if (stageIndex === 1) {
      // STAGE 2: Wood-fired Pizza on Wooden Paddle (16 toppings)
      const dishWrap = new THREE.Group();
      dishWrap.position.set(0, centerDishY, 0);
      stageGroup.add(dishWrap);

      const paddle = global.Geometries.createPizzaPaddleMesh(registry, 1.92);
      paddle.position.y = 0.015;
      dishWrap.add(paddle);

      const paddleAO = registry.createContactDisc(2.12);
      paddleAO.position.y = 0.0020;
      dishWrap.add(paddleAO);

      const pizzaAO = registry.createContactDisc(1.76);
      pizzaAO.position.y = 0.118;
      dishWrap.add(pizzaAO);

      const crustRimGeo = new THREE.TorusGeometry(1.56, 0.16, 28, 56);
      crustRimGeo.rotateX(Math.PI / 2);
      const crustRim = new THREE.Mesh(crustRimGeo, registry.get('mat_pizza_crust'));
      crustRim.position.y = 0.215;
      crustRim.castShadow = true;
      crustRim.receiveShadow = true;
      dishWrap.add(crustRim);

      const sauceRimGeo = new THREE.CylinderGeometry(1.48, 1.48, 0.02, 56);
      const sauceRim = new THREE.Mesh(sauceRimGeo, registry.get('mat_tomato_sauce'));
      sauceRim.position.y = 0.245;
      sauceRim.receiveShadow = true;
      dishWrap.add(sauceRim);

      const pizzaR = 1.44;
      const cheeseRad = global.Radiosity.createRadiositySurface(
        registry, 'mat_rad_s2_mozzarella', 'whippedCream', 1024, pizzaR * 1.55,
        { color: 0xfff5dc, roughness: 0.72, metalness: 0.0, normalScaleScalar: 0.58, envMapIntensity: 0.56 }
      );
      radiositySurfaces.push(cheeseRad);

      const pizzaBaseGeo = global.Geometries.createRoundCakeGeometry(pizzaR, 0.14);
      const pizzaBase = new THREE.Mesh(pizzaBaseGeo, cheeseRad.material);
      pizzaBase.position.y = 0.118;
      pizzaBase.castShadow = true;
      pizzaBase.receiveShadow = true;
      dishWrap.add(pizzaBase);
      dishColliders.push({ mesh: pizzaBase, radSurface: cheeseRad, originX: 0, originZ: 0 });
      dishColliders.push({ mesh: paddle, radSurface: cheeseRad, originX: 0, originZ: 0 });

      const topY = centerDishY + 0.258;
      const layout = [
        { k: 'salami', r: 1.06, a: 0.0 },
        { k: 'tomato', r: 1.06, a: 0.63 },
        { k: 'salami', r: 1.06, a: 1.26 },
        { k: 'basil',  r: 1.03, a: 1.88 },
        { k: 'salami', r: 1.06, a: 2.51 },
        { k: 'tomato', r: 1.06, a: 3.14 },
        { k: 'salami', r: 1.06, a: 3.77 },
        { k: 'mushroom', r: 1.03, a: 4.40 },
        { k: 'salami', r: 1.06, a: 5.03 },
        { k: 'tomato', r: 1.06, a: 5.65 },
        { k: 'shrimp',   r: 0.50, a: 0.30 },
        { k: 'basil',    r: 0.52, a: 1.35 },
        { k: 'tomato',   r: 0.48, a: 2.40 },
        { k: 'shrimp',   r: 0.50, a: 3.45 },
        { k: 'mushroom', r: 0.52, a: 4.50 },
        { k: 'basil',    r: 0.48, a: 5.55 }
      ];
      for (let i = 0; i < layout.length; i++) {
        const it = layout[i];
        const aJit = it.a + detJitter(i * 17 + 3) * 0.05;
        const rJit = it.r + detJitter(i * 29 + 7) * 0.03;
        const rx = Math.cos(aJit) * rJit;
        const rz = Math.sin(aJit) * rJit;
        addTopping(it.k, rx, topY, rz, aJit + 0.5, cheeseRad, rx, rz);
      }
      cheeseRad.commitUpload();
      archiveDishes.push(dishWrap);

    } else if (stageIndex === 2) {
      // STAGE 3: Giant Fruit Parfait Glass (24 toppings across 3D vertical tiers)
      const dishWrap = new THREE.Group();
      dishWrap.position.set(0, centerDishY, 0);
      stageGroup.add(dishWrap);

      const saucerRad = global.Radiosity.createRadiositySurface(
        registry, 'mat_rad_s3_saucer', 'porcelain', 512, 1.35,
        { roughness: 1.0, metalness: 0.0, clearcoat: 0.92, clearcoatRoughness: 0.07, envMapIntensity: 0.90 }
      );
      radiositySurfaces.push(saucerRad);

      const underPlate = new THREE.Mesh(global.Geometries.createPorcelainPlateGeometry(1.35, 0.14), saucerRad.material);
      underPlate.castShadow = true;
      underPlate.receiveShadow = true;
      dishWrap.add(underPlate);
      dishColliders.push({ mesh: underPlate, radSurface: saucerRad, originX: 0, originZ: 0 });

      const plateAO = registry.createContactDisc(1.52);
      plateAO.position.y = 0.0020;
      dishWrap.add(plateAO);

      const glassFootAO = registry.createContactDisc(0.76);
      glassFootAO.position.y = 0.024;
      dishWrap.add(glassFootAO);

      const creamRad = global.Radiosity.createRadiositySurface(
        registry, 'mat_rad_s3_cream', 'whippedCream', 512, 1.05,
        { color: 0xfffcf4, roughness: 1.0, metalness: 0.0, normalScaleScalar: 0.88, envMapIntensity: 0.56 }
      );
      radiositySurfaces.push(creamRad);

      const coreLower = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.34, 1.12, 36), registry.get('mat_sponge_cake'));
      coreLower.position.y = 1.30;
      dishWrap.add(coreLower);

      const berryLayer = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.68, 0.24, 36), registry.get('mat_tomato_sauce'));
      berryLayer.position.y = 1.78;
      dishWrap.add(berryLayer);

      const creamDomeLower = new THREE.Mesh(new THREE.SphereGeometry(0.84, 36, 28), creamRad.material);
      creamDomeLower.position.y = 1.98;
      creamDomeLower.scale.set(1.0, 0.62, 1.0);
      creamDomeLower.castShadow = true;
      creamDomeLower.receiveShadow = true;
      dishWrap.add(creamDomeLower);
      dishColliders.push({ mesh: creamDomeLower, radSurface: creamRad, originX: 0, originZ: 0 });

      const creamDomeUpper = new THREE.Mesh(new THREE.SphereGeometry(0.56, 36, 28), creamRad.material);
      creamDomeUpper.position.y = 2.48;
      creamDomeUpper.scale.set(1.0, 0.85, 1.0);
      creamDomeUpper.castShadow = true;
      creamDomeUpper.receiveShadow = true;
      dishWrap.add(creamDomeUpper);
      dishColliders.push({ mesh: creamDomeUpper, radSurface: creamRad, originX: 0, originZ: 0 });

      const glassMesh = new THREE.Mesh(global.Geometries.createParfaitGlassGeometry(), registry.get('mat_parfait_glass'));
      glassMesh.position.y = 0.022;
      glassMesh.renderOrder = 3;
      dishWrap.add(glassMesh);

      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.15;
        const rx = Math.cos(a) * 0.82;
        const rz = Math.sin(a) * 0.82;
        addTopping('melon', rx, centerDishY + 2.12, rz, -a + Math.PI / 2, creamRad, rx, rz);

        const a2 = a + Math.PI / 5;
        const bx = Math.cos(a2) * 0.78;
        const bz = Math.sin(a2) * 0.78;
        addTopping('banana', bx, centerDishY + 2.06, bz, -a2, creamRad, bx, bz);
      }
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const ix = Math.cos(a) * 0.50;
        const iz = Math.sin(a) * 0.50;
        addTopping('icecream', ix, centerDishY + 2.34, iz, a, creamRad, ix, iz);

        const a2 = a + Math.PI / 4;
        const mx = Math.cos(a2) * 0.58;
        const mz = Math.sin(a2) * 0.58;
        addTopping('macaron', mx, centerDishY + 2.30, mz, a2, creamRad, mx, mz);
      }
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const cx = Math.cos(a) * 0.30;
        const cz = Math.sin(a) * 0.30;
        addTopping('cherry', cx, centerDishY + 2.66, cz, a, creamRad, cx, cz);
      }
      addTopping('cherry', 0.0, centerDishY + 2.86, 0.0, 0.0, creamRad, 0.0, 0.0);

      saucerRad.commitUpload();
      creamRad.commitUpload();
      archiveDishes.push(dishWrap);

    } else {
      // STAGE 4: Entire Patisserie Shop Finale (44 toppings across 7 desserts on 3 tables + 2-tier back showcase!)
      const sideTableGeo = global.Geometries.createRoundCakeGeometry(1.48, 0.14);
      const legGeo = new THREE.CylinderGeometry(0.11, 0.15, tableTopY, 24);
      const footGeo = new THREE.CylinderGeometry(0.62, 0.68, 0.08, 32);

      function buildBistroTable(tx, tz) {
        const tGrp = new THREE.Group();
        tGrp.position.set(tx, 0, tz);
        const top = new THREE.Mesh(sideTableGeo, registry.get('mat_wainscot_wood'));
        top.position.y = tableTopY - 0.12;
        top.castShadow = true;
        top.receiveShadow = true;
        tGrp.add(top);

        const cloth = new THREE.Mesh(new THREE.CylinderGeometry(1.34, 1.38, 0.03, 36), registry.get('mat_linen_cloth'));
        cloth.position.y = tableTopY - 0.01;
        cloth.receiveShadow = true;
        tGrp.add(cloth);

        const leg = new THREE.Mesh(legGeo, registry.get('mat_wainscot_wood'));
        leg.position.y = tableTopY * 0.5 - 0.06;
        leg.castShadow = true;
        tGrp.add(leg);

        const foot = new THREE.Mesh(footGeo, registry.get('mat_silver_metal'));
        foot.position.y = 0.04;
        tGrp.add(foot);

        const ao = registry.createContactDisc(1.16);
        ao.position.y = 0.003;
        tGrp.add(ao);
        stageGroup.add(tGrp);
        dishColliders.push({ mesh: cloth, radSurface: null, originX: tx, originZ: tz });
      }

      buildBistroTable(-4.95, -0.45);
      buildBistroTable( 5.25, -0.55);

      const showcaseGrp = new THREE.Group();
      showcaseGrp.position.set(0.15, 0, -3.25);
      const counterBody = new THREE.Mesh(
        global.Geometries.createBeveledBlock(6.2, tableTopY + 0.35, 1.42, 0.08, 8, { scaleU: 1 / 2.6, scaleV: 1 / 1.3 }),
        registry.get('mat_wainscot_wood')
      );
      counterBody.position.y = (tableTopY + 0.35) * 0.5;
      counterBody.castShadow = true;
      counterBody.receiveShadow = true;
      showcaseGrp.add(counterBody);

      const showcaseAO = registry.createRectContactPlane(6.5, 1.75, 0.88);
      showcaseAO.position.y = 0.003;
      showcaseGrp.add(showcaseAO);

      const marbleTop = new THREE.Mesh(
        global.Geometries.createBeveledBlock(6.3, 0.08, 1.48, 0.03, 6, { scaleU: 1 / 2.5, scaleV: 1 / 1.5 }),
        registry.get('mat_porcelain_plate')
      );
      marbleTop.position.y = tableTopY + 0.38;
      marbleTop.receiveShadow = true;
      showcaseGrp.add(marbleTop);

      const pillarGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.68, 20);
      [-2.4, 0, 2.4].forEach(function (px) {
        const pil = new THREE.Mesh(pillarGeo, registry.get('mat_gold_bell'));
        pil.position.set(px, tableTopY + 0.74, 0.0);
        showcaseGrp.add(pil);
      });
      const upperShelf = new THREE.Mesh(
        global.Geometries.createBeveledBlock(5.6, 0.06, 1.08, 0.02, 6),
        registry.get('mat_parfait_glass')
      );
      upperShelf.position.y = tableTopY + 1.08;
      showcaseGrp.add(upperShelf);

      stageGroup.add(showcaseGrp);
      dishColliders.push({ mesh: marbleTop, radSurface: null, originX: 0.15, originZ: -3.25 });
      dishColliders.push({ mesh: upperShelf, radSurface: null, originX: 0.15, originZ: -3.25 });

      function addShopCake(idSuffix, cx, cy, cz, cakeR, cakeH, baseKind, toppingSpecs) {
        const wrap = new THREE.Group();
        wrap.position.set(cx, cy, cz);
        stageGroup.add(wrap);

        const isCream = (baseKind !== 'sponge');
        const radSurf = global.Radiosity.createRadiositySurface(
          registry, 'mat_rad_s4_' + idSuffix, isCream ? 'whippedCream' : 'spongePastry',
          512, cakeR * 1.55,
          {
            color: isCream ? 0xfffcf4 : 0xffffff,
            roughness: 1.0,
            metalness: 0.0,
            normalScaleScalar: isCream ? 0.92 : 0.85
          }
        );
        radiositySurfaces.push(radSurf);

        const plateH = 0.11;
        const plate = new THREE.Mesh(global.Geometries.createPorcelainPlateGeometry(cakeR * 1.30, plateH), registry.get('mat_porcelain_plate'));
        plate.castShadow = true;
        plate.receiveShadow = true;
        wrap.add(plate);

        const plateAO = registry.createContactDisc(cakeR * 1.42);
        plateAO.position.y = 0.0025;
        wrap.add(plateAO);

        const cakeBottomY = 0.016;
        const cakeAO = registry.createContactDisc(cakeR * 1.15);
        cakeAO.position.y = 0.018;
        wrap.add(cakeAO);

        const cake = new THREE.Mesh(global.Geometries.createRoundCakeGeometry(cakeR, cakeH), radSurf.material);
        cake.position.y = cakeBottomY;
        cake.castShadow = true;
        cake.receiveShadow = true;
        wrap.add(cake);

        if (isCream) {
          decoratePatisserieCake(wrap, registry, cakeBottomY, cakeR, cakeH, 12, 16, cakeR >= 0.78);
        }

        dishColliders.push({ mesh: cake, radSurface: radSurf, originX: cx, originZ: cz });
        dishColliders.push({ mesh: plate, radSurface: radSurf, originX: cx, originZ: cz });

        const topY = cy + cakeBottomY + cakeH;
        for (let i = 0; i < toppingSpecs.length; i++) {
          const sp = toppingSpecs[i];
          addTopping(sp.k, cx + sp.dx, topY, cz + sp.dz, sp.rot || 0, radSurf, sp.dx, sp.dz);
        }
        radSurf.commitUpload();
      }

      const ringSpecs = function (count, radius, kinds) {
        const arr = [];
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + detJitter(i * 11) * 0.05;
          const rJ = radius + detJitter(i * 17) * 0.022;
          arr.push({
            k: kinds[i % kinds.length],
            dx: Math.cos(a) * rJ,
            dz: Math.sin(a) * rJ,
            rot: -a
          });
        }
        return arr;
      };

      const centerSpecs = ringSpecs(6, 0.70, ['strawberry', 'macaron', 'strawberry']).concat([
        { k: 'chocolate', dx: -0.22, dz: 0.0, rot: 0.3 },
        { k: 'cherry',    dx:  0.22, dz: 0.0, rot: -0.3 }
      ]);
      addShopCake('center', -0.20, centerDishY, 0.06, 1.02, 0.48, 'cream', centerSpecs);

      addShopCake('leftA', -5.30, tableTopY, 0.12, 0.68, 0.32, 'sponge', ringSpecs(6, 0.44, ['strawberry', 'cookie']));
      addShopCake('leftB', -4.52, tableTopY, -1.00, 0.66, 0.36, 'cream', ringSpecs(6, 0.42, ['melon', 'macaron']));

      addShopCake('rightA', 4.88, tableTopY, 0.05, 0.68, 0.36, 'cream', ringSpecs(6, 0.44, ['chocolate', 'cherry']));
      addShopCake('rightB', 5.62, tableTopY, -1.08, 0.66, 0.34, 'sponge', ringSpecs(6, 0.42, ['icecream', 'banana']));

      addShopCake('showLow', -1.45, tableTopY + 0.42, -3.22, 0.80, 0.38, 'cream', ringSpecs(6, 0.50, ['strawberry', 'chocolate', 'cookie']));
      addShopCake('showHigh', 1.75, tableTopY + 1.11, -3.26, 0.80, 0.38, 'cream', ringSpecs(6, 0.50, ['cherry', 'macaron', 'melon']));
    }

    return {
      def: def,
      stageGroup: stageGroup,
      dishColliders: dishColliders,
      radiositySurfaces: radiositySurfaces,
      toppings: toppings,
      archiveDishes: archiveDishes
    };
  }

  global.Stages = {
    STAGE_DEFS: STAGE_DEFS,
    buildStageContent: buildStageContent
  };
})(window);
