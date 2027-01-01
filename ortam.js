// Ortamlar: camiler ve evler ışık haritalı (Blender Cycles ile pişirilmiş) GLB; doğa sahneleri çalışma anında üretilir.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { doga } from './doga.js';
import { modelYukle } from './model.js';
import { sadirvan } from './sadirvan.js';

export const ORTAMLAR = {
  cami1: { tur: 'cami', glb: 'cami1', ad: { tr: 'Süleymaniye esinli cami', en: 'Süleymaniye-inspired mosque' }, alt: { tr: '53 metrelik kubbe, porfir sütunlar', en: '53-metre dome, porphyry columns' }, ses: 'cami', v: 1, gez: [-24, 24, -10.6, 36] },
  cami2: { tur: 'cami', glb: 'cami2', ad: { tr: 'Sultanahmet esinli cami', en: 'Blue Mosque-inspired mosque' }, alt: { tr: 'Mavi çiniler, dört yarım kubbe', en: 'Blue tiles, four semi-domes' }, ses: 'cami', v: 2, gez: [-21, 21, -9.2, 33] },
  salon: { tur: 'ev', glb: 'ev1', ad: { tr: 'Modern ev, salon', en: 'Modern home, living room' }, alt: { tr: 'Geniş pencere, meşe parke', en: 'Wide window, oak floor' }, ses: 'ev', kay: [0, 0, 0], gez: [-3.6, 2.2, -2.6, 2], kam: [-3.75, 2.45, -3.0, 3.4] },
  kose: { tur: 'ev', glb: 'ev1', ad: { tr: 'Modern ev, ibadet köşesi', en: 'Modern home, prayer corner' }, alt: { tr: 'Nişli küçük bir köşe', en: 'A small corner with a niche' }, ses: 'ev', kay: [-4.42, 0, .75], gez: [-1.4, 1.3, -2, 4.6], kam: [-1.6, 1.6, -2.3, 5.3] },
  cocuk: { tur: 'ev', glb: 'ev3', cocuk: 1, ad: { tr: 'Renkli çocuk odası', en: 'Colourful children’s room' }, alt: { tr: 'Bulutlar, yıldızlar ve gökkuşağı halı', en: 'Clouds, stars and a rainbow carpet' }, ses: 'ev', kay: [0, 0, .15], gez: [-1.9, 1.7, -2.3, 2.1], kam: [-2.75, 2.4, -2.65, 3.3] },
  konak: { tur: 'ev', glb: 'ev2', ad: { tr: 'Geleneksel Türk evi', en: 'Traditional Turkish house' }, alt: { tr: 'Sedir, kafesli pencere, ahşap tavan', en: 'Divan, lattice windows, wooden ceiling' }, ses: 'ev', kay: [-.3, 0, .2], gez: [-2, 2.2, -1.55, 2.3], kam: [-3.2, 2.6, -2.05, 3.5] },
  sadirvan: { tur: 'doga', gizli: 1, ad: { tr: 'Cami avlusu, şadırvan', en: 'Mosque courtyard, ablution fountain' }, alt: { tr: '', en: '' }, ses: 'avlu', gez: [-3, 3, -.5, 3] },
  orman: { tur: 'doga', ad: { tr: 'Orman', en: 'Forest' }, alt: { tr: 'Ağaçların arasında bir açıklık', en: 'A clearing among the trees' }, ses: 'orman', gez: [-16, 16, -16, 16] },
  nehir: { tur: 'doga', ad: { tr: 'Nehir kenarı', en: 'Riverside' }, alt: { tr: 'Akan su, çakıllı kıyı', en: 'Running water, pebble bank' }, ses: 'nehir', gez: [-14, 4.2, -16, 16] },
  cayir: { tur: 'doga', ad: { tr: 'Çimenlik', en: 'Meadow' }, alt: { tr: 'Açık gök, rüzgârda otlar', en: 'Open sky, grass in the wind' }, ses: 'cayir', gez: [-18, 18, -18, 18] },
  dag: { tur: 'doga', ad: { tr: 'Dağ manzarası', en: 'Mountain view' }, alt: { tr: 'Karlı doruklara bakan yamaç', en: 'A slope facing snowy peaks' }, ses: 'dag', gez: [-14, 14, -14, 14] },
};
export const SAATLER = { sabah: 6.1, kusluk: 9.5, ogle: 13, ikindi: 16.3, aksam: 18.15, yatsi: 21.5 };

