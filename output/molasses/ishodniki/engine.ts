import * as THREE from "three";
import { Pen, bodyFront, bodySide, FrontOpts, SideOpts, Outfit } from "./toon";
export const W = 1920, H = 1080, NOINK = 3;
export const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const sm = (x: number) => { x = cl(x); return x * x * (3 - 2 * x); };
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const back = (x: number) => { x = cl(x); const c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
export const rng = (s: number) => () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; };
export type G2 = CanvasRenderingContext2D;
export const tex = (w: number, h: number, draw: (g: G2, r: () => number) => void, seed = 7) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!, rng(seed));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
export const lam = (color: THREE.ColorRepresentation, map: THREE.Texture | null = null, o: any = {}) => new THREE.MeshLambertMaterial({ color, map, ...o });
export const box = (p: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material | THREE.Material[]) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; p.add(b); return b;
};
export const cyl = (p: THREE.Object3D, r0: number, r1: number, h: number, x: number, y: number, z: number, m: THREE.Material | THREE.Material[], n = 24) => {
  const b = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, n), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; p.add(b); return b;
};
// ---------- renderer: colour (MSAA) + normal/depth of the inked world -> ink + grade ----------
export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
export const scene = new THREE.Scene(); export const cam = new THREE.PerspectiveCamera(40, W / H, 0.1, 600);
scene.fog = new THREE.Fog("#cfe0ea", 40, 260);
const hemi = new THREE.HemisphereLight("#dfeaff", "#8a6a58", 1.55); scene.add(hemi);
export const sun = new THREE.DirectionalLight("#ffe6bd", 3.1); scene.add(sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06;
hemi.layers.enable(NOINK); sun.layers.enable(NOINK);
const dt = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
const rtC = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, depthTexture: dt });
const rtN = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const nm = new THREE.ShaderMaterial({ side: THREE.DoubleSide,
  vertexShader: `varying vec3 n;varying float d;void main(){vec4 p=vec4(position,1.);vec3 q=normal;
  #ifdef USE_INSTANCING
  p=instanceMatrix*p;q=mat3(instanceMatrix)*q;
  #endif
  vec4 m=modelViewMatrix*p;n=normalMatrix*q;d=-m.z;gl_Position=projectionMatrix*m;}`,
  fragmentShader: `varying vec3 n;varying float d;void main(){vec3 q=normalize(n);if(!gl_FrontFacing)q=-q;gl_FragColor=vec4(q,d);}` });
const fs = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false,
  uniforms: { c: { value: rtC.texture }, n: { value: rtN.texture }, z: { value: dt }, nf: { value: new THREE.Vector2(0.1, 600) }, sat: { value: 1.1 }, flash: { value: 0 }, dark: { value: 0 }, tint: { value: new THREE.Vector3(1, 1, 1) }, inkOn: { value: 1 } },
  vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: `varying vec2 v;uniform sampler2D c,n,z;uniform vec2 nf;uniform float sat,flash,dark,inkOn;uniform vec3 tint;
  const vec2 px=vec2(1./1920.,1./1080.);
  float edge(vec2 u){vec4 a=texture2D(n,u);float da=a.w<.01?600.:a.w;float w=mix(1.5,.75,smoothstep(8.,90.,da));float e=0.;
    for(int i=0;i<4;i++){vec2 o=i==0?vec2(1,0):i==1?vec2(0,1):i==2?vec2(.7,.7):vec2(.7,-.7);
      vec4 p=texture2D(n,u+o*w*px),q=texture2D(n,u-o*w*px);float dp=p.w<.01?600.:p.w,dq=q.w<.01?600.:q.w;
      float s=abs(1./dp+1./dq-2./da)*da;e=max(e,smoothstep(.03,.08,s));
      float cr=min(dot(p.xyz,a.xyz),dot(q.xyz,a.xyz));if(p.w>.01&&q.w>.01&&a.w>.01)e=max(e,(1.-smoothstep(.45,.75,cr))*.75);}
    return e*(1.-smoothstep(110.,260.,min(da,1e3))*.8);}
  void main(){vec3 k=texture2D(c,v).rgb;float zz=texture2D(z,v).r*2.-1.;float dm=2.*nf.x*nf.y/(nf.y+nf.x-zz*(nf.y-nf.x));
    float dw=texture2D(n,v).w;if(dw<.01)dw=600.;
    float e=0.;if(dm>dw*.985-.05){e=(edge(v)*2.+edge(v+px*vec2(.6,.6))+edge(v+px*vec2(-.6,.6))+edge(v+px*vec2(.6,-.6))+edge(v-px*.6))/6.;}
    k*=tint;k=mix(k,vec3(.012,.008,.012),e*inkOn);
    k=mix(k*12.92,1.055*pow(max(k,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,k));
    float l=dot(k,vec3(.3,.59,.11));k=mix(vec3(l),k,sat);k=clamp(k,0.,1.);k=mix(k,k*k*(3.-2.*k),.2);
    vec2 q=v-.5;k*=1.-dot(q,q)*.42;k=mix(k,vec3(1.,.97,.9),flash);k*=1.-dark;gl_FragColor=vec4(k,1.);}` }));
