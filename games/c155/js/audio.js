(function (global) {
  'use strict';

  class KonnyakuAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.master = null;
      this.lastRubTime = 0;
    }

    unlock() {
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.55;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      this.unlock();
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.55, this.ctx.currentTime, 0.02);
      }
      return this.muted;
    }

    // Continuous squishy rubbery push feedback while blade compresses konnyaku
    playSquishRub(intensity, depthRatio) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (now - this.lastRubTime < 0.055) return;
      this.lastRubTime = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'triangle';
      const baseF = 115 + depthRatio * 140 + Math.min(1, intensity) * 65;
      osc.frequency.setValueAtTime(baseF, now);
      osc.frequency.exponentialRampToValueAtTime(baseF * 1.18, now + 0.05);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(460 + intensity * 280, now);
      filter.Q.value = 4.5;

      const amp = Math.min(0.16, 0.03 + intensity * 0.09);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.065);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.07);
    }

    // Elastic bounce-back ("ぽよん！") when blade is repelled
    playBounceBoing(stiffnessFactor, isToughRind) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;

      if (isToughRind) {
        // Hard rind deflect clack + slip
        const clack = this.ctx.createOscillator();
        const cGain = this.ctx.createGain();
        clack.type = 'square';
        clack.frequency.setValueAtTime(520, now);
        clack.frequency.exponentialRampToValueAtTime(190, now + 0.045);
        cGain.gain.setValueAtTime(0.18, now);
        cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        clack.connect(cGain);
        cGain.connect(this.master);
        clack.start(now);
        clack.stop(now + 0.055);
      }

      const osc = this.ctx.createOscillator();
      const mod = this.ctx.createOscillator();
      const modGain = this.ctx.createGain();
      const gain = this.ctx.createGain();

      const f0 = 135 * (0.85 + 0.25 * (stiffnessFactor || 1));
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0 * 0.78, now);
      osc.frequency.exponentialRampToValueAtTime(f0 * 1.65, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(f0 * 1.08, now + 0.34);

      mod.type = 'sine';
      mod.frequency.value = 19;
      modGain.gain.setValueAtTime(28, now);
      modGain.gain.exponentialRampToValueAtTime(2, now + 0.34);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

      mod.connect(modGain);
      modGain.connect(osc.frequency);
      osc.connect(gain);
      gain.connect(this.master);

      mod.start(now);
      osc.start(now);
      mod.stop(now + 0.37);
      osc.stop(now + 0.37);
    }

    // Crisp surface tension rupture / tough rind crack ("ぷつんっ！")
    playSurfacePop(isRindCrack) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = isRindCrack ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(isRindCrack ? 680 : 480, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.075);

      gain.gain.setValueAtTime(0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = isRindCrack ? 920 : 620;
      filter.Q.value = 2.2;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.085);
    }

    // Subtle groove alignment tick when hovering blade into an existing carved notch
    playGrooveAlignTick() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(780, now);
      osc.frequency.exponentialRampToValueAtTime(1040, now + 0.032);
      gain.gain.setValueAtTime(0.075, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.04);
    }

    // Full cleave slice + resonant Hinoki wooden board thud ("スパッ…トン！")
    playCleaveBoardThud(isFullClear) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;

      // Wet slice sweep
      const slice = this.ctx.createOscillator();
      const sGain = this.ctx.createGain();
      slice.type = 'triangle';
      slice.frequency.setValueAtTime(920, now);
      slice.frequency.exponentialRampToValueAtTime(240, now + 0.07);
      sGain.gain.setValueAtTime(0.16, now);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      slice.connect(sGain);
      sGain.connect(this.master);
      slice.start(now);
      slice.stop(now + 0.08);

      // Hinoki wooden manaita hollow resonance ("トン！")
      const freqs = [152, 318, 495];
      const amps = [0.34, 0.18, 0.09];
      for (let i = 0; i < freqs.length; i++) {
        const wood = this.ctx.createOscillator();
        const wGain = this.ctx.createGain();
        wood.type = 'sine';
        wood.frequency.setValueAtTime(freqs[i] * 1.08, now + 0.025);
        wood.frequency.exponentialRampToValueAtTime(freqs[i] * 0.94, now + 0.19);
        wGain.gain.setValueAtTime(0.001, now + 0.022);
        wGain.gain.linearRampToValueAtTime(amps[i], now + 0.03);
        wGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.21 - i * 0.03);
        wood.connect(wGain);
        wGain.connect(this.master);
        wood.start(now + 0.022);
        wood.stop(now + 0.22);
      }

      if (isFullClear) {
        // Warm celebratory wooden marimba chord (wordless delight)
        const notes = [523.25, 659.25, 783.99, 1046.5];
        for (let i = 0; i < notes.length; i++) {
          const t = now + 0.14 + i * 0.065;
          const chime = this.ctx.createOscillator();
          const cGain = this.ctx.createGain();
          chime.type = 'sine';
          chime.frequency.setValueAtTime(notes[i], t);
          cGain.gain.setValueAtTime(0.001, t);
          cGain.gain.linearRampToValueAtTime(0.11, t + 0.012);
          cGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.34);
          chime.connect(cGain);
          cGain.connect(this.master);
          chime.start(t);
          chime.stop(t + 0.35);
        }
      }
    }

    // Cute jelly plop when fragment lands in bamboo basket or gets tapped
    playJellyPlop(pitchScale) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const p = pitchScale || 1.0;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240 * p, now);
      osc.frequency.exponentialRampToValueAtTime(420 * p, now + 0.065);
      osc.frequency.exponentialRampToValueAtTime(310 * p, now + 0.15);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.17, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.17);
    }
  }

  global.KonnyakuAudio = KonnyakuAudio;
})(window);
