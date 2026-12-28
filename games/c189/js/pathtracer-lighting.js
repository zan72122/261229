/* ============================================================================
 * pathtracer-lighting.js
 * C++パストレーサー法の光と材質の設計に基づく舞台照明・光だまり・床面反射・3方向多重影・接触AO影
 * (1) 3色スポットライト（暖色・寒色・色物）＋床ベイクグラデーションの加算合成光だまり
 * (2) 光沢ニス床に伸びる視線連動スペキュラ反射ストリーク
 * (3) 人物ごとの3方向光源ぶんの柔らかい多重影 ＋ 放射グラデーション接触影(AO)
 * (4) DirectionalLight shadow.mapSize = 2048 + PCFSoftShadowMap + PMREM RoomEnvironment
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

    // 講堂の奥行きフォグと空ホリゾント背景
    scene.fog = new THREE.FogExp2(PAL.auditoriumFog.hex, 0.021);

    // メインの舞台キーライト（DirectionalLight, shadow.mapSize = 2048, PCFSoftShadowMap）
    const keyDirLight = new THREE.DirectionalLight(0xfff1dc, 0.92);
    keyDirLight.position.set(-3.2, 10.5, 6.8);
    keyDirLight.castShadow = true;
    keyDirLight.shadow.mapSize.width = 2048;
    keyDirLight.shadow.mapSize.height = 2048;
    keyDirLight.shadow.camera.near = 1.5;
    keyDirLight.shadow.camera.far = 28.0;
    keyDirLight.shadow.camera.left = -7.5;
    keyDirLight.shadow.camera.right = 7.5;
    keyDirLight.shadow.camera.top = 7.5;
    keyDirLight.shadow.camera.bottom = -7.5;
    keyDirLight.shadow.bias = -0.0006;
    keyDirLight.shadow.radius = 2.5;
    scene.add(keyDirLight);

    // 柔らかな劇場アンビエント・ヘミスフィアバウンス（暗部を潰しすぎず飽和中間色を活かす）
    const hemiLight = new THREE.HemisphereLight(PAL.skyMid.hex, PAL.stageWoodDark.hex, 0.42);
    scene.add(hemiLight);

    // 過負荷破綻時に点灯する講堂の客電（通常は消灯）
    const houseLight = new THREE.DirectionalLight(0xfff5e4, 0.0);
    houseLight.position.set(0.5, 11.0, 9.0);
    scene.add(houseLight);

    // (1) 3色スポットライト（暖色・寒色・色物）
    const spotConfigs = [
      {
        id: 'warm',
        colorHex: PAL.spotWarm.hex,
        origin: new THREE.Vector3(-3.8, 6.45, 4.25),
        baseTarget: new THREE.Vector3(-0.42, 0.0, 1.05),
        radius: 2.85,
        intensity: 1.55
      },
      {
        id: 'cool',
        colorHex: PAL.spotCool.hex,
        origin: new THREE.Vector3(3.85, 6.45, 4.15),
        baseTarget: new THREE.Vector3(0.45, 0.0, 1.15),
        radius: 2.75,
        intensity: 1.42
      },
      {
        id: 'color',
        colorHex: PAL.spotColor.hex,
        origin: new THREE.Vector3(0.0, 6.65, -2.65),
        baseTarget: new THREE.Vector3(0.0, 0.0, 0.45),
        radius: 2.95,
        intensity: 1.32
      }
    ];

    const spotRigs = [];
    const poolPlaneGeo = new THREE.PlaneGeometry(1, 1);
    poolPlaneGeo.rotateX(-Math.PI / 2);

    const streakGeo = new THREE.PlaneGeometry(1, 1);
    streakGeo.rotateX(-Math.PI / 2);

    for (let i = 0; i < spotConfigs.length; i++) {
      const cfg = spotConfigs[i];

      // 実光源 SpotLight
      const light = new THREE.SpotLight(cfg.colorHex, cfg.intensity, 20.0, Math.PI / 5.2, 0.68, 1.35);
      light.position.copy(cfg.origin);
      const targetObj = new THREE.Object3D();
      targetObj.position.copy(cfg.baseTarget);
      scene.add(targetObj);
      light.target = targetObj;
      scene.add(light);

      // 床にベイクしたグラデーション光だまり（重なり部分は AdditiveBlending で物理加算されて明るくなる）
      const poolMat = new THREE.MeshBasicMaterial({
        name: 'fx_baked_spotlight_pool_' + cfg.id,
        map: texSets.spotlightPoolTex,
        color: cfg.colorHex,
        transparent: true,
        opacity: 0.56,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const poolMesh = new THREE.Mesh(poolPlaneGeo, poolMat);
      poolMesh.position.set(cfg.baseTarget.x, 0.012 + i * 0.001, cfg.baseTarget.z);
      poolMesh.scale.set(cfg.radius * 2, 1, cfg.radius * 2);
      poolMesh.renderOrder = 3;
      scene.add(poolMesh);

      // (2) 光沢床に手前（カメラ視線方向）へ伸びて見えるスペキュラ反射ストリーク
      const streakMat = new THREE.MeshBasicMaterial({
        name: 'fx_glossy_floor_reflection_' + cfg.id,
        map: texSets.spotlightPoolTex,
        color: cfg.colorHex,
        transparent: true,
        opacity: 0.30,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const streakMesh = new THREE.Mesh(streakGeo, streakMat);
      streakMesh.position.set(cfg.baseTarget.x, 0.016 + i * 0.001, cfg.baseTarget.z + 1.1);
      streakMesh.renderOrder = 4;
      scene.add(streakMesh);

      // 空気中の淡いボリューム光コーン
      const coneLen = cfg.origin.distanceTo(cfg.baseTarget);
      const coneGeo = new THREE.ConeGeometry(cfg.radius * 0.72, coneLen, 28, 1, true);
      coneGeo.translate(0, -coneLen * 0.5, 0);
      coneGeo.rotateX(-Math.PI / 2);
      const coneMat = new THREE.MeshBasicMaterial({
        name: 'fx_volumetric_beam_' + cfg.id,
        color: cfg.colorHex,
        transparent: true,
        opacity: 0.045,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const coneMesh = new THREE.Mesh(coneGeo, coneMat);
      coneMesh.position.copy(cfg.origin);
      coneMesh.lookAt(cfg.baseTarget);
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

    // (3) 人物の柔らかい多重影（3方向の光源ぶんの薄い影の重なり）＋ 接地部の放射接触影(AO)
    const characterShadowRecords = [];
    const shadowDiscGeo = new THREE.PlaneGeometry(1, 1);
    shadowDiscGeo.rotateX(-Math.PI / 2);

    const aoMatShared = new THREE.MeshBasicMaterial({
      name: 'fx_contact_ao_radial_shadow',
      map: texSets.contactShadowTex,
      color: 0x090612,
      transparent: true,
      opacity: 0.54,
      depthWrite: false
    });

    // 3光源それぞれの補色ニュアンスをわずかに帯びた薄いソフト影マテリアル
    const multiShadowMats = [
      new THREE.MeshBasicMaterial({
        name: 'fx_soft_multishadow_dir1',
        map: texSets.multiShadowTex,
        color: 0x0d1222,
        transparent: true,
        opacity: 0.21,
        depthWrite: false
      }),
      new THREE.MeshBasicMaterial({
        name: 'fx_soft_multishadow_dir2',
        map: texSets.multiShadowTex,
        color: 0x1e101c,
        transparent: true,
        opacity: 0.21,
        depthWrite: false
      }),
      new THREE.MeshBasicMaterial({
        name: 'fx_soft_multishadow_dir3',
        map: texSets.multiShadowTex,
        color: 0x121518,
        transparent: true,
        opacity: 0.19,
        depthWrite: false
      })
    ];

    // 任意の接地オブジェクトに接触AO影を追加するヘルパー
    function attachContactAOShadow(parentOrScene, radiusX, radiusZ, yOffset) {
      const m = new THREE.Mesh(shadowDiscGeo, aoMatShared);
      m.scale.set(radiusX * 2, 1, radiusZ * 2);
      m.position.y = yOffset !== undefined ? yOffset : 0.006;
      m.renderOrder = 1;
      parentOrScene.add(m);
      return m;
    }

    // 人物（木の役12人・王子3人・黒子先生1人）に接触AO影＋3方向多重影を登録
    function registerCharacterMultiShadow(rootObj, baseRadius, charHeight) {
      const aoMesh = new THREE.Mesh(shadowDiscGeo, aoMatShared);
      aoMesh.scale.set(baseRadius * 2.0, 1, baseRadius * 2.0);
      aoMesh.position.y = 0.006;
      aoMesh.renderOrder = 1;
      scene.add(aoMesh);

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
        lobes: lobes
      };
      characterShadowRecords.push(rec);
      return rec;
    }

    const tmpWorldPos = new THREE.Vector3();

    // 毎フレーム更新：スポット追従、床の視線連動スペキュラ伸び、3方向多重影の投影更新
    function update(sim, activeCamera, timeSec) {
      const lightsOn = sim.lightingState.spotlightsOn;
      const houseOn = sim.lightingState.houseLightsOn;
      const sparkle = sim.lightingState.finaleSparkle;

      keyDirLight.intensity = lightsOn ? 0.92 : 0.48;
      houseLight.intensity += ((houseOn ? 1.18 : 0.0) - houseLight.intensity) * 0.12;
      hemiLight.intensity = houseOn ? 0.85 : 0.42;

      // 現在スポットが狙う舞台上の注目位置（表の主役 または 最前列中央の森）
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

      for (let i = 0; i < spotRigs.length; i++) {
        const rig = spotRigs[i];
        const cfg = rig.cfg;
        const swayX = Math.sin(timeSec * (0.7 + i * 0.23) + i * 2.1) * (sparkle ? 0.65 : 0.22);
        const swayZ = Math.cos(timeSec * (0.55 + i * 0.19) + i * 1.4) * (sparkle ? 0.35 : 0.16);

        const goalX = cfg.baseTarget.x * 0.55 + focusX * 0.45 + swayX;
        const goalZ = cfg.baseTarget.z * 0.45 + focusZ * 0.55 + swayZ;
        rig.currentTarget.x += (goalX - rig.currentTarget.x) * 0.08;
        rig.currentTarget.z += (goalZ - rig.currentTarget.z) * 0.08;
        rig.targetObj.position.copy(rig.currentTarget);

        const onFactor = lightsOn ? 1.0 : 0.0;
        rig.light.intensity += (cfg.intensity * onFactor - rig.light.intensity) * 0.15;
        rig.poolMat.opacity = (sparkle ? 0.66 : 0.54) * onFactor;
        rig.coneMat.opacity = (sparkle ? 0.062 : 0.044) * onFactor;

        // 床の光だまり位置（舞台範囲内に収める）
        rig.poolMesh.position.x = rig.currentTarget.x;
        rig.poolMesh.position.z = rig.currentTarget.z;
        rig.coneMesh.lookAt(rig.currentTarget);

        // (2) カメラ視線との浅い角度（フレネル角）に応じて床面スペキュラ反射ストリークが手前へ伸びて動く
        const camDx = activeCamera.position.x - rig.currentTarget.x;
        const camDz = activeCamera.position.z - rig.currentTarget.z;
        const horizDist = Math.max(0.01, Math.sqrt(camDx * camDx + camDz * camDz));
        const viewElev = Math.atan2(Math.max(0.5, activeCamera.position.y), horizDist);
        // 視線が浅いほど床面反射が長く伸びる（異方性GGXローブ近似）
        const stretchFactor = THREE.MathUtils.clamp(2.35 - viewElev * 1.45, 1.15, 2.55);
        const dirX = camDx / horizDist;
        const dirZ = camDz / horizDist;
        const yaw = Math.atan2(dirX, dirZ);

        rig.streakMesh.position.x = rig.currentTarget.x + dirX * (0.85 * stretchFactor);
        rig.streakMesh.position.z = THREE.MathUtils.clamp(
          rig.currentTarget.z + dirZ * (0.85 * stretchFactor),
          -3.6,
          3.55
        );
        rig.streakMesh.rotation.set(0, yaw, 0);
        rig.streakMesh.scale.set(cfg.radius * 1.18, 1, cfg.radius * 1.85 * stretchFactor);
        rig.streakMat.opacity = (0.24 + (stretchFactor - 1.15) * 0.12) * onFactor;
      }

      // (3) 全キャラクターの接触AO影＋3方向多重影を更新
      for (let c = 0; c < characterShadowRecords.length; c++) {
        const rec = characterShadowRecords[c];
        const obj = rec.rootObj;
        const vis = obj.visible;
        rec.aoMesh.visible = vis;

        if (!vis) {
          for (let k = 0; k < 3; k++) rec.lobes[k].visible = false;
          continue;
        }

        obj.getWorldPosition(tmpWorldPos);
        const floorY = 0.007;
        rec.aoMesh.position.set(tmpWorldPos.x, floorY, tmpWorldPos.z);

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
            floorY + 0.001 * (k + 1),
            THREE.MathUtils.clamp(tmpWorldPos.z + offZ, -4.1, 3.65)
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
      attachContactAOShadow: attachContactAOShadow,
      registerCharacterMultiShadow: registerCharacterMultiShadow,
      update: update
    };
  }

  global.StagePathTracerLighting = {
    createTheatricalLightingSystem: createTheatricalLightingSystem
  };
})(window);
