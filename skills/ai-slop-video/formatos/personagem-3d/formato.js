/* Personagem 3D: corpo redondo e contínuo, feito de formas que se fundem, com rosto que fala, pisca, olha e faz careta.
   O personagem vem de uma ficha, a da pessoa: aqui só há o estúdio, a luz e o texto. Medidas em metros, frente = +z. */
const rosto = require('../../motor/personagem3d');
const COR = { tinta: '#1d1a2b', papel: '#ffffff', forte: '#ffcf33', apoio: '#ff7a59', sub: '#1d1a2b' };

module.exports = motor => {
  const S = motor.criarTela2d(),
    { clamp } = motor,
    Z = motor.zonaEm(1),
    CX = (Z.x0 + Z.x1) / 2,
    base = motor.editorial2d(S, { cor: COR, titulo: 'limpo', legenda: 'contorno', tam: { titulo: 92, legenda: 68, rotulo: 42 } }),
    uni = a => a.map(v => v / Math.hypot(...a));

  /* ================= estúdio ================= */
  /* cor de tela → cor de luz que a curva de filme devolve igual: o chão some no fundo sem linha de horizonte */
  const contraria = (D, c) =>
    D.cor3(c).map(v => {
      let a = 0, b = 8;
      for (let i = 0; i < 30; i++) { const x = (a + b) / 2; (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14) < v ? (a = x) : (b = x); }
      return a;
    });
  /* mundo com luz de cinema: principal quente, contraluz fria, fundo que desfoca e chão da cor do fundo */
  function estudio({ fundo = ['#ff9a6b', '#ffd9a8'], chao = '#e8935a', contra = '#bfe3ff', noite = false } = {}) {
    const D = motor.criar3dLiso(S);
    D.cores = fundo;
    D.piso = D.cena.malha(D.G.cilindro(30, 30, 0.1, 64), D.mat(chao, { rug: 0.85 }), [0, -0.05, 0]);
    Object.assign(D.cam, { pos: [0, 1.35, 6.4], alvo: [0, 0.98, 0], fov: 27, sx: CX / 1080, sy: 0.5 });
    /* troca de lugar sem criar outro mundo: cores, chão e luz */
    D.lugar = ({ fundo = D.cores, chao = null, contra = '#bfe3ff', noite = false } = {}) => {
      D.ambiente(noite ? 'neon' : 'estudio');
      D.cores = fundo;
      if (chao) D.piso.mat = D.mat(chao, { rug: 0.85 });
      Object.assign(D.luz.sol, noite ? { dir: uni([-0.3, 1, 0.5]), forca: 0.5, cor: [0.6, 0.75, 1], suave: 0.06 } : { dir: uni([-0.55, 0.85, 0.6]), forca: 1.45, cor: [1, 0.95, 0.88], suave: 0.06 });
      D.luz.contra = { dir: [0.55, 0.45, -1], cor: contra, forca: noite ? 1.6 : 1.5 };
      D.luz.halo = noite ? 0.8 : 0; // de dia o fundo claro inteiro brilharia
      D.luz.exposicao = noite ? 1.15 : 0.86;
      D.luz.raio = 3.4;
      D.luz.centro = [0, 1, 0];
      D.nevoa.cor = contraria(D, fundo[1]);
      return D;
    };
    D.quadro = () => {
      // o chão some atrás de quem está em cena, e o degradê acaba na linha dele: não sobra horizonte
      const [px, py, pz] = D.cam.pos, dx = D.cam.alvo[0] - px, dz = D.cam.alvo[2] - pz, l = Math.hypot(dx, dz) || 1;
      D.nevoa.de = l + 1;
      D.nevoa.ate = l + 4.5;
      const h = clamp(D.projetar([px + (dx / l) * 28, 0, pz + (dz / l) * 28])[1], 200, 1920);
      S.fundo(S.degrade(0, 0, 0, h, D.cores));
      D.desenhar();
    };
    return D.lugar({ fundo, chao, contra, noite });
  }

  const personagem = (D, ficha) => motor.criarPersonagem3d(D, ficha);

  /* capa: linhas claras de contorno escuro, e a última é a palavra forte */
  function capa(linhas) {
    let y = Z.y0 + 100;
    linhas.forEach((s, i) => {
      const forte = i === linhas.length - 1, n = Math.min(forte ? 190 : 96, (Z.x1 - Z.x0 - 20) / S.medir(s, 1, 'titulo'));
      if (forte) y += n * 0.55;
      S.texto(s, CX, y, { tam: n, fonte: 'titulo', al: 'c', cor: forte ? COR.forte : COR.papel, contorno: COR.tinta, larg: 30 });
      y += n * 0.75 + 40;
    });
  }
  const kit = { ...S, S, ...motor.util, COR, CX, zona: Z, estudio, personagem, gesto: motor.gesto, olho: rosto.olho, boca: rosto.boca, encosta: rosto.encosta };
  return { ...base, capa, kit, entrada: 'corte', trilha: 'alegre' };
};
