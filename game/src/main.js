// Hammer & House — match flow: ends, turns, the rival skip, input, sound.

import { ENDS_IN_MATCH, PHYSICS, SHEET, STONES_PER_END, TEAMS, VIEW, otherTeam } from './config.js';
import { deliver, distanceToButton, inHouse, makeStone, scoreEnd, stepStones } from './physics.js';
import { drawScene } from './render.js';

const canvas = document.getElementById('rink');
const ctx = canvas.getContext('2d');

const game = {
  phase: 'title',           // title | aim | sliding | endcard | matchcard
  end: 1,
  hammer: 'yellow',         // rival throws last in the first end
  turn: 'red',
  stones: [],
  stonesLeft: { red: STONES_PER_END, yellow: STONES_PER_END },
  score: { red: 0, yellow: 0 },
  scoreByEnd: [],
  aimAngle: 0,
  curl: 1,
  charging: false,
  power: 0,
  sweeping: false,
  activeStone: null,
  counted: [],
  message: 'Welcome to the rink.',
  cardTitle: '',
  cardText: '',
  time: 0,
  aiTimer: 0,
};

function resetMatch() {
  game.end = 1;
  game.hammer = 'yellow';
  game.score = { red: 0, yellow: 0 };
  game.scoreByEnd = [];
  startEnd();
}

function startEnd() {
  game.stones = [];
  game.counted = [];
  game.stonesLeft = { red: STONES_PER_END, yellow: STONES_PER_END };
  game.turn = otherTeam(game.hammer);
  game.phase = 'aim';
  game.message = game.turn === 'red'
    ? `End ${game.end}: you throw first. Draw one into the house.`
    : `End ${game.end}: the rival opens. Watch the line.`;
  maybeAiThrow();
}

function throwStone(team, angle, power, curl) {
  const stone = makeStone(team, SHEET.centerX, SHEET.hackY);
  const speed = PHYSICS.minPowerSpeed + power * (PHYSICS.maxPowerSpeed - PHYSICS.minPowerSpeed);
  deliver(stone, angle, speed, curl);
  game.stones.push(stone);
  game.stonesLeft[team]--;
  game.activeStone = stone;
  game.phase = 'sliding';
  game.sweeping = false;
  playTone(180, 0.08, 'triangle');
}

function finishThrow() {
  game.activeStone = null;
  game.sweeping = false;
  const thrown = STONES_PER_END * 2 - game.stonesLeft.red - game.stonesLeft.yellow;
  if (thrown >= STONES_PER_END * 2) return finishEnd();
  game.turn = otherTeam(game.turn);
  game.phase = 'aim';
  game.message = game.turn === 'red' ? 'Your stone. Aim, hold for power, release.' : 'Rival to throw…';
  maybeAiThrow();
}

function finishEnd() {
  const result = scoreEnd(game.stones);
  game.counted = result.counted;
  const row = { red: 0, yellow: 0 };
  if (result.team) {
    row[result.team] = result.points;
    game.score[result.team] += result.points;
    // The team scored against takes the hammer next end; a blank end
    // leaves the hammer where it is.
    game.hammer = otherTeam(result.team);
  }
  game.scoreByEnd[game.end - 1] = row;
  const last = game.end >= ENDS_IN_MATCH;
  game.phase = last ? 'matchcard' : 'endcard';
  game.cardTitle = last ? matchTitle() : `End ${game.end} complete`;
  game.cardText = result.team
    ? `${TEAMS[result.team].name} score ${result.points}. Match: You ${game.score.red} — ${game.score.yellow} Rival.`
    : `Blank end, nobody scores. Match: You ${game.score.red} — ${game.score.yellow} Rival.`;
  game.message = game.cardText;
  playTone(result.team === 'red' ? 660 : 330, 0.25, 'sine');
}

function matchTitle() {
  if (game.score.red > game.score.yellow) return 'You win the match! 🏆';
  if (game.score.red < game.score.yellow) return 'Rival takes the match';
  return 'An honourable draw';
}

