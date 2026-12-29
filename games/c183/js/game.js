/**
 * js/game.js
 * Core Interactive State Machine, Tap & Drag Controller, 2+ Step Cross-Entity State Propagation,
 * 3 Mutually Exclusive Branching Endings, Pedestal-Aware Grounding (baseY),
 * Deterministic Verification Suite, and Complete 52-Material PBR Map Correspondence Table.
 */
(function (global) {
  'use strict';

  const BURROW_POS = new THREE.Vector3(-3.25, 0, 1.45);

  /**
   * Pure state factory so both live gameplay and window.__verifyInteractiveStates()
   * run through the exact same deterministic state machine logic.
   */
  function createInitialGameState() {
    return {
      stage: 1,                  // 1: Kitchen -> 2: Bedroom -> 3: Belly-to-Face (全3段階)
      stageActions: 0,           // Carries + Pranks completed in current stage (>=3 opens next stage)
      treasuresCount: 0,         // Accumulation 1: Burrow pile count (0..18 across 6 types)
      deliveredIds: [],
      pranksCount: 0,            // Accumulation 2: Persistent prank marks on Giant (0..8 across 4 types)
      appliedPrankIds: [],
      sleepTier: 5,              // Accumulation 3a: Snot-bubble size tier (5=XL, 4=L, 3=M, 2=S, 1=XS, 0=POP)
      muzumuzuLevel: 0,          // Accumulation 3b: Giant facial blush & nose-twitch level (0..3)
      noiseAccumulator: 0.0,     // Continuous velocity-driven noise meter [0..1)
      isHidden: false,           // Whether mouse is currently inside a hiding spot
      currentHidingSpotId: null,
      lastHidingCategory: null,  // 'safe' | 'tickle'
      snoreHealTimer: 0.0,
      earTwitchTimer: 0.0,
      stageGateUnlocked: false,
      friendWakeReady: false,
      interactablesLocked: false,
      terminalState: null,       // null | 'ENDING_SNEEZE' | 'ENDING_LAUGH_FRIENDS' | 'ENDING_ANGRY_CHASE'
      endingElapsed: 0.0,
      executableActions: ['DRAG_TREASURE', 'TAP_HIDING_SPOT', 'ORBIT_CAMERA', 'RESET_GAME'],
      structuralSnapshot: {
        sleepBubbleVisible: true,
        cheeseParachuteVisible: false,
        handMirrorVisible: false,
        giantGiftCheeseVisible: false,
        giantEyesAwake: false,
        verletWindGust: 0.0,
        mouseStatus: 'ACTIVE_SNEAK'
      }
    };
  }

  /**
   * Core Parametric Input & Cross-Entity Propagation Evaluator (Anti-Mock Compliant)
   */
  function evaluateActionInput(state, input) {
    if (state.terminalState !== null) {
      if (input.actionType === 'BOUNCE_PARACHUTE' && state.terminalState === 'ENDING_SNEEZE') {
        state.structuralSnapshot.mouseStatus = 'PARACHUTE_BOUNCE';
      } else if (input.actionType === 'NIBBLE_GIFT_CHEESE' && state.terminalState === 'ENDING_LAUGH_FRIENDS') {
        state.structuralSnapshot.mouseStatus = 'HAPPY_FEAST';
      }
      return state;
    }

    // 1. Continuous Drag Movement Input: evaluates dragSpeed & dt directly
    if (input.actionType === 'DRAG_MOVE') {
      const speed = Math.max(0, Number(input.dragSpeed) || 0);
      const dt = Math.max(0.001, Number(input.dt) || 0.016);
      if (state.isHidden) {
        state.isHidden = false;
        state.currentHidingSpotId = null;
      }
      const rate = speed > 5.8 ? (0.45 + speed * 0.34) : (speed > 2.4 ? (0.14 + speed * 0.09) : 0.04);
      state.noiseAccumulator += rate * dt;

      if (state.noiseAccumulator >= 1.0) {
        const steps = speed > 8.2 ? 2 : 1;
        state.noiseAccumulator = 0.0;
        applyNoiseToSleepBubble(state, steps);
      }
    }

    // 2. Treasure Release Input: evaluates release coordinates & flick velocity toward Burrow
    if (input.actionType === 'DROP_TREASURE') {
      const pos = input.worldPos || [0, 0, 0];
      const dx = pos[0] - BURROW_POS.x;
      const dz = pos[2] - BURROW_POS.z;
      const distToBurrow = Math.sqrt(dx * dx + dz * dz);
      const dropSpeed = Math.max(0, Number(input.dragSpeed) || 0);

      const delivered = (distToBurrow <= 2.75 || pos[0] < -1.18 || Boolean(input.flickTowardBurrow));
      if (delivered) {
        if (state.treasuresCount < 18) {
          state.treasuresCount += 1;
          state.stageActions += 1;
          if (input.itemId && !state.deliveredIds.includes(input.itemId)) {
            state.deliveredIds.push(input.itemId);
          }
        }
      } else if (dropSpeed > 5.0) {
        applyNoiseToSleepBubble(state, dropSpeed > 8.5 ? 2 : 1);
      }
      refreshProgressionFlags(state);
    }

    // 3. Prank Application Input: evaluates target slot, toolType, and tickle property
    if (input.actionType === 'APPLY_PRANK') {
      if (state.isHidden) {
        state.isHidden = false;
        state.currentHidingSpotId = null;
      }
      const isNewMark = input.slotId && !state.appliedPrankIds.includes(input.slotId);
      if (isNewMark && state.pranksCount < 8) {
        state.appliedPrankIds.push(input.slotId);
        state.pranksCount += 1;
        state.stageActions += 1;
      }

      if (input.isTickle || input.toolType === 'feather') {
        state.muzumuzuLevel = Math.min(3, state.muzumuzuLevel + 1);
      } else if (isNewMark && state.pranksCount % 3 === 0) {
        state.muzumuzuLevel = Math.min(2, state.muzumuzuLevel + 1);
      }

      if (state.muzumuzuLevel >= 3) {
        transitionToTerminalState(state, 'ENDING_SNEEZE');
        return state;
      }

      applyNoiseToSleepBubble(state, 1);
      refreshProgressionFlags(state);
    }

    // 4. Hiding Spot Tap Input: evaluates spotCategory ('safe' vs 'tickle')
    if (input.actionType === 'ENTER_HIDING_SPOT') {
      state.isHidden = true;
      state.currentHidingSpotId = input.spotId || 'spot';
      state.lastHidingCategory = input.spotCategory || 'safe';
      state.noiseAccumulator = 0.0;

      if (state.lastHidingCategory === 'tickle') {
        state.muzumuzuLevel = Math.min(3, state.muzumuzuLevel + 1);
        if (state.muzumuzuLevel >= 3) {
          transitionToTerminalState(state, 'ENDING_SNEEZE');
          return state;
        }
      }

      refreshProgressionFlags(state);
      if (
        state.stage === 3 &&
        state.lastHidingCategory === 'safe' &&
        state.sleepTier >= 1 &&
        state.muzumuzuLevel < 3 &&
        state.stageActions >= 3 &&
        (state.pranksCount >= 4 || state.treasuresCount >= 10) &&
        Boolean(input.autoSettleInPocket)
      ) {
        transitionToTerminalState(state, 'ENDING_LAUGH_FRIENDS');
        return state;
      }
    }

    // 5. Snore Re-inflation Tick while Hidden
    if (input.actionType === 'HIDDEN_SNORE_TICK' && state.isHidden) {
      state.sleepTier = Math.min(5, state.sleepTier + 1);
    }

    // 6. Stage Advancement Input
    if (input.actionType === 'ADVANCE_STAGE' && state.stage < 3 && state.stageActions >= 3) {
      state.stage += 1;
      state.stageActions = 0;
      state.isHidden = false;
      state.currentHidingSpotId = null;
      state.stageGateUnlocked = false;
      refreshProgressionFlags(state);
    }

    // 7. Happy Morning Bell / Peaceful Wake Trigger in Stage 3
    if (
      input.actionType === 'TRIGGER_HAPPY_WAKE' &&
      state.stage === 3 &&
      state.sleepTier >= 1 &&
      state.muzumuzuLevel < 3 &&
      (state.pranksCount >= 4 || state.treasuresCount >= 10)
    ) {
      transitionToTerminalState(state, 'ENDING_LAUGH_FRIENDS');
    }

    return state;
  }

  function applyNoiseToSleepBubble(state, deltaTier) {
    if (state.terminalState !== null) return;
    state.sleepTier = Math.max(0, state.sleepTier - deltaTier);
    state.earTwitchTimer = 0.75;

    if (state.sleepTier <= 0 && !state.isHidden) {
      transitionToTerminalState(state, 'ENDING_ANGRY_CHASE');
    } else if (state.sleepTier <= 0 && state.isHidden) {
      state.sleepTier = 1;
    }
  }

  function refreshProgressionFlags(state) {
    if (state.terminalState !== null) return;
    state.stageGateUnlocked = (state.stage < 3 && state.stageActions >= 3);
    state.friendWakeReady = (
      state.stage === 3 &&
      state.sleepTier >= 1 &&
      state.muzumuzuLevel < 3 &&
      (state.pranksCount >= 4 || state.treasuresCount >= 10)
    );

    const actions = ['DRAG_TREASURE', 'TAP_HIDING_SPOT', 'ORBIT_CAMERA', 'RESET_GAME'];
    if (state.stage >= 2) actions.push('APPLY_PRANK');
    if (state.stageGateUnlocked) actions.push('ADVANCE_STAGE');
    if (state.friendWakeReady) actions.push('TRIGGER_HAPPY_WAKE');
    state.executableActions = actions;
  }

  function transitionToTerminalState(state, terminalId) {
    state.terminalState = terminalId;
    state.endingElapsed = 0.0;
    state.stageGateUnlocked = false;
    state.friendWakeReady = false;

    if (terminalId === 'ENDING_SNEEZE') {
      state.interactablesLocked = true;
      state.structuralSnapshot = {
        sleepBubbleVisible: false,
        cheeseParachuteVisible: true,
        handMirrorVisible: false,
        giantGiftCheeseVisible: false,
        giantEyesAwake: true,
        verletWindGust: 14.0,
        mouseStatus: 'PARACHUTE_FLIGHT'
      };
      state.executableActions = ['BOUNCE_PARACHUTE', 'RESET_GAME'];
    } else if (terminalId === 'ENDING_LAUGH_FRIENDS') {
      state.interactablesLocked = true;
      state.structuralSnapshot = {
        sleepBubbleVisible: false,
        cheeseParachuteVisible: false,
        handMirrorVisible: true,
        giantGiftCheeseVisible: true,
        giantEyesAwake: true,
        verletWindGust: 0.0,
        mouseStatus: 'FRIENDSHIP_GIFT'
      };
      state.executableActions = ['NIBBLE_GIFT_CHEESE', 'RESET_GAME'];
    } else if (terminalId === 'ENDING_ANGRY_CHASE') {
      state.interactablesLocked = true;
      state.structuralSnapshot = {
        sleepBubbleVisible: false,
        cheeseParachuteVisible: false,
        handMirrorVisible: false,
        giantGiftCheeseVisible: false,
        giantEyesAwake: true,
        verletWindGust: 0.0,
        mouseStatus: 'BUSTED_HUDDLE'
      };
      state.executableActions = ['RESET_GAME'];
    }
  }

  /**
   * Live 3D Game Controller binding CastleWorld, SoundEngine, Pointer Raycasting, and Wordless SVG HUD
   */
  class GiantCastleGame {
    constructor() {
      this.canvas = document.getElementById('webgl-canvas');
      this.sound = new global.SoundEngine();
      this.world = new global.CastleWorld.CastleWorld(this.canvas);
      this.state = createInitialGameState();

      this.raycaster = new THREE.Raycaster();
      this.pointerNdc = new THREE.Vector2();
      this.playPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      this.planeHit = new THREE.Vector3();

      this.draggedObj = null;
      this.dragPrevWorld = new THREE.Vector3();
      this.dragVelocity = new THREE.Vector3();
      this.dragStartTime = 0;
      this.isOrbitDragging = false;
      this.orbitPrevClient = new THREE.Vector2();
      this.tutorialDismissed = false;

      this.flyingDeliveries = [];
      this.mouseTargetPos = new THREE.Vector3(-1.7, 0, 1.25);
      this.parachuteBounceVel = 0;

      this._initHud();
      this._bindEvents();
      this.world.loadStage(1);
      this._syncHud();

      this.lastTime = performance.now();
      this._loop = this._loop.bind(this);
      this.rafId = requestAnimationFrame(this._loop);
    }

    _initHud() {
      const tTrack = document.getElementById('treasure-pips');
      const pTrack = document.getElementById('prank-pips');
      tTrack.innerHTML = '';
      pTrack.innerHTML = '';
      for (let i = 0; i < 18; i++) {
        const d = document.createElement('span');
        d.className = 'pip-dot';
        tTrack.appendChild(d);
      }
      for (let i = 0; i < 8; i++) {
        const d = document.createElement('span');
        d.className = 'pip-dot';
        pTrack.appendChild(d);
      }

      document.getElementById('btn-mute').addEventListener('click', () => {
        const muted = this.sound.toggleMute();
        document.getElementById('btn-mute').classList.toggle('muted', muted);
        document.getElementById('icon-sound-on').style.display = muted ? 'none' : 'block';
        document.getElementById('icon-sound-off').style.display = muted ? 'block' : 'none';
      });

      document.getElementById('btn-camera').addEventListener('click', () => {
        this.sound.unlock();
        this.world.cameraWideMode = !this.world.cameraWideMode;
        this.world.cameraOrbitOffset.set(0, 0);
        this.sound.playSqueak(1.15);
      });

      document.getElementById('btn-reset').addEventListener('click', () => {
        this.sound.unlock();
        this.resetGame();
      });

      document.getElementById('btn-next-stage').addEventListener('click', () => {
        this.sound.unlock();
        this.advanceStage();
      });

      document.getElementById('btn-happy-wake').addEventListener('click', () => {
        this.sound.unlock();
        this.triggerHappyWake();
      });

      document.getElementById('btn-replay').addEventListener('click', () => {
        this.sound.unlock();
        this.resetGame();
      });
    }

    _bindEvents() {
      this.canvas.addEventListener('pointerdown', (e) => this._onPointerDown(e));
      window.addEventListener('pointermove', (e) => this._onPointerMove(e));
      window.addEventListener('pointerup', (e) => this._onPointerUp(e));
      window.addEventListener('pointercancel', (e) => this._onPointerUp(e));
    }

    _updateNdc(e) {
      const rect = this.canvas.getBoundingClientRect();
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    }

    _raycastPlayPlane() {
      this.raycaster.setFromCamera(this.pointerNdc, this.world.camera);
      return this.raycaster.ray.intersectPlane(this.playPlane, this.planeHit);
    }

    _onPointerDown(e) {
      this.sound.unlock();
      if (!this.tutorialDismissed) {
        this.tutorialDismissed = true;
        const hint = document.getElementById('hand-hint');
        if (hint) hint.classList.add('hidden');
      }

      this._updateNdc(e);
      this.raycaster.setFromCamera(this.pointerNdc, this.world.camera);

      if (this.state.terminalState !== null) {
        if (this.state.terminalState === 'ENDING_SNEEZE') {
          evaluateActionInput(this.state, { actionType: 'BOUNCE_PARACHUTE' });
          this.parachuteBounceVel = 3.2;
          this.sound.playSqueak(1.3);
        } else if (this.state.terminalState === 'ENDING_LAUGH_FRIENDS') {
          evaluateActionInput(this.state, { actionType: 'NIBBLE_GIFT_CHEESE' });
          this.world.giantGiftCheese.scale.setScalar(2.75);
          setTimeout(() => {
            if (this.world.giantGiftCheese) this.world.giantGiftCheese.scale.setScalar(2.5);
          }, 180);
          this.sound.playTreasureDeliver(18);
        }
        this.isOrbitDragging = true;
        this.orbitPrevClient.set(e.clientX, e.clientY);
        return;
      }

      const proxies = [];
      this.world.activeTreasures.forEach((t) => {
        if (!t.delivered) proxies.push(t.hitProxy);
      });
      this.world.activePrankTools.forEach((p) => proxies.push(p.hitProxy));
      this.world.activeHidingSpots.forEach((h) => proxies.push(h.hitProxy));
      if (this.world.stageGate && this.world.stageGate.root.visible) {
        proxies.push(this.world.stageGate.hitProxy);
      }
      if (this.world.friendBellProp && this.world.friendBellProp.root.visible) {
        proxies.push(this.world.friendBellProp.hitProxy);
      }

      const hits = this.raycaster.intersectObjects(proxies, false);
      if (hits.length > 0) {
        const obj = hits[0].object.userData.interactable;
        if (obj.kind === 'treasure') {
          this.draggedObj = obj;
          this.dragStartTime = performance.now();
          this.canvas.classList.add('dragging');
          this.dragPrevWorld.copy(obj.root.position);
          this.dragVelocity.set(0, 0, 0);
          obj.meshGroup.position.y = 0.48;
          obj.shadow.scale.setScalar(1.22);
          this.sound.playSqueak(1.05);
          if (this.state.isHidden) {
            this.state.isHidden = false;
            this.state.currentHidingSpotId = null;
          }
          return;
        }
        if (obj.kind === 'prankTool') {
          this.draggedObj = obj;
          this.dragStartTime = performance.now();
          this.canvas.classList.add('dragging');
          this.dragPrevWorld.copy(obj.root.position);
          this.dragVelocity.set(0, 0, 0);
          obj.propMesh.position.y = 0.55;
          this._setMatchingPrankHalos(obj.toolType, true);
          this.sound.playSqueak(1.2);
          return;
        }
        if (obj.kind === 'hidingSpot') {
          this._enterHidingSpot(obj);
          return;
        }
        if (obj.kind === 'stageGate') {
          this.advanceStage();
          return;
        }
        if (obj.kind === 'friendBell') {
          this.triggerHappyWake();
          return;
        }
      }

      if (this._raycastPlayPlane()) {
        if (this.state.isHidden) {
          this.state.isHidden = false;
          this.state.currentHidingSpotId = null;
          this.mouseTargetPos.set(
            THREE.MathUtils.clamp(this.planeHit.x, -3.5, 3.5),
            0,
            THREE.MathUtils.clamp(this.planeHit.z, -1.6, 2.2)
          );
          this.sound.playSqueak(0.95);
        }
      }
      this.isOrbitDragging = true;
      this.orbitPrevClient.set(e.clientX, e.clientY);
    }

    _onPointerMove(e) {
      this._updateNdc(e);

      if (this.draggedObj && this.state.terminalState === null) {
        if (this._raycastPlayPlane()) {
          const clampedX = THREE.MathUtils.clamp(this.planeHit.x, -4.1, 3.8);
          const clampedZ = THREE.MathUtils.clamp(this.planeHit.z, -2.5, 2.5);

          const dt = 0.016;
          const dx = clampedX - this.dragPrevWorld.x;
          const dz = clampedZ - this.dragPrevWorld.z;
          const dist = Math.sqrt(dx * dx + dz * dz);
          const speed = dist / dt;
          this.dragVelocity.set(dx / dt, 0, dz / dt);

          this.draggedObj.root.position.set(clampedX, this.draggedObj.kind === 'prankTool' ? 0.55 : 0.0, clampedZ);
          if (this.draggedObj.kind === 'treasure') {
            this.draggedObj.shadow.position.y = this.world.getPlaySurfaceY(clampedX, clampedZ) + 0.008;
          }
          this.mouseTargetPos.set(clampedX, 0, clampedZ + 0.32);
          this.dragPrevWorld.set(clampedX, 0, clampedZ);

          const prevTier = this.state.sleepTier;
          evaluateActionInput(this.state, {
            actionType: 'DRAG_MOVE',
            dragSpeed: speed,
            dt
          });

          if (this.state.sleepTier < prevTier) {
            this.world.spawnSoundRipple(this.draggedObj.root.position, prevTier - this.state.sleepTier);
            this.world.sleepBubble.exciteWobble(0.75);
            this.sound.playNoiseShrink(this.state.sleepTier);
            if (this.state.terminalState !== null) {
              this._applyTerminalVisuals();
              return;
            }
          }

          if (this.draggedObj.kind === 'treasure') {
            const bDist = this.draggedObj.root.position.distanceTo(BURROW_POS);
            if (bDist < 1.55) {
              const item = this.draggedObj;
              this.draggedObj = null;
              this.canvas.classList.remove('dragging');
              this._completeTreasureDelivery(item);
            }
          }
        }
        return;
      }

      if (this.isOrbitDragging) {
        const dx = (e.clientX - this.orbitPrevClient.x) / Math.max(320, window.innerWidth);
        const dy = (e.clientY - this.orbitPrevClient.y) / Math.max(320, window.innerHeight);
        this.orbitPrevClient.set(e.clientX, e.clientY);
        this.world.cameraOrbitOffset.x = THREE.MathUtils.clamp(this.world.cameraOrbitOffset.x - dx * 1.8, -0.85, 0.85);
        this.world.cameraOrbitOffset.y = THREE.MathUtils.clamp(this.world.cameraOrbitOffset.y + dy * 1.5, -0.40, 0.65);
      }
    }

    _onPointerUp() {
      this.isOrbitDragging = false;
      this.canvas.classList.remove('dragging');

      if (!this.draggedObj) return;
      const obj = this.draggedObj;
      this.draggedObj = null;

      if (this.state.terminalState !== null) return;

      const elapsedMs = performance.now() - this.dragStartTime;

      if (obj.kind === 'treasure') {
        const pos = obj.root.position;
        const toBurrow = new THREE.Vector3().subVectors(BURROW_POS, pos).normalize();
        const flickSpeedTowardBurrow = this.dragVelocity.dot(toBurrow);
        const speed = this.dragVelocity.length();

        const flickToward = flickSpeedTowardBurrow > 1.35 || (elapsedMs < 230 && pos.distanceTo(BURROW_POS) < 3.6);
        const prevCount = this.state.treasuresCount;
        const prevTier = this.state.sleepTier;

        evaluateActionInput(this.state, {
          actionType: 'DROP_TREASURE',
          itemId: obj.id,
          worldPos: [pos.x, pos.y, pos.z],
          dragSpeed: speed,
          flickTowardBurrow: flickToward
        });

        if (this.state.treasuresCount > prevCount) {
          this._animateDeliveryArc(obj);
        } else {
          // Pedestal-aware baseY grounding: lands flush on plate/cutting-board/saucer if dropped on its pedestal, else flush on tabletop/dome!
          const nearPedestal = obj.pedestalPos &&
            Math.hypot(pos.x - obj.pedestalPos.x, pos.z - obj.pedestalPos.y) <= (obj.pedestalRadius || 0.55);
          const groundY = nearPedestal ? obj.baseY : this.world.getPlaySurfaceY(pos.x, pos.z);
          obj.meshGroup.position.y = groundY;
          obj.shadow.position.y = groundY + 0.005;
          obj.shadow.scale.setScalar(1.0);
          obj.hitProxy.position.y = groundY + 0.25;
          obj.homePos.copy(obj.root.position);

          if (this.state.sleepTier < prevTier) {
            this.world.spawnSoundRipple(pos, prevTier - this.state.sleepTier);
            this.world.sleepBubble.exciteWobble(0.85);
            this.sound.playNoiseShrink(this.state.sleepTier);
          }
          if (this.state.terminalState !== null) {
            this._applyTerminalVisuals();
          }
        }
        this._syncHud();
        return;
      }

      if (obj.kind === 'prankTool') {
        this._setMatchingPrankHalos(obj.toolType, false);
        const matchedSlot = this._findBestPrankSlot(obj, elapsedMs < 260);
        // Return tool neatly to its compartment inside the divided wooden caddy
        obj.root.position.copy(obj.homePos);
        obj.propMesh.position.y = obj.baseY !== undefined ? obj.baseY : 0.08;

        if (matchedSlot) {
          matchedSlot.applied = true;
          matchedSlot.markMesh.visible = true;

          const worldSlotPos = new THREE.Vector3();
          matchedSlot.anchor.getWorldPosition(worldSlotPos);
          this.world.spawnTicklePuff(worldSlotPos);

          const prevTier = this.state.sleepTier;
          evaluateActionInput(this.state, {
            actionType: 'APPLY_PRANK',
            slotId: matchedSlot.spec.id,
            toolType: obj.toolType,
            isTickle: matchedSlot.spec.isTickle
          });

          this.sound.playPrank(matchedSlot.spec.isTickle || obj.toolType === 'feather');
          this.world.beardCloth.applyImpulse(0.06, 0.02, 0.10);
          if (this.state.sleepTier < prevTier && this.state.terminalState === null) {
            this.world.sleepBubble.exciteWobble(0.65);
          }

          if (this.state.terminalState !== null) {
            this._applyTerminalVisuals();
          }
          this._syncHud();
        }
      }
    }

    _completeTreasureDelivery(item) {
      evaluateActionInput(this.state, {
        actionType: 'DROP_TREASURE',
        itemId: item.id,
        worldPos: [BURROW_POS.x, 0, BURROW_POS.z],
        dragSpeed: 1.0,
        flickTowardBurrow: true
      });
      this._animateDeliveryArc(item);
      this._syncHud();
    }

    _animateDeliveryArc(item) {
      item.delivered = true;
      const startPos = item.root.position.clone();
      const pileIdx = this.state.treasuresCount - 1;
      this.sound.playTreasureDeliver(this.state.treasuresCount);

      this.flyingDeliveries.push({
        item,
        startPos,
        pileIdx,
        progress: 0
      });
    }

    _setMatchingPrankHalos(toolType, visible) {
      Object.values(this.world.prankMarkMeshes).forEach((pm) => {
        if (!visible) {
          pm.halo.visible = false;
          return;
        }
        const matchesStage = pm.spec.stage === this.state.stage;
        const matchesTool = pm.spec.toolType === toolType;
        const available = !pm.applied || (toolType === 'feather' && pm.spec.id === 'p3_nose_feather');
        pm.halo.visible = matchesStage && matchesTool && available;
      });
    }

    _findBestPrankSlot(toolObj, isQuickTap) {
      const candidates = Object.values(this.world.prankMarkMeshes).filter((pm) => {
        const matchesStage = pm.spec.stage === this.state.stage;
        const matchesTool = pm.spec.toolType === toolObj.toolType;
        const available = !pm.applied || (toolObj.toolType === 'feather' && pm.spec.id === 'p3_nose_feather');
        return matchesStage && matchesTool && available;
      });
      if (candidates.length === 0) return null;
      if (isQuickTap) return candidates[0];

      let best = null;
      let bestScore = Infinity;
      const wPos = new THREE.Vector3();
      const ndcPos = new THREE.Vector3();

      candidates.forEach((pm) => {
        pm.anchor.getWorldPosition(wPos);
        ndcPos.copy(wPos).project(this.world.camera);
        const dNdc = Math.hypot(ndcPos.x - this.pointerNdc.x, ndcPos.y - this.pointerNdc.y);
        const d3d = wPos.distanceTo(toolObj.root.position);
        if ((dNdc < 0.44 || d3d < 2.45) && dNdc < bestScore) {
          bestScore = dNdc;
          best = pm;
        }
      });
      return best;
    }

    _enterHidingSpot(spotObj) {
      this.mouseTargetPos.copy(spotObj.pos);
      if (spotObj.clothRef) {
        spotObj.clothRef.applyImpulse(0, 0.14, 0.12);
      }
      if (spotObj.spotCategory === 'tickle') {
        this.world.spawnTicklePuff(spotObj.pos);
      }
      this.sound.playSqueak(1.25);

      const settleFriend = (
        this.state.stage === 3 &&
        spotObj.spotCategory === 'safe' &&
        this.state.stageActions >= 3 &&
        (this.state.pranksCount >= 4 || this.state.treasuresCount >= 10)
      );

      evaluateActionInput(this.state, {
        actionType: 'ENTER_HIDING_SPOT',
        spotId: spotObj.id,
        spotCategory: spotObj.spotCategory,
        autoSettleInPocket: settleFriend
      });

      if (this.state.terminalState !== null) {
        this._applyTerminalVisuals();
      }
      this._syncHud();
    }

    advanceStage() {
      if (this.state.terminalState !== null || this.state.stage >= 3 || this.state.stageActions < 3) return;
      evaluateActionInput(this.state, { actionType: 'ADVANCE_STAGE' });
      this.world.loadStage(this.state.stage);
      const sy = this.world.getPlaySurfaceY(-1.7, 1.25);
      this.mouseTargetPos.set(-1.7, sy, 1.25);
      this.world.mouseGroup.position.copy(this.mouseTargetPos);
      this.world.cameraOrbitOffset.set(0, 0);
      this.sound.playTreasureDeliver(this.state.stage * 5);
      this._syncHud();
    }

    triggerHappyWake() {
      if (this.state.terminalState !== null) return;
      evaluateActionInput(this.state, { actionType: 'TRIGGER_HAPPY_WAKE' });
      if (this.state.terminalState !== null) {
        this._applyTerminalVisuals();
      }
      this._syncHud();
    }

    _applyTerminalVisuals() {
      const term = this.state.terminalState;
      if (!term) return;

      this.world.sleepBubble.mesh.visible = false;
      this.world.spawnBubblePopBurst();
      this.sound.playBubblePop();
      this.sound.playEndingFanfare(term);

      this.world.leftEyeGroup.closedLid.visible = false;
      this.world.leftEyeGroup.eyeball.visible = true;
      this.world.rightEyeGroup.closedLid.visible = false;
      this.world.rightEyeGroup.eyeball.visible = true;

      if (term === 'ENDING_SNEEZE') {
        this.world.cheeseParachute.visible = true;
        this.world.beardCloth.applyImpulse(0, 0.25, 0.65);
        this.world.tapestryCloth.applyImpulse(0.2, 0.15, 0.55);
      } else if (term === 'ENDING_LAUGH_FRIENDS') {
        this.world.handMirror.visible = true;
        const gy = this.world.getPlaySurfaceY(-1.65, 1.35);
        this.world.giantGiftCheese.position.set(-1.65, gy, 1.35);
        this.world.giantGiftCheese.visible = true;
        this.state.isHidden = false;
        this.mouseTargetPos.set(-2.35, this.world.getPlaySurfaceY(-2.35, 1.45), 1.45);
      } else if (term === 'ENDING_ANGRY_CHASE') {
        this.state.isHidden = false;
        this.mouseTargetPos.set(BURROW_POS.x + 0.15, 0, BURROW_POS.z - 0.15);
      }

      this._syncHud();
    }

    resetGame() {
      this.draggedObj = null;
      this.flyingDeliveries = [];
      this.state = createInitialGameState();
      this.world.clearBurrowPileAndPranks();
      this.world.cameraOrbitOffset.set(0, 0);
      this.world.loadStage(1);
      this.mouseTargetPos.set(-1.7, 0, 1.25);
      this.world.mouseGroup.position.copy(this.mouseTargetPos);
      this.sound.playSqueak(1.1);
      this._syncHud();
    }

    _syncHud() {
      for (let s = 1; s <= 3; s++) {
        const badge = document.getElementById(`badge-stage-${s}`);
        badge.classList.toggle('active', this.state.stage === s && this.state.terminalState === null);
        badge.classList.toggle('done', this.state.stage > s || this.state.terminalState !== null);
      }
      document.getElementById('conn-1-2').classList.toggle('lit', this.state.stage >= 2);
      document.getElementById('conn-2-3').classList.toggle('lit', this.state.stage >= 3);

      const tDots = document.querySelectorAll('#treasure-pips .pip-dot');
      tDots.forEach((d, idx) => d.classList.toggle('filled-gold', idx < this.state.treasuresCount));

      const pDots = document.querySelectorAll('#prank-pips .pip-dot');
      pDots.forEach((d, idx) => d.classList.toggle('filled-prank', idx < this.state.pranksCount));

      if (this.world.stageGate) {
        this.world.stageGate.root.visible = this.state.stageGateUnlocked;
      }
      if (this.world.friendBellProp) {
        this.world.friendBellProp.root.visible = this.state.friendWakeReady;
      }

      document.getElementById('btn-next-stage').classList.toggle('visible', this.state.stageGateUnlocked);
      document.getElementById('btn-happy-wake').classList.toggle('visible', this.state.friendWakeReady);
      document.getElementById('btn-replay').classList.toggle('visible', this.state.terminalState !== null);

      const emblem = document.getElementById('ending-emblem');
      const eSneeze = document.getElementById('emblem-sneeze');
      const eLaugh = document.getElementById('emblem-laugh');
      const eChase = document.getElementById('emblem-chase');
      if (this.state.terminalState === null) {
        emblem.classList.remove('visible');
      } else {
        eSneeze.style.display = this.state.terminalState === 'ENDING_SNEEZE' ? 'block' : 'none';
        eLaugh.style.display = this.state.terminalState === 'ENDING_LAUGH_FRIENDS' ? 'block' : 'none';
        eChase.style.display = this.state.terminalState === 'ENDING_ANGRY_CHASE' ? 'block' : 'none';
        emblem.classList.add('visible');
      }
    }

    _loop(now) {
      this.rafId = requestAnimationFrame(this._loop);
      const dt = Math.min(0.033, Math.max(0.004, (now - this.lastTime) / 1000));
      this.lastTime = now;
      const elapsed = now / 1000;

      if (this.state.earTwitchTimer > 0) {
        this.state.earTwitchTimer = Math.max(0, this.state.earTwitchTimer - dt);
      }

      if (this.state.isHidden && this.state.terminalState === null) {
        this.state.snoreHealTimer += dt;
        if (this.state.snoreHealTimer >= 1.05) {
          this.state.snoreHealTimer = 0;
          if (this.state.sleepTier < 5) {
            evaluateActionInput(this.state, { actionType: 'HIDDEN_SNORE_TICK' });
            this.sound.playSnoreHeal();
            this._syncHud();
          }
        }
      } else {
        this.state.snoreHealTimer = 0;
      }

      for (let i = this.flyingDeliveries.length - 1; i >= 0; i--) {
        const fd = this.flyingDeliveries[i];
        fd.progress += dt * 2.6;
        const t = Math.min(1, fd.progress);
        fd.item.root.position.lerpVectors(fd.startPos, BURROW_POS, t);
        fd.item.root.position.y = Math.sin(t * Math.PI) * 1.35;
        fd.item.root.scale.setScalar(1.0 - t * 0.25);
        if (t >= 1.0) {
          fd.item.root.visible = false;
          this.world.addTreasureToBurrowPile(fd.item.treasureType, fd.pileIdx);
          this.flyingDeliveries.splice(i, 1);
        }
      }

      const mPos = this.world.mouseGroup.position;
      if (this.state.terminalState === 'ENDING_SNEEZE') {
        this.state.endingElapsed += dt;
        const tFlight = Math.min(1, this.state.endingElapsed / 2.2);
        const startX = 0.0;
        const startZ = -0.35;
        const destX = BURROW_POS.x + 0.05;
        const destZ = BURROW_POS.z + 0.12;
        const pileHeight = 0.35 + Math.floor(this.state.treasuresCount / 6) * 0.22;

        mPos.x = THREE.MathUtils.lerp(startX, destX, tFlight);
        mPos.z = THREE.MathUtils.lerp(startZ, destZ, tFlight);

        if (tFlight < 1.0) {
          mPos.y = Math.sin(tFlight * Math.PI) * 2.75 + (1 - tFlight) * 0.4 + tFlight * pileHeight;
          this.world.mouseBodyPivot.rotation.y = elapsed * 2.8;
        } else {
          this.parachuteBounceVel -= 9.5 * dt;
          mPos.y = Math.max(pileHeight, mPos.y + this.parachuteBounceVel * dt);
          if (mPos.y <= pileHeight) this.parachuteBounceVel = 0;
          this.world.mouseBodyPivot.rotation.y = 0.5;
        }
        this.world.mouseBodyPivot.position.y = 0;
        this.world.mouseBodyPivot.scale.setScalar(1.0);
        this.world.mouseShadow.visible = tFlight >= 0.95;
        this.world.animateMouseWalk(0, elapsed, false);
      } else {
        if (this.state.terminalState !== null) {
          this.state.endingElapsed += dt;
        }
        const dx = this.mouseTargetPos.x - mPos.x;
        const dz = this.mouseTargetPos.z - mPos.z;
        const dist = Math.hypot(dx, dz);
        mPos.x += dx * Math.min(1, dt * 10.5);
        mPos.z += dz * Math.min(1, dt * 10.5);
        const surfaceY = this.world.getPlaySurfaceY(mPos.x, mPos.z);
        mPos.y = surfaceY;
        this.world.mouseBodyPivot.position.y = dist > 0.05 ? Math.abs(Math.sin(elapsed * 18)) * 0.075 : 0;

        if (dist > 0.04) {
          const targetAngle = Math.atan2(dx, dz);
          this.world.mouseBodyPivot.rotation.y = targetAngle;
        }
        const targetScale = this.state.isHidden ? 0.52 : 1.0;
        const curScale = this.world.mouseBodyPivot.scale.x;
        this.world.mouseBodyPivot.scale.setScalar(curScale + (targetScale - curScale) * Math.min(1, dt * 12));
        this.world.mouseShadow.visible = !this.state.isHidden;
        this.world.animateMouseWalk(
          dist,
          elapsed,
          Boolean(this.draggedObj && this.draggedObj.kind === 'treasure')
        );
      }

      this.world.mouseLeftEar.rotation.z = 0.18 + Math.sin(elapsed * 5.2) * 0.07;
      this.world.mouseRightEar.rotation.z = -0.18 - Math.sin(elapsed * 5.2) * 0.07;
      this.world.mouseTail.rotation.y = Math.sin(elapsed * 6.5) * 0.18;

      this.world.update(dt, elapsed, this.state);
    }
  }

  /**
   * Deterministic Interactive Completion Verification Suite
   */
  function verifyInteractiveStates() {
    // Case 1: High-speed reckless drag without hiding -> Constraint violation failure ('ENDING_ANGRY_CHASE')
    const s1 = createInitialGameState();
    for (let i = 0; i < 4; i++) {
      evaluateActionInput(s1, { actionType: 'DRAG_MOVE', dragSpeed: 9.8, dt: 0.45 });
      evaluateActionInput(s1, { actionType: 'DROP_TREASURE', worldPos: [1.4, 0, 0.8], dragSpeed: 9.8 });
    }

    // Case 2: Slow careful carries (dragSpeed 1.4) + 4 pranks + safe pocket wake -> ('ENDING_LAUGH_FRIENDS')
    const s2 = createInitialGameState();
    for (let i = 0; i < 4; i++) {
      evaluateActionInput(s2, { actionType: 'DRAG_MOVE', dragSpeed: 1.4, dt: 0.25 });
      evaluateActionInput(s2, { actionType: 'DROP_TREASURE', itemId: `s1_${i}`, worldPos: [-3.2, 0, 1.4], dragSpeed: 1.4 });
    }
    evaluateActionInput(s2, { actionType: 'ADVANCE_STAGE' }); // -> Stage 2
    ['p2_cheek_left', 'p2_cheek_right', 'p2_chin_ribbon'].forEach((pid) => {
      evaluateActionInput(s2, { actionType: 'APPLY_PRANK', slotId: pid, toolType: 'crayon', isTickle: false });
      evaluateActionInput(s2, { actionType: 'ENTER_HIDING_SPOT', spotId: 'h2_slipper', spotCategory: 'safe' });
      evaluateActionInput(s2, { actionType: 'HIDDEN_SNORE_TICK' });
    });
    evaluateActionInput(s2, { actionType: 'ADVANCE_STAGE' }); // -> Stage 3
    evaluateActionInput(s2, { actionType: 'APPLY_PRANK', slotId: 'p3_glasses', toolType: 'crayon', isTickle: false });
    evaluateActionInput(s2, { actionType: 'TRIGGER_HAPPY_WAKE' });

    // Case 3: Feather nose-tickle + pepper-collar hiding spot -> Tickle climax ('ENDING_SNEEZE')
    const s3 = createInitialGameState();
    for (let i = 0; i < 3; i++) {
      evaluateActionInput(s3, { actionType: 'DROP_TREASURE', itemId: `a_${i}`, worldPos: [-3.2, 0, 1.4], dragSpeed: 1.2 });
    }
    evaluateActionInput(s3, { actionType: 'ADVANCE_STAGE' });
    for (let i = 0; i < 3; i++) {
      evaluateActionInput(s3, { actionType: 'DROP_TREASURE', itemId: `b_${i}`, worldPos: [-3.2, 0, 1.4], dragSpeed: 1.2 });
    }
    evaluateActionInput(s3, { actionType: 'ADVANCE_STAGE' });
    evaluateActionInput(s3, { actionType: 'APPLY_PRANK', slotId: 'p3_nose_feather', toolType: 'feather', isTickle: true });
    evaluateActionInput(s3, { actionType: 'APPLY_PRANK', slotId: 'p3_mustache', toolType: 'crayon', isTickle: true });
    evaluateActionInput(s3, { actionType: 'ENTER_HIDING_SPOT', spotId: 'h3_pepper_collar', spotCategory: 'tickle' });

    const passed = (
      s1.terminalState === 'ENDING_ANGRY_CHASE' &&
      s1.structuralSnapshot.giantGiftCheeseVisible === false &&
      s1.structuralSnapshot.cheeseParachuteVisible === false &&
      s1.executableActions.length === 1 &&
      s2.terminalState === 'ENDING_LAUGH_FRIENDS' &&
      s2.structuralSnapshot.handMirrorVisible === true &&
      s2.structuralSnapshot.giantGiftCheeseVisible === true &&
      s3.terminalState === 'ENDING_SNEEZE' &&
      s3.structuralSnapshot.cheeseParachuteVisible === true &&
      s3.structuralSnapshot.verletWindGust === 14.0
    );

    return {
      passed,
      cases: [
        {
          input: { dragSpeed: 9.8, worldPos: [1.4, 0, 0.8], isHidden: false },
          condition: '!state.isHidden && state.sleepTier <= 0',
          terminalStateId: s1.terminalState,
          structuralDelta: s1.structuralSnapshot,
          nextExecutableActions: s1.executableActions
        },
        {
          input: { dragSpeed: 1.4, pranksCount: 4, spotCategory: 'safe', triggerWake: true },
          condition: 'state.sleepTier >= 1 && state.muzumuzuLevel < 3 && state.stage === 3 && (state.pranksCount >= 4 || state.treasuresCount >= 10)',
          terminalStateId: s2.terminalState,
          structuralDelta: s2.structuralSnapshot,
          nextExecutableActions: s2.executableActions
        },
        {
          input: { toolType: 'feather', isTickle: true, spotCategory: 'tickle', muzumuzuCount: 3 },
          condition: 'state.muzumuzuLevel >= 3',
          terminalStateId: s3.terminalState,
          structuralDelta: s3.structuralSnapshot,
          nextExecutableActions: s3.executableActions
        }
      ]
    };
  }

  global.__verifyInteractiveStates = verifyInteractiveStates;
  global.GameModule = {
    createInitialGameState,
    evaluateActionInput,
    verifyInteractiveStates,
    GiantCastleGame
  };

  window.addEventListener('load', () => {
    global.__gameInstance = new GiantCastleGame();
  });
})(window);

