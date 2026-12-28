/**
 * True-3D Three.js World, Progressive Accumulation Renderer & Interactive Raycaster
 * - PerspectiveCamera with user-driven 360° orbit, elevation tilt, zoom & camera presets
 * - DirectionalLight with 2048x2048 PCFSoftShadowMap + PMREMGenerator RoomEnvironment
 * - ACESFilmicToneMapping (exposure 1.08), OKLCH sky gradient dome & distance fog
 * - Grounded radial-gradient AO contact shadows under castle, houses, stalls, bridge & trees
 */
(function (global) {
  'use strict';

  var CASTLE_POS = new THREE.Vector3(-4.15, 1.85, -1.85);
  var TOWN_POS = new THREE.Vector3(3.35, 0.0, 1.15);
  var TOWN_GATE_EXIT = new THREE.Vector3(9.6, 0.0, 5.4);

  function createWorld(containerEl) {
    var P = global.GameColors.PALETTE;
    var G = global.GameGeometries;

    var width = containerEl.clientWidth || window.innerWidth || 1194;
    var height = containerEl.clientHeight || window.innerHeight || 834;

    var renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    containerEl.appendChild(renderer.domElement);

    var scene = new THREE.Scene();
    var fogColor = new THREE.Color(P.skyHorizonWarm);
    scene.fog = new THREE.Fog(fogColor, 28, 76);

    // PMREMGenerator + RoomEnvironment for metallic gold, crystal & water reflections
    var pmremGenerator = new THREE.PMREMGenerator(renderer);
    if (pmremGenerator.compileCubemapShader) {
      pmremGenerator.compileCubemapShader();
    }
    var roomEnvScene = G.createRoomEnvironmentScene();
    var envRT = pmremGenerator.fromScene(roomEnvScene, 0.04);
    scene.environment = envRT.texture;

    // True PerspectiveCamera with active orbit/tilt/zoom
    var camera = new THREE.PerspectiveCamera(40, width / height, 0.4, 140);
    var camState = {
      target: new THREE.Vector3(-0.15, 1.55, -0.20),
      goalTarget: new THREE.Vector3(-0.15, 1.55, -0.20),
      azimuth: 0.22,
      goalAzimuth: 0.22,
      elevation: 0.41,
      goalElevation: 0.41,
      distance: 19.6,
      goalDistance: 19.6,
      presetIndex: 0
    };

    var CAMERA_PRESETS = [
      // 0: Balanced Scenic Diorama (Castle left hilltop + Town right valley both clearly framed)
      { tx: -0.15, ty: 1.55, tz: -0.20, az: 0.22, el: 0.41, dist: 19.6 },
      // 1: Through-the-Castle-Window Angle (Looking past/through the castle's open arch gallery down into the town!)
      { tx: 1.65, ty: 1.25, tz: 0.45, az: -0.78, el: 0.24, dist: 16.4 },
      // 2: Close Town Plaza & Rooftop Inspection Angle
      { tx: 3.10, ty: 0.95, tz: 1.15, az: 0.54, el: 0.36, dist: 13.8 }
    ];

    function syncCameraImmediate() {
      var cosEl = Math.cos(camState.elevation);
      camera.position.set(
        camState.target.x + Math.sin(camState.azimuth) * cosEl * camState.distance,
        camState.target.y + Math.sin(camState.elevation) * camState.distance,
        camState.target.z + Math.cos(camState.azimuth) * cosEl * camState.distance
      );
      camera.lookAt(camState.target);
    }
    syncCameraImmediate();

    // Procedural Texture Bank & 100% Mapped Material System
    var texSystem = global.GameTextures.createTextureBank();
    var M = texSystem.materials;

    // Contact Shadow Decal Material (radial gradient AO grounded shadow)
    var contactShadowMat = new THREE.MeshBasicMaterial({
      map: texSystem.bank.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.85
    });
    contactShadowMat.name = 'contactShadowDecalMat';

    function makeContactShadow(rx, rz, yOffset) {
      var plane = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), contactShadowMat);
      plane.rotation.x = -Math.PI * 0.5;
      plane.position.y = typeof yOffset === 'number' ? yOffset : 0.025;
      plane.renderOrder = 1;
      return plane;
    }

    // Sky Gradient Dome (vertex-colored smooth 32-segment dome)
    var skyGeom = new THREE.SphereGeometry(68, 32, 24);
    var skyPos = skyGeom.attributes.position;
    var skyCols = new Float32Array(skyPos.count * 3);
    skyGeom.setAttribute('color', new THREE.BufferAttribute(skyCols, 3));
    var skyDomeMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false
    });
    skyDomeMat.name = 'skyGradientDomeMat';
    var skyDome = new THREE.Mesh(skyGeom, skyDomeMat);
    scene.add(skyDome);

    function updateSkyColors(townAliveRatio) {
      var topBright = new THREE.Color(P.skyZenithBright);
      var topDark = new THREE.Color(P.skyZenithDark);
      var horWarm = new THREE.Color(P.skyHorizonWarm);
      var horCold = new THREE.Color(P.skyHorizonCold);

      var zenith = topDark.clone().lerp(topBright, 0.25 + townAliveRatio * 0.75);
      var horizon = horCold.clone().lerp(horWarm, townAliveRatio);
      scene.fog.color.copy(horizon);

      var colAttr = skyGeom.attributes.color;
      var tmp = new THREE.Color();
      for (var i = 0; i < skyPos.count; i++) {
        var yNorm = Math.max(0, Math.min(1, (skyPos.getY(i) + 6) / 56));
        tmp.copy(horizon).lerp(zenith, Math.pow(yNorm, 0.72));
        colAttr.setXYZ(i, tmp.r, tmp.g, tmp.b);
      }
      colAttr.needsUpdate = true;
    }
    updateSkyColors(1.0);

    // Lighting: 2048 PCFSoftShadowMap Directional Sun/Moon + Hemisphere Fill + Local Castle/Town Bounce Lights
    var hemiLight = new THREE.HemisphereLight(0xffe9f4, 0x384434, 0.58);
    scene.add(hemiLight);

    var dirLight = new THREE.DirectionalLight(0xfff0dd, 1.25);
    dirLight.position.set(11, 18, 13);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 52;
    dirLight.shadow.camera.left = -17;
    dirLight.shadow.camera.right = 17;
    dirLight.shadow.camera.top = 15;
    dirLight.shadow.camera.bottom = -14;
    dirLight.shadow.bias = -0.00045;
    scene.add(dirLight);

    // Dedicated warm town hearth point light (fades to 0 as litShopCount -> 0!)
    var townWarmLight = new THREE.PointLight(0xffb454, 1.55, 18, 1.7);
    townWarmLight.position.set(TOWN_POS.x, 2.3, TOWN_POS.z);
    scene.add(townWarmLight);

    // Dedicated crystalline castle radiance point light (grows brighter as castleDetailLevel -> max!)
    var castleGlowLight = new THREE.PointLight(0xffdfef, 0.48, 18, 1.6);
    castleGlowLight.position.set(CASTLE_POS.x, CASTLE_POS.y + 3.8, CASTLE_POS.z + 1.2);
    scene.add(castleGlowLight);

    // Static Base Terrain & Sculpted Hilltop Bluff
    var terrainGroup = new THREE.Group();
    scene.add(terrainGroup);

    var mainGround = new THREE.Mesh(new THREE.CylinderGeometry(28, 29, 1.4, 48), M.groundTerrainMat);
    mainGround.position.set(0.5, -0.7, 0);
    mainGround.receiveShadow = true;
    terrainGroup.add(mainGround);

    // Tiered rocky bluff & grassy mound lifting the Princess Castle above the town
    var cliffBase = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.5, 1.35, 36), M.hillCliffStoneMat);
    cliffBase.position.set(CASTLE_POS.x, 0.67, CASTLE_POS.z);
    cliffBase.castShadow = true;
    cliffBase.receiveShadow = true;
    terrainGroup.add(cliffBase);
    terrainGroup.add((function () {
      var s = makeContactShadow(5.9, 5.9, 0.02);
      s.position.x = CASTLE_POS.x;
      s.position.z = CASTLE_POS.z;
      return s;
    })());

    var cliffCap = new THREE.Mesh(new THREE.CylinderGeometry(4.35, 4.65, 0.55, 36), M.groundTerrainMat);
    cliffCap.position.set(CASTLE_POS.x, 1.60, CASTLE_POS.z);
    cliffCap.castShadow = true;
    cliffCap.receiveShadow = true;
    terrainGroup.add(cliffCap);

    // Stone town outer exit gate on right-front road (where departing citizens walk out)
    var gateGroup = new THREE.Group();
    gateGroup.position.set(8.6, 0, 4.7);
    gateGroup.rotation.y = -0.58;
    var gateArch = new THREE.Mesh(G.createArchedGalleryWallGeometry(1.9, 2.0, 0.48, 1.05, 1.48), M.hillCliffStoneMat);
    gateArch.castShadow = true;
    gateArch.receiveShadow = true;
    gateGroup.add(gateArch);
    gateGroup.add(makeContactShadow(1.3, 0.65, 0.025));
    terrainGroup.add(gateGroup);

    // Winding stepping-stone staircase linking Castle Hilltop down to Town Plaza
    var stairStoneGeom = G.createRoundedBoxGeometry(0.95, 0.22, 0.62, 0.06, 3);
    for (var stIdx = 0; stIdx < 7; stIdx++) {
      var stT = stIdx / 6;
      var stepMesh = new THREE.Mesh(stairStoneGeom, M.hillCliffStoneMat);
      stepMesh.position.set(
        CASTLE_POS.x + 2.9 + stT * 2.5,
        1.55 * (1 - stT) + 0.08,
        CASTLE_POS.z + 2.1 + stT * 1.4
      );
      stepMesh.rotation.y = -0.45;
      stepMesh.castShadow = true;
      stepMesh.receiveShadow = true;
      terrainGroup.add(stepMesh);
    }

    // Surrounding Forest Trees (InstancedMesh x 34 for rich diorama framing)
    var TREE_POSITIONS = [];
    for (var ti = 0; ti < 34; ti++) {
      var tang = (ti / 34) * Math.PI * 2;
      var trad = 12.2 + (ti % 3) * 2.4;
      var tx = Math.cos(tang) * trad + 0.5;
      var tz = Math.sin(tang) * (trad * 0.86);
      if (tz > 8.2 && Math.abs(tx) < 8.5) continue;
      TREE_POSITIONS.push({
        x: tx,
        z: tz,
        scale: 0.78 + ((ti * 7) % 5) * 0.14
      });
    }
    var trunkGeom = new THREE.CylinderGeometry(0.13, 0.20, 0.95, 24);
    var crownGeom = new THREE.SphereGeometry(0.72, 24, 20);
    var treeTrunksIM = new THREE.InstancedMesh(trunkGeom, M.townTimberWoodMat, TREE_POSITIONS.length);
    var treeCrownsLowerIM = new THREE.InstancedMesh(crownGeom, M.treeFoliageMat, TREE_POSITIONS.length);
    var treeCrownsUpperIM = new THREE.InstancedMesh(crownGeom, M.treeFoliageMat, TREE_POSITIONS.length);
    treeTrunksIM.castShadow = true;
    treeCrownsLowerIM.castShadow = true;
    treeCrownsUpperIM.castShadow = true;
    treeCrownsLowerIM.receiveShadow = true;

    var dummy = new THREE.Object3D();
    for (var tIdx = 0; tIdx < TREE_POSITIONS.length; tIdx++) {
      var tp = TREE_POSITIONS[tIdx];
      dummy.position.set(tp.x, 0.45 * tp.scale, tp.z);
      dummy.rotation.set(0, tIdx * 0.7, 0);
      dummy.scale.set(tp.scale, tp.scale, tp.scale);
      dummy.updateMatrix();
      treeTrunksIM.setMatrixAt(tIdx, dummy.matrix);

      dummy.position.set(tp.x, 1.18 * tp.scale, tp.z);
      dummy.scale.set(tp.scale * 1.05, tp.scale * 1.25, tp.scale * 1.05);
      dummy.updateMatrix();
      treeCrownsLowerIM.setMatrixAt(tIdx, dummy.matrix);

      dummy.position.set(tp.x, 1.88 * tp.scale, tp.z);
      dummy.scale.set(tp.scale * 0.72, tp.scale * 0.95, tp.scale * 0.72);
      dummy.updateMatrix();
      treeCrownsUpperIM.setMatrixAt(tIdx, dummy.matrix);

      var tShadow = makeContactShadow(0.85 * tp.scale, 0.85 * tp.scale, 0.02);
      tShadow.position.x = tp.x;
      tShadow.position.z = tp.z;
      terrainGroup.add(tShadow);
    }
    terrainGroup.add(treeTrunksIM);
    terrainGroup.add(treeCrownsLowerIM);
    terrainGroup.add(treeCrownsUpperIM);

    // Dynamic Stage Root Group (rebuilt cleanly when switching Stages 1 / 2 / 3)
    var stageGroup = new THREE.Group();
    scene.add(stageGroup);

    // Shared Geometry Cache for High-Segment Smooth Meshes
    var GEOM_CACHE = {
      castleKeepBox: G.createRoundedBoxGeometry(2.5, 2.5, 2.3, 0.14, 4),
      castleArchGallery: G.createArchedGalleryWallGeometry(2.9, 2.25, 0.46, 1.45, 1.72),
      castleTurretCyl: new THREE.CylinderGeometry(0.58, 0.64, 2.35, 32),
      castleUpperDrum: new THREE.CylinderGeometry(0.82, 0.90, 1.55, 32),
      castleSpireMain: G.createSpireConeLathe(1.02, 2.05),
      castleSpireSide: G.createSpireConeLathe(0.72, 1.55),
      castleColumn: G.createColumnLathe(0.13, 1.35),
      socketPedestal: new THREE.CylinderGeometry(0.36, 0.42, 0.14, 28),
      socketHaloTorus: new THREE.TorusGeometry(0.42, 0.055, 16, 32),

      // Ornament Assemblies (all >= 24 segments / Lathe / beveled)
      ornGemFrame: new THREE.TorusGeometry(0.34, 0.07, 18, 32),
      ornGemCabochon: new THREE.SphereGeometry(0.28, 28, 22),
      ornSpireBody: new THREE.CylinderGeometry(0.34, 0.40, 1.05, 28),
      ornSpireCone: G.createSpireConeLathe(0.48, 1.18),
      ornFountainBasin: G.createFountainBasinLathe(0.48, 0.68),
      ornFountainDome: G.createBellDomeLathe(0.30, 0.46),
      ornBannerPole: new THREE.CylinderGeometry(0.04, 0.05, 1.45, 24),
      ornBannerCanopy: G.createBellDomeLathe(0.36, 0.34),
      ornBannerCloth: new THREE.PlaneGeometry(0.95, 0.40, 14, 4),
      tiaraRing: new THREE.TorusGeometry(0.52, 0.075, 18, 36),
      tiaraPoint: G.createSpireConeLathe(0.12, 0.56),

      // Progressive Castle InstancedMesh Micro-Details
      pearlSphere: new THREE.SphereGeometry(0.075, 24, 18),
      crystalStud: new THREE.SphereGeometry(0.085, 24, 18),
      roseBlossom: new THREE.SphereGeometry(0.095, 24, 18),
      sparkleMote: new THREE.SphereGeometry(0.058, 24, 16),

      // Town Houses, Roofs, Windows, Stalls & Citizens
      houseBody: G.createRoundedBoxGeometry(1.36, 1.24, 1.26, 0.08, 4),
      houseRoof: G.createGableRoofGeometry(1.66, 0.86, 1.48),
      houseChimney: G.createRoundedBoxGeometry(0.24, 0.54, 0.24, 0.04, 3),
      windowFrame: G.createRoundedBoxGeometry(0.38, 0.42, 0.09, 0.03, 3),
      windowPane: G.createRoundedBoxGeometry(0.28, 0.32, 0.11, 0.02, 3),
      doorLantern: new THREE.SphereGeometry(0.09, 24, 18),
      doorPlank: G.createRoundedBoxGeometry(0.32, 0.56, 0.08, 0.03, 3),
      signArm: new THREE.CylinderGeometry(0.025, 0.025, 0.44, 24),
      signBoard: G.createRoundedBoxGeometry(0.34, 0.23, 0.05, 0.02, 3),
      flowerPot: G.createPotLathe(0.12, 0.18),
      stallPost: new THREE.CylinderGeometry(0.035, 0.04, 0.92, 24),
      stallTable: G.createRoundedBoxGeometry(0.96, 0.36, 0.58, 0.04, 3),
      stallAwning: G.createRoundedBoxGeometry(1.08, 0.12, 0.72, 0.04, 3),
      wellBasin: G.createFountainBasinLathe(0.92, 0.56),
      citizenBody: G.createCitizenCloakLathe(0.18, 0.46),
      citizenHead: new THREE.SphereGeometry(0.115, 24, 20),
      smokePuff: new THREE.SphereGeometry(0.13, 24, 18),
      skyLantern: G.createPotLathe(0.18, 0.32),
      cobbleCurb: G.createRoundedBoxGeometry(0.34, 0.12, 0.22, 0.04, 3)
    };

    var activeSceneRefs = {
      socketEntries: [],
      tiaraSocketMesh: null,
      tiaraCrownGroup: null,
      placedOrnamentMeshes: [],
      animatedBanners: [],
      burstParticles: [],
      castleGoldPearlsIM: null,
      castleCrystalStudsIM: null,
      castleClimbingRosesIM: null,
      castleSparkleMotesIM: null,
      sparkleMoteSeeds: [],
      houseEntries: [],
      stallEntries: [],
      wellWaterMesh: null,
      canalWaterMesh: null,
      townFlowerBlossomsIM: null,
      flowerPotCoords: [],
      citizenBodyIM: null,
      citizenHeadIM: null,
      citizenPaths: [],
      chimneySmokeIM: null,
      smokeParticles: [],
      harmonyLanternsGroup: null,
      harmonyLanternSeeds: []
    };

    var dragPreviewGroup = new THREE.Group();
    dragPreviewGroup.visible = false;
    scene.add(dragPreviewGroup);

    function buildOrnamentAssembly(categoryId, indexSeed) {
      var g = new THREE.Group();
      var seed = indexSeed || 0;

      if (categoryId === 'gem_window') {
        var frame = new THREE.Mesh(GEOM_CACHE.ornGemFrame, M.castleFiligreeGoldMat);
        frame.castShadow = true;
        g.add(frame);

        var stained = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.07, 28), M.castleStainedGlassMat);
        stained.rotation.x = Math.PI * 0.5;
        g.add(stained);

        var gemMat = seed % 2 === 0 ? M.castleJewelRubyMat : M.castleJewelSapphireMat;
        var gem = new THREE.Mesh(GEOM_CACHE.ornGemCabochon, gemMat);
        gem.scale.set(0.85, 1.05, 0.55);
        gem.position.z = 0.07;
        gem.castShadow = true;
        g.add(gem);

        var crownTop = new THREE.Mesh(GEOM_CACHE.pearlSphere, M.castleFiligreeGoldMat);
        crownTop.scale.setScalar(1.4);
        crownTop.position.y = 0.42;
        g.add(crownTop);
      } else if (categoryId === 'spire_tower') {
        var turret = new THREE.Mesh(GEOM_CACHE.ornSpireBody, M.castleMarbleWallMat);
        turret.position.y = 0.45;
        turret.castShadow = true;
        turret.receiveShadow = true;
        g.add(turret);

        var balcony = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.36, 0.16, 28), M.castleFiligreeGoldMat);
        balcony.position.y = 0.96;
        balcony.castShadow = true;
        g.add(balcony);

        var roofMat = seed % 2 === 0 ? M.castleRoseRoofMat : M.castlePlumRoofMat;
        var cone = new THREE.Mesh(GEOM_CACHE.ornSpireCone, roofMat);
        cone.position.y = 1.02;
        cone.castShadow = true;
        g.add(cone);

        var finial = new THREE.Mesh(GEOM_CACHE.pearlSphere, M.castleFiligreeGoldMat);
        finial.scale.setScalar(1.45);
        finial.position.y = 2.22;
        g.add(finial);
      } else if (categoryId === 'rose_fountain') {
        var basin = new THREE.Mesh(GEOM_CACHE.ornFountainBasin, M.castleMarbleWallMat);
        basin.castShadow = true;
        basin.receiveShadow = true;
        g.add(basin);

        var water = new THREE.Mesh(GEOM_CACHE.ornFountainDome, M.castleRoseWaterMat);
        water.position.y = 0.50;
        g.add(water);

        for (var r = 0; r < 5; r++) {
          var a = (r / 5) * Math.PI * 2;
          var rose = new THREE.Mesh(GEOM_CACHE.roseBlossom, M.blossomFlowerMat);
          rose.position.set(Math.cos(a) * 0.42, 0.62, Math.sin(a) * 0.42);
          g.add(rose);
        }
      } else if (categoryId === 'ribbon_banner') {
        var canopy = new THREE.Mesh(GEOM_CACHE.ornBannerCanopy, M.castleRoseRoofMat);
        canopy.position.y = 0.12;
        canopy.castShadow = true;
        g.add(canopy);

        var pole = new THREE.Mesh(GEOM_CACHE.ornBannerPole, M.castleFiligreeGoldMat);
        pole.position.y = 0.85;
        pole.castShadow = true;
        g.add(pole);

        var clothGeom = GEOM_CACHE.ornBannerCloth.clone();
        var cloth = new THREE.Mesh(clothGeom, M.castleSilkRibbonMat);
        cloth.position.set(0.48, 1.24, 0);
        cloth.castShadow = true;
        cloth.userData.basePositions = clothGeom.attributes.position.array.slice();
        g.add(cloth);
        g.userData.bannerCloth = cloth;

        var orb = new THREE.Mesh(GEOM_CACHE.pearlSphere, M.castleFiligreeGoldMat);
        orb.scale.setScalar(1.3);
        orb.position.y = 1.58;
        g.add(orb);
      } else if (categoryId === 'tiara_crown') {
        var ring = new THREE.Mesh(GEOM_CACHE.tiaraRing, M.castleFiligreeGoldMat);
        ring.rotation.x = Math.PI * 0.5;
        ring.position.y = 0.14;
        ring.castShadow = true;
        g.add(ring);

        for (var p = 0; p < 6; p++) {
          var ang = (p / 6) * Math.PI * 2;
          var spike = new THREE.Mesh(GEOM_CACHE.tiaraPoint, M.castleFiligreeGoldMat);
          spike.position.set(Math.cos(ang) * 0.48, 0.16, Math.sin(ang) * 0.48);
          spike.castShadow = true;
          g.add(spike);

          var tipGem = new THREE.Mesh(
            GEOM_CACHE.pearlSphere,
            p % 2 === 0 ? M.castleJewelRubyMat : M.castleJewelSapphireMat
          );
          tipGem.scale.setScalar(1.15);
          tipGem.position.set(Math.cos(ang) * 0.48, 0.72, Math.sin(ang) * 0.48);
          g.add(tipGem);
        }

        var centerGem = new THREE.Mesh(GEOM_CACHE.ornGemCabochon, M.castleJewelRubyMat);
        centerGem.position.y = 0.52;
        centerGem.scale.setScalar(1.1);
        g.add(centerGem);
      }

      return g;
    }

    function computeCastleSlots(maxOrnaments, hasOuterWall) {
      var slots = [];
      var tier0Count = Math.ceil(maxOrnaments * 0.5);
      for (var i = 0; i < tier0Count; i++) {
        var ang = -0.85 + (i / Math.max(1, tier0Count - 1)) * 2.55;
        var rad = (hasOuterWall && i % 2 === 1) ? 3.25 : 2.45;
        slots.push({
          pos: new THREE.Vector3(
            CASTLE_POS.x + Math.sin(ang) * rad,
            CASTLE_POS.y + 0.75 + (i % 2) * 0.85,
            CASTLE_POS.z + Math.cos(ang) * rad
          ),
          rotY: ang
        });
      }
      var tier1End = Math.ceil(maxOrnaments * 0.8);
      var tier1Count = tier1End - tier0Count;
      for (var j = 0; j < tier1Count; j++) {
        var ang1 = -0.65 + (j / Math.max(1, tier1Count - 1)) * 2.15;
        slots.push({
          pos: new THREE.Vector3(
            CASTLE_POS.x + Math.sin(ang1) * 1.65,
            CASTLE_POS.y + 2.55 + (j % 2) * 0.45,
            CASTLE_POS.z + Math.cos(ang1) * 1.65
          ),
          rotY: ang1
        });
      }
      var tier2Count = maxOrnaments - tier1End;
      for (var k = 0; k < tier2Count; k++) {
        var ang2 = -0.45 + (k / Math.max(1, tier2Count - 1)) * 1.85;
        slots.push({
          pos: new THREE.Vector3(
            CASTLE_POS.x + Math.sin(ang2) * 1.05,
            CASTLE_POS.y + 3.85,
            CASTLE_POS.z + Math.cos(ang2) * 1.05
          ),
          rotY: ang2
        });
      }
      return slots;
    }

    function computeTownHouseLayout(shopCount, hasCanal) {
      var list = [];
      for (var i = 0; i < shopCount; i++) {
        var ring = i < 8 ? 0 : 1;
        var idxInRing = ring === 0 ? i : (i - 8);
        var countInRing = ring === 0 ? Math.min(8, shopCount) : (shopCount - 8);
        var ang = (idxInRing / countInRing) * Math.PI * 2 + (ring === 0 ? 0.25 : 0.52);
        var rx = ring === 0 ? 3.28 : 5.20;
        var rz = ring === 0 ? 2.88 : 4.48;
        var hx = TOWN_POS.x + Math.cos(ang) * rx;
        var hz = TOWN_POS.z + Math.sin(ang) * rz;

        if (hasCanal && Math.abs(hz - (TOWN_POS.z + 0.15)) < 0.95) {
          hz += (hz >= TOWN_POS.z + 0.15) ? 0.85 : -0.85;
        }
        if (hx < -0.1 && hz < 0.5) {
          hx += 1.25;
          hz += 0.85;
        }

        list.push({
          x: hx,
          z: hz,
          rotY: Math.atan2(TOWN_POS.x - hx, TOWN_POS.z - hz),
          scale: 0.92 + ((i * 3) % 4) * 0.07
        });
      }
      list.sort(function (a, b) {
        return (b.z - a.z) * 0.6 + (a.x - b.x) * 0.25;
      });
      return list;
    }

    function buildStageScene(state) {
      while (stageGroup.children.length > 0) {
        stageGroup.remove(stageGroup.children[0]);
      }

      var cfg = global.GameState.STAGES[state.stageIndex];
      texSystem.upgradeCastleTexturesToLevel(0, cfg.maxOrnaments);

      activeSceneRefs = {
        socketEntries: [],
        tiaraSocketMesh: null,
        tiaraCrownGroup: null,
        placedOrnamentMeshes: [],
        animatedBanners: [],
        burstParticles: [],
        castleGoldPearlsIM: null,
        castleCrystalStudsIM: null,
        castleClimbingRosesIM: null,
        castleSparkleMotesIM: null,
        sparkleMoteSeeds: [],
        houseEntries: [],
        stallEntries: [],
        wellWaterMesh: null,
        canalWaterMesh: null,
        townFlowerBlossomsIM: null,
        flowerPotCoords: [],
        citizenBodyIM: null,
        citizenHeadIM: null,
        citizenPaths: [],
        chimneySmokeIM: null,
        smokeParticles: [],
        harmonyLanternsGroup: new THREE.Group(),
        harmonyLanternSeeds: []
      };

      // =======================================================================
      // 1. PRINCESS CASTLE BASE ARCHITECTURE
      // =======================================================================
      var castleRoot = new THREE.Group();
      castleRoot.position.copy(CASTLE_POS);
      stageGroup.add(castleRoot);

      castleRoot.add(makeContactShadow(3.9, 3.7, 0.03));

      // Front see-through Arched Gallery Loggia (frames the town right through its arch!)
      var frontArch = new THREE.Mesh(GEOM_CACHE.castleArchGallery, M.castleMarbleWallMat);
      frontArch.position.set(0.55, 0, 1.55);
      frontArch.rotation.y = 0.42;
      frontArch.castShadow = true;
      frontArch.receiveShadow = true;
      castleRoot.add(frontArch);

      [-0.95, 0.95].forEach(function (cx) {
        var col = new THREE.Mesh(GEOM_CACHE.castleColumn, M.castleMarbleWallMat);
        col.position.set(0.55 + cx * Math.cos(0.42), 0, 1.55 - cx * Math.sin(0.42) + 0.25);
        col.castShadow = true;
        castleRoot.add(col);
      });

      var keep = new THREE.Mesh(GEOM_CACHE.castleKeepBox, M.castleMarbleWallMat);
      keep.position.set(-0.2, 1.25, -0.15);
      keep.castShadow = true;
      keep.receiveShadow = true;
      castleRoot.add(keep);

      var bastionCoords = [
        { x: -1.55, z: 1.05, rMat: M.castleRoseRoofMat },
        { x: 1.35, z: -1.25, rMat: M.castleRoseRoofMat },
        { x: -1.55, z: -1.35, rMat: M.castlePlumRoofMat }
      ];
      bastionCoords.forEach(function (bc) {
        var cyl = new THREE.Mesh(GEOM_CACHE.castleTurretCyl, M.castleMarbleWallMat);
        cyl.position.set(bc.x, 1.18, bc.z);
        cyl.castShadow = true;
        cyl.receiveShadow = true;
        castleRoot.add(cyl);

        var spire = new THREE.Mesh(GEOM_CACHE.castleSpireSide, bc.rMat);
        spire.position.set(bc.x, 2.34, bc.z);
        spire.castShadow = true;
        castleRoot.add(spire);
      });

      var upperDrum = new THREE.Mesh(GEOM_CACHE.castleUpperDrum, M.castleMarbleWallMat);
      upperDrum.position.set(-0.15, 3.15, -0.15);
      upperDrum.castShadow = true;
      upperDrum.receiveShadow = true;
      castleRoot.add(upperDrum);

      var mainSpire = new THREE.Mesh(GEOM_CACHE.castleSpireMain, M.castleRoseRoofMat);
      mainSpire.position.set(-0.15, 3.92, -0.15);
      mainSpire.castShadow = true;
      castleRoot.add(mainSpire);

      if (cfg.hasOuterCurtainWall) {
        var outerArchL = new THREE.Mesh(GEOM_CACHE.castleArchGallery, M.castleMarbleWallMat);
        outerArchL.scale.set(0.85, 0.78, 0.85);
        outerArchL.position.set(-2.15, 0, 2.10);
        outerArchL.rotation.y = -0.35;
        outerArchL.castShadow = true;
        castleRoot.add(outerArchL);

        var outerArchR = new THREE.Mesh(GEOM_CACHE.castleArchGallery, M.castleMarbleWallMat);
        outerArchR.scale.set(0.85, 0.78, 0.85);
        outerArchR.position.set(2.35, 0, 0.55);
        outerArchR.rotation.y = 1.05;
        outerArchR.castShadow = true;
        castleRoot.add(outerArchR);
      }

      var apexPos = new THREE.Vector3(CASTLE_POS.x - 0.15, CASTLE_POS.y + 5.95, CASTLE_POS.z - 0.15);
      var tiaraHalo = new THREE.Mesh(GEOM_CACHE.socketHaloTorus, M.castleFiligreeGoldMat);
      tiaraHalo.rotation.x = Math.PI * 0.5;
      tiaraHalo.position.copy(apexPos);
      tiaraHalo.visible = false;
      tiaraHalo.userData = { isTiaraSocket: true };
      stageGroup.add(tiaraHalo);
      activeSceneRefs.tiaraSocketMesh = tiaraHalo;

      var tiaraMount = buildOrnamentAssembly('tiara_crown', 0);
      tiaraMount.position.copy(apexPos);
      tiaraMount.visible = false;
      stageGroup.add(tiaraMount);
      activeSceneRefs.tiaraCrownGroup = tiaraMount;

      var slotDefs = computeCastleSlots(cfg.maxOrnaments, cfg.hasOuterCurtainWall);
      for (var s = 0; s < slotDefs.length; s++) {
        var sd = slotDefs[s];
        var sockGroup = new THREE.Group();
        sockGroup.position.copy(sd.pos);
        sockGroup.rotation.y = sd.rotY;

        var ped = new THREE.Mesh(GEOM_CACHE.socketPedestal, M.castleFiligreeGoldMat);
        ped.castShadow = true;
        sockGroup.add(ped);

        var halo = new THREE.Mesh(GEOM_CACHE.socketHaloTorus, M.castleStainedGlassMat);
        halo.rotation.x = Math.PI * 0.5;
        halo.position.y = 0.10;
        halo.userData = { slotId: s };
        sockGroup.add(halo);

        stageGroup.add(sockGroup);
        activeSceneRefs.socketEntries.push({
          slotId: s,
          group: sockGroup,
          halo: halo,
          worldPos: sd.pos.clone(),
          rotY: sd.rotY,
          mountedMesh: null
        });
      }

      // Progressive Castle InstancedMesh Detail Layers
      var maxPearls = cfg.maxOrnaments * 14;
      var pearlsIM = new THREE.InstancedMesh(GEOM_CACHE.pearlSphere, M.castleFiligreeGoldMat, maxPearls);
      for (var pi = 0; pi < maxPearls; pi++) {
        var pang = pi * 0.48;
        var prad = 1.15 + (pi % 4) * 0.58;
        var py = CASTLE_POS.y + 0.55 + (pi / maxPearls) * 4.6;
        dummy.position.set(CASTLE_POS.x - 0.15 + Math.cos(pang) * prad, py, CASTLE_POS.z - 0.15 + Math.sin(pang) * prad);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(0.85 + (pi % 3) * 0.22);
        dummy.updateMatrix();
        pearlsIM.setMatrixAt(pi, dummy.matrix);
      }
      pearlsIM.count = 0;
      stageGroup.add(pearlsIM);
      activeSceneRefs.castleGoldPearlsIM = pearlsIM;

      var maxStuds = cfg.maxOrnaments * 18;
      var studsIM = new THREE.InstancedMesh(GEOM_CACHE.crystalStud, M.castleJewelSapphireMat, maxStuds);
      for (var ci = 0; ci < maxStuds; ci++) {
        var cang = ci * 0.62;
        var crad = 0.92 + (ci % 5) * 0.46;
        var cy = CASTLE_POS.y + 0.8 + (ci / maxStuds) * 4.3;
        dummy.position.set(CASTLE_POS.x - 0.15 + Math.cos(cang) * crad, cy, CASTLE_POS.z - 0.15 + Math.sin(cang) * crad);
        dummy.scale.setScalar(0.75 + (ci % 2) * 0.25);
        dummy.updateMatrix();
        studsIM.setMatrixAt(ci, dummy.matrix);
      }
      studsIM.count = 0;
      stageGroup.add(studsIM);
      activeSceneRefs.castleCrystalStudsIM = studsIM;

      var maxRoses = cfg.maxOrnaments * 16;
      var rosesIM = new THREE.InstancedMesh(GEOM_CACHE.roseBlossom, M.blossomFlowerMat, maxRoses);
      for (var ri = 0; ri < maxRoses; ri++) {
        var rang = ri * 0.54;
        var rrad = 1.45 + (ri % 3) * 0.62;
        var ry = CASTLE_POS.y + 0.25 + (ri / maxRoses) * 3.5;
        dummy.position.set(CASTLE_POS.x - 0.1 + Math.cos(rang) * rrad, ry, CASTLE_POS.z - 0.1 + Math.sin(rang) * rrad);
        dummy.scale.setScalar(0.8 + (ri % 3) * 0.25);
        dummy.updateMatrix();
        rosesIM.setMatrixAt(ri, dummy.matrix);
      }
      rosesIM.count = 0;
      stageGroup.add(rosesIM);
      activeSceneRefs.castleClimbingRosesIM = rosesIM;

      var maxMotes = 6 + cfg.maxOrnaments * 12;
      var motesIM = new THREE.InstancedMesh(GEOM_CACHE.sparkleMote, M.castleStainedGlassMat, maxMotes);
      for (var mi = 0; mi < maxMotes; mi++) {
        activeSceneRefs.sparkleMoteSeeds.push({
          angle: (mi / maxMotes) * Math.PI * 2 * 5,
          radius: 1.3 + (mi % 7) * 0.42,
          heightBase: CASTLE_POS.y + 0.7 + (mi / maxMotes) * 5.2,
          speed: 0.45 + (mi % 5) * 0.14
        });
      }
      motesIM.count = 6;
      stageGroup.add(motesIM);
      activeSceneRefs.castleSparkleMotesIM = motesIM;

      // =======================================================================
      // 2. CASTLE TOWN DISTRICT
      // =======================================================================
      var wellGroup = new THREE.Group();
      wellGroup.position.set(TOWN_POS.x, 0.0, TOWN_POS.z);
      var wellStone = new THREE.Mesh(GEOM_CACHE.wellBasin, M.hillCliffStoneMat);
      wellStone.castShadow = true;
      wellStone.receiveShadow = true;
      wellGroup.add(wellStone);
      wellGroup.add(makeContactShadow(1.15, 1.15, 0.02));

      var wellWater = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.70, 0.14, 28), M.townCanalWaterMat);
      wellWater.position.y = 0.44;
      wellGroup.add(wellWater);
      activeSceneRefs.wellWaterMesh = wellWater;
      stageGroup.add(wellGroup);

      if (cfg.hasCanalBridge) {
        var canalBed = new THREE.Mesh(G.createRoundedBoxGeometry(10.8, 0.14, 1.15, 0.04, 3), M.hillCliffStoneMat);
        canalBed.position.set(TOWN_POS.x + 0.4, 0.02, TOWN_POS.z + 0.15);
        canalBed.receiveShadow = true;
        stageGroup.add(canalBed);

        var canalWater = new THREE.Mesh(G.createRoundedBoxGeometry(10.5, 0.14, 0.96, 0.03, 3), M.townCanalWaterMat);
        canalWater.position.set(TOWN_POS.x + 0.4, 0.11, TOWN_POS.z + 0.15);
        stageGroup.add(canalWater);
        activeSceneRefs.canalWaterMesh = canalWater;

        var bridgeArch = new THREE.Mesh(G.createArchedGalleryWallGeometry(1.75, 0.72, 1.45, 1.05, 0.50), M.hillCliffStoneMat);
        bridgeArch.position.set(TOWN_POS.x - 1.35, 0.0, TOWN_POS.z + 0.15);
        bridgeArch.rotation.y = Math.PI * 0.5;
        bridgeArch.castShadow = true;
        bridgeArch.receiveShadow = true;
        stageGroup.add(bridgeArch);
      }

      var curbIM = new THREE.InstancedMesh(GEOM_CACHE.cobbleCurb, M.hillCliffStoneMat, 44);
      for (var cb = 0; cb < 44; cb++) {
        var cbAng = (cb / 44) * Math.PI * 2;
        dummy.position.set(TOWN_POS.x + Math.cos(cbAng) * 2.15, 0.05, TOWN_POS.z + Math.sin(cbAng) * 1.92);
        dummy.rotation.set(0, -cbAng, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        curbIM.setMatrixAt(cb, dummy.matrix);
      }
      curbIM.receiveShadow = true;
      stageGroup.add(curbIM);

      var houseCoords = computeTownHouseLayout(cfg.shopCount, cfg.hasCanalBridge);
      var potPositions = [];

      for (var h = 0; h < houseCoords.length; h++) {
        var hc = houseCoords[h];
        var hGroup = new THREE.Group();
        hGroup.position.set(hc.x, 0, hc.z);
        hGroup.rotation.y = hc.rotY;
        var tallMult = (h % 3 === 1) ? 1.16 : 1.0;
        hGroup.scale.set(hc.scale, hc.scale * tallMult, hc.scale);

        hGroup.add(makeContactShadow(0.95, 0.90, 0.02));

        var body = new THREE.Mesh(GEOM_CACHE.houseBody, M.townWallPlasterMat);
        body.position.y = 0.62;
        body.castShadow = true;
        body.receiveShadow = true;
        hGroup.add(body);

        var door = new THREE.Mesh(GEOM_CACHE.doorPlank, M.townTimberWoodMat);
        door.position.set(0, 0.29, 0.63);
        hGroup.add(door);

        // Windows on ALL FOUR FACES + Eaves Lantern so every shop glows brightly from any 360° camera angle
        // and leaves permanent dark framed windows when extinguished!
        var windowPanes = [];
        [
          { x: -0.36, y: 0.74, z: 0.63, ry: 0 },
          { x: 0.36, y: 0.74, z: 0.63, ry: 0 },
          { x: -0.36, y: 0.74, z: -0.63, ry: Math.PI },
          { x: 0.36, y: 0.74, z: -0.63, ry: Math.PI },
          { x: 0.68, y: 0.72, z: 0.0, ry: Math.PI * 0.5 },
          { x: -0.68, y: 0.72, z: 0.0, ry: -Math.PI * 0.5 }
        ].forEach(function (wp) {
          var frameMesh = new THREE.Mesh(GEOM_CACHE.windowFrame, M.townTimberWoodMat);
          frameMesh.position.set(wp.x, wp.y, wp.z);
          frameMesh.rotation.y = wp.ry;
          hGroup.add(frameMesh);

          var paneMesh = new THREE.Mesh(GEOM_CACHE.windowPane, M.townWindowLitMat);
          paneMesh.position.set(wp.x, wp.y, wp.z);
          paneMesh.rotation.y = wp.ry;
          hGroup.add(paneMesh);
          windowPanes.push(paneMesh);
        });

        var eavesLantern = new THREE.Mesh(GEOM_CACHE.doorLantern, M.townWindowLitMat);
        eavesLantern.position.set(0.0, 0.68, 0.71);
        hGroup.add(eavesLantern);
        windowPanes.push(eavesLantern);

        // Pivot-mounted Gable Roof + Brick Chimney
        var roofPivot = new THREE.Group();
        roofPivot.position.set(0, 1.21, 0);
        var roofMat = h % 2 === 0 ? M.townRoofRussetMat : M.townRoofSlateMat;
        var roofMesh = new THREE.Mesh(GEOM_CACHE.houseRoof, roofMat);
        roofMesh.castShadow = true;
        roofMesh.receiveShadow = true;
        roofPivot.add(roofMesh);

        var chimney = new THREE.Mesh(GEOM_CACHE.houseChimney, M.townWallPlasterMat);
        chimney.position.set(0.35, 0.56, -0.18);
        chimney.castShadow = true;
        roofPivot.add(chimney);
        hGroup.add(roofPivot);

        // Pivot-mounted Hanging Shop Signboard
        var signPivot = new THREE.Group();
        signPivot.position.set(0.56, 1.00, 0.65);
        var arm = new THREE.Mesh(GEOM_CACHE.signArm, M.townTimberWoodMat);
        arm.rotation.z = Math.PI * 0.5;
        arm.position.x = 0.17;
        signPivot.add(arm);
        var board = new THREE.Mesh(GEOM_CACHE.signBoard, h % 2 === 0 ? M.townAwningCoralMat : M.townAwningTealMat);
        board.position.set(0.24, -0.17, 0);
        signPivot.add(board);
        hGroup.add(signPivot);

        // Persistent Terracotta Flowerpot
        var pot = new THREE.Mesh(GEOM_CACHE.flowerPot, M.townWallPlasterMat);
        pot.position.set(-0.42, 0.0, 0.76);
        hGroup.add(pot);

        var worldPot = new THREE.Vector3(-0.42 * hc.scale, 0.21 * hc.scale * tallMult, 0.76 * hc.scale);
        worldPot.applyAxisAngle(new THREE.Vector3(0, 1, 0), hc.rotY);
        worldPot.add(new THREE.Vector3(hc.x, 0, hc.z));
        potPositions.push({ houseId: h, pos: worldPot });

        var chimneyWorld = new THREE.Vector3(0.35 * hc.scale, 1.98 * hc.scale * tallMult, -0.18 * hc.scale);
        chimneyWorld.applyAxisAngle(new THREE.Vector3(0, 1, 0), hc.rotY);
        chimneyWorld.add(new THREE.Vector3(hc.x, 0, hc.z));

        stageGroup.add(hGroup);
        activeSceneRefs.houseEntries.push({
          houseId: h,
          group: hGroup,
          windowPanes: windowPanes,
          roofPivot: roofPivot,
          signPivot: signPivot,
          currentRoofTilt: 0,
          currentSignTilt: 0,
          chimneyTop: chimneyWorld
        });
      }

      var blossomsCount = potPositions.length * 3;
      var townBlossomsIM = new THREE.InstancedMesh(GEOM_CACHE.roseBlossom, M.blossomFlowerMat, blossomsCount);
      activeSceneRefs.flowerPotCoords = potPositions;
      activeSceneRefs.townFlowerBlossomsIM = townBlossomsIM;
      stageGroup.add(townBlossomsIM);

      for (var ms = 0; ms < cfg.stallCount; ms++) {
        var sang = (ms / cfg.stallCount) * Math.PI * 2 + 0.4;
        var sx = TOWN_POS.x + Math.cos(sang) * 1.72;
        var sz = TOWN_POS.z + Math.sin(sang) * 1.52;

        var stallGroup = new THREE.Group();
        stallGroup.position.set(sx, 0, sz);
        stallGroup.rotation.y = -sang + Math.PI * 0.5;
        stallGroup.add(makeContactShadow(0.68, 0.48, 0.02));

        var frameGroup = new THREE.Group();
        var counter = new THREE.Mesh(GEOM_CACHE.stallTable, M.townTimberWoodMat);
        counter.position.y = 0.22;
        counter.castShadow = true;
        counter.receiveShadow = true;
        frameGroup.add(counter);

        [[-0.42, -0.22], [0.42, -0.22], [-0.42, 0.22], [0.42, 0.22]].forEach(function (pt) {
          var post = new THREE.Mesh(GEOM_CACHE.stallPost, M.townTimberWoodMat);
          post.position.set(pt[0], 0.46, pt[1]);
          post.castShadow = true;
          frameGroup.add(post);
        });
        stallGroup.add(frameGroup);

        var awningMat = ms % 2 === 0 ? M.townAwningCoralMat : M.townAwningTealMat;
        var canopyMesh = new THREE.Mesh(GEOM_CACHE.stallAwning, awningMat);
        canopyMesh.position.y = 0.94;
        canopyMesh.rotation.x = 0.12;
        canopyMesh.castShadow = true;
        frameGroup.add(canopyMesh);

        stageGroup.add(stallGroup);
        activeSceneRefs.stallEntries.push({
          stallId: ms,
          frameGroup: frameGroup,
          canopyMesh: canopyMesh,
          currentTilt: 0
        });
      }

      var citCount = cfg.citizenCount;
      var citBodyIM = new THREE.InstancedMesh(GEOM_CACHE.citizenBody, M.citizenGarmentMat, citCount);
      var citHeadIM = new THREE.InstancedMesh(GEOM_CACHE.citizenHead, M.citizenHeadWoodMat, citCount);
      citBodyIM.castShadow = true;
      citHeadIM.castShadow = true;

      var cloakColors = [P.citizenCloakA, P.citizenCloakB, P.citizenCloakC, P.citizenCloakD];
      var tmpColor = new THREE.Color();
      for (var c = 0; c < citCount; c++) {
        tmpColor.setHex(cloakColors[c % cloakColors.length]);
        if (citBodyIM.setColorAt) {
          citBodyIM.setColorAt(c, tmpColor);
        }
        var cAng = (c / citCount) * Math.PI * 2;
        var cRad = 1.15 + (c % 3) * 0.55;
        activeSceneRefs.citizenPaths.push({
          angle: cAng,
          radius: cRad,
          speed: (c % 2 === 0 ? 1 : -1) * (0.34 + (c % 4) * 0.08),
          pos: new THREE.Vector3(TOWN_POS.x + Math.cos(cAng) * cRad, 0, TOWN_POS.z + Math.sin(cAng) * cRad)
        });
      }
      if (citBodyIM.instanceColor) citBodyIM.instanceColor.needsUpdate = true;
      stageGroup.add(citBodyIM);
      stageGroup.add(citHeadIM);
      activeSceneRefs.citizenBodyIM = citBodyIM;
      activeSceneRefs.citizenHeadIM = citHeadIM;

      var maxSmoke = 48;
      var smokeIM = new THREE.InstancedMesh(GEOM_CACHE.smokePuff, M.chimneySmokeMat, maxSmoke);
      for (var sm = 0; sm < maxSmoke; sm++) {
        activeSceneRefs.smokeParticles.push({
          houseIndex: sm % cfg.shopCount,
          age: (sm / maxSmoke),
          speed: 0.24 + (sm % 5) * 0.04
        });
      }
      stageGroup.add(smokeIM);
      activeSceneRefs.chimneySmokeIM = smokeIM;

      var lanternGroup = activeSceneRefs.harmonyLanternsGroup;
      lanternGroup.visible = false;
      for (var hl = 0; hl < 14; hl++) {
        var lMesh = new THREE.Mesh(GEOM_CACHE.skyLantern, M.harmonySkyLanternMat);
        var lAng = (hl / 14) * Math.PI * 2;
        var lx = TOWN_POS.x + Math.cos(lAng) * (1.8 + (hl % 3) * 1.1);
        var lz = TOWN_POS.z + Math.sin(lAng) * (1.6 + (hl % 2) * 1.1);
        lMesh.position.set(lx, 1.2 + (hl % 5) * 0.9, lz);
        lanternGroup.add(lMesh);
        activeSceneRefs.harmonyLanternSeeds.push({
          mesh: lMesh,
          baseX: lx,
          baseZ: lz,
          phase: hl * 0.65
        });
      }
      stageGroup.add(lanternGroup);

      applyStateToScene(state, false);
    }

    function spawnSparkleBurst(worldPos) {
      for (var i = 0; i < 14; i++) {
        var ang = (i / 14) * Math.PI * 2;
        var elev = 0.25 + (i % 3) * 0.35;
        var mat = i % 2 === 0 ? M.castleFiligreeGoldMat : M.castleStainedGlassMat;
        var m = new THREE.Mesh(GEOM_CACHE.sparkleMote, mat);
        m.position.copy(worldPos);
        m.scale.setScalar(1.6);
        stageGroup.add(m);
        activeSceneRefs.burstParticles.push({
          mesh: m,
          vel: new THREE.Vector3(Math.cos(ang) * 2.1, 1.8 + elev * 1.6, Math.sin(ang) * 2.1),
          life: 1.0
        });
      }
    }

    function applyStateToScene(state, withBurst) {
      texSystem.upgradeCastleTexturesToLevel(state.castleDetailLevel, state.maxOrnaments);

      var cReflect = state.castleEnvReflectivity;
      M.castleMarbleWallMat.envMapIntensity = cReflect * 0.55;
      M.castleRoseRoofMat.envMapIntensity = cReflect * 0.65;
      M.castleFiligreeGoldMat.envMapIntensity = 0.95 + cReflect * 0.85;
      M.castleJewelRubyMat.envMapIntensity = 1.15 + cReflect * 0.95;
      M.castleJewelSapphireMat.envMapIntensity = 1.15 + cReflect * 0.95;

      if (activeSceneRefs.castleGoldPearlsIM) {
        activeSceneRefs.castleGoldPearlsIM.count = state.castleInstancedCounts.goldPearls;
      }
      if (activeSceneRefs.castleCrystalStudsIM) {
        activeSceneRefs.castleCrystalStudsIM.count = state.castleInstancedCounts.crystalStuds;
      }
      if (activeSceneRefs.castleClimbingRosesIM) {
        activeSceneRefs.castleClimbingRosesIM.count = state.castleInstancedCounts.climbingRoses;
      }
      if (activeSceneRefs.castleSparkleMotesIM) {
        activeSceneRefs.castleSparkleMotesIM.count = state.castleInstancedCounts.sparkleMotes;
      }

      for (var s = 0; s < state.slots.length; s++) {
        var slotState = state.slots[s];
        var sockRef = activeSceneRefs.socketEntries[s];
        if (!sockRef) continue;

        sockRef.group.visible = slotState.unlocked || slotState.occupied;
        sockRef.halo.visible = slotState.unlocked && !slotState.occupied && state.phase === 'PLAYING';

        if (slotState.occupied && !sockRef.mountedMesh) {
          var ornMesh = buildOrnamentAssembly(slotState.ornamentCategory, slotState.placedStep);
          ornMesh.position.copy(sockRef.worldPos);
          ornMesh.rotation.y = sockRef.rotY;
          ornMesh.scale.setScalar(0.05);
          stageGroup.add(ornMesh);
          sockRef.mountedMesh = ornMesh;
          activeSceneRefs.placedOrnamentMeshes.push(ornMesh);
          if (ornMesh.userData.bannerCloth) {
            activeSceneRefs.animatedBanners.push(ornMesh.userData.bannerCloth);
          }
          if (withBurst) {
            spawnSparkleBurst(sockRef.worldPos);
          }
        }
      }

      if (activeSceneRefs.tiaraSocketMesh) {
        activeSceneRefs.tiaraSocketMesh.visible = (state.tiaraTrayState === 'AVAILABLE' && state.phase === 'PLAYING');
      }
      if (activeSceneRefs.tiaraCrownGroup) {
        var wasVisible = activeSceneRefs.tiaraCrownGroup.visible;
        activeSceneRefs.tiaraCrownGroup.visible = state.tiaraMounted;
        if (state.tiaraMounted && !wasVisible && withBurst) {
          spawnSparkleBurst(activeSceneRefs.tiaraCrownGroup.position);
        }
      }

      for (var h = 0; h < state.houses.length; h++) {
        var hs = state.houses[h];
        var hRef = activeSceneRefs.houseEntries[h];
        if (!hRef) continue;

        var winMat = hs.isLit ? M.townWindowLitMat : M.townWindowDarkMat;
        for (var w = 0; w < hRef.windowPanes.length; w++) {
          hRef.windowPanes[w].material = winMat;
        }
      }

      for (var st = 0; st < state.stalls.length; st++) {
        var stState = state.stalls[st];
        var stRef = activeSceneRefs.stallEntries[st];
        if (!stRef) continue;
        stRef.canopyMesh.visible = stState.hasCanopy;
      }

      var townAliveRatio = state.shopCount > 0 ? (state.litShopCount / state.shopCount) : 1.0;
      townWarmLight.intensity = 1.55 * townAliveRatio;
      castleGlowLight.intensity = 0.48 + (state.castleDetailLevel / state.maxOrnaments) * 1.95;

      dirLight.intensity = 0.56 + townAliveRatio * 0.70;
      hemiLight.intensity = 0.32 + townAliveRatio * 0.28;
      M.townWallPlasterMat.envMapIntensity = state.townEnvReflectivity * 0.45;
      M.townCanalWaterMat.envMapIntensity = 0.25 + state.townEnvReflectivity * 1.1;
      updateSkyColors(townAliveRatio);

      if (activeSceneRefs.harmonyLanternsGroup) {
        activeSceneRefs.harmonyLanternsGroup.visible = state.harmonyLanternsVisible;
      }

      if (state.phase !== 'PLAYING') {
        camState.goalTarget.set(0.05, 1.65, -0.05);
        camState.goalAzimuth = 0.26;
        camState.goalElevation = 0.39;
        camState.goalDistance = 21.8;
      }
    }

    var raycaster = new THREE.Raycaster();
    var ndcVec = new THREE.Vector2();
    var dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    var planeHit = new THREE.Vector3();

    function screenToNDC(clientX, clientY) {
      var rect = renderer.domElement.getBoundingClientRect();
      ndcVec.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndcVec.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      return ndcVec;
    }

    function beginOrnamentDrag(categoryId, clientX, clientY) {
      while (dragPreviewGroup.children.length > 0) {
        dragPreviewGroup.remove(dragPreviewGroup.children[0]);
      }
      var preview = buildOrnamentAssembly(categoryId, 1);
      preview.scale.setScalar(0.85);
      dragPreviewGroup.add(preview);
      dragPreviewGroup.visible = true;
      updateOrnamentDrag(categoryId, clientX, clientY);
    }

    function findNearestSocketForPointer(categoryId, clientX, clientY, state) {
      screenToNDC(clientX, clientY);
      raycaster.setFromCamera(ndcVec, camera);

      var camDir = new THREE.Vector3();
      camera.getWorldDirection(camDir);
      dragPlane.setFromNormalAndCoplanarPoint(camDir.negate(), CASTLE_POS);
      var hasPlaneHit = raycaster.ray.intersectPlane(dragPlane, planeHit);

      if (categoryId === 'tiara_crown' && activeSceneRefs.tiaraSocketMesh) {
        var apex = activeSceneRefs.tiaraSocketMesh.position;
        var distApex = hasPlaneHit ? planeHit.distanceTo(apex) : 99;
        var projApex = apex.clone().project(camera);
        var screenDistApex = Math.hypot(projApex.x - ndcVec.x, projApex.y - ndcVec.y) * 7.5;
        return {
          slotId: -1,
          worldPos: apex,
          dropDistance: Math.min(distApex, screenDistApex)
        };
      }

      var bestSlotId = -1;
      var bestDist = Infinity;
      var bestPos = null;

      for (var i = 0; i < state.slots.length; i++) {
        var sl = state.slots[i];
        if (!sl.unlocked || sl.occupied) continue;
        var sRef = activeSceneRefs.socketEntries[i];
        if (!sRef) continue;

        var wDist = hasPlaneHit ? planeHit.distanceTo(sRef.worldPos) : 99;
        var proj = sRef.worldPos.clone().project(camera);
        var sDist = Math.hypot(proj.x - ndcVec.x, proj.y - ndcVec.y) * 7.5;
        var d = Math.min(wDist, sDist);

        if (d < bestDist) {
          bestDist = d;
          bestSlotId = i;
          bestPos = sRef.worldPos;
        }
      }

      return {
        slotId: bestSlotId,
        worldPos: bestPos || planeHit.clone(),
        dropDistance: bestDist
      };
    }

    function updateOrnamentDrag(categoryId, clientX, clientY, state) {
      if (!dragPreviewGroup.visible) return null;
      screenToNDC(clientX, clientY);
      raycaster.setFromCamera(ndcVec, camera);

      var camDir = new THREE.Vector3();
      camera.getWorldDirection(camDir);
      dragPlane.setFromNormalAndCoplanarPoint(camDir.negate(), CASTLE_POS);
      if (raycaster.ray.intersectPlane(dragPlane, planeHit)) {
        dragPreviewGroup.position.copy(planeHit);
      }

      if (!state) return null;
      var match = findNearestSocketForPointer(categoryId, clientX, clientY, state);

      for (var i = 0; i < activeSceneRefs.socketEntries.length; i++) {
        var h = activeSceneRefs.socketEntries[i].halo;
        var isTarget = (match.slotId === i && match.dropDistance <= global.GameState.SNAP_RADIUS);
        h.scale.setScalar(isTarget ? 1.42 : 1.0);
      }
      if (activeSceneRefs.tiaraSocketMesh) {
        var tiaraHit = (categoryId === 'tiara_crown' && match.dropDistance <= global.GameState.SNAP_RADIUS);
        activeSceneRefs.tiaraSocketMesh.scale.setScalar(tiaraHit ? 1.45 : 1.0);
      }

      if (match.dropDistance <= global.GameState.SNAP_RADIUS && match.worldPos) {
        dragPreviewGroup.position.lerp(match.worldPos, 0.65);
      }
      return match;
    }

    function endOrnamentDrag() {
      dragPreviewGroup.visible = false;
      for (var i = 0; i < activeSceneRefs.socketEntries.length; i++) {
        activeSceneRefs.socketEntries[i].halo.scale.setScalar(1.0);
      }
      if (activeSceneRefs.tiaraSocketMesh) {
        activeSceneRefs.tiaraSocketMesh.scale.setScalar(1.0);
      }
    }

    function pickCastleSocketAtPoint(clientX, clientY, state) {
      var m = findNearestSocketForPointer('gem_window', clientX, clientY, state);
      if (m.slotId >= 0 && m.dropDistance <= 1.55) {
        return m.slotId;
      }
      return -1;
    }

    function orbitByDelta(dxPx, dyPx) {
      camState.goalAzimuth -= dxPx * 0.0058;
      camState.goalElevation = Math.max(0.14, Math.min(1.16, camState.goalElevation + dyPx * 0.0046));
    }

    function zoomByDelta(delta) {
      camState.goalDistance = Math.max(11.5, Math.min(26.5, camState.goalDistance + delta));
    }

    function cycleCameraPreset() {
      camState.presetIndex = (camState.presetIndex + 1) % CAMERA_PRESETS.length;
      var p = CAMERA_PRESETS[camState.presetIndex];
      camState.goalTarget.set(p.tx, p.ty, p.tz);
      camState.goalAzimuth = p.az;
      camState.goalElevation = p.el;
      camState.goalDistance = p.dist;
    }

    function resetCameraToDefault() {
      camState.presetIndex = 0;
      var p = CAMERA_PRESETS[0];
      camState.goalTarget.set(p.tx, p.ty, p.tz);
      camState.goalAzimuth = p.az;
      camState.goalElevation = p.el;
      camState.goalDistance = p.dist;
    }

    var elapsed = 0;
    function updateFrame(dt, state) {
      var clampedDt = Math.min(0.05, Math.max(0.001, dt));
      elapsed += clampedDt;

      var camLerp = 1 - Math.exp(-8.5 * clampedDt);
      camState.azimuth += (camState.goalAzimuth - camState.azimuth) * camLerp;
      camState.elevation += (camState.goalElevation - camState.elevation) * camLerp;
      camState.distance += (camState.goalDistance - camState.distance) * camLerp;
      camState.target.lerp(camState.goalTarget, camLerp);
      syncCameraImmediate();

      var pulse = 1.0 + Math.sin(elapsed * 3.8) * 0.11;
      for (var s = 0; s < activeSceneRefs.socketEntries.length; s++) {
        var halo = activeSceneRefs.socketEntries[s].halo;
        if (halo.visible && halo.scale.x < 1.25) {
          halo.scale.setScalar(pulse);
        }
      }
      if (activeSceneRefs.tiaraSocketMesh && activeSceneRefs.tiaraSocketMesh.visible) {
        activeSceneRefs.tiaraSocketMesh.rotation.z = elapsed * 0.9;
      }

      for (var om = 0; om < activeSceneRefs.placedOrnamentMeshes.length; om++) {
        var mesh = activeSceneRefs.placedOrnamentMeshes[om];
        if (mesh.scale.x < 0.995) {
          var nextS = mesh.scale.x + (1.0 - mesh.scale.x) * Math.min(1, clampedDt * 12);
          mesh.scale.setScalar(nextS);
        }
      }

      for (var b = 0; b < activeSceneRefs.animatedBanners.length; b++) {
        var cloth = activeSceneRefs.animatedBanners[b];
        var posAttr = cloth.geometry.attributes.position;
        var base = cloth.userData.basePositions;
        for (var vi = 0; vi < posAttr.count; vi++) {
          var bx = base[vi * 3];
          var wave = Math.sin(elapsed * 4.5 - bx * 4.2 + b) * 0.08 * ((bx + 0.48) / 0.95);
          posAttr.setZ(vi, wave);
        }
        posAttr.needsUpdate = true;
      }

      if (activeSceneRefs.castleSparkleMotesIM) {
        var activeMotes = activeSceneRefs.castleSparkleMotesIM.count;
        for (var mi = 0; mi < activeMotes; mi++) {
          var seed = activeSceneRefs.sparkleMoteSeeds[mi];
          var a = seed.angle + elapsed * seed.speed;
          dummy.position.set(
            CASTLE_POS.x - 0.15 + Math.cos(a) * seed.radius,
            seed.heightBase + Math.sin(elapsed * 2.2 + mi) * 0.22,
            CASTLE_POS.z - 0.15 + Math.sin(a) * seed.radius
          );
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(0.75 + Math.sin(elapsed * 5 + mi) * 0.35);
          dummy.updateMatrix();
          activeSceneRefs.castleSparkleMotesIM.setMatrixAt(mi, dummy.matrix);
        }
        activeSceneRefs.castleSparkleMotesIM.instanceMatrix.needsUpdate = true;
      }

      for (var bp = activeSceneRefs.burstParticles.length - 1; bp >= 0; bp--) {
        var part = activeSceneRefs.burstParticles[bp];
        part.life -= clampedDt * 1.45;
        if (part.life <= 0) {
          stageGroup.remove(part.mesh);
          activeSceneRefs.burstParticles.splice(bp, 1);
        } else {
          part.mesh.position.addScaledVector(part.vel, clampedDt);
          part.vel.y -= 3.6 * clampedDt;
          part.mesh.scale.setScalar(part.life * 1.4);
        }
      }

      if (state) {
        for (var h = 0; h < state.houses.length; h++) {
          var hs = state.houses[h];
          var hRef = activeSceneRefs.houseEntries[h];
          if (!hRef) continue;

          hRef.currentRoofTilt += (hs.roofTiltRad - hRef.currentRoofTilt) * Math.min(1, clampedDt * 4.5);
          hRef.currentSignTilt += (hs.signTiltRad - hRef.currentSignTilt) * Math.min(1, clampedDt * 4.5);

          hRef.roofPivot.rotation.z = hRef.currentRoofTilt;
          hRef.roofPivot.rotation.x = Math.abs(hRef.currentRoofTilt) * 0.42;
          hRef.roofPivot.position.y = 1.21 - Math.abs(hRef.currentRoofTilt) * 0.18;

          var windSway = hs.isLit ? Math.sin(elapsed * 1.8 + h) * 0.03 : Math.sin(elapsed * 2.6 + h) * 0.09;
          hRef.signPivot.rotation.z = hRef.currentSignTilt + windSway;
        }

        for (var st = 0; st < state.stalls.length; st++) {
          var stState = state.stalls[st];
          var stRef = activeSceneRefs.stallEntries[st];
          if (!stRef) continue;
          stRef.currentTilt += (stState.frameTiltRad - stRef.currentTilt) * Math.min(1, clampedDt * 4.5);
          stRef.frameGroup.rotation.z = stRef.currentTilt;
        }

        if (activeSceneRefs.wellWaterMesh) {
          var targetWellY = 0.16 + state.waterLevelRatio * 0.28;
          activeSceneRefs.wellWaterMesh.position.y += (targetWellY - activeSceneRefs.wellWaterMesh.position.y) * Math.min(1, clampedDt * 4);
          activeSceneRefs.wellWaterMesh.visible = state.waterLevelRatio > 0.02;
        }
        if (activeSceneRefs.canalWaterMesh) {
          var targetCanalY = 0.02 + state.waterLevelRatio * 0.09;
          activeSceneRefs.canalWaterMesh.position.y += (targetCanalY - activeSceneRefs.canalWaterMesh.position.y) * Math.min(1, clampedDt * 4);
          activeSceneRefs.canalWaterMesh.visible = state.waterLevelRatio > 0.02;
        }

        if (activeSceneRefs.townFlowerBlossomsIM) {
          var bIdx = 0;
          for (var fp = 0; fp < activeSceneRefs.flowerPotCoords.length; fp++) {
            var potInfo = activeSceneRefs.flowerPotCoords[fp];
            var blooming = state.houses[potInfo.houseId] && state.houses[potInfo.houseId].flowersBlooming;
            var bScale = blooming ? 0.72 : 0.0001;
            for (var sub = 0; sub < 3; sub++) {
              var subAng = (sub / 3) * Math.PI * 2;
              dummy.position.set(
                potInfo.pos.x + Math.cos(subAng) * 0.06,
                potInfo.pos.y + (sub === 0 ? 0.04 : 0.01),
                potInfo.pos.z + Math.sin(subAng) * 0.06
              );
              dummy.rotation.set(0, 0, 0);
              dummy.scale.setScalar(bScale);
              dummy.updateMatrix();
              activeSceneRefs.townFlowerBlossomsIM.setMatrixAt(bIdx++, dummy.matrix);
            }
          }
          activeSceneRefs.townFlowerBlossomsIM.instanceMatrix.needsUpdate = true;
        }

        if (activeSceneRefs.chimneySmokeIM) {
          for (var sm = 0; sm < activeSceneRefs.smokeParticles.length; sm++) {
            var sp = activeSceneRefs.smokeParticles[sm];
            var hEntry = activeSceneRefs.houseEntries[sp.houseIndex];
            var hState = state.houses[sp.houseIndex];
            sp.age += clampedDt * sp.speed;
            if (sp.age >= 1.0) sp.age -= 1.0;

            if (!hState || !hState.smokeActive || !hEntry) {
              dummy.scale.setScalar(0.0001);
              dummy.position.set(0, -10, 0);
            } else {
              var lift = sp.age * 1.45;
              dummy.position.set(
                hEntry.chimneyTop.x + Math.sin(elapsed * 1.6 + sm) * 0.14 * sp.age,
                hEntry.chimneyTop.y + lift,
                hEntry.chimneyTop.z + sp.age * 0.25
              );
              dummy.scale.setScalar(Math.sin(sp.age * Math.PI) * 1.15);
            }
            dummy.updateMatrix();
            activeSceneRefs.chimneySmokeIM.setMatrixAt(sm, dummy.matrix);
          }
          activeSceneRefs.chimneySmokeIM.instanceMatrix.needsUpdate = true;
        }

        if (activeSceneRefs.citizenBodyIM && activeSceneRefs.citizenHeadIM) {
          for (var c = 0; c < state.citizens.length; c++) {
            var cit = state.citizens[c];
            var path = activeSceneRefs.citizenPaths[c];
            var cScale = 1.0;
            var bob = 0;

            if (cit.status === 'STROLLING') {
              var danceBoost = state.phase === 'TERMINAL_HARMONY' ? 1.85 : 1.0;
              path.angle += clampedDt * path.speed * danceBoost;
              path.pos.set(
                TOWN_POS.x + Math.cos(path.angle) * path.radius,
                0,
                TOWN_POS.z + Math.sin(path.angle) * path.radius
              );
              bob = Math.abs(Math.sin(elapsed * 6.5 * danceBoost + c)) * 0.08;
            } else if (cit.status === 'DEPARTING_GATE') {
              cit.exitProgress += clampedDt * 0.30;
              path.pos.lerp(TOWN_GATE_EXIT, Math.min(1, clampedDt * 1.35));
              bob = Math.abs(Math.sin(elapsed * 4.2 + c)) * 0.04;
              if (cit.exitProgress >= 0.85) {
                cScale = Math.max(0.0001, (1.0 - cit.exitProgress) / 0.15);
              }
              if (cit.exitProgress >= 1.0) {
                cit.status = 'GONE';
                cScale = 0.0001;
              }
            } else {
              cScale = 0.0001;
            }

            dummy.position.set(path.pos.x, 0.02 + bob, path.pos.z);
            dummy.rotation.set(0, -path.angle, Math.sin(elapsed * 5 + c) * 0.06);
            dummy.scale.setScalar(cScale);
            dummy.updateMatrix();
            activeSceneRefs.citizenBodyIM.setMatrixAt(c, dummy.matrix);

            dummy.position.set(path.pos.x, 0.54 + bob, path.pos.z);
            dummy.scale.setScalar(cScale);
            dummy.updateMatrix();
            activeSceneRefs.citizenHeadIM.setMatrixAt(c, dummy.matrix);
          }
          activeSceneRefs.citizenBodyIM.instanceMatrix.needsUpdate = true;
          activeSceneRefs.citizenHeadIM.instanceMatrix.needsUpdate = true;
        }

        if (activeSceneRefs.harmonyLanternsGroup && activeSceneRefs.harmonyLanternsGroup.visible) {
          for (var hl = 0; hl < activeSceneRefs.harmonyLanternSeeds.length; hl++) {
            var ls = activeSceneRefs.harmonyLanternSeeds[hl];
            var rise = ((elapsed * 0.55 + ls.phase) % 7.5);
            ls.mesh.position.set(
              ls.baseX + Math.sin(elapsed * 0.9 + ls.phase) * 0.45,
              0.8 + rise,
              ls.baseZ + Math.cos(elapsed * 0.8 + ls.phase) * 0.45
            );
          }
        }
      }

      renderer.render(scene, camera);
    }

    function handleResize() {
      var w = containerEl.clientWidth || window.innerWidth;
      var h = containerEl.clientHeight || window.innerHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }

    return {
      renderer: renderer,
      scene: scene,
      camera: camera,
      materialCatalog: texSystem.materialCatalog,
      buildStageScene: buildStageScene,
      applyStateToScene: applyStateToScene,
      beginOrnamentDrag: beginOrnamentDrag,
      updateOrnamentDrag: updateOrnamentDrag,
      endOrnamentDrag: endOrnamentDrag,
      pickCastleSocketAtPoint: pickCastleSocketAtPoint,
      orbitByDelta: orbitByDelta,
      zoomByDelta: zoomByDelta,
      cycleCameraPreset: cycleCameraPreset,
      resetCameraToDefault: resetCameraToDefault,
      updateFrame: updateFrame,
      handleResize: handleResize
    };
  }

  global.GameWorld = {
    createWorld: createWorld
  };
})(window);
