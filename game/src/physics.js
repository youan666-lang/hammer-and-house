// Stone motion: ice friction, curl, sweeping and stone-on-stone collisions.

import { PHYSICS, SHEET, STONE_RADIUS } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, curl: 1, spin: 0, moving: false, out: false, trail: [] };
}

export function deliver(stone, angle, speed, curl) {
  stone.vx = Math.sin(angle) * speed;
  stone.vy = -Math.cos(angle) * speed;
  stone.curl = curl;
  stone.spin = curl * 2.4;
  stone.moving = true;
  stone.trail = [];
}

function speedOf(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

// One physics step. `sweeping` lowers friction on the moving stone and
// records the brush trail the sweepers leave on the ice.
export function stepStones(stones, dt, sweeping) {
  let anyMoving = false;
  for (const stone of stones) {
    if (stone.out || !stone.moving) continue;
    const speed = speedOf(stone);
    if (speed <= PHYSICS.stopSpeed) {
      stone.vx = 0; stone.vy = 0; stone.moving = false;
      continue;
    }
    anyMoving = true;
    // Curl: a turning stone drifts sideways, more as it slows.
    const curlPull = PHYSICS.curlAccel * stone.curl * Math.min(1, 220 / speed);
    stone.vx += curlPull * dt;
    // Friction opposes travel; sweeping ahead of the stone cuts it.
    const drag = sweeping ? PHYSICS.sweepFriction : PHYSICS.friction;
    const slowed = Math.max(0, speed - drag * dt);
    stone.vx *= slowed / speed;
    stone.vy *= slowed / speed;
    stone.x += stone.vx * dt;
    stone.y += stone.vy * dt;
    stone.spin *= 1 - 0.25 * dt;
    if (sweeping) {
      stone.trail.push({ x: stone.x, y: stone.y - STONE_RADIUS - 6 });
      if (stone.trail.length > 90) stone.trail.shift();
    }
    // Side walls keep a stone in play with a soft bounce; past the back
    // line or through the far end it leaves the sheet.
    if (stone.x < SHEET.left + STONE_RADIUS) {
      stone.x = SHEET.left + STONE_RADIUS;
      stone.vx = Math.abs(stone.vx) * PHYSICS.wallBounce;
    }
    if (stone.x > SHEET.right - STONE_RADIUS) {
      stone.x = SHEET.right - STONE_RADIUS;
      stone.vx = -Math.abs(stone.vx) * PHYSICS.wallBounce;
    }
    if (stone.y < SHEET.top - 30 || stone.y > SHEET.bottom + 30) {
      stone.out = true; stone.moving = false; stone.vx = 0; stone.vy = 0;
    }
  }
  collideStones(stones);
  return anyMoving || stones.some((s) => s.moving);
}

// Equal-mass elastic collisions: stones swap the velocity along the line
// of centres, which gives takeouts and raises their bite.
export function collideStones(stones) {
  const live = stones.filter((s) => !s.out);
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      const a = live[i];
      const b = live[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = STONE_RADIUS * 2;
      if (dist === 0 || dist >= minDist) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = (minDist - dist) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const aAlong = a.vx * nx + a.vy * ny;
      const bAlong = b.vx * nx + b.vy * ny;
      if (aAlong - bAlong <= 0) continue;
      const aRest = 0.92;
      a.vx += (bAlong - aAlong) * aRest * nx;
      a.vy += (bAlong - aAlong) * aRest * ny;
      b.vx += (aAlong - bAlong) * aRest * nx;
      b.vy += (aAlong - bAlong) * aRest * ny;
      a.moving = speedOf(a) > PHYSICS.stopSpeed;
      b.moving = speedOf(b) > PHYSICS.stopSpeed;
      a.curl = -a.curl;
      b.curl = a.curl;
    }
  }
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.centerX, stone.y - SHEET.houseY);
}

export function inHouse(stone) {
  return !stone.out && distanceToButton(stone) <= SHEET.houseRadius + STONE_RADIUS;
}

// Curling scoring: the team with the stone closest to the button scores
// one for every stone of theirs closer than the rival's best.
export function scoreEnd(stones) {
  const counted = stones.filter(inHouse).sort((a, b) => distanceToButton(a) - distanceToButton(b));
  if (counted.length === 0) return { team: null, points: 0, counted: [] };
  const winner = counted[0].team;
  let points = 0;
  for (const stone of counted) {
    if (stone.team !== winner) break;
    points++;
  }
  return { team: winner, points, counted: counted.slice(0, points) };
}
