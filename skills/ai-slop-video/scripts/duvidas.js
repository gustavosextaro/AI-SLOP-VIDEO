#!/usr/bin/env node
/* Recorta só os trechos em que a transcrição ouviu outra coisa, ou em que o tempo de uma palavra é estranho,
   para a pessoa ouvir em segundos o que a máquina não sabe decidir.
   node duvidas.js PASTA
   Sai em audio/duvidas/: um arquivo por trecho, todos.wav com eles em sequência, e lista.md */
const fs = require('fs'), path = require('path'), { av, ajuda, morre, falhou, projeto, cmd, proximo } = require('./comum'), voz = require('../motor/voz'), { pal } = require('../motor/texto');
if (!av[0] || av[0].startsWith('--')) ajuda(__filename);
try {
  const pasta = path.resolve(av[0]), P = f => path.join(pasta, f); if (projeto(pasta).fala !== 'narrado') morre('duvidas.js é da narração contínua');
  if (!fs.existsSync(P('audio/fidelidade.json'))) morre(`a voz ainda não foi conferida: ${cmd('alinhar.js', pasta, '--audio', 'ARQUIVO')}`);
  const f = JSON.parse(fs.readFileSync(P('audio/fidelidade.json'), 'utf8')), W = JSON.parse(fs.readFileSync(P('audio/alinhamento.json'), 'utf8')).words, x = voz.lerVoz(P('audio/voz.wav')), SR = voz.SR;
  /* palavra do roteiro mais perto daquele instante: os tempos mudam quando as pausas são ajustadas, o texto não */
  const acha = (texto, em) => { const q = pal(texto); let b = null, bd = Infinity; if (q.length) for (let i = 0; i + q.length <= W.length; i++) if (q.every((w, k) => pal(W[i + k].text).join('') === w)) { const d = Math.abs(W[i].start - (em ?? W[i].start)); if (d < bd) { bd = d; b = [W[i].start, W[i + q.length - 1].end]; } } return b || (em != null ? [em, em + 0.6] : null); };
  const T = [...(f.divergencias || []).filter(d => d.grave).map(d => ({ q: acha(d.esperado, d.em), certo: d.esperado || '(nada)', ouvi: d.ouvido || '(nada)', por: d.tipo })), ...(voz.suspeitasDe(pasta)).map(s => ({ q: [s.em, s.em + 0.5], certo: s.palavra, ouvi: '', por: s.motivo }))].filter(t => t.q).sort((a, b) => a.q[0] - b.q[0]);
  const d = P('audio/duvidas'); fs.rmSync(d, { recursive: true, force: true }); if (!T.length) { console.log('Nenhum trecho duvidoso: a transcrição bateu com o roteiro e os tempos são possíveis. Falta só uma pessoa ouvir a voz inteira.'); return proximo(cmd('ouvir-voz.js', pasta)); }
  fs.mkdirSync(d, { recursive: true }); const todos = [], silencio = new Int16Array(SR * 0.9), L = [];
  T.forEach((t, i) => { const a = Math.max(0, t.q[0] - 0.9), b = Math.min(x.length / SR, t.q[1] + 0.7), y = x.slice(Math.round(a * SR), Math.round(b * SR)), nome = `${String(i + 1).padStart(2, '0')}.wav`, em = W.filter(w => w.end > a && w.start < b).map(w => w.text).join(' '); voz.gravarVoz(path.join(d, nome), y); todos.push(y, silencio); L.push(`| ${nome} | ${t.q[0].toFixed(1)} s | ${em} | ${t.certo} | ${t.ouvi} | ${t.por} | |`); });
  const j = new Int16Array(todos.reduce((s, y) => s + y.length, 0)); todos.reduce((o, y) => (j.set(y, o), o + y.length), 0); voz.gravarVoz(path.join(d, 'todos.wav'), j);
  fs.writeFileSync(path.join(d, 'lista.md'), `# Trechos para ouvir\n\nSó uma pessoa decide. A máquina não ouve sotaque nem entonação.\n\n| Arquivo | Em | Trecho | Roteiro | A transcrição ouviu | Motivo | A pessoa disse |\n|---|---|---|---|---|---|---|\n${L.join('\n')}\n`);
  console.log(`${T.length} trecho(s), ${(j.length / SR).toFixed(0)} s ao todo:\n${L.join('\n')}\n${d}`); proximo('peça para a pessoa ouvir todos.wav e dizer quais estão errados. Certos:', cmd('alinhar.js', pasta, '--aceitar', 'o que a pessoa disse'));
} catch (e) { falhou(e); }
