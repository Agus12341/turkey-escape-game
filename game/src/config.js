'use strict';

// Pardon Run - shared configuration and small helpers.
// Every other game script attaches its module to the PR namespace created here.

const PR = {};

// Canvas and world geometry. The turkey runs in place at a fixed screen x while
// the world scrolls past it; distance is measured in metres along the run.
PR.config = {
  canvasWidth: 1280,
  canvasHeight: 720,
  groundY: 600, // y of the ground line the turkey runs on
  turkeyScreenX: 330, // fixed screen x of the turkey
  pxPerMeter: 20, // world pixels per metre of distance
  pardonGateMeters: 1600, // reaching this distance wins the run
  gravityPxPerSec2: 2500,
  jumpVelocityPxPerSec: -980,
  startLives: 3,
  cornScore: 25,
  nearMissScore: 50,
  pardonBonusScore: 500,
};

// The three stages of the escape, by distance. Speeds and spawn gaps tighten
// as the turkey gets closer to the kitchen.
PR.stages = [
  {
    name: 'Farmyard',
    fromMeters: 0,
    scrollSpeed: 330,
    spawnGapMin: 520,
    spawnGapMax: 840,
    knifeChance: 0.22,
    skyTop: '#f2a65a',
    skyBottom: '#f7d08a',
    ground: '#9c6642',
    groundDark: '#845431',
  },
  {
    name: 'Kitchen Door',
    fromMeters: 500,
    scrollSpeed: 362,
    spawnGapMin: 440,
    spawnGapMax: 720,
    knifeChance: 0.34,
    skyTop: '#e07a4a',
    skyBottom: '#f2b879',
    ground: '#8a5a38',
    groundDark: '#744a2d',
  },
  {
    name: 'The Kitchen',
    fromMeters: 1100,
    scrollSpeed: 396,
    spawnGapMin: 370,
    spawnGapMax: 630,
    knifeChance: 0.46,
    skyTop: '#a34a3a',
    skyBottom: '#d98a52',
    ground: '#6e4630',
    groundDark: '#5a3927',
  },
];

PR.stageAt = function stageAt(meters) {
  let stage = PR.stages[0];
  for (const candidate of PR.stages) {
    if (meters >= candidate.fromMeters) stage = candidate;
  }
  return stage;
};

PR.stageIndexAt = function stageIndexAt(meters) {
  return PR.stages.indexOf(PR.stageAt(meters));
};

PR.clamp = function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
};

PR.lerp = function lerp(a, b, t) {
  return a + (b - a) * t;
};

// Deterministic random number generator (mulberry32) so a seed always builds
// the same run, which the screenshot scenes rely on.
PR.makeRng = function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

PR.rngRange = function rngRange(rng, low, high) {
  return low + rng() * (high - low);
};
