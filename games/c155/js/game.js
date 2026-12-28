(function (global) {
  'use strict';

  const KF = global.KonnyakuField;
  const KMC = global.KonnyakuMarchingCubes;
  const KT = global.KonnyakuTextures;
  const KSP = global.KonnyakuSceneProps;
  const KonnyakuAudio = global.KonnyakuAudio;

  // Expose deterministic anti-mock verification entrypoint on window
  global.__verifyInteractiveStates = KF.verifyInteractiveStates;

  function initGame() {
    const canvas = document.getElementById('webgl-canvas');
    const wrap = document.getElementById('stage-wrap');
    if (!canvas || !wrap || typeof THREE === 'undefined') return;

    const renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
    renderer.setSize(wrap.clientWidth || global.innerWidth, wrap.clientHeight || global.innerHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      40,
      (wrap.clientWidth || global.innerWidth) / Math.max(1, wrap.clientHeight || global.innerHeight),
      0.1,
      85
    );

    const textures = KT.generateAllTextures();
    const props = KSP.buildKitchenWorld(renderer, scene, textures);
    const audio = new KonnyakuAudio();

    // Wire icon-only mute & stage-reset buttons
    const btnMute = document.getElementById('btn-mute');
    const btnReset = document.getElementById('btn-reset');
    if (btnMute) {
      btnMute.addEventListener('click', function (ev) {
        ev.stopPropagation();
        const muted = audio.toggleMute();
        btnMute.classList.toggle('is-muted', muted);
      });
    }

    // Pool of 3 independent 50x34x50 Marching Cubes extractors for live implicit konnyaku bodies on the board
    const mcPool = [];
    for (let i = 0; i < 3; i++) {
      const extractor = new KMC.MarchingCubesExtractor(50, 34, 50, 26000);
      const mesh = new THREE.Mesh(extractor.geometry, props.materials.matKonnyakuWet);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.visible = false;
      mesh.frustumCulled = false;
      scene.add(mesh);
      mcPool.push({ extractor: extractor, mesh: mesh });
    }

    // Persistent accumulated fragment meshes inside the bamboo colander (竹ざる)
    const basketGroup = new THREE.Group();
    scene.add(basketGroup);
    const basketMeshes = [];

    // Simulation state
    const sim = new KF.KonnyakuSimulationCore(1);
    let transitionState = 'PLAYING'; // 'PLAYING' | 'SHAVE_SETTLING' | 'CLEAVE_CELEBRATING'
    let transitionTimer = 0;
    let boardShake = 0;

    // Katana physical pose & active drag state
    const katana = {
      x: 0.0,
      targetX: 0.0,
      y: 1.32,
      restY: 1.32,
      velY: 0.0,
      rollZ: 0.0,
      pitchX: 0.0,
      recoilTimer: 0.0,
      snappedGrooveId: null
    };

    // Dynamic 3D perspective camera state (orbits on background drag + shifts perspective with blade X/Y & cut action)
    const camState = {
      yaw: -0.10,
      pitch: 0.48,
      targetYaw: -0.10,
      targetPitch: 0.48,
      dist: 5.55,
      targetDist: 5.55,
      lookX: 0.18,
      lookY: 0.56,
      lookZ: 0.0
    };

    // Launch glistening water droplets from a 3D impact point
    const dropletDummy = new THREE.Object3D();
    function spawnWaterSplash(wx, wy, wz, count, speedScale) {
      let spawned = 0;
      const sc = speedScale || 1.0;
      for (let i = 20; i < props.dropletsData.length && spawned < count; i++) {
        const d = props.dropletsData[i];
        if (d.active && d.life > 0.15) continue;
        const ang = Math.random() * Math.PI * 2;
        const spd = (0.7 + Math.random() * 1.8) * sc;
        d.active = true;
        d.x = wx + (Math.random() - 0.5) * 0.14;
        d.y = wy + Math.random() * 0.12;
        d.z = wz + (Math.random() - 0.5) * 0.45;
        d.vx = Math.cos(ang) * spd;
        d.vy = (1.3 + Math.random() * 2.1) * sc;
        d.vz = Math.sin(ang) * spd * 0.85;
        d.scale = 0.65 + Math.random() * 0.75;
        d.life = 0.85 + Math.random() * 0.45;
        spawned++;
      }
    }

    // Snapshot a separated Marching Cubes body and launch it cleanly into the bamboo colander pile
    function transferBodyToBambooBasket(body, poolSlotIndex) {
      const slot = mcPool[poolSlotIndex];
      body.populateAndExtract(slot.extractor);
      const snap = slot.extractor.cloneExtractedGeometryCentered();
      if (!snap) return;

      const mat = body.spec.hasToughRind ? props.materials.matKonnyakuToughRind : props.materials.matKonnyakuWet;
      const fragMesh = new THREE.Mesh(snap.geometry, mat);
      fragMesh.castShadow = true;
      fragMesh.receiveShadow = true;

      // Arrange fragments in an organic rising spiral mound inside the bamboo colander
      const idx = basketMeshes.length;
      const layer = Math.floor(idx / 7);
      const goldenAng = idx * 2.39996;
      const rad = Math.min(0.62, 0.16 + (idx % 7) * 0.082);
      const destX = props.basketPos.x + Math.cos(goldenAng) * rad;
      const destZ = props.basketPos.z + Math.sin(goldenAng) * rad;
      const destY = props.basketPos.y + 0.17 + layer * 0.18 + (idx % 3) * 0.035;

      fragMesh.position.set(snap.centroid[0], snap.centroid[1], snap.centroid[2]);
      basketGroup.add(fragMesh);

      // Keep cap at 28 meshes while preserving older mound nicely
      if (basketMeshes.length >= 28) {
        const oldest = basketMeshes.shift();
        basketGroup.remove(oldest.mesh);
        oldest.mesh.geometry.dispose();
      }

      basketMeshes.push({
        mesh: fragMesh,
        flightT: 0.0,
        flying: true,
        startPos: new THREE.Vector3(snap.centroid[0], snap.centroid[1], snap.centroid[2]),
        destPos: new THREE.Vector3(destX, destY, destZ),
        destRotY: (Math.random() - 0.5) * 2.4,
        destRotZ: (Math.random() - 0.5) * 0.38,
        jiggleAmp: 0.0,
        jigglePhase: Math.random() * 6.28
      });
    }

    function refreshAllActiveBodies(forceExtract) {
      for (let i = 0; i < mcPool.length; i++) {
        const slot = mcPool[i];
        if (i < sim.activeBodies.length) {
          const body = sim.activeBodies[i];
          slot.mesh.visible = true;
          slot.mesh.material = body.spec.hasToughRind
            ? props.materials.matKonnyakuToughRind
            : props.materials.matKonnyakuWet;
          if (forceExtract || body.isOscillating() || body._needsExtract) {
            body.populateAndExtract(slot.extractor);
            body._needsExtract = false;
          }
        } else {
          slot.mesh.visible = false;
        }
      }

      // Sync grounded AO contact shadows on top of the Hinoki cutting board
      for (let s = 0; s < 2; s++) {
        const sh = props.konnyakuShadows[s];
        if (s < sim.activeBodies.length) {
          const b = sim.activeBodies[s];
          const stretch = 1.0 - b.squashParam * 0.25 + Math.abs(b.spreadParam) * 0.35;
          sh.visible = true;
          sh.position.x = b.centerX;
          sh.scale.set(b.width * 1.18 * stretch, 1, b.depth * 1.22 * stretch);
          sh.material.opacity = 0.68;
        } else {
          sh.visible = false;
        }
      }
    }

    function setupStageVisuals(stageNum) {
      const b = sim.spawnStage(stageNum);
      b.squashParam = 0.18;
      b.squashVel = -3.2;
      b._needsExtract = true;
      katana.restY = KF.BOARD_TOP_Y + b.height + 0.44;
      katana.y = katana.restY + 0.15;
      katana.velY = 0;
      katana.snappedGrooveId = null;
      transitionState = 'PLAYING';
      transitionTimer = 0;
      refreshAllActiveBodies(true);
    }

    setupStageVisuals(1);

    if (btnReset) {
      btnReset.addEventListener('click', function (ev) {
        ev.stopPropagation();
        audio.unlock();
        audio.playJellyPlop(1.15);
        setupStageVisuals(1);
      });
    }

    // Raycaster & 3D interaction plane (z = 0 plane across cutting board for exact 3D pointer mapping)
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const slicePlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const hitPoint = new THREE.Vector3();

    const drag = {
      active: false,
      pointerId: null,
      mode: 'NONE', // 'BLADE' | 'ORBIT'
      startScreenX: 0,
      startScreenY: 0,
      lastScreenX: 0,
      lastScreenY: 0,
      lastWorldY: 0,
      lastTimeMs: 0,
      contactLockedX: null,
      inKonnyaku: false,
      rupturedMidDrag: false,
      strokeFinishedMidDrag: false,
      peakDownSpeed: 0,
      smoothedDownSpeed: 0,
      maxDepthReached: 0,
      lateralDriftAccum: 0
    };

    function getPointerWorldOnSlicePlane(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      ndc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      ndc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const ok = raycaster.ray.intersectPlane(slicePlane, hitPoint);
      return ok ? hitPoint.clone() : null;
    }

    function tryTapBasketFragments(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      ndc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      ndc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);

      const targets = basketMeshes.map(function (bm) { return bm.mesh; });
      targets.push(props.basketMesh);
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        audio.playJellyPlop(0.95 + Math.random() * 0.25);
        for (let i = 0; i < basketMeshes.length; i++) {
          const bm = basketMeshes[i];
          const dist = bm.mesh.position.distanceTo(hits[0].point);
          if (dist < 0.75) {
            bm.jiggleAmp = Math.max(bm.jiggleAmp, 0.28 * (1 - dist / 0.85));
          }
        }
        spawnWaterSplash(hits[0].point.x, hits[0].point.y + 0.08, hits[0].point.z, 5, 0.65);
        return true;
      }
      return false;
    }

    function finishStrokeOutcome(outcome) {
      const primary = sim.getPrimaryBody();
      if (outcome.outcomeId === 'STATE_BOUNCE_FAIL') {
        const isTough = primary && primary.spec.hasToughRind;
        audio.playBounceBoing(primary ? primary.spec.stiffness : 1.0, isTough);
        katana.velY = 2.8 + (primary ? primary.spec.stiffness * 0.65 : 0.6);
        katana.recoilTimer = 0.36;
        camState.targetDist = 5.55;
      } else if (outcome.outcomeId === 'STATE_GROOVE_CARVED') {
        if (!drag.rupturedMidDrag) {
          audio.playSurfacePop(primary && primary.spec.hasToughRind);
        }
        spawnWaterSplash(katana.x, KF.BOARD_TOP_Y + (primary ? primary.height * 0.7 : 0.5), 0, 10, 0.85);
        katana.velY = 1.65;
        if (primary) primary._needsExtract = true;
        camState.targetDist = 5.55;
      } else if (outcome.outcomeId === 'STATE_EDGE_SHAVE') {
        audio.playCleaveBoardThud(false);
        boardShake = 0.14;
        katana.y = KF.BOARD_TOP_Y + 0.02;
        spawnWaterSplash(katana.x, KF.BOARD_TOP_Y + 0.22, 0, 16, 1.05);
        transitionState = 'SHAVE_SETTLING';
        transitionTimer = 0.68;
        refreshAllActiveBodies(true);
        camState.targetDist = 5.55;
      } else if (outcome.outcomeId === 'STATE_CLEAN_BISECT_GOAL') {
        audio.playCleaveBoardThud(true);
        boardShake = 0.24;
        katana.y = KF.BOARD_TOP_Y + 0.02;
        spawnWaterSplash(katana.x, KF.BOARD_TOP_Y + 0.28, 0, 26, 1.25);
        transitionState = 'CLEAVE_CELEBRATING';
        transitionTimer = 1.38;
        refreshAllActiveBodies(true);
        camState.targetDist = 5.25;
      }
    }

    canvas.addEventListener('pointerdown', function (ev) {
      audio.unlock();
      if (drag.active) return;

      // Check if user tapped on the accumulated fragments in the bamboo colander
      if (tryTapBasketFragments(ev.clientX, ev.clientY)) {
        return;
      }

      const wp = getPointerWorldOnSlicePlane(ev.clientX, ev.clientY);
      drag.active = true;
      drag.pointerId = ev.pointerId;
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}

      drag.startScreenX = ev.clientX;
      drag.startScreenY = ev.clientY;
      drag.lastScreenX = ev.clientX;
      drag.lastScreenY = ev.clientY;
      drag.lastTimeMs = performance.now();

      // Determine whether user touched inside the cutting board / blade operational zone vs outer tabletop orbit zone
      const inBladeZone = wp && Math.abs(wp.x) <= 1.92 && wp.y >= -0.15 && wp.y <= 2.65 && transitionState === 'PLAYING' && katana.recoilTimer <= 0.05;

      if (inBladeZone) {
        drag.mode = 'BLADE';
        drag.contactLockedX = null;
        drag.inKonnyaku = false;
        drag.rupturedMidDrag = false;
        drag.strokeFinishedMidDrag = false;
        drag.peakDownSpeed = 0;
        drag.smoothedDownSpeed = 0;
        drag.maxDepthReached = 0;
        drag.lateralDriftAccum = 0;

        const clampedX = Math.max(-1.52, Math.min(1.52, wp.x));
        katana.targetX = clampedX;
        katana.x += (clampedX - katana.x) * 0.65;
        drag.lastWorldY = wp.y;
      } else {
        drag.mode = 'ORBIT';
      }
    });

    canvas.addEventListener('pointermove', function (ev) {
      if (!drag.active || ev.pointerId !== drag.pointerId) return;

      const nowMs = performance.now();
      const dtSec = Math.max(0.004, Math.min(0.08, (nowMs - drag.lastTimeMs) / 1000));
      const dxPx = ev.clientX - drag.lastScreenX;
      const dyPx = ev.clientY - drag.lastScreenY;
      drag.lastScreenX = ev.clientX;
      drag.lastScreenY = ev.clientY;
      drag.lastTimeMs = nowMs;

      if (drag.mode === 'ORBIT') {
        camState.targetYaw = Math.max(-0.68, Math.min(0.68, camState.targetYaw - dxPx * 0.0055));
        camState.targetPitch = Math.max(0.28, Math.min(0.80, camState.targetPitch + dyPx * 0.0045));
        return;
      }

      if (drag.mode === 'BLADE') {
        if (drag.strokeFinishedMidDrag || transitionState !== 'PLAYING') return;
        const body = sim.getPrimaryBody();
        if (!body) return;

        const wp = getPointerWorldOnSlicePlane(ev.clientX, ev.clientY);
        if (!wp) return;

        const topY = KF.BOARD_TOP_Y + body.height;
        const instDownSpeed = Math.max(0, (drag.lastWorldY - wp.y) / dtSec);
        drag.lastWorldY = wp.y;

        drag.smoothedDownSpeed = drag.smoothedDownSpeed * 0.52 + instDownSpeed * 0.48;
        if (drag.smoothedDownSpeed > drag.peakDownSpeed) {
          drag.peakDownSpeed = drag.smoothedDownSpeed;
        }

        const desiredTipY = Math.max(KF.BOARD_TOP_Y + 0.01, Math.min(katana.restY + 0.25, wp.y));

        if (desiredTipY >= topY - 0.01 && !drag.inKonnyaku) {
          // Aiming horizontally above the konnyaku
          let aimX = Math.max(-1.52, Math.min(1.52, wp.x));
          const groove = body.findAlignedGroove(aimX, 0.015);
          if (groove) {
            // Gentle tactile magnetic alignment into existing carved V-groove
            const gwx = body.localToWorldX(groove.localX);
            aimX = aimX * 0.35 + gwx * 0.65;
            if (katana.snappedGrooveId !== groove.id) {
              katana.snappedGrooveId = groove.id;
              audio.playGrooveAlignTick();
            }
          } else {
            katana.snappedGrooveId = null;
          }
          katana.targetX = aimX;
          katana.x += (aimX - katana.x) * 0.72;
          katana.y += (Math.min(katana.restY + 0.15, desiredTipY) - katana.y) * 0.6;
        } else {
          // Blade is pressing DOWN into the konnyaku!
          if (!drag.inKonnyaku) {
            drag.inKonnyaku = true;
            const groove = body.findAlignedGroove(katana.x, 0.02);
            drag.contactLockedX = groove ? body.localToWorldX(groove.localX) : katana.x;
          }

          const rawLateral = wp.x - drag.contactLockedX;
          drag.lateralDriftAccum = Math.max(drag.lateralDriftAccum, Math.abs(rawLateral));

          // Slight lateral drift allowed if un-ruptured; once grooved, blade tracks inside the groove channel
          if (!drag.rupturedMidDrag) {
            katana.x = drag.contactLockedX + Math.max(-0.18, Math.min(0.18, rawLateral * 0.42));
          } else {
            katana.x = drag.contactLockedX;
          }

          const pushDepth = Math.max(0, topY - desiredTipY);
          const depthRatio = pushDepth / body.height;
          if (depthRatio > drag.maxDepthReached) {
            drag.maxDepthReached = depthRatio;
          }

          // Slightly zoom camera in dynamically as the player presses deeply for visceral 3D perspective feel
          camState.targetDist = 5.55 - Math.min(0.45, depthRatio * 0.42);

          const thresh = sim.computeStrokeThresholds(body, drag.contactLockedX, rawLateral);

          if (!drag.rupturedMidDrag) {
            // Check if downward impulse breaks through surface tension / Stage-3 tough rind right now!
            if (drag.peakDownSpeed >= thresh.ruptureSpeed && !thresh.isGlancingSlope && depthRatio >= 0.15) {
              drag.rupturedMidDrag = true;
              audio.playSurfacePop(body.spec.hasToughRind);
              spawnWaterSplash(katana.x, topY - 0.05, 0, 8, 0.75);
            } else {
              // Pure elastic squish & lateral metaball spreading in the scalar field!
              const maxElasticSink = body.height * (body.spec.hasToughRind ? 0.36 : 0.56);
              const elasticSink = Math.min(maxElasticSink, pushDepth * 0.76);
              katana.y = topY - elasticSink * 0.85;
              body.applyLiveBladeIndentation(katana.x, elasticSink, rawLateral);
              body._needsExtract = true;
              audio.playSquishRub(drag.smoothedDownSpeed * 0.35, depthRatio);

              // If tough Stage-3 rind or high-elasticity Stage-2 reaches max elastic deflection without breaking surface, repel immediately!
              if (pushDepth > maxElasticSink * 1.18 && drag.smoothedDownSpeed < thresh.ruptureSpeed * 0.75) {
                drag.strokeFinishedMidDrag = true;
                const failRes = sim.evaluateStroke(drag.contactLockedX, drag.peakDownSpeed * 0.85, depthRatio, drag.lateralDriftAccum);
                finishStrokeOutcome(failRes);
              }
              return;
            }
          }

          // Surface is ruptured: carve / deepen live into the konnyaku!
          const outcomeCheckDepth = Math.min(1.08, depthRatio);
          const priorGroove = thresh.alignedGroove;
          const priorD = priorGroove ? priorGroove.depth : 0;
          const speedSurplus = Math.max(0.12, (drag.peakDownSpeed - thresh.ruptureSpeed * 0.62) / body.spec.cleaveResistance);
          const hadFreshToughRind = body.spec.hasToughRind && (!priorGroove || !priorGroove.rindBroken);
          const rindCap = hadFreshToughRind ? Math.min(0.76, 0.36 + speedSurplus * 0.16) : 1.15;
          const liveGainRatio = Math.min(rindCap, outcomeCheckDepth * Math.min(1.12, 0.52 + speedSurplus * 0.42));
          const liveTotalDepth = priorD + liveGainRatio * (body.height - priorD * 0.32);

          if (liveTotalDepth / body.height >= 0.90) {
            // Immediate tactile breakthrough to the Hinoki cutting board mid-drag!
            drag.strokeFinishedMidDrag = true;
            const res = sim.evaluateStroke(drag.contactLockedX, drag.peakDownSpeed, Math.max(0.95, outcomeCheckDepth), drag.lateralDriftAccum * 0.3);
            finishStrokeOutcome(res);
          } else {
            // Live progressive V-groove carving in the scalar field as user pushes downward
            body.recordOrDeepenGroove(drag.contactLockedX, liveTotalDepth, true);
            body.applyLiveBladeIndentation(drag.contactLockedX, liveTotalDepth * 0.35, 0);
            body._needsExtract = true;
            katana.y = Math.max(KF.BOARD_TOP_Y + 0.05, topY - liveTotalDepth * 0.92);
            audio.playSquishRub(0.7, liveTotalDepth / body.height);
          }
        }
      }
    });

    function handlePointerUp(ev) {
      if (!drag.active || (ev && ev.pointerId !== drag.pointerId)) return;
      drag.active = false;
      camState.targetDist = 5.55;

      if (drag.mode === 'BLADE' && !drag.strokeFinishedMidDrag && transitionState === 'PLAYING') {
        const body = sim.getPrimaryBody();
        if (body && drag.inKonnyaku && drag.maxDepthReached >= 0.08) {
          const evalX = drag.contactLockedX !== null ? drag.contactLockedX : katana.x;
          const res = sim.evaluateStroke(
            evalX,
            drag.peakDownSpeed,
            drag.maxDepthReached,
            drag.lateralDriftAccum * (drag.rupturedMidDrag ? 0.25 : 1.0)
          );
          finishStrokeOutcome(res);
        } else if (body) {
          body.releaseBladeWithBounce(0.7);
          body._needsExtract = true;
        }
      }
      drag.mode = 'NONE';
    }

    canvas.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('pointercancel', handlePointerUp);

    global.addEventListener('resize', function () {
      const w = wrap.clientWidth || global.innerWidth;
      const h = Math.max(1, wrap.clientHeight || global.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });

    // Main 60fps Animation & Physics Loop
    let prevTime = performance.now();
    function animate(now) {
      requestAnimationFrame(animate);
      const dt = Math.min(0.035, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;
      const timeSec = now * 0.001;

      // 1. Step all live konnyaku implicit scalar-field bodies & extract 50x34x50 Marching Cubes meshes
      for (let i = 0; i < sim.activeBodies.length; i++) {
        const b = sim.activeBodies[i];
        const wasMoving = b.isOscillating();
        b.stepPhysics(dt);
        if (wasMoving || b.isOscillating()) {
          b._needsExtract = true;
        }
      }
      refreshAllActiveBodies(false);

      // 2. Manage post-split transitions (transferring shaved slices or cleaved halves into the bamboo colander)
      if (transitionState === 'SHAVE_SETTLING') {
        transitionTimer -= dt;
        if (transitionTimer <= 0) {
          if (sim.activeBodies.length >= 2) {
            transferBodyToBambooBasket(sim.activeBodies[1], 1);
            audio.playJellyPlop(1.1);
            sim.activeBodies.length = 1;
            // Gently re-center the narrowed remaining konnyaku block on the board
            const rem = sim.activeBodies[0];
            rem.velX = -rem.centerX * 1.8;
            rem._needsExtract = true;
          }
          transitionState = 'PLAYING';
          refreshAllActiveBodies(true);
        }
      } else if (transitionState === 'CLEAVE_CELEBRATING') {
        transitionTimer -= dt;
        if (transitionTimer <= 0) {
          for (let i = 0; i < sim.activeBodies.length; i++) {
            transferBodyToBambooBasket(sim.activeBodies[i], i);
          }
          audio.playJellyPlop(0.95);
          setupStageVisuals((sim.stage % 3) + 1);
        }
      }

      // 3. Update Katana spring return, recoil vibration, and slice-aim strip on the board
      if (katana.recoilTimer > 0) {
        katana.recoilTimer = Math.max(0, katana.recoilTimer - dt);
      }
      const holdingBladeInCut = (drag.active && drag.mode === 'BLADE' && !drag.strokeFinishedMidDrag);
      if (!holdingBladeInCut && transitionState === 'PLAYING') {
        const primary = sim.getPrimaryBody();
        katana.restY = KF.BOARD_TOP_Y + (primary ? primary.height : 0.8) + 0.44;
        const springF = (katana.restY - katana.y) * 34.0 - katana.velY * 8.2;
        katana.velY += springF * dt;
        katana.y += katana.velY * dt;
      } else if (transitionState !== 'PLAYING') {
        // Lift blade gracefully after cleaving through to the Hinoki board
        katana.y += (katana.restY + 0.22 - katana.y) * Math.min(1, dt * 5.2);
      }

      const recoilBuzz = katana.recoilTimer > 0 ? Math.sin(timeSec * 68.0) * katana.recoilTimer * 0.16 : 0;
      props.katanaRoot.position.x = katana.x;
      props.katanaRoot.position.y = katana.y + Math.sin(timeSec * 2.1) * 0.012;
      props.katanaRoot.rotation.z = recoilBuzz + (katana.targetX - katana.x) * -0.18;

      // Update projected aim strip on Hinoki board (glows warm coral-gold when aligned with a carved V-groove!)
      const pBody = sim.getPrimaryBody();
      const alignedG = (pBody && transitionState === 'PLAYING') ? pBody.findAlignedGroove(katana.x, 0.02) : null;
      props.aimStripMesh.position.x = katana.x;
      props.aimStripMesh.visible = transitionState === 'PLAYING';
      if (alignedG) {
        props.aimStripMesh.material.color.setHex(0xffb85c);
        props.aimStripMesh.material.opacity = 0.58 + 0.18 * Math.sin(timeSec * 9.0);
        props.aimStripMesh.scale.x = 1.65;
      } else {
        props.aimStripMesh.material.color.setHex(0xfff3d6);
        props.aimStripMesh.material.opacity = 0.28;
        props.aimStripMesh.scale.x = 1.0;
      }

      // Hinoki board subtle impact resonance bounce
      if (boardShake > 0.001) {
        boardShake *= Math.exp(-14.0 * dt);
        props.boardGroup.position.y = -Math.abs(Math.sin(timeSec * 52.0)) * boardShake * 0.06;
      } else {
        props.boardGroup.position.y = 0;
      }

      // 4. Animate accumulated fragments flying into and jiggling inside the bamboo colander
      for (let i = 0; i < basketMeshes.length; i++) {
        const bm = basketMeshes[i];
        if (bm.flying) {
          bm.flightT = Math.min(1, bm.flightT + dt * 2.15);
          const e = 1 - Math.pow(1 - bm.flightT, 2.4);
          bm.mesh.position.lerpVectors(bm.startPos, bm.destPos, e);
          bm.mesh.position.y += Math.sin(bm.flightT * Math.PI) * 0.92;
          bm.mesh.rotation.y = bm.destRotY * e;
          bm.mesh.rotation.z = bm.destRotZ * e;
          if (bm.flightT >= 1) {
            bm.flying = false;
            bm.jiggleAmp = 0.24;
          }
        } else if (bm.jiggleAmp > 0.002) {
          bm.jiggleAmp *= Math.exp(-4.5 * dt);
          bm.jigglePhase += dt * 23.0;
          const s = 1.0 + Math.sin(bm.jigglePhase) * bm.jiggleAmp;
          const inv = 1.0 / Math.sqrt(Math.max(0.6, s));
          bm.mesh.scale.set(inv, s, inv);
        } else {
          bm.mesh.scale.set(1, 1, 1);
        }
      }

      // 5. Animate 3D stage indicator tokens on the wooden tray & water surface shimmer
      for (let i = 0; i < props.stageTokens.length; i++) {
        const st = props.stageTokens[i];
        const isCurrent = (sim.stage === i + 1);
        if (isCurrent) {
          const pulse = 1.0 + 0.06 * Math.sin(timeSec * 4.2);
          st.mesh.position.y = st.baseY + 0.035 + 0.015 * Math.sin(timeSec * 4.2);
          st.mesh.scale.set(pulse, 1 / pulse, pulse);
          st.ring.scale.set(1.16, 1.16, 1.16);
        } else {
          st.mesh.position.y = st.baseY;
          st.mesh.scale.set(0.92, 0.92, 0.92);
          st.ring.scale.set(0.92, 0.92, 0.92);
        }
      }
      textures.water.map.offset.x = Math.sin(timeSec * 0.45) * 0.03;
      textures.water.map.offset.y = Math.cos(timeSec * 0.38) * 0.03;

      // 6. Animate InstancedMesh water droplets (both resting dew and dynamic splash droplets)
      for (let i = 0; i < props.dropletsData.length; i++) {
        const d = props.dropletsData[i];
        if (!d.resting && d.active) {
          d.life -= dt;
          d.vy -= 9.4 * dt;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          d.z += d.vz * dt;
          if (d.y < KF.BOARD_TOP_Y + 0.01 && Math.abs(d.x) < 1.68 && Math.abs(d.z) < 0.92) {
            d.y = KF.BOARD_TOP_Y + 0.01;
            d.vy = Math.abs(d.vy) * 0.25;
            d.vx *= 0.6;
            d.vz *= 0.6;
          } else if (d.y < 0.01) {
            d.y = 0.01;
            d.vy = 0;
            d.vx *= 0.5;
            d.vz *= 0.5;
          }
          if (d.life <= 0) {
            d.active = false;
          }
        }

        if (d.active) {
          const fade = d.resting ? 1.0 : Math.min(1, d.life * 2.4);
          dropletDummy.position.set(d.x, d.y, d.z);
          dropletDummy.scale.set(d.scale * fade, d.scale * fade * (d.resting ? 0.65 : 1.0), d.scale * fade);
        } else {
          dropletDummy.position.set(0, -10, 0);
          dropletDummy.scale.set(0.001, 0.001, 0.001);
        }
        dropletDummy.updateMatrix();
        props.dropletsInst.setMatrixAt(i, dropletDummy.matrix);
      }
      props.dropletsInst.instanceMatrix.needsUpdate = true;

      // 7. Update True-3D Perspective Camera (combines user orbit + dynamic parallax tracking blade X & press height)
      camState.yaw += (camState.targetYaw - camState.yaw) * Math.min(1, dt * 7.5);
      camState.pitch += (camState.targetPitch - camState.pitch) * Math.min(1, dt * 7.5);
      camState.dist += (camState.targetDist - camState.dist) * Math.min(1, dt * 6.0);

      const dynamicYaw = camState.yaw + katana.x * 0.085;
      const dynamicPitch = camState.pitch - (1.35 - Math.min(1.35, katana.y)) * 0.055;
      const horizR = Math.cos(dynamicPitch) * camState.dist;
      camera.position.set(
        camState.lookX + Math.sin(dynamicYaw) * horizR,
        camState.lookY + Math.sin(dynamicPitch) * camState.dist,
        camState.lookZ + Math.cos(dynamicYaw) * horizR
      );
      camera.lookAt(camState.lookX + katana.x * 0.16, camState.lookY, camState.lookZ);

      renderer.render(scene, camera);
    }

    requestAnimationFrame(animate);
  }

  if (document.readyState === 'loading') {
    global.addEventListener('DOMContentLoaded', initGame);
  } else {
    initGame();
  }
})(window);

