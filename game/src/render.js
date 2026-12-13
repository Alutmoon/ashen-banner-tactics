// Canvas renderer: terrain, unit silhouettes, range overlays that never hide
// the board, forecast panel, turn order, battle log, title/victory screens.
import { COLS, ROWS, TILE, BOARD_X, BOARD_Y, CLASSES, terrainAt } from './config.js';

export const W = 1280, H = 720;
const INK = '#f3e9d2', DIM = '#c9b896', PANEL = 'rgba(32,22,14,0.92)', GOLD = '#e8b34b';
const tileXY = (x, y) => [BOARD_X + x * TILE, BOARD_Y + y * TILE];
const hash = (x, y, n) => { let h = (x * 374761393 + y * 668265263 + n * 974634211) | 0; h = Math.imul(h ^ (h >> 13), 1274126177); return ((h ^ (h >> 16)) >>> 0) / 4294967296; };

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function panel(c, x, y, w, h, fill = PANEL) {
  c.fillStyle = fill; rr(c, x, y, w, h, 10); c.fill();
  c.strokeStyle = 'rgba(232,179,75,0.45)'; c.lineWidth = 1.5; c.stroke();
}
function text(c, s, x, y, size = 15, color = INK, align = 'left', bold = false, font = 'Georgia,serif') {
  c.fillStyle = color; c.font = `${bold ? 'bold ' : ''}${size}px ${font}`;
  c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(s, x, y);
}
function wrap(c, s, x, y, maxW, size = 14, color = INK, lh = 18) {
  c.font = `${size}px Georgia,serif`;
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (c.measureText(line + ' ' + w).width > maxW && line) { text(c, line, x, yy, size, color); line = w; yy += lh; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) text(c, line, x, yy, size, color);
  return yy + lh;
}

// ---------- terrain ----------
function drawTerrain(c, map, t) {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const [px, py] = tileXY(x, y);
    const ch = map.rows[y][x];
    const base = { '.': '#5d6b3a', r: '#8a7350', f: '#3f5a34', h: '#7a6a45', u: '#6e6257', b: '#7d5c38', w: '#274b5e', '#': '#4a4038', g: '#6b5a3e' }[ch];
    c.fillStyle = base; c.fillRect(px, py, TILE, TILE);
    c.fillStyle = (x + y) % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)';
    c.fillRect(px, py, TILE, TILE);
    // deterministic speckle so tiles never look flat
    for (let i = 0; i < 5; i++) {
      c.fillStyle = hash(x, y, i) > 0.5 ? 'rgba(255,240,200,0.10)' : 'rgba(0,0,0,0.13)';
      c.fillRect(px + 4 + hash(x, y, i + 9) * 46, py + 4 + hash(x, y, i + 20) * 46, 3, 3);
    }
    if (ch === 'f') { // cinderwood pines
      for (const [ox, oy, s] of [[16, 34, 1], [36, 26, 0.8], [26, 44, 0.65]]) {
        c.fillStyle = '#4a3220'; c.fillRect(px + ox - 2, py + oy, 4, 8);
        c.fillStyle = '#2c4a2a';
        c.beginPath(); c.moveTo(px + ox, py + oy - 26 * s); c.lineTo(px + ox - 12 * s, py + oy + 2); c.lineTo(px + ox + 12 * s, py + oy + 2); c.closePath(); c.fill();
        c.fillStyle = '#3a6136';
        c.beginPath(); c.moveTo(px + ox, py + oy - 26 * s); c.lineTo(px + ox - 7 * s, py + oy - 8 * s); c.lineTo(px + ox + 7 * s, py + oy - 8 * s); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,122,69,0.8)'; c.fillRect(px + ox - 1, py + oy - 14 * s, 2, 2);
      }
    } else if (ch === 'h') { // ashen hill: raised mound + chevrons
      c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(px + 28, py + 40, 24, 10, 0, 0, 7); c.fill();
      c.fillStyle = '#8d7a50'; c.beginPath(); c.ellipse(px + 28, py + 34, 24, 13, 0, 0, 7); c.fill();
      c.fillStyle = '#a68d5c'; c.beginPath(); c.ellipse(px + 28, py + 29, 16, 9, 0, 0, 7); c.fill();
      c.strokeStyle = 'rgba(60,45,25,0.7)'; c.lineWidth = 2;
      for (const oy of [20, 27]) { c.beginPath(); c.moveTo(px + 18, py + oy); c.lineTo(px + 28, py + oy - 6); c.lineTo(px + 38, py + oy); c.stroke(); }
    } else if (ch === 'w') {
      c.strokeStyle = 'rgba(160,220,255,0.5)'; c.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const oy = 14 + i * 14, ph = Math.sin(t / 700 + x + i * 2) * 3;
        c.beginPath(); c.moveTo(px + 8 + ph, py + oy); c.quadraticCurveTo(px + 20 + ph, py + oy - 5, px + 32 + ph, py + oy);
        c.quadraticCurveTo(px + 42 + ph, py + oy + 4, px + 50 + ph, py + oy); c.stroke();
      }
    } else if (ch === 'b') {
      c.fillStyle = '#966f42';
      for (let i = 0; i < 4; i++) c.fillRect(px + 2, py + 4 + i * 13, TILE - 4, 10);
      c.strokeStyle = 'rgba(40,25,10,0.8)'; c.lineWidth = 2; c.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
    } else if (ch === '#') {
      c.fillStyle = '#5a4f44'; c.fillRect(px + 3, py + 6, TILE - 6, TILE - 10);
      c.fillStyle = '#6e6053';
      for (let r2 = 0; r2 < 3; r2++) for (let i = 0; i < 3; i++) c.fillRect(px + 6 + i * 16 + (r2 % 2) * 7, py + 10 + r2 * 14, 13, 11);
      c.fillStyle = '#3d352d'; c.fillRect(px + 3, py + 2, TILE - 6, 6);
      for (let i = 0; i < 4; i++) c.fillRect(px + 5 + i * 13, py - 2, 8, 8);
    } else if (ch === 'u') {
      c.fillStyle = '#857768';
      c.fillRect(px + 8, py + 14, 7, 30); c.fillRect(px + 40, py + 20, 7, 24);
      c.fillStyle = '#9a8a76'; c.fillRect(px + 5, py + 10, 13, 6); c.fillRect(px + 37, py + 16, 13, 6);
      c.fillStyle = 'rgba(0,0,0,0.25)';
      c.beginPath(); c.moveTo(px + 20, py + 46); c.lineTo(px + 34, py + 34); c.lineTo(px + 42, py + 46); c.closePath(); c.fill();
    } else if (ch === 'r') {
      c.fillStyle = 'rgba(60,45,28,0.35)';
      c.fillRect(px, py + 18, TILE, 4); c.fillRect(px, py + 34, TILE, 4);
    } else if (ch === 'g') {
      c.strokeStyle = GOLD; c.lineWidth = 2; c.strokeRect(px + 5, py + 5, TILE - 10, TILE - 10);
      c.fillStyle = '#3a2c1a'; c.fillRect(px + 26, py + 8, 3, 34);
      c.fillStyle = '#e4572e'; c.beginPath(); c.moveTo(px + 29, py + 9); c.lineTo(px + 46, py + 14); c.lineTo(px + 29, py + 20); c.closePath(); c.fill();
    }
    c.strokeStyle = 'rgba(20,14,8,0.35)'; c.lineWidth = 1; c.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
  }
  c.strokeStyle = '#2a1c0e'; c.lineWidth = 3;
  c.strokeRect(BOARD_X - 1.5, BOARD_Y - 1.5, COLS * TILE + 3, ROWS * TILE + 3);
}

