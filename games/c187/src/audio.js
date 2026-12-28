// src/audio.js
// Procedural Web Audio API synthesizer (zero external audio files, unlocked on first pointer gesture).
(function (global) {
  'use strict';

  const SoundFX = {
    ctx: null,
    muted: false,
    lastPipeTime: 0,

    unlock: function () {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          this.ctx = new AC();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    },

    toggleMute: function () {
      this.unlock();
      this.muted = !this.muted;
      return this.muted;
    },

    _tone: function (freqStart, freqEnd, dur, type, gainPeak, delay) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime + (delay || 0);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(Math.max(30, freqStart), now);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak || 0.14, now + Math.min(0.02, dur * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    },

    // Soft cream piping puff while dragging
    playPipeTick: function () {
      if (this.muted || !this.ctx) return;
      const t = performance.now();
      if (t - this.lastPipeTime < 55) return;
      this.lastPipeTime = t;
      this._tone(280 + Math.random() * 70, 340 + Math.random() * 80, 0.05, 'triangle', 0.045, 0);
    },

    // Ascending melodic *boing!* when a topping joins the connected cluster
    playLinkSnap: function (clusterCount, totalCount) {
      const ratio = Math.min(1, clusterCount / Math.max(1, totalCount));
      const baseFreq = 360 * Math.pow(2, ratio * 1.15);
      this._tone(baseFreq * 0.85, baseFreq * 1.25, 0.13, 'sine', 0.14, 0);
      if (clusterCount === totalCount) {
        // Sparkle triad when 100% of toppings on the dish are linked into "1 bite"!
        this._tone(523.25, 523.25, 0.18, 'triangle', 0.12, 0.05);
        this._tone(659.25, 659.25, 0.20, 'triangle', 0.12, 0.11);
        this._tone(783.99, 1046.5, 0.28, 'sine', 0.15, 0.17);
      }
    },

    // Comical stretchy hoist sound as connected toppings lift off in one sagging catenary chain
    playBigHeistLift: function (isFullSweep) {
      this._tone(190, isFullSweep ? 580 : 340, 0.52, 'sine', 0.16, 0);
      this._tone(240, isFullSweep ? 720 : 410, 0.48, 'triangle', 0.09, 0.06);
    },

    // Plump landing on player saucer + crumbly bridge collapse into side tray
    playSaucerStackAndBridgeCrumble: function (count) {
      const pops = Math.min(7, Math.max(2, Math.ceil(count / 4)));
      for (let i = 0; i < pops; i++) {
        this._tone(240 + i * 45, 170 + i * 30, 0.09, 'sine', 0.11, i * 0.045);
      }
      // Bridge crumble patter
      for (let j = 0; j < 4; j++) {
        this._tone(420 - j * 45, 180, 0.07, 'triangle', 0.065, 0.16 + j * 0.05);
      }
    },

    // Glass cloche descent & lock sound when 1-bite used up on incomplete cluster
    playClocheSealFail: function () {
      this._tone(440, 220, 0.24, 'triangle', 0.14, 0);
      this._tone(310, 195, 0.30, 'sine', 0.13, 0.14);
    },

    // Metallic clink / slump when fork whiffs or unanchored bridge slumps off rim
    playForkWhiffFail: function () {
      this._tone(1180, 960, 0.14, 'sine', 0.11, 0);
      this._tone(185, 110, 0.22, 'sawtooth', 0.06, 0.05);
    },

    // Golden patisserie service bell *DING!*
    playServiceBell: function () {
      this._tone(1318.5, 1318.5, 0.55, 'sine', 0.16, 0);
      this._tone(2637.0, 2630.0, 0.42, 'sine', 0.08, 0.01);
    }
  };

  global.AudioFX = SoundFX;
})(window);
