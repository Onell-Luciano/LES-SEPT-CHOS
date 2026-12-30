// La côte Est : mer, palmiers, façades, véhicules et matériel de port.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, MAT, instances, leafCluster, roofGeometry } from './kit.js';
import { fernGeometry } from './plants.js';
import { Human } from './human.js';

const PAINT = ['#e9c46a', '#e8896b', '#7fb7a8', '#f1e3c4', '#8fb6d0', '#d9a7a0', '#c9d6a4', '#f4d9a8', '#b7cfd6', '#e6a15c'];
const TIN = ['#a5533f', '#8d9a9c', '#7a8f8a', '#b0674a', '#9aa5a2'];

/** Panneau peint : le texte est dessiné dans une petite image. */
export function sign(text, { w = 2.4, h = 0.6, bg = '#f4e6c4', fg = '#a63d2a', font = '700 58px "Alegreya Sans"' } = {}) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = Math.round((512 * h) / w);
  const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); }
  x.fillStyle = fg;
  x.font = font;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  const lines = text.split('\n');
  lines.forEach((l, i) => x.fillText(l, 256, (c.height * (i + 0.5)) / lines.length + 3, 490));
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, transparent: !bg }));
}

/** Maison de la côte : enduit coloré, galerie, tôle. Façade vers +z. `fine` reçoit les petits détails, masqués de loin. */
export function coastHouse(k, r, { fine = k, w = 7, d = 7, floors = r() < 0.55 ? 2 : 1, shop = r() < 0.6 } = {}) {
  const h = 3;
  const H = floors * h;
  const wall = r.pick(PAINT);
  const trim = '#f7eedb';
  const wood = r.pick(['#3f7f86', '#8a4632', '#4f6f4c', '#2f5a7d', '#a4552f']);
  k.box(w, H, d, wall, 0, 0.12, 0, { ao: 0.18 }).box(w + 0.12, 0.35, d + 0.12, '#a99c88', 0, 0.12, 0).box(w + 0.1, 0.13, d + 0.1, trim, 0, H + 0.05, 0);
  const n = Math.max(2, Math.round(w / 2.3));
  for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
    const x = -w / 2 + (w / n) * (i + 0.5);
    const y = 0.12 + f * h;
    const z = d / 2;
    if (f === 0 && (shop || i === 0)) { // devanture ou porte
      const q = shop ? 1.7 : 1;
      k.box(q + 0.16, 2.4, 0.08, trim, x, y, z).box(q, 2.28, 0.08, shop ? '#2b2c2c' : wood, x, y, z + 0.03);
      if (shop) for (const s of [-1, 1]) fine.box(0.5, 2.2, 0.06, wood, x + s * (q / 2 + 0.2), y, z + 0.1, { r: [0, s * -0.3, 0] });
      continue;
    }
    k.box(1.06, 1.6, 0.08, trim, x, y + 0.75, z).box(0.86, 1.4, 0.08, '#2c3a40', x, y + 0.85, z + 0.03);
    for (const s of [-1, 1]) fine.box(0.45, 1.42, 0.05, wood, x + s * 0.7, y + 0.84, z + 0.08, { r: [0, s * -0.22, 0] });
  }
  for (const s of [-1, 1]) for (let f = 0; f < floors; f++) for (const z of [-d / 4, d / 4]) k.box(0.08, 1.2, 0.8, '#39484c', s * (w / 2 + 0.01), 1.1 + f * h, z);
  const tin = r.pick(TIN);
  const gz = d / 2 + 0.95; // galerie sur le trottoir
  for (let i = 0; i <= n; i++) k.box(0.13, h - 0.1, 0.13, trim, -w / 2 + 0.08 + ((w - 0.16) / n) * i, 0.12, gz + 0.72);
  if (floors > 1) {
    k.box(w + 0.1, 0.12, 1.9, '#9a7355', 0, h + 0.06, gz);
    for (let i = 0; i <= n; i++) k.box(0.1, h - 0.3, 0.1, trim, -w / 2 + 0.08 + ((w - 0.16) / n) * i, h + 0.18, gz + 0.72);
    fine.box(w, 0.07, 0.08, wood, 0, h + 1.05, gz + 0.72);
    for (let x = -w / 2 + 0.2; x < w / 2; x += 0.34) fine.box(0.05, 0.86, 0.05, wood, x, h + 0.18, gz + 0.72);
  }
  k.box(w + 0.35, 0.07, 2.25, tin, 0, H + 0.02, gz + 0.02, { r: [0.13, 0, 0] });
  const rh = d * 0.32;
  k.add(roofGeometry(w + 0.5, rh, d + 0.5), tin, { p: [0, H + 0.16, 0], ao: 0.2 });
  for (let x = -w / 2; x <= w / 2; x += 0.55) for (const s of [-1, 1]) fine.box(0.05, 0.03, Math.hypot(rh, d / 2 + 0.2), '#6f7674', x, H + 0.17 + rh / 2, s * (d / 4 + 0.05), { r: [s * Math.atan2(rh, d / 2 + 0.2), 0, 0] });
  return H + rh;
}

