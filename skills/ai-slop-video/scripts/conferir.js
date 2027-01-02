#!/usr/bin/env node
/* Conferência obrigatória da prévia. node conferir.js PASTA
   Mede o MP4, compara legenda e roteiro, procura trecho parado, texto fora da zona segura, em cima de outro ou de rosto,
   palavra fora da voz, cor antes da hora, quadro que não se repete, planos iguais, personagem cortado e sinais de vídeo genérico. Depois tira folhas de quadros do próprio MP4, em saida/conferencia/,
   e abre critica/rodada-N.md. Quem aprova é a crítica escrita de quem OLHOU as folhas (aprovar.js), não este programa. */
const fs = require('fs'),
  path = require('path'),
  { av, ajuda, sh, morre, falhou, exigeDependencias, cmd, proximo } = require('./comum');
if (!av[0]) ajuda(__filename);
exigeDependencias();
const { normalizar } = require('../motor/util'),
  { montar } = require('../motor/nucleo'),
  { varrer } = require('../motor/textos'),
  { varrerLivre } = require('../motor/livre/varredura'),
  { repetir, repetirFormato } = require('../motor/livre/repeticao'),
  voz = require('../motor/voz'),
  { ehLivre, montarLivre } = require('../motor/livre/livre'),
  { abrirVideo, medidas, avisosDe, parados, coresVazadas, planosIguais } = require('../motor/medidas'),
  critica = require('../motor/critica'),
  entrega = require('../motor/entrega'),
  { ouvir } = require('./transcrever'),
  { comparar } = require('../motor/fidelidade'),
  { medir, limites, noVolume, doSom } = require('../motor/som');

