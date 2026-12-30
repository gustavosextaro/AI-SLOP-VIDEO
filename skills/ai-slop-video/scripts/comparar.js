#!/usr/bin/env node
/* Compara duas versões do mesmo vídeo e mostra onde mudou. Serve para provar que uma correção só mexeu no que devia.
   node comparar.js ANTES DEPOIS ["cenas:0.1/0.5/0.9"] [--mapa mapa.png]
     ANTES e DEPOIS são duas pastas de projeto (compara sem compressão) ou dois MP4 (com folga para a compressão).
     Para guardar o antes: cp -r PASTA PASTA-antes
   Sai a lista de cenas iguais e mudadas, e um mapa: depois em cinza, com o que mudou em vermelho. */
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process'),
  { av, opt, ajuda, morre, falhou, dur, exigeDependencias } = require('./comum');
if (!av[1] || av[1].startsWith('--')) ajuda(__filename);
exigeDependencias();
const { createCanvas } = require('@napi-rs/canvas'), { montarLivre, ehLivre } = require('../motor/livre/livre'), { instantes } = require('../motor/livre/instantes'), { pontos, mudou } = require('../motor/livre/repeticao');
(async () => {
  const [A, B] = av, video = f => fs.existsSync(f) && fs.statSync(f).isFile(), fim = [];
  let ts, tirar, folga;
  if (video(A) && video(B)) {
    const da = dur(A), db = dur(B), pedido = av[2] && !av[2].startsWith('--') ? av[2] : null, passo = Math.max(0.5, Math.min(da, db) / 60), V = { D: Math.min(da, db), cenas: [], em: async () => { throw Error(); } };
    console.log(`Duração: ${da.toFixed(2)} s antes, ${db.toFixed(2)} s depois`);
    ts = await instantes(V, pedido || `0.1-${(V.D - 0.05).toFixed(2)}:${passo.toFixed(3)}`);
    tirar = (f, q) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-nostdin', '-ss', q.t.toFixed(3), '-i', f, '-frames:v', '1', '-vf', 'scale=540:960:flags=area', '-f', 'image2pipe', '-c:v', 'png', '-'], { maxBuffer: 1 << 28 }); if (r.status || !r.stdout.length) throw Error(`não consegui o quadro de ${q.t.toFixed(2)} s: ${r.stderr}`); return r.stdout; };
    folga = 22;
  } else {
    for (const p of [A, B]) if (!ehLivre(p)) morre(`${p} não é um projeto do motor livre nem um MP4`);
    const P = await Promise.all([A, B].map(p => montarLivre(p, { escala: 0.5 })));
    fim.push(...P.map(V => () => V.fechar()));
    const [a, b] = P;
    if (Math.abs(a.D - b.D) > 0.001) console.log(`Duração mudou: ${a.D.toFixed(2)} s antes, ${b.D.toFixed(2)} s depois. Compare com cuidado: o mesmo instante pode ser outro plano`);
    const nomes = V => V.cenas.map(c => c.id).join();
    if (nomes(a) !== nomes(b)) console.log('A lista de cenas mudou.');
    ts = await instantes(a, av[2] && !av[2].startsWith('--') ? av[2] : 'cenas:0.04/0.25/0.5/0.75/0.96,capa');
    const quem = new Map([[A, a], [B, b]]);
    tirar = (f, q) => quem.get(f).paginas[0].quadro(q.t, { tipo: 'png', capa: q.capa });
    folga = 2;
  }
  try {
    const grupos = new Map(), mapas = [];
    for (const q of ts) {
      const [x, y] = await Promise.all([tirar(A, q), tirar(B, q)].map(async p => pontos(await p))), m = mudou(x, y, folga), g = q.nome.replace(/ [\d.]+$/, ''), v = grupos.get(g) || { pior: 0, t: q.t };
      if (m.parte > v.pior) Object.assign(v, { pior: m.parte, t: q.t, x, y, q });
      grupos.set(g, v);
    }
    const corte = folga > 2 ? 0.002 : 0.00002, ig = [], mu = [];
    for (const [g, v] of grupos) (v.pior > corte ? mu : ig).push([g, v]);
    console.log(`IGUAIS (${ig.length}): ${ig.map(x => x[0]).join(', ') || '-'}`);
    console.log(`MUDARAM (${mu.length}): ${mu.map(([g, v]) => `${g} ${(v.pior * 100).toFixed(2)}% em ${v.t.toFixed(2)} s`).join(', ') || '-'}`);
    if (mu.length) {
      const L = mu.sort((a, b) => b[1].pior - a[1].pior).slice(0, 24), w = 270, h = 480, co = Math.min(6, L.length), F = createCanvas(co * w, Math.ceil(L.length / co) * h), f = F.getContext('2d'), arq = path.resolve(opt('--mapa', 'mudancas.png'));
      for (const [i, [g, v]] of L.entries()) {
        const D = v.y.data, E = v.x.data, c = createCanvas(v.y.width, v.y.height);
        for (let k = 0; k < D.length; k += 4) { const m = Math.max(Math.abs(D[k] - E[k]), Math.abs(D[k + 1] - E[k + 1]), Math.abs(D[k + 2] - E[k + 2])) > folga, z = 120 + (D[k] + D[k + 1] + D[k + 2]) / 6; D[k] = m ? 230 : z; D[k + 1] = D[k + 2] = m ? 0 : z; }
        c.getContext('2d').putImageData(v.y, 0, 0);
        const X = (i % co) * w, Y = ((i / co) | 0) * h;
        f.drawImage(c, X, Y, w, h);
        f.fillStyle = '#0030ff';
        f.font = 'bold 15px sans-serif';
        f.fillText(`${g} ${v.t.toFixed(2)}s`, X + 6, Y + 18);
      }
      fs.writeFileSync(arq, F.toBuffer('image/png'));
      console.log(`Mapa: ${arq}`);
    }
  } finally {
    for (const f of fim) await f();
  }
})().catch(falhou);
