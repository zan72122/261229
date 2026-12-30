/**
 * js/world.js
 * True-3D Castle World v3:
 * - Natural Storybook Giant Proportions (0.72x head scale, 5.8m shoulders, seamless 32-ring continuous shoulder-to-wrist sleeves,
 *   gathered wool nightcap brim, thin curved lapels/collar wings, Stage 1 carved high-back giant armchair & under-table legs,
 *   Stage 2 large 28x24 sculpted quilted duvet & folded linen sheet collar, Stage 3 continuous belly-to-chest-to-chin flow)
 * - Harmonious Unequal-Width 7-Plank Aged Oak Feast Table (depths [1.04, 0.72, 1.12, 0.78, 0.96, 0.68, 0.80], random U-flips, zero zebra stripes)
 * - Floor-Grounded Stone Hearth (y = -3.10 piers & hearth slab, recessed dark soot firebox in front of back wall, cast-iron grate,
 *   crossed charred logs & low ember chunks — ZERO floating beige disc or floating foreground ladle!)
 * - Teardrop Thin-Film Nostril Snot-Bubble (baseRadius 0.46, right nostril tip, diagonal outward inflation, ±22% breath pulse)
 * - Cozy Cloth-Lined Wicker Treasure Mini-Basket with Half-Open Woven Hood, Curved Hay Strands & Starter Nibbled Cheese Signifier
 * - Distance-Attenuated Hero SpotLight + Real Shadow-Casting Candlestick PointLight + Curved-Surface 8x8 Contact AO Decals
 */
