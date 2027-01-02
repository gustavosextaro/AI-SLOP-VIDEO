#!/usr/bin/env node
/* Põe na narração os silêncios que o roteiro pede e aperta as sobras. Só mexe no miolo das pausas: nenhuma palavra é tocada.
   No roteiro.txt, escreva a pausa onde ela acontece:   Ninguém respondeu. [pausa 1.2] Até que a porta abriu.
   (entre colchetes não é falado, não vira legenda e não conta como palavra; tire antes de mandar o texto para a voz)
   node ritmo-voz.js PASTA [--max 0.36] [--sobra 0.3] [--atempo 1.04] [--so-ver]
     --max     silêncio maior que isto, sem pedido no roteiro, é encurtado para --sobra
   História em blocos pede voz ágil: lá os padrões são --max 0.3 e --sobra 0.22, e as pausas longas são só as do roteiro.
     --atempo  acelera a fala, de 1 a 1.06, sem mudar o tom. Em blocos, se a voz ficou abaixo de 3,3 palavras por segundo, ele escolhe
               sozinho o mínimo que falta (--atempo 1 desliga). As pausas pedidas ficam do tamanho pedido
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
  const R = require('../motor/ritmo'), T = require('../motor/trama'), F = R.faixa(av[0]), pedido = opt('--atempo'), feitas = voz.correcoes(av[0]) || [];
  if (pedido && !(+pedido >= 1 && +pedido <= R.ACELERA_MAX)) morre(`--atempo vai de 1 a ${R.ACELERA_MAX}: acima disso a voz soa artificial`);
  const acima = agil ? 8 : 0;
  let r = voz.ritmar(x, J.words, pausas, { max, sobra, acima }), vezes = pedido ? +pedido : 1, junto = v => v;
  if (!pedido && agil) vezes = Math.min(R.ACELERA_MAX, Math.max(1, Math.ceil((R.ALVO_BLOCOS / T.porSegundo(r.words, pausas)) * 100) / 100));
  // já foi acelerada antes? o teto vale para a soma
  const ja = J.acelerada || 1; vezes = Math.min(vezes, Math.max(1, Math.floor((R.ACELERA_MAX / ja) * 1000) / 1000));
  if (vezes > 1.005) {
    const q = voz.acelerar(x, vezes); junto = q.t;
    r = voz.ritmar(q.x, J.words.map(w => ({ ...w, start: q.t(w.start), end: q.t(w.end) })), pausas, { max, sobra, acima });
    console.log(`Fala acelerada em ${((vezes - 1) * 100).toFixed(0)}%, sem mudar o tom.`);
  } else vezes = 1;
  for (const [i, de, para] of r.feitas) console.log(`  depois de "${J.words[i].text}" (${J.words[i].end.toFixed(1)} s): ${de.toFixed(2)} → ${para.toFixed(2)} s`);
  for (const i of r.perdidas) console.log(`  NÃO ACHEI silêncio depois de "${J.words[i].text}" (${J.words[i].end.toFixed(1)} s): a voz emendou. Peça a frase de novo com a pausa, ou tire o pedido do roteiro`);
  console.log(`${r.cortes} silêncio(s) ajustado(s): de ${(x.length / voz.SR).toFixed(2)} para ${(r.x.length / voz.SR).toFixed(2)} s.`);
  if (agil) console.log(require('../motor/trama').velocidade(r.words, pausas, F));
  if (!has('--so-ver')) {
    fs.mkdirSync(P('audio/antes'), { recursive: true });
    for (const f of ['voz.wav', 'alinhamento.json']) if (!fs.existsSync(P('audio/antes/' + f))) fs.copyFileSync(P('audio/' + f), P('audio/antes/' + f));
    voz.gravarVoz(VOZ, r.x);
    fs.writeFileSync(AL, JSON.stringify({ ...J, words: r.words, spoken_duration_secs: r.words.at(-1).end, ...(vezes > 1 || ja > 1 ? { acelerada: +(ja * vezes).toFixed(4) } : {}) }, null, 1));
    // o que a pessoa corrigiu à mão continua marcado como correção dela, no tempo novo
    const auto = voz.automatico({ words: r.words });
    for (const c of feitas) auto.voz[c.i] = [c.texto, ...c.auto.map(v => r.novo(junto(v)))];
    voz.carimbarAjuste(av[0], `silêncios: ${r.cortes} ajustes${vezes > 1 ? `; fala ${vezes}x` : ''}`, { automatico: auto });
    console.log('Estado: ' + voz.estadoDaVoz(av[0]).texto);
    proximo('o volume das frases, se variar muito:', cmd('nivelar-voz.js', path.resolve(av[0])), 'e os tempos novos:', cmd('video.js', path.resolve(av[0]), '--info'));
  }
  if (r.perdidas.length) process.exitCode = 2;
} catch (e) {
  falhou(e);
}