const kok = new URL('assets/', document.baseURI).href;
const tl = new THREE.TextureLoader(), tc = {};
export let ANI = 8; export const aniAyar = v => { ANI = v; };
export function doku(n, tekrar = 0, renk = true) {
  const k = n + '|' + tekrar + '|' + renk; if (tc[k]) return tc[k];
  const t = tl.load(kok + 'tex/' + n + '.webp', () => { t._ok = 1; }); t.colorSpace = renk ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANI;
  if (tekrar) Array.isArray(tekrar) ? t.repeat.set(...tekrar) : t.repeat.set(tekrar, tekrar); return tc[k] = t;
}
export const dokularHazir = async () => { const s = performance.now(); while (Object.values(tc).some(t => !t._ok) && performance.now() - s < 15000) await new Promise(r => setTimeout(r, 40)); };
const nr = (n, t, k = 1) => ({ normalMap: doku(n, t, false), normalScale: new THREE.Vector2(k, k) });
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANI; return t; };

export const G = { uGun: { value: new THREE.Color(1, 1, 1) }, uLamba: { value: new THREE.Color(1, .7, .4) }, uZaman: { value: 0 } }; // ortak ışık

// yansıma: aynalanmış görüntü + prosedürel pürüz; malzemenin kendi PBR yansıma hesabına girer
export const YU = { uYa: { value: null }, uYk: { value: 0 }, uYM: { value: new THREE.Matrix4() } };
export const RIM = { uRimC: { value: new THREE.Color(0, 0, 0) }, uRimD: { value: new THREE.Vector3(0, 1, 0) } }; // karakter kenar ışığı
const YF = `uniform sampler2D uYa; uniform float uYk; uniform mat4 uYM;
float yh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float yn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(yh(i),yh(i+vec2(1,0)),f.x),mix(yh(i+vec2(0,1)),yh(i+vec2(1,1)),f.x),f.y);}`;
const yansiKod = (dal) => `
  #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
   if(uYk>.5){ vec3 yw=(inverse(viewMatrix)*vec4(-vViewPosition,1.)).xyz, yN=inverseTransformDirection(geometryNormal,viewMatrix); vec4 yq=uYM*vec4(yw,1.); float lek=yn(yw.xz*2.3)*.6+yn(yw.xz*9.)*.4; vec2 yu=yq.xy/yq.w+yN.xz*vec2(-1.,1.)*${dal}; float ic=step(0.,yq.w)*smoothstep(0.,.03,yu.x)*smoothstep(1.,.97,yu.x)*smoothstep(0.,.03,yu.y)*smoothstep(1.,.97,yu.y); vec3 yr=min(textureLod(uYa,yu,clamp(material.roughness*7.*(.65+.7*lek),0.,6.)).rgb,vec3(6.)); radiance=mix(radiance,yr,ic); }
  #endif`;
export function yansit(m, dal = '.04') { m.userData._yan = dal; const e = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { e?.call(m, s, r); Object.assign(s.uniforms, YU); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + YF).replace(s.fragmentShader.includes('#include <lights_fragment_maps>') ? '#include <lights_fragment_maps>' : '/*YANSI*/', x => x + yansiKod(dal)); }; const k = m.customProgramCacheKey.bind(m), a = m.onBeforeCompile; m.customProgramCacheKey = () => k() + 'yan' + dal; return m; }

