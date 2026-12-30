// Crew13 HQ, the flat pixel-art view. Used when 3D graphics are not available, or when you choose Flat.
import { HR, SK, STAGE, TEAM, colorOf, nameOf } from './team.js';

export function create({ scene, canvas, tagBox, mode: startMode }) {
/* ---------- Building plan, in world pixels ---------- */
const W = 620, H = 414, FEET = [370, 296, 222, 148, 74], LIFT = 310;
const ROOMS = [
  { id: 'plan', lv: 3, x: 46, desks: [100, 200] }, { id: 'design', lv: 3, x: 332, desks: [366, 440, 514] },
  { id: 'build', lv: 2, x: 46, desks: [76, 134, 192, 250] }, { id: 'pages', lv: 2, x: 332, desks: [362, 420, 478, 536] },
  { id: 'check', lv: 1, x: 46, desks: [84, 160, 236] }, { id: 'guest', lv: 1, x: 332, desks: [362, 414, 466] }];
const RW = 242, roomOf = s => ROOMS.find(r => r.id === s);
const REST = [[0, 78], [0, 98], [0, 128], [0, 148], [0, 176], [0, 196], [0, 216], [0, 236], [0, 256], [0, 276], [4, 100], [4, 128], [4, 156], [4, 462], [4, 490], [4, 518]];
const LEADX = [386, 424, 462], DOOR = 552;

/* ---------- Pixel helpers ---------- */
let g; // the canvas being drawn on
const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
const make = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const old = g; g = c.getContext('2d', { willReadFrequently: true }); f(g); g = old; return c; };
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const DIG = ['757', '262', '717', '717', '551', '747', '747', '711', '757', '757'];
const GL = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001010010', 8: '111101111101111', 9: '111101111001111', '?': '111001010000010', C: '111100100100111', R: '110101110101101', E: '111100110100111', W: '101101101111101', '!': '010010010000010', '*': '000101010101000' };
const glyphs = (t, x, y, c, s = 1) => { for (const ch of String(t)) { const b = GL[ch]; for (let i = 0; i < 15; i++) if (b[i] === '1') R(x + (i % 3) * s, y + (i / 3 | 0) * s, s, s, c); x += 4 * s; } };

const BIG = ['01110100011000010000100001000101110', '11110100011000111110101001001010001', '11111100001000011110100001000011111', '10001100011000110101101011101110001', '00100011000010000100001000010001110', '01110100010000100110000011000101110'];
const sign = (x, y, c) => BIG.forEach((b, n) => { for (let i = 0; i < 35; i++) if (b[i] === '1') R(x + n * 37 + (i % 5) * 6, y + (i / 5 | 0) * 6, 6, 6, c); });

