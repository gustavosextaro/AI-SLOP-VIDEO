/* BLOCOS, materiais pintados por código: cor e relevo saem do mesmo desenho. A cor do objeto multiplica a da textura,
   por isso as texturas são claras. Nada aqui é foto nem arquivo de terceiros. */
import { THREE, sorteio } from './base.js';
const N = 512;
function folha(faz, semente) {
  const t = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c.getContext('2d'); }, c = t(), b = t(), R = sorteio(semente);
  c.fillStyle = '#fff'; b.fillStyle = '#808080'; c.fillRect(0, 0, N, N); b.fillRect(0, 0, N, N);
  faz(c, b, R);
  return [c.canvas, b.canvas];
}
const cinza = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;
/* desenha também nas bordas opostas: a repetição não mostra emenda */
const emVolta = (x, y, r, f) => { for (const i of [-N, 0, N]) for (const j of [-N, 0, N]) if (x + i > -r && x + i < N + r && y + j > -r && y + j < N + r) f(x + i, y + j); };
function manchas(g, R, n, r0, r1, v0, v1, a) { for (let i = 0; i < n; i++) { const r = R.entre(r0, r1), x = R() * N, y = R() * N, v = R.entre(v0, v1); emVolta(x, y, r, (x, y) => { const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, cinza(v, a)); k.addColorStop(1, cinza(v, 0)); g.fillStyle = k; g.fillRect(x - r, y - r, 2 * r, 2 * r); }); } }
function pontos(g, R, n, t, v0, v1, a) { for (let i = 0; i < n; i++) { g.fillStyle = cinza(R.entre(v0, v1), a); g.fillRect(R() * N, R() * N, t * (0.5 + R()), t * (0.5 + R())); } }
const canto = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
/* peças em fiadas, com junta funda: tijolo, pedra, laje */
const fiadas = (lin, col, junta, raio, varia, irregular = 0) => (c, b, R) => {
  c.fillStyle = cinza(150); c.fillRect(0, 0, N, N); b.fillStyle = cinza(30); b.fillRect(0, 0, N, N);
  const h = N / lin;
  for (let l = 0; l < lin; l++) {
    const larg = [...Array(col)].map(() => 1 + (R() - 0.5) * irregular), soma = larg.reduce((a, v) => a + v, 0), desloca = (l % 2) * (N / col / 2) + R() * irregular * 40;
    let x = desloca;
    for (const q of larg) {
      const w = (q / soma) * N, v = 255 - R() * varia, rel = 150 + R() * 70;
      for (const dx of [0, -N]) {
        const X = x + dx + junta / 2, Y = l * h + junta / 2, W = w - junta, H = h - junta;
        if (X > N || X + W < 0) continue;
        c.fillStyle = cinza(v); canto(c, X, Y, W, H, raio);
        const k = b.createLinearGradient(0, Y, 0, Y + H); k.addColorStop(0, cinza(rel + 25)); k.addColorStop(0.15, cinza(rel)); k.addColorStop(0.85, cinza(rel)); k.addColorStop(1, cinza(rel - 50)); b.fillStyle = k; canto(b, X, Y, W, H, raio);
        c.fillStyle = cinza(255, 0.25); c.fillRect(X + raio, Y + 1, W - raio * 2, 3); c.fillStyle = cinza(0, 0.1); c.fillRect(X + raio, Y + H - 5, W - raio * 2, 4);
      }
      x += w;
    }
  }
  manchas(c, R, 26, 30, 110, 60, 200, 0.1); pontos(c, R, 5000, 2.5, 60, 255, 0.13); pontos(b, R, 7000, 3, 40, 230, 0.2);
};
const DESENHOS = {
  liso: (c, b, R) => { manchas(c, R, 20, 50, 150, 200, 255, 0.12); pontos(c, R, 2500, 2, 170, 255, 0.1); pontos(b, R, 3500, 2.5, 100, 160, 0.16); },
  reboco: (c, b, R) => { manchas(c, R, 34, 40, 170, 130, 255, 0.12); manchas(b, R, 90, 10, 45, 70, 200, 0.22); pontos(c, R, 5000, 2.5, 110, 255, 0.12); pontos(b, R, 9000, 3, 40, 220, 0.2); for (let i = 0; i < 5; i++) { let x = R() * N, y = R() * N; for (const g of [c, b]) { g.strokeStyle = cinza(60, g === c ? 0.16 : 0.5); g.lineWidth = 1.6; } c.beginPath(); b.beginPath(); c.moveTo(x, y); b.moveTo(x, y); for (let j = 0; j < 7; j++) { x += R.entre(-22, 22); y += R.entre(6, 22); c.lineTo(x, y); b.lineTo(x, y); } c.stroke(); b.stroke(); } },
  tijolo: fiadas(8, 4, 9, 5, 70),
  pedra: fiadas(5, 4, 11, 20, 90, 0.9),
  laje: fiadas(3, 3, 8, 7, 60, 0.3),
  azulejo: fiadas(6, 6, 6, 4, 22),
  telha: (c, b, R) => { const n = 8, h = N / 6, w = N / n; for (let l = 5; l >= 0; l--) for (let i = -1; i <= n; i++) { const x = i * w + (l % 2) * (w / 2), y = l * h, v = 255 - R() * 75; for (const g of [c, b]) { const k = g.createLinearGradient(x, 0, x + w, 0); const e = g === c ? [v * 0.72, v, v * 0.7] : [60, 235, 50]; k.addColorStop(0, cinza(e[0])); k.addColorStop(0.45, cinza(e[1])); k.addColorStop(1, cinza(e[2])); g.fillStyle = k; g.beginPath(); g.roundRect(x + 1, y - 10, w - 2, h + 12, [0, 0, w / 2, w / 2]); g.fill(); g.strokeStyle = cinza(40, 0.35); g.lineWidth = 2; g.stroke(); } } pontos(c, R, 2500, 2.5, 90, 255, 0.12); },
  madeira: (c, b, R) => { const n = 4, w = N / n; for (let i = 0; i < n; i++) { const v = R.entre(195, 250); c.fillStyle = cinza(v); c.fillRect(i * w, 0, w, N); for (let j = 0; j < 30; j++) { const x = i * w + R() * w, a = R.entre(1, 5), f = 1 + Math.floor(R() * 2); for (const g of [c, b]) { g.strokeStyle = cinza(R.entre(70, 150), g === c ? 0.2 : 0.35); g.lineWidth = R.entre(0.8, 2.6); g.beginPath(); for (let y = 0; y <= N; y += 16) g.lineTo(x + a * Math.sin((y / N) * f * 6.283), y); g.stroke(); } } if (R() < 0.7) { const x = (i + R.entre(0.3, 0.7)) * w, y = R.entre(60, N - 60); for (let q = 5; q > 0; q--) { c.strokeStyle = cinza(70, 0.28); c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, q * 3, q * 6, 0, 0, 7); c.stroke(); } } for (const g of [c, b]) { g.fillStyle = cinza(25, g === c ? 0.55 : 0.95); g.fillRect(i * w - 2, 0, 4, N); } } },
  tecido: (c, b, R) => { for (let i = 0; i < N; i += 6) { for (const [g, a] of [[c, 0.05], [b, 0.5]]) { g.fillStyle = cinza(40, a); g.fillRect(i, 0, 2, N); g.fillRect(0, i, N, 2); g.fillStyle = cinza(255, a); g.fillRect(i + 3, 0, 2, N); } } manchas(c, R, 16, 40, 130, 130, 255, 0.1); },
  grama: (c, b, R) => { manchas(c, R, 60, 20, 90, 120, 255, 0.28); for (let i = 0; i < 5200; i++) { const x = R() * N, y = R() * N, h = R.entre(6, 17), d = R.entre(-5, 5), v = R.entre(120, 255); for (const g of [c, b]) { g.strokeStyle = cinza(v, g === c ? 0.42 : 0.6); g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + d, y - h); g.stroke(); } } },
  terra: (c, b, R) => { manchas(c, R, 60, 20, 100, 100, 255, 0.22); manchas(b, R, 120, 6, 30, 40, 220, 0.4); pontos(c, R, 5000, 4, 90, 255, 0.2); pontos(b, R, 5000, 5, 40, 240, 0.35); },
  asfalto: (c, b, R) => { pontos(c, R, 16000, 3.4, 110, 255, 0.28); pontos(b, R, 16000, 3.4, 30, 240, 0.5); manchas(c, R, 20, 50, 150, 90, 200, 0.12); },
  folha: (c, b, R) => { for (let i = 0; i < 900; i++) { const x = R() * N, y = R() * N, r = R.entre(10, 24), a = R() * 6.28, v = R.entre(130, 255); emVolta(x, y, r, (x, y) => { for (const g of [c, b]) { g.fillStyle = cinza(v, g === c ? 0.75 : 0.85); g.beginPath(); g.ellipse(x, y, r, r * 0.45, a, 0, 7); g.fill(); g.strokeStyle = cinza(60, 0.22); g.stroke(); } }); } },
  papelao: (c, b, R) => { for (let i = 0; i < N; i += 10) { c.fillStyle = cinza(120, 0.07); c.fillRect(0, i, N, 4); b.fillStyle = cinza(70, 0.3); b.fillRect(0, i, N, 4); } manchas(c, R, 18, 40, 120, 140, 255, 0.12); pontos(c, R, 1800, 3, 110, 255, 0.12); },
  agua: (c, b, R) => { for (let i = 0; i < 90; i++) { const y = R() * N, x = R() * N, w = R.entre(40, 170); emVolta(x, y, w, (x, y) => { b.fillStyle = cinza(235, 0.22); b.beginPath(); b.ellipse(x, y, w, 5, 0, 0, 7); b.fill(); c.fillStyle = cinza(255, 0.18); c.beginPath(); c.ellipse(x, y, w * 0.7, 2.6, 0, 0, 7); c.fill(); }); } c.globalCompositeOperation = 'destination-over'; c.fillStyle = cinza(215); c.fillRect(0, 0, N, N); },
};
/* metros: tamanho de uma repetição. aspero, metal, relevo: do material pronto */
const FICHAS = {
  liso: [1.2, 0.62, 0, 0.5], reboco: [2.2, 0.92, 0, 2.2], tijolo: [1.5, 0.88, 0, 3.5], pedra: [1.9, 0.86, 0, 4], laje: [2.4, 0.8, 0, 3], azulejo: [1.2, 0.28, 0, 1.6], telha: [1.6, 0.72, 0, 4.5], madeira: [1.1, 0.66, 0, 1.8], tecido: [0.2, 0.95, 0, 0.35],
  grama: [1.5, 0.96, 0, 3.5], terra: [2, 0.96, 0, 3], asfalto: [1.6, 0.9, 0, 1.6], folha: [0.9, 0.8, 0, 4], papelao: [0.8, 0.9, 0, 1], agua: [3, 0.14, 0, 1.6],
};
/* PELE: a luz clareia e escurece a pele, mas quase não a tinge. Sol amarelo em cima de pele morena dava laranja.
   firme: quanto da cor da luz é tirada (a hora do dia muda). A pele escura perde um pouco de saturação antes, porque o acabamento do quadro soma mais nela */
