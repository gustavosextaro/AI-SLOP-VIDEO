#!/usr/bin/env node
/* Importa a narração e mede o tempo de cada palavra, conferindo a fala contra roteiro.txt.
   node alinhar.js PASTA --audio voz.mp3 [--modelo small]        transcreve no próprio computador com whisper.cpp
   node alinhar.js PASTA --audio voz.mp3 --palavras tempos.json  usa tempos prontos ({words:[{text,start,end}]}
                                                                 ou o alinhamento por caractere da ElevenLabs)
   node alinhar.js PASTA --audio p1.mp3 p2.mp3 p3.mp3            texto longo gerado em partes: junta na ordem dada
                                                                 (com --palavras, um arquivo de tempos por parte)
   No modo pouca-fala, um áudio com todas as falas na ordem do roteiro é separado sozinho; para trocar só uma,
   use --fala NOME.
   node alinhar.js PASTA --aceitar "motivo"   aceita as divergências e os tempos suspeitos, com o motivo por escrito.
                                              Não diz que alguém ouviu: isso só a pessoa faz, em ouvir-voz.js
   Corrigiu tempos à mão em audio/alinhamento.json? Com o mesmo áudio eles são reaplicados; com outro áudio, o programa para antes de
   apagar qualquer coisa. --descartar-correcoes segue sem elas (ficam guardadas em audio/antes/).
   As palavras vizinhas de uma pausa são encostadas no silêncio medido (--sem-afinar desliga).
   Saída: áudio em 48 kHz, audio/alinhamento.json e audio/fidelidade.json. Código 2 = precisa de revisão. */
const fs = require('fs'),
  path = require('path'),
  os = require('os'),
  { av, opt, ajuda, morre, falhou, sh, dur, projeto, cmd, proximo } = require('./comum'),
  { normalizar } = require('../motor/util'),
  { limparPalavras, lerFalas, separar } = require('../motor/tempo'),
  { abrirNumeros } = require('./numeros'),
  { comparar } = require('../motor/fidelidade'),
  { ouvir } = require('./transcrever'),
  voz = require('../motor/voz');
if (!av[0]) ajuda(__filename);
const P = f => path.join(av[0], f),
  FID = P('audio/fidelidade.json'),
  { fala: modo, idioma = 'pt-BR' } = projeto(av[0]),
  etapas = require('../motor/etapas'),
  depois = () => etapas.usa(av[0]) ? proximo('tempos de cada cena, a qualquer hora:', cmd('video.js', path.resolve(av[0]), '--info'), 'a próxima etapa:', cmd('etapa.js', path.resolve(av[0]))) :
    proximo('veja os tempos, reescreva cena.js e confira os quadros:', cmd('video.js', path.resolve(av[0]), '--info'), cmd('video.js', path.resolve(av[0]), '--folha'));
if (modo === 'sem-fala') morre('este projeto é sem fala: não há áudio para alinhar. Vá direto para video.js');
if (opt('--aceitar') && !opt('--audio')) {
  if (!fs.existsSync(FID)) morre('ainda não há alinhamento para aceitar: rode com --audio primeiro');
  const f = JSON.parse(fs.readFileSync(FID));
  f.aceito = opt('--aceitar');
  fs.writeFileSync(FID, JSON.stringify(f, null, 1));
  console.log('Ressalvas aceitas e anotadas. Estado: ' + voz.estadoDaVoz(av[0]).texto);
  depois();
  process.exit();
}
if (!opt('--audio')) ajuda(__filename);
try {
  etapas.exigir(av[0], 'voz');
} catch (e) {
  falhou(e);
}
/* tudo que vem depois da opção, até a próxima */
const varios = k => {
  const i = av.indexOf(k) + 1,
    f = av.findIndex((x, j) => j >= i && x.startsWith('--'));
  return av.slice(i, f < 0 ? undefined : f);
};
const audios = varios('--audio').map(f => path.resolve(f)),
  PAUSA = 0.2; // respiro entre uma parte e outra
for (const f of audios) if (!fs.existsSync(f)) morre('não achei ' + f);
if (opt('--palavras') && varios('--palavras').length !== audios.length)
  morre(`são ${audios.length} áudio(s) e ${varios('--palavras').length} arquivo(s) de tempos: mande um de cada por parte, na mesma ordem`);
