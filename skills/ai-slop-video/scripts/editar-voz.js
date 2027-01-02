#!/usr/bin/env node
/* Aperta a narração sem tocar na fala: encurta só o meio dos silêncios longos e, se pedido, acelera de leve.
   node editar-voz.js ENTRADA SAIDA.wav [--silencio 0.35] [--borda 0.12] [--atempo 1.0]   (atempo vai até 1.06)
   Tem os tempos por palavra que vieram com o áudio? Junte --palavras tempos.json: eles são levados para os cortes e saem em
   SAIDA.tempos.json, prontos para alinhar.js --palavras. */
const fs = require('fs'),
  path = require('path'),
  { av, opt, ajuda, morre, sh, dur, cmd, proximo } = require('./comum');
if (!av[1] || av[1].startsWith('--')) ajuda(__filename);
const min = +opt('--silencio', 0.35),
  borda = +opt('--borda', 0.12),
  at = +opt('--atempo', 1),
  sr = 48000;
if (!fs.existsSync(av[0])) morre('não achei ' + av[0]);
if (!(at >= 1 && at <= 1.06)) morre('atempo entre 1 e 1.06: acima disso a voz soa artificial');
if (min <= 2 * borda) morre('--silencio precisa ser maior que duas bordas');
const raw = sh('ffmpeg', ['-v', 'error', '-nostdin', '-i', av[0], '-ar', sr, '-ac', '1', '-f', 's16le', '-'], {
    encoding: 'buffer',
  }).stdout,
  log = sh('ffmpeg', [
    '-hide_banner',
    '-nostdin',
    '-i',
    av[0],
    '-af',
    `silencedetect=noise=-40dB:d=${min}`,
    '-f',
    'null',
    '-',
  ]).stderr,
  total = raw.length / 2 / sr;
const cortes = [];
let ini = null;
for (const l of log.split('\n')) {
  const s = l.match(/silence_start: (-?[\d.]+)/),
    e = l.match(/silence_end: ([\d.]+)/);
  if (s) ini = Math.max(0, +s[1]);
  if (e && ini !== null) {
    const fim = Math.min(+e[1], total);
    if (fim < total - 0.02) cortes.push([ini + borda, fim - borda]);
    ini = null;
  }
}
const p = [];
let ult = 0;
for (const [a, b] of cortes) {
  p.push(raw.subarray(ult, Math.round(a * sr) * 2));
  ult = Math.round(b * sr) * 2;
}
p.push(raw.subarray(ult));
sh(
  'ffmpeg',
  ['-v', 'error', '-y', '-f', 's16le', '-ar', sr, '-ac', '1', '-i', 'pipe:0', '-af', `atempo=${at}`, av[1]],
  { input: Buffer.concat(p) },
);
console.log(
  `De ${total.toFixed(2)} s para ${dur(av[1]).toFixed(2)} s: ${cortes.length} silêncios encurtados, velocidade ${at}x. Só foi removido trecho abaixo de -40 dBFS.`,
);
// se a saída ficou em PASTA/audio/, dá para dizer o comando inteiro
/* tempos prontos andam junto com os cortes e com a velocidade */
let tempos = null;
if (opt('--palavras')) {
  const novo = t => { let fora = 0; for (const [a, b] of cortes) fora += Math.max(0, Math.min(t, b) - a); return +((t - fora) / at).toFixed(3); };
  tempos = av[1].replace(/\.\w+$/, '') + '.tempos.json';
  const words = require('../motor/voz').lerTempos(JSON.parse(fs.readFileSync(opt('--palavras'), 'utf8'))).map(w => ({ text: w.text, start: novo(w.start), end: novo(w.end) }));
  fs.writeFileSync(tempos, JSON.stringify({ words }, null, 1));
  console.log(`${words.length} palavras com o tempo já ajustado aos cortes: ${tempos}`);
}
const pasta = path.dirname(path.dirname(path.resolve(av[1])));
proximo(cmd('alinhar.js', fs.existsSync(path.join(pasta, 'projeto.json')) ? pasta : 'PASTA', '--audio', path.resolve(av[1]), ...(tempos ? ['--palavras', path.resolve(tempos)] : [])));
