#!/usr/bin/env node
/* Libera a entrega. A prévia só vira o vídeo final quando a crítica escrita prova que alguém olhou e ficou bom.
   node aprovar.js PASTA              confere a crítica; se passar, PREVIA-nome.mp4 vira nome.mp4
   node aprovar.js PASTA --verificar  diz se o MP4 que está na pasta é exatamente o que foi aprovado */
const fs = require('fs'),
  path = require('path'),
  { av, has, ajuda, morre, falhou, cmd, proximo, projeto, exigeDependencias } = require('./comum');
if (!av[0] || av[0].startsWith('--')) ajuda(__filename);
exigeDependencias();
const entrega = require('../motor/entrega'),
  critica = require('../motor/critica'),
  memoria = require('../motor/memoria');
try {
  const pasta = path.resolve(av[0]), p = projeto(pasta), dir = path.join(pasta, 'saida', 'conferencia', 'conferencia.json');
  let teste = false;
  try {
    teste = p.fala !== 'sem-fala' && !!JSON.parse(fs.readFileSync(path.join(pasta, 'audio/alinhamento.json'), 'utf8')).teste;
  } catch {}
  const V = { pasta, projeto: p, teste }, N = entrega.nomes(V), e = entrega.estado(V);
  if (has('--verificar')) {
    const ok = e.estado === 'aprovado' && fs.existsSync(N.final) && entrega.sha(N.final) === e.sha256;
    console.log(ok ? `Aprovado: ${N.final}\n  ${e.sha256}` : fs.existsSync(N.previa) ? 'NÃO aprovado: só existe a prévia.' : 'NÃO aprovado: o arquivo mudou depois da aprovação, ou nunca passou por ela.');
    process.exit(ok ? 0 : 1);
  }
  const mp4 = entrega.atual(V), etapas = require('../motor/etapas');
  if (!mp4) morre(`não há vídeo para aprovar. Rode: ${cmd('video.js', pasta)}`);
  const sha = entrega.sha(mp4);
  if (e.estado === 'aprovado' && e.sha256 === sha && mp4 === N.final) {
    console.log(`Já aprovado: ${mp4}\n${entrega.situacao(pasta).texto}`);
    process.exit();
  }
  const c = fs.existsSync(dir) ? JSON.parse(fs.readFileSync(dir, 'utf8')) : {};
  if (c.sha256 !== sha) morre(`o vídeo mudou depois da conferência (ou ela não foi feita). Rode: ${cmd('conferir.js', pasta)}`);
  const { ult, notas, problemas, aceitos = [] } = critica.revisar({ pasta, sha, codigos: c.codigos, avisos: c.avisos, D: c.duracao, livre: c.livre });
  if (etapas.usa(pasta)) {
    const f = etapas.pendente(etapas.avaliar(pasta, 'conferencia'));
    if (f) problemas.unshift(`etapa "${f.nome}" pendente: ${f.porque.slice(0, 3).join('; ')}`);
  }
  if (!c.medicoes_ok) problemas.unshift('a conferência automática achou falhas: corrija e renderize de novo');
  if (c.rascunho) problemas.push(`isto é um rascunho em meia resolução: depois de corrigir, renderize sem --rapido (${cmd('video.js', pasta)})`);
  if (problemas.length) {
    console.log(`Ainda não dá para entregar${ult ? ` (rodada ${ult.n})` : ''}:\n  - ${problemas.join('\n  - ')}`);
    proximo('resolva os itens acima. Se mexer na cena:', cmd('video.js', pasta), cmd('conferir.js', pasta), 'e de novo:', cmd('aprovar.js', pasta));
    process.exit(1);
  }
  if (mp4 !== N.final) fs.renameSync(mp4, N.final);
  entrega.gravar(V, { ...(e.fonte ? { fonte: e.fonte, planos: e.planos } : {}), estado: 'aprovado', arquivo: path.basename(N.final), sha256: sha, rodada: ult.n, notas, ...(aceitos.length ? { aceitos } : {}), em: new Date().toISOString(), ...(teste ? { falta: 'voz real' } : c.voz ? { voz: { estado: c.voz.estado, falta: c.voz.falta } } : {}) });
  if (etapas.usa(pasta)) etapas.avaliar(pasta);
  memoria.anotar({ ...V, D: c.duracao }, teste ? 'visual aprovado, sem voz' : 'aprovado');
  const q = entrega.situacao(pasta);
  console.log(`${q.pronto ? 'Aprovado' : 'Imagem aprovada'} na rodada ${ult.n}: ${N.final}\n${q.texto}`);
  if (teste) proximo('para a voz real (gasta créditos da ElevenLabs), siga referencias/narracao.md e rode', cmd('alinhar.js', pasta, '--audio', 'ARQUIVO'));
  else if (!q.pronto) proximo('mostre o vídeo dizendo isso, e convide a pessoa a ouvir ela mesma:', cmd('ouvir-voz.js', pasta));
  else proximo('entregue o arquivo acima. Quando a pessoa pedir mudança ou contar resultado, registre:', cmd('memoria.js', pasta, '--correcao', 'o que ela pediu'));
} catch (e) {
  falhou(e);
}
