import { LAPS, BOOST_PADS, TRACK_HALF } from './config.js';
import { buildTrack, pointAt } from './track.js';
import { attachInput, axis, clearKeys } from './input.js';
import { initAudio, sfx, setEngine, toggleMute } from './audio.js';
import { makeItemBoxes, updateItems, useItem } from './items.js';
import { makeKarts, updateKart, aiControl, collideKarts, updateRanks } from './karts.js';
import { drawWorld } from './render.js';
import { drawHUD, drawTitle, drawResults } from './hud.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const WORLD = { w: 2700, h: 1950 };

const state = {
  mode: 'title',
  paused: false,
  time: 0,
  countdown: 0,
  message: '',
  messageT: 0,
  shot: null,
  muted: false,
  track: null,
  karts: [],
  player: null,
  boxes: [],
  bombs: [],
  particles: [],
  camera: { x: WORLD.w / 2, y: WORLD.h / 2, scale: 1 },
  results: [],
  shake: 0,
  boostPads: [],
  bestLap: null
};

let lastTime = performance.now();
let lapStart = 0;
let prevLap = 1;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function placeKart(k, prog, lat, angleOffset) {
  const pt = pointAt(state.track, prog, lat);
  k.x = pt.x;
  k.y = pt.y;
  k.angle = pt.angle + angleOffset;
  k.s = ((prog % state.track.length) + state.track.length) % state.track.length;
  k.prog = prog;
  k.lap = clamp(Math.floor(prog / state.track.length) + 1, 1, LAPS);
  k.vx = Math.cos(k.angle) * (k.speed || 0);
  k.vy = Math.sin(k.angle) * (k.speed || 0);
}

function resetRace() {
  state.track = buildTrack();
  state.karts = makeKarts(state.track);
  state.player = state.karts.find(k => k.isPlayer);
  state.boxes = makeItemBoxes(state.track);
  state.boostPads = BOOST_PADS.map(p => {
    const pt = pointAt(state.track, p.f * state.track.length, p.lat);
    return { x: pt.x, y: pt.y, angle: pt.angle };
  });
  state.bombs = [];
  state.particles = [];
  state.time = 0;
  state.message = '';
  state.results = [];
  state.bestLap = null;
  lapStart = 0;
  prevLap = 1;
  if (state.player) {
    state.camera.x = state.player.x;
    state.camera.y = state.player.y;
  }
}

function startRace() {
  resetRace();
  state.mode = 'countdown';
  state.countdown = 3.4;
  state.message = '';
  state.messageT = 0;
}

const urlParams = new URLSearchParams(window.location.search);
state.shot = urlParams.get('shot');