/* ---------- People ---------- */
const cache = new Map();
function person(type, no, pose, dir) {
  const key = type + no + pose + dir; if (cache.has(key)) return cache.get(key);
  const t = TEAM[type], seed = [...type].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) >>> 0;
  const [skin, hair, style, extra] = t ? [SK[t[3]], HR[t[4]], t[5], t[6]] : type === 'lead' ? [SK[1], HR[0], ['short', 'long', 'side'][no % 3], no % 2 ? 'glasses' : ''] : [SK[seed % 4], HR[seed % 6], ['short', 'side', 'curly'][seed % 3], ''];
  const [c, d] = colorOf(type), dk = '#1b1030', lit = 'rgba(255,255,255,.22)', shade = 'rgba(20,8,40,.22)';
  const base = make(22, 38, () => {
    const sit = pose[0] === 's', walk = pose[0] === 'w', f = +pose[1] || 0, y = sit ? 0 : (walk && f % 2 ? -1 : 0), o = 2 + y;
    // legs
    if (!sit) {
      const a = walk ? [[-2, 2], [0, 0], [2, -2], [0, 0]][f] : [0, 0];
      R(7 + a[0], 28, 3, 7, '#35425f'); R(12 + a[1], 28, 3, 7, '#2b3550');
      R(7 + a[0] + (dir > 0 ? 0 : -1), 34, 4, 2, '#f4efe6'); R(12 + a[1] + (dir > 0 ? 0 : -1), 34, 4, 2, '#d9d2c6');
    }
    // arms behind or on the keyboard
    const arm = (x, y1, h) => { R(x, y1, 3, h - 2, d); R(x, y1 + h - 2, 3, 2, skin); };
    if (pose === 'up') { arm(3, 17 + y, 9); R(16, 9 + y, 3, 8, d); R(16, 6 + y, 3, 3, skin); }
    else if (sit) { arm(3, 17, f ? 8 : 9); arm(16, 17, f ? 9 : 8); }
    else { const s = walk ? [1, 0, -1, 0][f] : 0; arm(3 + s, 17 + y, 9); arm(16 - s, 17 + y, 9); }
    // shirt
    R(6, 15 + o - 1, 10, 13, c); R(6, 15 + o - 1, 1, 13, lit); R(14, 15 + o - 1, 2, 13, d); R(8, 15 + o - 1, 6, 1, '#fff'); R(10, 16 + o - 1, 2, 1, '#fff'); R(6, 26 + o - 1, 10, 1, type === 'lead' ? '#1f1235' : '#fff');
    const s = String(no); if (type === 'lead') glyphs('C', 9, 19 + o - 1, dk); else if (t) glyphs(s, s.length > 1 ? 7 : 9, 19 + o - 1, '#fff'); else { R(9, 20 + o, 4, 3, '#fff'); R(10, 21 + o, 2, 1, dk); }
    // neck and head
    R(9, 13 + o - 1, 4, 2, skin); R(9, 14 + o - 1, 4, 1, shade);
    R(6, 4 + o - 1, 10, 10, skin); R(5, 8 + o - 1, 12, 3, skin); R(14, 5 + o - 1, 2, 9, shade); R(7, 13 + o - 1, 8, 1, shade);
    const e = dir > 0 ? 1 : dir < 0 ? -1 : 0, h = o - 1;
    if (pose !== 'b') { R(8 + e, 8 + h, 1, 2, dk); R(12 + e, 8 + h, 1, 2, dk); } else { R(8 + e, 9 + h, 1, 1, dk); R(12 + e, 9 + h, 1, 1, dk); }
    R(9 + e, 12 + h, 3, 1, '#9b4a3c');
    if (extra === 'beard') { R(6, 11 + h, 10, 3, hair); R(9 + e, 12 + h, 3, 1, '#d9826c'); R(6, 9 + h, 1, 3, hair); R(15, 9 + h, 1, 3, hair); }
    if (style === 'cap') { R(5, 2 + h, 12, 4, d); R(6, 1 + h, 10, 2, c); R(dir < 0 ? 2 : 13, 5 + h, 7, 1, d); R(5, 6 + h, 1, 4, hair); R(16, 6 + h, 1, 4, hair); }
    else if (style === 'turban') { R(5, 2 + h, 12, 4, '#ffc21a'); R(6, 0 + h, 10, 3, '#ffc21a'); R(6, 4 + h, 10, 1, '#d99a00'); R(8, 2 + h, 7, 1, '#d99a00'); }
    else {
      R(5, 2 + h, 12, 4, hair); R(6, 1 + h, 10, 2, hair); R(5, 5 + h, 1, 4, hair); R(16, 5 + h, 1, 4, hair); R(8, 1 + h, 5, 1, lit);
      if (style === 'long') { R(4, 4 + h, 2, 13, hair); R(16, 4 + h, 2, 13, hair); R(6, 6 + h, 3, 1, hair); }
      if (style === 'bun') { R(9, -1 + h, 5, 3, hair); R(6, 6 + h, 4, 1, hair); }
      if (style === 'curly') { for (const x of [4, 7, 10, 13]) R(x, h, 4, 3, hair); R(4, 3 + h, 2, 6, hair); R(16, 3 + h, 2, 6, hair); }
      if (style === 'side') { R(6, 6 + h, 6, 1, hair); R(6, 7 + h, 2, 1, hair); }
    }
    if (extra === 'glasses') { g.fillStyle = dk; for (const x of [7 + e, 11 + e]) { R(x, 7 + h, 3, 1, dk); R(x, 10 + h, 3, 1, dk); R(x - 1, 8 + h, 1, 2, dk); R(x + 3, 8 + h, 1, 2, dk); } }
    if (extra === 'shades') { R(6 + e, 8 + h, 10, 1, dk); R(7 + e, 8 + h, 3, 2, dk); R(12 + e, 8 + h, 3, 2, dk); }
    if (extra === 'phones') { R(4, 7 + h, 2, 4, '#f6f1ff'); R(16, 7 + h, 2, 4, '#f6f1ff'); R(6, 0 + h, 10, 1, '#f6f1ff'); R(5, 1 + h, 1, 6, '#f6f1ff'); R(16, 1 + h, 1, 6, '#f6f1ff'); }
  });
  // dark outline, so people stand out in front of any wall
  const out = make(22, 38, x => { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) x.drawImage(base, a, b); x.globalCompositeOperation = 'source-in'; R(0, 0, 22, 38, '#1b1030'); x.globalCompositeOperation = 'source-over'; x.drawImage(base, 0, 0); });
  cache.set(key, out); return out;
}

