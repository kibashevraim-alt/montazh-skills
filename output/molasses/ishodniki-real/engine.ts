import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { Pen } from "./toon";
export { Pen };
export const W = 1920, H = 1080;
export const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const sm = (x: number) => { x = cl(x); return x * x * (3 - 2 * x); };
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const back = (x: number) => { x = cl(x); const c = 1.2; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
export const rng = (s: number) => () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; };
export type G2 = CanvasRenderingContext2D;
const q0 = new URLSearchParams(location.search); export const RS = Number(q0.get("rs") || 1); // internal render scale
const RW = Math.round(W * RS), RH = Math.round(H * RS);
export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.autoClear = true;
document.body.appendChild(renderer.domElement);
export const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, W / H, 0.1, 900), over = new THREE.Scene();
// ---------- textures ----------
export const tex = (w: number, h: number, draw: (g: G2, r: () => number) => void, seed = 7, srgb = true) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d", { willReadFrequently: true })!, rng(seed));
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
/** normal map from a tiling height canvas */
export const toNormal = (h: THREE.Texture, k = 2) => { const c = h.image as HTMLCanvasElement, w = c.width, H = c.height, s = c.getContext("2d")!.getImageData(0, 0, w, H).data;
  return tex(w, H, (g) => { const o = g.createImageData(w, H), at = (x: number, y: number) => s[(((y + H) % H) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const dx = (at(x - 1, y) - at(x + 1, y)) * k, dy = (at(x, y + 1) - at(x, y - 1)) * k, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4; o.data[i] = (dx / l * .5 + .5) * 255; o.data[i + 1] = (dy / l * .5 + .5) * 255; o.data[i + 2] = (1 / l * .5 + .5) * 255; o.data[i + 3] = 255; } g.putImageData(o, 0, 0); }, 1, false); };
const jobs: Promise<any>[] = []; const TL = new THREE.TextureLoader();
const file = (n: string, srgb: boolean) => { let t!: THREE.Texture; jobs.push(new Promise((r, j) => { t = TL.load(n, r, undefined, () => j(new Error("tex " + n))); })); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
export const pbr = (n: string, o: any = {}) => new THREE.MeshStandardMaterial({ map: file(n + "_d.jpg", true), normalMap: file(n + "_n.jpg", false), roughnessMap: file(n + "_r.jpg", false), roughness: 1, ...o });
export const lam = (color: THREE.ColorRepresentation, map: THREE.Texture | null = null, o: any = {}) => new THREE.MeshStandardMaterial({ color, map, roughness: 0.82, ...o });
/** box-projected uvs, `size` metres per tile */
export const boxUV = (g: THREE.BufferGeometry, size: number, off: [number, number, number] = [0, 0, 0]) => { const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + off[0], y = p.getY(i) + off[1], z = p.getZ(i) + off[2], a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)); if (b > a && b > c) { uv[i * 2] = x / size; uv[i * 2 + 1] = z / size; } else if (a > c) { uv[i * 2] = z / size; uv[i * 2 + 1] = y / size; } else { uv[i * 2] = x / size; uv[i * 2 + 1] = y / size; } }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); return g; };
export const box = (p: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material | THREE.Material[], tile = 0) => {
  const g = new THREE.BoxGeometry(w, h, d); if (tile) boxUV(g, tile, [x, y, z]); const b = new THREE.Mesh(g, m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; p.add(b); return b; };
export const cyl = (p: THREE.Object3D, r0: number, r1: number, h: number, x: number, y: number, z: number, m: THREE.Material | THREE.Material[], n = 24, open = false) => {
  const b = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, n, 1, open), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; p.add(b); return b; };
