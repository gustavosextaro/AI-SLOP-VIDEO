/* Valores padrão num lugar só. novo.js copia para PASTA/padroes.json e o render usa os do projeto:
   uma versão nova da skill não muda um vídeo já feito. */
const fs = require('fs'),
  path = require('path'),
  crypto = require('crypto'),
  { spawnSync } = require('child_process'),
  { PESSOAL, RAIZ } = require('./formatos');
const BASE = JSON.parse(fs.readFileSync(path.join(__dirname, 'padroes.json'), 'utf8'));
const junta = (a, b) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b || {})])].map(k => [k, a[k] && typeof a[k] === 'object' ? junta(a[k], b && b[k]) : b && b[k] !== undefined ? b[k] : a[k]]));
function ler(pasta) {
  const f = path.join(pasta, 'padroes.json');
  if (!fs.existsSync(f)) return BASE;
  try {
    return junta(BASE, JSON.parse(fs.readFileSync(f, 'utf8')));
  } catch (e) {
    throw Error(`padroes.json está com erro de escrita: ${e.message}`);
  }
}
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
/* tudo que muda a imagem ou o som: código, tempos, voz, fotos. Papelada e saída ficam de fora */
function fonte(pasta) {
  const L = [];
  const anda = d => {
    for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const f = path.join(d, e.name), r = path.relative(pasta, f).split(path.sep).join('/');
      if (e.name.startsWith('.') || e.name === 'node_modules') continue;
      if (e.isDirectory()) {
        if (!/^(saida|critica|estilo|roteiro)$/.test(r)) anda(f);
      } else if (!/\.md$/.test(r) && !/^(etapas\.json|audio\/(origem|fidelidade)\.json)$/.test(r)) L.push(r + ':' + sha(fs.readFileSync(f)));
    }
  };
  anda(pasta);
  return sha(L.join('\n'));
}
const json = f => {
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch {
    return null;
  }
};
/* o que foi usado neste render, para refazer igual ou entender por que mudou */
function usado(pasta, { navegador, gpu, quadros } = {}) {
  const lib = n => (json(path.join(PESSOAL, 'node_modules', n, 'package.json')) || {}).version,
    ff = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' }).stdout || '';
  return {
    skill: (json(path.join(RAIZ, 'package.json')) || {}).version, node: process.version, navegador, gpu, ffmpeg: ff.split(' ')[2],
    bibliotecas: Object.fromEntries(['three', '@napi-rs/canvas', "cannon-es", "opentype.js"].map(n => [n, lib(n)]).filter(x => x[1])),
    padroes: ler(pasta), voz: json(path.join(pasta, 'audio/origem.json')), fonte: fonte(pasta), quadros,
  };
}
module.exports = { BASE, ler, fonte, usado, sha };
