/* A espinha do texto: historia.md (ficção) ou explicacao.md (vídeo que explica algo real).
   roteiro.js confere antes de qualquer imagem ou voz. A ordem dos campos é a ordem de trabalho. */
const fs = require('fs'),
  path = require('path'),
  { pal, chave, onde, partes, tabela } = require('./texto'),
  pecas = require('./pecas'),
  mapa = require('./trama');
const HISTORIA = [
  // título, mínimo de letras, dica
  ['Regra', 15, 'A premissa escolhida, em até 15 palavras. Dá para desenhar num quadro só?'],
  ['Defeito', 40, 'O defeito de quem protagoniza, que a regra castiga. É esse mesmo defeito que vai resolver a história.'],
  ['Virada', 60, 'Decida antes do começo. Como a própria regra resolve o problema. Sem sorte, sonho, poder novo nem alguém que chega e salva.'],
  ['Última frase', 8, 'Escreva antes do meio. Retoma a regra ou a primeira frase com outra pessoa ou outro sentido.'],
  [pecas.CAMPO, 40, pecas.dica],
  ['Pista', 60, 'O objeto, frase, mania ou lugar que torna a virada e o final possíveis.'],
  ['Palavras da pista', 3, 'As palavras exatas do roteiro, separadas por vírgula. O script confere que surgem na primeira metade e voltam no fim.'],
  ['Disfarce da pista', 40, 'Que OUTRA função ela tem quando aparece: piada, carinho, cenário.'],
  ['Sem a pista', 40, 'Tire a pista e conte o final. Ele precisa parar de funcionar. Se ainda funciona, a pista é enfeite: refaça.'],
  ['Primeira frase', 15, 'Lugar e regra, já acontecendo. Sem apresentação.'],
  ['Protagonista', 50, 'Quem é, que lugar tem nesse mundo e o defeito em números ou coisas concretas.'],
  ['O que aperta', 40, 'O que piora a cada cena e não deixa esperar, e o que se perde se nada mudar. Tem de dar para ver aumentando ou diminuindo na tela.'],
  ['Certeza errada', 30, 'O que todos, ou só quem protagoniza, dão por certo e a virada desmente. Não precisa haver vilão nem autoridade.'],
  ['Exemplos', 80, 'Três consequências da regra, uma por linha, com objetos. Cada uma piora a anterior; a última é absurda.'],
  ['Tentativas que falham', 50, 'As saídas óbvias, curtas, e por que a regra não deixa.'],
  ['Escolha', 40, 'O que o protagonista decide, e quanto custa, antes da solução.'],
  ['Frase que volta', 15, 'A mesma frase com outro sentido na última vez: "primeira forma" -> "última forma". Pode ser idêntica.'],
  ['Silêncios', 20, 'Onde a voz e a trilha param, e o que se vê nessa hora.'],
  ['Elenco', 80, 'Ficha de cada um, igual em todas as cenas: silhueta, cor só dele, cabelo ou chapéu, rosto, jeito de andar.'],
];
const EXPLICACAO = [
  ['Pergunta', 15, 'A dúvida que prende, como uma pessoa curiosa faria.'],
  ['Resposta em uma frase', 20, 'Se não cabe em uma frase, ainda não foi entendida.'],
  ['Gancho', 20, 'A primeira frase: algo concreto que contradiz o que se espera.'],
  ['Virada', 50, 'O detalhe verdadeiro que muda o que a pessoa achava que tinha entendido.'],
  ['Escalada', 100, 'De 3 a 7 degraus, um por linha. Cada um só faz sentido por causa do anterior.'],
  ['Fecho', 20, 'A última frase. Conversa com o gancho e deixa a pessoa vendo o mundo diferente.'],
  ['O que se vê', 40, 'O objeto ou lugar concreto que carrega a explicação do começo ao fim, e muda junto com ela.'],
  ['O que fica de fora', 20, 'O que é verdade mas não cabe, e a ressalva que não pode sumir.'],
];
/* trecho, começo esperado em %. A duração é de quem pede; a proporção é do método */
const BATIDAS = {
  historia: [['regra já acontecendo', 0], ['exemplos que pioram', 4], ['protagonista e defeito', 14], ['pista, problema maior, o que aperta', 22], ['tentativas que falham', 34], ['ideia, em lugar que contrasta', 42], ['dá errado, parece perdido', 58], ['virada pela regra', 68], ['frase que volta mudada', 82], ['vida nova e segundo golpe', 91]],
  explicativo: [['gancho', 0], ['pergunta', 6], ['escalada', 14], ['virada', 62], ['fecho', 88]],
  blocos: mapa.BATIDAS,
  terror: mapa.TERROR.BATIDAS,
};
const FOLGA = 10;
const TIPOS = { historia: { arq: 'historia.md', campos: HISTORIA, titulo: 'História' }, explicativo: { arq: 'explicacao.md', campos: EXPLICACAO, titulo: 'Explicação' }, blocos: { arq: 'mapa.md', campos: mapa.CAMPOS, titulo: 'Mapa' }, terror: { arq: 'mapa.md', campos: mapa.TERROR.CAMPOS, titulo: 'Mapa de terror' } };
const modelo = (tipo = 'historia') => `# ${TIPOS[tipo].titulo}

Preencha nesta ordem: o fim vem antes do meio, e o texto corrido vem depois de tudo isto. Como pensar cada parte: referencias/${tipo === 'historia' ? 'historia' : /^(blocos|terror)$/.test(tipo) ? 'blocos-historia' : 'roteiro'}.md.

${TIPOS[tipo].campos.map(([t, , d]) => `## ${t}\n<!-- ${d} -->\n${t === pecas.CAMPO ? pecas.modelo() : ''}`).join('\n')}
## Batidas
<!-- Depois de escrever roteiro.txt: copie as primeiras palavras de cada batida. O script mede a posição de cada uma.
     Passou de ${FOLGA} pontos do lugar? Acerte o texto ou diga por que esta ${tipo === 'explicativo' ? 'explicação' : 'história'} pede assim. -->
