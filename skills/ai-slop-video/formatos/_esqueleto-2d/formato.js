/* Formato em tela 2D. O contrato completo está em referencias/criar-formato.md.
   A camada editorial (título, rótulo, aviso, legenda, capa) vem pronta de motor.editorial2d: troque cores e fontes,
   ou escreva a sua função e coloque depois do "...base". */
module.exports = motor => {
  const S = motor.criarTela2d(),
    COR = { fundo: '#f4efe4', tinta: '#23202e', papel: '#ffffff', forte: '#ff5a3c', apoio: '#2f6fed' },
    base = motor.editorial2d(S, { cor: COR, titulo: 'placa', legenda: 'placa' }),
    Z = motor.zonaEm(1);

  /* ---- peças do formato: documente cada uma em kit.md ---- */
  /* cartao: caixa branca com número grande e legenda pequena */
  function cartao(x, y, w, numero, texto, cor = COR.forte) {
    S.ret(x, y, w, 230, { r: 32, cor: COR.papel, sombra: true });
    S.texto(numero, x + w / 2, y + 120, { tam: 104, fonte: 'titulo', al: 'c', cor, max: w - 40 });
    S.texto(texto, x + w / 2, y + 186, { tam: 40, al: 'c', cor: COR.tinta, max: w - 40 });
  }
  const kit = { ...S, S, ...motor.util, COR, CX: (Z.x0 + Z.x1) / 2, zona: Z, cartao };
  return { ...base, kit, entrada: 'reticula', trilha: 'curiosa' };
};
