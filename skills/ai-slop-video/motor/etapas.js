/* O processo, sempre o mesmo: cada etapa tem um arquivo de saída e uma condição medida aqui.
   Sem as anteriores, a próxima não começa. Mudou um arquivo aprovado: o que depende dele volta a ficar pendente.
   O estado fica em PASTA/etapas.json e é recalculado a cada consulta. Projetos feitos antes disto não têm etapas e seguem livres. */
const fs = require('fs'),
  path = require('path'),
  { spawnSync } = require('child_process'),
  { chave, pal, limpa, partes, tabela } = require('./texto'),
  { ler: lerPadroes, fonte, sha } = require('./padroes'),
  { lerFalas } = require('./tempo'),
  historia = require('./historia'),
  reprovacao = require('./reprovacao'),
  planos = require('./planos'),
  estilo = require('./estilo'),
  entrega = require('./entrega'),
  mapa = require('./trama'),
  ritmo = require('./ritmo');
const script = (n, ...a) => require('../scripts/comum').cmd(n, ...a);
const json = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

function contexto(pasta) {
  pasta = path.resolve(pasta);
  const p = json(path.join(pasta, 'projeto.json')) || {}, F = f => path.join(pasta, f), le = f => (fs.existsSync(F(f)) ? fs.readFileSync(F(f), 'utf8') : ''),
    livre = p.motor === 'livre', fala = p.fala || 'narrado', corrido = fala === 'narrado' || ritmo.silencioso(p), bruto = le('roteiro.txt').trim(), al = fala === 'sem-fala' ? null : json(F('audio/alinhamento.json'));
  let textos = [];
  try {
    textos = !bruto ? [] : corrido ? [bruto] : Object.values(lerFalas(bruto));
  } catch (e) {
    textos = [bruto];
  }
  const texto = textos.map(limpa).join('\n').trim(), tipo = p.tipo || 'livre';
  return { pasta, p, F, le, livre, fala, bruto, textos, texto, tipo, al, teste: !!(al && al.teste), blocos: p.estilo === 'blocos', serie: /^- série:/im.test(le('direcao.md')), padroes: lerPadroes(pasta) };
}
const idTexto = c => sha(chave(c.texto)).slice(0, 12);
const recentes = c => (c.serie ? [] : require('./memoria').recentes(12, c.pasta));
const medidas = c => reprovacao.medir(c.pasta, c.texto, c.tipo, recentes(c).flatMap(v => v.nomes || []), { pedido: c.p.pedido, recentes: recentes(c), bruto: c.bruto });
const md = s => sha(String(s).replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').trim());

/* premissas.md */
const N_PREMISSAS = 5;
const modeloPremissas = tipo => `# ${tipo === 'historia' ? 'Premissas' : 'Ângulos'}

${tipo === 'historia' ? 'Cada uma em uma frase: lugar + regra impossível + consequência que dá para VER. Mude o mundo entre elas, não só o objeto.' : 'Cada um em uma frase: a pergunta ou o ponto de vista que faria alguém parar. Mude o caminho entre eles, não só as palavras.'}

## Candidatas
| # | Em uma frase | O que se vê acontecendo | Problemas que ela cria sozinha |
|---|---|---|---|
${[...Array(N_PREMISSAS)].map((_, i) => `| ${i + 1} | | | |`).join('\n')}

## Escolhida
<!-- O número, e por que rende mais imagens e mais problemas que as outras. -->

## Recusadas
<!-- Por que caíram. ${tipo === 'historia' ? 'Regra que só funciona explicada cai sempre.' : 'Ângulo que é só um resumo do assunto cai sempre.'} -->
`;
function faltasPremissas(c) {
  const o = partes(c.le('premissas.md')), L = tabela(o.Candidatas).filter(l => pal(l[1]).length > 3), P = [];
  if (L.length < N_PREMISSAS) P.push(`${L.length} de ${N_PREMISSAS} candidatas escritas`);
  if (L.some(l => pal(l[1]).length > 30)) P.push('há candidata que não cabe em uma frase curta');
  if (L.some(l => (l[2] || '').length < 25 || (l[3] || '').length < 25)) P.push('diga, em cada uma, o que se vê e que problemas ela cria');
  const n = +((o.Escolhida || '').match(/\d+/) || [])[0];
  if (!L.some(l => +l[0] === n)) P.push('diga o número da escolhida');
  if ((o.Escolhida || '').length < 60) P.push('explique por que a escolhida venceu');
  if ((o.Recusadas || '').length < 60) P.push('diga por que as outras caíram');
  return P;
}
/* explicação: todo fato com fonte aberta, ou assumido como não confirmado */
function faltasFontes(c) {
  const L = tabela((c.le('fontes.md').split(/^## Fatos.*$/m)[1] || '').split(/^## /m)[0]).filter(l => (l[0] || '').length > 5);
  if (L.length < 3) return [`fontes.md tem ${L.length} fato(s): anote pelo menos 3, com link aberto e data`];
  const s = L.filter(l => !/https?:\/\//.test(l[1] || '') && !/n[ãa]o confirmad/i.test(l.join(' ')));
  return s.length ? [`fontes.md: sem link em "${s[0][0].slice(0, 50)}". Abra uma fonte ou escreva "não confirmado"`] : [];
}
const naoConfirmados = pasta => tabela((contexto(pasta).le('fontes.md').split(/^## Fatos.*$/m)[1] || '').split(/^## /m)[0]).filter(l => /n[ãa]o confirmad/i.test(l.join(' '))).map(l => l[0]);
function faltasRoteiro(c) {
  const P = [];
  if (!c.texto) return ['roteiro.txt está vazio'];
  if (/Escreva aqui a pergunta|E aqui a conclusão/.test(c.bruto)) return ['roteiro.txt ainda é o exemplo do modelo'];
  if (!c.livre || c.p.roteiroPronto) return P; // texto da pessoa entra inteiro
  if (c.tipo !== 'livre') P.push(...(historia.tipoDe(c.pasta) ? historia.faltas(c.pasta, c.texto) : [`falta ${historia.TIPOS[c.blocos ? 'blocos' : c.tipo].arq}`]));
  P.push(...reprovacao.faltas(c.pasta, c.texto, c.tipo, medidas(c), idTexto(c)));
  if (c.tipo === 'explicativo') P.push(...faltasFontes(c));
  // o leitor de fora é o último: só depois que o texto passa em todo o resto
  if (c.blocos) { const g = require('./pecas').gastas(c.texto, c.p.pedido); if (g.length > 1) P.push(`o texto junta peças que todo mundo recebe: ${g.join(', ')}. Fique com no máximo uma`); }
  if (c.blocos && !P.length) P.push(...mapa.faltasLeitor(c.pasta, idTexto(c)));
  return P;
}
function faltasVoz(c) {
  if (c.teste) return [];
  const o = json(c.F('audio/origem.json'));
  if (!o || !o.servico || o.servico === 'teste') return ['falta a voz: teste-audio.js para montar sem gastar, ou a voz final com audio/origem.json (servico, voz, modelo, configuracoes, creditos)'];
  if (o.servico !== 'gravação' && (!o.voz || !o.modelo || !o.configuracoes)) return ['audio/origem.json precisa de voz, modelo e configuracoes: sem isso não dá para refazer igual'];
  return [];
}
function faltasAlinhamento(c) {
  if (!c.al) return ['falta audio/alinhamento.json'];
  const w = c.al.words ? c.al.words : Object.values(c.al.falas || {}).flatMap(f => f.words);
  if (chave(w.map(x => x.text).join(' ')) !== chave(c.texto)) return ['o áudio foi preparado para outro texto: o roteiro mudou depois'];
  if (c.teste) return [];
  const v = require('./voz').estadoDaVoz(c.pasta);
  return v.estado === 'nao-conferida' && !v.antigo ? [v.texto] : [];
}
function critica(c) {
  const V = { pasta: c.pasta, projeto: c.p, teste: c.teste }, mp4 = entrega.atual(V), k = json(c.F('saida/conferencia/conferencia.json')) || {};
  if (!mp4) return { nada: true };
  const id = entrega.sha(mp4), r = require('./critica').revisar({ pasta: c.pasta, sha: id, codigos: k.codigos || {}, avisos: k.avisos || [], D: k.duracao || 0, livre: c.livre });
  return { mp4, id, k, ...r, estado: entrega.estado(V) };
}
/* deps: de que texto ou arquivo a etapa depende. saida: o que ela produz */
const ENTRADAS = {
  pedido: c => sha([c.p.pedido, c.tipo, c.fala, c.p.formato].join('|')),
  premissas: c => md(c.le('premissas.md')),
  roteiro: c => idTexto(c),
  direcao: c => md(c.le('direcao.md')),
  voz: c => (fs.existsSync(c.F('audio/voz.wav')) ? sha(fs.readFileSync(c.F('audio/voz.wav'))) : md(JSON.stringify(c.al || ''))),
  planos: c => md(c.le('planos.md')),
};
/* o elenco de sempre também entra pela imagem, sem ninguém falar dele */
function faltasImagem(c) {
  if (c.tipo !== 'historia' || c.serie) return [];
  const g = require('./pecas').gastas([c.texto, c.le('planos.md')].join(' '), c.p.pedido);
  return g.length > 1 ? [`fala e imagem juntam peças que todo mundo recebe: ${g.join(', ')}. Fique com no máximo uma`] : [];
}
const semVoz = c => c.fala === 'sem-fala' && (ritmo.silencioso(c.p) ? 'sem narração: os tempos saem do texto' : 'o vídeo não tem fala');
const doModelo = c => !c.livre && 'o modelo pronto já define isto';
const ETAPAS = [
  { id: 'pedido', nome: 'Pedido', arq: 'projeto.json', deps: [], saida: ENTRADAS.pedido, falta: c => (c.p.pedido ? [] : ['falta "pedido" em projeto.json, nas palavras da pessoa']), como: () => ['escreva o pedido em projeto.json'] },
  { id: 'premissas', nome: 'Premissas', arq: 'premissas.md', deps: ['pedido'], saida: ENTRADAS.premissas, fora: c => doModelo(c) || (c.p.roteiroPronto && 'a pessoa trouxe o roteiro') || (c.tipo === 'livre' && 'os três caminhos de direcao.md fazem este papel'), falta: faltasPremissas, como: c => [`preencha ${c.F('premissas.md')}`] },
  { id: 'roteiro', nome: 'Roteiro', arq: 'roteiro.txt, reprovacao.md', deps: ['pedido', 'premissas'], saida: ENTRADAS.roteiro, fora: c => c.fala === 'sem-fala' && !c.texto && c.tipo === 'livre' && 'sem texto: começo, virada e final estão em direcao.md', falta: faltasRoteiro, como: c => ['preencha, escreva ou reescreva o que falta e meça de novo com:', script('roteiro.js', c.pasta)] },
  { id: 'direcao', nome: 'Direção de arte', arq: 'direcao.md', deps: ['pedido', 'roteiro'], saida: ENTRADAS.direcao, fora: doModelo, falta: c => require('./livre/direcao').faltas(c.pasta), como: c => [`preencha ${c.F('direcao.md')} (referencias/direcao-de-arte.md)`] },
  { id: 'voz', nome: 'Voz', arq: 'audio/voz.wav', deps: ['roteiro'], saida: ENTRADAS.voz, fora: semVoz, falta: faltasVoz, como: c => ['para montar tudo sem gastar crédito:', script('teste-audio.js', c.pasta), 'voz final: referencias/narracao.md'] },
  { id: 'alinhamento', nome: 'Alinhamento', arq: 'audio/alinhamento.json', deps: ['roteiro', 'voz'], mede: true, saida: c => md(JSON.stringify(c.al || '')), fora: semVoz, falta: faltasAlinhamento, como: c => ['com áudio de teste:', script('teste-audio.js', c.pasta), 'com a voz final:', script('alinhar.js', c.pasta, '--audio', 'ARQUIVO')] },
  { id: 'estilo', nome: 'Quadros de estilo', arq: 'estilo.md', deps: ['direcao'], saida: c => md(c.le('estilo.md') + c.le('estilo/codigos.json')), fora: doModelo, falta: c => estilo.faltas(c.pasta, c.padroes.critica.notaMinima), como: c => [`desenhe em cena.js ${c.tipo === 'historia' ? 'cinco' : 'três'} momentos diferentes, prontos de verdade${c.blocos ? ' (em "estudos")' : ''}, e tire os quadros:`, script('video.js', c.pasta, '--estilo', c.blocos ? 'a:50%,b:50%,c:50%,d:50%,e:50%' : '1,cena:50%,9'), `depois abra cada um e preencha ${c.F('estilo.md')}`] },
  { id: 'planos', nome: 'Planos', arq: 'planos.md', deps: ['roteiro', 'direcao', 'estilo'], saida: ENTRADAS.planos, fora: doModelo, falta: c => [...planos.faltas(c.pasta, c.textos, c.tipo, { blocos: c.blocos }), ...faltasImagem(c)], como: c => [...(fs.existsSync(c.F('planos.md')) ? [] : ['crie a tabela, já com as falas:', script('etapa.js', c.pasta, '--planos')]), `preencha ${c.F('planos.md')} e anime um plano por vez em cena.js`] },
  { id: 'critica', nome: 'Crítica do rascunho', arq: 'critica/rodada-1.md', deps: ['roteiro', 'direcao', 'planos'], fica: true, saida: () => '', fora: doModelo,
    falta: c => { const r = critica(c); return r.nada ? ['falta o rascunho'] : r.problemas.filter(x => !/^(primeira versão|a conferência|defeito aberto)/.test(x)); },
    como: c => { const r = critica(c), rod = fs.existsSync(c.F('critica')) && fs.readdirSync(c.F('critica')).filter(x => /^rodada-\d+\.md$/.test(x)).sort((a, b) => +a.match(/\d+/)[0] - +b.match(/\d+/)[0]).pop(); if (!r.nada && r.k.sha256 === r.id && rod && r.problemas.length && r.problemas.every(x => /^(nota abaixo|primeira versão|defeito aberto)/.test(x))) return ['a nota baixa segura esta etapa. Corrija cena.js pelos defeitos que você listou e refaça o rascunho:', script('video.js', c.pasta, '--rapido'), script('conferir.js', c.pasta), 'só a rodada nova, com nota 8 ou mais em tudo, libera o render final']; return !r.nada && r.k.sha256 === r.id && rod ? [`abra todas as folhas de ${c.F('saida/conferencia')} e escreva ${c.F('critica/' + rod)}`, 'depois corrija cena.js e siga:', script('etapa.js', c.pasta)] : ['faça o rascunho em meia resolução:', script('video.js', c.pasta, '--rapido'), script('conferir.js', c.pasta), 'abra as folhas, escreva a rodada e corrija cena.js']; } },
  { id: 'render', nome: 'Render', arq: 'saida/PREVIA-*.mp4', deps: [], saida: () => '',
    falta: c => { const V = { pasta: c.pasta, projeto: c.p, teste: c.teste }, f = entrega.atual(V), e = entrega.estado(V); return !f ? ['ainda não renderizado'] : e.estado === 'rascunho' ? ['só existe o rascunho em meia resolução', ...(c.blocos ? require('./blocos').faltas(c.pasta).map(x => x[0]) : [])] : e.fonte && e.fonte !== fonte(c.pasta) ? ['o projeto mudou depois deste render'] : []; },
    como: c => [...(c.blocos ? [...new Set(require('./blocos').faltas(c.pasta).map(x => x[1]))] : []), script('video.js', c.pasta)] },
  { id: 'conferencia', nome: 'Conferência e crítica', arq: 'critica/rodada-*.md', deps: [], saida: () => '',
    falta: c => { const r = critica(c); return r.k && r.k.sha256 !== r.id ? ['esta versão ainda não foi conferida'] : [...(r.k && !r.k.medicoes_ok ? ['a conferência automática achou falhas'] : []), ...r.problemas]; },
    como: c => [script('conferir.js', c.pasta), 'abra tudo o que ele listar e escreva a rodada (referencias/critica.md)'] },
  { id: 'entrega', nome: 'Entrega', arq: 'saida/*.mp4', deps: [], saida: () => '',
    falta: c => { const V = { pasta: c.pasta, projeto: c.p, teste: c.teste }, e = entrega.estado(V), f = entrega.nomes(V).final; return e.estado === 'aprovado' && fs.existsSync(f) && entrega.sha(f) === e.sha256 ? [] : ['ainda não aprovado']; },
    como: c => [script('aprovar.js', c.pasta)] },
];
const usa = pasta => !!(json(path.join(pasta, 'projeto.json')) || {}).etapas;
/* situação de cada uma: feita, fora (não se aplica), rever (algo de que depende mudou), falta, espera (depende da pendente) */
function avaliar(pasta, ate) {
  const c = contexto(pasta), arq = c.F('etapas.json'), reg = json(arq) || { feitas: {} }, antes = JSON.stringify(reg), R = [], fora = new Set();
  let livreAte = true;
  for (const e of ETAPAS) {
    if (e.id === ate) break;
    const nao = e.fora && e.fora(c);
    if (nao) {
      fora.add(e.id);
      delete reg.feitas[e.id];
      R.push({ ...e, situacao: 'fora', porque: [nao] });
      continue;
    }
    if (!livreAte) {
      R.push({ ...e, situacao: 'espera', porque: [] });
      continue;
    }
    const deps = Object.fromEntries(e.deps.filter(d => !fora.has(d)).map(d => [d, ENTRADAS[d] ? ENTRADAS[d](c) : ETAPAS.find(x => x.id === d).saida(c)])), f = reg.feitas[e.id], mudou = f ? Object.keys(deps).filter(d => f.deps[d] !== deps[d]) : [];
    // etapa que fica: vale enquanto o que veio antes não muda
    const porque = f && e.fica && !mudou.length ? [] : e.falta(c), saida = e.saida(c);
    let situacao = porque.length ? 'falta' : 'feita';
    // etapa que mede tudo de novo a cada consulta não precisa de releitura: nivelar a voz não reabre o alinhamento
    if (situacao === 'feita' && !e.mede && mudou.length && (e.fica || f.saida === saida)) {
      situacao = 'rever';
      porque.push(`mudou depois desta etapa: ${mudou.map(d => ETAPAS.find(x => x.id === d).nome.toLowerCase()).join(', ')}`);
    }
    if (situacao === 'feita') {
      if (!f || f.saida !== saida || mudou.length) reg.feitas[e.id] = { em: new Date().toISOString(), deps, saida, ...(f && f.revisto && !mudou.length ? { revisto: f.revisto } : {}) };
    } else livreAte = false;
    R.push({ ...e, situacao, porque, c });
  }
  if (JSON.stringify(reg) !== antes && usa(pasta)) fs.writeFileSync(arq, JSON.stringify(reg, null, 1) + '\n');
  return R;
}
const pendente = R => R.find(e => e.situacao === 'falta' || e.situacao === 'rever');
function comoSeguir(e) {
  const c = e.c;
  return [...e.como(c), ...(e.situacao === 'rever' && e.id !== 'critica' ? [`ou, se ${e.arq} continua valendo:`, script('etapa.js', c.pasta, '--revi', e.id, 'o que conferi e por que continua valendo')] : [])];
}
/* chamado pelos scripts antes de começar o trabalho da etapa "id" */
function exigir(pasta, id) {
  if (!usa(pasta)) return;
  const e = pendente(avaliar(pasta, id));
  if (e) throw Error(`antes de "${ETAPAS.find(x => x.id === id).nome}" falta a etapa "${e.nome}":\n  - ${e.porque.slice(0, 12).join('\n  - ')}\n\nPróximo passo:\n  ${comoSeguir(e).join('\n  ')}`);
}
/* a pessoa que dirige olhou o que mudou e a etapa continua certa */
function revi(pasta, id, motivo) {
  const e = avaliar(pasta).find(x => x.id === id);
  if (!e) throw Error(`etapa "${id}" não existe. Use: ${ETAPAS.map(x => x.id).join(', ')}`);
  if (e.situacao !== 'rever') throw Error(`"${e.nome}" não está esperando revisão`);
  if (!motivo || motivo.length < 30) throw Error('escreva o que conferiu e por que continua valendo');
  const f = path.join(pasta, 'etapas.json'), reg = json(f), c = contexto(pasta);
  reg.feitas[id] = { ...reg.feitas[id], em: new Date().toISOString(), deps: Object.fromEntries(Object.keys(reg.feitas[id].deps).map(d => [d, ENTRADAS[d] ? ENTRADAS[d](c) : ETAPAS.find(x => x.id === d).saida(c)])), revisto: motivo };
  fs.writeFileSync(f, JSON.stringify(reg, null, 1) + '\n');
}
module.exports = { ETAPAS, usa, avaliar, pendente, comoSeguir, exigir, revi, contexto, medidas, idTexto, modeloPremissas, naoConfirmados };
