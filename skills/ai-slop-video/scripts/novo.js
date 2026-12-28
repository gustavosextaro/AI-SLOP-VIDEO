#!/usr/bin/env node
/* Cria a pasta de um vídeo a partir do modelo do formato. Faça isto antes de escrever o roteiro.
   node novo.js --formatos                      lista os formatos (não precisa instalar nada)
   node novo.js PASTA --formato NOME [opções]
     --fala narrado|pouca-fala|sem-fala         padrão: o primeiro modo do formato
     --zona organico|anuncio                    anuncio reserva mais espaço embaixo
     --idioma pt-BR                             idioma da voz
     --roteiro arquivo.txt                      texto já pronto; sem isto, roteiro.txt nasce vazio */
const fs = require('fs'),
  path = require('path'),
  { av, has, opt, ajuda, morre, cmd, proximo, copiar } = require('./comum'),
  { listarFormatos, acharFormato } = require('../motor/formatos');

if (has('--formatos')) {
  for (const f of listarFormatos())
    console.log(`${f.nome}\n  ${f.titulo}: ${f.resumo}\n  Bom para: ${f.bomPara}\n  Fala: ${f.falas.join(', ')}${f.falas[0] === 'narrado' ? '' : ' (não precisa de voz)'}${f.meu ? '\n  Formato seu' : ''}`);
  proximo(cmd('novo.js', 'videos/NOME', '--formato', 'FORMATO'));
  process.exit();
}
if (!av[0] || av[0].startsWith('--') || !opt('--formato')) ajuda(__filename);
let f;
try {
  f = acharFormato(opt('--formato'));
} catch (e) {
  morre(e.message);
}
const fala = opt('--fala', f.falas[0]),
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
  JSON.stringify({ nome, formato: f.nome, fala, idioma: opt('--idioma', 'pt-BR'), zona, limite: 60 }, null, 2) + '\n',
);
/* nos modos em que a cena manda, os modelos usam as falas "pergunta" e "conclusao" */
fs.writeFileSync(
  P('roteiro.txt'),
  opt('--roteiro')
    ? fs.readFileSync(opt('--roteiro'), 'utf8').trim() + '\n'
    : fala === 'narrado'
      ? ''
      : 'pergunta: Escreva aqui a pergunta?\nconclusao: E aqui a conclusão.\n',
);
copiar(path.join(f.pasta, 'modelo.js'), P('cena.js'));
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
console.log(`Projeto criado em ${d}  (formato ${f.nome}, ${fala})
  roteiro.txt  ${como}. O rascunho também mora aqui
  fontes.md    fatos com link e revisão de exatidão das imagens
  cena.js      ponto de partida do formato: reescreva as cenas para o tema

Leia agora:
  ${path.join(f.pasta, 'guia.md')}
  ${path.join(f.pasta, 'kit.md')}`);
proximo(`escreva ${P('roteiro.txt')} e meça com:`, cmd('roteiro.js', d));
