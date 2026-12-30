// Les Tsingy : des lames de calcaire, des couloirs, une grotte, des passerelles, et l'écho qui dessine la pierre.
import * as THREE from 'three';
import { Kit, MAT, instances, rng, smooth } from './kit.js';

const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y) => { const [i, j] = [Math.floor(x), Math.floor(y)]; let [u, v] = [x - i, y - j]; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const l = (a, b, k) => a + (b - a) * k; return l(l(hash(i, j), hash(i + 1, j), u), l(hash(i, j + 1), hash(i + 1, j + 1), u), v); };

// ------------------------------------------------------------ la pierre, et l'écho qui court dessus
const WAVES = 5;
export class Echo {
  constructor() {
    this.u = { uE: { value: Array.from({ length: WAVES }, () => new THREE.Vector4(0, -999, 0, 0)) }, uEA: { value: new Float32Array(WAVES) }, uEC: { value: new THREE.Color('#ffc46a') }, uGlow: { value: 0 } };
    this.list = [];
    this.n = 0;
  }

  /** Une onde part de `pos`. speed en m/s : lente, pour qu'on la voie. */
  send(pos, { a = 1, speed = 13, far = 34 } = {}) {
    const i = this.n = (this.n + 1) % WAVES;
    this.u.uE.value[i].set(pos.x, pos.y, pos.z, 0.2);
    this.list = this.list.filter((w) => w.i !== i);
    this.list.push({ i, a, speed, far });
  }

  update(dt) {
    for (const w of this.list) {
      const e = this.u.uE.value[w.i];
      e.w += w.speed * dt;
      this.u.uEA.value[w.i] = w.a * Math.max(0, 1 - e.w / w.far) ** 1.2;
    }
    for (const w of this.list) if (this.u.uE.value[w.i].w > w.far) this.u.uEA.value[w.i] = 0;
    this.list = this.list.filter((w) => this.u.uE.value[w.i].w <= w.far);
  }
}

