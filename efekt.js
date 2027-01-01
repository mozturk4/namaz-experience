// Görsel efektler: hacimsel sis ve ışık, düzlemsel yansıma, parçacıklar.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { G, YU } from './ortam.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Güneşin gölge haritasından "bu nokta ışık alıyor mu" sorusu; sis ve tozlar birlikte kullanır
const GOLGE = `uniform sampler2D tGolge; uniform mat4 uGM; uniform float uGVar,uDis;
#include <packing>
float isikta(vec3 p){ if(uGVar<.5) return uDis; vec4 q=uGM*vec4(p,1.); vec3 c=q.xyz/q.w; if(c.x<.002||c.x>.998||c.y<.002||c.y>.998||c.z>1.) return uDis; return step(c.z-.0012,unpackRGBAToDepth(texture2D(tGolge,c.xy))); }`;
const golgeU = () => ({ tGolge: { value: null }, uGM: { value: new THREE.Matrix4() }, uGVar: { value: 0 }, uDis: { value: 0 } });
const golgeYaz = (u, ort) => { const s = ort.gunes.shadow, v = !!s.map && ort.gunes.intensity > .01; u.uGVar.value = v ? 1 : 0; u.tGolge.value = v ? s.map.texture : null; u.uGM.value.copy(s.matrix); u.uDis.value = ort.o?.tur === 'doga' ? .75 : 0; };

