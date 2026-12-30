/* Registro da pessoa, em ~/.ai-slop-video/memoria.json: o que já foi feito, o que ela corrigiu e como foi.
   Serve para não repetir o visual nem a combinação, e para não errar duas vezes a mesma coisa.
   Nada de chave, dado pessoal ou número inventado: resultado só entra quando a pessoa conta. */
const fs = require('fs'),
  path = require('path'),
  { PESSOAL } = require('./formatos'),
  { lerDirecao, cores, combinacao, EIXOS } = require('./livre/direcao');
const ARQ = path.join(PESSOAL, 'memoria.json');
function ler() {
  try {
    const m = JSON.parse(fs.readFileSync(ARQ, 'utf8'));
    return { videos: m.videos || [], preferencias: m.preferencias || [] };
  } catch (e) {
    if (e.code !== 'ENOENT') throw Error(`${ARQ} está com erro de escrita (${e.message}). Conserte ou renomeie o arquivo; não vou apagar o registro`);
    return { videos: [], preferencias: [] };
  }
}
function gravar(m) {
  fs.mkdirSync(PESSOAL, { recursive: true });
  fs.writeFileSync(ARQ + '.novo', JSON.stringify(m, null, 1) + '\n');
  fs.renameSync(ARQ + '.novo', ARQ);
}
const linha = (s, n = 220) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
/* o mesmo projeto por outro caminho (atalho) é o mesmo projeto */
const real = p => { try { return fs.realpathSync(p); } catch { return p && path.resolve(p); } };
const hoje = () => new Date().toLocaleDateString('sv-SE');
/* nomes próprios e peças da história: elenco novo a cada vídeo */
const pecasDe = pasta => {
  const f = path.join(pasta, 'historia.md'), P = require('./pecas');
  return fs.existsSync(f) ? P.resumo(P.ler(fs.readFileSync(f, 'utf8'))) || undefined : undefined;
};
const nomesDe = pasta => {
  const f = path.join(pasta, 'roteiro.txt');
  return fs.existsSync(f) ? require('./texto').nomes(fs.readFileSync(f, 'utf8')).slice(0, 20) : [];
};
/* chamado sozinho pelo render e pela aprovação */
function anotar(V, estado) {
  const m = ler(), d = lerDirecao(V.pasta) || {},
    velho = m.videos.find(v => real(v.pasta) === real(V.pasta)) || {},
    novo = {
      data: hoje(), titulo: V.projeto.nome, pasta: V.pasta, estado,
      formato: V.projeto.formato || 'livre', pedido: linha(d.pedido), duracao_s: V.D ? +V.D.toFixed(1) : null,
      visual: { ideia: linha(d['ideia visual']), estilo: linha(d['estilo e técnica'], 160), paleta: cores(d.paleta).slice(0, 7), tipografia: linha(d.tipografia, 100) },
      ...combinacao(V.pasta), nomes: nomesDe(V.pasta), pecas: pecasDe(V.pasta), gostou: null, correcoes: [], resultado: [],
    };
  for (const k of ['gostou', 'correcoes', 'resultado']) if (velho[k] !== undefined) novo[k] = velho[k];
  m.videos = [...m.videos.filter(v => v !== velho), novo].slice(-200);
  gravar(m);
}
const conj = s => new Set(String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 3));
function parecidas(a, b) {
  const A = conj(a), B = conj(b), n = [...A].filter(w => B.has(w)).length;
  return n >= 1 && n / Math.min(A.size, B.size) >= 0.5;
}
/* a mesma correção pela segunda vez vira preferência */
function corrigir(pasta, texto) {
  const m = ler(), v = m.videos.find(v => real(v.pasta) === real(pasta));
  if (!v) throw Error('este vídeo ainda não está no registro: ele entra quando é renderizado');
  const igual = m.videos.flatMap(x => x.correcoes).find(c => parecidas(c, texto));
  v.correcoes.push(linha(texto, 300));
  const vira = igual && !m.preferencias.some(p => parecidas(p, texto));
  if (vira) m.preferencias.push(linha(texto, 300));
  gravar(m);
  return vira;
}
function mudar(fn) {
  const m = ler(), r = fn(m);
  gravar(m);
  return r;
}
/* os últimos, do mais novo para o mais velho, sem o projeto em curso */
const recentes = (n = 6, menos) => ler().videos.filter(v => !menos || real(v.pasta) !== real(menos)).slice(-n).reverse();
function resumo(menos) {
  const m = ler(), L = recentes(6, menos), o = [];
  if (m.preferencias.length) o.push('Preferências desta pessoa (valem sempre):', ...m.preferencias.map(p => '  - ' + p));
  if (L.length) o.push('Vídeos recentes dela. NÃO repita o visual nem a combinação:', ...L.flatMap(v => [
    `  - ${v.data} ${v.titulo}: ${(v.visual && v.visual.ideia) || v.formato}`,
    ...(v.visual && v.visual.estilo ? [`      feito de: ${v.visual.estilo}`, `      cores e letra: ${v.visual.paleta.join(' ')} | ${v.visual.tipografia}`] : []),
    ...(v.eixos ? [`      mecânica: ${v.mecanica} | ${EIXOS.filter(k => v.eixos[k]).map(k => `${k}: ${v.eixos[k]}`).join(' | ')}`] : []),
    ...(v.pecas ? [`      história: ${v.pecas.elenco.join(', ')} | aperto: ${v.pecas.aperto} | ameaça: ${v.pecas.ameaca} | lugar: ${v.pecas.lugar}`] : []),
    ...(v.correcoes || []).map(c => `      ela corrigiu: ${c}`),
  ]));
  return o.join('\n') || 'Nenhum vídeo no registro ainda.';
}
module.exports = { real, hoje, ARQ, ler, mudar, anotar, corrigir, recentes, resumo };
