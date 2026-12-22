import { RACERS, TRACK_HALF, LAPS } from './config.js';
import { pointAt, nearest, surfaceAt, curvatureAt } from './track.js';
import { sfx } from './audio.js';

export function makeKarts(track) {
  const karts = [];
  for (let i = 0; i < 8; i++) {
    const row = Math.floor(i / 2);
    const col = i % 2;
    const s = -36 - row * 66;
    const lat = col === 0 ? -44 : 44;
    const pt = pointAt(track, s);
    const angle = pt.angle;
    const nx = Math.cos(angle + Math.PI / 2);
    const ny = Math.sin(angle + Math.PI / 2);
    const x = pt.x + nx * lat;
    const y = pt.y + ny * lat;

    const racer = RACERS[i];
    const k = {
      idx: i,
      name: racer.name,
      color: racer.color,
      accent: racer.accent,
      isPlayer: i === 0,
      x,
      y,
      vx: 0,
      vy: 0,
      angle,
      speed: 0,
      s,
      lat,
      prog: s,
      lap: 1,
      rank: i + 1,
      surface: 'road',
      drifting: false,
      driftCharge: 0,
      boostT: 0,
      spinT: 0,
      shieldT: 0,
      starT: 0,
      item: null,
      finished: false,
      finishTime: 0,
      skill: racer.skill || 0.9,
      aiOffset: (Math.random() - 0.5) * 30,
      aiTimer: Math.random() * 3,
      itemTimer: 0,
      wheelSpin: 0,
      steerVis: 0,
      rubber: 1.0
    };
    karts.push(k);
  }

  // Swap player (idx 0) with 5th kart (idx 4) to place player mid-pack
  const p0 = { x: karts[0].x, y: karts[0].y, s: karts[0].s, lat: karts[0].lat, prog: karts[0].prog, angle: karts[0].angle, vx: karts[0].vx, vy: karts[0].vy };
  karts[0].x = karts[4].x; karts[0].y = karts[4].y; karts[0].s = karts[4].s; karts[0].lat = karts[4].lat; karts[0].prog = karts[4].prog; karts[0].angle = karts[4].angle;
  karts[4].x = p0.x; karts[4].y = p0.y; karts[4].s = p0.s; karts[4].lat = p0.lat; karts[4].prog = p0.prog; karts[4].angle = p0.angle;

  karts[0].rank = 5;
  karts[4].rank = 1;
  karts[0].isPlayer = true;
  karts[4].isPlayer = false;

  return karts;
}

export function updateKart(state, k, dt, ctrl) {
  if (k.finished) {
    k.speed *= 0.95;
    k.x += k.vx * dt;
    k.y += k.vy * dt;
    return;
  }

  // Timers
  if (k.boostT > 0) k.boostT -= dt;
  if (k.spinT > 0) k.spinT -= dt;
  if (k.shieldT > 0) k.shieldT -= dt;
  if (k.starT > 0) k.starT -= dt;

  // Surface & Speed limits
  const surf = k.surface;
  let maxSpeed = 445 * k.skill;
  if (!k.isPlayer) {
    maxSpeed *= (k.rubber || 1.0);
  }
  if (k.starT > 0 || k.boostT > 0) {
    maxSpeed = 625;
  } else if (surf === 'grass') {
    maxSpeed = 215;
  } else if (surf === 'dirt' || surf === 'oil') {
    maxSpeed = 315;
  }
  if (k.spinT > 0) maxSpeed = 100;

  // Accel / Brake
  let targetSpeed = k.speed;
  if (k.spinT > 0) {
    k.angle += 12 * dt;
    k.speed *= 0.92;
  } else {
    if (ctrl.throttle > 0) {
      targetSpeed += ctrl.throttle * 320 * dt;
      if (targetSpeed > maxSpeed) targetSpeed = Math.max(maxSpeed, targetSpeed - 400 * dt);
    } else if (ctrl.throttle < 0) {
      targetSpeed += ctrl.throttle * 250 * dt;
      if (targetSpeed < -120) targetSpeed = -120;
    } else {
      targetSpeed *= Math.pow(0.5, dt * 2);
    }
    k.speed = targetSpeed;
  }

  // Steering & Drift
  let steerRate = 3.2 * (0.4 + 0.6 * Math.min(1, Math.abs(k.speed) / 400));
  if (k.speed < 0) steerRate *= -1;

  k.steerVis = ctrl.steer;
  let turn = ctrl.steer * steerRate * dt;

  if (ctrl.drift && Math.abs(ctrl.steer) > 0.2 && Math.abs(k.speed) > 185 && surf === 'road') {
    if (!k.drifting) {
      k.drifting = true;
      k.driftCharge = 0;
    }
    turn *= 1.45;
    k.driftCharge += dt;
    if (Math.random() < 0.4) {
      state.particles.push({
        x: k.x - Math.cos(k.angle) * 15,
        y: k.y - Math.sin(k.angle) * 15,
        vx: (Math.random() - 0.5) * 40,
        vy: (Math.random() - 0.5) * 40,
        life: 0.3,
        maxLife: 0.3,
        color: k.driftCharge > 1.2 ? '#00ffff' : (k.driftCharge > 0.55 ? '#ffaa00' : '#ffffff'),
        size: 4,
        kind: 'smoke'
      });
    }
  } else {
    if (k.drifting) {
      if (k.driftCharge > 0.55) {
        k.boostT = k.driftCharge > 1.2 ? 1.4 : 0.8;
        if (k.isPlayer) sfx('boost');
      }
      k.drifting = false;
      k.driftCharge = 0;
    }
  }

  k.angle += turn;

  // Velocity / Grip integration
  const headX = Math.cos(k.angle);
  const headY = Math.sin(k.angle);

  let grip = 12.0;
  if (k.drifting) grip = 2.5;
  if (surf === 'grass' || surf === 'dirt') grip = 4.0;

  const desVx = headX * k.speed;
  const desVy = headY * k.speed;
  k.vx += (desVx - k.vx) * Math.min(1, grip * dt);
  k.vy += (desVy - k.vy) * Math.min(1, grip * dt);

  k.x += k.vx * dt;
  k.y += k.vy * dt;

  k.wheelSpin = k.speed;

  // Nearest track position
  const near = nearest(state.track, k.x, k.y);
  const oldS = k.s;
  k.s = near.s;
  k.lat = near.lat;
  k.surface = surfaceAt(state.track, k.x, k.y, near);

  // Unwrap prog
  let ds = k.s - oldS;
  if (ds > state.track.length * 0.5) ds -= state.track.length;
  if (ds < -state.track.length * 0.5) ds += state.track.length;
  k.prog += ds;

  k.lap = Math.floor(k.prog / state.track.length) + 1;

  if (!k.finished && k.prog >= LAPS * state.track.length) {
    k.finished = true;
    k.finishTime = state.time;
    if (k.isPlayer) {
      sfx('goal');
    }
  }
}

