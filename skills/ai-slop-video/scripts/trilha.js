#!/usr/bin/env node
/* Gera só o som, sem renderizar a imagem: para acertar a trilha em segundos.
   node trilha.js PASTA
   Sai em saida/trilha/: mix.m4a (voz + trilha, como no vídeo), cama.wav (só trilha) e uma pista-NOME.wav de cada pista de palco.amostras.
   Mede quanto a cama fica abaixo da voz, e quanto ela sobe quando ninguém fala. */
const fs = require('fs'), path = require('path'),
  { av, ajuda, morre, falhou, exigeDependencias } = require('./comum');
if (!av[0]) ajuda(__filename);
exigeDependencias();
const { ehLivre, montarLivre } = require('../motor/livre/livre'), { mixarPronta, doSom, wav } = require('../motor/som'), voz = require('../motor/voz');
if (!ehLivre(av[0])) morre('trilha.js é do motor livre');
(async () => {
  const V = await montarLivre(av[0], { escala: 0.25 }), d = path.join(V.pasta, 'saida/trilha');
  try {
    fs.mkdirSync(d, { recursive: true });
    for (const f of fs.readdirSync(d)) if (/^(pista-.*|cama|voz)\.wav$|^mix\.m4a$/.test(f)) fs.rmSync(path.join(d, f));
    const t0 = Date.now(), cama = await V.som();
    console.log(`Trilha de ${V.D.toFixed(1)} s pronta em ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    await mixarPronta({ cama, vozes: V.vozes, D: V.D, fala: V.modo, pasta: d, saida: path.join(d, 'mix.m4a'), ...doSom(V) });
    if (cama && V.modo !== 'sem-fala') { // sem voz não há o que abaixar
      const E = voz.envelope(voz.lerVoz(path.join(d, 'cama.wav'))), F = voz.frases(V.words, 0.4), dentro = F.map(f => [f.a, f.b]), fora = F.map((f, i) => [f.b + 0.35, i + 1 < F.length ? F[i + 1].a - 0.15 : V.D - 0.6]).filter(([a, b]) => b - a > 0.3),
        media = L => { let s = 0, n = 0; for (const [a, b] of L) { s += 10 ** (voz.nivelEntre(E, a, b) / 10) * (b - a); n += b - a; } return n ? 10 * Math.log10(s / n) : null; }, x = media(dentro), y = media(fora);
      if (x !== null && y !== null) console.log(`Cama: ${x.toFixed(1)} dB durante a fala, ${y.toFixed(1)} dB nas pausas (${(y - x).toFixed(1)} dB de respiro)`);
    }
    for (const n of await V.paginas[0].avaliar(() => (window.motor.pistas ? window.motor.pistas() : []))) {
      const pcm = V.recebidos[`pista-${n}.pcm`], h = wav(pcm);
      h.writeUInt16LE(2, 22); h.writeUInt32LE(48000 * 4, 28); h.writeUInt16LE(4, 32);
      fs.writeFileSync(path.join(d, `pista-${n}.wav`), h);
      console.log(`  pista ${n}: ${voz.nivelEntre(voz.envelope(voz.lerVoz(path.join(d, `pista-${n}.wav`))), 0, V.D).toFixed(1)} dB`);
    }
    console.log(d);
    for (const e of V.erros()) console.log('Aviso: ' + e);
  } finally {
    await V.fechar();
  }
})().catch(falhou);