export const lathe = (pts: number[][], m: THREE.Material, n = 32) => { const b = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([a, c]) => new THREE.Vector2(a, c)), n), m); b.castShadow = b.receiveShadow = true; return b; };
// ---------- models ----------
const GL = new GLTFLoader(); export const models: Record<string, THREE.Object3D> = {};
export const model = (n: string, path = n + ".glb") => { jobs.push(GL.loadAsync(path).then((g) => { models[n] = g.scene; g.scene.traverse((o: any) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; const m = o.material; for (const k of ["map", "normalMap"]) if (m[k]) m[k].anisotropy = 4; } }); })); };
// ---------- light ----------
export const hemi = new THREE.HemisphereLight("#cfe0ff", "#6a5a4c", 0.35); scene.add(hemi);
export const sun = new THREE.DirectionalLight("#ffdcb0", 4.6); scene.add(sun, sun.target); sun.castShadow = true; sun.shadow.mapSize.set(3072, 3072); sun.shadow.bias = -0.0009; sun.shadow.normalBias = 0.09; sun.shadow.radius = 2.2;
jobs.push(new HDRLoader().loadAsync("sky.hdr").then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromEquirectangular(t).texture; scene.background = t; scene.backgroundIntensity = 0.85; scene.environmentIntensity = 0.95; }));
export const ready = () => Promise.all(jobs);
// ---------- post: AO + depth of field + haze + bloom + film grade ----------
const dt = new THREE.DepthTexture(RW, RH, THREE.UnsignedIntType);
const rtC = new THREE.WebGLRenderTarget(RW, RH, { type: THREE.HalfFloatType, samples: 4, depthTexture: dt });
const half = (k: number, type: any = THREE.HalfFloatType) => new THREE.WebGLRenderTarget(Math.round(RW / k), Math.round(RH / k), { type, depthBuffer: false });
const rtA = half(2), rtB = half(2), b1 = half(4), b2 = half(4), b3 = half(16), b4 = half(16), rtD = half(1);
const VS = `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const COM = `varying vec2 v;uniform sampler2D c,z,a,b,e;uniform vec2 px,nf,tf;uniform vec4 P;uniform float time;
 float dep(vec2 u){float q=texture2D(z,u).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-q*(nf.y-nf.x));}
 vec3 pos(vec2 u){float d=dep(u);return vec3((u*2.-1.)*tf*d,-d);}
 highp float h1(highp vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
 highp float h2(highp vec2 p){highp vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}`;
const U = { c: { value: null as any }, z: { value: dt as any }, a: { value: null as any }, b: { value: null as any }, e: { value: null as any }, px: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2(0.1, 900) }, tf: { value: new THREE.Vector2() }, P: { value: new THREE.Vector4() }, up: { value: new THREE.Vector3() }, time: { value: 0 } };
export const post = { focus: { value: 0 }, blur: { value: 1 }, haze: { value: 1 }, sat: { value: 1 }, expo: { value: 1 }, flash: { value: 0 }, dark: { value: 0 }, tint: { value: new THREE.Vector3(1, 1, 1) }, hz: { value: new THREE.Vector3(.62, .68, .74) } };
const pass = (fs: string) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...U, ...post }, vertexShader: VS, fragmentShader: COM + "uniform float focus,blur,haze,sat,expo,flash,dark;uniform vec3 tint,hz,up;" + fs });
const ao = pass(`void main(){float d0=dep(v);if(d0>240.){gl_FragColor=vec4(1.);return;}vec3 p=pos(v);vec3 r1=pos(v+vec2(px.x,0.))-p,l1=p-pos(v-vec2(px.x,0.)),u1=pos(v+vec2(0.,px.y))-p,w1=p-pos(v-vec2(0.,px.y));
 vec3 n=normalize(cross(abs(r1.z)<abs(l1.z)?r1:l1,abs(u1.z)<abs(w1.z)?u1:w1));float R=.75;float rad=clamp(R/(d0*tf.y)*.5,.004,.12),o=0.,a0=h1(gl_FragCoord.xy)*6.283;
 for(int i=0;i<12;i++){float f=(float(i)+.5)/12.;float an=a0+float(i)*2.4;vec2 s=vec2(cos(an),sin(an)*tf.x/tf.y)*rad*sqrt(f)*vec2(1.,1.);vec3 q=pos(v+s*vec2(tf.y/tf.x,1.)*vec2(1.,tf.y/tf.x))-p;float l=length(q);o+=max(0.,dot(q/l,n)-.08)*smoothstep(R*1.6,R*.3,l);}
 gl_FragColor=vec4(clamp(1.-o/12.*2.3,0.,1.));}`);
const aob = pass(`void main(){float d0=dep(v),s=0.,w=0.;for(int y=-2;y<=1;y++)for(int x=-2;x<=1;x++){vec2 u=v+(vec2(x,y)+.5)*px;float k=exp(-abs(dep(u)-d0)/d0*40.);s+=texture2D(a,u).r*k;w+=k;}gl_FragColor=vec4(s/max(w,1e-3));}`);
const mixp = pass(`void main(){vec3 k=min(texture2D(c,v).rgb,vec3(40.));float d=dep(v);float o=texture2D(a,v).r;if(d<600.){k*=mix(1.,o,.85);float f=1.-exp(-max(0.,d-14.)*.0042*haze);k=mix(k,hz,f);}else{float y=dot(normalize(vec3((v*2.-1.)*tf,-1.)),up);k=mix(k,hz,(1.-smoothstep(-.01,.16,y))*min(1.,haze*1.6)*.95);}
 float coc=d>890.?1.:abs(1./max(focus,.5)-1./d)*max(focus,.5);coc=clamp(coc*blur*(d<focus?1.4:1.),0.,1.);gl_FragColor=vec4(k,coc);}`);
const dof = pass(`void main(){vec4 s=texture2D(c,v);float R=s.a*P.x;vec3 k=s.rgb;float w=1.;float a0=h1(gl_FragCoord.xy)*6.283;
 for(int i=0;i<20;i++){float f=sqrt((float(i)+.5)/20.);float an=a0+float(i)*2.39996;vec2 o=vec2(cos(an),sin(an))*f*P.x*px;vec4 t=texture2D(c,v+o);float q=smoothstep(f-.12,f+.12,max(t.a>s.a?min(t.a,s.a*1.5+.02):t.a,0.));k+=min(t.rgb,vec3(6.))*q;w+=q;}gl_FragColor=vec4(k/w,s.a);}`);
const down = pass(`void main(){vec3 k=vec3(0.);for(int y=0;y<2;y++)for(int x=0;x<2;x++)k+=min(texture2D(c,v+(vec2(x,y)*2.-1.)*px).rgb,vec3(12.));k*=.25;float l=max(k.r,max(k.g,k.b));gl_FragColor=vec4(P.y>0.?k*smoothstep(P.y,P.y*2.2,l):k,1.);}`);
const bl = pass(`void main(){vec3 k=vec3(0.);float w=0.;for(int i=-5;i<=5;i++){float q=exp(-float(i*i)/9.);k+=texture2D(c,v+float(i)*P.xy*px).rgb*q;w+=q;}gl_FragColor=vec4(k/w,1.);}`);
const fin = pass(`vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){vec2 q=v-.5;vec4 c0=texture2D(c,v);vec3 k=c0.rgb;if(c0.a>.06){vec3 m=vec3(0.);float w=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec4 q=texture2D(c,v+vec2(x,y)*px);float g=q.a>.04?1.:0.;m+=q.rgb*g;w+=g;}k=mix(k,m/w,smoothstep(.06,.2,c0.a));}k+=(texture2D(a,v).rgb*.35+texture2D(b,v).rgb*.45);k*=expo*tint*.74;k=aces(k);k=mix(k*12.92,1.055*pow(max(k,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,k));
 float l=dot(k,vec3(.3,.59,.11));k=mix(vec3(l),k,sat);k+=mix(vec3(-.004,.0,.008),vec3(.018,.007,-.014),smoothstep(.1,.8,l));k=mix(k,k*k*(3.-2.*k),.18);k*=1.-dot(q,q)*.55;
 k+=(h2(gl_FragCoord.xy+floor(time*24.)*17.)-.5)*.03;k=mix(k,vec3(1.,.97,.9),flash);k*=1.-dark;gl_FragColor=vec4(clamp(k,0.,1.),1.);}`);
const fq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), fsS = new THREE.Scene(), fsC = new THREE.Camera(); fq.frustumCulled = false; fsS.add(fq);
const go = (m: THREE.ShaderMaterial, src: THREE.Texture | null, dst: THREE.WebGLRenderTarget | null, a: THREE.Texture | null = null, b: THREE.Texture | null = null) => { U.c.value = src; U.a.value = a; U.b.value = b; const s: any = dst ?? { width: W, height: H }, i: any = src?.image; U.px.value.set(1 / (i?.width ?? s.width), 1 / (i?.height ?? s.height)); fq.material = m; renderer.setRenderTarget(dst); renderer.render(fsS, fsC); };
export const draw = (t: number) => {
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(); U.time.value = t % 10; U.up.value.set(0, 1, 0).transformDirection(cam.matrixWorldInverse); U.tf.value.set(Math.tan(cam.fov * Math.PI / 360) * cam.aspect, Math.tan(cam.fov * Math.PI / 360));
  renderer.setRenderTarget(rtC); renderer.render(scene, cam);
  U.px.value.set(1 / RW, 1 / RH); go(ao, dt, rtA); go(aob, rtA.texture, rtB, rtA.texture); go(mixp, rtC.texture, rtD, rtB.texture);
  U.P.value.set(15 * RS, 0, 0, 0); go(dof, rtD.texture, rtC2); U.P.value.set(0, 1.15, 0, 0); go(down, rtC2.texture, b1);
  U.P.value.set(1, 0, 0, 0); go(bl, b1.texture, b2); U.P.value.set(0, 1, 0, 0); go(bl, b2.texture, b1); U.P.value.set(0, 0, 0, 0); go(down, b1.texture, b3); U.P.value.set(1, 0, 0, 0); go(bl, b3.texture, b4); U.P.value.set(0, 1, 0, 0); go(bl, b4.texture, b3);
  go(fin, rtC2.texture, null, b1.texture, b3.texture); renderer.autoClear = false; renderer.render(over, cam); renderer.autoClear = true;
};
const rtC2 = half(1);
// ---------- immediate-mode pools: cards (text, dust) and 3D props ----------
type Card = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
const pool = new Map<string, { a: THREE.Object3D[]; n: number }>(); const pg = new THREE.PlaneGeometry(1, 1); pg.translate(0, 0.5, 0);
export const begin = () => pool.forEach((p) => p.n = 0);
export const end = () => pool.forEach((p) => { for (let i = p.n; i < p.a.length; i++) p.a[i].visible = false; });
export const inst = <T extends THREE.Object3D>(key: string, make: () => T, parent: THREE.Object3D = scene): T => { let p = pool.get(key); if (!p) pool.set(key, p = { a: [], n: 0 }); let o = p.a[p.n++] as T; if (!o) { o = make(); parent.add(o); p.a.push(o); } o.visible = true; return o; };
const texs = new Map<string, THREE.Texture>();
export const cached = (key: string, w: number, h: number, k: number, fn: (p: Pen) => void) => { let t = texs.get(key); if (!t) { if (texs.size > 160) { const f = texs.keys().next().value!; texs.get(f)!.dispose(); texs.delete(f); } t = tex(Math.round(w * k), Math.round(h * k), (g) => { g.scale(k, k); fn(new Pen(g)); }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; texs.set(key, t); } return t; };
export const card = (t: THREE.Texture, x: number, y: number, z: number, w: number, h: number, o: { rot?: number; mode?: "full" | "fixed"; yaw?: number; soft?: number; tint?: string; top?: boolean } = {}) => {
  const m = inst(o.top ? "cardT" : "card", () => { const c = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, depthTest: !o.top })) as Card; return c; }, o.top ? over : scene);
  if (m.material.map !== t) { m.material.map = t; m.material.needsUpdate = true; } m.material.color.set(o.tint ?? "#ffffff"); m.material.opacity = o.soft ?? 1; m.position.set(x, y, z); m.scale.set(w, h, 1); if (o.mode === "fixed") m.rotation.set(0, o.yaw ?? 0, o.rot ?? 0); else { m.quaternion.copy(cam.quaternion); m.rotateZ(o.rot ?? 0); } return m; };
export const blinkAt = (t: number, seed: number) => { const u = (t * 0.32 + seed * 0.37) % 1, k = u / 0.05; return k < 1 ? Math.sin(k * Math.PI) : 0; };