// ---------- unit silhouettes ----------
export function drawUnitFigure(c, unit, cx, cy, s, t) {
  const cls = CLASSES[unit.cls];
  const f = unit.face || 1;
  const bob = Math.sin(t / 420 + unit.id * 1.7) * 1.2;
  c.save(); c.translate(cx, cy + bob); c.scale(s * f, s);
  c.fillStyle = 'rgba(0,0,0,0.35)';
  c.beginPath(); c.ellipse(0, 20, 15, 5, 0, 0, 7); c.fill();
  const body = cls.color, dark = cls.dark;
  if (cls.kind === 'hound') {
    c.fillStyle = dark; c.beginPath(); c.ellipse(0, 8, 17, 9, 0, 0, 7); c.fill();
    c.fillStyle = body; c.beginPath(); c.ellipse(2, 5, 15, 8, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(12, 0); c.lineTo(24, 4); c.lineTo(13, 9); c.closePath(); c.fill(); // head
    c.beginPath(); c.moveTo(10, -2); c.lineTo(13, -11); c.lineTo(16, -1); c.closePath(); c.fill(); // ear
    c.strokeStyle = body; c.lineWidth = 4; c.beginPath(); c.moveTo(-15, 4); c.quadraticCurveTo(-24, -4, -20, -12); c.stroke();
    c.fillStyle = '#ffd23e'; c.beginPath(); c.arc(16, 2, 2, 0, 7); c.fill();
    c.fillStyle = '#ff7a45'; c.beginPath(); c.moveTo(-6, -2); c.lineTo(0, -12); c.lineTo(5, -2); c.closePath(); c.fill(); // flame mane
    c.fillStyle = dark; c.fillRect(-13, 12, 5, 9); c.fillRect(8, 12, 5, 9);
    c.restore(); return;
  }
  // legs + torso
  c.fillStyle = dark; c.fillRect(-7, 8, 6, 13); c.fillRect(2, 8, 6, 13);
  c.fillStyle = body;
  c.beginPath(); c.moveTo(-10, 10); c.lineTo(-8, -8); c.lineTo(8, -8); c.lineTo(10, 10); c.closePath(); c.fill();
  c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(-10, 4, 20, 4); // belt
  // head
  c.fillStyle = unit.side === 'hero' ? '#e8c39a' : '#c9b8a6';
  c.beginPath(); c.arc(0, -15, 7, 0, 7); c.fill();
  c.fillStyle = dark; c.beginPath(); c.arc(0, -17, 7.5, Math.PI, 0); c.fill(); // helm/hood
  c.fillStyle = '#241a12'; c.fillRect(2, -16, 3, 2); // eye slit
  const steel = '#d9dee6', wood = '#7d5c38';
  if (cls.kind === 'shield') {
    c.fillStyle = '#b03a2e'; c.beginPath(); c.moveTo(-16, -8); c.lineTo(-4, -10); c.lineTo(-4, 8); c.lineTo(-10, 16); c.lineTo(-16, 8); c.closePath(); c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 2; c.stroke();
    c.fillStyle = GOLD; c.beginPath(); c.arc(-10, 0, 3, 0, 7); c.fill();
    c.strokeStyle = steel; c.lineWidth = 3.5; c.beginPath(); c.moveTo(9, -2); c.lineTo(20, -16); c.stroke();
    c.fillStyle = GOLD; c.fillRect(6, -4, 7, 3);
    c.fillStyle = '#b03a2e'; c.fillRect(-2, -26, 10, 4); // plume
  } else if (cls.kind === 'bow') {
    c.strokeStyle = wood; c.lineWidth = 3.5;
    c.beginPath(); c.arc(13, -4, 15, -1.25, 1.25); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(17.5, -18); c.lineTo(17.5, 10); c.stroke();
    c.strokeStyle = steel; c.lineWidth = 2; c.beginPath(); c.moveTo(2, -4); c.lineTo(24, -4); c.stroke();
    c.fillStyle = dark; c.beginPath(); c.moveTo(-9, -20); c.lineTo(2, -24); c.lineTo(4, -12); c.lineTo(-8, -10); c.closePath(); c.fill(); // hood point
  } else if (cls.kind === 'staff') {
    c.strokeStyle = wood; c.lineWidth = 3.5; c.beginPath(); c.moveTo(12, 16); c.lineTo(15, -22); c.stroke();
    const fl = 1 + Math.sin(t / 130 + unit.id) * 0.18;
    c.fillStyle = '#ff7a45'; c.beginPath(); c.arc(15, -25, 6 * fl, 0, 7); c.fill();
    c.fillStyle = '#ffd23e'; c.beginPath(); c.arc(15, -25, 3 * fl, 0, 7); c.fill();
    c.fillStyle = dark; c.beginPath(); c.moveTo(-8, -14); c.lineTo(0, -30); c.lineTo(8, -14); c.closePath(); c.fill(); // tall hat
  } else if (cls.kind === 'mace') {
    c.strokeStyle = wood; c.lineWidth = 3.5; c.beginPath(); c.moveTo(9, 2); c.lineTo(17, -12); c.stroke();
    c.fillStyle = GOLD; c.beginPath(); c.arc(18, -15, 6, 0, 7); c.fill();
    c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(18, -15, 2.6, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,227,140,0.8)'; c.lineWidth = 2;
    c.beginPath(); c.arc(0, -15, 10.5, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); // halo
  } else if (cls.kind === 'daggers') {
    c.strokeStyle = steel; c.lineWidth = 3;
    c.beginPath(); c.moveTo(9, 0); c.lineTo(19, -8); c.stroke();
    c.beginPath(); c.moveTo(-9, 0); c.lineTo(-18, 6); c.stroke();
    c.fillStyle = dark; c.beginPath(); c.moveTo(-10, -6); c.quadraticCurveTo(-20, 6, -14, 14); c.lineTo(-6, 8); c.closePath(); c.fill(); // cloak
    c.fillStyle = '#241a12'; c.fillRect(-7, -18, 14, 5); // mask band
  } else if (cls.kind === 'claw') {
    c.strokeStyle = '#e8e0d0'; c.lineWidth = 2.5;
    for (const sgn of [1, -1]) for (let i = 0; i < 3; i++) {
      c.beginPath(); c.moveTo(sgn * 10, -2 + i * 4); c.lineTo(sgn * (19 + i * 2), -6 + i * 5); c.stroke();
    }
    c.fillStyle = '#ff5a3c'; c.beginPath(); c.arc(3, -15, 1.8, 0, 7); c.fill();
    c.strokeStyle = dark; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-6, -21); c.lineTo(-11, -29); c.stroke();
    c.beginPath(); c.moveTo(6, -21); c.lineTo(11, -29); c.stroke(); // horns
  } else if (cls.kind === 'maul') {
    c.scale(1.18, 1.18);
    c.strokeStyle = wood; c.lineWidth = 4; c.beginPath(); c.moveTo(8, 6); c.lineTo(18, -14); c.stroke();
    c.fillStyle = '#5a5040'; c.fillRect(11, -24, 15, 12);
    c.strokeStyle = '#33291c'; c.lineWidth = 2; c.strokeRect(11, -24, 15, 12);
    c.fillStyle = dark; c.fillRect(-9, -24, 18, 5); // brow plate
  } else if (cls.kind === 'warlord') {
    c.fillStyle = '#7a1f1f'; c.beginPath(); c.moveTo(-10, -6); c.quadraticCurveTo(-24, 4, -18, 18); c.lineTo(-6, 10); c.closePath(); c.fill(); // cape
    c.strokeStyle = '#ffd23e'; c.lineWidth = 4; c.beginPath(); c.moveTo(9, 0); c.lineTo(23, -18); c.stroke();
    c.fillStyle = '#ff5a3c'; c.beginPath(); c.arc(14, -8, 3, 0, 7); c.fill();
    c.fillStyle = GOLD;
    for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 6 - 3, -21); c.lineTo(i * 6, -31); c.lineTo(i * 6 + 3, -21); c.closePath(); c.fill(); } // crown
    c.fillStyle = '#b03a2e'; c.beginPath(); c.moveTo(-16, -8); c.lineTo(-5, -10); c.lineTo(-5, 8); c.lineTo(-16, 8); c.closePath(); c.fill();
  }
  c.restore();
}

