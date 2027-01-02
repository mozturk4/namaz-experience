// Karakter: Microsoft Rocketbox (MIT) insan modelleri + model uzayında çözülen prosedürel IK iskelet sistemi.
// Bütün dönüşler, modelin A-duruşuna göre "model uzayı" farkı olarak tutulur (+Z ön, +X sol, +Y yukarı).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { modelYukle } from './model.js';
import { RIM, doku } from './ortam.js';
import { ortuYap } from './ortu.js';
import { takkeYap } from './takke.js';
import { POZAYAR } from './pozayar.js';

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
  erkek1: { ten: '#a06b4d', cins: 'e', lum: { body: [.43, 1], head: [1, .13] }, ad: { tr: 'Uzun gömlek ve takke', en: 'Long shirt and cap' }, renk: { ana: '#e9e4d8', ikinci: '#fbf9f2' }, ikinciAd: { tr: 'Takke', en: 'Cap' } },
  erkek2: { ten: '#ce9a83', cins: 'e', lum: { body: [.28, .0055], head: [1, 1] }, ad: { tr: 'Kazak ve pantolon', en: 'Sweater and trousers' }, renk: { ana: '#b9a78c', ikinci: '#2c2a28' }, ikinciAd: { tr: 'Pantolon', en: 'Trousers' } },
  kiz: { ten: '#cb8f68', cins: 'k', cocuk: 1, olcek: .69, lum: { body: [.063, 1], head: [1, .034] }, ad: { tr: 'Kız çocuk', en: 'Girl' }, renk: { ana: '#e8b0c3', ikinci: '#fff3e6' }, ikinciAd: { tr: 'Başörtüsü', en: 'Headscarf' } },
  oglan: { ten: '#cd9983', cins: 'e', cocuk: 1, olcek: .69, lum: { body: [.099, .139], head: [1, .66] }, ad: { tr: 'Erkek çocuk', en: 'Boy' }, renk: { ana: '#86b9d8', ikinci: '#ffffff' }, ikinciAd: { tr: 'Takke', en: 'Cap' } },
  kadin1: { ten: '#c5926f', cins: 'k', lum: { body: [.063, 1], head: [1, 1] }, ad: { tr: 'Uzun tunik ve başörtüsü', en: 'Long tunic and headscarf' }, renk: { ana: '#5b6a5a', ikinci: '#ece6da' }, ikinciAd: { tr: 'Başörtüsü', en: 'Headscarf' } },
  kadin2: { ten: '#c28c67', cins: 'k', lum: { body: [.0045, 1], head: [1, 1] }, ad: { tr: 'Ferace', en: 'Full-length robe' }, renk: { ana: '#3a3f52', ikinci: '#3a3f52' }, ikinciAd: null },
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

