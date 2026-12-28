/* ============================================================================
 * state-engine.js
 * 核の指示文の数値仕様・3段階エスカレーション・2種類の蓄積・2系統の多段階状態伝播・
 * 入力値の違いのみで分岐する4種類の排他的到達状態を管理する決定論的ゲーム状態エンジン
 * ============================================================================ */
(function (global) {
  'use strict';

  // 核の指示文に基づく明示的な数値定数
  const SPEC_COUNTS = Object.freeze({
    STAGE_PHASES: 3,               // ゲームの3段階（1:静かな妨害 → 2:他の保護者の参戦と連鎖 → 3:クライマックス）
    INTERACTIVE_MECHANISMS: 3,     // 操作可能な舞台装置3要素（森の木・回転舞台・幕）
    SPOTLIGHT_COLORS: 3,           // 3色スポットライト＆3方向多重影（暖色・寒色・色物）
    OUR_CHILD_TREES: 1,            // 我が子の木（花飾り付き）：1人
    TOTAL_FOREST_TREE_KIDS: 12,    // 木の役の子どもたち合計：12人（我が子1＋クラスメイト11）
    INSTANCED_PROP_BUSHES: 28,     // InstancedMesh 書き割り茂み・切り株：28個
    INSTANCED_FELT_LEAVES: 180,    // InstancedMesh 揺れるフェルト葉クラスタ：180個
    INSTANCED_AUDIENCE_PARENTS: 36,// InstancedMesh 客席の椅子と保護者：36席
    INSTANCED_STAGE_CASTERS: 48,   // InstancedMesh 舞台レール金具・フットライト：48個
    INSTANCED_MUSIC_NOTES: 24,     // InstancedMesh 独唱の音符：24個
    PRINCE_SOLOISTS: 3,            // 各段階で独唱する主役の王子：計3人（裏へ送られて消えずに蓄積）
    CURTAIN_PANELS: 4,             // 左右袖幕2＋引割幕2：計4枚
    APRON_FRONT_SLOTS: 9           // 舞台最前列（エプロン際）の密集スロット数
  });

  // 排他的な4種類の到達状態ID（目標成立2種 ＋ 自動補正なしの目標不成立2種）
  const TERMINAL_STATES = Object.freeze({
    PLAYING: 'PLAYING',
    // 目標成立A: 我が子の木が最前列カメラ中央を独占し、裏に溜まった主役が森の隙間から健気に歌う大団円
    ENDING_STAR_FOREST_GAP: 'ENDING_STAR_FOREST_GAP',
    // 目標成立B(別構成): 外側操作ばかりで他の保護者の木々に最前列中央を奪われ、我が子が2列目に埋もれたまま森の隙間合唱へ
    ENDING_CROWDED_RIVAL_FOREST: 'ENDING_CROWDED_RIVAL_FOREST',
    // 目標不成立A(過負荷破綻・自動補正なし): 急激な強ドラッグ過負荷で吊りバトンが傾き幕が落下・回転舞台ロック・黒子先生が緊急停止・録画中止
    FAILURE_RIGGING_OVERLOAD: 'FAILURE_RIGGING_OVERLOAD',
    // 目標不成立B(無操作完奏・自動補正なし): 介入せぬまま王子の独唱が完奏してお辞儀し、幕が閉じて後列の我が子が隠れたまま終幕
    FAILURE_SOLO_UNINTERRUPTED: 'FAILURE_SOLO_UNINTERRUPTED'
  });

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  class GameSimulation {
    constructor() {
      this.SPEC = SPEC_COUNTS;
      this.STATES = TERMINAL_STATES;
      this.reset();
    }

    reset() {
      this.stage = 1; // 1 .. 3
      this.terminalState = TERMINAL_STATES.PLAYING;
      this.elapsedTime = 0;

      // 次に実行可能な操作フラグ（到達状態ごとに物理的・論理的ステータスが変化）
      this.permissions = {
        canManipulateStage: true,
        canOrbitCamera: true,
        canReplay: false
      };

      // 舞台装置の状態（要素A群）
      this.turntable = {
        angle: 0,
        angularVel: 0,
        status: 'ACTIVE' // 'ACTIVE' | 'CASTER_JAMMED' | 'LOCKED_FINALE'
      };

      this.batten = {
        mechanicalStress: 0, // >= 1.0 で吊りバトン過負荷破綻
        tiltAngle: 0,
        status: 'STABLE' // 'STABLE' | 'STRAINING' | 'SNAPPED_TILT'
      };

      this.curtains = {
        wingSlideOffset: 0,  // 袖幕の引き出し量 0..1
        closeRatio: 0,       // 終幕の閉幕率 0..1
        dropAskewY: 0,       // 過負荷落下時の傾き落ち量
        status: 'OPEN_STAGE' // 'OPEN_STAGE' | 'DROPPED_ASKEW' | 'CLOSED_CURTAIN_CALL'
      };

      // 演出・照明・公式カメラ・黒子先生の状態（要素C群）
      this.lightingState = {
        spotlightsOn: true,
        houseLightsOn: false,
        finaleSparkle: false
      };

      this.officialCamera = {
        recording: true,
        hoodOpen: true,
        ourChildVisibility: 0.16, // 0..1 公式映像ファインダー内の我が子占有スコア
        starFramed: false
      };

      this.kurokoTeacher = {
        visible: false,
        posX: -5.4,
        posZ: 2.3,
        status: 'STANDBY_WINGS' // 'STANDBY_WINGS' | 'EMERGENCY_HALT'
      };

      // 無操作時の王子独唱完奏進行度 (0..1)
      this.soloSongProgress = 0;
      this.totalInputImpulse = 0;

      // 蓄積1：動かして最前列へ前進・密集していく森の子どもたち（12人）
      // index 0 が「我が子の木（花飾り付き）」、1..11 が他の保護者の子どもたち
      this.trees = [];
      const initialTreeCoords = [
        { x: -0.35, z: -2.55, laneX: 0.0 },   // 0: 我が子の木（後列中央奥スタート）
        { x: -2.65, z: -2.10, laneX: -2.25 },
        { x:  2.60, z: -2.05, laneX:  2.25 },
        { x: -1.65, z: -2.75, laneX: -0.78 },
        { x:  1.65, z: -2.70, laneX:  0.78 },
        { x: -3.45, z: -1.35, laneX: -2.95 },
        { x:  3.45, z: -1.30, laneX:  2.95 },
        { x: -2.20, z: -3.10, laneX: -1.52 },
        { x:  2.20, z: -3.05, laneX:  1.52 },
        { x: -0.95, z: -3.30, laneX: -0.42 },
        { x:  0.95, z: -3.28, laneX:  0.42 },
        { x:  0.25, z: -3.55, laneX:  0.18 }
      ];

      for (let i = 0; i < SPEC_COUNTS.TOTAL_FOREST_TREE_KIDS; i++) {
        const c = initialTreeCoords[i];
        this.trees.push({
          id: i,
          isOurChild: i === 0,
          x: c.x,
          z: c.z,
          startX: c.x,
          startZ: c.z,
          targetLaneX: c.laneX,
          velZ: 0,
          wobble: 0,
          status: 'BACK_ROW', // 'BACK_ROW' | 'ADVANCING' | 'LOCKED_APRON_FRONT' | 'BLOCKED_SECOND_ROW' | 'FROZEN_STARTLED' | 'HIDDEN_BEHIND_CURTAIN'
          parentIntervening: false
        });
      }

      // 最前列エプロンスロット占有リスト（蓄積1の物理的蓄積管理）
      this.accumulatedApronTreeIds = [];

      // 蓄積2：回転舞台の裏側・森の背後へ送られて消えずに溜まり続ける主役の王子たち（計3人）
      this.princes = [
        {
          id: 0,
          enterStage: 1,
          activeOnStage: true,
          localAngle: 0.0,      // 回転舞台上の極座標角度（0 = 正面手前、PI = 回転舞台の裏側）
          radialDist: 1.38,
          worldX: 0.0,
          worldZ: 1.38,
          singPhase: 0.0,
          bowAmount: 0.0,
          status: 'SINGING_FRONT' // 'WAITING_ENTRANCE' | 'SINGING_FRONT' | 'PUSHED_SIDE' | 'SENT_BACKSTAGE' | 'PEEKING_THROUGH_GAP' | 'BOWING_FINALE'
        },
        {
          id: 1,
          enterStage: 2,
          activeOnStage: false,
          localAngle: Math.PI,
          radialDist: 1.42,
          worldX: 0.0,
          worldZ: -1.42,
          singPhase: 1.9,
          bowAmount: 0.0,
          status: 'WAITING_ENTRANCE'
        },
        {
          id: 2,
          enterStage: 3,
          activeOnStage: false,
          localAngle: Math.PI,
          radialDist: 1.45,
          worldX: 0.0,
          worldZ: -1.45,
          singPhase: 3.7,
          bowAmount: 0.0,
          status: 'WAITING_ENTRANCE'
        }
      ];
      this.accumulatedBackstagePrinceIds = [];

      // 客席の他の保護者たちの介入度（段階2以降で発火し、段階3で全員稼働）
      this.rivalParents = {
        activeCount: 0,
        chainMomentum: 0,
        flashPulse: 0
      };

      // 伝播ログ（デバッグおよび検証アサーション用）
      this.propagationTrace = [];
      this._updateDerivedPositions();
    }

    _logPropagation(stepTag) {
      if (this.propagationTrace.indexOf(stepTag) === -1) {
        this.propagationTrace.push(stepTag);
      }
    }

    // ユーザーのタップ・ドラッグから抽出した連続入力変数を直接評価して状態を更新する
    // input = { targetKind: 'tree'|'turntable'|'curtain'|'none', targetTreeId?: number, ndcX: -1..1, ndcY: -1..1, dragDelta: 0..1, dragVelocity: 0..6, isTap: boolean }
    applyPlayerInput(input) {
      if (this.terminalState !== TERMINAL_STATES.PLAYING || !this.permissions.canManipulateStage) {
        return { accepted: false, terminalState: this.terminalState };
      }
      if (!input || input.targetKind === 'none') {
        return { accepted: false, terminalState: this.terminalState };
      }

      const dragDelta = Math.max(0, Number(input.dragDelta) || 0);
      const dragVel = Math.max(0, Number(input.dragVelocity) || 0);
      const ndcX = clamp(Number(input.ndcX) || 0, -1, 1);
      const isTap = !!input.isTap;

      // 入力強度：正確な方向は要求せず、どの方向へずらしても正のラチェット前進量に変換される
      const rawImpulse = isTap ? 0.085 : clamp(dragDelta * 1.65, 0, 0.48);
      if (rawImpulse <= 0.0005) {
        return { accepted: false, terminalState: this.terminalState };
      }

      this.totalInputImpulse += rawImpulse;
      // 介入がある限り、王子の無妨害完奏タイマーは少し押し戻される
      this.soloSongProgress = Math.max(0, this.soloSongProgress - rawImpulse * 0.22);

      // 【条件分岐1：過負荷判定】急激な高速引っ張り(dragVelocity >= 1.85)は吊りバトンの機械負荷を急上昇させる
      if (dragVel >= 1.85) {
        const surge = 0.24 + (dragVel - 1.85) * 0.22;
        this.batten.mechanicalStress = clamp(this.batten.mechanicalStress + surge, 0, 1.25);
        this.batten.status = 'STRAINING';
        this._logPropagation('CHAIN2_STEP1_BATTEN_STRESS_SURGE');
      } else if (dragVel >= 1.25) {
        this.batten.mechanicalStress = clamp(this.batten.mechanicalStress + (dragVel - 1.2) * 0.07, 0, 1.25);
      }

      // 過負荷閾値突破 → 伝播チェーン2が発火し、自動補正なしの破綻状態へ即時遷移
      if (this.batten.mechanicalStress >= 1.0) {
        this._triggerOverloadBreakdown();
        return { accepted: true, terminalState: this.terminalState };
      }

      // 【条件分岐2：入力位置(ndcX)と対象装置(targetKind)による前進配分】
      // どの方向へずらしても木は必ず前へ出るが、中央寄り／木の直接操作は我が子を大きくセンターへ押し出し、
      // 外側端(|ndcX| > 0.62)の幕ばかり引くと袖側の他の保護者の木々が先にセンター最前列へ雪崩れ込む
      const ourChild = this.trees[0];
      const isOuterEdgePull = Math.abs(ndcX) > 0.62 && input.targetKind === 'curtain';

      let ourAdvance = 0;
      let rivalAdvance = 0;
      let turntableTorque = 0;

      if (isOuterEdgePull) {
        // 外側の袖幕引き：袖幕が大きく動き、ライバル保護者の木々が強く前進（我が子も少し前進する）
        this.curtains.wingSlideOffset = clamp(this.curtains.wingSlideOffset + rawImpulse * 0.85, 0, 1);
        ourAdvance = rawImpulse * 0.32;
        rivalAdvance = rawImpulse * 1.95;
        turntableTorque = rawImpulse * 2.1;
      } else if (input.targetKind === 'tree') {
        const hitId = typeof input.targetTreeId === 'number' ? input.targetTreeId : 0;
        if (hitId === 0 || Math.abs(ndcX) <= 0.62) {
          ourAdvance = rawImpulse * 1.95;
          rivalAdvance = rawImpulse * (this.stage >= 2 ? 0.95 : 0.35);
          // 我が子をカメラ正面(x=0付近)へ寄せる
          ourChild.x += (0.0 - ourChild.x) * clamp(rawImpulse * 1.3, 0.05, 0.38);
        } else {
          const hitTree = this.trees[clamp(hitId, 1, this.trees.length - 1)];
          this._advanceSingleTree(hitTree, rawImpulse * 1.75);
          ourAdvance = rawImpulse * 0.95;
          rivalAdvance = rawImpulse * 1.25;
        }
        turntableTorque = rawImpulse * 2.05;
      } else if (input.targetKind === 'turntable') {
        ourAdvance = rawImpulse * 1.45;
        rivalAdvance = rawImpulse * (this.stage >= 2 ? 1.05 : 0.40);
        ourChild.x += (0.0 - ourChild.x) * clamp(rawImpulse * 0.9, 0.04, 0.25);
        turntableTorque = rawImpulse * 3.1;
      } else {
        // 中央寄りの幕操作
        this.curtains.wingSlideOffset = clamp(this.curtains.wingSlideOffset + rawImpulse * 0.65, 0, 1);
        ourAdvance = rawImpulse * 1.40;
        rivalAdvance = rawImpulse * (this.stage >= 2 ? 1.10 : 0.45);
        ourChild.x += (0.0 - ourChild.x) * clamp(rawImpulse * 0.85, 0.04, 0.24);
        turntableTorque = rawImpulse * 2.35;
      }

      // 要素Aの状態変化：我が子と森の木々のラチェット前進（後退は絶対にしない）
      this._advanceSingleTree(ourChild, ourAdvance);
      this._logPropagation('CHAIN1_STEP1_STAGE_PROP_SHIFTED');

      // 回転舞台への角速度付与
      this.turntable.angularVel = clamp(this.turntable.angularVel + turntableTorque, 0, 3.6);

      // 段階に応じた他保護者の連鎖動員
      const chainScale = this.stage === 1 ? 0.35 : this.stage === 2 ? 1.15 : 1.75;
      this.rivalParents.chainMomentum = clamp(
        this.rivalParents.chainMomentum + rivalAdvance * chainScale,
        0,
        2.8
      );

      if (isOuterEdgePull) {
        // 外側引き時はクラスメイトの木々がセンター枠(laneX * 0.35)へ割り込んでくる
        for (let i = 1; i < this.trees.length; i++) {
          const tr = this.trees[i];
          tr.targetLaneX = tr.startX * 0.28;
          this._advanceSingleTree(tr, rivalAdvance * (0.65 + (i % 3) * 0.22));
        }
      }

      this._evaluateCrossEntityPropagation(0.016);
      return { accepted: true, terminalState: this.terminalState };
    }

    _advanceSingleTree(tree, amount) {
      if (amount <= 0) return;
      if (tree.status === 'LOCKED_APRON_FRONT' || tree.status === 'BLOCKED_SECOND_ROW') {
        tree.wobble = Math.min(1, tree.wobble + amount * 1.5);
        return;
      }

      // 我が子より先にクラスメイトの木々が中央最前列を埋め尽くした場合の物理ブロッキング判定
      let maxAllowedZ = 3.22;
      if (tree.isOurChild) {
        let centerBlockers = 0;
        for (let i = 1; i < this.trees.length; i++) {
          const other = this.trees[i];
          if (other.z >= 2.72 && Math.abs(other.x) < 1.18) {
            centerBlockers++;
          }
        }
        if (centerBlockers >= 4 && tree.z < 2.15) {
          maxAllowedZ = 2.05;
          tree.status = 'BLOCKED_SECOND_ROW';
        }
      }

      const prevZ = tree.z;
      tree.z = clamp(tree.z + amount * 1.12, tree.startZ, maxAllowedZ);
      if (tree.z > prevZ && tree.status === 'BACK_ROW') {
        tree.status = 'ADVANCING';
      }
      tree.x += (tree.targetLaneX - tree.x) * clamp(amount * 0.55, 0.02, 0.25);
      tree.wobble = Math.min(1, tree.wobble + amount * 2.2);

      if (tree.z >= 2.82 && tree.status !== 'BLOCKED_SECOND_ROW') {
        tree.status = 'LOCKED_APRON_FRONT';
        if (this.accumulatedApronTreeIds.indexOf(tree.id) === -1) {
          this.accumulatedApronTreeIds.push(tree.id);
        }
      }
    }

    // 過負荷破綻の3段階伝播（要素A:バトン過負荷 → 要素B:幕落下＆回転舞台ジャム → 要素C:黒子先生登場＆照明・録画停止）
    _triggerOverloadBreakdown() {
      // Step 1 -> Step 2: バトン破断から幕の斜め落下と回転舞台ロックへ伝播
      this.batten.status = 'SNAPPED_TILT';
      this.batten.tiltAngle = 0.23;
      this.curtains.status = 'DROPPED_ASKEW';
      this.curtains.dropAskewY = 1.28;
      this.turntable.status = 'CASTER_JAMMED';
      this.turntable.angularVel = 0;
      this._logPropagation('CHAIN2_STEP2_CURTAIN_DROP_AND_TURNTABLE_JAM');

      // Step 2 -> Step 3: 幕落下状態を検知して黒子先生が舞台へ飛び出し、スポット消灯・客電点灯・公式カメラ録画中止へ遷移
      if (this.curtains.status === 'DROPPED_ASKEW' && this.turntable.status === 'CASTER_JAMMED') {
        this.kurokoTeacher.visible = true;
        this.kurokoTeacher.posX = -1.85;
        this.kurokoTeacher.posZ = 2.45;
        this.kurokoTeacher.status = 'EMERGENCY_HALT';

        this.lightingState.spotlightsOn = false;
        this.lightingState.houseLightsOn = true;

        this.officialCamera.recording = false;
        this.officialCamera.hoodOpen = false;

        for (let i = 0; i < this.trees.length; i++) {
          this.trees[i].status = 'FROZEN_STARTLED';
        }

        this.permissions.canManipulateStage = false;
        this.permissions.canReplay = true;
        this.terminalState = TERMINAL_STATES.FAILURE_RIGGING_OVERLOAD;
        this._logPropagation('CHAIN2_STEP3_TEACHER_HALT_AND_CAMERA_ABORT');
      }
    }

    // 毎フレームの物理・状態伝播ステップ
    step(dt) {
      const clampedDt = clamp(dt, 0.001, 0.1);
      this.elapsedTime += clampedDt;

      if (this.terminalState !== TERMINAL_STATES.PLAYING) {
        // 終幕後の余韻アニメーション（幕閉鎖やお辞儀など、状態ID自体は不変・自動補正なし）
        if (this.terminalState === TERMINAL_STATES.FAILURE_SOLO_UNINTERRUPTED) {
          this.curtains.closeRatio = clamp(this.curtains.closeRatio + clampedDt * 0.9, 0, 1);
          this.princes[0].bowAmount = clamp(this.princes[0].bowAmount + clampedDt * 1.4, 0, 1);
        }
        return this.terminalState;
      }

      // バトン負荷の自然冷却（穏やかな操作なら絶対に破綻しない）
      if (this.batten.mechanicalStress > 0) {
        this.batten.mechanicalStress = Math.max(0, this.batten.mechanicalStress - clampedDt * 0.34);
        if (this.batten.mechanicalStress < 0.35) {
          this.batten.status = 'STABLE';
        }
      }
      this.batten.tiltAngle = this.batten.mechanicalStress * 0.12 * Math.sin(this.elapsedTime * 22);

      // 回転舞台の慣性回転と減衰
      if (this.turntable.angularVel > 0.0001) {
        this.turntable.angle += this.turntable.angularVel * clampedDt;
        this.turntable.angularVel *= Math.pow(0.18, clampedDt);
        if (this.turntable.angularVel < 0.002) this.turntable.angularVel = 0;
      }

      // 他の保護者の連鎖前進運動（段階2・段階3で他の親たちが自分の子の木をずらし始める）
      if (this.rivalParents.chainMomentum > 0.001) {
        const pushStep = this.rivalParents.chainMomentum * clampedDt * 0.85;
        const activeParentLimit = this.stage === 1 ? 2 : this.stage === 2 ? 7 : 11;
        for (let i = 1; i <= activeParentLimit; i++) {
          const tr = this.trees[i];
          tr.parentIntervening = this.stage >= 2;
          const rate = 0.55 + ((i * 37) % 10) * 0.07;
          this._advanceSingleTree(tr, pushStep * rate);
        }
        this.rivalParents.chainMomentum *= Math.pow(0.30, clampedDt);
        if (this.rivalParents.chainMomentum < 0.002) this.rivalParents.chainMomentum = 0;
      }

      // 木の揺れ減衰
      for (let i = 0; i < this.trees.length; i++) {
        this.trees[i].wobble *= Math.pow(0.16, clampedDt);
      }
      this.rivalParents.flashPulse *= Math.pow(0.12, clampedDt);

      // 要素間状態伝播の評価
      this._evaluateCrossEntityPropagation(clampedDt);

      // 無操作・放置時の独唱進行（約26秒間ほぼ無介入だと王子が最後まで歌い切ってお辞儀・閉幕）
      if (this.terminalState === TERMINAL_STATES.PLAYING) {
        this.soloSongProgress = clamp(this.soloSongProgress + clampedDt / 26.0, 0, 1.05);
        const ourProgress = (this.trees[0].z - this.trees[0].startZ) / (3.22 - this.trees[0].startZ);
        if (this.soloSongProgress >= 1.0 && ourProgress < 0.32 && this.accumulatedBackstagePrinceIds.length === 0) {
          this.princes[0].status = 'BOWING_FINALE';
          this.curtains.status = 'CLOSED_CURTAIN_CALL';
          this.curtains.closeRatio = 0.85;
          this.trees[0].status = 'HIDDEN_BEHIND_CURTAIN';
          this.officialCamera.starFramed = false;
          this.permissions.canManipulateStage = false;
          this.permissions.canReplay = true;
          this.terminalState = TERMINAL_STATES.FAILURE_SOLO_UNINTERRUPTED;
        }
      }

      return this.terminalState;
    }

    // 伝播チェーン1：
    // 要素A(木々の前進位置・回転舞台角) → 要素B(独唱中の王子の裏送り状態遷移＆蓄積2増加) → 要素C(客席保護者の参戦＆段階エスカレーション＆終幕分岐)
    _evaluateCrossEntityPropagation(dt) {
      this._updateDerivedPositions();

      const ourChild = this.trees[0];
      const ourNormZ = clamp((ourChild.z - ourChild.startZ) / (3.22 - ourChild.startZ), 0, 1);

      // 公式カメラ画角における我が子の映り込みスコア計算（前に出て中央に近いほど高く、前に他の木が被ると低下）
      const centerFactor = clamp(1.0 - Math.abs(ourChild.x) / 2.6, 0.15, 1.0);
      let occlusionPenalty = 0;
      for (let i = 1; i < this.trees.length; i++) {
        const other = this.trees[i];
        if (other.z > ourChild.z + 0.32 && Math.abs(other.x - ourChild.x) < 0.78) {
          occlusionPenalty += 0.22;
        }
      }
      this.officialCamera.ourChildVisibility = clamp(
        (0.14 + ourNormZ * 0.88) * centerFactor - occlusionPenalty,
        0.06,
        1.0
      );

      // 現在表で歌っている王子の裏送り判定（要素Aの木々の圧迫＋回転舞台回転 → 要素Bの王子ステータス遷移）
      const currentPrinceIdx = this.stage - 1;
      const activePrince = this.princes[currentPrinceIdx];
      if (activePrince && activePrince.activeOnStage && activePrince.status !== 'SENT_BACKSTAGE') {
        // 森が前へ迫るほど回転舞台上の王子が端・裏へ押し出される圧力が増す
        let forestPressure = 0;
        for (let i = 0; i < this.trees.length; i++) {
          if (this.trees[i].z > -1.0) {
            forestPressure += (this.trees[i].z + 1.0) * 0.08;
          }
        }
        if (forestPressure > 0.35 && this.turntable.angularVel > 0.01) {
          activePrince.localAngle += forestPressure * dt * 1.35;
        }

        this._updateDerivedPositions();

        if (activePrince.worldZ < 0.25 && activePrince.status === 'SINGING_FRONT') {
          activePrince.status = 'PUSHED_SIDE';
        }

        // 王子が回転舞台の裏半分(worldZ <= -0.82)または森の奥へ完全に追いやられたら蓄積2へ登録！
        const stageThresholdZ = this.stage === 1 ? -0.55 : this.stage === 2 ? -0.62 : -0.68;
        const requiredForestAdvance = this.stage === 1 ? 0.34 : this.stage === 2 ? 0.64 : 0.88;
        let maxAnyTreeNorm = ourNormZ;
        for (let i = 1; i < this.trees.length; i++) {
          const nz = (this.trees[i].z - this.trees[i].startZ) / (3.22 - this.trees[i].startZ);
          if (nz > maxAnyTreeNorm) maxAnyTreeNorm = nz;
        }

        if (activePrince.worldZ <= stageThresholdZ || maxAnyTreeNorm >= requiredForestAdvance + 0.08) {
          activePrince.status = 'SENT_BACKSTAGE';
          // 回転舞台の裏側ポケットに物理配置して消えずに歌い続けさせる
          activePrince.localAngle = Math.PI - this.turntable.angle + (currentPrinceIdx - 1) * 0.42;
          activePrince.radialDist = 1.68;
          if (this.accumulatedBackstagePrinceIds.indexOf(activePrince.id) === -1) {
            this.accumulatedBackstagePrinceIds.push(activePrince.id);
          }
          this._logPropagation('CHAIN1_STEP2_PRINCE_EXILED_BACKSTAGE');
          this._updateDerivedPositions();

          // 要素B(王子の裏送り完了) ＆ 我が子のカメラ露出上昇 → 要素C(次段階エスカレーション＆他の保護者全員稼働)
          if (this.stage === 1) {
            this.stage = 2;
            this.rivalParents.activeCount = 18;
            this.rivalParents.flashPulse = 1.0;
            this.rivalParents.chainMomentum = Math.max(this.rivalParents.chainMomentum, 0.65);
            // 第2段階の王子が回転舞台の表側へ登場
            const p2 = this.princes[1];
            p2.activeOnStage = true;
            p2.localAngle = -this.turntable.angle + 0.18;
            p2.status = 'SINGING_FRONT';
            this._logPropagation('CHAIN1_STEP3_RIVAL_PARENTS_JOIN_STAGE2');
          } else if (this.stage === 2) {
            this.stage = 3;
            this.rivalParents.activeCount = SPEC_COUNTS.INSTANCED_AUDIENCE_PARENTS;
            this.rivalParents.flashPulse = 1.0;
            this.rivalParents.chainMomentum = Math.max(this.rivalParents.chainMomentum, 1.05);
            // 第3段階の王子が登場
            const p3 = this.princes[2];
            p3.activeOnStage = true;
            p3.localAngle = -this.turntable.angle - 0.16;
            p3.status = 'SINGING_FRONT';
            this._logPropagation('CHAIN1_STEP3_ALL_PARENTS_FRENZY_STAGE3');
          }
        }
      }

      // 第3段階クライマックス到達判定：3人の主役全員が裏へ送られ、最前列に森が密集したら決着！
      if (
        this.stage === 3 &&
        this.accumulatedBackstagePrinceIds.length >= SPEC_COUNTS.PRINCE_SOLOISTS &&
        this.accumulatedApronTreeIds.length >= 6
      ) {
        // 残りの森の木々も最前列エプロン際へ揃って押し出し、最後の王子が森の隙間から顔を出して歌う位置へ！
        const leadGapPrince = this.princes[2];
        leadGapPrince.status = 'PEEKING_THROUGH_GAP';

        // 我が子がセンター最前列に立てたか、他の保護者の木々にセンターを塞がれたかで排他的に到達状態が分岐！
        const ourInPrimeFront =
          ourChild.z >= 2.68 &&
          Math.abs(ourChild.x) <= 1.18 &&
          ourChild.status !== 'BLOCKED_SECOND_ROW' &&
          this.officialCamera.ourChildVisibility >= 0.52;

        if (ourInPrimeFront) {
          ourChild.z = 3.18;
          ourChild.x = clamp(ourChild.x, -0.45, 0.45);
          ourChild.status = 'LOCKED_APRON_FRONT';
          if (this.accumulatedApronTreeIds.indexOf(0) === -1) {
            this.accumulatedApronTreeIds.push(0);
          }
          // 隙間から歌う王子は我が子のすぐ隣の木の隙間から顔だけ覗かせて歌う
          leadGapPrince.worldX = ourChild.x + (ourChild.x >= 0 ? -0.58 : 0.58);
          leadGapPrince.worldZ = 2.72;

          this.turntable.status = 'LOCKED_FINALE';
          this.lightingState.finaleSparkle = true;
          this.officialCamera.starFramed = true;
          this.officialCamera.ourChildVisibility = 0.96;
          this.permissions.canManipulateStage = false;
          this.permissions.canReplay = true;
          this.terminalState = TERMINAL_STATES.ENDING_STAR_FOREST_GAP;
        } else {
          ourChild.status = 'BLOCKED_SECOND_ROW';
          ourChild.z = Math.min(ourChild.z, 2.02);
          leadGapPrince.worldX = 0.52;
          leadGapPrince.worldZ = 2.72;

          this.turntable.status = 'LOCKED_FINALE';
          this.lightingState.finaleSparkle = false;
          this.officialCamera.starFramed = false;
          this.rivalParents.flashPulse = 1.0;
          this.permissions.canManipulateStage = false;
          this.permissions.canReplay = true;
          this.terminalState = TERMINAL_STATES.ENDING_CROWDED_RIVAL_FOREST;
        }
      }
    }

    _updateDerivedPositions() {
      for (let i = 0; i < this.princes.length; i++) {
        const p = this.princes[i];
        if (p.status === 'PEEKING_THROUGH_GAP') {
          continue;
        }
        if (p.status === 'SENT_BACKSTAGE') {
          // 回転舞台の裏側（z < -1.1）に3人が肩を並べて物理的に溜まり続ける
          const slotIdx = this.accumulatedBackstagePrinceIds.indexOf(p.id);
          const backAng = Math.PI + (slotIdx - 1) * 0.36 + Math.sin(this.turntable.angle * 0.35) * 0.14;
          p.worldX = Math.sin(backAng) * 1.75;
          p.worldZ = Math.cos(backAng) * 1.65 - 0.35;
        } else {
          const totalAng = p.localAngle + this.turntable.angle;
          p.worldX = Math.sin(totalAng) * p.radialDist;
          p.worldZ = Math.cos(totalAng) * p.radialDist;
        }
      }
    }
  }

  // 【インタラクティブ実装の完了条件4】
  // 有効入力範囲内の異なる具体的入力値を条件式に代入し、排他的な到達状態IDと構造変化を検証するアサーション関数
  function verifyInteractiveStates() {
    const cases = [];

    // ケース1：無操作（最小入力 dragDelta = 0, dragVelocity = 0）→ FAILURE_SOLO_UNINTERRUPTED
    {
      const sim = new GameSimulation();
      for (let t = 0; t < 280; t++) {
        sim.step(0.1);
        if (sim.terminalState !== TERMINAL_STATES.PLAYING) break;
      }
      cases.push({
        caseId: 'CASE_1_IDLE_NO_INTERVENTION',
        concreteInput: { targetKind: 'none', ndcX: 0.0, dragDelta: 0.0, dragVelocity: 0.0 },
        conditionExpr: 'soloSongProgress >= 1.0 && ourProgress < 0.32 && accumulatedBackstagePrinceIds.length === 0',
        reachedStateId: sim.terminalState,
        expectedStateId: TERMINAL_STATES.FAILURE_SOLO_UNINTERRUPTED,
        passed:
          sim.terminalState === TERMINAL_STATES.FAILURE_SOLO_UNINTERRUPTED &&
          sim.curtains.status === 'CLOSED_CURTAIN_CALL' &&
          sim.trees[0].status === 'HIDDEN_BEHIND_CURTAIN' &&
          !sim.permissions.canManipulateStage,
        structuralChange: {
          curtainStatus: sim.curtains.status,
          ourChildStatus: sim.trees[0].status,
          backstagePrinces: sim.accumulatedBackstagePrinceIds.length,
          canManipulateStage: sim.permissions.canManipulateStage
        }
      });
    }

    // ケース2：適度な中央ドラッグ（範囲中央 dragDelta = 0.22, dragVelocity = 0.75, ndcX = 0.05）→ ENDING_STAR_FOREST_GAP
    {
      const sim = new GameSimulation();
      for (let stepIdx = 0; stepIdx < 36; stepIdx++) {
        sim.applyPlayerInput({
          targetKind: stepIdx % 3 === 0 ? 'tree' : stepIdx % 3 === 1 ? 'turntable' : 'curtain',
          targetTreeId: 0,
          ndcX: 0.05,
          ndcY: -0.1,
          dragDelta: 0.22,
          dragVelocity: 0.75,
          isTap: false
        });
        sim.step(0.12);
        if (sim.terminalState !== TERMINAL_STATES.PLAYING) break;
      }
      cases.push({
        caseId: 'CASE_2_STEADY_CENTER_STAGE_SHIFT',
        concreteInput: { targetKind: 'tree/turntable/curtain', ndcX: 0.05, dragDelta: 0.22, dragVelocity: 0.75 },
        conditionExpr: 'stage === 3 && accumulatedBackstagePrinceIds.length >= 3 && ourChild.z >= 2.68 && |ourChild.x| <= 1.18',
        reachedStateId: sim.terminalState,
        expectedStateId: TERMINAL_STATES.ENDING_STAR_FOREST_GAP,
        passed:
          sim.terminalState === TERMINAL_STATES.ENDING_STAR_FOREST_GAP &&
          sim.officialCamera.starFramed === true &&
          sim.princes[2].status === 'PEEKING_THROUGH_GAP' &&
          sim.accumulatedBackstagePrinceIds.length === 3 &&
          sim.propagationTrace.indexOf('CHAIN1_STEP3_ALL_PARENTS_FRENZY_STAGE3') !== -1,
        structuralChange: {
          ourChildStatus: sim.trees[0].status,
          leadPrinceStatus: sim.princes[2].status,
          apronTreesAccumulated: sim.accumulatedApronTreeIds.length,
          backstagePrincesAccumulated: sim.accumulatedBackstagePrinceIds.length,
          starFramed: sim.officialCamera.starFramed
        }
      });
    }

    // ケース3：過負荷高速ドラッグ（最大速度域 dragDelta = 0.45, dragVelocity = 3.20）→ FAILURE_RIGGING_OVERLOAD
    {
      const sim = new GameSimulation();
      for (let stepIdx = 0; stepIdx < 6; stepIdx++) {
        sim.applyPlayerInput({
          targetKind: 'curtain',
          ndcX: -0.2,
          ndcY: 0.2,
          dragDelta: 0.45,
          dragVelocity: 3.20,
          isTap: false
        });
        if (sim.terminalState !== TERMINAL_STATES.PLAYING) break;
      }
      cases.push({
        caseId: 'CASE_3_HIGH_VELOCITY_RIGGING_OVERLOAD',
        concreteInput: { targetKind: 'curtain', ndcX: -0.2, dragDelta: 0.45, dragVelocity: 3.20 },
        conditionExpr: 'dragVelocity >= 1.85 -> batten.mechanicalStress >= 1.0 -> curtains.status === DROPPED_ASKEW',
        reachedStateId: sim.terminalState,
        expectedStateId: TERMINAL_STATES.FAILURE_RIGGING_OVERLOAD,
        passed:
          sim.terminalState === TERMINAL_STATES.FAILURE_RIGGING_OVERLOAD &&
          sim.kurokoTeacher.visible === true &&
          sim.lightingState.spotlightsOn === false &&
          sim.lightingState.houseLightsOn === true &&
          sim.officialCamera.recording === false,
        structuralChange: {
          battenStatus: sim.batten.status,
          curtainStatus: sim.curtains.status,
          turntableStatus: sim.turntable.status,
          kurokoTeacherVisible: sim.kurokoTeacher.visible,
          cameraRecording: sim.officialCamera.recording
        }
      });
    }

    // ケース4：外側袖幕のみの偏り操作（ndcX = 0.88, targetKind = 'curtain', dragDelta = 0.20, dragVelocity = 0.70）→ ENDING_CROWDED_RIVAL_FOREST
    {
      const sim = new GameSimulation();
      for (let stepIdx = 0; stepIdx < 40; stepIdx++) {
        sim.applyPlayerInput({
          targetKind: 'curtain',
          ndcX: 0.88,
          ndcY: 0.0,
          dragDelta: 0.20,
          dragVelocity: 0.70,
          isTap: false
        });
        sim.step(0.12);
        if (sim.terminalState !== TERMINAL_STATES.PLAYING) break;
      }
      cases.push({
        caseId: 'CASE_4_OUTER_WING_ONLY_RIVAL_CROWD_TAKEOVER',
        concreteInput: { targetKind: 'curtain', ndcX: 0.88, dragDelta: 0.20, dragVelocity: 0.70 },
        conditionExpr: '|ndcX| > 0.62 && targetKind === curtain -> centerBlockers >= 4 -> ourChild.status === BLOCKED_SECOND_ROW',
        reachedStateId: sim.terminalState,
        expectedStateId: TERMINAL_STATES.ENDING_CROWDED_RIVAL_FOREST,
        passed:
          sim.terminalState === TERMINAL_STATES.ENDING_CROWDED_RIVAL_FOREST &&
          sim.trees[0].status === 'BLOCKED_SECOND_ROW' &&
          sim.officialCamera.starFramed === false,
        structuralChange: {
          ourChildStatus: sim.trees[0].status,
          starFramed: sim.officialCamera.starFramed,
          apronTreesAccumulated: sim.accumulatedApronTreeIds.length
        }
      });
    }

    const distinctReached = new Set(cases.map((c) => c.reachedStateId));
    return {
      allPassed: cases.every((c) => c.passed) && distinctReached.size === 4,
      distinctTerminalStateCount: distinctReached.size,
      cases: cases
    };
  }

  global.StageStateEngine = {
    SPEC_COUNTS: SPEC_COUNTS,
    TERMINAL_STATES: TERMINAL_STATES,
    GameSimulation: GameSimulation,
    verifyInteractiveStates: verifyInteractiveStates
  };
  global.__verifyInteractiveStates = verifyInteractiveStates;
})(window);
