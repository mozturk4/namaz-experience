// Gömülü tamponlu glTF (JSON) dosyasını bellekte GLB'ye çevirip GLTFLoader'a verir; dokular ayrı görsel dosyalarıdır.
export async function modelYukle(loader, url, ilerleme) {
  const y = await fetch(url); if (!y.ok) throw new Error('model ' + y.status); const parca = []; let n = 0;
  if (y.body?.getReader) { const o = y.body.getReader(); for (;;) { const { done, value } = await o.read(); if (done) break; parca.push(value); n += value.length; ilerleme?.({ loaded: n }); } } else parca.push(new Uint8Array(await y.arrayBuffer()));
  const g = JSON.parse(await new Blob(parca).text()), s = atob(g.buffers[0].uri.split(',')[1]), bin = new Uint8Array(Math.ceil(s.length / 4) * 4); for (let i = 0; i < s.length; i++) bin[i] = s.charCodeAt(i); delete g.buffers[0].uri;
  let j = new TextEncoder().encode(JSON.stringify(g)); if (j.length % 4) { const k = new Uint8Array(Math.ceil(j.length / 4) * 4).fill(32); k.set(j); j = k; }
  const t = new ArrayBuffer(28 + j.length + bin.length), d = new DataView(t), u = new Uint8Array(t); [0x46546c67, 2, t.byteLength, j.length, 0x4e4f534a].forEach((v, i) => d.setUint32(i * 4, v, true)); u.set(j, 20); d.setUint32(20 + j.length, bin.length, true); d.setUint32(24 + j.length, 0x004e4942, true); u.set(bin, 28 + j.length);
  return loader.parseAsync(t, new URL('.', url).href);
}
