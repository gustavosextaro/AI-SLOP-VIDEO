/* BLOCOS, a ficha de um personagem: listas fechadas e limites. Serve no navegador e no Node (personagem.js confere com isto). */
const LISTAS = {
  corpo: ['normal', 'crianca', 'forte', 'magro', 'baixo', 'alto', 'idoso', 'largo'],
  cabelo: ['careca', 'curto', 'espetado', 'cacheado', 'black', 'longo', 'rabo', 'coque', 'tigela', 'moicano', 'trancas', 'topete', 'calvo'],
  roupa: ['camiseta', 'listrada', 'camisa', 'casaco', 'vestido', 'avental', 'macacao', 'terno', 'colete', 'sueter', 'tunica'],
  calca: ['longa', 'curta', 'saia'],
  chapeu: ['', 'bone', 'cartola', 'palha', 'capacete', 'coroa', 'gorro', 'cozinheiro', 'boina', 'faixa', 'quepe'],
  barba: ['', 'cheia', 'cavanhaque', 'longa'],
  acessorios: ['cachecol', 'mochila', 'capa', 'gravata', 'laco', 'brinco', 'bolsa', 'medalha', 'suspensorio', 'luvas', 'cinto'],
  estampa: ['', 'bolinha', 'xadrez', 'listra', 'raio', 'estrela', 'coracao', 'numero'],
};
const FAIXAS = { olhosTam: [0.7, 1.3], olhosLonge: [0.7, 1.3], sobrancelhaGrossa: [0.4, 2.5] };
const CAMPOS = ['nome', 'quem', 'pele', 'corpo', 'cabelo', 'roupa', 'calca', 'sapato', 'chapeu', 'barba', 'bigode', 'oculos', 'sardas', 'cilios', 'olhos', 'olhosTam', 'olhosLonge', 'sobrancelha', 'sobrancelhaGrossa', 'traco', 'acessorios', 'semente', 'rugas'];
/* ESTILO ROBLOX: corpo, rosto e mão são um só para todo mundo. Estes campos não existem nele */
const ROBLOX = { corpo: ['normal'], barba: ['', 'cheia', 'rala'] }, SO_ARTICULADO = { olhos: 'os olhos', olhosTam: 'o tamanho dos olhos', olhosLonge: 'a distância dos olhos', sobrancelhaGrossa: 'a grossura da sobrancelha', traco: 'o traço do rosto', sardas: 'as sardas' };
const HEX = /^#[0-9a-f]{6}$/i;
function problemas(f, nome = f?.nome || 'sem nome', visual = 'articulado') {
  const P = [], diz = m => P.push(`personagem "${nome}": ${m}`), rbx = visual === 'roblox', lista = (campo, v, k = campo) => { const L = (rbx && ROBLOX[k]) || LISTAS[k]; if (v !== undefined && !L.includes(v)) diz(rbx && k === 'corpo' ? `no estilo Roblox todo corpo tem as mesmas medidas: tire corpo "${v}". Para criança ou gigante, use o tamanho inteiro em K.ator (e: 0.7)` : `${campo} "${v}" não existe. Há: ${L.filter(Boolean).join(', ')}`); }, cor = (campo, v, pede) => { if (v === undefined ? pede : !HEX.test(v)) diz(`${campo} precisa ser uma cor #rrggbb`); };
  if (!f || typeof f !== 'object') return [`personagem "${nome}": ficha vazia`];
  for (const k of Object.keys(f)) if (!CAMPOS.includes(k)) diz(`"${k}" não faz parte da ficha. Campos: ${CAMPOS.join(', ')}`);
  if (rbx) { for (const [k, q] of Object.entries(SO_ARTICULADO)) if (f[k] !== undefined) diz(`tire "${k}": no estilo Roblox o rosto é um só (${q})`); } else if (f.rugas !== undefined) diz('"rugas" é do estilo Roblox');
  cor('pele', f.pele, true); lista('corpo', f.corpo); lista('cabelo.tipo', f.cabelo?.tipo, 'cabelo'); cor('cabelo.cor', f.cabelo?.cor); lista('roupa.tipo', f.roupa?.tipo, 'roupa'); cor('roupa.cor', f.roupa?.cor, true); cor('roupa.cor2', f.roupa?.cor2); lista('roupa.estampa', f.roupa?.estampa, 'estampa');
  lista('calca.tipo', f.calca?.tipo, 'calca'); cor('calca.cor', f.calca?.cor); cor('sapato', f.sapato); lista('chapeu.tipo', f.chapeu?.tipo, 'chapeu'); cor('chapeu.cor', f.chapeu?.cor); lista('barba', f.barba); cor('olhos', f.olhos);
  cor('chapeu.cor2', f.chapeu?.cor2); cor('sobrancelha', f.sobrancelha); cor('traco', f.traco); for (const k of ['oculos', 'bigode']) if (f[k] !== undefined && f[k] !== true && f[k] !== false && !HEX.test(f[k])) diz(`${k} é true ou uma cor #rrggbb`);
  for (const a of f.acessorios || []) { lista('acessório', typeof a === 'string' ? a : a.tipo, 'acessorios'); if (a.cor) cor('acessório.cor', a.cor); }
  for (const [k, [a, b]] of Object.entries(FAIXAS)) if (f[k] !== undefined && !(f[k] >= a && f[k] <= b)) diz(`${k} vai de ${a} a ${b}`);
  return P;
}
/* o que faz alguém ser reconhecido de longe. Dois do elenco não podem ser iguais nisto */
const silhueta = f => [f.corpo || 'normal', f.cabelo?.tipo || 'curto', f.chapeu?.tipo || '', f.roupa?.tipo || 'camiseta', f.calca?.tipo || 'longa', f.barba || '', (f.acessorios || []).map(a => a.tipo || a).sort().join('+')];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), longe = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
function parecidos(elenco) {
  const L = Object.entries(elenco), P = [];
  L.forEach(([a, f], i) => L.slice(i + 1).forEach(([b, g]) => { const iguais = silhueta(f).filter((v, k) => v === silhueta(g)[k]).length, cor = longe(f.roupa.cor, g.roupa.cor); if (iguais >= 5 && cor < 90) P.push(`"${a}" e "${b}" se confundem (mesma silhueta e cor de roupa parecida): mude corpo, cabelo, chapéu ou cor`); }));
  return P;
}
/* a parte do guia (referencias/tecnicas/blocos.md) que lista a ficha. Sai daqui; um teste falha se o guia ficar para trás */
const EXEMPLO = { pele: '#c98f63', cabelo: { tipo: 'cacheado', cor: '#2c1a12' }, roupa: { tipo: 'colete', cor: '#8c3f35', cor2: '#efe6d4' }, calca: { tipo: 'longa', cor: '#3a4a44' }, sapato: '#2b2320', chapeu: { tipo: 'boina', cor: '#3a4a44' }, bigode: true, acessorios: [{ tipo: 'gravata', cor: '#d9a531' }, 'cinto'] };
const js = o => JSON.stringify(o).replace(/"(\w+)":/g, ' $1: ').replace(/"/g, "'").replace(/,(?=['{])/g, ', ').replace(/(['\]}e0-9])}/g, '$1 }').trim();
function guia() {
  const L = k => LISTAS[k].filter(Boolean).join(' '), f = k => FAIXAS[k].join(' a ');
  return `\`\`\`js
const elenco = {
  rui: {
${Object.entries(EXEMPLO).map(([k, v]) => `    ${k}: ${js(v)},`).join('\n')}
  },
};
\`\`\`
Só \`pele\` e \`roupa.cor\` são obrigatórias. Toda cor é \`#rrggbb\`. Nome errado para na hora, com a lista do que existe.

| Campo, nos dois estilos | Valores |
|---|---|
| \`cabelo: { tipo, cor }\` | ${L('cabelo')} |
| \`roupa: { tipo, cor, cor2, estampa }\` | ${L('roupa')}. \`cor2\` é a camisa de baixo, a gola ou a listra. \`estampa\`: ${L('estampa')} |
| \`calca: { tipo, cor }\` | ${L('calca')} |
| \`chapeu: { tipo, cor, cor2 }\` | ${L('chapeu')}. O cabelo se ajeita sozinho embaixo de qualquer um |
| \`barba\` · \`bigode\` · \`oculos\` | barba: ${ROBLOX.barba.filter(Boolean).join(' ')} no Roblox, ${L('barba')} no articulado. Os outros: \`true\` ou uma cor |
| \`acessorios\` | lista de nomes ou \`{ tipo, cor }\`: ${L('acessorios')} |
| \`sobrancelha\` · \`pele\` · \`sapato\` | cores |
| \`cilios\` | \`true\` |
| \`quem\` · \`semente\` | uma frase sobre a pessoa · um número que muda o desalinho do cabelo |

| Só no Roblox | |
|---|---|
| \`rugas\` | \`true\`: pessoa idosa |

| Só no articulado (no Roblox, corpo e rosto são um só, e o motor recusa) | |
|---|---|
| \`corpo\` | ${L('corpo')} |
| \`olhos\` · \`traco\` | cores. \`traco\` é o contorno do rosto |
| \`olhosTam\` · \`olhosLonge\` · \`sobrancelhaGrossa\` | números: ${f('olhosTam')} · ${f('olhosLonge')} · ${f('sobrancelhaGrossa')}. O normal é 1 |
| \`sardas\` | \`true\` |`;
}
module.exports = { LISTAS, ROBLOX, SO_ARTICULADO, CAMPOS, FAIXAS, EXEMPLO, guia, problemas, silhueta, parecidos };
