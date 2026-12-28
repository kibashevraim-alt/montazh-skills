import * as THREE from "three";
import { tex, lam, box, cyl, scene, NOINK, G2, cl, lerp, rng } from "./engine";
// ---------- textures ----------
const bricks = (g: G2, r: () => number, w: number, h: number, base: number[]) => {
  g.fillStyle = `rgb(${base.map((v) => v * 0.72 | 0)})`; g.fillRect(0, 0, w, h);
  const bw = 26, bh = 11;
  for (let y = 0, j = 0; y < h; y += bh, j++) for (let x = -(j % 2) * bw / 2; x < w; x += bw) { const k = 0.9 + r() * 0.2; g.fillStyle = `rgb(${base.map((v) => Math.min(255, v * k) | 0)})`; g.fillRect(x + 1, y + 1, bw - 2, bh - 2); }
};
const SHOPS = ["BAKERY", "FISH", "SHOES", "GROCER", "TAILOR", "COFFEE"], AWN = ["#c8443a", "#2f7d6b", "#3563a8", "#d99a2b", "#7a4a8c", "#b5563a"];
const facade = (i: number, w: number, h: number) => tex(w * 56, h * 56, (g, r) => {
  const P = 56, cols = [[176, 84, 62], [196, 122, 78], [150, 76, 70], [188, 148, 104], [128, 90, 84], [170, 98, 58]];
  bricks(g, r, w * P, h * P, cols[i % 6]); const gH = 3.6, fl = Math.floor((h - gH - 0.5) / 3), n = Math.floor(w / 2);
  for (let f = 0; f < fl; f++) for (let c = 0; c < n; c++) {
    const x = ((c + 0.5) * w / n - 0.5) * P, y = (h - gH - (f + 1) * 3 + 0.7) * P, ww = P, wh = 1.7 * P;
    g.fillStyle = "#e6d8bd"; g.fillRect(x - 10, y - 16, ww + 20, 16); g.fillRect(x - 10, y + wh, ww + 20, 11); g.fillStyle = "#2a1d26"; g.fillRect(x - 4, y, ww + 8, wh);
    const lit = r() < 0.18; g.fillStyle = lit ? "#ffd98a" : "#5f8fae"; g.fillRect(x + 3, y + 5, ww - 6, wh - 10);
    if (!lit) { g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.moveTo(x + 5, y + wh * 0.5); g.lineTo(x + ww * 0.8, y + 6); g.lineTo(x + ww * 0.45, y + 6); g.lineTo(x + 5, y + wh * 0.3); g.fill(); }
    g.fillStyle = "#f3ecdc"; if (r() < 0.6) g.fillRect(x + 3, y + 5, ww - 6, wh * (0.15 + r() * 0.3)); g.fillStyle = "#efe6d2"; g.fillRect(x, y + wh / 2 - 3, ww, 6); g.fillRect(x + ww / 2 - 2, y, 4, wh);
  }
  const y0 = (h - gH) * P; g.fillStyle = ["#3f5a4c", "#5b3a32", "#34465e"][i % 3]; g.fillRect(0, y0, w * P, gH * P); g.fillStyle = "#efe0ba"; g.fillRect(16, y0 + 8, w * P - 32, 0.72 * P);
  g.fillStyle = "#34202a"; g.font = `700 ${0.58 * P}px Mont`; g.textAlign = "center"; g.fillText(SHOPS[i % 6], w * P / 2, y0 + 0.6 * P + 2);
  g.fillStyle = "#2b2230"; g.fillRect(24, y0 + 1.35 * P, w * P * 0.58, 1.7 * P); g.fillStyle = "#86b3c4"; g.fillRect(30, y0 + 1.42 * P, w * P * 0.58 - 12, 1.7 * P - 10); g.fillStyle = "#6e3b28"; g.fillRect(w * P * 0.7, y0 + 1.1 * P, w * P * 0.2, 2.5 * P); g.fillStyle = "#e8c45a"; g.beginPath(); g.arc(w * P * 0.74, y0 + 2.5 * P, 5, 0, 7); g.fill();
}, i * 31 + 5);
const cob = tex(512, 512, (g, r) => { g.fillStyle = "#6f655f"; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 16; y++) for (let x = -1; x < 12; x++) { const k = 118 + r() * 34; g.fillStyle = `rgb(${k + 12 | 0},${k | 0},${k - 8 | 0})`; g.beginPath(); g.roundRect(x * 44 + (y % 2) * 22 + 2, y * 32 + 2, 40, 28, 9); g.fill(); } }); cob.repeat.set(5, 70);
const pave = tex(256, 256, (g) => { g.fillStyle = "#b9ad9b"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#857a6e"; g.lineWidth = 5; g.strokeRect(0, 0, 256, 256); });
const awn = (c: string) => tex(256, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f5ecd8" : c; g.fillRect(i * 32, 0, 32, 64); } });
export const wood = tex(512, 512, (g, r) => { for (let i = 0; i < 8; i++) { const k = 0.9 + r() * 0.2; g.fillStyle = `rgb(${176 * k | 0},${118 * k | 0},${70 * k | 0})`; g.fillRect(0, i * 64, 512, 64); g.fillStyle = "#5a3520"; g.fillRect(0, i * 64, 512, 4); g.strokeStyle = "rgba(90,50,25,.35)"; g.lineWidth = 2; for (let j = 0; j < 4; j++) { g.beginPath(); const y = i * 64 + 12 + r() * 46; g.moveTo(0, y); g.bezierCurveTo(170, y + 10 * (r() - .5), 340, y + 10 * (r() - .5), 512, y); g.stroke(); } } });
const plates = (c: number[], seed: number) => tex(1024, 1024, (g, r) => { // one ring of the wall x 7 courses
  for (let y = 0; y < 7; y++) for (let x = -1; x < 5; x++) { const k = 0.94 + r() * 0.12, X = (x + (y % 2) / 2) * 256, Y = y * 146.3; g.fillStyle = `rgb(${c.map((v) => v * k | 0)})`; g.fillRect(X, Y, 256, 146.3);
    g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(X, Y, 256, 10); g.fillStyle = "rgba(20,10,20,.55)"; g.fillRect(X, Y, 5, 146.3); g.fillRect(X, Y + 141, 256, 5);
    for (let i = 0; i < 10; i++) { for (const [a, b] of [[X + 13 + i * 25.6, Y + 130], [X + 13 + i * 25.6, Y + 16]]) { g.fillStyle = "rgba(20,10,20,.6)"; g.beginPath(); g.arc(a + 1, b + 2, 6, 0, 7); g.fill(); g.fillStyle = `rgb(${c.map((v) => Math.min(255, v * 1.25) | 0)})`; g.beginPath(); g.arc(a, b, 4.5, 0, 7); g.fill(); } }
  } }, seed);
// ---------- sky ----------
const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, map: tex(16, 512, (g) => { const l = g.createLinearGradient(0, 0, 0, 512); l.addColorStop(0, "#2f7cc4"); l.addColorStop(0.34, "#6fb0dc"); l.addColorStop(0.5, "#dbe9ea"); l.addColorStop(1, "#dbe9ea"); g.fillStyle = l; g.fillRect(0, 0, 16, 512); }) }));
sky.layers.set(NOINK); scene.add(sky); export { sky };
const cloudT = [1, 2, 3].map((s) => tex(1024, 512, (g, r) => { const B: number[][] = []; for (let i = 0; i < 9; i++) B.push([180 + i * 82, 330 - Math.sin((i + .5) / 9 * 3.1) * (90 + r() * 90), 70 + r() * 60]); g.fillStyle = "#b9cfe2"; B.forEach(([x, y, a]) => { g.beginPath(); g.arc(x, y + 22, a, 0, 7); g.fill(); }); g.fillStyle = "#fffaf0"; B.forEach(([x, y, a]) => { g.beginPath(); g.arc(x - 6, y - 4, a * 0.95, 0, 7); g.fill(); }); g.clearRect(0, 385, 1024, 200); }, s * 99));
export const clouds = new THREE.Group(); scene.add(clouds);
for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), new THREE.MeshBasicMaterial({ map: cloudT[i % 3], transparent: true, fog: false, depthWrite: false })); const a = i / 16 * 6.283; m.position.set(Math.sin(a) * 400, 70 + (i * 37 % 90), Math.cos(a) * 400); m.lookAt(0, 60, 0); m.layers.set(NOINK); clouds.add(m); }
// ---------- street ----------
export const street = new THREE.Group(); scene.add(street);
const gnd = (p: THREE.Object3D, w: number, l: number, x: number, y: number, z: number, m: THREE.Material) => { const g = new THREE.Mesh(new THREE.PlaneGeometry(w, l), m); g.rotation.x = -Math.PI / 2; g.position.set(x, y, z); g.receiveShadow = true; p.add(g); return g; };
gnd(street, 11, 220, 0, 0, -40, lam("#ffffff", cob)); gnd(street, 160, 260, 0, -0.05, -40, lam("#a89c90")); const pv = pave.clone(); pv.repeat.set(1, 80);
for (const s of [-1, 1]) box(street, 2.6, 0.2, 220, s * 6.7, 0.1, -40, lam("#ffffff", pv));
export type House = { g: THREE.Group; x: number; z: number; w: number; h: number };
export const houses: House[] = []; const fac = [0, 1, 2, 3, 4, 5].map((i) => [facade(i, 9, 10.1 + (i % 3) * 3), 10.1 + (i % 3) * 3] as const);
const house = (p: THREE.Object3D, i: number, x: number, z: number, yaw: number) => {
  const [t, h] = fac[i % 6], g = new THREE.Group(), side = lam(["#9c5140", "#ad7048", "#864a45", "#a88560", "#745450", "#985636"][i % 6]); g.position.set(x, 0, z); g.rotation.y = yaw; p.add(g);
  box(g, 9, h, 9, 0, h / 2, -4.5, [side, side, lam("#5b4a50"), side, lam("#ffffff", t), side]); box(g, 9.4, 0.5, 9.6, 0, h + 0.1, -4.4, lam("#e2d2b2")); box(g, 9.2, 0.35, 0.5, 0, 3.75, 0.1, lam("#e2d2b2"));
  box(g, 0.9, 1.8, 0.9, -2.6, h + 1.1, -3, lam("#7e4236")); box(g, 0.9, 1.4, 0.9, 2.4, h + 0.9, -6, lam("#7e4236"));
  const a = box(g, 5.2, 0.1, 1.5, -1.2, 2.55, 0.75, lam("#ffffff", awn(AWN[i % 6]))); a.rotation.x = 0.42; return { g, x, z, w: 9, h };
};
for (let k = 0; k < 15; k++) for (const s of [-1, 1]) houses.push(house(street, k * 5 + (s > 0 ? 2 : 0) + (k >> 1), s * 8, 40 - k * 9.05, -s * Math.PI / 2));
export const lamps = new THREE.Group(); street.add(lamps);
for (let k = 0; k < 9; k++) for (const s of [-1, 1]) { const z = 30 - k * 14, m = lam("#2f3a3a"); cyl(lamps, 0.07, 0.1, 4, s * 5.7, 2, z, m, 8); cyl(lamps, 0.24, 0.14, 0.5, s * 5.7, 4.2, z, lam("#ffe7a0", null, { emissive: "#7a5a20" }), 6); cyl(lamps, 0.02, 0.32, 0.25, s * 5.7, 4.6, z, m, 6); }
// elevated railway crossing the street
export const el = new THREE.Group(); street.add(el); const iron = lam("#40605c");
for (const x of [-5, 5]) for (const z of [-1.6, 1.6]) box(el, 0.4, 6.4, 0.4, x, 3.2, z, iron);
for (const z of [-1.6, 1.6]) { box(el, 60, 0.6, 0.35, 0, 6.6, z, iron); for (let i = -14; i < 15; i++) { const d = box(el, 0.12, 2, 0.12, i * 2, 7.1, z * 1.35, iron); d.scale.y = 0.55; } box(el, 60, 0.1, 0.1, 0, 7.7, z * 1.35, iron); }
for (let i = -30; i < 30; i++) box(el, 0.35, 0.15, 3.6, i, 6.98, 0, lam("#6b4a34")); for (const z of [-0.75, 0.75]) box(el, 60, 0.12, 0.1, 0, 7.12, z, lam("#8f979c"));
export const tram = new THREE.Group(); el.add(tram);
{ const T = tex(1024, 320, (g) => { g.fillStyle = "#c9402f"; g.fillRect(0, 0, 1024, 320); g.fillStyle = "#f2dfb0"; g.fillRect(0, 30, 1024, 150); for (let i = 0; i < 8; i++) { g.fillStyle = "#2b2230"; g.fillRect(22 + i * 126, 44, 100, 122); g.fillStyle = "#8fc0cf"; g.fillRect(29 + i * 126, 51, 86, 108); } g.fillStyle = "#f2dfb0"; g.font = "700 58px Mont"; g.textAlign = "center"; g.fillText("BOSTON  ELEVATED", 512, 256); });
  const s = lam("#c9402f"), F = tex(320, 320, (g) => { g.fillStyle = "#c9402f"; g.fillRect(0, 0, 320, 320); g.fillStyle = "#f2dfb0"; g.fillRect(0, 30, 320, 150); for (let i = 0; i < 3; i++) { g.fillStyle = "#2b2230"; g.fillRect(16 + i * 100, 44, 88, 122); g.fillStyle = "#8fc0cf"; g.fillRect(22 + i * 100, 50, 76, 110); } g.fillStyle = "#fff0b0"; g.beginPath(); g.arc(160, 240, 26, 0, 7); g.fill(); });
  box(tram, 10, 2.7, 2.3, 0, 1.85, 0, [lam("#fff", F), lam("#fff", F), s, s, lam("#fff", T), lam("#fff", T)]); box(tram, 10.4, 0.25, 2.6, 0, 3.3, 0, lam("#5b4a50")); box(tram, 7, 0.35, 1.3, 0, 3.55, 0, lam("#8a7a6a")); for (const x of [-3.4, -2.2, 2.2, 3.4]) for (const z of [-0.8, 0.8]) { const w = cyl(tram, 0.38, 0.38, 0.15, x, 0.38, z, lam("#2b2a30"), 14); w.rotation.x = Math.PI / 2; } tram.position.y = 7.2; }