export const PELE = { firme: { value: 0.85 } };
export function firmaPele(m) {
  m.onBeforeCompile = s => { s.uniforms.peleFirme = PELE.firme; s.fragmentShader = 'uniform float peleFirme;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `{ const vec3 Y = vec3(.2126, .7152, .0722); float y0 = dot(diffuseColor.rgb, Y); vec3 base = mix(vec3(y0), diffuseColor.rgb, mix(.62, .94, smoothstep(.03, .4, y0))); outgoingLight = mix(outgoingLight, base * dot(outgoingLight, Y) / max(dot(base, Y), 1e-4), peleFirme); }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'pele'; return m;
}
export function materiais(anis = 8) {
  const M = {}, T = {};
  const tex = (nome, lado) => { const q = (T[nome] = T[nome] || folha(DESENHOS[nome], nome.length * 31 + nome.charCodeAt(0))), t = new THREE.CanvasTexture(q[lado]); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(1 / FICHAS[nome][0]); t.anisotropy = anis; t.colorSpace = lado ? THREE.NoColorSpace : THREE.SRGBColorSpace; return t; };
  const preguica = (nome, faz) => Object.defineProperty(M, nome, { enumerable: true, configurable: true, get() { const v = faz(); v.name = nome; Object.defineProperty(M, nome, { value: v, enumerable: true, writable: true }); return v; } });
  for (const [nome, [, r, metal, relevo]] of Object.entries(FICHAS)) preguica(nome, () => new THREE.MeshStandardMaterial({ map: tex(nome, 0), bumpMap: tex(nome, 1), bumpScale: relevo, roughness: r, metalness: metal, vertexColors: true }));
  // chão com o mesmo desenho, mas contado à parte: a conferência mede chão vazio
  for (const n of ['pedra', 'laje', 'tijolo', 'telha', 'grama', 'terra', 'asfalto', 'madeira', 'azulejo', 'tecido', 'agua', 'reboco']) preguica('chao-' + n, () => { const m = M[n].clone(); m.userData.tipo = 'chao'; return m; });
  const simples = (nome, o) => preguica(nome, () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...o }); if (o.transparent) m.userData.semSombra = true; return m; });
  preguica('pele', () => firmaPele(new THREE.MeshStandardMaterial({ map: tex('liso', 0), bumpMap: tex('liso', 1), bumpScale: 0.5, roughness: 0.62, vertexColors: true })));
  simples('plastico', { roughness: 0.38 }); simples('fosco', { roughness: 0.95 }); simples('metal', { roughness: 0.3, metalness: 0.9 }); simples('ouro', { roughness: 0.24, metalness: 1, color: '#ffc14d' });
  simples('vidro', { roughness: 0.22, metalness: 0.1, transparent: true, opacity: 0.32, depthWrite: false });
  simples('nuvem', { roughness: 1, fog: false, emissive: '#b9cbe2', emissiveIntensity: 0.34 });
  simples('janela', { roughness: 0.36, metalness: 0.25 });
  // acesa: a cor da peça vira luz. intensidade muda com a hora (K.hora)
  preguica('acesa', () => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); m.color.setScalar(1.6); m.userData.semSombra = true; return m; });
  return M;
}
export const NOMES = Object.keys(FICHAS);
