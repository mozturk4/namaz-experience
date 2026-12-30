// Karakter: Microsoft Rocketbox (MIT) insan modelleri + model uzayında çözülen prosedürel IK iskelet sistemi.
// Bütün dönüşler, modelin A-duruşuna göre "model uzayı" farkı olarak tutulur (+Z ön, +X sol, +Y yukarı).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { modelYukle } from './model.js';

self.createImageBitmap = undefined; // GLB içindeki dokular <img> ile yüklensin (güvenlik politikası blob fetch'ine izin vermeyebilir)
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = () => new THREE.Quaternion();
const D = Math.PI / 180;
const eul = (p = 0, y = 0, r = 0) => Q().setFromEuler(new THREE.Euler(p * D, y * D, r * D, 'YXZ'));
const X = V(1, 0, 0);
const rx = a => Q().setFromAxisAngle(X, a * D);
const basisQ = (dir, nrm) => { // dir -> x, nrm -> z (dikleştirilir)
  const a = dir.clone().normalize(), c = nrm.clone().addScaledVector(a, -nrm.dot(a)).normalize(), b = c.clone().cross(a);
  return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, b, c));
};

export const AVATARLAR = {
  erkek1: { cins: 'e', lum: { body: [.43, 1], head: [1, .13] }, ad: { tr: 'Uzun gömlek ve takke', en: 'Long shirt and cap' }, renk: { ana: '#e9e4d8', ikinci: '#cdbb93' }, ikinciAd: { tr: 'Takke', en: 'Cap' } },
  erkek2: { cins: 'e', lum: { body: [.28, .0055], head: [1, 1] }, ad: { tr: 'Kazak ve pantolon', en: 'Sweater and trousers' }, renk: { ana: '#b9a78c', ikinci: '#2c2a28' }, ikinciAd: { tr: 'Pantolon', en: 'Trousers' } },
  kadin1: { cins: 'k', lum: { body: [.062, 1], head: [1, .5], opacity: [1, .64] }, ad: { tr: 'Uzun tunik ve başörtüsü', en: 'Long tunic and headscarf' }, renk: { ana: '#5b6a5a', ikinci: '#ece6da' }, ikinciAd: { tr: 'Başörtüsü', en: 'Headscarf' } },
  kadin2: { cins: 'k', lum: { body: [.0045, 1], head: [1, 1] }, ad: { tr: 'Ferace', en: 'Full-length robe' }, renk: { ana: '#3a3f52', ikinci: '#3a3f52' }, ikinciAd: null },
};

const VP = { 'Bip01 Spine': 'Bip01 Pelvis', 'Bip01 L Thigh': 'Bip01 Pelvis', 'Bip01 R Thigh': 'Bip01 Pelvis', 'Bip01 L Clavicle': 'Bip01 Spine2', 'Bip01 R Clavicle': 'Bip01 Spine2' };

