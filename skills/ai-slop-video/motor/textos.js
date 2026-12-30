/* Procura texto fora da zona segura e texto em cima de texto, a partir das caixas anotadas em cada quadro.
   Tipos: título, rótulo, legenda, aviso (camada editorial) e cena (texto que a própria cena escreveu).
   "decorativo" (placa de loja, rótulo de pote) e "personagem" não entram nesta conta. */
const FOLGA = 8,
  TOCA = 6;
const ignora = c => c.tipo === 'decorativo' || c.tipo === 'personagem';
function revisar(caixas, Z) {
  const C = caixas.filter(c => !ignora(c)),
    fora = [],
    sobre = [];
  for (const c of C)
    if (c.x0 < Z.x0 - FOLGA || c.x1 > Z.x1 + FOLGA || c.y0 < Z.y0 - FOLGA || c.y1 > Z.y1 + FOLGA)
      fora.push(`${c.tipo} "${c.texto}"`);
  for (let i = 0; i < C.length; i++)
    for (let j = i + 1; j < C.length; j++) {
      const p = C[i],
        q = C[j],
        w = Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0),
        h = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0);
      if (w <= TOCA || h <= TOCA) continue;
      // o mesmo texto desenhado duas vezes no mesmo lugar é contorno ou sombra
      const menor = Math.min((p.x1 - p.x0) * (p.y1 - p.y0), (q.x1 - q.x0) * (q.y1 - q.y0));
      if (p.texto === q.texto && p.tipo === q.tipo && w * h > menor * 0.6) continue;
      sobre.push(`${p.tipo} "${p.texto}" × ${q.tipo} "${q.texto}"`);
    }
  return { fora, sobre };
}
/* personagem cortado pela borda do quadro: devolve a parte visível, de 0 a 1 */
const visivel = c => {
  const w = Math.min(1080, c.x1) - Math.max(0, c.x0),
    h = Math.min(1920, c.y1) - Math.max(0, c.y0);
  return w <= 0 || h <= 0 ? 0 : (w * h) / ((c.x1 - c.x0) * (c.y1 - c.y0));
};
/* passa pelo vídeo inteiro. Devolve Map(problema → primeiro instante) e os trechos com personagem cortado */
async function varrer(V, passo = 0.2) {
  const fora = new Map(),
    sobre = new Map(),
    cortado = [];
  let decorativos = 0,
    ini = null;
  for (let t = 0.05; t < V.D; t += passo) {
    await V.frame(t);
    V.sup.bytes(); // conclui o desenho: sem isto, os quadros ficam na fila e a memória só cresce
    const r = revisar(V.caixas, V.zona);
    r.fora.forEach(k => fora.has(k) || fora.set(k, t));
    r.sobre.forEach(k => sobre.has(k) || sobre.set(k, t));
    decorativos = Math.max(decorativos, V.caixas.filter(c => c.tipo === 'decorativo').length);
    const ruim = V.caixas.some(c => c.tipo === 'personagem' && visivel(c) > 0.12 && visivel(c) < 0.9);
    if (ruim && ini === null) ini = t;
    if (!ruim && ini !== null) {
      if (t - ini > 0.75) cortado.push([ini, t]);
      ini = null;
    }
  }
  if (ini !== null && V.D - ini > 0.75) cortado.push([ini, V.D]);
  return { fora, sobre, cortado, decorativos };
}
/* textos da tela que somem antes de dar tempo de ler: 0,5 s para achar o texto e 0,3 s por palavra */
const leitura = s => 0.5 + 0.3 * String(s).split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length;
const corridos = V =>
  V.cenas.flatMap(c =>
    [['título', c.T], ['rótulo', c.R], ['aviso', c.V]].flatMap(([tipo, L]) =>
      L.map(x => ({ tipo, texto: [x.texto, x.sub].filter(Boolean).join(' '), t: x.a, dura: Math.min(x.b, c.b) - Math.max(x.a, c.a) })).filter(x => x.dura < leitura(x.texto) - 0.05),
    ),
  );
module.exports = { corridos, leitura, revisar, varrer, visivel };
