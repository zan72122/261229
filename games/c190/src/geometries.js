/**
 * High-Segment 3D Diorama Geometry Builders, Smooth Normal Welder & Evening RoomEnvironment (v3)
 * - computeSmoothWeldedNormals(geom): eliminates flat facet triangles on displaced Icosahedron/Lathe lobes
 * - 5 Distinct Non-Clone Tree Species with negative-space branch gaps & baked vertex-color canopy AO/rim
 * - 3-Layer Overlapping Angular Escarpment / Cliff Massif / Atmospheric Mountain Ranges (zero single-tube wall)
 * - Rolling Playfield Meadow Terrain (strictly flat y=0 under cobble plaza, ribbon road & stair landing)
 * - Castle Spires with raised hip-roll ribs & main-spire dormers; 3 Town House architectural silhouettes;
 *   faceted brilliant gems, multi-petal rosette flowers, 3D grass tufts & welded organic clouds
 */
(function (global) {
  'use strict';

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

  function smoothstep(e0, e1, x) {
    var t = clamp((x - e0) / Math.max(1e-5, e1 - e0), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
  }

  /**
   * Area-weighted smooth normal welding across quantized vertex positions (1e-4 grid).
   * Eliminates flat polygon faceting on non-indexed IcosahedronGeometry / merged organic meshes.
   */
  function computeSmoothWeldedNormals(geom) {
    var g = geom.index ? geom.toNonIndexed() : geom;
    var pos = g.attributes.position;
    if (!pos) return g;

    var count = pos.count;
    var normArr = new Float32Array(count * 3);
    var buckets = Object.create(null);
    var keys = new Array(count);

    for (var i = 0; i < count; i++) {
      var kx = Math.round(pos.getX(i) * 10000);
      var ky = Math.round(pos.getY(i) * 10000);
      var kz = Math.round(pos.getZ(i) * 10000);
      var key = kx + '_' + ky + '_' + kz;
      keys[i] = key;
      if (!buckets[key]) {
        buckets[key] = [0, 0, 0];
      }
    }

    for (var t = 0; t < count; t += 3) {
      var ax = pos.getX(t), ay = pos.getY(t), az = pos.getZ(t);
      var bx = pos.getX(t + 1), by = pos.getY(t + 1), bz = pos.getZ(t + 1);
      var cx = pos.getX(t + 2), cy = pos.getY(t + 2), cz = pos.getZ(t + 2);

      var e1x = bx - ax, e1y = by - ay, e1z = bz - az;
      var e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
      var nx = e1y * e2z - e1z * e2y;
      var ny = e1z * e2x - e1x * e2z;
      var nz = e1x * e2y - e1y * e2x;

      for (var v = 0; v < 3; v++) {
        var acc = buckets[keys[t + v]];
        acc[0] += nx;
        acc[1] += ny;
        acc[2] += nz;
      }
    }

    for (var j = 0; j < count; j++) {
      var b = buckets[keys[j]];
      var len = Math.hypot(b[0], b[1], b[2]) || 1.0;
      var idx = j * 3;
      normArr[idx] = b[0] / len;
      normArr[idx + 1] = b[1] / len;
      normArr[idx + 2] = b[2] / len;
    }

    g.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
    return g;
  }

  /**
   * Single-panel architectural wall UV mapping:
   * Maps bottom (bbox.min.y) strictly to v = 0.005 (brick wainscot) and top (bbox.max.y)
   * strictly to v = 0.995 (upper plaster & eave shadow).
   */
  function normalizeBoxWallUVs(geom) {
    geom.computeBoundingBox();
    var min = geom.boundingBox.min;
    var max = geom.boundingBox.max;
    var spanX = Math.max(0.001, max.x - min.x);
    var spanY = Math.max(0.001, max.y - min.y);
    var spanZ = Math.max(0.001, max.z - min.z);

    var pos = geom.attributes.position;
    var norm = geom.attributes.normal;
    var uv = geom.attributes.uv;
    if (!pos || !norm || !uv) return geom;

    for (var i = 0; i < pos.count; i++) {
      var nx = Math.abs(norm.getX(i));
      var ny = Math.abs(norm.getY(i));
      var nz = Math.abs(norm.getZ(i));
      var x = pos.getX(i);
      var y = pos.getY(i);
      var z = pos.getZ(i);
      var vWall = Math.max(0.005, Math.min(0.995, (y - min.y) / spanY));

      if (ny > nx * 1.25 && ny > nz * 1.25) {
        var uCap = Math.max(0.02, Math.min(0.98, (x - min.x) / spanX));
        var vCap = 0.48 + 0.34 * Math.max(0.0, Math.min(1.0, (z - min.z) / spanZ));
        uv.setXY(i, uCap, vCap);
      } else if (nx >= nz) {
        var uSide = Math.max(0.005, Math.min(0.995, (z - min.z) / spanZ));
        uv.setXY(i, uSide, vWall);
      } else {
        var uFront = Math.max(0.005, Math.min(0.995, (x - min.x) / spanX));
        uv.setXY(i, uFront, vWall);
      }
    }
    uv.needsUpdate = true;
    return geom;
  }

  /**
   * World-scale triplanar box UV mapping anchored at bbox.min
   */
  function normalizeWorldTiledUVs(geom, tileSize) {
    geom.computeBoundingBox();
    var min = geom.boundingBox.min;
    var inv = 1.0 / Math.max(0.05, tileSize || 2.2);
    var pos = geom.attributes.position;
    var norm = geom.attributes.normal;
    var uv = geom.attributes.uv;
    if (!pos || !norm || !uv) return geom;

    for (var i = 0; i < pos.count; i++) {
      var nx = Math.abs(norm.getX(i));
      var ny = Math.abs(norm.getY(i));
      var nz = Math.abs(norm.getZ(i));
      var dx = (pos.getX(i) - min.x) * inv;
      var dy = (pos.getY(i) - min.y) * inv;
      var dz = (pos.getZ(i) - min.z) * inv;

      if (ny >= nx && ny >= nz) {
        uv.setXY(i, dx, dz);
      } else if (nx >= nz) {
        uv.setXY(i, dz, dy);
      } else {
        uv.setXY(i, dx, dy);
      }
    }
    uv.needsUpdate = true;
    return geom;
  }

  function normalizePlanarUVs(geom, scale) {
    var tileSize = 1.0 / Math.max(0.05, scale || 0.38);
    return normalizeWorldTiledUVs(geom, tileSize);
  }

  /**
   * Dependency-free BufferGeometry merger for Three.js r128 (preserves vertex colors when present)
   */
  function mergeBufferGeometries(geoms) {
    var nonIndexed = [];
    var totalVerts = 0;
    var hasAnyColor = false;
    for (var i = 0; i < geoms.length; i++) {
      var g = geoms[i].index ? geoms[i].toNonIndexed() : geoms[i];
      if (!g.attributes.normal) g.computeVertexNormals();
      if (g.attributes.color) hasAnyColor = true;
      nonIndexed.push(g);
      totalVerts += g.attributes.position.count;
    }

    var posArr = new Float32Array(totalVerts * 3);
    var normArr = new Float32Array(totalVerts * 3);
    var uvArr = new Float32Array(totalVerts * 2);
    var colArr = hasAnyColor ? new Float32Array(totalVerts * 3) : null;

    var vOffset = 0;
    for (var j = 0; j < nonIndexed.length; j++) {
      var ng = nonIndexed[j];
      var p = ng.attributes.position;
      var n = ng.attributes.normal;
      var u = ng.attributes.uv;
      var c = ng.attributes.color;
      for (var k = 0; k < p.count; k++) {
        var idx3 = (vOffset + k) * 3;
        var idx2 = (vOffset + k) * 2;
        posArr[idx3] = p.getX(k);
        posArr[idx3 + 1] = p.getY(k);
        posArr[idx3 + 2] = p.getZ(k);
        normArr[idx3] = n.getX(k);
        normArr[idx3 + 1] = n.getY(k);
        normArr[idx3 + 2] = n.getZ(k);
        if (u) {
          uvArr[idx2] = u.getX(k);
          uvArr[idx2 + 1] = u.getY(k);
        } else {
          uvArr[idx2] = (p.getX(k) + 1) * 0.5;
          uvArr[idx2 + 1] = (p.getY(k) + 1) * 0.5;
        }
        if (colArr) {
          if (c) {
            colArr[idx3] = c.getX(k);
            colArr[idx3 + 1] = c.getY(k);
            colArr[idx3 + 2] = c.getZ(k);
          } else {
            colArr[idx3] = 1.0;
            colArr[idx3 + 1] = 1.0;
            colArr[idx3 + 2] = 1.0;
          }
        }
      }
      vOffset += p.count;
    }

    var out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    if (colArr) {
      out.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    }
    return out;
  }

  /**
   * Smooth Rounded Box via beveled rounded-rect ExtrudeGeometry (centered at origin)
   */
  function createRoundedBoxGeometry(width, height, depth, radius, bevelSegs, uvMode, tileSize) {
    var r = Math.min(radius || 0.06, width * 0.35, height * 0.35, depth * 0.35);
    var segs = bevelSegs || 4;
    var w = Math.max(0.015, width - r * 2);
    var h = Math.max(0.015, height - r * 2);
    var d = Math.max(0.015, depth - r * 2);
    var hw = w * 0.5;
    var hh = h * 0.5;
    var cr = Math.min(r * 0.5, hw * 0.45, hh * 0.45);

    var shape = new THREE.Shape();
    shape.moveTo(-hw + cr, -hh);
    shape.lineTo(hw - cr, -hh);
    shape.quadraticCurveTo(hw, -hh, hw, -hh + cr);
    shape.lineTo(hw, hh - cr);
    shape.quadraticCurveTo(hw, hh, hw - cr, hh);
    shape.lineTo(-hw + cr, hh);
    shape.quadraticCurveTo(-hw, hh, -hw, hh - cr);
    shape.lineTo(-hw, -hh + cr);
    shape.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);

    var cSegs = segs <= 2 ? 5 : 8;
    var geom = new THREE.ExtrudeGeometry(shape, {
      depth: d,
      bevelEnabled: true,
      bevelSegments: Math.min(segs, 3),
      steps: 1,
      bevelSize: r,
      bevelThickness: r,
      curveSegments: cSegs
    });
    geom.center();
    geom.computeVertexNormals();
    if (uvMode === 'wall') {
      return normalizeBoxWallUVs(geom);
    }
    return normalizeWorldTiledUVs(geom, tileSize || 2.4);
  }

  function createHouseWallBoxGeometry(width, height, depth, radius) {
    return createRoundedBoxGeometry(width, height, depth, radius || 0.05, 3, 'wall');
  }

  /**
   * Castle Arched Wall with real see-through cut-out archway
   */
  function createArchedGalleryWallGeometry(width, height, depth, archW, archH) {
    var hw = width * 0.5;
    var shape = new THREE.Shape();
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(hw, height);
    shape.lineTo(-hw, height);
    shape.closePath();

    var ahw = Math.min(archW * 0.5, hw * 0.68);
    var springY = Math.max(0.25, archH - ahw);
    var hole = new THREE.Path();
    hole.moveTo(-ahw, 0.06);
    hole.lineTo(ahw, 0.06);
    hole.lineTo(ahw, springY);
    hole.absarc(0, springY, ahw, 0, Math.PI, false);
    hole.lineTo(-ahw, 0.06);
    shape.holes.push(hole);

    var bev = Math.min(0.07, depth * 0.22);
    var geom = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.08, depth - bev * 2),
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: bev,
      bevelThickness: bev,
      curveSegments: 24
    });
    geom.translate(0, 0, -(depth - bev * 2) * 0.5);
    geom.computeVertexNormals();
    return normalizeWorldTiledUVs(geom, 2.5);
  }

  /**
   * Beveled Pitched Gable Roof Geometry (origin at bottom center, slope-aligned UVs)
   */
  function createGableRoofGeometry(width, height, depth, asymShiftX) {
    var hw = width * 0.5;
    var peakX = asymShiftX || 0;
    var shape = new THREE.Shape();
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(peakX, height);
    shape.closePath();

    var bev = 0.045;
    var geom = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.1, depth - bev * 2),
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: bev,
      bevelThickness: bev,
      curveSegments: 12
    });
    geom.translate(0, 0, -(depth - bev * 2) * 0.5);
    geom.computeVertexNormals();

    var pos = geom.attributes.position;
    var norm = geom.attributes.normal;
    var uv = geom.attributes.uv;
    var slopeLen = Math.hypot(hw, height);
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i);
      var y = pos.getY(i);
      var z = pos.getZ(i);
      var nz = Math.abs(norm.getZ(i));
      var nx = Math.abs(norm.getX(i));
      var ny = Math.abs(norm.getY(i));
      if (nz > nx && nz > ny) {
        uv.setXY(i, (x + hw) / Math.max(0.1, width), y / Math.max(0.1, height));
      } else {
        var distUpSlope = Math.max(0, Math.min(1, y / Math.max(0.1, height)));
        uv.setXY(i, (z + depth * 0.5) / 1.45, distUpSlope * (slopeLen / 1.15));
      }
    }
    uv.needsUpdate = true;
    return geom;
  }

  /**
   * Lean-to Side Shed / Porch Pent Roof (for House Variant A canopy & Variant C workshop side-shed)
   */
  function createLeanToRoofGeometry(width, riseH, depth) {
    var hw = width * 0.5;
    var shape = new THREE.Shape();
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(-hw, riseH);
    shape.closePath();

    var bev = 0.025;
    var geom = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.08, depth - bev * 2),
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: bev,
      bevelThickness: bev,
      curveSegments: 8
    });
    geom.translate(0, 0, -(depth - bev * 2) * 0.5);
    geom.computeVertexNormals();
    return normalizeWorldTiledUVs(geom, 1.35);
  }

  /**
   * Concave Fairy-Tale Spire Roof with Raised Hip-Roll Ribs (4..6 ribs breaking pure lathe cone outline)
   */
  function createSpireConeLathe(radius, height, ribCount) {
    var pts = [new THREE.Vector2(0.005, 0)];
    var steps = 20;
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var flare = Math.pow(1 - t, 1.36);
      var r = Math.max(0.005, radius * flare + (t === 0 ? 0.055 : 0));
      pts.push(new THREE.Vector2(r, t * height));
    }
    var segs = 40;
    var cone = new THREE.LatheGeometry(pts, segs);
    var ribs = typeof ribCount === 'number' ? ribCount : (radius > 0.85 ? 6 : (radius > 0.55 ? 4 : 0));

    if (ribs > 0) {
      var pos = cone.attributes.position;
      for (var vi = 0; vi < pos.count; vi++) {
        var x = pos.getX(vi);
        var y = pos.getY(vi);
        var z = pos.getZ(vi);
        var rr = Math.hypot(x, z);
        if (rr > 0.02 && y > 0.01 && y < height * 0.97) {
          var ang = Math.atan2(z, x);
          var ribWave = Math.pow(0.5 + 0.5 * Math.cos(ang * ribs), 6.0);
          var facetWave = Math.cos(ang * ribs) * 0.012;
          var tY = y / height;
          var ribOut = (ribWave * 0.036 + facetWave) * (1.0 - tY * 0.72);
          var scale = (rr + ribOut) / rr;
          pos.setXYZ(vi, x * scale, y, z * scale);
        }
      }
    }
    cone.computeVertexNormals();
    return cone;
  }

  /**
   * Miniature Gothic Spire Dormer / Lucarne Hood Geometry
   */
  function createSpireDormerHoodGeometry() {
    var body = createRoundedBoxGeometry(0.28, 0.34, 0.36, 0.025, 2, 'world', 1.2);
    body.translate(0, 0.17, 0.06);
    var gable = createGableRoofGeometry(0.36, 0.22, 0.44);
    gable.translate(0, 0.32, 0.08);
    return { body: body, roof: gable };
  }

  /**
   * Turned Classical Marble Column / Baluster (LatheGeometry, 28 segments, +Y top normal)
   */
  function createColumnLathe(radius, height) {
    var pts = [
      new THREE.Vector2(0.005, 0),
      new THREE.Vector2(radius * 1.35, 0),
      new THREE.Vector2(radius * 1.35, height * 0.08),
      new THREE.Vector2(radius * 1.08, height * 0.14),
      new THREE.Vector2(radius * 0.92, height * 0.50),
      new THREE.Vector2(radius * 0.85, height * 0.84),
      new THREE.Vector2(radius * 1.18, height * 0.91),
      new THREE.Vector2(radius * 1.38, height * 0.96),
      new THREE.Vector2(radius * 1.38, height),
      new THREE.Vector2(0.005, height)
    ];
    var geom = new THREE.LatheGeometry(pts, 28);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Stepped Architectural Stone Corbel Balcony with Low Parapet Rim (28 segments, +Y top normal)
   */
  function createCorbelBalconyLathe(radius, height) {
    var R = radius || 0.43;
    var H = height || 0.54;
    var pts = [
      new THREE.Vector2(0.005, -H),
      new THREE.Vector2(R * 0.14, -H * 0.96),
      new THREE.Vector2(R * 0.24, -H * 0.80),
      new THREE.Vector2(R * 0.34, -H * 0.72),
      new THREE.Vector2(R * 0.48, -H * 0.52),
      new THREE.Vector2(R * 0.60, -H * 0.44),
      new THREE.Vector2(R * 0.80, -H * 0.22),
      new THREE.Vector2(R * 0.96, -H * 0.12),
      new THREE.Vector2(R * 1.05, -H * 0.03),
      new THREE.Vector2(R * 1.05, 0.095),
      new THREE.Vector2(R * 1.05, 0.095),
      new THREE.Vector2(R * 0.91, 0.095),
      new THREE.Vector2(R * 0.91, 0.095),
      new THREE.Vector2(R * 0.90, 0.0),
      new THREE.Vector2(R * 0.90, 0.0),
      new THREE.Vector2(0.005, 0.0)
    ];
    var geom = new THREE.LatheGeometry(pts, 28);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Grounded Terrace Stone Pedestal Column with Parapet Rim (24 segments, crisp +Y top normals)
   */
  function createStonePedestalLathe(radius, height) {
    var R = radius || 0.42;
    var H = height || 0.36;
    var pts = [
      new THREE.Vector2(0.005, -H),
      new THREE.Vector2(R * 1.12, -H),
      new THREE.Vector2(R * 1.12, -H * 0.82),
      new THREE.Vector2(R * 0.80, -H * 0.68),
      new THREE.Vector2(R * 0.76, -H * 0.22),
      new THREE.Vector2(R * 1.04, -H * 0.08),
      new THREE.Vector2(R * 1.04, 0.085),
      new THREE.Vector2(R * 1.04, 0.085),
      new THREE.Vector2(R * 0.90, 0.085),
      new THREE.Vector2(R * 0.90, 0.085),
      new THREE.Vector2(R * 0.89, 0.0),
      new THREE.Vector2(R * 0.89, 0.0),
      new THREE.Vector2(0.005, 0.0)
    ];
    var geom = new THREE.LatheGeometry(pts, 24);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Carved Stone Cornice / Machicolation Collar Ring for Turret & Drum Eaves (32 segments)
   */
  function createCorniceRingLathe(innerRadius, outerRadius, height) {
    var rIn = innerRadius || 0.60;
    var rOut = outerRadius || 0.74;
    var H = height || 0.22;
    var pts = [
      new THREE.Vector2(0.005, 0),
      new THREE.Vector2(rIn * 0.96, 0),
      new THREE.Vector2(rIn * 1.03, H * 0.26),
      new THREE.Vector2(rIn + (rOut - rIn) * 0.55, H * 0.48),
      new THREE.Vector2(rOut * 0.96, H * 0.68),
      new THREE.Vector2(rOut, H * 0.76),
      new THREE.Vector2(rOut, H),
      new THREE.Vector2(rOut, H),
      new THREE.Vector2(0.005, H)
    ];
    var geom = new THREE.LatheGeometry(pts, 32);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Scalloped Fountain Basin & Pedestal (LatheGeometry, 32 segments)
   */
  function createFountainBasinLathe(radius, height) {
    var pts = [
      new THREE.Vector2(0.005, 0),
      new THREE.Vector2(radius * 0.62, 0),
      new THREE.Vector2(radius * 0.52, height * 0.12),
      new THREE.Vector2(radius * 0.28, height * 0.42),
      new THREE.Vector2(radius * 0.36, height * 0.56),
      new THREE.Vector2(radius * 0.98, height * 0.78),
      new THREE.Vector2(radius * 1.05, height * 0.92),
      new THREE.Vector2(radius * 0.90, height * 0.92),
      new THREE.Vector2(radius * 0.72, height * 0.72),
      new THREE.Vector2(0.005, height * 0.70)
    ];
    var geom = new THREE.LatheGeometry(pts, 32);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Onion / Bell Conservatory Dome (LatheGeometry, 32 segments)
   */
  function createBellDomeLathe(radius, height) {
    var pts = [new THREE.Vector2(0.005, 0)];
    var steps = 16;
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var r = Math.sin((1 - t * 0.88) * Math.PI * 0.55) * radius * (1 - t * 0.35);
      if (i === steps) r = 0.005;
      pts.push(new THREE.Vector2(Math.max(0.005, r), t * height));
    }
    var geom = new THREE.LatheGeometry(pts, 32);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Wooden Peg-Doll Citizen Cloak Body (LatheGeometry, 26 segments)
   */
  function createCitizenCloakLathe(radius, height) {
    var pts = [
      new THREE.Vector2(0.005, 0),
      new THREE.Vector2(radius * 0.95, 0.02),
      new THREE.Vector2(radius * 1.02, height * 0.24),
      new THREE.Vector2(radius * 0.82, height * 0.65),
      new THREE.Vector2(radius * 0.56, height * 0.92),
      new THREE.Vector2(0.005, height)
    ];
    var geom = new THREE.LatheGeometry(pts, 26);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Rimmed Terracotta Flowerpot / Sky Lantern Body (LatheGeometry, 26 segments)
   */
  function createPotLathe(radius, height) {
    var pts = [
      new THREE.Vector2(0.005, 0),
      new THREE.Vector2(radius * 0.68, 0),
      new THREE.Vector2(radius * 0.92, height * 0.80),
      new THREE.Vector2(radius * 1.04, height * 0.84),
      new THREE.Vector2(radius * 1.04, height),
      new THREE.Vector2(radius * 0.82, height),
      new THREE.Vector2(radius * 0.75, height * 0.75),
      new THREE.Vector2(0.005, height * 0.75)
    ];
    var geom = new THREE.LatheGeometry(pts, 26);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Faceted Cushion-Cut Brilliant Jewel Geometry (replaces primitive SphereGeometry gems)
   */
  function createFacetedGemGeometry(radius, depthScale) {
    var R = radius || 0.28;
    var D = (depthScale || 0.72) * R;
    var pts = [
      new THREE.Vector2(0.004, -D * 0.85),
      new THREE.Vector2(R * 0.52, -D * 0.35),
      new THREE.Vector2(R * 1.00, 0.0),
      new THREE.Vector2(R * 0.96, D * 0.22),
      new THREE.Vector2(R * 0.60, D * 0.58),
      new THREE.Vector2(0.004, D * 0.62)
    ];
    var geom = new THREE.LatheGeometry(pts, 10); // crisp 10-sided brilliant facets!
    var nonIdx = geom.index ? geom.toNonIndexed() : geom;
    nonIdx.computeVertexNormals();
    return nonIdx;
  }

  /**
   * Multi-Petal Sculpted Rosette Flower Geometry (central bud + 5 cupped outer petals)
   */
  function createRosetteFlowerGeometry(radius) {
    var R = radius || 0.095;
    var parts = [];
    var bud = new THREE.SphereGeometry(R * 0.48, 12, 10);
    bud.scale(1.0, 0.85, 1.0);
    bud.translate(0, R * 0.16, 0);
    parts.push(bud);

    for (var p = 0; p < 5; p++) {
      var ang = (p / 5) * Math.PI * 2;
      var petal = new THREE.SphereGeometry(R * 0.52, 10, 8);
      petal.scale(1.08, 0.44, 0.82);
      petal.rotateZ(0.34);
      petal.rotateY(ang);
      petal.translate(Math.cos(ang) * R * 0.50, R * 0.06, Math.sin(ang) * R * 0.50);
      parts.push(petal);
    }
    return mergeBufferGeometries(parts);
  }

  /**
   * Welded Organic Cumulus Cloud Lobe Geometry (flattened cloud base + soft billowy top)
   */
  function createOrganicCloudLobeGeometry(seed) {
    var g = new THREE.IcosahedronGeometry(1.0, 2);
    var pos = g.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i);
      var y = pos.getY(i);
      var z = pos.getZ(i);
      var billow = 1.0 + 0.14 * Math.sin(x * 3.1 + seed) * Math.cos(z * 2.8 - seed * 0.7) + 0.08 * Math.sin(y * 4.2 + seed * 1.4);
      var yy = y < -0.15 ? (-0.15 + (y + 0.15) * 0.34) : y * 0.96;
      pos.setXYZ(i, x * billow, yy * billow, z * billow);
    }
    g = computeSmoothWeldedNormals(g);

    // Bake sunlit crown vs cool shadow underside into vertex colors
    var p2 = g.attributes.position;
    var cols = new Float32Array(p2.count * 3);
    for (var k = 0; k < p2.count; k++) {
      var yn = clamp((p2.getY(k) + 0.45) / 1.45, 0.0, 1.0);
      var shade = 0.58 + 0.48 * Math.pow(yn, 0.75);
      cols[k * 3] = Math.min(1.12, shade * 1.04);
      cols[k * 3 + 1] = shade * 0.98;
      cols[k * 3 + 2] = Math.max(0.54, shade * 0.92 + (1.0 - yn) * 0.12);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return g;
  }

  /**
   * 3D Multi-Blade Grass & Wildflower Tuft Geometry (for foreground-dense / distance-faded meadow blades)
   */
  function createGrassTuftClusterGeometry() {
    var blades = [];
    var bladeCount = 5;
    for (var b = 0; b < bladeCount; b++) {
      var ang = (b / bladeCount) * Math.PI * 2 + (b % 2) * 0.35;
      var tilt = 0.24 + (b % 3) * 0.14;
      var h = 0.24 + (b % 3) * 0.07;
      var w = 0.046;

      var positions = [
        -w, 0.0, 0.0,
         w, 0.0, 0.0,
        -w * 0.55, h * 0.52, 0.03,
         w * 0.55, h * 0.52, 0.03,
         0.0, h, 0.10
      ];
      var uvs = [
        0.0, 0.0,
        1.0, 0.0,
        0.15, 0.5,
        0.85, 0.5,
        0.5, 1.0
      ];
      var indices = [
        0, 1, 3,
        0, 3, 2,
        2, 3, 4
      ];
      var bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      bg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      bg.setIndex(indices);
      bg.rotateX(tilt);
      bg.rotateY(ang);
      bg.translate(Math.cos(ang) * 0.04, 0, Math.sin(ang) * 0.04);
      var nonIdx = bg.toNonIndexed();
      // Bias blade normals upward so low-angle evening light catches grass tips warmly without harsh black backfaces
      var nArr = new Float32Array(nonIdx.attributes.position.count * 3);
      var pAttr = nonIdx.attributes.position;
      var cArr = new Float32Array(pAttr.count * 3);
      for (var vi = 0; vi < pAttr.count; vi++) {
        var vy = clamp(pAttr.getY(vi) / h, 0, 1);
        var nx = Math.cos(ang) * 0.35;
        var nz = Math.sin(ang) * 0.35;
        var ny = 0.92;
        var nl = Math.hypot(nx, ny, nz);
        nArr[vi * 3] = nx / nl;
        nArr[vi * 3 + 1] = ny / nl;
        nArr[vi * 3 + 2] = nz / nl;
        var ao = 0.52 + 0.62 * vy;
        cArr[vi * 3] = ao * 1.06;
        cArr[vi * 3 + 1] = ao * 1.04;
        cArr[vi * 3 + 2] = ao * 0.86;
      }
      nonIdx.setAttribute('normal', new THREE.BufferAttribute(nArr, 3));
      nonIdx.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
      blades.push(nonIdx);
    }
    return mergeBufferGeometries(blades);
  }

  // ===========================================================================
  // 5 DISTINCT TREE TRUNK & CANOPY SPECIES (Smooth Welded Normals + Vertex AO)
  // ===========================================================================

  /**
   * Standard Root-Flared Oak / Fir / Cypress Trunk + 3 Spreading Primary Branches
   */
  function createTreeTrunkWithBranchesGeometry() {
    var trunkPts = [
      new THREE.Vector2(0.005, -0.05),
      new THREE.Vector2(0.29, -0.05),
      new THREE.Vector2(0.24, 0.08),
      new THREE.Vector2(0.17, 0.30),
      new THREE.Vector2(0.135, 0.68),
      new THREE.Vector2(0.10, 1.06),
      new THREE.Vector2(0.07, 1.30),
      new THREE.Vector2(0.005, 1.34)
    ];
    var trunk = new THREE.LatheGeometry(trunkPts, 20);

    var branchA = new THREE.CylinderGeometry(0.038, 0.088, 0.78, 12);
    branchA.translate(0, 0.39, 0);
    branchA.rotateZ(-0.74);
    branchA.rotateY(0.38);
    branchA.translate(0.03, 0.76, 0.02);

    var branchB = new THREE.CylinderGeometry(0.035, 0.080, 0.70, 12);
    branchB.translate(0, 0.35, 0);
    branchB.rotateZ(0.68);
    branchB.rotateY(-1.15);
    branchB.translate(-0.03, 0.86, -0.02);

    var branchC = new THREE.CylinderGeometry(0.030, 0.068, 0.62, 10);
    branchC.translate(0, 0.31, 0);
    branchC.rotateZ(0.62);
    branchC.rotateY(2.15);
    branchC.translate(0.01, 0.98, 0.03);

    return mergeBufferGeometries([trunk, branchA, branchB, branchC]);
  }

  /**
   * Tall Curved Stone-Pine / Umbrella-Pine Trunk with High Forking Crown Limbs
   */
  function createUmbrellaPineTrunkGeometry() {
    var segs = 14;
    var curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, -0.05, 0.0),
      new THREE.Vector3(0.08, 0.45, 0.04),
      new THREE.Vector3(-0.05, 1.02, -0.03),
      new THREE.Vector3(0.03, 1.56, 0.02)
    ]);
    var mainStem = new THREE.TubeGeometry(curve, segs, 0.135, 14, false);
    // Taper stem radius from flare base to crown fork
    var pos = mainStem.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var y = pos.getY(i);
      var t = clamp((y + 0.05) / 1.62, 0, 1);
      var cx = 0.08 * Math.sin(t * Math.PI) - 0.05 * Math.sin(t * Math.PI * 2) * 0.4;
      var taper = 1.45 * Math.pow(1.0 - t * 0.52, 1.25);
      pos.setX(i, cx + (pos.getX(i) - cx) * taper);
      pos.setZ(i, (pos.getZ(i)) * taper);
    }
    mainStem.computeVertexNormals();

    var parts = [mainStem];
    var limbDirs = [
      { rz: -0.78, ry: 0.25, len: 0.78, y: 1.38 },
      { rz: -0.72, ry: 2.30, len: 0.74, y: 1.42 },
      { rz: -0.75, ry: -1.85, len: 0.72, y: 1.36 }
    ];
    for (var b = 0; b < limbDirs.length; b++) {
      var ld = limbDirs[b];
      var limb = new THREE.CylinderGeometry(0.036, 0.078, ld.len, 10);
      limb.translate(0, ld.len * 0.5, 0);
      limb.rotateZ(ld.rz);
      limb.rotateY(ld.ry);
      limb.translate(0.02, ld.y, 0.01);
      parts.push(limb);
    }
    return mergeBufferGeometries(parts);
  }

  /**
   * Asymmetric V-Forking Twin-Stem Silver Birch Trunk
   */
  function createTwinBirchTrunkGeometry() {
    var stemA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.04, -0.05, 0.0),
      new THREE.Vector3(-0.14, 0.48, 0.06),
      new THREE.Vector3(-0.28, 1.08, 0.10),
      new THREE.Vector3(-0.34, 1.62, 0.08)
    ]);
    var stemB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.04, -0.05, 0.0),
      new THREE.Vector3(0.16, 0.42, -0.05),
      new THREE.Vector3(0.32, 0.96, -0.10),
      new THREE.Vector3(0.38, 1.38, -0.08)
    ]);
    var tubeA = new THREE.TubeGeometry(stemA, 12, 0.072, 12, false);
    var tubeB = new THREE.TubeGeometry(stemB, 12, 0.062, 12, false);

    var twigA = new THREE.CylinderGeometry(0.022, 0.045, 0.52, 8);
    twigA.translate(0, 0.26, 0);
    twigA.rotateZ(0.55);
    twigA.rotateY(0.6);
    twigA.translate(-0.26, 1.05, 0.09);

    var twigB = new THREE.CylinderGeometry(0.020, 0.040, 0.46, 8);
    twigB.translate(0, 0.23, 0);
    twigB.rotateZ(-0.58);
    twigB.rotateY(-0.5);
    twigB.translate(0.30, 0.92, -0.09);

    return mergeBufferGeometries([tubeA, tubeB, twigA, twigB]);
  }

  /**
   * Builds a single smooth-welded organic foliage lobe with randomized UV scale/offset
   * and baked vertex-color internal AO + sunlit rim gradient.
   */
  function createWeldedCanopyLobe(rx, ry, rz, ox, oy, oz, seed, crownCenterY, crownSpanY, flatBottom) {
    var rand = mulberry32(seed * 97 + 13);
    var g = new THREE.IcosahedronGeometry(1.0, 2);
    var pos = g.attributes.position;
    var p1 = rand() * 6.28;
    var p2 = rand() * 6.28;
    var p3 = rand() * 6.28;

    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i);
      var y = pos.getY(i);
      var z = pos.getZ(i);
      var disp =
        1.0 +
        0.16 * Math.sin(x * 3.7 + p1) * Math.cos(z * 3.5 + p2) +
        0.11 * Math.cos(y * 4.6 + x * 2.9 + p3) +
        0.06 * Math.sin((x + z) * 6.1 - p1);
      var yy = y;
      if (flatBottom && yy < -0.18) {
        yy = -0.18 + (yy + 0.18) * 0.32;
      }
      pos.setXYZ(i, x * rx * disp + ox, yy * ry * disp + oy, z * rz * disp + oz);
    }

    g = computeSmoothWeldedNormals(g);

    var wPos = g.attributes.position;
    var wNorm = g.attributes.normal;
    var uvArr = new Float32Array(wPos.count * 2);
    var colArr = new Float32Array(wPos.count * 3);

    // Per-lobe randomized UV scale (0.75..1.48) and UV phase offset to abolish repeated leaf stamps
    var uvScale = 0.75 + rand() * 0.73;
    var uOff = rand() * 3.7;
    var vOff = rand() * 3.7;

    for (var k = 0; k < wPos.count; k++) {
      var vx = wPos.getX(k);
      var vy = wPos.getY(k);
      var vz = wPos.getZ(k);
      var lx = (vx - ox) / Math.max(0.15, rx);
      var ly = (vy - oy) / Math.max(0.15, ry);
      var lz = (vz - oz) / Math.max(0.15, rz);

      var u = (Math.atan2(lz, lx) / (Math.PI * 2) + 0.5) * uvScale * 1.4 + uOff;
      var v = (ly * 0.5 + 0.5) * uvScale * 1.1 + vOff;
      uvArr[k * 2] = u;
      uvArr[k * 2 + 1] = v;

      // Baked Canopy AO & Sunlit Rim: dark inside/underside (0.42..0.55), warm bright outer crown (1.08..1.20)
      var hFrac = clamp((vy - (crownCenterY - crownSpanY * 0.5)) / Math.max(0.3, crownSpanY), 0, 1);
      var radialDist = clamp(Math.hypot(vx, vz) / 1.05, 0, 1.15);
      var lobeUp = clamp(wNorm.getY(k) * 0.5 + 0.5, 0, 1);
      var pocketAO = 0.42 + 0.34 * hFrac + 0.22 * lobeUp + 0.16 * radialDist;
      pocketAO = clamp(pocketAO, 0.40, 1.20);

      colArr[k * 3] = pocketAO * (0.96 + 0.09 * hFrac);
      colArr[k * 3 + 1] = pocketAO * (0.98 + 0.05 * hFrac);
      colArr[k * 3 + 2] = pocketAO * (1.03 - 0.10 * hFrac);
    }

    g.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    g.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    return g;
  }

  /**
   * 1. Tiered Spreading Oak ('oakTiered'):
   *    3 horizontal lower bough shelves + distinct negative-space branch gap + asymmetric upper crown
   */
  function createOakTieredCanopyGeometry() {
    var lobes = [
      // Lower horizontal bough pads (y ~ 1.14..1.28, spread outward leaving trunk/branches visible!)
      createWeldedCanopyLobe(0.56, 0.29, 0.48, -0.58, 1.18, 0.22, 11, 1.62, 1.35, true),
      createWeldedCanopyLobe(0.52, 0.27, 0.50, 0.62, 1.24, -0.18, 23, 1.62, 1.35, true),
      createWeldedCanopyLobe(0.46, 0.26, 0.48, 0.06, 1.20, -0.56, 37, 1.62, 1.35, true),
      // Mid-upper offset shoulder lobe (visible air gap around y ~ 1.42)
      createWeldedCanopyLobe(0.50, 0.34, 0.46, -0.26, 1.72, -0.14, 53, 1.62, 1.35, false),
      // High sunlit asymmetric crown dome + side tuft
      createWeldedCanopyLobe(0.58, 0.38, 0.52, 0.18, 1.98, 0.14, 71, 1.62, 1.35, false),
      createWeldedCanopyLobe(0.36, 0.25, 0.36, 0.50, 1.66, 0.34, 89, 1.62, 1.35, true)
    ];
    return mergeBufferGeometries(lobes);
  }

  /**
   * 2. Columnar Cypress / Lombardy Poplar ('cypressColumnar'):
   *    Tall slender flame silhouette (height 2.85..3.25m, radius 0.38..0.50m) of 6 spiraled tufts
   */
  function createCypressColumnarCanopyGeometry() {
    var lobes = [
      createWeldedCanopyLobe(0.46, 0.44, 0.44, 0.03, 1.04, -0.02, 17, 1.95, 2.25, false),
      createWeldedCanopyLobe(0.44, 0.46, 0.42, -0.08, 1.46, 0.06, 31, 1.95, 2.25, false),
      createWeldedCanopyLobe(0.40, 0.45, 0.39, 0.07, 1.88, 0.04, 47, 1.95, 2.25, false),
      createWeldedCanopyLobe(0.34, 0.42, 0.33, -0.05, 2.28, -0.05, 61, 1.95, 2.25, false),
      createWeldedCanopyLobe(0.26, 0.38, 0.25, 0.03, 2.64, 0.02, 79, 1.95, 2.25, false),
      createWeldedCanopyLobe(0.16, 0.32, 0.16, 0.00, 2.94, 0.00, 97, 1.95, 2.25, false)
    ];
    return mergeBufferGeometries(lobes);
  }

  /**
   * 3. Mediterranean Stone Pine / Umbrella Pine ('umbrellaPine'):
   *    High exposed curved trunk up to 1.45m topped by 3 flat-bottomed wide tabular canopy plates
   */
  function createUmbrellaPineCanopyGeometry() {
    var lobes = [
      createWeldedCanopyLobe(0.84, 0.25, 0.76, -0.22, 1.74, 0.14, 19, 1.86, 0.85, true),
      createWeldedCanopyLobe(0.76, 0.24, 0.72, 0.38, 1.82, -0.18, 41, 1.86, 0.85, true),
      createWeldedCanopyLobe(0.68, 0.26, 0.64, 0.02, 2.04, 0.04, 67, 1.86, 0.85, true)
    ];
    return mergeBufferGeometries(lobes);
  }

  /**
   * 4. Twin-Stem Airy Birch / Orchard Tree ('twinBirch'):
   *    Two distinct airy leaf clouds at different heights over V-forking pale trunks
   */
  function createTwinBirchCanopyGeometry() {
    var lobes = [
      // Left taller stem airy cloud cluster
      createWeldedCanopyLobe(0.46, 0.34, 0.44, -0.38, 1.66, 0.10, 29, 1.58, 1.25, false),
      createWeldedCanopyLobe(0.36, 0.28, 0.35, -0.22, 1.98, 0.04, 43, 1.58, 1.25, false),
      createWeldedCanopyLobe(0.32, 0.24, 0.32, -0.56, 1.42, 0.22, 59, 1.58, 1.25, false),
      // Right lower stem airy cloud cluster (clear sky gap in the middle!)
      createWeldedCanopyLobe(0.44, 0.31, 0.42, 0.42, 1.38, -0.10, 73, 1.58, 1.25, false),
      createWeldedCanopyLobe(0.32, 0.25, 0.30, 0.56, 1.16, -0.20, 83, 1.58, 1.25, false)
    ];
    return mergeBufferGeometries(lobes);
  }

  /**
   * 5. Ragged Layered Alpine Fir ('raggedFir'):
   *    5 asymmetric drooping branch whorls with deep notches & organic bough sweep (not a clean cone!)
   */
  function createRaggedFirCanopyGeometry(baseRadius, totalHeight) {
    var R = baseRadius || 0.84;
    var H = totalHeight || 2.25;
    var whorls = [];
    var tiers = [
      { y0: 0.68, h: 0.54, r: R * 1.02, offX: 0.03, offZ: -0.02, freq: 5, phase: 0.4 },
      { y0: 1.08, h: 0.50, r: R * 0.82, offX: -0.04, offZ: 0.03, freq: 6, phase: 1.7 },
      { y0: 1.46, h: 0.46, r: R * 0.63, offX: 0.03, offZ: 0.02, freq: 5, phase: 2.9 },
      { y0: 1.82, h: 0.42, r: R * 0.44, offX: -0.02, offZ: -0.02, freq: 4, phase: 4.1 },
      { y0: 2.14, h: 0.46, r: R * 0.25, offX: 0.00, offZ: 0.00, freq: 3, phase: 5.2 }
    ];

    for (var t = 0; t < tiers.length; t++) {
      var tr = tiers[t];
      var pts = [
        new THREE.Vector2(0.005, tr.y0 + 0.06),
        new THREE.Vector2(tr.r * 0.98, tr.y0),
        new THREE.Vector2(tr.r * 1.04, tr.y0 + tr.h * 0.16),
        new THREE.Vector2(tr.r * 0.68, tr.y0 + tr.h * 0.52),
        new THREE.Vector2(tr.r * 0.26, tr.y0 + tr.h * 0.86),
        new THREE.Vector2(0.005, tr.y0 + tr.h)
      ];
      var wg = new THREE.LatheGeometry(pts, 26);
      var pos = wg.attributes.position;
      for (var i = 0; i < pos.count; i++) {
        var x = pos.getX(i);
        var y = pos.getY(i);
        var z = pos.getZ(i);
        var rr = Math.hypot(x, z);
        if (rr > 0.02) {
          var ang = Math.atan2(z, x);
          var notch = 1.0 + 0.22 * Math.sin(ang * tr.freq + tr.phase) + 0.12 * Math.cos(ang * (tr.freq + 2) - tr.phase * 1.4);
          var droop = -0.06 * (rr / Math.max(0.15, tr.r)) * (0.6 + 0.4 * Math.sin(ang * tr.freq + tr.phase));
          pos.setXYZ(i, x * notch + tr.offX, y + droop, z * notch + tr.offZ);
        }
      }
      wg = computeSmoothWeldedNormals(wg);

      var p2 = wg.attributes.position;
      var u2 = wg.attributes.uv;
      var cols = new Float32Array(p2.count * 3);
      for (var k = 0; k < p2.count; k++) {
        var vy = p2.getY(k);
        var localT = clamp((vy - tr.y0) / tr.h, 0, 1);
        var globalT = clamp((vy - 0.68) / H, 0, 1);
        if (u2) {
          u2.setXY(k, u2.getX(k) * (1.2 + t * 0.15) + t * 0.31, u2.getY(k) * 0.9 + t * 0.27);
        }
        var ao = clamp(0.40 + 0.34 * localT + 0.36 * globalT, 0.38, 1.16);
        cols[k * 3] = ao * 0.95;
        cols[k * 3 + 1] = ao * 1.00;
        cols[k * 3 + 2] = ao * 0.98;
      }
      wg.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      whorls.push(wg);
    }

    return mergeBufferGeometries(whorls);
  }

  /**
   * Understory Forest-Floor Shrub / Fern Mound Cluster (for tree bases & cliff ledges)
   */
  function createUnderstoryShrubGeometry(seed) {
    var s = seed || 1;
    var lobes = [
      createWeldedCanopyLobe(0.42, 0.24, 0.38, 0.0, 0.16, 0.0, s * 13, 0.20, 0.36, true),
      createWeldedCanopyLobe(0.30, 0.20, 0.28, -0.26, 0.13, 0.14, s * 29, 0.20, 0.36, true),
      createWeldedCanopyLobe(0.28, 0.19, 0.26, 0.24, 0.12, -0.12, s * 43, 0.20, 0.36, true)
    ];
    return mergeBufferGeometries(lobes);
  }

  // Backward-compatible wrapper in case any external caller invokes createTreeCanopyClusterGeometry
  function createTreeCanopyClusterGeometry(variant) {
    if (variant === 'cypressColumnar') return createCypressColumnarCanopyGeometry();
    if (variant === 'umbrellaPine') return createUmbrellaPineCanopyGeometry();
    if (variant === 'twinBirch') return createTwinBirchCanopyGeometry();
    if (variant === 'raggedFir') return createRaggedFirCanopyGeometry(0.84, 2.25);
    return createOakTieredCanopyGeometry();
  }

  function createConiferTreeLathe(baseRadius, height) {
    return createRaggedFirCanopyGeometry(baseRadius || 0.84, height || 2.20);
  }

  // ===========================================================================
  // ANGULAR BUTTRESSED CASTLE CLIFF & 3-LAYER OVERLAPPING ESCARPMENT / MASSIFS
  // ===========================================================================

  /**
   * Sculpted Angular Buttressed Castle Cliff Mesh (7 sharp rock buttress ribs + stepped horizontal ledges)
   */
  function createCliffRockGeometry(topRadius, bottomRadius, height, radialSegs, heightSegs) {
    var rSeg = radialSegs || 64;
    var hSeg = heightSegs || 14;
    var geom = new THREE.CylinderGeometry(topRadius, bottomRadius, height, rSeg, hSeg, false);
    var pos = geom.attributes.position;
    var uv = geom.attributes.uv;
    var halfH = height * 0.5;

    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i);
      var y = pos.getY(i);
      var z = pos.getZ(i);
      var r = Math.hypot(x, z);
      if (r > 0.25) {
        var ang = Math.atan2(z, x);
        var hNorm = (y + halfH) / height; // 0 at bottom -> 1 at top
        var socketTaper = 1.0 - Math.pow(Math.max(0, hNorm), 2.8) * 0.78;

        // 7 angular ridge buttresses (triangle-wave fold rather than smooth sine cylinder!)
        var fold7 = 1.0 - Math.abs(((ang * 7.0 / Math.PI) % 2.0 + 2.0) % 2.0 - 1.0) * 2.0; // -1..+1 sharp ridge
        var fold11 = 1.0 - Math.abs((((ang + 0.4) * 11.0 / Math.PI) % 2.0 + 2.0) % 2.0 - 1.0) * 2.0;
        // Stepped sedimentary rock shelf benches along height
        var shelfStep = Math.floor(hNorm * 4.0) * 0.08 + smoothstep(0.35, 0.55, (hNorm * 4.0) % 1.0) * 0.10;
        var benchBulge = (1.0 - hNorm) * 0.26 - shelfStep * 0.35;

        var crag = (0.42 * fold7 + 0.20 * fold11 + benchBulge) * socketTaper;
        // Keep stair gateway corridor (~0.55 rad) tidy
        var stairDiff = Math.atan2(Math.sin(ang - 0.55), Math.cos(ang - 0.55));
        if (Math.abs(stairDiff) < 0.38) {
          crag *= 0.30;
        }

        var newR = Math.max(1.2, r + crag);
        var scale = newR / r;
        var ledgeY = (hNorm > 0.06 && hNorm < 0.90)
          ? (0.055 * Math.sin(ang * 6.0) * Math.cos(hNorm * Math.PI * 4.0))
          : 0;
        var nx = x * scale;
        var ny = y + ledgeY;
        var nz = z * scale;
        pos.setXYZ(i, nx, ny, nz);

        if (uv) {
          var arcU = (ang / (Math.PI * 2) + 0.5) * 4.0;
          var vertV = (ny + halfH) / 1.85;
          uv.setXY(i, arcU, vertV);
        }
      }
    }
    geom = computeSmoothWeldedNormals(geom);
    return geom;
  }

  /**
   * Faceted Angular Foothill & Foreground Boundary Stone Boulder
   */
  function createChamferedBoulderGeometry(seed) {
    var rand = mulberry32(seed || 901);
    var p1 = rand() * 6.28;
    var p2 = rand() * 6.28;
    var geom = new THREE.IcosahedronGeometry(1.0, 2);
    var pos = geom.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i);
      var y = pos.getY(i);
      var z = pos.getZ(i);
      // Angular planar rock facets
      var facet =
        1.0 +
        0.18 * Math.abs(Math.sin(x * 2.6 + p1)) -
        0.14 * Math.abs(Math.cos(z * 2.8 + p2)) +
        0.09 * Math.cos(y * 3.5 - x * 2.2 + p1);
      var yy = y < -0.22 ? (-0.22 + (y + 0.22) * 0.28) : y * 0.80;
      pos.setXYZ(i, x * facet * 1.15, yy * facet, z * facet);
    }
    var nonIdx = geom.index ? geom.toNonIndexed() : geom;
    nonIdx.computeVertexNormals();
    return normalizeWorldTiledUVs(nonIdx, 1.8);
  }

  /**
   * Rolling Playfield Meadow Terrain (radius 26.8m, 72 angular x 30 radial rings)
   * Strictly preserves y = 0.0 under town cobble plaza, ribbon road, castle cliff & stair landing,
   * while sculpting gentle y = -0.08..+0.36m rolling meadow swells across open grassland!
   */
  function createMeadowTerrainGeometry(outerRadius, radialSegs, angularSegs) {
    var R = outerRadius || 26.8;
    var rSteps = radialSegs || 30;
    var aSegs = angularSegs || 72;

    var roadPts = [
      [0.45, 0.95],
      [1.55, 1.32],
      [2.15, 1.30],
      [3.35, 1.15],
      [5.40, 2.40],
      [7.25, 3.72],
      [8.60, 4.70],
      [10.50, 6.05]
    ];

    function meadowHeightAt(x, z) {
      // Flat protection masks for town plaza, castle cliff/stair landing & ribbon road
      var dTown = Math.hypot(x - 3.35, z - 1.15);
      var townMask = smoothstep(5.85, 7.60, dTown);

      var dCastle = Math.hypot(x - (-4.15), z - (-1.85));
      var castleMask = smoothstep(6.25, 8.20, dCastle);

      var dStairFoot = Math.hypot(x - 0.85, z - 1.15);
      var stairMask = smoothstep(1.90, 3.20, dStairFoot);

      var minRoadDist = 99.0;
      for (var rp = 0; rp < roadPts.length - 1; rp++) {
        var ax = roadPts[rp][0], az = roadPts[rp][1];
        var bx = roadPts[rp + 1][0], bz = roadPts[rp + 1][1];
        var vx = bx - ax, vz = bz - az;
        var wx = x - ax, wz = z - az;
        var l2 = vx * vx + vz * vz + 1e-6;
        var t = clamp((wx * vx + wz * vz) / l2, 0.0, 1.0);
        var dSeg = Math.hypot(x - (ax + vx * t), z - (az + vz * t));
        if (dSeg < minRoadDist) minRoadDist = dSeg;
      }
      var roadMask = smoothstep(1.35, 2.85, minRoadDist);

      var flatMask = townMask * castleMask * stairMask * roadMask;
      if (flatMask <= 0.001) return 0.0;

      // Natural rolling meadow swells + shallow hollows (catches low 21.9° evening golden light!)
      var swell =
        0.15 * Math.sin(x * 0.21 + z * 0.14 + 0.6) +
        0.12 * Math.cos(x * 0.15 - z * 0.23 + 1.1) +
        0.07 * Math.sin((x + z) * 0.34 - 0.5) +
        0.05;

      // Keep outer rim y near -0.02..+0.08 to stitch seamlessly into outerSkirt at r = 25.8m
      var rCenter = Math.hypot(x - 0.5, z);
      var rimBlend = 1.0 - smoothstep(22.5, 26.6, rCenter) * 0.55;
      return clamp(swell * flatMask * rimBlend, -0.08, 0.36);
    }

    var positions = [];
    var uvs = [];
    var indices = [];

    // Center vertex (index 0) at (0.5, y0, 0.0)
    var yCenter = meadowHeightAt(0.5, 0.0);
    positions.push(0.5, yCenter, 0.0);
    uvs.push(0.5 / 4.2, 0.0 / 4.2);

    for (var ri = 1; ri <= rSteps; ri++) {
      var rt = ri / rSteps;
      var rad = R * Math.pow(rt, 0.94);
      for (var ai = 0; ai < aSegs; ai++) {
        var ang = (ai / aSegs) * Math.PI * 2;
        var x = 0.5 + Math.cos(ang) * rad;
        var z = Math.sin(ang) * rad;
        var y = (ri === rSteps) ? -0.05 : meadowHeightAt(x, z);
        positions.push(x, y, z);
        // Unified world-planar UV scale: 1 tile = 4.2m everywhere!
        uvs.push(x / 4.2, z / 4.2);
      }
    }

    // Ring 1 triangles around center vertex 0 (+Y upward normal: (0, next, curr))
    for (var a0 = 0; a0 < aSegs; a0++) {
      var n0 = (a0 + 1) % aSegs;
      indices.push(0, 1 + n0, 1 + a0);
    }

    // Outer radial quads
    for (var r = 1; r < rSteps; r++) {
      var rowCurr = 1 + (r - 1) * aSegs;
      var rowNext = 1 + r * aSegs;
      for (var a = 0; a < aSegs; a++) {
        var an = (a + 1) % aSegs;
        var c0 = rowCurr + a;
        var c1 = rowCurr + an;
        var d0 = rowNext + a;
        var d1 = rowNext + an;
        indices.push(c0, c1, d1);
        indices.push(c0, d1, d0);
      }
    }

    var geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Beveled Organic Cobblestone Town Plaza Disc (48 angular segments, 3 radial rings, top y = +0.038)
   */
  function createCobblePlazaGeometry(radius, thickness) {
    var R = radius || 5.6;
    var topY = (thickness || 0.076) * 0.5;
    var botY = -topY;
    var segs = 48;

    var positions = [];
    var uvs = [];
    var indices = [];

    function outerRadAt(ang) {
      var cliffDir = Math.cos(ang - 2.75);
      var cliffIndent = cliffDir > 0.2 ? (cliffDir - 0.2) * 0.65 : 0;
      return R + 0.20 * Math.sin(ang * 3 + 0.5) + 0.12 * Math.cos(ang * 5 - 0.8) - cliffIndent;
    }

    positions.push(0, topY, 0);
    uvs.push(0.5, 0.5);

    var uvSpan = R * 2.05;
    for (var i = 0; i < segs; i++) {
      var a = (i / segs) * Math.PI * 2;
      var rFlat = outerRadAt(a) - 0.36;
      var x1 = Math.cos(a) * rFlat;
      var z1 = Math.sin(a) * rFlat;
      positions.push(x1, topY, z1);
      uvs.push(0.5 + x1 / uvSpan, 0.5 - z1 / uvSpan);
    }

    for (var j = 0; j < segs; j++) {
      var a2 = (j / segs) * Math.PI * 2;
      var rMid = outerRadAt(a2) - 0.12;
      var x2 = Math.cos(a2) * rMid;
      var z2 = Math.sin(a2) * rMid;
      positions.push(x2, topY * 0.55, z2);
      uvs.push(0.5 + x2 / uvSpan, 0.5 - z2 / uvSpan);
    }

    for (var k = 0; k < segs; k++) {
      var a3 = (k / segs) * Math.PI * 2;
      var rOut = outerRadAt(a3);
      var x3 = Math.cos(a3) * rOut;
      var z3 = Math.sin(a3) * rOut;
      positions.push(x3, botY, z3);
      uvs.push(0.5 + x3 / uvSpan, 0.5 - z3 / uvSpan);
    }

    for (var s = 0; s < segs; s++) {
      var next = (s + 1) % segs;
      var r1Curr = 1 + s;
      var r1Next = 1 + next;
      indices.push(0, r1Next, r1Curr);

      var r2Curr = 1 + segs + s;
      var r2Next = 1 + segs + next;
      indices.push(r1Curr, r1Next, r2Next);
      indices.push(r1Curr, r2Next, r2Curr);

      var r3Curr = 1 + segs * 2 + s;
      var r3Next = 1 + segs * 2 + next;
      indices.push(r2Curr, r2Next, r3Next);
      indices.push(r2Curr, r3Next, r3Curr);
    }

    var geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Curved Beveled Cobblestone Ribbon Road Mesh (width 1.75m, thickness 0.064m, 36 segments)
   */
  function createRibbonRoadGeometry(controlPoints, roadWidth, thickness, segments) {
    var vecs = controlPoints.map(function (p) {
      return new THREE.Vector3(p[0], 0, p[1]);
    });
    var curve = new THREE.CatmullRomCurve3(vecs);
    var segs = segments || 36;
    var hw = (roadWidth || 1.75) * 0.5;
    var topY = (thickness || 0.064) * 0.54;
    var botY = -(thickness || 0.064) * 0.46;

    var profOffsets = [-hw, -hw * 0.80, 0, hw * 0.80, hw];
    var profHeights = [botY, topY * 0.90, topY, topY * 0.90, botY];
    var profU = [0.0, 0.12, 0.50, 0.88, 1.0];
    var cols = profOffsets.length;

    var positions = [];
    var uvs = [];
    var indices = [];
    var runningLen = 0;
    var prevPt = null;

    for (var i = 0; i <= segs; i++) {
      var t = i / segs;
      var pt = curve.getPoint(t);
      var tan = curve.getTangent(t).normalize();
      var rx = -tan.z;
      var rz = tan.x;

      if (prevPt) {
        runningLen += pt.distanceTo(prevPt);
      }
      prevPt = pt;

      var vCoord = runningLen / 11.5;
      for (var c = 0; c < cols; c++) {
        var off = profOffsets[c];
        positions.push(pt.x + rx * off, profHeights[c], pt.z + rz * off);
        uvs.push(profU[c], vCoord);
      }
    }

    for (var r = 0; r < segs; r++) {
      for (var c = 0; c < cols - 1; c++) {
        var a = r * cols + c;
        var b = a + 1;
        var d = (r + 1) * cols + c;
        var e = d + 1;
        indices.push(a, b, e);
        indices.push(a, e, d);
      }
    }

    var geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Seamless Rolling Outer Meadow Skirt (r = 25.5m -> 92.0m)
   * FIXED: UVs strictly use world planar scale (x / 4.2, z / 4.2) matching mainGround!
   */
  function createOuterMeadowSkirtGeometry(innerR, outerR, radialSteps, angularSegs) {
    var rIn = innerR || 25.5;
    var rOut = outerR || 92.0;
    var rSteps = radialSteps || 18;
    var aSegs = angularSegs || 84;

    var positions = [];
    var uvs = [];
    var indices = [];

    for (var ri = 0; ri <= rSteps; ri++) {
      var rt = ri / rSteps;
      var rad = rIn + (rOut - rIn) * Math.pow(rt, 1.12);
      for (var ai = 0; ai <= aSegs; ai++) {
        var ang = (ai / aSegs) * Math.PI * 2;
        var x = Math.cos(ang) * rad + 0.5;
        var z = Math.sin(ang) * rad;

        var frontMask = (z > 13 && Math.abs(x) < 16) ? 0.22 : 1.0;
        var swell =
          Math.pow(rt, 1.25) *
          (0.85 + 0.72 * Math.sin(ang * 3 + rt * 2.8) + 0.48 * Math.cos(ang * 5 - rt * 2.1)) *
          frontMask;
        var y = -0.05 + swell;

        positions.push(x, y, z);
        // Exact 1 tile = 4.2m world planar UV (fixes 8.5x magnified speckle bug!)
        uvs.push(x / 4.2, z / 4.2);
      }
    }

    var stride = aSegs + 1;
    for (var r = 0; r < rSteps; r++) {
      for (var a = 0; a < aSegs; a++) {
        var i0 = r * stride + a;
        var i1 = i0 + 1;
        var i2 = (r + 1) * stride + a;
        var i3 = i2 + 1;
        indices.push(i0, i1, i3);
        indices.push(i0, i3, i2);
      }
    }

    var geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Sculpted Independent Angular Cliff Massif / Escarpment Buttress Block
   * Breaks up continuous ring walls into overlapping asymmetric peaks, sharp ridgelines,
   * vertical planar cliff facets (catching golden sunlight on W/SW faces vs deep purple shadow on E/NE faces),
   * erosion gullies, and sweeping scree/talus aprons at the foot!
   */
  function createAngularCliffMassifGeometry(opts) {
    var cfg = opts || {};
    var width = cfg.width || 24.0;
    var depth = cfg.depth || 13.5;
    var peakH = cfg.height || 12.0;
    var skew = typeof cfg.skew === 'number' ? cfg.skew : -0.18;
    var subPeaks = cfg.subPeaks || 3;
    var seed = cfg.seed || 11;
    var nx = cfg.segX || 40;
    var nz = cfg.segZ || 22;
    var rand = mulberry32(seed * 313 + 7);
    var p1 = rand() * 6.28;
    var p2 = rand() * 6.28;

    var positions = [];
    var uvs = [];
    var indices = [];

    for (var iz = 0; iz <= nz; iz++) {
      var tz = iz / nz; // 0 = front scree foot (facing diorama), 1 = back slope
      for (var ix = 0; ix <= nx; ix++) {
        var tx = ix / nx; // 0 .. 1 along massif ridge width
        var uCentered = (tx - 0.5) * 2.0; // -1 .. +1

        // Asymmetric multi-peak ridge crest with sharp cols (saddles) & folded ridgeline
        var envSpan = Math.pow(Math.max(0.0, 1.0 - Math.pow(Math.abs(uCentered - skew * 0.35), 2.1)), 0.78);
        var multiPeak =
          0.66 +
          0.32 * (1.0 - Math.abs(((tx * subPeaks * 2.0 + p1 * 0.3) % 2.0) - 1.0) * 2.0) +
          0.16 * (1.0 - Math.abs(((tx * (subPeaks + 2) * 2.0 + p2 * 0.3) % 2.0) - 1.0) * 2.0);
        multiPeak = clamp(multiPeak, 0.24, 1.15);

        // Crest Z-line zig-zags forward and back along X so sunlit SW facets and shadowed E facets alternate sharply!
        var crestT = 0.44 + 0.12 * Math.sin(tx * Math.PI * subPeaks + p1) + 0.06 * Math.cos(tx * Math.PI * (subPeaks + 2) - p2);

        // Cross-section: concave scree/talus fan (0..0.24) -> steep angular cliff face & rock bench (0.24..crestT) -> gentler backslope
        var crossProfile;
        if (tz < crestT) {
          var f = tz / Math.max(0.08, crestT);
          if (f < 0.36) {
            // Sweeping talus / scree apron at cliff foot
            var ft = f / 0.36;
            crossProfile = 0.24 * Math.pow(ft, 1.65);
          } else {
            // Steep faceted escarpment with mid-cliff rock ledge
            var ct = (f - 0.36) / 0.64;
            var ledge = 0.07 * smoothstep(0.32, 0.46, ct) - 0.07 * smoothstep(0.46, 0.58, ct);
            crossProfile = 0.24 + 0.76 * Math.pow(ct, 0.72) + ledge;
          }
        } else {
          var b = (tz - crestT) / Math.max(0.08, 1.0 - crestT);
          crossProfile = Math.pow(1.0 - b, 1.35);
        }

        // Vertical erosion gullies (couloirs) carved down the cliff face
        var gullyWave = Math.pow(0.5 + 0.5 * Math.sin(tx * Math.PI * (subPeaks * 2 + 1) + tz * 2.2 + p2), 4.0);
        var gullyCut = gullyWave * 0.18 * smoothstep(0.15, 0.75, crossProfile);

        // Planar angular rock spur displacement in X/Z
        var spurFold = (1.0 - Math.abs(((tx * 7.0 + tz * 1.4 + p1) % 2.0) - 1.0) * 2.0);
        var x = uCentered * width * 0.5 + spurFold * 0.65 * crossProfile;
        var z = (tz - 0.42) * depth + spurFold * 0.55 * (1.0 - Math.abs(tz - crestT));
        var y = -0.55 + peakH * envSpan * multiPeak * Math.max(0, crossProfile - gullyCut);

        positions.push(x, y, z);
        uvs.push((x + width * 0.5) / 7.5, Math.max(0, y + 0.55) / 6.5);
      }
    }

    var stride = nx + 1;
    for (var rz = 0; rz < nz; rz++) {
      for (var rx = 0; rx < nx; rx++) {
        var i0 = rz * stride + rx;
        var i1 = i0 + 1;
        var i2 = (rz + 1) * stride + rx;
        var i3 = i2 + 1;
        // As x increases (+X) and z increases (+Z): (+Z) x (+X) = +Y -> (i0, i2, i3) and (i0, i3, i1)
        indices.push(i0, i2, i3);
        indices.push(i0, i3, i1);
      }
    }

    var geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * 3D Multi-Peak Ridge Ring with Sharp Saddles, Ridges & Talus Slopes (for mid-pasture hills & far horizon)
   * Keeps front viewing corridor (z > 15, |x| < 13) open and low.
   */
  function createDistantRingTerrainGeometry(innerR, outerR, minH, maxH, radialSteps, angularSegs, seed, frontLowScale) {
    var rSteps = radialSteps || 14;
    var aSegs = angularSegs || 128;
    var fScale = typeof frontLowScale === 'number' ? frontLowScale : 0.10;

    var positions = [];
    var uvs = [];
    var indices = [];

    for (var ri = 0; ri <= rSteps; ri++) {
      var rt = ri / rSteps;
      for (var ai = 0; ai <= aSegs; ai++) {
        var ang = (ai / aSegs) * Math.PI * 2;

        // Zig-zag ridge crest radius so peaks step forward & back rather than forming a circular tube!
        var crestShift = 0.44 + 0.14 * Math.sin(ang * 5.0 + seed) + 0.08 * Math.cos(ang * 9.0 - seed * 1.4);
        var radJitter = 1.0 + 0.07 * Math.sin(ang * 6.0 + rt * 3.0 + seed);
        var rad = (innerR + (outerR - innerR) * rt) * radJitter;
        var x = Math.cos(ang) * rad + 0.5;
        var z = Math.sin(ang) * rad;

        // Sharp triangle-folded mountain peaks separated by deep U-shaped cols/valleys
        var triA = 1.0 - Math.abs((((ang * 5.0 / Math.PI) + seed * 0.37) % 2.0 + 2.0) % 2.0 - 1.0) * 2.0;
        var triB = 1.0 - Math.abs((((ang * 9.0 / Math.PI) - seed * 0.61) % 2.0 + 2.0) % 2.0 - 1.0) * 2.0;
        var valleyPass = Math.pow(0.5 + 0.5 * Math.sin(ang * 3.0 + seed * 1.9), 1.6);

        var ridgeFactor = clamp(0.46 + 0.30 * triA + 0.18 * triB, 0.04, 1.0) * (0.35 + 0.65 * valleyPass);
        var peakH = minH + (maxH - minH) * ridgeFactor;

        // Talus-to-ridge asymmetric cross-profile
        var crossBell;
        if (rt < crestShift) {
          var f = rt / Math.max(0.1, crestShift);
          crossBell = f < 0.32 ? (0.20 * Math.pow(f / 0.32, 1.7)) : (0.20 + 0.80 * Math.pow((f - 0.32) / 0.68, 0.78));
        } else {
          var b = (rt - crestShift) / Math.max(0.1, 1.0 - crestShift);
          crossBell = Math.pow(1.0 - b, 1.3);
        }

        // Front camera corridor around z > 15, |x| < 13 (angle near +PI/2)
        var frontness = Math.max(0, Math.sin(ang));
        var centerXMask = Math.max(0, 1.0 - Math.abs(Math.cos(ang)) / 0.46);
        var openGate = 1.0 - (1.0 - fScale) * Math.pow(frontness, 2.6) * centerXMask;

        var y = -0.45 + peakH * crossBell * openGate;
        positions.push(x, y, z);
        // World-scaled UVs (no 72x micro-scale repetition!)
        uvs.push((ai / aSegs) * 16.0, Math.max(0, y + 0.45) / 7.2);
      }
    }

    var stride = aSegs + 1;
    for (var r = 0; r < rSteps; r++) {
      for (var a = 0; a < aSegs; a++) {
        var i0 = r * stride + a;
        var i1 = i0 + 1;
        var i2 = (r + 1) * stride + a;
        var i3 = i2 + 1;
        indices.push(i0, i1, i3);
        indices.push(i0, i3, i2);
      }
    }

    var geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * High-Contrast Evening Golden-Hour RoomEnvironment (for THREE.PMREMGenerator)
   * - Darkens studio walls & removes the bright bottom bounce panel so shaded undersides stay truly dark!
   * - Places warm amber key reflection panel at (-11, 6, 6) matching low WSW evening sun,
   *   and subtle twilight indigo zenith sky panel at (0, 10.5, -2) for crisp metal/gem/water speculars.
   */
  function createRoomEnvironmentScene() {
    var envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0d0b16);

    var boxGeom = new THREE.BoxGeometry(1, 1, 1);
    var roomMat = new THREE.MeshStandardMaterial({
      color: 0x151224,
      roughness: 0.92,
      metalness: 0.0,
      side: THREE.BackSide
    });
    var room = new THREE.Mesh(boxGeom, roomMat);
    room.scale.set(30, 22, 30);
    envScene.add(room);

    function addLightPanel(colorHex, intensity, x, y, z, sx, sy, sz) {
      var mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorHex).multiplyScalar(intensity)
      });
      var panel = new THREE.Mesh(boxGeom, mat);
      panel.position.set(x, y, z);
      panel.scale.set(sx, sy, sz);
      envScene.add(panel);
    }

    // Low-angle evening amber sun specular panel (-X, +Y, +Z)
    addLightPanel(0xffca8a, 3.6, -11, 6, 6, 6.5, 5.5, 6.5);
    // Warm horizon bounce sliver on west wall
    addLightPanel(0xf39b62, 1.35, -13, 2.2, 2.0, 0.4, 3.2, 9.0);
    // Restrained twilight cobalt zenith sky panel
    addLightPanel(0x6b86c9, 1.1, 0, 10.5, -2, 10, 0.4, 8);
    // Subtle cool counter-rim sliver for jewel/gold edge sparkle (no broad diffuse washout)
    addLightPanel(0x5872b8, 0.75, 12, 4.5, -9, 0.4, 4.5, 5.0);
    // Dark absorbing ground floor (prevents unnatural upward shadow brightening)
    addLightPanel(0x120f1c, 0.14, 0, -10.5, 0, 18, 0.4, 18);

    return envScene;
  }

  global.GameGeometries = {
    computeSmoothWeldedNormals: computeSmoothWeldedNormals,
    normalizePlanarUVs: normalizePlanarUVs,
    normalizeBoxWallUVs: normalizeBoxWallUVs,
    normalizeWorldTiledUVs: normalizeWorldTiledUVs,
    mergeBufferGeometries: mergeBufferGeometries,
    createRoundedBoxGeometry: createRoundedBoxGeometry,
    createHouseWallBoxGeometry: createHouseWallBoxGeometry,
    createArchedGalleryWallGeometry: createArchedGalleryWallGeometry,
    createGableRoofGeometry: createGableRoofGeometry,
    createLeanToRoofGeometry: createLeanToRoofGeometry,
    createSpireConeLathe: createSpireConeLathe,
    createSpireDormerHoodGeometry: createSpireDormerHoodGeometry,
    createColumnLathe: createColumnLathe,
    createCorbelBalconyLathe: createCorbelBalconyLathe,
    createStonePedestalLathe: createStonePedestalLathe,
    createCorniceRingLathe: createCorniceRingLathe,
    createFountainBasinLathe: createFountainBasinLathe,
    createBellDomeLathe: createBellDomeLathe,
    createCitizenCloakLathe: createCitizenCloakLathe,
    createPotLathe: createPotLathe,
    createFacetedGemGeometry: createFacetedGemGeometry,
    createRosetteFlowerGeometry: createRosetteFlowerGeometry,
    createOrganicCloudLobeGeometry: createOrganicCloudLobeGeometry,
    createGrassTuftClusterGeometry: createGrassTuftClusterGeometry,
    createTreeTrunkWithBranchesGeometry: createTreeTrunkWithBranchesGeometry,
    createUmbrellaPineTrunkGeometry: createUmbrellaPineTrunkGeometry,
    createTwinBirchTrunkGeometry: createTwinBirchTrunkGeometry,
    createOakTieredCanopyGeometry: createOakTieredCanopyGeometry,
    createCypressColumnarCanopyGeometry: createCypressColumnarCanopyGeometry,
    createUmbrellaPineCanopyGeometry: createUmbrellaPineCanopyGeometry,
    createTwinBirchCanopyGeometry: createTwinBirchCanopyGeometry,
    createRaggedFirCanopyGeometry: createRaggedFirCanopyGeometry,
    createUnderstoryShrubGeometry: createUnderstoryShrubGeometry,
    createTreeCanopyClusterGeometry: createTreeCanopyClusterGeometry,
    createConiferTreeLathe: createConiferTreeLathe,
    createCliffRockGeometry: createCliffRockGeometry,
    createChamferedBoulderGeometry: createChamferedBoulderGeometry,
    createMeadowTerrainGeometry: createMeadowTerrainGeometry,
    createCobblePlazaGeometry: createCobblePlazaGeometry,
    createRibbonRoadGeometry: createRibbonRoadGeometry,
    createOuterMeadowSkirtGeometry: createOuterMeadowSkirtGeometry,
    createAngularCliffMassifGeometry: createAngularCliffMassifGeometry,
    createDistantRingTerrainGeometry: createDistantRingTerrainGeometry,
    createRoomEnvironmentScene: createRoomEnvironmentScene
  };
})(typeof window !== 'undefined' ? window : globalThis);