// ---------------------------------------------------------------- pozlar
export function pozlar(kadin, d) {
  const H = d.hip, T = d.thigh, C = d.calf, A = d.ankle, fx = kadin ? .07 : .085;
  const ayakta = s => ({ p: [s * fx, A, d.ankleZ], r: [0, s * 3, 0], toe: 0, pole: [s * .08, 0, 1] });
  const yan = { an: 'pelvis', p: [.235, -.075, .035], f: [.04, -1, .1], n: [-1, 0, -.1], pole: [.35, 0, -1], curl: 22, spread: 0, thumb: 10 };
  const st = { hip: [0, H * .996, 0], pel: [0, 0, 0], sp: [0, 0, 0], nk: 6, hd: [14, 0, 0], l: ayakta(1), r: ayakta(-1), lh: yan, rh: yan, goz: 18, cla: 0 };
  const kz = .44, ky = kadin ? .062 : .066; // diz eklemi
  const P = {};
  // f: parmak yönü, t: taban yönü -> ayak dönüşü
  const f0 = V(0, -(A - .01), .135).normalize(), ayak = (f, t) => basisQ(V(...f), V(...t)).multiply(basisQ(f0, V(0, -1, 0)).invert());
  // dizi verilen noktaya, bileği verilen yöne koyar; kalça z'sini diz mesafesinden hesaplar
  const kalcaZ = (hy, kx = 0) => kz - Math.sqrt(T * T - (hy - ky) ** 2 - kx * kx);
  const bacak = (H0, dT, dC, q, toe) => { const h = V(...H0), k = h.clone().addScaledVector(V(...dT).normalize(), T), a = k.clone().addScaledVector(V(...dC).normalize(), C); return { p: a.toArray(), q, toe, pole: k.sub(h).toArray() }; };
  P.niyet = st;
  P.kavme = { ...st };
  const tk = kadin
    ? { an: 'chest', p: [.165, .055, .15], f: [0, 1, .08], n: [-.12, 0, 1], pole: [.55, -1, -.1], curl: 3, spread: 0, thumb: 4 }
    : { an: 'headless', p: [.125, -.08, .055], f: [.03, 1, .06], n: [-.12, 0, 1], pole: [1, -.75, -.1], curl: 6, spread: 6, thumb: 0 };
  P.tekbir = { ...st, hd: [6, 0, 0], goz: 12, lh: tk, rh: tk, cla: kadin ? 3 : 8 };
  P.kiyam = kadin
    ? { ...st, hd: [20, 0, 0], goz: 26, lh: { an: 'chest', p: [.055, -.075, .205], f: [-1, .12, .06], n: [0, 0, -1], pole: [.75, -1, -.15], curl: 4, spread: 0, thumb: 5 }, rh: { an: 'chest', p: [.06, -.045, .232], f: [-1, .1, .02], n: [0, 0, -1], pole: [.75, -1, -.15], curl: 5, spread: 0, thumb: 5 } }
    : { ...st, hd: [20, 0, 0], goz: 26, lh: { an: 'pelvis', p: [.10, .055, .185], f: [-1, -.22, .1], n: [0, 0, -1], pole: [1, -.35, -.55], curl: 12, spread: 0, thumb: 8 }, rh: { an: 'pelvis', p: [.055, .085, .222], f: [-1, -.3, 0], n: [0, -.1, -1], pole: [1, -.35, -.55], curl: 20, spread: 4, thumb: 22 } };
  P.ruku = kadin
    ? { ...st, hip: [0, H * .955, -.13], pel: [53, 0, 0], sp: [7, 7, 5], nk: -4, hd: [2, 0, 0], goz: 22, l: { ...ayakta(1), pole: [.05, 0, 1] }, r: { ...ayakta(-1), pole: [-.05, 0, 1] }, lh: { an: 'diz', p: [.0, .10, .075], f: [-.05, -1, .22], n: [0, -.2, -1], pole: [.5, .2, -1], curl: 8, spread: 0, thumb: 4 }, cla: -10 }
    : { ...st, hip: [0, H * .985, -.13], pel: [80, 0, 0], sp: [6, 4, 2], nk: -4, hd: [-6, 0, 0], goz: 22, l: { ...ayakta(1), pole: [0, 0, 1] }, r: { ...ayakta(-1), pole: [0, 0, 1] }, lh: { an: 'diz', p: [.015, .075, .075], f: [.05, -1, .12], n: [0, -.15, -1], pole: [1, .2, -.4], curl: 20, spread: 12, thumb: -4 }, cla: -20 };
  P.ruku.rh = P.ruku.lh;
  // diz çökmüş ortak ölçüler
  const dik = (s, x = .1) => ({ p: [s * x, .15, kz - Math.sqrt(C * C - (.15 - ky) ** 2)], r: [62, 0, 0], toe: 0, pole: [s * .1, -.35, 1] });
  const dizde = { an: 'uyluk', p: [.02, .085, .30], f: [.0, -.08, 1], n: [0, -1, 0], pole: [.6, -.1, -1], curl: 6, spread: 3, thumb: 4 };
  P.diz = { hip: [0, ky + T * .93, kalcaZ(ky + T * .93)], pel: [14, 0, 0], sp: [4, 4, 4], nk: 2, hd: [14, 0, 0], goz: 20, l: dik(1), r: dik(-1), lh: { ...dizde, p: [.03, .09, .17], f: [0, -.75, .6], n: [0, -.6, -.75] }, cla: 0 };
  P.diz.rh = P.diz.lh;
  P.comel = { hip: [0, H * .56, -.10], pel: [42, 0, 0], sp: [8, 8, 6], nk: -4, hd: [4, 0, 0], goz: 18, l: { p: [fx * 1.15, A + .045, .01], r: [24, 4, 0], toe: 0, pole: [.12, 0, 1] }, r: { p: [-fx * 1.15, A + .045, .01], r: [24, -4, 0], toe: 0, pole: [-.12, 0, 1] }, lh: { an: 'diz', p: [.02, .10, .03], f: [0, -.7, .7], n: [0, -.7, -.7], pole: [.7, .1, -1], curl: 14, spread: 3, thumb: 4 }, cla: -4 };
  P.comel.rh = P.comel.lh;
  const eller = kadin
    ? { an: 'model', p: [.15, .035, kz + .43], f: [-.12, -.06, 1], n: [0, -1, 0], pole: [.36, .62, -1], curl: 3, spread: 0, thumb: 3 }
    : { an: 'model', p: [.18, .035, kz + .50], f: [-.12, -.06, 1], n: [0, -1, 0], pole: [1, 1.5, -.7], curl: 3, spread: 0, thumb: 3 };
  P.secde = kadin
    ? { hip: [0, .34, kalcaZ(.34)], pel: [99, 0, 0], sp: [10, 14, 8], nk: -12, hd: [-32, 0, 0], goz: 5, l: dik(1, .085), r: dik(-1, .085), lh: eller, rh: eller, cla: 6 }
    : { hip: [0, .435, kalcaZ(.435)], pel: [108, 0, 0], sp: [8, 8, 6], nk: -18, hd: [-40, 0, 0], goz: 5, l: dik(1), r: dik(-1), lh: eller, rh: eller, cla: 6 };
  if (kadin) { // iki ayak sağa yatık, kalça yere yakın (teverrük)
    const hy = .15, h = [.045, hy, kz - T * .95], g = .088;
    P.otur = {
      hip: h, pel: [3, 4, 2], sp: [4, 5, 4], nk: 5, hd: [20, -4, -2], goz: 24,
      l: bacak([h[0] + g, hy, h[2]], [.10, -.205, 1], [-1, -.01, -.62], ayak([-1, -.12, -.35], [-.25, -.35, -1]), 28),
      r: bacak([h[0] - g, hy, h[2]], [-.10, -.14, 1], [-1, -.06, -.55], ayak([-1, -.12, -.45], [-.25, -.35, -1]), 28),
      lh: { ...dizde, p: [.0, .085, .24] }, cla: 0
    };
  } else {     // sol ayak yatık, sağ ayak dik (iftirâş)
    const hy = .268;
    P.otur = {
      hip: [.012, hy, kalcaZ(hy, .03)], pel: [2, 0, 0], sp: [3, 4, 4], nk: 5, hd: [20, 0, 0], goz: 24,
      l: { p: [.05, .085, kz - C * .985], q: ayak([-.55, -.06, -1], [.25, 1, -.1]), toe: 28, pole: [.10, -.5, 1] },
      r: { p: [-.135, .145, kz - Math.sqrt(C * C - .085 ** 2)], r: [58, 0, 0], toe: 0, pole: [-.10, -.5, 1] },
      lh: { ...dizde, p: [.012, .088, .25] }, cla: 0
    };
  }
  P.otur.rh = P.otur.lh;
  P.sehadet = { ...P.otur, rh: { ...P.otur.rh, isaret: 1, curl: 58, thumb: 30 } };
  P.selamSag = { ...P.otur, nk: 3, hd: [10, -62, 0], goz: 14, nky: -16 };
  P.selamSol = { ...P.otur, nk: 3, hd: [10, 62, 0], goz: 14, nky: 16 };
  P.gez = { ...st, hd: [0, 0, 0], goz: 0 };
  for (const k in P) for (const y of ['l', 'r']) P[k][y].q ||= eul(...P[k][y].r);
  return P;
}