// ---------- molasses ----------
const streak = tex(1024, 1024, (g, r) => { g.fillStyle = "#8a4614"; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 90; i++) { const x = r() * 1024, y = r() * 1024, l = 120 + r() * 420, w = 5 + r() * 26; g.fillStyle = r() < 0.55 ? "rgba(58,22,8,.55)" : r() < 0.75 ? "rgba(196,110,34,.6)" : "rgba(255,186,84,.75)"; for (const o of [0, -1024]) { g.beginPath(); g.ellipse(x, y + o + l / 2, w * 0.5, l / 2, (r() - .5) * 0.08, 0, 7); g.fill(); } } });
export const syrup = new THREE.MeshPhongMaterial({ map: streak, color: "#d8a884", specular: "#b87f45", shininess: 40, side: THREE.DoubleSide });
const NX = 44, NP = 64, prof = new THREE.CatmullRomCurve3([[2.2, 0], [1.3, 0.5], [0.3, 1.9], [-0.4, 3.8], [0.1, 5.7], [1.5, 6.9], [2.5, 6.75], [2.0, 7.7], [0.2, 8.1], [-3, 7.5], [-8, 6], [-17, 4.4], [-34, 3.3], [-85, 2.6]].map(([a, b]) => new THREE.Vector3(a, b, 0)), false, "centripetal").getPoints(NP);
const wg = new THREE.PlaneGeometry(1, 1, NX, NP); export const wave = new THREE.Mesh(wg, syrup); wave.frustumCulled = false; wave.castShadow = wave.receiveShadow = true; street.add(wave);
{ const uv = wg.attributes.uv; let L = 0; for (let j = 0; j <= NP; j++) { if (j) L += prof[j].distanceTo(prof[j - 1]); for (let i = 0; i <= NX; i++) uv.setXY(j * (NX + 1) + i, i / NX * 1.6, -L / 12); } }
/** t drives wobble, zf the front position, k the height */
export const setWave = (t: number, zf: number, k = 1, w = 8) => {
  const p = wg.attributes.position; streak.offset.y = -t * 0.35;
  for (let j = 0; j <= NP; j++) for (let i = 0; i <= NX; i++) { const u = i / NX * 2 - 1, q = prof[j], up = cl(q.y / 7), x = u * w;
    const n = Math.sin(x * 0.75 + t * 1.7) * 0.75 + Math.sin(x * 1.9 - t * 2.3) * 0.38 + Math.sin(x * 3.7 + t * 3.1) * 0.14, bow = -2.2 * u * u;
    const y = q.y * k * (1 + 0.09 * Math.sin(x * 0.9 - t * 1.4) + 0.05 * Math.sin(x * 2.3 + t * 2)) * (1 - 0.12 * u * u) + (q.x < -4 ? 0.22 * Math.sin(q.x * 0.9 + x * 0.6 - t * 3) : 0);
    p.setXYZ(j * (NX + 1) + i, x, Math.max(0, y) + 0.02, zf + q.x * (0.5 + k * 0.5) + bow + n * (0.35 + up * 0.75) * (q.x > -6 ? 1 : 0)); }
  p.needsUpdate = true; wg.computeVertexNormals(); };
