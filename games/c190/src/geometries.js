/**
 * High-Segment 3D Diorama Geometry Builders, Proper UV Mappers & RoomEnvironment Studio Scene
 * - Fixes UV bottom-to-top normalization (v = 0.0 at bbox.min.y -> 1.0 at bbox.max.y)
 * - Strictly enforces LatheGeometry bottom-center -> outer bottom-to-top -> top-center winding (+Y top normals)
 * - Architectural corbel balconies, stone pedestals, cornice rings, organic cliff strata,
 *   beveled cobblestone plaza, curved ribbon road, 3-type non-clone trees with root-flared trunks & branches,
 *   and 2-layer distant horizon hills & mountain silhouettes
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

  /**
   * Single-panel architectural wall UV mapping (e.g., townBrickPlaster on houseBody):
   * Maps bottom (bbox.min.y) strictly to v = 0.005 (brick wainscot) and top (bbox.max.y)
   * strictly to v = 0.995 (upper plaster & eave shadow) without mid-wall RepeatWrapping flips.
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
        // Top/bottom caps map cleanly into upper plaster range (no stray brick strip on roof junction)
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
   * World-scale triplanar box UV mapping anchored at bbox.min (non-negative UVs for seamless stone/tile/wood).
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
   * Dependency-free BufferGeometry merger for Three.js r128
   */
  function mergeBufferGeometries(geoms) {
    var nonIndexed = [];
    var totalVerts = 0;
    for (var i = 0; i < geoms.length; i++) {
      var g = geoms[i].index ? geoms[i].toNonIndexed() : geoms[i];
      if (!g.attributes.normal) g.computeVertexNormals();
      nonIndexed.push(g);
      totalVerts += g.attributes.position.count;
    }

    var posArr = new Float32Array(totalVerts * 3);
    var normArr = new Float32Array(totalVerts * 3);
    var uvArr = new Float32Array(totalVerts * 2);

    var vOffset = 0;
    for (var j = 0; j < nonIndexed.length; j++) {
      var ng = nonIndexed[j];
      var p = ng.attributes.position;
      var n = ng.attributes.normal;
      var u = ng.attributes.uv;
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
      }
      vOffset += p.count;
    }

    var out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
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

    var geom = new THREE.ExtrudeGeometry(shape, {
      depth: d,
      bevelEnabled: true,
      bevelSegments: segs,
      steps: 1,
      bevelSize: r,
      bevelThickness: r,
      curveSegments: 12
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
   * Beveled Pitched Gable Roof Geometry (origin at bottom center)
   */
  function createGableRoofGeometry(width, height, depth) {
    var hw = width * 0.5;
    var shape = new THREE.Shape();
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(0, height);
    shape.closePath();

    var bev = 0.05;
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

    // Slope-aligned UVs so roof shingles orient downward along both roof pitches!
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
   * Concave Fairy-Tale Princess Spire Roof (LatheGeometry, 32 segments, bottom-center -> outer -> apex)
   */
  function createSpireConeLathe(radius, height) {
    var pts = [new THREE.Vector2(0.001, 0)];
    var steps = 18;
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var flare = Math.pow(1 - t, 1.38);
      var r = Math.max(0.003, radius * flare + (t === 0 ? 0.05 : 0));
      pts.push(new THREE.Vector2(r, t * height));
    }
    var geom = new THREE.LatheGeometry(pts, 32);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Turned Classical Marble Column / Baluster (LatheGeometry, 28 segments, +Y top normal)
   */
  function createColumnLathe(radius, height) {
    var pts = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(radius * 1.35, 0),
      new THREE.Vector2(radius * 1.35, height * 0.08),
      new THREE.Vector2(radius * 1.08, height * 0.14),
      new THREE.Vector2(radius * 0.92, height * 0.50),
      new THREE.Vector2(radius * 0.85, height * 0.84),
      new THREE.Vector2(radius * 1.18, height * 0.91),
      new THREE.Vector2(radius * 1.38, height * 0.96),
      new THREE.Vector2(radius * 1.38, height),
      new THREE.Vector2(0.001, height)
    ];
    var geom = new THREE.LatheGeometry(pts, 28);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Stepped Architectural Stone Corbel Balcony with Low Parapet Rim (28 segments, +Y top normal)
   * Top deck sits at y = 0.0, low stone parapet rim rises to y = +0.095, stepped corbel tapers to y = -height.
   */
  function createCorbelBalconyLathe(radius, height) {
    var R = radius || 0.43;
    var H = height || 0.54;
    var pts = [
      new THREE.Vector2(0.001, -H),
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
      new THREE.Vector2(0.001, 0.0)
    ];
    var geom = new THREE.LatheGeometry(pts, 28);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Grounded Terrace Stone Pedestal Column with Parapet Rim (24 segments, crisp +Y top normals)
   * Base sits at y = -height, top deck at y = 0.0, parapet lip at y = +0.085.
   */
  function createStonePedestalLathe(radius, height) {
    var R = radius || 0.42;
    var H = height || 0.36;
    var pts = [
      new THREE.Vector2(0.001, -H),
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
      new THREE.Vector2(0.001, 0.0)
    ];
    var geom = new THREE.LatheGeometry(pts, 24);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Carved Stone Cornice / Machicolation Collar Ring for Turret & Drum Eaves (32 segments, crisp +Y top normal)
   */
  function createCorniceRingLathe(innerRadius, outerRadius, height) {
    var rIn = innerRadius || 0.60;
    var rOut = outerRadius || 0.74;
    var H = height || 0.22;
    var pts = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(rIn * 0.96, 0),
      new THREE.Vector2(rIn * 1.03, H * 0.26),
      new THREE.Vector2(rIn + (rOut - rIn) * 0.55, H * 0.48),
      new THREE.Vector2(rOut * 0.96, H * 0.68),
      new THREE.Vector2(rOut, H * 0.76),
      new THREE.Vector2(rOut, H),
      new THREE.Vector2(rOut, H),
      new THREE.Vector2(0.001, H)
    ];
    var geom = new THREE.LatheGeometry(pts, 32);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Scalloped Fountain Basin & Pedestal (LatheGeometry, 32 segments, +Y top normal)
   */
  function createFountainBasinLathe(radius, height) {
    var pts = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(radius * 0.62, 0),
      new THREE.Vector2(radius * 0.52, height * 0.12),
      new THREE.Vector2(radius * 0.28, height * 0.42),
      new THREE.Vector2(radius * 0.36, height * 0.56),
      new THREE.Vector2(radius * 0.98, height * 0.78),
      new THREE.Vector2(radius * 1.05, height * 0.92),
      new THREE.Vector2(radius * 0.90, height * 0.92),
      new THREE.Vector2(radius * 0.72, height * 0.72),
      new THREE.Vector2(0.001, height * 0.70)
    ];
    var geom = new THREE.LatheGeometry(pts, 32);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Onion / Bell Conservatory Dome (LatheGeometry, 32 segments, closed bottom -> outer -> apex)
   */
  function createBellDomeLathe(radius, height) {
    var pts = [new THREE.Vector2(0.001, 0)];
    var steps = 16;
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var r = Math.sin((1 - t * 0.88) * Math.PI * 0.55) * radius * (1 - t * 0.35);
      if (i === steps) r = 0.002;
      pts.push(new THREE.Vector2(Math.max(0.002, r), t * height));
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
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(radius * 0.95, 0.02),
      new THREE.Vector2(radius * 1.02, height * 0.24),
      new THREE.Vector2(radius * 0.82, height * 0.65),
      new THREE.Vector2(radius * 0.56, height * 0.92),
      new THREE.Vector2(0.001, height)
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
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(radius * 0.68, 0),
      new THREE.Vector2(radius * 0.92, height * 0.80),
      new THREE.Vector2(radius * 1.04, height * 0.84),
      new THREE.Vector2(radius * 1.04, height),
      new THREE.Vector2(radius * 0.82, height),
      new THREE.Vector2(radius * 0.75, height * 0.75),
      new THREE.Vector2(0.001, height * 0.75)
    ];
    var geom = new THREE.LatheGeometry(pts, 26);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Natural Root-Flared Tree Trunk + 2 Forking Primary Branches
   * Leaves 0.65m - 0.95m of clearly visible bark & root buttress beneath all canopy types.
   */
  function createTreeTrunkWithBranchesGeometry() {
    var trunkPts = [
      new THREE.Vector2(0.001, -0.04),
      new THREE.Vector2(0.28, -0.04),
      new THREE.Vector2(0.24, 0.08),
      new THREE.Vector2(0.17, 0.28),
      new THREE.Vector2(0.14, 0.62),
      new THREE.Vector2(0.11, 0.98),
      new THREE.Vector2(0.08, 1.18),
      new THREE.Vector2(0.001, 1.20)
    ];
    var trunk = new THREE.LatheGeometry(trunkPts, 20);

    var branchA = new THREE.CylinderGeometry(0.045, 0.088, 0.62, 12);
    branchA.translate(0, 0.31, 0);
    branchA.rotateZ(-0.62);
    branchA.rotateY(0.45);
    branchA.translate(0.03, 0.70, 0.02);

    var branchB = new THREE.CylinderGeometry(0.040, 0.078, 0.54, 12);
    branchB.translate(0, 0.27, 0);
    branchB.rotateZ(0.58);
    branchB.rotateY(-0.85);
    branchB.translate(-0.03, 0.78, -0.02);

    return mergeBufferGeometries([trunk, branchA, branchB]);
  }

  function createDisplacedFoliagePuff(rx, ry, rz, ox, oy, oz, seed) {
    var g = new THREE.IcosahedronGeometry(1.0, 3);
    var pos = g.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i);
      var y = pos.getY(i);
      var z = pos.getZ(i);
      var n =
        1.0 +
        0.11 * Math.sin(x * 4.3 + seed * 1.7) * Math.cos(z * 4.1 - seed) +
        0.07 * Math.cos(y * 5.2 + x * 3.1 + seed * 2.3);
      pos.setXYZ(i, x * rx * n + ox, y * ry * n + oy, z * rz * n + oz);
    }
    g.computeVertexNormals();
    return g;
  }

  /**
   * Non-Clone Organic Broadleaf Canopy Clusters:
   * - 'broadA': 5 asymmetric billowing leaf puffs (lowest leaf edge at y ~ 0.85m above ground)
   * - 'broadB': 4 wide-spreading park/orchard crown puffs (lowest leaf edge at y ~ 0.88m above ground)
   */
  function createTreeCanopyClusterGeometry(variant) {
    var puffs = [];
    if (variant === 'broadB') {
      puffs.push(createDisplacedFoliagePuff(0.62, 0.44, 0.58, -0.42, 1.32, 0.14, 11));
      puffs.push(createDisplacedFoliagePuff(0.60, 0.42, 0.56, 0.44, 1.30, -0.15, 23));
      puffs.push(createDisplacedFoliagePuff(0.56, 0.43, 0.58, 0.04, 1.36, 0.36, 37));
      puffs.push(createDisplacedFoliagePuff(0.66, 0.48, 0.62, -0.04, 1.64, -0.08, 51));
    } else {
      puffs.push(createDisplacedFoliagePuff(0.56, 0.48, 0.54, 0.02, 1.44, 0.02, 7));
      puffs.push(createDisplacedFoliagePuff(0.48, 0.40, 0.46, -0.38, 1.28, 0.24, 19));
      puffs.push(createDisplacedFoliagePuff(0.46, 0.41, 0.48, 0.40, 1.32, -0.20, 29));
      puffs.push(createDisplacedFoliagePuff(0.44, 0.39, 0.45, -0.18, 1.58, -0.30, 43));
      puffs.push(createDisplacedFoliagePuff(0.46, 0.44, 0.46, 0.12, 1.84, 0.12, 61));
    }
    return mergeBufferGeometries(puffs);
  }

  /**
   * 3-Tiered Flared Conifer / Cypress-Fir Tree Crown (LatheGeometry 24 segments + subtle organic bough wave)
   * Base starts at y = 0.72m so 0.72m of flared trunk is clearly visible underneath!
   */
  function createConiferTreeLathe(baseRadius, height) {
    var R = baseRadius || 0.80;
    var H = height || 1.98;
    var y0 = 0.72;
    var pts = [
      new THREE.Vector2(0.001, y0),
      new THREE.Vector2(R * 0.98, y0 + H * 0.04),
      new THREE.Vector2(R * 0.86, y0 + H * 0.14),
      new THREE.Vector2(R * 0.50, y0 + H * 0.38),
      new THREE.Vector2(R * 0.78, y0 + H * 0.35),
      new THREE.Vector2(R * 0.68, y0 + H * 0.45),
      new THREE.Vector2(R * 0.36, y0 + H * 0.69),
      new THREE.Vector2(R * 0.56, y0 + H * 0.66),
      new THREE.Vector2(R * 0.24, y0 + H * 0.88),
      new THREE.Vector2(0.003, y0 + H)
    ];
    var geom = new THREE.LatheGeometry(pts, 24);
    var pos = geom.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i);
      var y = pos.getY(i);
      var z = pos.getZ(i);
      var r = Math.hypot(x, z);
      if (r > 0.03) {
        var ang = Math.atan2(z, x);
        var scallop = 1.0 + 0.065 * Math.sin(ang * 7 + y * 3.2) + 0.035 * Math.cos(ang * 11 - y * 2.1);
        pos.setXYZ(i, x * scallop, y + 0.025 * Math.sin(ang * 5 + y * 4), z * scallop);
      }
    }
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Sculpted Natural Craggy Rock Cliff Mesh (48 radial x 10 height segments)
   */
  function createCliffRockGeometry(topRadius, bottomRadius, height, radialSegs, heightSegs) {
    var rSeg = radialSegs || 48;
    var hSeg = heightSegs || 10;
    var geom = new THREE.CylinderGeometry(topRadius, bottomRadius, height, rSeg, hSeg, false);
    var pos = geom.attributes.position;
    var halfH = height * 0.5;

    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i);
      var y = pos.getY(i);
      var z = pos.getZ(i);
      var r = Math.hypot(x, z);
      if (r > 0.25) {
        var ang = Math.atan2(z, x);
        var hNorm = (y + halfH) / height; // 0 at bottom -> 1 at top
        // Smoothly taper crag amplitude near top socket into stone retaining wall
        var amp = 1.0 - Math.pow(Math.max(0, hNorm), 2.4) * 0.72;
        var crag =
          0.28 * Math.sin(ang * 5 + hNorm * 3.1) +
          0.17 * Math.cos(ang * 9 - hNorm * 4.4) +
          0.10 * Math.sin(ang * 15 + hNorm * 5.8);
        var newR = Math.max(1.0, r + crag * amp);
        var scale = newR / r;
        var yJitter = (hNorm > 0.05 && hNorm < 0.92) ? (0.06 * Math.sin(ang * 7 + hNorm * 6.0)) : 0;
        pos.setXYZ(i, x * scale, y + yJitter, z * scale);
      }
    }
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Faceted Natural Foothill Boulder (2-subdivision Icosahedron = 320 faces, flattened base)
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
      var d =
        1.0 +
        0.16 * Math.sin(x * 3.1 + p1) * Math.cos(z * 2.9 + p2) +
        0.10 * Math.cos(y * 3.7 - x * 2.4 + p1);
      var yy = y < -0.25 ? (-0.25 + (y + 0.25) * 0.35) : y * 0.82;
      pos.setXYZ(i, x * d * 1.12, yy * d, z * d);
    }
    geom.computeVertexNormals();
    return normalizeWorldTiledUVs(geom, 1.8);
  }

  /**
   * Beveled Organic Cobblestone Town Plaza Disc (48 angular segments, 3 radial rings, top y = +0.035)
   */
  function createCobblePlazaGeometry(radius, thickness) {
    var R = radius || 5.6;
    var topY = (thickness || 0.07) * 0.5;
    var botY = -topY;
    var segs = 48;

    var positions = [];
    var uvs = [];
    var indices = [];

    function outerRadAt(ang) {
      // Gently indent northwest cliff-facing edge while keeping full 5.6m+ span around town houses
      var cliffDir = Math.cos(ang - 2.75);
      var cliffIndent = cliffDir > 0.2 ? (cliffDir - 0.2) * 0.65 : 0;
      return R + 0.20 * Math.sin(ang * 3 + 0.5) + 0.12 * Math.cos(ang * 5 - 0.8) - cliffIndent;
    }

    // Center vertex (0)
    positions.push(0, topY, 0);
    uvs.push(0.5, 0.5);

    var uvSpan = R * 2.05;
    // Ring 1: Inner flat plaza edge (1 .. segs)
    for (var i = 0; i < segs; i++) {
      var a = (i / segs) * Math.PI * 2;
      var rFlat = outerRadAt(a) - 0.36;
      var x1 = Math.cos(a) * rFlat;
      var z1 = Math.sin(a) * rFlat;
      positions.push(x1, topY, z1);
      uvs.push(0.5 + x1 / uvSpan, 0.5 - z1 / uvSpan);
    }

    // Ring 2: Bevel shoulder (segs+1 .. 2*segs)
    for (var j = 0; j < segs; j++) {
      var a2 = (j / segs) * Math.PI * 2;
      var rMid = outerRadAt(a2) - 0.12;
      var x2 = Math.cos(a2) * rMid;
      var z2 = Math.sin(a2) * rMid;
      positions.push(x2, topY * 0.55, z2);
      uvs.push(0.5 + x2 / uvSpan, 0.5 - z2 / uvSpan);
    }

    // Ring 3: Grounded skirt edge embedded into meadow (2*segs+1 .. 3*segs)
    for (var k = 0; k < segs; k++) {
      var a3 = (k / segs) * Math.PI * 2;
      var rOut = outerRadAt(a3);
      var x3 = Math.cos(a3) * rOut;
      var z3 = Math.sin(a3) * rOut;
      positions.push(x3, botY, z3);
      uvs.push(0.5 + x3 / uvSpan, 0.5 - z3 / uvSpan);
    }

    // Note: in XZ plane with Y up, counter-clockwise from above (+Y) means angle `a` DECREASES or `(i, next)` order:
    // Let's check cross product of (cos a1, 0, sin a1) x (cos a2, 0, sin a2):
    // v1 x v2 has Y component = z1*x2 - x1*z2 = sin(a1)cos(a2) - cos(a1)sin(a2) = -sin(a2 - a1)!
    // So for +Y normal, triangle from center 0 must be (0, next, curr)!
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
   * Curved Beveled Cobblestone Ribbon Road Mesh (width 1.75m, thickness 0.06m, >= 32 segments)
   */
  function createRibbonRoadGeometry(controlPoints, roadWidth, thickness, segments) {
    var vecs = controlPoints.map(function (p) {
      return new THREE.Vector3(p[0], 0, p[1]);
    });
    var curve = new THREE.CatmullRomCurve3(vecs);
    var segs = segments || 36;
    var hw = (roadWidth || 1.75) * 0.5;
    var topY = (thickness || 0.06) * 0.52;
    var botY = -(thickness || 0.06) * 0.48;

    // Cross-section profile across road: [-hw, -hw*0.78, 0, +hw*0.78, +hw]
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
      // Right-hand perpendicular in XZ plane (tan x UP = (-tan.z, 0, tan.x) or (tan.z, 0, -tan.x)):
      // Let's check: if forward is +Z (0, 0, 1), right (+u) is -X (-1, 0, 0) so forward x right?
      // Wait: if row goes along forward `tan` and col goes along `right`, triangle (currRow_c, currRow_c+1, nextRow_c+1)
      // has edge1 = right, edge2 = forward + right. edge1 x edge2 = right x forward!
      // For right x forward = +Y (0, 1, 0): if forward = (0, 0, 1), we need right = (-1, 0, 0)?
      // Check: (-1, 0, 0) x (0, 0, 1) = (0, +1, 0)! Let's verify generally:
      // Let right = (-tan.z, 0, tan.x). Then right x tan = (-tan.z * 0 - 0, 0 * tan.x - (-tan.z * tan.z), -tan.z * 0 - 0)?
      // Wait: (rx, 0, rz) x (tx, 0, tz) has Y = rz * tx - rx * tz!
      // Plug in rx = -tz, rz = tx: Y = tx * tx - (-tz) * tz = tx^2 + tz^2 = +1.0 (> 0 ALWAYS)!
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
        // (b - a) = +right, (d - a) = +tan => (b - a) x (d - a) = right x tan = +Y!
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
   * Seamless Rolling Outer Meadow Skirt (r = 25.8m -> 92.0m) eliminating the circular grass disc cutoff
   */
  function createOuterMeadowSkirtGeometry(innerR, outerR, radialSteps, angularSegs) {
    var rIn = innerR || 25.8;
    var rOut = outerR || 92.0;
    var rSteps = radialSteps || 14;
    var aSegs = angularSegs || 72;

    var positions = [];
    var uvs = [];
    var indices = [];

    for (var ri = 0; ri <= rSteps; ri++) {
      var rt = ri / rSteps;
      var rad = rIn + (rOut - rIn) * Math.pow(rt, 1.15);
      for (var ai = 0; ai <= aSegs; ai++) {
        var ang = (ai / aSegs) * Math.PI * 2;
        var x = Math.cos(ang) * rad + 0.5;
        var z = Math.sin(ang) * rad;

        // Keep front camera corridor gently low while rolling organically into outer pasture hills
        var frontMask = (z > 14 && Math.abs(x) < 16) ? 0.25 : 1.0;
        var swell =
          Math.pow(rt, 1.35) *
          (0.65 + 0.55 * Math.sin(ang * 3 + rt * 2.5) + 0.35 * Math.cos(ang * 5 - rt * 1.8)) *
          frontMask;
        var y = -0.04 + swell;

        positions.push(x, y, z);
        // Match mainGround scale (~56m / 8 repeats = 7m per tile)
        uvs.push(x / 56.0, z / 56.0);
      }
    }

    var stride = aSegs + 1;
    for (var r = 0; r < rSteps; r++) {
      for (var a = 0; a < aSegs; a++) {
        var i0 = r * stride + a;
        var i1 = i0 + 1;
        var i2 = (r + 1) * stride + a;
        var i3 = i2 + 1;
        // As `r` increases (+radial) and `a` increases (-tangent in +Y view):
        // Let's verify at a=0: i0=(r,0,0), i2=(r+dr,0,0) -> +X; i1=(r,0,r*da) -> +Z.
        // (+Z) x (+X) = +Y! So (i0, i1, i3) has edge1 = +Z, edge2 = +X + +Z => (+Z) x (+X) = +Y!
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
   * 3D Distant Horizon Ridge Ring (Mid-Ground Rolling Hills & Far Mountain Ranges)
   * Keeps front viewing window (z > 16, |x| < 12) gracefully low so default camera is never obstructed.
   */
  function createDistantRingTerrainGeometry(innerR, outerR, minH, maxH, radialSteps, angularSegs, seed, frontLowScale) {
    var rSteps = radialSteps || 10;
    var aSegs = angularSegs || 96;
    var fScale = typeof frontLowScale === 'number' ? frontLowScale : 0.14;

    var positions = [];
    var uvs = [];
    var indices = [];

    for (var ri = 0; ri <= rSteps; ri++) {
      var rt = ri / rSteps; // 0 (inner foot) -> 0.52 (ridge crest) -> 1.0 (outer backslope)
      var rad = innerR + (outerR - innerR) * rt;
      var crossBell = Math.sin(Math.pow(rt, 0.85) * Math.PI);

      for (var ai = 0; ai <= aSegs; ai++) {
        var ang = (ai / aSegs) * Math.PI * 2;
        var x = Math.cos(ang) * rad + 0.5;
        var z = Math.sin(ang) * rad;

        var ridgeWave =
          0.50 +
          0.24 * Math.sin(ang * 4 + seed * 1.3) +
          0.16 * Math.cos(ang * 7 - seed * 2.1) +
          0.10 * Math.sin(ang * 13 + seed * 0.7);
        var peakH = minH + (maxH - minH) * Math.max(0.05, Math.min(1.0, ridgeWave));

        // Smooth front-corridor opening around z > 16, |x| < 12 (angle near +PI/2)
        var frontness = Math.max(0, Math.sin(ang));
        var centerXMask = Math.max(0, 1.0 - Math.abs(Math.cos(ang)) / 0.42);
        var openGate = 1.0 - (1.0 - fScale) * Math.pow(frontness, 3.0) * centerXMask;

        var y = -0.35 + peakH * crossBell * openGate;
        positions.push(x, y, z);
        uvs.push((ai / aSegs) * 12.0, rt * 2.0);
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
   * RoomEnvironment (Studio Reflection Scene for THREE.PMREMGenerator)
   */
  function createRoomEnvironmentScene() {
    var envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x282236);

    var boxGeom = new THREE.BoxGeometry(1, 1, 1);
    var roomMat = new THREE.MeshStandardMaterial({
      color: 0x39314a,
      roughness: 0.85,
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

    addLightPanel(0xfff1d6, 4.2, -8, 9, 8, 8, 0.4, 8);
    addLightPanel(0xffd9e8, 3.0, 10, 5, 6, 0.4, 7, 7);
    addLightPanel(0x9ec8ff, 3.1, -11, 4, -7, 0.4, 8, 8);
    addLightPanel(0xffe0a8, 2.5, 0, 10.5, -5, 10, 0.4, 6);
    addLightPanel(0x524462, 1.2, 0, -10.5, 0, 18, 0.4, 18);

    return envScene;
  }

  global.GameGeometries = {
    normalizePlanarUVs: normalizePlanarUVs,
    normalizeBoxWallUVs: normalizeBoxWallUVs,
    normalizeWorldTiledUVs: normalizeWorldTiledUVs,
    mergeBufferGeometries: mergeBufferGeometries,
    createRoundedBoxGeometry: createRoundedBoxGeometry,
    createHouseWallBoxGeometry: createHouseWallBoxGeometry,
    createArchedGalleryWallGeometry: createArchedGalleryWallGeometry,
    createGableRoofGeometry: createGableRoofGeometry,
    createSpireConeLathe: createSpireConeLathe,
    createColumnLathe: createColumnLathe,
    createCorbelBalconyLathe: createCorbelBalconyLathe,
    createStonePedestalLathe: createStonePedestalLathe,
    createCorniceRingLathe: createCorniceRingLathe,
    createFountainBasinLathe: createFountainBasinLathe,
    createBellDomeLathe: createBellDomeLathe,
    createCitizenCloakLathe: createCitizenCloakLathe,
    createPotLathe: createPotLathe,
    createTreeTrunkWithBranchesGeometry: createTreeTrunkWithBranchesGeometry,
    createTreeCanopyClusterGeometry: createTreeCanopyClusterGeometry,
    createConiferTreeLathe: createConiferTreeLathe,
    createCliffRockGeometry: createCliffRockGeometry,
    createChamferedBoulderGeometry: createChamferedBoulderGeometry,
    createCobblePlazaGeometry: createCobblePlazaGeometry,
    createRibbonRoadGeometry: createRibbonRoadGeometry,
    createOuterMeadowSkirtGeometry: createOuterMeadowSkirtGeometry,
    createDistantRingTerrainGeometry: createDistantRingTerrainGeometry,
    createRoomEnvironmentScene: createRoomEnvironmentScene
  };
})(typeof window !== 'undefined' ? window : globalThis);