// Bir pozdan diğerine giderken geçilecek ara pozlar (doğru iniş/kalkış sırası: diz → el → alın)
const dizli = p => ['otur', 'sehadet', 'selamSag', 'selamSol', 'secde', 'diz'].includes(p);
export function ara(a, b) {
  if (!dizli(a) && b === 'secde') return ['comel', 'diz'];
  if (!dizli(a) && dizli(b)) return ['comel', 'diz'];
  if (a === 'secde' && !dizli(b)) return ['diz', 'comel'];
  if (dizli(a) && !dizli(b)) return ['diz', 'comel'];
  return [];
}

const lerp = (a, b, t) => a + (b - a) * t;
const lA = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));

export class Karakter {
  constructor(kok) { this.kok = kok; this.grup = new THREE.Group(); this.grup.rotation.y = Math.PI; kok.add(this.grup); this.uni = {}; this.kuyruk = []; this.a = this.b = 'niyet'; this.t = 1; this.hiz = 1; this.nefes = 0; this.konus = 0; this.sayac = 0; this.basGizle = 0; this.yuru = 0; }
  static loader = new GLTFLoader();
  static onbellek = {};

  async yukle(id, ilerleme) {
    const say = this.sira = (this.sira || 0) + 1;
    const g = await (Karakter.onbellek[id] ||= modelYukle(Karakter.loader, new URL('assets/' + id + '.gltf.json', document.baseURI).href, ilerleme));
    if (say !== this.sira) return false;
    this.id = id; this.bilgi = AVATARLAR[id]; this.kadin = this.bilgi.cins === 'k';
    this.grup.clear(); this.m = [];
    const sc = g.scene; sc.position.set(0, 0, 0); sc.updateMatrixWorld(true);
    let sk; sc.traverse(o => { if (o.isSkinnedMesh) { this.m.push(o); sk = o.skeleton; } });
    if (!sk) { this.m = g._m; sk = g._sk; } // önbellekten ikinci kez
    g._m = this.m; g._sk = sk; this.sk = sk;
    if (!g._rest) {
      const R = {}; const inv = sc.matrixWorld.clone().invert();
      for (const b of sk.bones) {
        const p = V(), q = Q(), s = V(); inv.clone().multiply(b.matrixWorld).decompose(p, q, s);
        const nm = b.name.replace(/_/g, ' ');
        R[nm] = { b, p, q, s, par: b.parent && b.parent.isBone ? b.parent.name.replace(/_/g, ' ') : null };
      }
      for (const n in R) if (VP[n]) R[n].par = VP[n];
      const sr = [], done = {}; const git = n => { if (done[n]) return; if (R[n].par) git(R[n].par); done[n] = 1; sr.push(n); };
      Object.keys(R).forEach(git); g._rest = R; g._sr = sr;
    }
    this.R = g._rest; this.srk = g._sr;
    for (const me of this.m) {
      this.grup.add(me); me.position.set(0, 0, 0); me.quaternion.identity(); me.scale.set(1, 1, 1); me.frustumCulled = false; me.castShadow = true; me.receiveShadow = true;
      this.malzeme(me);
    }
    for (const b of sk.bones) { b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false; }
    const r = this.R, p = n => r['Bip01 ' + n].p;
    this.d = { hip: p('L Thigh').y, thigh: p('L Thigh').distanceTo(p('L Calf')), calf: p('L Calf').distanceTo(p('L Foot')), ankle: p('L Foot').y, ankleZ: p('L Foot').z, boy: p('Head').y + .2 };
    this.P = pozlar(this.kadin, this.d);
    // El tabanları
    this.el0 = {};
    for (const s of ['L', 'R']) {
      const f = p(s + ' Finger2').clone().sub(p(s + ' Hand')).normalize(), i = p(s + ' Finger1').clone().sub(p(s + ' Finger4')).normalize();
      const n = s === 'L' ? f.clone().cross(i) : i.clone().cross(f); this.el0[s] = basisQ(f, n).invert(); (this.el0n ||= {})[s] = { f, i, n: n.normalize() };
    }
    this.renk(this.renkler?.ana || this.bilgi.renk.ana, this.renkler?.ikinci || this.bilgi.renk.ikinci);
    this.guncelle(0);
    return true;
  }

