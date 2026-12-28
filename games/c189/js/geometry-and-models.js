/* ============================================================================
 * geometry-and-models.js
 * 学芸会3D舞台モデル群（Three.js r128完全互換）
 * - ExtrudeGeometry正規化ワールドUV (applyWorldBoxUVs) ＆ 精密寸法面取りRoundedBox
 * - 12人全員が異なる体格・非対称幹・奥行き顔穴・前髪4種・立体口4種・樹冠4系統・キャスター台車・上履きを持つ木の役キッズ
 * - 木枠・チューダーアーチ・腰板・手描き古城絵・裏面ラワン桟・三角控え脚3基・砂袋3個を備えた中央書き割り大道具
 * - 立体ウィッグ3種・密着フルールドリス王冠＆宝石・パフスリーブ・フリル襟・2節の腕と白手袋5本指・ブーツを備えた王子3人
 * - 非周期重力ドレープ緞帳＆3連カテナリー水引幕＋立体金フリンジ・タッセル
 * - 多層葉束茂み20基＋根張り切り株8基・クラムシェル真鍮フットライト16基・石枠小川・2層山並みグラウンドロウ・吊り三日月と星14個・袖黒幕＆照明タワー
 * ============================================================================ */
(function (global) {
  'use strict';

  function detHash(a, b) {
    let n = Math.imul(a + 11, 374761393) + Math.imul(b + 7, 668265263);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  // 非インデックスBufferGeometry（IcosahedronGeometry等）の同一座標頂点間で面法線を平均化し、ローポリの角張ったファセット感を消す滑らか法線計算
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

  // ExtrudeGeometry等の頂点法線最大軸に応じてワールド座標（メートル）を metersPerTile（デフォルト3.2m）で割った正規化平面UVに書き換える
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
        // 水平面（舞台床・台車上面など）
        u = x / tileU + offU;
        v = z / tileV + offV;
      } else if (az >= ax) {
        // 正面・背面パネル（書き割り鏡板・壁など）
        u = x / tileU + offU;
        v = y / tileV + offV;
      } else {
        // 左右側面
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

  // Three.js r128 core単体で複合InstancedMeshジオメトリを結合する軽量マージヘルパー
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

  // Three.js r128 core単体で動作し、外寸が厳密に (width × height × depth) に一致する面取りRoundedBox（正規化ワールドUV付き）
  function createRoundedBoxGeometry(width, height, depth, radius, bevelSegments, tileMeters) {
    const r = Math.min(radius || 0.05, width * 0.24, height * 0.24, depth * 0.24);
    const rCorner = r * 0.55;
    const rBevel = r * 0.45;
    const seg = Math.max(3, bevelSegments || 4);

    // 2D Shape外寸を (width - 2*rBevel, height - 2*rBevel) に設計することで Extrude の bevelSize 加算後に厳密に (width, height) となる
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

  // r128用カプセル形状ヘルパー（眉・親指・指・靴ストラップ等の有機パーツ用）
  function createTaperedCapsuleGeometry(rBottom, rTop, length, radialSegs, heightSegs) {
    const segR = radialSegs || 16;
    const segH = heightSegs || 10;
    const halfL = length * 0.5;
    const pts = [];
    const capSteps = 5;

    pts.push(new THREE.Vector2(0.0015, -halfL - rBottom));
    for (let i = 1; i <= capSteps; i++) {
      const a = -Math.PI * 0.5 + (i / capSteps) * (Math.PI * 0.5);
      pts.push(new THREE.Vector2(Math.max(0.0015, Math.cos(a) * rBottom), -halfL + Math.sin(a) * rBottom));
    }
    for (let j = 1; j < segH; j++) {
      const t = j / segH;
      const r = rBottom + (rTop - rBottom) * t;
      pts.push(new THREE.Vector2(r, -halfL + length * t));
    }
    for (let i = 0; i < capSteps; i++) {
      const a = (i / capSteps) * (Math.PI * 0.5);
      pts.push(new THREE.Vector2(Math.max(0.0015, Math.cos(a) * rTop), halfL + Math.sin(a) * rTop));
    }
    pts.push(new THREE.Vector2(0.0015, halfL + rTop));

    const geo = new THREE.LatheGeometry(pts, segR);
    geo.computeVertexNormals();
    return geo;
  }

  // 非周期重力ドレープ・ベルベット幕ジオメトリ（吊り元の鋭いピンチプリーツ → 裾の太く不規則な深いひだ ＋ 水引幕3連カテナリースワッグ対応）
  function createPleatedCurtainGeometry(width, height, pleats, segX, segY, seedOffset, isSwagValance) {
    const nx = segX || 64;
    const ny = segY || 32;
    const sd = seedOffset || 0;
    const geo = new THREE.PlaneGeometry(width, height, nx, ny);
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      const u = Math.max(0.0, Math.min(1.0, x / width + 0.5));   // 0..1
      const v = Math.max(0.0, Math.min(1.0, 0.5 - y / height));  // 0=上端吊り元, 1=下端裾

      // ひだごとの決定論的位相・振幅ゆらぎ（±24%）
      const pleatIdx = Math.floor(u * pleats);
      const localAmpJitter = 1.0 + (detHash(pleatIdx, sd + 3) - 0.5) * 0.48;
      const phaseDrift = Math.sin(u * Math.PI * 2.0 * 1.37 + sd) * 0.42;

      // 吊り元(v=0)の細かいピンチプリーツ（高周波・浅め）
      const pinch = Math.sin(u * Math.PI * 2.0 * pleats * 2.0 + phaseDrift) * 0.036 * (1.0 - v * 0.78);

      // 下端(v=1)に向かって重力で広がる4つの非整数比高調波合成（奥行き 0.10〜0.21m）
      const gravitySpread = 0.30 + 0.70 * Math.pow(v, 0.78);
      const h1 = Math.sin(u * Math.PI * 2.0 * pleats + phaseDrift);
      const h2 = Math.sin(u * Math.PI * 2.0 * (pleats * 1.73) + 1.1 + sd) * 0.31;
      const h3 = Math.sin(u * Math.PI * 2.0 * (pleats * 0.61) + 2.3 + sd * 0.7) * 0.24;
      const h4 = Math.cos(u * Math.PI * 2.0 * (pleats * 2.41) - 0.8) * 0.14 * (1.0 - v * 0.4);

      const depthWave = (h1 + h2 + h3 + h4) * 0.125 * gravitySpread * localAmpJitter + pinch;
      const bellySagZ = Math.sin(v * Math.PI) * 0.045;

      // 重力で裾がわずかに横へたわむ自然な布ドレープ変位
      x += h1 * 0.022 * v;

      if (isSwagValance) {
        // 3連の優雅なカテナリー曲線（スワッグ懸垂線、振幅 0.18m）
        const bayU = (u * 3.0) % 1.0;
        const catenary = Math.sin(bayU * Math.PI);
        const swagDrop = catenary * 0.18 * Math.pow(v, 1.15);
        const swagFoldZ = Math.sin((1.0 - catenary) * Math.PI * 2.5) * 0.035 * v;
        y -= swagDrop;
        pos.setXYZ(i, x, y, depthWave * 0.78 + bellySagZ + swagFoldZ);
      } else {
        // 縦幕の裾もひだの谷と山でわずかに波打つ重力ヘムライン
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

    // 連なる立体金フリンジ房飾り（ドロップレット）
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

    // 水引幕の切れ目（4箇所）に大ぶりの金タッセル房を追加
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

  // 立体的な反り花びらと粒感イエロー花芯を持つ5弁ピンク花エンブレム（我が子＆公式カメラ共通シンボル）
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

    // 花びらにふんわり立体的な反り（カップカーブ）と中央筋を付与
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

    // 黄色フェルト花芯ドーム＋周囲の立体粒々ビーズ10個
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

  // もこもこ羊毛フェルト塊ジオメトリキャッシュ（IcosahedronGeometry detail=3 の3Dノイズ±14%凹凸変位）
  const feltPuffGeoCache = [];
  function getDisplacedFeltPuffGeometry(variantIdx) {
    const vIdx = variantIdx % 6;
    if (feltPuffGeoCache[vIdx]) return feltPuffGeoCache[vIdx];

    const geo = new THREE.IcosahedronGeometry(1.0, 3);
    const pos = geo.attributes.position;
    const ph1 = vIdx * 1.37;
    const ph2 = vIdx * 2.19;

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const n1 = Math.sin(vx * 3.8 + ph1) * Math.cos(vy * 4.1 - ph2) * Math.cos(vz * 3.6 + ph1);
      const n2 = Math.sin((vx + vz) * 6.4 + ph2) * Math.sin(vy * 6.2 + ph1) * 0.45;
      const disp = 1.0 + (n1 * 0.105 + n2 * 0.055); // 約 ±14% のもこもこ凹凸
      pos.setXYZ(i, vx * disp, vy * disp * 0.91, vz * disp * 0.95);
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

    // 中央の葉脈溝と自然な葉の反りを頂点変位で付与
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

  // 角度と大きさを変えて束ねた「3枚組フェルト葉クラスタ」ジオメトリ（180インスタンス＝計540葉相当の高密度）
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
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.052, 18, 16), mats.craftAccentRedFelt);
      body.scale.set(1.06, 0.94, 1.04);
      g.add(body);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.007, 0.032, 8), mats.darkApronTrim);
      stem.position.y = 0.052;
      stem.rotation.z = 0.2;
      g.add(stem);
      const tinyLeaf = new THREE.Mesh(createBeveledFeltLeafBladeGeometry(0.22), mats.feltFoliageBright);
      tinyLeaf.position.set(0.01, 0.048, 0);
      tinyLeaf.rotation.z = -0.7;
      g.add(tinyLeaf);
    } else if (kind === 'acorn') {
      const nut = new THREE.Mesh(createTaperedCapsuleGeometry(0.022, 0.038, 0.036, 16, 6), mats.treeTrunkCardboardOchre);
      g.add(nut);
      const capGeo = new THREE.SphereGeometry(0.044, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
      const cap = new THREE.Mesh(capGeo, mats.darkApronTrim);
      cap.position.y = 0.018;
      g.add(cap);
    } else if (kind === 'bird') {
      const body = new THREE.Mesh(createTaperedCapsuleGeometry(0.034, 0.028, 0.045, 16, 6), mats.craftAccentBlueFelt);
      body.rotation.z = Math.PI * 0.42;
      g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 14), mats.craftAccentBlueFelt);
      head.position.set(0.038, 0.024, 0);
      g.add(head);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.010, 0.024, 10), mats.ourFlowerCenterMat);
      beak.rotation.z = -Math.PI * 0.5;
      beak.position.set(0.066, 0.024, 0);
      g.add(beak);
    } else {
      // 小さなフェルトのリス
      const body = new THREE.Mesh(createTaperedCapsuleGeometry(0.030, 0.024, 0.048, 16, 6), mats.treeTrunkCardboardRusset);
      g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.025, 14, 12), mats.treeTrunkCardboardRusset);
      head.position.set(0.012, 0.044, 0.01);
      g.add(head);
      const tail = new THREE.Mesh(createTaperedCapsuleGeometry(0.020, 0.028, 0.055, 14, 6), mats.treeTrunkCardboardRusset);
      tail.position.set(-0.032, 0.025, -0.01);
      tail.rotation.z = 0.48;
      g.add(tail);
    }
    return g;
  }

  // =========================================================================
  // 【弱点1解消】木の役の子どもキャラクター12体の完全個体差化＆立体造形
  // =========================================================================
  function createTreeKidCharacter(id, isOurChild, mats, lightingSys) {
    const root = new THREE.Group();
    root.userData = { interactKind: 'tree', treeId: id };

    // 決定論的個体差パラメータ（リロードしても12人それぞれの個性が固定される）
    const hScale = isOurChild ? 1.03 : 0.88 + ((id * 37) % 11) * 0.022; // 0.88 .. 1.10
    const wScale = isOurChild ? 1.02 : 0.88 + ((id * 53) % 13) * 0.020; // 0.88 .. 1.12
    const rootCount = 3 + (id % 2); // 根元の3〜4本根張り
    const rootPhase = detHash(id, 1) * Math.PI * 2;
    const bendDir = (id % 2 === 0 ? 1 : -1) * (isOurChild ? 0.55 : 1.0);
    const bendPhase = detHash(id, 2) * 1.4;
    const ridgeCount = 5 + (id % 4); // 縦の樹皮うねり溝 5〜8本

    // 段ボール色バリエーション3種＋我が子ハニークラフト色
    const trunkMatPool = [
      mats.treeTrunkCardboard,
      mats.treeTrunkCardboardOchre,
      mats.treeTrunkCardboardRusset
    ];
    const trunkMat = isOurChild ? mats.ourTreeTrunkCardboard : trunkMatPool[id % 3];

    // 1. 木製台車ボード（0.90 × 0.065 × 0.82m、上面 y = 0.095m）＋ 4隅の実体キャスター車輪（y = 0.024m で床 y=0 に接地）
    const dollyGroup = new THREE.Group();
    dollyGroup.userData = root.userData;
    root.add(dollyGroup);

    const dollyGeo = createRoundedBoxGeometry(0.90, 0.065, 0.82, 0.022, 3, 1.6);
    const dolly = new THREE.Mesh(dollyGeo, mats.darkApronTrim);
    dolly.position.y = 0.0625; // 底面 0.030m, 上面 0.095m
    dolly.castShadow = true;
    dolly.receiveShadow = true;
    dolly.userData = root.userData;
    dollyGroup.add(dolly);

    // 4隅のキャスター車輪（黒ゴム r=0.024m ＋ スチールブラケット）
    const wheelPieces = [];
    const bracketPieces = [];
    const wheelBaseGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.022, 18);
    wheelBaseGeo.rotateZ(Math.PI * 0.5);
    const forkBaseGeo = createRoundedBoxGeometry(0.034, 0.026, 0.044, 0.006, 2, 0.5);

    const casterOffsets = [
      [-0.36, -0.32],
      [0.36, -0.32],
      [-0.36, 0.32],
      [0.36, 0.32]
    ];
    for (let c = 0; c < 4; c++) {
      const cx = casterOffsets[c][0];
      const cz = casterOffsets[c][1];
      const wg = wheelBaseGeo.clone();
      wg.translate(cx, 0.024, cz);
      wheelPieces.push(wg);

      const fg = forkBaseGeo.clone();
      fg.translate(cx, 0.036, cz);
      bracketPieces.push(fg);
    }
    const wheelsMesh = new THREE.Mesh(mergeBufferGeometries(wheelPieces, false), mats.casterRubberBlackMat);
    const bracketsMesh = new THREE.Mesh(mergeBufferGeometries(bracketPieces, false), mats.darkSteelRigging);
    dollyGroup.add(wheelsMesh, bracketsMesh);

    // 台車上面（y = 0.097m）に段ボール幹根元を暗く締める第2の接触AO円盤（直径 0.84m, opacity 0.58）
    if (lightingSys && lightingSys.attachContactAOShadow) {
      lightingSys.attachContactAOShadow(dollyGroup, 0.42 * wScale, 0.41 * wScale, 0.097, 0.58, false);
    }

    // 幹の裾と台車の隙間からちょこんと覗く子どもの上履き（白キャンバス＋色つま先ゴム 2足、20分割）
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
      shoeGrp.position.set(s * 0.095, 0.116, 0.255 * wScale);
      shoeGrp.rotation.y = s * 0.11;
      const sb = new THREE.Mesh(uwabakiBodyGeo, mats.princeWhiteCloth);
      sb.castShadow = true;
      shoeGrp.add(sb);
      const st = new THREE.Mesh(uwabakiToeGeo, toeMat);
      st.position.set(0, -0.002, 0.044);
      shoeGrp.add(st);
      dollyGroup.add(shoeGrp);
    }

    // 我が子（id = 0）の足元：発光黄色リング（ourRing）を廃止し、台車外周のフェルト花葉ガーランド＆前端バミリテープへ統合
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
        // 上履き正面を邪魔しないよう配置
        if (gz > 0.24 && Math.abs(gx) < 0.20) continue;
        const lf = new THREE.Mesh(miniLeafGeo, g % 2 === 0 ? mats.feltFoliageOurChild : mats.feltFoliageBright);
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

      // 台車前端の舞台バミリテープ（非発光マットビニールテープ：黄色×ピンクのクロス貼り）
      const tapeGeo1 = createRoundedBoxGeometry(0.14, 0.005, 0.028, 0.002, 2, 0.5);
      const tape1 = new THREE.Mesh(tapeGeo1, mats.craftTapeYellowMat);
      tape1.position.set(0.0, 0.096, 0.372);
      tape1.rotation.y = 0.26;
      const tape2 = new THREE.Mesh(tapeGeo1, mats.craftTapePinkMat);
      tape2.position.set(0.0, 0.097, 0.372);
      tape2.rotation.y = -0.26;
      garlandGroup.add(tape1, tape2);

      dollyGroup.add(garlandGroup);
      ourRing = null; // 不自然な発光スケーリングリングは完全廃止
    }

    // 2. 非対称3D変位 LatheGeometry (32分割 × 20段) による段ボール樹皮着ぐるみ
    const trunkBaseY = 0.132; // 台車(0.095m)との隙間から上履きが覗く裾高さ
    const trunkTopY = 1.50 * hScale;
    const latheSteps = 20;
    const trunkPts = [new THREE.Vector2(0.008, trunkBaseY)];

    for (let s = 0; s <= latheSteps; s++) {
      const t = s / latheSteps;
      const y = trunkBaseY + (trunkTopY - trunkBaseY) * t;
      // 裾広がりの根張り → 胴くびれ → 肩のふくらみ → 首元のすぼまり
      const baseFlare = Math.pow(1.0 - t, 2.6) * 0.12;
      const waist = Math.sin(t * Math.PI) * -0.035 + Math.sin(t * Math.PI * 2.2) * 0.022;
      const r = (0.305 + baseFlare + waist - t * 0.045) * wScale;
      trunkPts.push(new THREE.Vector2(Math.max(0.02, r), y));
    }
    trunkPts.push(new THREE.Vector2(0.008, trunkTopY + 0.01));

    const trunkGeo = new THREE.LatheGeometry(trunkPts, 32);
    const tPos = trunkGeo.attributes.position;
    const faceY = isOurChild
      ? 1.13
      : THREE.MathUtils.clamp((1.03 + ((id * 19) % 9) * 0.021) * (0.94 + hScale * 0.06), 1.04, 1.20);

    // 頂点ごとの決定論的3D変位（根張り隆起・S字曲がり・樹皮縦溝、正面顔穴付近は歪みを抑える）
    for (let i = 0; i < tPos.count; i++) {
      let vx = tPos.getX(i);
      const vy = tPos.getY(i);
      let vz = tPos.getZ(i);
      const rad = Math.sqrt(vx * vx + vz * vz);
      if (rad > 0.03) {
        const theta = Math.atan2(vx, vz); // 0 = 正面(+Z)
        const hNorm = THREE.MathUtils.clamp((vy - trunkBaseY) / (trunkTopY - trunkBaseY), 0, 1);

        // 顔穴周辺では表面を滑らかに保って円筒スリーブと密着させる
        const dyFace = Math.abs(vy - faceY);
        const frontMask = 1.0 - Math.exp(-(theta * theta) * 2.8) * Math.exp(-(dyFace * dyFace) * 18.0) * 0.85;

        const rootWeight = Math.pow(1.0 - hNorm, 2.2);
        const rootLobe = Math.cos(theta * rootCount + rootPhase) * 0.052 * rootWeight;
        const barkFlute = Math.cos(theta * ridgeCount + detHash(id, 4) * 6.28 + hNorm * 1.4) * 0.016 * frontMask;
        const rNew = rad + (rootLobe + barkFlute) * wScale;

        const sBendX = Math.sin(hNorm * Math.PI * 1.25 + bendPhase) * 0.034 * bendDir;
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

    // 手作り段ボール工作ディテール：重ね合わせ縦継ぎ目エッジ（幅0.04m×厚み0.012m）＋ 小さな枝コブ1〜2個
    const seamSide = id % 2 === 0 ? 1 : -1;
    const seamH = (trunkTopY - trunkBaseY) * 0.82;
    const lapSeamGeo = createRoundedBoxGeometry(0.042, seamH, 0.014, 0.004, 2, 0.8);
    const lapSeam = new THREE.Mesh(lapSeamGeo, trunkMat);
    const faceNormH = (faceY - trunkBaseY) / (trunkTopY - trunkBaseY);
    const trunkCenterShiftX = Math.sin(faceNormH * Math.PI * 1.25 + bendPhase) * 0.034 * bendDir;
    lapSeam.position.set(
      seamSide * 0.245 * wScale + trunkCenterShiftX * 0.7,
      trunkBaseY + seamH * 0.52,
      0.145 * wScale
    );
    lapSeam.rotation.y = seamSide * 0.95;
    lapSeam.castShadow = true;
    lapSeam.userData = root.userData;
    root.add(lapSeam);

    const knotCount = 1 + (id % 2);
    for (let k = 0; k < knotCount; k++) {
      const kSide = k === 0 ? -seamSide : seamSide;
      const ky = trunkBaseY + (0.34 + k * 0.36 + detHash(id, 8 + k) * 0.12) * (trunkTopY - trunkBaseY);
      const stubGeo = new THREE.CylinderGeometry(0.024, 0.042, 0.085, 14);
      stubGeo.rotateZ(kSide * -1.12);
      const stub = new THREE.Mesh(stubGeo, trunkMat);
      stub.position.set(kSide * 0.29 * wScale, ky, (k === 0 ? 0.06 : -0.09) * wScale);
      stub.castShadow = true;
      stub.userData = root.userData;
      root.add(stub);
    }

    // 3. 脱シール顔：奥行きのある内向き段ボール円筒スリーブ ＋ 前髪4種×4髪色 ＋ 白目ハイライト ＋ 眉鼻 ＋ 4種の立体口
    const faceGroup = new THREE.Group();
    const frontSurfaceZ = 0.252 * wScale;
    faceGroup.position.set(trunkCenterShiftX, faceY, 0.0);
    root.add(faceGroup);

    // 内向き円筒スリーブ（半径 0.185m, 奥行き 0.068m, 内側を暗い段ボール影色にした28分割オープンシリンダー）
    const sleeveHoleGeo = new THREE.CylinderGeometry(0.185, 0.185, 0.072, 28, 1, true);
    sleeveHoleGeo.rotateX(Math.PI * 0.5);
    const sleeveHole = new THREE.Mesh(sleeveHoleGeo, mats.cardboardHoleInterior);
    sleeveHole.position.z = frontSurfaceZ - 0.022;
    faceGroup.add(sleeveHole);

    // 穴奥を閉じる暗色バックカップ（隙間から反対側が透けない構造保証）
    const holeBackGeo = new THREE.CircleGeometry(0.188, 24);
    const holeBack = new THREE.Mesh(holeBackGeo, mats.cardboardHoleInterior);
    holeBack.position.z = frontSurfaceZ - 0.056;
    faceGroup.add(holeBack);

    // 段ボール切り口断面ベベルリング
    const faceRimGeo = new THREE.TorusGeometry(0.185, 0.024, 18, 32);
    const faceRim = new THREE.Mesh(faceRimGeo, trunkMat);
    faceRim.position.z = frontSurfaceZ + 0.010;
    faceRim.castShadow = true;
    faceRim.userData = root.userData;
    faceGroup.add(faceRim);

    // 穴の奥に収まる子どもの頭部（SphereGeometry 0.172, 32x24）
    const headZ = frontSurfaceZ - 0.088;
    const headGeo = new THREE.SphereGeometry(0.172, 32, 24);
    const head = new THREE.Mesh(headGeo, mats.childSkinBisque);
    head.position.set(0, -0.005, headZ);
    head.castShadow = true;
    head.receiveShadow = true;
    head.userData = root.userData;
    faceGroup.add(head);

    // 4髪色 × 4前髪パターン（穴の上縁内側 y = +0.11m 付近から立体的に覗く）
    const hairMats = [
      mats.hairDarkUmberMat,
      mats.hairSoftBlackMat,
      mats.hairChestnutMat,
      mats.hairGoldenBrownMat
    ];
    const hairMat = isOurChild ? mats.hairDarkUmberMat : hairMats[(id * 3 + 1) % 4];
    const hairStyle = isOurChild ? 2 : id % 4; // 我が子は愛らしいおさげ覗き＆前髪、他は4パターン分散
    const hairPieces = [];

    // 頭頂〜おでこのベースヘアキャップ（穴上部の隙間を自然に埋める）
    const hairCapGeo = new THREE.SphereGeometry(0.177, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.48);
    hairCapGeo.rotateX(-0.32);
    hairCapGeo.translate(0, 0.002, headZ + 0.004);
    hairPieces.push(hairCapGeo);

    if (hairStyle === 0) {
      // パターン0：ぱっつん前髪（5房の立体ベベルバング＋サイド毛束）
      for (let b = -2; b <= 2; b++) {
        const lock = createTaperedCapsuleGeometry(0.018, 0.024, 0.068, 12, 5);
        lock.scale(1.15, 1.0, 0.58);
        lock.rotateX(0.38);
        lock.rotateZ(b * -0.08);
        lock.translate(b * 0.031, 0.098 - Math.abs(b) * 0.006, headZ + 0.146 - Math.abs(b) * 0.008);
        hairPieces.push(lock);
      }
    } else if (hairStyle === 1) {
      // パターン1：斜め分け前髪
      for (let b = 0; b < 5; b++) {
        const t = b / 4;
        const lock = createTaperedCapsuleGeometry(0.015, 0.025, 0.082, 12, 5);
        lock.scale(1.2, 1.0, 0.55);
        lock.rotateZ(0.48 - t * 0.32);
        lock.rotateX(0.36);
        lock.translate(-0.075 + t * 0.145, 0.105 - t * 0.022, headZ + 0.144);
        hairPieces.push(lock);
      }
    } else if (hairStyle === 2) {
      // パターン2：真ん中分け＆左右おさげ房覗き
      for (let s = -1; s <= 1; s += 2) {
        const bang = createTaperedCapsuleGeometry(0.018, 0.026, 0.088, 12, 5);
        bang.scale(1.2, 1.0, 0.55);
        bang.rotateZ(s * -0.52);
        bang.rotateX(0.34);
        bang.translate(s * 0.056, 0.096, headZ + 0.142);
        hairPieces.push(bang);

        // 穴の下脇にちょこんと覗く丸い編み込みおさげ玉2連
        const braid1 = new THREE.SphereGeometry(0.034, 14, 12);
        braid1.translate(s * 0.136, -0.055, headZ + 0.125);
        const braid2 = new THREE.SphereGeometry(0.028, 14, 12);
        braid2.translate(s * 0.148, -0.098, headZ + 0.132);
        hairPieces.push(braid1, braid2);
      }
    } else {
      // パターン3：ふんわりくせ毛カール
      for (let c = 0; c < 6; c++) {
        const ang = -0.75 + (c / 5) * 1.5;
        const curl = new THREE.SphereGeometry(0.033 + (c % 2) * 0.005, 14, 12);
        curl.translate(Math.sin(ang) * 0.115, 0.098 - Math.abs(ang) * 0.028, headZ + 0.146 - Math.abs(ang) * 0.018);
        hairPieces.push(curl);
      }
    }
    const hairMesh = new THREE.Mesh(mergeBufferGeometries(hairPieces, false), hairMat);
    hairMesh.castShadow = true;
    faceGroup.add(hairMesh);

    // 目（白目アイボリー球 + 黒茶エナメル虹彩球 + 白キャッチライト球、間隔・高さに微差）
    const eyeSep = 0.058 + (id % 3) * 0.004;
    const eyeY = 0.018 + ((id + 1) % 3 - 1) * 0.005;
    const eyeZ = headZ + 0.155;

    const scleraGeo = new THREE.SphereGeometry(0.033, 20, 16);
    scleraGeo.scale(1.04, 1.08, 0.62);
    const irisGeo = new THREE.SphereGeometry(0.022, 20, 16);
    irisGeo.scale(1.0, 1.05, 0.68);
    const catchGeo = new THREE.SphereGeometry(0.0068, 10, 8);

    for (let s = -1; s <= 1; s += 2) {
      const sclera = new THREE.Mesh(scleraGeo, mats.eyeScleraIvory);
      sclera.position.set(s * eyeSep, eyeY, eyeZ);
      faceGroup.add(sclera);

      const iris = new THREE.Mesh(irisGeo, mats.eyeDarkGloss);
      iris.position.set(s * eyeSep * 0.98, eyeY, eyeZ + 0.011);
      faceGroup.add(iris);

      const catchLight = new THREE.Mesh(catchGeo, mats.eyeCatchlightWhite);
      catchLight.position.set(s * eyeSep * 0.98 + 0.0065, eyeY + 0.0075, eyeZ + 0.024);
      faceGroup.add(catchLight);
    }

    // 立体眉（4表情バリエーション）
    const browType = isOurChild ? 0 : id % 4;
    const browGeo = new THREE.TorusGeometry(0.028, 0.0055, 10, 16, Math.PI * 0.68);
    for (let s = -1; s <= 1; s += 2) {
      const brow = new THREE.Mesh(browGeo, hairMat);
      const tilt =
        browType === 0 ? s * -0.14 : // にっこり優しげ眉
        browType === 1 ? s * 0.22 :  // 真剣キリッ眉
        browType === 2 ? 0.0 :       // びっくり丸眉
        s * -0.06;                   // 誇らしげ眉
      const lift = browType === 2 ? 0.010 : 0.0;
      brow.position.set(s * eyeSep, eyeY + 0.036 + lift, eyeZ + 0.004);
      brow.rotation.z = Math.PI * 0.16 + tilt;
      faceGroup.add(brow);
    }

    // 立体丸鼻＆ほっぺ
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 16, 14), mats.childSkinBisque);
    nose.scale.set(1.05, 0.92, 0.95);
    nose.position.set(0, -0.010, headZ + 0.172);
    faceGroup.add(nose);

    const cheekGeo = new THREE.SphereGeometry(0.031, 18, 16);
    cheekGeo.scale(1.18, 0.78, 0.45);
    for (let s = -1; s <= 1; s += 2) {
      const cheek = new THREE.Mesh(cheekGeo, mats.childCheekRose);
      cheek.position.set(s * (eyeSep + 0.038), -0.024, headZ + 0.146);
      cheek.rotation.y = s * 0.34;
      faceGroup.add(cheek);
    }

    // 4種類の立体口（①にっこり三日月口、②元気な「あー」開口、③おちょぼ「うー」口、④照れ笑い口）
    const mouthType = isOurChild ? 1 : id % 4;
    const mouthY = -0.052;
    const mouthZ = headZ + 0.160;

    if (mouthType === 0) {
      // ① にっこり三日月口（上向き湾曲トーラス弧）
      const smileArc = new THREE.Mesh(
        new THREE.TorusGeometry(0.032, 0.0072, 12, 20, Math.PI * 0.85),
        mats.characterLipRose
      );
      smileArc.position.set(0, mouthY + 0.014, mouthZ);
      smileArc.rotation.z = Math.PI * 1.075;
      faceGroup.add(smileArc);
    } else if (mouthType === 1) {
      // ② 元気な「あー」にっこり開口（暗い口腔内半球＋唇リム）
      const cavGeo = new THREE.SphereGeometry(0.026, 18, 14);
      cavGeo.scale(1.18, 0.92, 0.45);
      const cav = new THREE.Mesh(cavGeo, mats.characterMouthCavity);
      cav.position.set(0, mouthY, mouthZ - 0.003);
      faceGroup.add(cav);

      const lipGeo = new THREE.TorusGeometry(0.025, 0.0068, 14, 22);
      lipGeo.scale(1.18, 0.92, 0.75);
      const lip = new THREE.Mesh(lipGeo, mats.characterLipRose);
      lip.position.set(0, mouthY, mouthZ + 0.002);
      faceGroup.add(lip);
    } else if (mouthType === 2) {
      // ③ おちょぼ「うー」口
      const oCav = new THREE.Mesh(new THREE.SphereGeometry(0.014, 14, 12), mats.characterMouthCavity);
      oCav.scale.set(1, 1, 0.5);
      oCav.position.set(0, mouthY, mouthZ);
      const oLip = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0062, 14, 20), mats.characterLipRose);
      oLip.position.set(0, mouthY, mouthZ + 0.005);
      faceGroup.add(oCav, oLip);
    } else {
      // ④ 照れ笑い口（少し傾いた幅広スマイル弧）
      const grinArc = new THREE.Mesh(
        new THREE.TorusGeometry(0.036, 0.0068, 12, 20, Math.PI * 0.76),
        mats.characterLipRose
      );
      grinArc.position.set(0.004, mouthY + 0.016, mouthZ);
      grinArc.rotation.z = Math.PI * 1.15;
      faceGroup.add(grinArc);
    }

    // 4. 枝袖カフス ＋ 親指が分かれたミトン型の小さな子どもの手
    const armPivots = [];
    const sleeveGeo = new THREE.CylinderGeometry(0.048, 0.064, 0.30, 22);
    const cuffLeafGeo = createBeveledFeltLeafBladeGeometry(0.32);
    const palmGeo = new THREE.SphereGeometry(0.048, 20, 16);
    palmGeo.scale(0.95, 1.12, 0.68);
    const thumbGeo = createTaperedCapsuleGeometry(0.015, 0.013, 0.034, 12, 4);

    const leafPalette = [
      mats.feltFoliageBright,
      mats.feltFoliageMain,
      mats.feltFoliageMoss,
      mats.feltFoliageOlive,
      mats.feltFoliageShadow
    ];
    const cuffMat = isOurChild ? mats.feltFoliageOurChild : leafPalette[id % 4];

    for (let s = -1; s <= 1; s += 2) {
      const piv = new THREE.Group();
      piv.position.set(s * 0.275 * wScale, 0.94 * hScale, 0.04);

      const sleeve = new THREE.Mesh(sleeveGeo, trunkMat);
      sleeve.rotation.z = s * -1.06;
      sleeve.position.set(s * 0.135, 0.058, 0.03);
      sleeve.castShadow = true;
      sleeve.userData = root.userData;
      piv.add(sleeve);

      // 袖口のフェルト葉カフス2枚
      for (let cf = 0; cf < 2; cf++) {
        const cuff = new THREE.Mesh(cuffLeafGeo, cuffMat);
        cuff.position.set(s * 0.245, 0.108, 0.03 + (cf === 0 ? 0.025 : -0.025));
        cuff.rotation.z = s * -1.25;
        cuff.rotation.y = cf === 0 ? 0.4 : -0.4;
        piv.add(cuff);
      }

      // ミトン手（手のひら＋独立した親指）
      const handGroup = new THREE.Group();
      handGroup.position.set(s * 0.295, 0.132, 0.042);
      handGroup.rotation.z = s * -0.45;
      const palm = new THREE.Mesh(palmGeo, mats.childSkinBisque);
      palm.castShadow = true;
      palm.userData = root.userData;
      handGroup.add(palm);

      const thumb = new THREE.Mesh(thumbGeo, mats.childSkinBisque);
      thumb.position.set(-s * 0.028, 0.026, 0.022);
      thumb.rotation.z = s * 0.62;
      thumb.rotation.x = 0.35;
      handGroup.add(thumb);

      piv.add(handGroup);
      root.add(piv);
      armPivots.push(piv);
    }

    // 5. 樹冠（葉冠）シルエット4系統（広葉オーク・背高ポプラ・段々カエデ・丸茂みリンゴ木）＋多色もこもこフェルト塊
    const crownGroup = new THREE.Group();
    const crownBaseY = 1.48 * hScale;
    crownGroup.position.y = crownBaseY;
    root.add(crownGroup);

    const canopyType = isOurChild ? 0 : id % 4;
    let puffSpecs;
    if (canopyType === 0) {
      // 型0：ふんわり広葉オーク型（横広・9パフ、全高約 2.12m）
      puffSpecs = [
        { x: 0.00, y: 0.24, z: 0.02, r: 0.42, tone: 0 },
        { x: -0.36, y: 0.08, z: 0.06, r: 0.32, tone: 1 },
        { x: 0.36, y: 0.08, z: 0.06, r: 0.32, tone: 1 },
        { x: -0.22, y: 0.34, z: 0.12, r: 0.29, tone: 0 },
        { x: 0.22, y: 0.34, z: 0.12, r: 0.29, tone: 0 },
        { x: 0.00, y: 0.42, z: -0.02, r: 0.28, tone: 0 },
        { x: -0.28, y: 0.14, z: -0.20, r: 0.30, tone: 2 },
        { x: 0.28, y: 0.14, z: -0.20, r: 0.30, tone: 2 },
        { x: 0.00, y: 0.08, z: -0.26, r: 0.33, tone: 2 }
      ];
    } else if (canopyType === 1) {
      // 型1：背高ポプラ／ヒノキ型（縦長テーパー・10パフ、全高約 2.32m）
      puffSpecs = [
        { x: 0.00, y: 0.12, z: 0.02, r: 0.35, tone: 1 },
        { x: -0.24, y: 0.06, z: 0.08, r: 0.27, tone: 1 },
        { x: 0.24, y: 0.06, z: 0.08, r: 0.27, tone: 1 },
        { x: 0.00, y: 0.10, z: -0.20, r: 0.29, tone: 2 },
        { x: -0.18, y: 0.32, z: 0.06, r: 0.26, tone: 0 },
        { x: 0.18, y: 0.32, z: 0.06, r: 0.26, tone: 0 },
        { x: 0.00, y: 0.34, z: -0.14, r: 0.26, tone: 2 },
        { x: 0.00, y: 0.54, z: 0.02, r: 0.25, tone: 0 },
        { x: -0.09, y: 0.68, z: 0.02, r: 0.19, tone: 0 },
        { x: 0.04, y: 0.79, z: 0.00, r: 0.16, tone: 0 }
      ];
    } else if (canopyType === 2) {
      // 型2：段々カエデ型（左右非対称の2段枝張り・11パフ、全高約 2.05m）
      puffSpecs = [
        { x: -0.42, y: 0.04, z: 0.06, r: 0.28, tone: 1 },
        { x: -0.22, y: 0.08, z: 0.12, r: 0.27, tone: 0 },
        { x: 0.38, y: 0.09, z: 0.05, r: 0.30, tone: 1 },
        { x: 0.18, y: 0.06, z: 0.10, r: 0.26, tone: 1 },
        { x: 0.00, y: 0.06, z: -0.22, r: 0.31, tone: 2 },
        { x: -0.28, y: 0.10, z: -0.18, r: 0.26, tone: 2 },
        { x: 0.28, y: 0.12, z: -0.18, r: 0.26, tone: 2 },
        { x: -0.24, y: 0.33, z: 0.05, r: 0.26, tone: 0 },
        { x: 0.26, y: 0.36, z: 0.04, r: 0.25, tone: 0 },
        { x: 0.02, y: 0.38, z: 0.06, r: 0.29, tone: 0 },
        { x: -0.04, y: 0.32, z: -0.14, r: 0.26, tone: 2 }
      ];
    } else {
      // 型3：丸茂みリンゴ木型（丸く密なクラスタ・10パフ、全高約 1.98m）
      puffSpecs = [
        { x: 0.00, y: 0.18, z: 0.04, r: 0.36, tone: 0 },
        { x: -0.27, y: 0.14, z: 0.10, r: 0.28, tone: 1 },
        { x: 0.27, y: 0.14, z: 0.10, r: 0.28, tone: 1 },
        { x: -0.17, y: 0.30, z: 0.08, r: 0.26, tone: 0 },
        { x: 0.17, y: 0.30, z: 0.08, r: 0.26, tone: 0 },
        { x: 0.00, y: 0.34, z: -0.04, r: 0.26, tone: 0 },
        { x: -0.24, y: 0.12, z: -0.18, r: 0.27, tone: 2 },
        { x: 0.24, y: 0.12, z: -0.18, r: 0.27, tone: 2 },
        { x: 0.00, y: 0.10, z: -0.24, r: 0.29, tone: 2 },
        { x: 0.00, y: 0.02, z: 0.14, r: 0.23, tone: 1 }
      ];
    }

    // 木ごとの3トーン（明部・中間・暗部）配色セット
    const treeColorSchemes = [
      [mats.feltFoliageOurChild, mats.feltFoliageBright, mats.feltFoliageMain],
      [mats.feltFoliageBright, mats.feltFoliageMain, mats.feltFoliageShadow],
      [mats.feltFoliageOlive, mats.feltFoliageMoss, mats.feltFoliageShadow],
      [mats.feltFoliageMain, mats.feltFoliageMoss, mats.feltFoliageShadow],
      [mats.feltFoliageBright, mats.feltFoliageOlive, mats.feltFoliageMoss]
    ];
    const scheme = isOurChild ? treeColorSchemes[0] : treeColorSchemes[1 + (id % 4)];

    const surfaceSamples = [];
    const toneBuckets = [[], [], []];
    for (let k = 0; k < puffSpecs.length; k++) {
      const po = puffSpecs[k];
      const puffGeo = getDisplacedFeltPuffGeometry(id * 3 + k).clone();
      const rx = po.r * (0.96 + detHash(id, 20 + k) * 0.10);
      const ry = po.r * 0.92;
      const rz = po.r * 0.95;
      puffGeo.scale(rx, ry, rz);
      puffGeo.rotateX(detHash(k, id) * 1.2);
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

    // クラスメイト4人に小さな手作りフェルト小道具（リンゴ・どんぐり・小鳥・リス）を添える
    if (!isOurChild) {
      if (id === 3) {
        const ap1 = createTreeCraftMiniProp('apple', mats);
        ap1.position.set(-0.22 * wScale, 0.22, 0.34);
        const ap2 = createTreeCraftMiniProp('apple', mats);
        ap2.position.set(0.24 * wScale, 0.12, 0.32);
        crownGroup.add(ap1, ap2);
      } else if (id === 5) {
        const ac = createTreeCraftMiniProp('acorn', mats);
        ac.position.set(0.22 * wScale, 0.14, 0.31);
        ac.rotation.z = 0.25;
        crownGroup.add(ac);
      } else if (id === 7) {
        const bd = createTreeCraftMiniProp('bird', mats);
        bd.position.set(-0.20 * wScale, 0.44, 0.22);
        bd.rotation.y = 0.35;
        crownGroup.add(bd);
      } else if (id === 10) {
        const sq = createTreeCraftMiniProp('squirrel', mats);
        sq.position.set(0.24 * wScale, 0.10, 0.28);
        sq.rotation.y = -0.35;
        crownGroup.add(sq);
      }
    }

    // 我が子（id = 0）だけの誇らしい目印：公式カメラ＆左上UIと完全にお揃いの大きな5弁ピンク花エンブレム（直径約0.36m）
    let flowerBadge = null;
    if (isOurChild) {
      flowerBadge = createFivePetalFlowerGroup(mats, 0.62);
      flowerBadge.position.set(0.26, crownBaseY + 0.16, 0.40);
      flowerBadge.rotation.y = 0.20;
      flowerBadge.rotation.x = -0.10;
      flowerBadge.traverse(function (ch) {
        ch.userData = root.userData;
      });
      root.add(flowerBadge);
    }

    // タップ・ドラッグを寛容に拾う透明ヒットボリューム
    const hitGeo = new THREE.CylinderGeometry(0.62, 0.65, 2.30, 20);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.y = 1.15;
    hitMesh.userData = root.userData;
    root.add(hitMesh);

    return {
      root: root,
      armPivots: armPivots,
      crownGroup: crownGroup,
      flowerBadge: flowerBadge,
      ourRing: ourRing,
      hitMesh: hitMesh,
      surfaceSamples: surfaceSamples
    };
  }

  // =========================================================================
  // 【弱点2解消】中央の茶色い板を「森の古城チューダーアーチ書き割り衝立（表裏両面造形）」へ刷新
  // 総幅 2.92m, 両端高さ 1.04m, 中央アーチ頂点 1.36m, 控え脚含む奥行き 0.46m
  // =========================================================================
  function createTudorArchSceneryDivider(mats, turntableUserData) {
    const group = new THREE.Group();
    group.position.set(0, 0.004, -0.10); // 回転舞台上面(y=0.004m)に接地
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

    // 1. アーチ輪郭の鏡板パネル（上辺が緩やかな曲線チューダーアーチを描く ExtrudeGeometry 厚み0.055m）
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
    // 鏡板の中心が z=0 に来るよう配置し、正規化平面UV (0..1) で手描き石造アーチ＆遠景丘絵をマッピング
    mirrorGeo.translate(0, 0, -0.018);
    mirrorGeo.computeVertexNormals();
    applyWorldBoxUVs(mirrorGeo, 2.72, 1.34, 0.5, -0.02);
    tagAndAdd(new THREE.Mesh(mirrorGeo, mats.backdropDividerWood), true);

    // 裏面ベニヤ背面スキン（回転舞台が回った際、裏側は手描き絵が裏透けせず無塗装ラワンベニヤ板＋木枠桟に見える実物構造）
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

    // 2. 左右の太い木製飾り柱（縦框 0.16 × 1.12 × 0.13m）＋ 柱頭キャップ（0.21 × 0.06 × 0.16m）＋ 台座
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

    // 3. 上部アーチ額縁モールディング（鏡板の上辺曲線に沿って前に 0.035m 張り出す32分割立体縁枠 ＋ 中央キーストーン要石）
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

    const keystoneGeo = createRoundedBoxGeometry(0.15, 0.13, 0.115, 0.014, 3, 1.2);
    const keystone = new THREE.Mesh(keystoneGeo, mats.rawLauanFrameWood);
    keystone.position.set(0, peakH + 0.005, 0.016);
    tagAndAdd(keystone, false);

    // 4. 下部腰板（ウェインスコット y = 0.0〜0.28m）：幅木レール・横桟レール・4枚の彫り込み腰板パネル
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
      const px = -0.96 + p * 0.64;
      const pf = new THREE.Mesh(panelFrameGeo, mats.rawLauanFrameWood);
      pf.position.set(px, 0.155, 0.034);
      tagAndAdd(pf, false);
    }

    // 5. 表面の手描きモチーフ立体レリーフ：中央の小アーチ石窓枠レリーフ（厚み 0.024m）＋ 左右のフェルト製立体蔦・小葉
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

    // 左右に絡まるフェルト製の立体蔦・小葉レリーフ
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
    const ivyMesh = new THREE.Mesh(mergeBufferGeometries(ivyPieces, false), mats.feltFoliageMoss);
    tagAndAdd(ivyMesh, false);

    // 6. 裏面（舞台裏側）の舞台装置リアリティ：無塗装ラワン合板の縦横桟（0.05×0.05m）＋ 三角控え脚（舞台ジャッキ3基）＋ 布製砂袋3個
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

    // 三角形の木製控え脚（舞台ジャッキ 3基：x = -1.05, 0.0, +1.05）
    const jackXs = [-1.05, 0.0, 1.05];
    const shoeLen = 0.36;
    const jackShoeGeo = createRoundedBoxGeometry(0.052, 0.045, shoeLen, 0.006, 2, 1.2);
    const diagLen = 0.52;
    const jackStrutGeo = createRoundedBoxGeometry(0.046, diagLen, 0.046, 0.006, 2, 1.2);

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

    const backFrameMesh = new THREE.Mesh(mergeBufferGeometries(backFramePieces, false), mats.rawLauanFrameWood);
    tagAndAdd(backFrameMesh, true);

    // 控え脚の足元に置かれた重し用の布製砂袋（サンドバッグ3個：くびれのある角丸麻袋形状）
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
    const sandbagsMesh = new THREE.Mesh(mergeBufferGeometries(sandbagPieces, false), mats.sandbagBurlapMat);
    tagAndAdd(sandbagsMesh, false);

    // 回転舞台でのドラッグ判定を滑らかに拾う不可視ヒットボックス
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
  // 【弱点3解消】主役の王子3人の徹底作り込み（立体ウィッグ・密着王冠＆宝石・パフスリーブ・2節の腕と5本指白手袋・ブーツ）
  // =========================================================================
  function createPrinceCharacter(princeIndex, mats) {
    const root = new THREE.Group();
    const upperBody = new THREE.Group();
    root.add(upperBody);

    const tunicMats = [mats.princeTunic1, mats.princeTunic2, mats.princeTunic3];
    const gemMats = [mats.crownGemSapphire, mats.crownGemEmerald, mats.crownGemRuby];
    const hairMats = [mats.hairChestnutMat, mats.hairDarkUmberMat, mats.hairGoldenBrownMat];
    const irisColors = [0x1c2538, 0x192e28, 0x2f2018];

    const tunicMat = tunicMats[princeIndex % 3];
    const gemMat = gemMats[princeIndex % 3];
    const hairMat = hairMats[princeIndex % 3];

    // 1. クリーム白タイツの両脚 ＋ 折り返しカフス＆金バックル付きの立体王子様ブーツ（底面 y = 0.000m）
    const legGeo = createTaperedCapsuleGeometry(0.046, 0.056, 0.25, 22, 6);
    const bootShaftGeo = new THREE.CylinderGeometry(0.058, 0.050, 0.17, 22);
    const bootCuffGeo = new THREE.CylinderGeometry(0.068, 0.059, 0.052, 22);
    const bootFootGeo = createRoundedBoxGeometry(0.106, 0.068, 0.195, 0.026, 3, 0.6);
    const bootSoleGeo = createRoundedBoxGeometry(0.112, 0.018, 0.202, 0.006, 2, 0.6);
    const bootHeelGeo = createRoundedBoxGeometry(0.104, 0.026, 0.068, 0.005, 2, 0.6);
    const miniBuckleGeo = createRoundedBoxGeometry(0.032, 0.026, 0.012, 0.003, 2, 0.3);

    for (let s = -1; s <= 1; s += 2) {
      const lx = s * 0.112;
      const leg = new THREE.Mesh(legGeo, mats.princeTightsMat);
      leg.position.set(lx, 0.32, 0);
      leg.castShadow = true;
      root.add(leg);

      const bootShaft = new THREE.Mesh(bootShaftGeo, mats.princeBootLeatherMat);
      bootShaft.position.set(lx, 0.135, 0.004);
      bootShaft.castShadow = true;
      root.add(bootShaft);

      const bootCuff = new THREE.Mesh(bootCuffGeo, mats.princeBootLeatherMat);
      bootCuff.position.set(lx, 0.215, 0.006);
      bootCuff.rotation.x = 0.08;
      bootCuff.castShadow = true;
      root.add(bootCuff);

      const bootFoot = new THREE.Mesh(bootFootGeo, mats.princeBootLeatherMat);
      bootFoot.position.set(lx, 0.048, 0.034);
      bootFoot.castShadow = true;
      root.add(bootFoot);

      const sole = new THREE.Mesh(bootSoleGeo, mats.darkApronTrim);
      sole.position.set(lx, 0.015, 0.036); // つま先側ソール
      root.add(sole);

      const heel = new THREE.Mesh(bootHeelGeo, mats.darkApronTrim);
      heel.position.set(lx, 0.013, -0.028); // 底面 y = 0.000m に厳密接地
      root.add(heel);

      const bkl = new THREE.Mesh(miniBuckleGeo, mats.princeCrownFoil);
      bkl.position.set(lx, 0.082, 0.072);
      bkl.rotation.x = -0.35;
      root.add(bkl);
    }

    // 2. ロイヤルチュニック胴体（LatheGeometry 32分割）＋ 裾金縁トリム ＋ 胸元金モール3段 ＋ 真鍮バックルベルト
    const tunicPts = [
      new THREE.Vector2(0.006, 0.42),
      new THREE.Vector2(0.315, 0.42),
      new THREE.Vector2(0.285, 0.56),
      new THREE.Vector2(0.232, 0.74),
      new THREE.Vector2(0.198, 0.90),
      new THREE.Vector2(0.238, 1.15),
      new THREE.Vector2(0.135, 1.24),
      new THREE.Vector2(0.006, 1.24)
    ];
    const tunicGeo = new THREE.LatheGeometry(tunicPts, 32);
    const tunic = new THREE.Mesh(tunicGeo, tunicMat);
    tunic.castShadow = true;
    tunic.receiveShadow = true;
    upperBody.add(tunic);

    // 裾の金縁トリムリング
    const hemTrimGeo = new THREE.TorusGeometry(0.310, 0.014, 14, 36);
    hemTrimGeo.rotateX(Math.PI * 0.5);
    const hemTrim = new THREE.Mesh(hemTrimGeo, mats.princeCrownFoil);
    hemTrim.position.y = 0.425;
    upperBody.add(hemTrim);

    // 胸元の金モール飾り紐（フロッグ留め3段）
    const frogCordGeo = createRoundedBoxGeometry(0.20, 0.018, 0.022, 0.006, 2, 0.5);
    const frogBtnGeo = new THREE.SphereGeometry(0.015, 12, 10);
    for (let f = 0; f < 3; f++) {
      const fy = 0.96 + f * 0.082;
      const fz = 0.198 + f * 0.010;
      const fw = 0.86 + f * 0.10;
      const cord = new THREE.Mesh(frogCordGeo, mats.princeCrownFoil);
      cord.scale.set(fw, 1, 1);
      cord.position.set(0, fy, fz);
      upperBody.add(cord);

      for (let s = -1; s <= 1; s += 2) {
        const btn = new THREE.Mesh(frogBtnGeo, mats.princeCrownFoil);
        btn.position.set(s * 0.088 * fw, fy, fz + 0.008);
        upperBody.add(btn);
      }
    }

    // ベルト＋立体真鍮バックル
    const beltGeo = new THREE.TorusGeometry(0.206, 0.024, 18, 36);
    beltGeo.rotateX(Math.PI * 0.5);
    const belt = new THREE.Mesh(beltGeo, mats.princeCrownFoil);
    belt.position.y = 0.85;
    upperBody.add(belt);

    const buckleFrame = new THREE.Mesh(
      createRoundedBoxGeometry(0.078, 0.068, 0.026, 0.008, 2, 0.5),
      mats.brushedBrass
    );
    buckleFrame.position.set(0, 0.85, 0.218);
    const buckleGem = new THREE.Mesh(new THREE.SphereGeometry(0.018, 14, 12), gemMat);
    buckleGem.scale.set(1.0, 1.2, 0.6);
    buckleGem.position.set(0, 0.85, 0.232);
    upperBody.add(buckleFrame, buckleGem);

    // 首元の白いフリル立ち襟（波打つプリーツ環）
    const ruffGeo = new THREE.TorusGeometry(0.128, 0.028, 16, 36);
    ruffGeo.rotateX(Math.PI * 0.5);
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

    // 肩口の丸みのあるパフスリーブ肩飾り（左右各5ひだギャザー球）
    const puffSleeveGeo = new THREE.SphereGeometry(0.095, 24, 18);
    const psPos = puffSleeveGeo.attributes.position;
    for (let i = 0; i < psPos.count; i++) {
      const px = psPos.getX(i);
      const py = psPos.getY(i);
      const pz = psPos.getZ(i);
      const ang = Math.atan2(pz, px);
      const gath = 1.0 + 0.12 * Math.cos(ang * 5.0);
      psPos.setXYZ(i, px * gath, py * 0.92, pz * gath);
    }
    puffSleeveGeo.computeVertexNormals();

    for (let s = -1; s <= 1; s += 2) {
      const puff = new THREE.Mesh(puffSleeveGeo, tunicMat);
      puff.position.set(s * 0.235, 1.155, 0.02);
      puff.castShadow = true;
      upperBody.add(puff);
    }

    // 背中で揺れる3D非周期ドレープマント
    const capeGeo = createPleatedCurtainGeometry(0.72, 0.88, 5, 32, 20, princeIndex * 7 + 3, false);
    const cape = new THREE.Mesh(capeGeo, mats.princeCape);
    cape.position.set(0, 0.77, -0.21);
    cape.rotation.x = 0.18;
    cape.castShadow = true;
    upperBody.add(cape);

    // 3. 自然な幼児頭蓋シルエット頭部（y = 1.43m, 32x28分割）＋ 耳・鼻・層構造の瞳・歌う眉・2層立体口腔
    const headPts = [];
    const headSegY = 24;
    const headR = 0.205;
    headPts.push(new THREE.Vector2(0.004, -headR));
    for (let i = 1; i < headSegY; i++) {
      const t = i / headSegY; // 0=顎先, 1=頭頂
      const phi = (t - 0.5) * Math.PI;
      // 顎側(t<0.45)がわずかにすぼまり、頬と頭頂がふっくら丸い幼児プロポーション
      const jawTaper = t < 0.48 ? 0.88 + (t / 0.48) * 0.12 : 1.0 + Math.sin((t - 0.48) * Math.PI) * 0.03;
      const r = Math.max(0.004, Math.cos(phi) * headR * jawTaper);
      const y = Math.sin(phi) * headR * 1.03;
      headPts.push(new THREE.Vector2(r, y));
    }
    headPts.push(new THREE.Vector2(0.004, headR * 1.03));

    const headGeo = new THREE.LatheGeometry(headPts, 32);
    const head = new THREE.Mesh(headGeo, mats.childSkinBisque);
    head.position.set(0, 1.43, 0.02);
    head.castShadow = true;
    head.receiveShadow = true;
    upperBody.add(head);

    // 左右の立体耳
    const earGeo = new THREE.SphereGeometry(0.036, 16, 14);
    earGeo.scale(0.48, 1.12, 0.78);
    for (let s = -1; s <= 1; s += 2) {
      const ear = new THREE.Mesh(earGeo, mats.childSkinBisque);
      ear.position.set(s * 0.196, 1.425, 0.015);
      ear.rotation.y = s * -0.22;
      upperBody.add(ear);
    }

    // 白目＋王子ごとの宝石ニュアンス濃色虹彩＋キャッチライト
    const prIrisMat = mats.eyeDarkGloss.clone();
    prIrisMat.color.setHex(irisColors[princeIndex % 3]);

    const pScleraGeo = new THREE.SphereGeometry(0.035, 20, 16);
    pScleraGeo.scale(1.02, 1.10, 0.58);
    const pIrisGeo = new THREE.SphereGeometry(0.024, 20, 16);
    pIrisGeo.scale(1.0, 1.06, 0.65);
    const pCatchGeo = new THREE.SphereGeometry(0.0072, 10, 8);

    for (let s = -1; s <= 1; s += 2) {
      const sc = new THREE.Mesh(pScleraGeo, mats.eyeScleraIvory);
      sc.position.set(s * 0.070, 1.445, 0.204);
      upperBody.add(sc);

      const ir = new THREE.Mesh(pIrisGeo, prIrisMat);
      ir.position.set(s * 0.068, 1.445, 0.215);
      upperBody.add(ir);

      const ct = new THREE.Mesh(pCatchGeo, mats.eyeCatchlightWhite);
      ct.position.set(s * 0.068 + 0.007, 1.453, 0.229);
      upperBody.add(ct);
    }

    // 歌唱に合わせて動く立体眉
    const brows = [];
    const pBrowGeo = new THREE.TorusGeometry(0.032, 0.0058, 10, 16, Math.PI * 0.68);
    for (let s = -1; s <= 1; s += 2) {
      const br = new THREE.Mesh(pBrowGeo, hairMat);
      br.position.set(s * 0.070, 1.486, 0.206);
      br.rotation.z = Math.PI * 0.16 - s * 0.08;
      upperBody.add(br);
      brows.push(br);
    }

    // 立体小鼻＆ほっぺ
    const pNose = new THREE.Mesh(new THREE.SphereGeometry(0.019, 16, 14), mats.childSkinBisque);
    pNose.scale.set(0.95, 1.05, 1.08);
    pNose.position.set(0, 1.412, 0.222);
    upperBody.add(pNose);

    const pCheekGeo = new THREE.SphereGeometry(0.033, 18, 14);
    pCheekGeo.scale(1.15, 0.76, 0.45);
    for (let s = -1; s <= 1; s += 2) {
      const ch = new THREE.Mesh(pCheekGeo, mats.childCheekRose);
      ch.position.set(s * 0.118, 1.396, 0.196);
      ch.rotation.y = s * 0.36;
      upperBody.add(ch);
    }

    // 2層立体口腔（暗い口内楕円球 ＋ 紅い唇トーラスリム）
    const mouth = new THREE.Group();
    mouth.position.set(0, 1.358, 0.208);
    const mCavity = new THREE.Mesh(new THREE.SphereGeometry(0.028, 18, 14), mats.characterMouthCavity);
    mCavity.scale.set(1.08, 0.92, 0.45);
    mCavity.position.z = -0.004;
    mouth.add(mCavity);

    const mLip = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0078, 16, 24), mats.characterLipRose);
    mLip.scale.set(1.08, 0.92, 0.75);
    mLip.position.z = 0.002;
    mouth.add(mLip);
    upperBody.add(mouth);

    // 4. 王子3人それぞれのボリューム立体ウィッグ（坊主頭を廃止し頭頂・後頭部・もみあげ・前髪を完全造形）
    const wigPieces = [];
    // 後頭部〜頭頂を豊かに包むベースウィッグドーム
    const wigDome = new THREE.SphereGeometry(0.216, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.66);
    wigDome.rotateX(-0.42);
    wigDome.translate(0, 1.442, -0.002);
    wigPieces.push(wigDome);

    // 左右のもみあげ房
    for (let s = -1; s <= 1; s += 2) {
      const sideLock = createTaperedCapsuleGeometry(0.018, 0.032, 0.12, 12, 5);
      sideLock.scale(0.68, 1.0, 1.1);
      sideLock.rotateX(0.18);
      sideLock.translate(s * 0.188, 1.44, 0.095);
      wigPieces.push(sideLock);
    }

    if (princeIndex % 3 === 0) {
      // 第1王子：栗色の流れる王子様バング（9房の流麗な毛束）
      for (let b = 0; b < 7; b++) {
        const t = b / 6;
        const sweep = createTaperedCapsuleGeometry(0.016, 0.030, 0.115, 12, 5);
        sweep.scale(1.22, 1.0, 0.62);
        sweep.rotateZ(0.42 - t * 0.28);
        sweep.rotateX(0.32);
        sweep.translate(-0.11 + t * 0.22, 1.535 - t * 0.024, 0.176 - Math.abs(t - 0.5) * 0.045);
        wigPieces.push(sweep);
      }
      // 襟足の柔らかな外ハネ2房
      for (let s = -1; s <= 1; s += 2) {
        const nape = createTaperedCapsuleGeometry(0.022, 0.034, 0.095, 12, 4);
        nape.rotateZ(s * 0.35);
        nape.translate(s * 0.12, 1.32, -0.14);
        wigPieces.push(nape);
      }
    } else if (princeIndex % 3 === 1) {
      // 第2王子：黒茶の丸みあるマッシュボブ（10房の重なりボブ）
      for (let b = -3; b <= 3; b++) {
        const ang = b * 0.24;
        const bobLock = createTaperedCapsuleGeometry(0.022, 0.032, 0.105, 12, 5);
        bobLock.scale(1.25, 1.0, 0.65);
        bobLock.rotateY(ang);
        bobLock.rotateX(0.28);
        bobLock.translate(Math.sin(ang) * 0.185, 1.53, 0.02 + Math.cos(ang) * 0.178);
        wigPieces.push(bobLock);
      }
      const backBob = new THREE.SphereGeometry(0.195, 20, 14, Math.PI * 0.75, Math.PI * 1.5, Math.PI * 0.25, Math.PI * 0.55);
      backBob.translate(0, 1.41, -0.015);
      wigPieces.push(backBob);
    } else {
      // 第3王子：金茶の華やかなカールヘア（11個の立体カールリングレット）
      for (let c = 0; c < 11; c++) {
        const ang = -1.75 + (c / 10) * 3.5;
        const rCurl = 0.042 + (c % 2) * 0.008;
        const curl = new THREE.SphereGeometry(rCurl, 14, 12);
        const cy = 1.535 - (Math.abs(ang) > 1.0 ? 0.08 : (c % 2) * 0.016);
        curl.translate(Math.sin(ang) * 0.188, cy, 0.02 + Math.cos(ang) * 0.182);
        wigPieces.push(curl);
      }
    }
    const wigMesh = new THREE.Mesh(mergeBufferGeometries(wigPieces, false), hairMat);
    wigMesh.castShadow = true;
    upperBody.add(wigMesh);

    // 5. 浮かない王冠の精密フィット（y = 1.545m, rotation.x = -0.07、ベルベット内帽子＋縁飾り金バンド＋6枚百合突起＋6粒カボション宝石）
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 1.532, 0.004);
    crownGroup.rotation.x = -0.07;

    // ① 内側の深紅ベルベットクッションキャップ（立体髪との隙間ゼロを完全保証）
    const cushionGeo = new THREE.SphereGeometry(0.163, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.58);
    cushionGeo.scale(1.0, 0.68, 1.0);
    const cushionCap = new THREE.Mesh(cushionGeo, mats.velvetCurtain);
    cushionCap.position.y = -0.012;
    crownGroup.add(cushionCap);

    // ② 金箔バンド（半径 0.168m, 32分割）＋ 上下縁飾りロールリング ＋ ③ 6枚の百合突起 ＋ ④ 6粒の宝石（マテリアル別に結合してドローコール最小化）
    const bandR = 0.168;
    const crownGoldPieces = [];
    const crownGemPieces = [];

    const bandGeo = new THREE.CylinderGeometry(bandR * 1.02, bandR, 0.088, 32, 1, false);
    crownGoldPieces.push(bandGeo);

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
    const crownGemMesh = new THREE.Mesh(mergeBufferGeometries(crownGemPieces, false), gemMat);
    crownGroup.add(crownGoldMesh, crownGemMesh);
    upperBody.add(crownGroup);

    // 6. 2節の腕（上腕スリーブ ＋ 肘曲げ0.38rad ＋ 前腕スリーブ ＋ 白フリルカフス ＋ 白手袋5本指造形）
    const arms = [];
    const upperArmGeo = createTaperedCapsuleGeometry(0.044, 0.052, 0.17, 24, 6);
    const foreArmGeo = createTaperedCapsuleGeometry(0.038, 0.044, 0.165, 24, 6);
    const wristRuffGeo = new THREE.CylinderGeometry(0.052, 0.038, 0.042, 20, 1, true);
    const glovePalmGeo = new THREE.SphereGeometry(0.042, 18, 16);
    glovePalmGeo.scale(0.95, 1.12, 0.56);
    const fingerBaseGeo = createTaperedCapsuleGeometry(0.0075, 0.009, 0.036, 10, 4);
    const gloveThumbGeo = createTaperedCapsuleGeometry(0.0085, 0.010, 0.030, 10, 4);

    for (let s = -1; s <= 1; s += 2) {
      const shoulderPiv = new THREE.Group();
      shoulderPiv.position.set(s * 0.235, 1.14, 0.03);
      shoulderPiv.rotation.z = s * 0.34;
      shoulderPiv.rotation.x = -0.32;

      const uArm = new THREE.Mesh(upperArmGeo, tunicMat);
      uArm.position.set(0, -0.09, 0);
      uArm.castShadow = true;
      shoulderPiv.add(uArm);

      // 肘関節ピボット（自然な曲げ角 0.38 rad + 内向き寄せ）
      const elbowPiv = new THREE.Group();
      elbowPiv.position.set(0, -0.185, 0);
      elbowPiv.rotation.x = -0.58;
      elbowPiv.rotation.z = s * -0.38;
      shoulderPiv.add(elbowPiv);

      const fArm = new THREE.Mesh(foreArmGeo, tunicMat);
      fArm.position.set(0, -0.088, 0);
      fArm.castShadow = true;
      elbowPiv.add(fArm);

      const cuff = new THREE.Mesh(wristRuffGeo, mats.princeWhiteCloth);
      cuff.position.set(0, -0.175, 0);
      elbowPiv.add(cuff);

      // 立体的な白い手袋の手（手のひら＋親指＋軽く開いて歌を表現する4本指）
      const handPieces = [glovePalmGeo.clone()];
      const thG = gloveThumbGeo.clone();
      thG.rotateX(-0.25);
      thG.rotateZ(s * 0.65);
      thG.translate(-s * 0.034, 0.012, 0.014);
      handPieces.push(thG);

      for (let fg = 0; fg < 4; fg++) {
        const spread = (fg - 1.5) * 0.14;
        const lenMul = fg === 1 || fg === 2 ? 1.06 : 0.92;
        const fG = fingerBaseGeo.clone();
        fG.scale(1, lenMul, 1);
        fG.rotateX(-0.24);
        fG.rotateZ(spread);
        fG.translate((fg - 1.5) * 0.016, -0.044, 0.008 + Math.abs(fg - 1.5) * -0.003);
        handPieces.push(fG);
      }
      const handMesh = new THREE.Mesh(mergeBufferGeometries(handPieces, false), mats.princeWhiteCloth);
      handMesh.position.set(0, -0.222, 0.008);
      handMesh.rotation.y = s * -0.35;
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
      cape: cape,
      arms: arms,
      crownGroup: crownGroup
    };
  }

  // 過負荷破綻時に袖から飛び出してくる黒子先生（頭巾ひだ・帯・足袋・拍子木付きの立体造形）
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

    // 黒足袋の両足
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

    // 黒子頭巾と顔垂れ幕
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

  // 客席最前列の三脚付き公式ビデオカメラ（滑らかな光学コーティングレンズ＆5弁花チャーム付き）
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

    // 雲台パンハンドル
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

    // 上部ガンマイク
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
  // 【弱点4解消】脱メロン茂み複合ジオメトリ（ベニヤ雲形板＋L字脚＋凹凸フェルト5塊＋飛び出す10枚葉ブレード）
  // =========================================================================
  function createMultiLayerFeltBushGeometry() {
    const pieces = [];
    const whiteCol = new THREE.Color(0xffffff);
    const shadedGreenTint = new THREE.Color(0xc8dcc4);
    const woodBackTint = new THREE.Color(0x6c533d);

    // ① 学芸会のベニヤ切り抜き風・底面フラット雲形ベース板 ＋ 裏の小さな木製L字スタンド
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

    // ② 大小5個の非対称凹凸 IcosahedronGeometry(r, 2) 塊（底面 y>=0 フラット接地）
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

    // ③ 輪郭から外へぴょこぴょこ飛び出す10枚の立体ベベル葉ブレード（葉の輪郭がはっきり読める造形）
    const bladeAngles = [-1.25, -0.98, -0.70, -0.42, -0.15, 0.14, 0.42, 0.72, 1.02, 1.28];
    for (let b = 0; b < 10; b++) {
      const ang = bladeAngles[b];
      const blade = createBeveledFeltLeafBladeGeometry(0.68 + (b % 3) * 0.10);
      blade.rotateZ(-ang * 0.92);
      blade.rotateX(0.22 + (b % 2) * 0.24 - 0.12);
      blade.rotateY((b % 3 - 1) * 0.28);
      const rad = 0.28 + (b % 2) * 0.06;
      const bx = Math.sin(ang) * rad * 1.25;
      const by = 0.14 + Math.cos(ang * 0.85) * 0.24;
      const bz = 0.04 + (b % 3 - 1) * 0.06;
      blade.translate(bx, by, bz);
      paintGeometryColor(blade, b % 2 === 0 ? whiteCol : shadedGreenTint);
      pieces.push(blade);
    }

    return mergeBufferGeometries(pieces, true);
  }

  // 手作り木製切り株＆小キノコ・若葉束の複合ジオメトリ（8基用：樹皮側面＋明るい年輪上面＋脇の小キノコ＆立体葉2枚）
  function createHandcraftedStumpGeometry() {
    const pieces = [];
    const barkCol = new THREE.Color(0x8e6b4e);
    const heartwoodCol = new THREE.Color(0xe6cca5);
    const ringWoodCol = new THREE.Color(0xc9a578);
    const sproutCol = new THREE.Color(0x63b25a);
    const mushStemCol = new THREE.Color(0xf0e4cf);
    const mushCapCol = new THREE.Color(0xd64a42);

    // 5本の裾広がり根張りを持つ切り株本体（24分割 × 8段）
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

      // 5方向の根張り隆起と切り口の緩やかな傾き
      const rootFlare = Math.pow(Math.max(0.0, 1.0 - hFrac), 1.9) * (0.075 * Math.cos(theta * 5.0 + 0.4) + 0.03 * Math.sin(theta * 3.0));
      const barkBump = Math.cos(theta * 11.0) * 0.012;
      if (r > 0.005) {
        const nr = r + rootFlare + barkBump * (1.0 - (ny > 0.7 ? 0.6 : 0.0));
        x = (x / r) * nr;
        z = (z / r) * nr;
      }
      y += x * 0.06; // 自然な斜め切り口
      pos.setXYZ(i, x, Math.max(0.0, y), z);

      if (ny > 0.65) {
        // 切り株上面：明るい木肌と同心円年輪グラデーション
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

    // 根元に添えた立体若葉2枚
    for (let lf = 0; lf < 2; lf++) {
      const leaf = createBeveledFeltLeafBladeGeometry(0.55 - lf * 0.10);
      leaf.rotateZ(lf === 0 ? -0.45 : 0.55);
      leaf.rotateX(0.30);
      leaf.translate(0.24 - lf * 0.06, 0.03, 0.14 + lf * 0.04);
      paintGeometryColor(leaf, sproutCol);
      pieces.push(leaf);
    }

    // 切り株の脇にちょこんと生えた手作りフェルト小キノコ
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

  // 客席椅子の立体複合ジオメトリ（布張り座面・背もたれクッション＋濃色木製トップレール＆左右ひじ掛け）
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

  // 客席保護者の脱クローン複合シルエットジオメトリ（丸みのある肩・胴体 ＋ 首 ＋ 後頭部・耳・髪型ニュアンス）
  function createAudienceParentCompositeGeometry() {
    const pieces = [];
    const clothBase = new THREE.Color(0xffffff); // setColorAt で5色の暗い服色を乗算
    const hairShade = new THREE.Color(0x6e6472);  // 服色より一段落ち着いたダークヘアトーン

    // 肩と上胴体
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

    // 首
    const neck = new THREE.CylinderGeometry(0.056, 0.068, 0.10, 16);
    neck.translate(0, 0.22, -0.01);
    paintGeometryColor(neck, hairShade);
    pieces.push(neck);

    // 後頭部＋まとめ髪クラウン＋両耳ニュアンス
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

  // エプロン前縁のクラムシェル（貝殻フード）型・真鍮フットライト筐体ジオメトリ（客席側を遮光し舞台側 -Z へ開く）
  function createClamshellFootlightHoodGeometry() {
    const pieces = [];
    const basePlate = createRoundedBoxGeometry(0.24, 0.024, 0.18, 0.008, 2, 0.8);
    basePlate.translate(0, 0.012, 0);
    pieces.push(basePlate);

    // 客席側(+Z)を覆って舞台側(-Z)へ開いた貝殻シェード＋3本のリブ畝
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

  // 独唱の立体8分音符（♪）ジオメトリ（単純球からの脱却）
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

  // 舞台奥グラウンドロウ（針葉樹林シルエット書き割り・夜の山並み書き割り）生成
  function createPineForestGroundRowMesh(mats) {
    const W = 13.8;
    const sh = new THREE.Shape();
    sh.moveTo(-W * 0.5, -0.15);
    sh.lineTo(W * 0.5, -0.15);

    const treeCount = 34;
    for (let i = treeCount; i >= 0; i--) {
      const t = i / treeCount;
      const cx = (t - 0.5) * W;
      // 中央より左右袖側が少し高く舞台を包み込む針葉樹シルエット（高さ 0.85〜1.48m）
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

    // 0. 拡張された夜空ホリゾント曲面幕（z = -6.8m, 半径26m で最大オービット±0.76radでも一切切れ目ゼロ）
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

    // 舞台奥の2層シルエット書き割り山並み（グラウンドロウ：舞台後端 z=-4.5m の虚空断絶を完全排除）
    const pineGroundRow = createPineForestGroundRowMesh(mats);
    const mountainGroundRow = createNightMountainGroundRowMesh(mats);
    scene.add(pineGroundRow, mountainGroundRow);

    // ホリゾント手前に上部バトンから極細ワイヤーで吊るされた金紙クラフト立体三日月（直径0.78m）＆立体五芒星14個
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
      // 三日月と重なりすぎない高さ配置 (4.05〜5.55m)
      const sy = 3.55 + detHash(st, 93) * 1.25 + (Math.abs(sx + 2.35) < 0.75 ? 0.35 : 0.0);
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

    // 左右舞台袖奥の黒マスク幕パネル ＆ スチール照明サイドタワー（x = ±5.65m, z = -4.2〜+2.2m）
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

      // スチール照明サイドブームタワー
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

    // 1. 舞台メインフロア（外寸厳密一致 12.8m × 0.85m × 8.6m、上面が厳密に y = 0.000m）
    const stageDeckGeo = createRoundedBoxGeometry(12.8, 0.85, 8.6, 0.08, 4, 3.2);
    const stageDeck = new THREE.Mesh(stageDeckGeo, mats.stageFloor);
    stageDeck.position.set(0, -0.425, -0.2);
    stageDeck.receiveShadow = true;
    scene.add(stageDeck);

    // 舞台手前のエプロン縁（深焦げ茶ステインオーク・実効roughness 0.54〜0.68 で濡れ赤プラ反射ゼロ）
    const apronEdgeGeo = createRoundedBoxGeometry(13.1, 0.22, 0.42, 0.04, 4, 3.2);
    const apronEdge = new THREE.Mesh(apronEdgeGeo, mats.darkApronTrim);
    apronEdge.position.set(0, -0.105, 4.08);
    apronEdge.receiveShadow = true;
    scene.add(apronEdge);

    // 舞台右手前の手作り「小川」小道具（流れる水色セロファン波紋 ＋ 丸石18個＆フェルト苔パフ10個の立体縁枠）
    const brookGroup = new THREE.Group();
    brookGroup.position.set(2.85, 0.0, 3.52);
    scene.add(brookGroup);

    const brookWaterGeo = createRoundedBoxGeometry(3.45, 0.024, 0.46, 0.010, 3, 1.8);
    const brookMesh = new THREE.Mesh(brookWaterGeo, mats.stageBrookWaterProp);
    brookMesh.position.y = 0.014;
    brookMesh.receiveShadow = true;
    brookGroup.add(brookMesh);
    lightingSys.attachContactAOShadow(brookGroup, 1.92, 0.36, 0.007, 0.48, true);

    const pebblePieces = [];
    const mossPieces = [];
    for (let p = 0; p < 18; p++) {
      const ang = (p / 18) * Math.PI * 2;
      const px = Math.cos(ang) * 1.74 + (detHash(p, 61) - 0.5) * 0.10;
      const pz = Math.sin(ang) * 0.25 + (detHash(p, 63) - 0.5) * 0.04;
      const peb = new THREE.IcosahedronGeometry(0.068 + (p % 3) * 0.016, 2);
      peb.scale(1.28, 0.56, 0.92);
      peb.rotateY(detHash(p, 65) * 3.14);
      computeSmoothWeldedNormals(peb);
      peb.translate(px, 0.026, pz);
      pebblePieces.push(peb);

      if (p % 2 === 0) {
        const ms = getDisplacedFeltPuffGeometry(p).clone();
        ms.scale(0.075, 0.048, 0.068);
        ms.translate(px * 0.96, 0.032, pz * 1.04);
        mossPieces.push(ms);
      }
    }
    const pebbleBorderMesh = new THREE.Mesh(mergeBufferGeometries(pebblePieces, false), mats.brookPebbleStoneMat);
    pebbleBorderMesh.castShadow = true;
    pebbleBorderMesh.receiveShadow = true;
    const mossBorderMesh = new THREE.Mesh(mergeBufferGeometries(mossPieces, false), mats.feltFoliageMoss);
    mossBorderMesh.castShadow = true;
    brookGroup.add(pebbleBorderMesh, mossBorderMesh);

    // 講堂の低い客席床（広い暗い床面）
    const hallFloorGeo = new THREE.PlaneGeometry(38, 28);
    hallFloorGeo.rotateX(-Math.PI * 0.5);
    applyWorldBoxUVs(hallFloorGeo, 3.2, 3.2);
    const hallFloor = new THREE.Mesh(hallFloorGeo, mats.darkApronTrim);
    hallFloor.position.set(0, -0.85, 6.2);
    hallFloor.receiveShadow = true;
    scene.add(hallFloor);

    // プロセニアムアーチ左右のレンガ柱と上梁（正規化ワールドUV適用済み）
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

    // 2. 【弱点5＆2解消】床面フラッシュ化した回転舞台（舞台盆：上面 y = 0.004m、真鍮見切りリング上面 y = 0.007m）＋ 中央アーチ書き割り大道具
    const turntableGroup = new THREE.Group();
    turntableGroup.position.set(0, 0.0, -0.35);
    turntableGroup.userData = { interactKind: 'turntable' };

    const ttDiscGeo = new THREE.CylinderGeometry(2.75, 2.76, 0.06, 72);
    const ttDisc = new THREE.Mesh(ttDiscGeo, mats.turntableDeck);
    ttDisc.position.y = -0.026; // 上面が厳密に y = -0.026 + 0.030 = +0.004m
    ttDisc.receiveShadow = true;
    ttDisc.userData = turntableGroup.userData;
    turntableGroup.add(ttDisc);

    // フラット寄り真鍮ベベル見切りリング（上面 y = +0.007m）
    const ttRimGeo = new THREE.TorusGeometry(2.755, 0.018, 18, 72);
    ttRimGeo.rotateX(Math.PI * 0.5);
    ttRimGeo.scale(1.0, 0.35, 1.0); // 断面縦半径 = 0.0063m
    const ttRim = new THREE.Mesh(ttRimGeo, mats.brushedBrass);
    ttRim.position.y = 0.0007; // 上端 = 0.0007 + 0.0063 = 0.007m
    ttRim.userData = turntableGroup.userData;
    turntableGroup.add(ttRim);

    // 中央の古城チューダーアーチ書き割り大道具＋底面全長の接地AO帯（3.05 × 0.44m）
    const archScenery = createTudorArchSceneryDivider(mats, turntableGroup.userData);
    turntableGroup.add(archScenery.group);
    const dividerAO = lightingSys.attachContactAOShadow(turntableGroup, 1.525, 0.23, 0.0055, 0.62, true);
    dividerAO.position.z = -0.15;

    scene.add(turntableGroup);
    interactables.push(ttDisc, ttRim);
    for (let pm = 0; pm < archScenery.pickMeshes.length; pm++) {
      interactables.push(archScenery.pickMeshes[pm]);
    }

    // 3. 上部の吊りバトン＆照明器具筐体（バーンドア・ヨーク金具付き立体スポット灯体）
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

    // 4. 非周期重力ドレープ・ベルベット舞台幕（64x32袖幕・前幕 ＋ 84x24の3連カテナリー水引幕 ＋ 立体金フリンジ＆タッセル）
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

      // 裾の立体金フリンジ帯
      const hemFringe = createGoldFringeTrimGroup(2.42, -3.05, false, 30, mats);
      hemFringe.traverse(function (ch) { ch.userData = mesh.userData; });
      mesh.add(hemFringe);

      // 前幕には立体金撚り紐タッセル留め具を装着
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

    // 上部の水引バランス幕（84x24分割・3連カテナリースワッグ曲線＋立体金フリンジ＆タッセル房）
    const valanceGeo = createPleatedCurtainGeometry(11.8, 1.56, 15, 84, 24, 31, true);
    const valanceMesh = new THREE.Mesh(valanceGeo, mats.velvetCurtain);
    valanceMesh.position.set(0, 5.66, 2.88);
    valanceMesh.castShadow = true;
    const valanceFringe = createGoldFringeTrimGroup(11.75, -0.77, true, 78, mats);
    valanceMesh.add(valanceFringe);
    curtainGroup.add(valanceMesh);

    // 5. 木の役の子どもたち 12体（全員別個体＋台車角丸接触AO 1.15x1.05m opacity 0.62＋台車上の幹根元AO）
    const treeActors = [];
    for (let i = 0; i < specCounts.TOTAL_FOREST_TREE_KIDS; i++) {
      const actor = createTreeKidCharacter(i, i === 0, mats, lightingSys);
      scene.add(actor.root);
      lightingSys.registerCharacterMultiShadow(actor.root, 0.50, 1.95, {
        isDollyRect: true,
        sizeX: 1.15,
        sizeZ: 1.05,
        aoOpacity: 0.62
      });
      treeActors.push(actor);
      interactables.push(actor.hitMesh);
    }

    // 6. 独唱する主役の王子 3体（ベースAO直径0.78m opacity 0.38 ＋ 左右ブーツ直下濃AO直径0.26m opacity 0.65）
    const princeActors = [];
    for (let p = 0; p < specCounts.PRINCE_SOLOISTS; p++) {
      const pr = createPrinceCharacter(p, mats);
      scene.add(pr.root);
      lightingSys.registerCharacterMultiShadow(pr.root, 0.39, 1.75, {
        hasDualFeet: true,
        sizeX: 0.78,
        sizeZ: 0.78,
        aoOpacity: 0.38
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
    // 9. InstancedMesh 群（すべて素の図形を廃した複合立体ジオメトリ＋setColorAt個体差）
    // =========================================================================
    const dummy = new THREE.Object3D();
    const tmpInstCol = new THREE.Color();

    // (A) 3枚組フェルト葉クラスタ 180個（計540葉相当、各木の樹冠パフ表面法線に沿って配置＋5色グラデーション）
    const threeLeafClusterGeo = createThreeLeafClusterGeometry();
    const instancedLeaves = new THREE.InstancedMesh(
      threeLeafClusterGeo,
      mats.feltInstancedLeafMat,
      specCounts.INSTANCED_FELT_LEAVES
    );
    instancedLeaves.castShadow = true;

    const leafClusterHexes = [
      PAL.feltOurLeaf.hex,
      PAL.feltLeafBright.hex,
      PAL.feltLeafMid.hex,
      PAL.feltLeafOlive.hex,
      PAL.feltLeafMoss.hex
    ];

    const leafAnchors = [];
    for (let i = 0; i < specCounts.INSTANCED_FELT_LEAVES; i++) {
      const hostIdx = i % specCounts.TOTAL_FOREST_TREE_KIDS;
      const samples = treeActors[hostIdx].surfaceSamples;
      const smp = samples[Math.floor(i / specCounts.TOTAL_FOREST_TREE_KIDS) % samples.length];

      // パフ表面上の決定論的方向ベクトル（外向き表面法線）
      const theta = ((i * 137.508) * Math.PI) / 180.0;
      const elev = -0.18 + ((i * 47) % 100) / 100.0 * 0.98; // 下向きになりすぎない外周〜上部
      const cosE = Math.cos(elev);
      const nx = Math.cos(theta) * cosE;
      const ny = Math.sin(elev);
      const nz = Math.sin(theta) * cosE;

      const surfR = smp.r * 0.94;
      const ox = smp.cx + nx * surfR;
      const oy = smp.cy + ny * surfR * 0.92;
      const oz = smp.cz + nz * surfR * 0.95;

      // パフ表面法線に沿う基本姿勢角
      const yaw = Math.atan2(nx, nz);
      const pitch = Math.PI * 0.42 - elev * 0.65;

      leafAnchors.push({
        hostTree: hostIdx,
        ox: ox,
        oy: oy,
        oz: oz,
        yaw: yaw,
        pitch: pitch,
        roll: (detHash(i, 111) - 0.5) * 0.8,
        scale: 0.84 + (i % 4) * 0.09,
        phase: i * 0.63
      });

      const colHex = hostIdx === 0
        ? leafClusterHexes[i % 2]
        : leafClusterHexes[1 + ((i + hostIdx) % 4)];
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
      const sc = 0.72 + (i % 4) * 0.20;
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
      PAL.feltLeafBright.hex,
      PAL.feltLeafMid.hex,
      PAL.feltLeafMoss.hex,
      PAL.feltLeafOlive.hex
    ];
    for (let b = 0; b < foliageSeedIndices.length; b++) {
      tmpInstCol.setHex(bushTintHexes[b % 4]);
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

    // (C) 客席の立体木枠付き椅子36脚 ＆ 脱クローン複合保護者シルエット36人（身長・首傾き・5色服の個体差）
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

        const hScaleParent = 0.90 + ((seatIdx * 29) % 11) * 0.020; // 0.90 .. 1.10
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

    // (D) エプロン前縁のクラムシェル真鍮フットライト筐体16基＋暖色電球16個 ＆ 舞台床スライド溝真鍮ピン32個（計48個）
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
      dummy.position.set(fx, 0.0, 3.84);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1.0, 1.0, 1.0);
      dummy.updateMatrix();
      instancedFootlights.setMatrixAt(i, dummy.matrix);

      dummy.position.set(fx, 0.048, 3.81);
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

    // (E) 王子たちの独唱を表す立体8分音符（♪）24個
    const noteGeo = createEighthMusicNoteGeometry();
    const instancedNotes = new THREE.InstancedMesh(
      noteGeo,
      mats.musicNoteGold,
      specCounts.INSTANCED_MUSIC_NOTES
    );
    scene.add(instancedNotes);

    // 初回タッチ前の操作ガイド：空中浮遊トーラスを廃止し、舞台床面(y=0.015m)に柔らかく投影される淡い暖色ピンスポット光輪デカールへ置換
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
      // 回転舞台（舞台盆フラッシュ）
      turntableGroup.rotation.y = sim.turntable.angle;
      turntableGroup.rotation.z =
        sim.turntable.status === 'CASTER_JAMMED' ? 0.032 : 0.0;

      // 吊りバトンと滑車
      battenGroup.rotation.z =
        sim.batten.status === 'SNAPPED_TILT'
          ? -0.22
          : sim.batten.tiltAngle;
      battenGroup.position.y =
        sim.batten.status === 'SNAPPED_TILT' ? 5.62 : 6.25;
      for (let p = 0; p < pulleys.length; p++) {
        pulleys[p].rotation.z = sim.turntable.angle * 2.2 + sim.curtains.wingSlideOffset * 5.0;
      }

      // 舞台奥の吊り三日月と14個の立体星の穏やかな揺れ
      moonRig.rotation.z = Math.sin(timeSec * 0.75) * 0.035;
      moonRig.rotation.y = Math.cos(timeSec * 0.52) * 0.08;
      for (let st = 0; st < starRigs.length; st++) {
        const sr = starRigs[st];
        sr.mesh.rotation.y = Math.sin(timeSec * 0.9 + sr.phase) * 0.28;
        sr.group.position.y = sr.baseY + Math.sin(timeSec * 1.15 + sr.phase) * 0.025;
      }

      // フットライト電球の点灯同期
      instancedFootlightBulbs.visible = sim.lightingState.spotlightsOn;

      // ベルベット幕（引き出し・閉幕・過負荷斜め落下）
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

      // 木の役の子どもたち 12人
      let avgForestAdvance = 0;
      for (let i = 0; i < treeActors.length; i++) {
        const actor = treeActors[i];
        const st = sim.trees[i];
        actor.root.position.x = st.x;
        actor.root.position.z = st.z;

        const normAdv = (st.z - st.startZ) / (3.22 - st.startZ);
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
          : Math.sin(timeSec * 2.1 + i * 0.9) * (0.026 + st.wobble * 0.085);
        actor.root.rotation.y = Math.sin(timeSec * 1.3 + i) * 0.075 - st.x * 0.048;

        const waveAmp = excited ? 0.52 : st.isOurChild ? 0.32 : 0.19;
        actor.armPivots[0].rotation.z = Math.sin(timeSec * 4.4 + i) * waveAmp;
        actor.armPivots[1].rotation.z = -Math.sin(timeSec * 4.4 + i + 0.6) * waveAmp;

        if (actor.flowerBadge) {
          actor.flowerBadge.rotation.z = Math.sin(timeSec * 2.4) * 0.10;
        }
      }
      avgForestAdvance /= treeActors.length;

      // 3枚組フェルト葉クラスタ InstancedMesh (180個：各木の樹冠パフ表面法線に追従してそよぐ)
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

      // 多層フェルト茂み(20基) ＋ 根張り切り株(8基) ＋ 接地AO(28枚) の前進同期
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

        // 接地AOデカール（y = 0.008m）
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

      // 独唱する王子たち 3人（舞台盆フラッシュ高さ y = 0.005m に足裏接地）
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
          actor.upperBody.rotation.x = 0.24;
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
        const mouthOpen = isSinging ? 0.55 + singWave * 0.78 : 0.28;
        actor.mouth.scale.set(1.0, mouthOpen, 1.0);

        // 歌唱に合わせた立体眉と2節の腕の豊かな表現
        const browLift = isSinging ? singWave * 0.008 : 0;
        actor.brows[0].position.y = 1.486 + browLift;
        actor.brows[1].position.y = 1.486 + browLift;

        actor.arms[0].rotation.x = -0.32 + (isSinging ? Math.sin(timeSec * 2.6 + p) * 0.22 : 0);
        actor.arms[1].rotation.x = -0.32 - (isSinging ? Math.sin(timeSec * 2.6 + p) * 0.22 : 0);

        if (isSinging) {
          singingSources.push(actor.root.position);
        }
      }

      // 歌声の立体8分音符 InstancedMesh (24個)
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

      // 客席の保護者36人（身長・横幅・首傾きの個体差を維持したまま前のめり＆拍手）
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

      // 公式ビデオカメラの赤タリーランプと液晶フード開閉
      const rec = sim.officialCamera.recording;
      tripodCamera.tallyMat.emissiveIntensity = rec
        ? 1.1 + Math.sin(timeSec * 5.5) * 0.60
        : 0.02;
      tripodCamera.tallyMat.color.setHex(rec ? 0xff2b3d : 0x33151a);
      const targetHoodRot = sim.officialCamera.hoodOpen ? 0.0 : Math.PI * 0.88;
      tripodCamera.lcdPivot.rotation.y +=
        (targetHoodRot - tripodCamera.lcdPivot.rotation.y) * 0.14;

      // 初回1操作までの非言語タッチガイド（舞台床 y = 0.015m に投影されるソフトなピンスポット光輪デカール、opacity <= 0.30）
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
        hintRingMat.opacity = 0.18 + pulse * 0.12; // 最大 0.30 以下
      } else {
        hintRing.visible = false;
      }

      // 小川の水面セロファン波紋アニメーション（横方向へゆったり流れる）
      mats.stageBrookWaterProp.map.offset.x = (timeSec * 0.05) % 1.0;
      if (mats.stageBrookWaterProp.normalMap) {
        mats.stageBrookWaterProp.normalMap.offset.x = (timeSec * 0.065) % 1.0;
        mats.stageBrookWaterProp.normalMap.offset.y = Math.sin(timeSec * 0.5) * 0.02;
      }
    }

    return {
      interactables: interactables,
      turntableGroup: turntableGroup,
      battenGroup: battenGroup,
      treeActors: treeActors,
      princeActors: princeActors,
      kurokoActor: kurokoActor,
      tripodCamera: tripodCamera,
      syncSceneWithSimulation: syncSceneWithSimulation
    };
  }

  global.StageGeometryAndModels = {
    applyWorldBoxUVs: applyWorldBoxUVs,
    createRoundedBoxGeometry: createRoundedBoxGeometry,
    buildCompleteStageScene: buildCompleteStageScene
  };
})(window);