function drawUnit(c, unit, t, G) {
  const [px, py] = tileXY(unit.px, unit.py);
  const cx = px + TILE / 2, cy = py + TILE / 2 + 4;
  const hero = unit.side === 'hero';
  // side ring
  c.strokeStyle = hero ? 'rgba(232,179,75,0.95)' : 'rgba(228,87,46,0.95)';
  c.lineWidth = G.selected === unit ? 3.5 : 2;
  c.beginPath(); c.ellipse(cx, py + TILE - 9, 19, 7, 0, 0, 7); c.stroke();
  if (G.selected === unit) {
    c.strokeStyle = `rgba(255,255,255,${0.55 + Math.sin(t / 180) * 0.35})`;
    c.beginPath(); c.ellipse(cx, py + TILE - 9, 23, 8.5, 0, 0, 7); c.stroke();
  }
  const spent = hero && unit.ap <= 0 && G.phase === 'player';
  c.save();
  if (spent) c.globalAlpha = 0.55;
  if (unit.flash > 0) { c.fillStyle = `rgba(255,80,60,${unit.flash * 0.5})`; c.beginPath(); c.arc(cx, cy - 4, 24, 0, 7); c.fill(); }
  if (unit.smoke) { c.fillStyle = 'rgba(180,180,200,0.35)'; c.beginPath(); c.arc(cx, cy - 4, 25, 0, 7); c.fill(); }
  const lungeX = unit.lunge > 0 ? Math.sin(unit.lunge * Math.PI) * 12 * unit.face : 0;
  drawUnitFigure(c, unit, cx + lungeX, cy, 0.92, t);
  c.restore();
  // HP bar + AP pips + status
  const bw = 40, bx = cx - bw / 2, by = py + 2;
  c.fillStyle = 'rgba(0,0,0,0.65)'; c.fillRect(bx - 1, by - 1, bw + 2, 7);
  const frac = Math.max(0, unit.hp / unit.maxHp);
  c.fillStyle = frac > 0.5 ? '#7fc46a' : frac > 0.25 ? '#e8b34b' : '#e4572e';
  c.fillRect(bx, by, bw * frac, 5);
  text(c, `${unit.hp}`, cx, by + 16, 11, '#fff', 'center', true, 'Verdana,sans-serif');
  if (hero) for (let i = 0; i < 2; i++) {
    c.fillStyle = i < unit.ap ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    c.beginPath(); c.arc(cx - 7 + i * 14, py + TILE - 4, 3.4, 0, 7); c.fill();
  }
  if (unit.stunned) text(c, '✶ STUN', cx, py + 24, 11, '#ffe27a', 'center', true, 'Verdana,sans-serif');
  else if (unit.ignited) text(c, '♨', cx + 18, py + 20, 14, '#ff7a45', 'center', true);
  else if (unit.guarding) text(c, '⛨', cx + 18, py + 20, 13, '#a8d8ff', 'center', true);
}

