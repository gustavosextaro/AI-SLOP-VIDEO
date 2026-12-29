#!/usr/bin/env node
/* Registro de vídeos da pessoa (~/.ai-slop-video/memoria.json). Consulte antes de criar; atualize quando ela opinar.
   node memoria.js                                    preferências e vídeos recentes
   node memoria.js PASTA --correcao "o que ela pediu"  anota a correção; repetida em outro momento, vira preferência
   node memoria.js PASTA --gostou sim|nao
   node memoria.js PASTA --resultado "plataforma, visualizações, retenção, há quanto tempo no ar"   só o que ela contou
   node memoria.js --preferencia "o que vale para todos os vídeos dela"
   node memoria.js --esquecer "trecho da preferência"  ou  node memoria.js PASTA --esquecer */
const path = require('path'),
  { av, has, opt, ajuda, morre, falhou } = require('./comum'),
  M = require('../motor/memoria');
try {
  const pasta = av[0] && !av[0].startsWith('--') ? path.resolve(av[0]) : null,
    texto = k => opt(k) || morre(`faltou o texto depois de ${k}`),
    video = m => m.videos.find(v => v.pasta === pasta) || morre('este vídeo não está no registro (ele entra quando é renderizado)');
  if (has('--help')) ajuda(__filename);
  if (pasta && has('--correcao')) console.log(M.corrigir(pasta, texto('--correcao')) ? 'Anotado. É a segunda vez que ela pede isto: virou preferência e vale para os próximos vídeos.' : 'Anotado.');
  else if (pasta && has('--gostou')) M.mudar(m => (video(m).gostou = /^s/i.test(texto('--gostou')))), console.log('Anotado.');
  else if (pasta && has('--resultado')) M.mudar(m => video(m).resultado.push({ contado_em: new Date().toISOString().slice(0, 10), texto: texto('--resultado') })), console.log('Anotado. Com menos de cinco vídeos parecidos e do mesmo perfil, trate como pista, não como conclusão.');
  else if (has('--preferencia')) M.mudar(m => m.preferencias.push(texto('--preferencia'))), console.log('Anotado.');
  else if (pasta && has('--esquecer')) M.mudar(m => m.videos.splice(m.videos.indexOf(video(m)), 1)), console.log('Tirado do registro. O vídeo continua na pasta dele.');
  else if (has('--esquecer')) {
    const t = texto('--esquecer').toLowerCase();
    M.mudar(m => (m.preferencias = m.preferencias.filter(p => !p.toLowerCase().includes(t))));
    console.log('Preferência tirada.');
  } else console.log(M.resumo() + `\n\nArquivo: ${M.ARQ}`);
} catch (e) {
  falhou(e);
}
