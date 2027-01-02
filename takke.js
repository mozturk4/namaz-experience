// Erkek çocuk takkesi: saçın üstüne birebir oturan küçük, beyaz, örgü başlık. Baş kemiğine bağlıdır.
import * as THREE from 'three';
let dokuT;
const doku = () => dokuT ||= (() => {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, 1024, 512);
  g.strokeStyle = 'rgba(120,118,108,.28)'; g.lineWidth = 2.5; for (let y = 6; y < 420; y += 13) { g.beginPath(); for (let x = 0; x <= 1024; x += 8) g.lineTo(x, y + (x / 8 % 2 ? 6 : 0)); g.stroke(); }
  g.fillStyle = 'rgba(120,118,108,.34)'; for (const y of [300, 330, 360]) for (let i = 0; i < 64; i++) { g.beginPath(); g.ellipse(8 + i * 16 + (y === 330 ? 8 : 0), y, 4, 6, 0, 0, 7); g.fill(); }
  g.fillStyle = '#fffefa'; g.fillRect(0, 428, 1024, 84); g.fillStyle = 'rgba(120,118,108,.22)'; for (let x = 0; x < 1024; x += 8) g.fillRect(x, 428, 2, 84); g.fillRect(0, 426, 1024, 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
})();
// saç: baş ağının geometrisi; modelin kendi başlığına ait yüzler uv'lerinden ayıklanır
export function takkeYap(sk, sac) {
  const N = 56, M = 12, son = 79 * Math.PI / 180, egim = -.22, O = new THREE.Vector3(0, 1.668, .012), p = sac.attributes.position, u = sac.attributes.uv, ix = sac.index, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), H = new THREE.Vector3(), ray = new THREE.Ray(O.clone(), new THREE.Vector3()), T = [];
  for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if (Math.min(p.getY(a), p.getY(b), p.getY(c)) < 1.66 || (u.getX(a) > .62 && u.getY(a) > .68)) continue; T.push([A.fromBufferAttribute(p, a).clone(), B.fromBufferAttribute(p, b).clone(), C.fromBufferAttribute(p, c).clone()]); }
  const yon = (i, j) => { const f = i / N * Math.PI * 2, t = son * (1 - j / M), d = new THREE.Vector3(Math.sin(f) * Math.sin(t), Math.cos(t), Math.cos(f) * Math.sin(t)); return d.applyAxisAngle(new THREE.Vector3(1, 0, 0), egim); };
  let r = []; for (let j = 0; j <= M; j++) { r[j] = []; for (let i = 0; i < N; i++) { ray.direction.copy(yon(i, j)); let e = 0; for (const [a, b, c] of T) if (ray.intersectTriangle(a, b, c, false, H)) e = Math.max(e, H.distanceTo(O)); r[j][i] = e || .103; } }
  for (let k = 0; k < 4; k++) r = r.map((s, j) => s.map((v, i) => (j > 3 ? Math.max : (a, b) => b)(v, (v * 2 + s[(i + 1) % N] + s[(i + N - 1) % N] + (r[j - 1] || s)[i] + (r[j + 1] || s)[i]) / 6)));
  const P = [], U = [], I = []; for (let j = -1; j <= M; j++) for (let i = 0; i <= N; i++) { const k = Math.max(0, j), d = yon(i, k), q = r[k][i % N] + (j < 0 ? -.003 : .0045); P.push(O.x + d.x * q, O.y + d.y * q - (j < 0 ? .002 : 0), O.z + d.z * q); U.push(i / N, k / M); }
  for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) { const k = j * (N + 1) + i, m = k + N + 1; I.push(k, k + 1, m, k + 1, m + 1, m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const n = g.attributes.normal; for (let j = 0; j <= M + 1; j++) { const a = j * (N + 1), b = a + N; A.fromBufferAttribute(n, a).add(B.fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, ...A); n.setXYZ(b, ...A); }
  const b = sk.bones.findIndex(x => x.name.replace(/_/g, ' ') === 'Bip01 Head'), s = P.length / 3, si = new Uint16Array(s * 4), sw = new Float32Array(s * 4); for (let i = 0; i < s; i++) { si[i * 4] = b; sw[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  const m = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial({ roughness: .92, side: THREE.DoubleSide, map: doku() })); m.bind(sk, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; return m;
}
