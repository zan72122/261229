/**
 * True-3D Three.js World, Evening Golden-Hour PBR Diorama Renderer & Interactive Raycaster (v3)
 * - Low-angle WSW Golden-Hour Key Light (-16.8, 7.6, 8.6; elevation ~21.9°, 0xffc584, intensity 1.82 -> 0.58)
 *   carving warm sunlit faces, deep cool twilight core shadows, and long diagonal cast shadows (2048 PCFSoft)
 * - Restrained Cool Twilight Hemisphere Fill (0x89a4de / 0x120f1c, intensity 0.21 -> 0.10) + crisp rim edge
 * - 3-Layer Overlapping Scenery: Mid Pasture Hills + 4 Angular Escarpment Buttresses -> 6 Multi-Peak Cliff
 *   Massifs -> Far Atmospheric Mountain Ridge + 54 Mixed Broadleaf/Conifer Ridge Copses
 * - Foreground Framing Layer (z=+7.2..+14.0, outer left/right edges): mossy dry-stone boundary walls, waymarker,
 *   shrubs & 216 distance-graded 3D grass/wildflower tufts (dense near camera, tapering into mid-ground meadow)
 * - 44 Non-Clone 5-Species Mixed Forest (Oak, Cypress, Umbrella Pine, Twin Birch, Ragged Fir) + 28 Understory
 *   forest-floor shrubs & forest ambient shadow decals + 10 castle cliff-ledge hanging shrubs
 * - 5 Per-Tower Weathered Castle Roof Lineages + hip-roll ribs + main-spire dormers + 3 Town House variants
 */
