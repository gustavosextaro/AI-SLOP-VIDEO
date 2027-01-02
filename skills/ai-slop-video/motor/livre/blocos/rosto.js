/* BLOCOS, o rosto: desenho chapado numa folha pequena, trocado a cada emoção. Nada de malha: olho, sobrancelha e boca são traço.
   Cada expressão é uma lista de números, então uma vira outra aos poucos. */
import { THREE, mix, limita } from './base.js';
import { firmaPele } from './materiais.js';
/* s: sobrancelha [altura, inclinação para dentro, arco]  o: olho [abertura, tamanho, pálpebra de baixo]
   b: boca [curva, largura, abertura, dente, torta]  r: rubor  l: lágrima  w: suor */
const E = (s, o, b, x = {}) => ({ s, o, b, r: 0, l: 0, w: 0, ...x });
export const EXPRESSOES = {
  neutro: E([0, 0, 0.3], [1, 1, 0], [0.08, 0.5, 0, 0, 0]),
  feliz: E([0.25, -0.1, 0.5], [0.95, 1, 0.25], [0.9, 0.8, 0.5, 1, 0], { r: 0.5 }),
  sorriso: E([0.12, -0.05, 0.4], [1, 1, 0.1], [0.7, 0.68, 0, 0, 0], { r: 0.35 }),
  orgulho: E([0.35, 0.1, 0.2], [0.62, 1, 0.1], [0.55, 0.6, 0, 0, 0.5], { r: 0.15 }),
  triste: E([0.05, -0.75, 0.1], [0.72, 1, 0], [-0.7, 0.5, 0, 0, 0]),
  choro: E([0.15, -0.95, 0.1], [0.45, 1, 0.3], [-0.85, 0.72, 0.5, 0, 0], { l: 1, r: 0.4 }),
  susto: E([0.95, -0.2, 0.6], [1.32, 0.72, 0], [-0.1, 0.34, 0.85, 0, 0]),
  medo: E([0.6, -0.85, 0.2], [1.2, 0.75, 0], [-0.45, 0.72, 0.22, 1, 0], { w: 1 }),
  raiva: E([-0.5, 0.95, 0], [0.78, 0.9, 0.15], [-0.6, 0.66, 0.32, 1, 0], { r: 0.25 }),
  serio: E([-0.2, 0.35, 0.1], [0.82, 1, 0], [-0.14, 0.5, 0, 0, 0]),
  desconfia: E([0.1, 0.45, 0.1], [0.5, 1, 0.3], [-0.1, 0.42, 0, 0, 0.8]),
  maldade: E([-0.35, 0.9, 0.1], [0.68, 0.95, 0.2], [0.85, 0.85, 0.3, 1, 0.45]),
  ideia: E([0.8, -0.1, 0.6], [1.22, 1, 0], [0.6, 0.55, 0.36, 1, 0]),
  alivio: E([0.2, -0.4, 0.5], [0.06, 1, 0.3], [0.5, 0.52, 0.12, 0, 0], { r: 0.3, w: 0.5 }),
  nojo: E([-0.1, 0.5, 0], [0.55, 1, 0.45], [-0.5, 0.5, 0.1, 0, 0.9]),
  fecha: E([0, 0.1, 0.3], [0.04, 1, 0], [0.1, 0.45, 0, 0, 0]),
  grita: E([-0.35, 0.75, 0], [0.05, 1, 0.3], [-0.3, 0.72, 1.15, 1, 0], { r: 0.4 }), // olho apertado e boca aberta: espirro, grito, esforço
};
/* formato da boca na fala: [largura, abertura, dente]. Saem de motor/boca.js */
export const BOCAS = { X: null, A: [0.72, 0.85, 0.7], E: [0.9, 0.5, 1], I: [0.95, 0.26, 1], O: [0.46, 0.75, 0], U: [0.3, 0.42, 0], M: [0.55, 0, 0], F: [0.62, 0.16, 1], L: [0.66, 0.42, 1] };
const mistura = (a, b, u) => { const o = {}; for (const k of ['s', 'o', 'b', 'r', 'l', 'w']) o[k] = mix(a[k], b[k], u); return o; };
export function expressao(q) { // 'susto' | ['neutro', 'susto', 0.4]
  const acha = n => { const e = EXPRESSOES[n]; if (!e) throw Error(`expressão "${n}" não existe. Há: ${Object.keys(EXPRESSOES).join(', ')}`); return e; };
  return Array.isArray(q) ? mistura(acha(q[0]), acha(q[1]), limita(q[2])) : acha(q);
}
const LADO = 384;
export function criarRosto(f) {
  const c = document.createElement('canvas'); c.width = c.height = LADO;
  const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c), mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
  firmaPele(mat); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; mat.userData.semSombra = true;
  let chave = '', pup = [];

  const S = LADO / 2, tinta = f.traco || '#1b1310', olhoCor = f.olhos || '#3a2416', dist = 0.37 * (f.olhosLonge || 1), tam = f.olhosTam || 1;
  function desenha(e, { olhaX = 0, olhaY = 0, pisca = 0, boca = null, t = 0 } = {}) {
    const abre = e.o[0] * (1 - pisca), b = boca ? [e.b[0] * 0.6, mix(e.b[1], boca[0], 0.75), boca[1], boca[2], e.b[4]] : e.b, k = [...e.s, abre, e.o[1], e.o[2], ...b, e.r, e.l, e.w, olhaX, olhaY, e.l > 0.02 || e.w > 0.02 ? Math.floor(t * 15) : 0].map(v => v.toFixed(2)).join();
    const forma = [b[2], b[1]]; // abertura e largura da boca
    if (k === chave) return forma; chave = k; pup = [];
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, LADO, LADO); g.translate(S, S); g.scale(S, S); g.lineCap = g.lineJoin = 'round';
    for (const l of [-1, 1]) {
      if (e.r > 0.02) { g.fillStyle = `rgba(232,84,72,${0.34 * e.r})`; g.beginPath(); g.ellipse(l * (dist + 0.16), 0.22, 0.16, 0.1, 0, 0, 7); g.fill(); }
      const x = l * dist, y = -0.1, rx = 0.15 * tam, ry = 0.215 * tam * Math.max(abre, 0.03);
      if (abre < 0.14) { g.strokeStyle = tinta; g.lineWidth = 0.05; g.beginPath(); g.moveTo(x - rx, y + 0.02); g.quadraticCurveTo(x, y + 0.02 + (e.o[2] > 0.2 ? -0.1 : 0.1), x + rx, y + 0.02); g.stroke(); }
      else {
        g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = '#fffdf7'; g.fill(); g.clip();
        const px = x + olhaX * 0.062, py = y + olhaY * 0.085, pr = 0.108 * tam * e.o[1];
        if (abre > 0.3) pup.push([px + pr * 0.12, py - pr * 0.02, pr * 0.3]); // onde olhar se a luz estourou: o meio escuro, fora dos dois brilhos
        g.fillStyle = olhoCor; g.beginPath(); g.ellipse(px, py, pr, pr * 1.16, 0, 0, 7); g.fill(); g.fillStyle = '#0c0807'; g.beginPath(); g.ellipse(px, py, pr * 0.62, pr * 0.76, 0, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.ellipse(px - pr * 0.34, py - pr * 0.46, pr * 0.32, pr * 0.36, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(px + pr * 0.36, py + pr * 0.4, pr * 0.14, pr * 0.16, 0, 0, 7); g.fill();
        if (e.o[2] > 0.02) { g.fillStyle = f.pele; g.beginPath(); g.ellipse(x, y + ry * (2.1 - e.o[2]), rx * 1.5, ry, 0, 0, 7); g.fill(); }
        g.restore();
        g.strokeStyle = tinta; g.lineWidth = 0.042; g.beginPath(); g.ellipse(x, y, rx, ry, 0, Math.PI * 1.06, Math.PI * 1.94); g.stroke();
        if (f.cilios) { g.lineWidth = 0.034; for (const i of [0, 1]) { const a = -0.55 - i * 0.42, cx = x + l * Math.cos(a) * rx, cy = y + Math.sin(a) * ry; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + l * 0.07, cy - 0.055); g.stroke(); } }
      }
      const sy = y - 0.3 - e.s[0] * 0.13, inc = e.s[1] * 0.12;
      g.strokeStyle = f.sobrancelha || f.cabelo?.cor || tinta; g.lineWidth = 0.072 * (f.sobrancelhaGrossa || 1); g.beginPath(); g.moveTo(x - l * 0.15, sy + inc); g.quadraticCurveTo(x, sy - e.s[2] * 0.1, x + l * 0.16, sy - inc * 0.7); g.stroke();
      if (e.l > 0.02) for (const i of [0, 1]) { const q = (t * 0.9 + i * 0.5 + (l > 0 ? 0.2 : 0)) % 1; g.fillStyle = `rgba(120,200,255,${0.9 * e.l})`; g.beginPath(); g.ellipse(x + l * 0.05, y + ry + 0.02 + q * 0.62, 0.042, 0.072, 0, 0, 7); g.fill(); }
      if (f.oculos) { g.strokeStyle = f.oculos === true ? '#20242c' : f.oculos; g.lineWidth = 0.055; g.beginPath(); g.roundRect(x - 0.225, y - 0.235, 0.45, 0.46, 0.13); g.stroke(); g.fillStyle = 'rgba(190,230,255,.13)'; g.fill(); if (l > 0) { g.beginPath(); g.moveTo(-dist + 0.225, y); g.lineTo(dist - 0.225, y); g.stroke(); } }
    }
    if (f.sardas) { g.fillStyle = 'rgba(150,76,40,.55)'; for (const l of [-1, 1]) for (const [x, y] of [[0.24, 0.2], [0.36, 0.26], [0.46, 0.19]]) { g.beginPath(); g.arc(l * x, y, 0.02, 0, 7); g.fill(); } }
    if (e.w > 0.02) { const q = (t * 0.55) % 1; g.fillStyle = `rgba(140,215,255,${0.95 * e.w * (1 - q * 0.5)})`; g.beginPath(); g.moveTo(0.72, -0.6 + q * 0.5); g.quadraticCurveTo(0.8, -0.42 + q * 0.5, 0.72, -0.4 + q * 0.5); g.quadraticCurveTo(0.64, -0.42 + q * 0.5, 0.72, -0.6 + q * 0.5); g.fill(); }
    // boca
    const [curva, larg, ab, dente, torta] = b, W = 0.34 * larg, y0 = 0.45, sobe = curva * 0.13, tt = torta * 0.06;
    if (ab < 0.05) { g.strokeStyle = tinta; g.lineWidth = 0.058; g.beginPath(); g.moveTo(-W, y0 - sobe * 0.6 + tt); g.quadraticCurveTo(0, y0 + sobe * 1.3, W, y0 - sobe * 0.6 - tt); g.stroke(); }
    else {
      const h = 0.05 + ab * 0.26, B = new Path2D(); B.moveTo(-W, y0 - sobe * 0.5 + tt); B.quadraticCurveTo(0, y0 - h * (0.45 + Math.max(0, -curva) * 0.6) + sobe * 0.55, W, y0 - sobe * 0.5 - tt); B.bezierCurveTo(W * 0.95, y0 + h * 1.05, -W * 0.95, y0 + h * 1.05, -W, y0 - sobe * 0.5 + tt); B.closePath();
      g.fillStyle = '#4a1214'; g.fill(B); g.save(); g.clip(B); g.fillStyle = '#e0605c'; g.beginPath(); g.ellipse(0, y0 + h * 0.85, W * 0.66, h * 0.42, 0, 0, 7); g.fill(); if (dente > 0.3) { g.fillStyle = '#fffaf0'; g.fillRect(-W, y0 - h - 0.04, 2 * W, h * 0.86 + 0.05); } g.restore(); g.strokeStyle = tinta; g.lineWidth = 0.044; g.stroke(B);
    }
    if (f.bigode) { g.fillStyle = f.bigode === true ? f.cabelo?.cor || '#3a2416' : f.bigode; for (const l of [-1, 1]) { g.beginPath(); g.moveTo(0, 0.24); g.bezierCurveTo(l * 0.18, 0.2, l * 0.34, 0.27, l * 0.46, 0.38); g.bezierCurveTo(l * 0.3, 0.43, l * 0.12, 0.39, 0, 0.33); g.fill(); } }
    tex.needsUpdate = true; return forma;
  }
  return { mat, desenha, canvas: c, pupilas: () => pup };
}
