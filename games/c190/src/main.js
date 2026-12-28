/**
 * Main Interactive Controller (Tap & Drag Only, Zero Text/Numbers UI)
 * Connects Velvet Tray gestures, 3D Socket Raycasting, 360° Perspective Camera Orbit/Pinch,
 * Stage Switching, Procedural WebAudio, and Automated State Verification.
 */
(function (global) {
  'use strict';

  var world = null;
  var audio = null;
  var currentState = null;
  var selectedCategory = 'gem_window';
  var animFrameId = null;
  var lastTime = 0;

  var STAGE_BTN_IDS = ['btn-stage-0', 'btn-stage-1', 'btn-stage-2'];

  function syncHudToState() {
    if (!currentState) return;

    for (var i = 0; i < STAGE_BTN_IDS.length; i++) {
      var btn = document.getElementById(STAGE_BTN_IDS[i]);
      if (!btn) continue;
      btn.classList.toggle('active-stage', currentState.stageIndex === i);
      var isNextStage = currentState.canAdvanceStage && i === ((currentState.stageIndex + 1) % 3);
      btn.classList.toggle('pulse-attention', isNextStage);
    }

    var resetBtn = document.getElementById('btn-reset');
    if (resetBtn) {
      resetBtn.classList.toggle('pulse-attention', currentState.phase === 'TERMINAL_BLACKOUT_FAILURE');
    }

    var trayWrap = document.getElementById('velvet-tray-wrap');
    if (trayWrap) {
      trayWrap.classList.toggle('tray-locked', currentState.phase !== 'PLAYING');
    }

    var tiaraBtn = document.getElementById('cushion-tiara');
    var divider = document.getElementById('tray-divider');
    var showTiara = currentState.tiaraTrayState === 'AVAILABLE' && currentState.phase === 'PLAYING';
    if (tiaraBtn) tiaraBtn.classList.toggle('tiara-visible', showTiara);
    if (divider) divider.classList.toggle('tiara-visible', showTiara);

    var cushionMap = {
      gem_window: 'cushion-gem',
      spire_tower: 'cushion-spire',
      rose_fountain: 'cushion-fountain',
      ribbon_banner: 'cushion-banner',
      tiara_crown: 'cushion-tiara'
    };
    Object.keys(cushionMap).forEach(function (cat) {
      var el = document.getElementById(cushionMap[cat]);
      if (el) el.classList.toggle('is-selected', selectedCategory === cat);
    });
  }

  function executePlacement(categoryId, slotId, dropDistance) {
    var result = global.GameState.applyUserInput(currentState, {
      categoryId: categoryId,
      slotId: slotId,
      dropDistance: dropDistance
    });

    if (result.accepted) {
      world.applyStateToScene(currentState, true);
      audio.updateMixFromState(currentState);

      if (categoryId === 'tiara_crown') {
        audio.playTiaraCrownChime(currentState.phase === 'TERMINAL_HARMONY');
      } else {
        audio.playCuteOrnamentChime(currentState.ornamentsAdded);
      }
      syncHudToState();
    } else {
      audio.playSoftBounce();
    }
    return result;
  }

  function loadStage(stageIndex) {
    currentState = global.GameState.createInitialState(stageIndex);
    selectedCategory = 'gem_window';
    world.resetCameraToDefault();
    world.buildStageScene(currentState);
    audio.updateMixFromState(currentState);
    syncHudToState();
  }

  function wireVelvetTrayGestures() {
    var sceneContainer = document.getElementById('scene-container');
    var ghostEl = document.getElementById('drag-ghost');

    var cushionConfigs = [
      { id: 'cushion-gem', category: 'gem_window' },
      { id: 'cushion-spire', category: 'spire_tower' },
      { id: 'cushion-fountain', category: 'rose_fountain' },
      { id: 'cushion-banner', category: 'ribbon_banner' },
      { id: 'cushion-tiara', category: 'tiara_crown' }
    ];

    var dragSession = null;

    cushionConfigs.forEach(function (cfg) {
      var btn = document.getElementById(cfg.id);
      if (!btn) return;

      btn.addEventListener('pointerdown', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        audio.unlock();
        if (!currentState || currentState.phase !== 'PLAYING') return;

        selectedCategory = cfg.category;
        syncHudToState();

        dragSession = {
          pointerId: ev.pointerId,
          category: cfg.category,
          startX: ev.clientX,
          startY: ev.clientY,
          moved: false,
          iconHtml: btn.innerHTML,
          lastMatch: null
        };
      });
    });

    window.addEventListener('pointermove', function (ev) {
      if (!dragSession || ev.pointerId !== dragSession.pointerId) return;
      var dist = Math.hypot(ev.clientX - dragSession.startX, ev.clientY - dragSession.startY);

      if (!dragSession.moved && dist > 10) {
        dragSession.moved = true;
        sceneContainer.classList.add('dragging-ornament');
        ghostEl.innerHTML = dragSession.iconHtml;
        ghostEl.style.display = 'flex';
        world.beginOrnamentDrag(dragSession.category, ev.clientX, ev.clientY);
      }

      if (dragSession.moved) {
        ghostEl.style.left = ev.clientX + 'px';
        ghostEl.style.top = ev.clientY + 'px';
        dragSession.lastMatch = world.updateOrnamentDrag(dragSession.category, ev.clientX, ev.clientY, currentState);
      }
    });

    function finishOrnamentPointer(ev) {
      if (!dragSession || ev.pointerId !== dragSession.pointerId) return;
      var sess = dragSession;
      dragSession = null;

      sceneContainer.classList.remove('dragging-ornament');
      ghostEl.style.display = 'none';
      world.endOrnamentDrag();

      if (!sess.moved) {
        executePlacement(sess.category, undefined, 0.15);
      } else {
        var match = sess.lastMatch || { slotId: -1, dropDistance: 9.9 };
        executePlacement(sess.category, match.slotId, match.dropDistance);
      }
    }

    window.addEventListener('pointerup', finishOrnamentPointer);
    window.addEventListener('pointercancel', finishOrnamentPointer);
  }

  function wireViewportCameraAndSocketGestures() {
    var container = document.getElementById('scene-container');
    var activePointers = {};
    var primaryId = null;
    var startPos = { x: 0, y: 0 };
    var prevPos = { x: 0, y: 0 };
    var totalDrag = 0;
    var prevPinchDist = null;

    function getPointerIds() {
      return Object.keys(activePointers);
    }

    container.addEventListener('pointerdown', function (ev) {
      audio.unlock();
      container.setPointerCapture(ev.pointerId);
      activePointers[ev.pointerId] = { x: ev.clientX, y: ev.clientY };

      var ids = getPointerIds();
      if (ids.length === 1) {
        primaryId = ev.pointerId;
        startPos.x = ev.clientX;
        startPos.y = ev.clientY;
        prevPos.x = ev.clientX;
        prevPos.y = ev.clientY;
        totalDrag = 0;
        container.classList.add('dragging-camera');
      } else if (ids.length === 2) {
        var p0 = activePointers[ids[0]];
        var p1 = activePointers[ids[1]];
        prevPinchDist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      }
    });

    container.addEventListener('pointermove', function (ev) {
      if (!activePointers[ev.pointerId]) return;
      activePointers[ev.pointerId] = { x: ev.clientX, y: ev.clientY };

      var ids = getPointerIds();
      if (ids.length === 2) {
        var p0 = activePointers[ids[0]];
        var p1 = activePointers[ids[1]];
        var dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        if (prevPinchDist !== null) {
          var delta = (prevPinchDist - dist) * 0.035;
          world.zoomByDelta(delta);
        }
        prevPinchDist = dist;
        totalDrag += 20;
      } else if (ids.length === 1 && ev.pointerId === primaryId) {
        var dx = ev.clientX - prevPos.x;
        var dy = ev.clientY - prevPos.y;
        prevPos.x = ev.clientX;
        prevPos.y = ev.clientY;
        totalDrag += Math.hypot(dx, dy);
        world.orbitByDelta(dx, dy);
      }
    });

    function releaseViewportPointer(ev) {
      if (!activePointers[ev.pointerId]) return;
      delete activePointers[ev.pointerId];
      prevPinchDist = null;

      if (ev.pointerId === primaryId) {
        container.classList.remove('dragging-camera');
        if (totalDrag < 9 && currentState && currentState.phase === 'PLAYING') {
          var pickedSlot = world.pickCastleSocketAtPoint(startPos.x, startPos.y, currentState);
          if (pickedSlot >= 0) {
            var catToUse = selectedCategory === 'tiara_crown' ? 'gem_window' : selectedCategory;
            executePlacement(catToUse, pickedSlot, 0.2);
          }
        }
        primaryId = null;
      }
    }

    container.addEventListener('pointerup', releaseViewportPointer);
    container.addEventListener('pointercancel', releaseViewportPointer);

    container.addEventListener('wheel', function (ev) {
      ev.preventDefault();
      world.zoomByDelta(ev.deltaY * 0.012);
    }, { passive: false });
  }

  function wireTopIconControls() {
    STAGE_BTN_IDS.forEach(function (btnId, idx) {
      var btn = document.getElementById(btnId);
      if (!btn) return;
      btn.addEventListener('click', function () {
        audio.unlock();
        loadStage(idx);
      });
    });

    var camBtn = document.getElementById('btn-camera');
    if (camBtn) {
      camBtn.addEventListener('click', function () {
        audio.unlock();
        world.cycleCameraPreset();
      });
    }

    var resetBtn = document.getElementById('btn-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        audio.unlock();
        loadStage(currentState ? currentState.stageIndex : 0);
      });
    }

    var soundBtn = document.getElementById('btn-sound');
    var iconWave = document.getElementById('icon-sound-on');
    var iconMute = document.getElementById('icon-sound-off');
    if (soundBtn) {
      soundBtn.addEventListener('click', function () {
        var isMuted = audio.toggleMute();
        if (iconWave) iconWave.style.display = isMuted ? 'none' : 'block';
        if (iconMute) iconMute.style.display = isMuted ? 'block' : 'none';
      });
    }
  }

  function startLoop() {
    if (animFrameId) cancelAnimationFrame(animFrameId);
    lastTime = performance.now();

    function tick(now) {
      animFrameId = requestAnimationFrame(tick);
      var dt = (now - lastTime) * 0.001;
      lastTime = now;
      if (world && currentState) {
        world.updateFrame(dt, currentState);
      }
    }
    animFrameId = requestAnimationFrame(tick);
  }

  function initApp() {
    var container = document.getElementById('scene-container');
    audio = global.GameAudio.createAudioEngine();
    world = global.GameWorld.createWorld(container);

    global.__verifyInteractiveStates = global.GameState.verifyInteractiveStates;
    global.__getMaterialCatalog = function () { return world.materialCatalog; };
    global.__getCurrentGameState = function () { return currentState; };

    wireTopIconControls();
    wireVelvetTrayGestures();
    wireViewportCameraAndSocketGestures();

    window.addEventListener('resize', function () {
      world.handleResize();
    });

    loadStage(0);
    startLoop();
  }

  window.addEventListener('load', initApp);
})(window);
