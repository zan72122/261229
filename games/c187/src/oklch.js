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

  // Lightness- & hue-preserving OKLCH -> sRGB conversion (12-iteration chroma binary search)
  // Prevents naive channel clamping (e.g., G=0 neon-magenta shift on ripe red strawberries).
  function oklchToRGB(L, C, hDeg) {
    const lClamped = Math.max(0.0, Math.min(1.0, L));
    const hRad = (hDeg * Math.PI) / 180;
    let lin = oklchToLinearRGB(lClamped, C, hRad);

    if (C > 0 && !inLinearGamut(lin)) {
      let lo = 0;
      let hi = C;
      for (let iter = 0; iter < 12; iter++) {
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

  // Stylized PBR OKLCH Palette (v3 upgraded dynamic range & natural material gamut):
  // - All diffuse albedos strictly capped at L <= 0.86 to preserve specular highlight headroom without blowout.
  // - Satin solid oak wood controlled to natural ΔL = 0.12 (L = 0.41..0.53).
  // - 6 distinct strawberry ripeness grades spanning ΔL = 0.20 (L = 0.38..0.58, h = 23..36).
  // - Deep dark anchors in shadow bounce (L = 0.20), foliage interior (L = 0.36), and obsidian tablet bezel (L = 0.17).
  const PALETTE = {
    // Lighting & atmosphere
    keyWarmLight: oklchHex(0.94, 0.058, 78),       // Afternoon window sunlight
    fillCoolLight: oklchHex(0.78, 0.062, 245),     // Soft sky bounce fill
    rimWarmLight: oklchHex(0.94, 0.052, 74),       // Back-window rim highlight
    shadowAmbientSky: oklchHex(0.56, 0.052, 248),  // Hemisphere upper sky
    shadowGroundBounce: oklchHex(0.20, 0.068, 282),// Deep anchored shadow bounce
    shadowBlueViolet: oklchHex(0.18, 0.075, 282),  // Rich dark shadow base
    fogWarmAtrium: oklchHex(0.78, 0.040, 74),      // Atmospheric exterior depth fog

    // Architectural, wood, botanical & table surfaces (L <= 0.85)
    oakDark: oklchToRGB(0.41, 0.068, 56),          // Satin cafe oak/walnut (ΔL = 0.12)
    oakMid: oklchToRGB(0.47, 0.076, 60),
    oakLight: oklchToRGB(0.53, 0.072, 64),
    wainscotTint: oklchToRGB(0.76, 0.035, 58),     // Deeper warm stain multiplier for midground woodwork
    linenBase: oklchToRGB(0.84, 0.026, 80),
    linenStripe: oklchToRGB(0.58, 0.118, 22),
    napkinEcru: oklchToRGB(0.85, 0.020, 82),       // Unbleached herringbone linen napkin
    porcelainBase: oklchToRGB(0.85, 0.018, 84),
    porcelainRim: oklchToRGB(0.79, 0.024, 80),
    porcelainGold: oklchToRGB(0.76, 0.095, 82),
    wallPlaster: oklchToRGB(0.78, 0.042, 74),
    wallBrick: oklchToRGB(0.46, 0.106, 38),
    terracottaPot: oklchToRGB(0.51, 0.108, 40),
    potSoil: oklchToRGB(0.24, 0.040, 55),
    floorTerra: oklchToRGB(0.51, 0.104, 42),
    floorLimestone: oklchToRGB(0.77, 0.034, 78),
    canopyRed: oklchToRGB(0.48, 0.162, 27),
    treeBarkBase: oklchToRGB(0.39, 0.038, 58),
    treeBarkGroove: oklchToRGB(0.24, 0.030, 52),
    treeBarkLichen: oklchToRGB(0.46, 0.048, 118),
    foliageDeep: oklchToRGB(0.36, 0.105, 146),     // Deep interior canopy shade
    foliageMid: oklchToRGB(0.50, 0.132, 138),      // Mid-layer botanical foliage
    foliageSun: oklchToRGB(0.64, 0.144, 126),      // Sunlit outer young leaves
    buildingStone: oklchToRGB(0.76, 0.044, 76),
    buildingRoof: oklchToRGB(0.40, 0.042, 252),

    // Digital Cafe Menu Tablet
    tabletAluminum: oklchToRGB(0.68, 0.014, 255),  // Bead-blasted anodized space silver
    tabletBezel: oklchToRGB(0.17, 0.018, 262),     // Obsidian black glass bezel anchor
    tabletParchment: oklchToRGB(0.84, 0.024, 82),  // Wordless menu background
    tabletEspresso: oklchToRGB(0.24, 0.038, 52),   // Menu header bar

    // Culinary bases & bridges (L <= 0.86)
    whippedCream: oklchToRGB(0.86, 0.024, 88),
    spongeGold: oklchToRGB(0.72, 0.128, 74),
    spongeCrust: oklchToRGB(0.55, 0.128, 56),
    pizzaDough: oklchToRGB(0.73, 0.112, 72),
    tomatoSauce: oklchToRGB(0.48, 0.168, 30),
    mozzarella: oklchToRGB(0.85, 0.056, 86),
    custardBridge: oklchToRGB(0.82, 0.122, 84),
    syrupAmber: oklchToRGB(0.62, 0.152, 55),

    // Toppings: 6 distinct Strawberry ripeness grades (ΔL = 0.20) + rich cacao & golden wafer
    strawberry: oklchToRGB(0.50, 0.185, 30),
    strawberryDeepWine: oklchToRGB(0.38, 0.165, 23),
    strawberryRuby: oklchToRGB(0.42, 0.178, 26),
    strawberryCrimson: oklchToRGB(0.46, 0.184, 28),
    strawberryScarlet: oklchToRGB(0.50, 0.185, 30),
    strawberryVermilion: oklchToRGB(0.54, 0.180, 33),
    strawberryCoral: oklchToRGB(0.58, 0.168, 36),
    strawberryLeaf: oklchToRGB(0.49, 0.140, 142),
    chocolateDark: oklchToRGB(0.26, 0.062, 46),
    cookieButter: oklchToRGB(0.71, 0.118, 74),
    waferPeak: oklchToRGB(0.76, 0.110, 78),
    waferValley: oklchToRGB(0.55, 0.122, 62),
    salamiRuby: oklchToRGB(0.43, 0.158, 25),
    tomatoCherry: oklchToRGB(0.53, 0.178, 32),
    basilEmerald: oklchToRGB(0.47, 0.142, 145),
    mushroomCap: oklchToRGB(0.61, 0.062, 68),
    shrimpCoral: oklchToRGB(0.67, 0.146, 38),
    melonGreen: oklchToRGB(0.71, 0.152, 134),
    cherryCrimson: oklchToRGB(0.43, 0.170, 23),
    bananaCream: oklchToRGB(0.84, 0.105, 92),
    macaronRose: oklchToRGB(0.68, 0.138, 358),
    macaronPistachio: oklchToRGB(0.71, 0.118, 138),
    iceCreamBerry: oklchToRGB(0.72, 0.124, 12),
    iceCreamVanilla: oklchToRGB(0.85, 0.042, 86),

    // Metals & character (L <= 0.82)
    silverMetal: oklchToRGB(0.82, 0.010, 250),
    goldBell: oklchToRGB(0.76, 0.130, 80),
    friendSkin: oklchToRGB(0.79, 0.068, 56),
    friendCheek: oklchToRGB(0.66, 0.138, 24),
    friendApron: oklchToRGB(0.54, 0.118, 238),
    friendCollar: oklchToRGB(0.85, 0.016, 84),
    friendBeret: oklchToRGB(0.46, 0.156, 24),
    friendHair: oklchToRGB(0.29, 0.056, 52)
  };

  // Three.js RoomEnvironment implementation compatible with r128 PMREMGenerator
  // Balanced sunlit window softboxes + darker interior walls for high-contrast clearcoat & glass reflections
  function createRoomEnvironmentScene() {
    if (typeof THREE.RoomEnvironment === 'function') {
      return new THREE.RoomEnvironment();
    }
    const envScene = new THREE.Scene();
    const roomGeo = new THREE.BoxGeometry(14, 10, 14);
    roomGeo.deleteAttribute('uv');
    const roomMat = new THREE.MeshBasicMaterial({
      color: oklchHex(0.24, 0.045, 276),
      side: THREE.BackSide
    });
    const room = new THREE.Mesh(roomGeo, roomMat);
    room.position.y = 4.0;
    envScene.add(room);

    const panelGeo = new THREE.BoxGeometry(1, 1, 1);
    const panels = [
      // Sunlit patisserie window softboxes (left-front & back rim)
      { pos: [-5.6, 6.2, 3.8], scale: [0.3, 3.2, 4.2], color: oklchHex(0.93, 0.055, 78), intensity: 3.6 },
      { pos: [-2.6, 8.5, 1.4], scale: [3.8, 0.3, 3.2], color: oklchHex(0.91, 0.045, 80), intensity: 2.9 },
      { pos: [0.2, 4.6, -6.5], scale: [5.4, 2.8, 0.3], color: oklchHex(0.89, 0.048, 74), intensity: 2.5 },
      // Restrained cool interior bounce
      { pos: [5.8, 5.0, -3.2], scale: [0.3, 3.2, 4.2], color: oklchHex(0.76, 0.062, 245), intensity: 1.65 },
      // Warm satin oak tabletop bounce
      { pos: [0.0, 0.4, 3.2], scale: [5.5, 0.25, 4.0], color: oklchHex(0.50, 0.074, 60), intensity: 1.15 }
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