// The rival skip: take out your shot stone when it can, otherwise draw
// to the button behind a guard, always with a human wobble.
function planAiShot() {
  const mine = game.stones.filter((s) => s.team === 'red' && inHouse(s))
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  const wobble = () => (Math.random() - 0.5) * 0.022;
  if (mine.length && Math.random() < 0.75) {
    const target = mine[0];
    const angle = Math.atan2(target.x - SHEET.centerX, SHEET.hackY - target.y) + wobble();
    return { angle, power: 0.88 + Math.random() * 0.1, curl: target.x > SHEET.centerX ? -1 : 1 };
  }
  const guardX = SHEET.centerX + (Math.random() - 0.5) * 90;
  const angle = Math.atan2(guardX - SHEET.centerX, SHEET.hackY - SHEET.houseY) + wobble();
  return { angle, power: 0.52 + Math.random() * 0.14, curl: Math.random() < 0.5 ? -1 : 1 };
}

function maybeAiThrow() {
  if (game.phase === 'aim' && game.turn === 'yellow') game.aiTimer = 0.9;
}

// ---- input ---------------------------------------------------------------

function pointerAngle(event) {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (VIEW.width / rect.width);
  const y = (event.clientY - rect.top) * (VIEW.height / rect.height);
  return Math.atan2(x - SHEET.centerX, SHEET.hackY - y);
}

canvas.addEventListener('mousemove', (event) => {
  if (game.phase === 'aim' && game.turn === 'red') {
    game.aimAngle = Math.max(-0.32, Math.min(0.32, pointerAngle(event)));
  }
});

canvas.addEventListener('mousedown', () => {
  if (game.phase === 'title') { resetMatch(); return; }
  if (game.phase === 'endcard') { game.end++; startEnd(); return; }
  if (game.phase === 'matchcard') { resetMatch(); return; }
  if (game.phase === 'aim' && game.turn === 'red') {
    game.charging = true;
    game.power = 0;
  }
  if (game.phase === 'sliding' && game.activeStone?.team === 'red') game.sweeping = true;
});

window.addEventListener('mouseup', () => {
  if (game.charging && game.phase === 'aim' && game.turn === 'red') {
    game.charging = false;
    throwStone('red', game.aimAngle, Math.max(0.12, game.power), game.curl);
  }
  game.sweeping = false;
});

window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyA' || event.code === 'ArrowLeft') game.curl = -1;
  if (event.code === 'KeyD' || event.code === 'ArrowRight') game.curl = 1;
  if (event.code === 'Space') {
    event.preventDefault();
    if (game.phase === 'sliding' && game.activeStone?.team === 'red') game.sweeping = true;
  }
});
window.addEventListener('keyup', (event) => {
  if (event.code === 'Space') game.sweeping = false;
});

// ---- sound: small WebAudio ticks, no assets ------------------------------

let audio = null;
function playTone(freq, seconds, type) {
  try {
    audio = audio ?? new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.06, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + seconds);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + seconds);
  } catch { /* sound is decoration */ }
}

// ---- staged scenes for screenshots (?shot=start|play|sweep|end) ---------