function malz(ad, v) { // malzeme sözlüğü; uv'ler metre ölçekli
  const S = (o) => new THREE.MeshStandardMaterial({ metalness: 0, roughness: .8, ...o });
  const kemerT = () => { const t = cv(256, 64, (g, w, h) => { const [a, b] = v === 1 ? ['#9c4f3f', '#d9ceb6'] : ['#3d5f94', '#ded8c8']; g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; g.fillRect(w / 2, 0, w / 2, h); g.fillStyle = 'rgba(50,40,30,.5)'; g.fillRect(0, 0, 2, h); g.fillRect(w / 2, 0, 2, h); }); t.repeat.set(1 / 1.5, 1); return t; };
  const D = {
    hali: () => S({ color: v === 1 ? '#b0a49a' : '#c2b6b4', map: doku('hali' + v, [1 / 1.4, 1 / 1.28]), roughness: 1, ...nr('hav_n', 3, .9), _k: 1 }),
    kubbe: () => S({ map: doku('kubbe' + v), ...nr('siva_n', 14, .35), roughness: .85 }), kalem: () => S({ map: doku('kalem' + v, 1 / 2.8), roughness: .88, ...nr('siva_n', .4, .4) }),
    tas: () => S({ map: doku('tas', 1 / 4), ...nr('tas_n', 1 / 4, .8), roughness: .9 }), siva: () => S({ map: doku('siva', 1 / 3), ...nr('siva_n', 1 / 2, .35), roughness: .92 }),
    mermer: () => S({ map: doku('mermer', 1 / 2.5), ...nr('siva_n', .8, .10), roughness: .30 }), porfir: () => S({ map: doku('porfir', [1 / 1.7, 1 / 3.4]), roughness: .24 }), cini: () => S({ map: doku('cini', 1 / 1.3), roughness: .2 }),
    kemer: () => S({ map: kemerT(), ...nr('siva_n', .5, .6), roughness: .85 }), hatserit: () => S({ map: doku('hat' + v), roughness: .6, side: 2 }), hat3: () => S({ map: doku('hat3'), roughness: .5 }), levha: () => S({ map: doku('levha'), roughness: .45 }),
    altin: () => S({ color: '#d3a548', metalness: 1, roughness: .32 }), pirinc: () => S({ color: '#c79a4c', metalness: 1, roughness: .26 }), bakir: () => S({ color: '#b8683f', metalness: 1, roughness: .33 }), demir: () => S({ color: '#24211e', metalness: .7, roughness: .5 }), kursun: () => S({ color: '#3f6a5a', metalness: .2, roughness: .5 }),
    oyma: () => S({ map: doku('mermer', 1 / 2.5), ...nr('kunde2_n', 1 / 1.1, 1.8), roughness: .45 }), kadife: () => S({ color: '#174a33', ...nr('kumas_n', 6, .5), side: 2, roughness: .95, _k: 1 }),
    kunde1: () => S({ map: doku('kunde1', 1 / .9), ...nr('kunde1_n', 1 / .9, 1), roughness: .5 }), kunde2: () => S({ map: doku('kunde2', 1 / 1.2), ...nr('kunde2_n', 1 / 1.2, 1.2), roughness: .5 }),
    mum: () => S({ color: '#efe6cf', roughness: .5 }), kagit: () => S({ color: '#ece2c8', side: 2, roughness: .9 }), deri: () => S({ color: '#4d2a1c', ...nr('kumas_n', 9, .35), roughness: .5 }),
    kandil: () => new THREE.MeshStandardMaterial({ color: '#dfe9e6', roughness: .08, transparent: true, opacity: .32, depthWrite: false, emissive: '#ff9d4a', _lam: .55 }), alev: () => new THREE.MeshBasicMaterial({ color: '#ffb55c', _al: 1 }),
    parke: () => S({ map: doku('parke', 1 / 1.5), ...nr('parke_n', 1 / 1.5, .5), roughness: .30 }), doseme: () => S({ map: doku('parke', 1 / 2.2), color: '#a48a78', ...nr('parke_n', 1 / 2.2, .9), roughness: .42 }), ahsap: () => S({ map: doku('ahsap', 1 / 1.1), color: v === 'ev1' ? '#ffffff' : '#d8c4b2', roughness: .5 }),
    tavan: () => S({ map: doku('tavan', 1 / 2.2), ...nr('tavan_n', 1 / 2.2, 1.4), roughness: .6 }), boya: () => S({ color: '#e9e4da', ...nr('siva_n', 1, .12), roughness: .5 }),
    koltuk: () => S({ color: '#8d9385', ...nr('kumas_n', 5, .8), roughness: .95, _k: 1 }), sedir: () => S({ color: '#6d1f22', ...nr('kumas_n', 5, .8), roughness: .95, _k: 1 }), sedir2: () => S({ map: doku('kilim1', 1 / .9), ...nr('kumas_n', 5, .8), roughness: .95, _k: 1 }),
    kirlent: () => S({ map: doku('kilim1', 1 / .55), ...nr('kumas_n', 6, .8), roughness: .95, _k: 1 }), kirlent2: () => S({ map: doku('kilim2', 1 / .6), ...nr('kumas_n', 6, .8), roughness: .95, _k: 1 }), hali3: () => S({ map: doku('kilim2', [1.5, 1]), ...nr('hav_n', 5, 1), roughness: 1, _k: 1 }), kilim: () => S({ color: '#b8a99c', map: doku('kilim1', [.75, 1]), ...nr('hav_n', 6, .8), roughness: 1, _k: 1 }),
    cduvar: () => S({ map: doku('cduvar'), roughness: .9, ...nr('siva_n', 3, .25) }), cduz: () => S({ color: '#bfe3f3', roughness: .9, ...nr('siva_n', .5, .3) }), cadir: () => S({ map: doku('cadir'), side: 2, roughness: .95, _k: 1, ...nr('kumas_n', [8, 6], .5) }), gokhali: () => S({ map: doku('gokhali'), roughness: 1, _k: 1, ...nr('hav_n', 6, .9) }),
    ...Object.fromEntries(['#ee5f5b', '#f79a3e', '#ffd257', '#4fbf7a', '#3fa7dd', '#8f78d6'].map((c, i) => ['renk' + (i + 1), () => S({ color: c, roughness: .55, side: 2 })])),
    perde: () => S({ color: v === 'ev3' ? '#ffd873' : '#b6ab97', ...nr('kumas_n', 5, .7), side: 2, roughness: .95, _k: 1, _isik: .10 }), tul: () => new THREE.MeshStandardMaterial({ color: '#fffaf0', transparent: true, opacity: .5, side: 2, roughness: 1, depthWrite: false, _isik: .22 }),
    cinipano: () => S({ map: doku('cini', .5), roughness: .2 }), resim: () => S({ map: doku('resim'), roughness: .35 }), bitki: () => new THREE.MeshStandardMaterial({ color: '#3f6330', side: 2, roughness: .5 }), saksi: () => S({ color: '#b3a998', roughness: .7 }), hasir: () => S({ color: '#a68453', ...nr('kumas_n', 1, 2.2), side: 2, roughness: .9 }),
    kitap1: () => S({ color: '#2d4a44', roughness: .6 }), kitap2: () => S({ color: '#6b2a28', roughness: .6 }), kitap3: () => S({ color: '#b5a27c', roughness: .7 }), porselen: () => S({ color: '#eceae3', roughness: .15 }), camlik: () => new THREE.MeshStandardMaterial({ color: '#f4fbff', transparent: true, opacity: .25, roughness: .04, depthWrite: false }), cay: () => new THREE.MeshStandardMaterial({ color: '#8e2a0a', roughness: .1, transparent: true, opacity: .88 }),
    abajur: () => S({ color: '#e9dcc0', side: 2, roughness: .9, emissive: '#ffc682', _lam: 1.1 }), ampul: () => new THREE.MeshBasicMaterial({ color: '#ffd9a0', _al: 1 }),
    sade: () => new THREE.MeshBasicMaterial({ map: camT(0), _gun: 1.5 }), sade2: () => new THREE.MeshBasicMaterial({ map: camT(1), _gun: 1.1 }), vitray: () => new THREE.MeshBasicMaterial({ map: doku('vitray' + v), _gun: 1.55 }), dis: () => new THREE.MeshBasicMaterial({ map: camT(2), _gun: 1.5 }),
  };
  const f = D[ad] || (() => S({ color: '#998' })); const saf = {}; const eski = THREE.Material.prototype.setValues; // özel alanları ayıkla
  THREE.Material.prototype.setValues = function (o) { if (o) { o = { ...o }; for (const k of ['_k', '_gun', '_lam', '_al', '_isik']) if (k in o) { saf[k] = o[k]; delete o[k]; } } eski.call(this, o); };
  const m = f(); THREE.Material.prototype.setValues = eski; Object.assign(m.userData, saf); m.name = ad; if (m.map && /hat|levha|resim|cinipano|kubbe/.test(ad)) m.map.wrapS = THREE.RepeatWrapping; return m;
}
const camT = t => tc['cam' + t] ||= Object.assign(cv(256, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); if (t === 2) { gr.addColorStop(0, '#9fc0dd'); gr.addColorStop(.5, '#dfe8ea'); gr.addColorStop(.62, '#b7c4b4'); gr.addColorStop(1, '#6f7f62'); } else { gr.addColorStop(0, '#dbe9f4'); gr.addColorStop(.6, '#f3f1e6'); gr.addColorStop(1, '#c9cfc0'); } g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (t === 2) { g.filter = 'blur(7px)'; for (let i = 0; i < 40; i++) { g.fillStyle = ['#5d7a4c', '#7c9463', '#46603c'][i % 3]; g.beginPath(); g.arc((i * 73) % 280 - 10, h * (.66 + ((i * 37) % 30) / 100), 18 + (i * 13) % 26, 0, 7); g.fill(); } g.filter = 'none'; }
  if (t === 0) { g.strokeStyle = 'rgba(70,60,50,.85)'; g.lineWidth = 5; for (let y = 0; y < 9; y++) for (let x = 0; x < 5; x++) { g.beginPath(); g.arc(x * 60 + (y % 2) * 30 + 5, y * 60 + 20, 25, 0, 7); g.stroke(); } } g.strokeStyle = '#4d4338'; g.lineWidth = 9; g.strokeRect(0, 0, w, h);
}), { _ok: 1 });

