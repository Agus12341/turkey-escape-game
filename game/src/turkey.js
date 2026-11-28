'use strict';

// Pardon Run - the turkey: the player character.
// Runs in place at a fixed screen x while its world x advances; handles
// jumping, ducking, hiding in corn, and obstacle collisions.

PR.turkey = {
  worldX: 0,
  liftPx: 0, // height of the feet above the ground (0 = running on ground)
  verticalVelocity: 0,
  ducking: false,
  hidden: false,
  lives: PR.config.startLives,
  invincibleT: 0,
  runPhase: 0, // leg animation clock
  speedFactor: 1, // 1 at a run, less while crouch-scuttling

  reset() {
    const turkey = PR.turkey;
    turkey.worldX = 0;
    turkey.liftPx = 0;
    turkey.verticalVelocity = 0;
    turkey.ducking = false;
    turkey.hidden = false;
    turkey.lives = PR.config.startLives;
    turkey.invincibleT = 0;
    turkey.runPhase = 0;
    turkey.speedFactor = 1;
  },

  standingHeight() {
    return 76;
  },

  duckingHeight() {
    return 42;
  },

  height() {
    return PR.turkey.ducking ? PR.turkey.duckingHeight() : PR.turkey.standingHeight();
  },

  feetY() {
    return PR.config.groundY - PR.turkey.liftPx;
  },

  // The turkey's collision box in world pixels.
  box() {
    const turkey = PR.turkey;
    return {
      left: turkey.worldX - 16,
      right: turkey.worldX + 46,
      top: turkey.feetY() - turkey.height(),
      bottom: turkey.feetY(),
    };
  },

  // Advance the turkey one step. events collects {type:'jump'} style notes
  // for the main loop to turn into sound and score.
  update(dt, input, events) {
    const cfg = PR.config;
    const turkey = PR.turkey;
    const stage = PR.stageAt(turkey.worldX / cfg.pxPerMeter);

    const wantsDuck = input.isHeld('ArrowDown');
    turkey.ducking = wantsDuck && turkey.liftPx === 0;

    // Ducking on the ground is a crouch-scuttle: slower going, which is the
    // price of hiding in corn (and the risk of ducking in the open, where
    // the farmer gains). The farmer model accounts for the lost ground.
    turkey.speedFactor = turkey.ducking ? 0.55 : 1;
    turkey.worldX += stage.scrollSpeed * turkey.speedFactor * dt;
    turkey.runPhase += dt * (stage.scrollSpeed / 26);

    if (input.jumpPressed() && turkey.liftPx === 0) {
      turkey.verticalVelocity = cfg.jumpVelocityPxPerSec;
      turkey.liftPx = 1;
      turkey.ducking = false;
      events.push({ type: 'jump' });
    }

    if (turkey.liftPx > 0 || turkey.verticalVelocity !== 0) {
      // Ducking in the air drops faster: a committed dive back to the ground.
      const gravity = cfg.gravityPxPerSec2 * (wantsDuck ? 1.7 : 1);
      turkey.verticalVelocity += gravity * dt;
      turkey.liftPx -= turkey.verticalVelocity * dt;
      if (turkey.liftPx <= 0) {
        turkey.liftPx = 0;
        turkey.verticalVelocity = 0;
      }
    }

    const patch = PR.world.cornPatchAt(turkey.worldX + 14);
    turkey.hidden = turkey.ducking && patch !== null;

    if (turkey.invincibleT > 0) turkey.invincibleT = Math.max(0, turkey.invincibleT - dt);
  },

  // Check obstacle collisions and near misses. Returns a list of events:
  // {type:'hit', obstacle} and {type:'nearMiss', obstacle}.
  checkObstacles(time) {
    const turkey = PR.turkey;
    const events = [];
    const box = turkey.box();

    for (const obstacle of PR.world.obstacles) {
      if (obstacle.kind === 'knife') {
        const swing = PR.world.knifeSwing(obstacle, time);
        const bladeLow = swing.tipY > 518;
        const bladeNear = Math.abs(swing.tipX - (turkey.worldX + 15)) < 46;
        if (bladeLow && bladeNear) obstacle.bladeWasLow = true;
        if (!obstacle.hitDone && bladeLow && bladeNear && !turkey.ducking && turkey.invincibleT <= 0) {
          obstacle.hitDone = true;
          events.push({ type: 'hit', obstacle });
        }
        if (!obstacle.counted && obstacle.x + obstacle.w < turkey.worldX - 20) {
          obstacle.counted = true;
          if (!obstacle.hitDone && obstacle.bladeWasLow && turkey.ducking) {
            events.push({ type: 'nearMiss', obstacle });
          }
        }
        continue;
      }

      const ob = PR.world.groundObstacleBox(obstacle);
      const overlapping = box.right > ob.left + 4 && box.left < ob.right - 4;
      if (overlapping) {
        if (box.bottom <= ob.top) {
          // Passing above the obstacle: remember the tightest gap.
          const gapAbove = ob.top - box.bottom;
          if (gapAbove < obstacle.minClearance) obstacle.minClearance = gapAbove;
        }
        if (!obstacle.hitDone && box.bottom > ob.top + 8 && turkey.invincibleT <= 0) {
          obstacle.hitDone = true;
          events.push({ type: 'hit', obstacle });
        }
      }
      if (!obstacle.counted && ob.right < box.left - 6) {
        obstacle.counted = true;
        if (!obstacle.hitDone && obstacle.minClearance <= 34) {
          events.push({ type: 'nearMiss', obstacle });
        }
      }
    }
    return events;
  },

  // Collect any corn pickup the turkey touches. Returns how many were taken.
  checkPickups() {
    const box = PR.turkey.box();
    let taken = 0;
    for (const pickup of PR.world.pickups) {
      if (pickup.taken) continue;
      if (pickup.x > box.left - 14 && pickup.x < box.right + 14 && pickup.y > box.top - 16 && pickup.y < box.bottom + 10) {
        pickup.taken = true;
        taken += 1;
      }
    }
    return taken;
  },

  // Take a hit: lose a life, brief invincibility. Returns true if that was
  // the last life.
  takeHit() {
    const turkey = PR.turkey;
    turkey.lives -= 1;
    turkey.invincibleT = 1.6;
    return turkey.lives <= 0;
  },
};
