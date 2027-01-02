/* BLOCOS, a medida do plano: quanto do quadro é céu, chão, gente, texto e cenário. Vale para os dois estilos de boneco. */
import { THREE } from './base.js';
export function criarMedida(r, cena, cam, ceu) {
  /* ---- a régua: pinta cada coisa com a cor do que ela é, em 54x96, e conta. É como o código "vê" o plano ---- */
  const LW = 54, LH = 96, mini = new THREE.WebGLRenderTarget(LW, LH), CORES = { ceu: [0, 0, 255], chao: [0, 255, 0], gente: [255, 0, 0], texto: [255, 255, 0], cenario: [0, 0, 0] }, tintas = Object.fromEntries(Object.entries(CORES).map(([k, c]) => [k, new THREE.MeshBasicMaterial({ color: new THREE.Color(...c.map(v => v / 255)), fog: false, side: THREE.DoubleSide })]));
  function medir() {
    const troca = [], tipoDe = o => { for (let p = o; p; p = p.parent) if (p.userData.tipo) return p.userData.tipo; return 'cenario'; };
    cena.traverseVisible(o => { if (!o.isMesh) return; troca.push([o, o.material]); o.material = tintas[tipoDe(o)] || tintas.cenario; });
    if (ceu) ceu.position.copy(cam.position); const ceuPintado = cena.background; cena.background = null; const som = r.shadowMap.enabled; r.shadowMap.enabled = false; r.setRenderTarget(mini); r.setClearColor(0x0000ff, 1); r.clear(); r.render(cena, cam); cena.background = ceuPintado;
    const b = new Uint8Array(LW * LH * 4); r.readRenderTargetPixels(mini, 0, 0, LW, LH, b); r.setRenderTarget(null); r.shadowMap.enabled = som; for (const [o, m] of troca) o.material = m;
    const n = { ceu: 0, chao: 0, gente: 0, texto: 0, cenario: 0 }, tot = LW * LH, cx = { x0: 1, x1: 0, y0: 1, y1: 0 }, tx = { x0: 1, x1: 0, y0: 1, y1: 0 }, E = new Uint8Array(tot);
    for (let i = 0; i < tot; i++) { const R = b[i * 4] > 127, G = b[i * 4 + 1] > 127, B = b[i * 4 + 2] > 127, k = R && G ? 'texto' : R ? 'gente' : G ? 'chao' : B ? 'ceu' : 'cenario'; n[k]++; E[i] = k === 'chao' ? 1 : 0; const c = k === 'gente' ? cx : k === 'texto' ? tx : null; if (c) { const x = (i % LW) / LW, y = 1 - Math.floor(i / LW) / LH; c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x + 1 / LW); c.y0 = Math.min(c.y0, y - 1 / LH); c.y1 = Math.max(c.y1, y); } }
    return { ...Object.fromEntries(Object.entries(n).map(([k, v]) => [k, +(v / tot).toFixed(3)])), caixaGente: n.gente ? cx : null, caixaTexto: n.texto ? tx : null };
  }
  return medir;
}
