/* ============================================================================
 * main.js
 * Three.js 真の3D透視投影レンダラー（ACESFilmicToneMapping, 露出1.02, PCFSoftShadowMap 2048）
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

    // WebGLRenderer セットアップ（ACESFilmicToneMapping, 露出1.02で暗部の締まりとスポット照射の輝きを両立）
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
    renderer.toneMappingExposure = 1.02;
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

    // プロシージャルPBRテクスチャ16種＆全マテリアル生成
    const matLib = window.StagePaletteAndTextures.createProceduralMaterialLibrary();
    scene.background = new THREE.Color(matLib.PALETTE.auditoriumFog.hex);

    // 舞台照明・ボリュメトリック光束・ダストモート・2階層接触AOシステム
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

    // カメラの動的3D視点パラメータ（ドラッグでのリーチ傾き＋客席オービット回転）
    const camRig = {
      azimuth: 0.08,         // 左右角度 (-0.76 .. +0.76 rad)
      elevation: 0.30,       // 仰角 (0.14 .. 0.64 rad)
      distance: 12.2,        // 舞台中心からの距離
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
    // メインアニメーションループ（Pass 1: 客席親視点 ＋ Pass 2: 公式ビデオカメラPiPの2パス描画）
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

      // Pass 2: 公式ビデオカメラのレンズ位置からのライブ3D映像を左上ファインダー枠へシザー描画
      if (sim.officialCamera.hoodOpen) {
        const pipRect = pipViewport.getBoundingClientRect();
        const px = Math.round(pipRect.left - canvasRect.left);
        const pw = Math.max(1, Math.round(pipRect.width));
        const ph = Math.max(1, Math.round(pipRect.height));
        const pyFromBottom = Math.round(ch - (pipRect.top - canvasRect.top) - ph);

        if (pw > 8 && ph > 8) {
          officialVideoCamera.aspect = pw / ph;
          officialVideoCamera.updateProjectionMatrix();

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
    animate(performance.now());

    // 検証・デバッグ参照用フック（外部UIやゲーム挙動には一切影響しない）
    window.__stageDebugHooks = {
      sim: sim,
      camRig: camRig,
      matLib: matLib,
      stageModels: stageModels,
      lightingSys: lightingSys
    };
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    bootStageGame();
  } else {
    window.addEventListener('load', bootStageGame);
  }
})();

/* ============================================================================
 * 【3D品質仕様：全マテリアルの素材名と使用マップ（map / normalMap / roughnessMap）1対1対応表】
 * ----------------------------------------------------------------------------
 * 主要表面PBRマテリアル（すべて実行時Canvas2Dプロシージャル生成 512x512〜1024x1024・Sobel接空間normalMap＋目標値直出力roughnessMap統一）：
 *  1. mat_stage_floor_varnished_wood        | 14列板目/柾目ニス舞台床(1024, 6.4mタイル+擦れ傷+ワールド板変調) | map/normalMap/roughnessMap: stageWood (実効roughness 0.30..0.76)
 *  2. mat_turntable_deck_wood               | 回転舞台非対称木目・円弧擦れ傷デッキ(1024, フラッシュ盆)        | map/normalMap/roughnessMap: turntableWood (実効roughness 0.35..0.74)
 *  3. mat_stage_apron_dark_wood             | エプロン前縁・台車・小川外枠濃色ステインオーク(512)             | map/normalMap/roughnessMap: darkApronWood (実効roughness 0.54..0.68)
 *  4. mat_turntable_divider_panel           | 中央書き割り大道具・手描き古城石造アーチ鏡板(1024)              | map/normalMap/roughnessMap: sceneryArchWood (実効roughness 0.68..0.84)
 *  5. mat_scenery_back_lauan_wood           | 書き割り木枠・裏面ラワン桟・三角控え脚・太鼓橋デッキ板(512)     | map/normalMap/roughnessMap: rawLauanWood (実効roughness 0.70..0.85)
 *  6. mat_velvet_stage_curtain              | 重力ドレープ舞台ベルベット幕(+異方性起毛シェーダ)               | map/normalMap/roughnessMap: velvetCurtain (実効roughness 0.74..0.92)
 *  7. mat_prince_velvet_cape                | 王子のベルベットマント(+異方性起毛シェーダ)                     | map/normalMap/roughnessMap: velvetCurtain
 *  8. mat_tree_trunk_cardboard / _ochre / _russet | 木の役の段ボール樹皮着ぐるみ3色バリエーション(512)        | map/normalMap/roughnessMap: cardboardBark (実効roughness 0.78..0.92)
 *  9. mat_our_child_trunk_cardboard         | 我が子のハニークラフト段ボール樹皮・工作テープ帯                | map/normalMap/roughnessMap: cardboardBark
 * 10. mat_cardboard_cutout_interior         | 顔出し穴3種・樹洞の内向き段ボール円筒スリーブ暗部               | map/normalMap/roughnessMap: cardboardBark
 * 11. mat_prop_stump_bark_wood              | 根張り切り株8基の樹皮＆年輪上面頂点カラー木材                   | map/normalMap/roughnessMap: cardboardBark
 * 12. mat_tree_felt_foliage_sun_yellow / _chartreuse / _amber_olive / _bright / mat_tree_felt_foliage / _olive / _moss / _shadow / _deep_shade / _pine_core | 樹冠9段階羊毛フェルト・画用紙葉(+染めムラ&明部限定リム散乱) | map/normalMap/roughnessMap: woolFelt (実効roughness 0.84..0.96)
 * 13. mat_our_child_felt_foliage            | 我が子の木の若草色羊毛フェルト葉(+起毛リム散乱)                 | map/normalMap/roughnessMap: woolFelt
 * 14. mat_instanced_prop_bushes_felt / mat_instanced_leaf_clusters_felt | 多層フェルト茂み20基・3枚組フェルト葉クラスタ180基 | map/normalMap/roughnessMap: woolFelt
 * 15. mat_our_child_flower_petal_felt / _center_felt / mat_craft_ornament_red_felt / _blue_felt / mat_brook_cattail_brown_felt / mat_brook_foam_felt_ribbon | 5弁花・粒花芯・小道具・ガマの穂・波しぶきフェルト | map/normalMap/roughnessMap: woolFelt
 * 16. mat_brushed_brass_hardware            | 真鍮見切りリム・吊りバトン・フットライト16基・丸メガネ・擬宝珠  | map/normalMap/roughnessMap: brushedMetal (実効roughness 0.38..0.52)
 * 17. mat_dark_steel_rigging_tripod         | 黒染めスチール灯体・袖照明タワー・三脚・カメラ筐体              | map/normalMap/roughnessMap: brushedMetal (実効roughness 0.38..0.52)
 * 18. mat_prince_gold_foil_crown / mat_curtain_gold_bullion_fringe / mat_singing_music_notes_brass | 百合王冠・肩章・金モール・立体金フリンジ・三日月と星・8分音符 | map/normalMap/roughnessMap: goldFoilCraft (実効roughness 0.24..0.36)
 * 19. mat_auditorium_brick_wall / mat_brook_border_pebble_stone | 講堂プロセニアムレンガ壁・小川土手の3トーン川石31個 | map/normalMap/roughnessMap: brickWall (実効roughness 0.74..0.92)
 * 20. mat_upstage_ground_row_pine / _mountain / mat_wing_scenery_tree_trunk_wood / mat_brook_bridge_vermilion_wood / mat_stage_brook_bed_painted_wood | 2層グラウンドロウ・大樹袖パネル幹・太鼓橋朱塗り欄干・掘り込み川底 | map/normalMap/roughnessMap: rawLauanWood
 * 21. mat_wing_scenery_tree_foliage_felt    | 大樹袖パネル樹冠＆上部森アーチ吊りボーダー幕                    | map/normalMap/roughnessMap: woolFelt
 * 22. mat_child_skin_craft_bisque_fair / mat_child_skin_craft_bisque / _tan / mat_child_rosy_cheek / mat_character_lip_rose / _mouth_cavity / _tongue_coral / mat_stage_spike_tape_yellow / _pink | 肌3トーン(+SSSラップ拡散)・頬・立体唇・口腔・舌・バミリテープ | map/normalMap/roughnessMap: skinBisque (実効roughness 0.52..0.64)
 * 23. mat_child_hair_soft_black / _dark_umber / _chestnut / _golden_brown | 子ども4前髪＆王子3立体ウィッグの自然髪4色 | map/normalMap/roughnessMap: woolFelt
 * 24. mat_prince_1_sapphire_tunic / _2_emerald_tunic / _3_magenta_tunic / mat_prince_1_navy_breeches / _2_forest_breeches / _3_plum_breeches / mat_prince_ruffle_glove_cloth / _cream_tights_cloth | 王子前開きジャケット3色・カボチャパンツ濃色3色・ジャボ/白ブラウス袖/手袋・タイツ | map/normalMap/roughnessMap: craftCloth (実効roughness 0.68..0.84)
 * 25. mat_prince_vest_cream_gold_brocade / mat_prince_satin_sash_crimson / _gold / _royal | 王子の金糸内ベスト・斜め掛け半艶サテンタスキ3色(512) | map/normalMap/roughnessMap: satinSilk (実効roughness 0.28..0.38)
 * 26. mat_prince_leather_boots / mat_dolly_caster_rubber / mat_stage_brook_bank_earth_wood | 王子の折り返し革ブーツ・台車4輪ゴムキャスター・小川木枠幅木 | map/normalMap/roughnessMap: darkApronWood
 * 27. mat_audience_seat_upholstery / mat_audience_parent_cloth / mat_kuroko_teacher_garment / mat_scenery_sandbag_burlap / mat_stage_wing_black_masking | 客席椅子・保護者5色服・黒子装束・重し砂袋・袖奥黒マスク幕 | map/normalMap/roughnessMap: craftCloth
 * 28. mat_character_eye_sclera / _eye_enamel / _tooth_ivory / mat_camera_optical_lens_glass / mat_crown_cabochon_sapphire / _emerald / _ruby / mat_camera_red_tally_led / mat_apron_footlight_filament | 立体眼球・上前歯・光学レンズ・王冠宝石3色・タリーLED・フットライト電球 | map/normalMap/roughnessMap: opticalLensCoat (実効roughness 0.06..0.12)
 * 29. mat_stage_brook_water_prop            | 舞台手前の小川3D波うねり半透明高反射水面(512, opacity 0.84)     | map/normalMap/roughnessMap: waterStreamFilm (実効roughness 0.05..0.16)
 *
 * 照明・影・背景用特殊エフェクトマテリアル：
 * - fx_eye_catchlight_spec : 単色ハイライト球（瞳のダブルキャッチライト）
 * - fx_baked_spotlight_pool_warm/cool/color : map = spotlightPoolTex (cos^3*expガウス減衰＋色収差ニュアンス床光だまり y=0.014m+)
 * - fx_glossy_floor_reflection_warm/cool/color : map = spotlightPoolTex (半艶ニス床の控えめな視線連動反射 y=0.018m+)
 * - fx_volumetric_beam_warm/cool/color : FrontSide カスタムShaderMaterial (フレネル輪郭減衰＋距離減衰＋床交差フェード＋煙ゆらぎ)
 * - fx_spotlight_dust_motes : map = dustMoteTex (3色光束内を浮遊する劇場ダストモート 96粒)
 * - fx_contact_ao_radial_shadow / _dolly_rect_shadow / _tight_foot_shadow : 2階層接触AO影（床・台車上面・ブーツ直下・書き割り底面・蛇行小川底面・茂み28基）
 * - fx_soft_multishadow_dir1/dir2/dir3 : map = multiShadowTex (3方向光源ぶんの柔らかい多重影 y=0.010m+)
 * - fx_sky_horizon_cyclorama : map = skyGradTex (夜空〜宵茜グラデーション＋布縦継ぎ目＋下部ホリゾント照射 z=-6.8m, r=26m)
 * - fx_touch_affordance_halo : map = pinSpotHaloTex (初回タッチ前の床面投影ソフトピンスポット光輪デカール y=0.015m)
 * ============================================================================
 *
 * 【インタラクティブ実装：具体的入力値・発火条件式・到達状態ID・発生する構造変化の検証対応表】
 * （window.__verifyInteractiveStates() 実行により決定論的にアサート検証可能）
 *
 * 1. [最小値／無操作]
 *    - 具体的入力値: { targetKind: 'none', ndcX: 0.0, dragDelta: 0.0, dragVelocity: 0.0 } (26秒経過)
 *    - 発火条件式: soloSongProgress >= 1.0 && ourProgress < 0.32 && accumulatedBackstagePrinceIds.length === 0
 *    - 到達状態ID: FAILURE_SOLO_UNINTERRUPTED （自動補正なしの目標不成立状態）
 *
 * 2. [範囲中央の穏やかな中央舞台ずらし]
 *    - 具体的入力値: { targetKind: 'tree'|'turntable'|'curtain', ndcX: 0.05, dragDelta: 0.22, dragVelocity: 0.75 }
 *    - 発火条件式: stage === 3 && accumulatedBackstagePrinceIds.length >= 3 && ourChild.z >= 2.68 && Math.abs(ourChild.x) <= 1.18 && ourChildVisibility >= 0.52
 *    - 到達状態ID: ENDING_STAR_FOREST_GAP （目標成立状態A）
 *
 * 3. [最大速度域の過負荷引っ張り]
 *    - 具体的入力値: { targetKind: 'curtain', ndcX: -0.20, dragDelta: 0.45, dragVelocity: 3.20 }
 *    - 発火条件式: dragVelocity >= 1.85 -> batten.mechanicalStress >= 1.0 -> curtains.status === 'DROPPED_ASKEW' && turntable.status === 'CASTER_JAMMED'
 *    - 到達状態ID: FAILURE_RIGGING_OVERLOAD （自動補正なしの過負荷破綻状態）
 *
 * 4. [逆・外側端の袖幕偏重操作]
 *    - 具体的入力値: { targetKind: 'curtain', ndcX: 0.88, dragDelta: 0.20, dragVelocity: 0.70 }
 *    - 発火条件式: Math.abs(ndcX) > 0.62 && targetKind === 'curtain' -> centerBlockers >= 4 -> ourChild.status === 'BLOCKED_SECOND_ROW'
 *    - 到達状態ID: ENDING_CROWDED_RIVAL_FOREST （別構成の到達状態B）
 * ============================================================================ */
