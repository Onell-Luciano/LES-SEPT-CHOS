// La matière : un seul matériau physique, qui lit sur chaque sommet s'il est bois, tôle, peau ou pierre.
import * as THREE from 'three';

/** Ce que le monde impose à toutes les matières : le vent, la pluie, le passage de Nell. */
export const wind = { uTime: { value: 0 }, uWind: { value: 0.35 } };
export const weather = { uWet: { value: 0 } };
export const feet = { uFeet: { value: new THREE.Vector3(0, -99, 0) } };
Object.defineProperty(feet, 'away', { value: new THREE.Vector3(0, -99, 0) });

/**
 * Matières : [poli 0..1, métal 0..1, relief 0..1, taille du grain par mètre, étirement dans la longueur].
 * Le poli vaut 1 - rugosité ; le relief règle à la fois la nuance et la bosse.
 */
export const MATTER = {
  plain: [0.12, 0, 0.25, 3, 1],
  wood: [0.3, 0, 0.5, 26, 14],
  raw: [0.1, 0, 0.75, 20, 10], // bois brut, planches grises
  varnish: [0.62, 0, 0.35, 26, 14],
  bark: [0.06, 0, 1, 9, 3.2],
  plaster: [0.08, 0, 0.42, 2.2, 1],
  paint: [0.42, 0, 0.2, 4, 1], // bois ou tôle peinte
  brick: [0.06, 0, 0.7, 9, 1],
  tile: [0.22, 0, 0.55, 7, 1], // tuile, terre cuite
  tin: [0.52, 0.55, 0.45, 2.4, 3], // tôle ondulée, déjà piquée
  metal: [0.68, 0.85, 0.18, 8, 1],
  chrome: [0.88, 1, 0.04, 8, 1],
  rust: [0.12, 0.25, 0.8, 7, 1],
  carpaint: [0.8, 0.1, 0.05, 2, 1],
  glass: [0.94, 0.1, 0, 1, 1],
  ceramic: [0.78, 0, 0.08, 5, 1],
  plastic: [0.52, 0, 0.08, 6, 1],
  rubber: [0.16, 0, 0.3, 12, 1],
  cloth: [0.05, 0, 0.32, 42, 1],
  wool: [0.02, 0, 0.6, 30, 1],
  leather: [0.38, 0, 0.35, 22, 1],
  skin: [0.42, 0, 0.1, 16, 1],
  hair: [0.4, 0, 0.55, 34, 5],
  fur: [0.1, 0, 0.7, 30, 3],
  straw: [0.16, 0, 0.8, 30, 9], // chaume, raphia, nattes
  leaf: [0.44, 0, 0.3, 7, 1],
  earth: [0.04, 0, 0.75, 1.7, 1],
  sand: [0.08, 0, 0.35, 2.6, 1],
  rock: [0.12, 0, 1, 2.1, 1],
  coral: [0.2, 0, 0.8, 9, 1],
  wet: [0.8, 0, 0.3, 2, 1],
  food: [0.4, 0, 0.35, 18, 1],
};

/** Bruit répétable à trois dimensions, 32³ : 128 Ko calculés au démarrage, aucune image à charger. */
export const noiseTex = (() => {
  const N = 32;
  const data = new Uint8Array(N * N * N * 4);
  let s = 77;
  const rand = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const layer = (cells) => { const g = Float32Array.from({ length: cells ** 3 }, rand); return (x, y, z) => {
    const f = [x, y, z].map((v) => (v / N) * cells);
    const i = f.map(Math.floor);
    const u = f.map((v, k) => { const t = v - i[k]; return t * t * (3 - 2 * t); });
    const at = (a, b, c) => g[((i[0] + a) % cells) + ((i[1] + b) % cells) * cells + ((i[2] + c) % cells) * cells * cells];
    const m = (a, b, k) => a + (b - a) * k;
    return m(m(m(at(0, 0, 0), at(1, 0, 0), u[0]), m(at(0, 1, 0), at(1, 1, 0), u[0]), u[1]), m(m(at(0, 0, 1), at(1, 0, 1), u[0]), m(at(0, 1, 1), at(1, 1, 1), u[0]), u[1]), u[2]);
  }; };
  const [a, b, c] = [layer(8), layer(16), layer(4)];
  for (let z = 0, o = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, o += 4) {
    const v = [a(x, y, z), b(x, y, z), c(x, y, z)];
    data[o] = v[0] * 255; data[o + 1] = v[1] * 255; data[o + 2] = v[2] * 255; data[o + 3] = (v[0] * 0.55 + v[1] * 0.45) * 255;
  }
  const t = new THREE.Data3DTexture(data, N, N, N);
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
})();
const uNoise = { value: noiseTex };
/** Machines modestes : une seule lecture de grain, sans bosse. À changer avant de compiler les matières. */
export const lite = { on: false };

