/* Números por extenso em português, só para comparar a fala com o roteiro: a transcrição costuma escrever "135"
   onde o roteiro diz "cento e trinta e cinco". */
const U = 'zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove'.split(' '),
  D = '. . vinte trinta quarenta cinquenta sessenta setenta oitenta noventa'.split(' '),
  C = '. cento duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos'.split(' ');
const ate999 = n => {
  if (n === 100) return ['cem'];
  const p = [];
  if (n >= 100) p.push(C[(n / 100) | 0]);
  const r = n % 100;
  if (r >= 20) {
    p.push(D[(r / 10) | 0]);
    if (r % 10) p.push(U[r % 10]);
  } else if (r) p.push(U[r]);
  return p.flatMap((x, i) => (i ? ['e', x] : [x]));
};
/* inteiro de 0 a 999.999.999 → lista de palavras */
function porExtenso(n) {
  if (!n) return ['zero'];
  const mi = Math.floor(n / 1e6),
    mil = Math.floor(n / 1000) % 1000,
    r = n % 1000,
    p = [];
  if (mi) p.push(...ate999(mi), mi > 1 ? 'milhões' : 'milhão');
  if (mil) p.push(...(mil > 1 ? ate999(mil) : []), 'mil');
  if (r) p.push(...(p.length && (r <= 100 || r % 100 === 0) ? ['e'] : []), ...ate999(r));
  return p;
}
const feminino = p => p.map(x => ({ um: 'uma', dois: 'duas' })[x] || x.replace(/entos$/, 'entas'));
/* "1.350", "135", "6,75" ou "50%" → as formas que podem estar no roteiro; [] se não for um número simples */
function formas(texto) {
  const m = /^(\d{1,3}(?:\.\d{3})+|\d{1,9})(?:,(\d{1,3}))?(%?)[.,;:!?…]*$/.exec(texto.trim());
  if (!m) return [];
  const p = porExtenso(+m[1].replace(/\./g, '')),
    c = m[2] ? ['vírgula', ...[...m[2].match(/^0*/)[0]].map(() => 'zero'), ...(+m[2] ? porExtenso(+m[2]) : [])] : [],
    f = m[3] ? ['por', 'cento'] : [];
  return [[...p, ...c, ...f], [...feminino(p), ...c, ...f]];
}
/* Troca o número ouvido pelas palavras dele, dividindo o tempo entre elas. Só troca quando essas palavras estão,
   seguidas, no roteiro: número lido errado continua aparecendo como divergência. */
function abrirNumeros(ouvido, esperado, normalizar) {
  const E = esperado.map(normalizar);
  return ouvido.flatMap(w => {
    if (!/\d/.test(w.text) || E.includes(normalizar(w.text))) return [w];
    const p = formas(w.text).find(f => {
      const q = f.map(normalizar);
      return E.some((_, i) => q.every((x, j) => E[i + j] === x));
    });
    if (!p) return [w];
    const tot = p.reduce((s, x) => s + x.length + 1, 0);
    let t = w.start;
    return p.map(text => {
      const start = t;
      t += ((w.end - w.start) * (text.length + 1)) / tot;
      return { ...w, text, start, end: t };
    });
  });
}
module.exports = { porExtenso, formas, abrirNumeros };
