/* ESTILO ROBLOX: bonecos de bloco retos, roupa impressa, rosto chapado, luz de cinema. É o que blocos/index.js usa quando projeto.json diz
   "visual": "roblox". Desenho próprio, por código: nenhum arquivo, personagem, item ou logotipo de terceiros. */
import { criarLuz, HORAS } from './mundo.js';
import { materiais } from './materiais.js';
import { criarBoneco, furos, pose, POSES, EXPRESSOES, medir } from './boneco.js';
export default { nome: 'roblox', criarLuz, HORAS, materiais, criarBoneco, furos, pose, POSES, EXPRESSOES, medir };
