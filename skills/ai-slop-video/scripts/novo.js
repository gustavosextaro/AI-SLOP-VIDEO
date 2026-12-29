#!/usr/bin/env node
/* Cria a pasta de um vídeo. Faça isto antes de escrever o roteiro.
   node novo.js PASTA --pedido "o que a pessoa pediu" [opções]
     --fala sem-fala|pouca-fala|narrado         padrão: sem-fala
     --historia                                 ficção narrada: cria também historia.md
     --zona organico|anuncio                    anuncio reserva mais espaço embaixo
     --idioma pt-BR                             idioma da voz
     --roteiro arquivo.txt                      texto já pronto; sem isto, roteiro.txt nasce vazio
     --formato NOME                             só se a pessoa pediu um dos modelos prontos pelo nome
   node novo.js --formatos                      lista os modelos prontos (não precisa instalar nada) */
const fs = require('fs'),
  path = require('path'),
  { av, has, opt, ajuda, morre, cmd, proximo, copiar, RAIZ } = require('./comum'),
  { listarFormatos, acharFormato } = require('../motor/formatos');

if (has('--formatos')) {
  for (const f of listarFormatos())
    console.log(`${f.nome}\n  ${f.titulo}: ${f.resumo}\n  Bom para: ${f.bomPara}\n  Fala: ${f.falas.join(', ')}${f.falas[0] === 'narrado' ? '' : ' (não precisa de voz)'}${f.meu ? '\n  Formato seu' : ''}`);
  proximo('sem modelo, do jeito que o tema pedir:', cmd('novo.js', 'videos/NOME', '--pedido', 'o que a pessoa pediu'), 'com um destes:', cmd('novo.js', 'videos/NOME', '--formato', 'FORMATO'));
  process.exit();
}
if (!av[0] || av[0].startsWith('--')) ajuda(__filename);
const livre = !opt('--formato');
let f = { nome: 'livre', falas: ['sem-fala', 'pouca-fala', 'narrado'] };
try {
  if (!livre) f = acharFormato(opt('--formato'));
} catch (e) {
  morre(e.message);
}
const fala = opt('--fala', livre && has('--historia') ? 'narrado' : f.falas[0]),
  zona = opt('--zona', 'organico');
if (!f.falas.includes(fala)) morre(`o formato ${f.nome} não tem o modo "${fala}". Modos dele: ${f.falas.join(', ')}`);
if (!['organico', 'anuncio'].includes(zona)) morre('zonas: organico ou anuncio');
const d = path.resolve(av[0]),
  P = x => path.join(d, x),
  nome =
    path
      .basename(d)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'video';
if (fs.existsSync(P('projeto.json'))) morre(`já existe um projeto em ${d}`);
if (opt('--roteiro') && !fs.existsSync(opt('--roteiro'))) morre(`não achei ${opt('--roteiro')}`);
fs.mkdirSync(P('audio'), { recursive: true });
fs.writeFileSync(
  P('projeto.json'),
  JSON.stringify({ nome, ...(livre ? { motor: 'livre' } : { formato: f.nome }), fala, idioma: opt('--idioma', 'pt-BR'), zona }, null, 2) + '\n',
);
/* nos modos em que a cena manda, os modelos usam as falas "pergunta" e "conclusao" */
fs.writeFileSync(
  P('roteiro.txt'),
  opt('--roteiro')
    ? fs.readFileSync(opt('--roteiro'), 'utf8').trim() + '\n'
    : fala === 'narrado' || livre
      ? ''
      : 'pergunta: Escreva aqui a pergunta?\nconclusao: E aqui a conclusão.\n',
);
if (livre) {
  fs.writeFileSync(P('direcao.md'), require('../motor/livre/direcao').modelo(opt('--pedido', '')));
  if (has('--historia')) fs.writeFileSync(P('historia.md'), require('../motor/historia').modelo());
  fs.writeFileSync(P('cena.js'), `// Motor livre: Three.js, shaders, Canvas, SVG e HTML/CSS. Funções em referencias/motor-livre.md.
// Desenhe só depois de direcao.md pronto. O quadro depende só de c.t.
${fala === 'narrado' ? '' : '// Com frases em roteiro.txt ("nome: texto"), diga quando entram: falas: { nome: instante }\n'}
export default async palco => ({
  ${fala === 'narrado' ? 'marcos: {}, // nome: "palavra ou frase do roteiro"' : 'tempo: { duracao: 0 }, // segundos que a ideia pede'}
  trilha: async a => {},
  cenas: [],
});
`);
} else copiar(path.join(f.pasta, 'modelo.js'), P('cena.js'));
if (!fs.existsSync(P('fontes.md')))
  fs.writeFileSync(
    P('fontes.md'),
    `# Fontes e exatidão

## Fatos
Uma linha por afirmação do roteiro que alguém poderia contestar. Abra a página antes de anotar.

| Afirmação | Fonte (link) | Consulta em |
|---|---|---|

## Exatidão da imagem
Depois de desenhar: o que cada cena afirma sem palavras e se a fonte concorda. Veja referencias/conferencia.md.

| Cena | O que o desenho afirma | Confere com a fonte? |
|---|---|---|
`,
  );
const como = {
  narrado: 'texto falado, do jeito que será dito',
  'pouca-fala': 'uma fala por linha, "nome: texto"; a cena diz quando cada uma entra',
  'sem-fala': 'frases que aparecem na tela, "nome: texto" por linha; pode ficar vazio',
}[fala];
const ref = x => path.join(RAIZ, 'referencias', x);
if (livre) {
  console.log(`Projeto criado em ${d}  (${fala})
  direcao.md   direção de arte: preencha ANTES de desenhar${has('--historia') ? '\n  historia.md  a espinha da história: preencha ANTES do roteiro' : ''}
  roteiro.txt  ${como}${fala === 'sem-fala' ? '' : '. O rascunho também mora aqui'}
  fontes.md    fatos com link e revisão de exatidão das imagens
  cena.js      vazio de propósito: a imagem nasce da direção

${require('../motor/memoria').resumo(d)}

Leia agora:
  ${ref('direcao-de-arte.md')}${has('--historia') ? '\n  ' + ref('historia.md') : ''}`);
  proximo(`${has('--historia') ? `preencha ${P('historia.md')}, escreva ${P('roteiro.txt')}, ` : ''}preencha ${P('direcao.md')} e confira com:`, cmd('roteiro.js', d));
} else {
  console.log(`Projeto criado em ${d}  (formato ${f.nome}, ${fala})
  roteiro.txt  ${como}. O rascunho também mora aqui
  fontes.md    fatos com link e revisão de exatidão das imagens
  cena.js      ponto de partida do formato: reescreva as cenas para o tema

Leia agora:
  ${path.join(f.pasta, 'guia.md')}
  ${path.join(f.pasta, 'kit.md')}`);
  proximo(`escreva ${P('roteiro.txt')} e meça com:`, cmd('roteiro.js', d));
}