// ---------------------------------------------------------------- abdest duruşları: şadırvan taburesinde oturarak
// ölçüler (model uzayı, +z ön): tabure üstü y=.36, musluk ağzı [0,.80,.50], ayak taşı üstü y=.28, z=.36-.64
export const MUSLUK = [0, .80, .50];
export function abdestPozlar(P, d, kk, kadin) {
  const A = d.ankle, bacak = s => ({ p: [s * (kadin ? .145 : .165), A, .30], r: [0, s * 9, 0], toe: 0, pole: [s * (kadin ? .12 : .22), 1, 1] }), diz = { an: 'uyluk', p: [.015, kadin ? .135 : .085, .27], f: [-.12, -.12, 1], n: [0, -1, 0], pole: [1, -.2, -.6], curl: 14, spread: 3, thumb: 6 };
  const dik = { hip: [0, .455, -.03], pel: [6, 0, 0], sp: [4, 4, 4], nk: 6, hd: [6, 0, 0], goz: 12, l: bacak(1), r: bacak(-1), lh: diz, rh: diz, cla: 0 }, on = { ...dik, pel: [22, 0, 0], sp: [8, 8, 6], nk: 8, hd: [6, 0, 0], goz: 26 };
  const Y = (lh, rh, x = {}) => ({ ...on, lh, rh, ...x }), M = (p, f, n, x = {}) => ({ an: 'model', p, f, n, pole: [1, -.9, -.2], curl: 8, spread: 0, thumb: 5, ...x });
  const B = (p, f, n, x = {}) => ({ an: 'burun', p, f, n, pole: [1, -.8, .1], curl: 8, spread: 0, thumb: 4, ...x });
  P.abDur = dik;
  const avuc = M([.052, .685, .405], [-.18, .10, 1], [-.32, 1, -.05], { curl: 17 }); P.abSu = Y(avuc, avuc); // iki avuç bitişik, su dolar
  const tek = M([.030, .685, .405], [-.10, .10, 1], [-.12, 1, -.08], { curl: 20 }), bos = { ...diz, p: [.02, kadin ? .14 : .09, .24] }; P.abSuSag = Y(bos, tek, { pel: [22, 6, 0] }); P.abSuSol = Y(tek, bos, { pel: [22, -6, 0] });
  const ovus = (z, y) => M([.024, .70 + y, .40 + z], [-.10, -.10, 1], [-1, .1, 0], { curl: 7, thumb: 8 }); P.abEl = Y(ovus(.03, .012), ovus(-.025, -.012)); P.abEl2 = Y(ovus(-.025, -.012), ovus(.03, .012));
  const bas = { pel: [16, 0, 0], sp: [6, 6, 5], hd: [10, 0, 0], nk: 8, goz: 34 };
  P.abAgiz = Y(bos, B([.115, -.105, .050], [-1, .22, -.10], [.05, .55, -1], { curl: 26 }), bas);
  P.abBurun = Y(bos, B([.100, -.085, .052], [-.92, .50, -.12], [0, .35, -1], { curl: 24 }), bas);
  P.abBurunSol = Y(B([.088, -.100, .062], [-.62, .85, -.30], [-.25, .1, -1], { curl: 34, isaret: 1 }), bos, bas);
  const yz = (x, y, z) => B([x, y, z], [-.10, 1, -.16], [-.22, 0, -1], { curl: 9, pole: [1, -1, .1] }); P.abYuz = Y(yz(.052, -.075, .052), yz(.052, -.075, .052), bas); P.abYuz2 = Y(yz(.066, -.165, .030), yz(.066, -.165, .030), bas);
  const kol = M([.02, .70, .44], [-.05, .12, 1], [-.15, 1, -.1], { curl: 10, pole: [1, -.75, -.5] }), ov = z => ({ an: 'kol', p: [.075, .052, z], f: [-1, -.22, .22], n: [-.12, -1, 0], pole: [1, -.75, .35], curl: 30, spread: 0, thumb: 10 });
  P.abKolSag = Y(ov(.02), kol, { pel: [20, 8, 0] }); P.abKolSag2 = Y(ov(.97), kol, { pel: [20, 13, 0] }); P.abKolSol = Y(kol, ov(.02), { pel: [20, -8, 0] }); P.abKolSol2 = Y(kol, ov(.97), { pel: [20, -13, 0] });
  const tp = kk * .5, dk = { ...dik, pel: [10, 0, 0], goz: 20, hd: [14, 0, 0] }, b1 = B([.082, tp * 1.25, -.015], [-.42, .42, -.95], [-.15, -1, -.5], { pole: [1, -.2, .2] }), b2 = B([.088, tp * 1.42, -.10], [-.35, -.05, -1], [-.1, -1, .05], { pole: [1, -.1, .2] }); P.abBas = { ...dk, lh: b1, rh: b1, cla: 10 }; P.abBas2 = { ...dk, lh: b2, rh: b2, cla: 14 };
  const ku = y => B([.125 * (kk > .24 ? 1.12 : 1), -.115 + y, -.075], [-.22, 1, -.2], [-1, 0, 0], { curl: 30, isaret: 1, pole: [1, -.6, .3] }); P.abKulak = { ...dk, lh: ku(0), rh: ku(0), cla: 6 }; P.abKulak2 = { ...dk, lh: ku(.022), rh: ku(.022), cla: 6 };
  const en = x => B([.135 + x, -.05, -.13], [-.8, .05, -.75], [.35, .1, -1], { pole: [1, -.1, .5], curl: 8 }); P.abEnse = { ...dk, lh: en(0), rh: en(0), cla: 8, hd: [20, 0, 0] }; P.abEnse2 = { ...dk, lh: en(.03), rh: en(.03), cla: 8, hd: [20, 0, 0] };
  // ayak taşın üstünde, musluğun altında; bir el bileği tutar, öbür el parmak aralarını ovar
  const ayak = (sag, z) => { const s = sag ? -1 : 1, an = sag ? 'ayakR' : 'ayakL', e = (x, y, zz, f, n, o = {}) => ({ an, duz: 1, p: [x, y, zz], f, n, pole: [Math.sign(x) || s, .3, -.4], curl: 22, spread: 4, thumb: 8, ...o });
    const on2 = { p: [s * .05, .28 + A, .335], r: [0, s * 3, 0], toe: 0, pole: [s * .55, 1, .2] }, ar = { ...bacak(-s), p: [-s * .20, A, .22] };
    const ustte = e(-s * .055, .085, .005 + z, [s * .35, -.52, .78], [s * .2, -.85, -.5]), yanda = e(s * .075, .035, -.035 + z * .5, [-s * .45, -.55, .7], [-s * 1, -.2, .1]);
    return { ...on, hip: [0, .455, -.11], pel: [22, s * 8, 0], sp: [12, 12, 10], nk: 6, hd: [12, 0, 0], goz: 34, l: sag ? ar : on2, r: sag ? on2 : ar, lh: sag ? ustte : yanda, rh: sag ? yanda : ustte }; };
  P.abAyakSag = ayak(1, .055); P.abAyakSag2 = ayak(1, -.035); P.abAyakSol = ayak(0, .055); P.abAyakSol2 = ayak(0, -.035);
  for (const k in P) if (k.startsWith('ab')) for (const y of ['l', 'r']) P[k][y] = { ...P[k][y], q: P[k][y].q || eul(...P[k][y].r) };
}