if (state.shot) {
  resetRace();
  const trk = state.track;
  const L = trk.length;
  if (state.shot === 'grid') {
    state.mode = 'countdown';
    state.countdown = 3;
    state.message = 'CHRONO CIRCUIT';
    state.messageT = 999;
    const pt = pointAt(trk, -30, 0);
    state.camera.x = pt.x;
    state.camera.y = pt.y;
    state.camera.scale = 0.86;
  } else if (state.shot === 'drift') {
    state.mode = 'race';
    // Rivals at .34L
    state.karts.forEach((k, i) => {
      if (!k.isPlayer) {
        const latOffset = (i % 2 === 0 ? 1 : -1) * (70 + (i * 35) % 70);
        placeKart(k, 0.34 * L, latOffset, 0);
      }
    });
    if (state.player) {
      placeKart(state.player, 0.34 * L, 10, 0.32);
      state.player.drifting = true;
      state.player.driftCharge = 0.9;
      state.player.item = 'boost';
      state.player.speed = 380;
      state.player.lap = 2;
    }
    state.time = 74.3;
    state.message = 'DRIFT BOOST READY!';
    state.messageT = 999;
    // spawn smoke+flame behind player
    if (state.player) {
      for (let i = 0; i < 15; i++) {
        state.particles.push({
          x: state.player.x - Math.cos(state.player.angle) * (15 + i * 3),
          y: state.player.y - Math.sin(state.player.angle) * (15 + i * 3),
          vx: (Math.random() - 0.5) * 20,
          vy: (Math.random() - 0.5) * 20,
          life: Math.random() * 0.5 + 2.5,
          maxLife: 0.7,
          color: Math.random() > 0.5 ? '#ffaa00' : '#888888',
          size: Math.random() * 4 + 2,
          kind: 'smoke'
        });
      }
    }
    updateRanks(state);
    if (state.player) state.player.rank = 3;
  } else if (state.shot === 'items') {
    state.mode = 'race';
    const progVal = 2 * L + 0.62 * L;
    state.karts.forEach((k, i) => {
      placeKart(k, progVal - i * 40, ((i % 2) * 88 - 44), 0);
    });
    if (state.player) {
      state.player.prog = progVal;
      state.player.lap = 3;
      state.player.shieldT = 5;
      state.player.item = 'bomb';
      state.player.rank = 2;
    }
    const rival = state.karts.find(k => !k.isPlayer);
    if (rival) rival.boostT = 1;
    state.bombs.push({
      x: state.track.pts[Math.floor(0.65 * trk.pts.length)].x,
      y: state.track.pts[Math.floor(0.65 * trk.pts.length)].y,
      arm: 10
    });
    state.message = 'FINAL LAP!';
    state.messageT = 999;
    updateRanks(state);
  } else if (state.shot === 'finish') {
    state.mode = 'finished';
    if (state.player) {
      placeKart(state.player, LAPS * L + 40, 0, 0);
      state.player.finished = true;
      state.player.finishTime = 168.4;
      state.player.rank = 1;
    }
    state.karts.forEach((k, i) => {
      if (!k.isPlayer) {
        placeKart(k, LAPS * L - 120 - i * 90, (i - 1) * 60, 0);
        k.lap = 3;
      }
    });
    state.time = 168.4;
    state.results = [...state.karts].sort((a, b) => a.rank - b.rank);
    state.message = 'VICTORY!';
    state.messageT = 999;
    for (let i = 0; i < 40; i++) {
      state.particles.push({
        x: WORLD.w * Math.random(),
        y: WORLD.h * Math.random(),
        vx: (Math.random() - 0.5) * 50,
        vy: -Math.random() * 80 - 20,
        life: Math.random() * 2 + 1,
        maxLife: 3,
        color: ['#ff3333', '#33ff33', '#3333ff', '#ffff33'][Math.floor(Math.random() * 4)],
        size: Math.random() * 6 + 3,
        kind: 'confetti'
      });
    }
  }
}

attachInput(action => {
  try { initAudio(); } catch (e) {}
  if (action === 'item') {
    if (state.mode === 'race' && state.player) {
      useItem(state, state.player);
    }
  } else if (action === 'start') {
    if (state.mode === 'title' || state.mode === 'finished') {
      startRace();
    } else if (state.mode === 'race') {
      state.paused = !state.paused;
    }
  } else if (action === 'restart') {
    startRace();
  } else if (action === 'mute') {
    state.muted = toggleMute();
  }
});

window.addEventListener('click', () => {
  try { initAudio(); } catch (e) {}
  if (state.mode === 'title' || state.mode === 'finished') {
    startRace();
  }
});

