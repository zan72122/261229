(function (global) {
  'use strict';

  // Build guaranteed-watertight 256-entry Marching Cubes EDGE_TABLE and TRI_TABLE
  const EDGES = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7]
  ];

  const FACES = [
    { corners: [0, 1, 2, 3], orient: -1 }, // z = 0
    { corners: [4, 5, 6, 7], orient: +1 }, // z = 1
    { corners: [0, 1, 5, 4], orient: +1 }, // y = 0
    { corners: [3, 2, 6, 7], orient: -1 }, // y = 1
    { corners: [0, 3, 7, 4], orient: -1 }, // x = 0
    { corners: [1, 2, 6, 5], orient: +1 }  // x = 1
  ];

  const EDGE_TABLE = new Int32Array(256);
  const TRI_TABLE = new Int8Array(256 * 16);
  TRI_TABLE.fill(-1);

  (function buildTables() {
    const edgeLookup = {};
    for (let i = 0; i < 12; i++) {
      const a = EDGES[i][0];
      const b = EDGES[i][1];
      edgeLookup[a + '_' + b] = i;
      edgeLookup[b + '_' + a] = i;
    }

    for (let mask = 0; mask < 256; mask++) {
      const inside = [
        (mask >> 0) & 1, (mask >> 1) & 1, (mask >> 2) & 1, (mask >> 3) & 1,
        (mask >> 4) & 1, (mask >> 5) & 1, (mask >> 6) & 1, (mask >> 7) & 1
      ];
      let em = 0;
      for (let ei = 0; ei < 12; ei++) {
        if (inside[EDGES[ei][0]] !== inside[EDGES[ei][1]]) {
          em |= (1 << ei);
        }
      }
      EDGE_TABLE[mask] = em;
      if (em === 0) continue;

      const nextEdge = new Int8Array(12);
      nextEdge.fill(-1);

      for (let fi = 0; fi < 6; fi++) {
        const c = FACES[fi].corners;
        const orient = FACES[fi].orient;
        const b0 = inside[c[0]], b1 = inside[c[1]], b2 = inside[c[2]], b3 = inside[c[3]];
        const bArr = [b0, b1, b2, b3];
        const fEdges = [
          edgeLookup[c[0] + '_' + c[1]],
          edgeLookup[c[1] + '_' + c[2]],
          edgeLookup[c[2] + '_' + c[3]],
          edgeLookup[c[3] + '_' + c[0]]
        ];

        const entries = [];
        const exits = [];
        for (let k = 0; k < 4; k++) {
          const kn = (k + 1) & 3;
          if (bArr[k] === 0 && bArr[kn] === 1) entries.push(k);
          if (bArr[k] === 1 && bArr[kn] === 0) exits.push(k);
        }

        const pairs = [];
        if (entries.length === 1) {
          pairs.push([fEdges[entries[0]], fEdges[exits[0]]]);
        } else if (entries.length === 2) {
          if (b0 === 1 && b2 === 1) {
            pairs.push([fEdges[3], fEdges[0]]);
            pairs.push([fEdges[1], fEdges[2]]);
          } else {
            pairs.push([fEdges[0], fEdges[1]]);
            pairs.push([fEdges[2], fEdges[3]]);
          }
        }

        for (let p = 0; p < pairs.length; p++) {
          const ea = pairs[p][0];
          const eb = pairs[p][1];
          if (orient === 1) {
            nextEdge[ea] = eb;
          } else {
            nextEdge[eb] = ea;
          }
        }
      }

      const visited = new Uint8Array(12);
      let outOffset = mask * 16;
      for (let eStart = 0; eStart < 12; eStart++) {
        if (nextEdge[eStart] === -1 || visited[eStart]) continue;
        const cycle = [];
        let cur = eStart;
        while (!visited[cur]) {
          visited[cur] = 1;
          cycle.push(cur);
          cur = nextEdge[cur];
        }
        for (let k = 1; k < cycle.length - 1; k++) {
          TRI_TABLE[outOffset++] = cycle[0];
          TRI_TABLE[outOffset++] = cycle[k];
          TRI_TABLE[outOffset++] = cycle[k + 1];
        }
      }
    }
  })();

  // Scalar field Marching Cubes extractor with minimum grid 50 x 34 x 50 (>= 48 x 32 x 48)
  class MarchingCubesExtractor {
    constructor(nx, ny, nz, maxTriangles) {
      this.nx = Math.max(48, nx || 50);
      this.ny = Math.max(32, ny || 34);
      this.nz = Math.max(48, nz || 50);
      this.gridResolution = [this.nx, this.ny, this.nz];

      this.totalVoxels = this.nx * this.ny * this.nz;
      this.field = new Float32Array(this.totalVoxels);
      this.xs = new Float32Array(this.nx);
      this.ys = new Float32Array(this.ny);
      this.zs = new Float32Array(this.nz);

      this.maxVerts = (maxTriangles || 26000) * 3;
      this.positions = new Float32Array(this.maxVerts * 3);
      this.normals = new Float32Array(this.maxVerts * 3);
      this.uvs = new Float32Array(this.maxVerts * 2);
      this.colors = new Float32Array(this.maxVerts * 3);
      this.vertexCount = 0;

      // Scratch arrays for the 12 interpolated edge positions and normals of a single cube
      this._epx = new Float32Array(12);
      this._epy = new Float32Array(12);
      this._epz = new Float32Array(12);
      this._enx = new Float32Array(12);
      this._eny = new Float32Array(12);
      this._enz = new Float32Array(12);

      if (typeof THREE !== 'undefined') {
        this.geometry = new THREE.BufferGeometry();
        this.posAttr = new THREE.BufferAttribute(this.positions, 3);
        this.normAttr = new THREE.BufferAttribute(this.normals, 3);
        this.uvAttr = new THREE.BufferAttribute(this.uvs, 2);
        this.colAttr = new THREE.BufferAttribute(this.colors, 3);

        this.posAttr.setUsage(THREE.DynamicDrawUsage);
        this.normAttr.setUsage(THREE.DynamicDrawUsage);
        this.uvAttr.setUsage(THREE.DynamicDrawUsage);
        this.colAttr.setUsage(THREE.DynamicDrawUsage);

        this.geometry.setAttribute('position', this.posAttr);
        this.geometry.setAttribute('normal', this.normAttr);
        this.geometry.setAttribute('uv', this.uvAttr);
        this.geometry.setAttribute('color', this.colAttr);
        this.geometry.setDrawRange(0, 0);
      }
    }

    setDomain(minX, maxX, minY, maxY, minZ, maxZ) {
      const nx = this.nx, ny = this.ny, nz = this.nz;
      const dx = (maxX - minX) / (nx - 1);
      const dy = (maxY - minY) / (ny - 1);
      const dz = (maxZ - minZ) / (nz - 1);
      this.minX = minX; this.maxX = maxX; this.dx = dx;
      this.minY = minY; this.maxY = maxY; this.dy = dy;
      this.minZ = minZ; this.maxZ = maxZ; this.dz = dz;

      for (let i = 0; i < nx; i++) this.xs[i] = minX + i * dx;
      for (let j = 0; j < ny; j++) this.ys[j] = minY + j * dy;
      for (let k = 0; k < nz; k++) this.zs[k] = minZ + k * dz;
    }

    extract(isoLevel, colorEvaluator) {
      const nx = this.nx, ny = this.ny, nz = this.nz;
      const strideY = nz;
      const strideX = ny * nz;
      const field = this.field;
      const xs = this.xs, ys = this.ys, zs = this.zs;
      const inv2dx = 0.5 / this.dx;
      const inv2dy = 0.5 / this.dy;
      const inv2dz = 0.5 / this.dz;

      const pos = this.positions;
      const nrm = this.normals;
      const uvs = this.uvs;
      const col = this.colors;
      const maxVerts = this.maxVerts;

      const epx = this._epx, epy = this._epy, epz = this._epz;
      const enx = this._enx, eny = this._eny, enz = this._enz;

      const cgx = new Float32Array(8);
      const cgy = new Float32Array(8);
      const cgz = new Float32Array(8);
      const cIdx = new Int32Array(8);
      const cVal = new Float32Array(8);
      const cxArr = new Float32Array(8);
      const cyArr = new Float32Array(8);
      const czArr = new Float32Array(8);

      const rgbOut = [0.8, 0.25, 0.2];
      let vOut = 0;

      // Helper inline gradient computation at grid index idx with coords (gi, gj, gk)
      function gradAt(idx, gi, gj, gk, outIdx) {
        const xm = gi > 0 ? field[idx - strideX] : 0;
        const xp = gi < nx - 1 ? field[idx + strideX] : 0;
        const ym = gj > 0 ? field[idx - strideY] : 0;
        const yp = gj < ny - 1 ? field[idx + strideY] : 0;
        const zm = gk > 0 ? field[idx - 1] : 0;
        const zp = gk < nz - 1 ? field[idx + 1] : 0;
        cgx[outIdx] = -(xp - xm) * inv2dx;
        cgy[outIdx] = -(yp - ym) * inv2dy;
        cgz[outIdx] = -(zp - zm) * inv2dz;
      }

      for (let i = 0; i < nx - 1; i++) {
        const x0 = xs[i], x1 = xs[i + 1];
        const baseI0 = i * strideX;
        const baseI1 = (i + 1) * strideX;

        for (let j = 0; j < ny - 1; j++) {
          const y0 = ys[j], y1 = ys[j + 1];
          const row00 = baseI0 + j * strideY;
          const row10 = baseI1 + j * strideY;
          const row11 = baseI1 + (j + 1) * strideY;
          const row01 = baseI0 + (j + 1) * strideY;

          for (let k = 0; k < nz - 1; k++) {
            const idx0 = row00 + k;
            const idx1 = row10 + k;
            const idx2 = row11 + k;
            const idx3 = row01 + k;
            const idx4 = idx0 + 1;
            const idx5 = idx1 + 1;
            const idx6 = idx2 + 1;
            const idx7 = idx3 + 1;

            const v0 = field[idx0];
            const v1 = field[idx1];
            const v2 = field[idx2];
            const v3 = field[idx3];
            const v4 = field[idx4];
            const v5 = field[idx5];
            const v6 = field[idx6];
            const v7 = field[idx7];

            let mask = 0;
            if (v0 >= isoLevel) mask |= 1;
            if (v1 >= isoLevel) mask |= 2;
            if (v2 >= isoLevel) mask |= 4;
            if (v3 >= isoLevel) mask |= 8;
            if (v4 >= isoLevel) mask |= 16;
            if (v5 >= isoLevel) mask |= 32;
            if (v6 >= isoLevel) mask |= 64;
            if (v7 >= isoLevel) mask |= 128;

            const edgeMask = EDGE_TABLE[mask];
            if (edgeMask === 0) continue;

            const z0 = zs[k], z1 = zs[k + 1];
            cIdx[0] = idx0; cIdx[1] = idx1; cIdx[2] = idx2; cIdx[3] = idx3;
            cIdx[4] = idx4; cIdx[5] = idx5; cIdx[6] = idx6; cIdx[7] = idx7;
            cVal[0] = v0; cVal[1] = v1; cVal[2] = v2; cVal[3] = v3;
            cVal[4] = v4; cVal[5] = v5; cVal[6] = v6; cVal[7] = v7;

            cxArr[0] = x0; cyArr[0] = y0; czArr[0] = z0;
            cxArr[1] = x1; cyArr[1] = y0; czArr[1] = z0;
            cxArr[2] = x1; cyArr[2] = y1; czArr[2] = z0;
            cxArr[3] = x0; cyArr[3] = y1; czArr[3] = z0;
            cxArr[4] = x0; cyArr[4] = y0; czArr[4] = z1;
            cxArr[5] = x1; cyArr[5] = y0; czArr[5] = z1;
            cxArr[6] = x1; cyArr[6] = y1; czArr[6] = z1;
            cxArr[7] = x0; cyArr[7] = y1; czArr[7] = z1;

            gradAt(idx0, i, j, k, 0);
            gradAt(idx1, i + 1, j, k, 1);
            gradAt(idx2, i + 1, j + 1, k, 2);
            gradAt(idx3, i, j + 1, k, 3);
            gradAt(idx4, i, j, k + 1, 4);
            gradAt(idx5, i + 1, j, k + 1, 5);
            gradAt(idx6, i + 1, j + 1, k + 1, 6);
            gradAt(idx7, i, j + 1, k + 1, 7);

            for (let ei = 0; ei < 12; ei++) {
              if ((edgeMask & (1 << ei)) === 0) continue;
              const a = EDGES[ei][0];
              const b = EDGES[ei][1];
              const va = cVal[a];
              const vb = cVal[b];
              const denom = vb - va;
              let t = Math.abs(denom) > 1e-7 ? (isoLevel - va) / denom : 0.5;
              if (t < 0) t = 0; else if (t > 1) t = 1;

              epx[ei] = cxArr[a] + (cxArr[b] - cxArr[a]) * t;
              epy[ei] = cyArr[a] + (cyArr[b] - cyArr[a]) * t;
              epz[ei] = czArr[a] + (czArr[b] - czArr[a]) * t;

              let gx = cgx[a] + (cgx[b] - cgx[a]) * t;
              let gy = cgy[a] + (cgy[b] - cgy[a]) * t;
              let gz = cgz[a] + (cgz[b] - cgz[a]) * t;
              const len = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
              enx[ei] = gx / len;
              eny[ei] = gy / len;
              enz[ei] = gz / len;
            }

            const triBase = mask * 16;
            for (let t = 0; t < 15; t += 3) {
              const e0 = TRI_TABLE[triBase + t];
              if (e0 === -1) break;
              if (vOut + 3 >= maxVerts) break;
              const e1 = TRI_TABLE[triBase + t + 1];
              const e2 = TRI_TABLE[triBase + t + 2];

              const edges3 = [e0, e1, e2];
              for (let m = 0; m < 3; m++) {
                const emIdx = edges3[m];
                const px = epx[emIdx];
                const py = epy[emIdx];
                const pz = epz[emIdx];
                const nxv = enx[emIdx];
                const nyv = eny[emIdx];
                const nzv = enz[emIdx];

                const p3 = vOut * 3;
                const p2 = vOut * 2;
                pos[p3] = px;
                pos[p3 + 1] = py;
                pos[p3 + 2] = pz;

                nrm[p3] = nxv;
                nrm[p3 + 1] = nyv;
                nrm[p3 + 2] = nzv;

                // Blended box/triplanar UV mapping for seamless organic konnyaku bump & mottling
                if (Math.abs(nyv) >= Math.abs(nxv) && Math.abs(nyv) >= Math.abs(nzv)) {
                  uvs[p2] = px * 0.55 + 0.5;
                  uvs[p2 + 1] = pz * 0.55 + 0.5;
                } else if (Math.abs(nxv) >= Math.abs(nzv)) {
                  uvs[p2] = pz * 0.55 + 0.5;
                  uvs[p2 + 1] = py * 0.55 + 0.2;
                } else {
                  uvs[p2] = px * 0.55 + 0.5;
                  uvs[p2 + 1] = py * 0.55 + 0.2;
                }

                if (colorEvaluator) {
                  colorEvaluator(px, py, pz, nxv, nyv, nzv, rgbOut);
                  col[p3] = rgbOut[0];
                  col[p3 + 1] = rgbOut[1];
                  col[p3 + 2] = rgbOut[2];
                } else {
                  col[p3] = 0.85;
                  col[p3 + 1] = 0.24;
                  col[p3 + 2] = 0.19;
                }
                vOut++;
              }
            }
          }
        }
      }

      this.vertexCount = vOut;
      if (this.geometry) {
        this.geometry.setDrawRange(0, vOut);
        this.posAttr.needsUpdate = true;
        this.normAttr.needsUpdate = true;
        this.uvAttr.needsUpdate = true;
        this.colAttr.needsUpdate = true;
        this.geometry.computeBoundingSphere();
      }
      return vOut;
    }

    // Create an immutable snapshot BufferGeometry when transferring a finished cut piece to the bamboo basket
    cloneExtractedGeometryCentered() {
      const n = this.vertexCount;
      if (n === 0 || typeof THREE === 'undefined') return null;

      let cx = 0, cy = 0, cz = 0;
      for (let i = 0; i < n; i++) {
        cx += this.positions[i * 3];
        cy += this.positions[i * 3 + 1];
        cz += this.positions[i * 3 + 2];
      }
      cx /= n;
      cy /= n;
      cz /= n;

      const pCopy = new Float32Array(n * 3);
      const nCopy = new Float32Array(n * 3);
      const uCopy = new Float32Array(n * 2);
      const cCopy = new Float32Array(n * 3);

      for (let i = 0; i < n; i++) {
        const i3 = i * 3;
        const i2 = i * 2;
        pCopy[i3] = this.positions[i3] - cx;
        pCopy[i3 + 1] = this.positions[i3 + 1] - cy;
        pCopy[i3 + 2] = this.positions[i3 + 2] - cz;

        nCopy[i3] = this.normals[i3];
        nCopy[i3 + 1] = this.normals[i3 + 1];
        nCopy[i3 + 2] = this.normals[i3 + 2];

        uCopy[i2] = this.uvs[i2];
        uCopy[i2 + 1] = this.uvs[i2 + 1];

        cCopy[i3] = this.colors[i3];
        cCopy[i3 + 1] = this.colors[i3 + 1];
        cCopy[i3 + 2] = this.colors[i3 + 2];
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pCopy, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nCopy, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uCopy, 2));
      g.setAttribute('color', new THREE.BufferAttribute(cCopy, 3));
      g.computeBoundingSphere();
      return { geometry: g, centroid: [cx, cy, cz] };
    }
  }

  global.KonnyakuMarchingCubes = {
    MarchingCubesExtractor: MarchingCubesExtractor,
    EDGE_TABLE: EDGE_TABLE,
    TRI_TABLE: TRI_TABLE
  };
})(window);