/* ---------- Furniture ---------- */
const box = (x, y, w, h, c, top, side) => { R(x - 1, y - 1, w + 2, h + 2, '#1b1030'); R(x, y, w, h, c); if (top) R(x, y, w, 2, top); if (side) R(x + w - 2, y + 2, 2, h - 2, side); };
function plant(x, y, big) { box(x - 4, y - 7, 8, 7, '#c9683f', '#e58a5c', '#9b4a2a'); const n = big ? 15 : 9; for (const [a, b, w, h, c] of [[-1, -n - 6, 2, n, '#2c7a4b'], [-6, -n - 2, 5, 3, '#3da35f'], [2, -n - 5, 5, 3, '#3da35f'], [-7, -n + 3, 6, 3, '#2c7a4b'], [2, -n + 1, 7, 3, '#55c27c'], [-3, -n - 9, 5, 4, '#55c27c']]) R(x + a, y + b, w, h, c); }
function frame(x, y, w, h, c, f) { box(x, y, w, h, '#fff'); R(x + 1, y + 1, w - 2, h - 2, c); f?.(x + 2, y + 2); }
function lamp(x, y) { R(x, y, 1, 7, '#1b1030'); box(x - 6, y + 7, 13, 3, '#3b2c5c'); R(x - 5, y + 10, 11, 1, '#fff2b8'); }
function windowAt(x, y, w, h, sky) { box(x, y, w, h, sky[1]); R(x, y, w, h / 2 | 0, sky[0]); R(x + 2, y + h - 9, 5, 9, sky[2]); R(x + 9, y + h - 14, 6, 14, sky[2]); R(x + w - 11, y + h - 11, 8, 11, sky[2]); R(x + (w >> 1), y, 1, h, '#e9e2f5'); R(x, y + (h >> 1), w, 1, '#e9e2f5'); R(x - 2, y + h + 1, w + 4, 2, '#e9e2f5'); }
const PAPER = ['#ffd86b', '#ff9d8a', '#8fd8ff', '#b7f0a8', '#e3b5ff'];
const DRESS = {
  plan(x, y, sky) {
    windowAt(x + 8, y - 58, 30, 30, sky);
    box(x + 84, y - 62, 62, 34, '#f8f7ff', '#c8c2da'); // planning board
    for (let i = 0; i < 3; i++) { R(x + 88 + i * 20, y - 58, 14, 2, '#5b36e8'); if (i) R(x + 85 + i * 20, y - 58, 1, 28, '#d5cfe6'); }
    [[0, 0], [7, 0], [0, 8], [20, 0], [27, 6], [20, 14], [40, 0], [47, 0], [40, 8], [47, 8]].forEach(([a, b], i) => R(x + 88 + a, y - 53 + b, 6, 6, PAPER[i % 5]));
    frame(x + 164, y - 60, 40, 28, '#2553b8', (a, b) => { g.strokeStyle = '#cfe0ff'; g.lineWidth = 1; g.strokeRect(a + 4.5, b + 4.5, 14, 14); g.strokeRect(a + 18.5, b + 10.5, 12, 8); R(a + 10, b + 18, 4, 1, '#2553b8'); R(a + 4, b + 1, 26, 1, '#cfe0ff'); });
    box(x + 216, y - 40, 18, 37, '#8a5a34', '#b07a4c', '#6b4325'); for (let i = 0; i < 3; i++) { R(x + 218, y - 36 + i * 11, 13, 8, '#4a2c1a'); for (let k = 0; k < 4; k++) R(x + 218 + k * 3, y - 34 + i * 11, 2, 6, PAPER[(i + k) % 5]); }
    plant(x + 152, y - 3, 1);
  },
  design(x, y, sky) {
    windowAt(x + 206, y - 58, 28, 30, sky);
    frame(x + 60, y - 62, 32, 32, '#fff3d6', (a, b) => { R(a + 3, b + 4, 12, 12, '#d9301c'); R(a + 12, b + 12, 12, 12, '#1672dc'); R(a + 16, b + 3, 7, 7, '#ffc21a'); });
    for (let i = 0; i < 15; i++) R(x + 6 + (i % 5) * 9, y - 60 + (i / 5 | 0) * 9, 8, 8, ['#ff6b57', '#ffa53d', '#ffd43d', '#6bd08a', '#3ab7c9', '#d9301c', '#e07b00', '#ffc21a', '#2c9a5b', '#1672dc', '#8c1a0e', '#a85500', '#c99200', '#1c6b3e', '#5b36e8'][i]);
    R(x + 138, y - 60, 26, 1, '#1b1030'); [[138, '#ff9d8a'], [147, '#fff'], [156, '#8fd8ff']].forEach(([a, c]) => { R(x + a, y - 59, 8, 11, c); R(x + a + 2, y - 56, 4, 1, '#1b1030'); });
    // easel
    R(x + 150, y - 40, 2, 37, '#8a5a34'); R(x + 138, y - 6, 2, 3, '#8a5a34'); box(x + 136, y - 38, 20, 22, '#fffdf4'); R(x + 139, y - 34, 9, 9, '#c2187f'); R(x + 145, y - 28, 8, 9, '#ffc21a'); R(x + 138, y - 14, 3, 11, '#8a5a34'); R(x + 153, y - 14, 3, 11, '#8a5a34');
    plant(x + 229, y - 3, 1);
  },
  build(x, y, sky) {
    windowAt(x + 96, y - 58, 28, 26, sky);
    box(x + 8, y - 60, 72, 28, '#c79a63', '#dcb482'); // tool wall
    [[14, 3, 14, '#d9301c'], [21, 3, 10, '#8f8a96'], [28, 3, 16, '#3b2c5c'], [36, 9, 3, '#8f8a96'], [50, 2, 14, '#1672dc'], [57, 3, 12, '#ffc21a'], [66, 6, 6, '#00857f']].forEach(([a, w, h, c]) => { R(x + a, y - 55, w, h, c); R(x + a, y - 57, 1, 2, '#1b1030'); });
    box(x + 142, y - 62, 58, 30, '#151026'); // build monitor
    R(x + 146, y - 58, 24, 2, '#5fd6a4'); R(x + 146, y - 53, 34, 2, '#8fd8ff'); R(x + 150, y - 48, 20, 2, '#ffc21a'); R(x + 150, y - 43, 30, 2, '#5fd6a4'); R(x + 146, y - 38, 14, 2, '#ff9d8a');
    box(x + 208, y - 60, 28, 26, '#ffc21a', '#ffe08a'); for (let i = -2; i < 6; i++) { for (let k = 0; k < 6; k++) { const a = i * 9 + k; if (a >= 0 && a < 26) R(x + 209 + a, y - 40 + k, 2, 1, '#1b1030'); } } glyphs('13', x + 213, y - 56, '#1b1030', 2);
  },
  pages(x, y, sky) {
    windowAt(x + 8, y - 58, 28, 26, sky);
    for (let i = 0; i < 4; i++) frame(x + 50 + i * 27, y - 62, 20, 30, ['#fff', '#ffe9f5', '#fff8e0', '#e6f4ff'][i], (a, b) => { R(a, b, 16, 8, ['#c2187f', '#1b1030', '#ffc21a', '#1672dc'][i]); R(a, b + 11, 12, 2, '#8f8a96'); R(a, b + 15, 15, 1, '#c8c2da'); R(a, b + 18, 7, 4, '#c2187f'); });
    R(x + 170, y - 63, 60, 1, '#1b1030'); for (let i = 0; i < 8; i++) R(x + 172 + i * 7, y - 62, 5, 4 + (i % 2), PAPER[i % 5]);
    frame(x + 178, y - 54, 44, 22, '#1b1030', (a, b) => { R(a + 2, b + 12, 5, 5, '#5fd6a4'); R(a + 10, b + 9, 5, 8, '#5fd6a4'); R(a + 18, b + 6, 5, 11, '#ffc21a'); R(a + 26, b + 3, 5, 14, '#ff9d8a'); R(a + 34, b, 4, 17, '#c2187f'); });
  },
  check(x, y, sky) {
    windowAt(x + 206, y - 58, 28, 28, sky);
    box(x + 8, y - 62, 52, 32, '#f8f7ff', '#c8c2da'); for (let i = 0; i < 4; i++) { R(x + 12, y - 57 + i * 6, 4, 4, i === 2 ? '#d9301c' : '#2c9a5b'); R(x + 19, y - 56 + i * 6, [30, 24, 34, 20][i], 2, '#8f8a96'); }
    frame(x + 76, y - 60, 28, 30, '#00857f', (a, b) => { R(a + 6, b + 3, 12, 11, '#fff'); R(a + 8, b + 14, 8, 5, '#fff'); R(a + 10, b + 19, 4, 3, '#fff'); R(a + 9, b + 9, 2, 4, '#00857f'); R(a + 11, b + 11, 2, 3, '#00857f'); R(a + 13, b + 6, 2, 6, '#00857f'); });
    box(x + 124, y - 46, 50, 3, '#8a5a34'); [['#8fd8ff', 6], ['#b7f0a8', 9], ['#ff9d8a', 7], ['#ffd86b', 10]].forEach(([c, h], i) => { R(x + 126 + i * 12, y - 47 - h - 3, 8, h + 3, '#e9f5ff'); R(x + 126 + i * 12, y - 47 - h, 8, h, c); R(x + 125 + i * 12, y - 47 - h - 4, 10, 1, '#1b1030'); });
    box(x + 104, y - 30, 14, 27, '#5a6478', '#8b95aa', '#434c5e'); R(x + 107, y - 20, 5, 5, '#ffc21a');
  },
  guest(x, y) {
    for (let i = 0; i < 3; i++) box(x + 172 + i * 23, y - 58, 20, 55, '#26203a', '#4a4068', '#171226');
    frame(x + 10, y - 60, 34, 22, '#3b2c5c', (a, b) => { R(a + 4, b + 4, 5, 5, '#ffc21a'); R(a + 13, b + 8, 13, 2, '#fff'); R(a + 13, b + 12, 9, 2, '#c3b8d8'); });
    box(x + 58, y - 54, 90, 3, '#4a4068'); for (let i = 0; i < 9; i++) R(x + 62 + i * 9, y - 51, 1, 5 + (i * 7) % 6, PAPER[i % 5]);
  },
};
const WALL = { plan: ['#cfc4f4', '#b9abe9'], design: ['#c4defa', '#a9cbef'], build: ['#f7cfc0', '#eab6a4'], pages: ['#f6cbe2', '#e8b0cf'], check: ['#bfe6de', '#a3d4ca'], guest: ['#8d85aa', '#7a7298'] };

