#!/usr/bin/env node
/* Cria a pasta de um vídeo. Faça isto antes de escrever o roteiro.
   node novo.js PASTA --pedido "o que a pessoa pediu" [opções]
     --fala sem-fala|pouca-fala|narrado         padrão: sem-fala (com --historia, narrado)
     --blocos                                   comédia ou terror com bonecos de bloco: mapa.md, leitor de fora e planos pelo texto.
                                                Sai sem narração (legenda, trilha e efeitos). Pediram voz? --fala narrado
     --estilo-blocos roblox|articulado          o desenho do boneco. Padrão: roblox. Pedido que diz "Roblox" ou "bonecos de bloco" já cai nele, mesmo sem --blocos.
                                                articulado: cabeça grande, cotovelo e joelho que dobram, roupa em volume. Só pelo nome
     --roblox-e-assunto                         a palavra Roblox no pedido é o tema do vídeo, não o desenho
     --genero comedia|terror                    com --blocos. Sem dizer, sai do pedido ("história de terror" já vira terror)
     --personagem NOME                          com --blocos: põe um personagem fixo já aprovado (personagem.js)
     --historia                                 ficção: premissas.md, historia.md e a lista de reprovação completa
     --explicativo                              explica algo real: premissas.md, explicacao.md e fatos com fonte
     --zona organico|anuncio                    anuncio reserva mais espaço embaixo
     --idioma pt-BR                             idioma da voz
     --roteiro arquivo.txt                      texto pronto da pessoa: entra inteiro, sem reescrever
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
const livre = !opt('--formato'),
  { blocos, visual, porque } = (() => { try { return require('../motor/estilo-blocos').escolher(opt('--pedido', ''), { estilo: opt('--estilo-blocos'), blocos: has('--blocos'), assunto: has('--roblox-e-assunto'), outroCaminho: !livre ? `--formato ${opt('--formato')}` : has('--explicativo') ? '--explicativo' : null }); } catch (e) { return morre(e.message); } })(),
  ficcao = blocos || has('--historia'),
  espinha = blocos ? 'mapa.md' : has('--historia') ? 'historia.md' : 'explicacao.md';
let f = { nome: 'livre', falas: ['sem-fala', 'pouca-fala', 'narrado'] };
try {
  if (!livre) f = acharFormato(opt('--formato'));
} catch (e) {
  morre(e.message);
}
const fala = opt('--fala', blocos ? 'sem-fala' : livre && ficcao ? 'narrado' : f.falas[0]),
  zona = opt('--zona', 'organico'),
  tipo = ficcao ? 'historia' : has('--explicativo') ? 'explicativo' : 'livre',
  pronto = !!opt('--roteiro');
if (blocos && (!livre || !['narrado', 'sem-fala'].includes(fala))) morre('--blocos é do motor livre: não combina com --formato, e a fala é sem-fala (legenda, trilha e efeitos) ou narrado');
if (opt('--personagem') && !blocos) morre('--personagem funciona com --blocos');
if (ficcao && has('--explicativo')) morre('escolha um: --historia (ficção) ou --explicativo (fatos)');
if (!f.falas.includes(fala)) morre(`o formato ${f.nome} não tem o modo "${fala}". Modos dele: ${f.falas.join(', ')}`);
const G = require('../motor/genero'), genero = opt('--genero', G.adivinha(opt('--pedido')));
if (opt('--genero') && !blocos) morre('--genero funciona com --blocos');
if (!G.GENEROS.includes(genero)) morre(`gêneros das histórias em blocos: ${G.GENEROS.join(' ou ')}`);
if (!opt('--pedido')) morre('diga o que a pessoa pediu, nas palavras dela: --pedido "..."');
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
  JSON.stringify({ nome, pedido: opt('--pedido', ''), ...(livre ? { motor: 'livre', tipo, ...(blocos ? { estilo: 'blocos', visual, genero } : {}) } : { formato: f.nome }), fala, idioma: opt('--idioma', 'pt-BR'), zona, ...(has('--roblox-e-assunto') ? { robloxEAssunto: true } : {}), ...(pronto ? { roteiroPronto: true } : {}), etapas: 1 }, null, 2) + '\n',
);
// os valores padrão de hoje ficam com o projeto: ele sai igual mesmo depois de atualizar a skill
copiar(path.join(RAIZ, 'motor', 'padroes.json'), P('padroes.json'));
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
  if (tipo !== 'livre' && !pronto) {
    fs.writeFileSync(P('premissas.md'), require('../motor/etapas').modeloPremissas(tipo));
    fs.writeFileSync(P(espinha), require('../motor/historia').modelo(blocos ? (genero === 'terror' ? 'terror' : 'blocos') : tipo));
  }
  if (blocos) fs.writeFileSync(P('cena.js'), require('../motor/trama').cena(genero, visual));
  else fs.writeFileSync(P('cena.js'), `// Motor livre: Three.js, shaders, Canvas, SVG e HTML/CSS. Funções em referencias/motor-livre.md.
// Desenhe só depois de direcao.md pronto. O quadro depende só de c.t.
// O que a legenda não pode cobrir: palco.ocupa(nome, [x0, y0, x1, y1]) em cada quadro, ou data-ocupa="nome".
// Cor guardada para a virada: reservas: [{ nome, cor: '#rrggbb', desde: 'marco' }]. Imagem parada de propósito: parada: 'porque...' na cena.
${fala === 'narrado' ? '' : '// Com frases em roteiro.txt ("nome: texto"), diga quando entram: falas: { nome: instante }\n'}
export default async palco => ({
  ${fala === 'narrado' ? 'marcos: {}, // nome: "palavra ou frase do roteiro"' : 'tempo: { duracao: 0 }, // segundos que a ideia pede'}
  trilha: async a => {},
  cenas: [],
});
`);
} else copiar(path.join(f.pasta, 'modelo.js'), P('cena.js'));
if (opt('--personagem')) try { require('../motor/personagem').usar(d, opt('--personagem')); } catch (e) { fs.rmSync(d, { recursive: true, force: true }); morre(e.message); }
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
  'sem-fala': blocos ? 'a história em texto corrido: vira a legenda, e os tempos do vídeo saem dela' : 'frases que aparecem na tela, "nome: texto" por linha; pode ficar vazio',
}[fala];
const ref = x => path.join(RAIZ, 'referencias', x);
if (livre) {
  console.log(`Projeto criado em ${d}  (${fala}${blocos ? `, ${genero}` : ''})
${blocos ? `Bonecos: ${require('../motor/estilo-blocos').ESTILOS[visual]} (${porque})\n` : ''}${tipo !== 'livre' && !pronto ? `  premissas.md   cinco ${tipo === 'historia' ? 'premissas' : 'ângulos'}, e a escolhida: comece por aqui\n  ${espinha.padEnd(14)} a espinha, do fim para o começo: preencha ANTES do roteiro\n` : ''}  direcao.md   direção de arte: preencha ANTES de desenhar
  roteiro.txt  ${como}${fala === 'sem-fala' ? '' : '. O rascunho também mora aqui'}
  fontes.md    fatos com link e revisão de exatidão das imagens
  cena.js      ${blocos ? `um exemplo que já roda (${genero === 'terror' ? 'cômodo fechado, corredor, porta e vulto' : 'um boneco e um lugar'}): veja com video.js --estilo e troque pelo seu` : 'vazio de propósito: a imagem nasce da direção'}

${require('../motor/memoria').resumo(d)}

${blocos && fala === 'sem-fala' && !/narra|\bvoz|dubla|locu[çt]/i.test(opt('--pedido')) ? `Diga à pessoa ANTES de começar, em uma frase, e siga sem esperar resposta:\n  "Vou fazer com legenda, música e efeitos, sem narração. Se quiser uma voz contando, é só pedir."\n(Pediu depois? Troque "fala" para "narrado" em projeto.json e siga etapa.js: o roteiro e a cena continuam.)\n\n` : ''}${blocos ? 'Para bonecos de bloco, leia só estes, nesta ordem:' : 'Leia agora:'}
  ${blocos ? ref('blocos-historia.md') + '\n  ' : tipo === 'historia' ? ref('historia.md') + '\n  ' : ''}${ref('direcao-de-arte.md')}${blocos ? `\n  ${ref('tecnicas/blocos.md')}   na hora de desenhar\n  ${ref('critica.md')}   na hora de criticar${fala === 'narrado' ? `\n  ${ref('narracao.md')}   na hora da voz` : ''}` : ''}`);
  proximo('siga as etapas, uma por vez. Para ver onde está e o que falta:', cmd('etapa.js', d));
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
