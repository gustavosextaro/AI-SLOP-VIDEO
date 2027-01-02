/* PERSONAGEM FIXO: a pessoa descreve, aprova a ficha olhando as fotos, e dali em diante ninguém o muda sem ela.
   Mora em ~/.ai-slop-video/personagens/NOME/: ficha.json, fotos/, aprovado.json. O projeto só guarda o nome e a impressão digital.
   Trava dupla: a ficha tem impressão digital, e o código que desenha o boneco também. Mudou qualquer um, o render para. */
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { PESSOAL } = require('./formatos'), { problemas } = require('./ficha'), { ESTILOS } = require('./estilo-blocos');
const CASA = path.join(PESSOAL, 'personagens'), DESENHO = { articulado: ['base', 'materiais', 'rosto', 'boneco', 'poses'].map(f => path.join(__dirname, 'livre/blocos', f + '.js')), roblox: [...['boneco-bloco', 'boneco', 'elenco', 'forma', 'medidas', 'vestir', 'tela'].map(f => path.join(__dirname, 'livre/roblox', f + '.js')), path.join(__dirname, 'livre/blocos/poses.js')] };
const json = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } }, sha = s => crypto.createHash('sha256').update(s).digest('hex');
const ordena = v => (Array.isArray(v) ? v.map(ordena) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, ordena(v[k])])) : v);
const marcaFicha = f => sha(JSON.stringify(ordena(f))).slice(0, 16), marcaDesenho = (v = 'articulado') => sha(DESENHO[v].map(f => fs.readFileSync(f)).join('\n')).slice(0, 16);
const pasta = id => { if (!/^[a-z0-9-]{2,40}$/.test(id)) throw Error(`nome de personagem usa letras minúsculas sem acento, números e traço: "${id}"`); return path.join(CASA, id); };
const digitalFotos = d => { const q = path.join(d, 'fotos'); return fs.existsSync(q) ? sha(fs.readdirSync(q).filter(f => f.endsWith('.png')).sort().map(f => f + sha(fs.readFileSync(path.join(q, f)))).join()).slice(0, 16) : null; };
function estado(id) {
  const d = pasta(id), inteira = json(path.join(d, 'ficha.json')), ok = json(path.join(d, 'aprovado.json')); if (!inteira) return { estado: 'nao-existe', d, diz: `o personagem "${id}" não existe neste computador` };
  const { visual = 'articulado', ...ficha } = inteira; if (!ESTILOS[visual]) return { estado: 'ficha-errada', d, ficha, ok, P: [`visual "${visual}" não existe`], diz: `"${id}": visual "${visual}" não existe. Há: ${Object.keys(ESTILOS).join(', ')}` };
  const o = { d, ficha, visual, ok, ficha16: marcaFicha(inteira), desenho16: marcaDesenho(visual), P: problemas(ficha, id, visual) }; if (o.P.length) return { ...o, estado: 'ficha-errada', diz: o.P.join('\n') };
  if (!ok) return { ...o, estado: 'aguardando', diz: `"${id}" ainda espera a aprovação da pessoa` }; if (ok.ficha !== o.ficha16) return { ...o, estado: 'mudou', diz: `a ficha de "${id}" mudou depois da aprovação` };
  if (ok.fotos !== digitalFotos(d)) return { ...o, estado: 'mudou', diz: `as fotos aprovadas de "${id}" foram trocadas` };
  if (ok.desenho !== o.desenho16) return { ...o, estado: 'desenho-mudou', diz: `o desenho dos bonecos mudou (skill atualizada?) depois que "${id}" foi aprovado: confira as fotos de novo` }; return { ...o, estado: 'aprovado', diz: `"${id}" aprovado em ${ok.em.slice(0, 10)}` };
}
const usados = p => (json(path.join(p, 'projeto.json')) || {}).personagens || {};
/* { id: ficha } para a cena. Personagem de outra impressão digital não entra, nem em rascunho */
function doProjeto(p) { const o = {}; for (const [id, marca] of Object.entries(usados(p))) { const e = estado(id); if (!e.ficha) throw Error(e.diz); if (e.P.length) throw Error(e.diz); if (marca !== e.ficha16) throw Error(`"${id}" não é o mesmo personagem com que este vídeo começou (ficha ${e.ficha16}, o vídeo espera ${marca}). Volte a ficha, ou rode personagem.js usar de novo depois de a pessoa aprovar`); o[id] = e.ficha; } return o; }
/* o que impede o render final */
const faltas = p => Object.keys(usados(p)).map(id => estado(id)).filter(e => e.estado !== 'aprovado').map(e => e.diz);
/* põe um personagem aprovado num projeto: daqui em diante o vídeo só aceita esta ficha */
function usar(p, id) { const e = estado(id); if (e.estado !== 'aprovado') throw Error(`${e.diz}. Só personagem aprovado entra num vídeo`); const f = path.join(p, 'projeto.json'), j = json(f); if (!j || j.estilo !== 'blocos') throw Error('personagem fixo é das histórias em blocos (novo.js --blocos)'); { const v = j.visual || 'articulado'; if (v !== e.visual) throw Error(`"${id}" foi aprovado em ${ESTILOS[e.visual]}, e este vídeo é em ${ESTILOS[v]}. Um não entra no outro: crie o personagem de novo neste estilo, ou o vídeo com --estilo-blocos ${e.visual}`); } j.personagens = { ...j.personagens, [id]: e.ficha16 }; fs.writeFileSync(f, JSON.stringify(j, null, 2) + '\n'); return e; }
module.exports = { usar, CASA, pasta, estado, doProjeto, faltas, usados, marcaFicha, marcaDesenho, digitalFotos };