function building(sky) {
  // roof
  R(36, 74, 548, 8, '#1b1030'); R(38, 74, 544, 6, '#7a5bd0'); R(38, 74, 544, 2, '#a98cf0');
  for (const x of [38, 574]) { R(x, 62, 8, 12, '#1b1030'); R(x + 1, 63, 6, 11, '#7a5bd0'); }
  for (let x = 46; x < 574; x += 12) { R(x, 64, 1, 10, '#c3b8d8'); } R(46, 63, 528, 1, '#c3b8d8');
  box(60, 34, 26, 26, '#a8623a', '#c67f52', '#834826'); R(60, 42, 26, 1, '#5d3018'); R(60, 52, 26, 1, '#5d3018'); R(58, 29, 30, 5, '#1b1030'); R(60, 30, 26, 3, '#c67f52'); R(62, 61, 2, 13, '#1b1030'); R(82, 61, 2, 13, '#1b1030'); // water tank
  R(548, 12, 2, 62, '#1b1030'); R(542, 22, 14, 1, '#1b1030'); R(544, 30, 10, 1, '#1b1030'); R(540, 40, 18, 1, '#1b1030'); // mast
  plant(178, 74, 1); plant(442, 74, 1); box(476, 66, 34, 3, '#c79a63'); R(480, 69, 2, 5, '#1b1030'); R(504, 69, 2, 5, '#1b1030');
  box(290, 46, 40, 28, '#5d43a8', '#7a5bd0', '#4a3488'); // lift house
  // shell
  R(36, 82, 548, 290, '#1b1030'); R(38, 82, 6, 290, '#6a4cc0'); R(576, 82, 6, 290, '#4f369a'); R(38, 82, 2, 290, '#8c70de');
  for (const r of ROOMS) {
    const y = FEET[r.lv], [a, b] = WALL[r.id]; r.y = y;
    R(r.x, y - 66, RW, 66, a); for (let i = 0; i < RW; i += 22) R(r.x + i, y - 66, 11, 56, 'rgba(255,255,255,.12)');
    R(r.x, y - 66, RW, 2, b); R(r.x, y - 14, RW, 3, b); R(r.x, y - 11, RW, 11, r.id === 'guest' ? '#4a4564' : '#b98556'); R(r.x, y - 11, RW, 1, '#1b1030');
    for (let i = 8; i < RW; i += 26) R(r.x + i, y - 10, 1, 10, 'rgba(40,16,10,.25)'); R(r.x, y - 5, RW, 1, 'rgba(40,16,10,.18)');
    DRESS[r.id](r.x, y - 4 + 4, sky); r.desks.forEach(d => lamp(d, y - 66));
    R(r.x - 4, y, RW + 6, 6, '#4f369a'); R(r.x - 4, y, RW + 6, 1, '#8c70de');
  }
  // lobby
  const y = FEET[0];
  R(46, y - 66, 528, 66, '#f3dfb6'); for (let i = 0; i < 528; i += 24) R(46 + i, y - 66, 12, 56, 'rgba(255,255,255,.16)'); R(46, y - 66, 528, 2, '#dcc08a');
  R(46, y - 13, 528, 13, '#5b4a86'); for (let i = 0; i < 528; i += 24) { R(46 + i, y - 12, 12, 6, '#6b5a98'); R(58 + i, y - 6, 12, 6, '#6b5a98'); } R(46, y - 13, 528, 1, '#1b1030');
  // cafe
  box(52, y - 62, 58, 16, '#3b2c5c', '#5a4684'); R(56, y - 58, 20, 2, '#ffc21a'); R(56, y - 54, 32, 1, '#fff'); R(56, y - 51, 26, 1, '#fff'); R(94, y - 58, 10, 1, '#fff');
  box(50, y - 27, 24, 24, '#8a5a34', '#c79a63', '#6b4325'); box(53, y - 41, 15, 14, '#c8c2da', '#fff', '#8f8a96'); R(56, y - 36, 5, 3, '#1b1030'); R(58, y - 31, 3, 4, '#fff'); R(63, y - 38, 2, 2, '#d9301c');
  windowAt(122, y - 60, 40, 30, sky); windowAt(176, y - 60, 40, 30, sky);
  box(228, y - 54, 40, 24, '#3b2c5c'); glyphs('13', 236, y - 50, '#ffc21a', 3);
  // reception
  R(352, y - 64, 126, 20, '#1b1030'); R(354, y - 62, 122, 16, '#5b36e8'); glyphs('13', 446, y - 59, '#ffc21a', 2); R(360, y - 57, 78, 2, '#a98cf0'); R(360, y - 53, 50, 2, '#a98cf0');
  plant(346, y - 3, 1); plant(516, y - 3, 1);
  box(DOOR - 18, y - 46, 38, 43, '#9fdcff', '#d5f1ff'); R(DOOR, y - 46, 2, 43, '#1b1030'); R(DOOR - 14, y - 40, 3, 20, '#d5f1ff'); R(DOOR - 4, y - 25, 2, 6, '#1b1030'); R(DOOR + 4, y - 25, 2, 6, '#1b1030'); box(DOOR - 18, y - 57, 38, 8, '#2c9a5b'); R(DOOR - 10, y - 54, 22, 2, '#fff');
  // lift shaft
  for (let i = 0; i < 4; i++) { const f = FEET[i]; R(290, f - 68, 40, 68, '#2a1b47'); R(292, f - 66, 36, 66, '#3b2c5c'); R(300, f - 68, 1, 74, '#5a4684'); R(319, f - 68, 1, 74, '#5a4684'); if (i) R(290, f, 40, 6, '#2a1b47'); R(300, f, 1, 6, '#5a4684'); R(319, f, 1, 6, '#5a4684'); }
  // street
  R(-400, y + 2, 1420, 40, '#8f86a8'); R(-400, y + 2, 1420, 2, '#b8b0cc'); for (let i = -400; i < 1020; i += 20) R(i, y + 4, 1, 8, '#776e92'); R(-400, y + 12, 1420, 30, '#3a3350'); for (let i = -400; i < 1020; i += 34) R(i, y + 20, 16, 2, '#ffc21a');
  R(36, y, 548, 3, '#1b1030');
}
// Things in front of the people
function desk(x, y, on, seed, t, kind) {
  R(x - 22, y - 16, 44, 15, 'rgba(27,16,48,.0)'); box(x - 21, y - 16, 42, 4, '#e8c08a', '#f7dcb0'); R(x - 21, y - 12, 42, 2, '#a06a3c'); R(x - 19, y - 11, 3, 10, '#4a2c1a'); R(x + 16, y - 11, 3, 10, '#4a2c1a'); R(x - 8, y - 11, 16, 5, 'rgba(27,16,48,.35)');
  box(x + 9, y - 30, 14, 11, on ? '#152a4a' : '#26203a'); R(x + 15, y - 19, 3, 3, '#1b1030');
  if (on) for (let i = 0; i < 4; i++) { const w = 3 + ((seed * 7 + i * 5 + (t * 3 | 0) * (i + 1)) % 8); R(x + 11, y - 28 + i * 2, w, 1, ['#5fd6a4', '#8fd8ff', '#ffc21a', '#ff9d8a'][(i + seed) % 4]); }
  if (kind % 3 === 0) { R(x - 18, y - 20, 4, 4, '#fff'); R(x - 14, y - 19, 1, 2, '#fff'); } else if (kind % 3 === 1) { R(x - 19, y - 18, 8, 2, '#d9301c'); R(x - 18, y - 20, 7, 2, '#1672dc'); } else { R(x - 17, y - 19, 4, 3, '#c9683f'); R(x - 18, y - 23, 6, 4, '#3da35f'); }
  R(x - 7, y - 18, 13, 2, '#c8c2da');
}

