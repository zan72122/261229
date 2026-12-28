/* 3D Geometry & Material Builders: Beveled Architecture, Lathe Wooden Yuoke Tub, 3-Tier Rubber Ducks & InstancedMeshes */
(function () {
  'use strict';

  const NS = (window.YuokeApp = window.YuokeApp || {});

  // -------------------------------------------------------------------------
  // 1. Complete PBR Material Registry (Every material uses map + bumpMap + roughnessMap)
  // -------------------------------------------------------------------------
  function createMaterialRegistry(textures) {
    return {
      groundStone: new THREE.MeshStandardMaterial({
        map: textures.groundStone.map,
        bumpMap: textures.groundStone.bumpMap,
        bumpScale: 0.035,
        roughnessMap: textures.groundStone.roughnessMap,
        roughness: 0.56,
        metalness: 0.04
      }),
      bathMosaic: new THREE.MeshStandardMaterial({
        map: textures.bathMosaic.map,
        bumpMap: textures.bathMosaic.bumpMap,
        bumpScale: 0.022,
        roughnessMap: textures.bathMosaic.roughnessMap,
        roughness: 0.18,
        metalness: 0.06
      }),
      hinokiTub: new THREE.MeshStandardMaterial({
        map: textures.hinokiWood.map,
        bumpMap: textures.hinokiWood.bumpMap,
        bumpScale: 0.024,
        roughnessMap: textures.hinokiWood.roughnessMap,
        roughness: 0.42,
        metalness: 0.02,
        side: THREE.DoubleSide
      }),
      hinokiLedge: new THREE.MeshStandardMaterial({
        map: textures.hinokiWood.map,
        bumpMap: textures.hinokiWood.bumpMap,
        bumpScale: 0.028,
        roughnessMap: textures.hinokiWood.roughnessMap,
        roughness: 0.48,
        metalness: 0.03
      }),
      copperHoop: new THREE.MeshStandardMaterial({
        map: textures.copperMetal.map,
        bumpMap: textures.copperMetal.bumpMap,
        bumpScale: 0.015,
        roughnessMap: textures.copperMetal.roughnessMap,
        roughness: 0.24,
        metalness: 0.86
      }),
      brassCrown: new THREE.MeshStandardMaterial({
        map: textures.brassCrownMetal.map,
        bumpMap: textures.brassCrownMetal.bumpMap,
        bumpScale: 0.016,
        roughnessMap: textures.brassCrownMetal.roughnessMap,
        roughness: 0.20,
        metalness: 0.88
      }),
      bamboo: new THREE.MeshStandardMaterial({
        map: textures.bamboo.map,
        bumpMap: textures.bamboo.bumpMap,
        bumpScale: 0.024,
        roughnessMap: textures.bamboo.roughnessMap,
        roughness: 0.36,
        metalness: 0.03
      }),
      towelCloth: new THREE.MeshStandardMaterial({
        map: textures.wovenCloth.map,
        bumpMap: textures.wovenCloth.bumpMap,
        bumpScale: 0.032,
        roughnessMap: textures.wovenCloth.roughnessMap,
        roughness: 0.88,
        metalness: 0.0
      }),
      wallPlaster: new THREE.MeshStandardMaterial({
        map: textures.wallPlaster.map,
        bumpMap: textures.wallPlaster.bumpMap,
        bumpScale: 0.028,
        roughnessMap: textures.wallPlaster.roughnessMap,
        roughness: 0.72,
        metalness: 0.02
      }),
      duckBody: new THREE.MeshStandardMaterial({
        map: textures.duckYellowVinyl.map,
        bumpMap: textures.duckYellowVinyl.bumpMap,
        bumpScale: 0.012,
        roughnessMap: textures.duckYellowVinyl.roughnessMap,
        roughness: 0.34,
        metalness: 0.02
      }),
      duckBeak: new THREE.MeshStandardMaterial({
        map: textures.duckOrangeVinyl.map,
        bumpMap: textures.duckOrangeVinyl.bumpMap,
        bumpScale: 0.012,
        roughnessMap: textures.duckOrangeVinyl.roughnessMap,
        roughness: 0.30,
        metalness: 0.02
      }),
      duckEye: new THREE.MeshStandardMaterial({
        map: textures.duckEyeGloss.map,
        bumpMap: textures.duckEyeGloss.bumpMap,
        bumpScale: 0.006,
        roughnessMap: textures.duckEyeGloss.roughnessMap,
        roughness: 0.10,
        metalness: 0.08
      }),
      glassBead: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.glassBead.map,
        bumpMap: textures.glassBead.bumpMap,
        bumpScale: 0.010,
        roughnessMap: textures.glassBead.roughnessMap,
        roughness: 0.08,
        metalness: 0.14
      }),
      spoutStream: new THREE.MeshStandardMaterial({
        color: NS.oklchColor(0.84, 0.065, 202),
        map: textures.waterRipple.map,
        bumpMap: textures.waterRipple.bumpMap,
        bumpScale: 0.020,
        roughnessMap: textures.waterRipple.roughnessMap,
        roughness: 0.09,
        metalness: 0.12,
        transparent: true,
        opacity: 0.78
      }),
      tubInnerWater: new THREE.MeshStandardMaterial({
        color: NS.oklchColor(0.74, 0.08, 202),
        map: textures.waterRipple.map,
        bumpMap: textures.waterRipple.bumpMap,
        bumpScale: 0.016,
        roughnessMap: textures.waterRipple.roughnessMap,
        roughness: 0.10,
        metalness: 0.14,
        transparent: true,
        opacity: 0.74
      }),
      riverPebble: new THREE.MeshStandardMaterial({
        map: textures.riverPebble.map,
        bumpMap: textures.riverPebble.bumpMap,
        bumpScale: 0.020,
        roughnessMap: textures.riverPebble.roughnessMap,
        roughness: 0.42,
        metalness: 0.04
      }),
      contactShadow: new THREE.MeshBasicMaterial({
        map: textures.contactShadowTex,
        transparent: true,
        opacity: 0.75,
        depthWrite: false
      }),
      skyDome: new THREE.MeshBasicMaterial({
        map: textures.skyGradientTex,
        side: THREE.BackSide,
        fog: false
      })
    };
  }

  // -------------------------------------------------------------------------
  // 2. Smooth Beveled Rounded-Box Extrude Helper (Avoids raw sharp BoxGeometry)
  // -------------------------------------------------------------------------
  function createBeveledBoxGeometry(width, height, depth, radius, bevelSegs) {
    const r = Math.min(radius || 0.04, width * 0.35, height * 0.35, depth * 0.35);
    const segs = bevelSegs || 4;
    const hw = Math.max(0.005, width * 0.5 - r);
    const hh = Math.max(0.005, height * 0.5 - r);

    const shape = new THREE.Shape();
    shape.moveTo(-hw, -hh - r);
    shape.lineTo(hw, -hh - r);
    shape.absarc(hw, -hh, r, -Math.PI * 0.5, 0, false);
    shape.lineTo(hw + r, hh);
    shape.absarc(hw, hh, r, 0, Math.PI * 0.5, false);
    shape.lineTo(-hw, hh + r);
    shape.absarc(-hw, hh, r, Math.PI * 0.5, Math.PI, false);
    shape.lineTo(-hw - r, -hh);
    shape.absarc(-hw, -hh, r, Math.PI, Math.PI * 1.5, false);

    const extrudeDepth = Math.max(0.01, depth - r * 2);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: extrudeDepth,
      bevelEnabled: true,
      bevelSegments: segs,
      steps: 1,
      bevelSize: r,
      bevelThickness: r,
      curveSegments: 16
    });
    geo.center();

    // Normalize UVs smoothly so procedural textures wrap cleanly without stretching
    const pos = geo.attributes.position;
    const nor = geo.attributes.normal;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      const nx = Math.abs(nor.getX(i));
      const ny = Math.abs(nor.getY(i));
      const nz = Math.abs(nor.getZ(i));
      if (ny >= nx && ny >= nz) {
        uv.setXY(i, px * 0.5 + 0.5, pz * 0.5 + 0.5);
      } else if (nx >= nz) {
        uv.setXY(i, pz * 0.5 + 0.5, py * 0.5 + 0.5);
      } else {
        uv.setXY(i, px * 0.5 + 0.5, py * 0.5 + 0.5);
      }
    }
    uv.needsUpdate = true;
    return geo;
  }

  function createContactShadowMesh(materials, scaleX, scaleZ, opacity) {
    const geo = new THREE.PlaneGeometry(1, 1);
    const mat = opacity !== undefined
      ? materials.contactShadow.clone()
      : materials.contactShadow;
    if (opacity !== undefined) mat.opacity = opacity;
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI * 0.5;
    m.scale.set(scaleX, scaleZ, 1);
    m.renderOrder = 2;
    return m;
  }

  // -------------------------------------------------------------------------
  // 3. Hero Wooden Yuoke Tub (36-segment LatheGeometry + Brushed Copper Hoops)
  // -------------------------------------------------------------------------
  let cachedTubLatheGeo = null;
  function getTubLatheGeometry() {
    if (cachedTubLatheGeo) return cachedTubLatheGeo;
    // Cross-section profile from center bottom (r=0) -> recessed skirt -> tapered stave outer wall -> rounded rim -> inner wall -> inner floor
    const pts = [
      new THREE.Vector2(0.000, -0.140),
      new THREE.Vector2(0.385, -0.140),
      new THREE.Vector2(0.392, -0.178),
      new THREE.Vector2(0.422, -0.182),
      new THREE.Vector2(0.432, -0.175),
      new THREE.Vector2(0.452, -0.050),
      new THREE.Vector2(0.476,  0.132),
      new THREE.Vector2(0.478,  0.150),
      new THREE.Vector2(0.464,  0.164),
      new THREE.Vector2(0.442,  0.164),
      new THREE.Vector2(0.426,  0.148),
      new THREE.Vector2(0.405, -0.040),
      new THREE.Vector2(0.388, -0.128),
      new THREE.Vector2(0.000, -0.128)
    ];
    cachedTubLatheGeo = new THREE.LatheGeometry(pts, 36);
    cachedTubLatheGeo.computeVertexNormals();
    return cachedTubLatheGeo;
  }

  function createWoodenTubGroup(materials, includeInnerWater) {
    const group = new THREE.Group();

    const body = new THREE.Mesh(getTubLatheGeometry(), materials.hinokiTub);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Upper & lower traditional brushed copper hoops (銅タガ)
    const hoopLowerGeo = new THREE.TorusGeometry(0.446, 0.013, 16, 36);
    const hoopLower = new THREE.Mesh(hoopLowerGeo, materials.copperHoop);
    hoopLower.rotation.x = Math.PI * 0.5;
    hoopLower.position.y = -0.072;
    hoopLower.castShadow = true;
    hoopLower.receiveShadow = true;
    group.add(hoopLower);

    const hoopUpperGeo = new THREE.TorusGeometry(0.468, 0.013, 16, 36);
    const hoopUpper = new THREE.Mesh(hoopUpperGeo, materials.copperHoop);
    hoopUpper.rotation.x = Math.PI * 0.5;
    hoopUpper.position.y = 0.078;
    hoopUpper.castShadow = true;
    hoopUpper.receiveShadow = true;
    group.add(hoopUpper);

    if (includeInnerWater) {
      const discGeo = new THREE.CircleGeometry(0.412, 36);
      const innerWater = new THREE.Mesh(discGeo, materials.tubInnerWater.clone());
      innerWater.rotation.x = -Math.PI * 0.5;
      innerWater.position.y = -0.115;
      innerWater.visible = false;
      group.add(innerWater);
      group.userData.innerWaterMesh = innerWater;
    }

    // Cargo container attached directly inside tub local coordinates so collected beads & ducks tilt/bob with the tub
    const cargoRoot = new THREE.Group();
    group.add(cargoRoot);
    group.userData.cargoRoot = cargoRoot;

    return group;
  }

  // -------------------------------------------------------------------------
  // 4. Sculpted 3-Tier Rubber Ducks (LatheGeometry Body + 28-seg Head + Beveled Crown)
  // -------------------------------------------------------------------------
  let cachedDuckBodyGeo = null;
  function getDuckBodyGeometry() {
    if (cachedDuckBodyGeo) return cachedDuckBodyGeo;
    const pts = [
      new THREE.Vector2(0.000, -0.085),
      new THREE.Vector2(0.095, -0.082),
      new THREE.Vector2(0.145, -0.048),
      new THREE.Vector2(0.158,  0.005),
      new THREE.Vector2(0.136,  0.058),
      new THREE.Vector2(0.088,  0.088),
      new THREE.Vector2(0.000,  0.094)
    ];
    cachedDuckBodyGeo = new THREE.LatheGeometry(pts, 32);
    cachedDuckBodyGeo.scale(1.0, 1.0, 1.24);
    cachedDuckBodyGeo.computeVertexNormals();
    return cachedDuckBodyGeo;
  }

  function createRubberDuckMesh(materials, tier) {
    // tier 0: Small (scale 0.66, mass 1.8), tier 1: Medium (scale 0.98, mass 4.0), tier 2: Crowned XL (scale 1.38, mass 8.5)
    const scales = [0.66, 0.98, 1.38];
    const s = scales[tier] || 0.66;
    const root = new THREE.Group();

    const body = new THREE.Mesh(getDuckBodyGeometry(), materials.duckBody);
    body.castShadow = true;
    body.receiveShadow = true;
    root.add(body);

    // Upturned sculpted tail cone-sphere
    const tailGeo = new THREE.SphereGeometry(0.068, 24, 20);
    const tail = new THREE.Mesh(tailGeo, materials.duckBody);
    tail.scale.set(0.75, 0.85, 1.35);
    tail.position.set(0, 0.055, -0.155);
    tail.rotation.x = 0.48;
    tail.castShadow = true;
    root.add(tail);

    // Curved folded wings
    const wingGeo = new THREE.SphereGeometry(0.082, 24, 20);
    for (let side = -1; side <= 1; side += 2) {
      const wing = new THREE.Mesh(wingGeo, materials.duckBody);
      wing.scale.set(0.36, 0.68, 1.25);
      wing.position.set(side * 0.138, 0.018, -0.015);
      wing.rotation.y = side * 0.18;
      wing.rotation.x = 0.15;
      wing.castShadow = true;
      root.add(wing);
    }

    // Round head (28x24 high-segment sphere)
    const headGeo = new THREE.SphereGeometry(0.105, 28, 24);
    const head = new THREE.Mesh(headGeo, materials.duckBody);
    head.position.set(0, 0.145, 0.088);
    head.castShadow = true;
    head.receiveShadow = true;
    root.add(head);

    // Sculpted orange bill
    const beakGeo = new THREE.SphereGeometry(0.058, 24, 20);
    const beak = new THREE.Mesh(beakGeo, materials.duckBeak);
    beak.scale.set(1.05, 0.46, 1.28);
    beak.position.set(0, 0.132, 0.188);
    beak.rotation.x = -0.08;
    beak.castShadow = true;
    root.add(beak);

    // Glossy dark eyes
    const eyeGeo = new THREE.SphereGeometry(0.019, 24, 18);
    for (let side = -1; side <= 1; side += 2) {
      const eye = new THREE.Mesh(eyeGeo, materials.duckEye);
      eye.position.set(side * 0.068, 0.168, 0.158);
      root.add(eye);
    }

    // Tier 2: Golden Brass Crown on XL King Duck!
    if (tier === 2) {
      const crownGroup = new THREE.Group();
      crownGroup.position.set(0, 0.242, 0.084);
      crownGroup.rotation.z = -0.08;

      const bandGeo = new THREE.CylinderGeometry(0.062, 0.054, 0.036, 28);
      const band = new THREE.Mesh(bandGeo, materials.brassCrown);
      band.castShadow = true;
      crownGroup.add(band);

      const prongGeo = new THREE.ConeGeometry(0.018, 0.052, 24);
      const tipGeo = new THREE.SphereGeometry(0.010, 24, 16);
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2;
        const px = Math.cos(ang) * 0.054;
        const pz = Math.sin(ang) * 0.054;
        const prong = new THREE.Mesh(prongGeo, materials.brassCrown);
        prong.position.set(px, 0.036, pz);
        crownGroup.add(prong);

        const tip = new THREE.Mesh(tipGeo, materials.brassCrown);
        tip.position.set(px, 0.064, pz);
        crownGroup.add(tip);
      }
      root.add(crownGroup);
    }

    root.scale.setScalar(s);
    return root;
  }

  // -------------------------------------------------------------------------
  // 5. Full Japanese Hinoki-Tile Bathhouse Scene Construction
  // -------------------------------------------------------------------------
  function buildBathhouseEnvironment(scene, materials) {
    const env = new THREE.Group();
    scene.add(env);

    // Sky gradient dome (Radius 34, 32x24 smooth sphere)
    const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(34, 32, 24), materials.skyDome);
    scene.add(skyMesh);

    // Wet Onsen Stone Tile Surrounding Floor (洗い場床) around the sunken bath basin
    // Built as 4 beveled floor slabs surrounding the sunken bath opening [-2.26, 2.26] x [-1.60, 1.60]
    const floorY = -0.14;
    const slabH = 0.24;
    function addFloorSlab(x, z, w, d) {
      const geo = createBeveledBoxGeometry(w, slabH, d, 0.03, 3);
      const mesh = new THREE.Mesh(geo, materials.groundStone);
      mesh.position.set(x, floorY - slabH * 0.5, z);
      mesh.receiveShadow = true;
      env.add(mesh);
    }
    addFloorSlab(0, -5.85, 20.0, 8.2);   // North outer floor
    addFloorSlab(0,  5.85, 20.0, 8.2);   // South outer floor
    addFloorSlab(-6.35, 0,  7.9, 3.6);   // West outer floor
    addFloorSlab( 6.35, 0,  7.9, 3.6);   // East outer floor

    // Interior Sunken Bathtub Ceramic Mosaic Floor (y = -1.40) & 4 Tiled Basin Walls
    const bathFloorGeo = createBeveledBoxGeometry(4.76, 0.16, 3.44, 0.03, 3);
    const bathFloor = new THREE.Mesh(bathFloorGeo, materials.bathMosaic);
    bathFloor.position.set(0, -1.48, 0);
    bathFloor.receiveShadow = true;
    env.add(bathFloor);

    const wallH = 1.54;
    const wallY = -0.69;
    // North & South interior mosaic walls
    const nsWallGeo = createBeveledBoxGeometry(4.84, wallH, 0.22, 0.035, 4);
    const northBathWall = new THREE.Mesh(nsWallGeo, materials.bathMosaic);
    northBathWall.position.set(0, wallY, -1.71);
    northBathWall.castShadow = true;
    northBathWall.receiveShadow = true;
    env.add(northBathWall);

    const southBathWall = new THREE.Mesh(nsWallGeo, materials.bathMosaic);
    southBathWall.position.set(0, wallY, 1.71);
    southBathWall.castShadow = true;
    southBathWall.receiveShadow = true;
    env.add(southBathWall);

    // West & East interior mosaic walls
    const ewWallGeo = createBeveledBoxGeometry(0.22, wallH, 3.64, 0.035, 4);
    const westBathWall = new THREE.Mesh(ewWallGeo, materials.bathMosaic);
    westBathWall.position.set(-2.37, wallY, 0);
    westBathWall.castShadow = true;
    westBathWall.receiveShadow = true;
    env.add(westBathWall);

    const eastBathWall = new THREE.Mesh(ewWallGeo, materials.bathMosaic);
    eastBathWall.position.set(2.37, wallY, 0);
    eastBathWall.castShadow = true;
    eastBathWall.receiveShadow = true;
    env.add(eastBathWall);

    // Grounded AO Contact Shadows along exterior base of bathtub coping
    const tubBaseAO = createContactShadowMesh(materials, 6.4, 4.7, 0.55);
    tubBaseAO.position.set(0.35, floorY + 0.004, 0);
    env.add(tubBaseAO);

    // Thick Beveled Hinoki Cypress Bath Coping Rim (檜の湯縁)
    const rimY = 0.06;
    const rimH = 0.16;
    const northRim = new THREE.Mesh(createBeveledBoxGeometry(5.16, rimH, 0.36, 0.045, 5), materials.hinokiLedge);
    northRim.position.set(-0.08, rimY, -1.76);
    northRim.castShadow = true;
    northRim.receiveShadow = true;
    env.add(northRim);

    const southRim = new THREE.Mesh(createBeveledBoxGeometry(5.16, rimH, 0.36, 0.045, 5), materials.hinokiLedge);
    southRim.position.set(-0.08, rimY, 1.76);
    southRim.castShadow = true;
    southRim.receiveShadow = true;
    env.add(southRim);

    const westRim = new THREE.Mesh(createBeveledBoxGeometry(0.38, rimH, 3.88, 0.045, 5), materials.hinokiLedge);
    westRim.position.set(-2.45, rimY, 0);
    westRim.castShadow = true;
    westRim.receiveShadow = true;
    env.add(westRim);

    // East Side Wide Hinoki Trophy Display Deck (引き上げ・飾り縁デッキ, X = 2.02 .. 3.45)
    const trophyDeck = new THREE.Mesh(
      createBeveledBoxGeometry(1.48, 0.18, 3.88, 0.05, 5),
      materials.hinokiLedge
    );
    trophyDeck.position.set(2.84, 0.05, 0);
    trophyDeck.castShadow = true;
    trophyDeck.receiveShadow = true;
    env.add(trophyDeck);

    // Sloped beveled hinoki wet-haul ramp at water's edge (X = 1.94 .. 2.24) so dragging tubs up feels tactile
    const rampMesh = new THREE.Mesh(
      createBeveledBoxGeometry(0.36, 0.09, 3.24, 0.035, 4),
      materials.hinokiLedge
    );
    rampMesh.position.set(2.08, 0.025, 0);
    rampMesh.rotation.z = 0.22;
    rampMesh.castShadow = true;
    rampMesh.receiveShadow = true;
    env.add(rampMesh);

    // Folded Woven Ryokan Bath Towel on the Trophy Deck + Radial AO Contact Shadow
    const towelAO = createContactShadowMesh(materials, 1.05, 3.15, 0.48);
    towelAO.position.set(2.86, 0.144, 0);
    env.add(towelAO);

    const towelMesh = new THREE.Mesh(
      createBeveledBoxGeometry(0.84, 0.045, 2.86, 0.02, 4),
      materials.towelCloth
    );
    towelMesh.position.set(2.86, 0.162, 0);
    towelMesh.castShadow = true;
    towelMesh.receiveShadow = true;
    env.add(towelMesh);

    // -----------------------------------------------------------------------
    // North-West Interactive Bamboo Hot-Spring Spout (青竹の湯口 + 段階達成オーナメント)
    // -----------------------------------------------------------------------
    const spoutGroup = new THREE.Group();
    spoutGroup.position.set(-2.22, 0.14, -1.42);
    env.add(spoutGroup);

    const pedestalAO = createContactShadowMesh(materials, 1.05, 1.05, 0.65);
    pedestalAO.position.set(0, 0.005, 0);
    spoutGroup.add(pedestalAO);

    const stonePedestal = new THREE.Mesh(
      createBeveledBoxGeometry(0.72, 0.56, 0.72, 0.06, 4),
      materials.wallPlaster
    );
    stonePedestal.position.set(-0.08, 0.26, -0.08);
    stonePedestal.castShadow = true;
    stonePedestal.receiveShadow = true;
    spoutGroup.add(stonePedestal);

    // Angled pouring bamboo pipe (28 radial segments)
    const pipeGroup = new THREE.Group();
    pipeGroup.position.set(0.05, 0.52, 0.05);
    pipeGroup.rotation.y = -Math.PI * 0.22;
    pipeGroup.rotation.z = -0.34;
    spoutGroup.add(pipeGroup);

    const bambooPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.105, 0.92, 28),
      materials.bamboo
    );
    bambooPipe.rotation.z = Math.PI * 0.5;
    bambooPipe.position.set(0.24, 0, 0);
    bambooPipe.castShadow = true;
    bambooPipe.receiveShadow = true;
    pipeGroup.add(bambooPipe);

    for (let n = 0; n < 2; n++) {
      const nodeRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.104, 0.014, 16, 28),
        materials.bamboo
      );
      nodeRing.rotation.y = Math.PI * 0.5;
      nodeRing.position.set(0.05 + n * 0.36, 0, 0);
      pipeGroup.add(nodeRing);
    }

    // Curved 3D hot-spring water stream pouring from bamboo spout into bathwater (-1.82, 0.0, -1.12)
    const streamCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.90, 0.44, -1.16),
      new THREE.Vector3(-1.85, 0.32, -1.14),
      new THREE.Vector3(-1.82, 0.14, -1.12),
      new THREE.Vector3(-1.81, -0.06, -1.11)
    ]);
    const streamGeo = new THREE.TubeGeometry(streamCurve, 24, 0.052, 24, false);
    const spoutStreamMesh = new THREE.Mesh(streamGeo, materials.spoutStream);
    env.add(spoutStreamMesh);

    // Bamboo Stage Crossbar with 3 Wordless Golden Duck-Crest Stage Ornaments (Lights up on Stage 2, 3, 4)
    const rackGroup = new THREE.Group();
    rackGroup.position.set(-1.35, 0.14, -1.78);
    env.add(rackGroup);

    for (let side = -1; side <= 1; side += 2) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.046, 0.62, 24),
        materials.bamboo
      );
      post.position.set(side * 0.52, 0.31, 0);
      post.castShadow = true;
      rackGroup.add(post);
    }
    const crossBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.038, 1.22, 24),
      materials.bamboo
    );
    crossBar.rotation.z = Math.PI * 0.5;
    crossBar.position.set(0, 0.56, 0);
    crossBar.castShadow = true;
    rackGroup.add(crossBar);

    const stageOrnaments = [];
    for (let sIdx = 0; sIdx < 3; sIdx++) {
      const orn = new THREE.Group();
      orn.position.set(-0.32 + sIdx * 0.32, 0.42, 0.02);

      const plaque = new THREE.Mesh(
        createBeveledBoxGeometry(0.18, 0.20, 0.045, 0.015, 3),
        materials.hinokiLedge
      );
      plaque.castShadow = true;
      orn.add(plaque);

      const medal = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 24, 20),
        materials.brassCrown.clone()
      );
      medal.scale.set(1.0, 1.0, 0.45);
      medal.position.z = 0.026;
      medal.visible = false;
      orn.add(medal);

      orn.userData.medal = medal;
      rackGroup.add(orn);
      stageOrnaments.push(orn);
    }

    // Traditional Hinoki Bath Stool (風呂椅子) in background for authentic Japanese bathhouse depth
    const stoolGroup = new THREE.Group();
    stoolGroup.position.set(1.85, floorY, -2.55);
    stoolGroup.rotation.y = -0.35;
    env.add(stoolGroup);

    const stoolAO = createContactShadowMesh(materials, 0.85, 0.65, 0.58);
    stoolAO.position.set(0, 0.005, 0);
    stoolGroup.add(stoolAO);

    const stoolTop = new THREE.Mesh(
      createBeveledBoxGeometry(0.56, 0.06, 0.34, 0.018, 3),
      materials.hinokiLedge
    );
    stoolTop.position.y = 0.28;
    stoolTop.castShadow = true;
    stoolTop.receiveShadow = true;
    stoolGroup.add(stoolTop);

    for (let side = -1; side <= 1; side += 2) {
      const leg = new THREE.Mesh(
        createBeveledBoxGeometry(0.06, 0.28, 0.32, 0.016, 3),
        materials.hinokiLedge
      );
      leg.position.set(side * 0.21, 0.14, 0);
      leg.castShadow = true;
      leg.receiveShadow = true;
      stoolGroup.add(leg);
    }

    // Semi-open Rotenburo Rear Garden Wall & Hinoki Beam Screen
    const gardenWall = new THREE.Mesh(
      createBeveledBoxGeometry(11.5, 1.35, 0.28, 0.05, 4),
      materials.wallPlaster
    );
    gardenWall.position.set(0.2, 0.42, -3.85);
    gardenWall.receiveShadow = true;
    gardenWall.castShadow = true;
    env.add(gardenWall);

    const wallCap = new THREE.Mesh(
      createBeveledBoxGeometry(11.7, 0.12, 0.38, 0.03, 4),
      materials.hinokiLedge
    );
    wallCap.position.set(0.2, 1.12, -3.85);
    wallCap.castShadow = true;
    env.add(wallCap);

    // InstancedMesh 1: 64 Smooth River Pebbles along the hot-spring drainage border
    const pebbleCount = 64;
    const pebbleMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.09, 24, 18),
      materials.riverPebble,
      pebbleCount
    );
    pebbleMesh.receiveShadow = true;
    pebbleMesh.castShadow = true;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < pebbleCount; i++) {
      const t = i / pebbleCount;
      const angle = t * Math.PI * 1.35 - Math.PI * 1.15;
      const rx = 3.55 + Math.sin(i * 7.3) * 0.28;
      const rz = 2.48 + Math.cos(i * 5.1) * 0.22;
      dummy.position.set(
        Math.cos(angle) * rx + 0.25,
        floorY + 0.025,
        Math.sin(angle) * rz - 0.15
      );
      dummy.rotation.set(0, i * 1.7, 0);
      const sx = 0.85 + (i % 5) * 0.16;
      const sz = 0.75 + ((i * 3) % 5) * 0.15;
      dummy.scale.set(sx, 0.42, sz);
      dummy.updateMatrix();
      pebbleMesh.setMatrixAt(i, dummy.matrix);
    }
    pebbleMesh.instanceMatrix.needsUpdate = true;
    env.add(pebbleMesh);

    // InstancedMesh 2: 28 Distant Garden Bamboo Stalks behind the Rotenburo wall for Fog Parallax
    const stalkCount = 28;
    const stalkMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.065, 0.082, 5.8, 24),
      materials.bamboo,
      stalkCount
    );
    for (let i = 0; i < stalkCount; i++) {
      const bx = -5.8 + (i / (stalkCount - 1)) * 12.0 + Math.sin(i * 3.7) * 0.25;
      const bz = -4.45 - (i % 4) * 0.65;
      dummy.position.set(bx, 2.2, bz);
      dummy.rotation.set((Math.sin(i * 2.1) * 0.05), i * 0.6, (Math.cos(i * 1.9) * 0.06));
      const sc = 0.85 + (i % 3) * 0.2;
      dummy.scale.set(sc, 1.0 + (i % 4) * 0.15, sc);
      dummy.updateMatrix();
      stalkMesh.setMatrixAt(i, dummy.matrix);
    }
    stalkMesh.instanceMatrix.needsUpdate = true;
    env.add(stalkMesh);

    return {
      spoutGroup: spoutGroup,
      spoutStreamMesh: spoutStreamMesh,
      stageOrnaments: stageOrnaments,
      pebbleMesh: pebbleMesh,
      stalkMesh: stalkMesh,
      floorY: floorY
    };
  }

  NS.createMaterialRegistry = createMaterialRegistry;
  NS.createBeveledBoxGeometry = createBeveledBoxGeometry;
  NS.createContactShadowMesh = createContactShadowMesh;
  NS.createWoodenTubGroup = createWoodenTubGroup;
  NS.createRubberDuckMesh = createRubberDuckMesh;
  NS.buildBathhouseEnvironment = buildBathhouseEnvironment;
})();
