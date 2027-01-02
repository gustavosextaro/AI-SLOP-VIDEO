/* Refaz motor/livre/roblox/trava.json. Só depois de comparar o boneco novo com a referência aprovada. */
const fs = require('fs'), path = require('path'), crypto = require('crypto'), lerMedidas = R => new Function(fs.readFileSync(path.join(R, 'medidas.js'), 'utf8').replace(/export \{[^}]*\};?/, '').replace(/export /g, '') + ';return MEDIDAS')(), R = path.join(__dirname, '../motor/livre/roblox');
(async () => {
  const { MEDIDAS } = { MEDIDAS: lerMedidas(R) }, arquivos = Object.fromEntries(['boneco-bloco.js', 'forma.js', 'luz.js', 'vestir.js', 'medidas.js', 'elenco.js', 'boneco.js', 'mundo.js'].map(f => [f, crypto.createHash('sha256').update(fs.readFileSync(path.join(R, f), 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 16)]));
  fs.writeFileSync(path.join(R, 'trava.json'), JSON.stringify({ medidas: MEDIDAS, arquivos }, null, 1) + '\n'); console.log('trava refeita');
})();
