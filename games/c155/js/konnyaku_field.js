(function (global) {
  'use strict';

  const KC = global.KonnyakuColor || {
    PALETTE: {
      konnyakuSkin: [0.76, 0.21, 0.16],
      konnyakuInner: [0.89, 0.30, 0.23],
      konnyakuStage2Skin: [0.72, 0.18, 0.14],
      konnyakuToughRind: [0.38, 0.16, 0.13],
      konnyakuToughInner: [0.91, 0.31, 0.23]
    }
  };

  const BOARD_TOP_Y = 0.24;
  const ISO_LEVEL = 1.0;

  // Stage presets strictly reflecting the 3 stages in the core instruction text:
  // Stage 1: 小さい赤こんにゃく -> Stage 2: 大きく弾力が強い赤こんにゃく -> Stage 3: 表面が硬い皮付きの赤こんにゃく
  const STAGE_SPECS = {
    1: {
      id: 1,
      width: 1.32,
      height: 0.68,
      depth: 0.90,
      stiffness: 1.0,
      omega: 16.5,
      damping: 0.15,
      hasToughRind: false,
      ruptureSpeedCore: 1.65,
      ruptureSpeedEdge: 1.30,
      cleaveResistance: 0.90,
      skinColor: KC.PALETTE.konnyakuSkin,
      innerColor: KC.PALETTE.konnyakuInner
    },
    2: {
      id: 2,
      width: 1.94,
      height: 0.96,
      depth: 1.22,
      stiffness: 2.15,
      omega: 20.5,
      damping: 0.105,
      hasToughRind: false,
      ruptureSpeedCore: 2.45,
      ruptureSpeedEdge: 1.65,
      cleaveResistance: 1.55,
      skinColor: KC.PALETTE.konnyakuStage2Skin,
      innerColor: KC.PALETTE.konnyakuInner
    },
    3: {
      id: 3,
      width: 2.18,
      height: 1.06,
      depth: 1.32,
      stiffness: 2.55,
      omega: 22.0,
      damping: 0.125,
      hasToughRind: true,
      rindCrackSpeedPinpoint: 2.25,
      rindCrackSpeedBroad: 3.85,
      ruptureSpeedEdge: 2.05,
      cleaveResistance: 1.85,
      skinColor: KC.PALETTE.konnyakuToughRind,
      innerColor: KC.PALETTE.konnyakuToughInner
    }
  };

  function smoothstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  // Implicit scalar-field Konnyaku body composed of 3D metaballs + dynamic field deformation + persistent grooves
  class KonnyakuFieldBody {
    constructor(opts) {
      this.stageId = opts.stageId || 1;
      this.spec = STAGE_SPECS[this.stageId] || STAGE_SPECS[1];

      this.xMin = opts.xMin !== undefined ? opts.xMin : -this.spec.width * 0.5;
      this.xMax = opts.xMax !== undefined ? opts.xMax : +this.spec.width * 0.5;
      this.height = opts.height || this.spec.height;
      this.depth = opts.depth || this.spec.depth;
      this.boardY = opts.boardY !== undefined ? opts.boardY : BOARD_TOP_Y;

      this.leftWasCut = !!opts.leftWasCut;
      this.rightWasCut = !!opts.rightWasCut;

      // Rigid translation offset on the board (for separated halves sliding apart)
      this.offsetX = opts.offsetX || 0;
      this.velX = opts.velX || 0;

      // Dynamic scalar-field deformation parameters (spring-driven, NEVER post-mesh vertex hacks)
      this.pressLocalX = 0;
      this.indentParam = 0;
      this.indentVel = 0;
      this.spreadParam = 0;
      this.spreadVel = 0;
      this.squashParam = opts.initialSquash || 0;
      this.squashVel = opts.initialSquashVel || 0;
      this.shearParam = opts.initialShear || 0;
      this.shearVel = opts.initialShearVel || 0;

      this.omega = opts.omega || this.spec.omega;
      this.damping = opts.damping || this.spec.damping;
      this.isBeingPressed = false;
      this.status = opts.status || 'READY';

      // Persistent grooves accumulated in the scalar field: { id, localX, depth, mouthHalfWidth, rindBroken }
      this.cuts = opts.cuts ? opts.cuts.map(function (c) { return Object.assign({}, c); }) : [];
      this._nextCutId = 1;

      this._rebuildMetaballRestLattice();
    }

    get width() {
      return Math.max(0.18, this.xMax - this.xMin);
    }

    get centerX() {
      return 0.5 * (this.xMin + this.xMax) + this.offsetX;
    }

    get worldMinX() {
      return this.xMin + this.offsetX;
    }

    get worldMaxX() {
      return this.xMax + this.offsetX;
    }

    worldToLocalX(wx) {
      return wx - this.offsetX;
    }

    localToWorldX(lx) {
      return lx + this.offsetX;
    }

    _rebuildMetaballRestLattice() {
      // Seed a 5 x 2 x 3 = 30 metaball cluster filling [xMin..xMax] x [boardY..boardY+height] x [-depth/2..+depth/2]
      const w = this.width;
      const h = this.height;
      const d = this.depth;
      const nxLobes = Math.max(3, Math.min(6, Math.round(w / 0.34) + 2));
      const nyLobes = 2;
      const nzLobes = 3;

      this.restBalls = [];
      // Extend metaball centers slightly near cleaved flat boundaries so the half-space cut clip makes a crisp taut cross-section
      const padLeft = this.leftWasCut ? 0.02 : w * 0.14;
      const padRight = this.rightWasCut ? 0.02 : w * 0.14;
      const xStart = this.xMin + padLeft;
      const xEnd = this.xMax - padRight;

      const rxBase = Math.max(0.24, (w / Math.max(2, nxLobes - 1)) * 0.96);
      const ryBase = h * 0.66;
      const rzBase = d * 0.54;

      for (let ix = 0; ix < nxLobes; ix++) {
        const tx = nxLobes === 1 ? 0.5 : ix / (nxLobes - 1);
        const cx = xStart + (xEnd - xStart) * tx;
        for (let iy = 0; iy < nyLobes; iy++) {
          const cy = this.boardY + h * (0.28 + iy * 0.44);
          for (let iz = 0; iz < nzLobes; iz++) {
            const tz = (iz / (nzLobes - 1)) - 0.5;
            const cz = tz * d * 0.56;
            this.restBalls.push({
              cx: cx,
              cy: cy,
              cz: cz,
              rx: rxBase,
              ry: ryBase,
              rz: rzBase,
              weight: 0.72
            });
          }
        }
      }
      this._activeBalls = this.restBalls.map(function (b) { return Object.assign({}, b); });
    }

    findAlignedGroove(worldX, extraTol) {
      const lx = this.worldToLocalX(worldX);
      const tol = 0.13 + (extraTol || 0);
      let best = null;
      let bestDist = tol;
      for (let i = 0; i < this.cuts.length; i++) {
        const c = this.cuts[i];
        const dist = Math.abs(lx - c.localX);
        if (dist <= bestDist) {
          bestDist = dist;
          best = c;
        }
      }
      return best;
    }

    recordOrDeepenGroove(worldX, newDepth, breakRind) {
      const lx = Math.max(this.xMin + 0.07, Math.min(this.xMax - 0.07, this.worldToLocalX(worldX)));
      const clampedDepth = Math.max(0.08, Math.min(this.height * 0.94, newDepth));
      let groove = this.findAlignedGroove(worldX, 0.02);
      if (groove) {
        if (clampedDepth > groove.depth) {
          groove.depth = clampedDepth;
        }
        groove.mouthHalfWidth = Math.min(0.18, 0.095 + groove.depth * 0.09);
        if (breakRind) groove.rindBroken = true;
        return groove;
      }
      groove = {
        id: this._nextCutId++,
        localX: lx,
        depth: clampedDepth,
        mouthHalfWidth: Math.min(0.17, 0.095 + clampedDepth * 0.085),
        rindBroken: !!breakRind
      };
      this.cuts.push(groove);
      return groove;
    }

    // Apply live elastic blade pressure directly to scalar-field parameters
    applyLiveBladeIndentation(worldBladeX, indentAmount, lateralDrift) {
      this.isBeingPressed = true;
      this.pressLocalX = this.worldToLocalX(worldBladeX);
      const targetIndent = Math.max(0, Math.min(this.height * 0.72, indentAmount));
      this.indentParam += (targetIndent - this.indentParam) * 0.45;
      // Pushing down spreads metaball centers outward away from the blade and compresses vertical squash
      const targetSpread = targetIndent * 0.48;
      this.spreadParam += (targetSpread - this.spreadParam) * 0.42;
      this.squashParam += (-targetIndent * 0.28 - this.squashParam) * 0.38;
      this.shearParam += ((lateralDrift || 0) * 0.35 - this.shearParam) * 0.32;
    }

    releaseBladeWithBounce(impulseScale) {
      this.isBeingPressed = false;
      const boost = impulseScale || 1.0;
      this.indentVel = -this.indentParam * this.omega * 0.85 * boost;
      this.spreadVel = -this.spreadParam * this.omega * 0.95 * boost;
      this.squashVel = Math.max(1.2, Math.abs(this.squashParam) * this.omega * 1.35 * boost);
      this.shearVel = -this.shearParam * this.omega * 1.1;
    }

    triggerJiggle(ampY, ampShear) {
      this.squashVel += (ampY || 1.6);
      this.shearVel += (ampShear || 0.9);
    }

    stepPhysics(dt) {
      const clampedDt = Math.min(0.033, Math.max(0.001, dt));
      const w = this.omega;
      const w2 = w * w;
      const damp = 2 * this.damping * w;

      // Rigid horizontal slide on board with wet wooden friction
      if (Math.abs(this.velX) > 1e-4) {
        this.offsetX += this.velX * clampedDt;
        this.velX *= Math.exp(-5.2 * clampedDt);
        // Keep on cutting board
        const boardLimit = 1.62;
        if (this.worldMinX < -boardLimit) {
          this.offsetX = -boardLimit - this.xMin;
          this.velX = Math.abs(this.velX) * 0.3;
        } else if (this.worldMaxX > boardLimit) {
          this.offsetX = boardLimit - this.xMax;
          this.velX = -Math.abs(this.velX) * 0.3;
        }
      }

      if (!this.isBeingPressed) {
        // Underdamped harmonic spring rebound of scalar field parameters
        const aIndent = -w2 * 1.25 * this.indentParam - damp * 1.15 * this.indentVel;
        this.indentVel += aIndent * clampedDt;
        this.indentParam += this.indentVel * clampedDt;
        if (this.indentParam < 0) {
          this.indentParam *= 0.35;
        }

        const aSpread = -w2 * this.spreadParam - damp * this.spreadVel;
        this.spreadVel += aSpread * clampedDt;
        this.spreadParam += this.spreadVel * clampedDt;

        const aSquash = -w2 * this.squashParam - damp * this.squashVel;
        this.squashVel += aSquash * clampedDt;
        this.squashParam += this.squashVel * clampedDt;

        const aShear = -w2 * 0.88 * this.shearParam - damp * 0.92 * this.shearVel;
        this.shearVel += aShear * clampedDt;
        this.shearParam += this.shearVel * clampedDt;
      }
    }

    isOscillating() {
      return this.isBeingPressed ||
             Math.abs(this.velX) > 0.003 ||
             Math.abs(this.indentParam) > 0.002 ||
             Math.abs(this.spreadParam) > 0.002 ||
             Math.abs(this.squashParam) > 0.002 ||
             Math.abs(this.squashVel) > 0.008 ||
             Math.abs(this.shearParam) > 0.002 ||
             Math.abs(this.shearVel) > 0.008;
    }

    // Separate this scalar field into TWO independent KonnyakuFieldBody implicit bodies at worldCutX
    splitAtWorldX(worldCutX) {
      const lx = Math.max(this.xMin + 0.14, Math.min(this.xMax - 0.14, this.worldToLocalX(worldCutX)));

      const leftCuts = [];
      const rightCuts = [];
      for (let i = 0; i < this.cuts.length; i++) {
        const c = this.cuts[i];
        if (Math.abs(c.localX - lx) < 0.09) continue; // This groove just split all the way through
        if (c.localX < lx) leftCuts.push(Object.assign({}, c));
        else rightCuts.push(Object.assign({}, c));
      }

      const leftBody = new KonnyakuFieldBody({
        stageId: this.stageId,
        xMin: this.xMin,
        xMax: lx,
        height: this.height,
        depth: this.depth,
        boardY: this.boardY,
        leftWasCut: this.leftWasCut,
        rightWasCut: true,
        offsetX: this.offsetX - 0.025,
        velX: -0.92,
        omega: this.spec.omega * 0.94,
        damping: this.spec.damping * 0.88,
        initialSquash: -0.08,
        initialSquashVel: 2.35,
        initialShear: -0.11,
        initialShearVel: -1.6,
        cuts: leftCuts,
        status: 'SPLIT_LEFT'
      });

      const rightBody = new KonnyakuFieldBody({
        stageId: this.stageId,
        xMin: lx,
        xMax: this.xMax,
        height: this.height,
        depth: this.depth,
        boardY: this.boardY,
        leftWasCut: true,
        rightWasCut: this.rightWasCut,
        offsetX: this.offsetX + 0.025,
        velX: +0.92,
        omega: this.spec.omega * 1.11,
        damping: this.spec.damping * 0.88,
        initialSquash: 0.07,
        initialSquashVel: -2.55,
        initialShear: +0.12,
        initialShearVel: +1.75,
        cuts: rightCuts,
        status: 'SPLIT_RIGHT'
      });

      return [leftBody, rightBody];
    }

    // Evaluate the 50x34x50 implicit metaball scalar field and extract Marching Cubes surface
    populateAndExtract(extractor) {
      const marginX = 0.34 + Math.abs(this.spreadParam) * 0.7 + Math.abs(this.shearParam) * 0.4;
      const marginY = 0.24 + Math.max(0, this.squashParam) * 0.5;
      const marginZ = 0.30 + Math.abs(this.squashParam) * 0.4;

      const minX = this.worldMinX - marginX;
      const maxX = this.worldMaxX + marginX;
      const minY = this.boardY - 0.08;
      const maxY = this.boardY + this.height + marginY;
      const minZ = -this.depth * 0.5 - marginZ;
      const maxZ = +this.depth * 0.5 + marginZ;

      extractor.setDomain(minX, maxX, minY, maxY, minZ, maxZ);

      const nx = extractor.nx, ny = extractor.ny, nz = extractor.nz;
      const xs = extractor.xs, ys = extractor.ys, zs = extractor.zs;
      const field = extractor.field;
      field.fill(0);

      // Volume-conserving squash & lateral metaball center spreading driven by scalar field parameters
      const vScale = Math.max(0.58, Math.min(1.36, 1.0 + this.squashParam * 0.45));
      const hScale = 1.0 / Math.sqrt(vScale);
      const pressWX = this.localToWorldX(this.pressLocalX);
      const spread = this.spreadParam;
      const shear = this.shearParam;
      const hInv = 1.0 / Math.max(0.2, this.height);

      // 1. Accumulate 3D metaball potentials onto the 50x34x50 grid
      const strideY = nz;
      const strideX = ny * nz;
      const dz2Buf = new Float32Array(nz);

      for (let m = 0; m < this.restBalls.length; m++) {
        const rb = this.restBalls[m];
        const ab = this._activeBalls[m];

        const relY = Math.max(0, (rb.cy - this.boardY) * hInv);
        const dxPress = rb.cx - this.pressLocalX;
        const bell = Math.exp(-(dxPress * dxPress) / 0.52);
        const pushDir = Math.tanh(dxPress / 0.16);

        // Blade pushes metaball centers outward horizontally and compresses them vertically near contact
        const cxWorld = this.offsetX + rb.cx + spread * pushDir * (0.45 + 0.55 * bell) + shear * relY * 0.28;
        const cyWorld = this.boardY + (rb.cy - this.boardY) * vScale * (1.0 - Math.max(0, this.indentParam) * 0.22 * bell);
        const czWorld = rb.cz * hScale;

        const rx = rb.rx * hScale * (1.0 + Math.abs(spread) * 0.18 * bell);
        const ry = rb.ry * vScale;
        const rz = rb.rz * hScale * (1.0 + Math.max(0, this.indentParam) * 0.24 * bell);

        ab.cx = cxWorld; ab.cy = cyWorld; ab.cz = czWorld;
        ab.rx = rx; ab.ry = ry; ab.rz = rz;

        const invRx2 = 1.0 / (rx * rx);
        const invRy2 = 1.0 / (ry * ry);
        const invRz2 = 1.0 / (rz * rz);

        const i0 = Math.max(0, Math.floor((cxWorld - rx - minX) / extractor.dx));
        const i1 = Math.min(nx - 1, Math.ceil((cxWorld + rx - minX) / extractor.dx));
        const j0 = Math.max(0, Math.floor((cyWorld - ry - minY) / extractor.dy));
        const j1 = Math.min(ny - 1, Math.ceil((cyWorld + ry - minY) / extractor.dy));
        const k0 = Math.max(0, Math.floor((czWorld - rz - minZ) / extractor.dz));
        const k1 = Math.min(nz - 1, Math.ceil((czWorld + rz - minZ) / extractor.dz));

        for (let k = k0; k <= k1; k++) {
          const dz = zs[k] - czWorld;
          dz2Buf[k] = dz * dz * invRz2;
        }

        const w = rb.weight;
        for (let i = i0; i <= i1; i++) {
          const dx = xs[i] - cxWorld;
          const dx2 = dx * dx * invRx2;
          if (dx2 >= 1.0) continue;
          const baseI = i * strideX;

          for (let j = j0; j <= j1; j++) {
            const dy = ys[j] - cyWorld;
            const dxy2 = dx2 + dy * dy * invRy2;
            if (dxy2 >= 1.0) continue;
            const row = baseI + j * strideY;

            for (let k = k0; k <= k1; k++) {
              const r2 = dxy2 + dz2Buf[k];
              if (r2 < 1.0) {
                const t = 1.0 - r2;
                field[row + k] += w * t * t * t;
              }
            }
          }
        }
      }

      // 2. Apply board floor plane, flat cleaved cut-plane half-spaces, live blade elastic trough, and persistent V-grooves
      const effTopY = this.boardY + this.height * vScale;
      const indent = Math.max(0, this.indentParam);
      const cutLeftWX = this.worldMinX;
      const cutRightWX = this.worldMaxX;
      const wobbleOpen = 1.0 + 0.35 * this.squashParam - 0.25 * Math.abs(this.shearParam);

      for (let i = 0; i < nx; i++) {
        const wx = xs[i];
        const baseI = i * strideX;

        for (let j = 0; j < ny; j++) {
          const wy = ys[j];
          const row = baseI + j * strideY;
          const relY = Math.max(0, (wy - this.boardY) * hInv);
          const unwarpedWX = wx - shear * relY * 0.28;

          // Smooth floor contact against the Hinoki cutting board (y >= boardY)
          let mult = smoothstep(this.boardY - 0.038, this.boardY + 0.025, wy);
          if (mult <= 0.0001) {
            for (let k = 0; k < nz; k++) field[row + k] = 0;
            continue;
          }

          // Crisp cleaved cross-section boundary if this side was severed by the katana
          if (this.leftWasCut) {
            mult *= smoothstep(cutLeftWX - 0.028, cutLeftWX + 0.032, unwarpedWX);
          }
          if (this.rightWasCut) {
            mult *= smoothstep(cutRightWX + 0.028, cutRightWX - 0.032, unwarpedWX);
          }

          let subtractTerm = 0;
          let boostTerm = 0;

          // Live elastic blade indentation trough & flanking plump shoulders
          if (indent > 0.004) {
            const dxB = unwarpedWX - pressWX;
            const troughTipY = effTopY - indent * 1.12;
            if (wy > troughTipY - 0.05) {
              const halfW = 0.075 + indent * 0.26 + Math.max(0, wy - troughTipY) * 0.28;
              if (Math.abs(dxB) < halfW) {
                const nt = Math.abs(dxB) / halfW;
                const vMask = smoothstep(troughTipY - 0.04, troughTipY + 0.05, wy);
                subtractTerm += (2.45 * (1 - nt * nt) * (1 - nt * nt)) * vMask;
              }
            }
            // Flanking elastic bulge shoulders around the depressed blade contact
            const shoulderDist = Math.abs(Math.abs(dxB) - (0.20 + indent * 0.28));
            if (shoulderDist < 0.26 && wy > this.boardY + 0.1) {
              const st = 1.0 - shoulderDist / 0.26;
              boostTerm += indent * 0.52 * st * st * smoothstep(this.boardY, effTopY, wy);
            }
          }

          // Persistent V-grooves accumulated in the scalar field
          for (let c = 0; c < this.cuts.length; c++) {
            const cut = this.cuts[c];
            const cutWX = this.localToWorldX(cut.localX) + spread * Math.tanh((cut.localX - this.pressLocalX) / 0.18) * 0.45;
            const scaledDepth = cut.depth * vScale;
            const tipY = effTopY - scaledDepth;
            if (wy > tipY) {
              const hAboveTip = wy - tipY;
              const mouthW = Math.max(0.06, cut.mouthHalfWidth * Math.max(0.65, wobbleOpen));
              const wAtY = 0.030 + mouthW * (hAboveTip / Math.max(0.14, scaledDepth));
              const distC = Math.abs(unwarpedWX - cutWX);
              if (distC < wAtY) {
                const nt = distC / wAtY;
                const vFade = smoothstep(0.0, 0.042, hAboveTip);
                subtractTerm += 3.1 * (1 - nt * nt) * (1 - nt * nt) * vFade;
              }
            }
          }

          for (let k = 0; k < nz; k++) {
            let v = field[row + k];
            if (v <= 0.0001 && boostTerm <= 0) continue;
            v = (v + boostTerm) * mult - subtractTerm;
            field[row + k] = v > 0 ? v : 0;
          }
        }
      }

      // 3. Extract iso-surface mesh via Marching Cubes with skin vs wet-cut-interior vertex coloring
      const self = this;
      const skinCol = this.spec.skinColor;
      const innerCol = this.spec.innerColor;

      return extractor.extract(ISO_LEVEL, function (px, py, pz, nxv, nyv, nzv, outRgb) {
        const relY = Math.max(0, (py - self.boardY) * hInv);
        const unwarpedWX = px - shear * relY * 0.28;
        let innerBlend = 0;

        // Exposed cleaved left/right cross-section faces show moist bright inner flesh
        if (self.leftWasCut) {
          const dl = Math.abs(unwarpedWX - cutLeftWX);
          if (dl < 0.085) innerBlend = Math.max(innerBlend, 1.0 - dl / 0.085);
        }
        if (self.rightWasCut) {
          const dr = Math.abs(unwarpedWX - cutRightWX);
          if (dr < 0.085) innerBlend = Math.max(innerBlend, 1.0 - dr / 0.085);
        }

        // Exposed interior walls of every carved V-groove show moist bright inner flesh
        for (let c = 0; c < self.cuts.length; c++) {
          const cut = self.cuts[c];
          const cutWX = self.localToWorldX(cut.localX) + spread * Math.tanh((cut.localX - self.pressLocalX) / 0.18) * 0.45;
          const scaledDepth = cut.depth * vScale;
          const tipY = effTopY - scaledDepth;
          if (py > tipY - 0.03) {
            const mouthW = cut.mouthHalfWidth * Math.max(0.65, wobbleOpen) + 0.055;
            const dc = Math.abs(unwarpedWX - cutWX);
            if (dc < mouthW) {
              innerBlend = Math.max(innerBlend, smoothstep(mouthW, mouthW * 0.35, dc));
            }
          }
        }

        // Subtle subsurface depth warmth from bottom to top
        const heightShade = 0.88 + 0.16 * Math.min(1, relY);
        const r = (skinCol[0] * (1 - innerBlend) + innerCol[0] * innerBlend) * heightShade;
        const g = (skinCol[1] * (1 - innerBlend) + innerCol[1] * innerBlend) * heightShade;
        const b = (skinCol[2] * (1 - innerBlend) + innerCol[2] * innerBlend) * heightShade;

        outRgb[0] = Math.min(1, r);
        outRgb[1] = Math.min(1, g);
        outRgb[2] = Math.min(1, b);
      });
    }
  }

  // Deterministic Stroke & Multi-Entity Causal Chain Evaluator (shared by live 3D game & self-verification harness)
  class KonnyakuSimulationCore {
    constructor(initialStage) {
      this.stage = initialStage || 1;
      this.stageClearCount = 0;
      this.boardImpactCount = 0;
      this.basketFragments = [];
      this.katanaState = 'IDLE_AIM';
      this.lastOutcomeId = 'NONE';
      this.activeBodies = [];
      this.spawnStage(this.stage);
    }

    spawnStage(stageNum) {
      this.stage = ((stageNum - 1) % 3) + 1;
      const body = new KonnyakuFieldBody({ stageId: this.stage });
      this.activeBodies = [body];
      this.katanaState = 'IDLE_AIM';
      return body;
    }

    getPrimaryBody() {
      return this.activeBodies.length > 0 ? this.activeBodies[0] : null;
    }

    // Evaluate local surface-rupture velocity threshold based on stage, contact position, and existing carved grooves
    computeStrokeThresholds(body, worldX, lateralDrift) {
      const spec = body.spec;
      const halfW = body.width * 0.5;
      const hitOffsetNorm = (worldX - body.centerX) / Math.max(0.15, halfW);
      const absOff = Math.abs(hitOffsetNorm);
      const alignedGroove = body.findAlignedGroove(worldX, 0.01);
      const driftPenalty = Math.max(0, (Math.abs(lateralDrift || 0) - 0.12) * 2.4);

      const isEdgeZone = absOff >= 0.70 && absOff <= 0.98 && body.width >= spec.width * 0.44;
      const isShoulderPinpoint = absOff >= 0.30 && absOff <= 0.69;
      const isGlancingSlope = absOff > 0.42 && absOff < 0.70 && Math.abs(lateralDrift || 0) > 0.16;

      let ruptureSpeed;
      if (alignedGroove && (!spec.hasToughRind || alignedGroove.rindBroken)) {
        // Slotting blade back into an existing carved V-groove lowers rupture threshold dramatically!
        ruptureSpeed = 1.05;
      } else if (spec.hasToughRind) {
        // Stage 3 tough skin: pinpoint shoulder/corner concentration cracks rind much more easily than broad flat center slap
        ruptureSpeed = (isShoulderPinpoint ? spec.rindCrackSpeedPinpoint : spec.rindCrackSpeedBroad) + driftPenalty;
      } else if (isEdgeZone) {
        ruptureSpeed = spec.ruptureSpeedEdge + driftPenalty * 0.5;
      } else {
        // Thick center belly has strongest elastic rebound; slightly off-center slanted hit adds slip resistance
        const bellyFactor = 1.0 - 0.16 * Math.min(1, absOff);
        ruptureSpeed = spec.ruptureSpeedCore * bellyFactor + (absOff > 0.40 && absOff < 0.70 ? 0.32 : 0) + driftPenalty;
      }

      return {
        hitOffsetNorm: hitOffsetNorm,
        absOff: absOff,
        alignedGroove: alignedGroove,
        isEdgeZone: isEdgeZone,
        isShoulderPinpoint: isShoulderPinpoint,
        isGlancingSlope: isGlancingSlope,
        ruptureSpeed: ruptureSpeed
      };
    }

    /**
     * Evaluate a complete user drag stroke with concrete input parameters:
     * @param {number} worldX - Horizontal blade contact world X coordinate
     * @param {number} pressSpeed - Downward drag velocity in world units/sec
     * @param {number} strokeDepthRatio - Normalized downward drag reach (0..1.15 of body height)
     * @param {number} lateralDrift - Horizontal wobble during downward press
     */
    evaluateStroke(worldX, pressSpeed, strokeDepthRatio, lateralDrift) {
      const body = this.getPrimaryBody();
      if (!body) {
        return { outcomeId: 'NONE', stageAdvanced: false };
      }

      const info = this.computeStrokeThresholds(body, worldX, lateralDrift || 0);

      // 1. Air miss or glancing outer miss -> STATE_BOUNCE_FAIL (no auto-correction)
      if (info.absOff > 1.02 || strokeDepthRatio < 0.14) {
        this.katanaState = 'RECOIL_STUN';
        body.status = 'INTACT_REBOUND';
        body.triggerJiggle(0.8, info.hitOffsetNorm * 0.6);
        this.lastOutcomeId = 'STATE_BOUNCE_FAIL';
        return {
          outcomeId: 'STATE_BOUNCE_FAIL',
          reason: 'OUTSIDE_OR_SHALLOW',
          hitOffsetNorm: info.hitOffsetNorm,
          stageAdvanced: false
        };
      }

      // 2. Insufficient speed or glancing slip on intact surface/rind -> Elastic bounce-back failure (STATE_BOUNCE_FAIL)
      if (pressSpeed < info.ruptureSpeed || (info.isGlancingSlope && !info.alignedGroove)) {
        this.katanaState = 'RECOIL_STUN';
        body.status = 'INTACT_REBOUND';
        const indent = Math.min(body.height * 0.55, strokeDepthRatio * body.height * 0.65);
        body.applyLiveBladeIndentation(worldX, indent, lateralDrift || (info.hitOffsetNorm * 0.22));
        body.releaseBladeWithBounce(body.spec.stiffness * 0.72);
        this.lastOutcomeId = 'STATE_BOUNCE_FAIL';
        return {
          outcomeId: 'STATE_BOUNCE_FAIL',
          reason: body.spec.hasToughRind ? 'TOUGH_RIND_REPELLED' : 'ELASTIC_REBOUND',
          hitOffsetNorm: info.hitOffsetNorm,
          ruptureSpeedRequired: info.ruptureSpeed,
          stageAdvanced: false
        };
      }

      // 3. Surface tension (or Stage-3 tough rind) ruptured! Calculate penetration depth into the konnyaku
      const spec = body.spec;
      const priorDepth = info.alignedGroove ? info.alignedGroove.depth : 0;
      const hadFreshToughRind = spec.hasToughRind && (!info.alignedGroove || !info.alignedGroove.rindBroken);

      // Cracking an intact Stage-3 tough rind consumes impulse energy, encouraging the signature 2-step breakthrough
      const speedSurplus = Math.max(0.12, (pressSpeed - info.ruptureSpeed * 0.62) / spec.cleaveResistance);
      const rindEnergyCap = hadFreshToughRind ? Math.min(0.76, 0.36 + speedSurplus * 0.16) : 1.15;
      const effectiveGainRatio = Math.min(rindEnergyCap, strokeDepthRatio * Math.min(1.12, 0.52 + speedSurplus * 0.42));

      const newTotalDepth = priorDepth + effectiveGainRatio * (body.height - priorDepth * 0.32);
      const reachedRatio = newTotalDepth / body.height;

      // 3A. Partial penetration (< 0.90 of thickness) -> Carve / deepen persistent V-groove in scalar field!
      if (reachedRatio < 0.90) {
        const groove = body.recordOrDeepenGroove(worldX, newTotalDepth, true);
        body.status = 'GROOVE_CARVED';
        this.katanaState = 'GROOVE_RETRACT';
        body.applyLiveBladeIndentation(worldX, newTotalDepth * 0.42, 0);
        body.releaseBladeWithBounce(0.65);
        this.lastOutcomeId = 'STATE_GROOVE_CARVED';
        return {
          outcomeId: 'STATE_GROOVE_CARVED',
          hitOffsetNorm: info.hitOffsetNorm,
          grooveDepth: groove.depth,
          grooveDepthRatio: groove.depth / body.height,
          rindBroken: groove.rindBroken,
          cutsCount: body.cuts.length,
          stageAdvanced: false
        };
      }

      // 3B. Full bottom breakthrough (>= 0.90 of thickness): blade reaches Hinoki cutting board!
      this.boardImpactCount++;
      const halves = body.splitAtWorldX(worldX);
      const leftHalf = halves[0];
      const rightHalf = halves[1];

      // Determine whether this is an outer-edge shave (STATE_EDGE_SHAVE) vs core/completing bisect (STATE_CLEAN_BISECT_GOAL)
      const smallerHalf = leftHalf.width <= rightHalf.width ? leftHalf : rightHalf;
      const largerHalf = leftHalf.width <= rightHalf.width ? rightHalf : leftHalf;
      const minSubstantialCore = spec.width * 0.42;

      if (info.isEdgeZone && smallerHalf.width < spec.width * 0.34 && largerHalf.width >= minSubstantialCore) {
        // Edge shave: smaller piece accumulates into bamboo basket, larger piece remains on cutting board!
        largerHalf.status = 'SHAVED_REMAINING';
        smallerHalf.status = 'SHAVED_FRAGMENT';
        this.activeBodies = [largerHalf, smallerHalf];
        this.basketFragments.push({
          stageId: this.stage,
          width: smallerHalf.width,
          kind: 'SHAVED_SLICE'
        });
        this.katanaState = 'BOARD_FOLLOW_THROUGH';
        this.lastOutcomeId = 'STATE_EDGE_SHAVE';
        return {
          outcomeId: 'STATE_EDGE_SHAVE',
          hitOffsetNorm: info.hitOffsetNorm,
          remainingWidth: largerHalf.width,
          shavedWidth: smallerHalf.width,
          basketCount: this.basketFragments.length,
          stageAdvanced: false
        };
      }

      // Clean core bisect (or final completing cut of a shaved block)! Both halves wobble as independent implicit bodies & accumulate
      leftHalf.status = 'BISECTED_HALF_LEFT';
      rightHalf.status = 'BISECTED_HALF_RIGHT';
      this.activeBodies = [leftHalf, rightHalf];
      this.basketFragments.push(
        { stageId: this.stage, width: leftHalf.width, kind: 'BISECT_HALF_L' },
        { stageId: this.stage, width: rightHalf.width, kind: 'BISECT_HALF_R' }
      );
      this.katanaState = 'CLEAVE_VICTORY';
      this.stageClearCount++;
      this.lastOutcomeId = 'STATE_CLEAN_BISECT_GOAL';

      return {
        outcomeId: 'STATE_CLEAN_BISECT_GOAL',
        hitOffsetNorm: info.hitOffsetNorm,
        leftWidth: leftHalf.width,
        rightWidth: rightHalf.width,
        basketCount: this.basketFragments.length,
        boardImpactCount: this.boardImpactCount,
        stageAdvanced: true,
        nextStage: (this.stage % 3) + 1
      };
    }
  }

  // Self-contained deterministic verification assertion suite for the 4 anti-mock interactive rules
  function verifyInteractiveStates() {
    // 1. Failure state (slow off-center press on Stage 2 elastic konnyaku -> un-autocorrected bounce failure)
    const simFail = new KonnyakuSimulationCore(2);
    const bodyFail = simFail.getPrimaryBody();
    const xFail = bodyFail.centerX + 0.52 * (bodyFail.width * 0.5);
    const resFail = simFail.evaluateStroke(xFail, 0.85, 0.55, 0.05);

    // 2. Persistent groove carved state + 2-step causal chain on Stage 3 tough-rinded konnyaku
    const simChain = new KonnyakuSimulationCore(3);
    const bodyStage3 = simChain.getPrimaryBody();
    const xPinpoint = bodyStage3.centerX + 0.44 * (bodyStage3.width * 0.5);
    const resGroove = simChain.evaluateStroke(xPinpoint, 2.95, 0.58, 0.02);
    const grooveCountAfterStep1 = bodyStage3.cuts.length;
    const rindBrokenAfterStep1 = grooveCountAfterStep1 > 0 && bodyStage3.cuts[0].rindBroken;

    // 3. Edge shave partial cut + fragment accumulation on Stage 1
    const simShave = new KonnyakuSimulationCore(1);
    const bodyStage1 = simShave.getPrimaryBody();
    const xEdge = bodyStage1.centerX + 0.84 * (bodyStage1.width * 0.5);
    const resShave = simShave.evaluateStroke(xEdge, 2.65, 0.96, 0.01);

    // 4. Goal clean bisect state: both direct Stage 1 core cleave AND Stage 3 Step-2 groove breakthrough!
    const simBisect = new KonnyakuSimulationCore(1);
    const resBisect = simBisect.evaluateStroke(0.02, 4.20, 1.00, 0.0);
    const resStage3Step2 = simChain.evaluateStroke(xPinpoint, 3.35, 1.00, 0.01);

    const passed = (
      resFail.outcomeId === 'STATE_BOUNCE_FAIL' &&
      bodyFail.cuts.length === 0 &&
      simFail.basketFragments.length === 0 &&
      simFail.katanaState === 'RECOIL_STUN' &&

      resGroove.outcomeId === 'STATE_GROOVE_CARVED' &&
      grooveCountAfterStep1 === 1 &&
      rindBrokenAfterStep1 === true &&

      resShave.outcomeId === 'STATE_EDGE_SHAVE' &&
      simShave.basketFragments.length === 1 &&
      simShave.activeBodies[0].status === 'SHAVED_REMAINING' &&

      resBisect.outcomeId === 'STATE_CLEAN_BISECT_GOAL' &&
      simBisect.activeBodies.length === 2 &&
      simBisect.basketFragments.length === 2 &&

      resStage3Step2.outcomeId === 'STATE_CLEAN_BISECT_GOAL' &&
      simChain.activeBodies.length === 2 &&
      simChain.boardImpactCount === 1
    );

    if (!passed) {
      throw new Error('Interactive state verification failed: ' + JSON.stringify({
        resFail: resFail,
        resGroove: resGroove,
        resShave: resShave,
        resBisect: resBisect,
        resStage3Step2: resStage3Step2
      }));
    }

    return {
      passed: true,
      gridResolution: [50, 34, 50],
      cases: [
        {
          input: { stage: 2, hitOffsetNorm: 0.52, pressSpeed: 0.85, strokeDepthRatio: 0.55 },
          condition: 'pressSpeed < info.ruptureSpeed',
          terminalStateId: resFail.outcomeId,
          structuralChange: 'katanaState=RECOIL_STUN, cuts.length=0, basketFragments.length=0, body rebounds intact'
        },
        {
          input: { stage: 3, hitOffsetNorm: 0.44, pressSpeed: 2.95, strokeDepthRatio: 0.58 },
          condition: 'pressSpeed >= info.ruptureSpeed && reachedRatio < 0.90',
          terminalStateId: resGroove.outcomeId,
          structuralChange: 'cuts.length=1 (rindBroken=true), Marching Cubes V-groove carved exposing inner vermilion layer'
        },
        {
          input: { stage: 1, hitOffsetNorm: 0.84, pressSpeed: 2.65, strokeDepthRatio: 0.96 },
          condition: 'isEdgeZone && pressSpeed >= info.ruptureSpeed && reachedRatio >= 0.90',
          terminalStateId: resShave.outcomeId,
          structuralChange: 'Scalar field splits into shaved slice (+1 basketFragment) and narrowed SHAVED_REMAINING block on board'
        },
        {
          input: { stage: 1, hitOffsetNorm: 0.03, pressSpeed: 4.20, strokeDepthRatio: 1.00 },
          condition: '!isEdgeZone && pressSpeed >= info.ruptureSpeed && reachedRatio >= 0.90',
          terminalStateId: resBisect.outcomeId,
          structuralChange: 'Scalar field separates into 2 independent wobbling half-bodies (+2 basketFragments) & advances stage'
        }
      ],
      twoStepCausalChain: {
        step1Outcome: resGroove.outcomeId,
        rindBroken: rindBrokenAfterStep1,
        step2Outcome: resStage3Step2.outcomeId
      }
    };
  }

  global.KonnyakuField = {
    BOARD_TOP_Y: BOARD_TOP_Y,
    ISO_LEVEL: ISO_LEVEL,
    STAGE_SPECS: STAGE_SPECS,
    KonnyakuFieldBody: KonnyakuFieldBody,
    KonnyakuSimulationCore: KonnyakuSimulationCore,
    verifyInteractiveStates: verifyInteractiveStates
  };
})(window);