// Bir pozdan diğerine giderken geçilecek ara pozlar (doğru iniş/kalkış sırası: diz → el → alın)
const dizli = p => ['otur', 'sehadet', 'selamSag', 'selamSol', 'secde', 'diz'].includes(p);
export function ara(a, b) {
  if (!dizli(a) && dizli(b)) return ['comel', 'diz'];
  const cok = p => p.startsWith('abAyak'); if ((cok(a) && dizli(b)) || (dizli(a) && b.startsWith('ab'))) return [];
  if (dizli(a) && !dizli(b)) return a === 'secde' ? ['diz', 'comel'] : ['diz', 'comel'];
  return [];
}
// parça süreleri (sn) ve uzuvların zaman pencereleri: g gövde, b baş, sol/sag eller, l/r bacaklar
const SN = { abSu: .8, abSuSag: .8, abSuSol: .8, abEl: .5, abEl2: .5, abAgiz: .8, abBurun: .8, abBurunSol: .75, abYuz: .8, abYuz2: .85, abKolSag: .75, abKolSag2: 1.0, abKolSol: .75, abKolSol2: 1.0, abBas: 1.1, abBas2: 1.2, abKulak: 1.1, abKulak2: .5, abEnse: 1.1, abEnse2: .8, abAyakSag: .7, abAyakSag2: .7, abAyakSol: .7, abAyakSol2: .7, abDur: 1.1, ruku: 1.75, kavme: 1.6, tekbir: 1.45, kiyam: 1.35, otur: 1.55, sehadet: .6, selamSag: 1.6, selamSol: 2.3, niyet: 1.2, secde: 1.45, gez: .8 };
const parcaSn = (a, b) => b === 'comel' ? (dizli(a) ? .95 : 1.0) : b === 'diz' ? (a === 'secde' ? 1.0 : a === 'comel' ? .8 : .85) : a === 'comel' ? 1.15 : a === 'diz' && b === 'secde' ? 1.2 : SN[b] || 1.2;
function pencere(a, b) {
  const w = { g: [0, .97], b: [0, .92], L: [.03, 1], R: [.03, 1], l: [0, .97], r: [0, .97] };
  if (b === 'ruku') Object.assign(w, { g: [.05, 1], b: [0, .8], L: [.02, .94], R: [.05, .97], l: [.05, 1], r: [.05, 1] });
  else if (a === 'ruku') Object.assign(w, { g: [0, .93], b: [.14, 1], L: [.04, 1], R: [.02, .98] });
  else if (b === 'secde' && !dizli(a)) Object.assign(w, { g: [0, .97], b: [.12, 1], L: [0, .90], R: [.02, .92], l: [0, .95], r: [.035, 1] });
  else if (b === 'secde') Object.assign(w, { g: [.05, .97], b: [.24, 1], L: [0, .74], R: [.03, .78], l: [.04, .96], r: [.04, .96] });
  else if (a === 'secde' && dizli(b)) Object.assign(w, { b: [0, .74], g: [.05, .96], L: [.12, .97], R: [.15, 1], l: [.05, .9], r: [.05, .9] });
  else if (dizli(a) && !dizli(b)) Object.assign(w, { b: [0, .92], g: [.03, .97], L: [.03, .97], R: [.05, 1], l: [.03, .96], r: [0, .92] });
  else if (a === 'tekbir') Object.assign(w, { L: [0, .84], R: [.13, 1] });
  else if (b === 'tekbir') Object.assign(w, { L: [0, .97], R: [.02, 1], b: [.05, .8] });
  return w;
}
const yumusak = x => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); }; // en az sarsıntılı geçiş
const OTURMA = { secde: .0022, otur: .006, kavme: .007, ruku: .005, kiyam: .003, tekbir: .003 }; // hareket sonunda küçük yerleşme

const lerp = (a, b, t) => a + (b - a) * t;
const lA = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));

export class Karakter {
  constructor(kok) { this.kok = kok; this.grup = new THREE.Group(); this.grup.rotation.y = Math.PI; kok.add(this.grup); this.uni = {}; this.kuyruk = []; this.a = this.b = 'niyet'; this.t = 1; this.hiz = 1; this.nefes = 0; this.konus = 0; this.sayac = 0; this.basGizle = 0; this.yuru = 0; }
  static loader = new GLTFLoader();
  static onbellek = {};