function haritali(m, gun, lam) { // iki kanallı ışık haritası: gün + kandil
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uLG: { value: gun }, uLL: { value: lam }, uGun: G.uGun, uLamba: G.uLamba });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 uv1; varying vec2 vLm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLm=uv1;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLm; uniform sampler2D uLG,uLL; uniform vec3 uGun,uLamba;')
      .replace('#include <lights_fragment_maps>', `
        float lg=texture2D(uLG,vLm).r, ll=texture2D(uLL,vLm).r; vec3 lmI = lg*lg*uGun + ll*ll*uLamba;
        irradiance += lmI*PI;
        #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
          iblIrradiance = vec3(0.); float yer = clamp(dot(lmI,vec3(.33))*1.6,0.,1.);
          radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness )*yer;
        #endif
        /*YANSI*/`)
      .replace('#include <opaque_fragment>', m.userData._k ? `{ float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.5); outgoingLight += fr*diffuseColor.rgb*.5*(lmI+reflectedLight.directDiffuse); }\n#include <opaque_fragment>` : '#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'lm' + (m.userData._k || 0);
}

const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
const yuk = (u, il) => modelYukle(gl, u, il);

export class Ortam {
  constructor(scene, renderer) { this.scene = scene; this.r = renderer; this.grup = new THREE.Group(); scene.add(this.grup); this.pm = new THREE.PMREMGenerator(renderer); this.saat = 13; this.onbellek = {};
    this.gunes = new THREE.DirectionalLight('#fff', 0); this.gunes.castShadow = true; scene.add(this.gunes, this.gunes.target);
    const spot = (w) => { const l = new THREE.SpotLight('#fff', 0, 0, .3, 1, 0); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.camera.near = 1; l.shadow.camera.far = 14; l.shadow.bias = -.0006; l.shadow.normalBias = .012; l.shadow.radius = w; scene.add(l, l.target); return l; };
    this.ana = spot(5); this.ana.position.set(-3.6, 4.6, -4.2); this.ana.target.position.set(0, .5, -.2); this.ana.angle = .42;
    this.ust = spot(14); this.ust.position.set(.5, 6.2, .3); this.ust.target.position.set(0, 0, -.3); this.ust.angle = .36; this.ust.shadow.mapSize.set(512, 512);
    this.sari = new THREE.PointLight('#ffb066', 0, 0, 0); this.sari.position.set(1.6, 3.4, 1.5); scene.add(this.sari);
  }
  kalite(q) { this.q = q; this.gunes.shadow.mapSize.set(...(q ? q > 1 ? [4096, 4096] : [2048, 2048] : [1024, 1024])); this.gunes.shadow.map?.dispose(); this.gunes.shadow.map = null; this.ana.shadow.mapSize.setScalar(q ? 1024 : 512); this.ana.shadow.map?.dispose(); this.ana.shadow.map = null; if (this.id && this.o.tur === 'doga') this._yenile = 1; }