| Batida | Começa em | Primeiras palavras no roteiro | Por que fora do lugar |
|---|---|---|---|
${BATIDAS[tipo].map(([n, q]) => `| ${n} | ${q}% | | |`).join('\n')}
`;
/* mapa.md serve à comédia e ao terror: quem decide é o gênero do projeto */
const tipoDe = pasta => { const t = Object.keys(TIPOS).find(t => fs.existsSync(path.join(pasta, TIPOS[t].arq))); return t === 'blocos' && require('./genero').daPasta(pasta) === 'terror' ? 'terror' : t; };
const ler = (pasta, tipo = tipoDe(pasta)) => (tipo && fs.existsSync(path.join(pasta, TIPOS[tipo].arq)) ? partes(fs.readFileSync(path.join(pasta, TIPOS[tipo].arq), 'utf8')) : {});
/* as batidas só existem em texto corrido: poucas frases soltas na tela não têm o que medir */
function batidas(o, tipo, roteiro) {
  const P = [], L = tabela(o.Batidas), n = pal(roteiro).length, achadas = [];
  if (n < 60) return { problemas: P, achadas };
  let ant = 0;
  for (const [nome, q] of BATIDAS[tipo]) {
    const l = L.find(l => chave(l[0]) === chave(nome)), tr = l && l[2];
    if (!tr) { P.push(`Batidas: falta dizer onde começa "${nome}"`); continue; }
    const t = tr.replace(/\.\.\.|…/g, ''), dep = onde(roteiro, t, ant / 100), p = dep >= 0 ? dep : onde(roteiro, t, 0);
    if (p < 0) { P.push(`Batidas: "${tr}" não está no roteiro`); continue; }
    const pct = Math.round(p * 100);
    achadas.push([nome, q, pct]);
    if (pct < ant) P.push(`Batidas: "${nome}" começa (${pct}%) antes da batida anterior`);
    ant = Math.max(ant, pct);
    if (Math.abs(pct - q) > FOLGA && (l[3] || '').length < 20) P.push(`Batidas: "${nome}" começa em ${pct}%, e o lugar dela é perto de ${q}%. Acerte o texto ou explique na última coluna`);
  }
  return { problemas: P, achadas };
}
function faltas(pasta, roteiro) {
  const tipo = tipoDe(pasta);
  if (!tipo) return [];
  const o = ler(pasta, tipo), P = [], nova = o.Batidas !== undefined;
  const fim = tipo === 'explicativo' ? 'Fecho' : 'Última frase';
  for (const [t, min] of TIPOS[tipo].campos) {
    // histórias começadas antes da lista de batidas não têm os campos novos
    if (!nova && o[t] === undefined) continue;
    if ((o[t] || '').length < min) P.push(`"${t}" ${o[t] ? 'está curto demais: seja concreto' : 'está vazio'}`);
  }
  if (pal(o.Regra).length > 15) P.push(`"Regra" tem ${pal(o.Regra).length} palavras; o máximo é 15`);
  if (roteiro && o[fim] && !chave(roteiro).endsWith(pal(o[fim]).slice(-4).join(' '))) P.push(`o roteiro não termina com a "${fim}" planejada: acerte um dos dois`);
  if (roteiro && nova) P.push(...batidas(o, tipo, roteiro).problemas);
  return P;
}
module.exports = { modelo, faltas, ler, tipoDe, batidas, TIPOS, BATIDAS };
