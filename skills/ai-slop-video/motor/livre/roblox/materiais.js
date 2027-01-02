/* ESTILO ROBLOX, os materiais do cenário: tijolo, laje e tábua são os de cenario-bloco.js, em tom claro para a cor da peça tingir. */
import * as THREE from 'three';
import { tijolo, laje, tabua, papel } from './cenario-bloco.js';
import { materiais as base } from '../blocos/materiais.js';
const METROS = { tijolo: 5, pedra: 5, laje: 3.2, madeira: 5, 'chao-madeira': 5, papel: 5 };
const DE = { tijolo: () => tijolo('#f2e8e2', { junta: '#b9ada4' }), pedra: () => tijolo('#efe9e2', { junta: '#a79d94', linhas: 22, colunas: 9, semente: 12 }), laje: () => laje('#eee8e0'), madeira: () => tabua('#f0e6dc', { linhas: 24, colunas: 3 }), 'chao-madeira': () => tabua('#f2e8de', { linhas: 26, colunas: 4, semente: 9 }), papel: () => papel('#f4efe6', '#e4dccf') };
export function materiais() {
  const M = base(), feito = {};
  const pronto = nome => (feito[nome] = feito[nome] || (() => { const m = DE[nome](), k = 1 / METROS[nome]; m.vertexColors = true; for (const t of [m.map, m.bumpMap]) if (t) { t.repeat.setScalar(k); t.needsUpdate = true; } return m; })());
  const troca = (nome, de, chao) => Object.defineProperty(M, nome, { enumerable: true, configurable: true, get() { const m = chao && de !== nome ? pronto(de).clone() : pronto(de); m.name = nome; if (chao) m.userData = { tipo: 'chao' }; Object.defineProperty(M, nome, { value: m, enumerable: true, writable: true }); return m; } });
  for (const n of ['tijolo', 'pedra', 'laje', 'madeira', 'papel']) troca(n, n); for (const n of ['tijolo', 'pedra', 'laje', 'madeira']) troca('chao-' + n, n === 'madeira' ? 'chao-madeira' : n, true);
  return M;
}
