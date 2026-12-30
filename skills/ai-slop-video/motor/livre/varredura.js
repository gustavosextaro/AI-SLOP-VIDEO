/* Passa pelo vídeo inteiro no navegador, a cada 0,2 s, e devolve o que só ele sabe: onde está cada letra e cada zona declarada.
   Só conta o que fica 0,4 s ou mais: entrando ou saindo não é defeito. */
const { revisar } = require('../textos');
const PASSO = 0.2, COBRE = 0.1;
/* legenda (ou qualquer texto, se for rosto) em cima do que a cena declarou com palco.ocupa */
function cobertas(textos, zonas) {
  const o = [];
  for (const z of zonas) {
    let { x0, y0, x1, y1 } = z;
    // rosto que enche o quadro não tem para onde fugir: aí o que não pode cobrir é o miolo, da testa à boca
    if (z.tipo === 'rosto' && (x1 - x0) * (y1 - y0) > 1080 * 1920 * 0.3) { const h = y1 - y0, w = x1 - x0; x0 += w * 0.15; x1 -= w * 0.15; y0 += h * 0.15; y1 -= h * 0.28; }
    for (const c of textos) {
      if (c.tipo !== 'legenda' && z.tipo !== 'rosto') continue;
      const w = Math.min(x1, c.x1) - Math.max(x0, c.x0), h = Math.min(y1, c.y1) - Math.max(y0, c.y0);
      if (w <= 0 || h <= 0) continue;
      const parte = (w * h) / Math.min((x1 - x0) * (y1 - y0), (c.x1 - c.x0) * (c.y1 - c.y0));
      if (parte >= COBRE) o.push({ chave: `${c.tipo} sobre ${z.nome}`, parte });
    }
  }
  return o;
}
async function varrerLivre(V) {
  const ts = [], A = [], desenho = [];
  for (let t = 0.05; t < V.D; t += PASSO) ts.push(t);
  let n = 0, declarou = false, faixa;
  await Promise.all(V.paginas.map(async p => {
    while (n < ts.length) {
      const i = n++;
      await p.avaliar(t => window.motor.quadro(t), ts[i]);
      const [textos, zonas, N] = await p.avaliar(() => { const v = new Set(); return [window.motor.textos(), window.motor.zonas(), window.motor.desenho().filter(n => n.tipo !== 'material' && !v.has(n.tipo + n.nome + n.sem + Math.round(n.x || 0)) && v.add(n.tipo + n.nome + n.sem + Math.round(n.x || 0)))]; }), r = revisar(textos, V.zona);
      if (zonas.length) declarou = true;
      desenho[i] = { t: ts[i], N, zonas: zonas.filter(z => z.tipo === 'rosto') };
      A[i] = { fora: r.fora, sobre: r.sobre, cobre: cobertas(textos, zonas).map(x => x.chave) };
      for (const c of textos) if (c.tipo === 'legenda') faixa = [Math.min(faixa ? faixa[0] : 1e9, c.y0 - 12), Math.max(faixa ? faixa[1] : 0, c.y1 + 12)];
    }
  }));
  const o = { cortado: [], decorativos: 0, declarou, faixa, desenho };
  for (const k of ['fora', 'sobre', 'cobre']) {
    const M = (o[k] = new Map());
    A.forEach((a, i) => a[k].forEach(x => !M.has(x) && A[i + 1] && A[i + 2] && A[i + 1][k].includes(x) && A[i + 2][k].includes(x) && M.set(x, ts[i])));
  }
  return o;
}
module.exports = { varrerLivre, cobertas };