/** Le vent : une rafale traverse le paysage, chaque plante lui répond à sa façon. Renvoie un décalage dans le monde. */
export const BLOW = /* glsl */ `
  uniform float uTime,uWind; uniform vec3 uFeet;
  vec3 blow(vec3 w, vec3 root, vec3 local){
    float up=clamp((w.y-root.y)*.16,0.,1.2);
    float ph=fract(sin(dot(root.xz,vec2(12.98,78.23)))*437.5)*6.28;
    float gust=.45+.55*sin(dot(w.xz,vec2(.085,.052))-uTime*.75)*sin(dot(w.xz,vec2(-.031,.047))+uTime*.21+1.);
    float f=1.25+.5*sin(ph*3.);
    vec2 bend=vec2(.75+.5*sin(uTime*f+ph+w.x*.2), .35*cos(uTime*f*.83+ph*1.7+w.z*.24))*gust;
    float fl=sin(uTime*(4.3+f)+dot(local,vec3(5.1,3.7,4.3))+ph)*(.35+.65*gust);
    vec3 o=vec3(bend.x,-.12*abs(bend.x),bend.y)*up*up*uWind*.62;
    o+=vec3(fl*.5,fl*.35,-fl*.4)*uWind*.075*min(1.,up*5.);
    vec2 away=w.xz-uFeet.xz; float d=length(away);
    float push=smoothstep(.75,.15,d)*smoothstep(1.3,.1,abs(w.y-uFeet.y-.3))*smoothstep(.02,.25,w.y-root.y);
    o.xz+=away/max(d,.05)*push*.32; o.y-=push*.12;
    return o;
  }`;
const BLOWN = /* glsl */ `
  vec4 wPos=vec4(transformed,1.); vec4 wRoot=vec4(0.,0.,0.,1.);
  #ifdef USE_INSTANCING
    wPos=instanceMatrix*wPos; wRoot=instanceMatrix*wRoot;
  #endif
  wPos=modelMatrix*wPos; wRoot=modelMatrix*wRoot;
  wPos.xyz+=blow(wPos.xyz,wRoot.xyz,position);
  vec4 mvPosition=viewMatrix*wPos; gl_Position=projectionMatrix*mvPosition;`;

const THROUGH = `// la lumière contourne la feuille, puis la traverse
    float through=pow(saturate(dot(-geometryViewDir,directLight.direction)),3.)*.6+.3*saturate(-dot(geometryNormal,directLight.direction));
    reflectedLight.directDiffuse+=(through*vec3(1.05,1.12,.45)+.12*(1.-dotNL))*uThrough*directLight.color*material.diffuseColor*RECIPROCAL_PI;`;
const DIRECT = THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', `vec3 irradiance=dotNL*directLight.color;\n${THROUGH}`);
// version légère : diffus, et un reflet de Blinn à la place du modèle complet
const cheap = (more) => THREE.ShaderChunk.lights_physical_pars_fragment.replace(/void RE_Direct_Physical\([\s\S]*?\n}\n/, `
  void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
    float dotNL=saturate(dot(geometryNormal,directLight.direction)); vec3 irradiance=dotNL*directLight.color;
    float k=max(material.roughness,.07); k*=k; float p=2./(k*k)-2.; float h=saturate(dot(geometryNormal,normalize(directLight.direction+geometryViewDir)));
    reflectedLight.directSpecular+=irradiance*material.specularColorBlended*min(pow(h,p)*(p+8.)*.04,12.);
    reflectedLight.directDiffuse+=irradiance*material.diffuseContribution*RECIPROCAL_PI;
    ${more}
  }
`).replace(/void RE_IndirectDiffuse_Physical\([\s\S]*?\n}\n/, `
  void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
    reflectedLight.indirectDiffuse+=irradiance*material.diffuseContribution*RECIPROCAL_PI;
    #if NUM_HEMI_LIGHTS > 0
      float up=(vec4(reflect(-geometryViewDir,geometryNormal),0.)*viewMatrix).y, g=1.-material.roughness, f=pow(1.-saturate(dot(geometryNormal,geometryViewDir)),4.); // le ciel, deviné
      reflectedLight.indirectSpecular+=mix(hemisphereLights[0].groundColor,hemisphereLights[0].skyColor,smoothstep(-.25,.35,up))*(material.specularColorBlended+f*.5)*g*g*.42;
    #endif
  }
`);
const LITE = cheap('');
const LITE_LEAF = cheap(THROUGH);

/**
 * Matériau du jeu. `craft` :
 *   leaf    plie au vent et laisse passer la lumière
 *   through part de lumière qui traverse (feuilles, voiles, toiles)
 *   wetness reçoit la pluie (vrai par défaut)
 *   head, vert, frag, light : GLSL ajouté (déclarations ; après la position ; après la couleur ; juste avant la sortie)
 *     dans vert : transformed ; dans frag : diffuseColor, vW (monde), vGrain, vSurf (poli, métal, relief), tone ;
 *     frag peut aussi changer `gloss` (poli), `metal` et `bump`.
 *   uniforms : uniformes partagés
 */
