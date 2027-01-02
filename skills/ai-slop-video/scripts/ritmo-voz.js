#!/usr/bin/env node
/* Põe na narração os silêncios que o roteiro pede e aperta as sobras. Só mexe no miolo das pausas: nenhuma palavra é tocada.
   No roteiro.txt, escreva a pausa onde ela acontece:   Ninguém respondeu. [pausa 1.2] Até que a porta abriu.
   (entre colchetes não é falado, não vira legenda e não conta como palavra; tire antes de mandar o texto para a voz)
   node ritmo-voz.js PASTA [--max 0.36] [--sobra 0.3] [--so-ver]
     --max     silêncio maior que isto, sem pedido no roteiro, é encurtado para --sobra
   História em blocos pede voz ágil: lá os padrões são --max 0.3 e --sobra 0.22, e as pausas longas são só as do roteiro.
   Rode depois de alinhar.js: os tempos das palavras andam junto. O áudio de antes fica em audio/antes/. */
const fs = require('fs'), path = require('path'),
  { av, has, opt, ajuda, morre, falhou, projeto, cmd, proximo } = require('./comum'),
  voz = require('../motor/voz');
if (!av[0]) ajuda(__filename);
try {
  if (projeto(av[0]).fala !== 'narrado') morre('ritmo-voz.js é da narração contínua. Nos outros modos quem dá o tempo é a cena');
  const P = f => path.join(av[0], f), AL = P('audio/alinhamento.json'), VOZ = P('audio/voz.wav');
  if (!fs.existsSync(AL) || !fs.existsSync(VOZ)) morre(`não achei voz alinhada. Rode antes: ${cmd('alinhar.js', path.resolve(av[0]), '--audio', 'voz.mp3')}`);
  const J = JSON.parse(fs.readFileSync(AL, 'utf8')), { palavras, pausas } = voz.lerPausas(fs.readFileSync(P('roteiro.txt'), 'utf8')), agil = projeto(av[0]).estilo === 'blocos', max = +opt('--max', agil ? 0.3 : 0.36), sobra = +opt('--sobra', agil ? 0.22 : 0.3), x = voz.lerVoz(VOZ);
  if (palavras.length !== J.words.length) morre(`o roteiro tem ${palavras.length} palavras e o alinhamento, ${J.words.length}: o texto mudou. Rode alinhar.js de novo`);
  if (!(sobra >= 0.1 && max >= sobra)) morre('--sobra precisa ser 0,1 ou mais, e --max pelo menos igual a ela');
  const r = voz.ritmar(x, J.words, pausas, { max, sobra });
  for (const [i, de, para] of r.feitas) console.log(`  depois de "${J.words[i].text}" (${J.words[i].end.toFixed(1)} s): ${de.toFixed(2)} → ${para.toFixed(2)} s`);
  for (const i of r.perdidas) console.log(`  NÃO ACHEI silêncio depois de "${J.words[i].text}" (${J.words[i].end.toFixed(1)} s): a voz emendou. Peça a frase de novo com a pausa, ou tire o pedido do roteiro`);
  console.log(`${r.cortes} silêncio(s) ajustado(s): de ${(x.length / voz.SR).toFixed(2)} para ${(r.x.length / voz.SR).toFixed(2)} s.`);
  if (agil) console.log(require('../motor/trama').velocidade(r.words, pausas));
  if (!has('--so-ver')) {
    fs.mkdirSync(P('audio/antes'), { recursive: true });
    for (const f of ['voz.wav', 'alinhamento.json']) if (!fs.existsSync(P('audio/antes/' + f))) fs.copyFileSync(P('audio/' + f), P('audio/antes/' + f));
    voz.gravarVoz(VOZ, r.x);
    fs.writeFileSync(AL, JSON.stringify({ ...J, words: r.words, spoken_duration_secs: r.words.at(-1).end }, null, 1));
    voz.carimbarAjuste(av[0], `silêncios: ${r.cortes} ajustes`);
    console.log('Estado: ' + voz.estadoDaVoz(av[0]).texto);
    proximo('o volume das frases, se variar muito:', cmd('nivelar-voz.js', path.resolve(av[0])), 'e os tempos novos:', cmd('video.js', path.resolve(av[0]), '--info'));
  }
  if (r.perdidas.length) process.exitCode = 2;
} catch (e) {
  falhou(e);
}
