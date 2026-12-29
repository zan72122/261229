/**
 * js/world.js
 * True-3D Castle World v2:
 * - 3-Layer Depth Composition (Stage-specific Foreground Silhouette Frame -> Midground Feast/Bed & Full-Scale Giant -> Background Hearth, 2-Tier Shelf, Pointed Gothic Window & Exterior Starry Moonlit Castle)
 * - Unified Organically Sculpted Giant Head, Thick Neck, 5.6m Broad Velvet-Vested Shoulders, Open-Collar Nightshirt, & Table/Bed-Grounded 5-Fingered Hands
 * - Organically Sculpted Pear-to-Snout Little Mouse with 4 Walking Pink Limbs, 6 Fine Whiskers & Cupped Ears
 * - 7-Plank Aged Oak Table (unique per-plank UVs, V-grooves, end cleats & turned baluster legs) + Complete Dish/Pedestal Grounding (baseY)
 * - High-Dynamic-Range Nocturnal Lighting (2048 tight key shadow, live flickering brass candlestick & hearth point lights, shadow-casting Gothic window moonlight gobo)
 */
(function (global) {
  'use strict';

  const { oklchHex, oklchCss, oklchThreeColor } = global.TextureSystem;
  const { RoomEnvironment, applyBoxUVs, createRoundedBoxGeometry, createContactShadow, PropBuilders } = global.GeometryEnv;
  const { VerletCloth, VerletBubble } = global.VerletPhysics;

  // Exact item manifest matching 核の指示文 (6 types, 18 total across 3 stages: 6 + 6 + 6)
  // Now enriched with variantIdx & exact pedestal baseY so zero items float or sink!
  const STAGE_TREASURE_SPECS = {
    1: [
      { id: 't1_cheese_a', type: 'cheese', variantIdx: 0, baseY: 0.045, pedR: 0.65, pos: [-1.15, 0, 0.85], rotY: 0.35 },
      { id: 't1_cheese_b', type: 'cheese', variantIdx: 1, baseY: 0.022, pedR: 0.52, pos: [0.55, 0, 1.35], rotY: -0.6 },
      { id: 't1_sugar_a', type: 'sugar', variantIdx: 0, baseY: 0.045, pedR: 0.92, pos: [-0.35, 0, -0.15], rotY: 0.2 },
      { id: 't1_sugar_b', type: 'sugar', variantIdx: 1, baseY: 0.032, pedR: 0.54, pos: [1.35, 0, 0.45], rotY: 0.8 },
      { id: 't1_coin_a', type: 'coin', variantIdx: 0, baseY: 0.0, pedR: 0.45, pos: [-1.65, 0, -0.45], rotY: 0.1 },
      { id: 't1_candy_a', type: 'candy', variantIdx: 0, baseY: 0.012, pedR: 0.42, pos: [0.25, 0, 0.55], rotY: -0.3 }
    ],
    2: [
      { id: 't2_cheese_a', type: 'cheese', variantIdx: 0, baseY: 0.032, pedR: 0.56, pos: [-1.25, 0, 0.95], rotY: -0.4 },
      { id: 't2_sugar_a', type: 'sugar', variantIdx: 2, baseY: 0.032, pedR: 0.52, pos: [-0.25, 0, 1.35], rotY: 0.5 },
      { id: 't2_coin_a', type: 'coin', variantIdx: 1, baseY: 0.018, pedR: 0.52, pos: [0.65, 0, 0.85], rotY: 0.0 },
      { id: 't2_coin_b', type: 'coin', variantIdx: 0, baseY: 0.0, pedR: 0.45, pos: [-1.55, 0, -0.25], rotY: 0.4 },
      { id: 't2_candy_a', type: 'candy', variantIdx: 1, baseY: 0.012, pedR: 0.42, pos: [1.45, 0, 1.15], rotY: 0.25 },
      { id: 't2_ring_a', type: 'ring', variantIdx: 0, baseY: 0.038, pedR: 0.44, pos: [-0.45, 0, 0.25], rotY: -0.5 }
    ],
    3: [
      { id: 't3_cheese_a', type: 'cheese', variantIdx: 1, baseY: 0.012, pedR: 0.48, pos: [-1.10, 0, 1.25], rotY: 0.45 },
      { id: 't3_coin_a', type: 'coin', variantIdx: 1, baseY: 0.018, pedR: 0.48, pos: [0.85, 0, 1.30], rotY: -0.2 },
      { id: 't3_candy_a', type: 'candy', variantIdx: 0, baseY: 0.012, pedR: 0.42, pos: [-0.15, 0, 0.85], rotY: 0.15 },
      { id: 't3_ring_a', type: 'ring', variantIdx: 1, baseY: 0.018, pedR: 0.46, pos: [1.25, 0, 0.45], rotY: 0.7 },
      { id: 't3_crown_a', type: 'crown', variantIdx: 0, baseY: 0.024, pedR: 0.48, pos: [-0.85, 0, 0.35], rotY: -0.3 },
      { id: 't3_crown_b', type: 'crown', variantIdx: 1, baseY: 0.012, pedR: 0.46, pos: [0.35, 0, 0.20], rotY: 0.4 }
    ]
  };

  // Exact prank target manifest matching 核の指示文: 全4種類・最大8箇所
  // Fitted flush to the unified sculpted organic Giant head & collar!
  const PRANK_SLOTS_SPEC = [
    // Stage 2 (3 spots)
    { id: 'p2_cheek_left', stage: 2, toolType: 'crayon', category: 'cheek_doodle', isTickle: false, localOffset: [-0.82, -0.12, 1.22] },
    { id: 'p2_cheek_right', stage: 2, toolType: 'crayon', category: 'cheek_doodle', isTickle: false, localOffset: [0.82, -0.12, 1.22] },
    { id: 'p2_chin_ribbon', stage: 2, toolType: 'ribbon', category: 'ribbon_deco', isTickle: false, localOffset: [0.0, -0.78, 1.15] },
    // Stage 3 (5 spots)
    { id: 'p3_chest_ribbon', stage: 3, toolType: 'ribbon', category: 'ribbon_deco', isTickle: false, localOffset: [0.0, -1.56, 1.26] },
    { id: 'p3_mustache', stage: 3, toolType: 'crayon', category: 'mustache_glasses', isTickle: true, localOffset: [0.0, -0.32, 1.31] },
    { id: 'p3_glasses', stage: 3, toolType: 'crayon', category: 'mustache_glasses', isTickle: false, localOffset: [0.0, 0.32, 1.28] },
    { id: 'p3_nose_feather', stage: 3, toolType: 'feather', category: 'feather_crown', isTickle: true, localOffset: [-0.12, 0.05, 1.76] },
    { id: 'p3_head_crown', stage: 3, toolType: 'papercrown', category: 'feather_crown', isTickle: false, localOffset: [0.0, 1.22, 0.52] }
  ];

  // Exact hiding spots manifest matching 核の指示文: 全6箇所 (各段階2箇所)
  const HIDING_SPOTS_SPEC = {
    1: [
      { id: 'h1_teacup', kind: 'safe', pos: [-2.05, 0, -0.95], label: 'teacup' },
      { id: 'h1_breadbasket', kind: 'safe', pos: [1.95, 0, 1.15], label: 'breadbasket' }
    ],
    2: [
      { id: 'h2_slipper', kind: 'safe', pos: [-2.10, 0, -0.85], label: 'slipper' },
      { id: 'h2_pillow', kind: 'safe', pos: [2.05, 0, 1.10], label: 'pillow' }
    ],
    3: [
      { id: 'h3_pocket', kind: 'safe', pos: [-1.95, 0, 0.55], label: 'pocket' },
      { id: 'h3_pepper_collar', kind: 'tickle', pos: [1.95, 0, -0.15], label: 'pepper_collar' }
    ]
  };

  function smoothstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  class CastleWorld {
    constructor(canvas) {
      this.canvas = canvas;
      const width = window.innerWidth || 1194;
      const height = window.innerHeight || 834;

      this.renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance'
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(width, height);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;
      if (THREE.sRGBEncoding) {
        this.renderer.outputEncoding = THREE.sRGBEncoding;
      }

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(oklchHex(0.08, 0.04, 268));
      // Deep nocturnal fog (L=0.10) so distant room corners sink into genuine darkness (<0.12)
      this.scene.fog = new THREE.FogExp2(oklchHex(0.10, 0.04, 268), 0.017);

      // High-contrast 2-panel PMREM studio environment
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      pmrem.compileEquirectangularShader();
      this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      this.scene.environment = this.envRT.texture;
      pmrem.dispose();

      // Perspective camera (46 deg FOV frames both foreground table edge and full Gothic pointed window arch!)
      this.camera = new THREE.PerspectiveCamera(46, width / height, 0.15, 110);
      this.cameraBasePos = new THREE.Vector3(-0.15, 4.58, 7.42);
      this.cameraTargetPos = new THREE.Vector3(-0.15, 4.58, 7.42);
      this.cameraLookBase = new THREE.Vector3(0.15, 0.68, -0.65);
      this.cameraLookCur = new THREE.Vector3(0.15, 0.68, -0.65);
      this.cameraOrbitOffset = new THREE.Vector2(0, 0);
      this.cameraWideMode = false;
      this.camera.position.copy(this.cameraBasePos);
      this.camera.lookAt(this.cameraLookCur);

      this.texLib = global.TextureSystem.createTextureAndMaterialLibrary();
      this.mats = this.texLib.materials;

      this.currentStage = 1;
      this.verletCloths = [];
      this.soundRipples = [];
      this.popDroplets = [];
      this.ticklePuffs = [];
      this.nightClouds = [];
      this.starSeeds = [];
      this.activeCandleFlame = null;

      this._buildSkyGradientAndLights();
      this._buildCastleArchitecture();
      this._buildCozyBurrow();
      this._buildGiantActor();
      this._buildMouseActor();

      this.stageGroup = new THREE.Group();
      this.scene.add(this.stageGroup);

      this.activeTreasures = [];
      this.activePrankTools = [];
      this.activeHidingSpots = [];
      this.burrowPileMeshes = [];
      this.stageGate = null;
      this.friendBellProp = null;
      this.stage2Duvet = null;
      this.stage3BellyDome = null;

      window.addEventListener('resize', () => this.onResize());
    }

    onResize() {
      const w = window.innerWidth || 1194;
      const h = window.innerHeight || 834;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    }

    /**
     * Exact play surface height at (x, z): 0.0 on Stage 1 oak table & Stage 2 quilt mattress;
     * organic Waistcoat Belly Dome curvature on Stage 3!
     */
    getPlaySurfaceY(x, z) {
      if (this.currentStage !== 3) return 0.0;
      const nx = (x - 0.05) / 3.45;
      const nz = (z - 0.55) / 2.45;
      const rSq = nx * nx + nz * nz;
      if (rSq >= 1.35) return -0.18;
      // Flat-crowned plump belly dome: ~0.0 across central play area, gently curving down toward flanks
      return 0.025 - Math.pow(Math.min(1.35, rSq), 1.35) * 0.16;
    }

    _buildSkyGradientAndLights() {
      // 1. Warm Candle / Hearth Key DirectionalLight with tight d=4.6 2048x2048 shadow frustum (zero Peter-Panning!)
      this.keyLight = new THREE.DirectionalLight(oklchHex(0.85, 0.10, 72), 1.58);
      this.keyLight.position.set(-5.2, 8.8, 5.6);
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(2048, 2048);
      this.keyLight.shadow.camera.near = 1.2;
      this.keyLight.shadow.camera.far = 23.0;
      const d = 4.65;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.00015;
      this.keyLight.shadow.normalBias = 0.0035;
      this.scene.add(this.keyLight);

      // 2. Shadow-Casting Cool Moonlit Rim DirectionalLight streaming through the Gothic Window (casts real window tracery gobo!)
      this.moonRim = new THREE.DirectionalLight(oklchHex(0.75, 0.09, 250), 0.96);
      this.moonRim.position.set(1.6, 4.45, -13.5);
      this.moonRim.target.position.set(-0.3, 0.25, 0.0);
      this.moonRim.castShadow = true;
      this.moonRim.shadow.mapSize.set(1024, 1024);
      this.moonRim.shadow.camera.near = 1.5;
      this.moonRim.shadow.camera.far = 24.0;
      const dm = 5.4;
      this.moonRim.shadow.camera.left = -dm;
      this.moonRim.shadow.camera.right = dm;
      this.moonRim.shadow.camera.top = dm;
      this.moonRim.shadow.camera.bottom = -dm;
      this.moonRim.shadow.bias = -0.00025;
      this.moonRim.shadow.normalBias = 0.005;
      this.scene.add(this.moonRim, this.moonRim.target);

      // 3. Physical On-Table / Bedside Brass Candlestick PointLight (decay 2.0 -> warm pool of light, deep dark corners!)
      this.candleLight = new THREE.PointLight(oklchHex(0.82, 0.16, 66), 1.12, 7.8, 2.0);
      this.candleLight.position.set(-2.85, 1.48, -1.55);
      this.scene.add(this.candleLight);

      // 4. Left-Wall Stone Hearth Ember PointLight
      this.fireplaceLight = new THREE.PointLight(oklchHex(0.74, 0.17, 50), 0.82, 10.5, 2.0);
      this.fireplaceLight.position.set(-5.95, 0.35, -7.25);
      this.scene.add(this.fireplaceLight);

      // 5. Gentle Cozy Burrow Warmth (short range so room corners stay L < 0.12)
      this.burrowLight = new THREE.PointLight(oklchHex(0.78, 0.14, 70), 0.48, 4.2, 2.0);
      this.burrowLight.position.set(-3.15, 0.85, 1.55);
      this.scene.add(this.burrowLight);

      // 6. Restrained Nocturnal HemisphereLight (intensity 0.22 preserves rich L < 0.12 shadows!)
      this.hemiLight = new THREE.HemisphereLight(
        oklchHex(0.34, 0.06, 265),
        oklchHex(0.15, 0.04, 50),
        0.22
      );
      this.scene.add(this.hemiLight);
    }

    _buildCastleArchitecture() {
      const archGroup = new THREE.Group();
      this.scene.add(archGroup);

      // 1. 1024x1024 Stone Flagstone Castle Floor below the table/bed
      const floorGeom = new THREE.PlaneGeometry(42, 36);
      floorGeom.rotateX(-Math.PI / 2);
      const castleFloor = new THREE.Mesh(floorGeom, this.mats.castleFloorMat);
      castleFloor.position.y = -3.1;
      castleFloor.receiveShadow = true;
      archGroup.add(castleFloor);

      // Side Room Masonry Return Walls so peripheral edges fall into moody architectural shadow
      const leftReturnWall = new THREE.Mesh(createRoundedBoxGeometry(1.1, 13.0, 18.0, 0.12, 4), this.mats.castleWallMat);
      leftReturnWall.position.set(-8.8, 2.6, -1.0);
      leftReturnWall.receiveShadow = true;
      const rightReturnWall = new THREE.Mesh(createRoundedBoxGeometry(1.1, 13.0, 18.0, 0.12, 4), this.mats.castleWallMat);
      rightReturnWall.position.set(8.8, 2.6, -1.0);
      rightReturnWall.receiveShadow = true;
      archGroup.add(leftReturnWall, rightReturnWall);

      // 2. Back Castle Wall (z = -8.6) with True Pointed Gothic Lancet Window Opening!
      // Window opening: x ∈ [-2.85, +2.85], sill y = 0.68, arch spring y = 2.12, pointed Gothic apex y = 3.38
      const centerWallShape = new THREE.Shape();
      centerWallShape.moveTo(-4.6, -3.2);
      centerWallShape.lineTo(4.6, -3.2);
      centerWallShape.lineTo(4.6, 7.6);
      centerWallShape.lineTo(-4.6, 7.6);
      centerWallShape.closePath();

      const winW = 2.84;
      const sillY = 0.68;
      const springY = 2.10;
      const apexY = 3.38;

      const gothicHole = new THREE.Path();
      gothicHole.moveTo(-winW, sillY);
      gothicHole.lineTo(winW, sillY);
      gothicHole.lineTo(winW, springY);
      // Pointed Gothic right-to-apex & apex-to-left curves
      gothicHole.quadraticCurveTo(winW * 0.92, apexY - 0.34, 0.0, apexY);
      gothicHole.quadraticCurveTo(-winW * 0.92, apexY - 0.34, -winW, springY);
      gothicHole.closePath();
      centerWallShape.holes.push(gothicHole);

      const centerWallGeom = new THREE.ExtrudeGeometry(centerWallShape, {
        depth: 0.95,
        bevelEnabled: true,
        bevelSegments: 3,
        bevelSize: 0.04,
        bevelThickness: 0.04,
        curveSegments: 28
      });
      centerWallGeom.translate(0, 0, -9.05);
      applyBoxUVs(centerWallGeom, 4.2);
      const centerWall = new THREE.Mesh(centerWallGeom, this.mats.castleWallMat);
      centerWall.castShadow = true;
      centerWall.receiveShadow = true;

      const leftWallWing = new THREE.Mesh(createRoundedBoxGeometry(5.6, 10.8, 1.0, 0.08, 4), this.mats.castleWallMat);
      leftWallWing.position.set(-7.3, 2.2, -8.58);
      leftWallWing.castShadow = true;
      leftWallWing.receiveShadow = true;

      const rightWallWing = new THREE.Mesh(createRoundedBoxGeometry(5.6, 10.8, 1.0, 0.08, 4), this.mats.castleWallMat);
      rightWallWing.position.set(7.3, 2.2, -8.58);
      rightWallWing.castShadow = true;
      rightWallWing.receiveShadow = true;

      archGroup.add(centerWall, leftWallWing, rightWallWing);

      // 3. Carved Stone Gothic Arch Surround, Keystone & Deep Stone Window Sill
      const archFrameShape = new THREE.Shape();
      const fw = winW + 0.34;
      archFrameShape.moveTo(-fw, sillY - 0.05);
      archFrameShape.lineTo(fw, sillY - 0.05);
      archFrameShape.lineTo(fw, springY + 0.04);
      archFrameShape.quadraticCurveTo(fw * 0.92, apexY + 0.02, 0.0, apexY + 0.36);
      archFrameShape.quadraticCurveTo(-fw * 0.92, apexY + 0.02, -fw, springY + 0.04);
      archFrameShape.closePath();

      const innerArchHole = new THREE.Path();
      innerArchHole.moveTo(-winW, sillY);
      innerArchHole.lineTo(winW, sillY);
      innerArchHole.lineTo(winW, springY);
      innerArchHole.quadraticCurveTo(winW * 0.92, apexY - 0.34, 0.0, apexY);
      innerArchHole.quadraticCurveTo(-winW * 0.92, apexY - 0.34, -winW, springY);
      innerArchHole.closePath();
      archFrameShape.holes.push(innerArchHole);

      const archFrameGeom = new THREE.ExtrudeGeometry(archFrameShape, {
        depth: 1.16,
        bevelEnabled: true,
        bevelSegments: 3,
        bevelSize: 0.045,
        bevelThickness: 0.045,
        curveSegments: 28
      });
      archFrameGeom.translate(0, 0, -9.16);
      applyBoxUVs(archFrameGeom, 2.8);
      const archFrameMesh = new THREE.Mesh(archFrameGeom, this.mats.carvedStoneMat);
      archFrameMesh.castShadow = true;
      archFrameMesh.receiveShadow = true;
      archGroup.add(archFrameMesh);

      // Keystone & Deep Chamfered Stone Sill
      const keystone = new THREE.Mesh(createRoundedBoxGeometry(0.42, 0.52, 1.28, 0.06, 4), this.mats.carvedStoneMat);
      keystone.position.set(0, apexY + 0.22, -8.56);
      keystone.castShadow = true;
      const stoneSill = new THREE.Mesh(createRoundedBoxGeometry(6.55, 0.22, 1.38, 0.05, 4), this.mats.carvedStoneMat);
      stoneSill.position.set(0, sillY - 0.08, -8.52);
      stoneSill.castShadow = true;
      stoneSill.receiveShadow = true;
      archGroup.add(keystone, stoneSill);

      // 4. Gothic Window Mullions & Pointed Tracery Lattice (casts real moonlight gobo shadows!)
      const traceryGroup = new THREE.Group();
      traceryGroup.position.z = -8.55;
      archGroup.add(traceryGroup);

      const addMullion = (w, h, x, y) => {
        const bar = new THREE.Mesh(createRoundedBoxGeometry(w, h, 0.16, 0.025, 3), this.mats.darkTimberMat);
        bar.position.set(x, y, 0);
        bar.castShadow = true;
        traceryGroup.add(bar);
      };
      // Central king mullion, left & right sub-mullions, and horizontal transom
      addMullion(0.12, apexY - sillY, 0.0, (sillY + apexY) * 0.5);
      addMullion(0.09, 2.28, -1.42, sillY + 1.14);
      addMullion(0.09, 2.28, 1.42, sillY + 1.14);
      addMullion(5.68, 0.10, 0.0, 2.02);
      addMullion(5.68, 0.065, 0.0, 1.34);

      // Upper Gothic Tracery Arches & Rose Oculus Ring
      const oculus = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 14, 28), this.mats.darkTimberMat);
      oculus.position.set(0, 2.74, 0);
      oculus.castShadow = true;
      const subArchL = new THREE.Mesh(new THREE.TorusGeometry(0.71, 0.042, 12, 24, Math.PI), this.mats.darkTimberMat);
      subArchL.position.set(-0.71, 2.02, 0);
      subArchL.castShadow = true;
      const subArchR = new THREE.Mesh(new THREE.TorusGeometry(0.71, 0.042, 12, 24, Math.PI), this.mats.darkTimberMat);
      subArchR.position.set(0.71, 2.02, 0);
      subArchR.castShadow = true;
      traceryGroup.add(oculus, subArchL, subArchR);

      // 5. Heavy Midnight-Indigo Velvet Window Curtains, Brass Rod & Gold Tassel Tiebacks
      const curtainRod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 6.9, 20), this.mats.brassAccentMat);
      curtainRod.rotation.z = Math.PI / 2;
      curtainRod.position.set(0, 3.62, -7.86);
      curtainRod.castShadow = true;
      archGroup.add(curtainRod);

      [-3.50, 3.50].forEach((fx) => {
        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14), this.mats.brassAccentMat);
        finial.position.set(fx, 3.62, -7.86);
        archGroup.add(finial);
      });

      [-1, 1].forEach((side) => {
        const drapeGeom = new THREE.CylinderGeometry(0.38, 0.52, 3.25, 28, 18, false);
        const dPos = drapeGeom.attributes.position;
        for (let i = 0; i < dPos.count; i++) {
          let x = dPos.getX(i);
          const y = dPos.getY(i); // -1.625 .. +1.625
          let z = dPos.getZ(i);
          const t = (y + 1.625) / 3.25; // 0 bottom -> 1 top
          const ang = Math.atan2(z, x);
          // Pleated folds + cinched tieback waist around t = 0.36
          const cinch = 1.0 - 0.42 * Math.exp(-Math.pow((t - 0.36) * 4.5, 2));
          const pleat = 1.0 + Math.sin(ang * 7.0) * 0.16;
          // Sweep outer edge slightly outward above/below the tieback
          const sweepX = -side * Math.sin(t * Math.PI) * 0.24;
          x = x * cinch * pleat + sweepX;
          z = z * 0.52 * cinch * pleat;
          dPos.setXYZ(i, x, y, z);
        }
        drapeGeom.computeVertexNormals();
        const drape = new THREE.Mesh(drapeGeom, this.mats.windowCurtainMat);
        drape.position.set(side * 2.92, 1.98, -7.88);
        drape.castShadow = true;
        drape.receiveShadow = true;
        archGroup.add(drape);

        // Golden tieback cord & tassel
        const tie = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 12, 22), this.mats.goldTreasureMat);
        tie.rotation.x = Math.PI / 2;
        tie.scale.set(1.0, 0.65, 1.0);
        tie.position.set(side * 2.74, 1.52, -7.86);
        const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.24, 16), this.mats.goldTreasureMat);
        tassel.position.set(side * 2.54, 1.36, -7.76);
        archGroup.add(tie, tassel);
      });

      // 6. Exterior Night Sky World Aligned to Camera-Through-Window View Frustum (z = -17.5 .. -27.0)
      this._buildWindowExteriorWorld(archGroup);

      // 7. Left Back Wall: Stone Fireplace Hearth with Glowing Embers, Copper Kettle & Pleated Royal Tapestry
      this._buildLeftHearthAndTapestry(archGroup);

      // 8. Right Back Wall: 2-Tier Oak Shelf (y = 2.45 & y = 1.25) with Varied Book Clusters, Jars & Brass Ewer
      this._buildRightTwoTierBookshelf(archGroup);

      // 9. Gossamer Diagonal Moonlight Shafts & Floating Moonlit Dust Sparkles
      this._buildMoonlightShaftsAndDust(archGroup);
    }

    _buildWindowExteriorWorld(parent) {
      // A. High-res Curved Nocturnal Sky Backdrop (z = -27.0, fog: false)
      const skyCanvas = document.createElement('canvas');
      skyCanvas.width = 1024;
      skyCanvas.height = 512;
      const sCtx = skyCanvas.getContext('2d');

      const skyGrad = sCtx.createLinearGradient(0, 0, 0, 512);
      skyGrad.addColorStop(0.0, oklchCss(0.07, 0.045, 266));  // Deep midnight zenith
      skyGrad.addColorStop(0.38, oklchCss(0.14, 0.068, 258)); // Rich royal night blue
      skyGrad.addColorStop(0.68, oklchCss(0.21, 0.072, 252)); // Moonlit sapphire horizon band
      skyGrad.addColorStop(1.0, oklchCss(0.27, 0.058, 276));  // Indigo-violet mist behind castle ridge
      sCtx.fillStyle = skyGrad;
      sCtx.fillRect(0, 0, 1024, 512);

      // Soft atmospheric moon-glow radial wash around upper-right quadrant
      const moonWash = sCtx.createRadialGradient(445, 215, 12, 445, 215, 340);
      moonWash.addColorStop(0.0, 'rgba(180, 215, 255, 0.28)');
      moonWash.addColorStop(0.45, 'rgba(120, 165, 240, 0.10)');
      moonWash.addColorStop(1.0, 'rgba(30, 45, 90, 0.0)');
      sCtx.fillStyle = moonWash;
      sCtx.fillRect(0, 0, 1024, 512);

      const skyTex = new THREE.CanvasTexture(skyCanvas);
      if (THREE.sRGBEncoding) skyTex.encoding = THREE.sRGBEncoding;

      const skyBackdropGeom = new THREE.PlaneGeometry(34, 15, 24, 8);
      // Slight concave curve around the window sightline
      const sbPos = skyBackdropGeom.attributes.position;
      for (let i = 0; i < sbPos.count; i++) {
        const x = sbPos.getX(i);
        sbPos.setZ(i, (x * x) * 0.018);
      }
      skyBackdropGeom.computeVertexNormals();
      const skyBackdrop = new THREE.Mesh(
        skyBackdropGeom,
        new THREE.MeshBasicMaterial({ map: skyTex, fog: false })
      );
      skyBackdrop.position.set(0, 0.6, -27.2);
      parent.add(skyBackdrop);

      // Also keep an enclosing dark midnight skyDome for wide camera angles
      const skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(56, 28, 20),
        new THREE.MeshBasicMaterial({ color: oklchHex(0.08, 0.04, 266), side: THREE.BackSide, fog: false })
      );
      parent.add(skyDome);

      // B. 96 Crisp Twinkling 3D Stars directly inside the Gothic Window Sight Frustum (z = -26.2)
      const starGeom = new THREE.OctahedronGeometry(0.062, 0);
      const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
      this.starsInst = new THREE.InstancedMesh(starGeom, starMat, 96);
      const dummy = new THREE.Object3D();
      const sColor = new THREE.Color();
      this.starSeeds = [];

      for (let i = 0; i < 96; i++) {
        // Pseudo-random Halton/prime scatter across x ∈ [-7.6, +7.6], y ∈ [-1.6, +3.9]
        const fx = ((i * 73 + 19) % 97) / 97;
        const fy = ((i * 41 + 11) % 89) / 89;
        const sx = (fx - 0.5) * 15.2;
        const sy = -1.5 + fy * 5.4;
        const sz = -26.2 + (i % 5) * 0.08;
        const baseScale = (i % 9 === 0) ? 1.55 : ((i % 3 === 0) ? 1.08 : 0.68);

        this.starSeeds.push({ x: sx, y: sy, z: sz, baseScale, phase: i * 1.37, speed: 1.4 + (i % 5) * 0.45 });

        dummy.position.set(sx, sy, sz);
        dummy.scale.setScalar(baseScale);
        dummy.updateMatrix();
        this.starsInst.setMatrixAt(i, dummy.matrix);

        // Varied realistic star color temperatures: blue-white, pure white, warm pale gold
        if (i % 4 === 0) sColor.setHex(oklchHex(0.92, 0.055, 240));
        else if (i % 4 === 1) sColor.setHex(oklchHex(0.94, 0.055, 85));
        else sColor.setHex(0xf6f9ff);
        this.starsInst.setColorAt(i, sColor);
      }
      this.starsInst.instanceMatrix.needsUpdate = true;
      if (this.starsInst.instanceColor) this.starsInst.instanceColor.needsUpdate = true;
      parent.add(this.starsInst);

      // C. Cratered Luminous Moon & Multi-Stage Atmospheric Lunar Halo at (1.35, 1.12, -24.5)
      // Projects cleanly through upper-right Gothic lancet pane in Stages 1, 2, 3, and Wide Mode!
      const moonCanvas = document.createElement('canvas');
      moonCanvas.width = 256;
      moonCanvas.height = 256;
      const mCtx = moonCanvas.getContext('2d');
      mCtx.fillStyle = oklchCss(0.95, 0.038, 88);
      mCtx.fillRect(0, 0, 256, 256);
      // Soft lunar maria (seas) & subtle crater shading
      const maria = [
        [95, 92, 48, 'rgba(182, 198, 224, 0.36)'],
        [152, 118, 38, 'rgba(176, 194, 220, 0.32)'],
        [118, 156, 32, 'rgba(188, 202, 226, 0.28)'],
        [72, 148, 22, 'rgba(175, 192, 218, 0.25)'],
        [176, 78, 24, 'rgba(185, 198, 222, 0.24)']
      ];
      maria.forEach(([mx, my, mr, col]) => {
        const g = mCtx.createRadialGradient(mx, my, 2, mx, my, mr);
        g.addColorStop(0.0, col);
        g.addColorStop(1.0, 'rgba(245, 242, 230, 0.0)');
        mCtx.fillStyle = g;
        mCtx.beginPath();
        mCtx.arc(mx, my, mr, 0, Math.PI * 2);
        mCtx.fill();
      });
      const moonTex = new THREE.CanvasTexture(moonCanvas);
      if (THREE.sRGBEncoding) moonTex.encoding = THREE.sRGBEncoding;

      const moonMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.84, 32, 24),
        new THREE.MeshBasicMaterial({ map: moonTex, fog: false })
      );
      moonMesh.position.set(-1.32, 0.88, -24.5);
      moonMesh.rotation.y = -0.45;
      parent.add(moonMesh);

      // Multi-stage atmospheric lunar corona halo
      const haloCanvas = document.createElement('canvas');
      haloCanvas.width = 512;
      haloCanvas.height = 512;
      const hCtx = haloCanvas.getContext('2d');
      const hGrad = hCtx.createRadialGradient(256, 256, 24, 256, 256, 252);
      hGrad.addColorStop(0.0, 'rgba(255, 248, 226, 0.65)');
      hGrad.addColorStop(0.18, 'rgba(220, 236, 255, 0.36)');
      hGrad.addColorStop(0.45, 'rgba(132, 178, 248, 0.16)');
      hGrad.addColorStop(0.75, 'rgba(84, 125, 210, 0.05)');
      hGrad.addColorStop(1.0, 'rgba(30, 50, 110, 0.0)');
      hCtx.fillStyle = hGrad;
      hCtx.fillRect(0, 0, 512, 512);
      const haloTex = new THREE.CanvasTexture(haloCanvas);

      const moonHalo = new THREE.Mesh(
        new THREE.PlaneGeometry(8.8, 8.8),
        new THREE.MeshBasicMaterial({
          map: haloTex,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          fog: false
        })
      );
      moonHalo.position.set(-1.32, 0.88, -24.8);
      parent.add(moonHalo);

      // D. Drifting Silver-Rimmed Nocturnal Clouds (z = -22.5)
      const cloudCanvas = document.createElement('canvas');
      cloudCanvas.width = 512;
      cloudCanvas.height = 192;
      const cCtx = cloudCanvas.getContext('2d');
      const puffs = [
        [115, 118, 72], [185, 96, 86], [268, 88, 92], [352, 104, 78], [412, 122, 58]
      ];
      // Silver-blue moonlit upper rim
      puffs.forEach(([cx, cy, cr]) => {
        const gRim = cCtx.createRadialGradient(cx, cy - 12, cr * 0.15, cx, cy - 8, cr);
        gRim.addColorStop(0.0, 'rgba(195, 222, 255, 0.55)');
        gRim.addColorStop(0.65, 'rgba(110, 145, 205, 0.24)');
        gRim.addColorStop(1.0, 'rgba(30, 42, 78, 0.0)');
        cCtx.fillStyle = gRim;
        cCtx.beginPath();
        cCtx.arc(cx, cy - 8, cr, 0, Math.PI * 2);
        cCtx.fill();
      });
      // Deep midnight cloud belly
      puffs.forEach(([cx, cy, cr]) => {
        const gBody = cCtx.createRadialGradient(cx, cy + 12, cr * 0.1, cx, cy + 10, cr * 0.94);
        gBody.addColorStop(0.0, 'rgba(20, 28, 54, 0.82)');
        gBody.addColorStop(0.68, 'rgba(26, 36, 68, 0.45)');
        gBody.addColorStop(1.0, 'rgba(26, 36, 68, 0.0)');
        cCtx.fillStyle = gBody;
        cCtx.beginPath();
        cCtx.arc(cx, cy + 10, cr * 0.94, 0, Math.PI * 2);
        cCtx.fill();
      });
      const cloudTex = new THREE.CanvasTexture(cloudCanvas);
      if (THREE.sRGBEncoding) cloudTex.encoding = THREE.sRGBEncoding;

      const cloudConfigs = [
        { x: -2.1, y: -0.08, z: -22.4, w: 5.6, h: 1.5, speed: 0.11, op: 0.54 },
        { x: 2.4, y: 0.12, z: -22.8, w: 5.4, h: 1.5, speed: 0.08, op: 0.48 },
        { x: 0.8, y: 1.45, z: -23.2, w: 4.6, h: 1.3, speed: 0.06, op: 0.36 }
      ];
      this.nightClouds = cloudConfigs.map((cc) => {
        const mesh = new THREE.Mesh(
          new THREE.PlaneGeometry(cc.w, cc.h),
          new THREE.MeshBasicMaterial({
            map: cloudTex,
            transparent: true,
            opacity: cc.op,
            depthWrite: false,
            fog: false
          })
        );
        mesh.position.set(cc.x, cc.y, cc.z);
        parent.add(mesh);
        return { mesh, baseX: cc.x, speed: cc.speed };
      });

      // E. Distant Moonlit Castle Spires, Battlements & Pine Ridge Silhouette (z = -17.5, y = -3.2 .. +0.85)
      const ridgeGroup = new THREE.Group();
      ridgeGroup.position.set(0, 0, -17.5);
      parent.add(ridgeGroup);

      const silhouetteMat = new THREE.MeshBasicMaterial({
        color: oklchHex(0.14, 0.045, 264),
        fog: false
      });
      const moonEdgeMat = new THREE.MeshBasicMaterial({
        color: oklchHex(0.24, 0.065, 254),
        fog: false
      });

      // Rolling mountain ridge backdrop
      const hillShape = new THREE.Shape();
      hillShape.moveTo(-12.0, -4.2);
      hillShape.lineTo(12.0, -4.2);
      hillShape.lineTo(12.0, -0.55);
      hillShape.quadraticCurveTo(7.0, 0.05, 3.2, -0.62);
      hillShape.quadraticCurveTo(-0.5, -1.05, -3.6, -0.38);
      hillShape.quadraticCurveTo(-7.2, 0.15, -12.0, -0.65);
      hillShape.closePath();
      const hillMesh = new THREE.Mesh(new THREE.ShapeGeometry(hillShape), silhouetteMat);
      ridgeGroup.add(hillMesh);

      // Distant storybook castle keep & 3 conical spires visible in lower half of Gothic window
      const towerSpecs = [
        { x: -2.05, baseY: -1.65, w: 0.82, h: 1.48, roofH: 0.92 },
        { x: -1.18, baseY: -1.80, w: 1.15, h: 1.22, roofH: 0.65 },
        { x: -0.25, baseY: -1.75, w: 0.72, h: 1.65, roofH: 0.96 },
        { x: 2.15, baseY: -1.85, w: 0.76, h: 1.38, roofH: 0.84 }
      ];
      const warmWinMat = new THREE.MeshBasicMaterial({ color: 0xffcf78, fog: false });

      towerSpecs.forEach((ts, idx) => {
        const towerBody = new THREE.Mesh(new THREE.CylinderGeometry(ts.w * 0.5, ts.w * 0.54, ts.h, 16), idx % 2 === 0 ? moonEdgeMat : silhouetteMat);
        towerBody.position.set(ts.x, ts.baseY + ts.h * 0.5, 0.1 + idx * 0.05);
        const spireRoof = new THREE.Mesh(new THREE.ConeGeometry(ts.w * 0.64, ts.roofH, 16), silhouetteMat);
        spireRoof.position.set(ts.x, ts.baseY + ts.h + ts.roofH * 0.5, 0.1 + idx * 0.05);
        ridgeGroup.add(towerBody, spireRoof);

        // Tiny warm glowing castle tower window!
        const litWin = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.19), warmWinMat);
        litWin.position.set(ts.x + (idx % 2 === 0 ? -0.06 : 0.06), ts.baseY + ts.h * 0.66, 0.58);
        ridgeGroup.add(litWin);
      });

      // Pine tree silhouettes along ridge flanks
      for (let p = 0; p < 14; p++) {
        const px = -4.6 + p * 0.72 + (p % 3) * 0.14;
        if (Math.abs(px + 1.1) < 1.35) continue; // keep castle keep silhouette clean
        const py = -1.25 + Math.sin(p * 1.9) * 0.24;
        const ph = 0.75 + (p % 4) * 0.18;
        const pine = new THREE.Mesh(new THREE.ConeGeometry(0.28 + (p % 3) * 0.05, ph, 10), silhouetteMat);
        pine.position.set(px, py + ph * 0.5, 0.05);
        ridgeGroup.add(pine);
      }
    }

    _buildLeftHearthAndTapestry(parent) {
      // Stone Fireplace Mantlepiece on left back wall (x = -6.05, z = -8.05) — grounds warm left key light!
      const hearthGroup = new THREE.Group();
      hearthGroup.position.set(-6.05, 0, -8.02);
      parent.add(hearthGroup);

      const leftPier = new THREE.Mesh(createRoundedBoxGeometry(0.68, 4.6, 0.95, 0.07, 4), this.mats.carvedStoneMat);
      leftPier.position.set(-1.12, -0.5, 0);
      leftPier.castShadow = leftPier.receiveShadow = true;

      const rightPier = new THREE.Mesh(createRoundedBoxGeometry(0.68, 4.6, 0.95, 0.07, 4), this.mats.carvedStoneMat);
      rightPier.position.set(1.12, -0.5, 0);
      rightPier.castShadow = rightPier.receiveShadow = true;

      const lintel = new THREE.Mesh(createRoundedBoxGeometry(3.15, 0.58, 1.08, 0.08, 4), this.mats.carvedStoneMat);
      lintel.position.set(0, 1.92, 0.04);
      lintel.castShadow = lintel.receiveShadow = true;

      const mantleShelf = new THREE.Mesh(createRoundedBoxGeometry(3.42, 0.20, 1.24, 0.05, 4), this.mats.darkTimberMat);
      mantleShelf.position.set(0, 2.28, 0.08);
      mantleShelf.castShadow = mantleShelf.receiveShadow = true;

      // Dark firebox recess + glowing ember bed + copper kettle on mantle/hearth
      const firebox = new THREE.Mesh(
        new THREE.PlaneGeometry(1.75, 3.6),
        new THREE.MeshBasicMaterial({ color: 0x09050a })
      );
      firebox.position.set(0, -0.1, -0.35);

      this.hearthEmberGlow = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 18, 14),
        new THREE.MeshBasicMaterial({ color: 0xff6b24 })
      );
      this.hearthEmberGlow.scale.set(1.4, 0.45, 0.7);
      this.hearthEmberGlow.position.set(0, -1.15, -0.10);

      // Hammered Copper Pot / Kettle sitting on the mantle shelf (y = 2.38, clearly visible in upper-left!)
      const kettlePts = [
        new THREE.Vector2(0.005, 0.0),
        new THREE.Vector2(0.28, 0.0),
        new THREE.Vector2(0.38, 0.22),
        new THREE.Vector2(0.30, 0.44),
        new THREE.Vector2(0.22, 0.50),
        new THREE.Vector2(0.26, 0.55),
        new THREE.Vector2(0.005, 0.52)
      ];
      const copperPot = new THREE.Mesh(new THREE.LatheGeometry(kettlePts, 24), this.mats.copperPotMat);
      copperPot.position.set(0.62, 2.38, 0.14);
      copperPot.castShadow = true;

      hearthGroup.add(leftPier, rightPier, lintel, mantleShelf, firebox, this.hearthEmberGlow, copperPot);

      // Pleated Royal Tapestry Banner beside the Gothic window at y = 3.20 (fully visible inside viewport!)
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 2.15, 20), this.mats.brassAccentMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(-3.92, 3.20, -7.85);
      rod.castShadow = true;
      parent.add(rod);

      this.tapestryCloth = new VerletCloth({
        cols: 12,
        rows: 16,
        width: 1.72,
        height: 2.55,
        pleatAmp: 0.052,
        pleatFreq: 5.0,
        iterations: 4,
        material: this.mats.royalTapestryMat,
        pinPredicate: (c, r) => r === 0
      });
      this.tapestryCloth.mesh.position.set(-3.92, 3.16, -7.80);
      parent.add(this.tapestryCloth.mesh);
      this.verletCloths.push(this.tapestryCloth);
    }

    _buildRightTwoTierBookshelf(parent) {
      // Right Back Wall 2-Tier Oak Shelf at y = 2.45 (upper) and y = 1.25 (lower) — ZERO floating books!
      const shelfX = 5.15;
      const shelfZ = -7.88;
      const shelfW = 3.45;

      [2.45, 1.25].forEach((sy) => {
        const board = new THREE.Mesh(createRoundedBoxGeometry(shelfW, 0.15, 0.86, 0.035, 4), this.mats.darkTimberMat);
        board.position.set(shelfX, sy - 0.075, shelfZ);
        board.castShadow = true;
        board.receiveShadow = true;
        parent.add(board);

        // Two carved wooden corbel brackets supporting each shelf board
        [-1.25, 1.25].forEach((bx) => {
          const bracket = new THREE.Mesh(createRoundedBoxGeometry(0.16, 0.42, 0.68, 0.03, 3), this.mats.darkTimberMat);
          bracket.position.set(shelfX + bx, sy - 0.34, shelfZ - 0.06);
          bracket.castShadow = true;
          parent.add(bracket);
        });
      });

      // Varied Book Clusters (upright uneven books + leaning tomes + horizontal stacked books — no uniform grid!)
      const bookEntries = [
        // Upper shelf (resting strictly on y = 2.45)
        { x: 3.72, y: 2.45, w: 0.15, h: 0.68, d: 0.54, tilt: 0.0, hue: 18, L: 0.46 },
        { x: 3.89, y: 2.45, w: 0.18, h: 0.78, d: 0.58, tilt: 0.0, hue: 245, L: 0.42 },
        { x: 4.08, y: 2.45, w: 0.13, h: 0.62, d: 0.52, tilt: 0.0, hue: 145, L: 0.44 },
        { x: 4.28, y: 2.45, w: 0.16, h: 0.72, d: 0.56, tilt: 0.18, hue: 55, L: 0.52 },
        // Horizontal 2-book stack on upper shelf right side
        { x: 5.95, y: 2.45, w: 0.66, h: 0.15, d: 0.52, tilt: 0.0, hue: 32, L: 0.44, horiz: true },
        { x: 5.93, y: 2.60, w: 0.58, h: 0.13, d: 0.48, tilt: 0.0, hue: 270, L: 0.48, horiz: true },
        // Lower shelf (resting strictly on y = 1.25)
        { x: 4.45, y: 1.25, w: 0.19, h: 0.82, d: 0.58, tilt: -0.14, hue: 14, L: 0.48 },
        { x: 4.66, y: 1.25, w: 0.14, h: 0.70, d: 0.54, tilt: 0.0, hue: 82, L: 0.54 },
        { x: 4.83, y: 1.25, w: 0.21, h: 0.86, d: 0.60, tilt: 0.0, hue: 215, L: 0.40 },
        { x: 5.04, y: 1.25, w: 0.15, h: 0.66, d: 0.52, tilt: 0.0, hue: 345, L: 0.46 },
        { x: 5.21, y: 1.25, w: 0.17, h: 0.76, d: 0.56, tilt: 0.12, hue: 160, L: 0.44 },
        { x: 6.22, y: 1.25, w: 0.18, h: 0.74, d: 0.55, tilt: 0.0, hue: 42, L: 0.50 },
        { x: 6.41, y: 1.25, w: 0.15, h: 0.68, d: 0.53, tilt: 0.0, hue: 255, L: 0.44 },
        { x: 6.58, y: 1.25, w: 0.16, h: 0.79, d: 0.57, tilt: -0.10, hue: 24, L: 0.47 }
      ];

      const unitBookGeom = createRoundedBoxGeometry(1.0, 1.0, 1.0, 0.08, 3);
      const booksInst = new THREE.InstancedMesh(unitBookGeom, this.mats.bookCoverMat, bookEntries.length);
      booksInst.castShadow = true;
      booksInst.receiveShadow = true;
      const dummy = new THREE.Object3D();
      const bColor = new THREE.Color();

      bookEntries.forEach((b, idx) => {
        dummy.position.set(b.x, b.y + b.h * 0.5, shelfZ + (idx % 3 - 1) * 0.03);
        dummy.rotation.set(0, b.horiz ? 0.12 : (idx % 3 - 1) * 0.03, b.tilt);
        dummy.scale.set(b.w, b.h, b.d);
        dummy.updateMatrix();
        booksInst.setMatrixAt(idx, dummy.matrix);
        bColor.setHex(oklchHex(b.L, 0.11, b.hue));
        booksInst.setColorAt(idx, bColor);
      });
      booksInst.instanceMatrix.needsUpdate = true;
      if (booksInst.instanceColor) booksInst.instanceColor.needsUpdate = true;
      parent.add(booksInst);

      // Glazed Porcelain Apothecary Jar & Turned Brass Ewer Pitcher on Upper Shelf (y = 2.45)
      const jarPts = [
        new THREE.Vector2(0.005, 0.0), new THREE.Vector2(0.18, 0.0),
        new THREE.Vector2(0.26, 0.24), new THREE.Vector2(0.19, 0.48),
        new THREE.Vector2(0.22, 0.54), new THREE.Vector2(0.005, 0.58)
      ];
      const porcelainJar = new THREE.Mesh(new THREE.LatheGeometry(jarPts, 24), this.mats.ceramicGlazeMat);
      porcelainJar.position.set(5.05, 2.45, shelfZ + 0.04);
      porcelainJar.castShadow = true;

      const ewerPts = [
        new THREE.Vector2(0.005, 0.0), new THREE.Vector2(0.16, 0.0),
        new THREE.Vector2(0.11, 0.12), new THREE.Vector2(0.24, 0.34),
        new THREE.Vector2(0.10, 0.62), new THREE.Vector2(0.16, 0.74),
        new THREE.Vector2(0.005, 0.72)
      ];
      const brassEwer = new THREE.Mesh(new THREE.LatheGeometry(ewerPts, 24), this.mats.brassAccentMat);
      brassEwer.position.set(6.52, 2.45, shelfZ + 0.02);
      brassEwer.castShadow = true;

      // Emerald Glass Bottle on Lower Shelf (y = 1.25)
      const bottlePts = [
        new THREE.Vector2(0.005, 0.0), new THREE.Vector2(0.18, 0.0),
        new THREE.Vector2(0.20, 0.36), new THREE.Vector2(0.07, 0.52),
        new THREE.Vector2(0.08, 0.68), new THREE.Vector2(0.005, 0.68)
      ];
      const glassBottle = new THREE.Mesh(new THREE.LatheGeometry(bottlePts, 22), this.mats.pepperGlassMat);
      glassBottle.position.set(3.88, 1.25, shelfZ + 0.05);
      glassBottle.castShadow = true;

      parent.add(porcelainJar, brassEwer, glassBottle);
    }

    _buildMoonlightShaftsAndDust(parent) {
      // Soft diagonal moonlight shafts streaming from the Gothic window down-left into the dark room
      const beamCanvas = document.createElement('canvas');
      beamCanvas.width = 128;
      beamCanvas.height = 256;
      const bCtx = beamCanvas.getContext('2d');
      const vGrad = bCtx.createLinearGradient(0, 0, 0, 256);
      vGrad.addColorStop(0.0, 'rgba(170, 210, 255, 0.85)');
      vGrad.addColorStop(0.55, 'rgba(135, 182, 248, 0.32)');
      vGrad.addColorStop(1.0, 'rgba(90, 140, 220, 0.0)');
      bCtx.fillStyle = vGrad;
      bCtx.fillRect(0, 0, 128, 256);
      // Soft horizontal edge feathering
      bCtx.globalCompositeOperation = 'destination-in';
      const hGrad = bCtx.createLinearGradient(0, 0, 128, 0);
      hGrad.addColorStop(0.0, 'rgba(0,0,0,0)');
      hGrad.addColorStop(0.22, 'rgba(0,0,0,1)');
      hGrad.addColorStop(0.78, 'rgba(0,0,0,1)');
      hGrad.addColorStop(1.0, 'rgba(0,0,0,0)');
      bCtx.fillStyle = hGrad;
      bCtx.fillRect(0, 0, 128, 256);
      const beamTex = new THREE.CanvasTexture(beamCanvas);

      const shaftMat = new THREE.MeshBasicMaterial({
        map: beamTex,
        transparent: true,
        opacity: 0.045,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false
      });

      [
        { x: -0.95, y: 1.55, z: -5.4, w: 2.2, len: 6.8 },
        { x: 0.55, y: 1.65, z: -5.2, w: 2.4, len: 7.0 }
      ].forEach((sc) => {
        const shaft = new THREE.Mesh(new THREE.PlaneGeometry(sc.w, sc.len), shaftMat);
        shaft.position.set(sc.x, sc.y, sc.z);
        shaft.rotation.set(1.12, -0.18, 0.24);
        parent.add(shaft);
      });

      // InstancedMesh Floating Moonlit Dust Sparkles drifting inside the moonlight shafts (44 instances)
      const moteGeom = new THREE.SphereGeometry(0.032, 10, 8);
      const moteMat = new THREE.MeshBasicMaterial({
        color: oklchHex(0.88, 0.05, 235),
        transparent: true,
        opacity: 0.62,
        depthWrite: false
      });
      this.dustInst = new THREE.InstancedMesh(moteGeom, moteMat, 44);
      this.dustSeeds = [];
      for (let i = 0; i < 44; i++) {
        this.dustSeeds.push({
          x: -2.6 + ((i * 0.67) % 5.4),
          y: 0.35 + ((i * 0.23) % 3.1),
          z: -6.8 + ((i * 0.41) % 7.2),
          speed: 0.35 + (i % 5) * 0.12,
          phase: i * 0.9
        });
      }
      parent.add(this.dustInst);
    }

    _buildCozyBurrow() {
      this.burrowGroup = new THREE.Group();
      this.burrowGroup.position.set(-3.25, 0, 1.45);
      this.burrowGroup.rotation.y = 0.48;
      this.scene.add(this.burrowGroup);

      this.burrowGroup.add(createContactShadow(1.35, 1.25, 0.80, 0.005));

      const archShape = new THREE.Shape();
      archShape.moveTo(-1.15, 0);
      archShape.lineTo(1.15, 0);
      archShape.lineTo(1.15, 1.55);
      archShape.quadraticCurveTo(0, 2.05, -1.15, 1.55);
      archShape.lineTo(-1.15, 0);

      const holePath = new THREE.Path();
      holePath.moveTo(-0.68, 0.02);
      holePath.lineTo(0.68, 0.02);
      holePath.lineTo(0.68, 0.82);
      holePath.absarc(0, 0.82, 0.68, 0, Math.PI, false);
      holePath.lineTo(-0.68, 0.02);
      archShape.holes.push(holePath);

      const archGeom = new THREE.ExtrudeGeometry(archShape, {
        depth: 0.26,
        bevelEnabled: true,
        bevelSegments: 4,
        bevelSize: 0.04,
        bevelThickness: 0.04,
        curveSegments: 28
      });
      archGeom.translate(0, 0, -0.55);
      applyBoxUVs(archGeom, 2.2);
      const archMesh = new THREE.Mesh(archGeom, this.mats.darkTimberMat);
      archMesh.castShadow = true;
      archMesh.receiveShadow = true;
      this.burrowGroup.add(archMesh);

      const nestPts = [
        new THREE.Vector2(0.005, 0.0),
        new THREE.Vector2(0.95, 0.0),
        new THREE.Vector2(1.08, 0.24),
        new THREE.Vector2(0.96, 0.28),
        new THREE.Vector2(0.82, 0.08),
        new THREE.Vector2(0.005, 0.06)
      ];
      const nestBowl = new THREE.Mesh(new THREE.LatheGeometry(nestPts, 32), this.mats.burrowHayMat);
      nestBowl.position.set(0, 0.01, 0.12);
      nestBowl.castShadow = true;
      nestBowl.receiveShadow = true;
      this.burrowGroup.add(nestBowl);

      const strawGeom = new THREE.CylinderGeometry(0.018, 0.018, 0.46, 12);
      strawGeom.rotateZ(Math.PI / 2);
      const hayInst = new THREE.InstancedMesh(strawGeom, this.mats.burrowHayMat, 64);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < 64; i++) {
        const ang = (i / 64) * Math.PI * 2;
        const rad = 0.65 + (i % 4) * 0.09;
        dummy.position.set(Math.cos(ang) * rad, 0.15 + (i % 3) * 0.04, 0.12 + Math.sin(ang) * rad);
        dummy.rotation.set((i % 5 - 2) * 0.08, -ang + 0.3, (i % 3 - 1) * 0.14);
        dummy.updateMatrix();
        hayInst.setMatrixAt(i, dummy.matrix);
      }
      hayInst.instanceMatrix.needsUpdate = true;
      this.burrowGroup.add(hayInst);

      this.burrowPileRoot = new THREE.Group();
      this.burrowPileRoot.position.set(0, 0.08, 0.12);
      this.burrowGroup.add(this.burrowPileRoot);
    }

    _buildGiantActor() {
      this.giantRoot = new THREE.Group();
      this.scene.add(this.giantRoot);

      // 1. Broad 5.6m Shoulders, Breathing Ribcage/Belly, Open-Collar Nightshirt & Green Velvet Waistcoat Lapels
      this.giantTorsoGroup = new THREE.Group();
      this.giantRoot.add(this.giantTorsoGroup);

      const bellyPts = [
        new THREE.Vector2(0.01, -2.2),
        new THREE.Vector2(2.35, -2.05),
        new THREE.Vector2(2.82, -0.85),
        new THREE.Vector2(2.74, 0.42),
        new THREE.Vector2(2.42, 1.38),
        new THREE.Vector2(1.45, 1.88),
        new THREE.Vector2(0.68, 2.02),
        new THREE.Vector2(0.01, 2.04)
      ];
      const torsoGeom = new THREE.LatheGeometry(bellyPts, 40);
      // Broaden upper shoulder girdle to full 5.6m span (x = ±2.80m) while keeping natural chest depth!
      const tPos = torsoGeom.attributes.position;
      for (let i = 0; i < tPos.count; i++) {
        const x = tPos.getX(i);
        const y = tPos.getY(i);
        const z = tPos.getZ(i);
        const shoulderBand = smoothstep(0.2, 1.75, y);
        const sx = 1.06 + shoulderBand * 0.16;
        const sz = 0.88 - shoulderBand * 0.06;
        tPos.setXYZ(i, x * sx, y, z * sz);
      }
      torsoGeom.computeVertexNormals();
      const torsoShirt = new THREE.Mesh(torsoGeom, this.mats.giantShirtMat);
      torsoShirt.castShadow = true;
      torsoShirt.receiveShadow = true;
      this.giantTorsoGroup.add(torsoShirt);

      // Sculpted rounded deltoid shoulder domes extending to x = ±2.78m
      [-1, 1].forEach((dir) => {
        const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.92, 28, 22), this.mats.giantShirtMat);
        deltoid.scale.set(1.08, 0.88, 0.86);
        deltoid.position.set(dir * 2.18, 1.24, 0.08);
        deltoid.castShadow = true;
        deltoid.receiveShadow = true;
        this.giantTorsoGroup.add(deltoid);

        // Tailored velvet waistcoat shoulder cap & seam welt
        const vestShoulder = new THREE.Mesh(
          new THREE.SphereGeometry(0.86, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
          this.mats.giantWaistcoatMat
        );
        vestShoulder.position.set(dir * 1.62, 1.48, 0.12);
        vestShoulder.rotation.z = -dir * 0.42;
        vestShoulder.castShadow = true;
        this.giantTorsoGroup.add(vestShoulder);
      });

      // Green Velvet Waistcoat wrapping torso with V-front opening + folded waistcoat lapels
      const vestPts = [
        new THREE.Vector2(0.01, -2.05),
        new THREE.Vector2(2.40, -1.92),
        new THREE.Vector2(2.88, -0.82),
        new THREE.Vector2(2.80, 0.42),
        new THREE.Vector2(2.46, 1.36),
        new THREE.Vector2(1.42, 1.84)
      ];
      const vestMesh = new THREE.Mesh(
        new THREE.LatheGeometry(vestPts, 48, 0.32, Math.PI * 2 - 0.64), // phi=0 is +Z in Three.js; opens V-gap cleanly down front (+Z)!
        this.mats.giantWaistcoatMat
      );
      vestMesh.scale.set(1.08, 1.0, 0.89);
      vestMesh.castShadow = true;
      vestMesh.receiveShadow = true;
      this.giantTorsoGroup.add(vestMesh);

      // Tailored Velvet Waistcoat Lapels framing the open white nightshirt placket
      [-1, 1].forEach((dir) => {
        const lapel = new THREE.Mesh(createRoundedBoxGeometry(0.46, 1.42, 0.14, 0.05, 4), this.mats.giantWaistcoatMat);
        lapel.position.set(dir * 0.82, 1.18, 1.64);
        lapel.rotation.set(-0.42, dir * 0.34, dir * 0.32);
        lapel.castShadow = true;
        this.giantTorsoGroup.add(lapel);
      });

      // Open-Collar White Linen Nightshirt: Warm Neck/Collarbone Skin V-neck + Folded Collar Wings + Placket Buttons
      const chestSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.78, 0.85, 24), this.mats.giantSkinMat);
      chestSkin.position.set(0, 1.92, 0.34);
      chestSkin.rotation.x = 0.28;
      chestSkin.receiveShadow = true;
      this.giantTorsoGroup.add(chestSkin);

      [-1, 1].forEach((dir) => {
        const collarWing = new THREE.Mesh(createRoundedBoxGeometry(0.78, 0.32, 0.44, 0.07, 4), this.mats.giantShirtMat);
        collarWing.position.set(dir * 0.72, 1.88, 0.78);
        collarWing.rotation.set(0.38, dir * 0.42, -dir * 0.36);
        collarWing.castShadow = true;
        collarWing.receiveShadow = true;
        this.giantTorsoGroup.add(collarWing);
      });

      // Nightshirt placket buttons & Waistcoat brass buttons
      for (let s = 0; s < 2; s++) {
        const shirtBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 18), this.mats.darkTimberMat);
        shirtBtn.rotation.x = Math.PI * 0.38;
        shirtBtn.position.set(0, 1.18 + s * 0.34, 1.92 - s * 0.22);
        this.giantTorsoGroup.add(shirtBtn);
      }
      for (let b = 0; b < 3; b++) {
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 24), this.mats.brassAccentMat);
        btn.rotation.x = Math.PI / 2;
        btn.position.set(0.48, -0.65 + b * 0.62, 2.38 - b * 0.16);
        btn.castShadow = true;
        this.giantTorsoGroup.add(btn);
      }

      // Thick Organic Neck Column connecting chest to sculpted head
      const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.78, 1.08, 32), this.mats.giantSkinMat);
      neckMesh.position.set(0, 2.18, 0.22);
      neckMesh.rotation.x = 0.10;
      neckMesh.castShadow = true;
      neckMesh.receiveShadow = true;
      this.giantTorsoGroup.add(neckMesh);

      // Shoulder anchors used to span seamless upper-arm sleeves to the world-grounded 5-fingered forearms!
      this.leftShoulderAnchor = new THREE.Object3D();
      this.leftShoulderAnchor.position.set(-2.32, 1.26, 0.18);
      this.rightShoulderAnchor = new THREE.Object3D();
      this.rightShoulderAnchor.position.set(2.32, 1.26, 0.18);
      this.giantTorsoGroup.add(this.leftShoulderAnchor, this.rightShoulderAnchor);

      // 2. World-Grounded 5-Fingered Giant Forearms & Hands + Articulated Upper-Arm Sleeve Bridges
      this.giantLeftArm = PropBuilders.createGiantForearmAndHand(this.mats, -1);
      this.giantRightArm = PropBuilders.createGiantForearmAndHand(this.mats, 1);
      this.giantLeftArmBasePos = new THREE.Vector3();
      this.giantRightArmBasePos = new THREE.Vector3();
      this.giantRightArmBaseRot = new THREE.Euler();
      this.scene.add(this.giantLeftArm, this.giantRightArm);

      const makeUpperSleeveBridge = () => {
        const g = new THREE.Group();
        const cylGeom = new THREE.CylinderGeometry(0.54, 0.66, 1.0, 24);
        const cyl = new THREE.Mesh(cylGeom, this.mats.giantShirtMat);
        cyl.castShadow = true;
        cyl.receiveShadow = true;
        const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.54, 22, 18), this.mats.giantShirtMat);
        elbowJoint.position.y = -0.48;
        elbowJoint.castShadow = true;
        g.add(cyl, elbowJoint);
        g.userData.cyl = cyl;
        g.userData.elbowJoint = elbowJoint;
        return g;
      };
      this.leftUpperSleeve = makeUpperSleeveBridge();
      this.rightUpperSleeve = makeUpperSleeveBridge();
      this.scene.add(this.leftUpperSleeve, this.rightUpperSleeve);

      // 3. Unified Organically Sculpted Giant Head (zero intersecting raw spheres!)
      this.giantHead = new THREE.Group();
      this.giantHead.position.set(0, 2.75, 0.25);
      this.giantRoot.add(this.giantHead);

      const craniumGeom = new THREE.SphereGeometry(1.36, 56, 42);
      const cPos = craniumGeom.attributes.position;
      for (let i = 0; i < cPos.count; i++) {
        const vx = cPos.getX(i);
        const vy = cPos.getY(i);
        const vz = cPos.getZ(i);
        const r = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1.0;
        const nx = vx / r;
        const ny = vy / r;
        const nz = vz / r;

        let sx = vx * 1.06;
        let sy = vy * 1.05;
        let sz = vz * 1.02;

        // A. Subtle temple narrowing so cheekbones & brow read organically
        const temple = Math.exp(-Math.pow((ny - 0.28) * 3.8, 2)) * smoothstep(0.55, 0.95, Math.abs(nx));
        sx *= (1.0 - temple * 0.065);

        // B. Prominent warm brow ridge across front forehead
        if (nz > 0.15) {
          const brow = Math.exp(-Math.pow((ny - 0.36) * 5.8, 2)) * smoothstep(0.2, 0.85, nz) * (1.0 - Math.pow(nx * 0.82, 4));
          sz += brow * 0.13;
          sy += brow * 0.025;
        }

        // C. Gentle recessed eye sockets underneath the brow ridge
        if (nz > 0.35) {
          const eyeDx = Math.abs(nx) - 0.34;
          const eyeDy = ny - 0.23;
          const socket = Math.exp(-(eyeDx * eyeDx * 26.0 + eyeDy * eyeDy * 34.0));
          sz -= socket * 0.095;
        }

        // D. Plump storybook cheeks & jowls flowing seamlessly out of cheekbones into jaw
        if (nz > -0.05) {
          const chDx = Math.abs(nx) - 0.56;
          const chDy = ny + 0.12;
          const cheekLobe = Math.exp(-(chDx * chDx * 7.5 + chDy * chDy * 8.5)) * smoothstep(-0.05, 0.55, nz);
          sx += Math.sign(nx) * cheekLobe * 0.18;
          sz += cheekLobe * 0.17;
          sy -= cheekLobe * 0.03;
        }

        // E. Broad rounded chin & lower jawline
        if (ny < -0.25 && nz > 0.05) {
          const chin = Math.exp(-(nx * nx * 5.5 + Math.pow((ny + 0.62) * 3.4, 2))) * smoothstep(0.05, 0.72, nz);
          sz += chin * 0.14;
          sy -= chin * 0.06;
        }

        cPos.setXYZ(i, sx, sy, sz);
      }
      craniumGeom.computeVertexNormals();
      const cranium = new THREE.Mesh(craniumGeom, this.mats.giantSkinMat);
      cranium.castShadow = true;
      cranium.receiveShadow = true;
      this.giantHead.add(cranium);

      // Conformant Molded Cheek Blush Caps (flush with sculpted cheek contour — never protruding sphere balls!)
      const makeCheekBlushCap = (sideSign) => {
        const capGeom = new THREE.SphereGeometry(0.42, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.42);
        capGeom.rotateX(Math.PI * 0.5);
        capGeom.scale(1.12, 0.88, 0.42);
        const m = new THREE.Mesh(capGeom, this.mats.giantCheekBlushMat);
        m.position.set(sideSign * 0.79, -0.13, 1.07);
        m.rotation.y = sideSign * 0.50;
        m.rotation.x = 0.08;
        return m;
      };
      this.leftCheek = makeCheekBlushCap(-1);
      this.rightCheek = makeCheekBlushCap(1);
      this.giantHead.add(this.leftCheek, this.rightCheek);

      // Sculpted Ears with Rolled Outer Helix Rim, Inner Concha & Plump Earlobe
      this.leftEar = this._createGiantEar(-1);
      this.rightEar = this._createGiantEar(1);
      this.giantHead.add(this.leftEar, this.rightEar);

      // 2-Layer Eyelid Skin Hood + Lash Line + Bushy Multi-Tuft Eyebrows
      this.leftEyeGroup = this._createGiantEye(-0.46);
      this.rightEyeGroup = this._createGiantEye(0.46);
      this.giantHead.add(this.leftEyeGroup.root, this.rightEyeGroup.root);

      // Snoring Mouth with Soft Upper/Lower Lip Cushion
      this.giantMouth = new THREE.Group();
      this.giantMouth.position.set(0, -0.53, 1.18);
      const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.24, 22, 18), this.mats.charcoalDoodleMat);
      mouthCavity.scale.set(1.15, 0.52, 0.45);
      const lipRing = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.065, 14, 24), this.mats.giantNoseBlushMat);
      lipRing.scale.set(1.15, 0.58, 0.55);
      lipRing.position.z = 0.04;
      this.giantMouth.add(mouthCavity, lipRing);
      this.giantHead.add(this.giantMouth);

      // Organically Sculpted Nose (bridge tapering into brow + bulbous rosy tip + left/right nostril wings & dark nostril hollows)
      this.giantNoseGroup = new THREE.Group();
      this.giantNoseGroup.position.set(0, 0.03, 1.30);
      this.giantHead.add(this.giantNoseGroup);

      const noseGeom = new THREE.SphereGeometry(0.40, 36, 28);
      const nPos = noseGeom.attributes.position;
      for (let i = 0; i < nPos.count; i++) {
        let x = nPos.getX(i);
        let y = nPos.getY(i);
        let z = nPos.getZ(i);
        // Taper top (+Y) backward into a smooth nasal bridge connecting to brow!
        const upT = smoothstep(-0.05, 0.38, y);
        x *= (1.08 - upT * 0.48);
        z = z * (1.18 - upT * 0.35) - upT * 0.14;
        y *= 1.12;
        nPos.setXYZ(i, x, y, z);
      }
      noseGeom.computeVertexNormals();
      const noseMesh = new THREE.Mesh(noseGeom, this.mats.giantNoseBlushMat);
      noseMesh.castShadow = true;
      noseMesh.receiveShadow = true;
      this.giantNoseGroup.add(noseMesh);

      // Left & Right Fleshy Nostril Wings (Alar Lobes) + Recessed Nostril Cavities
      [-1, 1].forEach((dir) => {
        const wing = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 16), this.mats.giantNoseBlushMat);
        wing.scale.set(0.95, 0.82, 1.05);
        wing.position.set(dir * 0.27, -0.14, 0.08);
        wing.castShadow = true;

        const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), this.mats.charcoalDoodleMat);
        nostril.scale.set(0.95, 0.48, 1.10);
        nostril.position.set(dir * 0.17, -0.24, 0.16);
        this.giantNoseGroup.add(wing, nostril);
      });

      // Fresnel Thin-Film Snot-Bubble (鼻ちょうちん) anchored right at the Giant's right nostril!
      this.bubbleAnchor = new THREE.Group();
      this.bubbleAnchor.position.set(0.18, -0.20, 0.28);
      this.giantNoseGroup.add(this.bubbleAnchor);

      this.sleepBubble = new VerletBubble({
        baseRadius: 0.90,
        iterations: 4,
        material: this.mats.sleepBubbleMat
      });
      this.bubbleAnchor.add(this.sleepBubble.mesh);

      // Floppy Linen Storybook Nightcap
      const capCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.92, -0.05),
        new THREE.Vector3(0.26, 1.58, -0.26),
        new THREE.Vector3(0.80, 1.94, -0.64),
        new THREE.Vector3(1.20, 1.50, -0.94)
      ]);
      const capTube = new THREE.Mesh(new THREE.TubeGeometry(capCurve, 28, 0.58, 24, false), this.mats.giantNightcapMat);
      const capPos = capTube.geometry.attributes.position;
      for (let i = 0; i < capPos.count; i++) {
        const ring = Math.floor(i / 25) / 28;
        const pt = capCurve.getPointAt(Math.min(1, ring));
        const vx = capPos.getX(i) - pt.x;
        const vy = capPos.getY(i) - pt.y;
        const vz = capPos.getZ(i) - pt.z;
        const taper = 1.38 * (1 - ring * 0.86);
        capPos.setXYZ(i, pt.x + vx * taper, pt.y + vy * taper, pt.z + vz * taper);
      }
      capPos.needsUpdate = true;
      capTube.geometry.computeVertexNormals();
      capTube.castShadow = true;
      this.giantHead.add(capTube);

      const capBrim = new THREE.Mesh(new THREE.TorusGeometry(1.20, 0.17, 20, 36), this.mats.whiteFeatherMat);
      capBrim.rotation.x = Math.PI * 0.44;
      capBrim.position.set(0, 0.86, -0.04);
      capBrim.castShadow = true;
      const capPom = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 20), this.mats.whiteFeatherMat);
      capPom.position.set(1.22, 1.47, -0.96);
      capPom.castShadow = true;
      this.giantHead.add(capBrim, capPom);

      // Giant's Flowing White Beard with Natural Vertical Lock Pleats (`pleatAmp: 0.048`)
      this.beardCloth = new VerletCloth({
        cols: 12,
        rows: 14,
        width: 2.04,
        height: 2.12,
        pleatAmp: 0.052,
        pleatFreq: 6.0,
        iterations: 4,
        localSupportSphere: { x: 0, y: -1.35, z: -0.25, r: 1.52 },
        material: this.mats.giantBeardMat,
        pinPredicate: (c, r) => r === 0,
        shapeOffsetFn: (c, r, u, v, w, h) => {
          const taper = 1.0 - v * 0.34;
          const x = (u - 0.5) * w * taper;
          const archZ = Math.cos((u - 0.5) * Math.PI) * 0.38;
          const y = -v * h * 0.92;
          const z = archZ + v * 0.68;
          return { x, y, z };
        }
      });
      this.beardCloth.mesh.position.set(0, -0.56, 1.08);
      this.giantHead.add(this.beardCloth.mesh);
      this.verletCloths.push(this.beardCloth);

      // Persistent Prank Mark Containers (8 slots across 4 types)
      this.prankMarkMeshes = {};
      PRANK_SLOTS_SPEC.forEach((slot) => {
        const anchor = new THREE.Group();
        anchor.position.set(slot.localOffset[0], slot.localOffset[1], slot.localOffset[2]);
        let markMesh = null;
        if (slot.category === 'cheek_doodle') {
          markMesh = PropBuilders.createCheekSwirlMark(this.mats);
          anchor.rotation.y = slot.localOffset[0] < 0 ? -0.48 : 0.48;
        } else if (slot.category === 'ribbon_deco') {
          markMesh = PropBuilders.createRibbonBow(this.mats, 1.45);
        } else if (slot.id === 'p3_mustache') {
          markMesh = PropBuilders.createCurlyMustacheMark(this.mats);
        } else if (slot.id === 'p3_glasses') {
          markMesh = PropBuilders.createRoundGlassesMark(this.mats);
        } else if (slot.id === 'p3_nose_feather') {
          markMesh = PropBuilders.createWhiteFeather(this.mats);
          markMesh.scale.setScalar(0.95);
          markMesh.rotation.z = 0.5;
        } else if (slot.id === 'p3_head_crown') {
          markMesh = PropBuilders.createPaperCrownProp(this.mats);
          markMesh.scale.setScalar(1.85);
          markMesh.rotation.x = -0.18;
        }
        markMesh.visible = false;
        anchor.add(markMesh);

        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(0.36, 0.035, 16, 28),
          new THREE.MeshBasicMaterial({ color: oklchHex(0.84, 0.16, 88), transparent: true, opacity: 0.78 })
        );
        halo.visible = false;
        anchor.add(halo);

        this.giantHead.add(anchor);
        this.prankMarkMeshes[slot.id] = {
          spec: slot,
          anchor,
          markMesh,
          halo,
          applied: false
        };
      });

      // Ending B Props: Brass Hand-Mirror gripped in Giant's 5-fingered Right Hand & Giant Golden Gift Cheese
      this.handMirror = this._createHandMirror();
      this.handMirror.visible = false;
      this.giantRightArm.add(this.handMirror);

      this.giantGiftCheese = PropBuilders.createCheeseWedge(this.mats, 0);
      this.giantGiftCheese.scale.setScalar(2.5);
      this.giantGiftCheese.visible = false;
      this.scene.add(this.giantGiftCheese);
    }

    _createGiantEar(sideDir) {
      const earGroup = new THREE.Group();
      earGroup.position.set(sideDir * 1.42, 0.04, 0.04);
      earGroup.rotation.y = -sideDir * 0.28;

      // Rolled outer ear helix C-arc
      const helix = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.082, 16, 24, Math.PI * 1.35),
        this.mats.giantSkinMat
      );
      helix.rotation.z = sideDir < 0 ? Math.PI * 0.34 : -Math.PI * 1.34;
      helix.scale.set(0.85, 1.25, 0.85);
      helix.castShadow = true;

      // Inner concha dish
      const concha = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), this.mats.giantCheekBlushMat);
      concha.scale.set(0.75, 1.15, 0.35);
      concha.position.set(-sideDir * 0.03, 0.0, -0.02);

      // Plump earlobe at bottom
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 14), this.mats.giantSkinMat);
      lobe.scale.set(0.95, 1.1, 0.8);
      lobe.position.set(-sideDir * 0.04, -0.27, 0.02);
      lobe.castShadow = true;

      earGroup.add(helix, concha, lobe);
      return earGroup;
    }

    _createGiantEye(xOffset) {
      const root = new THREE.Group();
      root.position.set(xOffset, 0.32, 1.16);

      // 2-Layer Sleeping Eyelid: Fleshy Upper Skin Hood + Dark Lash Line with outer lash flicks!
      const closedLid = new THREE.Group();
      const lidHood = new THREE.Mesh(
        new THREE.SphereGeometry(0.225, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
        this.mats.giantSkinMat
      );
      lidHood.rotation.x = 0.22;
      lidHood.scale.set(1.12, 0.96, 0.92);
      lidHood.castShadow = true;

      const sleepCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.24, 0.03, 0.14),
        new THREE.Vector3(-0.11, -0.05, 0.20),
        new THREE.Vector3(0.0, -0.075, 0.215),
        new THREE.Vector3(0.11, -0.05, 0.20),
        new THREE.Vector3(0.24, 0.03, 0.14)
      ]);
      const lashLine = new THREE.Mesh(new THREE.TubeGeometry(sleepCurve, 22, 0.024, 12, false), this.mats.charcoalDoodleMat);
      closedLid.add(lidHood, lashLine);

      // Open awake eye
      const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.21, 24, 20), this.mats.sugarCubeMat);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 18), this.mats.darkEyeMat);
      pupil.position.z = 0.145;
      eyeball.add(pupil);
      eyeball.visible = false;

      // Sculpted Curved Bushy Eyebrow (organic curved tube instead of rectangular brick!)
      const side = Math.sign(xOffset);
      const browCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-side * 0.24, 0.25, 0.10),
        new THREE.Vector3(0.0, 0.32, 0.15),
        new THREE.Vector3(side * 0.27, 0.23, 0.07)
      ]);
      const brow = new THREE.Mesh(new THREE.TubeGeometry(browCurve, 18, 0.078, 14, false), this.mats.giantBeardMat);
      brow.scale.set(1.0, 0.88, 0.92);
      brow.castShadow = true;

      root.add(closedLid, eyeball, brow);
      return { root, closedLid, eyeball, brow };
    }

    _createHandMirror() {
      const g = new THREE.Group();
      // Positioned right inside the Giant's 5-fingered right hand grip!
      g.position.set(-0.22, 1.05, 0.42);
      g.rotation.set(0.15, -0.45, 0.12);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.085, 20, 32), this.mats.brassAccentMat);
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.05, 32), this.mats.mirrorGlassMat);
      glass.rotation.x = Math.PI / 2;
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 0.95, 24), this.mats.brassAccentMat);
      handle.position.y = -1.02;
      g.add(rim, glass, handle);
      return g;
    }

    _updateGiantUpperSleeves() {
      if (!this.giantLeftArm || !this.giantRightArm) return;
      const upAxis = new THREE.Vector3(0, 1, 0);
      const pShoulder = new THREE.Vector3();
      const pElbow = new THREE.Vector3();
      const delta = new THREE.Vector3();

      const syncBridge = (shoulderObj, forearmGroup, bridgeGroup) => {
        if (!forearmGroup.visible || !this.giantTorsoGroup.visible) {
          bridgeGroup.visible = false;
          return;
        }
        bridgeGroup.visible = true;
        shoulderObj.getWorldPosition(pShoulder);
        forearmGroup.userData.elbowAnchor.getWorldPosition(pElbow);
        delta.subVectors(pShoulder, pElbow);
        const len = Math.max(0.25, delta.length());
        bridgeGroup.position.copy(pElbow).addScaledVector(delta, 0.5);
        bridgeGroup.quaternion.setFromUnitVectors(upAxis, delta.clone().normalize());
        bridgeGroup.userData.cyl.scale.set(1, len, 1);
        bridgeGroup.userData.elbowJoint.position.y = -len * 0.5;
      };

      syncBridge(this.leftShoulderAnchor, this.giantLeftArm, this.leftUpperSleeve);
      syncBridge(this.rightShoulderAnchor, this.giantRightArm, this.rightUpperSleeve);
    }

    _buildMouseActor() {
      // Organically Sculpted Pear-to-Snout Little Mouse + 4 Walking Pink Limbs + 6 Fine Whiskers + Cupped Lathe Ears!
      this.mouseGroup = new THREE.Group();
      this.mouseGroup.position.set(-1.7, 0, 1.25);
      this.scene.add(this.mouseGroup);

      this.mouseShadow = createContactShadow(0.46, 0.42, 0.78, 0.005);
      this.mouseGroup.add(this.mouseShadow);

      this.mouseBodyPivot = new THREE.Group();
      this.mouseGroup.add(this.mouseBodyPivot);

      // 1. Unified Pear-to-Snout Organic Body Mesh (single continuous flowing spine silhouette!)
      const bodyGeom = new THREE.SphereGeometry(0.30, 36, 28);
      const bPos = bodyGeom.attributes.position;
      for (let i = 0; i < bPos.count; i++) {
        let x = bPos.getX(i);
        let y = bPos.getY(i);
        let z = bPos.getZ(i);

        // Map z ∈ [-0.30 .. +0.30] along curved mouse spine from plump rump (-Z) up to tapered snout (+Z)!
        const t = (z + 0.30) / 0.60; // 0 at rump -> 1 at nose tip
        // Pear profile: plump rump (t=0.22), gentle neck (t=0.58), rounded head (t=0.72), pointed snout taper (t=1.0)
        const rumpSwell = 1.05 * Math.exp(-Math.pow((t - 0.24) * 2.4, 2));
        const headSwell = 0.72 * Math.exp(-Math.pow((t - 0.70) * 3.8, 2));
        const snoutTaper = (1.0 - smoothstep(0.68, 1.0, t)) * 0.24 + 0.08;
        const profile = Math.max(0.14, rumpSwell + headSwell * 0.65 + snoutTaper);

        x *= profile * 0.94;
        y = y * profile * 0.92 + (0.24 + smoothstep(0.32, 0.88, t) * 0.25);
        z = -0.28 + t * 0.74;
        if (y < 0.045) y = 0.045;
        bPos.setXYZ(i, x, y, z);
      }
      bodyGeom.computeVertexNormals();
      const mouseBody = new THREE.Mesh(bodyGeom, this.mats.mouseFurMat);
      mouseBody.castShadow = true;
      mouseBody.receiveShadow = true;

      // Soft cream belly patch nestled smoothly into chest/underbelly
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.195, 24, 20), this.mats.mouseBellyMat);
      belly.scale.set(0.78, 0.92, 1.08);
      belly.position.set(0, 0.25, 0.05);

      const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.048, 20, 18), this.mats.mousePinkMat);
      noseTip.position.set(0, 0.48, 0.47);
      noseTip.castShadow = true;

      const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 18, 16), this.mats.darkEyeMat);
      leftEye.position.set(-0.105, 0.54, 0.31);
      const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 18, 16), this.mats.darkEyeMat);
      rightEye.position.set(0.105, 0.54, 0.31);

      // 2. Concave Dish-Shaped Ears (LatheGeometry with pole r >= 0.005!)
      const outerEarPts = [
        new THREE.Vector2(0.006, -0.028),
        new THREE.Vector2(0.12, -0.022),
        new THREE.Vector2(0.195, 0.018),
        new THREE.Vector2(0.185, 0.032),
        new THREE.Vector2(0.11, 0.002),
        new THREE.Vector2(0.006, -0.006)
      ];
      const innerEarPts = [
        new THREE.Vector2(0.006, -0.003),
        new THREE.Vector2(0.10, 0.005),
        new THREE.Vector2(0.155, 0.026),
        new THREE.Vector2(0.006, 0.008)
      ];
      const outerEarGeom = new THREE.LatheGeometry(outerEarPts, 28);
      outerEarGeom.rotateX(Math.PI * 0.5);
      const innerEarGeom = new THREE.LatheGeometry(innerEarPts, 24);
      innerEarGeom.rotateX(Math.PI * 0.5);

      this.mouseLeftEar = new THREE.Mesh(outerEarGeom, this.mats.mouseFurMat);
      this.mouseLeftEar.position.set(-0.185, 0.65, 0.14);
      this.mouseLeftEar.rotation.set(-0.12, -0.32, 0.18);
      this.mouseLeftEar.castShadow = true;
      this.mouseLeftEar.add(new THREE.Mesh(innerEarGeom, this.mats.mousePinkMat));

      this.mouseRightEar = new THREE.Mesh(outerEarGeom, this.mats.mouseFurMat);
      this.mouseRightEar.position.set(0.185, 0.65, 0.14);
      this.mouseRightEar.rotation.set(-0.12, 0.32, -0.18);
      this.mouseRightEar.castShadow = true;
      this.mouseRightEar.add(new THREE.Mesh(innerEarGeom, this.mats.mousePinkMat));

      // 3. Six Fine White Whiskers (3 left + 3 right, TubeGeometry r = 0.005)
      this.mouseWhiskers = new THREE.Group();
      this.mouseWhiskers.position.set(0, 0.47, 0.41);
      [-1, 1].forEach((dir) => {
        [-0.08, 0.0, 0.08].forEach((lift, wIdx) => {
          const wCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(dir * 0.04, lift * 0.25, 0),
            new THREE.Vector3(dir * 0.16, lift * 0.45 + 0.01, -0.02 + (wIdx - 1) * 0.03),
            new THREE.Vector3(dir * 0.28, lift * 0.55 - 0.025, -0.06 + (wIdx - 1) * 0.05)
          ]);
          const whisker = new THREE.Mesh(new THREE.TubeGeometry(wCurve, 10, 0.005, 6, false), this.mats.whiteFeatherMat);
          this.mouseWhiskers.add(whisker);
        });
      });

      // 4. Four Articulated Pink Paws & Limbs (2 hind feet + 2 front paws grounded at y = 0.0..0.07!)
      const makeHindFoot = (sideDir) => {
        const leg = new THREE.Group();
        leg.position.set(sideDir * 0.145, 0.15, -0.06);
        const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 14), this.mats.mouseFurMat);
        thigh.scale.set(0.75, 1.05, 1.0);
        thigh.position.set(0, -0.02, 0);
        const paw = new THREE.Mesh(createRoundedBoxGeometry(0.088, 0.044, 0.17, 0.020, 3), this.mats.mousePinkMat);
        paw.position.set(sideDir * 0.01, -0.128, 0.055); // bottom sits right at y = 0.0!
        paw.castShadow = true;
        leg.add(thigh, paw);
        return leg;
      };

      const makeFrontArm = (sideDir) => {
        const arm = new THREE.Group();
        arm.position.set(sideDir * 0.125, 0.24, 0.16);
        const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.15, 14), this.mats.mouseFurMat);
        upper.position.set(0, -0.075, 0.02);
        upper.rotation.x = 0.22;
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), this.mats.mousePinkMat);
        hand.scale.set(1.05, 0.72, 1.25);
        hand.position.set(0, -0.155, 0.055);
        hand.castShadow = true;
        arm.add(upper, hand);
        return arm;
      };

      this.mouseHindLeft = makeHindFoot(-1);
      this.mouseHindRight = makeHindFoot(1);
      this.mouseFrontLeft = makeFrontArm(-1);
      this.mouseFrontRight = makeFrontArm(1);

      // 5. Curly Pink Mouse Tail
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.17, -0.26),
        new THREE.Vector3(0.08, 0.12, -0.56),
        new THREE.Vector3(-0.10, 0.24, -0.82),
        new THREE.Vector3(0.05, 0.40, -0.95)
      ]);
      this.mouseTail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 24, 0.026, 14, false), this.mats.mousePinkMat);
      this.mouseTail.castShadow = true;

      this.mouseBodyPivot.add(
        mouseBody, belly, noseTip, leftEye, rightEye,
        this.mouseLeftEar, this.mouseRightEar, this.mouseWhiskers,
        this.mouseHindLeft, this.mouseHindRight, this.mouseFrontLeft, this.mouseFrontRight,
        this.mouseTail
      );

      // Ending A Cheese Parachute
      this.cheeseParachute = new THREE.Group();
      const canopyPts = [
        new THREE.Vector2(0.006, 0.42),
        new THREE.Vector2(0.55, 0.36),
        new THREE.Vector2(0.95, 0.06),
        new THREE.Vector2(0.90, 0.0),
        new THREE.Vector2(0.50, 0.28),
        new THREE.Vector2(0.006, 0.34)
      ];
      const canopy = new THREE.Mesh(new THREE.LatheGeometry(canopyPts, 28), this.mats.agedCheeseMat);
      canopy.position.y = 1.15;
      canopy.castShadow = true;
      this.cheeseParachute.add(canopy);
      [-0.75, 0.75].forEach((sx) => {
        [-0.45, 0.45].forEach((sz) => {
          const cordCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0.52, 0),
            new THREE.Vector3(sx * 0.85, 1.18, sz * 0.85)
          ]);
          const cord = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 8, 0.012, 8, false), this.mats.pillowLinenMat);
          this.cheeseParachute.add(cord);
        });
      });
      this.cheeseParachute.visible = false;
      this.mouseBodyPivot.add(this.cheeseParachute);
    }

    animateMouseWalk(moveDist, elapsed, isCarrying) {
      const moving = moveDist > 0.035;
      const swing = moving ? Math.sin(elapsed * 22.0) * 0.52 : Math.sin(elapsed * 2.4) * 0.03;
      this.mouseHindLeft.rotation.x = swing;
      this.mouseHindRight.rotation.x = -swing;
      if (isCarrying) {
        this.mouseFrontLeft.rotation.x = -0.78 + swing * 0.25;
        this.mouseFrontRight.rotation.x = -0.78 - swing * 0.25;
      } else {
        this.mouseFrontLeft.rotation.x = -swing * 0.85;
        this.mouseFrontRight.rotation.x = swing * 0.85;
      }
      this.mouseWhiskers.rotation.z = Math.sin(elapsed * 9.0) * 0.035;
    }

    /**
     * Load Stage 1 (Kitchen Feast Table), Stage 2 (Bedroom Quilt Bed), or Stage 3 (Belly Dome to Face)
     */
    loadStage(stageNum) {
      this.currentStage = stageNum;
      this.verletCloths = [this.tapestryCloth, this.beardCloth];
      while (this.stageGroup.children.length > 0) {
        this.stageGroup.remove(this.stageGroup.children[0]);
      }

      this.activeTreasures = [];
      this.activePrankTools = [];
      this.activeHidingSpots = [];
      this.stageGate = null;
      this.friendBellProp = null;
      this.stage2Duvet = null;
      this.stage3BellyDome = null;
      this.activeCandleFlame = null;

      // Keep cozy burrow properly grounded on Stage 3 belly edge too
      this.burrowGroup.position.set(-3.25, stageNum === 3 ? -0.10 : 0.0, 1.45);

      if (stageNum === 1) {
        this._buildStage1Kitchen();
      } else if (stageNum === 2) {
        this._buildStage2Bedroom();
      } else {
        this._buildStage3BellyToFace();
      }

      this._updateGiantUpperSleeves();

      // Spawn the 6 Varied Treasures for this stage on their exact contextual pedestals!
      const specs = STAGE_TREASURE_SPECS[stageNum] || [];
      specs.forEach((sp) => {
        const surfaceY = this.getPlaySurfaceY(sp.pos[0], sp.pos[2]);
        const restingY = surfaceY + (sp.baseY || 0.0);

        const meshGroup = this._createTreasureByType(sp.type, sp.variantIdx);
        meshGroup.position.y = restingY;
        meshGroup.rotation.y = sp.rotY;

        const root = new THREE.Group();
        root.position.set(sp.pos[0], 0.0, sp.pos[2]);

        const shadow = createContactShadow(0.36, 0.36, 0.78, restingY + 0.005);
        root.add(shadow, meshGroup);

        // Generous invisible touch hit-sphere (r = 0.78) for 5-year-old finger comfort
        const hitProxy = new THREE.Mesh(
          new THREE.SphereGeometry(0.78, 12, 10),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitProxy.position.y = restingY + 0.25;
        root.add(hitProxy);

        this.stageGroup.add(root);
        const itemObj = {
          kind: 'treasure',
          id: sp.id,
          treasureType: sp.type,
          variantIdx: sp.variantIdx || 0,
          baseY: restingY,
          pedestalPos: new THREE.Vector2(sp.pos[0], sp.pos[2]),
          pedestalRadius: sp.pedR || 0.55,
          root,
          meshGroup,
          shadow,
          hitProxy,
          homePos: new THREE.Vector3(sp.pos[0], 0.0, sp.pos[2]),
          delivered: false
        };
        hitProxy.userData.interactable = itemObj;
        this.activeTreasures.push(itemObj);
      });

      // Spawn the 2 Hiding Spots for this stage
      const hSpecs = HIDING_SPOTS_SPEC[stageNum] || [];
      hSpecs.forEach((hs) => {
        const spotObj = this._createHidingSpotMesh(hs);
        this.stageGroup.add(spotObj.root);
        this.activeHidingSpots.push(spotObj);
      });

      Object.values(this.prankMarkMeshes).forEach((pm) => {
        pm.halo.visible = false;
      });
    }

    _createTreasureByType(type, variantIdx) {
      let prop = null;
      if (type === 'cheese') prop = PropBuilders.createCheeseWedge(this.mats, variantIdx);
      else if (type === 'sugar') prop = PropBuilders.createSugarCube(this.mats, variantIdx);
      else if (type === 'coin') prop = PropBuilders.createGoldCoin(this.mats, variantIdx);
      else if (type === 'candy') prop = PropBuilders.createStrawberryCandy(this.mats, variantIdx);
      else if (type === 'ring') prop = PropBuilders.createGoldRing(this.mats, variantIdx);
      else prop = PropBuilders.createMiniCrown(this.mats, variantIdx);

      prop.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(prop);
      if (isFinite(box.min.y) && Math.abs(box.min.y) > 1e-5) {
        prop.children.forEach((ch) => { ch.position.y -= box.min.y; });
      }
      return prop;
    }

    _setGiantHandsPose(leftPos, leftRotY, rightPos, rightRotY) {
      this.giantLeftArm.visible = true;
      this.giantRightArm.visible = true;
      this.giantLeftArm.position.copy(leftPos);
      this.giantLeftArm.rotation.set(0, leftRotY, 0);
      this.giantLeftArmBasePos.copy(leftPos);

      this.giantRightArm.position.copy(rightPos);
      this.giantRightArm.rotation.set(0, rightRotY, 0);
      this.giantRightArmBasePos.copy(rightPos);
      this.giantRightArmBaseRot.copy(this.giantRightArm.rotation);
    }

    _buildStage1Kitchen() {
      // 1. 7 Individual Aged Oak Planks (width 9.48, height 0.38, depth 0.855, V-grooves + unique per-plank UV bands!)
      const plankCount = 7;
      const plankW = 9.48;
      const plankH = 0.38;
      const plankD = 0.855;
      const spacingZ = 0.875;
      const startZ = -2.525; // covers z = -2.96 to +3.03

      // Dark timber under-apron sub-frame so V-groove seams never leak light
      const subFrame = new THREE.Mesh(createRoundedBoxGeometry(9.35, 0.24, 5.95, 0.04, 3), this.mats.darkTimberMat);
      subFrame.position.set(0, -0.32, 0.10);
      this.stageGroup.add(subFrame);

      for (let p = 0; p < plankCount; p++) {
        const pGeom = createRoundedBoxGeometry(plankW, plankH, plankD, 0.024, 4);
        // Map each 3D plank's top/side UVs directly to plank p's unique band [p/7 .. (p+1)/7] in 1024x1024 oakWood!
        const pos = pGeom.attributes.position;
        const norm = pGeom.attributes.normal;
        const uvs = new Float32Array(pos.count * 2);
        const vMin = (p + 0.03) / plankCount;
        const vMax = (p + 0.97) / plankCount;
        const uShift = ((p * 3) % 5 - 2) * 0.012;

        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const y = pos.getY(i);
          const z = pos.getZ(i);
          const nx = Math.abs(norm.getX(i));
          const ny = Math.abs(norm.getY(i));
          const nz = Math.abs(norm.getZ(i));

          let u = Math.max(0.002, Math.min(0.998, (x / plankW) + 0.5 + uShift));
          let vLocal = (z / plankD) + 0.5;
          if (nz > ny && nz > nx) {
            vLocal = (y / plankH) + 0.5;
          } else if (nx > ny && nx > nz) {
            u = (z / plankD) > 0 ? 0.96 : 0.04;
            vLocal = (y / plankH) + 0.5;
          }
          const v = vMin + Math.max(0, Math.min(1, vLocal)) * (vMax - vMin);
          uvs[i * 2] = u;
          uvs[i * 2 + 1] = v;
        }
        pGeom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

        const microY = ((p % 3) - 1) * 0.0022;
        const plankMesh = new THREE.Mesh(pGeom, this.mats.oakFurnitureMat);
        plankMesh.position.set(0, -plankH * 0.5 + microY, startZ + p * spacingZ);
        plankMesh.rotation.x = ((p % 2) === 0 ? 1 : -1) * 0.0016;
        plankMesh.receiveShadow = true;
        plankMesh.castShadow = true;
        this.stageGroup.add(plankMesh);
      }

      // Breadboard Dark End-Cleats (端ばめ) at x = ±4.84 & Front/Back Carved Apron Rails
      [-4.84, 4.84].forEach((ex) => {
        const cleat = new THREE.Mesh(createRoundedBoxGeometry(0.24, 0.41, 6.08, 0.03, 4), this.mats.darkTimberMat);
        cleat.position.set(ex, -0.205, 0.10);
        cleat.castShadow = cleat.receiveShadow = true;
        this.stageGroup.add(cleat);
      });
      const frontApron = new THREE.Mesh(createRoundedBoxGeometry(9.2, 0.34, 0.22, 0.03, 3), this.mats.darkTimberMat);
      frontApron.position.set(0, -0.52, 2.75);
      frontApron.castShadow = true;
      this.stageGroup.add(frontApron);

      // 4 Turned Baluster Oak Legs (LatheGeometry going down to stone floor y = -3.1)
      const legPts = [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.22, 0.0),
        new THREE.Vector2(0.24, 0.22),
        new THREE.Vector2(0.16, 0.48),
        new THREE.Vector2(0.32, 1.15),
        new THREE.Vector2(0.34, 1.55),
        new THREE.Vector2(0.19, 2.08),
        new THREE.Vector2(0.28, 2.38),
        new THREE.Vector2(0.29, 2.75),
        new THREE.Vector2(0.01, 2.75)
      ];
      const legGeom = new THREE.LatheGeometry(legPts, 28);
      [[-4.25, -2.45], [4.25, -2.45], [-4.25, 2.60], [4.25, 2.60]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeom, this.mats.darkTimberMat);
        leg.position.set(lx, -3.10, lz);
        leg.castShadow = true;
        leg.receiveShadow = true;
        this.stageGroup.add(leg);
      });

      // 2. Contextual Dishes, Tableware Pedestals & Live Brass Candlestick (zero bare floating food!)
      // (a) Large Porcelain Plate at (-0.35, 0, -0.15) for t1_sugar_a — FIXED contact shadow at (-0.35, 0.005, -0.15)!
      const bigPlate = PropBuilders.createPorcelainPlate(this.mats, 1.10);
      bigPlate.position.set(-0.35, 0.0, -0.15);
      const bigPlateShadow = createContactShadow(1.16, 1.16, 0.78, 0.005);
      bigPlateShadow.position.set(-0.35, 0.005, -0.15);
      this.stageGroup.add(bigPlate, bigPlateShadow);

      // (b) Wooden Cutting Board + Cheese Knife at (-1.15, 0, 0.85) for t1_cheese_a
      const cutBoard = PropBuilders.createWoodenCuttingBoard(this.mats);
      cutBoard.position.set(-1.15, 0.0, 0.85);
      cutBoard.rotation.y = 0.24;
      const cutBoardShadow = createContactShadow(0.76, 0.56, 0.76, 0.005);
      cutBoardShadow.position.set(-1.12, 0.005, 0.85);
      this.stageGroup.add(cutBoard, cutBoardShadow);

      // (c) Castle Slate & Linen Cheese Coaster at (0.55, 0, 1.35) for t1_cheese_b
      const slateCoaster = PropBuilders.createSlateCoaster(this.mats);
      slateCoaster.position.set(0.55, 0.0, 1.35);
      slateCoaster.rotation.y = -0.18;
      const slateShadow = createContactShadow(0.56, 0.48, 0.74, 0.005);
      slateShadow.position.set(0.55, 0.005, 1.35);
      this.stageGroup.add(slateCoaster, slateShadow);

      // (d) Scalloped Porcelain Mini-Saucer at (1.35, 0, 0.45) for t1_sugar_b (Honey Biscuit)
      const honeySaucer = PropBuilders.createScallopedSaucer(this.mats, 0.56);
      honeySaucer.position.set(1.35, 0.0, 0.45);
      const saucerShadow = createContactShadow(0.58, 0.58, 0.74, 0.005);
      saucerShadow.position.set(1.35, 0.005, 0.45);
      this.stageGroup.add(honeySaucer, saucerShadow);

      // (e) Crinkled Parchment Wax Paper at (0.25, 0, 0.55) for t1_candy_a
      const waxPaper = PropBuilders.createCrinkledWaxPaper(this.mats);
      waxPaper.position.set(0.25, 0.0, 0.55);
      waxPaper.rotation.y = 0.42;
      this.stageGroup.add(waxPaper);

      // (f) Tilted Leather Drawstring Coin Pouch at (-2.05, 0, -0.58) spilling t1_coin_a (-1.65, 0, -0.45)
      const coinPouch = PropBuilders.createLeatherCoinPouch(this.mats);
      coinPouch.position.set(-2.06, 0.0, -0.58);
      coinPouch.rotation.y = -0.25;
      const pouchShadow = createContactShadow(0.46, 0.38, 0.76, 0.005);
      pouchShadow.position.set(-2.06, 0.005, -0.58);
      this.stageGroup.add(coinPouch, pouchShadow);

      // (g) Live Brass Candlestick at (-2.95, 0, -1.65) grounding the warm candle key light!
      const candleProp = PropBuilders.createCandleInBrassHolder(this.mats);
      candleProp.root.position.set(-2.95, 0.0, -1.65);
      const candleShadow = createContactShadow(0.68, 0.68, 0.80, 0.005);
      candleShadow.position.set(-2.95, 0.005, -1.65);
      this.stageGroup.add(candleProp.root, candleShadow);
      this.activeCandleFlame = candleProp.flameGroup;
      this.candleLight.position.set(-2.95, 1.52, -1.65);

      // 3. Sleeping Giant Full Upper-Body, 5.6m Shoulders, Open Collar & Both 5-Fingered Hands Resting ON the Table!
      this.giantRoot.position.set(1.92, -0.66, -4.18);
      this.giantRoot.rotation.set(0.30, -0.30, 0.06);
      this.giantHead.rotation.set(0.14, -0.12, -0.16);
      this.giantTorsoGroup.visible = true;

      this._setGiantHandsPose(
        new THREE.Vector3(0.55, 0.0, -2.02),  // Left 5-fingered hand & ruffled cuff resting in full view on tabletop!
        0.48,
        new THREE.Vector3(3.68, 0.0, -1.82),  // Right 5-fingered hand resting in full view on right-back tabletop!
        -0.34
      );

      // 4. Stage 1 -> 2 Passage Arch
      this.stageGate = this._createStageGateArch(new THREE.Vector3(3.45, 0, -0.85), -0.4);
      this.stageGroup.add(this.stageGate.root);

      // 5. Stage 1 Foreground Silhouette Frame (left hanging copper ladle & herb bundle, right carved oak chair finial)
      this._buildStageForegroundSilhouettes(1);

      // Stage 1 Camera Framing (frames front table edge up through the entire Gothic pointed arch & Moon!)
      this.cameraBasePos.set(-0.15, 4.58, 7.42);
      this.cameraLookBase.set(0.15, 0.68, -0.65);
    }

    _buildStage2Bedroom() {
      // 1. Quilted Bed Mattress & Low Sculpted Headboard (low enough at z=-3.15 so Gothic window & Moon remain unobstructed!)
      const mattress = new THREE.Mesh(createRoundedBoxGeometry(9.8, 0.9, 6.4, 0.28, 5), this.mats.bedQuiltMat);
      mattress.position.set(0, -0.45, 0.10);
      mattress.receiveShadow = true;
      mattress.castShadow = true;
      this.stageGroup.add(mattress);

      const headboard = new THREE.Mesh(createRoundedBoxGeometry(10.0, 1.85, 0.38, 0.14, 4), this.mats.darkTimberMat);
      headboard.position.set(0, 0.45, -3.18);
      headboard.receiveShadow = true;
      headboard.castShadow = true;
      this.stageGroup.add(headboard);

      // Left Oak Nightstand Extension holding the live glowing Brass Candlestick
      const nightstand = new THREE.Mesh(createRoundedBoxGeometry(1.75, 1.15, 1.55, 0.08, 4), this.mats.darkTimberMat);
      nightstand.position.set(-3.55, -0.56, -2.05);
      nightstand.castShadow = nightstand.receiveShadow = true;
      this.stageGroup.add(nightstand);

      const bedCandle = PropBuilders.createCandleInBrassHolder(this.mats);
      bedCandle.root.position.set(-3.35, 0.02, -1.95);
      this.stageGroup.add(bedCandle.root);
      this.activeCandleFlame = bedCandle.flameGroup;
      this.candleLight.position.set(-3.35, 1.55, -1.95);

      // 2. Plush Linen Giant Pillow + Breathing Quilted Duvet Blanket draped over Giant's chest!
      const giantPillow = new THREE.Mesh(createRoundedBoxGeometry(3.85, 0.62, 2.25, 0.28, 5), this.mats.pillowLinenMat);
      giantPillow.position.set(1.45, 0.20, -2.04);
      giantPillow.rotation.y = -0.22;
      giantPillow.receiveShadow = true;
      giantPillow.castShadow = true;
      this.stageGroup.add(giantPillow, createContactShadow(2.05, 1.25, 0.72, 0.006));

      // Sculpted Quilted Blanket fold covering Giant's chest with turned-down white linen sheet cuff
      this.stage2Duvet = new THREE.Group();
      const duvetDomeGeom = createRoundedBoxGeometry(3.05, 0.68, 1.78, 0.30, 5);
      const duvetMesh = new THREE.Mesh(duvetDomeGeom, this.mats.bedQuiltMat);
      duvetMesh.position.set(1.36, 0.24, -1.42);
      duvetMesh.rotation.y = -0.18;
      duvetMesh.castShadow = duvetMesh.receiveShadow = true;
      const sheetFold = new THREE.Mesh(createRoundedBoxGeometry(3.12, 0.22, 0.44, 0.10, 4), this.mats.pillowLinenMat);
      sheetFold.position.set(1.36, 0.54, -1.95);
      sheetFold.rotation.y = -0.18;
      sheetFold.castShadow = true;
      this.stage2Duvet.add(duvetMesh, sheetFold);
      this.stageGroup.add(this.stage2Duvet);

      // 3. Sleeping Giant Resting Head & Open Collar Snugly on the Linen Pillow + Both 5-Fingered Hands on the Bed!
      this.giantRoot.position.set(1.42, -1.02, -2.78);
      this.giantRoot.rotation.set(-0.22, -0.20, 0.05);
      this.giantHead.rotation.set(0.16, -0.08, -0.05);
      this.giantTorsoGroup.visible = true;

      this._setGiantHandsPose(
        new THREE.Vector3(-0.74, 0.01, -1.55), // Left 5-fingered hand resting beside pillow in full view
        0.38,
        new THREE.Vector3(3.35, 0.01, -1.38),  // Right 5-fingered hand resting to right of duvet in full view
        -0.36
      );

      // 4. Contextual Bedside Trays, Dishes & Ring Box for Stage 2's 6 Treasures
      const cheeseDish = PropBuilders.createScallopedSaucer(this.mats, 0.58);
      cheeseDish.position.set(-1.25, 0.0, 0.95);
      const cheeseDishAO = createContactShadow(0.60, 0.60, 0.72, 0.005);
      cheeseDishAO.position.set(-1.25, 0.005, 0.95);

      const sugarDish = PropBuilders.createScallopedSaucer(this.mats, 0.52);
      sugarDish.position.set(-0.25, 0.0, 1.35);
      const sugarDishAO = createContactShadow(0.54, 0.54, 0.72, 0.005);
      sugarDishAO.position.set(-0.25, 0.005, 1.35);

      const valetDish = PropBuilders.createBrassValetDish(this.mats);
      valetDish.position.set(0.65, 0.0, 0.85);
      const valetAO = createContactShadow(0.56, 0.56, 0.74, 0.005);
      valetAO.position.set(0.65, 0.005, 0.85);

      const pouch2 = PropBuilders.createLeatherCoinPouch(this.mats);
      pouch2.position.set(-1.92, 0.0, -0.38);
      pouch2.rotation.y = -0.15;

      const candyPaper2 = PropBuilders.createCrinkledWaxPaper(this.mats);
      candyPaper2.position.set(1.45, 0.0, 1.15);

      const ringBox = PropBuilders.createVelvetRingBox(this.mats);
      ringBox.position.set(-0.45, 0.0, 0.25);
      ringBox.rotation.y = 0.16;
      const ringBoxAO = createContactShadow(0.42, 0.40, 0.76, 0.005);
      ringBoxAO.position.set(-0.45, 0.005, 0.25);

      this.stageGroup.add(
        cheeseDish, cheeseDishAO,
        sugarDish, sugarDishAO,
        valetDish, valetAO,
        pouch2, candyPaper2,
        ringBox, ringBoxAO
      );

      // 5. Divided Wooden Prankster Caddy holding Stage 2 Crayon & Satin Ribbon
      this._spawnPrankToolTray([
        { id: 'tool2_crayon', toolType: 'crayon', pos: [0.35, 0, -0.55] },
        { id: 'tool2_ribbon', toolType: 'ribbon', pos: [1.35, 0, -0.35] }
      ]);

      // 6. Stage 2 -> 3 Sleeve Ramp Gate & Canopy Bedpost Foreground Silhouettes
      this.stageGate = this._createStageGateArch(new THREE.Vector3(3.45, 0, 0.15), -0.5);
      this.stageGroup.add(this.stageGate.root);
      this._buildStageForegroundSilhouettes(2);

      this.cameraBasePos.set(-0.28, 4.42, 6.95);
      this.cameraLookBase.set(0.20, 0.74, -0.70);
    }

    _buildStage3BellyToFace() {
      // 1. Quilted Bed Base beneath the Giant's Sprawl
      const bedSheet = new THREE.Mesh(createRoundedBoxGeometry(11.4, 0.75, 7.8, 0.26, 4), this.mats.bedQuiltMat);
      bedSheet.position.set(0, -0.56, 0.0);
      bedSheet.receiveShadow = true;
      this.stageGroup.add(bedSheet);

      // Bedside Candle on Left Nightstand Edge
      const candle3 = PropBuilders.createCandleInBrassHolder(this.mats);
      candle3.root.position.set(-3.95, -0.18, -1.65);
      this.stageGroup.add(candle3.root);
      this.activeCandleFlame = candle3.flameGroup;
      this.candleLight.position.set(-3.95, 1.35, -1.65);

      // 2. Giant Sprawled Face-Up: Close-Up Expressive Head, Flowing Beard & Thin-Film Snot-Bubble
      this.giantRoot.position.set(0.08, -1.32, -2.55);
      this.giantRoot.rotation.set(-0.56, 0.0, 0.0);
      this.giantHead.rotation.set(0.44, 0.0, 0.0);
      this.giantTorsoGroup.visible = true;

      // 3. Sculpted Organic Velvet-Waistcoat Belly Dome (replaces flat green rectangle bellyPlayPad!)
      this.stage3BellyDome = new THREE.Group();
      const domeSegsX = 44;
      const domeSegsZ = 34;
      const domeGeom = new THREE.PlaneGeometry(7.2, 5.2, domeSegsX, domeSegsZ);
      domeGeom.rotateX(-Math.PI / 2);
      const dPos = domeGeom.attributes.position;
      for (let i = 0; i < dPos.count; i++) {
        const x = dPos.getX(i) + 0.05;
        const z = dPos.getZ(i) + 0.55;
        const nx = (x - 0.05) / 3.45;
        const nz = (z - 0.55) / 2.45;
        const rSq = nx * nx + nz * nz;
        const h = 0.025 - Math.pow(Math.min(1.5, rSq), 1.35) * 0.16;
        // Center waistcoat placket seam valley along x = 0.05
        const seamDip = Math.exp(-Math.pow((x - 0.05) * 14.0, 2)) * 0.018;
        dPos.setXYZ(i, x, h - seamDip, z);
      }
      domeGeom.computeVertexNormals();
      const bellyMesh = new THREE.Mesh(domeGeom, this.mats.giantWaistcoatMat);
      bellyMesh.receiveShadow = true;
      bellyMesh.castShadow = true;
      this.stage3BellyDome.add(bellyMesh);

      // Flush waistcoat placket border strip + 3 hammered brass buttons & open white linen shirt V-collar near chin!
      const placketStrip = new THREE.Mesh(createRoundedBoxGeometry(0.14, 0.014, 3.3, 0.006, 3), this.mats.darkTimberMat);
      placketStrip.position.set(0.06, 0.018, 0.55);
      this.stage3BellyDome.add(placketStrip);

      [-0.25, 0.65, 1.55].forEach((bz) => {
        const by = this.getPlaySurfaceY(0.22, bz);
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.036, 24), this.mats.brassAccentMat);
        btn.position.set(0.22, by + 0.016, bz);
        btn.castShadow = true;
        this.stage3BellyDome.add(btn);
      });

      // Open white linen shirt V-collar folds bridging belly dome back toward Giant's beard
      [-1, 1].forEach((dir) => {
        const collarFold = new THREE.Mesh(createRoundedBoxGeometry(1.15, 0.18, 0.95, 0.07, 4), this.mats.giantShirtMat);
        collarFold.position.set(dir * 0.72, -0.02, -1.35);
        collarFold.rotation.set(0.18, dir * 0.38, -dir * 0.14);
        collarFold.receiveShadow = collarFold.castShadow = true;
        this.stage3BellyDome.add(collarFold);
      });
      this.stageGroup.add(this.stage3BellyDome);

      // 4. Giant's Massive 5-Fingered Left & Right Hands & Cuffs Framing the Left & Right Sides of the Belly!
      this._setGiantHandsPose(
        new THREE.Vector3(-3.58, -0.14, -0.25),
        0.32,
        new THREE.Vector3(3.58, -0.14, -0.25),
        -0.32
      );

      // 5. Contextual Waistcoat Pads/Dishes for Stage 3's 6 Treasures
      const placeBellyPad = (mesh, x, z, rotY) => {
        mesh.position.set(x, this.getPlaySurfaceY(x, z), z);
        if (rotY) mesh.rotation.y = rotY;
        this.stageGroup.add(mesh);
      };
      placeBellyPad(PropBuilders.createCrinkledWaxPaper(this.mats), -1.10, 1.25, 0.3);
      placeBellyPad(PropBuilders.createBrassValetDish(this.mats), 0.85, 1.30, 0);
      placeBellyPad(PropBuilders.createCrinkledWaxPaper(this.mats), -0.15, 0.85, -0.2);
      placeBellyPad(PropBuilders.createBrassValetDish(this.mats), 1.25, 0.45, 0.4);
      const crownPillow = new THREE.Mesh(createRoundedBoxGeometry(0.66, 0.026, 0.62, 0.012, 4), this.mats.royalTapestryMat);
      placeBellyPad(crownPillow, -0.85, 0.35, 0.2);
      placeBellyPad(PropBuilders.createCrinkledWaxPaper(this.mats), 0.35, 0.20, -0.35);

      // 6. Divided Wooden Prankster Caddy holding all 4 Prank Tools
      this._spawnPrankToolTray([
        { id: 'tool3_crayon', toolType: 'crayon', pos: [-1.25, 0, -0.65] },
        { id: 'tool3_ribbon', toolType: 'ribbon', pos: [-0.42, 0, -0.72] },
        { id: 'tool3_feather', toolType: 'feather', pos: [0.45, 0, -0.72] },
        { id: 'tool3_papercrown', toolType: 'papercrown', pos: [1.30, 0, -0.65] }
      ]);

      // 7. Happy Morning Bell Prop & Brass Bed Foot-Rail Foreground Silhouettes
      this.friendBellProp = this._createFriendBellProp(new THREE.Vector3(3.25, this.getPlaySurfaceY(3.25, 1.15), 1.15));
      this.stageGroup.add(this.friendBellProp.root);
      this._buildStageForegroundSilhouettes(3);

      this.cameraBasePos.set(0.0, 4.22, 6.48);
      this.cameraLookBase.set(0.05, 0.90, -0.88);
    }

    /**
     * Stage-specific Foreground Silhouette Framing Layer (non-raycasted, hugs left & right outer screen borders!)
     */
    _buildStageForegroundSilhouettes(stageNum) {
      const fgGroup = new THREE.Group();
      this.stageGroup.add(fgGroup);

      if (stageNum === 1) {
        // Grounded Stone Arch Pier at x = -4.85 (floor y=-3.1 to y=4.6) + Overhead Timber Pot-Rack Beam with Hanging Copper Ladle
        const leftArchPier = new THREE.Mesh(createRoundedBoxGeometry(0.95, 7.8, 0.95, 0.10, 4), this.mats.castleWallMat);
        leftArchPier.position.set(-4.85, 0.80, 2.75);
        const corbelBeam = new THREE.Mesh(createRoundedBoxGeometry(2.1, 0.28, 0.34, 0.05, 3), this.mats.darkTimberMat);
        corbelBeam.position.set(-4.05, 3.55, 2.95);
        const copperLadle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 12), this.mats.copperPotMat);
        copperLadle.position.set(-3.35, 3.05, 2.95);
        copperLadle.rotation.z = 0.10;
        const ladleCup = new THREE.Mesh(
          new THREE.SphereGeometry(0.19, 18, 14, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
          this.mats.copperPotMat
        );
        ladleCup.position.set(-3.30, 2.58, 2.95);

        // Right Foreground: Grounded High-Back Carved Oak Giant Dining Chair standing on floor y=-3.1 outside table (x = +4.65)!
        const chairSeat = new THREE.Mesh(createRoundedBoxGeometry(1.35, 0.22, 1.45, 0.05, 3), this.mats.darkTimberMat);
        chairSeat.position.set(4.85, -1.25, 2.25);
        const chairPostF = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.75, 18), this.mats.darkTimberMat);
        chairPostF.position.set(4.22, -0.72, 2.85);
        chairPostF.rotation.z = 0.05;
        const finialPts = [
          new THREE.Vector2(0.005, 0.0), new THREE.Vector2(0.18, 0.06),
          new THREE.Vector2(0.10, 0.18), new THREE.Vector2(0.20, 0.34),
          new THREE.Vector2(0.005, 0.50)
        ];
        const chairFinial = new THREE.Mesh(new THREE.LatheGeometry(finialPts, 20), this.mats.darkTimberMat);
        chairFinial.position.set(4.10, 1.64, 2.85);

        fgGroup.add(leftArchPier, corbelBeam, copperLadle, ladleCup, chairSeat, chairPostF, chairFinial);
      } else if (stageNum === 2) {
        // Stage 2 Foreground: Grounded Four-Poster Canopy Bedposts at |x| = 4.55 (from floor y=-3.1 up to canopy y=3.9)
        [-1, 1].forEach((side) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 7.0, 20), this.mats.darkTimberMat);
          post.position.set(side * 4.55, 0.40, 2.85);
          const acorn = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 14), this.mats.darkTimberMat);
          acorn.scale.set(1.0, 1.35, 1.0);
          acorn.position.set(side * 4.55, 3.95, 2.85);
          const canopySwag = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, 3.4, 16), this.mats.windowCurtainMat);
          canopySwag.position.set(side * 4.18, 2.15, 2.78);
          canopySwag.rotation.z = -side * 0.14;
          fgGroup.add(post, acorn, canopySwag);
        });
      } else {
        // Stage 3 Foreground: Grounded Curved Brass Bed Foot-Posts at |x| = 4.25
        [-1, 1].forEach((side) => {
          const brassPost = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 4.1, 18), this.mats.brassAccentMat);
          brassPost.position.set(side * 4.25, -1.05, 2.85);
          const brassBall = new THREE.Mesh(new THREE.SphereGeometry(0.20, 20, 16), this.mats.brassAccentMat);
          brassBall.position.set(side * 4.25, 1.04, 2.85);
          const railArcCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 4.25, 0.76, 2.85),
            new THREE.Vector3(side * 3.65, 0.36, 2.92),
            new THREE.Vector3(side * 3.15, -0.25, 2.95)
          ]);
          const railArc = new THREE.Mesh(new THREE.TubeGeometry(railArcCurve, 16, 0.055, 12, false), this.mats.brassAccentMat);
          fgGroup.add(brassPost, brassBall, railArc);
        });
      }
    }

    /**
     * Divided Wooden Prankster's Caddy / Artist Tray (replaces 4 identical wooden discs!)
     */
    _spawnPrankToolTray(toolDefs) {
      if (!toolDefs || toolDefs.length === 0) return;

      // Compute bounding box of tool positions to build ONE unified divided oak artist caddy underneath!
      let minX = Infinity;
      let maxX = -Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;
      toolDefs.forEach((td) => {
        if (td.pos[0] < minX) minX = td.pos[0];
        if (td.pos[0] > maxX) maxX = td.pos[0];
        if (td.pos[2] < minZ) minZ = td.pos[2];
        if (td.pos[2] > maxZ) maxZ = td.pos[2];
      });
      const cx = (minX + maxX) * 0.5;
      const cz = (minZ + maxZ) * 0.5;
      const boxW = (maxX - minX) + 0.92;
      const boxD = (maxZ - minZ) + 0.82;
      const caddyY = this.getPlaySurfaceY(cx, cz);

      const caddyGroup = new THREE.Group();
      caddyGroup.position.set(cx, caddyY, cz);
      if (toolDefs.length === 2) {
        caddyGroup.rotation.y = Math.atan2(toolDefs[1].pos[2] - toolDefs[0].pos[2], toolDefs[1].pos[0] - toolDefs[0].pos[0]);
      }

      const trayFloor = new THREE.Mesh(
        createRoundedBoxGeometry(boxW, 0.042, 0.78, 0.018, 4),
        this.mats.darkTimberMat
      );
      trayFloor.position.y = 0.021;
      trayFloor.castShadow = trayFloor.receiveShadow = true;
      caddyGroup.add(trayFloor);

      // Raised oak rim walls & internal compartment dividers + brass corner studs
      [-0.36, 0.36].forEach((rz) => {
        const wall = new THREE.Mesh(createRoundedBoxGeometry(boxW, 0.085, 0.055, 0.016, 3), this.mats.oakFurnitureMat);
        wall.position.set(0, 0.052, rz);
        wall.castShadow = true;
        caddyGroup.add(wall);
      });
      [-boxW * 0.5 + 0.03, boxW * 0.5 - 0.03].forEach((rx) => {
        const endWall = new THREE.Mesh(createRoundedBoxGeometry(0.06, 0.095, 0.78, 0.016, 3), this.mats.oakFurnitureMat);
        endWall.position.set(rx, 0.056, 0);
        endWall.castShadow = true;
        caddyGroup.add(endWall);
      });
      for (let d = 1; d < toolDefs.length; d++) {
        const divX = -boxW * 0.5 + (d / toolDefs.length) * boxW;
        const div = new THREE.Mesh(createRoundedBoxGeometry(0.045, 0.078, 0.70, 0.012, 3), this.mats.oakFurnitureMat);
        div.position.set(divX, 0.050, 0);
        caddyGroup.add(div);
      }

      const caddyShadow = createContactShadow(boxW * 0.54, 0.48, 0.76, 0.005);
      caddyGroup.add(caddyShadow);
      this.stageGroup.add(caddyGroup);

      // Spawn each individual draggable tool inside its specialized compartment holder
      toolDefs.forEach((td) => {
        const baseY = this.getPlaySurfaceY(td.pos[0], td.pos[2]) + 0.044;
        const root = new THREE.Group();
        root.position.set(td.pos[0], 0.0, td.pos[2]);

        // Compartment-specific rest insert (spool peg for ribbon, brass quill stand for feather, crimson felt pad for crown, chalk groove for crayon)
        let holder = null;
        if (td.toolType === 'ribbon') {
          holder = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.08, 18), this.mats.oakFurnitureMat);
          holder.position.y = baseY + 0.04;
        } else if (td.toolType === 'feather') {
          holder = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.11, 18), this.mats.brassAccentMat);
          holder.position.set(-0.18, baseY + 0.055, 0);
        } else if (td.toolType === 'papercrown') {
          holder = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.03, 22), this.mats.royalTapestryMat);
          holder.position.y = baseY + 0.015;
        } else {
          holder = new THREE.Mesh(createRoundedBoxGeometry(0.56, 0.02, 0.24, 0.008, 3), this.mats.pillowLinenMat);
          holder.position.y = baseY + 0.01;
        }
        root.add(holder);

        let propMesh = null;
        if (td.toolType === 'crayon') propMesh = PropBuilders.createCharcoalCrayon(this.mats);
        else if (td.toolType === 'ribbon') propMesh = PropBuilders.createRibbonBow(this.mats, 1.1);
        else if (td.toolType === 'feather') propMesh = PropBuilders.createWhiteFeather(this.mats);
        else propMesh = PropBuilders.createPaperCrownProp(this.mats);

        propMesh.position.y = baseY + 0.035;

        const hitProxy = new THREE.Mesh(
          new THREE.SphereGeometry(0.76, 12, 10),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitProxy.position.y = baseY + 0.25;

        root.add(propMesh, hitProxy);
        this.stageGroup.add(root);

        const toolObj = {
          kind: 'prankTool',
          id: td.id,
          toolType: td.toolType,
          baseY: baseY + 0.035,
          root,
          propMesh,
          homePos: new THREE.Vector3(td.pos[0], 0.0, td.pos[2]),
          hitProxy
        };
        hitProxy.userData.interactable = toolObj;
        this.activePrankTools.push(toolObj);
      });
    }

    _createHidingSpotMesh(hs) {
      const surfaceY = this.getPlaySurfaceY(hs.pos[0], hs.pos[2]);
      const root = new THREE.Group();
      root.position.set(hs.pos[0], surfaceY, hs.pos[2]);
      root.add(createContactShadow(0.88, 0.88, 0.78, 0.005));

      // Subtle tactile woven braided coaster mat instead of neon MeshBasicMaterial torus ring!
      const coasterMat = hs.kind === 'tickle' ? this.mats.slipperPlushMat : this.mats.pillowLinenMat;
      const wovenPad = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.79, 0.016, 32), coasterMat);
      wovenPad.position.y = 0.008;
      wovenPad.receiveShadow = true;
      root.add(wovenPad);

      let clothRef = null;
      if (hs.label === 'teacup') {
        const saucerPts = [
          new THREE.Vector2(0.005, 0.01), new THREE.Vector2(0.72, 0.01),
          new THREE.Vector2(0.88, 0.10), new THREE.Vector2(0.82, 0.13),
          new THREE.Vector2(0.68, 0.05), new THREE.Vector2(0.005, 0.05)
        ];
        const cupPts = [
          new THREE.Vector2(0.005, 0.05), new THREE.Vector2(0.38, 0.05),
          new THREE.Vector2(0.58, 0.69), new THREE.Vector2(0.52, 0.71),
          new THREE.Vector2(0.34, 0.11), new THREE.Vector2(0.005, 0.11)
        ];
        const saucer = new THREE.Mesh(new THREE.LatheGeometry(saucerPts, 34), this.mats.ceramicGlazeMat);
        const cup = new THREE.Mesh(new THREE.LatheGeometry(cupPts, 34), this.mats.ceramicGlazeMat);
        saucer.castShadow = cup.castShadow = true;
        saucer.receiveShadow = cup.receiveShadow = true;
        const tea = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.44, 0.04, 28), this.mats.teaLiquidMat);
        tea.position.y = 0.44;
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.045, 16, 24), this.mats.ceramicGlazeMat);
        handle.position.set(0.56, 0.39, 0);
        handle.castShadow = true;
        root.add(saucer, cup, tea, handle);
      } else if (hs.label === 'breadbasket') {
        // Woven Oak Bread Basket filled with 3 Plump Golden Dinner Rolls + Naturally Draped Plain-Weave Linen Napkin!
        const basketPts = [
          new THREE.Vector2(0.005, 0.01), new THREE.Vector2(0.56, 0.01),
          new THREE.Vector2(0.72, 0.38), new THREE.Vector2(0.65, 0.40),
          new THREE.Vector2(0.50, 0.08), new THREE.Vector2(0.005, 0.08)
        ];
        const basket = new THREE.Mesh(new THREE.LatheGeometry(basketPts, 32), this.mats.oakFurnitureMat);
        basket.castShadow = true;
        basket.receiveShadow = true;
        root.add(basket);

        // 3 freshly baked golden round rolls inside the basket supporting the linen napkin!
        [
          [-0.21, 0.28, -0.10, 0.24],
          [0.21, 0.30, -0.06, 0.25],
          [0.01, 0.31, 0.19, 0.24]
        ].forEach(([rx, ry, rz, rr]) => {
          const roll = new THREE.Mesh(new THREE.SphereGeometry(rr, 22, 18), this.mats.honeyBiscuitMat);
          roll.scale.set(1.08, 0.80, 1.02);
          roll.position.set(rx, ry, rz);
          roll.castShadow = true;
          roll.receiveShadow = true;
          root.add(roll);
        });

        // Plain-weave linen napkin (`napkinClothMat`, ZERO waffle!) draped over the 3 rolls (crown y=0.52 -> corners y=0.14!)
        clothRef = new VerletCloth({
          cols: 13,
          rows: 13,
          width: 1.48,
          height: 1.48,
          pleatAmp: 0,
          iterations: 4,
          gravity: new THREE.Vector3(0, -3.4, 0),
          localSupportSphere: { x: 0, y: 0.12, z: 0, r: 0.56, scaleY: 1.35 },
          floorY: 0.11,
          material: this.mats.napkinClothMat,
          // Pin the central crown resting atop the 3 bread rolls while all 4 outer skirts & corners drape freely!
          pinPredicate: (c, r, u, v) => {
            const rad = Math.hypot(u - 0.5, v - 0.5) * 2.0;
            return rad <= 0.46;
          },
          shapeOffsetFn: (c, r, u, v, w, h) => {
            const dx = (u - 0.5) * w;
            const dz = (v - 0.5) * h;
            const radNorm = Math.min(1.42, Math.hypot(u - 0.5, v - 0.5) * 2.0);
            // Smooth bell-curve drape: y = 0.52 over central bread rolls, draping down to y = 0.15 at edges/corners
            const dome = Math.cos(Math.min(1.0, radNorm * 0.78) * Math.PI * 0.5);
            const ripple = Math.sin(Math.atan2(dz, dx) * 6.0) * 0.024 * smoothstep(0.4, 1.1, radNorm);
            const y = 0.15 + dome * 0.37 + ripple;
            // Tuck outer corners slightly inward as cloth hangs down over basket rim
            const tuck = 1.0 - smoothstep(0.65, 1.35, radNorm) * 0.16;
            return { x: dx * tuck, y, z: dz * tuck };
          }
        });
        root.add(clothRef.mesh);
        this.verletCloths.push(clothRef);
      } else if (hs.label === 'slipper') {
        const sole = new THREE.Mesh(createRoundedBoxGeometry(0.95, 0.18, 1.42, 0.08, 4), this.mats.darkTimberMat);
        sole.position.y = 0.10;
        sole.castShadow = true;
        const hood = new THREE.Mesh(
          new THREE.SphereGeometry(0.54, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.55),
          this.mats.slipperPlushMat
        );
        hood.scale.set(0.92, 0.9, 1.25);
        hood.position.set(0, 0.17, -0.15);
        hood.castShadow = true;
        const trim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.075, 14, 24), this.mats.whiteFeatherMat);
        trim.rotation.x = Math.PI * 0.42;
        trim.position.set(0, 0.28, 0.35);
        root.add(sole, hood, trim);
      } else if (hs.label === 'pillow') {
        const cushion = new THREE.Mesh(createRoundedBoxGeometry(1.25, 0.56, 1.05, 0.22, 5), this.mats.pillowLinenMat);
        cushion.position.y = 0.29;
        cushion.rotation.z = 0.14;
        cushion.castShadow = cushion.receiveShadow = true;
        root.add(cushion);
      } else if (hs.label === 'pocket') {
        const pocket = new THREE.Mesh(createRoundedBoxGeometry(1.25, 0.40, 0.88, 0.12, 4), this.mats.giantWaistcoatMat);
        pocket.position.y = 0.20;
        pocket.castShadow = pocket.receiveShadow = true;
        const kerchief = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 16), this.mats.ribbonClothMat);
        kerchief.position.set(-0.26, 0.44, -0.12);
        kerchief.rotation.z = 0.35;
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 22), this.mats.brassAccentMat);
        btn.position.set(0, 0.42, 0.12);
        root.add(pocket, kerchief, btn);
      } else {
        const collar = new THREE.Mesh(
          new THREE.TorusGeometry(0.58, 0.22, 20, 28, Math.PI * 1.25),
          this.mats.whiteFeatherMat
        );
        collar.rotation.x = Math.PI / 2;
        collar.position.y = 0.20;
        collar.castShadow = true;

        const shakerPts = [
          new THREE.Vector2(0.005, 0), new THREE.Vector2(0.24, 0),
          new THREE.Vector2(0.28, 0.46), new THREE.Vector2(0.18, 0.56),
          new THREE.Vector2(0.005, 0.56)
        ];
        const shaker = new THREE.Mesh(new THREE.LatheGeometry(shakerPts, 24), this.mats.pepperGlassMat);
        shaker.position.set(0.26, 0.03, -0.18);
        shaker.rotation.z = -0.25;
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 22, 18), this.mats.brassAccentMat);
        cap.position.set(0.40, 0.59, -0.18);
        root.add(collar, shaker, cap);
      }

      // 5 Subtle Firefly Guide Motes (hidden by default; softly twinkle ONLY when mouse is near or sleepTier <= 3!)
      const fireflyGroup = new THREE.Group();
      const ffMat = new THREE.MeshBasicMaterial({
        color: hs.kind === 'tickle' ? oklchHex(0.82, 0.16, 48) : oklchHex(0.86, 0.14, 155),
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      });
      const fireflies = [];
      for (let f = 0; f < 5; f++) {
        const mote = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), ffMat);
        fireflyGroup.add(mote);
        fireflies.push({ mesh: mote, ang: (f / 5) * Math.PI * 2, phase: f * 1.3 });
      }
      root.add(fireflyGroup);

      const hitProxy = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 12, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitProxy.position.y = 0.35;
      root.add(hitProxy);

      const spotObj = {
        kind: 'hidingSpot',
        id: hs.id,
        spotCategory: hs.kind,
        label: hs.label,
        root,
        fireflies,
        fireflyMat: ffMat,
        clothRef,
        pos: new THREE.Vector3(hs.pos[0], surfaceY, hs.pos[2]),
        hitProxy
      };
      hitProxy.userData.interactable = spotObj;
      return spotObj;
    }

    _createStageGateArch(pos, rotY) {
      const root = new THREE.Group();
      root.position.copy(pos);
      root.rotation.y = rotY;
      root.visible = false;

      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.11, 18, 28, Math.PI), this.mats.brassAccentMat);
      arch.position.y = 0.05;
      arch.castShadow = true;
      const arrowCone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.44, 24), this.mats.goldTreasureMat);
      arrowCone.rotation.z = -Math.PI / 2;
      arrowCone.position.set(0, 0.52, 0.15);
      arrowCone.castShadow = true;

      const hitProxy = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 12, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitProxy.position.y = 0.45;
      root.add(createContactShadow(0.75, 0.55, 0.65, 0.005), arch, arrowCone, hitProxy);

      const gateObj = { kind: 'stageGate', root, arrowCone, hitProxy, unlocked: false };
      hitProxy.userData.interactable = gateObj;
      return gateObj;
    }

    _createFriendBellProp(pos) {
      const root = new THREE.Group();
      root.position.copy(pos);
      root.visible = false;

      const bellPts = [
        new THREE.Vector2(0.005, 0.05), new THREE.Vector2(0.42, 0.05),
        new THREE.Vector2(0.32, 0.35), new THREE.Vector2(0.22, 0.62),
        new THREE.Vector2(0.005, 0.68)
      ];
      const bell = new THREE.Mesh(new THREE.LatheGeometry(bellPts, 28), this.mats.goldTreasureMat);
      bell.position.y = 0.08;
      bell.castShadow = true;

      const hitProxy = new THREE.Mesh(
        new THREE.SphereGeometry(0.92, 12, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitProxy.position.y = 0.4;
      root.add(createContactShadow(0.55, 0.55, 0.72, 0.005), bell, hitProxy);

      const bellObj = { kind: 'friendBell', root, bell, hitProxy };
      hitProxy.userData.interactable = bellObj;
      return bellObj;
    }

    addTreasureToBurrowPile(treasureType, indexZeroBased) {
      const prop = this._createTreasureByType(treasureType, indexZeroBased);
      let px = 0;
      let py = 0;
      let pz = 0;
      if (indexZeroBased < 8) {
        const ang = (indexZeroBased / 8) * Math.PI * 2 + 0.3;
        const r = 0.44;
        px = Math.cos(ang) * r;
        pz = Math.sin(ang) * r;
        py = 0.04;
      } else if (indexZeroBased < 14) {
        const k = indexZeroBased - 8;
        const ang = (k / 6) * Math.PI * 2 + 0.7;
        const r = 0.27;
        px = Math.cos(ang) * r;
        pz = Math.sin(ang) * r;
        py = 0.28;
      } else {
        const k = indexZeroBased - 14;
        const ang = (k / 4) * Math.PI * 2;
        const r = k === 3 ? 0.0 : 0.13;
        px = Math.cos(ang) * r;
        pz = Math.sin(ang) * r;
        py = k === 3 ? 0.68 : 0.50;
      }
      prop.position.set(px, py, pz);
      prop.rotation.set((indexZeroBased % 3 - 1) * 0.14, indexZeroBased * 1.1, (indexZeroBased % 2) * 0.12);
      prop.scale.setScalar(0.88);
      this.burrowPileRoot.add(prop);
      this.burrowPileMeshes.push(prop);
    }

    clearBurrowPileAndPranks() {
      while (this.burrowPileRoot.children.length > 0) {
        this.burrowPileRoot.remove(this.burrowPileRoot.children[0]);
      }
      this.burrowPileMeshes = [];
      Object.values(this.prankMarkMeshes).forEach((pm) => {
        pm.applied = false;
        pm.markMesh.visible = false;
        pm.halo.visible = false;
      });
      this.handMirror.visible = false;
      this.giantGiftCheese.visible = false;
      this.cheeseParachute.visible = false;
      this.sleepBubble.mesh.visible = true;
      this.leftEyeGroup.closedLid.visible = true;
      this.leftEyeGroup.eyeball.visible = false;
      this.rightEyeGroup.closedLid.visible = true;
      this.rightEyeGroup.eyeball.visible = false;
      this.leftCheek.scale.set(1.12, 0.88, 0.42);
      this.rightCheek.scale.set(1.12, 0.88, 0.42);
      this.giantTorsoGroup.position.y = 0;
    }

    spawnSoundRipple(worldPos, intensity) {
      const sy = this.getPlaySurfaceY(worldPos.x, worldPos.z);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.25, 0.024, 10, 28),
        new THREE.MeshBasicMaterial({
          color: intensity > 1 ? oklchHex(0.75, 0.19, 32) : oklchHex(0.84, 0.13, 88),
          transparent: true,
          opacity: 0.82
        })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(worldPos.x, sy + 0.04, worldPos.z);
      this.scene.add(ring);
      this.soundRipples.push({ mesh: ring, age: 0, maxScale: intensity > 1 ? 5.2 : 3.4 });
    }

    spawnBubblePopBurst() {
      this.bubbleAnchor.updateMatrixWorld();
      const origin = new THREE.Vector3();
      origin.setFromMatrixPosition(this.bubbleAnchor.matrixWorld);
      for (let i = 0; i < 22; i++) {
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), this.mats.sleepBubbleMat);
        drop.position.copy(origin);
        const theta = (i / 22) * Math.PI * 2;
        const vy = 1.8 + (i % 4) * 0.7;
        const vr = 1.6 + (i % 3) * 0.8;
        this.scene.add(drop);
        this.popDroplets.push({
          mesh: drop,
          vel: new THREE.Vector3(Math.cos(theta) * vr, vy, Math.sin(theta) * vr),
          age: 0
        });
      }
    }

    spawnTicklePuff(fromPos) {
      for (let i = 0; i < 8; i++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 12), this.mats.whiteFeatherMat);
        puff.position.copy(fromPos).add(new THREE.Vector3((i % 3 - 1) * 0.15, 0.25, 0));
        this.scene.add(puff);
        this.ticklePuffs.push({ mesh: puff, age: 0, seed: i });
      }
    }

    update(dt, time, gameState) {
      const breathPhase = Math.sin(time * 1.65);

      // 1. Live Candle Flame & Stone Hearth Flicker (micro-oscillation ±0.08)
      const flicker = Math.sin(time * 11.3) * 0.045 + Math.cos(time * 17.7) * 0.035;
      this.candleLight.intensity = 1.12 + flicker;
      if (this.activeCandleFlame) {
        this.activeCandleFlame.scale.set(1.0 - flicker * 0.5, 1.0 + flicker * 1.1, 1.0 - flicker * 0.5);
        this.activeCandleFlame.rotation.z = Math.sin(time * 8.4) * 0.07;
      }
      this.fireplaceLight.intensity = 0.82 + Math.sin(time * 7.1) * 0.09 + Math.cos(time * 13.3) * 0.06;
      if (this.hearthEmberGlow) {
        this.hearthEmberGlow.scale.y = 0.44 + Math.sin(time * 7.1) * 0.05;
      }

      // 2. Exterior Night Stars Twinkle & Night Clouds Drift
      const starDummy = new THREE.Object3D();
      for (let i = 0; i < this.starSeeds.length; i++) {
        const st = this.starSeeds[i];
        const tw = st.baseScale * (0.76 + 0.28 * Math.sin(time * st.speed + st.phase));
        starDummy.position.set(st.x, st.y, st.z);
        starDummy.scale.setScalar(tw);
        starDummy.updateMatrix();
        this.starsInst.setMatrixAt(i, starDummy.matrix);
      }
      this.starsInst.instanceMatrix.needsUpdate = true;

      for (let c = 0; c < this.nightClouds.length; c++) {
        const cl = this.nightClouds[c];
        cl.mesh.position.x = cl.baseX + Math.sin(time * cl.speed + c * 2.1) * 0.85;
      }

      // 3. Giant Blush Redness & Nose Twitch across 4 Muzumuzu levels (0..3)
      const mz = gameState.muzumuzuLevel;
      const noseL = 0.72 - mz * 0.048;
      const noseC = 0.115 + mz * 0.042;
      const noseH = 36 - mz * 6;
      this.mats.giantNoseBlushMat.color.copy(oklchThreeColor(noseL, noseC, noseH));
      this.mats.giantCheekBlushMat.color.copy(oklchThreeColor(0.74 - mz * 0.038, 0.105 + mz * 0.036, 32 - mz * 4));

      const twitchAmp = mz * 0.035 + (gameState.earTwitchTimer > 0 ? 0.05 : 0);
      this.giantNoseGroup.rotation.z = Math.sin(time * (14 + mz * 6)) * twitchAmp;
      this.giantNoseGroup.scale.setScalar(1.0 + Math.sin(time * 10) * mz * 0.025);

      // Ear & eyebrow twitch on noise
      if (gameState.earTwitchTimer > 0) {
        const tw = Math.sin(time * 28) * 0.20;
        this.leftEar.rotation.z = tw;
        this.rightEar.rotation.z = -tw;
        this.leftEyeGroup.brow.position.y = -0.05;
        this.rightEyeGroup.brow.position.y = -0.05;
      } else {
        this.leftEar.rotation.z *= 0.85;
        this.rightEar.rotation.z *= 0.85;
        this.leftEyeGroup.brow.position.y = breathPhase * 0.02;
        this.rightEyeGroup.brow.position.y = breathPhase * 0.02;
      }

      // 4. Giant Posture, Breathing Chest/Duvet/Belly & 5-Fingered Hand Animations by Mode
      if (gameState.terminalState === null) {
        this.giantTorsoGroup.scale.set(1.0 + breathPhase * 0.022, 1.0 + breathPhase * 0.028, 1.0 + breathPhase * 0.036);
        this.giantMouth.scale.set(1.05, 0.55 + Math.max(0, breathPhase) * 0.36, 0.85);
        if (this.stage2Duvet) {
          this.stage2Duvet.position.y = breathPhase * 0.035;
        }
        if (this.stage3BellyDome) {
          this.stage3BellyDome.position.y = breathPhase * 0.022;
        }
        this.giantLeftArm.position.y = this.giantLeftArmBasePos.y + breathPhase * 0.008;
        this.giantRightArm.position.y = this.giantRightArmBasePos.y + breathPhase * 0.008;
      } else if (gameState.terminalState === 'ENDING_SNEEZE') {
        const tEnd = gameState.endingElapsed;
        const sneezeKick = tEnd < 0.35 ? -0.25 : Math.exp(-(tEnd - 0.35) * 3.2) * 0.55;
        this.giantHead.rotation.x = 0.25 + sneezeKick;
        this.giantMouth.scale.set(1.45, 1.15, 0.95);
      } else if (gameState.terminalState === 'ENDING_LAUGH_FRIENDS') {
        const laughBounce = Math.abs(Math.sin(time * 9.5));
        this.giantTorsoGroup.position.y = laughBounce * 0.14;
        this.giantHead.rotation.z = Math.sin(time * 5.0) * 0.12;
        this.giantMouth.scale.set(1.5, 0.95 + laughBounce * 0.35, 0.9);
        // Raise Giant's 5-fingered right hand holding the brass hand-mirror up toward his laughing face!
        this.giantRightArm.position.set(2.05, 0.72 + Math.sin(time * 4) * 0.06, -1.05);
        this.giantRightArm.rotation.set(0.32, -0.58, 0.10);
      } else if (gameState.terminalState === 'ENDING_ANGRY_CHASE') {
        const puff = 1.28 + Math.sin(time * 12) * 0.08;
        this.leftCheek.scale.set(1.12 * puff, 0.88 * puff, 0.62 * puff);
        this.rightCheek.scale.set(1.12 * puff, 0.88 * puff, 0.62 * puff);
        this.giantLeftArm.position.y = this.giantLeftArmBasePos.y + Math.abs(Math.sin(time * 9.0)) * 0.55;
        this.giantRightArm.position.y = this.giantRightArmBasePos.y + Math.abs(Math.cos(time * 9.0)) * 0.55;
        this.giantHead.rotation.y = Math.sin(time * 4.5) * 0.22;
      }

      this._updateGiantUpperSleeves();

      // 5. 5-tier Thin-Film Snot-Bubble update
      const tierScales = [0.18, 0.28, 0.46, 0.64, 0.82, 1.0];
      const tScale = tierScales[Math.max(0, Math.min(5, gameState.sleepTier))];
      if (this.sleepBubble.mesh.visible) {
        this.sleepBubble.update(dt, time, tScale, breathPhase);
      }

      // 6. Step all VerletCloth sheets (Tapestry, Giant Beard, Breadbasket Linen Napkin)
      const windVec = new THREE.Vector3(
        Math.sin(time * 1.1) * 0.42,
        0,
        Math.max(0, breathPhase) * 1.25 + (gameState.terminalState === 'ENDING_SNEEZE' && gameState.endingElapsed < 1.8 ? 14.0 : 0)
      );
      const mouseWorldPos = this.mouseGroup.position;
      for (let i = 0; i < this.verletCloths.length; i++) {
        this.verletCloths[i].update(dt, time, windVec, mouseWorldPos, 0.56);
      }

      // 7. Subtle Hiding-Spot Firefly Motes (twinkle ONLY when mouse is close or Giant's sleep bubble shrinks!)
      for (let h = 0; h < this.activeHidingSpots.length; h++) {
        const hs = this.activeHidingSpots[h];
        const dist = mouseWorldPos.distanceTo(hs.pos);
        const alertBoost = gameState.sleepTier <= 3 ? 0.58 : 0.0;
        const nearBoost = dist < 1.95 ? (1.0 - dist / 1.95) * 0.72 : 0.0;
        const targetOp = Math.min(0.76, Math.max(alertBoost, nearBoost));
        hs.fireflyMat.opacity += (targetOp - hs.fireflyMat.opacity) * Math.min(1, dt * 6.0);

        if (hs.fireflyMat.opacity > 0.01) {
          for (let f = 0; f < hs.fireflies.length; f++) {
            const ff = hs.fireflies[f];
            const a = ff.ang + time * 1.25;
            const r = 0.62 + Math.sin(time * 2.4 + ff.phase) * 0.08;
            ff.mesh.position.set(
              Math.cos(a) * r,
              0.22 + Math.sin(time * 3.1 + ff.phase) * 0.12,
              Math.sin(a) * r
            );
            ff.mesh.scale.setScalar(0.75 + 0.35 * Math.sin(time * 5.0 + ff.phase));
          }
        }
      }

      // 8. Animate Stage Gate, Friend Bell & Moonlit Dust Sparkles
      if (this.stageGate && this.stageGate.root.visible) {
        this.stageGate.arrowCone.position.x = Math.sin(time * 5.0) * 0.14;
      }
      if (this.friendBellProp && this.friendBellProp.root.visible) {
        this.friendBellProp.bell.rotation.z = Math.sin(time * 6.5) * 0.18;
      }

      const dummy = new THREE.Object3D();
      for (let i = 0; i < this.dustSeeds.length; i++) {
        const s = this.dustSeeds[i];
        dummy.position.set(
          s.x + Math.sin(time * s.speed + s.phase) * 0.36,
          s.y + Math.cos(time * s.speed * 0.8 + s.phase) * 0.28,
          s.z
        );
        const pulse = 0.65 + 0.42 * Math.sin(time * 2.2 + s.phase);
        dummy.scale.setScalar(pulse);
        dummy.updateMatrix();
        this.dustInst.setMatrixAt(i, dummy.matrix);
      }
      this.dustInst.instanceMatrix.needsUpdate = true;

      // 9. Update Sound Ripples, Pop Droplets, and Tickle Puffs
      for (let i = this.soundRipples.length - 1; i >= 0; i--) {
        const sr = this.soundRipples[i];
        sr.age += dt * 1.9;
        const sc = 1 + sr.age * sr.maxScale;
        sr.mesh.scale.set(sc, sc, 1);
        sr.mesh.material.opacity = Math.max(0, 0.82 * (1 - sr.age));
        if (sr.age >= 1.0) {
          this.scene.remove(sr.mesh);
          this.soundRipples.splice(i, 1);
        }
      }

      for (let i = this.popDroplets.length - 1; i >= 0; i--) {
        const pd = this.popDroplets[i];
        pd.age += dt;
        pd.vel.y -= 6.5 * dt;
        pd.mesh.position.addScaledVector(pd.vel, dt);
        pd.mesh.scale.setScalar(Math.max(0.01, 1 - pd.age * 0.85));
        if (pd.age >= 1.15) {
          this.scene.remove(pd.mesh);
          this.popDroplets.splice(i, 1);
        }
      }

      for (let i = this.ticklePuffs.length - 1; i >= 0; i--) {
        const tp = this.ticklePuffs[i];
        tp.age += dt;
        tp.mesh.position.y += dt * 1.3;
        tp.mesh.position.z -= dt * 1.4;
        tp.mesh.scale.setScalar(Math.max(0.01, 1 - tp.age * 0.9));
        if (tp.age >= 1.05) {
          this.scene.remove(tp.mesh);
          this.ticklePuffs.splice(i, 1);
        }
      }

      // 10. Dynamic Perspective Camera
      const wideZ = this.cameraWideMode ? 2.05 : 0.0;
      const wideY = this.cameraWideMode ? 1.25 : 0.0;
      const bellyCamSway = gameState.stage === 3 ? breathPhase * 0.11 : 0.0;

      const focusShiftX = THREE.MathUtils.clamp(this.mouseGroup.position.x * 0.22, -0.95, 0.95);
      const focusShiftZ = THREE.MathUtils.clamp(this.mouseGroup.position.z * 0.15, -0.55, 0.55);

      this.cameraTargetPos.set(
        this.cameraBasePos.x + focusShiftX + this.cameraOrbitOffset.x * 2.2,
        this.cameraBasePos.y + wideY + bellyCamSway + this.cameraOrbitOffset.y * 1.35,
        this.cameraBasePos.z + wideZ + focusShiftZ
      );
      this.camera.position.lerp(this.cameraTargetPos, Math.min(1, dt * 4.5));

      const lookDest = new THREE.Vector3(
        this.cameraLookBase.x + focusShiftX * 0.50,
        this.cameraLookBase.y + bellyCamSway * 0.45,
        this.cameraLookBase.z + focusShiftZ * 0.40
      );
      this.cameraLookCur.lerp(lookDest, Math.min(1, dt * 5.5));
      this.camera.lookAt(this.cameraLookCur);

      this.renderer.render(this.scene, this.camera);
    }
  }

  global.CastleWorld = {
    CastleWorld,
    STAGE_TREASURE_SPECS,
    PRANK_SLOTS_SPEC,
    HIDING_SPOTS_SPEC
  };
})(window);