/** Cocotiers : troncs penchés et couronnes, même pose pour les deux. */
export function palms(root, list, r, { cast = true } = {}) {
  const k = new Kit();
  let x = 0;
  for (let i = 0; i < 7; i++) { const lean = 0.03 + i * 0.022; k.cyl(0.13 - i * 0.008, 0.16 - i * 0.008, 1.12, i % 2 ? '#9b8a72' : '#8d7c65', x + lean * 0.5, i * 1.06, 0, { r: [0, 0, -lean], seg: 7 }); x += lean * 1.06; }
  for (let i = 0; i < 7; i++) k.ball(0.13, i % 3 ? '#7d9a3c' : '#b98a3e', x + Math.cos(i * 0.9) * 0.24, 7.15, Math.sin(i * 0.9) * 0.24, { seg: 5, seg2: 3 });
  root.add(instances(k.geometry(), MAT.solid, list, { cast }));
  const crown = mergeGeometries([
    fernGeometry(r, { n: 9, len: 2.9, width: 0.62, droop: 0.62, segs: 11, dark: '#2c6a35', light: '#9ecb58' }),
    fernGeometry(r, { n: 7, len: 2.5, width: 0.55, droop: 0.1, segs: 9, dark: '#357a3a', light: '#b5d868' }),
  ]).translate(x, 7.35, 0);
  root.add(instances(crown, MAT.leaf, list, { cast }));
}

/** Ravinala, l'arbre du voyageur : un éventail presque plat. */
export function ravinala(root, list) {
  const k = new Kit().cyl(0.14, 0.2, 2.4, '#8d8468', 0, 0, 0, { seg: 8 });
  const L = new Kit();
  for (let i = 0; i < 15; i++) {
    const a = -1.25 + (i / 14) * 2.5;
    const dx = Math.sin(a);
    const dy = Math.cos(a);
    k.add(new THREE.CylinderGeometry(0.025, 0.05, 2, 4), '#a9b86a', { p: [dx, 2.3 + dy, 0], r: [0, 0, -a] });
    const g = new THREE.PlaneGeometry(0.52, 1.9, 2, 5);
    const p = g.attributes.position;
    for (let j = 0; j < p.count; j++) { const v = p.getY(j) / 1.9; p.setZ(j, Math.abs(p.getX(j)) * 0.35 - (v + 0.5) ** 2 * 0.22); p.setX(j, p.getX(j) * (1 - Math.max(0, v) * 0.9)); }
    g.computeVertexNormals();
    L.add(g, '#4d8c3e', { p: [dx * 2.85, 2.3 + dy * 2.85, 0], r: [0, 0, -a], tint: '#8fbf55' });
  }
  root.add(instances(k.geometry(), MAT.solid, list, { cast: true }), instances(L.geometry(), MAT.leaf, list, { cast: true }));
}

/** Grand banian : racines aériennes et couronne immense. */
export function banyan(root, x, z, r) {
  const k = new Kit().at(x, 0, z);
  for (let i = 0; i < 9; i++) { const a = i * 0.7; k.cyl(0.3, 0.62, 4.6, i % 2 ? '#8a7a68' : '#7d6d5c', Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62, { r: [Math.sin(a) * -0.1, 0, Math.cos(a) * 0.1], seg: 8, ao: 0.35 }); }
  const crown = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283;
    const R = 3.4;
    k.cyl(0.16, 0.34, 6.6, '#7d6d5c', Math.cos(a) * 2.2, 2.6, Math.sin(a) * 2.2, { r: [Math.sin(a) * 1.02, 0, -Math.cos(a) * 1.02], seg: 7 });
    for (let j = 0; j < 4; j++) { const q = R + r.range(-1.2, 2.2); const b = a + r.range(-0.3, 0.3); k.cyl(0.035, 0.05 + r() * 0.08, 5.2, '#8d7d6a', Math.cos(b) * q, 0, Math.sin(b) * q, { seg: 5 }); }
    crown.push({ p: [x + Math.cos(a) * 5.2, 6 + r(), z + Math.sin(a) * 5.2], ry: r() * 6, s: r.range(0.9, 1.15) }, { p: [x + Math.cos(a) * 2.7, 7.8 + r(), z + Math.sin(a) * 2.7], ry: r() * 6, s: r.range(0.9, 1.15) });
  }
  root.add(k.build(), instances(leafCluster(r, { count: 120, size: 0.62, rx: 2.6, ry: 1.35, rz: 2.6, dark: '#1f4f2c', light: '#6f9f45' }), MAT.leaf, crown, { cast: true }));
}

