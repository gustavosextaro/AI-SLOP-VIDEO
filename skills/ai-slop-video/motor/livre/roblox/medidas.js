/* ESTILO ROBLOX, as medidas travadas. Metros, no boneco de tamanho 1. Nenhuma cena muda isto: o que varia é história, elenco, cabelo,
   estampa, cenário, cor e câmera. Um teste compara o boneco montado com esta lista, e o motor com as impressões digitais de trava.json. */
const fixo = o => { Object.values(o).forEach(v => v && typeof v === 'object' && fixo(v)); return Object.freeze(o); };
export const MEDIDAS = fixo({
  tronco: { l: 0.5, a: 0.52, p: 0.255, r: 0.02 }, braco: { l: 0.235, L: 0.52, p: 0.24, r: 0.018, topo: 0.11 }, perna: { l: 0.246, L: 0.52, p: 0.25, r: 0.016 }, cabeca: { d: 0.37, a: 0.345 },
  rosto: { larg: 0.42, alt: 0.29, olhoX: 0.058, olhoY: 0.006, tam: 1 },
  altura: 1.385, cabecaPorTronco: 0.74, dobras: 0, dedos: 0,
});
/* na cena o boneco tem 1,73 m, para caber nas portas, mesas e cadeiras dos lugares prontos. É o mesmo corpo, inteiro maior */
export const ESCALA = 1.25;
export { fixo };
