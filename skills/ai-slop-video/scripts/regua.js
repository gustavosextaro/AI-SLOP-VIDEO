#!/usr/bin/env node
/* Põe a folha do vídeo ao lado da folha de referência, mede as duas e abre regua.md para a nota de cada critério.
   node regua.js PASTA [--com IMAGEM|VÍDEO]   sem --com, usa a referência da skill */
const path = require('path'), { av, opt, ajuda, falhou, cmd, proximo, exigeDependencias } = require('./comum');
if (!av[0] || av[0].startsWith('--')) ajuda(__filename);
exigeDependencias();
(async () => {
  const pasta = path.resolve(av[0]), r = await require('../motor/regua').comparar(pasta, opt('--com'));
  console.log(r.img); for (const b of r.baixo) console.log(`ABAIXO da referência: ${b.nome}, ${b.novo} contra ${b.ref}`);
  proximo(`abra a imagem em tamanho cheio e preencha ${path.join(pasta, 'regua.md')}. Nota abaixo de 8? Corrija a cena antes de renderizar.`, cmd('etapa.js', pasta));
})().catch(falhou);
