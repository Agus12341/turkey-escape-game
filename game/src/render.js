'use strict';

// Pardon Run - all drawing. Everything is drawn in canvas code: the turkey,
// the farmer, ovens, knives, corn, fences, autumn trees, the farm and the
// kitchen, plus the title, caught, pardoned and pause screens.

PR.render = {};

// A tiny deterministic hash so background details sit in the same place
// every frame for a given world position.
function renderHash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

PR.render.draw = function draw(ctx, S) {
  PR.render.drawScene(ctx, S);
  if (S.mode === 'title') PR.render.drawTitleScreen(ctx, S);
  if (S.mode === 'caught') PR.render.drawCaughtScreen(ctx, S);
  if (S.mode === 'escaped') PR.render.drawEscapedScreen(ctx, S);
  if (S.mode === 'paused') PR.render.drawPausedOverlay(ctx, S);
};

// The running world: sky, parallax, ground, entities, turkey, farmer.
PR.render.drawScene = function drawScene(ctx, S) {
  const cfg = PR.config;
  const turkey = PR.turkey;
  const camX = turkey.worldX - cfg.turkeyScreenX;
  const meters = turkey.worldX / cfg.pxPerMeter;
  const stage = PR.stageAt(meters);
  const stageIndex = PR.stages.indexOf(stage);

  PR.render.drawSky(ctx, stage, S.time);
  PR.render.drawParallax(ctx, stageIndex, camX);
  PR.render.drawGround(ctx, stage, camX);

  for (const patch of PR.world.cornPatches) {
    PR.render.drawCornPatch(ctx, patch.x - camX, S.time, patch);
  }
  for (const pickup of PR.world.pickups) {
    if (!pickup.taken) PR.render.drawCornPickup(ctx, pickup.x - camX, pickup.y, S.time + pickup.bobPhase);
  }
  for (const obstacle of PR.world.obstacles) {
    const x = obstacle.x - camX;
    if (x < -220 || x > cfg.canvasWidth + 220) continue;
    if (obstacle.kind === 'fence') PR.render.drawFence(ctx, x);
    else if (obstacle.kind === 'oven') PR.render.drawOven(ctx, x, S.time);
    else if (obstacle.kind === 'knife') PR.render.drawKnife(ctx, obstacle, camX, S.time);
  }
  PR.render.drawPardonGate(ctx, PR.world.gateX - camX, S.time);

  // The farmer stands further left; draw him first so the turkey overlaps.
  const farmerScreenX = cfg.turkeyScreenX - PR.farmer.gapPx;
  PR.render.drawFarmer(ctx, farmerScreenX, S);

  const blinkOff = turkey.invincibleT > 0 && Math.floor(S.time * 14) % 2 === 0;
  if (!blinkOff) PR.render.drawTurkey(ctx, cfg.turkeyScreenX, turkey.feetY(), S);

  // A front row of corn stalks over a hidden turkey sells the hiding.
  const patch = PR.world.cornPatchAt(turkey.worldX + 14);
  if (patch) PR.render.drawCornPatchFront(ctx, patch.x - camX, S.time, patch);
};

PR.render.drawSky = function drawSky(ctx, stage, time) {
  const cfg = PR.config;
  const gradient = ctx.createLinearGradient(0, 0, 0, cfg.groundY);
  gradient.addColorStop(0, stage.skyTop);
  gradient.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, cfg.canvasWidth, cfg.groundY);

  // Low autumn sun.
  ctx.fillStyle = 'rgba(255, 236, 170, 0.9)';
  ctx.beginPath();
  ctx.arc(1085, 118, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 236, 170, 0.25)';
  ctx.beginPath();
  ctx.arc(1085, 118, 74, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 246, 224, 0.75)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 360 + 120 - time * 6) % (cfg.canvasWidth + 260)) - 130;
    const cy = 66 + (i % 3) * 44;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 38, cy + 5, 44, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
};

