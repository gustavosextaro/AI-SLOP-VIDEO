/* PARTES: o render de um vídeo de blocos sai em pedaços de poucos segundos. Cada pedaço pronto fica guardado com a impressão digital
   do que aparece nele: caiu a luz, retoma; mudou um plano, refaz só os pedaços daquele plano. O navegador é fechado e reaberto a cada
   grupo, porque a memória dele só cresce. */
const fs = require('fs'), path = require('path'), { spawn } = require('child_process'), { once } = require('events'), { sha } = require('../padroes'), fila = require('../fila');
const QUADROS = 150, GRUPO = 3; // 5 s por pedaço, navegador novo a cada 15 s de vídeo
const tudo = d => fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)).flatMap(e => (e.isDirectory() ? tudo(path.join(d, e.name)) : [path.join(d, e.name)]));
/* desenho de cada plano, com as funções que ele usa, separado do que vale para todos */
function marcas(V, extra) {
  const { resto, planos } = require('./fatias').fatias(V);
  const outros = fs.readdirSync(V.pasta).filter(f => /\.(js|mjs|json)$/.test(f) && !['cena.js', 'etapas.json', 'trilha.json'].includes(f)).sort().map(f => f + sha(fs.readFileSync(path.join(V.pasta, f)))), midia = ['media', 'img', 'imagens'].map(d => path.join(V.pasta, d)).filter(fs.existsSync).flatMap(tudo).map(f => f + fs.statSync(f).size + fs.statSync(f).mtimeMs), motor = tudo(__dirname).filter(f => !/(partes|fatias|render|livre|audio|amostras|trilha|servidor)\.js$/.test(f)).map(f => fs.readFileSync(f));
  const geral = sha([resto, ...outros, ...midia, ...motor.map(sha), JSON.stringify(V.elencoFixo || ''), JSON.stringify(extra)].join('\n'));
  return (a, b) => sha([geral, a, b, ...V.planosBlocos.filter(p => p.a < b && p.b > a).map(p => [p.id, p.a, p.b, planos[p.id] || ''].join('|')), JSON.stringify(V.cues.filter(c => c.start < b && c.end > a)), JSON.stringify(V.words.filter(w => w.start < b + 0.1 && w.end > a - 0.1))].join('\n')).slice(0, 20);
}
async function umaParte(V, arq, f0, f1, { rapido, E }) {
  const tmp = arq.replace(/\.mp4$/, '.fazendo.mp4'), ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '30', '-i', 'pipe:0', '-vf', `scale=${rapido ? '540:960' : '1080:1920'}:flags=lanczos:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p`, '-r', '30', '-c:v', 'libx264', '-preset', rapido ? 'veryfast' : E.preset, '-crf', String(E.crf), '-aq-mode', '3', '-maxrate', E.maxrate, '-bufsize', E.bufsize, '-threads', '2', '-g', '60', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-video_track_timescale', '15360', tmp], { stdio: ['pipe', 'inherit', 'inherit'] }), fim = once(ff, 'close');
  let erro = null; ff.on('error', e => (erro = e)); ff.stdin.on('error', () => (erro = erro || Error('o ffmpeg parou antes da hora')));
  try { for (let f = f0; f < f1 && !erro; f++) if (!ff.stdin.write(await V.paginas[0].quadro(f / 30))) await Promise.race([once(ff.stdin, 'drain'), fim]); } catch (e) { erro = e; ff.kill('SIGKILL'); }
  ff.stdin.end(); const [cod] = await fim; if (erro || cod) { fs.rmSync(tmp, { force: true }); throw erro || Error(`ffmpeg saiu com código ${cod}`); } fs.renameSync(tmp, arq);
}
/* V: projeto já montado (é fechado aqui). montar: () => outro V. Devolve o arquivo mudo inteiro */
async function emPartes(V, { montar, rapido, E, saida }) {
  const dir = path.join(V.pasta, 'saida', rapido ? 'partes-rascunho' : 'partes'), N = Math.round(V.D * 30), marca = marcas(V, { rapido, ...E, fotos: V.fotos }), L = []; fs.mkdirSync(dir, { recursive: true });
  for (let f = 0; f < N; f += QUADROS) { const b = Math.min(N, f + QUADROS); L.push({ f0: f, f1: b, arq: path.join(dir, `${String(L.length + 1).padStart(3, '0')}-${marca(f / 30, b / 30)}.mp4`) }); }
  for (const f of fs.readdirSync(dir)) if (/\.mp4$/.test(f) && !L.some(p => path.basename(p.arq) === f)) fs.rmSync(path.join(dir, f)); // pedaços de versões que não existem mais
  const falta = L.filter(p => !fs.existsSync(p.arq)), t0 = Date.now(); let W = V, feitas = 0;
  console.log(`Render em ${L.length} pedaço(s) de ${QUADROS / 30} s: ${L.length - falta.length} já pronto(s), ${falta.length} por fazer. Pode interromper: ele retoma de onde parou.`);
  const fila0 = fila.entrar('render em partes'); // segura a vez enquanto troca de navegador
  try {
    for (const [i, p] of falta.entries()) {
      if (i && i % GRUPO === 0) { await W.fechar(); W = null; fila.esperarMemoria(); W = await montar(); }
      for (let vez = 1; ; vez++) try { await umaParte(W, p.arq, p.f0, p.f1, { rapido, E }); break; } catch (e) { if (vez > 2) throw Error(`o pedaço de ${(p.f0 / 30).toFixed(0)} s falhou 3 vezes: ${e.message}. Os prontos ficaram guardados`); console.log(`Aviso: ${e.message.split('\n')[0]}. Abrindo o navegador de novo para o mesmo pedaço.`); await W.fechar().catch(() => {}); fila.esperarMemoria(); W = await montar(); }
      feitas++; const s = (Date.now() - t0) / 1000 / feitas; console.log(`  ${feitas}/${falta.length} (${Math.round((p.f1 / 30) * 10) / 10} s de vídeo), faltam cerca de ${Math.ceil(((falta.length - feitas) * s) / 60)} min`);
    }
    if (W) await W.fechar();
    const lista = path.join(dir, 'lista.txt'); fs.writeFileSync(lista, L.map(p => `file '${path.basename(p.arq)}'`).join('\n') + '\n');
    require('../../scripts/comum').sh('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-f', 'concat', '-safe', '0', '-i', lista, '-c', 'copy', saida]);
  } finally { if (W) await W.fechar().catch(() => {}); fila0(); }
  return saida;
}
module.exports = { emPartes, marcas, QUADROS, GRUPO };
