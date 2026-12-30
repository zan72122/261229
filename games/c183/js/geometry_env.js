/**
 * js/geometry_env.js
 * High-Contrast RoomEnvironment (for PMREMGenerator), Smooth RoundedBoxGeometry,
 * Box-Projected UV Normalizer, Flat & Curved-Surface Two-Stage Radial Contact-Shadow AO Decals,
 * Varied Artisanal Treasure & Tableware Prop Builders, and Wrist-Socketed 5-Fingered Giant Hand Builder (v3).
 */
(function (global) {
  'use strict';

  /**
   * High-contrast nocturnal RoomEnvironment for THREE.PMREMGenerator
   * Deep 0x09060f enclosure + two directional hero softboxes (warm left-front candle key + cool right-back moonlight rim)
   * so gold, porcelain, candy glaze, and brass sparkle against rich deep room shadows.
   */
  class RoomEnvironment extends THREE.Scene {
    constructor() {
      super();
      const boxGeom = new THREE.BoxGeometry(1, 1, 1);
      boxGeom.deleteAttribute('uv');

      const roomMat = new THREE.MeshStandardMaterial({
        side: THREE.BackSide,
        color: 0x09060f,
        metalness: 0.0,
        roughness: 0.94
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

      // 1. Warm candle/fireplace left-front key softbox
      makeLightPanel(0xffdfa8, 2.9, 0.2, 8, 10, -14.5, 11, 5);
      // 2. Cool moonlit gothic-window right-back rim softbox
      makeLightPanel(0x8cb8ff, 2.2, 10, 9, 0.2, 3, 13, -14.5);
      // 3. Restrained ceiling, right fill & floor bounce so darks stay deep (L < 0.12)
      makeLightPanel(0xffe8c8, 0.65, 10, 0.2, 10, 0, 22.5, 0);
      makeLightPanel(0xffb870, 0.50, 0.2, 5, 7, 14.5, 7, 4);
      makeLightPanel(0x3a281c, 0.18, 12, 0.2, 12, 0, -2.5, 0);
    }
  }

  /**
   * Normalize UVs on ExtrudeGeometry / custom BufferGeometry into [0..1] via dominant-normal box projection
   */
  function applyBoxUVs(geom, scale) {
    geom.computeBoundingBox();
    if (!geom.attributes.normal) geom.computeVertexNormals();
    const bbox = geom.boundingBox;
    const sizeX = Math.max(1e-4, bbox.max.x - bbox.min.x);
    const sizeY = Math.max(1e-4, bbox.max.y - bbox.min.y);
    const sizeZ = Math.max(1e-4, bbox.max.z - bbox.min.z);
    const maxDim = scale || Math.max(sizeX, sizeY, sizeZ);

    const pos = geom.attributes.position;
    const norm = geom.attributes.normal;
    const uvs = new Float32Array(pos.count * 2);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) - bbox.min.x;
      const y = pos.getY(i) - bbox.min.y;
      const z = pos.getZ(i) - bbox.min.z;
      const nx = Math.abs(norm.getX(i));
      const ny = Math.abs(norm.getY(i));
      const nz = Math.abs(norm.getZ(i));

      let u = 0;
      let v = 0;
      if (ny >= nx && ny >= nz) {
        u = x / maxDim;
        v = z / maxDim;
      } else if (nx >= ny && nx >= nz) {
        u = z / maxDim;
        v = y / maxDim;
      } else {
        u = x / maxDim;
        v = y / maxDim;
      }
      uvs[i * 2] = u;
      uvs[i * 2 + 1] = v;
    }
    geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    return geom;
  }

  /**
   * Smooth RoundedBoxGeometry (no raw unchamfered boxes)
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
   * Two-stage radial-gradient Contact Shadow (AO) decal:
   * Dense contact core (0.0..0.30 at alpha 0.88) + soft penumbra (0.55 at 0.36 -> 1.0 at 0.0)
   */
  let sharedContactShadowTex = null;
  function getContactShadowTexture() {
    if (sharedContactShadowTex) return sharedContactShadowTex;
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.01, size / 2, size / 2, size * 0.495);
    grad.addColorStop(0.0, 'rgba(8, 5, 14, 0.88)');
    grad.addColorStop(0.30, 'rgba(8, 5, 14, 0.78)');
    grad.addColorStop(0.55, 'rgba(8, 5, 14, 0.36)');
    grad.addColorStop(0.82, 'rgba(8, 5, 14, 0.08)');
    grad.addColorStop(1.0, 'rgba(8, 5, 14, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    sharedContactShadowTex = new THREE.CanvasTexture(canvas);
    return sharedContactShadowTex;
  }

  function createContactShadow(radiusX, radiusZ, opacity, yOffset) {
    const geom = new THREE.PlaneGeometry(radiusX * 2, (radiusZ || radiusX) * 2);
    geom.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      opacity: opacity !== undefined ? opacity : 0.76,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.y = yOffset !== undefined ? yOffset : 0.005;
    mesh.renderOrder = 1;
    return mesh;
  }

  /**
   * Update an 8x8 subdivided surface-conforming Contact Shadow mesh so every vertex hugs
   * curved terrain/belly domes (zero protruding planar shadow corners!).
   * Stores relative curvature (sy - centerSy) in vertex Y so mesh.position.y remains compatible
   * with standard yOffset / drag-and-drop groundY positioning.
   */
  function updateSurfaceContactShadow(mesh, centerX, centerZ, surfaceYFn, rotY, yOffset) {
    if (!mesh || !mesh.geometry || !mesh.geometry.userData.baseXZ) return;
    const baseXZ = mesh.geometry.userData.baseXZ;
    const pos = mesh.geometry.attributes.position;
    const cosR = Math.cos(rotY || 0);
    const sinR = Math.sin(rotY || 0);
    const centerSy = surfaceYFn ? surfaceYFn(centerX, centerZ) : 0.0;

    for (let i = 0; i < pos.count; i++) {
      const lx = baseXZ[i * 2];
      const lz = baseXZ[i * 2 + 1];
      const wx = centerX + lx * cosR + lz * sinR;
      const wz = centerZ - lx * sinR + lz * cosR;
      const sy = surfaceYFn ? surfaceYFn(wx, wz) : 0.0;
      pos.setY(i, sy - centerSy);
    }
    pos.needsUpdate = true;
    if (yOffset !== undefined) {
      mesh.position.y = yOffset;
    }
  }

  /**
   * Create an 8x8 subdivided curved-surface Contact Shadow decal projected onto surfaceYFn(wx, wz).
   */
  function createSurfaceContactShadow(radiusX, radiusZ, opacity, centerX, centerZ, surfaceYFn, rotY, yOffset) {
    const geom = new THREE.PlaneGeometry(radiusX * 2, (radiusZ || radiusX) * 2, 8, 8);
    geom.rotateX(-Math.PI / 2);
    const pos = geom.attributes.position;
    const baseXZ = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      baseXZ[i * 2] = pos.getX(i);
      baseXZ[i * 2 + 1] = pos.getZ(i);
    }
    geom.userData.baseXZ = baseXZ;

    const mat = new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      opacity: opacity !== undefined ? opacity : 0.78,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.renderOrder = 1;
    const baseY = surfaceYFn ? surfaceYFn(centerX || 0, centerZ || 0) : 0.0;
    const lift = yOffset !== undefined ? yOffset : (baseY + 0.005);
    updateSurfaceContactShadow(mesh, centerX || 0, centerZ || 0, surfaceYFn, rotY || 0, lift);
    return mesh;
  }

  /**
   * Build a 5-point royal star or 3-point crown shape for extruded gold coin relief emblems
   */
  function createCoinEmblemShape(isCrown) {
    const s = new THREE.Shape();
    if (!isCrown) {
      const pts = 5;
      for (let i = 0; i < pts * 2; i++) {
        const ang = (i / (pts * 2)) * Math.PI * 2 - Math.PI / 2;
        const r = (i % 2 === 0) ? 0.165 : 0.072;
        const x = Math.cos(ang) * r;
        const y = Math.sin(ang) * r;
        if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
      }
      s.closePath();
    } else {
      s.moveTo(-0.15, -0.09);
      s.lineTo(0.15, -0.09);
      s.lineTo(0.18, 0.07);
      s.lineTo(0.08, -0.01);
      s.lineTo(0.0, 0.12);
      s.lineTo(-0.08, -0.01);
      s.lineTo(-0.18, 0.07);
      s.closePath();
    }
    return s;
  }

  const PropBuilders = {
    // ① 熟成チーズ (variant 0: Red-wax Emmental wedge with concave eyes & crumbs; variant 1: Broad Amber-rind Gouda wedge)
    createCheeseWedge(mats, variantIdx) {
      const vIdx = (variantIdx || 0) % 2;
      const group = new THREE.Group();

      if (vIdx === 0) {
        const rOuter = 0.42;
        const halfAng = 0.48;
        const tipX = 0.34;
        const shape = new THREE.Shape();
        shape.moveTo(tipX, 0.0);
        const arcSegs = 20;
        for (let i = 0; i <= arcSegs; i++) {
          const a = Math.PI - halfAng + (i / arcSegs) * (halfAng * 2);
          shape.lineTo(Math.cos(a) * rOuter - 0.02, Math.sin(a) * rOuter);
        }
        shape.closePath();

        const hole = new THREE.Path();
        hole.absarc(-0.04, 0.03, 0.068, 0, Math.PI * 2, true);
        shape.holes.push(hole);

        const geom = new THREE.ExtrudeGeometry(shape, {
          depth: 0.23,
          bevelEnabled: true,
          bevelSegments: 4,
          steps: 1,
          bevelSize: 0.024,
          bevelThickness: 0.024,
          curveSegments: 24
        });
        geom.rotateX(Math.PI / 2);
        geom.translate(0, 0.254, 0);
        applyBoxUVs(geom, 0.72);

        const wedge = new THREE.Mesh(geom, mats.agedCheeseMat);
        wedge.castShadow = true;
        wedge.receiveShadow = true;
        group.add(wedge);

        const rindShape = new THREE.Shape();
        const rIn = rOuter + 0.008;
        const rOut = rOuter + 0.044;
        for (let i = 0; i <= arcSegs; i++) {
          const a = Math.PI - halfAng - 0.02 + (i / arcSegs) * (halfAng * 2 + 0.04);
          const px = Math.cos(a) * rOut - 0.02;
          const py = Math.sin(a) * rOut;
          if (i === 0) rindShape.moveTo(px, py); else rindShape.lineTo(px, py);
        }
        for (let i = arcSegs; i >= 0; i--) {
          const a = Math.PI - halfAng - 0.02 + (i / arcSegs) * (halfAng * 2 + 0.04);
          rindShape.lineTo(Math.cos(a) * rIn - 0.02, Math.sin(a) * rIn);
        }
        rindShape.closePath();

        const rindGeom = new THREE.ExtrudeGeometry(rindShape, {
          depth: 0.242,
          bevelEnabled: true,
          bevelSegments: 3,
          bevelSize: 0.012,
          bevelThickness: 0.016,
          curveSegments: 20
        });
        rindGeom.rotateX(Math.PI / 2);
        rindGeom.translate(0, 0.258, 0);
        applyBoxUVs(rindGeom, 0.72);
        const rindMesh = new THREE.Mesh(rindGeom, mats.cheeseRindMat || mats.agedCheeseMat);
        rindMesh.castShadow = true;
        rindMesh.receiveShadow = true;
        group.add(rindMesh);

        const dimpleSpecs = [
          { pos: [0.12, 0.272, -0.04], r: 0.044, rot: [-Math.PI / 2, 0, 0] },
          { pos: [-0.21, 0.272, -0.09], r: 0.052, rot: [-Math.PI / 2, 0, 0] },
          { pos: [0.04, 0.14, 0.095], r: 0.042, rot: [0, 0.44, 0] },
          { pos: [-0.15, 0.12, -0.135], r: 0.048, rot: [0, Math.PI - 0.44, 0] }
        ];
        dimpleSpecs.forEach((ds) => {
          const cupGeom = new THREE.SphereGeometry(ds.r, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48);
          cupGeom.scale(1, -0.55, 1);
          cupGeom.computeVertexNormals();
          const cup = new THREE.Mesh(cupGeom, mats.goudaCheeseMat || mats.agedCheeseMat);
          cup.position.set(ds.pos[0], ds.pos[1], ds.pos[2]);
          cup.rotation.set(ds.rot[0], ds.rot[1], ds.rot[2]);
          group.add(cup);
        });

        const crumb1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.036, 0), mats.agedCheeseMat);
        crumb1.scale.set(1.2, 0.72, 0.95);
        crumb1.position.set(0.32, 0.024, 0.12);
        crumb1.castShadow = true;
        const crumb2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.026, 0), mats.agedCheeseMat);
        crumb2.position.set(0.24, 0.018, -0.15);
        crumb2.castShadow = true;
        group.add(crumb1, crumb2);
      } else {
        const rOuter = 0.40;
        const halfAng = 0.64;
        const shape = new THREE.Shape();
        shape.moveTo(0.31, -0.02);
        shape.lineTo(0.33, 0.03);
        const arcSegs = 20;
        for (let i = 0; i <= arcSegs; i++) {
          const a = Math.PI - halfAng + (i / arcSegs) * (halfAng * 2);
          shape.lineTo(Math.cos(a) * rOuter - 0.01, Math.sin(a) * rOuter);
        }
        shape.closePath();

        const geom = new THREE.ExtrudeGeometry(shape, {
          depth: 0.175,
          bevelEnabled: true,
          bevelSegments: 4,
          bevelSize: 0.022,
          bevelThickness: 0.022,
          curveSegments: 22
        });
        geom.rotateX(Math.PI / 2);
        geom.translate(0, 0.197, 0);
        applyBoxUVs(geom, 0.72);
        const wedge = new THREE.Mesh(geom, mats.goudaCheeseMat || mats.agedCheeseMat);
        wedge.castShadow = true;
        wedge.receiveShadow = true;
        group.add(wedge);

        const rindShape = new THREE.Shape();
        for (let i = 0; i <= arcSegs; i++) {
          const a = Math.PI - halfAng - 0.02 + (i / arcSegs) * (halfAng * 2 + 0.04);
          const px = Math.cos(a) * (rOuter + 0.042) - 0.01;
          const py = Math.sin(a) * (rOuter + 0.042);
          if (i === 0) rindShape.moveTo(px, py); else rindShape.lineTo(px, py);
        }
        for (let i = arcSegs; i >= 0; i--) {
          const a = Math.PI - halfAng - 0.02 + (i / arcSegs) * (halfAng * 2 + 0.04);
          rindShape.lineTo(Math.cos(a) * (rOuter + 0.006) - 0.01, Math.sin(a) * (rOuter + 0.006));
        }
        rindShape.closePath();
        const rindGeom = new THREE.ExtrudeGeometry(rindShape, {
          depth: 0.184,
          bevelEnabled: true,
          bevelSegments: 3,
          bevelSize: 0.012,
          bevelThickness: 0.014,
          curveSegments: 20
        });
        rindGeom.rotateX(Math.PI / 2);
        rindGeom.translate(0, 0.200, 0);
        applyBoxUVs(rindGeom, 0.72);
        const rind = new THREE.Mesh(rindGeom, mats.amberRindMat || mats.cheeseRindMat || mats.agedCheeseMat);
        rind.castShadow = true;
        group.add(rind);

        const sliverGeom = createRoundedBoxGeometry(0.28, 0.026, 0.15, 0.01, 4);
        const sliver = new THREE.Mesh(sliverGeom, mats.agedCheeseMat);
        sliver.position.set(0.14, 0.014, 0.23);
        sliver.rotation.set(0.04, -0.35, -0.05);
        sliver.castShadow = true;
        group.add(sliver);
      }

      return group;
    },

    // ② 角砂糖・焼き菓子バリエーション
    createSugarCube(mats, variantIdx) {
      const vIdx = (variantIdx || 0) % 3;
      const group = new THREE.Group();

      if (vIdx === 0 || vIdx === 2) {
        const mainMat = (vIdx === 2 && mats.roseSugarMat) ? mats.roseSugarMat : mats.sugarCubeMat;
        const accentMat = mats.sugarCubeMat;

        const cubeGeom = createRoundedBoxGeometry(0.31, 0.29, 0.31, 0.048, 5);
        const pos = cubeGeom.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const px = pos.getX(i);
          const py = pos.getY(i);
          const pz = pos.getZ(i);
          const jitter = Math.sin(px * 31.0 + py * 27.0 + pz * 29.0) * 0.008;
          pos.setXYZ(i, px + jitter, py + jitter * 0.8, pz - jitter);
        }
        cubeGeom.computeVertexNormals();
        const mainCube = new THREE.Mesh(cubeGeom, mainMat);
        mainCube.position.set(-0.04, 0.145, -0.02);
        mainCube.rotation.y = 0.12;
        mainCube.castShadow = true;
        mainCube.receiveShadow = true;
        group.add(mainCube);

        const subGeom = createRoundedBoxGeometry(0.17, 0.16, 0.17, 0.032, 4);
        const subCube = new THREE.Mesh(subGeom, vIdx === 2 ? accentMat : mainMat);
        subCube.position.set(0.17, 0.082, 0.09);
        subCube.rotation.set(0.16, 0.58, -0.22);
        subCube.castShadow = true;
        subCube.receiveShadow = true;
        group.add(subCube);

        const grainCoords = [
          [0.24, 0.024, -0.08, 0.034],
          [-0.23, 0.022, 0.14, 0.030],
          [0.06, 0.020, 0.23, 0.028],
          [-0.16, 0.019, -0.21, 0.026],
          [0.28, 0.018, 0.18, 0.024],
          [-0.02, 0.30, -0.04, 0.028]
        ];
        grainCoords.forEach((gc, idx) => {
          const gMesh = new THREE.Mesh(
            new THREE.OctahedronGeometry(gc[3], 0),
            (idx % 2 === 0) ? mainMat : accentMat
          );
          gMesh.position.set(gc[0], gc[1], gc[2]);
          gMesh.rotation.set(idx * 0.7, idx * 1.1, idx * 0.5);
          gMesh.castShadow = true;
          group.add(gMesh);
        });
      } else {
        const biscuitPts = [
          new THREE.Vector2(0.005, 0.0),
          new THREE.Vector2(0.20, 0.0),
          new THREE.Vector2(0.23, 0.06),
          new THREE.Vector2(0.22, 0.14),
          new THREE.Vector2(0.17, 0.185),
          new THREE.Vector2(0.005, 0.195)
        ];
        const bGeom = new THREE.LatheGeometry(biscuitPts, 28);
        const bPos = bGeom.attributes.position;
        for (let i = 0; i < bPos.count; i++) {
          const x = bPos.getX(i);
          const z = bPos.getZ(i);
          const r = Math.hypot(x, z);
          if (r > 0.08) {
            const ang = Math.atan2(z, x);
            const scallop = 1.0 + Math.cos(ang * 10.0) * 0.045;
            bPos.setX(i, x * scallop * 1.06);
            bPos.setZ(i, z * scallop * 0.94);
          }
        }
        bGeom.computeVertexNormals();
        const biscuit = new THREE.Mesh(bGeom, mats.honeyBiscuitMat || mats.sugarCubeMat);
        biscuit.castShadow = true;
        biscuit.receiveShadow = true;
        group.add(biscuit);

        const pearls = [
          [-0.07, 0.195, -0.04, 0.028],
          [0.08, 0.192, 0.03, 0.030],
          [0.01, 0.198, 0.09, 0.026],
          [-0.03, 0.194, -0.10, 0.025],
          [0.11, 0.182, -0.07, 0.024],
          [0.26, 0.022, 0.11, 0.028],
          [-0.25, 0.020, -0.09, 0.025]
        ];
        pearls.forEach((p, idx) => {
          const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(p[3], 0), mats.sugarCubeMat);
          crystal.position.set(p[0], p[1], p[2]);
          crystal.rotation.set(idx * 0.8, idx * 1.3, 0.4);
          crystal.castShadow = true;
          group.add(crystal);
        });
      }
      return group;
    },

    // ③ きらきらレリーフ金貨
    createGoldCoin(mats, variantIdx) {
      const vIdx = (variantIdx || 0) % 2;
      const group = new THREE.Group();

      const buildSingleCoin = (isCrown) => {
        const coinGroup = new THREE.Group();
        const pts = [
          new THREE.Vector2(0.005, 0.0),
          new THREE.Vector2(0.32, 0.0),
          new THREE.Vector2(0.345, 0.024),
          new THREE.Vector2(0.345, 0.078),
          new THREE.Vector2(0.32, 0.104),
          new THREE.Vector2(0.265, 0.104),
          new THREE.Vector2(0.252, 0.082),
          new THREE.Vector2(0.005, 0.084)
        ];
        const lathe = new THREE.LatheGeometry(pts, 36);
        const pos = lathe.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const z = pos.getZ(i);
          const r = Math.hypot(x, z);
          if (r > 0.33) {
            const ang = Math.atan2(z, x);
            const reed = 1.0 + Math.cos(ang * 36.0) * 0.012;
            pos.setX(i, x * reed);
            pos.setZ(i, z * reed);
          }
        }
        lathe.computeVertexNormals();
        const disc = new THREE.Mesh(lathe, mats.goldTreasureMat);
        disc.castShadow = true;
        disc.receiveShadow = true;
        coinGroup.add(disc);

        const embShape = createCoinEmblemShape(isCrown);
        const embGeom = new THREE.ExtrudeGeometry(embShape, {
          depth: 0.020,
          bevelEnabled: true,
          bevelSegments: 2,
          bevelSize: 0.006,
          bevelThickness: 0.006,
          curveSegments: 12
        });
        embGeom.rotateX(-Math.PI / 2);
        embGeom.translate(0, 0.083, 0);
        applyBoxUVs(embGeom, 0.4);
        const embMesh = new THREE.Mesh(embGeom, mats.goldTreasureMat);
        embMesh.castShadow = true;
        coinGroup.add(embMesh);
        return coinGroup;
      };

      if (vIdx === 0) {
        group.add(buildSingleCoin(false));
      } else {
        const bottomCoin = buildSingleCoin(false);
        bottomCoin.position.set(-0.07, 0.0, -0.04);
        const topCoin = buildSingleCoin(true);
        topCoin.position.set(0.12, 0.068, 0.07);
        topCoin.rotation.set(0.19, 0.55, -0.21);
        group.add(bottomCoin, topCoin);
      }
      return group;
    },

    // ④ セロファン包み苺＆フランボワーズキャンディ
    createStrawberryCandy(mats, variantIdx) {
      const vIdx = (variantIdx || 0) % 2;
      const group = new THREE.Group();
      const candyMat = (vIdx === 1 && mats.raspberryCandyMat) ? mats.raspberryCandyMat : mats.strawberryCandyMat;

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.195, 32, 24), candyMat);
      body.scale.set(1.26, 0.88, 1.02);
      body.position.y = 0.175;
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);

      const swirlPts = [];
      for (let i = 0; i <= 28; i++) {
        const t = i / 28;
        const ang = (t - 0.5) * Math.PI * 1.65;
        const x = (t - 0.5) * 0.34;
        const rad = Math.sqrt(Math.max(0.02, 1.0 - Math.pow((t - 0.5) * 1.72, 2)));
        const y = 0.175 + Math.cos(ang) * 0.168 * rad;
        const z = Math.sin(ang) * 0.196 * rad;
        swirlPts.push(new THREE.Vector3(x, y, z));
      }
      const swirlCurve = new THREE.CatmullRomCurve3(swirlPts);
      const swirlBand = new THREE.Mesh(
        new THREE.TubeGeometry(swirlCurve, 28, 0.026, 12, false),
        mats.milkSwirlMat || mats.sugarCubeMat
      );
      swirlBand.castShadow = true;
      group.add(swirlBand);

      const fanPts = [
        new THREE.Vector2(0.006, 0.0),
        new THREE.Vector2(0.042, 0.025),
        new THREE.Vector2(0.135, 0.155),
        new THREE.Vector2(0.158, 0.205),
        new THREE.Vector2(0.125, 0.212),
        new THREE.Vector2(0.032, 0.035),
        new THREE.Vector2(0.006, 0.025)
      ];
      const fanGeom = new THREE.LatheGeometry(fanPts, 28);
      const fPos = fanGeom.attributes.position;
      for (let i = 0; i < fPos.count; i++) {
        const x = fPos.getX(i);
        const y = fPos.getY(i);
        const z = fPos.getZ(i);
        if (y > 0.04) {
          const ang = Math.atan2(z, x);
          const pleat = 1.0 + Math.sin(ang * 7.0) * 0.22 * (y / 0.21);
          fPos.setX(i, x * pleat);
          fPos.setZ(i, z * pleat * 0.78);
        }
      }
      fanGeom.computeVertexNormals();

      const wrapperMat = mats.candyCellophaneMat || mats.ribbonClothMat;
      const leftFan = new THREE.Mesh(fanGeom, wrapperMat);
      leftFan.rotation.z = Math.PI * 0.47;
      leftFan.position.set(-0.22, 0.175, 0);

      const rightFan = new THREE.Mesh(fanGeom, wrapperMat);
      rightFan.rotation.z = -Math.PI * 0.47;
      rightFan.position.set(0.22, 0.175, 0);

      const tieGeom = new THREE.TorusGeometry(0.045, 0.015, 12, 20);
      const leftTie = new THREE.Mesh(tieGeom, mats.ribbonClothMat);
      leftTie.rotation.y = Math.PI / 2;
      leftTie.position.set(-0.23, 0.175, 0);
      const rightTie = new THREE.Mesh(tieGeom, mats.ribbonClothMat);
      rightTie.rotation.y = Math.PI / 2;
      rightTie.position.set(0.23, 0.175, 0);

      group.add(leftFan, rightFan, leftTie, rightTie);
      return group;
    },

    // ⑤ 爪留め台座付きシグネット金の指輪
    createGoldRing(mats, variantIdx) {
      const vIdx = (variantIdx || 0) % 2;
      const group = new THREE.Group();

      const assembly = new THREE.Group();
      const torusGeom = new THREE.TorusGeometry(0.20, 0.052, 22, 36);
      const tPos = torusGeom.attributes.position;
      for (let i = 0; i < tPos.count; i++) {
        const x = tPos.getX(i);
        const y = tPos.getY(i);
        const z = tPos.getZ(i);
        const ang = Math.atan2(y, x);
        const cx = Math.cos(ang) * 0.20;
        const cy = Math.sin(ang) * 0.20;
        const shoulderWeight = 0.72 + 0.52 * (0.5 + 0.5 * Math.sin(ang));
        tPos.setXYZ(
          i,
          cx + (x - cx) * shoulderWeight,
          cy + (y - cy) * shoulderWeight,
          z * (0.85 + 0.45 * (0.5 + 0.5 * Math.sin(ang)))
        );
      }
      torusGeom.computeVertexNormals();
      const shank = new THREE.Mesh(torusGeom, mats.goldTreasureMat);
      shank.castShadow = true;
      shank.receiveShadow = true;
      assembly.add(shank);

      const bezelPts = [
        new THREE.Vector2(0.005, 0.0),
        new THREE.Vector2(0.075, 0.0),
        new THREE.Vector2(0.115, 0.065),
        new THREE.Vector2(0.102, 0.075),
        new THREE.Vector2(0.075, 0.035),
        new THREE.Vector2(0.005, 0.030)
      ];
      const bezel = new THREE.Mesh(new THREE.LatheGeometry(bezelPts, 24), mats.goldTreasureMat);
      bezel.position.set(0, 0.235, 0);
      bezel.castShadow = true;
      assembly.add(bezel);

      const gemGeom = vIdx === 1
        ? new THREE.DodecahedronGeometry(0.095, 1)
        : new THREE.SphereGeometry(0.094, 24, 20);
      const gem = new THREE.Mesh(gemGeom, mats.rubyGemMat);
      gem.scale.set(1.05, 0.85, 1.05);
      gem.position.set(0, 0.312, 0);
      gem.castShadow = true;
      assembly.add(gem);

      for (let p = 0; p < 4; p++) {
        const pAng = (p + 0.5) * (Math.PI / 2);
        const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.019, 0.115, 12), mats.goldTreasureMat);
        prong.position.set(Math.cos(pAng) * 0.094, 0.305, Math.sin(pAng) * 0.094);
        prong.rotation.z = Math.cos(pAng) * 0.22;
        prong.rotation.x = -Math.sin(pAng) * 0.22;
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), mats.goldTreasureMat);
        tip.position.y = 0.058;
        prong.add(tip);
        assembly.add(prong);
      }

      assembly.rotation.x = Math.PI * 0.36;
      assembly.rotation.z = vIdx === 1 ? -0.18 : 0.12;
      assembly.position.set(0, 0.145, -0.02);
      group.add(assembly);
      return group;
    },

    // ⑥ 5尖塔アーチのミニ王冠
    createMiniCrown(mats, variantIdx) {
      const vIdx = (variantIdx || 0) % 2;
      const group = new THREE.Group();

      const segs = 50;
      const rInBase = 0.225;
      const rOutBase = 0.262;
      const positions = [];
      const uvs = [];
      const indices = [];

      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const ang = u * Math.PI * 2;
        const spire = Math.pow(Math.max(0, Math.cos(ang * 2.5)), 1.6);
        const topY = 0.14 + spire * 0.19;
        const flare = 1.0 + spire * 0.20;

        const c = Math.cos(ang);
        const s = Math.sin(ang);

        positions.push(c * rOutBase, 0.02, s * rOutBase);
        uvs.push(u, 0.0);
        positions.push(c * rOutBase * flare, topY, s * rOutBase * flare);
        uvs.push(u, 1.0);
        positions.push(c * rInBase * flare, topY, s * rInBase * flare);
        uvs.push(u, 0.92);
        positions.push(c * rInBase, 0.02, s * rInBase);
        uvs.push(u, 0.08);
      }

      for (let i = 0; i < segs; i++) {
        const a = i * 4;
        const b = (i + 1) * 4;
        indices.push(a + 0, b + 0, a + 1, b + 0, b + 1, a + 1);
        indices.push(a + 1, b + 1, a + 2, b + 1, b + 2, a + 2);
        indices.push(a + 2, b + 2, a + 3, b + 2, b + 3, a + 3);
      }

      const crownGeom = new THREE.BufferGeometry();
      crownGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      crownGeom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      crownGeom.setIndex(indices);
      crownGeom.computeVertexNormals();

      const crownWall = new THREE.Mesh(crownGeom, mats.goldTreasureMat);
      crownWall.castShadow = true;
      crownWall.receiveShadow = true;
      group.add(crownWall);

      const baseBand = new THREE.Mesh(new THREE.TorusGeometry(0.252, 0.028, 16, 36), mats.goldTreasureMat);
      baseBand.rotation.x = Math.PI / 2;
      baseBand.position.y = 0.028;
      baseBand.castShadow = true;
      group.add(baseBand);

      if (vIdx === 1) {
        const cap = new THREE.Mesh(
          new THREE.SphereGeometry(0.225, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
          mats.royalTapestryMat
        );
        cap.scale.set(1, 0.85, 1);
        cap.position.y = 0.06;
        cap.castShadow = true;
        group.add(cap);
      }

      for (let k = 0; k < 5; k++) {
        const spireAng = (k / 5) * Math.PI * 2;
        const rTip = (rInBase + rOutBase) * 0.5 * 1.20;
        const tipPearl = new THREE.Mesh(
          new THREE.SphereGeometry(0.036, 18, 14),
          k === 0 ? mats.rubyGemMat : mats.goldTreasureMat
        );
        tipPearl.position.set(Math.cos(spireAng) * rTip, 0.345, Math.sin(spireAng) * rTip);
        tipPearl.castShadow = true;
        group.add(tipPearl);

        const bzX = Math.cos(spireAng) * 0.268;
        const bzZ = Math.sin(spireAng) * 0.268;
        const bezelRing = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.011, 12, 18), mats.goldTreasureMat);
        bezelRing.position.set(bzX, 0.105, bzZ);
        bezelRing.lookAt(bzX * 2, 0.105, bzZ * 2);
        const ruby = new THREE.Mesh(new THREE.SphereGeometry(0.031, 16, 14), mats.rubyGemMat);
        ruby.position.set(bzX * 1.03, 0.105, bzZ * 1.03);
        group.add(bezelRing, ruby);
      }

      return group;
    },

    // --- Tableware, Pedestals, Candlestick & Giant 5-Fingered Hand Builders ---

    createPorcelainPlate(mats, radius) {
      const r = radius || 1.12;
      const group = new THREE.Group();
      const pts = [
        new THREE.Vector2(0.005, 0.008),
        new THREE.Vector2(r * 0.62, 0.008),
        new THREE.Vector2(r * 0.66, 0.0),
        new THREE.Vector2(r * 0.72, 0.0),
        new THREE.Vector2(r * 0.84, 0.052),
        new THREE.Vector2(r * 1.00, 0.125),
        new THREE.Vector2(r * 0.97, 0.142),
        new THREE.Vector2(r * 0.74, 0.052),
        new THREE.Vector2(0.005, 0.045)
      ];
      const plate = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), mats.ceramicGlazeMat);
      plate.castShadow = true;
      plate.receiveShadow = true;
      group.add(plate);

      const goldRim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.982, 0.011, 12, 40), mats.goldTreasureMat);
      goldRim.rotation.x = Math.PI / 2;
      goldRim.position.y = 0.136;
      group.add(goldRim);

      if (mats.silverCutleryMat) {
        const spoonGroup = new THREE.Group();
        const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), mats.silverCutleryMat);
        bowl.scale.set(1.35, 0.28, 0.88);
        const neckCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.12, 0.0, 0),
          new THREE.Vector3(0.32, 0.035, 0),
          new THREE.Vector3(0.58, 0.055, 0)
        ]);
        const handle = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 18, 0.024, 12, false), mats.silverCutleryMat);
        bowl.castShadow = handle.castShadow = true;
        spoonGroup.add(bowl, handle);
        spoonGroup.position.set(0.36, 0.062, 0.34);
        spoonGroup.rotation.y = -0.58;
        group.add(spoonGroup);
      }

      if (mats.honeyBiscuitMat) {
        const crescent = new THREE.Mesh(
          new THREE.TorusGeometry(0.15, 0.058, 16, 22, Math.PI * 1.15),
          mats.honeyBiscuitMat
        );
        crescent.rotation.x = Math.PI / 2;
        crescent.rotation.z = 0.8;
        crescent.position.set(-0.42, 0.088, -0.28);
        crescent.castShadow = true;
        group.add(crescent);
      }

      return group;
    },

    createWoodenCuttingBoard(mats) {
      const group = new THREE.Group();
      const boardShape = new THREE.Shape();
      boardShape.moveTo(-0.56, -0.40);
      boardShape.lineTo(0.46, -0.40);
      boardShape.quadraticCurveTo(0.56, -0.40, 0.56, -0.28);
      boardShape.lineTo(0.56, -0.09);
      boardShape.lineTo(0.84, -0.08);
      boardShape.quadraticCurveTo(0.94, 0.0, 0.84, 0.08);
      boardShape.lineTo(0.56, 0.09);
      boardShape.lineTo(0.56, 0.28);
      boardShape.quadraticCurveTo(0.56, 0.40, 0.46, 0.40);
      boardShape.lineTo(-0.56, 0.40);
      boardShape.quadraticCurveTo(-0.66, 0.40, -0.66, 0.28);
      boardShape.lineTo(-0.66, -0.28);
      boardShape.quadraticCurveTo(-0.66, -0.40, -0.56, -0.40);

      const hangHole = new THREE.Path();
      hangHole.absarc(0.79, 0.0, 0.036, 0, Math.PI * 2, true);
      boardShape.holes.push(hangHole);

      const geom = new THREE.ExtrudeGeometry(boardShape, {
        depth: 0.033,
        bevelEnabled: true,
        bevelSegments: 3,
        bevelSize: 0.008,
        bevelThickness: 0.006,
        curveSegments: 18
      });
      geom.rotateX(Math.PI / 2);
      geom.translate(0, 0.039, 0);
      applyBoxUVs(geom, 1.45);
      const board = new THREE.Mesh(geom, mats.oakFurnitureMat);
      board.castShadow = true;
      board.receiveShadow = true;
      group.add(board);

      const knife = new THREE.Group();
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.028, 0.24, 16), mats.darkTimberMat);
      grip.rotation.z = Math.PI / 2;
      grip.position.x = 0.16;
      const bladeGeom = createRoundedBoxGeometry(0.26, 0.012, 0.085, 0.005, 3);
      const blade = new THREE.Mesh(bladeGeom, mats.silverCutleryMat || mats.brassAccentMat);
      blade.position.set(-0.08, 0, 0.015);
      grip.castShadow = blade.castShadow = true;
      knife.add(grip, blade);
      knife.position.set(0.08, 0.072, 0.28);
      knife.rotation.y = 0.22;
      group.add(knife);

      return group;
    },

    createScallopedSaucer(mats, radius) {
      const r = radius || 0.56;
      const group = new THREE.Group();
      const pts = [
        new THREE.Vector2(0.005, 0.004),
        new THREE.Vector2(r * 0.62, 0.0),
        new THREE.Vector2(r * 1.00, 0.078),
        new THREE.Vector2(r * 0.95, 0.092),
        new THREE.Vector2(r * 0.66, 0.036),
        new THREE.Vector2(0.005, 0.032)
      ];
      const geom = new THREE.LatheGeometry(pts, 40);
      const pos = geom.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const rad = Math.hypot(x, z);
        if (rad > r * 0.68) {
          const ang = Math.atan2(z, x);
          const petal = 1.0 + Math.cos(ang * 10.0) * 0.055;
          pos.setX(i, x * petal);
          pos.setZ(i, z * petal);
        }
      }
      geom.computeVertexNormals();
      const dish = new THREE.Mesh(geom, mats.ceramicGlazeMat);
      dish.castShadow = true;
      dish.receiveShadow = true;
      group.add(dish);
      return group;
    },

    createSlateCoaster(mats) {
      const group = new THREE.Group();
      const slate = new THREE.Mesh(createRoundedBoxGeometry(0.92, 0.022, 0.76, 0.010, 4), mats.carvedStoneMat || mats.castleFloorMat);
      slate.position.y = 0.011;
      slate.castShadow = true;
      slate.receiveShadow = true;
      const clothPad = new THREE.Mesh(createRoundedBoxGeometry(0.56, 0.008, 0.48, 0.004, 3), mats.pillowLinenMat);
      clothPad.position.set(0.08, 0.024, 0.05);
      clothPad.rotation.y = 0.28;
      clothPad.receiveShadow = true;
      group.add(slate, clothPad);
      return group;
    },

    createCrinkledWaxPaper(mats) {
      const geom = new THREE.PlaneGeometry(0.68, 0.62, 10, 10);
      geom.rotateX(-Math.PI / 2);
      const pos = geom.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const edge = Math.max(Math.abs(x) / 0.34, Math.abs(z) / 0.31);
        const curl = Math.pow(edge, 2.2) * 0.036 + Math.sin(x * 16.0 + z * 14.0) * 0.006;
        pos.setY(i, 0.010 + curl);
      }
      geom.computeVertexNormals();
      const paper = new THREE.Mesh(geom, mats.waxPaperMat || mats.pillowLinenMat);
      paper.receiveShadow = true;
      paper.castShadow = true;
      return paper;
    },

    createLeatherCoinPouch(mats) {
      const group = new THREE.Group();
      const pts = [
        new THREE.Vector2(0.005, 0.0),
        new THREE.Vector2(0.24, 0.02),
        new THREE.Vector2(0.32, 0.16),
        new THREE.Vector2(0.26, 0.34),
        new THREE.Vector2(0.15, 0.44),
        new THREE.Vector2(0.22, 0.54),
        new THREE.Vector2(0.19, 0.55),
        new THREE.Vector2(0.12, 0.44),
        new THREE.Vector2(0.005, 0.36)
      ];
      const pouchGeom = new THREE.LatheGeometry(pts, 28);
      const pPos = pouchGeom.attributes.position;
      for (let i = 0; i < pPos.count; i++) {
        const x = pPos.getX(i);
        const y = pPos.getY(i);
        const z = pPos.getZ(i);
        const ang = Math.atan2(z, x);
        const gather = 1.0 + Math.sin(ang * 8.0) * 0.08 * (y > 0.30 ? 1.4 : 0.4);
        pPos.setX(i, x * gather);
        pPos.setZ(i, z * gather * 0.84);
      }
      pouchGeom.computeVertexNormals();
      const pouch = new THREE.Mesh(pouchGeom, mats.leatherPouchMat || mats.darkTimberMat);
      pouch.rotation.z = -Math.PI * 0.43;
      pouch.rotation.y = -0.35;
      pouch.position.set(0, 0.21, 0);
      pouch.castShadow = true;
      pouch.receiveShadow = true;

      const cord = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.018, 12, 24), mats.brassAccentMat);
      cord.position.y = 0.44;
      cord.rotation.x = Math.PI / 2;
      pouch.add(cord);

      const peekCoin = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 22), mats.goldTreasureMat);
      peekCoin.position.set(0.24, 0.12, 0.08);
      peekCoin.rotation.set(0.3, 0.2, 0.5);
      peekCoin.castShadow = true;

      group.add(pouch, peekCoin);
      return group;
    },

    createVelvetRingBox(mats) {
      const group = new THREE.Group();
      const base = new THREE.Mesh(createRoundedBoxGeometry(0.62, 0.036, 0.56, 0.016, 4), mats.darkTimberMat);
      base.position.y = 0.018;
      base.castShadow = true;
      base.receiveShadow = true;

      const cushion = new THREE.Mesh(createRoundedBoxGeometry(0.50, 0.022, 0.44, 0.010, 4), mats.royalTapestryMat);
      cushion.position.y = 0.034;
      cushion.receiveShadow = true;

      const lid = new THREE.Mesh(createRoundedBoxGeometry(0.62, 0.034, 0.54, 0.016, 4), mats.darkTimberMat);
      lid.position.set(0, 0.24, -0.34);
      lid.rotation.x = -1.18;
      lid.castShadow = true;
      const lidLining = new THREE.Mesh(createRoundedBoxGeometry(0.48, 0.012, 0.42, 0.006, 3), mats.pillowLinenMat);
      lidLining.position.y = -0.016;
      lid.add(lidLining);

      group.add(base, cushion, lid);
      return group;
    },

    createBrassValetDish(mats) {
      const pts = [
        new THREE.Vector2(0.005, 0.004),
        new THREE.Vector2(0.42, 0.0),
        new THREE.Vector2(0.54, 0.062),
        new THREE.Vector2(0.51, 0.072),
        new THREE.Vector2(0.40, 0.020),
        new THREE.Vector2(0.005, 0.018)
      ];
      const dish = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), mats.brassAccentMat);
      dish.castShadow = true;
      dish.receiveShadow = true;
      return dish;
    },

    createCandleInBrassHolder(mats) {
      const group = new THREE.Group();

      const holderPts = [
        new THREE.Vector2(0.005, 0.005),
        new THREE.Vector2(0.52, 0.0),
        new THREE.Vector2(0.64, 0.11),
        new THREE.Vector2(0.60, 0.13),
        new THREE.Vector2(0.48, 0.035),
        new THREE.Vector2(0.20, 0.035),
        new THREE.Vector2(0.16, 0.14),
        new THREE.Vector2(0.22, 0.24),
        new THREE.Vector2(0.14, 0.34),
        new THREE.Vector2(0.32, 0.40),
        new THREE.Vector2(0.28, 0.43),
        new THREE.Vector2(0.20, 0.40),
        new THREE.Vector2(0.005, 0.39)
      ];
      const holder = new THREE.Mesh(new THREE.LatheGeometry(holderPts, 32), mats.brassAccentMat);
      holder.castShadow = true;
      holder.receiveShadow = true;
      group.add(holder);

      const fingerRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.028, 14, 24), mats.brassAccentMat);
      fingerRing.position.set(-0.66, 0.16, 0);
      fingerRing.castShadow = true;
      group.add(fingerRing);

      const waxMat = mats.candleWaxMat || mats.pillowLinenMat;
      const waxPts = [
        new THREE.Vector2(0.005, 0.40),
        new THREE.Vector2(0.21, 0.40),
        new THREE.Vector2(0.20, 0.92),
        new THREE.Vector2(0.185, 1.32),
        new THREE.Vector2(0.15, 1.34),
        new THREE.Vector2(0.06, 1.29),
        new THREE.Vector2(0.005, 1.28)
      ];
      const candle = new THREE.Mesh(new THREE.LatheGeometry(waxPts, 28), waxMat);
      candle.castShadow = true;
      candle.receiveShadow = true;
      group.add(candle);

      for (let d = 0; d < 4; d++) {
        const dAng = d * 1.55 + 0.4;
        const dLen = 0.24 + (d % 2) * 0.18;
        const dripCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(dAng) * 0.185, 1.31, Math.sin(dAng) * 0.185),
          new THREE.Vector3(Math.cos(dAng) * 0.205, 1.31 - dLen * 0.5, Math.sin(dAng) * 0.205),
          new THREE.Vector3(Math.cos(dAng) * 0.210, 1.31 - dLen, Math.sin(dAng) * 0.210)
        ]);
        const drip = new THREE.Mesh(new THREE.TubeGeometry(dripCurve, 12, 0.022, 10, false), waxMat);
        const dropBead = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), waxMat);
        dropBead.position.set(Math.cos(dAng) * 0.210, 1.31 - dLen, Math.sin(dAng) * 0.210);
        group.add(drip, dropBead);
      }

      const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.12, 10), mats.charcoalDoodleMat);
      wick.position.y = 1.34;
      group.add(wick);

      const flameGroup = new THREE.Group();
      flameGroup.position.set(0, 1.39, 0);

      const makeFlameGeom = (radius, height) => {
        const pts = [
          new THREE.Vector2(0.003, 0.0),
          new THREE.Vector2(radius * 0.85, height * 0.18),
          new THREE.Vector2(radius, height * 0.36),
          new THREE.Vector2(radius * 0.58, height * 0.68),
          new THREE.Vector2(0.003, height)
        ];
        return new THREE.LatheGeometry(pts, 20);
      };

      const outerFlame = new THREE.Mesh(
        makeFlameGeom(0.088, 0.32),
        new THREE.MeshBasicMaterial({
          color: 0xff9d3b,
          transparent: true,
          opacity: 0.86,
          depthWrite: false
        })
      );
      const innerCore = new THREE.Mesh(
        makeFlameGeom(0.046, 0.19),
        new THREE.MeshBasicMaterial({
          color: 0xfff7d6
        })
      );
      innerCore.position.y = 0.02;
      flameGroup.add(outerFlame, innerCore);
      group.add(flameGroup);

      return { root: group, flameGroup, flameWorldOffset: new THREE.Vector3(0, 1.52, 0) };
    },

    /**
     * Sculpted 5-Fingered Sleeping Giant Hand & Ruffled Nightshirt Cuff (v3 Continuous-Sleeve Ready)
     * Local origin (0, 0, 0) sits right under the resting palm.
     * Exposes `userData.wristSocket` and `userData.wristBackDir` so world.js weaves one seamless
     * 32-ring variable-radius CatmullRom sleeve directly from the Giant's shoulder into the wrist cuff
     * with ZERO broken elbow cylinder joints!
     */
    createGiantForearmAndHand(mats, sideDir) {
      const dir = sideDir < 0 ? -1 : 1;
      const thumbSide = -dir;
      const root = new THREE.Group();

      // 1. Gathered ruffled nightshirt cuff + brass cuff button + fleshy wrist transition
      const cuffGeom = new THREE.TorusGeometry(0.43, 0.105, 20, 40);
      const cPos = cuffGeom.attributes.position;
      for (let i = 0; i < cPos.count; i++) {
        const x = cPos.getX(i);
        const y = cPos.getY(i);
        const z = cPos.getZ(i);
        const ang = Math.atan2(y, x);
        const ruffle = 1.0 + Math.sin(ang * 13.0) * 0.082 + Math.cos(ang * 7.0) * 0.032;
        cPos.setXYZ(i, x * ruffle, y * ruffle * 0.80, z + Math.cos(ang * 13.0) * 0.024);
      }
      cuffGeom.computeVertexNormals();
      const cuff = new THREE.Mesh(cuffGeom, mats.giantShirtMat);
      cuff.position.set(0, 0.27, -0.34);
      cuff.rotation.x = 0.16;
      cuff.castShadow = true;
      cuff.receiveShadow = true;
      root.add(cuff);

      const cuffBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.035, 18), mats.brassAccentMat);
      cuffBtn.position.set(-thumbSide * 0.35, 0.41, -0.34);
      cuffBtn.rotation.z = thumbSide * 0.7;
      cuffBtn.castShadow = true;
      root.add(cuffBtn);

      const wristBridge = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 18), mats.giantSkinMat);
      wristBridge.scale.set(1.06, 0.66, 0.98);
      wristBridge.position.set(0, 0.23, -0.22);
      wristBridge.castShadow = true;
      root.add(wristBridge);

      // 2. Organically sculpted palm with dorsal knuckle arch, thumb thenar pad & flat resting underside
      const palmGeom = new THREE.SphereGeometry(0.50, 36, 26);
      const pPos = palmGeom.attributes.position;
      for (let i = 0; i < pPos.count; i++) {
        let x = pPos.getX(i);
        let y = pPos.getY(i);
        let z = pPos.getZ(i);

        const zNorm = z / 0.50;
        const widthFan = 0.96 + zNorm * 0.10;
        x *= widthFan;
        z *= 0.94;
        y *= 0.46;

        const dxThumb = x - thumbSide * 0.34;
        const dzThumb = z + 0.04;
        const thumbMound = Math.exp(-(dxThumb * dxThumb * 12.0 + dzThumb * dzThumb * 9.0));
        x += thumbSide * thumbMound * 0.08;
        y += thumbMound * 0.04;

        if (y > 0 && zNorm > 0.35) {
          y += Math.cos((x / 0.48) * Math.PI * 3.5) * 0.018 * (zNorm - 0.35);
        }

        y += 0.215;
        if (y < 0.015) {
          y = 0.015 + (y - 0.015) * 0.15;
        }
        pPos.setXYZ(i, x, y, z);
      }
      palmGeom.computeVertexNormals();
      const palm = new THREE.Mesh(palmGeom, mats.giantSkinMat);
      palm.position.set(0, 0, 0.06);
      palm.castShadow = true;
      palm.receiveShadow = true;
      root.add(palm);

      // 3. Four chubby 3-jointed sleeping fingers curving gently down to touch y = 0.0
      const fingerSpecs = [
        { slot: 0.72, len: 0.71, rad: 0.122, splay: 0.10, curl: 0.16 },
        { slot: 0.24, len: 0.79, rad: 0.128, splay: 0.02, curl: 0.14 },
        { slot: -0.25, len: 0.73, rad: 0.120, splay: -0.05, curl: 0.17 },
        { slot: -0.70, len: 0.58, rad: 0.104, splay: -0.15, curl: 0.21 }
      ];

      const buildDigit = (pts, baseRad, tipRad) => {
        const digitGroup = new THREE.Group();
        const curve = new THREE.CatmullRomCurve3(pts);
        const segs = 22;
        const radSegs = 18;
        const tubeGeom = new THREE.TubeGeometry(curve, segs, baseRad, radSegs, false);
        const dPos = tubeGeom.attributes.position;
        for (let i = 0; i < dPos.count; i++) {
          const ring = Math.floor(i / (radSegs + 1));
          const t = Math.min(1, ring / segs);
          const c = curve.getPointAt(t);
          const dx = dPos.getX(i) - c.x;
          const dy = dPos.getY(i) - c.y;
          const dz = dPos.getZ(i) - c.z;
          const knuckleSwell = 1.0 + 0.06 * Math.exp(-Math.pow((t - 0.42) * 8, 2)) + 0.04 * Math.exp(-Math.pow((t - 0.74) * 9, 2));
          const taper = ((1 - t) + t * (tipRad / baseRad)) * knuckleSwell;
          let py = c.y + dy * taper * 0.90;
          if (py < 0.006) py = 0.006;
          dPos.setXYZ(i, c.x + dx * taper, py, c.z + dz * taper);
        }
        tubeGeom.computeVertexNormals();
        const fingerMesh = new THREE.Mesh(tubeGeom, mats.giantSkinMat);
        fingerMesh.castShadow = true;
        fingerMesh.receiveShadow = true;
        digitGroup.add(fingerMesh);

        const tipPt = pts[pts.length - 1];
        const prevPt = pts[pts.length - 2];
        const tangent = new THREE.Vector3().subVectors(tipPt, prevPt).normalize();

        const tipCap = new THREE.Mesh(new THREE.SphereGeometry(tipRad * 0.98, 18, 14), mats.giantSkinMat);
        tipCap.scale.set(1.0, 0.88, 1.08);
        tipCap.position.copy(tipPt);
        tipCap.castShadow = true;
        digitGroup.add(tipCap);

        const nail = new THREE.Mesh(createRoundedBoxGeometry(tipRad * 1.25, tipRad * 0.22, tipRad * 1.20, tipRad * 0.08, 3), mats.giantCheekBlushMat || mats.giantSkinMat);
        nail.position.copy(tipPt).add(new THREE.Vector3(tangent.x * tipRad * 0.18, tipRad * 0.72, tangent.z * tipRad * 0.18));
        nail.rotation.x = 0.32;
        digitGroup.add(nail);

        return digitGroup;
      };

      fingerSpecs.forEach((fs) => {
        const kx = thumbSide * fs.slot * 0.48;
        const sx = thumbSide * fs.splay;
        const L = fs.len;
        const pts = [
          new THREE.Vector3(kx, 0.21, 0.38),
          new THREE.Vector3(kx + sx * 0.35, 0.23 - fs.curl * 0.15, 0.38 + L * 0.36),
          new THREE.Vector3(kx + sx * 0.75, 0.17 - fs.curl * 0.18, 0.38 + L * 0.70),
          new THREE.Vector3(kx + sx * 1.05, fs.rad * 0.86, 0.38 + L * 0.97)
        ];
        root.add(buildDigit(pts, fs.rad, fs.rad * 0.84));
      });

      // 4. Expressive 2-jointed chubby thumb
      const thumbPts = [
        new THREE.Vector3(thumbSide * 0.38, 0.19, 0.02),
        new THREE.Vector3(thumbSide * 0.56, 0.17, 0.25),
        new THREE.Vector3(thumbSide * 0.55, 0.135, 0.50),
        new THREE.Vector3(thumbSide * 0.47, 0.112, 0.68)
      ];
      root.add(buildDigit(thumbPts, 0.145, 0.122));

      // 5. Subdivided surface-conformant Contact AO decals under palm & resting wrist/forearm
      const palmAO = createSurfaceContactShadow(0.68, 0.82, 0.78, 0, 0, null, 0, 0.005);
      palmAO.position.set(thumbSide * 0.05, 0.005, 0.42);
      const forearmAO = createSurfaceContactShadow(0.56, 0.92, 0.64, 0, 0, null, 0, 0.005);
      forearmAO.position.set(dir * 0.10, 0.005, -0.92);
      root.add(palmAO, forearmAO);

      // 6. Wrist & Forearm Alignment Sockets for world.js Continuous 32-Ring Shoulder-to-Wrist Sleeve
      const wristSocket = new THREE.Object3D();
      wristSocket.position.set(0, 0.27, -0.34);
      const wristBackDir = new THREE.Object3D();
      wristBackDir.position.set(dir * 0.16, 0.40, -1.28);
      const elbowAnchor = new THREE.Object3D();
      elbowAnchor.position.set(dir * 0.36, 0.66, -2.35);
      root.add(wristSocket, wristBackDir, elbowAnchor);

      root.userData.sideDir = dir;
      root.userData.wristSocket = wristSocket;
      root.userData.wristBackDir = wristBackDir;
      root.userData.elbowAnchor = elbowAnchor;
      root.userData.palmAO = palmAO;
      root.userData.forearmAO = forearmAO;

      return root;
    },

    // Prank Tool builders
    createCharcoalCrayon(mats) {
      const group = new THREE.Group();
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.082, 0.54, 24), mats.charcoalDoodleMat);
      stick.rotation.z = Math.PI * 0.44;
      stick.position.y = 0.10;
      stick.castShadow = true;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.16, 24), mats.charcoalDoodleMat);
      tip.rotation.z = -Math.PI * 0.56;
      tip.position.set(0.32, 0.05, 0);
      tip.castShadow = true;
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.28, 24), mats.paperCrownMat);
      wrap.rotation.z = Math.PI * 0.44;
      wrap.position.y = 0.10;
      wrap.castShadow = true;
      group.add(stick, tip, wrap);
      return group;
    },

    createRibbonBow(mats, scale) {
      const s = scale || 1.0;
      const group = new THREE.Group();
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.088 * s, 24, 20), mats.ribbonClothMat);
      knot.scale.set(0.95, 0.85, 0.85);
      knot.position.y = 0.11 * s;
      knot.castShadow = true;

      const loopGeom = new THREE.TorusGeometry(0.135 * s, 0.052 * s, 20, 28);
      const leftLoop = new THREE.Mesh(loopGeom, mats.ribbonClothMat);
      leftLoop.scale.set(1.25, 0.78, 0.62);
      leftLoop.position.set(-0.175 * s, 0.125 * s, 0);
      leftLoop.rotation.z = 0.12;
      leftLoop.castShadow = true;

      const rightLoop = new THREE.Mesh(loopGeom, mats.ribbonClothMat);
      rightLoop.scale.set(1.25, 0.78, 0.62);
      rightLoop.position.set(0.175 * s, 0.125 * s, 0);
      rightLoop.rotation.z = -0.12;
      rightLoop.castShadow = true;

      [-1, 1].forEach((dir) => {
        const tailCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(dir * 0.04 * s, 0.09 * s, 0.01 * s),
          new THREE.Vector3(dir * 0.13 * s, 0.03 * s, 0.08 * s),
          new THREE.Vector3(dir * 0.22 * s, 0.02 * s, 0.18 * s)
        ]);
        const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.032 * s, 10, false), mats.ribbonClothMat);
        tail.scale.set(1.2, 0.45, 1.0);
        tail.castShadow = true;
        group.add(tail);
      });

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
      const quill = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.020, 14, false), mats.whiteFeatherMat);
      quill.castShadow = true;

      const plumeGeom = new THREE.SphereGeometry(0.22, 28, 22);
      const pPos = plumeGeom.attributes.position;
      for (let i = 0; i < pPos.count; i++) {
        const x = pPos.getX(i);
        const y = pPos.getY(i);
        const z = pPos.getZ(i);
        const taper = 0.65 + 0.55 * (1.0 - Math.abs(x) / 0.22);
        const notch = Math.sin(x * 36.0) * 0.012;
        pPos.setXYZ(i, x * 1.58, y * 0.18, (z * taper + notch) * 0.64);
      }
      plumeGeom.computeVertexNormals();
      const plume = new THREE.Mesh(plumeGeom, mats.whiteFeatherMat);
      plume.position.set(0.11, 0.20, 0.02);
      plume.rotation.z = 0.35;
      plume.castShadow = true;
      group.add(quill, plume);
      return group;
    },

    createPaperCrownProp(mats) {
      const group = new THREE.Group();
      const segs = 40;
      const rIn = 0.23;
      const rOut = 0.265;
      const pos = [];
      const uvs = [];
      const idx = [];
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const ang = u * Math.PI * 2;
        const saw = 1.0 - Math.abs(((u * 5.0) % 1) * 2.0 - 1.0);
        const topY = 0.11 + saw * 0.17;
        const flare = 1.0 + saw * 0.16;
        const c = Math.cos(ang);
        const s = Math.sin(ang);
        pos.push(c * rOut, 0.0, s * rOut, c * rOut * flare, topY, s * rOut * flare, c * rIn * flare, topY, s * rIn * flare, c * rIn, 0.0, s * rIn);
        uvs.push(u, 0, u, 1, u, 0.9, u, 0.1);
      }
      for (let i = 0; i < segs; i++) {
        const a = i * 4;
        const b = (i + 1) * 4;
        idx.push(a, b, a + 1, b, b + 1, a + 1, a + 1, b + 1, a + 2, b + 1, b + 2, a + 2, a + 2, b + 2, a + 3, b + 2, b + 3, a + 3);
      }
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geom.setIndex(idx);
      geom.computeVertexNormals();
      const crown = new THREE.Mesh(geom, mats.paperCrownMat);
      crown.castShadow = true;
      crown.receiveShadow = true;
      group.add(crown);
      return group;
    },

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
      leftRim.position.set(-0.42, 0, 0.02);
      const rightRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.036, 18, 32), mats.charcoalDoodleMat);
      rightRim.position.set(0.42, 0, 0.02);
      const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.28, 16), mats.charcoalDoodleMat);
      bridge.rotation.z = Math.PI / 2;
      group.add(leftRim, rightRim, bridge);
      return group;
    }
  };

  global.GeometryEnv = {
    RoomEnvironment,
    applyBoxUVs,
    createRoundedBoxGeometry,
    createContactShadow,
    createSurfaceContactShadow,
    updateSurfaceContactShadow,
    PropBuilders
  };
})(window);
