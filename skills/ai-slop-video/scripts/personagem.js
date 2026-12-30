#!/usr/bin/env node
/* Folha do personagem: tudo que decide se ele funciona, numa imagem só. Faça antes de animar.
   node personagem.js FICHA.js                   grava FICHA-folha.png: pose de herói, silhueta, giro, tamanho de celular, gestos e caras
   node personagem.js FICHA.js --guardar NOME    põe a ficha na coleção da pessoa, para usar em outros vídeos.
                                                 NOME: só letras minúsculas sem acento, números e hífen
   node personagem.js --lista                    personagens guardados
   node personagem.js --usar NOME PASTA          copia um personagem guardado para a pasta do vídeo, como personagem.js */
const fs = require('fs'),
  path = require('path'),
  { av, has, opt, ajuda, morre, falhou, exigeDependencias, cmd, proximo } = require('./comum'),
  { PESSOAL } = require('../motor/formatos');
const COLECAO = path.join(PESSOAL, 'personagens'),
  guardados = () => (fs.existsSync(COLECAO) ? fs.readdirSync(COLECAO).filter(f => f.endsWith('.js')).map(f => f.slice(0, -3)) : []);

if (has('--lista')) {
  console.log(guardados().join('\n') || 'nenhum personagem guardado ainda');
  process.exit();
}
if (has('--usar')) {
  const nome = opt('--usar'),
    pasta = av[av.indexOf('--usar') + 2];
  if (!nome || !pasta) ajuda(__filename);
  if (!guardados().includes(nome)) morre(`não achei "${nome}". Guardados: ${guardados().join(', ') || 'nenhum'}`);
  if (fs.existsSync(path.join(pasta, 'personagem.js'))) morre(`${pasta} já tem um personagem.js`);
  fs.copyFileSync(path.join(COLECAO, nome + '.js'), path.join(pasta, 'personagem.js'));
  console.log(path.join(path.resolve(pasta), 'personagem.js'));
  process.exit();
}
if (!av[0] || av[0].startsWith('--')) ajuda(__filename);

/* ---- campo escrito errado não dá erro no motor, só some do desenho: aqui ele vira aviso ---- */
const L = s => s.split(' '),
  F2 = 'd bola caixa pontos linha larg',
  CAMPOS = {
    ficha: ['nome frase tipo altura largura voa partes rosto base semente perto', 'estilo', 'material'],
    estilo: ['adesivo corAdesivo contorno corContorno sombra volume', '', ''],
    base: ['gesto cara muda', '', ''],
    parte: ['id pai em espelha cor gira esc mexe membro cauda papel chao joelho fase repouso', F2 + ' dentro z alfa brilho volume frente atras semLuz contorno corContorno desenha', 'organico geo passo une material abre'],
    dentro: [F2 + ' cor alfa z', '', ''],
    organico: ['bola de ate caixa lados rosca R r gira cor une espelha tira pinta borda', '', ''],
    membro: ['alcance manga mao pe faixas', 'larg', 'r tornozelo'],
    manga: ['cor ate', '', 'material folga'],
    faixas: ['cor n', '', ''],
    mao: ['tipo cor r', F2, 'esc material organico passo une'],
    pe: ['cor', F2 + ' reto', 'organico material passo une'],
    cauda: ['pontos onda animo outra faixas', 'larg ponta', 'r cima'],
    ponta: [F2 + ' cor', '', ''],
    mexe: ['bate balanca mola animo susto bravo respira boca gira', '', 'eixo'],
    rosto: ['pai em olhos boca sobrancelha palpebra', 'z tinta bochecha nariz', ''],
    olhos: ['x y r lista iris branco fenda', 'tipo cor cilios pupila contorno corContorno', 'z fundo tamanho'],
    olho: ['x y r', '', 'z'],
    boca: ['x y larg cor dentes', 'traco dentro lingua porCima', ''],
    sobrancelha: ['cor larg y gira', 'tam', ''],
    bochecha: ['x y r cor', '', ''],
    nariz: [F2 + ' cor', '', ''],
  },
  /* nomes que mudam entre 2D e 3D, ou que muita gente escreve no lugar do certo */
  IRMAOS = { larg: 'r', r: 'larg', pupila: 'tamanho', tamanho: 'pupila', raio: 'r', largura: 'larg', altura: 'y', comprimento: 'alcance', listras: 'faixas', escala: 'esc', esc: 'r', pos: 'em', rot: 'gira', partes: 'organico', pontos: 'organico', organico: 'pontos', bola: 'organico' };