const tyre = (k, x, z, r, w = 0.13) => k.cyl(r, r, w, '#22242a', x, r - w / 2, z, { r: [0, 0, Math.PI / 2], seg: 16 }).cyl(r * 0.5, r * 0.5, w + 0.05, '#d5d2c4', x, r - w / 2 - 0.025, z, { r: [0, 0, Math.PI / 2], seg: 10 });

/** Bajaj : trois roues, un toit de toile, ouvert sur les côtés. Avant : +z. */
export function bajaj({ body = '#f0b429', roof = '#23262b', band = '#2f7f86' } = {}) {
  const k = new Kit();
  k.box(1.24, 0.1, 2.05, '#33363a', 0, 0.3, -0.25).box(0.62, 0.1, 0.7, '#33363a', 0, 0.3, 1.0);
  k.box(1.28, 0.52, 0.16, body, 0, 0.36, -1.24, { ao: 0.15 }).box(1.28, 0.1, 0.18, band, 0, 0.62, -1.24);
  for (const s of [-1, 1]) k.box(0.07, 0.42, 1.1, body, s * 0.62, 0.36, -0.75).box(0.075, 0.09, 1.1, band, s * 0.62, 0.62, -0.75).box(0.05, 1.3, 0.05, '#2a2d31', s * 0.6, 0.45, -1.22).box(0.045, 1.38, 0.045, '#2a2d31', s * 0.5, 0.42, 0.93, { r: [-0.22, 0, 0] }).box(0.2, 0.12, 0.62, body, s * 0.62, 0.42, -0.85);
  k.add(new THREE.CylinderGeometry(0.5, 0.62, 0.62, 18, 1, false, -1.7, 3.4), body, { p: [0, 0.66, 0.78], s: [0.98, 1, 0.92], ao: 0.15 }).box(0.92, 0.09, 0.1, band, 0, 0.94, 1.2);
  k.box(1.0, 0.52, 0.02, '#a9c9cf', 0, 1.08, 1.0, { r: [-0.24, 0, 0] });
  k.ball(0.11, '#fff6d8', 0, 0.72, 1.33, { s: [1, 1, 0.5] }).ball(0.12, body, 0, 0.36, 1.27, { s: [1.3, 0.7, 1.6] });
  k.box(1.16, 0.16, 0.5, '#7a3428', 0, 0.5, -0.62).box(1.16, 0.5, 0.12, '#7a3428', 0, 0.62, -0.98, { r: [-0.14, 0, 0] }).box(0.44, 0.16, 0.36, '#7a3428', 0, 0.5, 0.24);
  k.add(new THREE.CylinderGeometry(0.021, 0.021, 0.74, 6), '#33363a', { p: [0, 1.0, 0.74], r: [0, 0, Math.PI / 2] }).cyl(0.025, 0.025, 0.4, '#33363a', 0, 0.62, 0.78);
  // toile du toit
  k.box(1.32, 0.05, 2.4, roof, 0, 1.7, -0.16).box(1.05, 0.05, 2.3, roof, 0, 1.75, -0.16).box(0.6, 0.05, 2.2, roof, 0, 1.79, -0.16).box(1.32, 0.12, 0.04, band, 0, 1.63, 1.04).box(1.32, 0.12, 0.04, band, 0, 1.63, -1.35);
  k.box(0.16, 0.1, 0.03, '#c0392b', -0.5, 0.5, -1.33).box(0.16, 0.1, 0.03, '#c0392b', 0.5, 0.5, -1.33).box(0.46, 0.13, 0.03, '#fbf6e6', 0, 0.44, -1.33);
  tyre(k, 0, 1.15, 0.24); tyre(k, -0.52, -0.82, 0.25); tyre(k, 0.52, -0.82, 0.25);
  return k.build();
}

