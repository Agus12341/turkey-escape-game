'use strict';

// Pardon Run - the heads-up display: score, lives, stage name, the farmer
// alert meter, the distance progress bar to the Pardon Gate, and the
// floating feedback popups (SPOTTED!, CLOSE! +50, stage banners).

PR.hud = {};

PR.hud.draw = function drawHud(ctx, S) {
  if (S.mode === 'title' || S.mode === 'caught' || S.mode === 'escaped') return;
  const cfg = PR.config;

  // Top-left panel: score and lives.
  ctx.fillStyle = 'rgba(43, 24, 12, 0.62)';
  PR.hud.panel(ctx, 16, 14, 252, 86);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.fillText('SCORE', 32, 40);
  ctx.fillStyle = '#fff7e0';
  ctx.font = 'bold 30px Verdana, sans-serif';
  ctx.fillText(String(Math.floor(S.score)).padStart(5, '0'), 32, 74);
  for (let i = 0; i < PR.config.startLives; i += 1) {
    PR.hud.drawHeart(ctx, 196 + i * 24 - 24, 62, i < PR.turkey.lives);
  }
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.fillText('LIVES', 172, 40);

  // Top-center: stage name.
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(43, 24, 12, 0.62)';
  const stageName = PR.stageAt(S.distanceMeters).name.toUpperCase();
  ctx.font = 'bold 21px Verdana, sans-serif';
  const stageWidth = ctx.measureText(stageName).width + 44;
  PR.hud.panel(ctx, (cfg.canvasWidth - stageWidth) / 2, 14, stageWidth, 44);
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(stageName, cfg.canvasWidth / 2, 44);

  // Top-right: the farmer alert meter.
  const alertX = cfg.canvasWidth - 300;
  ctx.fillStyle = 'rgba(43, 24, 12, 0.62)';
  PR.hud.panel(ctx, alertX, 14, 284, 62);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillText('FARMER ALERT', alertX + 16, 36);
  if (PR.turkey.hidden) {
    ctx.fillStyle = '#b7e39a';
    ctx.textAlign = 'right';
    ctx.fillText('HIDDEN', alertX + 268, 36);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fillRect(alertX + 16, 46, 252, 14);
  const alert = PR.farmer.alert / 100;
  const alertGradient = ctx.createLinearGradient(alertX + 16, 0, alertX + 268, 0);
  alertGradient.addColorStop(0, '#e8c33c');
  alertGradient.addColorStop(0.7, '#e07b2e');
  alertGradient.addColorStop(1, '#d23b2e');
  ctx.fillStyle = alertGradient;
  if (alert > 0) ctx.fillRect(alertX + 16, 46, 252 * alert, 14);
  ctx.strokeStyle = 'rgba(255, 233, 176, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(alertX + 16, 46, 252, 14);

  PR.hud.drawProgressBar(ctx, S);
  PR.hud.drawPopups(ctx, S);

  if (PR.audio.muted) {
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255, 247, 224, 0.75)';
    ctx.font = 'bold 14px Verdana, sans-serif';
    ctx.fillText('MUTED (M)', cfg.canvasWidth - 18, cfg.canvasHeight - 16);
  }
};

PR.hud.panel = function panel(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.moveTo(x + 10, y);
  ctx.arcTo(x + w, y, x + w, y + h, 10);
  ctx.arcTo(x + w, y + h, x, y + h, 10);
  ctx.arcTo(x, y + h, x, y, 10);
  ctx.arcTo(x, y, x + w, y, 10);
  ctx.closePath();
  ctx.fill();
};

// The run's progress: a track from the farm to the Pardon Gate with a turkey
// marker, stage ticks, and the distance readout.
PR.hud.drawProgressBar = function drawProgressBar(ctx, S) {
  const cfg = PR.config;
  const x = 190;
  const y = cfg.canvasHeight - 40;
  const w = cfg.canvasWidth - 380;
  const progress = PR.clamp(S.distanceMeters / cfg.pardonGateMeters, 0, 1);

  ctx.fillStyle = 'rgba(43, 24, 12, 0.62)';
  PR.hud.panel(ctx, x - 18, y - 24, w + 36, 52);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.fillRect(x, y, w, 8);
  ctx.fillStyle = '#e8a13c';
  ctx.fillRect(x, y, w * progress, 8);

  // Stage ticks.
  ctx.fillStyle = 'rgba(255, 247, 224, 0.85)';
  for (const stage of PR.stages) {
    if (stage.fromMeters === 0) continue;
    const tx = x + (stage.fromMeters / cfg.pardonGateMeters) * w;
    ctx.fillRect(tx - 1.5, y - 5, 3, 18);
  }
  // Gate flag at the end.
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(x + w - 2, y - 16, 3, 24);
  ctx.beginPath();
  ctx.moveTo(x + w + 1, y - 16);
  ctx.lineTo(x + w + 15, y - 11);
  ctx.lineTo(x + w + 1, y - 6);
  ctx.closePath();
  ctx.fill();
  // Turkey marker.
  const markerX = x + w * progress;
  ctx.fillStyle = '#fff7e0';
  ctx.beginPath();
  ctx.arc(markerX, y + 4, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b8542a';
  ctx.beginPath();
  ctx.arc(markerX, y + 4, 3.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 14px Verdana, sans-serif';
  ctx.fillText(`${Math.floor(S.distanceMeters)} m / ${cfg.pardonGateMeters} m`, cfg.canvasWidth / 2, y + 24);
};

PR.hud.drawHeart = function drawHeart(ctx, cx, cy, full) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-11, -2, -8, -11, 0, -5);
  ctx.bezierCurveTo(8, -11, 11, -2, 0, 8);
  ctx.closePath();
  ctx.fillStyle = full ? '#e8452e' : 'rgba(255, 255, 255, 0.22)';
  ctx.fill();
  ctx.strokeStyle = full ? '#a32318' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
};

// Floating feedback text: rises and fades. Big centre popups (SPOTTED!,
// stage banners) sit in S.banner; small ones (CLOSE! +50) in S.popups.
PR.hud.drawPopups = function drawPopups(ctx, S) {
  const cfg = PR.config;
  ctx.textAlign = 'center';
  for (const popup of S.popups) {
    const age = S.time - popup.bornAt;
    const life = popup.life || 1.1;
    if (age < 0 || age > life) continue;
    const rise = age * 44;
    const alpha = age > life - 0.3 ? (life - age) / 0.3 : 1;
    ctx.globalAlpha = alpha;
    ctx.font = `bold ${popup.size || 24}px Verdana, sans-serif`;
    ctx.fillStyle = popup.color || '#ffe9b0';
    ctx.strokeStyle = 'rgba(43, 24, 12, 0.8)';
    ctx.lineWidth = 4;
    const y = popup.y - rise;
    ctx.strokeText(popup.text, popup.x, y);
    ctx.fillText(popup.text, popup.x, y);
  }
  ctx.globalAlpha = 1;

  if (S.banner && S.time - S.banner.bornAt < S.banner.life) {
    const age = S.time - S.banner.bornAt;
    const alpha = age > S.banner.life - 0.4 ? (S.banner.life - age) / 0.4 : 1;
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 46px Verdana, sans-serif';
    ctx.fillStyle = S.banner.color || '#ff5a3c';
    ctx.strokeStyle = 'rgba(43, 24, 12, 0.85)';
    ctx.lineWidth = 7;
    const y = 170;
    ctx.strokeText(S.banner.text, cfg.canvasWidth / 2, y);
    ctx.fillText(S.banner.text, cfg.canvasWidth / 2, y);
    ctx.globalAlpha = 1;
  }
};
