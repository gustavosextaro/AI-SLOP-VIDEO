/* Motor livre, lado do Node: abre o projeto no navegador e entrega quadros, tempos, som e textos. */
const fs = require('fs'),
  path = require('path'),
  { FALAS } = require('../formatos'),
  { lerFalas } = require('../tempo'),
  ritmo = require('../ritmo'),
  { ler: lerPadroes } = require('../padroes'),
  { servir, familias } = require('./servidor'),
  { abrir } = require('./navegador');
const ZONAS = { organico: { x0: 56, x1: 984, y0: 210, y1: 1500 }, anuncio: { x0: 65, x1: 1015, y0: 269, y1: 1248 } };

const TRAVOU = Symbol('travou'),
  prazo = (p, ms) => {
    let r;
    p.catch(() => {});
    return Promise.race([p, new Promise(ok => (r = setTimeout(ok, ms, TRAVOU)))]).finally(() => clearTimeout(r));
  };
const ehLivre = pasta => {
  try {
    return JSON.parse(fs.readFileSync(path.join(pasta, 'projeto.json'), 'utf8')).motor === 'livre';
  } catch {
    return false;
  }
};
function ler(pasta) {
  const P = f => path.join(pasta, f);
  for (const f of ['projeto.json', 'roteiro.txt', 'cena.js']) if (!fs.existsSync(P(f))) throw Error(`falta ${f} em ${pasta}`);
  const projeto = { idioma: 'pt-BR', zona: 'organico', fala: 'sem-fala', ...JSON.parse(fs.readFileSync(P('projeto.json'), 'utf8')) },
    modo = projeto.fala,
    roteiro = fs.readFileSync(P('roteiro.txt'), 'utf8').trim();
  if (!ZONAS[projeto.zona]) throw Error(`zona "${projeto.zona}" não existe: use ${Object.keys(ZONAS).join(' ou ')}`);
  if (!FALAS.includes(modo)) throw Error(`fala "${modo}" não existe em projeto.json: use ${FALAS.join(', ')}`);
  const silencioso = (ritmo.silencioso(projeto) && !!roteiro), corrido = modo === 'narrado' || silencioso;
  let al = silencioso ? ritmo.alinhamento(pasta) : null;
  if (modo !== 'sem-fala') {
    if (!fs.existsSync(P('audio/alinhamento.json'))) throw Error('projeto sem narração. Rode scripts/alinhar.js com o áudio, ou scripts/teste-audio.js para testar sem voz');
    al = JSON.parse(fs.readFileSync(P('audio/alinhamento.json'), 'utf8'));
    if ((modo === 'pouca-fala') !== !!al.falas) throw Error(`o áudio deste projeto foi preparado para outro modo de fala. Rode de novo alinhar.js ou teste-audio.js (modo atual: ${modo})`);
  }
  const blocos = projeto.estilo === 'blocos' ? { planos: (require('../planos').ler(pasta) || { L: [] }).L, elenco: require('../personagem').doProjeto(pasta), trilha: require('../trilha').paraCena(pasta) } : null;
  return { projeto, modo, corrido, al, roteiro, blocos, falas: corrido ? null : lerFalas(roteiro) };
}
async function montarLivre(pasta, { escala = 1, paginas = 1 } = {}) {
  pasta = path.resolve(pasta);
  const L = ler(pasta);
  if (!familias().length) throw Error('faltam as bibliotecas do motor livre. Rode: preparar.js --instalar');
  const sai = require('../fila').entrar(`${path.basename(pasta)}: ${path.basename(process.argv[1] || 'vídeo')}`);
  const srv = await servir(pasta, { projeto: { ...L.projeto, padroes: lerPadroes(pasta) }, modo: L.modo, corrido: L.corrido, al: L.al, falas: L.falas, zona: ZONAS[L.projeto.zona], ...(L.blocos || {}) });
  let nav;
  let fechado = false;
  const fechar = async () => {
    if (fechado) return;
    fechado = true;
    if (nav) await nav.fechar();
    srv.fechar();
    sai();
  };
  try {
    nav = await abrir({ escala });
    const criar = async () => {
      const p = await nav.pagina(srv.url);
      for (let i = 0; !(await p.avaliar(() => !!window.pronto).catch(() => false)); i++) {
        if (p.erros.length) throw Error(p.erros[0]);
        if (i > 400) throw Error('o navegador não terminou de carregar o motor em 20 s');
        await new Promise(r => setTimeout(r, 50));
      }
      p.info = await p.avaliar(() => window.motor.montar());
      return p;
    };
    const nova = async () => {
      const p = await criar();
      let maior = 0;
      p.quadro = async (t, { capa = false, tipo = 'jpeg' } = {}) => {
        for (let vez = 0; ; vez++) {
          // o navegador às vezes deixa de responder. Como o quadro só depende do tempo, dá para refazer em outra página
          const t0 = Date.now(),
            r = await prazo((async () => {
              await p.avaliar((t, c) => window.motor.quadro(t, c), t, capa);
              return p.foto(tipo === 'png' ? {} : { format: 'jpeg', quality: 98 });
            })(), +process.env.AI_SLOP_PRAZO || (maior ? Math.max(60000, maior * 15) : 180000));
          if (r !== TRAVOU) return (maior = Math.max(maior, Date.now() - t0)), r;
          if (vez > 1) throw Error(`o navegador parou de responder no instante ${t.toFixed(2)} s, em três tentativas. Feche outros programas pesados e rode de novo com --jobs 1`);
          console.log(`Aviso: o navegador parou de responder em ${t.toFixed(2)} s. Abri outra página e estou refazendo este quadro.`);
          const n = await prazo(criar(), 180000);
          if (n === TRAVOU) throw Error('o navegador parou de responder. Feche outros programas pesados e rode de novo');
          p.fechar();
          n.erros.unshift(...p.erros.filter(e => !n.erros.includes(e)));
          Object.assign(p, n);
        }
      };
      return p;
    };
    const pag = [await nova()],
      I = pag[0].info;
    while (pag.length < paginas) pag.push(...(await Promise.all([...Array(Math.min(2, paginas - pag.length))].map(nova))));
    const p = pag[0];
    return {
      pasta, escala, projeto: L.projeto, modo: L.modo, teste: !!(L.al && L.al.teste), livre: true,
      corrido: L.corrido,
      roteiro: L.corrido ? L.roteiro : Object.values(L.falas).join(' '),
      ...I,
      ...(L.blocos ? { elencoFixo: L.blocos.elenco } : {}),
      fimVoz: I.words.length && L.modo !== 'sem-fala' ? I.words.at(-1).end : 0,
      vozes: I.vozes.map(v => ({ ...v, arquivo: path.join(pasta, 'audio', v.arquivo) })),
      zona: ZONAS[L.projeto.zona],
      paginas: pag, nova,
      navegador: await nav.versao(), padroes: lerPadroes(pasta),
      gpu: await p.avaliar(() => window.motor.gpu()),
      em: r => p.avaliar(r => window.motor.em(r), r),
      /* a capa da história em blocos, quando cena.js não diz qual: a medida é feita uma vez */
      async acharCapa() {
        if (!this.blocos || this.capaPropria || this.capaVista) return this.capa;
        const q = await p.avaliar(() => window.motor.acharCapa()); this.capaVista = true;
        if (q) { this.capa = q.em; this.capaDe = `${q.plano}, aos ${q.em.toFixed(1)} s: rosto inteiro no quadro. Quer outra? Em cena.js: capa: { em: 'p7:60%' } e depois video.js PASTA --capa`; }
        else this.capaDe = `aos ${this.capa.toFixed(1)} s, sem nenhum plano com rosto inteiro e livre. Escolha em cena.js: capa: { em: 'p7:60%' }`;
        return this.capa;
      },
      textos: async t => {
        await p.avaliar(t => window.motor.quadro(t), t);
        return p.avaliar(() => window.motor.textos());
      },
      som: async () => ((await p.avaliar(() => window.motor.som())) ? srv.recebidos['cama.wav'] : null),
      recebidos: srv.recebidos,
      fontesFaltando: () => p.avaliar(() => window.motor.fontesFaltando()),
      erros: () => [...new Set(pag.flatMap(p => p.erros))],
      fechar,
    };
  } catch (e) {
    await fechar();
    throw e;
  }
}
module.exports = { montarLivre, ehLivre, ZONAS };