/* ============================================================================
 * 【インタラクティブ実装の完了条件 検証対応表（window.__verifyInteractiveStates() で自動検証可能）】
 *
 * 1. 具体的入力値ケース1（遅い・中途半端な押し込みによる反発失敗／自動補正なし）：
 *    - 入力値: { stage: 2, hitOffsetNorm: 0.52, pressSpeed: 0.85, strokeDepthRatio: 0.55 }
 *    - 発火条件式: pressSpeed < info.ruptureSpeed || (info.isGlancingSlope && !info.alignedGroove)
 *    - 到達状態ID: "STATE_BOUNCE_FAIL"（目標不成立状態）
 *    - 発生する構造変化: 切り込み配列 cuts.length は 0 のまま変化せず、断片配列 basketFragments も増加しない。
 *      刀は katanaState="RECOIL_STUN" となって上方に弾き返され、こんにゃくのスカラー場パラメータ
 *      (indentParam, spreadParam, squashParam) が減衰バネ振動で元の形状へぷるんと跳ね返る。
 *
 * 2. 具体的入力値ケース2（硬い皮の一点突破・途中深さでの切り込み溝刻印と蓄積）：
 *    - 入力値: { stage: 3, hitOffsetNorm: 0.44, pressSpeed: 2.95, strokeDepthRatio: 0.58 }
 *    - 発火条件式: pressSpeed >= info.ruptureSpeed && reachedRatio < 0.90
 *    - 到達状態ID: "STATE_GROOVE_CARVED"（中間蓄積・二段構え解放状態）
 *    - 発生する構造変化: スカラー場の cuts 配列に新規 GrooveRecord (rindBroken=true, depth>0.25) が永続蓄積され、
 *      毎フレームの 50×34×50 マーチングキューブ抽出メッシュに実際の3D V字溝が刻まれて内側の鮮やかな赤断面が露出する。
 *      さらに同座標の溝への再挿入時に必要突破速度が 1.05 へ低下する2段階状態伝播（皮割れ→溝案内→底まで両断）が解放される。
 *
 * 3. 具体的入力値ケース3（端の薄い箇所への押し込みによる端削ぎ部分切断と竹ざるへの断片蓄積）：
 *    - 入力値: { stage: 1, hitOffsetNorm: 0.84, pressSpeed: 2.65, strokeDepthRatio: 0.96 }
 *    - 発火条件式: info.isEdgeZone && pressSpeed >= info.ruptureSpeed && reachedRatio >= 0.90
 *    - 到達状態ID: "STATE_EDGE_SHAVE"（部分切断・断片蓄積状態）
 *    - 発生する構造変化: スカラー場が切断平面で2つの独立した陰関数体（削げた小片と残りの本体）に分離して別々の周波数で揺れ、
 *      小片メッシュは右側の竹ざるへ転がり込んで basketFragments (+1) として永続蓄積され、幅が狭まった本体がまな板に残る。
 *
 * 4. 具体的入力値ケース4（真芯への鋭い一撃または切り込み溝への重ね斬りによる一刀両断・目標成立）：
 *    - 入力値: { stage: 1, hitOffsetNorm: 0.03, pressSpeed: 4.20, strokeDepthRatio: 1.00 }
 *      （およびケース2直後の溝重ね入力 { stage: 3, hitOffsetNorm: 0.44, pressSpeed: 3.35, strokeDepthRatio: 1.00 }）
 *    - 発火条件式: !info.isEdgeZone && pressSpeed >= info.ruptureSpeed && reachedRatio >= 0.90
 *    - 到達状態ID: "STATE_CLEAN_BISECT_GOAL"（目標成立状態）
 *    - 発生する構造変化: こんにゃくの陰関数スカラー場が左右2つの独立した陰関数体 (leftBody, rightBody) に完全分離し、
 *      それぞれ 50×34×50 マーチングキューブ法で毎フレーム抽出されながら独立に揺れ続け、まな板の衝撃振動・水滴飛散を経て
 *      両半身とも竹ざるへ断片蓄積 (+2) され、段階トークンが次の段階（第1→第2→第3段階）へ進行する。
 *
 * ============================================================================
 * 【全マテリアル 素材名・使用マップ（map / bumpMap / roughnessMap）対応表】
 *
 * 1. matTableWood（調理台の古欅木天板・背景柱・梁・砥石台・段階盆）[1024×1024]
 *    - map: textures.tableWood.map / bumpMap: textures.tableWood.bumpMap / roughnessMap: textures.tableWood.roughnessMap
 * 2. matHinokiBoard（檜の厚まな板・下駄脚）[512×512]
 *    - map: textures.hinokiWood.map / bumpMap: textures.hinokiWood.bumpMap / roughnessMap: textures.hinokiWood.roughnessMap
 * 3. matKonnyakuWet（第1・第2段階の赤こんにゃく本体・分離半身・竹ざる内断片・段階駒1,2）[512×512 + vertexColors]
 *    - map: textures.konnyaku.map / bumpMap: textures.konnyaku.bumpMap / roughnessMap: textures.konnyaku.roughnessMap
 * 4. matKonnyakuToughRind（第3段階の硬い皮付き赤こんにゃく本体・分離半身・断片・段階駒3）[512×512 + vertexColors]
 *    - map: textures.konnyaku.map / bumpMap: textures.konnyaku.bumpMap / roughnessMap: textures.konnyaku.roughnessMap
 * 5. matBladeSteel（鍛造玉鋼の反り刀身・刃文付き）[512×512]
 *    - map: textures.steel.map / bumpMap: textures.steel.bumpMap / roughnessMap: textures.steel.roughnessMap
 * 6. matBrassFitting（刀のはばき・鍔・柄頭・段階盆の金輪）[512×512]
 *    - map: textures.steel.map / bumpMap: textures.steel.bumpMap / roughnessMap: textures.steel.roughnessMap
 * 7. matTsukaWrap（刀の藍染め菱巻き柄布・鮫皮・砥石下の敷き布）[512×512]
 *    - map: textures.fabric.map / bumpMap: textures.fabric.bumpMap / roughnessMap: textures.fabric.roughnessMap
 * 8. matBambooColander（編み竹ざる本体・縁巻き・InstancedMesh籐かがり36箇所）[512×512]
 *    - map: textures.bamboo.map / bumpMap: textures.bamboo.bumpMap / roughnessMap: textures.bamboo.roughnessMap
 * 9. matCeladonCeramic（青磁の水鉢・InstancedMesh飾り小石20個）[512×512]
 *    - map: textures.celadonCeramic.map / bumpMap: textures.celadonCeramic.bumpMap / roughnessMap: textures.celadonCeramic.roughnessMap
 * 10. matWhetstone（中砥石・遠景の漆喰壁）[512×512]
 *    - map: textures.whetstone.map / bumpMap: textures.whetstone.bumpMap / roughnessMap: textures.whetstone.roughnessMap
 * 11. matWaterSurface（水鉢の水面・InstancedMesh水滴64粒）[512×512]
 *    - map: textures.water.map / bumpMap: textures.water.bumpMap / roughnessMap: textures.water.roughnessMap
 * 12. matContactShadow（全接地物の放射グラデーションAO接触影デカール）[256×256]
 *    - map: textures.contactShadow（透過デカール専用MeshBasicMaterial）
 * 13. matSkyDome / aimStripMat（背景グラデーション天球ドーム・まな板上の狙い光線補助デカール）
 *    - 頂点カラーグラデーション天球 / 透過ライン補助表示（非立体補助要素）
 * ============================================================================ */
