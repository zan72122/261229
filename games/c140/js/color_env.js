/* OKLCH Color System (with Fast LUT), Studio RoomEnvironment for PMREM, and Procedural WebAudio SFX */
(function () {
  'use strict';

  const NS = (window.YuokeApp = window.YuokeApp || {});

  // -------------------------------------------------------------------------
  // 1. Exact OKLCH -> Linear / sRGB / THREE.Color Conversion (4096-entry LUT avoids per-pixel Math.pow)
  // -------------------------------------------------------------------------
  const SRGB_LUT_SIZE = 4096;
  const SRGB_BYTE_LUT = new Uint8Array(SRGB_LUT_SIZE + 1);
  (function initSrgbLut() {
    for (let i = 0; i <= SRGB_LUT_SIZE; i++) {
      const c = i / SRGB_LUT_SIZE;
      const s = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
      SRGB_BYTE_LUT[i] = Math.max(0, Math.min(255, Math.round(s * 255)));
    }
  })();

  function linToByte(c) {
    if (c <= 0) return 0;
    if (c >= 1) return 255;
    return SRGB_BYTE_LUT[(c * SRGB_LUT_SIZE) | 0];
  }

  function oklchToSrgb(L, C, hDeg) {
    const hRad = hDeg * 0.017453292519943295;
    const a = C * Math.cos(hRad);
    const b = C * Math.sin(hRad);

    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;

    const r = linToByte(+4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
    const g = linToByte(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
    const bByte = linToByte(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s);

    return {
      r: r,
      g: g,
      b: bByte,
      rNorm: r / 255,
      gNorm: g / 255,
      bNorm: bByte / 255
    };
  }

  function oklchCss(L, C, hDeg, alpha) {
    const c = oklchToSrgb(L, C, hDeg);
    if (alpha !== undefined && alpha < 1) {
      return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + alpha + ')';
    }
    return 'rgb(' + c.r + ',' + c.g + ',' + c.b + ')';
  }

  function oklchColor(L, C, hDeg) {
    const c = oklchToSrgb(L, C, hDeg);
    return new THREE.Color(c.rNorm, c.gNorm, c.bNorm);
  }

  function oklchHex(L, C, hDeg) {
    const c = oklchToSrgb(L, C, hDeg);
    return (c.r << 16) | (c.g << 8) | c.b;
  }

  const PALETTE = {
    skyZenith: oklchColor(0.28, 0.065, 246),
    skyMid: oklchColor(0.46, 0.085, 232),
    skyHorizon: oklchColor(0.68, 0.115, 56),
    fogColor: oklchColor(0.56, 0.065, 58),
    beads: [
      oklchColor(0.60, 0.215, 22),  // Ruby crimson
      oklchColor(0.57, 0.185, 250), // Cobalt sapphire
      oklchColor(0.65, 0.175, 154), // Jade emerald
      oklchColor(0.71, 0.185, 52),  // Persimmon tangerine
      oklchColor(0.56, 0.195, 320), // Amethyst berry
      oklchColor(0.77, 0.165, 102)  // Citrine lime-gold
    ]
  };

  // -------------------------------------------------------------------------
  // 2. RoomEnvironment (Three.js r128 compatible studio reflection scene)
  // -------------------------------------------------------------------------
  function createRoomEnvironment() {
    const envScene = new THREE.Scene();
    envScene.background = oklchColor(0.26, 0.03, 65);

    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const roomMat = new THREE.MeshStandardMaterial({
      color: oklchColor(0.38, 0.04, 65),
      metalness: 0.0,
      roughness: 0.85,
      side: THREE.BackSide
    });
    const room = new THREE.Mesh(boxGeo, roomMat);
    room.scale.set(28, 16, 28);
    room.position.set(0, 5, 0);
    envScene.add(room);

    function addLightPanel(x, y, z, sx, sy, sz, L, C, h, intensity) {
      const mat = new THREE.MeshBasicMaterial({
        color: oklchColor(L, C, h).multiplyScalar(intensity)
      });
      const panel = new THREE.Mesh(boxGeo, mat);
      panel.position.set(x, y, z);
      panel.scale.set(sx, sy, sz);
      envScene.add(panel);
    }

    addLightPanel(-7.5, 9.5, 4.0, 0.4, 6.5, 9.0, 0.85, 0.08, 72, 2.8);
    addLightPanel(8.5, 7.0, -5.0, 0.4, 5.0, 7.0, 0.76, 0.09, 215, 2.2);
    addLightPanel(0.0, 12.6, 0.0, 10.0, 0.3, 8.0, 0.88, 0.05, 80, 2.5);
    addLightPanel(3.5, 3.5, 9.5, 5.5, 3.2, 0.3, 0.78, 0.13, 58, 2.1);

    const mainLight = new THREE.PointLight(oklchHex(0.86, 0.07, 74), 14, 40, 2);
    mainLight.position.set(-3, 9, 3);
    envScene.add(mainLight);

    return envScene;
  }

  // -------------------------------------------------------------------------
  // 3. Procedural WebAudio Sound Engine (Unlocked on First Gesture)
  // -------------------------------------------------------------------------
  class BathAudioEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.masterGain = null;
      this.lastPopTime = 0;
      this.lastWarnTime = 0;
      this.lastRippleTime = 0;
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0.0 : 0.42;
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      this.unlock();
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(
          this.muted ? 0.0 : 0.42,
          this.ctx.currentTime,
          0.03
        );
      }
      return this.muted;
    }

    playBeadScoop(pitchStep) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (now - this.lastPopTime < 0.038) return;
      this.lastPopTime = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const baseFreq = 460 + Math.min(22, pitchStep || 0) * 26;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * 0.78, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.075);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.105);
    }

    playDuckQuack(sizeTier) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      const base = sizeTier === 2 ? 265 : sizeTier === 1 ? 370 : 490;
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(base * 1.18, now);
      osc.frequency.exponentialRampToValueAtTime(base * 0.78, now + 0.16);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(base * 2.6, now);
      filter.frequency.exponentialRampToValueAtTime(base * 1.4, now + 0.16);
      filter.Q.value = 4.2;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.26, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.19);
    }

    playDangerBubble(danger01) {
      if (this.muted || !this.ctx || danger01 < 0.52) return;
      const now = this.ctx.currentTime;
      const interval = Math.max(0.085, 0.34 - (danger01 - 0.5) * 0.48);
      if (now - this.lastWarnTime < interval) return;
      this.lastWarnTime = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const f0 = 210 + danger01 * 240;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f0 * 0.75, now);
      osc.frequency.exponentialRampToValueAtTime(f0 * 1.55, now + 0.065);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14 + danger01 * 0.12, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.09);
    }

    playSinkPlunge() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      for (let i = 0; i < 6; i++) {
        const t = now + i * 0.075;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const f = 320 - i * 32 + (i % 2) * 45;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f * 0.7, t);
        osc.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.07);

        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.28 - i * 0.03, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.12);
      }
    }

    playHaulSuccess(itemCount) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
      const count = Math.min(notes.length, 3 + Math.floor((itemCount || 1) / 5));
      for (let i = 0; i < count; i++) {
        const t = now + i * 0.075;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(notes[i], t);

        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.24, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.30);
      }
    }

    playWoodClack() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(115, now + 0.06);

      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.08);
    }

    playWaterSkim(speed) {
      if (this.muted || !this.ctx || speed < 1.8) return;
      const now = this.ctx.currentTime;
      if (now - this.lastRippleTime < 0.14) return;
      this.lastRippleTime = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(290 + Math.min(180, speed * 30), now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.08);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.1);
    }
  }

  NS.oklchToSrgb = oklchToSrgb;
  NS.oklchCss = oklchCss;
  NS.oklchColor = oklchColor;
  NS.oklchHex = oklchHex;
  NS.PALETTE = PALETTE;
  NS.createRoomEnvironment = createRoomEnvironment;
  NS.BathAudioEngine = BathAudioEngine;
})();
