// Başörtüsü ve bone: çevrimdışı hazırlanmış dökümlü kumaş; baş, boyun ve omuz kemiklerine bağlıdır.
import * as THREE from 'three';
const ac = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
export async function ortuYap(ad, sk, kumas) {
  const o = await (await fetch(new URL(`./assets/ortu_${ad}.json`, import.meta.url))).json(), g = new THREE.BufferGeometry(), q = new Uint16Array(ac(o.p)), p = new Float32Array(o.n * 3), c = new Uint8Array(ac(o.c)), kt = new Uint8Array(ac(o.k)), cl = new Float32Array(o.n * 3);
  for (let i = 0; i < o.n; i++) { for (let j = 0; j < 3; j++) p[i * 3 + j] = o.lo[j] + q[i * 3 + j] * o.ol; const a = (c[i] / 200) ** 1.4 * (kt[i] ? .74 : 1); cl.set([a, a, a], i * 3); }
  const w = new Uint8Array(ac(o.w)); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(ac(o.uv)), 2)); g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(new Uint8Array(ac(o.s))), 4));
  const sw = new Float32Array(o.n * 4); for (let i = 0; i < o.n; i++) { const t = w[i * 4] + w[i * 4 + 1] + w[i * 4 + 2] + w[i * 4 + 3]; for (let j = 0; j < 4; j++) sw[i * 4 + j] = w[i * 4 + j] / t; } g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(ac(o.i)), 1)); g.computeVertexNormals();
  // boylam dikişinde normaller zaten ortak köşelerden gelir
  const m = new THREE.SkinnedMesh(g, new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .74, sheen: .35, sheenRoughness: .5, sheenColor: '#ffffff', normalMap: kumas, normalScale: new THREE.Vector2(.18, .18) })); m.bind(sk, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; return m;
}
