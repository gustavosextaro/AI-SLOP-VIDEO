/* Peças comuns às sete partes. Quem desenha qualquer parte usa estas, para os lugares, as cores e o ângulo baterem.
   Uso em cena.js, fora de desenhar:  const p = require('./pecas.js')(k); */
const JUREMA = require('./personagem.js');
const COR = { favo: '#12465a', favoFundo: '#0a2a38', parede: '#1f6478', mel: '#f0a53a', melEscuro: '#a85c12',
  sol: '#ffd23f', solBorda: '#ff9a1f', rosa: '#ff4f86', branco: '#ffffff', grama: '#69c07c', gramaEscura: '#3c9560', cafe: '#6e2536', irma: '#e2a04a', irma2: '#cf8650' };
const irma = cor => ({
  nome: 'Irmã', tipo: '2d', altura: 440, largura: 420, estilo: { adesivo: 7 },
  partes: [
    { id: 'asa', espelha: true, em: [56, -190], cor: '#bfe3f2', alfa: 0.9, pontos: [[0, 0], [60, -90], [130, -146], [180, -136], [184, -82], [130, -22], [40, 16]], mexe: { bate: [0.12, 6] } },
    { id: 'perna', espelha: true, em: [34, -58], papel: 'pe', chao: [44, 0], cor: '#5a3a2e', membro: { alcance: 62, larg: [19, 16], pe: { bola: [8, -10, 28, 17] } } },
    { id: 'corpo', em: [0, -122], cor, pontos: [[0, -84], [58, -60], [92, 0], [74, 58], [0, 94], [-74, 58], [-92, 0], [-58, -60]],
      dentro: [{ caixa: [-120, -4, 240, 26, 10], cor: '#5a3a2e' }, { caixa: [-120, 44, 240, 24, 10], cor: '#5a3a2e' }] },
    { id: 'cabeca', pai: 'corpo', em: [0, -84], cor, pontos: [[0, -222], [96, -204], [152, -136], [168, -60], [140, 6], [80, 40], [0, 46], [-80, 40], [-140, 6], [-168, -60], [-152, -136], [-96, -204]], mexe: { respira: 0.012 } },
    { id: 'antena', espelha: true, pai: 'cabeca', em: [70, -204], cor: '#5a3a2e', linha: [[0, 0], [30, -62], [84, -100]], larg: [13, 10], mexe: { mola: 0.8, animo: [0.5, -0.1] } },
    { id: 'bolinha', espelha: true, pai: 'antena', em: [88, -102], cor: '#5a3a2e', bola: [16, 16] },
    { id: 'braco', espelha: true, pai: 'corpo', em: [70, -36], cor: '#5a3a2e', membro: { alcance: 140, larg: [21, 17], mao: { tipo: 'bola', r: 22 } } },
  ],
  rosto: { pai: 'cabeca', em: [0, -76], z: 28, olhos: { x: 56, y: -12, r: [36, 42], iris: '#3b2a22' }, palpebra: cor, sobrancelha: { larg: 11, cor: '#5a3a2e' }, boca: { y: 54, larg: 34 } },
});
const FLOR = 'M-9 -13 C-27 -44 27 -44 9 -13 C34 -40 51 12 15 5 C48 20 4 52 0 16 C-4 52 -48 20 -15 5 C-51 12 -34 -40 -9 -13 Z';

