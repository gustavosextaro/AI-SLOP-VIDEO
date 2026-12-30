/* As peças da história: quem, o que aperta, o que se perde, onde. Servem para a skill não contar sempre a mesma.
   Cada uma tem um tipo desta lista, que a memória da pessoa guarda, e uma frase livre. */
const { pal, partes, limpa } = require('./texto');
const APERTO = {
  'acaba': 'derrete, esvazia, apaga, gasta', 'cresce': 'incha, transborda, ocupa', 'fila': 'chega a vez, um por um', 'dívida': 'cobra, acumula, tem de devolver',
  'desgaste': 'cada uso custa e só restam alguns', 'chega perto': 'algo ou alguém se aproxima', 'segredo': 'está quase sendo descoberto', 'disputa': 'outro vai conseguir antes', 'teimosia': 'quanto mais tenta, pior fica', 'hora marcada': 'dia ou hora certa',
};
const AMEACA = {
  'lugar': 'ter de ir embora, ser expulso', 'separação': 'perder alguém ou ser levado', 'corpo': 'mudar de forma, tamanho, voz', 'memória': 'esquecer ou ser esquecido', 'ofício': 'perder o que sabe fazer',
  'vergonha': 'ser visto como é', 'objeto': 'perder uma coisa única', 'liberdade': 'ficar preso a algo', 'amizade': 'estragar um vínculo', 'escolha errada': 'conseguir o que queria e não querer mais',
};
/* o que todo mundo põe primeiro. Uma pode ser boa; juntas, são sempre a mesma história */
const GASTAS = {
  'avó ou velho sábio': /^(avo|avos|vo|vovo|bisavo|anciao|ancia)$/, 'prefeito ou rei': /^(prefeit[oa]|rei|rainha|governador[a]?)$/, 'ofício de vila': /^(padeir[oa]|carteir[oa]|ferreir[oa])$/,
  'sino': /^(sinos?|badaladas?|campanario)$/, 'relógio': /^(relogios?|ponteiros?)$/, 'expulsão da cidade': /^(expuls\w+|exilad\w+|exilio)$/,
};
/* as peças dos exemplos de referencias/historia.md: exemplo não é molde */
const EXEMPLOS = [
  { titulo: 'exemplo do elevador, na skill', elenco: ['ascensorista', 'encanadora'], aperto: 'cresce', ameaca: 'vergonha' },
  { titulo: 'exemplo do mergulhador, na skill', elenco: ['mergulhador', 'polvo'], aperto: 'acaba', ameaca: 'ofício' },
];
const CAMPO = 'Peças';
const modelo = () => ['elenco', 'aperto', 'ameaça', 'lugar'].map(k => `- ${k}: `).join('\n') + '\n';
const dica = `Elenco: só o papel de cada um, separado por vírgula. Aperto e ameaça: um tipo da lista, dois-pontos e a frase desta história.
     Aperto: ${Object.keys(APERTO).join(', ')}.
     Ameaça: ${Object.keys(AMEACA).join(', ')}.`;
const lista = (v, T) => { const k = pal(v.split(/[:,(]/)[0]).join(' '); return Object.keys(T).find(t => pal(t).join(' ') === k); };
function ler(historiaMd) {
  const t = partes(historiaMd)[CAMPO];
  if (t === undefined) return null;
  const v = k => { const l = t.split('\n').find(l => pal(l.split(':')[0]).join(' ') === pal(k).join(' ')) || ''; return l.slice(l.indexOf(':') + 1).trim(); };
  return { elenco: v('elenco').split(',').map(s => limpa(s)).filter(Boolean), aperto: v('aperto'), ameaca: v('ameaça'), lugar: v('lugar') };
}
const resumo = p => p && { elenco: p.elenco, aperto: lista(p.aperto, APERTO) || '', ameaca: lista(p.ameaca, AMEACA) || '', lugar: p.lugar.slice(0, 80) };
function gastas(texto, pedido = '') {
  const w = new Set(pal(texto)), q = pal(pedido);
  return Object.entries(GASTAS).filter(([, r]) => [...w].some(x => r.test(x)) && !q.some(x => r.test(x))).map(([k]) => k);
}
const papel = s => pal(s).filter(w => w.length > 3 && !/^(menin|mulher|homem|velh|jovem|outr|pequen|dona?$)/.test(w));
/* recentes: [{ titulo, pecas }] da memória. O que a pessoa pediu não conta como repetição */
function medir({ historiaMd, texto, pedido, recentes = [] }) {
  const p = ler(historiaMd), R = [];
  if (!p) return R;
  const r = resumo(p), P = pal(pedido);
  R.push([p.elenco.length > 0 && !!r.aperto && !!r.ameaca && p.lugar.length > 3, 'peças declaradas', !p.elenco.length || p.lugar.length <= 3 ? '"Peças": preencha elenco e lugar' : !r.aperto ? `"aperto" precisa começar com um tipo: ${Object.keys(APERTO).join(', ')}` : !r.ameaca ? `"ameaça" precisa começar com um tipo: ${Object.keys(AMEACA).join(', ')}` : `${r.aperto} e ${r.ameaca}`]);
  const g = gastas([texto, p.elenco.join(' '), p.aperto, p.ameaca, p.lugar].join(' '), pedido);
  R.push([g.length < 2, 'sem o elenco de sempre', g.length < 2 ? (g[0] ? `só ${g[0]}` : 'nenhuma peça gasta') : `juntas viram a história que todo mundo recebe: ${g.join(', ')}. Fique com no máximo uma`]);
  const meu = new Set(p.elenco.flatMap(papel)), rep = [];
  for (const v of [...recentes.filter(v => v.pecas), ...EXEMPLOS.map(e => ({ titulo: e.titulo, pecas: e }))]) {
    const iguais = v.pecas.elenco.filter(x => papel(x).some(w => meu.has(w) && !P.includes(w)));
    if (iguais.length) rep.push(`elenco (${iguais.join(', ')}) de "${v.titulo}"`);
    if (r.aperto && r.aperto === v.pecas.aperto && r.ameaca === v.pecas.ameaca) rep.push(`mesmo aperto e mesma ameaça (${r.aperto}, ${r.ameaca}) de "${v.titulo}"`);
  }
  const ult = recentes.filter(v => v.pecas).slice(0, 2);
  for (const k of ['aperto', 'ameaca']) { const v = ult.find(v => r[k] && v.pecas[k] === r[k]); if (v) rep.push(`${k === 'aperto' ? 'aperto' : 'ameaça'} (${r[k]}) de "${v.titulo}"`); }
  R.push([!rep.length, 'peças novas', rep.length ? `repete ${[...new Set(rep)].join('; ')}. Troque, ou escreva "- série: nome" em direcao.md` : 'nenhuma repetida dos vídeos recentes nem dos exemplos']);
  return R;
}
module.exports = { CAMPO, modelo, dica, ler, resumo, gastas, medir, APERTO, AMEACA };