// ---------- battle HUD ----------
function drawTopBar(c, G, t) {
  panel(c, 16, 10, 1248, 72);
  text(c, 'ASHEN BANNER', 34, 42, 26, GOLD, 'left', true);
  text(c, G.map.name, 34, 66, 15, DIM);
  text(c, `TURN ${G.turn}`, 470, 42, 22, INK, 'center', true);
  text(c, G.phase === 'player' ? 'YOUR MOVE' : G.phase === 'enemy' ? 'ENEMY PHASE' : '', 470, 66, 14,
    G.phase === 'player' ? '#7fc46a' : '#ff8a6a', 'center', true, 'Verdana,sans-serif');
  // turn order chips: heroes (gold, AP pips) then foes (red)
  text(c, 'TURN ORDER', 560, 30, 11, DIM, 'left', true, 'Verdana,sans-serif');
  const order = [...G.units.filter((u) => u.hp > 0 && u.side === 'hero'), ...G.units.filter((u) => u.hp > 0 && u.side === 'foe')];
  order.forEach((u, i) => {
    const x = 560 + i * 46, y = 38;
    c.fillStyle = u.side === 'hero' ? 'rgba(232,179,75,0.20)' : 'rgba(228,87,46,0.20)';
    rr(c, x, y, 42, 38, 7); c.fill();
    c.strokeStyle = G.selected === u ? '#fff' : u.side === 'hero' ? GOLD : '#e4572e';
    c.lineWidth = G.selected === u ? 2.5 : 1.2; c.stroke();
    drawUnitFigure(c, { ...u, face: 1 }, x + 21, y + 20, 0.52, t);
    if (u.side === 'hero') text(c, '●'.repeat(u.ap) + '○'.repeat(2 - u.ap), x + 21, y + 36, 8, '#ffd23e', 'center');
  });
  const foes = G.units.filter((u) => u.side === 'foe' && u.hp > 0).length;
  text(c, `Foes left: ${foes}`, 1246, 42, 17, '#ff8a6a', 'right', true);
  text(c, `Score ${G.score}`, 1246, 66, 14, DIM, 'right');
}

