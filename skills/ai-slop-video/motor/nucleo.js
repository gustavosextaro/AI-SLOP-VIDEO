/* Núcleo: junta projeto + formato + tempo e devolve frame(t). Não conhece nenhum formato em particular. */
const fs = require('fs'),
  path = require('path'),
  os = require('os'),
  { spawnSync } = require('child_process');
/* formatos vem primeiro: é ele que diz onde está a biblioteca de desenho */
const { RAIZ, FALAS, listarFormatos, acharFormato } = require('./formatos'),
  util = require('./util'),
  { separar, limparPalavras, criarTempo, lerFalas } = require('./tempo'),
  { legendar } = require('./legendas'),
  { criarPixel } = require('./pixel'),
  { criarTela2d } = require('./tela2d'),
  { criar3d } = require('./tresd'),
  { criar3dLiso } = require('./liso'),
  { fonteBitmap } = require('./fonte'),
  { simular } = require('./simulacao'),
  { silabas, boca, balbuciar } = require('./boca'),
  { criarPersonagem2d } = require('./personagem2d'),
  { criarPersonagem3d } = require('./personagem3d'),
  { gesto } = require('./atuacao'),
  desenho = require('./volume2d'),
  mapas = require('./mapa'),
  editorial2d = require('./editorial2d');
const FONTES = path.join(__dirname, 'fontes');
/* Zona segura em 1080×1920: fora dela ficam botões, nome do perfil e descrição do app.
   organico = usada no vídeo aprovado; anuncio = mais apertada embaixo, para peças pagas. Confira no app antes de publicar. */
const ZONAS = { organico: { x0: 56, x1: 984, y0: 210, y1: 1500 }, anuncio: { x0: 65, x1: 1015, y0: 269, y1: 1248 } };
const ESCALA = 'ESQUEMA FORA DE ESCALA';
const lista = x => (x ? (Array.isArray(x) ? x : [x]) : []);

/* lê a pasta do vídeo. Devolve também o modo de fala, já conferido contra o formato */
function lerProjeto(pasta) {
  const P = f => path.join(pasta, f),
    falta = f => {
      if (!fs.existsSync(P(f))) throw Error(`falta ${f} em ${pasta}`);
    };
  ['projeto.json', 'roteiro.txt', 'cena.js'].forEach(falta);
  const projeto = {
    idioma: 'pt-BR',
    zona: 'organico',
    ...JSON.parse(fs.readFileSync(P('projeto.json'), 'utf8')),
  };
  if (!ZONAS[projeto.zona]) throw Error(`zona "${projeto.zona}" não existe: use ${Object.keys(ZONAS).join(' ou ')}`);
  const info = acharFormato(projeto.formato),
    modo = projeto.fala || info.falas[0];
  if (!FALAS.includes(modo)) throw Error(`fala "${modo}" não existe em projeto.json: use ${FALAS.join(', ')}`);
  if (!info.falas.includes(modo))
    throw Error(`o formato ${info.nome} não tem o modo "${modo}". Modos dele: ${info.falas.join(', ')}`);
  const roteiro = fs.readFileSync(P('roteiro.txt'), 'utf8').trim();
  let al = null;
  if (modo !== 'sem-fala') {
    if (!fs.existsSync(P('audio/alinhamento.json')))
      throw Error(
        'projeto sem narração. Rode scripts/alinhar.js com o áudio, ou scripts/teste-audio.js para testar sem voz',
      );
    al = JSON.parse(fs.readFileSync(P('audio/alinhamento.json'), 'utf8'));
    if ((modo === 'pouca-fala') !== !!al.falas)
      throw Error(
        `o áudio deste projeto foi preparado para outro modo de fala. Rode de novo alinhar.js ou teste-audio.js (modo atual: ${modo})`,
      );
  }
  return { projeto, info, modo, al, roteiro };
}

