/* ============================================================================
 * main.js
 * Three.js 真の3D透視投影レンダラー（ACESFilmicToneMapping, 露出1.08, PCFSoftShadowMap 2048）
 * 客席からのリーチ視差＆自由オービットによる動的遠近変化・公式ビデオカメラライブPiP描画・
 * タップ＆ドラッグ操作入力の連続評価
 * ============================================================================ */
(function () {
  'use strict';

  function bootStageGame() {
    const canvas = document.getElementById('webgl-canvas');
    const pipBezel = document.getElementById('pip-bezel');
    const pipViewport = document.getElementById('pip-viewport');
    const pipShutter = document.getElementById('pip-shutter');
    const tallyDot = document.getElementById('tally-dot');
    const btnMute = document.getElementById('btn-mute');
    const btnReplay = document.getElementById('btn-replay');
    const iconSoundOn = document.getElementById('icon-sound-on');
    const iconSoundOff = document.getElementById('icon-sound-off');

    const petals = [
      document.getElementById('petal-0'),
      document.getElementById('petal-1'),
      document.getElementById('petal-2'),
      document.getElementById('petal-3'),
      document.getElementById('petal-4')
    ];
    const stageGems = [
      document.getElementById('gem-1'),
      document.getElementById('gem-2'),
      document.getElementById('gem-3')
    ];

    // WebGLRenderer セットアップ（ACESFilmicToneMapping, 露出1.08, PCFSoftShadowMap）
    const renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    if ('outputColorSpace' in renderer) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    } else if ('outputEncoding' in renderer) {
      renderer.outputEncoding = THREE.sRGBEncoding;
    }
    renderer.autoClear = false;

    const scene = new THREE.Scene();

    // 1. 親の客席視点メイン透視投影カメラ（操作に応じて身を乗り出すリーチ視差＋客席オービットで遠近が実変化）
    const mainCamera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.15,
      90
    );

    // 2. 客席最前列の三脚に据えられた公式記録ビデオカメラの実3Dレンズ透視投影カメラ
    const officialVideoCamera = new THREE.PerspectiveCamera(32, 16 / 10, 0.25, 65);
    officialVideoCamera.position.set(0.0, 1.02, 5.58);
    officialVideoCamera.lookAt(0.0, 1.18, 0.55);

    // プロシージャルテクスチャ8種＆全マテリアル生成
    const matLib = window.StagePaletteAndTextures.createProceduralMaterialLibrary();
    scene.background = new THREE.Color(matLib.PALETTE.auditoriumFog.hex);

    // パストレーサー法の光と多重影システム
    const lightingSys = window.StagePathTracerLighting.createTheatricalLightingSystem(
      scene,
      renderer,
      matLib
    );

    // 状態エンジン＆3D舞台モデル群
    const sim = new window.StageStateEngine.GameSimulation();
    const stageModels = window.StageGeometryAndModels.buildCompleteStageScene(
      scene,
      matLib,
      lightingSys,
      sim.SPEC
    );
    const audioCtrl = window.StageAudio.createStageAudioController();

    // カメラの動的3D視点パラメータ（固定カメラ禁止：ドラッグでのリーチ傾き＋客席オービット回転）
    const camRig = {
      azimuth: 0.08,         // 左右角度 (-0.72 .. +0.72 rad)
      elevation: 0.30,       // 仰角 (0.14 .. 0.62 rad)
      distance: 12.2,        // 舞台中心からの距離 (9.4 .. 15.6 m)
      reachX: 0.0,           // 舞台装置に手を伸ばした時の3D横リーチ視差
      reachY: 0.0,           // 前のめり上下視差
      reachZ: 0.0,           // 舞台へ身を乗り出す前後ズーム視差
      targetReachX: 0.0,
      targetReachY: 0.0,
      targetReachZ: 0.0,
      lookTarget: new THREE.Vector3(0, 1.25, 0.35)
    };

    function updateMainCameraTransform(timeSec) {
      camRig.reachX += (camRig.targetReachX - camRig.reachX) * 0.14;
      camRig.reachY += (camRig.targetReachY - camRig.reachY) * 0.14;
      camRig.reachZ += (camRig.targetReachZ - camRig.reachZ) * 0.14;

      const breathY = Math.sin(timeSec * 1.35) * 0.035;
      const effDist = camRig.distance + camRig.reachZ;
      const cosE = Math.cos(camRig.elevation);
      const cx = Math.sin(camRig.azimuth) * cosE * effDist + camRig.reachX;
      const cy = Math.sin(camRig.elevation) * effDist + 0.65 + camRig.reachY + breathY;
      const cz = Math.cos(camRig.azimuth) * cosE * effDist;

      mainCamera.position.set(cx, Math.max(0.85, cy), cz);
      camRig.lookTarget.set(camRig.reachX * 0.28, 1.24 + camRig.reachY * 0.18, 0.35);
      mainCamera.lookAt(camRig.lookTarget);

      // 公式ビデオカメラもわずかに主役・最前列の我が子を追う自然なパン
      const focusX = sim.trees[0].x * 0.22;
      officialVideoCamera.lookAt(focusX, 1.18, 1.05);
    }

    // =========================================================================
    // タップ＆ドラッグ操作と3Dレイキャスト（寛容な当たり判定＋連続入力値評価）
    // =========================================================================
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const stagePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.8);
    const planeHit = new THREE.Vector3();

    const pointerState = {
      active: false,
      pointerId: null,
      mode: 'none', // 'mechanism' | 'orbit'
      targetKind: 'none',
      targetTreeId: 0,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      lastTimeMs: 0,
      movedDistPx: 0
    };

    function getNdcFromEvent(ev) {
      const rect = canvas.getBoundingClientRect();
      const nx = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = -((ev.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      pointerNdc.set(nx, ny);
      return rect;
    }

    // 厳密なメッシュ交差に加え、舞台上の近傍なら最寄りの装置を拾う寛容なピッキング
    function pickStageTarget() {
      raycaster.setFromCamera(pointerNdc, mainCamera);
      const hits = raycaster.intersectObjects(stageModels.interactables, false);
      if (hits.length > 0) {
        const ud = hits[0].object.userData || {};
        return {
          kind: ud.interactKind || 'turntable',
          treeId: typeof ud.treeId === 'number' ? ud.treeId : 0
        };
      }

      // 舞台上の床面付近を触った場合も最寄りの木・幕・回転舞台を寛容にアシスト選択
      if (raycaster.ray.intersectPlane(stagePlane, planeHit)) {
        if (Math.abs(planeHit.x) <= 5.5 && planeHit.z >= -4.0 && planeHit.z <= 4.1) {
          let bestTreeId = -1;
          let bestDist = 1.15;
          for (let i = 0; i < sim.trees.length; i++) {
            const tr = sim.trees[i];
            const d = Math.hypot(planeHit.x - tr.x, planeHit.z - tr.z);
            if (d < bestDist) {
              bestDist = d;
              bestTreeId = i;
            }
          }
          if (bestTreeId !== -1) {
            return { kind: 'tree', treeId: bestTreeId };
          }
          if (Math.abs(planeHit.x) > 3.65) {
            return { kind: 'curtain', treeId: 0 };
          }
          return { kind: 'turntable', treeId: 0 };
        }
      }
      return null;
    }

    let lastStageObserved = sim.stage;
    let lastTerminalObserved = sim.terminalState;

    function checkAndFireStateAudioCues() {
      if (sim.stage !== lastStageObserved) {
        lastStageObserved = sim.stage;
        audioCtrl.playEventCue('STAGE_UP');
      }
      if (sim.terminalState !== lastTerminalObserved) {
        lastTerminalObserved = sim.terminalState;
        if (sim.terminalState === sim.STATES.ENDING_STAR_FOREST_GAP) {
          audioCtrl.playEventCue('STAR_ENDING');
        } else if (sim.terminalState === sim.STATES.ENDING_CROWDED_RIVAL_FOREST) {
          audioCtrl.playEventCue('CROWD_ENDING');
        } else if (sim.terminalState === sim.STATES.FAILURE_RIGGING_OVERLOAD) {
          audioCtrl.playEventCue('OVERLOAD_FAIL');
        } else if (sim.terminalState === sim.STATES.FAILURE_SOLO_UNINTERRUPTED) {
          audioCtrl.playEventCue('SOLO_END');
        }
      }
    }

    canvas.addEventListener('pointerdown', function (ev) {
      audioCtrl.unlock();
      getNdcFromEvent(ev);
      const picked = sim.permissions.canManipulateStage ? pickStageTarget() : null;

      pointerState.active = true;
      pointerState.pointerId = ev.pointerId;
      pointerState.startX = ev.clientX;
      pointerState.startY = ev.clientY;
      pointerState.lastX = ev.clientX;
      pointerState.lastY = ev.clientY;
      pointerState.lastTimeMs = performance.now();
      pointerState.movedDistPx = 0;

      if (picked) {
        pointerState.mode = 'mechanism';
        pointerState.targetKind = picked.kind;
        pointerState.targetTreeId = picked.treeId;
        // 舞台装置に手を伸ばす親の前のめり3D視差
        camRig.targetReachX = pointerNdc.x * 1.45;
        camRig.targetReachY = pointerNdc.y * 0.45 - 0.18;
        camRig.targetReachZ = -1.15;
      } else {
        pointerState.mode = 'orbit';
        pointerState.targetKind = 'none';
      }

      if (canvas.setPointerCapture) {
        try {
          canvas.setPointerCapture(ev.pointerId);
        } catch (_e) {}
      }
    });

    canvas.addEventListener('pointermove', function (ev) {
      const rect = getNdcFromEvent(ev);
      if (!pointerState.active || ev.pointerId !== pointerState.pointerId) {
        // ホバー中もわずかに客席視差を揺らして真の3D立体感を見せる
        camRig.targetReachX = pointerNdc.x * 0.32;
        camRig.targetReachY = pointerNdc.y * 0.16;
        return;
      }

      const nowMs = performance.now();
      const dtSec = Math.max(0.004, (nowMs - pointerState.lastTimeMs) / 1000);
      const dxPx = ev.clientX - pointerState.lastX;
      const dyPx = ev.clientY - pointerState.lastY;
      const stepPx = Math.hypot(dxPx, dyPx);

      pointerState.lastX = ev.clientX;
      pointerState.lastY = ev.clientY;
      pointerState.lastTimeMs = nowMs;
      pointerState.movedDistPx += stepPx;

      const minDim = Math.max(240, Math.min(rect.width, rect.height));
      const normDelta = stepPx / minDim;
      const normVel = normDelta / dtSec;

      if (pointerState.mode === 'mechanism' && sim.permissions.canManipulateStage) {
        camRig.targetReachX = pointerNdc.x * 1.65;
        camRig.targetReachY = pointerNdc.y * 0.52 - 0.22;
        camRig.targetReachZ = -1.35;

        if (normDelta > 0.003) {
          sim.applyPlayerInput({
            targetKind: pointerState.targetKind,
            targetTreeId: pointerState.targetTreeId,
            ndcX: pointerNdc.x,
            ndcY: pointerNdc.y,
            dragDelta: normDelta,
            dragVelocity: normVel,
            isTap: false
          });
          if (pointerState.movedDistPx > 14) {
            audioCtrl.playMechanismShift(pointerState.targetKind, sim.batten.mechanicalStress);
          }
          checkAndFireStateAudioCues();
        }
      } else if (pointerState.mode === 'orbit' && sim.permissions.canOrbitCamera) {
        // 舞台外（客席や額縁）をドラッグすると3D透視カメラが客席を回り込み、回転舞台の裏に溜まった王子たちまで覗き込める！
        camRig.azimuth = THREE.MathUtils.clamp(
          camRig.azimuth - (dxPx / Math.max(1, rect.width)) * 2.1,
          -0.76,
          0.76
        );
        camRig.elevation = THREE.MathUtils.clamp(
          camRig.elevation + (dyPx / Math.max(1, rect.height)) * 1.35,
          0.14,
          0.64
        );
      }
    });

    function handlePointerEnd(ev) {
      if (!pointerState.active || ev.pointerId !== pointerState.pointerId) return;
      getNdcFromEvent(ev);

      // 短いタップ操作でも確実に木が1歩前へ出る寛容なタップ対応
      if (
        pointerState.mode === 'mechanism' &&
        pointerState.movedDistPx < 10 &&
        sim.permissions.canManipulateStage
      ) {
        sim.applyPlayerInput({
          targetKind: pointerState.targetKind,
          targetTreeId: pointerState.targetTreeId,
          ndcX: pointerNdc.x,
          ndcY: pointerNdc.y,
          dragDelta: 0.06,
          dragVelocity: 0.45,
          isTap: true
        });
        audioCtrl.playMechanismShift(pointerState.targetKind, sim.batten.mechanicalStress);
        checkAndFireStateAudioCues();
      }

      pointerState.active = false;
      pointerState.pointerId = null;
      pointerState.mode = 'none';
      camRig.targetReachX = 0;
      camRig.targetReachY = 0;
      camRig.targetReachZ = 0;
    }

    canvas.addEventListener('pointerup', handlePointerEnd);
    canvas.addEventListener('pointercancel', handlePointerEnd);

    // アイコン専用ボタン（ミュート切替＆リプレイ）
    btnMute.addEventListener('click', function (ev) {
      ev.stopPropagation();
      const nowMuted = audioCtrl.toggleMute();
      if (nowMuted) {
        iconSoundOn.classList.add('hidden-svg');
        iconSoundOff.classList.remove('hidden-svg');
      } else {
        iconSoundOn.classList.remove('hidden-svg');
        iconSoundOff.classList.add('hidden-svg');
      }
    });

    btnReplay.addEventListener('click', function (ev) {
      ev.stopPropagation();
      audioCtrl.unlock();
      sim.reset();
      lastStageObserved = sim.stage;
      lastTerminalObserved = sim.terminalState;
      camRig.azimuth = 0.08;
      camRig.elevation = 0.30;
      camRig.targetReachX = 0;
      camRig.targetReachY = 0;
      camRig.targetReachZ = 0;
      audioCtrl.playEventCue('STAGE_UP');
    });

    // 非言語UI（5弁花メーター・3段階スポット宝石・タリーランプ）の状態同期
    function syncNonVerbalHud() {
      const litCount = Math.round(sim.officialCamera.ourChildVisibility * 5);
      for (let i = 0; i < 5; i++) {
        if (i < litCount) {
          petals[i].classList.add('lit');
        } else {
          petals[i].classList.remove('lit');
        }
      }

      pipBezel.classList.toggle('star-framed', !!sim.officialCamera.starFramed);
      pipBezel.classList.toggle(
        'straining',
        sim.batten.mechanicalStress >= 0.45 && sim.terminalState === sim.STATES.PLAYING
      );
      tallyDot.classList.toggle('off', !sim.officialCamera.recording);
      pipShutter.classList.toggle('closed', !sim.officialCamera.hoodOpen);

      for (let g = 0; g < 3; g++) {
        const cls = 'active-' + (g + 1);
        stageGems[g].classList.toggle(cls, sim.stage >= g + 1);
      }

      btnReplay.classList.toggle('pulse-ready', !!sim.permissions.canReplay);
    }

    function onWindowResize() {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      mainCamera.aspect = w / h;
      mainCamera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    window.addEventListener('resize', onWindowResize);

    // =========================================================================
    // メインアニメーションループ（メイン客席視点 ＋ 公式カメラライブPiPの2パス描画）
    // =========================================================================
    let prevTimeMs = performance.now();
    let animFrameId = null;

    function animate(nowMs) {
      animFrameId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - prevTimeMs) / 1000));
      prevTimeMs = nowMs;
      const timeSec = nowMs * 0.001;

      sim.step(dt);
      checkAndFireStateAudioCues();
      audioCtrl.update(sim, dt);

      updateMainCameraTransform(timeSec);
      stageModels.syncSceneWithSimulation(sim, timeSec);
      lightingSys.update(sim, mainCamera, timeSec);
      syncNonVerbalHud();

      const canvasRect = canvas.getBoundingClientRect();
      const cw = Math.max(1, Math.round(canvasRect.width));
      const ch = Math.max(1, Math.round(canvasRect.height));

      // Pass 1: メインの親視点3Dレンダリング
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, cw, ch);
      renderer.clear(true, true, true);
      renderer.render(scene, mainCamera);

      // Pass 2: 公式ビデオカメラのレンズ位置からのライブ3D映像を左上ファインダー枠へ直接レンダリング
      if (sim.officialCamera.hoodOpen) {
        const pipRect = pipViewport.getBoundingClientRect();
        const px = Math.round(pipRect.left - canvasRect.left);
        const pw = Math.max(1, Math.round(pipRect.width));
        const ph = Math.max(1, Math.round(pipRect.height));
        const pyFromBottom = Math.round(ch - (pipRect.top - canvasRect.top) - ph);

        if (pw > 8 && ph > 8) {
          officialVideoCamera.aspect = pw / ph;
          officialVideoCamera.updateProjectionMatrix();

          // 三脚カメラ自身のボディが自分のレンズを遮らないよう一時非表示にして描画
          stageModels.tripodCamera.root.visible = false;
          renderer.setScissorTest(true);
          renderer.setViewport(px, pyFromBottom, pw, ph);
          renderer.setScissor(px, pyFromBottom, pw, ph);
          renderer.clearDepth();
          renderer.render(scene, officialVideoCamera);
          renderer.setScissorTest(false);
          stageModels.tripodCamera.root.visible = true;
        }
      }
    }

    onWindowResize();
    if (animFrameId) cancelAnimationFrame(animFrameId);
    animFrameId = requestAnimationFrame(animate);
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    bootStageGame();
  } else {
    window.addEventListener('load', bootStageGame);
  }
})();

