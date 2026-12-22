let ctx = null, muted = false, engineOsc = null, engineGain = null, engineFilter = null;

function getCtx() {
  if (!ctx && typeof window !== 'undefined') {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  return ctx;
}

export function initAudio() {
  const c = getCtx();
  if (c && c.state === 'suspended') c.resume();
}

export function toggleMute() {
  muted = !muted;
  if (engineGain && ctx) {
    engineGain.gain.setValueAtTime(muted ? 0 : 0.15, ctx.currentTime);
  }
  return muted;
}

export function isMuted() {
  return muted;
}

export function sfx(name) {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  if (c.state === 'suspended') c.resume();

  const t = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.connect(gain);
  gain.connect(c.destination);

  if (name === 'count') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, t);
    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
    osc.start(t);
    osc.stop(t + 0.15);
  } else if (name === 'go') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, t);
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.4);
    osc.start(t);
    osc.stop(t + 0.4);
  } else if (name === 'pickup') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, t);
    osc.frequency.exponentialRampToValueAtTime(1174.66, t + 0.15);
    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
    osc.start(t);
    osc.stop(t + 0.15);
  } else if (name === 'boost') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(600, t + 0.3);
    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);
    osc.start(t);
    osc.stop(t + 0.3);
  } else if (name === 'shield') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, t);
    osc.frequency.linearRampToValueAtTime(900, t + 0.2);
    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.25);
    osc.start(t);
    osc.stop(t + 0.25);
  } else if (name === 'bomb') {
    osc.type = 'square';
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.4);
    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.4);
    osc.start(t);
    osc.stop(t + 0.4);
  } else if (name === 'spin') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(400, t);
    osc.frequency.linearRampToValueAtTime(100, t + 0.3);
    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);
    osc.start(t);
    osc.stop(t + 0.3);
  } else if (name === 'lap') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(523.25, t);
    osc.frequency.setValueAtTime(659.25, t + 0.1);
    osc.frequency.setValueAtTime(783.99, t + 0.2);
    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.35);
    osc.start(t);
    osc.stop(t + 0.35);
  } else if (name === 'finish') {
    osc.type = 'triangle';
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      osc.frequency.setValueAtTime(f, t + i * 0.1);
    });
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.5);
    osc.start(t);
    osc.stop(t + 0.5);
  } else if (name === 'click') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, t);
    gain.gain.setValueAtTime(0.1, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.05);
    osc.start(t);
    osc.stop(t + 0.05);
  }
}

export function setEngine(ratio, drifting, active) {
  const c = getCtx();
  if (!c) return;
  const t = c.currentTime;

  if (!engineOsc && active) {
    try {
      engineOsc = c.createOscillator();
      engineGain = c.createGain();
      engineFilter = c.createBiquadFilter();

      engineOsc.type = 'sawtooth';
      engineFilter.type = 'lowpass';
      engineFilter.frequency.setValueAtTime(300, t);

      engineOsc.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(c.destination);

      engineOsc.start(t);
    } catch (e) {
      engineOsc = null;
    }
  }

  if (engineOsc && engineGain && engineFilter) {
    const targetGain = (muted || !active) ? 0 : 0.12;
    engineGain.gain.setTargetAtTime(targetGain, t, 0.05);

    const baseFreq = 60 + Math.abs(ratio) * 250 + (drifting ? 50 : 0);
    engineOsc.frequency.setTargetAtTime(baseFreq, t, 0.05);

    const filterFreq = 200 + Math.abs(ratio) * 1200 + (drifting ? 400 : 0);
    engineFilter.frequency.setTargetAtTime(filterFreq, t, 0.05);
  }
}
