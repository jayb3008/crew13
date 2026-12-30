// Crew13 HQ in 3D. Everything here is built from simple shapes in code; there are no model or image files.
import * as T from './three.js';
import { HR, SK, TEAM, colorOf, nameOf } from './team.js';

/* ---------- Plan of the building (1 unit is about 1 metre) ---------- */
const FH = 3.5, TOP = 4, HALF = 12.2, CORE = 1.5, DEEP = 3.6, INK = '#1f1235', SUN = '#ffc21a';
const LANE = [2.5, 2.5, 2.5, 2.5, 1.5]; // where people walk on each floor
const WALLS = { plan: '#cfc3fa', design: '#bcdcfb', build: '#ffcfbd', pages: '#fbc8e2', check: '#b5e6dc', guest: '#a59dc2', lobby: '#f8e3b8' };
const ROOMS = {
  plan: { lv: 3, side: -1, desks: [-2.5, 2.1], name: 'PLAN' }, design: { lv: 3, side: 1, desks: [-3.3, 0, 3.3], name: 'DESIGN' },
  build: { lv: 2, side: -1, desks: [-3.9, -1.3, 1.3, 3.9], name: 'BUILD' }, pages: { lv: 2, side: 1, desks: [-3.9, -1.3, 1.3, 3.9], name: 'PAGES' },
  check: { lv: 1, side: -1, desks: [-3.3, 0, 3.3], name: 'CHECK' }, guest: { lv: 1, side: 1, desks: [-3.7, -.9, 1.9], name: 'VISITORS' } };
const MID = (HALF + CORE) / 2, WIDE = HALF - CORE;
for (const r of Object.values(ROOMS)) { r.x = r.side * MID; r.y = r.lv * FH; r.seats = r.desks.map(d => r.x + d); }
const SEATZ = .62, DOOR = [15.5, 2.5];
// Free time: floor, x, z, turn, pose
const REST = [
  [0, -10.6, -1.55, 0, 'sofa'], [0, -9.6, -1.55, 0, 'sofa'], [0, -6.95, .3, Math.PI / 2, 'ping'], [0, -3.05, .3, -Math.PI / 2, 'ping'],
  [0, -11, 1.1, 1.1, 'cup'], [0, -9.7, 1.2, -1, 'stand'], [0, -4.7, -2, .3, 'cup'], [0, -3.6, -2, -.5, 'stand'], [0, 2.3, -1.9, .4, 'cup'], [0, 3.2, -1.9, -.4, 'stand'],
  [4, -9.4, -.55, 0, 'sofa'], [4, -8.3, -.55, 0, 'sofa'], [4, -6, .4, .5, 'cup'], [4, 8.3, -.55, 0, 'sofa'], [4, 9.4, -.55, 0, 'sofa'], [4, 6, .4, -.5, 'cup']];
const LEADX = [5, 6.9, 8.8], LEADZ = -.75;

/* ---------- Shapes ---------- */
const M4 = new T.Matrix4(), V = (x, y, z) => new T.Vector3(x, y, z), one = V(1, 1, 1);
class Shapes { // gathers many coloured parts and joins them into one mesh, so the page stays fast
  constructor() { this.parts = []; this.stack = [new T.Matrix4()]; }
  at(x, y, z, turn, fn) { const m = this.stack.at(-1).clone().multiply(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, turn, 0)), one)); this.stack.push(m); fn(); this.stack.pop(); return this; }
  put(geo, color, x, y, z, rx = 0, ry = 0, rz = 0) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(M4.compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), one)); g.applyMatrix4(this.stack.at(-1));
    const c = new T.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new T.BufferAttribute(a, 3)); this.parts.push(g); return this;
  }
  // x and z are the middle, y is the bottom
  box(w, h, d, c, x, y, z, r = .035, rx = 0, ry = 0, rz = 0) { r = Math.min(r, w / 2.01, h / 2.01, d / 2.01); return this.put(r > .012 ? new T.RoundedBoxGeometry(w, h, d, r > .06 ? 2 : 1, r) : new T.BoxGeometry(w, h, d), c, x, y + h / 2, z, rx, ry, rz); }
  tube(r1, r2, h, c, x, y, z, seg = 16, rx = 0, rz = 0) { return this.put(new T.CylinderGeometry(r1, r2, h, seg), c, x, y + h / 2, z, rx, 0, rz); }
  ball(r, c, x, y, z, sy = 1) { const g = new T.SphereGeometry(r, 14, 10); g.scale(1, sy, 1); return this.put(g, c, x, y, z); }
  mesh(mat, cast = true) { const m = new T.Mesh(T.mergeGeometries(this.parts), mat); m.castShadow = cast; m.receiveShadow = true; this.parts.length = 0; return m; }
}
// Coloured material whose rooms can be lit from inside without real lamps
const paint = (lit = 0, rough = .78) => {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: rough }); m.userData.lit = { value: lit };
  m.onBeforeCompile = s => { s.uniforms.uLit = m.userData.lit; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLit;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0,.93,.8) * uLit;'); };
  return m;
};
const picture = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
const round = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const FONT = s => `800 ${s}px Big13, Impact, sans-serif`;
const PAPER = ['#ffd45c', '#ff8f7a', '#7fd0ff', '#a5ea94', '#dba6ff'];

/* ---------- Screens and wall art ---------- */
const SCREENS = {
  build: g => { g.fillStyle = '#101a33'; g.fillRect(0, 0, 256, 320); let s = 7; for (let y = 10; y < 320; y += 16) { s = (s * 37 + 11) % 101; const x = 14 + (s % 4) * 16; round(g, x, y, 30 + s % 60, 7, 3, ['#5fd6a4', '#7fd0ff', SUN, '#ff8f7a'][s % 4]); round(g, x + 42 + s % 60, y, 20 + (s * 3) % 70, 7, 3, '#8c86b8'); } },
  plan: g => { g.fillStyle = '#f7f5ff'; g.fillRect(0, 0, 256, 320); for (let k = 0; k < 2; k++) { const o = k * 160; round(g, 16, 12 + o, 120, 14, 4, '#5b36e8'); for (let i = 0; i < 7; i++) round(g, 16, 40 + o + i * 16, [210, 180, 220, 120, 200, 190, 90][i], 7, 3, '#b9b1d6'); } },
  design: g => { g.fillStyle = '#eef6ff'; g.fillRect(0, 0, 256, 320); for (let k = 0; k < 2; k++) { const o = k * 160; [['#1672dc', 16], ['#ffc21a', 92], ['#ff6b57', 168]].forEach(([c, x]) => { round(g, x, 16 + o, 68, 126, 10, '#fff'); round(g, x + 6, 22 + o, 56, 44, 6, c); round(g, x + 6, 74 + o, 44, 8, 4, '#c5d3e4'); round(g, x + 6, 88 + o, 30, 8, 4, '#c5d3e4'); round(g, x + 6, 116 + o, 56, 16, 8, c); }); } },
  pages: g => { g.fillStyle = '#fff4fa'; g.fillRect(0, 0, 256, 320); for (let k = 0; k < 2; k++) { const o = k * 160; round(g, 14, 10 + o, 228, 66, 6, '#c2187f'); round(g, 28, 24 + o, 110, 14, 4, '#fff'); round(g, 28, 48 + o, 54, 14, 7, SUN); [0, 1, 2].forEach(i => round(g, 14 + i * 78, 86 + o, 70, 62, 6, '#f3c2dc')); } },
  check: g => { g.fillStyle = '#07332f'; g.fillRect(0, 0, 256, 320); for (let i = 0; i < 16; i++) { const bad = i % 8 === 5; round(g, 16, 10 + i * 20, 12, 12, 3, bad ? '#ff6b57' : '#5fd6a4'); round(g, 40, 13 + i * 20, 80 + (i * 53) % 110, 7, 3, bad ? '#ff9d8a' : '#a7dcd2'); } } };
SCREENS.guest = SCREENS.build;
const wallText = (t, c) => picture(512, 128, (g, w, h) => { g.font = FONT(110); g.fillStyle = c; g.textBaseline = 'middle'; g.fillText(t, 8, h / 2 + 6); });

