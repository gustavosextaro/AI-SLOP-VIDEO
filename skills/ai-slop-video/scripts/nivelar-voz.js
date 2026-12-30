#!/usr/bin/env node
/* Aproxima o volume das frases umas das outras, sem mexer no tempo nem na fala. Rode depois de alinhar.js.
   node nivelar-voz.js PASTA [--forca 0.6] [--teto 5] [--so-ver]
     --forca   quanto anda até a mediana (0 a 1). 0,6 mantém a atuação; 1 achata
     --teto    maior ajuste, em dB
   O áudio de antes fica em audio/antes/. */
const fs = require('fs'), path = require('path'),
  { av, has, opt, ajuda, morre, falhou, cmd, proximo } = require('./comum'),
  voz = require('../motor/voz');
if (!av[0]) ajuda(__filename);
try {
  const L = voz.audios(av[0]), forca = +opt('--forca', 0.6), teto = +opt('--teto', 5);
  if (!L.length) morre(`não achei voz alinhada. Rode antes: ${cmd('alinhar.js', path.resolve(av[0]), '--audio', 'voz.mp3')}`);
  if (!(forca >= 0 && forca <= 1) || !(teto > 0 && teto <= 12)) morre('--forca vai de 0 a 1 e --teto de 0 a 12');
  // várias falas curtas são niveladas juntas, umas pelas outras
  const X = L.map(q => voz.lerVoz(q.arquivo)), tudo = new Int16Array(X.reduce((s, x) => s + x.length, 0)), W = [], ini = [];
  X.reduce((o, x, i) => { tudo.set(x, o); ini.push(o); W.push(...L[i].words.map(w => ({ ...w, start: w.start + o / voz.SR, end: w.end + o / voz.SR }))); return o + x.length; }, 0);
  const r = voz.nivelar(tudo, W, { forca, teto });
  for (const f of r.frases) console.log(`  ${f.a.toFixed(1).padStart(6)} s  ${f.nivel.toFixed(1)} dB  ${f.ganho >= 0 ? '+' : ''}${f.ganho.toFixed(1)}  ${W.slice(f.de, f.ate + 1).map(w => w.text).join(' ').slice(0, 50)}`);
  console.log(`${r.frases.length} frases. Diferença típica entre elas: ${r.antes.toFixed(1)} dB antes, ${r.depois.toFixed(1)} dB depois.`);
  if (!has('--so-ver')) {
    const d = path.join(av[0], 'audio/antes');
    fs.mkdirSync(d, { recursive: true });
    L.forEach((q, i) => {
      const g = path.join(d, path.basename(q.arquivo));
      if (!fs.existsSync(g)) fs.copyFileSync(q.arquivo, g);
      voz.gravarVoz(q.arquivo, r.x.slice(ini[i], ini[i] + X[i].length));
    });
    voz.carimbarAjuste(av[0], `volume por frase, força ${forca}`);
    console.log('Estado: ' + voz.estadoDaVoz(av[0]).texto);
    proximo('renderize:', cmd('video.js', path.resolve(av[0])));
  }
} catch (e) {
  falhou(e);
}