  malzeme(me) {
    const m = me.material; if (m._hazir) { m._u && (this.uni[m.name] = m._u); return; }
    m._hazir = 1; const nm = m.name.split('.')[0], L = this.bilgi.lum[nm] || [1, 1];
    m.metalness = 0; if (nm === 'body') m.side = THREE.DoubleSide; m.metalnessMap = m.roughnessMap; m.envMapIntensity = 1;
    for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = 8;
    if (m.normalScale) m.normalScale.setScalar(nm === 'body' ? 1.15 : .8);
    if (nm === 'opacity') { m.transparent = false; m.alphaTest = .42; m.side = THREE.DoubleSide; m.depthWrite = true; }
    const u = m._u = { uAna: { value: new THREE.Color() }, uIki: { value: new THREE.Color() }, uLum: { value: new THREE.Vector2(...L) }, uBas: { value: 0 }, uKafa: { value: V(0, 9, 0) }, uKis: { value: nm === 'head' ? 1 : .55 }, uSis: { value: this.id === 'kadin1' ? .012 : 0 }, uMsk: { value: m.roughnessMap } };
    this.uni[m.name] = u; m.name = nm;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMod; uniform float uSis; uniform sampler2D uMsk;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
 transformed += normal * uSis * step(.4, texture2D(uMsk, uv).b);`)
        .replace('#include <skinning_vertex>', `#include <skinning_vertex>
          { float yy=transformed.y; transformed.y = yy<.012 ? .012*exp((yy-.012)/.03) + .001*sin(transformed.x*90.) : yy; } vMod=transformed;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vMod; uniform vec3 uAna,uIki,uKafa; uniform vec2 uLum; uniform float uBas,uKis;
        vec3 gMask;`)
        .replace('#include <map_fragment>', `
          if(uBas>.5 && distance(vMod,uKafa)<.24) discard;
          #include <map_fragment>
          gMask = texture2D(roughnessMap, vMapUv).rgb;
          float lm=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
          vec3 c1=uAna*pow(clamp(lm/uLum.x,uLum.x<.02?.2:.05,1.8), uLum.x<.02?.35:.75), c2=uIki*pow(clamp(lm/uLum.y,uLum.y<.02?.25:.05,1.8), uLum.y<.02?.35:.75);
          diffuseColor.rgb=mix(diffuseColor.rgb,c1,gMask.r);
          diffuseColor.rgb=mix(diffuseColor.rgb,c2,gMask.b);`)
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.;')
        .replace('#include <opaque_fragment>', `
          { // kumaşta kadife kenar ışığı, tende yumuşak ışık geçişi
            float cl=clamp(gMask.r+gMask.b,0.,1.); if(!gl_FrontFacing) outgoingLight+=reflectedLight.indirectDiffuse*2.2; vec3 vd=normalize(vViewPosition); float fr=pow(1.-clamp(dot(normal,vd),0.,1.),3.);
            outgoingLight += cl*fr*diffuseColor.rgb*.35*(reflectedLight.indirectDiffuse+reflectedLight.directDiffuse)/max(diffuseColor.rgb,vec3(.05));
            outgoingLight += (1.-cl)*uKis*vec3(.05,.014,.008)*(reflectedLight.indirectDiffuse+reflectedLight.directDiffuse)*(1.-fr);
          }
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'krk'; m.needsUpdate = true;
  }

