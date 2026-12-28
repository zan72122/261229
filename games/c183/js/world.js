/**
 * js/world.js
 * True-3D Castle World, Sky Gradient, Fog, InstancedMeshes, Cozy Burrow 3D Pile,
 * Comical Sleeping Giant (with VerletCloth Beard & VerletBubble Snot-Bubble + 8 Prank Slots),
 * Little Mouse Character, and 3 Stage Environments (18 Treasures, 4 Prank Types/8 Spots, 6 Hiding Spots).
 */
(function (global) {
  'use strict';

  const { oklchHex, oklchCss, oklchThreeColor } = global.TextureSystem;
  const { RoomEnvironment, createRoundedBoxGeometry, createContactShadow, PropBuilders } = global.GeometryEnv;
  const { VerletCloth, VerletBubble } = global.VerletPhysics;

  // Exact item manifest matching 核の指示文 (6 types, 18 total across 3 stages: 6 + 6 + 6)
  // ①チーズ(4) ②角砂糖(3) ③金貨(4) ④キャンディ(3) ⑤金の指輪(2) ⑥ミニ王冠(2) = 18個
  const STAGE_TREASURE_SPECS = {
    1: [
      { id: 't1_cheese_a', type: 'cheese', pos: [-1.15, 0, 0.85], rotY: 0.35 },
      { id: 't1_cheese_b', type: 'cheese', pos: [0.55, 0, 1.35], rotY: -0.6 },
      { id: 't1_sugar_a', type: 'sugar', pos: [-0.35, 0, -0.15], rotY: 0.2 },
      { id: 't1_sugar_b', type: 'sugar', pos: [1.35, 0, 0.45], rotY: 0.8 },
      { id: 't1_coin_a', type: 'coin', pos: [-1.65, 0, -0.45], rotY: 0.1 },
      { id: 't1_candy_a', type: 'candy', pos: [0.25, 0, 0.55], rotY: -0.3 }
    ],
    2: [
      { id: 't2_cheese_a', type: 'cheese', pos: [-1.25, 0, 0.95], rotY: -0.4 },
      { id: 't2_sugar_a', type: 'sugar', pos: [-0.25, 0, 1.35], rotY: 0.5 },
      { id: 't2_coin_a', type: 'coin', pos: [0.65, 0, 0.85], rotY: 0.0 },
      { id: 't2_coin_b', type: 'coin', pos: [-1.55, 0, -0.25], rotY: 0.4 },
      { id: 't2_candy_a', type: 'candy', pos: [1.45, 0, 1.15], rotY: 0.25 },
      { id: 't2_ring_a', type: 'ring', pos: [-0.45, 0, 0.25], rotY: -0.5 }
    ],
    3: [
      { id: 't3_cheese_a', type: 'cheese', pos: [-1.10, 0, 1.25], rotY: 0.45 },
      { id: 't3_coin_a', type: 'coin', pos: [0.85, 0, 1.30], rotY: -0.2 },
      { id: 't3_candy_a', type: 'candy', pos: [-0.15, 0, 0.85], rotY: 0.15 },
      { id: 't3_ring_a', type: 'ring', pos: [1.25, 0, 0.45], rotY: 0.7 },
      { id: 't3_crown_a', type: 'crown', pos: [-0.85, 0, 0.35], rotY: -0.3 },
      { id: 't3_crown_b', type: 'crown', pos: [0.35, 0, 0.20], rotY: 0.4 }
    ]
  };

  // Exact prank target manifest matching 核の指示文:
  // 全4種類・最大8箇所 (第1段階: 0箇所 / 第2段階: 3箇所 / 第3段階: 5箇所)
  // ①ほっぺ渦巻き落書き(2) ②あご・胸元リボン(2) ③くるくる口ヒゲ＆丸メガネ(2) ④鼻先羽くすぐり＆頭ミニ紙王冠(2)
  const PRANK_SLOTS_SPEC = [
    // Stage 2 (3 spots)
    { id: 'p2_cheek_left', stage: 2, toolType: 'crayon', category: 'cheek_doodle', isTickle: false, localOffset: [-0.72, -0.08, 0.96] },
    { id: 'p2_cheek_right', stage: 2, toolType: 'crayon', category: 'cheek_doodle', isTickle: false, localOffset: [0.72, -0.08, 0.96] },
    { id: 'p2_chin_ribbon', stage: 2, toolType: 'ribbon', category: 'ribbon_deco', isTickle: false, localOffset: [0.0, -0.78, 1.05] },
    // Stage 3 (5 spots)
    { id: 'p3_chest_ribbon', stage: 3, toolType: 'ribbon', category: 'ribbon_deco', isTickle: false, localOffset: [0.0, -1.55, 1.18] },
    { id: 'p3_mustache', stage: 3, toolType: 'crayon', category: 'mustache_glasses', isTickle: true, localOffset: [0.0, -0.34, 1.14] },
    { id: 'p3_glasses', stage: 3, toolType: 'crayon', category: 'mustache_glasses', isTickle: false, localOffset: [0.0, 0.34, 1.06] },
    { id: 'p3_nose_feather', stage: 3, toolType: 'feather', category: 'feather_crown', isTickle: true, localOffset: [0.0, 0.04, 1.48] },
    { id: 'p3_head_crown', stage: 3, toolType: 'papercrown', category: 'feather_crown', isTickle: false, localOffset: [0.0, 1.16, 0.45] }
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

  class CastleWorld {
    constructor(canvas) {
      this.canvas = canvas;
      const width = window.innerWidth || 1194;
      const height = window.innerHeight || 834;

      // Renderer setup with ACESFilmicToneMapping (exposure 1.06 in [1.0, 1.15]) & 2048 PCFSoftShadowMap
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
      // Atmospheric twilight fog for true 3D depth
      this.scene.fog = new THREE.FogExp2(oklchHex(0.24, 0.055, 272), 0.021);

      // PMREMGenerator + RoomEnvironment reflections for gold, ruby, tea, mirror, and snot-bubble
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      pmrem.compileEquirectangularShader();
      this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      this.scene.environment = this.envRT.texture;
      pmrem.dispose();

      // Perspective camera (dynamic movement + drag parallax + user orbit)
      this.camera = new THREE.PerspectiveCamera(44, width / height, 0.15, 110);
      this.cameraBasePos = new THREE.Vector3(0, 5.2, 7.6);
      this.cameraTargetPos = new THREE.Vector3(0, 5.2, 7.6);
      this.cameraLookBase = new THREE.Vector3(0, 0.45, -0.4);
      this.cameraLookCur = new THREE.Vector3(0, 0.45, -0.4);
      this.cameraOrbitOffset = new THREE.Vector2(0, 0);
      this.cameraWideMode = false;
      this.camera.position.copy(this.cameraBasePos);
      this.camera.lookAt(this.cameraLookCur);

      // Procedural Texture & Tracked Material Library
      this.texLib = global.TextureSystem.createTextureAndMaterialLibrary();
      this.mats = this.texLib.materials;

      this.verletCloths = [];
      this.soundRipples = [];
      this.popDroplets = [];
      this.ticklePuffs = [];

      this._buildSkyGradientAndLights();
      this._buildCastleArchitecture();
      this._buildCozyBurrow();
      this._buildGiantActor();
      this._buildMouseActor();

      // Stage container groups
      this.stageGroup = new THREE.Group();
      this.scene.add(this.stageGroup);

      this.activeTreasures = [];
      this.activePrankTools = [];
      this.activeHidingSpots = [];
      this.burrowPileMeshes = [];
      this.stageGate = null;
      this.friendBellProp = null;

      window.addEventListener('resize', () => this.onResize());
    }

    onResize() {
      const w = window.innerWidth || 1194;
      const h = window.innerHeight || 834;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    }

    _buildSkyGradientAndLights() {
      // Sky Gradient Dome (OKLCH starry midnight zenith -> twilight violet -> warm amber moonlit horizon)
      const skyCanvas = document.createElement('canvas');
      skyCanvas.width = 256;
      skyCanvas.height = 512;
      const sCtx = skyCanvas.getContext('2d');
      const grad = sCtx.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0.0, oklchCss(0.18, 0.06, 268));
      grad.addColorStop(0.38, oklchCss(0.28, 0.08, 282));
      grad.addColorStop(0.68, oklchCss(0.42, 0.09, 315));
      grad.addColorStop(1.0, oklchCss(0.56, 0.11, 68));
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 256, 512);

      // Soft twinkling star dots in upper sky gradient
      sCtx.fillStyle = oklchCss(0.85, 0.04, 85);
      for (let i = 0; i < 70; i++) {
        const sx = ((i * 73) % 250) + 3;
        const sy = ((i * 41) % 240) + 6;
        const sr = (i % 3 === 0) ? 1.8 : 1.1;
        sCtx.beginPath();
        sCtx.arc(sx, sy, sr, 0, Math.PI * 2);
        sCtx.fill();
      }
      const skyTex = new THREE.CanvasTexture(skyCanvas);
      if (THREE.sRGBEncoding) skyTex.encoding = THREE.sRGBEncoding;

      const skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(52, 32, 24),
        new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
      );
      this.scene.add(skyDome);

      // Warm fireplace/candle key DirectionalLight with 2048x2048 PCFSoftShadowMap
      this.keyLight = new THREE.DirectionalLight(oklchHex(0.84, 0.08, 76), 1.42);
      this.keyLight.position.set(-5.5, 9.5, 6.2);
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(2048, 2048);
      this.keyLight.shadow.camera.near = 1.0;
      this.keyLight.shadow.camera.far = 26.0;
      const d = 6.2;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.0004;
      this.keyLight.shadow.normalBias = 0.012;
      this.scene.add(this.keyLight);

      // Cool moonlit rim backlight from arched castle window
      const moonRim = new THREE.DirectionalLight(oklchHex(0.72, 0.09, 252), 0.78);
      moonRim.position.set(4.5, 7.0, -7.5);
      this.scene.add(moonRim);

      // Warm cozy burrow candle point light
      this.burrowLight = new THREE.PointLight(oklchHex(0.78, 0.14, 70), 0.95, 9.0);
      this.burrowLight.position.set(-3.3, 1.3, 1.7);
      this.scene.add(this.burrowLight);

      // Balanced hemisphere bounce (preserves rich darks without washing out)
      const hemi = new THREE.HemisphereLight(oklchHex(0.66, 0.06, 260), oklchHex(0.38, 0.07, 58), 0.56);
      this.scene.add(hemi);
    }

    _buildCastleArchitecture() {
      const archGroup = new THREE.Group();
      this.scene.add(archGroup);

      // 1024x1024 Stone Flagstone Castle Floor below the furniture
      const floorGeom = new THREE.PlaneGeometry(38, 34);
      floorGeom.rotateX(-Math.PI / 2);
      const castleFloor = new THREE.Mesh(floorGeom, this.mats.castleFloorMat);
      castleFloor.position.y = -3.1;
      castleFloor.receiveShadow = true;
      archGroup.add(castleFloor);

      // Castle Back Wall with Arched Moonlit Window Opening (left & right masonry piers + lintel)
      const leftWall = new THREE.Mesh(createRoundedBoxGeometry(11, 15, 1.2, 0.14, 4), this.mats.castleWallMat);
      leftWall.position.set(-9.2, 4.0, -8.8);
      leftWall.receiveShadow = true;

      const rightWall = new THREE.Mesh(createRoundedBoxGeometry(11, 15, 1.2, 0.14, 4), this.mats.castleWallMat);
      rightWall.position.set(9.2, 4.0, -8.8);
      rightWall.receiveShadow = true;

      const lowWall = new THREE.Mesh(createRoundedBoxGeometry(8.5, 4.6, 1.2, 0.14, 4), this.mats.castleWallMat);
      lowWall.position.set(0, -0.9, -8.8);
      lowWall.receiveShadow = true;

      const topArchBeam = new THREE.Mesh(createRoundedBoxGeometry(9.0, 3.2, 1.4, 0.18, 4), this.mats.darkTimberMat);
      topArchBeam.position.set(0, 9.8, -8.7);
      archGroup.add(leftWall, rightWall, lowWall, topArchBeam);

      // Castle Royal Tapestry Banner (VerletCloth 12x16 particle lattice!)
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 3.2, 24), this.mats.brassAccentMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(-5.6, 6.6, -7.8);
      archGroup.add(rod);

      this.tapestryCloth = new VerletCloth({
        cols: 12,
        rows: 16,
        width: 2.5,
        height: 4.1,
        iterations: 4,
        material: this.mats.royalTapestryMat,
        pinPredicate: (c, r) => r === 0
      });
      this.tapestryCloth.mesh.position.set(-5.6, 6.55, -7.75);
      archGroup.add(this.tapestryCloth.mesh);
      this.verletCloths.push(this.tapestryCloth);

      // Oak Wall Shelf with InstancedMesh Castle Books & Pottery Jars (36 instances for rich 3D depth)
      const shelfBoard = new THREE.Mesh(createRoundedBoxGeometry(6.8, 0.24, 1.1, 0.06, 4), this.mats.darkTimberMat);
      shelfBoard.position.set(6.8, 4.3, -7.9);
      shelfBoard.castShadow = true;
      shelfBoard.receiveShadow = true;
      archGroup.add(shelfBoard);

      const bookGeom = createRoundedBoxGeometry(0.28, 0.95, 0.68, 0.04, 4);
      const booksInst = new THREE.InstancedMesh(bookGeom, this.mats.wovenClothMat || this.mats.bedQuiltMat, 36);
      booksInst.castShadow = true;
      booksInst.receiveShadow = true;
      const dummy = new THREE.Object3D();
      const instColor = new THREE.Color();
      for (let i = 0; i < 36; i++) {
        const row = i < 18 ? 0 : 1;
        const idxInRow = i % 18;
        dummy.position.set(4.1 + idxInRow * 0.31, row === 0 ? 4.9 : -2.6, row === 0 ? -7.85 : -7.6);
        dummy.rotation.set(0, (i % 5 - 2) * 0.04, (i % 7 === 0) ? 0.14 : 0);
        const scY = 0.78 + ((i * 13) % 7) * 0.07;
        dummy.scale.set(1, scY, 1);
        dummy.updateMatrix();
        booksInst.setMatrixAt(i, dummy.matrix);
        const hue = (25 + i * 37) % 360;
        instColor.setHex(oklchHex(0.52 + (i % 3) * 0.08, 0.12, hue));
        booksInst.setColorAt(i, instColor);
      }
      booksInst.instanceMatrix.needsUpdate = true;
      if (booksInst.instanceColor) booksInst.instanceColor.needsUpdate = true;
      archGroup.add(booksInst);

      // InstancedMesh Floating Moonlit Dust Sparkles (44 instances)
      const moteGeom = new THREE.SphereGeometry(0.045, 12, 10);
      this.dustInst = new THREE.InstancedMesh(moteGeom, this.mats.sugarCubeMat, 44);
      this.dustSeeds = [];
      for (let i = 0; i < 44; i++) {
        this.dustSeeds.push({
          x: (Math.sin(i * 12.7) * 0.5) * 13,
          y: 0.6 + ((i * 0.19) % 5.5),
          z: -5.5 + ((i * 0.37) % 8.5),
          speed: 0.4 + (i % 5) * 0.15,
          phase: i * 0.9
        });
      }
      archGroup.add(this.dustInst);
    }

    _buildCozyBurrow() {
      // Cozy cutaway Mouse Burrow anchored at front-left (-3.25, 0, 1.45) of the play surface
      this.burrowGroup = new THREE.Group();
      this.burrowGroup.position.set(-3.25, 0, 1.45);
      this.burrowGroup.rotation.y = 0.48;
      this.scene.add(this.burrowGroup);

      // Contact AO under burrow
      this.burrowGroup.add(createContactShadow(1.35, 1.25, 0.75));

      // Wooden Wainscot Mouse-Hole Archway (ExtrudeGeometry with arched mouse cutout!)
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
      const archMesh = new THREE.Mesh(archGeom, this.mats.darkTimberMat);
      archMesh.castShadow = true;
      archMesh.receiveShadow = true;
      this.burrowGroup.add(archMesh);

      // Cozy Woven Hay Nest Bowl in front/inside the arch so the stacked 18-item mountain is 100% visible!
      const nestPts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.95, 0.0),
        new THREE.Vector2(1.08, 0.24),
        new THREE.Vector2(0.96, 0.28),
        new THREE.Vector2(0.82, 0.08),
        new THREE.Vector2(0.0, 0.06)
      ];
      const nestBowl = new THREE.Mesh(new THREE.LatheGeometry(nestPts, 32), this.mats.burrowHayMat);
      nestBowl.position.set(0, 0.01, 0.12);
      nestBowl.castShadow = true;
      nestBowl.receiveShadow = true;
      this.burrowGroup.add(nestBowl);

      // InstancedMesh 64 Golden Hay Straws lining the cozy burrow nest!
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

      // Pile anchor for the 18 stacked treasures
      this.burrowPileRoot = new THREE.Group();
      this.burrowPileRoot.position.set(0, 0.08, 0.12);
      this.burrowGroup.add(this.burrowPileRoot);
    }

    _buildGiantActor() {
      // Comical lovable Storybook Giant (Head, Expressive Eyes/Brows, Rosy Cheeks, Bulbous Nose,
      // VerletBubble Snot-Bubble, VerletCloth Beard, Nightcap, Breathing Belly, Arms, & 8 Prank Slots)
      this.giantRoot = new THREE.Group();
      this.scene.add(this.giantRoot);

      // Breathing Torso / Belly (LatheGeometry plump rounded belly)
      const bellyPts = [
        new THREE.Vector2(0.0, -2.2),
        new THREE.Vector2(2.3, -2.1),
        new THREE.Vector2(2.85, -0.9),
        new THREE.Vector2(2.75, 0.4),
        new THREE.Vector2(2.05, 1.45),
        new THREE.Vector2(1.05, 1.95),
        new THREE.Vector2(0.0, 2.0)
      ];
      this.giantTorsoGroup = new THREE.Group();
      this.giantRoot.add(this.giantTorsoGroup);

      const torsoShirt = new THREE.Mesh(new THREE.LatheGeometry(bellyPts, 36), this.mats.giantShirtMat);
      torsoShirt.scale.set(1.08, 1.0, 0.88);
      torsoShirt.castShadow = true;
      torsoShirt.receiveShadow = true;
      this.giantTorsoGroup.add(torsoShirt);

      // Green Velvet Waistcoat halves & Brass Buttons
      const vestPts = [
        new THREE.Vector2(0.0, -2.05),
        new THREE.Vector2(2.36, -1.95),
        new THREE.Vector2(2.90, -0.85),
        new THREE.Vector2(2.80, 0.35),
        new THREE.Vector2(2.10, 1.42),
        new THREE.Vector2(0.0, 1.85)
      ];
      const vestMesh = new THREE.Mesh(
        new THREE.LatheGeometry(vestPts, 32, -Math.PI * 0.82, Math.PI * 1.64),
        this.mats.giantWaistcoatMat
      );
      vestMesh.scale.set(1.09, 1.0, 0.89);
      vestMesh.receiveShadow = true;
      this.giantTorsoGroup.add(vestMesh);

      for (let b = 0; b < 3; b++) {
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 24), this.mats.brassAccentMat);
        btn.rotation.x = Math.PI / 2;
        btn.position.set(0, -0.8 + b * 0.78, 2.46 - b * 0.18);
        btn.castShadow = true;
        this.giantTorsoGroup.add(btn);
      }

      // Giant Arms (Comical chubby sleeves + hands for resting & angry-chase drumming!)
      this.giantLeftArm = this._createGiantArm(-1);
      this.giantRightArm = this._createGiantArm(1);
      this.giantRoot.add(this.giantLeftArm, this.giantRightArm);

      // Giant Head Group
      this.giantHead = new THREE.Group();
      this.giantHead.position.set(0, 2.75, 0.25);
      this.giantRoot.add(this.giantHead);

      const cranium = new THREE.Mesh(new THREE.SphereGeometry(1.32, 36, 28), this.mats.giantSkinMat);
      cranium.scale.set(1.08, 1.04, 1.02);
      cranium.castShadow = true;
      cranium.receiveShadow = true;
      this.giantHead.add(cranium);

      // Plump Rosy Cheeks (Accumulation 3: muzumuzu blush tint!)
      this.leftCheek = new THREE.Mesh(new THREE.SphereGeometry(0.46, 28, 24), this.mats.giantCheekBlushMat);
      this.leftCheek.position.set(-0.74, -0.14, 0.94);
      this.rightCheek = new THREE.Mesh(new THREE.SphereGeometry(0.46, 28, 24), this.mats.giantCheekBlushMat);
      this.rightCheek.position.set(0.74, -0.14, 0.94);
      this.giantHead.add(this.leftCheek, this.rightCheek);

      // Comical Ears (twitch when noise happens!)
      this.leftEar = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 20), this.mats.giantSkinMat);
      this.leftEar.scale.set(0.55, 1.05, 0.8);
      this.leftEar.position.set(-1.38, 0.05, 0.05);
      this.rightEar = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 20), this.mats.giantSkinMat);
      this.rightEar.scale.set(0.55, 1.05, 0.8);
      this.rightEar.position.set(1.38, 0.05, 0.05);
      this.giantHead.add(this.leftEar, this.rightEar);

      // Closed Sleeping Eyelids + Awake Happy/Surprised Eyes + Bushy Eyebrows
      this.leftEyeGroup = this._createGiantEye(-0.46);
      this.rightEyeGroup = this._createGiantEye(0.46);
      this.giantHead.add(this.leftEyeGroup.root, this.rightEyeGroup.root);

      // Comical Snoring Mouth (opens & closes smoothly with snore / laugh / sneeze)
      this.giantMouth = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 20), this.mats.ribbonClothMat);
      this.giantMouth.scale.set(1.2, 0.55, 0.6);
      this.giantMouth.position.set(0, -0.54, 1.12);
      this.giantHead.add(this.giantMouth);

      // Big Bulbous Comical Nose (twitches & reddens across 4 muzumuzu stages!)
      this.giantNoseGroup = new THREE.Group();
      this.giantNoseGroup.position.set(0, 0.04, 1.28);
      this.giantHead.add(this.giantNoseGroup);

      const noseMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 24), this.mats.giantNoseBlushMat);
      noseMesh.scale.set(1.08, 0.94, 1.18);
      noseMesh.castShadow = true;
      this.giantNoseGroup.add(noseMesh);

      // VerletBubble Snot-Bubble (鼻ちょうちん) anchored right at the Giant's right nostril!
      this.bubbleAnchor = new THREE.Group();
      this.bubbleAnchor.position.set(0.18, -0.06, 0.34);
      this.giantNoseGroup.add(this.bubbleAnchor);

      this.sleepBubble = new VerletBubble({
        baseRadius: 0.92,
        iterations: 4,
        material: this.mats.sleepBubbleMat
      });
      this.bubbleAnchor.add(this.sleepBubble.mesh);

      // Floppy Storybook Nightcap (LatheGeometry curved cone + fluffy pom-pom)
      const capCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.88, -0.05),
        new THREE.Vector3(0.25, 1.55, -0.25),
        new THREE.Vector3(0.78, 1.92, -0.62),
        new THREE.Vector3(1.18, 1.48, -0.92)
      ]);
      const capTube = new THREE.Mesh(new THREE.TubeGeometry(capCurve, 28, 0.58, 24, false), this.mats.giantNightcapMat);
      // Taper nightcap radius neatly along curve
      const capPos = capTube.geometry.attributes.position;
      for (let i = 0; i < capPos.count; i++) {
        const ring = Math.floor(i / 25) / 28;
        const pt = capCurve.getPointAt(Math.min(1, ring));
        const vx = capPos.getX(i) - pt.x;
        const vy = capPos.getY(i) - pt.y;
        const vz = capPos.getZ(i) - pt.z;
        const taper = 1.35 * (1 - ring * 0.86);
        capPos.setXYZ(i, pt.x + vx * taper, pt.y + vy * taper, pt.z + vz * taper);
      }
      capPos.needsUpdate = true;
      capTube.geometry.computeVertexNormals();
      capTube.castShadow = true;
      this.giantHead.add(capTube);

      const capBrim = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.18, 20, 32), this.mats.whiteFeatherMat);
      capBrim.rotation.x = Math.PI * 0.44;
      capBrim.position.set(0, 0.82, -0.04);
      const capPom = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 20), this.mats.whiteFeatherMat);
      capPom.position.set(1.20, 1.45, -0.94);
      this.giantHead.add(capBrim, capPom);

      // Giant's Flowing White Beard (VerletCloth 12x14 particle lattice, 4 constraint passes/frame!)
      this.beardCloth = new VerletCloth({
        cols: 12,
        rows: 14,
        width: 1.95,
        height: 2.15,
        iterations: 4,
        material: this.mats.giantBeardMat,
        pinPredicate: (c, r) => r === 0,
        shapeOffsetFn: (c, r, u, v, w, h) => {
          // Rounded chin curve at top tapering to majestic rounded beard tip
          const taper = 1.0 - v * 0.36;
          const x = (u - 0.5) * w * taper;
          const archZ = Math.cos((u - 0.5) * Math.PI) * 0.34;
          const y = -v * h;
          const z = archZ + v * 0.25;
          return { x, y, z };
        }
      });
      this.beardCloth.mesh.position.set(0, -0.62, 0.86);
      this.giantHead.add(this.beardCloth.mesh);
      this.verletCloths.push(this.beardCloth);

      // Persistent Prank Mark Containers (8 slots across 4 types!)
      this.prankMarkMeshes = {};
      PRANK_SLOTS_SPEC.forEach((slot) => {
        const anchor = new THREE.Group();
        anchor.position.set(slot.localOffset[0], slot.localOffset[1], slot.localOffset[2]);
        let markMesh = null;
        if (slot.category === 'cheek_doodle') {
          markMesh = PropBuilders.createCheekSwirlMark(this.mats);
          anchor.rotation.y = slot.localOffset[0] < 0 ? -0.45 : 0.45;
        } else if (slot.category === 'ribbon_deco') {
          markMesh = PropBuilders.createRibbonBow(this.mats, 1.45);
        } else if (slot.id === 'p3_mustache') {
          markMesh = PropBuilders.createCurlyMustacheMark(this.mats);
        } else if (slot.id === 'p3_glasses') {
          markMesh = PropBuilders.createRoundGlassesMark(this.mats);
        } else if (slot.id === 'p3_nose_feather') {
          // Cute feather-tickle star puff perched by the rosy nose tip
          markMesh = PropBuilders.createWhiteFeather(this.mats);
          markMesh.scale.setScalar(0.95);
          markMesh.rotation.z = 0.5;
        } else if (slot.id === 'p3_head_crown') {
          markMesh = PropBuilders.createPaperCrownProp(this.mats);
          markMesh.scale.setScalar(1.9);
          markMesh.rotation.x = -0.18;
        }
        markMesh.visible = false;
        anchor.add(markMesh);

        // Glowing target halo ring shown only when player drags the matching prank tool!
        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(0.36, 0.038, 16, 28),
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

      // Ending B Props: Brass Hand-Mirror & Giant Golden Gift Cheese Wheel
      this.handMirror = this._createHandMirror();
      this.handMirror.visible = false;
      this.giantRightArm.add(this.handMirror);

      this.giantGiftCheese = PropBuilders.createCheeseWedge(this.mats);
      this.giantGiftCheese.scale.setScalar(2.6);
      this.giantGiftCheese.visible = false;
      this.scene.add(this.giantGiftCheese);
    }

    _createGiantArm(dir) {
      const armGroup = new THREE.Group();
      armGroup.position.set(dir * 2.55, 1.1, 0.5);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.62, 2.5, 28), this.mats.giantShirtMat);
      sleeve.rotation.z = dir * 0.45;
      sleeve.rotation.x = 0.55;
      sleeve.castShadow = true;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.56, 28, 24), this.mats.giantSkinMat);
      hand.position.set(dir * 0.52, -0.92, 0.95);
      hand.scale.set(1.1, 0.75, 1.15);
      hand.castShadow = true;
      armGroup.add(sleeve, hand);
      return armGroup;
    }

    _createGiantEye(xOffset) {
      const root = new THREE.Group();
      root.position.set(xOffset, 0.36, 1.10);

      // Closed sleeping curve
      const sleepCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.22, 0.04, 0),
        new THREE.Vector3(0, -0.07, 0.04),
        new THREE.Vector3(0.22, 0.04, 0)
      ]);
      const closedLid = new THREE.Mesh(new THREE.TubeGeometry(sleepCurve, 20, 0.032, 14, false), this.mats.charcoalDoodleMat);

      // Open awake eye
      const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.20, 24, 20), this.mats.sugarCubeMat);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.10, 20, 18), this.mats.darkEyeMat);
      pupil.position.z = 0.14;
      eyeball.add(pupil);
      eyeball.visible = false;

      // Bushy expressive eyebrow
      const brow = new THREE.Mesh(createRoundedBoxGeometry(0.52, 0.13, 0.16, 0.05, 4), this.mats.giantBeardMat);
      brow.position.set(0, 0.28, 0.04);

      root.add(closedLid, eyeball, brow);
      return { root, closedLid, eyeball, brow };
    }

    _createHandMirror() {
      const g = new THREE.Group();
      g.position.set(0.3, -1.0, 1.35);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.09, 20, 32), this.mats.brassAccentMat);
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.05, 32), this.mats.mirrorGlassMat);
      glass.rotation.x = Math.PI / 2;
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.9, 24), this.mats.brassAccentMat);
      handle.position.y = -1.05;
      g.add(rim, glass, handle);
      return g;
    }

    _buildMouseActor() {
      // Cute Tactile 3D Little Mouse with big pink ears, whiskers, curly tail, contact shadow,
      // overhead carry socket, and Ending-A Cheese Parachute!
      this.mouseGroup = new THREE.Group();
      this.mouseGroup.position.set(-1.7, 0, 1.25);
      this.scene.add(this.mouseGroup);

      this.mouseShadow = createContactShadow(0.46, 0.42, 0.68);
      this.mouseGroup.add(this.mouseShadow);

      this.mouseBodyPivot = new THREE.Group();
      this.mouseGroup.add(this.mouseBodyPivot);

      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.28, 28, 24), this.mats.mouseFurMat);
      torso.scale.set(0.95, 1.08, 1.22);
      torso.position.y = 0.28;
      torso.castShadow = true;

      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.21, 24, 20), this.mats.mouseBellyMat);
      belly.scale.set(0.82, 0.95, 0.85);
      belly.position.set(0, 0.26, 0.12);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 28, 24), this.mats.mouseFurMat);
      head.scale.set(0.96, 0.94, 1.18);
      head.position.set(0, 0.50, 0.18);
      head.castShadow = true;

      const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.058, 20, 18), this.mats.mousePinkMat);
      noseTip.position.set(0, 0.50, 0.43);

      const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.044, 18, 16), this.mats.darkEyeMat);
      leftEye.position.set(-0.11, 0.56, 0.34);
      const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.044, 18, 16), this.mats.darkEyeMat);
      rightEye.position.set(0.11, 0.56, 0.34);

      // Big expressive round mouse ears (Lathe/Cylinder dish)
      const earGeom = new THREE.CylinderGeometry(0.19, 0.19, 0.04, 26);
      earGeom.rotateX(Math.PI / 2);
      this.mouseLeftEar = new THREE.Mesh(earGeom, this.mats.mouseFurMat);
      this.mouseLeftEar.position.set(-0.20, 0.70, 0.10);
      this.mouseLeftEar.rotation.y = -0.25;
      const innerL = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.046, 24), this.mats.mousePinkMat);
      innerL.rotateX(Math.PI / 2);
      this.mouseLeftEar.add(innerL);

      this.mouseRightEar = new THREE.Mesh(earGeom, this.mats.mouseFurMat);
      this.mouseRightEar.position.set(0.20, 0.70, 0.10);
      this.mouseRightEar.rotation.y = 0.25;
      const innerR = innerL.clone();
      this.mouseRightEar.add(innerR);

      // Curly Pink Mouse Tail
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.18, -0.26),
        new THREE.Vector3(0.08, 0.14, -0.56),
        new THREE.Vector3(-0.10, 0.25, -0.82),
        new THREE.Vector3(0.05, 0.42, -0.95)
      ]);
      this.mouseTail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 24, 0.028, 14, false), this.mats.mousePinkMat);
      this.mouseTail.castShadow = true;

      this.mouseBodyPivot.add(
        torso, belly, head, noseTip, leftEye, rightEye,
        this.mouseLeftEar, this.mouseRightEar, this.mouseTail
      );

      // Ending A Cheese Parachute attached above mouse!
      this.cheeseParachute = new THREE.Group();
      const canopyPts = [
        new THREE.Vector2(0.0, 0.42),
        new THREE.Vector2(0.55, 0.36),
        new THREE.Vector2(0.95, 0.06),
        new THREE.Vector2(0.90, 0.0),
        new THREE.Vector2(0.50, 0.28),
        new THREE.Vector2(0.0, 0.34)
      ];
      const canopy = new THREE.Mesh(new THREE.LatheGeometry(canopyPts, 28), this.mats.agedCheeseMat);
      canopy.position.y = 1.15;
      canopy.castShadow = true;
      this.cheeseParachute.add(canopy);
      [-0.75, 0.75].forEach((sx) => {
        [-0.45, 0.45].forEach((sz) => {
          const cordCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0.55, 0),
            new THREE.Vector3(sx * 0.85, 1.18, sz * 0.85)
          ]);
          const cord = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 8, 0.012, 8, false), this.mats.pillowLinenMat);
          this.cheeseParachute.add(cord);
        });
      });
      this.cheeseParachute.visible = false;
      this.mouseBodyPivot.add(this.cheeseParachute);
    }

    /**
     * Build stage-specific 3D environment, Giant pose, 6 treasures, prank tools, 2 hiding spots, and stage gate
     */
    loadStage(stageNum) {
      // Remove stage-only Verlet cloths (like stage-1 breadbasket napkin)
      this.verletCloths = [this.tapestryCloth, this.beardCloth];
      while (this.stageGroup.children.length > 0) {
        this.stageGroup.remove(this.stageGroup.children[0]);
      }

      this.activeTreasures = [];
      this.activePrankTools = [];
      this.activeHidingSpots = [];
      this.stageGate = null;
      this.friendBellProp = null;

      if (stageNum === 1) {
        this._buildStage1Kitchen();
      } else if (stageNum === 2) {
        this._buildStage2Bedroom();
      } else {
        this._buildStage3BellyToFace();
      }

      // Spawn the 6 Treasures for this stage
      const specs = STAGE_TREASURE_SPECS[stageNum] || [];
      specs.forEach((sp) => {
        const meshGroup = this._createTreasureByType(sp.type);
        const root = new THREE.Group();
        root.position.set(sp.pos[0], sp.pos[1], sp.pos[2]);
        meshGroup.rotation.y = sp.rotY;
        const shadow = createContactShadow(0.38, 0.38, 0.58);
        root.add(shadow, meshGroup);

        // Generous invisible touch hit-sphere for 5-year-old finger comfort
        const hitProxy = new THREE.Mesh(
          new THREE.SphereGeometry(0.76, 12, 10),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitProxy.position.y = 0.25;
        root.add(hitProxy);

        this.stageGroup.add(root);
        const itemObj = {
          kind: 'treasure',
          id: sp.id,
          treasureType: sp.type,
          root,
          meshGroup,
          shadow,
          hitProxy,
          homePos: new THREE.Vector3(sp.pos[0], sp.pos[1], sp.pos[2]),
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

      // Show only prank halos relevant when dragging; keep previously applied prank marks visible!
      Object.values(this.prankMarkMeshes).forEach((pm) => {
        pm.halo.visible = false;
      });
    }

    _createTreasureByType(type) {
      if (type === 'cheese') return PropBuilders.createCheeseWedge(this.mats);
      if (type === 'sugar') return PropBuilders.createSugarCube(this.mats);
      if (type === 'coin') return PropBuilders.createGoldCoin(this.mats);
      if (type === 'candy') return PropBuilders.createStrawberryCandy(this.mats);
      if (type === 'ring') return PropBuilders.createGoldRing(this.mats);
      return PropBuilders.createMiniCrown(this.mats);
    }

    _buildStage1Kitchen() {
      // Giant Oak Kitchen Table Surface at y = 0 (legs going down to castle stone floor y = -3.1)
      const tableTop = new THREE.Mesh(createRoundedBoxGeometry(9.6, 0.44, 6.2, 0.14, 5), this.mats.oakFurnitureMat);
      tableTop.position.set(0, -0.22, 0.1);
      tableTop.receiveShadow = true;
      tableTop.castShadow = true;
      this.stageGroup.add(tableTop);

      [[-4.1, -2.4], [4.1, -2.4], [-4.1, 2.5], [4.1, 2.5]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 2.9, 24), this.mats.darkTimberMat);
        leg.position.set(lx, -1.65, lz);
        leg.castShadow = true;
        this.stageGroup.add(leg);
      });

      // Decorative Kitchen Ceramic Plate & Candlestick in background
      const platePts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.85, 0.0),
        new THREE.Vector2(1.15, 0.12),
        new THREE.Vector2(1.10, 0.16),
        new THREE.Vector2(0.80, 0.05),
        new THREE.Vector2(0.0, 0.04)
      ];
      const plate = new THREE.Mesh(new THREE.LatheGeometry(platePts, 32), this.mats.ceramicGlazeMat);
      plate.position.set(-0.35, 0.01, -0.15);
      plate.receiveShadow = true;
      this.stageGroup.add(plate, createContactShadow(1.18, 1.18, 0.52));

      // Pose Sleeping Giant resting his head & arms affectionately at the back-right of the kitchen table
      this.giantRoot.position.set(2.35, -1.95, -2.45);
      this.giantRoot.rotation.set(0.18, -0.42, 0.08);
      this.giantHead.rotation.set(0.14, -0.15, -0.16);
      this.giantTorsoGroup.visible = true;

      // Stage 1 -> 2 Next-Stage Passage Arch (opens when >= 3 treasures carried)
      this.stageGate = this._createStageGateArch(new THREE.Vector3(3.45, 0, -0.85), -0.4);
      this.stageGroup.add(this.stageGate.root);

      // Stage 1 Camera Framing
      this.cameraBasePos.set(-0.2, 4.85, 7.35);
      this.cameraLookBase.set(0.15, 0.55, -0.55);
    }

    _buildStage2Bedroom() {
      // Cozy Quilted Bed Mattress & Oak Nightstand at y = 0
      const mattress = new THREE.Mesh(createRoundedBoxGeometry(9.8, 0.9, 6.4, 0.28, 5), this.mats.bedQuiltMat);
      mattress.position.set(0, -0.45, 0.1);
      mattress.receiveShadow = true;
      mattress.castShadow = true;
      this.stageGroup.add(mattress);

      const headboard = new THREE.Mesh(createRoundedBoxGeometry(10.0, 2.8, 0.45, 0.16, 4), this.mats.oakFurnitureMat);
      headboard.position.set(0, 0.85, -3.15);
      headboard.receiveShadow = true;
      headboard.castShadow = true;
      this.stageGroup.add(headboard);

      // Plush Giant Pillow under Giant's head
      const giantPillow = new THREE.Mesh(createRoundedBoxGeometry(3.8, 0.65, 2.3, 0.28, 5), this.mats.pillowLinenMat);
      giantPillow.position.set(1.55, 0.18, -1.95);
      giantPillow.rotation.y = -0.22;
      giantPillow.receiveShadow = true;
      giantPillow.castShadow = true;
      this.stageGroup.add(giantPillow);

      // Pose Sleeping Giant closer on the bed pillow so his cheeks & chin beard are within easy drag reach!
      this.giantRoot.position.set(1.55, -1.75, -2.05);
      this.giantRoot.rotation.set(-0.22, -0.26, 0.05);
      this.giantHead.rotation.set(0.08, -0.08, -0.05);

      // Spawn Stage 2 Prank Tools on a Wooden Tray (Charcoal Crayon & Red Paper Ribbon)
      this._spawnPrankToolTray([
        { id: 'tool2_crayon', toolType: 'crayon', pos: [0.35, 0, -0.55] },
        { id: 'tool2_ribbon', toolType: 'ribbon', pos: [1.35, 0, -0.35] }
      ]);

      // Stage 2 -> 3 Sleeve Ramp Gate
      this.stageGate = this._createStageGateArch(new THREE.Vector3(3.45, 0, 0.15), -0.5);
      this.stageGroup.add(this.stageGate.root);

      // Stage 2 Camera Framing (closer & slightly angled for intimate bedroom scale)
      this.cameraBasePos.set(-0.35, 4.55, 6.85);
      this.cameraLookBase.set(0.25, 0.65, -0.65);
    }

    _buildStage3BellyToFace() {
      // Stage 3: Right on top of the Giant's breathing Waistcoat Belly looking up to his Beard, Nose & Bubble!
      const bedSheet = new THREE.Mesh(createRoundedBoxGeometry(11.0, 0.7, 7.6, 0.25, 4), this.mats.bedQuiltMat);
      bedSheet.position.set(0, -0.45, 0.0);
      bedSheet.receiveShadow = true;
      this.stageGroup.add(bedSheet);

      // Giant sprawled face-up: belly forms gentle mound around y=0, Giant's big expressive face right at back-center!
      this.giantRoot.position.set(0.15, -1.55, -2.25);
      this.giantRoot.rotation.set(-0.42, 0.0, 0.0);
      this.giantHead.rotation.set(0.32, 0.0, 0.0);

      // Soft Waistcoat Belly Mound mesh at y = 0 so treasures rest right on the Giant's waistcoat!
      const bellyPlayPad = new THREE.Mesh(createRoundedBoxGeometry(6.2, 0.36, 4.2, 0.18, 5), this.mats.giantWaistcoatMat);
      bellyPlayPad.position.set(0.05, -0.16, 0.55);
      bellyPlayPad.receiveShadow = true;
      this.stageGroup.add(bellyPlayPad);

      // Spawn all 4 Prank Tools for Stage 3's 5 prank targets (Crayon, Ribbon, White Feather, Mini Paper Crown)
      this._spawnPrankToolTray([
        { id: 'tool3_crayon', toolType: 'crayon', pos: [-1.25, 0, -0.65] },
        { id: 'tool3_ribbon', toolType: 'ribbon', pos: [-0.42, 0, -0.72] },
        { id: 'tool3_feather', toolType: 'feather', pos: [0.45, 0, -0.72] },
        { id: 'tool3_papercrown', toolType: 'papercrown', pos: [1.30, 0, -0.65] }
      ]);

      // Happy Morning Bell / Mirror Trigger Prop (lights up when pranks >= 4 or treasures >= 10!)
      this.friendBellProp = this._createFriendBellProp(new THREE.Vector3(3.25, 0, 1.15));
      this.stageGroup.add(this.friendBellProp.root);

      // Stage 3 Camera Framing (hero close-up from belly looking up across beard & nose bubble!)
      this.cameraBasePos.set(0.0, 4.35, 6.45);
      this.cameraLookBase.set(0.05, 0.85, -0.85);
    }

    _spawnPrankToolTray(toolDefs) {
      toolDefs.forEach((td) => {
        const root = new THREE.Group();
        root.position.set(td.pos[0], td.pos[1], td.pos[2]);

        const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.07, 26), this.mats.oakFurnitureMat);
        saucer.position.y = 0.035;
        saucer.receiveShadow = true;

        let propMesh = null;
        if (td.toolType === 'crayon') propMesh = PropBuilders.createCharcoalCrayon(this.mats);
        else if (td.toolType === 'ribbon') propMesh = PropBuilders.createRibbonBow(this.mats, 1.1);
        else if (td.toolType === 'feather') propMesh = PropBuilders.createWhiteFeather(this.mats);
        else propMesh = PropBuilders.createPaperCrownProp(this.mats);

        propMesh.position.y = 0.08;
        const shadow = createContactShadow(0.46, 0.46, 0.55);

        const hitProxy = new THREE.Mesh(
          new THREE.SphereGeometry(0.75, 12, 10),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitProxy.position.y = 0.25;

        root.add(shadow, saucer, propMesh, hitProxy);
        this.stageGroup.add(root);

        const toolObj = {
          kind: 'prankTool',
          id: td.id,
          toolType: td.toolType,
          root,
          propMesh,
          homePos: new THREE.Vector3(td.pos[0], td.pos[1], td.pos[2]),
          hitProxy
        };
        hitProxy.userData.interactable = toolObj;
        this.activePrankTools.push(toolObj);
      });
    }

    _createHidingSpotMesh(hs) {
      const root = new THREE.Group();
      root.position.set(hs.pos[0], hs.pos[1], hs.pos[2]);
      root.add(createContactShadow(0.85, 0.85, 0.65));

      let clothRef = null;
      if (hs.label === 'teacup') {
        // Porcelain Teacup & Saucer + Shimmering Tea Liquid
        const saucerPts = [
          new THREE.Vector2(0, 0), new THREE.Vector2(0.72, 0),
          new THREE.Vector2(0.88, 0.09), new THREE.Vector2(0.82, 0.12),
          new THREE.Vector2(0.68, 0.04), new THREE.Vector2(0, 0.04)
        ];
        const cupPts = [
          new THREE.Vector2(0, 0.04), new THREE.Vector2(0.38, 0.04),
          new THREE.Vector2(0.58, 0.68), new THREE.Vector2(0.52, 0.70),
          new THREE.Vector2(0.34, 0.10), new THREE.Vector2(0, 0.10)
        ];
        const saucer = new THREE.Mesh(new THREE.LatheGeometry(saucerPts, 30), this.mats.ceramicGlazeMat);
        const cup = new THREE.Mesh(new THREE.LatheGeometry(cupPts, 30), this.mats.ceramicGlazeMat);
        saucer.castShadow = cup.castShadow = true;
        const tea = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.44, 0.04, 28), this.mats.teaLiquidMat);
        tea.position.y = 0.42;
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.045, 16, 24), this.mats.ceramicGlazeMat);
        handle.position.set(0.56, 0.38, 0);
        root.add(saucer, cup, tea, handle);
      } else if (hs.label === 'breadbasket') {
        // Wooden Bread Basket draped with a live 12x12 VerletCloth Linen Napkin!
        const basketPts = [
          new THREE.Vector2(0, 0), new THREE.Vector2(0.62, 0),
          new THREE.Vector2(0.78, 0.48), new THREE.Vector2(0.70, 0.50),
          new THREE.Vector2(0.56, 0.08), new THREE.Vector2(0, 0.08)
        ];
        const basket = new THREE.Mesh(new THREE.LatheGeometry(basketPts, 28), this.mats.oakFurnitureMat);
        basket.castShadow = true;
        root.add(basket);

        clothRef = new VerletCloth({
          cols: 12,
          rows: 12,
          width: 1.38,
          height: 1.28,
          iterations: 4,
          gravity: new THREE.Vector3(0, -3.2, 0),
          material: this.mats.napkinClothMat,
          pinPredicate: (c, r) => (r === 0 && (c === 0 || c === 5 || c === 6 || c === 11)),
          shapeOffsetFn: (c, r, u, v, w, h) => ({
            x: (u - 0.5) * w,
            y: 0.54 - Math.sin(v * Math.PI) * 0.06,
            z: (v - 0.5) * h
          })
        });
        root.add(clothRef.mesh);
        this.verletCloths.push(clothRef);
      } else if (hs.label === 'slipper') {
        // Cozy Plush Giant Slipper
        const sole = new THREE.Mesh(createRoundedBoxGeometry(0.95, 0.18, 1.42, 0.08, 4), this.mats.darkTimberMat);
        sole.position.y = 0.09;
        const hood = new THREE.Mesh(new THREE.SphereGeometry(0.54, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.55), this.mats.slipperPlushMat);
        hood.scale.set(0.92, 0.9, 1.25);
        hood.position.set(0, 0.16, -0.15);
        hood.castShadow = true;
        root.add(sole, hood);
      } else if (hs.label === 'pillow') {
        // Soft Throw Cushion Nook
        const cushion = new THREE.Mesh(createRoundedBoxGeometry(1.25, 0.56, 1.05, 0.22, 5), this.mats.pillowLinenMat);
        cushion.position.y = 0.28;
        cushion.rotation.z = 0.14;
        cushion.castShadow = true;
        root.add(cushion);
      } else if (hs.label === 'pocket') {
        // Waistcoat Breast Pocket Flap with Brass Button
        const pocket = new THREE.Mesh(createRoundedBoxGeometry(1.25, 0.42, 0.88, 0.12, 4), this.mats.giantWaistcoatMat);
        pocket.position.y = 0.20;
        pocket.castShadow = true;
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 22), this.mats.brassAccentMat);
        btn.position.set(0, 0.43, 0.12);
        root.add(pocket, btn);
      } else {
        // Pepper-Shaker & Fluffy Fur Collar Nook (ticklish hiding spot!)
        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.22, 20, 28, Math.PI * 1.25), this.mats.whiteFeatherMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.y = 0.20;
        collar.castShadow = true;

        const shakerPts = [
          new THREE.Vector2(0, 0), new THREE.Vector2(0.24, 0),
          new THREE.Vector2(0.28, 0.46), new THREE.Vector2(0.18, 0.56),
          new THREE.Vector2(0, 0.56)
        ];
        const shaker = new THREE.Mesh(new THREE.LatheGeometry(shakerPts, 24), this.mats.pepperGlassMat);
        shaker.position.set(0.26, 0.02, -0.18);
        shaker.rotation.z = -0.25;
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 22, 18), this.mats.brassAccentMat);
        cap.position.set(0.40, 0.58, -0.18);
        root.add(collar, shaker, cap);
      }

      // Soft inviting floor ring so children immediately recognize hiding spots without words
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.76, 0.028, 14, 32),
        new THREE.MeshBasicMaterial({
          color: hs.kind === 'tickle' ? oklchHex(0.78, 0.16, 35) : oklchHex(0.78, 0.13, 165),
          transparent: true,
          opacity: 0.58
        })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.03;
      root.add(ring);

      const hitProxy = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 12, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitProxy.position.y = 0.35;
      root.add(hitProxy);

      const spotObj = {
        kind: 'hidingSpot',
        id: hs.id,
        spotCategory: hs.kind, // 'safe' | 'tickle'
        label: hs.label,
        root,
        ring,
        clothRef,
        pos: new THREE.Vector3(hs.pos[0], hs.pos[1], hs.pos[2]),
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
      const arrowCone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.44, 24), this.mats.goldTreasureMat);
      arrowCone.rotation.z = -Math.PI / 2;
      arrowCone.position.set(0, 0.52, 0.15);

      const hitProxy = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 12, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitProxy.position.y = 0.45;
      root.add(createContactShadow(0.75, 0.55, 0.5), arch, arrowCone, hitProxy);

      const gateObj = { kind: 'stageGate', root, arrowCone, hitProxy, unlocked: false };
      hitProxy.userData.interactable = gateObj;
      return gateObj;
    }

    _createFriendBellProp(pos) {
      const root = new THREE.Group();
      root.position.copy(pos);
      root.visible = false;

      const bellPts = [
        new THREE.Vector2(0, 0.05), new THREE.Vector2(0.42, 0.05),
        new THREE.Vector2(0.32, 0.35), new THREE.Vector2(0.22, 0.62),
        new THREE.Vector2(0.0, 0.68)
      ];
      const bell = new THREE.Mesh(new THREE.LatheGeometry(bellPts, 28), this.mats.goldTreasureMat);
      bell.position.y = 0.08;
      bell.castShadow = true;

      const hitProxy = new THREE.Mesh(
        new THREE.SphereGeometry(0.92, 12, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitProxy.position.y = 0.4;
      root.add(createContactShadow(0.55, 0.55, 0.55), bell, hitProxy);

      const bellObj = { kind: 'friendBell', root, bell, hitProxy };
      hitProxy.userData.interactable = bellObj;
      return bellObj;
    }

    /**
     * Physically stack a delivered treasure onto the 3D Burrow Mountain (up to 18 items!)
     */
    addTreasureToBurrowPile(treasureType, indexZeroBased) {
      const prop = this._createTreasureByType(treasureType);
      // Pyramid spiral stacking layers: bottom ring (8), middle ring (6), top crown peak (4) = 18 items!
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
    }

    spawnSoundRipple(worldPos, intensity) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.25, 0.025, 10, 28),
        new THREE.MeshBasicMaterial({
          color: intensity > 1 ? oklchHex(0.75, 0.19, 32) : oklchHex(0.84, 0.13, 88),
          transparent: true,
          opacity: 0.85
        })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(worldPos.x, 0.05, worldPos.z);
      this.scene.add(ring);
      this.soundRipples.push({ mesh: ring, age: 0, maxScale: intensity > 1 ? 5.2 : 3.4 });
    }

    spawnBubblePopBurst() {
      this.bubbleAnchor.updateMatrixWorld();
      const origin = new THREE.Vector3();
      origin.setFromMatrixPosition(this.bubbleAnchor.matrixWorld);
      for (let i = 0; i < 22; i++) {
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 12), this.mats.sleepBubbleMat);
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
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), this.mats.whiteFeatherMat);
        puff.position.copy(fromPos).add(new THREE.Vector3((i % 3 - 1) * 0.15, 0.25, 0));
        this.scene.add(puff);
        this.ticklePuffs.push({ mesh: puff, age: 0, seed: i });
      }
    }

    /**
     * Frame update: animates Giant breathing, VerletCloth beard/tapestry/napkin, VerletBubble snot-bubble,
     * 4-level muzumuzu blush redness, dust motes, FX particles, and dynamic perspective camera.
     */
    update(dt, time, gameState) {
      const breathPhase = Math.sin(time * 1.65);

      // Update Giant Blush Redness & Nose Twitch across 4 Muzumuzu levels (0..3)
      const mz = gameState.muzumuzuLevel; // 0, 1, 2, 3
      const noseL = 0.68 - mz * 0.045;
      const noseC = 0.11 + mz * 0.042;
      const noseH = 38 - mz * 6;
      this.mats.giantNoseBlushMat.color.copy(oklchThreeColor(noseL, noseC, noseH));
      this.mats.giantCheekBlushMat.color.copy(oklchThreeColor(0.71 - mz * 0.035, 0.10 + mz * 0.035, 34 - mz * 4));

      const twitchAmp = mz * 0.035 + (gameState.earTwitchTimer > 0 ? 0.05 : 0);
      this.giantNoseGroup.rotation.z = Math.sin(time * (14 + mz * 6)) * twitchAmp;
      this.giantNoseGroup.scale.setScalar(1.0 + Math.sin(time * 10) * mz * 0.025);

      // Ear & eyebrow twitch on noise
      if (gameState.earTwitchTimer > 0) {
        const tw = Math.sin(time * 28) * 0.22;
        this.leftEar.rotation.z = tw;
        this.rightEar.rotation.z = -tw;
        this.leftEyeGroup.brow.position.y = 0.28 - 0.05;
        this.rightEyeGroup.brow.position.y = 0.28 - 0.05;
      } else {
        this.leftEar.rotation.z *= 0.85;
        this.rightEar.rotation.z *= 0.85;
        this.leftEyeGroup.brow.position.y = 0.28 + breathPhase * 0.02;
        this.rightEyeGroup.brow.position.y = 0.28 + breathPhase * 0.02;
      }

      // Giant posture & animations by mode
      if (gameState.terminalState === null) {
        // Sleeping & Snoring
        this.giantTorsoGroup.scale.set(1.08 + breathPhase * 0.03, 1.0 + breathPhase * 0.035, 0.88 + breathPhase * 0.04);
        this.giantMouth.scale.set(1.15, 0.45 + Math.max(0, breathPhase) * 0.35, 0.6);
      } else if (gameState.terminalState === 'ENDING_SNEEZE') {
        const tEnd = gameState.endingElapsed;
        const sneezeKick = tEnd < 0.35 ? -0.25 : Math.exp(-(tEnd - 0.35) * 3.2) * 0.55;
        this.giantHead.rotation.x = 0.25 + sneezeKick;
        this.giantMouth.scale.set(1.45, 0.95, 0.8);
      } else if (gameState.terminalState === 'ENDING_LAUGH_FRIENDS') {
        const laughBounce = Math.abs(Math.sin(time * 9.5));
        this.giantTorsoGroup.position.y = laughBounce * 0.16;
        this.giantHead.rotation.z = Math.sin(time * 5.0) * 0.12;
        this.giantMouth.scale.set(1.5, 0.85 + laughBounce * 0.35, 0.7);
        this.giantRightArm.rotation.x = -0.65 + Math.sin(time * 4) * 0.08;
      } else if (gameState.terminalState === 'ENDING_ANGRY_CHASE') {
        // Comical puffed cheeks + slapstick hand drumming chase!
        this.leftCheek.scale.setScalar(1.32 + Math.sin(time * 12) * 0.08);
        this.rightCheek.scale.setScalar(1.32 + Math.cos(time * 12) * 0.08);
        this.giantLeftArm.position.y = 1.1 + Math.abs(Math.sin(time * 9.0)) * 0.65;
        this.giantRightArm.position.y = 1.1 + Math.abs(Math.cos(time * 9.0)) * 0.65;
        this.giantHead.rotation.y = Math.sin(time * 4.5) * 0.22;
      }

      // 5-tier Snot-Bubble radius mapping: Tier 5(1.0) -> 4(0.82) -> 3(0.64) -> 2(0.46) -> 1(0.28)
      const tierScales = [0.18, 0.28, 0.46, 0.64, 0.82, 1.0];
      const tScale = tierScales[Math.max(0, Math.min(5, gameState.sleepTier))];
      if (this.sleepBubble.mesh.visible) {
        this.sleepBubble.update(dt, time, tScale, breathPhase);
      }

      // Step all VerletCloth sheets (>= 12x12 grids, >= 4 constraint iterations/frame!)
      const windVec = new THREE.Vector3(
        Math.sin(time * 1.1) * 0.45,
        0,
        Math.max(0, breathPhase) * 1.35 + (gameState.terminalState === 'ENDING_SNEEZE' && gameState.endingElapsed < 1.8 ? 14.0 : 0)
      );
      const mouseWorldPos = this.mouseGroup.position;
      for (let i = 0; i < this.verletCloths.length; i++) {
        this.verletCloths[i].update(dt, time, windVec, mouseWorldPos, 0.58);
      }

      // Animate Stage Gate & Friend Bell if unlocked
      if (this.stageGate && this.stageGate.root.visible) {
        this.stageGate.arrowCone.position.x = Math.sin(time * 5.0) * 0.14;
      }
      if (this.friendBellProp && this.friendBellProp.root.visible) {
        this.friendBellProp.bell.rotation.z = Math.sin(time * 6.5) * 0.18;
      }

      // Animate InstancedMesh floating moonlit dust motes
      const dummy = new THREE.Object3D();
      for (let i = 0; i < this.dustSeeds.length; i++) {
        const s = this.dustSeeds[i];
        dummy.position.set(
          s.x + Math.sin(time * s.speed + s.phase) * 0.4,
          s.y + Math.cos(time * s.speed * 0.8 + s.phase) * 0.3,
          s.z
        );
        const pulse = 0.7 + 0.4 * Math.sin(time * 2.2 + s.phase);
        dummy.scale.setScalar(pulse);
        dummy.updateMatrix();
        this.dustInst.setMatrixAt(i, dummy.matrix);
      }
      this.dustInst.instanceMatrix.needsUpdate = true;

      // Update Sound Ripples, Pop Droplets, and Tickle Puffs
      for (let i = this.soundRipples.length - 1; i >= 0; i--) {
        const sr = this.soundRipples[i];
        sr.age += dt * 1.9;
        const sc = 1 + sr.age * sr.maxScale;
        sr.mesh.scale.set(sc, sc, 1);
        sr.mesh.material.opacity = Math.max(0, 0.85 * (1 - sr.age));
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

      // Dynamic Perspective Camera (follows mouse action + stage framing + user orbit/peek + Stage-3 belly breathing sway!)
      const wideZ = this.cameraWideMode ? 2.1 : 0.0;
      const wideY = this.cameraWideMode ? 1.35 : 0.0;
      const bellyCamSway = gameState.stage === 3 ? breathPhase * 0.14 : 0.0;

      const focusShiftX = THREE.MathUtils.clamp(this.mouseGroup.position.x * 0.24, -1.1, 1.1);
      const focusShiftZ = THREE.MathUtils.clamp(this.mouseGroup.position.z * 0.16, -0.6, 0.6);

      this.cameraTargetPos.set(
        this.cameraBasePos.x + focusShiftX + this.cameraOrbitOffset.x * 2.4,
        this.cameraBasePos.y + wideY + bellyCamSway + this.cameraOrbitOffset.y * 1.5,
        this.cameraBasePos.z + wideZ + focusShiftZ
      );
      this.camera.position.lerp(this.cameraTargetPos, Math.min(1, dt * 4.5));

      const lookDest = new THREE.Vector3(
        this.cameraLookBase.x + focusShiftX * 0.55,
        this.cameraLookBase.y + bellyCamSway * 0.5,
        this.cameraLookBase.z + focusShiftZ * 0.45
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