/** Calcaire gris, strié par la pluie. `echo` : l'objet Echo de la scène. */
export function stone(echo, { moss = 0, side = THREE.FrontSide, flat = true, warm = 0, deep = 0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side, flatShading: flat });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, echo.u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      #else
        vW=(modelMatrix*vec4(position,1.)).xyz;
      #endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; uniform vec4 uE[${WAVES}]; uniform float uEA[${WAVES}]; uniform vec3 uEC; uniform float uGlow; float eN;
      float hs(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
      float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float sa=ns(vec2(vW.x*1.9+vW.z*1.6,vW.y*.16+vW.x*.2)), sb=ns(vec2(vW.x*6.1-vW.z*5.3,vW.y*.5)), sc=ns(vW.xz*.45+vW.y*.21);
        eN=sa*.55+sb*.45;
        diffuseColor.rgb*=.66+.5*sa*(.6+.5*sb)+.16*sc;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.11,.12),smoothstep(.62,.86,sa)*.42);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.44,.26),smoothstep(.6,.9,sc*.7+sb*.4)*${(0.2 + warm * 0.4).toFixed(2)});
        ${deep ? `{ float sd=ns(vec2(vW.x*3.4+vW.z*2.8,vW.y*.07)), se=ns(vec2(vW.x*11.-vW.z*9.,vW.y*.3)); diffuseColor.rgb*=mix(.5,1.32,smoothstep(.22,.74,sd*.7+se*.3))*mix(vec3(.72,.76,.8),vec3(1.62,1.46,1.2),smoothstep(1.,11.,vW.y+sd*3.)); }` : ''}
        ${moss ? `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.23,.10),smoothstep(3.,.1,vW.y+sb*1.9)*${moss.toFixed(2)});` : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        for(int i=0;i<${WAVES};i++){ float d=distance(vW,uE[i].xyz), k=d-uE[i].w; float ring=exp(-k*k*2.6)*1.15+step(k,0.)*exp(min(k,0.)*.34)*.42; totalEmissiveRadiance+=uEC*ring*uEA[i]*(.22+1.05*eN*eN); }
        totalEmissiveRadiance+=uEC*uGlow*.05*eN;`);
  };
  return m;
}

const GREY = [new THREE.Color('#4c5157'), new THREE.Color('#8e9294'), new THREE.Color('#c9c7bd')];
const shade = (k, out = new THREE.Color()) => (k < 0.5 ? out.lerpColors(GREY[0], GREY[1], k * 2) : out.lerpColors(GREY[1], GREY[2], k * 2 - 1));

function mesh(pos, col, mat, { cast = true, receive = true } = {}) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

/** Un bouquet de lames : `n` aiguilles, hautes de 1 (à étirer), striées, pointues. */
export function blades(r, { n = 5, spread = 0.75, sides = 6, levels = [[0, 1], [0.34, 0.82], [0.66, 0.5], [0.88, 0.2], [1, 0]] } = {}) {
  const pos = [];
  const col = [];
  const c = new THREE.Color();
  for (let q = 0; q < n; q++) {
    const a = r() * 6.28;
    const R = q ? spread * Math.sqrt(r.range(0.12, 1)) : 0;
    const [x, z] = [Math.cos(a) * R, Math.sin(a) * R];
    const h = q ? r.range(0.5, 0.95) : 1;
    const w = r.range(0.24, 0.42);
    const flat = r.range(0.42, 0.8);
    const turn = r() * 3.14;
    const [lx, lz] = [r.range(-0.06, 0.06), r.range(-0.06, 0.06)];
    const jit = Array.from({ length: sides }, () => r.range(0.72, 1.2));
    const P = (i, l) => { const [y, k] = levels[l]; const b = ((i % sides) / sides) * 6.28 + l * 0.12; const s = w * k * jit[i % sides] * (1 + 0.14 * Math.sin(i * 3.1 + l * 1.7)); const [u, v] = [Math.cos(b) * s, Math.sin(b) * s * flat]; return [x + u * Math.cos(turn) - v * Math.sin(turn) + lx * y, y * h, z + u * Math.sin(turn) + v * Math.cos(turn) + lz * y]; };
    for (let l = 0; l < levels.length - 1; l++) for (let i = 0; i < sides; i++) {
      const [A, B, C, D] = [P(i, l), P(i + 1, l), P(i + 1, l + 1), P(i, l + 1)];
      const tris = l === levels.length - 2 ? [A, C, B] : [A, C, B, A, D, C];
      for (const v of tris) { pos.push(...v); shade(0.12 + v[1] * 0.72 + (i % 2) * 0.1, c); col.push(c.r, c.g, c.b); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// ------------------------------------------------------------ les couloirs
const seg = (ax, az, bx, bz, x, z) => { const [dx, dz] = [bx - ax, bz - az]; const L = dx * dx + dz * dz; const u = L ? Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / L)) : 0; return [Math.hypot(x - ax - dx * u, z - az - dz * u), u]; };

/** Un réseau de couloirs : tubes [[x,z,demi-largeur],…] et salles. `d` : négatif dans le vide, positif dans la pierre. */
export class Maze {
  constructor({ tubes = [], rooms = [], boxes = [], rough = 0.5 }) {
    Object.assign(this, { tubes, rooms, boxes, rough });
    this.segs = tubes.flatMap((t) => t.slice(1).map((b, i) => [t[i], b]));
    const all = [...tubes.flat(), ...rooms, ...boxes.flatMap(([x0, z0, x1, z1]) => [[x0, z0, 0], [x1, z1, 0]])];
    this.box = [Math.min(...all.map((p) => p[0] - p[2])) - 2, Math.min(...all.map((p) => p[1] - p[2])) - 2, Math.max(...all.map((p) => p[0] + p[2])) + 2, Math.max(...all.map((p) => p[1] + p[2])) + 2];
  }

  raw(x, z) {
    let d = 1e9;
    for (const [a, b] of this.segs) { const [q, u] = seg(a[0], a[1], b[0], b[1], x, z); d = Math.min(d, q - (a[2] + (b[2] - a[2]) * u)); }
    for (const [a, b, R] of this.rooms) d = Math.min(d, Math.hypot(x - a, z - b) - R);
    for (const [x0, z0, x1, z1] of this.boxes) d = Math.min(d, Math.max(x0 - x, x - x1, z0 - z, z - z1));
    return d;
  }

  d(x, z) { return this.raw(x, z) + (noise(x * 0.7, z * 0.7) - 0.5) * this.rough + (noise(x * 2.3 + 9, z * 2.3) - 0.5) * this.rough * 0.45; }

  grad(x, z) { const e = 0.3; const [gx, gz] = [this.d(x + e, z) - this.d(x - e, z), this.d(x, z + e) - this.d(x, z - e)]; const L = Math.hypot(gx, gz) || 1; return [gx / L, gz / L]; }

  /** Le contour, en segments (le vide est à gauche). */
  edge(step = 0.6) {
    const [x0, z0, x1, z1] = this.box;
    const nx = Math.ceil((x1 - x0) / step);
    const nz = Math.ceil((z1 - z0) / step);
    const D = Array.from({ length: nz + 1 }, (_, j) => Float32Array.from({ length: nx + 1 }, (__, i) => this.d(x0 + i * step, z0 + j * step)));
    const out = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
      const v = c.map(([a, b]) => D[b][a]);
      const cut = [];
      for (let e = 0; e < 4; e++) { const f = (e + 1) % 4; if ((v[e] < 0) !== (v[f] < 0)) { const k = v[e] / (v[e] - v[f]); cut.push([x0 + (c[e][0] + (c[f][0] - c[e][0]) * k) * step, z0 + (c[e][1] + (c[f][1] - c[e][1]) * k) * step]); } }
      for (let q = 0; q + 1 < cut.length; q += 2) {
        let [A, B] = [cut[q], cut[q + 1]];
        const [gx, gz] = this.grad((A[0] + B[0]) / 2, (A[1] + B[1]) / 2);
        if ((B[0] - A[0]) * gz - (B[1] - A[1]) * gx < 0) [A, B] = [B, A];
        out.push([A, B]);
      }
    }
    return out;
  }
}

/** Les parois : cannelées, creusées en bas, déchiquetées en haut. H(x,z) : leur hauteur. */
export function cliffs(root, maze, mat, H, { step = 0.6, lean = 0.5, amp = 1, rows = [0, 0.05, 0.12, 0.22, 0.36, 0.52, 0.7, 0.86, 1], skip = () => false, base = -0.3 } = {}) {
  const pos = [];
  const col = [];
  const c = new THREE.Color();
  const P = ([x, z], t) => {
    const h = H(x, z);
    const y = base + t * h;
    const [gx, gz] = maze.grad(x, z);
    const fl = (noise(x * 2.1 + z * 1.3, z * 2.1 + y * 0.12) - 0.5) * 0.55; // cannelures verticales
    const ledge = (noise(x * 0.5 + 7, y * 0.55 + z * 0.4) - 0.5) * 0.9 * smooth(0, 1.5, y);
    const o = Math.max(-0.42 * amp, (fl + ledge * 0.6) * amp + (y > 0.2 && y < 1.4 ? 0.16 : 0) - lean * smooth(0.12, 0.5, t) * 0.6 + smooth(0.62, 1, t) * 1.1);
    return [x + gx * o, y + (t === 1 ? (noise(x * 1.9, z * 1.9) - 0.5) * 3 : 0), z + gz * o];
  };
  for (const [A, B] of maze.edge(step)) {
    if (skip((A[0] + B[0]) / 2, (A[1] + B[1]) / 2)) continue;
    for (let q = 0; q < rows.length - 1; q++) {
      const [a, b, e, f] = [P(A, rows[q]), P(B, rows[q]), P(B, rows[q + 1]), P(A, rows[q + 1])];
      for (const v of [a, e, b, a, f, e]) { pos.push(...v); shade(0.3 + (v[1] / 16) * 0.5 + noise(v[0], v[1] * 0.4 + v[2]) * 0.16, c); col.push(c.r, c.g, c.b); }
    }
  }
  const m = mesh(pos, col, mat);
  m.material.side = THREE.DoubleSide;
  root.add(m);
  return m;
}

/** La forêt d'aiguilles posée derrière les parois. */
export function needles(root, spots, mat, r, { cast = true, o = {} } = {}) {
  const kinds = [0, 1, 2].map((i) => blades(r, { n: 4 + i, ...o }));
  kinds.forEach((g, i) => { const list = spots.filter((_, j) => j % 3 === i); if (list.length) root.add(instances(g, mat, list, { cast, receive: true })); });
}

/** Le sol des couloirs : terre sombre, feuilles, cailloux. */
export function floor(root, maze, echo, { y = (x, z) => 0, step = 1, dark = '#4a4434', light = '#7d7358', margin = 1.6, mat, skip = () => false } = {}) {
  const [x0, z0, x1, z1] = maze.box;
  const pos = [];
  const col = [];
  const [a, b, c] = [new THREE.Color(dark), new THREE.Color(light), new THREE.Color()];
  for (let z = z0; z < z1; z += step) for (let x = x0; x < x1; x += step) {
    if (maze.raw(x + step / 2, z + step / 2) > margin || skip(x + step / 2, z + step / 2)) continue;
    for (const [i, j] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { const [px, pz] = [x + i * step, z + j * step]; pos.push(px, y(px, pz), pz); c.lerpColors(a, b, noise(px * 0.8, pz * 0.8) * 0.75 + (maze.raw(px, pz) < -1 ? 0.15 : 0)); col.push(c.r, c.g, c.b); }
  }
  const m = mesh(pos, col, mat ?? stone(echo, { flat: false }), { cast: false });
  root.add(m);
  return m;
}

/** Une liane, une racine : un tube fin le long de points. */
export function root3(k, pts, w = 0.05, color = '#5d5142') { k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), pts.length * 3, w, 5), color); }

/** Un pachypode : une bouteille, et trois feuilles au bout. */
export function pachypodium(k, x, y, z, s = 1, r = rng(1)) {
  k.add(new THREE.LatheGeometry([[0.001, -0.1], [0.3, 0], [0.34, 0.3], [0.24, 0.8], [0.13, 1.25], [0.08, 1.5], [0.001, 1.56]].map(([a, b]) => new THREE.Vector2(a * s, b * s)), 9), '#8b8474', { p: [x, y, z], tint: '#b9b29c' });
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(); k.cyl(0.04 * s, 0.07 * s, 0.5 * s, '#a8a18c', x + Math.cos(a) * 0.13 * s, y + 1.4 * s, z + Math.sin(a) * 0.13 * s, { r: [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5], seg: 5 }); for (let j = 0; j < 6; j++) { const b = j * 1.05; k.add(new THREE.ConeGeometry(0.05 * s, 0.42 * s, 4), '#5f7f3c', { p: [x + Math.cos(a) * 0.3 * s + Math.cos(b) * 0.13 * s, y + 1.86 * s, z + Math.sin(a) * 0.3 * s + Math.sin(b) * 0.13 * s], r: [Math.sin(b) * 0.9, 0, -Math.cos(b) * 0.9], tint: '#93b455' }); } }
}

// ------------------------------------------------------------ la grotte
/** La voûte : une nappe de roche au-dessus du vide, trouée là où le ciel entre. */
export function vault(root, maze, mat, top, { step = 0.8, hole = null } = {}) {
  const [x0, z0, x1, z1] = maze.box;
  const pos = [];
  const col = [];
  const c = new THREE.Color();
  const y = (x, z) => top(x, z) + (noise(x * 0.9, z * 0.9) - 0.5) * 1.5 + (noise(x * 2.6, z * 2.6) - 0.5) * 0.5;
  for (let z = z0; z < z1; z += step) for (let x = x0; x < x1; x += step) {
    const [mx, mz] = [x + step / 2, z + step / 2];
    if (maze.raw(mx, mz) > 1.8 || (hole && Math.hypot(mx - hole.x, mz - hole.z) < hole.r)) continue;
    for (const [i, j] of [[0, 0], [1, 1], [0, 1], [0, 0], [1, 0], [1, 1]]) { const [px, pz] = [x + i * step, z + j * step]; const v = y(px, pz); pos.push(px, v, pz); shade(0.2 + noise(px * 0.6, pz * 0.6) * 0.35, c); col.push(c.r * 1.05, c.g * 0.98, c.b * 0.9); }
  }
  const m = mesh(pos, col, mat);
  m.material.side = THREE.DoubleSide;
  root.add(m);
  return y;
}

/** Stalactites et stalagmites : la même forme, dans les deux sens. */
export function spikes(root, list, mat, r) {
  const g = (() => {
    const pos = []; const col = []; const c = new THREE.Color();
    const L = [[0, 1], [0.12, 0.74], [0.4, 0.42], [0.75, 0.2], [1, 0.05]];
    for (let l = 0; l < L.length - 1; l++) for (let i = 0; i < 8; i++) {
      const P = (n, q) => { const b = (n / 8) * 6.283; const s = L[q][1] * (1 + 0.16 * Math.sin(n * 2.4 + q * 1.3)); return [Math.cos(b) * s, L[q][0], Math.sin(b) * s]; };
      const [A, B, C, D] = [P(i, l), P(i + 1, l), P(i + 1, l + 1), P(i, l + 1)];
      for (const v of [A, C, B, A, D, C]) { pos.push(...v); c.set('#8d8372').lerp(new THREE.Color('#cbbd9c'), v[1]); col.push(c.r, c.g, c.b); }
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.computeVertexNormals();
    return q;
  })();
  const up = list.filter((s) => !s.down);
  const down = list.filter((s) => s.down);
  const m = [instances(g, mat, up.map((s) => ({ p: [s.x, s.y, s.z], s: [s.w, s.h, s.w], ry: r() * 6 })), { cast: true, receive: true })];
  if (down.length) m.push(instances(g, mat, down.map((s) => ({ p: [s.x, s.y, s.z], s: [s.w, s.h, s.w], ry: r() * 6, tilt: [Math.PI, 0] })), { cast: false, receive: true }));
  root.add(...m);
}

/** Une draperie de calcite : elle chante quand on la touche. */
export function drape(root, echo, { x, z, ry = 0, w = 1.1, h = 2.6, y = 0.5, color = '#d9a35e' }) {
  const g = new THREE.PlaneGeometry(w, h, 14, 8);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const [a, b, c] = [new THREE.Color(color), new THREE.Color('#fbe6bd'), new THREE.Color()];
  for (let i = 0; i < p.count; i++) {
    const [u, v] = [p.getX(i) / w, p.getY(i) / h + 0.5];
    p.setXYZ(i, p.getX(i) * (0.62 + v * 0.42), p.getY(i) - (1 - v) * Math.abs(u) * 0.7, Math.sin(u * 11) * 0.12 * (0.4 + v) + (1 - v) * 0.1);
    c.lerpColors(a, b, 0.5 + 0.5 * Math.sin(u * 23 + v * 2)).multiplyScalar(0.8 + v * 0.3).toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: new THREE.Color(color), emissiveIntensity: 0.04 });
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y + h / 2, z);
  m.rotation.y = ry;
  m.castShadow = true;
  root.add(m);
  const base = m.rotation.y;
  let k = 0;
  return { x, z, pos: new THREE.Vector3(x, y + h * 0.4, z), mesh: m, ring() { k = 1; echo.send(new THREE.Vector3(x, y + h * 0.5, z), { a: 0.7, speed: 9, far: 16 }); }, update(dt, t) { k = Math.max(0, k - dt * 0.75); mat.emissiveIntensity = 0.04 + k * k * 1.1; m.rotation.y = base + Math.sin(t * 34) * 0.012 * k; } };
}

/** La cinquième station : des étagères taillées dans la calcite, quatre cent douze tablettes, un fil de cuivre, une serrure. */
export function stoneStation(root, k, mat, x, y, z) {
  const list = [];
  let n = 0;
  for (let row = 0; row < 7; row++) for (let i = 0; i < 59 && n < 412; i++, n++) {
    const a = -1.12 + (i / 58) * 2.24;
    const R = 3.05;
    list.push({ p: [x + Math.sin(a) * R, y + 0.62 + row * 0.4 + 0.12, z + 3.05 - Math.cos(a) * R], ry: -a, s: [1, 0.86 + hash(n, 3) * 0.28, 1], tilt: [-0.12 - hash(n, 7) * 0.1, 0], color: new THREE.Color().setHSL(0.09 + hash(n, 1) * 0.04, 0.16 + hash(n, 2) * 0.16, 0.5 + hash(n, 5) * 0.24) });
  }
  const slab = new THREE.BoxGeometry(0.085, 0.25, 0.024);
  const c = new Float32Array(slab.attributes.position.count * 3).fill(1);
  slab.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const tablets = instances(slab, MAT.solid, list, { cast: false, receive: true });
  root.add(tablets);
  for (let row = 0; row < 8; row++) for (let i = 0; i < 15; i++) { const a = -1.2 + (i / 14) * 2.4; k.box(0.52, 0.09, 0.34, '#a89a7e', x + Math.sin(a) * 3.12, y + 0.5 + row * 0.4, z + 3.05 - Math.cos(a) * 3.12, { r: [0, -a, 0], tint: '#cdbf9f' }); }
  // le pupitre : un bloc, sept rainures, un pavillon de cuivre
  k.box(1.5, 0.92, 0.7, '#8f8674', x, y, z + 1.5, { tint: '#c5b99c', ao: 0.3 }).box(1.62, 0.08, 0.82, '#d6cbad', x, y + 0.92, z + 1.5);
  for (let i = 0; i < 7; i++) k.box(0.03, 0.02, 0.2 + [0.1, 0.24, 0.16, 0.32, 0.2, 0.28, 0.12][i], '#5a3a22', x - 0.54 + i * 0.1, y + 0.995, z + 1.5);
  k.add(new THREE.LatheGeometry([[0.03, 0], [0.045, 0.1], [0.09, 0.2], [0.2, 0.3], [0.26, 0.33]].map(([a, b]) => new THREE.Vector2(a, b)), 16), '#b87333', { p: [x + 0.48, y + 0.98, z + 1.4], r: [0.7, 0, -0.2], tint: '#f0b26a' });
  k.cyl(0.07, 0.07, 0.03, '#c98a4a', x + 0.1, y + 0.55, z + 1.86, { r: [Math.PI / 2, 0, 0], seg: 14 }).box(0.018, 0.06, 0.02, '#1c1512', x + 0.1, y + 0.535, z + 1.885);
  const wire = [];
  for (let i = 0; i <= 26; i++) { const a = -1.15 + (i / 26) * 2.3; wire.push([x + Math.sin(a) * 2.86, y + 3.42 + Math.sin(i * 1.3) * 0.05, z + 3.05 - Math.cos(a) * 2.86]); }
  root3(k, wire, 0.014, '#d98a4c');
  root3(k, [[x + 0.48, y + 1, z + 1.4], [x + 1.4, y + 0.6, z + 1], [x + 2.4, y + 2, z + 1.4], wire.at(-1)], 0.014, '#d98a4c');
  return { tablets, at: new THREE.Vector3(x + 0.1, y + 0.75, z + 1.9), row: list };
}

// ------------------------------------------------------------ là-haut : chemins, câbles, passerelles
/** Position le long d'une ligne brisée [[x,z,y],…]. */
export function onPath(line, x, z) {
  let best = { d: 1e9, y: 0, s: 0 };
  let s = 0;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    const [d, u] = seg(a[0], a[1], b[0], b[1], x, z);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d < best.d) best = { d, y: a[2] + (b[2] - a[2]) * u, s: s + L * u, i, u };
    s += L;
  }
  return best;
}

/** Une vire dans la pierre : une bande irrégulière, et son câble tenu par des pitons. */
export function ledge(root, k, mat, line, { w = 0.75, side = 1 } = {}) {
  const pos = [];
  const col = [];
  const c = new THREE.Color();
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.ceil(L / 0.7);
    const [dx, dz] = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    const P = (u, q, drop) => { const [x, z] = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; const ww = q * (w + 0.35 * (noise(x * 1.4 + q * 5, z * 1.4) - 0.3)) * (drop ? 1.25 : 1); return [x - dz * ww, a[2] + (b[2] - a[2]) * u - 0.05 - drop * (3 + noise(x, z) * 2) + (drop ? 0 : (noise(x * 3, z * 3) - 0.5) * 0.06), z + dx * ww]; };
    const quad = (A, B, C, D, k0) => { for (const v of [A, B, C, A, C, D]) { pos.push(...v); shade(k0 + noise(v[0] * 2, v[2] * 2) * 0.2, c); col.push(c.r, c.g, c.b); } };
    for (let j = 0; j < n; j++) {
      const [u, v] = [j / n - 0.02, (j + 1) / n + 0.02];
      quad(P(u, 1, 0), P(v, 1, 0), P(v, -1, 0), P(u, -1, 0), 0.62);
      quad(P(u, 1, 1), P(v, 1, 1), P(v, 1, 0), P(u, 1, 0), 0.3);
      quad(P(u, -1, 0), P(v, -1, 0), P(v, -1, 1), P(u, -1, 1), 0.3);
    }
    const o = side * (w + 0.12);
    k.cyl(0.03, 0.035, 1.05, '#8a3b2a', a[0] - dz * o, a[2] - 0.05, a[1] + dx * o, { seg: 6 });
    for (let q = 0; q < 6; q++) { const [u, v] = [q / 6, (q + 1) / 6]; const y = (t) => a[2] + (b[2] - a[2]) * t + 0.94 - Math.sin(t * Math.PI) * 0.1; const A = new THREE.Vector3(a[0] + (b[0] - a[0]) * u - dz * o, y(u), a[1] + (b[1] - a[1]) * u + dx * o); const B = new THREE.Vector3(a[0] + (b[0] - a[0]) * v - dz * o, y(v), a[1] + (b[1] - a[1]) * v + dx * o); rod(k, A, B, 0.013, '#c8ccd0'); }
  }
  const m = mesh(pos, col, mat);
  root.add(m);
  return m;
}
export function rod(k, A, B, w, color) { const d = B.clone().sub(A); const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); k.add(new THREE.CylinderGeometry(w, w, d.length(), 5), color, { p: A.clone().add(B).multiplyScalar(0.5).toArray(), r: [q.x, q.y, q.z] }); }

/** Une passerelle suspendue entre A et B ([x,z,y]). `rope` : l'ancienne, en corde et en bois. */
export class Footbridge {
  constructor(root, A, B, { boards = null, rope = false, sag = 1.1, every = 0.42 } = {}) {
    Object.assign(this, { A, B, sag });
    this.L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    this.dir = [(B[0] - A[0]) / this.L, (B[1] - A[1]) / this.L];
    this.g = new THREE.Group();
    this.swing = 0;
    root.add(this.g);
    this.ry = Math.atan2(this.dir[0], this.dir[1]);
    const n = boards ? boards.length : Math.floor(this.L / every);
    this.slats = Array.from({ length: n }, (_, i) => {
      const k = new Kit();
      const bad = boards && !boards[i];
      const d = boards ? (this.L / n) * 0.9 : every * 0.78;
      if (rope) for (let q = 0; q < 4; q++) k.box(1.02, 0.05, d / 4 - 0.02, bad ? ['#5b4a3a', '#4d4034', '#66543f', '#54483a'][q] : ['#8a6c4a', '#94764f', '#7f6343', '#8f7350'][q], 0, -0.05, -d / 2 + (q + 0.5) * (d / 4), { r: [0, bad ? (q - 1.5) * 0.03 : 0, 0] });
      else k.box(0.98, 0.045, d, i % 2 ? '#9aa0a4' : '#8d9499', 0, -0.045, 0);
      const m = k.build();
      m.u = (i + 0.5) / n;
      m.bad = bad;
      this.g.add(m);
      return m;
    });
    this.lines = [];
    const mk = (c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(33 * 3), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: c })); l.frustumCulled = false; this.g.add(l); return l; };
    for (const s of [-1, 1]) for (const h of [0.02, 1.05]) this.lines.push({ s, h, l: mk(rope ? '#d8c08e' : '#dfe4e8') });
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(34 * 2 * 3), 3));
    this.hang = new THREE.LineSegments(hg, new THREE.LineBasicMaterial({ color: rope ? '#c2a873' : '#c4cace' }));
    this.hang.frustumCulled = false;
    this.g.add(this.hang);
    const k = new Kit();
    for (const [e, q] of [[A, -1], [B, 1]]) for (const s of [-1, 1]) { const [x, z] = [e[0] + this.dir[0] * q * 0.15 - this.dir[1] * s * 0.62, e[1] + this.dir[1] * q * 0.15 + this.dir[0] * s * 0.62]; k.cyl(rope ? 0.08 : 0.05, rope ? 0.1 : 0.06, 1.75, rope ? '#7a5c3e' : '#8a3b2a', x, e[2] - 0.5, z, { seg: 7 }); }
    root.add(k.build());
    this.pose(0);
  }

  y(u) { return this.A[2] + (this.B[2] - this.A[2]) * u - this.sag * 4 * u * (1 - u); }
  /** Écart latéral dû au vent. */
  off(u, t) { return Math.sin(Math.PI * u) * this.swing * Math.sin(t * 1.9 + u * 2) * 0.42; }
  at(u, t = 0, side = 0) { const o = this.off(u, t) + side; return [this.A[0] + this.dir[0] * this.L * u - this.dir[1] * o, this.y(u) + Math.abs(this.off(u, t)) * 0.12, this.A[1] + this.dir[1] * this.L * u + this.dir[0] * o]; }

  pose(t) {
    for (const m of this.slats) { m.position.set(...this.at(m.u, t)); m.rotation.set(0, this.ry, Math.sin(t * 1.9 + m.u * 2) * this.swing * 0.12 * Math.sin(Math.PI * m.u)); if (m.gone) m.position.y -= m.gone; }
    for (const { s, h, l } of this.lines) { const p = l.geometry.attributes.position; for (let i = 0; i <= 32; i++) { const q = this.at(i / 32, t, s * 0.55); p.setXYZ(i, q[0], q[1] + h, q[2]); } p.needsUpdate = true; }
    const p = this.hang.geometry.attributes.position;
    for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1; const q = this.at((Math.floor(i / 2) + 0.5) / 17, t, s * 0.55); p.setXYZ(i * 2, q[0], q[1], q[2]); p.setXYZ(i * 2 + 1, q[0], q[1] + 1.05, q[2]); }
    p.needsUpdate = true;
  }

  /** u le long de la passerelle, et la distance à son axe. */
  near(x, z) { const [dx, dz] = [x - this.A[0], z - this.A[1]]; const u = (dx * this.dir[0] + dz * this.dir[1]) / this.L; return { u, d: Math.abs(-dx * this.dir[1] + dz * this.dir[0]) }; }
}

// ------------------------------------------------------------ les habitants
/** Un sifaka de Decken : crème, la face noire, et une queue pour l'équilibre. */
export class Sifaka {
  constructor(s = 1) {
    this.root = new THREE.Group();
    this.root.scale.setScalar(s);
    const W = '#f1e9d6';
    const k = new Kit();
    k.add(new THREE.CapsuleGeometry(0.115, 0.27, 5, 10), W, { p: [0, 0.3, 0], r: [0.16, 0, 0], tint: '#fbf5e6' }).ball(0.13, W, 0, 0.12, -0.03, { s: [1.05, 0.9, 1] });
    k.ball(0.092, W, 0, 0.61, 0.03, { s: [1, 1, 0.98] }).ball(0.062, '#1d1a1a', 0, 0.595, 0.085, { s: [0.95, 0.95, 0.8] }).ball(0.026, '#0d0c0c', 0, 0.575, 0.14);
    for (const q of [-1, 1]) k.ball(0.032, W, q * 0.085, 0.67, 0.01, { s: [0.8, 1, 0.5] }).ball(0.017, '#e8a02c', q * 0.032, 0.615, 0.127).ball(0.008, '#0d0c0c', q * 0.034, 0.615, 0.142);
    this.root.add(k.build());
    const limb = (x, y, z, L, w, end) => { const g = new THREE.Group(); g.position.set(x, y, z); const q = new Kit(); q.add(new THREE.CapsuleGeometry(w, L, 3, 7), W, { p: [0, -L / 2, 0] }).ball(w * 1.05, end, 0, -L - 0.03, 0.02, { s: [0.9, 0.8, 1.5], seg: 7, seg2: 5 }); g.add(q.build()); this.root.add(g); return g; };
    this.arms = [-1, 1].map((q) => limb(q * 0.11, 0.45, 0.02, 0.26, 0.032, '#2a2626'));
    this.legs = [-1, 1].map((q) => limb(q * 0.09, 0.13, 0.02, 0.38, 0.05, '#2a2626'));
    this.tail = new THREE.Group();
    this.tail.position.set(0, 0.06, -0.1);
    const t = new Kit(); t.add(new THREE.CapsuleGeometry(0.036, 0.5, 3, 7), W, { p: [0, -0.26, 0] });
    this.tail.add(t.build());
    this.root.add(this.tail);
    this.t = Math.random() * 9;
    this.fly = 0;
    this.wait = 1 + Math.random() * 4;
    this.sit();
  }

  sit() { this.legs.forEach((l) => { l.rotation.x = -1.9; }); this.arms.forEach((l) => { l.rotation.x = -0.7; }); this.tail.rotation.x = 0.35; }
  leap(to) { this.from = this.root.position.clone(); this.to = to.clone(); this.fly = 1e-4; this.D = this.from.distanceTo(to); this.root.rotation.y = Math.atan2(to.x - this.from.x, to.z - this.from.z); }

  update(dt, perches, r = Math.random) {
    this.t += dt;
    if (this.fly) {
      this.fly = Math.min(1, this.fly + (dt * 5.4) / Math.max(2.4, this.D));
      const k = this.fly;
      this.root.position.lerpVectors(this.from, this.to, k);
      this.root.position.y += Math.sin(k * Math.PI) * (0.5 + this.D * 0.16);
      const o = Math.sin(k * Math.PI);
      this.legs.forEach((l, i) => { l.rotation.x = -1.9 + o * (k < 0.5 ? 2.5 : 0.7) + i * 0.1; });
      this.arms.forEach((l) => { l.rotation.x = -0.7 - o * 1.6; });
      this.tail.rotation.x = 0.35 + o * 1;
      if (k >= 1) { this.fly = 0; this.sit(); this.wait = 1.5 + r() * 5; }
      return;
    }
    this.root.children[0].rotation.x = Math.sin(this.t * 1.3) * 0.03;
    if (!perches || (this.wait -= dt) > 0) return;
    const near = perches.filter((p) => { const d = p.distanceTo(this.root.position); return d > 1.4 && d < 6.5; });
    if (near.length) this.leap(near[Math.floor(r() * near.length)]); else this.wait = 3;
  }
}

/** Des roussettes : endormies au plafond, ou en ruban dans le ciel du soir. */
export class Bats {
  constructor(root, n) {
    const g = new THREE.BufferGeometry();
    const P = [];
    const W = [];
    for (const s of [-1, 1]) { P.push(0, 0, 0.12, s * 0.5, 0.04, -0.02, 0, 0, -0.14, s * 0.5, 0.04, -0.02, s * 0.3, 0.02, -0.2, 0, 0, -0.14); W.push(0, 1, 0, 1, 0.6, 0); }
    P.push(-0.05, 0, 0.16, 0.05, 0, 0.16, 0, 0, -0.18); W.push(0, 0, 0);
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('aW', new THREE.Float32BufferAttribute(W, 1));
    this.u = { uT: { value: 0 } };
    this.mat = new THREE.MeshBasicMaterial({ color: '#2a2028', side: THREE.DoubleSide });
    this.mat.onBeforeCompile = (sh) => { sh.uniforms.uT = this.u.uT; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aW; uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y+=aW*sin(uT*17.+float(gl_InstanceID)*2.1)*.3;'); };
    this.m = new THREE.InstancedMesh(g, this.mat, n);
    this.m.frustumCulled = false;
    this.n = n;
    this.seeds = Array.from({ length: n }, () => [Math.random(), Math.random() - 0.5, Math.random() - 0.5, 0.8 + Math.random() * 0.5]);
    root.add(this.m);
    this.k = 0;
    this.m.visible = false;
  }

  /** Une rivière d'ailes qui sort de la grotte et se perd vers l'ouest. */
  update(dt, curve) {
    this.u.uT.value += dt;
    if (!this.m.visible) return;
    this.k += dt * 0.055;
    const M = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const p = new THREE.Vector3();
    const a = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    this.seeds.forEach(([s, y, z, v], i) => {
      const u = this.k * v - s * 0.9;
      const w = u - Math.floor(Math.max(0, u));
      if (u < 0) { M.makeScale(0, 0, 0); this.m.setMatrixAt(i, M); return; }
      const e = Math.min(0.999, w);
      curve.getPoint(e, p); curve.getTangent(e, a);
      const R = 0.5 + e * 13;
      p.x += z * R; p.y += y * R * 0.7 + Math.sin(this.k * 40 + i) * 0.2; p.z += (((i * 7) % 11) / 11 - 0.5) * R;
      q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), a);
      M.compose(p, q, new THREE.Vector3(1, 1, 1).multiplyScalar(0.8 + e));
      this.m.setMatrixAt(i, M);
    });
    void up;
    this.m.instanceMatrix.needsUpdate = true;
  }
}
/** Les dormeuses : de petits manteaux pliés, la tête en bas. */
export function roost(root, list) {
  const k = new Kit();
  k.add(new THREE.CapsuleGeometry(0.055, 0.13, 3, 6), '#3b2c26', { p: [0, -0.14, 0], tint: '#54403a' }).ball(0.045, '#7a5236', 0, -0.28, 0.012, { seg: 7, seg2: 5 });
  for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(0.014, 0.04, 4), '#5a3f30', { p: [s * 0.024, -0.31, 0.01], r: [Math.PI, 0, 0] });
  const m = instances(k.geometry(), MAT.solid, list, { cast: false });
  root.add(m);
  return m;
}

/** Un mot qui revient de la pierre, écrit dans l'air. */
export class EchoWord {
  constructor(root, text, sub, pos, { size = 1, sec = 2.6, color = '#ffe0a6' } = {}) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const x = c.getContext('2d');
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.shadowColor = 'rgba(10,12,16,.85)'; x.shadowBlur = 14;
    x.fillStyle = color; x.font = '600 118px Caveat'; x.fillText(text, 256, 92, 490);
    x.fillStyle = '#fff6e2'; x.font = '700 54px "Alegreya Sans"'; x.fillText(sub, 256, 192, 490);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    this.s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, opacity: 0, fog: false }));
    this.s.position.copy(pos);
    this.size = size;
    this.sec = sec;
    this.t = 0;
    root.add(this.s);
  }

  update(dt) {
    this.t += dt;
    const k = Math.min(1, this.t * 5) * Math.min(1, Math.max(0, (this.sec - this.t) * 1.4));
    this.s.material.opacity = k;
    const q = this.size * (0.8 + 0.2 * Math.min(1, this.t * 4));
    this.s.scale.set(q * 2, q, 1);
    if (this.t < this.sec) return false;
    this.s.removeFromParent(); this.s.material.map.dispose(); this.s.material.dispose();
    return true;
  }
}
