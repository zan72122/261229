// src/oklch.js
// OKLCH perceptual color utilities and procedural RoomEnvironment for PMREM reflections.
(function (global) {
  'use strict';

  function oklchToRGB(L, C, hDeg) {
    const h = (hDeg * Math.PI) / 180;
    const a = C * Math.cos(h);
    const b = C * Math.sin(h);

    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;

    const rLin = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    const gLin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    const bLin = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

    const toSRGB = (v) => {
      const c = Math.max(0, Math.min(1, v));
      return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    };

    return {
      r: Math.round(toSRGB(rLin) * 255),
      g: Math.round(toSRGB(gLin) * 255),
      b: Math.round(toSRGB(bLin) * 255)
    };
  }

  function oklchHex(L, C, hDeg) {
    const rgb = oklchToRGB(L, C, hDeg);
    return (rgb.r << 16) | (rgb.g << 8) | rgb.b;
  }

  function oklchCss(L, C, hDeg, alpha) {
    const rgb = oklchToRGB(L, C, hDeg);
    if (alpha !== undefined && alpha < 1) {
      return 'rgba(' + rgb.r + ',' + rgb.g + ',' + rgb.b + ',' + alpha + ')';
    }
    return 'rgb(' + rgb.r + ',' + rgb.g + ',' + rgb.b + ')';
  }

  function oklchThree(L, C, hDeg) {
    return new THREE.Color(oklchHex(L, C, hDeg));
  }

  // Balanced OKLCH palette: avoids washed-out flat pastels and avoids white clipping (max L <= 0.92)
  const PALETTE = {
    // Lighting & atmosphere
    keyWarmLight: oklchHex(0.92, 0.072, 76),      // Warm golden pastry key light
    fillCoolLight: oklchHex(0.79, 0.082, 246),    // Cool sky fill light
    shadowBlueViolet: oklchHex(0.25, 0.105, 286), // Dark blue-violet shadow base
    shadowAmbientSky: oklchHex(0.45, 0.092, 278), // Mid blue-violet hemisphere upper
    fogWarmAtrium: oklchHex(0.74, 0.048, 62),     // Distant patisserie depth fog

    // Architectural & table surfaces
    oakDark: oklchToRGB(0.42, 0.085, 58),
    oakMid: oklchToRGB(0.54, 0.098, 62),
    oakLight: oklchToRGB(0.65, 0.088, 68),
    linenBase: oklchToRGB(0.87, 0.028, 78),
    linenStripe: oklchToRGB(0.62, 0.125, 18),
    porcelainBase: oklchToRGB(0.91, 0.014, 82),
    porcelainRim: oklchToRGB(0.79, 0.032, 255),
    wallPlaster: oklchToRGB(0.78, 0.055, 68),
    wallBrick: oklchToRGB(0.50, 0.125, 36),
    floorTerra: oklchToRGB(0.53, 0.112, 42),
    floorLimestone: oklchToRGB(0.80, 0.035, 76),

    // Culinary bases & bridges
    whippedCream: oklchToRGB(0.91, 0.022, 86),
    spongeGold: oklchToRGB(0.73, 0.132, 74),
    spongeCrust: oklchToRGB(0.57, 0.138, 56),
    pizzaDough: oklchToRGB(0.74, 0.115, 72),
    tomatoSauce: oklchToRGB(0.49, 0.185, 29),
    mozzarella: oklchToRGB(0.88, 0.068, 86),
    custardBridge: oklchToRGB(0.84, 0.128, 84),
    syrupAmber: oklchToRGB(0.64, 0.165, 55),

    // Toppings (high-chroma midtones & deep darks)
    strawberry: oklchToRGB(0.52, 0.215, 24),
    strawberryLeaf: oklchToRGB(0.53, 0.148, 142),
    chocolateDark: oklchToRGB(0.30, 0.068, 46),
    cookieButter: oklchToRGB(0.70, 0.136, 72),
    salamiRuby: oklchToRGB(0.45, 0.178, 22),
    tomatoCherry: oklchToRGB(0.55, 0.212, 28),
    basilEmerald: oklchToRGB(0.49, 0.152, 145),
    mushroomCap: oklchToRGB(0.62, 0.065, 68),
    shrimpCoral: oklchToRGB(0.68, 0.158, 36),
    melonGreen: oklchToRGB(0.72, 0.162, 134),
    cherryCrimson: oklchToRGB(0.46, 0.205, 18),
    bananaCream: oklchToRGB(0.86, 0.112, 92),
    macaronRose: oklchToRGB(0.68, 0.155, 355),
    macaronPistachio: oklchToRGB(0.72, 0.125, 138),
    iceCreamBerry: oklchToRGB(0.73, 0.132, 8),
    iceCreamVanilla: oklchToRGB(0.89, 0.045, 86),

    // Metals & character
    silverMetal: oklchToRGB(0.80, 0.015, 255),
    goldBell: oklchToRGB(0.77, 0.138, 80),
    friendSkin: oklchToRGB(0.80, 0.075, 58),
    friendCheek: oklchToRGB(0.67, 0.155, 22),
    friendApron: oklchToRGB(0.56, 0.128, 238),
    friendBeret: oklchToRGB(0.48, 0.165, 20),
    friendHair: oklchToRGB(0.31, 0.055, 52)
  };

  // Three.js RoomEnvironment implementation compatible with r128 PMREMGenerator
  function createRoomEnvironmentScene() {
    if (typeof THREE.RoomEnvironment === 'function') {
      return new THREE.RoomEnvironment();
    }
    const envScene = new THREE.Scene();
    const roomGeo = new THREE.BoxGeometry(14, 10, 14);
    roomGeo.deleteAttribute('uv');
    const roomMat = new THREE.MeshBasicMaterial({
      color: oklchHex(0.34, 0.065, 278),
      side: THREE.BackSide
    });
    const room = new THREE.Mesh(roomGeo, roomMat);
    room.position.y = 4.0;
    envScene.add(room);

    const panelGeo = new THREE.BoxGeometry(1, 1, 1);
    const panels = [
      // Warm key softboxes
      { pos: [-5.5, 6.5, 4.0], scale: [0.3, 3.2, 4.2], color: oklchHex(0.95, 0.06, 76), intensity: 4.2 },
      { pos: [-3.0, 8.6, 1.5], scale: [4.2, 0.3, 3.5], color: oklchHex(0.93, 0.05, 80), intensity: 3.6 },
      // Cool window fill panels
      { pos: [5.8, 5.2, -3.5], scale: [0.3, 3.6, 4.6], color: oklchHex(0.84, 0.08, 245), intensity: 3.0 },
      { pos: [0.5, 4.5, -6.5], scale: [5.0, 2.8, 0.3], color: oklchHex(0.80, 0.06, 235), intensity: 2.3 },
      // Warm patisserie counter bounce
      { pos: [0.0, 0.4, 3.5], scale: [5.5, 0.25, 4.0], color: oklchHex(0.68, 0.09, 64), intensity: 1.5 }
    ];

    for (let i = 0; i < panels.length; i++) {
      const p = panels[i];
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(p.color).multiplyScalar(p.intensity)
      });
      const mesh = new THREE.Mesh(panelGeo, mat);
      mesh.position.set(p.pos[0], p.pos[1], p.pos[2]);
      mesh.scale.set(p.scale[0], p.scale[1], p.scale[2]);
      envScene.add(mesh);
    }
    return envScene;
  }

  global.OKLCH = {
    oklchToRGB: oklchToRGB,
    oklchHex: oklchHex,
    oklchCss: oklchCss,
    oklchThree: oklchThree,
    PALETTE: PALETTE,
    createRoomEnvironmentScene: createRoomEnvironmentScene
  };
})(window);
