/* Roda dentro do navegador. Carrega a cena da pessoa e devolve o quadro de qualquer instante t.
   Regra única: o quadro depende só de c.t. Relógio, acaso, animação CSS/SVG e fontes são controlados daqui. */
const clonar = Math.random;
let SEM = 0, // vem de padroes.json: outra semente, outro sorteio
  semente = 1;
Math.random = () => {
  semente = (semente + 0x6d2b79f5) | 0;
  let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
let agora = 0;
performance.now = () => agora * 1000;
Date.now = () => 1.7e12 + agora * 1000;

/* os módulos do motor antigo servem aqui também: mesma régua de tempo e mesmas legendas */
/* no navegador, a tela de desenho já existe. Só falta ao caminho dizer a caixa em que cabe, que a tela do Node sabe: aqui quem mede é o SVG */
let regua;
class Caminho extends Path2D {
  constructor(d) {
    super(d);
    this.d = d;
  }
  computeTightBounds() {
    if (this.caixa || typeof this.d !== 'string') return this.caixa || [0, 0, 0, 0];
    if (!regua) {
      const s = document.body.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'svg'));
      s.setAttribute('style', 'position:absolute;width:0;height:0;visibility:hidden');
      regua = s.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'path'));
    }
    regua.setAttribute('d', this.d);
    const b = regua.getBBox();
    return (this.caixa = [b.x, b.y, b.x + b.width, b.y + b.height]);
  }
}
const guardados = {},
  TELA = { createCanvas: (w, h) => new OffscreenCanvas(w, h), Path2D: Caminho };
async function comum(nome) {
  if (guardados[nome]) return guardados[nome];
  const src = await (await fetch(`/motor/${nome}.js`)).text(),
    deps = {};
  for (const [, d] of src.matchAll(/require\('\.\/(\w+)'\)/g)) deps[`./${d}`] = await comum(d);
  const m = { exports: {} };
  new Function('module', 'exports', 'require', src)(m, m.exports, n => deps[n] || (n === '@napi-rs/canvas' ? TELA : undefined));
  return (guardados[nome] = m.exports);
}
const [util, { criarTempo, limparPalavras, separar }, { legendar }, { silabas, boca }, dados] = await Promise.all([comum('util'), comum('tempo'), comum('legendas'), comum('boca'), fetch('/dados.json').then(r => r.json())]);
SEM = (((dados.projeto.padroes || {}).semente || 1) - 1) * 7919;
semente += SEM;
const { clamp, lerp, ease, lin, ramp, win, back, kf } = util,
  lista = x => (x ? (Array.isArray(x) ? x : [x]) : []),
  avisos = new Set(),
  W = 1080,
  H = 1920;

