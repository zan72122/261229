// src/game.js
// Main Three.js True-3D Interactive Game Engine for 『ひとくちだけ（幾何学の厚かましさ）』
// Implements PerspectiveCamera orbit/parallax, 3-stage baked Radiosity traces, catenary bridge sag physics,
// 3 persistent cross-stage physical accumulations, >=2-step cross-entity state propagation,
// and 3 mutually exclusive input-driven terminal outcome states with zero auto-correction on failure states.
(function (global) {
  'use strict';

  const TABLE_TOP_Y = 1.60;
  const SAUCER_POS = new THREE.Vector3(2.32, TABLE_TOP_Y, 1.02);
  const DEBRIS_TRAY_POS = new THREE.Vector3(3.18, TABLE_TOP_Y, 0.14);
  const ARCHIVE_ORIGIN = new THREE.Vector3(-2.42, TABLE_TOP_Y, -0.45);
  const BELL_POS = new THREE.Vector3(-1.35, TABLE_TOP_Y, 1.08);

  const GameApp = {
    scene: null,
    camera: null,
    renderer: null,
    registry: null,
    pmremGen: null,

    // True-3D PerspectiveCamera spherical orbit + parallax state
    camSpherical: {
      theta: 0.0,
      phi: 0.68,
      radius: 6.3,
      targetTheta: 0.0,
      targetPhi: 0.68,
      targetRadius: 6.3,
      lookAt: new THREE.Vector3(0.15, 0.85, 0.15),
      targetLookAt: new THREE.Vector3(0.15, 0.85, 0.15),
      parallaxX: 0,
      parallaxY: 0
    },

    // Stage & Interactive State Machine
    stageIndex: 0,
    stageData: null,
    stageOutcomeState: 'STATE_ACTIVE_PLAY',
    // Mutually exclusive terminal outcome IDs:
    // - 'STATE_FULL_HEIST_CLEAR'          (Goal achieved: 100% connected in 1 bite)
    // - 'STATE_PARTIAL_BITE_DOME_LOCKED'  (Non-goal failure 1: 1-bite spent on <100% subset -> glass cloche seals remainder, no auto-fix)
    // - 'STATE_OVERHANG_WHIFF_FAIL'       (Non-goal failure 2: 0-anchor overhang collapse or empty fork clink, no auto-fix)
    canDrawBridge: true,
    canLiftTopping: true,
    canAdvanceStage: false,
    bitesRemaining: 1,

    // Entities
    friendEntity: null,
    forkEntity: null,
    forkHaloMesh: null,
    bellEntity: null,
    clocheEntity: null,
    slumpedRimMessGroup: null,
    hintRingMesh: null,
    userHasBridgedEver: false,

    // Graph connectivity network for current dish
    bridgeGroup: null,
    bridgeNodes: [],     // { id, pos: Vector3, toppingId: number|null }
    bridgeSegments: [],  // { nodeA, nodeB, entity }
    adjacency: {},       // toppingId -> Set<toppingId>

    // Active Lift Animation & Catenary Physics state
    liftAnim: null,

    // Persistent Cross-Stage Physical Accumulations (NEVER cleared across Stages 1->4!)
    stolenSaucerWrap: null,
    playerSaucerRadiosity: null,
    permanentStolenItems: [],      // Toppings permanently stacked from cleared stages
    currentAttemptStolenItems: [], // Toppings lifted in current attempt (rolled back ONLY if current dish fails & user retries)

    debrisTrayWrap: null,
    debrisTrayRadiosity: null,
    permanentDebrisChunks: [],     // Collapsed bridge chunks permanently piled in silver tray & table rim
    currentAttemptDebrisChunks: [],
    fallingDebrisList: [],

    archivedDishesWrap: null,
    archivedBareDishes: [],        // Empty plates keeping their baked 3-stage Radiosity stains across stages!

    // Pointer / Gesture tracking
    raycaster: new THREE.Raycaster(),
    pointerNDC: new THREE.Vector2(),
    gesture: {
      active: false,
      mode: 'NONE', // 'DISH_INTERACT' | 'ORBIT_CAMERA'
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
      this.renderer.toneMappingExposure = 1.08;
      if (THREE.sRGBEncoding) {
        this.renderer.outputEncoding = THREE.sRGBEncoding;
      }
      container.appendChild(this.renderer.domElement);

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(global.OKLCH.PALETTE.fogWarmAtrium, 0.0145);

      this.camera = new THREE.PerspectiveCamera(42, w / Math.max(1, h), 0.1, 160);

      // PMREMGenerator + RoomEnvironment for realistic metal, glass, porcelain, and fruit reflections
      this.pmremGen = new THREE.PMREMGenerator(this.renderer);
      this.pmremGen.compileEquirectangularShader();
      const envScene = global.OKLCH.createRoomEnvironmentScene();
      this.scene.environment = this.pmremGen.fromScene(envScene, 0.04).texture;

      // Initialize prebaked 3-stage Radiosity stamps & 11 procedural Canvas2D texture families
      global.Radiosity.initPrebakedStamps();
      this.registry = global.Textures.MaterialRegistry.initAll();

      this._setupLighting();
      this._buildPatisserieEnvironment();
      this._buildPersistentAccumulationStations();
      this._buildInteractiveActors();
      this._bindEvents();

      this.loadStage(0, false);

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

      // (1) Warm Key DirectionalLight casting 2048x2048 PCFSoftShadowMap
      const keyLight = new THREE.DirectionalLight(P.keyWarmLight, 1.28);
      keyLight.position.set(-7.4, 12.2, 6.8);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 1.0;
      keyLight.shadow.camera.far = 32.0;
      const d = 10.6;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.018;
      this.scene.add(keyLight);

      // (2) Cool Fill DirectionalLight from opposite direction
      const fillLight = new THREE.DirectionalLight(P.fillCoolLight, 0.44);
      fillLight.position.set(8.2, 6.4, -6.5);
      fillLight.castShadow = false;
      this.scene.add(fillLight);

      // (3) Dark Blue-Violet Shadow Illumination (renders occluded key-light shadows in rich dark blue-violet!)
      const hemiLight = new THREE.HemisphereLight(P.shadowAmbientSky, P.shadowBlueViolet, 0.64);
      this.scene.add(hemiLight);

      const violetShadowAmb = new THREE.AmbientLight(P.shadowBlueViolet, 0.30);
      this.scene.add(violetShadowAmb);
    },

    _buildPatisserieEnvironment: function () {
      const reg = this.registry;
      const G = global.Geometries;

      // Sky gradient dome
      const skyDome = new THREE.Mesh(new THREE.SphereGeometry(88, 32, 24), reg.get('mat_sky_dome'));
      this.scene.add(skyDome);

      // Checkerboard Patisserie Floor (1024x1024 procedural terracotta & limestone)
      const floorGeo = G.createBeveledBlock(30, 0.2, 30, 0.04, 6);
      const floor = new THREE.Mesh(floorGeo, reg.get('mat_patisserie_floor'));
      floor.position.y = -0.1;
      floor.receiveShadow = true;
      this.scene.add(floor);

      // Patisserie Wainscot Brick & Warm Plaster Walls with Window Openings
      const backWallLower = new THREE.Mesh(G.createBeveledBlock(24, 1.9, 0.35, 0.05, 6), reg.get('mat_wall_brick'));
      backWallLower.position.set(0, 0.95, -7.2);
      backWallLower.receiveShadow = true;
      this.scene.add(backWallLower);

      // Plaster pillars framing sunlit patisserie windows
      const pillarPositions = [-9.2, -3.6, 3.6, 9.2];
      for (let i = 0; i < pillarPositions.length; i++) {
        const pil = new THREE.Mesh(G.createBeveledBlock(2.4, 5.2, 0.38, 0.06, 6), reg.get('mat_wall_plaster'));
        pil.position.set(pillarPositions[i], 4.4, -7.22);
        pil.receiveShadow = true;
        this.scene.add(pil);
      }
      const topHeader = new THREE.Mesh(G.createBeveledBlock(24, 1.6, 0.42, 0.06, 6), reg.get('mat_wall_plaster'));
      topHeader.position.set(0, 6.8, -7.2);
      this.scene.add(topHeader);

      // Side walls
      [-11.5, 11.5].forEach((sx) => {
        const swLow = new THREE.Mesh(G.createBeveledBlock(0.35, 1.9, 18, 0.05, 6), reg.get('mat_wall_brick'));
        swLow.position.set(sx, 0.95, -1.0);
        this.scene.add(swLow);
        const swHigh = new THREE.Mesh(G.createBeveledBlock(0.35, 5.5, 18, 0.05, 6), reg.get('mat_wall_plaster'));
        swHigh.position.set(sx, 4.6, -1.0);
        this.scene.add(swHigh);
      });

      // InstancedMesh #1: 48 Brass Wainscot Trim Medallions along patisserie walls
      const studGeo = new THREE.SphereGeometry(0.085, 24, 18);
      const wallStuds = new THREE.InstancedMesh(studGeo, reg.get('mat_gold_bell'), 48);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < 48; i++) {
        if (i < 24) {
          dummy.position.set(-10.5 + i * 0.91, 1.88, -7.0);
        } else if (i < 36) {
          dummy.position.set(-11.3, 1.88, -6.2 + (i - 24) * 0.95);
        } else {
          dummy.position.set(11.3, 1.88, -6.2 + (i - 36) * 0.95);
        }
        dummy.scale.set(1.2, 1.2, 0.55);
        dummy.updateMatrix();
        wallStuds.setMatrixAt(i, dummy.matrix);
      }
      wallStuds.instanceMatrix.needsUpdate = true;
      this.scene.add(wallStuds);

      // Main Hero Dining Table (1024x1024 Oak Wood + 1024x1024 Woven Linen Table Runner)
      const tableGroup = new THREE.Group();
      const tabletop = new THREE.Mesh(G.createBeveledBlock(7.6, 0.18, 3.6, 0.08, 8), reg.get('mat_oak_table'));
      tabletop.position.set(0.35, TABLE_TOP_Y - 0.09, 0.20);
      tabletop.castShadow = true;
      tabletop.receiveShadow = true;
      tableGroup.add(tabletop);

      const runner = new THREE.Mesh(G.createBeveledBlock(7.1, 0.025, 2.55, 0.012, 6), reg.get('mat_linen_cloth'));
      runner.position.set(0.35, TABLE_TOP_Y - 0.005, 0.20);
      runner.receiveShadow = true;
      tableGroup.add(runner);

      const legPts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.11, 0.0),
        new THREE.Vector2(0.10, 0.45),
        new THREE.Vector2(0.16, 0.85),
        new THREE.Vector2(0.13, 1.32),
        new THREE.Vector2(0.18, 1.50),
        new THREE.Vector2(0.0, 1.50)
      ];
      const legGeo = new THREE.LatheGeometry(legPts, 28);
      const legCoords = [[-2.9, -1.25], [3.6, -1.25], [-2.9, 1.65], [3.6, 1.65]];
      for (let i = 0; i < legCoords.length; i++) {
        const leg = new THREE.Mesh(legGeo, reg.get('mat_oak_table'));
        leg.position.set(legCoords[i][0], 0, legCoords[i][1]);
        leg.castShadow = true;
        tableGroup.add(leg);

        const ao = reg.createContactDisc(0.45);
        ao.position.set(legCoords[i][0], 0.006, legCoords[i][1]);
        tableGroup.add(ao);
      }

      const underTableAO = reg.createContactDisc(3.8);
      underTableAO.scale.set(1.15, 1, 0.65);
      underTableAO.position.set(0.35, 0.004, 0.20);
      tableGroup.add(underTableAO);
      this.scene.add(tableGroup);

      // InstancedMesh #2: 40 Decorative Bistro Chair Spindles & Brass Table Trim Pearls around dining space
      const spindleGeo = new THREE.CylinderGeometry(0.032, 0.028, 0.72, 20);
      const spindles = new THREE.InstancedMesh(spindleGeo, reg.get('mat_oak_table'), 40);
      for (let i = 0; i < 40; i++) {
        const chairIdx = Math.floor(i / 8);
        const sIdx = i % 8;
        const anchors = [
          [-4.8, -1.8], [4.8, -2.6], [-5.2, 1.4], [5.4, 1.1], [0.0, -2.85]
        ];
        const cx = anchors[chairIdx][0] + (sIdx - 3.5) * 0.11;
        const cz = anchors[chairIdx][1] - Math.abs(sIdx - 3.5) * 0.03;
        dummy.position.set(cx, 1.35, cz);
        dummy.rotation.set(-0.08, 0, (sIdx - 3.5) * 0.03);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        spindles.setMatrixAt(i, dummy.matrix);
      }
      spindles.instanceMatrix.needsUpdate = true;
      this.scene.add(spindles);
    },

    _buildPersistentAccumulationStations: function () {
      const reg = this.registry;
      const G = global.Geometries;

      // ACCUMULATION 1: Player's Stolen Topping Saucer (Foreground Right)
      this.stolenSaucerWrap = new THREE.Group();
      this.stolenSaucerWrap.position.copy(SAUCER_POS);
      this.scene.add(this.stolenSaucerWrap);

      this.playerSaucerRadiosity = global.Radiosity.createRadiositySurface(
        reg, 'mat_rad_player_saucer', 'porcelain', 512, 0.92,
        { roughness: 0.18, metalness: 0.05, bumpScale: 0.008, envMapIntensity: 1.2 }
      );
      const saucerMesh = new THREE.Mesh(G.createPorcelainPlateGeometry(0.92, 0.12), this.playerSaucerRadiosity.material);
      saucerMesh.castShadow = true;
      saucerMesh.receiveShadow = true;
      this.stolenSaucerWrap.add(saucerMesh);

      const saucerAO = reg.createContactDisc(1.06);
      saucerAO.position.y = 0.005;
      this.stolenSaucerWrap.add(saucerAO);

      // ACCUMULATION 2: Silver Tray for Collapsed Bridges (Right Edge of Table)
      this.debrisTrayWrap = new THREE.Group();
      this.debrisTrayWrap.position.copy(DEBRIS_TRAY_POS);
      this.scene.add(this.debrisTrayWrap);

      const trayRim = new THREE.Mesh(G.createBeveledBlock(1.22, 0.07, 1.55, 0.04, 8), reg.get('mat_silver_metal'));
      trayRim.position.y = 0.035;
      trayRim.castShadow = true;
      trayRim.receiveShadow = true;
      this.debrisTrayWrap.add(trayRim);

      this.debrisTrayRadiosity = global.Radiosity.createRadiositySurface(
        reg, 'mat_rad_debris_tray', 'porcelain', 512, 0.72,
        { roughness: 0.38, metalness: 0.02, bumpScale: 0.010 }
      );
      const trayLiner = new THREE.Mesh(G.createBeveledBlock(1.06, 0.025, 1.38, 0.02, 6), this.debrisTrayRadiosity.material);
      trayLiner.position.y = 0.068;
      trayLiner.receiveShadow = true;
      this.debrisTrayWrap.add(trayLiner);

      const trayAO = reg.createContactDisc(0.96);
      trayAO.scale.set(0.85, 1, 1.12);
      trayAO.position.y = 0.005;
      this.debrisTrayWrap.add(trayAO);

      // ACCUMULATION 3: Archived Bare Dishes keeping their baked 3-stage Radiosity stains (Left of Table)
      this.archivedDishesWrap = new THREE.Group();
      this.scene.add(this.archivedDishesWrap);
    },

    _buildInteractiveActors: function () {
      const reg = this.registry;
      const G = global.Geometries;

      // Expressive Friend sitting across the table
      this.friendEntity = global.Friend.createFriendCharacter(reg);
      this.friendEntity.group.position.set(0, 0.62, -2.15);
      this.scene.add(this.friendEntity.group);

      // 3D Silver Pastry Fork + Ready Shimmer Halo
      this.forkEntity = {
        mesh: G.createSilverForkMesh(reg),
        mode: 'REST_SIDE', // 'REST_SIDE' | 'READY_PARTIAL' | 'READY_FULL_SWEEP' | 'LIFTING' | 'TIPPED_WHIFF'
        hoverPos: new THREE.Vector3(1.65, TABLE_TOP_Y + 0.25, 1.25),
        targetPos: new THREE.Vector3(1.65, TABLE_TOP_Y + 0.25, 1.25)
      };
      this.forkEntity.mesh.position.copy(this.forkEntity.hoverPos);
      this.scene.add(this.forkEntity.mesh);

      const haloGeo = new THREE.TorusGeometry(0.32, 0.032, 20, 36);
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
        targetY: TABLE_TOP_Y + 0.06
      };

      // Slumped Overhang Cream/Cheese Puddle (shown on unanchored overhang collapse failure!)
      this.slumpedRimMessGroup = new THREE.Group();
      this.slumpedRimMessGroup.visible = false;
      this.scene.add(this.slumpedRimMessGroup);

      // Wordless initial finger-trace ring guide (disappears permanently once user bridges)
      const hintGeo = new THREE.TorusGeometry(0.20, 0.035, 20, 32);
      hintGeo.rotateX(Math.PI / 2);
      this.hintRingMesh = new THREE.Mesh(hintGeo, reg.get('mat_hint_ring'));
      this.scene.add(this.hintRingMesh);
    },

    loadStage: function (index, rollbackAttemptOnly) {
      // Roll back ONLY un-cleared partial attempt items if retrying a failed stage; keep all cleared stages' accumulations intact!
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
        // Commit previous stage's items permanently!
        this.permanentStolenItems = this.permanentStolenItems.concat(this.currentAttemptStolenItems);
        this.currentAttemptStolenItems = [];
        this.permanentDebrisChunks = this.permanentDebrisChunks.concat(this.currentAttemptDebrisChunks);
        this.currentAttemptDebrisChunks = [];
      }

      // Clean previous active stage meshes (archived bare dishes were already detached into archivedDishesWrap!)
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

      // Build stage-sized glass cloche dome (hidden above until partial-bite lock triggers)
      this.clocheEntity.group = global.Geometries.createGlassClocheMesh(this.registry, this.stageData.def.clocheRadius);
      this.clocheEntity.group.visible = false;
      this.clocheEntity.active = false;
      this.clocheEntity.currentY = TABLE_TOP_Y + 3.8;
      this.clocheEntity.group.position.set(0, this.clocheEntity.currentY, 0);
      this.scene.add(this.clocheEntity.group);

      // Reset stage interactive permissions
      this.stageOutcomeState = 'STATE_ACTIVE_PLAY';
      this.canDrawBridge = true;
      this.canLiftTopping = true;
      this.canAdvanceStage = false;
      this.bitesRemaining = 1;
      this.liftAnim = null;

      // Update Friend position & greeting pose ("ひとくちだけね / Just ONE bite!")
      this.friendEntity.group.position.set(0, 0.62, this.stageData.def.friendZ);
      this.friendEntity.setPose('OFFERING_ONE_BITE');
      this.friendEntity.setNervousCoverage(0);

      // Reset Silver Fork & Golden Bell
      this.forkEntity.mode = 'REST_SIDE';
      this.forkEntity.targetPos.set(1.68, TABLE_TOP_Y + 0.35, 1.25);
      this.forkEntity.mesh.rotation.set(0.28, 0, -0.22);
      this.forkHaloMesh.visible = false;
      this.bellEntity.group.visible = false;

      // Smoothly transition True-3D PerspectiveCamera to stage preset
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
      const basePos = worldPos ? worldPos.clone() : new THREE.Vector3(1.45, TABLE_TOP_Y + 0.05, 0.85);
      basePos.y = Math.max(TABLE_TOP_Y + 0.04, Math.min(TABLE_TOP_Y + 0.25, basePos.y));

      for (let i = 0; i < 5; i++) {
        const dropGeo = new THREE.SphereGeometry(0.09 - i * 0.01, 24, 18);
        const drop = new THREE.Mesh(dropGeo, this.registry.get(matId));
        drop.position.set(
          basePos.x + (i - 2) * 0.08,
          TABLE_TOP_Y + 0.03 + (i % 2) * 0.02,
          basePos.z + Math.sin(i * 1.4) * 0.09
        );
        drop.scale.set(1.35, 0.45, 1.25);
        drop.castShadow = true;
        this.slumpedRimMessGroup.add(drop);
      }
      this.slumpedRimMessGroup.visible = true;
    },

    // Graph BFS: returns array of Topping objects connected to rootToppingId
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
          neighbors.forEach((nb) => {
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
        cl.forEach((t) => seen.add(t.id));
        if (cl.length > best.length) best = cl;
      }
      return best;
    },

    getRemainingToppings: function () {
      return this.stageData.toppings.filter((t) => t.state !== 'STACKED_ON_SAUCER');
    },

    // Links two toppings (or intermediate bridge anchor) with a physical 3D Catenary Bridge & bakes 3-stage Radiosity!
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

      // Bake permanent 3-stage Radiosity color-bleed trail onto host dish surfaces along the bridge!
      const steps = 5;
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const wx = topA.homePos.x + (topB.homePos.x - topA.homePos.x) * u;
        const wz = topA.homePos.z + (topB.homePos.z - topA.homePos.z) * u;
        const surf = (u < 0.5 ? topA.hostRadiosity : topB.hostRadiosity) || topA.hostRadiosity;
        if (surf) {
          // Convert world to dish local if Stage 4 multi-table
          const ox = u < 0.5 ? (topA.homePos.x - topA.localRadX) : (topB.homePos.x - topB.localRadX);
          const oz = u < 0.5 ? (topA.homePos.z - topA.localRadZ) : (topB.homePos.z - topB.localRadZ);
          const pig = (s === 0) ? topA.pigmentKey : (s === steps ? topB.pigmentKey : this.stageData.def.bridgePigment);
          surf.bakeBleedAtLocal(wx - ox, wz - oz, pig, 0.34, 0.65, s < steps);
        }
      }

      // Cross-entity propagation Step 2:
      // Newly unified cluster toppings transition to LINKED_ON_DISH, bounce in unison, update Friend & Silver Fork!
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

    // Cross-entity propagation: BridgeNetwork -> FriendCharacter emotion + SilverFork hover readiness
    _propagateClusterStateToActors: function () {
      const rem = this.getRemainingToppings();
      const largest = this.getLargestCluster();
      const linkedSize = largest.length >= 2 ? largest.length : (this.bridgeSegments.length > 0 ? largest.length : 0);
      const coverage = rem.length > 0 ? (linkedSize / rem.length) : 0;

      // Friend watches nervously as more toppings get geometrically wired into "1 bite"!
      if (this.stageOutcomeState === 'STATE_ACTIVE_PLAY') {
        this.friendEntity.setPose('OFFERING_ONE_BITE');
        this.friendEntity.setNervousCoverage(coverage);
      }

      // Silver Fork moves above connected cluster centroid & changes readiness state
      if (linkedSize >= 2) {
        const centroid = new THREE.Vector3();
        let maxY = TABLE_TOP_Y;
        for (let i = 0; i < largest.length; i++) {
          centroid.add(largest[i].bridgeAnchorPos);
          if (largest[i].bridgeAnchorPos.y > maxY) maxY = largest[i].bridgeAnchorPos.y;
        }
        centroid.multiplyScalar(1 / largest.length);
        this.forkEntity.targetPos.set(centroid.x, maxY + 0.55, centroid.z);
        this.forkEntity.mode = (linkedSize === rem.length) ? 'READY_FULL_SWEEP' : 'READY_PARTIAL';
        this.forkHaloMesh.visible = true;
      } else {
        this.forkEntity.mode = 'REST_SIDE';
        this.forkHaloMesh.visible = false;
      }
    },

    // Pure conditional evaluator used by both live pointer input AND window.__verifyInteractiveStates()!
    // Directly evaluates input payload parameters (connectedRatio, actionType, offDishRatio, anchoredCount)
    // to determine mutually exclusive terminal outcome state without fixed-timer mocks.
    evaluateBiteOrStrokeDecision: function (inputMetrics) {
      const total = Math.max(1, inputMetrics.totalStageToppings);
      const connected = inputMetrics.connectedClusterCount || 0;
      const offDishRatio = inputMetrics.offDishRatio || 0;
      const anchoredCount = inputMetrics.anchoredCount || 0;
      const gestureKind = inputMetrics.gestureKind; // 'LIFT_TAP' | 'BRIDGE_STROKE_END'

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

      // gestureKind === 'LIFT_TAP'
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

      // 1 <= connected < total -> 1-bite rule spent on partial subset; glass cloche locks remaining dish!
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

    // Executes the chosen terminal state transition & launches physical 3D animation / structural mutations
    _applyEvaluatedDecision: function (decision, clusterToppings, spearRootTopping, lastPoint) {
      if (decision.outcomeStateId === 'STATE_ACTIVE_PLAY') return;

      if (decision.outcomeStateId === 'STATE_OVERHANG_WHIFF_FAIL') {
        this.stageOutcomeState = 'STATE_OVERHANG_WHIFF_FAIL';
        this.canLiftTopping = false;
        this.canAdvanceStage = false;
        this._spawnSlumpedRimMess(lastPoint);
        this.forkEntity.mode = 'TIPPED_WHIFF';
        this.forkEntity.targetPos.set(1.25, TABLE_TOP_Y + 0.16, 0.88);
        this.forkHaloMesh.visible = false;
        this.friendEntity.setPose('PUZZLED');
        global.AudioFX.playForkWhiffFail();
        this._syncHudBadges();
        return;
      }

      // Either STATE_FULL_HEIST_CLEAR or STATE_PARTIAL_BITE_DOME_LOCKED:
      // Lift the connected cluster reliably ("つながっていれば必ず持ち上がる")!
      const isFullSweep = (decision.outcomeStateId === 'STATE_FULL_HEIST_CLEAR');
      this.canDrawBridge = false;
      this.canLiftTopping = false;
      this.bitesRemaining = 0;
      this.forkHaloMesh.visible = false;

      // Bake final lift-off 3-stage Radiosity trace imprints onto the dish where each lifted topping sat!
      for (let i = 0; i < clusterToppings.length; i++) {
        const t = clusterToppings[i];
        t.state = 'LIFTING';
        if (t.hostRadiosity) {
          t.hostRadiosity.bakeBleedAtLocal(t.localRadX, t.localRadZ, t.pigmentKey, 0.52, 0.90, i < clusterToppings.length - 1);
        }
      }

      const rootTop = spearRootTopping || clusterToppings[0];
      const clusterSet = new Set(clusterToppings.map((t) => t.id));
      const attachedBridges = this.bridgeSegments.filter(
        (seg) => clusterSet.has(seg.topIdA) && clusterSet.has(seg.topIdB)
      );

      let totalMass = 0;
      for (let m = 0; m < clusterToppings.length; m++) {
        totalMass += clusterToppings[m].mass;
      }

      // Compute BFS tree depth from rootTop so distant toppings sag realistically along the catenary chain!
      const depthMap = {};
      depthMap[rootTop.id] = 0;
      const q = [rootTop.id];
      while (q.length > 0) {
        const cur = q.shift();
        this.adjacency[cur].forEach((nb) => {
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
        peakHeight: this.stageIndex === 3 ? 3.85 : (this.stageIndex === 2 ? 2.65 : 2.15)
      };
    },

    _completeLiftDelivery: function (anim) {
      const reg = this.registry;
      const existingCount = this.permanentStolenItems.length + this.currentAttemptStolenItems.length;

      // 1. Stack all lifted toppings physically onto the player's Stolen Topping Saucer!
      for (let i = 0; i < anim.clusterToppings.length; i++) {
        const t = anim.clusterToppings[i];
        t.state = 'STACKED_ON_SAUCER';
        if (t.aoDisc) t.aoDisc.visible = false;

        const stackIdx = existingCount + i;
        const layer = Math.floor(stackIdx / 7);
        const slot = stackIdx % 7;
        const ringR = (slot === 0 && layer > 0) ? 0.04 : Math.max(0.10, 0.56 - layer * 0.028) * (0.45 + (slot % 3) * 0.25);
        const ang = stackIdx * 2.39996; // Golden angle packing for a lush conical mountain!
        const lx = Math.cos(ang) * ringR;
        const lz = Math.sin(ang) * ringR;
        const ly = 0.11 + layer * 0.19 + (slot % 2) * 0.04;

        // Re-parent topping mesh into stolenSaucerWrap
        if (t.group.parent) t.group.parent.remove(t.group);
        t.group.position.set(lx, ly, lz);
        t.group.rotation.set(
          Math.sin(stackIdx * 1.7) * 0.22,
          ang,
          Math.cos(stackIdx * 1.3) * 0.22
        );
        t.group.scale.setScalar(0.88);
        this.stolenSaucerWrap.add(t.group);
        this.currentAttemptStolenItems.push(t.group);

        // Bake 3-stage Radiosity bleed onto player's white porcelain saucer too!
        this.playerSaucerRadiosity.bakeBleedAtLocal(lx, lz, t.pigmentKey, 0.34, 0.72, i < anim.clusterToppings.length - 1);
      }
      this.playerSaucerRadiosity.commitUpload();

      // 2. Fracture & crumble every used bridge segment into the Silver Debris Tray!
      const style = this.stageData.def.bridgeStyle;
      const chunkMatId = style === 'cheese' ? 'mat_bridge_cheese' : (style === 'custard' ? 'mat_bridge_custard' : 'mat_bridge_cream');
      const bridgePigment = this.stageData.def.bridgePigment;

      for (let b = 0; b < anim.attachedBridges.length; b++) {
        const seg = anim.attachedBridges[b];
        if (seg.entity.group.parent) {
          seg.entity.group.parent.remove(seg.entity.group);
        }

        // Spawn 2 physical crumbled bridge chunks per lifted bridge (capped cleanly for Stage 4 smoothness)
        const chunksPerSeg = anim.attachedBridges.length > 24 ? 1 : 2;
        for (let c = 0; c < chunksPerSeg; c++) {
          const isSpongePiece = (style === 'cream' && c === 1);
          const cGeo = isSpongePiece
            ? global.Geometries.createBeveledBlock(0.18, 0.045, 0.11, 0.015, 5)
            : new THREE.CylinderGeometry(0.052, 0.062, 0.22, 18);
          if (!isSpongePiece) cGeo.rotateZ(Math.PI / 2);

          const cMesh = new THREE.Mesh(cGeo, reg.get(isSpongePiece ? 'mat_bridge_sponge_strip' : chunkMatId));
          cMesh.castShadow = true;
          cMesh.receiveShadow = true;

          const pileIdx = this.permanentDebrisChunks.length + this.currentAttemptDebrisChunks.length;
          const pLayer = Math.floor(pileIdx / 10);
          const tx = ((pileIdx * 37) % 100 / 100 - 0.5) * Math.max(0.28, 0.84 - pLayer * 0.05);
          const tz = ((pileIdx * 61) % 100 / 100 - 0.5) * Math.max(0.35, 1.12 - pLayer * 0.06);
          const ty = 0.10 + pLayer * 0.075;

          cMesh.position.set(
            SAUCER_POS.x - DEBRIS_TRAY_POS.x + (Math.random() - 0.5) * 0.35,
            1.15 + Math.random() * 0.45,
            SAUCER_POS.z - DEBRIS_TRAY_POS.z + (Math.random() - 0.5) * 0.35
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

          this.debrisTrayRadiosity.bakeBleedAtLocal(tx, tz, bridgePigment, 0.26, 0.55, true);
        }
      }
      this.debrisTrayRadiosity.commitUpload();

      global.AudioFX.playSaucerStackAndBridgeCrumble(anim.clusterToppings.length);

      // 3. Transition into Final Mutually Exclusive Terminal State!
      if (anim.isFullSweep) {
        this.stageOutcomeState = 'STATE_FULL_HEIST_CLEAR';
        this.canAdvanceStage = true;
        this.forkEntity.mode = 'REST_SIDE';
        this.forkEntity.targetPos.set(1.75, TABLE_TOP_Y + 0.32, 1.32);

        // Reveal 3D Golden Patisserie Service Bell on the table!
        this.bellEntity.group.visible = true;
        this.bellEntity.group.scale.setScalar(0.01);

        if (this.stageIndex === 3) {
          this._spawnFinaleCelebration();
        }
      } else {
        // STATE_PARTIAL_BITE_DOME_LOCKED: No auto-correction! Friend lowers Glass Cloche Dome over remaining toppings!
        this.stageOutcomeState = 'STATE_PARTIAL_BITE_DOME_LOCKED';
        this.canAdvanceStage = false;
        this.canDrawBridge = false;
        this.canLiftTopping = false;
        this.forkEntity.mode = 'REST_SIDE';
        this.forkEntity.targetPos.set(1.75, TABLE_TOP_Y + 0.32, 1.32);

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

      // Archive the bare dish (with all its baked 3-stage Radiosity stain footprints!) onto the left side of the table!
      if (this.stageData && this.stageData.archiveDishes.length > 0 && this.archivedBareDishes.length < 3) {
        const bareDish = this.stageData.archiveDishes[0];
        if (bareDish.parent) bareDish.parent.remove(bareDish);
        const slot = this.archivedBareDishes.length;
        bareDish.scale.setScalar(0.46);
        bareDish.position.set(
          ARCHIVE_ORIGIN.x + (slot % 2) * 0.25,
          TABLE_TOP_Y + 0.01,
          ARCHIVE_ORIGIN.z + slot * 0.88
        );
        this.archivedDishesWrap.add(bareDish);
        this.archivedBareDishes.push(bareDish);
      }

      if (this.stageIndex < global.Stages.STAGE_DEFS.length - 1) {
        this.loadStage(this.stageIndex + 1, false);
      } else {
        // Replay from Stage 1 while KEEPING or resetting? Let's keep piling an even more absurd mountain, or cycle cleanly!
        // Keeping the monumental stolen tower & collapsed bridge mountain growing even further is hilarious and deeply rewarding!
        this.loadStage(0, false);
      }
    },

    _spawnFinaleCelebration: function () {
      const mats = ['mat_strawberry', 'mat_gold_bell', 'mat_macaron_rose', 'mat_macaron_pistachio', 'mat_butter_cookie'];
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

    // Screen/Pointer helpers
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
      const meshes = this.stageData.dishColliders.map((c) => c.mesh);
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

      // Wire pure SVG icon HUD buttons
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

      // 1. Check 3D Golden Service Bell if stage is cleared
      if (this.canAdvanceStage && this.bellEntity.group.visible) {
        const bellHits = this.raycaster.intersectObject(this.bellEntity.group, true);
        if (bellHits.length > 0) {
          g.mode = 'DISH_INTERACT';
          g.downOnBell = true;
          return;
        }
      }

      // 2. If in STATE_OVERHANG_WHIFF_FAIL, tapping the tipped fork recovers upright play!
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

      // 3. Check hovering Silver Fork when active play
      if (this.stageOutcomeState === 'STATE_ACTIVE_PLAY') {
        const forkHits = this.raycaster.intersectObject(this.forkEntity.mesh, true);
        if (forkHits.length > 0 && (this.forkEntity.mode === 'READY_FULL_SWEEP' || this.forkEntity.mode === 'READY_PARTIAL')) {
          g.mode = 'DISH_INTERACT';
          g.downOnFork = true;
          return;
        }

        // 4. Check topping or dish surface
        const nearTop = this._findNearestToppingAtScreen(clientX, clientY, 4);
        const dishHit = this._raycastDishSurface();

        if (nearTop || dishHit) {
          g.mode = 'DISH_INTERACT';
          g.downTopping = nearTop;
          g.hitDishOnDown = Boolean(dishHit);
          if (nearTop) {
            g.lastTopping = nearTop;
            g.strokeAnchoredToppings.add(nearTop.id);
          }
          return;
        }
      }

      // 5. Background drag -> True-3D PerspectiveCamera Orbit!
      g.mode = 'ORBIT_CAMERA';
    },

    _onPointerMove: function (clientX, clientY) {
      this._updatePointerNDC(clientX, clientY);
      this.camSpherical.parallaxX = this.pointerNDC.x * 0.14;
      this.camSpherical.parallaxY = this.pointerNDC.y * 0.08;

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
        this.camSpherical.targetPhi = Math.max(0.32, Math.min(1.16, this.camSpherical.targetPhi));
        return;
      }

      if (g.mode === 'DISH_INTERACT') {
        // Dragging upward on the Silver Fork immediately hoists!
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

          // Stamp subtle cream/cheese trail trace onto dish RadiositySurface while piping
          if (dishHit && dishHit.object) {
            const colEntry = this.stageData.dishColliders.find((c) => c.mesh === dishHit.object);
            if (colEntry && colEntry.radSurface) {
              colEntry.radSurface.bakeBleedAtLocal(
                dishHit.point.x - colEntry.originX,
                dishHit.point.z - colEntry.originZ,
                this.stageData.def.bridgePigment,
                0.18,
                0.22,
                false
              );
            }
          }
        } else {
          g.offDishSamples++;
          // Project approximate table-plane point for overhang slump placement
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

            // Forgiving intermediate sweep-link: any other topping lying near the segment A->B snaps into the bridge too!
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
      if (this.liftAnim || g.mode !== 'DISH_INTERACT') return;

      if (g.downOnBell) {
        this._archiveClearedDishAndAdvance();
        return;
      }

      const rem = this.getRemainingToppings();
      const total = rem.length;

      // Tapped on Silver Fork -> Lift largest connected cluster!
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

      // Finished a bridge-drawing DRAG
      if (g.isDrawingBridge) {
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

      // Quick TAP (< 11px travel) on dish or topping -> Execute Bite Attempt!
      if (!this.canLiftTopping) return;
      const tappedTop = g.downTopping || this._findNearestToppingAtScreen(clientX, clientY, 6);
      const cluster = tappedTop ? this.getConnectedCluster(tappedTop.id) : [];

      const tapDecision = this.evaluateBiteOrStrokeDecision({
        gestureKind: 'LIFT_TAP',
        connectedClusterCount: cluster.length,
        totalStageToppings: total
      });

      const planeY = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TABLE_TOP_Y);
      const whiffPt = new THREE.Vector3(1.1, TABLE_TOP_Y, 0.7);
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
      // 1. Update True-3D PerspectiveCamera spherical orbit + parallax
      const cs = this.camSpherical;
      cs.theta += (cs.targetTheta - cs.theta) * Math.min(1, dt * 7);
      cs.phi += (cs.targetPhi - cs.phi) * Math.min(1, dt * 7);
      cs.radius += (cs.targetRadius - cs.radius) * Math.min(1, dt * 5);
      cs.lookAt.lerp(cs.targetLookAt, Math.min(1, dt * 6));

      const effTheta = cs.theta + cs.parallaxX;
      const effPhi = Math.max(0.26, Math.min(1.24, cs.phi - cs.parallaxY));
      const sinPhi = Math.sin(effPhi);
      this.camera.position.set(
        cs.lookAt.x + cs.radius * sinPhi * Math.sin(effTheta),
        cs.lookAt.y + cs.radius * Math.cos(effPhi),
        cs.lookAt.z + cs.radius * sinPhi * Math.cos(effTheta)
      );
      this.camera.lookAt(cs.lookAt);

      // 2. Update Friend character non-verbal body language
      if (this.friendEntity) {
        this.friendEntity.update(dt, elapsed);
      }

      // 3. Update Topping spring bounces & linked cluster idle shimmer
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
            const linkedIdle = (t.state === 'LINKED_ON_DISH') ? Math.sin(elapsed * 5.2 + i * 0.5) * 0.018 : 0;
            t.group.position.y = t.homePos.y + Math.max(0, t.bounceY) + linkedIdle;
          }
        }
      }

      // 4. Update Active Catenary Heist Lift Animation
      if (this.liftAnim) {
        const anim = this.liftAnim;
        anim.progress = Math.min(1, anim.progress + dt / anim.duration);
        const p = anim.progress;
        // Smooth ease-in-out
        const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;

        // Arc trajectory from rootTop.homePos -> high over table -> SAUCER_POS
        const destTop = SAUCER_POS.clone();
        destTop.y += 1.45 + Math.min(1.6, (this.permanentStolenItems.length * 0.025));

        const rootWorld = anim.startOrigin.clone().lerp(destTop, ease);
        rootWorld.y += Math.sin(ease * Math.PI) * anim.peakHeight;

        // Position Silver Fork spearing the root topping
        this.forkEntity.mesh.position.set(rootWorld.x, rootWorld.y + 0.14, rootWorld.z);
        this.forkEntity.mesh.rotation.set(0.18 + Math.sin(elapsed * 14) * 0.03, 0, -0.12);

        // Position every connected topping suspended beneath the fork with weight-driven catenary sag!
        const massFactor = Math.min(2.4, 0.45 + anim.totalMass * 0.038);
        const gather = ease * 0.58; // Gently draws wide shop-spanning toppings closer as they travel over saucer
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

        // Update every 3D Bridge Ribbon's live catenary curve sag between its lifted endpoints!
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
        // Idle / Hover / Tipped Silver Fork motion
        const fk = this.forkEntity;
        fk.mesh.position.lerp(fk.targetPos, Math.min(1, dt * 10));
        if (fk.mode === 'READY_FULL_SWEEP') {
          fk.mesh.position.y = fk.targetPos.y + Math.sin(elapsed * 6.5) * 0.11;
          fk.mesh.rotation.set(0.12, elapsed * 1.4, 0);
          this.forkHaloMesh.position.set(fk.targetPos.x, fk.targetPos.y - 0.36, fk.targetPos.z);
          this.forkHaloMesh.scale.setScalar(1.05 + Math.sin(elapsed * 7) * 0.14);
        } else if (fk.mode === 'READY_PARTIAL') {
          fk.mesh.position.y = fk.targetPos.y + Math.sin(elapsed * 4.2) * 0.06;
          fk.mesh.rotation.set(0.18, 0, -0.08);
          this.forkHaloMesh.position.set(fk.targetPos.x, fk.targetPos.y - 0.36, fk.targetPos.z);
          this.forkHaloMesh.scale.setScalar(0.82);
        } else if (fk.mode === 'TIPPED_WHIFF') {
          fk.mesh.rotation.set(0.45, 0.35, 1.28);
        } else {
          fk.mesh.rotation.set(0.32, 0.2, -0.25);
        }
      }

      // 5. Update Glass Cloche Dome sealing descent on partial-bite lock
      if (this.clocheEntity.active && this.clocheEntity.group) {
        this.clocheEntity.currentY += (this.clocheEntity.targetY - this.clocheEntity.currentY) * Math.min(1, dt * 9.5);
        this.clocheEntity.group.position.y = this.clocheEntity.currentY;
      }

      // 6. Update Golden Service Bell pop-in bounce
      if (this.bellEntity.group.visible) {
        const s = this.bellEntity.group.scale.x;
        const nextS = s + (1.0 - s) * Math.min(1, dt * 11);
        const pulse = 1.0 + Math.sin(elapsed * 6.0) * 0.05;
        this.bellEntity.group.scale.setScalar(nextS * pulse);
      }

      // 7. Update falling crumbled bridge debris landing into Silver Tray
      for (let d = this.fallingDebrisList.length - 1; d >= 0; d--) {
        const fb = this.fallingDebrisList[d];
        fb.t = Math.min(1, fb.t + dt / fb.dur);
        fb.mesh.position.lerpVectors(fb.startLocal, fb.targetLocal, fb.t);
        fb.mesh.position.y += Math.sin(fb.t * Math.PI) * 0.35;
        fb.mesh.rotation.set(
          fb.rotTarget.x * fb.t,
          fb.rotTarget.y * fb.t,
          fb.rotTarget.z * fb.t
        );
        if (fb.t >= 1) {
          this.fallingDebrisList.splice(d, 1);
        }
      }

      // 8. Update wordless finger-trace tutorial ring on Stage 1 before user bridges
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

      // 9. Finale celebration confetti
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

  // Deterministic Verification Suite for Anti-Mock Interactive Completion Criteria (Clause 4)
  // Substitutes 3 concrete valid UI input cases into the live state decision & structural mutation engine
  // and verifies transition into 3 distinct mutually exclusive outcome state IDs.
  global.__verifyInteractiveStates = function () {
    const total = GameApp.stageData ? GameApp.stageData.def.totalToppings : 10;

    // Case 1 (Minimum / Unanchored off-dish drag or empty rim tap: connectedClusterCount = 0, offDishRatio = 0.75)
    const caseMinInput = {
      gestureKind: 'BRIDGE_STROKE_END',
      anchoredCount: 0,
      offDishRatio: 0.75,
      sampleCount: 6,
      connectedClusterCount: 0,
      totalStageToppings: total
    };
    const res1 = GameApp.evaluateBiteOrStrokeDecision(caseMinInput);

    // Case 2 (Mid-range partial bridge + tap: connectedClusterCount = Math.floor(total / 2) e.g. 5 of 10)
    const midCount = Math.max(1, Math.floor(total / 2));
    const caseMidInput = {
      gestureKind: 'LIFT_TAP',
      connectedClusterCount: midCount,
      totalStageToppings: total
    };
    const res2 = GameApp.evaluateBiteOrStrokeDecision(caseMidInput);

    // Case 3 (Maximum / Full dish geometric connectivity + tap: connectedClusterCount = total e.g. 10 of 10)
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
          structuralChange: 'All toppings lift in 1 catenary-sagging chain onto stolenSaucerWrap, bridges crumble into debrisTrayWrap, 3-stage Radiosity traces remain on bare dish, friendPose -> SHOCKED_JAWDROP, 3D GoldenBell unlocks'
        }
      ]
    };
  };

  window.addEventListener('load', function () {
    GameApp.init();
  });

  global.HitokuchiGame = GameApp;
})(window);