/* trechos: [nome, palavras]. No modo narrado há um só */
let trechos = [['voz', separar(fs.readFileSync(P('roteiro.txt'), 'utf8'))]];
if (modo === 'pouca-fala') {
  let F;
  try {
    F = lerFalas(fs.readFileSync(P('roteiro.txt'), 'utf8'));
  } catch (e) {
    falhou(e);
  }
  const so = opt('--fala');
  if (so && !F[so]) morre(`a fala "${so}" não está em roteiro.txt. Falas: ${Object.keys(F).join(', ')}`);
  trechos = Object.entries(F)
    .filter(([k]) => !so || k === so)
    .map(([k, s]) => [k, separar(s)]);
}
const esperado = trechos.flatMap(t => t[1]);
if (!esperado.length) morre('roteiro.txt está vazio');
fs.mkdirSync(P('audio'), { recursive: true });
/* o áudio novo nasce numa pasta temporária: nada do projeto muda antes de saber se há correção feita à mão para guardar */
const VOZ = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'falas-')), 'voz.wav');
const duracoes = audios.length > 1 && opt('--palavras') ? audios.map(dur) : [0];
if (audios.length > 1) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'partes-')),
    junto = path.join(tmp, 'voz.wav');
  sh('ffmpeg', [
    '-v', 'error', '-nostdin', '-y',
    ...audios.flatMap(f => ['-i', f]),
    '-filter_complex',
    audios.map((_, i) => `[${i}:a]aresample=48000,aformat=sample_fmts=s16:channel_layouts=mono${i < audios.length - 1 ? `,apad=pad_dur=${PAUSA}` : ''}[p${i}]`).join(';') +
      `;${audios.map((_, i) => `[p${i}]`).join('')}concat=n=${audios.length}:v=0:a=1[o]`,
    '-map', '[o]', junto,
  ]);
  fs.copyFileSync(junto, VOZ);
  fs.rmSync(tmp, { recursive: true });
  console.log(`${audios.length} partes juntadas na ordem: ${audios.map(f => path.basename(f)).join(', ')}`);
} else if (audios[0] === path.resolve(P('audio/voz.wav'))) fs.copyFileSync(audios[0], VOZ);
else sh('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-i', audios[0], '-ar', '48000', '-ac', '1', VOZ]);
const total = dur(VOZ);
/* correções feitas à mão no alinhamento que existe */
const AL = P('audio/alinhamento.json'), feitas = (voz.correcoes(av[0]) || []).filter(c => modo === 'narrado' || !opt('--fala') || c.fala === opt('--fala')), guardaAntes = nome => {
  fs.mkdirSync(P('audio/antes'), { recursive: true });
  let i = 1;
  while (fs.existsSync(P(`audio/antes/${nome}-${i}.json`))) i++;
  fs.copyFileSync(AL, P(`audio/antes/${nome}-${i}.json`));
  return `audio/antes/${nome}-${i}.json`;
};
let reaplicar = [];
if (feitas.length) {
  const mesmo = modo === 'narrado' && fs.existsSync(P('audio/voz.wav')) && !Buffer.compare(fs.readFileSync(P('audio/voz.wav')), fs.readFileSync(VOZ)) && feitas.every(c => esperado[c.i] === c.texto);
  if (av.includes('--descartar-correcoes')) console.log(`${feitas.length} tempo(s) corrigido(s) à mão ficaram de fora. Guardei em ${guardaAntes('alinhamento-corrigido')}`);
  else if (mesmo) reaplicar = feitas;
  else {
    fs.rmSync(path.dirname(VOZ), { recursive: true, force: true });
    morre(`há ${feitas.length} tempo(s) corrigido(s) à mão em audio/alinhamento.json (${feitas.slice(0, 6).map(c => `"${c.texto}" em ${c.start.toFixed(2)} s`).join(', ')}), e o ${modo === 'narrado' ? 'áudio ou o texto mudou: eles não servem mais do jeito que estão' : 'alinhamento novo os apagaria'}. Nada foi alterado. Para medir tudo de novo sem eles, repita com --descartar-correcoes (guardo uma cópia em audio/antes/)`, 2);
  }
} else if (voz.correcoes(av[0]) === null) console.log(`Este alinhamento é de antes da conferência de correções à mão. Guardei uma cópia em ${guardaAntes('alinhamento-anterior')}`);
let ouvido;
const transcrever = obrigatorio => {
  const r = ouvir(VOZ, { idioma, modelo: opt('--modelo', 'small') });
  if (r.palavras) return r.palavras;
  if (obrigatorio) morre(r.falta);
  return null;
};
if (opt('--palavras')) {
  let desloca = 0;
  const ler = arq => voz.lerTempos(JSON.parse(fs.readFileSync(arq, 'utf8')));
  ouvido = varios('--palavras').flatMap((arq, i) => {
    const w = ler(arq).map(p => ({ ...p, start: p.start + desloca, end: p.end + desloca }));
    desloca += duracoes[i] + PAUSA;
    return w;
  });
} else ouvido = transcrever(true);
const ouvidas = ouvido.length;
// "135" vira "cento e trinta e cinco" quando é isso que o roteiro diz
if (idioma.slice(0, 2).toLowerCase() === 'pt') ouvido = abrirNumeros(ouvido, esperado, normalizar);
const n = esperado.length;
let { tempo, div } = comparar(esperado, ouvido),
  fonte = opt('--palavras') ? 'tempos fornecidos' : 'whisper.cpp local, sem ver o roteiro';
