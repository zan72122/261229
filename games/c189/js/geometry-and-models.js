/* ============================================================================
 * geometry-and-models.js
 * 素の直方体や低分割球を使わず、面取り形状(Beveled Extrude / RoundedBox)・回転体(LatheGeometry)・
 * 分割数24以上の球/円柱・3Dプリーツ幕・5種類のInstancedMeshで構築する学芸会3D舞台モデル群
 * ============================================================================ */
(function (global) {
  'use strict';

  // Three.js r128 core単体で動作する滑らかな面取り直方体 (RoundedBox) 生成関数
  function createRoundedBoxGeometry(width, height, depth, radius, bevelSegments) {
    const r = Math.min(radius || 0.06, width * 0.45, height * 0.45, depth * 0.45);
    const seg = Math.max(3, bevelSegments || 4);
    const w = width - r * 2;
    const h = height - r * 2;
    const shape = new THREE.Shape();
    const hw = w * 0.5;
    const hh = h * 0.5;

    shape.moveTo(-hw, -hh - r);
    shape.lineTo(hw, -hh - r);
    shape.absarc(hw, -hh, r, -Math.PI * 0.5, 0, false);
    shape.lineTo(hw + r, hh);
    shape.absarc(hw, hh, r, 0, Math.PI * 0.5, false);
    shape.lineTo(-hw, hh + r);
    shape.absarc(-hw, hh, r, Math.PI * 0.5, Math.PI, false);
    shape.lineTo(-hw - r, -hh);
    shape.absarc(-hw, -hh, r, Math.PI, Math.PI * 1.5, false);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.001, depth - r * 2),
      bevelEnabled: true,
      bevelSegments: seg,
      steps: 1,
      bevelSize: r,
      bevelThickness: r,
      curveSegments: Math.max(8, seg * 3)
    });
    geo.center();
    geo.computeVertexNormals();
    return geo;
  }

  // 3Dで実際に波打つベルベット幕ジオメトリ（高分割プリーツ曲面）
  function createPleatedCurtainGeometry(width, height, pleats, segX, segY) {
    const nx = segX || 48;
    const ny = segY || 24;
    const geo = new THREE.PlaneGeometry(width, height, nx, ny);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const u = (x / width) + 0.5;
      const v = 0.5 - (y / height); // 0=上端, 1=裾
      const gather = 0.55 + 0.45 * v;
      const wave =
        Math.sin(u * Math.PI * 2 * pleats) * 0.14 * gather +
        Math.sin(u * Math.PI * 2 * pleats * 2 + 0.6) * 0.04 * gather;
      const sway = Math.sin(v * Math.PI) * 0.04;
      pos.setZ(i, wave + sway);
    }
    geo.computeVertexNormals();
    return geo;
  }

  // 5弁の花飾り（我が子と公式カメラを結ぶ非言語シンボル：ベベル付きExtrudeGeometry）
  function createFivePetalFlowerGroup(mats, scale) {
    const group = new THREE.Group();
    const petalShape = new THREE.Shape();
    petalShape.moveTo(0, 0);
    petalShape.quadraticCurveTo(0.11, 0.12, 0.07, 0.26);
    petalShape.quadraticCurveTo(0.0, 0.33, -0.07, 0.26);
    petalShape.quadraticCurveTo(-0.11, 0.12, 0, 0);

    const petalGeo = new THREE.ExtrudeGeometry(petalShape, {
      depth: 0.025,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.014,
      bevelThickness: 0.014,
      curveSegments: 12
    });

    for (let p = 0; p < 5; p++) {
      const pm = new THREE.Mesh(petalGeo, mats.ourFlowerPetalMat);
      pm.rotation.z = (p / 5) * Math.PI * 2;
      pm.castShadow = true;
      group.add(pm);
    }

    const centerGeo = new THREE.SphereGeometry(0.085, 24, 24);
    centerGeo.scale(1, 1, 0.55);
    const centerMesh = new THREE.Mesh(centerGeo, mats.ourFlowerCenterMat);
    centerMesh.position.z = 0.028;
    group.add(centerMesh);

    const s = scale || 1.0;
    group.scale.set(s, s, s);
    return group;
  }

  // 木の役の子どもキャラクター（LatheGeometry段ボール幹＋28分割顔＋ベベル葉冠）
  function createTreeKidCharacter(id, isOurChild, mats) {
    const root = new THREE.Group();
    root.userData = { interactKind: 'tree', treeId: id };

    // キャスター付き木製台車ボード（面取りRoundedBox）
    const dollyGeo = createRoundedBoxGeometry(0.92, 0.09, 0.84, 0.03, 3);
    const dolly = new THREE.Mesh(dollyGeo, mats.darkApronTrim);
    dolly.position.y = 0.065;
    dolly.castShadow = true;
    dolly.receiveShadow = true;
    dolly.userData = root.userData;
    root.add(dolly);

    // LatheGeometryによる手作り段ボールの木の幹着ぐるみ（裾広がりの根元・くびれ・枝肩）
    const trunkPts = [
      new THREE.Vector2(0.01, 0.10),
      new THREE.Vector2(0.40, 0.10),
      new THREE.Vector2(0.36, 0.28),
      new THREE.Vector2(0.28, 0.62),
      new THREE.Vector2(0.26, 0.96),
      new THREE.Vector2(0.31, 1.30),
      new THREE.Vector2(0.24, 1.48),
      new THREE.Vector2(0.02, 1.50)
    ];
    const trunkGeo = new THREE.LatheGeometry(trunkPts, 28);
    const trunkMat = isOurChild ? mats.ourTreeTrunkCardboard : mats.treeTrunkCardboard;
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    trunk.userData = root.userData;
    root.add(trunk);

    // 顔出し穴の段ボール縁リング（Torus 分割24×32）
    const faceRimGeo = new THREE.TorusGeometry(0.185, 0.028, 24, 32);
    const faceRim = new THREE.Mesh(faceRimGeo, trunkMat);
    faceRim.position.set(0, 1.12, 0.235);
    faceRim.userData = root.userData;
    root.add(faceRim);

    // 着ぐるみの穴から覗く子どもの丸顔（SphereGeometry 28x24）
    const headGeo = new THREE.SphereGeometry(0.175, 28, 24);
    const head = new THREE.Mesh(headGeo, mats.childSkinBisque);
    head.position.set(0, 1.12, 0.165);
    head.castShadow = true;
    head.userData = root.userData;
    root.add(head);

    // 目・ほっぺ・にこにこ口（すべて24分割以上）
    const eyeGeo = new THREE.SphereGeometry(0.026, 24, 24);
    const leftEye = new THREE.Mesh(eyeGeo, mats.eyeDarkGloss);
    leftEye.position.set(-0.062, 1.145, 0.322);
    const rightEye = new THREE.Mesh(eyeGeo, mats.eyeDarkGloss);
    rightEye.position.set(0.062, 1.145, 0.322);
    root.add(leftEye, rightEye);

    const cheekGeo = new THREE.SphereGeometry(0.032, 24, 24);
    cheekGeo.scale(1.15, 0.8, 0.5);
    const leftCheek = new THREE.Mesh(cheekGeo, mats.childCheekRose);
    leftCheek.position.set(-0.105, 1.095, 0.308);
    const rightCheek = new THREE.Mesh(cheekGeo, mats.childCheekRose);
    rightCheek.position.set(0.105, 1.095, 0.308);
    root.add(leftCheek, rightCheek);

    // 左右からちょこんと出て手を振る枝袖と小さな手
    const armPivots = [];
    const sleeveGeo = new THREE.CylinderGeometry(0.052, 0.068, 0.32, 24);
    const handGeo = new THREE.SphereGeometry(0.058, 24, 24);
    for (let s = -1; s <= 1; s += 2) {
      const piv = new THREE.Group();
      piv.position.set(s * 0.27, 0.96, 0.04);
      const sleeve = new THREE.Mesh(sleeveGeo, trunkMat);
      sleeve.rotation.z = s * -1.05;
      sleeve.position.set(s * 0.14, 0.06, 0.03);
      sleeve.castShadow = true;
      sleeve.userData = root.userData;
      piv.add(sleeve);

      const hand = new THREE.Mesh(handGeo, mats.childSkinBisque);
      hand.position.set(s * 0.29, 0.13, 0.05);
      hand.userData = root.userData;
      piv.add(hand);

      root.add(piv);
      armPivots.push(piv);
    }

    // フェルトの葉っぱクラウン（複数の28分割パフ球＋ベベル付き葉シルエット）
    const crownGroup = new THREE.Group();
    crownGroup.position.y = 1.56;
    const leafMat = isOurChild ? mats.feltFoliageOurChild : mats.feltFoliageMain;
    const puffOffsets = [
      { x: 0.0, y: 0.18, z: 0.0, r: 0.44 },
      { x: -0.32, y: 0.02, z: 0.06, r: 0.33 },
      { x: 0.32, y: 0.02, z: 0.06, r: 0.33 },
      { x: -0.18, y: 0.28, z: 0.12, r: 0.30 },
      { x: 0.18, y: 0.28, z: 0.12, r: 0.30 },
      { x: 0.0, y: 0.04, z: -0.20, r: 0.34 }
    ];
    for (let k = 0; k < puffOffsets.length; k++) {
      const po = puffOffsets[k];
      const pg = new THREE.SphereGeometry(po.r, 26, 24);
      pg.scale(1.06, 0.92, 0.95);
      const pm = new THREE.Mesh(pg, leafMat);
      pm.position.set(po.x, po.y, po.z);
      pm.castShadow = true;
      pm.receiveShadow = true;
      pm.userData = root.userData;
      crownGroup.add(pm);
    }
    root.add(crownGroup);

    // 我が子だけの目印：親のカメラとお揃いの大きな5弁フェルト花飾り＋足元のやわらかい金色の輪
    let flowerBadge = null;
    let ourRing = null;
    if (isOurChild) {
      flowerBadge = createFivePetalFlowerGroup(mats, 1.05);
      flowerBadge.position.set(0.24, 1.62, 0.38);
      flowerBadge.rotation.y = 0.18;
      flowerBadge.traverse(function (ch) {
        ch.userData = root.userData;
      });
      root.add(flowerBadge);

      const ringGeo = new THREE.TorusGeometry(0.54, 0.024, 24, 48);
      ringGeo.rotateX(Math.PI * 0.5);
      ourRing = new THREE.Mesh(ringGeo, mats.ourFlowerCenterMat);
      ourRing.position.y = 0.115;
      root.add(ourRing);
    }

    // タップ・ドラッグを寛容に拾う透明ヒットボリューム（見た目には影響せず指で掴みやすくする）
    const hitGeo = new THREE.CylinderGeometry(0.62, 0.65, 2.25, 24);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.y = 1.12;
    hitMesh.userData = root.userData;
    root.add(hitMesh);

    return {
      root: root,
      armPivots: armPivots,
      crownGroup: crownGroup,
      flowerBadge: flowerBadge,
      ourRing: ourRing,
      hitMesh: hitMesh
    };
  }

  // 主役の王子キャラクター（LatheGeometryチュニック・5突起王冠・ドレープベルベットマント・歌う口）
  function createPrinceCharacter(princeIndex, mats) {
    const root = new THREE.Group();
    const upperBody = new THREE.Group();
    root.add(upperBody);

    const tunicMats = [mats.princeTunic1, mats.princeTunic2, mats.princeTunic3];
    const tunicMat = tunicMats[princeIndex % tunicMats.length];

    // ブーツ両足
    const legGeo = new THREE.CylinderGeometry(0.062, 0.055, 0.44, 24);
    const shoeGeo = new THREE.SphereGeometry(0.075, 24, 24);
    shoeGeo.scale(1.0, 0.72, 1.45);
    for (let s = -1; s <= 1; s += 2) {
      const leg = new THREE.Mesh(legGeo, mats.darkApronTrim);
      leg.position.set(s * 0.11, 0.24, 0);
      leg.castShadow = true;
      root.add(leg);

      const shoe = new THREE.Mesh(shoeGeo, mats.darkSteelRigging);
      shoe.position.set(s * 0.11, 0.055, 0.035);
      shoe.castShadow = true;
      root.add(shoe);
    }

    // LatheGeometryによる王子チュニック胴体
    const tunicPts = [
      new THREE.Vector2(0.01, 0.42),
      new THREE.Vector2(0.31, 0.42),
      new THREE.Vector2(0.24, 0.72),
      new THREE.Vector2(0.20, 0.96),
      new THREE.Vector2(0.24, 1.18),
      new THREE.Vector2(0.12, 1.24),
      new THREE.Vector2(0.01, 1.24)
    ];
    const tunicGeo = new THREE.LatheGeometry(tunicPts, 28);
    const tunic = new THREE.Mesh(tunicGeo, tunicMat);
    tunic.castShadow = true;
    tunic.receiveShadow = true;
    upperBody.add(tunic);

    // 金のベルト（Torus 24x32）
    const beltGeo = new THREE.TorusGeometry(0.208, 0.025, 24, 32);
    beltGeo.rotateX(Math.PI * 0.5);
    const belt = new THREE.Mesh(beltGeo, mats.princeCrownFoil);
    belt.position.y = 0.84;
    upperBody.add(belt);

    // 背中で揺れる3Dドレープマント
    const capeGeo = createPleatedCurtainGeometry(0.68, 0.88, 4, 24, 16);
    const cape = new THREE.Mesh(capeGeo, mats.princeCape);
    cape.position.set(0, 0.76, -0.21);
    cape.rotation.x = 0.18;
    cape.castShadow = true;
    upperBody.add(cape);

    // 頭部（28x24球）＋歌う口（Torus 24x24）
    const headGeo = new THREE.SphereGeometry(0.21, 28, 24);
    const head = new THREE.Mesh(headGeo, mats.childSkinBisque);
    head.position.set(0, 1.43, 0.02);
    head.castShadow = true;
    upperBody.add(head);

    const eyeGeo = new THREE.SphereGeometry(0.026, 24, 24);
    const eyeL = new THREE.Mesh(eyeGeo, mats.eyeDarkGloss);
    eyeL.position.set(-0.072, 1.46, 0.21);
    const eyeR = new THREE.Mesh(eyeGeo, mats.eyeDarkGloss);
    eyeR.position.set(0.072, 1.46, 0.21);
    upperBody.add(eyeL, eyeR);

    const cheekGeo = new THREE.SphereGeometry(0.034, 24, 24);
    cheekGeo.scale(1.1, 0.75, 0.5);
    const chL = new THREE.Mesh(cheekGeo, mats.childCheekRose);
    chL.position.set(-0.12, 1.40, 0.195);
    const chR = new THREE.Mesh(cheekGeo, mats.childCheekRose);
    chR.position.set(0.12, 1.40, 0.195);
    upperBody.add(chL, chR);

    const mouthGeo = new THREE.TorusGeometry(0.036, 0.013, 24, 24);
    const mouth = new THREE.Mesh(mouthGeo, mats.princeCape);
    mouth.position.set(0, 1.365, 0.215);
    upperBody.add(mouth);

    // 金紙の手作り王冠（28分割ベース＋ベベル突起）
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 1.62, 0.01);
    const bandGeo = new THREE.CylinderGeometry(0.175, 0.16, 0.11, 28, 1, false);
    const band = new THREE.Mesh(bandGeo, mats.princeCrownFoil);
    band.castShadow = true;
    crownGroup.add(band);

    const spikeGeo = new THREE.ConeGeometry(0.048, 0.13, 24);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const sp = new THREE.Mesh(spikeGeo, mats.princeCrownFoil);
      sp.position.set(Math.sin(a) * 0.145, 0.11, Math.cos(a) * 0.145);
      crownGroup.add(sp);
    }
    upperBody.add(crownGroup);

    // 胸に手を当てたり広げて独唱する両腕
    const arms = [];
    const armGeo = new THREE.CylinderGeometry(0.052, 0.046, 0.38, 24);
    const handGeo = new THREE.SphereGeometry(0.058, 24, 24);
    for (let s = -1; s <= 1; s += 2) {
      const piv = new THREE.Group();
      piv.position.set(s * 0.23, 1.15, 0.04);
      const sleeve = new THREE.Mesh(armGeo, tunicMat);
      sleeve.rotation.z = s * -0.82;
      sleeve.rotation.x = 0.55;
      sleeve.position.set(s * 0.12, -0.05, 0.12);
      sleeve.castShadow = true;
      piv.add(sleeve);

      const hand = new THREE.Mesh(handGeo, mats.childSkinBisque);
      hand.position.set(s * 0.22, -0.09, 0.24);
      piv.add(hand);
      upperBody.add(piv);
      arms.push(piv);
    }

    return {
      root: root,
      upperBody: upperBody,
      mouth: mouth,
      cape: cape,
      arms: arms,
      crownGroup: crownGroup
    };
  }

  // 過負荷破綻時に袖から飛び出してくる黒子先生（拍子木／懐中電灯持ち・非グロテスクでコミカル）
  function createKurokoTeacherCharacter(mats) {
    const root = new THREE.Group();
    const torsoPts = [
      new THREE.Vector2(0.01, 0.35),
      new THREE.Vector2(0.30, 0.35),
      new THREE.Vector2(0.26, 0.85),
      new THREE.Vector2(0.28, 1.32),
      new THREE.Vector2(0.02, 1.36)
    ];
    const body = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 26), mats.kurokoTeacherCloth);
    body.castShadow = true;
    root.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.20, 26, 24), mats.kurokoTeacherCloth);
    head.position.y = 1.54;
    head.castShadow = true;
    root.add(head);

    // 舞台監督のバツ印ポーズの両腕＋真鍮ホイッスル/拍子木棒
    const arms = [];
    const armGeo = new THREE.CylinderGeometry(0.055, 0.05, 0.46, 24);
    const clapperGeo = createRoundedBoxGeometry(0.08, 0.34, 0.08, 0.02, 3);
    for (let s = -1; s <= 1; s += 2) {
      const piv = new THREE.Group();
      piv.position.set(s * 0.25, 1.28, 0.08);
      const arm = new THREE.Mesh(armGeo, mats.kurokoTeacherCloth);
      arm.position.set(s * 0.12, 0.18, 0.06);
      arm.rotation.z = s * -0.55;
      piv.add(arm);

      const clapper = new THREE.Mesh(clapperGeo, mats.stageFloor);
      clapper.position.set(s * 0.20, 0.38, 0.12);
      clapper.rotation.z = s * 0.68;
      piv.add(clapper);

      root.add(piv);
      arms.push(piv);
    }

    root.visible = false;
    return { root: root, arms: arms };
  }

  // 客席最前列の三脚付き公式ビデオカメラ（我が子とお揃いの花飾りチャーム付き）
  function createOfficialTripodCamera(mats) {
    const root = new THREE.Group();

    // 3本のスチール三脚
    const legGeo = new THREE.CylinderGeometry(0.032, 0.022, 1.95, 24);
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 + Math.PI * 0.33;
      const leg = new THREE.Mesh(legGeo, mats.darkSteelRigging);
      leg.position.set(Math.sin(ang) * 0.32, 0.88, Math.cos(ang) * 0.32);
      leg.rotation.z = -Math.sin(ang) * 0.22;
      leg.rotation.x = Math.cos(ang) * 0.22;
      root.add(leg);
    }

    // カメラ本体（面取りRoundedBox）
    const headPivot = new THREE.Group();
    headPivot.position.y = 1.84;
    root.add(headPivot);

    const bodyGeo = createRoundedBoxGeometry(0.36, 0.28, 0.56, 0.045, 4);
    const body = new THREE.Mesh(bodyGeo, mats.darkSteelRigging);
    body.castShadow = true;
    headPivot.add(body);

    // 望遠レンズ鏡筒（LatheGeometry）＋コーティング光学レンズガラス
    const barrelPts = [
      new THREE.Vector2(0.11, 0.0),
      new THREE.Vector2(0.115, 0.18),
      new THREE.Vector2(0.145, 0.32),
      new THREE.Vector2(0.145, 0.38),
      new THREE.Vector2(0.125, 0.38)
    ];
    const barrelGeo = new THREE.LatheGeometry(barrelPts, 28);
    barrelGeo.rotateX(-Math.PI * 0.5);
    const barrel = new THREE.Mesh(barrelGeo, mats.brushedBrass);
    barrel.position.set(0, 0.02, -0.26);
    headPivot.add(barrel);

    const glassGeo = new THREE.SphereGeometry(0.118, 28, 24);
    glassGeo.scale(1, 1, 0.32);
    const lensGlass = new THREE.Mesh(glassGeo, mats.cameraOpticalLens);
    lensGlass.position.set(0, 0.02, -0.58);
    headPivot.add(lensGlass);

    // 開閉する液晶モニターパネル（過負荷失敗時はパタンと閉じる）
    const lcdPivot = new THREE.Group();
    lcdPivot.position.set(-0.19, 0.02, 0.05);
    const lcdFrame = new THREE.Mesh(
      createRoundedBoxGeometry(0.26, 0.17, 0.03, 0.015, 3),
      mats.darkSteelRigging
    );
    lcdFrame.position.x = -0.14;
    lcdPivot.add(lcdFrame);
    headPivot.add(lcdPivot);

    // 赤い録画タリーランプ（文字なし・赤く発光する球体）
    const tallyMat = new THREE.MeshStandardMaterial({
      name: 'mat_camera_red_tally_led',
      map: mats.cameraOpticalLens.map,
      bumpMap: mats.cameraOpticalLens.bumpMap,
      roughnessMap: mats.cameraOpticalLens.roughnessMap,
      color: 0xff2b3d,
      emissive: 0xff1e32,
      emissiveIntensity: 1.6,
      roughness: 0.15,
      metalness: 0.1
    });
    const tallyLed = new THREE.Mesh(new THREE.SphereGeometry(0.032, 24, 24), tallyMat);
    tallyLed.position.set(0.11, 0.17, -0.18);
    headPivot.add(tallyLed);

    // 我が子の木とお揃いの花飾りチャーム
    const charm = createFivePetalFlowerGroup(mats, 0.52);
    charm.position.set(0.21, -0.06, 0.16);
    charm.rotation.y = 0.45;
    headPivot.add(charm);

    return {
      root: root,
      headPivot: headPivot,
      lcdPivot: lcdPivot,
      tallyLed: tallyLed,
      tallyMat: tallyMat,
      lensGlass: lensGlass
    };
  }

  // 学芸会ステージ一式＋5種のInstancedMeshを構築
  function buildCompleteStageScene(scene, matLib, lightingSys, specCounts) {
    const mats = matLib.mats;
    const texSets = matLib.texSets;
    const interactables = [];

    // 0. 空・ホリゾント曲面背景（グラデーション空）
    const cycGeo = new THREE.CylinderGeometry(24, 24, 20, 40, 1, true, Math.PI * 0.65, Math.PI * 0.70);
    const cycMat = new THREE.MeshBasicMaterial({
      name: 'fx_sky_horizon_cyclorama',
      map: texSets.skyGradTex,
      side: THREE.BackSide,
      fog: false
    });
    const cycMesh = new THREE.Mesh(cycGeo, cycMat);
    cycMesh.position.set(0, 5.2, -3.0);
    scene.add(cycMesh);

    // 1. 舞台メインフロア（面取りRoundedBox 12.6m × 8.8m）
    const stageDeckGeo = createRoundedBoxGeometry(12.8, 0.85, 8.6, 0.08, 4);
    const stageDeck = new THREE.Mesh(stageDeckGeo, mats.stageFloor);
    stageDeck.position.set(0, -0.425, -0.2);
    stageDeck.receiveShadow = true;
    scene.add(stageDeck);

    // 舞台手前のエプロン縁（暗いニス木＋小川の水面トレイ小道具）
    const apronEdgeGeo = createRoundedBoxGeometry(13.1, 0.22, 0.42, 0.05, 4);
    const apronEdge = new THREE.Mesh(apronEdgeGeo, mats.darkApronTrim);
    apronEdge.position.set(0, -0.08, 4.02);
    apronEdge.receiveShadow = true;
    scene.add(apronEdge);

    // 森の前の小さな手作り「小川」水面小道具（waterLensGlass材質の反射を活かす）
    const brookGeo = createRoundedBoxGeometry(3.8, 0.04, 0.52, 0.018, 3);
    const brookMesh = new THREE.Mesh(brookGeo, mats.stageBrookWaterProp);
    brookMesh.position.set(2.85, 0.005, 3.56);
    brookMesh.receiveShadow = true;
    scene.add(brookMesh);

    // 講堂の低い床
    const hallFloorGeo = new THREE.PlaneGeometry(36, 26);
    hallFloorGeo.rotateX(-Math.PI * 0.5);
    const hallFloor = new THREE.Mesh(hallFloorGeo, mats.darkApronTrim);
    hallFloor.position.set(0, -0.85, 6.0);
    hallFloor.receiveShadow = true;
    scene.add(hallFloor);

    // プロセニアムアーチ左右のレンガ柱と上梁（面取りRoundedBox）
    const pillarGeo = createRoundedBoxGeometry(1.55, 7.6, 1.35, 0.12, 4);
    const leftPillar = new THREE.Mesh(pillarGeo, mats.prosceniumBrickWall);
    leftPillar.position.set(-6.35, 3.35, 3.35);
    leftPillar.castShadow = true;
    leftPillar.receiveShadow = true;
    const rightPillar = new THREE.Mesh(pillarGeo, mats.prosceniumBrickWall);
    rightPillar.position.set(6.35, 3.35, 3.35);
    rightPillar.castShadow = true;
    rightPillar.receiveShadow = true;
    const topArchGeo = createRoundedBoxGeometry(14.4, 1.35, 1.45, 0.12, 4);
    const topArch = new THREE.Mesh(topArchGeo, mats.prosceniumBrickWall);
    topArch.position.set(0, 6.95, 3.35);
    scene.add(leftPillar, rightPillar, topArch);

    // 2. 中央の大型回転舞台（分割数64円柱＋真鍮リム＋中央の小書き割り衝立）
    const turntableGroup = new THREE.Group();
    turntableGroup.position.set(0, 0.02, -0.35);
    turntableGroup.userData = { interactKind: 'turntable' };

    const ttDiscGeo = new THREE.CylinderGeometry(2.75, 2.78, 0.07, 64);
    const ttDisc = new THREE.Mesh(ttDiscGeo, mats.turntableDeck);
    ttDisc.receiveShadow = true;
    ttDisc.castShadow = true;
    ttDisc.userData = turntableGroup.userData;
    turntableGroup.add(ttDisc);

    const ttRimGeo = new THREE.TorusGeometry(2.77, 0.048, 24, 64);
    ttRimGeo.rotateX(Math.PI * 0.5);
    const ttRim = new THREE.Mesh(ttRimGeo, mats.brushedBrass);
    ttRim.position.y = 0.02;
    ttRim.userData = turntableGroup.userData;
    turntableGroup.add(ttRim);

    // 回転舞台の表と裏を緩やかに仕切る低いアーチ書き割り壁（裏へ送られた主役たちがこの背後に溜まって見える！）
    const dividerGeo = createRoundedBoxGeometry(2.85, 1.25, 0.12, 0.04, 3);
    const divider = new THREE.Mesh(dividerGeo, mats.backdropDividerWood);
    divider.position.set(0, 0.64, -0.15);
    divider.castShadow = true;
    divider.receiveShadow = true;
    divider.userData = turntableGroup.userData;
    turntableGroup.add(divider);

    scene.add(turntableGroup);
    interactables.push(ttDisc, ttRim, divider);

    // 3. 上部の吊りバトン＆照明器具筐体（過負荷時に揺れて傾く物理要素）
    const battenGroup = new THREE.Group();
    battenGroup.position.set(0, 6.25, 2.45);
    const battenBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 12.2, 24),
      mats.brushedBrass
    );
    battenBar.rotation.z = Math.PI * 0.5;
    battenGroup.add(battenBar);

    const pulleyGeo = new THREE.TorusGeometry(0.18, 0.045, 24, 32);
    const pulleys = [];
    for (let px = -4.2; px <= 4.2; px += 2.8) {
      const p = new THREE.Mesh(pulleyGeo, mats.brushedBrass);
      p.position.set(px, 0.16, 0);
      battenGroup.add(p);
      pulleys.push(p);
    }

    // 3色スポットライトの金属灯体ハウジング
    const lampBodyGeo = new THREE.CylinderGeometry(0.15, 0.21, 0.42, 24);
    lampBodyGeo.rotateX(Math.PI * 0.35);
    const lampXs = [-3.8, 0.0, 3.85];
    for (let l = 0; l < 3; l++) {
      const lamp = new THREE.Mesh(lampBodyGeo, mats.darkSteelRigging);
      lamp.position.set(lampXs[l], -0.22, 0.25);
      battenGroup.add(lamp);
    }
    scene.add(battenGroup);

    // 4. ベルベット舞台幕（左右の袖幕2枚＋閉幕/落下対応の前幕2枚＋水引上幕）
    const curtainGroup = new THREE.Group();
    scene.add(curtainGroup);

    const wingCurtainGeo = createPleatedCurtainGeometry(2.45, 6.2, 7, 42, 20);
    const curtainPanels = [];
    const panelConfigs = [
      { side: -1, baseX: -4.95, z: 2.65, isFront: true },
      { side:  1, baseX:  4.95, z: 2.65, isFront: true },
      { side: -1, baseX: -4.55, z: 0.55, isFront: false },
      { side:  1, baseX:  4.55, z: 0.55, isFront: false }
    ];

    for (let c = 0; c < panelConfigs.length; c++) {
      const cfg = panelConfigs[c];
      const mesh = new THREE.Mesh(wingCurtainGeo, mats.velvetCurtain);
      mesh.position.set(cfg.baseX, 3.05, cfg.z);
      mesh.rotation.y = cfg.side * 0.12;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = { interactKind: 'curtain', panelIdx: c };
      curtainGroup.add(mesh);
      lightingSys.attachContactAOShadow(scene, 1.25, 0.45, 0.008).position.set(cfg.baseX, 0.008, cfg.z);
      curtainPanels.push({ mesh: mesh, cfg: cfg });
      interactables.push(mesh);
    }

    // 上部の水引バランス幕
    const valanceGeo = createPleatedCurtainGeometry(11.8, 1.35, 14, 56, 12);
    const valanceMesh = new THREE.Mesh(valanceGeo, mats.velvetCurtain);
    valanceMesh.position.set(0, 5.95, 2.88);
    curtainGroup.add(valanceMesh);

    // 5. 木の役の子どもたち 12体（index 0 = 花飾り付きの我が子）
    const treeActors = [];
    for (let i = 0; i < specCounts.TOTAL_FOREST_TREE_KIDS; i++) {
      const actor = createTreeKidCharacter(i, i === 0, mats);
      scene.add(actor.root);
      lightingSys.registerCharacterMultiShadow(actor.root, 0.46, 1.85);
      treeActors.push(actor);
      interactables.push(actor.hitMesh);
    }

    // 6. 独唱する主役の王子 3体（裏へ送られても消えずに蓄積される）
    const princeActors = [];
    for (let p = 0; p < specCounts.PRINCE_SOLOISTS; p++) {
      const pr = createPrinceCharacter(p, mats);
      scene.add(pr.root);
      lightingSys.registerCharacterMultiShadow(pr.root, 0.38, 1.75);
      princeActors.push(pr);
    }

    // 7. 黒子先生（過負荷破綻時に登場）
    const kurokoActor = createKurokoTeacherCharacter(mats);
    scene.add(kurokoActor.root);
    lightingSys.registerCharacterMultiShadow(kurokoActor.root, 0.40, 1.75);

    // 8. 客席最前列中央の公式ビデオカメラ
    const tripodCamera = createOfficialTripodCamera(mats);
    tripodCamera.root.position.set(0.0, -0.85, 6.25);
    scene.add(tripodCamera.root);

    // =========================================================================
    // 9. InstancedMesh 5系統（場面の密度と立体感を高める繰り返し要素）
    // =========================================================================
    const dummy = new THREE.Object3D();

    // (A) 揺れるフェルト葉クラスタ 180個（木々の周りと上部アーチを彩る）
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.quadraticCurveTo(0.11, 0.08, 0.08, 0.24);
    leafShape.quadraticCurveTo(0, 0.32, -0.08, 0.24);
    leafShape.quadraticCurveTo(-0.11, 0.08, 0, 0);
    const singleLeafGeo = new THREE.ExtrudeGeometry(leafShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      curveSegments: 8
    });
    const instancedLeaves = new THREE.InstancedMesh(
      singleLeafGeo,
      mats.feltPropBushes,
      specCounts.INSTANCED_FELT_LEAVES
    );
    instancedLeaves.castShadow = true;
    const leafAnchors = [];
    for (let i = 0; i < specCounts.INSTANCED_FELT_LEAVES; i++) {
      const hostTree = i % specCounts.TOTAL_FOREST_TREE_KIDS;
      const ang = ((i * 137.5) * Math.PI) / 180;
      const rad = 0.34 + (i % 5) * 0.055;
      const h = 1.44 + (i % 7) * 0.075;
      leafAnchors.push({ hostTree: hostTree, ang: ang, rad: rad, h: h, phase: i * 0.63 });
    }
    scene.add(instancedLeaves);

    // (B) 舞台奥・袖レール上の書き割り茂み＆切り株 28個（木々の前進に連動して少しずつ前へ迫る）
    const bushGeo = new THREE.SphereGeometry(0.42, 24, 24);
    bushGeo.scale(1.25, 0.82, 0.72);
    const instancedBushes = new THREE.InstancedMesh(
      bushGeo,
      mats.feltPropBushes,
      specCounts.INSTANCED_PROP_BUSHES
    );
    instancedBushes.castShadow = true;
    instancedBushes.receiveShadow = true;
    const bushSeeds = [];
    for (let i = 0; i < specCounts.INSTANCED_PROP_BUSHES; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const bx = side * (1.2 + ((i * 41) % 38) * 0.11);
      const bz = -3.75 + (i % 7) * 0.48;
      const sc = 0.72 + (i % 4) * 0.20;
      bushSeeds.push({ x: bx, baseZ: bz, scale: sc, phase: i * 0.8 });
    }
    scene.add(instancedBushes);

    // (C) 客席の椅子36脚 ＆ 保護者シルエット36人（段階2・3で自分の子を動かそうと身を乗り出す！）
    const chairGeo = createRoundedBoxGeometry(0.62, 0.78, 0.52, 0.05, 3);
    const instancedChairs = new THREE.InstancedMesh(
      chairGeo,
      mats.audienceSeatUpholstery,
      specCounts.INSTANCED_AUDIENCE_PARENTS
    );
    const parentBodyGeo = new THREE.SphereGeometry(0.24, 24, 24);
    parentBodyGeo.scale(1.05, 1.45, 0.88);
    const instancedParents = new THREE.InstancedMesh(
      parentBodyGeo,
      mats.audienceParentSilhouette,
      specCounts.INSTANCED_AUDIENCE_PARENTS
    );
    // 他の保護者が舞台装置を突っつく木の差し棒（段階2・3でニョキッと伸びるコミカル演出）
    const poleGeo = new THREE.CylinderGeometry(0.018, 0.024, 2.2, 24);
    poleGeo.rotateX(Math.PI * 0.36);
    const instancedParentPoles = new THREE.InstancedMesh(
      poleGeo,
      mats.stageFloor,
      specCounts.INSTANCED_AUDIENCE_PARENTS
    );

    const seatCoords = [];
    let seatIdx = 0;
    for (let row = 0; row < 3; row++) {
      const cols = 12;
      for (let col = 0; col < cols; col++) {
        if (seatIdx >= specCounts.INSTANCED_AUDIENCE_PARENTS) break;
        // 中央通路と公式カメラ位置を避けて左右に配置
        const norm = (col / (cols - 1)) * 2 - 1;
        const sx = norm * 5.6 + (Math.abs(norm) < 0.16 ? (norm >= 0 ? 0.58 : -0.58) : 0);
        const sz = 6.35 + row * 1.32;
        const sy = -0.46 + row * 0.14;
        seatCoords.push({ x: sx, y: sy, z: sz, row: row, phase: seatIdx * 0.91 });

        dummy.position.set(sx, sy, sz);
        dummy.rotation.set(0, -sx * 0.05, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        instancedChairs.setMatrixAt(seatIdx, dummy.matrix);
        seatIdx++;
      }
    }
    instancedChairs.instanceMatrix.needsUpdate = true;
    scene.add(instancedChairs, instancedParents, instancedParentPoles);

    // (D) 舞台床のレール真鍮金具＆エプロン際フットライト 48個
    const casterBoltGeo = new THREE.CylinderGeometry(0.075, 0.095, 0.06, 24);
    const instancedCasters = new THREE.InstancedMesh(
      casterBoltGeo,
      mats.brushedBrass,
      specCounts.INSTANCED_STAGE_CASTERS
    );
    for (let i = 0; i < specCounts.INSTANCED_STAGE_CASTERS; i++) {
      if (i < 16) {
        // 最前列エプロンの真鍮フットライトカバー
        const fx = -5.2 + (i / 15) * 10.4;
        dummy.position.set(fx, 0.03, 3.82);
        dummy.scale.set(1.35, 1.2, 1.35);
      } else {
        // 舞台床のスライド溝ピン
        const lane = (i - 16) % 8;
        const step = Math.floor((i - 16) / 8);
        dummy.position.set(-4.2 + lane * 1.2, 0.012, -3.2 + step * 1.55);
        dummy.scale.set(0.75, 0.5, 0.75);
      }
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      instancedCasters.setMatrixAt(i, dummy.matrix);
    }
    instancedCasters.instanceMatrix.needsUpdate = true;
    scene.add(instancedCasters);

    // (E) 王子たちの独唱を表す立体音符 24個（裏へ送られても、森の隙間からでもぷかぷか浮かび上がる！）
    const noteGeo = new THREE.SphereGeometry(0.068, 24, 24);
    noteGeo.scale(1.25, 0.92, 0.85);
    const instancedNotes = new THREE.InstancedMesh(
      noteGeo,
      mats.musicNoteGold,
      specCounts.INSTANCED_MUSIC_NOTES
    );
    scene.add(instancedNotes);

    // 初期接触ガイド用の淡い光輪（最初の1タッチまで舞台装置が触れることを絵だけで伝える）
    const hintRingGeo = new THREE.TorusGeometry(0.42, 0.022, 24, 42);
    hintRingGeo.rotateX(Math.PI * 0.5);
    const hintRingMat = new THREE.MeshBasicMaterial({
      name: 'fx_touch_affordance_halo',
      color: matLib.PALETTE.ourFlowerCenter.hex,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const hintRing = new THREE.Mesh(hintRingGeo, hintRingMat);
    scene.add(hintRing);

    // 毎フレームの状態同期・アニメーション更新関数
    function syncSceneWithSimulation(sim, timeSec) {
      // 回転舞台
      turntableGroup.rotation.y = sim.turntable.angle;
      turntableGroup.rotation.z =
        sim.turntable.status === 'CASTER_JAMMED' ? 0.045 : 0.0;

      // 吊りバトンと滑車（過負荷警告の振動・破綻時の傾き）
      battenGroup.rotation.z =
        sim.batten.status === 'SNAPPED_TILT'
          ? -0.22
          : sim.batten.tiltAngle;
      battenGroup.position.y =
        sim.batten.status === 'SNAPPED_TILT' ? 5.62 : 6.25;
      for (let p = 0; p < pulleys.length; p++) {
        pulleys[p].rotation.z = sim.turntable.angle * 2.2 + sim.curtains.wingSlideOffset * 5.0;
      }

      // ベルベット幕（引き出し・閉幕・過負荷斜め落下）
      for (let c = 0; c < curtainPanels.length; c++) {
        const cp = curtainPanels[c];
        const side = cp.cfg.side;
        if (cp.cfg.isFront) {
          const closeShift = sim.curtains.closeRatio * 3.65 * -side;
          const slideShift = sim.curtains.wingSlideOffset * 0.58 * -side;
          cp.mesh.position.x = cp.cfg.baseX + closeShift + slideShift;
          cp.mesh.position.y = 3.05 - sim.curtains.dropAskewY * (c === 0 ? 1.0 : 0.55);
          cp.mesh.rotation.z =
            sim.curtains.status === 'DROPPED_ASKEW' ? side * -0.19 : 0;
        } else {
          const wingShift = sim.curtains.wingSlideOffset * 0.92 * -side;
          cp.mesh.position.x = cp.cfg.baseX + wingShift;
          cp.mesh.position.y = 3.05 - sim.curtains.dropAskewY * 0.35;
        }
      }

      // 木の役の子どもたち 12人
      let avgForestAdvance = 0;
      for (let i = 0; i < treeActors.length; i++) {
        const actor = treeActors[i];
        const st = sim.trees[i];
        actor.root.position.x = st.x;
        actor.root.position.z = st.z;

        const normAdv = (st.z - st.startZ) / (3.22 - st.startZ);
        avgForestAdvance += normAdv;

        const frozen = st.status === 'FROZEN_STARTLED';
        const excited =
          sim.terminalState === sim.STATES.ENDING_STAR_FOREST_GAP && st.isOurChild;
        const blockedJump =
          st.status === 'BLOCKED_SECOND_ROW' && st.isOurChild;

        const hop = frozen
          ? 0
          : blockedJump
          ? Math.abs(Math.sin(timeSec * 6.5)) * 0.16
          : excited
          ? Math.abs(Math.sin(timeSec * 5.2)) * 0.09
          : st.wobble * 0.05 * Math.abs(Math.sin(timeSec * 14 + i));

        actor.root.position.y = hop;
        actor.root.rotation.z = frozen
          ? (i % 2 === 0 ? 0.08 : -0.08)
          : Math.sin(timeSec * 2.1 + i * 0.9) * (0.03 + st.wobble * 0.09);
        actor.root.rotation.y = Math.sin(timeSec * 1.3 + i) * 0.08 - st.x * 0.05;

        // 小さな両手をパタパタ振る
        const waveAmp = excited ? 0.55 : st.isOurChild ? 0.34 : 0.20;
        actor.armPivots[0].rotation.z = Math.sin(timeSec * 4.4 + i) * waveAmp;
        actor.armPivots[1].rotation.z = -Math.sin(timeSec * 4.4 + i + 0.6) * waveAmp;

        if (actor.ourRing) {
          const pulse = 1.0 + Math.sin(timeSec * 3.6) * 0.08;
          actor.ourRing.scale.set(pulse, pulse, 1);
          actor.ourRing.visible = sim.terminalState === sim.STATES.PLAYING;
        }
        if (actor.flowerBadge) {
          actor.flowerBadge.rotation.z = Math.sin(timeSec * 2.4) * 0.12;
        }
      }
      avgForestAdvance /= treeActors.length;

      // フェルト葉クラスタ InstancedMesh (180個)
      for (let i = 0; i < specCounts.INSTANCED_FELT_LEAVES; i++) {
        const anc = leafAnchors[i];
        const host = treeActors[anc.hostTree].root;
        const breeze = Math.sin(timeSec * 2.8 + anc.phase) * 0.04;
        dummy.position.set(
          host.position.x + Math.cos(anc.ang) * anc.rad + breeze,
          host.position.y + anc.h,
          host.position.z + Math.sin(anc.ang) * anc.rad
        );
        dummy.rotation.set(
          0.35 + Math.sin(timeSec * 2.2 + anc.phase) * 0.18,
          anc.ang,
          Math.cos(timeSec * 1.9 + anc.phase) * 0.22
        );
        dummy.scale.set(1.15, 1.15, 1.15);
        dummy.updateMatrix();
        instancedLeaves.setMatrixAt(i, dummy.matrix);
      }
      instancedLeaves.instanceMatrix.needsUpdate = true;

      // 書き割り茂み InstancedMesh (28個：森の前進に合わせて一緒に前へ迫る)
      for (let i = 0; i < specCounts.INSTANCED_PROP_BUSHES; i++) {
        const b = bushSeeds[i];
        const zShift = avgForestAdvance * 2.45;
        dummy.position.set(
          b.x,
          0.26 * b.scale,
          THREE.MathUtils.clamp(b.baseZ + zShift, -3.9, 2.55)
        );
        dummy.rotation.set(0, Math.sin(timeSec * 1.2 + b.phase) * 0.05, 0);
        dummy.scale.set(b.scale, b.scale, b.scale);
        dummy.updateMatrix();
        instancedBushes.setMatrixAt(i, dummy.matrix);
      }
      instancedBushes.instanceMatrix.needsUpdate = true;

      // 独唱する王子たち 3人（裏へ送られても回転舞台の裏側に溜まり続け、最後は森の隙間から顔を出して歌う）
      const singingSources = [];
      for (let p = 0; p < princeActors.length; p++) {
        const actor = princeActors[p];
        const st = sim.princes[p];
        const visible = st.activeOnStage || st.status === 'SENT_BACKSTAGE' || st.status === 'PEEKING_THROUGH_GAP';
        actor.root.visible = visible;
        if (!visible) continue;

        actor.root.position.x = st.worldX;
        actor.root.position.z = st.worldZ;
        actor.root.position.y = st.status === 'SENT_BACKSTAGE' ? 0.055 : 0.055;

        // 隙間から歌う場面では前屈みにひょっこり木の隙間から顔を覗かせる！
        if (st.status === 'PEEKING_THROUGH_GAP') {
          actor.root.rotation.y = Math.sin(timeSec * 2.4) * 0.16;
          actor.upperBody.rotation.x = 0.24;
          actor.upperBody.rotation.z = Math.sin(timeSec * 3.1) * 0.14;
        } else if (st.status === 'BOWING_FINALE') {
          actor.root.rotation.y = 0;
          actor.upperBody.rotation.x = st.bowAmount * 0.72;
          actor.upperBody.rotation.z = 0;
        } else if (st.status === 'SENT_BACKSTAGE') {
          // 回転舞台の裏側でもまだ客席方向（または横）を向いて一生懸命歌い続けている
          actor.root.rotation.y = Math.sin(timeSec * 1.6 + p) * 0.35;
          actor.upperBody.rotation.x = 0;
          actor.upperBody.rotation.z = Math.sin(timeSec * 2.3 + p) * 0.06;
        } else {
          actor.root.rotation.y = -st.worldX * 0.16;
          actor.upperBody.rotation.x = 0;
          actor.upperBody.rotation.z = Math.sin(timeSec * 2.0 + p) * 0.04;
        }

        const isSinging =
          sim.terminalState !== sim.STATES.FAILURE_RIGGING_OVERLOAD &&
          st.status !== 'BOWING_FINALE';
        const mouthOpen = isSinging
          ? 0.55 + Math.abs(Math.sin(timeSec * 5.8 + st.singPhase)) * 0.85
          : 0.25;
        actor.mouth.scale.set(1.0, mouthOpen, 1.0);
        actor.arms[0].rotation.x = isSinging ? Math.sin(timeSec * 2.6 + p) * 0.25 : 0;
        actor.arms[1].rotation.x = isSinging ? -Math.sin(timeSec * 2.6 + p) * 0.25 : 0;

        if (isSinging) {
          singingSources.push(actor.root.position);
        }
      }

      // 歌声の立体音符 InstancedMesh (24個：歌っている王子たちの口元から常に湧き上がる)
      for (let n = 0; n < specCounts.INSTANCED_MUSIC_NOTES; n++) {
        if (singingSources.length === 0) {
          dummy.scale.set(0.0001, 0.0001, 0.0001);
          dummy.position.set(0, -10, 0);
        } else {
          const srcPos = singingSources[n % singingSources.length];
          const life = ((timeSec * 0.62 + n * 0.19) % 1.0);
          const spiral = timeSec * 2.4 + n * 1.7;
          dummy.position.set(
            srcPos.x + Math.cos(spiral) * (0.16 + life * 0.34),
            srcPos.y + 1.52 + life * 1.65,
            srcPos.z + Math.sin(spiral) * (0.14 + life * 0.22) + 0.15
          );
          const s = Math.sin(life * Math.PI) * 1.15;
          dummy.scale.set(s, s, s);
          dummy.rotation.set(0, spiral, 0.35);
        }
        dummy.updateMatrix();
        instancedNotes.setMatrixAt(n, dummy.matrix);
      }
      instancedNotes.instanceMatrix.needsUpdate = true;

      // 黒子先生（過負荷破綻時のみ登場して両腕の拍子木を振る）
      kurokoActor.root.visible = sim.kurokoTeacher.visible;
      if (sim.kurokoTeacher.visible) {
        kurokoActor.root.position.set(sim.kurokoTeacher.posX, 0.0, sim.kurokoTeacher.posZ);
        kurokoActor.root.rotation.y = 0.35;
        const wave = Math.sin(timeSec * 9.0) * 0.35;
        kurokoActor.arms[0].rotation.z = wave;
        kurokoActor.arms[1].rotation.z = -wave;
      }

      // 客席の保護者シルエット36人と介入差し棒（段階2・3で自分の子を映そうとガタガタ動き出す）
      for (let s = 0; s < seatCoords.length; s++) {
        const sc = seatCoords[s];
        const isIntervening = s < sim.rivalParents.activeCount && sim.terminalState === sim.STATES.PLAYING;
        const applauding = sim.terminalState === sim.STATES.FAILURE_SOLO_UNINTERRUPTED;
        const leanZ = isIntervening ? -0.24 - Math.abs(Math.sin(timeSec * 4.5 + sc.phase)) * 0.18 : 0;
        const standY = applauding ? 0.22 + Math.abs(Math.sin(timeSec * 7.0 + sc.phase)) * 0.07 : 0;

        dummy.position.set(sc.x, sc.y + 0.44 + standY, sc.z + leanZ);
        dummy.rotation.set(isIntervening ? -0.25 : 0, -sc.x * 0.06, Math.sin(timeSec * 2.5 + sc.phase) * 0.05);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        instancedParents.setMatrixAt(s, dummy.matrix);

        // 最前列の保護者が段階2・3でこっそり差し棒を伸ばす
        if (isIntervening && sc.row === 0) {
          const poke = Math.sin(timeSec * 5.2 + sc.phase) * 0.28;
          dummy.position.set(sc.x * 0.86, 0.18, 4.85 + poke);
          dummy.rotation.set(0.15, -sc.x * 0.08, 0);
          dummy.scale.set(1, 1, 1);
        } else {
          dummy.position.set(0, -10, 0);
          dummy.scale.set(0.001, 0.001, 0.001);
        }
        dummy.updateMatrix();
        instancedParentPoles.setMatrixAt(s, dummy.matrix);
      }
      instancedParents.instanceMatrix.needsUpdate = true;
      instancedParentPoles.instanceMatrix.needsUpdate = true;

      // 公式ビデオカメラの赤ランプ点滅と液晶フード開閉
      const rec = sim.officialCamera.recording;
      tripodCamera.tallyMat.emissiveIntensity = rec
        ? 1.1 + Math.sin(timeSec * 5.5) * 0.65
        : 0.02;
      tripodCamera.tallyMat.color.setHex(rec ? 0xff2b3d : 0x33151a);
      const targetHoodRot = sim.officialCamera.hoodOpen ? 0.0 : Math.PI * 0.88;
      tripodCamera.lcdPivot.rotation.y += (targetHoodRot - tripodCamera.lcdPivot.rotation.y) * 0.14;

      // 最初の1操作までの非言語タッチガイド光輪
      if (sim.totalInputImpulse < 0.02 && sim.terminalState === sim.STATES.PLAYING) {
        hintRing.visible = true;
        const cycle = Math.floor(timeSec * 0.75) % 3;
        if (cycle === 0) {
          hintRing.position.set(sim.trees[0].x, 0.16, sim.trees[0].z);
        } else if (cycle === 1) {
          hintRing.position.set(0, 0.12, 1.85);
        } else {
          hintRing.position.set(-4.1, 1.35, 2.72);
        }
        const hs = 0.88 + Math.sin(timeSec * 4.8) * 0.18;
        hintRing.scale.set(hs, hs, hs);
      } else {
        hintRing.visible = false;
      }

      // 水面小道具の微細な揺らぎ
      mats.stageBrookWaterProp.map.offset.x = Math.sin(timeSec * 0.4) * 0.04;
      mats.stageBrookWaterProp.bumpMap.offset.y = timeSec * 0.03;
    }

    return {
      interactables: interactables,
      turntableGroup: turntableGroup,
      battenGroup: battenGroup,
      treeActors: treeActors,
      princeActors: princeActors,
      kurokoActor: kurokoActor,
      tripodCamera: tripodCamera,
      syncSceneWithSimulation: syncSceneWithSimulation
    };
  }

  global.StageGeometryAndModels = {
    createRoundedBoxGeometry: createRoundedBoxGeometry,
    buildCompleteStageScene: buildCompleteStageScene
  };
})(window);
