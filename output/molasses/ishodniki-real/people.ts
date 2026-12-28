import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { scene, model, models, inst, cl, lerp } from "./engine";
export const IDS = ["jell", "man", "man2", "lady", "lady2", "kid", "kid2", "cop", "painter"]; IDS.forEach((i) => model(i));
const HT: Record<string, number> = { jell: 1.74, man: 1.74, man2: 1.86, lady: 1.6, lady2: 1.58, kid: 1.36, kid2: 1.19, cop: 1.9, painter: 1.8 };
type V3 = THREE.Vector3; const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type Rig = { root: THREE.Object3D; b: Record<string, THREE.Bone>; order: string[]; rest: Record<string, { q: THREE.Quaternion; dir: V3; par: string | null }>; meshes: any[]; hipY: number; baseQ: THREE.Quaternion; hips0: V3 };
const NEXT: Record<string, string> = { LeftArm: "LeftForeArm", LeftForeArm: "LeftHand", RightArm: "RightForeArm", RightForeArm: "RightHand", LeftUpLeg: "LeftLeg", LeftLeg: "LeftFoot", RightUpLeg: "RightLeg", RightLeg: "RightFoot", LeftFoot: "LeftToeBase", RightFoot: "RightToeBase", LeftHand: "LeftHandMiddle1", RightHand: "RightHandMiddle1", Spine: "Spine1", Neck: "Head" };
const make = (id: string): THREE.Object3D => {
  const root = clone(models[id]), b: Rig["b"] = {}, order: string[] = [], meshes: any[] = []; root.updateMatrixWorld(true);
  root.traverse((o: any) => { if (o.isBone) { const n = o.name.replace(/^mixamorig:?/, ""); b[n] = o; order.push(n); } if (o.isSkinnedMesh || o.isMesh) { o.frustumCulled = false; meshes.push(o); } });
  const rest: Rig["rest"] = {}, P: Record<string, V3> = {}; for (const n of order) P[n] = b[n].getWorldPosition(v(0, 0, 0));
  for (const n of order) { const p = b[n].parent as any; rest[n] = { q: b[n].getWorldQuaternion(new THREE.Quaternion()), dir: NEXT[n] ? P[NEXT[n]].clone().sub(P[n]).normalize() : v(0, 1, 0), par: p.isBone ? p.name.replace(/^mixamorig:?/, "") : null }; }
  const g = new THREE.Group(); g.add(root); (g as any).rig = { root, b, order, rest, meshes, hipY: P.Hips.y, baseQ: b.Hips.parent!.getWorldQuaternion(new THREE.Quaternion()), hips0: b.Hips.position.clone() } as Rig; return g; };