(function (global) {
  'use strict';

  const { oklchHex, oklchCss, oklchThreeColor } = global.TextureSystem;
  const {
    RoomEnvironment,
    applyBoxUVs,
    createRoundedBoxGeometry,
    createContactShadow,
    createSurfaceContactShadow,
    updateSurfaceContactShadow,
    PropBuilders
  } = global.GeometryEnv;
  const { VerletCloth, VerletBubble } = global.VerletPhysics;

  // Exact item manifest matching 核の指示文 (6 types, 18 total across 3 stages: 6 + 6 + 6)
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
  // Face 7 slots scale automatically with giantHead (0.72x); p3_chest_ribbon sits flush on open-collar V-neck surface in Stage 3!
  const PRANK_SLOTS_SPEC = [
    // Stage 2 (3 spots)
    { id: 'p2_cheek_left', stage: 2, toolType: 'crayon', category: 'cheek_doodle', isTickle: false, localOffset: [-0.84, -0.12, 1.22] },
    { id: 'p2_cheek_right', stage: 2, toolType: 'crayon', category: 'cheek_doodle', isTickle: false, localOffset: [0.84, -0.12, 1.22] },
    { id: 'p2_chin_ribbon', stage: 2, toolType: 'ribbon', category: 'ribbon_deco', isTickle: false, localOffset: [0.0, -0.80, 1.18] },
    // Stage 3 (5 spots)
    { id: 'p3_chest_ribbon', stage: 3, toolType: 'ribbon', category: 'ribbon_deco', isTickle: false, localOffset: [0.0, -1.02, 2.42] },
    { id: 'p3_mustache', stage: 3, toolType: 'crayon', category: 'mustache_glasses', isTickle: true, localOffset: [0.0, -0.32, 1.32] },
    { id: 'p3_glasses', stage: 3, toolType: 'crayon', category: 'mustache_glasses', isTickle: false, localOffset: [0.0, 0.32, 1.30] },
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
      this.renderer.toneMappingExposure = 1.06;
      if (THREE.sRGBEncoding) {
        this.renderer.outputEncoding = THREE.sRGBEncoding;
      }

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(oklchHex(0.06, 0.035, 268));
      // Deep nocturnal fog so distant corners & under-furniture alcoves rest at genuine OKLCH L < 0.12
      this.scene.fog = new THREE.FogExp2(oklchHex(0.07, 0.035, 268), 0.017);

      const pmrem = new THREE.PMREMGenerator(this.renderer);
      pmrem.compileEquirectangularShader();
      this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      this.scene.environment = this.envRT.texture;
      pmrem.dispose();

      // 45-deg FOV framing front table apron, Giant's full sleeping upper body & armchair, up to the Gothic window apex
      this.camera = new THREE.PerspectiveCamera(45, width / height, 0.15, 110);
      this.cameraBasePos = new THREE.Vector3(-0.18, 5.12, 8.55);
      this.cameraTargetPos = new THREE.Vector3(-0.18, 5.12, 8.55);
      this.cameraLookBase = new THREE.Vector3(0.12, 0.78, -1.08);
      this.cameraLookCur = new THREE.Vector3(0.12, 0.78, -1.08);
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
      this.teaSteamWisps = [];
      this.hearthEmberChunks = [];
      this.nightClouds = [];
      this.starSeeds = [];
      this.activeCandleFlame = null;

      this._surfaceFnBound = (x, z) => this.getPlaySurfaceY(x, z);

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
      return 0.025 - Math.pow(Math.min(1.35, rSq), 1.35) * 0.16;
    }

    _buildSkyGradientAndLights() {
      // 1. Restrained Warm Directional Fill (intensity lowered 1.58 -> 0.58 so far walls fall off into rich darkness!)
      this.keyLight = new THREE.DirectionalLight(oklchHex(0.85, 0.10, 72), 0.58);
      this.keyLight.position.set(-5.2, 8.8, 5.6);
      this.keyLight.target.position.set(0, 0.4, -1.0);
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.near = 1.2;
      this.keyLight.shadow.camera.far = 23.0;
      const d = 6.2;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.0002;
      this.keyLight.shadow.normalBias = 0.004;
      this.scene.add(this.keyLight, this.keyLight.target);

      // 2. Primary Distance-Attenuated Warm Hero SpotLight (2048x2048 shadow, illuminates table/bed & Giant while corners stay L < 0.12)
      this.heroSpotLight = new THREE.SpotLight(
        oklchHex(0.86, 0.11, 70),
        2.25,
        18.5,
        Math.PI * 0.34,
        0.74,
        1.7
      );
      this.heroSpotLight.position.set(-4.4, 7.6, 4.8);
      this.heroSpotLight.target.position.set(0.2, 0.4, -1.2);
      this.heroSpotLight.castShadow = true;
      this.heroSpotLight.shadow.mapSize.set(2048, 2048);
      this.heroSpotLight.shadow.camera.near = 1.8;
      this.heroSpotLight.shadow.camera.far = 19.0;
      this.heroSpotLight.shadow.bias = -0.00018;
      this.heroSpotLight.shadow.normalBias = 0.005;
      this.scene.add(this.heroSpotLight, this.heroSpotLight.target);

      // 3. Shadow-Casting Cool Moonlit Rim DirectionalLight streaming through the Gothic Window
      this.moonRim = new THREE.DirectionalLight(oklchHex(0.75, 0.09, 250), 0.92);
      this.moonRim.position.set(1.5, 4.65, -13.5);
      this.moonRim.target.position.set(-0.3, 0.25, 0.0);
      this.moonRim.castShadow = true;
      this.moonRim.shadow.mapSize.set(1024, 1024);
      this.moonRim.shadow.camera.near = 1.5;
      this.moonRim.shadow.camera.far = 24.0;
      const dm = 5.8;
      this.moonRim.shadow.camera.left = -dm;
      this.moonRim.shadow.camera.right = dm;
      this.moonRim.shadow.camera.top = dm;
      this.moonRim.shadow.camera.bottom = -dm;
      this.moonRim.shadow.bias = -0.00025;
      this.moonRim.shadow.normalBias = 0.005;
      this.scene.add(this.moonRim, this.moonRim.target);

      // 4. Shadow-Casting Brass Candlestick PointLight (casts real flickering radial shadows across dishes & pouches!)
      this.candleLight = new THREE.PointLight(oklchHex(0.83, 0.16, 66), 1.18, 8.2, 2.0);
      this.candleLight.position.set(-2.68, 1.52, -1.72);
      this.candleLight.castShadow = true;
      this.candleLight.shadow.mapSize.set(512, 512);
      this.candleLight.shadow.camera.near = 0.22;
      this.candleLight.shadow.camera.far = 8.0;
      this.candleLight.shadow.bias = -0.0006;
      this.scene.add(this.candleLight);

      // 5. Floor-Grounded Left-Wall Stone Hearth Ember PointLight (y = -2.25 on hearth floor!)
      this.fireplaceLight = new THREE.PointLight(oklchHex(0.72, 0.18, 46), 0.78, 9.8, 2.0);
      this.fireplaceLight.position.set(-6.05, -2.25, -7.35);
      this.scene.add(this.fireplaceLight);

      // 6. Gentle Cozy Treasure-Basket Local Warmth
      this.burrowLight = new THREE.PointLight(oklchHex(0.78, 0.14, 70), 0.36, 3.5, 2.0);
      this.burrowLight.position.set(-3.20, 0.58, 1.48);
      this.scene.add(this.burrowLight);

      // 7. Restrained Nocturnal HemisphereLight (intensity 0.15 preserves deep L < 0.12 darks!)
      this.hemiLight = new THREE.HemisphereLight(
        oklchHex(0.30, 0.055, 265),
        oklchHex(0.11, 0.035, 50),
        0.15
      );
      this.scene.add(this.hemiLight);
    }

    _buildCastleArchitecture() {
      const archGroup = new THREE.Group();
      this.scene.add(archGroup);

      // 1. Stone Flagstone Castle Floor at y = -3.10
      const floorGeom = new THREE.PlaneGeometry(42, 36);
      floorGeom.rotateX(-Math.PI / 2);
      const castleFloor = new THREE.Mesh(floorGeom, this.mats.castleFloorMat);
      castleFloor.position.y = -3.10;
      castleFloor.receiveShadow = true;
      archGroup.add(castleFloor);

      // Side Room Masonry Return Walls
      const leftReturnWall = new THREE.Mesh(createRoundedBoxGeometry(1.1, 13.0, 18.0, 0.12, 4), this.mats.castleWallMat);
      leftReturnWall.position.set(-8.8, 2.6, -1.0);
      leftReturnWall.receiveShadow = true;
      const rightReturnWall = new THREE.Mesh(createRoundedBoxGeometry(1.1, 13.0, 18.0, 0.12, 4), this.mats.castleWallMat);
      rightReturnWall.position.set(8.8, 2.6, -1.0);
      rightReturnWall.receiveShadow = true;
      archGroup.add(leftReturnWall, rightReturnWall);

      // 2. Back Castle Wall with Pointed Gothic Lancet Window Opening (apexY = 3.55 frames Moon cleanly in upper-left lancet!)
      const centerWallShape = new THREE.Shape();
      centerWallShape.moveTo(-4.6, -3.2);
      centerWallShape.lineTo(4.6, -3.2);
      centerWallShape.lineTo(4.6, 8.2);
      centerWallShape.lineTo(-4.6, 8.2);
      centerWallShape.closePath();

      const winW = 2.86;
      const sillY = 0.68;
      const springY = 2.26;
      const apexY = 3.55;

      const gothicHole = new THREE.Path();
      gothicHole.moveTo(-winW, sillY);
      gothicHole.lineTo(winW, sillY);
      gothicHole.lineTo(winW, springY);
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

      const leftWallWing = new THREE.Mesh(createRoundedBoxGeometry(5.6, 11.4, 1.0, 0.08, 4), this.mats.castleWallMat);
      leftWallWing.position.set(-7.3, 2.5, -8.58);
      leftWallWing.castShadow = true;
      leftWallWing.receiveShadow = true;

      const rightWallWing = new THREE.Mesh(createRoundedBoxGeometry(5.6, 11.4, 1.0, 0.08, 4), this.mats.castleWallMat);
      rightWallWing.position.set(7.3, 2.5, -8.58);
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

      const keystone = new THREE.Mesh(createRoundedBoxGeometry(0.42, 0.52, 1.28, 0.06, 4), this.mats.carvedStoneMat);
      keystone.position.set(0, apexY + 0.22, -8.56);
      keystone.castShadow = true;
      const stoneSill = new THREE.Mesh(createRoundedBoxGeometry(6.58, 0.22, 1.42, 0.05, 4), this.mats.carvedStoneMat);
      stoneSill.position.set(0, sillY - 0.08, -8.50); // top surface strictly at y = 0.71
      stoneSill.castShadow = true;
      stoneSill.receiveShadow = true;
      archGroup.add(keystone, stoneSill);

      // 4. Gothic Window Mullions & Tall Lancet Tracery (leaves upper-left lancet [-1.42..0.0, 1.52..3.06] wide open for Moon!)
      const traceryGroup = new THREE.Group();
      traceryGroup.position.z = -8.55;
      archGroup.add(traceryGroup);

      const addMullion = (w, h, x, y) => {
        const bar = new THREE.Mesh(createRoundedBoxGeometry(w, h, 0.16, 0.025, 3), this.mats.darkTimberMat);
        bar.position.set(x, y, 0);
        bar.castShadow = true;
        traceryGroup.add(bar);
      };
      addMullion(0.11, apexY - sillY, 0.0, (sillY + apexY) * 0.5);
      addMullion(0.085, 2.42, -1.44, sillY + 1.21);
      addMullion(0.085, 2.42, 1.44, sillY + 1.21);
      addMullion(5.72, 0.09, 0.0, 1.48);

      const oculus = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.042, 14, 28), this.mats.darkTimberMat);
      oculus.position.set(0, 3.06, 0);
      oculus.castShadow = true;
      const subArchL = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.040, 12, 24, Math.PI), this.mats.darkTimberMat);
      subArchL.position.set(-0.72, 2.34, 0);
      subArchL.castShadow = true;
      const subArchR = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.040, 12, 24, Math.PI), this.mats.darkTimberMat);
      subArchR.position.set(0.72, 2.34, 0);
      subArchR.castShadow = true;
      traceryGroup.add(oculus, subArchL, subArchR);

      // Stone Window Sill Props at (1.85, 0.71, -8.32): Unlit Brass Lantern + 2 Stacked Antique Tomes catching moonlight!
      this._buildWindowSillProps(archGroup, 0.71);

      // 5. Heavy Midnight-Indigo Velvet Window Curtains, Brass Rod & Gold Tassel Tiebacks
      const curtainRod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 6.9, 20), this.mats.brassAccentMat);
      curtainRod.rotation.z = Math.PI / 2;
      curtainRod.position.set(0, 3.78, -7.86);
      curtainRod.castShadow = true;
      archGroup.add(curtainRod);

      [-3.50, 3.50].forEach((fx) => {
        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14), this.mats.brassAccentMat);
        finial.position.set(fx, 3.78, -7.86);
        archGroup.add(finial);
      });

      [-1, 1].forEach((side) => {
        const drapeGeom = new THREE.CylinderGeometry(0.38, 0.52, 3.40, 28, 18, false);
        const dPos = drapeGeom.attributes.position;
        for (let i = 0; i < dPos.count; i++) {
          let x = dPos.getX(i);
          const y = dPos.getY(i);
          let z = dPos.getZ(i);
          const t = (y + 1.70) / 3.40;
          const ang = Math.atan2(z, x);
          const cinch = 1.0 - 0.42 * Math.exp(-Math.pow((t - 0.36) * 4.5, 2));
          const pleat = 1.0 + Math.sin(ang * 7.0) * 0.16;
          const sweepX = -side * Math.sin(t * Math.PI) * 0.24;
          x = x * cinch * pleat + sweepX;
          z = z * 0.52 * cinch * pleat;
          dPos.setXYZ(i, x, y, z);
        }
        drapeGeom.computeVertexNormals();
        const drape = new THREE.Mesh(drapeGeom, this.mats.windowCurtainMat);
        drape.position.set(side * 2.94, 2.06, -7.88);
        drape.castShadow = true;
        drape.receiveShadow = true;
        archGroup.add(drape);

        const tie = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 12, 22), this.mats.goldTreasureMat);
        tie.rotation.x = Math.PI / 2;
        tie.scale.set(1.0, 0.65, 1.0);
        tie.position.set(side * 2.76, 1.56, -7.86);
        const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.24, 16), this.mats.goldTreasureMat);
        tassel.position.set(side * 2.56, 1.40, -7.76);
        archGroup.add(tie, tassel);
      });

      // 6. Exterior Night Sky World with Unobstructed Upper-Left Lancet Moon Framing
      this._buildWindowExteriorWorld(archGroup);

      // 7. Floor-Grounded Left Back Wall Stone Fireplace Hearth & Royal Tapestry
      this._buildLeftHearthAndTapestry(archGroup);

      // 8. Right Back Wall 2-Tier Oak Shelf with Multi-Part Leather/Gold-Foil Tomes + Grounded Oak Sideboard & Wine Barrel Below
      this._buildRightTwoTierBookshelf(archGroup);

      // 9. Gossamer Diagonal Moonlight Shafts & Floating Moonlit Dust Sparkles
      this._buildMoonlightShaftsAndDust(archGroup);
    }

    _buildWindowSillProps(parent, sillTopY) {
      const sillProps = new THREE.Group();
      sillProps.position.set(1.92, sillTopY, -8.28);
      parent.add(sillProps);

      sillProps.add(createContactShadow(0.58, 0.38, 0.76, 0.004));

      // Two stacked antique leather-bound folios with cream paper fore-edges
      const addFolio = (w, h, d, y, rotY, hue, L) => {
        const book = new THREE.Group();
        book.position.set(-0.22, y, 0.02);
        book.rotation.y = rotY;
        const coverMat = this.mats.bookCoverMat.clone();
        coverMat.color = oklchThreeColor(L, 0.11, hue);
        const cover = new THREE.Mesh(createRoundedBoxGeometry(w, h, d, 0.018, 3), coverMat);
        cover.position.y = h * 0.5;
        cover.castShadow = cover.receiveShadow = true;
        const pages = new THREE.Mesh(createRoundedBoxGeometry(w * 0.93, h * 0.76, d * 0.92, 0.008, 3), this.mats.pillowLinenMat);
        pages.position.set(0.015, h * 0.5, 0);
        book.add(cover, pages);
        sillProps.add(book);
      };
      addFolio(0.62, 0.11, 0.44, 0.0, 0.18, 22, 0.42);
      addFolio(0.54, 0.095, 0.38, 0.11, -0.14, 248, 0.38);

      // Unlit turned brass lantern bathing in cool moonlight rim
      const lantern = new THREE.Group();
      lantern.position.set(0.28, 0.0, -0.04);
      const basePts = [
        new THREE.Vector2(0.005, 0.0), new THREE.Vector2(0.18, 0.0),
        new THREE.Vector2(0.16, 0.08), new THREE.Vector2(0.005, 0.08)
      ];
      const lBase = new THREE.Mesh(new THREE.LatheGeometry(basePts, 20), this.mats.brassAccentMat);
      const lGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.125, 0.32, 18), this.mats.pepperGlassMat);
      lGlass.position.y = 0.24;
      const capPts = [
        new THREE.Vector2(0.005, 0.40), new THREE.Vector2(0.18, 0.40),
        new THREE.Vector2(0.08, 0.54), new THREE.Vector2(0.04, 0.60),
        new THREE.Vector2(0.005, 0.62)
      ];
      const lCap = new THREE.Mesh(new THREE.LatheGeometry(capPts, 20), this.mats.brassAccentMat);
      const lRing = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 10, 18), this.mats.brassAccentMat);
      lRing.position.y = 0.66;
      lBase.castShadow = lCap.castShadow = true;
      lantern.add(lBase, lGlass, lCap, lRing);
      sillProps.add(lantern);
    }

    _buildWindowExteriorWorld(parent) {
      // A. Curved Nocturnal Sky Backdrop (z = -27.2, fog: false)
      const skyCanvas = document.createElement('canvas');
      skyCanvas.width = 1024;
      skyCanvas.height = 512;
      const sCtx = skyCanvas.getContext('2d');

      const skyGrad = sCtx.createLinearGradient(0, 0, 0, 512);
      skyGrad.addColorStop(0.0, oklchCss(0.06, 0.042, 266));
      skyGrad.addColorStop(0.38, oklchCss(0.13, 0.065, 258));
      skyGrad.addColorStop(0.70, oklchCss(0.20, 0.070, 252));
      skyGrad.addColorStop(1.0, oklchCss(0.25, 0.055, 274));
      sCtx.fillStyle = skyGrad;
      sCtx.fillRect(0, 0, 1024, 512);

      const moonWash = sCtx.createRadialGradient(465, 235, 12, 465, 235, 330);
      moonWash.addColorStop(0.0, 'rgba(185, 220, 255, 0.28)');
      moonWash.addColorStop(0.45, 'rgba(120, 165, 240, 0.10)');
      moonWash.addColorStop(1.0, 'rgba(28, 42, 86, 0.0)');
      sCtx.fillStyle = moonWash;
      sCtx.fillRect(0, 0, 1024, 512);

      const skyTex = new THREE.CanvasTexture(skyCanvas);
      if (THREE.sRGBEncoding) skyTex.encoding = THREE.sRGBEncoding;

      const skyBackdropGeom = new THREE.PlaneGeometry(34, 15, 24, 8);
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

      const skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(56, 28, 20),
        new THREE.MeshBasicMaterial({ color: oklchHex(0.06, 0.038, 266), side: THREE.BackSide, fog: false })
      );
      parent.add(skyDome);

      // B. 96 Crisp Twinkling 3D Stars
      const starGeom = new THREE.OctahedronGeometry(0.062, 0);
      const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
      this.starsInst = new THREE.InstancedMesh(starGeom, starMat, 96);
      const dummy = new THREE.Object3D();
      const sColor = new THREE.Color();
      this.starSeeds = [];

      for (let i = 0; i < 96; i++) {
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

        if (i % 4 === 0) sColor.setHex(oklchHex(0.92, 0.055, 240));
        else if (i % 4 === 1) sColor.setHex(oklchHex(0.94, 0.055, 85));
        else sColor.setHex(0xf6f9ff);
        this.starsInst.setColorAt(i, sColor);
      }
      this.starsInst.instanceMatrix.needsUpdate = true;
      if (this.starsInst.instanceColor) this.starsInst.instanceColor.needsUpdate = true;
      parent.add(this.starsInst);

      // C. Cratered Luminous Moon & Halo framed cleanly inside the Upper-Left Gothic Lancet Arch across ALL 3 stages & Wide Camera!
      const moonCanvas = document.createElement('canvas');
      moonCanvas.width = 256;
      moonCanvas.height = 256;
      const mCtx = moonCanvas.getContext('2d');
      mCtx.fillStyle = oklchCss(0.95, 0.038, 88);
      mCtx.fillRect(0, 0, 256, 256);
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
        new THREE.SphereGeometry(0.74, 32, 24),
        new THREE.MeshBasicMaterial({ map: moonTex, fog: false })
      );
      moonMesh.position.set(-1.18, 0.14, -24.5);
      moonMesh.rotation.y = -0.45;
      parent.add(moonMesh);

      const haloCanvas = document.createElement('canvas');
      haloCanvas.width = 512;
      haloCanvas.height = 512;
      const hCtx = haloCanvas.getContext('2d');
      const hGrad = hCtx.createRadialGradient(256, 256, 22, 256, 256, 252);
      hGrad.addColorStop(0.0, 'rgba(255, 248, 226, 0.62)');
      hGrad.addColorStop(0.18, 'rgba(220, 236, 255, 0.34)');
      hGrad.addColorStop(0.45, 'rgba(132, 178, 248, 0.15)');
      hGrad.addColorStop(0.75, 'rgba(84, 125, 210, 0.05)');
      hGrad.addColorStop(1.0, 'rgba(30, 50, 110, 0.0)');
      hCtx.fillStyle = hGrad;
      hCtx.fillRect(0, 0, 512, 512);
      const haloTex = new THREE.CanvasTexture(haloCanvas);

      const moonHalo = new THREE.Mesh(
        new THREE.PlaneGeometry(8.2, 8.2),
        new THREE.MeshBasicMaterial({
          map: haloTex,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          fog: false
        })
      );
      moonHalo.position.set(-1.18, 0.14, -24.8);
      parent.add(moonHalo);

      // D. Drifting Silver-Rimmed Nocturnal Clouds
      const cloudCanvas = document.createElement('canvas');
      cloudCanvas.width = 512;
      cloudCanvas.height = 192;
      const cCtx = cloudCanvas.getContext('2d');
      const puffs = [
        [115, 118, 72], [185, 96, 86], [268, 88, 92], [352, 104, 78], [412, 122, 58]
      ];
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
        { x: -2.3, y: -0.68, z: -22.4, w: 5.4, h: 1.4, speed: 0.11, op: 0.48 },
        { x: 2.3, y: 0.05, z: -22.8, w: 5.4, h: 1.5, speed: 0.08, op: 0.46 },
        { x: 1.1, y: 1.25, z: -23.2, w: 4.5, h: 1.25, speed: 0.06, op: 0.34 }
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

      // E. Distant Moonlit Castle Spires, Battlements & Pine Ridge Silhouette (z = -17.5)
      const ridgeGroup = new THREE.Group();
      ridgeGroup.position.set(0, 0, -17.5);
      parent.add(ridgeGroup);

      const silhouetteMat = new THREE.MeshBasicMaterial({
        color: oklchHex(0.13, 0.045, 264),
        fog: false
      });
      const moonEdgeMat = new THREE.MeshBasicMaterial({
        color: oklchHex(0.23, 0.065, 254),
        fog: false
      });

      const hillShape = new THREE.Shape();
      hillShape.moveTo(-12.0, -4.2);
      hillShape.lineTo(12.0, -4.2);
      hillShape.lineTo(12.0, -0.85);
      hillShape.quadraticCurveTo(7.0, -0.25, 3.2, -0.92);
      hillShape.quadraticCurveTo(-0.5, -1.35, -3.6, -0.68);
      hillShape.quadraticCurveTo(-7.2, -0.15, -12.0, -0.95);
      hillShape.closePath();
      const hillMesh = new THREE.Mesh(new THREE.ShapeGeometry(hillShape), silhouetteMat);
      ridgeGroup.add(hillMesh);

      const towerSpecs = [
        { x: -2.25, baseY: -1.95, w: 0.80, h: 1.42, roofH: 0.88 },
        { x: -1.20, baseY: -2.10, w: 1.12, h: 1.18, roofH: 0.62 },
        { x: 0.45, baseY: -1.92, w: 0.74, h: 1.58, roofH: 0.92 },
        { x: 2.15, baseY: -2.02, w: 0.76, h: 1.38, roofH: 0.84 }
      ];
      const warmWinMat = new THREE.MeshBasicMaterial({ color: 0xffcf78, fog: false });

      towerSpecs.forEach((ts, idx) => {
        const towerBody = new THREE.Mesh(new THREE.CylinderGeometry(ts.w * 0.5, ts.w * 0.54, ts.h, 16), idx % 2 === 0 ? moonEdgeMat : silhouetteMat);
        towerBody.position.set(ts.x, ts.baseY + ts.h * 0.5, 0.1 + idx * 0.05);
        const spireRoof = new THREE.Mesh(new THREE.ConeGeometry(ts.w * 0.64, ts.roofH, 16), silhouetteMat);
        spireRoof.position.set(ts.x, ts.baseY + ts.h + ts.roofH * 0.5, 0.1 + idx * 0.05);
        ridgeGroup.add(towerBody, spireRoof);

        const litWin = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.19), warmWinMat);
        litWin.position.set(ts.x + (idx % 2 === 0 ? -0.06 : 0.06), ts.baseY + ts.h * 0.66, 0.58);
        ridgeGroup.add(litWin);
      });

      for (let p = 0; p < 14; p++) {
        const px = -4.6 + p * 0.72 + (p % 3) * 0.14;
        if (Math.abs(px + 1.1) < 1.45) continue;
        const py = -1.55 + Math.sin(p * 1.9) * 0.24;
        const ph = 0.75 + (p % 4) * 0.18;
        const pine = new THREE.Mesh(new THREE.ConeGeometry(0.28 + (p % 3) * 0.05, ph, 10), silhouetteMat);
        pine.position.set(px, py + ph * 0.5, 0.05);
        ridgeGroup.add(pine);
      }
    }

    _buildLeftHearthAndTapestry(parent) {
      // Floor-Grounded Stone Fireplace Hearth at (x = -6.05, z = -7.96)
      // ZERO floating hearthEmberGlow sphere! Piers & hearthSlab rest firmly on castle floor y = -3.10!
      const hearthGroup = new THREE.Group();
      hearthGroup.position.set(-6.05, 0, -7.96);
      parent.add(hearthGroup);

      // Stone hearth floor slab (y = -3.10 .. -2.84) + floor contact AO
      const hearthSlab = new THREE.Mesh(createRoundedBoxGeometry(3.45, 0.26, 1.55, 0.05, 4), this.mats.carvedStoneMat);
      hearthSlab.position.set(0, -2.97, 0.24);
      hearthSlab.castShadow = hearthSlab.receiveShadow = true;
      const hearthSlabAO = createContactShadow(1.85, 0.88, 0.84, -3.092);
      hearthSlabAO.position.z = 0.24;
      hearthGroup.add(hearthSlab, hearthSlabAO);

      // Left & Right Stone Piers grounded from floor y = -3.10 up to y = +1.90 (height 5.0m, center y = -0.60)
      const leftPier = new THREE.Mesh(createRoundedBoxGeometry(0.70, 5.0, 1.06, 0.07, 4), this.mats.carvedStoneMat);
      leftPier.position.set(-1.14, -0.60, 0.08);
      leftPier.castShadow = leftPier.receiveShadow = true;

      const rightPier = new THREE.Mesh(createRoundedBoxGeometry(0.70, 5.0, 1.06, 0.07, 4), this.mats.carvedStoneMat);
      rightPier.position.set(1.14, -0.60, 0.08);
      rightPier.castShadow = rightPier.receiveShadow = true;

      const lintel = new THREE.Mesh(createRoundedBoxGeometry(3.18, 0.58, 1.14, 0.08, 4), this.mats.carvedStoneMat);
      lintel.position.set(0, 1.92, 0.10);
      lintel.castShadow = lintel.receiveShadow = true;

      const mantleShelf = new THREE.Mesh(createRoundedBoxGeometry(3.46, 0.20, 1.28, 0.05, 4), this.mats.darkTimberMat);
      mantleShelf.position.set(0, 2.28, 0.14);
      mantleShelf.castShadow = mantleShelf.receiveShadow = true;

      // Recessed Soot-Masonry Firebox Chamber strictly IN FRONT OF leftWallWing (world z = -8.04 .. -7.45 > -8.08!)
      const sootBrickMat = this.mats.castleWallMat.clone();
      sootBrickMat.name = 'sootFireboxMat';
      sootBrickMat.color = oklchThreeColor(0.06, 0.012, 260);
      sootBrickMat.roughness = 0.98;
      sootBrickMat.envMapIntensity = 0.04;

      const fireboxBack = new THREE.Mesh(new THREE.PlaneGeometry(1.68, 4.52), sootBrickMat);
      fireboxBack.position.set(0, -0.60, -0.08); // world z = -8.04 > -8.08
      fireboxBack.receiveShadow = true;

      const fireboxLeftCheek = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 4.52), sootBrickMat);
      fireboxLeftCheek.position.set(-0.79, -0.60, 0.24);
      fireboxLeftCheek.rotation.y = Math.PI * 0.46;

      const fireboxRightCheek = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 4.52), sootBrickMat);
      fireboxRightCheek.position.set(0.79, -0.60, 0.24);
      fireboxRightCheek.rotation.y = -Math.PI * 0.46;

      hearthGroup.add(leftPier, rightPier, lintel, mantleShelf, fireboxBack, fireboxLeftCheek, fireboxRightCheek);

      // Cast-iron fire-grate, 3 crossed charred firewood logs & 4 small irregular ember chunks on hearthSlab (y = -2.82 .. -2.48)
      [-0.46, 0.46].forEach((gx) => {
        const andiron = new THREE.Mesh(createRoundedBoxGeometry(0.08, 0.14, 0.72, 0.02, 3), this.mats.charcoalDoodleMat);
        andiron.position.set(gx, -2.77, 0.26);
        hearthGroup.add(andiron);
      });
      for (let b = 0; b < 3; b++) {
        const grateBar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.12, 10), this.mats.charcoalDoodleMat);
        grateBar.rotation.z = Math.PI / 2;
        grateBar.position.set(0, -2.69, 0.08 + b * 0.18);
        hearthGroup.add(grateBar);
      }

      const logSpecs = [
        { pos: [-0.08, -2.59, 0.22], rot: [0.06, 0.34, Math.PI * 0.48], len: 1.08, r: 0.115 },
        { pos: [0.10, -2.56, 0.30], rot: [-0.08, -0.42, Math.PI * 0.47], len: 1.02, r: 0.105 },
        { pos: [0.0, -2.49, 0.25], rot: [0.12, 0.08, Math.PI * 0.44], len: 0.92, r: 0.095 }
      ];
      logSpecs.forEach((ls) => {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(ls.r * 0.92, ls.r, ls.len, 14), this.mats.charcoalDoodleMat);
        log.position.set(ls.pos[0], ls.pos[1], ls.pos[2]);
        log.rotation.set(ls.rot[0], ls.rot[1], ls.rot[2]);
        log.castShadow = true;
        hearthGroup.add(log);
      });

      // Small irregular glowing ember coals nestled down on the hearth floor slab (y = -2.79 .. -2.70)
      const emberMat = new THREE.MeshStandardMaterial({
        color: oklchThreeColor(0.14, 0.05, 34),
        emissive: oklchThreeColor(0.54, 0.20, 38),
        emissiveIntensity: 1.35,
        roughness: 0.88,
        metalness: 0.02
      });
      this.hearthEmberMat = emberMat;
      [
        [-0.24, -2.76, 0.22, 0.11],
        [0.04, -2.75, 0.28, 0.13],
        [0.26, -2.77, 0.20, 0.10],
        [-0.06, -2.73, 0.16, 0.095]
      ].forEach(([ex, ey, ez, er], idx) => {
        const coal = new THREE.Mesh(new THREE.DodecahedronGeometry(er, 0), emberMat);
        coal.scale.set(1.25, 0.65, 0.95);
        coal.position.set(ex, ey, ez);
        coal.rotation.set(idx * 0.7, idx * 1.2, idx * 0.4);
        hearthGroup.add(coal);
        this.hearthEmberChunks.push(coal);
      });

      // Hammered Copper Kettle sitting on the mantle shelf (y = 2.38)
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
      copperPot.position.set(0.62, 2.38, 0.20);
      copperPot.castShadow = true;
      hearthGroup.add(copperPot);

      // Pleated Royal Tapestry Banner beside the Gothic window
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 2.15, 20), this.mats.brassAccentMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(-3.92, 3.24, -7.85);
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
      this.tapestryCloth.mesh.position.set(-3.92, 3.20, -7.80);
      parent.add(this.tapestryCloth.mesh);
      this.verletCloths.push(this.tapestryCloth);
    }

    _buildRightTwoTierBookshelf(parent) {
      const shelfX = 5.15;
      const shelfZ = -7.88;
      const shelfW = 3.45;

      [2.45, 1.25].forEach((sy) => {
        const board = new THREE.Mesh(createRoundedBoxGeometry(shelfW, 0.15, 0.86, 0.035, 4), this.mats.darkTimberMat);
        board.position.set(shelfX, sy - 0.075, shelfZ);
        board.castShadow = true;
        board.receiveShadow = true;
        parent.add(board);

        [-1.25, 1.25].forEach((bx) => {
          const bracket = new THREE.Mesh(createRoundedBoxGeometry(0.16, 0.42, 0.68, 0.03, 3), this.mats.darkTimberMat);
          bracket.position.set(shelfX + bx, sy - 0.34, shelfZ - 0.06);
          bracket.castShadow = true;
          parent.add(bracket);
        });
      });

      // Multi-part Leather-Bound Castle Tomes (Outer Cover + Cream Page Block + Raised Gold-Foil Spine Bands!)
      const bookEntries = [
        { x: 3.72, y: 2.45, w: 0.15, h: 0.68, d: 0.54, tilt: 0.0, hue: 18, L: 0.42, C: 0.14 },
        { x: 3.89, y: 2.45, w: 0.18, h: 0.78, d: 0.58, tilt: 0.0, hue: 252, L: 0.36, C: 0.13 },
        { x: 4.08, y: 2.45, w: 0.13, h: 0.62, d: 0.52, tilt: 0.0, hue: 148, L: 0.38, C: 0.12 },
        { x: 4.28, y: 2.45, w: 0.16, h: 0.72, d: 0.56, tilt: 0.18, hue: 48, L: 0.46, C: 0.11 },
        { x: 5.95, y: 2.45, w: 0.66, h: 0.15, d: 0.52, tilt: 0.0, hue: 28, L: 0.40, C: 0.13, horiz: true },
        { x: 5.93, y: 2.60, w: 0.58, h: 0.13, d: 0.48, tilt: 0.0, hue: 278, L: 0.38, C: 0.12, horiz: true },
        { x: 4.45, y: 1.25, w: 0.19, h: 0.82, d: 0.58, tilt: -0.14, hue: 14, L: 0.44, C: 0.15 },
        { x: 4.66, y: 1.25, w: 0.14, h: 0.70, d: 0.54, tilt: 0.0, hue: 76, L: 0.48, C: 0.12 },
        { x: 4.83, y: 1.25, w: 0.21, h: 0.86, d: 0.60, tilt: 0.0, hue: 235, L: 0.34, C: 0.13 },
        { x: 5.04, y: 1.25, w: 0.15, h: 0.66, d: 0.52, tilt: 0.0, hue: 348, L: 0.40, C: 0.14 },
        { x: 5.21, y: 1.25, w: 0.17, h: 0.76, d: 0.56, tilt: 0.12, hue: 156, L: 0.38, C: 0.12 },
        { x: 6.22, y: 1.25, w: 0.18, h: 0.74, d: 0.55, tilt: 0.0, hue: 42, L: 0.44, C: 0.11 },
        { x: 6.41, y: 1.25, w: 0.15, h: 0.68, d: 0.53, tilt: 0.0, hue: 258, L: 0.38, C: 0.12 },
        { x: 6.58, y: 1.25, w: 0.16, h: 0.79, d: 0.57, tilt: -0.10, hue: 22, L: 0.42, C: 0.14 }
      ];

      const unitBookGeom = createRoundedBoxGeometry(1.0, 1.0, 1.0, 0.09, 3);
      const booksInst = new THREE.InstancedMesh(unitBookGeom, this.mats.bookCoverMat, bookEntries.length);
      const pagesInst = new THREE.InstancedMesh(unitBookGeom, this.mats.pillowLinenMat, bookEntries.length);
      const bandsInst = new THREE.InstancedMesh(unitBookGeom, this.mats.goldTreasureMat, bookEntries.length * 2);
      booksInst.castShadow = booksInst.receiveShadow = true;
      pagesInst.receiveShadow = true;

      const dummy = new THREE.Object3D();
      const bColor = new THREE.Color();

      bookEntries.forEach((b, idx) => {
        const zOff = shelfZ + (idx % 3 - 1) * 0.03;
        const rotY = b.horiz ? 0.12 : (idx % 3 - 1) * 0.03;

        // 1. Leather cover
        dummy.position.set(b.x, b.y + b.h * 0.5, zOff);
        dummy.rotation.set(0, rotY, b.tilt);
        dummy.scale.set(b.w, b.h, b.d);
        dummy.updateMatrix();
        booksInst.setMatrixAt(idx, dummy.matrix);
        bColor.setHex(oklchHex(b.L, b.C, b.hue));
        booksInst.setColorAt(idx, bColor);

        // 2. Stepped white/cream paper page-edges visible at top & fore-edge
        dummy.position.set(b.x + (b.horiz ? 0.015 : 0), b.y + b.h * 0.508, zOff - 0.02);
        dummy.scale.set(b.horiz ? b.w * 0.94 : b.w * 0.74, b.horiz ? b.h * 0.74 : b.h * 0.95, b.d * 0.93);
        dummy.updateMatrix();
        pagesInst.setMatrixAt(idx, dummy.matrix);

        // 3. Two raised gold-foil spine ribs facing front (+Z)
        [-0.22, 0.22].forEach((bandFrac, k) => {
          if (b.horiz) {
            dummy.position.set(b.x + bandFrac * b.w * 0.7, b.y + b.h * 0.5, zOff + b.d * 0.49);
            dummy.rotation.set(0, rotY, 0);
            dummy.scale.set(0.026, b.h * 0.94, 0.028);
          } else {
            dummy.position.set(
              b.x - Math.sin(b.tilt) * bandFrac * b.h,
              b.y + b.h * (0.5 + bandFrac * Math.cos(b.tilt)),
              zOff + b.d * 0.49
            );
            dummy.rotation.set(0, rotY, b.tilt);
            dummy.scale.set(b.w * 1.03, 0.026, 0.028);
          }
          dummy.updateMatrix();
          bandsInst.setMatrixAt(idx * 2 + k, dummy.matrix);
        });
      });
      booksInst.instanceMatrix.needsUpdate = true;
      pagesInst.instanceMatrix.needsUpdate = true;
      bandsInst.instanceMatrix.needsUpdate = true;
      if (booksInst.instanceColor) booksInst.instanceColor.needsUpdate = true;
      parent.add(booksInst, pagesInst, bandsInst);

      // Porcelain Jar, Brass Ewer & Emerald Glass Bottle on Shelves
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

      const bottlePts = [
        new THREE.Vector2(0.005, 0.0), new THREE.Vector2(0.18, 0.0),
        new THREE.Vector2(0.20, 0.36), new THREE.Vector2(0.07, 0.52),
        new THREE.Vector2(0.08, 0.68), new THREE.Vector2(0.005, 0.68)
      ];
      const glassBottle = new THREE.Mesh(new THREE.LatheGeometry(bottlePts, 22), this.mats.pepperGlassMat);
      glassBottle.position.set(3.88, 1.25, shelfZ + 0.05);
      glassBottle.castShadow = true;

      parent.add(porcelainJar, brassEwer, glassBottle);

      // Lower Right Back Wall Furniture (floor y = -3.10 .. -1.25): Castle Oak Sideboard Chest & Coopered Wine Barrel!
      const sideboard = new THREE.Group();
      sideboard.position.set(4.82, -3.10, -7.42);
      const sbBody = new THREE.Mesh(createRoundedBoxGeometry(2.45, 1.56, 1.02, 0.05, 4), this.mats.darkTimberMat);
      sbBody.position.y = 0.86;
      sbBody.castShadow = sbBody.receiveShadow = true;
      const sbTop = new THREE.Mesh(createRoundedBoxGeometry(2.62, 0.12, 1.12, 0.03, 4), this.mats.oakFurnitureMat);
      sbTop.position.y = 1.68;
      sbTop.castShadow = sbTop.receiveShadow = true;
      [-0.58, 0.58].forEach((px) => {
        const panel = new THREE.Mesh(createRoundedBoxGeometry(0.96, 1.12, 0.06, 0.02, 3), this.mats.oakFurnitureMat);
        panel.position.set(px, 0.88, 0.50);
        const pull = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.014, 10, 18), this.mats.brassAccentMat);
        pull.position.set(px * 0.32, 0.90, 0.55);
        sideboard.add(panel, pull);
      });
      [-1.08, 1.08].forEach((lx) => {
        [-0.40, 0.40].forEach((lz) => {
          const foot = new THREE.Mesh(createRoundedBoxGeometry(0.18, 0.16, 0.18, 0.03, 3), this.mats.darkTimberMat);
          foot.position.set(lx, 0.08, lz);
          sideboard.add(foot);
        });
      });
      sideboard.add(sbBody, sbTop, createContactShadow(1.42, 0.66, 0.84, 0.006));
      parent.add(sideboard);

      // Coopered Oak Wine Barrel on Timber Cradle at (6.65, -3.10, -7.28)
      const barrelGroup = new THREE.Group();
      barrelGroup.position.set(6.65, -3.10, -7.28);
      const barrelPts = [
        new THREE.Vector2(0.005, 0.0), new THREE.Vector2(0.46, 0.0),
        new THREE.Vector2(0.58, 0.62), new THREE.Vector2(0.46, 1.24),
        new THREE.Vector2(0.005, 1.24)
      ];
      const barrel = new THREE.Mesh(new THREE.LatheGeometry(barrelPts, 24), this.mats.oakFurnitureMat);
      barrel.castShadow = barrel.receiveShadow = true;
      [0.18, 0.98].forEach((hy) => {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.022, 10, 24), this.mats.charcoalDoodleMat);
        hoop.rotation.x = Math.PI / 2;
        hoop.position.y = hy;
        barrelGroup.add(hoop);
      });
      barrelGroup.add(barrel, createContactShadow(0.68, 0.68, 0.82, 0.006));
      parent.add(barrelGroup);
    }

    _buildMoonlightShaftsAndDust(parent) {
      const beamCanvas = document.createElement('canvas');
      beamCanvas.width = 128;
      beamCanvas.height = 256;
      const bCtx = beamCanvas.getContext('2d');
      const vGrad = bCtx.createLinearGradient(0, 0, 0, 256);
      vGrad.addColorStop(0.0, 'rgba(170, 210, 255, 0.82)');
      vGrad.addColorStop(0.55, 'rgba(135, 182, 248, 0.28)');
      vGrad.addColorStop(1.0, 'rgba(90, 140, 220, 0.0)');
      bCtx.fillStyle = vGrad;
      bCtx.fillRect(0, 0, 128, 256);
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
        opacity: 0.042,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false
      });

      [
        { x: -0.95, y: 1.65, z: -5.4, w: 2.2, len: 6.8 },
        { x: 0.55, y: 1.75, z: -5.2, w: 2.4, len: 7.0 }
      ].forEach((sc) => {
        const shaft = new THREE.Mesh(new THREE.PlaneGeometry(sc.w, sc.len), shaftMat);
        shaft.position.set(sc.x, sc.y, sc.z);
        shaft.rotation.set(1.12, -0.18, 0.24);
        parent.add(shaft);
      });

      const moteGeom = new THREE.SphereGeometry(0.032, 10, 8);
      const moteMat = new THREE.MeshBasicMaterial({
        color: oklchHex(0.88, 0.05, 235),
        transparent: true,
        opacity: 0.58,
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

    /**
     * Cozy Cloth-Lined Wicker Treasure Mini-Basket with Half-Open Woven Hood & Starter Nibbled Cheese Signifier (v3)
     * Replaces the huge 2.16m yellow hay disc, 64 radial spike cylinders, and see-through arch gate!
     * Preserves BURROW_POS = (-3.25, 0, 1.45) identically.
     */
    _buildCozyBurrow() {
      this.burrowGroup = new THREE.Group();
      this.burrowGroup.position.set(-3.25, 0, 1.45);
      this.burrowGroup.rotation.y = 0.32;
      this.scene.add(this.burrowGroup);

      // Subdivided surface-conformant Contact AO decal (updated per stage so Stage 3 belly dome hugs tightly!)
      this.burrowShadow = createSurfaceContactShadow(0.74, 0.66, 0.84, -3.25, 1.45, null, 0.46, 0.005);
      this.burrowGroup.add(this.burrowShadow);

      // 1. Compact Oval Willow Wicker Basket Bowl (outer ~ 0.60m x 0.52m, depth 0.24m)
      const basketBowl = new THREE.Group();
      const shellPts = [
        new THREE.Vector2(0.005, 0.0),
        new THREE.Vector2(0.46, 0.0),
        new THREE.Vector2(0.58, 0.23),
        new THREE.Vector2(0.53, 0.24),
        new THREE.Vector2(0.43, 0.045),
        new THREE.Vector2(0.005, 0.04)
      ];
      const shellGeom = new THREE.LatheGeometry(shellPts, 36);
      shellGeom.scale(1.02, 1.0, 0.87);
      const shellMesh = new THREE.Mesh(shellGeom, this.mats.oakFurnitureMat);
      shellMesh.castShadow = true;
      shellMesh.receiveShadow = true;
      basketBowl.add(shellMesh);

      // 3 Two-Tone Braided Willow Horizontal Weave Rings + Rolled Top Rim Coil
      [
        { y: 0.065, r: 0.50, tube: 0.026, mat: this.mats.darkTimberMat },
        { y: 0.135, r: 0.54, tube: 0.026, mat: this.mats.oakFurnitureMat },
        { y: 0.200, r: 0.57, tube: 0.025, mat: this.mats.darkTimberMat },
        { y: 0.242, r: 0.585, tube: 0.034, mat: this.mats.darkTimberMat }
      ].forEach((rg, rIdx) => {
        const ringGeom = new THREE.TorusGeometry(rg.r, rg.tube, 14, 48);
        ringGeom.rotateX(Math.PI / 2);
        const rPos = ringGeom.attributes.position;
        for (let i = 0; i < rPos.count; i++) {
          const x = rPos.getX(i);
          const y = rPos.getY(i);
          const z = rPos.getZ(i);
          const ang = Math.atan2(z, x);
          const weave = 1.0 + Math.sin(ang * 16.0 + rIdx * Math.PI) * 0.024;
          rPos.setXYZ(i, x * 1.02 * weave, y + Math.cos(ang * 16.0) * 0.005, z * 0.87 * weave);
        }
        ringGeom.computeVertexNormals();
        const rMesh = new THREE.Mesh(ringGeom, rg.mat);
        rMesh.position.y = rg.y;
        rMesh.castShadow = true;
        rMesh.receiveShadow = true;
        basketBowl.add(rMesh);
      });

      // 16 Vertical Willow Ribs hugging the basket exterior
      for (let k = 0; k < 16; k++) {
        const ang = (k / 16) * Math.PI * 2;
        const ribCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(ang) * 0.46 * 1.02, 0.015, Math.sin(ang) * 0.46 * 0.87),
          new THREE.Vector3(Math.cos(ang) * 0.53 * 1.02, 0.125, Math.sin(ang) * 0.53 * 0.87),
          new THREE.Vector3(Math.cos(ang) * 0.58 * 1.02, 0.238, Math.sin(ang) * 0.58 * 0.87)
        ]);
        const rib = new THREE.Mesh(
          new THREE.TubeGeometry(ribCurve, 8, 0.016, 8, false),
          k % 2 === 0 ? this.mats.darkTimberMat : this.mats.oakFurnitureMat
        );
        rib.castShadow = true;
        basketBowl.add(rib);
      }
      this.burrowGroup.add(basketBowl);

      // 2. Closed Half-Open Woven Willow Hood Canopy on Back (-Z side) + Braided Handle Vine (zero hollow see-through!)
      const hoodGroup = new THREE.Group();
      // Quarter-sphere woven hood covering -Z half (phi from PI to 2*PI, theta from 0 to PI*0.52)
      const hoodGeom = new THREE.SphereGeometry(0.575, 32, 20, Math.PI, Math.PI, 0, Math.PI * 0.56);
      const hPos = hoodGeom.attributes.position;
      for (let i = 0; i < hPos.count; i++) {
        const x = hPos.getX(i);
        const y = hPos.getY(i);
        const z = hPos.getZ(i);
        const weave = 1.0 + Math.sin(x * 26.0) * Math.cos(z * 26.0) * 0.022;
        hPos.setXYZ(i, x * 1.03 * weave, y * 0.76, z * 0.90 * weave);
      }
      hoodGeom.computeVertexNormals();
      const hoodMat = this.mats.darkTimberMat.clone();
      hoodMat.side = THREE.DoubleSide;
      const hoodShell = new THREE.Mesh(hoodGeom, hoodMat);
      hoodShell.position.set(0, 0.235, -0.01);
      hoodShell.castShadow = true;
      hoodShell.receiveShadow = true;
      hoodGroup.add(hoodShell);

      // 5 Arched Willow Hood Ribs + Front Hood Arch Trim
      for (let a = 0; a < 5; a++) {
        const frac = a / 4; // 0 = front arch opening -> 1 = back lower rim
        const tiltX = -frac * Math.PI * 0.44;
        const archPts = [];
        for (let s = 0; s <= 18; s++) {
          const th = (s / 18) * Math.PI;
          const lx = Math.cos(th) * 0.585;
          const ly = Math.sin(th) * 0.395;
          const ry = ly * Math.cos(tiltX);
          const rz = ly * Math.sin(tiltX) * 1.28;
          archPts.push(new THREE.Vector3(lx, 0.238 + ry, -0.01 + rz));
        }
        const archRib = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 18, a === 0 ? 0.028 : 0.017, 10, false),
          this.mats.darkTimberMat
        );
        archRib.castShadow = true;
        hoodGroup.add(archRib);
      }

      // Dainty Braided Wicker Carry Handle Arching Slightly Forward-Up
      const handlePts = [];
      for (let s = 0; s <= 20; s++) {
        const th = (s / 20) * Math.PI;
        handlePts.push(new THREE.Vector3(
          Math.cos(th) * 0.59,
          0.24 + Math.sin(th) * 0.40,
          Math.sin(th) * 0.07
        ));
      }
      const handleVine = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(handlePts), 20, 0.022, 10, false),
        this.mats.darkTimberMat
      );
      handleVine.castShadow = true;
      hoodGroup.add(handleVine);
      this.burrowGroup.add(hoodGroup);

      // 3. Soft Folded Cream Linen Handkerchief Liner Draping Gently Over the Front Rim
      const linerGeom = new THREE.PlaneGeometry(1.16, 1.02, 22, 22);
      linerGeom.rotateX(-Math.PI / 2);
      const lPos = linerGeom.attributes.position;
      for (let i = 0; i < lPos.count; i++) {
        let x = lPos.getX(i);
        let z = lPos.getZ(i);
        const rx = x / 0.58;
        const rz = z / 0.51;
        const rEll = Math.hypot(rx, rz);
        const ang = Math.atan2(z, x);

        let y = 0.055;
        if (rEll <= 0.72) {
          // Cozy concave cloth well inside the basket
          y = 0.052 + Math.pow(rEll / 0.72, 2.0) * 0.14;
        } else if (rEll <= 0.98) {
          // Rises up and crests over the braided rim (y = 0.272)
          const tRim = (rEll - 0.72) / 0.26;
          y = 0.192 + Math.sin(tRim * Math.PI * 0.72) * 0.086;
        } else {
          // Softly folded handkerchief corners draping slightly outside front/side rim (tucked inside back hood!)
          const backTuck = z < -0.05 ? 0.86 : 1.04;
          x *= backTuck;
          z *= backTuck;
          const over = Math.min(0.45, rEll - 0.98);
          const pleat = Math.sin(ang * 6.0) * 0.016;
          y = (z < -0.05 ? 0.245 : 0.258 - over * 0.26) + pleat;
        }
        lPos.setXYZ(i, x, y, z);
      }
      linerGeom.computeVertexNormals();
      const linerMesh = new THREE.Mesh(linerGeom, this.mats.pillowLinenMat);
      linerMesh.castShadow = true;
      linerMesh.receiveShadow = true;
      this.burrowGroup.add(linerMesh);

      // Decorative red satin stitch ribbon trim knot on front basket rim
      const basketBow = PropBuilders.createRibbonBow(this.mats, 0.52);
      basketBow.position.set(0.44, 0.22, 0.34);
      basketBow.rotation.set(0.35, 0.72, -0.15);
      this.burrowGroup.add(basketBow);

      // 4. 16 Irregularly Curved Soft Hay Strands STRICTLY INSIDE the Liner (zero wall penetration, non-uniform angles!)
      const haySeeds = [
        [-0.28, -0.16, 0.18, -0.06, 0.52], [0.22, -0.18, -0.12, 0.14, -0.45],
        [-0.32, 0.08, -0.08, 0.24, 1.15], [0.29, 0.06, -0.22, 0.18, 2.05],
        [-0.14, 0.20, 0.24, 0.15, 0.18], [0.06, -0.24, 0.26, -0.14, -0.22],
        [-0.24, -0.04, 0.12, 0.16, 0.82], [0.18, 0.16, -0.18, 0.05, 2.75],
        [-0.08, -0.12, 0.22, 0.08, 0.38], [0.26, -0.05, -0.15, -0.18, -2.15],
        [-0.19, 0.14, 0.14, -0.08, -0.55], [0.12, 0.22, -0.24, 0.12, 2.90],
        [-0.30, -0.09, 0.16, 0.19, 0.95], [0.20, -0.14, -0.20, 0.06, 2.40],
        [-0.04, 0.06, 0.25, -0.09, -0.35], [0.09, -0.04, -0.24, -0.12, -2.65]
      ];
      haySeeds.forEach(([sx, sz, dx, dz, bend], idx) => {
        const lenScale = 0.78 + (idx % 4) * 0.12;
        const p0 = new THREE.Vector3(sx, 0.075 + (idx % 3) * 0.012, sz);
        const p1 = new THREE.Vector3(
          THREE.MathUtils.clamp(sx + dx * 0.5 * lenScale + Math.sin(bend) * 0.04, -0.38, 0.38),
          0.092 + (idx % 3) * 0.016,
          THREE.MathUtils.clamp(sz + dz * 0.5 * lenScale + Math.cos(bend) * 0.03, -0.32, 0.32)
        );
        const p2 = new THREE.Vector3(
          THREE.MathUtils.clamp(sx + dx * lenScale, -0.39, 0.39),
          0.105 + (idx % 2) * 0.018,
          THREE.MathUtils.clamp(sz + dz * lenScale, -0.33, 0.33)
        );
        const straw = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0, p1, p2]), 8, 0.009 + (idx % 2) * 0.003, 6, false),
          this.mats.burrowHayMat
        );
        this.burrowGroup.add(straw);
      });

      // 5. Visual Signifier: Small Nibbled Starter Cheese Wedge (scale 0.34, non-interactive) nestled in back corner!
      const starterCheese = PropBuilders.createCheeseWedge(this.mats, 0);
      starterCheese.scale.setScalar(0.34);
      starterCheese.position.set(-0.18, 0.082, -0.12);
      starterCheese.rotation.set(0.08, 0.65, -0.06);
      this.burrowGroup.add(starterCheese);

      // 6. Pile Root for the 18 Collected Treasures
      this.burrowPileRoot = new THREE.Group();
      this.burrowPileRoot.position.set(0, 0.10, 0.06);
      this.burrowGroup.add(this.burrowPileRoot);
    }

    _buildGiantActor() {
      this.giantRoot = new THREE.Group();
      this.scene.add(this.giantRoot);

      // 1. Broad 5.80m Shoulders, Realistic Ribcage Depth, Open-Collar Nightshirt & Curved Velvet Waistcoat Lapels
      this.giantTorsoGroup = new THREE.Group();
      this.giantRoot.add(this.giantTorsoGroup);

      const bellyPts = [
        new THREE.Vector2(0.01, -2.2),
        new THREE.Vector2(2.35, -2.05),
        new THREE.Vector2(2.82, -0.85),
        new THREE.Vector2(2.74, 0.42),
        new THREE.Vector2(2.44, 1.38),
        new THREE.Vector2(1.48, 1.88),
        new THREE.Vector2(0.62, 2.02),
        new THREE.Vector2(0.01, 2.04)
      ];
      const torsoGeom = new THREE.LatheGeometry(bellyPts, 44);
      // Broad 5.80m shoulder span (x = ±2.90m) with natural anatomical front-to-back chest depth (sz = 0.56..0.72)!
      const tPos = torsoGeom.attributes.position;
      for (let i = 0; i < tPos.count; i++) {
        const x = tPos.getX(i);
        const y = tPos.getY(i);
        const z = tPos.getZ(i);
        const shoulderBand = smoothstep(0.0, 1.75, y);
        const sx = 1.05 + shoulderBand * 0.18;
        const sz = 0.72 - shoulderBand * 0.16;
        tPos.setXYZ(i, x * sx, y, z * sz);
      }
      torsoGeom.computeVertexNormals();
      const torsoShirt = new THREE.Mesh(torsoGeom, this.mats.giantShirtMat);
      torsoShirt.castShadow = true;
      torsoShirt.receiveShadow = true;
      this.giantTorsoGroup.add(torsoShirt);

      // Sculpted rounded deltoid shoulder domes extending to x = ±2.90m
      [-1, 1].forEach((dir) => {
        const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.92, 28, 22), this.mats.giantShirtMat);
        deltoid.scale.set(1.12, 0.88, 0.74);
        deltoid.position.set(dir * 2.26, 1.26, 0.06);
        deltoid.castShadow = true;
        deltoid.receiveShadow = true;
        this.giantTorsoGroup.add(deltoid);

        const vestShoulder = new THREE.Mesh(
          new THREE.SphereGeometry(0.86, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
          this.mats.giantWaistcoatMat
        );
        vestShoulder.scale.set(1.04, 1.0, 0.82);
        vestShoulder.position.set(dir * 1.66, 1.48, 0.08);
        vestShoulder.rotation.z = -dir * 0.42;
        vestShoulder.castShadow = true;
        this.giantTorsoGroup.add(vestShoulder);
      });

      // Green Velvet Waistcoat wrapping torso with V-front opening
      const vestPts = [
        new THREE.Vector2(0.01, -2.05),
        new THREE.Vector2(2.40, -1.92),
        new THREE.Vector2(2.88, -0.82),
        new THREE.Vector2(2.80, 0.42),
        new THREE.Vector2(2.48, 1.36),
        new THREE.Vector2(1.45, 1.84)
      ];
      const vestGeom = new THREE.LatheGeometry(vestPts, 48, 0.34, Math.PI * 2 - 0.68);
      const vPos = vestGeom.attributes.position;
      for (let i = 0; i < vPos.count; i++) {
        const x = vPos.getX(i);
        const y = vPos.getY(i);
        const z = vPos.getZ(i);
        const sb = smoothstep(0.0, 1.75, y);
        vPos.setXYZ(i, x * (1.06 + sb * 0.18), y, z * (0.735 - sb * 0.16));
      }
      vestGeom.computeVertexNormals();
      const vestMesh = new THREE.Mesh(vestGeom, this.mats.giantWaistcoatMat);
      vestMesh.castShadow = true;
      vestMesh.receiveShadow = true;
      this.giantTorsoGroup.add(vestMesh);

      // Thin Curved Velvet Waistcoat Lapels hugging the chest curvature (thickness 0.052m — ZERO thick rectangular bricks!)
      [-1, 1].forEach((dir) => {
        const lapelGeom = new THREE.BoxGeometry(0.46, 1.42, 0.052, 10, 18, 2);
        const lpPos = lapelGeom.attributes.position;
        for (let i = 0; i < lpPos.count; i++) {
          let lx = lpPos.getX(i);
          const ly = lpPos.getY(i); // -0.71 .. +0.71
          let lz = lpPos.getZ(i);
          const vNorm = (ly + 0.71) / 1.42; // 0 bottom -> 1 top shoulder
          // Taper bottom tip & notch lapel peak, and bend smoothly along chest arc
          const widthTaper = 0.65 + Math.sin(vNorm * Math.PI * 0.85) * 0.48;
          lx *= widthTaper;
          const chestArc = -Math.pow(ly * 0.85, 2) * 0.22 + (dir * lx) * 0.16;
          lz += chestArc;
          lpPos.setXYZ(i, lx, ly, lz);
        }
        lapelGeom.computeVertexNormals();
        const lapel = new THREE.Mesh(lapelGeom, this.mats.giantWaistcoatMat);
        lapel.position.set(dir * 0.80, 1.16, 1.16);
        lapel.rotation.set(-0.34, dir * 0.28, dir * 0.30);
        lapel.castShadow = true;
        lapel.receiveShadow = true;
        this.giantTorsoGroup.add(lapel);
      });

      // Open-Collar White Linen Nightshirt: Neck/Collarbone Skin V-neck + Thin Rolled Curved Collar Wings
      const chestSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.68, 0.84, 28), this.mats.giantSkinMat);
      chestSkin.position.set(0, 1.88, 0.28);
      chestSkin.rotation.x = 0.22;
      chestSkin.receiveShadow = true;
      this.giantTorsoGroup.add(chestSkin);

      [-1, 1].forEach((dir) => {
        const wingGeom = new THREE.BoxGeometry(0.80, 0.052, 0.46, 14, 2, 10);
        const wPos = wingGeom.attributes.position;
        for (let i = 0; i < wPos.count; i++) {
          const wx = wPos.getX(i); // -0.40 .. +0.40
          let wy = wPos.getY(i);
          let wz = wPos.getZ(i); // -0.23 .. +0.23
          const uSide = (wx * dir + 0.40) / 0.80; // 0 inner throat -> 1 outer collar point
          // Soft rolled collar turn-down curve + gentle pointed tip curl
          const rollDrop = -Math.pow(uSide, 1.5) * 0.14 - Math.max(0, wz) * 0.18;
          const neckCurveZ = -Math.pow(wx * 1.1, 2) * 0.35;
          wy += rollDrop;
          wz += neckCurveZ;
          wPos.setXYZ(i, wx, wy, wz);
        }
        wingGeom.computeVertexNormals();
        const collarWing = new THREE.Mesh(wingGeom, this.mats.giantShirtMat);
        collarWing.position.set(dir * 0.62, 1.94, 0.66);
        collarWing.rotation.set(0.24, dir * 0.32, -dir * 0.18);
        collarWing.castShadow = true;
        collarWing.receiveShadow = true;
        this.giantTorsoGroup.add(collarWing);
      });

      // Nightshirt placket buttons & Waistcoat brass buttons
      for (let s = 0; s < 2; s++) {
        const shirtBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.045, 18), this.mats.darkTimberMat);
        shirtBtn.rotation.x = Math.PI * 0.38;
        shirtBtn.position.set(0, 1.14 + s * 0.32, 1.38 - s * 0.18);
        this.giantTorsoGroup.add(shirtBtn);
      }
      for (let b = 0; b < 3; b++) {
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.07, 24), this.mats.brassAccentMat);
        btn.rotation.x = Math.PI / 2;
        btn.position.set(0.46, -0.62 + b * 0.58, 1.88 - b * 0.18);
        btn.castShadow = true;
        this.giantTorsoGroup.add(btn);
      }

      // Seated Lower Torso, Thighs, Knees & Lower Legs (visible under Stage 1 Oak Table!)
      this.giantLowerBodyGroup = new THREE.Group();
      this.giantRoot.add(this.giantLowerBodyGroup);
      const pelvis = new THREE.Mesh(new THREE.SphereGeometry(1.75, 24, 18), this.mats.darkTimberMat);
      pelvis.scale.set(1.22, 0.72, 0.78);
      pelvis.position.set(0, -1.95, 0.05);
      this.giantLowerBodyGroup.add(pelvis);

      [-1, 1].forEach((dir) => {
        const legCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(dir * 0.98, -1.92, 0.25),
          new THREE.Vector3(dir * 1.08, -1.68, 1.55),
          new THREE.Vector3(dir * 1.05, -2.55, 1.82)
        ]);
        const legMesh = new THREE.Mesh(new THREE.TubeGeometry(legCurve, 18, 0.62, 16, false), this.mats.darkTimberMat);
        legMesh.castShadow = legMesh.receiveShadow = true;
        this.giantLowerBodyGroup.add(legMesh);
      });

      // Proportionate Organic Neck Column (CylinderGeometry(0.48, 0.62, 0.92, 32) at (0, 2.05, 0.26))
      const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.62, 0.92, 32), this.mats.giantSkinMat);
      neckMesh.position.set(0, 2.05, 0.26);
      neckMesh.rotation.x = 0.12;
      neckMesh.castShadow = true;
      neckMesh.receiveShadow = true;
      this.giantTorsoGroup.add(neckMesh);

      // Shoulder anchors for continuous 32-ring shoulder-to-wrist sleeves
      this.leftShoulderAnchor = new THREE.Object3D();
      this.leftShoulderAnchor.position.set(-2.36, 1.28, 0.14);
      this.rightShoulderAnchor = new THREE.Object3D();
      this.rightShoulderAnchor.position.set(2.36, 1.28, 0.14);
      this.giantTorsoGroup.add(this.leftShoulderAnchor, this.rightShoulderAnchor);

      // 2. World-Grounded 5-Fingered Giant Hands + Continuous 32-Ring Variable-Radius Sleeves (ZERO elbow pipe break!)
      this.giantLeftArm = PropBuilders.createGiantForearmAndHand(this.mats, -1);
      this.giantRightArm = PropBuilders.createGiantForearmAndHand(this.mats, 1);
      this.giantLeftArmBasePos = new THREE.Vector3();
      this.giantRightArmBasePos = new THREE.Vector3();
      this.giantRightArmBaseRot = new THREE.Euler();
      this.scene.add(this.giantLeftArm, this.giantRightArm);

      this.leftUpperSleeve = this._createContinuousSleeveMesh(-1);
      this.rightUpperSleeve = this._createContinuousSleeveMesh(1);
      this.scene.add(this.leftUpperSleeve, this.rightUpperSleeve);

      // 3. Unified Organically Sculpted Giant Head scaled to 0.72x for natural storybook head-to-body ratio!
      this.giantHead = new THREE.Group();
      this.giantHead.position.set(0, 2.42, 0.34);
      this.giantHead.scale.setScalar(0.72);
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

        const temple = Math.exp(-Math.pow((ny - 0.28) * 3.8, 2)) * smoothstep(0.55, 0.95, Math.abs(nx));
        sx *= (1.0 - temple * 0.065);

        if (nz > 0.15) {
          const brow = Math.exp(-Math.pow((ny - 0.36) * 5.8, 2)) * smoothstep(0.2, 0.85, nz) * (1.0 - Math.pow(nx * 0.82, 4));
          sz += brow * 0.13;
          sy += brow * 0.025;
        }

        if (nz > 0.35) {
          const eyeDx = Math.abs(nx) - 0.34;
          const eyeDy = ny - 0.23;
          const socket = Math.exp(-(eyeDx * eyeDx * 26.0 + eyeDy * eyeDy * 34.0));
          sz -= socket * 0.095;
        }

        if (nz > -0.05) {
          const chDx = Math.abs(nx) - 0.56;
          const chDy = ny + 0.12;
          const cheekLobe = Math.exp(-(chDx * chDx * 7.5 + chDy * chDy * 8.5)) * smoothstep(-0.05, 0.55, nz);
          sx += Math.sign(nx) * cheekLobe * 0.18;
          sz += cheekLobe * 0.17;
          sy -= cheekLobe * 0.03;
        }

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

      this.leftEar = this._createGiantEar(-1);
      this.rightEar = this._createGiantEar(1);
      this.giantHead.add(this.leftEar, this.rightEar);

      this.leftEyeGroup = this._createGiantEye(-0.46);
      this.rightEyeGroup = this._createGiantEye(0.46);
      this.giantHead.add(this.leftEyeGroup.root, this.rightEyeGroup.root);

      this.giantMouth = new THREE.Group();
      this.giantMouth.position.set(0, -0.53, 1.18);
      const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.24, 22, 18), this.mats.charcoalDoodleMat);
      mouthCavity.scale.set(1.15, 0.52, 0.45);
      const lipRing = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.065, 14, 24), this.mats.giantNoseBlushMat);
      lipRing.scale.set(1.15, 0.58, 0.55);
      lipRing.position.z = 0.04;
      this.giantMouth.add(mouthCavity, lipRing);
      this.giantHead.add(this.giantMouth);

      // Organically Sculpted Nose + Nostril Wings
      this.giantNoseGroup = new THREE.Group();
      this.giantNoseGroup.position.set(0, 0.03, 1.30);
      this.giantHead.add(this.giantNoseGroup);

      const noseGeom = new THREE.SphereGeometry(0.40, 36, 28);
      const nPos = noseGeom.attributes.position;
      for (let i = 0; i < nPos.count; i++) {
        let x = nPos.getX(i);
        let y = nPos.getY(i);
        let z = nPos.getZ(i);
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

      // Teardrop Ultra-Thin Breath Snot-Bubble anchored right at the tip of the right nostril (baseRadius = 0.46)
      this.bubbleAnchor = new THREE.Group();
      this.bubbleAnchor.position.set(0.16, -0.22, 0.36);
      this.giantNoseGroup.add(this.bubbleAnchor);

      this.sleepBubble = new VerletBubble({
        baseRadius: 0.46,
        iterations: 4,
        material: this.mats.sleepBubbleMat
      });
      this.bubbleAnchor.add(this.sleepBubble.mesh);

      // Floppy Linen Storybook Nightcap + Soft Gathered Wool Brim (11-cycle gather, ZERO raw tire torus!) + Tufted Pom-Pom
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

      const brimGeom = new THREE.TorusGeometry(1.20, 0.17, 24, 52);
      const brPos = brimGeom.attributes.position;
      for (let i = 0; i < brPos.count; i++) {
        const x = brPos.getX(i);
        const y = brPos.getY(i);
        const z = brPos.getZ(i);
        const ang = Math.atan2(y, x);
        const rad = Math.hypot(x, y) || 1.0;
        const dr = Math.sin(ang * 11.0) * 0.055 + Math.cos(ang * 23.0) * 0.014;
        const dz = Math.cos(ang * 11.0) * 0.035 + Math.sin(ang * 17.0) * 0.012;
        const scaleR = (rad + dr) / rad;
        brPos.setXYZ(i, x * scaleR, y * scaleR, z * 0.88 + dz);
      }
      brimGeom.computeVertexNormals();
      const capBrim = new THREE.Mesh(brimGeom, this.mats.whiteFeatherMat);
      capBrim.rotation.x = Math.PI * 0.44;
      capBrim.position.set(0, 0.86, -0.04);
      capBrim.castShadow = true;

      const pomGeom = new THREE.SphereGeometry(0.24, 28, 22);
      const pmPos = pomGeom.attributes.position;
      for (let i = 0; i < pmPos.count; i++) {
        const x = pmPos.getX(i);
        const y = pmPos.getY(i);
        const z = pmPos.getZ(i);
        const tuft = 1.0 + Math.sin(x * 26.0) * Math.cos(y * 24.0) * 0.10 + Math.cos(z * 31.0) * 0.055;
        pmPos.setXYZ(i, x * tuft, y * tuft, z * tuft);
      }
      pomGeom.computeVertexNormals();
      const capPom = new THREE.Mesh(pomGeom, this.mats.whiteFeatherMat);
      capPom.position.set(1.22, 1.47, -0.96);
      capPom.castShadow = true;
      this.giantHead.add(capBrim, capPom);

      // Giant's Flowing White Beard
      this.beardCloth = new VerletCloth({
        cols: 12,
        rows: 14,
        width: 2.04,
        height: 2.08,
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
          markMesh = PropBuilders.createRibbonBow(this.mats, slot.id === 'p3_chest_ribbon' ? 1.65 : 1.45);
          if (slot.id === 'p3_chest_ribbon') {
            anchor.rotation.x = -0.62;
          }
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
          new THREE.TorusGeometry(0.38, 0.036, 16, 28),
          new THREE.MeshBasicMaterial({ color: oklchHex(0.84, 0.16, 88), transparent: true, opacity: 0.80 })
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

      // Ending B Props
      this.handMirror = this._createHandMirror();
      this.handMirror.visible = false;
      this.giantRightArm.add(this.handMirror);

      this.giantGiftCheese = PropBuilders.createCheeseWedge(this.mats, 0);
      this.giantGiftCheese.scale.setScalar(2.5);
      this.giantGiftCheese.visible = false;
      this.scene.add(this.giantGiftCheese);
    }

    /**
     * Pre-allocated 32-ring x 24-segment dynamic sleeve mesh connecting shoulder smoothly around a natural
     * elbow bend directly into the wrist cuff (shoulder r=0.68m -> elbow r=0.56m -> wrist r=0.44m).
     */
    _createContinuousSleeveMesh(sideDir) {
      const rings = 32;
      const segs = 24;
      const vertCount = (rings + 1) * (segs + 1);
      const posArr = new Float32Array(vertCount * 3);
      const uvArr = new Float32Array(vertCount * 2);
      const indices = [];

      for (let r = 0; r <= rings; r++) {
        for (let s = 0; s <= segs; s++) {
          const idx = r * (segs + 1) + s;
          uvArr[idx * 2] = s / segs;
          uvArr[idx * 2 + 1] = (r / rings) * 2.0;
        }
      }
      for (let r = 0; r < rings; r++) {
        for (let s = 0; s < segs; s++) {
          const a = r * (segs + 1) + s;
          const b = a + 1;
          const d = a + (segs + 1);
          const e = d + 1;
          indices.push(a, b, d);
          indices.push(b, e, d);
        }
      }

      const geom = new THREE.BufferGeometry();
      const posAttr = new THREE.BufferAttribute(posArr, 3);
      posAttr.setUsage(THREE.DynamicDrawUsage);
      geom.setAttribute('position', posAttr);
      geom.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
      geom.setIndex(indices);

      const mesh = new THREE.Mesh(geom, this.mats.giantShirtMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.userData = {
        rings,
        segs,
        sideDir,
        posArr,
        posAttr,
        p0: new THREE.Vector3(),
        p1: new THREE.Vector3(),
        p2: new THREE.Vector3(),
        p3: new THREE.Vector3(),
        wristBack: new THREE.Vector3(),
        curve: null
      };
      return mesh;
    }

    _updateGiantUpperSleeves() {
      if (!this.giantLeftArm || !this.giantRightArm) return;

      const tmpTangent = new THREE.Vector3();
      const tmpNormal = new THREE.Vector3();
      const tmpBinormal = new THREE.Vector3();
      const prevNormal = new THREE.Vector3();
      const prevTangent = new THREE.Vector3();
      const rotQuat = new THREE.Quaternion();
      const pt = new THREE.Vector3();

      const updateOneSleeve = (shoulderObj, handGroup, sleeveMesh) => {
        if (!handGroup.visible || !this.giantTorsoGroup.visible) {
          sleeveMesh.visible = false;
          return;
        }
        sleeveMesh.visible = true;
        shoulderObj.updateMatrixWorld(true);
        handGroup.updateMatrixWorld(true);

        const ud = sleeveMesh.userData;
        const dir = ud.sideDir;
        shoulderObj.getWorldPosition(ud.p0);
        handGroup.userData.wristSocket.getWorldPosition(ud.p3);
        handGroup.userData.wristBackDir.getWorldPosition(ud.wristBack);

        // Forearm control point p2 aligned coaxially behind the wrist cuff
        const wristStep = tmpTangent.subVectors(ud.wristBack, ud.p3);
        ud.p2.copy(ud.p3).addScaledVector(wristStep, 1.05);
        const p2MinY = this.getPlaySurfaceY(ud.p2.x, ud.p2.z) + 0.36;
        if (ud.p2.y < p2MinY) ud.p2.y = p2MinY;

        // Upper-arm / elbow control point p1 bowing naturally outward from the torso & descending toward table/bed
        ud.p1.lerpVectors(ud.p0, ud.p2, 0.54);
        ud.p1.x += dir * (this.currentStage === 3 ? 0.52 : 0.68);
        ud.p1.z -= 0.24;
        const p1Floor = (this.currentStage === 1 && ud.p1.z < -2.92)
          ? -1.2
          : (this.getPlaySurfaceY(ud.p1.x, ud.p1.z) + 0.44);
        ud.p1.y = Math.max(p1Floor, ud.p1.y - 0.14);

        const curve = new THREE.CatmullRomCurve3([ud.p0, ud.p1, ud.p2, ud.p3]);
        const rings = ud.rings;
        const segs = ud.segs;
        const posArr = ud.posArr;

        // Parallel-transport frame from shoulder (t=0) to wrist cuff (t=1) -> zero torsional twist!
        for (let r = 0; r <= rings; r++) {
          const t = r / rings;
          curve.getPointAt(t, pt);
          curve.getTangentAt(t, tmpTangent).normalize();

          if (r === 0) {
            tmpNormal.set(0, 1, 0);
            if (Math.abs(tmpTangent.dot(tmpNormal)) > 0.92) tmpNormal.set(1, 0, 0);
            tmpBinormal.crossVectors(tmpTangent, tmpNormal).normalize();
            tmpNormal.crossVectors(tmpBinormal, tmpTangent).normalize();
          } else {
            rotQuat.setFromUnitVectors(prevTangent, tmpTangent);
            tmpNormal.copy(prevNormal).applyQuaternion(rotQuat);
            tmpNormal.addScaledVector(tmpTangent, -tmpNormal.dot(tmpTangent)).normalize();
            tmpBinormal.crossVectors(tmpTangent, tmpNormal).normalize();
          }
          prevTangent.copy(tmpTangent);
          prevNormal.copy(tmpNormal);

          // Variable sleeve radius: 0.68m at shoulder -> 0.56m at elbow -> 0.44m at wrist cuff
          const omt = 1.0 - t;
          const baseRad = 0.68 * omt * omt + 2.0 * 0.56 * omt * t + 0.44 * t * t;

          // Tabletop/bed surface contact height for resting forearm section (t > 0.32)
          let surfaceClampY = -99.0;
          if (t > 0.32) {
            if (this.currentStage === 1) {
              if (pt.z > -2.94 && Math.abs(pt.x) < 4.78) surfaceClampY = 0.02;
            } else if (this.currentStage === 2) {
              if (pt.z > -3.12 && pt.x > -3.90 && pt.x < 4.90) surfaceClampY = 0.02;
            } else {
              surfaceClampY = Math.max(-0.17, this.getPlaySurfaceY(pt.x, pt.z) + 0.02);
            }
          }

          for (let s = 0; s <= segs; s++) {
            const ang = (s / segs) * Math.PI * 2;
            const cosA = Math.cos(ang);
            const sinA = Math.sin(ang);
            // Soft longitudinal linen sleeve folds
            const fold = 1.0
              + Math.sin(ang * 6.0 + t * 3.4) * 0.046 * Math.sin(t * Math.PI)
              + Math.cos(ang * 3.0 - t * 2.1) * 0.024;
            const rad = baseRad * fold;
            const squashY = t > 0.35 ? 0.90 : 0.96;

            const vx = pt.x + (tmpBinormal.x * cosA + tmpNormal.x * sinA) * rad;
            let vy = pt.y + (tmpBinormal.y * cosA + tmpNormal.y * sinA * squashY) * rad;
            const vz = pt.z + (tmpBinormal.z * cosA + tmpNormal.z * sinA) * rad;

            if (vy < surfaceClampY) {
              vy = surfaceClampY + (vy - surfaceClampY) * 0.08;
            }

            const v3 = (r * (segs + 1) + s) * 3;
            posArr[v3] = vx;
            posArr[v3 + 1] = vy;
            posArr[v3 + 2] = vz;
          }
        }

        ud.posAttr.needsUpdate = true;
        sleeveMesh.geometry.computeVertexNormals();
      };

      updateOneSleeve(this.leftShoulderAnchor, this.giantLeftArm, this.leftUpperSleeve);
      updateOneSleeve(this.rightShoulderAnchor, this.giantRightArm, this.rightUpperSleeve);
    }

    _createGiantEar(sideDir) {
      const earGroup = new THREE.Group();
      earGroup.position.set(sideDir * 1.42, 0.04, 0.04);
      earGroup.rotation.y = -sideDir * 0.28;

      const helix = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.082, 16, 24, Math.PI * 1.35),
        this.mats.giantSkinMat
      );
      helix.rotation.z = sideDir < 0 ? Math.PI * 0.34 : -Math.PI * 1.34;
      helix.scale.set(0.85, 1.25, 0.85);
      helix.castShadow = true;

      const concha = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), this.mats.giantCheekBlushMat);
      concha.scale.set(0.75, 1.15, 0.35);
      concha.position.set(-sideDir * 0.03, 0.0, -0.02);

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

      const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.21, 24, 20), this.mats.sugarCubeMat);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 18), this.mats.darkEyeMat);
      pupil.position.z = 0.145;
      eyeball.add(pupil);
      eyeball.visible = false;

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

    _buildMouseActor() {
      this.mouseGroup = new THREE.Group();
      this.mouseGroup.position.set(-1.7, 0, 1.25);
      this.scene.add(this.mouseGroup);

      this.mouseShadow = createSurfaceContactShadow(0.46, 0.42, 0.80, -1.7, 1.25, null, 0, 0.005);
      this.mouseGroup.add(this.mouseShadow);

      this.mouseBodyPivot = new THREE.Group();
      this.mouseGroup.add(this.mouseBodyPivot);

      const bodyGeom = new THREE.SphereGeometry(0.30, 36, 28);
      const bPos = bodyGeom.attributes.position;
      for (let i = 0; i < bPos.count; i++) {
        let x = bPos.getX(i);
        let y = bPos.getY(i);
        let z = bPos.getZ(i);

        const t = (z + 0.30) / 0.60;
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

      const makeHindFoot = (sideDir) => {
        const leg = new THREE.Group();
        leg.position.set(sideDir * 0.145, 0.15, -0.06);
        const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 14), this.mats.mouseFurMat);
        thigh.scale.set(0.75, 1.05, 1.0);
        thigh.position.set(0, -0.02, 0);
        const paw = new THREE.Mesh(createRoundedBoxGeometry(0.088, 0.044, 0.17, 0.020, 3), this.mats.mousePinkMat);
        paw.position.set(sideDir * 0.01, -0.128, 0.055);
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
      this.teaSteamWisps = [];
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

      // Ground cozy treasure mini-basket & its curved contact shadow onto exact play surface (including Stage 3 belly dome!)
      const burrowY = this.getPlaySurfaceY(-3.25, 1.45);
      this.burrowGroup.position.set(-3.25, burrowY, 1.45);
      updateSurfaceContactShadow(this.burrowShadow, -3.25, 1.45, this._surfaceFnBound, 0.46, 0.005);
      this.burrowLight.position.set(-3.20, burrowY + 0.56, 1.48);

      if (stageNum === 1) {
        this._buildStage1Kitchen();
      } else if (stageNum === 2) {
        this._buildStage2Bedroom();
      } else {
        this._buildStage3BellyToFace();
      }

      this._updateGiantUpperSleeves();

      // Spawn the 6 Varied Treasures with surface-conformant 8x8 Contact AO shadows
      const specs = STAGE_TREASURE_SPECS[stageNum] || [];
      specs.forEach((sp) => {
        const surfaceY = this.getPlaySurfaceY(sp.pos[0], sp.pos[2]);
        const restingY = surfaceY + (sp.baseY || 0.0);

        const meshGroup = this._createTreasureByType(sp.type, sp.variantIdx);
        meshGroup.position.y = restingY;
        meshGroup.rotation.y = sp.rotY;

        const root = new THREE.Group();
        root.position.set(sp.pos[0], 0.0, sp.pos[2]);

        const shadow = createSurfaceContactShadow(
          0.36,
          0.36,
          0.78,
          sp.pos[0],
          sp.pos[2],
          (stageNum === 3 && (sp.baseY || 0) <= 0.015) ? this._surfaceFnBound : null,
          0,
          restingY + 0.004
        );
        root.add(shadow, meshGroup);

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

      // Conform palm & forearm Contact AO shadows to surface curvature (critical for Stage 3 flanks!)
      const surfFn = this.currentStage === 3 ? this._surfaceFnBound : null;
      [
        { arm: this.giantLeftArm, pos: leftPos, rotY: leftRotY },
        { arm: this.giantRightArm, pos: rightPos, rotY: rightRotY }
      ].forEach(({ arm, pos, rotY }) => {
        const cosR = Math.cos(rotY);
        const sinR = Math.sin(rotY);
        if (arm.userData.palmAO) {
          const lx = arm.userData.palmAO.position.x;
          const lz = arm.userData.palmAO.position.z;
          const wx = pos.x + lx * cosR + lz * sinR;
          const wz = pos.z - lx * sinR + lz * cosR;
          const sy = surfFn ? surfFn(wx, wz) : 0.0;
          updateSurfaceContactShadow(arm.userData.palmAO, wx, wz, surfFn, rotY, (sy - pos.y) + 0.005);
        }
        if (arm.userData.forearmAO) {
          const lx = arm.userData.forearmAO.position.x;
          const lz = arm.userData.forearmAO.position.z;
          const wx = pos.x + lx * cosR + lz * sinR;
          const wz = pos.z - lx * sinR + lz * cosR;
          const sy = surfFn ? surfFn(wx, wz) : 0.0;
          updateSurfaceContactShadow(arm.userData.forearmAO, wx, wz, surfFn, rotY, (sy - pos.y) + 0.005);
        }
      });
    }

    _buildStage1Kitchen() {
      // 1. 7 Unequal-Width Aged Oak Planks (plankDepths = [1.04, 0.72, 1.12, 0.78, 0.96, 0.68, 0.80], sum 6.10m, z = -2.98 .. +3.15)
      const plankDepths = [1.04, 0.72, 1.12, 0.78, 0.96, 0.68, 0.80];
      const plankCount = plankDepths.length;
      const plankW = 9.48;
      const plankH = 0.38;
      const seamGap = 0.006;

      const subFrame = new THREE.Mesh(createRoundedBoxGeometry(9.35, 0.24, 6.02, 0.04, 3), this.mats.darkTimberMat);
      subFrame.position.set(0, -0.32, 0.08);
      this.stageGroup.add(subFrame);

      let cursorZ = -2.98;
      for (let p = 0; p < plankCount; p++) {
        const plankD = plankDepths[p];
        const centerZ = cursorZ + plankD * 0.5;
        cursorZ += plankD + seamGap;

        const pGeom = createRoundedBoxGeometry(plankW, plankH, plankD, 0.018, 4);
        const pos = pGeom.attributes.position;
        const norm = pGeom.attributes.normal;
        const uvs = new Float32Array(pos.count * 2);
        const vMin = (p + 0.025) / plankCount;
        const vMax = (p + 0.975) / plankCount;
        const flipU = (p === 1 || p === 3 || p === 4 || p === 6);
        const uShift = ((p * 3) % 5 - 2) * 0.014;

        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const y = pos.getY(i);
          const z = pos.getZ(i);
          const nx = Math.abs(norm.getX(i));
          const ny = Math.abs(norm.getY(i));
          const nz = Math.abs(norm.getZ(i));

          let u = Math.max(0.003, Math.min(0.997, (x / plankW) + 0.5 + uShift));
          if (flipU) u = 1.0 - u;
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

        const microY = ((p % 3) - 1) * 0.0014;
        const plankMesh = new THREE.Mesh(pGeom, this.mats.oakFurnitureMat);
        plankMesh.position.set(0, -plankH * 0.5 + microY, centerZ);
        plankMesh.rotation.x = ((p % 2) === 0 ? 1 : -1) * 0.0012;
        plankMesh.receiveShadow = true;
        plankMesh.castShadow = true;
        this.stageGroup.add(plankMesh);
      }

      // Breadboard Dark End-Cleats & Front/Back Carved Apron Rails
      [-4.84, 4.84].forEach((ex) => {
        const cleat = new THREE.Mesh(createRoundedBoxGeometry(0.24, 0.41, 6.18, 0.03, 4), this.mats.darkTimberMat);
        cleat.position.set(ex, -0.205, 0.08);
        cleat.castShadow = cleat.receiveShadow = true;
        this.stageGroup.add(cleat);
      });
      const frontApron = new THREE.Mesh(createRoundedBoxGeometry(9.2, 0.34, 0.22, 0.03, 3), this.mats.darkTimberMat);
      frontApron.position.set(0, -0.52, 2.82);
      frontApron.castShadow = true;
      this.stageGroup.add(frontApron);

      // 4 Turned Baluster Oak Legs + Floor Contact AO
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
      [[-4.25, -2.50], [4.25, -2.50], [-4.25, 2.66], [4.25, 2.66]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeom, this.mats.darkTimberMat);
        leg.position.set(lx, -3.10, lz);
        leg.castShadow = true;
        leg.receiveShadow = true;
        const legAO = createContactShadow(0.42, 0.42, 0.82, -3.092);
        legAO.position.set(lx, -3.092, lz);
        this.stageGroup.add(leg, legAO);
      });

      // 2. Giant Carved High-Back Wooden Armchair behind Giant (seat y=-1.85, backrest y=3.55, z=-4.95)
      this._buildGiantHighBackArmchair();

      // 3. Contextual Dishes, Tableware Pedestals, Live Brass Candlestick & Left-Corner Salt Cellar Coaster
      const bigPlate = PropBuilders.createPorcelainPlate(this.mats, 1.10);
      bigPlate.position.set(-0.35, 0.0, -0.15);
      const bigPlateShadow = createContactShadow(1.16, 1.16, 0.78, 0.005);
      bigPlateShadow.position.set(-0.35, 0.005, -0.15);
      this.stageGroup.add(bigPlate, bigPlateShadow);

      const cutBoard = PropBuilders.createWoodenCuttingBoard(this.mats);
      cutBoard.position.set(-1.15, 0.0, 0.85);
      cutBoard.rotation.y = 0.24;
      const cutBoardShadow = createContactShadow(0.76, 0.56, 0.76, 0.005);
      cutBoardShadow.position.set(-1.12, 0.005, 0.85);
      this.stageGroup.add(cutBoard, cutBoardShadow);

      const slateCoaster = PropBuilders.createSlateCoaster(this.mats);
      slateCoaster.position.set(0.55, 0.0, 1.35);
      slateCoaster.rotation.y = -0.18;
      const slateShadow = createContactShadow(0.56, 0.48, 0.74, 0.005);
      slateShadow.position.set(0.55, 0.005, 1.35);
      this.stageGroup.add(slateCoaster, slateShadow);

      const honeySaucer = PropBuilders.createScallopedSaucer(this.mats, 0.56);
      honeySaucer.position.set(1.35, 0.0, 0.45);
      const saucerShadow = createContactShadow(0.58, 0.58, 0.74, 0.005);
      saucerShadow.position.set(1.35, 0.005, 0.45);
      this.stageGroup.add(honeySaucer, saucerShadow);

      const waxPaper = PropBuilders.createCrinkledWaxPaper(this.mats);
      waxPaper.position.set(0.25, 0.0, 0.55);
      waxPaper.rotation.y = 0.42;
      this.stageGroup.add(waxPaper);

      const coinPouch = PropBuilders.createLeatherCoinPouch(this.mats);
      coinPouch.position.set(-2.06, 0.0, -0.58);
      coinPouch.rotation.y = -0.25;
      const pouchShadow = createContactShadow(0.46, 0.38, 0.76, 0.005);
      pouchShadow.position.set(-2.06, 0.005, -0.58);
      this.stageGroup.add(coinPouch, pouchShadow);

      // Live Brass Candlestick at (-3.12, 0, -1.92) clearly visible with full saucer & contact shadow!
      const candleProp = PropBuilders.createCandleInBrassHolder(this.mats);
      candleProp.root.position.set(-3.12, 0.0, -1.92);
      const candleShadow = createContactShadow(0.68, 0.68, 0.82, 0.005);
      candleShadow.position.set(-3.12, 0.005, -1.92);
      this.stageGroup.add(candleProp.root, candleShadow);
      this.activeCandleFlame = candleProp.flameGroup;
      this.candleLight.position.set(-3.12, 1.52, -1.92);

      // Left-back table corner grounded wooden coaster + stoneware salt jar & rustic mini bread roll at (-3.76, 0, -0.88)
      const cornerCoasterGroup = new THREE.Group();
      cornerCoasterGroup.position.set(-3.76, 0.0, -0.88);
      const oakCoaster = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.42, 0.030, 28), this.mats.darkTimberMat);
      oakCoaster.position.y = 0.015;
      oakCoaster.castShadow = oakCoaster.receiveShadow = true;
      const saltJarPts = [
        new THREE.Vector2(0.005, 0.03), new THREE.Vector2(0.15, 0.03),
        new THREE.Vector2(0.21, 0.17), new THREE.Vector2(0.15, 0.30),
        new THREE.Vector2(0.17, 0.34), new THREE.Vector2(0.005, 0.36)
      ];
      const saltJar = new THREE.Mesh(new THREE.LatheGeometry(saltJarPts, 24), this.mats.ceramicGlazeMat);
      saltJar.position.set(-0.08, 0.0, -0.06);
      saltJar.castShadow = true;
      const jarKnob = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), this.mats.darkTimberMat);
      jarKnob.position.set(-0.08, 0.38, -0.06);
      const miniRoll = new THREE.Mesh(new THREE.SphereGeometry(0.155, 20, 16), this.mats.honeyBiscuitMat);
      miniRoll.scale.set(1.12, 0.76, 0.96);
      miniRoll.position.set(0.16, 0.135, 0.10);
      miniRoll.castShadow = miniRoll.receiveShadow = true;
      cornerCoasterGroup.add(createContactShadow(0.46, 0.46, 0.78, 0.005), oakCoaster, saltJar, jarKnob, miniRoll);
      this.stageGroup.add(cornerCoasterGroup);

      // 4. Sleeping Giant Seated in High-Back Armchair & Slumped Comfortably Forward Onto the Oak Feast Table!
      this.giantRoot.position.set(1.52, -0.28, -4.02);
      this.giantRoot.rotation.set(0.24, -0.26, -0.10);
      this.giantHead.rotation.set(0.18, -0.14, -0.22);
      this.giantTorsoGroup.visible = true;
      this.giantLowerBodyGroup.visible = true;

      this._setGiantHandsPose(
        new THREE.Vector3(0.38, 0.0, -1.92),
        0.56,
        new THREE.Vector3(3.32, 0.0, -1.68),
        -0.38
      );

      // 5. Stage 1 -> 2 Passage Arch & Clean Grounded Foreground Silhouettes
      this.stageGate = this._createStageGateArch(new THREE.Vector3(3.45, 0, -0.85), -0.4);
      this.stageGroup.add(this.stageGate.root);
      this._buildStageForegroundSilhouettes(1);

      // Stage 1 Camera Framing
      this.cameraBasePos.set(-0.18, 5.12, 8.55);
      this.cameraLookBase.set(0.12, 0.78, -1.08);
    }

    _buildGiantHighBackArmchair() {
      const chair = new THREE.Group();
      chair.position.set(1.88, 0.0, -4.95);
      chair.rotation.y = -0.26;
      this.stageGroup.add(chair);

      // Massive oak seat slab at y = -1.85
      const seat = new THREE.Mesh(createRoundedBoxGeometry(4.75, 0.24, 2.55, 0.06, 4), this.mats.darkTimberMat);
      seat.position.set(0, -1.85, 0.35);
      seat.castShadow = seat.receiveShadow = true;
      chair.add(seat);

      // 4 turned legs down to stone floor y = -3.10
      [[-2.15, -0.75], [2.15, -0.75], [-2.15, 1.42], [2.15, 1.42]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 1.25, 16), this.mats.darkTimberMat);
        leg.position.set(lx, -2.475, lz);
        leg.castShadow = true;
        chair.add(leg);
      });

      // Wide Carved Oak Wing-Back Stiles at x = ±2.52 silhouetting cleanly outside Giant's shoulders without blocking Gothic window arch!
      const finialPts = [
        new THREE.Vector2(0.005, 0.0), new THREE.Vector2(0.23, 0.08),
        new THREE.Vector2(0.14, 0.22), new THREE.Vector2(0.26, 0.42),
        new THREE.Vector2(0.005, 0.64)
      ];
      const finialGeom = new THREE.LatheGeometry(finialPts, 20);

      [-1, 1].forEach((side) => {
        const stile = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.85, 18), this.mats.darkTimberMat);
        stile.position.set(side * 2.52, 0.08, -0.64);
        stile.castShadow = stile.receiveShadow = true;

        const finial = new THREE.Mesh(finialGeom, this.mats.oakFurnitureMat);
        finial.position.set(side * 2.52, 1.98, -0.64);
        finial.castShadow = true;

        const brassMedallion = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), this.mats.brassAccentMat);
        brassMedallion.scale.set(1.0, 1.0, 0.45);
        brassMedallion.position.set(side * 2.52, 1.68, -0.44);

        const armCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 2.52, -0.58, -0.58),
          new THREE.Vector3(side * 2.58, -0.64, 0.48),
          new THREE.Vector3(side * 2.46, -0.78, 1.42)
        ]);
        const armRest = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 16, 0.15, 12, false), this.mats.oakFurnitureMat);
        armRest.castShadow = true;
        const armPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.05, 14), this.mats.darkTimberMat);
        armPost.position.set(side * 2.44, -1.32, 1.32);
        chair.add(stile, finial, brassMedallion, armRest, armPost);
      });

      const crestCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.52, 1.88, -0.64),
        new THREE.Vector3(-1.25, 2.18, -0.70),
        new THREE.Vector3(0.0, 2.26, -0.72),
        new THREE.Vector3(1.25, 2.18, -0.70),
        new THREE.Vector3(2.52, 1.88, -0.64)
      ]);
      const crestRail = new THREE.Mesh(new THREE.TubeGeometry(crestCurve, 24, 0.18, 14, false), this.mats.darkTimberMat);
      crestRail.scale.set(1.0, 1.25, 0.65);
      crestRail.castShadow = true;

      const backPanel = new THREE.Mesh(createRoundedBoxGeometry(4.78, 3.65, 0.16, 0.05, 4), this.mats.darkTimberMat);
      backPanel.position.set(0, 0.05, -0.70);
      backPanel.castShadow = backPanel.receiveShadow = true;
      chair.add(crestRail, backPanel);
    }

    _buildStage2Bedroom() {
      this.giantLowerBodyGroup.visible = false;

      // 1. Quilted Bed Mattress (x ∈ [-3.95, +4.95] so left Nightstand sits cleanly outside mattress edge!)
      const mattress = new THREE.Mesh(createRoundedBoxGeometry(8.90, 0.90, 6.40, 0.28, 5), this.mats.bedQuiltMat);
      mattress.position.set(0.50, -0.45, 0.10);
      mattress.receiveShadow = true;
      mattress.castShadow = true;
      this.stageGroup.add(mattress);

      const headboard = new THREE.Mesh(createRoundedBoxGeometry(9.10, 1.85, 0.38, 0.14, 4), this.mats.darkTimberMat);
      headboard.position.set(0.50, 0.45, -3.18);
      headboard.receiveShadow = true;
      headboard.castShadow = true;
      this.stageGroup.add(headboard);

      // Left Oak Nightstand cleanly outside mattress left edge (x = -4.35, width 1.85m, top at y = +0.02) + Grounded Candlestick with Contact AO!
      const nightstand = new THREE.Mesh(createRoundedBoxGeometry(1.85, 1.16, 1.65, 0.08, 4), this.mats.darkTimberMat);
      nightstand.position.set(-4.42, -0.56, -2.05);
      nightstand.castShadow = nightstand.receiveShadow = true;
      const nightstandLegs = new THREE.Mesh(createRoundedBoxGeometry(1.62, 1.96, 1.42, 0.05, 3), this.mats.darkTimberMat);
      nightstandLegs.position.set(-4.42, -2.12, -2.05);
      this.stageGroup.add(nightstand, nightstandLegs);

      const bedCandle = PropBuilders.createCandleInBrassHolder(this.mats);
      bedCandle.root.position.set(-4.26, 0.02, -2.05);
      const bedCandleAO = createContactShadow(0.66, 0.66, 0.82, 0.025);
      bedCandleAO.position.set(-4.26, 0.025, -2.05);
      this.stageGroup.add(bedCandle.root, bedCandleAO);
      this.activeCandleFlame = bedCandle.flameGroup;
      this.candleLight.position.set(-4.26, 1.55, -2.05);

      // 2. Plush Linen Giant Pillow + FIXED Contact Shadow Position/Rotation!
      const giantPillow = new THREE.Mesh(createRoundedBoxGeometry(3.85, 0.62, 2.25, 0.28, 5), this.mats.pillowLinenMat);
      giantPillow.position.set(1.45, 0.20, -2.04);
      giantPillow.rotation.y = -0.22;
      giantPillow.receiveShadow = true;
      giantPillow.castShadow = true;
      const giantPillowShadow = createContactShadow(2.05, 1.25, 0.76, 0.006);
      giantPillowShadow.position.set(1.45, 0.006, -2.04);
      giantPillowShadow.rotation.y = -0.22;
      this.stageGroup.add(giantPillow, giantPillowShadow);

      // 3. Large 28x24 Sculpted 3D Quilted Duvet Blanket (5.6m x 3.6m) Covering Giant's Chest, Flank, Hips & Legs + Turned-Down Linen Sheet Collar!
      this.stage2Duvet = this._buildSculptedStage2Duvet();
      this.stageGroup.add(this.stage2Duvet);

      // 4. Sleeping Giant Resting Head Snugly on Pillow Under the Draped Duvet!
      this.giantRoot.position.set(1.28, -0.82, -2.68);
      this.giantRoot.rotation.set(-0.26, -0.18, 0.06);
      this.giantHead.rotation.set(0.16, -0.08, -0.05);
      this.giantTorsoGroup.visible = true;

      this._setGiantHandsPose(
        new THREE.Vector3(-0.74, 0.01, -1.55),
        0.38,
        new THREE.Vector3(3.35, 0.01, -1.38),
        -0.36
      );

      // 5. Contextual Bedside Trays, Dishes & Ring Box for Stage 2's 6 Treasures
      const cheeseDish = PropBuilders.createScallopedSaucer(this.mats, 0.58);
      cheeseDish.position.set(-1.25, 0.0, 0.95);
      const cheeseDishAO = createContactShadow(0.60, 0.60, 0.74, 0.005);
      cheeseDishAO.position.set(-1.25, 0.005, 0.95);

      const sugarDish = PropBuilders.createScallopedSaucer(this.mats, 0.52);
      sugarDish.position.set(-0.25, 0.0, 1.35);
      const sugarDishAO = createContactShadow(0.54, 0.54, 0.74, 0.005);
      sugarDishAO.position.set(-0.25, 0.005, 1.35);

      const valetDish = PropBuilders.createBrassValetDish(this.mats);
      valetDish.position.set(0.65, 0.0, 0.85);
      const valetAO = createContactShadow(0.56, 0.56, 0.76, 0.005);
      valetAO.position.set(0.65, 0.005, 0.85);

      const pouch2 = PropBuilders.createLeatherCoinPouch(this.mats);
      pouch2.position.set(-1.92, 0.0, -0.38);
      pouch2.rotation.y = -0.15;
      const pouch2AO = createContactShadow(0.46, 0.38, 0.76, 0.005);
      pouch2AO.position.set(-1.92, 0.005, -0.38);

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
        pouch2, pouch2AO,
        candyPaper2,
        ringBox, ringBoxAO
      );

      // 6. Divided Wooden Prankster Caddy
      this._spawnPrankToolTray([
        { id: 'tool2_crayon', toolType: 'crayon', pos: [0.35, 0, -0.55] },
        { id: 'tool2_ribbon', toolType: 'ribbon', pos: [1.35, 0, -0.35] }
      ]);

      // 7. Stage 2 -> 3 Gate & Four-Poster Bedpost Foreground Silhouettes
      this.stageGate = this._createStageGateArch(new THREE.Vector3(3.45, 0, 0.15), -0.5);
      this.stageGroup.add(this.stageGate.root);
      this._buildStageForegroundSilhouettes(2);

      this.cameraBasePos.set(-0.22, 4.92, 8.05);
      this.cameraLookBase.set(0.16, 0.78, -0.92);
    }

    /**
     * Large 5.6m x 3.6m (28x24 subdivided) Sculpted Quilted Duvet & Turned-Down Linen Sheet Cuff:
     * Shapes Giant's chest, ribs, waist, hips, and legs diagonally across the bed and drapes softly down
     * the right edge of the mattress, while settling cleanly flush onto the foreground play zone!
     */
    _buildSculptedStage2Duvet() {
      const group = new THREE.Group();
      const segsX = 28;
      const segsZ = 24;
      const width = 5.60;
      const depth = 3.60;
      const centerX = 2.38;
      const centerZ = -0.78;

      const evalDuvetHeight = (wx, wz) => {
        // Giant body volume axis running diagonally from chest (1.35, -1.62) through waist/hips (2.65, -1.22) to knees/legs (4.15, -0.72)
        const chestMound = 0.72 * Math.exp(-(Math.pow((wx - 1.42) / 1.38, 2) + Math.pow((wz + 1.58) / 0.62, 2)));
        const hipMound = 0.48 * Math.exp(-(Math.pow((wx - 2.68) / 1.38, 2) + Math.pow((wz + 1.24) / 0.62, 2)));
        const legMound = 0.36 * Math.exp(-(Math.pow((wx - 3.98) / 1.28, 2) + Math.pow((wz + 0.88) / 0.68, 2)));

        // Keep foreground prank-caddy & treasure zone (wz > -0.92 && wx < 3.65) flush on mattress so zero items clip!
        const playClearGate = 1.0 - smoothstep(-1.12, -0.78, wz) * (1.0 - smoothstep(3.15, 4.15, wx));
        const bodyLoft = (chestMound + hipMound * 0.82 + legMound * 0.78) * playClearGate;

        // Natural cloth drape folds radiating across the quilt
        const foldWave = Math.sin(wx * 3.2 + wz * 2.4) * 0.022 * smoothstep(0.05, 0.35, bodyLoft);

        // Right-edge mattress overhang drape (mattress right edge is at x = +4.95)
        let overhangDrop = 0.0;
        if (wx > 4.68) {
          const overT = smoothstep(4.68, 5.18, wx);
          overhangDrop = -overT * overT * 0.66;
        }

        // Taper outer left/front edges smoothly to mattress surface (y = 0.004)
        const edgeFadeLeft = smoothstep(-0.42, 0.08, wx);
        const edgeFadeFront = 1.0 - smoothstep(0.55, 1.02, wz);
        return Math.max(-0.66, 0.004 + (bodyLoft + foldWave) * edgeFadeLeft * edgeFadeFront + overhangDrop);
      };

      const geom = new THREE.PlaneGeometry(width, depth, segsX, segsZ);
      geom.rotateX(-Math.PI / 2);
      const pos = geom.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const wx = pos.getX(i) + centerX;
        const wz = pos.getZ(i) + centerZ;
        // Gently curve the top collar border around the Giant's pillow & shoulders
        let adjZ = wz;
        if (wz < -2.15) {
          adjZ += Math.sin(((wx - centerX) / width) * Math.PI) * 0.18;
        }
        const wy = evalDuvetHeight(wx, adjZ);
        pos.setXYZ(i, wx, wy, adjZ);
      }
      geom.computeVertexNormals();
      const duvetMesh = new THREE.Mesh(geom, this.mats.bedQuiltMat);
      duvetMesh.castShadow = true;
      duvetMesh.receiveShadow = true;
      group.add(duvetMesh);

      // Turned-down white linen sheet collar cuff hugging the upper chest mound strictly between Giant's resting hands!
      const cuffGeom = new THREE.PlaneGeometry(2.65, 0.48, 26, 6);
      cuffGeom.rotateX(-Math.PI / 2);
      const cPos = cuffGeom.attributes.position;
      for (let i = 0; i < cPos.count; i++) {
        const lx = cPos.getX(i); // -1.325 .. +1.325
        const lz = cPos.getZ(i); // -0.24 .. +0.24
        const uNorm = (lx + 1.325) / 2.65;
        const endTaper = Math.sin(uNorm * Math.PI);
        const wx = 1.62 + lx * Math.cos(0.14) - (lz * (0.65 + 0.35 * endTaper)) * Math.sin(0.14);
        const wz = -1.68 + lx * Math.sin(0.14) + (lz * (0.65 + 0.35 * endTaper)) * Math.cos(0.14);
        const baseH = evalDuvetHeight(wx, wz);
        const cuffRoll = Math.sin(((lz + 0.24) / 0.48) * Math.PI) * 0.028 * endTaper;
        cPos.setXYZ(i, wx, baseH + 0.006 + cuffRoll, wz);
      }
      cuffGeom.computeVertexNormals();
      const sheetFold = new THREE.Mesh(cuffGeom, this.mats.pillowLinenMat);
      sheetFold.castShadow = true;
      sheetFold.receiveShadow = true;
      group.add(sheetFold);

      return group;
    }

    _buildStage3BellyToFace() {
      this.giantLowerBodyGroup.visible = false;

      // 1. Quilted Bed Base beneath the Giant's Sprawl
      const bedSheet = new THREE.Mesh(createRoundedBoxGeometry(8.8, 0.75, 7.8, 0.26, 4), this.mats.bedQuiltMat);
      bedSheet.position.set(0.35, -0.66, 0.0);
      bedSheet.receiveShadow = true;
      this.stageGroup.add(bedSheet);

      // Grounded Wooden Bedside Nightstand at (-4.92, -0.86, -1.68) + Unobstructed Contact-Shadowed Brass Candlestick!
      const nightstand3 = new THREE.Mesh(createRoundedBoxGeometry(1.85, 1.28, 1.65, 0.08, 4), this.mats.darkTimberMat);
      nightstand3.position.set(-4.92, -0.86, -1.68); // top surface strictly at y = -0.22!
      nightstand3.castShadow = nightstand3.receiveShadow = true;
      const nightstand3Legs = new THREE.Mesh(createRoundedBoxGeometry(1.60, 1.60, 1.40, 0.05, 3), this.mats.darkTimberMat);
      nightstand3Legs.position.set(-4.92, -2.30, -1.68);
      this.stageGroup.add(nightstand3, nightstand3Legs);

      const candle3 = PropBuilders.createCandleInBrassHolder(this.mats);
      candle3.root.position.set(-4.82, -0.22, -1.68);
      const candle3AO = createContactShadow(0.66, 0.66, 0.82, -0.214);
      candle3AO.position.set(-4.82, -0.214, -1.68);
      this.stageGroup.add(candle3.root, candle3AO);
      this.activeCandleFlame = candle3.flameGroup;
      this.candleLight.position.set(-4.82, 1.30, -1.68);

      // 2. Giant Sprawled Face-Up: Full Continuous Flow from Belly Dome -> Rising Chest -> Open V-Collar -> Beard & Sleeping Face!
      this.giantRoot.position.set(0.06, -1.16, -2.62);
      this.giantRoot.rotation.set(-0.58, 0.0, 0.0);
      this.giantHead.rotation.set(0.42, 0.0, 0.0);
      this.giantTorsoGroup.visible = true;

      // 3. Sculpted Organic Velvet-Waistcoat Belly Dome bridging seamlessly at z = -1.15 .. -2.15 into Giant's rising chest!
      this.stage3BellyDome = new THREE.Group();
      const domeSegsX = 48;
      const domeSegsZ = 38;
      const domeGeom = new THREE.PlaneGeometry(7.2, 5.4, domeSegsX, domeSegsZ);
      domeGeom.rotateX(-Math.PI / 2);
      const dPos = domeGeom.attributes.position;
      for (let i = 0; i < dPos.count; i++) {
        const x = dPos.getX(i) + 0.05;
        const z = dPos.getZ(i) + 0.55;
        const nx = (x - 0.05) / 3.45;
        const nz = (z - 0.55) / 2.45;
        const rSq = nx * nx + nz * nz;
        let h = 0.025 - Math.pow(Math.min(1.5, rSq), 1.35) * 0.16;
        // Seamless upward bridge across z ∈ [-1.15 .. -2.15] into the Giant's rising chest & open V-neck shirt!
        if (z < -1.12) {
          const bridgeT = smoothstep(-1.12, -2.15, z);
          const centerSpan = Math.exp(-Math.pow((x - 0.05) / 2.45, 2));
          h += bridgeT * bridgeT * 0.56 * centerSpan;
        }
        const seamDip = Math.exp(-Math.pow((x - 0.05) * 14.0, 2)) * 0.018;
        dPos.setXYZ(i, x, h - seamDip, z);
      }
      domeGeom.computeVertexNormals();
      const bellyMesh = new THREE.Mesh(domeGeom, this.mats.giantWaistcoatMat);
      bellyMesh.receiveShadow = true;
      bellyMesh.castShadow = true;
      this.stage3BellyDome.add(bellyMesh);

      // Curved waistcoat placket seam + 3 hammered brass buttons
      const placketPts = [];
      for (let s = 0; s <= 20; s++) {
        const pz = -1.05 + (s / 20) * 3.15;
        placketPts.push(new THREE.Vector3(0.06, this.getPlaySurfaceY(0.06, pz) + 0.006, pz));
      }
      const placketStrip = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(placketPts), 20, 0.045, 10, false),
        this.mats.darkTimberMat
      );
      placketStrip.scale.set(1.4, 0.25, 1.0);
      this.stage3BellyDome.add(placketStrip);

      [-0.25, 0.65, 1.55].forEach((bz) => {
        const by = this.getPlaySurfaceY(0.22, bz);
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.036, 24), this.mats.brassAccentMat);
        btn.position.set(0.22, by + 0.016, bz);
        btn.castShadow = true;
        this.stage3BellyDome.add(btn);
      });

      // Curved thin white linen shirt V-collar folds bridging belly dome smoothly into Giant's open chest & beard
      [-1, 1].forEach((dir) => {
        const foldGeom = new THREE.BoxGeometry(1.18, 0.055, 0.96, 12, 2, 10);
        const fPos = foldGeom.attributes.position;
        for (let i = 0; i < fPos.count; i++) {
          const fx = fPos.getX(i);
          let fy = fPos.getY(i);
          const fz = fPos.getZ(i);
          fy += Math.sin(((fx * dir + 0.59) / 1.18) * Math.PI) * 0.045 - fz * 0.18;
          fPos.setY(i, fy);
        }
        foldGeom.computeVertexNormals();
        const collarFold = new THREE.Mesh(foldGeom, this.mats.giantShirtMat);
        collarFold.position.set(dir * 0.76, 0.18, -1.52);
        collarFold.rotation.set(0.32, dir * 0.36, -dir * 0.16);
        collarFold.receiveShadow = collarFold.castShadow = true;
        this.stage3BellyDome.add(collarFold);
      });
      this.stageGroup.add(this.stage3BellyDome);

      // 4. Giant's Massive 5-Fingered Left & Right Hands & Continuous Sleeves Framing the Belly
      this._setGiantHandsPose(
        new THREE.Vector3(-3.58, -0.14, -0.25),
        0.32,
        new THREE.Vector3(3.58, -0.14, -0.25),
        -0.32
      );

      // 5. Contextual Waistcoat Pads/Dishes for Stage 3's 6 Treasures + Curved-Surface Contact AO Shadows!
      const placeBellyPad = (mesh, x, z, rotY, rx, rz) => {
        const sy = this.getPlaySurfaceY(x, z);
        mesh.position.set(x, sy, z);
        if (rotY) mesh.rotation.y = rotY;
        const padAO = createSurfaceContactShadow(rx || 0.44, rz || 0.42, 0.74, x, z, this._surfaceFnBound, rotY || 0, sy + 0.004);
        padAO.position.set(x, sy + 0.004, z);
        if (rotY) padAO.rotation.y = rotY;
        this.stageGroup.add(mesh, padAO);
      };
      placeBellyPad(PropBuilders.createCrinkledWaxPaper(this.mats), -1.10, 1.25, 0.3, 0.38, 0.36);
      placeBellyPad(PropBuilders.createBrassValetDish(this.mats), 0.85, 1.30, 0, 0.56, 0.56);
      placeBellyPad(PropBuilders.createCrinkledWaxPaper(this.mats), -0.15, 0.85, -0.2, 0.38, 0.36);
      placeBellyPad(PropBuilders.createBrassValetDish(this.mats), 1.25, 0.45, 0.4, 0.56, 0.56);
      const crownPillow = new THREE.Mesh(createRoundedBoxGeometry(0.66, 0.032, 0.62, 0.014, 4), this.mats.royalTapestryMat);
      placeBellyPad(crownPillow, -0.85, 0.35, 0.2, 0.40, 0.38);
      placeBellyPad(PropBuilders.createCrinkledWaxPaper(this.mats), 0.35, 0.20, -0.35, 0.38, 0.36);

      // 6. Divided Wooden Prankster Caddy with Curved Belly Contact AO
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

      // Pulled-back Stage 3 Camera framing belly dome, both 5-fingered hands, continuous sleeves, chest & sleeping face!
      this.cameraBasePos.set(0.0, 4.72, 7.32);
      this.cameraLookBase.set(0.04, 0.88, -0.98);
    }

    /**
     * Stage-specific Foreground Silhouette Framing Layer (ZERO floating hemispheres or protruding ladle!)
     */
    _buildStageForegroundSilhouettes(stageNum) {
      const fgGroup = new THREE.Group();
      this.stageGroup.add(fgGroup);

      if (stageNum === 1) {
        // Left Outer Edge: Grounded Stone Arch Pier at x = -5.45 (floor y=-3.10 to y=4.80) + Pier-Mounted Iron Bracket (no floating ladle!)
        const leftArchPier = new THREE.Mesh(createRoundedBoxGeometry(0.96, 7.9, 0.96, 0.10, 4), this.mats.castleWallMat);
        leftArchPier.position.set(-5.45, 0.85, 2.65);
        const ironBracket = new THREE.Mesh(createRoundedBoxGeometry(0.42, 0.10, 0.10, 0.02, 3), this.mats.charcoalDoodleMat);
        ironBracket.position.set(-4.88, 2.45, 2.65);

        // Right Outer Edge: Grounded High-Back Carved Oak Side Chair at x = +4.95
        const chairSeat = new THREE.Mesh(createRoundedBoxGeometry(1.35, 0.22, 1.45, 0.05, 3), this.mats.darkTimberMat);
        chairSeat.position.set(5.05, -1.35, 2.25);
        const chairPostF = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.75, 18), this.mats.darkTimberMat);
        chairPostF.position.set(4.52, -0.72, 2.85);
        chairPostF.rotation.z = 0.05;
        const finialPts = [
          new THREE.Vector2(0.005, 0.0), new THREE.Vector2(0.18, 0.06),
          new THREE.Vector2(0.10, 0.18), new THREE.Vector2(0.20, 0.34),
          new THREE.Vector2(0.005, 0.50)
        ];
        const chairFinial = new THREE.Mesh(new THREE.LatheGeometry(finialPts, 20), this.mats.darkTimberMat);
        chairFinial.position.set(4.40, 1.64, 2.85);

        fgGroup.add(leftArchPier, ironBracket, chairSeat, chairPostF, chairFinial);
      } else if (stageNum === 2) {
        [-1, 1].forEach((side) => {
          const px = side < 0 ? -4.85 : 4.65;
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 7.0, 20), this.mats.darkTimberMat);
          post.position.set(px, 0.40, 2.85);
          const acorn = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 14), this.mats.darkTimberMat);
          acorn.scale.set(1.0, 1.35, 1.0);
          acorn.position.set(px, 3.95, 2.85);
          const canopySwag = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, 3.4, 16), this.mats.windowCurtainMat);
          canopySwag.position.set(px - side * 0.35, 2.15, 2.78);
          canopySwag.rotation.z = -side * 0.14;
          fgGroup.add(post, acorn, canopySwag);
        });
      } else {
        [-1, 1].forEach((side) => {
          const px = side * 4.45;
          const brassPost = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 4.1, 18), this.mats.brassAccentMat);
          brassPost.position.set(px, -1.05, 2.85);
          const brassBall = new THREE.Mesh(new THREE.SphereGeometry(0.20, 20, 16), this.mats.brassAccentMat);
          brassBall.position.set(px, 1.04, 2.85);
          const railArcCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(px, 0.76, 2.85),
            new THREE.Vector3(side * 3.85, 0.36, 2.92),
            new THREE.Vector3(side * 3.35, -0.25, 2.95)
          ]);
          const railArc = new THREE.Mesh(new THREE.TubeGeometry(railArcCurve, 16, 0.055, 12, false), this.mats.brassAccentMat);
          fgGroup.add(brassPost, brassBall, railArc);
        });
      }
    }

    _spawnPrankToolTray(toolDefs) {
      if (!toolDefs || toolDefs.length === 0) return;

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
      const caddyY = this.getPlaySurfaceY(cx, cz);

      const caddyGroup = new THREE.Group();
      caddyGroup.position.set(cx, caddyY, cz);
      let caddyRotY = 0;
      if (toolDefs.length === 2) {
        caddyRotY = Math.atan2(toolDefs[1].pos[2] - toolDefs[0].pos[2], toolDefs[1].pos[0] - toolDefs[0].pos[0]);
        caddyGroup.rotation.y = caddyRotY;
      }

      const trayFloor = new THREE.Mesh(
        createRoundedBoxGeometry(boxW, 0.042, 0.78, 0.018, 4),
        this.mats.darkTimberMat
      );
      trayFloor.position.y = 0.021;
      trayFloor.castShadow = trayFloor.receiveShadow = true;
      caddyGroup.add(trayFloor);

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

      const caddyShadow = createSurfaceContactShadow(
        boxW * 0.54,
        0.48,
        0.78,
        cx,
        cz,
        this.currentStage === 3 ? this._surfaceFnBound : null,
        caddyRotY,
        0.004
      );
      caddyGroup.add(caddyShadow);
      this.stageGroup.add(caddyGroup);

      toolDefs.forEach((td) => {
        const baseY = this.getPlaySurfaceY(td.pos[0], td.pos[2]) + 0.044;
        const root = new THREE.Group();
        root.position.set(td.pos[0], 0.0, td.pos[2]);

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
      const surfFn = this.currentStage === 3 ? this._surfaceFnBound : null;
      const root = new THREE.Group();
      root.position.set(hs.pos[0], surfaceY, hs.pos[2]);
      root.add(createSurfaceContactShadow(0.88, 0.88, 0.80, hs.pos[0], hs.pos[2], surfFn, 0, 0.005));

      // Surface-conformant woven braided coaster mat (hugs curved belly dome on Stage 3 so edges never hover!)
      const coasterMat = hs.kind === 'tickle' ? this.mats.slipperPlushMat : this.mats.pillowLinenMat;
      const padGeom = new THREE.CylinderGeometry(0.75, 0.78, 0.018, 32, 1);
      if (surfFn) {
        const pPos = padGeom.attributes.position;
        for (let i = 0; i < pPos.count; i++) {
          const lx = pPos.getX(i);
          const ly = pPos.getY(i);
          const lz = pPos.getZ(i);
          const dy = surfFn(hs.pos[0] + lx, hs.pos[2] + lz) - surfaceY;
          pPos.setY(i, ly + dy);
        }
        padGeom.computeVertexNormals();
      }
      const wovenPad = new THREE.Mesh(padGeom, coasterMat);
      wovenPad.position.y = 0.009;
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
        const saucer = new THREE.Mesh(new THREE.LatheGeometry(saucerPts, 36), this.mats.ceramicGlazeMat);
        const cup = new THREE.Mesh(new THREE.LatheGeometry(cupPts, 36), this.mats.ceramicGlazeMat);
        saucer.castShadow = cup.castShadow = true;
        saucer.receiveShadow = cup.receiveShadow = true;

        const tea = new THREE.Mesh(new THREE.CylinderGeometry(0.455, 0.435, 0.04, 32), this.mats.teaLiquidMat);
        tea.position.y = 0.44;
        // Thin amber liquid meniscus ring hugging inner porcelain wall
        const meniscus = new THREE.Mesh(new THREE.TorusGeometry(0.445, 0.014, 10, 32), this.mats.teaLiquidMat);
        meniscus.rotation.x = Math.PI / 2;
        meniscus.position.y = 0.460;

        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.045, 16, 24), this.mats.ceramicGlazeMat);
        handle.position.set(0.56, 0.39, 0);
        handle.castShadow = true;
        root.add(saucer, cup, tea, meniscus, handle);

        // 3 Delicate Rising Translucent Steam Wisps
        const steamCanvas = document.createElement('canvas');
        steamCanvas.width = 64;
        steamCanvas.height = 128;
        const stCtx = steamCanvas.getContext('2d');
        const stGrad = stCtx.createRadialGradient(32, 64, 2, 32, 64, 30);
        stGrad.addColorStop(0.0, 'rgba(255, 248, 236, 0.45)');
        stGrad.addColorStop(0.5, 'rgba(240, 235, 228, 0.16)');
        stGrad.addColorStop(1.0, 'rgba(240, 235, 228, 0.0)');
        stCtx.fillStyle = stGrad;
        stCtx.fillRect(0, 0, 64, 128);
        const steamTex = new THREE.CanvasTexture(steamCanvas);

        for (let s = 0; s < 3; s++) {
          const wispMat = new THREE.MeshBasicMaterial({
            map: steamTex,
            transparent: true,
            opacity: 0.24,
            depthWrite: false,
            side: THREE.DoubleSide
          });
          const wisp = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.56), wispMat);
          wisp.position.set((s - 1) * 0.12, 0.72 + s * 0.22, (s % 2 - 0.5) * 0.08);
          root.add(wisp);
          this.teaSteamWisps.push({ mesh: wisp, phase: s * 2.1, baseX: (s - 1) * 0.12 });
        }
      } else if (hs.label === 'breadbasket') {
        // Woven Oak Bread Basket + 3 Lowered Dinner Rolls (r=0.19, y=0.21) + Non-Penetrating Draped Linen Napkin!
        const basketPts = [
          new THREE.Vector2(0.005, 0.01), new THREE.Vector2(0.56, 0.01),
          new THREE.Vector2(0.72, 0.38), new THREE.Vector2(0.65, 0.40),
          new THREE.Vector2(0.50, 0.08), new THREE.Vector2(0.005, 0.08)
        ];
        const basket = new THREE.Mesh(new THREE.LatheGeometry(basketPts, 32), this.mats.oakFurnitureMat);
        basket.castShadow = true;
        basket.receiveShadow = true;
        root.add(basket);

        // Lowered r=0.19 rolls at y=0.21 (roll tops at y ≈ 0.358, safely 14cm below support dome y=0.50+ -> ZERO cloth poke-through!)
        [
          [-0.18, 0.21, -0.09, 0.19],
          [0.18, 0.21, -0.05, 0.19],
          [0.01, 0.21, 0.16, 0.19]
        ].forEach(([rx, ry, rz, rr]) => {
          const roll = new THREE.Mesh(new THREE.SphereGeometry(rr, 22, 18), this.mats.honeyBiscuitMat);
          roll.scale.set(1.06, 0.78, 1.0);
          roll.position.set(rx, ry, rz);
          roll.castShadow = true;
          roll.receiveShadow = true;
          root.add(roll);
        });

        clothRef = new VerletCloth({
          cols: 13,
          rows: 13,
          width: 1.46,
          height: 1.46,
          pleatAmp: 0,
          iterations: 4,
          gravity: new THREE.Vector3(0, -3.2, 0),
          localSupportSphere: { x: 0, y: 0.15, z: 0, r: 0.48, scaleY: 1.25 },
          floorY: 0.11,
          material: this.mats.napkinClothMat,
          pinPredicate: (c, r, u, v) => {
            const rad = Math.hypot(u - 0.5, v - 0.5) * 2.0;
            return rad <= 0.46;
          },
          shapeOffsetFn: (c, r, u, v, w, h) => {
            const dx = (u - 0.5) * w;
            const dz = (v - 0.5) * h;
            const radNorm = Math.min(1.42, Math.hypot(u - 0.5, v - 0.5) * 2.0);
            const dome = Math.cos(Math.min(1.0, radNorm * 0.78) * Math.PI * 0.5);
            const ripple = Math.sin(Math.atan2(dz, dx) * 6.0) * 0.022 * smoothstep(0.4, 1.1, radNorm);
            const y = 0.14 + dome * 0.36 + ripple;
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
        const trimGeom = new THREE.TorusGeometry(0.44, 0.075, 16, 32);
        const trPos = trimGeom.attributes.position;
        for (let i = 0; i < trPos.count; i++) {
          const x = trPos.getX(i);
          const y = trPos.getY(i);
          const z = trPos.getZ(i);
          const ang = Math.atan2(y, x);
          const fluff = 1.0 + Math.sin(ang * 9.0) * 0.06;
          trPos.setXYZ(i, x * fluff, y * fluff, z);
        }
        trimGeom.computeVertexNormals();
        const trim = new THREE.Mesh(trimGeom, this.mats.whiteFeatherMat);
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
        // Tailored Curved Velvet Welt Pocket + 2 Softly Folded Draped Satin Pocket-Square Kerchief Petals (ZERO pink traffic cone!)
        const pocketGeom = createRoundedBoxGeometry(1.22, 0.32, 0.84, 0.11, 5);
        const pkPos = pocketGeom.attributes.position;
        for (let i = 0; i < pkPos.count; i++) {
          const px = pkPos.getX(i);
          let py = pkPos.getY(i); // -0.16 .. +0.16
          const pz = pkPos.getZ(i);
          // Contour underside to hug belly dome & swell pouch softly in middle
          const bellyDrop = surfFn ? (surfFn(hs.pos[0] + px, hs.pos[2] + pz) - surfaceY) : 0;
          const pouchSwell = Math.cos((px / 0.65) * Math.PI * 0.5) * Math.cos((pz / 0.46) * Math.PI * 0.5) * 0.055;
          py += 0.16 + bellyDrop + (py > 0 ? pouchSwell : 0);
          pkPos.setXYZ(i, px, py, pz);
        }
        pocketGeom.computeVertexNormals();
        const pocket = new THREE.Mesh(pocketGeom, this.mats.giantWaistcoatMat);
        pocket.castShadow = pocket.receiveShadow = true;

        // Stitched upper welt lip along pocket opening
        const weltCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.54, 0.30, -0.14),
          new THREE.Vector3(0.0, 0.35, -0.18),
          new THREE.Vector3(0.54, 0.30, -0.14)
        ]);
        const weltLip = new THREE.Mesh(new THREE.TubeGeometry(weltCurve, 18, 0.045, 12, false), this.mats.giantWaistcoatMat);
        weltLip.castShadow = true;

        // Two softly folded & draped satin pocket-square kerchief folds emerging from the pocket slit
        const makeDrapedKerchiefFold = (offsetX, width, height, tiltZ, rotY) => {
          const fGeom = new THREE.PlaneGeometry(width, height, 12, 12);
          const fPos = fGeom.attributes.position;
          for (let i = 0; i < fPos.count; i++) {
            const u = (fPos.getX(i) / width) + 0.5; // 0..1
            const v = (fPos.getY(i) / height) + 0.5; // 0 bottom inside pocket -> 1 draped tip
            // Fan & fold satin fabric into a soft curved petal with gentle wave pleats
            const fan = 0.45 + v * 0.75;
            const fx = (u - 0.5) * width * fan;
            const arch = Math.sin(u * Math.PI) * (0.08 + v * 0.11);
            const droopY = v * height * 0.92 - Math.pow(v, 2.4) * 0.11;
            const pleatZ = arch + Math.sin(u * Math.PI * 3.0) * 0.025 * v + Math.pow(v, 1.8) * 0.14;
            fPos.setXYZ(i, fx, droopY, pleatZ);
          }
          fGeom.computeVertexNormals();
          const fMesh = new THREE.Mesh(fGeom, this.mats.ribbonClothMat);
          fMesh.position.set(offsetX, 0.27, -0.15);
          fMesh.rotation.set(-0.22, rotY, tiltZ);
          fMesh.castShadow = fMesh.receiveShadow = true;
          return fMesh;
        };
        const kerchiefA = makeDrapedKerchiefFold(-0.22, 0.38, 0.34, 0.26, 0.18);
        const kerchiefB = makeDrapedKerchiefFold(-0.04, 0.32, 0.28, -0.18, -0.24);

        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.05, 22), this.mats.brassAccentMat);
        btn.position.set(0.16, 0.36, 0.12);
        btn.castShadow = true;
        root.add(pocket, weltLip, kerchiefA, kerchiefB, btn);
      } else {
        // Tapered Tufted White Fur Shawl Collar + Coaxially-Capped Tilted Glass Pepper Shaker with Visible Peppercorns Inside!
        const collarGeom = new THREE.TorusGeometry(0.56, 0.20, 22, 40, Math.PI * 1.28);
        const clPos = collarGeom.attributes.position;
        for (let i = 0; i < clPos.count; i++) {
          const x = clPos.getX(i);
          const y = clPos.getY(i);
          const z = clPos.getZ(i);
          const ang = ((Math.atan2(y, x) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 1.28);
          const tEnd = Math.max(0, Math.min(1, ang));
          const cx = Math.cos(tEnd * Math.PI * 1.28) * 0.56;
          const cy = Math.sin(tEnd * Math.PI * 1.28) * 0.56;
          // Taper shawl ends & sculpt fluffy fur-lock tufts
          const taper = 0.52 + Math.sin(tEnd * Math.PI) * 0.56;
          const tuft = 1.0 + Math.sin(tEnd * 28.0) * 0.075 + Math.cos(z * 26.0) * 0.045;
          clPos.setXYZ(i, cx + (x - cx) * taper * tuft, cy + (y - cy) * taper * tuft, z * taper * 0.88 * tuft);
        }
        collarGeom.computeVertexNormals();
        const collar = new THREE.Mesh(collarGeom, this.mats.whiteFeatherMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.y = 0.17;
        collar.castShadow = collar.receiveShadow = true;

        // Tilted Emerald Glass Pepper Shaker with Brass Perforated Dome Cap PARENTED DIRECTLY to shaker!
        const shakerPts = [
          new THREE.Vector2(0.005, 0.0), new THREE.Vector2(0.22, 0.0),
          new THREE.Vector2(0.25, 0.38), new THREE.Vector2(0.13, 0.51),
          new THREE.Vector2(0.12, 0.56), new THREE.Vector2(0.005, 0.56)
        ];
        const shaker = new THREE.Mesh(new THREE.LatheGeometry(shakerPts, 26), this.mats.pepperGlassMat);
        shaker.position.set(0.24, 0.06, -0.14);
        shaker.rotation.set(0.08, 0.12, -0.28);
        shaker.castShadow = true;

        // Brass collar & dome cap right on the bottle mouth (0, 0.56, 0) in shaker's local space -> NEVER floats detached!
        const neckBand = new THREE.Mesh(new THREE.CylinderGeometry(0.126, 0.130, 0.05, 22), this.mats.brassAccentMat);
        neckBand.position.set(0, 0.555, 0);
        const domeCap = new THREE.Mesh(
          new THREE.SphereGeometry(0.124, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
          this.mats.brassAccentMat
        );
        domeCap.position.set(0, 0.575, 0);
        domeCap.castShadow = true;
        // 5 tiny pepper-shaker holes on top of the brass dome cap
        [[0, 0], [0.048, 0], [-0.048, 0], [0, 0.048], [0, -0.048]].forEach(([hx, hz]) => {
          const holeDot = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.015, 8), this.mats.charcoalDoodleMat);
          holeDot.position.set(hx, 0.692 - (hx * hx + hz * hz) * 2.2, hz);
          shaker.add(holeDot);
        });
        shaker.add(neckBand, domeCap);

        // Cluster of 14 dark whole black peppercorns visible inside the tilted emerald glass shaker!
        for (let p = 0; p < 14; p++) {
          const ang = p * 2.399;
          const rad = 0.04 + (p % 4) * 0.036;
          const py = 0.045 + Math.floor(p / 4) * 0.055;
          const grain = new THREE.Mesh(new THREE.DodecahedronGeometry(0.032, 0), this.mats.charcoalDoodleMat);
          grain.position.set(Math.cos(ang) * rad + 0.02, py, Math.sin(ang) * rad);
          shaker.add(grain);
        }

        root.add(collar, shaker);
      }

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
      const bellShadow = createSurfaceContactShadow(0.55, 0.55, 0.74, pos.x, pos.z, this._surfaceFnBound, 0, 0.005);
      root.add(bellShadow, bell, hitProxy);

      const bellObj = { kind: 'friendBell', root, bell, hitProxy };
      hitProxy.userData.interactable = bellObj;
      return bellObj;
    }

    /**
     * Compact Basket-Scaled Treasure Pile (fits 18 treasures neatly inside the 0.48m inner wicker basket!)
     */
    addTreasureToBurrowPile(treasureType, indexZeroBased) {
      const prop = this._createTreasureByType(treasureType, indexZeroBased);
      const jit = (((indexZeroBased * 37 + 13) % 11) - 5) / 5; // deterministic jitter ∈ [-1, +1]
      let px = 0;
      let py = 0;
      let pz = 0;
      if (indexZeroBased < 8) {
        const ang = (indexZeroBased / 8) * Math.PI * 2 + 0.32;
        const r = 0.27 + jit * 0.038;
        px = Math.cos(ang) * r;
        pz = Math.sin(ang) * r * 0.86;
        py = 0.05;
      } else if (indexZeroBased < 14) {
        const k = indexZeroBased - 8;
        const ang = (k / 6) * Math.PI * 2 + 0.74;
        const r = 0.17 + jit * 0.028;
        px = Math.cos(ang) * r;
        pz = Math.sin(ang) * r * 0.88;
        py = 0.23;
      } else {
        const k = indexZeroBased - 14;
        const ang = (k / 4) * Math.PI * 2 + 0.4;
        const r = indexZeroBased === 17 ? 0.0 : 0.08;
        px = Math.cos(ang) * r;
        pz = Math.sin(ang) * r;
        py = indexZeroBased === 17 ? 0.54 : 0.40;
      }
      prop.position.set(px, py, pz);
      prop.rotation.set((indexZeroBased % 3 - 1) * 0.14, indexZeroBased * 1.1, (indexZeroBased % 2) * 0.12);
      prop.scale.setScalar(0.74);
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
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), this.mats.sleepBubbleMat);
        drop.position.copy(origin);
        const theta = (i / 22) * Math.PI * 2;
        const vy = 1.6 + (i % 4) * 0.6;
        const vr = 1.4 + (i % 3) * 0.7;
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
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 12), this.mats.whiteFeatherMat);
        puff.position.copy(fromPos).add(new THREE.Vector3((i % 3 - 1) * 0.15, 0.25, 0));
        this.scene.add(puff);
        this.ticklePuffs.push({ mesh: puff, age: 0, seed: i });
      }
    }

    update(dt, time, gameState) {
      const breathPhase = Math.sin(time * 1.65);

      // 1. Live Candle Flame, Hearth Floor Coals & Teacup Steam Wisps
      const flicker = Math.sin(time * 11.3) * 0.048 + Math.cos(time * 17.7) * 0.036;
      this.candleLight.intensity = 1.18 + flicker;
      if (this.activeCandleFlame) {
        this.activeCandleFlame.scale.set(1.0 - flicker * 0.5, 1.0 + flicker * 1.1, 1.0 - flicker * 0.5);
        this.activeCandleFlame.rotation.z = Math.sin(time * 8.4) * 0.07;
      }
      const emberPulse = Math.sin(time * 6.8) * 0.12 + Math.cos(time * 12.4) * 0.08;
      this.fireplaceLight.intensity = 0.78 + emberPulse * 0.75;
      if (this.hearthEmberMat) {
        this.hearthEmberMat.emissiveIntensity = 1.35 + emberPulse * 1.2;
      }

      for (let s = 0; s < this.teaSteamWisps.length; s++) {
        const sw = this.teaSteamWisps[s];
        const cyc = ((time * 0.36 + sw.phase * 0.25) % 1.0);
        sw.mesh.position.y = 0.62 + cyc * 0.68;
        sw.mesh.position.x = sw.baseX + Math.sin(time * 1.8 + sw.phase) * 0.065;
        sw.mesh.material.opacity = Math.sin(cyc * Math.PI) * 0.22;
        sw.mesh.lookAt(this.camera.position);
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

      // 4. Giant Posture, Breathing Chest/Duvet/Belly & 5-Fingered Hand Animations
      if (gameState.terminalState === null) {
        this.giantTorsoGroup.scale.set(1.0 + breathPhase * 0.020, 1.0 + breathPhase * 0.024, 1.0 + breathPhase * 0.034);
        this.giantMouth.scale.set(1.05, 0.55 + Math.max(0, breathPhase) * 0.36, 0.85);
        if (this.stage2Duvet) {
          this.stage2Duvet.position.y = Math.max(0, breathPhase) * 0.028;
        }
        if (this.stage3BellyDome) {
          this.stage3BellyDome.position.y = breathPhase * 0.018;
        }
        this.giantLeftArm.position.y = this.giantLeftArmBasePos.y + breathPhase * 0.007;
        this.giantRightArm.position.y = this.giantRightArmBasePos.y + breathPhase * 0.007;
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

      // Update Mouse & Moved-Treasure Curved Contact AO dynamically on Stage 3 Belly Dome
      if (this.currentStage === 3) {
        if (this.mouseShadow.visible) {
          updateSurfaceContactShadow(
            this.mouseShadow,
            this.mouseGroup.position.x,
            this.mouseGroup.position.z,
            this._surfaceFnBound,
            0,
            0.005
          );
        }
        for (let t = 0; t < this.activeTreasures.length; t++) {
          const tr = this.activeTreasures[t];
          if (!tr.delivered && tr.root.visible) {
            updateSurfaceContactShadow(
              tr.shadow,
              tr.root.position.x,
              tr.root.position.z,
              this._surfaceFnBound,
              0
            );
          }
        }
      }

      // 5. 5-tier Teardrop Thin-Film Snot-Bubble update
      const tierScales = [0.22, 0.38, 0.56, 0.74, 0.88, 1.04];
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

      // 7. Subtle Hiding-Spot Firefly Motes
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

      // 10. Dynamic Perspective Camera (balanced mouse-follow clamp focusShiftX=±0.75, focusShiftZ=±0.45)
      const wideZ = this.cameraWideMode ? 2.05 : 0.0;
      const wideY = this.cameraWideMode ? 1.25 : 0.0;
      const bellyCamSway = gameState.stage === 3 ? breathPhase * 0.09 : 0.0;

      const focusShiftX = THREE.MathUtils.clamp(this.mouseGroup.position.x * 0.18, -0.75, 0.75);
      const focusShiftZ = THREE.MathUtils.clamp(this.mouseGroup.position.z * 0.12, -0.45, 0.45);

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