  renk(ana, ikinci) {
    this.renkler = { ana, ikinci };
    for (const me of this.m || []) { const u = me.material._u; u.uAna.value.set(ana); u.uIki.value.set(ikinci); }
  }

  // ---- hareket kuyruğu
  sureleri = { comel: .8, diz: .75, secde: .95, ruku: 1.35, kavme: 1.3, tekbir: 1.15, kiyam: 1.05, otur: 1.1, sehadet: .5, selamSag: 1.25, selamSol: 1.9, niyet: 1.0 };
  git(p, aninda) {
    if (aninda) { this.a = this.b = p; this.t = 1; this.kuyruk = []; return; }
    const son = this.kuyruk.length ? this.kuyruk[this.kuyruk.length - 1] : this.b;
    if (son === p) return;
    this.kuyruk.push(...ara(son, p), p);
  }
  get mesgul() { return this.t < 1 || this.kuyruk.length > 0; }

  karisim(A, B, t) { // sayısal karışım; uzuv hedefleri iki ankrajda çözülüp harmanlanır
    const L = (k, z = 0) => lerp(A[k] ?? z, B[k] ?? z, t);
    const uz = (a, b) => ({ p: lA(a.p, b.p, t), q: a.q.clone().slerp(b.q, t), toe: lerp(a.toe, b.toe, t), pole: lA(a.pole, b.pole, t) });
    return { hip: lA(A.hip, B.hip, t), pel: lA(A.pel, B.pel, t), sp: lA(A.sp, B.sp, t), nk: L('nk'), nky: L('nky'), hd: lA(A.hd, B.hd, t), goz: L('goz'), cla: L('cla'), l: uz(A.l, B.l), r: uz(A.r, B.r) };
  }