/* ---------- Sky and city ---------- */
const SKIES = {
  day: { top: '#6fc3f7', low: '#d8f1ff', far: '#a9cde8', near: '#7fa9cc', win: '#cfe7f7', glass: ['#8fd4fb', '#c9ecff', '#7fa9cc'], dim: 'rgba(31,18,53,.26)' },
  night: { top: '#160b33', low: '#5a2f86', far: '#34205f', near: '#251548', win: '#ffd86b', glass: ['#1c1140', '#4a2a78', '#120a28'], dim: 'rgba(14,7,34,.66)' } };
let mode = startMode;
let VW = W, VH = H, ox = 0, oy = 0, k = 2, scale = 1, back = null;
function city() {
  const s = SKIES[mode], q = rnd(42), gy = FEET[0] + oy;
  const n = 14; for (let i = 0; i < n; i++) { const a = i / (n - 1), h = (x, j) => parseInt(x.slice(1 + j * 2, 3 + j * 2), 16); R(0, i * gy / n, VW, Math.ceil(gy / n) + 1, `rgb(${[0, 1, 2].map(j => Math.round(h(s.top, j) * (1 - a) + h(s.low, j) * a))})`); }
  if (mode === 'night') { for (let i = 0; i < 90; i++) R(q() * VW, q() * gy * .55, 1, 1, i % 4 ? '#c3b8f0' : '#fff'); const mx = VW * .9, my = 30; R(mx - 8, my - 10, 16, 20, '#fff2c9'); R(mx - 10, my - 8, 20, 16, '#fff2c9'); R(mx - 4, my - 4, 4, 4, '#e8d59c'); R(mx + 3, my + 2, 3, 3, '#e8d59c'); }
  else { const mx = VW * .9, my = 30; R(mx - 9, my - 11, 18, 22, '#fff0a8'); R(mx - 11, my - 9, 22, 18, '#fff0a8'); }
  for (const [c, lo, hi, w, p] of [[s.far, 90, 220, 34, .22], [s.near, 50, 150, 44, .3]]) for (let x = -10; x < VW;) { const bw = w * (.6 + q() * .8) | 0, bh = lo + q() * (hi - lo) | 0; R(x, gy - bh, bw, bh, c); if (q() > .6) R(x + bw / 2, gy - bh - 9, 1, 9, c); for (let a = 4; a < bw - 4; a += 6) for (let b = 6; b < bh - 6; b += 9) if (q() < p) R(x + a, gy - bh + b, 2, 3, s.win); x += bw + (q() * 6 | 0); }
}
function rebuild() {
  back = make(VW, VH, () => { city(); g.translate(ox, oy); building(SKIES[mode].glass);
    for (const x of [8, 606]) { R(x, FEET[0] - 52, 2, 56, '#1b1030'); R(x - 5, FEET[0] - 54, 12, 3, '#1b1030'); } // street lamps
    for (const x of [-30, 650, -110, 730]) { R(x, FEET[0] - 20, 4, 24, '#5d3a22'); R(x - 12, FEET[0] - 44, 28, 18, '#2c7a4b'); R(x - 8, FEET[0] - 52, 20, 14, '#3da35f'); R(x - 4, FEET[0] - 49, 9, 6, '#55c27c'); }
  });
}
function size() {
  const b = scene.getBoundingClientRect(); if (!b.width || !b.height) return;
  scale = Math.min(b.width / (W + 4), b.height / H); VW = Math.ceil(b.width / scale); VH = Math.ceil(b.height / scale); ox = Math.round((VW - W) / 2); oy = VH - H + 16;
  k = Math.max(1, Math.min(4, Math.ceil(scale * devicePixelRatio))); canvas.width = VW * k; canvas.height = VH * k; rebuild();
}