export function aiControl(state, k, dt) {
  k.aiTimer -= dt;
  if (k.aiTimer <= 0) {
    k.aiTimer = 1.5 + Math.random() * 2.0;
    k.aiOffset = (Math.random() - 0.5) * 35;
  }

  // Rubber-banding
  if (state.player) {
    const diff = state.player.prog - k.prog;
    if (diff > 150) k.rubber = 1.08;
    else if (diff < -150) k.rubber = 0.93;
    else k.rubber = 1.0;
  }

  const lookAhead = 150 + Math.abs(k.speed) * 0.38;
  const target = pointAt(state.track, k.s + lookAhead, k.aiOffset);
  const dx = target.x - k.x;
  const dy = target.y - k.y;
  const targetAngle = Math.atan2(dy, dx);

  let angleDiff = targetAngle - k.angle;
  while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
  while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

  let steer = Math.max(-1, Math.min(1, angleDiff * 2.5));

  const curv = Math.abs(curvatureAt(state.track, k.s + 50));
  let throttle = 1.0;
  if (curv > 0.003 && Math.abs(angleDiff) > 0.4) {
    throttle = 0.6;
  }
  if (Math.abs(angleDiff) > 1.2) {
    throttle = 0.2;
  }

  let drift = false;
  if (curv > 0.0025 && Math.abs(k.speed) > 220 && Math.abs(steer) > 0.4) {
    drift = true;
  }

  // Item usage AI
  if (k.item) {
    k.itemTimer += dt;
    if (k.itemTimer > 1.5 + Math.random() * 2.0) {
      k.itemTimer = 0;
      if (k.item === 'bomb' || k.item === 'shell' || k.item === 'mushroom' || k.item === 'star' || k.item === 'shield') {
        state.pendingItemUse = k;
      }
    }
  }

  return { throttle, steer, drift };
}

export function collideKarts(state) {
  const karts = state.karts;
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i];
      const b = karts[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const minDist = 32;

      if (dist < minDist && dist > 0) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = (minDist - dist) * 0.5;

        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;

        // Velocity exchange
        const avx = a.vx, avy = a.vy;
        a.vx = b.vx * 0.8 + avx * 0.2;
        a.vy = b.vy * 0.8 + avy * 0.2;
        b.vx = avx * 0.8 + b.vx * 0.2;
        b.vy = avy * 0.8 + b.vy * 0.2;

        // Star collision
        if (a.starT > 0 && b.starT <= 0 && b.shieldT <= 0) {
          b.spinT = 1.2;
          if (b.isPlayer) sfx('spin');
        } else if (b.starT > 0 && a.starT <= 0 && a.shieldT <= 0) {
          a.spinT = 1.2;
          if (a.isPlayer) sfx('spin');
        }

        if (a.isPlayer || b.isPlayer) {
          state.shake = Math.max(state.shake, 0.2);
        }
      }
    }
  }
}

export function updateRanks(state) {
  state.karts.sort((a, b) => {
    if (a.finished && b.finished) {
      return a.finishTime - b.finishTime;
    }
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.prog - a.prog;
  });

  for (let i = 0; i < state.karts.length; i++) {
    state.karts[i].rank = i + 1;
  }

  state.results = [...state.karts];
}
