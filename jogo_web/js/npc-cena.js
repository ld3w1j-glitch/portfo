/* NPCs na Cena única: o corpo de cada um (o mesmo personagem do criador, com a roupa da facção), as animações,
   o letreiro com a barra de percepção, o raio de visão e o painel de teste. As decisões estão em npcs.js.
   Ainda não entram no multiplayer. Carregado depois de arena.js, estande.js e multi-mundo.js, antes de celular.js. */
const NPCCena = (() => {
  if (!(typeof Cena === 'object' && Cena.ativa && typeof Arena === 'object' && typeof NPCs === 'object')) return null;
  const $ = id => document.getElementById(id);
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const suave = x => { const t = preso(x, 0, 1); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const mais = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], tira = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const eixo = (n, t) => { const r = [0, 0, 0, Math.cos(t / 2)]; r[n] = Math.sin(t / 2); return r; };
  const mul = (p, o) => [p[3]*o[0] + p[0]*o[3] + p[1]*o[2] - p[2]*o[1], p[3]*o[1] - p[0]*o[2] + p[1]*o[3] + p[2]*o[0],
                         p[3]*o[2] + p[0]*o[1] - p[1]*o[0] + p[2]*o[3], p[3]*o[3] - p[0]*o[0] - p[1]*o[1] - p[2]*o[2]];
  const giro = g => mul(eixo(1, g[1] || 0), mul(eixo(0, g[0] || 0), eixo(2, g[2] || 0)));
  const em = (rot, parcial, peso) => peso <= 0 ? rot : Animacao.misturar(rot, {...rot, ...Object.fromEntries(Object.entries(parcial).map(([n, g]) => [n, giro(g)]))}, Math.min(1, peso));

  let S = NPCs.criar(), f = null, ultimaPos = null, controleMalha = null; /* f = o que a arena empresta: {api, meuModelo, tratarEventos, mundo} */
  const naSala = () => typeof Multijogador === 'object' && Multijogador.estado().eu !== null;
  const mundo = () => f.mundo();

  /* ---------------------------------------------------------------- aparência: roupa da facção e um rosto próprio */
  const PELES = ['#F1C9A5', '#DDAA80', '#C68E65', '#AE7851', '#8D5A3A', '#6B422B'], FIOS = ['#1A1210', '#3B241A', '#6B4226', '#1A1210', '#B9B9BD'];
  const CORTES = ['raspado', 'crespo', 'topete', 'careca', 'moicano', 'raspado'], BARBAS_ = ['nenhuma', 'porfazer', 'cheia', 'cavanhaque', 'nenhuma', 'bigode'];
  /* quem está embaixo na hierarquia usa roupa do dia a dia, sorteada: o que mostra a facção é o brasão estampado e
     um acessório na cor dela. Só quem manda (o chefe) usa equipamento tático, todo combinando nos tons da facção */
  const escurecer = (hex, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  function tatico(c, fac, um){
    const [escura, media, viva] = FACCOES[fac].cores, calca = escurecer(escura, .82), equip = escurecer(escura, .66), luva_ = '#1C1D1F';
    c.roupa = 'soldado'; c.cores = {...c.cores, soldado:{camisa:um([escura, media]), calca, calcado:luva_, detalhe:equip}};
    c.colete = {...c.colete, estilo:um(['tatico', 'assalto', 'placas', 'caveira']), cor:equip, camo:false};
    const cabeca = um(['tatico', 'boina', 'bone', 'combate', 'caveira']);
    c.chapeu = {...c.chapeu, estilo:cabeca, cor:cabeca === 'boina' ? media : equip, camo:false, visao:false, fones:cabeca === 'tatico', goggles:false};
    c.cinto = {...c.cinto, usa:true, cor:equip}; c.bolsaPerna = {...c.bolsaPerna, usa:true};
    c.joelheiras = {...c.joelheiras, usa:true, cor:luva_}; c.cotoveleiras = {...c.cotoveleiras, usa:um([true, false])};
    c.luvas = {...c.luvas, estilo:'taticas', cor:luva_};
    c.mascara = {...c.mascara, usa:false}; c.facial = {...c.facial, estilo:'nenhum'}; c.ombreiras = {...c.ombreiras, usa:false}; c.broquel = {...c.broquel, usa:false};
    /* o brasão vai no braço e nas costas (o colete cobre o peito) */
    c.emblema = {estilo:fac};
  }
  const PECAS = ['casual', 'moletom', 'polo', 'xadrez', 'jaqueta_jeans', 'regata', 'agasalho', 'couro', 'oficina', 'listrado', 'sobrevivente'];
  const DE_CIMA = ['#B8B2A6', '#D9D4C7', '#7A8794', '#3E5C86', '#8A3B34', '#5C6B4F', '#2F3138', '#A6793F', '#6E4A63', '#4C6E6E', '#C26B3A', '#4A4E55'];
  const CALCAS = ['#3E5C86', '#2B2D33', '#6B5A3E', '#4A4E55', '#33475E', '#55503F'];
  const CALCADOS = ['#E8E6DF', '#1A1A1A', '#5A3F2A', '#7B6047', '#8A3B34'];
  const ACESSORIOS = ['bandana', 'gorro', 'bone', 'bone_virado', 'lenco'];
  const VARIANTES = 24;                                   /* por facção: dá variedade sem montar um corpo novo a cada NPC */
  const donos = {};
  function sorteio(texto){                                /* o mesmo NPC sai sempre igual */
    let x = 2166136261; for (const ch of texto) x = Math.imul(x ^ ch.charCodeAt(0), 16777619);
    return lista => { x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return lista[(x >>> 7) % lista.length]; };
  }
  function dono(n){
    const base = donoComum(n);
    if (!n.reforco || typeof Protecao !== 'object') return base;
    const chave = base.chave + '|' + n.fac + '|' + n.reforco;
    return donos[chave] || (donos[chave] = {boneco:Protecao.vestir(base.boneco, n.fac, n.reforco), modelos:{}});
  }
  function donoComum(n){
    const jeito = Math.floor(n.semente * VARIANTES) % VARIANTES, civil = !!n.civil, fardado = !civil && n.fac === 'mantiqueira';       /* unidade especial: continua de farda */
    const elite = !civil && !!n.elite, manda = !civil && (n.papel === 'chefe' || elite), chave = (civil ? 'civil' : fardado ? n.kit : n.fac + (elite ? ':elite' : manda ? ':chefe' : '')) + '#' + jeito;
    if (donos[chave]) return donos[chave];
    const um = sorteio(chave), c = structuredClone(PADRAO_WASHINGTON);
    if (civil){
      aplicarKit(c, 'nada');
      c.roupa = um(PECAS); c.cores = {...c.cores, [c.roupa]:{camisa:um(DE_CIMA), calca:um(CALCAS), calcado:um(CALCADOS), detalhe:um(DE_CIMA)}};
      c.facial = {...c.facial, estilo:'nenhum'}; c.ombreiras = {...c.ombreiras, usa:false}; c.broquel = {...c.broquel, usa:false}; c.emblema = {estilo:'nenhum'};
    }
    else if (fardado) aplicarKit(c, n.kit);
    else if (manda){ aplicarKit(c, 'nada'); tatico(c, n.fac, elite ? sorteio(n.fac + ':elite') : um); }      /* a roupa de elite é um uniforme: igual para todos eles */
    else {
      aplicarKit(c, 'nada');
      c.roupa = um(PECAS); c.cores = {...c.cores, [c.roupa]:{camisa:um(DE_CIMA), calca:um(CALCAS), calcado:um(CALCADOS), detalhe:um(DE_CIMA)}};
      const [escura, media, viva] = FACCOES[n.fac].cores, cor = um([viva, viva, media, escura]), qual = um(ACESSORIOS);
      if (qual === 'lenco') c.mascara = {...c.mascara, usa:true, cor};
      else c.chapeu = {...c.chapeu, estilo:qual, cor, camo:false, visao:false, fones:false, goggles:false};
      c.facial = {...c.facial, estilo:'nenhum'}; c.ombreiras = {...c.ombreiras, usa:false}; c.broquel = {...c.broquel, usa:false};
      c.emblema = {estilo:n.fac, grande:true};
    }
    c.pele = um(PELES); c.cabelo = {estilo:um(CORTES), cor:um(FIOS)}; c.barba = {estilo:um(BARBAS_), cor:c.cabelo.cor};
    c.oculos = {...c.oculos, estilo:'nenhum'}; c.lapis = {...c.lapis, usa:false};
    return (donos[chave] = {boneco:c, modelos:{}, chave});
  }

  /* ---------------------------------------------------------------- o andar de quem desconfia: joelhos dobrados, passo alto e
     devagar, tronco à frente, a arma erguida e a cabeça varrendo os lados. Parado, escuta com a mão perto do ouvido */
  function passoCauteloso(n, parado, tempo, arma, mods){
    const s = Math.sin(n.fase), c = Math.cos(n.fase);
    const perna = (lado, vai, sobe) => { const coxa = -.46 + vai * .42, canela = .82 + Math.max(0, sobe) * .72; return {['coxa_' + lado]:[coxa, 0, lado === 'd' ? -.07 : .07], ['canela_' + lado]:[canela], ['pe_' + lado]:[-(coxa + canela) + Math.max(0, sobe) * .3]}; };
    const o = {...perna('d', s, c), ...perna('e', -s, -c), torax:[.38, s * .09], cabeca:[-.34, Math.sin(tempo * 1.25) * .72]};
    if (arma !== 'pistola') Object.assign(o, {braco_d:[-.68 + s * .07, 0, -.24], antebraco_d:[-1.3], braco_e:[-1.02 - s * .07, 0, .24], antebraco_e:[-1.05], mao_e:[-.35]});
    let rot = em(parado, o, 1);
    if (arma === 'pistola'){ const mira = Animacao.mirar(arma, 'mirando', mods), misto = Animacao.misturar(rot, {...rot, ...mira}, .62); rot = {...misto, coxa_d:rot.coxa_d, canela_d:rot.canela_d, pe_d:rot.pe_d, coxa_e:rot.coxa_e, canela_e:rot.canela_e, pe_e:rot.pe_e}; }
    return rot;
  }
  function escutando(rot, tempo){
    return em(rot, {torax:[.2, Math.sin(tempo * .9) * .22], cabeca:[.04, Math.sin(tempo * 1.3) * .6, .24], braco_e:[-1.18, .25, .62], antebraco_e:[-2.15], mao_e:[-.2, 0, .3], braco_d:[-.18, 0, -.2], antebraco_d:[-.5], mao_d:[0],
      coxa_d:[-.3, 0, -.09], canela_d:[.56], pe_d:[-.26], coxa_e:[-.14, 0, .1], canela_e:[.38], pe_e:[-.24]}, 1);
  }

  /* ---------------------------------------------------------------- o dia a dia na comunidade (rotinas.js) */
  function poseDoAfazer(n, parado, tempo){
    const t = tempo + n.semente * 5, k = n.fazendo.tipo;
    const sentado = {coxa_d:[-1.5, 0, -.07], canela_d:[1.52], pe_d:[-.02], coxa_e:[-1.5, 0, .07], canela_e:[1.52], pe_e:[-.02], torax:[.06], braco_d:[-.42, 0, -.12], antebraco_d:[-.75], braco_e:[-.42, 0, .12], antebraco_e:[-.75]};
    if (n.fazendo.deitado) return em(parado, {torax:[Math.sin(t * 1.5) * .025], cabeca:[.12, Math.sin(t * .35) * .06, k === 'dormir' ? .18 : 0], braco_d:[.06, 0, -.1], antebraco_d:[k === 'curar' ? -.7 : -.12], braco_e:[.05, 0, .1], antebraco_e:[-.1], coxa_d:[0, 0, -.04], canela_d:[.05], coxa_e:[k === 'dormir' ? -.18 : 0, 0, .05], canela_e:[k === 'dormir' ? .3 : .05]}, 1);
    let o = {};
    if (n.fazendo.sentado){
      o = {...sentado};
      if (k === 'comer'){ const u = Math.max(0, Math.sin(t * 2.1)); Object.assign(o, {braco_d:[-.55 - u * .6, 0, -.1 + u * .2], antebraco_d:[-1.15 - u * .95], cabeca:[.22 - u * .12]}); }
      if (k === 'descansar') Object.assign(o, {torax:[-.14 + Math.sin(t * .9) * .02], cabeca:[-.06, Math.sin(t * .5) * .35]});
      if (k === 'comandar') Object.assign(o, {torax:[-.1], cabeca:[-.04, Math.sin(t * .6) * .4], braco_e:[-.8 - Math.max(0, Math.sin(t * .8)) * .6, 0, .15], antebraco_e:[-.9], braco_d:[-.55, 0, -.45], antebraco_d:[-.8]});
      if (k === 'privada') Object.assign(o, {torax:[.34], cabeca:[.1], braco_d:[-.85, 0, -.05], antebraco_d:[-1.1], braco_e:[-.85, 0, .05], antebraco_e:[-1.1]});
    }
    else if (k === 'cozinhar') o = {torax:[.22], cabeca:[.3], braco_d:[-.95 + Math.sin(t * 5) * .12, 0, -.08 + Math.cos(t * 5) * .16], antebraco_d:[-.72], braco_e:[-.72, 0, .16], antebraco_e:[-.62]};
    else if (k === 'trabalhar'){ const u = (Math.sin(t * 7.5) + 1) / 2; o = {torax:[.3, -.08], cabeca:[.34], braco_d:[-1.15 - u * .55, 0, -.1], antebraco_d:[-1.25 + u * .95], braco_e:[-1.02, 0, .08], antebraco_e:[-.55], coxa_e:[-.22], canela_e:[.2]}; }
    else if (k === 'arrumar') o = {torax:[-.04, Math.sin(t * .9) * .15], cabeca:[-.22, Math.sin(t * .9) * .2], braco_e:[-2.15 + Math.sin(t * 2.3) * .35, 0, .1], antebraco_e:[-.45], braco_d:[-1.35 + Math.sin(t * 1.7) * .25, 0, -.1], antebraco_d:[-.75]};
    else if (k === 'lavar') o = {torax:[.38], cabeca:[.3], braco_d:[-.9, 0, .1 + Math.sin(t * 9) * .07], antebraco_d:[-.6], braco_e:[-.9, 0, -.1 - Math.sin(t * 9) * .07], antebraco_e:[-.6]};
    else if (k === 'conversar'){ const fala = Math.max(0, Math.sin(t * 1.3)); o = {torax:[.02, Math.sin(t * .7) * .12], cabeca:[Math.sin(t * 5.5) * .07 * fala, Math.sin(t * .6) * .25], braco_d:[-.15 - fala * (.7 + Math.sin(t * 4) * .2), 0, -.2], antebraco_d:[-.3 - fala * .8], braco_e:[.04, 0, .42], antebraco_e:[-1.35]}; }
    else if (k === 'radio') o = {torax:[.05], cabeca:[.08, -.15, .16], braco_e:[-.8, .25, .55], antebraco_e:[-2.2], braco_d:[-.3], antebraco_d:[-.5]};
    else if (k === 'planejar') o = {torax:[.34, Math.sin(t * .5) * .1], cabeca:[.32, Math.sin(t * .8) * .18], braco_d:[-.95 + Math.sin(t * 1.9) * .18, 0, .05 + Math.sin(t * 1.1) * .2], antebraco_d:[-.55], braco_e:[-.55, 0, .12], antebraco_e:[-.4]};
    else if (k === 'atender') o = {torax:[.16], cabeca:[-.02, Math.sin(t * .7) * .4], braco_d:[-.78, 0, -.16], antebraco_d:[-.8], braco_e:[-.78, 0, .16], antebraco_e:[-.8]};
    else if (k === 'vigiar') return em(parado, {cabeca:[-.03, Math.sin(t * .55) * .75], torax:[.02, Math.sin(t * .55) * .2]}, 1);
    return em(parado, o, 1);
  }
  /* o afazer pronto; à mesa, comendo de verdade, com o alimento na mão */
  function poseDaRotina(n, parado){
    const rot = poseDoAfazer(n, n.fazendo.arma ? parado : Animacao.parado('nenhum', {}), S.tempo);
    if (n.fazendo.tipo !== 'comer' || n.fazendo.deitado || typeof Consumo !== 'object') return {rot, jeito:'andando', pressa:9};
    return refeicaoDoNPC(n, rot, 'comer');
  }

  /* ---------------------------------------------------------------- com um corpo (corpos.js): fechar os olhos, arrastar, revistar, guardar */
  function poseComCorpo(n, acao, tempo){
    const t = n.acao?.t || 0, base = Animacao.parado('nenhum', {});
    if (acao === 'arrastar_corpo'){
      const R = n.acao.arrasta || {passos:0, pego:0}, a = Math.sin(R.passos * 5.4), ciclo = (tempo + n.semente) % 3.2, olha = ciclo > 2.1 ? Math.sin((ciclo - 2.1) / 1.1 * Math.PI) : 0;
      return {rot:em(base, {torax:[.64 - Math.abs(a) * .05, a * .07 + olha * .5], cabeca:[-.4, olha * 1.1], braco_d:[-.95, 0, .12], antebraco_d:[-.22], braco_e:[-.95, 0, -.12], antebraco_e:[-.22],
        coxa_d:[-.62 + a * .34, 0, -.12], canela_d:[.95 - a * .22], pe_d:[-.18], coxa_e:[-.62 - a * .34, 0, .12], canela_e:[.95 + a * .22], pe_e:[-.18]}, suave(R.pego || 0)), jeito:'andando', pressa:15, semArma:true};
    }
    /* ajoelhado num joelho só, que é o que encosta no chão */
    const joelho = {coxa_d:[-1.5, 0, -.12], canela_d:[1.55], pe_d:[-.05], coxa_e:[-.2, 0, .14], canela_e:[1.78], pe_e:[.35]};
    const desce = suave(Math.min(1, t / .55));
    if (acao === 'fechar_olhos'){
      /* a mão desce até o rosto dele, para um instante e volta; a cabeça fica baixa */
      const mao = suave(preso((t - .35) / .5, 0, 1)) * (1 - suave(preso((t - 1.25) / .45, 0, 1)));
      return {rot:em(base, {...joelho, torax:[.34 + mao * .42, -.1 * mao], cabeca:[.5 + mao * .08, Math.sin(t * 2.2) * .05], braco_d:[-.35 - mao * .78, 0, .06 + mao * .14], antebraco_d:[-.9 + mao * .62], mao_d:[mao * .25], braco_e:[-.42, 0, .16], antebraco_e:[-1.25]}, desce), jeito:'andando', pressa:8, apoio:'joelho', semArma:true};
    }
    if (acao === 'vasculhar'){
      /* apalpa o peito, o cinto, o bolso e a mochila; no fim de cada um, puxa a mão de volta com o que achou */
      const fase = Math.floor(t / 1.15) % 4, u = (t / 1.15) % 1, estica = u < .72 ? suave(Math.min(1, u / .28)) : 1 - suave((u - .72) / .28), apalpa = u > .25 && u < .72 ? Math.sin(t * 15) * .09 : 0;
      const ALVOS = [{torax:.72, giro:-.14, ombro:-1.28, abre:.3, cotovelo:-.45}, {torax:.66, giro:.16, ombro:-1.05, abre:-.12, cotovelo:-.35}, {torax:.78, giro:.3, ombro:-.92, abre:-.36, cotovelo:-.2}, {torax:.84, giro:-.28, ombro:-1.42, abre:.14, cotovelo:-.3}];
      const A = ALVOS[fase], esquerda = fase % 2 === 1;
      const ativo = [A.ombro * estica - .35 * (1 - estica) + apalpa, 0, (esquerda ? -1 : 1) * A.abre * estica], dobra = [A.cotovelo * estica - 1.75 * (1 - estica) - apalpa];
      const apoio = [-.72, 0, esquerda ? -.12 : .12], apoioDobra = [-.62];
      return {rot:em(base, {...joelho, torax:[.34 + (A.torax - .34) * estica, A.giro * estica], cabeca:[.36 + estica * .14, A.giro * .9 * estica], braco_d:esquerda ? apoio : ativo, antebraco_d:esquerda ? apoioDobra : dobra, braco_e:esquerda ? ativo : apoio, antebraco_e:esquerda ? dobra : apoioDobra}, desce), jeito:'andando', pressa:13, apoio:'joelho', semArma:true};
    }
    if (acao === 'guardar'){
      /* leva a mão às costas para guardar, olha em volta e vai levantando */
      const sobe = suave(preso((t - 1.1) / .7, 0, 1)), poe = suave(Math.min(1, t / .4)) * (1 - sobe), olha = Math.sin(t * 3.2) * .65;
      const de = em(base, {...joelho, torax:[.18, -.22 * poe], cabeca:[.06, olha], braco_d:[.28 * poe, 0, -.36 * poe], antebraco_d:[-1.55 * poe - .2], braco_e:[-.5, 0, .2], antebraco_e:[-.9]}, 1);
      return {rot:Animacao.misturar(de, em(base, {torax:[.12], cabeca:[0, olha]}, 1), sobe), jeito:'andando', pressa:9, apoio:sobe < .5 ? 'joelho' : null, semArma:true};
    }
    return null;
  }

  /* ---------------------------------------------------------------- a pose de cada um */
  /* o que cada um come e bebe (o mesmo NPC repete o gosto) */
  const COMIDAS = ['pao', 'fruta', 'carne', 'biscoito', 'lata', 'banana', 'sardinha', 'queijo'], BEBIDAS = ['agua', 'agua', 'refri', 'cafe', 'agua', 'suco'];
  /* o NPC comendo, bebendo ou se tratando: os mesmos movimentos seus (consumo.js), com uma pausa entre uma vez e outra.
     base = a pose em que ele está (de pé, sentado na roda); só tronco, cabeça e braços mudam */
  function refeicaoDoNPC(n, base, acao){
    const lista = acao === 'beber' ? BEBIDAS : COMIDAS, tipo = acao === 'curativo' ? 'bandagem' : lista[Math.floor((n.semente * 997) % lista.length)];
    const jeito = acao === 'curativo' ? 'curativo' : Consumo.jeitoDe(tipo, typeof Itens === 'object' && Itens ? Itens.CAT[tipo] : null) || (acao === 'beber' ? 'garrafa' : 'morder');
    const dura = Consumo.JEITOS[jeito].dura, ciclo = (S.tempo + n.semente * 11) % (dura + 1.4);
    const r = Consumo.pose(base, jeito, Math.min(ciclo, dura), Consumo.alturaDe(tipo));
    return {rot:r.rot, jeito:'andando', pressa:20, semArma:true, comida:{item:r.item && {...r.item, tipo}, colher:r.colher}};
  }
  function pose(n){
    const arma = n.arma, gesto = n.estado, t = n.tempo, tempo = S.tempo + n.semente * 9;
    const mods = f.meuModelo(arma, 'andando', false, dono(n)).mods;
    const parado = Animacao.parado(arma, mods), mexe = preso(n.vel / 1.3, 0, 1), corre = preso((n.vel - 2.4) / 1.6, 0, 1);
    let rot = mexe > .02 ? Animacao.misturar(parado, Animacao.passada(n.fase, corre, arma, mods), mexe) : {...parado}, jeito = 'andando', pressa = 14;
    const respira = Math.sin(tempo * 2.1);
    /* saindo da sua mira, mandando abaixar, te derrubando e socando (mira-npc.js): o gesto entra por cima do passo */
    const daMira = typeof MiraNPC === 'object' && MiraNPC ? MiraNPC.pose(n, {rot, parado, mexe, em, suave}) : null;
    if (daMira) return daMira;
    /* granada, armadilha, execução, fuga para chamar reforço e a cobertura (tatica-npc.js) */
    const daTatica = typeof TaticaNPC === 'object' ? TaticaNPC.pose(n, {rot, parado, mexe, em, suave}) : null;
    if (daTatica) return daTatica;
    if (n.fazendo && gesto === 'rotina') return poseDaRotina(n, parado);
    /* cego pela granada, ou sendo finalizado (atordoamento.js) */
    if ((gesto === 'cego' || gesto === 'execucao') && typeof Atordoamento === 'object' && Atordoamento){ const q = gesto === 'cego' ? Atordoamento.poseCego(n) : Atordoamento.poseDaVitima(n); if (q) return q; }
    /* folga, comemoração, luto, treino, formação: o gesto vem de faccoes-vida.js */
    /* na conversa (carisma.js) o corpo também mostra o humor: riso, raiva, dedo apontado */
    /* comendo, bebendo, se tratando ou armando (sobrevivencia.js) */
    const acao = gesto === 'folga' && mexe < .25 && (!n.acao?.onde || n.acao.chegou) ? n.acao?.pose || n.acao?.tipo : null;
    if (n.gesto && (gesto === 'folga' || gesto === 'manobra' || gesto === 'entregue' || gesto === 'cliente' && n.gesto.dono === 'conversa') && typeof FaccoesPoses === 'object'){
      const g = FaccoesPoses.pose(n, {rot, parado, mexe, tempo:S.tempo, em, suave, arma, mods});
      if (g){
        if (acao !== 'comer') return g;
        const c_ = refeicaoDoNPC(n, g.rot, 'comer');
        return {...g, rot:c_.rot, semArma:true, comida:c_.comida};
      }
    }
    if (acao === 'beber' || acao === 'comer' || acao === 'curativo') return refeicaoDoNPC(n, rot, acao);
    const doCorpo = acao && poseComCorpo(n, acao, tempo);
    if (doCorpo) return doCorpo;
    if (acao === 'armar' || acao === 'curativo') return {rot:em(rot, acao === 'armar'
      ? {torax:[.62, 0], cabeca:[.1, Math.sin(tempo * .8) * .15], coxa_d:[-1.35, 0, -.1], canela_d:[1.95], coxa_e:[-.72, 0, .1], canela_e:[1.82], braco_d:[-1.1 + Math.sin(tempo * 6) * .18, 0, .1], antebraco_d:[-.5], braco_e:[-1.1 - Math.sin(tempo * 6) * .18, 0, -.1], antebraco_e:[-.5]}
      : {torax:[.18, -.15], cabeca:[.42, .25], braco_e:[-.55, 0, .2], antebraco_e:[-1.35], braco_d:[-.85, 0, .35], antebraco_d:[-1.5 - Math.sin(tempo * 6) * .25]}, 1), jeito:'andando', pressa:9, semArma:true};
    const cuidado = NPCs.cauteloso(n) && !n.reacaoE && !['operando'].includes(gesto);
    if (cuidado && mexe > .02) rot = Animacao.misturar(rot, passoCauteloso(n, parado, tempo, arma, mods), preso(mexe * 1.8, 0, 1));
    if (cuidado && n.escutando && mexe < .5){ return {rot:escutando(Animacao.misturar(rot, parado, .5), tempo), jeito:'andando', pressa:9}; }
    if (gesto === 'operando'){
      const segurando = ControleDrone.pose(Animacao.parado('nenhum', {}), {tempo});
      n.controle = segurando.ctrl;
      return {rot:segurando.rot, jeito:'andando', pressa:12};
    }
    if (gesto === 'arremessando'){
      const u = preso(t / Math.max(.01, n.dura), 0, 1), golpe = u < .5 ? suave(u * 2) : suave((u - .5) * 2);
      rot = em(rot, {torax:[.12, -.18], cabeca:[-.08, -.12], braco_d:[-1.6 - golpe * .7, 0, -.48 + golpe * .55], antebraco_d:[-1.7 + golpe * 1.65], mao_d:[-.15, 0, .12], braco_e:[-.72, 0, .28], antebraco_e:[-1.15]}, 1);
      return {rot, jeito:'andando', pressa:28};
    }
    if (gesto === 'rotina') rot = em(rot, {cabeca:[0, Math.sin(tempo * .7) * .35]}, .8);
    if (gesto === 'curioso' && mexe < .2 || gesto === 'investigando' && mexe < .2) rot = em(rot, {cabeca:[-.08, Math.sin(tempo * 1.9) * .4], torax:[.08, Math.sin(tempo * 1.9) * .12]}, 1);
    if (gesto === 'procurando' && mexe < .2) rot = em(rot, {cabeca:[0, Math.sin(tempo * 3.1) * .75], torax:[.14, Math.sin(tempo * 3.1) * .2]}, .9);
    /* mão esquerda aberta para a frente: "parado aí" */
    if (gesto === 'desconfiado') rot = em(rot, {torax:[.04, -.2], braco_e:[-1.45, 0, .1], antebraco_e:[-.25], mao_e:[-1.1]}, suave(t / .3));
    if (gesto === 'susto') rot = em(rot, {torax:[-.34, 0], cabeca:[-.28, 0], braco_d:[-1.7, 0, -.85], antebraco_d:[-1.2], braco_e:[-1.7, 0, .85], antebraco_e:[-1.2], coxa_d:[.3], canela_d:[.5], coxa_e:[-.25], canela_e:[.55]}, suave(t / .14)), pressa = 28;
    /* aviso: com rádio, a mão no ouvido; sem rádio, o braço acena e a cabeça sobe para gritar */
    const falando = n.balao && (n.balao.meio === 'radio' || n.balao.texto.startsWith('📻')), gritando = n.balao && /!$/.test(n.balao.texto) && n.balao.texto === n.balao.texto.toUpperCase() && n.balao.texto.length > 3;
    if (gesto === 'avisando' || (falando || gritando) && !['combate', 'preparando', 'atacando', 'mirando'].includes(gesto)){
      rot = n.radio ? em(rot, {braco_e:[-.75, .25, .55], antebraco_e:[-2.25], cabeca:[.1, -.2, .14]}, 1)
        : em(rot, {torax:[-.14, 0], cabeca:[-.34, Math.sin(tempo * 8) * .12], braco_e:[-2.75, 0, .5 + Math.sin(tempo * 11) * .25], antebraco_e:[-.35]}, 1);
    }
    if (gesto === 'abrigado') rot = em(rot, {torax:[.5, 0], cabeca:[-.4, Math.sin(tempo * 2.7) * .5], coxa_d:[-1.35, 0, -.12], canela_d:[1.95], coxa_e:[-.75, 0, .12], canela_e:[1.85]}, suave(t / .35));
    if (gesto === 'combate' && mexe < .4 && arma !== 'pistola') rot = em(rot, {torax:[.14, -.18], coxa_e:[-.34], canela_e:[.3], coxa_d:[.22], canela_d:[.22]}, .8);
    if (gesto === 'mirando' || gesto === 'combate' && arma === 'pistola' && mexe < .3){
      const mira = Animacao.mirar(arma, 'mirando', mods);
      rot = Animacao.misturar(rot, {...rot, ...mira}, gesto === 'mirando' ? suave(t / .4) : .75); jeito = 'mirando';
    }
    if (gesto === 'preparando' || gesto === 'atacando' || gesto === 'recuperando'){
      /* o golpe é um só, dividido em três momentos: armar, bater e voltar */
      const u = gesto === 'preparando' ? preso(t / n.dura, 0, 1) * .34 : gesto === 'atacando' ? .34 + preso(t / n.dura, 0, 1) * .4 : .74 + preso(t / n.dura, 0, 1) * .26;
      rot = Terceira.aplicarGolpe(rot, arma === 'nenhum' ? 'soco_d' : arma === 'faca_combate' ? 'estocada' : 'golpe_d', u, arma === 'nenhum' ? null : Animacao.classeDaArma(arma));
      pressa = 32;
    }
    if (gesto === 'cambaleando'){ const k = 1 - suave(t / n.dura), vai = Math.sin(t * 11) * k; rot = em(rot, {torax:[-.42 * k, vai * .35, vai * .25], cabeca:[-.4 * k, vai * .3, -vai * .3], braco_e:[-.5 - vai * .6, 0, .25 + .7 * k]}, 1); pressa = 20; }
    if (gesto === 'pulando'){ const k = Math.sin(Math.PI * preso(t / n.dura, 0, 1)); rot = em(rot, {torax:[.25 + k * .6], coxa_d:[-1.3 * k], canela_d:[1.6 * k], coxa_e:[-.7 * k], canela_e:[1.7 * k]}, 1); }
    /* mancando: uma perna quase não dobra e o tronco pende para o lado dela */
    if (n.lento > 0 && mexe > .1) rot = em(rot, {torax:[.2, 0, .12 + Math.sin(n.fase) * .06], coxa_d:[-.12, 0, -.06], canela_d:[.5]}, .65);
    /* estranhando: cabeça inclinada, olhando de cima a baixo; cobrando: mão aberta esperando o brasão */
    if (gesto === 'estranhando') rot = em(rot, {cabeca:[.1 + Math.sin(tempo * 2.2) * .16, 0, .16], torax:[.08, -.1], braco_e:[-.5, 0, .25], antebraco_e:[-1.5]}, suave(t / .4));
    if (gesto === 'cobrando') rot = em(rot, {torax:[.06, -.15], cabeca:[.04, 0], braco_e:[-1.3, 0, .05], antebraco_e:[-.35], mao_e:[-.3]}, suave(t / .3));
    if (gesto === 'preso'){
      const puxa_ = Math.sin(tempo * 9);
      rot = em(rot, {torax:[.7 + puxa_ * .1, .2], cabeca:[-.15, Math.sin(tempo * 2.3) * .5], coxa_d:[-1.1 + puxa_ * .14, 0, -.1], canela_d:[1.5], coxa_e:[-.45, 0, .14], canela_e:[1.35], braco_e:[-1.0 - puxa_ * .2, 0, .05], antebraco_e:[-.5]}, suave(t / .25));
      pressa = 22;
    }
    if (gesto === 'derrubado') rot = em(rot, {torax:[-.05, Math.sin(tempo * 3) * .08], cabeca:[-.6, 0], braco_d:[-2.3, 0, -.35], antebraco_d:[-.6], braco_e:[-2.5, 0, .35], antebraco_e:[-.5], coxa_d:[.1, 0, -.12], canela_d:[.35], coxa_e:[-.1, 0, .12], canela_e:[.2]}, 1), pressa = 18;
    if (gesto === 'levantando'){ const d = Math.sin(preso(t / n.dura, 0, 1) * Math.PI); rot = em(rot, {torax:[.25 + d * .55], coxa_d:[-.3 - d * 1.2], canela_d:[.2 + d * 1.7], coxa_e:[-d * .4], canela_e:[.2 + d * 1.1]}, 1); }
    /* arrastando o ferido: agachado, braços para a frente segurando, passos curtos de costas */
    if (gesto === 'resgate' && n.resgate?.fase === 'arrastar'){
      const anda = (n.resgate.passos || 0) * 5.2, a = Math.sin(anda), pego = suave(n.resgate.pego || 0);
      rot = em(Animacao.parado('nenhum', {}), {torax:[.62, a * .07], cabeca:[-.42, 0], braco_d:[-.95, 0, .1], antebraco_d:[-.22], braco_e:[-.95, 0, -.1], antebraco_e:[-.22],
        coxa_d:[-.62 + a * .34, 0, -.12], canela_d:[.95 - a * .22], coxa_e:[-.62 - a * .34, 0, .12], canela_e:[.95 + a * .22]}, pego), pressa = 16;
    }
    if (gesto === 'resgate' && n.resgate?.fase === 'curar' && n.resgate.chegou) rot = em(rot, {torax:[.58, Math.sin(tempo * 1.7) * .08], cabeca:[-.05, Math.sin(tempo * .9) * .18], coxa_d:[-1.35, 0, -.1], canela_d:[1.95], coxa_e:[-.72, 0, .1], canela_e:[1.82],
      braco_d:[-1.02 + Math.sin(tempo * 7.5) * .24, 0, .1], antebraco_d:[-.62 - Math.sin(tempo * 7.5) * .16], braco_e:[-1.02 - Math.sin(tempo * 7.5) * .24, 0, -.1], antebraco_e:[-.62 + Math.sin(tempo * 7.5) * .16]}, 1), pressa = 12;
    if (gesto === 'socorrendo' && mexe < .2) rot = em(rot, {torax:[.55], cabeca:[-.1], coxa_d:[-1.3, 0, -.1], canela_d:[1.9], coxa_e:[-.7, 0, .1], canela_e:[1.8], braco_d:[-1.0 + Math.sin(tempo * 8) * .2, 0, .1], antebraco_d:[-.6], braco_e:[-1.0 - Math.sin(tempo * 8) * .2, 0, -.1], antebraco_e:[-.6]}, 1);
    if (!n.balao && mexe < .1) rot = em(rot, {cabeca:[respira * .012]}, .2);
    if (typeof MiraNPC === 'object' && MiraNPC) rot = MiraNPC.ofego(n, rot, {mexe, em});          /* sem fôlego, curvado e ofegando */
    if (gesto === 'ferido'){
      /* sentado no chão, caído para trás, a mão no ferimento; cada reação mexe a cabeça e o braço livre */
      const como = n.reacaoE || 'pede', ar = Math.sin(tempo * 2.6);
      const o = {torax:[-.28 + ar * .035, .12], cabeca:[.3, .18, .2], coxa_d:[-1.5, 0, -.16], canela_d:[.35], coxa_e:[-1.38, 0, .2], canela_e:[.95], braco_e:[-.55, 0, -.32], antebraco_e:[-1.65], braco_d:[.35, 0, -.35], antebraco_d:[-.3]};
      if (como === 'pede') Object.assign(o, {cabeca:[-.12 + ar * .08, .05, .08], braco_d:[-1.35 + ar * .12, 0, -.1], antebraco_d:[-.35]});
      if (como === 'fala') Object.assign(o, {cabeca:[-.08 + Math.sin(tempo * 6) * .07, Math.sin(tempo * 2) * .15, 0], braco_d:[-.95 + Math.sin(tempo * 3.5) * .2, 0, -.2], antebraco_d:[-.8]});
      if (como === 'medo') Object.assign(o, {torax:[-.55, .3], cabeca:[-.2, .5 + Math.sin(tempo * 14) * .06, 0], braco_d:[-2.1, 0, .25], antebraco_d:[-1.15], braco_e:[-1.9, 0, -.25], antebraco_e:[-1.25]});
      if (como === 'entrega') Object.assign(o, {torax:[-.05, 0], cabeca:[-.2, 0, 0], braco_d:[-1.5, 0, .05], antebraco_d:[-.12]});
      if (como === 'abandonado') Object.assign(o, {torax:[-.15, .1], cabeca:[.55, .3, .1], braco_d:[.2, 0, -.3], antebraco_d:[-.2]});
      rot = em(Animacao.parado('nenhum', {}), o, 1); pressa = 9;
    }
    if (gesto === 'cliente'){
      const como = n.reacaoE;
      if (como === 'chama') rot = em(rot, {cabeca:[-.12, 0], braco_e:[-2.65, 0, .35 + Math.sin(tempo * 9) * .35], antebraco_e:[-.45]}, 1);
      if (como === 'fala') rot = em(rot, {cabeca:[Math.sin(tempo * 5) * .07, Math.sin(tempo * 1.6) * .12], braco_e:[-.75 + Math.sin(tempo * 3.3) * .22, 0, .25], antebraco_e:[-1.05 + Math.sin(tempo * 4.1) * .25]}, 1);
      if (como === 'entrega') rot = em(rot, {torax:[.08, 0], braco_e:[-1.4, 0, .02], antebraco_e:[-.2]}, 1);
      if (como === 'medo') rot = em(rot, {torax:[-.2, 0], braco_d:[-1.7, 0, -.4], antebraco_d:[-1.3], braco_e:[-1.7, 0, .4], antebraco_e:[-1.3]}, 1);
      if (como === 'escondido') rot = em(rot, {torax:[.55, 0], cabeca:[-.35, Math.sin(tempo * 3) * .6], coxa_d:[-1.35, 0, -.12], canela_d:[1.95], coxa_e:[-.75, 0, .12], canela_e:[1.85]}, 1);
      pressa = 9;
    }
    return {rot, jeito, pressa};
  }

  /* levaram peças do corpo: ele é remontado só com o que sobrou. Sem blusa ou sem calça, fica de roupa de banho nessa parte */
  function vestirCorpo(n){
    const resta = n.vestia.filter(p => n.saque.includes(p));
    if (resta.length === (n.restava ?? n.vestia.length)) return;
    n.restava = resta.length;
    if (n.vestia.some(p => (p.slot === 'camisa' || p.slot === 'calca') && !resta.includes(p))) n.despido = true;       /* é isso que os dele estranham */
    const outro = {boneco:Pecas.corpoDespido(donoComum(n).boneco, Object.fromEntries(resta.map(p => [p.slot, p]))), modelos:{}};
    const arma = n.saque.some(i => i.tipo === 'arma') ? n.arma : 'nenhum';
    const novas = new Map(f.meuModelo(arma, 'andando', false, outro).pecas.map(p => [p.nome, p])), troca = p => novas.get(p.nome) || p;
    n.pecasDoCorpo = n.pecasDoCorpo.map(troca);
    n.partes = n.partes.map(x => ({...x, peca:troca(x.peca)}));
  }

  /* ---------------------------------------------------------------- tiro: o corpo solto, o tranco e o levantar */
  /* quem caiu fica solto (ragdoll): o derrubado pelo impacto, que vai levantar, e o caído, ferido */
  const solto = n => n.estado === 'caido' || n.estado === 'derrubado' && n.queda;
  const FORCA_DA_QUEDA = {perna:1.7, tronco:3.1, braco:2.5, cabeca:2.8};
  /* de onde veio e em que parte: o tiro do jogador traz tudo; o dos outros, só de onde e a região */
  function direcaoDoBaque(n){
    const b = n.baque;
    if (b?.dir) return b.dir;
    const de = b?.de || n.feridoDe || f.api.jog, dx = n.x - de.x, dz = n.z - de.z, k = Math.hypot(dx, dz) || 1;
    return [dx / k, .06, dz / k];
  }
  function parteDoBaque(n){
    const b = n.baque; if (b?.parte) return b.parte;
    const lado = (n.id + Math.round((b?.t || 0) * 10)) % 2 ? 'd' : 'e';
    return {perna:'coxa_' + lado, braco:'braco_' + lado, cabeca:'cabeca'}[b?.zona] || 'torax';
  }
  function pontosDaParte(parte){
    const l = parte.endsWith('_e') ? 'e' : 'd';
    if (parte === 'cabeca') return ['cabeca', 'alto'];
    if (/^coxa/.test(parte)) return ['anca_' + l, 'joelho_' + l];
    if (/^(canela|pe)/.test(parte)) return ['joelho_' + l, 'pe_' + l];
    if (/^braco/.test(parte)) return ['ombro_' + l, 'cotovelo_' + l];
    if (/^(antebraco|mao)/.test(parte)) return ['cotovelo_' + l, 'pulso_' + l];
    return parte === 'quadril' || parte === 'cintura' ? ['quadril'] : ['torax'];
  }
  /* o impacto no ponto atingido. Na perna, ela é varrida e o quadril desaba */
  function socar(n, forca){
    const dir = direcaoDoBaque(n), parte = parteDoBaque(n), perna = /^(coxa|canela|pe)/.test(parte);
    Ragdoll.empurrar(n.rag, pontosDaParte(parte), dir, forca * (perna ? 1.6 : 1));
    if (perna) Ragdoll.empurrar(n.rag, ['quadril'], [dir[0] * .3, -1, dir[2] * .3], 1.3);
    n.baqueVisto = n.baque;
  }
  function soltar(n, golpe){
    n.rag = Ragdoll.criar(n.partes.map(p => ({nome:p.peca.nome, t:p.t, q:p.q})), golpe, f.api.solidos());
    n.pecasDoCorpo = n.partes.map(p => p.peca); n.parado = 0; n.centro = null; n.pegou = null; n.ergueDe = null;
  }
  /* os ombros presos nas mãos de quem arrasta; as pernas vêm raspando no chão */
  function segurar(n, dt = .016){
    const q = n.puxado;
    if (!q){
      if (n.pegou){ const P_ = n.rag.P; n.larga = {t:0, d:P_.ombro_d.p.slice(), e:P_.ombro_e.p.slice()}; n.pegou = null; }
      if (n.larga){
        /* solto: os ombros descem devagar até o chão, em vez de despencar */
        const u = suave((n.larga.t += dt) / .62), chao_ = (n.y || 0) + .17, baixa = p => [p[0], p[1] > chao_ ? p[1] + (chao_ - p[1]) * u : p[1], p[2]];
        if (n.larga.t < .66) Ragdoll.prender(n.rag, {ombro_d:baixa(n.larga.d), ombro_e:baixa(n.larga.e)});
        else { Ragdoll.prender(n.rag, null); n.larga = null; }
      }
      return;
    }
    n.larga = null;
    const P = n.rag.P, lx = Math.cos(q.rumo), lz = -Math.sin(q.rumo);
    if (!n.pegou){
      n.pegou = {d:P.ombro_d.p.slice(), e:P.ombro_e.p.slice(), lado:(P.ombro_d.p[0] - P.ombro_e.p[0]) * lx + (P.ombro_d.p[2] - P.ombro_e.p[2]) * lz >= 0 ? 1 : -1};
      Ragdoll.paredes(n.rag, f.api.solidos().filter(k => Math.abs((k[0] + k[1]) / 2 - q.x) < (k[1] - k[0]) / 2 + 18 && Math.abs((k[4] + k[5]) / 2 - q.z) < (k[5] - k[4]) / 2 + 18));
    }
    const k = suave(q.k), alturaDosOmbros = .56 - .39 * suave(q.baixa || 0), meio = (de, s) => { const alvo = [q.x + lx * .19 * s, alturaDosOmbros, q.z + lz * .19 * s]; return de.map((v, i) => v + (alvo[i] - v) * k); };
    Ragdoll.prender(n.rag, {ombro_d:meio(n.pegou.d, n.pegou.lado), ombro_e:meio(n.pegou.e, -n.pegou.lado)});
  }
  function atualizarSolto(n, dt){
    if (Ragdoll.passo(n.rag, dt) || !n.centro){
      n.partes = Ragdoll.pecas(n.rag).map((p, i) => ({peca:n.pecasDoCorpo[i], t:p.t, q:p.q}));
      n.centro = Ragdoll.onde(n.rag, 'torax').slice(); n.x = n.centro[0]; n.z = n.centro[2];
      const c = Ragdoll.onde(n.rag, 'cabeca'), qd = Ragdoll.onde(n.rag, 'quadril'), k = Math.hypot(c[0] - qd[0], c[2] - qd[2]) || 1;
      n.cabeca = c.slice(); n.eixo = {x:(c[0] - qd[0]) / k, z:(c[2] - qd[2]) / k};
    }
  }
  /* vai ficar de pé: guarda a posição solta para passar dela até a pose sem pulo */
  function comecarALevantar(n){
    const qd = Ragdoll.onde(n.rag, 'quadril');
    n.ergueDe = n.partes.map(p => ({nome:p.peca.nome, t:p.t.slice(), q:p.q.slice()})); n.ergueT = 0;
    const piso = navegador() ? navegador().chao(qd[0], qd[2], qd[1] + .15) : 0;
    if (piso > .4 ? navegador().cabe(qd[0], qd[2], piso) : livre(qd[0], qd[2])){ n.x = qd[0]; n.z = qd[2]; n.y = n.yVisto = piso; }
    n.rag = null; n.pegou = null; n.centro = null; n.rot = null;
  }
  const entreGiros = (a, b, k) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, r = a.map((v, i) => v + (b[i] * s - v) * k), t_ = Math.hypot(...r) || 1; return r.map(v => v / t_); };
  /* o tranco de quem continua de pé: o corpo vai para o lado do tiro e a parte atingida é jogada para trás */
  const TRANCO = .45;
  function tranco(n, rot, dt){
    const b = n.baque, idade = b ? S.tempo - b.t : 9;
    if (idade < 0 || idade > TRANCO) return rot;
    const u = idade / TRANCO, k = u < .18 ? u / .18 : 1 - (u - .18) / .82, dir = direcaoDoBaque(n), parte = parteDoBaque(n);
    const frente = dir[0] * Math.sin(n.rumo) + dir[2] * Math.cos(n.rumo), lado = dir[0] * Math.cos(n.rumo) - dir[2] * Math.sin(n.rumo);
    const r = {...rot}, vira = (nome, x, y = 0) => { if (r[nome]) r[nome] = f.api.qm(r[nome], f.api.qm(f.api.qy(y * k), f.api.qx(x * k))); };
    vira('torax', frente * .55, lado * .45); vira('cabeca', frente * .4);
    const l = parte.endsWith('_e') ? 'e' : 'd';
    if (/^(braco|antebraco|mao)/.test(parte)) vira('braco_' + l, frente * 1.2, lado * .8);
    if (/^(coxa|canela|pe)/.test(parte)){ vira('coxa_' + l, frente * .75); vira('canela_' + l, .6); }
    /* um passo atrás com o impacto */
    const q = {x:n.x + dir[0] * 1.5 * k * dt, z:n.z + dir[2] * 1.5 * k * dt};
    if (livre(q.x, q.z)){ n.x = q.x; n.z = q.z; }
    return r;
  }

  const SEM_RESPIRO = ['derrubado', 'levantando', 'caido', 'ferido', 'cego', 'execucao', 'preso', 'resgate', 'socorrendo', 'pulando', 'surrando', 'saindo', 'desviando', 'lancando', 'armando', 'executando', 'operando', 'cambaleando', 'susto'];
  const respira_ = (n, p) => !SEM_RESPIRO.includes(n.estado) && !p.apoio && !p.deita && !n.fazendo && n.vel < .33;
  const cansacoDe = n => preso(Math.max((70 - (n.folego ?? 100)) / 70, ['combate', 'recuperando', 'procurando'].includes(n.estado) ? .32 : 0), 0, 1);
  /* um golpe corpo a corpo empurra o corpo de quem leva, que cede e volta */
  function baterNoCorpo(n, zona, dir, forca){
    if (!n.mola) return;
    const frente = dir[0] * Math.sin(n.rumo) + dir[2] * Math.cos(n.rumo), lado = dir[0] * Math.cos(n.rumo) - dir[2] * Math.sin(n.rumo);
    Inercia.pancada(n.mola, zona, frente, lado, forca);
  }
  function posar(n, dt){
    if (!NPCs.vivo(n)){
      if (!n.rag && n.partes){
        const longe = Math.atan2(n.x - f.api.jog.x, n.z - f.api.jog.z);
        soltar(n, n.impulso || {dir:[Math.sin(longe), .1, Math.cos(longe)], forca:2});
        if (n.baque) socar(n, 1.4);
      }
      if (n.rag){
        segurar(n, dt);                                      /* quem arrasta (você ou um deles) segura pelos ombros; senão, solta devagar */
        if (n.baque && n.baque !== n.baqueVisto) socar(n, 2.2);
        atualizarSolto(n, dt);
      }
      if (n.vestia && n.pecasDoCorpo) vestirCorpo(n);
      return;
    }
    if (solto(n) && (n.rag || n.partes)){
      if (!n.rag){
        if (n.cansou) soltar(n, {dir:[Math.sin(n.rumo) * .6, -.1, Math.cos(n.rumo) * .6], forca:1.1});       /* sem fôlego: desaba para a frente, sem tranco */
        else { soltar(n, {dir:direcaoDoBaque(n), forca:FORCA_DA_QUEDA[n.ferimento] || 3}); socar(n, 2); }
        n.ergueDura = n.cansou ? .7 : 1.05;
      } else if (n.baque && n.baque !== n.baqueVisto) socar(n, 2.4);         /* atirando em quem já está no chão, o corpo sente */
      segurar(n, dt); atualizarSolto(n, dt);
      return;
    }
    if (n.rag) comecarALevantar(n);
    const p = pose(n), md = f.meuModelo(['ferido', 'operando', 'cego', 'execucao'].includes(n.estado) || p.semArma || n.estado === 'resgate' && n.resgate?.fase !== 'ir' || n.estado === 'folga' && n.acao && n.acao.tipo !== 'pedir' && !(n.acao.onde && !n.acao.chegou) || n.fazendo && !n.fazendo.arma && n.estado === 'rotina' ? 'nenhum' : n.arma, p.jeito, false, dono(n));
    /* parado, ele respira e troca o peso de perna; ofega depois de correr ou brigar (inercia.js) */
    if (respira_(n, p)) p.rot = Inercia.respirar(p.rot, S.tempo + n.semente * 9, {cansado:cansacoDe(n), peso:preso(1 - n.vel * 3, 0, 1), pernas:n.vel < .12 && !n.agachado});
    if (!n.rot) n.mola = null;
    n.rot = Inercia.seguir(n.mola || (n.mola = Inercia.criar()), p.rot, dt, p.pressa);       /* cada junta acelera e freia, com peso */
    const g = Animacao.globais(tranco(n, n.rot, dt)), pes = Math.min(g.pe_d.pos[1], g.pe_e.pos[1]) + md.sola;
    /* no chão: sentado apoia o quadril, ajoelhado apoia o joelho */
    const apoioQuer = (n.estado === 'ferido' || p.apoio === 'quadril' ? g.quadril.pos[1] - .17 : p.apoio === 'joelho' ? g.canela_e.pos[1] - .09 : pes) - pes;
    /* trocar o apoio (pés, joelho, quadril) desliza, sem o corpo pular de altura */
    n.apoioS = n.apoioS === undefined ? apoioQuer : n.apoioS + (apoioQuer - n.apoioS) * (1 - Math.exp(-15 * dt));
    const chao = pes + n.apoioS;
    /* tropeçou: o corpo inteiro cai de bruços e depois volta a ficar de pé */
    const deitaQuer = n.ergueDe ? 0 : n.estado === 'derrubado' ? 1.42 * suave(n.tempo / .35) : n.estado === 'levantando' ? 1.42 * (1 - suave(n.tempo / n.dura)) : p.deita || 0;
    n.deitaS = n.ergueDe || n.deitaS === undefined ? deitaQuer : n.deitaS + (deitaQuer - n.deitaS) * (1 - Math.exp(-18 * dt));
    const deita = n.deitaS;
    const naCama = n.estado === 'rotina' && n.fazendo?.deitado ? n.fazendo.deita : null;
    const q0 = naCama ? f.api.qm(f.api.qy(n.rumo), f.api.qx(-1.53)) : deita ? f.api.qm(f.api.qy(n.rumo), f.api.qx(deita)) : f.api.qy(n.rumo);
    const leva = v => f.api.girar(q0, [v[0], v[1] - chao, v[2]]);
    let sobe = 0;
    if (Math.abs(deita) > .05){ let baixo = 9; for (const nome of ['quadril', 'torax', 'cabeca', 'mao_d', 'mao_e', 'pe_d', 'pe_e', 'canela_d', 'canela_e']) baixo = Math.min(baixo, leva(g[nome].pos)[1]); sobe = Math.max(0, .12 - baixo) * preso(Math.abs(deita) / 1.35, 0, 1); }
    /* o piso em que ele pisa, suavizado para o degrau não dar tranco */
    const piso = n.y || 0;
    n.yVisto = n.yVisto === undefined || Math.abs(n.yVisto - piso) > 1.2 ? piso : n.yVisto + (piso - n.yVisto) * (1 - Math.exp(-14 * dt));
    const base = [n.x, naCama ? naCama.y + .1 : n.yVisto + sobe + (n.alto || 0) + (p.pulo || 0), n.z];
    n.partes = md.pecas.map(x => ({peca:x, t:mais(base, leva(g[x.nome].pos)), q:f.api.qm(q0, g[x.nome].q)}));
    const c_ = p.comida;
    n.naMaoItem = c_?.item ? {tipo:c_.item.tipo, t:mais(base, leva(c_.item.base)), q:f.api.qm(q0, Consumo.deitar(c_.item.eixo)), s:c_.item.escala} : null;
    n.naMaoColher = c_?.colher ? {de:mais(base, leva(c_.colher.de)), ate:mais(base, leva(c_.colher.ate)), cheia:c_.colher.cheia} : null;
    n.centro = mais(base, leva(g.torax.pos)); n.cabeca = mais(base, leva(g.cabeca.pos));
    n.mao = mais(base, leva(g.mao_d.pos));
    if (n.ergueDe){
      n.ergueT += dt;
      const k = suave(preso(n.ergueT / (n.ergueDura || 1.05), 0, 1)), antes = new Map(n.ergueDe.map(a => [a.nome, a]));
      n.partes = n.partes.map(x => { const a = antes.get(x.peca.nome); return a ? {peca:x.peca, t:a.t.map((v, i) => v + (x.t[i] - v) * k), q:entreGiros(a.q, x.q, k)} : x; });
      if (k >= 1) n.ergueDe = null;
    }
  }

  /* ---------------------------------------------------------------- o mundo visto pelos NPCs */
  /* a primeira caixa no caminho, de A (altura ya) até B (altura yb). Devolve de 0 a 1 (1 = livre). Vidro inteiro não esconde ninguém */
  let vidros = new Map();
  function ateOnde(a, ya, b, yb){
    const dx = b.x - a.x, dz = b.z - a.z, dy = yb - ya; let menor = 1;
    /* o retângulo que a linha ocupa: caixa fora dele é descartada sem conta (o bairro tem milhares) */
    const ax = Math.min(a.x, b.x), bx = Math.max(a.x, b.x), az = Math.min(a.z, b.z), bz = Math.max(a.z, b.z);
    for (const k of Cena.CAIXAS){
      if (k.x0 > bx || k.x1 < ax || k.z0 > bz || k.z1 < az) continue;
      let t0 = 0, t1 = menor, fora = false;
      for (const [o, d, mn, mx] of [[a.x, dx, k.x0, k.x1], [a.z, dz, k.z0, k.z1], [ya, dy, k.y0, k.y1]]){
        if (Math.abs(d) < 1e-9){ if (o < mn || o > mx){ fora = true; break; } continue; }
        let u = (mn - o) / d, v = (mx - o) / d; if (u > v) [u, v] = [v, u];
        t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1){ fora = true; break; }
      }
      if (fora || t0 >= menor) continue;
      const vao = k.folha && vidros.get(k); if (vao && !vao.tabuas) continue;
      menor = t0;
    }
    return menor;
  }
  const livre = (x, z) => Math.abs(x) < Cena.MEIO - .8 && Math.abs(z) < Cena.MEIO - .8 && !Cena.CAIXAS.some(k => k.y0 < 1.2 && k.y1 > .45 && x > k.x0 - .36 && x < k.x1 + .36 && z > k.z0 - .36 && z < k.z1 + .36);
  /* dá para ir de a até b em linha reta sem o corpo (30 cm de raio) esbarrar em nada? */
  function passaReto(a, b){
    const dx = b.x - a.x, dz = b.z - a.z, folga = .28;
    const ax = Math.min(a.x, b.x) - folga, bx = Math.max(a.x, b.x) + folga, az = Math.min(a.z, b.z) - folga, bz = Math.max(a.z, b.z) + folga;
    for (const k of Cena.CAIXAS){
      /* as mesmas alturas do empurrão das paredes (estande.js): se as duas discordam, quem anda fica preso */
      if (k.y0 > (a.y || 0) + 1.4 || k.y1 <= (a.y || 0) + .31) continue;
      if (k.x0 > bx || k.x1 < ax || k.z0 > bz || k.z1 < az) continue;
      let t0 = 0, t1 = 1, fora = false;
      for (const [o, d, mn, mx] of [[a.x, dx, k.x0 - folga, k.x1 + folga], [a.z, dz, k.z0 - folga, k.z1 + folga]]){
        if (Math.abs(d) < 1e-9){ if (o < mn || o > mx){ fora = true; break; } continue; }
        let u = (mn - o) / d, v = (mx - o) / d; if (u > v) [u, v] = [v, u];
        t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1){ fora = true; break; }
      }
      if (!fora) return false;
    }
    return true;
  }
  let nav = null;
  const navegador = () => nav || (typeof NavNPC === 'object' && NavNPC ? nav = NavNPC.criar(Cena.CAIXAS) : null);
  /* porta sem tábuas é passagem: ele abre quando chega */
  const portasQueAbrem = () => new Map((Cena.abrigo()?.aberturas || []).filter(o => o.tipo === 'porta' && !o.tabuas && o.folha).map(o => [o.folha, o]));

  function mundoDosNPCs(ctx){
    const m = mundo(), abrigo = Cena.abrigo(), p = ctx.p;
    const w = {
      comCorpo:true,
      temBrasao:fac => typeof Eventos === 'object' && !!Eventos && Eventos.nivelDe(fac) >= 1,
      jogador:{disfarce:gancho.vida?.disfarce() || null, x:p.x, z:p.z, y:p.y || 0, rumo:p.rumo, correndo:!!ctx.correndo, andando:!!ctx.andando, agachado:!!ctx.agachado, deitado:!!ctx.deitado, morto:m.jog.morto, ativo:!m.fantasma && !(typeof DroneFPV === 'object' && DroneFPV?.ativo?.())},
      drone:() => typeof DroneFPV === 'object' && DroneFPV?.posicao?.() || null,
      zumbis:m.zumbis, noite:$('noite').checked, zumbiVivo:Combate.vivo,
      armadilhas:() => (Cena.armadilhas()?.itens || []).filter(i => Armadilhas.familia(i.tipo) !== 'isca' && i.estado === 'pronta'),
      iscas:() => m.iscas || [],
      /* a altura do piso de cada um entra na linha de visão (no 2º andar, os olhos estão lá em cima) */
      visao:(a, b, altura) => ateOnde(a, 1.5 + (a.alto || 0) + (a.drone ? 0 : a.y || 0), b, altura + (b.npc === true ? b.y || 0 : 0)) >= 1,
      /* o caminho em três dimensões: escada, sair de dentro das casas e rota nova quando trava (nav-npc.js) */
      rota:(n, meta, evitar) => navegador()?.achar(n, meta, {portas:portasQueAbrem(), evitar, agora:S.tempo}) || null,
      chao:(x, z, y) => navegador() ? navegador().chao(x, z, y) : 0,
      cabe:(x, z, y) => navegador() ? navegador().cabe(x, z, y) : true,
      guiar:(n, meta) => abrigo ? abrigo.guiar({t:n.t, x:n.x, z:n.z, rastejando:false, pessoa:true}, meta, m.tempo, 'npc' + n.id) : null,
      abrirPorta(o){
        if (o.tipo !== 'porta' || o.tabuas) return false;
        if (!o.aberta && !o.quebrada){ abrigo.usarPorta(o, []); f.api.tocar('material', [o.x, 1.1, o.z], 'taco_pregos'); }
        return true;
      },
      escondidoDoAlto, livre, passaReto, empurra:(n, r) => f.api.empurrar(n, r), barulho:(onde, raio) => Combate.barulho(m, onde, raio),
      golpearJogador(n){ m.eventos.length = 0; Combate.golpearJogador(m, n, ultimaPos); f.tratarEventos(m.eventos); },
      tiroNoJogador(n, dano){
        if (m.jog.morto) return;
        if (m.jog.esquiva > 0){ f.api.aviso('Você escapou do tiro', 1); return; }
        m.eventos.length = 0; Combate.ferir(m, dano, n, ultimaPos, 'golpe'); f.tratarEventos(m.eventos);
      },
      /* tatica-npc.js: a granada deles, a armadilha no meio da briga e a execução em você */
      lancarGranada:(n, alvo) => typeof Atordoamento === 'object' && Atordoamento ? Atordoamento.lancarDeNPC(n, alvo) : null,
      porArmadilha:(n, q) => typeof Sobrevivencia === 'object' && Sobrevivencia ? Sobrevivencia.porNaBriga(n, q) : false,
      voceEsquivou:() => m.jog.esquiva > 0,
      executarVoce(n, dano){
        if (m.jog.morto) return;
        m.eventos.length = 0; Combate.ferir(m, dano, n, ultimaPos, 'golpe'); f.tratarEventos(m.eventos);
        if (!m.jog.morto){ m.jog.levantando = Combate.G.levantar + .5; m.jog.atordoado = Math.max(m.jog.atordoado, 2); }
        f.api.aviso(m.jog.morto ? 'Executaram você enquanto não enxergava' : 'Quase te executaram! Levante e saia daí', 3);
      },
      tiroNoDrone(n, a){ DroneFPV?.receberTiro?.(n, a); },
      arremessarNoDrone(n, a, tipo){ DroneFPV?.arremessar?.(n, a, tipo); },
      golpearZumbi(n, z){ acertarZumbi(n, z, {arma:n.arma, dano:n.t.dano, forte:false, forca:.9}); },
      tiroNoZumbi(n, z){ acertarZumbi(n, z, {arma:n.arma, dano:30, tiro:true}); },
    };
    /* coberto: quem está do outro lado não vê. Inclinado ou erguido, aparece um pedaço (a cabeça sai para o lado) */
    const cob = gancho.cobertura?.paraOsNPCs();
    if (cob){
      const j = w.jogador, visaoNormal = w.visao;
      j.espiando = cob.espiando; j.coberto = cob.coberto;
      if (cob.coberto || cob.espiando){ j.x = cob.cabeca.x; j.z = cob.cabeca.z; }
      if (cob.baixa) j.agachado = true;
      w.visao = (a, b, altura) => (b === j || b.chave === 'eu') && gancho.cobertura.escondidoDe(a) ? false : visaoNormal(a, b, altura);
    }
    return w;
  }
  function acertarZumbi(n, z, golpe){
    const m = mundo(), cabeca = Math.random() < .22; m.eventos.length = 0;
    const r = Combate.acertar(m, z, cabeca ? 'cabeca' : 'torax', golpe); if (!r) return;
    const onde = z.partes?.find(p => p.peca.nome === (cabeca ? 'cabeca' : 'torax'))?.t || [z.x, 1.3, z.z];
    Efeitos.sangue(onde, [Math.sin(n.rumo), .2, Math.cos(n.rumo)], 1);
    f.api.tocar('carne', onde, {cabeca, arma:n.arma});
    if (r.matou) z.impulso = {dir:[Math.sin(n.rumo), .15, Math.cos(n.rumo)], forca:3};
    f.tratarEventos(m.eventos);
  }

  let ultimaProtecao = -99;
  /* o que acabou de acontecer entre eles */
  function contar(){
    for (const e of S.eventos.splice(0)){
      if (e.tipo === 'tiro'){
        const de = e.n.mao ? mais(e.n.mao, [Math.sin(e.n.rumo) * .35, .05, Math.cos(e.n.rumo) * .35]) : [e.n.x, 1.4, e.n.z];
        const alvoY = e.alvo.chave === 'eu' ? 1.3 + (e.alvo.y || 0) : 1.3;
        const ate = e.acertou ? [e.alvo.x, alvoY, e.alvo.z] : [e.alvo.x + (Math.random() - .5) * 1.4, alvoY + (Math.random() - .3) * .8, e.alvo.z + (Math.random() - .5) * 1.4];
        f.api.tocar('tiro', 'pistola', Primeira.ficha('pistola')); f.api.traco(de, ate);
      } else if (e.tipo === 'fala'){
        Vozes?.dizer(Estande.som(), e.texto, e.n, e.meio);
      } else if (e.tipo === 'caiu'){
        f.api.tocar('zumbi', [e.n.x, 1.2, e.n.z], 'dor', false);
        if (e.zona !== 'tombo') Efeitos.poca([e.n.x, 0, e.n.z]);
      } else if (e.tipo === 'curou'){
        gancho.lacos?.curou(e.n, e.ferido);                 /* quem foi socorrido fica devendo (lacos.js) */
      } else if (e.tipo === 'morreu'){
        f.api.tocar('zumbi', [e.n.x, 1.4, e.n.z], 'morte', false);
      } else if (e.tipo === 'apanhou'){
        const k = Math.hypot(e.n.x - e.de.x, e.n.z - e.de.z) || 1; baterNoCorpo(e.n, e.zona, [(e.n.x - e.de.x) / k, 0, (e.n.z - e.de.z) / k], .85);
      } else if (e.tipo === 'bloqueou') f.api.tocar('material', [e.n.x, 1.3, e.n.z], e.n.arma);
      else if (e.tipo === 'protegido'){
        f.api.tocar('material', [e.n.x, 1.3, e.n.z], 'taco_pregos');
        if (S.tempo - ultimaProtecao > 4 || S.tempo < ultimaProtecao){ ultimaProtecao = S.tempo; f.api.aviso('🛡 A proteção segurou parte do golpe' + (e.zona === 'perna' || e.zona === 'braco' ? '' : ': mire onde não há armadura'), 2); }
      }
      else if (e.tipo === 'chamando') f.api.aviso('📻 Estão chamando reforço! Derrube quem está no rádio antes de terminar', 3);
      else if (e.tipo === 'semRadio') f.api.aviso('Acharam o corpo, mas ninguém por perto tinha rádio', 2.6);
      else if (e.tipo === 'reforcoPedido') f.api.aviso('📻 ' + NPCs.nomeDaFaccao(e.fac) + ': reforço a caminho, chega em 2 minutos', 3.2);
      else if (e.tipo === 'reforco') chegarReforco(e.fac, e.onde, e.briga ? {rival:e.rival} : null);
      else if (e.tipo === 'reforcoDeBriga') f.api.aviso('📻 ' + NPCs.nomeDaFaccao(e.fac) + ' está perdendo e chamou reforço: chega em ' + e.seg + ' segundos', 3.2);
      else if (e.tipo === 'vaoTeExecutar') f.api.aviso('Alguém está vindo te executar! Saia de perto, esquive (Q) ou acerte', 2.2);
      else if (e.tipo === 'golpeFinal'){
        const onde = [e.n.x, 1.2 + (e.n.y || 0), e.n.z];
        if (e.arma === 'tiro') f.api.tocar('tiro', 'pistola', Primeira.ficha('pistola')); else f.api.tocar('carne', onde, {cabeca:true, arma:e.n.arma, forte:true});
        const alvo = e.alvo?.cabeca || (e.alvo ? [e.alvo.x, 1.1, e.alvo.z] : null);
        if (alvo) Efeitos.sangue(alvo, [Math.sin(e.n.rumo), .15, Math.cos(e.n.rumo)], 1.2, 'vivo', .5);
      }
      else if (e.tipo === 'droneNoAr'){ if (Math.hypot(e.n.x - f.api.jog.x, e.n.z - f.api.jog.z) < 45) f.api.aviso('🛸 ' + NPCs.nomeDaFaccao(e.n.fac) + ' subiu um drone. Derrube quem está no controle, ou se esconda', 3.2); }
      else if (e.tipo === 'droneViu') f.api.aviso('🛸 O drone te viu! Entre numa casa ou fique embaixo de uma árvore', 3);
      else if (e.tipo === 'droneFoi') f.api.aviso('🛸 O drone ficou sem bateria e foi embora', 2.6);
      else if (e.tipo === 'droneSemOperador') f.api.aviso('🛸 O drone perdeu o operador e saiu de cena', 2.6);
      else if (e.tipo === 'relacao'){
        f.api.aviso(NPCs.nomeDaFaccao(e.fac) + ' agora é hostil com você' + (e.motivo === 'agressao' ? ' (você agrediu)' : ''), 2.6);
        atualizarPainel();
      }
    }
  }

  /* ---------------------------------------------------------------- a patrulha de reforço e o drone */
  /* por onde ela entra: longe de você, de preferência fora da sua vista, a uma boa caminhada do corpo */
  function entrada(onde){
    const jog = f.api.jog; let melhor = null, nota = -1e9;
    for (const r of [30, 25, 20, 16, 12]) for (let a = 0; a < 6.28; a += .35){
      const q = {x:onde.x + Math.sin(a) * r, z:onde.z + Math.cos(a) * r}; if (!livre(q.x, q.z)) continue;
      const d = Math.hypot(q.x - jog.x, q.z - jog.z), escondido = ateOnde(jog, 1.6, q, 1.2) < 1;
      const v = Math.min(d, 30) + (escondido ? 14 : 0) + r * .4 - (d < 12 ? 60 : 0);
      if (v > nota){ nota = v; melhor = q; }
    }
    return melhor || lugar(onde.x + 12, onde.z + 12);
  }
  function chegarReforco(fac, onde, briga = null){
    const q = entrada(onde), quantos = Math.max(0, Math.min(3, 14 - S.lista.filter(NPCs.vivo).length));
    const pontos = []; for (let i = 0; i < quantos; i++) pontos.push(lugar(q.x + [0, -2, 2][i], q.z + [0, 1.5, 1.5][i]));
    if (!pontos.length) return;
    const patrulheiros = NPCs.patrulha(S, fac, pontos, onde, $('npcArmas')?.value || 'padrao', briga);
    for (const n of S.lista) if (!n.partes) posar(n, 1);
    const operador = patrulheiros.at(-1);
    const drone = NPCs.soltarDrone(S, fac, operador, onde, operador);
    f.api.aviso('📻 Chegou ' + (briga ? 'reforço' : 'uma patrulha de busca') + ': ' + NPCs.nomeDaFaccao(fac) + (drone ? ' (com drone)' : ''), 3.4);
  }
  /* telhado ou copa em cima: o drone não enxerga */
  function escondidoDoAlto(p){
    if (Cena.casaEm?.(p.x, p.z) || typeof FortesPlanta === 'object' && FortesPlanta.edificioEm(p.x, p.z)) return true;
    return (Cena.arvores?.() || []).some(a => a.estado === 'de pe' && Math.hypot(p.x - a.x, p.z - a.z) < 1.8 * (a.escala || 1));
  }
  function desenharDrones(){
    for (const d of S.drones){
      const api = f.api, q = api.qy(d.rumo), cor = FACCOES[d.fac]?.cores[2] || '#D9C27A';
      const em = (x, y, z) => { const v = api.girar(q, [x, y, z]); return [d.x + v[0], d.y + Math.sin(S.tempo * 3 + d.id) * .06 + v[1], d.z + v[2]]; };
      api.cubo(em(0, 0, 0), q, [.3, .11, .36], '#23262B', 0); api.cubo(em(0, .07, -.02), q, [.18, .04, .22], cor, 0);
      api.cubo(em(0, -.09, .11), q, [.09, .09, .09], '#101216', 0); api.cubo(em(0, -.09, .165), q, [.045, .045, .02], d.viu ? '#FF2A20' : '#3FBF74', 1);
      api.luz?.(em(0, -.12, .2), d.viu ? [1, .2, .14] : [.28, 1, .46], 1.2, .3);
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]){
        api.risco(em(sx * .12, 0, sz * .13), em(sx * .32, .02, sz * .33), .045, '#3A3D45', 0);
        api.cubo(em(sx * .32, .06, sz * .33), q, [.07, .07, .07], '#101216', 0);
        const gira = api.qy(S.tempo * 38 * sx * sz);
        api.cubo(em(sx * .32, .11, sz * .33), gira, [.34, .012, .045], '#9AA0A8', 0);
      }
      if (Math.sin(S.tempo * 7) > .3) api.cubo(em(0, .1, -.17), q, [.05, .03, .04], '#FF3A28', 1);
      /* o círculo no chão mostra onde a câmera dele está olhando */
      const raio = NPCs.N.drone.raio, tom_ = d.viu ? '#FF4A36' : '#FFD23A';
      for (let i = 0; i < 28; i += 2){
        const p = k => { const a = k / 28 * 6.2832; return [d.x + Math.sin(a) * raio, .07, d.z + Math.cos(a) * raio]; };
        api.risco(p(i), p(i + 1), .05, tom_, 1);
      }
    }
  }
  const desenharControle = n => ControleDrone.desenhar(f.api, controleMalha, n.partes, n.controle);
  /* o relógio do reforço e a bateria do drone, no alto da tela */
  let faixa = null, textoDaFaixa = '';
  const relogioDe = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  function faixaDoReforco(){
    const linhas = [
      ...S.reforcos.map(r => '📻 Reforço (' + NPCs.nomeDaFaccao(r.fac) + ') chega em ' + relogioDe(Math.max(0, r.quando - S.tempo))),
      ...S.drones.map(d => '🛸 Drone (' + NPCs.nomeDaFaccao(d.fac) + ')' + (d.viu ? ' TE VIU' : ' procurando') + ' · bateria ' + relogioDe(d.bateria)),
    ];
    if (!faixa){ faixa = document.createElement('div'); faixa.id = 'faixaDoReforco'; faixa.hidden = true; document.querySelector('.tela').append(faixa); }
    const texto = linhas.join('\n'); faixa.hidden = !texto;
    if (texto !== textoDaFaixa){ textoDaFaixa = texto; faixa.textContent = texto; }
  }

  /* um módulo novo com defeito não derruba o jogo: ele é desligado e o erro aparece na tela, para ser corrigido */
  function cadaExtra(nome, ...a){
    for (const x of gancho.extras){
      if (x.quebrado || !x[nome]) continue;
      try { x[nome](...a); } catch (erro){ x.quebrado = true; console.error(erro); mostrarErro(erro); }
    }
  }
  function mostrarErro(erro){
    let el = $('erroDeModulo');
    if (!el){ el = document.createElement('div'); el.id = 'erroDeModulo'; el.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:9999;background:#7a1f18;color:#fff;padding:8px 12px;font:700 12px/1.4 monospace;white-space:pre-wrap'; el.addEventListener('click', () => el.remove()); document.body.append(el); }
    el.textContent += (el.textContent ? '\n' : 'Uma parte nova do jogo falhou (clique para fechar). Mande este texto: ') + erro.message + ' @ ' + String(erro.stack || '').split('\n')[1]?.trim();
  }
  /* ---------------------------------------------------------------- ligação com a arena */
  const gancho = {
    /* antes do combate: o multiplayer não pode herdar as sombras dos NPCs */
    antes(m){ if (m.remotosDeNPC){ m.remotos = null; m.remotosDeNPC = false; } if (naSala() && S.lista.length){ S.lista.length = 0; S.recados.length = 0; S.drones.length = 0; S.reforcos.length = 0; } },
    /* os zumbis tratam cada NPC de pé como mais um sobrevivente */
    sombras(m){
      if (naSala()) return;
      const lista = S.lista.filter(n => NPCs.vivo(n) && n.estado !== 'ferido' && (n.estado !== 'cliente' || n.exposto));
      if (!lista.length) return;
      m.remotos = lista.map(n => ({id:n.sombra.remoto, p:{x:n.x, z:n.z, y:0, alto:false, rumo:n.rumo, defendendo:false, correndo:n.correndo, andando:n.andando}, jog:n.sombra}));
      m.remotosDeNPC = true;
    },
    ataqueDeZumbi(e){
      if (typeof e.quem !== 'string' || e.quem[0] !== 'n') return false;
      if (ultimaPos) NPCs.atacadoPorZumbi(S, e.quem, e.z, mundoDosNPCs({p:ultimaPos}));
      return true;
    },
    passo(dt, ctx){
      ultimaPos = ctx.p;
      gancho.eventos?.passo(dt);
      gancho.vida?.passo(dt);
      cadaExtra('passo', dt, ctx);
      if (!S.lista.length) return;
      vidros = new Map(Cena.abrigo()?.aberturas.filter(o => o.tipo === 'janela' && o.vidro > 0).map(o => [o.folha, o]) || []);
      NPCs.passo(S, dt, mundoDosNPCs(ctx)); contar();
    },
    posar(dt){ for (const n of S.lista) posar(n, dt); },
    /* o meu tiro chama a atenção de quem está longe */
    tiroOuvido(jog, quanto = 1){ if (S.lista.length && ultimaPos){ NPCs.ouvir(S, {x:jog.x, z:jog.z}, NPCs.N.ouveTiro * quanto, null); contar(); } },
    raio(o, d, melhor){
      for (const n of S.lista){
        if (!NPCs.vivo(n) || n.estado === 'ferido' || !n.partes) continue;     /* o ferido só se resolve pela conversa */
        for (const p of n.partes){
          const inv = [-p.q[0], -p.q[1], -p.q[2], p.q[3]], r = f.api.raioCaixa(f.api.girar(inv, tira(o, p.t)), f.api.girar(inv, d), p.peca.caixa);
          if (r && r.t < melhor.t) melhor = {t:r.t, tipo:'zumbi', zumbi:n, peca:p.peca.nome, n:f.api.girar(p.q, r.n)};
        }
      }
      return gancho.caca ? gancho.caca.raio(o, d, melhor) : melhor;
    },
    atingir(n, parte, golpe, ponto, dir){
      if (n.bicho) return gancho.caca.atingir(n, parte, golpe);
      const r = NPCs.acertar(S, n, parte, golpe, mundoDosNPCs({p:ultimaPos || {x:f.api.jog.x, z:f.api.jog.z, rumo:f.api.jog.rumo}}));
      if (r && golpe.tiro) n.baque = {...n.baque, dir:[dir[0], preso(dir[1], -.15, .25) + .06, dir[2]], parte, t:S.tempo};
      if (r && !golpe.tiro && !r.matou) baterNoCorpo(n, r.zona, dir, golpe.forte ? 1.55 : 1);
      if (r?.matou) n.impulso = {dir:[dir[0], Math.max(.12, dir[1] + .1), dir[2]], forca:golpe.tiro ? 3 : golpe.forte ? 4.4 : 3};
      contar();
      return r;
    },
    paraArmadilhas(){
      if (naSala() || !S.lista.length) return null;
      const w = () => mundoDosNPCs({p:ultimaPos || {x:f.api.jog.x, z:f.api.jog.z, rumo:f.api.jog.rumo}});
      return {
        /* disparam os inimigos de pé. Amigos conhecem os seus truques e quem está num evento não sai do lugar */
        disparam:() => S.lista.filter(n => NPCs.vivo(n) && n.estado !== 'ferido' && n.estado !== 'cliente' && n.estado !== 'caido' && n.estado !== 'pulando' && (n.traidor || (n.relacao || S.relacao[n.fac]) !== 'amiga')),
        todos:() => S.lista.filter(NPCs.vivo),
        pegou(n, i, A, forca){ const r = NPCs.armadilha(S, n, i, i.tipo, A, forca, w()); contar(); return r; },
      };
    },
    vivos:() => S.lista.filter(n => NPCs.vivo(n) && n.estado !== 'ferido' && n.estado !== 'cliente' && n.estado !== 'caido'),
    eventos:null,                                    /* eventos.js */
    vida:null,                                       /* inventario.js */
    cobertura:null,                                  /* cobertura.js */
    lenha:null,                                      /* lenha.js */
    caca:null,                                       /* caca.js */
    extras:[],                                       /* itens, mochila, lenha, progressão, comunidade: {passo, desenhar, zerar} */
    telas:[],                                        /* cada uma responde se está aberta */
    telaAberta:() => gancho.telas.some(t => t()),
    desenhar(){
      cadaExtra('desenhar');
      desenharDrones();
      if (!S.lista.length) return;
      for (const n of S.lista){
        if (!n.partes) continue;
        const tinta = n.pisca > 0 ? [1.7, .75, .7] : $('avisoVisual').checked && n.estado === 'preparando' && Math.sin(S.tempo * 22) > 0 ? [1.45, 1.2, .75] : [1, 1, 1];
        for (const p of n.partes) f.api.desenha(p.peca.malha, f.api.matriz(p.t, p.q), tinta);
        if (NPCs.vivo(n) && n.naMaoItem && typeof Itens === 'object' && Itens){ const it = n.naMaoItem; f.api.desenha(Itens.malhaDe({tipo:it.tipo}, true), f.api.matriz(it.t, it.q, [it.s, it.s, it.s])); }
        if (NPCs.vivo(n) && n.naMaoColher){ const k_ = n.naMaoColher; f.api.risco(k_.de, k_.ate, .014, '#B9BEC6', 0); f.api.cubo(k_.ate, null, [.03, .012, .03], k_.cheia ? '#A86A35' : '#C9CED6', 0); }
        if (n.estado === 'operando') desenharControle(n);
      }
      if ($('npcVisao')?.checked) desenharVisao();
      if ($('npcPensa')?.checked) desenharUltimoVisto();
    },
    zerar(){ S = Object.assign(NPCs.criar(), {relacao:S.relacao}); ultimaPos = null; gancho.eventos?.zerar(); gancho.vida?.zerar(); gancho.cobertura?.zerar(); if (typeof TaticaNPC === 'object') TaticaNPC.zerar(); cadaExtra('zerar'); },
  };

  /* ---------------------------------------------------------------- o raio de visão, desenhado no chão */
  const corDe = n => NPCs.emAlerta(n) ? '#FF4A36' : n.nivel >= NPCs.N.curioso || ['investigando', 'curioso', 'desconfiado'].includes(n.estado) ? '#FFD23A' : '#35E06C';
  const RAIOS = 28;
  function leque(n){
    const agora = performance.now();
    if (n.leque && agora - n.leque.quando < 90) return n.leque.pontos;
    const alcance = NPCs.alcanceDe(n, $('noite').checked), abertura = NPCs.aberturaDe(n), pontos = [];
    for (let i = 0; i <= RAIOS; i++){
      const a = n.rumo - abertura + 2 * abertura * i / RAIOS;
      const fim = {x:n.x + Math.sin(a) * alcance, z:n.z + Math.cos(a) * alcance};
      /* na altura do peito: é o que uma pessoa em pé esconde ou mostra */
      const t = ateOnde(n, 1.3, fim, 1.3);
      pontos.push([n.x + (fim.x - n.x) * t, .06, n.z + (fim.z - n.z) * t]);
    }
    n.leque = {quando:agora, pontos};
    return pontos;
  }
  function desenharVisao(){
    for (const n of S.lista){
      if (!NPCs.vivo(n) || n.estado === 'ferido' || n.estado === 'cliente') continue;
      const cor = corDe(n), p = leque(n), meio = [n.x, .06, n.z];
      /* só o contorno (até onde ele enxerga, cortado pelas paredes): com vários juntos, linhas por dentro viram uma teia */
      for (let i = 0; i < p.length - 1; i++) f.api.risco(p[i], p[i + 1], .045, cor, 1);
      f.api.risco(meio, p[0], .035, cor, 1); f.api.risco(meio, p[p.length - 1], .035, cor, 1);
      /* o arco de dentro: aparecer de repente aqui perto é o que assusta */
      const r = NPCs.N.susto.distancia;
      for (let i = 0; i < 14; i++){
        const ponto = k => { const a = n.rumo - NPCs.aberturaDe(n) + 2 * NPCs.aberturaDe(n) * k / 14, d = Math.min(r, Math.hypot(p[Math.round(k * RAIOS / 14)][0] - n.x, p[Math.round(k * RAIOS / 14)][2] - n.z)); return [n.x + Math.sin(a) * d, .07, n.z + Math.cos(a) * d]; };
        if (i % 2 === 0) f.api.risco(ponto(i), ponto(i + 1), .03, cor, 1);
      }
    }
  }
  /* o poste no último lugar onde cada um acha que o alvo está */
  function desenharUltimoVisto(){
    const feitos = [];
    for (const n of S.lista){
      if (!NPCs.vivo(n) || !n.ultimo || !NPCs.emAlerta(n)) continue;
      if (feitos.some(q => Math.hypot(q.x - n.ultimo.x, q.z - n.ultimo.z) < .6)) continue;
      /* em cima de você o cubo ficaria na altura dos olhos e taparia a tela em 1ª pessoa */
      if (Math.hypot(n.ultimo.x - f.api.jog.x, n.ultimo.z - f.api.jog.z) < 1.2) continue;
      feitos.push(n.ultimo);
      const {x, z} = n.ultimo, cor = FACCOES[n.fac]?.cores[2] || '#D9C27A';
      f.api.risco([x, .05, z], [x, 1.5, z], .05, '#FF4A36', 1);
      f.api.cubo([x, 1.62, z], null, [.2, .2, .2], cor, 1);
      for (const [dx, dz] of [[.3, 0], [0, .3]]) f.api.risco([x - dx, .05, z - dz], [x + dx, .05, z + dz], .06, '#FF4A36', 1);
    }
  }

  /* ---------------------------------------------------------------- os letreiros */
  const corDaFaccao = fac => FACCOES[fac]?.cores[2] || '#D9C27A';
  function letreiros(){
    const tela = document.querySelector('.tela'), pensa = $('npcPensa')?.checked, vivos = new Set();
    for (const n of S.lista){
      if (!NPCs.vivo(n)) continue;
      vivos.add(n.id);
      let el = rotulos.get(n.id);
      if (!el){ el = document.createElement('div'); el.className = 'npcRotulo'; el.innerHTML = '<em></em><b></b><i><span></span></i><small></small>'; tela.append(el); rotulos.set(n.id, el); }
      const ponto = n.cabeca && Estande.naTelaDoMundo([n.cabeca[0], n.cabeca[1] + .45, n.cabeca[2]]);
      const noChao = n.estado === 'caido';
      el.hidden = !ponto || ponto.longe > 34 || !pensa && !n.balao && !noChao;
      if (el.hidden) continue;
      el.style.left = ponto.x + 'px'; el.style.top = ponto.y + 'px';
      const [balao, nome, barra, texto] = el.children;
      const fala = n.balao?.texto || ''; if (balao.textContent !== fala) balao.textContent = fala; balao.hidden = !fala;
      nome.hidden = barra.hidden = !pensa; texto.hidden = !pensa && !noChao;
      if (!pensa){ if (noChao){ const t_ = estadoDoFerido(n); if (texto.textContent !== t_) texto.textContent = t_; } continue; }
      /* de longe, só o essencial: senão um letreiro tapa o outro */
      const longe = ponto.longe > 10; nome.hidden = longe;
      const cargo = n.operandoDroneId ? 'operador de drone' : n.titulo || (n.apurado ? 'reforço, ' : '') + NPCs.NOME_PAPEL[n.papel];
      const titulo = n.civil ? 'Sobrevivente sem lado' : (n.daComunidade ? '🚩 Sua comunidade' : NPCs.nomeDaFaccao(n.fac)) + ' · ' + cargo + (n.radio && !n.operandoDroneId ? ' 📻' : '');
      if (nome.textContent !== titulo){ nome.textContent = titulo; nome.style.color = corDaFaccao(n.fac); }
      const alerta = NPCs.emAlerta(n), nivel = alerta ? 1 : n.nivel;
      barra.firstChild.style.width = Math.round(preso(nivel, 0, 1) * 100) + '%'; barra.firstChild.style.background = corDe(n);
      const marca = (n.reforco ? '🛡' + n.forcaAplicada + ' ' : '') + (alerta ? '❗ ' : n.escutando ? '👂 ' : nivel >= NPCs.N.curioso ? '❓ ' : '');
      const fazendo = n.acao && typeof Sobrevivencia === 'object' && Sobrevivencia ? Sobrevivencia.texto(n) : typeof Rotinas === 'object' && Rotinas ? Rotinas.texto(n) : null;
      const diz = noChao ? estadoDoFerido(n) : longe ? n.operandoDroneId ? '🛸 operador de drone' : marca + (n.titulo || NPCs.NOME_PAPEL[n.papel]) + (n.radio ? ' 📻' : '') : marca + (fazendo || NPCs.TEXTOS[n.estado]) + ' · vida ' + Math.round(n.vida) + (n.arma === 'pistola' && !n.operandoDroneId ? ' · balas ' + n.municao : '') + (S.relacao[n.fac] !== 'hostil' ? ' · ' + S.relacao[n.fac] : '');
      if (texto.textContent !== diz) texto.textContent = diz;
    }
    for (const [id, el] of rotulos) if (!vivos.has(id)){ el.remove(); rotulos.delete(id); }
    /* os que ainda se sobrepõem sobem um acima do outro */
    const postos = [];
    for (const el of [...rotulos.values()].filter(e => !e.hidden).sort((a, b) => parseFloat(b.style.top) - parseFloat(a.style.top))){
      const w = el.offsetWidth, h = el.offsetHeight, x = parseFloat(el.style.left); let y = parseFloat(el.style.top);
      for (let k = 0; k < 6; k++){ const bate = postos.find(p => Math.abs(p.x - x) < (p.w + w) / 2 && y > p.y - p.h && y - h < p.y); if (!bate) break; y = bate.y - bate.h - 2; }
      el.style.top = y + 'px'; postos.push({x, y, w, h});
    }
  }
  const rotulos = new Map();
  const PARTE_FERIDA = {perna:'perna', tronco:'tronco', braco:'braço', cabeca:'desacordado'};
  const estadoDoFerido = n => n.tratando ? '✚ recebendo curativo ' + Math.min(99, Math.round(n.curado * 100)) + '%' : '🩸 caído (' + PARTE_FERIDA[n.ferimento] + ') · aguenta ' + Math.max(0, Math.ceil(n.sangra)) + ' s' + (n.puxado ? ' · sendo arrastado' : '');
  function laco(){ if (f){ letreiros(); faixaDoReforco(); } requestAnimationFrame(laco); }

  /* ---------------------------------------------------------------- o painel de teste */
  /* um lugar livre perto de um ponto */
  function lugar(x, z){
    for (let r = 0; r < 7; r += .5) for (let a = 0; a < 6.28; a += r ? .5 / r + .2 : 7){
      const q = {x:x + Math.sin(a) * r, z:z + Math.cos(a) * r};
      if (livre(q.x, q.z) && !S.lista.some(n => NPCs.vivo(n) && Math.hypot(n.x - q.x, n.z - q.z) < 1)) return q;
    }
    return {x, z};
  }
  const ANCORAS = [[0, 15], [-8, 13], [8, 13], [0, -15], [-14, 0], [14, 2]];
  function grupo(fac, quantos, ancora, olhandoPara){
    const jog = f.api.jog, o = $('npcArmas').value, radio = $('npcRadio').value, numero = ++S.grupo;
    const pontos = Cena.nomeDoMapa === 'bairro' ? Array.from({length:8}, (_, k) => [jog.x + Math.sin(k * .785) * 15, jog.z + Math.cos(k * .785) * 15]) : ANCORAS;
    const [ax, az] = ancora || pontos.reduce((melhor, a) => { const nota = p => (Math.hypot(p[0] - jog.x, p[1] - jog.z) > 11 ? 100 : 0) - Math.abs(Math.hypot(p[0] - jog.x, p[1] - jog.z) - 15) - (S.lista.some(n => NPCs.vivo(n) && Math.hypot(n.x - p[0], n.z - p[1]) < 4) ? 50 : 0); return nota(a) > nota(melhor) ? a : melhor; });
    const jaTem = S.lista.filter(n => NPCs.vivo(n) && n.fac === fac).length;
    for (let i = 0; i < quantos; i++){
      if (S.lista.filter(NPCs.vivo).length >= 12){ f.api.aviso('Já são 12 NPCs de pé: tire alguns', 1.6); break; }
      const q = lugar(ax + [0, -2.4, 2.4][i % 3], az + [0, 1.8, 1.8][i % 3]);
      /* soltos contra você, aparecem de costas: dá para testar chegar sem ser visto */
      const rumo = (olhandoPara ? Math.atan2(olhandoPara[0] - q.x, olhandoPara[1] - q.z) : Math.atan2(q.x - jog.x, q.z - jog.z)) + (Math.random() - .5) * .7;
      NPCs.novo(S, {fac, papel:NPCs.PAPEIS[quantos === 1 ? 1 : (jaTem + i) % 3], x:q.x, z:q.z, rumo, armas:o, radio, grupo:numero});
    }
    for (const n of S.lista) if (!n.partes) posar(n, 1);
    /* corpos antigos saem quando a lista fica grande */
    while (S.lista.length > 18){ const k = S.lista.findIndex(n => !NPCs.vivo(n)); if (k < 0) break; S.lista.splice(k, 1); }
  }
  function podeSoltar(){
    if (naSala()){ f.api.aviso('Os NPCs ainda não entram no multiplayer: saia da sala para testar', 2.4); return false; }
    Arena.liberarJogo(); return true;
  }
  const RELACAO_TEXTO = {amiga:'amiga', desconfiada:'desconfiada', hostil:'hostil'};
  function atualizarPainel(){
    const sel = $('npcFaccao'); if (!sel) return;
    $('npcRelacao').value = S.relacao[sel.value];
    $('npcResumo').textContent = 'Relação com você: ' + NPCs.IDS.map(id => NPCs.nomeDaFaccao(id) + ' (' + RELACAO_TEXTO[S.relacao[id]] + ')').join(' · ');
  }
  function montarPainel(){
    const sel = $('npcFaccao'); if (!sel) return;
    for (const id of NPCs.IDS) sel.add(new Option(NPCs.nomeDaFaccao(id), id));
    sel.value = 'viralatas';
    sel.addEventListener('change', () => { atualizarPainel(); sel.blur(); });
    $('npcRelacao').addEventListener('change', () => {
      S.relacao[sel.value] = $('npcRelacao').value;
      /* quem já estava de pé esquece o que sentia e reage à nova relação */
      for (const n of S.lista) if (NPCs.vivo(n) && n.fac === sel.value){ n.percep.delete('eu'); if (n.alvo === 'eu'){ n.alvo = null; n.ultimo = null; n.estado = 'voltando'; n.tempo = 0; } }
      atualizarPainel(); $('npcRelacao').blur();
    });
    const botao = (id, faz) => $(id).addEventListener('click', () => { if (podeSoltar()) faz(); $(id).blur(); });
    botao('npcSoltar', () => grupo(sel.value, 3));
    botao('npcSoltarUm', () => grupo(sel.value, 1));
    botao('npcRivais', () => { grupo('asfalto', 3, [-9, 13], [8, 13]); grupo('serra', 3, [8, 13], [-9, 13]); });
    /* corpo sem roupa à frente e um da facção, com rádio, andando na direção dele (de costas para você) */
    $('npcCorpo')?.addEventListener('click', () => {
      if (podeSoltar()){
        const jog = f.api.jog, fac = sel.value, ja = new Set(S.lista), F = [Math.sin(jog.rumo), Math.cos(jog.rumo)];
        const ponto = d => lugar(jog.x + F[0] * d, jog.z + F[1] * d), no = ponto(13), dele = ponto(7);
        const morto = NPCs.novo(S, {fac, papel:'olheiro', x:no.x, z:no.z, rumo:jog.rumo + 1.6, radio:'ninguem'});
        posar(morto, 1);
        morto.vida = 0; morto.estado = 'morto'; morto.sombra.morto = true;
        if (typeof Inventario === 'object' && Inventario){ Inventario.saqueDe(morto); morto.saque = morto.saque.filter(i => i.slot !== 'camisa' && i.slot !== 'calca'); }
        NPCs.novo(S, {fac, papel:'frente', x:dele.x, z:dele.z, rumo:Math.atan2(no.x - dele.x, no.z - dele.z), radio:'todos'});
        for (const n of S.lista) if (!ja.has(n) && !n.partes) posar(n, 1);
      }
      $('npcCorpo').blur();
    });
    $('npcReforco')?.addEventListener('click', () => {
      if (podeSoltar()){
        if (S.reforcos.length) for (const r of S.reforcos) r.quando = S.tempo;
        else {
          const jog = f.api.jog, fac = sel.value, onde = lugar(jog.x + Math.sin(jog.rumo) * 6, jog.z + Math.cos(jog.rumo) * 6);
          chegarReforco(fac, onde);
        }
      }
      $('npcReforco').blur();
    });
    $('npcTirar').addEventListener('click', () => { S = Object.assign(NPCs.criar(), {relacao:S.relacao}); ultimaPos = null; gancho.eventos?.zerar(); $('npcTirar').blur(); });
    for (const id of ['npcArmas', 'npcRadio']) $(id).addEventListener('change', () => $(id).blur());
    for (const id of ['npcVisao', 'npcPensa']){
      try { const v = localStorage.getItem('wo-' + id); if (v !== null) $(id).checked = v === '1'; } catch (e){}
      $(id).addEventListener('change', () => { try { localStorage.setItem('wo-' + id, $(id).checked ? '1' : '0'); } catch (e){} $(id).blur(); });
    }
    atualizarPainel();
  }

  /* no bairro: cada facção tem uma fatia do mapa, com uma dupla em patrulha, e um aviso quando você entra nela */
  if (Cena.nomeDoMapa === 'bairro'){
    let postas = false, territorio = null, espera = 0;
    gancho.extras.push({
      passo(dt){
        const jog = f.api.jog;
        if (!postas){
          postas = true;
          if (typeof Guerra === 'object' && Guerra?.ativa){
            for (const fac of MapaBairro.DONOS) if (S.relacao[fac] !== 'amiga') S.relacao[fac] = 'desconfiada';
            atualizarPainel();
          } else if ($('npcPatrulhas')?.checked !== false && typeof MapaBairro === 'object'){
            const saida = Cena.saida();
            for (const fac of MapaBairro.DONOS){
              if (S.relacao[fac] !== 'amiga') S.relacao[fac] = 'desconfiada';
              if (S.dono?.fac === fac) continue;                                  /* a sua comunidade patrulha pelas suas regras (fortes.js) */
              const onde = MapaBairro.pontosDeRua.filter(q => { const d = Math.hypot(q.x - saida.x, q.z - saida.z); return d > 26 && d < 80 && Cena.territorioEm(q.x, q.z) === fac && livre(q.x, q.z) && !(typeof FortesPlanta === 'object' && FortesPlanta.dentro(q.x, q.z, 2)); });
              if (onde.length){ const q = onde[Math.floor(Math.random() * onde.length)]; grupo(fac, 2, [q.x, q.z]); }
            }
            atualizarPainel();
          }
        }
        if ((espera -= dt) > 0) return;
        const agora = Cena.territorioEm(jog.x, jog.z);
        if (agora !== territorio){ territorio = agora; espera = 4; f.api.aviso(agora ? 'Território: ' + NPCs.nomeDaFaccao(agora) : 'Terreno sem dono', 2.4); }
      },
      zerar(){ postas = false; territorio = null; espera = 0; },
    });
  }
  const estilo = document.createElement('style');
  estilo.textContent = `.npcRotulo{position:absolute;transform:translate(-50%,-100%);pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:2px;color:#fff;text-shadow:0 1px 3px #000;font:700 11px Inter,system-ui,sans-serif;white-space:nowrap;z-index:2}
    #faixaDoReforco{position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:3;pointer-events:none;white-space:pre;text-align:center;background:rgba(122,31,24,.9);color:#fff;border-bottom:3px solid #ffb020;padding:6px 12px;font:800 12.5px/1.5 Inter,system-ui,sans-serif}
    #faixaDoReforco[hidden]{display:none}
    .npcRotulo[hidden]{display:none}
    .npcRotulo em{font-style:normal;background:#fff;color:#17171a;text-shadow:none;padding:3px 7px;font-size:12px;margin-bottom:2px}
    .npcRotulo i{display:block;width:74px;height:6px;background:rgba(0,0,0,.6);border:1px solid rgba(255,255,255,.55)}
    .npcRotulo i span{display:block;height:100%;width:0}
    .npcRotulo small{font-size:10.5px;background:rgba(15,15,18,.62);padding:1px 5px}`;
  document.head.append(estilo);

  f = Arena.ligarNPCs(gancho);
  ControleDrone.carregar(f.api, 'modelos/controle-drone-fino.vox?v=2912v', .005).then(malha => { controleMalha = malha; }).catch(erro => console.error(erro));
  montarPainel(); requestAnimationFrame(laco);
  const responderBrasao = (n, qual, texto) => { NPCs.responderBrasao(S, n, qual, mundoDosNPCs({p:ultimaPos || {x:f.api.jog.x, z:f.api.jog.z, rumo:f.api.jog.rumo}}), texto); contar(); };
  return {em, acertarZumbi, passaReto, responderBrasao, aparencia:n => donoComum(n).boneco, paraArmadilhas:() => gancho.paraArmadilhas(), estado:() => S, grupo, gancho, mundoDosNPCs, ateOnde, livre, atualizarPainel, ferramentas:() => f};
})();
