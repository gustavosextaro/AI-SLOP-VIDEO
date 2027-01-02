#!/usr/bin/env node
/* Personagem fixo de histórias em blocos: a pessoa descreve, olha as fotos, aprova, e o código não deixa mais mudar.
   node personagem.js                          lista os personagens
   node personagem.js novo NOME --quem "como a pessoa descreveu"     cria ficha.json para preencher (estilo Roblox; --estilo-blocos articulado para o outro)
   node personagem.js fotos NOME               confere a ficha e tira as fotos para a pessoa ver
   node personagem.js aprovar NOME "palavras da pessoa"              só depois que ELA viu as fotos e disse sim
   node personagem.js usar NOME PASTA          põe no vídeo
   node personagem.js conferir NOME            está igual ao aprovado? */
const fs = require('fs'), path = require('path'), { av, opt, falhou, cmd, proximo, exigeDependencias } = require('./comum'), P = require('../motor/personagem'), F = require('../motor/ficha');
const json = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 2) + '\n'), [acao, id, resto] = av;
const MODELO = { pele: '#c98f63', corpo: 'normal', cabelo: { tipo: 'curto', cor: '#3a2416' }, roupa: { tipo: 'camiseta', cor: '#3d78b8', cor2: '#f4efe2' }, calca: { tipo: 'longa', cor: '#31466b' }, sapato: '#2b2320' };
(async () => {
  if (!acao) { const L = fs.existsSync(P.CASA) ? fs.readdirSync(P.CASA).filter(f => fs.existsSync(path.join(P.CASA, f, 'ficha.json'))) : []; console.log(L.length ? L.map(n => P.estado(n).diz).join('\n') : 'Nenhum personagem fixo ainda.'); return proximo('para criar um:', cmd('personagem.js', 'novo', 'NOME', '--quem', 'como ele é')); }
  if (!id || id.startsWith('--')) throw Error('diga o nome do personagem'); const d = P.pasta(id), e = P.estado(id);
  if (acao === 'novo') {
    if (e.estado !== 'nao-existe') throw Error(`"${id}" já existe em ${d}. Para mudar a aparência, edite a ficha: ela vai precisar de nova aprovação`); if (!opt('--quem')) throw Error('descreva com as palavras da pessoa: --quem "..."'); const { visual } = require('../motor/estilo-blocos').escolher(opt('--quem'), { estilo: opt('--estilo-blocos'), blocos: true });
    fs.mkdirSync(path.join(d, 'fotos'), { recursive: true }); json(path.join(d, 'ficha.json'), { nome: id, visual, quem: opt('--quem'), ...(({ corpo, ...m }) => (visual === 'roblox' ? m : { corpo, ...m }))(MODELO) }); console.log(`Ficha: ${path.join(d, 'ficha.json')}\nOpções:\n${Object.entries(F.LISTAS).map(([k, v]) => `  ${k}: ${v.filter(Boolean).join(', ')}`).join('\n')}\n  também: oculos ("#cor"), sardas, cilios, bigode, olhos, olhosTam (0.7 a 1.3), olhosLonge, sobrancelha, sobrancelhaGrossa`);
    return proximo('preencha a ficha com o que a pessoa descreveu e tire as fotos:', cmd('personagem.js', 'fotos', id));
  }
  if (e.estado === 'nao-existe') throw Error(e.diz);
  if (acao === 'fotos') {
    if (e.P.length) throw Error(e.P.join('\n  - ')); if (e.ok && e.ok.ficha === e.ficha16 && e.ok.desenho === e.desenho16) throw Error(`"${id}" já está aprovado e igual. Nada a fazer`); exigeDependencias();
    const os = require('os'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'personagem-')), V0 = { frente: "K.camera({ alvo: 'x', plano: 'aberto', gira: 0, avanca: 0 })", lado: "K.camera({ alvo: 'x', plano: 'aberto', gira: 0, avanca: 0 })", costas: "K.camera({ alvo: 'x', plano: 'aberto', gira: 0, avanca: 0 })", rosto: "K.camera({ alvo: 'x', plano: 'close', gira: 12, avanca: 0 })", feliz: "K.camera({ alvo: 'x', plano: 'close', gira: -14, avanca: 0 })", susto: "K.camera({ alvo: 'x', plano: 'medio', gira: 20, avanca: 0 })", corre: "K.camera({ alvo: 'x', plano: 'aberto', gira: 38, avanca: 0 })", noite: "K.lampada([1.2, 1.9, 1.3]); K.camera({ alvo: 'x', plano: 'medio', gira: -24, avanca: 0 })" }, jeito = { feliz: ['feliz', 'comemora'], susto: ['susto', 'susto'], corre: ['medo', 'corre'] }, vira = { lado: -78, costas: 180 };
    try {
      fs.mkdirSync(path.join(tmp, 'audio')); json(path.join(tmp, 'projeto.json'), { nome: id, motor: 'livre', tipo: 'livre', estilo: 'blocos', visual: e.visual, fala: 'sem-fala', personagens: {} }); fs.writeFileSync(path.join(tmp, 'roteiro.txt'), ''); const N = Object.keys(V0);
      fs.writeFileSync(path.join(tmp, 'cena.js'), `const x = ${JSON.stringify(e.ficha)};\nexport default palco => palco.blocos({ elenco: { x }, duracao: ${N.length}, tempos: { ${N.map((n, i) => `${n}: [${i}, ${i + 1}]`).join(', ')} }, planos: {\n${N.map(n => `${n}: K => { K.lugar('praca', '${n === 'noite' ? 'noite' : 'dia'}'); K.ator('x', { ry: ${vira[n] || 0}, pose: '${jeito[n]?.[1] || 'parado'}', cara: '${jeito[n]?.[0] || 'neutro'}' }); ${V0[n]}; }`).join(',\n')} } });\n`);
      const V = await require('../motor/livre/livre').montarLivre(tmp, { escala: 1 }), { createCanvas, loadImage } = require('@napi-rs/canvas'), q = path.join(d, 'fotos'), c = createCanvas(4 * 360, 2 * 640), g = c.getContext('2d');
      try { fs.rmSync(q, { recursive: true, force: true }); fs.mkdirSync(q, { recursive: true }); for (const [i, n] of N.entries()) { const b = await V.paginas[0].quadro(i + 0.5, { tipo: 'png' }); fs.writeFileSync(path.join(q, n + '.png'), b); g.drawImage(await loadImage(b), (i % 4) * 360, Math.floor(i / 4) * 640, 360, 640); } } finally { await V.fechar(); }
      fs.writeFileSync(path.join(d, 'folha.png'), c.toBuffer('image/png')); fs.rmSync(path.join(d, 'aprovado.json'), { force: true }); console.log(path.join(d, 'folha.png'));
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
    return proximo('mostre a folha à pessoa e pergunte se é ele. Só com o sim dela:', cmd('personagem.js', 'aprovar', id, 'o que ela respondeu'));
  }
  if (acao === 'aprovar') {
    if (!resto || resto.length < 3) throw Error('copie as palavras da pessoa. Aprovação é dela, não sua'); const fo = P.digitalFotos(d); if (!fs.existsSync(path.join(d, 'folha.png')) || !fo) throw Error('tire as fotos antes: a pessoa aprova o que viu'); if (fs.statSync(path.join(d, 'folha.png')).mtimeMs < fs.statSync(path.join(d, 'ficha.json')).mtimeMs) throw Error('a ficha mudou depois das fotos: tire de novo e mostre à pessoa');
    json(path.join(d, 'aprovado.json'), { em: new Date().toISOString(), palavras: resto, ficha: e.ficha16, desenho: e.desenho16, fotos: fo }); console.log(P.estado(id).diz); return proximo('num vídeo novo:', cmd('novo.js', 'PASTA', '--blocos', '--personagem', id, '--pedido', '...'), 'num que já existe:', cmd('personagem.js', 'usar', id, 'PASTA'));
  }
  if (acao === 'usar') { if (!resto) throw Error('diga a pasta do vídeo'); P.usar(path.resolve(resto), id); return console.log(`"${id}" está em ${path.resolve(resto)}. Em cena.js, use K.ator('${id}', ...) sem declarar a ficha.`); }
  if (acao === 'conferir') { console.log(e.diz); if (e.estado !== 'aprovado') process.exitCode = 1; return; }
  throw Error(`não conheço "${acao}". Use novo, fotos, aprovar, usar ou conferir`);
})().catch(falhou);