/** Cyclo-pousse : la banquette devant, le pédaleur derrière (posé à part). */
export function cyclo({ seat = '#b5452c' } = {}) {
  const k = new Kit();
  k.box(0.95, 0.12, 0.5, seat, 0, 0.6, 0.55).box(0.95, 0.55, 0.1, seat, 0, 0.7, 0.28, { r: [-0.15, 0, 0] }).box(0.95, 0.05, 0.4, '#7a5238', 0, 0.3, 0.98);
  for (const s of [-1, 1]) k.box(0.05, 0.25, 0.55, '#2f3a42', s * 0.5, 0.66, 0.52).box(0.03, 1.15, 0.03, '#2f3a42', s * 0.5, 0.7, 0.24);
  k.box(1.1, 0.04, 1.15, '#e6cf94', 0, 1.86, 0.6, { r: [0.06, 0, 0] }).box(0.05, 0.05, 1.3, '#2f3a42', 0, 0.48, -0.35).box(0.22, 0.07, 0.24, '#26262c', 0, 0.86, -0.62).cyl(0.02, 0.02, 0.45, '#2f3a42', 0, 0.45, -0.62).box(0.6, 0.03, 0.03, '#2f3a42', 0, 1.02, -0.12).cyl(0.02, 0.02, 0.5, '#2f3a42', 0, 0.55, -0.12);
  for (const [x, z] of [[-0.55, 0.55], [0.55, 0.55], [0, -1]]) k.add(new THREE.TorusGeometry(0.31, 0.03, 6, 20), '#22242a', { p: [x, 0.33, z], r: [0, Math.PI / 2, 0] }).box(0.03, 0.6, 0.015, '#9aa0a2', x, 0.03, z).box(0.03, 0.015, 0.6, '#9aa0a2', x, 0.325, z);
  return k.build();
}

/** Fige un personnage en une seule forme : des passants pour presque rien. */
export function statue(o, want = 'stand', { x = 0, y = 0, z = 0, ry = 0 } = {}) {
  const h = new Human({ ...o, low: true });
  h.want = want;
  for (let i = 0; i < 8; i++) h.update(0.5);
  h.root.position.set(x, y, z);
  h.root.rotation.y = ry;
  h.root.updateMatrixWorld(true);
  const parts = [];
  h.root.traverse((m) => { if (m.isMesh) { parts.push(m.geometry.applyMatrix4(m.matrixWorld)); if (!Object.values(MAT).includes(m.material)) m.material.dispose(); } });
  const g = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return g;
}

export const LOOKS = [
  { skin: '#7d4e35', hair: 'chignon', top: '#e76f51', bottom: '#264653', dress: true }, { skin: '#6a4029', hair: 'court', top: '#f4f1de', bottom: '#4a5a6a' },
  { skin: '#8a5a3c', hair: 'tresses', top: '#2a9d8f', bottom: '#7a3b52', dress: true }, { skin: '#75472f', hair: 'court', top: '#e9c46a', bottom: '#5b4a3a', shorts: true, hat: '#e6cf94' },
  { skin: '#946245', hair: 'boucles', top: '#81b29a', bottom: '#39435c' }, { skin: '#6f4530', hair: 'long', top: '#f2cc8f', bottom: '#b5452c', dress: true, hat: '#d9c08a' },
];