/* ============================================================================
 * 【3D品質仕様5 完了条件：全マテリアルの素材名と使用マップ（map / bumpMap / roughnessMap）対応表】
 * ----------------------------------------------------------------------------
 * 主要表面PBRマテリアル（全23種・すべて実行時Canvas2Dプロシージャル生成 512x512〜1024x1024）：
 *  1. mat_stage_floor_varnished_wood     | ニス塗り木目舞台床(1024x1024) | map: stageWood.map     | bumpMap: stageWood.bumpMap     | roughnessMap: stageWood.roughnessMap
 *  2. mat_turntable_deck_wood            | 回転舞台木目デッキ(1024x1024) | map: turntableWood.map | bumpMap: turntableWood.bumpMap | roughnessMap: turntableWood.roughnessMap
 *  3. mat_stage_apron_dark_wood          | エプロン縁・台車濃色木材       | map: stageWood.map     | bumpMap: stageWood.bumpMap     | roughnessMap: stageWood.roughnessMap
 *  4. mat_velvet_stage_curtain           | 舞台ベルベット幕(+法線マップ) | map: velvetCurtain.map | bumpMap: velvetCurtain.bumpMap | roughnessMap: velvetCurtain.roughnessMap (+ normalMap: velvetCurtain.normalMap)
 *  5. mat_prince_velvet_cape             | 王子のベルベットマント(+法線) | map: velvetCurtain.map | bumpMap: velvetCurtain.bumpMap | roughnessMap: velvetCurtain.roughnessMap (+ normalMap: velvetCurtain.normalMap)
 *  6. mat_tree_trunk_cardboard           | 木の役の段ボール樹皮着ぐるみ  | map: cardboardBark.map | bumpMap: cardboardBark.bumpMap | roughnessMap: cardboardBark.roughnessMap
 *  7. mat_our_child_trunk_cardboard      | 我が子の段ボール樹皮着ぐるみ  | map: cardboardBark.map | bumpMap: cardboardBark.bumpMap | roughnessMap: cardboardBark.roughnessMap
 *  8. mat_turntable_divider_panel        | 回転舞台の中央衝立ボード      | map: cardboardBark.map | bumpMap: cardboardBark.bumpMap | roughnessMap: cardboardBark.roughnessMap
 *  9. mat_tree_felt_foliage              | クラスメイト木の羊毛フェルト葉| map: woolFelt.map      | bumpMap: woolFelt.bumpMap      | roughnessMap: woolFelt.roughnessMap
 * 10. mat_our_child_felt_foliage         | 我が子の木の羊毛フェルト葉    | map: woolFelt.map      | bumpMap: woolFelt.bumpMap      | roughnessMap: woolFelt.roughnessMap
 * 11. mat_instanced_prop_bushes_felt     | Instancedフェルト葉・茂み     | map: woolFelt.map      | bumpMap: woolFelt.bumpMap      | roughnessMap: woolFelt.roughnessMap
 * 12. mat_our_child_flower_petal_felt    | 我が子＆カメラの5弁花びらフェルト | map: woolFelt.map  | bumpMap: woolFelt.bumpMap      | roughnessMap: woolFelt.roughnessMap
 * 13. mat_our_child_flower_center_felt   | 花飾りの花芯イエローフェルト  | map: woolFelt.map      | bumpMap: woolFelt.bumpMap      | roughnessMap: woolFelt.roughnessMap
 * 14. mat_brushed_brass_hardware         | 真鍮リム・吊りバトン・金具    | map: brushedMetal.map  | bumpMap: brushedMetal.bumpMap  | roughnessMap: brushedMetal.roughnessMap
 * 15. mat_prince_gold_foil_crown         | 王子の金箔クラフト王冠・ベルト| map: brushedMetal.map  | bumpMap: brushedMetal.bumpMap  | roughnessMap: brushedMetal.roughnessMap
 * 16. mat_dark_steel_rigging_tripod      | スチール灯体・三脚・カメラ筐体| map: brushedMetal.map  | bumpMap: brushedMetal.bumpMap  | roughnessMap: brushedMetal.roughnessMap
 * 17. mat_singing_music_notes_brass      | 独唱の立体音符メッシュ        | map: brushedMetal.map  | bumpMap: brushedMetal.bumpMap  | roughnessMap: brushedMetal.roughnessMap
 * 18. mat_auditorium_brick_wall          | 講堂プロセニアムレンガ石積壁  | map: brickWall.map     | bumpMap: brickWall.bumpMap     | roughnessMap: brickWall.roughnessMap
 * 19. mat_child_skin_craft_bisque        | 子ども・王子の張り子風肌質感  | map: craftCloth.map    | bumpMap: craftCloth.bumpMap    | roughnessMap: craftCloth.roughnessMap
 * 20. mat_child_rosy_cheek               | ほっぺの布クラフト質感        | map: craftCloth.map    | bumpMap: craftCloth.bumpMap    | roughnessMap: craftCloth.roughnessMap
 * 21. mat_prince_1_sapphire_tunic        | 第1王子のサファイア衣装布     | map: craftCloth.map    | bumpMap: craftCloth.bumpMap    | roughnessMap: craftCloth.roughnessMap
 * 22. mat_prince_2_emerald_tunic         | 第2王子のエメラルド衣装布     | map: craftCloth.map    | bumpMap: craftCloth.bumpMap    | roughnessMap: craftCloth.roughnessMap
 * 23. mat_prince_3_magenta_tunic         | 第3王子のマゼンタ衣装布       | map: craftCloth.map    | bumpMap: craftCloth.bumpMap    | roughnessMap: craftCloth.roughnessMap
 * 24. mat_audience_seat_upholstery       | 講堂客席の織り布張りシート    | map: craftCloth.map    | bumpMap: craftCloth.bumpMap    | roughnessMap: craftCloth.roughnessMap
 * 25. mat_audience_parent_cloth          | 客席保護者シルエット衣服      | map: craftCloth.map    | bumpMap: craftCloth.bumpMap    | roughnessMap: craftCloth.roughnessMap
 * 26. mat_kuroko_teacher_garment         | 黒子先生の黒装束布地          | map: craftCloth.map    | bumpMap: craftCloth.bumpMap    | roughnessMap: craftCloth.roughnessMap
 * 27. mat_character_eye_enamel           | 瞳のエナメル光学グロス        | map: waterLensGlass.map| bumpMap: waterLensGlass.bumpMap| roughnessMap: waterLensGlass.roughnessMap
 * 28. mat_camera_optical_lens_glass      | 公式カメラ望遠光学レンズガラス| map: waterLensGlass.map| bumpMap: waterLensGlass.bumpMap| roughnessMap: waterLensGlass.roughnessMap
 * 29. mat_stage_brook_water_prop         | エプロン手前の小川水面トレイ  | map: waterLensGlass.map| bumpMap: waterLensGlass.bumpMap| roughnessMap: waterLensGlass.roughnessMap
 * 30. mat_camera_red_tally_led           | カメラ録画赤ランプ球          | map: waterLensGlass.map| bumpMap: waterLensGlass.bumpMap| roughnessMap: waterLensGlass.roughnessMap
 *
 * 照明・影・背景用特殊エフェクトマテリアル（非PBR加算デカール／シャドウ／空ドーム）：
 * - fx_baked_spotlight_pool_warm/cool/color : map = spotlightPoolTex (AdditiveBlending 床ベイク3色光だまり)
 * - fx_glossy_floor_reflection_warm/cool/color : map = spotlightPoolTex (AdditiveBlending 視線連動床面反射伸び)
 * - fx_volumetric_beam_warm/cool/color : 加算ボリューム光コーン (bump/roughness不要)
 * - fx_contact_ao_radial_shadow : map = contactShadowTex (接地部放射グラデーション接触影AO)
 * - fx_soft_multishadow_dir1/dir2/dir3 : map = multiShadowTex (3方向光源ぶんの柔らかい多重影)
 * - fx_sky_horizon_cyclorama : map = skyGradTex (空グラデーション背景ホリゾント)
 * - fx_touch_affordance_halo : 初回タッチ前のガイド光輪 (AdditiveBlending)
 * ============================================================================
 *
 * 【インタラクティブ実装の完了条件4：具体的入力値・発火条件式・到達状態ID・発生する構造変化の検証対応表】
 * （window.__verifyInteractiveStates() 実行により決定論的にアサート検証可能）
 *
 * 1. [最小値／無操作]
 *    - 具体的入力値: { targetKind: 'none', ndcX: 0.0, dragDelta: 0.0, dragVelocity: 0.0 } (26秒経過)
 *    - 発火条件式: soloSongProgress >= 1.0 && ourProgress < 0.32 && accumulatedBackstagePrinceIds.length === 0
 *    - 到達状態ID: FAILURE_SOLO_UNINTERRUPTED （自動補正なしの目標不成立状態）
 *    - 発生する構造変化: 王子が中央正面でお辞儀(status='BOWING_FINALE')、前幕が閉幕(curtains.status='CLOSED_CURTAIN_CALL')して後列の我が子を遮蔽(trees[0].status='HIDDEN_BEHIND_CURTAIN')、舞台操作ロック(canManipulateStage=false, canReplay=true)
 *
 * 2. [範囲中央の穏やかな中央舞台ずらし]
 *    - 具体的入力値: { targetKind: 'tree'|'turntable'|'curtain', ndcX: 0.05, dragDelta: 0.22, dragVelocity: 0.75 }
 *    - 発火条件式: stage === 3 && accumulatedBackstagePrinceIds.length >= 3 && ourChild.z >= 2.68 && Math.abs(ourChild.x) <= 1.18 && ourChildVisibility >= 0.52
 *    - 到達状態ID: ENDING_STAR_FOREST_GAP （目標成立状態A）
 *    - 発生する構造変化: 段階1→2→3へエスカレートし3人の王子全員が裏へ蓄積(accumulatedBackstagePrinceIds.length===3)、森全体が最前列へ到達し我が子が公式カメラ正面を独占(starFramed=true)、第3王子が我が子の隣の木の隙間から顔を出して独唱(status='PEEKING_THROUGH_GAP')
 *
 * 3. [最大速度域の過負荷引っ張り]
 *    - 具体的入力値: { targetKind: 'curtain', ndcX: -0.20, dragDelta: 0.45, dragVelocity: 3.20 }
 *    - 発火条件式: dragVelocity >= 1.85 -> batten.mechanicalStress >= 1.0 -> curtains.status === 'DROPPED_ASKEW' && turntable.status === 'CASTER_JAMMED'
 *    - 到達状態ID: FAILURE_RIGGING_OVERLOAD （自動補正なしの過負荷破綻状態）
 *    - 発生する構造変化: 上部吊りバトンが斜めに傾き幕が落下、回転舞台がジャム停止、袖から黒子先生が飛び出し(kurokoTeacher.visible=true)、3色スポット消灯＆客電点灯(spotlightsOn=false, houseLightsOn=true)、公式カメラ録画ランプ消灯＆液晶フード閉鎖(recording=false, hoodOpen=false)
 *
 * 4. [逆・外側端の袖幕偏重操作]
 *    - 具体的入力値: { targetKind: 'curtain', ndcX: 0.88, dragDelta: 0.20, dragVelocity: 0.70 }
 *    - 発火条件式: Math.abs(ndcX) > 0.62 && targetKind === 'curtain' -> centerBlockers >= 4 -> ourChild.status === 'BLOCKED_SECOND_ROW'
 *    - 到達状態ID: ENDING_CROWDED_RIVAL_FOREST （別構成の到達状態B）
 *    - 発生する構造変化: 他の保護者の木々が最前列中央スロットを先に埋め尽くし、我が子は2列目でジャンプしながら埋もれ(status='BLOCKED_SECOND_ROW', starFramed=false)、ライバル木々の隙間から王子が歌う別構図フィナーレへ遷移
 * ============================================================================ */
