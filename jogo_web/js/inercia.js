/* PESO E INÉRCIA DAS ANIMAÇÕES (pedido do usuário: refinar todas e deixar realistas). Vale para você, os NPCs e os zumbis.
   Em vez de a pose ir direto para onde se quer, cada junta tem uma mola que não passa do ponto:
   - ela acelera e freia, então trocar de gesto tem começo e fim suaves;
   - ela também acompanha a velocidade do alvo, então a passada e os golpes não ficam atrasados nem encolhidos;
   - quadril, pernas e peito respondem antes; braços e mãos chegam um pouco depois, como acontece num corpo;
   - uma pancada entra como velocidade: o corpo é empurrado, cede e volta sozinho.
   E a vida de quem está parado: respiração e o peso passando de uma perna para a outra.
   Só contas, sem usar a página. Carregado depois de animacao.js. */
const Inercia = (() => {
  const UM = [0, 0, 0, 1];
  const mul = (p, o) => [p[3]*o[0] + p[0]*o[3] + p[1]*o[2] - p[2]*o[1], p[3]*o[1] - p[0]*o[2] + p[1]*o[3] + p[2]*o[0],
                         p[3]*o[2] + p[0]*o[1] - p[1]*o[0] + p[2]*o[3], p[3]*o[3] - p[0]*o[0] - p[1]*o[1] - p[2]*o[2]];
  const inv = q => [-q[0], -q[1], -q[2], q[3]];
  const norma = q => { const t = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / t, q[1] / t, q[2] / t, q[3] / t]; };
  /* a rotação como um vetor: a direção é o eixo, o comprimento é o ângulo */
  function vetor(q){
    const s = q[3] < 0 ? -1 : 1, x = q[0] * s, y = q[1] * s, z = q[2] * s, w = q[3] * s, v = Math.hypot(x, y, z);
    if (v < 1e-9) return [0, 0, 0];
    const k = 2 * Math.atan2(v, w) / v;
    return [x * k, y * k, z * k];
  }
  function giro(v){
    const a = Math.hypot(v[0], v[1], v[2]);
    if (a < 1e-9) return UM;
    const s = Math.sin(a / 2) / a;
    return [v[0] * s, v[1] * s, v[2] * s, Math.cos(a / 2)];
  }
  /* quanto cada parte é "pesada" para responder: maior = chega antes */
  const RESPOSTA = {quadril:1.15, cintura:1.08, torax:1, cabeca:.9, braco:.9, antebraco:.8, mao:.72, coxa:1.4, canela:1.45, pe:1.6};
  const respostaDe = n => RESPOSTA[n.replace(/_[de]$/, '')] || 1;
  const criar = () => ({q:{}, v:{}, a:{}, partes:null});
  /* E = o estado desta pessoa; alvo = a pose pedida; pressa = o quanto o gesto tem de urgência (14 é o normal) */
  function seguir(E, alvo, dt, pressa = 14){
    const nomes = E.partes || (E.partes = typeof PAI === 'object' ? Object.keys(PAI) : Object.keys(alvo));
    const saida = {};
    const passo = Math.max(1e-4, Math.min(.1, dt));
    for (const n of nomes){
      const t = alvo[n] || UM;
      if (!E.q[n]){ E.q[n] = t; E.v[n] = [0, 0, 0]; E.a[n] = t; saida[n] = t; continue; }
      /* a velocidade do alvo; um salto grande num só quadro é troca de gesto, não movimento */
      const andou = vetor(mul(t, inv(E.a[n]))), tamanho = Math.hypot(andou[0], andou[1], andou[2]);
      E.a[n] = t;
      let va = [0, 0, 0];
      if (tamanho < .5){ const v = tamanho / passo, k = (v > 18 ? 18 / v : 1) / passo; va = [andou[0] * k, andou[1] * k, andou[2] * k]; }
      const forca = pressa * 1.8 * respostaDe(n), partes = Math.max(1, Math.ceil(forca * passo / .3)), h = passo / partes;
      let q = E.q[n]; const v = E.v[n];
      for (let i = 0; i < partes; i++){
        const erro = vetor(mul(t, inv(q)));
        for (let k = 0; k < 3; k++) v[k] += (forca * forca * erro[k] + 2 * forca * (va[k] - v[k])) * h;
        q = norma(mul(giro([v[0] * h, v[1] * h, v[2] * h]), q));
      }
      E.q[n] = q; saida[n] = q;
    }
    return saida;
  }
  /* uma pancada numa parte: velocidade em radianos por segundo nos eixos x (frente/trás), y (torção) e z (lado) */
  function empurrar(E, parte, x = 0, y = 0, z = 0){
    const v = E?.v[parte]; if (!v) return;
    v[0] += x; v[1] += y; v[2] += z;
  }
  /* golpe vindo de uma direção. frente: -1 pela frente, +1 pelas costas; lado: para onde o corpo é jogado; forca ~1 normal */
  function pancada(E, zona, frente, lado, forca = 1){
    const k = 8.5 * forca;
    empurrar(E, 'torax', frente * k, lado * k * .75, -lado * k * .35);
    empurrar(E, 'cintura', frente * k * .35, lado * k * .3, 0);
    empurrar(E, 'cabeca', frente * k * (zona === 'cabeca' ? 2.1 : 1.15), lado * k * (zona === 'cabeca' ? 1.6 : .55), 0);
    for (const l of ['d', 'e']){ empurrar(E, 'braco_' + l, -frente * k * .5, 0, (l === 'e' ? 1 : -1) * k * .45); empurrar(E, 'antebraco_' + l, -k * .5, 0, 0); }
    if (zona === 'perna') for (const l of ['d', 'e']){ empurrar(E, 'coxa_' + l, frente * k * .35, 0, 0); empurrar(E, 'canela_' + l, k * .55, 0, 0); }
  }

  /* ---------------------------------------------------------------- parado, mas vivo */
  const X = t => [Math.sin(t / 2), 0, 0, Math.cos(t / 2)], Z = t => [0, 0, Math.sin(t / 2), Math.cos(t / 2)];
  /* cansado = 0 (calmo) a 1 (ofegante); peso = quanto do efeito entra (0 a 1) */
  function respirar(rot, tempo, {cansado = 0, peso = 1, pernas = true} = {}){
    if (peso <= .01) return rot;
    const ritmo = 1.6 + cansado * 3.2, ar = Math.sin(tempo * ritmo), fundo = (.017 + cansado * .03) * peso;
    const saida = {...rot}, por = (n, q) => { saida[n] = mul(saida[n] || UM, q); };
    por('torax', X(-ar * fundo)); por('cabeca', X(ar * fundo * .7));
    por('braco_d', Z(-(ar * .5 + .5) * fundo * .9)); por('braco_e', Z((ar * .5 + .5) * fundo * .9));
    if (pernas){
      /* o peso passa devagar de uma perna para a outra, e o joelho do lado livre relaxa */
      const s = Math.sin(tempo * .47), muda = s * s * s * peso;
      por('quadril', Z(muda * .034)); por('cintura', Z(-muda * .028)); por('torax', Z(-muda * .008));
      por('coxa_d', Z(-muda * .034)); por('coxa_e', Z(-muda * .034));
      const livre = muda > 0 ? 'd' : 'e', solto = Math.abs(muda) * .11;
      por('coxa_' + livre, X(-solto * .55)); por('canela_' + livre, X(solto)); por('pe_' + livre, X(-solto * .45));
    }
    return saida;
  }
  return {criar, seguir, empurrar, pancada, respirar, vetor};
})();