// Two parallax layers of silhouettes that change with the stage: farmyard,
// then the farmhouse, then inside the kitchen.
PR.render.drawParallax = function drawParallax(ctx, stageIndex, camX) {
  const cfg = PR.config;
  const baseY = cfg.groundY;

  if (stageIndex === 2) {
    // Kitchen interior: tiled wall, cabinets, a window, hanging utensils.
    ctx.fillStyle = 'rgba(122, 62, 38, 0.55)';
    ctx.fillRect(0, 300, cfg.canvasWidth, baseY - 300);
    ctx.strokeStyle = 'rgba(255, 220, 180, 0.16)';
    ctx.lineWidth = 2;
    for (let x = -((camX * 0.5) % 64); x < cfg.canvasWidth; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 300);
      ctx.lineTo(x, baseY);
      ctx.stroke();
    }
    for (let y = 332; y < baseY; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(cfg.canvasWidth, y);
      ctx.stroke();
    }
    const cabinetOffset = -((camX * 0.5) % 460);
    for (let x = cabinetOffset; x < cfg.canvasWidth + 460; x += 460) {
      ctx.fillStyle = 'rgba(84, 42, 24, 0.8)';
      ctx.fillRect(x, 120, 300, 130);
      ctx.fillStyle = 'rgba(255, 205, 140, 0.25)';
      ctx.fillRect(x + 18, 138, 120, 94);
      ctx.fillRect(x + 158, 138, 120, 94);
      ctx.fillStyle = 'rgba(60, 30, 16, 0.9)';
      ctx.fillRect(x + 138, 176, 10, 18);
      ctx.fillRect(x + 152, 176, 10, 18);
    }
    // Hanging pans and ladles.
    ctx.strokeStyle = 'rgba(50, 26, 14, 0.75)';
    ctx.fillStyle = 'rgba(70, 38, 20, 0.8)';
    const panOffset = -((camX * 0.7) % 300);
    for (let x = panOffset; x < cfg.canvasWidth + 300; x += 300) {
      ctx.beginPath();
      ctx.moveTo(x + 40, 250);
      ctx.lineTo(x + 40, 292);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + 40, 316, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + 150, 250);
      ctx.lineTo(x + 150, 300);
      ctx.stroke();
      ctx.fillRect(x + 143, 300, 14, 44);
    }
    return;
  }

  // Far layer: rolling hills and autumn trees.
  ctx.fillStyle = stageIndex === 0 ? 'rgba(178, 102, 52, 0.5)' : 'rgba(150, 80, 44, 0.55)';
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= cfg.canvasWidth; x += 80) {
    const worldX = x + camX * 0.25;
    ctx.lineTo(x, baseY - 120 - Math.sin(worldX * 0.004) * 36 - renderHash(Math.floor(worldX / 80)) * 12);
  }
  ctx.lineTo(cfg.canvasWidth, baseY);
  ctx.closePath();
  ctx.fill();

  const treeSpacing = 340;
  const treeOffset = -((camX * 0.4) % treeSpacing);
  for (let x = treeOffset - treeSpacing; x < cfg.canvasWidth + treeSpacing; x += treeSpacing) {
    const worldIndex = Math.round((x + camX * 0.4) / treeSpacing);
    const h = renderHash(worldIndex * 3 + 1);
    PR.render.drawAutumnTree(ctx, x + h * 90, baseY - 96 - h * 30, 0.85 + h * 0.4, worldIndex);
  }

  if (stageIndex === 0) {
    // The barn the turkey is running away from, far behind.
    const barnX = 120 - camX * 0.4;
    if (barnX > -320 && barnX < cfg.canvasWidth) PR.render.drawBarn(ctx, barnX, baseY - 92);
  } else {
    // The farmhouse with its kitchen door and lit windows.
    const houseX = 760 - ((camX * 0.4) % 1500);
    PR.render.drawFarmhouse(ctx, houseX, baseY - 92);
    PR.render.drawFarmhouse(ctx, houseX + 1500, baseY - 92);
  }

  // Near layer: fence posts and bushes sliding past faster.
  const postSpacing = 150;
  const postOffset = -((camX * 0.75) % postSpacing);
  ctx.fillStyle = 'rgba(96, 58, 32, 0.85)';
  for (let x = postOffset - postSpacing; x < cfg.canvasWidth + postSpacing; x += postSpacing) {
    ctx.fillRect(x, baseY - 74, 10, 74);
  }
  ctx.fillRect(0, baseY - 58, cfg.canvasWidth, 7);
  ctx.fillRect(0, baseY - 30, cfg.canvasWidth, 7);
};