const fg = new THREE.PlaneGeometry(18, 130, 40, 160); fg.rotateX(-Math.PI / 2); const flatT = streak.clone(); flatT.repeat.set(1.2, 5); flatT.rotation = 0.25;
export const flood = new THREE.Mesh(fg, new THREE.MeshPhongMaterial({ map: flatT, color: "#c79c7c", specular: "#ffd9a0", shininess: 60 })); flood.receiveShadow = true; flood.position.set(0, 0, -20); street.add(flood);
export const floodY = (x: number, z: number, t: number) => 0.85 + 0.07 * Math.sin(x * 0.9 + t * 0.7) + 0.08 * Math.sin(z * 0.6 - t * 0.6 + x * 0.4);
export const setFlood = (t: number) => { const p = fg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, floodY(p.getX(i), p.getZ(i) - 20, t)); p.needsUpdate = true; fg.computeVertexNormals(); };
// ---------- tank + harbour ----------
export const yard = new THREE.Group(); scene.add(yard); export const TR = 13.7, TH = 15.2;
{ const c = cob.clone(); c.repeat.set(24, 40); gnd(yard, 110, 90, 0, 0, 15, lam("#fff6ea", c)); box(yard, 110, 3, 1, 0, -1.45, -30, lam("#8a7a6a")); }
const wt = tex(512, 512, (g, r) => { g.fillStyle = "#2f7f98"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 70; i++) { g.strokeStyle = r() < 0.5 ? "rgba(200,235,235,.6)" : "rgba(20,70,100,.5)"; g.lineWidth = 3 + r() * 4; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 30, y - 10, x + 60 + r() * 40, y); g.stroke(); } }); wt.repeat.set(24, 24); export const waterT = wt;
gnd(yard, 700, 400, 0, -1.4, -229, lam("#ffffff", wt));
const steelT = plates([140, 156, 166], 3), brownT = plates([120, 62, 28], 3); steelT.repeat.set(3, 1); 
export const tank = new THREE.Group(); yard.add(tank);
const wall = new THREE.Mesh(new THREE.CylinderGeometry(TR, TR, TH, 72, 1, true), lam("#ffffff", steelT)); wall.position.y = TH / 2; wall.castShadow = wall.receiveShadow = true; tank.add(wall);
export const roof = cyl(tank, 1, TR + 0.3, 2.2, 0, TH + 1.1, 0, lam("#6d7b84"), 72); export const cap = cyl(tank, 1.1, 1.1, 0.8, 0, TH + 2.4, 0, lam("#56636b")); cyl(tank, TR + 0.5, TR + 0.7, 0.6, 0, 0.3, 0, lam("#a89c8c"), 72);
export const ringM = [0.33, 0.66, 1].map((k) => { const r = new THREE.Mesh(new THREE.TorusGeometry(TR + 0.05, 0.16, 6, 72), lam("#5d6a73")); r.rotation.x = Math.PI / 2; r.position.y = TH * k - 0.1; tank.add(r); return r; });
let bg0: THREE.Mesh | null = null; const brownM = lam("#ffffff", brownT);
/** brown paint covering angles [a, a + len] (theta 0 = +z, positive toward +x) */
export const setPaint = (a: number, len: number) => { if (bg0) { tank.remove(bg0); bg0.geometry.dispose(); bg0 = null; } if (len <= 0.001) return; const b = brownT; b.repeat.set(3 * len / 6.2832, 1); bg0 = new THREE.Mesh(new THREE.CylinderGeometry(TR + 0.06, TR + 0.06, TH - 0.4, Math.max(2, Math.round(len * 12)), 1, true, a, len), brownM); bg0.position.y = TH / 2; bg0.receiveShadow = true; tank.add(bg0); };
export const partial = (k: number) => { wall.scale.y = k; wall.position.y = TH / 2 * k; steelT.repeat.y = k; roof.visible = cap.visible = k >= 1; ringM.forEach((r, i) => r.visible = [0.33, 0.66, 1][i] <= k + 0.001); };
// neighbours around the yard, wharf, ship
for (let i = 0; i < 6; i++) house(yard, i + 1, -29 - (i % 2), 36 - i * 9.3, Math.PI / 2), house(yard, i + 3, 30 + (i % 2), 36 - i * 9.3, -Math.PI / 2), house(yard, i + 2, -44, 34 - i * 9.3, Math.PI / 2), house(yard, i + 5, 45, 34 - i * 9.3, -Math.PI / 2);
export const backRow = new THREE.Group(); yard.add(backRow); for (let i = 0; i < 9; i++) house(backRow, i * 5 + 1, -39 + i * 9.7, 56, Math.PI);
box(yard, 9, 0.5, 34, 20, -0.1, -44, lam("#ffffff", wood)); for (let i = 0; i < 6; i++) for (const x of [16, 24]) cyl(yard, 0.3, 0.3, 4, x, -0.8, -31 - i * 5.5, lam("#6b4630"), 8);
export const ship = new THREE.Group(); yard.add(ship);
{ const sh = new THREE.Shape(); sh.moveTo(-15, 0); sh.lineTo(-13.5, -4); sh.lineTo(13, -4); sh.lineTo(17, 1); sh.lineTo(-15, 0); const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 6.5, bevelEnabled: false }), lam("#2c3a4a")); hull.castShadow = true; hull.position.set(0, 2.8, -3.2); ship.add(hull); box(ship, 29, 0.5, 6.9, 0.5, 2.9, 0, lam("#c8443a")); box(ship, 9, 3, 4.6, -4, 4.6, 0, lam("#f0e6d0")); box(ship, 5, 2, 4, -4, 7.1, 0, lam("#f0e6d0")); cyl(ship, 0.9, 1, 5, -5, 10, 0, lam("#c8443a")); cyl(ship, 1, 1, 1, -5, 12.6, 0, lam("#2c2a34")); cyl(ship, 0.12, 0.16, 11, 9, 8, 0, lam("#6b4630"), 8); ship.position.set(12, -1.4, -50); }
for (const [x, z] of [[17, 14], [18.6, 14.4], [17.8, 15.8], [-17, 9], [-18.6, 9.8], [9.5, 17.5], [10.9, 17.2], [-9.8, 17.6], [-20, 20], [21, 22], [20, 23.2]]) barrel(yard, x, 0, z);
export function barrel(p: THREE.Object3D, x: number, y: number, z: number, s = 1, label = "") {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); p.add(g); const pts = [[0, 0], [0.5, 0], [0.62, 0.35], [0.66, 0.7], [0.62, 1.05], [0.5, 1.4], [0, 1.4]].map(([a, b]) => new THREE.Vector2(a, b)); const w = wood.clone(); w.rotation = Math.PI / 2; w.repeat.set(1, 2);
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), lam("#e2b48a", w)); m.castShadow = m.receiveShadow = true; g.add(m); for (const h of [0.25, 1.15]) { const r = cyl(g, 0.63, 0.63, 0.12, 0, h, 0, lam("#4a4650")); r.scale.set(0.975, 1, 0.975); }
  if (label) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.675, 0.675, 0.42, 24, 1, true, -0.75, 1.5), lam("#ffffff", tex(512, 144, (c) => { c.fillStyle = "#f3e4bf"; c.fillRect(0, 0, 512, 144); c.fillStyle = "#4a2412"; c.font = "700 68px Mont"; c.textAlign = "center"; c.fillText(label, 256, 97); }))); l.position.y = 0.7; g.add(l); } return g; }
