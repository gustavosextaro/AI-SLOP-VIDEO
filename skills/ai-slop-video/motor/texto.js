/* Contas com o texto do roteiro, usadas pela lista de reprovação e pelas etapas. */
const limpa = s => String(s || '').replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
/* só palavras, sem acento, sem pontuação: trocar uma vírgula não conta como texto novo */
const pal = s => limpa(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const chave = s => pal(s).join(' ');
const frases = s => limpa(s).split(/(?<=[.!?…]["”»]?)\s+/).filter(f => pal(f).length);
/* posição, em 0..1, da palavra em que "trecho" começa; -1 se não existe */
function onde(texto, trecho, depois = 0) {
  const T = pal(texto), q = pal(trecho);
  if (!q.length) return -1;
  for (let i = Math.floor(depois * T.length); i + q.length <= T.length; i++) if (q.every((w, k) => T[i + k] === w)) return i / T.length;
  return -1;
}
/* nomes próprios: maiúscula no meio da frase */
const nomes = s => [...new Set(frases(s).flatMap(f => (f.replace(/^["“'—–\-\s]+/, '').split(/\s+/).slice(1).join(' ').match(/(?<![.!?:]\s*["“]?)\p{Lu}\p{Ll}{2,}/gu) || [])))];
/* texto de cada parte "## Título" de um .md, sem os comentários */
function partes(md) {
  const o = {};
  for (const p of String(md).replace(/<!--[\s\S]*?-->/g, '').split(/^## +/m).slice(1)) o[p.split('\n')[0].trim()] = p.split('\n').slice(1).join('\n').trim();
  return o;
}
const tabela = s => String(s || '').split('\n').filter(l => /^\|/.test(l) && !/^\|[\s|:-]+$/.test(l)).slice(1).map(l => l.replace(/\\\|/g, '\u0001').split('|').slice(1, -1).map(x => x.replace(/\u0001/g, '|').trim()));
module.exports = { limpa, pal, chave, frases, onde, nomes, partes, tabela };
