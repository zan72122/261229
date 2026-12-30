/**
 * js/verlet_cloth.js
 * Verlet Integration Particle & Distance-Constraint Physics Module (v3)
 *
 * Implements:
 * 1. VerletCloth: 2D particle lattice (>= 12x12 particles per sheet) with structural,
 *    shear, and bend distance constraints solved >= 4 iterations per frame,
 *    plus natural rod-gathered drape pleats (`pleatAmp`) and local support dome colliders
 *    so tapestries, giant beard locks, and breadbasket linen napkins drape naturally without floating.
 * 2. VerletBubble: Soft-body closed membrane particle system using Verlet particle integration
 *    + surface distance & internal radial pressure constraints (>= 4 iterations per frame)
 *    with a pinched nostril neck and diagonal outward teardrop profile (`dir = normalize(0.56, 0.34, 0.75)`)
 *    and ±22% breathing pulsation so the Giant's snot-bubble (鼻ちょうちん) inflates organically from the
 *    nostril without obscuring his sleeping eyes or facial expression.
 */
(function (global) {
  'use strict';

  class VerletCloth {
    /**
     * @param {Object} opts
     * @param {number} opts.cols - particle columns (minimum 12 enforced)
     * @param {number} opts.rows - particle rows (minimum 12 enforced)
     * @param {number} opts.width - cloth width in world units
     * @param {number} opts.height - cloth height in world units
     * @param {number} [opts.iterations=4] - constraint relaxation passes per frame (>= 4)
     * @param {number} [opts.damping=0.972] - velocity retention factor
     * @param {number} [opts.pleatAmp=0.045] - natural top-rod pleat wave amplitude
     * @param {number} [opts.pleatFreq=5.0] - number of half-waves across cloth width
     * @param {Object} [opts.localSupportSphere] - optional {x, y, z, r, scaleY} local support collider
     * @param {number} [opts.floorY] - optional local floor clamp height
     * @param {THREE.Vector3} [opts.gravity] - local gravity vector
     * @param {Function} [opts.pinPredicate] - (col, row, u, v) => boolean
     * @param {Function} [opts.shapeOffsetFn] - optional initial/pin shaping (col, row, u, v, w, h) => {x,y,z}
     * @param {THREE.Material} opts.material - procedural map/bumpMap/roughnessMap material
     */
    constructor(opts) {
      this.cols = Math.max(12, opts.cols || 12);
      this.rows = Math.max(12, opts.rows || 14);
      this.width = opts.width || 2.0;
      this.height = opts.height || 2.4;
      this.iterations = Math.max(4, opts.iterations || 4);
      this.damping = opts.damping !== undefined ? opts.damping : 0.972;
      this.gravity = opts.gravity ? opts.gravity.clone() : new THREE.Vector3(0, -5.8, 0);
      this.wind = new THREE.Vector3(0, 0, 0);
      this.pleatAmp = opts.pleatAmp !== undefined ? opts.pleatAmp : 0.045;
      this.pleatFreq = opts.pleatFreq !== undefined ? opts.pleatFreq : 5.0;
      this.localSupportSphere = opts.localSupportSphere || null;
      this.floorY = opts.floorY !== undefined ? opts.floorY : null;

      const cols = this.cols;
      const rows = this.rows;
      const count = cols * rows;

      const restPos = new Float32Array(count * 3);
      this.pos = new Float32Array(count * 3);
      this.prev = new Float32Array(count * 3);
      this.pinPos = new Float32Array(count * 3);
      this.pinned = new Uint8Array(count);

      const pinPred = opts.pinPredicate || ((c, r) => r === 0);
      const shapeFn = opts.shapeOffsetFn || null;
      const hasPleat = this.pleatAmp > 0;

      for (let r = 0; r < rows; r++) {
        const v = r / (rows - 1);
        for (let c = 0; c < cols; c++) {
          const u = c / (cols - 1);
          const idx = r * cols + c;
          const i3 = idx * 3;

          if (shapeFn) {
            const shaped = shapeFn(c, r, u, v, this.width, this.height);
            restPos[i3] = shaped.x;
            restPos[i3 + 1] = shaped.y;
            restPos[i3 + 2] = shaped.z;

            const pZ = hasPleat ? Math.sin(u * Math.PI * this.pleatFreq) * this.pleatAmp * (0.5 + 0.5 * v) : 0;
            const pX = (hasPleat && r === 0) ? shaped.x * 0.96 : shaped.x;
            this.pos[i3] = this.prev[i3] = this.pinPos[i3] = pX;
            this.pos[i3 + 1] = this.prev[i3 + 1] = this.pinPos[i3 + 1] = shaped.y;
            this.pos[i3 + 2] = this.prev[i3 + 2] = this.pinPos[i3 + 2] = shaped.z + pZ;
          } else {
            const nomX = (u - 0.5) * this.width;
            const nomY = -v * this.height;
            restPos[i3] = nomX;
            restPos[i3 + 1] = nomY;
            restPos[i3 + 2] = 0;

            const gather = hasPleat ? (0.96 - 0.015 * (1 - v)) : 1.0;
            const pleatZ = hasPleat
              ? Math.sin(u * Math.PI * this.pleatFreq) * this.pleatAmp * (1.0 + v * 0.35)
              : Math.sin(u * Math.PI) * 0.04;
            this.pos[i3] = this.prev[i3] = this.pinPos[i3] = nomX * gather;
            this.pos[i3 + 1] = this.prev[i3 + 1] = this.pinPos[i3 + 1] = nomY;
            this.pos[i3 + 2] = this.prev[i3 + 2] = this.pinPos[i3 + 2] = pleatZ;
          }
          this.pinned[idx] = pinPred(c, r, u, v) ? 1 : 0;
        }
      }

      this.constraints = [];
      const addConstraint = (iA, iB, stiffness) => {
        const a3 = iA * 3;
        const b3 = iB * 3;
        const dx = restPos[b3] - restPos[a3];
        const dy = restPos[b3 + 1] - restPos[a3 + 1];
        const dz = restPos[b3 + 2] - restPos[a3 + 2];
        const rest = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (rest > 1e-6) {
          this.constraints.push({ a: iA, b: iB, rest, stiffness });
        }
      };

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          if (c + 1 < cols) addConstraint(idx, idx + 1, 1.0);
          if (r + 1 < rows) addConstraint(idx, idx + cols, 1.0);
          if (c + 1 < cols && r + 1 < rows) {
            addConstraint(idx, idx + cols + 1, 0.72);
            addConstraint(idx + 1, idx + cols, 0.72);
          }
          if (c + 2 < cols) addConstraint(idx, idx + 2, 0.36);
          if (r + 2 < rows) addConstraint(idx, idx + cols * 2, 0.42);
        }
      }

      const geom = new THREE.BufferGeometry();
      const uvs = new Float32Array(count * 2);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          uvs[idx * 2] = c / (cols - 1);
          uvs[idx * 2 + 1] = 1 - r / (rows - 1);
        }
      }
      const indices = [];
      for (let r = 0; r < rows - 1; r++) {
        for (let c = 0; c < cols - 1; c++) {
          const a = r * cols + c;
          const b = a + 1;
          const d = a + cols;
          const e = d + 1;
          indices.push(a, d, b);
          indices.push(b, d, e);
        }
      }

      this.posAttr = new THREE.BufferAttribute(this.pos, 3);
      this.posAttr.setUsage(THREE.DynamicDrawUsage);
      geom.setAttribute('position', this.posAttr);
      geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geom.setIndex(indices);

      this.geometry = geom;
      this.mesh = new THREE.Mesh(geom, opts.material);
      this.mesh.castShadow = true;
      this.mesh.receiveShadow = true;

      this._invMatrix = new THREE.Matrix4();
      this._localSphere = new THREE.Vector3();

      for (let s = 0; s < 8; s++) {
        this._relaxConstraints(false, 0);
      }
      this.prev.set(this.pos);
      this.posAttr.needsUpdate = true;
      geom.computeVertexNormals();
    }

    _relaxConstraints(hasCollider, localRadius) {
      const count = this.cols * this.rows;
      const constraints = this.constraints;
      const cLen = constraints.length;
      const sup = this.localSupportSphere;
      const fY = this.floorY;

      for (let iter = 0; iter < this.iterations; iter++) {
        for (let k = 0; k < cLen; k++) {
          const c = constraints[k];
          const a3 = c.a * 3;
          const b3 = c.b * 3;
          const dx = this.pos[b3] - this.pos[a3];
          const dy = this.pos[b3 + 1] - this.pos[a3 + 1];
          const dz = this.pos[b3 + 2] - this.pos[a3 + 2];
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
          const diff = ((dist - c.rest) / dist) * 0.5 * c.stiffness;

          const pinA = this.pinned[c.a];
          const pinB = this.pinned[c.b];
          if (!pinA && !pinB) {
            this.pos[a3] += dx * diff;
            this.pos[a3 + 1] += dy * diff;
            this.pos[a3 + 2] += dz * diff;
            this.pos[b3] -= dx * diff;
            this.pos[b3 + 1] -= dy * diff;
            this.pos[b3 + 2] -= dz * diff;
          } else if (!pinA) {
            this.pos[a3] += dx * diff * 2;
            this.pos[a3 + 1] += dy * diff * 2;
            this.pos[a3 + 2] += dz * diff * 2;
          } else if (!pinB) {
            this.pos[b3] -= dx * diff * 2;
            this.pos[b3 + 1] -= dy * diff * 2;
            this.pos[b3 + 2] -= dz * diff * 2;
          }
        }

        if (sup) {
          const rSq = sup.r * sup.r;
          for (let i = 0; i < count; i++) {
            if (this.pinned[i]) continue;
            const i3 = i * 3;
            const dx = this.pos[i3] - sup.x;
            const dy = (this.pos[i3 + 1] - sup.y) * (sup.scaleY || 1.0);
            const dz = this.pos[i3 + 2] - sup.z;
            const dSq = dx * dx + dy * dy + dz * dz;
            if (dSq < rSq && dSq > 1e-8) {
              const d = Math.sqrt(dSq);
              const push = (sup.r - d) / d;
              this.pos[i3] += dx * push;
              this.pos[i3 + 1] += (dy / (sup.scaleY || 1.0)) * push;
              this.pos[i3 + 2] += dz * push;
            }
          }
        }

        if (fY !== null) {
          for (let i = 0; i < count; i++) {
            if (this.pinned[i]) continue;
            const i3 = i * 3;
            if (this.pos[i3 + 1] < fY) this.pos[i3 + 1] = fY;
          }
        }

        if (hasCollider) {
          const cx = this._localSphere.x;
          const cy = this._localSphere.y;
          const cz = this._localSphere.z;
          for (let i = 0; i < count; i++) {
            if (this.pinned[i]) continue;
            const i3 = i * 3;
            const dx = this.pos[i3] - cx;
            const dy = this.pos[i3 + 1] - cy;
            const dz = this.pos[i3 + 2] - cz;
            const dSq = dx * dx + dy * dy + dz * dz;
            if (dSq < localRadius * localRadius && dSq > 1e-8) {
              const d = Math.sqrt(dSq);
              const push = (localRadius - d) / d;
              this.pos[i3] += dx * push;
              this.pos[i3 + 1] += dy * push;
              this.pos[i3 + 2] += dz * push;
            }
          }
        }
      }
    }

    applyImpulse(ix, iy, iz) {
      const count = this.cols * this.rows;
      for (let i = 0; i < count; i++) {
        if (this.pinned[i]) continue;
        const i3 = i * 3;
        const rowFactor = Math.floor(i / this.cols) / (this.rows - 1);
        this.prev[i3] -= ix * (0.4 + 0.6 * rowFactor);
        this.prev[i3 + 1] -= iy * (0.4 + 0.6 * rowFactor);
        this.prev[i3 + 2] -= iz * (0.4 + 0.6 * rowFactor);
      }
    }

    update(dt, time, localWind, worldColliderCenter, worldColliderRadius) {
      const stepDt = Math.min(Math.max(dt, 0.004), 0.028);
      const dtSq = stepDt * stepDt;
      const count = this.cols * this.rows;
      const wx = localWind ? localWind.x : this.wind.x;
      const wy = localWind ? localWind.y : this.wind.y;
      const wz = localWind ? localWind.z : this.wind.z;

      const gx = this.gravity.x;
      const gy = this.gravity.y;
      const gz = this.gravity.z;

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        if (this.pinned[i]) {
          this.pos[i3] = this.pinPos[i3];
          this.pos[i3 + 1] = this.pinPos[i3 + 1];
          this.pos[i3 + 2] = this.pinPos[i3 + 2];
          continue;
        }
        const px = this.pos[i3];
        const py = this.pos[i3 + 1];
        const pz = this.pos[i3 + 2];

        const vx = (px - this.prev[i3]) * this.damping;
        const vy = (py - this.prev[i3 + 1]) * this.damping;
        const vz = (pz - this.prev[i3 + 2]) * this.damping;

        const flutter = Math.sin(time * 2.5 + px * 2.2 + py * 1.8) * 0.28;

        this.prev[i3] = px;
        this.prev[i3 + 1] = py;
        this.prev[i3 + 2] = pz;

        this.pos[i3] = px + vx + (gx + wx + flutter * 0.25) * dtSq;
        this.pos[i3 + 1] = py + vy + (gy + wy) * dtSq;
        this.pos[i3 + 2] = pz + vz + (gz + wz + flutter) * dtSq;
      }

      let hasCollider = false;
      let localRadius = 0;
      if (worldColliderCenter && worldColliderRadius > 0.01) {
        this.mesh.updateMatrixWorld();
        this._invMatrix.copy(this.mesh.matrixWorld).invert();
        this._localSphere.copy(worldColliderCenter).applyMatrix4(this._invMatrix);
        const sx = this.mesh.scale.x || 1;
        localRadius = worldColliderRadius / Math.abs(sx);
        hasCollider = true;
      }

      this._relaxConstraints(hasCollider, localRadius);

      this.posAttr.needsUpdate = true;
      this.geometry.computeVertexNormals();
    }
  }

  /**
   * VerletBubble (v3 Teardrop Membrane)
   * Soft-body snot-bubble (鼻ちょうちん) driven by Verlet particle integration +
   * surface tension distance constraints + internal radial pressure constraints.
   * Pinched at its nostril neck (0, 0, 0) and inflating diagonally outward along
   * dir = normalize(0.56, 0.34, 0.75) so the Giant's closed eyes and facial expression stay clear.
   */
  class VerletBubble {
    constructor(opts) {
      this.lonSegs = 28;
      this.latSegs = 20;
      this.iterations = Math.max(4, (opts && opts.iterations) || 4);
      this.damping = 0.942;
      this.baseRadius = (opts && opts.baseRadius) || 0.46;
      this.currentScale = 1.0;
      this.targetScale = 1.0;
      this.wobbleAmp = 0.0;

      // Primary inflation axis: right-front-upward out of the right nostril
      this.inflateDir = new THREE.Vector3(0.56, 0.34, 0.75).normalize();
      const refUp = new THREE.Vector3(0, 1, 0);
      this.uAxis = new THREE.Vector3().crossVectors(refUp, this.inflateDir).normalize();
      this.vAxis = new THREE.Vector3().crossVectors(this.inflateDir, this.uAxis).normalize();

      const lon = this.lonSegs;
      const lat = this.latSegs;
      const ringCount = lat - 1;
      const surfaceCount = 2 + ringCount * lon;
      this.coreIdx = surfaceCount;
      const totalParticles = surfaceCount + 1;
      this.particleCount = totalParticles;

      this.pos = new Float32Array(totalParticles * 3);
      this.prev = new Float32Array(totalParticles * 3);
      this.pinned = new Uint8Array(totalParticles);

      const R = this.baseRadius;
      const dir = this.inflateDir;
      const uAx = this.uAxis;
      const vAx = this.vAxis;

      // Particle 0: pinned right at the nostril opening (0, 0, 0)
      this.pinned[0] = 1;
      this.pos[0] = this.prev[0] = 0;
      this.pos[1] = this.prev[1] = 0;
      this.pos[2] = this.prev[2] = 0;

      // Teardrop profile along s ∈ (0, 1): narrow pinched 20% neck -> plump bulb centered ~1.15*R -> smooth spherical tip
      const evalTeardropRing = (s) => {
        const neckProfile = Math.pow(Math.sin(s * Math.PI * 0.5), 0.72);
        const radial = R * 1.02 * Math.sin(s * Math.PI) * neckProfile;
        const axial = R * (0.24 * Math.sin(s * Math.PI * 0.5) + 0.96 * (1.0 - Math.cos(s * Math.PI)));
        return { axial, radial };
      };

      let pIdx = 1;
      for (let r = 1; r < lat; r++) {
        const s = r / lat;
        const { axial, radial } = evalTeardropRing(s);
        for (let c = 0; c < lon; c++) {
          const phi = (c / lon) * Math.PI * 2;
          const cosP = Math.cos(phi);
          const sinP = Math.sin(phi);
          const px = dir.x * axial + (uAx.x * cosP + vAx.x * sinP) * radial;
          const py = dir.y * axial + (uAx.y * cosP + vAx.y * sinP) * radial;
          const pz = dir.z * axial + (uAx.z * cosP + vAx.z * sinP) * radial;
          const i3 = pIdx * 3;
          this.pos[i3] = this.prev[i3] = px;
          this.pos[i3 + 1] = this.prev[i3 + 1] = py;
          this.pos[i3 + 2] = this.prev[i3 + 2] = pz;
          pIdx++;
        }
      }

      // Tip pole (s = 1.0)
      const topPoleIdx = pIdx;
      const tipAxial = R * (0.24 + 0.96 * 2.0);
      this.pos[topPoleIdx * 3] = this.prev[topPoleIdx * 3] = dir.x * tipAxial;
      this.pos[topPoleIdx * 3 + 1] = this.prev[topPoleIdx * 3 + 1] = dir.y * tipAxial;
      this.pos[topPoleIdx * 3 + 2] = this.prev[topPoleIdx * 3 + 2] = dir.z * tipAxial;

      // Internal pressure core at dir * (R * 1.15)
      const c3 = this.coreIdx * 3;
      const coreAxial = R * 1.15;
      this.pos[c3] = this.prev[c3] = dir.x * coreAxial;
      this.pos[c3 + 1] = this.prev[c3 + 1] = dir.y * coreAxial;
      this.pos[c3 + 2] = this.prev[c3 + 2] = dir.z * coreAxial;

      this.constraints = [];
      const addEdge = (a, b, stiffness) => {
        const a3 = a * 3;
        const b3 = b * 3;
        const dx = this.pos[b3] - this.pos[a3];
        const dy = this.pos[b3 + 1] - this.pos[a3 + 1];
        const dz = this.pos[b3 + 2] - this.pos[a3 + 2];
        const rest = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (rest > 1e-6) {
          this.constraints.push({ a, b, unitRest: rest, stiffness });
        }
      };

      const ringIdx = (r, c) => 1 + (r - 1) * lon + ((c + lon) % lon);

      for (let c = 0; c < lon; c++) {
        addEdge(0, ringIdx(1, c), 0.96);
        addEdge(0, ringIdx(2, c), 0.82); // extra neck structural collar keeps teardrop neck graceful
        addEdge(topPoleIdx, ringIdx(lat - 1, c), 0.95);
      }
      for (let r = 1; r < lat; r++) {
        for (let c = 0; c < lon; c++) {
          const cur = ringIdx(r, c);
          addEdge(cur, ringIdx(r, c + 1), 0.92);
          if (r + 1 < lat) {
            addEdge(cur, ringIdx(r + 1, c), 0.92);
            addEdge(cur, ringIdx(r + 1, c + 1), 0.56);
          }
          addEdge(this.coreIdx, cur, 0.72);
        }
      }
      addEdge(0, this.coreIdx, 0.90);
      addEdge(topPoleIdx, this.coreIdx, 0.88);

      const vCols = lon + 1;
      const vRows = lat + 1;
      const vertCount = vCols * vRows;
      this.vertToParticle = new Uint16Array(vertCount);
      const renderPos = new Float32Array(vertCount * 3);
      const uvs = new Float32Array(vertCount * 2);

      for (let r = 0; r <= lat; r++) {
        for (let c = 0; c <= lon; c++) {
          const vIdx = r * vCols + c;
          let pMap = 0;
          if (r === 0) pMap = 0;
          else if (r === lat) pMap = topPoleIdx;
          else pMap = ringIdx(r, c % lon);

          this.vertToParticle[vIdx] = pMap;
          renderPos[vIdx * 3] = this.pos[pMap * 3];
          renderPos[vIdx * 3 + 1] = this.pos[pMap * 3 + 1];
          renderPos[vIdx * 3 + 2] = this.pos[pMap * 3 + 2];
          uvs[vIdx * 2] = c / lon;
          uvs[vIdx * 2 + 1] = r / lat;
        }
      }

      const indices = [];
      for (let r = 0; r < lat; r++) {
        for (let c = 0; c < lon; c++) {
          const a = r * vCols + c;
          const b = a + 1;
          const d = a + vCols;
          const e = d + 1;
          indices.push(a, b, d);
          indices.push(b, e, d);
        }
      }

      const geom = new THREE.BufferGeometry();
      this.renderPos = renderPos;
      this.posAttr = new THREE.BufferAttribute(renderPos, 3);
      this.posAttr.setUsage(THREE.DynamicDrawUsage);
      geom.setAttribute('position', this.posAttr);
      geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geom.setIndex(indices);
      geom.computeVertexNormals();

      this.geometry = geom;
      this.mesh = new THREE.Mesh(geom, opts.material);
      this.mesh.castShadow = false;
      this.mesh.receiveShadow = false;
      this.mesh.renderOrder = 3;
    }

    exciteWobble(amount) {
      this.wobbleAmp = Math.min(1.4, this.wobbleAmp + amount);
      for (let i = 1; i < this.particleCount; i++) {
        const i3 = i * 3;
        const phase = i * 1.7;
        this.prev[i3] -= Math.sin(phase) * 0.022 * amount;
        this.prev[i3 + 1] -= Math.cos(phase * 0.8) * 0.018 * amount;
        this.prev[i3 + 2] -= Math.cos(phase * 1.3) * 0.022 * amount;
      }
    }

    update(dt, time, tierScale, breathPhase) {
      const stepDt = Math.min(Math.max(dt, 0.004), 0.028);
      const dtSq = stepDt * stepDt;

      // Expressive ±22% breathing pulsation
      this.targetScale = Math.max(0.16, tierScale * (1.0 + breathPhase * 0.22));
      this.currentScale += (this.targetScale - this.currentScale) * Math.min(1, stepDt * 6.5);
      this.wobbleAmp *= Math.pow(0.18, stepDt);

      const scale = this.currentScale;
      const dir = this.inflateDir;
      const uAx = this.uAxis;
      const vAx = this.vAxis;

      const buoyMag = 2.2 + breathPhase * 1.6;
      const swayU = Math.sin(time * 1.6) * 0.42 + Math.sin(time * 13.0) * this.wobbleAmp * 2.6;
      const swayV = Math.cos(time * 1.35) * 0.36 + Math.cos(time * 11.5) * this.wobbleAmp * 2.6;

      const ax = dir.x * buoyMag + uAx.x * swayU + vAx.x * swayV;
      const ay = dir.y * buoyMag + uAx.y * swayU + vAx.y * swayV;
      const az = dir.z * buoyMag + uAx.z * swayU + vAx.z * swayV;

      for (let i = 0; i < this.particleCount; i++) {
        const i3 = i * 3;
        if (this.pinned[i]) {
          this.pos[i3] = this.prev[i3] = 0;
          this.pos[i3 + 1] = this.prev[i3 + 1] = 0;
          this.pos[i3 + 2] = this.prev[i3 + 2] = 0;
          continue;
        }
        const px = this.pos[i3];
        const py = this.pos[i3 + 1];
        const pz = this.pos[i3 + 2];

        const vx = (px - this.prev[i3]) * this.damping;
        const vy = (py - this.prev[i3 + 1]) * this.damping;
        const vz = (pz - this.prev[i3 + 2]) * this.damping;

        this.prev[i3] = px;
        this.prev[i3 + 1] = py;
        this.prev[i3 + 2] = pz;

        this.pos[i3] = px + vx + ax * dtSq;
        this.pos[i3 + 1] = py + vy + ay * dtSq;
        this.pos[i3 + 2] = pz + vz + az * dtSq;
      }

      const constraints = this.constraints;
      const cLen = constraints.length;
      for (let iter = 0; iter < this.iterations; iter++) {
        for (let k = 0; k < cLen; k++) {
          const c = constraints[k];
          const a3 = c.a * 3;
          const b3 = c.b * 3;
          const rest = c.unitRest * scale;
          const dx = this.pos[b3] - this.pos[a3];
          const dy = this.pos[b3 + 1] - this.pos[a3 + 1];
          const dz = this.pos[b3 + 2] - this.pos[a3 + 2];
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
          const diff = ((dist - rest) / dist) * 0.5 * c.stiffness;

          const pinA = this.pinned[c.a];
          const pinB = this.pinned[c.b];
          if (!pinA && !pinB) {
            this.pos[a3] += dx * diff;
            this.pos[a3 + 1] += dy * diff;
            this.pos[a3 + 2] += dz * diff;
            this.pos[b3] -= dx * diff;
            this.pos[b3 + 1] -= dy * diff;
            this.pos[b3 + 2] -= dz * diff;
          } else if (!pinA) {
            this.pos[a3] += dx * diff * 2;
            this.pos[a3 + 1] += dy * diff * 2;
            this.pos[a3 + 2] += dz * diff * 2;
          } else if (!pinB) {
            this.pos[b3] -= dx * diff * 2;
            this.pos[b3 + 1] -= dy * diff * 2;
            this.pos[b3 + 2] -= dz * diff * 2;
          }
        }
      }

      const vCount = this.vertToParticle.length;
      for (let v = 0; v < vCount; v++) {
        const p = this.vertToParticle[v] * 3;
        const v3 = v * 3;
        this.renderPos[v3] = this.pos[p];
        this.renderPos[v3 + 1] = this.pos[p + 1];
        this.renderPos[v3 + 2] = this.pos[p + 2];
      }
      this.posAttr.needsUpdate = true;
      this.geometry.computeVertexNormals();
    }
  }

  global.VerletPhysics = {
    VerletCloth,
    VerletBubble
  };
})(window);
