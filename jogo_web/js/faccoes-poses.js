/* OS GESTOS DAS FACÇÕES: o corpo comemorando, rindo, chorando, treinando, dançando, provocando, se rendendo.
   Só a animação; quem decide a hora é faccoes-vida.js. npc-cena.js chama pose() para quem está de folga ou em manobra.
   n.gesto = {nome, desde, fase, parceiro?}.  Ângulos do corpo (os mesmos do resto do jogo): no braço e na coxa, x negativo
   leva para a frente e para cima; no antebraço, x negativo dobra o cotovelo; na canela, x positivo dobra o joelho;
   no tronco e na cabeça, x positivo inclina para a frente. */
const FaccoesPoses = (() => {
  const s = Math.sin, abs = Math.abs, max = Math.max;
  const sobeDesce = v => max(0, s(v));
  /* de pernas dobradas no chão, e ajoelhado com o joelho esquerdo no chão */
  const SENTADO = {coxa_d:[-1.45, 0, -.34], canela_d:[1.9, 0, .2], coxa_e:[-1.45, 0, .34], canela_e:[1.9, 0, -.2], pe_d:[0], pe_e:[0], torax:[.12], braco_d:[-.55, 0, -.1], antebraco_d:[-.75], braco_e:[-.55, 0, .1], antebraco_e:[-.75]};
  const JOELHO = {coxa_d:[-1.55, 0, -.06], canela_d:[1.55], pe_d:[0], coxa_e:[.12, 0, .06], canela_e:[1.62], pe_e:[.4]};
  const GUARDA = {braco_d:[-1.25, 0, -.12], antebraco_d:[-1.7], braco_e:[-1.3, 0, .14], antebraco_e:[-1.75], torax:[.14, -.12], coxa_e:[-.3], canela_e:[.3], coxa_d:[.2], canela_d:[.22]};

  /* cada gesto devolve {o:peças, parado?:partir do corpo parado, andando?:vale andando (só o de cima), pulo, deita, apoio, pressa, semArma, golpe} */
  const GESTOS = {
    /* ---------------- alegria ---------------- */
    comemorar:t => { const k = abs(s(t * 6.2)); return {o:{torax:[-.14], cabeca:[-.28, s(t * 3) * .2], braco_d:[-2.85 - k * .2, 0, -.42], antebraco_d:[-.25 - k * .3], braco_e:[-2.85 - (1 - k) * .2, 0, .42], antebraco_e:[-.25 - (1 - k) * .3], coxa_d:[-.35 * (1 - k)], canela_d:[.7 * (1 - k)], coxa_e:[-.35 * (1 - k)], canela_e:[.7 * (1 - k)]}, pulo:k * .24, andando:true, pressa:22}; },
    punho_alto:t => ({o:{torax:[-.08, s(t * 2) * .12], cabeca:[-.2], braco_d:[-2.65 - sobeDesce(t * 7) * .3, 0, -.18], antebraco_d:[-.4 - sobeDesce(t * 7) * .75]}, andando:true, pressa:20}),
    rir:t => { const treme = s(t * 17) * .045 * (.55 + .45 * s(t * 1.7)); return {o:{torax:[-.1 + treme, s(t * 1.3) * .14], cabeca:[-.24 + treme * 1.6, s(t * .9) * .2], braco_e:[-.55, 0, -.2], antebraco_e:[-1.55 + treme], braco_d:[-.2, 0, -.3], antebraco_d:[-.5 - sobeDesce(t * 3) * .5]}, pressa:22}; },
    toca_aqui:t => { const k = sobeDesce(t * 3.2); return {o:{torax:[-.04, -.16], cabeca:[-.1], braco_d:[-1.5 - k * .9, 0, -.2], antebraco_d:[-.5 + k * .35], mao_d:[-.5]}, pressa:24}; },
    aplaudir:t => { const k = abs(s(t * 9)); return {o:{torax:[.04], cabeca:[-.04, s(t * 1.4) * .15], braco_d:[-1.05, 0, .1 + k * .24], antebraco_d:[-.95], braco_e:[-1.05, 0, -.1 - k * .24], antebraco_e:[-.95]}, semArma:true, pressa:28}; },
    dancar:t => { const a = s(t * 4.6), b = s(t * 9.2); return {o:{torax:[.02, a * .3, a * .16], cabeca:[b * .09, -a * .22], braco_d:[-1.2 - sobeDesce(t * 4.6) * 1.35, 0, -.5], antebraco_d:[-.9 - b * .35], braco_e:[-1.2 - sobeDesce(t * 4.6 + Math.PI) * 1.35, 0, .5], antebraco_e:[-.9 + b * .35], coxa_d:[-.2 - max(0, a) * .35, 0, -.12], canela_d:[.38 + max(0, a) * .5], coxa_e:[-.2 - max(0, -a) * .35, 0, .12], canela_e:[.38 + max(0, -a) * .5]}, pulo:abs(b) * .05, semArma:true, andando:true, pressa:18}; },
    esperar:t => { const k = abs(s(t * 4.4)); return {o:{torax:[.2, s(t * 1.7) * .14], cabeca:[.14], braco_d:[-.55, 0, -.35], antebraco_d:[-.95], braco_e:[-.55, 0, .35], antebraco_e:[-.95], coxa_d:[-.3 - k * .1, 0, -.12], canela_d:[.55 + k * .18], coxa_e:[-.3 - k * .1, 0, .12], canela_e:[.55 + k * .18]}, semArma:true, pressa:18}; },
    chute:(t, n, desde) => { const u = (desde % 1.3) / 1.3, k = u < .25 ? -u * 2.4 : u < .5 ? -.6 + (u - .25) * 7.6 : max(0, 1.3 - (u - .5) * 2.6); return {o:{torax:[.1 - k * .14], cabeca:[.24], coxa_d:[-k * 1.05], canela_d:[k < 0 ? .9 : .25], braco_e:[-.5, 0, .5], antebraco_e:[-.5], braco_d:[.3, 0, -.45], antebraco_d:[-.4]}, semArma:true, pressa:30}; },

    /* ---------------- tristeza e medo ---------------- */
    triste:t => ({o:{torax:[.26 + s(t * 1.2) * .025], cabeca:[.55, s(t * .4) * .1], braco_d:[.08, 0, -.07], antebraco_d:[-.14], braco_e:[.08, 0, .07], antebraco_e:[-.14], coxa_d:[-.07], canela_d:[.13], coxa_e:[-.07], canela_e:[.13]}, pressa:5}),
    chorar:t => { const soluco = sobeDesce(t * 11) * .05 * sobeDesce(t * 1.1); return {o:{torax:[.3 + soluco, 0], cabeca:[.45 + soluco, -.12], braco_d:[-1.15, 0, .28], antebraco_d:[-2.2], mao_d:[-.2], braco_e:[.06, 0, .1], antebraco_e:[-.2]}, semArma:true, pressa:14}; },
    luto_joelho:t => ({o:{...JOELHO, torax:[.24 + s(t * 1.1) * .02], cabeca:[.58], braco_d:[-.75, 0, -.05], antebraco_d:[-.7], braco_e:[-.2, 0, .12], antebraco_e:[-.3]}, apoio:'joelho', semArma:true, pressa:6}),
    cabeca_baixa:t => ({o:{torax:[.12], cabeca:[.5 + s(t * .9) * .03], braco_d:[-.5, 0, .26], antebraco_d:[-.65], braco_e:[-.5, 0, -.26], antebraco_e:[-.65]}, semArma:true, pressa:5}),
    medo:t => { const treme = s(t * 31) * .03; return {o:{torax:[.2 + treme, s(t * 3.1) * .3], cabeca:[-.06, s(t * 4.3) * .65], braco_d:[-1.05 + treme, 0, .12], antebraco_d:[-1.75], braco_e:[-1.05 - treme, 0, -.12], antebraco_e:[-1.75], coxa_d:[-.45, 0, -.08], canela_d:[.85], coxa_e:[-.3, 0, .08], canela_e:[.7]}, pressa:24}; },
    rendido:t => ({o:{torax:[.06 + s(t * 2) * .02], cabeca:[.24, s(t * 2.7) * .35], braco_d:[-2.75 + s(t * 9) * .03, 0, -.55], antebraco_d:[-.95], mao_d:[-.2], braco_e:[-2.75 - s(t * 9) * .03, 0, .55], antebraco_e:[-.95], mao_e:[-.2]}, semArma:true, andando:true, pressa:14}),

    /* ---------------- raiva e provocação ---------------- */
    raiva:t => { const bate = sobeDesce(t * 6.5); return {o:{torax:[.16, s(t * 3.2) * .16], cabeca:[.12, s(t * 13) * .16 * sobeDesce(t * 2)], coxa_d:[-bate * .85], canela_d:[bate * 1.25], braco_d:[-.3 - bate * .5, 0, -.42], antebraco_d:[-1.25], braco_e:[-.3 - (1 - bate) * .5, 0, .42], antebraco_e:[-1.25]}, pressa:26}; },
    provocar:t => { const vem = sobeDesce(t * 5.5); return {o:{torax:[-.12, -.14], cabeca:[-.2, s(t * 2.2) * .16, .14], braco_e:[-1.42, 0, .14], antebraco_e:[-.15 - vem * 1.2], mao_e:[-.4], braco_d:[-.2, 0, -.5], antebraco_d:[-.7]}, andando:true, pressa:24}; },
    apontar:t => ({o:{torax:[.06, -.2], cabeca:[-.03, .12], braco_e:[-1.55 + s(t * 4) * .04, 0, .06], antebraco_e:[-.06], mao_e:[-.1]}, andando:true, pressa:18}),
    bater_arma:t => { const k = sobeDesce(t * 6.8); return {o:{torax:[.05 + (1 - k) * .16], cabeca:[-.14], braco_d:[-1.1 - k * 1.55, 0, -.22], antebraco_d:[-1.05 + k * .6], braco_e:[-.9, 0, .3], antebraco_e:[-1.4], coxa_e:[-.2], canela_e:[.2]}, andando:true, pressa:30}; },
    grito:t => ({o:{torax:[-.34 + s(t * 15) * .02], cabeca:[-.45, s(t * 13) * .05], braco_d:[-.55, 0, -1.05], antebraco_d:[-.75], braco_e:[-.55, 0, 1.05], antebraco_e:[-.75], coxa_d:[-.22, 0, -.2], canela_d:[.4], coxa_e:[-.12, 0, .2], canela_e:[.32]}, pressa:22}),

    /* ---------------- comando e sinais ---------------- */
    ordem:t => ({o:{torax:[-.06, s(t * 1.6) * .24], cabeca:[-.08, s(t * 1.6) * .22], braco_e:[-1.9 - sobeDesce(t * 4.2) * .65, 0, .2], antebraco_e:[-.35 - sobeDesce(t * 4.2 + 1) * .5], braco_d:[-.35, 0, -.4], antebraco_d:[-.9]}, andando:true, pressa:18}),
    sinal:t => ({o:{torax:[.2], cabeca:[-.05, s(t * 1.2) * .3], braco_e:[-1.35, 0, .45], antebraco_e:[-1.65 - sobeDesce(t * 5) * .25], mao_e:[-.6]}, andando:true, pressa:18}),
    continencia:() => ({o:{torax:[-.06], cabeca:[-.04], braco_d:[-1.15, 0, -.72], antebraco_d:[-2.12, 0, .32], mao_d:[-.2], braco_e:[0, 0, .06], antebraco_e:[-.05], coxa_d:[0], canela_d:[0], coxa_e:[0], canela_e:[0]}, parado:true, semArma:true, pressa:16}),
    sentido:() => ({o:{torax:[-.05], cabeca:[-.03], braco_d:[.02, 0, -.06], antebraco_d:[-.06], braco_e:[.02, 0, .06], antebraco_e:[-.06], coxa_d:[0], canela_d:[0], coxa_e:[0], canela_e:[0]}, parado:true, pressa:12}),
    guarda:t => ({o:{...GUARDA, torax:[.14 + s(t * 3) * .02, -.12]}, andando:true, pressa:16}),

    /* ---------------- conversa e descanso ---------------- */
    conversar:t => { const fala = max(0, s(t * 1.3)); return {o:{torax:[.02, s(t * .7) * .12], cabeca:[s(t * 5.5) * .08 * fala, s(t * .6) * .25], braco_d:[-.15 - fala * (.75 + s(t * 4) * .22), 0, -.22], antebraco_d:[-.3 - fala * .85], braco_e:[.04, 0, .3], antebraco_e:[-.9]}, semArma:true, pressa:10}; },
    ouvir:t => ({o:{torax:[.04, s(t * .5) * .1], cabeca:[.06 + sobeDesce(t * 2.4) * .12, s(t * .4) * .18], braco_d:[-.5, 0, .26], antebraco_d:[-1.55], braco_e:[-.5, 0, -.26], antebraco_e:[-1.55]}, semArma:true, pressa:8}),
    sentado:t => ({o:{...SENTADO, cabeca:[s(t * .8) * .06, s(t * .45) * .3]}, parado:true, apoio:'quadril', semArma:true, pressa:7}),
    aquecer:t => ({o:{...SENTADO, torax:[.3], cabeca:[.14, s(t * .5) * .2], braco_d:[-1.2 + s(t * 2.6) * .07, 0, .06], antebraco_d:[-.35 - sobeDesce(t * 2.6) * .25], braco_e:[-1.2 - s(t * 2.6) * .07, 0, -.06], antebraco_e:[-.35 - sobeDesce(t * 2.6) * .25]}, parado:true, apoio:'quadril', semArma:true, pressa:9}),
    contar_caso:t => ({o:{...SENTADO, torax:[.04, s(t * 1.1) * .25], cabeca:[-.12, s(t * .9) * .35], braco_d:[-1.2 - sobeDesce(t * 1.9) * .95, 0, -.45 - s(t * 2.7) * .25], antebraco_d:[-.55 - sobeDesce(t * 3.3) * .5], braco_e:[-1.0 - sobeDesce(t * 1.4 + 2) * .8, 0, .4], antebraco_e:[-.7]}, parado:true, apoio:'quadril', semArma:true, pressa:12}),
    cartas:t => { const joga = Math.pow(sobeDesce(t * 1.5), 8); return {o:{...SENTADO, torax:[.24 + joga * .14], cabeca:[.3 - joga * .12, s(t * .55) * .22], braco_e:[-.85, 0, -.02], antebraco_e:[-1.35], braco_d:[-.75 - joga * 1.1, 0, -.1], antebraco_d:[-1.25 + joga * .95]}, parado:true, apoio:'quadril', semArma:true, pressa:20}; },
    dormir:t => ({o:{torax:[s(t * 1.5) * .03], cabeca:[.14, .12, .16], braco_d:[.05, 0, -.14], antebraco_d:[-1.5], braco_e:[.05, 0, .16], antebraco_e:[-.1], coxa_d:[0, 0, -.06], canela_d:[.06], coxa_e:[-.35, 0, .08], canela_e:[.6]}, parado:true, deita:-1.5, semArma:true, pressa:6}),

    /* ---------------- treino ---------------- */
    flexao:t => { const k = (1 - Math.cos(t * 3.4)) / 2; return {o:{torax:[.03], cabeca:[-.35], braco_d:[-1.45 + k * .55, 0, -.2 - k * .45], antebraco_d:[-.06 - k * 1.35], braco_e:[-1.45 + k * .55, 0, .2 + k * .45], antebraco_e:[-.06 - k * 1.35], coxa_d:[.02], canela_d:[.03], coxa_e:[.02], canela_e:[.03], pe_d:[-.7], pe_e:[-.7]}, parado:true, deita:1.42, semArma:true, pressa:30}; },
    polichinelo:t => { const k = (1 - Math.cos(t * 6.4)) / 2; return {o:{torax:[-.03], braco_d:[-.1, 0, -.15 - k * 2.65], antebraco_d:[-.1], braco_e:[-.1, 0, .15 + k * 2.65], antebraco_e:[-.1], coxa_d:[0, 0, -k * .4], canela_d:[.08], coxa_e:[0, 0, k * .4], canela_e:[.08]}, parado:true, pulo:abs(s(t * 6.4)) * .08, semArma:true, pressa:30}; },
    golpear:(t, n, desde) => ({golpe:{u:(desde % 1.5) / 1.5}, o:{}, pressa:30}),
    defender:t => ({o:{...GUARDA, torax:[.14 - Math.pow(sobeDesce(t * 4.2), 6) * .3, -.1]}, pressa:24}),
    arremessar:(t, n, desde) => { const u = (desde % 2.2) / 2.2, k = u < .55 ? u / .55 : u < .72 ? 1 - (u - .55) / .17 : 0; return {o:{torax:[.1 - k * .22, -.1 - k * .24], cabeca:[-.06], braco_d:[-1.1 - k * 1.5, 0, -.45], antebraco_d:[-.35 - k * 1.5], braco_e:[-1.1, 0, .22], antebraco_e:[-.3]}, semArma:true, pressa:30}; },
  };

  function pose(n, {rot, parado, mexe, tempo, em, suave, arma}){
    const G = GESTOS[n.gesto.nome]; if (!G) return null;
    /* t = relógio de cada um (para ninguém se mexer igual); o terceiro = há quanto tempo o gesto começou */
    const t = tempo + n.semente * 5, p = G(t, n, Math.max(0, tempo - (n.gesto.desde || 0)));
    const andando = mexe > .18;
    /* andando, só vale o que mexe da cintura para cima */
    if (andando && !p.andando) return null;
    let base = p.parado ? parado : rot;
    if (p.golpe) return {rot:Terceira.aplicarGolpe(parado, arma === 'nenhum' ? 'soco_d' : arma === 'faca_combate' ? 'estocada' : 'golpe_d', p.golpe.u, arma === 'nenhum' ? null : Animacao.classeDaArma(arma)), jeito:'andando', pressa:p.pressa};
    let pecas = p.o;
    if (andando) pecas = Object.fromEntries(Object.entries(pecas).filter(([k]) => !/^(coxa|canela|pe)_/.test(k)));
    const peso = suave(Math.min(1, Math.max(0, (tempo - (n.gesto.desde || 0)) / .3)));
    return {rot:em(base, pecas, peso), jeito:'andando', pressa:p.pressa || 12, semArma:p.semArma, apoio:andando ? null : p.apoio, deita:andando ? 0 : (p.deita || 0) * peso, pulo:andando ? 0 : (p.pulo || 0) * peso};
  }
  return {GESTOS, pose, tem:nome => !!GESTOS[nome]};
})();