/* ---------- People ---------- */
const numbers = new Map();
const numberArt = (txt, ink) => { const k = txt + ink; if (!numbers.has(k)) numbers.set(k, picture(128, 128, g => { g.font = FONT(118); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink; g.fillText(txt, 64, 70); })); return numbers.get(k); };
function figure(type, no) {
  const t = TEAM[type], seed = [...type].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) >>> 0;
  const [skin, hair, style, extra] = t ? [SK[t[3]], HR[t[4]], t[5], t[6]] : type === 'lead' ? [SK[1], HR[0], ['short', 'long', 'side'][no % 3], no % 2 ? 'glasses' : ''] : [SK[seed % 4], HR[seed % 6], ['short', 'side', 'curly'][seed % 3], ''];
  const [c, d] = colorOf(type), mat = paint(0, .7), root = new T.Group(), hip = new T.Group(); root.add(hip); hip.position.y = .56;
  const part = (fn, x, y, z, to = hip) => { const s = new Shapes(); fn(s); const m = s.mesh(mat); m.position.set(x, y, z); to.add(m); return m; };
  const leg = x => part(s => s.box(.22, .5, .25, '#3a4668', 0, -.5, 0, .07).box(.24, .14, .36, '#fbf7ee', 0, -.55, .05, .06).box(.25, .035, .37, c, 0, -.575, .05, .015), x, 0, 0);
  const legs = [leg(-.14), leg(.14)];
  part(s => s.box(.62, .64, .4, c, 0, 0, 0, .13).box(.63, .07, .41, type === 'lead' ? INK : '#fff', 0, .06, 0, .03).box(.34, .07, .34, '#fff', 0, .6, 0, .03).box(.2, .12, .2, skin, 0, .6, 0, .05), 0, 0, 0);
  const arm = x => part(s => s.box(.19, .34, .22, d, 0, -.3, 0, .08).box(.195, .05, .225, '#fff', 0, -.3, 0, .02).box(.15, .24, .17, skin, 0, -.5, 0, .07), x, .57, 0);
  const arms = [arm(-.4), arm(.4)];
  const label = t ? String(no) : type === 'lead' ? 'C' : '?', art = new T.MeshBasicMaterial({ map: numberArt(label, type === 'lead' ? INK : '#fff'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const s of [1, -1]) { const p = new T.Mesh(new T.PlaneGeometry(s > 0 ? .34 : .46, s > 0 ? .34 : .46), art); p.position.set(0, s < 0 ? .38 : .34, s * .205); if (s < 0) p.rotation.y = Math.PI; hip.add(p); }
  const head = part(s => {
    s.box(.6, .56, .54, skin, 0, 0, 0, .17); for (const x of [-1, 1]) { s.box(.08, .14, .12, skin, x * .31, .2, 0, .035); s.ball(.043, '#1b1030', x * .13, .27, .262, 1.35); s.ball(.013, '#fff', x * .13 + .014, .295, .3); s.box(.1, .024, .02, hair, x * .13, .37, .268, .009); s.ball(.04, '#f08a78', x * .2, .17, .235, .6); }
    s.box(.07, .06, .06, skin, 0, .19, .28, .025); s.box(.14, .03, .02, '#8c3a30', 0, .1, .268, .01);
    if (extra === 'beard') { s.box(.62, .2, .5, hair, 0, -.04, .05, .1); s.box(.16, .035, .02, '#e8907c', 0, .09, .302, .01); }
    if (style === 'cap') { s.box(.66, .22, .6, c, 0, .42, 0, .1); s.box(.44, .05, .3, d, 0, .43, .38, .02); s.box(.62, .22, .3, hair, 0, .22, -.15, .08); }
    else if (style === 'turban') { s.box(.68, .2, .62, SUN, 0, .38, 0, .1); s.box(.62, .2, .56, '#ffd45c', 0, .5, -.02, .1); s.box(.4, .14, .08, '#e0a500', 0, .42, .29, .04, 0, 0, .3); }
    else {
      s.box(.66, .22, .6, hair, 0, .42, -.02, .1); s.box(.65, .42, .22, hair, 0, .16, -.21, .09); s.box(.5, .12, .12, hair, -.05, .42, .25, .05);
      if (style === 'long') { s.box(.68, .62, .2, hair, 0, -.18, -.22, .09); for (const x of [-1, 1]) s.box(.1, .5, .24, hair, x * .32, -.02, -.1, .045); }
      if (style === 'bun') s.ball(.17, hair, 0, .72, -.1);
      if (style === 'curly') for (const [x, y, z] of [[-.22, .6, .1], [0, .66, .05], [.22, .6, .1], [-.28, .48, -.12], [.28, .48, -.12], [0, .62, -.2], [-.14, .52, .24], [.14, .53, .24]]) s.ball(.15, hair, x, y, z);
      if (style === 'side') s.box(.36, .12, .16, hair, -.13, .44, .26, .055, 0, 0, .18);
    }
    if (extra === 'glasses' || extra === 'shades') { for (const x of [-1, 1]) { if (extra === 'shades') s.box(.2, .13, .03, '#14101f', x * .13, .2, .285, .04); else { const r = new T.TorusGeometry(.085, .014, 6, 18); s.put(r, '#1b1030', x * .13, .27, .29); } s.box(.02, .025, .3, '#1b1030', x * .31, .27, .14, .008); } s.box(.08, .02, .02, '#1b1030', 0, .27, .295, .008); }
    if (extra === 'phones') { for (const x of [-1, 1]) s.tube(.12, .12, .09, '#f6f1ff', x * .36, .17, 0, 14, 0, Math.PI / 2); s.put(new T.TorusGeometry(.37, .03, 8, 20, Math.PI), '#f6f1ff', 0, .28, 0); }
  }, 0, .7, 0);
  const cup = part(s => s.tube(.07, .06, .14, '#fff', 0, 0, 0, 12).tube(.055, .055, .01, '#6b3d1e', 0, .136, 0, 12), 0, -.52, .13, arms[1]);
  const bat = part(s => s.tube(.15, .15, .03, '#d9301c', 0, 0, .2, 16, Math.PI / 2).box(.04, .04, .18, '#c79a63', 0, -.01, .02, .01), 0, -.48, .1, arms[1]);
  const mark = new T.Group(); { const s = new Shapes(); s.box(.42, .62, .1, SUN, 0, 0, 0, .12).box(.1, .26, .12, INK, 0, .27, 0, .04).box(.1, .1, .12, INK, 0, .11, 0, .04); const m = s.mesh(paint(.7)); m.castShadow = false; mark.add(m); } mark.position.y = 2.15; mark.visible = false; root.add(mark);
  root.traverse(o => { o.userData.who = root; });
  return { root, hip, legs, arms, head, cup, bat, mark, mat, art };
}

/* ---------- Furniture ---------- */
const plant = (s, x, z, k = 1) => s.at(x, 0, z, x, () => { s.tube(.26 * k, .19 * k, .4 * k, '#c9683f', 0, 0, 0); s.tube(.22 * k, .22 * k, .02, '#4a2c1a', 0, .4 * k, 0); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .1 + (i % 3) * .1; s.box(.17 * k, .75 * k, .035, ['#2c8a53', '#3da35f', '#55c27c'][i % 3], Math.cos(a) * r * k * 1.6, (.38 + (i % 4) * .08) * k, Math.sin(a) * r * k * 1.6, .015, Math.sin(a) * .55, -a, -Math.cos(a) * .55); } });
const chair = (s, x, z, turn, c) => s.at(x, 0, z, turn, () => { s.tube(.3, .34, .06, INK, 0, .02, 0).tube(.045, .045, .4, '#8f8a96', 0, .06, 0).box(.62, .1, .58, c, 0, .42, 0, .05).box(.58, .2, .09, c, 0, .56, -.34, .045).box(.06, .2, .05, INK, 0, .44, -.36, .015); });
const sofa = (s, x, z, turn, w, c, d) => s.at(x, 0, z, turn, () => { s.box(w, .34, .85, c, 0, .1, 0, .1).box(w, .62, .26, d, 0, .3, -.38, .11).box(.24, .5, .9, d, -w / 2, .1, 0, .1).box(.24, .5, .9, d, w / 2, .1, 0, .1); for (const a of [-1, 1]) s.box(.34, .34, .14, SUN, a * (w / 2 - .4), .46, -.2, .07, -.3, a * .3, 0); });
function deskParts(s, x, stage, i) {
  const c = colorOf(stage === 'guest' ? 'x' : Object.keys(TEAM).find(k => TEAM[k][2] === stage))[0];
  s.at(x, 0, -.42, 0, () => {
    s.box(2.1, .08, .95, '#f1d3a2', 0, .74, 0, .03).box(2, .05, .85, '#c08a52', 0, .69, 0, .02); for (const a of [-1, 1]) s.box(.07, .7, .75, INK, a * .92, 0, 0, .02); s.box(1.75, .34, .04, c, 0, .32, -.36, .015);
    s.box(.7, .025, .24, '#f6f1ff', -.05, .82, .18, .01).box(.13, .035, .19, '#f6f1ff', .5, .82, .19, .015); for (let k = 0; k < 3; k++) s.box(.62, .012, .045, '#b9b1d6', -.05, .843, .11 + k * .07, 0);
    s.box(.36, .02, .22, INK, 0, .82, -.25, .008).box(.07, .3, .05, INK, 0, .82, -.3, .01).box(1.3, .74, .06, INK, 0, 1.02, -.26, .03);
    if (i % 3 === 0) s.tube(.07, .06, .15, SUN, -.8, .82, .12).tube(.055, .055, .01, '#6b3d1e', -.8, .965, .12); else if (i % 3 === 1) s.box(.34, .06, .24, '#d9301c', -.82, .82, .05, .012, 0, .3).box(.32, .05, .23, '#1672dc', -.82, .88, .05, .012, 0, -.1).box(.3, .05, .22, SUN, -.82, .93, .05, .012, 0, .2); else { s.tube(.09, .07, .13, '#c9683f', -.82, .82, 0); s.ball(.13, '#3da35f', -.82, 1.02, 0); s.ball(.08, '#55c27c', -.76, 1.12, .03); }
    s.box(.22, .012, .3, '#fff', .8, .82, .1, 0, 0, .2);
  });
}