PR.render.drawAutumnTree = function drawAutumnTree(ctx, x, baseY, scale, seed) {
  const foliage = ['#c65a2e', '#d97b36', '#b8432a', '#e09a3e'];
  ctx.fillStyle = 'rgba(90, 54, 28, 0.9)';
  ctx.fillRect(x - 6 * scale, baseY - 78 * scale, 12 * scale, 78 * scale);
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = foliage[(seed + i) % foliage.length];
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(x + (renderHash(seed * 7 + i) - 0.5) * 56 * scale, baseY - (92 + i * 17) * scale, (30 - i * 3) * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

PR.render.drawBarn = function drawBarn(ctx, x, baseY) {
  ctx.fillStyle = 'rgba(146, 44, 32, 0.9)';
  ctx.fillRect(x, baseY - 130, 210, 130);
  ctx.beginPath();
  ctx.moveTo(x - 14, baseY - 130);
  ctx.lineTo(x + 105, baseY - 196);
  ctx.lineTo(x + 224, baseY - 130);
  ctx.closePath();
  ctx.fillStyle = 'rgba(104, 30, 22, 0.95)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 240, 220, 0.9)';
  ctx.lineWidth = 5;
  ctx.strokeRect(x + 72, baseY - 84, 66, 84);
  ctx.beginPath();
  ctx.moveTo(x + 72, baseY - 84);
  ctx.lineTo(x + 138, baseY);
  ctx.moveTo(x + 138, baseY - 84);
  ctx.lineTo(x + 72, baseY);
  ctx.stroke();
};

PR.render.drawFarmhouse = function drawFarmhouse(ctx, x, baseY) {
  ctx.fillStyle = 'rgba(226, 198, 160, 0.92)';
  ctx.fillRect(x, baseY - 150, 300, 150);
  ctx.beginPath();
  ctx.moveTo(x - 16, baseY - 150);
  ctx.lineTo(x + 150, baseY - 222);
  ctx.lineTo(x + 316, baseY - 150);
  ctx.closePath();
  ctx.fillStyle = 'rgba(110, 52, 30, 0.95)';
  ctx.fill();
  ctx.fillStyle = 'rgba(120, 70, 38, 1)';
  ctx.fillRect(x + 196, baseY - 108, 58, 108); // the kitchen door
  ctx.fillStyle = '#ffd873';
  ctx.fillRect(x + 34, baseY - 118, 52, 46);
  ctx.fillRect(x + 112, baseY - 118, 52, 46);
  ctx.strokeStyle = 'rgba(90, 54, 28, 0.9)';
  ctx.lineWidth = 4;
  ctx.strokeRect(x + 34, baseY - 118, 52, 46);
  ctx.strokeRect(x + 112, baseY - 118, 52, 46);
};

PR.render.drawGround = function drawGround(ctx, stage, camX) {
  const cfg = PR.config;
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, cfg.groundY, cfg.canvasWidth, cfg.canvasHeight - cfg.groundY);
  ctx.fillStyle = stage.groundDark;
  ctx.fillRect(0, cfg.groundY, cfg.canvasWidth, 10);
  // Pebbles and grass tufts pinned to world positions.
  for (let x = 0; x < cfg.canvasWidth; x += 46) {
    const worldX = x + camX;
    const h = renderHash(Math.floor(worldX / 46) * 5 + 2);
    ctx.fillStyle = h > 0.5 ? 'rgba(60, 36, 18, 0.5)' : 'rgba(230, 190, 120, 0.35)';
    ctx.fillRect(x + h * 22, cfg.groundY + 26 + h * 62, 12, 5);
    if (h > 0.72) {
      ctx.strokeStyle = 'rgba(84, 110, 44, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 8, cfg.groundY + 4);
      ctx.lineTo(x + 4, cfg.groundY - 8);
      ctx.moveTo(x + 12, cfg.groundY + 4);
      ctx.lineTo(x + 15, cfg.groundY - 10);
      ctx.stroke();
    }
  }
};

PR.render.drawFence = function drawFence(ctx, x) {
  const cfg = PR.config;
  const top = cfg.groundY - 56;
  ctx.fillStyle = '#a9743f';
  ctx.fillRect(x, top + 10, 46, 9);
  ctx.fillRect(x, top + 34, 46, 9);
  ctx.fillStyle = '#8a5a30';
  ctx.fillRect(x + 3, top, 9, 56);
  ctx.fillRect(x + 34, top, 9, 56);
  ctx.fillStyle = '#c08b4e';
  ctx.fillRect(x + 3, top, 9, 6);
  ctx.fillRect(x + 34, top, 9, 6);
};

PR.render.drawOven = function drawOven(ctx, x, time) {
  const cfg = PR.config;
  const top = cfg.groundY - 78;
  const flicker = 0.75 + Math.sin(time * 11 + x * 0.05) * 0.25;
  // Fire glow under the door.
  ctx.fillStyle = `rgba(255, 110, 30, ${0.35 * flicker})`;
  ctx.beginPath();
  ctx.ellipse(x + 44, cfg.groundY - 4, 52, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  ctx.fillStyle = '#3d3d46';
  roundedRect(ctx, x, top, 88, 78, 8);
  ctx.fill();
  ctx.fillStyle = '#55555f';
  roundedRect(ctx, x, top, 88, 16, 8);
  ctx.fill();
  // Chimney.
  ctx.fillStyle = '#2c2c33';
  ctx.fillRect(x + 60, top - 22, 14, 24);
  // Door with a glowing window.
  ctx.fillStyle = '#24242b';
  roundedRect(ctx, x + 12, top + 24, 64, 44, 6);
  ctx.fill();
  ctx.fillStyle = `rgba(255, ${140 + Math.floor(60 * flicker)}, 40, ${0.95})`;
  roundedRect(ctx, x + 19, top + 31, 50, 30, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 220, 120, 0.9)';
  ctx.fillRect(x + 24, top + 42, 40, 5);
  // Knobs.
  ctx.fillStyle = '#c9c9d4';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(x + 22 + i * 22, top + 8, 4, 0, Math.PI * 2);
    ctx.fill();
  }
};

PR.render.drawKnife = function drawKnife(ctx, obstacle, camX, time) {
  const cfg = PR.config;
  const swing = PR.world.knifeSwing(obstacle, time);
  const anchorScreenX = swing.anchorX - camX;
  // The rack the knife hangs from.
  ctx.fillStyle = '#5d3a1e';
  ctx.fillRect(anchorScreenX - 90, swing.anchorY - 16, 180, 12);
  ctx.fillRect(anchorScreenX - 90, swing.anchorY - 34, 10, 22);
  ctx.fillRect(anchorScreenX + 80, swing.anchorY - 34, 10, 22);
  // Chain from the rack to the handle.
  const tipScreenX = swing.tipX - camX;
  ctx.strokeStyle = '#777';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(anchorScreenX, swing.anchorY);
  ctx.lineTo(tipScreenX, swing.tipY);
  ctx.stroke();
  // The blade: a long tapered carving knife pointing down its swing line.
  const angle = Math.atan2(swing.tipY - swing.anchorY, swing.tipX - anchorScreenX) - Math.PI / 2;
  ctx.save();
  ctx.translate(tipScreenX, swing.tipY);
  ctx.rotate(angle + Math.PI);
  ctx.fillStyle = '#8a5a30';
  roundedRect(ctx, -6, -52, 12, 30, 5); // handle
  ctx.fill();
  const bladeGradient = ctx.createLinearGradient(0, -26, 0, 44);
  bladeGradient.addColorStop(0, '#e8ecf2');
  bladeGradient.addColorStop(1, '#aeb6c2');
  ctx.fillStyle = bladeGradient;
  ctx.beginPath();
  ctx.moveTo(-9, -24);
  ctx.lineTo(9, -24);
  ctx.lineTo(3, 40);
  ctx.quadraticCurveTo(0, 50, -3, 40);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(70, 78, 90, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
};

PR.render.drawCornPatch = function drawCornPatch(ctx, screenX, time, patch) {
  PR.render.cornStalks(ctx, screenX, time, patch, false);
};

PR.render.drawCornPatchFront = function drawCornPatchFront(ctx, screenX, time, patch) {
  PR.render.cornStalks(ctx, screenX, time, patch, true);
};

// Tall corn stalks. The back pass draws the full patch; the front pass draws
// a sparser, nearer row over whatever stands inside.
PR.render.cornStalks = function cornStalks(ctx, screenX, time, patch, front) {
  const cfg = PR.config;
  const step = front ? 34 : 24;
  const start = front ? 8 : 0;
  for (let dx = start; dx < patch.w; dx += step) {
    const worldIndex = Math.floor((patch.x + dx) / 24);
    const h = renderHash(worldIndex * 11 + (front ? 5 : 1));
    const height = 150 + h * 90;
    const sway = Math.sin(time * 1.6 + worldIndex) * 4;
    const x = screenX + dx;
    ctx.strokeStyle = front ? 'rgba(94, 124, 38, 0.92)' : 'rgba(104, 138, 44, 0.95)';
    ctx.lineWidth = front ? 6 : 5;
    ctx.beginPath();
    ctx.moveTo(x, cfg.groundY + 4);
    ctx.quadraticCurveTo(x + sway * 0.4, cfg.groundY - height * 0.6, x + sway, cfg.groundY - height);
    ctx.stroke();
    // Leaves.
    ctx.strokeStyle = front ? 'rgba(120, 156, 52, 0.9)' : 'rgba(130, 166, 58, 0.95)';
    ctx.lineWidth = 3;
    for (let leaf = 0; leaf < 3; leaf += 1) {
      const ly = cfg.groundY - height * (0.35 + leaf * 0.22);
      const dir = leaf % 2 === 0 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(x + sway * 0.5, ly);
      ctx.quadraticCurveTo(x + dir * 16, ly - 8, x + dir * 26, ly + 6);
      ctx.stroke();
    }
    // A ripe cob on some stalks.
    if (h > 0.45) {
      ctx.fillStyle = '#f2c14e';
      ctx.save();
      ctx.translate(x + sway * 0.6, cfg.groundY - height * 0.55);
      ctx.rotate(0.5);
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
};

PR.render.drawCornPickup = function drawCornPickup(ctx, x, y, bobPhase) {
  const bobY = y + Math.sin(bobPhase * 2.2) * 4;
  ctx.save();
  ctx.translate(x, bobY);
  ctx.rotate(-0.35);
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(176, 124, 30, 0.85)';
  ctx.lineWidth = 1.4;
  for (let row = -12; row <= 12; row += 6) {
    ctx.beginPath();
    ctx.moveTo(-9, row);
    ctx.lineTo(9, row);
    ctx.stroke();
  }
  for (let col = -6; col <= 6; col += 6) {
    ctx.beginPath();
    ctx.moveTo(col, -17);
    ctx.lineTo(col, 17);
    ctx.stroke();
  }
  ctx.fillStyle = '#6f9c3a';
  ctx.beginPath();
  ctx.ellipse(-8, 14, 5, 12, 0.6, 0, Math.PI * 2);
  ctx.ellipse(8, 14, 5, 12, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

PR.render.drawPardonGate = function drawPardonGate(ctx, screenX, time) {
  const cfg = PR.config;
  if (screenX < -200 || screenX > cfg.canvasWidth + 60) return;
  const top = cfg.groundY - 250;
  const glow = 0.6 + Math.sin(time * 2.4) * 0.2;
  ctx.fillStyle = `rgba(255, 226, 130, ${0.16 * glow + 0.1})`;
  ctx.fillRect(screenX - 90, top - 30, 300, cfg.groundY - top + 30);
  ctx.fillStyle = '#7a4a22';
  ctx.fillRect(screenX, top, 16, cfg.groundY - top);
  ctx.fillRect(screenX + 190, top, 16, cfg.groundY - top);
  // Arch banner.
  ctx.fillStyle = '#fdf6df';
  roundedRect(ctx, screenX - 26, top - 16, 258, 52, 10);
  ctx.fill();
  ctx.strokeStyle = '#b8862e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#7a4416';
  ctx.font = 'bold 25px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('PARDON GATE', screenX + 103, top + 20);
  // Little flags.
  const flagColors = ['#d94f30', '#e8a13c', '#7fae4c'];
  for (let i = 0; i < 3; i += 1) {
    const fx = screenX + 30 + i * 74;
    ctx.fillStyle = flagColors[i];
    ctx.beginPath();
    ctx.moveTo(fx, top - 16);
    ctx.lineTo(fx + 26, top - 7 + Math.sin(time * 5 + i) * 2);
    ctx.lineTo(fx, top + 3);
    ctx.closePath();
    ctx.fill();
  }
};

PR.render.drawTurkey = function drawTurkey(ctx, x, feetY, S) {
  const turkey = PR.turkey;
  const ducking = turkey.ducking;
  const airborne = turkey.liftPx > 0;
  const runCycle = turkey.runPhase;
  ctx.save();
  ctx.translate(x, feetY);

  // Legs: two running legs, tucked in the air, folded when ducking.
  ctx.strokeStyle = '#e08a2e';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  if (airborne) {
    ctx.beginPath();
    ctx.moveTo(6, -22);
    ctx.lineTo(16, -8);
    ctx.moveTo(-8, -22);
    ctx.lineTo(-2, -6);
    ctx.stroke();
  } else if (ducking) {
    ctx.beginPath();
    ctx.moveTo(4, -14);
    ctx.lineTo(16, -2);
    ctx.moveTo(-10, -14);
    ctx.lineTo(-16, -2);
    ctx.stroke();
  } else {
    const stride = Math.sin(runCycle * Math.PI * 2) * 15;
    ctx.beginPath();
    ctx.moveTo(4, -24);
    ctx.lineTo(4 + stride, -2);
    ctx.lineTo(4 + stride + 7, -2);
    ctx.moveTo(-6, -24);
    ctx.lineTo(-6 - stride, -2);
    ctx.lineTo(-6 - stride + 7, -2);
    ctx.stroke();
  }

  const bodyY = ducking ? -26 : -44;
  const bodySquash = ducking ? 0.74 : 1;

  // Tail fan: fanned feathers behind the body, in autumn colours.
  const featherColors = ['#b8542a', '#d2691e', '#e8a04c', '#a03d2a', '#e07a3f', '#8f4a24'];
  const fanSpread = ducking ? 0.5 : 0.86;
  for (let i = 0; i < featherColors.length; i += 1) {
    const angle = -Math.PI * 0.92 + (i / (featherColors.length - 1)) * Math.PI * fanSpread + Math.PI * 0.1;
    const fx = -22 + Math.cos(angle) * 12;
    const fy = bodyY + Math.sin(angle) * 12;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = featherColors[i];
    ctx.beginPath();
    ctx.ellipse(0, -22, 9.5, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 220, 150, 0.5)';
    ctx.beginPath();
    ctx.ellipse(0, -38, 5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Body.
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath();
  ctx.ellipse(0, bodyY, 37, 27 * bodySquash, ducking ? 0.12 : -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a9743f';
  ctx.beginPath();
  ctx.ellipse(4, bodyY + 5, 27, 18 * bodySquash, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  const wingFlap = airborne ? Math.sin(S.time * 18) * 0.25 : 0;
  ctx.save();
  ctx.translate(-2, bodyY + 2);
  ctx.rotate(0.25 + wingFlap);
  ctx.fillStyle = '#6f4525';
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Head and neck, low and forward when ducking.
  const headX = ducking ? 40 : 31;
  const headY = ducking ? -34 : -66;
  ctx.strokeStyle = '#7c6a5e';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(22, bodyY - 6);
  ctx.quadraticCurveTo(30, (bodyY + headY) / 2, headX - 4, headY + 6);
  ctx.stroke();
  ctx.fillStyle = '#8d7a6c';
  ctx.beginPath();
  ctx.arc(headX, headY, 13.5, 0, Math.PI * 2);
  ctx.fill();
  // Wattle (the red snood) hanging over the beak.
  ctx.fillStyle = '#d23b2e';
  ctx.beginPath();
  ctx.ellipse(headX + 7, headY + 8, 4.6, 10, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(headX + 3, headY + 13, 4.4, 0, Math.PI * 2);
  ctx.fill();
  // Beak.
  ctx.fillStyle = '#f0a832';
  ctx.beginPath();
  ctx.moveTo(headX + 10, headY - 3);
  ctx.lineTo(headX + 24, headY + 1);
  ctx.lineTo(headX + 10, headY + 5);
  ctx.closePath();
  ctx.fill();
  // Eye, wide with escape energy.
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(headX + 3, headY - 4, 5.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(headX + 4.6, headY - 4, 2.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
};

PR.render.drawFarmer = function drawFarmer(ctx, x, S) {
  const cfg = PR.config;
  const farmer = PR.farmer;
  const groundY = cfg.groundY;
  if (x < -180) return;
  const state = farmer.state;
  const running = state === 'chase' || state === 'lungeDash';
  const cycle = running ? S.time * 11 : S.time * 2;
  const crouch = state === 'lungeTelegraph' ? 10 : state === 'tired' ? 16 : 0;
  const lean = state === 'lungeDash' ? 0.22 : state === 'tired' ? 0.3 : 0.04;

  ctx.save();
  ctx.translate(x, groundY);

  // Legs in jeans, with boots.
  ctx.strokeStyle = '#3c5a78';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  const stride = running ? Math.sin(cycle) * 20 : 4;
  ctx.beginPath();
  ctx.moveTo(0, -64 + crouch);
  ctx.lineTo(stride * 0.7, -30);
  ctx.lineTo(stride, -3);
  ctx.moveTo(0, -64 + crouch);
  ctx.lineTo(-stride * 0.7, -30);
  ctx.lineTo(-stride, -3);
  ctx.stroke();
  ctx.fillStyle = '#4a2f1c';
  ctx.fillRect(stride - 4, -8, 17, 8);
  ctx.fillRect(-stride - 13, -8, 17, 8);

  ctx.save();
  ctx.translate(0, crouch);
  ctx.rotate(lean);

  // Torso: plaid shirt.
  ctx.fillStyle = '#b03a2e';
  roundedRect(ctx, -21, -118, 44, 58, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90, 20, 14, 0.55)';
  ctx.lineWidth = 3;
  for (let lx = -12; lx <= 14; lx += 13) {
    ctx.beginPath();
    ctx.moveTo(lx, -116);
    ctx.lineTo(lx, -62);
    ctx.stroke();
  }
  for (let ly = -106; ly <= -70; ly += 13) {
    ctx.beginPath();
    ctx.moveTo(-19, ly);
    ctx.lineTo(21, ly);
    ctx.stroke();
  }
  // Apron over the shirt.
  ctx.fillStyle = '#f3ead6';
  roundedRect(ctx, -13, -104, 30, 44, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150, 130, 95, 0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Back arm swinging.
  ctx.strokeStyle = '#b03a2e';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-16, -108);
  ctx.lineTo(-26, -78 + (running ? Math.sin(cycle) * 9 : 0));
  ctx.stroke();
  ctx.strokeStyle = '#e8b48c';
  ctx.beginPath();
  ctx.moveTo(-26, -78 + (running ? Math.sin(cycle) * 9 : 0));
  ctx.lineTo(-29, -66 + (running ? Math.sin(cycle) * 9 : 0));
  ctx.stroke();

  // Head with a straw hat; while searching, the head turns side to side.
  const lookOffset = state === 'search' ? Math.sin(farmer.lookPhase) * 5 : 1.5;
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(2 + lookOffset * 0.4, -132, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(8 + lookOffset, -134, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Determined brow.
  ctx.strokeStyle = '#5a3a22';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(3 + lookOffset, -140);
  ctx.lineTo(12 + lookOffset, -138);
  ctx.stroke();
  // Straw hat.
  ctx.fillStyle = '#e3b959';
  ctx.beginPath();
  ctx.ellipse(1, -144, 25, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(1, -150, 13, 9, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a8742c';
  ctx.fillRect(-12, -148, 26, 4);

  // Front arm holding the net, posed by state.
  let handX = 26;
  let handY = -84;
  let netX = 74;
  let netY = -118;
  let netR = 27;
  if (state === 'lungeTelegraph') {
    handX = 14;
    handY = -76;
    netX = 30;
    netY = -128;
  } else if (state === 'lungeDash') {
    handX = 34;
    handY = -92;
    netX = 118;
    netY = -104;
    netR = 31;
  } else if (state === 'tired') {
    handX = 20;
    handY = -64;
    netX = 52;
    netY = -34;
    netR = 24;
  } else if (state === 'search') {
    handX = 22;
    handY = -80;
    netX = 58;
    netY = -96;
  }
  ctx.strokeStyle = '#b03a2e';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(16, -106);
  ctx.lineTo(handX, handY);
  ctx.stroke();
  // Net pole.
  ctx.strokeStyle = '#8a5a30';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.lineTo(netX, netY);
  ctx.stroke();
  // Net hoop and mesh.
  ctx.strokeStyle = '#d8d8d8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(netX, netY, netR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(220, 220, 220, 0.55)';
  ctx.lineWidth = 1.2;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(netX - netR, netY + i * (netR / 2.4));
    ctx.lineTo(netX + netR, netY + i * (netR / 2.4));
    ctx.moveTo(netX + i * (netR / 2.4), netY - netR);
    ctx.lineTo(netX + i * (netR / 2.4), netY + netR);
    ctx.stroke();
  }
  ctx.restore(); // un-lean torso

  // Tired sweat drops.
  if (state === 'tired') {
    ctx.fillStyle = 'rgba(140, 200, 240, 0.9)';
    for (let i = 0; i < 3; i += 1) {
      const dy = ((S.time * 40 + i * 17) % 26);
      ctx.beginPath();
      ctx.ellipse(24 + i * 9, -138 + dy, 3, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore(); // un-translate

  // Speech bubble for the telegraphs the player must read at a glance.
  if (state === 'search') PR.render.drawSpeechBubble(ctx, x + 6, groundY - 196, '?', '#3366aa');
  if (state === 'lungeTelegraph') PR.render.drawSpeechBubble(ctx, x + 6, groundY - 196, '!', '#d23b2e');
};

PR.render.drawSpeechBubble = function drawSpeechBubble(ctx, x, y, mark, color) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  roundedRect(ctx, x - 17, y - 20, 34, 30, 9);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 5, y + 9);
  ctx.lineTo(x + 3, y + 20);
  ctx.lineTo(x + 7, y + 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = color;
  ctx.font = 'bold 24px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(mark, x, y + 3);
};

function drawDimPanel(ctx, color) {
  const cfg = PR.config;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, cfg.canvasWidth, cfg.canvasHeight);
}

function drawCenterPanel(ctx, y, w, h) {
  const cfg = PR.config;
  const x = (cfg.canvasWidth - w) / 2;
  ctx.fillStyle = 'rgba(43, 24, 12, 0.88)';
  roundedRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 205, 120, 0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();
  return x;
}

function pulsingPrompt(ctx, text, y, time) {
  const cfg = PR.config;
  ctx.globalAlpha = 0.65 + Math.sin(time * 3.4) * 0.35;
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 24px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, cfg.canvasWidth / 2, y);
  ctx.globalAlpha = 1;
}

PR.render.drawTitleScreen = function drawTitleScreen(ctx, S) {
  const cfg = PR.config;
  drawDimPanel(ctx, 'rgba(60, 26, 8, 0.34)');
  const panelY = 92;
  drawCenterPanel(ctx, panelY, 760, 430);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('PARDON RUN', cfg.canvasWidth / 2, panelY + 104);
  ctx.fillStyle = '#fdf3da';
  ctx.font = 'italic 23px Georgia, serif';
  ctx.fillText('One turkey. One dinner table. 1,600 metres to the Pardon Gate.', cfg.canvasWidth / 2, panelY + 152);
  ctx.font = '20px Verdana, sans-serif';
  ctx.fillStyle = '#f5d9a8';
  const controls = [
    'SPACE / ↑  -  jump the fences and ovens',
    '↓  -  duck under the carving knives',
    'hold ↓ in tall corn  -  hide from the farmer',
    'P pause    ·    M mute',
  ];
  controls.forEach((line, i) => {
    ctx.fillText(line, cfg.canvasWidth / 2, panelY + 208 + i * 34);
  });
  pulsingPrompt(ctx, 'Click or press Enter to start', panelY + 386, S.time);
};

PR.render.drawCaughtScreen = function drawCaughtScreen(ctx, S) {
  const cfg = PR.config;
  drawDimPanel(ctx, 'rgba(70, 12, 8, 0.45)');
  const panelY = 168;
  drawCenterPanel(ctx, panelY, 640, 330);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff7a5c';
  ctx.font = 'bold 72px Georgia, serif';
  ctx.fillText('CAUGHT!', cfg.canvasWidth / 2, panelY + 92);
  ctx.fillStyle = '#fdf3da';
  ctx.font = '26px Verdana, sans-serif';
  ctx.fillText(`Caught at ${Math.floor(S.caughtAtMeters)} m`, cfg.canvasWidth / 2, panelY + 148);
  ctx.fillText(`Score: ${Math.floor(S.score)}`, cfg.canvasWidth / 2, panelY + 192);
  ctx.fillStyle = '#f5d9a8';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('The farmer got his dinner... this time.', cfg.canvasWidth / 2, panelY + 238);
  pulsingPrompt(ctx, 'Click or press Enter to run again', panelY + 292, S.time);
};

PR.render.drawEscapedScreen = function drawEscapedScreen(ctx, S) {
  const cfg = PR.config;
  drawDimPanel(ctx, 'rgba(46, 60, 10, 0.38)');
  const panelY = 168;
  drawCenterPanel(ctx, panelY, 680, 330);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 72px Georgia, serif';
  ctx.fillText('PARDONED!', cfg.canvasWidth / 2, panelY + 92);
  ctx.fillStyle = '#fdf3da';
  ctx.font = '26px Verdana, sans-serif';
  ctx.fillText('You reached the Pardon Gate - no dinner today.', cfg.canvasWidth / 2, panelY + 148);
  ctx.fillText(`Score: ${Math.floor(S.score)}`, cfg.canvasWidth / 2, panelY + 192);
  ctx.fillStyle = '#f5d9a8';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('Free until next Thanksgiving.', cfg.canvasWidth / 2, panelY + 238);
  pulsingPrompt(ctx, 'Click or press Enter to run again', panelY + 292, S.time);
};

PR.render.drawPausedOverlay = function drawPausedOverlay(ctx, S) {
  const cfg = PR.config;
  drawDimPanel(ctx, 'rgba(20, 12, 6, 0.5)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('PAUSED', cfg.canvasWidth / 2, 330);
  ctx.font = '22px Verdana, sans-serif';
  ctx.fillText('Press P to keep running', cfg.canvasWidth / 2, 378);
};