async function montar(pasta, { semCache = false } = {}) {
  pasta = path.resolve(pasta);
  const { projeto, info, modo, al, roteiro } = lerProjeto(pasta),
    narrado = modo === 'narrado',
    textos = narrado ? null : lerFalas(roteiro),
    teste = !!(al && al.teste),
    avisos = new Set(),
    caixas = [];
  let words = narrado ? limparPalavras(al) : [];
  const imagem = f => require('@napi-rs/canvas').loadImage(path.resolve(pasta, f));
  /* clipe de vídeo da própria pessoa: devolve async (t) → imagem do instante t */
  async function clipe(f, { largura = 1080, fps = 30 } = {}) {
    const src = path.resolve(pasta, f),
      st = fs.statSync(src),
      dir = path.join(pasta, 'saida', 'cache', `${path.basename(f)}-${st.size}-${largura}-${fps}`),
      ok = path.join(dir, 'ok');
    if (!fs.existsSync(ok)) {
      fs.mkdirSync(dir, { recursive: true });
      const r = spawnSync(
        'ffmpeg',
        [
          '-v',
          'error',
          '-nostdin',
          '-y',
          '-i',
          src,
          '-vf',
          `fps=${fps},scale=${largura}:-2`,
          '-q:v',
          '3',
          path.join(dir, '%05d.jpg'),
        ],
        { encoding: 'utf8' },
      );
      if (r.status) throw Error('clipe: ' + r.stderr);
      fs.writeFileSync(ok, '');
    }
    const n = fs.readdirSync(dir).filter(x => x.endsWith('.jpg')).length;
    const fn = t => imagem(path.join(dir, String(util.clamp(Math.floor(t * fps) + 1, 1, n)).padStart(5, '0') + '.jpg'));
    fn.duracao = n / fps;
    return fn;
  }
  let F = null;
  const motor = {
    ...util,
    util,
    criarPixel,
    criarTela2d,
    criar3d,
    /* --rapido desenha o 3D liso com metade da resolução */
    criar3dLiso: (S, o = {}) => criar3dLiso(S, process.env.VIDEO_RAPIDO ? { ...o, escala: 0.5 } : o),
    editorial2d: (S, o) => editorial2d(motor, S, o),
    /* qualquer personagem, a partir de uma ficha: referencias/personagem.md */
    criarPersonagem2d: (S, ficha) => criarPersonagem2d(S, ficha, { registrar: motor.registrar }),
    criarPersonagem3d,
    gesto,
    desenho,
    fonteBitmap,
    FONTES,
    imagem,
    clipe,
    mapa: mapas.mapa,
    morfar: mapas.morfar,
    geojson: (f, o) => mapas.geojson(path.resolve(pasta, f), o),
    pasta,
    pastaFormato: info.pasta,
    projeto,
    fala: modo,
    zona: null,
    extra: [...new Set(roteiro + words.map(w => w.text).join(''))].join('').replace(/\s/g, ''),
    /* formatos avisam onde escreveram; a conferência usa isso para achar texto fora da zona ou sobreposto */
    registrar: (tipo, x0, y0, x1, y1, texto = '') => {
      const e = F ? F.superficie.escala : 1;
      caixas.push({ tipo, x0: x0 * e, y0: y0 * e, x1: x1 * e, y1: y1 * e, texto });
    },
  };
  motor.zonaEm = e => Object.fromEntries(Object.entries(ZONAS[projeto.zona]).map(([k, v]) => [k, Math.round(v / e)]));
  F = await require(path.join(info.pasta, 'formato.js'))(motor);
  const sup = F.superficie;
  motor.zona = motor.zonaEm(sup.escala);
  if (F.preparar) await F.preparar();
  const def = await require(path.join(pasta, 'cena.js'))(F.kit, motor);
  if (!def.cenas || !def.cenas.length) throw Error('cena.js não define "cenas"');

  /* ---- tempo ---- */
  const tempo = criarTempo(words, def.marcos, {
      cauda: def.cauda || projeto.cauda || 1.2,
      roteiro: narrado ? def.tempo && { partes: def.tempo.partes } : def.tempo || {},
    }),
    { D, em } = tempo;
  /* ---- simulações: calculadas uma vez, no momento em que alguém pergunta por elas ----
     assim uma fala pode esperar por um evento: falas: { conclusao: 'bolas.estouro+0.5' } */
  const sims = {},
    defs = def.simulacoes || {},
    abertas = new Set(),
    js = d =>
      fs
        .readdirSync(d)
        .filter(f => f.endsWith('.js'))
        .sort()
        .map(f => path.join(d, f)),
    chave = !def.simulacoes
      ? ''
      : [...js(pasta), ...js(info.pasta), path.join(__dirname, 'simulacao.js')]
          .map(f => fs.readFileSync(f, 'utf8'))
          .join('\0');
  function sim(n) {
    if (sims[n]) return sims[n];
    const s = defs[n];
    if (!s) throw Error(`simulação "${n}" não existe. Simulações: ${Object.keys(defs).join(', ') || 'nenhuma'}`);
    if (abertas.has(n)) throw Error(`a simulação "${n}" usa um evento dela mesma em "de" ou "ate"`);
    abertas.add(n);
    return (sims[n] = simular(n, s, em(s.de === undefined ? 'inicio' : s.de), em(s.ate === undefined ? 'fim' : s.ate), {
      pasta,
      chave,
      semCache,
    }));
  }
  /* evento que não aconteceu devolve lista vazia e um aviso: em algumas rodadas nada encosta em nada */
  const eventosDe = ref => {
    const [n, tipo] = String(ref).split('.'),
      s = sim(n);
    if (!s.por[tipo]) avisos.add(`a simulação "${n}" não gerou "${tipo}". Eventos: ${Object.keys(s.por).join(', ') || 'nenhum'}`);
    return s.por[tipo] || [];
  };
  tempo.tambem(n => {
    const m = String(n).match(/^([^.#]+)\.([^.#]+)(?:#(\d+))?$/);
    if (!m || !defs[m[1]]) return undefined;
    const L = sim(m[1]).do(m[2]),
      e = L[(m[3] || 1) - 1];
    if (!e) throw Error(`"${n}": só houve ${L.length} evento(s) desse tipo`);
    return e.t;
  });

  const quente = new Set(
      lista(def.destaques)
        .flatMap(s => s.split(/\s+/))
        .map(util.normalizar),
    ),
    cues = [],
    vozes = [];
  const poeLegendas = ws => {
    for (const c of legendar(ws, F.medir, F.larguraLegenda)) {
      let i = c.de;
      c.palavras = c.lines.map(l =>
        l
          .split(' ')
          .filter(Boolean)
          .map(texto => {
            const w = ws[i++];
            return {
              texto,
              start: w ? w.start : c.start,
              end: w ? w.end : c.end,
              quente: quente.has(util.normalizar(texto)),
            };
          }),
      );
      cues.push(c);
    }
  };
  if (narrado) {
    if (!fs.existsSync(path.join(pasta, 'audio/voz.wav'))) throw Error('falta audio/voz.wav: rode scripts/alinhar.js');
    vozes.push({ arquivo: path.join(pasta, 'audio/voz.wav'), t: 0 });
    poeLegendas(words);
  } else {
    /* cada fala curta entra onde a cena mandar */
    const lugar = def.falas || {};
    for (const n of Object.keys(lugar))
      if (!textos[n]) throw Error(`cena.js coloca a fala "${n}", mas ela não está em roteiro.txt`);
    for (const n of Object.keys(textos))
      if (!lugar[n])
        throw Error(
          `a fala "${n}" está em roteiro.txt, mas cena.js não diz quando ela entra (falas: { ${n}: 'parte' })`,
        );
    const L = Object.entries(lugar)
      .map(([nome, q]) => {
        const o = typeof q === 'object' ? q : { em: q },
          a = em(o.em),
          ps = separar(textos[nome]);
        if (modo === 'pouca-fala') {
          const f = al.falas[nome];
          if (!f) throw Error(`falta o áudio da fala "${nome}". Rode alinhar.js ou teste-audio.js de novo`);
          const ws = limparPalavras(f.words).map(w => ({ text: w.text, start: w.start + a, end: w.end + a }));
          vozes.push({ arquivo: path.join(pasta, 'audio', f.arquivo), t: a });
          return { nome, a, b: ws.at(-1).end, ws };
        }
        // sem voz: a frase fica na tela o tempo de ser lida
        const b = o.ate === undefined ? a + Math.max(1.4, ps.length / 2.8 + 0.6) : em(o.ate),
          peso = ps.map(p => p.length + 2),
          soma = peso.reduce((x, y) => x + y, 0);
        let t = a;
        return {
          nome,
          a,
          b,
          ws: ps.map((text, i) => ({ text, start: t, end: (t += ((b - a - 0.12) * peso[i]) / soma) })),
        };
      })
      .sort((x, y) => x.a - y.a);
    L.forEach((f, i) => {
      const p = L[i + 1];
      if (f.b > D - 0.05)
        throw Error(
          `a fala "${f.nome}" termina em ${f.b.toFixed(1)} s, mas o vídeo acaba em ${D.toFixed(1)} s. Comece antes, encurte o texto ou aumente tempo.duracao`,
        );
      if (p && f.b > p.a)
        throw Error(
          `a fala "${f.nome}" vai até ${f.b.toFixed(1)} s e bate na "${p.nome}", que começa em ${p.a.toFixed(1)} s`,
        );
      poeLegendas(f.ws);
    });
    words = L.flatMap(f => f.ws);
    tempo.marcar(def.marcos, words);
  }
  const SIL = silabas(words); // também sem voz: o rosto acompanha a frase que está na tela
  if (modo === 'sem-fala') words = [];
  const fimVoz = words.length ? words.at(-1).end : 0;
  for (const n of Object.keys(defs)) sim(n);


  /* ---- cenas, textos e efeitos ---- */
  const cenas = def.cenas.map((c, i) => {
    const a = i ? em(c.de) : 0;
    return { ...c, a, b: i + 1 < def.cenas.length ? em(def.cenas[i + 1].de) : D };
  });
  cenas.forEach((c, i) => {
    if (!(c.b > c.a))
      throw Error(`cena "${c.id || i}" termina antes de começar (${c.a.toFixed(2)} → ${c.b.toFixed(2)} s)`);
  });
  const jan = (x, c) => {
    const a = x.de === undefined ? c.a : em(x.de),
      b = Math.max(x.ate === undefined ? c.b : em(x.ate), a + 0.9);
    return { ...x, a, b: Math.min(b, D) };
  };
  cenas.forEach(c => {
    c.T = [...lista(c.titulo), ...lista(c.titulos)].map(x => jan(x, c));
    // um título sem "ate" sai quando o próximo entra
    c.T.forEach((x, i) => {
      const p = c.T.filter((y, j) => j !== i && y.a > x.a + 0.3).sort((u, v) => u.a - v.a)[0];
      if (x.ate === undefined && p) x.b = Math.min(x.b, p.a);
    });
    c.R = lista(c.rotulos).map(x => jan(x, c));
    // aviso: 'escala' é o atalho para o texto padrão
    c.V = lista(c.aviso).map(x =>
      jan(typeof x === 'string' ? { texto: x === 'escala' ? ESCALA : x } : { texto: ESCALA, ...x }, c),
    );
    if (c.V.length && !F.aviso) throw Error(`o formato ${info.nome} não tem a peça "aviso"`);
  });
  const efeitos = [...lista(def.efeitos), ...cenas.flatMap(c => lista(c.efeitos))].flatMap(e => {
    if (!e.eventos) return [{ ...e, t: em(e.em), dur: e.ate ? em(e.ate) - em(e.em) : e.dur }];
    // um som por evento da simulação, com espaço mínimo entre eles para não virar ruído
    const de = e.de === undefined ? 0 : em(e.de),
      ate = e.ate === undefined ? D : em(e.ate),
      val = (v, x, i) => (typeof v === 'function' ? v(x, i) : v);
    let ult = -9;
    return eventosDe(e.eventos)
      .filter(x => {
        if (x.t < de || x.t > ate || x.t - ult < (e.min === undefined ? 0.05 : e.min)) return false;
        ult = x.t;
        return true;
      })
      .map((x, i) => ({ som: e.som, t: x.t, f: val(e.f, x, i), g: val(e.g, x, i), dur: val(e.dur, x, i) }));
  });

  if (def.balbucio && modo === 'sem-fala') efeitos.push(...balbuciar(SIL, def.balbucio === true ? {} : def.balbucio));

  function contexto(c, t, capa) {
    const x = {
      t,
      tl: t - c.a,
      p: util.lin(t, c.a, c.b),
      D,
      capa,
      em,
      cena: c,
      ramp: (ref, d = 0.5) => util.ramp(t, em(ref), em(ref) + d),
      lin: (ref, d = 0.5) => util.lin(t, em(ref), em(ref) + d),
      pulo: (ref, d = 0.4) => util.back(util.lin(t, em(ref), em(ref) + d)),
      entre: (r0, r1, f = 0.3) => util.win(t, em(r0), em(r1), f),
      ate: (r0, r1) => util.ramp(t, em(r0), em(r1)),
      batida: (ref, q = 5) => {
        const u = t - em(ref);
        return u < 0 ? 0 : Math.exp(-u * q);
      },
      desde: ref => t - em(ref),
      kf: k =>
        util.kf(
          t,
          k.map(q => [em(q[0]), ...q.slice(1)]),
        ),
      falando: words.some(w => t >= w.start - 0.02 && t < w.end + 0.03),
      legenda: cues.some(q => t >= q.start && t < q.end),
      fala: boca(SIL, t),
      sim: {},
      /* eventos dos últimos "janela" segundos, cada um com ha = há quanto tempo aconteceu */
      eventos: (ref, janela = 1) =>
        eventosDe(ref)
          .filter(e => e.t <= t && e.t > t - janela)
          .map(e => ({ ...e, ha: t - e.t })),
      contar: ref => eventosDe(ref).filter(e => e.t <= t).length,
    };
    for (const n in sims) Object.defineProperty(x.sim, n, { enumerable: true, get: () => sims[n].em(t) });
    return x;
  }
  async function desenhar(c, t, capa) {
    const x = contexto(c, t, capa);
    /* enquanto a cena desenha, todo texto que ela escreve é anotado; na capa não */
    sup.anotar = capa
      ? null
      : (x0, y0, x1, y1, s, decor) => motor.registrar(decor ? 'decorativo' : 'cena', x0, y0, x1, y1, s);
    try {
      await c.desenhar(x, F.kit);
    } finally {
      sup.anotar = null;
    }
    if (sup.tipo === 'pixel') sup.A = 1;
    if (capa) return;
    for (const l of c.V) if (t >= l.a && t < l.b) F.aviso(l, t);
    for (const l of c.R)
      if (t >= l.a && t < l.b) {
        const alvo = typeof l.alvo === 'function' ? l.alvo(x, F.kit) : l.alvo;
        if (alvo !== null) F.rotulo({ ...l, alvo }, t);
      }
    for (const l of c.T) if (t >= l.a && t < l.b) F.titulo(l, t);
  }
  function selo(s) {
    if (sup.tipo === 'pixel') {
      const f = sup.FONT.s ? 's' : Object.keys(sup.FONT)[0];
      if (f) sup.texto(s, sup.W / 2, Math.round(sup.H * 0.93), { f, al: 'c', cor: '#ff8a7a' });
    } else {
      const g = sup.ctx;
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1;
      g.font = 'bold 34px sans-serif';
      g.lineJoin = 'round';
      g.textAlign = 'center';
      g.lineWidth = 8;
      g.strokeStyle = '#000';
      g.fillStyle = '#ff8a7a';
      g.strokeText(s, sup.W / 2, sup.H * 0.93);
      g.fillText(s, sup.W / 2, sup.H * 0.93);
      g.restore();
    }
  }
  async function frame(t, { capa = false } = {}) {
    caixas.length = 0;
    t = util.clamp(t, 0, D - 0.001);
    let i = cenas.findIndex(c => t < c.b);
    if (i < 0) i = cenas.length - 1;
    sup.comeca();
    let k = -1;
    for (let j = 1; j < cenas.length && !capa; j++) {
      const e = cenas[j].entra === undefined ? F.entrada : cenas[j].entra;
      if (e && e !== 'corte' && t >= cenas[j].a - 0.1 && t < cenas[j].a + 0.14) k = j;
    }
    if (k < 0) await desenhar(cenas[i], t, capa);
    else {
      const c = cenas[k],
        e = c.entra === undefined ? F.entrada : c.entra;
      await desenhar(cenas[k - 1], Math.min(t, c.a - 0.001));
      sup.guardar();
      caixas.length = 0;
      sup.comeca();
      await desenhar(c, Math.max(t, c.a));
      sup.transicao(e, util.lin(t, c.a - 0.1, c.a + 0.14), F.corTransicao);
    }
    if (capa) F.capa(def.capa.linhas, def.capa);
    else {
      const q = cues.find(q => t >= q.start && t < q.end);
      if (q) F.legenda(q, t);
    }
    if (teste && !capa) selo('TESTE SEM VOZ');
    return sup;
  }
  /* no modo sem-fala sem frases, o SRT descreve os títulos, para acessibilidade */
  const srt = cues.length
    ? cues
    : cenas
        .flatMap(c => c.T.map(x => ({ start: x.a, end: x.b, lines: [x.texto, x.sub].filter(Boolean) })))
        .sort((a, b) => a.start - b.start);
  return {
    pasta,
    projeto,
    modo,
    info,
    F,
    sup,
    def,
    cenas,
    cues,
    srt,
    efeitos,
    vozes,
    words,
    sims,
    roteiro: narrado ? roteiro : Object.values(textos).join(' '),
    teste,
    tempo,
    D,
    fimVoz,
    frame,
    caixas,
    avisos,
    contexto,
    motor,
    zona: ZONAS[projeto.zona],
    sons: F.sons,
    trilha: def.trilha || projeto.trilha || F.trilha || 'curiosa',
  };
}
/* trabalhos em paralelo que a máquina aguenta: deixa núcleos livres e ~1,5 GB por processo */
const trabalhos = () => Math.max(1, Math.min(6, os.cpus().length - 2, Math.floor(os.totalmem() / 1.5e9)));
module.exports = { montar, listarFormatos, acharFormato, FALAS, ZONAS, RAIZ, trabalhos };
