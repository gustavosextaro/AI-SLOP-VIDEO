/* ZONAS: onde está o que a legenda não pode cobrir. A cena declara, a conferência cobra.
     palco.ocupa('rosto da médica', [x0, y0, x1, y1], 'rosto')     em qualquer cena, dentro do quadro
     X.ocupa('caixa', pontosLocais)                                 em chapas.js: segue câmera e escala. Rosto e mão em close entram sozinhos
     palco.ocupa3d(T, 'foguete', malha)                             em 3D: a caixa do objeto vista pela câmera atual
     <g data-ocupa="mapa">                                          em SVG e HTML: qualquer elemento visível
   tipos: rosto, mao, objeto. Declare só o que precisa ser visto; o cenário não conta. */
const W = 1080, H = 1920;
let lista = [], notas = [];
export const limparZonas = () => ((notas = []), (lista = []));
/* o que o desenho tem neste quadro: gente e pose, camada, material, lugar, hora. figura.js e cenario.js anotam sozinhos;
   motor/desenho.js lê e compara os quadros. A cena só precisa anotar o que desenhou por conta própria:
     palco.anota('camada', { nome: 'telhados', z: 1800 }) */
export const anota = (tipo, dados = {}) => { if (notas.length < 4000) notas.push({ tipo, ...dados }); };
export const desenho = () => notas;
export function ocupa(nome, [x0, y0, x1, y1], tipo = 'objeto') {
  if (![x0, y0, x1, y1].every(Number.isFinite)) throw Error(`ocupa("${nome}"): a caixa precisa de quatro números [x0, y0, x1, y1]`);
  const c = { nome: String(nome), tipo, x0: Math.max(0, x0), y0: Math.max(0, y0), x1: Math.min(W, x1), y1: Math.min(H, y1) };
  if (c.x1 - c.x0 > 4 && c.y1 - c.y0 > 4) lista.push(c);
}
/* T: o que palco.tres devolveu. Usa os cantos de cada peça, no lugar e no giro em que ela está */
export function ocupa3d(T, nome, malha, tipo = 'objeto') {
  const cam = T.camera, V = malha.position.constructor, q = [1e9, 1e9, -1e9, -1e9];
  let atras = 0, n = 0;
  cam.updateMatrixWorld();
  malha.updateWorldMatrix(true, true);
  malha.traverseVisible(m => {
    if (!m.geometry) return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const b = m.geometry.boundingBox;
    for (let i = 0; i < 8; i++) {
      const v = new V(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(m.matrixWorld).project(cam), x = ((v.x + 1) / 2) * W, y = ((1 - v.y) / 2) * H;
      n++;
      if (v.z > 1) atras++; // atrás da câmera
      q[0] = Math.min(q[0], x); q[1] = Math.min(q[1], y); q[2] = Math.max(q[2], x); q[3] = Math.max(q[3], y);
    }
  });
  if (n && !atras) ocupa(nome, q, tipo);
}
export function zonas() {
  const o = [...lista];
  for (const e of document.querySelectorAll('[data-ocupa]')) {
    let alfa = 1, some = false;
    for (let p = e; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.display === 'none' || cs.visibility === 'hidden') some = true; alfa *= +cs.opacity; }
    if (some || alfa < 0.35) continue;
    const b = e.getBoundingClientRect(), c = { nome: e.dataset.ocupa, tipo: e.dataset.ocupaTipo || 'objeto', x0: Math.max(0, b.left), y0: Math.max(0, b.top), x1: Math.min(W, b.right), y1: Math.min(H, b.bottom) };
    if (c.x1 - c.x0 > 4 && c.y1 - c.y0 > 4) o.push(c);
  }
  return o;
}
