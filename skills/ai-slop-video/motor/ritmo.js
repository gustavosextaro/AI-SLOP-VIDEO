/* RITMO: o tempo de cada palavra calculado pelo texto. É a ÚNICA conta de duração da skill: roteiro.js, mapa.md, o áudio de teste
   e o vídeo sem narração usam esta aqui, então o mesmo texto dá sempre a mesma duração.
   História em blocos sem narração é um modo de entrega normal: legenda, trilha e efeitos, com os cortes saindo destes tempos. */
const fs = require('fs'), path = require('path'), { separar } = require('./tempo'), { lerPausas } = require('./voz');
/* palavras por segundo. leitura: quem lê a legenda precisa de mais tempo do que quem ouve */
const RITMO = { voz: 3.05, blocos: 3.5, leitura: 3 }, RESPIRO = 1.4;
const silabas = w => Math.max(1, (w.match(/[aeiouáâãàéêíóôõúü]+/gi) || []).length);
/* texto → [{ text, type, start, end }]. [pausa 1.2] vale; palavra longa dura mais; ponto e vírgula respiram */
function palavras(texto, ritmo) {
  const W = separar(texto); if (!W.length) return [];
  const pedidas = lerPausas(texto).pausas, peso = W.map(w => silabas(w) * 0.16 + 0.07), pausa = W.map(w => (/[.!?…]["”»]?$/.test(w) ? 0.3 : /[,;:]$/.test(w) ? 0.16 : 0.02)), soma = [...peso, ...pausa.slice(0, -1)].reduce((a, b) => a + b, 0), k = W.length / ritmo / soma;
  let t = 0.12;
  return W.map((text, i) => { const start = t, end = t + peso[i] * k; t = end + (pedidas.get(i) ?? pausa[i] * k); return { text, type: 'word', start: +start.toFixed(3), end: +end.toFixed(3) }; });
}
/* duração do vídeo inteiro, já com o respiro do fim */
const duracao = (texto, ritmo) => { const w = palavras(texto, ritmo); return w.length ? Math.ceil((w.at(-1).end + RESPIRO) * 30) / 30 : 0; };
/* história em blocos sem narração: o roteiro é texto corrido, como na narrada */
const silencioso = p => p.estilo === 'blocos' && (p.fala || 'sem-fala') === 'sem-fala';
/* texto corrido manda no tempo: com voz, ou em blocos sem ela */
const corrido = p => (p.fala || (p.motor === 'livre' ? 'sem-fala' : 'narrado')) === 'narrado' || silencioso(p);
const doProjeto = p => (silencioso(p) ? RITMO.leitura : p.estilo === 'blocos' ? RITMO.blocos : RITMO.voz);
/* as palavras com tempo deste projeto, no formato do alinhamento: da voz, se há; do texto, em blocos sem narração */
function alinhamento(pasta) {
  const le = f => fs.readFileSync(path.join(pasta, f), 'utf8'), p = JSON.parse(le('projeto.json'));
  if (!silencioso(p)) return JSON.parse(le('audio/alinhamento.json'));
  const words = palavras(le('roteiro.txt').trim(), RITMO.leitura);
  if (!words.length) throw Error('roteiro.txt está vazio: sem narração, os tempos do vídeo saem do texto dele');
  return { words, calculado: true };
}
/* FAIXA de palavras por segundo que se cobra da voz pronta, em história de blocos. Depende do que a voz consegue fazer.
   Modelos v3 e v4 da ElevenLabs não têm "speed" (documentação oficial, 02/01/2027): neles, e em gravação de pessoa, o que existe é pedir o ritmo
   no texto, apertar as pausas e acelerar até 6% em ritmo-voz.js. Medido: 2,7 da voz crua chega a cerca de 3,2 assim. Por isso o mínimo é 3,0 */
const ALVO_BLOCOS = 3.3, TETO_BLOCOS = 3.8, ACELERA_MAX = 1.06;
const aceitaSpeed = modelo => !!modelo && !/eleven_(ttv_)?v[34]/.test(modelo) && /^eleven_/.test(modelo);
function faixa(pasta) {
  let o = {}; try { o = JSON.parse(fs.readFileSync(path.join(pasta, 'audio/origem.json'), 'utf8')); } catch {}
  const speed = aceitaSpeed(o.modelo); return { min: speed ? ALVO_BLOCOS : 3, max: TETO_BLOCOS, alvo: ALVO_BLOCOS, speed, modelo: o.modelo || null };
}
module.exports = { faixa, aceitaSpeed, ALVO_BLOCOS, ACELERA_MAX, RITMO, RESPIRO, palavras, duracao, silencioso, corrido, doProjeto, alinhamento, silabas };