  guncelle(dt) {
    if (!this.R) return;
    this.sayac += dt;
    const h = dt * this.hiz;
    if (this.t < 1) this.t = Math.min(1, this.t + h / ((this.sureleri[this.b] || 1) * (this.kadin ? 1.05 : 1)));
    if (this.t >= 1 && this.kuyruk.length) { this.a = this.b; this.b = this.kuyruk.shift(); this.t = 0; }
    const zincir = this.kuyruk.length > 0 && ['comel', 'diz'].includes(this.b), giris = ['comel', 'diz'].includes(this.a);
    let t = this.t; // ara pozlarda durmadan ak
    const s0 = giris ? 1 : 0, s1 = zincir || (['comel', 'diz'].includes(this.b)) ? 1 : 0, t2 = t * t, t3 = t2 * t;
    t = (t3 - 2 * t2 + t) * s0 + (-2 * t3 + 3 * t2) + (t3 - t2) * s1;
    const A = this.P[this.a], B = this.P[this.b], K = this.karisim(A, B, t);
    const R = this.R, pos = {}, dq = {}, n = x => 'Bip01 ' + x, ps = x => R[n(x)].p;
    const nf = Math.sin(this.sayac * 1.55), sal = Math.sin(this.sayac * .7);
    const fk = (b, q) => { const r = R[n(b)], pr = r.par; dq[n(b)] = q; pos[n(b)] = pr ? r.p.clone().sub(R[pr].p).applyQuaternion(dq[pr]).add(pos[pr]) : r.p.clone(); return q; };

    // gövde
    const pel = eul(...K.pel);
    // Pelvis kemiği model orijininde ama kalça eklemiyle aynı yükseklikte
    pos[n('Pelvis')] = V(...K.hip).add(V(0, 0, 0)); dq[n('Pelvis')] = pel;
    if (this.yuru) { pos[n('Pelvis')].y -= .012 - Math.abs(Math.sin(this.adim)) * .02; }
    const s1q = fk('Spine', pel.clone().multiply(rx(K.sp[0])));
    const s2q = fk('Spine1', s1q.clone().multiply(rx(K.sp[1] - nf * .35)));
    const s3q = fk('Spine2', s2q.clone().multiply(rx(K.sp[2] - nf * .5)));
    const nq = fk('Neck', s3q.clone().multiply(eul(K.nk, K.nky, 0)));
    const hq = fk('Head', nq.clone().multiply(eul(K.hd[0] + sal * .4, K.hd[1], K.hd[2])));

    // bacaklar
    for (const [s, leg, sg] of [['L', K.l, 1], ['R', K.r, -1]]) {
      const hp = R[n(s + ' Thigh')], S = hp.p.clone().sub(ps('Pelvis')).applyQuaternion(pel).add(pos[n('Pelvis')]);
      const Tg = V(...leg.p); let fq = leg.q;
      if (this.yuru) { const f = this.adim + (sg > 0 ? 0 : Math.PI); Tg.z += Math.sin(f) * .24 * this.yuru; Tg.y += Math.max(0, Math.cos(f)) * .07 * this.yuru; fq = eul(Math.max(0, -Math.sin(f)) * 22, sg * 3, 0); }
      this.ik(s + ' Thigh', s + ' Calf', s + ' Foot', S, Tg, V(...leg.pole), V(0, 0, 1), pos, dq);
      pos[n(s + ' Foot')] = pos['_u']; dq[n(s + ' Foot')] = fq;
      const tq = Q().slerpQuaternions(eul(0, sg * 3, 0), fq, Math.min(1, Math.max(0, leg.toe / 28))); // yatık ayakta parmak ayakla döner, dik ayakta yere basar
      fk(s + ' Toe0', tq);
    }

    // kollar
    for (const s of ['L', 'R']) {
      const sg = s === 'L' ? 1 : -1, ka = s === 'L' ? A.lh : A.rh, kb = s === 'L' ? B.lh : B.rh, fold = p => (s === 'R' && (p === 'kiyam'));
      const cq = fk(s + ' Clavicle', s3q.clone().multiply(eul(0, 0, sg * K.cla)));
      const S = ps(s + ' UpperArm').clone().sub(ps(s + ' Clavicle')).applyQuaternion(cq).add(pos[n(s + ' Clavicle')]);
      const coz = (h) => {
        const p = V(h.p[0] * sg, h.p[1], h.p[2]), f = V(h.f[0] * sg, h.f[1], h.f[2]), nn = V(h.n[0] * sg, h.n[1], h.n[2]), po = V(h.pole[0] * sg, h.pole[1], h.pole[2]);
        let q = null, o = null;
        if (h.an === 'chest') { q = s3q; o = pos[n('Spine2')].clone(); }
        else if (h.an === 'headless') { q = s3q; o = ps('Head').clone().add(V(0, .055, 0)).sub(ps('Spine2')).applyQuaternion(s3q).add(pos[n('Spine2')]); }
        else if (h.an === 'pelvis') { q = pel; o = pos[n('Pelvis')].clone(); }
        else if (h.an === 'diz') { o = pos[n(s + ' Calf')].clone(); }
        else if (h.an === 'uyluk') { // uyluk boyunca: z = kalçadan dize mesafe
          const a = pos[n(s + ' Thigh')], b = pos[n(s + ' Calf')], dir = b.clone().sub(a).normalize(), up = V(0, 1, 0).addScaledVector(dir, -dir.y).normalize();
          const out = a.clone().addScaledVector(dir, p.z).addScaledVector(up, p.y).add(V(p.x, 0, 0)); if (Math.abs(dir.y) < .8) { f.set(dir.x * .6 + f.x * .4, dir.y + .03, dir.z); nn.copy(up).negate(); }
          return { p: out, q: this.elQ(s, f, nn), po };
        }
        if (q) { p.applyQuaternion(q); f.applyQuaternion(q); nn.applyQuaternion(q); po.applyQuaternion(q); }
        if (o) p.add(o);
        return { p, q: this.elQ(s, f, nn), po };
      };
      const a = coz(ka), b = coz(kb); const Tg = a.p.lerp(b.p, t);
      // yaylı yol: el gövdenin içinden geçmesin
      const yay = Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * Math.min(.09, a.p.distanceTo(b.p) * .2 + (this.a !== this.b ? .03 : 0)); Tg.add(V(sg * yay * .5, 0, yay).applyQuaternion(s3q));
      const hqn = a.q.slerp(b.q, t), po = a.po.lerp(b.po, t);
      if (this.yuru) { Tg.z += Math.sin(this.adim + (sg > 0 ? Math.PI : 0)) * .13 * this.yuru; }
      this.ik(s + ' UpperArm', s + ' Forearm', s + ' Hand', S, Tg, po, null, pos, dq);
      pos[n(s + ' Hand')] = pos['_u'];
      // bilek burulmasını önkola dağıt
      const fo = n(s + ' Forearm'), ax = pos[n(s + ' Hand')].clone().sub(pos[fo]).normalize(), rel = hqn.clone().multiply(dq[fo].clone().invert());
      const w = 2 * Math.atan2(V(rel.x, rel.y, rel.z).dot(ax), rel.w), ww = Math.atan2(Math.sin(w), Math.cos(w));
      dq[fo] = Q().setFromAxisAngle(ax, ww * .6).multiply(dq[fo]); dq[n(s + ' Hand')] = hqn;
      // parmaklar
      const e0 = this.el0n[s], curl = lerp(ka.curl, kb.curl, t), spr = lerp(ka.spread, kb.spread, t), th = lerp(ka.thumb, kb.thumb, t), is = lerp(ka.isaret || 0, kb.isaret || 0, t);
      const bx = e0.f.clone().cross(e0.n).normalize(); // bükülme ekseni: f -> n
      for (let i = 1; i <= 4; i++) {
        let c = curl * (1 + .12 * (i - 1)); if (is && i === 1) c = lerp(c, 2, is);
        const base = Q().setFromAxisAngle(bx, c * .75 * D).premultiply(Q().setFromAxisAngle(e0.n, (2.5 - i) * spr * .55 * D * (s === 'L' ? 1 : -1)));
        let q = fk(`${s} Finger${i}`, hqn.clone().multiply(base)); const b2 = Q().setFromAxisAngle(bx, c * D);
        q = fk(`${s} Finger${i}1`, q.clone().multiply(b2)); fk(`${s} Finger${i}2`, q.clone().multiply(Q().setFromAxisAngle(bx, c * .7 * D)));
      }
      let q = fk(s + ' Finger0', hqn.clone().multiply(Q().setFromAxisAngle(e0.f, th * .5 * D * (s === 'L' ? 1 : -1)))); q = fk(s + ' Finger01', q.clone().multiply(Q().setFromAxisAngle(bx, th * .5 * D))); fk(s + ' Finger02', q.clone().multiply(Q().setFromAxisAngle(bx, th * .6 * D)));
    }

    // yüz: çene, göz kapağı, bakış
    const kon = this.konus * (0.5 + .5 * Math.sin(this.sayac * 9.3)) * (.6 + .4 * Math.sin(this.sayac * 3.1));
    const kp = (this.sayac % 4.3) < .16 ? Math.sin((this.sayac % 4.3) / .16 * Math.PI) : 0;
    const kapak = Math.min(1, .16 + K.goz / 62 + kp);
    for (const nm of this.srk) {
      if (dq[nm]) continue; const r = R[nm]; let q = dq[r.par] || hq;
      if (nm.endsWith('MJaw')) q = q.clone().multiply(rx(kon * 5));
      if (/ [LR]Eye$/.test(nm)) q = q.clone().multiply(rx(K.goz * .75));
      dq[nm] = q; pos[nm] = r.p.clone().sub(R[r.par].p).applyQuaternion(dq[r.par]).add(pos[r.par]);
      if (nm.endsWith('BlinkTop')) pos[nm].add(V(0, -.0105 * kapak, .0006).applyQuaternion(q));
    }
    this.kafa = pos[n('Head')].clone().add(V(0, .07, .03).applyQuaternion(hq)); this.kafaQ = hq; this.pos = pos;
    for (const me of this.m) { me.material._u.uKafa.value.copy(this.kafa); me.material._u.uBas.value = this.basGizle; }
    // kemik matrisleri
    this.kok.updateWorldMatrix(true, false); this.grup.updateMatrix(); this.grup.matrixWorld.multiplyMatrices(this.kok.matrixWorld, this.grup.matrix);
    const M = new THREE.Matrix4(), qq = Q();
    for (const nm of this.srk) { const r = R[nm]; M.compose(pos[nm], qq.copy(dq[nm]).multiply(r.q), r.s); r.b.matrixWorld.multiplyMatrices(this.grup.matrixWorld, M); }
  }
  elQ(s, f, nn) { return basisQ(f, nn).multiply(this.el0[s]); }