function update(dt) {
  if (state.shot) {
    if (state.mode !== 'finished') {
      state.time += dt;
    }
    state.particles.forEach(p => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    });
    state.particles = state.particles.filter(p => p.life > 0);
    return;
  }

  if (state.messageT > 0 && state.messageT !== 999) {
    state.messageT -= dt;
    if (state.messageT <= 0) state.message = '';
  }

  if (state.mode === 'title') {
    const pt = pointAt(state.track, -60 + state.time * 20, 0);
    state.camera.x = pt.x;
    state.camera.y = pt.y;
    state.time += dt;
    return;
  }

  if (state.mode === 'countdown') {
    const prevInt = Math.ceil(state.countdown);
    state.countdown -= dt;
    const currInt = Math.ceil(state.countdown);
    if (currInt !== prevInt && currInt > 0) {
      try { sfx('count'); } catch (e) {}
    }
    if (state.countdown <= 0) {
      state.mode = 'race';
      state.message = 'GO!';
      state.messageT = 1.5;
      try { sfx('go'); } catch (e) {}
    }
    return;
  }

  if (state.paused) return;

  if (state.mode === 'race') {
    state.time += dt;

    if (state.player) {
      if (state.player.pendingItemUse) {
        useItem(state, state.player);
        state.player.pendingItemUse = false;
      }
      updateKart(state, state.player, dt, axis());
    }

    state.karts.forEach(k => {
      if (!k.isPlayer) {
        if (k.pendingItemUse) {
          useItem(state, k);
          k.pendingItemUse = false;
        }
        const ctrl = aiControl(state, k, dt);
        updateKart(state, k, dt, ctrl);
      }
    });

    collideKarts(state);
    updateItems(state, dt);

    // Boost pads check
    state.karts.forEach(k => {
      state.boostPads.forEach(pad => {
        const dx = k.x - pad.x;
        const dy = k.y - pad.y;
        if (dx * dx + dy * dy < 46 * 46) {
          k.boostT = Math.max(k.boostT, 0.9);
        }
      });
    });

    updateRanks(state);

    if (state.player) {
      if (state.player.lap > prevLap) {
        prevLap = state.player.lap;
        const lapTime = state.time - lapStart;
        lapStart = state.time;
        if (!state.bestLap || lapTime < state.bestLap) {
          state.bestLap = lapTime;
        }
        if (state.player.lap === 2) {
          state.message = 'LAP 2';
          state.messageT = 2;
        } else if (state.player.lap === 3) {
          state.message = 'FINAL LAP!';
          state.messageT = 2;
        }
      }

      if (state.player.finished && state.mode !== 'finished') {
        state.mode = 'finished';
        state.results = [...state.karts].sort((a, b) => a.rank - b.rank);
        try { sfx('finish'); } catch (e) {}
        state.message = 'VICTORY!';
        state.messageT = 999;
        for (let i = 0; i < 50; i++) {
          state.particles.push({
            x: WORLD.w * Math.random(),
            y: WORLD.h * Math.random(),
            vx: (Math.random() - 0.5) * 60,
            vy: -Math.random() * 100 - 20,
            life: Math.random() * 2.5 + 1,
            maxLife: 3.5,
            color: ['#ff3333', '#33ff33', '#3333ff', '#ffff33', '#ff33ff'][Math.floor(Math.random() * 5)],
            size: Math.random() * 6 + 3,
            kind: 'confetti'
          });
        }
      }
    }
  } else if (state.mode === 'finished') {
    state.karts.forEach(k => {
      if (!k.finished) {
        const ctrl = aiControl(state, k, dt);
        updateKart(state, k, dt, ctrl);
      }
    });
  }

  // Particles update
  state.particles.forEach(p => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  });
  state.particles = state.particles.filter(p => p.life > 0);

  // Camera follow player smoothed + velocity lookahead
  if (state.player) {
    const targetX = state.player.x + Math.cos(state.player.angle) * 60;
    const targetY = state.player.y + Math.sin(state.player.angle) * 60;
    state.camera.x += (targetX - state.camera.x) * Math.min(1, dt * 5);
    state.camera.y += (targetY - state.camera.y) * Math.min(1, dt * 5);
  }

  const W = window.innerWidth;
  const H = window.innerHeight;
  state.camera.scale = clamp(Math.min(W / 1250, H / 700), 0.6, 1.12);

  if (state.shake > 0) {
    state.shake = Math.max(0, state.shake - dt * 2);
  }

  if (state.player) {
    const speedRatio = clamp(Math.abs(state.player.speed) / 350, 0, 1);
    try {
      setEngine(speedRatio, state.player.drifting, state.mode === 'race');
    } catch (e) {}
  } else {
    try { setEngine(0, false, false); } catch (e) {}
  }

  if (status && state.player) {
    status.textContent = `Lap: ${state.player.lap}/${LAPS} | Pos: ${state.player.rank}/${state.karts.length}`;
  }
}

function render() {
  const W = window.innerWidth;
  const H = window.innerHeight;

  if (canvas.width !== Math.floor(W * Math.min(window.devicePixelRatio || 1, 1.5)) ||
      canvas.height !== Math.floor(H * Math.min(window.devicePixelRatio || 1, 1.5))) {
    canvas.width = Math.floor(W * Math.min(window.devicePixelRatio || 1, 1.5));
    canvas.height = Math.floor(H * Math.min(window.devicePixelRatio || 1, 1.5));
  }

  if(state.shot&&state.shot!=='grid'&&state.player){state.camera.x=state.player.x;state.camera.y=state.player.y;}ctx.clearRect(0,0,W,H);

  drawWorld(ctx, state, W, H);

  if (state.mode === 'title') {
    drawHUD(ctx, state, W, H);
    drawTitle(ctx, state, W, H);
  } else {
    drawHUD(ctx, state, W, H);
    if (state.mode === 'finished') {
      drawResults(ctx, state, W, H);
    }
  }
}

function loop(timestamp) {
  let dt = (timestamp - lastTime) / 1000;
  lastTime = timestamp;
  if (dt > 0.033) dt = 0.033;
  if (isNaN(dt)) dt = 0.016;

  update(dt);
  render();

  requestAnimationFrame(loop);
}

if (!state.shot) {
  resetRace();
}

requestAnimationFrame(timestamp => {
  lastTime = timestamp;
  requestAnimationFrame(loop);
});

window.__game = state;
window.__shotReady = true;
