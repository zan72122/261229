/**
 * OKLCH Perceptual Color Engine & Binary-Search Gamut Mapper
 * - Preserves exact perceptual lightness L and hue H via 10-step chroma binary search
 * - Prevents sRGB channel clipping, hue shifts, and ACES tone-mapping white blowout (albedo L <= 0.81)
 * - Pairs rich mid-tones with deep structural darks (L = 0.16..0.24) and natural stone hues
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

  function isLinearInGamut(lin) {
    var eps = 0.00005;
    return (
      lin.r >= -eps && lin.r <= 1 + eps &&
      lin.g >= -eps && lin.g <= 1 + eps &&
      lin.b >= -eps && lin.b <= 1 + eps
    );
  }

  /**
   * Gamut-mapped OKLCH -> sRGB (0..255).
   * Attenuates chroma C via 10 binary-search iterations when (L, C, H) exceeds sRGB gamut,
   * strictly preserving hue angle H and perceptual lightness L.
   */
  function oklchToRgb(L, C, Hdeg) {
    var lClamped = clamp01(L);
    if (lClamped <= 0.0) return { r: 0, g: 0, b: 0 };
    if (lClamped >= 1.0) return { r: 255, g: 255, b: 255 };

    var cTarget = Math.max(0, C || 0);
    var hRad = ((Hdeg || 0) * Math.PI) / 180;
    var lin = oklchToLinearRaw(lClamped, cTarget, hRad);

    if (!isLinearInGamut(lin) && cTarget > 0) {
      var lo = 0.0;
      var hi = cTarget;
      for (var iter = 0; iter < 10; iter++) {
        var mid = (lo + hi) * 0.5;
        var testLin = oklchToLinearRaw(lClamped, mid, hRad);
        if (isLinearInGamut(testLin)) {
          lo = mid;
        } else {
          hi = mid;
        }
      }
      lin = oklchToLinearRaw(lClamped, lo, hRad);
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
    // 3-Stop Atmospheric Sky & Drifting Clouds (Day -> Dusk/Night Indigo)
    skyZenithBright: oklchHex(0.46, 0.125, 252),
    skyMidBright: oklchHex(0.66, 0.078, 245),
    skyHorizonWarm: oklchHex(0.76, 0.072, 58),
    skyZenithDark: oklchHex(0.19, 0.072, 268),
    skyMidDark: oklchHex(0.24, 0.064, 262),
    skyHorizonCold: oklchHex(0.30, 0.055, 256),
    cloudDayHex: oklchHex(0.80, 0.024, 72),
    cloudNightHex: oklchHex(0.34, 0.044, 264),

    // Distant Scenery Rings (Mid-ground sage pasture hills + Far atmospheric mauve mountains)
    farHillSageHex: oklchHex(0.46, 0.065, 148),
    farHillNightHex: oklchHex(0.26, 0.042, 165),
    farHillTreeHex: oklchHex(0.35, 0.062, 150),
    farMountainDayHex: oklchHex(0.52, 0.055, 268),
    farMountainNightHex: oklchHex(0.24, 0.046, 264),

    // Meadow, Natural Cobblestone (Zero blue H=255!), Cliff Strata & Dressed Fieldstone
    meadowBase: oklchCss(0.47, 0.102, 138),
    meadowDark: oklchCss(0.33, 0.084, 145),
    meadowHighlight: oklchCss(0.57, 0.112, 130),
    meadowClover: oklchCss(0.41, 0.092, 148),
    earthPath: oklchCss(0.43, 0.054, 68),
    cobbleLight: oklchCss(0.54, 0.030, 76),
    cobbleMid: oklchCss(0.46, 0.024, 68),
    cobbleSlate: oklchCss(0.41, 0.016, 86),
    cobbleMortar: oklchCss(0.21, 0.022, 65),
    cliffStoneHex: oklchHex(0.46, 0.036, 66),
    dressedStoneLight: oklchCss(0.55, 0.032, 72),
    dressedStoneMid: oklchCss(0.47, 0.028, 66),
    dressedStoneDark: oklchCss(0.22, 0.022, 62),

    // Princess Castle (Albedo L <= 0.78..0.81 to prevent white blowout; deep L=0.46 joints)
    castleMarbleBase: oklchCss(0.78, 0.032, 74),
    castleMarbleVein: oklchCss(0.65, 0.045, 352),
    castleMarbleShadow: oklchCss(0.46, 0.040, 332),
    castleRoofRoseHex: oklchHex(0.55, 0.172, 12),
    castleRoofPlumHex: oklchHex(0.44, 0.142, 312),
    castleSilkRibbonHex: oklchHex(0.61, 0.188, 352),
    castleGoldBase: oklchCss(0.73, 0.142, 82),
    castleGoldDark: oklchCss(0.47, 0.118, 70),
    castleGoldHighlight: oklchCss(0.81, 0.115, 86),
    castleGoldHex: oklchHex(0.75, 0.145, 83),
    socketBrassHex: oklchHex(0.68, 0.125, 80),
    socketAmberGlowHex: oklchHex(0.74, 0.142, 75),

    // Jewels, Stained Glass & Rosewater
    jewelRubyHex: oklchHex(0.55, 0.205, 18),
    jewelSapphireHex: oklchHex(0.53, 0.182, 256),
    jewelAmethystHex: oklchHex(0.56, 0.185, 308),
    jewelEmeraldHex: oklchHex(0.58, 0.165, 162),
    roseWaterHex: oklchHex(0.67, 0.150, 355),
    stainedGlassGlowHex: oklchHex(0.75, 0.155, 52),

    // Castle Town (Warm ochre plaster, russet brick wainscot, dark oak, slate & honey windows)
    townPlasterWarm: oklchCss(0.70, 0.072, 74),
    townPlasterShade: oklchCss(0.52, 0.062, 64),
    townPlasterEaveShadow: oklchCss(0.38, 0.048, 58),
    townBrickRed: oklchCss(0.47, 0.112, 36),
    townTerracottaHex: oklchHex(0.51, 0.114, 38),
    townTimberBase: oklchCss(0.37, 0.072, 56),
    townTimberDark: oklchCss(0.21, 0.048, 48),
    townRoofSlateHex: oklchHex(0.42, 0.064, 252),
    townRoofRussetHex: oklchHex(0.46, 0.112, 38),
    townRoofMossHex: oklchHex(0.43, 0.075, 152),
    townWindowLitHex: oklchHex(0.80, 0.158, 70),
    townWindowLitEmissiveHex: oklchHex(0.75, 0.165, 68),
    townWindowUnlitHex: oklchHex(0.18, 0.030, 258),
    townCanalWaterHex: oklchHex(0.53, 0.112, 232),
    townAwningCoralHex: oklchHex(0.60, 0.162, 32),
    townAwningTealHex: oklchHex(0.55, 0.112, 192),
    townAwningMustardHex: oklchHex(0.69, 0.142, 82),

    // Diverse Flora, Smoke & Citizens
    treeFoliageDeepHex: oklchHex(0.44, 0.102, 146),
    treeFoliageMidHex: oklchHex(0.53, 0.115, 136),
    blossomCoralHex: oklchHex(0.66, 0.172, 22),
    blossomGoldHex: oklchHex(0.75, 0.152, 84),
    smokeWarmHex: oklchHex(0.77, 0.020, 75),
    citizenCloakA: oklchHex(0.57, 0.142, 36),
    citizenCloakB: oklchHex(0.52, 0.122, 235),
    citizenCloakC: oklchHex(0.59, 0.132, 148),
    citizenCloakD: oklchHex(0.65, 0.136, 80),
    citizenSkinHex: oklchHex(0.77, 0.056, 66)
  };

  global.GameColors = {
    oklchToRgb: oklchToRgb,
    oklchHex: oklchHex,
    oklchCss: oklchCss,
    PALETTE: PALETTE
  };
})(typeof window !== 'undefined' ? window : globalThis);
