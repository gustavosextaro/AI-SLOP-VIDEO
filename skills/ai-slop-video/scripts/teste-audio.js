#!/usr/bin/env node
/* Áudio de TESTE: tons no lugar da voz, com tempos inventados. Substitui a narração E o alinhamento,
   para montar as cenas sem gastar crédito, sem ElevenLabs e sem whisper.cpp.
   O vídeo sai marcado: selo "TESTE SEM VOZ" na imagem e TESTE- no nome do arquivo. Não é entrega.
   node teste-audio.js PASTA [--ritmo 3.05, ou 3.5 em história em blocos]   [pausa 1.2] no roteiro vira silêncio de verdade */
const fs = require('fs'),
  path = require('path'),
  { av, opt, ajuda, morre, falhou, projeto, cmd, proximo } = require('./comum'),
  { wav } = require('../motor/som'),
  { lerFalas } = require('../motor/tempo'),
  ritmo = require('../motor/ritmo'),
  { silabas } = ritmo;
if (!av[0]) ajuda(__filename);
const P = f => path.join(av[0], f),
  p = projeto(av[0]),
  { fala } = p,
  SR = 48000;
require('../motor/etapas').exigir(av[0], 'voz');
if (fala === 'sem-fala') {
  console.log(ritmo.silencioso(p) ? 'Este projeto é sem narração: os tempos saem do texto e o vídeo sai pronto, sem selo. Não precisa de áudio de teste.' : 'Este projeto é sem fala: não precisa de áudio de teste.');
  proximo(cmd('video.js', path.resolve(av[0]), '--info'));
  process.exit();
}
if (fs.existsSync(P('audio/alinhamento.json')) && !JSON.parse(fs.readFileSync(P('audio/alinhamento.json'))).teste)
  morre('este projeto já tem narração real; não vou sobrescrever');

/* texto → palavras com tempo + áudio com um tom por sílaba */
function inventar(texto) {
  const words = ritmo.palavras(texto, +opt('--ritmo', ritmo.doProjeto(p))); // [pausa 1.2] vale também no teste
  if (!words.length) morre('roteiro.txt está vazio');
  const fim = words.at(-1).end,
    N = Math.ceil((fim + 0.1) * SR),
    b = Buffer.alloc(N * 2);
  words.forEach((w, i) => {
    const n = silabas(w.text),
      d = (w.end - w.start) / n;
    for (let s = 0; s < n; s++) {
      const f = 150 + ((i * 5 + s * 3) % 7) * 9;
      for (let q = 0; q < d * 0.8 * SR; q++) {
        const u = q / SR,
          p = q / (d * 0.8 * SR),
          v = Math.sin(Math.PI * p) * (Math.sin(6.283 * f * u) + 0.3 * Math.sin(6.283 * f * 2 * u));
        b.writeInt16LE(Math.round(5200 * v), Math.min(N - 1, Math.round((w.start + s * d) * SR) + q) * 2);
      }
    }
  });
  return { words, fim, pcm: b };
}
const txt = fs.readFileSync(P('roteiro.txt'), 'utf8').trim();
if (!txt) morre('roteiro.txt está vazio');
const J = { teste: true, aviso: 'TESTE: tons no lugar da voz, tempos sintéticos' };
fs.mkdirSync(P('audio'), { recursive: true });
if (fala === 'narrado') {
  const r = inventar(txt);
  fs.writeFileSync(P('audio/voz.wav'), wav(r.pcm));
  Object.assign(J, { words: r.words, spoken_duration_secs: r.fim });
  console.log(`TESTE SEM VOZ: ${r.words.length} palavras em ${r.fim.toFixed(1)} s (${(r.words.length / r.fim).toFixed(2)} palavras/s)`);
} else {
  let F;
  try {
    F = lerFalas(txt);
  } catch (e) {
    falhou(e);
  }
  J.falas = {};
  for (const [n, s] of Object.entries(F)) {
    const r = inventar(s);
    fs.writeFileSync(P(`audio/fala-${n}.wav`), wav(r.pcm));
    J.falas[n] = { arquivo: `fala-${n}.wav`, words: r.words };
    console.log(`TESTE SEM VOZ: ${n}, ${r.words.length} palavras em ${r.fim.toFixed(1)} s`);
  }
}
fs.writeFileSync(P('audio/alinhamento.json'), JSON.stringify(J, null, 1));
fs.rmSync(P('audio/fidelidade.json'), { force: true });
fs.writeFileSync(P('audio/origem.json'), JSON.stringify({ servico: 'teste' }) + '\n');
if (require('../motor/etapas').usa(path.resolve(av[0]))) proximo('tempos medidos de cada palavra e cena, a qualquer hora:', cmd('video.js', path.resolve(av[0]), '--info'), 'a próxima etapa:', cmd('etapa.js', path.resolve(av[0])));
else proximo('veja os tempos, reescreva cena.js e confira os quadros:', cmd('video.js', path.resolve(av[0]), '--info'), cmd('video.js', path.resolve(av[0]), '--folha'));