/* ---- o que a cena recebe ---- */
const esperas = new Set(); // imagens de clipe pedidas no quadro atual
const acaso = s => {
  s += SEM;
  let a = Math.round(s * 7919) | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const mola = (u, freio = 5, voltas = 2) => (u <= 0 ? 0 : u >= 1.6 ? 1 : 1 - Math.exp(-freio * u) * Math.cos(voltas * 2 * Math.PI * u));
const curvas = {
  entra: u => clamp(u) ** 3,
  sai: u => 1 - (1 - clamp(u)) ** 3,
  suave: ease,
  forte: u => ((u = clamp(u)), u < 0.5 ? 16 * u ** 5 : 1 - (-2 * u + 2) ** 5 / 2),
  expo: u => (u >= 1 ? 1 : 1 - 2 ** (-10 * clamp(u))),
  quica: u => {
    u = clamp(u);
    const n = 7.5625, d = 2.75;
    return u < 1 / d ? n * u * u : u < 2 / d ? n * (u -= 1.5 / d) * u + 0.75 : u < 2.5 / d ? n * (u -= 2.25 / d) * u + 0.9375 : n * (u -= 2.625 / d) * u + 0.984375;
  },
  passa: back,
  mola,
};
const el = (raiz, marca, attrs = {}) => {
  const e = document.createElement(marca);
  for (const [k, v] of Object.entries(attrs)) k === 'style' ? (e.style.cssText = v) : e.setAttribute(k, v);
  raiz.append(e);
  return e;
};
const palco = {
  W, H, ...util, ...curvas, curvas, acaso, el,
  zona: dados.zona,
  projeto: dados.projeto,
  escala: devicePixelRatio,
  fala: dados.modo,
  /* tela de desenho 2D em pixels do vídeo */
  tela(raiz, { w = W, h = H, opaca = false } = {}) {
    const c = el(raiz, 'canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d', { alpha: !opaca });
    g.limpar = () => {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      g.filter = 'none';
      g.clearRect(0, 0, w, h);
    };
    return g;
  },
  html(raiz, marcacao) {
    const d = el(raiz, 'div', { style: 'position:absolute;inset:0' });
    d.innerHTML = marcacao;
    return d;
  },
  svg(raiz, marcacao, caixa = `0 0 ${W} ${H}`) {
    const t = document.createElement('template');
    t.innerHTML = /^\s*<svg/.test(marcacao) ? marcacao : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${caixa}">${marcacao}</svg>`;
    const s = t.content.firstElementChild;
    raiz.append(s);
    return s;
  },
  /* separa um texto em letras ou palavras para animar uma a uma. Devolve a lista de <span> */
  letras(alvo, por = 'letra') {
    alvo.setAttribute('data-texto', alvo.textContent);
    const o = [],
      nos = [],
      it = document.createTreeWalker(alvo, NodeFilter.SHOW_TEXT);
    while (it.nextNode()) nos.push(it.currentNode);
    for (const no of nos) {
      const cesto = document.createDocumentFragment();
      for (const p of no.textContent.split(/(\s+)/)) {
        if (/^\s*$/.test(p)) {
          if (p) cesto.append(p);
          continue;
        }
        const w = el(cesto, 'span', { style: 'display:inline-block;white-space:nowrap' });
        if (por === 'palavra') {
          w.textContent = p;
          o.push(w);
        } else for (const l of p) {
          const e = el(w, 'span', { style: 'display:inline-block' });
          e.textContent = l;
          o.push(e);
        }
      }
      no.replaceWith(cesto);
    }
    return o;
  },
  /* câmera na mão: deslocamento suave e irregular. m = palco.mao(c.t, 0.04) → m.x, m.y, m.giro */
  mao(t, forca = 1, vel = 1, semente = 0) {
    const q = i => forca * (0.7 * palco.ruido(t * 0.55 * vel, i * 9.1 + semente) + 0.3 * palco.ruido(t * 1.9 * vel, i * 5.3 + semente + 40));
    return { x: q(1), y: q(2), z: q(3), giro: q(4) * 0.25 };
  },
  /* garante a fonte antes de escrever em canvas: await palco.fonte('700 80px "Playfair Display"') */
  async fonte(css, texto = 'Ação 123') {
    const f = await document.fonts.load(css, texto);
    if (!f.length) throw Error(`fonte não instalada: ${css}. Instaladas: ${dados.familias.join(', ')}`);
    return css;
  },
  familias: dados.familias,
  async imagem(f) {
    const i = new Image();
    i.src = /^(data:|\/|blob:)/.test(f) ? f : '/projeto/' + f;
    await i.decode().catch(() => {
      throw Error(`não consegui abrir a imagem ${f}`);
    });
    return i;
  },
  /* vídeo da própria pessoa: const v = await palco.clipe('meu.mp4'); depois await v(t) devolve a imagem do instante */
  async clipe(f, o = {}) {
    const r = await fetch('/clipe?' + new URLSearchParams({ f, ...o }));
    if (!r.ok) throw Error(await r.text());
    const { base, n, fps } = await r.json(),
      fn = t => palco.imagem(base + String(clamp(Math.floor(t * fps) + 1, 1, n)).padStart(5, '0') + '.jpg');
    fn.duracao = n / fps;
    return fn;
  },
  /* algo em que um passo depende do anterior: calcula tudo antes e devolve ler(t)
     passo(estado, dt, i) altera o estado; foto(estado) devolve o que guardar (números ou listas de números) */
  simular({ duracao, passo, foto, inicio = {}, porSegundo = 120 }) {
    const n = Math.ceil(duracao * 30) + 1,
      sub = Math.round(porSegundo / 30),
      q = [foto(inicio)];
    for (let i = 1; i < n; i++) {
      for (let k = 0; k < sub; k++) passo(inicio, 1 / (30 * sub), (i - 1) * sub + k);
      q.push(foto(inicio));
    }
    const mistura = (a, b, u) => (typeof a === 'number' ? lerp(a, b, u) : ArrayBuffer.isView(a) || Array.isArray(a) ? Array.from(a, (x, i) => mistura(x, b[i], u)) : a && typeof a === 'object' ? Object.fromEntries(Object.keys(a).map(k => [k, mistura(a[k], b[k], u)])) : a);
    return t => {
      const x = clamp(t * 30, 0, n - 1),
        i = Math.min(n - 2, Math.floor(x));
      return n < 2 ? q[0] : mistura(q[i], q[i + 1], x - i);
    };
  },
  comum,
};
const preguica = (nome, arq) => {
  palco[nome] = async (...a) => (await import(arq))[nome](palco, ...a);
};
preguica('tres', './tres.js');
preguica('shader', './tres.js');
preguica('personagem', './personagem.js'); // qualquer personagem, em 2D ou 3D, a partir de uma ficha
preguica('texto3d', './tres.js');
preguica('chapas', './chapas.js'); // ilustração 2D em chapas, com acabamento trocável
preguica('amostras', './amostras.js'); // trilha escrita em amostras: await palco.amostras(a)
Object.assign(palco, await import('./ruido.js'));
const { ocupa, ocupa3d, zonas, limparZonas, anota, desenho } = await import('./zonas.js');
Object.assign(palco, { ocupa, ocupa3d, anota, comum });

/* ---- monta o vídeo ---- */
let V;
async function montar() {
  const { default: criar } = await import('/projeto/cena.js');
  if (typeof criar !== 'function') throw Error('cena.js do motor livre precisa de: export default async palco => ({ ... })');
  const def = await criar(palco),
    narrado = dados.modo === 'narrado',
    textos = dados.falas || {};
  if (!def || !Array.isArray(def.cenas) || !def.cenas.length) throw Error('cena.js não devolveu "cenas"');
  if (def.estilo) el(document.head, 'style').textContent = def.estilo;
  let words = narrado ? limparPalavras(dados.al) : [];
  let SIL = silabas(words);
  const tempo = criarTempo(words, def.marcos, { cauda: def.cauda || 1.2, roteiro: narrado ? def.tempo && { partes: def.tempo.partes } : { partes: { video: 1 }, ...def.tempo } }),
    { D, em } = tempo,
    vozes = narrado ? [{ arquivo: 'voz.wav', t: 0 }] : [];

  /* legendas */
  const lg = def.legenda === false ? null : { y: 1400, ...def.legenda },
    fora = el(document.body, 'div', { class: 'legenda' });
  if (lg && lg.css) fora.style.cssText += lg.css;
  if (lg && lg.classe) fora.className += ' ' + lg.classe;
  const cs = getComputedStyle(fora),
    medidor = document.createElement('canvas').getContext('2d');
  medidor.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  await document.fonts.load(medidor.font, 'Ação').catch(() => {});
  if (cs.letterSpacing !== 'normal') medidor.letterSpacing = cs.letterSpacing;
  const caixa = s => (cs.textTransform === 'uppercase' ? s.toUpperCase() : s),
    medir = s => medidor.measureText(caixa(s)).width,
    larg = (lg && lg.largura) || W - parseFloat(cs.left) - parseFloat(cs.right) - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight),
    quente = new Set(lista(def.destaques).flatMap(s => s.split(/\s+/)).map(util.normalizar)),
    cues = [];
  const poe = ws => {
    // porVez: 1 a 3 palavras por vez, sem atravessar o fim da frase
    const curta = n => {
      const o = [];
      for (let i = 0; i < ws.length; ) {
        let j = i + 1;
        while (j < ws.length && j - i < n && !/[.!?…:;,]["”»]?$/.test(ws[j - 1].text) && medir(ws.slice(i, j + 1).map(w => w.text).join(' ')) <= larg) j++;
        const fim = ws[j - 1].end, prox = ws[j] ? ws[j].start : 1e9;
        o.push({ de: i, start: ws[i].start, end: prox - fim < 0.45 ? prox : fim + 0.15, lines: [ws.slice(i, j).map(w => w.text).join(' ')] });
        i = j;
      }
      return o;
    };
    for (const c of lg && lg.porVez ? curta(lg.porVez) : legendar(ws, medir, larg)) {
      let i = c.de;
      c.palavras = c.lines.map(l => l.split(' ').filter(Boolean).map(texto => {
        const w = ws[i++] || c;
        return { texto, start: w.start, end: w.end, quente: quente.has(util.normalizar(texto)) };
      }));
      cues.push(c);
    }
  };
  if (narrado) poe(words);
  else {
    const lugar = def.falas || {};
    for (const n of Object.keys(lugar)) if (!textos[n]) throw Error(`cena.js coloca a fala "${n}", mas ela não está em roteiro.txt`);
    for (const n of Object.keys(textos)) if (!lugar[n]) throw Error(`a fala "${n}" está em roteiro.txt, mas cena.js não diz quando ela entra (falas: { ${n}: 'parte' })`);
    const L = Object.entries(lugar).map(([nome, q]) => {
      const o = typeof q === 'object' ? q : { em: q }, a = em(o.em), ps = separar(textos[nome]);
      if (dados.modo === 'pouca-fala') {
        const f = dados.al.falas[nome];
        if (!f) throw Error(`falta o áudio da fala "${nome}". Rode alinhar.js ou teste-audio.js de novo`);
        const ws = limparPalavras(f.words).map(w => ({ text: w.text, start: w.start + a, end: w.end + a }));
        vozes.push({ arquivo: f.arquivo, t: a });
        return { nome, a, b: ws.at(-1).end, ws };
      }
      const b = o.ate === undefined ? a + Math.max(1.4, ps.length / 2.8 + 0.6) : em(o.ate), peso = ps.map(p => p.length + 2), soma = peso.reduce((x, y) => x + y, 0);
      let t = a;
      return { nome, a, b, ws: ps.map((text, i) => ({ text, start: t, end: (t += ((b - a - 0.12) * peso[i]) / soma) })) };
    }).sort((x, y) => x.a - y.a);
    L.forEach((f, i) => {
      const p = L[i + 1];
      if (f.b > D - 0.05) throw Error(`a fala "${f.nome}" termina em ${f.b.toFixed(1)} s, mas o vídeo acaba em ${D.toFixed(1)} s. Comece antes, encurte ou aumente tempo.duracao`);
      if (p && f.b > p.a) throw Error(`a fala "${f.nome}" vai até ${f.b.toFixed(1)} s e bate na "${p.nome}", que começa em ${p.a.toFixed(1)} s`);
      poe(f.ws);
    });
    words = L.flatMap(f => f.ws);
    tempo.marcar(def.marcos, words);
    SIL = silabas(words); // também sem voz: a boca acompanha a frase que está na tela
    if (dados.modo === 'sem-fala') words = [];
  }

  /* cenas e camadas */
  const contexto = (t, q, capa) => ({
    t, capa, D, em,
    tl: t - q.a,
    p: lin(t, q.a, q.b),
    sai: q.depois ? lin(t, q.b, q.b + q.depois) : 0, // 0 → 1 enquanto a próxima cena já está na tela
    dura: q.b - q.a,
    lin: (r, d = 0.5) => lin(t, em(r), em(r) + d),
    ramp: (r, d = 0.5) => ramp(t, em(r), em(r) + d),
    pulo: (r, d = 0.4) => back(lin(t, em(r), em(r) + d)),
    mola: (r, d = 0.8, freio, voltas) => mola((t - em(r)) / d, freio, voltas),
    entre: (a, b, f = 0.3) => win(t, em(a), em(b), f),
    ate: (a, b, curva = ease) => curva(lin(t, em(a), em(b))),
    batida: (r, q = 5) => (t < em(r) ? 0 : Math.exp(-(t - em(r)) * q)),
    desde: r => t - em(r),
    kf: k => kf(t, k.map(q => [em(q[0]), ...q.slice(1)])),
    falando: words.some(w => t >= w.start - 0.02 && t < w.end + 0.03),
    fala: boca(SIL, t), // forma da boca: { abre, largo, forca }
  });
  const ids = new Set(),
    monta = async (x, i, z) => {
      const raiz = el(document.body, 'div', { class: 'camada', id: x.id });
      raiz.style.zIndex = z;
      if (typeof x.cena !== 'function') throw Error(`a cena "${x.id}" precisa de cena: async (raiz) => c => { ...desenha o quadro... }`);
      const quadro = await x.cena(raiz, palco);
      if (typeof quadro !== 'function') throw Error(`cena da "${x.id}" precisa devolver uma função c => { ... }, que desenha o quadro do instante c.t`);
      return { ...x, raiz, quadro };
    };
  const cenas = [];
  for (const [i, x] of def.cenas.entries()) {
    const a = i ? em(x.de) : 0, b = i + 1 < def.cenas.length ? em(def.cenas[i + 1].de) : D;
    if (!x.id || ids.has(x.id)) throw Error(`cada cena precisa de um id só dela (problema na cena ${i + 1})`);
    ids.add(x.id);
    if (!(b > a)) throw Error(`cena "${x.id}" termina antes de começar (${a.toFixed(2)} → ${b.toFixed(2)} s)`);
    cenas.push({ ...(await monta(x, i, x.porCima ? 200 - i : 10 + i)), a, b, depois: x.depois || 0 });
  }
  const sempre = [];
  for (const [n, z] of [['fundo', 1], ['frente', 500]])
    if (def[n]) sempre.push({ ...(await monta({ id: '_' + n, cena: def[n] }, 0, z)), a: 0, b: D });
  fora.style.zIndex = 900;
  if (dados.al && dados.al.teste) el(document.body, 'div', { class: 'selo', 'data-decorativo': '', style: 'z-index:999' }).textContent = 'TESTE SEM VOZ';

  const efeitos = [...lista(def.efeitos), ...def.cenas.flatMap(c => lista(c.efeitos))].map(e => ({ ...e, t: em(e.em), dur: e.ate ? em(e.ate) - em(e.em) : e.dur }));
  let cueNaTela;
  const legenda = t => {
    const q = cues.find(q => t >= q.start && t < q.end);
    fora.style.display = lg && q ? '' : 'none';
    if (!lg || !q) return;
    fora.style.top = (typeof lg.y === 'function' ? lg.y(t) : lg.y) + 'px';
    if (cueNaTela !== q) {
      cueNaTela = q;
      fora.textContent = '';
      for (const l of q.palavras) {
        const d = el(fora, 'span', { class: 'linha' });
        l.forEach((p, i) => {
          const s = el(d, 'span');
          s.textContent = p.texto;
          p.el = s;
          if (i < l.length - 1) d.append(' ');
        });
      }
    }
    for (const p of q.palavras.flat()) p.el.className = `palavra${t >= p.start - 0.08 ? ' dita' : ''}${t >= p.start - 0.08 && t < p.end ? ' agora' : ''}${p.quente ? ' destaque' : ''}`;
    if (lg.quadro) lg.quadro(fora, q, t);
  };
  async function quadro(t, capa = false) {
    t = agora = clamp(t, 0, D - 1e-3);
    let i = cenas.findIndex(c => t < c.b);
    if (i < 0) i = cenas.length - 1;
    limparZonas();
    for (const [j, x] of [...cenas, ...sempre].entries()) {
      const viva = j >= cenas.length || j === i || (!capa && j < i && t < x.b + x.depois);
      x.raiz.style.display = viva ? '' : 'none';
      if (!viva) continue;
      semente = Math.round(t * 30) * 101 + j + SEM; // Math.random dentro do quadro é o mesmo em qualquer processo
      await x.quadro(contexto(t, x, capa), palco);
    }
    legenda(t);
    if (capa) fora.style.display = 'none';
    // animações CSS, Web Animations e SVG obedecem ao tempo da cena em que estão
    for (const a of document.getAnimations()) {
      const no = a.effect && a.effect.target, dono = no && [...cenas, ...sempre].find(x => x.raiz.contains(no));
      a.pause();
      a.currentTime = (t - (dono ? dono.a : 0)) * 1000;
    }
    for (const s of document.querySelectorAll('svg')) if (s.querySelector('animate,animateTransform,animateMotion,set')) {
      const dono = cenas.find(x => x.raiz.contains(s));
      s.pauseAnimations();
      s.setCurrentTime(Math.max(0, t - (dono ? dono.a : 0)));
    }
    await document.fonts.ready;
  }
  return { def, tempo, D, em, cenas, cues, efeitos, words, vozes, quadro };
}

/* ---- textos na tela, para a conferência ---- */
function textos() {
  const blocos = new Map(),
    r = document.createRange(),
    it = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = it.nextNode()); ) {
    const s = n.textContent.trim(), pai = n.parentElement;
    if (!s || !pai || /^(SCRIPT|STYLE|TITLE|DESC)$/i.test(pai.tagName) || pai.closest('[data-decorativo]')) continue;
    let alfa = 1, oculto = false, bloco = null;
    for (let e = pai; e && e !== document.body; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden') oculto = true;
      alfa *= +cs.opacity;
      if (!bloco && (e.hasAttribute('data-texto') || e.tagName === 'text' || e.classList.contains('legenda') || !/inline|contents|none/.test(cs.display))) bloco = e;
    }
    if (oculto || alfa < 0.35) continue;
    r.selectNodeContents(n);
    const b = r.getBoundingClientRect();
    if (b.width < 2 || b.height < 2 || b.right < 0 || b.left > W || b.bottom < 0 || b.top > H) continue;
    bloco = pai.closest('[data-texto]') || pai.closest('.legenda') || bloco || pai;
    const m = blocos.get(bloco) || { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, texto: '', px: 0, tipo: bloco.classList.contains('legenda') ? 'legenda' : 'texto' },
      folga = b.height * 0.14; // a caixa da linha é mais alta que a letra
    blocos.set(bloco, { ...m, x0: Math.min(m.x0, b.left), y0: Math.min(m.y0, b.top + folga), x1: Math.max(m.x1, b.right), y1: Math.max(m.y1, b.bottom - folga), texto: (m.texto + (bloco.hasAttribute('data-texto') ? '' : ' ') + s).trim(), px: Math.max(m.px, parseFloat(getComputedStyle(pai).fontSize)) });
  }
  return [...blocos.values()].map(b => ({ ...b, texto: b.texto.slice(0, 40) }));
}
/* fonte pedida e não instalada cairia em silêncio na padrão do navegador */
function fontesFaltando() {
  const genericas = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-\w+|emoji|math|inherit|initial)$/i,
    tem = new Set([...document.fonts].map(f => f.family.replace(/["']/g, '').toLowerCase())),
    falta = new Set();
  for (const e of document.body.querySelectorAll('*')) {
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || /^(SCRIPT|STYLE)$/.test(e.tagName) || e.closest('.selo')) continue;
    const f = getComputedStyle(e).fontFamily.split(',')[0].replace(/["']/g, '').trim();
    if (f && !genericas.test(f) && !tem.has(f.toLowerCase())) falta.add(f);
  }
  return [...falta];
}
const wav = b => {
  const n = b.length, o = new DataView(new ArrayBuffer(44 + n * 4)), txt = (i, s) => [...s].forEach((c, k) => o.setUint8(i + k, c.charCodeAt(0)));
  txt(0, 'RIFF'); o.setUint32(4, 36 + n * 4, true); txt(8, 'WAVEfmt '); o.setUint32(16, 16, true); o.setUint16(20, 1, true); o.setUint16(22, 2, true);
  o.setUint32(24, 48000, true); o.setUint32(28, 192000, true); o.setUint16(32, 4, true); o.setUint16(34, 16, true); txt(36, 'data'); o.setUint32(40, n * 4, true);
  const E = b.getChannelData(0), Di = b.getChannelData(1);
  let pico = 1e-9;
  for (let i = 0; i < n; i++) pico = Math.max(pico, Math.abs(E[i]), Math.abs(Di[i]));
  const g = 0.89 / pico;
  for (let i = 0; i < n; i++) { o.setInt16(44 + i * 4, E[i] * g * 32767, true); o.setInt16(46 + i * 4, Di[i] * g * 32767, true); }
  return { bytes: o.buffer, mudo: pico < 1e-4 };
};
/* o que a cena promete, com os instantes já em segundos. A conferência cobra no MP4 */
const promessas = (def, V) => ({
  reservas: lista(def.reservas).map(r => {
    if (!r.nome || !r.cor || r.desde === undefined) throw Error('cada reserva precisa de { nome, cor: "#rrggbb", desde: instante }');
    return { ...r, desde: V.em(r.desde) };
  }),
  paradas: [
    ...lista(def.paradas).map(p => ({ de: V.em(p.de), ate: V.em(p.ate), porque: p.porque })),
    ...V.cenas.filter(c => c.parada).map(c => ({ de: c.a, ate: c.b, porque: c.parada })),
  ].map(p => {
    if (typeof p.porque !== 'string' || p.porque.length < 8) throw Error('trecho parado de propósito precisa de porque: "..."');
    return p;
  }),
});
window.motor = {
  async montar() {
    V = await montar();
    const { def } = V;
    return {
      D: V.D, partes: V.tempo.partes, marcos: V.tempo.marcos, cues: V.cues.map(({ start, end, lines }) => ({ start, end, lines })), vozes: V.vozes, words: V.words,
      cenas: V.cenas.map(({ id, a, b }) => ({ id, a, b })), efeitos: V.efeitos.length, temTrilha: !!def.trilha, temLegenda: def.legenda !== false, ...promessas(def, V),
      capa: V.em(def.capa && def.capa.em !== undefined ? def.capa.em : Math.min(1.5, V.D / 3)), borrao: Math.max(1, Math.min(8, Math.round(def.borrao || 1))),
    };
  },
  em: r => V.em(r),
  quadro: (t, capa) => V.quadro(t, capa),
  textos, fontesFaltando,
  avisos: () => [...avisos],
  zonas, desenho,
  gpu: () => {
    const g = document.createElement('canvas').getContext('webgl2'), e = g && g.getExtension('WEBGL_debug_renderer_info');
    return g ? g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER) : null;
  },
  async som() {
    const { compor } = await import('./audio.js'),
      r = wav(await compor(palco, V));
    if (r.mudo) return false;
    await fetch('/recebe/cama.wav', { method: 'POST', body: r.bytes });
    return true;
  },
};
window.pronto = true;
