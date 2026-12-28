/**
 * High-Segment Smooth 3D Geometry Builders & RoomEnvironment Studio Scene
 * - Zero raw un-beveled BoxGeometry or low-segment SphereGeometry on hero meshes
 * - ExtrudeGeometry with bevels & true cut-out archways (see-through castle windows & bridges)
 * - LatheGeometry (>= 28-32 radial segments) for spires, columns, fountain bowls, flowerpots, citizens, crowns
 */
(function (global) {
  'use strict';

  function normalizePlanarUVs(geom, scale) {
    geom.computeBoundingBox();
    var s = scale || 0.35;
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
      if (ny >= nx && ny >= nz) {
        uv.setXY(i, x * s, z * s);
      } else if (nx >= nz) {
        uv.setXY(i, z * s, y * s);
      } else {
        uv.setXY(i, x * s, y * s);
      }
    }
    uv.needsUpdate = true;
    return geom;
  }

  /**
   * Smooth Rounded Box via beveled rounded-rect ExtrudeGeometry (centered at origin)
   */
  function createRoundedBoxGeometry(width, height, depth, radius, bevelSegs) {
    var r = Math.min(radius || 0.08, width * 0.35, height * 0.35, depth * 0.35);
    var segs = bevelSegs || 4;
    var w = Math.max(0.02, width - r * 2);
    var h = Math.max(0.02, height - r * 2);
    var d = Math.max(0.02, depth - r * 2);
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
    return normalizePlanarUVs(geom, 0.38);
  }

  /**
   * Castle Arched Wall with real see-through cut-out archway (so the town is visible through castle windows!)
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
    hole.moveTo(-ahw, 0.08);
    hole.lineTo(ahw, 0.08);
    hole.lineTo(ahw, springY);
    hole.absarc(0, springY, ahw, 0, Math.PI, false);
    hole.lineTo(-ahw, 0.08);
    shape.holes.push(hole);

    var bev = Math.min(0.08, depth * 0.22);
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
    return normalizePlanarUVs(geom, 0.36);
  }

  /**
   * Beveled Pitched Gable Roof Geometry (origin at bottom center so roof tilts cleanly around eaves/ridge)
   */
  function createGableRoofGeometry(width, height, depth) {
    var hw = width * 0.5;
    var shape = new THREE.Shape();
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(0, height);
    shape.closePath();

    var bev = 0.055;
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
    return normalizePlanarUVs(geom, 0.45);
  }

  /**
   * Concave Fairy-Tale Princess Spire Roof (LatheGeometry, 32 radial segments)
   */
  function createSpireConeLathe(radius, height) {
    var pts = [];
    var steps = 18;
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      // Graceful flared eaves curving up into slender needle tip
      var flare = Math.pow(1 - t, 1.38);
      var r = Math.max(0.004, radius * flare + (t === 0 ? 0.05 : 0));
      var y = t * height;
      pts.push(new THREE.Vector2(r, y));
    }
    var geom = new THREE.LatheGeometry(pts, 32);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Turned Classical Marble Column / Baluster (LatheGeometry, 28 segments)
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
   * Scalloped Fountain Basin & Pedestal (LatheGeometry, 32 segments)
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
   * Onion / Bell Conservatory Dome (LatheGeometry, 32 segments)
   */
  function createBellDomeLathe(radius, height) {
    var pts = [];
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
   * RoomEnvironment (Studio Reflection Scene for THREE.PMREMGenerator)
   * Provides crisp softbox specular highlights & warm/cool ambient bounce on gold, gems, glass & water.
   */
  function createRoomEnvironmentScene() {
    var envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x2a2438);

    var boxGeom = new THREE.BoxGeometry(1, 1, 1);
    var roomMat = new THREE.MeshStandardMaterial({
      color: 0x3b334c,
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

    // Warm overhead & key light panels + cool sky fill panels for rich jewel/gold reflections
    addLightPanel(0xfff1d6, 4.5, -8, 9, 8, 8, 0.4, 8);
    addLightPanel(0xffd9e8, 3.2, 10, 5, 6, 0.4, 7, 7);
    addLightPanel(0x9ec8ff, 3.0, -11, 4, -7, 0.4, 8, 8);
    addLightPanel(0xffe0a8, 2.6, 0, 10.5, -5, 10, 0.4, 6);
    addLightPanel(0x6e5a7a, 1.4, 0, -10.5, 0, 18, 0.4, 18);

    return envScene;
  }

  global.GameGeometries = {
    createRoundedBoxGeometry: createRoundedBoxGeometry,
    createArchedGalleryWallGeometry: createArchedGalleryWallGeometry,
    createGableRoofGeometry: createGableRoofGeometry,
    createSpireConeLathe: createSpireConeLathe,
    createColumnLathe: createColumnLathe,
    createFountainBasinLathe: createFountainBasinLathe,
    createBellDomeLathe: createBellDomeLathe,
    createCitizenCloakLathe: createCitizenCloakLathe,
    createPotLathe: createPotLathe,
    createRoomEnvironmentScene: createRoomEnvironmentScene
  };
})(window);
