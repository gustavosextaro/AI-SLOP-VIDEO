#!/usr/bin/env node
/* Depois de uma correção só de imagem: põe na prévia nova o áudio EXATO da versão anterior, sem recodificar nada.
   Renderizar de novo recodifica o som, e o arquivo sai diferente mesmo com a mesma voz e a mesma trilha.
   node manter-audio.js PASTA [--de ANTERIOR.mp4]   sem --de, usa a última entrega: saida/NOME.mp4 ou saida/anteriores/ */
const fs = require('fs'), path = require('path'),
  { av, opt, ajuda, morre, falhou, sh, dur, projeto, cmd, proximo } = require('./comum'), entrega = require('../motor/entrega');
if (!av[0]) ajuda(__filename);
try {
  const V = { pasta: path.resolve(av[0]), projeto: projeto(av[0]) };
  if (fs.existsSync(path.join(V.pasta, 'audio/alinhamento.json'))) V.teste = !!JSON.parse(fs.readFileSync(path.join(V.pasta, 'audio/alinhamento.json'))).teste;
  const N = entrega.nomes(V), nova = N.previa, ant = path.join(V.pasta, 'saida/anteriores'),
    velhas = fs.existsSync(ant) ? fs.readdirSync(ant).filter(f => f.startsWith(N.base + '-') && /-\d+\.mp4$/.test(f)).sort((a, b) => +b.match(/(\d+)\.mp4$/)[1] - +a.match(/(\d+)\.mp4$/)[1]).map(f => path.join(ant, f)) : [],
    velha = opt('--de') ? path.resolve(opt('--de')) : [N.final, ...velhas].find(f => fs.existsSync(f));
  if (!fs.existsSync(nova)) morre(`não achei a prévia nova. Renderize antes: ${cmd('video.js', V.pasta)}`);
  if (!velha || !fs.existsSync(velha)) morre('não achei a versão anterior. Diga qual é: --de ARQUIVO.mp4');
  const a = dur(nova), b = dur(velha);
  if (Math.abs(a - b) > 0.05) morre(`as durações são diferentes (${a.toFixed(2)} s agora, ${b.toFixed(2)} s antes): a correção não foi só de imagem, e o áudio antigo sairia do lugar`);
  const marca = (f, s) => sh('ffmpeg', ['-v', 'error', '-nostdin', '-i', f, '-map', `0:${s}`, '-c', 'copy', '-f', 'md5', '-']).stdout.trim(), tmp = nova.replace(/\.mp4$/, '.juntando.mp4');
  sh('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-i', nova, '-i', velha, '-map', '0:v:0', '-map', '1:a:0', '-c', 'copy', '-movflags', '+faststart', tmp]);
  if (marca(tmp, 'v:0') !== marca(nova, 'v:0') || marca(tmp, 'a:0') !== marca(velha, 'a:0')) { fs.rmSync(tmp); morre('a cópia não saiu idêntica; a prévia ficou como estava'); }
  const antes = entrega.estado(V);
  fs.renameSync(tmp, nova);
  entrega.marcarPrevia(V, nova, antes.estado === 'rascunho', antes.planos ? { planos: antes.planos } : {});
  console.log(`Imagem da prévia nova + áudio de ${path.basename(velha)}, bit a bit iguais aos originais.\n${nova}`);
  proximo('confira:', cmd('conferir.js', V.pasta));
} catch (e) {
  falhou(e);
}
