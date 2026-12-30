/* Projetos e vídeos de mentira para os testes. Tudo inventado aqui, na hora: um farol, barcos e formas. */
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const RAIZ = path.join(__dirname, '..'), TMP = process.env.AI_SLOP_TESTE, S = f => path.join(RAIZ, 'scripts', f);
let n = 0;
const pasta = nome => { const d = path.join(TMP, `${++n}-${nome}`); fs.mkdirSync(d, { recursive: true }); return d; };
const roda = (script, ...a) => { const r = spawnSync(process.execPath, [S(script), ...a.map(String)], { encoding: 'utf8', env: process.env }); return { cod: r.status, saida: r.stdout + r.stderr }; };
const exige = (ok, m) => { if (!ok) throw Error(m); };
const ok = r => { exige(r.cod === 0, r.saida.slice(-900)); return r; };
/* direção de arte preenchida com texto de mentira, só para o render aceitar */
const direcao = () => {
  const { modelo } = require('../motor/livre/direcao'), enche = 'Texto de teste, comprido o bastante para a conferência da direção de arte aceitar o campo sem reclamar de nada. '.repeat(2);
  const md = modelo('Vídeo de teste da própria skill.');
  return (/^## Planos$/m.test(md) ? md : md + '\n## Planos\n<!-- tabela -->\n').replace(/^(## (?!Pedido|Combinação).*\n<!--.*-->\n)/gm, (m, t) => t + enche + (/Paleta/.test(t) ? '#d81e2c #cfe0e4 #22303a' : '') + (/Planos/.test(t) ? '\n| trecho | plano |\n|---|---|\n| 0 a 2 | aberto |\n| 2 a 4 | médio |\n| 4 a 6 | close |' : '') + '\n').replace(/^- ([a-zâêç ]+): $/gm, `- $1: escolha de teste ${n}, escrita por extenso`);
};
function projeto(nome, { cena, roteiro = '', fala = 'sem-fala' }) {
  const d = pasta(nome);
  fs.writeFileSync(path.join(d, 'projeto.json'), JSON.stringify({ nome, motor: 'livre', fala, zona: 'organico' }));
  fs.writeFileSync(path.join(d, 'roteiro.txt'), roteiro);
  fs.writeFileSync(path.join(d, 'cena.js'), cena);
  fs.writeFileSync(path.join(d, 'direcao.md'), direcao());
  return d;
}
/* áudio de tons fazendo o papel de voz conferida: só existe dentro da pasta temporária */
function vozDeMentira(d, estraga) {
  ok(roda('teste-audio.js', d));
  const f = path.join(d, 'audio/alinhamento.json'), J = JSON.parse(fs.readFileSync(f)), voz = require('../motor/voz');
  delete J.teste;
  delete J.aviso;
  if (estraga) estraga(J.words);
  fs.writeFileSync(f, JSON.stringify(J));
  fs.writeFileSync(path.join(d, 'audio/fidelidade.json'), JSON.stringify({ versao: 2, fonte: 'whisper', palavras: J.words.length, divergencias: [], revisar: false, suspeitas: [], sha256: voz.digital(d) }));
}
/* vídeo pequeno a partir de uma função de desenho: desenha(g, t) numa tela 270x480 */
function filme(nome, dur, desenha, { grao = 0, fps = 10 } = {}) {
  const { createCanvas } = require('@napi-rs/canvas'), f = path.join(pasta(nome), nome + '.mp4'), c = createCanvas(270, 480), g = c.getContext('2d'), Q = [];
  let s = 7;
  for (let i = 0; i < dur * fps; i++) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    desenha(g, i / fps);
    const d = Buffer.from(g.getImageData(0, 0, 270, 480).data);
    if (grao) for (let k = 0; k < d.length; k += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const v = ((s >> 12) % (2 * grao + 1)) - grao; for (let j = 0; j < 3; j++) d[k + j] = Math.max(0, Math.min(255, d[k + j] + v)); }
    Q.push(d);
  }
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', '270x480', '-r', String(fps), '-i', '-', '-vf', 'scale=540:960:flags=neighbor', '-r', '30', '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', f], { input: Buffer.concat(Q), maxBuffer: 1 << 28 });
  exige(r.status === 0, String(r.stderr));
  return f;
}
module.exports = { RAIZ, TMP, pasta, roda, exige, ok, projeto, vozDeMentira, filme };