  static al(id, ilerleme) { return Karakter.onbellek[id] ||= modelYukle(Karakter.loader, new URL('assets/' + id + '.gltf.json', document.baseURI).href, ilerleme).catch(e => { delete Karakter.onbellek[id]; throw e; }); }
  // malzemeleri kurup dokuları kare kare ekran kartına yollar; eski karakter bu sırada ekranda kalır
  async hazirla(id, g, r, cam, sahne) {
    if (g._sicak) return; const l = []; g.scene.traverse(o => o.isSkinnedMesh && l.push(o)); const bek = () => new Promise(ok => requestAnimationFrame(ok)); const e = this.id, b = this.bilgi, un = this.uni; this.uni = {}; this.id = id; this.bilgi = AVATARLAR[id]; for (const me of l) this.malzeme(me); this.id = e; this.bilgi = b; this.uni = un;
    for (const me of l) for (const k of ['map', 'normalMap', 'roughnessMap']) { const t = me.material[k]; if (t) { try { await t.image.decode?.(); } catch { } r.initTexture(t); await bek(); } } const gr = new THREE.Group(); l.forEach(m => m._ana = m.parent); try { if (r.compileAsync) await Promise.race([r.compileAsync(g.scene, cam, sahne), new Promise(o => setTimeout(o, 2500))]); } catch { } g._sicak = 1;
  }
  async yukle(id, ilerleme) {
    const say = this.sira = (this.sira || 0) + 1;
    const g = await Karakter.al(id, ilerleme); if (this.isit && !g._sicak) await this.isit(id, g);
    if (say !== this.sira) return false;
    this.id = id; this.bilgi = AVATARLAR[id]; this.kadin = this.bilgi.cins === 'k'; this.cocuk = !!this.bilgi.cocuk; this.grup.scale.setScalar(this.bilgi.olcek || 1);
    this.grup.clear(); this.m = []; this.uni = {};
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
    // El tabanları
    this.el0 = {};
    for (const s of ['L', 'R']) {
      const f = p(s + ' Finger2').clone().sub(p(s + ' Hand')).normalize(), i = p(s + ' Finger1').clone().sub(p(s + ' Finger4')).normalize();
      const n = s === 'L' ? f.clone().cross(i) : i.clone().cross(f); this.el0[s] = basisQ(f, n).invert(); (this.el0n ||= {})[s] = { f, i, n: n.normalize() };
    }
    if (g._P) this.P = g._P; else { this.P = g._P = pozlar(this.kadin, this.d); if (this.cocuk && !this.kadin) for (const e of [this.P.tekbir.lh]) { e.p = [.16, -.045, .075]; } this.yolKur(this.b, this.b); this.t = 1; this.uydur(); }
    this.yolKur(this.b, this.b); this.t = 1;
    this.renk(this.renkler?.ana || this.bilgi.renk.ana, this.renkler?.ikinci || this.bilgi.renk.ikinci);
    if (id === 'oglan') { this.tk = g._tk ||= takkeYap(sk, this.m.find(m => m.material.name.split('.')[0] === 'head').geometry); this.grup.add(this.tk); } else this.tk = null;
    this.ort = null; if (id === 'kiz' || id === 'kadin1') { this.ort = g._ort ||= await ortuYap(id, sk, doku('kumas_n', 34, false)); if (say !== this.sira) return false; this.ort.material.color.set(this.renkler?.ikinci || this.bilgi.renk.ikinci); this.grup.add(this.ort); }
    for (const me of this.m) if (me.material.name.startsWith('opac')) me.visible = false; // saçak ve saç kartları kullanılmaz
    this.abdest(this.abd);
    this.guncelle(0);
    return true;
  }