(function (global) {
  'use strict';

  var CASTLE_POS = new THREE.Vector3(-4.15, 1.85, -1.85);
  var TOWN_POS = new THREE.Vector3(3.35, 0.0, 1.15);
  var TOWN_GATE_EXIT = new THREE.Vector3(9.6, 0.0, 5.4);

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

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
    renderer.toneMappingExposure = 0.95;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    containerEl.appendChild(renderer.domElement);

    var scene = new THREE.Scene();
    var fogColor = new THREE.Color(P.skyHorizonWarm);
    scene.fog = new THREE.Fog(fogColor, 28, 86);

    // High-Contrast Evening Studio Reflection Environment (PMREMGenerator)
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
      // 0: Balanced Scenic Diorama (HUD-safe across 1194x834 iPad & 16:9)
      { tx: 0.45, ty: 2.58, tz: 0.10, az: 0.20, el: 0.39, dist: 23.6 },
      // 1: Through-the-Castle-Window Angle (Looking past/through the open loggia arch down into the town)
      { tx: -0.35, ty: 3.05, tz: -0.10, az: -0.74, el: 0.25, dist: 21.6 },
      // 2: Town Plaza & Castle Panorama Inspection Angle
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

    // Procedural Sobel-PBR Texture Bank, World-Space Shaders & Material System
    var maxAniso = (renderer.capabilities && renderer.capabilities.getMaxAnisotropy)
      ? renderer.capabilities.getMaxAnisotropy()
      : 8;
    var texSystem = global.GameTextures.createTextureBank(maxAniso);
    var M = texSystem.materials;

    // Strengthened Contact Shadow Decal Materials (core opacity 0.80..0.82, deep twilight ink rgb(9,7,18))
    var contactShadowMat = new THREE.MeshBasicMaterial({
      map: texSystem.bank.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.96
    });
    contactShadowMat.name = 'contactShadowDecalMat';

    var forestFloorShadowMat = new THREE.MeshBasicMaterial({
      map: texSystem.bank.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.62
    });
    forestFloorShadowMat.name = 'forestFloorShadowDecalMat';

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
      plane.position.y = typeof yOffset === 'number' ? yOffset : 0.044;
      plane.renderOrder = 1;
      return plane;
    }

    function makeRectContactShadow(footprintW, footprintD, yOffset) {
      var plane = new THREE.Mesh(
        new THREE.PlaneGeometry(footprintW * 1.46, footprintD * 1.46),
        rectShadowMat
      );
      plane.rotation.x = -Math.PI * 0.5;
      plane.position.y = typeof yOffset === 'number' ? yOffset : 0.044;
      plane.renderOrder = 1;
      return plane;
    }

    // 3-Stop OKLCH Evening Twilight Sky Dome (48x32 segments, radius 118m)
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

    // 9 Drifting 3D Sculpted Organic Cloud Clusters (welded normals + sunlit crown / cool shadow underside)
    var cloudRingGroup = new THREE.Group();
    scene.add(cloudRingGroup);
    var cloudLobeGeoms = [
      G.createOrganicCloudLobeGeometry(13),
      G.createOrganicCloudLobeGeometry(29),
      G.createOrganicCloudLobeGeometry(47)
    ];
    var CLOUD_PUFF_OFFSETS = [
      { x: 0.0, y: 0.0, z: 0.0, sx: 2.7, sy: 1.05, sz: 1.65 },
      { x: -2.0, y: -0.18, z: 0.25, sx: 1.95, sy: 0.86, sz: 1.38 },
      { x: 2.05, y: -0.15, z: -0.2, sx: 2.05, sy: 0.90, sz: 1.42 },
      { x: -0.88, y: 0.54, z: -0.15, sx: 1.65, sy: 0.98, sz: 1.28 },
      { x: 0.96, y: 0.44, z: 0.18, sx: 1.55, sy: 0.92, sz: 1.22 }
    ];
    for (var clIdx = 0; clIdx < 9; clIdx++) {
      var clAng = (clIdx / 9) * Math.PI * 2 + 0.28;
      var clRad = 41.0 + (clIdx % 3) * 5.4;
      var clY = 12.2 + ((clIdx * 5) % 4) * 2.5;
      var cluster = new THREE.Group();
      cluster.position.set(Math.cos(clAng) * clRad, clY, Math.sin(clAng) * clRad);
      cluster.rotation.y = -clAng + Math.PI * 0.5;
      var cScale = 0.86 + (clIdx % 3) * 0.22;
      cluster.scale.setScalar(cScale);

      for (var pf = 0; pf < CLOUD_PUFF_OFFSETS.length; pf++) {
        var po = CLOUD_PUFF_OFFSETS[pf];
        var puff = new THREE.Mesh(cloudLobeGeoms[(clIdx + pf) % 3], M.skyCloudClusterMat);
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
      if (texSystem.sharedUniforms && texSystem.sharedUniforms.uDayFactor) {
        texSystem.sharedUniforms.uDayFactor.value = 0.15 + dayFactor * 0.85;
      }

      var skyMix = 0.08 + dayFactor * 0.92;
      var zenith = zenDark.clone().lerp(zenBright, skyMix);
      var midSky = midDark.clone().lerp(midBright, skyMix);
      var horizon = horCold.clone().lerp(horWarm, dayFactor);

      // Blend horizon amber with mauve mid-sky for natural atmospheric valley haze
      var fogBlend = horizon.clone().lerp(midSky, 0.28);
      scene.fog.color.copy(fogBlend);

      var colAttr = skyGeom.attributes.color;
      var tmp = new THREE.Color();
      var sunDirNorm = new THREE.Vector3(-16.8, 7.6, 8.6).normalize();

      for (var i = 0; i < skyPos.count; i++) {
        var vx = skyPos.getX(i);
        var vy = skyPos.getY(i);
        var vz = skyPos.getZ(i);
        var yNorm = clamp((vy + 4.0) / 106.0, 0, 1);
        if (yNorm < 0.30) {
          var tLow = yNorm / 0.30;
          tmp.copy(horizon).lerp(midSky, Math.pow(tLow, 0.80));
        } else {
          var tHigh = (yNorm - 0.30) / 0.70;
          tmp.copy(midSky).lerp(zenith, Math.pow(tHigh, 0.74));
        }

        // Warm golden sunset glow band in WSW sky quadrant (-X, +Z) near horizon
        var vLen = Math.hypot(vx, vy, vz) || 1.0;
        var sunDot = Math.max(0, (vx * sunDirNorm.x + vy * sunDirNorm.y + vz * sunDirNorm.z) / vLen);
        var sunGlow = Math.pow(sunDot, 5.0) * (1.0 - yNorm * 0.7) * dayFactor * 0.28;
        tmp.r = Math.min(1.0, tmp.r + sunGlow * 1.15);
        tmp.g = Math.min(1.0, tmp.g + sunGlow * 0.68);
        tmp.b = Math.min(1.0, tmp.b + sunGlow * 0.18);

        colAttr.setXYZ(i, tmp.r, tmp.g, tmp.b);
      }
      colAttr.needsUpdate = true;

      // Sync 3 distant landscape layers & clouds with evening-to-night progression
      M.farPastureHillMat.color.copy(new THREE.Color(P.farHillNightHex)).lerp(new THREE.Color(P.farHillSageHex), 0.14 + dayFactor * 0.86);
      M.farCliffMassifMat.color.copy(new THREE.Color(P.farCliffNightHex)).lerp(new THREE.Color(P.farCliffDayHex), 0.14 + dayFactor * 0.86);
      M.farMountainRangeMat.color.copy(new THREE.Color(P.farMountainNightHex)).lerp(new THREE.Color(P.farMountainDayHex), 0.14 + dayFactor * 0.86);
      M.skyCloudClusterMat.color.copy(new THREE.Color(P.cloudNightHex)).lerp(new THREE.Color(P.cloudDayHex), 0.16 + dayFactor * 0.84);
    }

    // =========================================================================
    // DRAMATIC EVENING GOLDEN-HOUR LIGHTING & LONG DIAGONAL CAST SHADOWS
    // =========================================================================
    // Restrained cool twilight sky / deep dark earth hemisphere fill (keeps shadow faces truly dark!)
    var hemiLight = new THREE.HemisphereLight(0x89a4de, 0x120f1c, 0.21);
    scene.add(hemiLight);

    // Low-angle WSW Amber Golden-Hour Key Light (elevation ~21.9°: left/front sunlit gold, right/back deep core shadow!)
    var dirLight = new THREE.DirectionalLight(0xffc584, 1.82);
    dirLight.position.set(-16.8, 7.6, 8.6);
    dirLight.target.position.set(0.35, 1.1, 0.2);
    scene.add(dirLight.target);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.camera.near = 2.0;
    dirLight.shadow.camera.far = 48.0;
    dirLight.shadow.camera.left = -17.5;
    dirLight.shadow.camera.right = 18.5;
    dirLight.shadow.camera.top = 14.0;
    dirLight.shadow.camera.bottom = -13.0;
    dirLight.shadow.bias = -0.00016;
    dirLight.shadow.normalBias = 0.014;
    scene.add(dirLight);

    // Subtle cool twilight counter-rim light (sculpts dark shadow silhouettes without washing out shadow faces)
    var rimLight = new THREE.DirectionalLight(0x9bb6ff, 0.17);
    rimLight.position.set(14.5, 6.2, -15.5);
    rimLight.castShadow = false;
    scene.add(rimLight);

    // Focused warm hearth pool in town plaza center (short range 8.2m so long solar shadows stay crisp!)
    var townWarmLight = new THREE.PointLight(0xff9d42, 0.42, 8.2, 2.2);
    townWarmLight.position.set(TOWN_POS.x, 1.15, TOWN_POS.z);
    scene.add(townWarmLight);

    // Castle radiance accent light (starts subtle 0.18, intensifies as castle hoarding grows)
    var castleGlowLight = new THREE.PointLight(0xffdfef, 0.18, 14.5, 1.9);
    castleGlowLight.position.set(CASTLE_POS.x, CASTLE_POS.y + 3.6, CASTLE_POS.z + 1.1);
    scene.add(castleGlowLight);

    updateSkyColors(1.0);

    // =========================================================================
    // ROLLING MEADOW TERRAIN, 3-LAYER OVERLAPPING CLIFF MASSIFS & FOREGROUND
    // =========================================================================
    var terrainGroup = new THREE.Group();
    scene.add(terrainGroup);
    var dummy = new THREE.Object3D();

    // Rolling Playfield Meadow Terrain (flat y=0 under plaza/road/stairs, gentle -0.08..+0.36m pasture swells outside)
    var mainGround = new THREE.Mesh(G.createMeadowTerrainGeometry(26.8, 30, 72), M.groundTerrainMat);
    mainGround.receiveShadow = true;
    terrainGroup.add(mainGround);

    // Outer Skirt Cylinder Lip under Playfield Rim (prevents any sub-horizon gap)
    var groundRimSkirt = new THREE.Mesh(new THREE.CylinderGeometry(26.7, 27.4, 1.2, 64), M.dressedFieldstoneMat);
    groundRimSkirt.position.set(0.5, -0.66, 0);
    terrainGroup.add(groundRimSkirt);

    // Seamless Rolling Outer Meadow Skirt (r = 25.5m -> 92m, exact 4.2m world-planar UV matching mainGround!)
    var outerSkirt = new THREE.Mesh(G.createOuterMeadowSkirtGeometry(25.5, 92.0, 18, 84), M.outerMeadowSkirtMat);
    outerSkirt.receiveShadow = true;
    terrainGroup.add(outerSkirt);

    // LAYER 1A: Mid-Ground Rolling Pasture Hills (r = 28..43m, height 1.8..4.8m, open front corridor)
    var midHillsMesh = new THREE.Mesh(
      G.createDistantRingTerrainGeometry(28.5, 43.5, 1.8, 4.8, 12, 112, 17, 0.08),
      M.farPastureHillMat
    );
    midHillsMesh.receiveShadow = true;
    terrainGroup.add(midHillsMesh);

    // LAYER 1B: 4 Asymmetric Angular Rock Escarpment Outcrops erupting out of the mid-ground hills (r = 30..41m)
    var ESCARPMENT_DEFS = [
      { ang: -2.28, rad: 33.5, w: 17.5, d: 9.5, h: 6.4, skew: -0.22, peaks: 3, seed: 101, rotOff: 0.14 },
      { ang: -1.62, rad: 35.0, w: 19.0, d: 10.2, h: 6.9, skew: 0.18, peaks: 4, seed: 107, rotOff: -0.10 },
      { ang: -0.92, rad: 34.0, w: 16.5, d: 9.0, h: 5.8, skew: -0.15, peaks: 3, seed: 113, rotOff: 0.18 },
      { ang: -2.88, rad: 32.5, w: 15.0, d: 8.6, h: 5.4, skew: 0.24, peaks: 2, seed: 127, rotOff: -0.16 }
    ];
    for (var ei = 0; ei < ESCARPMENT_DEFS.length; ei++) {
      var ed = ESCARPMENT_DEFS[ei];
      var escGeom = G.createAngularCliffMassifGeometry({
        width: ed.w, depth: ed.d, height: ed.h, skew: ed.skew, subPeaks: ed.peaks, seed: ed.seed, segX: 34, segZ: 18
      });
      var escMesh = new THREE.Mesh(escGeom, M.farCliffMassifMat);
      var ex = Math.cos(ed.ang) * ed.rad + 0.5;
      var ez = Math.sin(ed.ang) * ed.rad;
      escMesh.position.set(ex, 0.35, ez);
      escMesh.rotation.y = Math.atan2(-ex, -ez) + Math.PI + ed.rotOff;
      escMesh.castShadow = true;
      escMesh.receiveShadow = true;
      terrainGroup.add(escMesh);
    }

    // LAYER 2: 7 Overlapping Independent Angular Cliff Massifs (r = 43..62m, height 8.5..15.8m)
    // Replaces the single continuous fish-scale ring wall with overlapping peaks, cols, sunlit SW faces & shadowed E faces!
    var MASSIF_DEFS = [
      { ang: -2.55, rad: 47.0, w: 28.0, d: 15.0, h: 14.2, skew: -0.20, peaks: 3, seed: 211, rotOff: 0.18 },
      { ang: -1.96, rad: 52.5, w: 32.0, d: 16.5, h: 15.6, skew: 0.16, peaks: 4, seed: 223, rotOff: -0.12 },
      { ang: -1.38, rad: 46.5, w: 26.5, d: 14.5, h: 13.4, skew: -0.14, peaks: 3, seed: 229, rotOff: 0.15 },
      { ang: -0.82, rad: 53.0, w: 30.0, d: 15.5, h: 14.5, skew: 0.22, peaks: 3, seed: 239, rotOff: -0.16 },
      { ang: -0.24, rad: 49.0, w: 25.0, d: 13.5, h: 10.8, skew: -0.18, peaks: 2, seed: 251, rotOff: 0.10 },
      { ang: 3.10, rad: 50.5, w: 27.5, d: 14.8, h: 12.6, skew: 0.14, peaks: 3, seed: 263, rotOff: -0.14 },
      { ang: 2.52, rad: 48.0, w: 23.0, d: 13.0, h: 9.6, skew: -0.24, peaks: 2, seed: 271, rotOff: 0.12 }
    ];
    for (var mfi = 0; mfi < MASSIF_DEFS.length; mfi++) {
      var md = MASSIF_DEFS[mfi];
      var masGeom = G.createAngularCliffMassifGeometry({
        width: md.w, depth: md.d, height: md.h, skew: md.skew, subPeaks: md.peaks, seed: md.seed, segX: 42, segZ: 22
      });
      var masMesh = new THREE.Mesh(masGeom, M.farCliffMassifMat);
      var mx = Math.cos(md.ang) * md.rad + 0.5;
      var mz = Math.sin(md.ang) * md.rad;
      masMesh.position.set(mx, 0.20, mz);
      masMesh.rotation.y = Math.atan2(-mx, -mz) + Math.PI + md.rotOff;
      masMesh.receiveShadow = true;
      terrainGroup.add(masMesh);
    }

    // LAYER 3: Far Atmospheric Multi-Peak Horizon Mountain Range (r = 63..86m, height 10.5..21.0m)
    var farMountainsMesh = new THREE.Mesh(
      G.createDistantRingTerrainGeometry(63.0, 86.0, 10.5, 21.0, 14, 136, 43, 0.12),
      M.farMountainRangeMat
    );
    terrainGroup.add(farMountainsMesh);

    // Mixed Conifer & Broadleaf Ridge Copse Clusters (54 shrubs/trees perched along mid-hills & escarpment shoulders)
    var distantConiferGeom = G.createRaggedFirCanopyGeometry(0.78, 2.05);
    var distantScrubGeom = G.createUnderstoryShrubGeometry(7);
    var COPSE_CONIFERS = [];
    var COPSE_SCRUBS = [];
    for (var dc = 0; dc < 56; dc++) {
      var cAng = (dc / 56) * Math.PI * 2 + 0.11;
      var cRad = 31.0 + (dc % 5) * 2.4;
      var cx = Math.cos(cAng) * cRad + 0.5;
      var cz = Math.sin(cAng) * cRad;
      if (cz > 12.5 && Math.abs(cx) < 16.0) continue;
      var hillY = 0.75 + ((dc * 7) % 5) * 0.42;
      var entry = { x: cx, y: hillY, z: cz, s: 0.74 + (dc % 4) * 0.18, ry: dc * 1.3 };
      if (dc % 2 === 0) COPSE_CONIFERS.push(entry);
      else COPSE_SCRUBS.push(entry);
    }

    var copseColA = new THREE.Color(P.farHillTreeHex);
    var copseColB = new THREE.Color(C.oklchHex(0.28, 0.058, 138));
    if (COPSE_CONIFERS.length > 0) {
      var copseConIM = new THREE.InstancedMesh(distantConiferGeom, M.treeFoliageConiferMat, COPSE_CONIFERS.length);
      for (var cci = 0; cci < COPSE_CONIFERS.length; cci++) {
        var cc = COPSE_CONIFERS[cci];
        dummy.position.set(cc.x, cc.y - 0.55, cc.z);
        dummy.rotation.set(0, cc.ry, 0);
        dummy.scale.setScalar(cc.s);
        dummy.updateMatrix();
        copseConIM.setMatrixAt(cci, dummy.matrix);
        if (copseConIM.setColorAt) copseConIM.setColorAt(cci, cci % 2 === 0 ? copseColA : copseColB);
      }
      if (copseConIM.instanceColor) copseConIM.instanceColor.needsUpdate = true;
      terrainGroup.add(copseConIM);
    }
    if (COPSE_SCRUBS.length > 0) {
      var copseScrubIM = new THREE.InstancedMesh(distantScrubGeom, M.treeFoliageOakMat, COPSE_SCRUBS.length);
      for (var csi = 0; csi < COPSE_SCRUBS.length; csi++) {
        var cs = COPSE_SCRUBS[csi];
        dummy.position.set(cs.x, cs.y - 0.12, cs.z);
        dummy.rotation.set(0, cs.ry, 0);
        dummy.scale.set(cs.s * 2.1, cs.s * 1.6, cs.s * 2.1);
        dummy.updateMatrix();
        copseScrubIM.setMatrixAt(csi, dummy.matrix);
        if (copseScrubIM.setColorAt) copseScrubIM.setColorAt(csi, copseColB);
      }
      if (copseScrubIM.instanceColor) copseScrubIM.instanceColor.needsUpdate = true;
      terrainGroup.add(copseScrubIM);
    }

    // Raised 3D Cobblestone Town Plaza (radius 5.6m, thickness 0.076m, top y = 0.038m)
    var townPlazaMesh = new THREE.Mesh(G.createCobblePlazaGeometry(5.6, 0.076), M.townCobblePlazaMat);
    townPlazaMesh.position.set(TOWN_POS.x, 0.0, TOWN_POS.z);
    townPlazaMesh.receiveShadow = true;
    terrainGroup.add(townPlazaMesh);

    // Curved 3D Cobblestone Ribbon Road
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
      ], 1.75, 0.064, 36),
      M.townCobbleRoadMat
    );
    ribbonRoadMesh.receiveShadow = true;
    terrainGroup.add(ribbonRoadMesh);

    // =========================================================================
    // CASTLE HILLTOP: ANGULAR BUTTRESSED CLIFF + BOULDERS + LEDGE SHRUBS + STAIRS
    // =========================================================================
    var cliffRockMesh = new THREE.Mesh(
      G.createCliffRockGeometry(4.62, 5.82, 1.58, 64, 14),
      M.cliffRockStrataMat
    );
    cliffRockMesh.position.set(CASTLE_POS.x, 0.63, CASTLE_POS.z);
    cliffRockMesh.castShadow = true;
    cliffRockMesh.receiveShadow = true;
    terrainGroup.add(cliffRockMesh);

    var cliffAO = makeContactShadow(6.4, 6.4, 0.040);
    cliffAO.position.x = CASTLE_POS.x;
    cliffAO.position.z = CASTLE_POS.z;
    terrainGroup.add(cliffAO);

    var boulderGeoms = [
      G.createChamferedBoulderGeometry(101),
      G.createChamferedBoulderGeometry(207),
      G.createChamferedBoulderGeometry(319)
    ];
    var stairAzimuth = 0.55;
    for (var bi = 0; bi < 13; bi++) {
      var bAng = (bi / 13) * Math.PI * 2 + 0.12;
      var angDiff = Math.atan2(Math.sin(bAng - stairAzimuth), Math.cos(bAng - stairAzimuth));
      if (Math.abs(angDiff) < 0.36) continue;

      var bRad = 5.20 + (bi % 3) * 0.38;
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

      var bShadow = makeContactShadow(bScale * 1.28, bScale * 1.18, 0.041);
      bShadow.position.x = bx;
      bShadow.position.z = bz;
      terrainGroup.add(bShadow);
    }

    // 10 Cliff-Ledge & Buttress Crevice Hanging Shrubs (blending botanical green into the castle rock crags!)
    var cliffShrubGeom = G.createUnderstoryShrubGeometry(19);
    var cliffShrubsIM = new THREE.InstancedMesh(cliffShrubGeom, M.treeFoliageOakMat, 10);
    cliffShrubsIM.castShadow = true;
    cliffShrubsIM.receiveShadow = true;
    var cliffShrubCol = new THREE.Color();
    var csPlaced = 0;
    for (var csi2 = 0; csi2 < 12 && csPlaced < 10; csi2++) {
      var csAng = (csi2 / 12) * Math.PI * 2 + 0.32;
      var csDiff = Math.atan2(Math.sin(csAng - stairAzimuth), Math.cos(csAng - stairAzimuth));
      if (Math.abs(csDiff) < 0.40) continue;
      var csTierY = 0.48 + (csPlaced % 3) * 0.36;
      var csRad = 5.15 - (csTierY / 1.58) * 0.62;
      dummy.position.set(CASTLE_POS.x + Math.cos(csAng) * csRad, csTierY, CASTLE_POS.z + Math.sin(csAng) * csRad);
      dummy.rotation.set(0.22, -csAng, 0.12);
      var csScale = 0.58 + (csPlaced % 3) * 0.16;
      dummy.scale.set(csScale * 1.15, csScale * 0.85, csScale);
      dummy.updateMatrix();
      cliffShrubsIM.setMatrixAt(csPlaced, dummy.matrix);
      cliffShrubCol.setHex(C.oklchHex(0.36 + (csPlaced % 3) * 0.04, 0.088, 132 + (csPlaced % 4) * 7));
      if (cliffShrubsIM.setColorAt) cliffShrubsIM.setColorAt(csPlaced, cliffShrubCol);
      csPlaced++;
    }
    cliffShrubsIM.count = csPlaced;
    if (cliffShrubsIM.instanceColor) cliffShrubsIM.instanceColor.needsUpdate = true;
    terrainGroup.add(cliffShrubsIM);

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

    // Hilltop Grassy Terrace Surface (uses dedicated repeat(2,2) `terraceMeadowMat` -> 4.3m tile scale!)
    var terraceGrass = new THREE.Mesh(
      new THREE.CylinderGeometry(4.28, 4.32, 0.14, 48),
      M.terraceMeadowMat
    );
    terraceGrass.position.set(CASTLE_POS.x, 1.78, CASTLE_POS.z);
    terraceGrass.receiveShadow = true;
    terrainGroup.add(terraceGrass);

    // Stone Forecourt Apron Paving on Hilltop Terrace
    var forecourtSlab = new THREE.Mesh(
      G.createRoundedBoxGeometry(3.45, 0.06, 3.15, 0.025, 3, 'world', 2.0),
      M.dressedFieldstoneMat
    );
    forecourtSlab.position.set(CASTLE_POS.x + 0.65, 1.832, CASTLE_POS.z + 1.05);
    forecourtSlab.rotation.y = 0.42;
    forecourtSlab.receiveShadow = true;
    terrainGroup.add(forecourtSlab);

    // Low Stone Parapet Rim around Hilltop Edge
    var parapetSegGeom = G.createRoundedBoxGeometry(0.98, 0.22, 0.28, 0.035, 3, 'world', 1.8);
    var parapetCount = 24;
    for (var pi = 0; pi < parapetCount; pi++) {
      var pAng = (pi / parapetCount) * Math.PI * 2;
      var pDiff = Math.atan2(Math.sin(pAng - stairAzimuth), Math.cos(pAng - stairAzimuth));
      if (Math.abs(pDiff) < 0.24) continue;
      var px = CASTLE_POS.x + Math.cos(pAng) * 4.26;
      var pz = CASTLE_POS.z + Math.sin(pAng) * 4.26;
      var parapet = new THREE.Mesh(parapetSegGeom, M.dressedFieldstoneMat);
      parapet.position.set(px, 1.95, pz);
      parapet.rotation.y = Math.atan2(Math.cos(pAng), Math.sin(pAng));
      parapet.castShadow = true;
      parapet.receiveShadow = true;
      terrainGroup.add(parapet);
    }

    // Continuous 14-Step Grounded Stone Staircase + Stringer Side Walls & Newel Posts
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
    var newelCapGeom = new THREE.SphereGeometry(0.14, 24, 18);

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

    var stairLandingAO = makeRectContactShadow(1.85, 1.35, 0.044);
    stairLandingAO.position.x = CASTLE_POS.x + stairDirX * (stairStartR + stairSpan * 0.86);
    stairLandingAO.position.z = CASTLE_POS.z + stairDirZ * (stairStartR + stairSpan * 0.86);
    stairLandingAO.rotation.z = -stairRotY;
    terrainGroup.add(stairLandingAO);

    // Stone Town Outer Exit Gate on Right-Front Cobble Road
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
    gateGroup.add(makeRectContactShadow(2.1, 0.64, 0.044));
    terrainGroup.add(gateGroup);

    // =========================================================================
    // FOREGROUND FRAMING LAYER (z = +6.5..+13.2, x < -6.3 or x > +8.4; HUD & sightline safe!)
    // =========================================================================
    var fgWallStoneGeom = G.createRoundedBoxGeometry(0.68, 0.34, 0.42, 0.08, 3, 'world', 1.5);
    var fgWaymarkerGeom = G.createRoundedBoxGeometry(0.34, 0.82, 0.28, 0.06, 3, 'world', 1.4);

    // Left-foreground mossy dry-stone pasture boundary wall & boulders (x = -9.6..-6.5, z = +7.8..+11.6)
    var FG_WALL_SEGMENTS = [
      { x: -6.45, z: 8.85, ry: 0.48, sx: 1.15, sy: 0.95 },
      { x: -5.75, z: 8.35, ry: 0.42, sx: 1.05, sy: 1.06 },
      { x: -5.08, z: 7.90, ry: 0.36, sx: 0.98, sy: 0.88 },
      { x: -4.45, z: 7.50, ry: 0.30, sx: 0.84, sy: 0.74 },
      // Right-foreground roadside dry-stone verge & milestone beyond outer gate
      { x: 7.85, z: 6.85, ry: -0.56, sx: 1.08, sy: 0.92 },
      { x: 8.48, z: 7.35, ry: -0.52, sx: 1.00, sy: 0.84 },
      { x: 9.10, z: 7.85, ry: -0.48, sx: 0.88, sy: 0.75 }
    ];
    for (var fwi = 0; fwi < FG_WALL_SEGMENTS.length; fwi++) {
      var fw = FG_WALL_SEGMENTS[fwi];
      var wStone = new THREE.Mesh(fgWallStoneGeom, M.dressedFieldstoneMat);
      wStone.position.set(fw.x, 0.16 * fw.sy, fw.z);
      wStone.rotation.y = fw.ry;
      wStone.scale.set(fw.sx, fw.sy, 1.0);
      wStone.castShadow = true;
      wStone.receiveShadow = true;
      terrainGroup.add(wStone);

      var fwAO = makeContactShadow(0.55 * fw.sx, 0.42, 0.045);
      fwAO.position.x = fw.x;
      fwAO.position.z = fw.z;
      terrainGroup.add(fwAO);
    }

    // Carved Roadside Waymarker Stone near right foreground road bend
    var waymarker = new THREE.Mesh(fgWaymarkerGeom, M.dressedFieldstoneMat);
    waymarker.position.set(7.25, 0.38, 6.55);
    waymarker.rotation.set(0.03, -0.45, -0.04);
    waymarker.castShadow = true;
    waymarker.receiveShadow = true;
    terrainGroup.add(waymarker);

    // Foreground framing boulders & low hedgerow bushes on outer left/right edges
    var FG_BOULDERS = [
      { x: -6.95, z: 9.35, s: 0.54, g: 0 },
      { x: -5.35, z: 8.85, s: 0.38, g: 1 },
      { x: 8.85, z: 6.75, s: 0.46, g: 2 }
    ];
    for (var fbi = 0; fbi < FG_BOULDERS.length; fbi++) {
      var fb = FG_BOULDERS[fbi];
      var fgRock = new THREE.Mesh(boulderGeoms[fb.g], M.cliffRockStrataMat);
      fgRock.position.set(fb.x, fb.s * 0.30, fb.z);
      fgRock.rotation.y = fbi * 1.9;
      fgRock.scale.set(fb.s * 1.2, fb.s * 0.82, fb.s);
      fgRock.castShadow = true;
      fgRock.receiveShadow = true;
      terrainGroup.add(fgRock);
    }

    // =========================================================================
    // 5-SPECIES NON-CLONE MIXED FOREST (44 Trees) + 32 UNDERSTORY SHRUBS & FOREST FLOOR AO
    // =========================================================================
    // Species 0: Tiered Oak (foliageOakMat, oak trunk)
    // Species 1: Columnar Cypress / Poplar (foliageConiferMat, oak trunk slim)
    // Species 2: Stone Umbrella Pine (foliageConiferMat, curved umbrella pine trunk)
    // Species 3: Twin-Stem Silver Birch (foliageBirchMat, pale birch bark V-trunk)
    // Species 4: Ragged Alpine Fir (foliageConiferMat, oak trunk short)
    var SPECIES_PATTERN = [0, 3, 1, 0, 4, 2, 3, 1, 4, 0, 2];
    var TREE_ENTRIES = [];
    for (var ti = 0; ti < 48; ti++) {
      var tang = (ti / 48) * Math.PI * 2 + 0.08;
      var trad = 11.4 + (ti % 4) * 2.15 + ((ti * 3) % 3) * 0.65;
      var tx = Math.cos(tang) * trad + 0.5;
      var tz = Math.sin(tang) * (trad * 0.86);
      // Keep central foreground camera opening & right-front gate road clear
      if (tz > 7.6 && Math.abs(tx - 1.1) < 7.7) continue;
      if (Math.hypot(tx - 8.9, tz - 4.9) < 2.35) continue;

      var spType = SPECIES_PATTERN[ti % SPECIES_PATTERN.length];
      TREE_ENTRIES.push({
        x: tx,
        z: tz,
        species: spType,
        scale: 0.78 + ((ti * 7) % 5) * 0.125,
        scaleX: 0.88 + ((ti * 3) % 5) * 0.07,
        scaleZ: 0.88 + ((ti * 5) % 5) * 0.07,
        rotY: ti * 1.43,
        tiltX: (((ti * 11) % 7) - 3) * 0.020,
        tiltZ: (((ti * 13) % 7) - 3) * 0.020,
        seedIdx: ti
      });
    }

    var trunkOakGeom = G.createTreeTrunkWithBranchesGeometry();
    var trunkPineGeom = G.createUmbrellaPineTrunkGeometry();
    var trunkBirchGeom = G.createTwinBirchTrunkGeometry();

    var canopyOakGeom = G.createOakTieredCanopyGeometry();
    var canopyCypressGeom = G.createCypressColumnarCanopyGeometry();
    var canopyUmbrellaGeom = G.createUmbrellaPineCanopyGeometry();
    var canopyBirchGeom = G.createTwinBirchCanopyGeometry();
    var canopyFirGeom = G.createRaggedFirCanopyGeometry(0.84, 2.25);

    var oakTrunkTrees = [];
    var pineTrunkTrees = [];
    var birchTrunkTrees = [];
    var treesBySpecies = [[], [], [], [], []];

    for (var te = 0; te < TREE_ENTRIES.length; te++) {
      var tItem = TREE_ENTRIES[te];
      treesBySpecies[tItem.species].push(tItem);
      if (tItem.species === 2) pineTrunkTrees.push(tItem);
      else if (tItem.species === 3) birchTrunkTrees.push(tItem);
      else oakTrunkTrees.push(tItem);

      // Individual tree contact AO + broad overlapping forest-floor ambient shadow pool!
      var tShadow = makeContactShadow(0.96 * tItem.scale, 0.96 * tItem.scale, 0.042);
      tShadow.position.x = tItem.x;
      tShadow.position.z = tItem.z;
      terrainGroup.add(tShadow);

      if (te % 2 === 0) {
        var forestPool = new THREE.Mesh(
          new THREE.PlaneGeometry(4.8 * tItem.scale, 4.2 * tItem.scale),
          forestFloorShadowMat
        );
        forestPool.rotation.x = -Math.PI * 0.5;
        forestPool.position.set(tItem.x, 0.036, tItem.z);
        forestPool.renderOrder = 0;
        terrainGroup.add(forestPool);
      }
    }

    function populateTrunkIM(geom, mat, list, yMultFn, xzMultFn) {
      if (list.length === 0) return;
      var im = new THREE.InstancedMesh(geom, mat, list.length);
      im.castShadow = true;
      im.receiveShadow = true;
      for (var i = 0; i < list.length; i++) {
        var tr = list[i];
        dummy.position.set(tr.x, 0.02, tr.z);
        dummy.rotation.set(tr.tiltX, tr.rotY, tr.tiltZ);
        var xzM = xzMultFn ? xzMultFn(tr) : 1.0;
        var yM = yMultFn ? yMultFn(tr) : 1.0;
        dummy.scale.set(tr.scale * tr.scaleX * xzM, tr.scale * yM, tr.scale * tr.scaleZ * xzM);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      }
      terrainGroup.add(im);
    }

    populateTrunkIM(
      trunkOakGeom,
      M.townTimberWoodMat,
      oakTrunkTrees,
      function (tr) { return tr.species === 1 ? 0.78 : (tr.species === 4 ? 0.76 : 1.0); },
      function (tr) { return tr.species === 1 ? 0.65 : 1.0; }
    );
    populateTrunkIM(trunkPineGeom, M.townTimberWoodMat, pineTrunkTrees, null, null);
    populateTrunkIM(trunkBirchGeom, M.treeBirchBarkMat, birchTrunkTrees, null, null);

    var speciesCanopyConfigs = [
      { geom: canopyOakGeom, mat: M.treeFoliageOakMat, hueBase: 124, hueSpan: 24, lBase: 0.44, cBase: 0.104 },
      { geom: canopyCypressGeom, mat: M.treeFoliageConiferMat, hueBase: 140, hueSpan: 16, lBase: 0.35, cBase: 0.086 },
      { geom: canopyUmbrellaGeom, mat: M.treeFoliageConiferMat, hueBase: 134, hueSpan: 18, lBase: 0.40, cBase: 0.096 },
      { geom: canopyBirchGeom, mat: M.treeFoliageBirchMat, hueBase: 98, hueSpan: 26, lBase: 0.50, cBase: 0.116 },
      { geom: canopyFirGeom, mat: M.treeFoliageConiferMat, hueBase: 146, hueSpan: 16, lBase: 0.37, cBase: 0.088 }
    ];

    var treeColTmp = new THREE.Color();
    for (var spIdx = 0; spIdx < 5; spIdx++) {
      var subset = treesBySpecies[spIdx];
      if (subset.length === 0) continue;
      var scfg = speciesCanopyConfigs[spIdx];
      var canopyIM = new THREE.InstancedMesh(scfg.geom, scfg.mat, subset.length);
      canopyIM.castShadow = true;
      canopyIM.receiveShadow = true;

      for (var si = 0; si < subset.length; si++) {
        var item = subset[si];
        dummy.position.set(item.x, 0.02, item.z);
        dummy.rotation.set(item.tiltX, item.rotY, item.tiltZ);
        dummy.scale.set(item.scale * item.scaleX, item.scale, item.scale * item.scaleZ);
        dummy.updateMatrix();
        canopyIM.setMatrixAt(si, dummy.matrix);

        // Rich individual botanical hue/lightness diversity (spring gold-olive H=96..114, oak green H=126..142, deep pine H=146..160)
        var autumnWarm = (item.seedIdx % 9 === 4) && (spIdx === 0 || spIdx === 3);
        var hVal = autumnWarm ? (86 + (item.seedIdx % 14)) : (scfg.hueBase + ((item.seedIdx * 17) % scfg.hueSpan));
        var lVal = scfg.lBase + ((item.seedIdx * 9) % 5) * 0.024;
        var cVal = autumnWarm ? 0.122 : (scfg.cBase + ((item.seedIdx % 3) - 1) * 0.012);
        treeColTmp.setHex(C.oklchHex(clamp(lVal, 0.32, 0.58), cVal, hVal));
        if (canopyIM.setColorAt) {
          canopyIM.setColorAt(si, treeColTmp);
        }
      }
      if (canopyIM.instanceColor) canopyIM.instanceColor.needsUpdate = true;
      terrainGroup.add(canopyIM);
    }

    // 34 Understory Forest-Floor & Foreground Hedgerow Shrub Clusters (grounds tree trunks & frames foreground!)
    var understoryCoords = [];
    for (var ui = 0; ui < TREE_ENTRIES.length; ui++) {
      if (ui % 3 !== 2 && understoryCoords.length < 28) {
        var host = TREE_ENTRIES[ui];
        var offAng = ui * 2.1;
        var offR = 0.55 + (ui % 3) * 0.28;
        understoryCoords.push({
          x: host.x + Math.cos(offAng) * offR,
          z: host.z + Math.sin(offAng) * offR,
          s: 0.68 + (ui % 4) * 0.18,
          ry: ui * 1.7,
          hue: 118 + (ui * 13) % 34,
          lit: 0.34 + (ui % 4) * 0.035
        });
      }
    }
    // Add 6 foreground outer-edge hedgerow bushes next to the left/right boundary stone walls
    [
      { x: -6.75, z: 9.15, s: 0.88, ry: 0.4, hue: 116, lit: 0.42 },
      { x: -5.55, z: 8.20, s: 0.74, ry: 1.5, hue: 132, lit: 0.38 },
      { x: -4.25, z: 7.35, s: 0.60, ry: 2.3, hue: 108, lit: 0.45 },
      { x: 7.55, z: 7.10, s: 0.80, ry: 0.9, hue: 126, lit: 0.40 },
      { x: 8.75, z: 7.55, s: 0.76, ry: 2.1, hue: 138, lit: 0.36 },
      { x: 9.35, z: 8.25, s: 0.86, ry: 3.0, hue: 114, lit: 0.43 }
    ].forEach(function (fgB) { understoryCoords.push(fgB); });

    var understoryGeom = G.createUnderstoryShrubGeometry(31);
    var understoryIM = new THREE.InstancedMesh(understoryGeom, M.treeFoliageOakMat, understoryCoords.length);
    understoryIM.castShadow = true;
    understoryIM.receiveShadow = true;
    for (var usi = 0; usi < understoryCoords.length; usi++) {
      var us = understoryCoords[usi];
      dummy.position.set(us.x, 0.02, us.z);
      dummy.rotation.set(0, us.ry, 0);
      dummy.scale.set(us.s * 1.15, us.s * 0.92, us.s);
      dummy.updateMatrix();
      understoryIM.setMatrixAt(usi, dummy.matrix);
      treeColTmp.setHex(C.oklchHex(us.lit, 0.094, us.hue));
      if (understoryIM.setColorAt) understoryIM.setColorAt(usi, treeColTmp);
    }
    if (understoryIM.instanceColor) understoryIM.instanceColor.needsUpdate = true;
    terrainGroup.add(understoryIM);

    // =========================================================================
    // DISTANCE-GRADED 3D GRASS & WILDFLOWER TUFTS (216 Instances)
    // High physical blade density in foreground, road verges, cliff foot & plaza rim;
    // progressively smaller & sparser into mid-ground so near vs far ground reads in true 3D!
    // =========================================================================
    var grassTuftGeom = G.createGrassTuftClusterGeometry();
    var GRASS_COORDS = [];
    var gRand = mulberry32(77331);

    function isOnPaving(gx, gz) {
      if (Math.hypot(gx - TOWN_POS.x, gz - TOWN_POS.z) < 5.45) return true;
      if (Math.hypot(gx - CASTLE_POS.x, gz - CASTLE_POS.z) < 5.25) return true;
      // Approximate ribbon road centerline clearance
      var rPts = [[0.45, 0.95], [2.15, 1.30], [3.35, 1.15], [5.40, 2.40], [7.25, 3.72], [8.60, 4.70], [10.50, 6.05]];
      for (var i = 0; i < rPts.length - 1; i++) {
        var ax = rPts[i][0], az = rPts[i][1];
        var bx = rPts[i + 1][0], bz = rPts[i + 1][1];
        var vx = bx - ax, vz = bz - az;
        var t = clamp(((gx - ax) * vx + (gz - az) * vz) / (vx * vx + vz * vz + 1e-5), 0, 1);
        if (Math.hypot(gx - (ax + vx * t), gz - (az + vz * t)) < 1.02) return true;
      }
      return false;
    }

    // Band 1: Dense Foreground Meadow & Boundary Wall Tufts (105 tufts, z = +5.2..+14.2)
    var attempts = 0;
    while (GRASS_COORDS.length < 105 && attempts < 500) {
      attempts++;
      var fx = -11.5 + gRand() * 24.0;
      var fz = 5.2 + gRand() * 9.0;
      if (isOnPaving(fx, fz)) continue;
      GRASS_COORDS.push({
        x: fx,
        z: fz,
        s: 0.95 + gRand() * 0.52,
        ry: gRand() * 6.28,
        hue: 114 + gRand() * 26,
        lit: 0.42 + gRand() * 0.12
      });
    }

    // Band 2: Plaza Outer Verge, Road Shoulder & Cliff Foot Clusters (75 tufts)
    attempts = 0;
    while (GRASS_COORDS.length < 180 && attempts < 500) {
      attempts++;
      var mode = attempts % 3;
      var mx2, mz2;
      if (mode === 0) {
        var pa = gRand() * Math.PI * 2;
        var pr = 5.55 + gRand() * 1.35;
        mx2 = TOWN_POS.x + Math.cos(pa) * pr;
        mz2 = TOWN_POS.z + Math.sin(pa) * pr;
      } else if (mode === 1) {
        var ca = gRand() * Math.PI * 2;
        var cr = 5.45 + gRand() * 1.65;
        mx2 = CASTLE_POS.x + Math.cos(ca) * cr;
        mz2 = CASTLE_POS.z + Math.sin(ca) * cr;
      } else {
        mx2 = -2.0 + gRand() * 13.0;
        mz2 = -1.5 + gRand() * 8.0;
      }
      if (isOnPaving(mx2, mz2)) continue;
      GRASS_COORDS.push({
        x: mx2,
        z: mz2,
        s: 0.76 + gRand() * 0.36,
        ry: gRand() * 6.28,
        hue: 118 + gRand() * 24,
        lit: 0.39 + gRand() * 0.11
      });
    }

    // Band 3: Sparse Mid-Ground Transition Tufts (36 smaller tufts, z = -9.5..+4.5, tapering smoothly into pasture)
    attempts = 0;
    while (GRASS_COORDS.length < 216 && attempts < 300) {
      attempts++;
      var bx2 = -13.0 + gRand() * 26.0;
      var bz2 = -9.5 + gRand() * 13.5;
      if (isOnPaving(bx2, bz2)) continue;
      GRASS_COORDS.push({
        x: bx2,
        z: bz2,
        s: 0.52 + gRand() * 0.26,
        ry: gRand() * 6.28,
        hue: 124 + gRand() * 20,
        lit: 0.37 + gRand() * 0.09
      });
    }

    var grassTuftsIM = new THREE.InstancedMesh(grassTuftGeom, M.grassBladeTuftMat, GRASS_COORDS.length);
    grassTuftsIM.receiveShadow = true;
    var grassCol = new THREE.Color();
    for (var gi = 0; gi < GRASS_COORDS.length; gi++) {
      var gt = GRASS_COORDS[gi];
      dummy.position.set(gt.x, 0.01, gt.z);
      dummy.rotation.set(0, gt.ry, 0);
      dummy.scale.set(gt.s, gt.s, gt.s);
      dummy.updateMatrix();
      grassTuftsIM.setMatrixAt(gi, dummy.matrix);
      grassCol.setHex(C.oklchHex(gt.lit, 0.102, gt.hue));
      if (grassTuftsIM.setColorAt) grassTuftsIM.setColorAt(gi, grassCol);
    }
    if (grassTuftsIM.instanceColor) grassTuftsIM.instanceColor.needsUpdate = true;
    terrainGroup.add(grassTuftsIM);

    // Dynamic Stage Root Group
    var stageGroup = new THREE.Group();
    scene.add(stageGroup);

    var spireDormerParts = G.createSpireDormerHoodGeometry();

    // Shared High-Segment Geometry Cache (v3 upgraded architectural & non-primitive meshes)
    var GEOM_CACHE = {
      castleKeepBox: G.createRoundedBoxGeometry(2.5, 2.5, 2.3, 0.12, 4, 'world', 2.4),
      castleKeepCornice: G.createRoundedBoxGeometry(2.70, 0.18, 2.50, 0.04, 3, 'world', 2.2),
      castleArchGallery: G.createArchedGalleryWallGeometry(2.9, 2.25, 0.46, 1.45, 1.72),
      castleKeystone: G.createRoundedBoxGeometry(0.24, 0.32, 0.54, 0.04, 3, 'world', 1.4),
      castleTurretCyl: new THREE.CylinderGeometry(0.58, 0.64, 2.35, 32),
      castleTurretCornice: G.createCorniceRingLathe(0.58, 0.74, 0.22),
      castleUpperDrum: new THREE.CylinderGeometry(0.82, 0.90, 1.55, 32),
      castleDrumCornice: G.createCorniceRingLathe(0.82, 1.02, 0.24),
      castleSpireMain: G.createSpireConeLathe(1.04, 2.05, 6),
      castleSpireSide: G.createSpireConeLathe(0.74, 1.55, 4),
      castleSpireDormerBody: spireDormerParts.body,
      castleSpireDormerRoof: spireDormerParts.roof,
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

      // Cute Ornament Assemblies (Faceted Brilliant Gems & Multi-Petal Rosettes!)
      ornGemFrame: new THREE.TorusGeometry(0.34, 0.07, 18, 32),
      ornGemCabochon: G.createFacetedGemGeometry(0.29, 0.78),
      ornSpireBody: new THREE.CylinderGeometry(0.34, 0.40, 1.05, 28),
      ornSpireCone: G.createSpireConeLathe(0.48, 1.18, 4),
      ornFountainBasin: G.createFountainBasinLathe(0.48, 0.68),
      ornFountainDome: G.createBellDomeLathe(0.30, 0.46),
      ornBannerPole: new THREE.CylinderGeometry(0.04, 0.05, 1.45, 24),
      ornBannerCanopy: G.createBellDomeLathe(0.36, 0.34),
      ornBannerCloth: new THREE.PlaneGeometry(0.95, 0.40, 14, 4),
      tiaraRing: new THREE.TorusGeometry(0.52, 0.075, 18, 36),
      tiaraPoint: G.createSpireConeLathe(0.12, 0.56, 0),

      // Progressive Castle InstancedMesh Micro-Details
      pearlSphere: new THREE.SphereGeometry(0.075, 24, 18),
      crystalStud: G.createFacetedGemGeometry(0.092, 0.90),
      roseBlossom: G.createRosetteFlowerGeometry(0.096),
      sparkleMote: new THREE.OctahedronGeometry(0.062, 0),

      // 3 Town House Architectural Variants (A: Porch Gable, B: Steep Attic Dormer, C: Side-Shed Artisan Workshop)
      housePlinth: G.createRoundedBoxGeometry(1.44, 0.20, 1.34, 0.03, 3, 'world', 1.8),
      houseDoorstep: G.createRoundedBoxGeometry(0.46, 0.14, 0.22, 0.025, 3, 'world', 1.4),
      houseBodyA: G.createHouseWallBoxGeometry(1.36, 1.24, 1.26, 0.055),
      houseBodyB: G.createHouseWallBoxGeometry(1.28, 1.36, 1.22, 0.055),
      houseBodyC: G.createHouseWallBoxGeometry(1.42, 1.18, 1.28, 0.055),
      housePorchHoodA: G.createLeanToRoofGeometry(0.36, 0.18, 0.72),
      houseSideShedBodyC: G.createHouseWallBoxGeometry(0.46, 0.76, 0.94, 0.04),
      houseSideShedRoofC: G.createLeanToRoofGeometry(0.56, 0.26, 1.06),
      houseRoofA: G.createGableRoofGeometry(1.68, 0.86, 1.50, 0),
      houseRoofB: G.createGableRoofGeometry(1.60, 1.08, 1.46, 0),
      houseRoofC: G.createGableRoofGeometry(1.76, 0.78, 1.52, -0.10),
      houseDormerBodyB: G.createRoundedBoxGeometry(0.44, 0.38, 0.48, 0.03, 2, 'world', 1.2),
      houseDormerRoofB: G.createGableRoofGeometry(0.56, 0.24, 0.56, 0),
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
      smokePuff: G.createOrganicCloudLobeGeometry(71),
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

      var glass = new THREE.Mesh(GEOM_CACHE.castleWindowGlass, M.castleStainedGlassMat);
      glass.position.z = 0.018;
      wg.add(glass);

      var mullion = new THREE.Mesh(GEOM_CACHE.castleTraceryMullionV, M.castleFiligreeGoldMat);
      mullion.position.set(0, -0.02, 0.033);
      wg.add(mullion);

      var traceryArch = new THREE.Mesh(GEOM_CACHE.castleTraceryArch, M.castleFiligreeGoldMat);
      traceryArch.position.set(0, 0.13, 0.033);
      wg.add(traceryArch);

      return wg;
    }

    function buildMainSpireDormer(roofMat) {
      var dg = new THREE.Group();
      var dBody = new THREE.Mesh(GEOM_CACHE.castleSpireDormerBody, M.castleMarbleWallMat);
      dBody.castShadow = true;
      dg.add(dBody);

      var dRoof = new THREE.Mesh(GEOM_CACHE.castleSpireDormerRoof, roofMat);
      dRoof.castShadow = true;
      dg.add(dRoof);

      var dGlass = new THREE.Mesh(GEOM_CACHE.castleWindowGlass, M.castleStainedGlassMat);
      dGlass.scale.set(0.55, 0.44, 1.0);
      dGlass.position.set(0, 0.17, 0.245);
      dg.add(dGlass);

      var finial = new THREE.Mesh(GEOM_CACHE.pearlSphere, M.castleFiligreeGoldMat);
      finial.scale.setScalar(0.55);
      finial.position.set(0, 0.56, 0.24);
      dg.add(finial);
      return dg;
    }

    function buildTownRecessedWindow(litMat, includeShutters, shutterMat) {
      var wg = new THREE.Group();

      var frame = new THREE.Mesh(GEOM_CACHE.windowFrame, M.townTimberWoodMat);
      frame.castShadow = true;
      wg.add(frame);

      var pane = new THREE.Mesh(GEOM_CACHE.windowPane, litMat);
      pane.position.z = -0.002;
      wg.add(pane);

      var mulV = new THREE.Mesh(GEOM_CACHE.windowMullionV, M.townTimberWoodMat);
      mulV.position.z = 0.016;
      wg.add(mulV);

      var mulH = new THREE.Mesh(GEOM_CACHE.windowMullionH, M.townTimberWoodMat);
      mulH.position.z = 0.016;
      wg.add(mulH);

      var sill = new THREE.Mesh(GEOM_CACHE.windowSill, M.dressedFieldstoneMat);
      sill.position.set(0, -0.225, 0.035);
      sill.castShadow = true;
      sill.receiveShadow = true;
      wg.add(sill);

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
        gem.rotation.x = Math.PI * 0.5;
        gem.scale.set(0.88, 1.0, 1.06);
        gem.position.z = 0.075;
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

        // Newly added luxury spire uses pristine high-gloss glazed pastel tiles (contrasting older castle towers!)
        var roofMat = seed % 2 === 0 ? M.castleNewOrnamentSpireMatRose : M.castleNewOrnamentSpireMatPlum;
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
          rose.position.set(Math.cos(a) * 0.42, 0.63, Math.sin(a) * 0.42);
          rose.rotation.y = a;
          g.add(rose);
        }
      } else if (categoryId === 'ribbon_banner') {
        var canopyMat = seed % 2 === 0 ? M.castleNewOrnamentSpireMatRose : M.castleNewOrnamentSpireMatPlum;
        var canopy = new THREE.Mesh(GEOM_CACHE.ornBannerCanopy, canopyMat);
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
            GEOM_CACHE.crystalStud,
            p % 2 === 0 ? M.castleJewelRubyMat : M.castleJewelSapphireMat
          );
          tipGem.scale.setScalar(1.08);
          tipGem.position.set(Math.cos(ang) * 0.48, 0.73, Math.sin(ang) * 0.48);
          g.add(tipGem);
        }

        var centerGem = new THREE.Mesh(GEOM_CACHE.ornGemCabochon, M.castleJewelRubyMat);
        centerGem.position.y = 0.50;
        centerGem.scale.setScalar(0.95);
        g.add(centerGem);
      }

      return g;
    }

    function computeCastleSlots(maxOrnaments, hasOuterWall) {
      var tier0Count = Math.ceil(maxOrnaments * 0.5);
      var tier1End = Math.ceil(maxOrnaments * 0.8);
      var tier1Count = tier1End - tier0Count;
      var tier2Count = maxOrnaments - tier1End;

      var tier0Catalog = [
        { lx: -1.16, ly: 1.18, lz: 1.98, ax: -1.55, az: 1.05, mountType: 'corbel' },
        { lx: 2.12, ly: 1.14, lz: 1.24, ax: 1.66, az: 1.05, mountType: 'corbel' },
        { lx: -0.34, ly: 0.36, lz: 2.42, ax: -0.34, az: 2.42, mountType: 'pedestal' },
        { lx: 1.54, ly: 0.36, lz: 2.16, ax: 1.54, az: 2.16, mountType: 'pedestal' },
        { lx: 1.46, ly: 1.24, lz: -0.10, ax: 0.92, az: -0.10, mountType: 'corbel' },
        { lx: -2.42, ly: 1.36, lz: 1.50, ax: -1.55, az: 1.05, mountType: 'corbel' },
        hasOuterWall
          ? { lx: -2.18, ly: 1.06, lz: 2.52, ax: -2.15, az: 2.08, mountType: 'corbel' }
          : { lx: -1.86, ly: 1.24, lz: -0.18, ax: -1.35, az: -0.18, mountType: 'corbel' },
        hasOuterWall
          ? { lx: 2.74, ly: 1.06, lz: 0.88, ax: 2.34, az: 0.56, mountType: 'corbel' }
          : { lx: 2.18, ly: 1.26, lz: -0.82, ax: 1.35, az: -1.25, mountType: 'corbel' }
      ];

      var tier1Catalog = [
        { lx: -0.16, ly: 2.44, lz: 1.40, ax: -0.16, az: 0.88, mountType: 'corbel' },
        { lx: 1.44, ly: 2.44, lz: 0.36, ax: 0.94, az: 0.36, mountType: 'corbel' },
        { lx: -1.06, ly: 2.46, lz: 1.38, ax: -1.06, az: 0.88, mountType: 'corbel' },
        { lx: 2.16, ly: 2.16, lz: -0.82, ax: 1.35, az: -1.25, mountType: 'corbel' },
        { lx: 0.34, ly: 2.44, lz: -1.70, ax: 0.34, az: -1.18, mountType: 'corbel' }
      ];

      var tier2Catalog = [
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
      // 1. PRINCESS CASTLE ARCHITECTURE (5 Distinct Tower Roof Lineages & Dormers)
      // =======================================================================
      var castleRoot = new THREE.Group();
      castleRoot.position.copy(CASTLE_POS);
      stageGroup.add(castleRoot);

      var keepAO = makeRectContactShadow(2.55, 2.35, 0.006);
      keepAO.position.x = -0.20;
      keepAO.position.z = -0.15;
      castleRoot.add(keepAO);

      // Open See-Through Front Arched Loggia Gallery (Preset 1 sightline strictly preserved!)
      var loggiaGroup = new THREE.Group();
      loggiaGroup.position.set(0.55, 0, 1.55);
      loggiaGroup.rotation.y = 0.42;
      castleRoot.add(loggiaGroup);

      var frontArch = new THREE.Mesh(GEOM_CACHE.castleArchGallery, M.castleMarbleWallMat);
      frontArch.castShadow = true;
      frontArch.receiveShadow = true;
      loggiaGroup.add(frontArch);

      loggiaGroup.add(makeRectContactShadow(2.95, 0.56, 0.006));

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

        var colAO = makeContactShadow(0.34, 0.34, 0.006);
        colAO.position.x = colX;
        colAO.position.z = colZ;
        castleRoot.add(colAO);
      });

      var keep = new THREE.Mesh(GEOM_CACHE.castleKeepBox, M.castleMarbleWallMat);
      keep.position.set(-0.20, 1.25, -0.15);
      keep.castShadow = true;
      keep.receiveShadow = true;
      castleRoot.add(keep);

      var keepCornice = new THREE.Mesh(GEOM_CACHE.castleKeepCornice, M.castleMarbleWallMat);
      keepCornice.position.set(-0.20, 2.46, -0.15);
      keepCornice.castShadow = true;
      castleRoot.add(keepCornice);

      // Grand Double-Leaf Arched Castle Portal on Keep Front Wall
      var portalGroup = new THREE.Group();
      portalGroup.position.set(-0.18, 0.0, 1.00);
      castleRoot.add(portalGroup);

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

      // 3 Asymmetric Corner Bastion Turrets with Individual Weathered Roof Materials & Proportions!
      // 0: Front-Left Oldest Turret (squat & sturdy 1.06x width, 0.91x spire height, mossy worn burgundy)
      // 1: Back-Right Sun-Bleached Turret (slender & tall 0.93x width, 1.10x spire height, faded coral-ochre)
      // 2: Back-Left North-Shadowed Turret (0.98x width, 1.02x spire height, damp deep plum & lichen)
      var bastionCoords = [
        {
          x: -1.55, z: 1.05,
          rMat: M.castleOldTurretRoofMat,
          cylMat: M.dressedFieldstoneMat, // oldest turret shows older rusticated masonry lower shaft!
          radScale: 1.06, cylHScale: 0.96, spireHScale: 0.90, spireYaw: 0.32, winYaw: 0.55
        },
        {
          x: 1.35, z: -1.25,
          rMat: M.castleFadedCoralRoofMat,
          cylMat: M.castleMarbleWallMat,
          radScale: 0.93, cylHScale: 1.05, spireHScale: 1.10, spireYaw: 1.18, winYaw: 1.95
        },
        {
          x: -1.55, z: -1.35,
          rMat: M.castleNorthPlumRoofMat,
          cylMat: M.castleMarbleWallMat,
          radScale: 0.98, cylHScale: 1.00, spireHScale: 1.02, spireYaw: -0.75, winYaw: -2.15
        }
      ];
      bastionCoords.forEach(function (bc) {
        var cylH = 2.35 * bc.cylHScale;
        var cyl = new THREE.Mesh(GEOM_CACHE.castleTurretCyl, bc.cylMat);
        cyl.scale.set(bc.radScale, bc.cylHScale, bc.radScale);
        cyl.position.set(bc.x, cylH * 0.5, bc.z);
        cyl.castShadow = true;
        cyl.receiveShadow = true;
        castleRoot.add(cyl);

        var turretAO = makeContactShadow(0.86 * bc.radScale, 0.86 * bc.radScale, 0.006);
        turretAO.position.x = bc.x;
        turretAO.position.z = bc.z;
        castleRoot.add(turretAO);

        var corniceY = cylH - 0.14;
        var cornice = new THREE.Mesh(GEOM_CACHE.castleTurretCornice, M.castleMarbleWallMat);
        cornice.scale.set(bc.radScale, 1.0, bc.radScale);
        cornice.position.set(bc.x, corniceY, bc.z);
        cornice.castShadow = true;
        castleRoot.add(cornice);

        var spire = new THREE.Mesh(GEOM_CACHE.castleSpireSide, bc.rMat);
        spire.scale.set(bc.radScale, bc.spireHScale, bc.radScale);
        spire.position.set(bc.x, corniceY + 0.18, bc.z);
        spire.rotation.y = bc.spireYaw;
        spire.castShadow = true;
        spire.receiveShadow = true;
        castleRoot.add(spire);

        var tFinial = new THREE.Mesh(GEOM_CACHE.pearlSphere, M.castleFiligreeGoldMat);
        tFinial.scale.setScalar(0.82);
        tFinial.position.set(bc.x, corniceY + 0.18 + 1.55 * bc.spireHScale, bc.z);
        castleRoot.add(tFinial);

        var tWin = buildCastleArchedWindow(0.82);
        tWin.position.set(
          bc.x + Math.sin(bc.winYaw) * (0.60 * bc.radScale),
          1.44 * bc.cylHScale,
          bc.z + Math.cos(bc.winYaw) * (0.60 * bc.radScale)
        );
        tWin.rotation.y = bc.winYaw;
        castleRoot.add(tWin);
      });

      // Upper Drum + Machicolation Cornice + Ribbed Royal Rose Main Spire + 2 Lucarne Dormer Windows!
      var upperDrum = new THREE.Mesh(GEOM_CACHE.castleUpperDrum, M.castleMarbleWallMat);
      upperDrum.position.set(-0.15, 3.15, -0.15);
      upperDrum.castShadow = true;
      upperDrum.receiveShadow = true;
      castleRoot.add(upperDrum);

      var drumCornice = new THREE.Mesh(GEOM_CACHE.castleDrumCornice, M.castleMarbleWallMat);
      drumCornice.position.set(-0.15, 3.74, -0.15);
      drumCornice.castShadow = true;
      castleRoot.add(drumCornice);

      var mainSpire = new THREE.Mesh(GEOM_CACHE.castleSpireMain, M.castleMainSpireRoofMat);
      mainSpire.position.set(-0.15, 3.94, -0.15);
      mainSpire.castShadow = true;
      mainSpire.receiveShadow = true;
      castleRoot.add(mainSpire);

      // 2 Gothic Spire Dormers (Lucarnes) on Main Spire mid-slope (front-right & front-left)
      [0.32, -0.88].forEach(function (dYaw) {
        var dormer = buildMainSpireDormer(M.castleMainSpireRoofMat);
        var dRad = 0.54;
        dormer.position.set(
          -0.15 + Math.sin(dYaw) * dRad,
          4.32,
          -0.15 + Math.cos(dYaw) * dRad
        );
        dormer.rotation.y = dYaw;
        castleRoot.add(dormer);
      });

      var spireApexFinial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.05, 0.20, 20),
        M.castleFiligreeGoldMat
      );
      spireApexFinial.position.set(-0.15, 5.90, -0.15);
      castleRoot.add(spireApexFinial);

      // 10 Recessed Arched Gothic Windows on Keep (8) + Upper Drum (2)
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

      // Grounded Architectural Corbel Balconies & Terrace Pedestals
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
          sockGroup.add(makeContactShadow(0.58, 0.58, -sd.localY + 0.006));
        } else {
          var corbel = new THREE.Mesh(GEOM_CACHE.socketCorbelBalcony, M.castleMarbleWallMat);
          corbel.castShadow = true;
          corbel.receiveShadow = true;
          sockGroup.add(corbel);

          var tieDist = Math.max(0.36, Math.hypot(sd.localX - sd.anchorX, sd.localZ - sd.anchorZ));
          var tieBeam = new THREE.Mesh(GEOM_CACHE.socketWallTieBeam, M.castleMarbleWallMat);
          tieBeam.scale.set(1.0, 1.0, Math.min(1.4, tieDist / 0.58));
          tieBeam.position.set(0, -0.17, -tieDist * 0.45);
          tieBeam.castShadow = true;
          tieBeam.receiveShadow = true;
          sockGroup.add(tieBeam);
        }

        var medallion = new THREE.Mesh(GEOM_CACHE.socketBrassMedallion, M.socketBrassMedallionMat);
        medallion.position.y = 0.015;
        medallion.receiveShadow = true;
        sockGroup.add(medallion);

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
        dummy.rotation.set(ci * 0.4, ci * 0.7, 0);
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
        dummy.rotation.set(Math.PI * 0.4, -rang, 0);
        dummy.scale.setScalar(0.85 + (ri % 3) * 0.25);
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
      // 2. CASTLE TOWN DISTRICT (3 House Silhouettes x 4 Matte Roofs x 3 Plaster Tints)
      // =======================================================================
      var wellGroup = new THREE.Group();
      wellGroup.position.set(TOWN_POS.x, 0.032, TOWN_POS.z);
      var wellStone = new THREE.Mesh(GEOM_CACHE.wellBasin, M.dressedFieldstoneMat);
      wellStone.castShadow = true;
      wellStone.receiveShadow = true;
      wellGroup.add(wellStone);
      wellGroup.add(makeContactShadow(1.22, 1.22, 0.014));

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
        canalBed.position.set(TOWN_POS.x + 0.35, 0.042, TOWN_POS.z + 0.15);
        canalBed.castShadow = true;
        canalBed.receiveShadow = true;
        stageGroup.add(canalBed);

        var canalWater = new THREE.Mesh(
          G.createRoundedBoxGeometry(10.5, 0.14, 0.94, 0.03, 3, 'world', 2.2),
          M.townCanalWaterMat
        );
        canalWater.position.set(TOWN_POS.x + 0.35, 0.132, TOWN_POS.z + 0.15);
        stageGroup.add(canalWater);
        activeSceneRefs.canalWaterMesh = canalWater;

        var bridgeGroup = new THREE.Group();
        bridgeGroup.position.set(TOWN_POS.x - 1.35, 0.032, TOWN_POS.z + 0.15);
        var bridgeArch = new THREE.Mesh(
          G.createArchedGalleryWallGeometry(1.78, 0.74, 1.52, 1.05, 0.50),
          M.dressedFieldstoneMat
        );
        bridgeArch.rotation.y = Math.PI * 0.5;
        bridgeArch.castShadow = true;
        bridgeArch.receiveShadow = true;
        bridgeGroup.add(bridgeArch);

        [-0.82, 0.82].forEach(function (bxRail) {
          var rail = new THREE.Mesh(
            G.createRoundedBoxGeometry(0.08, 0.22, 1.56, 0.02, 2, 'world', 1.2),
            M.townTimberWoodMat
          );
          rail.position.set(bxRail, 0.82, 0);
          rail.castShadow = true;
          bridgeGroup.add(rail);
        });
        bridgeGroup.add(makeRectContactShadow(1.68, 1.88, 0.014));
        stageGroup.add(bridgeGroup);
      }

      var curbIM = new THREE.InstancedMesh(GEOM_CACHE.cobbleCurb, M.dressedFieldstoneMat, 44);
      for (var cb = 0; cb < 44; cb++) {
        var cbAng = (cb / 44) * Math.PI * 2;
        dummy.position.set(TOWN_POS.x + Math.cos(cbAng) * 2.18, 0.072, TOWN_POS.z + Math.sin(cbAng) * 1.94);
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
      var plasterVariants = texSystem.housePlasterVariants;
      var townRoofPalette = [
        M.townRoofRussetMat,
        M.townRoofSlateMat,
        M.townRoofUmberMat,
        M.townRoofMossClayMat
      ];

      for (var h = 0; h < houseCoords.length; h++) {
        var hc = houseCoords[h];
        var archType = h % 3; // 0: Variant A (Porch Gable), 1: Variant B (Steep 2-Story Attic Dormer), 2: Variant C (Side-Shed Workshop)
        var hGroup = new THREE.Group();
        hGroup.position.set(hc.x, 0, hc.z);
        hGroup.rotation.y = hc.rotY;
        var tallMult = archType === 1 ? 1.12 : (archType === 2 ? 0.96 : 1.0);
        hGroup.scale.set(hc.scale, hc.scale * tallMult, hc.scale);

        var houseAO = makeRectContactShadow(archType === 2 ? 1.68 : 1.46, 1.36, 0.044 / (hc.scale * tallMult));
        hGroup.add(houseAO);

        var plinth = new THREE.Mesh(GEOM_CACHE.housePlinth, M.dressedFieldstoneMat);
        plinth.position.y = 0.06;
        if (archType === 2) plinth.scale.x = 1.10;
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        hGroup.add(plinth);

        var doorstep = new THREE.Mesh(GEOM_CACHE.houseDoorstep, M.dressedFieldstoneMat);
        doorstep.position.set(0, 0.09, 0.72);
        doorstep.castShadow = true;
        doorstep.receiveShadow = true;
        hGroup.add(doorstep);

        var wallMat = plasterVariants[(h * 2 + archType) % plasterVariants.length];
        var roofMat = townRoofPalette[(h * 3 + 1) % townRoofPalette.length];
        var bodyGeom = archType === 1 ? GEOM_CACHE.houseBodyB : (archType === 2 ? GEOM_CACHE.houseBodyC : GEOM_CACHE.houseBodyA);
        var bodyY = archType === 1 ? 0.80 : (archType === 2 ? 0.71 : 0.74);
        var baseRoofY = archType === 1 ? 1.44 : (archType === 2 ? 1.27 : 1.33);
        var frontZ = archType === 1 ? 0.61 : (archType === 2 ? 0.64 : 0.63);
        var sideX = archType === 1 ? 0.64 : (archType === 2 ? 0.71 : 0.68);

        var body = new THREE.Mesh(bodyGeom, wallMat);
        body.position.y = bodyY;
        body.castShadow = true;
        body.receiveShadow = true;
        hGroup.add(body);

        // Variant A: Front door timber pent-roof canopy
        if (archType === 0) {
          var porchHood = new THREE.Mesh(GEOM_CACHE.housePorchHoodA, roofMat);
          porchHood.rotation.y = -Math.PI * 0.5;
          porchHood.position.set(0, 0.76, frontZ + 0.14);
          porchHood.castShadow = true;
          hGroup.add(porchHood);
        }

        // Variant C: Attached Lean-To Artisan Side Shed on +X flank
        if (archType === 2) {
          var shedBody = new THREE.Mesh(GEOM_CACHE.houseSideShedBodyC, wallMat);
          shedBody.position.set(0.84, 0.50, -0.04);
          shedBody.castShadow = true;
          shedBody.receiveShadow = true;
          hGroup.add(shedBody);

          var shedRoof = new THREE.Mesh(GEOM_CACHE.houseSideShedRoofC, roofMat);
          shedRoof.position.set(0.86, 0.86, -0.04);
          shedRoof.castShadow = true;
          hGroup.add(shedRoof);
        }

        var door = new THREE.Mesh(GEOM_CACHE.doorPlank, M.townTimberWoodMat);
        door.position.set(0, 0.43, frontZ + 0.005);
        door.castShadow = true;
        hGroup.add(door);

        var houseLitMat = litVariants[h % litVariants.length];
        var shutterMat = (h % 3 === 0) ? M.townAwningTealMat : ((h % 3 === 1) ? M.townTimberWoodMat : M.townAwningCoralMat);
        var windowPanes = [];

        var winSpecs = [
          { x: -0.35, y: 0.86, z: frontZ, ry: 0, front: true },
          { x: 0.35, y: 0.86, z: frontZ, ry: 0, front: true },
          { x: -0.35, y: 0.86, z: -frontZ, ry: Math.PI, front: false },
          { x: 0.35, y: 0.86, z: -frontZ, ry: Math.PI, front: false },
          { x: -sideX, y: 0.84, z: 0.0, ry: -Math.PI * 0.5, front: false }
        ];
        if (archType !== 2) {
          winSpecs.push({ x: sideX, y: 0.84, z: 0.0, ry: Math.PI * 0.5, front: false });
        }

        winSpecs.forEach(function (wp) {
          var builtWin = buildTownRecessedWindow(houseLitMat, wp.front, shutterMat);
          builtWin.group.position.set(wp.x, wp.y, wp.z);
          builtWin.group.rotation.y = wp.ry;
          hGroup.add(builtWin.group);
          windowPanes.push(builtWin.paneMesh);
        });

        var eavesLantern = new THREE.Mesh(GEOM_CACHE.doorLantern, houseLitMat);
        eavesLantern.position.set(0.0, archType === 0 ? 0.68 : 0.80, frontZ + 0.10);
        hGroup.add(eavesLantern);
        windowPanes.push(eavesLantern);

        // Pivot-mounted Gable Roof + Variant Chimney & Attic Dormer (preserves roof tilt mechanic!)
        var roofPivot = new THREE.Group();
        roofPivot.position.set(0, baseRoofY, 0);
        var roofGeom = archType === 1 ? GEOM_CACHE.houseRoofB : (archType === 2 ? GEOM_CACHE.houseRoofC : GEOM_CACHE.houseRoofA);
        var roofMesh = new THREE.Mesh(roofGeom, roofMat);
        roofMesh.castShadow = true;
        roofMesh.receiveShadow = true;
        roofPivot.add(roofMesh);

        // Variant B: Front Attic Dormer Window mounted directly on roofPivot (tilts & extinguishes with house!)
        if (archType === 1) {
          var dormerBody = new THREE.Mesh(GEOM_CACHE.houseDormerBodyB, wallMat);
          dormerBody.position.set(0, 0.34, 0.34);
          dormerBody.castShadow = true;
          roofPivot.add(dormerBody);

          var dormerRoof = new THREE.Mesh(GEOM_CACHE.houseDormerRoofB, roofMat);
          dormerRoof.position.set(0, 0.52, 0.35);
          dormerRoof.castShadow = true;
          roofPivot.add(dormerRoof);

          var atticPane = new THREE.Mesh(GEOM_CACHE.windowPane, houseLitMat);
          atticPane.scale.set(0.65, 0.62, 1.0);
          atticPane.position.set(0, 0.35, 0.585);
          roofPivot.add(atticPane);
          windowPanes.push(atticPane);
        }

        var chimX = archType === 2 ? -0.38 : 0.35;
        var chimY = archType === 1 ? 0.56 : 0.45;
        var chimZ = archType === 1 ? -0.22 : -0.18;

        var chimney = new THREE.Mesh(GEOM_CACHE.houseChimney, M.townTerracottaMat);
        chimney.position.set(chimX, chimY, chimZ);
        chimney.castShadow = true;
        roofPivot.add(chimney);

        var chimneyCap = new THREE.Mesh(GEOM_CACHE.houseChimneyCap, M.dressedFieldstoneMat);
        chimneyCap.position.set(chimX, chimY + 0.37, chimZ);
        chimneyCap.castShadow = true;
        roofPivot.add(chimneyCap);
        hGroup.add(roofPivot);

        var signPivot = new THREE.Group();
        signPivot.position.set(0.54, 1.12, frontZ + 0.02);
        var arm = new THREE.Mesh(GEOM_CACHE.signArm, M.townTimberWoodMat);
        arm.rotation.z = Math.PI * 0.5;
        arm.position.x = 0.17;
        signPivot.add(arm);
        var board = new THREE.Mesh(GEOM_CACHE.signBoard, h % 2 === 0 ? M.townAwningCoralMat : M.townAwningTealMat);
        board.position.set(0.24, -0.17, 0);
        board.castShadow = true;
        signPivot.add(board);
        hGroup.add(signPivot);

        var pot = new THREE.Mesh(GEOM_CACHE.flowerPot, M.townTerracottaMat);
        pot.position.set(-0.44, 0.038 / (hc.scale * tallMult), 0.78);
        pot.castShadow = true;
        hGroup.add(pot);

        var worldPot = new THREE.Vector3(-0.44 * hc.scale, 0.038 + 0.19 * hc.scale * tallMult, 0.78 * hc.scale);
        worldPot.applyAxisAngle(new THREE.Vector3(0, 1, 0), hc.rotY);
        worldPot.add(new THREE.Vector3(hc.x, 0, hc.z));
        potPositions.push({ houseId: h, pos: worldPot });

        var chimneyWorld = new THREE.Vector3(
          chimX * hc.scale,
          (baseRoofY + chimY + 0.42) * hc.scale * tallMult,
          chimZ * hc.scale
        );
        chimneyWorld.applyAxisAngle(new THREE.Vector3(0, 1, 0), hc.rotY);
        chimneyWorld.add(new THREE.Vector3(hc.x, 0, hc.z));

        stageGroup.add(hGroup);
        activeSceneRefs.houseEntries.push({
          houseId: h,
          group: hGroup,
          litWindowMat: houseLitMat,
          windowPanes: windowPanes,
          roofPivot: roofPivot,
          baseRoofY: baseRoofY,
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
        stallGroup.position.set(sx, 0.036, sz);
        stallGroup.rotation.y = -sang + Math.PI * 0.5;
        stallGroup.add(makeRectContactShadow(1.04, 0.68, 0.012));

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

      // Keep non-metallic stone/roof IBL restrained so shadow sides stay dramatically dark,
      // while letting gold, gems & newly added pastel spires gleam more as ornaments accumulate!
      var cRatio = state.maxOrnaments > 0 ? (state.castleDetailLevel / state.maxOrnaments) : 0;
      M.castleMarbleWallMat.envMapIntensity = 0.34 + cRatio * 0.22;
      M.castleMainSpireRoofMat.envMapIntensity = 0.54 + cRatio * 0.32;
      M.castleOldTurretRoofMat.envMapIntensity = 0.26 + cRatio * 0.14;
      M.castleFadedCoralRoofMat.envMapIntensity = 0.40 + cRatio * 0.20;
      M.castleNorthPlumRoofMat.envMapIntensity = 0.34 + cRatio * 0.18;
      M.castleNewOrnamentSpireMatRose.envMapIntensity = 0.85 + cRatio * 0.48;
      M.castleNewOrnamentSpireMatPlum.envMapIntensity = 0.85 + cRatio * 0.48;
      M.castleFiligreeGoldMat.envMapIntensity = 1.25 + cRatio * 0.65;
      M.castleJewelRubyMat.envMapIntensity = 1.60 + cRatio * 0.65;
      M.castleJewelSapphireMat.envMapIntensity = 1.60 + cRatio * 0.65;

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

      // Evening Golden-Hour -> Deep Night Lighting Progression (high dynamic contrast, zero washed-out fill!)
      var townAliveRatio = state.shopCount > 0 ? (state.litShopCount / state.shopCount) : 1.0;
      townWarmLight.intensity = 0.42 * townAliveRatio;
      castleGlowLight.intensity = 0.18 + cRatio * 1.15;

      dirLight.intensity = 0.58 + townAliveRatio * 1.24; // 1.82 at start -> 0.58 at blackout
      hemiLight.intensity = 0.10 + townAliveRatio * 0.11; // 0.21 at start -> 0.10 at blackout
      rimLight.intensity = 0.17 + (1.0 - townAliveRatio) * 0.13;

      texSystem.housePlasterVariants.forEach(function (pm) {
        pm.envMapIntensity = 0.08 + state.townEnvReflectivity * 0.14;
      });
      M.townCanalWaterMat.envMapIntensity = 0.45 + state.townEnvReflectivity * 1.10;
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

      var camLerp = 1 - Math.exp(-8.5 * clampedDt);
      var parallaxLerp = 1 - Math.exp(-7.0 * clampedDt);
      camState.azimuth += (camState.goalAzimuth - camState.azimuth) * camLerp;
      camState.elevation += (camState.goalElevation - camState.elevation) * camLerp;
      camState.distance += (camState.goalDistance - camState.distance) * camLerp;
      camState.parallaxAz += (camState.goalParallaxAz - camState.parallaxAz) * parallaxLerp;
      camState.parallaxEl += (camState.goalParallaxEl - camState.parallaxEl) * parallaxLerp;
      camState.target.lerp(camState.goalTarget, camLerp);
      syncCameraImmediate();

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
          dummy.rotation.set(elapsed * 1.4, elapsed * 1.9, 0);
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
          var targetCanalY = 0.042 + state.waterLevelRatio * 0.09;
          activeSceneRefs.canalWaterMesh.position.y += (targetCanalY - activeSceneRefs.canalWaterMesh.position.y) * Math.min(1, clampedDt * 4);
          activeSceneRefs.canalWaterMesh.visible = state.waterLevelRatio > 0.02;
        }

        if (activeSceneRefs.townFlowerBlossomsIM) {
          var bIdx = 0;
          for (var fp = 0; fp < activeSceneRefs.flowerPotCoords.length; fp++) {
            var potInfo = activeSceneRefs.flowerPotCoords[fp];
            var blooming = state.houses[potInfo.houseId] && state.houses[potInfo.houseId].flowersBlooming;
            var bScale = blooming ? 0.82 : 0.0001;
            for (var sub = 0; sub < 3; sub++) {
              var subAng = (sub / 3) * Math.PI * 2;
              dummy.position.set(
                potInfo.pos.x + Math.cos(subAng) * 0.06,
                potInfo.pos.y + (sub === 0 ? 0.04 : 0.01),
                potInfo.pos.z + Math.sin(subAng) * 0.06
              );
              dummy.rotation.set(0.18, subAng, 0);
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
              dummy.rotation.set(0, elapsed * 0.5 + sm, 0);
              dummy.scale.setScalar(Math.sin(sp.age * Math.PI) * 0.15);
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

            dummy.position.set(path.pos.x, 0.040 + bob, path.pos.z);
            dummy.rotation.set(0, -path.angle, Math.sin(elapsed * 5 + c) * 0.06);
            dummy.scale.setScalar(cScale);
            dummy.updateMatrix();
            activeSceneRefs.citizenBodyIM.setMatrixAt(c, dummy.matrix);

            dummy.position.set(path.pos.x, 0.560 + bob, path.pos.z);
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