  ik(u, l, e, S, T, pole, pole0, pos, dq) {
    const R = this.R, n = x => 'Bip01 ' + x, u0 = R[n(u)].p, l0 = R[n(l)].p, e0 = R[n(e)].p;
    const a = u0.distanceTo(l0), b = l0.distanceTo(e0); let d = T.clone().sub(S), L = d.length(); const mx = (a + b) * .9985, mn = Math.abs(a - b) + .03;
    const dir = d.normalize(); const LL = Math.min(mx, Math.max(mn, L)); const E = S.clone().addScaledVector(dir, LL);
    const ca = (a * a + LL * LL - b * b) / (2 * a * LL), al = Math.acos(Math.min(1, Math.max(-1, ca)));
    const pd = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (pd.lengthSq() < 1e-6) pd.set(0, 0, 1); pd.normalize();
    const K = S.clone().addScaledVector(dir, Math.cos(al) * a).addScaledVector(pd, Math.sin(al) * a);
    const d0 = e0.clone().sub(u0).normalize(), p0 = (pole0 ? pole0.clone() : l0.clone().sub(u0)); p0.addScaledVector(d0, -p0.dot(d0)).normalize();
    const nrm = dir.clone().cross(pd), n0 = d0.clone().cross(p0);
    dq[n(u)] = basisQ(K.clone().sub(S), nrm).multiply(basisQ(l0.clone().sub(u0), n0).invert());
    dq[n(l)] = basisQ(E.clone().sub(K), nrm).multiply(basisQ(e0.clone().sub(l0), n0).invert());
    pos[n(u)] = S; pos[n(l)] = K; pos['_u'] = E;
  }
}
