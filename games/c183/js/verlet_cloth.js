/**
 * js/verlet_cloth.js
 * Verlet Integration Particle & Distance-Constraint Physics Module
 *
 * Implements:
 * 1. VerletCloth: 2D particle lattice (>= 12x12 particles per sheet) with structural,
 *    shear, and bend distance constraints solved >= 4 iterations per frame.
 *    Used for: Giant's flowing beard, Castle royal tapestry banner, and Hiding-spot cloth drapes.
 * 2. VerletBubble: Soft-body closed membrane particle system using the exact same
 *    Verlet particle integration + surface distance & radial pressure constraints
 *    (>= 4 iterations per frame) to drive the Giant's snot-bubble (鼻ちょうちん)
 *    inflation across 5 sleep tiers, breath oscillation, sound-wave wobble, and pop burst.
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
     * @param {number} [opts.iterations=4] - constraint relaxation passes per frame (>= 3)
     * @param {number} [opts.damping=0.972] - velocity retention factor
     * @param {THREE.Vector3} [opts.gravity] - local gravity vector
     * @param {Function} [opts.pinPredicate] - (col, row) => boolean
     * @param {Function} [opts.shapeOffsetFn] - optional initial/pin shaping (col, row, u, v) => {x,y,z}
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

      const cols = this.cols;
      const rows = this.rows;
      const count = cols * rows;

      this.pos = new Float32Array(count * 3);
      this.prev = new Float32Array(count * 3);
      this.pinPos = new Float32Array(count * 3);
      this.pinned = new Uint8Array(count);

      const pinPred = opts.pinPredicate || ((c, r) => r === 0);
      const shapeFn = opts.shapeOffsetFn || null;

      for (let r = 0; r < rows; r++) {
        const v = r / (rows - 1);
        for (let c = 0; c < cols; c++) {
          const u = c / (cols - 1);
          const idx = r * cols + c;
          let x = (u - 0.5) * this.width;
          let y = -v * this.height;
          let z = Math.sin(u * Math.PI) * 0.06;
          if (shapeFn) {
            const shaped = shapeFn(c, r, u, v, this.width, this.height);
            x = shaped.x;
            y = shaped.y;
            z = shaped.z;
          }
          const i3 = idx * 3;
          this.pos[i3] = this.prev[i3] = this.pinPos[i3] = x;
          this.pos[i3 + 1] = this.prev[i3 + 1] = this.pinPos[i3 + 1] = y;
          this.pos[i3 + 2] = this.prev[i3 + 2] = this.pinPos[i3 + 2] = z;
          this.pinned[idx] = pinPred(c, r) ? 1 : 0;
        }
      }

      // Build structural, shear, and bend distance constraints
      this.constraints = [];
      const addConstraint = (iA, iB, stiffness) => {
        const a3 = iA * 3;
        const b3 = iB * 3;
        const dx = this.pos[b3] - this.pos[a3];
        const dy = this.pos[b3 + 1] - this.pos[a3 + 1];
        const dz = this.pos[b3 + 2] - this.pos[a3 + 2];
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
          if (c + 2 < cols) addConstraint(idx, idx + 2, 0.45);
          if (r + 2 < rows) addConstraint(idx, idx + cols * 2, 0.45);
        }
      }

      // Build indexed BufferGeometry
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
      geom.computeVertexNormals();

      this.geometry = geom;
      this.mesh = new THREE.Mesh(geom, opts.material);
      this.mesh.castShadow = true;
      this.mesh.receiveShadow = true;

      this._invMatrix = new THREE.Matrix4();
      this._localSphere = new THREE.Vector3();
    }

    /**
     * Apply a transient impulse wave across unpinned cloth particles (in local space)
     */
    applyImpulse(ix, iy, iz) {
      const count = this.cols * this.rows;
      for (let i = 0; i < count; i++) {
        if (this.pinned[i]) continue;
        const i3 = i * 3;
        const rowFactor = Math.floor(i / this.cols) / (this.rows - 1);
        this.prev[i3] -= ix * rowFactor;
        this.prev[i3 + 1] -= iy * rowFactor;
        this.prev[i3 + 2] -= iz * rowFactor;
      }
    }

    /**
     * Step Verlet integration + >= 4 constraint relaxation passes + optional sphere collider
     * @param {number} dt - frame delta seconds
     * @param {number} time - total elapsed time
     * @param {THREE.Vector3} [localWind] - wind acceleration in local mesh space
     * @param {THREE.Vector3} [worldColliderCenter] - optional mouse/belly sphere center in world space
     * @param {number} [worldColliderRadius=0] - sphere collider radius in world units
     */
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

      // 1. Verlet position integration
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

        // Subtle spatial turbulence so cloth ripples organically
        const flutter = Math.sin(time * 2.7 + px * 2.3 + py * 1.9) * 0.35;

        this.prev[i3] = px;
        this.prev[i3 + 1] = py;
        this.prev[i3 + 2] = pz;

        this.pos[i3] = px + vx + (gx + wx + flutter * 0.25) * dtSq;
        this.pos[i3 + 1] = py + vy + (gy + wy) * dtSq;
        this.pos[i3 + 2] = pz + vz + (gz + wz + flutter) * dtSq;
      }

      // Prepare optional world-to-local sphere collider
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

      // 2. Iterative distance constraint relaxation (>= 4 passes/frame)
      const constraints = this.constraints;
      const cLen = constraints.length;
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

      this.posAttr.needsUpdate = true;
      this.geometry.computeVertexNormals();
    }
  }

  /**
   * VerletBubble
   * Soft-body snot-bubble (鼻ちょうちん) driven by Verlet particle integration +
   * surface tension distance constraints + internal radial pressure constraints.
   * Anchored at its bottom pole (0, 0, 0) to the Giant's nostril.
   */
  class VerletBubble {
    constructor(opts) {
      this.lonSegs = 22;
      this.latSegs = 14;
      this.iterations = Math.max(4, (opts && opts.iterations) || 4);
      this.damping = 0.945;
      this.baseRadius = (opts && opts.baseRadius) || 0.95;
      this.currentScale = 1.0;
      this.targetScale = 1.0;
      this.wobbleAmp = 0.0;

      // Build welded particle set: particle 0 = bottom pole (0,0,0) pinned to nostril,
      // particles 1..(latSegs-1)*lonSegs = intermediate rings,
      // last particle = top pole (0, 2R, 0),
      // plus 1 internal pressure core particle!
      const lon = this.lonSegs;
      const lat = this.latSegs;
      const ringCount = lat - 1;
      const surfaceCount = 2 + ringCount * lon;
      this.coreIdx = surfaceCount;
      const totalParticles = surfaceCount + 1;
      this.particleCount = totalParticles;

      this.unitDirs = new Float32Array(surfaceCount * 3); // unit sphere dir relative to center (0,1,0)
      this.pos = new Float32Array(totalParticles * 3);
      this.prev = new Float32Array(totalParticles * 3);
      this.pinned = new Uint8Array(totalParticles);

      // Bottom pole at theta = PI (dir = 0, -1, 0 -> offset +Y gives (0, 0, 0))
      this.unitDirs[0] = 0;
      this.unitDirs[1] = -1;
      this.unitDirs[2] = 0;
      this.pinned[0] = 1; // Pinned to nostril!

      let pIdx = 1;
      for (let r = 1; r < lat; r++) {
        // r=1 near bottom pole (theta close to PI), r=lat-1 near top pole (theta close to 0)
        const theta = Math.PI * (1 - r / lat);
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta);
        for (let c = 0; c < lon; c++) {
          const phi = (c / lon) * Math.PI * 2;
          this.unitDirs[pIdx * 3] = sinT * Math.cos(phi);
          this.unitDirs[pIdx * 3 + 1] = cosT;
          this.unitDirs[pIdx * 3 + 2] = sinT * Math.sin(phi);
          pIdx++;
        }
      }
      const topPoleIdx = pIdx;
      this.unitDirs[topPoleIdx * 3] = 0;
      this.unitDirs[topPoleIdx * 3 + 1] = 1;
      this.unitDirs[topPoleIdx * 3 + 2] = 0;

      // Initialize positions at radius = baseRadius
      const R = this.baseRadius;
      for (let i = 0; i < surfaceCount; i++) {
        const i3 = i * 3;
        const x = this.unitDirs[i3] * R;
        const y = (this.unitDirs[i3 + 1] + 1.0) * R;
        const z = this.unitDirs[i3 + 2] * R;
        this.pos[i3] = this.prev[i3] = x;
        this.pos[i3 + 1] = this.prev[i3 + 1] = y;
        this.pos[i3 + 2] = this.prev[i3 + 2] = z;
      }
      // Core center at (0, R, 0)
      const c3 = this.coreIdx * 3;
      this.pos[c3] = this.prev[c3] = 0;
      this.pos[c3 + 1] = this.prev[c3 + 1] = R;
      this.pos[c3 + 2] = this.prev[c3 + 2] = 0;

      // Build unit-scale constraints (restLen stored at scale = 1.0 so inflation scales restLen dynamically!)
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

      // Connect bottom pole to ring 1, top pole to ring lat-1
      for (let c = 0; c < lon; c++) {
        addEdge(0, ringIdx(1, c), 0.95);
        addEdge(topPoleIdx, ringIdx(lat - 1, c), 0.95);
      }
      // Connect rings horizontally, vertically, and diagonally, plus radial pressure struts to coreIdx
      for (let r = 1; r < lat; r++) {
        for (let c = 0; c < lon; c++) {
          const cur = ringIdx(r, c);
          addEdge(cur, ringIdx(r, c + 1), 0.9);
          if (r + 1 < lat) {
            addEdge(cur, ringIdx(r + 1, c), 0.9);
            addEdge(cur, ringIdx(r + 1, c + 1), 0.55);
          }
          addEdge(this.coreIdx, cur, 0.65);
        }
      }
      addEdge(0, this.coreIdx, 0.85);
      addEdge(topPoleIdx, this.coreIdx, 0.85);

      // Build render Sphere-like BufferGeometry with UV seam mapped to welded Verlet particles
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
    }

    /**
     * Jolt the soft-body bubble membrane when noise occurs
     */
    exciteWobble(amount) {
      this.wobbleAmp = Math.min(1.4, this.wobbleAmp + amount);
      for (let i = 1; i < this.particleCount; i++) {
        const i3 = i * 3;
        const phase = i * 1.7;
        this.prev[i3] -= Math.sin(phase) * 0.035 * amount;
        this.prev[i3 + 1] -= Math.cos(phase * 0.8) * 0.025 * amount;
        this.prev[i3 + 2] -= Math.cos(phase * 1.3) * 0.035 * amount;
      }
    }

    /**
     * @param {number} dt
     * @param {number} time
     * @param {number} tierScale - sleep tier radius multiplier (e.g. 1.0 down to 0.24)
     * @param {number} breathPhase - snore breath wave [-1..1]
     */
    update(dt, time, tierScale, breathPhase) {
      const stepDt = Math.min(Math.max(dt, 0.004), 0.028);
      const dtSq = stepDt * stepDt;

      this.targetScale = Math.max(0.18, tierScale * (1.0 + breathPhase * 0.12));
      this.currentScale += (this.targetScale - this.currentScale) * Math.min(1, stepDt * 6.5);
      this.wobbleAmp *= Math.pow(0.18, stepDt);

      const scale = this.currentScale;
      const swayX = Math.sin(time * 1.6) * 0.75 + Math.sin(time * 13.0) * this.wobbleAmp * 4.2;
      const swayZ = Math.cos(time * 1.35) * 0.65 + Math.cos(time * 11.5) * this.wobbleAmp * 4.2;
      // Slight upward buoyancy so the sleep bubble floats plumply from the nostril
      const buoyY = 2.6 + breathPhase * 1.4;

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

        this.pos[i3] = px + vx + swayX * dtSq;
        this.pos[i3 + 1] = py + vy + buoyY * dtSq;
        this.pos[i3 + 2] = pz + vz + swayZ * dtSq;
      }

      // Solve pressure + surface tension distance constraints (>= 4 passes/frame)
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

      // Copy welded particle coordinates to UV-mapped render vertices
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