/* ---------- People moving about ---------- */
const still = matchMedia('(prefers-reduced-motion:reduce)');
const folk = new Map(), lift = { y: FEET[0], lv: 0, to: 0, hold: 0, open: 1 };
Object.keys(TEAM).forEach((id, i) => { const [lv, x] = REST[i]; folk.set(id, { id, type: id, no: TEAM[id][0], lv, x, y: FEET[lv], home: [lv, x], goal: [lv, x], dir: i % 2 ? 1 : -1, t: i * 1.7, mode: 'on' }); });
let view = { sessions: [], agents: [], log: [], pay: { rows: [] } };

function assign() {
  const use = {};
  for (const a of view.agents) (use[TEAM[a.type] ? a.type : a.id] ??= []).push(a);
  const free = roomOf('guest').desks.slice();
  for (const p of folk.values()) {
    p.work = use[p.id]; delete use[p.id];
    if (TEAM[p.type]) { const st = TEAM[p.type][2], mates = Object.keys(TEAM).filter(i => TEAM[i][2] === st), r = roomOf(st); p.goal = p.work ? [r.lv, r.desks[mates.indexOf(p.type)]] : p.home; }
    else if (p.type !== 'lead') { if (p.work) { const i = free.indexOf(p.seat); if (i >= 0) free.splice(i, 1); } else { p.goal = [0, DOOR]; p.gone = true; } }
  }
  for (const [id, w] of Object.entries(use)) { const seat = free.shift(); if (seat === undefined) continue; folk.set(id, { id, type: w[0].type, no: 0, lv: 0, x: DOOR, y: FEET[0], seat, goal: [1, seat], dir: -1, t: 0, mode: 'on', work: w }); }
  const top = view.sessions.slice().sort((a, b) => !!b.ask - !!a.ask || (b.state === 'work') - (a.state === 'work') || b.seen - a.seen).slice(0, 3), keep = new Set(top.map(s => 'lead:' + s.id));
  for (const p of folk.values()) if (p.type === 'lead') { p.gone = !keep.has(p.id); if (p.gone) p.goal = [0, DOOR]; }
  for (const s of top) {
    const id = 'lead:' + s.id; let p = folk.get(id);
    if (!p) { const used = [...folk.values()].filter(q => q.type === 'lead' && !q.gone).map(q => q.slot), slot = [0, 1, 2].find(i => !used.includes(i)) ?? 0; folk.set(id, p = { id, type: 'lead', no: slot, slot, lv: 0, x: DOOR, y: FEET[0], dir: -1, t: 0, mode: 'on' }); }
    p.goal = [0, LEADX[p.slot]]; p.session = s; p.gone = false;
  }
}
function step(dt) {
  const fast = still.matches;
  for (const p of folk.values()) {
    p.t += dt; p.moving = false;
    const [lv, gx] = p.goal;
    if (fast) { p.mode = 'on'; p.lv = lv; p.x = gx; p.y = FEET[lv]; if (p.gone) folk.delete(p.id); continue; }
    if (p.mode === 'in') { p.y = lift.y; continue; }
    p.y = FEET[p.lv];
    const tx = p.lv === lv ? gx : p.lv === 0 || p.lv === 4 ? LIFT + (p.x < LIFT ? -26 : 26) : LIFT + (p.x < LIFT ? -32 : 32), d = tx - p.x;
    if (Math.abs(d) > 1) { p.dir = Math.sign(d); p.x += p.dir * Math.min(Math.abs(d), 62 * dt); p.moving = true; p.wait = 0; }
    else if (p.lv !== lv) { p.wait = 1; p.dir = p.x < LIFT ? 1 : -1; if (lift.open && lift.lv === p.lv && [...folk.values()].filter(q => q.mode === 'in').length < 6) { p.mode = 'in'; p.wait = 0; lift.hold = Math.max(lift.hold, .35); } }
    else { p.x = gx; p.wait = 0; if (p.gone) folk.delete(p.id); }
  }
  if (fast) return;
  // the lift: people inside go first, then the nearest floor with someone waiting
  const inside = [...folk.values()].filter(p => p.mode === 'in');
  if (lift.open) {
    for (const p of inside) if (p.goal[0] === lift.lv) { p.mode = 'on'; p.lv = lift.lv; p.x = LIFT + (p.goal[1] < LIFT ? -20 : 20); }
    if ((lift.hold -= dt) > 0) return;
    const want = inside.filter(p => p.mode === 'in').map(p => p.goal[0]).concat([...folk.values()].filter(p => p.wait).map(p => p.lv)).filter(l => l !== lift.lv);
    if (want.length) { lift.to = want.sort((a, b) => Math.abs(a - lift.lv) - Math.abs(b - lift.lv))[0]; lift.open = 0; }
  } else {
    const y = FEET[lift.to], d = y - lift.y; lift.y += Math.sign(d) * Math.min(Math.abs(d), 130 * dt);
    if (Math.abs(d) < 1) { lift.y = y; lift.lv = lift.to; lift.open = 1; lift.hold = .5; }
  }
}
const seated = p => p.mode === 'on' && !p.moving && p.lv === p.goal[0] && Math.abs(p.x - p.goal[1]) < 2 && (p.work || p.type === 'lead');

