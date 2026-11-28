'use strict';

// Pardon Run - deterministic screenshot scenes.
// Opening the game with ?shot=start|play|hide|end|escaped (and an optional
// &seed=) freezes the game on one representative scene instead of playing:
//   start   - the title screen
//   play    - mid-run, farmer lunging, SPOTTED! on screen
//   hide    - turkey crouched in tall corn while the farmer searches
//   end     - the caught screen
//   escaped - the pardoned screen
// shots.json at the entry root lists the four captures the entry ships.

PR.shots = {};

PR.shots.read = function readShots() {
  const params = new URLSearchParams(window.location.search);
  const name = params.get('shot');
  if (!name) return null;
  const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;
  return { name, seed };
};

PR.shots.applyScene = function applyScene(S, name, seed) {
  const cfg = PR.config;
  PR.world.reset(seed);
  PR.turkey.reset();
  PR.farmer.reset();
  S.score = 0;
  S.popups = [];
  S.banner = null;
  S.shakeT = 0;

  if (name === 'play') {
    const turkey = PR.turkey;
    turkey.worldX = 320 * cfg.pxPerMeter;
    PR.world.ensureAhead(turkey.worldX + 1500);
    // A fence just ahead and an oven beyond it, corn arcing over the fence.
    PR.world.obstacles.push({
      kind: 'fence', x: turkey.worldX + 330, w: 46, phase: 0,
      counted: false, hitDone: false, minClearance: Infinity,
    });
    PR.world.obstacles.push({
      kind: 'oven', x: turkey.worldX + 760, w: 88, phase: 0,
      counted: false, hitDone: false, minClearance: Infinity,
    });
    PR.world.pickups.push({ x: turkey.worldX + 300, y: cfg.groundY - 168, taken: false, bobPhase: 0 });
    PR.world.pickups.push({ x: turkey.worldX + 352, y: cfg.groundY - 186, taken: false, bobPhase: 0.7 });
    PR.world.pickups.push({ x: turkey.worldX + 404, y: cfg.groundY - 168, taken: false, bobPhase: 1.4 });
    // The farmer is right behind, mid-telegraph, meter full: SPOTTED!
    PR.farmer.gapPx = 132;
    PR.farmer.alert = 96;
    PR.farmer.state = 'lungeTelegraph';
    PR.farmer.stateT = 0.2;
    S.score = 395;
    S.banner = { text: 'SPOTTED!', color: '#ff5a3c', bornAt: S.time - 0.25, life: 99 };
    S.mode = 'playing';
  } else if (name === 'hide') {
    const turkey = PR.turkey;
    turkey.worldX = 700 * cfg.pxPerMeter;
    PR.world.ensureAhead(turkey.worldX + 1500);
    // A wide corn patch wrapped around the turkey, who is ducking inside it.
    PR.world.cornPatches.push({ x: turkey.worldX - 80, w: 330 });
    turkey.ducking = true;
    turkey.hidden = true;
    // The farmer has lost the trail: searching, meter draining.
    PR.farmer.gapPx = 305;
    PR.farmer.alert = 35;
    PR.farmer.state = 'search';
    PR.farmer.lookPhase = 1.3;
    S.score = 745;
    S.mode = 'playing';
  } else if (name === 'end') {
    const turkey = PR.turkey;
    turkey.worldX = 843 * cfg.pxPerMeter;
    PR.world.ensureAhead(turkey.worldX + 1200);
    PR.farmer.gapPx = 34;
    PR.farmer.state = 'chase';
    PR.farmer.alert = 88;
    S.score = 918;
    S.caughtAtMeters = 843;
    S.mode = 'caught';
  } else if (name === 'escaped') {
    const turkey = PR.turkey;
    turkey.worldX = PR.world.gateX + 30;
    PR.world.ensureAhead(turkey.worldX + 400);
    PR.farmer.gapPx = 520;
    PR.farmer.state = 'tired';
    PR.farmer.alert = 12;
    S.score = 2140;
    S.mode = 'escaped';
  } else {
    // 'start' and anything else: the title over the farmyard.
    PR.world.ensureAhead(1600);
    S.mode = 'title';
  }
  S.distanceMeters = PR.turkey.worldX / cfg.pxPerMeter;
};
