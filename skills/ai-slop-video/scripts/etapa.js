#!/usr/bin/env node
/* Em que etapa o projeto está, o que falta e o próximo passo. Rode sempre que tiver dúvida.
   node etapa.js PASTA                        mostra as etapas
   node etapa.js PASTA --planos               cria planos.md, já com uma linha por frase do roteiro
   node etapa.js PASTA --revi ETAPA "motivo"  algo mudou antes, você conferiu, e a etapa continua valendo */
const fs = require('fs'),
  path = require('path'),
  { av, has, ajuda, morre, falhou, projeto, cmd, proximo } = require('./comum');
if (!av[0] || av[0].startsWith('--')) ajuda(__filename);
try {
  const E = require('../motor/etapas'), pasta = path.resolve(av[0]);
  projeto(pasta);
  if (!E.usa(pasta)) morre(`este projeto foi feito antes das etapas e continua funcionando sem elas. Render: ${cmd('video.js', pasta)}`);
  if (has('--revi')) {
    const i = av.indexOf('--revi');
    E.revi(pasta, av[i + 1], av[i + 2]);
  }
  if (has('--planos')) {
    E.exigir(pasta, 'planos');
    const P = require('../motor/planos'), f = path.join(pasta, P.ARQ), c = E.contexto(pasta);
    if (fs.existsSync(f) && !has('--refazer')) morre(`${f} já existe. Para começar de novo (o atual vira planos-anterior.md): ${cmd('etapa.js', pasta, '--planos', '--refazer')}`);
    if (fs.existsSync(f)) fs.renameSync(f, path.join(pasta, 'planos-anterior.md'));
    fs.writeFileSync(f, c.blocos ? P.modeloBlocos(c.bruto) : P.modelo(c.textos));
    console.log(`Criado: ${f}\n`);
  }
  const R = E.avaliar(pasta), S = { feita: 'feita', fora: 'não se aplica', falta: 'AGORA', rever: 'REVER', espera: 'espera' };
  for (const [i, e] of R.entries()) console.log(`${String(i + 1).padStart(2)}. ${S[e.situacao].padEnd(14)} ${e.nome.padEnd(22)} ${e.situacao === 'fora' ? `(${e.porque[0]})` : e.arq}`);
  const e = E.pendente(R);
  if (!e) {
    const q = require('../motor/entrega').situacao(pasta), c = E.contexto(pasta);
    console.log(`\n${q.pronto ? 'Todas as etapas cumpridas.' : 'As etapas de imagem estão cumpridas.'} ${q.texto}`);
    if (q.pronto) proximo('entregue o MP4, a capa e a legenda que estão em:', path.join(pasta, 'saida'));
    else if (c.teste) proximo('com a voz final (referencias/narracao.md), as etapas a partir da voz se refazem:', cmd('alinhar.js', pasta, '--audio', 'ARQUIVO'));
    else proximo('uma pessoa precisa ouvir e aprovar a voz:', cmd('ouvir-voz.js', pasta));
  } else {
    console.log(`\nFalta em "${e.nome}":\n  - ${e.porque.slice(0, 15).join('\n  - ')}`);
    proximo(...E.comoSeguir(e));
  }
} catch (e) {
  falhou(e);
}
