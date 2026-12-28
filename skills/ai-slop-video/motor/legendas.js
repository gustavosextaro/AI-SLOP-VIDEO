/* Legendas automáticas: até 2 linhas, quebra em pausa natural, sem palavra órfã nem artigo pendurado.
   medir(texto) → largura na unidade do formato; max → largura máxima de uma linha. */
const FRACA =
  /^(a|o|e|as|os|um|uma|de|da|do|das|dos|na|no|nas|nos|em|ao|à|aos|às|que|se|por|com|sem|não|mas|ou|para|pra|pelas?|pelos?|sua|seu|já|só|também|é|the|an|of|to|in|on|and|or|but|for|with|is|are|it|el|la|los|las|y|del|al|un|una|con|por|en|es|lo|su)$/i;
const FIM = /[.!?…]["”»]?$/,
  VIRG = /[,;:]$/;
function linhas(ws, medir, max) {
  const t = ws.join(' '),
    wt = medir(t);
  if (wt <= max * 0.85 || (ws.length <= 2 && wt <= max)) return { l: [t], c: 0 };
  let b = null;
  for (let i = 1; i < ws.length; i++) {
    const p = ws.slice(0, i).join(' '),
      q = ws.slice(i).join(' '),
      x = medir(p),
      y = medir(q);
    if (x > max || y > max) continue;
    const c =
      (Math.abs(x - y) / max) * 2.4 +
      (FRACA.test(ws[i - 1]) ? 1.2 : 0) +
      (VIRG.test(ws[i - 1]) ? -0.6 : 0) +
      ((i === 1 && x < max * 0.25) || (ws.length - i === 1 && y < max * 0.25) ? 1.5 : 0);
    if (!b || c < b.c) b = { l: [p, q], c };
  }
  return b || (wt <= max ? { l: [t], c: 0 } : null);
}
function legendar(words, medir, max) {
  const n = words.length,
    B = Array(n + 1).fill(null);
  B[n] = { c: 0 };
  for (let i = n - 1; i >= 0; i--)
    for (let j = i + 1; j <= Math.min(n, i + 11); j++) {
      if (j - 1 > i && FIM.test(words[j - 2].text)) break;
      const L =
        linhas(
          words.slice(i, j).map(w => w.text),
          medir,
          max,
        ) || (j === i + 1 ? { l: [words[i].text], c: 20 } : null);
      if (!L || !B[j]) continue;
      const u = words[j - 1],
        d = (j < n ? words[j].start : u.end + 0.4) - words[i].start,
        fim = FIM.test(u.text),
        vir = VIRG.test(u.text);
      const c =
        1 +
        L.c +
        (fim
          ? 0
          : vir
            ? 0.25
            : j < n && words[j].start - u.end > 0.18
              ? 0.6
              : j < n && /^(e|que|uma?|mas)$/i.test(words[j].text)
                ? 0.7
                : 1.6) +
        (FRACA.test(u.text) ? 2.5 : 0) +
        (j - i === 1 ? 1.5 : 0) +
        (j - i === 2 && i && !/[.!?…,;:]$/.test(words[i - 1].text) ? 2.5 : 0) +
        (d < 0.8 ? (0.8 - d) * 6 : 0) +
        (d > 2 ? (d - 2) * 1.6 : 0) +
        words.slice(i, j - 1).filter((w, q) => VIRG.test(w.text) && j - i - q > 2).length * 0.9 +
        B[j].c;
      if (!B[i] || c < B[i].c) B[i] = { c, j, l: L.l };
    }
  const o = [];
  for (let i = 0; i < n; i = B[i].j)
    o.push({ start: words[i].start, end: words[B[i].j - 1].end + 0.12, lines: B[i].l, de: i, ate: B[i].j });
  o.forEach((c, i) => {
    const p = o[i + 1];
    if (p) c.end = p.start - c.end < 0.35 ? p.start : c.end;
  });
  return o;
}
const hms = t => {
  const m = Math.round(t * 1000);
  return (
    [(m / 36e5) | 0, ((m / 6e4) | 0) % 60, ((m / 1e3) | 0) % 60].map(n => String(n).padStart(2, '0')).join(':') +
    ',' +
    String(m % 1000).padStart(3, '0')
  );
};
const srt = cues =>
  cues.map((c, i) => `${i + 1}\n${hms(c.start)} --> ${hms(c.end)}\n${c.lines.join('\n')}\n`).join('\n');
module.exports = { legendar, srt };
