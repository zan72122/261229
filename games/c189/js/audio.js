/* ============================================================================
 * audio.js
 * 初回タッチで解禁されるプロシージャルWebAudio音響シンセサイザー（外部音声ファイル不使用）
 * - 王子の独唱メロディ（回転舞台の裏へ送られるとローパスフィルタで少しこもった歌声になり、複数人で輪唱化）
 * - 木の台車ラチェット音・ベルベット幕の衣擦れ音・吊りバトンのきしみ警告音・終幕ファンファーレ/拍手
 * ============================================================================ */
(function (global) {
  'use strict';

  function createStageAudioController() {
    let ctx = null;
    let masterGain = null;
    let voiceFilter = null;
    let voiceGain = null;
    let muted = false;
    let unlocked = false;
    let melodyTimer = 0;
    let noteIndex = 0;

    // 学芸会の王子独唱らしい温かく牧歌的なペンタトニック〜クラシカル旋律（MIDIノート番号）
    const soloMelody = [67, 71, 74, 76, 74, 71, 72, 69, 67, 69, 71, 74, 79, 78, 76, 74];

    function midiToHz(m) {
      return 440 * Math.pow(2, (m - 69) / 12);
    }

    function unlock() {
      if (unlocked) {
        if (ctx && ctx.state === 'suspended') {
          ctx.resume();
        }
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0.0 : 0.34;
      masterGain.connect(ctx.destination);

      voiceFilter = ctx.createBiquadFilter();
      voiceFilter.type = 'lowpass';
      voiceFilter.frequency.value = 2600;
      voiceFilter.Q.value = 1.4;

      voiceGain = ctx.createGain();
      voiceGain.gain.value = 0.55;
      voiceFilter.connect(voiceGain);
      voiceGain.connect(masterGain);

      unlocked = true;
    }

    function setMuted(m) {
      muted = !!m;
      if (masterGain && ctx) {
        masterGain.gain.setTargetAtTime(muted ? 0.0 : 0.34, ctx.currentTime, 0.04);
      }
      return muted;
    }

    function toggleMute() {
      unlock();
      return setMuted(!muted);
    }

    // 王子の独唱ノート発音（ビブラート付きボーイ・ソプラノ／リコーダー風音色）
    function playVocalNote(freq, dur, delaySec, gainScale) {
      if (!unlocked || muted || !ctx) return;
      const now = ctx.currentTime + (delaySec || 0);
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const vib = ctx.createOscillator();
      const vibGain = ctx.createGain();
      const env = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      sub.type = 'sine';
      sub.frequency.setValueAtTime(freq * 2, now);

      vib.frequency.setValueAtTime(5.3, now);
      vibGain.gain.setValueAtTime(freq * 0.012, now);
      vib.connect(vibGain);
      vibGain.connect(osc.frequency);

      const subGain = ctx.createGain();
      subGain.gain.value = 0.18;
      sub.connect(subGain);

      const peak = 0.22 * (gainScale || 1.0);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.06);
      env.gain.exponentialRampToValueAtTime(0.0008, now + dur);

      osc.connect(env);
      subGain.connect(env);
      env.connect(voiceFilter);

      osc.start(now);
      sub.start(now);
      vib.start(now);
      osc.stop(now + dur + 0.03);
      sub.stop(now + dur + 0.03);
      vib.stop(now + dur + 0.03);
    }

    // 舞台装置（木の台車・回転舞台・幕）をずらした時の心地よい木工ラチェット＆衣擦れ効果音
    function playMechanismShift(kind, stressLevel) {
      if (!unlocked || muted || !ctx) return;
      const now = ctx.currentTime;

      if (kind === 'curtain') {
        // ベルベット幕の柔らかいシュッという衣擦れノイズ
        const bufSize = Math.floor(ctx.sampleRate * 0.12);
        const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
          ch[i] = (Math.random() * 2 - 1) * Math.sin((i / bufSize) * Math.PI);
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 900;
        bp.Q.value = 1.2;
        const g = ctx.createGain();
        g.gain.value = 0.18;
        src.connect(bp);
        bp.connect(g);
        g.connect(masterGain);
        src.start(now);
      } else {
        // 木製キャスターとラチェットのコロコロ・コトッという木の温もり音
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        const baseF = kind === 'turntable' ? 145 : 215 + Math.random() * 45;
        osc.frequency.setValueAtTime(baseF, now);
        osc.frequency.exponentialRampToValueAtTime(baseF * 0.62, now + 0.065);
        g.gain.setValueAtTime(0.22, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(now);
        osc.stop(now + 0.08);
      }

      // 過負荷ぎみの高速操作時は木製バトンのきしみ警告音を重ねる
      if (stressLevel > 0.45) {
        const creak = ctx.createOscillator();
        const cg = ctx.createGain();
        creak.type = 'sawtooth';
        creak.frequency.setValueAtTime(110 + stressLevel * 90, now);
        creak.frequency.linearRampToValueAtTime(85, now + 0.11);
        cg.gain.setValueAtTime(0.09 * stressLevel, now);
        cg.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        creak.connect(cg);
        cg.connect(masterGain);
        creak.start(now);
        creak.stop(now + 0.13);
      }
    }

    // 段階エスカレーションまたは到達状態決定時のジングル
    function playEventCue(cueType) {
      if (!unlocked || muted || !ctx) return;
      const now = ctx.currentTime;
      if (cueType === 'STAGE_UP') {
        const notes = [72, 76, 79];
        for (let i = 0; i < notes.length; i++) {
          playVocalNote(midiToHz(notes[i]), 0.24, i * 0.07, 0.85);
        }
      } else if (cueType === 'STAR_ENDING') {
        const chord = [67, 71, 74, 79, 83];
        for (let i = 0; i < chord.length; i++) {
          playVocalNote(midiToHz(chord[i]), 0.75, i * 0.08, 1.0);
        }
      } else if (cueType === 'CROWD_ENDING') {
        const chord = [65, 69, 72, 76];
        for (let i = 0; i < chord.length; i++) {
          playVocalNote(midiToHz(chord[i]), 0.55, i * 0.09, 0.8);
        }
      } else if (cueType === 'OVERLOAD_FAIL') {
        // 拍子木のカーン！という乾いた木音とバトン停止音
        const clack = ctx.createOscillator();
        const g = ctx.createGain();
        clack.type = 'square';
        clack.frequency.setValueAtTime(820, now);
        clack.frequency.exponentialRampToValueAtTime(260, now + 0.14);
        g.gain.setValueAtTime(0.26, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        clack.connect(g);
        g.connect(masterGain);
        clack.start(now);
        clack.stop(now + 0.17);
      } else if (cueType === 'SOLO_END') {
        playVocalNote(midiToHz(67), 0.7, 0, 0.75);
      }
    }

    // 毎フレームの独唱ループ更新（王子が裏へ送られると歌声がこもり、隙間から顔を出すと再び澄んで響く！）
    function update(sim, dt) {
      if (!unlocked || muted || !ctx) return;
      if (
        sim.terminalState === sim.STATES.FAILURE_RIGGING_OVERLOAD ||
        sim.terminalState === sim.STATES.FAILURE_SOLO_UNINTERRUPTED
      ) {
        return;
      }

      const activePrince = sim.princes[Math.min(sim.stage - 1, sim.princes.length - 1)];
      let cutoff = 2500;
      if (sim.terminalState === sim.STATES.ENDING_STAR_FOREST_GAP) {
        cutoff = 2900;
      } else if (activePrince && activePrince.worldZ < 0.0) {
        // 回転舞台の裏側へ回るほど衝立と森に遮られて滑らかにこもる音響演出
        cutoff = THREE.MathUtils.clamp(2400 + activePrince.worldZ * 950, 720, 2500);
      }
      voiceFilter.frequency.setTargetAtTime(cutoff, ctx.currentTime, 0.08);

      melodyTimer += dt;
      const stepInterval = sim.stage === 3 ? 0.42 : 0.50;
      if (melodyTimer >= stepInterval) {
        melodyTimer -= stepInterval;
        const m = soloMelody[noteIndex % soloMelody.length];
        noteIndex++;
        playVocalNote(midiToHz(m), stepInterval * 0.92, 0, 0.9);

        // 裏に溜まった王子たちも小さな声で輪唱ハモリを続けている！
        if (sim.accumulatedBackstagePrinceIds.length >= 1) {
          const harm = soloMelody[(noteIndex + 2) % soloMelody.length] - 12;
          playVocalNote(midiToHz(harm), stepInterval * 0.85, 0.06, 0.42);
        }
      }
    }

    return {
      unlock: unlock,
      toggleMute: toggleMute,
      isMuted: function () {
        return muted;
      },
      playMechanismShift: playMechanismShift,
      playEventCue: playEventCue,
      update: update
    };
  }

  global.StageAudio = {
    createStageAudioController: createStageAudioController
  };
})(window);
