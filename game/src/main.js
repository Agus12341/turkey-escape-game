'use strict';

// Pardon Run - the game loop and screen flow.
// Modes: title -> playing <-> paused -> caught | escaped -> (restart) playing.
// Owns the score, the popups, the stage banners and the screen shake, and
// wires input, the turkey, the farmer, the world, rendering and sound.

const pardonCanvas = document.getElementById('game');
const pardonCtx = pardonCanvas.getContext('2d');

const S = {
  mode: 'title',
  time: 0,
  score: 0,
  distanceMeters: 0,
  caughtAtMeters: 0,
  popups: [],
  banner: null,
  shakeT: 0,
  runSeed: (Date.now() % 2147483647) || 1,
  lastStageIndex: 0,
};

PR.input.init(pardonCanvas);

function nextRunSeed() {
  S.runSeed = (S.runSeed * 1103515245 + 12345) % 2147483647;
  return S.runSeed;
}

function resetRun(seed) {
  PR.world.reset(seed);
  PR.turkey.reset();
  PR.farmer.reset();
  PR.world.ensureAhead(1600);
  S.score = 0;
  S.distanceMeters = 0;
  S.caughtAtMeters = 0;
  S.popups = [];
  S.banner = null;
  S.shakeT = 0;
  S.lastStageIndex = 0;
}

function startRun() {
  PR.audio.ensure();
  resetRun(nextRunSeed());
  S.mode = 'playing';
  PR.audio.gobble();
  addBanner('RUN, TURKEY, RUN!', '#ffd94d', 1.3);
}

function addPopup(text, x, y, options = {}) {
  S.popups.push({
    text,
    x,
    y,
    color: options.color || '#ffe9b0',
    size: options.size || 24,
    life: options.life || 1.1,
    bornAt: S.time,
  });
}

function addBanner(text, color, life = 1.5) {
  S.banner = { text, color, bornAt: S.time, life };
}

function doCaught() {
  S.mode = 'caught';
  S.caughtAtMeters = S.distanceMeters;
  S.shakeT = 0.45;
  PR.audio.hitThud();
  PR.audio.caughtSting();
}

function doEscaped() {
  S.mode = 'escaped';
  S.score += PR.config.pardonBonusScore;
  PR.audio.escapeFanfare();
}

function updatePlaying(dt) {
  const cfg = PR.config;
  const turkey = PR.turkey;
  const previousMeters = S.distanceMeters;

  const turkeyEvents = [];
  turkey.update(dt, PR.input, turkeyEvents);
  for (const event of turkeyEvents) {
    if (event.type === 'jump') PR.audio.jumpBlip();
  }

  PR.world.ensureAhead(turkey.worldX + 1700);
  PR.world.prune(turkey.worldX - 1000);

  // Obstacles: hits cost a life and let the farmer gain; clean passes that
  // were close pay the near-miss bonus.
  for (const event of turkey.checkObstacles(S.time)) {
    if (event.type === 'hit') {
      const dead = turkey.takeHit();
      PR.audio.hitThud();
      S.shakeT = 0.4;
      PR.farmer.onTurkeyStumble();
      addPopup('OUCH!', cfg.turkeyScreenX + 10, turkey.feetY() - 120, { color: '#ff8a70', size: 26 });
      if (dead) {
        doCaught();
        return;
      }
    } else if (event.type === 'nearMiss') {
      S.score += cfg.nearMissScore;
      addPopup(`CLOSE! +${cfg.nearMissScore}`, cfg.turkeyScreenX + 16, turkey.feetY() - 128, {
        color: '#b7e39a',
        size: 25,
      });
    }
  }

  const cornTaken = turkey.checkPickups();
  if (cornTaken > 0) {
    S.score += cfg.cornScore * cornTaken;
    PR.audio.cornChime();
    addPopup(`+${cfg.cornScore * cornTaken}`, cfg.turkeyScreenX + 14, turkey.feetY() - 150, {
      color: '#ffd94d',
      size: 23,
    });
  }

  const stage = PR.stageAt(turkey.worldX / cfg.pxPerMeter);
  const farmerSituation = {
    turkeyHidden: turkey.hidden,
    stage,
    turkeySpeedFactor: turkey.speedFactor,
    turkeyLiftPx: turkey.liftPx,
  };
  for (const event of PR.farmer.update(dt, farmerSituation)) {
    if (event.type === 'spotted') {
      addBanner('SPOTTED!', '#ff5a3c', 1.2);
      PR.audio.spottedAlarm();
    } else if (event.type === 'caught') {
      doCaught();
      return;
    }
  }

  S.distanceMeters = turkey.worldX / cfg.pxPerMeter;
  S.score += S.distanceMeters - previousMeters; // a point a metre

  const stageIndex = PR.stages.indexOf(stage);
  if (stageIndex > S.lastStageIndex) {
    S.lastStageIndex = stageIndex;
    addBanner(stage.name.toUpperCase(), '#ffd94d', 1.6);
  }

  if (S.distanceMeters >= cfg.pardonGateMeters) {
    doEscaped();
  }
}

function handleScreenInput() {
  if (PR.input.wasPressed('KeyM')) PR.audio.toggleMute();
  if (PR.input.lastInteractionAt > 0) PR.audio.ensure();

  if (S.mode === 'title' || S.mode === 'caught' || S.mode === 'escaped') {
    if (PR.input.startPressed()) startRun();
  } else if (S.mode === 'playing') {
    if (PR.input.wasPressed('KeyP')) S.mode = 'paused';
  } else if (S.mode === 'paused') {
    if (PR.input.wasPressed('KeyP') || PR.input.startPressed()) S.mode = 'playing';
  }
}

function drawFrame() {
  const cfg = PR.config;
  pardonCtx.clearRect(0, 0, cfg.canvasWidth, cfg.canvasHeight);
  pardonCtx.save();
  if (S.shakeT > 0) {
    const magnitude = S.shakeT * 16;
    pardonCtx.translate((Math.random() - 0.5) * magnitude, (Math.random() - 0.5) * magnitude);
  }
  PR.render.draw(pardonCtx, S);
  PR.hud.draw(pardonCtx, S);
  pardonCtx.restore();
}

// Screenshot mode: freeze on the requested scene and render it once.
const shotRequest = PR.shots.read();
if (shotRequest) {
  S.time = 12;
  resetRun(shotRequest.seed);
  PR.shots.applyScene(S, shotRequest.name, shotRequest.seed);
  drawFrame();
  window.__pardonRunReady = true;
} else {
  resetRun(7);
  S.mode = 'title';
  let lastNow = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    if (S.mode !== 'paused') S.time += dt;
    handleScreenInput();
    if (S.mode === 'playing') updatePlaying(dt);
    if (S.shakeT > 0) S.shakeT = Math.max(0, S.shakeT - dt);
    S.popups = S.popups.filter((popup) => S.time - popup.bornAt < (popup.life || 1.1) + 0.1);
    drawFrame();
    PR.input.endFrame();
    window.__pardonRunReady = true;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// A small handle for local play-testing in a headless browser.
window.PardonRun = {
  state: S,
  start: startRun,
  pressJump() {
    PR.input.pressed.Space = true;
  },
  setDuck(on) {
    PR.input.held.ArrowDown = on;
  },
  turkey: PR.turkey,
  farmer: PR.farmer,
  world: PR.world,
};
