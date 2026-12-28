/* Simulação com passo e semente fixos. É calculada uma vez, guardada em saida/cache e lida por todos os processos do
   render: qualquer quadro, em qualquer ordem, mostra o mesmo resultado.
   Na cena:
     simulacoes: {
       bolas: {
         de: 'jogo', ate: 'fecho', semente: 7, passo: 1 / 240,
         inicio: sorte => ({ total: 1, xy: [540, 800], v: [300, 0] }),       // estado inicial
         avancar: (e, dt, { t, sorte, evento }) => { ...; evento('colisao', { x, y }) },   // muda o estado
         foto: e => ({ total: e.total, xy: [...e.xy] }),                     // o que o desenho precisa
       },
     }
   No desenho: c.sim.bolas.xy, c.eventos('bolas.colisao', 0.3), c.contar('bolas.colisao').
   No tempo:   'bolas.colisao' é o instante do 1º evento, 'bolas.colisao#3' o do 3º.
   No som:     efeitos: [{ som: 'pop', eventos: 'bolas.colisao', f: e => 400 + e.forca }] */
const fs = require('fs'),
  path = require('path'),
  v8 = require('v8'),
  crypto = require('crypto');

/* sorteio com semente: sorte() 0..1, sorte.entre(a, b), sorte.inteiro(n) 0..n-1 */
function sorteio(semente) {
  let s = (semente * 2654435761) >>> 0;
  const f = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.entre = (a, b) => a + (b - a) * f();
  f.inteiro = n => Math.floor(f() * n);
  return f;
}

function calcular(def, duracao) {
  const passo = def.passo || 1 / 240,
    cada = Math.max(1, Math.round(1 / (def.fps || 60) / passo)),
    N = Math.ceil(duracao / passo),
    sorte = sorteio(def.semente === undefined ? 1 : def.semente),
    eventos = [],
    fotos = [],
    foto = def.foto || structuredClone;
  if (N > 2e6) throw Error('simulação longa demais: use um passo maior');
  const estado = def.inicio(sorte);
  let t = 0;
  const x = { t: 0, sorte, evento: (tipo, dados = {}) => eventos.push({ ...dados, tipo, t }) };
  for (let i = 0; i <= N; i++) {
    if (i % cada === 0) fotos.push(foto(estado));
    x.t = t = i * passo;
    def.avancar(estado, passo, x);
    t = (i + 1) * passo;
  }
  fotos.push(foto(estado));
  if (eventos.length > 2e5) throw Error('simulação com eventos demais: registre só os que importam');
  return { eventos, fotos, dt: cada * passo };
}

const mistura = (a, b, u) => {
  if (!b || u <= 0) return a;
  const o = {};
  for (const k in a) {
    const x = a[k],
      y = b[k];
    if (x && y && typeof x === 'object' && x.length && x.length === y.length && typeof x[0] === 'number') {
      const z = (o[k] = new x.constructor(x.length));
      for (let i = 0; i < x.length; i++) z[i] = x[i] + (y[i] - x[i]) * u;
    } else o[k] = x;
  }
  return o;
};

/* a, b: início e fim no tempo do vídeo; semCache: usado pela validação para comparar duas contas */
function simular(nome, def, a, b, { pasta, chave = '', semCache = false } = {}) {
  for (const k of ['inicio', 'avancar'])
    if (typeof def[k] !== 'function') throw Error(`simulação "${nome}" sem a função ${k}`);
  const id = crypto
      .createHash('sha1')
      .update([chave, nome, def.semente, def.passo, def.fps, (b - a).toFixed(4), process.version].join('|'))
      .digest('hex')
      .slice(0, 16),
    dir = path.join(pasta, 'saida', 'cache'),
    arq = path.join(dir, `sim-${nome}-${id}.bin`);
  let R;
  if (!semCache && fs.existsSync(arq)) R = v8.deserialize(fs.readFileSync(arq));
  else {
    R = calcular(def, b - a);
    if (!semCache) {
      fs.mkdirSync(dir, { recursive: true });
      const tmp = `${arq}.${process.pid}`;
      fs.writeFileSync(tmp, v8.serialize(R));
      fs.renameSync(tmp, arq);
      for (const f of fs.readdirSync(dir)) // sobra de versões anteriores desta simulação
        if (f.startsWith(`sim-${nome}-`) && f.endsWith('.bin') && !f.includes(id)) fs.rmSync(path.join(dir, f), { force: true });
    }
  }
  const eventos = R.eventos.map(e => ({ ...e, t: e.t + a })),
    tipos = [...new Set(eventos.map(e => e.tipo))],
    por = Object.fromEntries(tipos.map(k => [k, eventos.filter(e => e.tipo === k)]));
  return {
    a,
    b,
    eventos,
    por,
    bruto: R,
    em(t) {
      const q = Math.max(0, Math.min(t - a, b - a)) / R.dt,
        i = Math.min(R.fotos.length - 1, Math.floor(q));
      return def.interpola === false ? R.fotos[i] : mistura(R.fotos[i], R.fotos[i + 1], q - i);
    },
    do(tipo) {
      if (!por[tipo]) throw Error(`a simulação "${nome}" não gerou "${tipo}". Eventos: ${tipos.join(', ') || 'nenhum'}`);
      return por[tipo];
    },
  };
}
module.exports = { simular, sorteio };
