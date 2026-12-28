/**
 * True-3D Three.js World, PS4-Grade Miniature Diorama Renderer & Interactive Raycaster
 * - PerspectiveCamera with dynamic zoom FOV (37°..44°), drag parallax (±0.035 / ±0.022 rad), 360° orbit & 3 HUD-safe presets
 * - Tight 2048x2048 PCFSoftShadowMap frustum (normalBias 0.014), balanced 3-point lighting & multi-tier rounded-rect/radial AO
 * - ACESFilmicToneMapping (exposure 0.96), 3-stop OKLCH sky dome (48x32), 9 drifting 3D cloud clusters & 2-layer horizon mountains
 * - Sculpted natural rock cliff + 12 boulders + dressed-stone retaining wall + 8 buttresses + 14-step stone staircase
 * - Architectural corbel balconies & terrace pedestals (0 floating sockets), castle portal/windows/cornices,
 *   grounded house plinths, recessed mullioned windows with sills & shutters, and 40 non-clone 3-type organic trees
 */
(function (global) {
  'use strict';

  var CASTLE_POS = new THREE.Vector3(-4.15, 1.85, -1.85);
  var TOWN_POS = new THREE.Vector3(3.35, 0.0, 1.15);
  var TOWN_GATE_EXIT = new THREE.Vector3(9.6, 0.0, 5.4);

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function createWorld(containerEl) {
    var C = global.GameColors;
    var P = C.PALETTE;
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
    renderer.toneMappingExposure = 0.96;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    containerEl.appendChild(renderer.domElement);

    var scene = new THREE.Scene();
    var fogColor = new THREE.Color(P.skyHorizonWarm);
    scene.fog = new THREE.Fog(fogColor, 32, 88);

    // Studio Reflection Environment (PMREMGenerator) for clearcoat tiles, gold, crystal & water
    var pmremGenerator = new THREE.PMREMGenerator(renderer);
    if (pmremGenerator.compileCubemapShader) {
      pmremGenerator.compileCubemapShader();
    }
    var roomEnvScene = G.createRoomEnvironmentScene();
    var envRT = pmremGenerator.fromScene(roomEnvScene, 0.04);
    scene.environment = envRT.texture;

    // PerspectiveCamera with dynamic zoom FOV (37°..44°) & drag parallax
    var camera = new THREE.PerspectiveCamera(39.8, width / height, 0.4, 220);
    var camState = {
      target: new THREE.Vector3(0.45, 2.58, 0.10),
      goalTarget: new THREE.Vector3(0.45, 2.58, 0.10),
      azimuth: 0.20,
      goalAzimuth: 0.20,
      elevation: 0.39,
      goalElevation: 0.39,
      distance: 23.6,
      goalDistance: 23.6,
      parallaxAz: 0.0,
      goalParallaxAz: 0.0,
      parallaxEl: 0.0,
      goalParallaxEl: 0.0,
      presetIndex: 0
    };

    var CAMERA_PRESETS = [
      // 0: Balanced Scenic Diorama (HUD-safe across 1194x834 iPad & 16:9: crown y>=79px, houses/gate y<=h-118px)
      { tx: 0.45, ty: 2.58, tz: 0.10, az: 0.20, el: 0.39, dist: 23.6 },
      // 1: Through-the-Castle-Window Angle (Looking past/through the open loggia arch down into the town)
      { tx: -0.35, ty: 3.05, tz: -0.10, az: -0.74, el: 0.25, dist: 21.6 },
      // 2: Town Plaza & Castle Panorama Inspection Angle (HUD-safe closer focus on town roofs, canal & plaza)
      { tx: 1.15, ty: 2.98, tz: 0.25, az: -0.32, el: 0.34, dist: 20.6 }
    ];

    function syncCameraImmediate() {
      var zoomT = clamp((26.5 - camState.distance) / (26.5 - 11.5), 0, 1);
      var targetFov = 37.0 + zoomT * 7.0;
      if (Math.abs(camera.fov - targetFov) > 0.005) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }

      var effAz = camState.azimuth + camState.parallaxAz;
      var effEl = clamp(camState.elevation + camState.parallaxEl, 0.12, 1.18);
      var cosEl = Math.cos(effEl);
      camera.position.set(
        camState.target.x + Math.sin(effAz) * cosEl * camState.distance,
        camState.target.y + Math.sin(effEl) * camState.distance,
        camState.target.z + Math.cos(effAz) * cosEl * camState.distance
      );
      camera.lookAt(camState.target);
    }
    syncCameraImmediate();

    // Procedural Sobel-PBR Texture Bank & Material System
    var maxAniso = (renderer.capabilities && renderer.capabilities.getMaxAnisotropy)
      ? renderer.capabilities.getMaxAnisotropy()
      : 8;
    var texSystem = global.GameTextures.createTextureBank(maxAniso);
    var M = texSystem.materials;

    // Contact Shadow Decal Materials (Radial for round structures + Rounded-Rect SDF for rectangular buildings)
    var contactShadowMat = new THREE.MeshBasicMaterial({
      map: texSystem.bank.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.88
    });
    contactShadowMat.name = 'contactShadowDecalMat';

    var rectShadowMat = new THREE.MeshBasicMaterial({
      map: texSystem.bank.roundedRectShadow,
      transparent: true,
      depthWrite: false,
      opacity: 1.0
    });
    rectShadowMat.name = 'roundedRectShadowDecalMat';

    function makeContactShadow(rx, rz, yOffset) {
      var plane = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), contactShadowMat);
      plane.rotation.x = -Math.PI * 0.5;
      plane.position.y = typeof yOffset === 'number' ? yOffset : 0.042;
      plane.renderOrder = 1;
      return plane;
    }

    function makeRectContactShadow(footprintW, footprintD, yOffset) {
      // Footprint * 1.18 soft AO penumbra using SDF rounded-rect decal (core opacity 0.68)
      var plane = new THREE.Mesh(
        new THREE.PlaneGeometry(footprintW * 1.42, footprintD * 1.42),
        rectShadowMat
      );
      plane.rotation.x = -Math.PI * 0.5;
      plane.position.y = typeof yOffset === 'number' ? yOffset : 0.042;
      plane.renderOrder = 1;
      return plane;
    }

    // 3-Stop OKLCH Atmospheric Sky Dome (48x32 segments, radius 118m)
    var skyGeom = new THREE.SphereGeometry(118, 48, 32);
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

    // 9 Drifting 3D Volumetric Cloud Clusters (radius 38..52m, height 10..22m, drift 0.008 rad/s)
    var cloudRingGroup = new THREE.Group();
    scene.add(cloudRingGroup);
    var cloudPuffGeom = new THREE.SphereGeometry(1.0, 20, 16);
    var CLOUD_PUFF_OFFSETS = [
      { x: 0.0, y: 0.0, z: 0.0, sx: 2.6, sy: 1.15, sz: 1.7 },
      { x: -1.9, y: -0.18, z: 0.25, sx: 1.9, sy: 0.92, sz: 1.4 },
      { x: 2.0, y: -0.14, z: -0.2, sx: 2.0, sy: 0.96, sz: 1.45 },
      { x: -0.85, y: 0.58, z: -0.15, sx: 1.65, sy: 1.05, sz: 1.3 },
      { x: 0.95, y: 0.48, z: 0.18, sx: 1.55, sy: 0.98, sz: 1.25 },
      { x: 0.1, y: -0.25, z: 0.95, sx: 1.75, sy: 0.80, sz: 1.2 }
    ];
    for (var clIdx = 0; clIdx < 9; clIdx++) {
      var clAng = (clIdx / 9) * Math.PI * 2 + 0.28;
      var clRad = 39.5 + (clIdx % 3) * 5.2;
      var clY = 11.8 + ((clIdx * 5) % 4) * 2.6;
      var cluster = new THREE.Group();
      cluster.position.set(Math.cos(clAng) * clRad, clY, Math.sin(clAng) * clRad);
      cluster.rotation.y = -clAng + Math.PI * 0.5;
      var cScale = 0.88 + (clIdx % 3) * 0.22;
      cluster.scale.setScalar(cScale);

      for (var pf = 0; pf < CLOUD_PUFF_OFFSETS.length; pf++) {
        var po = CLOUD_PUFF_OFFSETS[pf];
        var puff = new THREE.Mesh(cloudPuffGeom, M.skyCloudClusterMat);
        puff.position.set(po.x, po.y, po.z);
        puff.scale.set(po.sx, po.sy, po.sz);
        cluster.add(puff);
      }
      cloudRingGroup.add(cluster);
    }

    function updateSkyColors(townAliveRatio) {
      var zenBright = new THREE.Color(P.skyZenithBright);
      var zenDark = new THREE.Color(P.skyZenithDark);
      var midBright = new THREE.Color(P.skyMidBright);
      var midDark = new THREE.Color(P.skyMidDark);
      var horWarm = new THREE.Color(P.skyHorizonWarm);
      var horCold = new THREE.Color(P.skyHorizonCold);

      var dayFactor = clamp(townAliveRatio, 0, 1);
      var skyMix = 0.12 + dayFactor * 0.88;
      var zenith = zenDark.clone().lerp(zenBright, skyMix);
      var midSky = midDark.clone().lerp(midBright, skyMix);
      var horizon = horCold.clone().lerp(horWarm, dayFactor);
      scene.fog.color.copy(horizon);

      var colAttr = skyGeom.attributes.color;
      var tmp = new THREE.Color();
      for (var i = 0; i < skyPos.count; i++) {
        var yNorm = clamp((skyPos.getY(i) + 4.0) / 106.0, 0, 1);
        if (yNorm < 0.34) {
          var tLow = yNorm / 0.34;
          tmp.copy(horizon).lerp(midSky, Math.pow(tLow, 0.82));
        } else {
          var tHigh = (yNorm - 0.34) / 0.66;
          tmp.copy(midSky).lerp(zenith, Math.pow(tHigh, 0.78));
        }
        colAttr.setXYZ(i, tmp.r, tmp.g, tmp.b);
      }
      colAttr.needsUpdate = true;

      // Sync distant hills, mountain silhouettes & drifting clouds with twilight/night progression
      M.farPastureHillMat.color.copy(new THREE.Color(P.farHillNightHex)).lerp(new THREE.Color(P.farHillSageHex), 0.18 + dayFactor * 0.82);
      M.farMountainRangeMat.color.copy(new THREE.Color(P.farMountainNightHex)).lerp(new THREE.Color(P.farMountainDayHex), 0.15 + dayFactor * 0.85);
      M.skyCloudClusterMat.color.copy(new THREE.Color(P.cloudNightHex)).lerp(new THREE.Color(P.cloudDayHex), 0.16 + dayFactor * 0.84);
    }

    // 3-Point Diorama Lighting + Tight Stage-Fitted 2048 Shadow Map (eliminates shadow washout & Peter-Panning)
    var hemiLight = new THREE.HemisphereLight(0xffeaf4, 0x262033, 0.40);
    scene.add(hemiLight);

    var dirLight = new THREE.DirectionalLight(0xfff0dd, 1.22);
    dirLight.position.set(10.5, 17.5, 12.0);
    dirLight.target.position.set(-0.3, 1.0, -0.2);
    scene.add(dirLight.target);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.camera.near = 3.0;
    dirLight.shadow.camera.far = 42.0;
    dirLight.shadow.camera.left = -13.5;
    dirLight.shadow.camera.right = 13.5;
    dirLight.shadow.camera.top = 12.5;
    dirLight.shadow.camera.bottom = -11.5;
    dirLight.shadow.bias = -0.00018;
    dirLight.shadow.normalBias = 0.014;
    scene.add(dirLight);

    // Cool Rim Backlight to sculpt spires, roof tiles & tree canopy silhouettes
    var rimLight = new THREE.DirectionalLight(0xcfd8ff, 0.32);
    rimLight.position.set(-13, 10, -14);
    rimLight.castShadow = false;
    scene.add(rimLight);

    // Restrained warm town plaza bounce light (preserves crisp solar cast shadows!)
    var townWarmLight = new THREE.PointLight(0xffb458, 0.68, 11.5, 2.0);
    townWarmLight.position.set(TOWN_POS.x, 1.35, TOWN_POS.z);
    scene.add(townWarmLight);

    // Gentle castle radiance accent light
    var castleGlowLight = new THREE.PointLight(0xffdfef, 0.38, 15.0, 1.8);
    castleGlowLight.position.set(CASTLE_POS.x, CASTLE_POS.y + 3.6, CASTLE_POS.z + 1.1);
    scene.add(castleGlowLight);

    updateSkyColors(1.0);

    // =========================================================================
    // STATIC TERRAIN, DISTANT HORIZON RINGS, COBBLE PLAZA, CLIFF & 3-TYPE FOREST
    // =========================================================================
    var terrainGroup = new THREE.Group();
    scene.add(terrainGroup);
    var dummy = new THREE.Object3D();

    // Playfield Meadow Base (pure grass & clover, repeat 8x8)
    var mainGround = new THREE.Mesh(new THREE.CylinderGeometry(26.5, 27.5, 1.4, 64), M.groundTerrainMat);
    mainGround.position.set(0.5, -0.7, 0);
    mainGround.receiveShadow = true;
    terrainGroup.add(mainGround);

    // Seamless Outer Meadow Skirt (r = 25.8m -> 92m, eliminates hard circular grass disc edge)
    var outerSkirt = new THREE.Mesh(G.createOuterMeadowSkirtGeometry(25.8, 92.0, 14, 72), M.outerMeadowSkirtMat);
    terrainGroup.add(outerSkirt);

    // Layer 1: Mid-Ground Rolling Sage Pasture Hills (r = 33..49m, height 2.2..5.5m, front corridor open)
    var midHillsMesh = new THREE.Mesh(
      G.createDistantRingTerrainGeometry(33.0, 49.0, 2.2, 5.5, 10, 96, 17, 0.12),
      M.farPastureHillMat
    );
    terrainGroup.add(midHillsMesh);

    // Distant Hilltop Copse Tree Silhouettes perched along mid-ground hills
    var distantCopseGeom = G.createConiferTreeLathe(0.85, 2.15);
    var COPSE_COORDS = [];
    for (var dc = 0; dc < 30; dc++) {
      var cAng = (dc / 30) * Math.PI * 2 + 0.18;
      var cRad = 36.5 + (dc % 3) * 2.8;
      var cx = Math.cos(cAng) * cRad + 0.5;
      var cz = Math.sin(cAng) * cRad;
      if (cz > 13.5 && Math.abs(cx) < 15.0) continue;
      var ridgeWave = 0.50 + 0.24 * Math.sin(cAng * 4 + 17 * 1.3) + 0.16 * Math.cos(cAng * 7 - 17 * 2.1);
      var hillY = 0.45 + (2.2 + 3.3 * clamp(ridgeWave, 0.05, 1.0)) * 0.52;
      COPSE_COORDS.push({ x: cx, y: hillY, z: cz, s: 0.72 + (dc % 4) * 0.16 });
    }
    var distantCopseIM = new THREE.InstancedMesh(distantCopseGeom, M.farPastureHillMat, COPSE_COORDS.length);
    var copseCol = new THREE.Color(P.farHillTreeHex);
    for (var dci = 0; dci < COPSE_COORDS.length; dci++) {
      var cp = COPSE_COORDS[dci];
      dummy.position.set(cp.x, cp.y, cp.z);
      dummy.rotation.set(0, dci * 1.1, 0);
      dummy.scale.setScalar(cp.s);
      dummy.updateMatrix();
      distantCopseIM.setMatrixAt(dci, dummy.matrix);
      if (distantCopseIM.setColorAt) distantCopseIM.setColorAt(dci, copseCol);
    }
    if (distantCopseIM.instanceColor) distantCopseIM.instanceColor.needsUpdate = true;
    terrainGroup.add(distantCopseIM);

    // Layer 2: Far Atmospheric Mountain Silhouette Ring (r = 53..76m, height 6.0..13.5m)
    var farMountainsMesh = new THREE.Mesh(
      G.createDistantRingTerrainGeometry(53.0, 76.0, 6.0, 13.5, 10, 112, 43, 0.20),
      M.farMountainRangeMat
    );
    terrainGroup.add(farMountainsMesh);

    // Raised 3D Cobblestone Town Plaza (radius 5.6m, thickness 0.07m, top y = 0.035m, 1 stone ~ 0.19m)
    var townPlazaMesh = new THREE.Mesh(G.createCobblePlazaGeometry(5.6, 0.07), M.townCobblePlazaMat);
    townPlazaMesh.position.set(TOWN_POS.x, 0.0, TOWN_POS.z);
    townPlazaMesh.receiveShadow = true;
    terrainGroup.add(townPlazaMesh);

    // Curved 3D Cobblestone Ribbon Road (width 1.75m, thickness 0.06m, 36 segments: Stair Foot -> Canal Bridge -> Plaza -> Outer Gate)
    var ribbonRoadMesh = new THREE.Mesh(
      G.createRibbonRoadGeometry([
        [0.45, 0.95],
        [1.55, 1.32],
        [2.15, 1.30],
        [3.35, 1.15],
        [5.40, 2.40],
        [7.25, 3.72],
        [8.60, 4.70],
        [10.50, 6.05]
      ], 1.75, 0.06, 36),
      M.townCobbleRoadMat
    );
    ribbonRoadMesh.receiveShadow = true;
    terrainGroup.add(ribbonRoadMesh);

    // =========================================================================
    // CASTLE HILLTOP: NATURAL ROCK CLIFF + BOULDERS + MASONRY WALL + 14-STEP STAIRS
    // =========================================================================
    var cliffRockMesh = new THREE.Mesh(
      G.createCliffRockGeometry(4.62, 5.75, 1.56, 48, 10),
      M.cliffRockStrataMat
    );
    cliffRockMesh.position.set(CASTLE_POS.x, 0.63, CASTLE_POS.z);
    cliffRockMesh.castShadow = true;
    cliffRockMesh.receiveShadow = true;
    terrainGroup.add(cliffRockMesh);

    var cliffAO = makeContactShadow(6.2, 6.2, 0.038);
    cliffAO.position.x = CASTLE_POS.x;
    cliffAO.position.z = CASTLE_POS.z;
    terrainGroup.add(cliffAO);

    // 12 Chamfered Foothill Boulders nestled around the cliff base (skipping stair approach angle ~0.55 rad)
    var boulderGeoms = [
      G.createChamferedBoulderGeometry(101),
      G.createChamferedBoulderGeometry(207),
      G.createChamferedBoulderGeometry(319)
    ];
    var stairAzimuth = 0.55; // direction from CASTLE_POS toward TOWN_POS
    for (var bi = 0; bi < 13; bi++) {
      var bAng = (bi / 13) * Math.PI * 2 + 0.12;
      var angDiff = Math.atan2(Math.sin(bAng - stairAzimuth), Math.cos(bAng - stairAzimuth));
      if (Math.abs(angDiff) < 0.36) continue; // keep 12 boulders, leaving stair landing completely clear

      var bRad = 5.18 + (bi % 3) * 0.36;
      var bx = CASTLE_POS.x + Math.cos(bAng) * bRad;
      var bz = CASTLE_POS.z + Math.sin(bAng) * bRad;
      var bScale = 0.42 + ((bi * 5) % 4) * 0.13;

      var boulder = new THREE.Mesh(boulderGeoms[bi % 3], M.cliffRockStrataMat);
      boulder.position.set(bx, bScale * 0.32, bz);
      boulder.rotation.set((bi % 3) * 0.18, bAng * 1.7, ((bi + 1) % 3) * 0.15);
      boulder.scale.set(bScale * 1.18, bScale * 0.85, bScale);
      boulder.castShadow = true;
      boulder.receiveShadow = true;
      terrainGroup.add(boulder);

      var bShadow = makeContactShadow(bScale * 1.25, bScale * 1.15, 0.039);
      bShadow.position.x = bx;
      bShadow.position.z = bz;
      terrainGroup.add(bShadow);
    }

    // Upper Dressed-Stone Castle Retaining Wall (y = 1.12 .. 1.85)
    var retainingWall = new THREE.Mesh(
      new THREE.CylinderGeometry(4.36, 4.56, 0.74, 48),
      M.dressedFieldstoneMat
    );
    retainingWall.position.set(CASTLE_POS.x, 1.48, CASTLE_POS.z);
    retainingWall.castShadow = true;
    retainingWall.receiveShadow = true;
    terrainGroup.add(retainingWall);

    // 8 Sloped Stone Buttresses clasping the cliff-to-wall perimeter
    var buttressGeom = G.createRoundedBoxGeometry(0.44, 0.92, 0.48, 0.04, 3, 'world', 1.8);
    for (var bti = 0; bti < 8; bti++) {
      // Distribute 8 buttresses cleanly across the 308° arc outside the stair gateway
      var btAng = stairAzimuth + 0.46 + (bti / 7) * (Math.PI * 2 - 0.92);
      var btx = CASTLE_POS.x + Math.cos(btAng) * 4.44;
      var btz = CASTLE_POS.z + Math.sin(btAng) * 4.44;
      var buttress = new THREE.Mesh(buttressGeom, M.dressedFieldstoneMat);
      buttress.position.set(btx, 1.44, btz);
      buttress.rotation.y = Math.atan2(Math.cos(btAng), Math.sin(btAng));
      buttress.rotation.x = 0.14;
      buttress.castShadow = true;
      buttress.receiveShadow = true;
      terrainGroup.add(buttress);
    }

    // Hilltop Grassy Terrace Surface (top precisely at y = 1.85 = CASTLE_POS.y)
    var terraceGrass = new THREE.Mesh(
      new THREE.CylinderGeometry(4.28, 4.32, 0.14, 48),
      M.groundTerrainMat
    );
    terraceGrass.position.set(CASTLE_POS.x, 1.78, CASTLE_POS.z);
    terraceGrass.receiveShadow = true;
    terrainGroup.add(terraceGrass);

    // Stone Forecourt Apron Paving on Hilltop Terrace linking Keep Porch, Loggia & Staircase Top
    var forecourtSlab = new THREE.Mesh(
      G.createRoundedBoxGeometry(3.45, 0.06, 3.15, 0.025, 3, 'world', 2.0),
      M.dressedFieldstoneMat
    );
    forecourtSlab.position.set(CASTLE_POS.x + 0.65, 1.832, CASTLE_POS.z + 1.05);
    forecourtSlab.rotation.y = 0.42;
    forecourtSlab.receiveShadow = true;
    terrainGroup.add(forecourtSlab);

    // Low Stone Parapet Rim around Hilltop Edge (r = 4.30m, height 0.22m, opening for staircase portal)
    var parapetSegGeom = G.createRoundedBoxGeometry(0.98, 0.22, 0.28, 0.035, 3, 'world', 1.8);
    var parapetCount = 24;
    for (var pi = 0; pi < parapetCount; pi++) {
      var pAng = (pi / parapetCount) * Math.PI * 2;
      var pDiff = Math.atan2(Math.sin(pAng - stairAzimuth), Math.cos(pAng - stairAzimuth));
      if (Math.abs(pDiff) < 0.24) continue; // clean gateway opening for the 14-step staircase
      var px = CASTLE_POS.x + Math.cos(pAng) * 4.26;
      var pz = CASTLE_POS.z + Math.sin(pAng) * 4.26;
      var parapet = new THREE.Mesh(parapetSegGeom, M.dressedFieldstoneMat);
      parapet.position.set(px, 1.95, pz);
      parapet.rotation.y = Math.atan2(Math.cos(pAng), Math.sin(pAng));
      parapet.castShadow = true;
      parapet.receiveShadow = true;
      terrainGroup.add(parapet);
    }

    // Continuous 14-Step Grounded Stone Staircase + Left/Right Stringer Walls & Newel Posts
    var stairDirX = Math.cos(stairAzimuth);
    var stairDirZ = Math.sin(stairAzimuth);
    var stairSideX = -stairDirZ;
    var stairSideZ = stairDirX;
    var stairRotY = Math.atan2(stairDirX, stairDirZ);
    var stairStartR = 4.06;
    var stairSpan = 2.66;
    var totalSteps = 14;

    var stepBlockGeom = G.createRoundedBoxGeometry(1.26, 0.44, 0.38, 0.03, 3, 'world', 1.6);
    var stringerCheekGeom = G.createRoundedBoxGeometry(0.22, 0.62, 0.40, 0.03, 3, 'world', 1.6);
    var newelPostGeom = G.createRoundedBoxGeometry(0.32, 0.58, 0.32, 0.04, 3, 'world', 1.6);
    var newelCapGeom = new THREE.SphereGeometry(0.14, 20, 16);

    for (var stIdx = 0; stIdx < totalSteps; stIdx++) {
      var stFrac = (stIdx + 0.5) / totalSteps;
      var curR = stairStartR + stFrac * stairSpan;
      var sx = CASTLE_POS.x + stairDirX * curR;
      var sz = CASTLE_POS.z + stairDirZ * curR;
      var stepTopY = 1.85 - (stIdx + 1) * (1.815 / totalSteps);

      var stepMesh = new THREE.Mesh(stepBlockGeom, M.dressedFieldstoneMat);
      stepMesh.position.set(sx, stepTopY - 0.22, sz);
      stepMesh.rotation.y = stairRotY;
      stepMesh.castShadow = true;
      stepMesh.receiveShadow = true;
      terrainGroup.add(stepMesh);

      // Left & Right Stone Stringer Side Walls rising cleanly alongside every step
      [-0.72, 0.72].forEach(function (sideOff) {
        var cheek = new THREE.Mesh(stringerCheekGeom, M.dressedFieldstoneMat);
        cheek.position.set(
          sx + stairSideX * sideOff,
          stepTopY - 0.10,
          sz + stairSideZ * sideOff
        );
        cheek.rotation.y = stairRotY;
        cheek.castShadow = true;
        cheek.receiveShadow = true;
        terrainGroup.add(cheek);
      });
    }

    // 4 Carved Stone Newel Posts (2 framing upper terrace gateway + 2 framing lower plaza landing)
    [
      { r: stairStartR - 0.05, baseY: 1.85 },
      { r: stairStartR + stairSpan + 0.04, baseY: 0.03 }
    ].forEach(function (np) {
      [-0.75, 0.75].forEach(function (sideOff) {
        var nx = CASTLE_POS.x + stairDirX * np.r + stairSideX * sideOff;
        var nz = CASTLE_POS.z + stairDirZ * np.r + stairSideZ * sideOff;
        var post = new THREE.Mesh(newelPostGeom, M.dressedFieldstoneMat);
        post.position.set(nx, np.baseY + 0.26, nz);
        post.rotation.y = stairRotY;
        post.castShadow = true;
        post.receiveShadow = true;
        terrainGroup.add(post);

        var cap = new THREE.Mesh(newelCapGeom, M.dressedFieldstoneMat);
        cap.position.set(nx, np.baseY + 0.62, nz);
        cap.castShadow = true;
        terrainGroup.add(cap);
      });
    });

    var stairLandingAO = makeRectContactShadow(1.85, 1.35, 0.042);
    stairLandingAO.position.x = CASTLE_POS.x + stairDirX * (stairStartR + stairSpan * 0.86);
    stairLandingAO.position.z = CASTLE_POS.z + stairDirZ * (stairStartR + stairSpan * 0.86);
    stairLandingAO.rotation.z = -stairRotY;
    terrainGroup.add(stairLandingAO);

    // Stone Town Outer Exit Gate on Right-Front Cobble Road (dressedFieldstone + rounded-rect AO)
    var gateGroup = new THREE.Group();
    gateGroup.position.set(8.6, 0, 4.7);
    gateGroup.rotation.y = -0.58;
    var gateArch = new THREE.Mesh(
      G.createArchedGalleryWallGeometry(2.05, 2.15, 0.54, 1.12, 1.56),
      M.dressedFieldstoneMat
    );
    gateArch.castShadow = true;
    gateArch.receiveShadow = true;
    gateGroup.add(gateArch);

    var gateCap = new THREE.Mesh(
      G.createRoundedBoxGeometry(2.26, 0.18, 0.68, 0.04, 3, 'world', 1.8),
      M.dressedFieldstoneMat
    );
    gateCap.position.y = 2.18;
    gateCap.castShadow = true;
    gateGroup.add(gateCap);
    gateGroup.add(makeRectContactShadow(2.1, 0.64, 0.042));
    terrainGroup.add(gateGroup);

    // =========================================================================
    // 3-TYPE NON-CLONE ORGANIC FOREST TREES (40 Trees, Visible Trunks + Branches, Per-Instance OKLCH Colors)
    // =========================================================================
    var TREE_ENTRIES = [];
    for (var ti = 0; ti < 44; ti++) {
      var tang = (ti / 44) * Math.PI * 2 + 0.09;
      var trad = 11.8 + (ti % 4) * 2.1 + ((ti * 3) % 2) * 0.8;
      var tx = Math.cos(tang) * trad + 0.5;
      var tz = Math.sin(tang) * (trad * 0.86);
      // Keep front foreground camera opening & right-front gate road clear
      if (tz > 7.8 && Math.abs(tx - 1.2) < 7.8) continue;
      if (Math.hypot(tx - 8.8, tz - 4.8) < 2.2) continue;

      TREE_ENTRIES.push({
        x: tx,
        z: tz,
        type: ti % 3, // 0: Asymmetric Broadleaf A, 1: Wide Spreading Broadleaf B, 2: 3-Tier Conifer
        scale: 0.78 + ((ti * 7) % 5) * 0.12,
        scaleX: 0.90 + ((ti * 3) % 4) * 0.08,
        scaleZ: 0.90 + ((ti * 5) % 4) * 0.08,
        rotY: ti * 1.37,
        tiltX: (((ti * 11) % 7) - 3) * 0.021, // within ±0.07 rad
        tiltZ: (((ti * 13) % 7) - 3) * 0.021,
        seedIdx: ti
      });
    }

    var trunkWithBranchesGeom = G.createTreeTrunkWithBranchesGeometry();
    var canopyBroadAGeom = G.createTreeCanopyClusterGeometry('broadA');
    var canopyBroadBGeom = G.createTreeCanopyClusterGeometry('broadB');
    var canopyConiferGeom = G.createConiferTreeLathe(0.82, 2.02);

    var treesByType = [[], [], []];
    for (var te = 0; te < TREE_ENTRIES.length; te++) {
      treesByType[TREE_ENTRIES[te].type].push(TREE_ENTRIES[te]);
    }

    var treeTrunksIM = new THREE.InstancedMesh(trunkWithBranchesGeom, M.townTimberWoodMat, TREE_ENTRIES.length);
    treeTrunksIM.castShadow = true;
    treeTrunksIM.receiveShadow = true;

    for (var tAll = 0; tAll < TREE_ENTRIES.length; tAll++) {
      var tr = TREE_ENTRIES[tAll];
      dummy.position.set(tr.x, 0.0, tr.z);
      dummy.rotation.set(tr.tiltX, tr.rotY, tr.tiltZ);
      var trunkYScale = tr.type === 2 ? (tr.scale * 0.85) : tr.scale;
      dummy.scale.set(tr.scale * tr.scaleX, trunkYScale, tr.scale * tr.scaleZ);
      dummy.updateMatrix();
      treeTrunksIM.setMatrixAt(tAll, dummy.matrix);

      var tShadow = makeContactShadow(0.92 * tr.scale, 0.92 * tr.scale, 0.038);
      tShadow.position.x = tr.x;
      tShadow.position.z = tr.z;
      terrainGroup.add(tShadow);
    }
    terrainGroup.add(treeTrunksIM);

    var canopyGeoms = [canopyBroadAGeom, canopyBroadBGeom, canopyConiferGeom];
    var treeColTmp = new THREE.Color();
    for (var cType = 0; cType < 3; cType++) {
      var subset = treesByType[cType];
      if (subset.length === 0) continue;
      var canopyIM = new THREE.InstancedMesh(canopyGeoms[cType], M.treeFoliageMat, subset.length);
      canopyIM.castShadow = true;
      canopyIM.receiveShadow = true;

      for (var si = 0; si < subset.length; si++) {
        var item = subset[si];
        dummy.position.set(item.x, 0.0, item.z);
        dummy.rotation.set(item.tiltX, item.rotY, item.tiltZ);
        dummy.scale.set(item.scale * item.scaleX, item.scale, item.scale * item.scaleZ);
        dummy.updateMatrix();
        canopyIM.setMatrixAt(si, dummy.matrix);

        // Per-tree OKLCH hue (H=124..152, with occasional spring-green H=108) & lightness (L=0.46..0.60)
        var isSpringLeaf = (item.seedIdx % 8 === 3) && cType !== 2;
        var hVal = isSpringLeaf ? 108 : (125 + ((item.seedIdx * 17) % 28));
        var lVal = (cType === 2 ? 0.46 : 0.49) + ((item.seedIdx * 9) % 5) * 0.026;
        var cVal = isSpringLeaf ? 0.118 : (0.095 + (item.seedIdx % 3) * 0.012);
        treeColTmp.setHex(C.oklchHex(Math.min(0.60, lVal), cVal, hVal));
        if (canopyIM.setColorAt) {
          canopyIM.setColorAt(si, treeColTmp);
        }
      }
      if (canopyIM.instanceColor) canopyIM.instanceColor.needsUpdate = true;
      terrainGroup.add(canopyIM);
    }

    // Dynamic Stage Root Group
    var stageGroup = new THREE.Group();
    scene.add(stageGroup);

    // Shared High-Segment Geometry Cache
    var GEOM_CACHE = {
      castleKeepBox: G.createRoundedBoxGeometry(2.5, 2.5, 2.3, 0.12, 4, 'world', 2.4),
      castleKeepCornice: G.createRoundedBoxGeometry(2.70, 0.18, 2.50, 0.04, 3, 'world', 2.2),
      castleArchGallery: G.createArchedGalleryWallGeometry(2.9, 2.25, 0.46, 1.45, 1.72),
      castleKeystone: G.createRoundedBoxGeometry(0.24, 0.32, 0.54, 0.04, 3, 'world', 1.4),
      castleTurretCyl: new THREE.CylinderGeometry(0.58, 0.64, 2.35, 32),
      castleTurretCornice: G.createCorniceRingLathe(0.58, 0.74, 0.22),
      castleUpperDrum: new THREE.CylinderGeometry(0.82, 0.90, 1.55, 32),
      castleDrumCornice: G.createCorniceRingLathe(0.82, 1.02, 0.24),
      castleSpireMain: G.createSpireConeLathe(1.04, 2.05),
      castleSpireSide: G.createSpireConeLathe(0.74, 1.55),
      castleColumn: G.createColumnLathe(0.13, 1.35),

      // Castle Portal & Recessed Gothic Windows
      castleWindowStoneFrame: G.createRoundedBoxGeometry(0.38, 0.64, 0.10, 0.035, 3, 'world', 1.5),
      castleWindowSill: G.createRoundedBoxGeometry(0.46, 0.06, 0.16, 0.02, 3, 'world', 1.5),
      castleWindowGlass: G.createRoundedBoxGeometry(0.26, 0.50, 0.03, 0.015, 2, 'world', 1.0),
      castleTraceryMullionV: new THREE.CylinderGeometry(0.014, 0.014, 0.48, 12),
      castleTraceryArch: new THREE.TorusGeometry(0.11, 0.014, 10, 20, Math.PI),

      // Architectural Socket Corbel Balconies & Terrace Pedestals (0 floating plates!)
      socketCorbelBalcony: G.createCorbelBalconyLathe(0.43, 0.54),
      socketTerracePedestal: G.createStonePedestalLathe(0.42, 0.36),
      socketWallTieBeam: G.createRoundedBoxGeometry(0.38, 0.40, 0.68, 0.04, 3, 'world', 1.8),
      socketBrassMedallion: new THREE.CylinderGeometry(0.34, 0.35, 0.03, 28),
      socketHaloTorus: new THREE.TorusGeometry(0.35, 0.038, 16, 32),

      // Cute Ornament Assemblies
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

      // Town Houses (Grounded Stone Plinth + Proper Bottom-Up UV Wall + Recessed Mullioned Windows + Deep Chimney)
      housePlinth: G.createRoundedBoxGeometry(1.44, 0.20, 1.34, 0.03, 3, 'world', 1.8),
      houseDoorstep: G.createRoundedBoxGeometry(0.46, 0.14, 0.22, 0.025, 3, 'world', 1.4),
      houseBody: G.createHouseWallBoxGeometry(1.36, 1.24, 1.26, 0.055),
      houseRoof: G.createGableRoofGeometry(1.68, 0.88, 1.50),
      houseChimney: G.createRoundedBoxGeometry(0.24, 0.72, 0.24, 0.035, 3, 'world', 1.2),
      houseChimneyCap: G.createRoundedBoxGeometry(0.30, 0.06, 0.30, 0.02, 2, 'world', 1.2),
      windowFrame: G.createRoundedBoxGeometry(0.40, 0.44, 0.08, 0.025, 3, 'world', 1.2),
      windowPane: G.createRoundedBoxGeometry(0.30, 0.34, 0.025, 0.01, 2, 'wall'),
      windowMullionV: G.createRoundedBoxGeometry(0.028, 0.34, 0.026, 0.008, 2, 'world', 1.0),
      windowMullionH: G.createRoundedBoxGeometry(0.30, 0.028, 0.026, 0.008, 2, 'world', 1.0),
      windowSill: G.createRoundedBoxGeometry(0.44, 0.05, 0.14, 0.016, 2, 'world', 1.2),
      windowShutter: G.createRoundedBoxGeometry(0.115, 0.40, 0.028, 0.01, 2, 'world', 1.0),
      doorLantern: new THREE.SphereGeometry(0.082, 24, 18),
      doorPlank: G.createRoundedBoxGeometry(0.34, 0.58, 0.08, 0.025, 3, 'world', 1.2),
      signArm: new THREE.CylinderGeometry(0.025, 0.025, 0.44, 20),
      signBoard: G.createRoundedBoxGeometry(0.34, 0.23, 0.05, 0.02, 3, 'world', 1.0),
      flowerPot: G.createPotLathe(0.12, 0.18),
      stallPost: new THREE.CylinderGeometry(0.035, 0.04, 0.92, 20),
      stallTable: G.createRoundedBoxGeometry(0.96, 0.36, 0.58, 0.04, 3, 'world', 1.4),
      stallAwning: G.createRoundedBoxGeometry(1.08, 0.12, 0.72, 0.04, 3, 'world', 1.2),
      wellBasin: G.createFountainBasinLathe(0.92, 0.56),
      citizenBody: G.createCitizenCloakLathe(0.18, 0.46),
      citizenHead: new THREE.SphereGeometry(0.115, 24, 20),
      smokePuff: new THREE.SphereGeometry(0.13, 24, 18),
      skyLantern: G.createPotLathe(0.18, 0.32),
      cobbleCurb: G.createRoundedBoxGeometry(0.34, 0.11, 0.22, 0.035, 3, 'world', 1.2)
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

    function buildCastleArchedWindow(scale) {
      var wg = new THREE.Group();
      var sc = scale || 1.0;
      wg.scale.setScalar(sc);

      var stoneFrame = new THREE.Mesh(GEOM_CACHE.castleWindowStoneFrame, M.castleMarbleWallMat);
      stoneFrame.castShadow = true;
      wg.add(stoneFrame);

      var sill = new THREE.Mesh(GEOM_CACHE.castleWindowSill, M.dressedFieldstoneMat);
      sill.position.set(0, -0.32, 0.035);
      sill.castShadow = true;
      wg.add(sill);

      // Recessed stained-glass pane (-0.03m behind stone frame outer face +0.05m -> z = +0.018m)
      var glass = new THREE.Mesh(GEOM_CACHE.castleWindowGlass, M.castleStainedGlassMat);
      glass.position.z = 0.018;
      wg.add(glass);

      // Golden Gothic tracery mullion & upper lancet arch
      var mullion = new THREE.Mesh(GEOM_CACHE.castleTraceryMullionV, M.castleFiligreeGoldMat);
      mullion.position.set(0, -0.02, 0.033);
      wg.add(mullion);

      var traceryArch = new THREE.Mesh(GEOM_CACHE.castleTraceryArch, M.castleFiligreeGoldMat);
      traceryArch.position.set(0, 0.13, 0.033);
      wg.add(traceryArch);

      return wg;
    }

    function buildTownRecessedWindow(litMat, includeShutters, shutterMat) {
      var wg = new THREE.Group();

      // Outer wooden frame (depth 0.08 -> outer face at z = +0.04)
      var frame = new THREE.Mesh(GEOM_CACHE.windowFrame, M.townTimberWoodMat);
      frame.castShadow = true;
      wg.add(frame);

      // Recessed glass pane (0.03m behind frame outer face -> outer face at z = +0.01)
      var pane = new THREE.Mesh(GEOM_CACHE.windowPane, litMat);
      pane.position.z = -0.002;
      wg.add(pane);

      // Cross wooden mullions sitting just in front of recessed glass
      var mulV = new THREE.Mesh(GEOM_CACHE.windowMullionV, M.townTimberWoodMat);
      mulV.position.z = 0.016;
      wg.add(mulV);

      var mulH = new THREE.Mesh(GEOM_CACHE.windowMullionH, M.townTimberWoodMat);
      mulH.position.z = 0.016;
      wg.add(mulH);

      // Lower projecting window sill (0.44 x 0.05 x 0.14m)
      var sill = new THREE.Mesh(GEOM_CACHE.windowSill, M.dressedFieldstoneMat);
      sill.position.set(0, -0.225, 0.035);
      sill.castShadow = true;
      sill.receiveShadow = true;
      wg.add(sill);

      // Splayed miniature wooden shutters on front facade windows
      if (includeShutters) {
        var sMat = shutterMat || M.townTimberWoodMat;
        var shutL = new THREE.Mesh(GEOM_CACHE.windowShutter, sMat);
        shutL.position.set(-0.245, 0.0, 0.036);
        shutL.rotation.y = -0.28;
        shutL.castShadow = true;
        wg.add(shutL);

        var shutR = new THREE.Mesh(GEOM_CACHE.windowShutter, sMat);
        shutR.position.set(0.245, 0.0, 0.036);
        shutR.rotation.y = 0.28;
        shutR.castShadow = true;
        wg.add(shutR);
      }

      return { group: wg, paneMesh: pane };
    }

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

    /**
     * Architecturally Integrated Castle Sockets (ZERO Floating Plates!)
     * Every single slot projects <= 0.38..0.48m from an actual castle wall/turret/pier via a stepped
     * stone corbel bracket + tie-beam, OR stands on a grounded stone pedestal on the hilltop terrace.
     */
    function computeCastleSlots(maxOrnaments, hasOuterWall) {
      var tier0Count = Math.ceil(maxOrnaments * 0.5);
      var tier1End = Math.ceil(maxOrnaments * 0.8);
      var tier1Count = tier1End - tier0Count;
      var tier2Count = maxOrnaments - tier1End;

      // Local coordinates relative to CASTLE_POS, paired with exact wall/turret anchor core
      var tier0Catalog = [
        // 0: Front-Left Turret (-1.55, 1.05, r=0.60) front-southeast corbel balcony (overhang 0.40m)
        { lx: -1.16, ly: 1.18, lz: 1.98, ax: -1.55, az: 1.05, mountType: 'corbel' },
        // 1: Front Loggia Right Pier (+1.72, 1.06) outer corbel balcony (overhang 0.44m, keeps arch opening clear!)
        { lx: 2.12, ly: 1.14, lz: 1.24, ax: 1.66, az: 1.05, mountType: 'corbel' },
        // 2: Forecourt Left Terrace Grounded Stone Pedestal (rooted to y=0 terrace floor)
        { lx: -0.34, ly: 0.36, lz: 2.42, ax: -0.34, az: 2.42, mountType: 'pedestal' },
        // 3: Forecourt Right Terrace Grounded Stone Pedestal (rooted to y=0 terrace floor)
        { lx: 1.54, ly: 0.36, lz: 2.16, ax: 1.54, az: 2.16, mountType: 'pedestal' },
        // 4: Keep East Wall (x = +1.05) mid-height corbel balcony (overhang 0.41m)
        { lx: 1.46, ly: 1.24, lz: -0.10, ax: 0.92, az: -0.10, mountType: 'corbel' },
        // 5: Front-Left Turret (-1.55, 1.05, r=0.60) southwest corbel balcony (overhang 0.39m)
        { lx: -2.42, ly: 1.36, lz: 1.50, ax: -1.55, az: 1.05, mountType: 'corbel' },
        // 6: Stage 3 Left Outer Curtain Pier or Keep West Wall corbel
        hasOuterWall
          ? { lx: -2.18, ly: 1.06, lz: 2.52, ax: -2.15, az: 2.08, mountType: 'corbel' }
          : { lx: -1.86, ly: 1.24, lz: -0.18, ax: -1.35, az: -0.18, mountType: 'corbel' },
        // 7: Stage 3 Right Outer Curtain Pier or Back-Right Turret lower corbel
        hasOuterWall
          ? { lx: 2.74, ly: 1.06, lz: 0.88, ax: 2.34, az: 0.56, mountType: 'corbel' }
          : { lx: 2.18, ly: 1.26, lz: -0.82, ax: 1.35, az: -1.25, mountType: 'corbel' }
      ];

      var tier1Catalog = [
        // Keep upper parapet & corner turret eave corbel balconies (y = 2.22..2.46)
        { lx: -0.16, ly: 2.44, lz: 1.40, ax: -0.16, az: 0.88, mountType: 'corbel' },
        { lx: 1.44, ly: 2.44, lz: 0.36, ax: 0.94, az: 0.36, mountType: 'corbel' },
        { lx: -1.06, ly: 2.46, lz: 1.38, ax: -1.06, az: 0.88, mountType: 'corbel' },
        { lx: 2.16, ly: 2.16, lz: -0.82, ax: 1.35, az: -1.25, mountType: 'corbel' },
        { lx: 0.34, ly: 2.44, lz: -1.70, ax: 0.34, az: -1.18, mountType: 'corbel' }
      ];

      var tier2Catalog = [
        // Upper Drum (-0.15, -0.15, r=0.86) high corbel balconies (overhang 0.42m)
        { lx: 0.30, ly: 3.52, lz: 1.05, ax: -0.15, az: -0.15, mountType: 'corbel' },
        { lx: -0.86, ly: 3.52, lz: 0.92, ax: -0.15, az: -0.15, mountType: 'corbel' },
        { lx: 1.10, ly: 3.52, lz: 0.14, ax: -0.15, az: -0.15, mountType: 'corbel' }
      ];

      function buildEntry(def) {
        var outDx = def.lx - def.ax;
        var outDz = def.lz - def.az;
        var len = Math.hypot(outDx, outDz);
        var rotY = len > 0.02 ? Math.atan2(outDx, outDz) : 0.38;
        return {
          pos: new THREE.Vector3(
            CASTLE_POS.x + def.lx,
            CASTLE_POS.y + def.ly,
            CASTLE_POS.z + def.lz
          ),
          localX: def.lx,
          localY: def.ly,
          localZ: def.lz,
          anchorX: def.ax,
          anchorZ: def.az,
          mountType: def.mountType,
          rotY: rotY
        };
      }

      var slots = [];
      for (var i = 0; i < tier0Count; i++) {
        slots.push(buildEntry(tier0Catalog[i % tier0Catalog.length]));
      }
      for (var j = 0; j < tier1Count; j++) {
        slots.push(buildEntry(tier1Catalog[j % tier1Catalog.length]));
      }
      for (var k = 0; k < tier2Count; k++) {
        slots.push(buildEntry(tier2Catalog[k % tier2Catalog.length]));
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
        var rx = ring === 0 ? 3.28 : 5.02;
        var rz = ring === 0 ? 2.88 : 4.38;
        var hx = TOWN_POS.x + Math.cos(ang) * rx;
        var hz = TOWN_POS.z + Math.sin(ang) * rz;

        if (hasCanal && Math.abs(hz - (TOWN_POS.z + 0.15)) < 0.98) {
          hz += (hz >= TOWN_POS.z + 0.15) ? 0.86 : -0.86;
        }
        if (hx < 0.35 && hz < 0.95) {
          hx += 1.35;
          hz += 0.95;
        }

        list.push({
          x: hx,
          z: hz,
          rotY: Math.atan2(TOWN_POS.x - hx, TOWN_POS.z - hz),
          scale: 0.92 + ((i * 3) % 4) * 0.065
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
      // 1. PRINCESS CASTLE ARCHITECTURE (Keep Portal, 13 Windows, Cornices & Open Loggia)
      // =======================================================================
      var castleRoot = new THREE.Group();
      castleRoot.position.copy(CASTLE_POS);
      stageGroup.add(castleRoot);

      // Multi-element Contact AO decals on hilltop terrace (local y = 0.006 => world y = 1.856)
      var keepAO = makeRectContactShadow(2.55, 2.35, 0.006);
      keepAO.position.x = -0.20;
      keepAO.position.z = -0.15;
      castleRoot.add(keepAO);

      // Open See-Through Front Arched Loggia Gallery (frames town in Camera Preset 1)
      var loggiaGroup = new THREE.Group();
      loggiaGroup.position.set(0.55, 0, 1.55);
      loggiaGroup.rotation.y = 0.42;
      castleRoot.add(loggiaGroup);

      var frontArch = new THREE.Mesh(GEOM_CACHE.castleArchGallery, M.castleMarbleWallMat);
      frontArch.castShadow = true;
      frontArch.receiveShadow = true;
      loggiaGroup.add(frontArch);

      var loggiaAO = makeRectContactShadow(2.95, 0.56, 0.006);
      loggiaGroup.add(loggiaAO);

      // Carved Arch Crown Keystone & Hanging Mini Chandelier Lantern inside Loggia Vault
      var keystone = new THREE.Mesh(GEOM_CACHE.castleKeystone, M.castleMarbleWallMat);
      keystone.position.set(0, 1.78, 0);
      keystone.castShadow = true;
      loggiaGroup.add(keystone);

      var keystoneBoss = new THREE.Mesh(GEOM_CACHE.pearlSphere, M.castleFiligreeGoldMat);
      keystoneBoss.scale.setScalar(1.2);
      keystoneBoss.position.set(0, 1.78, 0.28);
      loggiaGroup.add(keystoneBoss);

      var chandChain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 10), M.castleFiligreeGoldMat);
      chandChain.position.set(0, 1.58, 0);
      loggiaGroup.add(chandChain);

      var chandRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 10, 20), M.castleFiligreeGoldMat);
      chandRing.rotation.x = Math.PI * 0.5;
      chandRing.position.set(0, 1.46, 0);
      loggiaGroup.add(chandRing);

      var chandDrop = new THREE.Mesh(GEOM_CACHE.doorLantern, M.castleStainedGlassMat);
      chandDrop.scale.set(0.95, 1.25, 0.95);
      chandDrop.position.set(0, 1.42, 0);
      loggiaGroup.add(chandDrop);

      [-0.95, 0.95].forEach(function (cx) {
        var colX = 0.55 + cx * Math.cos(0.42);
        var colZ = 1.55 - cx * Math.sin(0.42) + 0.25;
        var col = new THREE.Mesh(GEOM_CACHE.castleColumn, M.castleMarbleWallMat);
        col.position.set(colX, 0, colZ);
        col.castShadow = true;
        castleRoot.add(col);

        var colAO = makeContactShadow(0.32, 0.32, 0.006);
        colAO.position.x = colX;
        colAO.position.z = colZ;
        castleRoot.add(colAO);
      });

      // Main Keep Body + Molded Roof Cornice Crown
      var keep = new THREE.Mesh(GEOM_CACHE.castleKeepBox, M.castleMarbleWallMat);
      keep.position.set(-0.20, 1.25, -0.15);
      keep.castShadow = true;
      keep.receiveShadow = true;
      castleRoot.add(keep);

      var keepCornice = new THREE.Mesh(GEOM_CACHE.castleKeepCornice, M.castleMarbleWallMat);
      keepCornice.position.set(-0.20, 2.46, -0.15);
      keepCornice.castShadow = true;
      castleRoot.add(keepCornice);

      // Grand Double-Leaf Arched Castle Portal on Keep Front Wall (visible through the open loggia arch!)
      var portalGroup = new THREE.Group();
      portalGroup.position.set(-0.18, 0.0, 1.00);
      castleRoot.add(portalGroup);

      // 3-step stone porch
      for (var ps = 0; ps < 3; ps++) {
        var porchStep = new THREE.Mesh(
          G.createRoundedBoxGeometry(1.24 - ps * 0.14, 0.09, 0.42 - ps * 0.09, 0.02, 2, 'world', 1.5),
          M.dressedFieldstoneMat
        );
        porchStep.position.set(0, 0.045 + ps * 0.075, 0.16 - ps * 0.045);
        porchStep.castShadow = true;
        porchStep.receiveShadow = true;
        portalGroup.add(porchStep);
      }

      // Molded stone portal arch surround
      var portalFrame = new THREE.Mesh(
        G.createRoundedBoxGeometry(0.96, 1.18, 0.16, 0.04, 3, 'world', 1.8),
        M.dressedFieldstoneMat
      );
      portalFrame.position.set(0, 0.76, 0.02);
      portalFrame.castShadow = true;
      portalGroup.add(portalFrame);

      var portalCrown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.46, 0.16, 24, 1, false, 0, Math.PI),
        M.dressedFieldstoneMat
      );
      portalCrown.rotation.z = Math.PI * 0.5;
      portalCrown.rotation.y = Math.PI * 0.5;
      portalCrown.position.set(0, 1.32, 0.02);
      portalGroup.add(portalCrown);

      // Deep dark recessed oak double-leaf doors + 4 golden strap hinges & twin ring handles
      [-0.175, 0.175].forEach(function (dxLeaf, leafIdx) {
        var doorLeaf = new THREE.Mesh(
          G.createRoundedBoxGeometry(0.33, 1.06, 0.07, 0.02, 2, 'world', 1.2),
          M.townTimberWoodMat
        );
        doorLeaf.position.set(dxLeaf, 0.74, 0.055);
        portalGroup.add(doorLeaf);

        [0.48, 0.96].forEach(function (hy) {
          var strap = new THREE.Mesh(
            G.createRoundedBoxGeometry(0.24, 0.035, 0.03, 0.008, 2, 'world', 1.0),
            M.castleFiligreeGoldMat
          );
          strap.position.set(dxLeaf + (leafIdx === 0 ? -0.04 : 0.04), hy, 0.088);
          portalGroup.add(strap);
        });

        var knocker = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.009, 10, 18), M.castleFiligreeGoldMat);
        knocker.position.set(dxLeaf * 0.42, 0.72, 0.095);
        portalGroup.add(knocker);
      });

      // 3 Corner Turrets + Stone Cornice Collars + Spire Roofs + Individual Terrace AO
      var bastionCoords = [
        { x: -1.55, z: 1.05, rMat: M.castleRoseRoofMat, winYaw: 0.55 },
        { x: 1.35, z: -1.25, rMat: M.castleRoseRoofMat, winYaw: 1.95 },
        { x: -1.55, z: -1.35, rMat: M.castlePlumRoofMat, winYaw: -2.15 }
      ];
      bastionCoords.forEach(function (bc) {
        var cyl = new THREE.Mesh(GEOM_CACHE.castleTurretCyl, M.castleMarbleWallMat);
        cyl.position.set(bc.x, 1.18, bc.z);
        cyl.castShadow = true;
        cyl.receiveShadow = true;
        castleRoot.add(cyl);

        var turretAO = makeContactShadow(0.82, 0.82, 0.006);
        turretAO.position.x = bc.x;
        turretAO.position.z = bc.z;
        castleRoot.add(turretAO);

        var cornice = new THREE.Mesh(GEOM_CACHE.castleTurretCornice, M.castleMarbleWallMat);
        cornice.position.set(bc.x, 2.20, bc.z);
        cornice.castShadow = true;
        castleRoot.add(cornice);

        var spire = new THREE.Mesh(GEOM_CACHE.castleSpireSide, bc.rMat);
        spire.position.set(bc.x, 2.38, bc.z);
        spire.castShadow = true;
        castleRoot.add(spire);

        // Turret lancet window
        var tWin = buildCastleArchedWindow(0.82);
        tWin.position.set(
          bc.x + Math.sin(bc.winYaw) * 0.60,
          1.46,
          bc.z + Math.cos(bc.winYaw) * 0.60
        );
        tWin.rotation.y = bc.winYaw;
        castleRoot.add(tWin);
      });

      // Upper Drum + Machicolation Cornice Collar + Main Spire + Finial Seat
      var upperDrum = new THREE.Mesh(GEOM_CACHE.castleUpperDrum, M.castleMarbleWallMat);
      upperDrum.position.set(-0.15, 3.15, -0.15);
      upperDrum.castShadow = true;
      upperDrum.receiveShadow = true;
      castleRoot.add(upperDrum);

      var drumCornice = new THREE.Mesh(GEOM_CACHE.castleDrumCornice, M.castleMarbleWallMat);
      drumCornice.position.set(-0.15, 3.74, -0.15);
      drumCornice.castShadow = true;
      castleRoot.add(drumCornice);

      var mainSpire = new THREE.Mesh(GEOM_CACHE.castleSpireMain, M.castleRoseRoofMat);
      mainSpire.position.set(-0.15, 3.94, -0.15);
      mainSpire.castShadow = true;
      castleRoot.add(mainSpire);

      var spireApexFinial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.05, 0.20, 20),
        M.castleFiligreeGoldMat
      );
      spireApexFinial.position.set(-0.15, 5.90, -0.15);
      castleRoot.add(spireApexFinial);

      // 10 Recessed Arched Gothic Windows on Keep (8) + Upper Drum (2) => 13 total castle windows!
      [
        { x: -0.84, y: 1.78, z: 1.00, ry: 0, s: 0.88 },
        { x: 0.46, y: 1.78, z: 1.00, ry: 0, s: 0.88 },
        { x: 1.05, y: 1.82, z: 0.36, ry: Math.PI * 0.5, s: 0.90 },
        { x: 1.05, y: 1.82, z: -0.64, ry: Math.PI * 0.5, s: 0.90 },
        { x: -1.45, y: 1.78, z: 0.22, ry: -Math.PI * 0.5, s: 0.90 },
        { x: -1.45, y: 1.78, z: -0.56, ry: -Math.PI * 0.5, s: 0.90 },
        { x: -0.65, y: 1.78, z: -1.30, ry: Math.PI, s: 0.90 },
        { x: 0.28, y: 1.78, z: -1.30, ry: Math.PI, s: 0.90 },
        { x: -0.15 + Math.sin(-0.12) * 0.85, y: 3.12, z: -0.15 + Math.cos(-0.12) * 0.85, ry: -0.12, s: 0.78 },
        { x: -0.15 + Math.sin(2.55) * 0.85, y: 3.12, z: -0.15 + Math.cos(2.55) * 0.85, ry: 2.55, s: 0.78 }
      ].forEach(function (cw) {
        var kWin = buildCastleArchedWindow(cw.s);
        kWin.position.set(cw.x, cw.y, cw.z);
        kWin.rotation.y = cw.ry;
        castleRoot.add(kWin);
      });

      if (cfg.hasOuterCurtainWall) {
        var outerArchL = new THREE.Mesh(GEOM_CACHE.castleArchGallery, M.castleMarbleWallMat);
        outerArchL.scale.set(0.85, 0.78, 0.85);
        outerArchL.position.set(-2.15, 0, 2.10);
        outerArchL.rotation.y = -0.35;
        outerArchL.castShadow = true;
        outerArchL.receiveShadow = true;
        castleRoot.add(outerArchL);

        var outerLAO = makeRectContactShadow(2.4, 0.48, 0.006);
        outerLAO.position.set(-2.15, 0.006, 2.10);
        outerLAO.rotation.z = 0.35;
        castleRoot.add(outerLAO);

        var outerArchR = new THREE.Mesh(GEOM_CACHE.castleArchGallery, M.castleMarbleWallMat);
        outerArchR.scale.set(0.85, 0.78, 0.85);
        outerArchR.position.set(2.35, 0, 0.55);
        outerArchR.rotation.y = 1.05;
        outerArchR.castShadow = true;
        outerArchR.receiveShadow = true;
        castleRoot.add(outerArchR);

        var outerRAO = makeRectContactShadow(2.4, 0.48, 0.006);
        outerRAO.position.set(2.35, 0.006, 0.55);
        outerRAO.rotation.z = -1.05;
        castleRoot.add(outerRAO);
      }

      // Tiara Crown Apex Socket & Mount
      var apexPos = new THREE.Vector3(CASTLE_POS.x - 0.15, CASTLE_POS.y + 5.95, CASTLE_POS.z - 0.15);
      var tiaraHalo = new THREE.Mesh(GEOM_CACHE.socketHaloTorus, M.socketAmberHaloMat);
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

      // Build All Architecturally Connected Corbel Balconies & Terrace Pedestals
      var slotDefs = computeCastleSlots(cfg.maxOrnaments, cfg.hasOuterCurtainWall);
      for (var s = 0; s < slotDefs.length; s++) {
        var sd = slotDefs[s];
        var sockGroup = new THREE.Group();
        sockGroup.position.copy(sd.pos);
        sockGroup.rotation.y = sd.rotY;

        if (sd.mountType === 'pedestal') {
          var pedCol = new THREE.Mesh(GEOM_CACHE.socketTerracePedestal, M.castleMarbleWallMat);
          pedCol.castShadow = true;
          pedCol.receiveShadow = true;
          sockGroup.add(pedCol);

          var pedAO = makeContactShadow(0.56, 0.56, -sd.localY + 0.006);
          sockGroup.add(pedAO);
        } else {
          // Stepped architectural stone corbel + solid masonry tie-beam embedding straight into wall/turret
          var corbel = new THREE.Mesh(GEOM_CACHE.socketCorbelBalcony, M.castleMarbleWallMat);
          corbel.castShadow = true;
          corbel.receiveShadow = true;
          sockGroup.add(corbel);

          var tieDist = Math.max(0.36, Math.hypot(sd.localX - sd.anchorX, sd.localZ - sd.anchorZ));
          var tieBeam = new THREE.Mesh(GEOM_CACHE.socketWallTieBeam, M.castleMarbleWallMat);
          // In sockGroup local space (+Z points outward along rotY, -Z points straight back into wall anchor!)
          tieBeam.scale.set(1.0, 1.0, Math.min(1.4, tieDist / 0.58));
          tieBeam.position.set(0, -0.17, -tieDist * 0.45);
          tieBeam.castShadow = true;
          tieBeam.receiveShadow = true;
          sockGroup.add(tieBeam);
        }

        // Inlaid antique brass filigree medallion (roughness 0.28, metalness 0.85 — zero white blowout)
        var medallion = new THREE.Mesh(GEOM_CACHE.socketBrassMedallion, M.socketBrassMedallionMat);
        medallion.position.y = 0.015;
        medallion.receiveShadow = true;
        sockGroup.add(medallion);

        // Restrained translucent amber target ring (opacity 0.55, emissiveIntensity 0.22)
        var halo = new THREE.Mesh(GEOM_CACHE.socketHaloTorus, M.socketAmberHaloMat);
        halo.rotation.x = Math.PI * 0.5;
        halo.position.y = 0.075;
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
      for (var pIdx = 0; pIdx < maxPearls; pIdx++) {
        var pang = pIdx * 0.48;
        var prad = 1.15 + (pIdx % 4) * 0.56;
        var py = CASTLE_POS.y + 0.55 + (pIdx / maxPearls) * 4.6;
        dummy.position.set(CASTLE_POS.x - 0.15 + Math.cos(pang) * prad, py, CASTLE_POS.z - 0.15 + Math.sin(pang) * prad);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(0.85 + (pIdx % 3) * 0.20);
        dummy.updateMatrix();
        pearlsIM.setMatrixAt(pIdx, dummy.matrix);
      }
      pearlsIM.count = 0;
      stageGroup.add(pearlsIM);
      activeSceneRefs.castleGoldPearlsIM = pearlsIM;

      var maxStuds = cfg.maxOrnaments * 18;
      var studsIM = new THREE.InstancedMesh(GEOM_CACHE.crystalStud, M.castleJewelSapphireMat, maxStuds);
      for (var ci = 0; ci < maxStuds; ci++) {
        var cang = ci * 0.62;
        var crad = 0.92 + (ci % 5) * 0.45;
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
        var rrad = 1.45 + (ri % 3) * 0.58;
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
      // 2. CASTLE TOWN DISTRICT (Well, Canal Bridge, Grounded Plinth Houses & Stalls)
      // =======================================================================
      var wellGroup = new THREE.Group();
      wellGroup.position.set(TOWN_POS.x, 0.03, TOWN_POS.z);
      var wellStone = new THREE.Mesh(GEOM_CACHE.wellBasin, M.dressedFieldstoneMat);
      wellStone.castShadow = true;
      wellStone.receiveShadow = true;
      wellGroup.add(wellStone);
      wellGroup.add(makeContactShadow(1.18, 1.18, 0.012));

      var wellWater = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.70, 0.14, 28), M.townCanalWaterMat);
      wellWater.position.y = 0.44;
      wellGroup.add(wellWater);
      activeSceneRefs.wellWaterMesh = wellWater;
      stageGroup.add(wellGroup);

      if (cfg.hasCanalBridge) {
        var canalBed = new THREE.Mesh(
          G.createRoundedBoxGeometry(10.8, 0.16, 1.16, 0.04, 3, 'world', 2.0),
          M.dressedFieldstoneMat
        );
        canalBed.position.set(TOWN_POS.x + 0.35, 0.04, TOWN_POS.z + 0.15);
        canalBed.castShadow = true;
        canalBed.receiveShadow = true;
        stageGroup.add(canalBed);

        var canalWater = new THREE.Mesh(
          G.createRoundedBoxGeometry(10.5, 0.14, 0.94, 0.03, 3, 'world', 2.2),
          M.townCanalWaterMat
        );
        canalWater.position.set(TOWN_POS.x + 0.35, 0.13, TOWN_POS.z + 0.15);
        stageGroup.add(canalWater);
        activeSceneRefs.canalWaterMesh = canalWater;

        var bridgeGroup = new THREE.Group();
        bridgeGroup.position.set(TOWN_POS.x - 1.35, 0.03, TOWN_POS.z + 0.15);
        var bridgeArch = new THREE.Mesh(
          G.createArchedGalleryWallGeometry(1.78, 0.74, 1.52, 1.05, 0.50),
          M.dressedFieldstoneMat
        );
        bridgeArch.rotation.y = Math.PI * 0.5;
        bridgeArch.castShadow = true;
        bridgeArch.receiveShadow = true;
        bridgeGroup.add(bridgeArch);

        // Wooden bridge handrails
        [-0.82, 0.82].forEach(function (bxRail) {
          var rail = new THREE.Mesh(
            G.createRoundedBoxGeometry(0.08, 0.22, 1.56, 0.02, 2, 'world', 1.2),
            M.townTimberWoodMat
          );
          rail.position.set(bxRail, 0.82, 0);
          rail.castShadow = true;
          bridgeGroup.add(rail);
        });
        bridgeGroup.add(makeRectContactShadow(1.65, 1.85, 0.012));
        stageGroup.add(bridgeGroup);
      }

      var curbIM = new THREE.InstancedMesh(GEOM_CACHE.cobbleCurb, M.dressedFieldstoneMat, 44);
      for (var cb = 0; cb < 44; cb++) {
        var cbAng = (cb / 44) * Math.PI * 2;
        dummy.position.set(TOWN_POS.x + Math.cos(cbAng) * 2.18, 0.07, TOWN_POS.z + Math.sin(cbAng) * 1.94);
        dummy.rotation.set(0, -cbAng, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        curbIM.setMatrixAt(cb, dummy.matrix);
      }
      curbIM.castShadow = true;
      curbIM.receiveShadow = true;
      stageGroup.add(curbIM);

      var houseCoords = computeTownHouseLayout(cfg.shopCount, cfg.hasCanalBridge);
      var potPositions = [];
      var litVariants = texSystem.houseWindowLitVariants;

      for (var h = 0; h < houseCoords.length; h++) {
        var hc = houseCoords[h];
        var hGroup = new THREE.Group();
        hGroup.position.set(hc.x, 0, hc.z);
        hGroup.rotation.y = hc.rotY;
        var tallMult = (h % 3 === 1) ? 1.15 : 1.0;
        hGroup.scale.set(hc.scale, hc.scale * tallMult, hc.scale);

        // Rounded-rect soft AO decal sitting at y = 0.042 (+0.007m above cobble plaza y = 0.035)
        var houseAO = makeRectContactShadow(1.44, 1.34, 0.042 / (hc.scale * tallMult));
        hGroup.add(houseAO);

        // Grounded Stone Foundation Plinth (-0.04m embedded in ground -> +0.16m top)
        var plinth = new THREE.Mesh(GEOM_CACHE.housePlinth, M.dressedFieldstoneMat);
        plinth.position.y = 0.06;
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        hGroup.add(plinth);

        var doorstep = new THREE.Mesh(GEOM_CACHE.houseDoorstep, M.dressedFieldstoneMat);
        doorstep.position.set(0, 0.09, 0.72);
        doorstep.castShadow = true;
        doorstep.receiveShadow = true;
        hGroup.add(doorstep);

        // House Wall Body (tucked 0.04m into stone plinth so zero bevel gap; bottom-up UV: brick -> beam -> plaster -> eave shadow)
        var body = new THREE.Mesh(GEOM_CACHE.houseBody, M.townWallPlasterMat);
        body.position.y = 0.74;
        body.castShadow = true;
        body.receiveShadow = true;
        hGroup.add(body);

        var door = new THREE.Mesh(GEOM_CACHE.doorPlank, M.townTimberWoodMat);
        door.position.set(0, 0.43, 0.635);
        door.castShadow = true;
        hGroup.add(door);

        // Per-house subtle warm honey/amber color temperature variation
        var houseLitMat = litVariants[h % litVariants.length];
        var shutterMat = (h % 3 === 0) ? M.townAwningTealMat : ((h % 3 === 1) ? M.townTimberWoodMat : M.townAwningCoralMat);
        var windowPanes = [];

        [
          { x: -0.36, y: 0.86, z: 0.63, ry: 0, front: true },
          { x: 0.36, y: 0.86, z: 0.63, ry: 0, front: true },
          { x: -0.36, y: 0.86, z: -0.63, ry: Math.PI, front: false },
          { x: 0.36, y: 0.86, z: -0.63, ry: Math.PI, front: false },
          { x: 0.68, y: 0.84, z: 0.0, ry: Math.PI * 0.5, front: false },
          { x: -0.68, y: 0.84, z: 0.0, ry: -Math.PI * 0.5, front: false }
        ].forEach(function (wp) {
          var builtWin = buildTownRecessedWindow(houseLitMat, wp.front, shutterMat);
          builtWin.group.position.set(wp.x, wp.y, wp.z);
          builtWin.group.rotation.y = wp.ry;
          hGroup.add(builtWin.group);
          windowPanes.push(builtWin.paneMesh);
        });

        var eavesLantern = new THREE.Mesh(GEOM_CACHE.doorLantern, houseLitMat);
        eavesLantern.position.set(0.0, 0.80, 0.72);
        hGroup.add(eavesLantern);
        windowPanes.push(eavesLantern);

        // Pivot-mounted Gable Roof + Deeply Rooted Terracotta Brick Chimney (+0.18m extended base so roof tilt never exposes gap)
        var roofPivot = new THREE.Group();
        roofPivot.position.set(0, 1.33, 0);
        var roofMat = h % 2 === 0 ? M.townRoofRussetMat : M.townRoofSlateMat;
        var roofMesh = new THREE.Mesh(GEOM_CACHE.houseRoof, roofMat);
        roofMesh.castShadow = true;
        roofMesh.receiveShadow = true;
        roofPivot.add(roofMesh);

        var chimney = new THREE.Mesh(GEOM_CACHE.houseChimney, M.townTerracottaMat);
        chimney.position.set(0.35, 0.47, -0.18);
        chimney.castShadow = true;
        roofPivot.add(chimney);

        var chimneyCap = new THREE.Mesh(GEOM_CACHE.houseChimneyCap, M.dressedFieldstoneMat);
        chimneyCap.position.set(0.35, 0.84, -0.18);
        chimneyCap.castShadow = true;
        roofPivot.add(chimneyCap);
        hGroup.add(roofPivot);

        // Pivot-mounted Hanging Shop Signboard
        var signPivot = new THREE.Group();
        signPivot.position.set(0.56, 1.12, 0.65);
        var arm = new THREE.Mesh(GEOM_CACHE.signArm, M.townTimberWoodMat);
        arm.rotation.z = Math.PI * 0.5;
        arm.position.x = 0.17;
        signPivot.add(arm);
        var board = new THREE.Mesh(GEOM_CACHE.signBoard, h % 2 === 0 ? M.townAwningCoralMat : M.townAwningTealMat);
        board.position.set(0.24, -0.17, 0);
        board.castShadow = true;
        signPivot.add(board);
        hGroup.add(signPivot);

        // Grounded Terracotta Flowerpot
        var pot = new THREE.Mesh(GEOM_CACHE.flowerPot, M.townTerracottaMat);
        pot.position.set(-0.44, 0.035 / (hc.scale * tallMult), 0.78);
        pot.castShadow = true;
        hGroup.add(pot);

        var worldPot = new THREE.Vector3(-0.44 * hc.scale, 0.035 + 0.19 * hc.scale * tallMult, 0.78 * hc.scale);
        worldPot.applyAxisAngle(new THREE.Vector3(0, 1, 0), hc.rotY);
        worldPot.add(new THREE.Vector3(hc.x, 0, hc.z));
        potPositions.push({ houseId: h, pos: worldPot });

        var chimneyWorld = new THREE.Vector3(0.35 * hc.scale, 2.20 * hc.scale * tallMult, -0.18 * hc.scale);
        chimneyWorld.applyAxisAngle(new THREE.Vector3(0, 1, 0), hc.rotY);
        chimneyWorld.add(new THREE.Vector3(hc.x, 0, hc.z));

        stageGroup.add(hGroup);
        activeSceneRefs.houseEntries.push({
          houseId: h,
          group: hGroup,
          litWindowMat: houseLitMat,
          windowPanes: windowPanes,
          roofPivot: roofPivot,
          baseRoofY: 1.33,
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
        stallGroup.position.set(sx, 0.032, sz);
        stallGroup.rotation.y = -sang + Math.PI * 0.5;
        stallGroup.add(makeRectContactShadow(1.02, 0.66, 0.011));

        var frameGroup = new THREE.Group();
        var counter = new THREE.Mesh(GEOM_CACHE.stallTable, M.townTimberWoodMat);
        counter.position.y = 0.20;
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
        m.scale.setScalar(1.5);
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
      M.castleMarbleWallMat.envMapIntensity = cReflect * 0.45;
      M.castleRoseRoofMat.envMapIntensity = 0.45 + cReflect * 0.55;
      M.castlePlumRoofMat.envMapIntensity = 0.45 + cReflect * 0.52;
      M.castleFiligreeGoldMat.envMapIntensity = 0.95 + cReflect * 0.72;
      M.castleJewelRubyMat.envMapIntensity = 1.15 + cReflect * 0.85;
      M.castleJewelSapphireMat.envMapIntensity = 1.15 + cReflect * 0.85;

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

        var winMat = hs.isLit ? (hRef.litWindowMat || M.townWindowLitMat) : M.townWindowDarkMat;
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

      // 3-Point Lighting Balance (hemiLight <= 0.40, townWarmLight <= 0.68 -> crisp unwashed shadows!)
      var townAliveRatio = state.shopCount > 0 ? (state.litShopCount / state.shopCount) : 1.0;
      townWarmLight.intensity = 0.68 * townAliveRatio;
      castleGlowLight.intensity = 0.38 + (state.castleDetailLevel / state.maxOrnaments) * 1.12;

      dirLight.intensity = 0.54 + townAliveRatio * 0.68;
      hemiLight.intensity = 0.22 + townAliveRatio * 0.18;
      rimLight.intensity = 0.32 + (1.0 - townAliveRatio) * 0.10;

      M.townWallPlasterMat.envMapIntensity = state.townEnvReflectivity * 0.40;
      M.townCanalWaterMat.envMapIntensity = 0.28 + state.townEnvReflectivity * 1.05;
      updateSkyColors(townAliveRatio);

      if (activeSceneRefs.harmonyLanternsGroup) {
        activeSceneRefs.harmonyLanternsGroup.visible = state.harmonyLanternsVisible;
      }

      if (state.phase !== 'PLAYING') {
        camState.goalTarget.set(0.45, 2.62, 0.10);
        camState.goalAzimuth = 0.24;
        camState.goalElevation = 0.39;
        camState.goalDistance = 24.2;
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

      // Subtle camera parallax tracking during drag (azimuth ±0.035 rad, elevation ±0.022 rad)
      camState.goalParallaxAz = clamp(-ndcVec.x * 0.032, -0.035, 0.035);
      camState.goalParallaxEl = clamp(ndcVec.y * 0.020, -0.022, 0.022);

      if (!state) return null;
      var match = findNearestSocketForPointer(categoryId, clientX, clientY, state);

      if (match.dropDistance <= global.GameState.SNAP_RADIUS && match.worldPos) {
        var projMatch = match.worldPos.clone().project(camera);
        camState.goalParallaxAz = clamp(-(ndcVec.x * 0.65 + projMatch.x * 0.35) * 0.035, -0.035, 0.035);
        camState.goalParallaxEl = clamp((ndcVec.y * 0.65 + projMatch.y * 0.35) * 0.022, -0.022, 0.022);
      }

      for (var i = 0; i < activeSceneRefs.socketEntries.length; i++) {
        var h = activeSceneRefs.socketEntries[i].halo;
        var isTarget = (match.slotId === i && match.dropDistance <= global.GameState.SNAP_RADIUS);
        h.scale.setScalar(isTarget ? 1.38 : 1.0);
      }
      if (activeSceneRefs.tiaraSocketMesh) {
        var tiaraHit = (categoryId === 'tiara_crown' && match.dropDistance <= global.GameState.SNAP_RADIUS);
        activeSceneRefs.tiaraSocketMesh.scale.setScalar(tiaraHit ? 1.42 : 1.0);
      }

      if (match.dropDistance <= global.GameState.SNAP_RADIUS && match.worldPos) {
        dragPreviewGroup.position.lerp(match.worldPos, 0.65);
      }
      return match;
    }

    function endOrnamentDrag() {
      dragPreviewGroup.visible = false;
      camState.goalParallaxAz = 0.0;
      camState.goalParallaxEl = 0.0;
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
      camState.goalElevation = clamp(camState.goalElevation + dyPx * 0.0046, 0.14, 1.16);
    }

    function zoomByDelta(delta) {
      camState.goalDistance = clamp(camState.goalDistance + delta, 11.5, 26.5);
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
      camState.goalParallaxAz = 0.0;
      camState.goalParallaxEl = 0.0;
    }

    var elapsed = 0;
    function updateFrame(dt, state) {
      var clampedDt = Math.min(0.05, Math.max(0.001, dt));
      elapsed += clampedDt;

      // Smooth camera orbit, zoom FOV & drag parallax interpolation
      var camLerp = 1 - Math.exp(-8.5 * clampedDt);
      var parallaxLerp = 1 - Math.exp(-7.0 * clampedDt);
      camState.azimuth += (camState.goalAzimuth - camState.azimuth) * camLerp;
      camState.elevation += (camState.goalElevation - camState.elevation) * camLerp;
      camState.distance += (camState.goalDistance - camState.distance) * camLerp;
      camState.parallaxAz += (camState.goalParallaxAz - camState.parallaxAz) * parallaxLerp;
      camState.parallaxEl += (camState.goalParallaxEl - camState.parallaxEl) * parallaxLerp;
      camState.target.lerp(camState.goalTarget, camLerp);
      syncCameraImmediate();

      // Drift 3D volumetric clouds gently across the sky (0.008 rad/s)
      cloudRingGroup.rotation.y += clampedDt * 0.008;

      var pulse = 1.0 + Math.sin(elapsed * 3.6) * 0.08;
      for (var s = 0; s < activeSceneRefs.socketEntries.length; s++) {
        var halo = activeSceneRefs.socketEntries[s].halo;
        if (halo.visible && halo.scale.x < 1.22) {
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
          hRef.roofPivot.position.y = hRef.baseRoofY - Math.abs(hRef.currentRoofTilt) * 0.18;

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
          var targetCanalY = 0.04 + state.waterLevelRatio * 0.09;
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

            dummy.position.set(path.pos.x, 0.038 + bob, path.pos.z);
            dummy.rotation.set(0, -path.angle, Math.sin(elapsed * 5 + c) * 0.06);
            dummy.scale.setScalar(cScale);
            dummy.updateMatrix();
            activeSceneRefs.citizenBodyIM.setMatrixAt(c, dummy.matrix);

            dummy.position.set(path.pos.x, 0.558 + bob, path.pos.z);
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
              0.85 + rise,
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
})(typeof window !== 'undefined' ? window : globalThis);