// ---- hacimsel sis ve ışık: kameradan her piksele yürüyüp sisin aldığı ışığı toplar
class SisPass extends Pass {
  constructor(h) { super(); this.h = h; this.needsSwap = false; }
  render(r, yaz, oku) {
    const h = this.h, u = h.u, c = h.cam, o = h.ort; h.derin = oku.depthTexture; u.tD.value = h.derin; u.uIP.value.copy(c.projectionMatrixInverse); u.uCW.value.copy(c.matrixWorld); u.uC.value.copy(c.position); golgeYaz(u, o);
    const a = r.autoClear; r.setRenderTarget(h.rt); r.autoClear = false; r.clear(); h.fs.material = h.m; h.fs.render(r); r.autoClear = a;
  }
  setSize(w, h) { const k = this.h.oran; this.h.rt.setSize(Math.max(2, w * k | 0), Math.max(2, h * k | 0)); this.h.b.uP.value.set(1 / this.h.rt.width, 1 / this.h.rt.height); }
}
class SisBirlestir extends Pass {
  constructor(h) { super(); this.h = h; }
  render(r, yaz, oku) { const h = this.h, b = h.b; b.tA.value = oku.texture; b.tS.value = h.rt.texture; b.tD.value = h.derin; b.uN.value = h.cam.near; b.uF.value = h.cam.far; r.setRenderTarget(this.renderToScreen ? null : yaz); h.fs.material = h.bm; h.fs.render(r); }
}
export class Hacim {
  constructor(cam, ort, q) {
    this.cam = cam; this.ort = ort; this.oran = q > 1 ? .5 : .34; this.fs = new FullScreenQuad(); this.rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
    const u = this.u = { ...golgeU(), tD: { value: null }, uIP: { value: new THREE.Matrix4() }, uCW: { value: new THREE.Matrix4() }, uC: { value: V(0, 0, 0) }, uSd: { value: V(0, 1, 0) }, uSr: { value: new THREE.Color() }, uOr: { value: new THREE.Color() }, uYog: { value: .02 }, uDus: { value: .2 }, uMax: { value: 20 }, uZaman: G.uZaman, uGr: { value: .5 }, uOlc: { value: 1 } };
    const tam = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
    this.m = new THREE.ShaderMaterial({ uniforms: u, defines: { ADIM: q > 1 ? 30 : 15 }, depthTest: false, depthWrite: false, vertexShader: tam, fragmentShader: `varying vec2 vUv; uniform sampler2D tD; uniform mat4 uIP,uCW; uniform vec3 uC,uSd,uSr,uOr; uniform float uYog,uDus,uMax,uZaman,uGr,uOlc;
${GOLGE}
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){
  float z=texture2D(tD,vUv).r; vec4 p=uIP*vec4(vUv*2.-1.,z*2.-1.,1.); vec3 w=(uCW*vec4(p.xyz/p.w,1.)).xyz, d=w-uC; float L=length(d); d/=L; L=min(L,uMax);
  float ig=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))), dx=L/float(ADIM), T=1.; vec3 S=vec3(0.);
  float ct=dot(d,uSd), g=uGr, faz=.0796*(1.-g*g)/pow(max(1.+g*g-2.*g*ct,.02),1.5)+.03;
  for(int i=0;i<ADIM;i++){ vec3 q=uC+d*(float(i)+ig)*dx; vec3 k=q*uOlc+vec3(uZaman*.05,-uZaman*.012,uZaman*.035); float yo=uYog*exp(-max(q.y,0.)*uDus)*(.35+1.3*mix(n3(k),n3(k*2.7+4.),.35)); float e=yo*dx; S+=T*e*(uSr*faz*isikta(q)+uOr); T*=exp(-e); }
  gl_FragColor=vec4(S,T); }` });
    const b = this.b = { tA: { value: null }, tS: { value: null }, tD: { value: null }, uP: { value: new THREE.Vector2() }, uN: { value: .1 }, uF: { value: 100 } };
    this.bm = new THREE.ShaderMaterial({ uniforms: b, depthTest: false, depthWrite: false, vertexShader: tam, fragmentShader: `varying vec2 vUv; uniform sampler2D tA,tS,tD; uniform vec2 uP; uniform float uN,uF;
float dz(vec2 u){ float z=texture2D(tD,u).r; return uN*uF/(uF-z*(uF-uN)); }
void main(){ float z0=dz(vUv), ag=0.; vec4 s=vec4(0.); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 u=vUv+vec2(float(x),float(y))*uP; float w=exp(-abs(dz(u)-z0)/(z0*.06+.02))*(x==0&&y==0?1.:.7)+1e-4; s+=texture2D(tS,u)*w; ag+=w; } s/=ag; vec4 c=texture2D(tA,vUv); gl_FragColor=vec4(c.rgb*s.a+s.rgb,c.a); }` });
    this.sis = new SisPass(this); this.birles = new SisBirlestir(this);
  }
  guncelle() { // ortama ve saate göre sisin yoğunluğu ve rengi
    const o = this.ort, u = this.u, id = o.id, t = o.o.tur, s = o.gunes, kiz = o.kiz || 0; u.uSd.value.copy(t === 'doga' ? s.position : o.sd).normalize(); u.uSr.value.copy(s.color).multiplyScalar(s.intensity);
    if (t === 'cami') { u.uYog.value = .021; u.uDus.value = .03; u.uMax.value = 62; u.uOlc.value = .16; u.uGr.value = .52; u.uSr.value.multiplyScalar(2.6); u.uOr.value.copy(G.uGun.value).multiplyScalar(.028).add(TMP.copy(G.uLamba.value).multiplyScalar(.05)); }
    else if (t === 'ev') { u.uYog.value = .05; u.uDus.value = .05; u.uMax.value = 12; u.uOlc.value = .9; u.uGr.value = .45; u.uSr.value.multiplyScalar(1.5); u.uOr.value.copy(G.uGun.value).multiplyScalar(.010).add(TMP.copy(G.uLamba.value).multiplyScalar(.018)); }
    else { const a = id === 'sadirvan'; u.uYog.value = a ? .010 : ({ orman: .017, nehir: .011, cayir: .007, dag: .0018 }[id] || .008) * (1 + kiz * .8 + o.gece * .4); u.uDus.value = a ? .12 : { orman: .16, nehir: .55, cayir: .5, dag: .22 }[id] || .3; u.uMax.value = a ? 50 : 70; u.uOlc.value = a ? .2 : .22; u.uGr.value = .62; u.uSr.value.multiplyScalar(id === 'orman' ? 2.4 : 1.2); const f = this.ort.scene.fog; u.uOr.value.copy(f ? f.color : TMP.set(0, 0, 0)).multiplyScalar(a ? .45 : .62); }
  }
  dispose() { this.rt.dispose(); this.m.dispose(); this.bm.dispose(); this.fs.dispose(); }
}
const TMP = new THREE.Color();