function drawRightPanel(c, G, t) {
  const x = 716, w = 548;
  panel(c, x, 92, w, 504);
  let y = 122;
  text(c, 'OBJECTIVE', x + 20, y, 12, GOLD, 'left', true, 'Verdana,sans-serif'); y += 6;
  y = wrap(c, G.map.objective, x + 20, y + 16, w - 40, 15, INK, 19) + 4;
  const u = G.selected;
  if (u && u.hp > 0) {
    const cls = CLASSES[u.cls];
    c.strokeStyle = 'rgba(232,179,75,0.35)'; c.beginPath(); c.moveTo(x + 20, y); c.lineTo(x + w - 20, y); c.stroke(); y += 14;
    // portrait
    c.fillStyle = 'rgba(0,0,0,0.35)'; rr(c, x + 20, y, 84, 96, 10); c.fill();
    c.strokeStyle = u.side === 'hero' ? GOLD : '#e4572e'; c.lineWidth = 2; c.stroke();
    drawUnitFigure(c, { ...u, face: 1 }, x + 62, y + 52, 1.25, t);
    text(c, u.name, x + 118, y + 26, 24, INK, 'left', true);
    text(c, cls.name + ' · ' + cls.weapon, x + 118, y + 48, 15, DIM);
    const stats = `HP ${u.hp}/${u.maxHp}  Move ${u.move}  Rng ${u.minR}–${u.maxR}  Dmg ${u.dmg}  Armor ${u.armor}  Crit ${u.crit}%  AP ${u.ap}/2`;
    text(c, stats, x + 118, y + 72, 14.5, '#ffe9b8', 'left', true, 'Verdana,sans-serif');
    y += 118;
    if (cls.ability) {
      text(c, `✦ ${cls.ability.name}${u.cd > 0 ? `  (cooldown ${u.cd})` : '  (ready)'}`, x + 20, y, 16, '#ffd23e', 'left', true);
      y = wrap(c, cls.ability.desc, x + 20, y + 20, w - 40, 14, DIM, 18) + 2;
    }
    if (cls.passive) y = wrap(c, 'Passive: ' + cls.passive, x + 20, y + 14, w - 40, 14, '#a8c8a0', 18) + 2;
  }
  // forecast
  if (G.forecast && G.forecastTarget) {
    const f = G.forecast, d = G.forecastTarget;
    panel(c, x + 16, y + 2, w - 32, 118, 'rgba(58,26,16,0.95)');
    text(c, `⚔ ${G.selected.name} → ${d.name} (${CLASSES[d.cls].name})`, x + 32, y + 28, 17, '#ffb59a', 'left', true);
    text(c, `${f.hit}% hit · ${f.dmg} dmg${f.kills ? ' · LETHAL!' : ''} · ${f.crit}% crit (${f.critDmg})${f.flank ? ' · FLANKING' : ''}`,
      x + 32, y + 54, 17, '#fff', 'left', true, 'Verdana,sans-serif');
    const why = f.reasons.length ? f.reasons.map((r) => `${r[0]} ${r[1] > 0 ? '+' : ''}${r[1]}`).join('   ') : 'clean shot, no modifiers';
    wrap(c, why, x + 32, y + 78, w - 64, 13.5, DIM, 17);
    text(c, 'Click the target again to strike · Esc to cancel', x + 32, y + 110, 13, '#ffd23e');
    y += 126;
  } else if (G.hint) {
    y = wrap(c, G.hint, x + 20, y + 18, w - 40, 15, '#ffe9b8', 20) + 4;
  }
  // buttons (layout computed in main)
  for (const b of G.buttons) {
    const hov = G.hoverBtn === b.id;
    c.fillStyle = b.disabled ? 'rgba(90,75,60,0.5)' : b.active ? '#b03a2e' : hov ? '#6b4a26' : 'rgba(90,64,36,0.9)';
    rr(c, b.x, b.y, b.w, b.h, 9); c.fill();
    c.strokeStyle = b.active ? '#ffd23e' : 'rgba(232,179,75,0.6)'; c.lineWidth = b.active ? 2.5 : 1.4; c.stroke();
    text(c, b.label, b.x + b.w / 2, b.y + (b.sub ? 22 : 29), 16, b.disabled ? '#9a8a76' : '#fff', 'center', true, 'Verdana,sans-serif');
    if (b.sub) text(c, b.sub, b.x + b.w / 2, b.y + 40, 12, b.disabled ? '#8a7a66' : '#e8d9b8', 'center', false, 'Verdana,sans-serif');
  }
}