  // abdestte kolları sıva, ayakları çıplak göster
  sivama(l, r) { for (const n in this.uni) this.uni[n].uSiv.value.set(l, r); }
  // beyaz küçük takke; abdestte baştan çıkar, altından saç görünür
  takke(var_) { const o = this.id === 'oglan'; if (this.tk) this.tk.visible = o && var_; for (const n in this.uni) if (n.startsWith('head')) this.uni[n].uTks.value = o ? 1 : this.id === 'erkek1' ? (var_ ? 2 : 3) : 0; }
  abdest(a) { this.abd = a; this.takke(!a); for (const n in this.uni) { const u = this.uni[n]; u.uAbd.value = a && n.startsWith('body') ? 1 : 0; ['L', 'R'].forEach((s, i) => { u.uE.value[i].copy(this.R['Bip01 ' + s + ' Forearm'].p); u.uW.value[i].copy(this.R['Bip01 ' + s + ' Hand'].p); }); } }
  malzeme(me) {
    const m = me.material; if (m._hazir) { m._u && (this.uni[m.name] = m._u); return; }
    m._hazir = 1; const nm = m.name.split('.')[0], L = this.bilgi.lum[nm] || [1, 1];
    m.metalness = 0; if (nm === 'body') m.side = THREE.DoubleSide; m.metalnessMap = m.roughnessMap; m.envMapIntensity = 1;
    for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = 8;
    if (m.normalScale) m.normalScale.setScalar(nm === 'body' ? 1.15 : .8);
    if (nm === 'opacity') { m.transparent = false; m.alphaTest = .42; m.side = THREE.DoubleSide; m.depthWrite = true; }
    const u = m._u = { uAna: { value: new THREE.Color() }, uIki: { value: new THREE.Color() }, uLum: { value: new THREE.Vector2(...L) }, uBas: { value: 0 }, uKafa: { value: V(0, 9, 0) }, uKis: { value: nm === 'head' ? 1 : .55 }, uSis: { value: 0 }, uMsk: { value: m.roughnessMap }, uTen: { value: new THREE.Color(this.bilgi.ten) }, uAbd: { value: 0 }, uSiv: { value: new THREE.Vector2(1, 1) }, uTks: { value: 0 }, uE: { value: [V(9, 9, 9), V(9, 9, 9)] }, uW: { value: [V(8, 9, 9), V(8, 9, 9)] } };
    this.uni[m.name] = u; m.name = nm;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u, RIM);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMod; varying vec2 vAb; varying vec3 vBd; uniform float uSis,uAbd,uTks; uniform vec2 uSiv; uniform vec3 uE[2],uW[2]; uniform sampler2D uMsk;')
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
 float tkV=0.; vec3 tkP=position;
 if(uTks>1.5 && texture2D(uMsk,uv).b>.35){ // yetişkin takkesi: 2 küçük ve yuvarlak, 3 çıkarılmış (saç kubbesi)
   float ca=.9397,sa=.342; vec3 q=position-vec3(.002,1.735,.010); vec3 f=vec3(q.x, q.y*ca-q.z*sa, q.z*ca+q.y*sa); if(f.y>-.03){ float sc=uTks>2.5?1.:1.03; vec3 e=vec3(.0885,.074,.105), b=uTks>2.5?vec3(.0868,.046,.1012):vec3(.0912,.060,.106), n=normalize(vec3(f.x,max(f.y,0.),f.z)/e), y=n*b; if(f.y<=.002) y.y-=uTks>2.5?.006:.004; vec3 z=vec3(y.x, y.y*ca+y.z*sa, y.z*ca-y.y*sa); tkP=vec3(.002,1.735,.010)+z; tkV=1.; vec3 m=normalize(n/b); objectNormal=vec3(m.x, m.y*ca+m.z*sa, m.z*ca-m.y*sa); } }`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
 if(tkV>.5) transformed=tkP;
 transformed += normal * uSis * step(.4, texture2D(uMsk, uv).b);
 vAb = vec2(-9.,1.); vBd = position;
 if(uAbd>.5){ // abdest: kollar dirsek üstüne sıvanır, ayaklar çıplak kalır
   int i = distance(position,uE[0]) < distance(position,uE[1]) ? 0 : 1; vec3 ax=uW[i]-uE[i]; float t=dot(position-uE[i],ax)/dot(ax,ax); vec3 d=position-uE[i]-ax*t; float l=length(d);
   float ks=mix(1.24,-.17,i==0?uSiv.x:uSiv.y);
   if(t>-.72 && t<1.25 && l<.17 && abs(position.x)>.2 && ks<1.2){ vAb.x=t-ks; float r=mix(.043,.027,clamp(t,0.,1.)); if(t>ks-.03 && (t<.9 || texture2D(uMsk, uv).r>.25)) transformed -= d*(1.-min(1.,r/max(l,.001))); else if(t<=ks-.03 && t>ks-.36) transformed += d/max(l,.001)*(.007+.006*sin((t-ks)*38.)); }
   vAb.y = position.y;
 }`)
        .replace('#include <skinning_vertex>', `#include <skinning_vertex>
          { float yy=transformed.y; transformed.y = yy<.012 ? .012*exp((yy-.012)/.03) + .001*sin(transformed.x*90.) : yy; } vMod=transformed;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vMod; varying vec2 vAb; varying vec3 vBd; uniform vec3 uTen; uniform float uAbd,uTks; float tenM=0.; uniform vec3 uAna,uIki,uKafa; uniform vec2 uLum; uniform float uBas,uKis;
        uniform vec3 uRimC,uRimD; vec3 gMask;`)
        .replace('#include <map_fragment>', `
          if(uBas>.5 && distance(vMod,uKafa)<.29) discard;
          #include <map_fragment>
          gMask = texture2D(roughnessMap, vMapUv).rgb;
          float lm=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
          vec3 c1=uAna*pow(clamp(lm/uLum.x,uLum.x<.02?.2:.05,1.8), uLum.x<.02?.35:.75), c2=uIki*pow(clamp(lm/uLum.y,uLum.y<.02?.25:.05,1.8), uLum.y<.02?.35:.75);
          diffuseColor.rgb=mix(diffuseColor.rgb,c1,gMask.r);
          diffuseColor.rgb=mix(diffuseColor.rgb,c2,gMask.b);
          if(uAbd>.5){ tenM=max(smoothstep(-.01,.01,vAb.x)*max(step(.02,gMask.r),step(vAb.x,1.16)), 1.-smoothstep(.088,.092,vAb.y)); float par=0.; if(vAb.y<.06 && vBd.z>.085){ float q=abs(fract((abs(vBd.x)-.012)/.0165)-.5); par=smoothstep(.40,.5,q)*smoothstep(.085,.115,vBd.z); } diffuseColor.rgb=mix(diffuseColor.rgb,uTen*(1.-.45*par),tenM); if(vAb.x>-.34 && vAb.x<0.) diffuseColor.rgb*=.80+.2*smoothstep(.0,.5,abs(fract(vAb.x*8.8)-.5)*2.); gMask*=1.-tenM; } if(uTks>.5 && uTks<1.5 && gMask.b>.5) discard; if(uTks>2.5 && gMask.b>.35){ diffuseColor.rgb=texture2D(map,vec2(.12+.06*sin(vBd.x*40.),.24+.6*(vBd.z+.1))).rgb*.75; gMask*=0.; }`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=normalize(mix(normal,nonPerturbedNormal,tenM));')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.;')
        .replace('#include <opaque_fragment>', `
          { // kumaşta kadife kenar ışığı, tende yumuşak ışık geçişi
            float cl=clamp(gMask.r+gMask.b,0.,1.); if(!gl_FrontFacing) outgoingLight+=reflectedLight.indirectDiffuse*2.2; vec3 vd=normalize(vViewPosition); float fr=pow(1.-clamp(dot(normal,vd),0.,1.),3.);
            outgoingLight += cl*fr*diffuseColor.rgb*.35*(reflectedLight.indirectDiffuse+reflectedLight.directDiffuse)/max(diffuseColor.rgb,vec3(.05));
            outgoingLight += (1.-cl)*uKis*vec3(.05,.014,.008)*(reflectedLight.indirectDiffuse+reflectedLight.directDiffuse)*(1.-fr);
            // kenar ışığı: arkadan ve üstten gelen ışık silueti ayırır
            vec3 rd=normalize((viewMatrix*vec4(uRimD,0.)).xyz); outgoingLight += uRimC*pow(1.-clamp(dot(normal,vd),0.,1.),2.8)*smoothstep(-.3,.5,dot(normal,rd))*(.25+.9*diffuseColor.rgb)*.8;
          }
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'krk4'; m.needsUpdate = true;
  }

  renk(ana, ikinci) {
    this.renkler = { ana, ikinci };
    for (const me of this.m || []) { const u = me.material._u; u.uAna.value.set(ana); u.uIki.value.set(ikinci); } if (this.ort) this.ort.material.color.set(ikinci);
  }

  // ---- hareket kuyruğu
  yolKur(a, b) { const K = [a, ...(a === b ? [] : ara(a, b)), b], S = K.slice(1).map((p, i) => a === b ? .01 : parcaSn(K[i], p) + (p.startsWith('abAyak') !== K[i].startsWith('abAyak') ? .9 : 0)), top = S.reduce((x, y) => x + y, 0); let z = 0; this.yol = { K, T: [0, ...S.map(x => (z += x) / top)], w: pencere(a, b), sn: top * (this.cocuk ? .92 : 1) }; this.a = a; this.b = b; this.t = 0; }
  araPoz(a, b, t) { this.kuyruk = []; this.yolKur(a, b); this.t = t; }
  git(p, aninda) {
    if (aninda) { this.kuyruk = []; this.yolKur(p, p); this.t = 1; this.bit = 9; return; }
    const son = this.kuyruk.length ? this.kuyruk[this.kuyruk.length - 1] : this.b; if (son === p) return; this.kuyruk.push(p); if (this.t >= 1) this.siradaki();
  }
  siradaki() { if (this.kuyruk.length) this.yolKur(this.b, this.kuyruk.shift()); }
  get mesgul() { return this.t < 1 || this.kuyruk.length > 0; }
  // kanal zamanı -> [parça, u, zaman]
  kanal(c) { const [a, b] = this.yol.w[c], t = this.t >= 1 ? 1 : yumusak((this.t - a) / (b - a)), T = this.yol.T; let i = 0; while (i < T.length - 2 && t > T[i + 1]) i++; return { i, u: (t - T[i]) / (T[i + 1] - T[i]), t }; }
  // anahtar pozlar arasında kesintisiz eğri (Hermite)
  egri(c, al) { const { i, u } = c, T = this.yol.T, n = T.length - 1, v = j => al(Math.max(0, Math.min(n, j))), a = v(i), b = v(i + 1), dt = T[i + 1] - T[i]; const dizi = Array.isArray(a), f = (a, b, p, q) => { if (n === 1) return a + (b - a) * u; const eg = (b - a) / dt; let m0 = i ? (b - p) / (T[i + 1] - T[i - 1]) : eg, m1 = i + 1 < n ? (q - a) / (T[i + 2] - T[i]) : eg; if (i && (b - a) * (a - p) <= 0) m0 *= .35; if (i + 1 < n && (q - b) * (b - a) <= 0) m1 *= .35; const u2 = u * u, u3 = u2 * u; return a * (2 * u3 - 3 * u2 + 1) + m0 * dt * (u3 - 2 * u2 + u) + b * (3 * u2 - 2 * u3) + m1 * dt * (u3 - u2); }; if (!dizi) return f(a, b, v(i - 1), v(i + 2)); const p = v(i - 1), q = v(i + 2); return a.map((_, k) => f(a[k], b[k], p[k], q[k])); }
  // gövde ölçülerine göre ince ayar: alın ve burun secdede yere değsin, rükûda sırt düz olsun
  uydur() {
    const Z = POZAYAR[this.id]; if (Z) { this.burun = V(...Z.bu); const S = this.P.secde; S.pel = [Z.sp, 0, 0]; S.hd = [Z.sh, 0, 0]; S.lh = S.rh = { ...S.lh, p: [S.lh.p[0], .034, Z.ez] }; if (Z.rp) this.P.ruku.pel = [Z.rp, 0, 0]; abdestPozlar(this.P, this.d, Z.kk, this.kadin); return; }
    this.burun = V(0, 1.6, .1); const g = this.m.find(m => m.material.name.split('.')[0] === 'head').geometry.attributes.position, hb = this.R['Bip01 Head'].p; let bu = V(0, 0, -9), al = V(0, 0, -9), top = 0; const v = V(); for (let i = 0; i < g.count; i++) { v.fromBufferAttribute(g, i); if (Math.abs(v.x) < .03) { if (v.y > hb.y - .02 && v.z > bu.z && v.y < hb.y + .12) bu.copy(v); top = Math.max(top, v.y); } } const ly = bu.y + (top - bu.y) * .42; for (let i = 0; i < g.count; i++) { v.fromBufferAttribute(g, i); if (Math.abs(v.x) < .03 && Math.abs(v.y - ly) < .02 && v.z > al.z) al.copy(v); }
    this.burun = bu.clone();
    const yer = p => p.clone().sub(hb).applyQuaternion(this.kafaQ).add(this.pos['Bip01 Head']), olc = p => { this.git(p, 1); this.guncelle(0, 1); }; const S = this.P.secde;
    for (let n = 0; n < 26; n++) { olc('secde'); const a = yer(al), b = yer(bu), en = Math.min(a.y, b.y); S.pel[0] += Math.max(-5, Math.min(5, (en - .010) * 90)); S.hd[0] += Math.max(-4, Math.min(4, (a.y - b.y - .004) * 90)); } S.pel[0] = Math.min(128, S.pel[0]);
    olc('secde'); const z = yer(al).z; const e = { ...S.lh, p: [S.lh.p[0], .034, z - (this.kadin ? .05 : .075)] }; S.lh = S.rh = e;
    if (!this.kadin) for (let n = 0; n < 18; n++) { olc('ruku'); const h = this.pos['Bip01 Pelvis'].y, o = this.pos['Bip01 Neck'].y; this.P.ruku.pel[0] += Math.max(-4, Math.min(4, (o - h - .015) * 70)); }
    this.ayar = { bu: bu.toArray().map(x => +x.toFixed(4)), sp: +S.pel[0].toFixed(2), sh: +S.hd[0].toFixed(2), ez: +e.p[2].toFixed(3), rp: this.kadin ? 0 : +this.P.ruku.pel[0].toFixed(2), kk: +(top - bu.y).toFixed(3) }; abdestPozlar(this.P, this.d, this.ayar.kk, this.kadin);
  }

  guncelle(dt, sabit) {
    if (!this.R) return;
    this.sayac += dt;
    const once = this.t; if (this.t < 1) { this.t = Math.min(1, this.t + dt * this.hiz / this.yol.sn); if (this.t >= 1) { this.bit = 0; if (this.kuyruk.length) this.siradaki(); } } else this.bit = (this.bit || 0) + dt;
    const Y = this.yol.K.map(p => this.P[p]), cg = this.kanal('g'), cb = this.kanal('b'), al = (c, k, z) => this.egri(c, j => Y[j][k] ?? z);
    const uz = (c, k) => ({ p: this.egri(c, j => Y[j][k].p), q: Y[c.i][k].q.clone().slerp(Y[c.i + 1][k].q, Math.min(1, Math.max(0, c.u))), toe: lerp(Y[c.i][k].toe, Y[c.i + 1][k].toe, c.u), pole: this.egri(c, j => Y[j][k].pole) });
    const K = { hip: al(cg, 'hip'), pel: al(cg, 'pel'), sp: al(cg, 'sp'), cla: al(cg, 'cla', 0), nk: al(cb, 'nk', 0), nky: al(cb, 'nky', 0), hd: al(cb, 'hd'), goz: al(cb, 'goz', 0), l: uz(this.kanal('l'), 'l'), r: uz(this.kanal('r'), 'r') };
    if (!sabit) { // canlılık: ağırlık aktarımı, yerleşme, ufak baş oynaması
      const z = this.sayac, ay = Math.max(0, 1 - Math.abs(K.pel[0]) / 25) * (K.hip[1] > .6 ? 1 : .35) * (this.yuru ? 0 : 1), a = Math.sin(z * .47) + .5 * Math.sin(z * 1.13 + 1), c = Math.sin(z * .39 + 2) + .4 * Math.sin(z * .97); K.hip[0] += .0065 * a * ay; K.hip[2] += .004 * c * ay; K.pel[2] -= .45 * a * ay; K.pel[1] += .5 * c * ay; K.sp[0] += .35 * c * ay; K.hd[1] += .5 * Math.sin(z * .31 + .6) * ay; K.hd[2] += .3 * a * ay;
      const o = OTURMA[this.b]; if (o && this.t >= 1 && this.bit < 1.6) { const e = Math.exp(-4.2 * this.bit) * Math.sin(this.bit * 9.5); K.hip[1] -= o * e; if (this.b !== 'secde') { K.sp[1] += o * 210 * e; K.hd[0] += o * 160 * e; } }
      // çömelirken dizler ayrı ayrı yere iner: kalça hafifçe yana kayar
      if (this.yol.K.length > 2 && this.t < 1) { const y = Math.sin(Math.PI * cg.t); K.hip[0] += .018 * y * y; K.pel[2] -= 2.2 * y * y; }
    }
    const R = this.R, pos = {}, dq = {}, n = x => 'Bip01 ' + x, ps = x => R[n(x)].p;
    const nf = sabit ? 0 : Math.sin(this.sayac * 1.55), sal = sabit ? 0 : Math.sin(this.sayac * .7);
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
    for (const s of Y.some(y => y.lh.an === 'kol') ? ['R', 'L'] : ['L', 'R']) {
      const sg = s === 'L' ? 1 : -1, ch = this.kanal(s), hk = s === 'L' ? 'lh' : 'rh', ka = Y[ch.i][hk], kb = Y[ch.i + 1][hk], t = Math.min(1, Math.max(0, ch.u));
      const cq = fk(s + ' Clavicle', s3q.clone().multiply(eul(0, 0, sg * (K.cla + nf * .5))));
      const S = ps(s + ' UpperArm').clone().sub(ps(s + ' Clavicle')).applyQuaternion(cq).add(pos[n(s + ' Clavicle')]);
      const coz = (h) => {
        const sx = h.duz ? 1 : sg, p = V(h.p[0] * sx, h.p[1], h.p[2]), f = V(h.f[0] * sx, h.f[1], h.f[2]), nn = V(h.n[0] * sx, h.n[1], h.n[2]), po = V(h.pole[0] * sx, h.pole[1], h.pole[2]);
        let q = null, o = null;
        if (h.an === 'chest') { q = s3q; o = pos[n('Spine2')].clone(); }
        else if (h.an === 'headless') { q = s3q; o = ps('Head').clone().add(V(0, .055, 0)).sub(ps('Spine2')).applyQuaternion(s3q).add(pos[n('Spine2')]); }
        else if (h.an === 'burun') { q = hq; o = this.burun.clone().sub(ps('Head')).applyQuaternion(hq).add(pos[n('Head')]); }
        else if (h.an === 'ayakL' || h.an === 'ayakR') { o = pos[n(h.an.slice(4) + ' Foot')].clone(); }
        else if (h.an === 'kol') { const k2 = s === 'L' ? 'R' : 'L', bl = pos[n(k2 + ' Hand')], di = pos[n(k2 + ' Forearm')]; if (bl && di) { o = bl.clone().lerp(di, Math.max(0, p.z)); if (p.z < 0) o.addScaledVector(bl.clone().sub(di).normalize(), -p.z); } else o = V(0, 1, .3); p.z = 0; }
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
      const cz = Y.map(y => coz(y[hk])), a = cz[ch.i], b = cz[ch.i + 1], Tg = V(...this.egri(ch, j => cz[j].p.toArray()));
      // el yay çizerek gider, gövdenin içinden geçmez
      const uzk = cz[0].p.distanceTo(cz[cz.length - 1].p), yay = this.t < 1 ? Math.sin(Math.PI * ch.t) * Math.min(.085, uzk * .2 + .012) : 0; Tg.add(V(sg * yay * .6, 0, yay).applyQuaternion(s3q));
      const hqn = a.q.clone().slerp(b.q, t), po = a.po.clone().lerp(b.po, t);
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
        let c = curl * (1 + .12 * (i - 1)) + (sabit ? 0 : .7 * Math.sin(this.sayac * .8 + i * 1.3 + sg)); if (is && i === 1) c = lerp(c, 2, is);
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
      if (nm.endsWith('MJaw')) q = q.clone().multiply(rx(kon * 5 + (this.id === 'kadin2' ? -2.5 : -4)));
      if (/ [LR]Eye$/.test(nm)) q = q.clone().multiply(rx(K.goz * .75));
      dq[nm] = q; pos[nm] = r.p.clone().sub(R[r.par].p).applyQuaternion(dq[r.par]).add(pos[r.par]);
      if (nm.endsWith('MouthCorner')) { const z = this.cocuk ? 1.05 : .85; pos[nm].add(V((nm.includes(' L') ? 1 : -1) * .0035 * z, .0055 * z, -.0015 * z).applyQuaternion(q)); }
      if (nm.endsWith('BlinkTop')) pos[nm].add(V(0, -.0105 * kapak, .0006).applyQuaternion(q));
    }
    this.kafa = pos[n('Head')].clone().add(V(0, .07, .03).applyQuaternion(hq)); this.kafaQ = hq; this.pos = pos;
    if (this.ort) this.ort.visible = !this.basGizle;
    if (this.tk) this.tk.visible = this.id === 'oglan' && !this.abd && !this.basGizle;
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
