// Hammer & House — sheet geometry, teams and tuning for the curling game.

export const VIEW = { width: 1180, height: 860 };
export const PANEL_WIDTH = 300;

// The sheet, seen from above: hack at the bottom, house near the top.
export const SHEET = {
  left: 430,
  right: 1050,
  top: 36,
  bottom: 824,
  centerX: 740,
  houseY: 196,
  houseRadius: 118,
  buttonRadius: 16,
  hogLineY: 330,
  backLineY: 62,
  hackY: 782,
};

export const STONE_RADIUS = 17;
export const STONES_PER_END = 8;
export const ENDS_IN_MATCH = 4;

export const TEAMS = {
  red: { id: 'red', name: 'You', stone: '#c0392b', handle: '#7b1d12', light: '#e8a49b' },
  yellow: { id: 'yellow', name: 'Rival', stone: '#e6a817', handle: '#8a5f04', light: '#f6d488' },
};

export const PHYSICS = {
  friction: 62,          // px/s^2 of ice drag on a sliding stone
  sweepFriction: 30,     // drag while the sweepers are brushing ahead of it
  curlAccel: 26,         // sideways pull, px/s^2, as the stone turns
  stopSpeed: 6,          // below this a stone is at rest
  wallBounce: 0.35,
  maxPowerSpeed: 640,    // px/s at a full-power delivery
  minPowerSpeed: 300,
};

export function otherTeam(team) {
  return team === 'red' ? 'yellow' : 'red';
}
