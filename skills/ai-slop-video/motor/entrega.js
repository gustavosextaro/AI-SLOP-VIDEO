/* Estados da entrega, para os dois motores: PREVIA → crítica → aprovação daquele arquivo exato. */
const fs = require('fs'),
  path = require('path'),
  crypto = require('crypto');
const feitos = new Map();
const sha = f => {
  const s = fs.statSync(f), k = [f, s.size, s.mtimeMs].join('|');
  if (!feitos.has(k)) feitos.set(k, crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'));
  return feitos.get(k);
};
function nomes(V) {
  const s = path.join(V.pasta, 'saida'), base = `${V.teste ? 'TESTE-' : ''}${V.projeto.nome}`;
  return { base, previa: path.join(s, `PREVIA-${base}.mp4`), final: path.join(s, `${base}.mp4`), capa: path.join(s, `${V.teste ? 'TESTE-' : ''}capa.png`), estado: path.join(s, 'estado.json') };
}
const estado = V => {
  try {
    return JSON.parse(fs.readFileSync(nomes(V).estado, 'utf8'));
  } catch {
    return {};
  }
};
const gravar = (V, e) => fs.writeFileSync(nomes(V).estado, JSON.stringify(e, null, 2) + '\n');
/* o vídeo que já estava aprovado não some: sai do caminho para não ser confundido com o novo */
function guardarAnterior(V) {
  const { final, base } = nomes(V);
  if (!fs.existsSync(final)) return;
  const d = path.join(V.pasta, 'saida', 'anteriores');
  fs.mkdirSync(d, { recursive: true });
  let i = 1;
  while (fs.existsSync(path.join(d, `${base}-${i}.mp4`))) i++;
  fs.renameSync(final, path.join(d, `${base}-${i}.mp4`));
}
const marcarPrevia = (V, f, rascunho, mais = {}) => gravar(V, { estado: rascunho ? 'rascunho' : 'previa', arquivo: path.basename(f), sha256: sha(f), em: new Date().toISOString(), fonte: require('./padroes').fonte(V.pasta), ...mais });
/* o arquivo em conferência: a prévia; em projeto feito antes da versão 2, o MP4 que já existia */
const atual = V => {
  const { previa, final } = nomes(V);
  return [previa, final].find(f => fs.existsSync(f)) || null;
};
/* a única frase sobre "dá para postar?". Quem mostra isso (etapa.js, aprovar.js) pergunta aqui, para uma mensagem não desmentir a outra.
   impede: o que falta antes de publicar · ressalvas: o que se diz junto com a entrega, sem impedir */
function situacao(pasta) {
  const E = require('./etapas'), c = E.contexto(pasta), V = { pasta: c.pasta, projeto: c.p, teste: c.teste }, e = estado(V), f = nomes(V).final, impede = [], ressalvas = [];
  if (!(e.estado === 'aprovado' && fs.existsSync(f) && sha(f) === e.sha256)) impede.push('o vídeo ainda não foi aprovado');
  if (c.teste) impede.push('falta a voz: o som deste arquivo é de TESTE');
  else if (c.fala !== 'sem-fala') { const v = require('./voz').estadoDaVoz(pasta); if (v.falta) impede.push(`falta ${v.falta}`); }
  for (const x of E.naoConfirmados(pasta)) ressalvas.push(`fato não confirmado: ${x}`);
  if (c.blocos && require('./trama').semLeitor(pasta)) ressalvas.push('ninguém de fora leu a história, então não se sabe se a virada engana');
  for (const a of e.aceitos || []) ressalvas.push(`defeito aceito: ${a.defeito} (${a.porque})`);
  // a skill confere imagem e volume, mas não escuta. Com voz ou sem voz, trilha e efeitos só uma pessoa julga
  ressalvas.push('ninguém ouviu a trilha e os efeitos. Ouça o vídeo inteiro, com fone, antes de postar');
  return { pronto: !impede.length, impede, ressalvas, arquivo: f, texto: (impede.length ? `AINDA NÃO ESTÁ PRONTO PARA POSTAR: ${impede.join('; ')}.` : 'PRONTO PARA POSTAR, assim que uma pessoa ouvir.') + (ressalvas.length ? `\nDiga junto com a entrega:\n  - ${ressalvas.join('\n  - ')}` : '') };
}
module.exports = { situacao, sha, nomes, estado, gravar, guardarAnterior, marcarPrevia, atual };
