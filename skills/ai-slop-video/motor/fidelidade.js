/* Compara o roteiro com uma transcrição, palavra por palavra. Usado por alinhar.js (voz isolada) e conferir.js (mistura pronta). */
const { normalizar } = require('./util');
// alinhamento global (custo mínimo) entre o texto esperado e o ouvido
const dist = (a, b) => {
  const d = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    let p = d[0];
    d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const q = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] !== b[j - 1]));
      p = q;
    }
  }
  return d[b.length] / Math.max(a.length, b.length, 1);
};
/* tempo de cada palavra do roteiro e o que a transcrição ouviu de diferente. div[].de: índice da primeira palavra do roteiro envolvida */
function comparar(esperado, ouvido) {
const E = esperado.map(normalizar), n = E.length, O = ouvido.map(w => normalizar(w.text)),
  m = O.length,
  C = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
for (let i = n; i >= 0; i--)
  for (let j = m; j >= 0; j--) {
    if (i === n && j === m) continue;
    let c = 1e9;
    if (i < n) c = Math.min(c, C[i + 1][j] + 0.8);
    if (j < m) c = Math.min(c, C[i][j + 1] + 0.8);
    if (i < n && j < m) c = Math.min(c, C[i + 1][j + 1] + dist(E[i], O[j]) * 1.3);
    C[i][j] = c;
  }
const tempo = Array(n).fill(null),
  div = [];
{
  let i = 0,
    j = 0,
    bloco = null;
  const fecha = () => {
    if (!bloco) return;
    const { e, o } = bloco;
    bloco = null;
    const te = e.map(x => esperado[x]).join(' '),
      to = o.map(x => ouvido[x].text).join(' ');
    const num = /\d/.test(to) || /\d/.test(te),
      junto = dist(e.map(x => E[x]).join(''), o.map(x => O[x]).join(''));
    if (o.length && e.length) {
      const a = ouvido[o[0]].start,
        b = ouvido[o.at(-1)].end,
        tot = e.reduce((s, x) => s + E[x].length + 1, 0);
      let t = a;
      for (const x of e) {
        const d = ((b - a) * (E[x].length + 1)) / tot;
        tempo[x] = [t, t + d];
        t += d;
      }
    }
    div.push({
      de: e.length ? e[0] : null,
      esperado: te,
      ouvido: to,
      em: o.length ? ouvido[o[0]].start : null,
      tipo: num
        ? 'número escrito de outro jeito (confira)'
        : !o.length
          ? 'possível omissão'
          : !e.length
            ? 'possível acréscimo'
            : junto <= 0.34
              ? 'provável grafia da transcrição'
              : 'possível troca',
      grave: !num && junto > 0.34,
    });
  };
  const abre = () => bloco || (bloco = { e: [], o: [] });
  while (i < n || j < m) {
    if (i < n && j < m && E[i] === O[j] && Math.abs(C[i][j] - C[i + 1][j + 1]) < 1e-9) {
      fecha();
      tempo[i] = [ouvido[j].start, ouvido[j].end];
      i++;
      j++;
    } else if (i < n && j < m && Math.abs(C[i][j] - C[i + 1][j + 1] - dist(E[i], O[j]) * 1.3) < 1e-9) {
      abre().e.push(i++);
      bloco.o.push(j++);
    } else if (i < n && Math.abs(C[i][j] - C[i + 1][j] - 0.8) < 1e-9) abre().e.push(i++);
    else abre().o.push(j++);
  }
  fecha();
}
return { tempo, div };
}
module.exports = { comparar };
