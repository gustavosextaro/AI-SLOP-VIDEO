#!/usr/bin/env node
/* Olha todos os planos de uma história em blocos e acusa: plano longo, enquadramento repetido, chão vazio, rosto cortado,
   parede, poste ou objeto entre a câmera e o assunto, mão no rosto, peça dentro do corpo,
   legenda em cima de rosto ou texto, brilho estourado, tela escura ou parada, expressão que não muda.
   node vigia.js PASTA              todos os planos (o render final exige esta passada sem erros)
   node vigia.js PASTA --so p3,p7   só alguns, enquanto corrige */
const path = require('path'), { av, opt, ajuda, morre, falhou, cmd, proximo, exigeDependencias } = require('./comum');
if (!av[0] || av[0].startsWith('--')) ajuda(__filename);
exigeDependencias();
(async () => {
  const pasta = path.resolve(av[0]), { montarLivre, ehLivre } = require('../motor/livre/livre'); if (!ehLivre(pasta) || require('./comum').projeto(pasta).estilo !== 'blocos') morre('a vigia é das histórias em blocos');
  const V = await montarLivre(pasta, { escala: 0.34 }), so = opt('--so') && opt('--so').split(',').map(s => s.trim()); let r;
  try { r = await require('../motor/vigia').vigiar(V, { so }); for (const e of V.erros()) console.log('Aviso: ' + e); } finally { await V.fechar(); }
  console.log(`${r.medida.planos} planos, ${r.medida.duracaoMedia} s em média, ${Math.round(r.medida.gente * 100)}% do quadro é gente, ${Math.round(r.medida.chao * 100)}% é chão, ${r.medida.expressoes} expressões, tamanhos: ${Object.entries(r.medida.tamanhos).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  if (!so) for (const a of r.avisos) console.log('aviso: ' + a);
  for (const e of r.proposito) console.log(`de propósito: ${e.plano}, ${e.assunto}`);
  if (r.erros.length) { console.log(`\nREPROVADO, ${r.erros.length}:\n  - ${r.erros.map(e => `${e.plano}, ${e.assunto}: ${e.texto}`).join('\n  - ')}`); process.exitCode = 1; proximo('corrija cena.js ou planos.md e olhe de novo só os que mudou:', cmd('vigia.js', pasta, '--so', [...new Set(r.erros.map(e => e.plano))].filter(p => /^p\d/.test(p)).slice(0, 8).join(',') || 'p1'), 'é de propósito? Uma linha em "## De propósito" de planos.md: "- p12, longo: por quê"'); }
  else if (!so) proximo('todos os planos passaram. Compare com a referência:', cmd('regua.js', pasta)); else proximo('agora todos:', cmd('vigia.js', pasta));
})().catch(falhou);