function drawLog(c, G) {
  panel(c, 16, 608, 684, 100);
  text(c, 'BATTLE LOG', 34, 630, 11, GOLD, 'left', true, 'Verdana,sans-serif');
  G.log.slice(-4).forEach((line, i) => {
    text(c, line, 34, 652 + i * 17, 14.5, i === Math.min(3, G.log.length - 1) ? INK : DIM);
  });
  panel(c, 716, 608, 548, 100);
  text(c, 'CONTROLS', 736, 630, 11, GOLD, 'left', true, 'Verdana,sans-serif');
  const lines = [
    'Click hero → blue tiles = move · red ring = attack · click foe = forecast',
    'Keys: Tab next hero · A attack · Q ability · G guard · Space end turn',
    'Forest/ruins = cover · hills = high ground · flank for +15 hit · M mute',
  ];
  lines.forEach((l, i) => text(c, l, 736, 652 + i * 17, 14, DIM));
}

function drawOverlays(c, G, t) {
  if (G.phase !== 'player' || !G.selected) return;
  if (G.mode === 'move' && G.reach) {
    for (const [k, cost] of G.reach.cost) {
      const [x, y] = k.split(',').map(Number);
      if (x === G.selected.x && y === G.selected.y) continue;
      const [px, py] = tileXY(x, y);
      c.fillStyle = 'rgba(70,150,255,0.22)'; c.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      c.strokeStyle = 'rgba(150,205,255,0.8)'; c.lineWidth = 1.4; c.strokeRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5);
      text(c, `${cost}`, px + TILE - 9, py + 15, 11, '#cfe8ff', 'center', true, 'Verdana,sans-serif');
    }
  }
  if (G.mode === 'attack' || G.mode === 'ability' || G.mode === 'heal') {
    for (const tile of G.targetTiles || []) {
      const [px, py] = tileXY(tile.x, tile.y);
      c.fillStyle = G.mode === 'heal' ? 'rgba(110,220,130,0.30)' : 'rgba(255,70,50,0.26)';
      c.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      c.strokeStyle = G.mode === 'heal' ? '#7fe08f' : '#ff7a5c'; c.lineWidth = 1.6;
      c.strokeRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5);
    }
  }
  if (G.aoeTiles) for (const tile of G.aoeTiles) {
    const [px, py] = tileXY(tile.x, tile.y);
    c.fillStyle = 'rgba(255,140,40,0.5)'; c.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
    c.strokeStyle = '#ffb03a'; c.lineWidth = 2.4; c.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
  }
  if (G.hoverPath && G.hoverPath.length > 1) {
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.setLineDash([7, 6]); c.lineJoin = 'round';
    c.beginPath();
    G.hoverPath.forEach((p, i) => {
      const [px, py] = tileXY(p.x, p.y);
      i ? c.lineTo(px + TILE / 2, py + TILE / 2) : c.moveTo(px + TILE / 2, py + TILE / 2);
    });
    c.stroke(); c.setLineDash([]);
  }
  if (G.hover) {
    const [px, py] = tileXY(G.hover.x, G.hover.y);
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2.4;
    c.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
    const terr = terrainAt(G.map, G.hover.x, G.hover.y);
    const label = terr.name + (terr.cover ? ` · cover −${terr.cover}` : '') + (terr.elev ? ' · high ground' : '');
    c.font = 'bold 13px Verdana,sans-serif';
    const tw = c.measureText(label).width + 18;
    const lx = Math.min(px, BOARD_X + COLS * TILE - tw), ly = Math.max(BOARD_Y + 2, py - 28);
    c.fillStyle = 'rgba(20,14,8,0.92)'; rr(c, lx, ly, tw, 24, 6); c.fill();
    text(c, label, lx + 9, ly + 16, 13, '#ffe9b8', 'left', true, 'Verdana,sans-serif');
  }
  // pulsing rings on attackable foes in move mode too (so options read at once)
  if (G.mode === 'move') for (const foe of G.attackable || []) {
    const [px, py] = tileXY(foe.x, foe.y);
    c.strokeStyle = `rgba(255,90,60,${0.65 + Math.sin(t / 160) * 0.35})`; c.lineWidth = 3;
    c.beginPath(); c.ellipse(px + TILE / 2, py + TILE - 9, 22, 8, 0, 0, 7); c.stroke();
    text(c, '⚔', px + TILE - 10, py + 18, 15, '#ff9a7a', 'center', true);
  }
}

