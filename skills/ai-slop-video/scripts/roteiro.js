#!/usr/bin/env node
/* Mede um roteiro antes de gastar crédito: palavras, duração prevista, caracteres e pontos que a voz costuma errar.
   node roteiro.js PASTA|arquivo.txt [--ritmo 3.05] */
const fs = require('fs'),
  path = require('path'),
  { av, opt, ajuda, morre, falhou, projeto, cmd, proximo } = require('./comum'),
  { lerFalas } = require('../motor/tempo'),
  ritmo = require('../motor/ritmo');
if (!av[0]) ajuda(__filename);
if (!fs.existsSync(av[0])) morre(`não achei ${av[0]}`);
const pasta = fs.statSync(av[0]).isDirectory() ? av[0] : null,
  modo = pasta ? projeto(pasta).fala : 'narrado',
  mudo = pasta && ritmo.silencioso(projeto(pasta)),
  bruto = fs.readFileSync(pasta ? path.join(pasta, 'roteiro.txt') : av[0], 'utf8').trim();
if (!bruto && (modo !== 'sem-fala' || mudo)) morre('roteiro.txt está vazio: escreva o texto falado nele e rode de novo');
let falas = { roteiro: bruto };
if (modo !== 'narrado' && !mudo)
  try {
    falas = lerFalas(bruto);
  } catch (e) {
    falhou(e);
  }
const inteiro = Object.values(falas).join('\n'),
  // [pausa 1.2] é recado para ritmo-voz.js: não vai para a voz e não gasta crédito
  enviado = inteiro.replace(/[ \t]*\[\s*pausa[^\]]*\]/gi, ''),
  limpa = s => s.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim(),
  conta = s => limpa(s).split(' ').filter(w => /[\p{L}\p{N}]/u.test(w)).length,
  fala = limpa(enviado),
  n = conta(enviado),
  // voz ágil nas histórias em blocos, com as pausas pedidas contadas à parte
  blocos = pasta && projeto(pasta).estilo === 'blocos',
  r = +opt('--ritmo', pasta ? ritmo.doProjeto(projeto(pasta)) : ritmo.RITMO.voz),
  silencio = blocos ? require('../motor/trama').pausas(inteiro) : 0,
  s = x => ritmo.duracao(inteiro, x).toFixed(1).replace('.', ','),
  // máximo por pedido na ElevenLabs, do modelo que aceita menos (eleven_v3). Lista completa em referencias/narracao.md
  MAX_VOZ = 5000;
if (mudo)
  console.log(`Palavras: ${n}
Duração do vídeo: ${s(r)} s, a ${r} palavras por segundo de leitura${silencio ? `, com ${silencio.toFixed(1)} s de pausas` : ''} e o final.
Sem narração: os cortes e a legenda saem destes tempos. O vídeo terá legenda, trilha e efeitos.`);
else if (modo === 'narrado')
  console.log(`Palavras: ${n}
Duração prevista do vídeo: ${s(r)} s a ${r} palavras/s (de ${s(blocos ? 3.7 : 3.2)} a ${s(blocos ? 3.3 : 2.9)} s, conforme a voz${silencio ? `; já com ${silencio.toFixed(1)} s de pausas` : ''}), final incluído${n / r > 59.5 ? `
Vídeo de cerca de ${Math.floor(Math.round(n / r) / 60)} min ${Math.round(n / r) % 60} s. O roteiro vale inteiro; só o render demora mais, na proporção da duração.` : ''}`);
else {
  console.log(`Modo ${modo}: a duração do vídeo vem de "tempo" em cena.js`);
  for (const [k, v] of Object.entries(falas)) console.log(`  ${k}: ${conta(v)} palavras, cerca de ${(conta(v) / (modo === 'sem-fala' ? 2.8 : r)).toFixed(1)} s`);
}
if (modo !== 'sem-fala')
  console.log(`Caracteres enviados à voz: ${enviado.length} (com direções entre colchetes, sem as marcas de [pausa])
Gasto estimado: cerca de ${enviado.length} créditos se a voz/modelo cobrar 1 crédito por caractere. Confira o multiplicador da voz e o saldo antes de gerar.`);
const al = [];
if (modo !== 'sem-fala' && enviado.length > MAX_VOZ)
  al.push(`${enviado.length} caracteres não cabem num pedido só em todo modelo de voz (o menor máximo é ${MAX_VOZ}): escolha um que aceite o texto inteiro ou gere em ${Math.ceil(enviado.length / (MAX_VOZ * 0.9))} partes. Veja "Texto muito longo" em referencias/narracao.md`);
