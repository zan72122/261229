// src/stages.js
// Exact 4-stage progression matching the core specification counts:
// Stage 1: Shortcake (10 toppings: 6 strawberries, 2 chocolates, 2 cookies) - cream & sponge bridge
// Stage 2: Wood-fired Pizza (16 toppings: 5 salami, 4 tomatoes, 3 basil, 2 mushrooms, 2 shrimp) - mozzarella bridge
// Stage 3: Giant Fruit Parfait (24 toppings: 5 melon, 6 cherries, 5 bananas, 4 macarons, 4 ice cream scoops) - custard & syrup 3D bridge
// Stage 4: Patisserie Shop Finale (44 toppings >= 40 across 7 desserts on 3 tables + 2-tier showcase) - aerial long-span cream & sponge bridges
(function (global) {
  'use strict';

  const STAGE_DEFS = [
    {
      id: 'stage_1_shortcake',
      bridgeStyle: 'cream',
      bridgePigment: 'bridgeCream',
      totalToppings: 10,
      cameraPreset: { radius: 6.3, phi: 0.68, theta: 0.0, target: [0.20, 0.85, 0.15] },
      friendZ: -2.15,
      clocheRadius: 1.72,
      worldSnapRadius: 0.56,
      screenSnapPx: 46
    },
    {
      id: 'stage_2_pizza',
      bridgeStyle: 'cheese',
      bridgePigment: 'bridgeCheese',
      totalToppings: 16,
      cameraPreset: { radius: 6.6, phi: 0.64, theta: 0.0, target: [0.20, 0.80, 0.15] },
      friendZ: -2.20,
      clocheRadius: 1.96,
      worldSnapRadius: 0.54,
      screenSnapPx: 45
    },
    {
      id: 'stage_3_parfait',
      bridgeStyle: 'custard',
      bridgePigment: 'bridgeCustard',
      totalToppings: 24,
      cameraPreset: { radius: 7.2, phi: 0.78, theta: 0.0, target: [0.20, 1.45, 0.10] },
      friendZ: -2.30,
      clocheRadius: 1.65,
      worldSnapRadius: 0.62,
      screenSnapPx: 48
    },
    {
      id: 'stage_4_patisserie_shop',
      bridgeStyle: 'cream',
      bridgePigment: 'bridgeCream',
      totalToppings: 44,
      cameraPreset: { radius: 13.4, phi: 0.72, theta: 0.0, target: [0.30, 1.20, -1.05] },
      friendZ: -4.68,
      clocheRadius: 2.15,
      worldSnapRadius: 0.92,
      screenSnapPx: 54
    }
  ];

  // Builds Stage 1..4 3D dishes, collider surfaces, radiosity canvases, and exact topping placements
  function buildStageContent(stageIndex, registry, tableTopY) {
    const def = STAGE_DEFS[stageIndex];
    const stageGroup = new THREE.Group();
    const dishColliders = [];
    const radiositySurfaces = [];
    const toppings = [];
    const archiveDishes = []; // Dish groups that remain bare with radiosity stains after clearing!

    function addTopping(kind, worldX, worldY, worldZ, rotY, hostRadSurface, localRx, localRz) {
      const idx = toppings.length;
      const built = global.Geometries.createToppingMesh(registry, kind, idx);
      built.group.position.set(worldX, worldY, worldZ);
      if (rotY) built.group.rotation.y = rotY;
      stageGroup.add(built.group);

      // Bake initial 3-stage Radiosity color bleed from adjacent strawberry/chocolate/topping onto white cream/plate!
      if (hostRadSurface) {
        hostRadSurface.bakeBleedAtLocal(localRx, localRz, built.pigmentKey, 0.48, 1.0, true);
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
        state: 'ON_DISH',      // 'ON_DISH' | 'LINKED_ON_DISH' | 'LIFTING' | 'STACKED_ON_SAUCER'
        bounceY: 0,
        bounceVel: 0,
        shimmerPhase: 0
      });
    }

    if (stageIndex === 0) {
      // STAGE 1: Shortcake on Porcelain Plate (10 toppings: 6 strawberries, 2 chocolates, 2 cookies)
      const dishWrap = new THREE.Group();
      dishWrap.position.set(0, tableTopY, 0);
      stageGroup.add(dishWrap);

      const plateRad = global.Radiosity.createRadiositySurface(
        registry, 'mat_rad_s1_plate', 'porcelain', 1024, 1.85,
        { roughness: 0.18, metalness: 0.05, bumpScale: 0.008, envMapIntensity: 1.15 }
      );
      radiositySurfaces.push(plateRad);

      const plateMesh = new THREE.Mesh(global.Geometries.createPorcelainPlateGeometry(1.85, 0.18), plateRad.material);
      plateMesh.castShadow = true;
      plateMesh.receiveShadow = true;
      dishWrap.add(plateMesh);
      dishColliders.push({ mesh: plateMesh, radSurface: plateRad, originX: 0, originZ: 0 });

      const plateAO = registry.createContactDisc(2.05);
      plateAO.position.y = 0.005;
      dishWrap.add(plateAO);

      // Whipped-cream shortcake cylinder with subtle golden sponge band
      const cakeRad = global.Radiosity.createRadiositySurface(
        registry, 'mat_rad_s1_cream', 'whippedCream', 1024, 1.35,
        { roughness: 0.52, metalness: 0.01, bumpScale: 0.022 }
      );
      radiositySurfaces.push(cakeRad);

      const cakeMesh = new THREE.Mesh(global.Geometries.createRoundCakeGeometry(1.35, 0.58), cakeRad.material);
      cakeMesh.position.y = 0.08;
      cakeMesh.castShadow = true;
      cakeMesh.receiveShadow = true;
      dishWrap.add(cakeMesh);
      dishColliders.push({ mesh: cakeMesh, radSurface: cakeRad, originX: 0, originZ: 0 });

      const spongeBandGeo = new THREE.CylinderGeometry(1.362, 1.362, 0.11, 40, 1, true);
      const spongeBand = new THREE.Mesh(spongeBandGeo, registry.get('mat_sponge_cake'));
      spongeBand.position.y = 0.34;
      dishWrap.add(spongeBand);

      const cakeTopY = tableTopY + 0.66;
      // 6 Strawberries in an outer crown
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.25;
        const rx = Math.cos(a) * 0.92;
        const rz = Math.sin(a) * 0.92;
        addTopping('strawberry', rx, cakeTopY, rz, -a, cakeRad, rx, rz);
      }
      // 2 Tempered Chocolate Plaques
      addTopping('chocolate', -0.34, cakeTopY, -0.22, 0.4, cakeRad, -0.34, -0.22);
      addTopping('chocolate', 0.34, cakeTopY, 0.24, -0.5, cakeRad, 0.34, 0.24);
      // 2 Scalloped Butter Cookies
      addTopping('cookie', 0.32, cakeTopY, -0.32, 0.2, cakeRad, 0.32, -0.32);
      addTopping('cookie', -0.32, cakeTopY, 0.32, -0.3, cakeRad, -0.32, 0.32);

      plateRad.commitUpload();
      cakeRad.commitUpload();
      archiveDishes.push(dishWrap);

    } else if (stageIndex === 1) {
      // STAGE 2: Wood-fired Pizza on Wooden Paddle (16 toppings: 5 salami, 4 tomatoes, 3 basil, 2 mushrooms, 2 shrimp)
      const dishWrap = new THREE.Group();
      dishWrap.position.set(0, tableTopY, 0);
      stageGroup.add(dishWrap);

      const paddle = global.Geometries.createPizzaPaddleMesh(registry, 1.92);
      paddle.position.y = 0.02;
      dishWrap.add(paddle);
      const paddleAO = registry.createContactDisc(2.12);
      paddleAO.position.y = 0.005;
      dishWrap.add(paddleAO);

      // Toasted Crust Rim + Radiosity-baked White Mozzarella Cheese Base
      const crustRimGeo = new THREE.TorusGeometry(1.56, 0.16, 24, 44);
      crustRimGeo.rotateX(Math.PI / 2);
      const crustRim = new THREE.Mesh(crustRimGeo, registry.get('mat_pizza_crust'));
      crustRim.position.y = 0.22;
      crustRim.castShadow = true;
      crustRim.receiveShadow = true;
      dishWrap.add(crustRim);

      const cheeseRad = global.Radiosity.createRadiositySurface(
        registry, 'mat_rad_s2_mozzarella', 'whippedCream', 1024, 1.56,
        { color: 0xfff5dc, roughness: 0.36, metalness: 0.02, bumpScale: 0.020 }
      );
      radiositySurfaces.push(cheeseRad);

      const pizzaBaseGeo = global.Geometries.createRoundCakeGeometry(1.52, 0.14);
      const pizzaBase = new THREE.Mesh(pizzaBaseGeo, cheeseRad.material);
      pizzaBase.position.y = 0.12;
      pizzaBase.receiveShadow = true;
      dishWrap.add(pizzaBase);
      dishColliders.push({ mesh: pizzaBase, radSurface: cheeseRad, originX: 0, originZ: 0 });
      dishColliders.push({ mesh: paddle, radSurface: cheeseRad, originX: 0, originZ: 0 });

      const topY = tableTopY + 0.26;
      const layout = [
        // Outer ring (10 items)
        { k: 'salami', r: 1.08, a: 0.0 },
        { k: 'tomato', r: 1.08, a: 0.63 },
        { k: 'salami', r: 1.08, a: 1.26 },
        { k: 'basil', r: 1.05, a: 1.88 },
        { k: 'salami', r: 1.08, a: 2.51 },
        { k: 'tomato', r: 1.08, a: 3.14 },
        { k: 'salami', r: 1.08, a: 3.77 },
        { k: 'mushroom', r: 1.05, a: 4.40 },
        { k: 'salami', r: 1.08, a: 5.03 },
        { k: 'tomato', r: 1.08, a: 5.65 },
        // Inner ring (6 items) -> Total = 16!
        { k: 'shrimp', r: 0.50, a: 0.3 },
        { k: 'basil', r: 0.52, a: 1.35 },
        { k: 'tomato', r: 0.48, a: 2.4 },
        { k: 'shrimp', r: 0.50, a: 3.45 },
        { k: 'mushroom', r: 0.52, a: 4.5 },
        { k: 'basil', r: 0.48, a: 5.55 }
      ];
      for (let i = 0; i < layout.length; i++) {
        const it = layout[i];
        const rx = Math.cos(it.a) * it.r;
        const rz = Math.sin(it.a) * it.r;
        addTopping(it.k, rx, topY, rz, it.a + 0.5, cheeseRad, rx, rz);
      }
      cheeseRad.commitUpload();
      archiveDishes.push(dishWrap);

    } else if (stageIndex === 2) {
      // STAGE 3: Giant Fruit Parfait Glass (24 toppings across 3D vertical tiers!)
      // 5 melon, 6 cherries, 5 bananas, 4 macarons, 4 ice cream scoops = 24
      const dishWrap = new THREE.Group();
      dishWrap.position.set(0, tableTopY, 0);
      stageGroup.add(dishWrap);

      const saucerRad = global.Radiosity.createRadiositySurface(
        registry, 'mat_rad_s3_saucer', 'porcelain', 512, 1.35,
        { roughness: 0.18, metalness: 0.05, bumpScale: 0.008 }
      );
      radiositySurfaces.push(saucerRad);

      const underPlate = new THREE.Mesh(global.Geometries.createPorcelainPlateGeometry(1.35, 0.14), saucerRad.material);
      underPlate.castShadow = true;
      underPlate.receiveShadow = true;
      dishWrap.add(underPlate);
      dishColliders.push({ mesh: underPlate, radSurface: saucerRad, originX: 0, originZ: 0 });

      const glassAO = registry.createContactDisc(1.52);
      glassAO.position.y = 0.005;
      dishWrap.add(glassAO);

      // Inner layered parfait sponge & berry compote core + 3D cream spire (acts as 3D raycast collider!)
      const creamRad = global.Radiosity.createRadiositySurface(
        registry, 'mat_rad_s3_cream', 'whippedCream', 512, 1.05,
        { roughness: 0.50, metalness: 0.01, bumpScale: 0.022 }
      );
      radiositySurfaces.push(creamRad);

      const coreLower = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.34, 1.12, 32), registry.get('mat_sponge_cake'));
      coreLower.position.y = 1.36;
      dishWrap.add(coreLower);

      const creamDomeLower = new THREE.Mesh(new THREE.SphereGeometry(0.84, 32, 24), creamRad.material);
      creamDomeLower.position.y = 2.02;
      creamDomeLower.scale.set(1.0, 0.62, 1.0);
      creamDomeLower.receiveShadow = true;
      dishWrap.add(creamDomeLower);
      dishColliders.push({ mesh: creamDomeLower, radSurface: creamRad, originX: 0, originZ: 0 });

      const creamDomeUpper = new THREE.Mesh(new THREE.SphereGeometry(0.56, 32, 24), creamRad.material);
      creamDomeUpper.position.y = 2.52;
      creamDomeUpper.scale.set(1.0, 0.85, 1.0);
      creamDomeUpper.receiveShadow = true;
      dishWrap.add(creamDomeUpper);
      dishColliders.push({ mesh: creamDomeUpper, radSurface: creamRad, originX: 0, originZ: 0 });

      // Translucent fluted parfait glass around the core
      const glassMesh = new THREE.Mesh(global.Geometries.createParfaitGlassGeometry(), registry.get('mat_parfait_glass'));
      glassMesh.position.y = 0.08;
      glassMesh.renderOrder = 3;
      dishWrap.add(glassMesh);

      // Tier 1: Rim Crown (5 Melon Wedges + 5 Banana Slices = 10)
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.15;
        const rx = Math.cos(a) * 0.82;
        const rz = Math.sin(a) * 0.82;
        addTopping('melon', rx, tableTopY + 2.16, rz, -a + Math.PI / 2, creamRad, rx, rz);

        const a2 = a + Math.PI / 5;
        const bx = Math.cos(a2) * 0.78;
        const bz = Math.sin(a2) * 0.78;
        addTopping('banana', bx, tableTopY + 2.10, bz, -a2, creamRad, bx, bz);
      }
      // Tier 2: Mid Tier (4 Ice Cream Scoops + 4 Macarons = 8)
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const ix = Math.cos(a) * 0.50;
        const iz = Math.sin(a) * 0.50;
        addTopping('icecream', ix, tableTopY + 2.38, iz, a, creamRad, ix, iz);

        const a2 = a + Math.PI / 4;
        const mx = Math.cos(a2) * 0.58;
        const mz = Math.sin(a2) * 0.58;
        addTopping('macaron', mx, tableTopY + 2.34, mz, a2, creamRad, mx, mz);
      }
      // Tier 3: Upper Spire & Summit Crown (6 Glossy Cherries = 6) -> 10 + 8 + 6 = 24!
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const cx = Math.cos(a) * 0.30;
        const cz = Math.sin(a) * 0.30;
        addTopping('cherry', cx, tableTopY + 2.78, cz, a, creamRad, cx, cz);
      }
      addTopping('cherry', 0.0, tableTopY + 3.04, 0.0, 0.0, creamRad, 0.0, 0.0);

      saucerRad.commitUpload();
      creamRad.commitUpload();
      archiveDishes.push(dishWrap);

    } else {
      // STAGE 4: Entire Patisserie Shop Finale (44 toppings >= 40 across 7 desserts on 3 non-overlapping tables + back showcase!)
      // Main Hero Table spans x in [-3.45, +4.15], z in [-1.60, +2.00]
      const sideTableGeo = global.Geometries.createRoundCakeGeometry(1.48, 0.14);
      const legGeo = new THREE.CylinderGeometry(0.11, 0.15, tableTopY, 24);
      const footGeo = new THREE.CylinderGeometry(0.62, 0.68, 0.08, 28);

      function buildBistroTable(tx, tz) {
        const tGrp = new THREE.Group();
        tGrp.position.set(tx, 0, tz);
        const top = new THREE.Mesh(sideTableGeo, registry.get('mat_oak_table'));
        top.position.y = tableTopY - 0.12;
        top.castShadow = true;
        top.receiveShadow = true;
        tGrp.add(top);

        const cloth = new THREE.Mesh(new THREE.CylinderGeometry(1.34, 1.38, 0.03, 32), registry.get('mat_linen_cloth'));
        cloth.position.y = tableTopY - 0.01;
        cloth.receiveShadow = true;
        tGrp.add(cloth);

        const leg = new THREE.Mesh(legGeo, registry.get('mat_oak_table'));
        leg.position.y = tableTopY * 0.5 - 0.06;
        leg.castShadow = true;
        tGrp.add(leg);

        const foot = new THREE.Mesh(footGeo, registry.get('mat_silver_metal'));
        foot.position.y = 0.04;
        tGrp.add(foot);

        const ao = registry.createContactDisc(1.05);
        ao.position.y = 0.006;
        tGrp.add(ao);
        stageGroup.add(tGrp);
        dishColliders.push({ mesh: cloth, radSurface: null, originX: tx, originZ: tz });
      }

      // Cleanly separated Left & Right Bistro Tables
      buildBistroTable(-5.30, -0.45);
      buildBistroTable(5.90, -0.55);

      // Open Patisserie Display Counter Showcase in back (z = -3.35, clear walkway behind z = -1.60 main table)
      const showcaseGrp = new THREE.Group();
      showcaseGrp.position.set(0.30, 0, -3.35);
      const counterBody = new THREE.Mesh(
        global.Geometries.createBeveledBlock(6.4, tableTopY + 0.35, 1.48, 0.08, 8),
        registry.get('mat_oak_table')
      );
      counterBody.position.y = (tableTopY + 0.35) * 0.5;
      counterBody.castShadow = true;
      counterBody.receiveShadow = true;
      showcaseGrp.add(counterBody);

      const marbleTop = new THREE.Mesh(
        global.Geometries.createBeveledBlock(6.5, 0.08, 1.54, 0.03, 6),
        registry.get('mat_porcelain_plate')
      );
      marbleTop.position.y = tableTopY + 0.38;
      marbleTop.receiveShadow = true;
      showcaseGrp.add(marbleTop);

      // Elevated upper glass pastry shelf
      const pillarGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.68, 20);
      [-2.5, 0, 2.5].forEach(function (px) {
        const pil = new THREE.Mesh(pillarGeo, registry.get('mat_gold_bell'));
        pil.position.set(px, tableTopY + 0.74, 0.0);
        showcaseGrp.add(pil);
      });
      const upperShelf = new THREE.Mesh(
        global.Geometries.createBeveledBlock(5.8, 0.06, 1.12, 0.02, 6),
        registry.get('mat_parfait_glass')
      );
      upperShelf.position.y = tableTopY + 1.08;
      showcaseGrp.add(upperShelf);

      stageGroup.add(showcaseGrp);
      dishColliders.push({ mesh: marbleTop, radSurface: null, originX: 0.30, originZ: -3.35 });
      dishColliders.push({ mesh: upperShelf, radSurface: null, originX: 0.30, originZ: -3.35 });

      // Spawn 7 patisserie desserts across the 3 tables & 2-tier showcase (total = 44 toppings!)
      function addShopCake(idSuffix, cx, cy, cz, cakeR, cakeH, baseKind, toppingSpecs) {
        const wrap = new THREE.Group();
        wrap.position.set(cx, cy, cz);
        stageGroup.add(wrap);

        const radSurf = global.Radiosity.createRadiositySurface(
          registry, 'mat_rad_s4_' + idSuffix, baseKind === 'sponge' ? 'spongePastry' : 'whippedCream',
          512, cakeR * 1.35,
          { roughness: 0.46, metalness: 0.01, bumpScale: 0.020 }
        );
        radiositySurfaces.push(radSurf);

        const plate = new THREE.Mesh(global.Geometries.createPorcelainPlateGeometry(cakeR * 1.30, 0.11), registry.get('mat_porcelain_plate'));
        plate.castShadow = true;
        plate.receiveShadow = true;
        wrap.add(plate);

        const cake = new THREE.Mesh(global.Geometries.createRoundCakeGeometry(cakeR, cakeH), radSurf.material);
        cake.position.y = 0.06;
        cake.castShadow = true;
        cake.receiveShadow = true;
        wrap.add(cake);

        const ao = registry.createContactDisc(cakeR * 1.38);
        ao.position.y = 0.004;
        wrap.add(ao);

        dishColliders.push({ mesh: cake, radSurface: radSurf, originX: cx, originZ: cz });
        dishColliders.push({ mesh: plate, radSurface: radSurf, originX: cx, originZ: cz });

        const topY = cy + 0.06 + cakeH;
        for (let i = 0; i < toppingSpecs.length; i++) {
          const sp = toppingSpecs[i];
          addTopping(sp.k, cx + sp.dx, topY, cz + sp.dz, sp.rot || 0, radSurf, sp.dx, sp.dz);
        }
        radSurf.commitUpload();
      }

      const ringSpecs = function (count, radius, kinds) {
        const arr = [];
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2;
          arr.push({
            k: kinds[i % kinds.length],
            dx: Math.cos(a) * radius,
            dz: Math.sin(a) * radius,
            rot: -a
          });
        }
        return arr;
      };

      // 1. Main Table Center Grand Shortcake (8 toppings)
      const centerSpecs = ringSpecs(6, 0.72, ['strawberry', 'macaron', 'strawberry']).concat([
        { k: 'chocolate', dx: -0.22, dz: 0.0, rot: 0.3 },
        { k: 'cherry', dx: 0.22, dz: 0.0, rot: -0.3 }
      ]);
      addShopCake('center', -0.10, tableTopY, 0.12, 1.02, 0.48, 'cream', centerSpecs);

      // 2. Left Bistro Table Dessert A: Berry Tart (6 toppings)
      addShopCake('leftA', -5.65, tableTopY, 0.12, 0.68, 0.32, 'sponge', ringSpecs(6, 0.44, ['strawberry', 'cookie']));
      // 3. Left Bistro Table Dessert B: Melon & Macaron Gateau (6 toppings)
      addShopCake('leftB', -4.85, tableTopY, -1.02, 0.66, 0.36, 'cream', ringSpecs(6, 0.42, ['melon', 'macaron']));

      // 4. Right Bistro Table Dessert A: Chocolate & Cherry Torte (6 toppings)
      addShopCake('rightA', 5.50, tableTopY, 0.05, 0.68, 0.36, 'cream', ringSpecs(6, 0.44, ['chocolate', 'cherry']));
      // 5. Right Bistro Table Dessert B: Ice Cream & Banana Cake (6 toppings)
      addShopCake('rightB', 6.28, tableTopY, -1.10, 0.66, 0.34, 'sponge', ringSpecs(6, 0.42, ['icecream', 'banana']));

      // 6. Showcase Lower Marble Counter Cake (6 toppings)
      addShopCake('showLow', -1.45, tableTopY + 0.42, -3.30, 0.80, 0.38, 'cream', ringSpecs(6, 0.50, ['strawberry', 'chocolate', 'cookie']));
      // 7. Showcase Upper Glass Shelf Grand Cake (6 toppings) -> 8 + 6*6 = 44 toppings!
      addShopCake('showHigh', 1.85, tableTopY + 1.11, -3.35, 0.80, 0.38, 'cream', ringSpecs(6, 0.50, ['cherry', 'macaron', 'melon']));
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
