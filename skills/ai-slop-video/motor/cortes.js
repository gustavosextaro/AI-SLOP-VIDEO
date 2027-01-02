/* CORTES: a tabela de planos.md vira tempo sozinha. Cada plano começa na primeira palavra da fala dele, 80 ms antes.
   Plano sem fala ocupa o silêncio pedido no roteiro com [pausa 1.2]; no fim, ocupa a sobra depois da última palavra.
   Roda no Node e no navegador. */
const { separar, ADIANTO } = require('./tempo');
const { normalizar } = require('./util');
const PAUSA_MIN = 0.35, GOLPE = 0.64;
function cortar(words, linhas, D) {
  const P = [], o = [];
  let k = 0;
  const L = linhas.map(l => { const w = separar(l.fala || ''), a = k; w.forEach((p, i) => { const q = words[a + i]; if (!q || normalizar(q.text) !== normalizar(p)) if (P.length < 3) P.push(`plano ${l.n}: a fala diz "${p}" e o roteiro diz "${q ? q.text : 'nada'}"`); }); k += w.length; return { ...l, de: a, q: w.length }; });
  if (k !== words.length) P.push(`os planos somam ${k} palavras e o roteiro tem ${words.length}`);
  if (P.length) throw Error('planos.md não bate com o roteiro:\n  - ' + P.join('\n  - '));
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    if (l.q) { o.push({ ...l, a: o.length ? Math.max(0, words[l.de].start - ADIANTO) : 0 }); continue; }
    let j = i;
    while (j < L.length && !L[j].q) j++;
    const ini = l.de ? words[l.de - 1].end + 0.06 : 0, fim = j < L.length ? words[L[j].de].start - ADIANTO : D, n = j - i;
    if ((fim - ini) / n < PAUSA_MIN) throw Error(`plano ${l.n} não tem fala e só sobram ${Math.max(0, fim - ini).toFixed(2)} s para ${n} plano(s) mudo(s) ali. Ponha [pausa ${(n * 0.9).toFixed(1)}] no roteiro nesse ponto`);
    for (let q = 0; q < n; q++) o.push({ ...L[i + q], a: ini + ((fim - ini) * q) / n });
    i = j - 1;
  }
  o.forEach((l, i) => (l.b = i + 1 < o.length ? o[i + 1].a : D));
  // golpe de uma palavra ("Virou."): a imagem segura um pouco e entra por cima do começo da frase seguinte
  for (let i = 0; i + 1 < o.length; i++) { const d = o[i].b - o[i].a, x = o[i + 1]; if (d < GOLPE && x.b - x.a > GOLPE + 0.3) { x.a += Math.min(GOLPE - d, 0.22); o[i].b = x.a; } }
  return o.map(l => ({ ...l, id: 'p' + l.n, dura: +(l.b - l.a).toFixed(3) }));
}
module.exports = { cortar, PAUSA_MIN };