/* =========================================================================================
 * 【完了条件1：インタラクティブ状態遷移の検証（3つの具体的入力値と到達状態ID・構造変化の対応関係）】
 *
 * 1) 具体的入力値1（過負荷・隠れず高速ドラッグによる制約違反＝自動補正なし目標不成立状態）:
 *    - 入力値: { actionType: 'DRAG_MOVE' + 'DROP_TREASURE', dragSpeed: 9.8, worldPos: [1.4, 0, 0.8], isHidden: false } × 4回
 *    - 発火条件式: !state.isHidden && state.sleepTier <= 0
 *    - 到達状態ID: 'ENDING_ANGRY_CHASE'（ぷんぷん追いかけっこエンド／目標不成立・破綻状態）
 *    - 発生する構造変化:
 *      ・鼻ちょうちんメッシュが消滅し破裂飛沫が発生 (sleepBubbleVisible: false)
 *      ・プレゼントチーズ・チーズパラシュートはいずれも非表示のまま自動救済なし (giantGiftCheeseVisible: false, cheeseParachuteVisible: false)
 *      ・未回収の宝物・いたずら操作がロックされ (interactablesLocked: true)、巨人の両頬が膨張して5本指の両腕ドタバタ追跡モードへ移行
 *      ・次に実行可能な操作が ['RESET_GAME'] のみに制限される
 *
 * 2) 具体的入力値2（低速丁寧な運搬＋安全な隠れ場所での鼻ちょうちん回復＋いたずら4箇所達成後の起床）:
 *    - 入力値: { dragSpeed: 1.4, worldPos: [-3.2, 0, 1.4], pranksApplied: 4, spotCategory: 'safe', actionType: 'TRIGGER_HAPPY_WAKE' }
 *    - 発火条件式: state.sleepTier >= 1 && state.muzumuzuLevel < 3 && state.stage === 3 && (state.pranksCount >= 4 || state.treasuresCount >= 10)
 *    - 到達状態ID: 'ENDING_LAUGH_FRIENDS'（笑い出して仲良くなるエンド／目標成立状態A）
 *    - 発生する構造変化:
 *      ・巨人の5本指の右手に真鍮の手鏡メッシュが出現し顔の前へ持ち上がる (handMirrorVisible: true)
 *      ・巣穴前に特大プレゼントチーズメッシュが新規出現 (giantGiftCheeseVisible: true)
 *      ・巨人の目が開眼笑顔メッシュに切り替わり、次に実行可能な操作に ['NIBBLE_GIFT_CHEESE', 'RESET_GAME'] が解放される
 *
 * 3) 具体的入力値3（白い羽での鼻先くすぐり＋コショウびん襟元隠れ場所への逃げ込みによるムズムズ最大蓄積）:
 *    - 入力値: { stage: 3, toolType: 'feather', slotId: 'p3_nose_feather', isTickle: true } + { slotId: 'p3_mustache', isTickle: true } + { actionType: 'ENTER_HIDING_SPOT', spotCategory: 'tickle' }
 *    - 発火条件式: state.muzumuzuLevel >= 3
 *    - 到達状態ID: 'ENDING_SNEEZE'（くしゃみで吹っ飛ぶエンド／目標成立状態B）
 *    - 発生する構造変化:
 *      ・ネズミ頭上に穴あきチーズパラシュートメッシュが展開 (cheeseParachuteVisible: true)
 *      ・Verletクロス全体（髭・垂れ幕）に強風ベクトル (verletWindGust: 14.0) が印加され大きく吹き上がる
 *      ・ネズミが放物線飛行軌道で巣穴の宝物の山の頂上へ着地し、次に実行可能な操作が ['BOUNCE_PARACHUTE', 'RESET_GAME'] に切り替わる
 *
 * =========================================================================================
 * 【完了条件2：全主要マテリアルの素材名と使用マップ（map / bumpMap / roughnessMap）対応表（全52素材・1対1完全整合）】
 *
 * | No. | マテリアル名 (material.name) | 対象オブジェクト（用途）                   | material.map                     | material.bumpMap                  | material.roughnessMap              |
 * |-----|------------------------------|--------------------------------------------|----------------------------------|-----------------------------------|------------------------------------|
 * |  1  | castleFloorMat               | 城の石畳床（地面）                         | castleStone_map (1024x1024)      | castleStone_bump (1024x1024)      | castleStone_rough (1024x1024)      |
 * |  2  | castleWallMat                | 城の石積み壁・前景石アーチ柱               | wallBrick_map (512x512)          | wallBrick_bump (512x512)          | wallBrick_rough (512x512)          |
 * |  3  | carvedStoneMat               | ゴシック窓彫刻枠・石窓台・暖炉マントル・石板| castleStone_map (1024x1024)      | castleStone_bump (1024x1024)      | castleStone_rough (1024x1024)      |
 * |  4  | oakFurnitureMat              | 7枚板オーク食卓・カッティングボード・木枠  | oakWood_map (1024x1024)          | oakWood_bump (1024x1024)          | oakWood_rough (1024x1024)          |
 * |  5  | darkTimberMat                | 挽物テーブル脚・端ばめ・ゴシック窓桟・2段棚| oakWood_map (1024x1024)          | oakWood_bump (1024x1024)          | oakWood_rough (1024x1024)          |
 * |  6  | royalTapestryMat             | 城の赤い垂れ幕（Verlet布）・指輪箱内張り   | velvetSatin_map (512x512)        | velvetSatin_bump (512x512)        | velvetSatin_rough (512x512)        |
 * |  7  | windowCurtainMat             | ゴシック窓両脇の群青ベルベットカーテン     | velvetSatin_map (512x512)        | velvetSatin_bump (512x512)        | velvetSatin_rough (512x512)        |
 * |  8  | bedQuiltMat                  | 寝室のキルトマットレス・掛け布団（専用）   | quiltedCloth_map (512x512)       | quiltedCloth_bump (512x512)       | quiltedCloth_rough (512x512)       |
 * |  9  | pillowLinenMat               | 巨人の麻枕・クッション・織り敷物・落下傘紐 | linenWeave_map (512x512)         | linenWeave_bump (512x512)         | linenWeave_rough (512x512)         |
 * | 10  | napkinClothMat               | パンかごの平織りリネン覆い布（Verlet布）   | linenWeave_map (512x512)         | linenWeave_bump (512x512)         | linenWeave_rough (512x512)         |
 * | 11  | bookCoverMat                 | 右壁2段飾り棚の装丁本群                    | linenWeave_map (512x512)         | linenWeave_bump (512x512)         | linenWeave_rough (512x512)         |
 * | 12  | giantSkinMat                 | 巨人の一体造形頭部・首・耳・5本指の両手    | characterSkin_map (512x512)      | characterSkin_bump (512x512)      | characterSkin_rough (512x512)      |
 * | 13  | giantNoseBlushMat            | 巨人の鼻・小鼻（ムズムズ赤み4段階変化）    | characterSkin_map (512x512)      | characterSkin_bump (512x512)      | characterSkin_rough (512x512)      |
 * | 14  | giantCheekBlushMat           | 巨人の両頬赤みキャップ・耳内殻・爪         | characterSkin_map (512x512)      | characterSkin_bump (512x512)      | characterSkin_rough (512x512)      |
 * | 15  | giantBeardMat                | 巨人の白髭（Verletドレープ布）・太眉       | softFurHair_map (512x512)        | softFurHair_bump (512x512)        | softFurHair_rough (512x512)        |
 * | 16  | giantShirtMat                | 巨人の開襟リネン寝間着・ギャザー袖カフス   | linenWeave_map (512x512)         | linenWeave_bump (512x512)         | linenWeave_rough (512x512)         |
 * | 17  | giantWaistcoatMat            | 巨人の緑ベルベットチョッキ・ラペル・お腹   | velvetSatin_map (512x512)        | velvetSatin_bump (512x512)        | velvetSatin_rough (512x512)        |
 * | 18  | giantNightcapMat             | 巨人の平織りリネン・ナイトキャップ         | linenWeave_map (512x512)         | linenWeave_bump (512x512)         | linenWeave_rough (512x512)         |
 * | 19  | sleepBubbleMat               | 巨人の薄膜フレネル鼻ちょうちん（FrontSide）| waterSoap_map (512x512)          | waterSoap_bump (512x512)          | waterSoap_rough (512x512)          |
 * | 20  | mouseFurMat                  | ネズミの洋梨〜鼻先一体ボディ・外耳毛並み   | softFurHair_map (512x512)        | softFurHair_bump (512x512)        | softFurHair_rough (512x512)        |
 * | 21  | mouseBellyMat                | ネズミのお腹の白い毛並み                   | softFurHair_map (512x512)        | softFurHair_bump (512x512)        | softFurHair_rough (512x512)        |
 * | 22  | mousePinkMat                 | ネズミの鼻先・皿型内耳・4本の手足・しっぽ  | characterSkin_map (512x512)      | characterSkin_bump (512x512)      | characterSkin_rough (512x512)      |
 * | 23  | darkEyeMat                   | ネズミの瞳・巨人の開眼瞳                   | waterSoap_map (512x512)          | waterSoap_bump (512x512)          | waterSoap_rough (512x512)          |
 * | 24  | burrowHayMat                 | 巣穴の藁ベッド・64本の黄金藁束             | softFurHair_map (512x512)        | softFurHair_bump (512x512)        | softFurHair_rough (512x512)        |
 * | 25  | agedCheeseMat                | ①エメンタールチーズ断面・欠片・落下傘      | cheeseRindPaste_map (512x512)    | cheeseRindPaste_bump (512x512)    | cheeseRindPaste_rough (512x512)    |
 * | 26  | goudaCheeseMat               | ①熟成ゴーダチーズ本体・チーズ気泡内壁      | cheeseRindPaste_map (512x512)    | cheeseRindPaste_bump (512x512)    | cheeseRindPaste_rough (512x512)    |
 * | 27  | cheeseRindMat                | エメンタールチーズの赤ワックス外皮         | cheeseRindPaste_map (512x512)    | cheeseRindPaste_bump (512x512)    | cheeseRindPaste_rough (512x512)    |
 * | 28  | amberRindMat                 | 熟成ゴーダチーズの深琥珀ワックス外皮       | cheeseRindPaste_map (512x512)    | cheeseRindPaste_bump (512x512)    | cheeseRindPaste_rough (512x512)    |
 * | 29  | sugarCubeMat                 | ②結晶角砂糖クラスタ・ザラメ結晶粒・白目    | crystalSugarCandy_map (512x512)  | crystalSugarCandy_bump (512x512)  | crystalSugarCandy_rough (512x512)  |
 * | 30  | roseSugarMat                 | ②ロゼベリー結晶角砂糖クラスタ              | crystalSugarCandy_map (512x512)  | crystalSugarCandy_bump (512x512)  | crystalSugarCandy_rough (512x512)  |
 * | 31  | honeyBiscuitMat              | ②琥珀ハニービスケット・パンかごの丸パン3個 | crystalSugarCandy_map (512x512)  | crystalSugarCandy_bump (512x512)  | crystalSugarCandy_rough (512x512)  |
 * | 32  | goldTreasureMat              | ③レリーフ金貨・⑤爪留め指輪・⑥5尖塔王冠・鐘 | hammeredMetal_map (512x512)      | hammeredMetal_bump (512x512)      | hammeredMetal_rough (512x512)      |
 * | 33  | silverCutleryMat             | 大皿の銀ティースプーン・チーズナイフ刃     | hammeredMetal_map (512x512)      | hammeredMetal_bump (512x512)      | hammeredMetal_rough (512x512)      |
 * | 34  | strawberryCandyMat           | ④透き通る苺ドロップキャンディ本体          | crystalSugarCandy_map (512x512)  | crystalSugarCandy_bump (512x512)  | crystalSugarCandy_rough (512x512)  |
 * | 35  | raspberryCandyMat            | ④フランボワーズピンクキャンディ本体        | crystalSugarCandy_map (512x512)  | crystalSugarCandy_bump (512x512)  | crystalSugarCandy_rough (512x512)  |
 * | 36  | milkSwirlMat                 | ④キャンディに巻かれた白いミルク渦巻き帯    | porcelainGlaze_map (512x512)     | porcelainGlaze_bump (512x512)     | porcelainGlaze_rough (512x512)     |
 * | 37  | candyCellophaneMat           | ④キャンディ両端の半透明ひだ付きセロファン  | crystalSugarCandy_map (512x512)  | crystalSugarCandy_bump (512x512)  | crystalSugarCandy_rough (512x512)  |
 * | 38  | rubyGemMat                   | 指輪と5尖塔ミニ王冠の赤い宝石              | waterSoap_map (512x512)          | waterSoap_bump (512x512)          | waterSoap_rough (512x512)          |
 * | 39  | charcoalDoodleMat            | 木炭クレヨン・ほっぺ渦・口髭・丸眼鏡・芯   | charcoalWax_map (512x512)        | charcoalWax_bump (512x512)        | charcoalWax_rough (512x512)        |
 * | 40  | candleWaxMat                 | 真鍮燭台の蜜蝋キャンドル柱と溶けた蝋垂れ   | charcoalWax_map (512x512)        | charcoalWax_bump (512x512)        | charcoalWax_rough (512x512)        |
 * | 41  | ribbonClothMat               | 光沢サテンリボン飾り・キャンディ結び紐     | velvetSatin_map (512x512)        | velvetSatin_bump (512x512)        | velvetSatin_rough (512x512)        |
 * | 42  | whiteFeatherMat              | 白い羽・ネズミの6本ヒゲ・ナイトキャップ縁  | softFurHair_map (512x512)        | softFurHair_bump (512x512)        | softFurHair_rough (512x512)        |
 * | 43  | paperCrownMat                | いたずら用折り紙ミニ王冠・クレヨン巻紙     | velvetSatin_map (512x512)        | velvetSatin_bump (512x512)        | velvetSatin_rough (512x512)        |
 * | 44  | ceramicGlazeMat              | 磁器大皿・花弁縁ミニ小皿・ティーカップ・壺 | porcelainGlaze_map (512x512)     | porcelainGlaze_bump (512x512)     | porcelainGlaze_rough (512x512)     |
 * | 45  | teaLiquidMat                 | ティーカップの中の琥珀色の紅茶水面         | waterSoap_map (512x512)          | waterSoap_bump (512x512)          | waterSoap_rough (512x512)          |
 * | 46  | slipperPlushMat              | 寝室の起毛スリッパ・くすぐり敷物           | velvetSatin_map (512x512)        | velvetSatin_bump (512x512)        | velvetSatin_rough (512x512)        |
 * | 47  | leatherPouchMat              | 金貨がこぼれ出る巾着革袋                   | velvetSatin_map (512x512)        | velvetSatin_bump (512x512)        | velvetSatin_rough (512x512)        |
 * | 48  | waxPaperMat                  | キャンディの下のクシャッとしたワックス敷紙 | linenWeave_map (512x512)         | linenWeave_bump (512x512)         | linenWeave_rough (512x512)         |
 * | 49  | pepperGlassMat               | コショウびん・飾り棚のエメラルドガラス瓶   | waterSoap_map (512x512)          | waterSoap_bump (512x512)          | waterSoap_rough (512x512)          |
 * | 50  | brassAccentMat               | 真鍮燭台・小皿・チョッキボタン・手鏡枠・竿 | hammeredMetal_map (512x512)      | hammeredMetal_bump (512x512)      | hammeredMetal_rough (512x512)      |
 * | 51  | copperPotMat                 | 暖炉の銅ケトル・前景シルエットの銅レードル | hammeredMetal_map (512x512)      | hammeredMetal_bump (512x512)      | hammeredMetal_rough (512x512)      |
 * | 52  | mirrorGlassMat               | エンディング手鏡の反射鏡面                 | waterSoap_map (512x512)          | waterSoap_bump (512x512)          | waterSoap_rough (512x512)          |
 *
 * （※補助エフェクト：窓外の夜空バックドロップ・月と月暈・星粒・夜雲・月光斜光シャフト・燭台2層炎・接地部2段接触影AOデカール・近接時蛍粒ガイドのみ非物理FX用 MeshBasicMaterial を使用）
 * ========================================================================================= */
