const fs = require('fs'), path = require('path'), { pasta, roda, ok, exige, projeto, vozDeMentira } = require('./apoio'), voz = require('../motor/voz');
/* tons com silêncio no meio: [de, até, volume] */
const som = (dur, L) => { const x = new Int16Array(dur * voz.SR); for (const [a, b, v] of L) for (let i = Math.round(a * voz.SR); i < b * voz.SR; i++) x[i] = 32767 * v * Math.sin(i * 0.02) * Math.min(1, (b * voz.SR - i) / 400, (i - a * voz.SR) / 400); return x; };
const W = (...L) => L.map(([text, start, end]) => ({ text, type: 'word', start, end }));
const palavras = estraga => {
  const x = som(4, [[0.2, 0.6, 0.3], [0.62, 1.1, 0.3], [2.2, 2.7, 0.3], [2.75, 3.4, 0.3]]), w = W(['barco', 0.2, 0.6], ['pequeno', 0.62, 1.1], ['no', 2.2, 2.7], ['porto', 2.75, 3.4]);
  estraga(w);
  return voz.palavrasSuspeitas(w, voz.envelope(x));
};
const PRO = () => projeto('voz', { fala: 'narrado', roteiro: 'O barco pequeno procura o porto. A luz do farol gira devagar.', cena: 'export default async () => ({ cenas: [] });' });
module.exports = {
  'palavra no silêncio é acusada': () => { const s = palavras(w => { w[1].start = 1.3; w[1].end = 1.9; }); exige(s.length === 1 && /silêncio/.test(s[0].motivo), JSON.stringify(s)); },
  'palavra com duração impossível é acusada': () => { const s = palavras(w => { w[1].end = 0.66; w[3].start = 0; w[3].end = 3.4; }); exige(s.some(x => /curta/.test(x.motivo)) && s.some(x => /longa/.test(x.motivo)), JSON.stringify(s)); },
  'palavra depois do fim do áudio é acusada': () => { const s = palavras(w => { w[3].start = 4.1; w[3].end = 4.6; }); exige(s.length === 1, JSON.stringify(s)); },
  'palavras no lugar certo passam': () => exige(!palavras(() => {}).length, 'acusou palavra certa'),
  'afinar encosta a palavra na fala, e não na pausa': () => { const x = som(4, [[0.2, 1.1, 0.3], [2.2, 3.4, 0.3]]), r = voz.afinar(W(['farol.', 0.2, 1.6], ['Gira', 1.6, 3.4]), voz.envelope(x)); exige(Math.abs(r[0].end - 1.1) < 0.08 && Math.abs(r[1].start - 2.2) < 0.08, JSON.stringify(r)); },
  'afinar devolve tempo à palavra espremida, sem mexer nas outras': () => { const x = som(3, [[0.2, 2, 0.3]]), r = voz.afinar(W(['barco', 0.2, 0.6], ['tudo', 0.6, 0.64], ['pequeno', 0.64, 1.4], ['volta', 1.4, 2]), voz.envelope(x)); exige(r[1].end - r[1].start > 0.14 && r[0].start === 0.2 && r[3].start === 1.4 && !voz.palavrasSuspeitas(r, voz.envelope(x)).length, JSON.stringify(r)); },
  'nivelar aproxima as frases sem achatar': () => { const x = som(5, [[0.2, 1, 0.4], [1.5, 2.3, 0.08], [3, 4, 0.2]]), r = voz.nivelar(x, W(['um', 0.2, 1], ['dois', 1.5, 2.3], ['três', 3, 4])); exige(r.depois < r.antes * 0.6 && r.depois > 0.3, `${r.antes} → ${r.depois}`); return `${r.antes.toFixed(1)} → ${r.depois.toFixed(1)} dB de diferença entre frases`; },
  'ritmo abre a pausa pedida e encurta a sobra': () => { const x = som(5, [[0.2, 1, 0.3], [1.3, 2, 0.3], [3.2, 4, 0.3]]), r = voz.ritmar(x, W(['um', 0.2, 1], ['dois', 1.3, 2], ['três', 3.2, 4]), voz.lerPausas('um [pausa 0,9] dois três').pausas), g = [r.words[1].start - r.words[0].end, r.words[2].start - r.words[1].end]; exige(Math.abs(g[0] - 0.9) < 0.06 && Math.abs(g[1] - 0.3) < 0.06, g.join()); },
  'pausa mal escrita é recusada': () => { let e; try { voz.lerPausas('um [pausa longa] dois'); } catch (x) { e = x; } exige(e, 'aceitou [pausa longa]'); },
  'estado: sem conferência': () => { const d = PRO(); ok(roda('teste-audio.js', d)); const e = voz.estadoDaVoz(d); exige(e.estado === 'nao-conferida' && e.falta, JSON.stringify(e)); },
  'estado: conferida entrega com aviso, e cai se o áudio muda': () => {
    const d = PRO();
    vozDeMentira(d);
    let e = voz.estadoDaVoz(d);
    exige(e.estado === 'conferida' && /FALTA UMA PESSOA OUVIR/.test(e.texto), JSON.stringify(e));
    const f = path.join(d, 'audio/voz.wav'), b = fs.readFileSync(f);
    b[9000] ^= 1;
    fs.writeFileSync(f, b);
    e = voz.estadoDaVoz(d);
    exige(e.estado === 'nao-conferida' && /mudou/.test(e.texto), JSON.stringify(e));
  },
  'estado: aceitar ressalva não vira "ouvida"': () => { const d = PRO(); vozDeMentira(d); ok(roda('alinhar.js', d, '--aceitar', 'o nome próprio saiu certo')); exige(voz.estadoDaVoz(d).estado === 'conferida', voz.estadoDaVoz(d).texto); },
  'estado: "ouvida" só com o áudio tocado inteiro por uma pessoa': () => {
    const d = PRO(), { registrar } = require('../scripts/ouvir-voz');
    vozDeMentira(d);
    exige(!registrar(d, { ouvido: 0.5 }, 99, 5).ok, 'aceitou metade do áudio');
    exige(!registrar(d, { ouvido: 1 }, 1, 5).ok, 'aceitou em menos tempo do que o áudio dura');
    exige(!registrar(d, { ouvido: 1, robo: true }, 99, 5).ok, 'aceitou um navegador comandado por programa');
    exige(voz.estadoDaVoz(d).estado === 'conferida', 'mudou de estado sem ninguém ouvir');
    exige(registrar(d, { ouvido: 1 }, 6, 5).ok && voz.estadoDaVoz(d).estado === 'ouvida', 'não aceitou quem ouviu tudo');
    ok(roda('nivelar-voz.js', d));
    exige(voz.estadoDaVoz(d).estado !== 'ouvida', 'continuou "ouvida" depois de mexer no som');
  },
  'estado: problema apontado pela pessoa reprova': () => { const d = PRO(), { registrar } = require('../scripts/ouvir-voz'); vozDeMentira(d); registrar(d, { problema: 'cortou a última palavra' }, 6, 5); exige(voz.estadoDaVoz(d).estado === 'nao-conferida', 'não reprovou'); },
  'projeto antigo, sem impressão digital, continua valendo': () => { const d = PRO(); vozDeMentira(d); fs.writeFileSync(path.join(d, 'audio/fidelidade.json'), JSON.stringify({ palavras: 11, divergencias: [], revisar: false })); const e = voz.estadoDaVoz(d); exige(e.antigo && e.estado === 'conferida', JSON.stringify(e)); },
};
