/* Andar esgueirado, inclinar para espiar e usar cobertura (no estilo dos jogos táticos).
   2 ou H: encostar na cobertura / sair · na cobertura, A e D deslizam, S sai · 1 e 3 (segurar): inclinar para os lados.
   Mirando numa cobertura baixa ele se levanta por cima dela; numa alta, na ponta, inclina para o lado.
   Quem está do outro lado não enxerga quem está coberto. Números provisórios. Carregado depois de inventario.js. */
const Cobertura = (() => {
  if (typeof NPCCena !== 'object' || !NPCCena) return null;
  const $ = id => document.getElementById(id);
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const puxa = (v, alvo, ritmo, dt) => v + (alvo - v) * (1 - Math.exp(-ritmo * dt));
  const lerp = (a, b, t) => a + (b - a) * t;
  const angulo = a => Math.atan2(Math.sin(a), Math.cos(a));
  const suave = x => { const t = preso(x, 0, 1); return t * t * (3 - 2 * t); };
  const N = {
    alcance:1.25, folga:.34,                      /* a que distância dá para encostar e quanto ele fica afastado da peça */
    alturaMinima:.75, alta:1.55,                  /* abaixo de .75 não esconde; a partir de 1,55 dá para ficar em pé atrás */
    desliza:1.25, inclinaCabeca:.55, ponta:.4, margem:.12,
    /* parede alta: quanto o corpo vira das costas na parede (0) para totalmente de lado (1), parado e andando; e quanto o desenho chega mais perto */
    deLadoParado:.5, deLadoAndando:.82, encostaDesenho:.1,
  };
  let atual = null, inclina = 0, abaixa = 0, exposto = 0, fase = 0, mexendo = 0, tempo = 0, ultimoMiraPonta = 0, pAlta = 0, encosta = null, velDesl = 0, giroCorpo = 0;
  /* parede alta: ladoCorpo = para qual ponta vai o ombro (+1 ou -1 no eixo da parede); corpoRumo = para onde o corpo desenhado fica virado */
  let ladoCorpo = 1, corpoRumo = 0, olhar = 0, acao = 0, face = {nx:0, nz:0};
  const rumoNoEixo = (c, s) => c.eixo === 'x' ? s * Math.PI / 2 : (s > 0 ? 0 : Math.PI);
  const teclas = new Set(), toque = {esq:false, dir:false};
  const f = () => NPCCena.ferramentas();
  const eu = () => f().api.jog;
  const esquerda = rumo => ({x:Math.cos(rumo), z:-Math.sin(rumo)});

  /* ---------------------------------------------------------------- achar um lugar para se cobrir */
  const ocupado = (x, z) => Cena.CAIXAS.some(k => k.y0 < 1.0 && k.y1 > .45 && x > k.x0 - .24 && x < k.x1 + .24 && z > k.z0 - .24 && z < k.z1 + .24);
  function procurar(){
    const j = eu(), chao = Cena.estado()?.y || 0; if (chao > .3 || NPCCena.gancho.lenha?.carregando()) return null;
    let melhor = null, nota = 9;
    for (const k of Cena.CAIXAS){
      if (!serveDeCobertura(k)) continue;
      for (const c of facesDe(k)){
        if (c.ate - c.de < .45) continue;
        const frente = c.nx ? (c.plano - j.x) * c.nx : (c.plano - j.z) * c.nz;      /* quanto falta até a face, do lado de fora */
        const ao = c.eixo === 'x' ? j.x : j.z;
        if (frente < -.05 || frente > N.alcance || ao < c.de - .5 || ao > c.ate + .5) continue;
        const rumo = Math.atan2(c.nx, c.nz), vira = Math.abs(Math.atan2(Math.sin(rumo - j.rumo), Math.cos(rumo - j.rumo)));
        const v = frente + vira * .35; if (v >= nota) continue;
        const pos = posicao(c, preso(ao, c.de + .18, c.ate - .18));
        if (ocupado(pos.x, pos.z)) continue;
        nota = v; melhor = {...c, caixa:k, alta:k.y1 >= N.alta, topo:k.y1, rumo, ao:preso(ao, c.de + .18, c.ate - .18)};
      }
    }
    return melhor;
  }
  /* peças à mostra e também as paredes das casas e prédios (que a cena desenha à parte) */
  const serveDeCobertura = k => !(k.y0 > .35 || k.y1 < N.alturaMinima) && (!k.invisivel || /parede|muro|torre|capela|balcão|carro|barricada|pilha/.test(k.motivo || ''));
  const facesDe = k => [
    {nx:1, nz:0, plano:k.x0, eixo:'z', de:k.z0, ate:k.z1}, {nx:-1, nz:0, plano:k.x1, eixo:'z', de:k.z0, ate:k.z1},
    {nx:0, nz:1, plano:k.z0, eixo:'x', de:k.x0, ate:k.x1}, {nx:0, nz:-1, plano:k.z1, eixo:'x', de:k.x0, ate:k.x1}];

  /* ---------------------------------------------------------------- virar a quina sem desgrudar
     chegando na ponta e continuando a empurrar para o mesmo lado: a parede segue em outra peça, a quina vira (para
     fora ou para dentro), ou se contorna a ponta de um muro fino */
  let empurrando = 0;
  function proximaFace(sentido){
    const aqui = posicao(atual, atual.ao), fim = sentido > 0 ? atual.ate : atual.de;
    let melhor = null, nota = 1e9;
    for (const k of Cena.CAIXAS){
      if (!serveDeCobertura(k) || Math.abs((k.x0 + k.x1) / 2 - aqui.x) > (k.x1 - k.x0) / 2 + 1.6 || Math.abs((k.z0 + k.z1) / 2 - aqui.z) > (k.z1 - k.z0) / 2 + 1.6) continue;
      for (const c of facesDe(k)){
        if (k === atual.caixa && c.nx === atual.nx && c.nz === atual.nz || c.ate - c.de < .4) continue;
        const margem = Math.min(.18, (c.ate - c.de) / 2 - .02), ao = preso(c.eixo === 'x' ? aqui.x : aqui.z, c.de + margem, c.ate - margem), p = posicao(c, ao);
        const d = Math.hypot(p.x - aqui.x, p.z - aqui.z), paraAFrente = ((atual.eixo === 'x' ? p.x : p.z) - atual.ao) * sentido, mesma = c.nx === atual.nx && c.nz === atual.nz;
        if (d > 1.2 || d < .02 || mesma && paraAFrente < .08 || !mesma && ((atual.eixo === 'x' ? p.x : p.z) - fim) * sentido < -.5 || ocupado(p.x, p.z)) continue;
        const v = d - (mesma ? .3 : 0);
        if (v < nota){ nota = v; melhor = {...c, caixa:k, alta:k.y1 >= N.alta, topo:k.y1, rumo:Math.atan2(c.nx, c.nz), ao, p, fim, sentido}; }
      }
    }
    return melhor;
  }
  function virar(novo){
    const de = posicao(atual, atual.ao), para = novo.p, mesma = novo.nx === atual.nx && novo.nz === atual.nz;
    /* o caminho passa por fora da quina, para o corpo não cortar a parede */
    let meio = null;
    if (!mesma){
      if (novo.nx !== 0 && atual.nz !== 0) meio = {x:para.x, z:de.z};
      else if (novo.nz !== 0 && atual.nx !== 0) meio = {x:de.x, z:para.z};
      else { const alem = novo.fim + novo.sentido * N.folga; meio = atual.eixo === 'x' ? {x:alem, z:(de.z + para.z) / 2} : {x:(de.x + para.x) / 2, z:alem}; }
    }
    const j = eu();
    atual = {...novo};
    encosta = {de, meio, rumoDe:j.rumo, t:0, dura:mesma ? .22 : .55};
    face = {nx:novo.nx, nz:novo.nz}; velDesl = 0; empurrando = 0;
    /* o ombro continua indo para o mesmo lado em que ele andava */
    const l = esquerda(atual.rumo), ladoNovo = Math.sign(atual.eixo === 'x' ? l.x : l.z) || 1;
    ladoCorpo = ladoNovo * (novo.teclaLado || 1);
  }
  function posicao(c, ao){ return c.nx ? {x:c.plano - c.nx * N.folga, z:ao} : {x:ao, z:c.plano - c.nz * N.folga}; }
  function colocar(){
    const p = posicao(atual, atual.ao), j = eu(), e = Cena.estado();
    let x = p.x, z = p.z;
    /* ao encostar, ele vai da posição em que estava até a parede e gira para ela, em poucos décimos de segundo */
    if (encosta){
      const k = suave(encosta.t / encosta.dura), M = encosta.meio;
      x = M ? lerp(lerp(encosta.de.x, M.x, k), lerp(M.x, p.x, k), k) : lerp(encosta.de.x, p.x, k); z = M ? lerp(lerp(encosta.de.z, M.z, k), lerp(M.z, p.z, k), k) : lerp(encosta.de.z, p.z, k);
      if (M) fase += .11;                                            /* os passos acompanham a volta */
      j.rumo = angulo(encosta.rumoDe + angulo(atual.rumo - encosta.rumoDe) * k);
      if (e) e.rumo = e.loco.rumo = j.rumo;
    }
    j.x = x; j.z = z; if (e){ e.x = x; e.z = z; }
  }
  function entrar(){
    const c = procurar(); if (!c){ f().api.aviso('Não há cobertura perto: chegue junto de uma caixa, mureta ou parede', 1.8); return false; }
    atual = c; const j = eu(); encosta = {de:{x:j.x, z:j.z}, rumoDe:j.rumo, t:0, dura:.3}; colocar();
    ladoCorpo = c.ate - c.ao < c.ao - c.de ? 1 : -1;                /* o ombro vai para a ponta mais perto */
    corpoRumo = c.rumo; olhar = 0; face = {nx:c.nx, nz:c.nz};
    const e = Cena.estado(); if (e){ e.rumo = e.loco.rumo = c.rumo; e.loco.vel = 0; }
    f().api.aviso(c.alta ? 'Cobertura alta · A e D deslizam · na ponta, mire para espiar' : 'Cobertura · A e D deslizam · mire para se levantar · S sai', 2.6);
    return true;
  }
  function sair(){ atual = null; }
  const alternar = () => atual ? (sair(), true) : entrar();

  /* quantos metros faltam para a ponta de cada lado */
  function pontas(){
    if (!atual) return {esq:9, dir:9};
    const l = esquerda(atual.rumo), sentido = atual.eixo === 'x' ? l.x : l.z;
    const paraMais = atual.ate - atual.ao, paraMenos = atual.ao - atual.de;
    return sentido > 0 ? {esq:paraMais, dir:paraMenos} : {esq:paraMenos, dir:paraMais};
  }

  /* ---------------------------------------------------------------- a cada quadro, antes do movimento normal */
  /* devolve true quando é a cobertura que manda no movimento */
  function mover(dt, c, est){
    tempo += dt;
    const m = f().mundo(), j = eu(), e = Cena.estado(), t = f().api.teclas();
    const livre = !m.jog.agarrado && !m.jog.morto && !(m.jog.levantando > 0) && e?.modo === 'chao';
    if (atual && (!livre || t.has('s') || t.has(' ') || t.has('q') || t.has('w') && t.has('shift'))) sair();
    /* inclinar: pelas teclas, pelos botões de toque, ou sozinho na ponta de uma cobertura alta quando mira */
    let quer = (teclas.has('1') || toque.esq ? 1 : 0) - (teclas.has('3') || toque.dir ? 1 : 0);
    const mirando = !!c.mirar || !!c.atirar || !!est?.golpe;
    acao = puxa(acao, atual && (mirando || est?.segurando) ? 1 : 0, 14, dt);
    if (atual && atual.alta && mirando && !quer){ const p = pontas(); if (p.esq < N.ponta && p.esq <= p.dir) quer = 1; else if (p.dir < N.ponta) quer = -1; }
    if (!livre) quer = 0;
    inclina = puxa(inclina, quer, 11, dt); if (Math.abs(inclina) < .01) inclina = 0;
    /* mirando por cima de uma cobertura baixa, ele se ergue: fica à mostra */
    exposto = puxa(exposto, atual && !atual.alta && mirando ? 1 : 0, 12, dt);
    abaixa = puxa(abaixa, atual && !atual.alta ? 1 - exposto : 0, 12, dt);
    pAlta = puxa(pAlta, atual && atual.alta ? 1 : 0, 9, dt);
    if (encosta){ encosta.t += dt; if (encosta.t >= encosta.dura) encosta = null; }
    if (!atual){ giroCorpo = puxa(giroCorpo, 0, 8, dt); return false; }
    /* olhando para os lados à vontade, mas o corpo fica voltado para a cobertura quando não mira */
    const lado = (t.has('a') ? 1 : 0) - (t.has('d') ? 1 : 0);
    /* na ponta, continuando a empurrar para o mesmo lado, ele passa para a próxima parede */
    if (lado && !encosta && !mirando){
      const l_ = esquerda(atual.rumo), sentido = lado * (Math.sign(atual.eixo === 'x' ? l_.x : l_.z) || 1), margem_ = Math.min(.18, (atual.ate - atual.de) / 2 - .02);
      const naPonta = sentido > 0 ? atual.ao >= atual.ate - margem_ - .03 : atual.ao <= atual.de + margem_ + .03;
      empurrando = naPonta ? empurrando + dt : 0;
      if (empurrando > .2){ const prox = proximaFace(sentido); if (prox){ prox.teclaLado = lado; virar(prox); } else empurrando = -.6; }
    } else if (!lado) empurrando = 0;
    mexendo = puxa(mexendo, lado ? 1 : 0, 10, dt);
    /* o deslizar ganha velocidade e perde velocidade aos poucos, e os passos acompanham a velocidade */
    const alvoVel = lado ? (() => { const l = esquerda(atual.rumo), s = Math.sign(atual.eixo === 'x' ? l.x : l.z) || 1; return lado * s * N.desliza; })() : 0;
    velDesl = puxa(velDesl, alvoVel, lado ? 7 : 12, dt);
    if (Math.abs(velDesl) > .01){
      const novo = preso(atual.ao + velDesl * dt, atual.de + .18, atual.ate - .18), p = posicao(atual, novo);
      if (!ocupado(p.x, p.z)){ fase += Math.abs(velDesl) * dt * 6.4; atual.ao = novo; } else velDesl = 0;
    }
    /* cobertura baixa: deslizando, o corpo vira para o lado em que anda; parado, volta a encarar a peça */
    giroCorpo = puxa(giroCorpo, !atual.alta && Math.abs(velDesl) > .05 ? angulo(rumoNoEixo(atual, Math.sign(velDesl)) - atual.rumo) : 0, 7, dt);
    if (atual.alta){
      /* parede alta: de costas para a parede, com o ombro para o lado em que anda ou em que espia. Nunca de frente para ela */
      if (quer){ const l = esquerda(atual.rumo); ladoCorpo = (Math.sign(atual.eixo === 'x' ? l.x : l.z) || 1) * Math.sign(quer); }
      else if (Math.abs(velDesl) > .05) ladoCorpo = Math.sign(velDesl);
      const costas = atual.rumo + Math.PI, borda = rumoNoEixo(atual, ladoCorpo);
      const quanto = lerp(N.deLadoParado, N.deLadoAndando, preso(Math.abs(velDesl) / N.desliza, 0, 1));
      corpoRumo = angulo(corpoRumo + angulo(costas + angulo(borda - costas) * quanto - corpoRumo) * (1 - Math.exp(-10 * dt)));
      olhar = puxa(olhar, preso(angulo(borda - corpoRumo), -1.15, 1.15), 10, dt);   /* a cabeça vira para a borda */
    }
    colocar();
    if (e){ e.loco.vel = 0; e.agacha = puxa(e.agacha || 0, 0, 14, dt); e.y = e.piso = e.y || 0; }
    j.y = (e?.y || 0) - .55 * suave(abaixa);                     /* os olhos descem junto, na 1ª pessoa */
    c.andando = 0; c.correr = false;
    return true;
  }

  /* ---------------------------------------------------------------- a animação */
  const eixo = (n, t) => { const r = [0, 0, 0, Math.cos(t / 2)]; r[n] = Math.sin(t / 2); return r; };
  const mul = (p, o) => [p[3]*o[0] + p[0]*o[3] + p[1]*o[2] - p[2]*o[1], p[3]*o[1] - p[0]*o[2] + p[1]*o[3] + p[2]*o[0],
                         p[3]*o[2] + p[0]*o[1] - p[1]*o[0] + p[2]*o[3], p[3]*o[3] - p[0]*o[0] - p[1]*o[1] - p[2]*o[2]];
  const giro = g => mul(eixo(1, g[1] || 0), mul(eixo(0, g[0] || 0), eixo(2, g[2] || 0)));
  const apl = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
  const em = (rot, parcial, peso) => peso <= .001 ? rot : Animacao.misturar(rot, {...rot, ...Object.fromEntries(Object.entries(parcial).map(([n, g]) => [n, giro(g)]))}, Math.min(1, peso));
  function pesPlantados(r){ for (const l of ['d', 'e']){ const q = mul(mul(r.quadril || [0, 0, 0, 1], r['coxa_' + l] || [0, 0, 0, 1]), r['canela_' + l] || [0, 0, 0, 1]); r['pe_' + l] = [-q[0], -q[1], -q[2], q[3]]; } return r; }
  /* quanto ele está esgueirando: abaixado fora da cobertura */
  const esgueirando = () => atual ? 0 : suave(Cena.estado()?.agacha || 0);
  /* quanto vale a pose de parede alta agora (some enquanto ele golpeia ou mira) */
  const naParede = () => suave(pAlta) * (1 - suave(acao));
  /* para onde o corpo desenhado fica virado: base é o rumo que o jogo usaria sem a cobertura */
  const rumoDoCorpo = base => { const p = naParede(); return base + (p > .001 ? angulo(corpoRumo - base) * p : 0) + giroCorpo; };
  /* só o desenho chega um pouco mais perto da parede, para as costas encostarem */
  const ajusteDoCorpo = () => { const k = N.encostaDesenho * naParede(); return {x:face.nx * k, z:face.nz * k}; };

  /* as mãos junto do peito, calculadas pela mesma conta de braço das outras poses (+X = esquerda dele; medidas em blocos) */
  function bracosNaParede(base, id){
    const classe = Animacao.classeDaArma(id);
    if (classe === 'haste') return null;                            /* lança, forcado e arco têm a própria empunhadura */
    if (!classe) return {braco_d:giro([.12, 0, -.34]), antebraco_d:giro([-.15]), braco_e:giro([.12, 0, .34]), antebraco_e:giro([-.15])};
    const s = Animacao.esqueleto(base), ombroD = s.pos.braco_d, ombroE = s.pos.braco_e, T = s.G.torax;
    const empD = Animacao.pontoDaPeca('mao_d', Animacao.origemDaArma(id)), centroE = Animacao.pontoDaPeca('mao_e', ESTRUTURA.mao_e.tam.map(v => v / 2));
    const altura = (ombroD[1] + ombroE[1]) / 2, meio = (ombroD[0] + ombroE[0]) / 2;
    const em = (lado, abaixo, frente) => [meio + lado * ESCALA, altura - abaixo * ESCALA, frente * ESCALA];
    /* corpo a corpo: a arma em pé, por cima do ombro direito. Pistola: cano para cima. Arma longa: atravessada no peito */
    const J = classe === 'curta' ? {onde:em(-2.6, 5.5, 7.2), giroArma:mul(eixo(2, .16), eixo(0, -1.42)), apoio:-.6}
      : classe === 'longa' ? {onde:em(-4.4, 8.2, 6.2), giroArma:mul(eixo(1, .5), eixo(0, -1.1)), apoio:7.6}
      : {onde:em(-4.2, 5.4, 7.2), giroArma:mul(eixo(2, .32), eixo(0, -1.8)), apoio:-3.2};
    const emp = (alvo, ponto) => Animacao.punhoPara(alvo, J.giroArma, ponto);
    const apoio = apl(J.giroArma, [.8 * ESCALA, -.2 * ESCALA, J.apoio * ESCALA]);
    return {...Animacao.braco('d', ombroD, emp(J.onde, empD), [-.8, -1, -.2], J.giroArma, T),
            ...Animacao.braco('e', ombroE, emp(J.onde.map((v, i) => v + apoio[i]), centroE), [.7, -1, .1], J.giroArma, T)};
  }

  function pose(rot, est, recarga = 0){
    const golpeando = !!est?.golpe || est?.segurando && est.carga > .1, apontando = est?.f?.tipo === 'tiro' && est.mira > .2;
    const armado = est && est.id !== 'nenhum';
    let r = rot;
    const esg = esgueirando();
    if (esg > .02 && !golpeando && !apontando){
      /* o tronco baixo e à frente, a cabeça erguida olhando, a arma junto do corpo, pronta; os ombros gingam no passo */
      const anda = preso((Cena.estado()?.loco.vel || 0) / 1.2, 0, 1), ginga = Math.sin((Cena.estado()?.loco.fase || tempo * 4)) * .07 * anda;
      r = em(r, {torax:[.34, ginga - .1, 0], cabeca:[-.58, -ginga + .08, 0], ...(armado ? {braco_d:[-.5, 0, -.12], antebraco_d:[-1.35], braco_e:[-.95, 0, -.18], antebraco_e:[-.9]} : {braco_d:[-.35, 0, -.2], antebraco_d:[-1.5], braco_e:[-.55, 0, .2], antebraco_e:[-1.35]})}, esg * .92);
    }
    if (abaixa > .02){
      /* um joelho no chão, o outro à frente, encolhido atrás da peça; deslizando, passos curtos */
      const s = Math.sin(fase) * mexendo;
      const baixa = {quadril:[0], cintura:[.22], torax:[.42, -.16], cabeca:[-.52, .14], coxa_d:[-.25 + s * .35, 0, -.12], canela_d:[2.15 - s * .3], coxa_e:[-1.55 - s * .35, 0, .14], canela_e:[1.75 + s * .3]};
      if (!golpeando && !apontando) Object.assign(baixa, armado ? {braco_d:[-.55, 0, -.1], antebraco_d:[-1.5], braco_e:[-.9, 0, -.15], antebraco_e:[-1.0]} : {braco_d:[-.5, 0, -.15], antebraco_d:[-1.6], braco_e:[-.9, 0, .1], antebraco_e:[-.9]});
      else { delete baixa.torax; delete baixa.cabeca; }
      r = pesPlantados({...em(r, baixa, suave(abaixa))});
    } else if (pAlta > .02){
      /* costas na parede (como na foto): a arma junto do peito, a cabeça virada para a borda para espiar.
         O giro do corpo inteiro é feito por rumoDoCorpo; aqui não há torção de quadril nem de cintura */
      const s = Math.sin(fase) * mexendo, peso = naParede();
      const partes = {quadril:[0], cintura:[0], torax:[.04, olhar * .16], cabeca:[-.04, olhar * .84], coxa_d:[-.1 + s * .35, 0, -.1], canela_d:[.3 - s * .15], coxa_e:[-.3 - s * .35, 0, .12], canela_e:[.42 + s * .15]};
      const alvo = {...r, ...Object.fromEntries(Object.entries(partes).map(([n, g]) => [n, giro(g)]))};
      /* recarregando, os braços ficam com a animação da recarga */
      if (!golpeando && !apontando && recarga < .02) Object.assign(alvo, bracosNaParede(alvo, est?.id || 'nenhum'));
      if (peso > .001) r = pesPlantados({...Animacao.misturar(r, alvo, Math.min(1, peso))});
    }
    if (inclina){
      /* inclinar: a cintura e o tronco tombam para o lado e a cabeça se endireita; as pernas ficam no lugar */
      /* de costas para a parede, os lados do corpo se invertem em relação aos da parede */
      const k = inclina * (1 - 2 * naParede()), soma = (nome, q) => { r = {...r, [nome]:mul(r[nome] || [0, 0, 0, 1], q)}; };
      soma('cintura', eixo(2, -k * .24)); soma('torax', eixo(2, -k * .26)); soma('cabeca', eixo(2, k * .24));
    }
    return r;
  }

  /* ---------------------------------------------------------------- o que a câmera e os NPCs precisam saber */
  /* a cabeça sai para o lado quando inclina */
  function cabeca(){ const j = eu(), l = esquerda(j.rumo); return {x:j.x + l.x * inclina * N.inclinaCabeca, z:j.z + l.z * inclina * N.inclinaCabeca}; }
  /* o NPC em "de" tem a cobertura entre ele e a minha cabeça? */
  function escondidoDe(de){
    if (!atual || exposto > .45) return false;
    const c = atual, alvo = cabeca();
    const lado = c.nx ? (de.x - c.plano) * c.nx : (de.z - c.plano) * c.nz;      /* positivo = do outro lado da face */
    if (lado <= 0) return false;
    const meu = c.nx ? (alvo.x - c.plano) * c.nx : (alvo.z - c.plano) * c.nz;
    const t = -meu / (lado - meu); const cruza = c.eixo === 'x' ? alvo.x + (de.x - alvo.x) * t : alvo.z + (de.z - alvo.z) * t;
    return cruza > c.de - N.margem && cruza < c.ate + N.margem;
  }
  const paraOsNPCs = () => ({coberto:!!atual, baixa:!!atual && !atual.alta && exposto < .5, espiando:Math.abs(inclina) > .35 || !!atual && exposto > .45, cabeca:cabeca()});

  /* ---------------------------------------------------------------- teclas, botões e dica */
  addEventListener('keydown', e => {
    if (e.target?.matches?.('input[type=text], input[type=number], textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === '1' || k === '3'){ teclas.add(k); Arena.liberarJogo(); }
    else if ((k === '2' || k === 'h') && !e.repeat){ Arena.liberarJogo(); alternar(); }
  }, true);
  addEventListener('keyup', e => teclas.delete(e.key.toLowerCase()), true);
  addEventListener('blur', () => { teclas.clear(); toque.esq = toque.dir = false; });
  let dica = null, barra = null;
  function montarTela(){
    const tela = document.querySelector('.tela');
    dica = document.createElement('div'); dica.id = 'dicaCobertura'; dica.hidden = true; tela.append(dica);
    barra = document.createElement('div'); barra.id = 'botoesCobertura';
    barra.innerHTML = '<button type="button" data-q="esq" aria-label="Inclinar para a esquerda">◀</button><button type="button" data-q="cob">🛡 Cobertura (2)</button><button type="button" data-q="dir" aria-label="Inclinar para a direita">▶</button>';
    for (const t of ['pointerdown', 'mousedown', 'click']) barra.addEventListener(t, e => e.stopPropagation());
    for (const b of barra.querySelectorAll('button')){
      const q = b.dataset.q;
      if (q === 'cob') b.addEventListener('pointerdown', ev => { ev.preventDefault(); Arena.liberarJogo(); alternar(); });
      else { b.addEventListener('pointerdown', ev => { ev.preventDefault(); toque[q] = true; try { b.setPointerCapture(ev.pointerId); } catch (x){} }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { toque[q] = false; }); }
    }
    tela.append(barra);
  }
  let relogio = 0;
  function passo(dt){
    if ((relogio -= dt) > 0) return; relogio = .2;
    const perto = !atual && procurar();
    dica.hidden = !perto; if (perto) dica.textContent = '2: pegar cobertura';
    barra.querySelector('[data-q=cob]').classList.toggle('ativo', !!atual);
  }
  const estilo = document.createElement('style');
  estilo.textContent = `#dicaCobertura{position:absolute;left:50%;bottom:92px;transform:translateX(-50%);z-index:3;background:rgba(23,23,26,.84);color:#fff;border:1px solid #35c768;padding:5px 11px;font:800 12px Inter,system-ui,sans-serif;pointer-events:none;white-space:nowrap}
    #botoesCobertura{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:4;display:flex;gap:5px}
    #botoesCobertura button{background:rgba(23,23,26,.8);color:#fff;border:1px solid rgba(255,255,255,.35);padding:7px 10px;font:800 12px Inter,system-ui,sans-serif;cursor:pointer;touch-action:none;user-select:none}
    #botoesCobertura button.ativo{background:var(--laranja);color:#17171a}
    body.celular #botoesCobertura{bottom:auto;top:64px}body.celular #botoesCobertura button{padding:9px 12px}
    body.conversando #botoesCobertura,body.conversando #dicaCobertura,body.mochilaAberta #botoesCobertura{display:none}
    #dicaCobertura[hidden]{display:none}`;
  document.head.append(estilo);

  const gancho = {mover, pose, passo, paraOsNPCs, escondidoDe, inclinacao:() => inclina, rumoDoCorpo, ajusteDoCorpo, zerar(){ sair(); inclina = abaixa = exposto = pAlta = velDesl = giroCorpo = acao = olhar = 0; encosta = null; teclas.clear(); }};
  montarTela(); NPCCena.gancho.cobertura = gancho;
  return {N, gancho, entrar, sair, alternar, procurar, pontas, escondidoDe, estado:() => ({atual, inclina, abaixa, exposto})};
})();