const num = fala.match(/\S*\d\S*/g);
if (num && modo !== 'sem-fala') al.push(`escreva por extenso como deve ser falado: ${[...new Set(num)].join(', ')}`);
const sig = fala.match(/\b[A-Z]{2,}\b/g);
if (sig && modo !== 'sem-fala') al.push(`siglas: confirme se a voz deve soletrar ou ler: ${[...new Set(sig)].join(', ')}`);
const lg = fala.split(/(?<=[.!?…])\s+/).filter(x => x.split(' ').length > 24);
if (lg.length)
  al.push(`frases longas demais para ouvir de uma vez: ${lg.map(x => '"' + x.split(' ').slice(0, 6).join(' ') + '..."').join('; ')}`);
if (/https?:|[*_#]{1,}|\p{Extended_Pictographic}/u.test(fala)) al.push('há link, marcação ou emoji no texto');
console.log(al.length ? 'Atenção:\n  - ' + al.join('\n  - ') : 'Sem alertas.');
if (pasta && require('../motor/etapas').usa(pasta)) {
  /* mede, guarda a versão e atualiza a lista de reprovação */
  const d = path.resolve(pasta), E = require('../motor/etapas'), c = E.contexto(d);
  if (c.texto && c.livre && !c.p.roteiroPronto) {
    const V = require('../motor/reprovacao'), n = V.guardarVersao(d, bruto), R = E.medidas(c), H = require('../motor/historia'), t = H.tipoDe(d);
    V.escrever(d, c.texto, c.tipo, R, E.idTexto(c));
    console.log(`\nVersão ${n} do texto. Medido:`);
    for (const [ok, k, x] of R) console.log(`  ${ok ? 'ok       ' : ok === null ? 'aviso    ' : 'REPROVADO'} ${k}: ${x}`);
    if (t) for (const [k, q, pct] of H.batidas(H.ler(d, t), t, c.texto).achadas) console.log(`  batida    ${String(pct).padStart(3)}% (lugar: ${q}%)  ${k}`);
    console.log(`\nLista de reprovação: ${path.join(d, V.ARQ)}`);
  }
  const e = E.pendente(E.avaliar(d));
  if (e) {
    console.log(`Falta em "${e.nome}":\n  - ${e.porque.slice(0, 20).join('\n  - ')}`);
    proximo(...E.comoSeguir(e));
    process.exitCode = e.id === 'pedido' || e.id === 'premissas' || e.id === 'roteiro' ? 1 : 0;
  }
} else if (pasta) {
  const d = path.resolve(pasta), faltaH = require('../motor/historia').faltas(d, modo === 'narrado' ? limpa(bruto) : '');
  if (faltaH.length) {
    console.log(`Em historia.md, antes de seguir:\n  - ${faltaH.join('\n  - ')}`);
    proximo('acerte a história e rode de novo:', cmd('roteiro.js', d));
    process.exit(1);
  }
  if (projeto(d).motor === 'livre') {
    const F = require('../motor/livre/direcao').faltas(d);
    console.log(F.length ? `Em direcao.md falta:\n  - ${F.join('\n  - ')}` : 'Direção de arte completa.');
  }
  if (modo === 'sem-fala') proximo('este modo não usa voz. Escreva as cenas e veja os tempos com:', cmd('video.js', d, '--info'));
  else
    proximo(
      'com voz: siga referencias/narracao.md e depois rode',
      cmd('alinhar.js', d, '--audio', 'ARQUIVO'),
      'para testar sem voz (substitui a narração e o alinhamento):',
      cmd('teste-audio.js', d),
    );
}
