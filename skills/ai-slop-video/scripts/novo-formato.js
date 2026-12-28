#!/usr/bin/env node
/* Começa um formato seu, a partir de um esqueleto ou de um formato pronto. Ele nasce na pasta pessoal
   (~/.ai-slop-video/formatos/NOME), que não é apagada quando a skill é atualizada.
   node novo-formato.js NOME --superficie 2d|3d|pixel [--fala narrado,sem-fala]
     2d     vetores em 1080x1920: infográfico, ranking, escala, mapa, bolinhas
     3d     3D de superfícies lisas com texto vetorial
     pixel  pixel art 270x480, com ou sem 3D de poucos polígonos
   node novo-formato.js NOME --copiar FORMATO     cópia sua de um formato pronto, para mudar à vontade
   --na-skill   cria dentro da própria skill; só para quem mantém o projeto */
const fs = require('fs'),
  path = require('path'),
  { av, has, opt, ajuda, morre, cmd, proximo, copiar, RAIZ, MEUS } = require('./comum'),
  { FALAS, listarFormatos, acharFormato } = require('../motor/formatos');
const nome = av[0],
  sup = opt('--superficie'),
  origem = opt('--copiar');
if (!nome || nome.startsWith('--') || !(sup || origem)) ajuda(__filename);
if (!/^[a-z][a-z0-9-]*$/.test(nome)) morre('o nome usa só letras minúsculas sem acento, números e hífen');
if (sup && !['2d', '3d', 'pixel'].includes(sup)) morre('superfícies: 2d, 3d ou pixel');
const ja = listarFormatos(true).find(f => f.nome === nome);
if (ja) morre(`já existe um formato com esse nome em ${ja.pasta}`);
let f;
try {
  f = acharFormato(origem || '_esqueleto-' + sup);
} catch (e) {
  morre(e.message);
}
const para = path.join(has('--na-skill') ? path.join(RAIZ, 'formatos') : MEUS, nome);
if (fs.existsSync(para)) morre(`já existe ${para}`);
const j = JSON.parse(fs.readFileSync(path.join(f.pasta, 'formato.json'), 'utf8')),
  falas = opt('--fala') ? opt('--fala').split(',') : f.falas;
for (const x of falas) if (!FALAS.includes(x)) morre(`fala "${x}" não existe: use ${FALAS.join(', ')}`);
const P = (...x) => path.join(para, ...x),
  grava = (a, o) => fs.writeFileSync(a, JSON.stringify(o, null, 2) + '\n');
copiar(f.pasta, para);
fs.rmSync(P('README.md'), { force: true }); // apresenta o formato de origem
if (!has('--na-skill'))
  for (const g of ['guia.md', 'kit.md'])
    fs.writeFileSync(P(g), fs.readFileSync(P(g), 'utf8').replace(/\[[^\]]*\]\(\.\.\/\.\.\/(referencias\/[^)]+)\)/g, '`$1` (na pasta da skill)'));
if (origem) {
  grava(P('formato.json'), { ...j, titulo: nome[0].toUpperCase() + nome.slice(1).replace(/-/g, ' '), falas });
  for (const d of fs.readdirSync(para)) {
    const a = P(d, 'projeto.json');
    if (fs.existsSync(a)) grava(a, { ...JSON.parse(fs.readFileSync(a, 'utf8')), formato: nome });
  }
} else {
  grava(P('formato.json'), { ...j, titulo: 'TODO', resumo: 'TODO', bomPara: 'TODO', falas });
  fs.mkdirSync(P('exemplo'));
  copiar(P('modelo.js'), P('exemplo', 'cena.js'));
  fs.writeFileSync(
    P('exemplo', 'roteiro.txt'),
    falas[0] === 'narrado'
      ? 'Troque este texto pelo roteiro do exemplo. Ele só existe para o formato já nascer funcionando.\n'
      : 'pergunta: Troque pela pergunta?\nconclusao: E pela conclusão.\n',
  );
  grava(P('exemplo', 'projeto.json'), { nome, formato: nome, fala: falas[0], idioma: 'pt-BR', zona: 'organico', limite: 60 });
}
console.log(`Formato começado em ${para} (a partir de ${f.nome}; fala: ${falas.join(', ')})
  O primeiro modo de fala é o padrão.`);
proximo(`leia ${path.join(RAIZ, 'referencias', 'criar-formato.md')}, edite os arquivos e valide com:`, cmd('validar-formato.js', nome));