// ---- düzlemsel yansıma: sahne zeminin altından aynalanmış bir kamerayla çizilir, pürüze göre bulanıklaşır
const bos = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); bos.needsUpdate = true;
export class Yansima {
  constructor(q) { this.oran = q > 1 ? .6 : .4; this.rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: q > 1 ? 2 : 0 }); this.c = new THREE.PerspectiveCamera(); this.pl = new THREE.Plane(); this.q4 = new THREE.Vector4(); YU.uYa.value = bos; YU.uYk.value = 0; }
  boy(w, h) { this.rt.setSize(Math.max(2, w * this.oran | 0), Math.max(2, h * this.oran | 0)); }
  duzlem(ort) { const i = ort.id; return ort.o.tur === 'ev' || i === 'sadirvan' ? .002 : i === 'nehir' ? -.52 : null; }
  ciz(r, sc, cam, ort) {
    const y = this.duzlem(ort); YU.uYk.value = 0; YU.uYa.value = bos; if (y === null || cam.position.y < y + .02) return; const c = this.c;
    // y=düzlem etrafında aynalama; sağ-sol çevrimi için görüntü x'te ters döner
    const p = cam.position, f = V(0, 0, -1).applyQuaternion(cam.quaternion), u = V(0, 1, 0).applyQuaternion(cam.quaternion); c.position.set(p.x, 2 * y - p.y, p.z); f.y *= -1; u.y *= -1; c.up.copy(u).multiplyScalar(1); c.lookAt(c.position.clone().add(f)); c.updateMatrixWorld(); c.near = cam.near; c.far = cam.far; c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrix.elements[8] *= -1; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    YU.uYM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // düzlemin altını kes (eğik yakın düzlem)
    this.pl.set(V(0, 1, 0), -(y + .004)).applyMatrix4(c.matrixWorldInverse); const P = c.projectionMatrix, e = P.elements, cp = this.q4.set(this.pl.normal.x, this.pl.normal.y, this.pl.normal.z, this.pl.constant), qx = (Math.sign(cp.x) + e[8]) / e[0], qy = (Math.sign(cp.y) + e[9]) / e[5], qw = (1 + e[10]) / e[14]; cp.multiplyScalar(2 / (qx * cp.x + qy * cp.y - cp.z + qw * cp.w)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w; c.projectionMatrixInverse.copy(P).invert();
    const sa = r.shadowMap.autoUpdate, h = ort.huz?.visible; r.shadowMap.autoUpdate = false; if (ort.huz) ort.huz.visible = false; r.setRenderTarget(this.rt); r.clear(); r.render(sc, c); r.setRenderTarget(null); r.shadowMap.autoUpdate = sa; if (ort.huz) ort.huz.visible = h;
    YU.uYa.value = this.rt.texture; YU.uYk.value = 1;
  }
  dispose() { this.rt.dispose(); YU.uYk.value = 0; YU.uYa.value = bos; }
}