function stageShot(name) {
  const place = (team, x, y, spin = 0) => {
    const stone = makeStone(team, x, y);
    stone.spin = spin;
    game.stones.push(stone);
    return stone;
  };
  game.score = { red: 3, yellow: 2 };
  game.scoreByEnd = [{ red: 2, yellow: 0 }, { red: 0, yellow: 2 }, { red: 1, yellow: 0 }];
  game.end = 4;
  game.hammer = 'red';
  if (name === 'start') {
    game.phase = 'title';
    place('red', SHEET.centerX - 26, SHEET.houseY + 18, 0.4);
    place('yellow', SHEET.centerX + 44, SHEET.houseY - 30, 1.2);
    place('red', SHEET.centerX + 8, SHEET.houseY + 74, 2.1);
    place('yellow', SHEET.centerX - 70, SHEET.houseY + 52, 0.8);
    game.stonesLeft = { red: 6, yellow: 6 };
    game.message = 'The last end, and you hold the hammer.';
  } else if (name === 'play') {
    game.phase = 'aim';
    game.turn = 'red';
    game.aimAngle = -0.045;
    game.curl = 1;
    game.charging = true;
    game.power = 0.62;
    place('yellow', SHEET.centerX + 14, SHEET.houseY - 8, 1.1);
    place('red', SHEET.centerX - 52, SHEET.houseY + 34, 0.3);
    place('yellow', SHEET.centerX + 66, SHEET.houseY + 58, 2.4);
    place('red', SHEET.centerX - 12, SHEET.houseY + 96, 1.7);
    place('yellow', SHEET.centerX - 96, SHEET.houseY - 44, 0.6);
    game.stonesLeft = { red: 3, yellow: 2 };
    game.message = 'Your hammer stone: draw around the guard or take the shot stone out.';
  } else if (name === 'sweep') {
    game.phase = 'sliding';
    place('yellow', SHEET.centerX + 18, SHEET.houseY - 6, 1.0);
    place('red', SHEET.centerX - 58, SHEET.houseY + 40, 0.2);
    place('yellow', SHEET.centerX + 74, SHEET.houseY + 66, 2.2);
    const stone = place('red', SHEET.centerX - 30, 470, 0.9);
    stone.moving = true;
    stone.trail = Array.from({ length: 26 }, (_, i) => ({
      x: SHEET.centerX - 52 + i * 0.9,
      y: 700 - i * 9.4,
    }));
    game.activeStone = stone;
    game.sweeping = true;
    game.stonesLeft = { red: 2, yellow: 2 };
    game.message = 'Sweeping hard — every brush stroke carries it further.';
  } else if (name === 'end') {
    place('red', SHEET.centerX - 10, SHEET.houseY + 6, 0.5);
    place('red', SHEET.centerX + 34, SHEET.houseY + 30, 1.4);
    place('yellow', SHEET.centerX - 64, SHEET.houseY - 22, 2.0);
    place('yellow', SHEET.centerX + 88, SHEET.houseY + 70, 0.9);
    game.stonesLeft = { red: 0, yellow: 0 };
    game.score = { red: 5, yellow: 2 };
    game.scoreByEnd = [{ red: 2, yellow: 0 }, { red: 0, yellow: 2 }, { red: 1, yellow: 0 }, { red: 2, yellow: 0 }];
    game.counted = game.stones.slice(0, 2);
    game.phase = 'matchcard';
    game.cardTitle = 'You win the match! 🏆';
    game.cardText = 'Red scores 2 with the hammer. Match: You 5 — 2 Rival.';
    game.message = game.cardText;
  }
}

// ---- main loop -----------------------------------------------------------

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (STAGED) { drawScene(ctx, game); return; }
  game.time += dt;
  if (game.charging) game.power = Math.min(1, game.power + dt * 0.85);
  if (game.aiTimer > 0) {
    game.aiTimer -= dt;
    if (game.aiTimer <= 0 && game.phase === 'aim' && game.turn === 'yellow') {
      const shot = planAiShot();
      throwStone('yellow', shot.angle, shot.power, shot.curl);
    }
  }
  if (game.phase === 'sliding') {
    const stillMoving = stepStones(game.stones, dt, game.sweeping);
    if (!stillMoving) finishThrow();
  }
  drawScene(ctx, game);
  requestAnimationFrame(frame);
}

const shot = new URLSearchParams(location.search).get('shot');
const STAGED = Boolean(shot);
if (shot) { game.time = 1.25; stageShot(shot); }
else game.message = 'Four ends against the rival skip. Click the rink to begin.';
requestAnimationFrame(frame);
