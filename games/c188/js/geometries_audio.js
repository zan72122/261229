/* ============================================================================
 * geometries_audio.js
 * - Smooth beveled RoundedBoxGeometry, ExtrudeGeometry roofs, LatheGeometry
 *   sculptures (>=24-36 segments; zero un-beveled boxes or low-poly spheres)
 * - BufferGeometry merger for demoscene <=30 draw-call budget
 * - RoomEnvironment + PMREMGenerator reflections
 * - Procedural WebAudio SFX engine with gesture unlock and mute toggle
 * ============================================================================ */
(function (global) {
  'use strict';

  // Clean BufferGeometry merger (normalizes non-indexed/indexed attributes)
  function mergeGeometries(geoms) {
    const nonIndexed = geoms.map((g) => (g.index ? g.toNonIndexed() : g.clone()));
    let totalVerts = 0;
    nonIndexed.forEach((g) => {
      if (!g.attributes.normal) g.computeVertexNormals();
      totalVerts += g.attributes.position.count;
    });

    const posArr = new Float32Array(totalVerts * 3);
    const normArr = new Float32Array(totalVerts * 3);
    const uvArr = new Float32Array(totalVerts * 2);

    let offset = 0;
    nonIndexed.forEach((g) => {
      const pos = g.attributes.position;
      const norm = g.attributes.normal;
      const uv = g.attributes.uv;
      posArr.set(pos.array, offset * 3);
      normArr.set(norm.array, offset * 3);
      if (uv) {
        uvArr.set(uv.array, offset * 2);
      }
      offset += pos.count;
      g.dispose();
    });

    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    return out;
  }

  // Smooth true-3D RoundedBoxGeometry (subdivided cube with corner sphere projection)
  function createRoundedBoxGeometry(width, height, depth, radius, smoothness) {
    const seg = Math.max(4, smoothness || 4) * 3;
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

  // Beveled Japanese Gable Roof (ExtrudeGeometry with curved eave flare & ridge crest)
  function createBeveledGableRoofGeometry(width, height, depth, bevelSize) {
    const hw = width * 0.5;
    const bev = bevelSize || 0.08;
    const shape = new THREE.Shape();
    shape.moveTo(-hw, 0);
    shape.quadraticCurveTo(-hw * 0.88, 0.08, -hw * 0.5, height * 0.46);
    shape.lineTo(0, height);
    shape.lineTo(hw * 0.5, height * 0.46);
    shape.quadraticCurveTo(hw * 0.88, 0.08, hw, 0);
    shape.lineTo(hw * 0.94, -0.10);
    shape.lineTo(0, height - 0.16);
    shape.lineTo(-hw * 0.94, -0.10);
    shape.closePath();

    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: depth - bev * 2,
      bevelEnabled: true,
      bevelSegments: 5,
      steps: 2,
      bevelSize: bev,
      bevelThickness: bev,
      curveSegments: 14
    });
    extrude.translate(0, 0, -(depth - bev * 2) * 0.5);

    // Smooth rounded ridge beam along roof peak
    const ridge = new THREE.CylinderGeometry(0.11, 0.11, depth + bev * 1.2, 24, 1);
    ridge.rotateX(Math.PI * 0.5);
    ridge.translate(0, height + 0.03, 0);

    // Normalize UVs cleanly for kawara roof tiling
    const merged = mergeGeometries([extrude, ridge]);
    const pos = merged.attributes.position;
    const uv = merged.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const slopeDist = Math.hypot(x, y);
      uv.setXY(i, (z / depth + 0.5), slopeDist / hw);
    }
    return merged;
  }

  // Merged House Body (beveled walls + front engawa porch + chimney stack)
  function createHouseBodyGeometry(w, h, d) {
    const mainWall = createRoundedBoxGeometry(w, h, d, 0.12, 4);
    mainWall.translate(0, h * 0.5, 0);

    // Front porch deck (+Z side)
    const porch = createRoundedBoxGeometry(w * 0.58, 0.22, 0.56, 0.06, 4);
    porch.translate(0, 0.11, d * 0.5 + 0.20);

    // Door frame recess accent
    const doorFrame = createRoundedBoxGeometry(w * 0.34, h * 0.62, 0.14, 0.05, 4);
    doorFrame.translate(0, h * 0.33, d * 0.5 + 0.02);

    // Cozy rounded chimney on back-right roof corner
    const chimney = new THREE.CylinderGeometry(0.16, 0.20, h * 0.72, 24, 1);
    chimney.translate(w * 0.28, h + h * 0.26, -d * 0.22);

    return mergeGeometries([mainWall, porch, doorFrame, chimney]);
  }

  // -------------------------------------------------------------------------
  // 5 Escalating 2x-Volume Gift Geometries (All smooth Lathe / High-seg / Beveled)
  // -------------------------------------------------------------------------

  // Tier 0: タケノコ (Plump organic conical bamboo shoot, Lathe 32 segs + gentle bend)
  function createBambooShootGeometry() {
    const pts = [];
    const steps = 22;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      // Plump rounded base tapering to tender shoot tip
      let r;
      if (t < 0.12) {
        r = 0.04 + Math.sin((t / 0.12) * Math.PI * 0.5) * 0.24;
      } else {
        r = 0.28 * Math.pow(1 - (t - 0.12) / 0.88, 0.76) * (1 + 0.04 * Math.sin(t * 22));
      }
      pts.push(new THREE.Vector2(Math.max(0.008, r), t * 0.72));
    }
    const lathe = new THREE.LatheGeometry(pts, 32);
    // Slight natural curve of a freshly dug bamboo shoot
    const pos = lathe.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const bend = Math.pow(y / 0.72, 2.0) * 0.075;
      pos.setX(i, pos.getX(i) + bend);
    }
    lathe.computeVertexNormals();
    return lathe;
  }

  // Tier 1: 大玉スイカ (2x volume: plump 32x24 watermelon + curled vine stem)
  function createWatermelonGeometry() {
    const body = new THREE.SphereGeometry(0.42, 32, 24);
    body.scale(1.04, 0.94, 1.04);
    body.translate(0, 0.39, 0);

    const stem = new THREE.TorusGeometry(0.065, 0.018, 14, 24, Math.PI * 1.35);
    stem.rotateZ(Math.PI * 0.2);
    stem.translate(0.02, 0.79, 0);

    return mergeGeometries([body, stem]);
  }

  // Tier 2: 三つ折り布団 (2x volume: stacked 3-layer plush beveled tri-fold futon)
  function createTriFoldFutonGeometry() {
    const layers = [];
    for (let i = 0; i < 3; i++) {
      const lw = 1.02 - i * 0.03;
      const ld = 0.82 - i * 0.02;
      const lh = 0.22;
      const slab = createRoundedBoxGeometry(lw, lh, ld, 0.095, 5);
      slab.translate((i === 1 ? -0.02 : 0.01), 0.11 + i * 0.20, 0);
      layers.push(slab);
    }
    // Rounded folded bolster ends connecting layers 0->1 and 1->2
    const foldA = new THREE.CylinderGeometry(0.19, 0.19, 0.80, 24, 1);
    foldA.rotateX(Math.PI * 0.5);
    foldA.translate(0.44, 0.21, 0);

    const foldB = new THREE.CylinderGeometry(0.19, 0.19, 0.78, 24, 1);
    foldB.rotateX(Math.PI * 0.5);
    foldB.translate(-0.43, 0.41, 0);

    layers.push(foldA, foldB);
    return mergeGeometries(layers);
  }

  // Tier 3: 巨大な縁起置物 (2x volume: auspicious sculpted Daruma/Kokeshi lucky statue, 32-seg Lathe)
  function createLuckyStatueGeometry() {
    const pts = [];
    const profile = [
      [0.02, 0.00], [0.46, 0.00], [0.54, 0.08], [0.52, 0.16],
      [0.64, 0.34], [0.68, 0.58], [0.62, 0.84], [0.50, 1.02],
      [0.54, 1.14], [0.52, 1.28], [0.42, 1.40], [0.24, 1.48], [0.01, 1.50]
    ];
    for (let i = 0; i < profile.length; i++) {
      pts.push(new THREE.Vector2(profile[i][0], profile[i][1]));
    }
    // Smooth Catmull-like subdivision of profile
    const curve = new THREE.SplineCurve(pts);
    const smoothPts = curve.getPoints(30);
    smoothPts[0].x = 0.001;
    smoothPts[smoothPts.length - 1].x = 0.001;

    const body = new THREE.LatheGeometry(smoothPts, 32);

    // Pair of cute rounded lucky-cat / bear ears on top
    const earL = new THREE.SphereGeometry(0.15, 24, 18);
    earL.scale(0.9, 1.1, 0.65);
    earL.translate(-0.30, 1.38, 0.05);
    const earR = new THREE.SphereGeometry(0.15, 24, 18);
    earR.scale(0.9, 1.1, 0.65);
    earR.translate(0.30, 1.38, 0.05);

    return mergeGeometries([body, earL, earR]);
  }

  // Tier 4: 特大の祝い飾り (2x volume: colossal multi-tiered golden Kagami/Kusudama shrine ornament, 36-seg Lathe)
  function createColossalOrnamentGeometry() {
    const raw = [
      [0.01, 0.00], [0.76, 0.00], [0.84, 0.14], [0.72, 0.28],
      [0.88, 0.50], [0.86, 0.78], [0.64, 1.00],
      [0.74, 1.18], [0.70, 1.42], [0.46, 1.62],
      [0.24, 1.72], [0.30, 1.88], [0.18, 2.02], [0.01, 2.10]
    ];
    const curve = new THREE.SplineCurve(raw.map((p) => new THREE.Vector2(p[0], p[1])));
    const pts = curve.getPoints(34);
    pts[0].x = 0.001;
    pts[pts.length - 1].x = 0.001;

    const main = new THREE.LatheGeometry(pts, 36);

    // Decorative festive ring halo around ornament crown
    const halo = new THREE.TorusGeometry(0.54, 0.055, 16, 32);
    halo.translate(0, 1.32, 0);
    const halo2 = new THREE.TorusGeometry(0.54, 0.055, 16, 32);
    halo2.rotateY(Math.PI * 0.5);
    halo2.translate(0, 1.32, 0);

    return mergeGeometries([main, halo, halo2]);
  }

  // Mizuhiki Festive Ribbon Knot (smooth twin Torus bow + pearl center)
  function createMizuhikiBowGeometry() {
    const loopL = new THREE.TorusGeometry(0.14, 0.036, 16, 26);
    loopL.scale(1.25, 0.78, 1.0);
    loopL.rotateY(0.22);
    loopL.rotateZ(0.28);
    loopL.translate(-0.14, 0.06, 0);

    const loopR = new THREE.TorusGeometry(0.14, 0.036, 16, 26);
    loopR.scale(1.25, 0.78, 1.0);
    loopR.rotateY(-0.22);
    loopR.rotateZ(-0.28);
    loopR.translate(0.14, 0.06, 0);

    const knot = new THREE.SphereGeometry(0.068, 24, 18);
    knot.translate(0, 0.05, 0.02);

    return mergeGeometries([loopL, loopR, knot]);
  }

  // Kokeshi Villager & Carrier Geometry (28-seg Lathe wooden doll)
  function createKokeshiVillagerGeometry() {
    const raw = [
      [0.01, 0.00], [0.22, 0.00], [0.26, 0.12], [0.27, 0.42],
      [0.24, 0.64], [0.16, 0.74], [0.26, 0.88], [0.28, 1.04],
      [0.22, 1.18], [0.01, 1.23]
    ];
    const curve = new THREE.SplineCurve(raw.map((p) => new THREE.Vector2(p[0], p[1])));
    const pts = curve.getPoints(26);
    pts[0].x = 0.001;
    pts[pts.length - 1].x = 0.001;
    const lathe = new THREE.LatheGeometry(pts, 28);
    // Rotate so u=0.5 faces +Z forward
    lathe.rotateY(-Math.PI * 0.5);
    return lathe;
  }

  // Lush 3-lobe High-Subdivision Tree Canopy
  function createTreeCanopyGeometry() {
    const s1 = new THREE.SphereGeometry(0.76, 26, 20);
    s1.scale(1.08, 0.88, 1.08);
    s1.translate(0, 0.45, 0);

    const s2 = new THREE.SphereGeometry(0.56, 24, 18);
    s2.translate(-0.42, 0.24, 0.24);

    const s3 = new THREE.SphereGeometry(0.54, 24, 18);
    s3.translate(0.40, 0.28, -0.20);

    return mergeGeometries([s1, s2, s3]);
  }

  // Wood Trunk / Fence Post cylinder (24 segments with rounded cap)
  function createSmoothPostGeometry() {
    const post = new THREE.CylinderGeometry(0.15, 0.19, 1.0, 24, 1);
    post.translate(0, 0.5, 0);
    const cap = new THREE.SphereGeometry(0.155, 24, 14);
    cap.scale(1, 0.55, 1);
    cap.translate(0, 1.0, 0);
    return mergeGeometries([post, cap]);
  }

  // Metallic Bridge Arch Post & Bell Finial (24+ segments)
  function createBrassPostFinialGeometry() {
    const shaft = new THREE.CylinderGeometry(0.08, 0.095, 0.85, 24, 1);
    shaft.translate(0, 0.425, 0);
    const orb = new THREE.SphereGeometry(0.16, 26, 20);
    orb.translate(0, 0.94, 0);
    const ring = new THREE.TorusGeometry(0.19, 0.028, 14, 24);
    ring.translate(0, 0.94, 0);
    return mergeGeometries([shaft, orb, ring]);
  }

  // Sky Gradient Dome in OKLCH
  function createSkyDomeMesh(oklchThreeColor) {
    const geom = new THREE.SphereGeometry(92, 32, 24);
    const pos = geom.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const cZenith = oklchThreeColor(0.58, 0.105, 238);
    const cMid = oklchThreeColor(0.76, 0.075, 222);
    const cHorizon = oklchThreeColor(0.87, 0.055, 84);
    const cGround = oklchThreeColor(0.68, 0.065, 120);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const ny = pos.getY(i) / 92;
      if (ny >= 0) {
        const t = Math.pow(ny, 0.62);
        if (t < 0.45) {
          tmp.copy(cHorizon).lerp(cMid, t / 0.45);
        } else {
          tmp.copy(cMid).lerp(cZenith, (t - 0.45) / 0.55);
        }
      } else {
        tmp.copy(cHorizon).lerp(cGround, Math.min(1, -ny * 3));
      }
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false
    });
    return { mesh: new THREE.Mesh(geom, mat), material: mat };
  }

  // -------------------------------------------------------------------------
  // RoomEnvironment + PMREMGenerator Reflections
  // -------------------------------------------------------------------------
  function createFallbackRoomEnvironment() {
    const envScene = new THREE.Scene();
    const boxGeom = new THREE.BoxGeometry(1, 1, 1);
    boxGeom.deleteAttribute('uv');

    const roomMat = new THREE.MeshStandardMaterial({
      side: THREE.BackSide,
      color: 0xd8d2c5,
      metalness: 0.0,
      roughness: 0.85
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

    // Warm skylight + crisp directional fill panels (faithful RoomEnvironment studio setup)
    addPanel(0, 11.5, 0, 14, 0.4, 14, 0xfff5e0, 4.5);
    addPanel(-13.5, 4, 3, 0.4, 8, 9, 0xffe4b8, 3.2);
    addPanel(13.5, 5, -3, 0.4, 7, 8, 0xcbe6ff, 2.8);
    addPanel(0, 4, -13.5, 10, 6, 0.4, 0xfff0d2, 2.6);
    addPanel(0, 2, 13.5, 9, 5, 0.4, 0xd8ecff, 2.1);

    const mainLight = new THREE.PointLight(0xfff4df, 18, 45, 2);
    mainLight.position.set(4, 9, 5);
    envScene.add(mainLight);

    return envScene;
  }

  function setupRoomEnvironment(renderer, scene) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const EnvCtor = THREE.RoomEnvironment;
    const envScene = typeof EnvCtor === 'function' ? new EnvCtor() : createFallbackRoomEnvironment();
    const rt = pmrem.fromScene(envScene, 0.04);
    scene.environment = rt.texture;
    pmrem.dispose();
    return rt;
  }

  // -------------------------------------------------------------------------
  // Procedural WebAudio SFX Engine (zero external audio files, gesture-unlocked)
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

    // 2x Reciprocal Gift Inflation Boing + Festive Chime (deeper & grander per tier 0..4)
    playGiftDouble(tier, isOverflow) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const baseFreq = [360, 270, 195, 142, 104][Math.min(4, tier)] || 160;

      // Comical swelling boing-pop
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

      // Polite warm marimba greeting chord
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
    mergeGeometries,
    createRoundedBoxGeometry,
    createBeveledGableRoofGeometry,
    createHouseBodyGeometry,
    createBambooShootGeometry,
    createWatermelonGeometry,
    createTriFoldFutonGeometry,
    createLuckyStatueGeometry,
    createColossalOrnamentGeometry,
    createMizuhikiBowGeometry,
    createKokeshiVillagerGeometry,
    createTreeCanopyGeometry,
    createSmoothPostGeometry,
    createBrassPostFinialGeometry,
    createSkyDomeMesh,
    setupRoomEnvironment,
    SoundEngine
  };
})(window);
