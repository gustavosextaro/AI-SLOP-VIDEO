/* Pequenas funções usadas por todos os scripts. Não depende de nenhuma biblioteca instalada. */
const path = require('path'),
  fs = require('fs'),
  { spawnSync } = require('child_process');
const { RAIZ, PESSOAL, MEUS, LIB, acharFormato } = require('../motor/formatos');
const av = process.argv.slice(2),
  has = k => av.includes(k),
  opt = (k, d) => {
    const i = av.indexOf(k);
    return i < 0 || av[i + 1] === undefined || av[i + 1].startsWith('--') ? d : av[i + 1];
  };
const morre = (m, c = 1) => {
  console.error('ERRO: ' + m);
  process.exit(c);
};
/* erro inesperado vira uma linha; com DEBUG=1 aparece a pilha completa */
const falhou = e => morre(process.env.DEBUG ? e.stack : e.message);
process.on('uncaughtException', falhou);
/* comando pronto para copiar: caminho completo, com aspas quando precisa */
const aspas = s => (/^[\w./:=@%+-]+$/.test(s) ? s : `"${s}"`);
const cmd = (script, ...a) => ['node', path.join(__dirname, script), ...a].map(String).map(aspas).join(' ');
const proximo = (...l) => console.log('\nPróximo passo:\n  ' + l.join('\n  '));
/* os scripts que desenham chamam isto antes de carregar o motor */
function exigeDependencias() {
  try {
    require(LIB);
  } catch {
    morre(`falta instalar a biblioteca de desenho. Rode: ${cmd('preparar.js', '--instalar')}`);
  }
}
const sh = (c, a, o = {}) => {
  const r = spawnSync(c, a, { encoding: 'utf8', maxBuffer: 1 << 28, ...o });
  if (r.error)
    morre(r.error.code === 'ENOENT' ? `não encontrei o programa ${c}. Rode: ${cmd('preparar.js')}` : `não consegui executar ${c} (${r.error.code})`);
  if (r.status) morre(`${c}: ${String(r.stderr).slice(-1200)}`);
  return r;
};
const ajuda = f => {
  console.log(
    fs
      .readFileSync(f, 'utf8')
      .split('*/')[0]
      .replace(/^#!.*\n/, '')
      .replace(/^\/\* ?/, ''),
  );
  process.exit(1);
};
const existe = (c, a = ['--help']) => {
  const r = spawnSync(c, a, { encoding: 'utf8', timeout: 20000 });
  return !r.error && r;
};
const dur = f => +sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).stdout;
/* projeto.json + modo de fala, com mensagem clara quando a pasta está errada */
function projeto(pasta) {
  const f = path.join(pasta, 'projeto.json');
  if (!fs.existsSync(f)) morre(`${path.resolve(pasta)} não é um projeto de vídeo (falta projeto.json). Crie com: ${cmd('novo.js', 'PASTA')}`);
  const p = JSON.parse(fs.readFileSync(f, 'utf8'));
  if (p.motor === 'livre') return { ...p, info: { nome: 'livre', titulo: 'Livre', falas: ['narrado', 'pouca-fala', 'sem-fala'] }, fala: p.fala || 'sem-fala' };
  let info;
  try {
    info = acharFormato(p.formato);
  } catch (e) {
    morre(e.message);
  }
  return { ...p, info, fala: p.fala || info.falas[0] };
}
const MODELOS = process.env.VIDEO_MODELOS || path.join(PESSOAL, 'modelos');
const whisper = () =>
  [
    process.env.WHISPER_CLI,
    'whisper-cli',
    path.join(MODELOS, 'whisper', process.platform === 'win32' ? 'whisper-cli.exe' : 'whisper-cli'),
  ]
    .filter(Boolean)
    .find(c => existe(c));
/* copia arquivo ou pasta sem herdar a proteção de escrita: a pasta da skill pode ser somente leitura */
function copiar(de, para) {
  if (fs.statSync(de).isDirectory()) {
    fs.mkdirSync(para, { recursive: true });
    for (const f of fs.readdirSync(de)) copiar(path.join(de, f), path.join(para, f));
  } else fs.writeFileSync(para, fs.readFileSync(de));
}
module.exports = { RAIZ, PESSOAL, MEUS, LIB, copiar, av, has, opt, morre, falhou, cmd, proximo, exigeDependencias, sh, ajuda, existe, dur, projeto, MODELOS, whisper };
