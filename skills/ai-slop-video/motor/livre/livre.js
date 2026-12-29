/* Motor livre, lado do Node: abre o projeto no navegador e entrega quadros, tempos, som e textos. */
const fs = require('fs'),
  path = require('path'),
  { FALAS } = require('../formatos'),
  { lerFalas } = require('../tempo'),
  { servir, familias } = require('./servidor'),
  { abrir } = require('./navegador');
const ZONAS = { organico: { x0: 56, x1: 984, y0: 210, y1: 1500 }, anuncio: { x0: 65, x1: 1015, y0: 269, y1: 1248 } };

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
  let al = null;
  if (modo !== 'sem-fala') {
    if (!fs.existsSync(P('audio/alinhamento.json'))) throw Error('projeto sem narração. Rode scripts/alinhar.js com o áudio, ou scripts/teste-audio.js para testar sem voz');
    al = JSON.parse(fs.readFileSync(P('audio/alinhamento.json'), 'utf8'));
    if ((modo === 'pouca-fala') !== !!al.falas) throw Error(`o áudio deste projeto foi preparado para outro modo de fala. Rode de novo alinhar.js ou teste-audio.js (modo atual: ${modo})`);
  }
  return { projeto, modo, al, roteiro, falas: modo === 'narrado' ? null : lerFalas(roteiro) };
}
async function montarLivre(pasta, { escala = 1, paginas = 1 } = {}) {
  pasta = path.resolve(pasta);
  const L = ler(pasta);
  if (!familias().length) throw Error('faltam as bibliotecas do motor livre. Rode: preparar.js --instalar');
  const srv = await servir(pasta, { projeto: L.projeto, modo: L.modo, al: L.al, falas: L.falas, zona: ZONAS[L.projeto.zona] });
  let nav;
  const fechar = async () => {
    if (nav) await nav.fechar();
    srv.fechar();
  };
  try {
    nav = await abrir({ escala });
    const nova = async () => {
      const p = await nav.pagina(srv.url);
      for (let i = 0; !(await p.avaliar(() => !!window.pronto).catch(() => false)); i++) {
        if (p.erros.length) throw Error(p.erros[0]);
        if (i > 400) throw Error('o navegador não terminou de carregar o motor em 20 s');
        await new Promise(r => setTimeout(r, 50));
      }
      p.info = await p.avaliar(() => window.motor.montar());
      p.quadro = async (t, { capa = false, tipo = 'jpeg' } = {}) => {
        await p.avaliar((t, c) => window.motor.quadro(t, c), t, capa);
        return p.foto(tipo === 'png' ? {} : { format: 'jpeg', quality: 98 });
      };
      return p;
    };
    const pag = [await nova()],
      I = pag[0].info;
    while (pag.length < paginas) pag.push(...(await Promise.all([...Array(Math.min(2, paginas - pag.length))].map(nova))));
    const p = pag[0];
    return {
      pasta, projeto: L.projeto, modo: L.modo, teste: !!(L.al && L.al.teste), livre: true,
      roteiro: L.modo === 'narrado' ? L.roteiro : Object.values(L.falas).join(' '),
      ...I,
      fimVoz: I.words.length ? I.words.at(-1).end : 0,
      vozes: I.vozes.map(v => ({ ...v, arquivo: path.join(pasta, 'audio', v.arquivo) })),
      zona: ZONAS[L.projeto.zona],
      paginas: pag, nova,
      gpu: await p.avaliar(() => window.motor.gpu()),
      em: r => p.avaliar(r => window.motor.em(r), r),
      textos: async t => {
        await p.avaliar(t => window.motor.quadro(t), t);
        return p.avaliar(() => window.motor.textos());
      },
      som: async () => ((await p.avaliar(() => window.motor.som())) ? srv.recebidos['cama.wav'] : null),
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
