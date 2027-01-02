/* FATIAS: separa cena.js em "o que é deste plano" e "o que é de todos". Serve para refazer só o pedaço do render que mudou
   e para a régua saber quantos planos mudaram. Na dúvida, a linha conta como de todos: refazer demais é seguro, refazer de menos não. */
const fs = require('fs'), path = require('path'), { sha } = require('../padroes');
/* tira "  chave: {...}," do objeto do vídeo, se ela aparece uma vez só. Devolve [texto sem ela, o que saiu] */
function corta(s, chave) {
  const L = [...s.matchAll(new RegExp('^ {2}' + chave + ':\\s*([{\\[(a-z])', 'gm'))]; if (L.length !== 1) return [s, ''];
  const a = L[0].index; let n = 0, asp = null, i = a + L[0][0].length - 1;
  for (; i < s.length; i++) { const c = s[i]; if (asp) { if (c === '\\') i++; else if (c === asp) asp = null; continue; } if (c === "'" || c === '"' || c === '`') asp = c; else if ('{[('.includes(c)) n++; else if ('}])'.includes(c)) { if (!n) break; n--; } else if (c === ',' && !n) break; }
  return asp || n ? [s, ''] : [s.slice(0, a) + s.slice(i), s.slice(a, i)];
}
/* V: projeto montado. Devolve { resto, planos: { p1: impressão digital } } */
function fatias(V) {
  const F = V.fontesPlano || {}; let s = fs.readFileSync(path.join(V.pasta, 'cena.js'), 'utf8'), leg; for (const f of Object.values(F)) s = s.split(f).join('');
  [s, leg] = corta(s, 'legendaY'); [s] = corta(s, 'efeitos'); // efeito sonoro não muda a imagem
  /* declarações na coluna 0: const, function e class viram peças com nome. let, desestruturação e o que não se entende ficam com todos */
  const blocos = []; for (const l of s.split('\n')) { if (/^[^\s})\];/]/.test(l) || !blocos.length) blocos.push(l); else blocos[blocos.length - 1] += '\n' + l; }
  const pecas = [], geral = [];
  for (const b of blocos) { if (/^(const\s+[A-Za-z_$]|function\*?\s+\w|async function\s+\w|class\s+\w)/.test(b)) { const nomes = new Set([(b.match(/^(?:const|function\*?|async function|class)\s+([\w$]+)/) || [])[1], ...(b.startsWith('const') ? [...b.matchAll(/([A-Za-z_$][\w$]*)\s*=(?![=>])/g)].map(m => m[1]) : [])]); pecas.push({ b, nomes }); } else geral.push(b); }
  const palavras = x => new Set(x.match(/[A-Za-z_$][\w$]*/g) || []), usa = x => { const dentro = new Set(), fila = [x]; while (fila.length) { const w = palavras(fila.pop()); for (const p of pecas) if (!dentro.has(p) && [...p.nomes].some(n => w.has(n))) { dentro.add(p); fila.push(p.b); } } return pecas.filter(p => dentro.has(p)).map(p => p.b); };
  const topo = geral.join('\n'), resto = sha([topo, ...usa(topo)].join('\n')), y = id => (leg.match(new RegExp('\\b' + id + '\\s*:\\s*([\\d.]+)')) || [])[1] || '', simples = !leg || /^ {2}legendaY:\s*\{[\s\w:.,]*\}$/.test(leg.replace(/\/\/.*$/gm, ''));
  return { resto: simples ? resto : sha(resto + leg), planos: Object.fromEntries(Object.entries(F).map(([id, f]) => [id, sha([f, y(id), ...usa(f)].join('\n')).slice(0, 16)])) };
}
module.exports = { fatias, corta };
