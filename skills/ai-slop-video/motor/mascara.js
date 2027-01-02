/* MÁSCARA: o som de fundo cobre alguma palavra? Compara voz e cama, no volume em que elas entram na mistura, só na faixa em que se entende a fala
   (300 a 4000 Hz), palavra por palavra. Diz qual efeito está em cima e em que segundo. Conta, não escuta. */
const QUADRO = 0.01, PERTO = 6, PARTE = 0.4, FRACA = 20;
function faixa(x, SR) { // passa-alta e passa-baixa de segunda ordem
  const y = Float32Array.from(x);
  for (const [tipo, f] of [['alta', 300], ['baixa', 4000]]) {
    const w = (2 * Math.PI * f) / SR, al = Math.sin(w) / 1.414, c = Math.cos(w), a0 = 1 + al, k = tipo === 'alta' ? [(1 + c) / 2, -(1 + c), (1 + c) / 2] : [(1 - c) / 2, 1 - c, (1 - c) / 2], [b0, b1, b2] = k.map(v => v / a0), a1 = (-2 * c) / a0, a2 = (1 - al) / a0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < y.length; i++) { const e = y[i], s = b0 * e + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = e; y2 = y1; y1 = s; y[i] = s; }
  }
  return y;
}
/* voz e cama: arquivos · gv, gc: ganho de cada um, em dB · efeitos: [{ som, t, em }]. Devolve [{ palavra, em, efeito, texto }] */
function cobertas({ voz, cama, gv = 0, gc = 0, words, efeitos = [] }) {
  const V = require('./voz'), E = f => V.envelope(faixa(V.lerVoz(f), V.SR)), a = E(voz), b = E(cama), o = [], tipica = [...a].sort((x, y) => x - y)[Math.floor(a.length * 0.9)];
  for (const w of words) {
    const i0 = Math.floor(w.start / QUADRO), i1 = Math.min(a.length, Math.ceil(w.end / QUADRO)); let forte = -99, n = 0, ruim = 0, ini = -1;
    for (let i = i0; i < i1; i++) forte = Math.max(forte, a[i]);
    for (let i = i0; i < i1; i++) if (a[i] > forte - 20) { n++; if (b[i] + gc > a[i] + gv - PERTO) { ruim++; if (ini < 0) ini = i * QUADRO; } }
    if (!n || ruim / n < PARTE || forte < tipica - FRACA) continue; // quase sem voz ali: é tempo de palavra errado, e disso palavrasSuspeitas cuida
    const q = efeitos.filter(e => e.t < w.end && e.t > w.start - 0.35).sort((x, y) => Math.abs(x.t - ini) - Math.abs(y.t - ini))[0];
    o.push({ palavra: w.text, em: +w.start.toFixed(2), parte: +(ruim / n).toFixed(2), efeito: q ? { som: q.som, em: q.em, t: +q.t.toFixed(2) } : null,
      texto: q ? `o efeito "${q.som}" (${q.em}, aos ${q.t.toFixed(1)} s) cobre a palavra "${w.text}", dita aos ${w.start.toFixed(1)} s. Mude "em" para depois dela, baixe o "g" ou tire o efeito em trilha.json` : `a música cobre a palavra "${w.text}", aos ${w.start.toFixed(1)} s. Baixe o "g" do trecho ou ponha um silêncio ali` });
  }
  return o;
}
/* palavras que a voz isolada tem e a mistura pronta perdeu. ouvidoVoz: divergências que a voz sozinha já tinha · words: com tempo */
function sumidas({ div, divVoz = [], words, efeitos = [] }) {
  const ja = new Set(divVoz.filter(d => d.grave).map(d => d.esperado));
  return div.filter(d => d.grave && d.de !== null && !ja.has(d.esperado)).map(d => {
    const w = words[d.de], n = d.esperado.split(' ').length, u = words[Math.min(words.length - 1, d.de + n - 1)], q = efeitos.filter(e => e.t < u.end && e.t > w.start - 0.5).sort((x, y) => Math.abs(x.t - w.start) - Math.abs(y.t - w.start))[0];
    return { palavra: d.esperado, em: w.start, efeito: q || null, texto: `"${d.esperado}", aos ${w.start.toFixed(1)} s, ${d.ouvido ? `foi ouvido como "${d.ouvido}"` : 'sumiu'} na mistura pronta${q ? `. Perto dela toca o efeito "${q.som}" (${q.em}, aos ${q.t.toFixed(1)} s)` : ''}` };
  });
}
module.exports = { cobertas, sumidas };
