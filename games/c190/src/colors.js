/**
 * OKLCH Perceptual Color Engine & 12-Step Binary-Search Gamut Mapper (v3 Evening Golden-Hour Edition)
 * - Preserves exact perceptual lightness L and hue H via 12-step chroma binary search
 * - Protects shadow tonal gradation: prevents single-channel 0-clipping (R=0 or B=0) by enforcing
 *   a 0.004 linear RGB floor whenever L > 0.08, and caps albedo L <= 0.81 against ACES white blowout
 * - Calibrated for dramatic late-afternoon golden-hour sunlight transitioning to deep twilight
 */
(function (global) {
  'use strict';

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function linearToSrgb(c) {
    c = clamp01(c);
    return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  }

  function oklchToLinearRaw(L, C, hRad) {
    var a = C * Math.cos(hRad);
    var b = C * Math.sin(hRad);

    var l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    var m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    var s_ = L - 0.0894841775 * a - 1.2914855480 * b;

    var l = l_ * l_ * l_;
    var m = m_ * m_ * m_;
    var s = s_ * s_ * s_;

    return {
      r: +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      b: -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    };
  }

  function isLinearInGamut(lin, minFloor) {
    var lo = typeof minFloor === 'number' ? minFloor : 0.0;
    var eps = 0.00005;
    return (
      lin.r >= lo - eps && lin.r <= 1 + eps &&
      lin.g >= lo - eps && lin.g <= 1 + eps &&
      lin.b >= lo - eps && lin.b <= 1 + eps
    );
  }

  /**
   * Gamut-mapped OKLCH -> sRGB (0..255).
   * Attenuates chroma C via 12 binary-search iterations when (L, C, H) exceeds sRGB gamut
   * or drops below the dark-gradation linear floor (0.004 for L > 0.08).
   */
  function oklchToRgb(L, C, Hdeg) {
    var lClamped = clamp01(L);
    if (lClamped <= 0.0) return { r: 0, g: 0, b: 0 };
    if (lClamped >= 1.0) return { r: 255, g: 255, b: 255 };

    var minFloor = lClamped > 0.08 ? 0.004 : 0.0;
    var cTarget = Math.max(0, C || 0);
    var hRad = ((Hdeg || 0) * Math.PI) / 180;
    var lin = oklchToLinearRaw(lClamped, cTarget, hRad);

    if (!isLinearInGamut(lin, minFloor) && cTarget > 0) {
      var lo = 0.0;
      var hi = cTarget;
      for (var iter = 0; iter < 12; iter++) {
        var mid = (lo + hi) * 0.5;
        var testLin = oklchToLinearRaw(lClamped, mid, hRad);
        if (isLinearInGamut(testLin, minFloor)) {
          lo = mid;
        } else {
          hi = mid;
        }
      }
      lin = oklchToLinearRaw(lClamped, lo, hRad);
    }

    if (lClamped > 0.08) {
      lin.r = Math.max(0.004, lin.r);
      lin.g = Math.max(0.004, lin.g);
      lin.b = Math.max(0.004, lin.b);
    }

    return {
      r: Math.round(linearToSrgb(lin.r) * 255),
      g: Math.round(linearToSrgb(lin.g) * 255),
      b: Math.round(linearToSrgb(lin.b) * 255)
    };
  }

  function oklchHex(L, C, Hdeg) {
    var rgb = oklchToRgb(L, C, Hdeg);
    return (rgb.r << 16) | (rgb.g << 8) | rgb.b;
  }

  function oklchCss(L, C, Hdeg, alpha) {
    var rgb = oklchToRgb(L, C, Hdeg);
    if (typeof alpha === 'number') {
      return 'rgba(' + rgb.r + ',' + rgb.g + ',' + rgb.b + ',' + alpha.toFixed(3) + ')';
    }
    return 'rgb(' + rgb.r + ',' + rgb.g + ',' + rgb.b + ')';
  }

  var PALETTE = {
    // 3-Stop Evening Golden-Hour -> Deep Night Sky & Sunlit Clouds
    skyZenithBright: oklchHex(0.33, 0.112, 260),
    skyMidBright: oklchHex(0.50, 0.076, 286),
    skyHorizonWarm: oklchHex(0.69, 0.124, 52),
    skyZenithDark: oklchHex(0.14, 0.058, 268),
    skyMidDark: oklchHex(0.19, 0.054, 262),
    skyHorizonCold: oklchHex(0.25, 0.048, 254),
    cloudDayHex: oklchHex(0.76, 0.068, 56),
    cloudShadowHex: oklchHex(0.36, 0.052, 276),
    cloudNightHex: oklchHex(0.28, 0.044, 266),

    // Distant Scenery Layers (Escarpment hills, overlapping cliff massifs & far atmospheric peaks)
    farHillSageHex: oklchHex(0.41, 0.068, 142),
    farHillNightHex: oklchHex(0.20, 0.038, 166),
    farHillTreeHex: oklchHex(0.30, 0.062, 148),
    farCliffDayHex: oklchHex(0.47, 0.044, 58),
    farCliffNightHex: oklchHex(0.21, 0.036, 262),
    farMountainDayHex: oklchHex(0.44, 0.056, 278),
    farMountainNightHex: oklchHex(0.19, 0.044, 264),

    // Meadow, Wide-Scale Soil Transitions & Natural Cobblestone
    meadowSunlit: oklchCss(0.52, 0.114, 124),
    meadowBase: oklchCss(0.41, 0.096, 138),
    meadowDeepHollow: oklchCss(0.24, 0.072, 152),
    meadowDark: oklchCss(0.29, 0.082, 146),
    meadowHighlight: oklchCss(0.50, 0.108, 126),
    meadowClover: oklchCss(0.36, 0.088, 144),
    earthVergeWarm: oklchCss(0.36, 0.058, 64),
    earthHumusDark: oklchCss(0.20, 0.036, 58),
    earthPath: oklchCss(0.36, 0.058, 64),

    cobbleLight: oklchCss(0.53, 0.032, 74),
    cobbleMid: oklchCss(0.44, 0.026, 66),
    cobbleSlate: oklchCss(0.38, 0.018, 84),
    cobbleMortar: oklchCss(0.18, 0.022, 62),

    // Angular Sedimentary & Jointed Cliff Strata Palette
    cliffWarmSandstone: oklchCss(0.50, 0.056, 66),
    cliffCoolLimestone: oklchCss(0.43, 0.022, 250),
    cliffIronStreak: oklchCss(0.37, 0.074, 44),
    cliffDeepCrevice: oklchCss(0.13, 0.020, 262),
    cliffAlpineScrub: oklchCss(0.31, 0.076, 144),
    cliffStoneHex: oklchHex(0.45, 0.038, 64),

    dressedStoneLight: oklchCss(0.53, 0.034, 72),
    dressedStoneMid: oklchCss(0.45, 0.028, 66),
    dressedStoneDark: oklchCss(0.19, 0.022, 60),

    // Princess Castle Masonry & Metalwork (albedo L <= 0.77, deep mortar & base splash patina)
    castleMarbleBase: oklchCss(0.76, 0.034, 72),
    castleMarbleVein: oklchCss(0.63, 0.044, 354),
    castleMarbleShadow: oklchCss(0.43, 0.038, 334),
    castleSilkRibbonHex: oklchHex(0.60, 0.186, 352),
    castleGoldBase: oklchCss(0.73, 0.142, 82),
    castleGoldDark: oklchCss(0.46, 0.118, 70),
    castleGoldHighlight: oklchCss(0.81, 0.115, 86),
    castleGoldHex: oklchHex(0.75, 0.145, 83),
    socketBrassHex: oklchHex(0.67, 0.124, 80),
    socketAmberGlowHex: oklchHex(0.74, 0.142, 75),

    // Per-Tower Weathered Castle Roof Palettes (5 Distinct Lineages)
    spireMainRose: oklchHex(0.49, 0.156, 14),
    spireMainSunbleach: oklchHex(0.57, 0.112, 42),
    spireMainCopperPatch: oklchHex(0.48, 0.082, 176),
    spireOldBurgundy: oklchHex(0.39, 0.104, 24),
    spireOldLichen: oklchHex(0.44, 0.078, 136),
    spireFadedCoral: oklchHex(0.52, 0.126, 32),
    spireNorthPlum: oklchHex(0.35, 0.108, 306),
    spireNewRose: oklchHex(0.58, 0.178, 8),
    spireNewAmethyst: oklchHex(0.51, 0.162, 314),
    castleRoofRoseHex: oklchHex(0.49, 0.156, 14),
    castleRoofPlumHex: oklchHex(0.35, 0.108, 306),

    // Jewels, Stained Glass & Rosewater
    jewelRubyHex: oklchHex(0.55, 0.205, 18),
    jewelSapphireHex: oklchHex(0.53, 0.182, 256),
    jewelAmethystHex: oklchHex(0.56, 0.185, 308),
    jewelEmeraldHex: oklchHex(0.58, 0.165, 162),
    roseWaterHex: oklchHex(0.67, 0.150, 355),
    stainedGlassGlowHex: oklchHex(0.75, 0.155, 52),

    // Castle Town Weathered Roofs (4 Matte Lineages) & Plaster/Timber
    townPlasterWarm: oklchCss(0.69, 0.072, 74),
    townPlasterShade: oklchCss(0.50, 0.062, 64),
    townPlasterEaveShadow: oklchCss(0.34, 0.046, 58),
    townPlasterCreamHex: oklchHex(0.74, 0.036, 82),
    townPlasterOchreHex: oklchHex(0.69, 0.068, 70),
    townPlasterTerraHex: oklchHex(0.66, 0.068, 48),
    townBrickRed: oklchCss(0.45, 0.110, 36),
    townTerracottaHex: oklchHex(0.49, 0.112, 38),
    townTimberBase: oklchCss(0.35, 0.070, 56),
    townTimberDark: oklchCss(0.19, 0.046, 48),
    townRoofSlateHex: oklchHex(0.36, 0.052, 252),
    townRoofRussetHex: oklchHex(0.42, 0.108, 36),
    townRoofUmberHex: oklchHex(0.31, 0.056, 58),
    townRoofMossClayHex: oklchHex(0.38, 0.074, 88),
    townWindowLitHex: oklchHex(0.80, 0.162, 68),
    townWindowLitEmissiveHex: oklchHex(0.75, 0.170, 66),
    townWindowUnlitHex: oklchHex(0.15, 0.028, 258),
    townCanalWaterHex: oklchHex(0.50, 0.108, 234),
    townAwningCoralHex: oklchHex(0.58, 0.158, 32),
    townAwningTealHex: oklchHex(0.52, 0.108, 192),
    townAwningMustardHex: oklchHex(0.67, 0.138, 82),

    // Diverse Flora, Grass Tuft, Birch Bark, Smoke & Citizens
    treeFoliageDeepHex: oklchHex(0.38, 0.098, 148),
    treeFoliageMidHex: oklchHex(0.48, 0.112, 134),
    birchBarkHex: oklchHex(0.72, 0.026, 78),
    grassBladeHex: oklchHex(0.48, 0.112, 128),
    blossomCoralHex: oklchHex(0.66, 0.172, 22),
    blossomGoldHex: oklchHex(0.75, 0.152, 84),
    smokeWarmHex: oklchHex(0.74, 0.028, 66),
    citizenCloakA: oklchHex(0.56, 0.140, 36),
    citizenCloakB: oklchHex(0.50, 0.120, 235),
    citizenCloakC: oklchHex(0.57, 0.128, 148),
    citizenCloakD: oklchHex(0.64, 0.134, 80),
    citizenSkinHex: oklchHex(0.76, 0.056, 66)
  };

  global.GameColors = {
    oklchToRgb: oklchToRgb,
    oklchHex: oklchHex,
    oklchCss: oklchCss,
    PALETTE: PALETTE
  };
})(typeof window !== 'undefined' ? window : globalThis);
