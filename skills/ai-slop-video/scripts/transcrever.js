/* Transcreve um áudio ou vídeo neste computador, com whisper.cpp, sem mostrar o roteiro a ele: serve de conferência independente.
   Usado por alinhar.js (voz isolada) e conferir.js (mistura pronta). Devolve { palavras: [{ text, start, end }] } ou { falta: 'o que instalar' } */
const fs = require('fs'), path = require('path'), os = require('os'), { sh, cmd, dur, MODELOS, whisper } = require('./comum');
function ouvir(arquivo, { idioma = 'pt-BR', modelo = 'small' } = {}) {
  const cli = whisper();
  if (!cli) return { falta: `whisper.cpp não encontrado. Rode: ${cmd('preparar.js', '--voz')}` };
  const m = [modelo, 'small', 'base'].find(x => fs.existsSync(path.join(MODELOS, `ggml-${x}.bin`)));
  if (!m) return { falta: `falta o modelo de transcrição. Rode: ${cmd('preparar.js', '--baixar-modelo', 'small')}` };
  if (m !== modelo) console.log(`Aviso: usando o modelo ${m}`);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'alinhar-')), w16 = path.join(tmp, 'v.wav');
  sh('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-i', arquivo, '-vn', '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', w16]);
  console.log(`Transcrevendo ${dur(w16).toFixed(1)} s (${m})...`);
  const sai = require('../motor/fila').entrar('transcrição');
  sh(cli, ['-m', path.join(MODELOS, `ggml-${m}.bin`), '-f', w16, '-l', idioma.slice(0, 2), '-t', String(Math.max(2, Math.min(4, os.cpus().length - 2))), '-bs', '5', '-dtw', m, '-nfa', '-ml', '1', '-sow', '-oj', '-of', path.join(tmp, 't')]);
  sai();
  const palavras = JSON.parse(fs.readFileSync(path.join(tmp, 't.json'))).transcription.map(s => ({ text: s.text.trim(), start: s.offsets.from / 1000, end: s.offsets.to / 1000 })).filter(s => /[\p{L}\p{N}]/u.test(s.text));
  fs.rmSync(tmp, { recursive: true });
  return { palavras };
}
module.exports = { ouvir };
