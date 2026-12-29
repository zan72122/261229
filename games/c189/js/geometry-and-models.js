/* ============================================================================
 * geometry-and-models.js
 * 学芸会3D舞台モデル群 v3（Three.js r128完全互換・実画面見え方基準全面改修）
 * - 木の役キッズ12体：体格差 h=0.76〜1.24 / w=0.78〜1.24、段ボール幹3スタイル（樹皮根張り/9〜11角形ガムテープ筒/Aライン切り株ドレス）、
 *   顔出し穴3種＋前進配置頭部(frontSurfaceZ-0.046)＋肌3トーン＋5表情の目（にっこり三日月弧・ウインク等）＋大型口と前歯舌＋丸メガネ/リボン、
 *   左右非対称の枝腕ポーズ、樹冠6シルエット×大中小3階層塊×重なり5裂フェルト切り抜き葉スカラップマントル
 * - 主役の王子3体：脱カプセル多層衣装（前開きカッタウェイジャケット＋金糸内ベスト＋3段ジャボ＋斜め半艶サテンタスキ＆ロゼット勲章＋
 *   金フリンジ肩章＋埋没ゼロ金モール3対＋宝石ベルト＋プリーツ入りカボチャパンツ＋膝頭と折り返しブーツ＋外開き2色スラッシュ袖腕）＆
 *   頂点スカルプト3D彫り顔（眼窩の窪み・眉弓・頬骨・顎先・鼻梁からの立体鼻・上まぶたシェル＆まつ毛・2パーツ唇と前歯舌）
 * - 舞台床：tileMeters = 6.4m（14列非周期木目＋ワールド板マクロ変調）
 * - 舞台手前の小川大道具：S字蛇行の厚み木枠土手（幅木・真鍮隅金具・川石26個・苔14個）＋掘り込み川底(y=0.028m)＆3D波うねり半透明反射水面(y=0.064m)＋
 *   白銀波しぶきリボン4本＋朱塗り欄干ミニ太鼓橋＋水辺ガマの穂タフト
 * - 5層空間オーバーラップ：手描き大樹袖パネル1対（ラワン控え脚付き）＋森の切り抜き上吊りボーダー幕を追加
 * ============================================================================ */