const distancia = (a, b) => {
  let p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const q = [i];
    for (let j = 1; j <= b.length; j++) q[j] = Math.min(q[j - 1] + 1, p[j] + 1, p[j - 1] + (a[i - 1] !== b[j - 1]));
    p = q;
  }
  return p[b.length];
};
function conferirFicha(f) {
  const avisos = [],
    d = f.tipo === '3d' ? 2 : 1,
    ver = (tipo, o, onde) => {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      const validos = [...L(CAMPOS[tipo][0]), ...L(CAMPOS[tipo][d])].filter(Boolean);
      for (const k of Object.keys(o)) {
        if (validos.includes(k)) continue;
        const perto = validos.map(v => [distancia(k.toLowerCase(), v.toLowerCase()), v]).sort((a, b) => a[0] - b[0])[0],
          sugere = perto[0] <= Math.max(1, Math.floor(k.length / 3)) ? perto[1] : validos.includes(IRMAOS[k]) ? IRMAOS[k] : null,
          so = L(CAMPOS[tipo][3 - d]).includes(k) ? `só existe no ${d === 2 ? '2D' : '3D'}` : 'não existe';
        avisos.push(`${onde}: o campo "${k}" ${so} e foi ignorado.${sugere ? ` Seria "${sugere}"?` : ''} Valem: ${validos.join(', ')}`);
      }
    };
  ver('ficha', f, 'ficha');
  ver('estilo', f.estilo, 'estilo');
  ver('base', f.base, 'base');
  const chefes = {};
  for (const p of f.partes || []) {
    const n = p.id || '(peça sem id)', m = p.membro, c = p.cauda;
    ver('parte', p, n);
    ver('mexe', p.mexe, n + '.mexe');
    (p.dentro || []).forEach((x, i) => ver('dentro', x, `${n}.dentro[${i}]`));
    (p.organico || []).forEach((x, i) => ver('organico', x, `${n}.organico[${i}]`));
    if (m) {
      ver('membro', m, n + '.membro');
      for (const k of ['manga', 'mao', 'pe', 'faixas']) ver(k, m[k], `${n}.membro.${k}`);
      if (p.papel === 'pe') {
        if (m.mao) avisos.push(`${n}: perna (papel: 'pe') não usa "mao". A ponta dela é "pe"`);
      } else {
        // o primeiro braço de cada lado é o que faz os gestos
        const lados = p.espelha ? [-1, 1] : [Math.sign((p.em || [0])[0]) || 1], livre = lados.filter(s => !chefes[s]);
        livre.forEach(s => (chefes[s] = n));
        if (p.repouso && livre.length) avisos.push(`${n}: "repouso" foi ignorado, porque este é o braço principal e segue os gestos. Para mudar a pose parada, use base: { gesto, cara, muda }`);
      }
    } else if (p.repouso) avisos.push(`${n}: "repouso" só vale em braço extra (membro)`);
    if (c) {
      ver('cauda', c, n + '.cauda');
      ver('ponta', c.ponta, n + '.cauda.ponta');
      ver('faixas', c.faixas, n + '.cauda.faixas');
    }
  }
  const r = f.rosto;
  if (r) {
    ver('rosto', r, 'rosto');
    for (const k of ['olhos', 'boca', 'sobrancelha', 'bochecha', 'nariz']) if (CAMPOS.rosto[0].includes(k) || d === 1) ver(k, r[k], 'rosto.' + k);
    ((r.olhos && r.olhos.lista) || []).forEach((x, i) => ver('olho', x, `rosto.olhos.lista[${i}]`));
  }
  return [...new Set(avisos)];
}
exigeDependencias();
(async () => {
  const arq = path.resolve(av[0]);
  if (!fs.existsSync(arq)) morre(`não achei ${arq}`);
  const { folha } = require('../motor/folha'),
    saida = arq.replace(/\.js$/, '') + '-folha.png',
    ficha = require(arq);
  if (!ficha || !Array.isArray(ficha.partes)) morre(`${arq} não é uma ficha: ela termina em module.exports = { nome, tipo, partes: [...] }`);
  const campos = conferirFicha(ficha),
    { imagem, avisos } = folha(ficha);
  fs.writeFileSync(saida, imagem.toBuffer('image/png'));
  console.log(saida);
  for (const a of [...campos, ...avisos]) console.log('Aviso: ' + a);
  if (has('--guardar')) {
    const nome = opt('--guardar');
    if (!nome || !/^[a-z0-9-]+$/.test(nome)) morre('--guardar pede um nome só com letras minúsculas sem acento, números e hífen, como maria-mel');
    fs.mkdirSync(COLECAO, { recursive: true });
    fs.copyFileSync(arq, path.join(COLECAO, nome + '.js'));
    console.log(`Guardado: ${nome}`);
  }
  proximo('olhe a folha com a lista de referencias/personagem.md, corrija a ficha e rode de novo:', cmd('personagem.js', arq));
})().catch(falhou);