module.exports = k => {
  const CHAO = 1240, ANG = (40 * Math.PI) / 180, P = [540, 1150];
  const D = [Math.sin(ANG), -Math.cos(ANG)], N = [Math.cos(ANG), Math.sin(ANG)];
  const hex = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; g.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } g.closePath(); };
  /* dentro da colmeia: o favo é uma parede em pé, vista de frente, com cera de espessura, mel aceso e operárias ao longe */
  const vulto = (g, x, y, e, r) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(e, e); g.fillStyle = '#6fd0e028';
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 26, 6, 13, 34, s * 0.7, 0, 7); g.fill(); }
    g.fillStyle = '#04161fa8'; g.beginPath(); g.ellipse(0, 20, 21, 36, 0, 0, 7); g.fill(); g.beginPath(); g.arc(0, -26, 18, 0, 7); g.fill();
    g.fillStyle = '#e0963833'; for (const q of [8, 26]) { g.beginPath(); g.ellipse(0, q, 19, 5, 0, 0, 7); g.fill(); } g.restore(); };
  const R = 78, W = R * Math.sqrt(3);
  const favo = k.cenario({
    camadas: [[0.35, (g, L, A) => {
      g.fillStyle = COR.favoFundo; g.fillRect(0, 0, L, A);
      for (let j = -1; j * R * 1.5 < A + R; j++) for (let i = -1; i * W < L + W; i++) {
        const x = i * W + (j % 2 ? W / 2 : 0), y = j * R * 1.5, q = k.h2(i + 40, j + 7), mel = q > 0.84;
        hex(g, x, y, R - 4); const w = g.createLinearGradient(x - R, y - R, x + R, y + R); w.addColorStop(0, '#3d93a6'); w.addColorStop(0.5, COR.parede); w.addColorStop(1, '#0c3443'); g.fillStyle = w; g.fill();
        const d = g.createLinearGradient(x, y - R, x, y + R); d.addColorStop(0, mel ? COR.melEscuro : '#061c27'); d.addColorStop(1, mel ? '#dd9335' : '#16566c');
        hex(g, x, y + 3, R - 15); g.fillStyle = d; g.fill();
        g.save(); g.clip(); // a borda de cima faz sombra para dentro da célula
        g.globalAlpha = 0.28; g.beginPath(); g.ellipse(x, y - R * 0.62, R, R * 0.42, 0, 0, 7); g.fillStyle = '#021018'; g.fill(); g.restore();
        if (mel) { const h = g.createRadialGradient(x, y, 10, x, y, 190); h.addColorStop(0, '#ffb04822'); h.addColorStop(1, '#ffb04800'); g.fillStyle = h; g.fillRect(x - 190, y - 190, 380, 380); g.fillStyle = '#ffe2a4'; g.beginPath(); g.ellipse(x - 22, y - 20, 15, 8, -0.6, 0, 7); g.fill(); }
      }
      const c = g.createRadialGradient(L / 2, A * 0.47, 60, L / 2, A * 0.47, 760); c.addColorStop(0, '#ffb45a3a'); c.addColorStop(1, '#ffb45a00'); g.fillStyle = c; g.fillRect(0, 0, L, A);
      const v = g.createRadialGradient(L / 2, A * 0.47, 420, L / 2, A * 0.47, 1150); v.addColorStop(0, '#0a2a3800'); v.addColorStop(1, '#03111ad8'); g.fillStyle = v; g.fillRect(0, 0, L, A);
    }]],
    /* operárias em silhueta, cada uma no seu caminho, sem chamar atenção */
    vivo(g, t) { for (let i = 0; i < 11; i++) { const v = 26 + 22 * k.hash(i + 3), a = k.hash(i + 11) * 6.28, x = ((k.hash(i) * 1300 + Math.cos(a) * v * t) % 1300 + 1300) % 1300 - 110, y = ((k.hash(i + 50) * 2100 + Math.sin(a) * v * t) % 2100 + 2100) % 2100 - 90; vulto(g, x, y, 0.85 + 0.35 * k.hash(i + 20), a + Math.PI / 2 + 0.12 * Math.sin(t * 9 + i)); } },
  }, { chao: CHAO });
  const ceu = k.cenario('ceu', { hora: 'dia', chao: CHAO, sol: false });
  const J = k.personagem(JUREMA), irmas = [k.personagem(irma(COR.irma)), k.personagem(irma(COR.irma2))];

  const sol = (x, y, r, t, alfa = 1) => k.grupo({ x, y, alfa }, () => {
    k.grupo({ rot: t * 0.3 }, () => { for (let i = 0; i < 12; i++) k.grupo({ rot: (i * Math.PI) / 6 }, () => k.area([[-r * 0.16, -r * 1.14], [0, -r * 1.42], [r * 0.16, -r * 1.14]], { cor: COR.solBorda })); });
    k.volume({ bola: [0, 0, r, r] }, COR.sol, { borda: '#ffffff', larg: 8 });
  });
  /* no favo não há Sol: só a marca de onde ele estaria, "para cima" */
  const solFantasma = (x, y, r, t) => { for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6 + t * 0.3; k.linha([[x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a + 0.3) * r, y + Math.sin(a + 0.3) * r]], { cor: COR.sol, larg: 9 }); }
    k.linha([[x, y + r * 0.45], [x, y - r * 0.45]], { cor: COR.sol, larg: 13, ponta: true }); };
  const flor = (x, y, esc = 1, gira = 0) => {
    k.linha([[x, y + 14 * esc], [x + 6 * esc, y + 60 * esc], [x, y + 104 * esc]], { suave: true, cor: '#2f7f4f', larg: 11 * esc });
    k.grupo({ x, y, esc: esc * 1.7, rot: gira }, () => { k.volume(FLOR, COR.rosa, { borda: '#ffffff', larg: 5 }); k.volume({ bola: [0, 0, 13, 13] }, COR.sol); });
  };
  /* x, y = meio da base */
  const colmeia = (x, y, esc = 1) => k.grupo({ x, y, esc }, () => {
    [[0, 100], [-48, 92], [-94, 72], [-132, 42]].forEach(([dy, w]) => k.volume({ caixa: [-w, dy - 52, w * 2, 52, 24] }, '#f0861f', { borda: '#ffffff', larg: 7 }));
    k.volume('M-20 0 L-20 -30 C-20 -58 20 -58 20 -30 L20 0 Z', COR.cafe);
  });
  /* lá fora: campo que sobe até o horizonte. O sol do cenário pronto fica fora do quadro: o nosso é o único. */
  const campo = t => {
    k.camera({ x: 400, y: 1033, zoom: 1.35 }, () => ceu.fundo(t, [0, 0]));
    k.area([[-60, 720], [160, 676], [540, 650], [900, 664], [1140, 710], [1140, 1980], [-60, 1980]], { suave: true, cor: k.degrade(0, 650, 0, 1500, ['#8bd48f', COR.grama, COR.gramaEscura]) });
    for (let i = 0; i < 46; i++) { const y = 740 + 1100 * Math.pow(k.hash(i), 1.4), q = (y - 600) / 900, x = k.hash(i + 90) * 1080; k.linha([[x, y], [x + 5 * q, y - 26 * q]], { cor: '#2f8452', larg: 5 * q }); }
  };
  /* as duas retas do vídeo: mesmos pixels lá fora (parte "fora") e no favo (parte "mapa"). u de 0 a 1 = quanto já apareceu */
  const retaSol = (u = 1) => u > 0 && k.linha([P, [540, 630]], { ate: u, cor: COR.sol, larg: 12, traco: [28, 20] });
  const retaFlor = (u = 1, comp = 560) => u > 0 && k.linha([P, [P[0] + comp * D[0], P[1] + comp * D[1]]], { ate: u, cor: COR.rosa, larg: 14 });
  const arco = (u = 1) => { if (u <= 0) return; const L = []; for (let i = 0; i <= 16; i++) { const a = (ANG * u * i) / 16; L.push([P[0] + 250 * Math.sin(a), P[1] - 250 * Math.cos(a)]); } k.linha(L, { cor: '#ffffff', larg: 10 }); };
  /* Jurema no favo. x, y = MEIO do corpo; ang = para onde a cabeça aponta (0 = para cima); forca 0 a 1 = rebolado.
     atos = lista de H.atua. No rebolado real são uns 15 vaivéns por segundo; aqui são 7, para o olho ver. */
  const jurema = (c, atos, { x, y, ang = 0, esc = 0.8, forca = 0 }) => {
    const w = Math.sin(c.t * 2 * Math.PI * 7) * forca;
    /* aqui dentro a origem é o meio do corpo: o alvo, dado em pixels do quadro, é convertido */
    const L = atos.map(([q, g, r, m]) => { if (!m || !m.alvo) return [q, g, r, m || {}]; const a = m.alvo[0] - x, b = m.alvo[1] - y;
      return [q, g, r, { ...m, alvo: [a * Math.cos(ang) + b * Math.sin(ang), b * Math.cos(ang) - a * Math.sin(ang)] }]; });
    k.grupo({ x, y, rot: ang + 0.14 * w }, () => J.atua(c, L, { x: 16 * w, y: 300 * esc, esc, sombra: false }));
  };
  /* a dança em oito: u de 0 a 1 é uma volta (0 a 0,6 = reta rebolando; 0,6 a 1 = volta sem rebolar). lado 1 = direita, -1 = esquerda.
     Devolve { x, y, ang, forca } para jurema(). comp = comprimento da reta. */
  const oito = (u, lado = 1, comp = 360, ini = P) => {
    if (u < 0.6) { const s = (u / 0.6) * comp; return { x: ini[0] + D[0] * s, y: ini[1] + D[1] * s, ang: ANG, forca: 1 }; }
    const v = k.ease((u - 0.6) / 0.4) * Math.PI, r = comp / 2, b = comp * 0.4;
    const cx = ini[0] + D[0] * r, cy = ini[1] + D[1] * r;
    return { x: cx + D[0] * r * Math.cos(v) + lado * N[0] * b * Math.sin(v), y: cy + D[1] * r * Math.cos(v) + lado * N[1] * b * Math.sin(v), ang: ANG + lado * 2 * v, forca: 0 };
  };
  /* rastro do rebolado: zigue-zague que cresce com ela. s = pixels já andados */
  const rastro = (ini, s, cor = COR.mel) => { const L = []; for (let i = 0; i <= s / 12; i++) { const w = (i % 2 ? 1 : -1) * 20; L.push([ini[0] + D[0] * i * 12 + N[0] * w, ini[1] + D[1] * i * 12 + N[1] * w]); } if (L.length > 1) k.linha(L, { cor, larg: 9 }); };
  /* ondas de tremor no favo. x, y = o bumbum */
  const ondas = (x, y, t, forca = 1, cor = '#ffe3a6') => { for (let i = 0; i < 3; i++) { const u = (t * 1.6 + i / 3) % 1; k.grupo({ alfa: 0.75 * (1 - u) * forca }, () => k.circ(x, y, 60 + 230 * u, { borda: cor, larg: 9 * (1 - u) + 2 })); } };
  return { COR, CHAO, ANG, P, D, N, favo, campo, ceu, J, irmas, sol, solFantasma, flor, colmeia, retaSol, retaFlor, arco, jurema, oito, rastro, ondas };
};
