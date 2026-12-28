// src/friend.js
// Expressive non-verbal 3D Friend character sitting across the table.
// Transitions across 5 physical poses driven directly by game entity states (zero text, zero grotesque elements).
(function (global) {
  'use strict';

  function createFriendCharacter(registry) {
    const root = new THREE.Group();

    // Torso with pastel patisserie apron (LatheGeometry, 32 segments)
    const torsoPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.56, 0.0),
      new THREE.Vector2(0.54, 0.42),
      new THREE.Vector2(0.42, 0.86),
      new THREE.Vector2(0.24, 1.04),
      new THREE.Vector2(0.0, 1.06)
    ];
    const torsoGeo = new THREE.LatheGeometry(torsoPts, 32);
    const torso = new THREE.Mesh(torsoGeo, registry.get('mat_friend_apron'));
    torso.castShadow = true;
    torso.receiveShadow = true;
    root.add(torso);

    // White collar ruffle
    const collarGeo = new THREE.TorusGeometry(0.23, 0.055, 24, 32);
    collarGeo.rotateX(Math.PI / 2);
    const collar = new THREE.Mesh(collarGeo, registry.get('mat_porcelain_plate'));
    collar.position.y = 1.03;
    root.add(collar);

    // Head Pivot
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.44, 0);
    root.add(headGroup);

    const headGeo = new THREE.SphereGeometry(0.40, 32, 28);
    const head = new THREE.Mesh(headGeo, registry.get('mat_friend_skin'));
    head.scale.set(1.04, 0.98, 1.0);
    head.castShadow = true;
    headGroup.add(head);

    // Warm Bob Hair & Cute Berry Beret
    const hairGeo = new THREE.SphereGeometry(0.425, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.58);
    const hair = new THREE.Mesh(hairGeo, registry.get('mat_friend_hair'));
    hair.rotation.x = -0.22;
    hair.position.y = 0.03;
    headGroup.add(hair);

    const beretPts = [
      new THREE.Vector2(0.0, 0.16),
      new THREE.Vector2(0.32, 0.15),
      new THREE.Vector2(0.44, 0.08),
      new THREE.Vector2(0.36, 0.0),
      new THREE.Vector2(0.0, 0.0)
    ];
    const beretGeo = new THREE.LatheGeometry(beretPts, 32);
    const beret = new THREE.Mesh(beretGeo, registry.get('mat_friend_beret'));
    beret.position.set(0.08, 0.34, -0.04);
    beret.rotation.set(-0.15, 0, -0.20);
    beret.castShadow = true;
    headGroup.add(beret);

    // Rosy Cheeks
    const cheekGeo = new THREE.SphereGeometry(0.075, 24, 20);
    const leftCheek = new THREE.Mesh(cheekGeo, registry.get('mat_friend_cheek'));
    leftCheek.position.set(-0.23, -0.06, 0.34);
    leftCheek.scale.set(1.2, 0.75, 0.5);
    headGroup.add(leftCheek);

    const rightCheek = leftCheek.clone();
    rightCheek.position.x = 0.23;
    headGroup.add(rightCheek);

    // Expressive Eyes & Eyebrows
    const eyeGeo = new THREE.SphereGeometry(0.052, 24, 20);
    const leftEye = new THREE.Mesh(eyeGeo, registry.get('mat_friend_eye'));
    leftEye.position.set(-0.145, 0.05, 0.37);
    headGroup.add(leftEye);

    const rightEye = leftEye.clone();
    rightEye.position.x = 0.145;
    headGroup.add(rightEye);

    // Eye catchlights
    const shineGeo = new THREE.SphereGeometry(0.018, 16, 14);
    const shineL = new THREE.Mesh(shineGeo, registry.get('mat_porcelain_plate'));
    shineL.position.set(-0.13, 0.068, 0.415);
    headGroup.add(shineL);
    const shineR = shineL.clone();
    shineR.position.x = 0.16;
    headGroup.add(shineR);

    const browGeo = global.Geometries.createBeveledBlock(0.12, 0.026, 0.03, 0.01, 6);
    const leftBrow = new THREE.Mesh(browGeo, registry.get('mat_friend_hair'));
    leftBrow.position.set(-0.145, 0.155, 0.38);
    headGroup.add(leftBrow);
    const rightBrow = leftBrow.clone();
    rightBrow.position.x = 0.145;
    headGroup.add(rightBrow);

    // Mouth (morphs smoothly between gentle smile torus arc and shocked round 'O'!)
    const smileGeo = new THREE.TorusGeometry(0.068, 0.018, 18, 24, Math.PI);
    const smileMouth = new THREE.Mesh(smileGeo, registry.get('mat_friend_beret'));
    smileMouth.position.set(0, -0.09, 0.385);
    smileMouth.rotation.z = Math.PI;
    headGroup.add(smileMouth);

    const shockMouthGeo = new THREE.SphereGeometry(0.085, 24, 20);
    const shockMouth = new THREE.Mesh(shockMouthGeo, registry.get('mat_friend_eye'));
    shockMouth.position.set(0, -0.13, 0.375);
    shockMouth.scale.set(0.85, 1.25, 0.45);
    shockMouth.visible = false;
    headGroup.add(shockMouth);

    // Articulated Left & Right Arms + "Just 1 Bite!" index finger gesture
    function makeArm(sideSign) {
      const shoulder = new THREE.Group();
      shoulder.position.set(sideSign * 0.46, 0.88, 0.06);

      const sleeveGeo = new THREE.CylinderGeometry(0.10, 0.115, 0.44, 24);
      const sleeve = new THREE.Mesh(sleeveGeo, registry.get('mat_friend_apron'));
      sleeve.position.y = -0.20;
      sleeve.castShadow = true;
      shoulder.add(sleeve);

      const handGroup = new THREE.Group();
      handGroup.position.set(0, -0.44, 0);
      shoulder.add(handGroup);

      const palmGeo = new THREE.SphereGeometry(0.105, 24, 20);
      const palm = new THREE.Mesh(palmGeo, registry.get('mat_friend_skin'));
      palm.castShadow = true;
      handGroup.add(palm);

      // Raised index finger ("ひとくちだけね / Just ONE!")
      const fingerGeo = new THREE.CylinderGeometry(0.028, 0.032, 0.18, 20);
      const finger = new THREE.Mesh(fingerGeo, registry.get('mat_friend_skin'));
      finger.position.set(0, -0.13, 0.03);
      handGroup.add(finger);

      return { shoulder: shoulder, handGroup: handGroup, finger: finger };
    }

    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    root.add(leftArm.shoulder);
    root.add(rightArm.shoulder);

    const ao = registry.createContactDisc(0.75);
    ao.position.y = 0.01;
    root.add(ao);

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
        const bob = Math.sin(elapsed * 2.2) * 0.025;
        this.headGroup.position.y = 1.44 + bob;

        if (this.pose === 'OFFERING_ONE_BITE') {
          // Warmly holding up right index finger ("1 bite okay!") and nodding
          const nod = Math.sin(elapsed * 3.1) * 0.07 - this.nervousRatio * 0.10;
          const sweatShake = this.nervousRatio > 0.55 ? Math.sin(elapsed * 22) * 0.025 * this.nervousRatio : 0;
          this.headGroup.rotation.set(0.08 + nod, sweatShake, Math.sin(elapsed * 1.5) * 0.04);

          this.smileMouth.visible = this.nervousRatio < 0.75;
          this.smileMouth.rotation.z = this.nervousRatio > 0.45 ? 0 : Math.PI;
          this.shockMouth.visible = this.nervousRatio >= 0.75;
          this.shockMouth.scale.set(0.55, 0.55 + this.nervousRatio * 0.4, 0.4);

          const eyeScale = 1.0 + this.nervousRatio * 0.28;
          this.leftEye.scale.setScalar(eyeScale);
          this.rightEye.scale.setScalar(eyeScale);
          this.leftBrow.rotation.z = this.nervousRatio * 0.32;
          this.rightBrow.rotation.z = -this.nervousRatio * 0.32;

          // Right arm raised holding up "1" finger!
          this.rightArm.shoulder.rotation.set(-1.35 + Math.sin(elapsed * 3.2) * 0.08, -0.22, -0.18);
          this.rightArm.finger.visible = true;
          this.leftArm.shoulder.rotation.set(-0.45, 0.2, 0.22);
          this.leftArm.finger.visible = false;
        } else if (this.pose === 'SHOCKED_JAWDROP') {
          // Hands pressed to cheeks, eyes huge, jaw dropped watching the entire dish/shop lift in 1 bite!
          const tremor = Math.sin(elapsed * 28) * Math.exp(-this.poseTime * 0.5) * 0.05;
          this.headGroup.position.y = 1.49 + Math.abs(Math.sin(Math.min(Math.PI, this.poseTime * 5))) * 0.08;
          this.headGroup.rotation.set(-0.14, tremor, tremor * 0.6);

          this.smileMouth.visible = false;
          this.shockMouth.visible = true;
          this.shockMouth.scale.set(1.05, 1.55, 0.5);

          this.leftEye.scale.setScalar(1.42);
          this.rightEye.scale.setScalar(1.42);
          this.leftBrow.rotation.z = 0.42;
          this.rightBrow.rotation.z = -0.42;

          // Both hands up on cheeks ("ええええーっ！？")
          this.leftArm.shoulder.rotation.set(-2.15, 0.55, 0.42);
          this.rightArm.shoulder.rotation.set(-2.15, -0.55, -0.42);
          this.leftArm.finger.visible = false;
          this.rightArm.finger.visible = false;
        } else if (this.pose === 'GUARDING_DISH') {
          // Partial bite used up the 1-bite rule: protective posture + wagging finger left-right!
          const wag = Math.sin(elapsed * 8.5) * 0.28;
          this.headGroup.rotation.set(0.06, wag * 0.35, 0);
          this.smileMouth.visible = true;
          this.smileMouth.rotation.z = 0; // Firm inverted curve ("もう一口終わり！")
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
          // Whiff / collapsed overhang bridge: head tilted sideways blinking curiously
          this.headGroup.rotation.set(0.05, 0.08, 0.34 + Math.sin(elapsed * 2.5) * 0.05);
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
