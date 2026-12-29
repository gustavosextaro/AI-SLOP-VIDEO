/* Espinha da ficção narrada: historia.md. roteiro.js confere antes de qualquer imagem ou voz. */
const fs = require('fs'),
  path = require('path');
const CAMPOS = [
  ['Última frase', 15, 'Escreva primeiro. Retoma a primeira frase da história com outro sentido.'],
  ['Virada', 60, 'O que muda o sentido do mundo, usando só a regra e a pista. Sem sorte, sem poder novo, sem alguém que chega e salva.'],
  ['Pista', 60, 'O objeto, frase, defeito ou lugar que torna a virada possível.'],
  ['Disfarce da pista', 40, 'Onde ela aparece na primeira metade e que OUTRA função tem ali: piada, carinho, cenário.'],
  ['Sem a pista', 40, 'Tire a pista e conte o final. Ele precisa parar de funcionar. Se ainda funciona, a pista é enfeite: refaça.'],
  ['Regra', 15, 'Até 15 palavras. Dá para desenhar num quadro só?'],
  ['Primeira frase', 15, 'Lugar e regra, já acontecendo. Sem apresentação.'],
  ['Protagonista', 50, 'Quem é, que lugar tem nesse mundo e por que a regra o castiga mais que aos outros.'],
  ['Prazo e perda', 40, 'Até quando, e quem ou o que ele pode perder.'],
  ['Quem está errado', 30, 'A autoridade, a tradição ou a certeza de todos que a virada desmente.'],
  ['Exemplos', 80, 'Consequências concretas da regra, com objetos, cada uma mais absurda que a anterior.'],
  ['Tentativas que falham', 50, 'A saída óbvia, e por que não serve.'],
  ['Escolha', 40, 'O que o protagonista decide, e quanto custa, antes da solução.'],
  ['Elenco', 80, 'Ficha de cada um, igual em todas as cenas: silhueta, cor só dele, cabelo ou chapéu, rosto, jeito de andar.'],
];
const modelo = () => `# História

Preencha de cima para baixo: o fim vem primeiro. Como pensar cada parte: referencias/historia.md.

${CAMPOS.map(([t, , d]) => `## ${t}\n<!-- ${d} -->\n`).join('\n')}`;
function faltas(pasta, roteiro) {
  const f = path.join(pasta, 'historia.md');
  if (!fs.existsSync(f)) return [];
  const o = {}, P = [], pal = s => String(s || '').trim().split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w));
  for (const p of fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '').split(/^## +/m).slice(1)) o[p.split('\n')[0].trim()] = p.split('\n').slice(1).join('\n').trim();
  for (const [t, min] of CAMPOS) if ((o[t] || '').length < min) P.push(`"${t}" ${o[t] ? 'está curto demais: seja concreto' : 'está vazio'}`);
  if (pal(o.Regra).length > 15) P.push(`"Regra" tem ${pal(o.Regra).length} palavras; o máximo é 15`);
  const n = s => pal(s).join(' ').normalize('NFD').replace(/[^\w ]/g, '').toLowerCase();
  if (roteiro && o['Última frase'] && !n(roteiro).endsWith(n(o['Última frase']).split(' ').slice(-4).join(' '))) P.push('o roteiro não termina com a "Última frase" planejada: acerte um dos dois');
  return P;
}
module.exports = { modelo, faltas };
