/**
 * OKLCH Perceptual Color Engine & Palette
 * Avoids flat uniform pastel washes and white clipping by pairing rich mid-tones,
 * deep structural darks, warm honey town lights, and saturated jewel accents.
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

  function oklchToRgb(L, C, Hdeg) {
    var hRad = (Hdeg * Math.PI) / 180;
    var a = C * Math.cos(hRad);
    var b = C * Math.sin(hRad);

    var l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    var m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    var s_ = L - 0.0894841775 * a - 1.2914855480 * b;

    var l = l_ * l_ * l_;
    var m = m_ * m_ * m_;
    var s = s_ * s_ * s_;

    var rLin = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    var gLin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    var bLin = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

    return {
      r: Math.round(linearToSrgb(rLin) * 255),
      g: Math.round(linearToSrgb(gLin) * 255),
      b: Math.round(linearToSrgb(bLin) * 255)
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
    // Sky & Atmosphere
    skyZenithBright: oklchHex(0.42, 0.115, 256),
    skyHorizonWarm: oklchHex(0.67, 0.095, 38),
    skyZenithDark: oklchHex(0.22, 0.075, 265),
    skyHorizonCold: oklchHex(0.34, 0.065, 252),

    // Ground, Meadow & Cobblestone
    meadowBase: oklchCss(0.48, 0.105, 140),
    meadowDark: oklchCss(0.34, 0.085, 146),
    meadowHighlight: oklchCss(0.58, 0.115, 132),
    earthPath: oklchCss(0.46, 0.065, 68),
    cobbleLight: oklchCss(0.58, 0.032, 75),
    cobbleMid: oklchCss(0.46, 0.030, 255),
    cobbleMortar: oklchCss(0.28, 0.025, 260),
    cliffStoneHex: oklchHex(0.46, 0.042, 65),

    // Princess Castle (Saturated rose/berry/ivory/gold with dark crevices, no whitewash)
    castleMarbleBase: oklchCss(0.83, 0.036, 72),
    castleMarbleVein: oklchCss(0.71, 0.052, 350),
    castleMarbleShadow: oklchCss(0.56, 0.048, 325),
    castleRoofRoseHex: oklchHex(0.56, 0.175, 10),
    castleRoofPlumHex: oklchHex(0.45, 0.145, 312),
    castleSilkRibbonHex: oklchHex(0.63, 0.195, 352),
    castleGoldBase: oklchCss(0.75, 0.148, 82),
    castleGoldDark: oklchCss(0.52, 0.125, 72),
    castleGoldHighlight: oklchCss(0.87, 0.12, 88),
    castleGoldHex: oklchHex(0.77, 0.15, 83),

    // Jewels & Rosewater
    jewelRubyHex: oklchHex(0.56, 0.21, 18),
    jewelSapphireHex: oklchHex(0.54, 0.185, 256),
    jewelAmethystHex: oklchHex(0.57, 0.19, 308),
    jewelEmeraldHex: oklchHex(0.60, 0.17, 162),
    roseWaterHex: oklchHex(0.68, 0.155, 355),
    stainedGlassGlowHex: oklchHex(0.78, 0.165, 35),

    // Castle Town (Warm earthy ochre, timber, slate, glowing honey lights -> dark slate)
    townPlasterWarm: oklchCss(0.71, 0.078, 72),
    townPlasterShade: oklchCss(0.55, 0.068, 62),
    townBrickRed: oklchCss(0.49, 0.115, 36),
    townTimberBase: oklchCss(0.39, 0.075, 56),
    townTimberDark: oklchCss(0.26, 0.055, 50),
    townRoofSlateHex: oklchHex(0.43, 0.068, 252),
    townRoofRussetHex: oklchHex(0.47, 0.115, 38),
    townRoofMossHex: oklchHex(0.44, 0.078, 152),
    townWindowLitHex: oklchHex(0.82, 0.17, 74),
    townWindowLitEmissiveHex: oklchHex(0.76, 0.175, 68),
    townWindowUnlitHex: oklchHex(0.23, 0.032, 260),
    townCanalWaterHex: oklchHex(0.54, 0.115, 232),
    townAwningCoralHex: oklchHex(0.61, 0.165, 32),
    townAwningTealHex: oklchHex(0.56, 0.115, 192),
    townAwningMustardHex: oklchHex(0.70, 0.145, 82),

    // Flora & Citizens
    treeFoliageDeepHex: oklchHex(0.43, 0.105, 146),
    treeFoliageMidHex: oklchHex(0.51, 0.12, 136),
    blossomCoralHex: oklchHex(0.67, 0.175, 22),
    blossomGoldHex: oklchHex(0.76, 0.155, 84),
    smokeWarmHex: oklchHex(0.78, 0.022, 75),
    citizenCloakA: oklchHex(0.58, 0.145, 36),
    citizenCloakB: oklchHex(0.53, 0.125, 235),
    citizenCloakC: oklchHex(0.60, 0.135, 148),
    citizenCloakD: oklchHex(0.66, 0.14, 80),
    citizenSkinHex: oklchHex(0.80, 0.058, 65)
  };

  global.GameColors = {
    oklchToRgb: oklchToRgb,
    oklchHex: oklchHex,
    oklchCss: oklchCss,
    PALETTE: PALETTE
  };
})(window);