const fsS = new THREE.Scene(); fsS.add(fs); fs.frustumCulled = false; const fsC = new THREE.Camera();
export const post = (fs.material as THREE.ShaderMaterial).uniforms;
export const draw = () => {
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  cam.layers.enable(NOINK); renderer.setRenderTarget(rtC); renderer.clear(); renderer.render(scene, cam);
  cam.layers.disable(NOINK); scene.overrideMaterial = nm; const bg = scene.background; scene.background = null; const sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
  renderer.setClearColor(0, 0); renderer.setRenderTarget(rtN); renderer.clear(); renderer.render(scene, cam);
  scene.overrideMaterial = null; scene.background = bg; renderer.shadowMap.autoUpdate = sh;
  renderer.setRenderTarget(null); renderer.render(fsS, fsC);
};
// ---------- immediate-mode cards ----------
type Card = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
const poolS: Card[] = [], poolH: Card[] = []; let usedS = 0, usedH = 0; const texs = new Map<string, THREE.Texture>();
const pg = new THREE.PlaneGeometry(1, 1); pg.translate(0, 0.5, 0);
export const begin = () => { usedS = usedH = 0; if (texs.size > 420) { for (const [k, t] of [...texs].slice(0, 200)) { t.dispose(); texs.delete(k); } } };
export const end = () => { for (let i = usedS; i < poolS.length; i++) poolS[i].visible = false; for (let i = usedH; i < poolH.length; i++) poolH[i].visible = false; };
export const cached = (key: string, w: number, h: number, k: number, fn: (p: Pen) => void) => {
  let t = texs.get(key);
  if (!t) { t = tex(Math.round(w * k), Math.round(h * k), (g) => { g.scale(k, k); fn(new Pen(g)); }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; texs.set(key, t); }
  return t;
};
/** card standing at (x,y,z), size w x h metres; mode face = yaw to camera, flat = lies on the ground, full = faces camera fully */
export const card = (t: THREE.Texture, x: number, y: number, z: number, w: number, h: number, o: { flip?: boolean; rot?: number; mode?: "face" | "flat" | "full" | "fixed"; yaw?: number; soft?: number; tint?: string; top?: boolean } = {}) => {
  const soft = o.soft !== undefined, P = soft ? poolS : poolH, n = soft ? usedS++ : usedH++;
  let m = P[n];
  if (!m) { m = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, transparent: soft, alphaTest: soft ? 0 : 0.45, alphaToCoverage: !soft, depthWrite: !soft })) as Card; m.layers.set(NOINK); scene.add(m); P.push(m); }
  const a = m.material; a.map = t; a.color.set(o.tint ?? "#f4f0ea"); a.opacity = o.soft ?? 1; a.depthTest = !o.top; m.renderOrder = o.top ? 20 : soft ? 5 : 0;
  m.visible = true; m.position.set(x, y, z); m.scale.set(o.flip ? -w : w, h, 1); m.rotation.set(0, 0, 0);
  if (o.mode === "flat") m.rotation.set(-Math.PI / 2, 0, o.rot ?? 0);
  else if (o.mode === "full") { m.quaternion.copy(cam.quaternion); m.rotateZ(o.rot ?? 0); }
  else { m.rotation.order = "YXZ"; m.rotation.set(0, o.mode === "fixed" ? o.yaw ?? 0 : Math.atan2(cam.position.x - x, cam.position.z - z), o.rot ?? 0); }
  return m;
};
const shadowT = tex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, "rgba(25,15,35,.75)"); r.addColorStop(1, "rgba(25,15,35,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
export const blob = (x: number, y: number, z: number, w: number, a = 0.8) => card(shadowT, x, y + 0.03, z + w * 0.35, w, w * 0.7, { mode: "flat", soft: a, tint: "#ffffff" });
const SU = 0.00216, CW = 760, CH = 1160; // extra room for hats and props
const q = (x: number, n: number) => Math.round(x * n) / n;
type POpt = { side?: boolean; flip?: boolean; s?: number; rot?: number; extra?: string; draw?: (p: Pen) => void; under?: (p: Pen) => void; noShadow?: boolean; k?: number };
export const person = (id: string, of: Outfit, x: number, y: number, z: number, b: FrontOpts & SideOpts & any, o: POpt = {}) => {
  const ph = q((((b.phase ?? 0) % 1) + 1) % 1, 14) % 1, bb = { ...b, phase: ph }; for (const k of ["wave", "headTilt", "look", "tilt"]) if (bb[k] !== undefined) bb[k] = q(bb[k], 8);
  const k = o.k ?? 0.75;
  const t = cached(id + JSON.stringify(bb) + (o.side ? "S" : "F") + (o.extra ?? "") + k, CW, CH, k, (p) => {
    p.g.translate(80, 160); o.under?.(p); if (o.side) bodySide(p, of, bb); else bodyFront(p, of, bb); p.rot = null; o.draw?.(p);
  });
  const s = o.s ?? 1; if (!o.noShadow) blob(x, y, z, 1.3 * s);
  return card(t, x, y - 25 * SU * s, z, CW * SU * s, CH * SU * s, { flip: o.flip, rot: o.rot });
};
export const blinkAt = (t: number, seed: number) => { const u = (t * 0.42 + seed * 0.37) % 1; return u < 0.035 ? 1 : 0; };
export { Pen };
