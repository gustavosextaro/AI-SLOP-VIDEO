/* A TRILHA por clima (trilha.json): um trecho a cada mudança de sentimento, silêncios de propósito, e o tema do começo de volta no fim.
   Cada trecho toca um arquivo de PASTA/musica/ ou, sem arquivo, é composto pelo próprio motor, de graça. */
const fs = require('fs'), path = require('path');
const CLIMAS = ['curiosa', 'alegre', 'misteriosa', 'tensa', 'correria', 'vilao', 'triste', 'aventura', 'heroica', 'calma', 'tensao', 'susto', 'silencio', 'revelacao'];
/* os quatro últimos são de terror. tensao: grave e corda que sobe. susto: pancada e cordas desafinadas que morrem. silencio: quase nada, só o lugar respirando. revelacao: coro baixo e o tema lento */
const DO_TERROR = CLIMAS.slice(-4);
const DIZ = { curiosa: 'playful curious pizzicato strings and light woodwinds, sneaky, mid tempo', alegre: 'bright cheerful ukulele, hand claps and glockenspiel, upbeat', misteriosa: 'mysterious celesta and low strings, sparse, slow', tensa: 'tense ticking ostinato, low strings pulsing, rising', correria: 'fast comedic chase, staccato strings and snare, frantic', vilao: 'pompous villain march, low brass and timpani, sly', triste: 'soft sad solo piano, intimate, slow', aventura: 'adventurous orchestral with driving drums, hopeful', heroica: 'triumphant orchestral theme, brass and choir, big finish', calma: 'warm gentle acoustic guitar and soft pads', tensao: 'horror tension, low drone, slow rising dissonant strings, distant heartbeat, no melody', susto: 'horror stinger, sudden orchestral hit, screeching string cluster decaying into nothing', silencio: 'near silence, empty room tone, faint low rumble, one distant detuned bell', revelacao: 'dark slow reveal, low choir and lone detuned piano, sorrowful, dread' };
/* os sons que um efeito pode pedir saem do próprio motor de som: só entram os que funcionam sem nota escolhida. A lista não fica velha */
const EFEITOS = [...new Set([...fs.readFileSync(path.join(__dirname, 'livre/audio.js'), 'utf8').matchAll(/^\s*(?:a\.)?(\w+)(?: = )?\(r, o = \{\}\)/gm)].map(m => m[1]))].sort();
const ler = pasta => { const f = path.join(pasta, 'trilha.json'); if (!fs.existsSync(f)) return null; try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { throw Error(`trilha.json está com erro de escrita: ${e.message}`); } };
/* primeira versão, pelas posições de sempre. Quem dirige acerta os planos e os climas */
const ARCO = {
  comedia: { longo: [[0, 'curiosa', 'tema'], [0.28, 'alegre', 'meio'], [0.45, 'vilao', 'vilao'], [0.6, 'tensa', 'aperto'], [0.72, 'heroica', 'virada'], [0.88, 'curiosa', 'tema']], curto: [0, 3, 4, 5] },
  terror: { longo: [[0, 'misteriosa', 'tema'], [0.26, 'tensao', 'aperto'], [0.52, 'silencio', 'vazio'], [0.6, 'susto', 'susto'], [0.74, 'revelacao', 'virada'], [0.9, 'misteriosa', 'tema']], curto: [0, 1, 3, 5] },
};
function modelo(L, genero = 'comedia') {
  const n = L.length, A = ARCO[genero] || ARCO.comedia, mudo = L.filter((l, i) => !l.fala && i < n - 1).map(l => ({ de: 'p' + l.n, ate: 'p' + l.n })), C = n < 14 ? A.curto.map(i => A.longo[i]) : A.longo, U = [];
  for (const [u, clima, peca] of C) { const i = Math.min(n - 1, Math.round(u * (n - 1))); if (!U.length || i > U.at(-1).i) U.push({ i, clima, peca }); } // vídeo de poucos planos: dois trechos não começam no mesmo
  if (genero === 'terror' && mudo.length) { const j = L.findLastIndex((l, i) => !l.fala && i < n - 1) + 1, k = U.findIndex(u => u.clima === 'susto'); if (k > 0 && j > U[k - 1].i && (k + 1 >= U.length || j < U[k + 1].i)) U[k].i = j; } // o susto entra logo depois do silêncio do roteiro
  if (U.length > 1 && U.at(-1).peca !== U[0].peca) Object.assign(U.at(-1), { clima: U[0].clima, peca: U[0].peca });
  return { trechos: U.map(({ i, clima, peca }, k) => ({ de: 'p' + L[i].n, ate: 'p' + L[k + 1 < U.length ? U[k + 1].i - 1 : n - 1].n, clima, peca, ...(k && k === U.length - 1 ? { volta: true } : {}) })), silencios: mudo.slice(0, 3), efeitos: [] };
}
/* P: planos com { id, a, b }. Devolve { problemas, pecas } */
function conferir(t, P, pasta) {
  const E = [], pos = new Map(P.map((p, i) => [p.id, i])), T = t?.trechos || [], D = P.length ? P.at(-1).b : 0, certo = (x, k) => { if (!pos.has(x[k])) { E.push(`trilha.json: "${k}": "${x[k]}" não é um plano (p1 a p${P.length})`); return false; } return true; };
  if (!T.length) return { problemas: ['trilha.json não tem "trechos"'], pecas: [] };
  const bons = T.filter(x => certo(x, 'de') & certo(x, 'ate')); bons.forEach((x, i) => { if (pos.get(x.ate) < pos.get(x.de)) E.push(`trilha.json: o trecho ${i + 1} termina antes de começar`); if (i && pos.get(x.de) <= pos.get(bons[i - 1].ate)) E.push(`trilha.json: o trecho ${i + 1} começa em cima do anterior`); if (!CLIMAS.includes(x.clima)) E.push(`trilha.json: clima "${x.clima}" não existe. Há: ${CLIMAS.join(', ')}`); if (i && x.clima === bons[i - 1].clima) E.push(`trilha.json: os trechos ${i} e ${i + 1} têm o mesmo clima: junte os dois`); if (!/^[a-z0-9-]+$/.test(x.peca || '')) E.push(`trilha.json: o trecho ${i + 1} precisa de "peca" (letras minúsculas): o nome do arquivo em musica/`); });
  const pede = D > 90 ? 5 : D > 45 ? 4 : D > 15 ? 3 : 2; if (T.length < pede) E.push(`trilha.json: ${T.length} trecho(s) em ${D.toFixed(0)} s; um por mudança de clima dá pelo menos ${pede}`); if (T.length > 2 && !(T.at(-1).volta && T.at(-1).peca === T[0].peca)) E.push('trilha.json: o tema do começo precisa voltar no fim (mesma "peca" do primeiro trecho e "volta": true)');
  const S = (t.silencios || []).filter(x => certo(x, 'de') & certo(x, 'ate')); if (D > 25 && !S.length) E.push('trilha.json: nenhum silêncio. Pare a música antes da melhor piada ou no susto'); for (const x of S) { const d = P[pos.get(x.ate)].b - P[pos.get(x.de)].a; if (d > 4.5) E.push(`trilha.json: o silêncio de ${x.de} a ${x.ate} dura ${d.toFixed(1)} s (até 4,5)`); }
  for (const e of t.efeitos || []) if (!/^p\d+(:\d+%)?$/.test(e.em || '') || !pos.has(e.em.split(':')[0])) E.push(`trilha.json: efeito em "${e.em}": use p7 ou p7:40%`);
  for (const e of t.efeitos || []) if (!EFEITOS.includes(e.som)) E.push(`trilha.json: o som "${e.som}" (em ${e.em}) não existe. Há: ${EFEITOS.join(', ')}`);
  const pecas = new Map(); if (!E.length) for (const x of T) { const d = P[pos.get(x.ate)].b - P[pos.get(x.de)].a, q = pecas.get(x.peca) || { peca: x.peca, clima: x.clima, segundos: 0 }; q.segundos = Math.max(q.segundos, d); q.pedido = x.pedido || q.pedido || DIZ[x.clima]; pecas.set(x.peca, q); }
  return { problemas: E, pecas: [...pecas.values()].map(q => ({ ...q, segundos: Math.ceil(q.segundos + 2), arquivo: pasta ? arquivoDe(pasta, q.peca) : null })) };
}
const arquivoDe = (pasta, peca) => ['mp3', 'wav', 'm4a'].map(e => `${peca}.${e}`).find(f => fs.existsSync(path.join(pasta, 'musica', f))) || null;
/* o que vai para a página: cada trecho já com o arquivo, se existe */
const paraCena = pasta => { const t = ler(pasta); return t && { ...t, trechos: (t.trechos || []).map(x => ({ ...x, arquivo: arquivoDe(pasta, x.peca) })) }; };
/* em que segundo cada efeito toca. P: planos com { id, a, b } */
const instantes = (t, P) => ((t && t.efeitos) || []).flatMap(e => { const [id, pc] = String(e.em || '').split(':'), p = P.find(x => x.id === id); return p ? [{ som: e.som, em: e.em, t: p.a + (p.b - p.a) * (parseFloat(pc || '0') / 100) }] : []; });
module.exports = { instantes, CLIMAS, DO_TERROR, EFEITOS, ler, modelo, conferir, arquivoDe, paraCena };
