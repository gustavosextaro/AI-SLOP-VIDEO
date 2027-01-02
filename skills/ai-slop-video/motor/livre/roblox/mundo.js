/* ESTILO ROBLOX, a luz: o motor de luz.js por trás da mesma porta que as histórias em blocos usam. As receitas são fixas. */
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { criarMundo } from './luz.js';
import { tela } from './tela.js';
import { fixo } from './medidas.js';
import { criarOnda } from '../blocos/onda.js';
import { criarOlho } from '../blocos/olho.js';
import { criarMedida } from '../blocos/medida.js';
import { sorteio, suave } from '../blocos/base.js';
const VIVA = { temp: 0.06, satur: 1.16, contraste: 1.06, vinheta: 0.14, grao: 0.012, nitidez: 0.3, sombras: [0, 0, 0], luzes: [0, 0, 0], brilho: { forca: 0.26, raio: 0.55, limiar: 1.4 } };
const CALMA = { temp: 0, grao: 0, nitidez: 0.25, sombras: [0, 0, 0], luzes: [0, 0, 0] };
/* chave: luz de rosto, do lado da câmera. pinta: as cores do céu, ou nada quando o fundo é liso */
export const HORAS = fixo({
  manha: { sol: { de: [5, 7.5, 5.5], cor: '#fff0d2', forca: 4.3, tam: 0.045 }, ceu: { alto: '#5fb2f2', meio: '#dcecf6', forca: 0.62 }, chao: { cor: '#f0b98a', forca: 0.42 }, nevoa: { cor: '#bfe2f4', de: 34, ate: 230 }, reflexo: 0.3, pinta: ['#1478de', '#4cb2f2', '#cfeaf6', '#ffffff', '#b9d3ee'], foto: { ...VIVA, expo: 0.86 }, chave: 12 },
  dia: { sol: { de: [-4.5, 8, 2.2], cor: '#ffe9bd', forca: 4.4, tam: 0.05 }, ceu: { alto: '#4f9df0', meio: '#d9e6f6', forca: 0.66 }, chao: { cor: '#ffb070', forca: 0.5 }, nevoa: { cor: '#cfe6f2', de: 36, ate: 230 }, reflexo: 0.3, pinta: ['#0f68d2', '#3fa6ee', '#d6ecf4', '#ffffff', '#a8c8ec'], foto: { ...VIVA, expo: 0.88 }, chave: 15 },
  tarde: { sol: { de: [-6.5, 4.2, 4.2], cor: '#ffc585', forca: 4, tam: 0.055 }, ceu: { alto: '#7f8fe6', meio: '#ffd0b8', forca: 0.6 }, chao: { cor: '#e88f70', forca: 0.42 }, nevoa: { cor: '#ffb78e', de: 26, ate: 170 }, reflexo: 0.28, pinta: ['#5a63cf', '#ff9f8a', '#ffe3a0', '#ffe9d2', '#e79aa8'], foto: { ...VIVA, expo: 0.9 }, chave: 14 },
  noite: { noite: 1, sol: { de: [4, 6, 6], cor: '#8fb0ff', forca: 3, tam: 0.15 }, ceu: { alto: '#2c4c92', meio: '#3c5690', forca: 0.5 }, chao: { cor: '#4a4058', forca: 0.16 }, nevoa: { cor: '#1b2c52', de: 14, ate: 80 }, reflexo: 0.08, pinta: ['#0a1740', '#1d3a80', '#3f66a8', '#2f4d8c', '#1b2f63', 1], foto: { ...CALMA, expo: 1.3, vinheta: 0.32, satur: 1.05, contraste: 1.03, brilho: { forca: 0.2, raio: 0.6, limiar: 1.2 } }, chave: 9 },
  dentro: { sol: { de: [4.5, 6.5, 6.5], cor: '#ffe2b8', forca: 2.5, tam: 0.12 }, ceu: { alto: '#b4c4dc', meio: '#e8e4e2', forca: 0.86 }, chao: { cor: '#d09a72', forca: 0.62 }, nevoa: { cor: '#e8d8c0', de: 20, ate: 95 }, reflexo: 0.25, pinta: ['#1478de', '#4cb2f2', '#cfeaf6', '#ffffff', '#b9d3ee'], foto: { ...VIVA, expo: 1 }, chave: 9 },
  'dentro-noite': { noite: 1, sol: { de: [3, 5, 6], cor: '#ffd9b0', forca: 0.001, tam: 0.1 }, ceu: { alto: '#8a7468', meio: '#7a6a64', forca: 0.42 }, chao: { cor: '#8a6a50', forca: 0.3 }, nevoa: { cor: '#4b3a34', de: 20, ate: 80 }, reflexo: 0.1, pinta: ['#0a1740', '#1d3a80', '#3f66a8', '#2f4d8c', '#1b2f63', 1], foto: { ...CALMA, expo: 1.15, vinheta: 0.25, satur: 1.05, contraste: 1.03, brilho: { forca: 0.1, raio: 0.6, limiar: 1.2 } }, chave: 16 },
  tempestade: { noite: 0.5, sol: { de: [-3, 7, 2], cor: '#c4d2e6', forca: 1.7, tam: 0.3 }, ceu: { alto: '#5c6b84', meio: '#8d9cb0', forca: 0.7 }, chao: { cor: '#6a6f7c', forca: 0.3 }, nevoa: { cor: '#66758a', de: 8, ate: 52 }, reflexo: 0.2, pinta: ['#2b374b', '#52647c', '#8496ae', '#6d7e96', '#3d4b62'], foto: { ...VIVA, expo: 1.06, satur: 1.02 }, chave: 12 },
  escuro: { noite: 1, sol: { de: [4, 6, 6], cor: '#8fb0ff', forca: 0.7, tam: 0.15 }, ceu: { alto: '#1b2f5c', meio: '#24365c', forca: 0.3 }, chao: { cor: '#2c2838', forca: 0.1 }, nevoa: { cor: '#0c1428', de: 5, ate: 26 }, reflexo: 0.05, pinta: ['#050914', '#0c1834', '#16284c', '#101d3a', '#0a1428', 1], foto: { ...CALMA, expo: 1.3, vinheta: 0.34, satur: 1.05, contraste: 1.03, brilho: { forca: 0.24, raio: 0.6, limiar: 1.2 } }, chave: 3 },
});
/* céu pintado: faixa de cor e nuvens gordas, com a barriga reta e a sombra embaixo. Emenda de um lado no outro */
function pintaCeu([a, b, c, nuvem, sombra, noite], n = 3072) {
  const R = sorteio(11), h = n; return tela(n, h, g => {
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, a); q.addColorStop(0.28, a); q.addColorStop(0.48, b); q.addColorStop(0.6, c); q.addColorStop(1, c); g.fillStyle = q; g.fillRect(0, 0, n, h);
    if (noite) for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(235,242,255,${R.entre(0.25, 0.95)})`; g.beginPath(); g.arc(R() * n, R() * h * 0.5, R.entre(1.2, 3.8), 0, 7); g.fill(); }
    const gorda = (x, y, s) => { const k = 4 + Math.floor(R() * 3), P = [...Array(k)].map((_, j) => { const u = j / (k - 1), m = Math.sin(u * Math.PI); return [(u - 0.5) * s * k * 0.78, -m * s * R.entre(0.25, 0.55), s * (0.42 + 0.5 * m) * R.entre(0.88, 1.1)]; });
      for (const d of [-n, 0, n]) { g.save(); g.translate(x + d, y); g.beginPath(); g.rect(-s * 6, -s * 4, s * 12, s * 4.3); g.clip(); for (const [cor, dy, e] of [[sombra, 0, 1], [nuvem, -s * 0.1, 0.96]]) { g.fillStyle = cor; for (const [X, Y, r] of P) { g.beginPath(); g.arc(X, Y + dy, r * e, 0, 7); g.fill(); } } g.restore(); } };
    for (const [y, N, s] of [[0.2, 4, 84], [0.315, 5, 70], [0.405, 6, 58], [0.47, 8, 50]]) for (let i = 0; i < N; i++) gorda(((i + R.entre(0.1, 0.55)) / N) * n, h * (y + R.entre(-0.022, 0.022)), s * R.entre(0.75, 1.2) * (n / 2048));
  });
}
const VERT = 'varying vec2 u0;void main(){u0=uv;gl_Position=vec4(position.xy,0.,1.);}';
const passe = (frag, uniforms) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 u0;' + frag, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending }));
export function criarLuz(palco, { w, h }) {
  const M = criarMundo(palco, { spots: 2 }), { cena, cam, E } = M, r = E.r, ceus = {}; let H = HORAS.dia, nome = '', lampadas = [], centro = new THREE.Vector3(0, 1, 0), raio = 6, desfoque = 0, pede = '';
  M.reflexos(s => { const f = (c, k, p, t) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(...t), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); }; s.background = new THREE.Color('#5a5560'); f('#fff', 3, [-6, 5, 5], [4, 5]); f('#bcd', 2, [6, 4, 2], [4, 6]); });
  const onda = criarOnda(r, cena, cam, { w, h, passe, faz: (o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...o }) }), olho = criarOlho(r, cena, cam), medir = criarMedida(r, cena, cam, null), q0 = E.q;
  E.q = (p, rt, un) => { if (p === E.somar) { const au = r.autoClear; r.autoClear = true; const f = onda.passa(E.foto, E.foto.depthTexture); r.autoClear = au; un = { ...un, c: f.texture }; } return q0(p, rt, un); };
  const copia = o => structuredClone(o);
  function receita() {
    Object.assign(M.clima, { sol: copia(H.sol), ceu: copia(H.ceu), chao: copia(H.chao), nevoa: copia(H.nevoa), reflexo: H.reflexo, centro: centro.toArray(), area: raio, areaSol: raio, fundo: ceus[nome], lado: null }); Object.assign(M.foto, copia(H.foto));
    M.lampadas.length = 0; /* lâmpada solta acende dos dois lados: o assunto e o que está atrás dela */
    for (const l of lampadas) if (l.para) M.lampadas.push({ ...l }); else { const p = centro.toArray(), q = l.pos; M.lampadas.push({ ...l, para: p, abre: 1.35 }, { ...l, para: q.map((v, i) => 2 * v - p[i]), abre: 1.35 }); }
    /* luz de rosto: sai do lado da câmera e mira o assunto */
    const d = Math.max(1.2, cam.position.distanceTo(centro)), k = Math.min(1.6, Math.max(0.6, d / 3.4)), a = Math.atan2(cam.position.x - centro.x, cam.position.z - centro.z), c = centro; M.lampadas.push({ pos: [c.x + (1.5 * Math.cos(a) + 3 * Math.sin(a)) * k, c.y + 1.1 * k, c.z + (-1.5 * Math.sin(a) + 3 * Math.cos(a)) * k], para: c.toArray(), cor: '#ffe2c0', forca: H.chave * k * k, abre: 0.42, alcance: 9 * k, tam: 0.6 * k });
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); M.olhar(cam.position.toArray(), cam.position.clone().add(dir).toArray(), Math.atan2(cam.up.x, cam.up.y)); M.lente.fov = cam.fov; M.lente.abertura = desfoque; M.lente.foco = centro.toArray();
    /* o céu anda com a câmera: gira de lado e sobe com a inclinação */
    const t = ceus[nome], v = (2 * Math.atan(Math.tan((cam.fov * Math.PI) / 360))) / (Math.PI * 0.62), e = Math.asin(dir.y) / (Math.PI * 0.62); t.repeat.set(v * (w / h) * 1.05, v); t.offset.set(((Math.atan2(dir.x, -dir.z) / 6.283) * 2 + 2) % 1, Math.min(1 - v, Math.max(0, 0.44 + e - v / 2))); cena.backgroundIntensity = 1.3;
  }
  return {
    r, cena, cam, onda, olho, medir, mundo: M, get H() { return H; }, get nomeHora() { return nome; }, sombra(p, a) { centro = p.clone(); raio = Math.max(2.4, a); }, desfoca(v) { desfoque = Math.min(0.05, Math.max(0, v || 0)); },
    hora(n, muda) {
      if (!HORAS[n]) throw Error(`hora "${n}" não existe. Há: ${Object.keys(HORAS).join(', ')}`); if (muda && Object.keys(muda).length) throw Error(`a luz do estilo Roblox é fixa: K.lugar(nome, "${n}") não aceita mudança na receita. Escolha outra hora ou acenda uma K.lampada`);
      H = HORAS[n]; nome = n; lampadas = []; desfoque = 0; if (!ceus[n]) { const t = new THREE.CanvasTexture(pintaCeu(H.pinta)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; ceus[n] = t; }
    },
    lampada(p, { cor = '#ffb45e', forca = 9, alcance = 8, para = null, abre = 1.1, tam = 0.2 } = {}) { const l = { pos: p.toArray ? p.toArray() : [...p], para: para && (para.toArray ? para.toArray() : para), cor, forca: forca * 1.6, abre, alcance, tam }; lampadas.push(l); return l; },
    async fotografar(ctx, { t, fotos = 12, tempos = 4, monta, lerGrade = () => ({}) }) {
      const poe = x => { monta(x); receita(); }; poe(t); // o motor lê as cores antes da primeira foto
      const el = await M.render(t, poe, { amostras: fotos, passosTempo: Math.min(tempos, fotos) }), g = lerGrade() || {}; ctx.globalCompositeOperation = 'copy'; ctx.drawImage(el, 0, 0, ctx.canvas.width, ctx.canvas.height); ctx.globalCompositeOperation = 'source-over';
      if (g.claro) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = Math.min(1, g.claro); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); }
    },
  };
}