export async function create({ scene: holder, canvas, tagBox, places, mode }) {
  await Promise.race([document.fonts.load('800 60px Big13'), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  gl.toneMapping = T.NeutralToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap;
  const world = new T.Scene(); world.fog = new T.Fog('#fff', 60, 210);
  const cam = new T.PerspectiveCamera(28, 1, .5, 400), look = new T.OrbitControls(cam, canvas);
  Object.assign(look, { enableDamping: true, dampingFactor: .08, minDistance: 5, minPolarAngle: .75, maxPolarAngle: 1.53, minAzimuthAngle: -1.15, maxAzimuthAngle: 1.15, zoomToCursor: true, maxTargetRadius: 17 }); look.cursor.set(0, 8, 0);
  const add = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); world.add(m); return m; };
  const flat = (tex, w, h, o = {}) => new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, transparent: true, ...o }));

  /* ----- sky, sun and city ----- */
  const hemi = new T.HemisphereLight('#fff', '#8a7aa8', 1), sun = new T.DirectionalLight('#fff', 1); world.add(hemi, sun, sun.target);
  sun.position.set(-20, 30, 38); sun.target.position.set(0, 6, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .035; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 20, bottom: -18, near: 5, far: 95 });
  const skies = { day: ['#3f9fec', '#a9dcff', '#ffe9cf'], night: ['#0d0626', '#33195f', '#8a4a94'] };
  const skyArt = Object.fromEntries(Object.entries(skies).map(([k, [a, b, c]]) => [k, picture(8, 512, g => { const q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, a); q.addColorStop(.3, a); q.addColorStop(.44, b); q.addColorStop(.52, c); q.addColorStop(1, c); g.fillStyle = q; g.fillRect(0, 0, 8, 512); })]));
  const dome = add(new T.Mesh(new T.SphereGeometry(230, 24, 24), new T.MeshBasicMaterial({ side: T.BackSide, fog: false, depthWrite: false })));
  const rand = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(4242);
  const starAt = new Float32Array(900); for (let i = 0; i < 300; i++) starAt.set([(rand() - .5) * 340, 25 + rand() * 120, -150 - rand() * 40], i * 3);
  const stars = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(starAt, 3)), new T.PointsMaterial({ color: '#fff', size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: .85 })); world.add(stars);
  const orb = add(new T.Mesh(new T.CircleGeometry(6, 40), new T.MeshBasicMaterial({ fog: false })), 62, 62, -170);
  const cityMat = paint(0, 1), cs = new Shapes(), winAt = [];
  for (let i = 0; i < 90; i++) { const x = (rand() - .5) * 190, z = -34 - rand() * 85, w = 5 + rand() * 7, h = 4 + rand() * (4 + -z * .16), d = 5 + rand() * 5; cs.box(w, h, d, ['#8f84c9', '#a99be0', '#7d8ecb', '#c39ad0', '#8fb0dc'][i % 5], x, 0, z, 0); if (rand() > .5) cs.box(w * .4, 1.4, d * .4, '#7468ac', x, h, z, 0); for (let a = -w / 2 + .8; a < w / 2 - .5; a += 1.3) for (let b = 1.4; b < h - 1; b += 1.7) if (rand() > .45) winAt.push([x + a, b, z + d / 2 + .03]); }
  world.add(cs.mesh(cityMat, false));
  const winMat = new T.MeshBasicMaterial(), wins = new T.InstancedMesh(new T.PlaneGeometry(.55, .8), winMat, winAt.length); winAt.forEach((p, i) => wins.setMatrixAt(i, M4.makeTranslation(...p))); wins.frustumCulled = false; world.add(wins);

  /* ----- street ----- */
  const out = paint(0, .95), os = new Shapes();
  os.box(420, .2, 300, '#8bb98a', 0, -.42, -60, 0).box(420, .12, 6.4, '#c9c0dc', 0, -.2, 5.2, 0).box(420, .1, 7.4, '#433b5e', 0, -.27, 12.1, 0).box(420, .14, .3, '#efe9fa', 0, -.2, 8.45, 0).box(420, .12, 60, '#c9c0dc', 0, -.2, 46, 0);
  os.box(28, .16, 9.4, '#ded6ee', 0, -.17, .6, .04); for (let x = -60; x < 60; x += 3.4) os.box(1.7, .02, .18, SUN, x, -.17, 12.1, 0); for (let i = 0; i < 7; i++) os.box(.6, .02, 6, '#f6f1ff', 15 + i * 1.1, -.165, 12.1, 0);
  const tree = (x, z, k) => { os.tube(.14 * k, .2 * k, 1.6 * k, '#7a4d2c', x, -.1, z, 8); for (const [a, b, c, r, q] of [[0, 2.3, 0, 1.05, '#3da35f'], [.6, 1.9, .3, .7, '#2c8a53'], [-.6, 2, -.1, .75, '#55c27c'], [.1, 3, -.1, .7, '#55c27c']]) os.ball(r * k, q, x + a * k, b * k, z + c * k, .9); };
  for (const [x, z, k] of [[-16.5, 4, 1.25], [-22, 2, 1.6], [18.8, 0, 1.5], [24, 4.4, 1.2], [-29, 5, 1.3], [31, 2, 1.7], [-18, -6, 1.7], [21, -8, 1.8]]) tree(x, z, k);
  const lampAt = [[-14.4, 7.4], [14.4, 7.4], [-27, 7.4], [27, 7.4]]; for (const [x, z] of lampAt) os.tube(.07, .1, 4.4, INK, x, -.1, z, 8).box(.9, .1, .16, INK, x, 4.3, z, .03).ball(.2, '#fff2c0', x, 4.2, z);
  sofa(os, -19.4, 5.6, 0, 1.9, '#c79a63', '#a87a45');
  world.add(os.mesh(out));
  const vehicle = fn => { const s = new Shapes(); fn(s); const g = new T.Group(); g.add(s.mesh(paint(.05, .5))); world.add(g); return g; };
  const wheels = (s, xs, z, r) => { for (const x of xs) for (const a of [-1, 1]) s.tube(r, r, .16, '#1b1030', x, r - .08, a * z, 14, Math.PI / 2).tube(r * .45, r * .45, .18, '#c8c2da', x, r - .09, a * z, 10, Math.PI / 2); };
  const rick = vehicle(s => { wheels(s, [-.75, .85], .52, .26); s.box(2.3, .62, 1.15, '#2c8a53', 0, .25, 0, .14).box(2.1, .16, 1.25, SUN, -.1, 1.72, 0, .07).box(.08, .9, 1.1, SUN, -1.05, .85, 0, .03).box(.06, .85, 1, '#bfe6ff', .85, .85, 0, .02, 0, 0, .18); for (const a of [-1, 1]) s.box(.06, .9, .06, INK, -.1, .85, a * .52, .02); s.box(.55, .5, .9, '#1b1030', -.6, .85, 0, .08).ball(.1, '#fff2a8', 1.16, .55, .3).ball(.1, '#fff2a8', 1.16, .55, -.3); });
  const car = vehicle(s => { wheels(s, [-1.05, 1.05], .72, .32); s.box(3.5, .55, 1.6, '#ff6b57', 0, .3, 0, .18).box(1.9, .6, 1.4, '#bfe6ff', -.15, .8, 0, .2).box(1.7, .1, 1.35, '#ff6b57', -.15, 1.36, 0, .05); for (const a of [-1, 1]) s.box(.08, .16, .3, '#fff2a8', 1.73, .5, a * .5, .03).box(.08, .14, .3, '#a81a10', -1.73, .52, a * .5, .03); });

  /* ----- shell ----- */
  const shell = paint(0, .7), sh = new Shapes(), H = TOP * FH;
  for (let l = 0; l <= TOP; l++) { const y = l * FH; if (l === 0) sh.box(HALF * 2 + .6, .2, DEEP * 2 + .5, '#6b5a98', 0, -.2, 0, .04); else { for (const s of [-1, 1]) sh.box(HALF - CORE + .45, .24, DEEP * 2 + .3, '#7a5bd0', s * (MID + .22), y - .24, 0, .05).box(HALF - CORE + .5, .3, .16, '#9b7cf0', s * (MID + .22), y - .27, DEEP + .14, .05); sh.box(CORE * 2, .24, DEEP + 1.1, '#7a5bd0', 0, y - .24, DEEP / 2 - .55, 0).box(CORE * 2 + .2, .3, .16, '#9b7cf0', 0, y - .27, DEEP + .14, .05); } }
  for (const s of [-1, 1]) { if (s < 0) sh.box(.4, H, DEEP * 2 + .4, '#6a4cc0', s * (HALF + .2), 0, 0, .06); else { sh.box(.4, H - FH + .1, DEEP * 2 + .4, '#6a4cc0', HALF + .2, FH - .1, 0, .06).box(.4, FH, 4.2, '#6a4cc0', HALF + .2, 0, -1.7, .06).box(.4, .75, 3, '#6a4cc0', HALF + .2, FH - .75, 2.1, .05).box(.5, FH, .3, '#9b7cf0', HALF + .2, 0, DEEP + .1, .05); } }
  sh.box(HALF * 2 + .8, H, .3, '#6a4cc0', 0, 0, -DEEP - .2, .05);
  // roof edge, lift house, tank, mast
  for (const s of [-1, 1]) sh.box(.3, .5, DEEP * 2 + .5, '#8c70de', s * (HALF + .22), H, 0, .06); sh.box(HALF * 2 + .8, .5, .3, '#8c70de', 0, H, -DEEP - .1, .06);
  for (let x = -12; x <= 12; x += 1) sh.box(.05, .75, .05, '#e6def8', x, H, DEEP + .1, 0); sh.box(24.6, .06, .08, '#fff', 0, H + .72, DEEP + .1, .02);
  sh.box(3.1, 2.6, .2, '#5d43a8', 0, H, -3.5, .04).box(.2, 2.6, 2.7, '#5d43a8', -1.5, H, -2.2, .04).box(.2, 2.6, 2.7, '#5d43a8', 1.5, H, -2.2, .04).box(3.4, .22, 3, '#9b7cf0', 0, H + 2.6, -2.2, .06);
  sh.tube(1, 1, 1.7, '#c67f52', -10.7, H + 1.2, -2.3, 20).tube(1.06, 1.06, .1, '#834826', -10.7, H + 1.5, -2.3, 20).tube(1.06, 1.06, .1, '#834826', -10.7, H + 2.4, -2.3, 20).tube(.1, 1.15, .6, '#a8623a', -10.7, H + 2.9, -2.3, 20); for (const [a, b] of [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]]) sh.box(.1, 1.2, .1, INK, -10.7 + a, H, -2.3 + b, .02);
  sh.tube(.05, .08, 5, INK, 11, H, -2.6, 8); for (const [y, w] of [[2.4, 1.4], [3.2, 1.1], [4, .8]]) sh.box(w, .06, .06, INK, 11, H + y, -2.6, .02);
  // roof garden
  for (const s of [-1, 1]) sh.box(7, .05, 4.4, '#5fb878', s * 7.9, H, .3, .02); const roof = new Shapes();
  roof.at(0, H, 0, 0, () => { sofa(roof, -8.85, -.75, 0, 2.5, '#ff8f7a', '#d9604c'); sofa(roof, 8.85, -.75, 0, 2.5, '#7fd0ff', '#4b9fd4'); for (const x of [-8.85, 8.85]) roof.tube(.5, .5, .06, '#f1d3a2', x, .42, .75, 20).tube(.05, .05, .42, INK, x, 0, .75).tube(.05, .05, .1, '#fff', x + .15, .48, .7); for (const [x, z, k] of [[-11, 1.5, 1.4], [-5.3, -2, 1.5], [5.3, -2, 1.5], [11, 1.6, 1.3], [-6.7, 2.6, 1], [6.8, 2.6, 1]]) plant(roof, x, z, k); for (const x of [-11.3, -5.2, 5.2, 11.3]) roof.tube(.04, .05, 3, INK, x, 0, 2.9, 8); });
  const roofMat = paint(0); world.add(sh.mesh(shell), roof.mesh(roofMat));
  const bulbs = new Shapes(); for (const [a, b] of [[-11.3, -5.2], [5.2, 11.3]]) for (let i = 0; i <= 12; i++) { const t = i / 12; bulbs.ball(.09, PAPER[i % 5], a + (b - a) * t, H + 3 - Math.sin(t * Math.PI) * .7, 2.9); } const bulbMat = paint(.2); world.add(bulbs.mesh(bulbMat, false));
  const beacon = add(new T.Mesh(new T.SphereGeometry(.13, 10, 8), new T.MeshBasicMaterial({ color: '#ff5a45' })), 11, H + 5.05, -2.6);
  // roof sign
  const BIG = ['01110100011000010000100001000101110', '11110100011000111110101001001010001', '11111100001000011110100001000011111', '10001100011000110101101011101110001', '00100011000010000100001000010001110', '01110100010000100110000011000101110'], sg = new Shapes(), sb = new Shapes(), P = .42;
  BIG.forEach((b, n) => { for (let i = 0; i < 35; i++) if (b[i] === '1') { const x = (n - 2.5) * 2.55 + (i % 5 - 2) * P, y = H + 6.3 - (i / 5 | 0) * P; sg.box(P, P, .3, SUN, x, y, -1.2, .03); sb.box(P + .1, P + .1, .2, '#7a4d00', x, y - .05, -1.42, 0); } });
  for (const x of [-6.6, -3.3, 3.3, 6.6]) sb.box(.12, 6.6, .12, INK, x, H, -1.6, 0); for (const y of [3.7, 6.75]) sb.box(15.6, .1, .1, INK, 0, H + y - .1, -1.6, 0);
  const signMat = paint(.5), signMesh = sg.mesh(signMat); world.add(signMesh, sb.mesh(paint(0)));
  const glowArt = picture(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,214,110,1)'); q.addColorStop(.35, 'rgba(255,190,70,.35)'); q.addColorStop(1, 'rgba(255,180,60,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  const glowMat = o => new T.SpriteMaterial({ map: glowArt, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: o });
  const signGlow = add(new T.Sprite(glowMat(.5)), 0, H + 5.2, -2.4); signGlow.scale.set(26, 13, 1);
  const lampGlow = lampAt.map(([x, z]) => { const s = add(new T.Sprite(glowMat(.8)), x, 4.2, z); s.scale.set(3.4, 3.4, 1); return s; });

  /* ----- rooms ----- */
  const wood = picture(512, 512, g => { g.fillStyle = '#d6a068'; g.fillRect(0, 0, 512, 512); for (let r = 0; r < 8; r++) for (let i = -1; i < 3; i++) { const x = i * 220 + (r % 2) * 110, k = (r * 7 + i * 13 + 20) % 5; g.fillStyle = ['#d9a56e', '#cf975e', '#ddac78', '#c99158', '#d29c65'][k]; g.fillRect(x + 1, r * 64 + 1, 218, 62); g.fillStyle = 'rgba(90,45,15,.1)'; for (let q = 0; q < 3; q++) g.fillRect(x + 10, r * 64 + 14 + q * 16 + k, 190 - q * 20, 2); } });
  const tile = picture(256, 256, g => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#8474b8' : '#cfc5ec'; g.fillRect(i * 64, j * 64, 64, 64); } });
  const soft = picture(128, 128, g => { const q = g.createRadialGradient(64, 64, 8, 64, 64, 64); q.addColorStop(0, 'rgba(30,14,50,.55)'); q.addColorStop(1, 'rgba(30,14,50,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  const edge = picture(256, 64, (g, w, h) => { let q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(30,14,60,.30)'); q.addColorStop(.35, 'rgba(30,14,60,0)'); q.addColorStop(1, 'rgba(30,14,60,.16)'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (const [a, b] of [[0, 50], [w, w - 50]]) { q = g.createLinearGradient(a, 0, b, 0); q.addColorStop(0, 'rgba(30,14,60,.24)'); q.addColorStop(1, 'rgba(30,14,60,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); } });
  const glass = new T.MeshBasicMaterial(), coneMat = [], offMat = new T.MeshBasicMaterial({ map: picture(256, 144, g => { const q = g.createLinearGradient(0, 0, 256, 144); q.addColorStop(0, '#57488a'); q.addColorStop(1, '#33275c'); g.fillStyle = q; g.fillRect(0, 0, 256, 144); g.font = FONT(64); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#8c7cc4'; g.fillText('13', 128, 78); }) }), spin = [], rooms = {}, hits = [];
  const coneGeo = new T.CylinderGeometry(.22, 1.15, 2.2, 24, 1, true), shade = (x, y, z, w, d) => { const m = flat(soft, w, d, { depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }); m.rotation.x = -Math.PI / 2; return add(m, x, y + .015, z); };
  const windowBox = (s, x, y0, w, h, y = 1.35) => { s.box(w + .2, h + .2, .1, '#fff', x, y - .1, -DEEP + .02, .03); s.box(w + .4, .07, .24, '#fff', x, y - .16, -DEEP + .1, .02); const p = add(new T.Mesh(new T.PlaneGeometry(w, h), glass), x, y0 + y + h / 2, -DEEP + .085); s.box(.06, h, .05, '#fff', x, y, -DEEP + .1, .01).box(w, .06, .05, '#fff', x, y + h / 2, -DEEP + .1, .01); return p; };
  const art = (x, y, w, h, fn, cw = 384) => { const m = flat(picture(cw, Math.round(cw * h / w), fn), w, h, { transparent: false }); return add(m, x, y, -DEEP + .13); };
  const framed = (s, x, y0, y, w, h, fn, c = '#fff', cw) => { s.box(w + .14, h + .14, .08, c, x, y - h / 2 - .07, -DEEP + .04, .03); return art(x, y0 + y, w, h, fn, cw); };

  function shellRoom(id, x, y, w, tex, rx, side) {
    const mat = paint(0), s = new Shapes(), arts = [];
    const f = add(new T.Mesh(new T.PlaneGeometry(w, DEEP * 2), new T.MeshStandardMaterial({ map: tex.clone(), roughness: .6, emissive: '#fff', emissiveIntensity: 0 })), x, y + .004, 0); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; f.material.map.wrapS = f.material.map.wrapT = T.RepeatWrapping; f.material.map.repeat.set(w / rx, DEEP * 2 / rx); f.material.emissiveMap = f.material.map;
    s.box(w, FH - .24, .08, WALLS[id] ?? '#eee', x, 0, -DEEP - .01, 0).box(w, .16, .06, '#fff', x, 0, -DEEP + .05, .02);
    if (side) { s.box(.08, FH - .24, DEEP * 2, WALLS[id], x + side * (w / 2 - .02), 0, 0, 0).box(.06, .16, DEEP * 2, '#fff', x + side * (w / 2 - .08), 0, 0, .02); }
    const e = flat(edge, w, FH - .24, { depthWrite: false }); add(e, x, y + (FH - .24) / 2, -DEEP + .036);
    return rooms[id] = { id, mat, s, floor: f, x, y, lit: 0, arts, cones: [], screens: [] };
  }
  for (const [id, r] of Object.entries(ROOMS)) {
    const o = shellRoom(id, r.x, r.y, WIDE, wood, 4.4, r.side), s = o.s, x = r.x, y = r.y, c = colorOf(id === 'guest' ? 'x' : Object.keys(TEAM).find(k => TEAM[k][2] === id)); o.seats = r.seats;
    const hit = add(new T.Mesh(new T.PlaneGeometry(WIDE, FH), new T.MeshBasicMaterial({ visible: false })), x, y + FH / 2, -DEEP + .3); hit.userData.room = id; hits.push(hit);
    // room name, painted on the wall
    s.box(2.1, .56, .05, c[0], x - WIDE / 2 + 1.35, 2.08, -DEEP + .05, .05); add(flat(wallText(r.name, '#fff'), 1.9, .475), x - WIDE / 2 + 1.42, y + 2.37, -DEEP + .1);
    // rug
    const dx = r.desks, rw = dx.at(-1) - dx[0] + 2.7; s.box(rw, .03, 3, c[0], x + (dx[0] + dx.at(-1)) / 2, 0, .15, .014).box(rw - .3, .034, 2.7, WALLS[id], x + (dx[0] + dx.at(-1)) / 2, 0, .15, .014);
    const tex = picture(256, 320, SCREENS[id]); tex.wrapT = T.RepeatWrapping; tex.repeat.set(1, .46); const on = new T.MeshBasicMaterial({ map: tex }); spin.push([tex, id]);
    r.seats.forEach((d, i) => {
      deskParts(s, d, id, i); chair(s, d, SEATZ, Math.PI, c[1]); shade(d, y + .03, -.2, 3, 2.4);
      const sc = add(new T.Mesh(new T.PlaneGeometry(1.22, .66), offMat), d, y + 1.39, -.645); o.screens.push({ mesh: sc, x: d, on });
      s.box(.025, .62, .025, INK, d, 2.6, -.1, 0).tube(.12, .32, .22, c[0], d, 2.4, -.1, 20).tube(.25, .25, .02, '#fff6d8', d, 2.39, -.1, 20);
      const cm = new T.MeshBasicMaterial({ color: '#ffe6a0', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }); add(new T.Mesh(coneGeo, cm), d, y + 1.3, -.1); o.cones.push(cm);
    });
  }
  const R = ROOMS, S = id => rooms[id].s, notes = (g, n, w, h, x0, y0, k) => { for (let i = 0; i < n; i++) round(g, x0 + (i * 37 % 100) / 100 * w, y0 + (i / n) * h, k, k, 3, PAPER[i % 5]); };
  { const s = S('plan'), { x, y } = R.plan;
    framed(s, x - 1, y, 1.75, 3.4, 1.6, (g, w, h) => { g.fillStyle = '#fcfbff'; g.fillRect(0, 0, w, h); ['To do', 'Doing', 'Done'].forEach((t, i) => { g.font = FONT(24); g.fillStyle = '#5b36e8'; g.fillText(t, 16 + i * 126, 30); g.fillStyle = '#ddd6f0'; if (i) g.fillRect(i * 126, 10, 3, h - 20); }); [[16, 44], [62, 44], [16, 90], [142, 44], [188, 60], [142, 100], [268, 44], [314, 44], [268, 90], [314, 96], [290, 134]].forEach(([a, b], i) => round(g, a, b, 38, 36, 3, PAPER[i % 5])); });
    framed(s, x + 2.05, y, 1.8, 1.7, 1.3, (g, w, h) => { g.fillStyle = '#2553b8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4a77d6'; for (let i = 0; i < w; i += 24) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(50, 50, 130, 180); g.strokeRect(180, 120, 140, 110); g.beginPath(); g.arc(110, 140, 34, 0, 7); g.stroke(); });
    s.at(x + 4.25, 0, -3.15, 0, () => { s.box(1.5, 2.6, .55, '#a8703f', 0, 0, 0, .04).box(1.34, 2.44, .1, '#6b4325', 0, .08, .24, .01); for (let k = 0; k < 4; k++) { s.box(1.34, .06, .5, '#c98f57', 0, .1 + k * .6, .05, .01); for (let i = 0; i < 8; i++) s.box(.11, .3 + (i * 7 + k * 3) % 4 * .05, .3, PAPER[(i * 3 + k) % 5], -.56 + i * .15, .16 + k * .6, .14, .01); } });
    s.at(x, 0, -2.2, 0, () => { s.tube(.75, .75, .07, '#f1d3a2', -4.1, .72, .1, 28).tube(.07, .07, .72, INK, -4.1, 0, .1).tube(.4, .45, .05, INK, -4.1, 0, .1, 20); s.box(.5, .02, .36, '#7fd0ff', -4.2, .79, .1, 0, 0, .4).tube(.05, .05, .7, '#fff', -3.9, .82, -.1, 10, 0, Math.PI / 2); }); plant(s, x + 3.1, -3, 1.3); }
  { const s = S('design'), { x, y } = R.design;
    for (let i = 0; i < 24; i++) s.box(.36, .36, .05, ['#ff6b57', '#ffa53d', '#ffd43d', '#6bd08a', '#3ab7c9', '#5b8def', '#9b7cf0', '#f07cc0', '#d9301c', '#e07b00', '#ffc21a', '#2c9a5b', '#00857f', '#1672dc', '#5b36e8', '#c2187f', '#8c1a0e', '#a85500', '#c99200', '#1c6b3e', '#005f5b', '#084a96', '#3a1fb0', '#8c0b5b'][i], x - 2.35 + i % 8 * .4, .95 + (2 - (i / 8 | 0)) * .4, -DEEP + .05, .03);
    framed(s, x + 2.05, y, 1.8, 1.5, 1.7, (g, w, h) => { g.fillStyle = '#fff3d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9301c'; g.fillRect(50, 60, 160, 160); g.fillStyle = '#1672dc'; g.beginPath(); g.arc(230, 260, 95, 0, 7); g.fill(); g.fillStyle = SUN; g.beginPath(); g.moveTo(230, 50); g.lineTo(340, 50); g.lineTo(285, 150); g.fill(); g.font = FONT(56); g.fillStyle = INK; g.fillText('MAKE', 40, 410); });
    windowBox(s, x + 4.1, y, 1.7, 1.5);
    s.at(x + 4.4, 0, -2.3, -.35, () => { for (const [a, b] of [[-.4, .15], [.4, .15]]) s.box(.06, 1.9, .06, '#a8703f', a, 0, b, .01, -.12, 0, -a * .2); s.box(.06, 1.8, .06, '#a8703f', 0, 0, -.35, .01, .2).box(1.05, .06, .12, '#a8703f', 0, .75, .18, .01).box(1, 1.05, .05, '#fff', 0, .82, .1, .01, -.12).box(.4, .4, .03, '#c2187f', -.15, 1.25, .1, .1, -.12).box(.45, .3, .03, SUN, .15, 1, .14, .1, -.12); });
    plant(s, x - 4.6, -3, 1.4); s.ball(.42, '#ff8f7a', x - 4.4, .3, 1.7, .75); s.ball(.42, SUN, x + 4.7, .3, 1.4, .75); }
  { const s = S('build'), { x, y } = R.build;
    s.box(2.9, 1.5, .08, '#d9ac74', x - 1.35, 1, -DEEP + .05, .02); [[-1.2, .9, '#d9301c'], [-.9, .6, '#5a6478'], [-.55, .8, INK], [-.1, .5, '#1672dc'], [.25, .75, SUN], [.6, .55, '#00857f'], [1, .85, '#c2187f']].forEach(([a, h, c]) => s.box(.1, h, .09, c, x - 1.35 + a, 1.25, -DEEP + .14, .03).box(.24, .18, .1, '#8f8a96', x - 1.35 + a, 1.25 + h - .1, -DEEP + .14, .04));
    const big = picture(384, 320, (g, w) => { g.fillStyle = '#0e1730'; g.fillRect(0, 0, w, 320); let q = 3; for (let i = 0; i < 20; i++) { q = (q * 37 + 11) % 101; round(g, 18 + q % 3 * 24, 6 + i * 16, 60 + q * 2, 8, 4, ['#5fd6a4', '#7fd0ff', SUN, '#ff8f7a'][q % 4]); } }); big.wrapT = T.RepeatWrapping; big.repeat.set(1, .55); spin.push([big, 'build']); s.box(2.6, 1.5, .1, INK, x + 1.75, 1.05, -DEEP + .06, .04); rooms.build.big = add(new T.Mesh(new T.PlaneGeometry(2.45, 1.35), offMat), x + 1.75, y + 1.8, -DEEP + .13); rooms.build.bigOn = new T.MeshBasicMaterial({ map: big });
    s.at(x + 4.35, 0, -3.1, 0, () => { s.box(1.5, 1.9, .6, '#5a6478', 0, 0, 0, .04); for (let k = 0; k < 3; k++) { s.box(1.36, .5, .08, '#2b3550', 0, .1 + k * .6, .28, .02); for (let i = 0; i < 5; i++) s.box(.18, .36, .05, ['#fff', '#7fd0ff', SUN, '#ff8f7a', '#a5ea94'][(i + k) % 5], -.5 + i * .25, .16 + k * .6, .34, .03, -.12); } s.box(.5, .4, .4, SUN, -.3, 1.9, 0, .04).box(.4, .3, .4, '#d9301c', .35, 1.9, 0, .04); });
    plant(s, x - 4.7, -3.05, 1.2); s.box(.7, .5, .5, '#d9ac74', x + 4.8, 0, 1.4, .03, 0, .3).box(.5, .4, .4, '#c79a63', x + 4.75, .5, 1.4, .03, 0, -.2); }
  { const s = S('pages'), { x, y } = R.pages;
    [['#c2187f', '#fff'], [INK, '#fff8e0'], [SUN, '#fff'], ['#1672dc', '#e6f4ff']].forEach(([a, b], i) => framed(s, x - 1.75 + i * 1.32, y, 1.72, 1.05, 1.6, (g, w, h) => { g.fillStyle = b; g.fillRect(0, 0, w, h); g.fillStyle = a; g.fillRect(0, 0, w, h * .4); round(g, 24, 40, 180, 26, 6, '#fff'); round(g, 24, 84, 120, 26, 6, '#ffffffaa'); round(g, 24, 146, 110, 40, 20, i === 2 ? INK : SUN); for (let k = 0; k < 4; k++) round(g, 24, h * .47 + k * 40, [320, 280, 330, 190][k], 16, 6, '#c8c2da'); round(g, 24, h * .82, 150, 60, 12, a); round(g, 200, h * .82, 150, 60, 12, '#c8c2da'); }, INK));
    s.box(1.5, 1, .1, INK, x + 4, 1.35, -DEEP + .06, .03); art(x + 4, y + 1.85, 1.38, .88, (g, w, h) => { g.fillStyle = INK; g.fillRect(0, 0, w, h); [.3, .45, .4, .65, .8].forEach((v, i) => round(g, 30 + i * 68, h - 24 - v * 180, 44, v * 180, 6, ['#5fd6a4', '#7fd0ff', SUN, '#ff8f7a', '#ff5cb8'][i])); });
    s.at(x + 4.3, 0, -2.95, 0, () => { s.box(1.5, .7, .8, '#f1d3a2', 0, 0, 0, .04).box(1, .5, .6, '#f6f1ff', 0, .7, 0, .08).box(.8, .06, .3, '#c8c2da', 0, .85, .42, .02).box(.55, .02, .4, '#fff', 0, .92, .5, 0).box(.5, .5, .03, '#fff', 0, 1.18, -.12, 0, -.3).box(.12, .05, .03, '#5fd6a4', .35, 1.08, .3, .01); }); plant(s, x - 4.7, -3.05, 1.2); }
  { const s = S('check'), { x, y } = R.check;
    framed(s, x - 1.1, y, 1.8, 2.1, 1.5, (g, w, h) => { g.fillStyle = '#fcfbff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { const bad = i === 3; round(g, 24, 22 + i * 42, 28, 28, 6, bad ? '#d9301c' : '#2c9a5b'); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); if (bad) { g.moveTo(31, 29 + i * 42); g.lineTo(45, 43 + i * 42); g.moveTo(45, 29 + i * 42); g.lineTo(31, 43 + i * 42); } else { g.moveTo(30, 37 + i * 42); g.lineTo(36, 43 + i * 42); g.lineTo(46, 29 + i * 42); } g.stroke(); round(g, 70, 30 + i * 42, [260, 200, 280, 170, 240, 210][i], 12, 6, '#c8c2da'); } });
    framed(s, x + 1.25, y, 1.8, 1.4, 1.5, (g, w, h) => { g.fillStyle = '#00857f'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(192, 50); g.lineTo(310, 95); g.quadraticCurveTo(310, 290, 192, 360); g.quadraticCurveTo(74, 290, 74, 95); g.fill(); g.strokeStyle = '#00857f'; g.lineWidth = 30; g.beginPath(); g.moveTo(132, 200); g.lineTo(178, 250); g.lineTo(256, 150); g.stroke(); });
    s.box(2.3, .07, .4, '#a8703f', x + 3.7, 1.7, -DEEP + .22, .02); ['#7fd0ff', '#a5ea94', '#ff8f7a', SUN].forEach((c, i) => s.tube(.13, .13, .3 + i % 2 * .12, c, x + 2.95 + i * .5, 1.78, -DEEP + .25).tube(.14, .14, .05, '#fff', x + 2.95 + i * .5, 2.1 + i % 2 * .12, -DEEP + .25));
    s.at(x + 4, 0, -3.1, 0, () => { for (const [a, c] of [[-.6, '#5a6478'], [.1, '#6d788f']]) s.box(.66, 1.5, .6, c, a, 0, 0, .03).box(.5, .03, .04, INK, a, 1.2, .3, .01).box(.5, .03, .04, INK, a, 1.1, .3, .01).tube(.07, .07, .05, SUN, a + .15, .7, .32, 14, Math.PI / 2); }); plant(s, x - 4.7, -3.05, 1.3); plant(s, x + 4.85, 1.5, 1); }
  const leds = []; { const s = S('guest'), { x, y } = R.guest;
    framed(s, x - .6, y, 1.8, 2.2, 1.2, (g, w, h) => { g.fillStyle = '#3b2c5c'; g.fillRect(0, 0, w, h); g.font = FONT(64); g.fillStyle = SUN; g.fillText('WELCOME', 28, 84); g.font = FONT(38); g.fillStyle = '#fff'; g.fillText('Helpers work here', 30, 146); }); plant(s, x - 4.7, -3.05, 1.2);
    for (let i = 0; i < 3; i++) { const cx = x + 3.05 + i * .86 - .1; s.box(.8, 2.6, .9, '#2b2444', cx, 0, -3, .03).box(.7, 2.45, .04, '#15102a', cx, .08, -2.55, .01); const c = document.createElement('canvas'); c.width = 64; c.height = 220; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; leds.push([c, t]); add(new T.Mesh(new T.PlaneGeometry(.66, 2.35), new T.MeshBasicMaterial({ map: t })), cx, y + 1.3, -2.52); } }
  // lobby
  { const o = shellRoom('lobby', 0, 0, HALF * 2, tile, 3.2, 0), s = o.s; o.lit = .55; s.box(.08, FH - .24, DEEP * 2, WALLS.lobby, -HALF + .02, 0, 0, 0).box(.08, FH - .24, 4.1, WALLS.lobby, HALF - .02, 0, -1.65, 0);
    const hit = add(new T.Mesh(new T.PlaneGeometry(HALF * 2, FH), new T.MeshBasicMaterial({ visible: false })), 0, FH / 2, -DEEP + .3); hit.userData.room = 'lobby'; hits.push(hit);
    sofa(s, -10.1, -1.75, 0, 2.4, '#5b36e8', '#4526c0'); s.box(3.6, .03, 2.7, '#ff8f7a', -10, 0, -.6, .014).tube(.55, .55, .07, '#f1d3a2', -10.1, .4, -.2, 24).tube(.06, .06, .4, INK, -10.1, 0, -.2); s.box(.4, .03, .3, '#7fd0ff', -10.2, .47, -.15, .01, 0, .4); plant(s, -11.6, -2.9, 1.5);
    framed(s, -10.1, 0, 2.05, 2, 1.1, (g, w, h) => { g.fillStyle = INK; g.fillRect(0, 0, w, h); g.font = FONT(150); g.fillStyle = SUN; g.textAlign = 'center'; g.fillText('13', w / 2, 160); }, SUN);
    // table tennis
    s.at(-5, 0, .3, 0, () => { s.box(2.74, .07, 1.5, '#1672dc', 0, .76, 0, .02).box(2.74, .075, .04, '#fff', 0, .76, 0, 0).box(.04, .2, 1.6, '#fff', 0, .83, 0, .01); for (const a of [-1.1, 1.1]) for (const b of [-.55, .55]) s.box(.07, .76, .07, INK, a, 0, b, .01); });
    // coffee bar
    s.at(-5, 0, -2.95, 0, () => { s.box(4.2, 1.05, .7, '#a8703f', 0, 0, 0, .05).box(4.4, .1, .9, '#f8ecd2', 0, 1.05, .04, .03); for (let i = 0; i < 7; i++) s.box(.5, .8, .04, '#c98f57', -1.8 + i * .6, .12, .36, .01); s.box(.8, .62, .5, '#c8c2da', -1.3, 1.15, 0, .07).box(.6, .2, .1, INK, -1.3, 1.3, .24, .02).box(.5, .06, .3, INK, -1.3, 1.16, .3, .01).ball(.04, '#ff5a45', -1.05, 1.65, .25); for (let i = 0; i < 4; i++) s.tube(.07, .06, .13, PAPER[i], -.5 + i * .2, 1.15, .1); s.box(.9, .4, .5, '#bfe6ff', 1.2, 1.15, 0, .05); for (let i = 0; i < 3; i++) s.ball(.1, '#d9955c', .9 + i * .28, 1.27, .1, .7); });
    framed(s, -5, 0, 2.35, 3.4, .9, (g, w, h) => { g.fillStyle = '#2b1d49'; g.fillRect(0, 0, w, h); g.font = FONT(50); g.fillStyle = SUN; g.fillText('CHAI & COFFEE', 22, 60); round(g, 270, 26, 90, 8, 4, '#fff'); round(g, 270, 48, 70, 8, 4, '#c3b8d8'); }, '#a8703f');
    for (const x of [-5, 3.5, 6.9, 10]) s.box(.025, .5, .025, INK, x, 2.76, .2, 0).tube(.15, .42, .26, SUN, x, 2.5, .2, 22).tube(.34, .34, .02, '#fff6d8', x, 2.49, .2, 22);
    // reception
    s.at(6.9, 0, 0, 0, () => { s.box(5.6, 1.05, .6, '#5b36e8', 0, 0, .25, .1).box(5.8, .1, .85, '#f8ecd2', 0, 1.05, .2, .04).box(.6, 1.05, 1.6, '#5b36e8', -2.6, 0, -.4, .1).box(.8, .1, 1.7, '#f8ecd2', -2.6, 1.05, -.4, .04); for (let i = 0; i < 9; i++) s.box(.08, .8, .04, '#8c70de', -2 + i * .5, .12, .56, .01); s.tube(.08, .12, .05, SUN, 2.3, 1.15, .2).ball(.08, SUN, 2.3, 1.22, .2); });
    s.box(5.6, 1, .1, '#5b36e8', 6.9, 1.75, -DEEP + .06, .06); add(flat(picture(1024, 160, g => { g.font = FONT(150); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = SUN; g.fillText('CREW13 HQ', 512, 88); }), 5, .78), 6.9, 2.26, -DEEP + .14);
    plant(s, 3.6, -3, 1.4); plant(s, 11.4, -2.9, 1.6); plant(s, 10.7, -.2, 1); s.box(1.6, .03, 2.4, '#d9301c', 11, 0, 2.2, .014);
    shade(-10.1, 0, -1.4, 4, 3); shade(-5, 0, .3, 4.2, 2.8); shade(6.9, 0, .2, 7.4, 2.6); shade(-5, 0, -2.6, 5.4, 2.4); }
  // lift shaft
  const st = new Shapes(); for (const x of [-1.5, 1.5]) { st.box(.14, H, .14, '#9b7cf0', x, 0, -.95, .03); for (let l = 1; l < TOP; l++) { st.box(.1, FH - .24, 2.5, '#cbbdf5', x, l * FH, -2.3, .02); st.box(.1, FH - .24, 2.5, '#cbbdf5', x, 0, -2.3, .02); } } for (let l = 0; l < TOP; l++) st.box(3, .4, .14, '#9b7cf0', 0, l * FH + 2.86, -.95, .04).box(3, .04, 1.4, '#a99bdc', 0, l * FH + (l ? 0 : .003), 2.6 - .05, 0); st.box(3, H, .08, '#8a72cf', 0, 0, -3.55, 0); const shaftMat = paint(.12); world.add(st.mesh(shaftMat));
  const arrows = []; for (let l = 0; l < TOP; l++) arrows.push(add(new T.Mesh(new T.CircleGeometry(.1, 16), new T.MeshBasicMaterial({ color: '#5a4684' })), 0, l * FH + 3.06, -.87));
  const cabin = new T.Group(); { const s = new Shapes(); s.box(2.6, .12, 2.3, '#f8ecd2', 0, -.1, 0, .03).box(2.6, .12, 2.3, '#fff', 0, 2.62, 0, .04).box(2.6, 2.6, .08, '#e6dcff', 0, 0, -1.1, .02).box(.08, 2.6, .1, SUN, -1.26, 0, 1.08, .02).box(.08, 2.6, .1, SUN, 1.26, 0, 1.08, .02).box(2.3, .06, .06, SUN, 0, 1, -1.02, .02).box(1.6, .04, .8, '#fff6d8', 0, 2.6, 0, .01); const m = s.mesh(paint(.4)); cabin.add(m); } world.add(cabin);
  for (const o of Object.values(rooms)) add(o.s.mesh(o.mat), 0, o.y);
  const ball = add(new T.Mesh(new T.SphereGeometry(.06, 10, 8), new T.MeshBasicMaterial({ color: '#fff' })));

  /* ----- day and night ----- */
  const winArt = { day: picture(256, 256, g => { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#8fd4fb'); q.addColorStop(1, '#e4f6ff'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 7; i++) { g.fillStyle = ['#9cc4e4', '#86aed4'][i % 2]; g.fillRect(i * 38, 256 - 60 - i * 47 % 90, 34, 200); } }), night: picture(256, 256, g => { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#1a0f3d'); q.addColorStop(1, '#6b3c8c'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 7; i++) { g.fillStyle = '#170c33'; g.fillRect(i * 38, 256 - 60 - i * 47 % 90, 34, 200); g.fillStyle = '#ffd86b'; for (let k = 0; k < 5; k++) g.fillRect(i * 38 + 6 + k % 2 * 14, 210 - i * 47 % 90 + k * 17, 6, 8); } }) };
  let night = false;
  function sky(m) {
    night = m === 'night'; dome.material.map = skyArt[m]; dome.material.needsUpdate = true; stars.visible = night;
    world.fog.color.set(night ? '#6d3d86' : '#dcebf7'); hemi.color.set(night ? '#a9a3e6' : '#f3f8ff'); hemi.groundColor.set(night ? '#4b3878' : '#d8cbe8'); hemi.intensity = night ? 1.15 : 1.9; sun.color.set(night ? '#a9b4ff' : '#fff0d6'); sun.intensity = night ? .75 : 2.5;
    glass.map = winArt[m]; glass.needsUpdate = true; orb.material.color.set(night ? '#fff2c9' : '#fff6c4'); winMat.color.set(night ? '#ffd27a' : '#dff0ff'); signMat.userData.lit.value = night ? .85 : .25; bulbMat.userData.lit.value = night ? .9 : .1; signGlow.visible = night; lampGlow.forEach(l => (l.visible = night)); offMat.color.set(night ? '#7d76a0' : '#fff'); roofMat.userData.lit.value = night ? .16 : 0; shell.userData.lit.value = night ? .1 : .04; shaftMat.userData.lit.value = night ? .2 : .3; cityMat.userData.lit.value = 0;
  }

  /* ---------- People moving about ---------- */
  const still = matchMedia('(prefers-reduced-motion:reduce)'), folk = new Map(), lift = { y: 0, lv: 0, to: 0, hold: 0, open: true };
  let view = { sessions: [], agents: [], log: [] }, clock = 0;
  function join(p) { Object.assign(p, { mode: 'on', y: p.lv * FH, turn: 0, t: Math.random() * 9, path: [], plan: '' }); p.body = figure(p.type, p.no); p.body.root.userData.id = p.id; world.add(p.body.root); folk.set(p.id, p); return p; }
  function leave(p) { world.remove(p.body.root); p.body.root.traverse(o => { o.geometry?.dispose(); }); p.body.mat.dispose(); p.body.art.dispose(); folk.delete(p.id); }
  Object.keys(TEAM).forEach((id, i) => { const h = REST[i]; join({ id, type: id, no: TEAM[id][0], lv: h[0], x: h[1], z: h[2], home: h, goal: h }).turn = h[3]; });

  function assign() {
    const use = {}; for (const a of view.agents) (use[TEAM[a.type] ? a.type : a.id] ??= []).push(a);
    const free = R.guest.seats.slice();
    for (const p of [...folk.values()]) {
      if (p.type === 'lead') continue;
      p.work = use[p.id]; delete use[p.id];
      if (TEAM[p.type]) { const st = TEAM[p.type][2], r = R[st], i = Object.keys(TEAM).filter(k => TEAM[k][2] === st).indexOf(p.type); p.goal = p.work ? [r.lv, r.seats[i], SEATZ, Math.PI, 'work'] : p.home; p.room = st; }
      else if (p.work) { const i = free.indexOf(p.seat); if (i >= 0) free.splice(i, 1); } else { p.goal = [0, ...DOOR, 0, 'stand']; p.gone = true; }
    }
    for (const [id, w] of Object.entries(use)) { const seat = free.shift(); if (seat === undefined) continue; join({ id, type: w[0].type, no: 0, lv: 0, x: DOOR[0], z: DOOR[1], seat, room: 'guest', goal: [1, seat, SEATZ, Math.PI, 'work'], work: w }); }
    const top = view.sessions.slice().sort((a, b) => !!b.ask - !!a.ask || (b.state === 'work') - (a.state === 'work') || b.seen - a.seen).slice(0, 3), keep = new Set(top.map(s => 'lead:' + s.id));
    for (const p of folk.values()) if (p.type === 'lead' && !keep.has(p.id)) { p.gone = true; p.goal = [0, ...DOOR, 0, 'stand']; }
    for (const s of top) {
      const id = 'lead:' + s.id; let p = folk.get(id);
      if (!p) { const used = [...folk.values()].filter(q => q.type === 'lead' && !q.gone).map(q => q.no), no = [1, 0, 2].find(i => !used.includes(i)) ?? 1; p = join({ id, type: 'lead', no, lv: 0, x: DOOR[0], z: DOOR[1], room: 'lobby', goal: null }); }
      if (p.gone) { const used = [...folk.values()].filter(q => q !== p && q.type === 'lead' && !q.gone).map(q => q.no); if (used.includes(p.no)) p.no = [1, 0, 2].find(i => !used.includes(i)) ?? 1; }
      p.goal = [0, LEADX[p.no], LEADZ, 0, 'lead']; p.session = s; p.gone = false;
    }
  }
  const riders = () => [...folk.values()].filter(p => p.mode === 'in');
  function routeOf(p) { // the corners this person walks through
    const [lv, gx, gz] = p.goal, lane = LANE[p.lv];
    if (p.lv !== lv) { const q = ((TEAM[p.type]?.[0] ?? 7) % 5 - 2) * .42; return [[p.x, lane], [q, lane], [q, -.35]]; }
    if (Math.hypot(gx - p.x, gz - p.z) < 1.4) return [[gx, gz]];
    if (gx > 3.8 && gz < 0 && lv === 0 && p.type === 'lead') return [[p.x, lane], [10.2, lane], [10.2, LEADZ], [gx, gz]]; // round the end of the reception desk
    if (p.x > 3.8 && p.z < 0 && lv === 0 && p.type === 'lead') return [[10.2, LEADZ], [10.2, lane], [gx, lane], [gx, gz]];
    return [[p.x, lane], [gx, lane], [gx, gz]];
  }
  function step(dt) {
    const fast = still.matches;
    for (const p of [...folk.values()]) {
      p.t += dt; p.moving = false; const [lv, gx, gz, face] = p.goal;
      if (fast) { Object.assign(p, { mode: 'on', lv, x: gx, z: gz, y: lv * FH, turn: face }); if (p.gone) leave(p); continue; }
      let want = face;
      if (p.mode === 'in') { const n = riders().indexOf(p), sx = (n % 3 - 1) * .75, sz = -2.7 + (n / 3 | 0) * .8; p.x += (sx - p.x) * Math.min(1, dt * 5); p.z += (sz - p.z) * Math.min(1, dt * 5); p.y = lift.y; want = 0; p.plan = ''; }
      else {
        p.y = p.lv * FH; const key = `${p.lv}|${p.goal.slice(0, 3)}`; if (p.plan !== key) { p.plan = key; p.path = routeOf(p); p.wait = false; }
        let go = 2.9 * dt;
        while (p.path.length && go > 0) { const [a, b] = p.path[0], dx = a - p.x, dz = b - p.z, d = Math.hypot(dx, dz); if (d < .02) { p.path.shift(); continue; } const m = Math.min(d, go); p.x += dx / d * m; p.z += dz / d * m; go -= m; want = Math.atan2(dx, dz); p.moving = true; }
        if (!p.path.length) { if (p.lv !== lv) { p.wait = true; want = Math.PI; if (lift.open && lift.lv === p.lv && riders().length < 6) { p.mode = 'in'; p.wait = false; lift.hold = Math.max(lift.hold, .5); } } else if (p.gone) { leave(p); continue; } }
      }
      if (p.home === p.goal && !p.moving && p.goal[4] !== 'sofa' && p.goal[4] !== 'ping') want += Math.sin(p.t * .35) * .35;
      if (at(p) && (p.work?.some(a => a.ask))) want = .35; // turns round to you
      const d = Math.atan2(Math.sin(want - p.turn), Math.cos(want - p.turn)); p.turn += d * Math.min(1, dt * 9);
    }
    if (fast) return;
    if (lift.open) {
      for (const p of riders()) if (p.goal[0] === lift.lv) { p.mode = 'on'; p.lv = lift.lv; p.z = Math.max(p.z, -2.4); }
      if ((lift.hold -= dt) > 0) return;
      const want = riders().map(p => p.goal[0]).concat([...folk.values()].filter(p => p.wait).map(p => p.lv)).filter(l => l !== lift.lv);
      if (want.length) { lift.to = want.sort((a, b) => Math.abs(a - lift.lv) - Math.abs(b - lift.lv))[0]; lift.open = false; }
    } else { const y = lift.to * FH, d = y - lift.y; lift.y += Math.sign(d) * Math.min(Math.abs(d), 6.5 * dt); if (Math.abs(d) < .01) { lift.y = y; lift.lv = lift.to; lift.open = true; lift.hold = .7; } }
  }
  const at = p => p.mode === 'on' && !p.moving && !p.path.length && p.plan !== '' && p.lv === p.goal[0] || (still.matches && p.lv === p.goal[0]);
  const asks = p => p.work?.some(a => a.ask) || !!p.session?.ask;

  function pose(p, dt) {
    const b = p.body, k = Math.min(1, dt * 12), here = at(p), kind = here ? p.goal[4] : '', ask = here && asks(p), busy = p.work || p.session?.state === 'work';
    let hy = .56, l = [0, 0], a = [[0, .08], [0, -.08]], hx = 0, hz = 0, hd = 0;
    const s = Math.sin(p.t * 10), idle = Math.sin(p.t * 2);
    if (p.moving) { l = [s * .75, -s * .75]; a = [[-s * .7, .1], [s * .7, -.1]]; hy += Math.abs(Math.cos(p.t * 10)) * .05; }
    else if (kind === 'work' && !ask) { hy = .62; l = [-1.45, -1.45]; a = [[-1.15 + Math.sin(p.t * 17) * .09, -.22], [-1.15 + Math.cos(p.t * 15) * .09, .22]]; hx = .1 + Math.sin(p.t * 1.3) * .05; hz = Math.sin(p.t * .7) * .12; }
    else if (kind === 'work' || kind === 'lead' && ask) { hy = kind === 'work' ? .62 : .72; if (kind === 'work') l = [-1.45, -1.45]; a = [[-.2, .1], [-2.9 + Math.sin(p.t * 7) * .22, -.25]]; hx = -.12; }
    else if (kind === 'sofa') { hy = .5; l = [-1.4, -1.4]; a = [[-.55, .1], [-.55, -.1]]; hz = Math.sin(p.t * .5) * .35; }
    else if (kind === 'ping') { const w = Math.sin(clock * 4.2 + (p.x < -5 ? 0 : Math.PI)); a = [[-.4, .25], [-1 + w * .5, w * .5]]; hd = w * .07; }
    else if (kind === 'lead') { hy = .72; a = busy ? [[-1 + Math.sin(p.t * 17) * .08, -.2], [-1 + Math.cos(p.t * 15) * .08, .2]] : [[-.1, .1], [-.1, -.1]]; hx = busy ? .12 : 0; hz = Math.sin(p.t * .6) * .2; }
    else { a = [[idle * .04, .08], p.goal[4] === 'cup' ? [-1.15 + Math.max(0, Math.sin(p.t * .6) - .8) * 2.4, .2] : [-idle * .04, -.08]]; hz = Math.sin(p.t * .5) * .25; }
    b.hip.position.y += (hy + idle * .006 - b.hip.position.y) * k; b.hip.rotation.z += (hd - b.hip.rotation.z) * k;
    for (const i of [0, 1]) { b.legs[i].rotation.x += (l[i] - b.legs[i].rotation.x) * k; b.arms[i].rotation.x += (a[i][0] - b.arms[i].rotation.x) * k; b.arms[i].rotation.z += (a[i][1] * -1 - b.arms[i].rotation.z) * k; }
    b.head.rotation.x += (hx - b.head.rotation.x) * k; b.head.rotation.y += (hz - b.head.rotation.y) * k;
    b.cup.visible = !p.moving && kind === 'cup'; b.cup.rotation.x = -b.arms[1].rotation.x; b.bat.visible = kind === 'ping'; b.mark.visible = ask; b.mark.position.y = 2.2 + Math.sin(clock * 5) * .07; b.mark.rotation.y = Math.sin(clock * 2) * .5 - p.turn;
    b.root.position.set(p.x, p.y, p.z); b.root.rotation.y = p.turn;
    const room = p.mode === 'in' ? .35 : p.lv === 0 ? (p.x > HALF ? 0 : rooms.lobby.now ?? .3) : p.lv === TOP ? (night ? .2 : 0) : Object.values(rooms).find(r => r.id !== 'lobby' && Math.abs(r.y - p.y) < .1 && Math.abs(r.x - p.x) < WIDE / 2)?.now ?? .1;
    b.mat.userData.lit.value += (room - b.mat.userData.lit.value) * Math.min(1, dt * 6);
  }

  /* ---------- Camera ---------- */
  let fly = null, following = null, moved = 0, wide = true, w = 1, h = 1;
  const whole = () => { const need = Math.max(29.5 / Math.min(cam.aspect, 3), 23.5), d = need / 2 / Math.tan(cam.fov * Math.PI / 360) + DEEP; return [V(0, 9.6, 0), V(0, 9.6, 0).add(V(.2, .125, 1).normalize().multiplyScalar(d))]; };
  const close = (x, y, width, height, a = .2) => { const d = Math.max(width / Math.min(cam.aspect, 3), height) / 2 / Math.tan(cam.fov * Math.PI / 360) + 2; return [V(x, y, 0), V(x, y, 0).add(V(a, .16, 1).normalize().multiplyScalar(d))]; };
  const go = ([t, c], name) => { following = null; wide = name === 'all'; if (still.matches) { look.target.copy(t); cam.position.copy(c); } else fly = { t0: look.target.clone(), c0: cam.position.clone(), t, c, k: 0 }; mark(name); };
  const spots = { all: ['Building', whole], roof: ['Roof', () => close(0, H + 3, 25, 9)], 3: ['Plan, Design', () => close(0, 3 * FH + 1.5, 24.5, 4.6)], 2: ['Build, Pages', () => close(0, 2 * FH + 1.5, 24.5, 4.6)], 1: ['Check, Visitors', () => close(0, FH + 1.5, 24.5, 4.6)], 0: ['Lobby', () => close(0, 2.9, 23.5, 4.6)] };
  const btn = {}; for (const [k, [name, f]] of Object.entries(spots)) { const b = btn[k] = document.createElement('button'); b.type = 'button'; b.textContent = name; b.onclick = () => go(f(), k); } for (const k of ['all', 'roof', '3', '2', '1', '0']) places.append(btn[k]);
  const mark = n => { for (const k in btn) btn[k].setAttribute('aria-pressed', k === n); };
  function follow(id) { const p = folk.get(id); if (!p) return; following = id; wide = false; mark(''); const t = V(p.x, p.y + 1.2, p.z); fly = { t0: look.target.clone(), c0: cam.position.clone(), t, c: t.clone().add(V(3.2, 2.3, 10.5)), k: 0 }; if (still.matches) { look.target.copy(fly.t); cam.position.copy(fly.c); fly = null; } }
  look.addEventListener('start', () => { fly = null; following = null; wide = false; mark(''); });
  look.addEventListener('change', () => { moved = clock; });
  const ray = new T.Raycaster(); let down = null;
  const pick = e => { const b = canvas.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); const who = ray.intersectObjects([...folk.values()].map(p => p.body.root))[0]; return who ? { who: who.object.userData.who.userData.id } : { room: ray.intersectObjects(hits)[0]?.object.userData.room }; };
  canvas.onpointerdown = e => { down = [e.clientX, e.clientY]; };
  canvas.onpointerup = e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; const { who, room } = pick(e); if (who) follow(who); else if (room) go(room === 'lobby' ? spots[0][1]() : close(rooms[room].x, rooms[room].y + 1.5, 11.6, 4.3), room === 'lobby' ? '0' : ''); };
  canvas.style.cursor = 'grab';

  let quality = Math.min(devicePixelRatio, 2);
  function size() { const b = holder.getBoundingClientRect(); if (!b.width || !b.height) return; w = b.width; h = b.height; gl.setPixelRatio(quality); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); look.maxDistance = whole()[1].distanceTo(whole()[0]) * 1.15; if (wide) { const [t, c] = whole(); look.target.copy(t); cam.position.copy(c); fly = null; } }

  /* ---------- Labels ---------- */
  const labels = new Map(), pt = V();
  function tags() {
    const seen = new Set();
    for (const p of folk.values()) {
      const named = p.id === following || !wide && !p.work && !p.session && at(p) && cam.position.distanceTo(p.body.root.position) < 17;
      if (!at(p) || !(p.work || p.session || named)) if (p.id !== following) continue;
      pt.set(p.x, p.y + (p.goal[4] === 'work' && at(p) ? 1.95 : 2.15) + (asks(p) ? .75 : 0), p.z).project(cam); if (pt.z > 1 || Math.abs(pt.x) > 1.05 || Math.abs(pt.y) > 1.1) continue;
      const near = h / 2 / Math.tan(cam.fov * Math.PI / 360) / cam.position.distanceTo(p.body.root.position), ask = asks(p);
      if (near < 17 && !ask) continue;
      const a = p.work?.find(q => q.ask) ?? p.work?.[0], s = p.session, title = s ? s.project : nameOf(p.type) + (p.work?.length > 1 ? ` ×${p.work.length}` : ''), text = ask ? 'Needs you' : s ? s.text : a ? a.text : 'Free';
      let e = labels.get(p.id); if (!e) { e = document.createElement('div'); e.append(document.createElement('b'), document.createElement('span')); tagBox.append(e); labels.set(p.id, e); }
      seen.add(p.id); const ds = R[p.room]?.seats, gap = s ? (view.sessions.length > 1 ? 1.8 : 5) : ds ? ds[1] - ds[0] : 3, wd = Math.max(44, Math.min(156, gap * near - 6)), cls = `tag${ask ? ' ask' : ''}${wd < 70 ? ' small' : ''}`;
      if (e.className !== cls) e.className = cls; if (e.firstChild.textContent !== title) e.firstChild.textContent = title; if (e.lastChild.textContent !== text) e.lastChild.textContent = text;
      e.style.cssText = `--c:${colorOf(p.type)[0]};width:${wd}px;left:${(pt.x + 1) / 2 * w}px;top:${(1 - pt.y) / 2 * h}px`;
    }
    for (const [id, e] of labels) if (!seen.has(id)) { e.remove(); labels.delete(id); }
  }

  /* ---------- Each frame ---------- */
  let ledT = 0;
  function frame(dt) {
    clock += dt; step(dt); const busy = {}; for (const p of folk.values()) { pose(p, dt); if (p.work && at(p) && p.goal[4] === 'work') (busy[p.room] ??= []).push(p.goal[1]); }
    for (const o of Object.values(rooms)) {
      const on = o.id === 'lobby' || busy[o.id]; o.lit += ((on ? 1 : 0) - o.lit) * Math.min(1, dt * 4); o.now = o.id === 'lobby' ? (night ? .42 : .3) : (night ? .05 : .16) + o.lit * (night ? .5 : .24);
      o.mat.userData.lit.value = o.now; o.floor.material.emissiveIntensity = o.now * .8;
      o.screens.forEach((s, i) => { const w = busy[o.id]?.includes(s.x); s.mesh.material = w ? s.on : offMat; const c = o.cones[i]; c.opacity += ((w ? (night ? .13 : .07) : 0) - c.opacity) * Math.min(1, dt * 5); });
      if (o.big) o.big.material = busy[o.id] ? o.bigOn : offMat;
    }
    for (const [t, id] of spin) if (busy[id]) t.offset.y = id === 'build' || id === 'guest' || id === 'check' ? -(clock * .12 % 1) : (Math.floor(clock / 4) % 2) * .5;
    cabin.position.set(0, lift.y + .02, -2.25); arrows.forEach((a, i) => a.material.color.set(lift.lv === i && lift.open ? '#5fd6a4' : SUN));
    const pp = [folk.get('backend-dev'), folk.get('web-dev')], play = pp.every(p => at(p) && p.goal[4] === 'ping' && !p.moving); ball.visible = play; if (play) { const q = clock * 4.2 / Math.PI % 2, u = q < 1 ? q : 2 - q; ball.position.set(-6.5 + u * 3, .95 + Math.abs(Math.sin(u * Math.PI * 1.5 + .4)) * .42, .3 + Math.sin(clock * 1.7) * .3); }
    rick.position.set((clock * 5) % 110 - 55, -.16, 13.8); car.position.set(55 - (clock * 8 + 40) % 110, -.16, 10.3); car.rotation.y = Math.PI; beacon.visible = clock % 1.6 < .8;
    if (night) { const f = Math.sin(clock * 1.3) > .985 ? .25 : .85; signMat.userData.lit.value = f; signGlow.material.opacity = f * .55; }
    if (clock > ledT) { ledT = clock + (view.agents.length ? .16 : .8); for (const [c, t] of leds) { const g = c.getContext('2d'); g.fillStyle = '#15102a'; g.fillRect(0, 0, 64, 220); for (let y = 0; y < 11; y++) { g.fillStyle = '#2b2444'; g.fillRect(3, y * 20 + 3, 58, 14); for (let x = 0; x < 5; x++) if (Math.random() > .4) { g.fillStyle = y % 4 ? '#5fd6a4' : SUN; g.fillRect(8 + x * 9, y * 20 + 8, 5, 4); } } t.needsUpdate = true; } }
    if (fly) { fly.k = Math.min(1, fly.k + dt / 1.1); const e = fly.k < .5 ? 4 * fly.k ** 3 : 1 - (-2 * fly.k + 2) ** 3 / 2; look.target.lerpVectors(fly.t0, fly.t, e); cam.position.lerpVectors(fly.c0, fly.c, e); if (fly.k === 1) fly = null; }
    else if (following) { const p = folk.get(following); if (!p) following = null; else { const d = V(p.x, p.y + 1.2, p.z).sub(look.target).multiplyScalar(Math.min(1, dt * 4)); look.target.add(d); cam.position.add(d); } }
    if (!following) look.update(); else cam.lookAt(look.target);
    gl.render(world, cam); tags();
  }
  sky(mode); const watch = new ResizeObserver(size); watch.observe(holder); size(); mark('all'); assign();
  for (const p of folk.values()) { p.plan = `${p.lv}|${p.goal.slice(0, 3)}`; pose(p, 1); }
  let prev = performance.now(), last = 0, id = 0, slow = 0, seen = 0;
  const loop = t => {
    id = requestAnimationFrame(loop); const calm = !fly && !following && clock - moved > 1; if (calm && t - last < 30) return; last = t; // 30 frames a second is enough when the camera rests
    const gapMs = t - prev, dt = Math.min(.1, Math.max(0, gapMs / 1000)); prev = t; frame(dt);
    if (gapMs < 500 && ++seen > 30) { slow = slow * .95 + (gapMs > 55 ? 1 : 0) * .05; if (slow > .6 && seen > 90) { seen = 0; slow = 0; if (quality > 1) { quality = 1; size(); } else if (sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; } else if (gl.shadowMap.autoUpdate) { gl.shadowMap.autoUpdate = false; } } } // slower computer: simpler picture
  };
  id = requestAnimationFrame(loop);
  return { update(v) { view = v; assign(); }, sky, follow, stop() { cancelAnimationFrame(id); watch.disconnect(); look.dispose(); gl.dispose(); gl.forceContextLoss(); for (const e of labels.values()) e.remove(); places.replaceChildren(); }, debug: { run(sec) { for (let i = 0; i < sec * 20; i++) { clock += .05; step(.05); } for (const p of folk.values()) for (let i = 0; i < 9; i++) pose(p, .1); }, folk, lift, frame, go, spots, rooms, close, info: gl.info } };
}
