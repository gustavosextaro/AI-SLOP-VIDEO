#!/usr/bin/env node
/* Cópia leve do vídeo, para mandar por mensagem e ver no celular: 720x1280, com teto de tamanho.
   node celular.js PASTA|VIDEO.mp4 [--mb 30] [--saida arquivo.mp4]
     --mb   tamanho máximo, em megabytes (padrão 30). Vídeo com muito grão pesa: a cópia tira o excesso antes de comprimir
   Não substitui o arquivo de publicar, que continua em 1080x1920. */
const fs = require('fs'), path = require('path'), os = require('os'),
  { av, opt, ajuda, morre, falhou, sh, dur, projeto, exigeDependencias } = require('./comum');
if (!av[0]) ajuda(__filename);
try {
  let de = av[0];
  if (!fs.existsSync(de)) morre('não achei ' + de);
  if (fs.statSync(de).isDirectory()) {
    exigeDependencias();
    const V = { pasta: path.resolve(de), projeto: projeto(de) }, al = path.join(de, 'audio/alinhamento.json');
    V.teste = fs.existsSync(al) && !!JSON.parse(fs.readFileSync(al)).teste;
    const N = require('../motor/entrega').nomes(V);
    de = [N.final, N.previa].find(f => fs.existsSync(f));
    if (!de) morre('este projeto ainda não tem vídeo em saida/');
  }
  const mb = +opt('--mb', 30), para = path.resolve(opt('--saida', de.replace(/\.mp4$/i, '') + '-celular.mp4')), d = dur(de), AUD = 112;
  if (!(mb >= 1)) morre('--mb precisa ser 1 ou mais');
  if (para === path.resolve(de)) morre('a saída não pode ser o próprio vídeo');
  // teto de tamanho vira teto de taxa, com folga para o invólucro; duas passadas só quando o teto manda
  const teto = Math.min(3200, Math.floor((mb * 8e3 * 0.965) / d - AUD));
  if (teto < 250) morre(`${d.toFixed(0)} s não cabem em ${mb} MB com imagem que preste. Use --mb ${Math.ceil(((250 + AUD) * d) / 7700)} ou mais`);
  const comum = ['-vf', 'scale=720:1280:flags=area,hqdn3d=1.2:1:3:3,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.0', '-preset', 'medium', '-threads', String(Math.max(2, Math.floor(os.cpus().length / 2))), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'],
    som = ['-c:a', 'aac', '-b:a', AUD + 'k', '-ac', '2', '-movflags', '+faststart'], MB = () => fs.statSync(para).size / 1e6;
  sh('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-i', de, ...comum, '-crf', '24', '-maxrate', teto + 'k', '-bufsize', teto * 2 + 'k', ...som, para]);
  if (MB() > mb) {
    const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'celular-')), 'p'), alvo = ['-b:v', Math.floor(teto * 0.95) + 'k', '-passlogfile', tmp];
    sh('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-i', de, ...comum, ...alvo, '-pass', '1', '-an', '-f', 'null', '-']);
    sh('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-i', de, ...comum, ...alvo, '-pass', '2', ...som, para]);
    fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
  }
  if (Math.abs(dur(para) - d) > 0.1) morre('a cópia saiu com duração diferente');
  console.log(`${para}\n720x1280, ${MB().toFixed(1)} MB (o original tem ${(fs.statSync(de).size / 1e6).toFixed(1)} MB)`);
  if (MB() > mb) morre(`ainda passou de ${mb} MB`);
} catch (e) {
  falhou(e);
}
