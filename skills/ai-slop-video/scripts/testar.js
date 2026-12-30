#!/usr/bin/env node
/* Testes da própria skill: cada conferência tem um caso que falha de propósito e um que passa.
   node testar.js [parte do nome]     sem nada, roda tudo (uns 3 minutos). Partes: conferencias, voz, motor, ferramentas
   Não precisa de internet nem de voz de verdade, e não mexe nos seus vídeos: trabalha numa pasta temporária. */
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process'),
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
  const r = spawnSync(process.execPath, [__filename, ...av], { stdio: 'inherit', env: { ...process.env, AI_SLOP_TESTE: d, AI_SLOP_VIDEO: pes } });
  for (const f of ['node_modules', 'modelos']) fs.rmSync(path.join(pes, f), { force: true }); // só o atalho
  if (av.includes('--guardar')) console.log('Pasta dos testes: ' + d);
  else fs.rmSync(d, { recursive: true, force: true });
  process.exit(r.status === null ? 1 : r.status);
}
(async () => {
  const quer = av.filter(a => !a.startsWith('--')), L = fs.readdirSync(T).filter(f => f.endsWith('.teste.js')).sort().flatMap(f => Object.entries(require(path.join(T, f))).map(([nome, fn]) => ({ nome: `${f.replace('.teste.js', '')}: ${nome}`, fn }))).filter(t => !quer.length || quer.some(q => t.nome.includes(q)));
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
