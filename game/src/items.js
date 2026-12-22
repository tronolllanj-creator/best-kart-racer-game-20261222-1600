import { ITEM_BOX_FRACTIONS, ITEM_INFO } from './config.js';
import { pointAt } from './track.js';
import { sfx } from './audio.js';

export function makeItemBoxes(track) {
  const boxes = [];
  for (const frac of ITEM_BOX_FRACTIONS) {
    for (const lat of [-48, 0, 48]) {
      const pt = pointAt(track, frac * track.length, lat);
      boxes.push({
        x: pt.x,
        y: pt.y,
        s: frac,
        lat: lat,
        active: true,
        timer: 0,
        phase: Math.random() * Math.PI * 2
      });
    }
  }
  return boxes;
}

export function grantItem(state, kart) {
  const rank = kart.rank || 1;
  let pool = [];
  if (rank <= 2) {
    pool = ['shield', 'shield', 'bomb', 'bomb', 'boost'];
  } else if (rank <= 4) {
    pool = ['boost', 'boost', 'shield', 'bomb', 'star'];
  } else {
    pool = ['boost', 'boost', 'star', 'star', 'bomb'];
  }
  const label = pool[Math.floor(Math.random() * pool.length)];
  kart.item = label;
  sfx('pickup');
  if (kart.isPlayer) {
    state.message = 'ITEM: ' + label.toUpperCase();
    state.messageT = 2.2;
  }
}

export function useItem(state, kart) {
  if (!kart.item) return;
  const item = kart.item;
  kart.item = null;
  sfx(item === 'boost' ? 'boost' : item === 'star' ? 'star' : item === 'shield' ? 'shield' : 'bomb');

  if (item === 'boost') {
    kart.boostT = Math.max(kart.boostT, 2.2);
  } else if (item === 'shield') {
    kart.shieldT = 8.0;
  } else if (item === 'star') {
    kart.starT = 6.0;
    kart.boostT = Math.max(kart.boostT, 6.0);
  } else if (item === 'bomb') {
    const backDist = -55;
    const bx = kart.x + Math.cos(kart.angle) * backDist;
    const by = kart.y + Math.sin(kart.angle) * backDist;
    state.bombs.push({
      x: bx,
      y: by,
      owner: kart.idx,
      timer: 0,
      arm: 0.8
    });
  }

  for (let i = 0; i < 12; i++) {
    const angle = Math.random() * Math.PI * 2;
    const spd = 1 + Math.random() * 3;
    state.particles.push({
      x: kart.x,
      y: kart.y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      life: 0,
      maxLife: 0.4 + Math.random() * 0.3,
      color: item === 'star' ? '#ffff00' : item === 'shield' ? '#00ffff' : '#ff8800',
      size: 3 + Math.random() * 3,
      kind: 'spark'
    });
  }
}

export function updateItems(state, dt) {
  for (const box of state.boxes) {
    if (!box.active) {
      box.timer -= dt;
      if (box.timer <= 0) {
        box.active = true;
      }
    }
  }

  for (const kart of state.karts) {
    if (kart.finished) continue;
    if (!kart.item) {
      for (const box of state.boxes) {
        if (!box.active) continue;
        const dx = kart.x - box.x;
        const dy = kart.y - box.y;
        if (dx * dx + dy * dy < 44 * 44) {
          box.active = false;
          box.timer = 6.0;
          grantItem(state, kart);
          break;
        }
      }
    }
  }

  for (let i = state.bombs.length - 1; i >= 0; i--) {
    const bomb = state.bombs[i];
    bomb.timer += dt;
    if (bomb.arm > 0) {
      bomb.arm -= dt;
    } else {
      for (const kart of state.karts) {
        if (kart.finished) continue;
        if (kart.idx === bomb.owner && bomb.timer < 0.3) continue;
        const dx = kart.x - bomb.x;
        const dy = kart.y - bomb.y;
        if (dx * dx + dy * dy < 48 * 48) {
          bomb.timer = 999;
          if (kart.shieldT > 0) {
            kart.shieldT = 0;
            sfx('shield');
          } else if (kart.starT > 0) {
            // Immune
          } else {
            kart.spinT = 1.15;
            kart.vx *= 0.5;
            kart.vy *= 0.5;
            sfx('spin');
          }
          for (let p = 0; p < 16; p++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 2 + Math.random() * 4;
            state.particles.push({
              x: bomb.x,
              y: bomb.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              life: 0,
              maxLife: 0.5,
              color: '#ff4400',
              size: 4,
              kind: 'explosion'
            });
          }
          if (kart.isPlayer || state.karts[bomb.owner]?.isPlayer) {
            state.message = 'BOMB HIT!';
            state.messageT = 2.0;
          }
          break;
        }
      }
    }
    if (bomb.timer > 10) {
      state.bombs.splice(i, 1);
    }
  }
}
