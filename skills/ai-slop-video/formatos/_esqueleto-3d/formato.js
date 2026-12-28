/* Formato com 3D liso e texto vetorial. O 3D desenha uma camada na tela 2D; título e legenda ficam por cima.
   O contrato completo está em referencias/criar-formato.md. */
module.exports = motor => {
  const S = motor.criarTela2d(),
    COR = { tinta: '#1b1c22', papel: '#ffffff', forte: '#e8862e', apoio: '#2f6fed' },
    base = motor.editorial2d(S, { cor: COR, titulo: 'limpo', legenda: 'contorno' }),
    Z = motor.zonaEm(1);

  /* ---- peças do formato: documente cada uma em kit.md ---- */
  /* estudio: mundo 3D com luz, mesa e fundo prontos. Chame uma vez, fora de desenhar() */
  function estudio({ clima = 'estudio', mesa = '#d9d4ca' } = {}) {
    const D = motor.criar3dLiso(S),
      cores = D.ambiente(clima),
      // granito: manchas largas mais pontinhos escuros
      grao = (x, y, z) =>
        0.82 + 0.26 * D.ruido(x * 7, y * 7, z * 7) - (D.ruido(x * 55, y * 55, z * 55) > 0.8 ? 0.22 : 0);
    if (mesa)
      D.cena.malha(D.G.caixaRedonda(3.4, 1.8, 3.4, 0.05), D.mat(mesa, { rug: 0.6, desenho: grao }), [0, -0.9, 0]);
    Object.assign(D.cam, { pos: [0, 2.4, 7.6], alvo: [0, 0.75, 0], fov: 34 });
    D.quadro = () => {
      S.fundo(S.degrade(0, 0, 0, 1920, cores));
      D.desenhar();
    };
    return D;
  }
  const kit = { ...S, S, ...motor.util, COR, CX: (Z.x0 + Z.x1) / 2, zona: Z, estudio };
  return { ...base, kit, entrada: 'corte', trilha: 'calma' };
};
