const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process'), { roda, ok, exige, projeto, filme } = require('./apoio');
const ff = (...a) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-nostdin', ...a], { encoding: 'utf8' }); exige(r.status === 0, r.stderr); return r.stdout; }, marca = (f, s) => ff('-i', f, '-map', `0:${s}`, '-c', 'copy', '-f', 'md5', '-');
const info = f => { const j = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', f], { encoding: 'utf8' }).stdout); return { v: j.streams.find(s => s.codec_type === 'video'), a: j.streams.find(s => s.codec_type === 'audio'), d: +j.format.duration, mb: j.format.size / 1e6 }; };
const cena = (x, extra = '') => `let n = 0; export default async palco => ({ tempo: { duracao: 3 }, legenda: false, cenas: ['um', 'dois', 'tres'].map((id, i) => ({ id, de: i, cena: async raiz => { const g = palco.tela(raiz); return c => { g.limpar(); g.fillStyle = ['#345', '#543', '#354'][i]; g.fillRect(0, 0, 1080, 1920); g.fillStyle = '#eee'; ${extra} g.fillRect(id === 'dois' ? ${x} : 200, 600 + c.tl * 200, 300, 300); }; } })) });`;
const bola = (g, t, cor) => { g.fillStyle = '#29414f'; g.fillRect(0, 0, 270, 480); g.fillStyle = cor; g.fillRect(30 + t * 30, 200, 60, 60); };
const comSom = (de, hz, para) => (ff('-i', de, '-f', 'lavfi', '-i', `sine=frequency=${hz}:sample_rate=48000`, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-ac', '2', '-shortest', para), para);

module.exports = {
  'olhar: por nome, instante e intervalo': () => { const d = projeto('olhar', { cena: cena(200) }), r = ok(roda('olhar.js', d, 'dois:0.2/0.8, 1.5, 2-2.4:0.2, capa', '--largura', 120)); exige(/8 quadro|7 quadro/.test(r.saida) && fs.existsSync(path.join(d, 'saida/olhar.png')), r.saida); exige(roda('olhar.js', d, 'quatro').cod !== 0, 'aceitou cena que não existe'); },
  'comparar: mostra só a cena que mudou': () => {
    const a = projeto('antes', { cena: cena(200) }), b = projeto('depois', { cena: cena(420) }), m = path.join(b, 'mapa.png'), r = ok(roda('comparar.js', a, b, '--mapa', m));
    exige(/IGUAIS \(2\): um, tres/.test(r.saida) && /MUDARAM \(2\): dois .*, capa/.test(r.saida) && fs.existsSync(m), r.saida);
    const i = ok(roda('comparar.js', a, a));
    exige(/MUDARAM \(0\)/.test(i.saida), i.saida);
  },
  'comparar: dois MP4, com folga para a compressão': () => { const a = filme('va', 3, (g, t) => bola(g, t, '#ddd')), b = filme('vb', 3, (g, t) => bola(g, t, t >= 2 ? '#d33' : '#ddd'), { grao: 2 }), r = ok(roda('comparar.js', a, b, '--mapa', a + '.png')); const m = r.saida.match(/MUDARAM \(\d+\): (.*)/)[1].match(/[\d.]+(?= \d+\.\d+%)/g).map(Number); exige(m.length && m.every(t => t >= 1.9), r.saida); },
  'repetir: passa quando tudo sai de c.t, acusa valor acumulado': () => { ok(roda('repetir.js', projeto('firme', { cena: cena(200) }))); const r = roda('repetir.js', projeto('solto', { cena: cena(200, 'n += 90; g.translate(n % 500, 0);') }), 'cenas:0.3/0.7'); exige(r.cod === 1 && /MUDOU/.test(r.saida), r.saida); },
  'manter-audio: imagem nova, som antigo, os dois sem recodificar': () => {
    const d = projeto('som-antigo', { cena: cena(200) }), s = path.join(d, 'saida');
    fs.mkdirSync(s);
    const velho = comSom(filme('v1', 3, (g, t) => bola(g, t, '#ddd')), 300, path.join(s, 'som-antigo.mp4')), novo = comSom(filme('v2', 3, (g, t) => bola(g, t, '#d33')), 900, path.join(s, 'PREVIA-som-antigo.mp4')), v = marca(novo, 'v:0'), a = marca(velho, 'a:0');
    ok(roda('manter-audio.js', d));
    exige(marca(novo, 'v:0') === v && marca(novo, 'a:0') === a, 'imagem ou som não ficaram idênticos');
    exige(JSON.parse(fs.readFileSync(path.join(s, 'estado.json'))).sha256 === require('../motor/entrega').sha(novo), 'o estado não acompanhou o arquivo novo');
    const curto = comSom(filme('v3', 2, (g, t) => bola(g, t, '#ddd')), 300, path.join(d, 'curto.mp4'));
    exige(roda('manter-audio.js', d, '--de', curto).cod !== 0, 'aceitou áudio de outra duração');
  },
  'celular: 720p, dentro do tamanho pedido, sem tocar no original': () => {
    const f = comSom(filme('grande', 5, (g, t) => bola(g, t, '#ddd'), { grao: 60, fps: 15 }), 300, path.join(require('./apoio').pasta('cel'), 'grande.mp4')), antes = marca(f, 'v:0'), r = ok(roda('celular.js', f, '--mb', 1)), i = info(f.replace('.mp4', '-celular.mp4'));
    exige(i.v.width === 720 && i.v.height === 1280 && i.a && i.mb <= 1 && Math.abs(i.d - 5) < 0.1 && marca(f, 'v:0') === antes, r.saida + JSON.stringify([i.v.width, i.mb, i.d]));
    exige(roda('celular.js', f, '--mb', 0.1).cod !== 0, 'aceitou um tamanho impossível');
    return `${info(f).mb.toFixed(1)} → ${i.mb.toFixed(1)} MB`;
  },
};
