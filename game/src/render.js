// Drawing the sheet from above: ice, house, stones, brush trails, HUD.

import { ENDS_IN_MATCH, PANEL_WIDTH, SHEET, STONE_RADIUS, TEAMS, VIEW } from './config.js';
import { distanceToButton, inHouse } from './physics.js';

const ICE_TOP = '#dfeef5';
const ICE_BOTTOM = '#b9d6e4';

export function drawScene(ctx, game) {
  drawBackdrop(ctx);
  drawSheet(ctx);
  drawBrushTrails(ctx, game.stones);
  if (game.phase === 'aim') drawAimLine(ctx, game);
  for (const stone of game.stones) if (!stone.out) drawStone(ctx, stone, game);
  if (game.sweeping && game.activeStone) drawSweepers(ctx, game.activeStone, game.time);
  drawPanel(ctx, game);
  if (game.phase === 'title') drawTitle(ctx);
  if (game.phase === 'endcard' || game.phase === 'matchcard') drawEndCard(ctx, game);
}

function drawBackdrop(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#16303f');
  grad.addColorStop(1, '#0c1e29');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawSheet(ctx) {
  const grad = ctx.createLinearGradient(0, SHEET.top, 0, SHEET.bottom);
  grad.addColorStop(0, ICE_TOP);
  grad.addColorStop(1, ICE_BOTTOM);
  ctx.fillStyle = grad;
  roundRect(ctx, SHEET.left - 26, SHEET.top - 14, SHEET.right - SHEET.left + 52, SHEET.bottom - SHEET.top + 28, 26);
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,120,150,0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();
  drawPebble(ctx);
  // Centre line and hog lines.
  ctx.strokeStyle = 'rgba(90,140,170,0.5)';
  ctx.lineWidth = 2;
  line(ctx, SHEET.centerX, SHEET.top, SHEET.centerX, SHEET.bottom);
  ctx.strokeStyle = 'rgba(192,57,43,0.75)';
  ctx.lineWidth = 5;
  line(ctx, SHEET.left, SHEET.hogLineY, SHEET.right, SHEET.hogLineY);
  line(ctx, SHEET.left, SHEET.backLineY, SHEET.right, SHEET.backLineY);
  drawHouse(ctx);
  // The hack the thrower pushes from.
  ctx.fillStyle = '#33566b';
  roundRect(ctx, SHEET.centerX - 34, SHEET.hackY + 16, 68, 12, 5);
  ctx.fill();
}

function drawPebble(ctx) {
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 420; i++) {
    const x = SHEET.left + rand() * (SHEET.right - SHEET.left);
    const y = SHEET.top + rand() * (SHEET.bottom - SHEET.top);
    ctx.fillRect(x, y, 2, 2);
  }
}

