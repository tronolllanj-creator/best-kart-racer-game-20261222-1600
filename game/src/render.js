import { WORLD, TRACK_HALF, SHORTCUT } from './config.js';
import { pointAt } from './track.js';

let decorCache = null;
const DECOR_SEED = 1337;

function seededRandom(seed) {
  let x = Math.sin(seed++) * 10000;
  return x - Math.floor(x);
}

function initDecor(track) {
  if (decorCache) return decorCache;
  const items = [];
  let seed = DECOR_SEED;
  const pts = track.pts;
  
  // Generate candidates in WORLD bounds, keep if far enough from track
  for (let i = 0; i < 350; i++) {
    const x = 80 + seededRandom(seed++) * (WORLD.w - 160);
    const y = 80 + seededRandom(seed++) * (WORLD.h - 160);
    
    // Check distance to track pts (every 6th point)
    let tooClose = false;
    for (let j = 0; j < pts.length; j += 6) {
      const p = pts[j];
      const dx = x - p.x;
      const dy = y - p.y;
      if (dx * dx + dy * dy < (TRACK_HALF + 55) * (TRACK_HALF + 55)) {
        tooClose = true;
        break;
      }
    }
    
    // Avoid pond center (1350, 950)
    const pdx = x - 1350;
    const pdy = y - 950;
    if (pdx * pdx / (280 * 280) + pdy * pdy / (180 * 180) < 1) {
      tooClose = true;
    }

    if (!tooClose) {
      const types = ['tree', 'palm', 'flower', 'tyres', 'cone'];
      const type = types[Math.floor(seededRandom(seed++) * types.length)];
      items.push({ x, y, type, rot: seededRandom(seed++) * Math.PI * 2 });
    }
  }
  decorCache = items;
  return decorCache;
}

function getViewBounds(cam, W, H) {
  const hw = (W / 2) / cam.scale;
  const hh = (H / 2) / cam.scale;
  return {
    left: cam.x - hw - 100,
    right: cam.x + hw + 100,
    top: cam.y - hh - 100,
    bottom: cam.y + hh + 100
  };
}