// ---- parçacıklar: kameranın çevresinde dönen kutuda, tamamı ekran kartında hareket eder
const TUR = { toz: 0, polen: 1, yaprak: 2, kar: 3, ates: 4 };
export class Parcacik {
  constructor(sc, q) { this.sc = sc; this.q = q; this.l = []; this.g = new THREE.Group(); sc.add(this.g); }
  yap(tip, n, kutu, boy) {
    const g = new THREE.BufferGeometry(), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('tohum', new THREE.BufferAttribute(a, 4)); const t = TUR[tip], top = t === 2 || t === 3;
    const u = { ...golgeU(), uZaman: G.uZaman, uKutu: { value: kutu }, uBoy: { value: boy }, uEk: { value: 800 }, uR: { value: new THREE.Color() }, uRo: { value: new THREE.Color() }, uGuc: { value: 1 } };
    const m = new THREE.ShaderMaterial({ uniforms: u, defines: { TIP: t }, transparent: true, depthWrite: false, blending: top ? THREE.NormalBlending : THREE.AdditiveBlending, vertexShader: `attribute vec4 tohum; uniform float uZaman,uBoy,uEk; uniform vec3 uKutu; varying float vI,vA; varying vec4 vT;
${GOLGE}
void main(){ vT=tohum; float z=uZaman, f=tohum.w*6.283; vec3 h=vec3(0.);
#if TIP==0
 h=vec3(sin(z*.13+f)*.25+z*.012,sin(z*.17+f*2.)*.18-z*.008,cos(z*.11+f*1.7)*.25);
#elif TIP==1
 h=vec3(z*.16+sin(z*.5+f)*.3,sin(z*.37+f*2.)*.35,z*.05+cos(z*.41+f)*.3);
#elif TIP==2
 h=vec3(z*.22+sin(z*1.1+f)*.45,-z*(.42+tohum.w*.3),cos(z*.9+f*1.3)*.45);
#elif TIP==3
 h=vec3(z*.28+sin(z*.7+f)*.3,-z*(.38+tohum.w*.3),cos(z*.6+f)*.3);
#else
 h=vec3(sin(z*.31+f)*1.3+sin(z*.83+f*3.)*.3,sin(z*.43+f*2.)*.35,cos(z*.27+f*1.4)*1.3);
#endif
 vec3 mr=vec3(cameraPosition.x,uKutu.y*.5,cameraPosition.z); vec3 p=mod(tohum.xyz*uKutu+h-mr+uKutu*.5,uKutu)-uKutu*.5+mr; vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q;
 vec3 k=abs((p-mr)/uKutu)*2.; vA=(1.-smoothstep(.75,1.,max(k.x,k.z)))*smoothstep(.25,.7,-q.z); vI=isikta(p);
#if TIP==4
 vA*=pow(.5+.5*sin(z*(1.1+tohum.w)+f*5.),3.);
#endif
 gl_PointSize=max(1.5,uBoy*(.5+tohum.w)*uEk/max(.3,-q.z)); }`, fragmentShader: `uniform vec3 uR,uRo; uniform float uGuc,uZaman; varying float vI,vA; varying vec4 vT;
void main(){ vec2 c=gl_PointCoord*2.-1.; float a; vec3 r=uRo+uR*vI;
#if TIP==2
 float d=uZaman*(1.+vT.w*1.6)+vT.w*40.; c=mat2(cos(d),sin(d),-sin(d),cos(d))*c; c.y/=max(.18,abs(sin(d*.8))); a=step(abs(c.x)+c.y*c.y*.0,.52*(1.-c.y*c.y))*step(abs(c.y),1.); if(a<.5) discard; r*=mix(vec3(.55,.30,.07),vec3(.34,.42,.10),vT.x)*(.8+.4*step(.05,abs(c.x)));
#elif TIP==4
 float l=dot(c,c); a=exp(-l*9.)+.25*exp(-l*2.5)*(1.-l); if(l>1.) discard; r=uR;
#else
 float l=dot(c,c); if(l>1.) discard; a=(1.-l)*(1.-l);
#endif
 gl_FragColor=vec4(r*uGuc,a*vA);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` }); const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 6; p.userData.t = tip; this.g.add(p); this.l.push(p);
  }
  kur(ort) { // ortama uygun parçacıklar
    for (const p of this.l) { p.geometry.dispose(); p.material.dispose(); } this.g.clear(); this.l = []; const k = [.35, .7, 1.2][this.q], n = x => Math.round(x * k), t = ort.o.tur, id = ort.id;
    if (t === 'ev') this.yap('toz', n(700), V(7, 2.9, 7), .0035); else if (t === 'cami') this.yap('toz', n(1500), V(26, 11, 26), .008);
    else { if (id === 'orman') this.yap('yaprak', n(120), V(24, 9, 24), .055); if (id === 'dag') this.yap('kar', n(1100), V(24, 9, 24), .013); if (id !== 'dag') this.yap('polen', n(500), V(18, 4.5, 18), .008); if (id !== 'sadirvan' && id !== 'dag') this.yap('ates', n(150), V(22, 2.2, 22), .05); }
  }
  guncelle(ort, cam, H) {
    const s = ort.gunes, doga = ort.o.tur === 'doga'; for (const p of this.l) { const u = p.material.uniforms, t = p.userData.t; golgeYaz(u, ort); u.uEk.value = H / (2 * Math.tan(cam.fov * Math.PI / 360)); u.uR.value.copy(s.color).multiplyScalar(s.intensity * (doga ? .30 : .5)); const fg = ort.scene.fog; u.uRo.value.copy(doga && fg ? fg.color : G.uGun.value).multiplyScalar(t === 'kar' ? .9 : doga ? .35 : .03); if (!doga) u.uRo.value.add(TMP.copy(G.uLamba.value).multiplyScalar(.07));
      p.visible = true; if (t === 'ates') { u.uR.value.setRGB(2.4, 3.3, .55); p.visible = ort.gece > .55; } else if (t === 'polen') { u.uGuc.value = ort.gun; p.visible = ort.gun > .25; } }
  }
  dispose() { for (const p of this.l) { p.geometry.dispose(); p.material.dispose(); } this.g.removeFromParent(); }
}
