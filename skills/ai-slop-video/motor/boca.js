/* BOCA: formato dos lábios a partir do tempo de cada palavra. Divide a palavra em sons, dá a cada um o tempo que ele costuma levar
   (vogal tônica dura mais, p/b/m fecham) e devolve a boca do instante. Aproximação por escrita, não por áudio. */
const VOGAL = /[aeiouáâãàéêíóôõúü]/i, TONICA = /[áâãéêíóôõú]/i;
const FORMA = { a: 'A', á: 'A', â: 'A', ã: 'A', à: 'A', e: 'E', é: 'E', ê: 'E', i: 'I', í: 'I', y: 'I', o: 'O', ó: 'O', ô: 'O', õ: 'O', u: 'U', ú: 'U', ü: 'U', w: 'U', m: 'M', b: 'M', p: 'M', f: 'F', v: 'F', l: 'L', t: 'L', d: 'L', n: 'L', r: 'E', s: 'I', z: 'I', c: 'E', g: 'E', k: 'E', q: 'U', j: 'U', x: 'U' };
function sons(palavra) {
  const s = palavra.toLowerCase().replace(/[^\p{L}]/gu, '').replace(/ch/g, 'x').replace(/lh|nh/g, 'l').replace(/rr/g, 'r').replace(/ss|ç/g, 's').replace(/^h/, '').replace(/h/g, '').replace(/([qg])u(?=[eiéêí])/g, '$1'), o = [], vog = [...s].map((c, i) => (VOGAL.test(c) ? i : -1)).filter(i => i >= 0);
  let forte = [...s].findIndex(c => TONICA.test(c));
  if (forte < 0 && vog.length) forte = /[iuzrl]$|im$|um$/.test(s) || vog.length < 2 ? vog.at(-1) : vog.at(-2); // sem acento: paroxítona, salvo final que puxa para a última
  [...s].forEach((c, i) => { const f = FORMA[c] || 'E', v = VOGAL.test(c); o.push({ f, peso: i === forte ? 2.2 : v ? 1.35 : f === 'M' ? 0.9 : 0.6 }); });
  return o;
}
function bocas(words) {
  const o = [];
  for (const w of words) { const S = sons(w.text), soma = S.reduce((a, s) => a + s.peso, 0) || 1; let t = w.start; for (const s of S) { const d = ((w.end - w.start) * s.peso) / soma; const u = o.at(-1); if (u && u.f === s.f && Math.abs(u.b - t) < 1e-6) u.b = t + d; else o.push({ f: s.f, a: t, b: t + d }); t += d; } }
  return o;
}
/* boca do instante: a forma aparece 40 ms antes do som, como numa boca de verdade. Nada muda mais rápido que 2 quadros */
function leitor(words) {
  const B = bocas(words); // junta o que é curto demais para ser visto
  for (let i = 1; i < B.length; i++) if (B[i].b - B[i].a < 0.06 && Math.abs(B[i - 1].b - B[i].a) < 0.01 && B[i].f !== 'M') { B[i - 1].b = B[i].b; B.splice(i--, 1); }
  return t => { const x = t + 0.04; let a = 0, b = B.length - 1; while (a <= b) { const m = (a + b) >> 1; if (x < B[m].a) b = m - 1; else if (x >= B[m].b) a = m + 1; else return B[m].f; } return null; };
}
module.exports = { sons, bocas, leitor };
