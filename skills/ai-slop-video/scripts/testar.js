#!/usr/bin/env node
/* Testes da própria skill: cada conferência tem um caso que falha de propósito e um que passa.
   node testar.js [parte do nome]     sem nada, roda tudo, em um ou dois minutos. Partes: conferencias, medidas, motor, ferramentas, voz
   Não precisa de internet nem de voz de verdade, e não mexe nos seus vídeos: trabalha numa pasta temporária. */
const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process'),
  { av, exigeDependencias, morre } = require('./comum');
if (av.includes('--ajuda')) require('./comum').ajuda(__filename);
exigeDependencias();
const T = path.join(__dirname, '../testes'), dados = process.env.AI_SLOP_TESTE;
if (!dados) {
  // memória de vídeos e modelos da pessoa ficam de fora: os testes usam uma pasta de dados só deles
  const { PESSOAL } = require('../motor/formatos'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'testar-')), pes = path.join(d, 'dados');
  fs.mkdirSync(pes);
  for (const f of ['node_modules', 'modelos']) if (fs.existsSync(path.join(PESSOAL, f))) fs.symlinkSync(fs.realpathSync(path.join(PESSOAL, f)), path.join(pes, f), 'junction');
  for (const f of ['package.json', 'package-lock.json']) if (fs.existsSync(path.join(PESSOAL, f))) fs.copyFileSync(path.join(PESSOAL, f), path.join(pes, f));
  // um processo por arquivo de teste, dois de cada vez
  const F = fs.readdirSync(T).filter(f => f.endsWith('.teste.js')).sort(), quer = av.filter(a => !a.startsWith('--')), fila = F.filter(f => !quer.length || quer.some(q => `${f.replace('.teste.js', '')}: ${Object.keys(require(path.join(T, f))).join(`\n${f.replace('.teste.js', '')}: `)}`.includes(q)));
  if (!fila.length) morre('nenhum teste com esse nome');
  let falhas = 0, total = 0;
  const um = f => new Promise(pronto => {
    const sub = path.join(d, f.replace('.teste.js', ''));
    fs.mkdirSync(sub);
    const p = spawn(process.execPath, [__filename, ...av], { env: { ...process.env, AI_SLOP_TESTE: sub, AI_SLOP_ARQUIVO: f, AI_SLOP_VIDEO: pes, AI_SLOP_SEM_FILA: '1' } });
    let o = '';
    for (const s of [p.stdout, p.stderr]) s.on('data', b => (o += b));
    p.on('close', () => { const m = o.match(/(\d+) de (\d+) testes passaram/); if (m) { total += +m[2]; falhas += m[2] - m[1]; } else falhas++; console.log(o.replace(/\n\d+ de \d+ testes passaram\.\n/, '')); pronto(); });
  });
  Promise.all([0, 1].map(async () => { while (fila.length) await um(fila.shift()); })).then(() => {
  for (const f of ['node_modules', 'modelos']) try { fs.unlinkSync(path.join(pes, f)); } catch {} // só o atalho, nunca a pasta de verdade
  if (av.includes('--guardar')) console.log('Pasta dos testes: ' + d);
  else fs.rmSync(d, { recursive: true, force: true });
  console.log(falhas ? `${falhas} teste(s) falharam.` : `Todos os ${total} testes passaram.`);
  process.exit(falhas ? 1 : 0);
  });
} else (async () => {
  const quer = av.filter(a => !a.startsWith('--')), L = [process.env.AI_SLOP_ARQUIVO].flatMap(f => Object.entries(require(path.join(T, f))).map(([nome, fn]) => ({ nome: `${f.replace('.teste.js', '')}: ${nome}`, fn }))).filter(t => !quer.length || quer.some(q => t.nome.includes(q)));
  if (!L.length) morre('nenhum teste com esse nome');
  let ruins = 0;
  for (const { nome, fn } of L) {
    const t0 = Date.now();
    try {
      const d = await fn();
      console.log(`ok     ${nome}${d ? ` (${d})` : ''}  ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    } catch (e) {
      ruins++;
      console.log(`FALHOU ${nome}\n       ${process.env.DEBUG ? e.stack : e.message.slice(0, 1500)}`);
    }
  }
  console.log(`\n${L.length - ruins} de ${L.length} testes passaram.`);
  process.exit(ruins ? 1 : 0);
})();
