/* Estilo Roblox: o pedido cai sempre nele, e corpo, rosto, mão, roupa impressa e luz não mudam pela cena. */
const fs = require('fs'), path = require('path'), crypto = require('crypto'), lerMedidas = R => new Function(fs.readFileSync(path.join(R, 'medidas.js'), 'utf8').replace(/export \{[^}]*\};?/, '').replace(/export /g, '') + ';return MEDIDAS')(), { pasta, roda, ok, exige } = require('./apoio'), R = path.join(__dirname, '..'), m = f => require(path.join(R, 'motor', f)), RBX = path.join(R, 'motor/livre/roblox');
const nega = (fn, re, oque) => { let e = ''; try { fn(); } catch (x) { e = x.message; } exige(re.test(e), `${oque}: ${e || 'aceitou'}`); };
const ler = d => JSON.parse(fs.readFileSync(path.join(d, 'projeto.json'), 'utf8'));
const TRAVA = ['boneco-bloco.js', 'forma.js', 'luz.js', 'vestir.js', 'medidas.js', 'elenco.js', 'boneco.js', 'mundo.js'];
const marca = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(RBX, f), 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 16);
const FICHA = (cor, mais = {}) => ({ pele: '#c98a5c', cabelo: { tipo: 'cacheado', cor: '#3a2016' }, roupa: { tipo: 'camisa', cor, cor2: '#fff6de' }, calca: { cor: '#2f5fae' }, ...mais });
/* cada plano tenta mudar uma coisa travada, num boneco só dele */
const BURLA = {
  esticaBraco: ["b.B.D.om.scale.set(1, 1.5, 1);", /tamanho de uma parte do corpo/], cabecao: ["b.cabeca.scale.setScalar(1.3);", /tamanho de uma parte do corpo/], poeDedo: ["b.B.D.cot.add(new K.THREE.Mesh(K.caixa(0.05, 0.1, 0.05), K.M.fosco));", /forma do corpo, do rosto ou da mão/],
  trocaRosto: ["const q = b.face; q.material = q.material.clone();", /roupa ou a pele impressa/], pintaPele: ["b.tronco.children.find(x => x.isMesh).material.color.set('#00ff00');", /roupa ou a pele impressa/], achata: ["b.grupo.scale.y *= 0.7;", /só cresce inteiro/],
};
const LUZ = { mudaSol: ["K.lugar('praca', 'dia', { forca: 9 });", /luz do estilo Roblox é fixa/], mudaGrade: ["K.grade({ saturacao: 2 });", /K\.grade só aceita/] };
const plano = (id, antes, depois) => `${id}: K => { K.lugar('praca', 'dia'); ${antes} const b = K.ator('${id}', { cara: 'feliz' }); K.camera({ alvo: '${id}', plano: 'medio' }); ${depois} }`;
const CENA = `const F = ${FICHA.toString()};
export default palco => palco.blocos({ duracao: ${2 + Object.keys(BURLA).length + Object.keys(LUZ).length}, elenco: { certo: F('#ffc22e'), crianca: F('#e2372c', { cabelo: { tipo: 'coque', cor: '#2a1c2c' }, calca: { tipo: 'saia', cor: '#2f5fae' } }), ${[...Object.keys(BURLA), ...Object.keys(LUZ)].map((k, i) => `${k}: F('${['#2040a0', '#803010', '#20a050', '#8030b0', '#e0e0e0', '#f070b0', '#101418', '#40c0d0'][i]}', { cabelo: { tipo: '${['curto', 'longo', 'rabo', 'topete', 'black', 'tigela', 'calvo', 'espetado'][i]}', cor: '#3a2016' } })`).join(', ')} }, estudos: {
  certo: K => { K.lugar('praca', 'dia'); K.ator('certo', { p: [-0.5, 0, 0], pose: 'comemora', cara: 'feliz' }); K.ator('crianca', { p: [0.6, 0, 0], e: 0.7, pose: 'anda', cara: 'susto' }); K.camera({ alvo: ['certo', 'crianca'], plano: 'aberto' }); },
  terror: K => { K.lugar('rua', 'escuro'); K.lampada([1, 2, 1.5], { forca: 6 }); K.ator('certo', { pose: 'medo', cara: 'medo' }); K.camera({ alvo: 'certo', plano: 'medio' }); },
  ${[...Object.entries(BURLA).map(([k, v]) => plano(k, '', v[0])), ...Object.entries(LUZ).map(([k, v]) => plano(k, v[0], ''))].join(',\n  ')}
} });`;
module.exports = {
  'todo jeito de pedir Roblox cai no estilo Roblox, e o outro só sai pelo nome': () => {
    const { escolher } = m('estilo-blocos');
    for (const p of ['no estilo Roblox', 'tipo Roblox', 'bonecos do roblox', 'ROBLOX', 'com bonecos de bloco estilo Roblox', 'estilo roblóx', 'bonecos de bloco', 'uma história com personagens de blocos', 'quem não fala inglês, no estilo Roblox', 'um homem que ri sem parar, tipo Roblox']) { const r = escolher(p); exige(r.blocos && r.visual === 'roblox', `"${p}" virou ${r.visual}`); }
    exige(escolher('qualquer coisa', { blocos: true }).visual === 'roblox', '--blocos sem dizer o estilo'); exige(escolher('com bonecos articulados', { blocos: true }).visual === 'articulado', 'pelo nome'); exige(escolher('x', { estilo: 'articulado' }).visual === 'articulado', 'pela opção');
    for (const p of ['não quero Roblox, quero 2D', 'nada de estilo Roblox', 'um vídeo sobre o bloco de carnaval', 'o bloqueio da conta']) exige(!escolher(p).blocos, `"${p}" virou boneco de bloco`);
    nega(() => escolher('história no estilo Roblox', { estilo: 'articulado' }), /pedido diz Roblox/, 'opção contra o pedido'); nega(() => escolher('explica juros no estilo Roblox', { outroCaminho: '--explicativo' }), /pedido diz Roblox/, 'outro caminho, calado'); nega(() => escolher('x', { estilo: 'lego', blocos: true }), /não existe/, 'estilo inventado');
    exige(!escolher('quanto vale a Roblox', { outroCaminho: '--explicativo', assunto: true }).blocos, 'Roblox como assunto');
  },
  'projeto novo guarda o estilo, e projeto antigo continua no dele': () => {
    const novo = (nome, ...a) => { const d = path.join(pasta(nome), 'v'); return [d, roda('novo.js', d, ...a)]; };
    for (const p of ['um cara que finge falar inglês, no estilo Roblox', 'tipo ROBLOX, um padeiro atrasado', 'padeiro atrasado com bonecos de bloco']) { const [d, r] = novo('rbx', '--pedido', p); ok(r); const j = ler(d); exige(j.estilo === 'blocos' && j.visual === 'roblox' && /estilo Roblox/.test(r.saida), `"${p}": ${JSON.stringify(j)}`); exige(!/corpo: '|^ +olhos:/m.test(fs.readFileSync(path.join(d, 'cena.js'), 'utf8')), 'o exemplo traz campo do outro estilo'); }
    const [a, ra] = novo('art', '--blocos', '--estilo-blocos', 'articulado', '--pedido', 'um padeiro'); ok(ra); exige(ler(a).visual === 'articulado' && /bonecos articulados/.test(ra.saida), 'articulado pelo nome');
    for (const x of [['--formato', 'ranking-em-faixas'], ['--explicativo'], ['--estilo-blocos', 'articulado']]) { const [d, r] = novo('conflito', ...x, '--pedido', 'os maiores prédios, estilo Roblox'); exige(r.cod && /pedido diz Roblox/.test(r.saida) && !fs.existsSync(d), `${x.join(' ')} trocou de estilo calado: ${r.saida.slice(0, 200)}`); }
    const { doProjeto, aviso } = m('estilo-blocos'); exige(doProjeto({ estilo: 'blocos' }) === 'articulado', 'projeto sem o campo mudou de estilo'); exige(/pedido diz Roblox/.test(aviso({ pedido: 'no estilo Roblox', motor: 'livre' })) && !aviso({ pedido: 'no estilo Roblox', estilo: 'blocos', visual: 'roblox' }) && !aviso({ pedido: 'um farol' }), 'aviso de projeto mexido à mão');
  },
  'ficha Roblox não aceita corpo nem rosto próprios': () => {
    const { problemas } = m('ficha'), f = FICHA('#ffc22e'); exige(!problemas(f, 'x', 'roblox').length, problemas(f, 'x', 'roblox').join()); for (const [k, v] of Object.entries({ corpo: 'alto', olhos: '#3a2416', olhosTam: 1.2, olhosLonge: 1.1, sobrancelhaGrossa: 2, traco: '#000000', sardas: true })) exige(problemas({ ...f, [k]: v }, 'x', 'roblox').some(p => /estilo Roblox/.test(p)), `aceitou ${k}`);
    exige(!problemas({ ...f, corpo: 'alto', olhos: '#3a2416' }, 'x').length, 'o outro estilo perdeu os campos dele');
  },
  'trava: proporção, rosto, mão, roupa impressa e luz são as do motor aprovado': async () => {
    const T = JSON.parse(fs.readFileSync(path.join(RBX, 'trava.json'), 'utf8')), mudou = TRAVA.filter(f => T.arquivos[f] !== marca(f)); exige(!mudou.length, `o estilo Roblox mudou em ${mudou.join(', ')}. Se foi de propósito, e a comparação com a referência foi refeita: testes/travar-roblox.js`);
    const { MEDIDAS } = { MEDIDAS: lerMedidas(RBX) }; exige(JSON.stringify(MEDIDAS) === JSON.stringify(T.medidas), 'as medidas mudaram'); nega(() => { 'use strict'; MEDIDAS.cabeca.d = 0.6; }, /read only|Cannot assign/, 'medida que se deixa trocar');
  },
  'régua do estilo Roblox é a folha do estilo Roblox': () => {
    const G = m('regua'), p = (nome, o) => { const d = pasta(nome); fs.writeFileSync(path.join(d, 'projeto.json'), JSON.stringify(o)); return G.visualDe(d); }; exige(p('a', { estilo: 'blocos', visual: 'roblox' }) === 'roblox' && p('b', { estilo: 'blocos' }) === 'articulado', 'estilo lido errado');
    for (const medo of [false, true]) { const f = G.folhaDe(true, medo), b = path.join(R, 'referencias', f); exige(/roblox/.test(f) && f !== G.folhaDe(false, medo) && fs.statSync(b + '.jpg').size > 5e4, 'folha errada: ' + f); const r = JSON.parse(fs.readFileSync(b + '.json', 'utf8')); exige(!G.abaixoDe(r, r).length && !!r.escura === medo, f + ' não serve de medida'); }
  },
  'personagem fixo não muda de estilo': () => {
    const P = m('personagem'), id = 'moca-de-bloco', d = P.pasta(id), { nome, ...f } = { ...FICHA('#1f9f63') }, grava = (p, o) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(o)); }; fs.mkdirSync(path.join(d, 'fotos'), { recursive: true }); fs.writeFileSync(path.join(d, 'fotos/frente.png'), 'foto'); grava(path.join(d, 'ficha.json'), { visual: 'roblox', ...f });
    const e = P.estado(id); exige(e.estado === 'aguardando' && e.visual === 'roblox', e.diz); grava(path.join(d, 'aprovado.json'), { em: '2026-01-01', ficha: e.ficha16, fotos: P.digitalFotos(d), desenho: e.desenho16 }); const a = pasta('velho'), b = pasta('novo'); grava(path.join(a, 'projeto.json'), { estilo: 'blocos' }); grava(path.join(b, 'projeto.json'), { estilo: 'blocos', visual: 'roblox' });
    nega(() => P.usar(a, id), /estilo Roblox, e este vídeo é em bonecos articulados/, 'entrou no outro estilo'); P.usar(b, id); exige(!P.doProjeto(b)[id].visual, 'o campo de estilo vazou para a ficha');
  },
  'vigia enxerga igual no estilo Roblox: acusa o que tapa e deixa passar o certo': async () => {
    const d = pasta('olho-rbx'); fs.writeFileSync(path.join(d, 'projeto.json'), JSON.stringify({ nome: 'olho', motor: 'livre', estilo: 'blocos', visual: 'roblox', tipo: 'historia', fala: 'sem-fala', zona: 'organico' })); fs.writeFileSync(path.join(d, 'roteiro.txt'), 'Tudo que eu assobio dorme, até alguém espirrar. Ontem assobiei sem querer no farol. Apagou. Os barcos vinham vindo.'); fs.writeFileSync(path.join(d, 'cena.js'), fs.readFileSync(path.join(__dirname, 'olho.cena.js'), 'utf8').replace(/corpo: '[a-z]+', /g, '')); const V = await m('livre/livre').montarLivre(d, { escala: 0.34 });
    try { const { erros } = await m('vigia').vigiar(V); for (const [p, a] of [['r_parede', 'frente'], ['r_ponto', 'frente'], ['r_poste', 'frente'], ['r_telhado', 'frente'], ['r_corpo', 'atravessa']]) exige(erros.some(e => e.plano === p && e.assunto === a), `${p}: não acusou "${a}"`); const falso = erros.filter(e => e.plano.startsWith('b_') && ['frente', 'mao', 'atravessa'].includes(e.assunto)); exige(!falso.length, 'acusou à toa: ' + JSON.stringify(falso)); } finally { await V.fechar(); }
  },
  'motor Roblox: boneco montado nas medidas, e cena que tenta mudar para com a razão': async () => {
    const d = pasta('trava'); fs.writeFileSync(path.join(d, 'projeto.json'), JSON.stringify({ nome: 'trava', motor: 'livre', estilo: 'blocos', visual: 'roblox', tipo: 'historia', fala: 'sem-fala', zona: 'organico' })); fs.writeFileSync(path.join(d, 'roteiro.txt'), ''); fs.writeFileSync(path.join(d, 'cena.js'), CENA); const V = await m('livre/livre').montarLivre(d, { escala: 0.34 }), p = V.paginas[0], T = JSON.parse(fs.readFileSync(path.join(RBX, 'trava.json'), 'utf8')).medidas;
    try {
      await p.quadro(0.5); const M = await p.avaliar(() => window.motor.medirBonecos()); exige(M.length === 2, 'faltou boneco');
      for (const b of M) { for (const [k, q] of [['tronco', [T.tronco.l, T.tronco.a, T.tronco.p]], ['braco', [T.braco.l, T.braco.L, T.braco.p]], ['perna', [T.perna.l, T.perna.L, T.perna.p]], ['cabeca', [T.cabeca.d, T.cabeca.a, T.cabeca.d]]]) exige(q.every((v, i) => Math.abs(b[k][i] - v) < 0.012), `${b.id}: ${k} saiu ${b[k]}, e o estilo pede ${q}`); exige(Math.abs(b.altura - T.altura) < 0.01 && Math.abs(b.cabecaPorTronco - T.cabecaPorTronco) < 0.02, `${b.id}: altura ${b.altura}, cabeça por tronco ${b.cabecaPorTronco}`); exige(!b.ossosComPele, `${b.id} dobra`); }
      const c = m('vigia').cor(await m('vigia').pontos(await p.quadro(1.5))); exige(c.lum > 8 && c.lum < 110, 'noite sem luz ou clara demais: ' + c.lum);
      let i = 2; for (const [k, [, re]] of Object.entries({ ...BURLA, ...LUZ })) { let e = ''; try { await p.avaliar(t => window.motor.quadro(t), i + 0.5); } catch (x) { e = x.message; } exige(re.test(e), `${k}: ${e.slice(0, 200) || 'a cena mudou o estilo e ninguém reclamou'}`); i++; } return `${Object.keys(BURLA).length + Object.keys(LUZ).length} tentativas barradas`;
    } finally { await V.fechar(); }
  },
};
