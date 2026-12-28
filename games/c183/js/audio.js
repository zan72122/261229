/**
 * js/audio.js
 * Procedural WebAudio Synthesizer (Zero external sound files; unlocked on first user gesture)
 * Synthesizes gentle pizzicato sneaky mouse BGM, comical giant snore, squeaks, chimes,
 * crayon/tickle pranks, bubble pop, giant sneeze, belly laugh, and slapstick chase rhythm.
 */
(function (global) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.unlocked = false;
      this.master = null;
      this.bgmTimer = null;
      this.noteIdx = 0;
    }

    unlock() {
      if (this.unlocked && this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0.0 : 0.42;
      this.master.connect(this.ctx.destination);
      this.unlocked = true;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      this._startSneakyLullaby();
    }

    toggleMute() {
      this.muted = !this.muted;
      if (!this.unlocked) this.unlock();
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0.0 : 0.42, this.ctx.currentTime, 0.04);
      }
      return this.muted;
    }

    _startSneakyLullaby() {
      if (this.bgmTimer) clearInterval(this.bgmTimer);
      // Warm playful pizzicato pentatonic/dorian sneaky mouse motif
      const notes = [261.63, 311.13, 349.23, 392.0, 466.16, 392.0, 349.23, 311.13, 293.66, 349.23, 440.0, 392.0];
      this.bgmTimer = setInterval(() => {
        if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
        const freq = notes[this.noteIdx % notes.length];
        this.noteIdx++;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.075, now + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.36);
      }, 460);
    }

    playSqueak(pitchScale) {
      if (!this.ctx || this.muted) return;
      const s = pitchScale || 1.0;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880 * s, now);
      osc.frequency.exponentialRampToValueAtTime(1320 * s, now + 0.07);
      osc.frequency.exponentialRampToValueAtTime(980 * s, now + 0.14);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.16, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.16);
    }

    playTreasureDeliver(pileCount) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const base = 523.25 * Math.pow(1.035, Math.min(18, pileCount || 1));
      [1, 1.25, 1.5].forEach((mult, idx) => {
        const t = now + idx * 0.055;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(base * mult, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.18, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        osc.connect(g);
        g.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.34);
      });
    }

    playNoiseShrink(tier) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const fStart = 320 + (5 - Math.max(1, tier)) * 75;
      osc.frequency.setValueAtTime(fStart, now);
      osc.frequency.exponentialRampToValueAtTime(fStart * 0.68, now + 0.18);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.21);
    }

    playSnoreHeal() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const filt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(92, now);
      osc.frequency.linearRampToValueAtTime(118, now + 0.28);
      osc.frequency.linearRampToValueAtTime(84, now + 0.55);
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(260, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.12, now + 0.15);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.6);
    }

    playPrank(isTickle) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const steps = isTickle ? [784, 987, 880, 1174, 1046] : [440, 554, 659, 880];
      steps.forEach((f, i) => {
        const t = now + i * 0.048;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = isTickle ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.14, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        osc.connect(g);
        g.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.13);
      });
    }

    playBubblePop() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(1250, now + 0.065);
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.1);
    }

    playEndingFanfare(kind) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      if (kind === 'ENDING_SNEEZE') {
        // Big comical inhale + sneeze burst + airy float chord
        const bufSize = this.ctx.sampleRate * 0.55;
        const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.28));
        const noise = this.ctx.createBufferSource();
        noise.buffer = buf;
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime(900, now + 0.12);
        filt.frequency.exponentialRampToValueAtTime(280, now + 0.6);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.32, now + 0.12);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
        noise.connect(filt);
        filt.connect(g);
        g.connect(this.master);
        noise.start(now + 0.12);
      } else if (kind === 'ENDING_LAUGH_FRIENDS') {
        // Bouncy "A-ha-ha-ha!" major arpeggio laugh
        [261.6, 329.6, 392.0, 523.3, 659.3, 784.0].forEach((f, i) => {
          const t = now + i * 0.11;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0.20, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
          osc.connect(g);
          g.connect(this.master);
          osc.start(t);
          osc.stop(t + 0.3);
        });
      } else {
        // Comical timpani thump-thump chase!
        [140, 118, 140, 105].forEach((f, i) => {
          const t = now + i * 0.16;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f * 1.4, t);
          osc.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.14);
          g.gain.setValueAtTime(0.26, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
          osc.connect(g);
          g.connect(this.master);
          osc.start(t);
          osc.stop(t + 0.17);
        });
      }
    }
  }

  global.SoundEngine = SoundEngine;
})(window);
