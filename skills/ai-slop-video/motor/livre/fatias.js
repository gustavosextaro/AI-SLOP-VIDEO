/* FATIAS: separa cena.js em "o que é deste plano" e "o que é de todos". Serve para refazer só o pedaço do render que mudou
   e para a régua saber quantos planos mudaram. Na dúvida, a linha conta como de todos: refazer demais é seguro, refazer de menos não. */
const fs = require('fs'), path = require('path'), { sha } = require('../padroes');
/* onde começa cada chave de cima do objeto de palco.blocos({ ... }), tudo numa linha ou uma por linha. Devolve { chave: [início, fim] } */
function chaves(s) {
  const m = s.match(/palco\.blocos\(\s*\{/); if (!m) return {}; const o = {}; let i = m.index + m[0].length, n = 0, asp = null, ini = i;
  const fecha = f => { const t = s.slice(ini, f), k = t.replace(/^(\s|\/\/.*(\n|$)|\/\*[\s\S]*?\*\/)*/, ''), c = k.match(/^['"]?([\w$]+)['"]?\s*:/); if (c) o[c[1]] = o[c[1]] ? null : [ini + t.length - k.length, f]; };
  for (; i < s.length; i++) { const c = s[i]; if (asp) { if (c === '\\') i++; else if (c === asp) asp = null; continue; } if (c === '/' && s[i + 1] === '/') { i = s.indexOf('\n', i); if (i < 0) return {}; continue; } if (c === "'" || c === '"' || c === '`') asp = c; else if ('{[('.includes(c)) n++; else if ('}])'.includes(c)) { if (!n) { fecha(i); return o; } n--; } else if (c === ',' && !n) { fecha(i); ini = i + 1; } }
  return {};
}
/* tira "chave: {...}," do objeto do vídeo, se ela aparece uma vez só. Devolve [texto sem ela, o que saiu] */
function corta(s, chave) {
  const q = chaves(s)[chave]; if (!q) return [s, '']; const fim = q[1] + (s.slice(q[1]).match(/^,?[ \t]*\n?[ \t]*/) || [''])[0].length;
  return [s.slice(0, q[0]) + s.slice(fim), s.slice(q[0], q[1])];
}
/* V: projeto montado. Devolve { resto, planos: { p1: impressão digital } } */
function fatias(V) {
  const F = V.fontesPlano || {}; let s = fs.readFileSync(path.join(V.pasta, 'cena.js'), 'utf8'), leg; for (const f of Object.values(F)) s = s.split(f).join('');
  [s, leg] = corta(s, 'legendaY'); [s] = corta(s, 'efeitos'); [s] = corta(s, 'trilha'); [s] = corta(s, 'capa'); // som e capa não mudam a imagem do vídeo
  /* declarações na coluna 0: const, function e class viram peças com nome. let, desestruturação e o que não se entende ficam com todos */
  const blocos = []; for (const l of s.split('\n')) { if (/^[^\s})\];/]/.test(l) || !blocos.length) blocos.push(l); else blocos[blocos.length - 1] += '\n' + l; }
  const pecas = [], geral = [];
  for (const b of blocos) { if (/^(const\s+[A-Za-z_$]|function\*?\s+\w|async function\s+\w|class\s+\w)/.test(b)) { const nomes = new Set([(b.match(/^(?:const|function\*?|async function|class)\s+([\w$]+)/) || [])[1], ...(b.startsWith('const') ? [...b.matchAll(/([A-Za-z_$][\w$]*)\s*=(?![=>])/g)].map(m => m[1]) : [])]); pecas.push({ b, nomes }); } else geral.push(b); }
  const palavras = x => new Set(x.match(/[A-Za-z_$][\w$]*/g) || []), usa = x => { const dentro = new Set(), fila = [x]; while (fila.length) { const w = palavras(fila.pop()); for (const p of pecas) if (!dentro.has(p) && [...p.nomes].some(n => w.has(n))) { dentro.add(p); fila.push(p.b); } } return pecas.filter(p => dentro.has(p)).map(p => p.b); };
  const topo = geral.join('\n'), resto = sha([topo, ...usa(topo)].join('\n')), y = id => (leg.match(new RegExp('\\b' + id + '\\s*:\\s*([\\d.]+)')) || [])[1] || '', simples = !leg || /^legendaY:\s*\{[\s\w:.,]*\}$/.test(leg.replace(/\/\/.*$/gm, ''));
  return { resto: simples ? resto : sha(resto + leg), planos: Object.fromEntries(Object.entries(F).map(([id, f]) => [id, sha([f, y(id), ...usa(f)].join('\n')).slice(0, 16)])) };
}
module.exports = { fatias, corta };