// ---------- kitchen table ----------
export const table = new THREE.Group(); scene.add(table);
{ const w = wood.clone(); w.repeat.set(1.5, 1); box(table, 14, 0.4, 8, 0, -0.2, 0, lam("#ffdcb4", w)); const wp = tex(256, 256, (g) => { g.fillStyle = "#2f7d74"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#3d9185"; g.fillRect(0, 0, 128, 256); g.fillStyle = "#f2dfb0"; for (const [x, y] of [[64, 64], [192, 192]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } }); wp.repeat.set(12, 6); box(table, 30, 14, 0.2, 0, 3, -5, lam("#ffffff", wp)); }
export const jar = new THREE.Group(); table.add(jar); jar.position.set(-1.7, 0, 0);
{ cyl(jar, 0.85, 0.85, 2.0, 0, 1, 0, new THREE.MeshPhongMaterial({ color: "#5a2a0e", specular: "#ffc27a", shininess: 80 }), 40); cyl(jar, 0.72, 0.86, 0.25, 0, 2.1, 0, new THREE.MeshPhongMaterial({ color: "#c98a55", specular: "#fff", shininess: 80 }), 40); const r = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.07, 8, 40), lam("#e9c9a0")); r.rotation.x = Math.PI / 2; r.position.y = 2.24; jar.add(r); const s = cyl(jar, 0.68, 0.68, 0.05, 0, 2.2, 0, syrup, 40); s.castShadow = false;
  const l = new THREE.Mesh(new THREE.CylinderGeometry(0.87, 0.87, 1.05, 40, 1, true, -1.05, 2.1), lam("#ffffff", tex(1024, 576, (g) => { g.fillStyle = "#f6e6bf"; g.fillRect(0, 0, 1024, 576); g.strokeStyle = "#b3402e"; g.lineWidth = 22; g.strokeRect(28, 28, 968, 520); g.fillStyle = "#4a2010"; g.textAlign = "center"; g.font = "700 150px Mont"; g.fillText("MOLASSES", 512, 320); g.font = "700 62px Mont"; g.fillStyle = "#b3402e"; g.fillText("THICK & SWEET", 512, 440); }))); l.position.y = 1; jar.add(l); }
export const pour = cyl(table, 0.16, 0.1, 1, -1.7, 3, 0, new THREE.MeshPhongMaterial({ color: "#8a4614", specular: "#ffc27a", shininess: 80 }), 16);
export const spoon = new THREE.Group(); table.add(spoon); { const m = lam("#b98a58"), b = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 12), m); b.scale.set(1, 0.4, 0.75); b.castShadow = true; spoon.add(b); const h = cyl(spoon, 0.09, 0.12, 3.6, 1.95, 0.75, 0, m, 10); h.rotation.z = -1.2; const s = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 10), syrup); s.scale.set(1, 0.4, 0.75); s.position.y = 0.06; spoon.add(s); }
cyl(table, 1.25, 1.0, 0.14, 1.9, 0.07, 0.2, lam("#f4f1ea"), 40);
// ---------- calendar ----------
export const calWall = new THREE.Group(); scene.add(calWall); { const wp = tex(256, 256, (g) => { g.fillStyle = "#7a4a3a"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#875545"; g.fillRect(0, 0, 128, 256); }); wp.repeat.set(16, 1); box(calWall, 30, 16, 0.3, 0, 0, -0.3, lam("#ffffff", wp)); box(calWall, 4.4, 5.2, 0.12, 0, 0, 0, lam("#5a3422")); }
export const calPages = [1915, 1916, 1917, 1918, 1919].map((y, i) => { const g = new THREE.Group(); g.position.set(0, 2.2, 0.1 + i * 0.03); calWall.add(g); const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 4.5), lam("#ffffff", tex(800, 900, (c) => { c.fillStyle = "#f7edd4"; c.fillRect(0, 0, 800, 900); c.fillStyle = "#b3402e"; c.fillRect(0, 0, 800, 210); c.fillStyle = "#f7edd4"; c.font = "700 120px Mont"; c.textAlign = "center"; c.fillText(y === 1919 ? "JANUARY" : "BOSTON", 400, 150); c.fillStyle = "#34202a"; c.font = "700 300px Mont"; c.fillText(String(y), 400, 640); c.strokeStyle = "#34202a"; c.lineWidth = 10; c.strokeRect(5, 5, 790, 890); }), { side: THREE.DoubleSide })); m.position.y = -2.2; m.castShadow = true; g.add(m); return g; });
export const debris = new THREE.Group(); street.add(debris); { const r = rng(5); for (let i = 0; i < 26; i++) { if (i % 5 === 0) { const b = barrel(debris, 0, 0, 0); b.userData.s = r() * 9; } else { const b = box(debris, 0.25 + r() * 0.3, 0.1, 1.4 + r() * 2.2, 0, 0, 0, lam(["#c08a58", "#8a5a3a", "#d9b98a", "#7e4236"][i % 4])); b.userData.s = r() * 9; } } }
