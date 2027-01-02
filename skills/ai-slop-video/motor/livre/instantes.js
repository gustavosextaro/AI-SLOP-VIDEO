/* "rua:0.2/0.9, 12.3, 10-12:0.25, gol+0.4, capa, cenas" → [{ t, nome, capa }]. Usado por olhar, comparar e repetir */
async function instantes(V, texto) {
  const o = [], limite = t => Math.max(0, Math.min(V.D - 0.01, t)),
    dentro = (c, fs) => { for (const f of fs) o.push({ t: limite(c.a + (c.b - c.a) * f), nome: `${c.id} ${f}` }); },
    fracoes = s => (s || '0.5').split('/').map(f => { const n = /%$/.test(f) ? parseFloat(f) / 100 : +f; if (!(n >= 0 && n <= 1)) throw Error(`fração "${f}" fora de 0 a 1`); return n; });
  for (const s of String(texto).split(',').map(x => x.trim()).filter(Boolean)) {
    const i = s.lastIndexOf(':'), n = i < 0 ? s : s.slice(0, i), f = i < 0 ? '' : s.slice(i + 1), cena = V.cenas.find(c => c.id === n), faixa = n.match(/^([\d.]+)-([\d.]+)$/);
    if (n === 'capa') o.push({ t: V.acharCapa ? await V.acharCapa() : V.capa, nome: 'capa', capa: true });
    else if (n === 'cenas') for (const c of V.cenas) dentro(c, fracoes(f));
    else if (cena) dentro(cena, fracoes(f));
    else if (faixa) { const p = +f || 0.2; if (!(p > 0.01)) throw Error(`intervalo "${s}": use de-até:passo, com passo maior que 0,01`); for (let t = +faixa[1]; t <= +faixa[2] + 1e-6; t += p) o.push({ t: limite(t), nome: t.toFixed(2) }); }
    else if (!isNaN(s)) o.push({ t: limite(+s), nome: s });
    else {
      const t = await V.em(s).catch(() => null);
      if (t === null) throw Error(`"${s}" não é cena, marco, parte nem instante. Cenas: ${V.cenas.map(c => c.id).join(', ')}`);
      o.push({ t: limite(t), nome: s });
    }
  }
  return o;
}
module.exports = { instantes };