/* ---------- Drawing ---------- */
let clock = 0;
function put(p, x, y) {
  const s = seated(p), ask = p.work?.find(a => a.ask) || p.session?.ask, busy = p.work || p.session?.state === 'work';
  let pose = 'n';
  if (p.moving) pose = 'w' + (p.t * 8 & 3); else if (s && ask) pose = 'up'; else if (s && busy) pose = 's' + (p.t * 7 & 1); else if (s) pose = 's0'; else if (p.t % 4 < .14) pose = 'b';
  const img = person(p.type, p.no, pose, p.moving || p.wait ? p.dir : s ? 0 : p.dir), up = s ? 9 : 0;
  if (!s) { g.fillStyle = 'rgba(20,8,40,.3)'; g.fillRect(Math.round(x) - 7, y - 3, 14, 2); }
  g.drawImage(img, Math.round(x) - 11, Math.round(y) - 38 - up + (s ? 2 : 0));
  if (s && ask) { const b = Math.sin(clock * 6) > 0 ? 1 : 0; box(x + 12, y - 44 - b, 7, 9, '#ffc21a'); glyphs('!', x + 14, y - 42 - b, '#1b1030'); }
  if (!s && !p.moving && !p.wait && p.mode === 'on' && TEAM[p.type]?.[0] % 3 === 0) { R(x + 8, y - 13, 4, 4, '#fff'); if (clock * 2 & 1) R(x + 9, y - 16, 1, 2, 'rgba(255,255,255,.7)'); }
}
function draw(dt) {
  clock += dt; const cv = canvas, c = cv.getContext('2d'); g = c;
  c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(back, 0, 0); c.translate(ox, oy);
  const s = SKIES[mode], night = mode === 'night', all = [...folk.values()], lit = {};
  for (const p of all) if (p.work && seated(p)) lit[TEAM[p.type]?.[2] ?? 'guest'] = 1;
  // roof sign
  const flick = night && Math.sin(clock * 1.3) > .985; for (const x of [212, 246, 372, 406]) R(x, 30, 2, 44, '#1b1030'); R(204, 36, 212, 2, '#1b1030');
  sign(203, -7, '#1b1030'); sign(201, -9, flick ? '#8a6a20' : '#ffc21a');
  if (night && !flick) { const gl = c.createRadialGradient(LIFT, 12, 10, LIFT, 12, 130); gl.addColorStop(0, 'rgba(255,194,26,.28)'); gl.addColorStop(1, 'rgba(255,194,26,0)'); c.fillStyle = gl; c.fillRect(170, -120, 280, 194); }
  R(547, 10, 4, 3, clock % 1.6 < .8 ? '#ff5a45' : '#5d1a14');
  // street traffic
  const len = VW + 160, tx = ((clock * 38) % len) - ox - 80, ty = FEET[0] + 24; // auto rickshaw
  R(tx, ty - 18, 26, 4, '#ffc21a'); R(tx - 1, ty - 14, 28, 1, '#1b1030'); R(tx + 1, ty - 13, 2, 7, '#1b1030'); R(tx + 14, ty - 13, 1, 7, '#1b1030'); R(tx, ty - 7, 28, 7, '#2c7a4b'); R(tx + 20, ty - 13, 5, 6, '#bfe6ff'); R(tx + 27, ty - 5, 2, 2, '#fff2a8'); R(tx + 3, ty - 2, 5, 5, '#1b1030'); R(tx + 20, ty - 2, 5, 5, '#1b1030'); R(tx + 5, ty, 1, 1, '#c8c2da'); R(tx + 22, ty, 1, 1, '#c8c2da');
  // lift car
  const ly = lift.y; R(LIFT, 82, 1, Math.max(0, ly - 46 - 82), '#c3b8d8'); box(LIFT - 17, ly - 46, 34, 46, '#d9cff2', '#fff', '#a99bc9'); R(LIFT - 15, ly - 20, 30, 1, '#a99bc9'); R(LIFT - 17, ly - 3, 34, 3, '#7a5bd0'); R(LIFT - 6, ly - 44, 12, 1, '#fff2b8');
  const inside = all.filter(p => p.mode === 'in'); inside.forEach((p, i) => put(p, LIFT + (inside.length > 1 ? (i / (inside.length - 1) - .5) * 18 : 0), ly));
  R(LIFT - 17, ly - 20, 34, 1, '#7a5bd0'); if (!lift.open) { c.fillStyle = 'rgba(190,220,255,.22)'; c.fillRect(LIFT - 17, ly - 44, 34, 41); }
  for (let i = 1; i < 4; i++) { R(LIFT - 3, FEET[i] - 66, 7, 3, '#1b1030'); R(LIFT - 2 + (lift.lv === i ? 3 : 0), FEET[i] - 65, 2, 1, lift.lv === i ? '#5fd6a4' : '#5a4684'); }
  // server lights
  const G = roomOf('guest'); for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) { R(G.x + 175 + i * 23, FEET[1] - 53 + j * 5, 12, 2, '#171226'); const on = (clock * (view.agents.length ? 5 : 1) + i * 3 + j * 7 | 0) % 3; R(G.x + 175 + i * 23 + on * 3, FEET[1] - 53 + j * 5, 2, 2, j % 3 ? '#5fd6a4' : '#ffc21a'); }
  // people on the floors, then what stands in front of them
  all.filter(p => p.mode === 'on').sort((a, b) => !!seated(b) - !!seated(a) || a.x - b.x).filter(p => seated(p)).forEach(p => put(p, p.x, FEET[p.lv] - 4));
  for (const r of ROOMS) r.desks.forEach((d, i) => desk(d, FEET[r.lv] - 2, all.some(p => p.work && seated(p) && Math.abs(p.x - d) < 3 && p.lv === r.lv), i + r.x, clock, i + r.lv));
  const y = FEET[0]; box(366, y - 21, 116, 18, '#5b36e8', '#e8c08a', '#4526c0'); R(366, y - 19, 116, 1, '#1b1030'); for (let i = 0; i < 5; i++) R(372 + i * 22, y - 15, 16, 9, '#6d4bf0');
  for (const x of LEADX) { const on = all.some(p => p.type === 'lead' && seated(p) && Math.abs(p.x - x) < 3); box(x + 8, y - 33, 11, 9, on ? '#152a4a' : '#26203a'); if (on) { R(x + 10, y - 31, 3 + (clock * 4 | 0) % 5, 1, '#5fd6a4'); R(x + 10, y - 29, 6, 1, '#ffc21a'); R(x + 10, y - 27, 4, 1, '#8fd8ff'); } R(x + 12, y - 24, 3, 3, '#1b1030'); }
  all.filter(p => p.mode === 'on' && !seated(p)).sort((a, b) => a.x - b.x).forEach(p => put(p, p.x, FEET[p.lv] - 1));
  // light and dark
  for (const r of ROOMS) {
    const on = lit[r.id]; r.glow = (r.glow ?? 0) + ((on ? 1 : 0) - (r.glow ?? 0)) * Math.min(1, dt * 5);
    if (r.glow < .99) { c.globalAlpha = 1 - r.glow; c.fillStyle = s.dim; c.fillRect(r.x, FEET[r.lv] - 66, RW, 66); c.globalAlpha = 1; }
    if (r.glow > .02) for (const d of r.desks) { const q = c.createLinearGradient(0, FEET[r.lv] - 56, 0, FEET[r.lv]); q.addColorStop(0, `rgba(255,240,180,${(night ? .3 : .22) * r.glow})`); q.addColorStop(1, 'rgba(255,240,180,0)'); c.fillStyle = q; c.beginPath(); c.moveTo(d - 6, FEET[r.lv] - 56); c.lineTo(d + 7, FEET[r.lv] - 56); c.lineTo(d + 26, FEET[r.lv]); c.lineTo(d - 25, FEET[r.lv]); c.fill(); }
  }
  if (night) for (const x of [9, 607]) { const q = c.createRadialGradient(x, y - 48, 1, x, y - 48, 34); q.addColorStop(0, 'rgba(255,230,150,.6)'); q.addColorStop(1, 'rgba(255,230,150,0)'); c.fillStyle = q; c.fillRect(x - 34, y - 82, 68, 70); }
  tags(all);
}
const tagEls = new Map();
function tags(all) {
  const seen = new Set();
  for (const p of all) {
    if (!seated(p) || scale < 1) continue; // on a phone the list says it better
    const a = p.work?.find(w => w.ask) ?? p.work?.[0], s = p.session, ask = a?.ask || s?.ask;
    const title = s ? s.project : nameOf(p.type) + (p.work.length > 1 ? ` ×${p.work.length}` : ''), text = ask ? 'Needs you' : s ? s.text : a.text;
    let e = tagEls.get(p.id); if (!e) { e = document.createElement('div'); e.append(document.createElement('b'), document.createElement('span')); tagBox.append(e); tagEls.set(p.id, e); }
    seen.add(p.id);
    const st = TEAM[p.type]?.[2] ?? (s ? 'lead' : 'guest'), ds = s ? LEADX : roomOf(st).desks, gap = s && all.filter(q => q.type === 'lead').length < 2 ? 150 : (ds[1] - ds[0]) * scale - 4, w = Math.max(40, Math.min(150, gap));
    const cls = `tag${ask ? ' ask' : ''}${w < 74 ? ' small' : ''}`; if (e.className !== cls) e.className = cls;
    if (e.firstChild.textContent !== title) e.firstChild.textContent = title; if (e.lastChild.textContent !== text) e.lastChild.textContent = text;
    e.style.cssText = `--c:${colorOf(p.type)[0]};width:${w}px;left:${(p.x + ox) * scale}px;top:${(FEET[p.lv] - 53 + oy) * scale}px`;
  }
  for (const [id, e] of tagEls) if (!seen.has(id)) { e.remove(); tagEls.delete(id); }
}


const watch = new ResizeObserver(size); watch.observe(scene); size(); assign();
let prev = performance.now(), last = 0, id = 0;
const loop = t => { id = requestAnimationFrame(loop); if (t - last < 30) return; last = t; const dt = Math.min(.1, Math.max(0, (t - prev) / 1000)); prev = t; step(dt); if (back) draw(dt); };
id = requestAnimationFrame(loop);
return {
  update(v) { view = v; assign(); },
  sky(m) { mode = m; if (back) rebuild(); },
  stop() { cancelAnimationFrame(id); watch.disconnect(); for (const e of tagEls.values()) e.remove(); },
};
}