// ------------------------------------------------------------ mer et bateaux
/** La mer : houle douce, reflets, écume au bord. `edge` : distance signée au rivage. */
export function sea(root, G, { w = 900, d = 900, x = 0, z = 0, y = -0.6, shore = 'vec2(1.,0.)', at = 0, foam = 1 } = {}) {
  const u = G.sky.u;
  const m = new THREE.ShaderMaterial({
    uniforms: { uTop: u.uTop, uMid: u.uMid, uLow: u.uLow, uSunC: u.uSunC, uSun: u.uSun, uTime: u.uTime, uDim: u.uDim, uFog: { value: G.sky.fogColor }, uFar: { value: 400 }, uDeep: { value: new THREE.Color('#12636e') }, uClear: { value: new THREE.Color('#39a99c') } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 p=modelMatrix*vec4(position,1.); vW=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: /* glsl */ `
      varying vec3 vW; uniform vec3 uTop,uMid,uLow,uSunC,uSun,uFog,uDeep,uClear; uniform float uTime,uDim,uFar;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){
        vec3 v=cameraPosition-vW; float d=length(v); v/=d; vec2 p=vW.xz; float t=uTime;
        float e=.55/(1.+d*.02);
        float a=n(p*.55+vec2(t*.7,t*.3))+.5*n(p*1.5-vec2(t*.6,t)), b=n(p*.5-vec2(t*.4,t*.6)+9.)+.5*n(p*1.7+vec2(t,-t*.5));
        vec3 N=normalize(vec3((a-.75)*e,1.,(b-.75)*e)); vec3 R=reflect(-v,N); R.y=abs(R.y);
        float off=dot(p,${shore})-float(${at});
        vec3 sky=mix(uLow,uMid,smoothstep(0.,.25,R.y)); sky=mix(sky,uTop,smoothstep(.15,.8,R.y));
        vec3 c=mix(uClear,uDeep,smoothstep(2.,60.,off));
        c=mix(c*(.55+.45*uMid),sky,.16+.7*pow(1.-max(dot(v,N),0.),3.));
        c+=uSunC*pow(max(dot(R,uSun),0.),180.)*1.3;
        float w=off+sin(p.y*.23+p.x*.23+t*.5)*1.1-1.6*sin(t*.55);
        float f=smoothstep(.9,.0,abs(w-1.)+n(p*2.2+t*.3)*.9)+.7*smoothstep(.75,.0,abs(w-6.-2.*sin(t*.4))+n(p*1.4-t*.3)*.9);
        c=mix(c,vec3(.97,.98,.95),clamp(f,0.,1.)*float(${foam.toFixed(1)}));
        c=mix(c*uDim,uFog*uDim,smoothstep(uFar*.35,uFar,d));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m);
  s.position.set(x, y, z);
  root.add(s);
  return s;
}

/** Coque : section en V, extrudée le long de x. */
function hullGeometry(len, wide, high, bow = 0.22) {
  const n = 16;
  const pos = [];
  const ring = (u) => {
    const s = Math.min(1, Math.sin(Math.min(1, (1 - u) / bow) * Math.PI * 0.5));
    const q = Math.min(1, 0.72 + u / 0.12 * 0.28) * s;
    const x = (u - 0.5) * len;
    const lift = Math.max(0, u - 0.72) * high * 0.9;
    return [[x, 0, 0], [x - 0.02 * len * u, 0, wide * 0.36 * q], [x + u * 0.03 * len, high + lift, wide * 0.5 * q], [x + u * 0.03 * len, high + lift, -wide * 0.5 * q], [x - 0.02 * len * u, 0, -wide * 0.36 * q]];
  };
  for (let i = 0; i < n; i++) {
    const a = ring(i / n);
    const b = ring((i + 1) / n);
    for (let j = 1; j < 5; j++) { const l = j === 4 ? 1 : j + 1; if (j === 2) { pos.push(...a[2], ...b[3], ...b[2], ...a[2], ...a[3], ...b[3]); continue; } if (j === 4) { continue; } pos.push(...a[j], ...b[l], ...a[l], ...a[j], ...b[j], ...b[l]); }
  }
  const a = ring(0);
  pos.push(...a[1], ...a[2], ...a[3], ...a[1], ...a[3], ...a[4]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

const deckMat = (m) => { m.material = MAT.solid.clone(); m.material.side = THREE.DoubleSide; return m; };

/** Le caboteur Soavina. Proue vers +x. */
export function coaster() {
  const k = new Kit();
  k.add(hullGeometry(34, 8, 3.6), '#24566b', { tint: '#2f7189' }).add(hullGeometry(34.1, 8.05, 0.9), '#9c3a2a', { p: [0, -0.02, 0] });
  k.box(29, 0.1, 6.6, '#8a6a4c', -2, 3.35, 0);
  for (const s of [-1, 1]) for (let x = -16; x < 10; x += 1.6) k.box(0.05, 0.75, 0.05, '#f1e9d6', x, 3.6, s * 3.8).box(1.6, 0.05, 0.05, '#f1e9d6', x + 0.8, 4.3, s * 3.8);
  k.box(7, 2.6, 5.6, '#f3ecd9', -11.5, 3.45, 0, { ao: 0.12 }).box(5, 2.3, 4.6, '#f3ecd9', -11.2, 6.05, 0).box(5.8, 0.16, 5.4, '#d98e32', -11.2, 8.35, 0).box(7.4, 0.14, 6, '#d98e32', -11.5, 6, 0);
  for (let i = 0; i < 4; i++) k.box(0.06, 0.8, 0.85, '#29414a', -8.68, 6.9, -1.65 + i * 1.1);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box(0.75, 0.7, 0.05, '#29414a', -13 + i * 1.15, 6.95, s * 2.32).add(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 14), '#29414a', { p: [-14 + i * 1.6, 4.9, s * 2.82], r: [Math.PI / 2, 0, 0] });
  k.cyl(0.5, 0.6, 2.4, '#b5452c', -13, 8.4, 0).cyl(0.52, 0.52, 0.4, '#f3ecd9', -13, 9.6, 0);
  k.cyl(0.12, 0.18, 8.5, '#e8dfca', 1.5, 3.4, 0).cyl(0.06, 0.1, 7.6, '#e8dfca', 4.6, 6.2, 0, { r: [0, 0, -0.95] });
  k.box(8, 0.8, 4, '#6f7f78', 4, 3.45, 0, { ao: 0.2 });
  for (const [x, z, c] of [[-4.5, -1.6, '#c79a62'], [-4.6, 0.2, '#b5452c'], [-4.4, 1.8, '#c79a62'], [-3, 1.2, '#2f7f86'], [-3.1, -1, '#c79a62']]) k.box(1.1, 0.9, 1.1, c, x, 3.45, z, { ao: 0.25 });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.add(new THREE.TorusGeometry(0.42, 0.16, 6, 14), '#26262c', { p: [-12 + i * 5, 2.2, s * 4.05] });
  const g = new THREE.Group();
  g.add(deckMat(k.build()));
  for (const s of [-1, 1]) { const n = sign('SOAVINA', { w: 5, h: 1, bg: null, fg: '#f7efd9', font: '700 100px "Alegreya Sans"' }); n.position.set(6.2, 2.7, s * 3.86); n.rotation.set(s * 0.12, s > 0 ? 0 : Math.PI, 0); g.add(n); }
  return g;
}

/** Cargo vu de loin, avec ses boîtes. */
export function cargo(r, hull = '#7d2f2a') {
  const k = new Kit();
  k.add(hullGeometry(120, 20, 11), hull).add(hullGeometry(120.2, 20.1, 2), '#3a3f42', { p: [0, -0.02, 0] }).box(10, 20, 16, '#ece5d3', -46, 10, 0).box(11, 1, 19, '#ece5d3', -46, 28, 0).cyl(2, 2.3, 7, '#d98e32', -53, 24, 0);
  for (let i = 0; i < 11; i++) for (let j = 0; j < 5; j++) { const n = 1 + Math.floor(r() * 4); for (let q = 0; q < n; q++) k.box(6.4, 2.5, 3.2, r.pick(BOX), -36 + i * 7, 11 + q * 2.6, -6.6 + j * 3.3); }
  return deckMat(k.build(MAT.solid, { cast: false, receive: false }));
}

/** Pirogue de pêche. */
export function pirogue(color = '#2f7f86') {
  const k = new Kit();
  const g = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  k.add(g, color, { s: [2.7, 0.55, 0.45], p: [0, 0.55, 0], tint: '#f1e3c4' }).add(new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#6b4a35', { s: [2.55, 0.46, 0.38], p: [0, 0.56, 0] });
  for (const x of [-1.1, 0, 1.1]) k.box(0.2, 0.05, 0.8, '#8a6a4c', x, 0.48, 0);
  return deckMat(k.build());
}

const BOX = ['#b5452c', '#2f6f8f', '#d98e32', '#4f7d55', '#8a8f8d', '#7a3b52', '#e0c05a'];
export function container(k, r, x, y, z, ry = 0, color = r.pick(BOX)) {
  k.at(x, y, z, ry);
  k.box(2.44, 2.55, 6.06, color, 0, 0, 0, { ao: 0.12 });
  for (const s of [-1, 1]) for (let i = 0; i < 15; i++) k.box(0.05, 2.25, 0.17, color, s * 1.23, 0.15, -2.8 + i * 0.4, { ao: 0.3 });
  for (const s of [-1, 1]) for (const f of [-1, 1]) k.box(0.13, 2.58, 0.13, '#5d5f5c', s * 1.19, 0, f * 2.98);
  for (const u of [-0.85, -0.35, 0.35, 0.85]) k.cyl(0.025, 0.025, 2.2, '#c9ccca', u, 0.18, 3.07, { seg: 5 });
  k.box(0.04, 2.4, 0.03, '#3a3d3c', 0, 0.08, 3.04);
  k.at();
}

/** Caisse de bois, étiquette comprise. */
export function crate(k, x, y, z, s = 0.8, ry = 0, color = '#b98a56', label = '#f4ecd8') {
  k.at(x, y, z, ry);
  k.box(s, s * 0.86, s, color, 0, 0, 0, { ao: 0.25 });
  for (const q of [-1, 1]) for (const f of [-1, 1]) k.box(s * 0.1, s * 0.88, s * 0.05, '#8d6238', q * s * 0.44, 0, f * s * 0.5).box(s * 0.05, s * 0.88, s * 0.1, '#8d6238', q * s * 0.5, 0, f * s * 0.44);
  for (const f of [-1, 1]) k.box(s * 1.02, s * 0.1, s * 0.05, '#8d6238', 0, s * 0.02, f * s * 0.5).box(s * 1.02, s * 0.1, s * 0.05, '#8d6238', 0, s * 0.75, f * s * 0.5);
  if (label) k.box(s * 0.36, s * 0.24, 0.02, label, 0, s * 0.35, s * 0.52);
  k.at();
}

/** Grue de quai : portique fixe et flèche tournante. */
export function crane() {
  const base = new Kit();
  const c = '#d98e32';
  for (const x of [-2.4, 2.4]) for (const z of [-2, 2]) base.box(0.4, 7, 0.4, c, x, 0, z, { r: [z * 0.02, 0, -x * 0.02] }).box(0.8, 0.5, 1.2, '#3a3f42', x * 1.03, 0, z);
  base.box(5.4, 0.5, 4.6, c, 0, 6.8, 0).cyl(1.1, 1.3, 1.2, '#3a3f42', 0, 7.2, 0);
  const head = new Kit();
  head.box(3, 2.4, 2.6, '#f3ecd9', -0.6, 0, 0, { ao: 0.15 }).box(1.2, 1.1, 0.06, '#2c4048', 0.2, 0.9, 1.31).box(0.06, 1.1, 1.8, '#2c4048', 0.92, 0.9, 0).box(1.6, 1.6, 2.4, '#8a4632', -2.6, 0.1, 0);
  const L = 17;
  const a = 0.62;
  for (const s of [-0.6, 0.6]) for (const q of [0, 0.75]) head.add(new THREE.CylinderGeometry(0.07, 0.09, L, 6), c, { p: [0.9 + Math.cos(a) * L / 2, 1.2 + Math.sin(a) * L / 2 + q, s * (1 - q * 0.2)], r: [0, 0, a - Math.PI / 2] });
  for (let i = 0; i < 14; i++) { const u = (i + 0.5) / 14 * L; head.box(0.05, 0.8, 0.05, c, 0.9 + Math.cos(a) * u, 1.15 + Math.sin(a) * u, 0.55, { r: [0, 0, i % 2 ? 0.6 : -0.6] }).box(0.05, 0.05, 1.1, c, 0.9 + Math.cos(a) * u, 1.2 + Math.sin(a) * u, 0); }
  const g = new THREE.Group();
  const h = new THREE.Group();
  h.position.y = 8.4;
  h.add(head.build());
  const tip = new THREE.Group();
  tip.position.set(0.9 + Math.cos(a) * L, 1.4 + Math.sin(a) * L, 0);
  const cable = new Kit().cyl(0.03, 0.03, 1, '#26262c', 0, -1, 0, { seg: 4 }).build();
  const load = new Kit();
  load.box(0.5, 0.5, 0.35, '#3a3f42', 0, -0.1, 0);
  for (const x of [-1, 1]) load.add(new THREE.CylinderGeometry(0.02, 0.02, 1.7, 4), '#26262c', { p: [x * 0.55, -0.75, 0], r: [0, 0, x * 0.72] });
  crate(load, 0, -2.4, 0, 1.3, 0, '#b98a56');
  const loadM = load.build();
  tip.add(cable, loadM);
  h.add(tip);
  g.add(base.build(), h);
  return { group: g, head: h, set: (len) => { cable.scale.y = len; loadM.position.y = -len; } };
}

/** Quelques sternes qui planent. */
export function terns(root, n, r, { x = 0, z = 0, y = 14, R = 22 } = {}) {
  const wing = (s) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.12, s * 0.75, 0.05, -0.02, 0, 0, -0.12, s * 0.35, 0.03, 0.09, s * 0.75, 0.05, -0.02, 0, 0, 0.12], 3)); g.computeVertexNormals(); return g; };
  const mat = new THREE.MeshStandardMaterial({ color: '#f7f7f2', side: THREE.DoubleSide, emissive: '#777a7a' });
  const birds = Array.from({ length: n }, () => {
    const g = new THREE.Group();
    const w = [-1, 1].map((s) => { const m = new THREE.Mesh(wing(s), mat); g.add(m); return m; });
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.6, 5).rotateX(Math.PI / 2), mat);
    g.add(b);
    root.add(g);
    return { g, w, a: r() * 6.3, R: R * r.range(0.4, 1), y: y * r.range(0.6, 1.2), v: r.range(0.14, 0.28), p: r() * 6 };
  });
  return { birds, update(t) { for (const b of birds) { const a = b.a + t * b.v; b.g.position.set(x + Math.cos(a) * b.R, b.y + Math.sin(t * 0.5 + b.p) * 1.4, z + Math.sin(a) * b.R); b.g.rotation.y = -a; const f = Math.sin(t * 5 + b.p) * (Math.sin(t * 0.6 + b.p) > 0 ? 0.5 : 0.08) + 0.12; b.w[0].rotation.z = -f; b.w[1].rotation.z = f; } } };
}

/** Pluie autour de la caméra et ronds dans l'eau. */
export function rainfall(root, r, N = 900) {
  const g = new THREE.BufferGeometry();
  const a = new Float32Array(N * 6);
  for (let i = 0; i < N; i++) { const x = r.range(-13, 13); const z = r.range(-13, 13); const y = r() * 12; a.set([x, y, z, x + 0.05, y + 0.55, z], i * 6); }
  g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#dcebf0', transparent: true, opacity: 0, depthWrite: false }));
  m.frustumCulled = false;
  const M = 70;
  const ringM = new THREE.MeshBasicMaterial({ color: '#e8f4f6', transparent: true, opacity: 0, depthWrite: false });
  const rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.8, 1, 12).rotateX(-Math.PI / 2), ringM, M);
  rings.frustumCulled = false;
  const life = Array.from({ length: M }, () => ({ t: r(), x: 0, z: 0 }));
  const mat = new THREE.Matrix4();
  root.add(m, rings);
  return (dt, k, cam, focus) => {
    m.visible = rings.visible = k > 0.02;
    if (!m.visible) return;
    m.material.opacity = k * 0.5;
    ringM.opacity = k * 0.5;
    m.position.set(cam.x, cam.y - 6, cam.z);
    for (let i = 0; i < N; i++) { let y = a[i * 6 + 1] - dt * 17; if (y < 0) y += 12; a[i * 6 + 1] = y; a[i * 6 + 4] = y + 0.55; }
    g.attributes.position.needsUpdate = true;
    life.forEach((q, i) => { q.t += dt * 2.4; if (q.t > 1) { q.t = 0; q.x = focus.x + r.range(-9, 9); q.z = focus.z + r.range(-9, 9); } const s = 0.02 + q.t * 0.24; mat.makeScale(s, 1, s).setPosition(q.x, 0.03, q.z); rings.setMatrixAt(i, mat); });
    rings.instanceMatrix.needsUpdate = true;
  };
}

/** Chaussée : sèche, puis mouillée jusqu'à devenir un miroir (le reflet est un vrai décor retourné dessous). */
export function wetRoad(color = '#77736c') {
  const u = { uWet: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ color, transparent: true });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; uniform float uWet;
      float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
      float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`)
      .replace('#include <color_fragment>', `
        float big=n2(vW.xz*.28)*.65+n2(vW.xz*.9+4.)*.35; float grain=n2(vW.xz*9.)*.5+n2(vW.xz*23.)*.5;
        float pud=smoothstep(.62-.3*uWet,.7-.25*uWet,big);
        float fr=pow(1.-clamp(normalize(cameraPosition-vW).y,0.,1.),2.);
        diffuseColor.rgb*=.9+.2*grain-.1*smoothstep(.55,.7,big);
        diffuseColor.rgb*=1.-.5*uWet;
        diffuseColor.a=1.-uWet*mix(.2+.55*fr,.55+.42*fr,pud);`);
  };
  return { material: m, u };
}
