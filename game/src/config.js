export const WORLD = { w: 2700, h: 1950 };

export const TRACK_HALF = 96;
export const LAPS = 3;

export const CONTROL_POINTS = [
  [450, 1650],
  [900, 1650],
  [1400, 1650],
  [1950, 1650],
  [2350, 1450],
  [2420, 1050],
  [2300, 600],
  [1950, 350],
  [1450, 350],
  [950, 500],
  [450, 450],
  [320, 850],
  [320, 1250]
];

export const ITEM_BOX_FRACTIONS = [0.03, 0.20, 0.40, 0.62, 0.81];

export const BOOST_PADS = [
  { f: 0.12, lat: -25 },
  { f: 0.12, lat: 25 },
  { f: 0.52, lat: 0 },
  { f: 0.89, lat: 0 }
];

export const SHORTCUT = {
  aF: 0.66,
  bF: 0.76,
  width: 110
};

export const RACERS = [
  { name: 'YOU', color: '#00e5ff', accent: '#ffffff', skill: 1.0 },
  { name: 'NEXUS', color: '#ff0055', accent: '#ffcc00', skill: 0.98 },
  { name: 'PULSE', color: '#00ff66', accent: '#003311', skill: 0.96 },
  { name: 'VORTEX', color: '#9900ff', accent: '#ff00ff', skill: 0.94 },
  { name: 'BLAZE', color: '#ff6600', accent: '#ffff00', skill: 0.93 },
  { name: 'CYANIS', color: '#00ffff', accent: '#0044aa', skill: 0.92 },
  { name: 'STRATOS', color: '#ffff33', accent: '#ff6600', skill: 0.91 },
  { name: 'UMBRA', color: '#777788', accent: '#ffffff', skill: 0.90 }
];

export const ITEM_INFO = {
  boost: {
    label: 'COMET BOOST',
    color: '#ff9900',
    blurb: 'Instant hyper speed surge'
  },
  shield: {
    label: 'BUBBLE SHIELD',
    color: '#00ccff',
    blurb: 'Deflects hazards and spins'
  },
  bomb: {
    label: 'MELON BOMB',
    color: '#33cc33',
    blurb: 'Drop explosive mine behind'
  },
  star: {
    label: 'TURBO STAR',
    color: '#ffff00',
    blurb: 'Invincible speed rampage'
  }
};
