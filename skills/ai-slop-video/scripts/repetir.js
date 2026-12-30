#!/usr/bin/env node
/* Prova que o projeto gera sempre os mesmos quadros: tira cada um duas vezes, em ordem trocada e em outra página do navegador.
   node repetir.js PASTA ["cenas:0.3/0.8"]   quais quadros (como em olhar.js). Padrão: um por cena, e a capa
   Código 1 = algum quadro mudou de um jeito que dá para ver: há estado guardado entre quadros, relógio ou sorteio solto. */
const { av, ajuda, morre, falhou, exigeDependencias } = require('./comum');
if (!av[0]) ajuda(__filename);
exigeDependencias();
const { ehLivre, montarLivre } = require('../motor/livre/livre'), { instantes } = require('../motor/livre/instantes'), { repetir } = require('../motor/livre/repeticao');
if (!ehLivre(av[0])) morre('repetir.js é do motor livre');
(async () => {
  const V = await montarLivre(av[0], { escala: 0.5, paginas: 2 });
  try {
    const r = await repetir(V, await instantes(V, av[1] || 'cenas:0.63,capa')), ruins = r.filter(q => q.visivel), quase = r.filter(q => !q.igual && !q.visivel);
    for (const q of [...ruins, ...quase]) console.log(`  ${q.visivel ? 'MUDOU ' : 'quase '} ${q.t.toFixed(2)} s (${q.nome}): ${(q.parte * 100).toFixed(3)}% dos pontos`);
    console.log(`${r.length} quadros feitos duas vezes, fora de ordem: ${r.length - ruins.length - quase.length} idênticos, ${quase.length} com diferença que não se vê, ${ruins.length} diferentes.`);
    if (ruins.length) { console.log('No motor livre tudo sai de c.t: troque valor acumulado (x += ...) por conta com c.t, e sorteio por palco.acaso(semente).'); process.exitCode = 1; }
  } finally {
    await V.fechar();
  }
})().catch(falhou);
