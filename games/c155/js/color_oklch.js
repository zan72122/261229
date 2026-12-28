(function (global) {
  'use strict';

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function linearToSrgbChannel(c) {
    const v = clamp01(c);
    return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  }

  // Exact OKLCH (L in 0..1, C >= 0, H in degrees) -> sRGB [0..1, 0..1, 0..1]
  function oklchToRgb01(L, C, Hdeg) {
    const hRad = (Hdeg * Math.PI) / 180;
    const a = C * Math.cos(hRad);
    const b = C * Math.sin(hRad);

    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;

    const lr = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    const lg = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    const lb = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

    return [
      linearToSrgbChannel(lr),
      linearToSrgbChannel(lg),
      linearToSrgbChannel(lb)
    ];
  }

  function oklchToHexInt(L, C, Hdeg) {
    const rgb = oklchToRgb01(L, C, Hdeg);
    const r = Math.round(rgb[0] * 255);
    const g = Math.round(rgb[1] * 255);
    const b = Math.round(rgb[2] * 255);
    return (r << 16) | (g << 8) | b;
  }

  function oklchToCss(L, C, Hdeg, alpha) {
    const rgb = oklchToRgb01(L, C, Hdeg);
    const r = Math.round(rgb[0] * 255);
    const g = Math.round(rgb[1] * 255);
    const b = Math.round(rgb[2] * 255);
    if (alpha !== undefined && alpha < 1) {
      return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
    }
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  // Curated OKLCH color palette avoiding washed-out monochrome pastels and white blowout
  const PALETTE = {
    skyZenith: oklchToHexInt(0.32, 0.042, 248),
    skyMid: oklchToHexInt(0.54, 0.058, 66),
    skyHorizon: oklchToHexInt(0.38, 0.052, 48),
    fogColor: oklchToHexInt(0.45, 0.048, 56),

    tableWoodDark: [0.27, 0.052, 46],
    tableWoodMid: [0.37, 0.068, 53],
    tableWoodHighlight: [0.46, 0.072, 58],

    hinokiBase: [0.76, 0.072, 79],
    hinokiGrain: [0.68, 0.084, 72],
    hinokiEdge: [0.62, 0.082, 68],

    konnyakuSkin: oklchToRgb01(0.51, 0.196, 29),
    konnyakuInner: oklchToRgb01(0.61, 0.212, 33),
    konnyakuStage2Skin: oklchToRgb01(0.48, 0.205, 27),
    konnyakuToughRind: oklchToRgb01(0.31, 0.092, 24),
    konnyakuToughInner: oklchToRgb01(0.62, 0.216, 32),

    bambooLight: [0.72, 0.098, 86],
    bambooMid: [0.61, 0.102, 81],
    bambooDark: [0.45, 0.085, 74],

    indigoDark: [0.24, 0.072, 258],
    indigoMid: [0.33, 0.088, 255],
    raySkinNode: [0.79, 0.032, 82],

    celadonBase: [0.56, 0.058, 166],
    celadonDark: [0.40, 0.052, 168],
    whetstoneBase: [0.49, 0.038, 58],

    steelSpine: [0.66, 0.012, 245],
    steelEdge: [0.85, 0.008, 240],
    brassGold: oklchToHexInt(0.71, 0.118, 82),
    waterTint: oklchToHexInt(0.76, 0.042, 205),
    sunLight: oklchToHexInt(0.93, 0.038, 78),
    fillLight: oklchToHexInt(0.72, 0.045, 235),
    rimLight: oklchToHexInt(0.84, 0.085, 58)
  };

  global.KonnyakuColor = {
    oklchToRgb01: oklchToRgb01,
    oklchToHexInt: oklchToHexInt,
    oklchToCss: oklchToCss,
    PALETTE: PALETTE
  };
})(window);
