// src/game.js
// Main Three.js True-3D Interactive Game Engine for 『ひとくちだけ ぜんぶとる（Hitokuchi Dake 3D）』(v3 Full Visual Overhaul):
// - Wide-plank satin oak tabletop (long-grain normalized UVs + world macro shader) + center placemat runner exposing all contact AOs
// - Branching street & indoor trees (treeBark + 280-leaflet canopyFoliage + welded organic tufts + 3D leaf sprigs + terrace planters)
// - CNC aluminum & obsidian-bezel Cafe Digital Menu Tablet (wordless/numberless 2x2 illustrated Gorilla-Glass LCD + radiosity debris tray)
// - 2-layer folded ecru herringbone linen napkin, concave saddle brass cutlery rest, bolstered mirror silver fork + forkRestAO
// - High-contrast patisserie lighting ratio (Key 1.44 / Fill 0.17 / Rim 0.58 / Hemi 0.23) + interior corner & under-table dark anchors.
(function (global) {
  'use strict';

  const TABLE_TOP_Y = 1.60;
  const SAUCER_POS = new THREE.Vector3(2.04, TABLE_TOP_Y, 1.02);
  const DEBRIS_TRAY_POS = new THREE.Vector3(2.36, TABLE_TOP_Y, 0.02);
  const FORK_REST_POS = new THREE.Vector3(1.618, TABLE_TOP_Y + 0.055, 1.226);
  const ARCHIVE_ORIGIN = new THREE.Vector3(-2.12, TABLE_TOP_Y, -0.35);
  const BELL_POS = new THREE.Vector3(-1.36, TABLE_TOP_Y, 1.16);

  const GameApp = {
    scene: null,
    camera: null,
    renderer: null,
    registry: null,
    pmremGen: null,
    keyLight: null,
    animatedCanopies: [],

    // True-3D PerspectiveCamera spherical orbit + parallax + dynamic action offsets
    camSpherical: {
      theta: 0.0,
      phi: 1.04,
      radius: 5.35,
      targetTheta: 0.0,
      targetPhi: 1.04,
      targetRadius: 5.35,
      lookAt: new THREE.Vector3(0.06, 1.86, -0.35),
      targetLookAt: new THREE.Vector3(0.06, 1.86, -0.35),
      parallaxX: 0,
      parallaxY: 0,
      targetParallaxX: 0,
      targetParallaxY: 0,
      dynRadiusOffset: 0,
      dynPhiOffset: 0,
      dynLookOffset: new THREE.Vector3(0, 0, 0),
      pipeFocusPoint: new THREE.Vector3(0, TABLE_TOP_Y, 0)
    },

    // Stage & Interactive State Machine
    stageIndex: 0,
    stageData: null,
    stageOutcomeState: 'STATE_ACTIVE_PLAY',
    canDrawBridge: true,
    canLiftTopping: true,
    canAdvanceStage: false,
    bitesRemaining: 1,

    // Entities
    friendEntity: null,
    forkEntity: null,
    forkHaloMesh: null,
    forkRestAO: null,
    bellEntity: null,
    clocheEntity: null,
    slumpedRimMessGroup: null,
    hintRingMesh: null,
    userHasBridgedEver: false,

    // Graph connectivity network for current dish
    bridgeGroup: null,
    bridgeNodes: [],
    bridgeSegments: [],
    adjacency: {},

    // Active Lift Animation & Catenary Physics state
    liftAnim: null,

    // Persistent Cross-Stage Physical Accumulations (NEVER cleared across Stages 1->4!)
    stolenSaucerWrap: null,
    playerSaucerRadiosity: null,
    permanentStolenItems: [],
    currentAttemptStolenItems: [],

    debrisTrayWrap: null,
    debrisTrayRadiosity: null,
    permanentDebrisChunks: [],
    currentAttemptDebrisChunks: [],
    fallingDebrisList: [],

    archivedDishesWrap: null,
    archivedBareDishes: [],

    // Pointer / Gesture tracking
    raycaster: new THREE.Raycaster(),
    pointerNDC: new THREE.Vector2(),
    gesture: {
      active: false,
      mode: 'NONE',
      downX: 0,
      downY: 0,
      lastX: 0,
      lastY: 0,
      isDrawingBridge: false,
      downTopping: null,
      downOnFork: false,
      downOnBell: false,
      hitDishOnDown: false,
      lastNodeId: null,
      strokeAnchoredToppings: new Set(),
      onDishSamples: 0,
      offDishSamples: 0,
      lastOverhangPos: null
    },

    clock: null,
    rafId: null,
    finaleConfetti: [],

    init: function () {
      const container = document.getElementById('canvas-wrap');
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(w, h);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 0.98;
      if (THREE.sRGBEncoding) {
        this.renderer.outputEncoding = THREE.sRGBEncoding;
      }
      container.appendChild(this.renderer.domElement);

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(global.OKLCH.PALETTE.fogWarmAtrium, 0.0155);

      this.camera = new THREE.PerspectiveCamera(45, w / Math.max(1, h), 0.1, 160);

      // PMREMGenerator + RoomEnvironment for crisp clearcoat porcelain, Gorilla glass, berries & silverware
      this.pmremGen = new THREE.PMREMGenerator(this.renderer);
      this.pmremGen.compileEquirectangularShader();
      const envScene = global.OKLCH.createRoomEnvironmentScene();
      this.scene.environment = this.pmremGen.fromScene(envScene, 0.04).texture;

      global.Radiosity.initPrebakedStamps();
      this.registry = global.Textures.MaterialRegistry.initAll();

      this._setupLighting();
      this._buildPatisserieEnvironment();
      this._buildPersistentAccumulationStations();
      this._buildInteractiveActors();
      this._bindEvents();

      this.loadStage(0, false);

      const cp0 = this.stageData.def.cameraPreset;
      this.camSpherical.radius = cp0.radius;
      this.camSpherical.phi = cp0.phi;
      this.camSpherical.theta = cp0.theta;
      this.camSpherical.lookAt.set(cp0.target[0], cp0.target[1], cp0.target[2]);

      this.update(0.016, 0.0);
      this.renderer.render(this.scene, this.camera);

      this.clock = new THREE.Clock();
      const self = this;
      function loop() {
        self.rafId = requestAnimationFrame(loop);
        const dt = Math.min(0.05, self.clock.getDelta());
        const elapsed = self.clock.elapsedTime;
        self.update(dt, elapsed);
        self.renderer.render(self.scene, self.camera);
      }
      loop();
    },

    _setupLighting: function () {
      const P = global.OKLCH.PALETTE;

      // (1) Key Light: Warm afternoon sunlight streaming through patisserie windows (high-contrast 1.44 intensity)
      const keyLight = new THREE.DirectionalLight(P.keyWarmLight, 1.44);
      keyLight.position.set(-5.6, 9.2, 5.0);
      keyLight.target.position.set(0.2, 1.5, -0.3);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 1.0;
      keyLight.shadow.camera.far = 28.0;
      keyLight.shadow.bias = -0.00014;
      keyLight.shadow.normalBias = 0.0045;
      keyLight.shadow.radius = 2.4;
      this.scene.add(keyLight);
      this.scene.add(keyLight.target);
      this.keyLight = keyLight;
      this._updateShadowFrustumForStage(0);

      // (2) Fill Light: Restrained opposite sky bounce (0.17 preserves rich shadow-side sculpting & darks!)
      const fillLight = new THREE.DirectionalLight(P.fillCoolLight, 0.17);
      fillLight.position.set(6.4, 4.4, -4.2);
      fillLight.castShadow = false;
      this.scene.add(fillLight);

      // (3) Rim / Back Light: Warm backlight from rear patisserie windows outlining Friend, whipped crown & juicy berries!
      const rimLight = new THREE.DirectionalLight(P.rimWarmLight, 0.58);
      rimLight.position.set(0.4, 5.4, -5.8);
      rimLight.target.position.set(0.0, 1.7, 0.0);
      rimLight.castShadow = false;
      this.scene.add(rimLight);
      this.scene.add(rimLight.target);

      // (4) HemisphereLight: Restrained 0.23 intensity + deep blue-violet ground bounce OKLCH(0.20, 0.068, 282)
      const hemiLight = new THREE.HemisphereLight(P.shadowAmbientSky, P.shadowGroundBounce, 0.23);
      this.scene.add(hemiLight);
    },

    _updateShadowFrustumForStage: function (stageIndex) {
      if (!this.keyLight) return;
      const d = (stageIndex === 3) ? 9.8 : 4.2;
      const cam = this.keyLight.shadow.camera;
      cam.left = -d;
      cam.right = d;
      cam.top = d;
      cam.bottom = -d;
      cam.updateProjectionMatrix();
    },

    _buildPatisserieEnvironment: function () {
      const reg = this.registry;
      const G = global.Geometries;
      this.animatedCanopies = [];

      // Sky gradient dome
      const skyDome = new THREE.Mesh(new THREE.SphereGeometry(88, 32, 24), reg.get('mat_sky_dome'));
      this.scene.add(skyDome);

      // Interior Patisserie Stone Tile Floor (normalized scaleU/V -> authentic ~31cm terracotta & limestone tiles)
      const floorGeo = G.createBeveledBlock(22, 0.2, 16, 0.04, 6, { scaleU: 1.0 / 6.2, scaleV: 1.0 / 6.2 });
      const floor = new THREE.Mesh(floorGeo, reg.get('mat_patisserie_floor'));
      floor.position.set(0, -0.1, -0.2);
      floor.receiveShadow = true;
      this.scene.add(floor);

      // =========================================================================
      // LAYER 1: Patisserie Interior Midground (z = -3.2m .. -5.45m, x = +/-8.8m)
      // =========================================================================
      const backWallZ = -5.45;
      const wainscotMat = reg.get('mat_wainscot_wood');

      // 1A. Vertical-Grain Wainscot Wood Paneling + Horizontal Molding Rail
      const wainscotBack = new THREE.Mesh(
        G.createBeveledBlock(18.2, 1.38, 0.28, 0.04, 6, { scaleU: 1.0 / 2.2, scaleV: 1.0 / 1.15, verticalGrain: true }),
        wainscotMat
      );
      wainscotBack.position.set(0, 0.69, backWallZ);
      wainscotBack.receiveShadow = true;
      this.scene.add(wainscotBack);

      const moldingBack = new THREE.Mesh(
        G.createBeveledBlock(18.3, 0.09, 0.34, 0.02, 6, { scaleU: 1.0 / 2.8, scaleV: 1.0 / 1.2 }),
        wainscotMat
      );
      moldingBack.position.set(0, 1.40, backWallZ + 0.02);
      moldingBack.castShadow = true;
      moldingBack.receiveShadow = true;
      this.scene.add(moldingBack);

      // Interior Corner Crease Ambient Occlusion Strips (anchoring dark wall-to-floor & ceiling corners!)
      const cornerMat = reg.get('mat_corner_ao');
      const backWallCreaseUp = new THREE.Mesh(new THREE.PlaneGeometry(18.0, 0.48), cornerMat);
      backWallCreaseUp.position.set(0, 0.24, backWallZ + 0.145);
      backWallCreaseUp.renderOrder = 1;
      this.scene.add(backWallCreaseUp);

      const backWallCreaseFloorGeo = new THREE.PlaneGeometry(18.0, 0.62);
      backWallCreaseFloorGeo.rotateX(-Math.PI / 2);
      backWallCreaseFloorGeo.rotateY(Math.PI); // Dark edge (v=0) flush against back wall!
      const backWallCreaseFloor = new THREE.Mesh(backWallCreaseFloorGeo, cornerMat);
      backWallCreaseFloor.position.set(0, 0.004, backWallZ + 0.45);
      backWallCreaseFloor.renderOrder = 1;
      this.scene.add(backWallCreaseFloor);

      const ceilingCrease = new THREE.Mesh(new THREE.PlaneGeometry(18.0, 0.50), cornerMat);
      ceilingCrease.rotation.z = Math.PI;
      ceilingCrease.position.set(0, 4.86, backWallZ + 0.185);
      ceilingCrease.renderOrder = 1;
      this.scene.add(ceilingCrease);

      // Warm Plaster Pillars framing 3 large lattice windows
      const pillarSpecs = [
        { x: -8.15, w: 1.50 },
        { x: -3.10, w: 1.40 },
        { x:  3.10, w: 1.40 },
        { x:  8.15, w: 1.50 }
      ];
      for (let i = 0; i < pillarSpecs.length; i++) {
        const ps = pillarSpecs[i];
        const pil = new THREE.Mesh(G.createBeveledBlock(ps.w, 3.20, 0.34, 0.05, 6, { scaleU: 0.4, scaleV: 0.4 }), reg.get('mat_wall_plaster'));
        pil.position.set(ps.x, 2.98, backWallZ);
        pil.castShadow = true;
        pil.receiveShadow = true;
        this.scene.add(pil);
      }

      // Upper plaster wall header & exposed wainscot-stained ceiling beams
      const upperHeader = new THREE.Mesh(G.createBeveledBlock(18.2, 1.55, 0.36, 0.05, 6, { scaleU: 0.35, scaleV: 0.35 }), reg.get('mat_wall_plaster'));
      upperHeader.position.set(0, 5.12, backWallZ);
      this.scene.add(upperHeader);

      for (let b = -2; b <= 2; b++) {
        const beam = new THREE.Mesh(
          G.createBeveledBlock(0.24, 0.28, 11.5, 0.03, 6, { scaleU: 1.0 / 2.6, scaleV: 1.0 / 1.2, swapXZ: true }),
          wainscotMat
        );
        beam.position.set(b * 3.1, 5.22, -0.5);
        this.scene.add(beam);
      }

      // Left & Right Interior Side Walls + Side Floor Corner Crease AO
      [-8.8, 8.8].forEach(function (sx) {
        const sign = sx < 0 ? 1 : -1;
        const swLow = new THREE.Mesh(
          G.createBeveledBlock(0.30, 1.40, 13.5, 0.04, 6, { scaleU: 1.0 / 2.2, scaleV: 1.0 / 1.15, verticalGrain: true }),
          wainscotMat
        );
        swLow.position.set(sx, 0.70, 0.8);
        swLow.receiveShadow = true;
        this.scene.add(swLow);

        const swHigh = new THREE.Mesh(G.createBeveledBlock(0.30, 4.40, 13.5, 0.04, 6, { scaleU: 0.35, scaleV: 0.35 }), reg.get('mat_wall_plaster'));
        swHigh.position.set(sx, 3.60, 0.8);
        swHigh.receiveShadow = true;
        this.scene.add(swHigh);

        const sideCreaseUp = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 0.48), cornerMat);
        sideCreaseUp.rotation.y = sign * Math.PI * 0.5;
        sideCreaseUp.position.set(sx + sign * 0.155, 0.24, 0.8);
        sideCreaseUp.renderOrder = 1;
        this.scene.add(sideCreaseUp);

        const sideCreaseFloorGeo = new THREE.PlaneGeometry(13.5, 0.62);
        sideCreaseFloorGeo.rotateX(-Math.PI / 2);
        sideCreaseFloorGeo.rotateY(sign * Math.PI * 0.5);
        const sideCreaseFloor = new THREE.Mesh(sideCreaseFloorGeo, cornerMat);
        sideCreaseFloor.position.set(sx + sign * 0.46, 0.004, 0.8);
        sideCreaseFloor.renderOrder = 1;
        this.scene.add(sideCreaseFloor);
      }, this);

      // Brass Wainscot Stud Medallions
      const studGeo = new THREE.SphereGeometry(0.055, 18, 14);
      const wallStuds = new THREE.InstancedMesh(studGeo, reg.get('mat_gold_bell'), 36);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < 36; i++) {
        if (i < 22) {
          dummy.position.set(-7.9 + i * 0.75, 1.18, backWallZ + 0.15);
          dummy.scale.set(1.1, 1.1, 0.5);
        } else if (i < 29) {
          dummy.position.set(-8.63, 1.18, -4.4 + (i - 22) * 1.1);
          dummy.scale.set(0.5, 1.1, 1.1);
        } else {
          dummy.position.set(8.63, 1.18, -4.4 + (i - 29) * 1.1);
          dummy.scale.set(0.5, 1.1, 1.1);
        }
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        wallStuds.setMatrixAt(i, dummy.matrix);
      }
      wallStuds.instanceMatrix.needsUpdate = true;
      this.scene.add(wallStuds);

      // 1B. Three Wood-Framed Lattice Patisserie Windows + Marble Sills + Striped Canopies
      const windowSpecs = [
        { cx: -5.55, w: 3.45 },
        { cx:  0.00, w: 4.75 },
        { cx:  5.55, w: 3.45 }
      ];
      for (let wIdx = 0; wIdx < windowSpecs.length; wIdx++) {
        const ws = windowSpecs[wIdx];
        const wGrp = new THREE.Group();
        wGrp.position.set(ws.cx, 0, backWallZ);

        const sill = new THREE.Mesh(G.createBeveledBlock(ws.w + 0.24, 0.08, 0.44, 0.02, 6), reg.get('mat_porcelain_plate'));
        sill.position.set(0, 1.44, 0.04);
        sill.receiveShadow = true;
        wGrp.add(sill);

        const topFrame = new THREE.Mesh(G.createBeveledBlock(ws.w + 0.16, 0.12, 0.22, 0.02, 6, { scaleU: 0.4, scaleV: 0.4 }), wainscotMat);
        topFrame.position.set(0, 4.34, 0.0);
        wGrp.add(topFrame);

        [-ws.w * 0.5, ws.w * 0.5].forEach(function (fx) {
          const jamb = new THREE.Mesh(G.createBeveledBlock(0.11, 2.90, 0.20, 0.02, 6, { scaleU: 0.4, scaleV: 0.4, verticalGrain: true }), wainscotMat);
          jamb.position.set(fx, 2.89, 0.0);
          wGrp.add(jamb);
        });

        const vCols = ws.w > 4.0 ? 3 : 2;
        for (let vc = 1; vc < vCols; vc++) {
          const mx = -ws.w * 0.5 + (vc / vCols) * ws.w;
          const vMul = new THREE.Mesh(G.createBeveledBlock(0.065, 2.86, 0.12, 0.015, 5, { scaleU: 0.4, scaleV: 0.4, verticalGrain: true }), wainscotMat);
          vMul.position.set(mx, 2.89, 0.0);
          wGrp.add(vMul);
        }
        [2.38, 3.38].forEach(function (my) {
          const hMul = new THREE.Mesh(G.createBeveledBlock(ws.w, 0.06, 0.12, 0.015, 5, { scaleU: 0.4, scaleV: 0.4 }), wainscotMat);
          hMul.position.set(0, my, 0.0);
          wGrp.add(hMul);
        });

        const stripeCount = ws.w > 4.0 ? 9 : 7;
        const sw = ws.w / stripeCount;
        for (let s = 0; s < stripeCount; s++) {
          const isRed = (s % 2 === 0);
          const sl = new THREE.Mesh(
            G.createBeveledBlock(sw * 0.98, 0.36, 0.52, 0.02, 5, { scaleU: 0.6, scaleV: 0.6 }),
            reg.get(isRed ? 'mat_canopy_red' : 'mat_linen_cloth')
          );
          sl.position.set(-ws.w * 0.5 + (s + 0.5) * sw, 4.18, 0.24);
          sl.rotation.x = 0.42;
          sl.castShadow = true;
          wGrp.add(sl);
        }

        this.scene.add(wGrp);
      }

      // 1C. Two Wooden Patisserie Wall Shelves + Rolled-Rim Terracotta Potted Olive/Ficus Indoor Trees
      [-3.10, 3.10].forEach(function (px, idx) {
        const shelfGrp = new THREE.Group();
        shelfGrp.position.set(px, 0, backWallZ + 0.24);

        [2.15, 2.88].forEach(function (sy, tier) {
          const board = new THREE.Mesh(G.createBeveledBlock(1.18, 0.055, 0.32, 0.015, 6, { scaleU: 0.5, scaleV: 0.5 }), wainscotMat);
          board.position.set(0, sy, 0.12);
          board.castShadow = true;
          board.receiveShadow = true;
          shelfGrp.add(board);

          [-0.42, 0.42].forEach(function (bx) {
            const br = new THREE.Mesh(G.createBeveledBlock(0.04, 0.16, 0.22, 0.01, 5), reg.get('mat_gold_bell'));
            br.position.set(bx, sy - 0.10, 0.08);
            shelfGrp.add(br);
          });

          if (tier === 0) {
            const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.06, 20), reg.get('mat_porcelain_plate'));
            stand.position.set(-0.26, sy + 0.06, 0.12);
            shelfGrp.add(stand);
            const miniDome = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), reg.get('mat_cloche_glass'));
            miniDome.position.set(-0.26, sy + 0.09, 0.12);
            shelfGrp.add(miniDome);

            const jar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.19, 18), reg.get('mat_strawberry_3'));
            jar1.position.set(0.16, sy + 0.12, 0.12);
            shelfGrp.add(jar1);
            const lid1 = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.035, 18), reg.get('mat_gold_bell'));
            lid1.position.set(0.16, sy + 0.22, 0.12);
            shelfGrp.add(lid1);

            const jar2 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 18), reg.get('mat_bridge_custard'));
            jar2.position.set(0.36, sy + 0.10, 0.10);
            shelfGrp.add(jar2);
          } else {
            const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.24, 22), reg.get('mat_gold_bell'));
            pot.position.set((idx === 0 ? -0.18 : 0.18), sy + 0.14, 0.12);
            pot.castShadow = true;
            shelfGrp.add(pot);

            const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.22, 20), reg.get('mat_porcelain_plate'));
            canister.position.set((idx === 0 ? 0.22 : -0.22), sy + 0.13, 0.12);
            shelfGrp.add(canister);
          }
        });
        this.scene.add(shelfGrp);

        // Organic Terracotta Potted Indoor Olive/Ficus Tree (forked bark trunk + 10 welded tufts + 8 leaf sprigs)
        const indoorTree = G.createIndoorPottedTree(reg, idx + 1);
        indoorTree.group.position.set(px + (idx === 0 ? -0.58 : 0.58), 0, -4.82);
        this.scene.add(indoorTree.group);
        this.animatedCanopies.push({ crown: indoorTree.crownGroup, seed: idx + 11, amp: 0.005 });
      }, this);

      // 1D. Three Warm Glowing Brass & Opal-Glass Pendant Lamps
      [-2.35, 0.00, 2.35].forEach(function (lx) {
        const lampGrp = new THREE.Group();
        lampGrp.position.set(lx, 3.48, -2.45);

        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.75, 10), reg.get('mat_iron_railing'));
        cord.position.y = 0.98;
        lampGrp.add(cord);

        const brassCap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.13, 0.14, 22), reg.get('mat_gold_bell'));
        brassCap.position.y = 0.17;
        lampGrp.add(brassCap);

        const brassRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.016, 14, 28), reg.get('mat_gold_bell'));
        brassRing.rotation.x = Math.PI / 2;
        brassRing.position.y = 0.03;
        lampGrp.add(brassRing);

        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.185, 24, 20), reg.get('mat_pendant_lamp'));
        globe.scale.set(1.0, 0.92, 1.0);
        lampGrp.add(globe);

        this.scene.add(lampGrp);
      }, this);

      // 1E. Background Sub-Bistro Round Tables & Chairs (in mat_wainscot_wood with deep floor contact AO)
      const bgTables = [[-5.65, -3.55], [5.75, -3.55]];
      for (let bt = 0; bt < bgTables.length; bt++) {
        const bx = bgTables[bt][0];
        const bz = bgTables[bt][1];
        const subT = new THREE.Group();
        subT.position.set(bx, 0, bz);

        const sTop = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.88, 0.07, 32), wainscotMat);
        sTop.position.y = 1.42;
        sTop.castShadow = true;
        sTop.receiveShadow = true;
        subT.add(sTop);

        const sCloth = new THREE.Mesh(new THREE.CylinderGeometry(0.80, 0.83, 0.025, 32), reg.get('mat_linen_cloth'));
        sCloth.position.y = 1.465;
        subT.add(sCloth);

        const sPed = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.10, 1.38, 18), reg.get('mat_iron_railing'));
        sPed.position.y = 0.70;
        subT.add(sPed);

        const sBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.05, 24), reg.get('mat_iron_railing'));
        sBase.position.y = 0.025;
        subT.add(sBase);

        const sAO = reg.createContactDisc(0.88);
        sAO.position.y = 0.003;
        subT.add(sAO);
        this.scene.add(subT);

        [-0.96, 0.96].forEach(function (chOffset, cIdx) {
          const ch = new THREE.Group();
          ch.position.set(bx + chOffset, 0, bz - 0.18);
          ch.rotation.y = cIdx === 0 ? 1.15 : -1.15;

          const cSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.33, 0.05, 24), wainscotMat);
          cSeat.position.y = 0.84;
          cSeat.castShadow = true;
          ch.add(cSeat);

          [[-0.20, -0.20], [0.20, -0.20], [-0.20, 0.20], [0.20, 0.20]].forEach(function (lp) {
            const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.018, 0.84, 12), wainscotMat);
            cLeg.position.set(lp[0], 0.42, lp[1]);
            ch.add(cLeg);
          });

          const bPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.76, 12), wainscotMat);
          bPostL.position.set(-0.22, 1.22, -0.24);
          ch.add(bPostL);
          const bPostR = bPostL.clone();
          bPostR.position.x = 0.22;
          ch.add(bPostR);
          const bCrest = new THREE.Mesh(G.createBeveledBlock(0.50, 0.07, 0.05, 0.015, 5, { scaleU: 0.5, scaleV: 0.5 }), wainscotMat);
          bCrest.position.set(0, 1.58, -0.24);
          ch.add(bCrest);
          for (let sp = -1; sp <= 1; sp++) {
            const spM = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.68, 10), wainscotMat);
            spM.position.set(sp * 0.10, 1.20, -0.24);
            ch.add(spM);
          }

          const chAO = reg.createContactDisc(0.50);
          chAO.position.y = 0.003;
          ch.add(chAO);
          this.scene.add(ch);
        }, this);
      }

      // =========================================================================
      // LAYER 2: Exterior Sunlit Terrace, Iron Balustrade, Planter Shrubbery & 6 Branching Boulevard Trees
      // =========================================================================
      const terraceFloor = new THREE.Mesh(G.createBeveledBlock(34, 0.22, 10, 0.04, 5, { scaleU: 0.25, scaleV: 0.25 }), reg.get('mat_exterior_stone'));
      terraceFloor.position.set(0, -0.05, -10.5);
      terraceFloor.receiveShadow = true;
      this.scene.add(terraceFloor);

      // Wrought-iron terrace railing (z = -6.85m)
      const topRail = new THREE.Mesh(G.createBeveledBlock(22, 0.06, 0.07, 0.015, 5), reg.get('mat_iron_railing'));
      topRail.position.set(0, 1.96, -6.85);
      this.scene.add(topRail);
      const midRail = new THREE.Mesh(G.createBeveledBlock(22, 0.045, 0.055, 0.01, 5), reg.get('mat_iron_railing'));
      midRail.position.set(0, 1.12, -6.85);
      this.scene.add(midRail);

      const balusterGeo = new THREE.CylinderGeometry(0.018, 0.020, 1.92, 10);
      const balusters = new THREE.InstancedMesh(balusterGeo, reg.get('mat_iron_railing'), 56);
      for (let i = 0; i < 56; i++) {
        dummy.position.set(-10.4 + i * 0.38, 0.98, -6.85);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        balusters.setMatrixAt(i, dummy.matrix);
      }
      balusters.instanceMatrix.needsUpdate = true;
      this.scene.add(balusters);

      // 4 Terrace Balustrade Planter Boxes with Low Shrubbery (z = -7.22m, enriching lower window view!)
      const planterXs = [-5.55, -1.52, 1.52, 5.55];
      for (let pIdx = 0; pIdx < planterXs.length; pIdx++) {
        const planter = G.createTerracePlanterBox(reg, 2.25, pIdx + 1);
        planter.position.set(planterXs[pIdx], 0.05, -7.24);
        this.scene.add(planter);
      }

      // 6 Branching Organic Boulevard Street Trees (trunk forks at y = 1.48..1.64m right inside window panes!)
      const treePositions = [
        [-7.15, -8.25, 1.04],
        [-3.95, -7.90, 1.08],
        [-1.35, -8.45, 0.98],
        [ 1.50, -8.35, 1.04],
        [ 4.15, -7.95, 1.07],
        [ 7.35, -8.25, 1.02]
      ];
      for (let t = 0; t < treePositions.length; t++) {
        const tp = treePositions[t];
        const builtTree = G.createOrganicTreeAssembly(reg, t + 1);
        builtTree.group.position.set(tp[0], 0, tp[1]);
        builtTree.group.scale.setScalar(tp[2]);
        this.scene.add(builtTree.group);
        this.animatedCanopies.push({ crown: builtTree.crownGroup, seed: t + 1, amp: 0.017 });
      }

      // =========================================================================
      // LAYER 3: Distant European Stone Apartment & Cafe Facades (z = -16.6m .. -17.6m)
      // =========================================================================
      const buildingSpecs = [
        { x: -9.8, z: -16.8, w: 6.2, h: 9.2 },
        { x: -3.2, z: -17.6, w: 6.4, h: 10.4 },
        { x:  3.4, z: -17.2, w: 6.2, h: 9.8 },
        { x:  9.9, z: -16.6, w: 6.4, h: 9.0 }
      ];
      for (let bIdx = 0; bIdx < buildingSpecs.length; bIdx++) {
        const bs = buildingSpecs[bIdx];
        const bGrp = new THREE.Group();
        bGrp.position.set(bs.x, 0, bs.z);

        const body = new THREE.Mesh(G.createBeveledBlock(bs.w, bs.h, 2.4, 0.08, 5, { scaleU: 0.28, scaleV: 0.28 }), reg.get('mat_exterior_stone'));
        body.position.y = bs.h * 0.5;
        bGrp.add(body);

        const cornice = new THREE.Mesh(G.createBeveledBlock(bs.w + 0.25, 0.26, 2.6, 0.04, 5), reg.get('mat_porcelain_plate'));
        cornice.position.y = bs.h + 0.05;
        bGrp.add(cornice);

        const roof = new THREE.Mesh(G.createBeveledBlock(bs.w - 0.3, 1.45, 2.1, 0.08, 5, { scaleU: 0.35, scaleV: 0.35 }), reg.get('mat_exterior_roof'));
        roof.position.y = bs.h + 0.85;
        bGrp.add(roof);

        const cafeAwning = new THREE.Mesh(G.createBeveledBlock(bs.w * 0.78, 0.48, 1.25, 0.04, 5, { scaleU: 0.4, scaleV: 0.4 }), reg.get('mat_canopy_red'));
        cafeAwning.position.set(0, 2.45, 1.45);
        cafeAwning.rotation.x = 0.38;
        bGrp.add(cafeAwning);

        for (let row = 0; row < 2; row++) {
          const wy = 4.2 + row * 2.45;
          for (let col = -1; col <= 1; col++) {
            const wx = col * (bs.w * 0.27);
            const winPane = new THREE.Mesh(G.createBeveledBlock(0.92, 1.55, 0.14, 0.02, 4), reg.get('mat_iron_railing'));
            winPane.position.set(wx, wy, 1.22);
            bGrp.add(winPane);

            const winSill = new THREE.Mesh(G.createBeveledBlock(1.12, 0.12, 0.26, 0.02, 4), reg.get('mat_porcelain_plate'));
            winSill.position.set(wx, wy - 0.82, 1.28);
            bGrp.add(winSill);
          }
        }

        this.scene.add(bGrp);
      }

      // =========================================================================
      // FOREGROUND HERO DINING TABLE (Wide-Plank Satin Oak + Center Placemat Runner + 2-Fold Napkin & Saddle Brass Rest)
      // =========================================================================
      const tableGroup = new THREE.Group();

      // Normalized long-grain wide-board oak UVs (scaleU = 1/2.8m along X, scaleV = 1/1.45m across Z)
      const tabletop = new THREE.Mesh(
        G.createBeveledBlock(6.6, 0.18, 3.5, 0.07, 8, { scaleU: 1.0 / 2.8, scaleV: 1.0 / 1.45 }),
        reg.get('mat_oak_table')
      );
      tabletop.position.set(0.10, TABLE_TOP_Y - 0.09, 0.18);
      tabletop.castShadow = true;
      tabletop.receiveShadow = true;
      tableGroup.add(tabletop);

      // Center Woven Placemat Runner (2.36m x 0.008m x 2.18m at x=-0.20 -> leaves right tableware 100% on bare solid wood!)
      const runner = new THREE.Mesh(
        G.createBeveledBlock(2.36, 0.008, 2.18, 0.004, 6, { scaleU: 0.42, scaleV: 0.45 }),
        reg.get('mat_linen_cloth')
      );
      runner.position.set(-0.20, TABLE_TOP_Y + 0.004, -0.02);
      runner.receiveShadow = true;
      tableGroup.add(runner);

      const runnerAO = reg.createRectContactPlane(2.48, 2.30, 0.68);
      runnerAO.position.set(-0.20, TABLE_TOP_Y + 0.0018, -0.02);
      tableGroup.add(runnerAO);

      // 2-Layer U-Folded Ecru Herringbone Linen Napkin angled tangentially outside the center plate rim on bare oak wood!
      const napkinAngle = -0.75;
      const napkin = new THREE.Mesh(G.createFoldedNapkinGeometry(0.42, 0.64, 0.022), reg.get('mat_napkin_cloth'));
      napkin.position.set(1.38, TABLE_TOP_Y + 0.001, 1.48);
      napkin.rotation.y = napkinAngle;
      napkin.castShadow = true;
      napkin.receiveShadow = true;
      tableGroup.add(napkin);

      const napkinAO = reg.createRectContactPlane(0.49, 0.72, 0.88);
      napkinAO.position.set(1.38, TABLE_TOP_Y + 0.0028, 1.48);
      napkinAO.rotation.y = napkinAngle;
      tableGroup.add(napkinAO);

      // Concave Saddle Brass Cutlery Rest seated on upper half of folded napkin (r = 2.02m > 1.85m plate rim -> 100% visible!)
      const cutleryRest = new THREE.Mesh(G.createCutleryRestGeometry(), reg.get('mat_gold_bell'));
      cutleryRest.position.set(1.468, TABLE_TOP_Y + 0.019, 1.387);
      cutleryRest.rotation.y = napkinAngle;
      cutleryRest.castShadow = true;
      cutleryRest.receiveShadow = true;
      tableGroup.add(cutleryRest);

      const cutleryRestAO = reg.createRectContactPlane(0.27, 0.085, 0.80);
      cutleryRestAO.position.set(1.468, TABLE_TOP_Y + 0.0225, 1.387);
      cutleryRestAO.rotation.y = napkinAngle;
      tableGroup.add(cutleryRestAO);

      // Dedicated resting contact shadow for the Silver Fork on the napkin (shown when forkEntity.mode === 'REST_SIDE')
      this.forkRestAO = reg.createRectContactPlane(0.11, 0.74, 0.76);
      this.forkRestAO.position.set(1.365, TABLE_TOP_Y + 0.0232, 1.495);
      this.forkRestAO.rotation.y = napkinAngle;
      tableGroup.add(this.forkRestAO);

      // Turned wooden table legs + strengthened under-table floor dark anchor
      const legPts = [
        new THREE.Vector2(0.0,  0.0),
        new THREE.Vector2(0.11, 0.0),
        new THREE.Vector2(0.10, 0.45),
        new THREE.Vector2(0.16, 0.85),
        new THREE.Vector2(0.13, 1.32),
        new THREE.Vector2(0.18, 1.50),
        new THREE.Vector2(0.0,  1.50)
      ];
      const legGeo = new THREE.LatheGeometry(legPts, 32);
      legGeo.computeVertexNormals();
      const legCoords = [[-2.75, -1.22], [2.95, -1.22], [-2.75, 1.58], [2.95, 1.58]];
      for (let i = 0; i < legCoords.length; i++) {
        const leg = new THREE.Mesh(legGeo, reg.get('mat_oak_table'));
        leg.position.set(legCoords[i][0], 0, legCoords[i][1]);
        leg.castShadow = true;
        tableGroup.add(leg);

        const ao = reg.createContactDisc(0.52);
        ao.position.set(legCoords[i][0], 0.003, legCoords[i][1]);
        tableGroup.add(ao);
      }

      // Deep anchored under-table floor shadow (L ~= 0.14..0.20)
      const underTableRectAO = reg.createRectContactPlane(6.9, 4.0, 0.94);
      underTableRectAO.position.set(0.10, 0.0035, 0.18);
      tableGroup.add(underTableRectAO);

      const underTableCoreAO = reg.createContactDisc(3.2);
      underTableCoreAO.scale.set(1.15, 1, 0.68);
      underTableCoreAO.position.set(0.10, 0.0045, 0.18);
      tableGroup.add(underTableCoreAO);

      this.scene.add(tableGroup);
    },

    _buildPersistentAccumulationStations: function () {
      const reg = this.registry;
      const G = global.Geometries;

      // ACCUMULATION 1: Player's Stolen Topping Saucer (Foreground Right on bare oak wood, crisp exposed saucerAO!)
      this.stolenSaucerWrap = new THREE.Group();
      this.stolenSaucerWrap.position.copy(SAUCER_POS);
      this.scene.add(this.stolenSaucerWrap);

      this.playerSaucerRadiosity = global.Radiosity.createRadiositySurface(
        reg, 'mat_rad_player_saucer', 'porcelain', 512, 0.44,
        { roughness: 1.0, metalness: 0.0, clearcoat: 0.92, clearcoatRoughness: 0.07, envMapIntensity: 0.92 }
      );
      const saucerMesh = new THREE.Mesh(G.createPorcelainPlateGeometry(0.44, 0.095), this.playerSaucerRadiosity.material);
      saucerMesh.castShadow = true;
      saucerMesh.receiveShadow = true;
      this.stolenSaucerWrap.add(saucerMesh);

      const saucerAO = reg.createContactDisc(0.52);
      saucerAO.position.y = 0.0028;
      this.stolenSaucerWrap.add(saucerAO);

      // ACCUMULATION 2: Cafe Tabletop Digital Menu Tablet (CNC Aluminum Unibody + Obsidian Bezel + Front Camera + Wordless Gorilla-Glass LCD)
      // 100% preserves debrisTrayWrap & debrisTrayRadiosity collapsed-bridge accumulation & color bleed!
      this.debrisTrayWrap = new THREE.Group();
      this.debrisTrayWrap.position.copy(DEBRIS_TRAY_POS);
      this.debrisTrayWrap.rotation.y = -0.09;
      this.scene.add(this.debrisTrayWrap);

      // Rounded-rect contact AO directly on bare oak tabletop (y = 0.0028m)
      const tabletAO = reg.createRectContactPlane(0.96, 1.22, 0.92);
      tabletAO.position.y = 0.0028;
      this.debrisTrayWrap.add(tabletAO);

      // 4 anti-slip dark rubber corner pads creating a crisp 3mm shadow gap under the aluminum chassis
      const padGeo = new THREE.CylinderGeometry(0.036, 0.038, 0.005, 16);
      const bezelMat = reg.get('mat_tablet_bezel');
      const aluMat = reg.get('mat_tablet_aluminum');
      const padCoords = [[-0.33, -0.45], [0.33, -0.45], [-0.33, 0.45], [0.33, 0.45]];
      for (let p = 0; p < padCoords.length; p++) {
        const pad = new THREE.Mesh(padGeo, bezelMat);
        pad.position.set(padCoords[p][0], 0.0035, padCoords[p][1]);
        this.debrisTrayWrap.add(pad);
      }

      // CNC Anodized Aluminum Unibody Chassis + Chamfered Outer Lip + Physical Side Power/Volume Buttons
      const chassis = new THREE.Mesh(G.createBeveledBlock(0.86, 0.032, 1.12, 0.052, 10, { scaleU: 1.0, scaleV: 1.0 }), aluMat);
      chassis.position.y = 0.020;
      chassis.castShadow = true;
      chassis.receiveShadow = true;
      this.debrisTrayWrap.add(chassis);

      const chamferRim = new THREE.Mesh(G.createBeveledBlock(0.835, 0.006, 1.095, 0.046, 10, { scaleU: 1.0, scaleV: 1.0 }), aluMat);
      chamferRim.position.y = 0.0365;
      this.debrisTrayWrap.add(chamferRim);

      const pwrBtn = new THREE.Mesh(G.createBeveledBlock(0.014, 0.010, 0.068, 0.003, 6), aluMat);
      pwrBtn.position.set(0.433, 0.021, -0.26);
      this.debrisTrayWrap.add(pwrBtn);

      const volBtn = new THREE.Mesh(G.createBeveledBlock(0.014, 0.010, 0.118, 0.003, 6), aluMat);
      volBtn.position.set(0.433, 0.021, -0.10);
      this.debrisTrayWrap.add(volBtn);

      const usbPort = new THREE.Mesh(G.createBeveledBlock(0.072, 0.008, 0.012, 0.003, 5), bezelMat);
      usbPort.position.set(0.0, 0.019, 0.558);
      this.debrisTrayWrap.add(usbPort);

      // Recessed Obsidian Black Glass Bezel Plate (dark visual anchor L = 0.17, clearcoat 1.0)
      const bezelPlate = new THREE.Mesh(G.createBeveledBlock(0.80, 0.008, 1.06, 0.040, 10, { scaleU: 1.0, scaleV: 1.0 }), bezelMat);
      bezelPlate.position.y = 0.038;
      bezelPlate.receiveShadow = true;
      this.debrisTrayWrap.add(bezelPlate);

      // Front-facing Camera Lens Assembly (metallic housing ring + deep sapphire glass lens + ambient sensor dot)
      const camRingGeo = new THREE.TorusGeometry(0.013, 0.0028, 12, 24);
      camRingGeo.rotateX(Math.PI / 2);
      const camRing = new THREE.Mesh(camRingGeo, reg.get('mat_iron_railing'));
      camRing.position.set(0.0, 0.0426, -0.494);
      this.debrisTrayWrap.add(camRing);

      const camLens = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 16, 12), reg.get('mat_friend_eye'));
      camLens.scale.set(1.0, 0.32, 1.0);
      camLens.position.set(0.0, 0.0425, -0.494);
      this.debrisTrayWrap.add(camLens);

      const sensorDot = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.002, 12), reg.get('mat_iron_railing'));
      sensorDot.position.set(0.042, 0.0424, -0.494);
      this.debrisTrayWrap.add(sensorDot);

      // Gorilla-Glass Wordless/Numberless Illustrated LCD Active Screen (radiosity-enabled + subtle LCD backlight emissive!)
      this.debrisTrayRadiosity = global.Radiosity.createRadiositySurface(
        reg, 'mat_rad_debris_tray', 'tabletScreen', 512, 0.42,
        { roughness: 1.0, metalness: 0.02, clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.25 }
      );
      const screenGeo = new THREE.PlaneGeometry(0.71, 0.92);
      screenGeo.rotateX(-Math.PI / 2);
      const screenMesh = new THREE.Mesh(screenGeo, this.debrisTrayRadiosity.material);
      screenMesh.position.set(0.0, 0.0428, 0.012);
      screenMesh.receiveShadow = true;
      this.debrisTrayWrap.add(screenMesh);

      // ACCUMULATION 3: Archived Bare Dishes keeping their baked Radiosity stains (Left bare oak tabletop)
      this.archivedDishesWrap = new THREE.Group();
      this.scene.add(this.archivedDishesWrap);
    },

    _buildInteractiveActors: function () {
      const reg = this.registry;
      const G = global.Geometries;

      // Expressive Friend sitting across the table on wooden bistro chair
      this.friendEntity = global.Friend.createFriendCharacter(reg);
      this.friendEntity.group.position.set(0, 0.68, -2.05);
      this.scene.add(this.friendEntity.group);

      // 3D 4-Tine Bolstered Mirror-Silver Pastry Fork cradled physically in the saddle brass cutlery rest & folded napkin!
      this.forkEntity = {
        mesh: G.createSilverForkMesh(reg),
        mode: 'REST_SIDE',
        hoverPos: FORK_REST_POS.clone(),
        targetPos: FORK_REST_POS.clone()
      };
      this.forkEntity.mesh.rotation.order = 'YXZ';
      this.forkEntity.mesh.position.copy(FORK_REST_POS);
      this.forkEntity.mesh.scale.setScalar(0.60);
      this.scene.add(this.forkEntity.mesh);

      const haloGeo = new THREE.TorusGeometry(0.30, 0.026, 20, 36);
      haloGeo.rotateX(Math.PI / 2);
      this.forkHaloMesh = new THREE.Mesh(haloGeo, reg.get('mat_hint_ring'));
      this.forkHaloMesh.visible = false;
      this.scene.add(this.forkHaloMesh);

      // 3D Golden Patisserie Service Bell (appears on stage clear to advance!)
      this.bellEntity = G.createGoldenBellMesh(reg);
      this.bellEntity.group.position.copy(BELL_POS);
      this.bellEntity.group.visible = false;
      this.scene.add(this.bellEntity.group);

      // 3D Glass Cloche Dome (seals remaining toppings on incomplete 1-bite failure!)
      this.clocheEntity = {
        group: null,
        active: false,
        currentY: TABLE_TOP_Y + 3.6,
        targetY: TABLE_TOP_Y + 0.048
      };

      this.slumpedRimMessGroup = new THREE.Group();
      this.slumpedRimMessGroup.visible = false;
      this.scene.add(this.slumpedRimMessGroup);

      const hintGeo = new THREE.TorusGeometry(0.19, 0.030, 20, 32);
      hintGeo.rotateX(Math.PI / 2);
      this.hintRingMesh = new THREE.Mesh(hintGeo, reg.get('mat_hint_ring'));
      this.scene.add(this.hintRingMesh);
    },

    loadStage: function (index, rollbackAttemptOnly) {
      if (rollbackAttemptOnly) {
        for (let i = 0; i < this.currentAttemptStolenItems.length; i++) {
          const item = this.currentAttemptStolenItems[i];
          if (item.parent) item.parent.remove(item);
        }
        this.currentAttemptStolenItems = [];

        for (let j = 0; j < this.currentAttemptDebrisChunks.length; j++) {
          const ch = this.currentAttemptDebrisChunks[j];
          if (ch.parent) ch.parent.remove(ch);
        }
        this.currentAttemptDebrisChunks = [];
      } else {
        this.permanentStolenItems = this.permanentStolenItems.concat(this.currentAttemptStolenItems);
        this.currentAttemptStolenItems = [];
        this.permanentDebrisChunks = this.permanentDebrisChunks.concat(this.currentAttemptDebrisChunks);
        this.currentAttemptDebrisChunks = [];
      }

      if (this.stageData && this.stageData.stageGroup) {
        this.scene.remove(this.stageData.stageGroup);
      }
      if (this.bridgeGroup) {
        this.scene.remove(this.bridgeGroup);
      }
      if (this.clocheEntity.group) {
        this.scene.remove(this.clocheEntity.group);
        this.clocheEntity.group = null;
      }
      this._clearSlumpedMess();

      this.stageIndex = index;
      this._updateShadowFrustumForStage(index);
      this.stageData = global.Stages.buildStageContent(index, this.registry, TABLE_TOP_Y);
      this.scene.add(this.stageData.stageGroup);

      this.bridgeGroup = new THREE.Group();
      this.scene.add(this.bridgeGroup);
      this.bridgeNodes = [];
      this.bridgeSegments = [];
      this.adjacency = {};
      for (let t = 0; t < this.stageData.toppings.length; t++) {
        this.adjacency[t] = new Set();
      }

      this.clocheEntity.group = global.Geometries.createGlassClocheMesh(this.registry, this.stageData.def.clocheRadius);
      this.clocheEntity.group.visible = false;
      this.clocheEntity.active = false;
      this.clocheEntity.currentY = TABLE_TOP_Y + 3.8;
      this.clocheEntity.group.position.set(0, this.clocheEntity.currentY, 0);
      this.scene.add(this.clocheEntity.group);

      this.stageOutcomeState = 'STATE_ACTIVE_PLAY';
      this.canDrawBridge = true;
      this.canLiftTopping = true;
      this.canAdvanceStage = false;
      this.bitesRemaining = 1;
      this.liftAnim = null;

      const fp = this.stageData.def.friendPos || [0, 0.68, this.stageData.def.friendZ];
      this.friendEntity.group.position.set(fp[0], fp[1], fp[2]);
      this.friendEntity.group.rotation.y = (fp[0] < -0.5) ? 0.28 : 0.0;
      this.friendEntity.setPose('OFFERING_ONE_BITE');
      this.friendEntity.setNervousCoverage(0);

      // Reset Silver Fork grounded onto the saddle brass cutlery rest & folded linen napkin
      this.forkEntity.mode = 'REST_SIDE';
      this.forkEntity.targetPos.copy(FORK_REST_POS);
      this.forkEntity.mesh.position.copy(FORK_REST_POS);
      this.forkEntity.mesh.scale.setScalar(0.60);
      this.forkEntity.mesh.rotation.set(1.59, -0.75, 0.0);
      if (this.forkRestAO) this.forkRestAO.visible = true;
      this.forkHaloMesh.visible = false;
      this.bellEntity.group.visible = false;

      const cp = this.stageData.def.cameraPreset;
      this.camSpherical.targetRadius = cp.radius;
      this.camSpherical.targetPhi = cp.phi;
      this.camSpherical.targetTheta = cp.theta;
      this.camSpherical.targetLookAt.set(cp.target[0], cp.target[1], cp.target[2]);

      this._syncHudBadges();
    },

    _clearSlumpedMess: function () {
      while (this.slumpedRimMessGroup.children.length > 0) {
        this.slumpedRimMessGroup.remove(this.slumpedRimMessGroup.children[0]);
      }
      this.slumpedRimMessGroup.visible = false;
    },

    _spawnSlumpedRimMess: function (worldPos) {
      this._clearSlumpedMess();
      const style = this.stageData.def.bridgeStyle;
      const matId = style === 'cheese' ? 'mat_bridge_cheese' : (style === 'custard' ? 'mat_bridge_custard' : 'mat_bridge_cream');
      const basePos = worldPos ? worldPos.clone() : new THREE.Vector3(1.18, TABLE_TOP_Y + 0.05, 0.78);
      basePos.y = Math.max(TABLE_TOP_Y + 0.04, Math.min(TABLE_TOP_Y + 0.25, basePos.y));

      for (let i = 0; i < 5; i++) {
        const dropGeo = new THREE.SphereGeometry(0.088 - i * 0.01, 24, 18);
        const drop = new THREE.Mesh(dropGeo, this.registry.get(matId));
        drop.position.set(
          basePos.x + (i - 2) * 0.075,
          TABLE_TOP_Y + 0.034 + (i % 2) * 0.018,
          basePos.z + Math.sin(i * 1.4) * 0.085
        );
        drop.scale.set(1.35, 0.45, 1.25);
        drop.castShadow = true;
        this.slumpedRimMessGroup.add(drop);
      }
      this.slumpedRimMessGroup.visible = true;
    },

    getConnectedCluster: function (rootToppingId) {
      const visited = new Set();
      const queue = [rootToppingId];
      visited.add(rootToppingId);
      const result = [];
      const toppings = this.stageData.toppings;

      while (queue.length > 0) {
        const curr = queue.shift();
        const tObj = toppings[curr];
        if (tObj && tObj.state !== 'STACKED_ON_SAUCER') {
          result.push(tObj);
        }
        const neighbors = this.adjacency[curr];
        if (neighbors) {
          neighbors.forEach(function (nb) {
            if (!visited.has(nb) && toppings[nb] && toppings[nb].state !== 'STACKED_ON_SAUCER') {
              visited.add(nb);
              queue.push(nb);
            }
          });
        }
      }
      return result;
    },

    getLargestCluster: function () {
      const toppings = this.stageData.toppings;
      let best = [];
      const seen = new Set();
      for (let i = 0; i < toppings.length; i++) {
        if (toppings[i].state === 'STACKED_ON_SAUCER' || seen.has(i)) continue;
        const cl = this.getConnectedCluster(i);
        cl.forEach(function (t) { seen.add(t.id); });
        if (cl.length > best.length) best = cl;
      }
      return best;
    },

    getRemainingToppings: function () {
      return this.stageData.toppings.filter(function (t) { return t.state !== 'STACKED_ON_SAUCER'; });
    },

    _addBridgeLinkBetweenToppings: function (topA, topB) {
      if (!topA || !topB || topA.id === topB.id) return false;
      if (this.adjacency[topA.id].has(topB.id)) return false;

      this.adjacency[topA.id].add(topB.id);
      this.adjacency[topB.id].add(topA.id);

      const segEntity = global.Geometries.createBridgeSegmentEntity(
        this.registry,
        topA.bridgeAnchorPos,
        topB.bridgeAnchorPos,
        this.stageData.def.bridgeStyle,
        this.stageData.toppings
      );
      this.bridgeGroup.add(segEntity.group);
      this.bridgeSegments.push({
        topIdA: topA.id,
        topIdB: topB.id,
        entity: segEntity
      });

      const steps = 4;
      for (let s = 1; s < steps; s++) {
        const u = s / steps;
        const wx = topA.homePos.x + (topB.homePos.x - topA.homePos.x) * u;
        const wz = topA.homePos.z + (topB.homePos.z - topA.homePos.z) * u;
        const surf = (u < 0.5 ? topA.hostRadiosity : topB.hostRadiosity) || topA.hostRadiosity;
        if (surf) {
          const ox = u < 0.5 ? (topA.homePos.x - topA.localRadX) : (topB.homePos.x - topB.localRadX);
          const oz = u < 0.5 ? (topA.homePos.z - topA.localRadZ) : (topB.homePos.z - topB.localRadZ);
          surf.bakeBleedAtLocal(wx - ox, wz - oz, this.stageData.def.bridgePigment, 0.36, 0.45, s < steps - 1);
        }
      }

      const cluster = this.getConnectedCluster(topB.id);
      const remCount = this.getRemainingToppings().length;
      for (let i = 0; i < cluster.length; i++) {
        cluster[i].state = 'LINKED_ON_DISH';
        cluster[i].bounceVel = 0.095;
      }

      this.userHasBridgedEver = true;
      global.AudioFX.playLinkSnap(cluster.length, remCount);
      this._propagateClusterStateToActors();
      return true;
    },

    _propagateClusterStateToActors: function () {
      const rem = this.getRemainingToppings();
      const largest = this.getLargestCluster();
      const linkedSize = largest.length >= 2 ? largest.length : (this.bridgeSegments.length > 0 ? largest.length : 0);
      const coverage = rem.length > 0 ? (linkedSize / rem.length) : 0;

      if (this.stageOutcomeState === 'STATE_ACTIVE_PLAY') {
        this.friendEntity.setPose('OFFERING_ONE_BITE');
        this.friendEntity.setNervousCoverage(coverage);
      }

      if (linkedSize >= 2) {
        const centroid = new THREE.Vector3();
        let maxY = TABLE_TOP_Y;
        for (let i = 0; i < largest.length; i++) {
          centroid.add(largest[i].bridgeAnchorPos);
          if (largest[i].bridgeAnchorPos.y > maxY) maxY = largest[i].bridgeAnchorPos.y;
        }
        centroid.multiplyScalar(1 / largest.length);
        this.forkEntity.targetPos.set(centroid.x, maxY + 0.52, centroid.z);
        this.forkEntity.mode = (linkedSize === rem.length) ? 'READY_FULL_SWEEP' : 'READY_PARTIAL';
        this.forkHaloMesh.visible = true;
        if (this.forkRestAO) this.forkRestAO.visible = false;
      } else {
        this.forkEntity.mode = 'REST_SIDE';
        this.forkEntity.targetPos.copy(FORK_REST_POS);
        this.forkHaloMesh.visible = false;
        if (this.forkRestAO) this.forkRestAO.visible = true;
      }
    },

    // Pure conditional evaluator used by both live pointer input AND window.__verifyInteractiveStates()!
    evaluateBiteOrStrokeDecision: function (inputMetrics) {
      const total = Math.max(1, inputMetrics.totalStageToppings);
      const connected = inputMetrics.connectedClusterCount || 0;
      const offDishRatio = inputMetrics.offDishRatio || 0;
      const anchoredCount = inputMetrics.anchoredCount || 0;
      const gestureKind = inputMetrics.gestureKind;

      if (gestureKind === 'BRIDGE_STROKE_END') {
        if (anchoredCount === 0 && offDishRatio >= 0.45 && (inputMetrics.sampleCount || 0) >= 3) {
          return {
            outcomeStateId: 'STATE_OVERHANG_WHIFF_FAIL',
            isGoalAchieved: false,
            autoCorrected: false,
            liftedCount: 0,
            remainingLockedUnderDome: false,
            overhangCollapsed: true,
            canAdvanceStage: false,
            friendPose: 'PUZZLED'
          };
        }
        return {
          outcomeStateId: 'STATE_ACTIVE_PLAY',
          isGoalAchieved: false,
          autoCorrected: false,
          liftedCount: 0,
          remainingLockedUnderDome: false,
          overhangCollapsed: false,
          canAdvanceStage: false,
          friendPose: 'OFFERING_ONE_BITE'
        };
      }

      if (connected === 0) {
        return {
          outcomeStateId: 'STATE_OVERHANG_WHIFF_FAIL',
          isGoalAchieved: false,
          autoCorrected: false,
          liftedCount: 0,
          remainingLockedUnderDome: false,
          overhangCollapsed: true,
          canAdvanceStage: false,
          friendPose: 'PUZZLED'
        };
      }

      if (connected === total) {
        return {
          outcomeStateId: 'STATE_FULL_HEIST_CLEAR',
          isGoalAchieved: true,
          autoCorrected: false,
          liftedCount: total,
          remainingLockedUnderDome: false,
          overhangCollapsed: false,
          canAdvanceStage: true,
          friendPose: 'SHOCKED_JAWDROP'
        };
      }

      return {
        outcomeStateId: 'STATE_PARTIAL_BITE_DOME_LOCKED',
        isGoalAchieved: false,
        autoCorrected: false,
        liftedCount: connected,
        remainingLockedUnderDome: true,
        overhangCollapsed: false,
        canAdvanceStage: false,
        friendPose: 'GUARDING_DISH'
      };
    },

    _applyEvaluatedDecision: function (decision, clusterToppings, spearRootTopping, lastPoint) {
      if (decision.outcomeStateId === 'STATE_ACTIVE_PLAY') return;

      if (decision.outcomeStateId === 'STATE_OVERHANG_WHIFF_FAIL') {
        this.stageOutcomeState = 'STATE_OVERHANG_WHIFF_FAIL';
        this.canLiftTopping = false;
        this.canAdvanceStage = false;
        this._spawnSlumpedRimMess(lastPoint);
        this.forkEntity.mode = 'TIPPED_WHIFF';
        this.forkEntity.targetPos.set(1.05, TABLE_TOP_Y + 0.14, 0.86);
        if (this.forkRestAO) this.forkRestAO.visible = false;
        this.forkHaloMesh.visible = false;
        this.friendEntity.setPose('PUZZLED');
        global.AudioFX.playForkWhiffFail();
        this._syncHudBadges();
        return;
      }

      const isFullSweep = (decision.outcomeStateId === 'STATE_FULL_HEIST_CLEAR');
      this.canDrawBridge = false;
      this.canLiftTopping = false;
      this.bitesRemaining = 0;
      this.forkHaloMesh.visible = false;
      if (this.forkRestAO) this.forkRestAO.visible = false;

      for (let i = 0; i < clusterToppings.length; i++) {
        const t = clusterToppings[i];
        t.state = 'LIFTING';
        if (t.hostRadiosity) {
          t.hostRadiosity.bakeBleedAtLocal(t.localRadX, t.localRadZ, t.pigmentKey, 0.64, 0.55, i < clusterToppings.length - 1);
        }
      }

      const rootTop = spearRootTopping || clusterToppings[0];
      const clusterSet = new Set(clusterToppings.map(function (t) { return t.id; }));
      const attachedBridges = this.bridgeSegments.filter(
        function (seg) { return clusterSet.has(seg.topIdA) && clusterSet.has(seg.topIdB); }
      );

      let totalMass = 0;
      for (let m = 0; m < clusterToppings.length; m++) {
        totalMass += clusterToppings[m].mass;
      }

      const depthMap = {};
      depthMap[rootTop.id] = 0;
      const q = [rootTop.id];
      while (q.length > 0) {
        const cur = q.shift();
        this.adjacency[cur].forEach(function (nb) {
          if (clusterSet.has(nb) && depthMap[nb] === undefined) {
            depthMap[nb] = depthMap[cur] + 1;
            q.push(nb);
          }
        });
      }

      this.forkEntity.mode = 'LIFTING';
      global.AudioFX.playBigHeistLift(isFullSweep);
      if (isFullSweep) {
        this.friendEntity.setPose('SHOCKED_JAWDROP');
      }

      this.liftAnim = {
        progress: 0,
        duration: this.stageIndex === 3 ? 1.85 : 1.38,
        isFullSweep: isFullSweep,
        pendingDecision: decision,
        rootTop: rootTop,
        clusterToppings: clusterToppings,
        attachedBridges: attachedBridges,
        totalMass: totalMass,
        depthMap: depthMap,
        startOrigin: rootTop.homePos.clone(),
        peakHeight: this.stageIndex === 3 ? 3.55 : (this.stageIndex === 2 ? 2.45 : 2.05)
      };
    },

    _completeLiftDelivery: function (anim) {
      const reg = this.registry;
      const existingCount = this.permanentStolenItems.length + this.currentAttemptStolenItems.length;

      // 1. Stack all lifted toppings physically onto the player's Stolen Topping Saucer
      for (let i = 0; i < anim.clusterToppings.length; i++) {
        const t = anim.clusterToppings[i];
        t.state = 'STACKED_ON_SAUCER';
        if (t.aoDisc) t.aoDisc.visible = false;

        const stackIdx = existingCount + i;
        const layer = Math.floor(stackIdx / 7);
        const slot = stackIdx % 7;
        const ringR = (slot === 0 && layer > 0) ? 0.025 : Math.max(0.06, 0.29 - layer * 0.018) * (0.44 + (slot % 3) * 0.24);
        const ang = stackIdx * 2.39996;
        const lx = Math.cos(ang) * ringR;
        const lz = Math.sin(ang) * ringR;
        const ly = 0.09 + layer * 0.17 + (slot % 2) * 0.035;

        if (t.group.parent) t.group.parent.remove(t.group);
        t.group.position.set(lx, ly, lz);
        t.group.rotation.set(
          Math.sin(stackIdx * 1.7) * 0.22,
          ang,
          Math.cos(stackIdx * 1.3) * 0.22
        );
        t.group.scale.setScalar(0.82);
        this.stolenSaucerWrap.add(t.group);
        this.currentAttemptStolenItems.push(t.group);

        this.playerSaucerRadiosity.bakeBleedAtLocal(lx, lz, t.pigmentKey, 0.30, 0.55, i < anim.clusterToppings.length - 1);
      }
      this.playerSaucerRadiosity.commitUpload();

      // 2. Fracture & crumble every used bridge segment directly onto the Gorilla-Glass Tablet Screen!
      const style = this.stageData.def.bridgeStyle;
      const chunkMatId = style === 'cheese' ? 'mat_bridge_cheese' : (style === 'custard' ? 'mat_bridge_custard' : 'mat_bridge_cream');
      const bridgePigment = this.stageData.def.bridgePigment;

      for (let b = 0; b < anim.attachedBridges.length; b++) {
        const seg = anim.attachedBridges[b];
        if (seg.entity.group.parent) {
          seg.entity.group.parent.remove(seg.entity.group);
        }

        const chunksPerSeg = anim.attachedBridges.length > 24 ? 1 : 2;
        for (let c = 0; c < chunksPerSeg; c++) {
          const isSpongePiece = (style === 'cream' && c === 1);
          const cGeo = isSpongePiece
            ? global.Geometries.createBeveledBlock(0.16, 0.04, 0.10, 0.014, 5)
            : new THREE.CylinderGeometry(0.046, 0.056, 0.19, 18);
          if (!isSpongePiece) cGeo.rotateZ(Math.PI / 2);

          const cMesh = new THREE.Mesh(cGeo, reg.get(isSpongePiece ? 'mat_bridge_sponge_strip' : chunkMatId));
          cMesh.castShadow = true;
          cMesh.receiveShadow = true;

          const pileIdx = this.permanentDebrisChunks.length + this.currentAttemptDebrisChunks.length;
          const pLayer = Math.floor(pileIdx / 10);
          const tx = ((pileIdx * 37) % 100 / 100 - 0.5) * Math.max(0.18, 0.54 - pLayer * 0.04);
          const tz = ((pileIdx * 61) % 100 / 100 - 0.5) * Math.max(0.24, 0.72 - pLayer * 0.05);
          const ty = 0.066 + pLayer * 0.064; // Flush onto Gorilla-glass screen at y = 0.0428m!

          cMesh.position.set(
            SAUCER_POS.x - DEBRIS_TRAY_POS.x + (Math.random() - 0.5) * 0.28,
            1.10 + Math.random() * 0.40,
            SAUCER_POS.z - DEBRIS_TRAY_POS.z + (Math.random() - 0.5) * 0.28
          );
          this.debrisTrayWrap.add(cMesh);
          this.currentAttemptDebrisChunks.push(cMesh);

          this.fallingDebrisList.push({
            mesh: cMesh,
            targetLocal: new THREE.Vector3(tx, ty, tz),
            t: 0,
            dur: 0.42 + Math.random() * 0.22,
            startLocal: cMesh.position.clone(),
            rotTarget: new THREE.Euler(Math.random() * 2.5, Math.random() * 3.1, Math.random() * 2.5)
          });

          this.debrisTrayRadiosity.bakeBleedAtLocal(tx, tz, bridgePigment, 0.20, 0.52, true);
        }
      }
      this.debrisTrayRadiosity.commitUpload();

      global.AudioFX.playSaucerStackAndBridgeCrumble(anim.clusterToppings.length);

      // 3. Transition into Final Mutually Exclusive Terminal State & return fork cleanly to cutlery rest!
      if (anim.isFullSweep) {
        this.stageOutcomeState = 'STATE_FULL_HEIST_CLEAR';
        this.canAdvanceStage = true;
        this.forkEntity.mode = 'REST_SIDE';
        this.forkEntity.targetPos.copy(FORK_REST_POS);

        this.bellEntity.group.visible = true;
        this.bellEntity.group.scale.setScalar(0.01);

        if (this.stageIndex === 3) {
          this._spawnFinaleCelebration();
        }
      } else {
        this.stageOutcomeState = 'STATE_PARTIAL_BITE_DOME_LOCKED';
        this.canAdvanceStage = false;
        this.canDrawBridge = false;
        this.canLiftTopping = false;
        this.forkEntity.mode = 'REST_SIDE';
        this.forkEntity.targetPos.copy(FORK_REST_POS);

        this.friendEntity.setPose('GUARDING_DISH');
        if (this.clocheEntity.group) {
          this.clocheEntity.group.visible = true;
          this.clocheEntity.active = true;
        }
        global.AudioFX.playClocheSealFail();
      }

      this.liftAnim = null;
      this._syncHudBadges();
    },

    _archiveClearedDishAndAdvance: function () {
      if (!this.canAdvanceStage) return;
      global.AudioFX.playServiceBell();

      if (this.stageData && this.stageData.archiveDishes.length > 0 && this.archivedBareDishes.length < 3) {
        const bareDish = this.stageData.archiveDishes[0];
        if (bareDish.parent) bareDish.parent.remove(bareDish);
        const slot = this.archivedBareDishes.length;
        bareDish.scale.setScalar(0.42);
        bareDish.position.set(
          ARCHIVE_ORIGIN.x + (slot % 2) * 0.22,
          TABLE_TOP_Y + 0.002,
          ARCHIVE_ORIGIN.z + slot * 0.72
        );
        this.archivedDishesWrap.add(bareDish);
        this.archivedBareDishes.push(bareDish);
      }

      if (this.stageIndex < global.Stages.STAGE_DEFS.length - 1) {
        this.loadStage(this.stageIndex + 1, false);
      } else {
        this.loadStage(0, false);
      }
    },

    _spawnFinaleCelebration: function () {
      const mats = ['mat_strawberry_3', 'mat_gold_bell', 'mat_macaron_rose', 'mat_macaron_pistachio', 'mat_butter_cookie'];
      const geo = global.Geometries.createBeveledBlock(0.14, 0.03, 0.14, 0.02, 5);
      for (let i = 0; i < 36; i++) {
        const m = new THREE.Mesh(geo, this.registry.get(mats[i % mats.length]));
        m.position.set((Math.random() - 0.5) * 7.5, TABLE_TOP_Y + 3.5 + Math.random() * 2.5, (Math.random() - 0.5) * 4.5);
        this.scene.add(m);
        this.finaleConfetti.push({
          mesh: m,
          vy: -0.7 - Math.random() * 0.6,
          rx: (Math.random() - 0.5) * 4,
          rz: (Math.random() - 0.5) * 4,
          life: 4.5
        });
      }
    },

    _updatePointerNDC: function (clientX, clientY) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointerNDC.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      this.pointerNDC.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    },

    _findNearestToppingAtScreen: function (clientX, clientY, extraPx) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      const maxPx = (this.stageData ? this.stageData.def.screenSnapPx : 46) + (extraPx || 0);
      let best = null;
      let bestDist = maxPx;
      const proj = new THREE.Vector3();
      const toppings = this.stageData ? this.stageData.toppings : [];

      for (let i = 0; i < toppings.length; i++) {
        const t = toppings[i];
        if (t.state === 'STACKED_ON_SAUCER' || t.state === 'LIFTING') continue;
        proj.copy(t.bridgeAnchorPos).project(this.camera);
        if (proj.z > 1) continue;
        const sx = (proj.x * 0.5 + 0.5) * rect.width + rect.left;
        const sy = (-proj.y * 0.5 + 0.5) * rect.height + rect.top;
        const d = Math.hypot(clientX - sx, clientY - sy);
        if (d < bestDist) {
          bestDist = d;
          best = t;
        }
      }
      return best;
    },

    _raycastDishSurface: function () {
      if (!this.stageData) return null;
      const meshes = this.stageData.dishColliders.map(function (c) { return c.mesh; });
      const hits = this.raycaster.intersectObjects(meshes, false);
      return hits.length > 0 ? hits[0] : null;
    },

    _bindEvents: function () {
      const dom = this.renderer.domElement;
      const self = this;

      dom.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        global.AudioFX.unlock();
        dom.setPointerCapture(e.pointerId);
        self._onPointerDown(e.clientX, e.clientY);
      });

      dom.addEventListener('pointermove', function (e) {
        e.preventDefault();
        self._onPointerMove(e.clientX, e.clientY);
      });

      const endFn = function (e) {
        e.preventDefault();
        self._onPointerUp(e.clientX, e.clientY);
      };
      dom.addEventListener('pointerup', endFn);
      dom.addEventListener('pointercancel', endFn);

      window.addEventListener('resize', function () {
        const container = document.getElementById('canvas-wrap');
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        self.camera.aspect = w / Math.max(1, h);
        self.camera.updateProjectionMatrix();
        self.renderer.setSize(w, h);
      });

      const btnMute = document.getElementById('btn-mute');
      if (btnMute) {
        btnMute.addEventListener('click', function () {
          const muted = global.AudioFX.toggleMute();
          btnMute.classList.toggle('is-muted', muted);
        });
      }

      const btnRetry = document.getElementById('btn-retry');
      if (btnRetry) {
        btnRetry.addEventListener('click', function () {
          global.AudioFX.unlock();
          if (self.liftAnim) return;
          self.loadStage(self.stageIndex, true);
        });
      }

      const btnNext = document.getElementById('btn-next');
      if (btnNext) {
        btnNext.addEventListener('click', function () {
          global.AudioFX.unlock();
          self._archiveClearedDishAndAdvance();
        });
      }
    },

    _onPointerDown: function (clientX, clientY) {
      if (this.liftAnim) return;
      this._updatePointerNDC(clientX, clientY);
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);

      if (this.stageData && this.stageData.radiositySurfaces) {
        for (let r = 0; r < this.stageData.radiositySurfaces.length; r++) {
          this.stageData.radiositySurfaces[r].resetTrailThrottle();
        }
      }

      const g = this.gesture;
      g.active = true;
      g.downX = clientX;
      g.downY = clientY;
      g.lastX = clientX;
      g.lastY = clientY;
      g.isDrawingBridge = false;
      g.downTopping = null;
      g.downOnFork = false;
      g.downOnBell = false;
      g.hitDishOnDown = false;
      g.lastTopping = null;
      g.strokeAnchoredToppings = new Set();
      g.onDishSamples = 0;
      g.offDishSamples = 0;
      g.lastOverhangPos = null;

      if (this.canAdvanceStage && this.bellEntity.group.visible) {
        const bellHits = this.raycaster.intersectObject(this.bellEntity.group, true);
        if (bellHits.length > 0) {
          g.mode = 'DISH_INTERACT';
          g.downOnBell = true;
          return;
        }
      }

      if (this.stageOutcomeState === 'STATE_OVERHANG_WHIFF_FAIL') {
        const forkHits = this.raycaster.intersectObject(this.forkEntity.mesh, true);
        if (forkHits.length > 0) {
          this._clearSlumpedMess();
          this.stageOutcomeState = 'STATE_ACTIVE_PLAY';
          this.canLiftTopping = true;
          this.canDrawBridge = true;
          this._propagateClusterStateToActors();
          this._syncHudBadges();
          g.active = false;
          return;
        }
      }

      if (this.stageOutcomeState === 'STATE_ACTIVE_PLAY') {
        const forkHits = this.raycaster.intersectObject(this.forkEntity.mesh, true);
        if (forkHits.length > 0 && (this.forkEntity.mode === 'READY_FULL_SWEEP' || this.forkEntity.mode === 'READY_PARTIAL')) {
          g.mode = 'DISH_INTERACT';
          g.downOnFork = true;
          return;
        }

        const nearTop = this._findNearestToppingAtScreen(clientX, clientY, 4);
        const dishHit = this._raycastDishSurface();

        if (nearTop || dishHit) {
          g.mode = 'DISH_INTERACT';
          g.downTopping = nearTop;
          g.hitDishOnDown = Boolean(dishHit);
          if (dishHit) {
            this.camSpherical.pipeFocusPoint.copy(dishHit.point);
          } else if (nearTop) {
            this.camSpherical.pipeFocusPoint.copy(nearTop.homePos);
          }
          if (nearTop) {
            g.lastTopping = nearTop;
            g.strokeAnchoredToppings.add(nearTop.id);
          }
          return;
        }
      }

      g.mode = 'ORBIT_CAMERA';
    },

    _onPointerMove: function (clientX, clientY) {
      this._updatePointerNDC(clientX, clientY);
      this.camSpherical.targetParallaxX = this.pointerNDC.x * 0.18;
      this.camSpherical.targetParallaxY = this.pointerNDC.y * 0.10;

      const g = this.gesture;
      if (!g.active || this.liftAnim) return;

      const dx = clientX - g.lastX;
      const dy = clientY - g.lastY;
      g.lastX = clientX;
      g.lastY = clientY;

      if (g.mode === 'ORBIT_CAMERA') {
        this.camSpherical.targetTheta -= dx * 0.0065;
        this.camSpherical.targetTheta = Math.max(-1.35, Math.min(1.35, this.camSpherical.targetTheta));
        this.camSpherical.targetPhi -= dy * 0.0055;
        this.camSpherical.targetPhi = Math.max(0.48, Math.min(1.18, this.camSpherical.targetPhi));
        return;
      }

      if (g.mode === 'DISH_INTERACT') {
        if (g.downOnFork && (g.downY - clientY) > 18) {
          g.active = false;
          const cluster = this.getLargestCluster();
          const total = this.getRemainingToppings().length;
          const decision = this.evaluateBiteOrStrokeDecision({
            gestureKind: 'LIFT_TAP',
            connectedClusterCount: cluster.length,
            totalStageToppings: total
          });
          this._applyEvaluatedDecision(decision, cluster, cluster[0], null);
          return;
        }

        if (!this.canDrawBridge || g.downOnBell || g.downOnFork) return;

        const travel = Math.hypot(clientX - g.downX, clientY - g.downY);
        if (travel >= 11) {
          g.isDrawingBridge = true;
        }
        if (!g.isDrawingBridge) return;

        this.raycaster.setFromCamera(this.pointerNDC, this.camera);
        const dishHit = this._raycastDishSurface();
        const nearTop = this._findNearestToppingAtScreen(clientX, clientY, 6);

        if (dishHit || nearTop) {
          g.onDishSamples++;
          global.AudioFX.playPipeTick();

          if (dishHit) {
            this.camSpherical.pipeFocusPoint.copy(dishHit.point);
          } else if (nearTop) {
            this.camSpherical.pipeFocusPoint.copy(nearTop.homePos);
          }

          if (dishHit && dishHit.object) {
            const colEntry = this.stageData.dishColliders.find(function (c) { return c.mesh === dishHit.object; });
            if (colEntry && colEntry.radSurface) {
              colEntry.radSurface.bakeBleedAtLocal(
                dishHit.point.x - colEntry.originX,
                dishHit.point.z - colEntry.originZ,
                this.stageData.def.bridgePigment,
                0.22,
                0.28,
                false,
                0.10
              );
            }
          }
        } else {
          g.offDishSamples++;
          const planeY = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TABLE_TOP_Y);
          const pt = new THREE.Vector3();
          if (this.raycaster.ray.intersectPlane(planeY, pt)) {
            g.lastOverhangPos = pt;
          }
        }

        if (nearTop) {
          g.strokeAnchoredToppings.add(nearTop.id);
          if (g.lastTopping && g.lastTopping.id !== nearTop.id) {
            this._addBridgeLinkBetweenToppings(g.lastTopping, nearTop);

            const pA = g.lastTopping.bridgeAnchorPos;
            const pB = nearTop.bridgeAnchorPos;
            const segVec = pB.clone().sub(pA);
            const segLenSq = Math.max(0.0001, segVec.lengthSq());
            const snapR = this.stageData.def.worldSnapRadius;
            const rem = this.getRemainingToppings();

            for (let i = 0; i < rem.length; i++) {
              const cand = rem[i];
              if (cand.id === g.lastTopping.id || cand.id === nearTop.id) continue;
              const tProj = Math.max(0, Math.min(1, cand.bridgeAnchorPos.clone().sub(pA).dot(segVec) / segLenSq));
              const closest = pA.clone().addScaledVector(segVec, tProj);
              if (closest.distanceTo(cand.bridgeAnchorPos) <= snapR) {
                this._addBridgeLinkBetweenToppings(g.lastTopping, cand);
                this._addBridgeLinkBetweenToppings(cand, nearTop);
                g.strokeAnchoredToppings.add(cand.id);
              }
            }
          }
          g.lastTopping = nearTop;
        }
      }
    },

    _onPointerUp: function (clientX, clientY) {
      const g = this.gesture;
      if (!g.active) return;
      g.active = false;
      const wasDrawing = g.isDrawingBridge;
      g.isDrawingBridge = false;
      if (this.liftAnim || g.mode !== 'DISH_INTERACT') return;

      if (g.downOnBell) {
        this._archiveClearedDishAndAdvance();
        return;
      }

      const rem = this.getRemainingToppings();
      const total = rem.length;

      if (g.downOnFork) {
        const cluster = this.getLargestCluster();
        const decision = this.evaluateBiteOrStrokeDecision({
          gestureKind: 'LIFT_TAP',
          connectedClusterCount: cluster.length,
          totalStageToppings: total
        });
        this._applyEvaluatedDecision(decision, cluster, cluster[0], null);
        return;
      }

      if (wasDrawing) {
        const totalSamples = g.onDishSamples + g.offDishSamples;
        const offRatio = totalSamples > 0 ? (g.offDishSamples / totalSamples) : 0;
        const strokeDecision = this.evaluateBiteOrStrokeDecision({
          gestureKind: 'BRIDGE_STROKE_END',
          anchoredCount: g.strokeAnchoredToppings.size,
          offDishRatio: offRatio,
          sampleCount: totalSamples,
          totalStageToppings: total
        });
        this._applyEvaluatedDecision(strokeDecision, [], null, g.lastOverhangPos);
        return;
      }

      if (!this.canLiftTopping) return;
      const tappedTop = g.downTopping || this._findNearestToppingAtScreen(clientX, clientY, 6);
      const cluster = tappedTop ? this.getConnectedCluster(tappedTop.id) : [];

      const tapDecision = this.evaluateBiteOrStrokeDecision({
        gestureKind: 'LIFT_TAP',
        connectedClusterCount: cluster.length,
        totalStageToppings: total
      });

      const planeY = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TABLE_TOP_Y);
      const whiffPt = new THREE.Vector3(1.05, TABLE_TOP_Y, 0.72);
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      this.raycaster.ray.intersectPlane(planeY, whiffPt);

      this._applyEvaluatedDecision(tapDecision, cluster, tappedTop, whiffPt);
    },

    _syncHudBadges: function () {
      for (let i = 0; i < 4; i++) {
        const pip = document.getElementById('stage-pip-' + i);
        if (!pip) continue;
        pip.classList.toggle('is-active', i === this.stageIndex);
        pip.classList.toggle('is-cleared', i < this.stageIndex || (i === this.stageIndex && this.stageOutcomeState === 'STATE_FULL_HEIST_CLEAR'));
      }

      const btnNext = document.getElementById('btn-next');
      if (btnNext) {
        btnNext.classList.toggle('is-visible', this.canAdvanceStage);
      }

      const btnRetry = document.getElementById('btn-retry');
      if (btnRetry) {
        const needsAttention = (
          this.stageOutcomeState === 'STATE_PARTIAL_BITE_DOME_LOCKED' ||
          this.stageOutcomeState === 'STATE_OVERHANG_WHIFF_FAIL'
        );
        btnRetry.classList.toggle('is-alert', needsAttention);
      }
    },

    update: function (dt, elapsed) {
      // 1. Update True-3D PerspectiveCamera spherical orbit + smooth motion parallax + dynamic action choreography
      const cs = this.camSpherical;
      cs.theta += (cs.targetTheta - cs.theta) * Math.min(1, dt * 7);
      cs.phi += (cs.targetPhi - cs.phi) * Math.min(1, dt * 7);
      cs.radius += (cs.targetRadius - cs.radius) * Math.min(1, dt * 5.5);
      cs.lookAt.lerp(cs.targetLookAt, Math.min(1, dt * 6));
      cs.parallaxX += (cs.targetParallaxX - cs.parallaxX) * Math.min(1, dt * 6.5);
      cs.parallaxY += (cs.targetParallaxY - cs.parallaxY) * Math.min(1, dt * 6.5);

      let goalDynRadius = 0;
      let goalDynPhi = 0;
      const goalDynLook = new THREE.Vector3(0, 0, 0);

      if (this.liftAnim) {
        const p = this.liftAnim.progress;
        const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const arc = Math.sin(ease * Math.PI);
        goalDynRadius = 0.90 * arc;
        goalDynPhi = 0.09 * arc;
        goalDynLook.set(0.22 * arc, 0.55 * arc, 0.05 * arc);
      } else if (this.gesture.active && this.gesture.isDrawingBridge) {
        goalDynRadius = -0.38;
        goalDynPhi = -0.05;
        const dx = cs.pipeFocusPoint.x - cs.targetLookAt.x;
        const dz = cs.pipeFocusPoint.z - cs.targetLookAt.z;
        const dLen = Math.hypot(dx, dz);
        const clampScale = dLen > 0.001 ? Math.min(0.25, dLen * 0.22) / dLen : 0;
        goalDynLook.set(dx * clampScale, -0.04, dz * clampScale);
      }

      cs.dynRadiusOffset += (goalDynRadius - cs.dynRadiusOffset) * Math.min(1, dt * 6.5);
      cs.dynPhiOffset += (goalDynPhi - cs.dynPhiOffset) * Math.min(1, dt * 6.5);
      cs.dynLookOffset.lerp(goalDynLook, Math.min(1, dt * 6.5));

      const aspectScale = Math.max(1.0, 1.30 / Math.max(0.68, this.camera.aspect));
      const effectiveRadius = Math.max(2.6, (cs.radius + cs.dynRadiusOffset) * aspectScale);
      const effTheta = cs.theta + cs.parallaxX;
      const effPhi = Math.max(0.36, Math.min(1.24, cs.phi + cs.dynPhiOffset - cs.parallaxY));
      const effLookX = cs.lookAt.x + cs.dynLookOffset.x;
      const effLookY = cs.lookAt.y + cs.dynLookOffset.y;
      const effLookZ = cs.lookAt.z + cs.dynLookOffset.z;

      const sinPhi = Math.sin(effPhi);
      this.camera.position.set(
        effLookX + effectiveRadius * sinPhi * Math.sin(effTheta),
        effLookY + effectiveRadius * Math.cos(effPhi),
        effLookZ + effectiveRadius * sinPhi * Math.cos(effTheta)
      );
      this.camera.lookAt(effLookX, effLookY, effLookZ);

      // 2. Gentle breeze sway across exterior street trees & indoor potted trees
      for (let c = 0; c < this.animatedCanopies.length; c++) {
        const ac = this.animatedCanopies[c];
        ac.crown.rotation.z = Math.sin(elapsed * 1.35 + ac.seed * 1.7) * ac.amp;
        ac.crown.rotation.x = Math.cos(elapsed * 1.05 + ac.seed * 2.1) * (ac.amp * 0.65);
      }

      // 3. Update Friend character non-verbal body language
      if (this.friendEntity) {
        this.friendEntity.update(dt, elapsed);
      }

      // 4. Update Topping spring bounces & linked cluster idle shimmer
      if (this.stageData) {
        const toppings = this.stageData.toppings;
        for (let i = 0; i < toppings.length; i++) {
          const t = toppings[i];
          if (t.state === 'ON_DISH' || t.state === 'LINKED_ON_DISH') {
            if (Math.abs(t.bounceY) > 0.0005 || Math.abs(t.bounceVel) > 0.0005) {
              t.bounceY += t.bounceVel;
              t.bounceVel -= t.bounceY * 0.34;
              t.bounceVel *= 0.78;
            } else {
              t.bounceY = 0;
              t.bounceVel = 0;
            }
            const linkedIdle = (t.state === 'LINKED_ON_DISH') ? Math.sin(elapsed * 5.2 + i * 0.5) * 0.016 : 0;
            t.group.position.y = t.homePos.y + Math.max(0, t.bounceY) + linkedIdle;
          }
        }
      }

      // 5. Update Active Catenary Heist Lift Animation
      if (this.liftAnim) {
        const anim = this.liftAnim;
        anim.progress = Math.min(1, anim.progress + dt / anim.duration);
        const p = anim.progress;
        const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;

        const destTop = SAUCER_POS.clone();
        destTop.y += 1.35 + Math.min(1.5, (this.permanentStolenItems.length * 0.022));

        const rootWorld = anim.startOrigin.clone().lerp(destTop, ease);
        rootWorld.y += Math.sin(ease * Math.PI) * anim.peakHeight;

        if (this.forkRestAO) this.forkRestAO.visible = false;
        this.forkEntity.mesh.scale.setScalar(1.0);
        this.forkEntity.mesh.position.set(rootWorld.x, rootWorld.y + 0.14, rootWorld.z);
        this.forkEntity.mesh.rotation.set(0.18 + Math.sin(elapsed * 14) * 0.03, 0, -0.12);

        const massFactor = Math.min(2.4, 0.45 + anim.totalMass * 0.038);
        const gather = ease * 0.58;
        const tremor = elapsed * 18.0;

        for (let i = 0; i < anim.clusterToppings.length; i++) {
          const t = anim.clusterToppings[i];
          const depth = anim.depthMap[t.id] || 0;
          const relOffset = t.homePos.clone().sub(anim.startOrigin).multiplyScalar(1 - gather);
          const catenaryDrop = Math.min(1.55, depth * 0.14 * massFactor) * Math.sin(Math.min(1, p * 2.2) * Math.PI * 0.5);
          const swayX = Math.sin(tremor + depth * 0.9) * 0.035 * Math.min(3, depth);
          const swayZ = Math.cos(tremor * 0.85 + depth) * 0.035 * Math.min(3, depth);

          t.group.position.set(
            rootWorld.x + relOffset.x + swayX,
            Math.max(TABLE_TOP_Y + 0.18, rootWorld.y + relOffset.y * (1 - ease * 0.5) - catenaryDrop),
            rootWorld.z + relOffset.z + swayZ
          );
          if (t.aoDisc) {
            t.aoDisc.scale.setScalar(Math.max(0.01, 1 - p * 1.6));
          }
        }

        for (let b = 0; b < anim.attachedBridges.length; b++) {
          const seg = anim.attachedBridges[b];
          const tA = this.stageData.toppings[seg.topIdA];
          const tB = this.stageData.toppings[seg.topIdB];
          const endA = tA.group.position.clone();
          endA.y += 0.16;
          const endB = tB.group.position.clone();
          endB.y += 0.16;
          const span = endA.distanceTo(endB);
          const sag = Math.min(1.15, (0.09 + span * 0.22) * massFactor * Math.min(1, p * 2.4));
          seg.entity.updateCatenaryEnds(endA, endB, sag, tremor + b);
        }

        if (anim.progress >= 1) {
          this._completeLiftDelivery(anim);
        }
      } else {
        // Grounded Saddle Cutlery-Rest Idle vs Active Hover vs Tipped Silver Fork motion
        const fk = this.forkEntity;
        fk.mesh.position.lerp(fk.targetPos, Math.min(1, dt * 10));
        const targetForkScale = (fk.mode === 'REST_SIDE') ? 0.60 : 1.0;
        const curScale = fk.mesh.scale.x + (targetForkScale - fk.mesh.scale.x) * Math.min(1, dt * 10);
        fk.mesh.scale.setScalar(curScale);

        if (fk.mode === 'READY_FULL_SWEEP') {
          if (this.forkRestAO) this.forkRestAO.visible = false;
          fk.mesh.position.y = fk.targetPos.y + Math.sin(elapsed * 6.5) * 0.10;
          fk.mesh.rotation.set(0.12, elapsed * 1.4, 0);
          this.forkHaloMesh.visible = true;
          this.forkHaloMesh.position.set(fk.targetPos.x, fk.targetPos.y - 0.34, fk.targetPos.z);
          this.forkHaloMesh.scale.setScalar(1.02 + Math.sin(elapsed * 7) * 0.12);
        } else if (fk.mode === 'READY_PARTIAL') {
          if (this.forkRestAO) this.forkRestAO.visible = false;
          fk.mesh.position.y = fk.targetPos.y + Math.sin(elapsed * 4.2) * 0.05;
          fk.mesh.rotation.set(0.18, 0, -0.08);
          this.forkHaloMesh.visible = true;
          this.forkHaloMesh.position.set(fk.targetPos.x, fk.targetPos.y - 0.34, fk.targetPos.z);
          this.forkHaloMesh.scale.setScalar(0.80);
        } else if (fk.mode === 'TIPPED_WHIFF') {
          if (this.forkRestAO) this.forkRestAO.visible = false;
          this.forkHaloMesh.visible = false;
          fk.mesh.rotation.set(1.42, 0.35, 1.15);
        } else {
          // REST_SIDE: Physically cradled in the saddle brass cutlery rest & resting onto the 2-fold linen napkin!
          this.forkHaloMesh.visible = false;
          if (this.forkRestAO) {
            this.forkRestAO.visible = (fk.mesh.position.distanceToSquared(FORK_REST_POS) < 0.06);
          }
          fk.mesh.rotation.set(1.59, -0.75, 0.0);
        }
      }

      // 6. Update Glass Cloche Dome sealing descent on partial-bite lock
      if (this.clocheEntity.active && this.clocheEntity.group) {
        this.clocheEntity.currentY += (this.clocheEntity.targetY - this.clocheEntity.currentY) * Math.min(1, dt * 9.5);
        this.clocheEntity.group.position.y = this.clocheEntity.currentY;
      }

      // 7. Update Golden Service Bell pop-in bounce
      if (this.bellEntity.group.visible) {
        const s = this.bellEntity.group.scale.x;
        const nextS = s + (1.0 - s) * Math.min(1, dt * 11);
        const pulse = 1.0 + Math.sin(elapsed * 6.0) * 0.05;
        this.bellEntity.group.scale.setScalar(nextS * pulse);
      }

      // 8. Update falling crumbled bridge debris landing onto Tablet Gorilla-Glass Screen
      for (let d = this.fallingDebrisList.length - 1; d >= 0; d--) {
        const fb = this.fallingDebrisList[d];
        fb.t = Math.min(1, fb.t + dt / fb.dur);
        fb.mesh.position.lerpVectors(fb.startLocal, fb.targetLocal, fb.t);
        fb.mesh.position.y += Math.sin(fb.t * Math.PI) * 0.32;
        fb.mesh.rotation.set(
          fb.rotTarget.x * fb.t,
          fb.rotTarget.y * fb.t,
          fb.rotTarget.z * fb.t
        );
        if (fb.t >= 1) {
          this.fallingDebrisList.splice(d, 1);
        }
      }

      // 9. Update wordless finger-trace tutorial ring on Stage 1 before user bridges
      if (this.hintRingMesh) {
        if (!this.userHasBridgedEver && this.stageIndex === 0 && this.stageOutcomeState === 'STATE_ACTIVE_PLAY' && this.stageData) {
          this.hintRingMesh.visible = true;
          const tops = this.stageData.toppings;
          const cyc = (elapsed * 1.35) % tops.length;
          const i0 = Math.floor(cyc);
          const i1 = (i0 + 1) % tops.length;
          const frac = cyc - i0;
          this.hintRingMesh.position.lerpVectors(tops[i0].bridgeAnchorPos, tops[i1].bridgeAnchorPos, frac);
          this.hintRingMesh.position.y += 0.06;
          this.hintRingMesh.scale.setScalar(0.9 + Math.sin(elapsed * 6) * 0.12);
        } else {
          this.hintRingMesh.visible = false;
        }
      }

      // 10. Finale celebration confetti
      for (let c = this.finaleConfetti.length - 1; c >= 0; c--) {
        const cf = this.finaleConfetti[c];
        cf.life -= dt;
        cf.mesh.position.y += cf.vy * dt;
        cf.mesh.rotation.x += cf.rx * dt;
        cf.mesh.rotation.z += cf.rz * dt;
        if (cf.mesh.position.y < TABLE_TOP_Y + 0.04) {
          cf.mesh.position.y = TABLE_TOP_Y + 0.04;
          cf.vy = 0;
          cf.rx = 0;
          cf.rz = 0;
        }
        if (cf.life <= 0) {
          this.scene.remove(cf.mesh);
          this.finaleConfetti.splice(c, 1);
        }
      }
    }
  };

  // Deterministic Verification Suite for Anti-Mock Interactive Completion Criteria (100% preserved)
  global.__verifyInteractiveStates = function () {
    const total = GameApp.stageData ? GameApp.stageData.def.totalToppings : 10;

    const caseMinInput = {
      gestureKind: 'BRIDGE_STROKE_END',
      anchoredCount: 0,
      offDishRatio: 0.75,
      sampleCount: 6,
      connectedClusterCount: 0,
      totalStageToppings: total
    };
    const res1 = GameApp.evaluateBiteOrStrokeDecision(caseMinInput);

    const midCount = Math.max(1, Math.floor(total / 2));
    const caseMidInput = {
      gestureKind: 'LIFT_TAP',
      connectedClusterCount: midCount,
      totalStageToppings: total
    };
    const res2 = GameApp.evaluateBiteOrStrokeDecision(caseMidInput);

    const caseMaxInput = {
      gestureKind: 'LIFT_TAP',
      connectedClusterCount: total,
      totalStageToppings: total
    };
    const res3 = GameApp.evaluateBiteOrStrokeDecision(caseMaxInput);

    const distinctIds = new Set([res1.outcomeStateId, res2.outcomeStateId, res3.outcomeStateId]);
    const passed = (
      distinctIds.size === 3 &&
      res1.outcomeStateId === 'STATE_OVERHANG_WHIFF_FAIL' && !res1.isGoalAchieved && !res1.autoCorrected &&
      res2.outcomeStateId === 'STATE_PARTIAL_BITE_DOME_LOCKED' && !res2.isGoalAchieved && !res2.autoCorrected && res2.remainingLockedUnderDome &&
      res3.outcomeStateId === 'STATE_FULL_HEIST_CLEAR' && res3.isGoalAchieved && res3.canAdvanceStage
    );

    if (!passed) {
      throw new Error('Interactive state verification failed: states did not diverge cleanly.');
    }

    return {
      verified: true,
      distinctOutcomeCount: distinctIds.size,
      cases: [
        {
          input: caseMinInput,
          condition: 'anchoredCount === 0 && offDishRatio >= 0.45 && sampleCount >= 3 (or LIFT_TAP with connectedClusterCount === 0)',
          outcomeStateId: res1.outcomeStateId,
          structuralChange: 'slumpedRimMessGroup becomes visible on rim, forkEntity tips sideways (TIPPED_WHIFF), friendPose -> PUZZLED, 0 toppings lifted, canLiftTopping=false without auto-reset'
        },
        {
          input: caseMidInput,
          condition: '1 <= connectedClusterCount < totalStageToppings on LIFT_TAP',
          outcomeStateId: res2.outcomeStateId,
          structuralChange: 'Only connected subset lifts to saucer; 3D GlassClocheMesh descends sealing remaining toppings, friendPose -> GUARDING_DISH, canAdvanceStage=false without auto-correction'
        },
        {
          input: caseMaxInput,
          condition: 'connectedClusterCount === totalStageToppings on LIFT_TAP',
          outcomeStateId: res3.outcomeStateId,
          structuralChange: 'All toppings lift in 1 catenary-sagging chain onto stolenSaucerWrap, bridges crumble onto debrisTrayWrap tablet screen, Radiosity traces remain on bare dish, friendPose -> SHOCKED_JAWDROP, 3D GoldenBell unlocks'
        }
      ]
    };
  };

  window.addEventListener('load', function () {
    GameApp.init();
  });

  global.HitokuchiGame = GameApp;
})(window);
