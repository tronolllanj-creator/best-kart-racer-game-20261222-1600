import { LAPS, WORLD, ITEM_INFO } from './config.js';

export function roundRectPath(ctx, x, y, w, h, r) {
  if (w < 2 * r) r = w / 2;
  if (h < 2 * r) r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || 'th');
}

export function formatTime(t) {
  if (t === undefined || t === null || t < 0) t = 0;
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  const tenth = Math.floor((t % 1) * 10);
  const ss = s < 10 ? '0' + s : s;
  return m + ':' + ss + '.' + tenth;
}

export function drawHUD(ctx, state, W, H) {
  ctx.save();

  // Top-Left: Lap, Time, Best Lap
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  roundRectPath(ctx, 16, 16, 220, 96, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const player = state.player;
  const lapNum = player ? Math.min(player.lap, LAPS) : 1;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LAP ' + lapNum + ' / ' + LAPS, 32, 48);

  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#a0a0a0';
  ctx.fillText('TIME: ' + formatTime(state.time), 32, 76);
  ctx.fillText('BEST: ' + formatTime(state.bestLap), 32, 98);

  // Top-Right: Position ordinal + /8 & Minimap to the left of POS
  const posWidth = 140;
  const mapSize = 100;
  const totalRightWidth = posWidth + mapSize + 24;
  const rightX = W - totalRightWidth - 16;
  const topY = 16;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  roundRectPath(ctx, rightX, topY, totalRightWidth, 110, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.stroke();

  // Minimap
  const mapX = rightX + 12;
  const mapY = topY + 10;
  ctx.save();
  ctx.fillStyle = 'rgba(20, 20, 30, 0.8)';
  roundRectPath(ctx, mapX, mapY, mapSize, mapSize, 8);
  ctx.fill();
  ctx.clip();

  if (state.track && state.track.pts && state.track.pts.length > 0) {
    const pts = state.track.pts;
    const scaleX = mapSize / WORLD.w;
    const scaleY = mapSize / WORLD.h;

    ctx.strokeStyle = '#555577';
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const pt = pts[i];
      const mx = mapX + pt.x * scaleX;
      const my = mapY + pt.y * scaleY;
      if (i === 0) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    }
    ctx.closePath();
    ctx.stroke();

    // Shortcut line if defined globally or in state
    // We check window.SHORTCUT if available or mock
    if (typeof window !== 'undefined' && window.SHORTCUT && state.track) {
      // endpoints via pointAt if function exists globally or imported, but HUD shouldn't crash if missing
    }

    // Kart dots
    if (state.karts) {
      for (const k of state.karts) {
        const kx = mapX + k.x * scaleX;
        const ky = mapY + k.y * scaleY;
        ctx.fillStyle = k.color || '#ffffff';
        ctx.beginPath();
        ctx.arc(kx, ky, k === player ? 4 : 2.5, 0, Math.PI * 2);
        ctx.fill();
        if (k === player) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
    }
  }
  ctx.restore();

  // Position Display
  const rank = player ? (player.rank || 1) : 1;
  const posTextX = mapX + mapSize + 12;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(ordinal(rank), posTextX, topY + 52);

  ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = '#888888';
  ctx.fillText('/ ' + (state.karts ? state.karts.length : 8), posTextX, topY + 82);

  // Bottom-Left: Item Slot
  const slotX = 16;
  const slotY = H - 110;
  const slotW = 200;
  const slotH = 94;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  roundRectPath(ctx, slotX, slotY, slotW, slotH, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.stroke();

  const itemKey = player ? player.item : null;
  const itemData = itemKey && ITEM_INFO[itemKey] ? ITEM_INFO[itemKey] : null;

  ctx.fillStyle = '#aaaaaa';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ITEM SLOT', slotX + 16, slotY + 22);

  if (itemData) {
    // Icon shape based on type
    ctx.save();
    const iconX = slotX + 36;
    const iconY = slotY + 56;
    ctx.fillStyle = itemData.color || '#ffcc00';
    if (itemKey === 'mushroom') {
      ctx.beginPath();
      ctx.arc(iconX, iconY + 6, 12, Math.PI, 0, false);
      ctx.fillRect(iconX - 5, iconY + 6, 10, 10);
      ctx.fill();
    } else if (itemKey === 'banana') {
      ctx.beginPath();
      ctx.ellipse(iconX, iconY + 8, 14, 6, -0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (itemKey === 'shell') {
      ctx.beginPath();
      ctx.arc(iconX, iconY + 4, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (itemKey === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const ang = (i * 4 * Math.PI) / 5 - Math.PI / 2;
        const dist = i === 0 ? 14 : 14;
        const x = iconX + Math.cos(ang) * dist;
        const y = iconY + 4 + Math.sin(ang) * dist;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    } else if (itemKey === 'lightning') {
      ctx.beginPath();
      ctx.moveTo(iconX + 2, iconY - 10);
      ctx.lineTo(iconX - 8, iconY + 2);
      ctx.lineTo(iconX + 2, iconY + 2);
      ctx.lineTo(iconX - 2, iconY + 14);
      ctx.lineTo(iconX + 10, iconY - 2);
      ctx.lineTo(iconX, iconY - 2);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(iconX, iconY + 4, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(itemData.label, slotX + 64, slotY + 52);

    ctx.fillStyle = '#00ffcc';
    ctx.font = '11px sans-serif';
    ctx.fillText('PRESS SPACE', slotX + 64, slotY + 74);
  } else {
    ctx.fillStyle = '#666666';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('ITEM ?', slotX + 64, slotY + 60);
  }

  // Bottom-Right: Speed km/h & Drift/Boost bar & OFF TRACK warning
  const brW = 220;
  const brH = 94;
  const brX = W - brW - 16;
  const brY = H - 110;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  roundRectPath(ctx, brX, brY, brW, brH, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.stroke();

  const speedVal = player ? Math.round(Math.abs(player.speed || 0) * 0.36) : 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(speedVal + ' KM/H', brX + 16, brY + 34);

  // Drift / Boost Bar tiers
  const barX = brX + 16;
  const barY = brY + 46;
  const barW = brW - 32;
  const barH = 12;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  roundRectPath(ctx, barX, barY, barW, barH, 4);
  ctx.fill();

  if (player) {
    let fillRatio = 0;
    let barColor = '#00ffff';
    if (player.boostT > 0) {
      fillRatio = Math.min(1, player.boostT / 3);
      barColor = '#ff3300';
    } else if (player.drifting) {
      fillRatio = Math.min(1, (player.driftCharge || 0) / 60);
      if (fillRatio > 0.8) barColor = '#ff00ff';
      else if (fillRatio > 0.4) barColor = '#ffcc00';
      else barColor = '#00ffff';
    }
    if (fillRatio > 0) {
      ctx.fillStyle = barColor;
      roundRectPath(ctx, barX, barY, barW * fillRatio, barH, 4);
      ctx.fill();
    }
  }

  // Off Track Warning
  if (player && player.surface === 'offroad') {
    ctx.fillStyle = '#ff3333';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('OFF TRACK WARNING', brX + 16, brY + 80);
  } else {
    ctx.fillStyle = '#666666';
    ctx.font = '12px sans-serif';
    ctx.fillText('SURFACE: NORMAL', brX + 16, brY + 80);
  }

  // Centre Message Banner (messageT > 0)
  if (state.message && state.messageT > 0) {
    ctx.save();
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    const msgW = ctx.measureText(state.message).width + 60;
    const msgX = W / 2 - msgW / 2;
    const msgY = H / 2 - 80;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    roundRectPath(ctx, msgX, msgY, msgW, 50, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.fillText(state.message, W / 2, msgY + 33);
    ctx.restore();
  }

  // Countdown big number or GO
  if (state.countdown !== undefined && state.countdown > 0) {
    ctx.save();
    ctx.font = 'bold 80px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 20;
    const countVal = Math.ceil(state.countdown);
    const txt = countVal > 0 ? countVal : 'GO!';
    ctx.fillText(txt, W / 2, H / 2 + 20);
    ctx.restore();
  }

  // Controls hint bottom centre small
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('STEER: A/D OR LEFT/RIGHT | ACCEL: W OR UP | DRIFT: SHIFT | ITEM: SPACE', W / 2, H - 16);

  ctx.restore();
}

export function drawTitle(ctx, state, W, H) {
  ctx.save();

  // Background dark gradient / tint
  ctx.fillStyle = 'rgba(10, 10, 20, 0.85)';
  ctx.fillRect(0, 0, W, H);

  // Translucent Left Panel
  const panelW = 460;
  const panelH = H;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.fillRect(0, 0, panelW, panelH);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, panelW, panelH);

  // CHRONO CIRCUIT huge title
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CHRONO CIRCUIT', 40, 80);

  ctx.fillStyle = '#00ffcc';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('FUTURISTIC ARCADE RACING', 40, 110);

  // Features list
  ctx.fillStyle = '#cccccc';
  ctx.font = '15px sans-serif';
  const features = [
    '- High speed drifting & boost mechanics',
    '- Dynamic item boxes & weapons',
    '- Challenging AI opponents',
    '- Multiple laps and time attack'
  ];
  let fy = 170;
  for (const feat of features) {
    ctx.fillText(feat, 40, fy);
    fy += 30;
  }

  // Controls section
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('CONTROLS', 40, 320);

  ctx.fillStyle = '#aaaaaa';
  ctx.font = '14px sans-serif';
  const controls = [
    'Accelerate: W / Up Arrow',
    'Steer: A/D or Left/Right Arrows',
    'Drift: Shift / Space / J',
    'Use Item: E / K / Space',
    'Pause: P / Escape'
  ];
  let cy = 350;
  for (const c of controls) {
    ctx.fillText(c, 40, cy);
    cy += 26;
  }

  // Pulsing ENTER OR CLICK TO RACE
  const pulse = Math.abs(Math.sin((state.time || 0) * 4));
  ctx.fillStyle = 'rgba(0, 255, 204, ' + (0.5 + pulse * 0.5) + ')';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('ENTER OR CLICK TO RACE', 40, H - 80);

  ctx.restore();
}

export function drawResults(ctx, state, W, H) {
  ctx.save();

  ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
  ctx.fillRect(0, 0, W, H);

  const panelW = 600;
  const panelH = 480;
  const panelX = W / 2 - panelW / 2;
  const panelY = H / 2 - panelH / 2;

  ctx.fillStyle = 'rgba(20, 20, 30, 0.9)';
  roundRectPath(ctx, panelX, panelY, panelW, panelH, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Title: YOU WIN! / FINISHED nth
  const player = state.player;
  const rank = player ? (player.rank || 1) : 1;
  const titleText = rank === 1 ? 'YOU WIN!' : 'FINISHED ' + ordinal(rank);

  ctx.fillStyle = rank === 1 ? '#00ffcc' : '#ffffff';
  ctx.font = 'bold 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(titleText, W / 2, panelY + 50);

  // Table of all results
  const tableX = panelX + 40;
  const tableY = panelY + 80;
  const tableW = panelW - 80;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  roundRectPath(ctx, tableX, tableY, tableW, 30, 6);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('RANK', tableX + 16, tableY + 20);
  ctx.fillText('DRIVER', tableX + 100, tableY + 20);
  ctx.textAlign = 'right';
  ctx.fillText('TIME / GAP', tableX + tableW - 16, tableY + 20);

  const results = state.results || (state.karts ? [...state.karts].sort((a, b) => (a.finishTime || 999) - (b.finishTime || 999)) : []);
  
  let ry = tableY + 45;
  for (let i = 0; i < results.length && i < 8; i++) {
    const k = results[i];
    const isPlayer = k === player;

    if (isPlayer) {
      ctx.fillStyle = 'rgba(0, 255, 204, 0.2)';
      roundRectPath(ctx, tableX, ry - 16, tableW, 28, 4);
      ctx.fill();
    }

    ctx.fillStyle = isPlayer ? '#00ffcc' : '#ffffff';
    ctx.font = isPlayer ? 'bold 14px sans-serif' : '14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(ordinal(i + 1), tableX + 16, ry + 3);
    ctx.fillText(k.name || 'Driver ' + (i + 1), tableX + 100, ry + 3);

    ctx.textAlign = 'right';
    const timeStr = k.finishTime !== undefined && k.finishTime > 0 ? formatTime(k.finishTime) : (k.prog >= state.results[0].prog ? 'DNF' : '+' + Math.max(0.1, (state.results[0].prog - k.prog) / 380).toFixed(1) + 's');
    ctx.fillText(timeStr, tableX + tableW - 16, ry + 3);

    ry += 32;
  }

  // ENTER RACE AGAIN prompt
  const pulse = Math.abs(Math.sin((state.time || 0) * 4));
  ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.6 + pulse * 0.4) + ')';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PRESS ENTER TO RACE AGAIN', W / 2, panelY + panelH - 30);

  ctx.restore();
}
