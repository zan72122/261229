// src/friend.js
// Expressive non-verbal 3D Friend character sitting across the patisserie table:
// - Fixed CCW bottom-to-top beretPts winding (36 segments + felt stem pom) so top normals point +Y
// - Sculpted neck, 5 volumetric bangs locks + 2x2 curled bob side-locks, apron bib + shoulder straps + ruffled white collar
// - Seated wooden bistro chair in mat_wainscot_wood (distinct midground depth separation from foreground oak tabletop)
// - Dedicated characterSkin & characterHair PBR materials (roughness = 1.0 physical direct maps).
(function (global) {
  'use strict';

  function createHairLockMesh(curvePoints, radiusBase, mat) {
    const curve = new THREE.CatmullRomCurve3(curvePoints);
    const geo = new THREE.TubeGeometry(curve, 24, radiusBase, 16, false);
    const pos = geo.attributes.position;
    const radial = 17;
    const rings = Math.floor(pos.count / radial);
    const center = new THREE.Vector3();

    for (let r = 0; r < rings; r++) {
      const t = r / Math.max(1, rings - 1);
      curve.getPointAt(t, center);
      const taper = Math.sin(Math.pow(t, 0.72) * Math.PI * 0.94 + 0.08) * (1.08 - 0.35 * t);
      for (let j = 0; j < radial; j++) {
        const idx = r * radial + j;
        const dx = (pos.getX(idx) - center.x) * taper;
        const dy = (pos.getY(idx) - center.y) * taper;
        const dz = (pos.getZ(idx) - center.z) * taper * 0.72;
        pos.setXYZ(idx, center.x + dx, center.y + dy, center.z + dz);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    return mesh;
  }

  function createSeatedBistroChair(registry) {
    const chair = new THREE.Group();
    const woodMat = registry.get('mat_wainscot_wood');
    const G = global.Geometries;

    const seatGeo = new THREE.CylinderGeometry(0.46, 0.48, 0.065, 36);
    const seat = new THREE.Mesh(seatGeo, woodMat);
    seat.position.set(0, -0.05, -0.08);
    seat.castShadow = true;
    seat.receiveShadow = true;
    chair.add(seat);

    const legGeo = new THREE.CylinderGeometry(0.036, 0.026, 0.64, 20);
    const legOffsets = [
      [-0.32, -0.34,  0.07,  0.06],
      [ 0.32, -0.34, -0.07,  0.06],
      [-0.30,  0.18,  0.06, -0.05],
      [ 0.30,  0.18, -0.06, -0.05]
    ];
    for (let i = 0; i < legOffsets.length; i++) {
      const lo = legOffsets[i];
      const leg = new THREE.Mesh(legGeo, woodMat);
      leg.position.set(lo[0], -0.36, lo[1]);
      leg.rotation.set(lo[3], 0, lo[2]);
      leg.castShadow = true;
      chair.add(leg);
    }

    const archPts = [];
    const archW = 0.44;
    const archH = 1.06;
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const ang = Math.PI * (1.0 - t);
      const x = Math.cos(ang) * archW;
      const y = -0.02 + Math.sin(ang) * archH;
      const z = -0.44 - Math.sin(ang) * 0.07;
      archPts.push(new THREE.Vector3(x, y, z));
    }
    const archCurve = new THREE.CatmullRomCurve3(archPts);
    const archGeo = new THREE.TubeGeometry(archCurve, 32, 0.038, 18, false);
    const arch = new THREE.Mesh(archGeo, woodMat);
    arch.castShadow = true;
    chair.add(arch);

    const rail = new THREE.Mesh(G.createBeveledBlock(0.76, 0.055, 0.045, 0.015, 6, { scaleU: 0.5, scaleV: 0.5 }), woodMat);
    rail.position.set(0, 0.56, -0.48);
    rail.castShadow = true;
    chair.add(rail);

    const spindleGeo = new THREE.CylinderGeometry(0.018, 0.020, 0.92, 16);
    for (let s = 0; s < 5; s++) {
      const frac = (s - 2) / 2;
      const sx = frac * 0.29;
      const topH = Math.sqrt(Math.max(0.15, 1.0 - frac * frac * 0.55)) * 0.94;
      const sp = new THREE.Mesh(spindleGeo, woodMat);
      sp.scale.y = topH / 0.92;
      sp.position.set(sx, -0.02 + topH * 0.5, -0.45 - (1.0 - Math.abs(frac) * 0.3) * 0.03);
      sp.rotation.x = -0.06;
      sp.castShadow = true;
      chair.add(sp);
    }

    const chairAO = registry.createContactDisc(0.72);
    chairAO.position.set(0, -0.676, -0.10);
    chair.add(chairAO);

    return chair;
  }

  function createFriendCharacter(registry) {
    const root = new THREE.Group();
    const G = global.Geometries;

    const chair = createSeatedBistroChair(registry);
    root.add(chair);

    const torsoPts = [
      new THREE.Vector2(0.0,  0.0),
      new THREE.Vector2(0.54, 0.0),
      new THREE.Vector2(0.51, 0.42),
      new THREE.Vector2(0.39, 0.86),
      new THREE.Vector2(0.23, 1.03),
      new THREE.Vector2(0.0,  1.05)
    ];
    const torsoGeo = new THREE.LatheGeometry(torsoPts, 36);
    torsoGeo.computeVertexNormals();
    const torso = new THREE.Mesh(torsoGeo, registry.get('mat_friend_apron'));
    torso.castShadow = true;
    torso.receiveShadow = true;
    root.add(torso);

    const bib = new THREE.Mesh(G.createBeveledBlock(0.42, 0.44, 0.06, 0.02, 6), registry.get('mat_friend_collar'));
    bib.position.set(0, 0.72, 0.39);
    bib.rotation.x = -0.18;
    bib.castShadow = true;
    root.add(bib);

    for (let side = -1; side <= 1; side += 2) {
      const strapCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.15, 0.90, 0.34),
        new THREE.Vector3(side * 0.21, 1.04, 0.14),
        new THREE.Vector3(side * 0.18, 0.96, -0.16),
        new THREE.Vector3(side * 0.12, 0.62, -0.34)
      ]);
      const strapGeo = new THREE.TubeGeometry(strapCurve, 20, 0.026, 12, false);
      strapGeo.scale(1.25, 0.58, 1.0);
      strapGeo.computeVertexNormals();
      const strap = new THREE.Mesh(strapGeo, registry.get('mat_friend_collar'));
      strap.castShadow = true;
      root.add(strap);
    }

    const collarGrp = new THREE.Group();
    collarGrp.position.y = 1.035;
    const collarBase = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.046, 20, 36), registry.get('mat_friend_collar'));
    collarBase.rotation.x = Math.PI / 2;
    collarBase.castShadow = true;
    collarGrp.add(collarBase);

    const frillGeo = new THREE.SphereGeometry(0.055, 16, 12);
    for (let f = 0; f < 10; f++) {
      const fa = (f / 10) * Math.PI * 2;
      const frill = new THREE.Mesh(frillGeo, registry.get('mat_friend_collar'));
      frill.position.set(Math.cos(fa) * 0.22, -0.01, Math.sin(fa) * 0.22);
      frill.scale.set(1.15, 0.45, 1.15);
      collarGrp.add(frill);
    }
    root.add(collarGrp);

    const neckGeo = new THREE.CylinderGeometry(0.105, 0.125, 0.20, 24);
    const neck = new THREE.Mesh(neckGeo, registry.get('mat_friend_skin'));
    neck.position.set(0, 1.13, 0.01);
    neck.castShadow = true;
    root.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.44, 0);
    root.add(headGroup);

    const headGeo = new THREE.SphereGeometry(0.395, 36, 32);
    const head = new THREE.Mesh(headGeo, registry.get('mat_friend_skin'));
    head.scale.set(1.03, 0.98, 1.0);
    head.castShadow = true;
    head.receiveShadow = true;
    headGroup.add(head);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 14), registry.get('mat_friend_skin'));
    nose.position.set(0, -0.02, 0.402);
    nose.scale.set(0.95, 0.85, 0.8);
    headGroup.add(nose);

    const hairMat = registry.get('mat_friend_hair');
    const hairCapGeo = new THREE.SphereGeometry(0.422, 36, 28, 0, Math.PI * 2, 0, Math.PI * 0.62);
    const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
    hairCap.rotation.x = -0.26;
    hairCap.position.set(0, 0.03, -0.015);
    hairCap.castShadow = true;
    headGroup.add(hairCap);

    const backBobGeo = new THREE.SphereGeometry(0.41, 32, 24, Math.PI * 0.12, Math.PI * 0.76, Math.PI * 0.28, Math.PI * 0.56);
    const backBob = new THREE.Mesh(backBobGeo, hairMat);
    backBob.rotation.y = Math.PI;
    backBob.position.set(0, -0.04, -0.04);
    backBob.scale.set(1.06, 1.02, 1.02);
    backBob.castShadow = true;
    headGroup.add(backBob);

    const bangOffsets = [-0.21, -0.105, 0.0, 0.105, 0.21];
    for (let b = 0; b < bangOffsets.length; b++) {
      const bx = bangOffsets[b];
      const archDrop = 0.15 - Math.abs(bx) * 0.14;
      const sweep = bx * 0.18 + 0.015;
      const lock = createHairLockMesh([
        new THREE.Vector3(bx * 0.65, 0.34, 0.18),
        new THREE.Vector3(bx * 0.92, 0.26, 0.34),
        new THREE.Vector3(bx + sweep * 0.5, 0.13 + Math.abs(bx) * 0.12, 0.395 - bx * bx * 0.35),
        new THREE.Vector3(bx + sweep, archDrop - 0.03, 0.375 - bx * bx * 0.42)
      ], 0.056, hairMat);
      headGroup.add(lock);
    }

    for (let side = -1; side <= 1; side += 2) {
      const frontBob = createHairLockMesh([
        new THREE.Vector3(side * 0.28,  0.25, 0.16),
        new THREE.Vector3(side * 0.39,  0.08, 0.21),
        new THREE.Vector3(side * 0.38, -0.12, 0.20),
        new THREE.Vector3(side * 0.29, -0.27, 0.22)
      ], 0.072, hairMat);
      headGroup.add(frontBob);

      const midBob = createHairLockMesh([
        new THREE.Vector3(side * 0.35,  0.22,  0.02),
        new THREE.Vector3(side * 0.43,  0.03,  0.05),
        new THREE.Vector3(side * 0.41, -0.16,  0.06),
        new THREE.Vector3(side * 0.33, -0.29,  0.09)
      ], 0.078, hairMat);
      headGroup.add(midBob);
    }

    const beretPts = [
      new THREE.Vector2(0.0,  0.0),
      new THREE.Vector2(0.35, 0.0),
      new THREE.Vector2(0.45, 0.07),
      new THREE.Vector2(0.42, 0.13),
      new THREE.Vector2(0.28, 0.17),
      new THREE.Vector2(0.0,  0.185)
    ];
    const beretGeo = new THREE.LatheGeometry(beretPts, 36);
    beretGeo.computeVertexNormals();

    const beretWrap = new THREE.Group();
    beretWrap.position.set(0.07, 0.33, -0.03);
    beretWrap.rotation.set(-0.14, 0, -0.19);

    const beret = new THREE.Mesh(beretGeo, registry.get('mat_friend_beret'));
    beret.castShadow = true;
    beret.receiveShadow = true;
    beretWrap.add(beret);

    const stemGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.055, 12);
    const beretStem = new THREE.Mesh(stemGeo, registry.get('mat_friend_beret'));
    beretStem.position.set(0, 0.205, 0);
    beretStem.rotation.z = 0.15;
    beretStem.castShadow = true;
    beretWrap.add(beretStem);

    headGroup.add(beretWrap);

    const cheekGeo = new THREE.SphereGeometry(0.072, 24, 20);
    const leftCheek = new THREE.Mesh(cheekGeo, registry.get('mat_friend_cheek'));
    leftCheek.position.set(-0.22, -0.06, 0.335);
    leftCheek.scale.set(1.18, 0.72, 0.45);
    headGroup.add(leftCheek);

    const rightCheek = leftCheek.clone();
    rightCheek.position.x = 0.22;
    headGroup.add(rightCheek);

    const eyeGeo = new THREE.SphereGeometry(0.052, 24, 20);
    const leftEye = new THREE.Mesh(eyeGeo, registry.get('mat_friend_eye'));
    leftEye.position.set(-0.142, 0.045, 0.365);
    headGroup.add(leftEye);

    const rightEye = leftEye.clone();
    rightEye.position.x = 0.142;
    headGroup.add(rightEye);

    const shineGeo = new THREE.SphereGeometry(0.017, 16, 14);
    const shineL = new THREE.Mesh(shineGeo, registry.get('mat_porcelain_plate'));
    shineL.position.set(-0.128, 0.064, 0.410);
    headGroup.add(shineL);
    const shineR = shineL.clone();
    shineR.position.x = 0.156;
    headGroup.add(shineR);

    const browGeo = G.createBeveledBlock(0.115, 0.025, 0.03, 0.01, 6);
    const leftBrow = new THREE.Mesh(browGeo, hairMat);
    leftBrow.position.set(-0.142, 0.152, 0.378);
    headGroup.add(leftBrow);
    const rightBrow = leftBrow.clone();
    rightBrow.position.x = 0.142;
    headGroup.add(rightBrow);

    const smileGeo = new THREE.TorusGeometry(0.065, 0.017, 18, 24, Math.PI);
    const smileMouth = new THREE.Mesh(smileGeo, registry.get('mat_friend_beret'));
    smileMouth.position.set(0, -0.092, 0.382);
    smileMouth.rotation.z = Math.PI;
    headGroup.add(smileMouth);

    const shockMouthGeo = new THREE.SphereGeometry(0.084, 24, 20);
    const shockMouth = new THREE.Mesh(shockMouthGeo, registry.get('mat_friend_eye'));
    shockMouth.position.set(0, -0.13, 0.372);
    shockMouth.scale.set(0.85, 1.25, 0.45);
    shockMouth.visible = false;
    headGroup.add(shockMouth);

    function makeArm(sideSign) {
      const shoulder = new THREE.Group();
      shoulder.position.set(sideSign * 0.44, 0.88, 0.06);

      const sleeveGeo = new THREE.CylinderGeometry(0.096, 0.112, 0.42, 24);
      const sleeve = new THREE.Mesh(sleeveGeo, registry.get('mat_friend_apron'));
      sleeve.position.y = -0.19;
      sleeve.castShadow = true;
      shoulder.add(sleeve);

      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.024, 14, 24), registry.get('mat_friend_collar'));
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.39;
      shoulder.add(cuff);

      const handGroup = new THREE.Group();
      handGroup.position.set(0, -0.44, 0);
      shoulder.add(handGroup);

      const palmGeo = new THREE.SphereGeometry(0.10, 24, 20);
      const palm = new THREE.Mesh(palmGeo, registry.get('mat_friend_skin'));
      palm.castShadow = true;
      handGroup.add(palm);

      const fingerGeo = new THREE.CylinderGeometry(0.026, 0.030, 0.18, 20);
      const finger = new THREE.Mesh(fingerGeo, registry.get('mat_friend_skin'));
      finger.position.set(0, -0.13, 0.03);
      finger.castShadow = true;
      handGroup.add(finger);

      return { shoulder: shoulder, handGroup: handGroup, finger: finger };
    }

    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    root.add(leftArm.shoulder);
    root.add(rightArm.shoulder);

    return {
      group: root,
      headGroup: headGroup,
      leftEye: leftEye,
      rightEye: rightEye,
      leftBrow: leftBrow,
      rightBrow: rightBrow,
      smileMouth: smileMouth,
      shockMouth: shockMouth,
      leftArm: leftArm,
      rightArm: rightArm,
      pose: 'OFFERING_ONE_BITE',
      nervousRatio: 0,
      poseTime: 0,

      setPose: function (newPose) {
        if (this.pose !== newPose) {
          this.pose = newPose;
          this.poseTime = 0;
        }
      },

      setNervousCoverage: function (ratio) {
        this.nervousRatio = Math.max(0, Math.min(1, ratio));
      },

      update: function (dt, elapsed) {
        this.poseTime += dt;
        const bob = Math.sin(elapsed * 2.2) * 0.022;
        this.headGroup.position.y = 1.44 + bob;

        if (this.pose === 'OFFERING_ONE_BITE') {
          const nod = Math.sin(elapsed * 3.1) * 0.065 - this.nervousRatio * 0.09;
          const sweatShake = this.nervousRatio > 0.55 ? Math.sin(elapsed * 22) * 0.024 * this.nervousRatio : 0;
          this.headGroup.rotation.set(0.06 + nod, sweatShake, Math.sin(elapsed * 1.5) * 0.038);

          this.smileMouth.visible = this.nervousRatio < 0.75;
          this.smileMouth.rotation.z = this.nervousRatio > 0.45 ? 0 : Math.PI;
          this.shockMouth.visible = this.nervousRatio >= 0.75;
          this.shockMouth.scale.set(0.55, 0.55 + this.nervousRatio * 0.4, 0.4);

          const eyeScale = 1.0 + this.nervousRatio * 0.28;
          this.leftEye.scale.setScalar(eyeScale);
          this.rightEye.scale.setScalar(eyeScale);
          this.leftBrow.rotation.z = this.nervousRatio * 0.32;
          this.rightBrow.rotation.z = -this.nervousRatio * 0.32;

          this.rightArm.shoulder.rotation.set(-1.35 + Math.sin(elapsed * 3.2) * 0.08, -0.22, -0.18);
          this.rightArm.finger.visible = true;
          this.leftArm.shoulder.rotation.set(-0.45, 0.2, 0.22);
          this.leftArm.finger.visible = false;
        } else if (this.pose === 'SHOCKED_JAWDROP') {
          const tremor = Math.sin(elapsed * 28) * Math.exp(-this.poseTime * 0.5) * 0.05;
          this.headGroup.position.y = 1.48 + Math.abs(Math.sin(Math.min(Math.PI, this.poseTime * 5))) * 0.07;
          this.headGroup.rotation.set(-0.12, tremor, tremor * 0.6);

          this.smileMouth.visible = false;
          this.shockMouth.visible = true;
          this.shockMouth.scale.set(1.05, 1.55, 0.5);

          this.leftEye.scale.setScalar(1.42);
          this.rightEye.scale.setScalar(1.42);
          this.leftBrow.rotation.z = 0.42;
          this.rightBrow.rotation.z = -0.42;

          this.leftArm.shoulder.rotation.set(-2.15, 0.55, 0.42);
          this.rightArm.shoulder.rotation.set(-2.15, -0.55, -0.42);
          this.leftArm.finger.visible = false;
          this.rightArm.finger.visible = false;
        } else if (this.pose === 'GUARDING_DISH') {
          const wag = Math.sin(elapsed * 8.5) * 0.28;
          this.headGroup.rotation.set(0.05, wag * 0.35, 0);
          this.smileMouth.visible = true;
          this.smileMouth.rotation.z = 0;
          this.shockMouth.visible = false;

          this.leftEye.scale.set(1.0, 0.82, 1.0);
          this.rightEye.scale.set(1.0, 0.82, 1.0);
          this.leftBrow.rotation.z = -0.25;
          this.rightBrow.rotation.z = 0.25;

          this.rightArm.shoulder.rotation.set(-1.45, wag, -0.15);
          this.rightArm.finger.visible = true;
          this.leftArm.shoulder.rotation.set(-1.05, 0.65, 0.35);
          this.leftArm.finger.visible = false;
        } else if (this.pose === 'PUZZLED') {
          this.headGroup.rotation.set(0.05, 0.08, 0.32 + Math.sin(elapsed * 2.5) * 0.05);
          this.smileMouth.visible = false;
          this.shockMouth.visible = true;
          this.shockMouth.scale.set(0.45, 0.45, 0.4);
          this.leftEye.scale.setScalar(1.05);
          this.rightEye.scale.setScalar(1.05);
          this.leftBrow.rotation.z = 0.28;
          this.rightBrow.rotation.z = 0.12;
          this.rightArm.shoulder.rotation.set(-0.6, -0.2, -0.25);
          this.leftArm.shoulder.rotation.set(-0.6, 0.2, 0.25);
          this.rightArm.finger.visible = false;
          this.leftArm.finger.visible = false;
        }
      }
    };
  }

  global.Friend = {
    createFriendCharacter: createFriendCharacter
  };
})(window);
