/* O gênero de uma história em blocos: comédia (o padrão) ou terror. Um campo em projeto.json; roteiro, vigia, régua e trilha perguntam aqui. */
const fs = require('fs'), path = require('path');
const GENEROS = ['comedia', 'terror'];
const SUSTO = /\b(terror|horror|assombr\w*|mal[- ]assombr\w*|susto|sustos|assustador\w*|sinistr\w*|macabr\w*|suspense|pesadelo|arrepi\w*|creepy|de medo|dar medo|d[êeé] medo)\b/i;
/* o pedido já diz: "uma história de terror num elevador". "Uma comédia com um fantasma" continua comédia */
const adivinha = pedido => (SUSTO.test(pedido || '') && !/\b(com[ée]dia|engra[çc]ad\w*|divertid\w*|par[óo]dia)\b/i.test(pedido || '') ? 'terror' : 'comedia');
const doProjeto = p => (p && p.genero === 'terror' ? 'terror' : 'comedia');
const daPasta = pasta => { try { return doProjeto(JSON.parse(fs.readFileSync(path.join(pasta, 'projeto.json'), 'utf8'))); } catch { return 'comedia'; } };
module.exports = { GENEROS, adivinha, doProjeto, daPasta };