  async ac(id, ilerleme) {
    const say = this.sira = (this.sira || 0) + 1, o = ORTAMLAR[id]; let g;
    if (id === 'sadirvan') g = this.onbellek.sadirvan ||= sadirvan(this.q); else if (o.tur === 'doga') g = doga(id, this.q); else {
      g = this.onbellek[o.glb]; if (!g) {
        const [m, p] = await Promise.all([yuk(kok + o.glb + '.gltf.json', ilerleme), fetch(kok + o.glb + '.json').then(r => r.json())]); const lm = ['day', 'lamp'].map(k => { const t = tl.load(kok + o.glb + '_' + k + '.webp', () => { t._ok = 1; }); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return tc[o.glb + k] = t; });
        g = new THREE.Group(); const v = o.tur === 'cami' ? o.v : o.glb, mc = {}; const al = []; m.scene.traverse(x => { if (x.isMesh) al.push(x); });
        for (const x of al) { const ad = x.material.name; const mt = mc[ad] ||= malz(ad, v); if (x.geometry.attributes.uv1 && !mt._h && mt.isMeshStandardMaterial) { mt._h = 1; haritali(mt, lm[0], lm[1]); if (/^(parke|doseme)$/.test(ad)) yansit(mt); } x.material = mt; x.updateWorldMatrix(true, false); const w = x.matrixWorld.clone(); g.add(x); x.matrix.copy(w); x.matrix.decompose(x.position, x.quaternion, x.scale); x.receiveShadow = true; x.castShadow = !/kandil|alev|tul|demir|vitray|sade|dis|camlik|ampul/.test(ad); x.frustumCulled = false; if (mt.transparent) x.renderOrder = 2; }
        g.userData = { mc, pen: p }; this.onbellek[o.glb] = g;
      }
    }
    if (say !== this.sira) return false;
    if (this.doga && this.doga !== g) this.doga.userData.sil?.(); this.grup.clear(); this.grup.add(g); this.grup.position.set(...(o.kay || [0, 0, 0])); this.id = id; this.o = o; this.doga = o.tur === 'doga' ? g : null; this.g = g; this.huzmeler();
    if (o.cocuk) this.oda(this.odaC); await dokularHazir(); this.saatAyarla(this.saat); return true;
  }

