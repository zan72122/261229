/* ============================================================================
 * geometries_audio.js
 * - Extended BufferGeometry merger supporting position, normal, uv, vertex
 *   color (internal AO/shading), and aTintMask (per-part shader tinting)
 * - Strict counter-clockwise LatheGeometry profiles (bottom-center -> outer ->
 *   top-center so top normals always point +Y)
 * - 3 Distinct Neighbor House Variants + Grand Hero House with recessed 3D
 *   alcove sliding doors, noren curtains, 3D projecting lattice windows on all
 *   non-entrance faces, flower boxes, back service details, and large chimneys
 * - 3 Tree Species (broadleaf zelkova, 4-tier Japanese pine, garden shrubs),
 *   dedicated mortise-and-rail perimeter wooden fences + arched drum bridge,
 *   stage raised cobblestone roadbed (+0.042m) + 3D stone curbs + 3D grass tufts
 * - 3-head-tall Japanese villager & bamboo-basket carrier (~850 tris)
 * - 160x160m continuous terrain + 14 distant houses + 36 cedars + 2-tier
 *   Satoyama mountain rings + 135m sky dome with 3D spring clouds
 * - Calibrated PMREM RoomEnvironment & Procedural WebAudio SFX Engine
 * ============================================================================ */
(function (global) {
  'use strict';

  // Atlas UV sub-rectangles (with 8px inner padding on 1024x1024 atlases)
  const UV_ARCH = {
    PLASTER: [0.008, 0.628, 0.492, 0.992],
    FOUNDATION: [0.008, 0.508, 0.492, 0.612],
    TIMBER: [0.508, 0.508, 0.625, 0.992],
    DOOR: [0.640, 0.510, 0.820, 0.990],
    NOREN_INDIGO: [0.836, 0.758, 0.992, 0.992],
    NOREN_MADDER: [0.836, 0.508, 0.992, 0.742],
    ROOF: [0.010, 0.010, 0.490, 0.490],
    SHOJI: [0.510, 0.010, 0.740, 0.490],
    CHIMNEY: [0.758, 0.010, 0.990, 0.490]
  };

  const UV_TREE = {
    BARK: [0.012, 0.012, 0.988, 0.488],
    FOLIAGE: [0.012, 0.512, 0.988, 0.988]
  };

  const UV_VILLAGER = {
    FACE: [0.020, 0.520, 0.480, 0.980],
    SKIN_PATCH: [0.040, 0.820, 0.160, 0.940],
    KIMONO: [0.516, 0.516, 0.984, 0.984],
    HAIR: [0.012, 0.012, 0.238, 0.488],
    BASKET: [0.262, 0.012, 0.488, 0.488],
    OBI: [0.512, 0.262, 0.738, 0.488],
    COLLAR: [0.762, 0.262, 0.988, 0.488],
    TABI: [0.512, 0.012, 0.738, 0.238],
    GETA: [0.762, 0.012, 0.988, 0.238]
  };

  // Extended BufferGeometry merger preserving position, normal, uv, color, and aTintMask
  function mergeGeometries(geoms) {
    const valid = geoms.filter(Boolean);
    const nonIndexed = valid.map((g) => (g.index ? g.toNonIndexed() : g.clone()));
    let totalVerts = 0;
    nonIndexed.forEach((g) => {
      if (!g.attributes.normal) g.computeVertexNormals();
      totalVerts += g.attributes.position.count;
    });

    const posArr = new Float32Array(totalVerts * 3);
    const normArr = new Float32Array(totalVerts * 3);
    const uvArr = new Float32Array(totalVerts * 2);
    const colArr = new Float32Array(totalVerts * 3);
    const tintArr = new Float32Array(totalVerts);

    let offset = 0;
    nonIndexed.forEach((g) => {
      const pos = g.attributes.position;
      const norm = g.attributes.normal;
      const uv = g.attributes.uv;
      const col = g.attributes.color;
      const tint = g.attributes.aTintMask;
      const count = pos.count;

      posArr.set(pos.array, offset * 3);
      normArr.set(norm.array, offset * 3);

      if (uv) {
        uvArr.set(uv.array, offset * 2);
      }

      if (col) {
        colArr.set(col.array, offset * 3);
      } else {
        for (let i = 0; i < count * 3; i++) colArr[offset * 3 + i] = 1.0;
      }

      if (tint) {
        tintArr.set(tint.array, offset);
      }

      offset += count;
      g.dispose();
    });

    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    out.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    out.setAttribute('aTintMask', new THREE.BufferAttribute(tintArr, 1));
    return out;
  }

  function fractPos(v) {
    const f = v - Math.floor(v);
    return f < 0 ? f + 1 : f;
  }

  // Remap geometry UVs into [u0..u1, v0..v1] with optional sub-tiling
  function remapUVRect(geom, rect, tileU, tileV) {
    const uv = geom.attributes.uv;
    if (!uv || !rect) return geom;
    const [u0, v0, u1, v1] = rect;
    const du = u1 - u0;
    const dv = v1 - v0;
    const tu = tileU || 1;
    const tv = tileV || 1;

    for (let i = 0; i < uv.count; i++) {
      let u = uv.getX(i);
      let v = uv.getY(i);
      u = tu === 1 ? Math.max(0, Math.min(1, u)) : fractPos(u * tu);
      v = tv === 1 ? Math.max(0, Math.min(1, v)) : fractPos(v * tv);
      uv.setXY(i, u0 + u * du, v0 + v * dv);
    }
    return geom;
  }

  // Assign aTintMask and optional vertex color / shading function
  function decorateGeometry(geom, tintMask, colorOrFn) {
    const pos = geom.attributes.position;
    if (!geom.attributes.normal) geom.computeVertexNormals();
    const norm = geom.attributes.normal;
    const count = pos.count;

    const tintArr = new Float32Array(count);
    const colArr = new Float32Array(count * 3);
    const maskVal = tintMask || 0.0;

    for (let i = 0; i < count; i++) {
      tintArr[i] = maskVal;
      let r = 1.0, g = 1.0, b = 1.0;
      if (typeof colorOrFn === 'function') {
        const res = colorOrFn(
          pos.getX(i), pos.getY(i), pos.getZ(i),
          norm.getX(i), norm.getY(i), norm.getZ(i),
          i
        );
        if (typeof res === 'number') {
          r = g = b = res;
        } else if (res) {
          r = res[0]; g = res[1]; b = res[2];
        }
      } else if (typeof colorOrFn === 'number') {
        r = g = b = colorOrFn;
      } else if (Array.isArray(colorOrFn)) {
        r = colorOrFn[0]; g = colorOrFn[1]; b = colorOrFn[2];
      }
      colArr[i * 3] = r;
      colArr[i * 3 + 1] = g;
      colArr[i * 3 + 2] = b;
    }

    geom.setAttribute('aTintMask', new THREE.BufferAttribute(tintArr, 1));
    geom.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    return geom;
  }

  // Smooth true-3D RoundedBoxGeometry
  function createRoundedBoxGeometry(width, height, depth, radius, smoothness) {
    const seg = Math.max(2, smoothness || 3) * 2;
    const geom = new THREE.BoxGeometry(width, height, depth, seg, seg, seg);
    const pos = geom.attributes.position;
    const norm = geom.attributes.normal;

    const r = Math.min(radius, width * 0.48, height * 0.48, depth * 0.48);
    const hx = width * 0.5 - r;
    const hy = height * 0.5 - r;
    const hz = depth * 0.5 - r;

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
      const len = n.length();
      if (len > 1e-5) {
        n.divideScalar(len);
        v.copy(c).addScaledVector(n, r);
        pos.setXYZ(i, v.x, v.y, v.z);
        norm.setXYZ(i, n.x, n.y, n.z);
      }
    }
    geom.computeVertexNormals();
    return geom;
  }

  // Project roof UVs cleanly onto Hon-Gawara roof quadrant [0.01..0.49, 0.01..0.49]
  function applyKawaraRoofUVs(geom, width, height, depth, tileU, tileV) {
    const pos = geom.attributes.position;
    const norm = geom.attributes.normal;
    const uv = geom.attributes.uv || new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
    const [u0, v0, u1, v1] = UV_ARCH.ROOF;
    const du = u1 - u0;
    const dv = v1 - v0;
    const hw = Math.max(0.4, width * 0.5);
    const hd = Math.max(0.4, depth * 0.5);
    const tu = tileU || 2.2;
    const tv = tileV || 1.8;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const nx = Math.abs(norm.getX(i));
      const nz = Math.abs(norm.getZ(i));

      let rawU, rawV;
      if (nz > nx * 1.15) {
        // Front/back hip slope
        rawU = (x / width + 0.5) * tu;
        rawV = (Math.hypot(hd - Math.abs(z), Math.max(0, y)) / Math.hypot(hd, height)) * tv;
      } else {
        // Left/right main gable slope
        rawU = (z / depth + 0.5) * tu;
        rawV = (Math.hypot(hw - Math.abs(x), Math.max(0, y)) / Math.hypot(hw, height)) * tv;
      }
      uv.setXY(i, u0 + fractPos(rawU) * du, v0 + fractPos(rawV) * dv);
    }
    geom.setAttribute('uv', uv);
    return geom;
  }

  // Beveled Japanese Gable Roof (curved eave flare + timber bargeboard under-trim + ridge tiles)
  function createGableRoofParts(width, height, depth, bevelSize, steepStyle) {
    const hw = width * 0.5;
    const bev = bevelSize || 0.06;
    const shape = new THREE.Shape();
    const midFlare = steepStyle ? 0.52 : 0.44;
    shape.moveTo(-hw, 0);
    shape.quadraticCurveTo(-hw * 0.85, 0.07, -hw * 0.48, height * midFlare);
    shape.lineTo(0, height);
    shape.lineTo(hw * 0.48, height * midFlare);
    shape.quadraticCurveTo(hw * 0.85, 0.07, hw, 0);
    shape.lineTo(hw * 0.93, -0.10);
    shape.lineTo(0, height - 0.16);
    shape.lineTo(-hw * 0.93, -0.10);
    shape.closePath();

    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: depth - bev * 2,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: bev,
      bevelThickness: bev,
      curveSegments: 10
    });
    extrude.translate(0, 0, -(depth - bev * 2) * 0.5);
    applyKawaraRoofUVs(extrude, width, height, depth, 2.2, 1.8);
    decorateGeometry(extrude, 2.0, (x, y) => (y < 0.02 ? 0.62 : 1.0));

    // Main ridge pole (大棟) + Onigawara end finials (鬼瓦)
    const ridgeLen = depth + bev * 1.1;
    const ridge = new THREE.CylinderGeometry(0.11, 0.125, ridgeLen, 16, 1);
    ridge.rotateX(Math.PI * 0.5);
    ridge.translate(0, height + 0.03, 0);
    applyKawaraRoofUVs(ridge, width, height, depth, 2.0, 1.0);
    decorateGeometry(ridge, 2.0, 1.04);

    const parts = [extrude, ridge];
    [-1, 1].forEach((sz) => {
      const oni = createRoundedBoxGeometry(0.24, 0.26, 0.12, 0.04, 2);
      oni.translate(0, height + 0.08, sz * (ridgeLen * 0.5 - 0.02));
      applyKawaraRoofUVs(oni, 0.3, 0.3, 0.3, 1, 1);
      decorateGeometry(oni, 2.0, 0.92);
      parts.push(oni);
    });

    return parts;
  }

  // 4-Sloped Hip / Irimoya Roof (四方流れ寄棟屋根 + 短い大棟 + 鬼瓦) for Variant 1
  function createHipRoofParts(width, height, depth) {
    const hw = width * 0.5;
    const hd = depth * 0.5;
    const ridgeHalfZ = Math.max(0.32, hd * 0.34);
    const eaveDrop = -0.06;

    // Build 4 sloped outer faces + under-eave soffit closure
    const positions = [];
    const pushTri = (a, b, c) => {
      positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    };
    const pushQuad = (a, b, c, d) => {
      pushTri(a, b, c);
      pushTri(a, c, d);
    };

    const pNW = [-hw, 0, -hd];
    const pNE = [hw, 0, -hd];
    const pSE = [hw, 0, hd];
    const pSW = [-hw, 0, hd];
    const rN = [0, height, -ridgeHalfZ];
    const rS = [0, height, ridgeHalfZ];

    // Add gentle mid-slope curve via 2-band subdivision
    const midY = height * 0.44;
    const mNW = [-hw * 0.54, midY, -hd * 0.54 - ridgeHalfZ * 0.46];
    const mNE = [hw * 0.54, midY, -hd * 0.54 - ridgeHalfZ * 0.46];
    const mSE = [hw * 0.54, midY, hd * 0.54 + ridgeHalfZ * 0.46];
    const mSW = [-hw * 0.54, midY, hd * 0.54 + ridgeHalfZ * 0.46];

    // West slope (-X)
    pushQuad(pNW, pSW, mSW, mNW);
    pushQuad(mNW, mSW, rS, rN);
    // East slope (+X)
    pushQuad(pSE, pNE, mNE, mSE);
    pushQuad(mSE, mNE, rN, rS);
    // South slope (+Z)
    pushQuad(pSW, pSE, mSE, mSW);
    pushTri(mSW, mSE, rS);
    // North slope (-Z)
    pushQuad(pNE, pNW, mNW, mNE);
    pushTri(mNE, mNW, rN);

    // Eave thickness skirt & underside soffit
    const bNW = [-hw * 0.96, eaveDrop, -hd * 0.96];
    const bNE = [hw * 0.96, eaveDrop, -hd * 0.96];
    const bSE = [hw * 0.96, eaveDrop, hd * 0.96];
    const bSW = [-hw * 0.96, eaveDrop, hd * 0.96];
    pushQuad(bNW, bSW, pSW, pNW);
    pushQuad(bSW, bSE, pSE, pSW);
    pushQuad(bSE, bNE, pNE, pSE);
    pushQuad(bNE, bNW, pNW, pNE);
    pushQuad(bNW, bNE, bSE, bSW);

    const slopeGeom = new THREE.BufferGeometry();
    slopeGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    slopeGeom.computeVertexNormals();
    applyKawaraRoofUVs(slopeGeom, width, height, depth, 2.3, 1.8);
    decorateGeometry(slopeGeom, 2.0, (x, y) => (y < 0.0 ? 0.58 : 1.0));

    // Top main ridge & 4 hip ridges (隅棟)
    const ridgeLen = ridgeHalfZ * 2 + 0.16;
    const topRidge = new THREE.CylinderGeometry(0.11, 0.12, ridgeLen, 16, 1);
    topRidge.rotateX(Math.PI * 0.5);
    topRidge.translate(0, height + 0.02, 0);
    applyKawaraRoofUVs(topRidge, width, height, depth, 1.5, 1.0);
    decorateGeometry(topRidge, 2.0, 1.04);

    const parts = [slopeGeom, topRidge];
    [-1, 1].forEach((sz) => {
      const oni = createRoundedBoxGeometry(0.22, 0.24, 0.12, 0.04, 2);
      oni.translate(0, height + 0.07, sz * (ridgeHalfZ + 0.04));
      applyKawaraRoofUVs(oni, 0.3, 0.3, 0.3, 1, 1);
      decorateGeometry(oni, 2.0, 0.92);
      parts.push(oni);
    });

    return parts;
  }

  // Helper: 3D Projecting Lattice Window + Wooden Hood + Planter/Shutter Box
  // Placed at local center (0, 0, 0) facing +Z, then rotated/translated onto wall face
  function createProjectingWindowAssembly(winW, winH, withPlanter, bayDepth) {
    const parts = [];
    const proj = bayDepth || 0.085;

    // Protruding timber casing
    const casing = createRoundedBoxGeometry(winW + 0.10, winH + 0.10, proj, 0.02, 2);
    casing.translate(0, 0, proj * 0.5);
    remapUVRect(casing, UV_ARCH.TIMBER);
    decorateGeometry(casing, 0.0, 0.92);
    parts.push(casing);

    // Warm interior-lit washi shoji panel
    const shoji = new THREE.BoxGeometry(winW - 0.04, winH - 0.04, 0.025);
    shoji.translate(0, 0, proj - 0.02);
    remapUVRect(shoji, UV_ARCH.SHOJI);
    decorateGeometry(shoji, 0.0, 1.0);
    parts.push(shoji);

    // 3 physical 3D vertical wooden lattice bars (縦格子桟3本)
    for (let b = -1; b <= 1; b++) {
      const bar = new THREE.BoxGeometry(0.032, winH - 0.02, 0.032);
      bar.translate(b * (winW * 0.25), 0, proj + 0.012);
      remapUVRect(bar, UV_ARCH.TIMBER);
      decorateGeometry(bar, 0.0, 0.86);
      parts.push(bar);
    }

    // Sloped wooden window hood (小庇)
    const hood = createRoundedBoxGeometry(winW + 0.24, 0.055, proj + 0.16, 0.015, 2);
    hood.rotateX(0.22);
    hood.translate(0, winH * 0.5 + 0.08, (proj + 0.12) * 0.5);
    remapUVRect(hood, UV_ARCH.TIMBER);
    decorateGeometry(hood, 0.0, 0.94);
    parts.push(hood);

    if (withPlanter) {
      // Wooden flower box + lush green & blossom cushions below sill
      const box = createRoundedBoxGeometry(winW + 0.06, 0.14, 0.16, 0.025, 2);
      box.translate(0, -winH * 0.5 - 0.10, 0.08);
      remapUVRect(box, UV_ARCH.TIMBER);
      decorateGeometry(box, 0.0, 0.85);
      parts.push(box);

      for (let f = -1; f <= 1; f++) {
        const bush = new THREE.IcosahedronGeometry(0.085, 1);
        bush.scale(1.15, 0.75, 0.95);
        bush.translate(f * (winW * 0.26), -winH * 0.5 - 0.01, 0.09);
        remapUVRect(bush, UV_ARCH.PLASTER);
        // Bake spring leaf green / coral flower tint directly into vertex color (untinted mask 0)
        const col = f === 0 ? [0.76, 0.42, 0.38] : [0.34, 0.52, 0.26];
        decorateGeometry(bush, 0.0, col);
        parts.push(bush);
      }
    } else {
      // Wooden rain-shutter box (雨戸袋) attached to right side of window
      const tobukuro = createRoundedBoxGeometry(0.20, winH + 0.04, 0.09, 0.02, 2);
      tobukuro.translate(winW * 0.5 + 0.13, -0.01, 0.045);
      remapUVRect(tobukuro, UV_ARCH.TIMBER);
      decorateGeometry(tobukuro, 0.0, 0.88);
      parts.push(tobukuro);
    }

    return mergeGeometries(parts);
  }

  // Helper: Recessed Front Entrance Alcove + Lattice Sliding Door + Awning + Curved Noren + Porch
  function buildHouseFrontEntrance(parts, w, h, d, variant, isHero) {
    const hz = d * 0.5;
    const doorW = isHero ? 0.98 : 0.84;
    const doorH = isHero ? 1.32 : 1.18;
    const recess = 0.10; // Exact 0.10m recessed alcove

    // Main plaster wall core recessed 0.10m on +Z front face so alcove has true 3D depth!
    const fndH = variant === 2 ? 0.32 : isHero ? 0.28 : 0.22;
    const wallH = h - fndH;
    const wallBottom = fndH;

    // Stepped cut-stone foundation rooted down to y = -0.05m
    const fndTotalH = fndH + 0.05;
    const foundation = createRoundedBoxGeometry(w + 0.08, fndTotalH, d + 0.08, 0.035, 2);
    foundation.translate(0, fndH - fndTotalH * 0.5, 0);
    remapUVRect(foundation, UV_ARCH.FOUNDATION, 2, 1);
    decorateGeometry(foundation, 0.0, (x, y) => (y < 0.03 ? 0.72 : 1.0));
    parts.push(foundation);

    // Core plaster body (depth d - recess, shifted -recess*0.5 so back/sides are flush and front is at hz - recess)
    const coreWall = createRoundedBoxGeometry(w, wallH, d - recess, 0.05, 2);
    coreWall.translate(0, wallBottom + wallH * 0.5, -recess * 0.5);
    remapUVRect(coreWall, UV_ARCH.PLASTER);
    decorateGeometry(coreWall, 1.0, 1.0);
    parts.push(coreWall);

    // Front flanking left & right plaster piers + upper lintel panel (thickness = recess + 0.04)
    const pierW = (w - doorW) * 0.5;
    const pierD = recess + 0.04;
    const pierZ = hz - pierD * 0.5;
    [-1, 1].forEach((sx) => {
      const pier = createRoundedBoxGeometry(pierW, wallH, pierD, 0.035, 2);
      pier.translate(sx * (w * 0.5 - pierW * 0.5), wallBottom + wallH * 0.5, pierZ);
      remapUVRect(pier, UV_ARCH.PLASTER);
      decorateGeometry(pier, 1.0, 1.0);
      parts.push(pier);
    });

    const lintelH = Math.max(0.16, h - (fndH * 0.5 + doorH));
    const lintel = createRoundedBoxGeometry(doorW + 0.06, lintelH, pierD, 0.03, 2);
    lintel.translate(0, h - lintelH * 0.5, pierZ);
    remapUVRect(lintel, UV_ARCH.PLASTER);
    decorateGeometry(lintel, 1.0, 0.96);
    parts.push(lintel);

    // 4 Corner dark hinoki structural posts + top eave plate beam
    [
      [-w * 0.5 + 0.04, -hz + 0.04],
      [w * 0.5 - 0.04, -hz + 0.04],
      [-w * 0.5 + 0.04, hz - 0.04],
      [w * 0.5 - 0.04, hz - 0.04]
    ].forEach((cp) => {
      const post = new THREE.BoxGeometry(0.105, wallH + 0.04, 0.105);
      post.translate(cp[0], wallBottom + wallH * 0.5, cp[1]);
      remapUVRect(post, UV_ARCH.TIMBER);
      decorateGeometry(post, 0.0, 0.92);
      parts.push(post);
    });

    const eaveBeam = new THREE.BoxGeometry(w + 0.05, 0.09, d + 0.05);
    eaveBeam.translate(0, h - 0.045, 0);
    remapUVRect(eaveBeam, UV_ARCH.TIMBER);
    decorateGeometry(eaveBeam, 0.0, 0.88);
    parts.push(eaveBeam);

    // Recessed Lattice Sliding Door inside the 0.10m alcove (z = hz - 0.10)
    const doorBaseY = fndH * 0.55;
    const doorPanel = new THREE.BoxGeometry(doorW - 0.04, doorH, 0.04);
    doorPanel.translate(0, doorBaseY + doorH * 0.5, hz - recess + 0.01);
    remapUVRect(doorPanel, UV_ARCH.DOOR);
    decorateGeometry(doorPanel, 0.0, 0.96);
    parts.push(doorPanel);

    // Dark timber door jambs & threshold beam
    [-1, 1].forEach((sx) => {
      const jamb = new THREE.BoxGeometry(0.075, doorH + 0.06, recess + 0.05);
      jamb.translate(sx * (doorW * 0.5), doorBaseY + doorH * 0.5, hz - recess * 0.5);
      remapUVRect(jamb, UV_ARCH.TIMBER);
      decorateGeometry(jamb, 0.0, 0.86);
      parts.push(jamb);
    });
    const headBeam = new THREE.BoxGeometry(doorW + 0.16, 0.085, recess + 0.07);
    headBeam.translate(0, doorBaseY + doorH + 0.03, hz - recess * 0.5 + 0.01);
    remapUVRect(headBeam, UV_ARCH.TIMBER);
    decorateGeometry(headBeam, 0.0, 0.88);
    parts.push(headBeam);

    // Wooden engawa step + cut-stone Kutsunugi-ishi stepping stone rooted to y = -0.05m
    const engawaW = isHero ? w * 0.64 : w * 0.58;
    const engawa = createRoundedBoxGeometry(engawaW, 0.18, 0.44, 0.035, 2);
    engawa.translate(0, 0.09, hz + 0.19);
    remapUVRect(engawa, UV_ARCH.TIMBER);
    decorateGeometry(engawa, 0.0, 0.92);
    parts.push(engawa);

    const kutsu = createRoundedBoxGeometry(0.66, 0.16, 0.34, 0.04, 2);
    kutsu.translate(0, 0.03, hz + 0.50); // bottom at -0.05m!
    remapUVRect(kutsu, UV_ARCH.FOUNDATION);
    decorateGeometry(kutsu, 0.0, 0.95);
    parts.push(kutsu);

    // Front Entrance Awning (玄関庇, overhang 0.52m, kawara-tiled) or Hero Gable Porch Roof
    const awningW = variant === 0 ? w * 0.94 : doorW + 0.64;
    const awningY = doorBaseY + doorH + 0.13;
    if (isHero) {
      // Grand gable shikidai entrance porch roof + two timber porch pillars
      const pRoof = mergeGeometries(createGableRoofParts(1.62, 0.52, 0.78, 0.04, false));
      pRoof.translate(0, awningY + 0.04, hz + 0.34);
      parts.push(pRoof);

      [-0.64, 0.64].forEach((px) => {
        const pCol = new THREE.BoxGeometry(0.10, awningY + 0.04, 0.10);
        pCol.translate(px, (awningY + 0.04) * 0.5, hz + 0.58);
        remapUVRect(pCol, UV_ARCH.TIMBER);
        decorateGeometry(pCol, 0.0, 0.90);
        parts.push(pCol);
      });
    } else {
      const awning = createRoundedBoxGeometry(awningW, 0.075, 0.56, 0.02, 2);
      awning.rotateX(0.24);
      awning.translate(0, awningY, hz + 0.25);
      applyKawaraRoofUVs(awning, awningW, 0.25, 0.56, 1.6, 0.7);
      decorateGeometry(awning, 2.0, 0.96);
      parts.push(awning);
    }

    // 3D Slightly Curved Multi-Panel Noren Curtain hanging under the entrance awning
    const norenUV = (isHero || variant === 1) ? UV_ARCH_NOREN_SPLIT(true) : UV_ARCH_NOREN_SPLIT(false);
    const panelCount = 3;
    const totalNorenW = doorW * 0.92;
    const subW = (totalNorenW / panelCount) - 0.025;
    const norenH = 0.36;
    const norenTopY = awningY - 0.06;
    const norenZ = hz + 0.24;

    // Noren bamboo hanging rod
    const rod = new THREE.CylinderGeometry(0.016, 0.016, totalNorenW + 0.12, 8, 1);
    rod.rotateZ(Math.PI * 0.5);
    rod.translate(0, norenTopY, norenZ);
    remapUVRect(rod, UV_ARCH.TIMBER);
    decorateGeometry(rod, 0.0, 0.85);
    parts.push(rod);

    for (let pIdx = 0; pIdx < panelCount; pIdx++) {
      const px = ((pIdx + 0.5) / panelCount - 0.5) * totalNorenW;
      // Upper + lower half slightly angled for gentle cloth drape curve
      const upper = new THREE.BoxGeometry(subW, norenH * 0.52, 0.018);
      upper.rotateX(-0.08);
      upper.translate(px, norenTopY - norenH * 0.25, norenZ + 0.01);
      remapUVRect(upper, norenUV[pIdx]);
      decorateGeometry(upper, 0.0, 1.0);

      const lower = new THREE.BoxGeometry(subW, norenH * 0.52, 0.018);
      lower.rotateX(-0.18 - (pIdx % 2) * 0.05);
      lower.translate(px, norenTopY - norenH * 0.73, norenZ + 0.036);
      remapUVRect(lower, norenUV[pIdx]);
      decorateGeometry(lower, 0.0, 0.95);
      parts.push(upper, lower);
    }

    // Variant 2 hanging wooden Andon lantern beside doorway
    if (variant === 2) {
      const lanternFrame = createRoundedBoxGeometry(0.18, 0.26, 0.18, 0.02, 2);
      lanternFrame.translate(-doorW * 0.5 - 0.22, doorBaseY + doorH * 0.76, hz + 0.16);
      remapUVRect(lanternFrame, UV_ARCH.SHOJI);
      decorateGeometry(lanternFrame, 0.0, 1.05);
      const lanternCap = createRoundedBoxGeometry(0.24, 0.05, 0.24, 0.015, 2);
      lanternCap.translate(-doorW * 0.5 - 0.22, doorBaseY + doorH * 0.76 + 0.15, hz + 0.16);
      remapUVRect(lanternCap, UV_ARCH.TIMBER);
      decorateGeometry(lanternCap, 0.0, 0.86);
      parts.push(lanternFrame, lanternCap);
    }
  }

  function UV_ARCH_NOREN_SPLIT(isMadder) {
    const base = isMadder ? UV_ARCH.NOREN_MADDER : UV_ARCH.NOREN_INDIGO;
    const du = (base[2] - base[0]) / 3;
    return [
      [base[0], base[1], base[0] + du * 0.94, base[3]],
      [base[0] + du * 1.03, base[1], base[0] + du * 1.97, base[3]],
      [base[0] + du * 2.06, base[1], base[2], base[3]]
    ];
  }

  // Helper: Add 3D Projecting Windows to Left (-X), Right (+X), and Back (-Z) walls + Back Props
  function addSideAndBackDetails(parts, w, h, d, variant, isHero) {
    const hx = w * 0.5;
    const hz = d * 0.5;
    const winY = h * 0.56;

    // Left wall (-X) 3D lattice window
    const winL = createProjectingWindowAssembly(0.64, 0.58, variant !== 2, 0.085);
    winL.rotateY(-Math.PI * 0.5);
    winL.translate(-hx, winY, 0.06);
    parts.push(winL);

    // Right wall (+X) 3D lattice window (Variant 1 gets wide 0.85m x 0.24m projecting bay window!)
    const isBay = variant === 1;
    const winR = createProjectingWindowAssembly(
      isBay ? 0.85 : 0.64,
      isBay ? 0.64 : 0.58,
      true,
      isBay ? 0.24 : 0.085
    );
    winR.rotateY(Math.PI * 0.5);
    winR.translate(hx, winY, -0.05);
    parts.push(winR);

    // Back wall (-Z, visible directly from camera when house faces north rotY = PI!)
    const winB = createProjectingWindowAssembly(isHero ? 0.78 : 0.68, 0.60, true, 0.085);
    winB.rotateY(Math.PI);
    winB.translate(-w * 0.16, winY + 0.02, -hz);
    parts.push(winB);

    // Back wall companion architectural detail: back wicket door or stacked firewood & water jar
    if (variant === 1) {
      // Stacked split firewood under mini wood rack + glazed water jar (薪束・水瓶)
      const rack = createRoundedBoxGeometry(0.56, 0.44, 0.26, 0.03, 2);
      rack.translate(w * 0.26, 0.24, -hz - 0.13);
      remapUVRect(rack, UV_ARCH.TIMBER);
      decorateGeometry(rack, 0.0, 0.84);
      parts.push(rack);

      const jar = new THREE.CylinderGeometry(0.14, 0.11, 0.34, 14, 1);
      jar.translate(w * 0.26 + 0.40, 0.17, -hz - 0.16);
      remapUVRect(jar, UV_ARCH.CHIMNEY);
      decorateGeometry(jar, 0.0, 0.88);
      parts.push(jar);
    } else {
      // Charming wooden back service door (勝手口木戸) + small wooden hood
      const backDoor = createRoundedBoxGeometry(0.52, 0.96, 0.07, 0.02, 2);
      backDoor.translate(w * 0.25, 0.56, -hz - 0.02);
      remapUVRect(backDoor, UV_ARCH.DOOR);
      decorateGeometry(backDoor, 0.0, 0.92);

      const backHood = createRoundedBoxGeometry(0.68, 0.05, 0.22, 0.015, 2);
      backHood.rotateX(-0.22);
      backHood.translate(w * 0.25, 1.09, -hz - 0.10);
      remapUVRect(backHood, UV_ARCH.TIMBER);
      decorateGeometry(backHood, 0.0, 0.90);
      parts.push(backDoor, backHood);
    }
  }

  // Helper: Large Masonry/Brick Chimney with Double Stone Cap
  function addHouseChimney(parts, x, baseH, totalTopY, z, isRound) {
    const chH = totalTopY - baseH * 0.55;
    const chCenterY = totalTopY - chH * 0.5;

    if (isRound) {
      // Variant 1: Stout round stone-masonry chimney (radius 0.26m) + stone cap ring
      const shaft = new THREE.CylinderGeometry(0.23, 0.26, chH, 18, 1);
      shaft.translate(x, chCenterY, z);
      remapUVRect(shaft, UV_ARCH.CHIMNEY, 2, 2);
      decorateGeometry(shaft, 0.0, 0.96);

      const cap1 = new THREE.CylinderGeometry(0.30, 0.28, 0.08, 18, 1);
      cap1.translate(x, totalTopY + 0.02, z);
      remapUVRect(cap1, UV_ARCH.FOUNDATION);
      decorateGeometry(cap1, 0.0, 0.92);

      const flue = new THREE.CylinderGeometry(0.15, 0.15, 0.09, 14, 1);
      flue.translate(x, totalTopY + 0.05, z);
      remapUVRect(flue, UV_ARCH.TIMBER);
      decorateGeometry(flue, 0.0, 0.35);

      parts.push(shaft, cap1, flue);
    } else {
      // Variant 0 / 2 / Hero: Square brick/stone chimney (0.34 x 0.34m) + double stone cap (二重笠石)
      const shaft = createRoundedBoxGeometry(0.35, chH, 0.35, 0.035, 2);
      shaft.translate(x, chCenterY, z);
      remapUVRect(shaft, UV_ARCH.CHIMNEY, 1, 2);
      decorateGeometry(shaft, 0.0, 0.96);

      const capLower = createRoundedBoxGeometry(0.45, 0.065, 0.45, 0.02, 2);
      capLower.translate(x, totalTopY + 0.01, z);
      remapUVRect(capLower, UV_ARCH.FOUNDATION);
      decorateGeometry(capLower, 0.0, 0.94);

      const capUpper = createRoundedBoxGeometry(0.39, 0.055, 0.39, 0.018, 2);
      capUpper.translate(x, totalTopY + 0.07, z);
      remapUVRect(capUpper, UV_ARCH.FOUNDATION);
      decorateGeometry(capUpper, 0.0, 0.98);

      const flue = new THREE.BoxGeometry(0.20, 0.05, 0.20);
      flue.translate(x, totalTopY + 0.09, z);
      remapUVRect(flue, UV_ARCH.TIMBER);
      decorateGeometry(flue, 0.0, 0.30);

      parts.push(shaft, capLower, capUpper, flue);
    }
  }

  // Exact local chimney mouth coordinates for rising smoke streams
  const HOUSE_SMOKE_OFFSETS = [
    { x: 0.64, y: 2.94, z: -0.52 },  // Variant 0
    { x: -0.68, y: 2.86, z: -0.54 }, // Variant 1
    { x: 0.56, y: 3.18, z: -0.54 }   // Variant 2
  ];

  // Create Neighbor House Variant 0 (Machiya), 1 (Hip-roof Cottage), or 2 (Steep Kura Workshop)
  function createHouseVariantGeometry(variant) {
    const parts = [];
    if (variant === 0) {
      // Variant 0: Gable Machiya (wall 2.20 x 1.66 x 2.05m, roof 2.72 x 1.06 x 2.48m)
      const w = 2.20, h = 1.66, d = 2.05;
      buildHouseFrontEntrance(parts, w, h, d, 0, false);
      addSideAndBackDetails(parts, w, h, d, 0, false);
      const roofParts = createGableRoofParts(2.72, 1.06, 2.48, 0.07, false);
      roofParts.forEach((rp) => {
        rp.translate(0, h - 0.03, 0);
        parts.push(rp);
      });
      addHouseChimney(parts, 0.64, h, 2.86, -0.52, false);
    } else if (variant === 1) {
      // Variant 1: Hip-Roof Cottage (wall 2.46 x 1.50 x 2.18m, 4-sloped hip roof h=1.12m, bay window, round chimney)
      const w = 2.46, h = 1.50, d = 2.18;
      buildHouseFrontEntrance(parts, w, h, d, 1, false);
      addSideAndBackDetails(parts, w, h, d, 1, false);
      const roofParts = createHipRoofParts(2.96, 1.12, 2.68);
      roofParts.forEach((rp) => {
        rp.translate(0, h - 0.02, 0);
        parts.push(rp);
      });
      addHouseChimney(parts, -0.68, h, 2.78, -0.54, true);
    } else {
      // Variant 2: Kura / Steep Workshop (wall 2.02 x 1.86 x 2.12m, steep roof h=1.22m, tall stone base)
      const w = 2.02, h = 1.86, d = 2.12;
      buildHouseFrontEntrance(parts, w, h, d, 2, false);
      addSideAndBackDetails(parts, w, h, d, 2, false);
      const roofParts = createGableRoofParts(2.58, 1.22, 2.56, 0.09, true);
      roofParts.forEach((rp) => {
        rp.translate(0, h - 0.03, 0);
        parts.push(rp);
      });
      addHouseChimney(parts, 0.56, h, 3.10, -0.54, false);
    }
    return mergeGeometries(parts);
  }

  // Grand Hero House (single merged mesh: 2.70 x 1.92 x 2.45m + gable porch roof + bamboo harvest basket)
  function createHeroHouseGeometry() {
    const parts = [];
    const w = 2.70, h = 1.92, d = 2.45;
    buildHouseFrontEntrance(parts, w, h, d, 0, true);
    addSideAndBackDetails(parts, w, h, d, 0, true);

    const roofParts = createGableRoofParts(3.28, 1.24, 2.94, 0.09, false);
    roofParts.forEach((rp) => {
      rp.translate(0, h - 0.03, 0);
      parts.push(rp);
    });
    addHouseChimney(parts, -0.78, h, 3.18, -0.62, false);

    // Woven bamboo harvest basket beside Hero's front porch
    const basketPts = [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.24, 0.0),
      new THREE.Vector2(0.32, 0.22),
      new THREE.Vector2(0.35, 0.38),
      new THREE.Vector2(0.29, 0.38),
      new THREE.Vector2(0.25, 0.06),
      new THREE.Vector2(0.001, 0.06)
    ];
    const basket = new THREE.LatheGeometry(basketPts, 18);
    basket.translate(1.06, 0.0, d * 0.5 + 0.24);
    remapUVRect(basket, UV_ARCH.TIMBER);
    decorateGeometry(basket, 0.0, [1.25, 1.08, 0.78]);
    parts.push(basket);

    return mergeGeometries(parts);
  }

  // -------------------------------------------------------------------------
  // 3 Tree Species Geometries (Broadleaf Zelkova, 4-Tier Japanese Pine, Garden Shrub)
  // -------------------------------------------------------------------------
  function createOrganicLeafCluster(radius, squashY, seedOffset, cx, cy, cz, canopyCenterY) {
    const geom = new THREE.IcosahedronGeometry(radius, 2);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const n =
        Math.sin(x * 4.3 + seedOffset) * 0.45 +
        Math.cos(y * 5.1 + seedOffset * 1.7) * 0.35 +
        Math.sin(z * 4.7 - seedOffset * 0.9) * 0.35;
      const disp = 1.0 + n * 0.16; // +/- ~18% organic deformation
      pos.setXYZ(i, x * disp, y * disp * squashY, z * disp);
    }
    geom.translate(cx, cy, cz);
    geom.computeVertexNormals();
    remapUVRect(geom, UV_TREE.FOLIAGE);

    // Bake deep leaf underside & interior self-shadowing (down to 0.52)
    decorateGeometry(geom, 1.0, (vx, vy, vz, nx, ny) => {
      const heightFactor = Math.max(0, Math.min(1, (vy - (canopyCenterY - 0.55)) / 1.25));
      const upFactor = ny * 0.5 + 0.5;
      return 0.52 + 0.48 * (heightFactor * 0.55 + upFactor * 0.45);
    });
    return geom;
  }

  function createTaperedBranch(x0, y0, z0, x1, y1, z1, r0, r1, segs) {
    const dir = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0);
    const len = dir.length();
    const cyl = new THREE.CylinderGeometry(r1, r0, len, segs || 16, 2);
    cyl.translate(0, len * 0.5, 0);
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize()
    );
    cyl.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(quat));
    cyl.translate(x0, y0, z0);
    remapUVRect(cyl, UV_TREE.BARK);
    decorateGeometry(cyl, 0.0, (vx, vy) => (vy < 0.08 ? 0.72 : 0.96));
    return cyl;
  }

  function createTreeSpeciesGeometry(speciesIdx) {
    const parts = [];
    if (speciesIdx === 0) {
      // Species 0: Broadleaf Zelkova / Spring Maple (root flare r=0.34 at y=-0.04, 3 main boughs at y=1.25, 8 leaf clusters)
      parts.push(createTaperedBranch(0, -0.04, 0, 0.03, 0.65, -0.02, 0.23, 0.16, 16));
      parts.push(createTaperedBranch(0.03, 0.62, -0.02, 0.0, 1.28, 0.0, 0.16, 0.13, 16));

      // 3 Flared root buttresses (根張り, radius 0.34m from y=-0.04m)
      for (let r = 0; r < 3; r++) {
        const ang = (r / 3) * Math.PI * 2 + 0.35;
        parts.push(
          createTaperedBranch(
            Math.cos(ang) * 0.32, -0.04, Math.sin(ang) * 0.32,
            Math.cos(ang) * 0.06, 0.36, Math.sin(ang) * 0.06,
            0.09, 0.07, 10
          )
        );
      }

      // 3 Diverging primary boughs (angle 28..42 deg, 16 segments)
      const boughs = [
        [-0.58, 1.98, 0.34],
        [0.62, 2.06, 0.22],
        [-0.08, 2.12, -0.58]
      ];
      boughs.forEach((b) => {
        parts.push(createTaperedBranch(0, 1.22, 0, b[0], b[1], b[2], 0.11, 0.055, 16));
      });

      // 8 Organic flattened leaf-mass clusters (r = 0.36..0.62m, squashY = 0.68) with airy gaps & height steps
      const clusters = [
        [-0.66, 2.02, 0.38, 0.56, 1.1],
        [-0.32, 2.38, 0.18, 0.52, 2.4],
        [0.68, 2.08, 0.26, 0.58, 3.7],
        [0.34, 2.46, -0.10, 0.50, 5.1],
        [-0.10, 2.14, -0.64, 0.55, 6.3],
        [0.04, 2.66, 0.04, 0.60, 7.9],
        [-0.74, 1.72, -0.16, 0.40, 9.2],
        [0.54, 1.78, -0.44, 0.38, 10.6]
      ];
      clusters.forEach((c) => {
        parts.push(createOrganicLeafCluster(c[3], 0.68, c[4], c[0], c[1], c[2], 2.15));
      });
    } else if (speciesIdx === 1) {
      // Species 1: Tiered Japanese Pine / Cedar (sinuous trunk h=2.3m + 4 horizontal cloud foliage tiers)
      parts.push(createTaperedBranch(0, -0.04, 0, 0.08, 0.78, 0.04, 0.21, 0.145, 16));
      parts.push(createTaperedBranch(0.08, 0.74, 0.04, -0.06, 1.56, -0.03, 0.145, 0.105, 16));
      parts.push(createTaperedBranch(-0.06, 1.52, -0.03, 0.02, 2.30, 0.0, 0.105, 0.055, 14));

      for (let r = 0; r < 3; r++) {
        const ang = (r / 3) * Math.PI * 2 + 0.8;
        parts.push(
          createTaperedBranch(
            Math.cos(ang) * 0.30, -0.04, Math.sin(ang) * 0.30,
            Math.cos(ang) * 0.05, 0.30, Math.sin(ang) * 0.05,
            0.08, 0.06, 10
          )
        );
      }

      // Side branch arms supporting the tiers
      parts.push(createTaperedBranch(0.04, 0.92, 0.02, 0.56, 1.05, 0.18, 0.07, 0.035, 10));
      parts.push(createTaperedBranch(0.04, 0.95, 0.02, -0.52, 1.06, -0.24, 0.07, 0.035, 10));
      parts.push(createTaperedBranch(-0.04, 1.40, -0.02, -0.44, 1.52, 0.26, 0.06, 0.03, 10));
      parts.push(createTaperedBranch(-0.02, 1.82, 0.0, 0.34, 1.95, -0.18, 0.05, 0.025, 10));

      // 4 Horizontal umbrella/cloud foliage layers at y = 1.05, 1.52, 1.95, 2.32m
      const pinePads = [
        // Tier 1 (y = 1.05m)
        [0.54, 1.05, 0.18, 0.56, 0.42, 1.3],
        [-0.50, 1.06, -0.22, 0.54, 0.42, 2.7],
        [0.02, 1.10, 0.48, 0.48, 0.40, 3.9],
        // Tier 2 (y = 1.52m)
        [-0.42, 1.52, 0.24, 0.50, 0.42, 5.2],
        [0.38, 1.54, -0.26, 0.48, 0.42, 6.4],
        // Tier 3 (y = 1.95m)
        [0.26, 1.95, -0.12, 0.44, 0.44, 7.8],
        [-0.22, 1.97, -0.16, 0.40, 0.44, 9.1],
        // Tier 4 Crown (y = 2.32m)
        [0.02, 2.34, 0.0, 0.42, 0.48, 10.5]
      ];
      pinePads.forEach((p) => {
        parts.push(createOrganicLeafCluster(p[3], p[4], p[5], p[0], p[1], p[2], p[1]));
      });
    } else {
      // Species 2: Multi-Stem Garden Shrub / Flowering Bush (3 slender stems + 5 organic clusters, h ~ 1.15m)
      const stems = [
        [-0.24, 0.68, 0.14],
        [0.26, 0.74, 0.10],
        [-0.04, 0.80, -0.24]
      ];
      stems.forEach((s) => {
        parts.push(createTaperedBranch(0, -0.04, 0, s[0], s[1], s[2], 0.065, 0.032, 10));
      });

      const shrubClusters = [
        [-0.32, 0.68, 0.18, 0.36, 1.5],
        [0.34, 0.74, 0.14, 0.38, 3.1],
        [-0.06, 0.78, -0.30, 0.35, 4.8],
        [0.02, 0.98, 0.04, 0.40, 6.6],
        [0.16, 0.56, -0.18, 0.30, 8.2]
      ];
      shrubClusters.forEach((c) => {
        parts.push(createOrganicLeafCluster(c[3], 0.74, c[4], c[0], c[1], c[2], 0.75));
      });
    }
    return mergeGeometries(parts);
  }

  // -------------------------------------------------------------------------
  // Perimeter Mortise-and-Rail Wooden Fences + Arched Canal Drum Footbridge
  // -------------------------------------------------------------------------
  function createFenceAndBridgeGeometry() {
    const parts = [];
    const UV_WOOD = [0.02, 0.30, 0.98, 0.98];
    const UV_STONE = [0.04, 0.02, 0.96, 0.25];

    const addFenceRun = (x0, z0, x1, z1) => {
      const dx = x1 - x0;
      const dz = z1 - z0;
      const totalLen = Math.hypot(dx, dz);
      const yaw = Math.atan2(dx, dz); // +Z aligned along segment when rotated by yaw? Let's align +X along run
      const ang = Math.atan2(-dz, dx);
      const numSpans = Math.max(1, Math.round(totalLen / 1.8));
      const step = totalLen / numSpans;

      // Posts (height 0.78m, rooted at y = -0.04m) + base brace stones (控え石)
      for (let i = 0; i <= numSpans; i++) {
        const t = i / numSpans;
        const px = x0 + dx * t;
        const pz = z0 + dz * t;

        const post = createRoundedBoxGeometry(0.13, 0.82, 0.13, 0.03, 2);
        post.rotateY(ang);
        post.translate(px, 0.37, pz); // -0.04 .. +0.78m
        remapUVRect(post, UV_WOOD);
        decorateGeometry(post, 0.0, (vx, vy) => (vy < 0.08 ? 0.74 : 1.0));
        parts.push(post);

        const cap = createRoundedBoxGeometry(0.17, 0.05, 0.17, 0.02, 2);
        cap.rotateY(ang);
        cap.translate(px, 0.79, pz);
        remapUVRect(cap, UV_WOOD);
        decorateGeometry(cap, 0.0, 1.04);
        parts.push(cap);

        const brace = createRoundedBoxGeometry(0.24, 0.15, 0.26, 0.04, 2);
        brace.rotateY(ang);
        brace.translate(px, 0.035, pz); // -0.04 .. +0.11m
        remapUVRect(brace, UV_STONE);
        decorateGeometry(brace, 0.0, 0.92);
        parts.push(brace);
      }

      // Upper & lower horizontal through-rails (y = 0.28m and y = 0.58m, section 0.11m x 0.07m)
      [0.28, 0.58].forEach((ry) => {
        const rail = createRoundedBoxGeometry(totalLen + 0.06, 0.11, 0.07, 0.018, 2);
        rail.rotateY(ang);
        rail.translate((x0 + x1) * 0.5, ry, (z0 + z1) * 0.5);
        remapUVRect(rail, UV_WOOD, Math.max(1, Math.round(totalLen / 2.2)), 1);
        decorateGeometry(rail, 0.0, 0.95);
        parts.push(rail);
      });
      void step;
      void yaw;
    };

    // North perimeter wooden fences (replacing old vertical bare trunk posts at z = -10.2!)
    addFenceRun(-12.6, -10.2, -1.8, -10.2);
    addFenceRun(1.8, -10.2, 12.6, -10.2);

    // East & West partial compound fences framing the town yard
    addFenceRun(-12.9, -9.6, -12.9, -3.6);
    addFenceRun(-12.9, 3.6, -12.9, 9.0);
    addFenceRun(12.9, -9.6, 12.9, -3.6);
    addFenceRun(12.9, 3.6, 12.9, 9.0);

    // Arched Wooden Drum Bridge (太鼓橋: deck + stringers + railings + main posts) at x = 0, z = 9.95..12.85
    const zStart = 9.95;
    const zEnd = 12.85;
    const spanZ = zEnd - zStart;
    const bridgeW = 2.54;
    const archHeight = (z) => Math.sin( Math.max(0, Math.min(1, (z - zStart) / spanZ)) * Math.PI ) * 0.38;

    // Curved deck planks
    const nPlanks = 12;
    for (let i = 0; i < nPlanks; i++) {
      const t0 = i / nPlanks;
      const t1 = (i + 1) / nPlanks;
      const zm = zStart + (t0 + t1) * 0.5 * spanZ;
      const y0 = archHeight(zStart + t0 * spanZ);
      const y1 = archHeight(zStart + t1 * spanZ);
      const pitch = -Math.atan2(y1 - y0, spanZ / nPlanks);

      const plank = createRoundedBoxGeometry(bridgeW, 0.08, (spanZ / nPlanks) * 0.92, 0.02, 2);
      plank.rotateX(pitch);
      plank.translate(0, 0.14 + (y0 + y1) * 0.5, zm);
      remapUVRect(plank, UV_WOOD);
      decorateGeometry(plank, 0.0, 0.96);
      parts.push(plank);
    }

    // Side arched stringers, balusters, handrails (欄干), and 4 corner main posts (親柱)
    [-bridgeW * 0.5 + 0.08, bridgeW * 0.5 - 0.08].forEach((bx) => {
      const railSegs = 8;
      for (let s = 0; s < railSegs; s++) {
        const zA = zStart + (s / railSegs) * spanZ;
        const zB = zStart + ((s + 1) / railSegs) * spanZ;
        const yA = 0.14 + archHeight(zA);
        const yB = 0.14 + archHeight(zB);
        const segLen = Math.hypot(zB - zA, yB - yA);
        const pitch = -Math.atan2(yB - yA, zB - zA);

        // Stringer beam
        const stringer = new THREE.BoxGeometry(0.11, 0.12, segLen + 0.03);
        stringer.rotateX(pitch);
        stringer.translate(bx, (yA + yB) * 0.5 - 0.04, (zA + zB) * 0.5);
        remapUVRect(stringer, UV_WOOD);
        decorateGeometry(stringer, 0.0, 0.86);
        parts.push(stringer);

        // Upper & middle curved handrail
        [0.52, 0.28].forEach((rh, rIdx) => {
          const hRail = createRoundedBoxGeometry(0.08, rIdx === 0 ? 0.075 : 0.05, segLen + 0.04, 0.02, 2);
          hRail.rotateX(pitch);
          hRail.translate(bx, (yA + yB) * 0.5 + rh, (zA + zB) * 0.5);
          remapUVRect(hRail, UV_WOOD);
          decorateGeometry(hRail, 0.0, rIdx === 0 ? 1.04 : 0.94);
          parts.push(hRail);
        });

        if (s > 0) {
          const bal = new THREE.BoxGeometry(0.065, 0.52, 0.065);
          bal.translate(bx, yA + 0.26, zA);
          remapUVRect(bal, UV_WOOD);
          decorateGeometry(bal, 0.0, 0.92);
          parts.push(bal);
        }
      }

      // Corner Oyabashira main posts at z = 10.12 and z = 12.68 (brass giboshi finials sit atop these!)
      [10.12, 12.68].forEach((pz) => {
        const py = 0.14 + archHeight(pz);
        const oya = createRoundedBoxGeometry(0.15, 0.76, 0.15, 0.03, 2);
        oya.translate(bx, py + 0.30, pz);
        remapUVRect(oya, UV_WOOD);
        decorateGeometry(oya, 0.0, 0.98);
        parts.push(oya);
      });
    });

    return mergeGeometries(parts);
  }

  // -------------------------------------------------------------------------
  // Stage Raised Cobblestone Roadbed (+0.042m), 3D Curbs, Canal Walls & Stepping Stones
  // -------------------------------------------------------------------------
  function signedDistanceToRoads(wx, wz, roads) {
    let minSdf = 1e6;
    for (let i = 0; i < roads.length; i++) {
      const r = roads[i];
      const vx = r.x2 - r.x1;
      const vz = r.z2 - r.z1;
      const lenSq = vx * vx + vz * vz || 1e-6;
      const t = Math.max(0, Math.min(1, ((wx - r.x1) * vx + (wz - r.z1) * vz) / lenSq));
      const px = r.x1 + vx * t;
      const pz = r.z1 + vz * t;
      const d = Math.hypot(wx - px, wz - pz) - r.w * 0.5;
      if (d < minSdf) minSdf = d;
    }
    return minSdf;
  }

  function createStageMasonryGeometry(stageDef, hero, houses) {
    const parts = [];
    const roads = stageDef.roads || [];
    const UV_COBBLE = [0.0, 0.53, 1.0, 0.97];
    const UV_ASHLAR = [0.02, 0.03, 0.98, 0.47];

    // 1. Seamless manifold +0.042m raised cobblestone roadbed slab with 0.12m sloped chamfer
    const minX = -12.6, maxX = 12.6, minZ = -9.8, maxZ = 9.7;
    const cell = 0.24;
    const nx = Math.round((maxX - minX) / cell);
    const nz = Math.round((maxZ - minZ) / cell);
    const sdfGrid = new Float32Array((nx + 1) * (nz + 1));
    const yGrid = new Float32Array((nx + 1) * (nz + 1));

    const chamfer = 0.12;
    for (let j = 0; j <= nz; j++) {
      const wz = minZ + j * cell;
      for (let i = 0; i <= nx; i++) {
        const wx = minX + i * cell;
        const sdf = signedDistanceToRoads(wx, wz, roads);
        const k = j * (nx + 1) + i;
        sdfGrid[k] = sdf;
        if (sdf <= 0) {
          yGrid[k] = 0.042;
        } else if (sdf < chamfer) {
          const t = sdf / chamfer;
          yGrid[k] = 0.042 * (1 - t) - 0.035 * t;
        } else {
          yGrid[k] = -0.04;
        }
      }
    }

    const slabPos = [];
    const slabUV = [];
    const mapCobbleUV = (wx, wz) => [
      fractPos(wx * 0.28),
      UV_COBBLE[1] + fractPos(wz * 0.28) * (UV_COBBLE[3] - UV_COBBLE[1])
    ];

    for (let j = 0; j < nz; j++) {
      const z0 = minZ + j * cell;
      const z1 = z0 + cell;
      for (let i = 0; i < nx; i++) {
        const k00 = j * (nx + 1) + i;
        const k10 = k00 + 1;
        const k01 = k00 + (nx + 1);
        const k11 = k01 + 1;

        if (
          sdfGrid[k00] > chamfer + 0.06 &&
          sdfGrid[k10] > chamfer + 0.06 &&
          sdfGrid[k01] > chamfer + 0.06 &&
          sdfGrid[k11] > chamfer + 0.06
        ) {
          continue;
        }

        const x0 = minX + i * cell;
        const x1 = x0 + cell;
        const y00 = yGrid[k00], y10 = yGrid[k10], y01 = yGrid[k01], y11 = yGrid[k11];
        const uv00 = mapCobbleUV(x0, z0);
        const uv10 = mapCobbleUV(x1, z0);
        const uv01 = mapCobbleUV(x0, z1);
        const uv11 = mapCobbleUV(x1, z1);

        // Tri 1: (00, 01, 11), Tri 2: (00, 11, 10) for +Y counter-clockwise upward normal
        slabPos.push(
          x0, y00, z0, x0, y01, z1, x1, y11, z1,
          x0, y00, z0, x1, y11, z1, x1, y10, z0
        );
        slabUV.push(
          uv00[0], uv00[1], uv01[0], uv01[1], uv11[0], uv11[1],
          uv00[0], uv00[1], uv11[0], uv11[1], uv10[0], uv10[1]
        );
      }
    }

    if (slabPos.length > 0) {
      const slabGeom = new THREE.BufferGeometry();
      slabGeom.setAttribute('position', new THREE.Float32BufferAttribute(slabPos, 3));
      slabGeom.setAttribute('uv', new THREE.Float32BufferAttribute(slabUV, 2));
      slabGeom.computeVertexNormals();
      decorateGeometry(slabGeom, 0.0, (vx, vy) => (vy < 0.015 ? 0.72 : 1.0));
      parts.push(slabGeom);
    }

    // 2. 3D Rounded Cut-Stone Road Curbs (0.78m x 0.18m x 0.085m exposed, rooted to y=-0.04m)
    const curbProto = createRoundedBoxGeometry(0.78, 0.125, 0.18, 0.038, 2);
    remapUVRect(curbProto, UV_ASHLAR);
    let seed = 17 + stageDef.id * 53;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const isInsideBuildingOrPorch = (cx, cz) => {
      if (hero) {
        if (Math.abs(cx - hero.x) < 1.65 && Math.abs(cz - hero.z) < 1.55) return true;
        if (Math.hypot(cx - hero.porchX, cz - hero.porchZ) < 0.95) return true;
      }
      if (houses) {
        for (let h = 0; h < houses.length; h++) {
          const hs = houses[h];
          if (Math.abs(cx - hs.x) < 1.45 && Math.abs(cz - hs.z) < 1.38) return true;
          if (Math.hypot(cx - hs.porchX, cz - hs.porchZ) < 0.85) return true;
        }
      }
      return false;
    };

    roads.forEach((rd, rIdx) => {
      const dx = rd.x2 - rd.x1;
      const dz = rd.z2 - rd.z1;
      const len = Math.hypot(dx, dz) || 1;
      const ux = dx / len;
      const uz = dz / len;
      const nxPerp = -uz;
      const nzPerp = ux;
      const yaw = Math.atan2(-dz, dx);

      [-1, 1].forEach((side) => {
        const edgeDist = rd.w * 0.5 + 0.06;
        for (let t = 0.42; t <= len - 0.42; t += 0.84) {
          const cx = rd.x1 + ux * t + nxPerp * side * edgeDist;
          const cz = rd.z1 + uz * t + nzPerp * side * edgeDist;
          if (Math.abs(cx) > 12.5 || cz < -9.9 || cz > 9.6) continue;

          // Automatically exclude intersection openings with any other road
          let inCrossroad = false;
          for (let o = 0; o < roads.length; o++) {
            if (o === rIdx) continue;
            const otherSdf = signedDistanceToRoads(cx, cz, [roads[o]]);
            if (otherSdf < 0.22) {
              inCrossroad = true;
              break;
            }
          }
          if (inCrossroad || isInsideBuildingOrPorch(cx, cz)) continue;

          const curb = curbProto.clone();
          const hJitter = (nextRand() - 0.5) * 0.024; // +/- 0.012m height variation
          const yawJitter = (nextRand() - 0.5) * 0.07;
          const shade = 0.88 + nextRand() * 0.20;
          curb.rotateY(yaw + yawJitter);
          curb.translate(cx, 0.022 + hJitter, cz); // bottom at ~-0.04m, top at ~+0.085m!
          decorateGeometry(curb, 0.0, shade);
          parts.push(curb);
        }
      });
    });

    // 3. Canal Stone Retaining Walls (along z = 10.02 & z = 12.78, extended across visible banks)
    const wallProto = createRoundedBoxGeometry(1.56, 0.48, 0.42, 0.07, 2);
    remapUVRect(wallProto, UV_ASHLAR);
    for (let sx = -42.0; sx <= 42.0; sx += 1.62) {
      if (Math.abs(sx) < 1.38) continue; // Opening for arched footbridge at x = 0
      [10.04, 12.76].forEach((cz) => {
        const block = wallProto.clone();
        const shade = 0.86 + nextRand() * 0.20;
        block.translate(sx, 0.08 + (nextRand() - 0.5) * 0.02, cz);
        decorateGeometry(block, 0.0, shade);
        parts.push(block);
      });
    }

    // 4. Porch Garden Stepping Stones connecting house porches toward road edge
    const stepProto = new THREE.CylinderGeometry(0.24, 0.26, 0.09, 10, 1);
    remapUVRect(stepProto, UV_ASHLAR);
    if (houses) {
      houses.forEach((hs) => {
        const sdf = signedDistanceToRoads(hs.porchX, hs.porchZ, roads);
        if (sdf > 0.25) {
          const fx = Math.sin(hs.rotY);
          const fz = Math.cos(hs.rotY);
          [0.0, 0.58].forEach((off, k) => {
            const sx = hs.porchX + fx * off;
            const sz = hs.porchZ + fz * off;
            if (signedDistanceToRoads(sx, sz, roads) > 0.08) {
              const st = stepProto.clone();
              st.scale(1.1, 1, 0.86);
              st.rotateY(hs.rotY + k * 0.4);
              st.translate(sx, 0.005, sz); // rooted to -0.04m
              decorateGeometry(st, 0.0, 0.94);
              parts.push(st);
            }
          });
        }
      });
    }

    curbProto.dispose();
    wallProto.dispose();
    stepProto.dispose();
    return mergeGeometries(parts);
  }

  // -------------------------------------------------------------------------
  // 3D Grass Tuft & Wildflower Cluster (5 curved tapering blades radially crossed)
  // -------------------------------------------------------------------------
  function createGrassTuftGeometry() {
    const parts = [];
    const bladeCount = 5;
    for (let b = 0; b < bladeCount; b++) {
      const yaw = (b / bladeCount) * Math.PI * 2 + (b % 2) * 0.35;
      const h = 0.18 + (b % 3) * 0.065; // 0.18..0.31m
      const w0 = 0.044;
      const lean = 0.08 + (b % 2) * 0.05;

      // 3-segment curved tapered double-sided blade ribbon (or thin wedge so normals face outward cleanly)
      const pos = [];
      const uvs = [];
      const segs = 3;
      for (let s = 0; s < segs; s++) {
        const t0 = s / segs;
        const t1 = (s + 1) / segs;
        const y0 = -0.03 + t0 * (h + 0.03);
        const y1 = -0.03 + t1 * (h + 0.03);
        const z0 = t0 * t0 * lean;
        const z1 = t1 * t1 * lean;
        const hw0 = w0 * (1 - t0 * 0.88);
        const hw1 = w0 * (1 - t1 * 0.88);

        // Front & back triangles
        pos.push(
          -hw0, y0, z0, hw0, y0, z0, hw1, y1, z1,
          -hw0, y0, z0, hw1, y1, z1, -hw1, y1, z1,
          hw0, y0, z0, -hw0, y0, z0, -hw1, y1, z1,
          hw0, y0, z0, -hw1, y1, z1, hw1, y1, z1
        );
        uvs.push(
          0, t0, 1, t0, 1, t1,
          0, t0, 1, t1, 0, t1,
          0, t0, 1, t0, 1, t1,
          0, t0, 1, t1, 0, t1
        );
      }

      const blade = new THREE.BufferGeometry();
      blade.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      blade.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      blade.computeVertexNormals();
      blade.rotateY(yaw);
      blade.translate(Math.cos(yaw) * 0.03, 0, Math.sin(yaw) * 0.03);
      decorateGeometry(blade, 1.0, (vx, vy) => 0.50 + Math.max(0, Math.min(1, vy / h)) * 0.55);
      parts.push(blade);
    }
    return mergeGeometries(parts);
  }

  // -------------------------------------------------------------------------
  // 3-Head-Tall Villager & Bamboo-Basket Carrier (~860 triangles)
  // Strict CCW LatheGeometry profiles, UV-isolated skin/hair/obi/geta/kimono
  // -------------------------------------------------------------------------
  function createCompactRoundedPart(width, height, depth, radius) {
    const geom = new THREE.BoxGeometry(width, height, depth, 2, 1, 1);
    const pos = geom.attributes.position;
    const r = Math.min(radius, width * 0.46, height * 0.46, depth * 0.46);
    const hx = width * 0.5 - r;
    const hy = height * 0.5 - r;
    const hz = depth * 0.5 - r;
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
      const len = n.length();
      if (len > 1e-5) {
        n.divideScalar(len);
        v.copy(c).addScaledVector(n, r);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
    }
    geom.computeVertexNormals();
    return geom;
  }

  function createVillagerGeometry() {
    const parts = [];

    // 1. Rounded Head (r = 0.21m, 28 radial segments, CCW bottom -> outer -> top: ~280 tris)
    const headRaw = [
      [0.001, 0.75],
      [0.18, 0.82],
      [0.21, 0.96],
      [0.16, 1.10],
      [0.001, 1.16]
    ];
    const headPts = headRaw.map((p) => new THREE.Vector2(p[0], p[1]));
    const head = new THREE.LatheGeometry(headPts, 28);
    const hPos = head.attributes.position;
    const hUV = head.attributes.uv;
    const [fu0, fv0, fu1, fv1] = UV_VILLAGER.FACE;
    for (let i = 0; i < hPos.count; i++) {
      const x = hPos.getX(i);
      const y = hPos.getY(i);
      const z = hPos.getZ(i);
      if (z >= -0.02 && y < 1.11) {
        const u = Math.max(0.04, Math.min(0.96, 0.5 + (x / 0.22) * 0.44));
        const v = Math.max(0.04, Math.min(0.96, (y - 0.74) / 0.42));
        hUV.setXY(i, fu0 + u * (fu1 - fu0), fv0 + v * (fv1 - fv0));
      } else {
        const [hu0, hv0, hu1, hv1] = UV_VILLAGER.HAIR;
        const u = Math.max(0.05, Math.min(0.95, 0.5 + (x / 0.22) * 0.45));
        const v = Math.max(0.05, Math.min(0.95, (y - 0.74) / 0.42));
        hUV.setXY(i, hu0 + u * (hu1 - hu0), hv0 + v * (hv1 - hv0));
      }
    }
    decorateGeometry(head, 0.0, 1.0);
    parts.push(head);

    // Rear hair bun (お団子髪: ~40 tris)
    const bunPts = [
      new THREE.Vector2(0.001, -0.07),
      new THREE.Vector2(0.09, -0.03),
      new THREE.Vector2(0.085, 0.04),
      new THREE.Vector2(0.001, 0.08)
    ];
    const bun = new THREE.LatheGeometry(bunPts, 10);
    bun.rotateX(-0.55);
    bun.translate(0, 1.08, -0.17);
    remapUVRect(bun, UV_VILLAGER.HAIR);
    decorateGeometry(bun, 0.0, 0.96);
    parts.push(bun);

    // 2. Kimono Torso (Flared trapezoid Lathe, 28 radial segments, CCW: ~224 tris)
    const torsoPts = [
      new THREE.Vector2(0.001, 0.09),
      new THREE.Vector2(0.245, 0.09),
      new THREE.Vector2(0.195, 0.56),
      new THREE.Vector2(0.115, 0.76),
      new THREE.Vector2(0.001, 0.76)
    ];
    const torso = new THREE.LatheGeometry(torsoPts, 28);
    remapUVRect(torso, UV_VILLAGER.KIMONO, 2, 1);
    decorateGeometry(torso, 1.0, (vx, vy) => 0.76 + Math.min(0.24, vy * 0.34));
    parts.push(torso);

    // Layered kimono collar (重ね襟: ~64 tris)
    const collar = new THREE.TorusGeometry(0.132, 0.025, 3, 8);
    collar.rotateX(Math.PI * 0.5 + 0.14);
    collar.translate(0, 0.73, 0.02);
    remapUVRect(collar, UV_VILLAGER.COLLAR);
    decorateGeometry(collar, 0.0, 1.0);
    parts.push(collar);

    // 3D Obi Sash (Torus wrap + Back Obi Knot: ~128 tris)
    const obi = new THREE.TorusGeometry(0.195, 0.048, 4, 12);
    obi.rotateX(Math.PI * 0.5);
    obi.scale(1.0, 1.0, 1.65);
    obi.translate(0, 0.44, 0);
    remapUVRect(obi, UV_VILLAGER.OBI);
    decorateGeometry(obi, 0.0, 0.98);
    parts.push(obi);

    const obiBow = createCompactRoundedPart(0.22, 0.16, 0.10, 0.032);
    obiBow.translate(0, 0.46, -0.20);
    remapUVRect(obiBow, UV_VILLAGER.OBI);
    decorateGeometry(obiBow, 0.0, 0.94);
    parts.push(obiBow);

    // 3. Left & Right Flared Tamoto Sleeves (袂付き袖腕2本) + Round Hands (~144 tris)
    [-1, 1].forEach((side) => {
      const sleeve = createCompactRoundedPart(0.13, 0.27, 0.22, 0.042);
      sleeve.rotateX(-0.32);
      sleeve.rotateZ(-side * 0.28);
      sleeve.translate(side * 0.23, 0.55, 0.06);
      remapUVRect(sleeve, UV_VILLAGER.KIMONO);
      decorateGeometry(sleeve, 1.0, 0.96);
      parts.push(sleeve);

      const hand = new THREE.IcosahedronGeometry(0.056, 0);
      hand.translate(side * 0.21, 0.53, 0.19);
      remapUVRect(hand, UV_VILLAGER.SKIN_PATCH);
      decorateGeometry(hand, 0.0, 1.0);
      parts.push(hand);
    });

    // 4. Left & Right Feet (White Tabi + Wooden Geta sandals, exact bottom y = 0.0m: ~120 tris)
    [-0.088, 0.088].forEach((fx) => {
      const geta = createCompactRoundedPart(0.095, 0.052, 0.175, 0.015);
      geta.translate(fx, 0.026, 0.03);
      remapUVRect(geta, UV_VILLAGER.GETA);
      decorateGeometry(geta, 0.0, 0.92);

      const tabi = new THREE.CylinderGeometry(0.042, 0.046, 0.075, 6, 1, true);
      tabi.translate(fx, 0.075, 0.02);
      remapUVRect(tabi, UV_VILLAGER.TABI);
      decorateGeometry(tabi, 0.0, 0.98);
      parts.push(geta, tabi);
    });

    // 5. Carrier's Woven Bamboo Backpack Basket (aTintMask = 3.0: ~60 tris)
    const packPts = [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.135, 0.0),
      new THREE.Vector2(0.18, 0.35),
      new THREE.Vector2(0.145, 0.35),
      new THREE.Vector2(0.115, 0.04),
      new THREE.Vector2(0.001, 0.04)
    ];
    const pack = new THREE.LatheGeometry(packPts, 10);
    pack.rotateX(-0.14);
    pack.translate(0, 0.43, -0.25);
    remapUVRect(pack, UV_VILLAGER.BASKET);
    decorateGeometry(pack, 3.0, 1.0);
    parts.push(pack);

    return mergeGeometries(parts);
  }

  // -------------------------------------------------------------------------
  // 5 Escalating 2x-Volume Gift Geometries
  // -------------------------------------------------------------------------

  // Tier 0: タケノコ (CCW Lathe 32 segs + 3 stepped diagonal husk collars + 2 open green tip leaves)
  function createBambooShootGeometry() {
    const parts = [];
    const pts = [new THREE.Vector2(0.001, 0.0)];
    const steps = 22;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      let r;
      if (t < 0.12) {
        r = 0.09 + Math.sin((t / 0.12) * Math.PI * 0.5) * 0.175;
      } else {
        r = 0.265 * Math.pow(1 - (t - 0.12) / 0.88, 0.74) * (1 + 0.035 * Math.sin(t * 22));
      }
      pts.push(new THREE.Vector2(Math.max(0.012, r), t * 0.70));
    }
    pts.push(new THREE.Vector2(0.001, 0.71));

    const lathe = new THREE.LatheGeometry(pts, 32);
    const pos = lathe.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const bend = Math.pow(Math.max(0, y) / 0.71, 2.0) * 0.065;
      pos.setX(i, pos.getX(i) + bend);
    }
    lathe.computeVertexNormals();
    parts.push(lathe);

    // 3 Diagonal overlapping husk sheath collars (外皮の段差襟 3段)
    [
      { y: 0.17, rBot: 0.258, rTop: 0.232, tilt: 0.18, v0: 0.22, v1: 0.36 },
      { y: 0.32, rBot: 0.214, rTop: 0.186, tilt: -0.20, v0: 0.40, v1: 0.54 },
      { y: 0.47, rBot: 0.162, rTop: 0.135, tilt: 0.19, v0: 0.58, v1: 0.72 }
    ].forEach((c) => {
      const collar = new THREE.CylinderGeometry(c.rTop, c.rBot, 0.075, 22, 1, false);
      collar.rotateZ(c.tilt);
      const bendX = Math.pow(c.y / 0.71, 2.0) * 0.065;
      collar.translate(bendX, c.y, 0);
      remapUVRect(collar, [0.02, c.v0, 0.98, c.v1]);
      parts.push(collar);
    });

    // 2 Slightly open vivid green young apical shoot leaves at the tip (若葉穂先)
    [-1, 1].forEach((side, idx) => {
      const leaf = createRoundedBoxGeometry(0.055, 0.20, 0.022, 0.01, 2);
      leaf.rotateZ(-side * 0.34);
      leaf.rotateY(idx * 0.7 + 0.3);
      leaf.translate(0.062 + side * 0.045, 0.67, side * 0.018);
      remapUVRect(leaf, [0.10, 0.83, 0.90, 0.99]);
      parts.push(leaf);
    });

    return mergeGeometries(parts);
  }

  // Tier 1: 大玉スイカ
  function createWatermelonGeometry() {
    const body = new THREE.SphereGeometry(0.42, 32, 24);
    body.scale(1.04, 0.94, 1.04);
    body.translate(0, 0.39, 0);

    const stem = new THREE.TorusGeometry(0.065, 0.018, 12, 22, Math.PI * 1.35);
    stem.rotateZ(Math.PI * 0.2);
    stem.translate(0.02, 0.79, 0);

    return mergeGeometries([body, stem]);
  }

  // Tier 2: 三つ折り布団
  function createTriFoldFutonGeometry() {
    const layers = [];
    for (let i = 0; i < 3; i++) {
      const lw = 1.02 - i * 0.03;
      const ld = 0.82 - i * 0.02;
      const lh = 0.22;
      const slab = createRoundedBoxGeometry(lw, lh, ld, 0.095, 4);
      slab.translate((i === 1 ? -0.02 : 0.01), 0.11 + i * 0.20, 0);
      layers.push(slab);
    }
    const foldA = new THREE.CylinderGeometry(0.19, 0.19, 0.80, 22, 1);
    foldA.rotateX(Math.PI * 0.5);
    foldA.translate(0.44, 0.21, 0);

    const foldB = new THREE.CylinderGeometry(0.19, 0.19, 0.78, 22, 1);
    foldB.rotateX(Math.PI * 0.5);
    foldB.translate(-0.43, 0.41, 0);

    layers.push(foldA, foldB);
    return mergeGeometries(layers);
  }

  // Tier 3: 巨大な縁起置物 (Strict CCW Lathe profile)
  function createLuckyStatueGeometry() {
    const profile = [
      [0.001, 0.00], [0.46, 0.00], [0.54, 0.08], [0.52, 0.16],
      [0.64, 0.34], [0.68, 0.58], [0.62, 0.84], [0.50, 1.02],
      [0.54, 1.14], [0.52, 1.28], [0.42, 1.40], [0.24, 1.48], [0.001, 1.50]
    ];
    const curve = new THREE.SplineCurve(profile.map((p) => new THREE.Vector2(p[0], p[1])));
    const smoothPts = curve.getPoints(30);
    smoothPts[0].set(0.001, 0.0);
    smoothPts[smoothPts.length - 1].set(0.001, 1.50);

    const body = new THREE.LatheGeometry(smoothPts, 32);

    const earL = new THREE.SphereGeometry(0.15, 22, 16);
    earL.scale(0.9, 1.1, 0.65);
    earL.translate(-0.30, 1.38, 0.05);
    const earR = new THREE.SphereGeometry(0.15, 22, 16);
    earR.scale(0.9, 1.1, 0.65);
    earR.translate(0.30, 1.38, 0.05);

    return mergeGeometries([body, earL, earR]);
  }

  // Tier 4: 特大の祝い飾り (Strict CCW Lathe profile)
  function createColossalOrnamentGeometry() {
    const raw = [
      [0.001, 0.00], [0.76, 0.00], [0.84, 0.14], [0.72, 0.28],
      [0.88, 0.50], [0.86, 0.78], [0.64, 1.00],
      [0.74, 1.18], [0.70, 1.42], [0.46, 1.62],
      [0.24, 1.72], [0.30, 1.88], [0.18, 2.02], [0.001, 2.10]
    ];
    const curve = new THREE.SplineCurve(raw.map((p) => new THREE.Vector2(p[0], p[1])));
    const pts = curve.getPoints(34);
    pts[0].set(0.001, 0.0);
    pts[pts.length - 1].set(0.001, 2.10);

    const main = new THREE.LatheGeometry(pts, 36);

    const halo = new THREE.TorusGeometry(0.54, 0.055, 14, 30);
    halo.translate(0, 1.32, 0);
    const halo2 = new THREE.TorusGeometry(0.54, 0.055, 14, 30);
    halo2.rotateY(Math.PI * 0.5);
    halo2.translate(0, 1.32, 0);

    return mergeGeometries([main, halo, halo2]);
  }

  // Mizuhiki Festive Ribbon Knot
  function createMizuhikiBowGeometry() {
    const loopL = new THREE.TorusGeometry(0.14, 0.036, 14, 24);
    loopL.scale(1.25, 0.78, 1.0);
    loopL.rotateY(0.22);
    loopL.rotateZ(0.28);
    loopL.translate(-0.14, 0.06, 0);

    const loopR = new THREE.TorusGeometry(0.14, 0.036, 14, 24);
    loopR.scale(1.25, 0.78, 1.0);
    loopR.rotateY(-0.22);
    loopR.rotateZ(-0.28);
    loopR.translate(0.14, 0.06, 0);

    const knot = new THREE.SphereGeometry(0.068, 20, 14);
    knot.translate(0, 0.05, 0.02);

    return mergeGeometries([loopL, loopR, knot]);
  }

  // Organic Billowy Smoke Puff Geometry (Icosahedron(0.19, 2) smoothly deformed)
  function createSmokePuffGeometry() {
    const geom = new THREE.IcosahedronGeometry(0.19, 2);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const d =
        1.0 +
        0.13 * Math.sin(x * 16 + 0.5) +
        0.11 * Math.cos(y * 15 - 0.8) +
        0.12 * Math.sin(z * 17 + 1.2);
      pos.setXYZ(i, x * d, y * d * 0.9, z * d);
    }
    geom.computeVertexNormals();
    return geom;
  }

  // Brass Giboshi Post Finial (Strict CCW Lathe onion finial)
  function createBrassPostFinialGeometry() {
    const raw = [
      [0.001, 0.0], [0.11, 0.0], [0.10, 0.14], [0.13, 0.18],
      [0.095, 0.24], [0.165, 0.38], [0.145, 0.50], [0.065, 0.62], [0.001, 0.70]
    ];
    const pts = raw.map((p) => new THREE.Vector2(p[0], p[1]));
    return new THREE.LatheGeometry(pts, 24);
  }

  // -------------------------------------------------------------------------
  // Wide Continuous World Terrain (160m x 160m, 96x96 segments) + Distant Horizon
  // -------------------------------------------------------------------------
  function sampleOuterTerrainHeight(x, z) {
    // Canal trench z in [10.0 .. 12.8] excavated down to y = -0.32m across 130m length
    const canalDist = Math.abs(z - 11.4);
    let canalDip = 0;
    if (canalDist < 1.85 && Math.abs(x) < 68) {
      const t = Math.max(0, Math.min(1, (1.85 - canalDist) / 0.55));
      canalDip = -0.32 * (t * t * (3 - 2 * t));
    }

    // Flat town center [-15..15] x [-12..12]
    const dx = Math.max(0, Math.abs(x) - 15.0);
    const dz = Math.max(0, Math.abs(z) - 12.4);
    const outDist = Math.hypot(dx, dz);

    let hillY = 0;
    if (outDist > 1.5) {
      const s = Math.min(1, (outDist - 1.5) / 42.0);
      const smoothRise = s * s * (3 - 2 * s);
      // Gentle terraced paddy waves + rolling meadow hills (+0.4m .. +4.5m)
      const undulation =
        0.52 +
        0.26 * Math.sin(x * 0.085 + 0.6) * Math.cos(z * 0.075 - 0.4) +
        0.14 * Math.sin((x + z) * 0.14);
      const rawH = smoothRise * 4.4 * undulation;
      // Soft rice-terrace stepping
      const stepped = Math.floor(rawH * 1.6) / 1.6;
      const frac = rawH * 1.6 - Math.floor(rawH * 1.6);
      const softStep = (stepped + Math.pow(frac, 2.2) / 1.6) * 0.45 + rawH * 0.55;

      // Keep canal corridor low so the 130m water stream flows naturally through a valley
      const canalValleyMask = canalDist < 4.5 ? Math.max(0, (canalDist - 1.9) / 2.6) : 1.0;
      hillY = softStep * canalValleyMask;
    }

    return hillY + canalDip;
  }

  function createWideTerrainGeometry(oklchThreeColor) {
    const W = 160;
    const D = 160;
    const segs = 96;
    const geom = new THREE.PlaneGeometry(W, D, segs, segs);
    geom.rotateX(-Math.PI * 0.5);

    const pos = geom.attributes.position;
    const uv = geom.attributes.uv;
    const colArr = new Float32Array(pos.count * 3);

    const cNeutral = new THREE.Color(1, 1, 1);
    const cPaddy = oklchThreeColor(0.92, 0.04, 128);
    const cHill = oklchThreeColor(0.76, 0.05, 148);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = sampleOuterTerrainHeight(x, z);
      pos.setY(i, y);

      // Map [-16..16] x [-14..14] onto [0..1] x [0..1] (flipY=true -> v = 1 - (z+14)/28)
      const u = (x + 16) / 32;
      const v = 1.0 - (z + 14) / 28;
      uv.setXY(i, u, v);

      const outR = Math.hypot(Math.max(0, Math.abs(x) - 15), Math.max(0, Math.abs(z) - 12.5));
      if (outR <= 0.5) {
        tmp.copy(cNeutral);
      } else {
        const t = Math.min(1, outR / 44);
        tmp.copy(cNeutral).lerp(y > 1.8 ? cHill : cPaddy, t * 0.85);
      }
      colArr[i * 3] = tmp.r;
      colArr[i * 3 + 1] = tmp.g;
      colArr[i * 3 + 2] = tmp.b;
    }

    geom.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    geom.computeVertexNormals();
    return geom;
  }

  // Merged Mid-Ground Village (14 houses + hedges + 36 cedars) + 2-Layer Satoyama Mountain Rings
  function createDistantHorizonGeometry(oklchThreeColor) {
    const parts = [];

    const toRGB = (L, C, h) => {
      const c = oklchThreeColor(L, C, h);
      return [c.r, c.g, c.b];
    };

    const wallColors = [
      toRGB(0.66, 0.032, 82),
      toRGB(0.60, 0.055, 74),
      toRGB(0.62, 0.035, 34),
      toRGB(0.56, 0.038, 238)
    ];
    const roofColors = [
      toRGB(0.30, 0.028, 250),
      toRGB(0.38, 0.095, 31),
      toRGB(0.35, 0.068, 154),
      toRGB(0.34, 0.065, 55),
      toRGB(0.41, 0.075, 74)
    ];

    // 14 Mid-ground distant village houses around North, East, and West outskirts (r = 22..38m)
    const distantHouses = [
      [-18.5, -18.0, 0.2, 0.78], [-11.5, -22.5, -0.1, 0.74], [-4.2, -25.0, 0.15, 0.80],
      [4.5, -24.2, -0.2, 0.76], [12.4, -21.8, 0.3, 0.72], [19.5, -17.5, -0.35, 0.78],
      [-25.5, -11.0, 1.3, 0.74], [-27.8, -2.5, 1.5, 0.82], [-24.5, 5.8, 1.2, 0.70],
      [25.2, -10.4, -1.3, 0.75], [28.0, -1.8, -1.5, 0.80], [24.8, 6.2, -1.1, 0.72],
      [-15.8, -29.5, 0.05, 0.66], [15.2, -30.2, -0.12, 0.68]
    ];

    distantHouses.forEach((dh, idx) => {
      const [hx, hz, rotY, sc] = dh;
      const baseY = sampleOuterTerrainHeight(hx, hz) - 0.10;
      const wCol = wallColors[idx % wallColors.length];
      const rCol = roofColors[idx % roofColors.length];

      const body = new THREE.BoxGeometry(2.1 * sc, 1.45 * sc, 1.85 * sc);
      body.rotateY(rotY);
      body.translate(hx, baseY + 0.72 * sc, hz);
      decorateGeometry(body, 0.0, wCol);
      parts.push(body);

      const roof = new THREE.ConeGeometry(1.75 * sc, 1.05 * sc, 4);
      roof.rotateY(rotY + Math.PI * 0.25);
      roof.scale(1.08, 1.0, 0.94);
      roof.translate(hx, baseY + 1.92 * sc, hz);
      decorateGeometry(roof, 0.0, rCol);
      parts.push(roof);
    });

    // Paddy bunds & hedgerows (生垣・田畑の畦) across the mid-ground basin
    const hedgeCol = toRGB(0.35, 0.088, 138);
    [
      [-14, -16.2, 9.5, 0.05], [8, -16.8, 11.0, -0.06],
      [-21.5, -6.0, 8.5, 1.48], [21.5, -5.5, 8.5, -1.48],
      [-2, -19.8, 13.0, 0.02]
    ].forEach((hg) => {
      const [hx, hz, hLen, rotY] = hg;
      const hy = sampleOuterTerrainHeight(hx, hz) - 0.06;
      const hedge = createRoundedBoxGeometry(hLen, 0.48, 0.52, 0.14, 2);
      hedge.rotateY(rotY);
      hedge.translate(hx, hy + 0.22, hz);
      decorateGeometry(hedge, 0.0, hedgeCol);
      parts.push(hedge);
    });

    // 36 Distant cedar grove silhouettes (遠景杉木立, r = 21..39m)
    const trunkCol = toRGB(0.26, 0.045, 58);
    for (let i = 0; i < 36; i++) {
      // Spread across North, West, and East arcs (-210 deg .. +30 deg, plus scattered outer clusters)
      const t = i / 35;
      const ang = -Math.PI * 1.12 + t * Math.PI * 1.24 + ((i % 3) - 1) * 0.04;
      const rad = 22.0 + (i % 5) * 3.6 + ((i * 7) % 4) * 0.9;
      const tx = Math.cos(ang) * rad * 1.08;
      const tz = Math.sin(ang) * rad * 0.95 - 2.0;
      const sc = 0.85 + (i % 4) * 0.22;
      const ty = sampleOuterTerrainHeight(tx, tz) - 0.10;
      const cedarCol = toRGB(0.30 + (i % 3) * 0.03, 0.075, 144 + (i % 3) * 6);

      const tr = new THREE.CylinderGeometry(0.10 * sc, 0.16 * sc, 0.9 * sc, 6, 1);
      tr.translate(tx, ty + 0.45 * sc, tz);
      decorateGeometry(tr, 0.0, trunkCol);
      parts.push(tr);

      const c1 = new THREE.ConeGeometry(0.88 * sc, 1.85 * sc, 7);
      c1.translate(tx, ty + 1.55 * sc, tz);
      decorateGeometry(c1, 0.0, cedarCol);

      const c2 = new THREE.ConeGeometry(0.64 * sc, 1.55 * sc, 7);
      c2.translate(tx, ty + 2.45 * sc, tz);
      decorateGeometry(c2, 0.0, cedarCol);
      parts.push(c1, c2);
    }

    // 2-Layer Overlapping Satoyama Mountain Rings:
    // Inner ring (r = 45m, h = 6..12m, 64 segs) & Outer ring (r = 76m, h = 11..21m, 72 segs)
    const cFoot = oklchThreeColor(0.36, 0.085, 142);
    const cMid = oklchThreeColor(0.46, 0.070, 172);
    const cRidge = oklchThreeColor(0.58, 0.055, 208);

    const buildMountainRing = (rCenter, halfWidth, segs, minH, maxH, phase) => {
      const mPos = [];
      const mCol = [];
      const tmpC = new THREE.Color();

      const ridgeAt = (a) => {
        const w =
          0.50 +
          0.24 * Math.sin(a * 3 + phase) +
          0.15 * Math.cos(a * 5 - phase * 1.4) +
          0.11 * Math.sin(a * 9 + phase * 2.1);
        return minH + Math.max(0, Math.min(1, w)) * (maxH - minH);
      };

      const pushVert = (vx, vy, vz, hNorm) => {
        mPos.push(vx, vy, vz);
        if (hNorm < 0.5) {
          tmpC.copy(cFoot).lerp(cMid, hNorm / 0.5);
        } else {
          tmpC.copy(cMid).lerp(cRidge, (hNorm - 0.5) / 0.5);
        }
        mCol.push(tmpC.r, tmpC.g, tmpC.b);
      };

      for (let s = 0; s < segs; s++) {
        const a0 = (s / segs) * Math.PI * 2;
        const a1 = ((s + 1) / segs) * Math.PI * 2;
        const h0 = ridgeAt(a0);
        const h1 = ridgeAt(a1);

        const rIn = rCenter - halfWidth;
        const rMidIn = rCenter - halfWidth * 0.35;
        const rPeak = rCenter;
        const rOut = rCenter + halfWidth;

        const c0 = Math.cos(a0), s0 = Math.sin(a0);
        const c1 = Math.cos(a1), s1 = Math.sin(a1);

        // Inner lower foothill -> mid-slope -> peak ridge -> outer backslope
        const bands = [
          [rIn, -0.5, -0.5, 0.0],
          [rMidIn, h0 * 0.46, h1 * 0.46, 0.48],
          [rPeak, h0, h1, 1.0],
          [rOut, -1.0, -1.0, 0.1]
        ];

        for (let b = 0; b < bands.length - 1; b++) {
          const [rA, yA0, yA1, nA] = bands[b];
          const [rB, yB0, yB1, nB] = bands[b + 1];

          // Quad (a0,rA) -> (a1,rA) -> (a1,rB) -> (a0,rB) facing inward/upward
          pushVert(c0 * rA, yA0, s0 * rA, nA);
          pushVert(c0 * rB, yB0, s0 * rB, nB);
          pushVert(c1 * rB, yB1, s1 * rB, nB);

          pushVert(c0 * rA, yA0, s0 * rA, nA);
          pushVert(c1 * rB, yB1, s1 * rB, nB);
          pushVert(c1 * rA, yA1, s1 * rA, nA);
        }
      }

      const mg = new THREE.BufferGeometry();
      mg.setAttribute('position', new THREE.Float32BufferAttribute(mPos, 3));
      mg.setAttribute('color', new THREE.Float32BufferAttribute(mCol, 3));
      mg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((mPos.length / 3) * 2), 2));
      mg.setAttribute('aTintMask', new THREE.Float32BufferAttribute(new Float32Array(mPos.length / 3), 1));
      mg.computeVertexNormals();
      return mg;
    };

    const innerRing = buildMountainRing(45, 9.5, 64, 6.0, 11.5, 0.4);
    innerRing.translate(0, -3.2, 0);
    parts.push(innerRing);
    const outerRing = buildMountainRing(76, 14.0, 72, 11.5, 19.5, 2.1);
    outerRing.translate(0, -10.5, 0);
    parts.push(outerRing);

    return mergeGeometries(parts);
  }

  // -------------------------------------------------------------------------
  // Sky Gradient Dome (radius 135m) + 8 Soft 3D Spring Cloud Clusters (1 Draw Call)
  // -------------------------------------------------------------------------
  function createSkyDomeMesh(oklchThreeColor) {
    const R = 135;
    const dome = new THREE.SphereGeometry(R, 36, 24);
    // Flip dome faces inward so merged single-sided mesh renders dome interior + 3D clouds together
    dome.scale(-1, 1, 1);

    const pos = dome.attributes.position;
    const domeCols = new Float32Array(pos.count * 3);

    const cZenith = oklchThreeColor(0.55, 0.115, 244);
    const cMid = oklchThreeColor(0.70, 0.085, 230);
    const cHorizon = oklchThreeColor(0.78, 0.045, 204);
    const cGround = oklchThreeColor(0.52, 0.055, 165);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const ny = pos.getY(i) / R;
      if (ny >= 0) {
        const t = Math.pow(ny, 0.60);
        if (t < 0.42) {
          tmp.copy(cHorizon).lerp(cMid, t / 0.42);
        } else {
          tmp.copy(cMid).lerp(cZenith, (t - 0.42) / 0.58);
        }
      } else {
        tmp.copy(cHorizon).lerp(cGround, Math.min(1, -ny * 3.5));
      }
      domeCols[i * 3] = tmp.r;
      domeCols[i * 3 + 1] = tmp.g;
      domeCols[i * 3 + 2] = tmp.b;
    }
    dome.setAttribute('color', new THREE.BufferAttribute(domeCols, 3));
    dome.computeVertexNormals();

    // 8 Soft 3D spring cloud clusters floating at elevation 8..22 degrees
    const cCloudTop = oklchThreeColor(0.86, 0.020, 85);
    const cCloudBelly = oklchThreeColor(0.76, 0.036, 212);
    const parts = [dome];

    for (let c = 0; c < 8; c++) {
      const az = (c / 8) * Math.PI * 2 + 0.28 + (c % 2) * 0.14;
      const elevDeg = 10 + (c % 4) * 3.5; // 10..20.5 deg (inside 8..22 deg band)
      const elev = (elevDeg * Math.PI) / 180;
      const dist = 114 + (c % 3) * 4;
      const cx = Math.sin(az) * Math.cos(elev) * dist;
      const cy = Math.sin(elev) * dist;
      const cz = -Math.cos(az) * Math.cos(elev) * dist;

      for (let p = -1; p <= 1; p++) {
        const puffR = (p === 0 ? 7.8 : 5.4) * (0.9 + (c % 3) * 0.14);
        const puff = new THREE.IcosahedronGeometry(puffR, 2);
        puff.scale(1.65, 0.52, 0.95);
        puff.rotateY(-az);
        const tangX = Math.cos(az) * p * 6.8;
        const tangZ = Math.sin(az) * p * 6.8;
        const pyOff = p === 0 ? 1.1 : -0.4;

        const pPos = puff.attributes.position;
        const pCols = new Float32Array(pPos.count * 3);
        for (let v = 0; v < pPos.count; v++) {
          const ly = pPos.getY(v);
          const shadeT = Math.max(0, Math.min(1, (ly / (puffR * 0.52)) * 0.5 + 0.5));
          tmp.copy(cCloudBelly).lerp(cCloudTop, shadeT);
          pCols[v * 3] = tmp.r;
          pCols[v * 3 + 1] = tmp.g;
          pCols[v * 3 + 2] = tmp.b;
        }
        puff.setAttribute('color', new THREE.BufferAttribute(pCols, 3));
        puff.translate(cx + tangX, cy + pyOff, cz + tangZ);
        parts.push(puff);
      }
    }

    const mergedSky = mergeGeometries(parts);
    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.FrontSide,
      depthWrite: false,
      fog: false
    });
    return { mesh: new THREE.Mesh(mergedSky, mat), material: mat };
  }

  // -------------------------------------------------------------------------
  // Calibrated RoomEnvironment + PMREMGenerator Reflections (Zero White Blowout)
  // -------------------------------------------------------------------------
  function createFallbackRoomEnvironment() {
    const envScene = new THREE.Scene();
    const boxGeom = new THREE.BoxGeometry(1, 1, 1);
    boxGeom.deleteAttribute('uv');

    const roomMat = new THREE.MeshStandardMaterial({
      side: THREE.BackSide,
      color: 0x6e736c,
      metalness: 0.0,
      roughness: 0.90
    });
    const room = new THREE.Mesh(boxGeom, roomMat);
    room.scale.set(30, 26, 30);
    envScene.add(room);

    function addPanel(x, y, z, sx, sy, sz, hex, intensity) {
      const m = new THREE.MeshBasicMaterial({
        color: new THREE.Color(hex).multiplyScalar(intensity)
      });
      const p = new THREE.Mesh(boxGeom, m);
      p.position.set(x, y, z);
      p.scale.set(sx, sy, sz);
      envScene.add(p);
    }

    // Calibrated studio bounce panels (2.1 / 1.4 / 1.2) + PointLight (7.5)
    addPanel(0, 11.5, 0, 14, 0.4, 14, 0xfff3dc, 2.1);
    addPanel(-13.5, 4, 3, 0.4, 8, 9, 0xffe2b4, 1.4);
    addPanel(13.5, 5, -3, 0.4, 7, 8, 0xc4e2ff, 1.2);
    addPanel(0, 4, -13.5, 10, 6, 0.4, 0xffeed0, 1.1);
    addPanel(0, 2, 13.5, 9, 5, 0.4, 0xd2e8ff, 0.95);

    const mainLight = new THREE.PointLight(0xfff2da, 7.5, 45, 2);
    mainLight.position.set(5, 9, 5);
    envScene.add(mainLight);

    return envScene;
  }

  function setupRoomEnvironment(renderer, scene) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envScene = createFallbackRoomEnvironment();
    const rt = pmrem.fromScene(envScene, 0.04);
    scene.environment = rt.texture;
    pmrem.dispose();
    return rt;
  }

  // -------------------------------------------------------------------------
  // Procedural WebAudio SFX Engine (100% Preserved)
  // -------------------------------------------------------------------------
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.lastStepAt = 0;
      this.lastDragAt = 0;
    }

    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          this.ctx = new AC();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    toggleMute() {
      this.unlock();
      this.muted = !this.muted;
      return this.muted;
    }

    playStep() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (now - this.lastStepAt < 0.14) return;
      this.lastStepAt = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const f = 310 + Math.random() * 55;
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.55, now + 0.045);

      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    }

    playTapHouse() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.045);
        gain.gain.setValueAtTime(0.11, now + idx * 0.045);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.14);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 0.15);
      });
    }

    playGiftDouble(tier, isOverflow) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const baseFreq = [360, 270, 195, 142, 104][Math.min(4, tier)] || 160;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = tier >= 3 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(baseFreq * 0.65, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.65, now + 0.11);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, now + 0.28);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100, now);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(filter).connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.34);

      const chord = isOverflow ? [587.33, 739.99, 880, 1174.66] : [523.25, 659.25, 783.99];
      chord.forEach((f, i) => {
        const o2 = this.ctx.createOscillator();
        const g2 = this.ctx.createGain();
        o2.type = 'sine';
        const t0 = now + 0.04 + i * 0.05;
        o2.frequency.setValueAtTime(f, t0);
        g2.gain.setValueAtTime(0.095, t0);
        g2.gain.exponentialRampToValueAtTime(0.001, t0 + 0.26);
        o2.connect(g2).connect(this.ctx.destination);
        o2.start(t0);
        o2.stop(t0 + 0.28);
      });
    }

    playDragCarve() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (now - this.lastDragAt < 0.085) return;
      this.lastDragAt = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const f = 150 + Math.random() * 90;
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.4, now + 0.07);
      gain.gain.setValueAtTime(0.075, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    }

    playBlockedStomp() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      [0, 0.13].forEach((dt, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(580, now + dt);
        osc.frequency.setValueAtTime(idx === 0 ? 220 : 185, now + dt);
        osc.frequency.exponentialRampToValueAtTime(120, now + dt + 0.09);
        gain.gain.setValueAtTime(0.09, now + dt);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dt + 0.10);
        osc.connect(filter).connect(gain).connect(this.ctx.destination);
        osc.start(now + dt);
        osc.stop(now + dt + 0.11);
      });
    }

    playStageClear() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const melody = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      melody.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const t0 = now + i * 0.085;
        osc.frequency.setValueAtTime(f, t0);
        gain.gain.setValueAtTime(0.14, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.45);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.48);
      });
    }

    playHeroEntombed() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const slides = [293.66, 261.63, 220.0, 146.83];
      slides.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(620, now + i * 0.14);
        const t0 = now + i * 0.14;
        osc.frequency.setValueAtTime(f, t0);
        osc.frequency.exponentialRampToValueAtTime(f * 0.86, t0 + 0.13);
        gain.gain.setValueAtTime(0.12, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
        osc.connect(filter).connect(gain).connect(this.ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.2);
      });
    }
  }

  global.GeometriesAudio = {
    HOUSE_SMOKE_OFFSETS,
    mergeGeometries,
    createRoundedBoxGeometry,
    createHouseVariantGeometry,
    createHeroHouseGeometry,
    createTreeSpeciesGeometry,
    createFenceAndBridgeGeometry,
    signedDistanceToRoads,
    createStageMasonryGeometry,
    createGrassTuftGeometry,
    createVillagerGeometry,
    createBambooShootGeometry,
    createWatermelonGeometry,
    createTriFoldFutonGeometry,
    createLuckyStatueGeometry,
    createColossalOrnamentGeometry,
    createMizuhikiBowGeometry,
    createSmokePuffGeometry,
    createBrassPostFinialGeometry,
    sampleOuterTerrainHeight,
    createWideTerrainGeometry,
    createDistantHorizonGeometry,
    createSkyDomeMesh,
    createFallbackRoomEnvironment,
    setupRoomEnvironment,
    SoundEngine
  };
})(window);