export class Surface extends THREE.MeshStandardMaterial {
  constructor({ leaf = false, through = leaf ? 1 : 0, wetness = !leaf, head = '', vert = '', frag = '', light = '', uniforms = {}, ...params } = {}) {
    super({ vertexColors: true, roughness: 0.94, metalness: 0, ...params });
    this.craft = { leaf, through, wetness, head, vert, frag, light };
    this.shared = uniforms;
    this.defaultAttributeValues = { aSurf: [0, 0, 0, 1], aGrain: [0, 0, 0], color: [1, 1, 1] };
    this.onBeforeCompile = (sh) => craft(this, sh);
    this.customProgramCacheKey = () => `${this.onBeforeCompile}${JSON.stringify(this.craft)}${lite.on}`;
  }

  copy(src) {
    super.copy(src);
    if (src.craft) { this.craft = { ...src.craft }; this.shared = src.shared; }
    return this;
  }
}

function craft(mat, sh) {
  const { leaf, through, wetness, head, vert, frag, light } = mat.craft;
  Object.assign(sh.uniforms, wind, weather, feet, { uNoise, uThrough: { value: through } }, mat.shared);
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', `#include <common>
      attribute vec4 aSurf; attribute vec3 aGrain;
      varying vec4 vSurf; varying vec3 vGrain; varying vec3 vW;
      ${leaf ? BLOW : 'uniform float uTime;'}
      ${head}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vSurf=aSurf; vGrain=aSurf.w>.5?position*1.6:aGrain;
      #ifdef USE_INSTANCING
        vGrain+=fract(instanceMatrix[3].xyz*vec3(.37,.11,.53))*8.;
      #endif
      ${vert}`)
    .replace('#include <fog_vertex>', `#include <fog_vertex>
      ${leaf ? 'vW=wPos.xyz;' : `{ vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        q=instanceMatrix*q;
      #endif
      vW=(modelMatrix*q).xyz; }`}`);
  if (leaf) {
    sh.vertexShader = sh.vertexShader
      .replace('#include <project_vertex>', BLOWN)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(normal);') // le feuillage garde la lumière du ciel des deux côtés
      .replace('#include <worldpos_vertex>', '#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0\nvec4 worldPosition=wPos;\n#endif');
  }
  let f = sh.fragmentShader
    .replace('#include <common>', `#include <common>
      precision highp sampler3D; uniform sampler3D uNoise; uniform float uThrough,uWet;
      varying vec4 vSurf; varying vec3 vGrain; varying vec3 vW;
      float gloss,metal,bump,tone;
      ${head}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      ${lite.on ? 'tone=(texture(uNoise,vGrain*.19).a-.5)*1.7;' : '{ vec4 g1=texture(uNoise,vGrain*.125), g2=texture(uNoise,vGrain*.41+.37); tone=(g1.a*.6+g2.a*.4-.5)*2.; }'}
      bump=vSurf.w>.5?.3:vSurf.z; gloss=vSurf.w>.5?.06:vSurf.x; metal=vSurf.w>.5?0.:vSurf.y;
      ${frag}
      diffuseColor.rgb*=1.+tone*bump*vec3(.44,.4,.34);`)
    .replace('#include <roughnessmap_fragment>', `float roughnessFactor=clamp(roughness*(1.-gloss)+tone*.16*bump,.05,1.);`)
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=max(metalness,metal);')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      ${lite.on ? '' : `{ float hgt=tone*bump*.016; vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition); vec3 r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1);
        vec3 gr=sign(det)*(dFdx(hgt)*r1+dFdy(hgt)*r2); normal=normalize(abs(det)*normal-gr*smoothstep(38.,4.,vViewPosition.z)); }`}
      ${wetness ? `if(uWet>.002){ float upw=smoothstep(.1,.85,(vec4(normal,0.)*viewMatrix).y); float pool=smoothstep(.42,.7,texture(uNoise,vW*.034).b+.25*upw*uWet);
        float k=uWet*(.35+.65*upw); diffuseColor.rgb*=1.-k*(.34+.16*pool); roughnessFactor=mix(roughnessFactor,mix(.42,.07,pool*upw),k); normal=normalize(mix(normal,normalize(vNormal),k*pool*upw)); }` : ''}`)
    .replace('#include <opaque_fragment>', `${light}\n#include <opaque_fragment>`);
  if (leaf) f = f.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;');
  if (through || lite.on) f = f.replace('#include <lights_physical_pars_fragment>', lite.on ? (through ? LITE_LEAF : LITE) : DIRECT);
  sh.fragmentShader = f;
}

/** Ombre portée des feuillages : elle bouge avec eux. */
export const leafDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
leafDepth.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, wind, feet);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${BLOW}`).replace('#include <project_vertex>', BLOWN);
};
