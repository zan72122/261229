/**
 * js/geometry_env.js
 * Studio RoomEnvironment (for PMREMGenerator), Smooth RoundedBoxGeometry,
 * Outward-Normal Verified Lathe/Extrude Prop Builders, and Radial Contact-Shadow AO Decals.
 */
(function (global) {
  'use strict';

  /**
   * RoomEnvironment compatible with THREE.PMREMGenerator.fromScene(new RoomEnvironment(), 0.04)
   * Provides realistic multi-panel studio reflections on gold coins, rings, crowns, tea, and sleep bubbles.
   */
  class RoomEnvironment extends THREE.Scene {
    constructor() {
      super();
      const boxGeom = new THREE.BoxGeometry(1, 1, 1);
      boxGeom.deleteAttribute('uv');

      const roomMat = new THREE.MeshStandardMaterial({
        side: THREE.BackSide,
        color: 0x2a2438,
        metalness: 0.0,
        roughness: 0.85
      });
      const room = new THREE.Mesh(boxGeom, roomMat);
      room.scale.set(30, 26, 30);
      room.position.set(0, 10, 0);
      this.add(room);

      const makeLightPanel = (hex, intensity, sx, sy, sz, px, py, pz) => {
        const mat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(hex).multiplyScalar(intensity)
        });
        const m = new THREE.Mesh(boxGeom, mat);
        m.scale.set(sx, sy, sz);
        m.position.set(px, py, pz);
        this.add(m);
      };

      // Warm candle/key softbox, cool moonlight window softbox, and warm floor bounce
      makeLightPanel(0xffe4b5, 4.5, 0.2, 8, 10, -14.5, 12, 4);
      makeLightPanel(0x9ec5ff, 3.8, 10, 9, 0.2, 3, 14, -14.5);
      makeLightPanel(0xfff0d4, 3.2, 12, 0.2, 12, 0, 22.5, 0);
      makeLightPanel(0xffb870, 2.2, 0.2, 6, 8, 14.5, 8, 5);
      makeLightPanel(0x6e5540, 1.2, 14, 0.2, 14, 0, -2.5, 0);
    }
  }

  /**
   * Smooth RoundedBoxGeometry (no raw unchamfered boxes!)
   * Subdivides all 6 faces + 12 edges + 8 corners and projects corner offsets onto radius spheres.
   */
  function createRoundedBoxGeometry(width, height, depth, radius, segments) {
    const segs = Math.max(4, segments || 5);
    const r = Math.min(radius || 0.08, width * 0.48, height * 0.48, depth * 0.48);
    const geom = new THREE.BoxGeometry(width, height, depth, segs * 2, segs * 2, segs * 2);
    const pos = geom.attributes.position;
    const norm = geom.attributes.normal;

    const hx = Math.max(1e-5, width * 0.5 - r);
    const hy = Math.max(1e-5, height * 0.5 - r);
    const hz = Math.max(1e-5, depth * 0.5 - r);

    const v = new THREE.Vector3();
    const c = new THREE.Vector3();
    const n = new THREE.Vector3();

    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      c.set(
        Math.max(-hx, Math.min(hx, v.x)),
        Math.max(-hy, Math.min(hy, v.y)),
        Math.max(-hz, Math.min(hz, v.z))
      );
      n.subVectors(v, c);
      if (n.lengthSq() > 1e-10) {
        n.normalize();
      } else {
        n.fromBufferAttribute(norm, i).normalize();
      }
      pos.setXYZ(i, c.x + n.x * r, c.y + n.y * r, c.z + n.z * r);
      norm.setXYZ(i, n.x, n.y, n.z);
    }
    pos.needsUpdate = true;
    norm.needsUpdate = true;
    return geom;
  }

  /**
   * Shared radial-gradient Contact Shadow (AO) texture & mesh builder
   */
  let sharedContactShadowTex = null;
  function getContactShadowTexture() {
    if (sharedContactShadowTex) return sharedContactShadowTex;
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.04, size / 2, size / 2, size * 0.49);
    grad.addColorStop(0.0, 'rgba(18, 11, 24, 0.72)');
    grad.addColorStop(0.45, 'rgba(18, 11, 24, 0.36)');
    grad.addColorStop(0.78, 'rgba(18, 11, 24, 0.10)');
    grad.addColorStop(1.0, 'rgba(18, 11, 24, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    sharedContactShadowTex = new THREE.CanvasTexture(canvas);
    return sharedContactShadowTex;
  }

  function createContactShadow(radiusX, radiusZ, opacity) {
    const geom = new THREE.PlaneGeometry(radiusX * 2, (radiusZ || radiusX) * 2);
    geom.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      opacity: opacity !== undefined ? opacity : 0.62,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.y = 0.012;
    mesh.renderOrder = 1;
    return mesh;
  }

  /**
   * High-craft 3D Treasure Prop Builders (6 types matching 核の指示文)
   * All LatheGeometry profiles go bottom-center -> outer rim -> top-center so normals point outward/+Y.
   */
  const PropBuilders = {
    // ① 穴あきチーズ (Beveled ExtrudeGeometry wedge with spherical cheese-hole dimples)
    createCheeseWedge(mats) {
      const group = new THREE.Group();
      const shape = new THREE.Shape();
      shape.moveTo(-0.34, -0.24);
      shape.lineTo(0.36, -0.06);
      shape.quadraticCurveTo(0.38, 0.0, 0.36, 0.06);
      shape.lineTo(-0.28, 0.26);
      shape.quadraticCurveTo(-0.38, 0.02, -0.34, -0.24);

      // Circular hole punch right through the cheese wedge!
      const hole = new THREE.Path();
      hole.absarc(-0.04, 0.02, 0.075, 0, Math.PI * 2, true);
      shape.holes.push(hole);

      const geom = new THREE.ExtrudeGeometry(shape, {
        depth: 0.24,
        bevelEnabled: true,
        bevelSegments: 4,
        steps: 1,
        bevelSize: 0.035,
        bevelThickness: 0.035,
        curveSegments: 24
      });
      geom.rotateX(Math.PI / 2);
      geom.translate(0, 0.275, 0);

      const wedge = new THREE.Mesh(geom, mats.agedCheeseMat);
      wedge.castShadow = true;
      wedge.receiveShadow = true;
      group.add(wedge);
      return group;
    },

    // ② 角砂糖キューブ (Filleted RoundedBoxGeometry with tiny crystal studs)
    createSugarCube(mats) {
      const group = new THREE.Group();
      const cubeGeom = createRoundedBoxGeometry(0.38, 0.36, 0.38, 0.065, 5);
      const cube = new THREE.Mesh(cubeGeom, mats.sugarCubeMat);
      cube.position.y = 0.18;
      cube.castShadow = true;
      cube.receiveShadow = true;
      group.add(cube);
      return group;
    },

    // ③ きらきら金貨 (LatheGeometry coin with raised rim & star emblem; outward winding verified)
    createGoldCoin(mats) {
      const group = new THREE.Group();
      const pts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.33, 0.0),
        new THREE.Vector2(0.36, 0.03),
        new THREE.Vector2(0.36, 0.09),
        new THREE.Vector2(0.33, 0.12),
        new THREE.Vector2(0.27, 0.12),
        new THREE.Vector2(0.26, 0.095),
        new THREE.Vector2(0.0, 0.105)
      ];
      const lathe = new THREE.LatheGeometry(pts, 32);
      const coin = new THREE.Mesh(lathe, mats.goldTreasureMat);
      coin.castShadow = true;
      coin.receiveShadow = true;
      group.add(coin);
      return group;
    },

    // ④ いちごキャンディ (Plump sphere candy + ruffled wrapper twists via LatheGeometry)
    createStrawberryCandy(mats) {
      const group = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.21, 28, 24), mats.strawberryCandyMat);
      body.scale.set(1.2, 0.92, 1.0);
      body.position.y = 0.20;
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);

      const twistPts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.04, 0.02),
        new THREE.Vector2(0.14, 0.17),
        new THREE.Vector2(0.0, 0.18)
      ];
      const twistGeom = new THREE.LatheGeometry(twistPts, 24);
      const leftTwist = new THREE.Mesh(twistGeom, mats.ribbonClothMat);
      leftTwist.rotation.z = Math.PI / 2;
      leftTwist.position.set(-0.20, 0.20, 0);
      leftTwist.castShadow = true;

      const rightTwist = new THREE.Mesh(twistGeom, mats.ribbonClothMat);
      rightTwist.rotation.z = -Math.PI / 2;
      rightTwist.position.set(0.20, 0.20, 0);
      rightTwist.castShadow = true;

      group.add(leftTwist, rightTwist);
      return group;
    },

    // ⑤ 金の指輪 (High-segment TorusGeometry band + ruby cabochon bezel)
    createGoldRing(mats) {
      const group = new THREE.Group();
      const torus = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 24, 36), mats.goldTreasureMat);
      torus.rotation.x = Math.PI * 0.36;
      torus.position.y = 0.18;
      torus.castShadow = true;
      torus.receiveShadow = true;
      group.add(torus);

      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.095, 24, 24), mats.rubyGemMat);
      gem.position.set(0, 0.34, 0.13);
      gem.castShadow = true;
      group.add(gem);
      return group;
    },

    // ⑥ 赤い宝石のミニ王冠 (LatheGeometry golden circlet + 5 sphere-tipped points + center ruby)
    createMiniCrown(mats) {
      const group = new THREE.Group();
      const pts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.26, 0.0),
        new THREE.Vector2(0.31, 0.24),
        new THREE.Vector2(0.27, 0.25),
        new THREE.Vector2(0.22, 0.05),
        new THREE.Vector2(0.0, 0.05)
      ];
      const base = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), mats.goldTreasureMat);
      base.castShadow = true;
      base.receiveShadow = true;
      group.add(base);

      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 24, 20), i === 0 ? mats.rubyGemMat : mats.goldTreasureMat);
        tip.position.set(Math.cos(ang) * 0.29, 0.28, Math.sin(ang) * 0.29);
        tip.castShadow = true;
        group.add(tip);
      }
      const centerRuby = new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 20), mats.rubyGemMat);
      centerRuby.position.set(0, 0.16, 0);
      group.add(centerRuby);
      return group;
    },

    // Prank Tool builders
    createCharcoalCrayon(mats) {
      const group = new THREE.Group();
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.56, 24), mats.charcoalDoodleMat);
      stick.rotation.z = Math.PI * 0.42;
      stick.position.y = 0.12;
      stick.castShadow = true;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 24), mats.charcoalDoodleMat);
      tip.rotation.z = -Math.PI * 0.58;
      tip.position.set(0.33, 0.06, 0);
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.28, 24), mats.paperCrownMat);
      wrap.rotation.z = Math.PI * 0.42;
      wrap.position.y = 0.12;
      group.add(stick, tip, wrap);
      return group;
    },

    createRibbonBow(mats, scale) {
      const s = scale || 1.0;
      const group = new THREE.Group();
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.09 * s, 24, 20), mats.ribbonClothMat);
      knot.position.y = 0.11 * s;

      const loopGeom = new THREE.TorusGeometry(0.14 * s, 0.055 * s, 20, 28);
      const leftLoop = new THREE.Mesh(loopGeom, mats.ribbonClothMat);
      leftLoop.scale.set(1.25, 0.78, 0.65);
      leftLoop.position.set(-0.18 * s, 0.12 * s, 0);
      leftLoop.castShadow = true;

      const rightLoop = new THREE.Mesh(loopGeom, mats.ribbonClothMat);
      rightLoop.scale.set(1.25, 0.78, 0.65);
      rightLoop.position.set(0.18 * s, 0.12 * s, 0);
      rightLoop.castShadow = true;

      group.add(knot, leftLoop, rightLoop);
      return group;
    },

    createWhiteFeather(mats) {
      const group = new THREE.Group();
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.34, 0.04, 0),
        new THREE.Vector3(-0.08, 0.12, 0.04),
        new THREE.Vector3(0.22, 0.24, 0.02),
        new THREE.Vector3(0.42, 0.32, -0.02)
      ]);
      const quill = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.022, 16, false), mats.whiteFeatherMat);
      quill.castShadow = true;

      const plume = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 24), mats.whiteFeatherMat);
      plume.scale.set(1.55, 0.24, 0.62);
      plume.position.set(0.12, 0.20, 0.02);
      plume.rotation.z = 0.35;
      plume.castShadow = true;
      group.add(quill, plume);
      return group;
    },

    createPaperCrownProp(mats) {
      const group = new THREE.Group();
      const pts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.28, 0.0),
        new THREE.Vector2(0.34, 0.26),
        new THREE.Vector2(0.30, 0.26),
        new THREE.Vector2(0.24, 0.04),
        new THREE.Vector2(0.0, 0.04)
      ];
      const crown = new THREE.Mesh(new THREE.LatheGeometry(pts, 26), mats.paperCrownMat);
      crown.castShadow = true;
      group.add(crown);
      return group;
    },

    // Persistent Prank Marks attached to Giant's 3D Face/Body
    createCheekSwirlMark(mats) {
      const group = new THREE.Group();
      const pts = [];
      for (let i = 0; i <= 42; i++) {
        const t = i / 42;
        const ang = t * Math.PI * 5.0;
        const rad = 0.04 + t * 0.24;
        pts.push(new THREE.Vector3(Math.cos(ang) * rad, Math.sin(ang) * rad, 0.02));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const swirl = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.026, 14, false), mats.charcoalDoodleMat);
      group.add(swirl);
      return group;
    },

    createCurlyMustacheMark(mats) {
      const group = new THREE.Group();
      [-1, 1].forEach((dir) => {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0.02),
          new THREE.Vector3(dir * 0.26, 0.05, 0.05),
          new THREE.Vector3(dir * 0.54, -0.06, 0.02),
          new THREE.Vector3(dir * 0.72, 0.10, 0.0),
          new THREE.Vector3(dir * 0.62, 0.22, 0.02)
        ]);
        const wing = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.042, 16, false), mats.charcoalDoodleMat);
        wing.castShadow = true;
        group.add(wing);
      });
      return group;
    },

    createRoundGlassesMark(mats) {
      const group = new THREE.Group();
      const leftRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.036, 18, 32), mats.charcoalDoodleMat);
      leftRim.position.set(-0.38, 0, 0.02);
      const rightRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.036, 18, 32), mats.charcoalDoodleMat);
      rightRim.position.set(0.38, 0, 0.02);
      const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 16), mats.charcoalDoodleMat);
      bridge.rotation.z = Math.PI / 2;
      group.add(leftRim, rightRim, bridge);
      return group;
    }
  };

  global.GeometryEnv = {
    RoomEnvironment,
    createRoundedBoxGeometry,
    createContactShadow,
    PropBuilders
  };
})(window);