function drawHouse(ctx) {
  const rings = [
    [SHEET.houseRadius, '#2e6da4'],
    [SHEET.houseRadius * 0.66, '#f4f8fa'],
    [SHEET.houseRadius * 0.38, '#c0392b'],
    [SHEET.buttonRadius, '#f4f8fa'],
  ];
  for (const [radius, colour] of rings) {
    ctx.beginPath();
    ctx.arc(SHEET.centerX, SHEET.houseY, radius, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,60,85,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(SHEET.centerX, SHEET.houseY, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#16303f';
  ctx.fill();
}

function drawBrushTrails(ctx, stones) {
  for (const stone of stones) {
    if (stone.trail.length < 2) continue;
    ctx.beginPath();
    ctx.moveTo(stone.trail[0].x - 20, stone.trail[0].y);
    for (const p of stone.trail) ctx.lineTo(p.x - 20, p.y);
    for (let i = stone.trail.length - 1; i >= 0; i--) ctx.lineTo(stone.trail[i].x + 20, stone.trail[i].y);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,170,200,0.6)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < stone.trail.length; i += 4) {
      const p = stone.trail[i];
      line(ctx, p.x - 20, p.y, p.x + 20, p.y + 3);
    }
  }
}

function drawAimLine(ctx, game) {
  const from = { x: SHEET.centerX, y: SHEET.hackY };
  const bend = game.curl * 46;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(
    from.x + Math.sin(game.aimAngle) * 320, from.y - 320,
    from.x + Math.sin(game.aimAngle) * 560 + bend, SHEET.houseY + 30,
  );
  ctx.strokeStyle = 'rgba(22,48,63,0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 9]);
  ctx.stroke();
  ctx.setLineDash([]);
  // Power meter beside the hack.
  const power = game.charging ? game.power : 0.35;
  ctx.fillStyle = 'rgba(22,48,63,0.25)';
  roundRect(ctx, SHEET.centerX + 56, SHEET.hackY - 120, 16, 120, 8);
  ctx.fill();
  ctx.fillStyle = power > 0.8 ? '#c0392b' : '#2e6da4';
  roundRect(ctx, SHEET.centerX + 56, SHEET.hackY - 120 * power, 16, 120 * power, 8);
  ctx.fill();
  ctx.fillStyle = '#16303f';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('POWER', SHEET.centerX + 48, SHEET.hackY + 22);
  ctx.fillText(game.curl > 0 ? 'curl ↷' : 'curl ↶', SHEET.centerX - 120, SHEET.hackY + 22);
}

export function drawStone(ctx, stone, game) {
  const team = TEAMS[stone.team];
  ctx.beginPath();
  ctx.ellipse(stone.x + 3, stone.y + 6, STONE_RADIUS, STONE_RADIUS * 0.82, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(30,60,85,0.28)';
  ctx.fill();
  const grad = ctx.createRadialGradient(stone.x - 6, stone.y - 7, 3, stone.x, stone.y, STONE_RADIUS);
  grad.addColorStop(0, '#fdfdfd');
  grad.addColorStop(0.55, '#cfd8dc');
  grad.addColorStop(1, '#8fa3ad');
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, STONE_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,70,90,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Coloured band and handle, turned by the stone's spin.
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, STONE_RADIUS * 0.72, 0, Math.PI * 2);
  ctx.strokeStyle = team.stone;
  ctx.lineWidth = 6;
  ctx.stroke();
  const angle = stone.spin + (stone.team === 'red' ? -0.5 : 0.9);
  ctx.strokeStyle = team.handle;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  line(ctx, stone.x - Math.cos(angle) * 9, stone.y - Math.sin(angle) * 9,
    stone.x + Math.cos(angle) * 9, stone.y + Math.sin(angle) * 9);
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = team.stone;
  ctx.fill();
  if (game && game.counted && game.counted.includes(stone)) {
    ctx.beginPath();
    ctx.arc(stone.x, stone.y, STONE_RADIUS + 6, 0, Math.PI * 2);
    ctx.strokeStyle = '#f1c40f';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawSweepers(ctx, stone, time) {
  for (const side of [-1, 1]) {
    const wobble = Math.sin(time * 18 + side) * 9;
    const bx = stone.x + side * 30 + wobble;
    const by = stone.y - STONE_RADIUS - 14;
    ctx.strokeStyle = '#7a4a21';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    line(ctx, bx, by, bx + side * 16, by - 44);
    ctx.fillStyle = side < 0 ? '#c0392b' : '#e6a817';
    roundRect(ctx, bx - 17, by - 6, 34, 11, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    for (let i = -14; i <= 14; i += 5) line(ctx, bx + i, by + 5, bx + i, by + 11);
  }
  ctx.fillStyle = '#16303f';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SWEEP!', stone.x, stone.y - 74);
}

function drawPanel(ctx, game) {
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  roundRect(ctx, 22, 22, PANEL_WIDTH - 44, VIEW.height - 44, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f4f8fa';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('Hammer', 44, 74);
  ctx.fillText('& House', 44, 112);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#a9c6d4';
  ctx.fillText('a curling match in four ends', 44, 140);

  ctx.fillStyle = '#f1c40f';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText(`END ${Math.min(game.end, ENDS_IN_MATCH)} of ${ENDS_IN_MATCH}`, 44, 196);
  ctx.fillStyle = '#f4f8fa';
  ctx.font = '16px system-ui, sans-serif';
  const hammerName = game.hammer === 'red' ? 'You hold the hammer' : 'Rival holds the hammer';
  ctx.fillText(`🔨 ${hammerName}`, 44, 226);

  drawScoreTable(ctx, game);
  drawStonesLeft(ctx, game);

  ctx.fillStyle = '#d7e7ef';
  ctx.font = '16px system-ui, sans-serif';
  wrapText(ctx, game.message, 44, 560, PANEL_WIDTH - 88, 23);

  ctx.fillStyle = '#8fb2c4';
  ctx.font = '14px system-ui, sans-serif';
  const help = [
    'Move mouse — aim the line',
    'Hold & release — power',
    'A / D — curl left / right',
    'Hold SPACE — sweep!',
    'Closest stone to the button',
    'scores. Last stone wins ends.',
  ];
  help.forEach((text, i) => ctx.fillText(text, 44, 700 + i * 22));
}

function drawScoreTable(ctx, game) {
  const x = 44;
  const y = 258;
  const colW = 34;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#a9c6d4';
  ctx.fillText('', x, y);
  for (let end = 1; end <= ENDS_IN_MATCH; end++) ctx.fillText(String(end), x + 74 + (end - 1) * colW, y);
  ctx.fillText('Σ', x + 74 + ENDS_IN_MATCH * colW, y);
  for (const [row, team] of ['red', 'yellow'].entries()) {
    const ry = y + 30 + row * 34;
    ctx.beginPath();
    ctx.arc(x + 10, ry - 5, 9, 0, Math.PI * 2);
    ctx.fillStyle = TEAMS[team].stone;
    ctx.fill();
    ctx.fillStyle = '#f4f8fa';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(TEAMS[team].name, x + 26, ry);
    ctx.font = '16px system-ui, sans-serif';
    for (let end = 1; end <= ENDS_IN_MATCH; end++) {
      const pts = game.scoreByEnd[end - 1]?.[team];
      ctx.fillStyle = pts ? '#f1c40f' : '#5f8296';
      ctx.fillText(pts === undefined ? '·' : String(pts), x + 74 + (end - 1) * colW, ry);
    }
    ctx.fillStyle = '#f4f8fa';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(String(game.score[team]), x + 74 + ENDS_IN_MATCH * colW, ry);
  }
}

function drawStonesLeft(ctx, game) {
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#a9c6d4';
  ctx.fillText('STONES LEFT THIS END', 44, 392);
  for (const [row, team] of ['red', 'yellow'].entries()) {
    const y = 420 + row * 30;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.arc(56 + i * 27, y, 10, 0, Math.PI * 2);
      ctx.fillStyle = i < game.stonesLeft[team] ? TEAMS[team].stone : 'rgba(255,255,255,0.14)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  const best = game.stones.filter(inHouse).sort((a, b) => distanceToButton(a) - distanceToButton(b))[0];
  ctx.fillStyle = '#d7e7ef';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(best ? `Shot stone: ${TEAMS[best.team].name}` : 'House is empty', 44, 500);
}

function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(10,26,36,0.55)';
  ctx.fillRect(PANEL_WIDTH, 0, VIEW.width - PANEL_WIDTH, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4f8fa';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('Hammer & House', 740, 360);
  ctx.font = '21px system-ui, sans-serif';
  ctx.fillStyle = '#d7e7ef';
  ctx.fillText('Four ends. Eight stones each. The hammer throws last.', 740, 404);
  ctx.fillText('Draw to the button, take out the shot stone, sweep it home.', 740, 436);
  ctx.fillStyle = '#f1c40f';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Click to throw the first stone', 740, 500);
}

function drawEndCard(ctx, game) {
  ctx.fillStyle = 'rgba(10,26,36,0.62)';
  roundRect(ctx, 470, 300, 540, 230, 22);
  ctx.fill();
  ctx.strokeStyle = '#f1c40f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4f8fa';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText(game.cardTitle, 740, 376);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#d7e7ef';
  ctx.fillText(game.cardText, 740, 420);
  ctx.fillStyle = '#f1c40f';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText(game.phase === 'matchcard' ? 'Click to play another match' : 'Click for the next end', 740, 478);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let lineText = '';
  let cy = y;
  for (const word of words) {
    const trial = lineText ? `${lineText} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && lineText) {
      ctx.fillText(lineText, x, cy);
      lineText = word;
      cy += lineHeight;
    } else lineText = trial;
  }
  if (lineText) ctx.fillText(lineText, x, cy);
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
