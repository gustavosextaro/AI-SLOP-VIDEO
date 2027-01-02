/* Portões das histórias em blocos, antes de gastar o computador. */
const path = require('path'), vigia = require('./vigia'), regua = require('./regua'), personagem = require('./personagem'), trilha = require('./trilha');
const cmd = (...a) => require('../scripts/comum').cmd(...a);
/* P dos planos com tempo, sem abrir navegador */
function planosComTempo(pasta) { const r = require('./ritmo'), w = require('./tempo').limparPalavras(r.alinhamento(pasta)), L = (require('./planos').ler(pasta) || { L: [] }).L; return require('./cortes').cortar(w, L, Math.ceil((w.at(-1).end + r.RESPIRO) * 30) / 30); }
function faltas(pasta, rascunho = false) {
  const P = personagem.faltas(pasta).map(x => [x, cmd('personagem.js', 'conferir', Object.keys(personagem.usados(pasta))[0])]); let L = []; try { L = planosComTempo(pasta); } catch (e) { return [...P, [e.message, cmd('etapa.js', pasta)]]; }
  const t = trilha.ler(pasta); if (t) for (const x of trilha.conferir(t, L, pasta).problemas) P.push([x, cmd('musica.js', pasta)]); else if (!rascunho) P.push(['falta trilha.json: a música por clima', cmd('musica.js', pasta, '--criar')]);
  const v = vigia.faltas(pasta); for (const x of v) P.push([x, cmd('vigia.js', pasta)]); if (!rascunho && !v.length) for (const x of regua.faltas(pasta)) P.push([x, /^regua\.md: /.test(x) && !/corrija e compare/.test(x) ? `abra saida/regua/comparar.png e preencha ${path.join(pasta, 'regua.md')}` : cmd('regua.js', pasta)]); return P;
}
function exigir(pasta, rascunho) { const F = faltas(path.resolve(pasta), rascunho); if (F.length) throw Error(`antes ${rascunho ? 'do rascunho' : 'do render final'} falta:\n  - ${F.slice(0, 12).map(f => f[0]).join('\n  - ')}\n\nPróximo passo:\n  ${[...new Set(F.map(f => f[1]))].slice(0, 3).join('\n  ')}`); }
module.exports = { faltas, exigir, planosComTempo };
