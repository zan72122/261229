// src/oklch.js
// OKLCH perceptual color utilities with lightness- & hue-preserving binary-search gamut mapping
// and procedural RoomEnvironment for PMREM reflections (Three.js r128 compatible).
(function (global) {
  'use strict';

  function oklchToLinearRGB(L, C, hRad) {
    const a = C * Math.cos(hRad);
    const b = C * Math.sin(hRad);

    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;

    return {
      r: +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      b: -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    };
  }

  function inLinearGamut(lin) {
    return (
      lin.r >= 0.002 && lin.r <= 0.998 &&
      lin.g >= 0.002 && lin.g <= 0.998 &&
      lin.b >= 0.002 && lin.b <= 0.998
    );
  }

  function linearToSRGBByte(v) {
    const c = Math.max(0, Math.min(1, v));
    const s = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    return Math.round(s * 255);
  }

  // Lightness- & hue-preserving OKLCH -> sRGB conversion (10-iteration chroma binary search)
  // Prevents naive channel clamping (e.g., G=0 neon-magenta shift on ripe red strawberries).
  function oklchToRGB(L, C, hDeg) {
    const lClamped = Math.max(0.0, Math.min(1.0, L));
    const hRad = (hDeg * Math.PI) / 180;
    let lin = oklchToLinearRGB(lClamped, C, hRad);

    if (C > 0 && !inLinearGamut(lin)) {
      let lo = 0;
      let hi = C;
      for (let iter = 0; iter < 10; iter++) {
        const mid = (lo + hi) * 0.5;
        const test = oklchToLinearRGB(lClamped, mid, hRad);
        if (inLinearGamut(test)) {
          lo = mid;
        } else {
          hi = mid;
        }
      }
      lin = oklchToLinearRGB(lClamped, lo, hRad);
    }

    return {
      r: linearToSRGBByte(lin.r),
      g: linearToSRGBByte(lin.g),
      b: linearToSRGBByte(lin.b)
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

  // Stylized PBR OKLCH Palette:
  // - All diffuse albedos strictly capped at L <= 0.86 to preserve specular highlight headroom without blowout.
  // - Warm bone-china porcelain (eliminating blue h=255 cast) and juicy scarlet-vermilion strawberries (h=28..36).
  const PALETTE = {
    // Lighting & atmosphere
    keyWarmLight: oklchHex(0.93, 0.058, 78),      // Afternoon window sunlight
    fillCoolLight: oklchHex(0.80, 0.065, 245),    // Soft sky bounce fill
    rimWarmLight: oklchHex(0.94, 0.050, 74),     // Back-window rim highlight
    shadowAmbientSky: oklchHex(0.58, 0.052, 248), // Hemisphere upper sky
    shadowGroundBounce: oklchHex(0.26, 0.082, 284), // Hemisphere deep blue-violet bounce
    shadowBlueViolet: oklchHex(0.22, 0.085, 284), // Rich dark shadow base
    fogWarmAtrium: oklchHex(0.78, 0.042, 72),     // Atmospheric exterior depth fog

    // Architectural & table surfaces (L <= 0.85)
    oakDark: oklchToRGB(0.36, 0.078, 56),
    oakMid: oklchToRGB(0.49, 0.092, 60),
    oakLight: oklchToRGB(0.61, 0.086, 66),
    linenBase: oklchToRGB(0.84, 0.026, 80),
    linenStripe: oklchToRGB(0.58, 0.118, 22),
    porcelainBase: oklchToRGB(0.85, 0.018, 84),
    porcelainRim: oklchToRGB(0.79, 0.024, 80),
    porcelainGold: oklchToRGB(0.76, 0.095, 82),
    wallPlaster: oklchToRGB(0.79, 0.042, 74),
    wallBrick: oklchToRGB(0.47, 0.108, 38),
    floorTerra: oklchToRGB(0.52, 0.106, 42),
    floorLimestone: oklchToRGB(0.78, 0.034, 78),
    canopyRed: oklchToRGB(0.49, 0.162, 27),
    foliageDeep: oklchToRGB(0.42, 0.115, 144),
    foliageMid: oklchToRGB(0.54, 0.136, 138),
    foliageSun: oklchToRGB(0.66, 0.142, 128),
    buildingStone: oklchToRGB(0.77, 0.044, 76),
    buildingRoof: oklchToRGB(0.42, 0.042, 252),

    // Culinary bases & bridges (L <= 0.86)
    whippedCream: oklchToRGB(0.86, 0.025, 88),
    spongeGold: oklchToRGB(0.72, 0.128, 74),
    spongeCrust: oklchToRGB(0.55, 0.128, 56),
    pizzaDough: oklchToRGB(0.73, 0.112, 72),
    tomatoSauce: oklchToRGB(0.48, 0.168, 30),
    mozzarella: oklchToRGB(0.85, 0.056, 86),
    custardBridge: oklchToRGB(0.82, 0.122, 84),
    syrupAmber: oklchToRGB(0.62, 0.152, 55),

    // Toppings (gamut-mapped juicy reds, rich dark cocoa, crisp golden wafer)
    strawberry: oklchToRGB(0.50, 0.176, 31),
    strawberryRuby: oklchToRGB(0.46, 0.172, 28),
    strawberryScarlet: oklchToRGB(0.50, 0.178, 31),
    strawberryVermilion: oklchToRGB(0.53, 0.175, 34),
    strawberryCoral: oklchToRGB(0.55, 0.168, 36),
    strawberryLeaf: oklchToRGB(0.50, 0.138, 142),
    chocolateDark: oklchToRGB(0.27, 0.062, 46),
    cookieButter: oklchToRGB(0.71, 0.118, 74),
    waferPeak: oklchToRGB(0.76, 0.110, 78),
    waferValley: oklchToRGB(0.56, 0.120, 62),
    salamiRuby: oklchToRGB(0.44, 0.158, 25),
    tomatoCherry: oklchToRGB(0.53, 0.178, 32),
    basilEmerald: oklchToRGB(0.48, 0.142, 145),
    mushroomCap: oklchToRGB(0.61, 0.062, 68),
    shrimpCoral: oklchToRGB(0.67, 0.146, 38),
    melonGreen: oklchToRGB(0.71, 0.152, 134),
    cherryCrimson: oklchToRGB(0.44, 0.168, 23),
    bananaCream: oklchToRGB(0.84, 0.105, 92),
    macaronRose: oklchToRGB(0.68, 0.138, 358),
    macaronPistachio: oklchToRGB(0.71, 0.118, 138),
    iceCreamBerry: oklchToRGB(0.72, 0.124, 12),
    iceCreamVanilla: oklchToRGB(0.85, 0.042, 86),

    // Metals & character (L <= 0.80)
    silverMetal: oklchToRGB(0.80, 0.012, 250),
    goldBell: oklchToRGB(0.76, 0.128, 80),
    friendSkin: oklchToRGB(0.79, 0.068, 56),
    friendCheek: oklchToRGB(0.66, 0.138, 24),
    friendApron: oklchToRGB(0.55, 0.118, 238),
    friendCollar: oklchToRGB(0.85, 0.016, 84),
    friendBeret: oklchToRGB(0.47, 0.154, 24),
    friendHair: oklchToRGB(0.30, 0.056, 52)
  };

  // Three.js RoomEnvironment implementation compatible with r128 PMREMGenerator
  // Balanced softboxes for crisp clearcoat porcelain/fruit highlights without white washout
  function createRoomEnvironmentScene() {
    if (typeof THREE.RoomEnvironment === 'function') {
      return new THREE.RoomEnvironment();
    }
    const envScene = new THREE.Scene();
    const roomGeo = new THREE.BoxGeometry(14, 10, 14);
    roomGeo.deleteAttribute('uv');
    const roomMat = new THREE.MeshBasicMaterial({
      color: oklchHex(0.30, 0.048, 276),
      side: THREE.BackSide
    });
    const room = new THREE.Mesh(roomGeo, roomMat);
    room.position.y = 4.0;
    envScene.add(room);

    const panelGeo = new THREE.BoxGeometry(1, 1, 1);
    const panels = [
      // Sunlit patisserie window softboxes (left-front & back rim)
      { pos: [-5.6, 6.2, 3.8], scale: [0.3, 3.2, 4.2], color: oklchHex(0.92, 0.055, 78), intensity: 3.4 },
      { pos: [-2.6, 8.5, 1.4], scale: [3.8, 0.3, 3.2], color: oklchHex(0.90, 0.045, 80), intensity: 2.8 },
      { pos: [0.2, 4.6, -6.5], scale: [5.4, 2.8, 0.3], color: oklchHex(0.88, 0.048, 74), intensity: 2.4 },
      // Soft cool interior bounce
      { pos: [5.8, 5.0, -3.2], scale: [0.3, 3.4, 4.4], color: oklchHex(0.80, 0.065, 245), intensity: 2.1 },
      // Warm walnut tabletop bounce
      { pos: [0.0, 0.4, 3.2], scale: [5.5, 0.25, 4.0], color: oklchHex(0.58, 0.082, 62), intensity: 1.25 }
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