(async () => {
  const livre = ehLivre(av[0]),
    V = livre ? await montarLivre(av[0], { escala: 0.25, paginas: 2 }) : await montar(av[0]),
    S = path.join(V.pasta, 'saida'),
    mp4 = entrega.atual(V),
    dir = path.join(S, 'conferencia'),
    est = entrega.estado(V),
    rascunho = est.estado === 'rascunho';
  require('../motor/etapas').exigir(V.pasta, rascunho ? 'critica' : 'conferencia');
  if (!mp4) morre(`não achei o vídeo deste projeto. Rode antes: ${cmd('video.js', V.pasta)}`);
  if (est.estado === 'aprovado' && est.sha256 === entrega.sha(mp4)) console.log('Este arquivo já está aprovado. A conferência abaixo não muda isso.');
  let estadoVoz = null;
  const pedeOlho = []; // avisos que a crítica precisa responder
  const R = [],
    /* ok: true, false ou null (aviso: precisa de olho humano, não reprova) */
    add = (nome, ok, det) => {
      R.push({ nome, ok, det });
      console.log(`${ok === true ? 'ok    ' : ok === null ? 'aviso ' : 'FALHOU'} ${nome}: ${det}`);
    };

  /* ---- arquivo ---- */
  const j = JSON.parse(sh('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', mp4]).stdout),
    v = j.streams.find(s => s.codec_type === 'video') || {},
    a = j.streams.find(s => s.codec_type === 'audio') || {},
    d = +j.format.duration;
  add(
    'formato',
    v.width === (rascunho ? 540 : 1080) &&
      v.height === (rascunho ? 960 : 1920) &&
      v.codec_name === 'h264' &&
      v.pix_fmt === 'yuv420p' &&
      v.r_frame_rate === '30/1' &&
      a.codec_name === 'aac',
    `${rascunho ? 'RASCUNHO ' : ''}${v.width}×${v.height} ${v.codec_name} ${v.pix_fmt} ${v.r_frame_rate}, áudio ${a.codec_name}`,
  );
  const dec = sh('ffmpeg', ['-v', 'error', '-nostdin', '-i', mp4, '-f', 'null', '-']).stderr.trim();
  add('decodificação', !dec, dec ? dec.slice(0, 200) : 'arquivo inteiro sem erros');
  add(
    'duração',
    Math.abs(d - V.D) < 0.08 && d >= V.fimVoz,
    `${d.toFixed(2)} s (previsto ${V.D.toFixed(2)}${V.fimVoz ? `, fala até ${V.fimVoz.toFixed(2)}` : ''})`,
  );
  const m = await medir(mp4),
    mudo = !isFinite(m.lufs) || m.lufs < -60;
  if (mudo && V.modo === 'sem-fala')
    add('volume', null, 'vídeo sem nenhum som. Se não foi de propósito, ponha trilha ou efeitos');
  else
    add(
      'volume',
      noVolume(m, limites(V)),
      `${m.lufs} LUFS (alvo ${limites(V).alvo} ±${limites(V).folga}), pico real ${m.pico} dBTP (máx. ${limites(V).pico})`,
    );
  if (V.blocos && fs.existsSync(path.join(S, 'som.json'))) {
    const { cama } = JSON.parse(fs.readFileSync(path.join(S, 'som.json'), 'utf8'));
    if (cama !== null && V.modo !== 'sem-fala') add('música sob a voz', cama <= -24 && cama >= -36 ? true : null, `${cama} LUFS durante a fala (bom: perto de -30)`);
  }

  /* ---- texto e fala ---- */
  const palavras = s =>
    s
      .replace(/\[[^\]]*\]/g, ' ')
      .split(/\s+/)
      .map(normalizar)
      .filter(Boolean);
  if (!V.cues.length) add('legendas = roteiro', null, 'sem frases: o SRT descreve os títulos da tela');
  else {
    const srt = fs
        .readFileSync(path.join(S, 'legendas.srt'), 'utf8')
        .split('\n')
        .filter(l => l && !/^\d+$/.test(l) && !l.includes('-->'))
        .join(' '),
      x = palavras(srt),
      // com a cena no comando, a ordem é a do vídeo, não a do arquivo
      y = V.corrido || V.modo === 'narrado' ? palavras(V.roteiro) : V.cues.flatMap(c => palavras(c.lines.join(' '))),
      total = palavras(V.roteiro).length,
      dif = x.findIndex((w, i) => w !== y[i]),
      ok = x.length === y.length && x.length === total && dif < 0;
    add(
      'legendas = roteiro',
      ok,
      ok
        ? `${x.length} palavras iguais`
        : `diferença na palavra ${dif < 0 ? Math.min(x.length, total) + 1 : dif + 1}: "${x[dif]}" × "${y[dif]}"`,
    );
  }
  if (V.modo === 'sem-fala') add('fala = roteiro', true, 'vídeo sem fala: nada a comparar');
  else if (V.teste) add('fala = roteiro', null, 'TESTE SEM VOZ: nada a comparar; não é entrega');
  else {
    const f = path.join(V.pasta, 'audio/fidelidade.json'),
      q = fs.existsSync(f) && JSON.parse(fs.readFileSync(f));
    if (!q) add('fala = roteiro', false, 'sem fidelidade.json: rode scripts/alinhar.js');
    else
      add(
        'fala = roteiro',
        !q.revisar || !!q.aceito,
        q.aceito
          ? `revisado: ${q.aceito}`
          : q.revisar
            ? 'divergências por revisar em audio/fidelidade.json'
            : `${q.palavras} palavras, ${q.divergencias.length} divergência(s) leve(s)`,
      );
    /* a voz sozinha pode estar certa e a mistura esconder uma palavra: confere o som do vídeo pronto, por medida e por transcrição */
    if (V.modo === 'narrado') {
      const X = require('../motor/mascara'), sj = path.join(S, 'som.json'), { cobertas } = fs.existsSync(sj) ? JSON.parse(fs.readFileSync(sj, 'utf8')) : {}, { efeitos } = doSom(V);
      if (cobertas) { add('som por cima da fala', cobertas.length ? null : true, cobertas.length ? cobertas.slice(0, 6).map(x => x.texto).join('; ') : 'nenhum efeito nem música cobre palavra, na faixa em que se entende a fala'); if (cobertas.length) pedeOlho.push(['palavra coberta por som', cobertas.slice(0, 6).map(x => x.texto).join('; ')]); }
      const r = ouvir(mp4, { idioma: V.projeto.idioma }); // sem ver o roteiro
      if (r.falta) add('mistura = roteiro', null, `NÃO VERIFICADO: ${r.falta}`);
      else {
        const esperado = V.words.map(w => w.text), pt = /^pt/i.test(V.projeto.idioma || 'pt'), { div } = comparar(esperado, pt ? require('./numeros').abrirNumeros(r.palavras, esperado, normalizar) : r.palavras), x = X.sumidas({ div, divVoz: (q && q.divergencias) || [], words: V.words, efeitos }), mais = div.filter(d => d.de === null);
        add('mistura = roteiro', x.length || mais.length ? null : true, [x.map(y => y.texto).join('; '), mais.length ? `a transcrição ouviu a mais: ${mais.map(d => `"${d.ouvido}" aos ${d.em.toFixed(1)} s`).join(', ')}` : ''].filter(Boolean).join('; ') || `${esperado.length} palavras achadas no som do vídeo pronto`);
        if (x.length) pedeOlho.push(['palavra que some na mistura', x.map(y => y.texto).join('; ') + '. Tire o efeito de cima dela, ou peça para a pessoa ouvir esse ponto']);
      }
    }
    /* palavra sobre o silêncio, ou com duração que nenhuma boca consegue: a legenda e a cena saem do lugar */
    const susp = voz.suspeitasDe(V.pasta), E = voz.estadoDaVoz(V.pasta);
    add(
      'tempo das palavras',
      !susp.length || (E.antigo || (q && q.aceito) ? null : false),
      susp.length ? `${susp.slice(0, 6).map(s => `"${s.palavra}" em ${s.em.toFixed(2)} s ${s.motivo}`).join('; ')}${susp.length > 6 ? ` e mais ${susp.length - 6}` : ''}` : 'todas sobre a voz, com duração possível',
    );
    /* três estados. O do meio entrega, com o aviso à vista. O último só sai de ouvir-voz.js, na mão de uma pessoa */
    estadoVoz = E;
    add('estado da voz', E.estado === 'ouvida' ? true : E.estado === 'conferida' || E.antigo ? null : false, E.texto + (E.estado === 'conferida' ? `. Para ouvir e aprovar: ${cmd('ouvir-voz.js', V.pasta)}` : ''));
  }

  /* ---- imagem ---- */
  const fz = sh('ffmpeg', [
      '-hide_banner',
      '-nostdin',
      '-i',
      mp4,
      '-vf',
      'freezedetect=n=-66dB:d=1,blackdetect=d=0.3:pix_th=0.05',
      '-an',
      '-f',
      'null',
      '-',
    ]).stderr,
    par = [...fz.matchAll(/freeze_start: ([\d.]+)/g)].map(x => +x[1]),
    pre = [...fz.matchAll(/black_start:([\d.]+)/g)].map(x => +x[1]);
  const video = abrirVideo(mp4, ['geral', 'miudo', 'parado', 'plano', ...(livre && V.projeto.tipo === 'historia' ? ['fundo'] : []), ...((V.reservas || []).length ? ['cor'] : [])]),
    pausas = V.paradas || [],
    { ruins, curtos } = parados(video, pausas),
    parFora = par.filter(t => !pausas.some(p => t >= p.de - 0.3 && t < p.ate)),
    faixas = L => L.map(([a, b]) => `${a.toFixed(1)}–${b.toFixed(1)} s`).join(', ');
  add(
    'trechos parados',
    !parFora.length && !pre.length && !ruins.length,
    parFora.length || pre.length || ruins.length
      ? [parFora.length && `parado em ${parFora.join(', ')} s`, ruins.length && `nada se mexe (fora o grão) em ${faixas(ruins)}`, pre.length && `preto em ${pre.join(', ')} s`].filter(Boolean).join('; ') + '. Se é de propósito, declare em cena.js: parada: "porque..."'
      : `nenhum trecho parado (≥1 s) ou preto${pausas.length ? `, fora ${pausas.length} pausa(s) declarada(s)` : ''}`,
  );
  const T = livre ? await varrerLivre(V) : await varrer(V),
    lst = M => [...M].map(([k, t]) => `${k} em ${t.toFixed(1)} s`).join('; ');
  const quase = parados(video, pausas, T.faixa).quase;
  if (curtos.length || quase.length) pedeOlho.push(['quase parado', `${faixas([...curtos, ...quase])}: quase nada se mexe. Respiro de propósito, ou faltou vida (vento, luz, piscada, câmera)?`]);
  add(
    'zona segura',
    !T.fora.size,
    T.fora.size ? lst(T.fora) : 'todos os textos dentro da zona, inclusive os escritos pela cena',
  );
  add('textos sobrepostos', !T.sobre.size, T.sobre.size ? lst(T.sobre) : 'nenhum');
  if (livre && V.cues.length) {
    const g = V.padroes.legenda, m = await require('../motor/livre/legivel').legendas(V, g);
    // projeto de antes das etapas só recebe o aviso
    if (isFinite(m.tam)) add('legenda no celular', !m.problemas.length || (require('../motor/etapas').usa(V.pasta) ? false : null), m.problemas.length ? `${m.problemas.slice(0, 6).join('; ')}. Mínimo: ${g.tamanho} px, peso ${g.peso}, contraste ${g.contraste}. Aumente a letra ou ponha contorno ou fundo` : `letra de ${Math.round(m.tam)} px, peso ${m.peso}, menor contraste ${m.menor.toFixed(1)}`);
  }
  if (livre) {
    const semZona = !T.declarou && V.cues.length > 0 && V.temLegenda;
    add('legenda sobre rosto ou objeto', T.cobre.size ? false : semZona ? null : true, T.cobre.size ? `${lst(T.cobre)}. Mude a legenda de lugar (legenda.y aceita função do tempo) ou o enquadramento` : semZona ? 'nenhuma cena declarou onde estão rostos e objetos principais (palco.ocupa): não dá para medir' : V.temLegenda && V.cues.length ? 'a legenda não cobre nenhuma zona declarada (esta medida é só da legenda)' : 'sem legenda na tela');
    /* mão no rosto, objeto na frente, peça dentro do corpo: nos blocos a vigia mediu em 3D; nos outros, ninguém mediu */
    if (V.blocos) { const g = require('../motor/vigia').ler(V.pasta), q = ((g && g.avisos) || []).filter(x => /passa na frente|cobre a boca|encosta por dentro/.test(x)), nao = fs.readFileSync(path.join(__dirname, '../motor/livre/blocos/olho.js'), 'utf8').match(/NAO_VE = '([^']+)'/)[1]; add('mão no rosto, peça na frente ou atravessando', null, `${q.length ? `a vigia marcou ${q.length} ponto(s) para olhar: ${q.slice(0, 6).join('; ')}` : 'a vigia não achou nada do que ela sabe medir'}. NÃO VERIFICADO por programa: ${nao}`); if (q.length) pedeOlho.push(['mão, peça na frente ou atravessando', `${q.slice(0, 8).join('; ')}. Abra esses planos em tamanho cheio: dá para ver o defeito?`]); }
    else add('mão no rosto, peça na frente ou atravessando', null, 'NÃO VERIFICADO: nenhum programa mede isto neste tipo de vídeo. Procure nos closes em tamanho cheio');
    if (semZona) pedeOlho.push(['zonas não declaradas', 'nenhuma cena usou palco.ocupa. A legenda cobre rosto, mão, pé ou objeto principal em algum plano?']);
    if (V.reservas.length) {
      const x = coresVazadas(video, V.reservas), vazou = x.filter(r => !r.ausente), sumiu = x.filter(r => r.ausente);
      add('cor reservada', vazou.length ? false : sumiu.length ? null : true, x.length ? [...vazou.map(r => `${r.nome} (${r.cor}) aparece em ${r.em.toFixed(1)} s, perto de x ${r.x}, y ${r.y}; só podia a partir de ${r.desde.toFixed(1)} s`), ...sumiu.map(r => `${r.nome} (${r.cor}) não aparece em momento nenhum: o tom na tela é outro, e esta medida não prova nada. Copie a cor de um quadro pronto`)].join('; ') : V.reservas.map(r => `${r.nome} só a partir de ${r.desde.toFixed(1)} s`).join('; '));
      if (sumiu.length) pedeOlho.push(['cor reservada não encontrada', `${sumiu.map(r => `${r.nome} (${r.cor})`).join(', ')}: a cor declarada não aparece no vídeo pronto. Qual é o tom de verdade, e ele vaza antes da hora?`]);
    }
    const f = await V.fontesFaltando(), e = V.erros();
    add('fontes', !f.length, f.length ? `não instaladas: ${f.join(', ')}` : 'todas instaladas');
    add('erros na página', !e.length, e.length ? e.join(' | ').slice(0, 400) : 'nenhum');
  }
  /* o mesmo projeto precisa gerar sempre os mesmos quadros */
  const passo = Math.max(1, V.cenas.length / 10), alvo = V.cenas.filter((c, i) => Math.floor(i / passo) !== Math.floor((i - 1) / passo)).flatMap(c => (V.cenas.length > 4 ? [0.63] : [0.2, 0.45, 0.7, 0.93]).map(f => ({ t: c.a + (c.b - c.a) * f, nome: c.id }))),
    rep = await (livre ? repetir : repetirFormato)(V, alvo), mudou = rep.filter(q => q.visivel);
  add('quadros repetíveis', !mudou.length, mudou.length ? `${mudou.map(q => `${q.nome} em ${q.t.toFixed(2)} s`).join(', ')} muda conforme o que foi desenhado antes: algum valor é acumulado em vez de sair de c.t` : `${rep.length} quadros refeitos fora de ordem, ${rep.filter(q => q.igual).length} idênticos${rep.some(q => !q.igual) ? ', os outros com diferença que não se vê' : ''}`);
  if (T.decorativos)
    add(
      'textos decorativos',
      null,
      `até ${T.decorativos} por quadro fora da conta (k.decorativo): veja se nenhum precisa ser lido`,
    );
  if (T.cortado.length)
    add(
      'personagem cortado',
      null,
      `pela borda em ${T.cortado.map(([x, y]) => `${x.toFixed(1)}–${y.toFixed(1)} s`).join(', ')}. Abra a câmera ou tire o personagem do plano`,
    );
  const fontes = path.join(V.pasta, 'fontes.md'),
    revisao = fs.existsSync(fontes) && fs.readFileSync(fontes, 'utf8').split(/^## Exatid.*$/m)[1],
    linhas = revisao ? revisao.split('\n').filter(l => /^\|/.test(l) && !/^\|[\s|:-]+$/.test(l)).length - 1 : 0;
  add(
    'exatidão da imagem',
    linhas > 0 ? true : null,
    linhas > 0
      ? `${linhas} cena(s) revisada(s) em fontes.md`
      : 'ainda não revisada. Compare o que cada desenho afirma com a fonte e anote em fontes.md (referencias/conferencia.md)',
  );

  /* ---- vídeo genérico? ---- */
  const iguais = livre ? planosIguais(video, (est.planos || []).length > V.cenas.length ? est.planos.map(p => ({ id: 'plano ' + p.n, a: p.t, b: p.ate })) : V.cenas) : []; // nos modelos prontos o quadro fixo é o formato
  for (const g of iguais) pedeOlho.push(['composição repetida', `${g.cenas.join(', ')} (${g.em.join(', ')} s) usam o mesmo desenho de quadro${g.raios ? ', com jeito de objeto no centro e raios em volta' : ''}. Mude ângulo, distância ou lugar do objeto, ou explique por que a repetição é a ideia`]);
  const med = medidas(video), avisos = [...avisosDe(med, V.projeto.tipo === 'historia'), ...(livre && V.projeto.tipo === 'historia' ? await require('../motor/desenho').doVideo(T.desenho, video, V.cenas, V.pasta) : []), ...pedeOlho];
  video.fechar();
  add('sinais de vídeo genérico', avisos.length ? null : true, avisos.length ? avisos.map(([k, d]) => `${k}: ${d}`).join('; ') : `detalhe ${med.detalhe}, movimento ${med.movimento}, ${med.composicoes} composições`);

  /* ---- folhas para olhar e crítica ---- */
  const sha = entrega.sha(mp4), dados = path.join(dir, 'conferencia.json'),
    velha = fs.existsSync(dados) ? JSON.parse(fs.readFileSync(dados, 'utf8')) : {},
    mesma = velha.sha256 === sha && velha.codigos && Object.keys(velha.codigos).every(f => fs.existsSync(path.join(dir, f)));
  let codigos = velha.codigos, arq;
  if (mesma) arq = Object.keys(codigos).map(f => path.join(dir, f));
  else {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    ({ codigos, saidas: arq } = await critica.folhas(mp4, V.D, V.cenas, dir));
  }
  // o mesmo arquivo continua com as perguntas que a crítica dele já respondeu
  const perguntas = mesma && velha.avisos ? velha.avisos : avisos;
  const ok = R.every(r => r.ok !== false), rod = critica.abrirRodada(V.pasta, sha, codigos, perguntas);
  fs.writeFileSync(dados, JSON.stringify({ medicoes_ok: ok, sha256: sha, rascunho, livre, teste: V.teste, fala: V.modo, voz: estadoVoz, duracao: V.D, itens: R, medidas: med, avisos: perguntas, codigos, aviso: `Medições automáticas.${estadoVoz ? ` ${estadoVoz.texto[0].toUpperCase()}${estadoVoz.texto.slice(1)}.` : ''} Medição boa não é aprovação.` }, null, 1));
  if (livre) await V.fechar();
  if (estadoVoz && estadoVoz.falta) console.log(`\nATENÇÃO, VOZ: ${estadoVoz.texto}. Diga isto a quem vai receber o vídeo.`);
  console.log(`\n${ok ? 'Medições sem falhas, mas isto ainda NÃO é entrega.' : 'HÁ FALHAS: corrija e renderize de novo.'} Ninguém olhou o vídeo ainda. Abra TODAS estas imagens:\n  ${arq.join('\n  ')}`);
  if (!ok) proximo('olhe as folhas, corrija cena.js e rode:', cmd('video.js', V.pasta));
  else proximo(`escreva a crítica em ${rod.arq} (como criticar: referencias/critica.md) e depois:`, cmd('aprovar.js', V.pasta));
  process.exitCode = ok ? 0 : 1;
})().catch(falhou);