function drawFx(c, G) {
  for (const p of G.projectiles) {
    c.strokeStyle = p.color; c.lineWidth = 3.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05); c.lineTo(p.x, p.y); c.stroke();
    c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
  }
  for (const p of G.particles) {
    c.globalAlpha = Math.max(0, p.life / p.maxLife);
    c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  for (const f of G.floaters) {
    c.globalAlpha = Math.min(1, f.life / 500);
    text(c, f.text, f.x, f.y, f.size, f.color, 'center', true, 'Verdana,sans-serif');
  }
  c.globalAlpha = 1;
}

function drawBanner(c, G, t) {
  if (!G.banner || t > G.banner.until) return;
  const remain = G.banner.until - t;
  const a = Math.min(1, remain / 350, (G.banner.dur - remain) / 250 + 0.2);
  c.save(); c.globalAlpha = Math.max(0, a);
  c.fillStyle = 'rgba(16,10,6,0.78)'; c.fillRect(0, 300, W, 118);
  c.fillStyle = GOLD; c.fillRect(0, 300, W, 3); c.fillRect(0, 415, W, 3);
  text(c, G.banner.text, W / 2, 356, 44, G.banner.color || INK, 'center', true);
  if (G.banner.sub) text(c, G.banner.sub, W / 2, 392, 19, DIM, 'center');
  c.restore();
}

// ---------- screens ----------
function backdrop(c, G, t) {
  const grad = c.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#2b1a10'); grad.addColorStop(0.55, '#1d1209'); grad.addColorStop(1, '#120b06');
  c.fillStyle = grad; c.fillRect(0, 0, W, H);
  // ember motes
  for (let i = 0; i < 70; i++) {
    const x = (hash(i, 3, 1) * W + t * 0.012 * (1 + hash(i, 3, 2))) % W;
    const y = H - ((hash(i, 3, 3) * H + t * 0.03 * (0.5 + hash(i, 3, 4))) % H);
    c.fillStyle = `rgba(255,${140 + Math.floor(hash(i, 3, 5) * 80)},60,${0.25 + hash(i, 3, 6) * 0.5})`;
    c.beginPath(); c.arc(x, y, 1.4 + hash(i, 3, 7) * 2.2, 0, 7); c.fill();
  }
  // distant burning hills
  c.fillStyle = '#241407';
  c.beginPath(); c.moveTo(0, 560);
  for (let x = 0; x <= W; x += 80) c.lineTo(x, 500 + hash(x, 9, 1) * 70);
  c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
}

function drawTitle(c, G, t) {
  backdrop(c, G, t);
  // banner pole + flag
  c.fillStyle = '#3a2c1a'; c.fillRect(632, 66, 7, 210);
  const wave = Math.sin(t / 300) * 6;
  c.fillStyle = '#b03a2e';
  c.beginPath(); c.moveTo(639, 74); c.quadraticCurveTo(720, 66 + wave, 806, 92 + wave);
  c.quadraticCurveTo(720, 116 + wave, 639, 132); c.closePath(); c.fill();
  c.fillStyle = GOLD; c.beginPath(); c.arc(688, 100 + wave / 2, 15, 0, 7); c.fill();
  c.fillStyle = '#b03a2e'; c.beginPath(); c.arc(688, 100 + wave / 2, 9, 0, 7); c.fill();
  text(c, 'ASHEN BANNER', W / 2, 196, 84, GOLD, 'center', true);
  text(c, 'T A C T I C S   O F   T H E   E M B E R   V A L E', W / 2, 232, 21, DIM, 'center', true, 'Verdana,sans-serif');
  wrap(c, 'Vesskar the Ash Warlord has burned the vale and seized the Banner Gate. Lead five heroes through three battles — use cover, high ground and flanking, combine their abilities, and take the gate back.',
    300, 268, 680, 17, INK, 24);
  // hero roster
  const roster = [['vanguard', 'Bram'], ['ranger', 'Sella'], ['pyre', 'Ivo'], ['cleric', 'Mira'], ['rogue', 'Finn']];
  roster.forEach(([cls, name], i) => {
    const x = 240 + i * 164, y = 356;
    panel(c, x, y, 148, 132);
    drawUnitFigure(c, { cls, side: 'hero', face: 1, id: i + 1 }, x + 74, y + 56, 1.15, t);
    text(c, name, x + 74, y + 104, 18, INK, 'center', true);
    text(c, CLASSES[cls].name, x + 74, y + 124, 13, DIM, 'center');
  });
  for (const b of G.buttons) {
    const hov = G.hoverBtn === b.id;
    c.fillStyle = hov ? '#c94a30' : '#b03a2e'; rr(c, b.x, b.y, b.w, b.h, 12); c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 2.5; c.stroke();
    text(c, b.label, b.x + b.w / 2, b.y + 38, 24, '#fff', 'center', true, 'Verdana,sans-serif');
    if (b.sub) text(c, b.sub, b.x + b.w / 2, b.y + 62, 14, '#ffe9b8', 'center');
  }
  text(c, 'Mouse + keyboard · 3-map campaign · abilities, cover, elevation, flanking, enemy AI · M mute',
    W / 2, 684, 15, DIM, 'center');
}

