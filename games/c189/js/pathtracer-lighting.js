/* ============================================================================
 * pathtracer-lighting.js
 * 斜め48°立体造形キーライト(2048)・引き締めた暗部ヘミスフィア環境光(0.14)・
 * 後列樹冠の輪郭を分離するバックリムスポット・小川水面を煌めかせるエプロンフットライト補助灯2基・
 * フレネル端減衰ボリュメトリック光束シェーダー・ダストモート96粒・2階層接触AO影
 * ============================================================================ */
(function (global) {
  'use strict';

  function createTheatricalLightingSystem(scene, renderer, matLib) {
    const PAL = matLib.PALETTE;
    const texSets = matLib.texSets;

    // PMREMGenerator + RoomEnvironment による物理ベース環境反射マップ
    const pmremGen = new THREE.PMREMGenerator(renderer);
    if (pmremGen.compileEquirectangularShader) {
      pmremGen.compileEquirectangularShader();
    }
    const roomEnv = new global.StagePaletteAndTextures.RoomEnvironment();
    const envRT = pmremGen.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;

    // 講堂の奥行きフォグ（舞台袖・客席後方を深く引き締める）
    scene.fog = new THREE.FogExp2(PAL.auditoriumFog.hex, 0.020);

    // メインの舞台キーライト（舞台上手前方・斜め約48°からの立体造形キーライト、輝度比3.5:1以上を確保）
    const keyDirLight = new THREE.DirectionalLight(0xfff1dc, 1.12);
    keyDirLight.position.set(-6.6, 9.6, 3.8);
    keyDirLight.castShadow = true;
    keyDirLight.shadow.mapSize.width = 2048;
    keyDirLight.shadow.mapSize.height = 2048;
    keyDirLight.shadow.camera.near = 2.0;
    keyDirLight.shadow.camera.far = 24.0;
    keyDirLight.shadow.camera.left = -6.8;
    keyDirLight.shadow.camera.right = 6.8;
    keyDirLight.shadow.camera.top = 6.0;
    keyDirLight.shadow.camera.bottom = -5.8;
    keyDirLight.shadow.bias = -0.00025;
    if ('normalBias' in keyDirLight.shadow) {
      keyDirLight.shadow.normalBias = 0.012;
    }
    keyDirLight.shadow.radius = 2.6;
    scene.add(keyDirLight);

    // 本物の劇場の暗がりを確保するためヘミスフィア環境光を 0.14・地面色 oklch(0.13, 0.022, 50) に引き締め
    const darkGroundHex = global.StagePaletteAndTextures.oklch(0.13, 0.022, 50).hex;
    const hemiLight = new THREE.HemisphereLight(PAL.skyMid.hex, darkGroundHex, 0.14);
    scene.add(hemiLight);

    // 舞台奥の遠景書き割り山並みとホリゾント幕下端をほんのり照らすロアーホリゾント灯
    const cycHorizonLight = new THREE.PointLight(PAL.skyHorizon.hex, 0.44, 14.0, 1.8);
    cycHorizonLight.position.set(0.0, 0.65, -5.65);
    scene.add(cycHorizonLight);

    // 舞台手前右の小川水面と最前列エプロンに温かい照り返し・水面スペキュラハイライトを与えるフットライト補助灯2基
    const footlightFillR = new THREE.PointLight(0xffcf86, 0.34, 4.6, 1.8);
    footlightFillR.position.set(2.6, 0.38, 3.82);
    scene.add(footlightFillR);

    const footlightFillL = new THREE.PointLight(0xffcf86, 0.34, 4.6, 1.8);
    footlightFillL.position.set(-1.8, 0.35, 3.82);
    scene.add(footlightFillL);

    // 過負荷破綻時に点灯する講堂の客電（通常は消灯）
    const houseLight = new THREE.DirectionalLight(0xfff5e4, 0.0);
    houseLight.position.set(0.5, 11.0, 9.0);
    scene.add(houseLight);

    // 3色スポットライト（暖色フロント＝実シャドウ1024有効・寒色フロント・後列樹冠輪郭を立たせる色物バックリム）
    const spotConfigs = [
      {
        id: 'warm',
        colorHex: PAL.spotWarm.hex,
        origin: new THREE.Vector3(-3.8, 6.45, 4.25),
        baseTarget: new THREE.Vector3(-0.42, 0.0, 1.05),
        radius: 2.85,
        intensity: 1.65,
        castShadow: true
      },
      {
        id: 'cool',
        colorHex: PAL.spotCool.hex,
        origin: new THREE.Vector3(3.85, 6.45, 4.15),
        baseTarget: new THREE.Vector3(0.45, 0.0, 1.15),
        radius: 2.75,
        intensity: 1.48,
        castShadow: false
      },
      {
        id: 'color',
        colorHex: PAL.spotColor.hex,
        origin: new THREE.Vector3(0.35, 6.85, -3.85),
        baseTarget: new THREE.Vector3(0.0, 0.45, -0.65),
        radius: 3.35,
        intensity: 1.52,
        castShadow: false
      }
    ];

    const spotRigs = [];
    const poolPlaneGeo = new THREE.PlaneGeometry(1, 1);
    poolPlaneGeo.rotateX(-Math.PI / 2);

    const streakGeo = new THREE.PlaneGeometry(1, 1);
    streakGeo.rotateX(-Math.PI / 2);

    const beamVertShader = [
      'varying vec3 vViewNormal;',
      'varying vec3 vViewPosition;',
      'varying float vGrad;',
      'varying float vAngle;',
      'void main() {',
      '  vGrad = 1.0 - uv.y;',
      '  vAngle = uv.x * 6.2831853;',
      '  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);',
      '  vViewPosition = -mvPos.xyz;',
      '  vViewNormal = normalize(normalMatrix * normal);',
      '  gl_Position = projectionMatrix * mvPos;',
      '}'
    ].join('\n');

    const beamFragShader = [
      'uniform vec3 uColor;',
      'uniform float uOpacity;',
      'uniform float uTime;',
      'varying vec3 vViewNormal;',
      'varying vec3 vViewPosition;',
      'varying float vGrad;',
      'varying float vAngle;',
      'void main() {',
      '  float rim = pow(clamp(abs(dot(normalize(vViewNormal), normalize(vViewPosition))), 0.0, 1.0), 2.35);',
      '  float topFade = smoothstep(0.0, 0.10, vGrad);',
      '  float bottomFade = smoothstep(1.0, 0.76, vGrad);',
      '  float distFalloff = mix(1.15, 0.56, vGrad);',
      '  float wisp = 1.0 + 0.12 * sin(vAngle * 5.0 + uTime * 0.48 - vGrad * 3.8) * cos(vAngle * 3.0 - uTime * 0.31);',
      '  float alpha = clamp(uOpacity * rim * topFade * bottomFade * distFalloff * wisp, 0.0, 1.0);',
      '  gl_FragColor = vec4(uColor, alpha);',
      '}'
    ].join('\n');

    for (let i = 0; i < spotConfigs.length; i++) {
      const cfg = spotConfigs[i];

      const light = new THREE.SpotLight(cfg.colorHex, cfg.intensity, 22.0, Math.PI / 4.8, 0.72, 1.32);
      light.position.copy(cfg.origin);
      if (cfg.castShadow) {
        light.castShadow = true;
        light.shadow.mapSize.width = 1024;
        light.shadow.mapSize.height = 1024;
        light.shadow.camera.near = 1.4;
        light.shadow.camera.far = 18.0;
        light.shadow.bias = -0.0003;
        if ('normalBias' in light.shadow) {
          light.shadow.normalBias = 0.012;
        }
        light.shadow.radius = 2.4;
      }

      const targetObj = new THREE.Object3D();
      targetObj.position.copy(cfg.baseTarget);
      scene.add(targetObj);
      light.target = targetObj;
      scene.add(light);

      // 床の光だまり（回転舞台上面 y=0.004m・見切りリング y=0.007m より確実に上の y=0.014m+）
      const poolMat = new THREE.MeshBasicMaterial({
        name: 'fx_baked_spotlight_pool_' + cfg.id,
        map: texSets.spotlightPoolTex,
        color: cfg.colorHex,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      });
      const poolMesh = new THREE.Mesh(poolPlaneGeo, poolMat);
      poolMesh.position.set(cfg.baseTarget.x, 0.014 + i * 0.001, cfg.baseTarget.z);
      poolMesh.scale.set(cfg.radius * 2.15, 1, cfg.radius * 2.15);
      poolMesh.renderOrder = 3;
      scene.add(poolMesh);

      // 半艶ニス床の視線連動スペキュラ反射ストリーク（y=0.018m+, opacity ~0.15）
      const streakMat = new THREE.MeshBasicMaterial({
        name: 'fx_glossy_floor_reflection_' + cfg.id,
        map: texSets.spotlightPoolTex,
        color: cfg.colorHex,
        transparent: true,
        opacity: 0.15,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const streakMesh = new THREE.Mesh(streakGeo, streakMat);
      streakMesh.position.set(cfg.baseTarget.x, 0.018 + i * 0.001, cfg.baseTarget.z + 1.1);
      streakMesh.renderOrder = 4;
      scene.add(streakMesh);

      // ソフトエッジ・ボリュメトリック光束（レンズ口径 0.18m → 床側 radius*0.88, 48x24分割, FrontSide ShaderMaterial）
      const floorTarget = new THREE.Vector3(cfg.baseTarget.x, 0.0, cfg.baseTarget.z);
      const coneLen = cfg.origin.distanceTo(floorTarget);
      const coneGeo = new THREE.CylinderGeometry(0.18, cfg.radius * 0.88, coneLen, 48, 24, true);
      coneGeo.translate(0, -coneLen * 0.5, 0);
      coneGeo.rotateX(-Math.PI / 2);

      const coneMat = new THREE.ShaderMaterial({
        name: 'fx_volumetric_beam_' + cfg.id,
        uniforms: {
          uColor: { value: new THREE.Color(cfg.colorHex) },
          uOpacity: { value: 0.065 },
          uTime: { value: 0.0 }
        },
        vertexShader: beamVertShader,
        fragmentShader: beamFragShader,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.FrontSide,
        depthWrite: false
      });

      const coneMesh = new THREE.Mesh(coneGeo, coneMat);
      coneMesh.position.copy(cfg.origin);
      coneMesh.lookAt(floorTarget);
      coneMesh.renderOrder = 8;
      scene.add(coneMesh);

      spotRigs.push({
        cfg: cfg,
        light: light,
        targetObj: targetObj,
        poolMesh: poolMesh,
        poolMat: poolMat,
        streakMesh: streakMesh,
        streakMat: streakMat,
        coneMesh: coneMesh,
        coneMat: coneMat,
        currentTarget: cfg.baseTarget.clone()
      });
    }

    // 3本のスポットライト光束内をゆっくり漂う劇場の微細な埃（ダストモート）パーティクル 96粒
    const DUST_COUNT = 96;
    const dustPositions = new Float32Array(DUST_COUNT * 3);
    const dustColors = new Float32Array(DUST_COUNT * 3);
    const dustSeeds = [];
    const tmpCol = new THREE.Color();

    for (let d = 0; d < DUST_COUNT; d++) {
      const rigIdx = d % 3;
      tmpCol.setHex(spotConfigs[rigIdx].colorHex).lerp(new THREE.Color(0xfff6e5), 0.45);
      dustColors[d * 3] = tmpCol.r;
      dustColors[d * 3 + 1] = tmpCol.g;
      dustColors[d * 3 + 2] = tmpCol.b;
      dustSeeds.push({
        rigIdx: rigIdx,
        tBase: 0.14 + ((d * 29) % 73) / 100.0, // 灯体〜床の途中 0.14..0.87
        ang: ((d * 137.5) * Math.PI) / 180.0,
        radFrac: 0.12 + ((d * 19) % 68) / 100.0,
        speed: 0.032 + (d % 7) * 0.008,
        phase: d * 0.77
      });
    }

    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    dustGeo.setAttribute('color', new THREE.BufferAttribute(dustColors, 3));
    const dustMat = new THREE.PointsMaterial({
      name: 'fx_spotlight_dust_motes',
      map: texSets.dustMoteTex,
      size: 0.075,
      vertexColors: true,
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    dustPoints.frustumCulled = false;
    dustPoints.renderOrder = 9;
    scene.add(dustPoints);

    // 接触AO影（y = 0.008m, renderOrder = 1, polygonOffset有効）＋ 3方向ソフト多重影（y = 0.010m + k*0.0008m）
    const characterShadowRecords = [];
    const shadowDiscGeo = new THREE.PlaneGeometry(1, 1);
    shadowDiscGeo.rotateX(-Math.PI / 2);

    const aoMatShared = new THREE.MeshBasicMaterial({
      name: 'fx_contact_ao_radial_shadow',
      map: texSets.contactShadowTex,
      color: 0x070510,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });

    const aoRectMatShared = new THREE.MeshBasicMaterial({
      name: 'fx_contact_ao_dolly_rect_shadow',
      map: texSets.rectShadowTex,
      color: 0x070510,
      transparent: true,
      opacity: 0.64,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });

    const aoBootTightMat = new THREE.MeshBasicMaterial({
      name: 'fx_contact_ao_tight_foot_shadow',
      map: texSets.contactShadowTex,
      color: 0x05030c,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });

    const multiShadowMats = [
      new THREE.MeshBasicMaterial({
        name: 'fx_soft_multishadow_dir1',
        map: texSets.multiShadowTex,
        color: 0x0c1020,
        transparent: true,
        opacity: 0.20,
        depthWrite: false
      }),
      new THREE.MeshBasicMaterial({
        name: 'fx_soft_multishadow_dir2',
        map: texSets.multiShadowTex,
        color: 0x1a0e18,
        transparent: true,
        opacity: 0.20,
        depthWrite: false
      }),
      new THREE.MeshBasicMaterial({
        name: 'fx_soft_multishadow_dir3',
        map: texSets.multiShadowTex,
        color: 0x101316,
        transparent: true,
        opacity: 0.18,
        depthWrite: false
      })
    ];

    // 任意の接地オブジェクト（台車上面の幹根元AO・書き割り底面・小川・幕裾）に接触AO影を追加
    function attachContactAOShadow(parentOrScene, radiusX, radiusZ, yOffset, customOpacity, useRect) {
      let mat = useRect ? aoRectMatShared : aoMatShared;
      if (typeof customOpacity === 'number') {
        mat = mat.clone();
        mat.opacity = customOpacity;
      }
      const m = new THREE.Mesh(shadowDiscGeo, mat);
      m.scale.set(radiusX * 2, 1, radiusZ * 2);
      m.position.y = yOffset !== undefined ? yOffset : 0.008;
      m.renderOrder = 1;
      parentOrScene.add(m);
      return m;
    }

    // 人物（木の役12人：角丸台車AO、王子3人：ベースAO＋左右ブーツ濃AO、黒子先生）に接触AO＋3方向多重影を登録
    function registerCharacterMultiShadow(rootObj, baseRadius, charHeight, opts) {
      const options = opts || {};
      const isDollyRect = !!options.isDollyRect;
      const hasDualFeet = !!options.hasDualFeet;

      let baseAoMat = isDollyRect ? aoRectMatShared : aoMatShared;
      if (typeof options.aoOpacity === 'number') {
        baseAoMat = baseAoMat.clone();
        baseAoMat.opacity = options.aoOpacity;
      }

      const aoMesh = new THREE.Mesh(shadowDiscGeo, baseAoMat);
      const sx = options.sizeX || baseRadius * 2.0;
      const sz = options.sizeZ || baseRadius * 2.0;
      aoMesh.scale.set(sx, 1, sz);
      aoMesh.position.y = 0.008;
      aoMesh.renderOrder = 1;
      scene.add(aoMesh);

      const footMeshes = [];
      if (hasDualFeet) {
        for (let f = -1; f <= 1; f += 2) {
          const fm = new THREE.Mesh(shadowDiscGeo, aoBootTightMat);
          fm.scale.set(0.26, 1, 0.28);
          fm.position.y = 0.0085;
          fm.renderOrder = 1;
          scene.add(fm);
          footMeshes.push({ mesh: fm, side: f });
        }
      }

      const lobes = [];
      for (let k = 0; k < 3; k++) {
        const lobe = new THREE.Mesh(shadowDiscGeo, multiShadowMats[k]);
        lobe.renderOrder = 2;
        scene.add(lobe);
        lobes.push(lobe);
      }

      const rec = {
        rootObj: rootObj,
        baseRadius: baseRadius,
        charHeight: charHeight || 1.6,
        aoMesh: aoMesh,
        footMeshes: footMeshes,
        lobes: lobes
      };
      characterShadowRecords.push(rec);
      return rec;
    }

    const tmpWorldPos = new THREE.Vector3();
    const tmpWorldQuat = new THREE.Quaternion();
    const tmpFootOffset = new THREE.Vector3();
    const tmpBeamFloor = new THREE.Vector3();

    function update(sim, activeCamera, timeSec) {
      const lightsOn = sim.lightingState.spotlightsOn;
      const houseOn = sim.lightingState.houseLightsOn;
      const sparkle = sim.lightingState.finaleSparkle;

      keyDirLight.intensity = lightsOn ? 1.12 : 0.44;
      houseLight.intensity += ((houseOn ? 1.22 : 0.0) - houseLight.intensity) * 0.12;
      hemiLight.intensity = houseOn ? 0.80 : 0.14;
      cycHorizonLight.intensity = lightsOn ? 0.46 : 0.18;
      footlightFillR.intensity = lightsOn ? 0.34 : 0.0;
      footlightFillL.intensity = lightsOn ? 0.34 : 0.0;

      const activePrince = sim.princes[Math.min(sim.stage - 1, sim.princes.length - 1)];
      let focusX = activePrince ? activePrince.worldX * 0.55 : 0;
      let focusZ = activePrince ? Math.max(-0.3, activePrince.worldZ * 0.65) : 1.2;
      if (sim.terminalState === sim.STATES.ENDING_STAR_FOREST_GAP) {
        focusX = sim.trees[0].x * 0.6;
        focusZ = 2.65;
      } else if (sim.terminalState === sim.STATES.ENDING_CROWDED_RIVAL_FOREST) {
        focusX = 0.0;
        focusZ = 2.55;
      }

      const onFactor = lightsOn ? 1.0 : 0.0;

      for (let i = 0; i < spotRigs.length; i++) {
        const rig = spotRigs[i];
        const cfg = rig.cfg;
        const swayX = Math.sin(timeSec * (0.7 + i * 0.23) + i * 2.1) * (sparkle ? 0.65 : 0.22);
        const swayZ = Math.cos(timeSec * (0.55 + i * 0.19) + i * 1.4) * (sparkle ? 0.35 : 0.16);

        // バックリム光(i===2)は後列〜中列の樹冠もカバーし続けるようベース比重を高めに保つ
        const baseWeightZ = i === 2 ? 0.72 : 0.45;
        const goalX = cfg.baseTarget.x * 0.55 + focusX * 0.45 + swayX;
        const goalZ = cfg.baseTarget.z * baseWeightZ + focusZ * (1.0 - baseWeightZ) + swayZ;
        rig.currentTarget.x += (goalX - rig.currentTarget.x) * 0.08;
        rig.currentTarget.y = cfg.baseTarget.y;
        rig.currentTarget.z += (goalZ - rig.currentTarget.z) * 0.08;
        rig.targetObj.position.copy(rig.currentTarget);

        rig.light.intensity += (cfg.intensity * onFactor - rig.light.intensity) * 0.15;
        rig.poolMat.opacity = (sparkle ? 0.54 : 0.42) * onFactor;
        rig.coneMat.uniforms.uOpacity.value = (sparkle ? 0.090 : 0.065) * onFactor;
        rig.coneMat.uniforms.uTime.value = timeSec;

        rig.poolMesh.position.x = rig.currentTarget.x;
        rig.poolMesh.position.z = rig.currentTarget.z;
        tmpBeamFloor.set(rig.currentTarget.x, 0.0, rig.currentTarget.z);
        rig.coneMesh.lookAt(tmpBeamFloor);

        // 視線フレネル角に応じた半艶ニス床スペキュラ反射ストリーク（opacity ~0.15）
        const camDx = activeCamera.position.x - rig.currentTarget.x;
        const camDz = activeCamera.position.z - rig.currentTarget.z;
        const horizDist = Math.max(0.01, Math.sqrt(camDx * camDx + camDz * camDz));
        const viewElev = Math.atan2(Math.max(0.5, activeCamera.position.y), horizDist);
        const stretchFactor = THREE.MathUtils.clamp(2.25 - viewElev * 1.40, 1.12, 2.40);
        const dirX = camDx / horizDist;
        const dirZ = camDz / horizDist;
        const yaw = Math.atan2(dirX, dirZ);

        rig.streakMesh.position.x = rig.currentTarget.x + dirX * (0.82 * stretchFactor);
        rig.streakMesh.position.z = THREE.MathUtils.clamp(
          rig.currentTarget.z + dirZ * (0.82 * stretchFactor),
          -3.6,
          3.55
        );
        rig.streakMesh.rotation.set(0, yaw, 0);
        rig.streakMesh.scale.set(cfg.radius * 1.12, 1, cfg.radius * 1.75 * stretchFactor);
        rig.streakMat.opacity = (0.12 + (stretchFactor - 1.12) * 0.045) * onFactor;
      }

      // ダストモート96粒の位置を3本のスポットライト光束内でゆっくり浮遊更新
      dustPoints.visible = lightsOn;
      if (lightsOn) {
        dustMat.opacity = sparkle ? 0.62 : 0.44;
        const posArr = dustGeo.attributes.position.array;
        for (let d = 0; d < DUST_COUNT; d++) {
          const sd = dustSeeds[d];
          const rig = spotRigs[sd.rigIdx];
          const tBeam = ((sd.tBase - timeSec * sd.speed) % 0.78 + 0.78) % 0.78 + 0.12; // 0.12..0.90
          const bx = THREE.MathUtils.lerp(rig.cfg.origin.x, rig.currentTarget.x, tBeam);
          const by = THREE.MathUtils.lerp(rig.cfg.origin.y, 0.18, tBeam);
          const bz = THREE.MathUtils.lerp(rig.cfg.origin.z, rig.currentTarget.z, tBeam);
          const coneR = THREE.MathUtils.lerp(0.18, rig.cfg.radius * 0.72, tBeam) * sd.radFrac;
          const swirlAng = sd.ang + timeSec * 0.28 + Math.sin(timeSec * 0.7 + sd.phase) * 0.35;

          posArr[d * 3] = bx + Math.cos(swirlAng) * coneR;
          posArr[d * 3 + 1] = by + Math.sin(timeSec * 0.9 + sd.phase) * 0.08;
          posArr[d * 3 + 2] = bz + Math.sin(swirlAng) * coneR;
        }
        dustGeo.attributes.position.needsUpdate = true;
      }

      // 全キャラクターの接触AO影（y=0.008m）＋ブーツ直下濃AO＋3方向ソフト多重影（y=0.010m+）を更新
      for (let c = 0; c < characterShadowRecords.length; c++) {
        const rec = characterShadowRecords[c];
        const obj = rec.rootObj;
        const vis = obj.visible;
        rec.aoMesh.visible = vis;

        if (!vis) {
          for (let f = 0; f < rec.footMeshes.length; f++) rec.footMeshes[f].mesh.visible = false;
          for (let k = 0; k < 3; k++) rec.lobes[k].visible = false;
          continue;
        }

        obj.getWorldPosition(tmpWorldPos);
        obj.getWorldQuaternion(tmpWorldQuat);
        const floorY = 0.008;
        rec.aoMesh.position.set(tmpWorldPos.x, floorY, tmpWorldPos.z);

        for (let f = 0; f < rec.footMeshes.length; f++) {
          const fm = rec.footMeshes[f];
          fm.mesh.visible = true;
          tmpFootOffset.set(fm.side * 0.124, 0, 0.025).applyQuaternion(tmpWorldQuat);
          fm.mesh.position.set(
            tmpWorldPos.x + tmpFootOffset.x,
            floorY + 0.0005,
            tmpWorldPos.z + tmpFootOffset.z
          );
        }

        for (let k = 0; k < 3; k++) {
          const lobe = rec.lobes[k];
          lobe.visible = vis && lightsOn;
          if (!lightsOn) continue;

          const src = spotRigs[k].cfg.origin;
          const vx = tmpWorldPos.x - src.x;
          const vz = tmpWorldPos.z - src.z;
          const vy = Math.max(2.2, src.y - tmpWorldPos.y);
          const projScale = (rec.charHeight * 0.42) / vy;
          const offX = vx * projScale;
          const offZ = vz * projScale;
          const offLen = Math.sqrt(offX * offX + offZ * offZ);
          const ang = Math.atan2(offX, offZ);

          lobe.position.set(
            THREE.MathUtils.clamp(tmpWorldPos.x + offX, -5.6, 5.6),
            0.010 + 0.0008 * k,
            THREE.MathUtils.clamp(tmpWorldPos.z + offZ, -4.15, 3.68)
          );
          lobe.rotation.set(0, ang, 0);
          lobe.scale.set(
            rec.baseRadius * 2.15,
            1,
            rec.baseRadius * (2.25 + offLen * 1.45)
          );
        }
      }
    }

    return {
      keyDirLight: keyDirLight,
      spotRigs: spotRigs,
      aoMatShared: aoMatShared,
      attachContactAOShadow: attachContactAOShadow,
      registerCharacterMultiShadow: registerCharacterMultiShadow,
      update: update
    };
  }

  global.StagePathTracerLighting = {
    createTheatricalLightingSystem: createTheatricalLightingSystem
  };
})(window);
