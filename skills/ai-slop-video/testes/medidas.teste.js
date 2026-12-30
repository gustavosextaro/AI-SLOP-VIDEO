const { exige, filme } = require('./apoio'), M = require('../motor/medidas'), { cobertas } = require('../motor/livre/varredura');
const DUR = 6, bola = (g, x, y, cor) => { g.fillStyle = cor; g.beginPath(); g.arc(x, y, 30, 0, 7); g.fill(); }, chao = (g, cor) => { g.fillStyle = cor; g.fillRect(0, 0, 270, 480); }, mede = (f, quais, fn) => { const v = M.abrirVideo(f, quais); try { return fn(v); } finally { v.fechar(); } };
module.exports = {
  'tempo de leitura: texto que some cedo vira aviso, e o tempo fora da cena não conta': () => {
    const { corridos, leitura } = require('../motor/textos'), cena = (a, b, T) => ({ a, b, T, R: [], V: [] }), t = (texto, a, b) => ({ texto, a, b });
    exige(Math.abs(leitura('Três palavras aqui') - 1.4) < 1e-9, 'conta errada: ' + leitura('Três palavras aqui'));
    const r = corridos({ cenas: [cena(0, 4, [t('Três palavras aqui', 0.5, 1.2), t('Três palavras aqui', 2, 3.5)]), cena(4, 5, [t('Três palavras aqui', 4.2, 6)])] });
    exige(r.length === 2 && r[0].t === 0.5 && Math.abs(r[1].dura - 0.8) < 1e-9, JSON.stringify(r));
    return `${r.length} avisos em 3 textos`;
  },
  'zonas: cobrir a borda não conta, cobrir o meio conta': () => {
    const z = { nome: 'sino', tipo: 'objeto', x0: 300, y0: 1000, x1: 700, y1: 1400 }, l = (y0, y1) => [{ tipo: 'legenda', texto: 'a', x0: 200, x1: 880, y0, y1 }];
    exige(!cobertas(l(1390, 1500), [z]).length && !cobertas(l(1450, 1560), [z]).length, 'acusou legenda ao lado');
    exige(cobertas(l(1200, 1310), [z]).length === 1, 'não viu a legenda em cima');
    exige(!cobertas([{ ...l(1200, 1310)[0], tipo: 'texto' }], [z]).length, 'título pode ficar sobre objeto');
    const rosto = { nome: 'rosto', tipo: 'rosto', x0: 0, y0: 100, x1: 1080, y1: 1700 };
    exige(!cobertas(l(1350, 1460), [rosto]).length && cobertas(l(900, 1010), [rosto]).length, 'rosto que enche o quadro: queixo pode, olhos e boca não');
  },
  'parado: imagem imóvel com grão reprova, com pausa declarada passa': () => {
    const f = filme('graos', DUR, g => { chao(g, '#5d7a8c'); bola(g, 135, 200, '#e8d9b0'); }, { grao: 9 });
    mede(f, ['parado'], v => { exige(M.parados(v).ruins.length === 1, 'o grão enganou a medida'); exige(!M.parados(v, [{ de: 0, ate: DUR }]).ruins.length, 'não respeitou a pausa declarada'); });
  },
  'parado: movimento pequeno e contínuo passa': () => mede(filme('vivo', DUR, (g, t) => { chao(g, '#5d7a8c'); bola(g, 60 + t * 25, 200, '#e8d9b0'); }, { grao: 9 }), ['parado'], v => { const p = M.parados(v); exige(!p.ruins.length && !p.curtos.length, JSON.stringify(p)); }),
  'parado: só a legenda trocando sobre imagem imóvel vira pergunta': () => mede(filme('legendado', DUR, (g, t) => { chao(g, '#5d7a8c'); g.fillStyle = '#fff'; g.fillRect(40, 350, 60 + ((t * 3) | 0) * 9, 20); }), ['parado'], v => { exige(!M.parados(v).quase.length, 'sem saber da legenda, não deveria acusar'); exige(M.parados(v, [], [1390, 1490]).quase.length === 1, 'não viu a imagem imóvel atrás da legenda'); }),
  'cor reservada: laranja e pele não são vermelho, e depois da hora pode': () => {
    const f = filme('cores', DUR, (g, t) => { chao(g, '#2c3a44'); bola(g, 60, 100, '#e2ab80'); bola(g, 60, 300, '#e8952a'); if (t > 3) bola(g, 200 - t, 300, '#d81e2c'); }), R = desde => [{ nome: 'vermelho', cor: '#d81e2c', desde }];
    mede(f, ['cor'], v => { const x = M.coresVazadas(v, R(3)); exige(!x.length, JSON.stringify(x)); const y = M.coresVazadas(v, R(5)); exige(y.length === 1 && Math.abs(y[0].em - 3.1) < 0.4 && Math.abs(y[0].x - 788) < 60, JSON.stringify(y)); });
  },
  'cor reservada: tom declarado que não existe no vídeo não passa em silêncio': () => mede(filme('outro-tom', 2, (g, t) => { chao(g, '#2c3a44'); bola(g, 60 + t * 9, 300, '#d81e2c'); }), ['cor'], v => { const x = M.coresVazadas(v, [{ nome: 'verde', cor: '#1ea04a', desde: 1 }]); exige(x.length === 1 && x[0].ausente, JSON.stringify(x)); }),
  'cor reservada: cinza é recusado': () => { let e; mede(filme('cinza', 1, g => chao(g, '#333333')), ['cor'], v => { try { M.coresVazadas(v, [{ nome: 'cinza', cor: '#808080', desde: 1 }]); } catch (x) { e = x; } }); exige(e, 'aceitou cinza'); },
};