export type Pose = { aim: Record<string, V3>; rot: Record<string, [number, number, number]>; hip: [number, number, number] };
const E = new THREE.Euler(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
const apply = (r: Rig, p: Pose) => { const D: Record<string, THREE.Quaternion> = {}, M: Record<string, THREE.Quaternion> = {};
  for (const n of r.order) { const R = r.rest[n], pd = R.par ? D[R.par] : new THREE.Quaternion(); let d = pd.clone();
    if (p.aim[n]) { const cur = R.dir.clone().applyQuaternion(pd); d = new THREE.Quaternion().setFromUnitVectors(cur, p.aim[n].clone().normalize()).multiply(pd); }
    if (p.rot[n]) d = Q.setFromEuler(E.set(...p.rot[n], "YXZ")).clone().multiply(d);
    D[n] = d; M[n] = d.clone().multiply(R.q); const pm = R.par ? M[R.par] : r.baseQ; r.b[n].quaternion.copy(Q2.copy(pm).invert().multiply(M[n])); }
  const h = v(...p.hip).applyQuaternion(r.baseQ.clone().invert()); r.b.Hips.position.copy(r.hips0).add(h.divideScalar(1)); };
const FACE: Record<string, Record<string, number>> = { shock: { shock: 1 }, nervous: { worry: 0.9 }, stern: { stern: 0.75 }, neutral: {}, grin: { grin: 0.85 }, laugh: { grin: 1, shock: 0.25 }, smile: { smile: 0.8 }, smile_closed: { smile: 0.9 }, whistle: { pucker: 0.9 }, lick: { lick: 1 }, dazed: { worry: 0.8, shock: 0.25 } };
const s = Math.sin, c = Math.cos;
/** leg angles: a = thigh forward, k = knee bend; z is forward */
export const leg = (P: Pose, S: "Left" | "Right", a: number, k: number, foot = 0, out = 0.05) => { const x = S === "Left" ? out : -out; P.aim[S + "UpLeg"] = v(x, -c(a), s(a)); P.aim[S + "Leg"] = v(x * 0.4, -c(a - k), s(a - k)); const f = a - k + foot; P.aim[S + "Foot"] = v(x, -0.42 * c(f) + s(f) * 0.9, 0.9 * c(f) + 0.42 * s(f)); };
export const arm = (P: Pose, S: "Left" | "Right", u: V3, f: V3, h?: V3) => { const m = S === "Left" ? 1 : -1; P.aim[S + "Arm"] = v(u.x * m, u.y, u.z); P.aim[S + "ForeArm"] = v(f.x * m, f.y, f.z); P.aim[S + "Hand"] = h ? v(h.x * m, h.y, h.z) : v(f.x * m, f.y, f.z); };
export const curl = (P: Pose, S: string, k: number) => { for (const f of ["Index", "Middle", "Ring", "Pinky"]) for (const i of [1, 2]) (P as any).curl = { ...(P as any).curl, [S]: k }; };
export const run = (ph: number, seed: number, amp = 1, panic = false): Pose => { const P: Pose = { aim: {}, rot: {}, hip: [0, 0, 0] }, w = ph * Math.PI * 2;
  const L = s(w), R = -L; const kn = (x: number, d: number) => 0.35 + 1.25 * Math.max(0, d) + 0.15 * Math.max(0, -x);
  leg(P, "Left", (0.22 + 0.72 * L) * amp, kn(L, c(w)) * amp, 0.15 * L); leg(P, "Right", (0.22 + 0.72 * R) * amp, kn(R, -c(w)) * amp, 0.15 * R);
  P.hip = [0, (-0.07 + 0.05 * c(2 * w + 0.6)) * amp, 0]; P.rot.Hips = [0.1, 0.12 * L, 0.03 * c(w)]; P.rot.Spine = [0.1, -0.14 * L, 0]; P.rot.Spine2 = [0.02, -0.12 * L, 0]; P.rot.Neck = [-0.12, 0.08 * L, 0];
  const A = (x: number, S: "Left" | "Right") => { const a = -0.95 * x; if (panic && S === (seed % 2 < 1 ? "Left" : "Right")) arm(P, S, v(0.62, 0.75, 0.15 + 0.1 * s(w * 2)), v(0.1 + 0.2 * s(w * 2), 1, 0.12)); else arm(P, S, v(0.26, -c(a), s(a)), v(-0.18, -c(a + 1.55), s(a + 1.55))); }; A(L, "Left"); A(R, "Right"); curl(P, "Left", 0.9); curl(P, "Right", 0.9); return P; };
export const walk = (ph: number): Pose => { const P: Pose = { aim: {}, rot: {}, hip: [0, 0, 0] }, w = ph * Math.PI * 2, L = s(w); leg(P, "Left", 0.08 + 0.42 * L, 0.12 + 0.75 * Math.max(0, c(w))); leg(P, "Right", 0.08 - 0.42 * L, 0.12 + 0.75 * Math.max(0, -c(w))); P.hip = [0, -0.025 + 0.018 * c(2 * w), 0]; P.rot.Hips = [0, 0.08 * L, 0]; P.rot.Spine1 = [0.02, -0.14 * L, 0]; arm(P, "Left", v(0.16, -1, -0.38 * L), v(0.1, -1, -0.38 * L + 0.3)); arm(P, "Right", v(0.16, -1, 0.38 * L), v(0.1, -1, 0.38 * L + 0.3)); curl(P, "Left", 0.6); curl(P, "Right", 0.6); return P; };
export const stand = (t: number, sd: number): Pose => { const P: Pose = { aim: {}, rot: {}, hip: [0, 0, 0] }, a = s(t * 0.9 + sd * 2), br = s(t * 1.9 + sd); leg(P, "Left", 0.02, 0.05, 0, 0.09); leg(P, "Right", 0.02, 0.05, 0, 0.09); P.hip = [0.012 * a, -0.004, 0]; P.rot.Hips = [0, 0.04 * a, 0.012 * a]; P.rot.Spine1 = [0.012 * br, 0.02 * a, -0.02 * a]; P.rot.Neck = [0, 0, 0]; arm(P, "Left", v(0.2, -1, 0.02 + 0.02 * a), v(0.08, -1, 0.2)); arm(P, "Right", v(0.2, -1, 0.02 - 0.02 * a), v(0.08, -1, 0.2)); curl(P, "Left", 0.5); curl(P, "Right", 0.5); return P; };
export const G: Record<string, (P: Pose, t: number) => void> = {
  wave: (P, t) => arm(P, "Right", v(0.75, 0.25, 0.25), v(0.15 + 0.28 * s(t * 8), 1, 0.15)),
  open: (P, t) => { arm(P, "Left", v(0.55, -0.85, 0.35), v(0.7, 0.12 + 0.06 * s(t * 3), 0.75)); arm(P, "Right", v(0.55, -0.85, 0.35), v(0.7, 0.12 + 0.06 * s(t * 3 + 1), 0.75)); },
  no: (P, t) => { arm(P, "Right", v(0.35, -0.75, 0.6), v(0.1 + 0.32 * s(t * 8), 0.85, 0.6)); },
  chin: (P) => { arm(P, "Right", v(0.2, -0.68, 0.7), v(-0.68, 0.72, -0.08), v(-0.5, 0.8, -0.1)); arm(P, "Left", v(0.2, -1, 0.25), v(-0.95, 0.12, 0.45)); },
  carry: (P) => { arm(P, "Left", v(0.2, -0.95, 0.3), v(-0.12, 0.12, 1)); arm(P, "Right", v(0.2, -0.95, 0.3), v(-0.12, 0.12, 1)); },
  bucketL: (P) => arm(P, "Left", v(0.24, -1, 0.05), v(0.12, -1, 0.12), v(0, -1, 0)), bucketF: (P) => { arm(P, "Left", v(0.25, -0.85, 0.5), v(-0.2, -0.12, 1), v(-0.2, -0.3, 1)); arm(P, "Right", v(0.25, -0.85, 0.5), v(-0.2, -0.12, 1), v(-0.2, -0.3, 1)); },
  point: (P, t) => arm(P, "Right", v(0.62, 0.12, 0.55), v(0.42, 0.5, 0.35)), taste: (P) => arm(P, "Right", v(0.22, -0.6, 0.77), v(-0.7, 0.7, -0.12), v(-0.6, 0.7, -0.2)), reach: (P, t) => arm(P, "Right", v(0.5, 0.05 + 0.05 * s(t * 3), 0.9), v(0.15, 0.55, 0.8)),
  hammer: (P, t) => { const k = Math.abs(s(t * 5)); arm(P, "Right", v(0.35, -0.5 + 0.7 * k, 0.8), v(-0.1, 0.35 + 0.6 * k, 0.9 - 0.7 * k)); }, paint: (P, t) => { arm(P, "Right", v(0.45, 0.35, 0.85), v(0.55 * s(t * 5), 0.55, 0.85)); arm(P, "Left", v(0.4, -0.7, 0.5), v(0, 0.2, 1)); },
  hips: (P) => { for (const S of ["Left", "Right"] as const) arm(P, S, v(0.75, -0.8, -0.2), v(-0.75, -0.55, 0.45), v(-0.7, -0.5, 0.1)); }, hat: (P) => arm(P, "Right", v(0.8, 0.35, 0.3), v(-0.55, 0.85, 0.0)), up: (P, t) => { for (const S of ["Left", "Right"] as const) arm(P, S, v(0.55, 0.8, 0.25), v(0.15, 1, 0.1 + 0.12 * s(t * 9))); } };
export type Opt = { yaw?: number; s?: number; face?: string; blink?: number; head?: [number, number, number]; g?: string[]; t?: number; hold?: { hand: "Left" | "Right"; obj: THREE.Object3D; at?: [number, number, number] } };
export const person = (id: string, x: number, y: number, z: number, P: Pose, o: Opt = {}) => {
  const g = inst("P" + id, () => make(id)), r = (g as any).rig as Rig, t = o.t ?? 0; for (const n of o.g ?? []) G[n](P, t); if (o.head) P.rot.Head = o.head;
  apply(r, P); const cu = (P as any).curl; if (cu) for (const S of ["Left", "Right"]) for (const f of ["Index", "Middle", "Ring", "Pinky"]) for (const i of [1, 2, 3]) { const b = r.b[`${S}Hand${f}${i}`]; if (b) b.rotateX((cu[S] ?? 0) * 0.55); }
  const F: Record<string, number> = { ...(FACE[o.face ?? "neutral"] ?? {}), blink: o.blink ?? 0 }; for (const m of r.meshes) if (m.morphTargetDictionary) for (const k in m.morphTargetDictionary) m.morphTargetInfluences[m.morphTargetDictionary[k]] = F[k] ?? 0;
  g.position.set(x, y, z); g.rotation.set(0, o.yaw ?? 0, 0); g.scale.setScalar(o.s ?? 1); g.updateMatrixWorld(true); return { g, r, hand: (S: "Left" | "Right") => { const a = r.b[S + "HandMiddle1"].getWorldPosition(v(0, 0, 0)); return a; }, head: () => r.b.Head.getWorldPosition(v(0, 0, 0)) }; };
export const setMats = () => IDS.forEach((id) => models[id].traverse((o: any) => { if (!o.isMesh) return; const m = o.material as THREE.MeshStandardMaterial, n = m.name.replace(/\.\d+$/, ""); m.metalness = 0; m.envMapIntensity = 1; m.depthWrite = true;
  if (/^(hair|eyebrows|eyelashes)/.test(n)) { m.transparent = false; m.alphaTest = 0.35; m.side = THREE.DoubleSide; m.alphaToCoverage = true; if (!n.startsWith("hair")) o.castShadow = false; } else if (n.startsWith("eye_")) { m.transparent = false; m.alphaTest = 0.4; m.roughness = 0.1; } else m.side = n === "skin" || n.startsWith("eye_") ? THREE.FrontSide : THREE.DoubleSide;
  if (/^cloth.*shoe|^clothes/.test(n)) { m.color.set("#6b4c3c"); m.roughness = 0.4; }
  if (n === "skin") { m.roughness = 0.5; m.emissive.set("#ff5a3a"); m.emissiveMap = m.map; m.emissiveIntensity = 0.035; } }));
export { cl, lerp, HT, scene };
