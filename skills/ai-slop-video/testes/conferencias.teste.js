const fs = require('fs'), path = require('path'), { roda, ok, exige, projeto, vozDeMentira } = require('./apoio');

/* ---- um projeto inteiro, bom ou estragado de propósito em tudo ---- */
const cena = ruim => `
let anda = 0;
export default async palco => {
  const X = await palco.chapas({ acabamento: 'limpo', semente: 2, paleta: { mar: '#4d8f9c', ceu: '#cfe0e4', torre: '#efe6d2', noite: '#22303a', areia: '#d9c08f' } }), F = X.figura, RUIM = ${ruim};
  const ela = F.ficha({ sem: 4, idade: 'adulta', nome: 'a faroleira', pele: '#8d5a3c' }), v = c => c.tl * 90;
  const raios = (c, o) => { X.pinta('ceu', 'ceu'); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + c.tl * .2, b = a + .19; X.forma(X.retas([[540, 900], [540 + 1500 * Math.cos(a), 900 + 1500 * Math.sin(a)], [540 + 1500 * Math.cos(b), 900 + 1500 * Math.sin(b)]]), { cor: 'areia' }); } o(); };
  const barco = (x, y, s, cor) => X.com({ x, y, s, r: .05 * Math.sin(X.S.t * 3) }, () => { X.forma([[-120, 0], [120, 0], [80, 60], [-80, 60]], { cor }); X.forma(X.retas([[0, -20], [0, -180], [90, -20]]), { cor: 'torre' }); });
  const P = {
    rosto: c => { X.pinta('ceu', 'mar'); F.pessoa(ela, 540 + v(c), 1500, { v: .2, cara: { sorriso: .5 } }, 2.6); },
    mar: c => { X.pinta('ceu', 'areia'); for (let i = 0; i < 6; i++) X.forma(X.curva([[-60, 900 + i * 150], [300 + v(c), 860 + i * 150], [700 - v(c), 940 + i * 150], [1140, 900 + i * 150], [1140, 1980], [-60, 1980]]), { cor: 'mar' }); barco(300 + v(c) * 2, 950, 1.4, RUIM ? '#d81e2c' : 'noite'); },
    torre: c => { X.pinta('noite', 'mar'); X.forma([[620 - v(c), 1920], [680 - v(c) * 2, 300], [860 - v(c) * 2, 300], [940 - v(c), 1920]], { cor: 'torre' }); X.clareia(770 - v(c) * 2, 260 + v(c) * .3, 420); },
    praia: c => { X.pinta('ceu', 'ceu'); X.forma([[-50, 1500], [1130, 1000], [1130, 1970], [-50, 1970]], { cor: 'areia' }); barco(250 + v(c) * 3, 900 - v(c), 1, 'torre'); X.forma(X.elipse(850, 420, 120, 120), { cor: 'areia' }); },
    lente: c => { X.pinta('noite', 'noite'); for (let i = 5; i > 0; i--) X.forma(X.elipse(300, 700 + v(c), i * 150, i * 110), { cor: i % 2 ? 'mar' : 'torre' }); X.forma(X.elipse(300, 700 + v(c), 80, 60), { cor: '#d81e2c' }); },
    casco: c => { X.pinta('mar', 'noite'); for (let i = 0; i < 9; i++) X.forma(X.ret(-100 + v(c), 200 + i * 190, 1300, 90), { cor: i % 2 ? 'areia' : 'torre' }); X.forma(X.elipse(800, 1000, 150, 150), { cor: 'noite' }); },
  };
  const R = { r1: c => raios(c, () => barco(540, 930, 2, 'noite')), r2: c => raios(c, () => X.forma(X.elipse(540, 900, 190, 190), { cor: 'mar' })), r3: c => raios(c, () => X.forma(X.ret(400, 720, 280, 340), { cor: 'torre' })) };
  const cenas = Object.entries({ ...P, ...(RUIM ? R : {}) }).map(([id, f], i) => ({ id, de: i, cena: async () => c => { ${ruim ? "if (id === 'praia') { anda += 40; c = { ...c, tl: (anda % 400) / 90 }; }" : ''} X.imprime(c.t, () => f(c)); } }));
  const n = cenas.length;
  if (RUIM) cenas.push({ id: 'parado', de: n, cena: async raiz => { const g = palco.tela(raiz, { w: 270, h: 480 }); g.canvas.style.cssText = 'width:1080px;height:1920px'; return () => { g.limpar(); for (let y = 0; y < 480; y += 2) for (let x = 0; x < 270; x += 2) { const q = (x < 135 ? 60 : 160) + Math.random() * 16; g.fillStyle = \`rgb(\${q},\${q},\${q + 20})\`; g.fillRect(x, y, 2, 2); } }; } });
  return { cauda: RUIM ? 5 : .4, legenda: { y: RUIM ? 700 : 1330, css: "font:400 60px Anton;color:#fff;-webkit-text-stroke:10px #111;paint-order:stroke fill" }, reservas: [{ nome: 'vermelho da lente', cor: '#d81e2c', desde: 4 }], fundo: X.fundo, trilha: a => palco.amostras(a, A => A.grade({ bpm: 100 }, (t, i) => i % 4 || A.tambor(t))), cenas };
};`;
const FALA = 'A faroleira olha o mar e espera o barco pequeno voltar para casa antes da chuva forte da noite chegar perto.';
const feito = {};
function conferido(ruim) {
  if (feito[ruim]) return feito[ruim];
  if (feito[ruim] === null) throw Error('o projeto deste teste não chegou ao fim; veja o primeiro erro');
  feito[ruim] = null;
  const d = projeto(ruim ? 'ruim' : 'bom', { fala: 'narrado', roteiro: FALA, cena: cena(ruim) });
  vozDeMentira(d, ruim ? W => { const i = W.findIndex(w => w.text === 'chegar'); Object.assign(W[i + 1], { start: W[i + 1].end + 0.5, end: W[i + 1].end + 1 }); } : null);
  ok(roda('video.js', d, '--rapido', '--jobs', '2'));
  const r = roda('conferir.js', d), J = JSON.parse(fs.readFileSync(path.join(d, 'saida/conferencia/conferencia.json')));
  return (feito[ruim] = { d, r, J, item: k => { const x = J.itens.find(x => x.nome === k); exige(x, `não achei "${k}" em:\n${r.saida}`); return x; } });
}
const par = (nome, k, diz) => ({
  [`${nome}: o vídeo ruim é acusado`]: () => { const x = conferido(true).item(k); exige(x.ok === false, `deveria reprovar: ${x.det}`); if (diz) exige(diz.test(x.det), x.det); return x.det.slice(0, 110); },
  [`${nome}: o vídeo bom passa`]: () => { const x = conferido(false).item(k); exige(x.ok === true, `deveria passar: ${x.det}`); },
});

module.exports = {
  'projeto bom sai sem nenhuma falha': () => { const { r, J } = conferido(false); exige(r.cod === 0 && J.medicoes_ok, r.saida.slice(0, 2500)); exige(/FALTA UMA PESSOA OUVIR/.test(r.saida) && J.voz.estado === 'conferida', 'o aviso da voz não está à vista'); },
  ...par('legenda sobre rosto', 'legenda sobre rosto ou objeto', /faroleira/),
  ...par('tempo das palavras', 'tempo das palavras', /silêncio/),
  ...par('cor reservada', 'cor reservada', /1\.\d s/),
  ...par('trecho parado, com grão por cima', 'trechos parados', /nada se mexe/),
  ...par('quadros repetíveis', 'quadros repetíveis', /praia/),
  'composição repetida: três planos com raios viram pergunta para a crítica': () => { const a = conferido(true).J.avisos.find(a => a[0] === 'composição repetida'); exige(a && /r1, r2, r3/.test(a[1]) && /raios/.test(a[1]), JSON.stringify(conferido(true).J.avisos)); },
  'composição repetida: seis planos diferentes passam': () => exige(!conferido(false).J.avisos.some(a => a[0] === 'composição repetida'), JSON.stringify(conferido(false).J.avisos)),
};
