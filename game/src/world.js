'use strict';

// Pardon Run - the world: procedural fences, ovens, swinging knives, corn
// patches to hide in, corn pickups, and the Pardon Gate at the end of the run.
// Everything is placed in world pixels; the camera is the turkey's world x.

PR.world = {
  rng: null,
  obstacles: [], // {kind: 'fence'|'oven'|'knife', x, w, phase, counted, hitDone, minClearance}
  pickups: [], // {x, y, taken, bobPhase}
  cornPatches: [], // {x, w}
  nextSpawnX: 0,
  gateX: 0,

  reset(seed) {
    const cfg = PR.config;
    PR.world.rng = PR.makeRng(seed);
    PR.world.obstacles = [];
    PR.world.pickups = [];
    PR.world.cornPatches = [];
    PR.world.gateX = cfg.pardonGateMeters * cfg.pxPerMeter;
    // Give the turkey a clear run-up before the first danger.
    PR.world.nextSpawnX = 900;
  },

  // Generate content until the world is filled past the given world x.
  ensureAhead(worldRightX) {
    const cfg = PR.config;
    const world = PR.world;
    const stopX = world.gateX - 700; // keep the final stretch to the gate clear
    while (world.nextSpawnX < worldRightX && world.nextSpawnX < stopX) {
      const meters = world.nextSpawnX / cfg.pxPerMeter;
      const stage = PR.stageAt(meters);
      const roll = world.rng();

      if (roll < 0.16) {
        // A tall corn patch: no danger, but a place to hide from the farmer.
        const w = PR.rngRange(world.rng, 240, 360);
        world.cornPatches.push({ x: world.nextSpawnX, w });
        world.nextSpawnX += w + PR.rngRange(world.rng, 200, 340);
      } else if (roll < 0.16 + stage.knifeChance) {
        // A carving knife swinging from a rack above: duck under it.
        world.obstacles.push({
          kind: 'knife',
          x: world.nextSpawnX,
          w: 30,
          phase: world.rng() * Math.PI * 2,
          counted: false,
          hitDone: false,
          bladeWasLow: false,
        });
        world.nextSpawnX += PR.rngRange(world.rng, stage.spawnGapMin, stage.spawnGapMax);
      } else if (roll < 0.62) {
        // A fence: jump it.
        world.obstacles.push({
          kind: 'fence',
          x: world.nextSpawnX,
          w: 46,
          phase: 0,
          counted: false,
          hitDone: false,
          minClearance: Infinity,
        });
        world.maybeCornArc(world.nextSpawnX);
        world.nextSpawnX += PR.rngRange(world.rng, stage.spawnGapMin, stage.spawnGapMax);
      } else {
        // A glowing oven: wider, so it needs a committed jump.
        world.obstacles.push({
          kind: 'oven',
          x: world.nextSpawnX,
          w: 88,
          phase: 0,
          counted: false,
          hitDone: false,
          minClearance: Infinity,
        });
        world.nextSpawnX += PR.rngRange(world.rng, stage.spawnGapMin + 60, stage.spawnGapMax + 80);
      }

      // Sometimes a loose row of corn on the ground between dangers.
      if (world.rng() < 0.3) world.maybeCornRow(world.nextSpawnX - 260);
    }
  },

  // Three corn cobs in an arc over a jump obstacle, rewarding a clean jump.
  maybeCornArc(overX) {
    const cfg = PR.config;
    if (PR.world.rng() < 0.45) return;
    for (let i = 0; i < 3; i += 1) {
      PR.world.pickups.push({
        x: overX - 30 + i * 52,
        y: cfg.groundY - 150 - Math.sin((i / 2) * Math.PI) * 36,
        taken: false,
        bobPhase: i * 0.7,
      });
    }
  },

  maybeCornRow(atX) {
    const cfg = PR.config;
    for (let i = 0; i < 3; i += 1) {
      PR.world.pickups.push({
        x: atX + i * 46,
        y: cfg.groundY - 34,
        taken: false,
        bobPhase: i * 0.9,
      });
    }
  },

  // Drop everything far behind the camera so long runs stay light.
  prune(behindX) {
    const world = PR.world;
    world.obstacles = world.obstacles.filter((ob) => ob.x + ob.w > behindX);
    world.pickups = world.pickups.filter((p) => !p.taken && p.x > behindX);
    world.cornPatches = world.cornPatches.filter((patch) => patch.x + patch.w > behindX);
  },

  // The corn patch the given world x stands inside, or null.
  cornPatchAt(worldX) {
    for (const patch of PR.world.cornPatches) {
      if (worldX >= patch.x - 4 && worldX <= patch.x + patch.w + 4) return patch;
    }
    return null;
  },

  // Geometry of a swinging knife at a moment in time.
  knifeSwing(obstacle, time) {
    const anchorY = 148;
    const length = 405;
    const angle = Math.sin(time * 2.3 + obstacle.phase) * 0.62;
    return {
      anchorX: obstacle.x + obstacle.w / 2,
      anchorY,
      tipX: obstacle.x + obstacle.w / 2 + Math.sin(angle) * length,
      tipY: anchorY + Math.cos(angle) * length,
      angle,
      length,
    };
  },

  // Collision box of a ground obstacle (fence or oven), in world pixels.
  groundObstacleBox(obstacle) {
    const cfg = PR.config;
    const height = obstacle.kind === 'oven' ? 78 : 56;
    return {
      left: obstacle.x,
      right: obstacle.x + obstacle.w,
      top: cfg.groundY - height,
      bottom: cfg.groundY,
    };
  },
};
