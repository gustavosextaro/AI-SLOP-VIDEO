/* A lista que reprova o texto antes de qualquer desenho. O que dá para contar, o script conta;
   o resto é respondido item a item, com um trecho que precisa existir no roteiro. */
const fs = require('fs'),
  path = require('path'),
  { pal, chave, frases, onde, nomes, partes, tabela } = require('./texto'),
  pecas = require('./pecas'),
  historia = require('./historia'),
  mapa = require('./trama');
const ITENS = {
  historia: [
    ['A regra cabe em uma frase e já dá para ver', 'a frase da regra'],
    ['Outro protagonista não chegaria à mesma solução', 'onde o defeito resolve'],
    ['Tudo que a solução usa já tinha aparecido', 'onde a pista passa disfarçada'],
    ['Cada exemplo piora o anterior, e nenhum pode sair', 'o exemplo mais fraco'],
    ['Algo aperta cada vez mais, dá para ver, e há o que perder', 'a frase em que o aperto aparece'],
    ['Elenco, lugar, aperto e ameaça nascem desta regra; em outra história, seriam outros', 'onde o personagem menos esperado aparece'],
    ['O final não explica a moral e faz reler o começo', 'a última fala'],
    ['Nenhuma frase serviria em outra história', 'a frase que chegou mais perto de ser genérica'],
    ['Toda frase vira imagem', 'a frase mais difícil de desenhar, e o que se vê nela'],
    ['Enredo, nomes e frases não lembram história conhecida nem os últimos vídeos desta pessoa', 'o trecho mais só desta história'],
  ],
  explicativo: [
    ['O gancho é concreto e contradiz o esperado', 'o gancho'],
    ['A pergunta aparece cedo e só se resolve na virada', 'a pergunta'],
    ['Cada degrau depende do anterior', 'o degrau mais solto'],
    ['A virada muda o que se achava', 'a virada'],
    ['O fecho conversa com o gancho, sem resumir nem dar lição', 'o fecho'],
    ['Cada fato está em fontes.md, com a ressalva que ele pede', 'o fato mais contestável'],
    ['Nenhuma frase serviria em outro vídeo', 'a frase mais genérica'],
    ['Toda frase vira imagem', 'a frase mais difícil de desenhar, e o que se vê nela'],
  ],
  blocos: mapa.PERGUNTAS,
  terror: mapa.TERROR.PERGUNTAS,
  livre: [
    ['A primeira frase prende sem apresentar nada', 'a primeira frase'],
    ['Nenhuma frase serviria em outro vídeo', 'a frase mais genérica'],
    ['A frase soma algo ao que a imagem já mostra', 'a frase que mais corre risco de repetir a imagem'],
    ['O fim responde ao começo', 'a última frase'],
  ],
};
/* história em blocos tem a lista dela; o resto do processo é o mesmo */
const listaDe = (pasta, tipo) => ITENS[/^(blocos|terror)$/.test(historia.tipoDe(pasta)) ? historia.tipoDe(pasta) : tipo];
const VAGAS = /\b(muit[oa]s?|v[áa]ri[oa]s|divers[oa]s|algum(?:a|as)?|alguns|de repente|faz tempo|h[áa] muito tempo|incr[íi]vel|m[áa]gic[oa]s?|inesquec[íi]vel|especial|simplesmente|literalmente|al[ée]m disso|no entanto|sendo assim)\b/giu;
const MORAL = /\b(aprende(?:u|ram) que|li[çc][ãa]o (?:de|que|é)|a moral|entende(?:u|ram) que|percebe(?:u|ram) que|o verdadeiro valor|o que realmente importa|e foi assim que|nunca mais foi (?:o|a) mesm[oa]|desde ent[ãa]o,? tod[oa]s? (?:sabe|aprende)m?)/iu;
/* "no fundo" só é lição quando fala do que alguém é, sente ou quer. "Lá no fundo, uma coisa contava" é lugar */
const FUNDO = /(?<!\b(?:l[áa]|ali|a[íi]|bem|j[áa]|mais)\s)\bno fundo,\s*((?:(?:eu|ele|ela|eles|elas|voc[êe]|a gente|n[óo]s|tod[oa]s?(?: mundo| n[óo]s)?|cada um|tudo|isso|aquilo)\b[^.!?]{0,30}?(?<![\p{L}])(?:sab\p{L}*|quer\p{L}*|quis|sent\p{L}*|am(?:a|o|am|ava|avam|or)|precis\p{L}*|somos|s[ãa]o|[ée]|era|eram|foi|sempre|nunca|tinha medo|s[óo])(?![\p{L}]))|(?:[ée]|era|foi)\s+(?:tudo |s[óo] |sobre )*(?:amor|medo|saudade|amizade|isso|sobre)(?![\p{L}]))/iu;
/* devolve [estado, nome, detalhe]; estado true passa, false reprova, null só avisa */
function medir(pasta, texto, tipo, usados = [], { pedido = '', recentes = [], bruto = texto } = {}) {
  const F = frases(texto), n = pal(texto).length, o = historia.ler(pasta), R = [], cita = f => `"${f.length > 60 ? f.slice(0, 57) + '...' : f}"`,
    longo = n >= 60, conta = f => pal(f).length;
  if (!n) return R;
  const comp = F.map(conta), media = n / F.length, longas = F.filter(f => conta(f) > 24), curtas = F.filter(f => conta(f) <= 3);
  if (longo) {
    R.push([media <= 13 ? true : false, 'frases curtas', `média de ${media.toFixed(1)} palavras (até 13)`]);
    R.push([!longas.length, 'nenhuma frase longa demais', longas.length ? longas.map(cita).join('; ') : 'todas com até 24 palavras']);
    if (tipo === 'historia') R.push([curtas.length >= Math.max(2, Math.round(F.length * 0.06)), 'golpes de uma a três palavras', `${curtas.length} em ${F.length} frases${curtas.length ? ': ' + curtas.slice(0, 5).map(cita).join(', ') : '. Ponha no ponto da piada ou do susto'}`]);
    const iguais = comp.reduce((m, c, i) => { m.at = i && Math.abs(c - comp[i - 1]) <= 1 ? m.at + 1 : 1; m.max = Math.max(m.max, m.at); return m; }, { at: 0, max: 0 }).max;
    R.push([iguais < 6 ? true : null, 'ritmo varia', iguais < 6 ? 'sem sequência de frases do mesmo tamanho' : `${iguais} frases seguidas do mesmo tamanho: quebre com uma curta`]);
  }
  const v = [...texto.matchAll(VAGAS)].map(m => m[0].toLowerCase());
  R.push([v.length <= Math.max(1, n / 120), 'palavra concreta no lugar da vaga', v.length ? `achei: ${[...new Set(v)].join(', ')}. Troque por número, nome ou objeto` : 'nenhuma palavra vaga']);
  const m = texto.match(MORAL) || texto.match(FUNDO);
  R.push([!m, 'sem moral dita em voz alta', m ? `achei "${m[0]}"` : 'nenhuma']);
  if (tipo === 'historia' && longo) {
    const regra = pal(o.Regra).filter(w => w.length > 3), ini = new Set(pal(F.slice(0, 2).join(' '))), acha = regra.filter(w => ini.has(w)).length;
    R.push([regra.length ? acha / regra.length >= 0.4 : false, 'a regra abre o texto', regra.length ? `${acha} de ${regra.length} palavras da regra estão nas duas primeiras frases` : `"Regra" está vazia em ${mapa.ler(pasta) ? 'mapa.md' : 'historia.md'}`]);
    const num = /\d|\b(dois|duas|tr[êe]s|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|quatorze|catorze|quinze|dezesseis|dezessete|dezoito|dezenove|vinte|trinta|quarenta|cinquenta|sessenta|setenta|oitenta|noventa|cem|cento|duzent[oa]s|mil)\b/iu;
    R.push([num.test(texto), 'número exato', num.test(texto) ? 'há' : 'nenhum: "dezessete baldes" vale mais que "muitos baldes"']);
    for (const p of String(o['Palavras da pista'] || '').split(/[,;\n]/).map(s => s.replace(/["“”.*-]/g, '').trim()).filter(Boolean)) {
      const a = onde(texto, p), b = onde(texto, p, 0.6);
      R.push([a >= 0 && a < 0.5 && b >= 0, `pista "${p}"`, a < 0 ? 'não está no roteiro' : a >= 0.5 ? `só aparece em ${Math.round(a * 100)}%: plante na primeira metade` : b < 0 ? 'não volta no fim' : `aparece em ${Math.round(a * 100)}% e volta em ${Math.round(b * 100)}%`]);
    }
    const [a, b] = String(o['Frase que volta'] || '').split(/->|→/).map(s => (s || '').replace(/["“”]/g, '').trim());
    if (a) {
      const pa = onde(texto, a), pb = onde(texto, b || a, Math.max(0, pa) + 0.05);
      R.push([pa >= 0 && pb > pa, 'a frase que volta', pa < 0 ? `"${a}" não está no roteiro` : pb < 0 ? `"${b || a}" não volta depois` : `${Math.round(pa * 100)}% e ${Math.round(pb * 100)}%`]);
    }
  }
  if (tipo === 'historia') R.push(...mapa.medir(pasta, texto, bruto));
  const hm = path.join(pasta, 'historia.md');
  if (tipo === 'historia' && fs.existsSync(hm)) R.push(...pecas.medir({ historiaMd: fs.readFileSync(hm, 'utf8'), texto, pedido, recentes }));
  const rep = nomes(texto).filter(x => usados.includes(x));
  R.push([!rep.length, 'nomes novos', rep.length ? `${rep.join(', ')} já apareceu em vídeo recente desta pessoa. Troque, ou escreva "- série: nome" em direcao.md` : 'nenhum repetido']);
  return R;
}
const ARQ = 'reprovacao.md', dirV = pasta => path.join(pasta, 'roteiro');
const versoes = pasta => (fs.existsSync(dirV(pasta)) ? fs.readdirSync(dirV(pasta)) : []).filter(f => /^versao-\d+\.txt$/.test(f)).sort((a, b) => +a.match(/\d+/)[0] - +b.match(/\d+/)[0]).map(f => fs.readFileSync(path.join(dirV(pasta), f), 'utf8'));
function guardarVersao(pasta, texto) {
  const V = versoes(pasta);
  if (V.length && chave(V.at(-1)) === chave(texto)) return V.length;
  fs.mkdirSync(dirV(pasta), { recursive: true });
  fs.writeFileSync(path.join(dirV(pasta), `versao-${V.length + 1}.txt`), texto + '\n');
  return V.length + 1;
}
/* reescreve a parte medida; as respostas ficam, mas texto novo desmarca todos os itens */
function escrever(pasta, texto, tipo, R, id) {
  const f = path.join(pasta, ARQ), velho = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '', mesma = velho.includes('Texto: `' + id + '`'), o = partes(velho), it = o['Item a item'] || '';
  const bloco = nome => {
    const i = it.indexOf('] ' + nome + '\n');
    if (i < 0) return null;
    const b = it.slice(i + nome.length + 3).split(/\n- \[/)[0], v = k => ((b.match(new RegExp(`- ${k}:[ \\t]*(.*)`)) || [])[1] || '').trim();
    return { x: mesma && it[i - 1] === 'x', trecho: v('trecho'), prova: v('prova') };
  };
  const longo = pal(texto).length >= 60;
  fs.writeFileSync(f, `# Lista de reprovação
Texto: \`${id}\`

Leia o roteiro em voz alta, como quem quer reprovar. Marque [x] só no que passou, com o trecho copiado do roteiro e o porquê. Reprovou? Reescreva o texto e rode roteiro.js de novo: as marcas caem e você confere tudo outra vez.

## Medido pelo script
${R.map(([ok, k, d]) => `- ${ok ? 'ok' : ok === null ? 'AVISO' : 'REPROVADO'}: ${k} (${d})`).join('\n')}

## Item a item
${listaDe(pasta, tipo).map(([nome, dica]) => { const b = bloco(nome) || { trecho: '', prova: '' }; return `- [${b.x ? 'x' : ' '}] ${nome}\n  <!-- trecho: ${dica} -->\n  - trecho: ${b.trecho}\n  - prova: ${b.prova}`; }).join('\n')}
${longo ? `
## O que reprovei e reescrevi
<!-- Pelo menos 3 linhas. "Antes" é de uma versão anterior (elas ficam em roteiro/) e "Depois" está no texto atual. -->
${o['O que reprovei e reescrevi'] || '| Antes | Depois | Por que o antes era fraco |\n|---|---|---|'}
` : ''}`);
}
/* o que ainda impede de passar para a imagem */
function faltas(pasta, texto, tipo, R, id) {
  const P = R.filter(r => r[0] === false).map(([, k, d]) => `${k}: ${d}`), f = path.join(pasta, ARQ);
  if (!fs.existsSync(f)) return [...P, `falta ${ARQ}: rode roteiro.js`];
  const md = fs.readFileSync(f, 'utf8'), o = partes(md);
  if (!md.includes('Texto: `' + id + '`')) return [...P, 'o roteiro mudou depois da lista de reprovação: rode roteiro.js e confira os itens de novo'];
  const T = chave(texto), it = o['Item a item'] || '', provas = [];
  for (const [nome] of listaDe(pasta, tipo)) {
    const i = it.indexOf('] ' + nome + '\n'), b = i < 0 ? '' : it.slice(i).split(/\n- \[/)[0], v = k => ((b.match(new RegExp(`- ${k}:[ \\t]*(.*)`)) || [])[1] || '').trim();
    if (i < 0 || it[i - 1] !== 'x') { P.push(`item não aprovado: "${nome}"`); continue; }
    const tr = chave(v('trecho'));
    if (!tr || pal(tr).length < Math.min(3, pal(texto).length) && !frases(texto).some(f => chave(f) === tr)) P.push(`"${nome}": copie um trecho do roteiro`);
    else if (!(' ' + T + ' ').includes(' ' + tr + ' ')) P.push(`"${nome}": o trecho citado não está no roteiro atual`);
    if (v('prova').length < 30) P.push(`"${nome}": diga por que passa`);
    else provas.push(chave(v('prova')));
  }
  if (new Set(provas).size < provas.length) P.push('há provas repetidas: cada item pede a sua');
  if (pal(texto).length >= 60) {
    const antigas = versoes(pasta).slice(0, -1).map(chave), L = tabela(o['O que reprovei e reescrevi']);
    const boas = L.filter(l => l.length > 2 && pal(l[0]).length > 1 && antigas.some(a => a.includes(chave(l[0]))) && !T.includes(chave(l[0])) && T.includes(chave(l[1])) && l[2].length > 14);
    if (boas.length < 3) P.push(`"O que reprovei e reescrevi" tem ${boas.length} linha(s) válida(s) de 3: "Antes" de uma versão guardada em roteiro/, "Depois" no texto atual e o porquê`);
  }
  return P;
}
module.exports = { ITENS, medir, escrever, faltas, guardarVersao, versoes, ARQ };
