#!/usr/bin/env node
/* A trilha por clima de uma história em blocos.
   node musica.js PASTA --criar           cria trilha.json: trechos, silêncios e a volta do tema, para ajustar
   node musica.js PASTA                   confere, e diz que peças gerar e quanto som isso é. Nada é gasto aqui
   node musica.js PASTA --por-minuto 900  calcula o gasto, com o preço que o serviço mostra HOJE para a conta da pessoa
   Sem peça nenhuma em musica/, o motor compõe tudo de graça. Para ouvir: trilha.js PASTA */
const fs = require('fs'), path = require('path'), { av, has, opt, ajuda, falhou, cmd, proximo } = require('./comum');
if (!av[0] || av[0].startsWith('--')) ajuda(__filename);
try {
  const pasta = path.resolve(av[0]), T = require('../motor/trilha'), f = path.join(pasta, 'trilha.json'), g = require('../motor/genero').daPasta(pasta), P = require('../motor/blocos').planosComTempo(pasta);
  if (has('--criar')) { if (fs.existsSync(f)) throw Error(`${f} já existe: edite o que está lá`); fs.writeFileSync(f, JSON.stringify(T.modelo(P, g), null, 2) + '\n'); console.log(`Criado: ${f}\nClimas: ${T.CLIMAS.join(', ')}${g === 'terror' ? `\nFeitos para terror: ${T.DO_TERROR.join(', ')}` : ''}\nEfeitos: "efeitos": [{ "em": "p7:40%", "som": "impacto" }]. Sons: ${T.EFEITOS.join(' ')}`); }
  const t = T.ler(pasta); if (!t) throw Error(`falta trilha.json. Crie: ${cmd('musica.js', pasta, '--criar')}`); const r = T.conferir(t, P, pasta); if (r.problemas.length) throw Error(r.problemas.join('\n  - '));
  console.log('\nTrechos:'); for (const x of t.trechos) { const a = P.find(p => p.id === x.de).a, b = P.find(p => p.id === x.ate).b; console.log(`  ${a.toFixed(1).padStart(6)} a ${b.toFixed(1)} s  ${x.clima.padEnd(11)} ${x.peca}${x.volta ? '  (volta)' : ''}`); } for (const s of t.silencios || []) console.log(`  silêncio de ${s.de} a ${s.ate}`);
  const falta = r.pecas.filter(p => !p.arquivo), seg = falta.reduce((s, p) => s + p.segundos, 0), preco = +opt('--por-minuto', 0); console.log('\nPeças:'); for (const p of r.pecas) console.log(`  ${p.peca.padEnd(12)} ${String(p.segundos).padStart(3)} s  ${p.arquivo ? 'musica/' + p.arquivo : 'sem arquivo: o motor compõe'}\n      pedido: instrumental, no vocals, ${p.pedido}`);
  if (falta.length) { console.log(`\nPara gerar as ${falta.length} que faltam num serviço de música: ${seg} s de som${preco ? `, cerca de ${Math.ceil((seg / 60) * preco)} créditos a ${preco} por minuto` : '. Veja o preço por minuto na conta da pessoa e rode com --por-minuto'}. PERGUNTE antes de gerar; gere cada uma uma vez só e salve como musica/NOME.mp3.`); proximo('de graça, com o som do próprio motor:', cmd('trilha.js', pasta)); } else proximo('ouça e veja os níveis:', cmd('trilha.js', pasta));
} catch (e) { falhou(e); }
