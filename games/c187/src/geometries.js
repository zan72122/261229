// src/geometries.js
// High-subdivision stylized PBR geometry builders (v3 full visual overhaul):
// - applyWorldBoxUVs normalized world-space box UV helper on createBeveledBlock + long-grain Pizza Paddle UVs
// - 96x36 non-axisymmetric hand-napped RoundCakeGeometry with raised outer crown lip, 4-tier turntable grooves & unfolded continuous side UVs
// - 10-flute sharp star-nozzle whipped cream rosettes & bottom shell borders
// - 6 distinct organic Strawberry shape variants (fan wedge, conical, curved, plump round, tall slender, asymmetric cheek),
//   0.78..1.24 scale spread, 10..26 deg natural tilt, cream dimple nest collar & tilt-shifted contact AO
// - Organic Boulevard & Indoor Trees: tapered curved bark trunk -> 3..4 primary limbs -> penetrating twigs ->
//   vertex-normal-welded 3D noise tufts (18 per street tree) + merged 3D leaf-sprig silhouette clusters
// - 2-layer U-folded soft herringbone linen napkin, concave saddle brass cutlery rest, and bolstered mirror silver fork.
(function (global) {
  'use strict';

  function detRand(seed) {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function smoothStep(edge0, edge1, x) {
    const t = Math.max(0.0, Math.min(1.0, (x - edge0) / Math.max(1e-6, edge1 - edge0)));
    return t * t * (3.0 - 2.0 * t);
  }

  // Self-contained BufferGeometry merger (core three.min.js r128 does not include BufferGeometryUtils)
  function mergeBufferGeometriesList(geos) {
    let totalVerts = 0;
    let totalIndices = 0;
    for (let i = 0; i < geos.length; i++) {
      const g = geos[i];
      const pCount = g.attributes.position.count;
      totalVerts += pCount;
      totalIndices += g.index ? g.index.count : pCount;
    }

    const posArr = new Float32Array(totalVerts * 3);
    const normArr = new Float32Array(totalVerts * 3);
    const uvArr = new Float32Array(totalVerts * 2);
    const idxArr = new Uint32Array(totalIndices);

    let vOffset = 0;
    let iOffset = 0;
    for (let i = 0; i < geos.length; i++) {
      const g = geos[i];
      const pos = g.attributes.position;
      const norm = g.attributes.normal;
      const uv = g.attributes.uv;
      const pCount = pos.count;

      for (let v = 0; v < pCount; v++) {
        posArr[(vOffset + v) * 3]     = pos.getX(v);
        posArr[(vOffset + v) * 3 + 1] = pos.getY(v);
        posArr[(vOffset + v) * 3 + 2] = pos.getZ(v);

        if (norm) {
          normArr[(vOffset + v) * 3]     = norm.getX(v);
          normArr[(vOffset + v) * 3 + 1] = norm.getY(v);
          normArr[(vOffset + v) * 3 + 2] = norm.getZ(v);
        }
        if (uv) {
          uvArr[(vOffset + v) * 2]     = uv.getX(v);
          uvArr[(vOffset + v) * 2 + 1] = uv.getY(v);
        }
      }

      if (g.index) {
        const idx = g.index;
        for (let k = 0; k < idx.count; k++) {
          idxArr[iOffset + k] = idx.getX(k) + vOffset;
        }
        iOffset += idx.count;
      } else {
        for (let k = 0; k < pCount; k++) {
          idxArr[iOffset + k] = vOffset + k;
        }
        iOffset += pCount;
      }
      vOffset += pCount;
    }

    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    merged.setIndex(new THREE.BufferAttribute(idxArr, 1));
    return merged;
  }

  // World-space normalized box-projection UV helper for ExtrudeGeometry blocks
  function applyWorldBoxUVs(geo, opts) {
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    let uv = geo.attributes.uv;
    if (!uv || uv.count !== pos.count) {
      uv = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
      geo.setAttribute('uv', uv);
    }

    const scaleU = (opts && opts.scaleU !== undefined) ? opts.scaleU : 1.0;
    const scaleV = (opts && opts.scaleV !== undefined) ? opts.scaleV : 1.0;
    const swapXZ = Boolean(opts && opts.swapXZ);
    const verticalGrain = Boolean(opts && opts.verticalGrain);

    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      const nx = Math.abs(norm.getX(i));
      const ny = Math.abs(norm.getY(i));
      const nz = Math.abs(norm.getZ(i));

      let u, v;
      if (ny >= 0.5) {
        if (swapXZ) {
          u = pz * scaleU + 0.5;
          v = px * scaleV + 0.5;
        } else {
          u = px * scaleU + 0.5;
          v = pz * scaleV + 0.5;
        }
      } else if (nz >= nx) {
        if (verticalGrain) {
          u = py * scaleU + 0.5;
          v = px * scaleV + 0.5;
        } else {
          u = px * scaleU + 0.5;
          v = py * scaleV + 0.5;
        }
      } else {
        if (verticalGrain) {
          u = py * scaleU + 0.5;
          v = pz * scaleV + 0.5;
        } else {
          u = pz * scaleU + 0.5;
          v = py * scaleV + 0.5;
        }
      }
      uv.setXY(i, u, v);
    }
    uv.needsUpdate = true;
    return geo;
  }

  // Beveled rounded block via ExtrudeGeometry with clean normalized box UVs
  function createBeveledBlock(width, height, depth, radius, curveSegs, uvOpts) {
    const r = Math.min(radius || 0.06, width * 0.35, depth * 0.35, height * 0.35);
    const segs = Math.max(6, curveSegs || 8);
    const w = Math.max(0.004, width - r * 2);
    const d = Math.max(0.004, depth - r * 2);
    const hw = w / 2;
    const hd = d / 2;

    const shape = new THREE.Shape();
    shape.moveTo(-hw, -hd - r);
    shape.lineTo(hw, -hd - r);
    shape.absarc(hw, -hd, r, -Math.PI / 2, 0, false);
    shape.lineTo(hw + r, hd);
    shape.absarc(hw, hd, r, 0, Math.PI / 2, false);
    shape.lineTo(-hw, hd + r);
    shape.absarc(-hw, hd, r, Math.PI / 2, Math.PI, false);
    shape.lineTo(-hw - r, -hd);
    shape.absarc(-hw, -hd, r, Math.PI, Math.PI * 1.5, false);

    const extrudeDepth = Math.max(0.006, height - r * 1.4);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: extrudeDepth,
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: r * 0.7,
      bevelThickness: r * 0.7,
      curveSegments: segs
    });
    geo.rotateX(-Math.PI / 2);
    geo.center();
    geo.computeVertexNormals();
    applyWorldBoxUVs(geo, uvOpts);
    return geo;
  }

  // Rimmed Bone-China Porcelain Plate via LatheGeometry (64 radial segments, CCW bottom-to-top)
  function createPorcelainPlateGeometry(outerRadius, height) {
    const r = outerRadius || 1.85;
    const h = height || 0.18;
    const pts = [
      new THREE.Vector2(0.0,      0.0),
      new THREE.Vector2(r * 0.56, 0.0),
      new THREE.Vector2(r * 0.60, 0.0),
      new THREE.Vector2(r * 0.62, h * 0.16),
      new THREE.Vector2(r * 0.78, h * 0.34),
      new THREE.Vector2(r * 0.95, h * 0.76),
      new THREE.Vector2(r * 1.00, h * 0.96),
      new THREE.Vector2(r * 0.99, h * 1.00),
      new THREE.Vector2(r * 0.93, h * 0.95),
      new THREE.Vector2(r * 0.75, h * 0.38),
      new THREE.Vector2(r * 0.64, h * 0.19),
      new THREE.Vector2(r * 0.54, h * 0.16),
      new THREE.Vector2(0.0,      h * 0.155)
    ];

    const geo = new THREE.LatheGeometry(pts, 64);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      uv.setXY(i, 0.5 + px / (r * 2.0), 0.5 + pz / (r * 2.0));
    }
    uv.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  // Hand-Spatulated 96x36 Non-Axisymmetric Nappe Shortcake Base:
  // - Soft raised outer crown lip (+0.014m) where palette knife sweeps cream up from side to top
  // - 4-band turntable side grooves + cream lip swell around mid sponge band + circumferential organic undulation
  // - Continuous unfolded shoulder-to-side UVs synchronized 1:1 with Radiosity (worldHalfExtent = r * 1.55)!
  function createRoundCakeGeometry(radius, height) {
    const r = radius || 1.35;
    const h = height || 0.58;
    const scaleH = Math.min(1.0, h / 0.45);
    const crownLift = 0.016 * scaleH;

    // 36 profile points: 2 bottom + 18 side wall + 9 rounded shoulder & crown lip + 7 dished top plateau
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(r * 0.988, 0.0)
    ];

    // 18 side-wall steps (y = 0.015h .. 0.875h) with soft cream lip swell around mid sponge band (y ~= 0.48h)
    const sideSteps = 18;
    const lipAmp = 0.011 * scaleH;
    for (let s = 1; s <= sideSteps; s++) {
      const t = s / sideSteps;
      const y = h * (0.015 + t * 0.860);
      const yFrac = y / h;
      const spongeLip = (Math.exp(-Math.pow((yFrac - 0.38) / 0.065, 2)) +
                         Math.exp(-Math.pow((yFrac - 0.58) / 0.065, 2))) * lipAmp;
      pts.push(new THREE.Vector2(r + spongeLip, y));
    }

    // 9 shoulder & nappe crown-return lip steps (rich rounded shoulder curving up over +0.014m outer crown lip)
    const shoulderSpecs = [
      [0.999, 0.905, 0.00],
      [0.994, 0.935, 0.12],
      [0.985, 0.962, 0.32],
      [0.971, 0.984, 0.58],
      [0.953, 0.996, 0.82],
      [0.932, 1.000, 0.97],
      [0.908, 1.000, 1.00], // Crown lip peak (+0.014m)
      [0.880, 1.000, 0.86],
      [0.845, 1.000, 0.62]
    ];
    const crownCrestIdx = 2 + sideSteps + 6; // Index of crown lip peak
    for (let k = 0; k < shoulderSpecs.length; k++) {
      const sp = shoulderSpecs[k];
      pts.push(new THREE.Vector2(r * sp[0], h * sp[1] + crownLift * sp[2]));
    }

    // 7 inner top plateau rings gently settling into hand-spatulated flat basin (y = h)
    const topSpecs = [
      [0.790, 0.36],
      [0.720, 0.14],
      [0.620, 0.03],
      [0.480, 0.00],
      [0.320, 0.00],
      [0.160, 0.00],
      [0.000, 0.00]
    ];
    for (let m = 0; m < topSpecs.length; m++) {
      pts.push(new THREE.Vector2(r * topSpecs[m][0], h + crownLift * topSpecs[m][1]));
    }

    const numProfile = pts.length; // 36
    // Precompute continuous unfolded radius per profile ring (1:1 planar on top, unfolded arc-length down side!)
    const rUnfolded = new Float32Array(numProfile);
    for (let j = crownCrestIdx; j < numProfile; j++) {
      rUnfolded[j] = pts[j].x;
    }
    let accArc = 0.0;
    const maxUnfoldR = r * 1.50;
    for (let j = crownCrestIdx - 1; j >= 1; j--) {
      const dx = pts[j].x - pts[j + 1].x;
      const dy = pts[j].y - pts[j + 1].y;
      accArc += Math.hypot(dx, dy);
      rUnfolded[j] = Math.min(maxUnfoldR, pts[crownCrestIdx].x + accArc * 0.85);
    }
    rUnfolded[0] = 0.0;

    const radialSegs = 96;
    const geo = new THREE.LatheGeometry(pts, radialSegs);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const denom = r * 3.10; // Matches worldHalfExtent = r * 1.55 (2 * 1.55 = 3.10)!

    // LatheGeometry vertex layout: (radialSegs + 1) columns x numProfile rows -> index = col * numProfile + row
    for (let col = 0; col <= radialSegs; col++) {
      const frac = (col === radialSegs) ? 0.0 : (col / radialSegs);
      const phi = frac * Math.PI * 2.0;
      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);

      for (let row = 0; row < numProfile; row++) {
        const idx = col * numProfile + row;
        let vx = pos.getX(idx);
        let vy = pos.getY(idx);
        let vz = pos.getZ(idx);

        // Continuous unfolded UV (zero vertical stretching on cake side wall!)
        const uRad = rUnfolded[row] / denom;
        uv.setXY(idx, 0.5 + sinP * uRad, 0.5 + cosP * uRad);

        // Non-axisymmetric hand-nappe 3D sculptural displacement (keep seam col=0 & col=radialSegs identical!)
        if (row >= 1 && row < numProfile - 1) {
          const rHoriz = Math.hypot(vx, vz);
          const rNorm = rHoriz / Math.max(1e-5, r);
          const yNorm = Math.max(0.0, Math.min(1.0, vy / Math.max(1e-5, h)));

          // 1. Crown & top-outer gentle hand-spatulated height wave (+/-0.007m)
          const topMask = smoothStep(0.52, 0.94, rNorm) * smoothStep(0.75, 0.96, yNorm);
          const dy = (Math.sin(phi * 3.0 + 0.6) * 0.0048 + Math.cos(phi * 7.0 - 1.1) * 0.0026) * topMask * scaleH;
          vy += dy;

          // 2. Side wall 4-tier turntable palette-knife ribbon grooves & subtle hand pressure wave
          const sideMask = smoothStep(0.03, 0.14, yNorm) * (1.0 - smoothStep(0.86, 0.985, yNorm));
          const dr = (Math.sin(yNorm * Math.PI * 7.5 + Math.sin(phi * 2.0) * 0.6) * 0.0052 +
                      Math.cos(phi * 5.0 + vy * 6.0) * 0.0024) * sideMask * scaleH;
          if (rHoriz > 1e-4) {
            const rScale = (rHoriz + dr) / rHoriz;
            vx *= rScale;
            vz *= rScale;
          }
          pos.setXYZ(idx, vx, vy, vz);
        }
      }
    }

    pos.needsUpdate = true;
    uv.needsUpdate = true;
    geo.computeVertexNormals();

    // Weld normals across phi = 0 / 2*PI LatheGeometry seam so zero vertical shading seam ever appears
    const norm = geo.attributes.normal;
    for (let row = 0; row < numProfile; row++) {
      const i0 = row;
      const iLast = radialSegs * numProfile + row;
      const nx = norm.getX(i0) + norm.getX(iLast);
      const ny = norm.getY(i0) + norm.getY(iLast);
      const nz = norm.getZ(i0) + norm.getZ(iLast);
      const len = Math.hypot(nx, ny, nz) || 1.0;
      norm.setXYZ(i0, nx / len, ny / len, nz / len);
      norm.setXYZ(iLast, nx / len, ny / len, nz / len);
    }
    norm.needsUpdate = true;
    return geo;
  }

  // Crisp 10-flute Star-Nozzle Piped Whipped Cream Rosette with Peaked Swirl Tip (28x20 segments)
  function createCreamRosetteGeometry(radius, height) {
    const r = radius || 0.115;
    const h = height || 0.092;
    const radSegs = 28;
    const heightSegs = 20;
    const geo = new THREE.SphereGeometry(1.0, radSegs, heightSegs);
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);

      const t = Math.max(0, Math.min(1, (vy + 1.0) * 0.5));
      const ang = Math.atan2(vz, vx);
      const twist = t * 2.15;
      // Sharp star-nozzle crease (deep concave valley + crisp extruded ridge across 10 flutes!)
      const rawStar = 0.5 + 0.5 * Math.cos((ang + twist) * 10.0);
      const sharpStar = Math.pow(rawStar, 0.62) * 2.0 - 1.0;

      const profileR = Math.pow(Math.sin(Math.min(0.985, t * 0.88 + 0.12) * Math.PI), 0.66) * (1.0 - t * 0.34);
      const ribAmp = 0.24 * (1.0 - t * 0.20) * Math.sin(t * Math.PI);
      const finalR = r * Math.max(0.015, profileR * (1.0 + sharpStar * ribAmp));
      const finalY = h * Math.pow(t, 0.84);
      // Cute piped pastry tip curl
      const tipCurl = Math.pow(Math.max(0, t - 0.70) / 0.30, 2.0) * 0.014;

      pos.setXYZ(i, Math.cos(ang) * finalR + tipCurl, finalY, Math.sin(ang) * finalR + tipCurl * 0.4);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  // Piped shell border puff for bottom cake-to-plate seam
  function createCreamShellPuffGeometry(radius) {
    const r = radius || 0.075;
    const geo = createCreamRosetteGeometry(r, r * 0.80);
    geo.scale(1.20, 0.84, 0.92);
    geo.computeVertexNormals();
    return geo;
  }

  // Soft squished whipped-cream dimple collar hugging the base of sunken tilted strawberries
  function createBerryCreamCollarGeometry() {
    const geo = new THREE.TorusGeometry(0.175, 0.032, 14, 32);
    geo.rotateX(Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      const ang = Math.atan2(pz, px);
      const wave = 1.0 + 0.12 * Math.sin(ang * 7.0) + 0.06 * Math.cos(ang * 4.0);
      pos.setXYZ(i, px * wave, Math.max(-0.004, py * 0.48 + 0.008), pz * wave);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  // Fluted Tall Parfait Glass via LatheGeometry (48 segments)
  function createParfaitGlassGeometry() {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.66, 0.0),
      new THREE.Vector2(0.62, 0.08),
      new THREE.Vector2(0.20, 0.18),
      new THREE.Vector2(0.16, 0.52),
      new THREE.Vector2(0.38, 0.78),
      new THREE.Vector2(0.68, 1.38),
      new THREE.Vector2(0.95, 2.05),
      new THREE.Vector2(1.02, 2.16),
      new THREE.Vector2(0.96, 2.16),
      new THREE.Vector2(0.88, 1.98),
      new THREE.Vector2(0.60, 1.34),
      new THREE.Vector2(0.30, 0.78),
      new THREE.Vector2(0.0, 0.65)
    ];
    const geo = new THREE.LatheGeometry(pts, 48);
    geo.computeVertexNormals();
    return geo;
  }

  // Patisserie Glass Cloche Dome
  function createGlassClocheMesh(registry, radius) {
    const r = radius || 1.72;
    const group = new THREE.Group();
    const pts = [];
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const ang = t * (Math.PI * 0.5);
      const rx = Math.cos(ang) * r;
      const ry = Math.sin(ang) * (r * 0.92) + (1 - t) * 0.18;
      pts.push(new THREE.Vector2(Math.max(0.001, rx), ry));
    }
    const domeGeo = new THREE.LatheGeometry(pts, 44);
    domeGeo.computeVertexNormals();
    const dome = new THREE.Mesh(domeGeo, registry.get('mat_cloche_glass'));
    dome.renderOrder = 4;
    group.add(dome);

    const rimGeo = new THREE.TorusGeometry(r, 0.045, 24, 48);
    rimGeo.rotateX(Math.PI / 2);
    const rim = new THREE.Mesh(rimGeo, registry.get('mat_gold_bell'));
    rim.position.y = 0.045;
    group.add(rim);

    const knobGeo = new THREE.SphereGeometry(0.16, 28, 24);
    const knob = new THREE.Mesh(knobGeo, registry.get('mat_gold_bell'));
    knob.position.y = r * 0.92 + 0.14;
    knob.castShadow = true;
    group.add(knob);

    return group;
  }

  // Wooden Pizza Peel Paddle with normalized long-grain oak UVs along handle & blade
  function createPizzaPaddleMesh(registry, radius) {
    const r = radius || 1.95;
    const shape = new THREE.Shape();
    shape.absarc(0, 0, r, 0.16, Math.PI * 2 - 0.16, false);
    shape.lineTo(r + 0.95, 0.24);
    shape.absarc(r + 0.95, 0, 0.24, Math.PI / 2, -Math.PI / 2, true);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.10,
      bevelEnabled: true,
      bevelSegments: 4,
      bevelSize: 0.04,
      bevelThickness: 0.04,
      curveSegments: 44
    });
    geo.rotateX(-Math.PI / 2);
    geo.computeVertexNormals();
    applyWorldBoxUVs(geo, { scaleU: 1.0 / 2.2, scaleV: 1.0 / 1.4 });

    const mesh = new THREE.Mesh(geo, registry.get('mat_oak_table'));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // =========================================================================
  // 6 Distinct Organic Strawberry Shape Profiles (Variants 0..5)
  // =========================================================================
  const STRAWBERRY_VARIANT_SPECS = [
    { totalH: 0.46, rMax: 0.262, scaleX: 1.22, scaleZ: 0.86 }, // 0: Large fan-shaped flat heart wedge
    { totalH: 0.49, rMax: 0.246, scaleX: 1.00, scaleZ: 1.00 }, // 1: Classic patisserie conical berry
    { totalH: 0.48, rMax: 0.240, scaleX: 1.02, scaleZ: 0.98 }, // 2: Sun-curved organic 3-lobe berry
    { totalH: 0.42, rMax: 0.256, scaleX: 1.05, scaleZ: 1.04 }, // 3: Plump short round-shoulder berry
    { totalH: 0.53, rMax: 0.222, scaleX: 0.96, scaleZ: 0.96 }, // 4: Tall slender smart conical berry
    { totalH: 0.47, rMax: 0.248, scaleX: 1.04, scaleZ: 0.98 }  // 5: Hand-picked asymmetric plump-cheek berry
  ];

  function evalStrawberryProfile(y, variantIdx) {
    const spec = STRAWBERRY_VARIANT_SPECS[variantIdx] || STRAWBERRY_VARIANT_SPECS[1];
    const t = Math.max(0, Math.min(1, y / spec.totalH));
    let r;
    if (variantIdx === 0) {
      // Fan heart berry: broad full body holding width higher up
      r = spec.rMax * Math.pow(Math.sin(Math.pow(t, 0.66) * Math.PI), 0.64) * (1.0 + 0.14 * Math.sin(t * Math.PI));
    } else if (variantIdx === 1) {
      // Classic patisserie conical: crisp shoulder around t=0.26 tapering cleanly
      r = spec.rMax * Math.pow(Math.sin(Math.pow(t, 0.55) * Math.PI), 0.80) * (1.06 - 0.14 * t);
    } else if (variantIdx === 2) {
      // Sweet sun-curved berry
      r = spec.rMax * Math.pow(Math.sin(Math.pow(t, 0.60) * Math.PI), 0.74) * (1.03 - 0.08 * t);
    } else if (variantIdx === 3) {
      // Cute short plump round berry
      r = spec.rMax * Math.pow(Math.sin(Math.pow(t, 0.68) * Math.PI), 0.58) * (1.02 + 0.08 * Math.sin(t * Math.PI));
    } else if (variantIdx === 4) {
      // Tall slender conical berry
      r = spec.rMax * Math.pow(Math.sin(Math.pow(t, 0.61) * Math.PI), 0.78) * (1.02 - 0.09 * t);
    } else {
      // Asymmetric plump berry
      r = spec.rMax * Math.pow(Math.sin(Math.pow(t, 0.62) * Math.PI), 0.70) * (1.04 - 0.06 * t);
    }
    return Math.max(0.0015, r);
  }

  function buildStrawberryVariantData(variantIdx) {
    const spec = STRAWBERRY_VARIANT_SPECS[variantIdx] || STRAWBERRY_VARIANT_SPECS[1];
    const radialSegs = 44;
    const heightSegs = 28;
    const totalH = spec.totalH;
    const seedsUV = global.Textures.STRAWBERRY_SEEDS_UV;

    const pts = [];
    for (let j = 0; j <= heightSegs; j++) {
      const y = (j / heightSegs) * totalH;
      pts.push(new THREE.Vector2(evalStrawberryProfile(y, variantIdx), y));
    }

    const geo = new THREE.LatheGeometry(pts, radialSegs);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;

    function applyOrganicWarp(x, y, z, phi) {
      const t = Math.max(0.0, Math.min(1.0, y / totalH));
      let wx = x * spec.scaleX;
      let wy = y;
      let wz = z * spec.scaleZ;
      const rad = Math.hypot(wx, wz);

      let deltaR = 0.0;
      if (variantIdx === 0) {
        // Fan wedge vertical median furrow + subtle twin-shoulder crest
        deltaR = -Math.cos(phi * 2.0) * 0.018 * Math.sin(t * Math.PI);
        wy += Math.abs(Math.sin(phi)) * 0.012 * Math.pow(t, 1.6);
      } else if (variantIdx === 1) {
        deltaR = Math.sin(phi * 3.0 + 0.5) * 0.005 * Math.sin(t * Math.PI);
      } else if (variantIdx === 2) {
        // 3-lobe organic undulation + 30mm natural sunward curve
        deltaR = Math.sin(phi * 3.0 + 1.4) * 0.016 * Math.sin(t * Math.PI);
        wx += Math.pow(t, 1.85) * 0.030;
        wz -= Math.pow(t, 1.85) * 0.012;
      } else if (variantIdx === 3) {
        deltaR = Math.cos(phi * 4.0 + 0.8) * 0.007 * Math.sin(t * Math.PI);
      } else if (variantIdx === 4) {
        deltaR = Math.sin(phi * 2.0 + 2.1) * 0.008 * Math.sin(t * Math.PI);
        wx -= Math.pow(t, 2.0) * 0.012;
      } else {
        // Variant 5: +22mm plump hand-picked cheek bulge on one side
        const cheek = Math.max(0.0, Math.cos(phi - 0.65));
        deltaR = (cheek * cheek * 0.022 + Math.sin(phi * 3.0) * 0.006) * Math.sin(t * Math.PI);
      }

      if (rad > 0.002 && deltaR !== 0.0) {
        const sc = Math.max(0.2, (rad + deltaR) / rad);
        wx *= sc;
        wz *= sc;
      }
      return { x: wx, y: wy, z: wz };
    }

    // 1. Precompute 42 Fibonacci seed sockets using exact V-normalized height sd.v * totalH!
    const seedSockets = [];
    for (let s = 0; s < seedsUV.length; s++) {
      const sd = seedsUV[s];
      const seedY = sd.v * totalH;
      const rSurf = evalStrawberryProfile(seedY, variantIdx);
      const rawX = rSurf * Math.sin(sd.phi);
      const rawZ = rSurf * Math.cos(sd.phi);
      const warped = applyOrganicWarp(rawX, seedY, rawZ, sd.phi);

      // Finite-difference tangent vectors on warped surface for exact outward seed normal
      const dy = 0.004;
      const yUp = Math.min(totalH, seedY + dy);
      const yDn = Math.max(0, seedY - dy);
      const rUp = evalStrawberryProfile(yUp, variantIdx);
      const rDn = evalStrawberryProfile(yDn, variantIdx);
      const pUp = applyOrganicWarp(rUp * Math.sin(sd.phi), yUp, rUp * Math.cos(sd.phi), sd.phi);
      const pDn = applyOrganicWarp(rDn * Math.sin(sd.phi), yDn, rDn * Math.cos(sd.phi), sd.phi);

      const dPhi = 0.02;
      const pR = applyOrganicWarp(rSurf * Math.sin(sd.phi + dPhi), seedY, rSurf * Math.cos(sd.phi + dPhi), sd.phi + dPhi);
      const pL = applyOrganicWarp(rSurf * Math.sin(sd.phi - dPhi), seedY, rSurf * Math.cos(sd.phi - dPhi), sd.phi - dPhi);

      const tangPhi = new THREE.Vector3(pR.x - pL.x, pR.y - pL.y, pR.z - pL.z);
      const tangY = new THREE.Vector3(pUp.x - pDn.x, pUp.y - pDn.y, pUp.z - pDn.z);
      // In Three.js LatheGeometry (x = r*sin(phi), z = r*cos(phi)), tangY x tangPhi points outward!
      const nVec = new THREE.Vector3().crossVectors(tangY, tangPhi).normalize();
      if (nVec.x * warped.x + nVec.z * warped.z < 0) {
        nVec.negate();
      }

      seedSockets.push({
        surfacePos: new THREE.Vector3(warped.x, warped.y, warped.z),
        normal: nVec,
        u: sd.u,
        v: sd.v
      });
    }

    // 2. Apply warp & real 3D Gaussian seed-pit vertex depressions
    const twoSigmaSq = 2.0 * 0.024 * 0.024;
    const vTmp = new THREE.Vector3();

    // First pass: warp positions and set 1:1 normalized V = rawY / totalH
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const uCoord = uv.getX(i);
      const phi = uCoord * Math.PI * 2.0;

      uv.setXY(i, uCoord, Math.max(0, Math.min(1, vy / totalH)));
      const warped = applyOrganicWarp(vx, vy, vz, phi);
      pos.setXYZ(i, warped.x, warped.y, warped.z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();

    // Second pass: indent 42 seed dimples along warped outward normals
    const normAttr = geo.attributes.normal;
    const nTmp = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      vTmp.fromBufferAttribute(pos, i);
      nTmp.fromBufferAttribute(normAttr, i).normalize();

      let minDistSq = 999.0;
      for (let s = 0; s < seedSockets.length; s++) {
        const dSq = vTmp.distanceToSquared(seedSockets[s].surfacePos);
        if (dSq < minDistSq) minDistSq = dSq;
      }
      if (minDistSq < 0.0065) {
        const depth = 0.015 * Math.exp(-minDistSq / twoSigmaSq);
        vTmp.addScaledVector(nTmp, -depth);
        pos.setXYZ(i, vTmp.x, vTmp.y, vTmp.z);
      }
    }

    pos.needsUpdate = true;
    uv.needsUpdate = true;
    geo.computeVertexNormals();

    const calyxAnchor = applyOrganicWarp(0, totalH * 0.954, 0, 0);

    return {
      geometry: geo,
      seedSockets: seedSockets,
      calyxPos: new THREE.Vector3(calyxAnchor.x, calyxAnchor.y, calyxAnchor.z)
    };
  }

  // Curved botanical sepal / leaflet blade geometry
  function createCurledSepalGeometry(length, width, curlUp) {
    const segU = 8;
    const segV = 10;
    const geo = new THREE.PlaneGeometry(width, length, segU, segV);
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const t = (pos.getY(i) + length * 0.5) / length;
      const bladeWidthFactor = Math.sin(Math.pow(t, 0.72) * Math.PI) * (1.12 - 0.25 * t) + 0.14 * (1.0 - t);
      const x = px * bladeWidthFactor;

      const shoulderHug = -Math.sin(t * Math.PI * 0.82) * 0.042;
      const tipFlip = Math.pow(Math.max(0, t - 0.52) / 0.48, 2.1) * (curlUp || 0.055);
      const midribFold = Math.abs(px / (width * 0.5)) * 0.008 * (1.0 - t * 0.4);
      const y = shoulderHug + tipFlip + midribFold;
      const z = t * length;

      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  // =========================================================================
  // Organic Trees, Tapered Curved Branches, Welded Foliage Tufts & Leaf Sprigs
  // =========================================================================

  // Tapered curved trunk/branch tube along CatmullRomCurve3
  function createTaperedBranchGeometry(curvePoints, rStart, rEnd, tubularSegs, radialSegs) {
    const tSegs = tubularSegs || 16;
    const rSegs = radialSegs || 10;
    const curve = new THREE.CatmullRomCurve3(curvePoints);
    const geo = new THREE.TubeGeometry(curve, tSegs, 1.0, rSegs, false);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const ringStride = rSegs + 1;
    const center = new THREE.Vector3();
    const approxLen = curve.getLength();

    for (let i = 0; i <= tSegs; i++) {
      const t = i / tSegs;
      curve.getPointAt(t, center);
      // Natural root flare near t=0 and smooth taper toward tip
      const flare = (t < 0.18) ? Math.pow(1.0 - t / 0.18, 2.0) * (rStart * 0.22) : 0.0;
      const radius = rStart + (rEnd - rStart) * Math.pow(t, 0.82) + flare;

      for (let j = 0; j <= rSegs; j++) {
        const idx = i * ringStride + j;
        const dx = pos.getX(idx) - center.x;
        const dy = pos.getY(idx) - center.y;
        const dz = pos.getZ(idx) - center.z;
        pos.setXYZ(idx, center.x + dx * radius, center.y + dy * radius, center.z + dz * radius);
        if (uv) {
          uv.setXY(idx, (j / rSegs) * 1.4, t * Math.max(1.0, approxLen * 1.2));
        }
      }
    }
    pos.needsUpdate = true;
    if (uv) uv.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  // Vertex-normal-welded 3D noise-displaced organic foliage tuft (zero facet edges & zero smooth candy sphere contour!)
  function createWeldedOrganicTuftGeometry(seed) {
    const geo = new THREE.IcosahedronGeometry(1.0, 3);
    const pos = geo.attributes.position;
    let uv = geo.attributes.uv;
    if (!uv || uv.count !== pos.count) {
      uv = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
      geo.setAttribute('uv', uv);
    }

    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);

      // Multi-lobe botanical bough billowing (breaks any spherical symmetry!)
      const n1 = Math.sin(px * 2.9 + seed * 1.7) * Math.cos(pz * 2.6 - seed * 0.9);
      const n2 = Math.sin(pz * 5.1 - px * 4.3 + py * 3.2 + seed * 2.3);
      const n3 = Math.cos(py * 7.8 + pz * 6.4 - px * 5.7 - seed * 1.3);
      const disp = 1.0 + 0.25 * n1 + 0.15 * n2 + 0.08 * n3;

      const nx = px * disp;
      // Gently flatten underside of bough like real gravity-settled leaf clusters
      const ny = (py < 0 ? py * 0.76 : py * 0.94) * disp;
      const nz = pz * disp;
      pos.setXYZ(i, nx, ny, nz);

      const len = Math.hypot(nx, ny, nz) || 1.0;
      const u = 0.5 + Math.atan2(nz, nx) / (Math.PI * 2.0);
      const v = 0.5 + Math.asin(Math.max(-1.0, Math.min(1.0, ny / len))) / Math.PI;
      uv.setXY(i, u, v);
    }
    pos.needsUpdate = true;
    uv.needsUpdate = true;
    geo.computeVertexNormals();

    // Weld vertex normals across shared quantized positions (1e-4m) so shading is silky-organic without triangle facets!
    const norm = geo.attributes.normal;
    const accum = Object.create(null);
    const keys = new Array(pos.count);

    for (let i = 0; i < pos.count; i++) {
      const kx = Math.round(pos.getX(i) * 10000);
      const ky = Math.round(pos.getY(i) * 10000);
      const kz = Math.round(pos.getZ(i) * 10000);
      const key = kx + '_' + ky + '_' + kz;
      keys[i] = key;
      let entry = accum[key];
      if (!entry) {
        entry = [0, 0, 0];
        accum[key] = entry;
      }
      entry[0] += norm.getX(i);
      entry[1] += norm.getY(i);
      entry[2] += norm.getZ(i);
    }

    for (let i = 0; i < pos.count; i++) {
      const e = accum[keys[i]];
      const len = Math.hypot(e[0], e[1], e[2]) || 1.0;
      norm.setXYZ(i, e[0] / len, e[1] / len, e[2] / len);
    }
    norm.needsUpdate = true;
    return geo;
  }

  // 3D crossed 4-leaflet sprig cluster to break outer tree silhouette into airy individual leaves
  function createLeafSprigClusterGeometry() {
    const blades = [];
    for (let i = 0; i < 6; i++) {
      const blade = createCurledSepalGeometry(0.32, 0.165, 0.055);
      blade.rotateX(-0.28 - (i % 3) * 0.24);
      blade.rotateY((i / 6) * Math.PI * 2 + 0.25);
      blades.push(blade);
    }
    return mergeBufferGeometriesList(blades);
  }

  // Full Organic Boulevard Street Tree Builder:
  // - Curved bark trunk branching at window eye-level (y = 1.45..1.68m) into 4 primary limbs & 5 penetrating twigs
  // - 18 layered asymmetric welded foliage tufts (deep interior shade -> mid -> sunlit top) + 14 outer 3D leaf sprigs
  function createOrganicTreeAssembly(registry, treeSeed) {
    ensureGeoCache();
    const root = new THREE.Group();
    const barkMat = registry.get('mat_tree_bark');
    const woodParts = [];

    const leanX = (detRand(treeSeed * 11 + 1) - 0.5) * 0.18;
    const leanZ = (detRand(treeSeed * 17 + 3) - 0.5) * 0.14;
    const forkY = 1.24 + detRand(treeSeed * 23 + 5) * 0.16; // Branches sweep upward right across the window panes!
    const forkPt = new THREE.Vector3(leanX, forkY, leanZ);

    // 1. Flared root collar & gently S-curved main trunk
    woodParts.push(createTaperedBranchGeometry([
      new THREE.Vector3(0.0, 0.0, 0.0),
      new THREE.Vector3(leanX * 0.35, forkY * 0.34, leanZ * 0.4),
      new THREE.Vector3(leanX * 0.85, forkY * 0.72, leanZ * 0.8),
      forkPt
    ], 0.25, 0.145, 16, 12));

    // 2. Four curved primary limbs spreading wide and penetrating deep into canopy tufts + 5 secondary twigs
    const limbAngles = [0.22, 1.72, 3.35, 4.88];
    const branchTips = [];

    for (let b = 0; b < 4; b++) {
      const a = limbAngles[b] + (detRand(treeSeed * 31 + b * 7) - 0.5) * 0.36;
      const spreadR = 0.72 + detRand(treeSeed * 37 + b * 11) * 0.30;
      const endY = 1.96 + detRand(treeSeed * 41 + b * 13) * 0.38;

      const midPt = new THREE.Vector3(
        forkPt.x + Math.cos(a) * spreadR * 0.48,
        forkY + (endY - forkY) * 0.52,
        forkPt.z + Math.sin(a) * spreadR * 0.48
      );
      const endPt = new THREE.Vector3(
        forkPt.x + Math.cos(a) * spreadR,
        endY,
        forkPt.z + Math.sin(a) * spreadR * 0.88
      );

      woodParts.push(createTaperedBranchGeometry([forkPt, midPt, endPt], 0.112, 0.032, 12, 9));
      branchTips.push({ mid: midPt, end: endPt, angle: a });

      // Secondary sub-branch twig forking off mid-limb into outer/lower foliage tufts
      const subA = a + ((b % 2 === 0) ? 0.62 : -0.58);
      const subLen = 0.42 + detRand(treeSeed * 47 + b) * 0.18;
      const twigEnd = new THREE.Vector3(
        midPt.x + Math.cos(subA) * subLen,
        midPt.y + 0.24 + detRand(treeSeed * 53 + b) * 0.20,
        midPt.z + Math.sin(subA) * subLen
      );
      woodParts.push(createTaperedBranchGeometry([midPt, twigEnd], 0.056, 0.018, 8, 7));
      branchTips.push({ mid: midPt, end: twigEnd, angle: subA });
    }

    // Center ascending leader branch
    const apexPt = new THREE.Vector3(forkPt.x * 0.6, 2.68 + detRand(treeSeed * 59) * 0.22, forkPt.z * 0.6);
    woodParts.push(createTaperedBranchGeometry([
      forkPt,
      new THREE.Vector3(forkPt.x * 0.8, forkY + 0.55, forkPt.z * 0.8),
      apexPt
    ], 0.095, 0.026, 10, 8));

    const mergedBarkGeo = mergeBufferGeometriesList(woodParts);
    const barkMesh = new THREE.Mesh(mergedBarkGeo, barkMat);
    barkMesh.castShadow = true;
    barkMesh.receiveShadow = true;
    root.add(barkMesh);

    // 3. Multi-layered Canopy Group (18 organic tufts + 14 silhouette-breaking 3D leaf sprigs)
    const crownGroup = new THREE.Group();
    crownGroup.position.copy(forkPt);
    root.add(crownGroup);

    const tuftSpecs = [];
    // 6 Deep interior & lower-understory shade tufts (y = 1.72..2.26m -> dark canopy pockets!)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + detRand(treeSeed * 61 + i) * 0.45;
      const rad = 0.26 + (i % 3) * 0.24;
      const ty = 1.48 + (i % 3) * 0.20 + detRand(treeSeed * 67 + i) * 0.10;
      tuftSpecs.push({
        x: Math.cos(a) * rad,
        y: ty - forkY,
        z: Math.sin(a) * rad * 0.88,
        r: 0.40 + detRand(treeSeed * 71 + i) * 0.16,
        mat: 'mat_foliage_deep'
      });
    }
    // 6 Mid-tier tufts anchored directly around branch tips (y = 2.05..2.72m)
    for (let i = 0; i < 6; i++) {
      const bt = branchTips[i % branchTips.length].end;
      tuftSpecs.push({
        x: (bt.x - forkPt.x) * 0.96 + (detRand(treeSeed * 73 + i) - 0.5) * 0.18,
        y: (bt.y - forkY) + (detRand(treeSeed * 79 + i) - 0.35) * 0.24,
        z: (bt.z - forkPt.z) * 0.96 + (detRand(treeSeed * 83 + i) - 0.5) * 0.18,
        r: 0.44 + detRand(treeSeed * 89 + i) * 0.20,
        mat: 'mat_foliage_mid'
      });
    }
    // 6 Sunlit upper & window-facing outer crown tufts (y = 2.34..3.18m)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.35 + detRand(treeSeed * 97 + i) * 0.35;
      const rad = (i === 5) ? 0.14 : (0.48 + detRand(treeSeed * 101 + i) * 0.42);
      const ty = (i === 5) ? 2.74 : (2.14 + (i % 3) * 0.22 + detRand(treeSeed * 103 + i) * 0.14);
      tuftSpecs.push({
        x: Math.cos(a) * rad,
        y: ty - forkY,
        z: Math.sin(a) * rad * 0.85 + 0.10, // Slightly biased toward patisserie window side (+Z)
        r: 0.36 + detRand(treeSeed * 107 + i) * 0.22,
        mat: 'mat_foliage_sun'
      });
    }

    for (let t = 0; t < tuftSpecs.length; t++) {
      const ts = tuftSpecs[t];
      const tuftGeo = GeoCache.foliageTufts[(t + treeSeed) % 3];
      const tuftMesh = new THREE.Mesh(tuftGeo, registry.get(ts.mat));
      tuftMesh.position.set(ts.x, ts.y, ts.z);
      tuftMesh.rotation.set(
        detRand(treeSeed * 109 + t) * Math.PI,
        detRand(treeSeed * 113 + t) * Math.PI * 2,
        detRand(treeSeed * 127 + t) * Math.PI
      );
      tuftMesh.scale.set(
        ts.r * (1.06 + detRand(treeSeed * 131 + t) * 0.22),
        ts.r * (0.72 + detRand(treeSeed * 137 + t) * 0.18),
        ts.r * (0.98 + detRand(treeSeed * 139 + t) * 0.20)
      );
      crownGroup.add(tuftMesh);
    }

    // 14 Outer silhouette-breaking 3D crossed leaf-sprig bundles
    for (let sp = 0; sp < 14; sp++) {
      const host = tuftSpecs[4 + (sp % 14)];
      const outA = (sp / 14) * Math.PI * 2 + detRand(treeSeed * 149 + sp) * 0.3;
      const sprig = new THREE.Mesh(
        GeoCache.leafSprigCluster,
        registry.get(sp % 3 === 0 ? 'mat_foliage_mid' : 'mat_foliage_sun')
      );
      const offsetR = host.r * 0.88;
      sprig.position.set(
        host.x + Math.cos(outA) * offsetR,
        host.y + (detRand(treeSeed * 151 + sp) - 0.35) * host.r * 0.75,
        host.z + Math.sin(outA) * offsetR * 0.85
      );
      sprig.rotation.set(
        (detRand(treeSeed * 157 + sp) - 0.5) * 1.1,
        -outA + Math.PI * 0.5,
        (detRand(treeSeed * 163 + sp) - 0.5) * 0.9
      );
      const sc = 0.88 + detRand(treeSeed * 167 + sp) * 0.45;
      sprig.scale.setScalar(sc);
      crownGroup.add(sprig);
    }

    return { group: root, crownGroup: crownGroup };
  }

  // Rolled-rim Terracotta Potted Indoor Olive/Ficus Tree (2-forked curved bark trunk + soil + 10 organic tufts + 8 sprigs)
  function createIndoorPottedTree(registry, seed) {
    ensureGeoCache();
    const group = new THREE.Group();

    // 1. Turned Terracotta Pot with Rolled Rim Lip (LatheGeometry, height 0.54m)
    const potPts = [
      new THREE.Vector2(0.0,   0.0),
      new THREE.Vector2(0.22,  0.0),
      new THREE.Vector2(0.30,  0.43),
      new THREE.Vector2(0.285, 0.46), // Neck groove below rim
      new THREE.Vector2(0.34,  0.48), // Rolled rim outer collar
      new THREE.Vector2(0.345, 0.535),
      new THREE.Vector2(0.31,  0.545),
      new THREE.Vector2(0.28,  0.50),
      new THREE.Vector2(0.0,   0.49)
    ];
    const potGeo = new THREE.LatheGeometry(potPts, 32);
    potGeo.computeVertexNormals();
    const potMesh = new THREE.Mesh(potGeo, registry.get('mat_terracotta_pot'));
    potMesh.castShadow = true;
    potMesh.receiveShadow = true;
    group.add(potMesh);

    // 2. Dark organic potting soil mound inside pot rim
    const soilGeo = new THREE.CylinderGeometry(0.285, 0.285, 0.04, 24);
    const soilMesh = new THREE.Mesh(soilGeo, registry.get('mat_pot_soil'));
    soilMesh.position.y = 0.495;
    soilMesh.receiveShadow = true;
    group.add(soilMesh);

    // 3. Forked 2-stem curved natural bark trunk + 3 twigs
    const forkPt = new THREE.Vector3(0.02, 1.18, 0.01);
    const barkGeos = [
      createTaperedBranchGeometry([
        new THREE.Vector3(0.0, 0.48, 0.0),
        new THREE.Vector3(-0.03, 0.84, 0.02),
        forkPt
      ], 0.068, 0.046, 12, 9),
      createTaperedBranchGeometry([
        forkPt,
        new THREE.Vector3(-0.14, 1.52, 0.06),
        new THREE.Vector3(-0.24, 1.82, 0.10)
      ], 0.042, 0.016, 10, 8),
      createTaperedBranchGeometry([
        forkPt,
        new THREE.Vector3(0.15, 1.56, -0.05),
        new THREE.Vector3(0.25, 1.88, -0.08)
      ], 0.040, 0.015, 10, 8),
      createTaperedBranchGeometry([
        new THREE.Vector3(0.02, 1.32, 0.01),
        new THREE.Vector3(0.03, 1.72, 0.05),
        new THREE.Vector3(0.04, 2.04, 0.06)
      ], 0.034, 0.014, 8, 7)
    ];
    const trunkMesh = new THREE.Mesh(mergeBufferGeometriesList(barkGeos), registry.get('mat_tree_bark'));
    trunkMesh.castShadow = true;
    group.add(trunkMesh);

    // 4. 10 Organic welded-normal foliage tufts + 8 perimeter leaf sprigs
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 1.65, 0);
    group.add(crownGroup);

    const indoorTufts = [
      [ 0.00,  0.04,  0.00, 0.28, 'mat_foliage_deep'],
      [-0.18, -0.04,  0.10, 0.24, 'mat_foliage_deep'],
      [ 0.18,  0.00, -0.08, 0.24, 'mat_foliage_deep'],
      [-0.25,  0.16,  0.11, 0.27, 'mat_foliage_mid'],
      [ 0.26,  0.20, -0.08, 0.28, 'mat_foliage_mid'],
      [ 0.02,  0.22,  0.16, 0.26, 'mat_foliage_mid'],
      [-0.04,  0.18, -0.15, 0.25, 'mat_foliage_mid'],
      [-0.14,  0.34,  0.08, 0.25, 'mat_foliage_sun'],
      [ 0.16,  0.36,  0.04, 0.24, 'mat_foliage_sun'],
      [ 0.02,  0.48,  0.03, 0.23, 'mat_foliage_sun']
    ];
    for (let i = 0; i < indoorTufts.length; i++) {
      const it = indoorTufts[i];
      const tm = new THREE.Mesh(GeoCache.foliageTufts[(i + seed) % 3], registry.get(it[4]));
      tm.position.set(it[0], it[1], it[2]);
      tm.rotation.set(i * 0.9, i * 1.7 + seed, i * 0.6);
      tm.scale.set(it[3] * 1.12, it[3] * 0.78, it[3] * 1.04);
      tm.castShadow = true;
      crownGroup.add(tm);
    }

    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2 + seed;
      const sp = new THREE.Mesh(GeoCache.leafSprigCluster, registry.get(s % 2 === 0 ? 'mat_foliage_sun' : 'mat_foliage_mid'));
      sp.position.set(Math.cos(a) * 0.36, 0.10 + (s % 3) * 0.14, Math.sin(a) * 0.34);
      sp.rotation.set(0.2, -a + Math.PI * 0.5, 0.15);
      sp.scale.setScalar(0.68);
      crownGroup.add(sp);
    }

    const ao = registry.createContactDisc(0.42);
    ao.position.y = 0.003;
    group.add(ao);

    return { group: group, crownGroup: crownGroup };
  }

  // Exterior Terrace Balustrade Planter Box with Low Shrubbery Layer (fills lower window view at y = 0.45..1.18m)
  function createTerracePlanterBox(registry, width, seed) {
    ensureGeoCache();
    const grp = new THREE.Group();
    const w = width || 2.35;

    const body = new THREE.Mesh(
      createBeveledBlock(w, 0.66, 0.58, 0.03, 5, { scaleU: 0.5, scaleV: 0.5 }),
      registry.get('mat_terracotta_pot')
    );
    body.position.y = 0.33;
    body.receiveShadow = true;
    grp.add(body);

    const rim = new THREE.Mesh(
      createBeveledBlock(w + 0.10, 0.08, 0.66, 0.02, 5, { scaleU: 0.5, scaleV: 0.5 }),
      registry.get('mat_exterior_stone')
    );
    rim.position.y = 0.68;
    grp.add(rim);

    const soil = new THREE.Mesh(
      createBeveledBlock(w - 0.10, 0.04, 0.48, 0.01, 4),
      registry.get('mat_pot_soil')
    );
    soil.position.y = 0.71;
    grp.add(soil);

    const shrubCount = 6;
    for (let i = 0; i < shrubCount; i++) {
      const fx = -w * 0.38 + (i / (shrubCount - 1)) * (w * 0.76);
      const r = 0.24 + detRand(seed * 19 + i) * 0.09;
      const matId = (i % 3 === 0) ? 'mat_foliage_deep' : ((i % 2 === 0) ? 'mat_foliage_sun' : 'mat_foliage_mid');
      const bush = new THREE.Mesh(GeoCache.foliageTufts[(i + seed) % 3], registry.get(matId));
      bush.position.set(fx, 0.84 + (i % 2) * 0.06, (detRand(seed * 23 + i) - 0.5) * 0.10);
      bush.rotation.set(i * 0.7, i * 1.9 + seed, 0.3);
      bush.scale.set(r * 1.25, r * 0.82, r * 1.05);
      grp.add(bush);

      const sp = new THREE.Mesh(GeoCache.leafSprigCluster, registry.get('mat_foliage_sun'));
      sp.position.set(fx, 0.96 + (i % 2) * 0.06, 0.12);
      sp.rotation.set(0.3, i * 1.3, 0.2);
      sp.scale.setScalar(0.65);
      grp.add(sp);
    }

    return grp;
  }

  // =========================================================================
  // Tableware Props: 2-Layer U-Folded Soft Linen Napkin & Concave Saddle Brass Cutlery Rest
  // =========================================================================

  // Two-layer folded soft linen napkin with left U-fold spine, offset top hem, and subtle fork/rest depression
  function createFoldedNapkinGeometry(width, depth, totalThick) {
    const w = width || 0.50;
    const d = depth || 0.72;
    const h = totalThick || 0.022;

    // Bottom layer (slightly wider so natural two-ply hem offset shows on the right!)
    const botGeo = createBeveledBlock(w, h * 0.46, d, 0.004, 6);
    // Top folded layer shifted -0.008m toward left fold spine
    const topGeo = createBeveledBlock(w * 0.965, h * 0.48, d * 0.985, 0.0045, 6);
    topGeo.translate(-w * 0.015, h * 0.48, 0.0);

    // Rounded U-fold fabric spine cylinder running along the left edge (x = -w * 0.49)
    const foldSpine = new THREE.CylinderGeometry(h * 0.48, h * 0.48, d * 0.98, 14);
    foldSpine.rotateX(Math.PI / 2);
    foldSpine.translate(-w * 0.485, h * 0.25, 0.0);

    const merged = mergeBufferGeometriesList([botGeo, topGeo, foldSpine]);
    merged.translate(0, h * 0.24, 0);

    // Apply soft organic cloth drape: subtle depression where brass cutlery rest & fork sit, plus gentle corner settle
    const pos = merged.attributes.position;
    const uv = merged.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      let py = pos.getY(i);
      const pz = pos.getZ(i);

      // Planar [0..1] UVs so drawnwork hemstitch border frames all 4 edges cleanly!
      const u = Math.max(0.0, Math.min(1.0, px / w + 0.5));
      const v = Math.max(0.0, Math.min(1.0, pz / d + 0.5));
      uv.setXY(i, u, v);

      // Soft weight depression under cutlery rest (around z = -0.14m) & natural cloth ripple
      const restDistSq = Math.pow(px / 0.16, 2) + Math.pow((pz + 0.14) / 0.10, 2);
      const press = -0.0032 * Math.exp(-restDistSq) * smoothStep(0.004, h, py);
      const fabricWave = Math.sin(px * 14.0 + pz * 8.0) * 0.0008;
      // Gentle corner settle toward tabletop
      const cornerDist = Math.max(Math.abs(px) / (w * 0.5), Math.abs(pz) / (d * 0.5));
      const settle = -0.0016 * Math.pow(Math.max(0, cornerDist - 0.65) / 0.35, 2.0);

      py = Math.max(0.0005, py + press + fabricWave + settle);
      pos.setXYZ(i, px, py, pz);
    }
    pos.needsUpdate = true;
    uv.needsUpdate = true;
    merged.computeVertexNormals();
    return merged;
  }

  // Sculpted Saddle-Shaped Brass Cutlery Rest (flared octagonal end pillars + smooth concave center fork cradle)
  function createCutleryRestGeometry() {
    const len = 0.24;
    const segX = 28;
    const segR = 16;
    const baseD = 0.052;
    const endH = 0.048;
    const midH = 0.028; // Smooth concave saddle dip in center!

    const geo = new THREE.CylinderGeometry(1.0, 1.0, len, segR, segX, false);
    geo.rotateZ(Math.PI / 2); // Align cylinder axis along X (-len/2 .. +len/2)

    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i); // unit circle Y in [-1..+1]
      const pz = pos.getZ(i); // unit circle Z in [-1..+1]

      const u = Math.min(1.0, Math.abs(px) / (len * 0.5)); // 0 at saddle center, 1 at finial ends
      const saddleCurve = Math.pow(u, 1.85);
      const hLocal = midH + (endH - midH) * saddleCurve;
      const dLocal = baseD * (0.74 + 0.34 * saddleCurve);

      // Flat stable bottom resting flush on napkin (y = 0) + octagonal/arched top saddle profile
      const ang = Math.atan2(py, pz);
      // Slight octagonal facet Crispness on brass bar
      const oct = 1.0 - 0.04 * Math.cos(ang * 8.0);
      let ny = (py * 0.5 + 0.5) * hLocal * oct;
      if (py < -0.55) {
        ny *= 0.35; // Flatten underside contact footprint
      }
      const nz = pz * (dLocal * 0.5) * oct;
      pos.setXYZ(i, px, Math.max(0.0, ny), nz);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  // Shared cached topping, botanical & pastry decoration geometries
  const GeoCache = {};
  function ensureGeoCache() {
    if (GeoCache.ready) return;

    // 6 distinct organic 44x28 dimpled Strawberry variants
    GeoCache.strawberryVariants = [
      buildStrawberryVariantData(0),
      buildStrawberryVariantData(1),
      buildStrawberryVariantData(2),
      buildStrawberryVariantData(3),
      buildStrawberryVariantData(4),
      buildStrawberryVariantData(5)
    ];

    GeoCache.sepalOuter = createCurledSepalGeometry(0.195, 0.095, 0.058);
    GeoCache.sepalInner = createCurledSepalGeometry(0.145, 0.072, 0.068);
    GeoCache.berryStem = new THREE.CylinderGeometry(0.014, 0.022, 0.064, 16);
    GeoCache.berryCreamCollar = createBerryCreamCollarGeometry();

    GeoCache.seed = new THREE.SphereGeometry(0.015, 12, 10);

    // Organic welded-normal foliage tufts & 3D leaf-sprig cluster
    GeoCache.foliageTufts = [
      createWeldedOrganicTuftGeometry(1.1),
      createWeldedOrganicTuftGeometry(3.7),
      createWeldedOrganicTuftGeometry(6.4)
    ];
    GeoCache.leafSprigCluster = createLeafSprigClusterGeometry();

    // Piped Whipped Cream Rosette & Shell Puff
    GeoCache.creamRosette = createCreamRosetteGeometry(0.126, 0.095);
    GeoCache.creamPillow = createCreamRosetteGeometry(0.146, 0.090);
    GeoCache.creamShell = createCreamShellPuffGeometry(0.078);
    GeoCache.strawberrySliceChip = createBeveledBlock(0.16, 0.075, 0.036, 0.012, 6);

    GeoCache.chocolate = createBeveledBlock(0.42, 0.062, 0.30, 0.022, 8);
    GeoCache.waferSheet = createBeveledBlock(0.40, 0.026, 0.28, 0.012, 8);
    GeoCache.waferCreamCore = createBeveledBlock(0.385, 0.024, 0.265, 0.010, 6);

    const salPts = [
      new THREE.Vector2(0.0,  0.005),
      new THREE.Vector2(0.22, 0.008),
      new THREE.Vector2(0.28, 0.052),
      new THREE.Vector2(0.27, 0.078),
      new THREE.Vector2(0.20, 0.044),
      new THREE.Vector2(0.0,  0.038)
    ];
    GeoCache.salami = new THREE.LatheGeometry(salPts, 36);
    GeoCache.salami.computeVertexNormals();

    GeoCache.roundFruit = new THREE.SphereGeometry(0.185, 36, 28);

    GeoCache.basil = createCurledSepalGeometry(0.38, 0.24, 0.035);
    GeoCache.basil.center();

    const msShape = new THREE.Shape();
    msShape.moveTo(-0.07, -0.18);
    msShape.lineTo(0.07, -0.18);
    msShape.lineTo(0.08, -0.02);
    msShape.lineTo(0.22, -0.02);
    msShape.absarc(0, -0.02, 0.22, 0, Math.PI, false);
    msShape.lineTo(-0.08, -0.02);
    msShape.closePath();
    GeoCache.mushroom = new THREE.ExtrudeGeometry(msShape, {
      depth: 0.065, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.018, bevelThickness: 0.018, curveSegments: 28
    });
    GeoCache.mushroom.rotateX(-Math.PI / 2);
    GeoCache.mushroom.center();
    GeoCache.mushroom.computeVertexNormals();

    const shPts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const a = t * Math.PI * 1.35;
      const rad = 0.17 - t * 0.05;
      shPts.push(new THREE.Vector3(Math.cos(a) * rad, Math.sin(t * Math.PI) * 0.032, Math.sin(a) * rad));
    }
    GeoCache.shrimp = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(shPts), 32, 0.068, 24, false);

    const mlShape = new THREE.Shape();
    mlShape.absarc(0, 0, 0.28, 0.15, Math.PI - 0.15, false);
    mlShape.quadraticCurveTo(0, 0.12, 0.27, 0.04);
    GeoCache.melon = new THREE.ExtrudeGeometry(mlShape, {
      depth: 0.09, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.022, bevelThickness: 0.022, curveSegments: 32
    });
    GeoCache.melon.center();
    GeoCache.melon.computeVertexNormals();

    const bnPts = [
      new THREE.Vector2(0.0,  0.0),
      new THREE.Vector2(0.16, 0.0),
      new THREE.Vector2(0.18, 0.03),
      new THREE.Vector2(0.18, 0.08),
      new THREE.Vector2(0.15, 0.11),
      new THREE.Vector2(0.0,  0.11)
    ];
    GeoCache.banana = new THREE.LatheGeometry(bnPts, 32);
    GeoCache.banana.computeVertexNormals();

    const mcPts = [
      new THREE.Vector2(0.0,  0.0),
      new THREE.Vector2(0.20, 0.0),
      new THREE.Vector2(0.225, 0.04),
      new THREE.Vector2(0.20, 0.11),
      new THREE.Vector2(0.20, 0.14),
      new THREE.Vector2(0.225, 0.18),
      new THREE.Vector2(0.19, 0.24),
      new THREE.Vector2(0.0,  0.26)
    ];
    GeoCache.macaron = new THREE.LatheGeometry(mcPts, 36);
    GeoCache.macaron.computeVertexNormals();

    const icPts = [
      new THREE.Vector2(0.0,  0.0),
      new THREE.Vector2(0.27, 0.0),
      new THREE.Vector2(0.295, 0.06),
      new THREE.Vector2(0.25, 0.14),
      new THREE.Vector2(0.24, 0.24),
      new THREE.Vector2(0.16, 0.34),
      new THREE.Vector2(0.0,  0.38)
    ];
    GeoCache.iceScoop = new THREE.LatheGeometry(icPts, 36);
    GeoCache.iceScoop.computeVertexNormals();

    GeoCache.ready = true;
  }

  // 2-tier 3D botanical calyx with per-berry scale, reflex curl & stem tilt individuality
  function createStrawberryCalyxGroup(registry, indexSeed) {
    const calyxGrp = new THREE.Group();
    const leafMat = registry.get('mat_berry_calyx');
    leafMat.side = THREE.DoubleSide;

    for (let i = 0; i < 6; i++) {
      const sep = new THREE.Mesh(GeoCache.sepalOuter, leafMat);
      const ang = (i / 6) * Math.PI * 2 + detRand(indexSeed * 13 + i) * 0.22;
      sep.rotation.y = ang;
      sep.rotation.x = 0.05 + (detRand(indexSeed * 7 + i) - 0.5) * 0.26;
      sep.castShadow = true;
      calyxGrp.add(sep);
    }

    for (let j = 0; j < 5; j++) {
      const sepIn = new THREE.Mesh(GeoCache.sepalInner, leafMat);
      const ang = (j / 5) * Math.PI * 2 + 0.34 + (detRand(indexSeed * 17 + j) - 0.5) * 0.18;
      sepIn.position.y = 0.012;
      sepIn.rotation.y = ang;
      sepIn.rotation.x = -0.15 + (detRand(indexSeed * 23 + j) - 0.5) * 0.22;
      sepIn.castShadow = true;
      calyxGrp.add(sepIn);
    }

    const stem = new THREE.Mesh(GeoCache.berryStem, leafMat);
    stem.position.set(0.005, 0.032, 0.0);
    stem.rotation.z = -0.28 + detRand(indexSeed * 19 + 3) * 0.52;
    stem.rotation.x = (detRand(indexSeed * 29 + 7) - 0.5) * 0.26;
    stem.castShadow = true;
    calyxGrp.add(stem);

    const cScale = 0.85 + detRand(indexSeed * 43 + 2) * 0.31; // 0.85 .. 1.16
    calyxGrp.scale.setScalar(cScale);

    return calyxGrp;
  }

  // Builds a rich 3D topping mesh + tight contact AO shadow + metadata
  function createToppingMesh(registry, kind, indexSeed) {
    ensureGeoCache();
    const root = new THREE.Group();
    let mainMesh = null;
    let pigmentKey = 'strawberry';
    let aoRadius = 0.28;
    let aoOffsetX = 0;
    let aoOffsetZ = 0;
    let mass = 1.0;

    if (kind === 'strawberry') {
      pigmentKey = 'strawberry';
      mass = 1.15;

      // Distinct permutation of 6 organic shapes (0..5) & 6 ripeness/clearcoat grades (0..5)
      const variantIdx = (indexSeed * 5 + 1) % 6;
      const matIdx = (indexSeed * 5 + 3) % 6;
      const vData = GeoCache.strawberryVariants[variantIdx];

      // Wide natural size individuality (0.78 .. 1.24) via golden-ratio quasi-random spread
      const spread01 = (indexSeed * 0.61803398875 + detRand(indexSeed * 11 + 1) * 0.16) % 1.0;
      const baseScale = 0.80 + spread01 * 0.40; // 0.80 .. 1.20
      const sx = Math.max(0.78, Math.min(1.24, baseScale * (0.90 + detRand(indexSeed * 17 + 2) * 0.22)));
      const sy = Math.max(0.78, Math.min(1.24, baseScale * (0.88 + detRand(indexSeed * 23 + 3) * 0.26)));
      const sz = Math.max(0.78, Math.min(1.24, baseScale * (0.90 + detRand(indexSeed * 31 + 7) * 0.20)));

      aoRadius = 0.30 * ((sx + sz) * 0.5);

      // Expressive 10..26 deg (0.18..0.46 rad) natural radial + tangential lean
      const tiltMag = 0.18 + detRand(indexSeed * 29 + 4) * 0.28;
      const tiltAz = indexSeed * 2.25 + detRand(indexSeed * 37 + 5) * 0.85;
      const tiltX = Math.cos(tiltAz) * tiltMag;
      const tiltZ = Math.sin(tiltAz) * tiltMag;
      const spinY = detRand(indexSeed * 41 + 9) * Math.PI * 2; // Rotates sun-kissed U face uniquely per berry!

      // Shift contact AO disc underneath the leaning berry overhang
      aoOffsetX = -Math.sin(tiltZ) * 0.052;
      aoOffsetZ = Math.sin(tiltX) * 0.052;

      // Soft whipped-cream dimple collar pressed out around sunken berry base
      const collarMesh = new THREE.Mesh(GeoCache.berryCreamCollar, registry.get('mat_whipped_cream'));
      collarMesh.position.set(aoOffsetX * 0.25, 0.002, aoOffsetZ * 0.25);
      collarMesh.scale.set(sx * 0.96, 1.0, sz * 0.96);
      collarMesh.receiveShadow = true;
      root.add(collarMesh);

      const berryWrap = new THREE.Group();
      // Deeply nest berry base into whipped cream so even 26-deg tilted berries never expose an underside gap!
      berryWrap.position.y = -0.026 - (baseScale - 0.80) * 0.025;
      berryWrap.scale.set(sx, sy, sz);
      berryWrap.rotation.set(tiltX, 0, tiltZ);

      const spinGroup = new THREE.Group();
      spinGroup.rotation.y = spinY;
      berryWrap.add(spinGroup);

      mainMesh = new THREE.Mesh(vData.geometry, registry.get('mat_strawberry_' + matIdx));
      mainMesh.castShadow = true;
      mainMesh.receiveShadow = true;
      spinGroup.add(mainMesh);

      const calyxGrp = createStrawberryCalyxGroup(registry, indexSeed);
      calyxGrp.position.copy(vData.calyxPos);
      spinGroup.add(calyxGrp);

      // 42 3D teardrop seeds seated snugly inside the 42 real 3D vertex dimples
      const seeds = new THREE.InstancedMesh(GeoCache.seed, registry.get('mat_seed_pearl'), vData.seedSockets.length);
      const dummy = new THREE.Object3D();
      const upVec = new THREE.Vector3(0, 1, 0);
      const quat = new THREE.Quaternion();
      const tangQuat = new THREE.Quaternion();

      for (let s = 0; s < vData.seedSockets.length; s++) {
        const sock = vData.seedSockets[s];
        dummy.position.copy(sock.surfacePos).addScaledVector(sock.normal, -0.0115);
        quat.setFromUnitVectors(upVec, sock.normal);
        tangQuat.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI * 0.44);
        dummy.quaternion.copy(quat).multiply(tangQuat);
        dummy.scale.set(0.62, 1.18, 0.55);
        dummy.updateMatrix();
        seeds.setMatrixAt(s, dummy.matrix);
      }
      seeds.instanceMatrix.needsUpdate = true;
      spinGroup.add(seeds);

      root.add(berryWrap);

    } else if (kind === 'chocolate') {
      pigmentKey = 'chocolate';
      aoRadius = 0.32;
      mass = 1.0;

      const pillow = new THREE.Mesh(GeoCache.creamPillow, registry.get('mat_whipped_cream'));
      pillow.position.set(0, -0.012, 0);
      pillow.scale.set(1.08, 0.96, 1.08);
      pillow.castShadow = true;
      pillow.receiveShadow = true;
      root.add(pillow);

      mainMesh = new THREE.Mesh(GeoCache.chocolate, registry.get('mat_chocolate'));
      mainMesh.position.set(0, 0.078, 0.015);
      mainMesh.rotation.set(0.42, indexSeed * 1.1 + 0.3, 0.18);
      mainMesh.castShadow = true;
      mainMesh.receiveShadow = true;
      root.add(mainMesh);

    } else if (kind === 'cookie') {
      pigmentKey = 'cookie';
      aoRadius = 0.32;
      mass = 0.95;

      const pillow = new THREE.Mesh(GeoCache.creamPillow, registry.get('mat_whipped_cream'));
      pillow.position.set(0, -0.012, 0);
      pillow.scale.set(1.12, 1.0, 1.12);
      pillow.castShadow = true;
      pillow.receiveShadow = true;
      root.add(pillow);

      const waferGrp = new THREE.Group();
      waferGrp.position.set(0, 0.082, 0.01);
      waferGrp.rotation.set(0.34, indexSeed * 0.75 + 0.2, -0.22);

      const topSheet = new THREE.Mesh(GeoCache.waferSheet, registry.get('mat_butter_cookie'));
      topSheet.position.y = 0.024;
      topSheet.castShadow = true;
      topSheet.receiveShadow = true;
      waferGrp.add(topSheet);

      const creamFill = new THREE.Mesh(GeoCache.waferCreamCore, registry.get('mat_whipped_cream'));
      creamFill.position.y = 0.0;
      creamFill.castShadow = true;
      waferGrp.add(creamFill);

      const botSheet = new THREE.Mesh(GeoCache.waferSheet, registry.get('mat_butter_cookie'));
      botSheet.position.y = -0.024;
      botSheet.castShadow = true;
      botSheet.receiveShadow = true;
      waferGrp.add(botSheet);

      mainMesh = topSheet;
      root.add(waferGrp);

    } else if (kind === 'salami') {
      pigmentKey = 'salami';
      aoRadius = 0.32;
      mass = 0.9;
      mainMesh = new THREE.Mesh(GeoCache.salami, registry.get('mat_salami'));
      mainMesh.castShadow = true;
      mainMesh.receiveShadow = true;
      root.add(mainMesh);
    } else if (kind === 'tomato') {
      pigmentKey = 'tomato';
      aoRadius = 0.24;
      mass = 1.05;
      mainMesh = new THREE.Mesh(GeoCache.roundFruit, registry.get('mat_cherry_tomato'));
      mainMesh.position.y = 0.145;
      mainMesh.scale.set(1.05, 0.88, 1.05);
      mainMesh.castShadow = true;
      mainMesh.receiveShadow = true;
      root.add(mainMesh);
      const calyx = createStrawberryCalyxGroup(registry, indexSeed + 20);
      calyx.position.y = 0.295;
      calyx.scale.setScalar(0.62);
      root.add(calyx);
    } else if (kind === 'basil') {
      pigmentKey = 'basil';
      aoRadius = 0.24;
      mass = 0.45;
      const leafMat = registry.get('mat_basil_leaf');
      leafMat.side = THREE.DoubleSide;
      mainMesh = new THREE.Mesh(GeoCache.basil, leafMat);
      mainMesh.position.y = 0.045;
      mainMesh.rotation.set(0.12, indexSeed * 1.3, 0.10);
      mainMesh.castShadow = true;
      root.add(mainMesh);
    } else if (kind === 'mushroom') {
      pigmentKey = 'mushroom';
      aoRadius = 0.26;
      mass = 0.75;
      mainMesh = new THREE.Mesh(GeoCache.mushroom, registry.get('mat_mushroom'));
      mainMesh.position.y = 0.038;
      mainMesh.rotation.y = indexSeed * 1.7;
      mainMesh.castShadow = true;
      root.add(mainMesh);
    } else if (kind === 'shrimp') {
      pigmentKey = 'shrimp';
      aoRadius = 0.28;
      mass = 1.1;
      mainMesh = new THREE.Mesh(GeoCache.shrimp, registry.get('mat_shrimp'));
      mainMesh.position.y = 0.068;
      mainMesh.rotation.y = indexSeed * 1.4;
      mainMesh.castShadow = true;
      root.add(mainMesh);
    } else if (kind === 'melon') {
      pigmentKey = 'melon';
      aoRadius = 0.30;
      mass = 1.25;
      mainMesh = new THREE.Mesh(GeoCache.melon, registry.get('mat_melon'));
      mainMesh.position.y = 0.15;
      mainMesh.rotation.y = indexSeed * 0.9;
      mainMesh.castShadow = true;
      root.add(mainMesh);
    } else if (kind === 'cherry') {
      pigmentKey = 'cherry';
      aoRadius = 0.22;
      mass = 0.85;
      mainMesh = new THREE.Mesh(GeoCache.roundFruit, registry.get('mat_cherry_gloss'));
      mainMesh.position.y = 0.15;
      mainMesh.scale.setScalar(0.88);
      mainMesh.castShadow = true;
      root.add(mainMesh);
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.27, 0),
        new THREE.Vector3(0.05, 0.44, 0.02),
        new THREE.Vector3(0.14, 0.55, 0.05)
      ]);
      const stemGeo = new THREE.TubeGeometry(stemCurve, 16, 0.014, 12, false);
      const stem = new THREE.Mesh(stemGeo, registry.get('mat_berry_calyx'));
      root.add(stem);
    } else if (kind === 'banana') {
      pigmentKey = 'banana';
      aoRadius = 0.24;
      mass = 0.8;
      mainMesh = new THREE.Mesh(GeoCache.banana, registry.get('mat_banana'));
      mainMesh.position.y = -0.008;
      mainMesh.rotation.set(0.24, indexSeed * 1.1, 0.16);
      mainMesh.castShadow = true;
      root.add(mainMesh);
    } else if (kind === 'macaron') {
      const isRose = (indexSeed % 2 === 0);
      pigmentKey = isRose ? 'macaronRose' : 'macaronPistachio';
      aoRadius = 0.28;
      mass = 0.95;
      mainMesh = new THREE.Mesh(GeoCache.macaron, registry.get(isRose ? 'mat_macaron_rose' : 'mat_macaron_pistachio'));
      mainMesh.position.y = -0.01;
      mainMesh.rotation.set(0.30, indexSeed * 0.8, 0.15);
      mainMesh.castShadow = true;
      root.add(mainMesh);
    } else if (kind === 'icecream') {
      const isBerry = (indexSeed % 2 === 0);
      pigmentKey = isBerry ? 'iceBerry' : 'iceVanilla';
      aoRadius = 0.34;
      mass = 1.35;
      mainMesh = new THREE.Mesh(GeoCache.iceScoop, registry.get(isBerry ? 'mat_icecream_berry' : 'mat_icecream_vanilla'));
      mainMesh.position.y = -0.01;
      mainMesh.castShadow = true;
      root.add(mainMesh);
    }

    const aoDisc = registry.createContactDisc(aoRadius);
    aoDisc.position.set(aoOffsetX, 0.004, aoOffsetZ);
    root.add(aoDisc);

    return {
      group: root,
      mainMesh: mainMesh,
      aoDisc: aoDisc,
      pigmentKey: pigmentKey,
      mass: mass,
      aoRadius: aoRadius
    };
  }

  // Classic Curved 4-Tine Mirror Silver Pastry Fork with Sculpted Neck Bolster Ring
  function createSilverForkMesh(registry) {
    const fork = new THREE.Group();
    const mat = registry.get('mat_silver_metal');

    const handlePts = [
      new THREE.Vector2(0.0,   0.0),
      new THREE.Vector2(0.026, 0.01),
      new THREE.Vector2(0.032, 0.14),
      new THREE.Vector2(0.056, 0.42),
      new THREE.Vector2(0.044, 0.58),
      new THREE.Vector2(0.082, 0.78),
      new THREE.Vector2(0.064, 0.85),
      new THREE.Vector2(0.0,   0.87)
    ];
    const handleGeo = new THREE.LatheGeometry(handlePts, 36);
    handleGeo.scale(1.0, 1.0, 0.42);
    handleGeo.computeVertexNormals();
    const handle = new THREE.Mesh(handleGeo, mat);
    handle.position.set(0, 0.50, -0.015);
    handle.rotation.x = 0.06;
    handle.castShadow = true;
    fork.add(handle);

    // Engraved silverware bolster collar ring at handle-to-neck junction
    const bolsterGeo = new THREE.TorusGeometry(0.029, 0.0075, 16, 28);
    bolsterGeo.rotateX(Math.PI / 2);
    bolsterGeo.scale(1.12, 1.0, 0.62);
    const bolster = new THREE.Mesh(bolsterGeo, mat);
    bolster.position.set(0, 0.515, -0.012);
    bolster.castShadow = true;
    fork.add(bolster);

    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.53, -0.015),
      new THREE.Vector3(0, 0.45,  0.016),
      new THREE.Vector3(0, 0.37,  0.004)
    ]);
    const neckGeo = new THREE.TubeGeometry(neckCurve, 16, 0.024, 18, false);
    neckGeo.scale(1.15, 1.0, 0.58);
    neckGeo.computeVertexNormals();
    const neck = new THREE.Mesh(neckGeo, mat);
    neck.castShadow = true;
    fork.add(neck);

    const shoulder = new THREE.Mesh(createBeveledBlock(0.205, 0.046, 0.032, 0.014, 8), mat);
    shoulder.position.set(0, 0.365, 0.002);
    shoulder.castShadow = true;
    fork.add(shoulder);

    const tineOffsets = [-0.072, -0.024, 0.024, 0.072];
    for (let i = 0; i < 4; i++) {
      const ox = tineOffsets[i];
      const tinePts = [
        new THREE.Vector2(0.0,    0.0),
        new THREE.Vector2(0.0042, 0.012),
        new THREE.Vector2(0.0105, 0.14),
        new THREE.Vector2(0.0148, 0.355),
        new THREE.Vector2(0.0,    0.365)
      ];
      const tGeo = new THREE.LatheGeometry(tinePts, 18);
      tGeo.scale(0.88, 1.0, 0.72);
      const tPos = tGeo.attributes.position;
      for (let v = 0; v < tPos.count; v++) {
        const py = tPos.getY(v);
        const u = py / 0.365;
        const curveZ = Math.sin(u * Math.PI) * 0.014;
        tPos.setZ(v, tPos.getZ(v) + curveZ);
      }
      tPos.needsUpdate = true;
      tGeo.computeVertexNormals();

      const tine = new THREE.Mesh(tGeo, mat);
      tine.position.set(ox, 0.0, 0.0);
      tine.castShadow = true;
      fork.add(tine);
    }

    return fork;
  }

  // 3D Golden Service Bell
  function createGoldenBellMesh(registry) {
    const group = new THREE.Group();
    const baseGeo = new THREE.CylinderGeometry(0.40, 0.44, 0.075, 36);
    const base = new THREE.Mesh(baseGeo, registry.get('mat_wainscot_wood'));
    base.position.y = 0.038;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const bellPts = [
      new THREE.Vector2(0.35, 0.075),
      new THREE.Vector2(0.37, 0.10),
      new THREE.Vector2(0.35, 0.22),
      new THREE.Vector2(0.25, 0.35),
      new THREE.Vector2(0.10, 0.43),
      new THREE.Vector2(0.001, 0.445)
    ];
    const domeGeo = new THREE.LatheGeometry(bellPts, 44);
    domeGeo.computeVertexNormals();
    const dome = new THREE.Mesh(domeGeo, registry.get('mat_gold_bell'));
    dome.castShadow = true;
    group.add(dome);

    const plungerGeo = new THREE.CylinderGeometry(0.058, 0.036, 0.11, 24);
    const plunger = new THREE.Mesh(plungerGeo, registry.get('mat_silver_metal'));
    plunger.position.y = 0.485;
    plunger.castShadow = true;
    group.add(plunger);

    const ao = registry.createContactDisc(0.50);
    ao.position.y = 0.003;
    group.add(ao);

    return { group: group, dome: dome, plunger: plunger };
  }

  // Dynamic Catenary Bridge Ribbon Segment
  function createBridgeSegmentEntity(registry, pA, pB, styleMode, toppingsForBleed) {
    const group = new THREE.Group();
    const baseRGB = styleMode === 'cheese'
      ? global.OKLCH.PALETTE.mozzarella
      : (styleMode === 'custard' ? global.OKLCH.PALETTE.custardBridge : global.OKLCH.PALETTE.whippedCream);
    const matId = styleMode === 'cheese'
      ? 'mat_bridge_cheese'
      : (styleMode === 'custard' ? 'mat_bridge_custard' : 'mat_bridge_cream');

    const span = pA.distanceTo(pB);
    const mid = pA.clone().add(pB).multiplyScalar(0.5);
    const initialArch = span > 1.2 ? -Math.min(0.35, span * 0.07) : 0.038;
    mid.y += initialArch;

    const curve = new THREE.CatmullRomCurve3([pA.clone(), mid.clone(), pB.clone()]);
    const radius = styleMode === 'cheese' ? 0.056 : 0.068;
    const tubeGeo = new THREE.TubeGeometry(curve, 24, radius, 24, false);

    const posAttr = tubeGeo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);
    const tmpV = new THREE.Vector3();
    for (let i = 0; i < posAttr.count; i++) {
      tmpV.fromBufferAttribute(posAttr, i);
      const c = global.Radiosity.computeVertexBleedRGB(tmpV, toppingsForBleed || [], baseRGB);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    tubeGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const ribbonMesh = new THREE.Mesh(tubeGeo, registry.get(matId));
    ribbonMesh.castShadow = true;
    ribbonMesh.receiveShadow = true;
    group.add(ribbonMesh);

    let spongeMesh = null;
    if (styleMode === 'cream') {
      const spGeo = createBeveledBlock(Math.max(0.14, span * 0.88), 0.034, 0.11, 0.014, 6);
      spongeMesh = new THREE.Mesh(spGeo, registry.get('mat_bridge_sponge_strip'));
      spongeMesh.position.copy(pA).add(pB).multiplyScalar(0.5);
      spongeMesh.position.y -= 0.028;
      spongeMesh.lookAt(pB);
      spongeMesh.rotateY(Math.PI / 2);
      spongeMesh.castShadow = true;
      group.add(spongeMesh);
    }

    return {
      group: group,
      ribbonMesh: ribbonMesh,
      spongeMesh: spongeMesh,
      styleMode: styleMode,
      startLocal: pA.clone(),
      endLocal: pB.clone(),
      curA: pA.clone(),
      curB: pB.clone(),
      span: span,
      radius: radius,
      savedVertexColors: colors,

      updateCatenaryEnds: function (worldA, worldB, sagAmount, tremorPhase) {
        this.curA.copy(worldA);
        this.curB.copy(worldB);
        const m = worldA.clone().add(worldB).multiplyScalar(0.5);
        const wobble = Math.sin(tremorPhase) * sagAmount * 0.14;
        m.y -= (sagAmount + wobble);
        m.x += Math.cos(tremorPhase * 1.3) * sagAmount * 0.05;

        const q1 = worldA.clone().lerp(m, 0.55);
        q1.y -= sagAmount * 0.22;
        const q2 = worldB.clone().lerp(m, 0.55);
        q2.y -= sagAmount * 0.22;

        const newCurve = new THREE.CatmullRomCurve3([worldA, q1, m, q2, worldB]);
        const newGeo = new THREE.TubeGeometry(newCurve, 24, this.radius * 0.92, 24, false);
        if (newGeo.attributes.position.count === this.savedVertexColors.length / 3) {
          newGeo.setAttribute('color', new THREE.BufferAttribute(this.savedVertexColors, 3));
        } else {
          const fallback = new Float32Array(newGeo.attributes.position.count * 3);
          fallback.fill(0.92);
          newGeo.setAttribute('color', new THREE.BufferAttribute(fallback, 3));
        }
        this.ribbonMesh.geometry.dispose();
        this.ribbonMesh.geometry = newGeo;

        if (this.spongeMesh) {
          this.spongeMesh.position.copy(m);
          this.spongeMesh.position.y -= 0.026;
          this.spongeMesh.lookAt(worldB);
          this.spongeMesh.rotateY(Math.PI / 2);
        }
      }
    };
  }

  global.Geometries = {
    applyWorldBoxUVs: applyWorldBoxUVs,
    createBeveledBlock: createBeveledBlock,
    createPorcelainPlateGeometry: createPorcelainPlateGeometry,
    createRoundCakeGeometry: createRoundCakeGeometry,
    createCreamRosetteGeometry: createCreamRosetteGeometry,
    createCreamShellPuffGeometry: createCreamShellPuffGeometry,
    createParfaitGlassGeometry: createParfaitGlassGeometry,
    createGlassClocheMesh: createGlassClocheMesh,
    createPizzaPaddleMesh: createPizzaPaddleMesh,
    createOrganicTreeAssembly: createOrganicTreeAssembly,
    createIndoorPottedTree: createIndoorPottedTree,
    createTerracePlanterBox: createTerracePlanterBox,
    createFoldedNapkinGeometry: createFoldedNapkinGeometry,
    createCutleryRestGeometry: createCutleryRestGeometry,
    createToppingMesh: createToppingMesh,
    createSilverForkMesh: createSilverForkMesh,
    createGoldenBellMesh: createGoldenBellMesh,
    createBridgeSegmentEntity: createBridgeSegmentEntity,
    ensureGeoCache: ensureGeoCache,
    GeoCache: GeoCache
  };
})(window);