function drawUpgrade(c, G, t) {
  backdrop(c, G, t);
  text(c, 'VICTORY!', W / 2, 130, 56, GOLD, 'center', true);
  text(c, `${G.map.name} is yours. The banner still flies.`, W / 2, 168, 20, INK, 'center');
  text(c, `Turns ${G.turn} · Heroes standing ${G.units.filter((u) => u.side === 'hero' && u.hp > 0).length}/5 · Score ${G.score} — choose one boon before the next battle:`,
    W / 2, 204, 17, DIM, 'center');
  G.upgradeChoices.forEach((up, i) => {
    const x = 190 + i * 310, y = 250, w = 280, h = 210;
    const hov = G.hoverBtn === 'up' + i;
    panel(c, x, y, w, h, hov ? 'rgba(74,44,20,0.96)' : PANEL);
    text(c, '✦', x + w / 2, y + 58, 40, GOLD, 'center', true);
    text(c, up.name, x + w / 2, y + 104, 23, INK, 'center', true);
    wrap(c, up.desc, x + 28, y + 140, w - 56, 16, DIM, 22);
  });
  text(c, 'Heroes mend half their wounds; the fallen rise scarred. Click a boon to march on.', W / 2, 530, 16, DIM, 'center');
}

function drawEnd(c, G, t, won) {
  backdrop(c, G, t);
  text(c, won ? 'THE GATE IS OURS' : 'THE BANNER FALLS', W / 2, 200, 64, won ? GOLD : '#ff8a6a', 'center', true);
  const lines = won
    ? ['Vesskar is ash on the wind. The Ember Vale breathes again,',
       'and five names are carved beneath the banner they carried home.']
    : ['The last hero falls, and the vale goes dark under drifting ash.',
       'But banners have risen from worse.'];
  lines.forEach((l, i) => text(c, l, W / 2, 252 + i * 28, 19, INK, 'center'));
  const heroesAlive = G.units.filter((u) => u.side === 'hero' && u.hp > 0).length;
  panel(c, 440, 330, 400, 150);
  text(c, `Final score   ${G.score}`, W / 2, 378, 24, '#ffe9b8', 'center', true, 'Verdana,sans-serif');
  text(c, `Battles won   ${G.mapsWon}/3      Heroes standing   ${heroesAlive}/5`, W / 2, 414, 17, DIM, 'center', false, 'Verdana,sans-serif');
  text(c, `Foes slain   ${G.kills}      Turns taken   ${G.totalTurns}`, W / 2, 444, 17, DIM, 'center', false, 'Verdana,sans-serif');
  if (won) text(c, `Campaign grade:  ${G.grade}`, W / 2, 522, 30, GOLD, 'center', true);
  for (const b of G.buttons) {
    const hov = G.hoverBtn === b.id;
    c.fillStyle = hov ? '#c94a30' : '#b03a2e'; rr(c, b.x, b.y, b.w, b.h, 12); c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 2.5; c.stroke();
    text(c, b.label, b.x + b.w / 2, b.y + 38, 22, '#fff', 'center', true, 'Verdana,sans-serif');
  }
}

export function draw(c, G, t) {
  c.save();
  if (G.shake > 0) c.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
  if (G.screen === 'title') { drawTitle(c, G, t); c.restore(); return; }
  if (G.screen === 'upgrade') { drawUpgrade(c, G, t); c.restore(); return; }
  if (G.screen === 'victory' || G.screen === 'defeat') { drawEnd(c, G, t, G.screen === 'victory'); c.restore(); return; }
  const grad = c.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#241a10'); grad.addColorStop(1, '#171008');
  c.fillStyle = grad; c.fillRect(-20, -20, W + 40, H + 40);
  drawTopBar(c, G, t);
  drawTerrain(c, G.map, t);
  drawOverlays(c, G, t);
  const sorted = [...G.units.filter((u) => u.hp > 0)].sort((a, b) => a.py - b.py);
  for (const u of sorted) drawUnit(c, u, t, G);
  drawFx(c, G);
  drawRightPanel(c, G, t);
  drawLog(c, G);
  drawBanner(c, G, t);
  c.restore();
}