(function (global) {
  'use strict';

  function detHash(a, b) {
    let n = Math.imul(a + 11, 374761393) + Math.imul(b + 7, 668265263);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  // 非インデックスBufferGeometryの同一座標頂点間で面法線を平均化する滑らか法線計算
  function computeSmoothWeldedNormals(geometry) {
    geometry.computeVertexNormals();
    const pos = geometry.attributes.position;
    const norm = geometry.attributes.normal;
    const acc = new Map();
    const count = pos.count;

    for (let i = 0; i < count; i++) {
      const k =
        Math.round(pos.getX(i) * 4000) + ',' +
        Math.round(pos.getY(i) * 4000) + ',' +
        Math.round(pos.getZ(i) * 4000);
      let entry = acc.get(k);
      if (!entry) {
        entry = [0, 0, 0];
        acc.set(k, entry);
      }
      entry[0] += norm.getX(i);
      entry[1] += norm.getY(i);
      entry[2] += norm.getZ(i);
    }

    for (let i = 0; i < count; i++) {
      const k =
        Math.round(pos.getX(i) * 4000) + ',' +
        Math.round(pos.getY(i) * 4000) + ',' +
        Math.round(pos.getZ(i) * 4000);
      const entry = acc.get(k);
      const len = Math.hypot(entry[0], entry[1], entry[2]) || 1.0;
      norm.setXYZ(i, entry[0] / len, entry[1] / len, entry[2] / len);
    }
    norm.needsUpdate = true;
    return geometry;
  }

  // ExtrudeGeometry等の頂点法線最大軸に応じてワールド座標（メートル）を metersPerTile で割った正規化平面UVに書き換える
  function applyWorldBoxUVs(geometry, metersPerTileU, metersPerTileV, offsetU, offsetV) {
    const tileU = metersPerTileU || 3.2;
    const tileV = metersPerTileV || 3.2;
    const offU = offsetU || 0.0;
    const offV = offsetV || 0.0;

    if (!geometry.attributes.normal) {
      geometry.computeVertexNormals();
    }
    const pos = geometry.attributes.position;
    const norm = geometry.attributes.normal;
    const count = pos.count;
    const uvs = new Float32Array(count * 2);

    for (let i = 0; i < count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ax = Math.abs(norm.getX(i));
      const ay = Math.abs(norm.getY(i));
      const az = Math.abs(norm.getZ(i));

      let u, v;
      if (ay >= ax && ay >= az) {
        u = x / tileU + offU;
        v = z / tileV + offV;
      } else if (az >= ax) {
        u = x / tileU + offU;
        v = y / tileV + offV;
      } else {
        u = z / tileU + offU;
        v = y / tileV + offV;
      }
      uvs[i * 2] = u;
      uvs[i * 2 + 1] = v;
    }
    geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    return geometry;
  }

  // 任意のBufferGeometryに単色またはグラデーション用の頂点カラーを付与
  function paintGeometryColor(geometry, hexOrColor) {
    const col = hexOrColor instanceof THREE.Color ? hexOrColor : new THREE.Color(hexOrColor);
    const count = geometry.attributes.position.count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geometry;
  }

  // Three.js r128 core単体で複合ジオメトリを結合する軽量マージヘルパー
  function mergeBufferGeometries(geometries, useVertexColors) {
    const nonIndexed = [];
    let totalVerts = 0;

    for (let i = 0; i < geometries.length; i++) {
      const g = geometries[i].index ? geometries[i].toNonIndexed() : geometries[i];
      if (!g.attributes.normal) g.computeVertexNormals();
      nonIndexed.push(g);
      totalVerts += g.attributes.position.count;
    }

    const posArr = new Float32Array(totalVerts * 3);
    const normArr = new Float32Array(totalVerts * 3);
    const uvArr = new Float32Array(totalVerts * 2);
    const colArr = useVertexColors ? new Float32Array(totalVerts * 3) : null;

    let vOffset = 0;
    for (let i = 0; i < nonIndexed.length; i++) {
      const g = nonIndexed[i];
      const cnt = g.attributes.position.count;
      posArr.set(g.attributes.position.array, vOffset * 3);
      normArr.set(g.attributes.normal.array, vOffset * 3);

      if (g.attributes.uv) {
        uvArr.set(g.attributes.uv.array, vOffset * 2);
      } else {
        for (let k = 0; k < cnt; k++) {
          uvArr[(vOffset + k) * 2] = 0.5;
          uvArr[(vOffset + k) * 2 + 1] = 0.5;
        }
      }

      if (useVertexColors) {
        if (g.attributes.color) {
          colArr.set(g.attributes.color.array, vOffset * 3);
        } else {
          for (let k = 0; k < cnt * 3; k++) {
            colArr[vOffset * 3 + k] = 1.0;
          }
        }
      }
      vOffset += cnt;
    }

    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    if (useVertexColors) {
      merged.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    }
    return merged;
  }

  // 外寸が厳密に (width × height × depth) に一致する面取りRoundedBox
  function createRoundedBoxGeometry(width, height, depth, radius, bevelSegments, tileMeters) {
    const r = Math.min(radius || 0.05, width * 0.24, height * 0.24, depth * 0.24);
    const rCorner = r * 0.55;
    const rBevel = r * 0.45;
    const seg = Math.max(3, bevelSegments || 4);

    const hw = Math.max(0.001, width * 0.5 - r);
    const hh = Math.max(0.001, height * 0.5 - r);
    const shape = new THREE.Shape();

    shape.moveTo(-hw, -hh - rCorner);
    shape.lineTo(hw, -hh - rCorner);
    shape.absarc(hw, -hh, rCorner, -Math.PI * 0.5, 0, false);
    shape.lineTo(hw + rCorner, hh);
    shape.absarc(hw, hh, rCorner, 0, Math.PI * 0.5, false);
    shape.lineTo(-hw, hh + rCorner);
    shape.absarc(-hw, hh, rCorner, Math.PI * 0.5, Math.PI, false);
    shape.lineTo(-hw - rCorner, -hh);
    shape.absarc(-hw, -hh, rCorner, Math.PI, Math.PI * 1.5, false);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.001, depth - rBevel * 2),
      bevelEnabled: true,
      bevelSegments: seg,
      steps: 1,
      bevelSize: rBevel,
      bevelThickness: rBevel,
      curveSegments: Math.max(6, seg * 2)
    });
    geo.center();
    geo.computeVertexNormals();
    const tm = tileMeters || 3.2;
    applyWorldBoxUVs(geo, tm, tm);
    return geo;
  }

  // r128用テーパードカプセル形状ヘルパー（LatheGeometry pole r >= 0.005）
  function createTaperedCapsuleGeometry(rBottom, rTop, length, radialSegs, heightSegs) {
    const segR = radialSegs || 16;
    const segH = heightSegs || 10;
    const halfL = length * 0.5;
    const pts = [];
    const capSteps = 5;

    pts.push(new THREE.Vector2(0.005, -halfL - rBottom));
    for (let i = 1; i <= capSteps; i++) {
      const a = -Math.PI * 0.5 + (i / capSteps) * (Math.PI * 0.5);
      pts.push(new THREE.Vector2(Math.max(0.005, Math.cos(a) * rBottom), -halfL + Math.sin(a) * rBottom));
    }
    for (let j = 1; j < segH; j++) {
      const t = j / segH;
      const r = rBottom + (rTop - rBottom) * t;
      pts.push(new THREE.Vector2(Math.max(0.005, r), -halfL + length * t));
    }
    for (let i = 0; i < capSteps; i++) {
      const a = (i / capSteps) * (Math.PI * 0.5);
      pts.push(new THREE.Vector2(Math.max(0.005, Math.cos(a) * rTop), halfL + Math.sin(a) * rTop));
    }
    pts.push(new THREE.Vector2(0.005, halfL + rTop));

    const geo = new THREE.LatheGeometry(pts, segR);
    geo.computeVertexNormals();
    return geo;
  }

  // 非周期重力ドレープ・ベルベット幕ジオメトリ
  function createPleatedCurtainGeometry(width, height, pleats, segX, segY, seedOffset, isSwagValance) {
    const nx = segX || 64;
    const ny = segY || 32;
    const sd = seedOffset || 0;
    const geo = new THREE.PlaneGeometry(width, height, nx, ny);
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      const u = Math.max(0.0, Math.min(1.0, x / width + 0.5));
      const v = Math.max(0.0, Math.min(1.0, 0.5 - y / height));

      const pleatIdx = Math.floor(u * pleats);
      const localAmpJitter = 1.0 + (detHash(pleatIdx, sd + 3) - 0.5) * 0.48;
      const phaseDrift = Math.sin(u * Math.PI * 2.0 * 1.37 + sd) * 0.42;

      const pinch = Math.sin(u * Math.PI * 2.0 * pleats * 2.0 + phaseDrift) * 0.036 * (1.0 - v * 0.78);

      const gravitySpread = 0.30 + 0.70 * Math.pow(v, 0.78);
      const h1 = Math.sin(u * Math.PI * 2.0 * pleats + phaseDrift);
      const h2 = Math.sin(u * Math.PI * 2.0 * (pleats * 1.73) + 1.1 + sd) * 0.31;
      const h3 = Math.sin(u * Math.PI * 2.0 * (pleats * 0.61) + 2.3 + sd * 0.7) * 0.24;
      const h4 = Math.cos(u * Math.PI * 2.0 * (pleats * 2.41) - 0.8) * 0.14 * (1.0 - v * 0.4);

      const depthWave = (h1 + h2 + h3 + h4) * 0.125 * gravitySpread * localAmpJitter + pinch;
      const bellySagZ = Math.sin(v * Math.PI) * 0.045;

      x += h1 * 0.022 * v;

      if (isSwagValance) {
        const bayU = (u * 3.0) % 1.0;
        const catenary = Math.sin(bayU * Math.PI);
        const swagDrop = catenary * 0.18 * Math.pow(v, 1.15);
        const swagFoldZ = Math.sin((1.0 - catenary) * Math.PI * 2.5) * 0.035 * v;
        y -= swagDrop;
        pos.setXYZ(i, x, y, depthWave * 0.78 + bellySagZ + swagFoldZ);
      } else {
        y -= (0.5 + 0.5 * h1) * 0.028 * v;
        pos.setXYZ(i, x, y, depthWave + bellySagZ);
      }
    }
    geo.computeVertexNormals();
    return geo;
  }

  // 幕裾および3連スワッグ水引幕用の立体金フリンジ飾り帯＆房飾りメッシュ生成
  function createGoldFringeTrimGroup(width, baseY, isSwagValance, tasselDropCount, mats) {
    const group = new THREE.Group();
    const segs = isSwagValance ? 66 : 28;
    const pieces = [];

    const cordSegLen = width / segs;
    const cordBaseGeo = new THREE.CylinderGeometry(0.024, 0.024, cordSegLen * 1.08, 10);
    cordBaseGeo.rotateZ(Math.PI * 0.5);

    for (let i = 0; i < segs; i++) {
      const u0 = (i + 0.5) / segs;
      const x = (u0 - 0.5) * width;
      let y = baseY;
      let z = 0.055;
      let slope = 0;

      if (isSwagValance) {
        const bayU = (u0 * 3.0) % 1.0;
        const cat = Math.sin(bayU * Math.PI);
        y = baseY - cat * 0.18;
        z = 0.065 + cat * 0.03;
        slope = -Math.cos(bayU * Math.PI) * 0.18 * (3.0 * Math.PI / width);
      }
      const g = cordBaseGeo.clone();
      g.rotateZ(Math.atan(slope));
      g.translate(x, y, z);
      pieces.push(g);
    }

    const dropGeo = createTaperedCapsuleGeometry(0.014, 0.008, 0.095, 10, 4);
    for (let t = 0; t < tasselDropCount; t++) {
      const u = (t + 0.5) / tasselDropCount;
      const x = (u - 0.5) * (width - 0.06);
      let y = baseY - 0.062;
      let z = 0.058;
      if (isSwagValance) {
        const bayU = (u * 3.0) % 1.0;
        const cat = Math.sin(bayU * Math.PI);
        y = baseY - cat * 0.18 - 0.065;
        z = 0.068 + cat * 0.03;
      } else {
        z += Math.sin(u * Math.PI * 14.0) * 0.045;
      }
      const dg = dropGeo.clone();
      const lenVar = 0.88 + (t % 3) * 0.12;
      dg.scale(1, lenVar, 1);
      dg.translate(x, y, z);
      pieces.push(dg);
    }

    if (isSwagValance) {
      const knotGeo = new THREE.SphereGeometry(0.052, 14, 12);
      const bellGeo = new THREE.ConeGeometry(0.058, 0.16, 14);
      for (let b = 0; b <= 3; b++) {
        const bx = (b / 3 - 0.5) * (width - 0.18);
        const kg = knotGeo.clone();
        kg.translate(bx, baseY - 0.02, 0.09);
        const bg = bellGeo.clone();
        bg.translate(bx, baseY - 0.12, 0.09);
        pieces.push(kg, bg);
      }
    }

    const merged = mergeBufferGeometries(pieces, false);
    const mesh = new THREE.Mesh(merged, mats.curtainGoldFringeMat);
    mesh.castShadow = true;
    group.add(mesh);
    return group;
  }

  // 前幕に添える立体金撚り紐タッセル留め具
  function createCurtainTiebackTassel(side, mats) {
    const group = new THREE.Group();
    const loopGeo = new THREE.TorusGeometry(0.24, 0.024, 12, 24, Math.PI * 1.15);
    const loop = new THREE.Mesh(loopGeo, mats.curtainGoldFringeMat);
    loop.rotation.z = side > 0 ? Math.PI * 0.85 : -Math.PI * 0.05;
    group.add(loop);

    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 14), mats.curtainGoldFringeMat);
    knot.position.set(-side * 0.14, -0.18, 0.06);
    group.add(knot);

    const skirtGeo = new THREE.CylinderGeometry(0.028, 0.062, 0.21, 16);
    const skirt = new THREE.Mesh(skirtGeo, mats.curtainGoldFringeMat);
    skirt.position.set(-side * 0.14, -0.31, 0.06);
    group.add(skirt);
    return group;
  }

  // 立体的な反り花びらと粒感イエロー花芯を持つ5弁ピンク花エンブレム
  function createFivePetalFlowerGroup(mats, scale) {
    const group = new THREE.Group();
    const petalShape = new THREE.Shape();
    petalShape.moveTo(0, 0);
    petalShape.bezierCurveTo(0.12, 0.07, 0.14, 0.22, 0.068, 0.29);
    petalShape.quadraticCurveTo(0.0, 0.345, -0.068, 0.29);
    petalShape.bezierCurveTo(-0.14, 0.22, -0.12, 0.07, 0, 0);

    const petalGeo = new THREE.ExtrudeGeometry(petalShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 2,
      bevelSize: 0.012,
      bevelThickness: 0.012,
      curveSegments: 14
    });

    const pPos = petalGeo.attributes.position;
    for (let i = 0; i < pPos.count; i++) {
      const px = pPos.getX(i);
      const py = pPos.getY(i);
      const pz = pPos.getZ(i);
      const t = Math.max(0, py / 0.34);
      const cup = t * t * 0.036 - Math.abs(px) * 0.09 * t;
      pPos.setZ(i, pz + cup);
    }
    petalGeo.computeVertexNormals();
    applyWorldBoxUVs(petalGeo, 0.65, 0.65);

    for (let p = 0; p < 5; p++) {
      const pm = new THREE.Mesh(petalGeo, mats.ourFlowerPetalMat);
      pm.rotation.z = (p / 5) * Math.PI * 2;
      pm.rotation.x = -0.08;
      pm.castShadow = true;
      group.add(pm);
    }

    const corePieces = [];
    const centerGeo = new THREE.SphereGeometry(0.082, 24, 20);
    centerGeo.scale(1, 1, 0.58);
    centerGeo.translate(0, 0, 0.030);
    corePieces.push(centerGeo);

    const beadGeo = new THREE.SphereGeometry(0.019, 12, 10);
    for (let b = 0; b < 10; b++) {
      const ang = (b / 10) * Math.PI * 2;
      const bg = beadGeo.clone();
      bg.translate(Math.cos(ang) * 0.056, Math.sin(ang) * 0.056, 0.058);
      corePieces.push(bg);
    }
    const topBead = beadGeo.clone();
    topBead.scale(1.2, 1.2, 1.0);
    topBead.translate(0, 0, 0.074);
    corePieces.push(topBead);

    const centerMesh = new THREE.Mesh(mergeBufferGeometries(corePieces, false), mats.ourFlowerCenterMat);
    centerMesh.castShadow = true;
    group.add(centerMesh);

    const s = scale || 1.0;
    group.scale.set(s, s, s);
    return group;
  }

  // もこもこ羊毛フェルト塊ジオメトリキャッシュ（凹凸コントラスト強化 ±18%）
  const feltPuffGeoCache = [];
  function getDisplacedFeltPuffGeometry(variantIdx) {
    const vIdx = variantIdx % 8;
    if (feltPuffGeoCache[vIdx]) return feltPuffGeoCache[vIdx];

    const geo = new THREE.IcosahedronGeometry(1.0, 3);
    const pos = geo.attributes.position;
    const ph1 = vIdx * 1.37;
    const ph2 = vIdx * 2.19;

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const n1 = Math.sin(vx * 3.6 + ph1) * Math.cos(vy * 3.9 - ph2) * Math.cos(vz * 3.5 + ph1);
      const n2 = Math.sin((vx + vz) * 6.2 + ph2) * Math.sin(vy * 6.0 + ph1) * 0.50;
      const disp = 1.0 + (n1 * 0.135 + n2 * 0.065);
      pos.setXYZ(i, vx * disp, vy * disp * 0.90, vz * disp * 0.94);
    }
    computeSmoothWeldedNormals(geo);
    feltPuffGeoCache[vIdx] = geo;
    return geo;
  }

  // 葉脈溝付きベベルフェルト単葉ジオメトリ
  function createBeveledFeltLeafBladeGeometry(scale) {
    const s = scale || 1.0;
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.bezierCurveTo(0.095 * s, 0.06 * s, 0.11 * s, 0.19 * s, 0.055 * s, 0.26 * s);
    leafShape.quadraticCurveTo(0, 0.325 * s, -0.055 * s, 0.26 * s);
    leafShape.bezierCurveTo(-0.11 * s, 0.19 * s, -0.095 * s, 0.06 * s, 0, 0);

    const geo = new THREE.ExtrudeGeometry(leafShape, {
      depth: 0.014 * s,
      bevelEnabled: true,
      bevelSegments: 1,
      steps: 1,
      bevelSize: 0.007 * s,
      bevelThickness: 0.007 * s,
      curveSegments: 6
    });

    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const ly = pos.getY(i);
      const lz = pos.getZ(i);
      const t = Math.max(0, ly / (0.32 * s));
      const midribGroove = Math.exp(-(lx * lx) / (0.0005 * s * s)) * 0.006 * s;
      const archZ = Math.sin(t * Math.PI) * 0.022 * s - t * t * 0.016 * s;
      pos.setZ(i, lz + archZ - midribGroove);
    }
    geo.computeVertexNormals();
    applyWorldBoxUVs(geo, 0.55, 0.55);
    return geo;
  }

  // 後列でも記号化しない「5裂／波縁の大ぶりフェルト切り抜き葉マントルシート」（幅 0.32〜0.46m、厚み 0.018m、ドーム湾曲）
  const scallopedMantleGeoCache = [];
  function getScallopedFeltMantleLeafGeometry(styleIdx) {
    const idx = styleIdx % 3;
    if (scallopedMantleGeoCache[idx]) return scallopedMantleGeoCache[idx];

    const w = idx === 0 ? 0.20 : idx === 1 ? 0.18 : 0.22; // 半幅 → 全幅 0.36〜0.44m
    const h = idx === 0 ? 0.38 : idx === 1 ? 0.42 : 0.34;
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);

    if (idx === 0) {
      // 5裂オーク・カエデ風の大ぶり切り抜きフェルト葉
      sh.quadraticCurveTo(w * 0.62, h * 0.05, w * 0.88, h * 0.22);
      sh.quadraticCurveTo(w * 0.58, h * 0.28, w * 0.66, h * 0.34);
      sh.quadraticCurveTo(w * 1.08, h * 0.46, w * 0.92, h * 0.66);
      sh.quadraticCurveTo(w * 0.54, h * 0.68, w * 0.52, h * 0.74);
      sh.quadraticCurveTo(w * 0.48, h * 0.96, 0.0, h);
      sh.quadraticCurveTo(-w * 0.48, h * 0.96, -w * 0.52, h * 0.74);
      sh.quadraticCurveTo(-w * 0.54, h * 0.68, -w * 0.92, h * 0.66);
      sh.quadraticCurveTo(-w * 1.08, h * 0.46, -w * 0.66, h * 0.34);
      sh.quadraticCurveTo(-w * 0.58, h * 0.28, -w * 0.88, h * 0.22);
      sh.quadraticCurveTo(-w * 0.62, h * 0.05, 0, 0);
    } else if (idx === 1) {
      // 深い切れ込みの針葉・モミ枝フラップ風フェルトシート
      sh.lineTo(w * 0.96, h * 0.20);
      sh.lineTo(w * 0.54, h * 0.28);
      sh.lineTo(w * 0.88, h * 0.52);
      sh.lineTo(w * 0.46, h * 0.58);
      sh.lineTo(w * 0.70, h * 0.80);
      sh.lineTo(0.0, h);
      sh.lineTo(-w * 0.70, h * 0.80);
      sh.lineTo(-w * 0.46, h * 0.58);
      sh.lineTo(-w * 0.88, h * 0.52);
      sh.lineTo(-w * 0.54, h * 0.28);
      sh.lineTo(-w * 0.96, h * 0.20);
      sh.closePath();
    } else {
      // ふっくら3連スカラップ雲葉シート
      sh.bezierCurveTo(w * 0.85, h * 0.04, w * 1.10, h * 0.35, w * 0.72, h * 0.52);
      sh.bezierCurveTo(w * 0.95, h * 0.72, w * 0.55, h * 0.98, 0.0, h);
      sh.bezierCurveTo(-w * 0.55, h * 0.98, -w * 0.95, h * 0.72, -w * 0.72, h * 0.52);
      sh.bezierCurveTo(-w * 1.10, h * 0.35, -w * 0.85, h * 0.04, 0, 0);
    }

    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: 0.014,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 2,
      bevelSize: 0.005,
      bevelThickness: 0.004,
      curveSegments: 8
    });

    // 屋根瓦のように樹冠に馴染んで立体陰影を落とすドーム湾曲と中央葉脈溝
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      const ty = Math.max(0, Math.min(1, py / h));
      const tx = px / w;
      const domeZ = Math.sin(ty * Math.PI) * 0.048 - tx * tx * 0.038 + ty * 0.018;
      const midrib = Math.exp(-(tx * tx) * 14.0) * 0.007 * Math.sin(ty * Math.PI);
      pos.setZ(i, pz + domeZ - midrib);
    }
    geo.computeVertexNormals();
    applyWorldBoxUVs(geo, 0.65, 0.65);
    scallopedMantleGeoCache[idx] = geo;
    return geo;
  }

  // 角度と大きさを変えて束ねた「3枚組フェルト葉クラスタ」ジオメトリ
  function createThreeLeafClusterGeometry() {
    const lCenter = createBeveledFeltLeafBladeGeometry(1.0);
    lCenter.rotateX(0.22);

    const lLeft = createBeveledFeltLeafBladeGeometry(0.84);
    lLeft.rotateZ(0.56);
    lLeft.rotateY(-0.28);
    lLeft.rotateX(0.32);
    lLeft.translate(-0.015, 0.01, -0.008);

    const lRight = createBeveledFeltLeafBladeGeometry(0.76);
    lRight.rotateZ(-0.52);
    lRight.rotateY(0.26);
    lRight.rotateX(0.28);
    lRight.translate(0.015, 0.008, 0.008);

    return mergeBufferGeometries([lCenter, lLeft, lRight], false);
  }

  // クラスメイトの木に添える小さな手作りフェルト小道具（リンゴ・どんぐり・小鳥・リス）
  function createTreeCraftMiniProp(kind, mats) {
    const g = new THREE.Group();
    if (kind === 'apple') {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.055, 18, 16), mats.craftAccentRedFelt);
      body.scale.set(1.06, 0.94, 1.04);
      g.add(body);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.007, 0.032, 8), mats.darkApronTrim);
      stem.position.y = 0.054;
      stem.rotation.z = 0.2;
      g.add(stem);
      const tinyLeaf = new THREE.Mesh(createBeveledFeltLeafBladeGeometry(0.24), mats.feltFoliageSunYellow);
      tinyLeaf.position.set(0.01, 0.050, 0);
      tinyLeaf.rotation.z = -0.7;
      g.add(tinyLeaf);
    } else if (kind === 'acorn') {
      const nut = new THREE.Mesh(createTaperedCapsuleGeometry(0.024, 0.040, 0.038, 16, 6), mats.treeTrunkCardboardOchre);
      g.add(nut);
      const capGeo = new THREE.SphereGeometry(0.046, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
      const cap = new THREE.Mesh(capGeo, mats.darkApronTrim);
      cap.position.y = 0.018;
      g.add(cap);
    } else if (kind === 'bird') {
      const body = new THREE.Mesh(createTaperedCapsuleGeometry(0.036, 0.030, 0.048, 16, 6), mats.craftAccentBlueFelt);
      body.rotation.z = Math.PI * 0.42;
      g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.030, 16, 14), mats.craftAccentBlueFelt);
      head.position.set(0.040, 0.025, 0);
      g.add(head);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.025, 10), mats.ourFlowerCenterMat);
      beak.rotation.z = -Math.PI * 0.5;
      beak.position.set(0.068, 0.025, 0);
      g.add(beak);
    } else {
      const body = new THREE.Mesh(createTaperedCapsuleGeometry(0.032, 0.026, 0.050, 16, 6), mats.treeTrunkCardboardRusset);
      g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.027, 14, 12), mats.treeTrunkCardboardRusset);
      head.position.set(0.012, 0.046, 0.01);
      g.add(head);
      const tail = new THREE.Mesh(createTaperedCapsuleGeometry(0.022, 0.030, 0.058, 14, 6), mats.treeTrunkCardboardRusset);
      tail.position.set(-0.034, 0.026, -0.01);
      tail.rotation.z = 0.48;
      g.add(tail);
    }
    return g;
  }

  // =========================================================================
  // 【弱点1・5根絶】木の役の子どもキャラクター12体の完全別個体化・3階層樹冠＆重なり葉マントル
  // =========================================================================
  const TREE_KID_PROFILES = [
    // id 0: 我が子（一番華やかな若草＆陽当たりイエロー系オーク、ぱっちり大瞳＋上まつ毛、元気な開口歌唱）
    { h: 1.04, w: 1.02, trunkStyle: 0, holeType: 2, skinIdx: 0, eyeType: 0, mouthType: 1, canopyType: 0, theme: 0, headTilt:  0.03, armL: -0.68, armR:  0.74, armDy:  0.02, prop: 'none' },
    // id 1: 小柄ぷっくり切り株っ子（にっこり三日月笑い目 ^_^、日焼け肌）
    { h: 0.82, w: 1.18, trunkStyle: 2, holeType: 1, skinIdx: 2, eyeType: 1, mouthType: 0, canopyType: 5, theme: 2, headTilt: -0.08, armL: -1.18, armR:  0.52, armDy: -0.04, prop: 'none' },
    // id 2: 背高ノッポ針葉樹っ子（きょとん大丸目、9角形段ボール筒＋ガムテープ）
    { h: 1.18, w: 0.82, trunkStyle: 1, holeType: 0, skinIdx: 1, eyeType: 3, mouthType: 2, canopyType: 1, theme: 3, headTilt:  0.06, armL: -0.48, armR:  1.15, armDy:  0.06, prop: 'none' },
    // id 3: リンゴの双子樹冠っ子（片目ウインク、色白肌）
    { h: 0.91, w: 1.08, trunkStyle: 0, holeType: 2, skinIdx: 0, eyeType: 2, mouthType: 1, canopyType: 2, theme: 1, headTilt: -0.06, armL: -0.95, armR:  0.88, armDy: -0.03, prop: 'apple' },
    // id 4: 丸メガネの黄金オリーブケヤキっ子（ほんわか垂れ目＋真鍮丸メガネ）
    { h: 1.12, w: 0.90, trunkStyle: 1, holeType: 1, skinIdx: 1, eyeType: 4, mouthType: 3, canopyType: 3, theme: 1, headTilt:  0.09, armL: -1.24, armR:  0.62, armDy:  0.05, prop: 'glasses_brass' },
    // id 5: 一番ちびっ子のどんぐり傘木っ子（満面にっこり三日月目 ^_^＋大きく片手挙げ）
    { h: 0.76, w: 1.22, trunkStyle: 2, holeType: 0, skinIdx: 2, eyeType: 1, mouthType: 1, canopyType: 4, theme: 0, headTilt: -0.10, armL: -0.42, armR:  1.22, armDy: -0.06, prop: 'acorn' },
    // id 6: 最長身ノッポの深緑モミの木っ子（ぱっちり目＋おちょぼ口）
    { h: 1.24, w: 0.78, trunkStyle: 1, holeType: 0, skinIdx: 0, eyeType: 0, mouthType: 2, canopyType: 1, theme: 3, headTilt: -0.05, armL: -1.12, armR:  0.82, armDy:  0.07, prop: 'none' },
    // id 7: 青い小鳥がとまった新緑ツイン木っ子（片目ウインク＋赤リボン髪飾り）
    { h: 0.86, w: 1.12, trunkStyle: 0, holeType: 2, skinIdx: 1, eyeType: 2, mouthType: 0, canopyType: 2, theme: 2, headTilt:  0.08, armL: -0.55, armR:  1.18, armDy: -0.05, prop: 'bird_ribbon' },
    // id 8: 片側枝垂れケヤキの元気っ子（開口歌唱＋日焼け肌）
    { h: 1.08, w: 0.94, trunkStyle: 2, holeType: 1, skinIdx: 2, eyeType: 0, mouthType: 1, canopyType: 3, theme: 0, headTilt: -0.07, armL: -1.20, armR:  0.46, armDy:  0.04, prop: 'none' },
    // id 9: 赤丸メガネのきょとん小柄っ子（きょとん大丸目＋赤フレーム丸メガネ）
    { h: 0.79, w: 1.16, trunkStyle: 0, holeType: 1, skinIdx: 0, eyeType: 3, mouthType: 2, canopyType: 5, theme: 1, headTilt:  0.07, armL: -0.78, armR:  1.25, armDy: -0.04, prop: 'glasses_red' },
    // id 10: リスが乗った傘アカシア背高っ子（にっこり三日月目 ^_^）
    { h: 1.15, w: 0.86, trunkStyle: 1, holeType: 2, skinIdx: 1, eyeType: 1, mouthType: 3, canopyType: 4, theme: 2, headTilt: -0.06, armL: -0.52, armR:  1.08, armDy:  0.05, prop: 'squirrel' },
    // id 11: 奥センターのほんわか深森っ子（垂れ目＋元気開口）
    { h: 0.95, w: 1.05, trunkStyle: 2, holeType: 0, skinIdx: 2, eyeType: 4, mouthType: 1, canopyType: 0, theme: 3, headTilt:  0.05, armL: -1.14, armR:  0.66, armDy: -0.04, prop: 'none' }
  ];

  function createTreeKidCharacter(id, isOurChild, mats, lightingSys) {
    const root = new THREE.Group();
    root.userData = { interactKind: 'tree', treeId: id };

    const prof = TREE_KID_PROFILES[id % TREE_KID_PROFILES.length];
    const hScale = prof.h;
    const wScale = prof.w;
    const trunkStyle = prof.trunkStyle; // 0: 樹皮うねり根張り, 1: 9〜11角形段ボール工作筒＋ガムテープ＋うろ, 2: Aライン切り株ドレス＋非対称小枝
    const rootCount = 3 + (id % 2);
    const rootPhase = detHash(id, 1) * Math.PI * 2;
    const bendDir = (id % 2 === 0 ? 1 : -1) * (isOurChild ? 0.50 : 1.0);
    const bendPhase = detHash(id, 2) * 1.4;
    const ridgeCount = 5 + (id % 4);

    const trunkMatPool = [
      mats.treeTrunkCardboard,
      mats.treeTrunkCardboardOchre,
      mats.treeTrunkCardboardRusset
    ];
    const trunkMat = isOurChild ? mats.ourTreeTrunkCardboard : trunkMatPool[id % 3];

    // 肌色3トーン割り当て
    const skinMatPool = [
      mats.childSkinBisqueFair,
      mats.childSkinBisque,
      mats.childSkinBisqueTan
    ];
    const skinMat = skinMatPool[prof.skinIdx % 3];

    // 1. 木製台車ボード ＋ 4隅キャスター車輪
    const dollyGroup = new THREE.Group();
    dollyGroup.userData = root.userData;
    root.add(dollyGroup);

    const dollyW = 0.86 * (0.88 + wScale * 0.12);
    const dollyD = 0.80 * (0.90 + wScale * 0.10);
    const dollyGeo = createRoundedBoxGeometry(dollyW, 0.065, dollyD, 0.022, 3, 1.6);
    const dolly = new THREE.Mesh(dollyGeo, mats.darkApronTrim);
    dolly.position.y = 0.0625;
    dolly.castShadow = true;
    dolly.receiveShadow = true;
    dolly.userData = root.userData;
    dollyGroup.add(dolly);

    const wheelPieces = [];
    const bracketPieces = [];
    const wheelBaseGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.022, 18);
    wheelBaseGeo.rotateZ(Math.PI * 0.5);
    const forkBaseGeo = createRoundedBoxGeometry(0.034, 0.026, 0.044, 0.006, 2, 0.5);

    const cxOff = dollyW * 0.40;
    const czOff = dollyD * 0.39;
    const casterOffsets = [
      [-cxOff, -czOff],
      [cxOff, -czOff],
      [-cxOff, czOff],
      [cxOff, czOff]
    ];
    for (let c = 0; c < 4; c++) {
      const wg = wheelBaseGeo.clone();
      wg.translate(casterOffsets[c][0], 0.024, casterOffsets[c][1]);
      wheelPieces.push(wg);

      const fg = forkBaseGeo.clone();
      fg.translate(casterOffsets[c][0], 0.036, casterOffsets[c][1]);
      bracketPieces.push(fg);
    }
    dollyGroup.add(
      new THREE.Mesh(mergeBufferGeometries(wheelPieces, false), mats.casterRubberBlackMat),
      new THREE.Mesh(mergeBufferGeometries(bracketPieces, false), mats.darkSteelRigging)
    );

    if (lightingSys && lightingSys.attachContactAOShadow) {
      lightingSys.attachContactAOShadow(dollyGroup, 0.40 * wScale, 0.38 * wScale, 0.097, 0.62, false);
    }

    // 上履き2足
    const shoeToeMats = [
      mats.ourFlowerPetalMat,
      mats.craftAccentRedFelt,
      mats.craftAccentBlueFelt,
      mats.ourFlowerCenterMat,
      mats.feltFoliageMain
    ];
    const toeMat = isOurChild ? mats.ourFlowerPetalMat : shoeToeMats[(id % 4) + 1];
    const uwabakiBodyGeo = createTaperedCapsuleGeometry(0.036, 0.033, 0.072, 20, 6);
    uwabakiBodyGeo.rotateX(Math.PI * 0.5);
    uwabakiBodyGeo.scale(1.05, 0.72, 1.0);
    const uwabakiToeGeo = new THREE.SphereGeometry(0.037, 20, 14);
    uwabakiToeGeo.scale(1.04, 0.68, 0.82);

    for (let s = -1; s <= 1; s += 2) {
      const shoeGrp = new THREE.Group();
      shoeGrp.position.set(s * 0.095, 0.116, Math.min(dollyD * 0.38, 0.255 * wScale));
      shoeGrp.rotation.y = s * (0.10 + (id % 3) * 0.04);
      const sb = new THREE.Mesh(uwabakiBodyGeo, mats.princeWhiteCloth);
      sb.castShadow = true;
      shoeGrp.add(sb);
      const st = new THREE.Mesh(uwabakiToeGeo, toeMat);
      st.position.set(0, -0.002, 0.044);
      shoeGrp.add(st);
      dollyGroup.add(shoeGrp);
    }

    // 我が子（id = 0）の足元ガーランド＆前端バミリテープ
    let ourRing = null;
    if (isOurChild) {
      const garlandGroup = new THREE.Group();
      const miniLeafGeo = createBeveledFeltLeafBladeGeometry(0.30);
      const miniPetalGeo = new THREE.SphereGeometry(0.028, 14, 12);
      miniPetalGeo.scale(1.2, 0.45, 0.9);

      for (let g = 0; g < 14; g++) {
        const ang = (g / 14) * Math.PI * 2;
        const gx = Math.cos(ang) * 0.39;
        const gz = Math.sin(ang) * 0.34;
        if (gz > 0.24 && Math.abs(gx) < 0.20) continue;
        const lf = new THREE.Mesh(miniLeafGeo, g % 2 === 0 ? mats.feltFoliageOurChild : mats.feltFoliageSunYellow);
        lf.position.set(gx, 0.098, gz);
        lf.rotation.x = Math.PI * 0.46;
        lf.rotation.z = -ang;
        garlandGroup.add(lf);

        if (g % 2 === 0) {
          const pt = new THREE.Mesh(miniPetalGeo, g % 4 === 0 ? mats.ourFlowerPetalMat : mats.ourFlowerCenterMat);
          pt.position.set(gx * 0.96, 0.106, gz * 0.96);
          garlandGroup.add(pt);
        }
      }

      const tapeGeo1 = createRoundedBoxGeometry(0.14, 0.005, 0.028, 0.002, 2, 0.5);
      const tape1 = new THREE.Mesh(tapeGeo1, mats.craftTapeYellowMat);
      tape1.position.set(0.0, 0.096, 0.372);
      tape1.rotation.y = 0.26;
      const tape2 = new THREE.Mesh(tapeGeo1, mats.craftTapePinkMat);
      tape2.position.set(0.0, 0.097, 0.372);
      tape2.rotation.y = -0.26;
      garlandGroup.add(tape1, tape2);
      dollyGroup.add(garlandGroup);
    }

    // 2. 段ボール幹の3造形スタイル（0: 樹皮根張りLathe, 1: 9〜11角形折り曲げ段ボール筒＋テープ帯＋うろ, 2: Aライン切り株ドレス＋非対称枝）
    const trunkBaseY = 0.132;
    const trunkTopY = 1.50 * hScale;
    const faceY = isOurChild
      ? 1.15
      : THREE.MathUtils.clamp(1.08 * hScale + ((id % 3) - 1) * 0.03, 0.85, 1.33);

    const latheSteps = 20;
    const radialSegs = trunkStyle === 1 ? (9 + (id % 3)) : 32; // style 1 は折り曲げ段ボールの9〜11角形ファセット
    const trunkPts = [new THREE.Vector2(0.008, trunkBaseY)];

    for (let s = 0; s <= latheSteps; s++) {
      const t = s / latheSteps;
      const y = trunkBaseY + (trunkTopY - trunkBaseY) * t;
      let r;
      if (trunkStyle === 2) {
        // Aライン切り株ドレス型：裾が大きく広がり肩へ向かってすぼまる
        const dressFlare = Math.pow(1.0 - t, 1.55) * 0.165;
        r = (0.235 + dressFlare + Math.sin(t * Math.PI * 3.0) * 0.012) * wScale;
      } else if (trunkStyle === 1) {
        // 折り曲げ段ボール円筒型：直線的で工作感のある筒シルエット
        const tubeTaper = (1.0 - t) * 0.045;
        r = (0.265 + tubeTaper) * wScale;
      } else {
        // 裾根張り＋胴くびれ＋肩ふくらみ樹皮型
        const baseFlare = Math.pow(1.0 - t, 2.6) * 0.125;
        const waist = Math.sin(t * Math.PI) * -0.036 + Math.sin(t * Math.PI * 2.2) * 0.022;
        r = (0.300 + baseFlare + waist - t * 0.042) * wScale;
      }
      trunkPts.push(new THREE.Vector2(Math.max(0.02, r), y));
    }
    trunkPts.push(new THREE.Vector2(0.008, trunkTopY + 0.01));

    const trunkGeo = new THREE.LatheGeometry(trunkPts, radialSegs);
    const tPos = trunkGeo.attributes.position;

    for (let i = 0; i < tPos.count; i++) {
      let vx = tPos.getX(i);
      const vy = tPos.getY(i);
      let vz = tPos.getZ(i);
      const rad = Math.sqrt(vx * vx + vz * vz);
      if (rad > 0.03) {
        const theta = Math.atan2(vx, vz);
        const hNorm = THREE.MathUtils.clamp((vy - trunkBaseY) / (trunkTopY - trunkBaseY), 0, 1);
        const dyFace = Math.abs(vy - faceY);
        const frontMask = 1.0 - Math.exp(-(theta * theta) * 2.8) * Math.exp(-(dyFace * dyFace) * 18.0) * 0.85;

        let rDelta = 0.0;
        if (trunkStyle === 0) {
          const rootWeight = Math.pow(1.0 - hNorm, 2.2);
          rDelta += Math.cos(theta * rootCount + rootPhase) * 0.054 * rootWeight;
          rDelta += Math.cos(theta * ridgeCount + detHash(id, 4) * 6.28 + hNorm * 1.4) * 0.018 * frontMask;
        } else if (trunkStyle === 2) {
          const skirtPleat = Math.cos(theta * 7.0 + rootPhase) * 0.026 * Math.pow(1.0 - hNorm, 1.3);
          rDelta += skirtPleat * frontMask;
        } else {
          rDelta += Math.cos(theta * 4.0 + rootPhase) * 0.008 * frontMask;
        }

        const rNew = rad + rDelta * wScale;
        const sBendX = Math.sin(hNorm * Math.PI * 1.25 + bendPhase) * (trunkStyle === 1 ? 0.018 : 0.038) * bendDir;
        const sBendZ = Math.cos(hNorm * Math.PI * 1.1 + bendPhase) * 0.012;

        vx = (vx / rad) * rNew + sBendX;
        vz = (vz / rad) * rNew + sBendZ;
        tPos.setXYZ(i, vx, vy, vz);
      }
    }
    trunkGeo.computeVertexNormals();

    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    trunk.userData = root.userData;
    root.add(trunk);

    const faceNormH = THREE.MathUtils.clamp((faceY - trunkBaseY) / (trunkTopY - trunkBaseY), 0, 1);
    const trunkCenterShiftX = Math.sin(faceNormH * Math.PI * 1.25 + bendPhase) * (trunkStyle === 1 ? 0.018 : 0.038) * bendDir;

    // スタイル別工作ディテール
    if (trunkStyle === 0) {
      // 段ボール重ね合わせ縦フラップ＋樹皮コブ
      const seamSide = id % 2 === 0 ? 1 : -1;
      const seamH = (trunkTopY - trunkBaseY) * 0.82;
      const lapSeam = new THREE.Mesh(
        createRoundedBoxGeometry(0.044, seamH, 0.016, 0.004, 2, 0.8),
        trunkMat
      );
      lapSeam.position.set(seamSide * 0.245 * wScale + trunkCenterShiftX * 0.7, trunkBaseY + seamH * 0.52, 0.145 * wScale);
      lapSeam.rotation.y = seamSide * 0.95;
      lapSeam.castShadow = true;
      lapSeam.userData = root.userData;
      root.add(lapSeam);
    } else if (trunkStyle === 1) {
      // クラフトガムテープ帯リング2本 ＋ 暗い樹洞（うろ）
      for (let b = 0; b < 2; b++) {
        const tapeY = trunkBaseY + (0.24 + b * 0.30) * (trunkTopY - trunkBaseY);
        if (Math.abs(tapeY - faceY) < 0.23) continue;
        const tapeR = (0.272 + (1.0 - (tapeY - trunkBaseY) / (trunkTopY - trunkBaseY)) * 0.042) * wScale;
        const tapeBandGeo = new THREE.CylinderGeometry(tapeR, tapeR * 1.01, 0.048, radialSegs, 1, true);
        const tapeBand = new THREE.Mesh(tapeBandGeo, b === 0 ? mats.ourTreeTrunkCardboard : mats.craftTapeYellowMat);
        tapeBand.position.set(trunkCenterShiftX * 0.5, tapeY, 0);
        tapeBand.rotation.z = (b === 0 ? 0.05 : -0.04);
        tapeBand.userData = root.userData;
        root.add(tapeBand);
      }
      // 樹洞（うろ）
      const hollowSide = id % 2 === 0 ? -1 : 1;
      const hollowY = trunkBaseY + 0.34 * (trunkTopY - trunkBaseY);
      const hollowRim = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.014, 10, 18), trunkMat);
      hollowRim.scale.set(0.82, 1.25, 1.0);
      hollowRim.position.set(hollowSide * 0.16 * wScale, hollowY, 0.22 * wScale);
      hollowRim.rotation.y = hollowSide * 0.58;
      const hollowDark = new THREE.Mesh(new THREE.CircleGeometry(0.054, 16), mats.cardboardHoleInterior);
      hollowDark.scale.set(0.80, 1.22, 1.0);
      hollowDark.position.set(hollowSide * 0.155 * wScale, hollowY, 0.215 * wScale);
      hollowDark.rotation.y = hollowSide * 0.58;
      root.add(hollowRim, hollowDark);
    } else {
      // Aラインドレス幹：左右非対称に伸びた立体小枝2本＋若葉
      for (let br = 0; br < 2; br++) {
        const bSide = br === 0 ? -1 : 1;
        const by = trunkBaseY + (0.36 + br * 0.24) * (trunkTopY - trunkBaseY);
        if (Math.abs(by - faceY) < 0.16) continue;
        const twig = new THREE.Mesh(createTaperedCapsuleGeometry(0.024, 0.014, 0.16, 12, 4), trunkMat);
        twig.position.set(bSide * 0.29 * wScale, by, 0.06);
        twig.rotation.z = bSide * (-0.82 - br * 0.18);
        twig.castShadow = true;
        root.add(twig);

        const sprout = new THREE.Mesh(createBeveledFeltLeafBladeGeometry(0.36), mats.feltFoliageChartreuse);
        sprout.position.set(bSide * 0.36 * wScale, by + 0.06, 0.07);
        sprout.rotation.z = bSide * -0.95;
        root.add(sprout);
      }
    }

    // 3. 顔出し穴3種 ＆ 前進配置した明るい顔面(frontSurfaceZ - 0.046) ＆ 5表情の目 ＆ 2倍サイズの立体口と前歯舌
    const faceGroup = new THREE.Group();
    const baseFrontR = trunkStyle === 2
      ? (0.235 + Math.pow(1.0 - faceNormH, 1.55) * 0.165)
      : trunkStyle === 1
      ? (0.265 + (1.0 - faceNormH) * 0.045)
      : (0.278);
    const frontSurfaceZ = baseFrontR * wScale;
    faceGroup.position.set(trunkCenterShiftX, faceY, 0.0);
    faceGroup.rotation.z = prof.headTilt;
    root.add(faceGroup);

    // 顔穴シェイプスケール（0: 縦長たまご楕円, 1: 横広角丸シェイプ, 2: 上縁に小葉ひさし付きしずく窓）
    const holeScaleX = prof.holeType === 0 ? 0.92 : prof.holeType === 1 ? 1.12 : 1.02;
    const holeScaleY = prof.holeType === 0 ? 1.10 : prof.holeType === 1 ? 0.90 : 1.04;

    const sleeveHoleGeo = new THREE.CylinderGeometry(0.186, 0.186, 0.076, 28, 1, true);
    sleeveHoleGeo.rotateX(Math.PI * 0.5);
    const sleeveHole = new THREE.Mesh(sleeveHoleGeo, mats.cardboardHoleInterior);
    sleeveHole.scale.set(holeScaleX, holeScaleY, 1.0);
    sleeveHole.position.z = frontSurfaceZ - 0.024;
    faceGroup.add(sleeveHole);

    const holeBack = new THREE.Mesh(new THREE.CircleGeometry(0.190, 24), mats.cardboardHoleInterior);
    holeBack.scale.set(holeScaleX, holeScaleY, 1.0);
    holeBack.position.z = frontSurfaceZ - 0.062;
    faceGroup.add(holeBack);

    // 段ボール切り口の内周波状フルート断面リム
    const faceRimGeo = new THREE.TorusGeometry(0.186, 0.025, 18, 36);
    const frPos = faceRimGeo.attributes.position;
    for (let i = 0; i < frPos.count; i++) {
      const fx = frPos.getX(i);
      const fy = frPos.getY(i);
      const fz = frPos.getZ(i);
      const ang = Math.atan2(fy, fx);
      // 横広シェイプ(holeType===1)は少し角丸スクエア寄りに膨らませ、内周に段ボール波目を入れる
      const sq = prof.holeType === 1 ? (1.0 + 0.045 * Math.cos(ang * 4.0 + Math.PI)) : 1.0;
      const flute = 1.0 + 0.016 * Math.sin(ang * 28.0);
      frPos.setXYZ(i, fx * holeScaleX * sq * flute, fy * holeScaleY * sq * flute, fz);
    }
    faceRimGeo.computeVertexNormals();
    const faceRim = new THREE.Mesh(faceRimGeo, trunkMat);
    faceRim.position.z = frontSurfaceZ + 0.010;
    faceRim.castShadow = true;
    faceRim.userData = root.userData;
    faceGroup.add(faceRim);

    // holeType === 2（我が子含む）：穴の上縁に可愛らしい2枚の小葉ひさしを添える
    if (prof.holeType === 2) {
      for (let s = -1; s <= 1; s += 2) {
        const visorLeaf = new THREE.Mesh(
          createBeveledFeltLeafBladeGeometry(0.34),
          isOurChild ? mats.feltFoliageSunYellow : mats.feltFoliageChartreuse
        );
        visorLeaf.position.set(s * 0.055, 0.182 * holeScaleY, frontSurfaceZ + 0.028);
        visorLeaf.rotation.z = s * -1.08;
        visorLeaf.rotation.x = 0.35;
        faceGroup.add(visorLeaf);
      }
    }

    // 頭部位置を frontSurfaceZ - 0.046 へ前進させ、斜めキーライトとスポット光がしっかり顔に届く構造へ！
    const headZ = frontSurfaceZ - 0.046;
    const headGeo = new THREE.SphereGeometry(0.168, 32, 24);
    headGeo.scale(0.98, 1.02, 0.92);
    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.set(0, -0.004, headZ);
    head.castShadow = true;
    head.receiveShadow = true;
    head.userData = root.userData;
    faceGroup.add(head);

    // 4髪色 × 4前髪パターン
    const hairMats = [
      mats.hairDarkUmberMat,
      mats.hairSoftBlackMat,
      mats.hairChestnutMat,
      mats.hairGoldenBrownMat
    ];
    const hairMat = isOurChild ? mats.hairDarkUmberMat : hairMats[(id * 3 + 1) % 4];
    const hairStyle = isOurChild ? 2 : id % 4;
    const hairPieces = [];

    const hairCapGeo = new THREE.SphereGeometry(0.172, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.46);
    hairCapGeo.scale(0.98, 1.02, 0.92);
    hairCapGeo.rotateX(-0.30);
    hairCapGeo.translate(0, 0.004, headZ + 0.003);
    hairPieces.push(hairCapGeo);

    if (hairStyle === 0) {
      for (let b = -2; b <= 2; b++) {
        const lock = createTaperedCapsuleGeometry(0.018, 0.024, 0.066, 12, 5);
        lock.scale(1.15, 1.0, 0.56);
        lock.rotateX(0.36);
        lock.rotateZ(b * -0.08);
        lock.translate(b * 0.030, 0.098 - Math.abs(b) * 0.006, headZ + 0.136 - Math.abs(b) * 0.007);
        hairPieces.push(lock);
      }
    } else if (hairStyle === 1) {
      for (let b = 0; b < 5; b++) {
        const t = b / 4;
        const lock = createTaperedCapsuleGeometry(0.015, 0.025, 0.080, 12, 5);
        lock.scale(1.2, 1.0, 0.54);
        lock.rotateZ(0.48 - t * 0.32);
        lock.rotateX(0.34);
        lock.translate(-0.072 + t * 0.140, 0.104 - t * 0.020, headZ + 0.134);
        hairPieces.push(lock);
      }
    } else if (hairStyle === 2) {
      for (let s = -1; s <= 1; s += 2) {
        const bang = createTaperedCapsuleGeometry(0.012, 0.020, 0.086, 12, 5);
        bang.scale(1.25, 1.0, 0.44);
        bang.rotateZ(s * 0.85);
        bang.rotateX(0.32);
        bang.translate(s * 0.046, 0.098, headZ + 0.134);
        hairPieces.push(bang);

        const braid1 = new THREE.SphereGeometry(0.033, 14, 12);
        braid1.translate(s * 0.130, -0.052, headZ + 0.116);
        const braid2 = new THREE.SphereGeometry(0.027, 14, 12);
        braid2.translate(s * 0.142, -0.094, headZ + 0.122);
        hairPieces.push(braid1, braid2);
      }
    } else {
      for (let c = 0; c < 6; c++) {
        const ang = -0.75 + (c / 5) * 1.5;
        const curl = new THREE.SphereGeometry(0.032 + (c % 2) * 0.005, 14, 12);
        curl.translate(Math.sin(ang) * 0.110, 0.098 - Math.abs(ang) * 0.026, headZ + 0.136 - Math.abs(ang) * 0.016);
        hairPieces.push(curl);
      }
    }
    const hairMesh = new THREE.Mesh(mergeBufferGeometries(hairPieces, false), hairMat);
    hairMesh.castShadow = true;
    faceGroup.add(hairMesh);

    // 遠目12mからでも100%別の顔に見える5種類の大型目デザイン
    // 0: ぱっちり丸目＋まぶた＆ダブルキャッチライト, 1: にっこり三日月笑い目(^_^), 2: 元気な片目ウインク, 3: きょとん大丸目, 4: ほんわか垂れ目
    const eyeSep = 0.060 + (id % 3) * 0.003;
    const eyeY = 0.020 + ((id + 1) % 3 - 1) * 0.004;
    const eyeZ = headZ + 0.145;

    for (let s = -1; s <= 1; s += 2) {
      const isHappyArcEye =
        prof.eyeType === 1 || (prof.eyeType === 2 && s === 1);

      if (isHappyArcEye) {
        // ② にっこり三日月笑い目（^_^）：太さ 0.011m・半径 0.036m のくっきり濃色アーチ
        const happyArc = new THREE.Mesh(
          new THREE.TorusGeometry(0.036, 0.011, 12, 22, Math.PI * 0.88),
          mats.eyeDarkGloss
        );
        happyArc.position.set(s * eyeSep, eyeY - 0.014, eyeZ + 0.012);
        happyArc.rotation.z = Math.PI * 0.06;
        faceGroup.add(happyArc);
      } else {
        const isSurprised = prof.eyeType === 3;
        const isDroopy = prof.eyeType === 4;
        const scMul = isSurprised ? 1.18 : 1.04;
        const irRadius = isSurprised ? 0.0185 : isOurChild ? 0.026 : 0.0235;

        const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.035 * scMul, 20, 16), mats.eyeScleraIvory);
        sclera.scale.set(1.02, 1.08, 0.72);
        sclera.position.set(s * eyeSep, eyeY, eyeZ);
        faceGroup.add(sclera);

        const iris = new THREE.Mesh(new THREE.SphereGeometry(irRadius, 20, 16), mats.eyeDarkGloss);
        iris.scale.set(1.0, 1.06, 0.74);
        iris.position.set(s * eyeSep * 0.97, eyeY, eyeZ + 0.013);
        faceGroup.add(iris);

        // キャッチライト（我が子とぱっちり目はダブルキャッチライト）
        const catchMain = new THREE.Mesh(new THREE.SphereGeometry(0.0082, 10, 8), mats.eyeCatchlightWhite);
        catchMain.position.set(s * eyeSep * 0.97 + 0.007, eyeY + 0.0085, eyeZ + 0.029);
        faceGroup.add(catchMain);

        if (prof.eyeType === 0 || isOurChild) {
          const catchSub = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 8), mats.eyeCatchlightWhite);
          catchSub.position.set(s * eyeSep * 0.97 - 0.007, eyeY - 0.007, eyeZ + 0.028);
          faceGroup.add(catchSub);
        }

        // 立体上まぶたハーフシェル＆まつ毛アーチ
        if (!isSurprised) {
          const lidGeo = new THREE.SphereGeometry(0.037 * scMul, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.42);
          lidGeo.scale(1.04, 1.06, 0.76);
          const lid = new THREE.Mesh(lidGeo, skinMat);
          lid.position.set(s * eyeSep, eyeY + 0.002, eyeZ);
          lid.rotation.x = -0.22;
          lid.rotation.z = isDroopy ? -s * 0.26 : s * 0.08;
          faceGroup.add(lid);

          if (isOurChild || prof.eyeType === 0) {
            const lash = new THREE.Mesh(
              new THREE.TorusGeometry(0.036, 0.0052, 10, 18, Math.PI * 0.78),
              mats.eyeDarkGloss
            );
            lash.position.set(s * eyeSep, eyeY + 0.001, eyeZ + 0.015);
            lash.rotation.z = Math.PI * 0.11;
            faceGroup.add(lash);
          }
        }
      }
    }

    // 表情連動の立体眉
    const browGeo = new THREE.TorusGeometry(0.028, 0.0048, 10, 16, Math.PI * 0.56);
    for (let s = -1; s <= 1; s += 2) {
      const brow = new THREE.Mesh(browGeo, hairMat);
      const lift = prof.eyeType === 3 ? 0.015 : prof.eyeType === 1 ? 0.008 : 0.003;
      const tilt = prof.eyeType === 4 ? -s * 0.20 : prof.eyeType === 3 ? 0.0 : -s * 0.08;
      brow.position.set(s * eyeSep, eyeY + 0.034 + lift, eyeZ + 0.010);
      brow.rotation.z = Math.PI * 0.22 + tilt;
      faceGroup.add(brow);
    }

    // 立体鼻（少し上向きの愛らしい幼児鼻）＆ほっぺ
    const nose = new THREE.Mesh(createTaperedCapsuleGeometry(0.015, 0.011, 0.022, 14, 4), skinMat);
    nose.rotation.x = Math.PI * 0.38;
    nose.position.set(0, -0.006, headZ + 0.162);
    nose.castShadow = true;
    faceGroup.add(nose);

    const cheekGeo = new THREE.SphereGeometry(0.033, 18, 16);
    cheekGeo.scale(1.18, 0.80, 0.55);
    for (let s = -1; s <= 1; s += 2) {
      const cheek = new THREE.Mesh(cheekGeo, mats.childCheekRose);
      cheek.position.set(s * (eyeSep + 0.038), -0.024, headZ + 0.136);
      cheek.rotation.y = s * 0.34;
      faceGroup.add(cheek);
    }

    // 大型化した立体口（チューブ径 0.0115m・口幅 0.068〜0.088m）＋ 白い上前歯プレート＆赤い舌球
    const mouthY = -0.054;
    const mouthZ = headZ + 0.149;

    if (prof.mouthType === 0) {
      // ① 大きなにっこり三日月口（口幅約 0.084m）
      const smileArc = new THREE.Mesh(
        new THREE.TorusGeometry(0.042, 0.0112, 12, 22, Math.PI * 0.86),
        mats.characterLipRose
      );
      smileArc.position.set(0, mouthY + 0.020, mouthZ + 0.004);
      smileArc.rotation.z = Math.PI * 1.07;
      faceGroup.add(smileArc);
    } else if (prof.mouthType === 1) {
      // ② 元気な「あー」大きな歌唱開口（口幅約 0.086m ＋ 暗い口腔 ＋ 白い上前歯 ＋ 赤い舌）
      const cav = new THREE.Mesh(new THREE.SphereGeometry(0.038, 18, 14), mats.characterMouthCavity);
      cav.scale.set(1.14, 0.96, 0.45);
      cav.position.set(0, mouthY, mouthZ - 0.004);
      faceGroup.add(cav);

      // 白い上前歯プレート (0.028 × 0.011 × 0.008m)
      const teeth = new THREE.Mesh(
        createRoundedBoxGeometry(0.030, 0.011, 0.008, 0.002, 2, 0.2),
        mats.characterToothIvory
      );
      teeth.position.set(0, mouthY + 0.021, mouthZ + 0.004);
      faceGroup.add(teeth);

      // 赤い舌ドーム
      const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.021, 14, 10), mats.characterTongueCoral);
      tongue.scale.set(1.15, 0.62, 0.55);
      tongue.position.set(0, mouthY - 0.017, mouthZ + 0.002);
      faceGroup.add(tongue);

      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0115, 14, 24), mats.characterLipRose);
      lip.scale.set(1.15, 0.95, 0.78);
      lip.position.set(0, mouthY, mouthZ + 0.005);
      faceGroup.add(lip);
    } else if (prof.mouthType === 2) {
      // ③ 大きなおちょぼ「ほー」口
      const oCav = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 12), mats.characterMouthCavity);
      oCav.scale.set(0.95, 1.12, 0.5);
      oCav.position.set(0, mouthY, mouthZ);
      const oLip = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0108, 14, 22), mats.characterLipRose);
      oLip.scale.set(0.95, 1.12, 0.8);
      oLip.position.set(0, mouthY, mouthZ + 0.006);
      faceGroup.add(oCav, oLip);
    } else {
      // ④ 歯が見えるニカッとスマイル口（口幅約 0.088m）
      const grinCav = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 16, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
        mats.characterMouthCavity
      );
      grinCav.scale.set(1.22, 0.95, 0.45);
      grinCav.position.set(0, mouthY + 0.012, mouthZ - 0.002);
      faceGroup.add(grinCav);

      const grinTeeth = new THREE.Mesh(
        createRoundedBoxGeometry(0.038, 0.010, 0.008, 0.002, 2, 0.2),
        mats.characterToothIvory
      );
      grinTeeth.position.set(0, mouthY + 0.006, mouthZ + 0.005);
      faceGroup.add(grinTeeth);

      const grinArc = new THREE.Mesh(
        new THREE.TorusGeometry(0.042, 0.0105, 12, 22, Math.PI * 0.92),
        mats.characterLipRose
      );
      grinArc.position.set(0, mouthY + 0.014, mouthZ + 0.006);
      grinArc.rotation.z = Math.PI * 1.04;
      faceGroup.add(grinArc);
    }

    // キャラクター性を際立たせる丸メガネ（id=4: 真鍮メガネ、id=9: 赤フレームメガネ）＆ リボン髪飾り（id=7）
    if (prof.prop === 'glasses_brass' || prof.prop === 'glasses_red') {
      const gMat = prof.prop === 'glasses_brass' ? mats.brushedBrass : mats.craftAccentRedFelt;
      const gPieces = [];
      const rimBase = new THREE.TorusGeometry(0.040, 0.0062, 10, 24);
      for (let s = -1; s <= 1; s += 2) {
        const rg = rimBase.clone();
        rg.translate(s * eyeSep, eyeY, eyeZ + 0.024);
        gPieces.push(rg);
      }
      const bridge = new THREE.CylinderGeometry(0.005, 0.005, Math.max(0.016, (eyeSep - 0.038) * 2.0), 8);
      bridge.rotateZ(Math.PI * 0.5);
      bridge.translate(0, eyeY + 0.004, eyeZ + 0.024);
      gPieces.push(bridge);
      faceGroup.add(new THREE.Mesh(mergeBufferGeometries(gPieces, false), gMat));
    } else if (prof.prop === 'bird_ribbon') {
      // 穴の左上縁近くに見える可愛い赤い蝶リボン髪飾り
      const bowGroup = new THREE.Group();
      bowGroup.position.set(-0.095, 0.115, headZ + 0.138);
      bowGroup.rotation.z = 0.28;
      for (let s = -1; s <= 1; s += 2) {
        const wing = new THREE.Mesh(new THREE.ConeGeometry(0.030, 0.048, 12), mats.craftAccentRedFelt);
        wing.rotation.z = s * Math.PI * 0.5;
        wing.position.x = s * 0.022;
        bowGroup.add(wing);
      }
      bowGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 10), mats.ourFlowerCenterMat));
      faceGroup.add(bowGroup);
    }

    // 4. 左右非対称の枝腕ポーズ（一律Tポーズを廃止し、児童ごとに片手挙げ・腰横曲げ・取り付け高さ差を付与）
    const armPivots = [];
    const armBaseAngles = [prof.armL, prof.armR];
    const sleeveGeo = new THREE.CylinderGeometry(0.048, 0.064, 0.30, 22);
    const cuffLeafGeo = createBeveledFeltLeafBladeGeometry(0.34);
    const palmGeo = new THREE.SphereGeometry(0.050, 20, 16);
    palmGeo.scale(0.95, 1.12, 0.68);
    const thumbGeo = createTaperedCapsuleGeometry(0.015, 0.013, 0.034, 12, 4);

    const cuffMatPool = [
      mats.feltFoliageChartreuse,
      mats.feltFoliageAmberOlive,
      mats.feltFoliageBright,
      mats.feltFoliageMoss
    ];
    const cuffMat = isOurChild ? mats.feltFoliageOurChild : cuffMatPool[prof.theme % 4];

    for (let idxS = 0; idxS < 2; idxS++) {
      const s = idxS === 0 ? -1 : 1;
      const piv = new THREE.Group();
      const yMount = (0.93 * hScale) + (s < 0 ? prof.armDy : -prof.armDy);
      piv.position.set(s * 0.270 * wScale + trunkCenterShiftX * 0.6, yMount, 0.04);

      // sleeve本体は外向き水平基準で組み、piv.rotation.z で児童ごとの非対称ポーズ角を与える
      const sleeve = new THREE.Mesh(sleeveGeo, trunkMat);
      sleeve.rotation.z = s * -Math.PI * 0.5;
      sleeve.position.set(s * 0.145, 0.0, 0.02);
      sleeve.castShadow = true;
      sleeve.userData = root.userData;
      piv.add(sleeve);

      for (let cf = 0; cf < 2; cf++) {
        const cuff = new THREE.Mesh(cuffLeafGeo, cuffMat);
        cuff.position.set(s * 0.265, 0.01, 0.02 + (cf === 0 ? 0.026 : -0.026));
        cuff.rotation.z = s * -1.45;
        cuff.rotation.y = cf === 0 ? 0.42 : -0.42;
        piv.add(cuff);
      }

      const handGroup = new THREE.Group();
      handGroup.position.set(s * 0.315, 0.0, 0.032);
      handGroup.rotation.z = s * -Math.PI * 0.5;
      const palm = new THREE.Mesh(palmGeo, skinMat);
      palm.castShadow = true;
      palm.userData = root.userData;
      handGroup.add(palm);

      const thumb = new THREE.Mesh(thumbGeo, skinMat);
      thumb.position.set(-s * 0.028, 0.026, 0.022);
      thumb.rotation.z = s * 0.62;
      thumb.rotation.x = 0.35;
      handGroup.add(thumb);

      piv.add(handGroup);
      // prof.armL / armR: 0が真上、±1.57が真横 → 水平基準に対して変換
      const baseZ = s < 0 ? (-prof.armL - 1.15) : (-prof.armR + 1.15);
      piv.rotation.z = baseZ;
      piv.rotation.y = s * -0.16;

      root.add(piv);
      armPivots.push(piv);
    }

    // 5. 樹冠（葉冠）6シルエット × 大中小3階層サイズ（半径比3〜4.5倍）× 正面から覗く暗色下懐コア × 重なり切り抜き葉マントル
    const crownGroup = new THREE.Group();
    const crownBaseY = 1.47 * hScale;
    crownGroup.position.y = crownBaseY;
    root.add(crownGroup);

    // tone: 0=外周小房ハイライト, 1=中層メイン色, 2=正面下懐・切れ込み谷間の暗色大コア
    let puffSpecs;
    const cType = prof.canopyType;
    if (cType === 0) {
      // ① 広葉大オーク（我が子含む：深い下懐コア＋豊かな中間房＋飛び出す小房ハイライト）
      puffSpecs = [
        // 大型暗色コア（正面下縁や左右谷間にしっかり覗いて立体陰影を作る）
        { x: -0.14, y: 0.05, z:  0.04, r: 0.46, tone: 2 },
        { x:  0.18, y: 0.06, z: -0.04, r: 0.48, tone: 2 },
        { x:  0.00, y: 0.22, z: -0.16, r: 0.45, tone: 2 },
        // 中層メイン葉塊
        { x: -0.36, y: 0.16, z:  0.10, r: 0.31, tone: 1 },
        { x:  0.35, y: 0.18, z:  0.09, r: 0.30, tone: 1 },
        { x: -0.06, y: 0.34, z:  0.12, r: 0.33, tone: 1 },
        { x:  0.16, y: 0.40, z:  0.04, r: 0.27, tone: 1 },
        // 外周・頂部の小房アクセント（r=0.11〜0.16m：大コアとの半径比3〜4.3倍）
        { x: -0.49, y: 0.24, z:  0.14, r: 0.14, tone: 0 },
        { x:  0.48, y: 0.29, z:  0.13, r: 0.13, tone: 0 },
        { x: -0.22, y: 0.53, z:  0.12, r: 0.16, tone: 0 },
        { x:  0.08, y: 0.58, z:  0.08, r: 0.15, tone: 0 },
        { x:  0.29, y: 0.47, z:  0.15, r: 0.12, tone: 0 }
      ];
    } else if (cType === 1) {
      // ② 先細りコニファー針葉樹（段々テーパーで頂部が鋭く高いシルエット）
      puffSpecs = [
        { x:  0.00, y: 0.06, z:  0.04, r: 0.45, tone: 2 },
        { x:  0.00, y: 0.34, z: -0.06, r: 0.38, tone: 2 },
        { x: -0.28, y: 0.12, z:  0.10, r: 0.26, tone: 1 },
        { x:  0.28, y: 0.12, z:  0.10, r: 0.26, tone: 1 },
        { x: -0.18, y: 0.40, z:  0.08, r: 0.24, tone: 1 },
        { x:  0.17, y: 0.42, z:  0.08, r: 0.23, tone: 1 },
        { x:  0.00, y: 0.64, z:  0.04, r: 0.21, tone: 1 },
        { x: -0.38, y: 0.06, z:  0.14, r: 0.13, tone: 0 },
        { x:  0.38, y: 0.07, z:  0.14, r: 0.13, tone: 0 },
        { x: -0.24, y: 0.48, z:  0.14, r: 0.12, tone: 0 },
        { x:  0.03, y: 0.82, z:  0.03, r: 0.14, tone: 0 },
        { x:  0.01, y: 0.95, z:  0.02, r: 0.10, tone: 0 }
      ];
    } else if (cType === 2) {
      // ③ 二股枝分かれツインクラウン（中央に明確なV字の暗い谷間切れ込みがある双子樹冠）
      puffSpecs = [
        { x:  0.00, y: 0.05, z:  0.05, r: 0.42, tone: 2 },
        { x: -0.26, y: 0.20, z: -0.08, r: 0.38, tone: 2 },
        { x:  0.28, y: 0.22, z: -0.08, r: 0.38, tone: 2 },
        { x: -0.36, y: 0.26, z:  0.09, r: 0.30, tone: 1 },
        { x:  0.36, y: 0.30, z:  0.09, r: 0.31, tone: 1 },
        { x: -0.26, y: 0.44, z:  0.06, r: 0.24, tone: 1 },
        { x:  0.28, y: 0.48, z:  0.06, r: 0.25, tone: 1 },
        { x: -0.52, y: 0.28, z:  0.12, r: 0.14, tone: 0 },
        { x: -0.32, y: 0.58, z:  0.10, r: 0.14, tone: 0 },
        { x:  0.52, y: 0.34, z:  0.12, r: 0.14, tone: 0 },
        { x:  0.30, y: 0.63, z:  0.10, r: 0.15, tone: 0 }
      ];
    } else if (cType === 3) {
      // ④ 片側に大きく枝垂れる非対称ケヤキ（左右非対称シルエットで鏡面感を完全打破）
      const lean = id % 2 === 0 ? 1 : -1;
      puffSpecs = [
        { x: -0.08 * lean, y: 0.06, z:  0.05, r: 0.45, tone: 2 },
        { x:  0.26 * lean, y: 0.14, z: -0.06, r: 0.43, tone: 2 },
        { x: -0.30 * lean, y: 0.24, z:  0.08, r: 0.29, tone: 1 },
        { x:  0.12 * lean, y: 0.38, z:  0.09, r: 0.32, tone: 1 },
        { x:  0.44 * lean, y: 0.18, z:  0.10, r: 0.28, tone: 1 },
        { x:  0.56 * lean, y: 0.04, z:  0.12, r: 0.16, tone: 0 },
        { x:  0.34 * lean, y: 0.48, z:  0.10, r: 0.16, tone: 0 },
        { x:  0.04 * lean, y: 0.58, z:  0.08, r: 0.15, tone: 0 },
        { x: -0.44 * lean, y: 0.32, z:  0.12, r: 0.13, tone: 0 }
      ];
    } else if (cType === 4) {
      // ⑤ 扁平な傘松・アカシア型（横幅が広く背が抑えられた2段キャノピー）
      puffSpecs = [
        { x: -0.18, y: 0.03, z:  0.06, r: 0.43, tone: 2 },
        { x:  0.20, y: 0.04, z:  0.02, r: 0.44, tone: 2 },
        { x: -0.44, y: 0.14, z:  0.08, r: 0.28, tone: 1 },
        { x:  0.44, y: 0.15, z:  0.08, r: 0.28, tone: 1 },
        { x:  0.00, y: 0.24, z:  0.10, r: 0.33, tone: 1 },
        { x: -0.60, y: 0.13, z:  0.12, r: 0.14, tone: 0 },
        { x:  0.60, y: 0.14, z:  0.12, r: 0.14, tone: 0 },
        { x: -0.22, y: 0.37, z:  0.12, r: 0.15, tone: 0 },
        { x:  0.20, y: 0.38, z:  0.11, r: 0.14, tone: 0 },
        { x:  0.00, y: 0.41, z:  0.06, r: 0.13, tone: 0 }
      ];
    } else {
      // ⑥ もこもこ丸茂み果樹型（凹凸の強い大小房クラスター）
      puffSpecs = [
        { x:  0.00, y: 0.04, z:  0.06, r: 0.46, tone: 2 },
        { x:  0.00, y: 0.24, z: -0.14, r: 0.43, tone: 2 },
        { x: -0.32, y: 0.20, z:  0.10, r: 0.29, tone: 1 },
        { x:  0.31, y: 0.19, z:  0.10, r: 0.28, tone: 1 },
        { x:  0.02, y: 0.36, z:  0.09, r: 0.30, tone: 1 },
        { x: -0.44, y: 0.12, z:  0.15, r: 0.13, tone: 0 },
        { x:  0.43, y: 0.30, z:  0.14, r: 0.14, tone: 0 },
        { x: -0.18, y: 0.49, z:  0.12, r: 0.15, tone: 0 },
        { x:  0.16, y: 0.50, z:  0.10, r: 0.13, tone: 0 }
      ];
    }

    // 木ごとの4系統主調色テーマ: [0:外周小房ハイライト, 1:中層メイン, 2:下懐暗色コア, 3:重ね切り抜き葉マントルアクセント]
    const treeColorThemes = [
      // theme 0: 黄緑若葉＆陽当たりイエロー系（我が子 id=0 はさらに華やか）
      isOurChild
        ? [mats.feltFoliageSunYellow, mats.feltFoliageOurChild, mats.feltFoliageDeepShade, mats.feltFoliageChartreuse]
        : [mats.feltFoliageSunYellow, mats.feltFoliageChartreuse, mats.feltFoliageDeepShade, mats.feltFoliageBright],
      // theme 1: 黄金アンバーオリーブ混じり系
      [mats.feltFoliageSunYellow, mats.feltFoliageAmberOlive, mats.feltFoliageDeepShade, mats.feltFoliageOlive],
      // theme 2: 標準新緑〜若草系
      [mats.feltFoliageChartreuse, mats.feltFoliageBright, mats.feltFoliagePineCore, mats.feltFoliageMain],
      // theme 3: 深緑フォレスト＆モス系
      [mats.feltFoliageAmberOlive, mats.feltFoliageMain, mats.feltFoliagePineCore, mats.feltFoliageMoss]
    ];
    const scheme = treeColorThemes[prof.theme % 4];

    const surfaceSamples = [];
    const toneBuckets = [[], [], []];
    for (let k = 0; k < puffSpecs.length; k++) {
      const po = puffSpecs[k];
      const puffGeo = getDisplacedFeltPuffGeometry(id * 3 + k).clone();
      const jitter = 0.90 + detHash(id, 20 + k) * 0.22;
      const rx = po.r * jitter;
      const ry = po.r * (0.86 + detHash(k, id + 9) * 0.16);
      const rz = po.r * 0.94;
      puffGeo.scale(rx, ry, rz);
      puffGeo.rotateX(detHash(k, id) * 1.4);
      puffGeo.rotateY(detHash(id, k + 5) * 3.1);
      puffGeo.translate(po.x * wScale, po.y, po.z);
      toneBuckets[po.tone].push(puffGeo);

      surfaceSamples.push({
        cx: po.x * wScale,
        cy: crownBaseY + po.y,
        cz: po.z,
        r: rx
      });
    }
    for (let tb = 0; tb < 3; tb++) {
      if (toneBuckets[tb].length > 0) {
        const pm = new THREE.Mesh(mergeBufferGeometries(toneBuckets[tb], false), scheme[tb]);
        pm.castShadow = true;
        pm.receiveShadow = true;
        pm.userData = root.userData;
        crownGroup.add(pm);
      }
    }

    // 【後列記号化の根絶】正面〜側面に屋根瓦のように角度と色を変えて重ね貼りする「5裂フェルト切り抜き葉スカラップマントル」5枚
    const mantleStyle = cType === 1 ? 1 : (id % 3 === 2 ? 2 : 0);
    const mantleBaseGeo = getScallopedFeltMantleLeafGeometry(mantleStyle);
    const mantleSpecs = [
      { angY: -0.76, y: 0.08, rOut: 0.29, tiltX: -0.40, rotZ:  0.44, sc: 0.96, matIdx: 3 },
      { angY: -0.26, y: 0.12, rOut: 0.31, tiltX: -0.36, rotZ:  0.16, sc: 1.04, matIdx: 1 },
      { angY:  0.28, y: 0.11, rOut: 0.31, tiltX: -0.38, rotZ: -0.18, sc: 1.00, matIdx: 3 },
      { angY:  0.78, y: 0.09, rOut: 0.29, tiltX: -0.40, rotZ: -0.44, sc: 0.94, matIdx: 1 },
      { angY: -0.04, y: 0.33, rOut: 0.24, tiltX: -0.62, rotZ:  0.08, sc: 0.92, matIdx: 0 }
    ];
    for (let m = 0; m < mantleSpecs.length; m++) {
      const ms = mantleSpecs[m];
      const mMesh = new THREE.Mesh(mantleBaseGeo, scheme[ms.matIdx]);
      const ay = ms.angY + (detHash(id, 40 + m) - 0.5) * 0.16;
      const radM = ms.rOut * (0.90 + wScale * 0.10);
      mMesh.position.set(
        Math.sin(ay) * radM * 1.15,
        ms.y + (cType === 1 ? m * 0.06 : 0.0),
        Math.cos(ay) * radM
      );
      mMesh.rotation.order = 'YXZ';
      mMesh.rotation.y = ay;
      mMesh.rotation.x = ms.tiltX;
      mMesh.rotation.z = ms.rotZ;
      mMesh.scale.setScalar(ms.sc);
      mMesh.castShadow = true;
      mMesh.receiveShadow = true;
      mMesh.userData = root.userData;
      crownGroup.add(mMesh);
    }

    // 手作りフェルト小道具（リンゴ・どんぐり・小鳥・リス）
    if (!isOurChild) {
      if (prof.prop === 'apple') {
        const ap1 = createTreeCraftMiniProp('apple', mats);
        ap1.position.set(-0.24 * wScale, 0.22, 0.38);
        const ap2 = createTreeCraftMiniProp('apple', mats);
        ap2.position.set(0.26 * wScale, 0.14, 0.36);
        crownGroup.add(ap1, ap2);
      } else if (prof.prop === 'acorn') {
        const ac = createTreeCraftMiniProp('acorn', mats);
        ac.position.set(0.26 * wScale, 0.16, 0.36);
        ac.rotation.z = 0.25;
        crownGroup.add(ac);
      } else if (prof.prop === 'bird_ribbon') {
        const bd = createTreeCraftMiniProp('bird', mats);
        bd.position.set(-0.26 * wScale, 0.52, 0.24);
        bd.rotation.y = 0.35;
        crownGroup.add(bd);
      } else if (prof.prop === 'squirrel') {
        const sq = createTreeCraftMiniProp('squirrel', mats);
        sq.position.set(0.28 * wScale, 0.16, 0.33);
        sq.rotation.y = -0.35;
        crownGroup.add(sq);
      }
    }

    // 我が子（id = 0）だけの大きな5弁ピンク花エンブレム
    let flowerBadge = null;
    if (isOurChild) {
      flowerBadge = createFivePetalFlowerGroup(mats, 0.64);
      flowerBadge.position.set(0.28, crownBaseY + 0.18, 0.44);
      flowerBadge.rotation.y = 0.20;
      flowerBadge.rotation.x = -0.10;
      flowerBadge.traverse(function (ch) {
        ch.userData = root.userData;
      });
      root.add(flowerBadge);
    }

    // タップ・ドラッグ用透明ヒットボリューム
    const hitGeo = new THREE.CylinderGeometry(0.62, 0.65, 2.40, 20);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.y = 1.20;
    hitMesh.userData = root.userData;
    root.add(hitMesh);

    return {
      root: root,
      faceGroup: faceGroup,
      baseHeadTilt: prof.headTilt,
      armPivots: armPivots,
      armBaseAngles: [armPivots[0].rotation.z, armPivots[1].rotation.z],
      crownGroup: crownGroup,
      flowerBadge: flowerBadge,
      ourRing: ourRing,
      hitMesh: hitMesh,
      surfaceSamples: surfaceSamples
    };
  }

  // =========================================================================
  // 中央の古城チューダーアーチ書き割り衝立（表裏両面造形：維持仕様）
  // =========================================================================
  function createTudorArchSceneryDivider(mats, turntableUserData) {
    const group = new THREE.Group();
    group.position.set(0, 0.004, -0.10);
    group.userData = turntableUserData;

    const pickMeshes = [];
    function tagAndAdd(mesh, isPickable) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = turntableUserData;
      group.add(mesh);
      if (isPickable) pickMeshes.push(mesh);
      return mesh;
    }

    const halfW = 1.34;
    const sideH = 1.02;
    const peakH = 1.32;
    const archShape = new THREE.Shape();
    archShape.moveTo(-halfW, 0.04);
    archShape.lineTo(halfW, 0.04);
    archShape.lineTo(halfW, sideH);
    archShape.bezierCurveTo(halfW * 0.72, sideH + 0.04, halfW * 0.44, peakH - 0.02, 0.0, peakH);
    archShape.bezierCurveTo(-halfW * 0.44, peakH - 0.02, -halfW * 0.72, sideH + 0.04, -halfW, sideH);
    archShape.closePath();

    const mirrorGeo = new THREE.ExtrudeGeometry(archShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.006,
      bevelThickness: 0.005,
      curveSegments: 28
    });
    mirrorGeo.translate(0, 0, -0.018);
    mirrorGeo.computeVertexNormals();
    applyWorldBoxUVs(mirrorGeo, 2.72, 1.34, 0.5, -0.02);
    tagAndAdd(new THREE.Mesh(mirrorGeo, mats.backdropDividerWood), true);

    const backSkinGeo = new THREE.ExtrudeGeometry(archShape, {
      depth: 0.008,
      bevelEnabled: false,
      steps: 1,
      curveSegments: 28
    });
    backSkinGeo.translate(0, 0, -0.027);
    backSkinGeo.computeVertexNormals();
    applyWorldBoxUVs(backSkinGeo, 1.8, 1.8);
    tagAndAdd(new THREE.Mesh(backSkinGeo, mats.rawLauanFrameWood), false);

    const pilasterGeo = createRoundedBoxGeometry(0.16, 1.06, 0.13, 0.016, 3, 1.6);
    const capGeo = createRoundedBoxGeometry(0.21, 0.062, 0.16, 0.012, 3, 1.6);
    const plinthGeo = createRoundedBoxGeometry(0.20, 0.09, 0.155, 0.012, 3, 1.6);

    for (let s = -1; s <= 1; s += 2) {
      const px = s * 1.38;
      const pil = new THREE.Mesh(pilasterGeo, mats.rawLauanFrameWood);
      pil.position.set(px, 0.55, 0.01);
      tagAndAdd(pil, true);

      const cap = new THREE.Mesh(capGeo, mats.darkApronTrim);
      cap.position.set(px, 1.09, 0.012);
      tagAndAdd(cap, false);

      const pl = new THREE.Mesh(plinthGeo, mats.darkApronTrim);
      pl.position.set(px, 0.045, 0.012);
      tagAndAdd(pl, false);
    }

    const moldOuter = new THREE.Shape();
    moldOuter.moveTo(-halfW - 0.03, sideH - 0.035);
    moldOuter.bezierCurveTo(-halfW * 0.72, sideH + 0.005, -halfW * 0.44, peakH - 0.055, 0.0, peakH - 0.035);
    moldOuter.bezierCurveTo(halfW * 0.44, peakH - 0.055, halfW * 0.72, sideH + 0.005, halfW + 0.03, sideH - 0.035);
    moldOuter.lineTo(halfW + 0.04, sideH + 0.038);
    moldOuter.bezierCurveTo(halfW * 0.72, sideH + 0.082, halfW * 0.44, peakH + 0.022, 0.0, peakH + 0.040);
    moldOuter.bezierCurveTo(-halfW * 0.44, peakH + 0.022, -halfW * 0.72, sideH + 0.082, -halfW - 0.04, sideH + 0.038);
    moldOuter.closePath();

    const moldGeo = new THREE.ExtrudeGeometry(moldOuter, {
      depth: 0.082,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      curveSegments: 32
    });
    moldGeo.translate(0, 0, -0.032);
    moldGeo.computeVertexNormals();
    applyWorldBoxUVs(moldGeo, 1.8, 1.8);
    tagAndAdd(new THREE.Mesh(moldGeo, mats.darkApronTrim), true);

    const keystone = new THREE.Mesh(
      createRoundedBoxGeometry(0.15, 0.13, 0.115, 0.014, 3, 1.2),
      mats.rawLauanFrameWood
    );
    keystone.position.set(0, peakH + 0.005, 0.016);
    tagAndAdd(keystone, false);

    const baseRail = new THREE.Mesh(
      createRoundedBoxGeometry(2.68, 0.068, 0.105, 0.010, 3, 1.8),
      mats.darkApronTrim
    );
    baseRail.position.set(0, 0.034, 0.015);
    tagAndAdd(baseRail, false);

    const dadoRail = new THREE.Mesh(
      createRoundedBoxGeometry(2.70, 0.052, 0.112, 0.010, 3, 1.8),
      mats.darkApronTrim
    );
    dadoRail.position.set(0, 0.275, 0.016);
    tagAndAdd(dadoRail, false);

    const panelFrameGeo = createRoundedBoxGeometry(0.56, 0.155, 0.030, 0.008, 2, 1.2);
    for (let p = 0; p < 4; p++) {
      const pf = new THREE.Mesh(panelFrameGeo, mats.rawLauanFrameWood);
      pf.position.set(-0.96 + p * 0.64, 0.155, 0.034);
      tagAndAdd(pf, false);
    }

    const winArchShape = new THREE.Shape();
    winArchShape.moveTo(-0.42, 0.31);
    winArchShape.lineTo(-0.42, 0.82);
    winArchShape.quadraticCurveTo(-0.42, 1.12, 0.0, 1.15);
    winArchShape.quadraticCurveTo(0.42, 1.12, 0.42, 0.82);
    winArchShape.lineTo(0.42, 0.31);
    winArchShape.lineTo(0.34, 0.31);
    winArchShape.lineTo(0.34, 0.81);
    winArchShape.quadraticCurveTo(0.34, 1.04, 0.0, 1.07);
    winArchShape.quadraticCurveTo(-0.34, 1.04, -0.34, 0.81);
    winArchShape.lineTo(-0.34, 0.31);
    winArchShape.closePath();

    const winReliefGeo = new THREE.ExtrudeGeometry(winArchShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.006,
      bevelThickness: 0.006,
      curveSegments: 24
    });
    winReliefGeo.computeVertexNormals();
    applyWorldBoxUVs(winReliefGeo, 1.5, 1.5);
    const winRelief = new THREE.Mesh(winReliefGeo, mats.rawLauanFrameWood);
    winRelief.position.z = 0.024;
    tagAndAdd(winRelief, false);

    const ivyPieces = [];
    const ivyLeafBase = createBeveledFeltLeafBladeGeometry(0.36);
    for (let s = -1; s <= 1; s += 2) {
      for (let lf = 0; lf < 7; lf++) {
        const t = lf / 6;
        const ix = s * (0.94 + Math.sin(t * 5.2) * 0.14);
        const iy = 0.36 + t * 0.62;
        const ig = ivyLeafBase.clone();
        ig.rotateZ(s * (0.45 - (lf % 2) * 0.95));
        ig.rotateX(0.18);
        ig.translate(ix, iy, 0.036);
        ivyPieces.push(ig);
      }
    }
    tagAndAdd(new THREE.Mesh(mergeBufferGeometries(ivyPieces, false), mats.feltFoliageMoss), false);

    const backFramePieces = [];
    const hBattenGeo = createRoundedBoxGeometry(2.62, 0.05, 0.05, 0.006, 2, 1.6);
    for (let hy of [0.12, 0.56, 0.98]) {
      const hb = hBattenGeo.clone();
      hb.translate(0, hy, -0.052);
      backFramePieces.push(hb);
    }

    const vStileGeo = createRoundedBoxGeometry(0.05, 0.98, 0.05, 0.006, 2, 1.6);
    for (let vx of [-1.05, -0.35, 0.35, 1.05]) {
      const vs = vStileGeo.clone();
      vs.translate(vx, 0.52, -0.052);
      backFramePieces.push(vs);
    }

    const jackXs = [-1.05, 0.0, 1.05];
    const shoeLen = 0.36;
    const jackShoeGeo = createRoundedBoxGeometry(0.052, 0.045, shoeLen, 0.006, 2, 1.2);
    const jackStrutGeo = createRoundedBoxGeometry(0.046, 0.52, 0.046, 0.006, 2, 1.2);

    for (let j = 0; j < jackXs.length; j++) {
      const jx = jackXs[j];
      const shoe = jackShoeGeo.clone();
      shoe.translate(jx, 0.0225, -0.06 - shoeLen * 0.5);
      backFramePieces.push(shoe);

      const strut = jackStrutGeo.clone();
      strut.rotateX(Math.PI * 0.25);
      strut.translate(jx, 0.22, -0.23);
      backFramePieces.push(strut);
    }
    tagAndAdd(new THREE.Mesh(mergeBufferGeometries(backFramePieces, false), mats.rawLauanFrameWood), true);

    const sandbagPieces = [];
    for (let j = 0; j < jackXs.length; j++) {
      const sx = jackXs[j];
      for (let lobe = -1; lobe <= 1; lobe += 2) {
        const halfBag = createRoundedBoxGeometry(0.125, 0.072, 0.165, 0.026, 3, 0.8);
        halfBag.rotateZ(lobe * -0.08);
        halfBag.translate(sx + lobe * 0.055, 0.058, -0.25);
        sandbagPieces.push(halfBag);
      }
      const cinch = new THREE.CylinderGeometry(0.032, 0.032, 0.14, 12);
      cinch.rotateX(Math.PI * 0.5);
      cinch.scale(0.85, 0.95, 1.0);
      cinch.translate(sx, 0.056, -0.25);
      sandbagPieces.push(cinch);
    }
    tagAndAdd(new THREE.Mesh(mergeBufferGeometries(sandbagPieces, false), mats.sandbagBurlapMat), false);

    const dividerHit = new THREE.Mesh(
      new THREE.BoxGeometry(2.96, 1.38, 0.48),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    dividerHit.position.set(0, 0.69, -0.14);
    dividerHit.userData = turntableUserData;
    group.add(dividerHit);
    pickMeshes.push(dividerHit);

    return { group: group, pickMeshes: pickMeshes };
  }

  // フルール・ド・リス（百合型）王冠ベベル突起ジオメトリ生成
  function createFleurDeLisCrownSpikeGeometry() {
    const sh = new THREE.Shape();
    sh.moveTo(-0.040, 0.0);
    sh.lineTo(0.040, 0.0);
    sh.quadraticCurveTo(0.056, 0.038, 0.044, 0.068);
    sh.quadraticCurveTo(0.026, 0.062, 0.020, 0.046);
    sh.quadraticCurveTo(0.028, 0.095, 0.0, 0.132);
    sh.quadraticCurveTo(-0.028, 0.095, -0.020, 0.046);
    sh.quadraticCurveTo(-0.026, 0.062, -0.044, 0.068);
    sh.quadraticCurveTo(-0.056, 0.038, -0.040, 0.0);

    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: 0.012,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.005,
      bevelThickness: 0.005,
      curveSegments: 10
    });
    geo.translate(0, 0, -0.006);
    geo.computeVertexNormals();
    applyWorldBoxUVs(geo, 0.4, 0.4);
    return geo;
  }

  // =========================================================================
  // 【弱点2根絶】主役の王子3人の脱カプセル多層衣装・外開き2色袖腕・3Dスカルプト立体顔
  // =========================================================================
  function getTorsoRadiusProfile(y) {
    // y = 0.60〜1.24m の自然な人体胸郭・ウエストくびれ・腰フレア半径（横幅基準 rx）
    const t = THREE.MathUtils.clamp((y - 0.60) / 0.64, 0.0, 1.0);
    if (t < 0.22) {
      // 0.60..0.74m: 腰フレア 0.195 → ウエストくびれ 0.156
      const k = t / 0.22;
      return 0.195 + (0.156 - 0.195) * Math.sin(k * Math.PI * 0.5);
    } else if (t < 0.84) {
      // 0.74..1.14m: ウエスト 0.156 → 胸・肩幅 0.218
      const k = (t - 0.22) / 0.62;
      return 0.156 + (0.218 - 0.156) * Math.pow(k, 0.85);
    } else {
      // 1.14..1.24m: 肩口 0.218 → 首元 0.125
      const k = (t - 0.84) / 0.16;
      return 0.218 + (0.125 - 0.218) * k;
    }
  }

  function createPrinceCharacter(princeIndex, mats) {
    const root = new THREE.Group();
    const upperBody = new THREE.Group();
    root.add(upperBody);

    const tunicMats = [mats.princeTunic1, mats.princeTunic2, mats.princeTunic3];
    const breechesMats = [mats.princeBreeches1, mats.princeBreeches2, mats.princeBreeches3];
    const sashMats = [mats.princeSatinSash1, mats.princeSatinSash2, mats.princeSatinSash3];
    const gemMats = [mats.crownGemSapphire, mats.crownGemEmerald, mats.crownGemRuby];
    const hairMats = [mats.hairChestnutMat, mats.hairDarkUmberMat, mats.hairGoldenBrownMat];
    const skinMats = [mats.childSkinBisqueFair, mats.childSkinBisque, mats.childSkinBisqueFair];
    const irisColors = [0x1c2538, 0x192e28, 0x2f2018];

    const tunicMat = tunicMats[princeIndex % 3];
    const breechesMat = breechesMats[princeIndex % 3];
    const sashMat = sashMats[princeIndex % 3];
    const gemMat = gemMats[princeIndex % 3];
    const hairMat = hairMats[princeIndex % 3];
    const skinMat = skinMats[princeIndex % 3];

    // 1. 左右独立のカボチャパンツ（パンプキンブリーチズ y=0.40〜0.65m）＋ 膝頭＆ふくらはぎタイツ ＋ 折り返し革ブーツ
    const pumpkinGeo = new THREE.SphereGeometry(0.132, 24, 18);
    const pkPos = pumpkinGeo.attributes.position;
    for (let i = 0; i < pkPos.count; i++) {
      const px = pkPos.getX(i);
      const py = pkPos.getY(i);
      const pz = pkPos.getZ(i);
      const ang = Math.atan2(pz, px);
      // 縦8本のふっくらプリーツ溝
      const pleat = 1.0 + 0.095 * Math.cos(ang * 8.0);
      pkPos.setXYZ(i, px * pleat * 0.94, py * 0.98, pz * pleat * 0.96);
    }
    pumpkinGeo.computeVertexNormals();

    // カボチャパンツをつなぐ股上骨盤ベース
    const pelvis = new THREE.Mesh(
      createRoundedBoxGeometry(0.30, 0.14, 0.21, 0.045, 3, 0.8),
      breechesMat
    );
    pelvis.position.set(0, 0.59, 0.0);
    pelvis.castShadow = true;
    root.add(pelvis);

    const breechesCuffGeo = new THREE.TorusGeometry(0.072, 0.013, 12, 24);
    breechesCuffGeo.rotateX(Math.PI * 0.5);
    const lowerLegGeo = createTaperedCapsuleGeometry(0.044, 0.054, 0.22, 22, 6);
    const kneeCapGeo = new THREE.SphereGeometry(0.052, 16, 14);
    kneeCapGeo.scale(0.96, 0.88, 0.92);

    const bootShaftGeo = new THREE.CylinderGeometry(0.058, 0.050, 0.165, 22);
    const bootCuffGeo = new THREE.CylinderGeometry(0.072, 0.059, 0.056, 22);
    const bootFootGeo = createRoundedBoxGeometry(0.106, 0.068, 0.198, 0.026, 3, 0.6);
    const bootSoleGeo = createRoundedBoxGeometry(0.112, 0.018, 0.205, 0.006, 2, 0.6);
    const bootHeelGeo = createRoundedBoxGeometry(0.104, 0.028, 0.070, 0.005, 2, 0.6);
    const miniBuckleGeo = createRoundedBoxGeometry(0.036, 0.028, 0.014, 0.003, 2, 0.3);

    for (let s = -1; s <= 1; s += 2) {
      const legGrp = new THREE.Group();
      legGrp.position.set(s * 0.124, 0.0, 0.0);
      legGrp.rotation.y = s * 0.12; // つま先を自然に外向きへ開いて立ち姿を立体化
      root.add(legGrp);

      const breech = new THREE.Mesh(pumpkinGeo, breechesMat);
      breech.position.set(0, 0.525, 0.005);
      breech.castShadow = true;
      breech.receiveShadow = true;
      legGrp.add(breech);

      const bCuff = new THREE.Mesh(breechesCuffGeo, mats.princeCrownFoil);
      bCuff.position.set(0, 0.408, 0.005);
      legGrp.add(bCuff);

      // 膝頭〜すねのクリーム白タイツ（ジャケット裾で隠れず約20cmしっかり露出）
      const knee = new THREE.Mesh(kneeCapGeo, mats.princeTightsMat);
      knee.position.set(0, 0.325, 0.014);
      knee.castShadow = true;
      legGrp.add(knee);

      const leg = new THREE.Mesh(lowerLegGeo, mats.princeTightsMat);
      leg.position.set(0, 0.285, 0.002);
      leg.castShadow = true;
      legGrp.add(leg);

      // 折り返し革ブーツ＆金バックル＆ヒール段差（底面 y=0.000m 厳密接地）
      const bootShaft = new THREE.Mesh(bootShaftGeo, mats.princeBootLeatherMat);
      bootShaft.position.set(0, 0.132, 0.004);
      bootShaft.castShadow = true;
      legGrp.add(bootShaft);

      const bootCuff = new THREE.Mesh(bootCuffGeo, mats.princeBootLeatherMat);
      bootCuff.position.set(0, 0.212, 0.008);
      bootCuff.rotation.x = 0.09;
      bootCuff.castShadow = true;
      legGrp.add(bootCuff);

      const bootFoot = new THREE.Mesh(bootFootGeo, mats.princeBootLeatherMat);
      bootFoot.position.set(0, 0.048, 0.036);
      bootFoot.castShadow = true;
      legGrp.add(bootFoot);

      const sole = new THREE.Mesh(bootSoleGeo, mats.darkApronTrim);
      sole.position.set(0, 0.015, 0.038);
      legGrp.add(sole);

      const heel = new THREE.Mesh(bootHeelGeo, mats.darkApronTrim);
      heel.position.set(0, 0.014, -0.028);
      legGrp.add(heel);

      const bkl = new THREE.Mesh(miniBuckleGeo, mats.princeCrownFoil);
      bkl.position.set(0, 0.084, 0.082);
      bkl.rotation.x = -0.35;
      legGrp.add(bkl);
    }

    // 2. 立体胸郭（横幅:奥行 = 1.0 : 0.74）の内側クリームゴールド・ウェストコート（内ベスト）
    const depthRatio = 0.74;
    const vestSteps = 18;
    const vestPts = [new THREE.Vector2(0.006, 0.63)];
    for (let i = 0; i <= vestSteps; i++) {
      const y = 0.63 + (i / vestSteps) * (1.24 - 0.63);
      vestPts.push(new THREE.Vector2(getTorsoRadiusProfile(y) * 0.96, y));
    }
    vestPts.push(new THREE.Vector2(0.006, 1.24));
    const vestGeo = new THREE.LatheGeometry(vestPts, 32);
    vestGeo.scale(1.0, 1.0, depthRatio);
    const vestMesh = new THREE.Mesh(vestGeo, mats.princeVestMat);
    vestMesh.castShadow = true;
    vestMesh.receiveShadow = true;
    upperBody.add(vestMesh);

    // 内ベスト正面中央の縦4個小金ボタン（表面外側に配置）
    const vestBtnGeo = new THREE.SphereGeometry(0.011, 10, 8);
    for (let vb = 0; vb < 4; vb++) {
      const by = 0.77 + vb * 0.072;
      const bz = getTorsoRadiusProfile(by) * 0.96 * depthRatio + 0.009;
      const vBtn = new THREE.Mesh(vestBtnGeo, mats.princeCrownFoil);
      vBtn.position.set(0, by, bz);
      upperBody.add(vBtn);
    }

    // 3. 前開きカッタウェイ・ロイヤルジャケット（LatheGeometry phi=0が正面+Zのため phiStart=gap, phiLength=2π-2*gap で正面中央を開く）
    const frontGapRad = 0.42; // 正面中央 |x| < ~0.085m に明るいクリームゴールド内ベストが覗く
    const jSteps = 20;
    const jacketPts = [new THREE.Vector2(getTorsoRadiusProfile(0.60) * 1.03, 0.60)];
    for (let i = 1; i <= jSteps; i++) {
      const y = 0.60 + (i / jSteps) * (1.24 - 0.60);
      jacketPts.push(new THREE.Vector2(getTorsoRadiusProfile(y) * 1.03, y));
    }
    const jacketGeo = new THREE.LatheGeometry(
      jacketPts,
      36,
      frontGapRad,
      Math.PI * 2.0 - frontGapRad * 2.0
    );
    // カッタウェイ裾：正面開口端に近い裾ほど斜め上に切り上がる燕尾カッタウェイ造形＆厚み付け
    const jPos = jacketGeo.attributes.position;
    for (let i = 0; i < jPos.count; i++) {
      const jx = jPos.getX(i);
      let jy = jPos.getY(i);
      const jz = jPos.getZ(i) * depthRatio;
      const theta = Math.abs(Math.atan2(jx, jz)); // 0が正面+Z
      if (jy < 0.76 && theta < 1.15) {
        const cutawayLift = Math.pow(1.0 - theta / 1.15, 1.6) * 0.10 * (1.0 - (jy - 0.60) / 0.16);
        jy += cutawayLift;
      }
      jPos.setXYZ(i, jx, jy, jz);
    }
    jacketGeo.computeVertexNormals();

    const jacketMatDouble = tunicMat.clone();
    jacketMatDouble.side = THREE.DoubleSide;
    const jacketMesh = new THREE.Mesh(jacketGeo, jacketMatDouble);
    jacketMesh.castShadow = true;
    jacketMesh.receiveShadow = true;
    upperBody.add(jacketMesh);

    // ジャケット前開き左右ラペル縁＆裾の立体金パイピング縁取り（幅 0.016m）
    const lapelPieces = [];
    const lapelSegGeo = new THREE.CylinderGeometry(0.0085, 0.0085, 0.044, 10);
    for (let s = -1; s <= 1; s += 2) {
      for (let st = 0; st < 16; st++) {
        const y0 = 0.68 + (st / 15) * (1.22 - 0.68);
        const rx = getTorsoRadiusProfile(y0) * 1.035;
        const rz = rx * depthRatio;
        const ang = s * frontGapRad;
        const seg = lapelSegGeo.clone();
        seg.translate(Math.sin(ang) * rx, y0, Math.cos(ang) * rz + 0.004);
        lapelPieces.push(seg);
      }
    }
    // 裾周りの金パイピング弧
    const hemArcGeo = new THREE.TorusGeometry(0.198, 0.010, 10, 32, Math.PI * 2.0 - frontGapRad * 2.2);
    hemArcGeo.rotateX(Math.PI * 0.5);
    hemArcGeo.rotateY(frontGapRad * 1.1 + Math.PI * 0.5);
    hemArcGeo.scale(1.02, 1.0, depthRatio * 1.02);
    hemArcGeo.translate(0, 0.615, 0);
    lapelPieces.push(hemArcGeo);

    // 【埋没バグ完全修正】ジャケット表面外周 r_surface(y) + 0.014m に確実に浮き出る金モール飾り紐（アグレット3対）＆金ボタン
    const frogBarGeo = createRoundedBoxGeometry(0.068, 0.015, 0.016, 0.005, 2, 0.4);
    const frogBtnGeo = new THREE.SphereGeometry(0.014, 12, 10);
    for (let f = 0; f < 3; f++) {
      const fy = 0.86 + f * 0.095;
      const rx = getTorsoRadiusProfile(fy) * 1.035;
      const rz = rx * depthRatio;
      for (let s = -1; s <= 1; s += 2) {
        const angMid = s * (frontGapRad + 0.28);
        const px = Math.sin(angMid) * (rx + 0.012);
        const pz = Math.cos(angMid) * (rz + 0.014);
        const bar = frogBarGeo.clone();
        bar.rotateY(angMid);
        bar.rotateZ(s * -0.08);
        bar.translate(px, fy, pz);
        lapelPieces.push(bar);

        const angBtn = s * (frontGapRad + 0.08);
        const b1 = frogBtnGeo.clone();
        b1.translate(Math.sin(angBtn) * (rx + 0.014), fy, Math.cos(angBtn) * (rz + 0.016));
        const angBtnOut = s * (frontGapRad + 0.46);
        const b2 = frogBtnGeo.clone();
        b2.translate(Math.sin(angBtnOut) * (rx + 0.014), fy - 0.005, Math.cos(angBtnOut) * (rz + 0.016));
        lapelPieces.push(b1, b2);
      }
    }

    // 左右肩口の金フリンジ付きエポーレット（金箔肩章プレート 0.11×0.024×0.09m ＋ 垂れ下がる金房6本）
    const epPlateGeo = createRoundedBoxGeometry(0.115, 0.024, 0.095, 0.008, 3, 0.4);
    const epDropGeo = createTaperedCapsuleGeometry(0.008, 0.006, 0.056, 8, 4);
    for (let s = -1; s <= 1; s += 2) {
      const ep = epPlateGeo.clone();
      ep.rotateZ(s * -0.18);
      ep.translate(s * 0.215, 1.205, 0.015);
      lapelPieces.push(ep);

      for (let d = 0; d < 6; d++) {
        const angD = -0.85 + (d / 5) * 1.70;
        const dr = epDropGeo.clone();
        dr.rotateZ(s * 0.15);
        dr.translate(
          s * (0.258 + Math.cos(angD) * 0.016),
          1.166,
          0.015 + Math.sin(angD) * 0.044
        );
        lapelPieces.push(dr);
      }
    }

    const goldTrimMesh = new THREE.Mesh(mergeBufferGeometries(lapelPieces, false), mats.princeCrownFoil);
    goldTrimMesh.castShadow = true;
    upperBody.add(goldTrimMesh);

    // 4. 斜め掛け半艶サテンタスキ（サッシュ帯：右肩 x=+0.18, y=1.21 から左腰 x=-0.19, y=0.68 へトルソー外周法線+0.016mを横断）＋ ロゼット勲章
    const sashSegsU = 28;
    const sashSegsV = 4;
    const sashGeo = new THREE.PlaneGeometry(1.0, 1.0, sashSegsU, sashSegsV);
    const sPos = sashGeo.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      const u = sPos.getX(i) + 0.5; // 0(右肩) .. 1(左腰)
      const v = sPos.getY(i);       // -0.5 .. +0.5 (帯幅 0.076m)
      // 正面側を斜めに渡り、肩と腰の端が少し側面へ回り込む3Dパス
      const baseY = 1.215 - u * 0.535 + v * 0.052;
      const clampedY = THREE.MathUtils.clamp(baseY, 0.62, 1.23);
      const az = (0.5 - u) * 1.92 + v * 0.18; // +0.96 rad(右肩) → 0(胸中央) → -0.96 rad(左腰)
      const rx = getTorsoRadiusProfile(clampedY) * 1.04 + 0.018;
      const rz = rx * depthRatio + 0.018;
      const px = Math.sin(az) * rx;
      const pz = Math.cos(az) * rz;
      sPos.setXYZ(i, px, baseY, pz);
    }
    sashGeo.computeVertexNormals();
    const sashMatDouble = sashMat.clone();
    sashMatDouble.side = THREE.DoubleSide;
    // Extrudeではなく厚みリボンに見せる2層オフセットまたはDoubleSide+立体縁
    const sashFront = new THREE.Mesh(sashGeo, sashMatDouble);
    sashFront.castShadow = true;
    upperBody.add(sashFront);

    // 胸元の金縁ロゼット勲章ブローチ（サッシュの上から輝く）
    const medalY = 1.01;
    const medalZ = getTorsoRadiusProfile(medalY) * 1.04 * depthRatio + 0.030;
    const medalStar = new THREE.Mesh(createFivePointStarGeometry(0.038), mats.princeCrownFoil);
    medalStar.position.set(0.048, medalY, medalZ);
    const medalGem = new THREE.Mesh(new THREE.SphereGeometry(0.016, 14, 12), gemMat);
    medalGem.scale.set(1.0, 1.0, 0.65);
    medalGem.position.set(0.048, medalY, medalZ + 0.012);
    upperBody.add(medalStar, medalGem);

    // 5. ウエスト（y = 0.72m）の濃色革×金縁ベルト＆大ぶり宝石バックル
    const beltRx = getTorsoRadiusProfile(0.72) * 1.055;
    const beltGeo = new THREE.CylinderGeometry(beltRx, beltRx * 1.02, 0.048, 36);
    beltGeo.scale(1.0, 1.0, depthRatio * 1.02);
    const beltLeather = new THREE.Mesh(beltGeo, mats.darkApronTrim);
    beltLeather.position.y = 0.72;
    upperBody.add(beltLeather);

    const beltRimGeo = new THREE.TorusGeometry(beltRx * 1.01, 0.007, 10, 36);
    beltRimGeo.rotateX(Math.PI * 0.5);
    beltRimGeo.scale(1.0, 1.0, depthRatio * 1.02);
    const beltRimTop = new THREE.Mesh(beltRimGeo, mats.princeCrownFoil);
    beltRimTop.position.y = 0.744;
    const beltRimBot = new THREE.Mesh(beltRimGeo, mats.princeCrownFoil);
    beltRimBot.position.y = 0.696;
    upperBody.add(beltRimTop, beltRimBot);

    const buckleZ = beltRx * depthRatio * 1.03 + 0.014;
    const buckleFrame = new THREE.Mesh(
      createRoundedBoxGeometry(0.088, 0.074, 0.024, 0.008, 2, 0.4),
      mats.princeCrownFoil
    );
    buckleFrame.position.set(0, 0.72, buckleZ);
    const buckleGem = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), gemMat);
    buckleGem.scale.set(1.0, 1.18, 0.62);
    buckleGem.position.set(0, 0.72, buckleZ + 0.014);
    upperBody.add(buckleFrame, buckleGem);

    // 6. 首元の白フリル立ち襟 ＋ 胸元中央へふんわり垂れる3段プリーツの白いジャボ（胸フリルタイ y=1.03〜1.23m）
    const ruffGeo = new THREE.TorusGeometry(0.126, 0.028, 16, 36);
    ruffGeo.rotateX(Math.PI * 0.5);
    ruffGeo.scale(1.0, 1.0, 0.88);
    const rPos = ruffGeo.attributes.position;
    for (let i = 0; i < rPos.count; i++) {
      const rx = rPos.getX(i);
      const ry = rPos.getY(i);
      const rz = rPos.getZ(i);
      const ang = Math.atan2(rz, rx);
      rPos.setY(i, ry + Math.sin(ang * 14.0) * 0.012);
    }
    ruffGeo.computeVertexNormals();
    const collarRuff = new THREE.Mesh(ruffGeo, mats.princeWhiteCloth);
    collarRuff.position.y = 1.245;
    upperBody.add(collarRuff);

    // 3段プリーツの白いジャボ（胸元を華やかに明るく見せる）
    const jabotPieces = [];
    for (let jb = 0; jb < 3; jb++) {
      const jw = 0.115 - jb * 0.014;
      const jh = 0.072;
      const tierGeo = createPleatedCurtainGeometry(jw, jh, 4, 18, 8, jb * 5 + 1, false);
      tierGeo.rotateX(-0.26);
      const jy = 1.205 - jb * 0.052;
      const jz = getTorsoRadiusProfile(jy) * depthRatio + 0.013 + (2 - jb) * 0.005;
      tierGeo.translate(0, jy, jz);
      jabotPieces.push(tierGeo);
    }
    const jabotMesh = new THREE.Mesh(mergeBufferGeometries(jabotPieces, false), mats.princeWhiteCloth);
    jabotMesh.castShadow = true;
    upperBody.add(jabotMesh);

    // 背中で揺れる3D非周期ドレープマント
    const capeGeo = createPleatedCurtainGeometry(0.76, 0.86, 5, 32, 20, princeIndex * 7 + 3, false);
    const cape = new THREE.Mesh(capeGeo, mats.princeCape);
    cape.position.set(0, 0.78, -0.18);
    cape.rotation.x = 0.20;
    cape.castShadow = true;
    upperBody.add(cape);

    // 7. 「顔シール」を脱却する3Dスカルプト頭部造形（眼窩の窪み・眉弓張り出し・ぷっくり頬骨・顎先・鼻梁からの立体鼻・上まぶた＆まつ毛・唇と歯舌）
    const headBaseY = 1.435;
    const headBaseZ = 0.022;
    const headGeo = new THREE.SphereGeometry(0.204, 40, 32);
    const hPos = headGeo.attributes.position;

    for (let i = 0; i < hPos.count; i++) {
      let x = hPos.getX(i);
      let y = hPos.getY(i);
      let z = hPos.getZ(i);

      // 基本頭蓋プロポーション（下半分を幼児らしい卵型に引き締め、頭頂をふっくら）
      const yNorm = y / 0.204; // -1 .. +1
      const jawNarrow = yNorm < 0.0 ? 1.0 - Math.pow(-yNorm, 1.4) * 0.14 : 1.0 + Math.sin(yNorm * Math.PI) * 0.02;
      x *= jawNarrow * 0.97;
      y *= 1.03;
      z *= 0.95;

      if (z > 0.02) {
        // ① 左右の眼窩の窪み (-0.016m)
        const dEyeL2 = Math.pow(x + 0.068, 2) + Math.pow(y - 0.016, 2);
        const dEyeR2 = Math.pow(x - 0.068, 2) + Math.pow(y - 0.016, 2);
        const socketDip = (Math.exp(-dEyeL2 / 0.0025) + Math.exp(-dEyeR2 / 0.0025)) * 0.016;
        z -= socketDip;

        // ② 眉弓の自然な張り出し (+0.009m)
        const browBand = Math.exp(-Math.pow(y - 0.056, 2) / 0.0009) * Math.exp(-(x * x) / 0.016);
        z += browBand * 0.009;

        // ③ 鼻梁〜鼻根の隆起
        const noseBridge = Math.exp(-(x * x) / 0.0005) * Math.exp(-Math.pow(y + 0.004, 2) / 0.0022);
        z += noseBridge * 0.012;

        // ④ 頬骨〜ぷっくりほっぺの膨らみ (+0.017m)
        const cheekL2 = Math.pow(x + 0.104, 2) + Math.pow(y + 0.036, 2);
        const cheekR2 = Math.pow(x - 0.104, 2) + Math.pow(y + 0.036, 2);
        const cheekPuff = (Math.exp(-cheekL2 / 0.0036) + Math.exp(-cheekR2 / 0.0036)) * 0.017;
        z += cheekPuff;
        x += (x >= 0 ? 1 : -1) * cheekPuff * 0.45;

        // ⑤ 顎先の立体感 (+0.012m) と口下のくぼみ (-0.005m)
        const chin = Math.exp(-(x * x) / 0.0024) * Math.exp(-Math.pow(y + 0.148, 2) / 0.0018);
        const mentolabial = Math.exp(-(x * x) / 0.0020) * Math.exp(-Math.pow(y + 0.110, 2) / 0.0006);
        z += chin * 0.012 - mentolabial * 0.005;
      }

      hPos.setXYZ(i, x, y, z);
    }
    computeSmoothWeldedNormals(headGeo);

    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.set(0, headBaseY, headBaseZ);
    head.castShadow = true;
    head.receiveShadow = true;
    upperBody.add(head);

    // 眉間下から鼻先へ滑らかに隆起する立体鼻＋左右の小鼻ウィング（斜めキーライトで明確な鼻筋ハイライトと鼻下影を生成）
    const noseGroup = new THREE.Group();
    const noseBridgeMesh = new THREE.Mesh(
      createTaperedCapsuleGeometry(0.0145, 0.0095, 0.044, 16, 6),
      skinMat
    );
    noseBridgeMesh.position.set(0, headBaseY - 0.008, headBaseZ + 0.194);
    noseBridgeMesh.rotation.x = -0.46;
    noseBridgeMesh.castShadow = true;
    noseGroup.add(noseBridgeMesh);

    const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 16, 14), skinMat);
    noseTip.scale.set(1.06, 0.92, 1.05);
    noseTip.position.set(0, headBaseY - 0.025, headBaseZ + 0.212);
    noseTip.castShadow = true;
    noseGroup.add(noseTip);

    for (let s = -1; s <= 1; s += 2) {
      const nostrilWing = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 12, 10), skinMat);
      nostrilWing.position.set(s * 0.013, headBaseY - 0.028, headBaseZ + 0.203);
      noseGroup.add(nostrilWing);
    }
    upperBody.add(noseGroup);

    // 左右の立体耳
    const earGeo = new THREE.SphereGeometry(0.036, 16, 14);
    earGeo.scale(0.48, 1.12, 0.78);
    for (let s = -1; s <= 1; s += 2) {
      const ear = new THREE.Mesh(earGeo, skinMat);
      ear.position.set(s * 0.192, headBaseY - 0.005, headBaseZ - 0.004);
      ear.rotation.y = s * -0.22;
      upperBody.add(ear);
    }

    // 眼窩に収まった立体眼球（偏平率 scale.z = 0.82）＋ 上まぶたフードシェル ＋ 濃茶まつ毛アーチ（シール感ゼロ）
    const prIrisMat = mats.eyeDarkGloss.clone();
    prIrisMat.color.setHex(irisColors[princeIndex % 3]);

    const pScleraGeo = new THREE.SphereGeometry(0.034, 22, 18);
    pScleraGeo.scale(1.02, 1.08, 0.82);
    const pIrisGeo = new THREE.SphereGeometry(0.0235, 20, 16);
    pIrisGeo.scale(1.0, 1.06, 0.76);
    const pCatchGeo = new THREE.SphereGeometry(0.0076, 10, 8);
    const pLidGeo = new THREE.SphereGeometry(0.0365, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.44);
    pLidGeo.scale(1.05, 1.06, 0.86);
    const pLashGeo = new THREE.TorusGeometry(0.035, 0.0055, 10, 20, Math.PI * 0.80);

    for (let s = -1; s <= 1; s += 2) {
      const ex = s * 0.068;
      const ey = headBaseY + 0.015;
      const ez = headBaseZ + 0.168;

      const sc = new THREE.Mesh(pScleraGeo, mats.eyeScleraIvory);
      sc.position.set(ex, ey, ez);
      upperBody.add(sc);

      const ir = new THREE.Mesh(pIrisGeo, prIrisMat);
      ir.position.set(s * 0.066, ey, ez + 0.013);
      upperBody.add(ir);

      const ct = new THREE.Mesh(pCatchGeo, mats.eyeCatchlightWhite);
      ct.position.set(s * 0.066 + 0.007, ey + 0.008, ez + 0.031);
      upperBody.add(ct);

      // 肌色の上まぶたフードシェル
      const lid = new THREE.Mesh(pLidGeo, skinMat);
      lid.position.set(ex, ey + 0.002, ez);
      lid.rotation.x = -0.24;
      lid.rotation.z = s * 0.06;
      lid.castShadow = true;
      upperBody.add(lid);

      // まつ毛リムアーチ
      const lash = new THREE.Mesh(pLashGeo, mats.eyeDarkGloss);
      lash.position.set(ex, ey + 0.001, ez + 0.022);
      lash.rotation.z = Math.PI * 0.10;
      upperBody.add(lash);
    }

    // 歌唱に合わせて動く立体眉（眉弓の上に配置）
    const brows = [];
    const pBrowGeo = new THREE.TorusGeometry(0.033, 0.0062, 10, 16, Math.PI * 0.70);
    for (let s = -1; s <= 1; s += 2) {
      const br = new THREE.Mesh(pBrowGeo, hairMat);
      br.position.set(s * 0.068, headBaseY + 0.056, headBaseZ + 0.188);
      br.rotation.z = Math.PI * 0.15 - s * 0.07;
      upperBody.add(br);
      brows.push(br);
    }

    // スカルプト膨らみに沿わせた自然なローズほっぺ
    const pCheekGeo = new THREE.SphereGeometry(0.030, 18, 14);
    pCheekGeo.scale(1.10, 0.76, 0.28);
    for (let s = -1; s <= 1; s += 2) {
      const ch = new THREE.Mesh(pCheekGeo, mats.childCheekRose);
      ch.position.set(s * 0.106, headBaseY - 0.032, headBaseZ + 0.169);
      ch.rotation.y = s * 0.46;
      ch.rotation.x = 0.12;
      upperBody.add(ch);
    }

    // 2パーツ立体唇（上唇の山＋ふっくら下唇）＋ 白い上前歯 ＋ 赤い舌 ＋ 暗色口腔
    const mouth = new THREE.Group();
    mouth.position.set(0, headBaseY - 0.074, headBaseZ + 0.186);

    const mCavity = new THREE.Mesh(new THREE.SphereGeometry(0.030, 18, 14), mats.characterMouthCavity);
    mCavity.scale.set(1.10, 0.96, 0.48);
    mCavity.position.z = -0.006;
    mouth.add(mCavity);

    const pTeeth = new THREE.Mesh(
      createRoundedBoxGeometry(0.028, 0.0095, 0.007, 0.002, 2, 0.2),
      mats.characterToothIvory
    );
    pTeeth.position.set(0, 0.015, 0.003);
    mouth.add(pTeeth);

    const pTongue = new THREE.Mesh(new THREE.SphereGeometry(0.017, 12, 10), mats.characterTongueCoral);
    pTongue.scale.set(1.12, 0.58, 0.55);
    pTongue.position.set(0, -0.014, 0.001);
    mouth.add(pTongue);

    const upperLip = new THREE.Mesh(
      new THREE.TorusGeometry(0.030, 0.0086, 12, 20, Math.PI * 0.96),
      mats.characterLipRose
    );
    upperLip.scale.set(1.08, 0.85, 0.85);
    upperLip.position.set(0, 0.002, 0.004);
    upperLip.rotation.z = Math.PI * 0.02;

    const lowerLip = new THREE.Mesh(
      new THREE.TorusGeometry(0.029, 0.0096, 12, 20, Math.PI * 0.96),
      mats.characterLipRose
    );
    lowerLip.scale.set(1.08, 0.92, 0.88);
    lowerLip.position.set(0, -0.002, 0.005);
    lowerLip.rotation.z = Math.PI * 1.02;
    mouth.add(upperLip, lowerLip);
    upperBody.add(mouth);

    // 8. 3人それぞれのボリューム立体ウィッグ＆密着フルールドリス王冠
    const wigPieces = [];
    const wigDome = new THREE.SphereGeometry(0.214, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.66);
    wigDome.scale(0.98, 1.02, 0.96);
    wigDome.rotateX(-0.42);
    wigDome.translate(0, headBaseY + 0.012, headBaseZ - 0.020);
    wigPieces.push(wigDome);

    for (let s = -1; s <= 1; s += 2) {
      const sideLock = createTaperedCapsuleGeometry(0.018, 0.032, 0.12, 12, 5);
      sideLock.scale(0.68, 1.0, 1.1);
      sideLock.rotateX(0.18);
      sideLock.translate(s * 0.184, headBaseY + 0.008, headBaseZ + 0.072);
      wigPieces.push(sideLock);
    }

    if (princeIndex % 3 === 0) {
      for (let b = 0; b < 7; b++) {
        const t = b / 6;
        const sweep = createTaperedCapsuleGeometry(0.016, 0.030, 0.115, 12, 5);
        sweep.scale(1.22, 1.0, 0.62);
        sweep.rotateZ(0.42 - t * 0.28);
        sweep.rotateX(0.32);
        sweep.translate(-0.11 + t * 0.22, headBaseY + 0.105 - t * 0.024, headBaseZ + 0.158 - Math.abs(t - 0.5) * 0.045);
        wigPieces.push(sweep);
      }
      for (let s = -1; s <= 1; s += 2) {
        const nape = createTaperedCapsuleGeometry(0.022, 0.034, 0.095, 12, 4);
        nape.rotateZ(s * 0.35);
        nape.translate(s * 0.12, headBaseY - 0.11, headBaseZ - 0.155);
        wigPieces.push(nape);
      }
    } else if (princeIndex % 3 === 1) {
      for (let b = -3; b <= 3; b++) {
        const ang = b * 0.24;
        const bobLock = createTaperedCapsuleGeometry(0.022, 0.032, 0.105, 12, 5);
        bobLock.scale(1.25, 1.0, 0.65);
        bobLock.rotateY(ang);
        bobLock.rotateX(0.28);
        bobLock.translate(Math.sin(ang) * 0.182, headBaseY + 0.100, headBaseZ + Math.cos(ang) * 0.162);
        wigPieces.push(bobLock);
      }
      const backBob = new THREE.SphereGeometry(0.192, 20, 14, Math.PI * 0.75, Math.PI * 1.5, Math.PI * 0.25, Math.PI * 0.55);
      backBob.translate(0, headBaseY - 0.02, headBaseZ - 0.032);
      wigPieces.push(backBob);
    } else {
      for (let c = 0; c < 11; c++) {
        const ang = -1.75 + (c / 10) * 3.5;
        const rCurl = 0.042 + (c % 2) * 0.008;
        const curl = new THREE.SphereGeometry(rCurl, 14, 12);
        const cy = headBaseY + 0.105 - (Math.abs(ang) > 1.0 ? 0.08 : (c % 2) * 0.016);
        curl.translate(Math.sin(ang) * 0.184, cy, headBaseZ + Math.cos(ang) * 0.165);
        wigPieces.push(curl);
      }
    }
    const wigMesh = new THREE.Mesh(mergeBufferGeometries(wigPieces, false), hairMat);
    wigMesh.castShadow = true;
    upperBody.add(wigMesh);

    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, headBaseY + 0.104, headBaseZ - 0.014);
    crownGroup.rotation.x = -0.07;

    const cushionGeo = new THREE.SphereGeometry(0.162, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.58);
    cushionGeo.scale(1.0, 0.68, 1.0);
    const cushionCap = new THREE.Mesh(cushionGeo, mats.velvetCurtain);
    cushionCap.position.y = -0.012;
    crownGroup.add(cushionCap);

    const bandR = 0.166;
    const crownGoldPieces = [];
    const crownGemPieces = [];
    crownGoldPieces.push(new THREE.CylinderGeometry(bandR * 1.02, bandR, 0.088, 32, 1, false));

    const rimRingGeo = new THREE.TorusGeometry(bandR * 1.015, 0.011, 14, 36);
    rimRingGeo.rotateX(Math.PI * 0.5);
    const botRim = rimRingGeo.clone();
    botRim.translate(0, -0.042, 0);
    const topRim = rimRingGeo.clone();
    topRim.scale(1.015, 1.0, 1.015);
    topRim.translate(0, 0.042, 0);
    crownGoldPieces.push(botRim, topRim);

    const fleurGeo = createFleurDeLisCrownSpikeGeometry();
    const cabochonGeo = new THREE.SphereGeometry(0.020, 16, 12);
    cabochonGeo.scale(0.95, 1.18, 0.62);
    const bezelCupGeo = new THREE.TorusGeometry(0.020, 0.0045, 10, 16);
    bezelCupGeo.scale(0.95, 1.18, 1.0);

    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const sx = Math.sin(a);
      const cz = Math.cos(a);

      const spG = fleurGeo.clone();
      spG.rotateX(-0.10);
      spG.rotateY(a);
      spG.translate(sx * (bandR * 0.99), 0.038, cz * (bandR * 0.99));
      crownGoldPieces.push(spG);

      const gx = sx * (bandR + 0.008);
      const gz = cz * (bandR + 0.008);
      const gmG = cabochonGeo.clone();
      gmG.rotateY(a);
      gmG.translate(gx, 0.002, gz);
      crownGemPieces.push(gmG);

      const bzG = bezelCupGeo.clone();
      bzG.rotateY(a);
      bzG.translate(gx, 0.002, gz);
      crownGoldPieces.push(bzG);
    }
    const crownGoldMesh = new THREE.Mesh(mergeBufferGeometries(crownGoldPieces, false), mats.princeCrownFoil);
    crownGoldMesh.castShadow = true;
    crownGroup.add(crownGoldMesh, new THREE.Mesh(mergeBufferGeometries(crownGemPieces, false), gemMat));
    upperBody.add(crownGroup);

    // 9. 胴体と同化しない「2色切り替えスラッシュド・パフ＆白ブラウス前腕」＋ 外開きオペラ独唱ジェスチャー腕
    const arms = [];
    // 内側の白いインナーパフ球（縦スリットからぷっくり覗く）
    const innerWhitePuffGeo = new THREE.SphereGeometry(0.088, 20, 16);
    innerWhitePuffGeo.scale(1.02, 0.94, 1.02);
    // 外側のジャケット色スラッシュド・リブ5本
    const slashRibPieces = [];
    const ribArcGeo = new THREE.TorusGeometry(0.084, 0.020, 10, 18, Math.PI * 0.85);
    for (let rb = 0; rb < 5; rb++) {
      const a = (rb / 5) * Math.PI * 2;
      const rg = ribArcGeo.clone();
      rg.rotateZ(-Math.PI * 0.42);
      rg.rotateY(a);
      slashRibPieces.push(rg);
    }
    const slashedOuterGeo = mergeBufferGeometries(slashRibPieces, false);

    const upperArmGeo = createTaperedCapsuleGeometry(0.043, 0.050, 0.165, 22, 6);
    const foreArmWhiteGeo = createTaperedCapsuleGeometry(0.040, 0.047, 0.165, 22, 6);
    const goldCuffBandGeo = new THREE.TorusGeometry(0.042, 0.010, 10, 20);
    goldCuffBandGeo.rotateX(Math.PI * 0.5);
    const wristRuffGeo = new THREE.CylinderGeometry(0.056, 0.038, 0.044, 20, 1, true);
    const glovePalmGeo = new THREE.SphereGeometry(0.043, 18, 16);
    glovePalmGeo.scale(0.95, 1.12, 0.58);
    const fingerBaseGeo = createTaperedCapsuleGeometry(0.0075, 0.009, 0.038, 10, 4);
    const gloveThumbGeo = createTaperedCapsuleGeometry(0.0085, 0.010, 0.032, 10, 4);

    for (let s = -1; s <= 1; s += 2) {
      // 肩のスラッシュド2色パフスリーブ
      const puffWhite = new THREE.Mesh(innerWhitePuffGeo, mats.princeWhiteCloth);
      puffWhite.position.set(s * 0.228, 1.148, 0.018);
      upperBody.add(puffWhite);

      const puffSlashed = new THREE.Mesh(slashedOuterGeo, tunicMat);
      puffSlashed.position.set(s * 0.228, 1.148, 0.018);
      puffSlashed.castShadow = true;
      upperBody.add(puffSlashed);

      // 外側斜め前へ堂々と広げて歌うオペラ独唱ポーズ（shoulderPiv.rotation.z = s * 0.48, elbowPiv.rotation.z = s * 0.18）
      const shoulderPiv = new THREE.Group();
      shoulderPiv.position.set(s * 0.232, 1.135, 0.024);
      shoulderPiv.rotation.z = s * 0.48;
      shoulderPiv.rotation.x = -0.36;

      const uArm = new THREE.Mesh(upperArmGeo, tunicMat);
      uArm.position.set(0, -0.09, 0);
      uArm.castShadow = true;
      shoulderPiv.add(uArm);

      const elbowPiv = new THREE.Group();
      elbowPiv.position.set(0, -0.182, 0);
      elbowPiv.rotation.x = -0.62;
      elbowPiv.rotation.z = s * 0.18; // 内側に畳み込まず外側へ広げて腕〜5本指手袋のシルエットを完全分離！
      shoulderPiv.add(elbowPiv);

      // 前腕は明るい白ブラウス袖に切り替えてジャケット胴体との色対比を最大化
      const fArm = new THREE.Mesh(foreArmWhiteGeo, mats.princeWhiteCloth);
      fArm.position.set(0, -0.088, 0);
      fArm.castShadow = true;
      elbowPiv.add(fArm);

      const elbowGoldRing = new THREE.Mesh(goldCuffBandGeo, mats.princeCrownFoil);
      elbowGoldRing.position.set(0, -0.010, 0);
      elbowPiv.add(elbowGoldRing);

      const wristGoldRing = new THREE.Mesh(goldCuffBandGeo, mats.princeCrownFoil);
      wristGoldRing.scale.setScalar(0.92);
      wristGoldRing.position.set(0, -0.158, 0);
      elbowPiv.add(wristGoldRing);

      const cuff = new THREE.Mesh(wristRuffGeo, mats.princeWhiteCloth);
      cuff.position.set(0, -0.178, 0);
      elbowPiv.add(cuff);

      const handPieces = [glovePalmGeo.clone()];
      const thG = gloveThumbGeo.clone();
      thG.rotateX(-0.25);
      thG.rotateZ(s * 0.68);
      thG.translate(-s * 0.035, 0.012, 0.014);
      handPieces.push(thG);

      for (let fg = 0; fg < 4; fg++) {
        const spread = (fg - 1.5) * 0.16;
        const lenMul = fg === 1 || fg === 2 ? 1.08 : 0.92;
        const fG = fingerBaseGeo.clone();
        fG.scale(1, lenMul, 1);
        fG.rotateX(-0.22);
        fG.rotateZ(spread);
        fG.translate((fg - 1.5) * 0.016, -0.045, 0.008 + Math.abs(fg - 1.5) * -0.003);
        handPieces.push(fG);
      }
      const handMesh = new THREE.Mesh(mergeBufferGeometries(handPieces, false), mats.princeWhiteCloth);
      handMesh.position.set(0, -0.225, 0.008);
      handMesh.rotation.y = s * 0.25;
      handMesh.castShadow = true;
      elbowPiv.add(handMesh);

      upperBody.add(shoulderPiv);
      arms.push(shoulderPiv);
    }

    return {
      root: root,
      upperBody: upperBody,
      mouth: mouth,
      brows: brows,
      headBaseY: headBaseY,
      cape: cape,
      arms: arms,
      crownGroup: crownGroup
    };
  }

  // 過負荷破綻時に袖から飛び出してくる黒子先生
  function createKurokoTeacherCharacter(mats) {
    const root = new THREE.Group();
    const torsoPts = [
      new THREE.Vector2(0.006, 0.30),
      new THREE.Vector2(0.28, 0.30),
      new THREE.Vector2(0.25, 0.80),
      new THREE.Vector2(0.21, 0.95),
      new THREE.Vector2(0.27, 1.30),
      new THREE.Vector2(0.01, 1.35)
    ];
    const body = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 28), mats.kurokoTeacherCloth);
    body.castShadow = true;
    root.add(body);

    const legGeo = createTaperedCapsuleGeometry(0.048, 0.055, 0.24, 18, 5);
    const tabiGeo = createRoundedBoxGeometry(0.095, 0.055, 0.175, 0.02, 3, 0.5);
    for (let s = -1; s <= 1; s += 2) {
      const leg = new THREE.Mesh(legGeo, mats.kurokoTeacherCloth);
      leg.position.set(s * 0.11, 0.17, 0);
      root.add(leg);
      const tabi = new THREE.Mesh(tabiGeo, mats.kurokoTeacherCloth);
      tabi.position.set(s * 0.11, 0.028, 0.03);
      root.add(tabi);
    }

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 26, 22), mats.kurokoTeacherCloth);
    head.position.y = 1.53;
    head.castShadow = true;
    root.add(head);

    const veil = new THREE.Mesh(
      createPleatedCurtainGeometry(0.28, 0.27, 3, 14, 10, 19, false),
      mats.kurokoTeacherCloth
    );
    veil.position.set(0, 1.51, 0.185);
    root.add(veil);

    const arms = [];
    const armGeo = createTaperedCapsuleGeometry(0.046, 0.056, 0.36, 22, 5);
    const handGeo = new THREE.SphereGeometry(0.046, 16, 14);
    const clapperGeo = createRoundedBoxGeometry(0.068, 0.32, 0.068, 0.014, 3, 0.8);

    for (let s = -1; s <= 1; s += 2) {
      const piv = new THREE.Group();
      piv.position.set(s * 0.25, 1.26, 0.08);
      const arm = new THREE.Mesh(armGeo, mats.kurokoTeacherCloth);
      arm.position.set(s * 0.12, 0.16, 0.06);
      arm.rotation.z = s * -0.55;
      arm.castShadow = true;
      piv.add(arm);

      const hand = new THREE.Mesh(handGeo, mats.childSkinBisque);
      hand.position.set(s * 0.20, 0.31, 0.10);
      piv.add(hand);

      const clapper = new THREE.Mesh(clapperGeo, mats.rawLauanFrameWood);
      clapper.position.set(s * 0.21, 0.39, 0.12);
      clapper.rotation.z = s * 0.68;
      clapper.castShadow = true;
      piv.add(clapper);

      root.add(piv);
      arms.push(piv);
    }

    root.visible = false;
    return { root: root, arms: arms };
  }

  // 客席最前列の三脚付き公式ビデオカメラ
  function createOfficialTripodCamera(mats) {
    const root = new THREE.Group();

    const legGeo = new THREE.CylinderGeometry(0.030, 0.020, 1.95, 24);
    const footPadGeo = new THREE.CylinderGeometry(0.042, 0.048, 0.026, 16);
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 + Math.PI * 0.33;
      const leg = new THREE.Mesh(legGeo, mats.darkSteelRigging);
      leg.position.set(Math.sin(ang) * 0.32, 0.88, Math.cos(ang) * 0.32);
      leg.rotation.z = -Math.sin(ang) * 0.22;
      leg.rotation.x = Math.cos(ang) * 0.22;
      root.add(leg);

      const pad = new THREE.Mesh(footPadGeo, mats.casterRubberBlackMat);
      pad.position.set(Math.sin(ang) * 0.52, 0.013, Math.cos(ang) * 0.52);
      root.add(pad);
    }

    const headPivot = new THREE.Group();
    headPivot.position.y = 1.84;
    root.add(headPivot);

    const panBar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.38, 14), mats.darkSteelRigging);
    panBar.position.set(0.12, -0.14, 0.36);
    panBar.rotation.x = 0.72;
    panBar.rotation.z = -0.22;
    headPivot.add(panBar);

    const bodyGeo = createRoundedBoxGeometry(0.36, 0.28, 0.56, 0.042, 4, 1.2);
    const body = new THREE.Mesh(bodyGeo, mats.darkSteelRigging);
    body.castShadow = true;
    headPivot.add(body);

    const micGeo = createTaperedCapsuleGeometry(0.024, 0.024, 0.24, 16, 4);
    micGeo.rotateX(Math.PI * 0.5);
    const mic = new THREE.Mesh(micGeo, mats.casterRubberBlackMat);
    mic.position.set(0, 0.19, -0.12);
    headPivot.add(mic);

    const barrelPts = [
      new THREE.Vector2(0.005, 0.0),
      new THREE.Vector2(0.11, 0.0),
      new THREE.Vector2(0.115, 0.18),
      new THREE.Vector2(0.148, 0.32),
      new THREE.Vector2(0.148, 0.39),
      new THREE.Vector2(0.126, 0.39),
      new THREE.Vector2(0.005, 0.37)
    ];
    const barrelGeo = new THREE.LatheGeometry(barrelPts, 32);
    barrelGeo.rotateX(-Math.PI * 0.5);
    const barrel = new THREE.Mesh(barrelGeo, mats.brushedBrass);
    barrel.position.set(0, 0.02, -0.26);
    headPivot.add(barrel);

    const glassGeo = new THREE.SphereGeometry(0.118, 28, 24);
    glassGeo.scale(1, 1, 0.30);
    const lensGlass = new THREE.Mesh(glassGeo, mats.cameraOpticalLens);
    lensGlass.position.set(0, 0.02, -0.63);
    headPivot.add(lensGlass);

    const lcdPivot = new THREE.Group();
    lcdPivot.position.set(-0.18, 0.02, 0.05);
    const lcdFrame = new THREE.Mesh(
      createRoundedBoxGeometry(0.26, 0.17, 0.03, 0.012, 3, 0.8),
      mats.darkSteelRigging
    );
    lcdFrame.position.x = -0.14;
    lcdPivot.add(lcdFrame);
    headPivot.add(lcdPivot);

    const tallyMat = new THREE.MeshStandardMaterial({
      name: 'mat_camera_red_tally_led',
      map: mats.cameraOpticalLens.map,
      normalMap: mats.cameraOpticalLens.normalMap,
      normalScale: new THREE.Vector2(0.08, 0.08),
      roughnessMap: mats.cameraOpticalLens.roughnessMap,
      color: 0xff2b3d,
      emissive: 0xff1e32,
      emissiveIntensity: 1.5,
      roughness: 1.0,
      metalness: 0.1
    });
    const tallyLed = new THREE.Mesh(new THREE.SphereGeometry(0.030, 24, 20), tallyMat);
    tallyLed.position.set(0.11, 0.16, -0.18);
    headPivot.add(tallyLed);

    const charm = createFivePetalFlowerGroup(mats, 0.48);
    charm.position.set(0.21, -0.06, 0.16);
    charm.rotation.y = 0.45;
    headPivot.add(charm);

    return {
      root: root,
      headPivot: headPivot,
      lcdPivot: lcdPivot,
      tallyLed: tallyLed,
      tallyMat: tallyMat,
      lensGlass: lensGlass
    };
  }

  // =========================================================================
  // 【弱点4根絶】舞台右手前の「S字蛇行木枠土手・2層波うねり半透明水面・太鼓橋・ガマの穂」立体大道具セット
  // =========================================================================
  function createHandcraftedBrookScenerySet(mats, PAL, lightingSys) {
    const brookGroup = new THREE.Group();
    brookGroup.position.set(3.12, 0.0, 3.56);

    const halfL = 1.70; // 全長 3.40m (-1.70 .. +1.70m)
    const outerHalfW = 0.295; // 外幅 0.59m
    const innerHalfW = 0.220; // 水路内幅 0.44m
    const frameH = 0.094;

    function zCenter(x) {
      return Math.sin(x * 1.45) * 0.09;
    }

    // 1. S字蛇行にタイトに沿った濃色接地AOリボン（y = 0.006m, opacity: 0.68：矩形のはみ出しゼロ）
    const aoSegs = 40;
    const aoGeo = new THREE.PlaneGeometry(1, 1, aoSegs, 1);
    const aoPos = aoGeo.attributes.position;
    for (let i = 0; i < aoPos.count; i++) {
      const u = aoPos.getX(i) + 0.5;
      const side = aoPos.getY(i) * 2.0; // -1 .. +1
      const x = (u - 0.5) * (halfL * 2.0 + 0.14);
      const z = zCenter(THREE.MathUtils.clamp(x, -halfL, halfL)) + side * (outerHalfW + 0.055);
      aoPos.setXYZ(i, x, 0.006, z);
    }
    aoGeo.computeVertexNormals();
    const brookAoMat = lightingSys.aoMatShared.clone();
    brookAoMat.opacity = 0.68;
    const brookAoMesh = new THREE.Mesh(aoGeo, brookAoMat);
    brookAoMesh.renderOrder = 1;
    brookGroup.add(brookAoMesh);

    // 2. 厚みのあるS字木製大道具トラフ外枠（底面 y=0.000m 完全接地、前面立ち上がり高さ 0.094m ＋ 下端幅木モールディング ＋ 真鍮隅金具4箇所）
    const outerShape = new THREE.Shape();
    const curveSteps = 36;
    for (let i = 0; i <= curveSteps; i++) {
      const x = -halfL + (i / curveSteps) * (halfL * 2.0);
      const z = zCenter(x) + outerHalfW;
      if (i === 0) outerShape.moveTo(x, -z);
      else outerShape.lineTo(x, -z);
    }
    for (let i = curveSteps; i >= 0; i--) {
      const x = -halfL + (i / curveSteps) * (halfL * 2.0);
      const z = zCenter(x) - outerHalfW;
      outerShape.lineTo(x, -z);
    }
    outerShape.closePath();

    // 中央をくり抜いた中空トラフ枠穴
    const holePath = new THREE.Path();
    const inEndL = halfL - 0.085;
    for (let i = 0; i <= curveSteps; i++) {
      const x = -inEndL + (i / curveSteps) * (inEndL * 2.0);
      const z = zCenter(x) - innerHalfW;
      if (i === 0) holePath.moveTo(x, -z);
      else holePath.lineTo(x, -z);
    }
    for (let i = curveSteps; i >= 0; i--) {
      const x = -inEndL + (i / curveSteps) * (inEndL * 2.0);
      const z = zCenter(x) + innerHalfW;
      holePath.lineTo(x, -z);
    }
    holePath.closePath();
    outerShape.holes.push(holePath);

    const troughFrameGeo = new THREE.ExtrudeGeometry(outerShape, {
      depth: frameH,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.006,
      bevelThickness: 0.006,
      curveSegments: 8
    });
    troughFrameGeo.rotateX(-Math.PI * 0.5);
    troughFrameGeo.translate(0, 0.006, 0);
    troughFrameGeo.computeVertexNormals();
    applyWorldBoxUVs(troughFrameGeo, 1.6, 1.6);

    const troughFrameMesh = new THREE.Mesh(troughFrameGeo, mats.darkApronTrim);
    troughFrameMesh.castShadow = true;
    troughFrameMesh.receiveShadow = true;
    brookGroup.add(troughFrameMesh);

    // 客席側から直接見える前面の下端幅木モールディングレール（木工大道具の接地感を強調）
    const moldingPieces = [];
    const moldSegLen = (halfL * 2.0) / 24;
    const moldSegBase = createRoundedBoxGeometry(moldSegLen * 1.08, 0.026, 0.024, 0.004, 2, 0.8);
    for (let m = 0; m < 24; m++) {
      const x0 = -halfL + (m + 0.5) * moldSegLen;
      const z0 = zCenter(x0) + outerHalfW + 0.009;
      const dzdx = 1.45 * 0.09 * Math.cos(x0 * 1.45);
      const mg = moldSegBase.clone();
      mg.rotateY(-Math.atan(dzdx));
      mg.translate(x0, 0.013, z0);
      moldingPieces.push(mg);
    }
    const moldingMesh = new THREE.Mesh(mergeBufferGeometries(moldingPieces, false), mats.brookBankEarthMat);
    moldingMesh.castShadow = true;
    brookGroup.add(moldingMesh);

    // 4隅の真鍮L字コーナー補強金具
    const cornerPieces = [];
    const bracketBox = createRoundedBoxGeometry(0.065, 0.082, 0.065, 0.006, 2, 0.4);
    const cornerXs = [-halfL + 0.02, halfL - 0.02];
    const cornerSides = [-1, 1];
    for (let cx of cornerXs) {
      for (let cs of cornerSides) {
        const bg = bracketBox.clone();
        bg.translate(cx, 0.046, zCenter(cx) + cs * (outerHalfW - 0.02));
        cornerPieces.push(bg);
      }
    }
    const brassCorners = new THREE.Mesh(mergeBufferGeometries(cornerPieces, false), mats.brushedBrass);
    brassCorners.castShadow = true;
    brookGroup.add(brassCorners);

    // 3. 掘り込まれた暗色川底メッシュ（y = 0.028m、中央が深い藍青緑 brookBedDeep・岸際が浅瀬色 brookBedShallow）＋ 水底沈み石5個
    const bedSegX = 44;
    const bedSegZ = 12;
    const bedGeo = new THREE.PlaneGeometry(1, 1, bedSegX, bedSegZ);
    const bedPos = bedGeo.attributes.position;
    const bedCols = new Float32Array(bedPos.count * 3);
    const colDeep = new THREE.Color(PAL.brookBedDeep.hex);
    const colShallow = new THREE.Color(PAL.brookBedShallow.hex);
    const tmpBedC = new THREE.Color();

    for (let i = 0; i < bedPos.count; i++) {
      const u = bedPos.getX(i) + 0.5;       // 0..1
      const v = bedPos.getY(i) * 2.0;       // -1..+1
      const x = (u - 0.5) * (inEndL * 2.0);
      const z = zCenter(x) + v * (innerHalfW + 0.012);
      const dishY = 0.024 + v * v * 0.014;  // 中央が低く窪んだ川底断面
      bedPos.setXYZ(i, x, dishY, z);

      const bankMix = Math.pow(Math.abs(v), 1.4);
      tmpBedC.copy(colDeep).lerp(colShallow, bankMix);
      bedCols[i * 3] = tmpBedC.r;
      bedCols[i * 3 + 1] = tmpBedC.g;
      bedCols[i * 3 + 2] = tmpBedC.b;
    }
    bedGeo.setAttribute('color', new THREE.BufferAttribute(bedCols, 3));
    bedGeo.computeVertexNormals();
    const bedMesh = new THREE.Mesh(bedGeo, mats.brookBedTroughMat);
    bedMesh.receiveShadow = true;
    brookGroup.add(bedMesh);

    // 4. 土手縁(0.10m+)より約4cm低く窪んだ 3D波うねり半透明高反射水面（y = 0.064m, 48×16分割、毎フレーム頂点波脈動）
    const waterSegX = 48;
    const waterSegZ = 16;
    const waterGeo = new THREE.PlaneGeometry(1, 1, waterSegX, waterSegZ);
    const wPos = waterGeo.attributes.position;
    const wUvs = waterGeo.attributes.uv;
    const waterBaseCoords = new Float32Array(wPos.count * 3);

    for (let i = 0; i < wPos.count; i++) {
      const u = wPos.getX(i) + 0.5;
      const v = wPos.getY(i) * 2.0; // -1..+1
      const x = (u - 0.5) * (inEndL * 2.0);
      const z = zCenter(x) + v * (innerHalfW + 0.006);
      waterBaseCoords[i * 3] = x;
      waterBaseCoords[i * 3 + 1] = u;
      waterBaseCoords[i * 3 + 2] = z;

      const wave0 =
        Math.sin(x * 5.2 + v * 2.4) * 0.007 +
        Math.cos(x * 8.6 - v * 3.8) * 0.005;
      const edgeDamp = 1.0 - Math.pow(Math.abs(v), 3.0) * 0.65;
      wPos.setXYZ(i, x, 0.064 + wave0 * edgeDamp, z);
      wUvs.setXY(i, u * 2.4, (v + 1.0) * 0.5);
    }
    waterGeo.computeVertexNormals();

    const waterMesh = new THREE.Mesh(waterGeo, mats.stageBrookWaterProp);
    waterMesh.receiveShadow = true;
    waterMesh.renderOrder = 2;
    brookGroup.add(waterMesh);

    // 水面の波頭に添えた銀モール／白フェルトの立体波しぶきカールリボン4本（y = 0.074m）
    const foamPieces = [];
    const foamOffsets = [-1.08, -0.72, 0.34, 0.98];
    for (let f = 0; f < foamOffsets.length; f++) {
      const fx0 = foamOffsets[f];
      for (let seg = 0; seg < 7; seg++) {
        const sx = fx0 + (seg / 6) * 0.34;
        const sz = zCenter(sx) + Math.sin(seg * 0.9 + f * 2.0) * 0.065 + (f % 2 === 0 ? -0.04 : 0.04);
        const cap = createTaperedCapsuleGeometry(0.007, 0.005, 0.062, 8, 3);
        cap.rotateZ(Math.PI * 0.48);
        cap.rotateY(Math.cos(seg * 0.8) * 0.35);
        cap.translate(sx, 0.074 + Math.sin(seg * 1.1) * 0.004, sz);
        foamPieces.push(cap);
      }
    }
    brookGroup.add(new THREE.Mesh(mergeBufferGeometries(foamPieces, false), mats.waterFoamRibbonMat));

    // 5. 木枠上縁に沿う3トーン川石26個（高さ 0.05〜0.11m）＋ 水底沈み石5個 ＋ 羊毛フェルト苔マウンド14個
    const stoneToneCols = [
      new THREE.Color(global.StagePaletteAndTextures.oklch(0.66, 0.028, 78).hex),
      new THREE.Color(global.StagePaletteAndTextures.oklch(0.56, 0.022, 235).hex),
      new THREE.Color(global.StagePaletteAndTextures.oklch(0.48, 0.036, 60).hex)
    ];
    const pebblePieces = [];
    const mossPieces = [];

    // 太鼓橋が架かる x = -0.35m 付近の両岸橋台を避けつつ両岸上縁を隙間なく埋める26個
    for (let p = 0; p < 26; p++) {
      const bankSide = p < 13 ? 1 : -1;
      const idxInSide = p % 13;
      const px = -halfL + 0.12 + (idxInSide / 12) * (halfL * 2.0 - 0.24) + (detHash(p, 61) - 0.5) * 0.06;
      // 太鼓橋のたもと (-0.54..-0.16) は石を少し低く横に逃がす
      const nearBridge = Math.abs(px + 0.35) < 0.21;
      const pz = zCenter(px) + bankSide * (innerHalfW + 0.048) + (detHash(p, 63) - 0.5) * 0.018;
      const radP = nearBridge ? 0.040 : (0.052 + (p % 3) * 0.015);

      const peb = new THREE.IcosahedronGeometry(radP, 2);
      peb.scale(1.32, nearBridge ? 0.45 : (0.62 + detHash(p, 67) * 0.28), 0.94);
      peb.rotateY(detHash(p, 65) * 3.14);
      peb.rotateZ((detHash(p, 69) - 0.5) * 0.25);
      computeSmoothWeldedNormals(peb);
      peb.translate(px, frameH + radP * 0.24, pz);
      paintGeometryColor(peb, stoneToneCols[p % 3]);
      pebblePieces.push(peb);

      if (p % 2 === 0 && !nearBridge) {
        const ms = getDisplacedFeltPuffGeometry(p).clone();
        ms.scale(0.088, 0.056, 0.076);
        ms.translate(px + (bankSide * 0.02), frameH + 0.026, pz);
        mossPieces.push(ms);
      }
    }

    // 川底に透けて見える沈み小石5個
    for (let sb = 0; sb < 5; sb++) {
      const sx = -1.25 + sb * 0.62;
      const sz = zCenter(sx) + (sb % 2 === 0 ? 0.05 : -0.05);
      const subPeb = new THREE.IcosahedronGeometry(0.042, 1);
      subPeb.scale(1.25, 0.48, 0.95);
      computeSmoothWeldedNormals(subPeb);
      subPeb.translate(sx, 0.034, sz);
      paintGeometryColor(subPeb, stoneToneCols[1]);
      pebblePieces.push(subPeb);
    }

    const pebbleBorderMesh = new THREE.Mesh(mergeBufferGeometries(pebblePieces, true), mats.brookPebbleStoneMat);
    pebbleBorderMesh.castShadow = true;
    pebbleBorderMesh.receiveShadow = true;
    const mossBorderMesh = new THREE.Mesh(mergeBufferGeometries(mossPieces, false), mats.feltFoliageMoss);
    mossBorderMesh.castShadow = true;
    brookGroup.add(pebbleBorderMesh, mossBorderMesh);

    // 6. 小川を跨ぐ「小さな朱塗り欄干×白木デッキのミニ太鼓橋」（ローカル x = -0.35m、スパン 0.62m、幅 0.38m、アーチ頂点 y = 0.22m）
    const bridgeX = -0.35;
    const bridgeZ = zCenter(bridgeX);
    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(bridgeX, 0.0, bridgeZ);
    brookGroup.add(bridgeGroup);

    const bridgeSpan = 0.62;
    const bridgeW = 0.38;
    const deckWoodPieces = [];
    const vermilionPieces = [];
    const brassCapPieces = [];

    function bridgeArchY(zRel) {
      // zRel: -0.31 .. +0.31 → 両端 y=0.098m(土手上縁), 中央頂点 y=0.225m
      const norm = zRel / (bridgeSpan * 0.5);
      return 0.098 + Math.max(0, 1.0 - norm * norm) * 0.127;
    }

    // 左右2本の反り桁（アーチストリンガー梁：朱塗り）
    for (let s = -1; s <= 1; s += 2) {
      const beamSegs = 12;
      const segL = bridgeSpan / beamSegs;
      const beamBox = createRoundedBoxGeometry(0.032, 0.036, segL * 1.10, 0.005, 2, 0.6);
      for (let k = 0; k < beamSegs; k++) {
        const z0 = -bridgeSpan * 0.5 + (k + 0.5) * segL;
        const y0 = bridgeArchY(z0) - 0.018;
        const slope = (-2.0 * z0 / Math.pow(bridgeSpan * 0.5, 2)) * 0.127;
        const bg = beamBox.clone();
        bg.rotateX(Math.atan(slope));
        bg.translate(s * (bridgeW * 0.5 - 0.025), y0, z0);
        vermilionPieces.push(bg);
      }
    }

    // 白木ラワン板張りの反りデッキ踏み板11枚
    const deckPlankCount = 11;
    const plankBase = createRoundedBoxGeometry(bridgeW, 0.020, 0.048, 0.004, 2, 0.8);
    for (let p = 0; p < deckPlankCount; p++) {
      const z0 = -bridgeSpan * 0.46 + (p / (deckPlankCount - 1)) * (bridgeSpan * 0.92);
      const y0 = bridgeArchY(z0);
      const slope = (-2.0 * z0 / Math.pow(bridgeSpan * 0.5, 2)) * 0.127;
      const pg = plankBase.clone();
      pg.rotateX(Math.atan(slope));
      pg.translate(0, y0, z0);
      deckWoodPieces.push(pg);
    }

    // 左右の朱塗り欄干親柱・中柱（片側3本＝計6本）＋ 擬宝珠（真鍮キャップ）＋ アーチ手すり梁
    const postZList = [-bridgeSpan * 0.44, 0.0, bridgeSpan * 0.44];
    const postGeo = new THREE.CylinderGeometry(0.016, 0.018, 0.135, 12);
    const giboshiGeo = new THREE.SphereGeometry(0.021, 12, 10);
    giboshiGeo.scale(1.0, 1.28, 1.0);

    for (let s = -1; s <= 1; s += 2) {
      const rx = s * (bridgeW * 0.5 - 0.022);
      for (let pz of postZList) {
        const py = bridgeArchY(pz);
        const pst = postGeo.clone();
        pst.translate(rx, py + 0.068, pz);
        vermilionPieces.push(pst);

        const gb = giboshiGeo.clone();
        gb.translate(rx, py + 0.142, pz);
        brassCapPieces.push(gb);
      }

      // アーチ手すり上梁・中貫
      const railSegs = 10;
      const rSegL = (bridgeSpan * 0.92) / railSegs;
      const topRailBox = new THREE.CylinderGeometry(0.013, 0.013, rSegL * 1.12, 10);
      topRailBox.rotateX(Math.PI * 0.5);
      for (let k = 0; k < railSegs; k++) {
        const z0 = -bridgeSpan * 0.46 + (k + 0.5) * rSegL;
        const y0 = bridgeArchY(z0) + 0.116;
        const slope = (-2.0 * z0 / Math.pow(bridgeSpan * 0.5, 2)) * 0.127;
        const tr = topRailBox.clone();
        tr.rotateX(Math.atan(slope));
        tr.translate(rx, y0, z0);
        vermilionPieces.push(tr);
      }
    }

    const deckMesh = new THREE.Mesh(mergeBufferGeometries(deckWoodPieces, false), mats.rawLauanFrameWood);
    deckMesh.castShadow = true;
    deckMesh.receiveShadow = true;
    const vermilionMesh = new THREE.Mesh(mergeBufferGeometries(vermilionPieces, false), mats.bridgeVermilionWoodMat);
    vermilionMesh.castShadow = true;
    vermilionMesh.receiveShadow = true;
    const giboshiMesh = new THREE.Mesh(mergeBufferGeometries(brassCapPieces, false), mats.brushedBrass);
    giboshiMesh.castShadow = true;
    bridgeGroup.add(deckMesh, vermilionMesh, giboshiMesh);

    // 7. 小川の両端岸辺（ローカル x = -1.52m と x = +1.48m）のフェルト製水草・ガマの穂タフト（背丈 0.28〜0.38m）
    const tuftConfigs = [
      { x: -1.52, zOff: -0.22, rotY: 0.25 },
      { x:  1.48, zOff:  0.20, rotY: -0.35 }
    ];
    const reedLeafPieces = [];
    const cattailStemPieces = [];
    const cattailHeadPieces = [];

    for (let t = 0; t < tuftConfigs.length; t++) {
      const tc = tuftConfigs[t];
      const tz = zCenter(tc.x) + tc.zOff;

      // 細長い緑の水草葉5枚
      for (let lf = 0; lf < 5; lf++) {
        const ang = (lf / 5) * Math.PI * 2 + tc.rotY;
        const bladeH = 0.24 + (lf % 3) * 0.05;
        const reed = createBeveledFeltLeafBladeGeometry(1.0);
        reed.scale(0.36, bladeH / 0.32, 0.75);
        reed.rotateX(0.18 + (lf % 2) * 0.14);
        reed.rotateZ(Math.sin(ang) * 0.28);
        reed.rotateY(ang);
        reed.translate(tc.x + Math.cos(ang) * 0.035, 0.085, tz + Math.sin(ang) * 0.035);
        reedLeafPieces.push(reed);
      }

      // 茶色いガマの穂カプセル2本（背丈 0.32〜0.38m）
      for (let ct = 0; ct < 2; ct++) {
        const leanX = (ct === 0 ? -0.10 : 0.14) * (t === 0 ? 1 : -1);
        const stalkH = 0.28 + ct * 0.05;
        const stalk = new THREE.CylinderGeometry(0.005, 0.007, stalkH, 8);
        stalk.rotateZ(leanX);
        stalk.translate(tc.x + ct * 0.045 - 0.02, 0.085 + stalkH * 0.5, tz + ct * 0.02);
        cattailStemPieces.push(stalk);

        const headC = createTaperedCapsuleGeometry(0.018, 0.017, 0.072, 12, 4);
        headC.rotateZ(leanX);
        headC.translate(
          tc.x + ct * 0.045 - 0.02 - Math.sin(leanX) * (stalkH * 0.36),
          0.085 + stalkH * 0.84,
          tz + ct * 0.02
        );
        cattailHeadPieces.push(headC);
      }
    }
    const reedMesh = new THREE.Mesh(mergeBufferGeometries(reedLeafPieces, false), mats.feltFoliageChartreuse);
    reedMesh.castShadow = true;
    const stemMesh = new THREE.Mesh(mergeBufferGeometries(cattailStemPieces, false), mats.feltFoliageMoss);
    const headMesh = new THREE.Mesh(mergeBufferGeometries(cattailHeadPieces, false), mats.cattailHeadFeltMat);
    headMesh.castShadow = true;
    brookGroup.add(reedMesh, stemMesh, headMesh);

    // 毎フレームの3D水面波うねり＆UVフロー更新関数
    function updateBrookWaves(timeSec) {
      const pos = waterGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = waterBaseCoords[i * 3];
        const u = waterBaseCoords[i * 3 + 1];
        const z = waterBaseCoords[i * 3 + 2];
        const vApprox = (z - zCenter(x)) / (innerHalfW + 0.006);
        const edgeDamp = Math.max(0.25, 1.0 - Math.pow(Math.min(1.0, Math.abs(vApprox)), 2.8) * 0.68);
        const wave =
          Math.sin(x * 5.2 - timeSec * 2.8 + vApprox * 2.4) * 0.0075 +
          Math.cos(x * 8.8 - timeSec * 3.6 - u * 4.0) * 0.0045;
        pos.setY(i, 0.064 + wave * edgeDamp);
      }
      pos.needsUpdate = true;
      waterGeo.computeVertexNormals();

      mats.stageBrookWaterProp.map.offset.x = (-timeSec * 0.06) % 1.0;
      if (mats.stageBrookWaterProp.normalMap) {
        mats.stageBrookWaterProp.normalMap.offset.x = (-timeSec * 0.085) % 1.0;
        mats.stageBrookWaterProp.normalMap.offset.y = Math.sin(timeSec * 0.7) * 0.025;
      }
    }

    return { group: brookGroup, updateBrookWaves: updateBrookWaves };
  }

  // =========================================================================
  // 【側面5：空間の5層オーバーラップ強化】手描き大樹袖フラット1対（ラワン控え脚付き）＆ 上部森の枝葉アーチボーダー
  // =========================================================================
  function createWingForestTreeFlatsAndBorder(mats, lightingSys) {
    const group = new THREE.Group();

    // 1. 左右袖の中景手描き大樹フラット（x = ±4.82m, z = -2.35m、ラワン控え脚＆重し砂袋付き）
    for (let side = -1; side <= 1; side += 2) {
      const flatGrp = new THREE.Group();
      flatGrp.position.set(side * 4.82, 0.0, -2.35);
      flatGrp.rotation.y = side * -0.34;
      group.add(flatGrp);

      // 大樹の根張り幹＋内側へ張り出す太枝シルエットパネル
      const trunkSh = new THREE.Shape();
      trunkSh.moveTo(-0.52, 0.0);
      trunkSh.lineTo(0.52, 0.0);
      trunkSh.quadraticCurveTo(0.34, 0.55, 0.30, 1.85);
      // 舞台中央側(-side方向)へ大きく張り出す枝
      if (side < 0) {
        trunkSh.quadraticCurveTo(0.68, 2.35, 1.15, 2.68);
        trunkSh.lineTo(1.08, 2.86);
        trunkSh.quadraticCurveTo(0.52, 2.62, 0.26, 2.42);
      } else {
        trunkSh.lineTo(0.30, 2.45);
      }
      trunkSh.lineTo(0.26, 3.65);
      trunkSh.lineTo(-0.26, 3.65);
      if (side > 0) {
        trunkSh.lineTo(-0.26, 2.42);
        trunkSh.quadraticCurveTo(-0.52, 2.62, -1.08, 2.86);
        trunkSh.lineTo(-1.15, 2.68);
        trunkSh.quadraticCurveTo(-0.68, 2.35, -0.30, 1.85);
      } else {
        trunkSh.lineTo(-0.30, 1.85);
      }
      trunkSh.quadraticCurveTo(-0.34, 0.55, -0.52, 0.0);

      const trunkFlatGeo = new THREE.ExtrudeGeometry(trunkSh, {
        depth: 0.042,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.008,
        bevelThickness: 0.008,
        curveSegments: 14
      });
      trunkFlatGeo.computeVertexNormals();
      applyWorldBoxUVs(trunkFlatGeo, 1.8, 1.8);
      const trunkFlatMesh = new THREE.Mesh(trunkFlatGeo, mats.wingTreeFlatTrunkMat);
      trunkFlatMesh.castShadow = true;
      trunkFlatMesh.receiveShadow = true;
      flatGrp.add(trunkFlatMesh);

      // 上部に重なる切り抜き樹冠ボード（2段レイヤーで立体的な書き割り感）
      const canopySh = new THREE.Shape();
      const cOffX = -side * 0.36;
      canopySh.moveTo(cOffX - 0.95, 2.45);
      canopySh.bezierCurveTo(cOffX - 1.25, 2.85, cOffX - 0.95, 3.55, cOffX - 0.42, 3.72);
      canopySh.bezierCurveTo(cOffX - 0.15, 4.18, cOffX + 0.45, 4.15, cOffX + 0.68, 3.68);
      canopySh.bezierCurveTo(cOffX + 1.18, 3.50, cOffX + 1.25, 2.75, cOffX + 0.85, 2.42);
      canopySh.quadraticCurveTo(cOffX, 2.24, cOffX - 0.95, 2.45);

      const canopyFlatGeo = new THREE.ExtrudeGeometry(canopySh, {
        depth: 0.038,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.010,
        bevelThickness: 0.008,
        curveSegments: 16
      });
      canopyFlatGeo.translate(0, 0, 0.022);
      canopyFlatGeo.computeVertexNormals();
      applyWorldBoxUVs(canopyFlatGeo, 1.6, 1.6);
      const canopyFlatMesh = new THREE.Mesh(canopyFlatGeo, mats.wingTreeFlatFoliageMat);
      canopyFlatMesh.castShadow = true;
      canopyFlatMesh.receiveShadow = true;
      flatGrp.add(canopyFlatMesh);

      // 裏面のラワン三角控え脚＆砂袋
      const bracePieces = [];
      const bShoe = createRoundedBoxGeometry(0.05, 0.045, 0.44, 0.006, 2, 1.0);
      bShoe.translate(0, 0.0225, -0.24);
      const bStrut = createRoundedBoxGeometry(0.048, 0.72, 0.048, 0.006, 2, 1.0);
      bStrut.rotateX(Math.PI * 0.22);
      bStrut.translate(0, 0.30, -0.24);
      bracePieces.push(bShoe, bStrut);
      flatGrp.add(new THREE.Mesh(mergeBufferGeometries(bracePieces, false), mats.rawLauanFrameWood));

      const wingBag = new THREE.Mesh(
        createRoundedBoxGeometry(0.22, 0.075, 0.17, 0.024, 2, 0.8),
        mats.sandbagBurlapMat
      );
      wingBag.position.set(0, 0.058, -0.32);
      flatGrp.add(wingBag);

      if (lightingSys && lightingSys.attachContactAOShadow) {
        const wAo = lightingSys.attachContactAOShadow(group, 0.65, 0.32, 0.007, 0.55, true);
        wAo.position.set(side * 4.82, 0.007, -2.38);
      }
    }

    // 2. 舞台中奥上部（z = -3.82m, y = 4.95m）の森の切り抜きアーチ上吊りボーダー書き割り（吊り星と後列木々の間に中景上部フレームを形成）
    const borderW = 11.4;
    const bSh = new THREE.Shape();
    bSh.moveTo(-borderW * 0.5, 0.75);
    bSh.lineTo(borderW * 0.5, 0.75);
    bSh.lineTo(borderW * 0.5, -0.58);

    const scallops = 18;
    for (let s = scallops; s >= 0; s--) {
      const u = s / scallops; // 1 -> 0
      const bx = (u - 0.5) * borderW;
      // 中央が高く開いて吊り三日月・星を見せ、左右袖側が低く垂れ下がる森アーチ曲線
      const archCurve = -0.56 + Math.cos((u - 0.5) * Math.PI) * 0.72;
      const leafLobe = Math.sin(s * 2.3) * 0.11 - (s % 2) * 0.13;
      bSh.lineTo(bx, archCurve + leafLobe);
    }
    bSh.closePath();

    const borderGeo = new THREE.ExtrudeGeometry(bSh, {
      depth: 0.036,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.010,
      bevelThickness: 0.008,
      curveSegments: 8
    });
    borderGeo.computeVertexNormals();
    applyWorldBoxUVs(borderGeo, 2.4, 2.4);
    const borderMesh = new THREE.Mesh(borderGeo, mats.wingTreeFlatFoliageMat);
    borderMesh.position.set(0, 4.88, -3.82);
    borderMesh.castShadow = true;
    group.add(borderMesh);

    return group;
  }

  // 脱メロン茂み複合ジオメトリ
  function createMultiLayerFeltBushGeometry() {
    const pieces = [];
    const whiteCol = new THREE.Color(0xffffff);
    const shadedGreenTint = new THREE.Color(0xbcd4b8);
    const woodBackTint = new THREE.Color(0x6c533d);

    const cloudShape = new THREE.Shape();
    cloudShape.moveTo(-0.48, 0.0);
    cloudShape.lineTo(0.48, 0.0);
    cloudShape.quadraticCurveTo(0.56, 0.16, 0.42, 0.30);
    cloudShape.quadraticCurveTo(0.36, 0.50, 0.14, 0.52);
    cloudShape.quadraticCurveTo(-0.04, 0.62, -0.22, 0.48);
    cloudShape.quadraticCurveTo(-0.46, 0.44, -0.52, 0.22);
    cloudShape.quadraticCurveTo(-0.56, 0.08, -0.48, 0.0);

    const boardGeo = new THREE.ExtrudeGeometry(cloudShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.010,
      bevelThickness: 0.008,
      curveSegments: 14
    });
    boardGeo.translate(0, 0, -0.08);
    applyWorldBoxUVs(boardGeo, 1.2, 1.2);
    paintGeometryColor(boardGeo, shadedGreenTint);
    pieces.push(boardGeo);

    const standFoot = createRoundedBoxGeometry(0.14, 0.028, 0.22, 0.006, 2, 0.8);
    standFoot.translate(0, 0.014, -0.17);
    paintGeometryColor(standFoot, woodBackTint);
    const standBrace = createRoundedBoxGeometry(0.04, 0.24, 0.15, 0.006, 2, 0.8);
    standBrace.rotateX(0.45);
    standBrace.translate(0, 0.11, -0.14);
    paintGeometryColor(standBrace, woodBackTint);
    pieces.push(standFoot, standBrace);

    const moundConfigs = [
      { x: -0.04, y: 0.27, z: 0.04, rx: 0.30, ry: 0.27, rz: 0.22, shade: whiteCol },
      { x: -0.30, y: 0.19, z: 0.06, rx: 0.23, ry: 0.20, rz: 0.19, shade: shadedGreenTint },
      { x: 0.28, y: 0.21, z: 0.05, rx: 0.25, ry: 0.22, rz: 0.19, shade: whiteCol },
      { x: 0.12, y: 0.36, z: 0.01, rx: 0.21, ry: 0.20, rz: 0.17, shade: whiteCol },
      { x: -0.18, y: 0.32, z: -0.02, rx: 0.22, ry: 0.20, rz: 0.17, shade: shadedGreenTint }
    ];

    for (let m = 0; m < moundConfigs.length; m++) {
      const mc = moundConfigs[m];
      const ico = new THREE.IcosahedronGeometry(1.0, 2);
      const p = ico.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const vx = p.getX(i);
        const vy = p.getY(i);
        const vz = p.getZ(i);
        const lump = 1.0 + 0.15 * Math.sin(vx * 4.2 + m) * Math.cos(vy * 3.9 - m * 1.4);
        const wx = vx * mc.rx * lump + mc.x;
        const wy = Math.max(0.005, vy * mc.ry * lump + mc.y);
        const wz = vz * mc.rz * lump + mc.z;
        p.setXYZ(i, wx, wy, wz);
      }
      computeSmoothWeldedNormals(ico);
      paintGeometryColor(ico, mc.shade);
      pieces.push(ico);
    }

    const bladeAngles = [-1.25, -0.98, -0.70, -0.42, -0.15, 0.14, 0.42, 0.72, 1.02, 1.28];
    for (let b = 0; b < 10; b++) {
      const ang = bladeAngles[b];
      const blade = createBeveledFeltLeafBladeGeometry(0.68 + (b % 3) * 0.10);
      blade.rotateZ(-ang * 0.92);
      blade.rotateX(0.22 + (b % 2) * 0.24 - 0.12);
      blade.rotateY((b % 3 - 1) * 0.28);
      const rad = 0.28 + (b % 2) * 0.06;
      blade.translate(Math.sin(ang) * rad * 1.25, 0.14 + Math.cos(ang * 0.85) * 0.24, 0.04 + (b % 3 - 1) * 0.06);
      paintGeometryColor(blade, b % 2 === 0 ? whiteCol : shadedGreenTint);
      pieces.push(blade);
    }

    return mergeBufferGeometries(pieces, true);
  }

  // 手作り木製切り株＆小キノコ・若葉束の複合ジオメトリ
  function createHandcraftedStumpGeometry() {
    const pieces = [];
    const barkCol = new THREE.Color(0x8e6b4e);
    const heartwoodCol = new THREE.Color(0xe6cca5);
    const ringWoodCol = new THREE.Color(0xc9a578);
    const sproutCol = new THREE.Color(0x76bf52);
    const mushStemCol = new THREE.Color(0xf0e4cf);
    const mushCapCol = new THREE.Color(0xd64a42);

    const stumpH = 0.34;
    const cyl = new THREE.CylinderGeometry(0.21, 0.33, stumpH, 24, 8, false);
    cyl.translate(0, stumpH * 0.5, 0);
    const nonIdxStump = cyl.toNonIndexed();
    const pos = nonIdxStump.attributes.position;
    const norm = nonIdxStump.attributes.normal;
    const cols = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const ny = norm.getY(i);
      const r = Math.sqrt(x * x + z * z);
      const theta = Math.atan2(z, x);
      const hFrac = y / stumpH;

      const rootFlare = Math.pow(Math.max(0.0, 1.0 - hFrac), 1.9) * (0.075 * Math.cos(theta * 5.0 + 0.4) + 0.03 * Math.sin(theta * 3.0));
      const barkBump = Math.cos(theta * 11.0) * 0.012;
      if (r > 0.005) {
        const nr = r + rootFlare + barkBump * (1.0 - (ny > 0.7 ? 0.6 : 0.0));
        x = (x / r) * nr;
        z = (z / r) * nr;
      }
      y += x * 0.06;
      pos.setXYZ(i, x, Math.max(0.0, y), z);

      if (ny > 0.65) {
        const ring = 0.5 + 0.5 * Math.sin(r * 92.0);
        const c = heartwoodCol.clone().lerp(ringWoodCol, ring * 0.55);
        cols[i * 3] = c.r;
        cols[i * 3 + 1] = c.g;
        cols[i * 3 + 2] = c.b;
      } else {
        const shade = 0.82 + 0.18 * hFrac;
        cols[i * 3] = barkCol.r * shade;
        cols[i * 3 + 1] = barkCol.g * shade;
        cols[i * 3 + 2] = barkCol.b * shade;
      }
    }
    nonIdxStump.computeVertexNormals();
    nonIdxStump.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    pieces.push(nonIdxStump);

    for (let lf = 0; lf < 2; lf++) {
      const leaf = createBeveledFeltLeafBladeGeometry(0.55 - lf * 0.10);
      leaf.rotateZ(lf === 0 ? -0.45 : 0.55);
      leaf.rotateX(0.30);
      leaf.translate(0.24 - lf * 0.06, 0.03, 0.14 + lf * 0.04);
      paintGeometryColor(leaf, sproutCol);
      pieces.push(leaf);
    }

    const stem = createTaperedCapsuleGeometry(0.020, 0.016, 0.075, 12, 4);
    stem.rotateZ(0.16);
    stem.translate(-0.24, 0.045, 0.12);
    paintGeometryColor(stem, mushStemCol);

    const cap = new THREE.SphereGeometry(0.052, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
    cap.rotateZ(0.16);
    cap.translate(-0.25, 0.076, 0.12);
    paintGeometryColor(cap, mushCapCol);
    pieces.push(stem, cap);

    return mergeBufferGeometries(pieces, true);
  }

  // 客席椅子の立体複合ジオメトリ
  function createAuditoriumChairGeometry(seatColHex) {
    const pieces = [];
    const fabricCol = new THREE.Color(seatColHex);
    const woodCol = new THREE.Color(0x4a3425);

    const seat = createRoundedBoxGeometry(0.54, 0.10, 0.46, 0.022, 1, 1.0);
    seat.translate(0, -0.14, 0.04);
    paintGeometryColor(seat, fabricCol);

    const back = createRoundedBoxGeometry(0.52, 0.50, 0.09, 0.022, 1, 1.0);
    back.rotateX(-0.10);
    back.translate(0, 0.16, -0.17);
    paintGeometryColor(back, fabricCol);

    const topRail = createRoundedBoxGeometry(0.58, 0.065, 0.10, 0.014, 1, 1.0);
    topRail.translate(0, 0.42, -0.195);
    paintGeometryColor(topRail, woodCol);

    pieces.push(seat, back, topRail);

    for (let s = -1; s <= 1; s += 2) {
      const armRest = createRoundedBoxGeometry(0.055, 0.045, 0.42, 0.012, 2, 1.0);
      armRest.translate(s * 0.285, 0.04, 0.02);
      paintGeometryColor(armRest, woodCol);

      const sidePost = createRoundedBoxGeometry(0.05, 0.44, 0.07, 0.010, 2, 1.0);
      sidePost.translate(s * 0.285, -0.18, -0.14);
      paintGeometryColor(sidePost, woodCol);
      pieces.push(armRest, sidePost);
    }

    return mergeBufferGeometries(pieces, true);
  }

  // 客席保護者の複合シルエットジオメトリ
  function createAudienceParentCompositeGeometry() {
    const pieces = [];
    const clothBase = new THREE.Color(0xffffff);
    const hairShade = new THREE.Color(0x6e6472);

    const torsoPts = [
      new THREE.Vector2(0.005, -0.30),
      new THREE.Vector2(0.21, -0.30),
      new THREE.Vector2(0.245, -0.02),
      new THREE.Vector2(0.215, 0.12),
      new THREE.Vector2(0.085, 0.18),
      new THREE.Vector2(0.005, 0.19)
    ];
    const torso = new THREE.LatheGeometry(torsoPts, 24);
    torso.scale(1.16, 1.0, 0.74);
    paintGeometryColor(torso, clothBase);
    pieces.push(torso);

    const neck = new THREE.CylinderGeometry(0.056, 0.068, 0.10, 16);
    neck.translate(0, 0.22, -0.01);
    paintGeometryColor(neck, hairShade);
    pieces.push(neck);

    const head = new THREE.SphereGeometry(0.128, 22, 18);
    head.scale(0.96, 1.08, 1.02);
    head.translate(0, 0.35, -0.01);
    paintGeometryColor(head, hairShade);
    pieces.push(head);

    const hairCrown = new THREE.SphereGeometry(0.072, 16, 12);
    hairCrown.translate(0, 0.41, 0.055);
    paintGeometryColor(hairCrown, hairShade);
    pieces.push(hairCrown);

    for (let s = -1; s <= 1; s += 2) {
      const ear = new THREE.SphereGeometry(0.026, 10, 8);
      ear.scale(0.5, 1.1, 0.8);
      ear.translate(s * 0.122, 0.34, 0.0);
      paintGeometryColor(ear, hairShade);
      pieces.push(ear);
    }

    return mergeBufferGeometries(pieces, true);
  }

  // クラムシェル型・真鍮フットライト筐体ジオメトリ
  function createClamshellFootlightHoodGeometry() {
    const pieces = [];
    const basePlate = createRoundedBoxGeometry(0.24, 0.024, 0.18, 0.008, 2, 0.8);
    basePlate.translate(0, 0.012, 0);
    pieces.push(basePlate);

    const hood = new THREE.SphereGeometry(0.098, 22, 14, 0, Math.PI, 0, Math.PI * 0.52);
    hood.scale(1.18, 0.92, 1.0);
    hood.translate(0, 0.020, 0.01);
    pieces.push(hood);

    for (let r = -1; r <= 1; r++) {
      const rib = new THREE.TorusGeometry(0.096, 0.008, 8, 16, Math.PI * 0.52);
      rib.rotateY(Math.PI * 0.5 + r * 0.28);
      rib.translate(r * 0.028, 0.020, 0.01);
      pieces.push(rib);
    }

    return mergeBufferGeometries(pieces, false);
  }

  // 独唱の立体8分音符（♪）ジオメトリ
  function createEighthMusicNoteGeometry() {
    const pieces = [];
    const head = new THREE.SphereGeometry(0.056, 18, 14);
    head.scale(1.25, 0.88, 0.72);
    head.rotateZ(0.38);
    head.translate(-0.02, -0.05, 0);
    pieces.push(head);

    const stem = createRoundedBoxGeometry(0.018, 0.17, 0.018, 0.005, 2, 0.4);
    stem.translate(0.032, 0.035, 0);
    pieces.push(stem);

    const flagShape = new THREE.Shape();
    flagShape.moveTo(0.032, 0.12);
    flagShape.quadraticCurveTo(0.115, 0.095, 0.105, 0.025);
    flagShape.quadraticCurveTo(0.088, 0.068, 0.032, 0.082);
    flagShape.closePath();
    const flag = new THREE.ExtrudeGeometry(flagShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.004,
      bevelThickness: 0.004,
      curveSegments: 10
    });
    flag.translate(0, 0, -0.006);
    applyWorldBoxUVs(flag, 0.4, 0.4);
    pieces.push(flag);

    return mergeBufferGeometries(pieces, false);
  }

  // 吊り下げ式の金紙クラフト立体三日月＆立体五芒星オーナメント
  function createCrescentMoonGeometry(diameter) {
    const R = (diameter || 0.78) * 0.5;
    const sh = new THREE.Shape();
    const steps = 36;
    const aStart = -Math.PI * 0.68;
    const aEnd = Math.PI * 0.68;

    for (let i = 0; i <= steps; i++) {
      const a = aStart + (i / steps) * (aEnd - aStart);
      const px = Math.cos(a) * R;
      const py = Math.sin(a) * R;
      if (i === 0) sh.moveTo(px, py);
      else sh.lineTo(px, py);
    }
    const innerR = R * 0.80;
    const offsetX = R * 0.36;
    const xTip = Math.cos(aEnd) * R;
    const yTip = Math.sin(aEnd) * R;
    const iEnd = Math.atan2(yTip, xTip - offsetX);
    const iStart = -iEnd;

    for (let i = 0; i <= steps; i++) {
      const a = iEnd + (i / steps) * (iStart - iEnd);
      sh.lineTo(offsetX + Math.cos(a) * innerR, Math.sin(a) * innerR);
    }
    sh.closePath();

    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: 0.045,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.016,
      bevelThickness: 0.016,
      curveSegments: 18
    });
    geo.center();
    geo.computeVertexNormals();
    applyWorldBoxUVs(geo, 1.0, 1.0);
    return geo;
  }

  function createFivePointStarGeometry(outerR) {
    const R = outerR || 0.14;
    const rIn = R * 0.44;
    const sh = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI * 0.5;
      const rad = i % 2 === 0 ? R : rIn;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      if (i === 0) sh.moveTo(x, y);
      else sh.lineTo(x, y);
    }
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: 0.024,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.010,
      bevelThickness: 0.010,
      curveSegments: 6
    });
    geo.center();
    geo.computeVertexNormals();
    applyWorldBoxUVs(geo, 0.5, 0.5);
    return geo;
  }

  // 舞台奥グラウンドロウ（針葉樹林シルエット・夜山並み）
  function createPineForestGroundRowMesh(mats) {
    const W = 13.8;
    const sh = new THREE.Shape();
    sh.moveTo(-W * 0.5, -0.15);
    sh.lineTo(W * 0.5, -0.15);

    const treeCount = 34;
    for (let i = treeCount; i >= 0; i--) {
      const t = i / treeCount;
      const cx = (t - 0.5) * W;
      const sideLift = Math.pow(Math.abs(t - 0.5) * 2.0, 1.4) * 0.36;
      const peakY = 0.88 + sideLift + detHash(i, 71) * 0.32;
      const valleyY = 0.52 + sideLift * 0.65 + detHash(i, 73) * 0.16;
      const halfStep = (W / treeCount) * 0.5;
      sh.lineTo(cx + halfStep * 0.45, valleyY);
      sh.lineTo(cx, peakY);
      sh.lineTo(cx - halfStep * 0.45, valleyY);
    }
    sh.closePath();

    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: 0.044,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      curveSegments: 4
    });
    geo.computeVertexNormals();
    applyWorldBoxUVs(geo, 3.2, 3.2);
    const mesh = new THREE.Mesh(geo, mats.groundRowPineMat);
    mesh.position.set(0, 0.0, -4.18);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function createNightMountainGroundRowMesh(mats) {
    const W = 16.4;
    const sh = new THREE.Shape();
    sh.moveTo(-W * 0.5, -0.45);
    sh.lineTo(-W * 0.5, 1.85);
    sh.bezierCurveTo(-5.4, 2.32, -3.6, 1.42, -1.8, 1.98);
    sh.bezierCurveTo(-0.4, 2.28, 1.1, 1.40, 2.7, 1.92);
    sh.bezierCurveTo(4.4, 2.30, 6.2, 1.62, W * 0.5, 2.05);
    sh.lineTo(W * 0.5, -0.45);
    sh.closePath();

    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: 0.055,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.012,
      bevelThickness: 0.010,
      curveSegments: 28
    });
    geo.computeVertexNormals();
    applyWorldBoxUVs(geo, 4.0, 4.0);
    const mesh = new THREE.Mesh(geo, mats.groundRowMountainMat);
    mesh.position.set(0, 0.0, -5.15);
    mesh.receiveShadow = true;
    return mesh;
  }

  // =========================================================================
  // 学芸会ステージ一式＋全キャラクター・背景5レイヤーを構築
  // =========================================================================
  function buildCompleteStageScene(scene, matLib, lightingSys, specCounts) {
    const mats = matLib.mats;
    const texSets = matLib.texSets;
    const PAL = matLib.PALETTE;
    const interactables = [];

    // 0. 夜空ホリゾント曲面幕（z = -6.8m, 半径26m）
    const cycGeo = new THREE.CylinderGeometry(26, 26, 24, 56, 1, true, Math.PI * 0.55, Math.PI * 0.90);
    const cycMat = new THREE.MeshBasicMaterial({
      name: 'fx_sky_horizon_cyclorama',
      map: texSets.skyGradTex,
      side: THREE.BackSide,
      fog: false
    });
    const cycMesh = new THREE.Mesh(cycGeo, cycMat);
    cycMesh.position.set(0, 5.4, -6.8);
    scene.add(cycMesh);

    // 舞台奥の2層シルエット書き割り（針葉樹林・夜山並み）
    const pineGroundRow = createPineForestGroundRowMesh(mats);
    const mountainGroundRow = createNightMountainGroundRowMesh(mats);
    scene.add(pineGroundRow, mountainGroundRow);

    // 中景奥の空間オーバーラップ層：手描き大樹袖フラット1対（ラワン控え脚付き）＆ 上部森の切り抜きボーダー幕
    const wingForestScenery = createWingForestTreeFlatsAndBorder(mats, lightingSys);
    scene.add(wingForestScenery);

    // 吊り三日月（直径0.78m）＆ 立体五芒星14個
    const hangingSkyGroup = new THREE.Group();
    scene.add(hangingSkyGroup);

    const moonRig = new THREE.Group();
    moonRig.position.set(-2.35, 4.38, -4.72);
    const moonMesh = new THREE.Mesh(createCrescentMoonGeometry(0.78), mats.princeCrownFoil);
    moonMesh.rotation.z = -0.24;
    moonRig.add(moonMesh);
    const moonWire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0045, 0.0045, 2.4, 6),
      mats.darkSteelRigging
    );
    moonWire.position.y = 1.45;
    moonRig.add(moonWire);
    hangingSkyGroup.add(moonRig);

    const starRigs = [];
    const starGeoLarge = createFivePointStarGeometry(0.155);
    const starGeoSmall = createFivePointStarGeometry(0.102);
    for (let st = 0; st < 14; st++) {
      const sx = -5.1 + (st / 13) * 10.2 + (detHash(st, 91) - 0.5) * 0.38;
      const sy = 3.55 + detHash(st, 93) * 1.15 + (Math.abs(sx + 2.35) < 0.75 ? 0.35 : 0.0);
      const sz = -4.65 - (st % 3) * 0.16;

      const sRig = new THREE.Group();
      sRig.position.set(sx, sy, sz);
      const sm = new THREE.Mesh(st % 3 === 0 ? starGeoLarge : starGeoSmall, mats.musicNoteGold);
      sRig.add(sm);

      const wireLen = 6.9 - sy;
      const sw = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0035, 0.0035, wireLen, 6),
        mats.darkSteelRigging
      );
      sw.position.y = wireLen * 0.5 + 0.08;
      sRig.add(sw);

      hangingSkyGroup.add(sRig);
      starRigs.push({ group: sRig, mesh: sm, baseY: sy, phase: st * 0.83 });
    }

    // 左右舞台袖奥の黒マスク幕パネル ＆ スチール照明サイドタワー
    for (let side = -1; side <= 1; side += 2) {
      for (let wIdx = 0; wIdx < 3; wIdx++) {
        const maskFlat = new THREE.Mesh(
          createPleatedCurtainGeometry(2.35, 6.8, 5, 24, 12, wIdx * 5 + (side > 0 ? 1 : 2), false),
          mats.wingMaskingBlackMat
        );
        maskFlat.position.set(side * (5.68 + wIdx * 0.25), 3.25, -3.6 + wIdx * 2.35);
        maskFlat.rotation.y = side * -0.58;
        scene.add(maskFlat);
      }

      const towerGroup = new THREE.Group();
      towerGroup.position.set(side * 5.42, 0.0, -1.35);
      const poleL = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.040, 6.2, 16), mats.darkSteelRigging);
      poleL.position.set(0, 3.1, -0.24);
      const poleR = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.040, 6.2, 16), mats.darkSteelRigging);
      poleR.position.set(0, 3.1, 0.24);
      const baseFoot = new THREE.Mesh(createRoundedBoxGeometry(0.46, 0.06, 0.72, 0.014, 2, 1.0), mats.darkSteelRigging);
      baseFoot.position.y = 0.03;
      towerGroup.add(poleL, poleR, baseFoot);

      const rungGeo = new THREE.CylinderGeometry(0.020, 0.020, 0.48, 10);
      rungGeo.rotateX(Math.PI * 0.5);
      const sideCanGeo = new THREE.CylinderGeometry(0.09, 0.12, 0.26, 16);
      sideCanGeo.rotateZ(side * Math.PI * 0.35);

      for (let h = 1.1; h <= 5.5; h += 1.1) {
        const rung = new THREE.Mesh(rungGeo, mats.darkSteelRigging);
        rung.position.y = h;
        towerGroup.add(rung);

        if (h >= 2.1 && h <= 4.5) {
          const sLamp = new THREE.Mesh(sideCanGeo, mats.darkSteelRigging);
          sLamp.position.set(-side * 0.14, h + 0.18, 0.0);
          towerGroup.add(sLamp);
        }
      }
      scene.add(towerGroup);
    }

    // 1. 【弱点3根絶】舞台メインフロア（tileMeters = 6.4m：14列テクスチャで実寸板幅0.457m＆ワールド非周期ボード変調）
    const stageDeckGeo = createRoundedBoxGeometry(12.8, 0.85, 8.6, 0.08, 4, 6.4);
    const stageDeck = new THREE.Mesh(stageDeckGeo, mats.stageFloor);
    stageDeck.position.set(0, -0.425, -0.2);
    stageDeck.receiveShadow = true;
    scene.add(stageDeck);

    // 舞台手前のエプロン縁
    const apronEdgeGeo = createRoundedBoxGeometry(13.1, 0.22, 0.42, 0.04, 4, 3.2);
    const apronEdge = new THREE.Mesh(apronEdgeGeo, mats.darkApronTrim);
    apronEdge.position.set(0, -0.105, 4.08);
    apronEdge.receiveShadow = true;
    scene.add(apronEdge);

    // 【弱点4根絶】舞台右手前の立体大道具「小川・木枠土手・太鼓橋・ガマの穂」セット
    const brookSet = createHandcraftedBrookScenerySet(mats, PAL, lightingSys);
    scene.add(brookSet.group);

    // 講堂の低い客席床
    const hallFloorGeo = new THREE.PlaneGeometry(38, 28);
    hallFloorGeo.rotateX(-Math.PI * 0.5);
    applyWorldBoxUVs(hallFloorGeo, 3.2, 3.2);
    const hallFloor = new THREE.Mesh(hallFloorGeo, mats.darkApronTrim);
    hallFloor.position.set(0, -0.85, 6.2);
    hallFloor.receiveShadow = true;
    scene.add(hallFloor);

    // プロセニアムアーチ左右のレンガ柱と上梁
    const pillarGeo = createRoundedBoxGeometry(1.55, 7.6, 1.35, 0.10, 4, 2.4);
    const leftPillar = new THREE.Mesh(pillarGeo, mats.prosceniumBrickWall);
    leftPillar.position.set(-6.35, 3.35, 3.35);
    leftPillar.castShadow = true;
    leftPillar.receiveShadow = true;
    const rightPillar = new THREE.Mesh(pillarGeo, mats.prosceniumBrickWall);
    rightPillar.position.set(6.35, 3.35, 3.35);
    rightPillar.castShadow = true;
    rightPillar.receiveShadow = true;
    const topArchGeo = createRoundedBoxGeometry(14.4, 1.35, 1.45, 0.10, 4, 2.4);
    const topArch = new THREE.Mesh(topArchGeo, mats.prosceniumBrickWall);
    topArch.position.set(0, 6.95, 3.35);
    scene.add(leftPillar, rightPillar, topArch);

    // 2. 床面フラッシュ回転舞台（上面 y = 0.004m）＋ 中央アーチ書き割り大道具
    const turntableGroup = new THREE.Group();
    turntableGroup.position.set(0, 0.0, -0.35);
    turntableGroup.userData = { interactKind: 'turntable' };

    const ttDiscGeo = new THREE.CylinderGeometry(2.75, 2.76, 0.06, 72);
    const ttDisc = new THREE.Mesh(ttDiscGeo, mats.turntableDeck);
    ttDisc.position.y = -0.026;
    ttDisc.receiveShadow = true;
    ttDisc.userData = turntableGroup.userData;
    turntableGroup.add(ttDisc);

    const ttRimGeo = new THREE.TorusGeometry(2.755, 0.018, 18, 72);
    ttRimGeo.rotateX(Math.PI * 0.5);
    ttRimGeo.scale(1.0, 0.35, 1.0);
    const ttRim = new THREE.Mesh(ttRimGeo, mats.brushedBrass);
    ttRim.position.y = 0.0007;
    ttRim.userData = turntableGroup.userData;
    turntableGroup.add(ttRim);

    const archScenery = createTudorArchSceneryDivider(mats, turntableGroup.userData);
    turntableGroup.add(archScenery.group);
    const dividerAO = lightingSys.attachContactAOShadow(turntableGroup, 1.525, 0.23, 0.0055, 0.62, true);
    dividerAO.position.z = -0.15;

    scene.add(turntableGroup);
    interactables.push(ttDisc, ttRim);
    for (let pm = 0; pm < archScenery.pickMeshes.length; pm++) {
      interactables.push(archScenery.pickMeshes[pm]);
    }

    // 3. 上部の吊りバトン＆照明器具筐体
    const battenGroup = new THREE.Group();
    battenGroup.position.set(0, 6.25, 2.45);
    const battenBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.072, 12.2, 24),
      mats.brushedBrass
    );
    battenBar.rotation.z = Math.PI * 0.5;
    battenGroup.add(battenBar);

    const pulleyGeo = new THREE.TorusGeometry(0.18, 0.042, 20, 32);
    const pulleys = [];
    for (let px = -4.2; px <= 4.2; px += 2.8) {
      const p = new THREE.Mesh(pulleyGeo, mats.brushedBrass);
      p.position.set(px, 0.16, 0);
      battenGroup.add(p);
      pulleys.push(p);
    }

    const lampBodyGeo = new THREE.CylinderGeometry(0.15, 0.20, 0.44, 24);
    lampBodyGeo.rotateX(Math.PI * 0.35);
    const lampHoodRingGeo = new THREE.TorusGeometry(0.195, 0.018, 12, 24);
    lampHoodRingGeo.rotateX(-Math.PI * 0.15);
    const lampXs = [-3.8, 0.0, 3.85];
    for (let l = 0; l < 3; l++) {
      const lampGrp = new THREE.Group();
      lampGrp.position.set(lampXs[l], -0.22, 0.25);
      const lamp = new THREE.Mesh(lampBodyGeo, mats.darkSteelRigging);
      const hoodRing = new THREE.Mesh(lampHoodRingGeo, mats.brushedBrass);
      hoodRing.position.set(0, -0.10, 0.18);
      lampGrp.add(lamp, hoodRing);
      battenGroup.add(lampGrp);
    }
    scene.add(battenGroup);

    // 4. 非周期重力ドレープ・ベルベット舞台幕＆水引バランス幕
    const curtainGroup = new THREE.Group();
    scene.add(curtainGroup);

    const curtainPanels = [];
    const panelConfigs = [
      { side: -1, baseX: -4.95, z: 2.65, isFront: true },
      { side:  1, baseX:  4.95, z: 2.65, isFront: true },
      { side: -1, baseX: -4.55, z: 0.55, isFront: false },
      { side:  1, baseX:  4.55, z: 0.55, isFront: false }
    ];

    for (let c = 0; c < panelConfigs.length; c++) {
      const cfg = panelConfigs[c];
      const panelGeo = createPleatedCurtainGeometry(2.45, 6.2, 7, 64, 32, c * 11 + 5, false);
      const mesh = new THREE.Mesh(panelGeo, mats.velvetCurtain);
      mesh.position.set(cfg.baseX, 3.05, cfg.z);
      mesh.rotation.y = cfg.side * 0.12;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = { interactKind: 'curtain', panelIdx: c };

      const hemFringe = createGoldFringeTrimGroup(2.42, -3.05, false, 30, mats);
      hemFringe.traverse(function (ch) { ch.userData = mesh.userData; });
      mesh.add(hemFringe);

      if (cfg.isFront) {
        const tieback = createCurtainTiebackTassel(cfg.side, mats);
        tieback.position.set(-cfg.side * 0.85, -0.55, 0.14);
        tieback.traverse(function (ch) { ch.userData = mesh.userData; });
        mesh.add(tieback);
      }

      curtainGroup.add(mesh);
      lightingSys.attachContactAOShadow(scene, 1.28, 0.48, 0.008, 0.58, false).position.set(cfg.baseX, 0.008, cfg.z);
      curtainPanels.push({ mesh: mesh, cfg: cfg });
      interactables.push(mesh);
    }

    const valanceGeo = createPleatedCurtainGeometry(11.8, 1.56, 15, 84, 24, 31, true);
    const valanceMesh = new THREE.Mesh(valanceGeo, mats.velvetCurtain);
    valanceMesh.position.set(0, 5.66, 2.88);
    valanceMesh.castShadow = true;
    valanceMesh.add(createGoldFringeTrimGroup(11.75, -0.77, true, 78, mats));
    curtainGroup.add(valanceMesh);

    // 5. 木の役の子どもたち 12体（完全別個体）
    const treeActors = [];
    for (let i = 0; i < specCounts.TOTAL_FOREST_TREE_KIDS; i++) {
      const actor = createTreeKidCharacter(i, i === 0, mats, lightingSys);
      scene.add(actor.root);
      const prof = TREE_KID_PROFILES[i % TREE_KID_PROFILES.length];
      lightingSys.registerCharacterMultiShadow(actor.root, 0.50 * prof.w, 1.95 * prof.h, {
        isDollyRect: true,
        sizeX: 1.10 * (0.88 + prof.w * 0.12),
        sizeZ: 1.02 * (0.90 + prof.w * 0.10),
        aoOpacity: 0.64
      });
      treeActors.push(actor);
      interactables.push(actor.hitMesh);
    }

    // 6. 独唱する主役の王子 3体
    const princeActors = [];
    for (let p = 0; p < specCounts.PRINCE_SOLOISTS; p++) {
      const pr = createPrinceCharacter(p, mats);
      scene.add(pr.root);
      lightingSys.registerCharacterMultiShadow(pr.root, 0.40, 1.75, {
        hasDualFeet: true,
        sizeX: 0.80,
        sizeZ: 0.80,
        aoOpacity: 0.42
      });
      princeActors.push(pr);
    }

    // 7. 黒子先生
    const kurokoActor = createKurokoTeacherCharacter(mats);
    scene.add(kurokoActor.root);
    lightingSys.registerCharacterMultiShadow(kurokoActor.root, 0.42, 1.75, {
      hasDualFeet: true,
      sizeX: 0.80,
      sizeZ: 0.80,
      aoOpacity: 0.44
    });

    // 8. 客席最前列中央の公式ビデオカメラ
    const tripodCamera = createOfficialTripodCamera(mats);
    tripodCamera.root.position.set(0.0, -0.85, 6.25);
    scene.add(tripodCamera.root);

    // =========================================================================
    // 9. InstancedMesh 群
    // =========================================================================
    const dummy = new THREE.Object3D();
    const tmpInstCol = new THREE.Color();

    // (A) 3枚組フェルト葉クラスタ 180個（スケール差 0.55〜1.48、黄色みハイライト葉を全体の40%以上に拡大）
    const threeLeafClusterGeo = createThreeLeafClusterGeometry();
    const instancedLeaves = new THREE.InstancedMesh(
      threeLeafClusterGeo,
      mats.feltInstancedLeafMat,
      specCounts.INSTANCED_FELT_LEAVES
    );
    instancedLeaves.castShadow = true;

    const leafClusterHexes = [
      PAL.feltLeafSunYellow.hex,   // 0: 黄色ハイライト
      PAL.feltLeafChartreuse.hex,  // 1: 明るい黄緑
      PAL.feltLeafAmberOlive.hex,  // 2: アンバーオリーブ
      PAL.feltLeafOurChild.hex,    // 3: 若草色
      PAL.feltLeafBright.hex,      // 4: 新緑
      PAL.feltLeafMid.hex,         // 5: 中緑
      PAL.feltLeafMoss.hex         // 6: モス深緑
    ];

    const leafAnchors = [];
    for (let i = 0; i < specCounts.INSTANCED_FELT_LEAVES; i++) {
      const hostIdx = i % specCounts.TOTAL_FOREST_TREE_KIDS;
      const samples = treeActors[hostIdx].surfaceSamples;
      const smp = samples[Math.floor(i / specCounts.TOTAL_FOREST_TREE_KIDS) % samples.length];

      const theta = ((i * 137.508) * Math.PI) / 180.0;
      const elev = -0.15 + ((i * 47) % 100) / 100.0 * 0.96;
      const cosE = Math.cos(elev);
      const nx = Math.cos(theta) * cosE;
      const ny = Math.sin(elev);
      const nz = Math.sin(theta) * cosE;

      const surfR = Math.max(0.08, smp.r * 0.64);
      const ox = smp.cx + nx * surfR;
      const oy = smp.cy + ny * surfR * 0.86 - 0.04;
      const oz = smp.cz + nz * surfR * 0.88;

      const yaw = Math.atan2(nx, nz);
      const pitch = Math.PI * 0.42 - elev * 0.65;
      const scLeaf = 0.55 + detHash(i, 117) * 0.93; // 0.55 〜 1.48 の幅広いサイズ差

      leafAnchors.push({
        hostTree: hostIdx,
        ox: ox,
        oy: oy,
        oz: oz,
        yaw: yaw,
        pitch: pitch,
        roll: (detHash(i, 111) - 0.5) * 0.9,
        scale: scLeaf,
        phase: i * 0.63
      });

      // 木のテーマと連動しつつ全体の約43%をSunYellow/Chartreuse/AmberOliveにして緑団子感を排除
      const theme = TREE_KID_PROFILES[hostIdx].theme;
      let colHex;
      if (hostIdx === 0) {
        colHex = leafClusterHexes[i % 4 === 0 ? 0 : i % 4 === 1 ? 1 : 3];
      } else if (theme === 0) {
        colHex = leafClusterHexes[i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : 4];
      } else if (theme === 1) {
        colHex = leafClusterHexes[i % 3 === 0 ? 0 : i % 3 === 1 ? 2 : 5];
      } else if (theme === 2) {
        colHex = leafClusterHexes[i % 3 === 0 ? 1 : i % 3 === 1 ? 4 : 5];
      } else {
        colHex = leafClusterHexes[i % 4 === 0 ? 2 : i % 2 === 0 ? 5 : 6];
      }
      tmpInstCol.setHex(colHex);
      instancedLeaves.setColorAt(i, tmpInstCol);
    }
    if (instancedLeaves.instanceColor) {
      instancedLeaves.instanceColor.needsUpdate = true;
    }
    scene.add(instancedLeaves);

    // (B) 28個の背景・袖レール小道具：多層フェルト茂み20基 ＋ 根張り切り株8基 ＋ 接地AOデカール28枚
    const bushSeeds = [];
    const foliageSeedIndices = [];
    const stumpSeedIndices = [];
    for (let i = 0; i < specCounts.INSTANCED_PROP_BUSHES; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const bx = side * (1.2 + ((i * 41) % 38) * 0.11);
      const bz = -3.75 + (i % 7) * 0.48;
      const sc = 0.70 + (i % 4) * 0.22;
      const isStump = stumpSeedIndices.length < 8 && i % 3 === 1;
      bushSeeds.push({
        x: bx,
        baseZ: bz,
        scale: sc,
        phase: i * 0.8,
        yawOffset: (detHash(i, 131) - 0.5) * 0.55,
        isStump: isStump
      });
      if (isStump) stumpSeedIndices.push(i);
      else foliageSeedIndices.push(i);
    }

    const multiBushGeo = createMultiLayerFeltBushGeometry();
    const instancedBushes = new THREE.InstancedMesh(
      multiBushGeo,
      mats.feltPropBushes,
      foliageSeedIndices.length
    );
    instancedBushes.castShadow = true;
    instancedBushes.receiveShadow = true;

    const bushTintHexes = [
      PAL.feltLeafChartreuse.hex,
      PAL.feltLeafAmberOlive.hex,
      PAL.feltLeafMid.hex,
      PAL.feltLeafMoss.hex,
      PAL.feltLeafDeepShade.hex
    ];
    for (let b = 0; b < foliageSeedIndices.length; b++) {
      tmpInstCol.setHex(bushTintHexes[b % bushTintHexes.length]);
      instancedBushes.setColorAt(b, tmpInstCol);
    }
    if (instancedBushes.instanceColor) {
      instancedBushes.instanceColor.needsUpdate = true;
    }

    const stumpGeo = createHandcraftedStumpGeometry();
    const instancedStumps = new THREE.InstancedMesh(
      stumpGeo,
      mats.stumpVertexWoodMat,
      stumpSeedIndices.length
    );
    instancedStumps.castShadow = true;
    instancedStumps.receiveShadow = true;

    const bushAoDiscGeo = new THREE.PlaneGeometry(1, 1);
    bushAoDiscGeo.rotateX(-Math.PI * 0.5);
    const instancedBushAO = new THREE.InstancedMesh(
      bushAoDiscGeo,
      lightingSys.aoMatShared,
      specCounts.INSTANCED_PROP_BUSHES
    );
    instancedBushAO.renderOrder = 1;
    scene.add(instancedBushes, instancedStumps, instancedBushAO);

    // (C) 客席椅子36脚 ＆ 保護者36人
    const chairGeo = createAuditoriumChairGeometry(PAL.seatFabric.hex);
    const instancedChairs = new THREE.InstancedMesh(
      chairGeo,
      mats.audienceSeatUpholstery,
      specCounts.INSTANCED_AUDIENCE_PARENTS
    );

    const parentCompositeGeo = createAudienceParentCompositeGeometry();
    const instancedParents = new THREE.InstancedMesh(
      parentCompositeGeo,
      mats.audienceParentSilhouette,
      specCounts.INSTANCED_AUDIENCE_PARENTS
    );

    const poleGeo = new THREE.CylinderGeometry(0.016, 0.022, 2.2, 20);
    poleGeo.rotateX(Math.PI * 0.36);
    const instancedParentPoles = new THREE.InstancedMesh(
      poleGeo,
      mats.rawLauanFrameWood,
      specCounts.INSTANCED_AUDIENCE_PARENTS
    );

    const parentOutfitHexes = [
      PAL.parentOutfit1.hex,
      PAL.parentOutfit2.hex,
      PAL.parentOutfit3.hex,
      PAL.parentOutfit4.hex,
      PAL.parentOutfit5.hex
    ];

    const seatCoords = [];
    let seatIdx = 0;
    for (let row = 0; row < 3; row++) {
      const cols = 12;
      for (let col = 0; col < cols; col++) {
        if (seatIdx >= specCounts.INSTANCED_AUDIENCE_PARENTS) break;
        const norm = (col / (cols - 1)) * 2 - 1;
        const sx = norm * 5.6 + (Math.abs(norm) < 0.16 ? (norm >= 0 ? 0.58 : -0.58) : 0);
        const sz = 6.35 + row * 1.32;
        const sy = -0.46 + row * 0.14;

        const hScaleParent = 0.90 + ((seatIdx * 29) % 11) * 0.020;
        const wScaleParent = 0.92 + ((seatIdx * 17) % 9) * 0.020;
        const headTiltZ = (detHash(seatIdx, 151) - 0.5) * 0.15;
        const yawJitter = (detHash(seatIdx, 153) - 0.5) * 0.14;

        seatCoords.push({
          x: sx,
          y: sy,
          z: sz,
          row: row,
          phase: seatIdx * 0.91,
          hScale: hScaleParent,
          wScale: wScaleParent,
          headTiltZ: headTiltZ,
          yawJitter: yawJitter
        });

        dummy.position.set(sx, sy, sz);
        dummy.rotation.set(0, -sx * 0.05, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        instancedChairs.setMatrixAt(seatIdx, dummy.matrix);

        tmpInstCol.setHex(parentOutfitHexes[(seatIdx * 3 + row) % 5]);
        instancedParents.setColorAt(seatIdx, tmpInstCol);
        seatIdx++;
      }
    }
    instancedChairs.instanceMatrix.needsUpdate = true;
    if (instancedParents.instanceColor) {
      instancedParents.instanceColor.needsUpdate = true;
    }
    scene.add(instancedChairs, instancedParents, instancedParentPoles);

    // (D) エプロン前縁のクラムシェル真鍮フットライト16基＋電球16個 ＆ 舞台床スライド溝真鍮ピン32個
    const FOOTLIGHT_COUNT = 16;
    const TRACK_PIN_COUNT = specCounts.INSTANCED_STAGE_CASTERS - FOOTLIGHT_COUNT;

    const footlightHoodGeo = createClamshellFootlightHoodGeometry();
    const instancedFootlights = new THREE.InstancedMesh(
      footlightHoodGeo,
      mats.brushedBrass,
      FOOTLIGHT_COUNT
    );
    const bulbGeo = new THREE.SphereGeometry(0.036, 14, 12);
    const instancedFootlightBulbs = new THREE.InstancedMesh(
      bulbGeo,
      mats.footlightBulbGlow,
      FOOTLIGHT_COUNT
    );

    for (let i = 0; i < FOOTLIGHT_COUNT; i++) {
      const fx = -5.2 + (i / (FOOTLIGHT_COUNT - 1)) * 10.4;
      dummy.position.set(fx, 0.0, 3.88);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1.0, 1.0, 1.0);
      dummy.updateMatrix();
      instancedFootlights.setMatrixAt(i, dummy.matrix);

      dummy.position.set(fx, 0.048, 3.85);
      dummy.updateMatrix();
      instancedFootlightBulbs.setMatrixAt(i, dummy.matrix);
    }
    instancedFootlights.instanceMatrix.needsUpdate = true;
    instancedFootlightBulbs.instanceMatrix.needsUpdate = true;
    scene.add(instancedFootlights, instancedFootlightBulbs);

    const trackPinGeo = new THREE.CylinderGeometry(0.044, 0.056, 0.012, 20);
    const instancedTrackPins = new THREE.InstancedMesh(
      trackPinGeo,
      mats.brushedBrass,
      TRACK_PIN_COUNT
    );
    for (let t = 0; t < TRACK_PIN_COUNT; t++) {
      const lane = t % 8;
      const step = Math.floor(t / 8);
      dummy.position.set(-4.2 + lane * 1.2, 0.005, -3.2 + step * 1.55);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      instancedTrackPins.setMatrixAt(t, dummy.matrix);
    }
    instancedTrackPins.instanceMatrix.needsUpdate = true;
    scene.add(instancedTrackPins);

    // (E) 立体8分音符（♪）24個
    const noteGeo = createEighthMusicNoteGeometry();
    const instancedNotes = new THREE.InstancedMesh(
      noteGeo,
      mats.musicNoteGold,
      specCounts.INSTANCED_MUSIC_NOTES
    );
    scene.add(instancedNotes);

    // 初回タッチ前の床面ピンスポット光輪デカール
    const hintDecalGeo = new THREE.PlaneGeometry(1.38, 1.38);
    hintDecalGeo.rotateX(-Math.PI * 0.5);
    const hintRingMat = new THREE.MeshBasicMaterial({
      name: 'fx_touch_affordance_halo',
      map: texSets.pinSpotHaloTex,
      color: PAL.spotWarm.hex,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const hintRing = new THREE.Mesh(hintDecalGeo, hintRingMat);
    hintRing.position.y = 0.015;
    hintRing.renderOrder = 5;
    scene.add(hintRing);

    // =========================================================================
    // 毎フレームの状態同期・アニメーション更新関数
    // =========================================================================
    function syncSceneWithSimulation(sim, timeSec) {
      turntableGroup.rotation.y = sim.turntable.angle;
      turntableGroup.rotation.z =
        sim.turntable.status === 'CASTER_JAMMED' ? 0.032 : 0.0;

      battenGroup.rotation.z =
        sim.batten.status === 'SNAPPED_TILT'
          ? -0.22
          : sim.batten.tiltAngle;
      battenGroup.position.y =
        sim.batten.status === 'SNAPPED_TILT' ? 5.62 : 6.25;
      for (let p = 0; p < pulleys.length; p++) {
        pulleys[p].rotation.z = sim.turntable.angle * 2.2 + sim.curtains.wingSlideOffset * 5.0;
      }

      moonRig.rotation.z = Math.sin(timeSec * 0.75) * 0.035;
      moonRig.rotation.y = Math.cos(timeSec * 0.52) * 0.08;
      for (let st = 0; st < starRigs.length; st++) {
        const sr = starRigs[st];
        sr.mesh.rotation.y = Math.sin(timeSec * 0.9 + sr.phase) * 0.28;
        sr.group.position.y = sr.baseY + Math.sin(timeSec * 1.15 + sr.phase) * 0.025;
      }

      instancedFootlightBulbs.visible = sim.lightingState.spotlightsOn;

      for (let c = 0; c < curtainPanels.length; c++) {
        const cp = curtainPanels[c];
        const side = cp.cfg.side;
        if (cp.cfg.isFront) {
          const closeShift = sim.curtains.closeRatio * 3.65 * -side;
          const slideShift = sim.curtains.wingSlideOffset * 0.58 * -side;
          cp.mesh.position.x = cp.cfg.baseX + closeShift + slideShift;
          cp.mesh.position.y = 3.05 - sim.curtains.dropAskewY * (c === 0 ? 1.0 : 0.55);
          cp.mesh.rotation.z =
            sim.curtains.status === 'DROPPED_ASKEW' ? side * -0.19 : 0;
        } else {
          const wingShift = sim.curtains.wingSlideOffset * 0.92 * -side;
          cp.mesh.position.x = cp.cfg.baseX + wingShift;
          cp.mesh.position.y = 3.05 - sim.curtains.dropAskewY * 0.35;
        }
      }

      // 木の役の子どもたち 12人（非対称初期腕角と児童ごとの首かしげ個性を維持したままアニメーション）
      let avgForestAdvance = 0;
      for (let i = 0; i < treeActors.length; i++) {
        const actor = treeActors[i];
        const st = sim.trees[i];
        actor.root.position.x = st.x;
        actor.root.position.z = st.z;

        const stopZ = st.frontStopZ || 3.22;
        const normAdv = (st.z - st.startZ) / (stopZ - st.startZ);
        avgForestAdvance += normAdv;

        const frozen = st.status === 'FROZEN_STARTLED';
        const excited =
          sim.terminalState === sim.STATES.ENDING_STAR_FOREST_GAP && st.isOurChild;
        const blockedJump =
          st.status === 'BLOCKED_SECOND_ROW' && st.isOurChild;

        const hop = frozen
          ? 0
          : blockedJump
          ? Math.abs(Math.sin(timeSec * 6.5)) * 0.16
          : excited
          ? Math.abs(Math.sin(timeSec * 5.2)) * 0.09
          : st.wobble * 0.045 * Math.abs(Math.sin(timeSec * 14 + i));

        actor.root.position.y = hop;
        actor.root.rotation.z = frozen
          ? (i % 2 === 0 ? 0.08 : -0.08)
          : Math.sin(timeSec * (1.8 + (i % 4) * 0.25) + i * 1.1) * (0.028 + st.wobble * 0.085);
        actor.root.rotation.y = Math.sin(timeSec * 1.2 + i * 1.4) * 0.085 - st.x * 0.045;

        // 児童ごとの首かしげ動作
        actor.faceGroup.rotation.z =
          actor.baseHeadTilt + (frozen ? 0 : Math.sin(timeSec * 2.1 + i * 1.7) * 0.045);

        // 非対称の基準腕ポーズを中心に左右別リズムで手を振る
        const waveAmp = excited ? 0.44 : st.isOurChild ? 0.26 : 0.16;
        actor.armPivots[0].rotation.z =
          actor.armBaseAngles[0] + Math.sin(timeSec * (3.8 + (i % 3) * 0.5) + i * 1.3) * waveAmp;
        actor.armPivots[1].rotation.z =
          actor.armBaseAngles[1] - Math.sin(timeSec * (4.1 + (i % 4) * 0.4) + i * 2.1 + 0.8) * waveAmp;

        if (actor.flowerBadge) {
          actor.flowerBadge.rotation.z = Math.sin(timeSec * 2.4) * 0.10;
        }
      }
      avgForestAdvance /= treeActors.length;

      // 3枚組フェルト葉クラスタ 180個
      for (let i = 0; i < specCounts.INSTANCED_FELT_LEAVES; i++) {
        const anc = leafAnchors[i];
        const host = treeActors[anc.hostTree].root;
        const cosY = Math.cos(host.rotation.y);
        const sinY = Math.sin(host.rotation.y);
        const rx = anc.ox * cosY + anc.oz * sinY;
        const rz = -anc.ox * sinY + anc.oz * cosY;
        const breeze = Math.sin(timeSec * 2.7 + anc.phase) * 0.022;

        dummy.position.set(
          host.position.x + rx + breeze,
          host.position.y + anc.oy,
          host.position.z + rz
        );
        dummy.rotation.set(
          anc.pitch + Math.sin(timeSec * 2.3 + anc.phase) * 0.13,
          host.rotation.y + anc.yaw,
          anc.roll + Math.cos(timeSec * 1.9 + anc.phase) * 0.15
        );
        dummy.scale.set(anc.scale, anc.scale, anc.scale);
        dummy.updateMatrix();
        instancedLeaves.setMatrixAt(i, dummy.matrix);
      }
      instancedLeaves.instanceMatrix.needsUpdate = true;

      // 多層フェルト茂み(20基) ＋ 根張り切り株(8基) ＋ 接地AO(28枚)
      let fCounter = 0;
      let sCounter = 0;
      for (let i = 0; i < specCounts.INSTANCED_PROP_BUSHES; i++) {
        const b = bushSeeds[i];
        const zShift = avgForestAdvance * 2.45;
        const curZ = THREE.MathUtils.clamp(b.baseZ + zShift, -3.9, 2.55);
        const swayY = b.yawOffset + Math.sin(timeSec * 1.2 + b.phase) * 0.04;

        dummy.position.set(b.x, 0.002, curZ);
        dummy.rotation.set(0, swayY, 0);
        dummy.scale.set(b.scale, b.scale, b.scale);
        dummy.updateMatrix();

        if (b.isStump) {
          instancedStumps.setMatrixAt(sCounter++, dummy.matrix);
        } else {
          instancedBushes.setMatrixAt(fCounter++, dummy.matrix);
        }

        dummy.position.set(b.x, 0.008, curZ);
        dummy.rotation.set(0, 0, 0);
        const aoW = b.isStump ? 0.85 * b.scale : 1.18 * b.scale;
        const aoD = b.isStump ? 0.82 * b.scale : 0.76 * b.scale;
        dummy.scale.set(aoW, 1, aoD);
        dummy.updateMatrix();
        instancedBushAO.setMatrixAt(i, dummy.matrix);
      }
      instancedBushes.instanceMatrix.needsUpdate = true;
      instancedStumps.instanceMatrix.needsUpdate = true;
      instancedBushAO.instanceMatrix.needsUpdate = true;

      // 独唱する王子たち 3人（外開きオペラポーズ＆立体歌唱口・眉アニメーション）
      const singingSources = [];
      for (let p = 0; p < princeActors.length; p++) {
        const actor = princeActors[p];
        const st = sim.princes[p];
        const visible =
          st.activeOnStage ||
          st.status === 'SENT_BACKSTAGE' ||
          st.status === 'PEEKING_THROUGH_GAP';
        actor.root.visible = visible;
        if (!visible) continue;

        actor.root.position.x = st.worldX;
        actor.root.position.z = st.worldZ;
        actor.root.position.y = 0.005;

        if (st.status === 'PEEKING_THROUGH_GAP') {
          actor.root.rotation.y = Math.sin(timeSec * 2.4) * 0.16;
          actor.upperBody.rotation.x = 0.22;
          actor.upperBody.rotation.z = Math.sin(timeSec * 3.1) * 0.14;
        } else if (st.status === 'BOWING_FINALE') {
          actor.root.rotation.y = 0;
          actor.upperBody.rotation.x = st.bowAmount * 0.72;
          actor.upperBody.rotation.z = 0;
        } else if (st.status === 'SENT_BACKSTAGE') {
          actor.root.rotation.y = Math.sin(timeSec * 1.6 + p) * 0.35;
          actor.upperBody.rotation.x = 0;
          actor.upperBody.rotation.z = Math.sin(timeSec * 2.3 + p) * 0.06;
        } else {
          actor.root.rotation.y = -st.worldX * 0.16;
          actor.upperBody.rotation.x = 0;
          actor.upperBody.rotation.z = Math.sin(timeSec * 2.0 + p) * 0.04;
        }

        const isSinging =
          sim.terminalState !== sim.STATES.FAILURE_RIGGING_OVERLOAD &&
          st.status !== 'BOWING_FINALE';
        const singWave = Math.abs(Math.sin(timeSec * 5.8 + st.singPhase));
        const mouthOpen = isSinging ? 0.58 + singWave * 0.76 : 0.28;
        actor.mouth.scale.set(1.0, mouthOpen, 1.0);

        const browLift = isSinging ? singWave * 0.009 : 0;
        actor.brows[0].position.y = actor.headBaseY + 0.056 + browLift;
        actor.brows[1].position.y = actor.headBaseY + 0.056 + browLift;

        // 胴体シルエットの外側を保ったまま優雅に歌い上げる腕ジェスチャー
        actor.arms[0].rotation.x = -0.36 + (isSinging ? Math.sin(timeSec * 2.6 + p) * 0.20 : 0);
        actor.arms[1].rotation.x = -0.36 - (isSinging ? Math.sin(timeSec * 2.6 + p) * 0.20 : 0);
        actor.arms[0].rotation.z = -0.48 - (isSinging ? singWave * 0.12 : 0);
        actor.arms[1].rotation.z =  0.48 + (isSinging ? singWave * 0.12 : 0);

        if (isSinging) {
          singingSources.push(actor.root.position);
        }
      }

      // 立体8分音符 24個
      for (let n = 0; n < specCounts.INSTANCED_MUSIC_NOTES; n++) {
        if (singingSources.length === 0) {
          dummy.scale.set(0.0001, 0.0001, 0.0001);
          dummy.position.set(0, -10, 0);
        } else {
          const srcPos = singingSources[n % singingSources.length];
          const life = (timeSec * 0.62 + n * 0.19) % 1.0;
          const spiral = timeSec * 2.4 + n * 1.7;
          dummy.position.set(
            srcPos.x + Math.cos(spiral) * (0.16 + life * 0.34),
            srcPos.y + 1.50 + life * 1.62,
            srcPos.z + Math.sin(spiral) * (0.14 + life * 0.22) + 0.15
          );
          const s = Math.sin(life * Math.PI) * 1.05;
          dummy.scale.set(s, s, s);
          dummy.rotation.set(0, Math.sin(spiral * 0.5) * 0.45, Math.sin(timeSec * 3.0 + n) * 0.18);
        }
        dummy.updateMatrix();
        instancedNotes.setMatrixAt(n, dummy.matrix);
      }
      instancedNotes.instanceMatrix.needsUpdate = true;

      // 黒子先生
      kurokoActor.root.visible = sim.kurokoTeacher.visible;
      if (sim.kurokoTeacher.visible) {
        kurokoActor.root.position.set(sim.kurokoTeacher.posX, 0.0, sim.kurokoTeacher.posZ);
        kurokoActor.root.rotation.y = 0.35;
        const wave = Math.sin(timeSec * 9.0) * 0.35;
        kurokoActor.arms[0].rotation.z = wave;
        kurokoActor.arms[1].rotation.z = -wave;
      }

      // 客席の保護者36人
      for (let s = 0; s < seatCoords.length; s++) {
        const sc = seatCoords[s];
        const isIntervening =
          s < sim.rivalParents.activeCount && sim.terminalState === sim.STATES.PLAYING;
        const applauding =
          sim.terminalState === sim.STATES.FAILURE_SOLO_UNINTERRUPTED;
        const leanZ = isIntervening
          ? -0.24 - Math.abs(Math.sin(timeSec * 4.5 + sc.phase)) * 0.18
          : 0;
        const standY = applauding
          ? 0.22 + Math.abs(Math.sin(timeSec * 7.0 + sc.phase)) * 0.07
          : 0;

        dummy.position.set(sc.x, sc.y + 0.38 * sc.hScale + standY, sc.z + leanZ);
        dummy.rotation.set(
          isIntervening ? -0.24 : 0,
          -sc.x * 0.06 + sc.yawJitter,
          sc.headTiltZ + Math.sin(timeSec * 2.2 + sc.phase) * 0.035
        );
        dummy.scale.set(sc.wScale, sc.hScale, sc.wScale);
        dummy.updateMatrix();
        instancedParents.setMatrixAt(s, dummy.matrix);

        if (isIntervening && sc.row === 0) {
          const poke = Math.sin(timeSec * 5.2 + sc.phase) * 0.28;
          dummy.position.set(sc.x * 0.86, 0.18, 4.85 + poke);
          dummy.rotation.set(0.15, -sc.x * 0.08, 0);
          dummy.scale.set(1, 1, 1);
        } else {
          dummy.position.set(0, -10, 0);
          dummy.scale.set(0.001, 0.001, 0.001);
        }
        dummy.updateMatrix();
        instancedParentPoles.setMatrixAt(s, dummy.matrix);
      }
      instancedParents.instanceMatrix.needsUpdate = true;
      instancedParentPoles.instanceMatrix.needsUpdate = true;

      // 公式ビデオカメラタリーランプと液晶フード
      const rec = sim.officialCamera.recording;
      tripodCamera.tallyMat.emissiveIntensity = rec
        ? 1.1 + Math.sin(timeSec * 5.5) * 0.60
        : 0.02;
      tripodCamera.tallyMat.color.setHex(rec ? 0xff2b3d : 0x33151a);
      const targetHoodRot = sim.officialCamera.hoodOpen ? 0.0 : Math.PI * 0.88;
      tripodCamera.lcdPivot.rotation.y +=
        (targetHoodRot - tripodCamera.lcdPivot.rotation.y) * 0.14;

      // 初回タッチ前のピンスポット光輪デカール
      if (sim.totalInputImpulse < 0.02 && sim.terminalState === sim.STATES.PLAYING) {
        hintRing.visible = true;
        const cycle = Math.floor(timeSec * 0.75) % 3;
        if (cycle === 0) {
          hintRing.position.set(sim.trees[0].x, 0.015, sim.trees[0].z);
        } else if (cycle === 1) {
          hintRing.position.set(0, 0.015, 1.55);
        } else {
          hintRing.position.set(-4.35, 0.015, 2.65);
        }
        const pulse = 0.5 + 0.5 * Math.sin(timeSec * 4.2);
        const hs = 0.92 + pulse * 0.22;
        hintRing.scale.set(hs, 1, hs);
        hintRingMat.opacity = 0.18 + pulse * 0.12;
      } else {
        hintRing.visible = false;
      }

      // 小川の3D波うねり＆半透明反射UVフロー更新
      brookSet.updateBrookWaves(timeSec);
    }

    return {
      interactables: interactables,
      turntableGroup: turntableGroup,
      battenGroup: battenGroup,
      treeActors: treeActors,
      princeActors: princeActors,
      kurokoActor: kurokoActor,
      tripodCamera: tripodCamera,
      brookSet: brookSet,
      syncSceneWithSimulation: syncSceneWithSimulation
    };
  }

  global.StageGeometryAndModels = {
    applyWorldBoxUVs: applyWorldBoxUVs,
    createRoundedBoxGeometry: createRoundedBoxGeometry,
    buildCompleteStageScene: buildCompleteStageScene
  };
})(window);