/* tempos prontos dizem quando, não provam o que foi dito: a transcrição confere, se estiver instalada */
if (opt('--palavras')) {
  const w = transcrever(false);
  if (w) {
    div = comparar(esperado, idioma.slice(0, 2).toLowerCase() === 'pt' ? abrirNumeros(w, esperado, normalizar) : w).div;
    fonte = 'tempos fornecidos, texto conferido por whisper.cpp local sem ver o roteiro';
  }
}
for (let i = 0; i < n; i++)
  if (!tempo[i]) {
    let j = i;
    while (j < n && !tempo[j]) j++;
    const a = i ? tempo[i - 1][1] : 0,
      b = j < n ? tempo[j][0] : total,
      d = Math.max(0.02, (b - a) / (j - i));
    for (let q = i; q < j; q++) tempo[q] = [a + d * (q - i), a + d * (q - i + 1)];
  }
for (let i = 0; i < n; i++) {
  if (i && tempo[i][0] < tempo[i - 1][0] + 0.02) tempo[i][0] = tempo[i - 1][0] + 0.02;
  if (tempo[i][1] < tempo[i][0] + 0.04)
    tempo[i][1] = Math.min(i + 1 < n ? Math.max(tempo[i + 1][0], tempo[i][0] + 0.04) : total, tempo[i][0] + 0.12);
}
let words = esperado.map((text, i) => ({
  text,
  type: 'word',
  start: +tempo[i][0].toFixed(3),
  end: +Math.max(tempo[i][0] + 0.02, tempo[i][1]).toFixed(3),
}));
limparPalavras(words);
const energia = voz.envelope(voz.lerVoz(VOZ));
if (!av.includes('--sem-afinar')) words = voz.aparar(opt('--palavras') ? words : voz.afinar(words, energia), energia);
const medidos = voz.automatico({ words });
if (reaplicar.length) {
  for (const c of reaplicar) Object.assign(words[c.i], { start: c.start, end: c.end });
  limparPalavras(words);
  console.log(`${reaplicar.length} tempo(s) corrigido(s) à mão, mantidos: ${reaplicar.slice(0, 8).map(c => `"${c.texto}"`).join(', ')}${reaplicar.length > 8 ? '...' : ''}`);
}
/* palavra no silêncio ou com duração impossível: a legenda e o corte cairiam fora da fala */
const suspeitas = voz.palavrasSuspeitas(words, energia);
const graves = div.filter(d => d.grave),
  fala = words.at(-1).end - words[0].start,
  fid = {
    versao: 2,
    fonte,
    palavras: n,
    ouvidas,
    divergencias: div,
    suspeitas,
    revisar: graves.length > 0,
    aceito: opt('--aceitar'),
    aviso: 'Comparação automática. Ninguém ouviu o áudio.',
  };
