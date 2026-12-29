/* ============================================================================
 * geometries_audio.js
 * - Linear sRGB vertex color helpers (oklchLinearColor / oklchLinearArray)
 *   fixing Three.js r128 double-gamma washout across terrain, trees, houses & hills
 * - Extended BufferGeometry merger preserving position, normal, uv, color,
 *   aTintMask, plus optional aInstanceFoliageTint & aArchTintColor attributes
 * - 3 Distinct Neighbor House Variants + Grand Hero House + 16 Mid-Ground LOD
 *   Outskirts Houses sharing the 1024x1024 PBR Architecture Atlas (zero bare boxes/cones)
 * - Outskirts Forest (36 multi-tier scalloped bell-curve Sugi/Hinoki conifers +
 *   12 welded-normal broadleaf trees + 6 organic hedgerows + terrain-hugging AO skirts)
 *   & static merged Perimeter Trees mesh (14 broadleaf + 12 tiered pine)
 * - True Indexed 3-Layer Satoyama Hills Geometry (Uint32Array smooth normals,
 *   S-curve profile, 3D spurs & gullies, 5-band terrain/vegetation/shadow OKLCH colors)
 * - 4-Type Stage Meadow Flora Mesh (520 tufts: tall grass, clover rosettes,
 *   3D 5-petal cup spring blossoms, outskirts pampas clumps)
 * - Ground Props integrated with zero extra draw calls:
 *     * Masonry: mossy garden rock trios (18 groups), 4 low stone lanterns, garden stepping stone runs
 *     * Cedar: hooped rain barrels, stacked firewood racks, wooden plant benches (9 safe spots)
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

  // 4-Quadrant 512x512 Meadow Botanical Flora Atlas UV sub-rectangles
  const UV_FLORA = {
    GRASS_BLADE: [0.025, 0.525, 0.475, 0.975],
    CLOVER_LEAF: [0.525, 0.525, 0.975, 0.975],
    FLOWER_WHITE: [0.030, 0.030, 0.470, 0.470],
    FLOWER_PINK: [0.525, 0.030, 0.730, 0.470],
    FLOWER_YELLOW: [0.770, 0.030, 0.975, 0.470]
  };

  // -------------------------------------------------------------------------
  // Linear sRGB Vertex Color Helpers (Three.js r128 sRGBEncoding Fix)
  // -------------------------------------------------------------------------
  function oklchLinearColor(oklchThreeColor, L, C, h) {
    return oklchThreeColor(L, C, h).convertSRGBToLinear();
  }

  function oklchLinearArray(oklchThreeColor, L, C, h) {
    const c = oklchThreeColor(L, C, h).convertSRGBToLinear();
    return [c.r, c.g, c.b];
  }

  function makeRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // Extended BufferGeometry merger preserving position, normal, uv, color, aTintMask,
  // and optional custom vec3 attributes (aInstanceFoliageTint, aArchTintColor)
  function mergeGeometries(geoms) {
    const valid = geoms.filter(Boolean);
    const nonIndexed = valid.map((g) => (g.index ? g.toNonIndexed() : g.clone()));
    let totalVerts = 0;
    let hasFoliageTint = false;
    let hasArchTint = false;

    nonIndexed.forEach((g) => {
      if (!g.attributes.normal) g.computeVertexNormals();
      totalVerts += g.attributes.position.count;
      if (g.attributes.aInstanceFoliageTint) hasFoliageTint = true;
      if (g.attributes.aArchTintColor) hasArchTint = true;
    });

    const posArr = new Float32Array(totalVerts * 3);
    const normArr = new Float32Array(totalVerts * 3);
    const uvArr = new Float32Array(totalVerts * 2);
    const colArr = new Float32Array(totalVerts * 3);
    const tintArr = new Float32Array(totalVerts);
    const folArr = hasFoliageTint ? new Float32Array(totalVerts * 3) : null;
    const archArr = hasArchTint ? new Float32Array(totalVerts * 3) : null;

    let offset = 0;
    nonIndexed.forEach((g) => {
      const pos = g.attributes.position;
      const norm = g.attributes.normal;
      const uv = g.attributes.uv;
      const col = g.attributes.color;
      const tint = g.attributes.aTintMask;
      const fol = g.attributes.aInstanceFoliageTint;
      const arch = g.attributes.aArchTintColor;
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

      if (hasFoliageTint) {
        if (fol) {
          folArr.set(fol.array, offset * 3);
        } else {
          for (let i = 0; i < count * 3; i++) folArr[offset * 3 + i] = 1.0;
        }
      }

      if (hasArchTint) {
        if (arch) {
          archArr.set(arch.array, offset * 3);
        } else {
          for (let i = 0; i < count * 3; i++) archArr[offset * 3 + i] = 1.0;
        }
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
    if (hasFoliageTint) {
      out.setAttribute('aInstanceFoliageTint', new THREE.BufferAttribute(folArr, 3));
    }
    if (hasArchTint) {
      out.setAttribute('aArchTintColor', new THREE.BufferAttribute(archArr, 3));
    }
    return out;
  }

  // Helper: Set a constant vec3 vertex attribute across an entire geometry
  function assignConstantVec3Attr(geom, attrName, rgb) {
    const count = geom.attributes.position.count;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = rgb[0];
      arr[i * 3 + 1] = rgb[1];
      arr[i * 3 + 2] = rgb[2];
    }
    geom.setAttribute(attrName, new THREE.BufferAttribute(arr, 3));
    return geom;
  }

  // Helper: Average normals across coincident quantized vertex positions (smooths non-indexed Icosahedron facets!)
  function computeWeldedVertexNormals(geom) {
    geom.computeVertexNormals();
    const pos = geom.attributes.position;
    const norm = geom.attributes.normal;
    const buckets = new Map();

    for (let i = 0; i < pos.count; i++) {
      const kx = Math.round(pos.getX(i) * 2000);
      const ky = Math.round(pos.getY(i) * 2000);
      const kz = Math.round(pos.getZ(i) * 2000);
      const key = `${kx}_${ky}_${kz}`;
      let acc = buckets.get(key);
      if (!acc) {
        acc = [0, 0, 0, []];
        buckets.set(key, acc);
      }
      acc[0] += norm.getX(i);
      acc[1] += norm.getY(i);
      acc[2] += norm.getZ(i);
      acc[3].push(i);
    }

    buckets.forEach((acc) => {
      const len = Math.hypot(acc[0], acc[1], acc[2]) || 1;
      const nx = acc[0] / len;
      const ny = acc[1] / len;
      const nz = acc[2] / len;
      const indices = acc[3];
      for (let j = 0; j < indices.length; j++) {
        norm.setXYZ(indices[j], nx, ny, nz);
      }
    });
    return geom;
  }

  function fractPos(v) {
    const f = v - Math.floor(v);
    return f < 0 ? f + 1 : f;
  }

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
        rawU = (x / width + 0.5) * tu;
        rawV = (Math.hypot(hd - Math.abs(z), Math.max(0, y)) / Math.hypot(hd, height)) * tv;
      } else {
        rawU = (z / depth + 0.5) * tu;
        rawV = (Math.hypot(hw - Math.abs(x), Math.max(0, y)) / Math.hypot(hw, height)) * tv;
      }
      uv.setXY(i, u0 + fractPos(rawU) * du, v0 + fractPos(rawV) * dv);
    }
    geom.setAttribute('uv', uv);
    return geom;
  }

  // Beveled Japanese Gable Roof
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

  // 4-Sloped Hip / Irimoya Roof for Variant 1
  function createHipRoofParts(width, height, depth) {
    const hw = width * 0.5;
    const hd = depth * 0.5;
    const ridgeHalfZ = Math.max(0.32, hd * 0.34);
    const eaveDrop = -0.06;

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

    const midY = height * 0.44;
    const mNW = [-hw * 0.54, midY, -hd * 0.54 - ridgeHalfZ * 0.46];
    const mNE = [hw * 0.54, midY, -hd * 0.54 - ridgeHalfZ * 0.46];
    const mSE = [hw * 0.54, midY, hd * 0.54 + ridgeHalfZ * 0.46];
    const mSW = [-hw * 0.54, midY, hd * 0.54 + ridgeHalfZ * 0.46];

    pushQuad(pNW, pSW, mSW, mNW);
    pushQuad(mNW, mSW, rS, rN);
    pushQuad(pSE, pNE, mNE, mSE);
    pushQuad(mSE, mNE, rN, rS);
    pushQuad(pSW, pSE, mSE, mSW);
    pushTri(mSW, mSE, rS);
    pushQuad(pNE, pNW, mNW, mNE);
    pushTri(mNE, mNW, rN);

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

  function createProjectingWindowAssembly(winW, winH, withPlanter, bayDepth) {
    const parts = [];
    const proj = bayDepth || 0.085;

    const casing = createRoundedBoxGeometry(winW + 0.10, winH + 0.10, proj, 0.02, 2);
    casing.translate(0, 0, proj * 0.5);
    remapUVRect(casing, UV_ARCH.TIMBER);
    decorateGeometry(casing, 0.0, 0.92);
    parts.push(casing);

    const shoji = new THREE.BoxGeometry(winW - 0.04, winH - 0.04, 0.025);
    shoji.translate(0, 0, proj - 0.02);
    remapUVRect(shoji, UV_ARCH.SHOJI);
    decorateGeometry(shoji, 0.0, 1.0);
    parts.push(shoji);

    for (let b = -1; b <= 1; b++) {
      const bar = new THREE.BoxGeometry(0.032, winH - 0.02, 0.032);
      bar.translate(b * (winW * 0.25), 0, proj + 0.012);
      remapUVRect(bar, UV_ARCH.TIMBER);
      decorateGeometry(bar, 0.0, 0.86);
      parts.push(bar);
    }

    const hood = createRoundedBoxGeometry(winW + 0.24, 0.055, proj + 0.16, 0.015, 2);
    hood.rotateX(0.22);
    hood.translate(0, winH * 0.5 + 0.08, (proj + 0.12) * 0.5);
    remapUVRect(hood, UV_ARCH.TIMBER);
    decorateGeometry(hood, 0.0, 0.94);
    parts.push(hood);

    if (withPlanter) {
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
        // Linear sRGB foliage/blossom vertex tint
        const col = f === 0 ? [0.54, 0.15, 0.12] : [0.10, 0.24, 0.06];
        decorateGeometry(bush, 0.0, col);
        parts.push(bush);
      }
    } else {
      const tobukuro = createRoundedBoxGeometry(0.20, winH + 0.04, 0.09, 0.02, 2);
      tobukuro.translate(winW * 0.5 + 0.13, -0.01, 0.045);
      remapUVRect(tobukuro, UV_ARCH.TIMBER);
      decorateGeometry(tobukuro, 0.0, 0.88);
      parts.push(tobukuro);
    }

    return mergeGeometries(parts);
  }

  function buildHouseFrontEntrance(parts, w, h, d, variant, isHero) {
    const hz = d * 0.5;
    const doorW = isHero ? 0.98 : 0.84;
    const doorH = isHero ? 1.32 : 1.18;
    const recess = 0.10;

    const fndH = variant === 2 ? 0.32 : isHero ? 0.28 : 0.22;
    const wallH = h - fndH;
    const wallBottom = fndH;

    const fndTotalH = fndH + 0.05;
    const foundation = createRoundedBoxGeometry(w + 0.08, fndTotalH, d + 0.08, 0.035, 2);
    foundation.translate(0, fndH - fndTotalH * 0.5, 0);
    remapUVRect(foundation, UV_ARCH.FOUNDATION, 2, 1);
    decorateGeometry(foundation, 0.0, (x, y) => (y < 0.03 ? 0.72 : 1.0));
    parts.push(foundation);

    const coreWall = createRoundedBoxGeometry(w, wallH, d - recess, 0.05, 2);
    coreWall.translate(0, wallBottom + wallH * 0.5, -recess * 0.5);
    remapUVRect(coreWall, UV_ARCH.PLASTER);
    decorateGeometry(coreWall, 1.0, 1.0);
    parts.push(coreWall);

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

    const doorBaseY = fndH * 0.55;
    const doorPanel = new THREE.BoxGeometry(doorW - 0.04, doorH, 0.04);
    doorPanel.translate(0, doorBaseY + doorH * 0.5, hz - recess + 0.01);
    remapUVRect(doorPanel, UV_ARCH.DOOR);
    decorateGeometry(doorPanel, 0.0, 0.96);
    parts.push(doorPanel);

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

    const engawaW = isHero ? w * 0.64 : w * 0.58;
    const engawa = createRoundedBoxGeometry(engawaW, 0.18, 0.44, 0.035, 2);
    engawa.translate(0, 0.09, hz + 0.19);
    remapUVRect(engawa, UV_ARCH.TIMBER);
    decorateGeometry(engawa, 0.0, 0.92);
    parts.push(engawa);

    const kutsu = createRoundedBoxGeometry(0.66, 0.16, 0.34, 0.04, 2);
    kutsu.translate(0, 0.03, hz + 0.50);
    remapUVRect(kutsu, UV_ARCH.FOUNDATION);
    decorateGeometry(kutsu, 0.0, 0.95);
    parts.push(kutsu);

    const awningW = variant === 0 ? w * 0.94 : doorW + 0.64;
    const awningY = doorBaseY + doorH + 0.13;
    if (isHero) {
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

    const norenUV = (isHero || variant === 1) ? UV_ARCH_NOREN_SPLIT(true) : UV_ARCH_NOREN_SPLIT(false);
    const panelCount = 3;
    const totalNorenW = doorW * 0.92;
    const subW = (totalNorenW / panelCount) - 0.025;
    const norenH = 0.36;
    const norenTopY = awningY - 0.06;
    const norenZ = hz + 0.24;

    const rod = new THREE.CylinderGeometry(0.016, 0.016, totalNorenW + 0.12, 8, 1);
    rod.rotateZ(Math.PI * 0.5);
    rod.translate(0, norenTopY, norenZ);
    remapUVRect(rod, UV_ARCH.TIMBER);
    decorateGeometry(rod, 0.0, 0.85);
    parts.push(rod);

    for (let pIdx = 0; pIdx < panelCount; pIdx++) {
      const px = ((pIdx + 0.5) / panelCount - 0.5) * totalNorenW;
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

  function addSideAndBackDetails(parts, w, h, d, variant, isHero) {
    const hx = w * 0.5;
    const hz = d * 0.5;
    const winY = h * 0.56;

    const winL = createProjectingWindowAssembly(0.64, 0.58, variant !== 2, 0.085);
    winL.rotateY(-Math.PI * 0.5);
    winL.translate(-hx, winY, 0.06);
    parts.push(winL);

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

    const winB = createProjectingWindowAssembly(isHero ? 0.78 : 0.68, 0.60, true, 0.085);
    winB.rotateY(Math.PI);
    winB.translate(-w * 0.16, winY + 0.02, -hz);
    parts.push(winB);

    if (variant === 1) {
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

  function addHouseChimney(parts, x, baseH, totalTopY, z, isRound) {
    const chH = totalTopY - baseH * 0.55;
    const chCenterY = totalTopY - chH * 0.5;

    if (isRound) {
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

  const HOUSE_SMOKE_OFFSETS = [
    { x: 0.64, y: 2.94, z: -0.52 },
    { x: -0.68, y: 2.86, z: -0.54 },
    { x: 0.56, y: 3.18, z: -0.54 }
  ];

  function createHouseVariantGeometry(variant) {
    const parts = [];
    if (variant === 0) {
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
  // 3 Tree Species Geometries & Static Merged Perimeter Trees Mesh
  // -------------------------------------------------------------------------
  function createOrganicLeafCluster(radius, squashY, seedOffset, cx, cy, cz, canopyCenterY, subdivisions) {
    const geom = new THREE.IcosahedronGeometry(radius, subdivisions !== undefined ? subdivisions : 2);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const n =
        Math.sin(x * 4.3 + seedOffset) * 0.45 +
        Math.cos(y * 5.1 + seedOffset * 1.7) * 0.35 +
        Math.sin(z * 4.7 - seedOffset * 0.9) * 0.35;
      const disp = 1.0 + n * 0.16;
      pos.setXYZ(i, x * disp, y * disp * squashY, z * disp);
    }
    geom.translate(cx, cy, cz);
    computeWeldedVertexNormals(geom);
    remapUVRect(geom, UV_TREE.FOLIAGE);

    decorateGeometry(geom, 1.0, (vx, vy, vz, nx, ny, nz) => {
      const heightFactor = Math.max(0, Math.min(1, (vy - (canopyCenterY - 0.55)) / 1.25));
      const upFactor = ny * 0.5 + 0.5;
      const sunDot = Math.max(0, nx * 0.62 + ny * 0.57 + nz * 0.46);
      return 0.46 + 0.56 * (heightFactor * 0.42 + upFactor * 0.36 + sunDot * 0.22);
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
    decorateGeometry(cyl, 0.0, (vx, vy) => (vy < 0.08 ? 0.68 : 0.96));
    return cyl;
  }

  function createTreeSpeciesGeometry(speciesIdx) {
    const parts = [];
    if (speciesIdx === 0) {
      parts.push(createTaperedBranch(0, -0.06, 0, 0.03, 0.65, -0.02, 0.23, 0.16, 16));
      parts.push(createTaperedBranch(0.03, 0.62, -0.02, 0.0, 1.28, 0.0, 0.16, 0.13, 16));

      for (let r = 0; r < 3; r++) {
        const ang = (r / 3) * Math.PI * 2 + 0.35;
        parts.push(
          createTaperedBranch(
            Math.cos(ang) * 0.32, -0.06, Math.sin(ang) * 0.32,
            Math.cos(ang) * 0.06, 0.36, Math.sin(ang) * 0.06,
            0.09, 0.07, 10
          )
        );
      }

      const boughs = [
        [-0.58, 1.98, 0.34],
        [0.62, 2.06, 0.22],
        [-0.08, 2.12, -0.58]
      ];
      boughs.forEach((b) => {
        parts.push(createTaperedBranch(0, 1.22, 0, b[0], b[1], b[2], 0.11, 0.055, 16));
      });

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
      parts.push(createTaperedBranch(0, -0.06, 0, 0.08, 0.78, 0.04, 0.21, 0.145, 16));
      parts.push(createTaperedBranch(0.08, 0.74, 0.04, -0.06, 1.56, -0.03, 0.145, 0.105, 16));
      parts.push(createTaperedBranch(-0.06, 1.52, -0.03, 0.02, 2.30, 0.0, 0.105, 0.055, 14));

      for (let r = 0; r < 3; r++) {
        const ang = (r / 3) * Math.PI * 2 + 0.8;
        parts.push(
          createTaperedBranch(
            Math.cos(ang) * 0.30, -0.06, Math.sin(ang) * 0.30,
            Math.cos(ang) * 0.05, 0.30, Math.sin(ang) * 0.05,
            0.08, 0.06, 10
          )
        );
      }

      parts.push(createTaperedBranch(0.04, 0.92, 0.02, 0.56, 1.05, 0.18, 0.07, 0.035, 10));
      parts.push(createTaperedBranch(0.04, 0.95, 0.02, -0.52, 1.06, -0.24, 0.07, 0.035, 10));
      parts.push(createTaperedBranch(-0.04, 1.40, -0.02, -0.44, 1.52, 0.26, 0.06, 0.03, 10));
      parts.push(createTaperedBranch(-0.02, 1.82, 0.0, 0.34, 1.95, -0.18, 0.05, 0.025, 10));

      const pinePads = [
        [0.54, 1.05, 0.18, 0.56, 0.42, 1.3],
        [-0.50, 1.06, -0.22, 0.54, 0.42, 2.7],
        [0.02, 1.10, 0.48, 0.48, 0.40, 3.9],
        [-0.42, 1.52, 0.24, 0.50, 0.42, 5.2],
        [0.38, 1.54, -0.26, 0.48, 0.42, 6.4],
        [0.26, 1.95, -0.12, 0.44, 0.44, 7.8],
        [-0.22, 1.97, -0.16, 0.40, 0.44, 9.1],
        [0.02, 2.34, 0.0, 0.42, 0.48, 10.5]
      ];
      pinePads.forEach((p) => {
        parts.push(createOrganicLeafCluster(p[3], p[4], p[5], p[0], p[1], p[2], p[1]));
      });
    } else {
      const stems = [
        [-0.24, 0.68, 0.14],
        [0.26, 0.74, 0.10],
        [-0.04, 0.80, -0.24]
      ];
      stems.forEach((s) => {
        parts.push(createTaperedBranch(0, -0.06, 0, s[0], s[1], s[2], 0.065, 0.032, 10));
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

  // Build single merged static mesh for all 26 perimeter trees (14 broadleaf + 12 tiered pine)
  // Saves 2 draw calls (main + shadow) while baking per-tree aInstanceFoliageTint into vertex attributes!
  function createPerimeterTreesGeometry() {
    const broadleafCoords = [
      [-14.2, -11.4], [-9.2, -11.8], [-3.8, -11.6], [3.8, -11.7], [9.4, -11.5], [14.2, -11.2],
      [-14.4, -5.8], [-14.3, 0.4], [-14.1, 6.4],
      [14.4, -5.6], [14.3, 0.8], [14.0, 6.6],
      [-8.8, 13.8], [8.8, 13.8]
    ];

    const pineCoords = [
      [-11.8, -11.2], [-6.5, -11.9], [6.6, -11.8], [11.9, -11.1],
      [-14.0, -8.8], [14.0, -8.8],
      [-13.8, 3.4], [13.8, 3.5],
      [-12.6, 9.2], [12.6, 9.2],
      [-4.2, 13.7], [4.2, 13.7]
    ];

    const proto0 = createTreeSpeciesGeometry(0);
    const proto1 = createTreeSpeciesGeometry(1);
    const parts = [];
    const records = [];
    const dummy = new THREE.Object3D();
    const rand = makeRng(71933);

    const appendSpecies = (spIdx, proto, coords) => {
      coords.forEach((pt, idx) => {
        const sx = 0.84 + rand() * 0.42;
        const sy = 0.80 + rand() * 0.52;
        const sz = 0.84 + rand() * 0.42;
        const rotX = (rand() - 0.5) * 0.12;
        const rotZ = (rand() - 0.5) * 0.12;
        const rotY = rand() * Math.PI * 2;
        const baseY = sampleOuterTerrainHeight(pt[0], pt[1]);

        dummy.position.set(pt[0], baseY, pt[1]);
        dummy.rotation.set(rotX, rotY, rotZ);
        dummy.scale.set(sx, sy, sz);
        dummy.updateMatrix();

        const g = proto.clone();
        g.applyMatrix4(dummy.matrix);

        const warmShift = spIdx === 0 ? 0.90 + (idx % 4) * 0.08 : 0.74 + (idx % 3) * 0.07;
        const greenShift = spIdx === 0 ? 0.94 + (idx % 3) * 0.07 : 0.84 + (idx % 3) * 0.06;
        const blueShift = spIdx === 0 ? 0.82 + (idx % 3) * 0.06 : 0.78 + (idx % 2) * 0.07;
        assignConstantVec3Attr(g, 'aInstanceFoliageTint', [warmShift, greenShift, blueShift]);
        parts.push(g);

        records.push({ x: pt[0], z: pt[1], r: 1.05 * ((sx + sz) * 0.5) });
      });
    };

    appendSpecies(0, proto0, broadleafCoords);
    appendSpecies(1, proto1, pineCoords);

    proto0.dispose();
    proto1.dispose();
    return {
      geometry: mergeGeometries(parts),
      records
    };
  }

  // -------------------------------------------------------------------------
  // Perimeter Mortise-and-Rail Wooden Fences + Arched Canal Drum Footbridge
  // + Safe Wooden Yard Props (Hooped Rain Barrels, Firewood Racks, Plant Benches)
  // -------------------------------------------------------------------------
  function createFenceAndBridgeGeometry() {
    const parts = [];
    const aoRecords = [];
    const UV_WOOD = [0.02, 0.30, 0.98, 0.98];
    const UV_STONE = [0.04, 0.02, 0.96, 0.25];

    const addFenceRun = (x0, z0, x1, z1) => {
      const dx = x1 - x0;
      const dz = z1 - z0;
      const totalLen = Math.hypot(dx, dz);
      const ang = Math.atan2(-dz, dx);
      const numSpans = Math.max(1, Math.round(totalLen / 1.8));

      for (let i = 0; i <= numSpans; i++) {
        const t = i / numSpans;
        const px = x0 + dx * t;
        const pz = z0 + dz * t;

        const post = createRoundedBoxGeometry(0.13, 0.82, 0.13, 0.03, 2);
        post.rotateY(ang);
        post.translate(px, 0.37, pz);
        remapUVRect(post, UV_WOOD);
        decorateGeometry(post, 0.0, (vx, vy) => (vy < 0.08 ? 0.72 : 1.0));
        parts.push(post);

        const cap = createRoundedBoxGeometry(0.17, 0.05, 0.17, 0.02, 2);
        cap.rotateY(ang);
        cap.translate(px, 0.79, pz);
        remapUVRect(cap, UV_WOOD);
        decorateGeometry(cap, 0.0, 1.04);
        parts.push(cap);

        const brace = createRoundedBoxGeometry(0.24, 0.15, 0.26, 0.04, 2);
        brace.rotateY(ang);
        brace.translate(px, 0.035, pz);
        remapUVRect(brace, UV_STONE);
        decorateGeometry(brace, 0.0, 0.92);
        parts.push(brace);
      }

      [0.28, 0.58].forEach((ry) => {
        const rail = createRoundedBoxGeometry(totalLen + 0.06, 0.11, 0.07, 0.018, 2);
        rail.rotateY(ang);
        rail.translate((x0 + x1) * 0.5, ry, (z0 + z1) * 0.5);
        remapUVRect(rail, UV_WOOD, Math.max(1, Math.round(totalLen / 2.2)), 1);
        decorateGeometry(rail, 0.0, 0.95);
        parts.push(rail);
      });
    };

    // North, West, and East perimeter wooden fences
    addFenceRun(-12.6, -10.2, -1.8, -10.2);
    addFenceRun(1.8, -10.2, 12.6, -10.2);
    addFenceRun(-12.9, -9.6, -12.9, -3.6);
    addFenceRun(-12.9, 3.6, -12.9, 9.0);
    addFenceRun(12.9, -9.6, 12.9, -3.6);
    addFenceRun(12.9, 3.6, 12.9, 9.0);

    // Arched Wooden Drum Bridge
    const zStart = 9.95;
    const zEnd = 12.85;
    const spanZ = zEnd - zStart;
    const bridgeW = 2.54;
    const archHeight = (z) => Math.sin(Math.max(0, Math.min(1, (z - zStart) / spanZ)) * Math.PI) * 0.38;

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

    [-bridgeW * 0.5 + 0.08, bridgeW * 0.5 - 0.08].forEach((bx) => {
      const railSegs = 8;
      for (let s = 0; s < railSegs; s++) {
        const zA = zStart + (s / railSegs) * spanZ;
        const zB = zStart + ((s + 1) / railSegs) * spanZ;
        const yA = 0.14 + archHeight(zA);
        const yB = 0.14 + archHeight(zB);
        const segLen = Math.hypot(zB - zA, yB - yA);
        const pitch = -Math.atan2(yB - yA, zB - zA);

        const stringer = new THREE.BoxGeometry(0.11, 0.12, segLen + 0.03);
        stringer.rotateX(pitch);
        stringer.translate(bx, (yA + yB) * 0.5 - 0.04, (zA + zB) * 0.5);
        remapUVRect(stringer, UV_WOOD);
        decorateGeometry(stringer, 0.0, 0.86);
        parts.push(stringer);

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

      [10.12, 12.68].forEach((pz) => {
        const py = 0.14 + archHeight(pz);
        const oya = createRoundedBoxGeometry(0.15, 0.76, 0.15, 0.03, 2);
        oya.translate(bx, py + 0.30, pz);
        remapUVRect(oya, UV_WOOD);
        decorateGeometry(oya, 0.0, 0.98);
        parts.push(oya);
      });
    });

    // --- Wooden Everyday Yard Props (9 safe perimeter compound corners clear of all roads/houses across Stages 0..2) ---
    // 1) Hooped Wooden Rain Barrel (天水桶: dia 0.42m, height 0.46m, dark bamboo/iron hoops, dark water surface)
    const addWoodenBarrel = (wx, wz, rotY) => {
      const sub = [];
      const body = new THREE.CylinderGeometry(0.215, 0.185, 0.50, 14, 1);
      body.translate(0, 0.21, 0); // -0.04 .. +0.46m
      remapUVRect(body, UV_WOOD, 2, 1);
      decorateGeometry(body, 0.0, (x, y) => (y < 0.08 ? 0.66 : 0.96));
      sub.push(body);

      // 2 Dark braided hoops (タガ)
      [0.14, 0.35].forEach((hy, hi) => {
        const r = hi === 0 ? 0.197 : 0.212;
        const hoop = new THREE.TorusGeometry(r, 0.016, 6, 16);
        hoop.rotateX(Math.PI * 0.5);
        hoop.translate(0, hy, 0);
        remapUVRect(hoop, UV_WOOD);
        decorateGeometry(hoop, 0.0, [0.30, 0.26, 0.22]);
        sub.push(hoop);
      });

      // Recessed dark rainwater disc inside barrel rim
      const waterTop = new THREE.CylinderGeometry(0.185, 0.185, 0.02, 14, 1);
      waterTop.translate(0, 0.43, 0);
      remapUVRect(waterTop, UV_STONE);
      decorateGeometry(waterTop, 0.0, [0.16, 0.26, 0.30]);
      sub.push(waterTop);

      const m = mergeGeometries(sub);
      m.rotateY(rotY);
      m.translate(wx, 0, wz);
      parts.push(m);
      aoRecords.push({ x: wx, z: wz, r: 0.44 });
    };

    // 2) Stacked Firewood Rack on Timber Skids (薪束ラック: width 0.72m)
    const addFirewoodRack = (wx, wz, rotY) => {
      const sub = [];
      // Stone base skids + end posts + rooflet board
      [-0.28, 0.28].forEach((sx) => {
        const skid = createRoundedBoxGeometry(0.12, 0.10, 0.36, 0.02, 2);
        skid.translate(sx, 0.01, 0); // -0.04 .. +0.06m
        remapUVRect(skid, UV_STONE);
        decorateGeometry(skid, 0.0, 0.85);
        sub.push(skid);
      });
      [-0.35, 0.35].forEach((px) => {
        const post = new THREE.BoxGeometry(0.055, 0.54, 0.32);
        post.translate(px, 0.25, 0);
        remapUVRect(post, UV_WOOD);
        decorateGeometry(post, 0.0, 0.84);
        sub.push(post);
      });
      const rooflet = createRoundedBoxGeometry(0.84, 0.045, 0.44, 0.015, 2);
      rooflet.rotateX(0.14);
      rooflet.translate(0, 0.53, 0);
      remapUVRect(rooflet, UV_WOOD);
      decorateGeometry(rooflet, 0.0, 0.96);
      sub.push(rooflet);

      // 7 Split firewood logs in 2 stacked rows
      const logOffsets = [
        [-0.20, 0.13], [0.0, 0.13], [0.20, 0.13],
        [-0.21, 0.26], [-0.07, 0.27], [0.08, 0.26], [0.21, 0.27],
        [-0.12, 0.38], [0.10, 0.38]
      ];
      logOffsets.forEach((lo, li) => {
        const log = new THREE.CylinderGeometry(0.062, 0.066, 0.34, 7, 1);
        log.rotateX(Math.PI * 0.5);
        log.rotateZ((li % 3) * 0.35);
        log.translate(lo[0], lo[1], (li % 2 === 0 ? 0.01 : -0.01));
        remapUVRect(log, UV_WOOD);
        const shade = 0.82 + (li % 3) * 0.12;
        decorateGeometry(log, 0.0, [shade * 1.06, shade * 0.96, shade * 0.80]);
        sub.push(log);
      });

      const m = mergeGeometries(sub);
      m.rotateY(rotY);
      m.translate(wx, 0, wz);
      parts.push(m);
      aoRecords.push({ x: wx, z: wz, r: 0.56 });
    };

    // 3) Small Wooden Engawa Bench / Bonsai Plant Stand (木製縁台・鉢植え台)
    const addWoodenPlantBench = (wx, wz, rotY) => {
      const sub = [];
      const top = createRoundedBoxGeometry(0.82, 0.055, 0.38, 0.018, 2);
      top.translate(0, 0.29, 0);
      remapUVRect(top, UV_WOOD);
      decorateGeometry(top, 0.0, 0.98);
      sub.push(top);

      [[-0.32, -0.13], [0.32, -0.13], [-0.32, 0.13], [0.32, 0.13]].forEach((lp) => {
        const leg = new THREE.BoxGeometry(0.06, 0.34, 0.06);
        leg.translate(lp[0], 0.13, lp[1]); // -0.04 .. +0.30m
        remapUVRect(leg, UV_WOOD);
        decorateGeometry(leg, 0.0, 0.78);
        sub.push(leg);
      });

      // 2 Ceramic pots + lush green bonsai cushions atop bench
      [-0.20, 0.20].forEach((bx, bi) => {
        const pot = new THREE.CylinderGeometry(0.11, 0.08, 0.12, 10, 1);
        pot.translate(bx, 0.37, 0);
        remapUVRect(pot, UV_STONE);
        decorateGeometry(pot, 0.0, bi === 0 ? [0.42, 0.26, 0.18] : [0.32, 0.36, 0.38]);
        sub.push(pot);

        const plant = new THREE.IcosahedronGeometry(0.11, 1);
        plant.scale(1.15, 0.78, 1.05);
        plant.translate(bx, 0.46, 0);
        computeWeldedVertexNormals(plant);
        remapUVRect(plant, UV_STONE);
        decorateGeometry(plant, 0.0, bi === 0 ? [0.16, 0.36, 0.12] : [0.22, 0.42, 0.14]);
        sub.push(plant);
      });

      const m = mergeGeometries(sub);
      m.rotateY(rotY);
      m.translate(wx, 0, wz);
      parts.push(m);
      aoRecords.push({ x: wx, z: wz, r: 0.54 });
    };

    // All 9 perimeter garden coordinates verified > 1.8m from every road, house & porch in Stages 0, 1, 2
    addWoodenBarrel(-12.05, -9.25, 0.35);
    addFirewoodRack(-11.15, -9.45, 0.06);
    addFirewoodRack(11.45, -9.40, -0.08);
    addWoodenBarrel(12.15, 8.35, -0.45);
    addWoodenPlantBench(-12.15, 7.55, Math.PI * 0.5);
    addWoodenPlantBench(12.15, -6.55, -Math.PI * 0.5);
    addWoodenBarrel(-5.25, 9.25, 0.15);
    addWoodenPlantBench(5.35, 9.22, -0.05);
    addFirewoodRack(-8.65, -9.45, 0.02);

    return {
      geometry: mergeGeometries(parts),
      aoRecords
    };
  }

  // -------------------------------------------------------------------------
  // Stage Raised Cobblestone Roadbed (+0.042m), 3D Curbs, Canal Walls,
  // Stepping Stones + Mossy Garden Rock Groups (18) & Low Stone Lanterns (4)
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

  // Helper: Create an organic mossy garden fieldstone (野面石) rooted below ground
  function createMossyGardenRock(radius, squashY, seed, ox, oz) {
    const rock = new THREE.IcosahedronGeometry(radius, 1);
    const pos = rock.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const warp =
        1.0 +
        0.18 * Math.sin(x * 7.5 + seed) +
        0.14 * Math.cos(z * 8.2 - seed * 1.3) +
        0.10 * Math.sin(y * 9.0 + seed * 0.7);
      // Flatten bottom slightly while rooting -0.055m into soil
      const sy = y < 0 ? y * squashY * 0.78 : y * squashY;
      pos.setXYZ(i, x * warp * 1.12, sy * warp, z * warp * 0.96);
    }
    rock.translate(ox, radius * squashY * 0.52 - 0.055, oz);
    computeWeldedVertexNormals(rock);
    const UV_ASHLAR = [0.04, 0.04, 0.96, 0.46];
    remapUVRect(rock, UV_ASHLAR);
    // Mossy green-darkened base blending smoothly into sun-warmed stone top
    decorateGeometry(rock, 0.0, (vx, vy, vz, nx, ny) => {
      const hT = Math.max(0, Math.min(1, (vy + 0.02) / (radius * squashY * 1.25)));
      const mossMix = (1.0 - hT) * 0.65;
      const lit = 0.56 + hT * 0.36 + Math.max(0, ny) * 0.14;
      return [
        lit * (1.0 - mossMix * 0.38),
        lit * (1.0 + mossMix * 0.10),
        lit * (1.0 - mossMix * 0.44)
      ];
    });
    return rock;
  }

  // Helper: Low Garden Stone Lantern (置灯籠 / 雪見灯籠風: base + post + warm fire-box + wide笠石 + 宝珠, h ~ 0.74m)
  function createLowStoneLantern(wx, wz, rotY) {
    const UV_ASHLAR = [0.04, 0.04, 0.96, 0.46];
    const sub = [];

    // Grounded broad base stone (-0.05 .. +0.11m)
    const base = new THREE.CylinderGeometry(0.20, 0.25, 0.16, 8, 1);
    base.translate(0, 0.03, 0);
    remapUVRect(base, UV_ASHLAR);
    decorateGeometry(base, 0.0, (vx, vy) => (vy < 0.03 ? [0.46, 0.54, 0.42] : 0.88));
    sub.push(base);

    // Short cylindrical shaft (竿)
    const shaft = new THREE.CylinderGeometry(0.085, 0.10, 0.22, 10, 1);
    shaft.translate(0, 0.21, 0);
    remapUVRect(shaft, UV_ASHLAR);
    decorateGeometry(shaft, 0.0, 0.86);
    sub.push(shaft);

    // Middle platform (中台)
    const chudai = new THREE.CylinderGeometry(0.18, 0.12, 0.075, 6, 1);
    chudai.translate(0, 0.35, 0);
    remapUVRect(chudai, UV_ASHLAR);
    decorateGeometry(chudai, 0.0, 0.92);
    sub.push(chudai);

    // Hexagonal Firebox (火袋) with subtle warm candle-amber glow tint
    const hibukuro = new THREE.CylinderGeometry(0.125, 0.125, 0.16, 6, 1);
    hibukuro.translate(0, 0.46, 0);
    remapUVRect(hibukuro, UV_ASHLAR);
    decorateGeometry(hibukuro, 0.0, [1.22, 0.96, 0.62]);
    sub.push(hibukuro);

    // Broad hexagonal umbrella roof (笠石)
    const kasaPts = [
      new THREE.Vector2(0.001, 0.53),
      new THREE.Vector2(0.31, 0.53),
      new THREE.Vector2(0.29, 0.57),
      new THREE.Vector2(0.15, 0.66),
      new THREE.Vector2(0.05, 0.70),
      new THREE.Vector2(0.001, 0.70)
    ];
    const kasa = new THREE.LatheGeometry(kasaPts, 6);
    remapUVRect(kasa, UV_ASHLAR);
    decorateGeometry(kasa, 0.0, (vx, vy) => (vy < 0.55 ? 0.68 : 1.02));
    sub.push(kasa);

    // Top jewel finial (宝珠)
    const hoju = new THREE.IcosahedronGeometry(0.055, 1);
    hoju.scale(0.9, 1.25, 0.9);
    hoju.translate(0, 0.74, 0);
    computeWeldedVertexNormals(hoju);
    remapUVRect(hoju, UV_ASHLAR);
    decorateGeometry(hoju, 0.0, 0.98);
    sub.push(hoju);

    const lantern = mergeGeometries(sub);
    lantern.rotateY(rotY);
    lantern.translate(wx, 0, wz);
    return lantern;
  }

  function createStageMasonryGeometry(stageDef, hero, houses) {
    const parts = [];
    const propAORecords = [];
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

    // 2. 3D Rounded Cut-Stone Road Curbs
    const curbProto = createRoundedBoxGeometry(0.78, 0.125, 0.18, 0.038, 2);
    remapUVRect(curbProto, UV_ASHLAR);
    const nextRand = makeRng(17 + stageDef.id * 53);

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
          const hJitter = (nextRand() - 0.5) * 0.024;
          const yawJitter = (nextRand() - 0.5) * 0.07;
          const shade = 0.88 + nextRand() * 0.20;
          curb.rotateY(yaw + yawJitter);
          curb.translate(cx, 0.022 + hJitter, cz);
          decorateGeometry(curb, 0.0, shade);
          parts.push(curb);
        }
      });
    });

    // 3. Canal Stone Retaining Walls
    const wallProto = createRoundedBoxGeometry(1.56, 0.48, 0.42, 0.07, 2);
    remapUVRect(wallProto, UV_ASHLAR);
    for (let sx = -42.0; sx <= 42.0; sx += 1.62) {
      if (Math.abs(sx) < 1.38) continue;
      [10.04, 12.76].forEach((cz) => {
        const block = wallProto.clone();
        const shade = 0.86 + nextRand() * 0.20;
        block.translate(sx, 0.08 + (nextRand() - 0.5) * 0.02, cz);
        decorateGeometry(block, 0.0, shade);
        parts.push(block);
      });
    }

    // 4. Porch Stepping Stones + Side-Garden & Canal-Promenade Stepping Stone Trails (飛び石連なり)
    const stepProto = new THREE.CylinderGeometry(0.24, 0.26, 0.072, 9, 1);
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
              st.translate(sx, -0.004, sz); // -0.04m .. +0.032m
              decorateGeometry(st, 0.0, 0.94);
              parts.push(st);
            }
          });
        }
      });
    }

    // Strict safety check for decorative garden stone props (>0.88m from roads, >1.48m from buildings, >1.65m from porches/initial fan)
    const heroFwdX = hero ? Math.sin(hero.rotY) : 0;
    const heroFwdZ = hero ? Math.cos(hero.rotY) : 1;
    const heroFanCenterX = hero ? hero.x + heroFwdX * 1.15 : 0;
    const heroFanCenterZ = hero ? hero.z + heroFwdZ * 1.15 : 0;

    const isSafeGardenPropSpot = (wx, wz, extraClear) => {
      const clr = extraClear || 0;
      if (Math.abs(wx) > 12.25 || wz < -9.55 || wz > 9.35) return false;
      if (signedDistanceToRoads(wx, wz, roads) < 0.88 + clr) return false;
      if (hero) {
        if (Math.hypot(wx - hero.x, wz - hero.z) < 1.72 + clr) return false;
        if (Math.hypot(wx - hero.porchX, wz - hero.porchZ) < 1.85 + clr) return false;
        if (Math.hypot(wx - heroFanCenterX, wz - heroFanCenterZ) < 2.35 + clr) return false;
      }
      if (houses) {
        for (let i = 0; i < houses.length; i++) {
          const hs = houses[i];
          if (Math.hypot(wx - hs.x, wz - hs.z) < 1.50 + clr) return false;
          if (Math.hypot(wx - hs.porchX, wz - hs.porchZ) < 1.66 + clr) return false;
        }
      }
      return true;
    };

    // Garden stepping-stone trails along canal promenade & house side yards (3-5 stones per run)
    const trailRuns = [
      { x0: -9.4, z0: 8.85, dx: 0.62, dz: 0.04, count: 5 },
      { x0: 6.4, z0: 8.85, dx: 0.62, dz: -0.04, count: 5 },
      { x0: -7.8, z0: -8.35, dx: 0.60, dz: 0.08, count: 4 },
      { x0: 5.2, z0: -8.35, dx: 0.60, dz: -0.06, count: 4 }
    ];
    if (houses) {
      houses.slice(0, 4).forEach((hs, hi) => {
        const rx = Math.cos(hs.rotY);
        const rz = -Math.sin(hs.rotY);
        const fx = Math.sin(hs.rotY);
        const fz = Math.cos(hs.rotY);
        trailRuns.push({
          x0: hs.x + rx * (hi % 2 === 0 ? 1.68 : -1.68) - fx * 0.40,
          z0: hs.z + rz * (hi % 2 === 0 ? 1.68 : -1.68) - fz * 0.40,
          dx: -fx * 0.56 + rx * 0.12,
          dz: -fz * 0.56 + rz * 0.12,
          count: 3
        });
      });
    }
    trailRuns.forEach((tr, ti) => {
      for (let s = 0; s < tr.count; s++) {
        const sx = tr.x0 + tr.dx * s + ((s % 2) - 0.5) * 0.12;
        const sz = tr.z0 + tr.dz * s + (((s + ti) % 2) - 0.5) * 0.10;
        if (!isSafeGardenPropSpot(sx, sz, -0.04)) continue;
        const st = stepProto.clone();
        const scX = 0.88 + nextRand() * 0.34;
        const scZ = 0.78 + nextRand() * 0.28;
        st.scale(scX, 1.0, scZ);
        st.rotateY(nextRand() * Math.PI * 2);
        st.translate(sx, -0.004, sz); // top at +0.032m, bottom at -0.04m
        decorateGeometry(st, 0.0, 0.86 + nextRand() * 0.18);
        parts.push(st);
      }
    });

    // 5. Low Garden Stone Lanterns (置灯籠: 4 placed per stage near canal bridge approaches & fence corners)
    const placedPropPts = [];
    const isClearOfPlacedProps = (wx, wz, minDist) => {
      for (let i = 0; i < placedPropPts.length; i++) {
        if (Math.hypot(placedPropPts[i][0] - wx, placedPropPts[i][1] - wz) < minDist) return false;
      }
      return true;
    };

    const lanternCandidates = [
      [-2.15, 9.05], [2.15, 9.05],
      [-11.35, -8.35], [11.35, -8.35],
      [-11.45, 8.25], [11.45, 8.25],
      [-3.45, -8.65], [3.45, -8.65]
    ];
    let placedLanterns = 0;
    for (let i = 0; i < lanternCandidates.length && placedLanterns < 4; i++) {
      const [lx, lz] = lanternCandidates[i];
      if (!isSafeGardenPropSpot(lx, lz, 0.05) || !isClearOfPlacedProps(lx, lz, 1.8)) continue;
      parts.push(createLowStoneLantern(lx, lz, nextRand() * Math.PI));
      placedPropPts.push([lx, lz]);
      propAORecords.push({ x: lx, z: lz, r: 0.48 });
      placedLanterns++;
    }

    // 6. Mossy Garden Fieldstone Clusters (苔むした野面石・庭石組石: 18 parent+companion groups per stage)
    const rockCandidates = [];
    if (houses) {
      houses.forEach((hs) => {
        const rx = Math.cos(hs.rotY);
        const rz = -Math.sin(hs.rotY);
        const fx = Math.sin(hs.rotY);
        const fz = Math.cos(hs.rotY);
        rockCandidates.push(
          [hs.x + rx * 1.66 - fx * 0.95, hs.z + rz * 1.66 - fz * 0.95],
          [hs.x - rx * 1.66 - fx * 0.85, hs.z - rz * 1.66 - fz * 0.85],
          [hs.x - fx * 1.78 + rx * 0.72, hs.z - fz * 1.78 + rz * 0.72]
        );
      });
    }
    [
      [-10.6, 8.8], [-7.6, 8.9], [-4.1, 8.9], [4.1, 8.9], [7.6, 8.9], [10.6, 8.8],
      [-11.8, -6.4], [-11.7, -1.8], [-11.7, 4.6], [11.8, -6.2], [11.7, -1.6], [11.7, 4.8],
      [-9.8, -8.8], [-6.2, -8.9], [-2.5, -8.9], [2.5, -8.9], [6.2, -8.9], [9.8, -8.8],
      [-6.8, 0.2], [6.8, 0.2], [-8.8, 2.2], [8.8, 2.2]
    ].forEach((pt) => rockCandidates.push(pt));

    let placedRocks = 0;
    for (let i = 0; i < rockCandidates.length && placedRocks < 18; i++) {
      const [rx, rz] = rockCandidates[i];
      if (!isSafeGardenPropSpot(rx, rz, 0.0) || !isClearOfPlacedProps(rx, rz, 1.55)) continue;

      const rMain = 0.21 + nextRand() * 0.11; // 0.21..0.32m
      const sqMain = 0.58 + nextRand() * 0.18;
      parts.push(createMossyGardenRock(rMain, sqMain, i * 3.7 + 1.1, rx, rz));

      // Companion stone 1
      const a1 = nextRand() * Math.PI * 2;
      const d1 = rMain * 0.92 + 0.11;
      parts.push(
        createMossyGardenRock(
          0.14 + nextRand() * 0.06,
          0.60 + nextRand() * 0.15,
          i * 5.3 + 2.4,
          rx + Math.cos(a1) * d1,
          rz + Math.sin(a1) * d1
        )
      );

      // Optional 3rd small accent stone
      if (placedRocks % 2 === 0) {
        const a2 = a1 + 1.85;
        const d2 = rMain * 0.85 + 0.10;
        parts.push(
          createMossyGardenRock(
            0.11 + nextRand() * 0.05,
            0.62,
            i * 7.1 + 3.9,
            rx + Math.cos(a2) * d2,
            rz + Math.sin(a2) * d2
          )
        );
      }

      placedPropPts.push([rx, rz]);
      propAORecords.push({ x: rx, z: rz, r: rMain * 2.05 });
      placedRocks++;
    }

    curbProto.dispose();
    wallProto.dispose();
    stepProto.dispose();
    return {
      geometry: mergeGeometries(parts),
      propAORecords
    };
  }

  // -------------------------------------------------------------------------
  // 4-Species Stage Meadow Flora Geometry (520 Clusters = 440 Town + 80 Outskirts)
  //   1. Tall grass tufts (~220): 7-9 arched veined blades (h=0.22..0.40m, Q0 UV)
  //   2. Clover & broadleaf rosettes (~140): 5-7 spreading rounded leaves (h=0.05..0.11m, Q1 UV)
  //   3. 3D 5-petal cup spring wildflower clumps (~100): rosette + 3-5 stems + 3D flower cups (Q2/Q3 UV)
  //   4. Outskirts tall pampas/meadow clumps (~60+20): taller 9-blade tufts on outer basin slopes
  // -------------------------------------------------------------------------
  function createBladeRibbon(w0, h, lean, yaw, radOff, uvRect, shadeTop) {
    const [u0, v0, u1, v1] = uvRect;
    const pos = [];
    const uvs = [];
    const segs = 3;
    for (let s = 0; s < segs; s++) {
      const t0 = s / segs;
      const t1 = (s + 1) / segs;
      const y0 = -0.035 + t0 * (h + 0.035);
      const y1 = -0.035 + t1 * (h + 0.035);
      const z0 = t0 * t0 * lean;
      const z1 = t1 * t1 * lean;
      const hw0 = w0 * (1 - t0 * 0.86);
      const hw1 = w0 * (1 - t1 * 0.86);

      const vt0 = v0 + t0 * (v1 - v0);
      const vt1 = v0 + t1 * (v1 - v0);

      pos.push(
        -hw0, y0, z0, hw0, y0, z0, hw1, y1, z1,
        -hw0, y0, z0, hw1, y1, z1, -hw1, y1, z1,
        hw0, y0, z0, -hw0, y0, z0, -hw1, y1, z1,
        hw0, y0, z0, -hw1, y1, z1, hw1, y1, z1
      );
      uvs.push(
        u0, vt0, u1, vt0, u1, vt1,
        u0, vt0, u1, vt1, u0, vt1,
        u0, vt0, u1, vt0, u1, vt1,
        u0, vt0, u1, vt1, u0, vt1
      );
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.computeVertexNormals();
    g.rotateY(yaw);
    g.translate(Math.cos(yaw) * radOff, 0, Math.sin(yaw) * radOff);
    const topB = shadeTop || 1.04;
    decorateGeometry(g, 0.0, (vx, vy) => 0.44 + Math.max(0, Math.min(1, (vy + 0.02) / h)) * (topB - 0.44));
    return g;
  }

  function createCloverRosetteProto(leafCount, radius, height) {
    const parts = [];
    const [u0, v0, u1, v1] = UV_FLORA.CLOVER_LEAF;
    const um = (u0 + u1) * 0.5;
    const vm = (v0 + v1) * 0.5;

    for (let k = 0; k < leafCount; k++) {
      const yaw = (k / leafCount) * Math.PI * 2 + (k % 2) * 0.28;
      const rOut = radius * (0.82 + (k % 3) * 0.14);
      const yMid = height * (0.72 + (k % 2) * 0.28);
      const yTip = height * 0.38;
      const hw = rOut * 0.46;

      // Double-sided curved diamond-oval clover pad
      const p0 = [0, -0.02, 0.02];
      const pL = [-hw, yMid, rOut * 0.56];
      const pR = [hw, yMid, rOut * 0.56];
      const pT = [0, yTip, rOut];

      const pos = [
        p0[0], p0[1], p0[2], pR[0], pR[1], pR[2], pT[0], pT[1], pT[2],
        p0[0], p0[1], p0[2], pT[0], pT[1], pT[2], pL[0], pL[1], pL[2],
        p0[0], p0[1], p0[2], pT[0], pT[1], pT[2], pR[0], pR[1], pR[2],
        p0[0], p0[1], p0[2], pL[0], pL[1], pL[2], pT[0], pT[1], pT[2]
      ];
      const uvs = [
        um, v0, u1, vm, um, v1,
        um, v0, um, v1, u0, vm,
        um, v0, um, v1, u1, vm,
        um, v0, u0, vm, um, v1
      ];

      const leaf = new THREE.BufferGeometry();
      leaf.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      leaf.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      leaf.computeVertexNormals();
      leaf.rotateY(yaw);
      decorateGeometry(leaf, 0.0, (vx, vy) => (vy < 0.01 ? 0.52 : 0.96));
      parts.push(leaf);
    }
    return mergeGeometries(parts);
  }

  function createCupBlossomHead(cupRadius, stemX, stemY, stemZ, tiltX, tiltZ, flowerUV) {
    const [u0, v0, u1, v1] = flowerUV;
    const um = (u0 + u1) * 0.5;
    const vm = (v0 + v1) * 0.5;
    const du = (u1 - u0) * 0.48;
    const dv = (v1 - v0) * 0.48;

    const petals = 5;
    const pos = [];
    const uvs = [];
    const cBot = [0, 0, 0];

    for (let p = 0; p < petals; p++) {
      const a0 = (p / petals) * Math.PI * 2;
      const aM = ((p + 0.5) / petals) * Math.PI * 2;
      const a1 = ((p + 1) / petals) * Math.PI * 2;

      const rNotch = cupRadius * 0.66;
      const yRim = cupRadius * 0.54;
      const yNotch = cupRadius * 0.34;

      const pA = [Math.cos(a0) * rNotch, yNotch, Math.sin(a0) * rNotch];
      const pTip = [Math.cos(aM) * cupRadius, yRim, Math.sin(aM) * cupRadius];
      const pB = [Math.cos(a1) * rNotch, yNotch, Math.sin(a1) * rNotch];

      const uvA = [um + Math.cos(a0) * du * 0.68, vm + Math.sin(a0) * dv * 0.68];
      const uvTip = [um + Math.cos(aM) * du, vm + Math.sin(aM) * dv];
      const uvB = [um + Math.cos(a1) * du * 0.68, vm + Math.sin(a1) * dv * 0.68];

      // Upward inner cup & underside triangles
      pos.push(
        cBot[0], cBot[1], cBot[2], pB[0], pB[1], pB[2], pTip[0], pTip[1], pTip[2],
        cBot[0], cBot[1], cBot[2], pTip[0], pTip[1], pTip[2], pA[0], pA[1], pA[2],
        cBot[0], cBot[1], cBot[2], pTip[0], pTip[1], pTip[2], pB[0], pB[1], pB[2],
        cBot[0], cBot[1], cBot[2], pA[0], pA[1], pA[2], pTip[0], pTip[1], pTip[2]
      );
      uvs.push(
        um, vm, uvB[0], uvB[1], uvTip[0], uvTip[1],
        um, vm, uvTip[0], uvTip[1], uvA[0], uvA[1],
        um, vm, uvTip[0], uvTip[1], uvB[0], uvB[1],
        um, vm, uvA[0], uvA[1], uvTip[0], uvTip[1]
      );
    }

    const cup = new THREE.BufferGeometry();
    cup.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    cup.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    cup.computeVertexNormals();
    cup.rotateX(tiltX);
    cup.rotateZ(tiltZ);
    cup.translate(stemX, stemY, stemZ);
    decorateGeometry(cup, 0.0, 1.0);
    return cup;
  }

  function createWildflowerClumpProto(flowerUV) {
    const parts = [createCloverRosetteProto(5, 0.21, 0.065)];
    const stems = [
      { x: 0.0, y: 0.21, z: 0.02, r: 0.056, tx: 0.16, tz: -0.08 },
      { x: -0.08, y: 0.17, z: -0.05, r: 0.048, tx: -0.18, tz: 0.15 },
      { x: 0.09, y: 0.16, z: -0.03, r: 0.045, tx: 0.12, tz: -0.20 },
      { x: -0.03, y: 0.14, z: 0.09, r: 0.042, tx: 0.22, tz: 0.10 }
    ];
    stems.forEach((st, idx) => {
      parts.push(
        createBladeRibbon(
          0.016,
          st.y,
          Math.hypot(st.x, st.z),
          Math.atan2(st.z, st.x),
          0.0,
          UV_FLORA.GRASS_BLADE,
          0.92
        )
      );
      parts.push(createCupBlossomHead(st.r, st.x, st.y - 0.01, st.z, st.tx, st.tz, flowerUV));
      void idx;
    });
    return mergeGeometries(parts);
  }

  function createTallTuftProto(bladeCount, minH, maxH, baseW, spreadLean) {
    const parts = [];
    for (let b = 0; b < bladeCount; b++) {
      const yaw = (b / bladeCount) * Math.PI * 2 + (b % 2) * 0.31;
      const h = minH + ((b * 3) % 4) / 3 * (maxH - minH);
      const lean = spreadLean * (0.75 + (b % 3) * 0.24);
      parts.push(createBladeRibbon(baseW, h, lean, yaw, 0.032, UV_FLORA.GRASS_BLADE, 1.05));
    }
    return mergeGeometries(parts);
  }

  function createStageMeadowFloraGeometry(stageDef, hero, houses, treeList) {
    const protoTallGrass = createTallTuftProto(8, 0.22, 0.39, 0.030, 0.14);
    const protoClover = createCloverRosetteProto(6, 0.26, 0.085);
    const protoFlowerWhite = createWildflowerClumpProto(UV_FLORA.FLOWER_WHITE);
    const protoFlowerPink = createWildflowerClumpProto(UV_FLORA.FLOWER_PINK);
    const protoFlowerYellow = createWildflowerClumpProto(UV_FLORA.FLOWER_YELLOW);
    const protoOutskirtsPampas = createTallTuftProto(9, 0.34, 0.54, 0.036, 0.22);

    const parts = [];
    const dummy = new THREE.Object3D();
    const rand = makeRng(50971 + stageDef.id * 1103);
    const roads = stageDef.roads || [];

    const isClearInsideTown = (wx, wz) => {
      if (Math.abs(wx) > 13.0 || wz < -10.5 || wz > 9.65) return false;
      if (signedDistanceToRoads(wx, wz, roads) < 0.20) return false;
      if (hero) {
        if (Math.abs(wx - hero.x) < 1.50 && Math.abs(wz - hero.z) < 1.44) return false;
        if (Math.hypot(wx - hero.porchX, wz - hero.porchZ) < 1.32) return false;
      }
      if (houses) {
        for (let i = 0; i < houses.length; i++) {
          const h = houses[i];
          if (Math.abs(wx - h.x) < 1.26 && Math.abs(wz - h.z) < 1.22) return false;
          if (Math.hypot(wx - h.porchX, wz - h.porchZ) < 1.12) return false;
        }
      }
      return true;
    };

    const stampProto = (proto, x, y, z, sx, sy, rotY, tintMul) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set((rand() - 0.5) * 0.10, rotY, (rand() - 0.5) * 0.10);
      dummy.scale.set(sx, sy, sx);
      dummy.updateMatrix();

      const g = proto.clone();
      g.applyMatrix4(dummy.matrix);
      if (tintMul) {
        const col = g.attributes.color;
        for (let i = 0; i < col.count; i++) {
          col.setXYZ(
            i,
            col.getX(i) * tintMul[0],
            col.getY(i) * tintMul[1],
            col.getZ(i) * tintMul[2]
          );
        }
      }
      parts.push(g);
    };

    // 1. Place 440 inside-town flora clusters (210 tall grass + 135 clover rosettes + 95 3D cup blossoms)
    let townPlaced = 0;
    let attempts = 0;
    while (townPlaced < 440 && attempts < 4500) {
      attempts++;
      let gx, gz;
      const mode = attempts % 4;

      if (mode === 0 && houses && houses.length > 0) {
        // Near house stone foundations & garden corners
        const h = attempts % 5 === 0 && hero ? hero : houses[attempts % houses.length];
        const ang = rand() * Math.PI * 2;
        const dist = 1.34 + rand() * 0.85;
        gx = h.x + Math.cos(ang) * dist;
        gz = h.z + Math.sin(ang) * dist;
      } else if (mode === 1) {
        // Along wooden fences & moist canal bank
        const band = attempts % 3;
        if (band === 0) {
          gx = (rand() * 2 - 1) * 12.4;
          gz = -10.1 + rand() * 1.35;
        } else if (band === 1) {
          gx = (rand() * 2 - 1) * 12.2;
          gz = 8.45 + rand() * 1.15;
        } else {
          gx = (rand() > 0.5 ? 1 : -1) * (11.6 + rand() * 1.15);
          gz = -9.4 + rand() * 18.2;
        }
      } else if (mode === 2) {
        // Outside cobblestone road curbs
        const rd = roads[attempts % roads.length];
        const t = rand();
        const side = rand() > 0.5 ? 1 : -1;
        const dx = rd.x2 - rd.x1;
        const dz = rd.z2 - rd.z1;
        const len = Math.hypot(dx, dz) || 1;
        const off = rd.w * 0.5 + 0.24 + rand() * 0.95;
        gx = rd.x1 + dx * t + (-dz / len) * side * off;
        gz = rd.z1 + dz * t + (dx / len) * side * off;
      } else {
        // Around tree roots & sunlit meadow yards
        if (rand() < 0.55 && treeList && treeList.length > 0) {
          const tr = treeList[attempts % treeList.length];
          const ang = rand() * Math.PI * 2;
          const dist = 0.35 + rand() * 1.15;
          gx = tr.x + Math.cos(ang) * dist;
          gz = tr.z + Math.sin(ang) * dist;
        } else {
          gx = (rand() * 2 - 1) * 12.5;
          gz = -9.8 + rand() * 19.0;
        }
      }

      if (!isClearInsideTown(gx, gz)) continue;

      const rotY = rand() * Math.PI * 2;
      const gWarm = 0.84 + rand() * 0.30;
      const gGreen = 0.88 + rand() * 0.24;
      const gBlue = 0.78 + rand() * 0.24;

      if (townPlaced < 210) {
        // Tall grass tufts (concentrated along fences, canal, house corners & tree roots)
        stampProto(protoTallGrass, gx, 0.0, gz, 0.82 + rand() * 0.48, 0.80 + rand() * 0.52, rotY, [gWarm, gGreen, gBlue]);
      } else if (townPlaced < 345) {
        // Low spreading clover & broadleaf rosettes
        stampProto(protoClover, gx, 0.0, gz, 0.82 + rand() * 0.46, 0.85 + rand() * 0.40, rotY, [gWarm, gGreen, gBlue]);
      } else {
        // 3D 5-petal cup spring wildflower clumps (white clover, renge pink-violet, dandelion yellow)
        const fType = townPlaced % 5;
        const fProto = fType <= 1 ? protoFlowerWhite : fType <= 3 ? protoFlowerPink : protoFlowerYellow;
        stampProto(fProto, gx, 0.0, gz, 0.85 + rand() * 0.42, 0.85 + rand() * 0.44, rotY, null);
      }
      townPlaced++;
    }

    // 2. Place 80 outskirts basin flora clusters (60 tall pampas/meadow clumps + 20 wildflower/clover clumps)
    // Snapped directly to sampleOuterTerrainHeight(gx, gz) at r = 13.4 .. 23.5m to bridge foreground & mid-ground
    let outerPlaced = 0;
    let outerTries = 0;
    while (outerPlaced < 80 && outerTries < 900) {
      outerTries++;
      const ang = -Math.PI * 1.15 + rand() * Math.PI * 1.30; // North, West, East basin arcs visible to camera
      const rad = 13.5 + rand() * 10.2;
      const gx = Math.cos(ang) * rad * 1.10;
      const gz = Math.sin(ang) * rad * 0.94 - 0.5;
      if (gz > 9.4 && gz < 13.4) continue; // Skip canal trench
      if (Math.abs(gx) < 13.2 && Math.abs(gz) < 10.6) continue;

      const gy = sampleOuterTerrainHeight(gx, gz);
      const rotY = rand() * Math.PI * 2;
      if (outerPlaced < 60) {
        const tint = [0.80 + rand() * 0.26, 0.86 + rand() * 0.22, 0.74 + rand() * 0.22];
        stampProto(protoOutskirtsPampas, gx, gy, gz, 0.88 + rand() * 0.52, 0.86 + rand() * 0.48, rotY, tint);
      } else {
        const fProto = outerPlaced % 2 === 0 ? protoFlowerWhite : protoFlowerYellow;
        stampProto(fProto, gx, gy, gz, 1.05 + rand() * 0.35, 1.05 + rand() * 0.35, rotY, null);
      }
      outerPlaced++;
    }

    protoTallGrass.dispose();
    protoClover.dispose();
    protoFlowerWhite.dispose();
    protoFlowerPink.dispose();
    protoFlowerYellow.dispose();
    protoOutskirtsPampas.dispose();

    return mergeGeometries(parts);
  }

  // -------------------------------------------------------------------------
  // 3-Head-Tall Villager & Bamboo-Basket Carrier (~860 triangles)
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

    const collar = new THREE.TorusGeometry(0.132, 0.025, 3, 8);
    collar.rotateX(Math.PI * 0.5 + 0.14);
    collar.translate(0, 0.73, 0.02);
    remapUVRect(collar, UV_VILLAGER.COLLAR);
    decorateGeometry(collar, 0.0, 1.0);
    parts.push(collar);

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
  // 5 Escalating 2x-Volume Gift Geometries + Mizuhiki + Smoke + Brass Finials
  // -------------------------------------------------------------------------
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

  function createWatermelonGeometry() {
    const body = new THREE.SphereGeometry(0.42, 32, 24);
    body.scale(1.04, 0.94, 1.04);
    body.translate(0, 0.39, 0);

    const stem = new THREE.TorusGeometry(0.065, 0.018, 12, 22, Math.PI * 1.35);
    stem.rotateZ(Math.PI * 0.2);
    stem.translate(0.02, 0.79, 0);

    return mergeGeometries([body, stem]);
  }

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

  function createBrassPostFinialGeometry() {
    const raw = [
      [0.001, 0.0], [0.11, 0.0], [0.10, 0.14], [0.13, 0.18],
      [0.095, 0.24], [0.165, 0.38], [0.145, 0.50], [0.065, 0.62], [0.001, 0.70]
    ];
    const pts = raw.map((p) => new THREE.Vector2(p[0], p[1]));
    return new THREE.LatheGeometry(pts, 24);
  }

  // -------------------------------------------------------------------------
  // Wide Continuous World Terrain (160m x 160m, 112x112 segments)
  //   - Smoothly rises into Layer 1 Satoyama foothills with reduced artificial stepping
  //   - Linear sRGB vertex color modulation (sunlit grass <-> valley shadow <-> bund earth)
  // -------------------------------------------------------------------------
  function sampleOuterTerrainHeight(x, z) {
    const canalDist = Math.abs(z - 11.4);
    let canalDip = 0;
    if (canalDist < 1.85 && Math.abs(x) < 68) {
      const t = Math.max(0, Math.min(1, (1.85 - canalDist) / 0.55));
      canalDip = -0.32 * (t * t * (3 - 2 * t));
    }

    const dx = Math.max(0, Math.abs(x) - 15.0);
    const dz = Math.max(0, Math.abs(z) - 12.4);
    const outDist = Math.hypot(dx, dz);

    let hillY = 0;
    if (outDist > 1.2) {
      const s = Math.min(1, (outDist - 1.2) / 42.0);
      const smoothRise = s * s * (3 - 2 * s);
      const undulation =
        0.54 +
        0.25 * Math.sin(x * 0.085 + 0.6) * Math.cos(z * 0.075 - 0.4) +
        0.14 * Math.sin((x + z) * 0.14) +
        0.09 * Math.cos(x * 0.17 - z * 0.12);
      const rawH = smoothRise * 4.5 * undulation;
      // Subtle 18% paddy-terrace inflection + 82% smooth continuous foothill slope
      const stepped = Math.floor(rawH * 1.6) / 1.6;
      const frac = rawH * 1.6 - stepped * 1.6;
      const steppedPart = stepped + Math.pow(Math.max(0, frac), 2.1) / 1.6;
      const softStep = steppedPart * 0.18 + rawH * 0.82;

      const canalValleyMask = canalDist < 4.5 ? Math.max(0, (canalDist - 1.9) / 2.6) : 1.0;
      hillY = softStep * canalValleyMask;
    }

    return hillY + canalDip;
  }

  function createWideTerrainGeometry(oklchThreeColor) {
    void oklchThreeColor;
    const W = 160;
    const D = 160;
    const segs = 112;
    const geom = new THREE.PlaneGeometry(W, D, segs, segs);
    geom.rotateX(-Math.PI * 0.5);

    const pos = geom.attributes.position;
    const uv = geom.attributes.uv;
    const colArr = new Float32Array(pos.count * 3);

    // Linear sRGB multiplicative modulation targets for outer meadow texel:
    // Valley shadow [0.62, 0.68, 0.58] <-> Sunlit meadow [1.05, 1.03, 0.90] <-> Paddy bund earth [0.85, 0.74, 0.58]
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = sampleOuterTerrainHeight(x, z);
      pos.setY(i, y);

      const u = (x + 16) / 32;
      const v = 1.0 - (z + 14) / 28;
      uv.setXY(i, u, v);

      const outR = Math.hypot(Math.max(0, Math.abs(x) - 14.5), Math.max(0, Math.abs(z) - 12.2));
      if (outR <= 0.5) {
        colArr[i * 3] = 1.0;
        colArr[i * 3 + 1] = 1.0;
        colArr[i * 3 + 2] = 1.0;
      } else {
        const blend = Math.min(1, (outR - 0.5) / 8.5);
        const macroSun = 0.5 + 0.5 * Math.sin(x * 0.095 + 0.5) * Math.cos(z * 0.085 - 0.3);
        const bundWave = Math.max(0, Math.sin(x * 0.21 + z * 0.07) * Math.cos(z * 0.24 - x * 0.05) - 0.52) / 0.48;

        let mr = 0.62 + macroSun * (1.05 - 0.62);
        let mg = 0.68 + macroSun * (1.03 - 0.68);
        let mb = 0.58 + macroSun * (0.90 - 0.58);

        // Darken foothill fringe where Layer 1 Satoyama hills rise (outR > 26m) for seamless valley pocket
        const hillFootDark = outR > 26 ? Math.min(0.28, ((outR - 26) / 18) * 0.28) : 0;
        mr *= (1.0 - hillFootDark);
        mg *= (1.0 - hillFootDark * 0.92);
        mb *= (1.0 - hillFootDark);

        // Subtle warm paddy-path earth modulation streaks
        if (bundWave > 0.01 && y < 2.2) {
          const bw = bundWave * 0.55;
          mr = mr * (1 - bw) + 0.85 * bw;
          mg = mg * (1 - bw) + 0.74 * bw;
          mb = mb * (1 - bw) + 0.58 * bw;
        }

        colArr[i * 3] = 1.0 * (1 - blend) + mr * blend;
        colArr[i * 3 + 1] = 1.0 * (1 - blend) + mg * blend;
        colArr[i * 3 + 2] = 1.0 * (1 - blend) + mb * blend;
      }
    }

    geom.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    geom.computeVertexNormals();
    return geom;
  }

  // -------------------------------------------------------------------------
  // 【弱点1対応】Outskirts Forest Geometry (36 Multi-Tier Scalloped Conifers +
  //  12 Broadleaf Coppice Trees + 6 Undulating Trimmed Hedgerows + Terrain AO Skirts)
  //  Shares this.matTreeAtlas (1024x1024 leaf/bark PBR + Sobel normalMap + roughnessMap)
  // -------------------------------------------------------------------------
  function createTerrainSkirtMound(cx, cz, radius, sides, innerCol, outerCol, uvRect) {
    const pos = [];
    const uvs = [];
    const cols = [];
    const [u0, v0, u1, v1] = uvRect;
    const um = (u0 + u1) * 0.5;
    const vm = (v0 + v1) * 0.5;
    const du = (u1 - u0) * 0.45;
    const dv = (v1 - v0) * 0.45;

    const cy = sampleOuterTerrainHeight(cx, cz) + 0.032;

    for (let s = 0; s < sides; s++) {
      const a0 = (s / sides) * Math.PI * 2;
      const a1 = ((s + 1) / sides) * Math.PI * 2;
      const r0 = radius * (0.92 + (s % 2) * 0.14);
      const r1 = radius * (0.92 + ((s + 1) % 2) * 0.14);
      const x0 = cx + Math.cos(a0) * r0;
      const z0 = cz + Math.sin(a0) * r0;
      const x1 = cx + Math.cos(a1) * r1;
      const z1 = cz + Math.sin(a1) * r1;
      const y0 = sampleOuterTerrainHeight(x0, z0) + 0.022;
      const y1 = sampleOuterTerrainHeight(x1, z1) + 0.022;

      // CCW upward-facing triangle: center -> (a1) -> (a0)
      pos.push(cx, cy, cz, x1, y1, z1, x0, y0, z0);
      uvs.push(
        um, vm,
        um + Math.cos(a1) * du, vm + Math.sin(a1) * dv,
        um + Math.cos(a0) * du, vm + Math.sin(a0) * dv
      );
      cols.push(
        innerCol[0], innerCol[1], innerCol[2],
        outerCol[0], outerCol[1], outerCol[2],
        outerCol[0], outerCol[1], outerCol[2]
      );
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.computeVertexNormals();
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.setAttribute('aTintMask', new THREE.Float32BufferAttribute(new Float32Array(sides * 3), 1));
    return g;
  }

  // Indexed multi-tier scalloped bell-curve Sugi/Hinoki conifer (ZERO raw ConeGeometry!)
  function createDistantConiferGeometry(sc, tiers, seedPhase, foliageTint) {
    const parts = [];

    // 1. Root-flared bark trunk embedded -0.24m below ground so sloped hillsides never float
    const trunkH = 1.45 * sc;
    const trunk = new THREE.CylinderGeometry(0.08 * sc, 0.21 * sc, trunkH, 7, 1);
    trunk.translate(0, trunkH * 0.5 - 0.24, 0);
    remapUVRect(trunk, UV_TREE.BARK);
    decorateGeometry(trunk, 0.0, (vx, vy) => (vy < 0.25 * sc ? 0.55 : 0.88));
    assignConstantVec3Attr(trunk, 'aInstanceFoliageTint', foliageTint);
    parts.push(trunk);

    // 2. 3 to 4 asymmetric scalloped bell-curve branch tiers built on an indexed cylinder-skirt lattice
    const radialSegs = 9;
    const heightSegs = 3;
    const [fu0, fv0, fu1, fv1] = UV_TREE.FOLIAGE;
    const fdu = fu1 - fu0;
    const fdv = fv1 - fv0;

    for (let tier = 0; tier < tiers; tier++) {
      const tierFrac = tier / Math.max(1, tiers - 1);
      const yBase = (0.58 + tier * 0.72) * sc;
      const tierH = (1.55 - tierFrac * 0.34) * sc;
      const rBase = (1.14 - tierFrac * 0.44) * sc;
      const phase = seedPhase + tier * 1.95;
      const offX = Math.sin(phase * 1.3) * 0.065 * sc * (1 - tierFrac * 0.5);
      const offZ = Math.cos(phase * 1.7) * 0.065 * sc * (1 - tierFrac * 0.5);

      const cols = radialSegs + 1;
      const rows = heightSegs + 2; // row 0 = tucked dark underside lip, rows 1..heightSegs+1 = scalloped bell outer skirt
      const vCount = cols * rows;
      const posArr = new Float32Array(vCount * 3);
      const uvArr = new Float32Array(vCount * 2);
      const indices = [];

      for (let r = 0; r < rows; r++) {
        const isUnderside = r === 0;
        const t = isUnderside ? 0.0 : (r - 1) / heightSegs; // 0 at outer branch tips -> 1 at tier apex

        for (let c = 0; c < cols; c++) {
          const cWrap = c % radialSegs; // exact seam closure so indexed normals are smooth across 2*PI!
          const theta = (cWrap / radialSegs) * Math.PI * 2;
          const uLinear = c / radialSegs;

          const lobe =
            0.18 * Math.sin(theta * 5 + phase) +
            0.11 * Math.cos(theta * 3 - phase * 1.4);

          let rad, vy;
          if (isUnderside) {
            rad = rBase * 0.34;
            vy = yBase + 0.04 * sc;
          } else {
            // Concave-flared bell curve r(t) = rBase * (1 - t)^0.80 with scalloped bough lobes & natural droop
            const bell = Math.pow(Math.max(0.015, 1.0 - t), 0.80);
            const scallopAmp = Math.max(0, 1.0 - t / 0.65);
            rad = rBase * bell * (1.0 + lobe * scallopAmp);
            if (t >= 0.99) rad = 0.02 * sc;
            const droop = 0.12 * sc * lobe * (1.0 - t);
            vy = yBase + t * tierH - droop;
          }

          const vx = offX + Math.cos(theta) * rad;
          const vz = offZ + Math.sin(theta) * rad;
          const vi = r * cols + c;
          posArr[vi * 3] = vx;
          posArr[vi * 3 + 1] = vy;
          posArr[vi * 3 + 2] = vz;

          const rawU = fractPos(uLinear * 1.6);
          const rawV = fractPos((isUnderside ? 0.02 : 0.12 + t * 0.86) * 1.4);
          uvArr[vi * 2] = fu0 + rawU * fdu;
          uvArr[vi * 2 + 1] = fv0 + rawV * fdv;
        }
      }

      for (let r = 0; r < rows - 1; r++) {
        for (let c = 0; c < radialSegs; c++) {
          const a = r * cols + c;
          const b = a + 1;
          const d = (r + 1) * cols + c;
          const e = d + 1;
          // Outward-facing CCW winding (verified: cross((d-a), (b-a)) points radially outward & upward!)
          indices.push(a, e, b);
          indices.push(a, d, e);
        }
      }

      const tierGeom = new THREE.BufferGeometry();
      tierGeom.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
      tierGeom.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
      tierGeom.setIndex(indices);
      tierGeom.computeVertexNormals();

      // Bake inter-tier ambient occlusion (upper tier overhang + underside shadow 0.38..0.48) & sunlight directional shading
      const norm = tierGeom.attributes.normal;
      const colArr = new Float32Array(vCount * 3);
      const maskArr = new Float32Array(vCount);
      const hasUpperOverhang = tier < tiers - 1;

      for (let r = 0; r < rows; r++) {
        const isUnderside = r === 0;
        const t = isUnderside ? 0.0 : (r - 1) / heightSegs;
        for (let c = 0; c < cols; c++) {
          const vi = r * cols + c;
          const nx = norm.getX(vi);
          const ny = norm.getY(vi);
          const nz = norm.getZ(vi);

          const sunDot = nx * 0.62 + ny * 0.57 + nz * 0.46;
          let shade;
          if (isUnderside || ny < -0.05) {
            shade = 0.38 + Math.max(0, (ny + 0.6) * 0.14); // 0.38..0.46 deep under-bough shadow
          } else {
            shade = 0.64 + Math.max(0, sunDot) * 0.46; // 0.64 shaded flank -> 1.10 sunlit bough crest
            if (hasUpperOverhang && t > 0.52) {
              const occ = ((t - 0.52) / 0.48) * 0.42;
              shade *= (1.0 - occ);
            }
          }
          colArr[vi * 3] = shade;
          colArr[vi * 3 + 1] = shade;
          colArr[vi * 3 + 2] = shade;
          maskArr[vi] = 1.0;
        }
      }

      tierGeom.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
      tierGeom.setAttribute('aTintMask', new THREE.BufferAttribute(maskArr, 1));
      assignConstantVec3Attr(tierGeom, 'aInstanceFoliageTint', foliageTint);
      parts.push(tierGeom);
    }

    return mergeGeometries(parts);
  }

  // Mid-ground broadleaf coppice tree (2 trunks + 4 welded smooth leaf masses)
  function createDistantBroadleafGeometry(sc, seedPhase, foliageTint) {
    const parts = [];
    const t1 = createTaperedBranch(0, -0.24, 0, -0.22 * sc, 1.35 * sc, 0.08 * sc, 0.16 * sc, 0.08 * sc, 7);
    const t2 = createTaperedBranch(0.04 * sc, -0.20, 0, 0.28 * sc, 1.42 * sc, -0.10 * sc, 0.13 * sc, 0.07 * sc, 7);
    assignConstantVec3Attr(t1, 'aInstanceFoliageTint', foliageTint);
    assignConstantVec3Attr(t2, 'aInstanceFoliageTint', foliageTint);
    parts.push(t1, t2);

    const puffs = [
      [-0.36 * sc, 1.56 * sc, 0.14 * sc, 0.62 * sc, 0.72],
      [0.38 * sc, 1.62 * sc, -0.12 * sc, 0.64 * sc, 0.70],
      [-0.02 * sc, 1.98 * sc, 0.04 * sc, 0.68 * sc, 0.74],
      [0.06 * sc, 1.44 * sc, -0.36 * sc, 0.52 * sc, 0.68]
    ];
    puffs.forEach((pf, pi) => {
      const cl = createOrganicLeafCluster(pf[3], pf[4], seedPhase + pi * 2.1, pf[0], pf[1], pf[2], 1.65 * sc, 1);
      assignConstantVec3Attr(cl, 'aInstanceFoliageTint', foliageTint);
      parts.push(cl);
    });

    return mergeGeometries(parts);
  }

  function createOutskirtsForestGeometry(oklchThreeColor) {
    const parts = [];
    const rand = makeRng(2026331);
    const dummy = new THREE.Object3D();

    const moundInner = oklchLinearArray(oklchThreeColor, 0.22, 0.075, 142);
    const moundOuter = oklchLinearArray(oklchThreeColor, 0.78, 0.105, 134);

    // Natural clustered grove centers across North, NW, NE, West & East outskirts basin (r = 18.5 .. 41.0m)
    // Total: 36 Sugi/Hinoki conifers + 12 Broadleaf coppice trees = 48 trees (zero uniform angular ring!)
    const groveDefs = [
      // NW cedar grove behind western houses
      { cx: -21.5, cz: -19.5, spread: 3.6, conifers: 5, broadleafs: 1 },
      { cx: -14.2, cz: -26.5, spread: 3.8, conifers: 4, broadleafs: 2 },
      // North central valley & shrine-grove cluster
      { cx: -6.8, cz: -28.2, spread: 3.4, conifers: 4, broadleafs: 1 },
      { cx: 1.5, cz: -29.8, spread: 3.6, conifers: 5, broadleafs: 1 },
      { cx: 9.2, cz: -27.2, spread: 3.5, conifers: 4, broadleafs: 2 },
      // NE cedar & coppice slope
      { cx: 18.8, cz: -21.5, spread: 3.8, conifers: 5, broadleafs: 1 },
      // West hillside windbreak & homestead trees
      { cx: -27.5, cz: -12.8, spread: 3.5, conifers: 3, broadleafs: 1 },
      { cx: -29.2, cz: -1.5, spread: 3.6, conifers: 2, broadleafs: 2 },
      // East hillside windbreak & homestead trees
      { cx: 27.8, cz: -12.2, spread: 3.5, conifers: 2, broadleafs: 1 },
      { cx: 29.4, cz: 0.8, spread: 3.5, conifers: 2, broadleafs: 0 }
    ];

    const placedTrees = [];
    let treeSerial = 0;

    groveDefs.forEach((gr, gIdx) => {
      const totalInGrove = gr.conifers + gr.broadleafs;
      for (let k = 0; k < totalInGrove; k++) {
        const isConifer = k < gr.conifers;
        let tx = gr.cx;
        let tz = gr.cz;
        for (let attempt = 0; attempt < 12; attempt++) {
          const ang = (k / totalInGrove) * Math.PI * 2 + rand() * 1.45 + gIdx * 0.7;
          const dist = (0.28 + rand() * 0.85) * gr.spread;
          const candX = gr.cx + Math.cos(ang) * dist;
          const candZ = gr.cz + Math.sin(ang) * dist * 0.88;
          let clash = false;
          for (let p = 0; p < placedTrees.length; p++) {
            if (Math.hypot(placedTrees[p][0] - candX, placedTrees[p][1] - candZ) < 1.85) {
              clash = true;
              break;
            }
          }
          tx = candX;
          tz = candZ;
          if (!clash) break;
        }
        placedTrees.push([tx, tz]);

        const sc = 0.74 + rand() * 0.72; // 0.74 .. 1.46
        const ty = sampleOuterTerrainHeight(tx, tz);
        const tiltX = (rand() - 0.5) * 0.095; // +/- ~0.05 rad
        const tiltZ = (rand() - 0.5) * 0.095;
        const rotY = rand() * Math.PI * 2;
        const seedPhase = treeSerial * 1.73 + 0.5;

        let treeGeom;
        if (isConifer) {
          // Deep Japanese Sugi/Hinoki forest Linear tint [0.54..0.72, 0.66..0.84, 0.50..0.64] (zero mint hue!)
          const tint = [
            0.54 + rand() * 0.18,
            0.66 + rand() * 0.18,
            0.50 + rand() * 0.14
          ];
          const tiers = 3 + (treeSerial % 2);
          treeGeom = createDistantConiferGeometry(sc, tiers, seedPhase, tint);
        } else {
          // Spring coppice broadleaf Linear tint [0.86..1.04, 0.92..1.06, 0.72..0.86]
          const tint = [
            0.86 + rand() * 0.18,
            0.92 + rand() * 0.14,
            0.72 + rand() * 0.14
          ];
          treeGeom = createDistantBroadleafGeometry(sc * 0.92, seedPhase, tint);
        }

        dummy.position.set(tx, ty, tz);
        dummy.rotation.set(tiltX, rotY, tiltZ);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        treeGeom.applyMatrix4(dummy.matrix);
        parts.push(treeGeom);

        // Terrain-conforming octagonal mossy root AO mound skirt (prevents floating outside shadow frustum)
        const skirt = createTerrainSkirtMound(tx, tz, 0.78 * sc, 10, moundInner, moundOuter, UV_TREE.FOLIAGE);
        assignConstantVec3Attr(skirt, 'aInstanceFoliageTint', [1, 1, 1]);
        parts.push(skirt);

        treeSerial++;
      }
    });

    // 6 Organic undulating multi-lobe trimmed hedgerows (生垣・畦畔木: 4-5 connected foliage cushions each)
    const hedgeDefs = [
      [-14.5, -16.2, 8.2, 0.06],
      [9.2, -16.6, 9.0, -0.07],
      [-2.2, -19.8, 10.5, 0.03],
      [-21.4, -6.2, 7.6, 1.48],
      [21.4, -5.6, 7.6, -1.48],
      [15.6, -24.0, 6.8, -0.34]
    ];
    hedgeDefs.forEach((hg, hi) => {
      const [hx, hz, hLen, rotY] = hg;
      const lobes = 4;
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      const hedgeTint = [0.72 + (hi % 3) * 0.07, 0.82 + (hi % 2) * 0.08, 0.62 + (hi % 2) * 0.06];

      for (let l = 0; l < lobes; l++) {
        const off = ((l / (lobes - 1)) - 0.5) * (hLen * 0.78);
        const lx = hx + cosR * off;
        const lz = hz - sinR * off;
        const ly = sampleOuterTerrainHeight(lx, lz);
        const rad = (hLen / lobes) * 0.64 * (0.90 + ((l + hi) % 2) * 0.16);
        const hSquash = 0.42 + ((l + hi) % 3) * 0.07;

        const bush = new THREE.IcosahedronGeometry(rad, 1);
        const bPos = bush.attributes.position;
        for (let v = 0; v < bPos.count; v++) {
          const vx = bPos.getX(v);
          const vy = bPos.getY(v);
          const vz = bPos.getZ(v);
          const n = 1.0 + 0.12 * Math.sin(vx * 4.5 + l + hi) + 0.10 * Math.cos(vz * 5.0 - l);
          bPos.setXYZ(v, vx * n, vy * hSquash * n, vz * (0.56 / Math.max(0.45, rad)) * n);
        }
        bush.rotateY(rotY + ((l % 2) - 0.5) * 0.12);
        bush.translate(lx, ly + rad * hSquash * 0.55 - 0.10, lz);
        computeWeldedVertexNormals(bush);
        remapUVRect(bush, UV_TREE.FOLIAGE);
        decorateGeometry(bush, 1.0, (vx, vy, vz, nx, ny) => {
          const relY = Math.max(0, Math.min(1, (vy - (ly - 0.06)) / (rad * hSquash * 1.4)));
          return 0.44 + 0.54 * (relY * 0.6 + (ny * 0.5 + 0.5) * 0.4);
        });
        assignConstantVec3Attr(bush, 'aInstanceFoliageTint', hedgeTint);
        parts.push(bush);
      }
    });

    return mergeGeometries(parts);
  }

  // -------------------------------------------------------------------------
  // 【弱点2対応】Outskirts Village Geometry (16 Mid-Ground LOD Japanese Houses)
  //   - Shares 1024x1024 PBR Architecture Atlas & exact shader tint curve as foreground!
  //   - 3 architectural silhouettes (Gable Machiya / Hip-Roof Minka / Steep Kura)
  //   - Deep -0.28m cut-stone foundation (zero floating on slopes!), corner hinoki posts,
  //     curved Kawara roof + ridge + onigawara, entrance awning + lattice door + noren,
  //     warm shoji windows with hoods on visible faces, chimney, and terrain AO skirt
  // -------------------------------------------------------------------------
  function createMidGroundHouseLOD(variant, sc, wallLin, roofLin) {
    const wallParts = [];
    const roofParts = [];
    const plainParts = [];

    const w = (variant === 1 ? 2.42 : variant === 2 ? 2.00 : 2.20) * sc;
    const h = (variant === 1 ? 1.50 : variant === 2 ? 1.84 : 1.64) * sc;
    const d = (variant === 1 ? 2.14 : variant === 2 ? 2.08 : 2.02) * sc;
    const fndTop = (variant === 2 ? 0.30 : 0.24) * sc;
    const rootDepth = 0.32; // embedded -0.32m underground so uphill/downhill corners never float!

    // 1. Cut-stone foundation (-0.32m .. +fndTop)
    const fndH = fndTop + rootDepth;
    const fnd = new THREE.BoxGeometry(w + 0.08 * sc, fndH, d + 0.08 * sc);
    fnd.translate(0, fndTop - fndH * 0.5, 0);
    remapUVRect(fnd, UV_ARCH.FOUNDATION, 2, 1);
    decorateGeometry(fnd, 0.0, (vx, vy) => (vy < 0.04 ? 0.66 : 0.98));
    plainParts.push(fnd);

    // 2. Plaster / Juraku main wall body (aTintMask = 1.0)
    const wallH = h - fndTop;
    const body = new THREE.BoxGeometry(w, wallH, d);
    body.translate(0, fndTop + wallH * 0.5, 0);
    remapUVRect(body, UV_ARCH.PLASTER);
    decorateGeometry(body, 1.0, (vx, vy) => (vy < fndTop + 0.15 * sc ? 0.84 : 1.0));
    wallParts.push(body);

    // 3. 4 Corner Hinoki timber structural posts + top eave beam
    const postW = 0.11 * sc;
    [
      [-w * 0.5 + postW * 0.35, -d * 0.5 + postW * 0.35],
      [w * 0.5 - postW * 0.35, -d * 0.5 + postW * 0.35],
      [-w * 0.5 + postW * 0.35, d * 0.5 - postW * 0.35],
      [w * 0.5 - postW * 0.35, d * 0.5 - postW * 0.35]
    ].forEach((cp) => {
      const post = new THREE.BoxGeometry(postW, wallH + 0.04 * sc, postW);
      post.translate(cp[0], fndTop + wallH * 0.5, cp[1]);
      remapUVRect(post, UV_ARCH.TIMBER);
      decorateGeometry(post, 0.0, 0.90);
      plainParts.push(post);
    });

    const eaveBeam = new THREE.BoxGeometry(w + 0.06 * sc, 0.09 * sc, d + 0.06 * sc);
    eaveBeam.translate(0, h - 0.045 * sc, 0);
    remapUVRect(eaveBeam, UV_ARCH.TIMBER);
    decorateGeometry(eaveBeam, 0.0, 0.86);
    plainParts.push(eaveBeam);

    // 4. Curved Hon-Gawara Roof + Main Ridge + Onigawara (aTintMask = 2.0, ZERO ConeGeometry!)
    const rw = w + 0.52 * sc;
    const rd = d + 0.46 * sc;
    const rh = (variant === 2 ? 1.18 : variant === 1 ? 1.08 : 1.04) * sc;

    if (variant === 1) {
      const hip = createHipRoofParts(rw, rh, rd);
      hip.forEach((rp) => {
        rp.translate(0, h - 0.02 * sc, 0);
        roofParts.push(rp);
      });
    } else {
      // Compact smooth 2-band curved gable roof + gable plaster tympanum + ridge + onigawara
      const hw = rw * 0.5;
      const hd = rd * 0.5;
      const midY = rh * (variant === 2 ? 0.52 : 0.44);
      const drop = -0.06 * sc;
      const gPos = [];
      const pushT = (a, b, c) => gPos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      const pushQ = (a, b, c, e) => { pushT(a, b, c); pushT(a, c, e); };

      const eLW = [-hw, 0, -hd], eLS = [-hw, 0, hd];
      const mLW = [-hw * 0.50, midY, -hd], mLS = [-hw * 0.50, midY, hd];
      const topW = [0, rh, -hd], topS = [0, rh, hd];
      const mRW = [hw * 0.50, midY, -hd], mRS = [hw * 0.50, midY, hd];
      const eRW = [hw, 0, -hd], eRS = [hw, 0, hd];

      // Left & right curved slopes
      pushQ(eLW, eLS, mLS, mLW);
      pushQ(mLW, mLS, topS, topW);
      pushQ(eRS, eRW, mRW, mRS);
      pushQ(mRS, mRW, topW, topS);

      // Eave soffit closure
      const uLW = [-hw * 0.94, drop, -hd * 0.96], uLS = [-hw * 0.94, drop, hd * 0.96];
      const uRW = [hw * 0.94, drop, -hd * 0.96], uRS = [hw * 0.94, drop, hd * 0.96];
      pushQ(uLW, uLS, eLS, eLW);
      pushQ(uRS, uRW, eRW, eRS);
      pushQ(uLW, uRW, uRS, uLS);

      const gSlope = new THREE.BufferGeometry();
      gSlope.setAttribute('position', new THREE.Float32BufferAttribute(gPos, 3));
      gSlope.computeVertexNormals();
      applyKawaraRoofUVs(gSlope, rw, rh, rd, 2.1, 1.7);
      decorateGeometry(gSlope, 2.0, (vx, vy) => (vy < 0.02 * sc ? 0.55 : 1.0));
      gSlope.translate(0, h - 0.02 * sc, 0);
      roofParts.push(gSlope);

      // Triangular gable plaster wall infill (妻壁)
      const tymPos = [
        -w * 0.5, 0, d * 0.5, w * 0.5, 0, d * 0.5, 0, rh * 0.92, d * 0.5,
        w * 0.5, 0, -d * 0.5, -w * 0.5, 0, -d * 0.5, 0, rh * 0.92, -d * 0.5
      ];
      const tymUV = [
        UV_ARCH.PLASTER[0], UV_ARCH.PLASTER[1], UV_ARCH.PLASTER[2], UV_ARCH.PLASTER[1],
        (UV_ARCH.PLASTER[0] + UV_ARCH.PLASTER[2]) * 0.5, UV_ARCH.PLASTER[3],
        UV_ARCH.PLASTER[0], UV_ARCH.PLASTER[1], UV_ARCH.PLASTER[2], UV_ARCH.PLASTER[1],
        (UV_ARCH.PLASTER[0] + UV_ARCH.PLASTER[2]) * 0.5, UV_ARCH.PLASTER[3]
      ];
      const tym = new THREE.BufferGeometry();
      tym.setAttribute('position', new THREE.Float32BufferAttribute(tymPos, 3));
      tym.setAttribute('uv', new THREE.Float32BufferAttribute(tymUV, 2));
      tym.computeVertexNormals();
      decorateGeometry(tym, 1.0, 0.88);
      tym.translate(0, h - 0.02 * sc, 0);
      wallParts.push(tym);

      // Ridge cylinder + 2 Onigawara
      const ridge = new THREE.CylinderGeometry(0.10 * sc, 0.11 * sc, rd + 0.08 * sc, 8, 1);
      ridge.rotateX(Math.PI * 0.5);
      ridge.translate(0, h + rh + 0.01 * sc, 0);
      applyKawaraRoofUVs(ridge, rw, rh, rd, 1.8, 1.0);
      decorateGeometry(ridge, 2.0, 1.04);
      roofParts.push(ridge);

      [-1, 1].forEach((sz) => {
        const oni = new THREE.BoxGeometry(0.22 * sc, 0.24 * sc, 0.11 * sc);
        oni.translate(0, h + rh + 0.06 * sc, sz * (hd + 0.01 * sc));
        applyKawaraRoofUVs(oni, 0.3, 0.3, 0.3, 1, 1);
        decorateGeometry(oni, 2.0, 0.92);
        roofParts.push(oni);
      });
    }

    // 5. Front Entrance: Lattice Sliding Door + Tiled Entrance Awning + Noren Curtain
    const hz = d * 0.5;
    const doorW = 0.84 * sc;
    const doorH = 1.14 * sc;
    const door = new THREE.BoxGeometry(doorW, doorH, 0.06 * sc);
    door.translate(0, fndTop * 0.65 + doorH * 0.5, hz + 0.01 * sc);
    remapUVRect(door, UV_ARCH.DOOR);
    decorateGeometry(door, 0.0, 0.96);
    plainParts.push(door);

    const awningY = fndTop * 0.65 + doorH + 0.10 * sc;
    const awning = new THREE.BoxGeometry(doorW + 0.62 * sc, 0.07 * sc, 0.50 * sc);
    awning.rotateX(0.24);
    awning.translate(0, awningY, hz + 0.22 * sc);
    applyKawaraRoofUVs(awning, doorW + 0.62 * sc, 0.22 * sc, 0.50 * sc, 1.4, 0.7);
    decorateGeometry(awning, 2.0, 0.96);
    roofParts.push(awning);

    const noren = new THREE.BoxGeometry(doorW * 0.88, 0.34 * sc, 0.025 * sc);
    noren.rotateX(-0.12);
    noren.translate(0, awningY - 0.20 * sc, hz + 0.20 * sc);
    remapUVRect(noren, variant === 1 ? UV_ARCH.NOREN_MADDER : UV_ARCH.NOREN_INDIGO);
    decorateGeometry(noren, 0.0, 1.0);
    plainParts.push(noren);

    // 6. Warm Shoji Windows + Wooden Hoods on Left, Right, and Back walls
    const addCompactWindow = (wx, wy, wz, rotY) => {
      const winW = 0.64 * sc;
      const winH = 0.56 * sc;
      const frame = new THREE.BoxGeometry(winW + 0.09 * sc, winH + 0.09 * sc, 0.07 * sc);
      frame.rotateY(rotY);
      frame.translate(wx, wy, wz);
      remapUVRect(frame, UV_ARCH.TIMBER);
      decorateGeometry(frame, 0.0, 0.88);
      plainParts.push(frame);

      const pane = new THREE.BoxGeometry(winW, winH, 0.085 * sc);
      pane.rotateY(rotY);
      pane.translate(wx, wy, wz);
      remapUVRect(pane, UV_ARCH.SHOJI);
      decorateGeometry(pane, 0.0, 1.04);
      plainParts.push(pane);

      const hood = new THREE.BoxGeometry(winW + 0.22 * sc, 0.05 * sc, 0.20 * sc);
      hood.rotateX(0.20);
      hood.rotateY(rotY);
      hood.translate(
        wx + Math.sin(rotY) * 0.07 * sc,
        wy + winH * 0.5 + 0.06 * sc,
        wz + Math.cos(rotY) * 0.07 * sc
      );
      remapUVRect(hood, UV_ARCH.TIMBER);
      decorateGeometry(hood, 0.0, 0.92);
      plainParts.push(hood);
    };

    const winY = fndTop + wallH * 0.54;
    addCompactWindow(-w * 0.5, winY, 0.04 * sc, -Math.PI * 0.5);
    addCompactWindow(w * 0.5, winY, -0.04 * sc, Math.PI * 0.5);
    addCompactWindow(-w * 0.14, winY, -hz, Math.PI);

    // 7. Brick / Stone Chimney + Stone Cap
    const chTop = h + rh + 0.16 * sc;
    const chH = chTop - h * 0.55;
    const chX = (variant === 1 ? -0.58 : 0.56) * sc;
    const chZ = -0.44 * sc;
    const chimney = new THREE.BoxGeometry(0.32 * sc, chH, 0.32 * sc);
    chimney.translate(chX, chTop - chH * 0.5, chZ);
    remapUVRect(chimney, UV_ARCH.CHIMNEY, 1, 2);
    decorateGeometry(chimney, 0.0, 0.95);
    plainParts.push(chimney);

    const chCap = new THREE.BoxGeometry(0.42 * sc, 0.07 * sc, 0.42 * sc);
    chCap.translate(chX, chTop + 0.02 * sc, chZ);
    remapUVRect(chCap, UV_ARCH.FOUNDATION);
    decorateGeometry(chCap, 0.0, 0.94);
    plainParts.push(chCap);

    // Assign exact Linear wall/roof tint colors to aArchTintColor attribute before merging
    const mergedWall = mergeGeometries(wallParts);
    assignConstantVec3Attr(mergedWall, 'aArchTintColor', wallLin);

    const mergedRoof = mergeGeometries(roofParts);
    assignConstantVec3Attr(mergedRoof, 'aArchTintColor', roofLin);

    const mergedPlain = mergeGeometries(plainParts);
    assignConstantVec3Attr(mergedPlain, 'aArchTintColor', [1, 1, 1]);

    return mergeGeometries([mergedPlain, mergedWall, mergedRoof]);
  }

  function createHouseGroundAOSkirt(hx, hz, rotY, wHalf, dHalf, margin, innerCol, outerCol) {
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    const toWorld = (lx, lz) => {
      const wx = hx + lx * cosR + lz * sinR;
      const wz = hz - lx * sinR + lz * cosR;
      const wy = sampleOuterTerrainHeight(wx, wz) + 0.026;
      return [wx, wy, wz];
    };

    // 8 perimeter ring points (4 corners + 4 midpoints) so the skirt hugs sloped terrain seamlessly
    const ring = [
      [-wHalf, -dHalf], [0, -dHalf], [wHalf, -dHalf], [wHalf, 0],
      [wHalf, dHalf], [0, dHalf], [-wHalf, dHalf], [-wHalf, 0]
    ];

    const pos = [];
    const uvs = [];
    const cols = [];
    const [u0, v0, u1, v1] = [0.08, 0.72, 0.24, 0.86];
    const um = (u0 + u1) * 0.5;
    const vm = (v0 + v1) * 0.5;

    for (let i = 0; i < 8; i++) {
      const ni = (i + 1) % 8;
      const in0 = toWorld(ring[i][0] * 0.92, ring[i][1] * 0.92);
      const in1 = toWorld(ring[ni][0] * 0.92, ring[ni][1] * 0.92);
      const out0 = toWorld(
        ring[i][0] + Math.sign(ring[i][0]) * margin,
        ring[i][1] + Math.sign(ring[i][1]) * margin
      );
      const out1 = toWorld(
        ring[ni][0] + Math.sign(ring[ni][0]) * margin,
        ring[ni][1] + Math.sign(ring[ni][1]) * margin
      );

      // Quad (in0, out0, out1, in1) facing +Y (CCW when viewed from +Y: in0 -> out0 -> out1, in0 -> out1 -> in1)
      // Wait: ring goes clockwise in (lx, lz): (-,-)->(0,-)->(+,-)->(+,0)->(+,+)->(0,+)->(-,+)->(-,0).
      // Let's check cross(out0 - in0, out1 - in0) at i=0 (-w,-d -> 0,-d):
      // out0 - in0 = (-m, 0, -m), out1 - in0 = (+w, 0, -m).
      // (-m, 0, -m) x (w, 0, -m) = (0, -((-m)(-m) - (-m)(w)), 0) = (0, -(m^2 + mw), 0) -> -Y!
      // Reversing order (in0 -> out1 -> out0) and (in0 -> in1 -> out1) yields +Y upward normal!
      pos.push(
        in0[0], in0[1], in0[2], out1[0], out1[1], out1[2], out0[0], out0[1], out0[2],
        in0[0], in0[1], in0[2], in1[0], in1[1], in1[2], out1[0], out1[1], out1[2]
      );
      uvs.push(
        um, vm, u1, v1, u0, v1,
        um, vm, um, vm, u1, v1
      );
      cols.push(
        innerCol[0], innerCol[1], innerCol[2],
        outerCol[0], outerCol[1], outerCol[2],
        outerCol[0], outerCol[1], outerCol[2],
        innerCol[0], innerCol[1], innerCol[2],
        innerCol[0], innerCol[1], innerCol[2],
        outerCol[0], outerCol[1], outerCol[2]
      );
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.computeVertexNormals();
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.setAttribute('aTintMask', new THREE.Float32BufferAttribute(new Float32Array(48), 1));
    assignConstantVec3Attr(g, 'aArchTintColor', [1, 1, 1]);
    return g;
  }

  function createOutskirtsVillageGeometry(oklchThreeColor, wallPalette, roofPalette) {
    const parts = [];

    // 16 Mid-ground outskirts houses arranged in natural hamlet clusters around North, West & East basin (r = 18.0..34.5m)
    // Oriented naturally toward the town lanes or hamlet paths so front entrances & side windows read clearly
    const outskirtsHouses = [
      // North-west hamlet cluster
      [-17.8, -17.4, 0.42, 0.80, 0, 1, 0],
      [-11.8, -21.8, 0.18, 0.76, 1, 0, 2],
      [-15.6, -28.6, 0.25, 0.70, 2, 4, 3],
      // North hamlet lane cluster
      [-4.6, -23.6, 0.12, 0.82, 0, 2, 1],
      [3.8, -23.2, -0.16, 0.78, 1, 3, 4],
      [-0.8, -31.2, 0.04, 0.68, 2, 0, 0],
      // North-east hamlet cluster
      [11.6, -21.2, -0.24, 0.76, 0, 1, 3],
      [18.2, -17.2, -0.48, 0.80, 1, 4, 2],
      [14.8, -29.2, -0.18, 0.68, 2, 2, 1],
      // West outskirts compound
      [-23.6, -10.8, 1.18, 0.78, 1, 0, 4],
      [-25.4, -3.2, 1.42, 0.82, 0, 3, 0],
      [-23.2, 4.8, 1.68, 0.74, 2, 1, 2],
      [-31.2, -7.2, 1.32, 0.68, 0, 2, 3],
      // East outskirts compound
      [23.4, -10.2, -1.16, 0.78, 2, 4, 0],
      [25.6, -2.4, -1.44, 0.82, 1, 0, 1],
      [23.0, 5.2, -1.72, 0.74, 0, 1, 4]
    ];

    const wPal = wallPalette || [
      [0.75, 0.032, 84], [0.66, 0.072, 76], [0.70, 0.038, 32], [0.67, 0.055, 128], [0.62, 0.042, 242]
    ];
    const rPal = roofPalette || [
      [0.32, 0.030, 252], [0.42, 0.125, 31], [0.37, 0.082, 154], [0.36, 0.078, 55], [0.45, 0.092, 74]
    ];

    const skirtInner = oklchLinearArray(oklchThreeColor, 0.18, 0.045, 128);
    const skirtOuter = oklchLinearArray(oklchThreeColor, 0.44, 0.098, 134);

    outskirtsHouses.forEach((dh) => {
      const [hx, hz, rotY, sc, variant, wIdx, rIdx] = dh;
      const wp = wPal[wIdx % wPal.length];
      const rp = rPal[rIdx % rPal.length];
      const wallLin = oklchLinearArray(oklchThreeColor, wp[0], wp[1], wp[2]);
      const roofLin = oklchLinearArray(oklchThreeColor, rp[0], rp[1], rp[2]);

      const baseY = sampleOuterTerrainHeight(hx, hz);
      const houseGeom = createMidGroundHouseLOD(variant, sc, wallLin, roofLin);
      houseGeom.rotateY(rotY);
      houseGeom.translate(hx, baseY, hz);
      parts.push(houseGeom);

      const wHalf = (variant === 1 ? 1.26 : 1.14) * sc;
      const dHalf = 1.08 * sc;
      parts.push(createHouseGroundAOSkirt(hx, hz, rotY, wHalf, dHalf, 0.44 * sc, skirtInner, skirtOuter));
    });

    return mergeGeometries(parts);
  }

  // -------------------------------------------------------------------------
  // 【弱点3対応】True Indexed 3-Layer Satoyama Hills Geometry
  //   - ZERO toNonIndexed() flat facets! Merged directly as an indexed BufferGeometry
  //     (Uint32Array) before computeVertexNormals(), giving 100% smooth flowing ridges
  //   - 3 Overlapping Asymmetric Layers:
  //       Layer 0 (Near Satoyama spurs & saddles): rCenter=43m, halfW=13.5m, h=3.4..12.4m
  //       Layer 1 (Mid deep-forest Sugi/coppice ridge): rCenter=66m, halfW=18.0m, h=9.5..18.5m
  //       Layer 2 (Distant atmospheric mountain range): rCenter=94m, halfW=22.0m, h=14.5..24.5m
  //   - Smooth S-curve cross-section + 3D radial spurs & recessed gullies
  //   - 5-Band Terrain/Vegetation/Shadow Linear OKLCH Vertex Coloring
  // -------------------------------------------------------------------------
  function createSatoyamaHillsGeometry(oklchThreeColor) {
    const azSegs = 128;
    const radSegs = 18;
    const cols = azSegs + 1;
    const rows = radSegs + 1;
    const vertsPerLayer = cols * rows;
    const layerCount = 3;
    const totalVerts = vertsPerLayer * layerCount;

    const posArr = new Float32Array(totalVerts * 3);
    const uvArr = new Float32Array(totalVerts * 2);
    const colArr = new Float32Array(totalVerts * 3);
    const hNormStore = new Float32Array(totalVerts);
    const valleyStore = new Float32Array(totalVerts);
    const layerStore = new Uint8Array(totalVerts);
    const indices = new Uint32Array(layerCount * azSegs * radSegs * 6);

    const layers = [
      {
        rCenter: 44.0,
        halfWidth: 13.5,
        baseY: -1.9,
        minH: 2.9,
        maxH: 10.6,
        phase: 0.35,
        spurAmp: 4.8,
        gullyAmp: 3.2,
        saddleFreq: 3
      },
      {
        rCenter: 67.0,
        halfWidth: 18.0,
        baseY: -3.6,
        minH: 8.4,
        maxH: 16.2,
        phase: 1.92, // Shifted so Layer 2 main peaks rise directly behind Layer 1 saddles!
        spurAmp: 6.2,
        gullyAmp: 4.0,
        saddleFreq: 4
      },
      {
        rCenter: 94.5,
        halfWidth: 22.0,
        baseY: -6.0,
        minH: 13.4,
        maxH: 21.4,
        phase: 3.48,
        spurAmp: 7.4,
        gullyAmp: 4.6,
        saddleFreq: 5
      }
    ];

    let idxPtr = 0;

    for (let L = 0; L < layerCount; L++) {
      const cfg = layers[L];
      const vOffset = L * vertsPerLayer;

      const evalRidge = (theta) => {
        const primary =
          0.50 +
          0.24 * Math.sin(theta * cfg.saddleFreq + cfg.phase) +
          0.16 * Math.cos(theta * 5 - cfg.phase * 1.35) +
          0.10 * Math.sin(theta * 9 + cfg.phase * 2.05);
        // Carve natural valley saddles in Layer 0 so Layer 1 peaks peek through cleanly
        const saddle = L === 0 ? Math.pow(Math.max(0, Math.sin(theta * 2 + 0.55)), 3.0) * 0.24 : 0;
        const w = Math.max(0.04, Math.min(1.0, primary - saddle));
        return cfg.minH + w * (cfg.maxH - cfg.minH);
      };

      for (let j = 0; j < rows; j++) {
        const s = j / radSegs; // 0 = inner town-facing toe -> ~0.55 = main ridge crest -> 1 = outer backslope
        const profile = Math.pow(Math.sin(Math.PI * Math.pow(s, 0.80)), 1.60);
        const midEnvelope = Math.sin(Math.PI * s);

        for (let i = 0; i < cols; i++) {
          const iWrap = i % azSegs; // Exact wrapped seam coordinates for smooth normals across theta = 0/2*PI
          const theta = (iWrap / azSegs) * Math.PI * 2;

          // 3D radial undulation: spurs jutting toward town & recessed valley gullies
          const spurWave = Math.sin(theta * 5 + cfg.phase);
          const gullyWave = Math.cos(theta * 11 - cfg.phase * 1.6);
          const r =
            cfg.rCenter +
            (2.0 * s - 1.0) * cfg.halfWidth +
            cfg.spurAmp * spurWave * midEnvelope +
            cfg.gullyAmp * gullyWave * (s * (1.0 - s) * 4.0 * 0.35);

          const wx = Math.cos(theta) * r * 1.06;
          const wz = Math.sin(theta) * r * 0.96 - 1.5;

          const peakH = evalRidge(theta);
          const worldUndul =
            (0.95 * Math.sin(wx * 0.09 + wz * 0.08) +
             0.45 * Math.cos(wx * 0.19 - wz * 0.16)) * midEnvelope;

          // Keep the southern canal outflow valley (z > 8 && |x| < 10) gently lowered in Layer 0
          let southCanalNotch = 1.0;
          if (L === 0 && wz > 6.0) {
            const lat = Math.abs(wx) / 16.0;
            if (lat < 1.0) southCanalNotch = 0.42 + 0.58 * (lat * lat);
          }

          const wy = cfg.baseY + (peakH * profile + worldUndul) * southCanalNotch;

          const vi = vOffset + j * cols + i;
          posArr[vi * 3] = wx;
          posArr[vi * 3 + 1] = wy;
          posArr[vi * 3 + 2] = wz;

          // World-planar UVs for seamless 512x512 Hillside Canopy micro-relief normal/albedo tiling
          uvArr[vi * 2] = wx * 0.065;
          uvArr[vi * 2 + 1] = wz * 0.065;

          hNormStore[vi] = Math.max(0, Math.min(1, (wy - cfg.baseY) / (cfg.maxH - cfg.baseY)));
          // Valley concavity metric: high in recessed gullies & lower troughs
          const valley = Math.max(0, Math.min(1, (-spurWave * 0.42 - gullyWave * 0.38 + 0.45) * (1.0 - profile * 0.38)));
          valleyStore[vi] = valley;
          layerStore[vi] = L;
        }
      }

      for (let j = 0; j < radSegs; j++) {
        for (let i = 0; i < azSegs; i++) {
          const a = vOffset + j * cols + i;
          const b = a + 1;
          const d = vOffset + (j + 1) * cols + i;
          const e = d + 1;
          // Verified upward +Y / inward-facing CCW winding:
          // At theta=0: a=(r_in, z=0), b=(r_in, z>0), d=(r_out, z=0).
          // (b - a) = (0, 0, +dz), (d - a) = (+dr, +dy, 0).
          // (b - a) x (d - a) = (-dz*dy, +dz*dr, 0) -> points +Y and -X (toward town)!
          indices[idxPtr++] = a;
          indices[idxPtr++] = b;
          indices[idxPtr++] = e;

          indices[idxPtr++] = a;
          indices[idxPtr++] = e;
          indices[idxPtr++] = d;
        }
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    geom.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    geom.setIndex(new THREE.BufferAttribute(indices, 1));
    geom.computeVertexNormals();

    // Harmonize seam normals at i=0 and i=azSegs so 360-degree wrap has zero crease
    const norm = geom.attributes.normal;
    for (let L = 0; L < layerCount; L++) {
      const vOffset = L * vertsPerLayer;
      for (let j = 0; j < rows; j++) {
        const i0 = vOffset + j * cols;
        const iEnd = i0 + azSegs;
        const nx = norm.getX(i0) + norm.getX(iEnd);
        const ny = norm.getY(i0) + norm.getY(iEnd);
        const nz = norm.getZ(i0) + norm.getZ(iEnd);
        const len = Math.hypot(nx, ny, nz) || 1;
        norm.setXYZ(i0, nx / len, ny / len, nz / len);
        norm.setXYZ(iEnd, nx / len, ny / len, nz / len);
      }
    }

    // 5-Band Linear OKLCH Palette Anchors (all strictly converted via .convertSRGBToLinear()!)
    const cCedarValley = oklchLinearColor(oklchThreeColor, 0.21, 0.062, 146);     // Band 1: Deep Sugi valley & shaded hollows
    const cBroadleafDeep = oklchLinearColor(oklchThreeColor, 0.33, 0.092, 138);   // Band 2a: Rich mid-slope broadleaf green
    const cBambooSpring = oklchLinearColor(oklchThreeColor, 0.41, 0.108, 126);    // Band 2b: Fresh spring coppice & bamboo moegi
    const cSunlitRidge = oklchLinearColor(oklchThreeColor, 0.46, 0.102, 118);     // Band 3: Sunlit grassy ridge shoulder
    const cRedEarthScarp = oklchLinearColor(oklchThreeColor, 0.37, 0.058, 68);    // Band 4: Steep red-ochre mountain soil scarp
    const cFarMtnFoot = oklchLinearColor(oklchThreeColor, 0.36, 0.056, 178);      // Band 5a: Layer 2 lower atmospheric forest
    const cFarMtnCrest = oklchLinearColor(oklchThreeColor, 0.49, 0.050, 200);     // Band 5b: Layer 2 distant misty crest

    const tmp = new THREE.Color();
    const tmp2 = new THREE.Color();

    for (let vi = 0; vi < totalVerts; vi++) {
      const wx = posArr[vi * 3];
      const wz = posArr[vi * 3 + 2];
      const nx = norm.getX(vi);
      const ny = norm.getY(vi);
      const nz = norm.getZ(vi);

      const hNorm = hNormStore[vi];
      const valley = valleyStore[vi];
      const L = layerStore[vi];
      const slope = 1.0 - Math.max(0, ny);
      const sunFacing = Math.max(0, Math.min(1, (nx * 0.62 + ny * 0.50 + nz * 0.46) * 0.65 + 0.35));

      // Multi-scale 2D organic forest patch noise
      const patchNoise =
        0.50 +
        0.26 * Math.sin(wx * 0.075 + wz * 0.062) +
        0.15 * Math.cos(wx * 0.14 - wz * 0.11 + 1.3) +
        0.09 * Math.sin((wx - wz) * 0.23);

      // Start from mid-slope broadleaf <-> spring bamboo patch mosaic (Band 2)
      const springMix = Math.max(0, Math.min(1, (patchNoise - 0.34) / 0.44));
      tmp.copy(cBroadleafDeep).lerp(cBambooSpring, springMix);

      // Blend sunlit ridge shoulder on upper sun-facing crests (Band 3)
      const ridgeSunMask = Math.max(0, Math.min(1, (hNorm - 0.52) / 0.38)) * sunFacing * (1.0 - valley * 0.7);
      tmp.lerp(cSunlitRidge, ridgeSunMask * 0.78);

      // Blend steep red-earth scarp patches on steep slopes (Band 4)
      if (slope > 0.34 && patchNoise > 0.58 && L <= 1) {
        const scarpT = Math.min(1, ((slope - 0.34) / 0.26) * ((patchNoise - 0.58) / 0.28));
        tmp.lerp(cRedEarthScarp, scarpT * 0.74);
      }

      // Carve deep Sugi cedar shadows into valley gullies, lower hollows & shaded north/west flanks (Band 1)
      const shadeHollow = Math.max(
        valley * 0.85,
        (1.0 - sunFacing) * 0.68,
        (1.0 - Math.min(1, hNorm / 0.36)) * 0.62
      );
      tmp.lerp(cCedarValley, Math.min(0.92, shadeHollow));

      // Progressive aerial perspective for Layer 1 (subtle) and Layer 2 (distant mountain range, Band 5)
      if (L === 1) {
        tmp2.copy(cFarMtnFoot).lerp(cFarMtnCrest, hNorm * 0.65);
        tmp.lerp(tmp2, 0.26);
      } else if (L === 2) {
        tmp2.copy(cFarMtnFoot).lerp(cFarMtnCrest, Math.pow(hNorm, 0.85));
        tmp.lerp(tmp2, 0.76);
      }

      colArr[vi * 3] = tmp.r;
      colArr[vi * 3 + 1] = tmp.g;
      colArr[vi * 3 + 2] = tmp.b;
    }

    geom.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    return geom;
  }

  // -------------------------------------------------------------------------
  // Sky Gradient Dome (radius 135m) + 8 Soft 3D Spring Cloud Clusters (1 Draw Call)
  //   - Vertex colors converted to Linear sRGB so Three.js r128 sRGBEncoding renders
  //     crisp, rich spring azure sky & warm-bellied clouds without washed-out gamma!
  // -------------------------------------------------------------------------
  function createSkyDomeMesh(oklchThreeColor) {
    const R = 135;
    const dome = new THREE.SphereGeometry(R, 36, 24);
    dome.scale(-1, 1, 1);

    const pos = dome.attributes.position;
    const domeCols = new Float32Array(pos.count * 3);

    const cZenith = oklchLinearColor(oklchThreeColor, 0.56, 0.118, 244);
    const cMid = oklchLinearColor(oklchThreeColor, 0.70, 0.086, 230);
    const cHorizon = oklchLinearColor(oklchThreeColor, 0.78, 0.045, 204);
    const cGround = oklchLinearColor(oklchThreeColor, 0.42, 0.055, 155);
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

    const cCloudTop = oklchLinearColor(oklchThreeColor, 0.88, 0.020, 85);
    const cCloudBelly = oklchLinearColor(oklchThreeColor, 0.73, 0.040, 216);
    const parts = [dome];

    for (let c = 0; c < 8; c++) {
      const az = (c / 8) * Math.PI * 2 + 0.28 + (c % 2) * 0.14;
      const elevDeg = 10 + (c % 4) * 3.5;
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
  // Calibrated RoomEnvironment + PMREMGenerator Reflections (100% Preserved)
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
    oklchLinearColor,
    oklchLinearArray,
    mergeGeometries,
    createRoundedBoxGeometry,
    createHouseVariantGeometry,
    createHeroHouseGeometry,
    createTreeSpeciesGeometry,
    createPerimeterTreesGeometry,
    createFenceAndBridgeGeometry,
    signedDistanceToRoads,
    createStageMasonryGeometry,
    createStageMeadowFloraGeometry,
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
    createOutskirtsForestGeometry,
    createOutskirtsVillageGeometry,
    createSatoyamaHillsGeometry,
    createSkyDomeMesh,
    createFallbackRoomEnvironment,
    setupRoomEnvironment,
    SoundEngine
  };
})(window);
