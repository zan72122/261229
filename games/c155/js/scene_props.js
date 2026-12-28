(function (global) {
  'use strict';

  const KC = global.KonnyakuColor;
  const KF = global.KonnyakuField;

  // Fallback RoomEnvironment matching Three.js RoomEnvironment studio light-boxes if CDN helper is absent
  function createStudioEnvironmentScene() {
    if (typeof THREE.RoomEnvironment === 'function') {
      return new THREE.RoomEnvironment();
    }
    const scene = new THREE.Scene();
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const roomMat = new THREE.MeshStandardMaterial({ side: THREE.BackSide, color: 0x26201c, roughness: 0.85, metalness: 0.0 });
    const room = new THREE.Mesh(boxGeo, roomMat);
    room.scale.set(28, 18, 28);
    scene.add(room);

    function addPanel(x, y, z, sx, sy, sz, hex, intensity) {
      const mat = new THREE.MeshBasicMaterial({ color: hex });
      mat.color.multiplyScalar(intensity);
      const m = new THREE.Mesh(boxGeo, mat);
      m.position.set(x, y, z);
      m.scale.set(sx, sy, sz);
      scene.add(m);
    }
    addPanel(-9, 7, 5, 0.4, 6, 8, 0xfff0dd, 4.5);
    addPanel(9, 6, -4, 0.4, 5, 7, 0xd8e8ff, 3.2);
    addPanel(0, 8.8, 0, 9, 0.3, 9, 0xffeedd, 3.8);
    addPanel(0, 3, 12, 8, 4, 0.3, 0xffd2a6, 2.2);
    return scene;
  }

  // Planar/box UV normalizer so ExtrudeGeometry surfaces map procedural textures cleanly without stretching
  function applyBoxUVs(geometry, uvScale) {
    geometry.computeVertexNormals();
    const pos = geometry.attributes.position;
    const nrm = geometry.attributes.normal;
    const count = pos.count;
    const uvs = new Float32Array(count * 2);
    const s = uvScale || 0.45;

    for (let i = 0; i < count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const nx = Math.abs(nrm.getX(i));
      const ny = Math.abs(nrm.getY(i));
      const nz = Math.abs(nrm.getZ(i));
      if (ny >= nx && ny >= nz) {
        uvs[i * 2] = x * s + 0.5;
        uvs[i * 2 + 1] = z * s + 0.5;
      } else if (nx >= nz) {
        uvs[i * 2] = z * s + 0.5;
        uvs[i * 2 + 1] = y * s + 0.5;
      } else {
        uvs[i * 2] = x * s + 0.5;
        uvs[i * 2 + 1] = y * s + 0.5;
      }
    }
    geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    return geometry;
  }

  // Smooth rounded-rectangle beveled ExtrudeGeometry lying horizontally (width X, height Y, depth Z)
  function createBeveledSlabGeometry(width, height, depth, cornerRadius, bevel, uvScale) {
    const hw = Math.max(0.05, width * 0.5 - bevel);
    const hd = Math.max(0.05, depth * 0.5 - bevel);
    const r = Math.min(cornerRadius, hw * 0.85, hd * 0.85);

    const shape = new THREE.Shape();
    shape.moveTo(-hw + r, -hd);
    shape.lineTo(hw - r, -hd);
    shape.absarc(hw - r, -hd + r, r, -Math.PI * 0.5, 0, false);
    shape.lineTo(hw, hd - r);
    shape.absarc(hw - r, hd - r, r, 0, Math.PI * 0.5, false);
    shape.lineTo(-hw + r, hd);
    shape.absarc(-hw + r, hd - r, r, Math.PI * 0.5, Math.PI, false);
    shape.lineTo(-hw, -hd + r);
    shape.absarc(-hw + r, -hd + r, r, Math.PI, Math.PI * 1.5, false);

    const extrudeDepth = Math.max(0.01, height - bevel * 2);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: extrudeDepth,
      bevelEnabled: true,
      bevelSegments: 5,
      steps: 1,
      bevelSize: bevel,
      bevelThickness: bevel,
      curveSegments: 24
    });
    geo.rotateX(Math.PI * 0.5);
    geo.center();
    return applyBoxUVs(geo, uvScale || 0.42);
  }

  // Custom curved Shinogi-Zukuri Japanese Katana/Tachi blade geometry (smooth 32-segment curvature & ridge)
  function createCurvedKatanaBladeGeometry() {
    const segsX = 32;
    const bladeLen = 2.65;
    const positions = [];
    const uvs = [];
    const indices = [];

    // 6-vertex cross-section per station along X:
    // 0: bottom razor edge (ha), 1: right shinogi ridge, 2: top-right spine, 3: top-left spine, 4: left shinogi ridge, 5: bottom razor edge (dup for sharp crease)
    for (let i = 0; i <= segsX; i++) {
      const u = i / segsX; // 0 = tip (kissaki) at left (-X), 1 = collar (habaki) at right (+X)
      const x = (u - 0.52) * bladeLen;

      // Gentle traditional sori upward curve toward tip & kissaki taper
      const soriY = Math.pow(1 - u, 2.1) * 0.095;
      const tipTaper = u < 0.13 ? Math.pow(u / 0.13, 0.62) : 1.0;
      const bladeH = (0.155 + 0.035 * u) * Math.max(0.08, tipTaper);
      const halfThick = (0.018 + 0.010 * u) * Math.max(0.12, tipTaper);
      const shinogiY = soriY + bladeH * 0.64;
      const spineY = soriY + bladeH;
      const edgeY = soriY + (u < 0.11 ? (1 - tipTaper) * 0.055 : 0);

      const ring = [
        [x, edgeY, 0.0],
        [x, shinogiY, +halfThick],
        [x, spineY, +halfThick * 0.62],
        [x, spineY, -halfThick * 0.62],
        [x, shinogiY, -halfThick],
        [x, edgeY, 0.0]
      ];
      const vCoords = [0.02, 0.64, 0.98, 0.98, 0.64, 0.02];

      for (let k = 0; k < 6; k++) {
        positions.push(ring[k][0], ring[k][1], ring[k][2]);
        uvs.push(u, vCoords[k]);
      }
    }

    for (let i = 0; i < segsX; i++) {
      const a = i * 6;
      const b = (i + 1) * 6;
      for (let k = 0; k < 5; k++) {
        indices.push(a + k, b + k, b + k + 1);
        indices.push(a + k, b + k + 1, a + k + 1);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function buildKitchenWorld(renderer, scene, textures) {
    const P = KC.PALETTE;

    // 1. Environment Reflections via PMREMGenerator + RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envScene = createStudioEnvironmentScene();
    const envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    // 2. Gradient Sky Dome + Exponential Atmospheric Fog
    scene.fog = new THREE.FogExp2(P.fogColor, 0.036);

    const skyGeo = new THREE.SphereGeometry(42, 32, 24);
    const skyPos = skyGeo.attributes.position;
    const skyCols = new Float32Array(skyPos.count * 3);
    const cZen = new THREE.Color(P.skyZenith);
    const cMid = new THREE.Color(P.skyMid);
    const cHor = new THREE.Color(P.skyHorizon);
    const tmpCol = new THREE.Color();

    for (let i = 0; i < skyPos.count; i++) {
      const ny = Math.max(-1, Math.min(1, skyPos.getY(i) / 42));
      if (ny >= 0) {
        tmpCol.copy(cMid).lerp(cZen, Math.pow(ny, 0.72));
      } else {
        tmpCol.copy(cMid).lerp(cHor, Math.min(1, Math.abs(ny) * 2.2));
      }
      skyCols[i * 3] = tmpCol.r;
      skyCols[i * 3 + 1] = tmpCol.g;
      skyCols[i * 3 + 2] = tmpCol.b;
    }
    skyGeo.setAttribute('color', new THREE.BufferAttribute(skyCols, 3));
    const matSkyDome = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false
    });
    const skyDome = new THREE.Mesh(skyGeo, matSkyDome);
    scene.add(skyDome);

    // 3. PBR Materials Registry (every solid material uses procedural map + bumpMap + roughnessMap)
    const materials = {
      matTableWood: new THREE.MeshStandardMaterial({
        map: textures.tableWood.map,
        bumpMap: textures.tableWood.bumpMap,
        bumpScale: 0.022,
        roughnessMap: textures.tableWood.roughnessMap,
        roughness: 0.56,
        metalness: 0.02,
        envMapIntensity: 0.65
      }),
      matHinokiBoard: new THREE.MeshStandardMaterial({
        map: textures.hinokiWood.map,
        bumpMap: textures.hinokiWood.bumpMap,
        bumpScale: 0.012,
        roughnessMap: textures.hinokiWood.roughnessMap,
        roughness: 0.58,
        metalness: 0.0,
        envMapIntensity: 0.55
      }),
      matKonnyakuWet: new THREE.MeshStandardMaterial({
        map: textures.konnyaku.map,
        bumpMap: textures.konnyaku.bumpMap,
        bumpScale: 0.014,
        roughnessMap: textures.konnyaku.roughnessMap,
        roughness: 0.14,
        metalness: 0.04,
        vertexColors: true,
        envMapIntensity: 1.35
      }),
      matKonnyakuToughRind: new THREE.MeshStandardMaterial({
        map: textures.konnyaku.map,
        bumpMap: textures.konnyaku.bumpMap,
        bumpScale: 0.028,
        roughnessMap: textures.konnyaku.roughnessMap,
        roughness: 0.44,
        metalness: 0.03,
        vertexColors: true,
        envMapIntensity: 0.92
      }),
      matBladeSteel: new THREE.MeshStandardMaterial({
        map: textures.steel.map,
        bumpMap: textures.steel.bumpMap,
        bumpScale: 0.006,
        roughnessMap: textures.steel.roughnessMap,
        roughness: 0.15,
        metalness: 0.93,
        envMapIntensity: 1.45
      }),
      matBrassFitting: new THREE.MeshStandardMaterial({
        color: P.brassGold,
        map: textures.steel.map,
        bumpMap: textures.steel.bumpMap,
        bumpScale: 0.010,
        roughnessMap: textures.steel.roughnessMap,
        roughness: 0.26,
        metalness: 0.86,
        envMapIntensity: 1.25
      }),
      matTsukaWrap: new THREE.MeshStandardMaterial({
        map: textures.fabric.map,
        bumpMap: textures.fabric.bumpMap,
        bumpScale: 0.026,
        roughnessMap: textures.fabric.roughnessMap,
        roughness: 0.82,
        metalness: 0.02,
        envMapIntensity: 0.4
      }),
      matBambooColander: new THREE.MeshStandardMaterial({
        map: textures.bamboo.map,
        bumpMap: textures.bamboo.bumpMap,
        bumpScale: 0.030,
        roughnessMap: textures.bamboo.roughnessMap,
        roughness: 0.70,
        metalness: 0.0,
        side: THREE.DoubleSide,
        envMapIntensity: 0.5
      }),
      matCeladonCeramic: new THREE.MeshStandardMaterial({
        map: textures.celadonCeramic.map,
        bumpMap: textures.celadonCeramic.bumpMap,
        bumpScale: 0.010,
        roughnessMap: textures.celadonCeramic.roughnessMap,
        roughness: 0.20,
        metalness: 0.08,
        side: THREE.DoubleSide,
        envMapIntensity: 1.18
      }),
      matWhetstone: new THREE.MeshStandardMaterial({
        map: textures.whetstone.map,
        bumpMap: textures.whetstone.bumpMap,
        bumpScale: 0.020,
        roughnessMap: textures.whetstone.roughnessMap,
        roughness: 0.78,
        metalness: 0.02,
        envMapIntensity: 0.35
      }),
      matWaterSurface: new THREE.MeshStandardMaterial({
        color: P.waterTint,
        map: textures.water.map,
        bumpMap: textures.water.bumpMap,
        bumpScale: 0.016,
        roughnessMap: textures.water.roughnessMap,
        roughness: 0.05,
        metalness: 0.14,
        transparent: true,
        opacity: 0.84,
        envMapIntensity: 1.65
      }),
      matContactShadow: new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.76,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2
      })
    };

    // Helper for grounded AO radial contact shadow decals
    function addContactShadow(x, y, z, rx, rz, opacity) {
      const mat = materials.matContactShadow.clone();
      if (opacity !== undefined) mat.opacity = opacity;
      const geo = new THREE.PlaneGeometry(1, 1);
      geo.rotateX(-Math.PI * 0.5);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y + 0.003, z);
      mesh.scale.set(rx * 2, 1, rz * 2);
      mesh.renderOrder = 1;
      scene.add(mesh);
      return mesh;
    }

    // 4. Lighting (2048 PCFSoftShadowMap DirectionalLight + Skylight Fill + Warm Rim)
    const hemiLight = new THREE.HemisphereLight(P.sunLight, KC.oklchToHexInt(0.30, 0.04, 48), 0.52);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(P.sunLight, 1.32);
    sunLight.position.set(-3.8, 6.6, 4.2);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 1.0;
    sunLight.shadow.camera.far = 18.0;
    sunLight.shadow.camera.left = -4.6;
    sunLight.shadow.camera.right = 4.6;
    sunLight.shadow.camera.top = 4.2;
    sunLight.shadow.camera.bottom = -4.2;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.016;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(P.fillLight, 0.44);
    fillLight.position.set(4.5, 3.8, -2.5);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight(P.rimLight, 0.65, 14);
    rimLight.position.set(0.6, 2.8, -3.4);
    scene.add(rimLight);

    // 5. Main Kitchen Worktable Countertop & Distant Wooden Kitchen Architecture (for depth & fog)
    const tableGeo = createBeveledSlabGeometry(13.5, 0.46, 8.8, 0.22, 0.04, 0.22);
    const tableMesh = new THREE.Mesh(tableGeo, materials.matTableWood);
    tableMesh.position.set(0, -0.23, -0.4);
    tableMesh.receiveShadow = true;
    scene.add(tableMesh);

    // Distant traditional kitchen shikkui wall & timber pillars/lattice beams in background fog
    const backWallGeo = createBeveledSlabGeometry(20.0, 9.0, 0.35, 0.1, 0.03, 0.16);
    const backWall = new THREE.Mesh(backWallGeo, materials.matWhetstone);
    backWall.position.set(0, 3.6, -7.8);
    backWall.receiveShadow = true;
    scene.add(backWall);

    const pillarGeo = createBeveledSlabGeometry(0.42, 8.5, 0.42, 0.06, 0.025, 0.35);
    [-5.8, -1.9, 2.4, 6.2].forEach(function (px) {
      const p = new THREE.Mesh(pillarGeo, materials.matTableWood);
      p.position.set(px, 3.4, -7.45);
      scene.add(p);
    });
    const crossBeamGeo = createBeveledSlabGeometry(16.0, 0.36, 0.44, 0.05, 0.02, 0.3);
    const beam1 = new THREE.Mesh(crossBeamGeo, materials.matTableWood);
    beam1.position.set(0, 4.4, -7.35);
    scene.add(beam1);

    // 6. Thick Hinoki Cypress Cutting Board (檜の厚まな板) + Geta Feet
    const boardGroup = new THREE.Group();
    const boardSlabGeo = createBeveledSlabGeometry(3.44, 0.16, 1.94, 0.12, 0.024, 0.36);
    const boardSlab = new THREE.Mesh(boardSlabGeo, materials.matHinokiBoard);
    boardSlab.position.set(0, 0.16, 0);
    boardSlab.castShadow = true;
    boardSlab.receiveShadow = true;
    boardGroup.add(boardSlab);

    const footGeo = createBeveledSlabGeometry(0.24, 0.08, 1.74, 0.04, 0.015, 0.5);
    [-1.18, +1.18].forEach(function (fx) {
      const foot = new THREE.Mesh(footGeo, materials.matHinokiBoard);
      foot.position.set(fx, 0.04, 0);
      foot.castShadow = true;
      foot.receiveShadow = true;
      boardGroup.add(foot);
      addContactShadow(fx, 0.0, 0, 0.24, 0.96, 0.65);
    });
    addContactShadow(0, 0.0, 0, 1.85, 1.12, 0.72);
    scene.add(boardGroup);

    // Subtle projected blade-aim guide strip on top of the Hinoki cutting board
    const aimStripGeo = new THREE.PlaneGeometry(0.032, 1.66);
    aimStripGeo.rotateX(-Math.PI * 0.5);
    const aimStripMat = new THREE.MeshBasicMaterial({
      color: 0xfff3d6,
      transparent: true,
      opacity: 0.34,
      depthWrite: false
    });
    const aimStripMesh = new THREE.Mesh(aimStripGeo, aimStripMat);
    aimStripMesh.position.set(0, KF.BOARD_TOP_Y + 0.004, 0);
    aimStripMesh.renderOrder = 2;
    scene.add(aimStripMesh);

    // Two dynamic AO contact shadows on top of the Hinoki cutting board tracking the konnyaku body (or split halves!)
    const konnyakuShadows = [
      addContactShadow(0, KF.BOARD_TOP_Y, 0, 0.8, 0.55, 0.68),
      addContactShadow(0, KF.BOARD_TOP_Y, 0, 0.5, 0.55, 0.0)
    ];

    // 7. Woven Bamboo Colander (竹ざる) on the right for accumulating cut konnyaku fragments
    const BASKET_POS = new THREE.Vector3(2.74, 0.0, 0.14);
    const basketPts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const r = 0.12 + 0.98 * Math.pow(t, 0.74);
      const y = 0.03 + 0.36 * Math.pow(t, 1.55);
      basketPts.push(new THREE.Vector2(r, y));
    }
    const basketGeo = new THREE.LatheGeometry(basketPts, 40);
    const basketMesh = new THREE.Mesh(basketGeo, materials.matBambooColander);
    basketMesh.position.copy(BASKET_POS);
    basketMesh.castShadow = true;
    basketMesh.receiveShadow = true;
    scene.add(basketMesh);

    const basketRimGeo = new THREE.TorusGeometry(1.10, 0.042, 18, 44);
    basketRimGeo.rotateX(Math.PI * 0.5);
    const basketRim = new THREE.Mesh(basketRimGeo, materials.matBambooColander);
    basketRim.position.set(BASKET_POS.x, BASKET_POS.y + 0.39, BASKET_POS.z);
    basketRim.castShadow = true;
    scene.add(basketRim);
    addContactShadow(BASKET_POS.x, 0.0, BASKET_POS.z, 1.18, 1.18, 0.78);

    // InstancedMesh #1: 36 Rattan Rim Bindings wrapped around the bamboo colander rim
    const bindingCount = 36;
    const bindingGeo = new THREE.TorusGeometry(0.048, 0.012, 12, 24);
    const bindingsInst = new THREE.InstancedMesh(bindingGeo, materials.matBambooColander, bindingCount);
    bindingsInst.castShadow = true;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < bindingCount; i++) {
      const ang = (i / bindingCount) * Math.PI * 2;
      dummy.position.set(
        BASKET_POS.x + Math.cos(ang) * 1.10,
        BASKET_POS.y + 0.39,
        BASKET_POS.z + Math.sin(ang) * 1.10
      );
      dummy.rotation.set(0, -ang + Math.PI * 0.5, 0.25);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bindingsInst.setMatrixAt(i, dummy.matrix);
    }
    bindingsInst.instanceMatrix.needsUpdate = true;
    scene.add(bindingsInst);

    // 8. Celadon Ceramic Rinsing Water Bowl (水鉢) at back-right
    const bowlPos = new THREE.Vector3(2.25, 0.0, -1.48);
    const bowlPts = [
      new THREE.Vector2(0.01, 0.02),
      new THREE.Vector2(0.32, 0.02),
      new THREE.Vector2(0.35, 0.07),
      new THREE.Vector2(0.56, 0.24),
      new THREE.Vector2(0.64, 0.44),
      new THREE.Vector2(0.59, 0.46),
      new THREE.Vector2(0.51, 0.25),
      new THREE.Vector2(0.28, 0.08),
      new THREE.Vector2(0.01, 0.08)
    ];
    const bowlGeo = new THREE.LatheGeometry(bowlPts, 36);
    const bowlMesh = new THREE.Mesh(bowlGeo, materials.matCeladonCeramic);
    bowlMesh.position.copy(bowlPos);
    bowlMesh.castShadow = true;
    bowlMesh.receiveShadow = true;
    scene.add(bowlMesh);
    addContactShadow(bowlPos.x, 0.0, bowlPos.z, 0.68, 0.68, 0.75);

    const waterDiscGeo = new THREE.CircleGeometry(0.55, 36);
    waterDiscGeo.rotateX(-Math.PI * 0.5);
    const waterDisc = new THREE.Mesh(waterDiscGeo, materials.matWaterSurface);
    waterDisc.position.set(bowlPos.x, 0.36, bowlPos.z);
    scene.add(waterDisc);

    // 9. Whetstone (砥石) on Indigo Cloth Pad at front-left
    const clothGeo = createBeveledSlabGeometry(0.76, 0.024, 1.32, 0.08, 0.008, 1.1);
    const clothMesh = new THREE.Mesh(clothGeo, materials.matTsukaWrap);
    clothMesh.position.set(-2.46, 0.012, 0.62);
    clothMesh.receiveShadow = true;
    scene.add(clothMesh);

    const whetBaseGeo = createBeveledSlabGeometry(0.54, 0.08, 1.08, 0.04, 0.012, 0.6);
    const whetBase = new THREE.Mesh(whetBaseGeo, materials.matTableWood);
    whetBase.position.set(-2.46, 0.06, 0.62);
    whetBase.rotation.y = 0.14;
    whetBase.castShadow = true;
    whetBase.receiveShadow = true;
    scene.add(whetBase);

    const whetGeo = createBeveledSlabGeometry(0.46, 0.15, 0.96, 0.03, 0.014, 0.7);
    const whetMesh = new THREE.Mesh(whetGeo, materials.matWhetstone);
    whetMesh.position.set(-2.46, 0.17, 0.62);
    whetMesh.rotation.y = 0.14;
    whetMesh.castShadow = true;
    whetMesh.receiveShadow = true;
    scene.add(whetMesh);
    addContactShadow(-2.46, 0.0, 0.62, 0.48, 0.76, 0.72);

    // 10. Wordless 3-Stage Physical Progression Tray (3 miniature konnyaku tokens: small -> large -> tough dark rind)
    const trayPos = new THREE.Vector3(-2.36, 0.0, -1.06);
    const trayGeo = createBeveledSlabGeometry(1.52, 0.07, 0.68, 0.09, 0.016, 0.6);
    const trayMesh = new THREE.Mesh(trayGeo, materials.matTableWood);
    trayMesh.position.set(trayPos.x, 0.035, trayPos.z);
    trayMesh.rotation.y = 0.18;
    trayMesh.castShadow = true;
    trayMesh.receiveShadow = true;
    scene.add(trayMesh);
    addContactShadow(trayPos.x, 0.0, trayPos.z, 0.86, 0.44, 0.70);

    const stageTokens = [];
    const tokenConfigs = [
      { dx: -0.44, sx: 0.24, sy: 0.13, sz: 0.19, col: P.konnyakuSkin, mat: materials.matKonnyakuWet },
      { dx: 0.0,   sx: 0.34, sy: 0.19, sz: 0.26, col: P.konnyakuStage2Skin, mat: materials.matKonnyakuWet },
      { dx: +0.46, sx: 0.38, sy: 0.22, sz: 0.28, col: P.konnyakuToughRind, mat: materials.matKonnyakuToughRind }
    ];
    const trayGroup = new THREE.Group();
    trayGroup.position.set(trayPos.x, 0.07, trayPos.z);
    trayGroup.rotation.y = 0.18;
    scene.add(trayGroup);

    for (let i = 0; i < 3; i++) {
      const cfg = tokenConfigs[i];
      const tGeo = createBeveledSlabGeometry(cfg.sx, cfg.sy, cfg.sz, 0.045, 0.022, 1.4);
      const tCount = tGeo.attributes.position.count;
      const tCols = new Float32Array(tCount * 3);
      for (let v = 0; v < tCount; v++) {
        tCols[v * 3] = cfg.col[0];
        tCols[v * 3 + 1] = cfg.col[1];
        tCols[v * 3 + 2] = cfg.col[2];
      }
      tGeo.setAttribute('color', new THREE.BufferAttribute(tCols, 3));
      const tokMesh = new THREE.Mesh(tGeo, cfg.mat);
      tokMesh.position.set(cfg.dx, cfg.sy * 0.5, 0);
      tokMesh.castShadow = true;
      trayGroup.add(tokMesh);

      const ringGeo = new THREE.TorusGeometry(cfg.sx * 0.64, 0.018, 16, 28);
      ringGeo.rotateX(Math.PI * 0.5);
      const ringMesh = new THREE.Mesh(ringGeo, materials.matBrassFitting);
      ringMesh.position.set(cfg.dx, 0.012, 0);
      trayGroup.add(ringMesh);

      stageTokens.push({ mesh: tokMesh, ring: ringMesh, baseY: cfg.sy * 0.5 });
    }

    // 11. InstancedMesh #2: 20 Smooth LatheGeometry Decorative River Stones around Water Bowl & Tray
    const pebblePts = [
      new THREE.Vector2(0.001, -0.04),
      new THREE.Vector2(0.07, -0.03),
      new THREE.Vector2(0.095, 0.0),
      new THREE.Vector2(0.065, 0.035),
      new THREE.Vector2(0.001, 0.045)
    ];
    const pebbleGeo = new THREE.LatheGeometry(pebblePts, 24);
    const pebbleCount = 20;
    const pebblesInst = new THREE.InstancedMesh(pebbleGeo, materials.matCeladonCeramic, pebbleCount);
    pebblesInst.castShadow = true;
    pebblesInst.receiveShadow = true;
    for (let i = 0; i < pebbleCount; i++) {
      const ang = i * 1.9 + 0.4;
      const cluster = i < 12 ? bowlPos : trayPos;
      const dist = (i < 12 ? 0.72 : 0.86) + (i % 4) * 0.12;
      dummy.position.set(
        cluster.x + Math.cos(ang) * dist,
        0.032,
        cluster.z + Math.sin(ang) * (i < 12 ? dist : dist * 0.65)
      );
      dummy.rotation.set((i % 3) * 0.08, ang, 0);
      const sc = 0.72 + (i % 5) * 0.16;
      dummy.scale.set(sc * 1.15, sc * 0.75, sc);
      dummy.updateMatrix();
      pebblesInst.setMatrixAt(i, dummy.matrix);
    }
    pebblesInst.instanceMatrix.needsUpdate = true;
    scene.add(pebblesInst);

    // 12. InstancedMesh #3: 64 High-Subdivision Water Droplets (resting board dew + dynamic cut splash droplets)
    const dropletCount = 64;
    const dropletGeo = new THREE.SphereGeometry(0.026, 24, 18);
    const dropletsInst = new THREE.InstancedMesh(dropletGeo, materials.matWaterSurface, dropletCount);
    const dropletsData = [];

    // First 20 are glistening resting dew drops on the Hinoki cutting board & bowl rim
    for (let i = 0; i < dropletCount; i++) {
      if (i < 20) {
        const ang = i * 2.399;
        const rx = 1.15 + (i % 4) * 0.12;
        const rz = 0.64 + (i % 3) * 0.09;
        const wx = Math.max(-1.58, Math.min(1.58, Math.cos(ang) * rx));
        const wz = Math.max(-0.84, Math.min(0.84, Math.sin(ang) * rz));
        const s = 0.55 + (i % 4) * 0.22;
        dropletsData.push({
          resting: true,
          active: true,
          x: wx, y: KF.BOARD_TOP_Y + 0.009 * s, z: wz,
          vx: 0, vy: 0, vz: 0,
          scale: s,
          life: 999
        });
      } else {
        dropletsData.push({
          resting: false,
          active: false,
          x: 0, y: -5, z: 0,
          vx: 0, vy: 0, vz: 0,
          scale: 0.001,
          life: 0
        });
      }
    }
    scene.add(dropletsInst);

    // 13. Curved Japanese Katana / Chef's Tachi Assembly (刀身・はばき・鍔・柄巻き・柄頭)
    // Oriented across Z so the razor cutting edge runs front-to-back across the konnyaku at X = katana.x!
    const katanaRoot = new THREE.Group();
    const katanaPivot = new THREE.Group();
    // Rotate blade (built along X) by -90 deg around Y so tip points toward -Z (back) and handle sits toward +Z (front-right ergonomically!)
    katanaPivot.rotation.y = -Math.PI * 0.5 + 0.04;
    katanaRoot.add(katanaPivot);

    const bladeGeo = createCurvedKatanaBladeGeometry();
    const bladeMesh = new THREE.Mesh(bladeGeo, materials.matBladeSteel);
    bladeMesh.castShadow = true;
    katanaPivot.add(bladeMesh);

    // Brass Habaki collar
    const habakiGeo = createBeveledSlabGeometry(0.16, 0.21, 0.056, 0.012, 0.008, 2.0);
    const habakiMesh = new THREE.Mesh(habakiGeo, materials.matBrassFitting);
    habakiMesh.position.set(1.26, 0.095, 0);
    habakiMesh.castShadow = true;
    katanaPivot.add(habakiMesh);

    // Carved Oval Tsuba handguard
    const tsubaGeo = createBeveledSlabGeometry(0.042, 0.36, 0.28, 0.11, 0.010, 2.0);
    const tsubaMesh = new THREE.Mesh(tsubaGeo, materials.matBrassFitting);
    tsubaMesh.position.set(1.35, 0.10, 0);
    tsubaMesh.castShadow = true;
    katanaPivot.add(tsubaMesh);

    // Tsuka braided silk handle (32-segment LatheGeometry stretched into oval grip)
    const tsukaPts = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const r = 0.068 + 0.006 * Math.sin(t * Math.PI);
      tsukaPts.push(new THREE.Vector2(r, t * 0.88));
    }
    const tsukaGeo = new THREE.LatheGeometry(tsukaPts, 32);
    tsukaGeo.rotateZ(-Math.PI * 0.5);
    tsukaGeo.scale(1.0, 1.32, 0.78);
    const tsukaMesh = new THREE.Mesh(tsukaGeo, materials.matTsukaWrap);
    tsukaMesh.position.set(1.37, 0.10, 0);
    tsukaMesh.castShadow = true;
    katanaPivot.add(tsukaMesh);

    // Brass Kashira pommel cap
    const kashiraGeo = createBeveledSlabGeometry(0.08, 0.19, 0.115, 0.035, 0.012, 2.0);
    const kashiraMesh = new THREE.Mesh(kashiraGeo, materials.matBrassFitting);
    kashiraMesh.position.set(2.26, 0.10, 0);
    kashiraMesh.castShadow = true;
    katanaPivot.add(kashiraMesh);

    katanaRoot.position.set(0, 1.45, 0.12);
    scene.add(katanaRoot);

    return {
      materials: materials,
      boardGroup: boardGroup,
      boardSlab: boardSlab,
      aimStripMesh: aimStripMesh,
      konnyakuShadows: konnyakuShadows,
      basketPos: BASKET_POS,
      basketMesh: basketMesh,
      waterDisc: waterDisc,
      stageTokens: stageTokens,
      dropletsInst: dropletsInst,
      dropletsData: dropletsData,
      katanaRoot: katanaRoot,
      katanaPivot: katanaPivot,
      sunLight: sunLight
    };
  }

  global.KonnyakuSceneProps = {
    buildKitchenWorld: buildKitchenWorld
  };
})(window);
