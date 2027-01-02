/* QUAL BONECO DE BLOCO. Dois visuais, cada um com nome:
   roblox      (padrão) o estilo Roblox: cabeça pequena e lisa, corpo em blocos retos, roupa impressa, rosto chapado. Travado em motor/livre/roblox
   articulado  os "bonecos articulados": cabeça grande, cotovelo e joelho que dobram, dedos, roupa em volume. Só sai pelo nome
   Projeto sem o campo "visual" é de antes desta escolha e continua articulado. */
const ESTILOS = { roblox: 'estilo Roblox', articulado: 'bonecos articulados' };
const limpa = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const ROBLOX = /\brobl[oou]?[xks]{1,2}\b|\brobloxian/, ARTICULADO = /\b(bonec\w*|boneq\w*|personage\w*|estilo|visual)\b[^.,;!?]{0,24}\barticulad[oa]s?\b/, SEM = /\b(sem|nada|menos|exceto|nao( \w+)?)( (o|a|os|as|no|na|do|de|em|e|um|ser|seja|usar|com|que|estilo|visual|tipo|jeito|cara|look|bonecos?|nada))* $/;
const BLOCOS = /\b(bonec\w*|boneq\w*|personage\w*|pessoas?|gente|figuras?)\b[^.,;!?]{0,24}\bblo(co|quinho)s?\b|\bblo(co|quinho)s?\b[^.,;!?]{0,12}\b(bonec\w*|personage\w*)\b|\bestilo (de |dos )?(jogos? de )?blocos\b|\bbloc?ky (style|characters?|people)\b|\bblock (style|characters?|people)\b|\b(personajes?|munecos?) de bloques?\b/;
/* diz a palavra sem negar: "nada de Roblox" não é um pedido de Roblox */
const diz = (t, re) => { const g = new RegExp(re.source, 'g'); let m; while ((m = g.exec(t))) if (!SEM.test(t.slice(0, m.index))) return true; return false; };
/* o que o texto da pessoa pede: { roblox, articulado, blocos } */
const noTexto = pedido => { const t = limpa(pedido); return { roblox: diz(t, ROBLOX), articulado: diz(t, ARTICULADO), blocos: diz(t, BLOCOS), negaRoblox: ROBLOX.test(t) && !diz(t, ROBLOX) }; };
/* decide, ou para com a razão. Nunca troca de estilo calado. assunto: a palavra Roblox é o tema do vídeo, não o desenho */
function escolher(pedido, { estilo, blocos = false, outroCaminho = null, assunto = false } = {}) {
  const q = noTexto(pedido); if (assunto) q.roblox = false;
  if (estilo !== undefined && !ESTILOS[estilo]) throw Error(`--estilo-blocos "${estilo}" não existe. Há: ${Object.keys(ESTILOS).join(', ')}`);
  if (q.roblox && estilo === 'articulado') throw Error('o pedido diz Roblox, e --estilo-blocos articulado é outro desenho. Tire a opção para usar o estilo Roblox, ou, se Roblox for só o assunto do vídeo, acrescente --roblox-e-assunto');
  if (q.roblox && q.articulado && !estilo) throw Error('o pedido diz Roblox e também "articulado", que são dois desenhos. Escolha com --estilo-blocos roblox ou --estilo-blocos articulado --roblox-e-assunto');
  const querBlocos = blocos || !!estilo || q.roblox || q.blocos;
  if (querBlocos && !blocos && outroCaminho) { if (q.roblox || estilo) throw Error(`${estilo ? '--estilo-blocos' : 'o pedido diz Roblox, e esse estilo'} só existe nas histórias em blocos: ${outroCaminho} faria outro desenho. Troque por --blocos (fato real entra na história, com fonte em fontes.md)${estilo ? '' : ', ou, se Roblox for só o assunto do vídeo, acrescente --roblox-e-assunto'}`); return { blocos: false, visual: null, porque: null }; }
  if (!querBlocos) return { blocos: false, visual: null, porque: null };
  if (q.negaRoblox && !estilo && !q.articulado) throw Error('o pedido fala em Roblox para dizer que NÃO quer esse estilo. Diga qual: --estilo-blocos articulado, ou crie o vídeo sem --blocos');
  const visual = estilo || (q.articulado ? 'articulado' : 'roblox');
  return { blocos: true, visual, porque: estilo ? 'pela opção --estilo-blocos' : q.roblox ? 'porque o pedido diz Roblox' : q.articulado ? 'porque o pedido diz articulado' : 'o padrão dos bonecos de bloco' };
}
const doProjeto = c => (c && c.estilo === 'blocos' ? c.visual || 'articulado' : null);
/* projeto mexido à mão: o pedido diz Roblox e o desenho é outro */
function aviso(c) { if (!c || c.robloxEAssunto || !noTexto(c.pedido).roblox || doProjeto(c) === 'roblox') return null; return `o pedido diz Roblox, mas este projeto desenha ${doProjeto(c) ? ESTILOS.articulado : 'outro estilo'}. Para o estilo Roblox, crie o projeto com novo.js --blocos. Se Roblox é só o assunto, ponha "robloxEAssunto": true em projeto.json`; }
module.exports = { ESTILOS, noTexto, escolher, doProjeto, aviso };