export function drawWorld(ctx, state, W, H) {
  const cam = state.camera;
  const vb = getViewBounds(cam, W, H);
  
  ctx.save();
  // Camera transform with shake
  const shakeX = state.shake ? (Math.random() - 0.5) * state.shake * 10 : 0;
  const shakeY = state.shake ? (Math.random() - 0.5) * state.shake * 10 : 0;
  
  ctx.translate(W / 2 + shakeX, H / 2 + shakeY);
  ctx.scale(cam.scale, cam.scale);
  ctx.translate(-cam.x, -cam.y);
  
  // 1. Grass & Terrain
  ctx.fillStyle = '#3f8227';
  ctx.fillRect(vb.left, vb.top, vb.right - vb.left, vb.bottom - vb.top);
  
  // Grass mowing stripes vertical bands
  ctx.fillStyle = 'rgba(0,0,0,0.03)';
  const stripeWidth = 60;
  const startX = Math.floor(vb.left / stripeWidth) * stripeWidth;
  for (let x = startX; x < vb.right; x += stripeWidth * 2) {
    ctx.fillRect(x, vb.top, stripeWidth, vb.bottom - vb.top);
  }
  
  // Soft patches
  ctx.fillStyle = '#52943c';
  ctx.beginPath();
  ctx.ellipse(600, 500, 200, 120, 0.4, 0, Math.PI * 2);
  ctx.ellipse(2100, 1400, 250, 150, -0.6, 0, Math.PI * 2);
  ctx.fill();
  
  // Pond ellipse infield around (1350,950)
  ctx.fillStyle = '#2973b7';
  ctx.strokeStyle = '#1d5489';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(1350, 950, 260, 160, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  
  // Sand patches
  ctx.fillStyle = '#c2b280';
  ctx.beginPath();
  ctx.ellipse(400, 1500, 110, 70, 0.8, 0, Math.PI * 2);
  ctx.ellipse(2200, 500, 90, 60, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Dirt shortcut thick line between computed endpoints
  if (state.track) {
    const ep1 = pointAt(state.track, SHORTCUT.aF * state.track.length, 0);
    const ep2 = pointAt(state.track, SHORTCUT.bF * state.track.length, 0);
    ctx.strokeStyle = '#8b5a2b';
    ctx.lineWidth = SHORTCUT.width * 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ep1.x, ep1.y);
    ctx.lineTo(ep2.x, ep2.y);
    ctx.stroke();

    // Dashed centre line on shortcut
    ctx.strokeStyle = '#c49a6c';
    ctx.lineWidth = 4;
    ctx.setLineDash([15, 15]);
    ctx.beginPath();
    ctx.moveTo(ep1.x, ep1.y);
    ctx.lineTo(ep2.x, ep2.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineCap = 'butt';
  }

  // 2. Track
  const pts = state.track.pts;
  
  // Red/White Kerbs
  ctx.strokeStyle = '#d93838';
  ctx.lineWidth = TRACK_HALF * 2 + 24;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.closePath();
  ctx.stroke();

  // White dashes overlay same path for kerb effect
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = TRACK_HALF * 2 + 24;
  ctx.setLineDash([46, 46]);
  ctx.beginPath();
  pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);

  // Asphalt
  ctx.strokeStyle = '#3a4152';
  ctx.lineWidth = TRACK_HALF * 2;
  ctx.beginPath();
  pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.closePath();
  ctx.stroke();

  // Subtle inner shading
  ctx.strokeStyle = 'rgba(0,0,0,0.2)';
  ctx.lineWidth = TRACK_HALF * 2 - 8;
  ctx.beginPath();
  pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.closePath();
  ctx.stroke();

  // White edge lines via offset paths
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  
  // Left edge
  ctx.beginPath();
  pts.forEach((p, idx) => {
    const nx = p.x + p.nx * TRACK_HALF;
    const ny = p.y + p.ny * TRACK_HALF;
    idx === 0 ? ctx.moveTo(nx, ny) : ctx.lineTo(nx, ny);
  });
  ctx.closePath();
  ctx.stroke();

  // Right edge
  ctx.beginPath();
  pts.forEach((p, idx) => {
    const nx = p.x - p.nx * TRACK_HALF;
    const ny = p.y - p.ny * TRACK_HALF;
    idx === 0 ? ctx.moveTo(nx, ny) : ctx.lineTo(nx, ny);
  });
  ctx.closePath();
  ctx.stroke();

  // Dashed centre line along pts
  ctx.strokeStyle = '#f1c40f';
  ctx.lineWidth = 4;
  ctx.setLineDash([30, 30]);
  ctx.beginPath();
  pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);

  // 3. Start Checkered Band & Grid Slots & Gantry
  const startPt = pointAt(state.track, 0, 0);
  ctx.save();
  ctx.translate(startPt.x, startPt.y);
  ctx.rotate(Math.atan2(startPt.ty, startPt.tx));
  
  // Grid slots behind start
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  for (let g = 1; g <= 6; g++) {
    ctx.strokeRect(-g * 45 - 20, -TRACK_HALF + 10, 35, TRACK_HALF * 2 - 20);
  }

  // Checkered band (8x2 cells)
  const cols = 8;
  const rows = 2;
  const cellW = (TRACK_HALF * 2) / cols;
  const cellH = 10;
  ctx.translate(0, -TRACK_HALF);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#111111';
      ctx.fillRect(c * cellW - 40, r * cellH, cellW, cellH);
    }
  }
  ctx.restore();

  // Gantry at s=10
  const gantryPt = pointAt(state.track, 10, 0);
  ctx.save();
  ctx.translate(gantryPt.x, gantryPt.y);
  const gantryAngle = Math.atan2(gantryPt.ty, gantryPt.tx);
  ctx.rotate(gantryAngle);
  
  ctx.fillStyle = '#2c3e50';
  ctx.fillRect(-TRACK_HALF - 12, -8, 12, 120);
  ctx.fillRect(TRACK_HALF, -8, 12, 120);
  ctx.fillRect(-TRACK_HALF - 24, -28, TRACK_HALF * 2 + 48, 28);
  
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CHRONO CIRCUIT', 0, -10);
  ctx.restore();

  // 4. Boost Pads
  if (state.boostPads) {
    state.boostPads.forEach(bp => {
      ctx.save();
      ctx.translate(bp.x, bp.y);
      ctx.rotate(bp.angle);
      ctx.fillStyle = '#e67e22';
      ctx.strokeStyle = '#d35400';
      ctx.lineWidth = 2;
      ctx.fillRect(-18, -12, 36, 24);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-10, -6);
      ctx.lineTo(0, -10);
      ctx.lineTo(10, -6);
      ctx.lineTo(5, -2);
      ctx.lineTo(0, -5);
      ctx.lineTo(-5, -2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
  }

  // 5. Decor (Cull outside view)
  const decor = initDecor(state.track);
  decor.forEach(d => {
    if (d.x < vb.left || d.x > vb.right || d.y < vb.top || d.y > vb.bottom) return;
    ctx.save();
    ctx.translate(d.x, d.y);
    if (d.type === 'tree') {
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(0, 15, 22, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(-5, -5, 10, 20);
      ctx.fillStyle = '#27ae60';
      ctx.beginPath();
      ctx.arc(0, -15, 20, 0, Math.PI * 2);
      ctx.arc(-12, -5, 15, 0, Math.PI * 2);
      ctx.arc(12, -5, 15, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.type === 'palm') {
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(0, 15, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a0522d';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 15);
      ctx.quadraticCurveTo(5, -10, 15, -35);
      ctx.stroke();
      ctx.strokeStyle = '#2ecc71';
      ctx.lineWidth = 4;
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.translate(15, -35);
        ctx.rotate((i - 2) * 0.5);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(15, -10, 25, 5);
        ctx.stroke();
        ctx.restore();
      }
    } else if (d.type === 'flower') {
      ctx.fillStyle = '#e74c3c';
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.rotate(i * ((Math.PI * 2) / 5));
        ctx.beginPath();
        ctx.arc(6, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#f1c40f';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.type === 'tyres') {
      ctx.fillStyle = '#222222';
      ctx.strokeStyle = '#444444';
      ctx.lineWidth = 3;
      [ {x:0, y:0}, {x:14, y:8}, {x:-12, y:6} ].forEach(pos => {
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    } else if (d.type === 'cone') {
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(0, 12, 10, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e67e22';
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.lineTo(-8, 10);
      ctx.lineTo(8, 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-5, 0, 10, 3);
    }
    ctx.restore();
  });

  // Grandstand near start outside road
  const gsPt = pointAt(state.track, -60, TRACK_HALF + 120);
  ctx.save();
  ctx.translate(gsPt.x, gsPt.y);
  ctx.rotate(Math.atan2(gsPt.ty, gsPt.tx));
  ctx.fillStyle = '#7f8c8d';
  ctx.fillRect(-80, -20, 160, 40);
  ctx.fillStyle = '#e74c3c';
  ctx.fillRect(-80, -35, 160, 15);
  // Crowd dots
  ctx.fillStyle = '#f39c12';
  for (let cx = -70; cx < 70; cx += 10) {
    ctx.beginPath();
    ctx.arc(cx, -10, 3, 0, Math.PI * 2);
    ctx.arc(cx + 4, 5, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 6. Item Boxes
  if (state.boxes) {
    state.boxes.forEach(b => {
      if (!b.active) return;
      ctx.save();
      const bob = Math.sin(state.time * 6 + (b.phase || 0)) * 5;
      ctx.translate(b.x, b.y + bob);
      ctx.rotate(state.time * 2);
      ctx.fillStyle = '#f1c40f';
      ctx.strokeStyle = '#d4ac0d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-14, -14, 28, 28, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, 0);
      ctx.restore();
    });
  }

  // 7. Bombs
  if (state.bombs) {
    state.bombs.forEach(bomb => {
      ctx.save();
      ctx.translate(bomb.x, bomb.y);
      ctx.fillStyle = '#27ae60';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c0392b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.quadraticCurveTo(8, -20, 12, -18);
      ctx.stroke();
      ctx.restore();
    });
  }

  // 8. Particles
  if (state.particles) {
    state.particles.forEach(p => {
      ctx.save();
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      if (p.kind === 'smoke') {
        ctx.fillStyle = p.color || '#bdc3c7';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size || 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'flame') {
        ctx.fillStyle = p.color || '#e67e22';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size || 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'confetti') {
        ctx.fillStyle = p.color || '#3498db';
        ctx.fillRect(p.x, p.y, p.size || 8, p.size || 4);
      } else if (p.kind === 'spark') {
        ctx.strokeStyle = p.color || '#f1c40f';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.1, p.y - p.vy * 0.1);
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  // 9. Karts (sorted by y)
  if (state.karts) {
    const sortedKarts = [...state.karts].sort((a, b) => a.y - b.y);
    sortedKarts.forEach(k => {
      ctx.save();
      ctx.translate(k.x, k.y);
      
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(0, 6, 26, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(k.angle);

      // Shield bubble
      if (k.shieldT > 0) {
        ctx.strokeStyle = '#3498db';
        ctx.lineWidth = 3;
        ctx.fillStyle = 'rgba(52, 152, 219, 0.2)';
        ctx.beginPath();
        ctx.arc(0, 0, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Star ring
      if (k.starT > 0) {
        ctx.strokeStyle = '#f1c40f';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 42, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Spin stars
      if (k.spinT > 0) {
        ctx.fillStyle = '#e74c3c';
        for (let s = 0; s < 3; s++) {
          ctx.save();
          ctx.rotate(state.time * 10 + s * ((Math.PI * 2) / 3));
          ctx.fillRect(35, 0, 8, 8);
          ctx.restore();
        }
      }

      // Boost flames
      if (k.boostT > 0 || k.starT > 0) {
        ctx.fillStyle = '#e67e22';
        ctx.beginPath();
        ctx.moveTo(-28, -8);
        ctx.lineTo(-45 + Math.random() * 10, 0);
        ctx.lineTo(-28, 8);
        ctx.closePath();
        ctx.fill();
      }

      // Wheels
      ctx.fillStyle = '#111111';
      ctx.fillRect(-18, -18, 14, 8);
      ctx.fillRect(-18, 10, 14, 8);
      ctx.fillRect(8, -18, 14, 8);
      ctx.fillRect(8, 10, 14, 8);

      // Body rounded rect 54x30
      ctx.fillStyle = k.color || '#e74c3c';
      ctx.strokeStyle = '#2c3e50';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-27, -15, 54, 30, 10);
      ctx.fill();
      ctx.stroke();

      // Accent stripe
      ctx.fillStyle = k.accent || '#ffffff';
      ctx.fillRect(-10, -15, 10, 30);

      // Nose
      ctx.fillStyle = '#2c3e50';
      ctx.beginPath();
      ctx.moveTo(27, -8);
      ctx.lineTo(35, 0);
      ctx.lineTo(27, 8);
      ctx.closePath();
      ctx.fill();

      // Seat
      ctx.fillStyle = '#34495e';
      ctx.fillRect(-10, -10, 12, 20);

      // Helmet circle + visor
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-2, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2980b9';
      ctx.fillRect(0, -4, 6, 8);

      // Spoiler
      ctx.fillStyle = k.accent || '#ffffff';
      ctx.fillRect(-27, -16, 6, 32);

      ctx.restore();

      // Name tag for rivals
      if (!k.isPlayer && k.name) {
        ctx.save();
        ctx.translate(k.x, k.y - 35);
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.roundRect(-20, -10, 40, 18, 4);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(k.name, 0, -1);
        ctx.restore();
      }

      // Bouncing triangle marker over player
      if (k.isPlayer) {
        ctx.save();
        const bounce = Math.sin(state.time * 8) * 6;
        ctx.translate(k.x, k.y - 45 + bounce);
        ctx.fillStyle = '#f1c40f';
        ctx.beginPath();
        ctx.moveTo(0, 10);
        ctx.lineTo(-8, -4);
        ctx.lineTo(8, -4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    });
  }

  ctx.restore();
}
