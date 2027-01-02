/* BLOCOS, peças de base: contas, sorteio, caixa de canto arredondado com medida em metros, e o lote que junta peças paradas
   numa malha só por material (um cenário de mil objetos vira uma dúzia de desenhos). */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, u) => (Array.isArray(a) ? a.map((v, i) => mix(v, b[i], u)) : a + (b - a) * u);
export const suave = u => ((u = limita(u)), u * u * (3 - 2 * u));
export const chega = u => 1 - (1 - limita(u)) ** 3; // rápido e assenta
export const parte = u => limita(u) ** 2.5; // devagar e dispara
export const passa = u => ((u = limita(u)), 1 - (1 - u) ** 3 * Math.cos(u * 5)); // passa do ponto e volta
export const entre = (x, a, b) => limita((x - a) / (b - a));
export const GRAU = Math.PI / 180;
export function sorteio(semente = 1) {
  let a = (Math.imul(semente | 0, 2654435761) ^ 0x9e3779b9) | 0;
  const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r();
  r.entre = (x, y) => x + (y - x) * r();
  r.um = L => L[Math.floor(r() * L.length)];
  return r;
}
/* a textura vale "metros por repetição": a pedra tem o mesmo tamanho no muro grande e no pequeno */
export function emMetros(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [u, v] = ay >= ax && ay >= az ? [p.getX(i), p.getZ(i)] : ax >= az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv[i * 2] = u; uv[i * 2 + 1] = v;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}
/* caixa de quina chanfrada: 44 triângulos. Leve o bastante para milhares por cenário, e a quina ainda pega luz */
function chanfrada(w, h, d, r) {
  const P = [], Nn = [], m = [w / 2, h / 2, d / 2], ponto = (e, s) => s.map((v, i) => v * (i === e ? m[i] : m[i] - r)), normal = (e, s) => s.map((v, i) => (i === e ? v : 0));
  const tri = (a, b, c) => { const u = V(...a[0]), v = V(...b[0]), x = V(...c[0]), n = v.clone().sub(u).cross(x.clone().sub(u)); for (const q of n.dot(u.add(v).add(x)) > 0 ? [a, b, c] : [a, c, b]) { P.push(...q[0]); Nn.push(...q[1]); } }, v = (e, s) => [ponto(e, s), normal(e, s)], quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  for (let e = 0; e < 3; e++) { const f = (e + 1) % 3, g = (e + 2) % 3; for (const s of [-1, 1]) { const q = (a, b) => { const o = [0, 0, 0]; o[e] = s; o[f] = a; o[g] = b; return v(e, o); }; quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)); for (const t of [-1, 1]) { const k = (face, b) => { const o = [0, 0, 0]; o[e] = s; o[f] = t; o[g] = b; return v(face, o); }; quad(k(e, -1), k(e, 1), k(f, 1), k(f, -1)); } } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(v(0, [x, y, z]), v(1, [x, y, z]), v(2, [x, y, z]));
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); return geo;
}
const caixas = new Map();
export function caixa(w, h, d, raio = 0.02, lados = 1) {
  const r = Math.min(raio, w / 2.02, h / 2.02, d / 2.02), k = [w, h, d, r, lados].map(x => x.toFixed(4)).join();
  if (!caixas.has(k)) { if (caixas.size > 6000) caixas.clear(); caixas.set(k, emMetros(r <= 0.0022 ? new THREE.BoxGeometry(w, h, d).toNonIndexed() : lados > 1 ? new RoundedBoxGeometry(w, h, d, lados, r) : chanfrada(w, h, d, r))); }
  return caixas.get(k);
}
export const cilindro = (r1, r2, h, n = 20) => emMetros(new THREE.CylinderGeometry(r1, r2, h, n).toNonIndexed());
export const bola = (r, det = 2) => emMetros(new THREE.IcosahedronGeometry(r, det));
/* telhado de duas águas, de lado a lado em x */
export function prisma(w, h, d) {
  const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]), g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
  g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2);
  return emMetros(g.index ? g.toNonIndexed() : g);
}
const cor3 = new THREE.Color();
export const pinta = (geo, cor) => {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(), n = g.attributes.position.count, k = new Float32Array(n * 3);
  cor3.set(cor);
  for (let i = 0; i < n; i++) cor3.toArray(k, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(k, 3));
  for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) g.deleteAttribute(a);
  return g;
};
/* L.por(geometria, material, cor, [x,y,z], [rx,ry,rz], escala) e no fim L.fecha(pai) */
export class Lote {
  constructor(mats) { this.mats = mats; this.porMat = new Map(); this.pilha = [new THREE.Matrix4()]; this.nome = null; this.peca = 0; }
  /* tudo o que for posto dentro de fn é uma peça só, com nome: a vigia sabe dizer "poste" em vez de "algo de metal" */
  peca1(nome, fn) { if (this.nome) return fn(this); this.nome = nome; this.peca++; try { return fn(this); } finally { this.nome = null; } }
  get m() { return this.pilha.at(-1); }
  /* tudo o que for posto dentro de fn anda junto */
  em(pos, ry, fn, escala = 1) { this.pilha.push(this.m.clone().multiply(new THREE.Matrix4().compose(V(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)), V(escala, escala, escala)))); fn(this); this.pilha.pop(); return this; }
  por(geo, mat, cor = '#ffffff', p = [0, 0, 0], r = [0, 0, 0], e = 1) {
    if (!this.mats[mat]) throw Error(`material "${mat}" não existe. Há: ${Object.keys(this.mats).join(', ')}`);
    const g = pinta(geo, cor), s = Array.isArray(e) ? V(...e) : V(e, e, e);
    g.applyMatrix4(this.m.clone().multiply(new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r, 'YXZ')), s)));
    if (!this.porMat.has(mat)) this.porMat.set(mat, []);
    g.userData = { nome: this.nome, peca: this.nome ? this.peca : undefined };
    this.porMat.get(mat).push(g);
    return this;
  }
  fecha(pai, { tipo = 'cenario', sombra = true } = {}) {
    const o = [];
    for (const [mat, L] of this.porMat) {
      const m = new THREE.Mesh(mergeGeometries(L), this.mats[mat]);
      if (tipo !== 'gente') { let de = 0; m.userData.reg = L.map(g => { g.computeBoundingBox(); const n = g.attributes.position.count, o = { ...g.userData, de, n, box: [...g.boundingBox.min.toArray(), ...g.boundingBox.max.toArray()] }; de += n; return o; }); }
      m.castShadow = sombra && !this.mats[mat].userData.semSombra; m.receiveShadow = true; m.userData.tipo = this.mats[mat].userData.tipo || tipo;
      if (pai) pai.add(m);
      o.push(m);
    }
    this.porMat.clear();
    return o;
  }
}
