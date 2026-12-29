/* Boca e balbucio: transformam palavras com tempo em sílabas, para o rosto falar junto com a legenda ou com a voz. */
const { clamp } = require('./util');
/* quanto a boca abre e estica em cada vogal */
const VOGAIS = { a: [1, 0.35], e: [0.62, 0.7], i: [0.32, 1], o: [0.72, -0.6], u: [0.38, -1] };
const lisa = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/* [{ text, start, end }] → [{ a, b, vogal, fecha, fim }]. "fecha": começa com m, b ou p; "fim": última sílaba da frase */
function silabas(words) {
  const o = [];
  for (const w of words) {
    const s = lisa(w.text).replace(/([qg])u(?=[ei])/g, '$1'),
      V = [...s.matchAll(/[aeiou]+/g)];
    if (!V.length) continue;
    const d = (w.end - w.start) / V.length,
      pergunta = /\?/.test(w.text),
      ponto = /[.!?…]/.test(w.text);
    V.forEach((m, i) => o.push({ a: w.start + i * d, b: w.start + (i + 1) * d, vogal: m[0][0], fecha: /[mbp]$/.test(s.slice(0, m.index)), fim: ponto && i === V.length - 1, pergunta }));
  }
  return o;
}
/* forma da boca no instante t: { abre: 0 a 1, largo: -1 (bico) a 1 } */
function boca(S, t) {
  let abre = 0,
    largo = 0,
    soma = 0;
  for (const s of S) {
    if (t < s.a - 0.06 || t > s.b + 0.09) continue;
    const u = clamp((t - s.a + 0.05) / (s.b - s.a + 0.09)),
      f = Math.sin(Math.PI * u) ** 0.8 * (s.fecha && u < 0.22 ? u / 0.22 : 1),
      [x, y] = VOGAIS[s.vogal];
    abre = Math.max(abre, x * f);
    largo += y * f;
    soma += f;
  }
  return { abre, largo: soma ? largo / Math.max(1, soma) : 0 };
}
/* uma nota por sílaba: a melodia anda sozinha, desce no ponto e sobe na pergunta */
function balbuciar(S, { tom = 175, g = 1 } = {}) {
  return S.map((s, i) => {
    const onda = 1 + 0.1 * Math.sin(i * 1.9) + 0.07 * Math.sin(i * 0.73 + 1),
      f = tom * onda * (s.fim ? (s.pergunta ? 1.3 : 0.84) : 1);
    return { som: 'silaba', t: s.a, dur: Math.min(0.2, (s.b - s.a) * 0.92), f, vogal: s.vogal, sobe: s.fim && s.pergunta ? 1.25 : 0.93, g };
  });
}
module.exports = { silabas, boca, balbuciar };
