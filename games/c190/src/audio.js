/**
 * Wordless Procedural WebAudio Engine
 * - Unlocks cleanly on first user gesture
 * - Ornament placement SFX is ALWAYS joyful, sparkling & cute (never a warning buzzer or discord!)
 * - Dual-layer ambient soundscape:
 *     Layer 1 (Castle Music Box): grows brighter, richer & more echoey as castleDetailLevel increases
 *     Layer 2 (Town Livelihood): warm woodwind hum, water trickle & cozy pulse that quietly fade to silence
 *                                as townDetailLevel drops to 0, leaving only wind and hollow music-box chimes
 */
(function (global) {
  'use strict';

  function createAudioEngine() {
    var ctx = null;
    var muted = false;
    var started = false;
    var loopTimer = null;
    var stepCounter = 0;

    var castleLevelRatio = 0.0; // 0..1
    var townAliveRatio = 1.0;   // 1..0
    var currentPhase = 'PLAYING';

    var masterGain = null;
    var townDroneGain = null;
    var windGain = null;

    // Pentatonic / Lydian music-box notes (Hz)
    var CASTLE_NOTES = [523.25, 659.25, 783.99, 987.77, 1046.50, 1174.66, 1318.51, 1567.98];
    var TOWN_NOTES = [261.63, 293.66, 329.63, 392.00, 440.00, 392.00, 329.63, 293.66];

    function ensureContext() {
      if (ctx) {
        if (ctx.state === 'suspended') {
          ctx.resume().catch(function () {});
        }
        return true;
      }
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return false;

      try {
        ctx = new AudioCtx();
        masterGain = ctx.createGain();
        masterGain.gain.value = muted ? 0.0 : 0.45;
        masterGain.connect(ctx.destination);

        // Soft filtered pink-ish noise buffer for town water trickle & lonely night wind
        var bufSize = ctx.sampleRate * 2;
        var noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        var data = noiseBuf.getChannelData(0);
        var b0 = 0, b1 = 0, b2 = 0;
        for (var i = 0; i < bufSize; i++) {
          var white = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.950 * b2 + white * 0.048;
          data[i] = (b0 + b1 + b2) * 0.35;
        }

        // Town warm water/hearth murmur
        var townNoise = ctx.createBufferSource();
        townNoise.buffer = noiseBuf;
        townNoise.loop = true;
        var townFilter = ctx.createBiquadFilter();
        townFilter.type = 'bandpass';
        townFilter.frequency.value = 540;
        townFilter.Q.value = 1.4;
        townDroneGain = ctx.createGain();
        townDroneGain.gain.value = 0.08;
        townNoise.connect(townFilter);
        townFilter.connect(townDroneGain);
        townDroneGain.connect(masterGain);
        townNoise.start();

        // Lonely wind layer (rises subtly as town becomes empty)
        var windNoise = ctx.createBufferSource();
        windNoise.buffer = noiseBuf;
        windNoise.loop = true;
        var windFilter = ctx.createBiquadFilter();
        windFilter.type = 'lowpass';
        windFilter.frequency.value = 290;
        windGain = ctx.createGain();
        windGain.gain.value = 0.005;
        windNoise.connect(windFilter);
        windFilter.connect(windGain);
        windGain.connect(masterGain);
        windNoise.start();

        started = true;
        startAmbientSequencer();
        return true;
      } catch (e) {
        return false;
      }
    }

    function playTone(freq, type, startTime, duration, peakGain, detuneCents) {
      if (!ctx || muted) return;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      if (detuneCents) osc.detune.setValueAtTime(detuneCents, startTime);

      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(peakGain, startTime + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(g);
      g.connect(masterGain);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.03);
    }

    function startAmbientSequencer() {
      if (loopTimer) clearInterval(loopTimer);
      loopTimer = setInterval(function () {
        if (!ctx || muted || ctx.state !== 'running') return;
        var now = ctx.currentTime;
        var idx = stepCounter % 8;
        stepCounter += 1;

        // Layer 1: Castle Music Box (gains notes and crystalline upper harmonics with castleLevelRatio)
        var castleBaseGain = 0.028 + castleLevelRatio * 0.075;
        var cFreq = CASTLE_NOTES[(idx * 3 + Math.floor(stepCounter / 8)) % CASTLE_NOTES.length];
        playTone(cFreq, 'sine', now, 0.75 + castleLevelRatio * 0.65, castleBaseGain, 0);
        if (castleLevelRatio > 0.25) {
          playTone(cFreq * 2, 'sine', now + 0.01, 0.55, castleBaseGain * 0.36, 4);
        }
        if (castleLevelRatio > 0.65 && idx % 2 === 0) {
          var shimmer = CASTLE_NOTES[(idx + 4) % CASTLE_NOTES.length] * 2;
          playTone(shimmer, 'triangle', now + 0.22, 0.45, castleBaseGain * 0.28, -3);
        }

        // Layer 2: Town Warm Livelihood (warm wooden flute/accordion fades out as townAliveRatio -> 0)
        if (townAliveRatio > 0.04 && idx % 2 === 0) {
          var tFreq = TOWN_NOTES[(idx + Math.floor(stepCounter / 4)) % TOWN_NOTES.length];
          var townGain = 0.068 * townAliveRatio;
          playTone(tFreq, 'triangle', now + 0.06, 0.52, townGain, 0);
          if (townAliveRatio > 0.5) {
            playTone(tFreq * 1.5, 'sine', now + 0.14, 0.36, townGain * 0.42, 0);
          }
        }
      }, 480);
    }

    function updateMixFromState(state) {
      castleLevelRatio = state.maxOrnaments > 0 ? (state.castleDetailLevel / state.maxOrnaments) : 0;
      townAliveRatio = state.shopCount > 0 ? (state.litShopCount / state.shopCount) : 1;
      currentPhase = state.phase;

      if (ctx && townDroneGain && windGain) {
        var now = ctx.currentTime;
        townDroneGain.gain.setTargetAtTime(0.09 * townAliveRatio, now, 0.25);
        var targetWind = currentPhase === 'TERMINAL_BLACKOUT_FAILURE'
          ? 0.095
          : (0.008 + (1.0 - townAliveRatio) * 0.055);
        windGain.gain.setTargetAtTime(targetWind, now, 0.35);
      }
    }

    /**
     * Cute glittering chime played whenever ANY ornament is added (zero alarm/punishment sound!).
     * Only a faint, almost imperceptible distant wooden settle sits far underneath.
     */
    function playCuteOrnamentChime(stepIndex) {
      if (!ensureContext() || muted) return;
      var now = ctx.currentTime;
      var arp = [659.25, 783.99, 987.77, 1318.51, 1567.98];
      var pitchShift = 1 + ((stepIndex || 0) % 4) * 0.03;

      for (var i = 0; i < arp.length; i++) {
        var t = now + i * 0.052;
        var f = arp[i] * pitchShift;
        playTone(f, 'sine', t, 0.42, 0.11, 0);
        playTone(f * 2, 'triangle', t + 0.01, 0.25, 0.038, 5);
      }

      // Extremely quiet distant timber settle (-28dB underneath the bright chime)
      playTone(92, 'triangle', now + 0.12, 0.16, 0.018, -12);
    }

    function playTiaraCrownChime(isHarmony) {
      if (!ensureContext() || muted) return;
      var now = ctx.currentTime;
      var chord = isHarmony
        ? [523.25, 659.25, 783.99, 1046.50, 1318.51]
        : [523.25, 622.25, 783.99, 1046.50];
      for (var i = 0; i < chord.length; i++) {
        playTone(chord[i], 'sine', now + i * 0.08, 1.4, 0.12, 0);
        playTone(chord[i] * 2, 'sine', now + i * 0.08 + 0.02, 0.9, 0.035, 3);
      }
    }

    function playSoftBounce() {
      if (!ensureContext() || muted) return;
      var now = ctx.currentTime;
      playTone(380, 'sine', now, 0.12, 0.05, 0);
      playTone(310, 'sine', now + 0.06, 0.14, 0.04, 0);
    }

    function toggleMute() {
      ensureContext();
      muted = !muted;
      if (ctx && masterGain) {
        masterGain.gain.setTargetAtTime(muted ? 0.0 : 0.45, ctx.currentTime, 0.06);
      }
      return muted;
    }

    return {
      unlock: ensureContext,
      updateMixFromState: updateMixFromState,
      playCuteOrnamentChime: playCuteOrnamentChime,
      playTiaraCrownChime: playTiaraCrownChime,
      playSoftBounce: playSoftBounce,
      toggleMute: toggleMute,
      isMuted: function () { return muted; },
      isStarted: function () { return started; }
    };
  }

  global.GameAudio = {
    createAudioEngine: createAudioEngine
  };
})(window);
