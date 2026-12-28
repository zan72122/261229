/**
 * Deterministic Game State, 3-Stage Definitions, Input Conditional Evaluation,
 * and 3-Step Cross-Entity Propagation Engine.
 *
 * Exact Numerical Quantities (from Core Spec):
 * - Stage 1: Hilltop Small Castle & 8-House Plaza Town (maxOrnaments: 8, shopCount: 8, stalls: 4, citizens: 8)
 * - Stage 2: Bridge & Canal Castle & 12-House Market Town (maxOrnaments: 12, shopCount: 12, stalls: 6, citizens: 12)
 * - Stage 3: Grand Walled Palace & 16-House Citadel Town (maxOrnaments: 16, shopCount: 16, stalls: 8, citizens: 16)
 * - Tiara Crown unlock threshold: ornamentsAdded >= 3 (while litShopCount > 0)
 */
(function (global) {
  'use strict';

  var STAGES = [
    {
      id: 0,
      key: 'stage_1_plaza',
      maxOrnaments: 8,
      shopCount: 8,
      stallCount: 4,
      citizenCount: 8,
      hasCanalBridge: false,
      hasOuterCurtainWall: false,
      tiaraUnlockCount: 3
    },
    {
      id: 1,
      key: 'stage_2_canal',
      maxOrnaments: 12,
      shopCount: 12,
      stallCount: 6,
      citizenCount: 12,
      hasCanalBridge: true,
      hasOuterCurtainWall: false,
      tiaraUnlockCount: 3
    },
    {
      id: 2,
      key: 'stage_3_citadel',
      maxOrnaments: 16,
      shopCount: 16,
      stallCount: 8,
      citizenCount: 16,
      hasCanalBridge: true,
      hasOuterCurtainWall: true,
      tiaraUnlockCount: 3
    }
  ];

  var ORNAMENT_CATEGORIES = [
    'gem_window',
    'spire_tower',
    'rose_fountain',
    'ribbon_banner'
  ];

  var SNAP_RADIUS = 2.35;

  function createInitialState(stageIndex) {
    var idx = typeof stageIndex === 'number' && STAGES[stageIndex] ? stageIndex : 0;
    var cfg = STAGES[idx];

    var slots = [];
    for (var s = 0; s < cfg.maxOrnaments; s++) {
      var tier = s < Math.ceil(cfg.maxOrnaments * 0.5) ? 0 : (s < Math.ceil(cfg.maxOrnaments * 0.8) ? 1 : 2);
      slots.push({
        slotId: s,
        tier: tier,
        unlocked: tier === 0,
        occupied: false,
        ornamentCategory: null,
        placedStep: -1
      });
    }

    var houses = [];
    for (var h = 0; h < cfg.shopCount; h++) {
      houses.push({
        houseId: h,
        isLit: true,
        roofTiltRad: 0,
        signTiltRad: 0,
        smokeActive: true,
        flowersBlooming: true,
        extinguishedAtStep: -1,
        causeCategory: null
      });
    }

    var stalls = [];
    for (var m = 0; m < cfg.stallCount; m++) {
      stalls.push({
        stallId: m,
        hasCanopy: true,
        frameTiltRad: 0
      });
    }

    var citizens = [];
    for (var c = 0; c < cfg.citizenCount; c++) {
      citizens.push({
        citizenId: c,
        homeHouseId: c % cfg.shopCount,
        status: 'STROLLING', // 'STROLLING' | 'DEPARTING_GATE' | 'GONE'
        exitProgress: 0
      });
    }

    return {
      stageIndex: idx,
      stageKey: cfg.key,
      maxOrnaments: cfg.maxOrnaments,
      shopCount: cfg.shopCount,
      stallCount: cfg.stallCount,
      tiaraUnlockCount: cfg.tiaraUnlockCount,

      // Entity A: Castle progressive state
      ornamentsAdded: 0,
      castleDetailLevel: 0,
      unlockedCastleTier: 0,
      castleEnvReflectivity: 0.48,
      castleInstancedCounts: {
        goldPearls: 0,
        crystalStuds: 0,
        climbingRoses: 0,
        sparkleMotes: 6
      },
      categoryCounts: {
        gem_window: 0,
        spire_tower: 0,
        rose_fountain: 0,
        ribbon_banner: 0
      },
      resourceDemand: {
        light: 0,
        structure: 0,
        water: 0,
        cloth: 0
      },
      tiaraMounted: false,
      slots: slots,
      placedHistory: [],

      // Entity B: Town progressive depletion state (opposite direction, leaving traces)
      townDetailLevel: cfg.shopCount,
      litShopCount: cfg.shopCount,
      tiltedRoofCount: 0,
      waterLevelRatio: 1.0,
      bloomingPotRatio: 1.0,
      activeCanopyCount: cfg.stallCount,
      townEnvReflectivity: 0.95,
      suppliedResource: {
        light: 0,
        structure: 0,
        water: 0,
        cloth: 0
      },
      houses: houses,
      stalls: stalls,

      // Entity C: Citizens, Tray availability & Terminal Outcome Phase
      activeCitizenCount: cfg.citizenCount,
      citizens: citizens,
      tiaraTrayState: 'LOCKED', // 'LOCKED' | 'AVAILABLE' | 'MOUNTED' | 'WITHDRAWN_OVERLOAD'
      harmonyLanternsVisible: false,
      phase: 'PLAYING', // 'PLAYING' | 'TERMINAL_HARMONY' | 'TERMINAL_SKEWED' | 'TERMINAL_BLACKOUT_FAILURE'
      goalSucceeded: null,
      overloadedCollapse: false,
      autoCorrected: false,
      canAddOrnament: true,
      canPlaceTiara: false,
      canAdvanceStage: false,
      lastActionResult: 'INIT'
    };
  }

  /**
   * 3-Step Cross-Entity State Propagation:
   * Step 1 (Entity A: CastleStructure) -> updates castleDetailLevel, tier unlocks & resourceDemand
   * Step 2 (Entity B: TownDistrict)    -> detects resourceDemand > suppliedResource, extinguishes next shop light,
   *                                       tilts roofs cumulatively, drains water/canopies while preserving frames
   * Step 3 (Entity C: Citizens & Tray) -> transitions bound citizens to DEPARTING_GATE/GONE, updates tiaraTrayState,
   *                                       and triggers TERMINAL_BLACKOUT_FAILURE if litShopCount reaches 0
   */
  function propagateCrossEntityState(state, triggerCategory) {
    // --- STEP 1: Entity A (Castle) architectural & detail progression ---
    var lvl = state.castleDetailLevel;
    var ratio = lvl / state.maxOrnaments;
    state.castleEnvReflectivity = Number((0.48 + ratio * 1.62).toFixed(3));
    state.castleInstancedCounts.goldPearls = lvl * 14;
    state.castleInstancedCounts.crystalStuds = lvl * 18;
    state.castleInstancedCounts.climbingRoses = lvl * 16;
    state.castleInstancedCounts.sparkleMotes = 6 + lvl * 12;

    var newTier = ratio >= 0.62 ? 2 : (ratio >= 0.30 ? 1 : 0);
    if (newTier > state.unlockedCastleTier) {
      state.unlockedCastleTier = newTier;
      for (var s = 0; s < state.slots.length; s++) {
        if (state.slots[s].tier <= state.unlockedCastleTier) {
          state.slots[s].unlocked = true;
        }
      }
    }

    // --- STEP 2: Entity B (Town) checks Castle resourceDemand vs suppliedResource ---
    var totalDemand =
      state.resourceDemand.light +
      state.resourceDemand.structure +
      state.resourceDemand.water +
      state.resourceDemand.cloth;
    var totalSupplied =
      state.suppliedResource.light +
      state.suppliedResource.structure +
      state.suppliedResource.water +
      state.suppliedResource.cloth;

    while (totalSupplied < totalDemand && state.litShopCount > 0) {
      // Deterministic priority order interleaved from plaza front outward so viewer sees change clearly
      var targetHouse = null;
      for (var h = 0; h < state.houses.length; h++) {
        if (state.houses[h].isLit) {
          targetHouse = state.houses[h];
          break;
        }
      }
      if (!targetHouse) break;

      // Older already-extinguished houses settle slightly deeper (cumulative trace!)
      for (var prev = 0; prev < state.houses.length; prev++) {
        var ph = state.houses[prev];
        if (!ph.isLit) {
          ph.roofTiltRad = Math.min(0.34, Number((ph.roofTiltRad + 0.016).toFixed(4)));
          ph.signTiltRad = Math.min(0.48, Number((ph.signTiltRad + 0.022).toFixed(4)));
        }
      }

      // Extinguish this house's light & apply category-accentuated structural bill
      targetHouse.isLit = false;
      targetHouse.smokeActive = false;
      targetHouse.extinguishedAtStep = state.ornamentsAdded;
      targetHouse.causeCategory = triggerCategory;

      var baseRoofTilt = triggerCategory === 'spire_tower' ? 0.23 : 0.15;
      var baseSignTilt = triggerCategory === 'spire_tower' ? 0.32 : 0.21;
      var signDir = (targetHouse.houseId % 2 === 0) ? 1 : -1;
      targetHouse.roofTiltRad = Number((baseRoofTilt * signDir).toFixed(4));
      targetHouse.signTiltRad = Number((baseSignTilt * -signDir).toFixed(4));

      if (triggerCategory === 'rose_fountain' || state.ornamentsAdded % 2 === 0) {
        targetHouse.flowersBlooming = false;
      }

      state.litShopCount -= 1;
      state.townDetailLevel = state.litShopCount;
      state.tiltedRoofCount += 1;

      if (triggerCategory === 'gem_window') state.suppliedResource.light += 1;
      else if (triggerCategory === 'spire_tower') state.suppliedResource.structure += 1;
      else if (triggerCategory === 'rose_fountain') state.suppliedResource.water += 1;
      else state.suppliedResource.cloth += 1;

      totalSupplied += 1;
    }

    // Update town-wide water, floral & market canopy traces (bare frames & dry stone basins remain!)
    var townAliveRatio = state.litShopCount / state.shopCount;
    var waterPenalty = state.categoryCounts.rose_fountain * (0.45 / Math.max(2, state.shopCount * 0.25));
    state.waterLevelRatio = Number(Math.max(0.04, Math.min(1.0, townAliveRatio * 0.85 + 0.15 - waterPenalty)).toFixed(3));
    if (state.litShopCount === 0) {
      state.waterLevelRatio = 0.0;
    }
    state.bloomingPotRatio = Number(townAliveRatio.toFixed(3));
    state.townEnvReflectivity = Number((0.12 + townAliveRatio * 0.83).toFixed(3));

    var targetCanopies = Math.round(townAliveRatio * state.stallCount);
    if (triggerCategory === 'ribbon_banner' && targetCanopies === state.activeCanopyCount && state.activeCanopyCount > 0) {
      targetCanopies = Math.max(0, state.activeCanopyCount - 1);
    }
    for (var st = 0; st < state.stalls.length; st++) {
      var keepCanopy = st < targetCanopies;
      state.stalls[st].hasCanopy = keepCanopy;
      if (!keepCanopy) {
        state.stalls[st].frameTiltRad = ((st % 2 === 0) ? 1 : -1) * 0.11;
      }
    }
    state.activeCanopyCount = targetCanopies;

    // --- STEP 3: Entity C (Citizens & Velvet Tray & Terminal Overload Evaluation) ---
    var activeCount = 0;
    for (var c = 0; c < state.citizens.length; c++) {
      var cit = state.citizens[c];
      var home = state.houses[cit.homeHouseId];
      if (!home.isLit) {
        if (cit.status === 'STROLLING') {
          cit.status = 'DEPARTING_GATE';
          cit.exitProgress = 0.02;
        }
      } else {
        activeCount += 1;
      }
    }
    state.activeCitizenCount = activeCount;

    // Evaluate overloaded collapse (all lights extinguished -> un-autocorrected failure terminal state)
    if (state.litShopCount === 0 && state.ornamentsAdded >= state.maxOrnaments) {
      state.tiaraTrayState = 'WITHDRAWN_OVERLOAD';
      state.phase = 'TERMINAL_BLACKOUT_FAILURE';
      state.goalSucceeded = false;
      state.overloadedCollapse = true;
      state.autoCorrected = false;
      state.harmonyLanternsVisible = false;
      state.canAddOrnament = false;
      state.canPlaceTiara = false;
      state.canAdvanceStage = false;
    } else if (state.ornamentsAdded >= state.tiaraUnlockCount && state.litShopCount > 0 && !state.tiaraMounted) {
      state.tiaraTrayState = 'AVAILABLE';
      state.canPlaceTiara = true;
    }
  }

  /**
   * Evaluates concrete input parameters:
   * @param {Object} state
   * @param {Object} input - { categoryId, slotId, dropDistance, pointerNDC }
   */
  function applyUserInput(state, input) {
    if (!input || typeof input !== 'object') {
      return { accepted: false, reason: 'INVALID_INPUT', phase: state.phase };
    }

    if (state.phase !== 'PLAYING') {
      return { accepted: false, reason: 'TERMINAL_LOCKED', phase: state.phase };
    }

    var dropDist = typeof input.dropDistance === 'number' ? input.dropDistance : 0;

    // Spatial threshold check: drag release outside SNAP_RADIUS is a genuine miss (no state advance)
    if (dropDist > SNAP_RADIUS) {
      state.lastActionResult = 'MISSED_DROP_OUT_OF_RANGE';
      return {
        accepted: false,
        reason: 'DROP_DISTANCE_EXCEEDED',
        dropDistance: dropDist,
        phase: state.phase
      };
    }

    // Branch A: Finishing Tiara Crown placement -> evaluates town survival ratio into distinct terminal states
    if (input.categoryId === 'tiara_crown') {
      if (state.tiaraTrayState !== 'AVAILABLE' || state.ornamentsAdded < state.tiaraUnlockCount || state.litShopCount <= 0) {
        state.lastActionResult = 'TIARA_NOT_AVAILABLE';
        return { accepted: false, reason: 'TIARA_LOCKED', phase: state.phase };
      }

      state.tiaraMounted = true;
      state.tiaraTrayState = 'MOUNTED';
      state.canAddOrnament = false;
      state.canPlaceTiara = false;

      var aliveRatio = state.litShopCount / state.shopCount;
      if (aliveRatio >= 0.5) {
        // Exclusive Terminal State 1: Goal Succeeded — Modest Harmony
        state.phase = 'TERMINAL_HARMONY';
        state.goalSucceeded = true;
        state.harmonyLanternsVisible = true;
        state.canAdvanceStage = true;
        state.lastActionResult = 'CROWNED_HARMONY';
      } else {
        // Exclusive Terminal State 2: Skewed Prosperity (Half-darkened town under towering castle)
        state.phase = 'TERMINAL_SKEWED';
        state.goalSucceeded = true;
        state.harmonyLanternsVisible = false;
        state.canAdvanceStage = true;
        state.lastActionResult = 'CROWNED_SKEWED';
      }

      return {
        accepted: true,
        categoryId: 'tiara_crown',
        aliveRatio: aliveRatio,
        phase: state.phase
      };
    }

    // Branch B: Regular cute ornament placement
    if (ORNAMENT_CATEGORIES.indexOf(input.categoryId) === -1) {
      return { accepted: false, reason: 'UNKNOWN_CATEGORY', phase: state.phase };
    }
    if (!state.canAddOrnament || state.ornamentsAdded >= state.maxOrnaments) {
      return { accepted: false, reason: 'NO_SLOTS_LEFT', phase: state.phase };
    }

    // Resolve target castle slot (explicit unlocked unoccupied slotId, or nearest unlocked unoccupied slot)
    var chosenSlot = null;
    if (typeof input.slotId === 'number' && state.slots[input.slotId]) {
      var candidate = state.slots[input.slotId];
      if (candidate.unlocked && !candidate.occupied) {
        chosenSlot = candidate;
      }
    }
    if (!chosenSlot) {
      for (var i = 0; i < state.slots.length; i++) {
        if (state.slots[i].unlocked && !state.slots[i].occupied) {
          chosenSlot = state.slots[i];
          break;
        }
      }
    }
    if (!chosenSlot) {
      return { accepted: false, reason: 'NO_UNLOCKED_SLOT', phase: state.phase };
    }

    // Mutate Entity A (Castle)
    chosenSlot.occupied = true;
    chosenSlot.ornamentCategory = input.categoryId;
    chosenSlot.placedStep = state.ornamentsAdded + 1;

    state.ornamentsAdded += 1;
    state.castleDetailLevel += 1;
    state.categoryCounts[input.categoryId] += 1;

    if (input.categoryId === 'gem_window') state.resourceDemand.light += 1;
    else if (input.categoryId === 'spire_tower') state.resourceDemand.structure += 1;
    else if (input.categoryId === 'rose_fountain') state.resourceDemand.water += 1;
    else if (input.categoryId === 'ribbon_banner') state.resourceDemand.cloth += 1;

    state.placedHistory.push({
      step: state.ornamentsAdded,
      slotId: chosenSlot.slotId,
      categoryId: input.categoryId
    });

    // Run 3-step cross-entity causal propagation (Castle -> Town -> Citizens/Tray/Terminal)
    propagateCrossEntityState(state, input.categoryId);
    state.lastActionResult = 'PLACED_' + input.categoryId.toUpperCase();

    return {
      accepted: true,
      slotId: chosenSlot.slotId,
      categoryId: input.categoryId,
      castleDetailLevel: state.castleDetailLevel,
      townDetailLevel: state.townDetailLevel,
      litShopCount: state.litShopCount,
      phase: state.phase
    };
  }

  /**
   * Automated Verification Assertion Suite (Rule 4 of Interactive Completion Criteria):
   * Substitutes 3 concrete input sequences + 1 out-of-range spatial coordinate input
   * into the state engine and verifies 3 distinct mutually exclusive terminal state IDs
   * and their structural differences.
   */
  function verifyInteractiveStates() {
    // Spatial miss check (proves input dropDistance variable is evaluated)
    var sMiss = createInitialState(0);
    var missRes = applyUserInput(sMiss, { categoryId: 'gem_window', slotId: 0, dropDistance: 4.8 });
    if (missRes.accepted !== false || sMiss.ornamentsAdded !== 0) {
      throw new Error('Spatial dropDistance threshold check failed');
    }

    // Case 1: Low-range ornament input (3 items) + tiara_crown -> TERMINAL_HARMONY
    var s1 = createInitialState(0); // Stage 1: maxOrnaments = 8, shopCount = 8
    applyUserInput(s1, { categoryId: 'gem_window', slotId: 0, dropDistance: 0.25 });
    applyUserInput(s1, { categoryId: 'spire_tower', slotId: 1, dropDistance: 0.30 });
    applyUserInput(s1, { categoryId: 'rose_fountain', slotId: 2, dropDistance: 0.20 });
    applyUserInput(s1, { categoryId: 'tiara_crown', slotId: -1, dropDistance: 0.15 });

    // Case 2: Mid-high ornament input (6 items) + tiara_crown -> TERMINAL_SKEWED
    var s2 = createInitialState(0);
    for (var i = 0; i < 6; i++) {
      applyUserInput(s2, {
        categoryId: ORNAMENT_CATEGORIES[i % 4],
        slotId: i,
        dropDistance: 0.35
      });
    }
    applyUserInput(s2, { categoryId: 'tiara_crown', slotId: -1, dropDistance: 0.20 });

    // Case 3: Maximum ornament input (all 8 items, greedy full adornment) -> TERMINAL_BLACKOUT_FAILURE
    var s3 = createInitialState(0);
    for (var k = 0; k < 8; k++) {
      applyUserInput(s3, {
        categoryId: ORNAMENT_CATEGORIES[k % 4],
        slotId: k,
        dropDistance: 0.40
      });
    }

    var passed =
      s1.phase === 'TERMINAL_HARMONY' &&
      s1.goalSucceeded === true &&
      s1.harmonyLanternsVisible === true &&
      s1.litShopCount === 5 &&
      s2.phase === 'TERMINAL_SKEWED' &&
      s2.goalSucceeded === true &&
      s2.harmonyLanternsVisible === false &&
      s2.litShopCount === 2 &&
      s3.phase === 'TERMINAL_BLACKOUT_FAILURE' &&
      s3.goalSucceeded === false &&
      s3.overloadedCollapse === true &&
      s3.autoCorrected === false &&
      s3.litShopCount === 0 &&
      s3.tiaraMounted === false &&
      s3.tiaraTrayState === 'WITHDRAWN_OVERLOAD' &&
      s3.canAdvanceStage === false;

    if (!passed) {
      throw new Error('Interactive terminal state verification failed');
    }

    return {
      passed: true,
      cases: [
        {
          inputSummary: '3 ornaments (dropDistance<=0.30) + tiara_crown (ornamentsAdded=3, litShopCount=5/8 >= 0.5)',
          conditionFired: "categoryId === 'tiara_crown' && ornamentsAdded >= 3 && (litShopCount / shopCount) >= 0.5",
          terminalStateId: s1.phase,
          structuralChanges: {
            tiaraMounted: s1.tiaraMounted,
            harmonyLanternsVisible: s1.harmonyLanternsVisible,
            litShopCount: s1.litShopCount,
            activeCitizenCount: s1.activeCitizenCount,
            canAdvanceStage: s1.canAdvanceStage
          }
        },
        {
          inputSummary: '6 ornaments (dropDistance=0.35) + tiara_crown (ornamentsAdded=6, litShopCount=2/8 < 0.5)',
          conditionFired: "categoryId === 'tiara_crown' && (litShopCount / shopCount) > 0 && (litShopCount / shopCount) < 0.5",
          terminalStateId: s2.phase,
          structuralChanges: {
            tiaraMounted: s2.tiaraMounted,
            harmonyLanternsVisible: s2.harmonyLanternsVisible,
            litShopCount: s2.litShopCount,
            tiltedRoofCount: s2.tiltedRoofCount,
            activeCitizenCount: s2.activeCitizenCount,
            canAdvanceStage: s2.canAdvanceStage
          }
        },
        {
          inputSummary: '8 ornaments (dropDistance=0.40, no tiara stop; ornamentsAdded=8===maxOrnaments, litShopCount=0)',
          conditionFired: 'litShopCount === 0 && ornamentsAdded >= maxOrnaments',
          terminalStateId: s3.phase,
          structuralChanges: {
            tiaraMounted: s3.tiaraMounted,
            tiaraTrayState: s3.tiaraTrayState,
            harmonyLanternsVisible: s3.harmonyLanternsVisible,
            litShopCount: s3.litShopCount,
            waterLevelRatio: s3.waterLevelRatio,
            activeCitizenCount: s3.activeCitizenCount,
            overloadedCollapse: s3.overloadedCollapse,
            autoCorrected: s3.autoCorrected,
            canAdvanceStage: s3.canAdvanceStage
          }
        }
      ]
    };
  }

  var api = {
    STAGES: STAGES,
    ORNAMENT_CATEGORIES: ORNAMENT_CATEGORIES,
    SNAP_RADIUS: SNAP_RADIUS,
    createInitialState: createInitialState,
    applyUserInput: applyUserInput,
    verifyInteractiveStates: verifyInteractiveStates
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  global.GameState = api;
})(typeof window !== 'undefined' ? window : globalThis);
