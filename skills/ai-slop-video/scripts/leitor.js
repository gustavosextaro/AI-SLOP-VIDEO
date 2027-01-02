#!/usr/bin/env node
/* Prepara o teste do leitor de fora: o texto até antes da virada, as perguntas, e a outra metade para depois.
   node leitor.js PASTA */
const path = require('path'), fs = require('fs'), { av, ajuda, falhou, proximo, cmd } = require('./comum');
if (!av[0] || av[0].startsWith('--')) ajuda(__filename);
try {
  const E = require('../motor/etapas'), M = require('../motor/trama'), pasta = path.resolve(av[0]), c = E.contexto(pasta);
  if (!fs.existsSync(c.F('mapa.md'))) throw Error('o leitor de fora é das histórias em blocos, que têm mapa.md');
  const ruim = E.medidas(c).filter(r => r[0] === false); if (ruim.length) throw Error(`o texto ainda reprova na conta. Não gaste um leitor com ele:\n  - ${ruim.map(r => `${r[1]}: ${r[2]}`).join('\n  - ')}`);
  const r = M.preparar(pasta, c.texto, E.idTexto(c));
  console.log(`Parte 1: ${path.join(r.d, 'parte-1.md')}  (${r.antes} frases, até antes da virada)\nParte 2: ${path.join(r.d, 'parte-2.md')}  (${r.depois} frases; só depois da aposta)\nEm ${r.arq}, acrescente uma linha com o texto \`${r.id}\`.`);
  proximo('entregue a parte 1 a quem nunca viu a história, anote a aposta, depois a parte 2. Então:', cmd('roteiro.js', pasta));
} catch (e) { falhou(e); }