  // çocuk odasının renkleri: 'c' kız, 'o' erkek, '' ortak
  oda(c) {
    this.odaC = c; const g = this.onbellek.ev3; if (!g) return; const mc = g.userData.mc, ek = c === 'c' ? '_k' : c === 'o' ? '_o' : '', y = (k, r) => mc[k] && mc[k].color.set(r);
    for (const k of ['cduvar', 'gokhali']) if (mc[k]) mc[k].map = doku(k + ek);
    const P = { c: ['#f6e3e9', '#ecbccd', '#f3d3dd', '#e3a6bc', '#efc9b0', '#f2e2b4', '#c8dfcf', '#d0c0e6', '#dfb6cf'], o: ['#cbe0ec', '#96b6d8', '#ffffff', '#e2a988', '#edcb94', '#f0e2a8', '#9ccab4', '#8fb5d8', '#8a9dc4'], '': ['#bfe3f3', '#ffd873', '#ffffff', '#ee5f5b', '#f79a3e', '#ffd257', '#4fbf7a', '#3fa7dd', '#8f78d6'] }[c || ''];
    y('cduz', P[0]); y('perde', P[1]); y('cadir', P[2]); for (let i = 1; i < 7; i++) y('renk' + i, P[i + 2]);
    if (this.o?.cocuk) this.saatAyarla(this.saat);
  }
  huzmeler() { this.huz?.removeFromParent(); this.huz = null; const pen = this.g.userData.pen; if (!pen) return; const t = tc.huz ||= Object.assign(cv(64, 256, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const e = Math.sin(Math.PI * (x + .5) / w) ** 1.6, d = Math.pow(1 - y / h, 1.6) * Math.min(1, y / 14), i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255 * e * d; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }), { _ok: 1 });
    this.huzM ||= new THREE.MeshBasicMaterial({ map: t, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: 2, fog: false }); this.huz = new THREE.Mesh(new THREE.BufferGeometry(), this.huzM); this.huz.frustumCulled = false; this.huz.renderOrder = 3; this.g.add(this.huz); }

  saatAyarla(t) { // gerçek kıble yönüne göre güneş (İstanbul, kıble ~151°)
    this.saat = t; const o = this.o; if (!o) return; const ic = o.tur !== 'doga';
    const alt = Math.sin((t - 6) / 12 * Math.PI) * 58, az = (90 + (t - 6) * 15 - 151) * Math.PI / 180, ar = alt * Math.PI / 180; const sd = new THREE.Vector3(Math.sin(az) * Math.cos(ar), Math.sin(ar), -Math.cos(az) * Math.cos(ar)); this.sd = sd;
    const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }; const gun = sm(-9, 24, alt), kiz = Math.exp(-((alt - 3) ** 2) / 130), gece = 1 - sm(-10, 0, alt); this.gun = gun; this.gece = gece; this.kiz = kiz;
    const C = (...a) => new THREE.Color(...a); const gRenk = C(1, .97, .92).lerp(C(1, .66, .42), kiz * .75).lerp(C(.35, .48, .85), gece * .9);
    const gGuc = .035 + gun * .965; const lGuc = o.tur === 'cami' ? (1.15 - gun * .62) : (1.05 - gun * .85);
    const cam = o.tur === 'cami'; G.uGun.value.copy(gRenk).multiplyScalar(gGuc * (cam ? 1.9 : 5.6)); G.uLamba.value.set(1, .75, .50).multiplyScalar(lGuc * (cam ? 1.7 : 1.9));
    const sc = this.scene; sc.fog = null;
    if (ic) {
      for (const k in this.g.userData.mc) { const m = this.g.userData.mc[k], u = m.userData; if (u._gun) m.color.copy(gRenk).multiplyScalar((.03 + gun) * u._gun * (cam ? 1.5 : 1.7)); if (u._al) m.color.set('#ffb765').multiplyScalar(cam ? 1.6 + lGuc * 3.4 : .3 + lGuc * 4); if (u._lam) m.emissiveIntensity = u._lam * lGuc; if (u._isik) { m.emissive.copy(gRenk); if (o.cocuk && k === 'perde') m.emissive.multiply(m.color).multiplyScalar(1.9); m.emissiveIntensity = u._isik * gun * 2; } }
      const s = this.gunes; s.intensity = (alt > 1 ? 1 : 0) * (cam ? 7.5 : 8) * sm(0, 16, alt) + 0; s.color.copy(C(1, .93, .8).lerp(C(1, .55, .28), kiz)); const m = cam ? new THREE.Vector3(0, 8, 13) : new THREE.Vector3(1, 1, .8); s.target.position.copy(m); s.position.copy(m).addScaledVector(sd, 70); const c = s.shadow.camera, w = cam ? 40 : 7; c.left = -w; c.right = w; c.top = w; c.bottom = -w; c.near = 1; c.far = 140; c.updateProjectionMatrix(); s.shadow.bias = cam ? -.0016 : -.0006; s.shadow.normalBias = cam ? .16 : .02; s.shadow.radius = 2; s.shadow.autoUpdate = false; s.shadow.needsUpdate = true; s.castShadow = true;
      this.ana.color.copy(gRenk); this.ana.intensity = (cam ? 1.7 : 2.6) * gGuc + .15; this.ust.color.copy(gRenk.clone().multiplyScalar(gGuc)).add(C(1, .78, .56).multiplyScalar(lGuc * .7)); this.ust.intensity = cam ? 1.1 : .8 + .6 * gun; this.sari.intensity = lGuc * (cam ? .75 : .4); sc.background = C(0, 0, 0);
      // ışık huzmeleri
      const P = [], U = [], I = []; if (alt > 6 && this.q > 0 && !this.hacimli) for (const [x, y, z, nx, ny, nz, w, h] of this.g.userData.pen) { const d = sd.x * -nx + sd.z * -nz; if (d < .22) continue; const L = cam ? Math.min(26, (y + h / 2) / Math.max(.12, sd.y)) : Math.min(3.4, 1.2 * (y + h / 2) / Math.max(.2, sd.y)); const tx = -nz, tz = nx; for (const [ax, ay, az2] of [[tx * w / 2, 0, tz * w / 2], [0, h / 2, 0]]) { const n = P.length / 3; for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(x + ax * a - sd.x * L * b, y + ay * a - sd.y * L * b, z + az2 * a - sd.z * L * b); U.push((a + 1) / 2, 1 - b); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); } }
      this.huz.geometry.dispose(); const g = this.huz.geometry = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.length ? P : [0, 0, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U.length ? U : [0, 0], 2)); g.setIndex(I); this.huzM.color.copy(s.color).multiplyScalar(cam ? .075 : .05);
    } else {
      const s = this.gunes; const ay = alt < -4; const yon = ay ? new THREE.Vector3(-.45, .62, -.64) : sd.clone().setY(Math.max(.09, sd.y)).normalize(); s.color.copy(ay ? C(.5, .65, 1) : C(1, .95, .86).lerp(C(1, .5, .22), kiz)); s.intensity = ay ? .55 : 4.6 * sm(-5, 14, alt) + .12; s.target.position.set(0, 0, 0); s.position.copy(yon).multiplyScalar(60); const c = s.shadow.camera, w = 15; c.left = -w; c.right = w; c.top = w; c.bottom = -w; c.near = 1; c.far = 130; c.updateProjectionMatrix(); s.shadow.bias = -.0005; s.shadow.normalBias = .02; s.shadow.radius = 3; s.shadow.autoUpdate = true;
      this.ana.intensity = 0; this.ust.color.copy(gRenk); this.ust.intensity = .35 * gGuc + .02; this.sari.intensity = gece * .22;
      this.g.userData.gok({ sd, alt, gun, kiz, gece, yon }, sc);
    }
    RIM.uRimC.value.copy(gRenk).multiplyScalar(.10 + gun * (ic ? .55 : .75)).add(C(1, .62, .32).multiplyScalar(lGuc * (ic ? .32 : gece * .12)));
    this.lg = G.uLamba.value.clone(); this.pozlama = (ic ? 1 + (1 - gun) * (cam ? .35 : .1) : 1.05 + (1 - gun) * 1.0) * (this.id === 'konak' ? 2 : this.id === 'cocuk' ? 1.08 : this.id === 'orman' ? 1.75 : 1); this.ana.visible = this.ana.intensity > 0; this.ana.castShadow = this.ana.visible;
    this.cevre();
  }
  cevre() { // sahnenin kendisinden ortam yansıması
    const gizle = this.gizlenecek || []; const e = gizle.map(x => x.visible); gizle.forEach(x => x.visible = false); const h = this.huz?.visible; if (this.huz) this.huz.visible = false; const f = this.r.toneMapping; this.scene.environment = null;
    this.rt?.dispose(); this.rt = this.pm.fromScene(this.scene, .015, .1, 1500, { position: new THREE.Vector3(0, 1.25, -.1) }); this.r.toneMapping = f; gizle.forEach((x, i) => x.visible = e[i]); if (this.huz) this.huz.visible = h; this.scene.environment = this.rt.texture; this.scene.environmentIntensity = this.o.tur === 'doga' ? .85 : 1.0;
  }
  guncelle(dt) { G.uZaman.value += dt; if (this.lg && this.o?.tur === 'cami') { const z = G.uZaman.value; G.uLamba.value.copy(this.lg).multiplyScalar(1 + .025 * Math.sin(z * 7.3) * Math.sin(z * 2.1) + .018 * Math.sin(z * 13.7)); } this.doga?.userData.tik?.(dt); if (this._yenile) { this._yenile = 0; this.ac(this.id); } }
}