if (modo === 'narrado') {
  if (audios[0] !== path.resolve(P('audio/voz.wav'))) fs.copyFileSync(VOZ, P('audio/voz.wav'));
  fs.writeFileSync(P('audio/alinhamento.json'), JSON.stringify({ words, spoken_duration_secs: words.at(-1).end }, null, 1));
  fid.automatico = medidos;
} else {
  /* corta o áudio no meio do silêncio entre uma fala e outra; os tempos passam a contar do início de cada corte */
  const F = P('audio/alinhamento.json'),
    velho = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F)) : {},
    J = { falas: velho.falas && !velho.teste ? velho.falas : {} };
  let i = 0;
  trechos.forEach(([nome, ps]) => {
    const ws = words.slice(i, i + ps.length),
      antes = words[i - 1],
      seg = words[i + ps.length],
      a = Math.max(0, antes ? (antes.end + ws[0].start) / 2 : ws[0].start - 0.12, ws[0].start - 0.12),
      b = Math.min(total, seg ? (seg.start + ws.at(-1).end) / 2 : total, ws.at(-1).end + 0.35);
    i += ps.length;
    sh('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-i', VOZ, '-ss', a.toFixed(3), '-to', b.toFixed(3), '-ar', '48000', '-ac', '1', P(`audio/fala-${nome}.wav`)]);
    J.falas[nome] = {
      arquivo: `fala-${nome}.wav`,
      words: ws.map(w => ({ ...w, start: +(w.start - a).toFixed(3), end: +(w.end - a).toFixed(3) })),
    };
    console.log(`  fala ${nome}: ${(b - a).toFixed(2)} s`);
  });
  fs.writeFileSync(F, JSON.stringify(J, null, 1));
  fid.automatico = voz.automatico(J);
  // trocar uma fala não apaga a revisão das outras
  const v = fs.existsSync(FID) ? JSON.parse(fs.readFileSync(FID)) : {};
  const partes = { ...(v.partes || {}), [opt('--fala') || 'todas']: { palavras: n, divergencias: div, revisar: fid.revisar } };
  if (!opt('--fala')) for (const k in partes) if (k !== 'todas') delete partes[k];
  fid.partes = partes;
  fid.divergencias = Object.values(partes).flatMap(p => p.divergencias);
  fid.revisar = Object.values(partes).some(p => p.revisar);
}
fs.rmSync(path.dirname(VOZ), { recursive: true, force: true });
fid.sha256 = voz.digital(av[0]); // de qual áudio esta conferência fala
fs.writeFileSync(FID, JSON.stringify(fid, null, 1));
console.log(`${n} palavras alinhadas, ${(n / fala).toFixed(2)} palavras/s, fala até ${words.at(-1).end.toFixed(2)} s`);
for (const d of div)
  console.log(
    `  ${d.grave ? 'REVISAR' : 'ok     '} ${d.em === null ? '' : d.em.toFixed(2) + ' s '}"${d.esperado}" → "${d.ouvido}" (${d.tipo})`,
  );
for (const q of suspeitas) console.log(`  TEMPO   ${q.em.toFixed(2)} s "${q.palavra}": ${q.motivo}`);
if (!div.length) console.log('  Transcrição idêntica ao roteiro.');
if (projeto(av[0]).estilo === 'blocos') {
  const roteiro = fs.readFileSync(P('roteiro.txt'), 'utf8');
  console.log(require('../motor/trama').velocidade(words, voz.lerPausas(roteiro).pausas, require('../motor/ritmo').faixa(av[0])) + `\nAjuste as pausas: ${cmd('ritmo-voz.js', path.resolve(av[0]))}`);
  if (graves.length || suspeitas.length) console.log(`Trechos duvidosos, separados para a pessoa ouvir: ${cmd('duvidas.js', path.resolve(av[0]))}`);
}
const est = voz.estadoDaVoz(av[0]);
console.log('Estado: ' + est.texto);
if ((graves.length || suspeitas.length) && !fid.aceito) {
  proximo('confira os pontos marcados REVISAR e TEMPO: corrija o áudio, ou os tempos em audio/alinhamento.json. Se estiverem certos:', cmd('alinhar.js', path.resolve(av[0]), '--aceitar', 'motivo'));
  process.exitCode = 2;
} else depois();
