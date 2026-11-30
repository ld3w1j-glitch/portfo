/* GRANADA DE TONTEAMENTO, CEGUEIRA E EXECUÇÕES (pedido do usuário).
   - U lança a granada. É só o objeto do jogo: aparência e números, sem nada de como se faz uma de verdade.
   - Quem ela pega fica cego por cerca de 1 minuto: tateia, tropeça, grita que não enxerga, e o grito chama os outros.
   - Chegando perto de um cego, E finaliza. Cada tipo de arma tem a sua sequência, vista de lado.
   Movimentos originais em blocos. Números e falas PROVISÓRIOS. Carregado depois de corpos.js. */
const Atordoamento = (() => {
  if (typeof NPCCena !== 'object' || !NPCCena || typeof Cena !== 'object' || !Cena.ativa) return null;
  const S = () => NPCCena.estado();
  const f = () => NPCCena.ferramentas();
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const suave = x => { const t = preso(x, 0, 1); return t * t * (3 - 2 * t); };
  const sorte = (a, b) => a + Math.random() * (b - a);
  const um = l => l[Math.floor(Math.random() * l.length)];
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const naSala = () => typeof Multijogador === 'object' && Multijogador.estado().eu !== null;
  const criativo = () => typeof Modo === 'object' && Modo.criativo;
  const N = {fusivel:1.6, raio:7.5, cego:[55, 65], forca:11.5, inicial:2, grito:[2.4, 4.2], ouvem:18, alcance:1.6, esperaEntre:1.1};
  const GRITOS = ['TÔ CEGO!', 'NÃO ENXERGO NADA!', 'MEUS OLHOS!', 'ALGUÉM ME AJUDA!', 'CADÊ ELE?! NÃO VEJO!', 'TÁ TUDO BRANCO!', 'NÃO CHEGA PERTO!', 'SOCORRO, NÃO TÔ VENDO!'];

  /* ---------------------------------------------------------------- o item */
  if (typeof Itens === 'object' && Itens.CAT && !Itens.CAT.granada_luz) Itens.CAT.granada_luz = {nome:'Granada de tonteamento', icone:'💥', peso:.4, t:[1, 1], junta:3, valor:35, onde:'rara: com quem manda, ou no modo criativo'};
  let reserva = N.inicial;                                            /* as que se tem sem contar a mochila, no começo da partida */
  const quantas = () => criativo() ? 99 : reserva + (typeof Inventario === 'object' && Inventario ? Inventario.contar('granada_luz') : 0);
  function gastar(){ if (criativo()) return; if (typeof Inventario === 'object' && Inventario && Inventario.contar('granada_luz') > 0) Inventario.gastar('granada_luz', 1); else reserva--; }

  /* ---------------------------------------------------------------- jogar */
  let voando = [], claroes = [], ultimoLance = -9, relogioLocal = 0;
  function lancar(){
    const F = f(); if (!F || naSala() || EXEC) return false;
    const m = F.mundo(), j = F.api.jog, e = Cena.estado();
    if (m.jog.morto || m.jog.agarrado || e && e.modo !== 'chao' || relogioLocal - ultimoLance < N.esperaEntre) return false;
    if (quantas() <= 0){ F.api.aviso('Sem granada de tonteamento', 1.8); return false; }
    gastar(); ultimoLance = relogioLocal;
    const alto = preso(j.olha ?? 0, -.7, .8) + .28, h = N.forca * Math.cos(alto);
    voando.push({p:[j.x + Math.sin(j.rumo) * .45, (j.y || 0) + 1.35, j.z + Math.cos(j.rumo) * .45], v:[Math.sin(j.rumo) * h, N.forca * Math.sin(alto), Math.cos(j.rumo) * h], t:N.fusivel, gira:0});
    F.api.tocar('material', [j.x, 1.3, j.z], 'ferro');
    F.api.aviso('Granada de tonteamento no ar' + (criativo() ? '' : ' · restam ' + quantas()), 1.6);
    return true;
  }
  function voar(g, dt){
    const passos = Math.ceil(dt / .012), h = dt / passos;
    for (let i = 0; i < passos; i++){
      g.v[1] -= 9.8 * h;
      const q = [g.p[0] + g.v[0] * h, g.p[1] + g.v[1] * h, g.p[2] + g.v[2] * h];
      if (q[1] < .07){ q[1] = .07; g.v = [g.v[0] * .68, Math.abs(g.v[1]) * .32, g.v[2] * .68]; }
      for (const k of Cena.CAIXAS){
        if (q[0] <= k.x0 || q[0] >= k.x1 || q[2] <= k.z0 || q[2] >= k.z1 || q[1] <= (k.y0 || 0) || q[1] >= k.y1) continue;
        const foraX = g.p[0] <= k.x0 || g.p[0] >= k.x1, foraZ = g.p[2] <= k.z0 || g.p[2] >= k.z1;
        if (foraX){ g.v[0] *= -.42; q[0] = g.p[0]; } else if (foraZ){ g.v[2] *= -.42; q[2] = g.p[2]; } else { g.v[1] *= -.35; g.v[0] *= .7; g.v[2] *= .7; q[1] = g.p[1]; }
        break;
      }
      g.p = q;
    }
    g.gira += Math.hypot(...g.v) * dt * 1.4;
  }

  /* ---------------------------------------------------------------- o estouro */
  let tela = null, branco = 0;
  function ofuscar(forte){
    if (!tela){ tela = document.createElement('div'); tela.style.cssText = 'position:fixed;inset:0;background:#fffdf4;pointer-events:none;z-index:70;opacity:0'; document.body.append(tela); }
    branco = Math.max(branco, forte);
  }
  /* dono = o NPC que jogou (os dele fecham o olho ao ouvir o aviso); sem dono, foi você */
  function estourar(p, dono = null){
    const F = f(), m = F.mundo(), j = F.api.jog, de = {x:p[0], z:p[2]};
    claroes.push({p:p.slice(), t:0});
    F.api.tocar('material', p, 'frigideira'); F.api.tocar('material', p, 'corrente');
    try { F.api.tocar('tiro', p, {arma:'pistola'}); } catch (erro){}
    Combate.barulho(m, de, 26);
    let pegos = 0;
    for (const n of S().lista){
      if (!NPCs.vivo(n) || n.bicho || dist(n, de) > N.raio || dono && n.fac === dono.fac) continue;
      if (NPCCena.ateOnde(de, Math.max(.35, p[1] + .25), n, 1.5) < .96) continue;       /* parede no meio protege */
      cegar(n, sorte(...N.cego), de); pegos++;
    }
    NPCs.ouvir(S(), de, 30, null);
    /* você também se ofusca, se estiver olhando de perto */
    const d = Math.hypot(j.x - de.x, j.z - de.z), vira = Math.abs(Math.atan2(Math.sin(Math.atan2(de.x - j.x, de.z - j.z) - j.rumo), Math.cos(Math.atan2(de.x - j.x, de.z - j.z) - j.rumo)));
    if (d < 11 && NPCCena.ateOnde(j, 1.5, de, Math.max(.35, p[1] + .25)) >= .96){
      ofuscar(d < 3 ? 1 : vira < 1.2 ? 1 - d / 14 : .22);
      /* a granada deles: perto, ou olhando para o clarão, você fica sem enxergar e lento; eles podem vir executar */
      if (dono && !m.jog.morto && (d < 3.5 || d < N.raio && vira < 1.6)){
        ofuscar(1); m.jog.atordoado = Math.max(m.jog.atordoado || 0, 3.6);
        if (typeof TaticaNPC === 'object') TaticaNPC.cegarVoce(S());
        F.api.aviso('Granada de luz! Você não enxerga: afaste-se, esquive (Q) ou acerte quem chegar', 3.6);
      }
    }
    if (!dono) F.api.aviso(pegos ? pegos + (pegos > 1 ? ' ficaram cegos' : ' ficou cego') + ' por cerca de 1 minuto. Chegue perto e aperte E' : 'A granada não pegou ninguém', 3.2);
  }

  /* ---------------------------------------------------------------- cego */
  function cegar(n, dura, de){
    n.cego = {ate:S().tempo + dura, grita:S().tempo + sorte(.15, .7), dir:n.rumo + sorte(-2, 2), muda:0, anda:false, passos:0, joelho:0, de};
    n.estado = 'cego'; n.tempo = 0; n.vaga = null; n.acao = null; n.gesto = null; n.vel = 0; n.puxado = null; n.alvo = null; n.suspeita = 90;
    n.balao = {texto:'AAH! MEUS OLHOS!', t:2.2, meio:'grito'};
  }
  function passoDosCegos(dt){
    const m = f().mundo();
    for (const n of S().lista){
      const C = n.cego; if (!C) continue;
      if (!NPCs.vivo(n)){ n.cego = null; continue; }
      if (n.estado === 'execucao') continue;
      if (n.estado !== 'cego'){ n.cego = null; continue; }                                  /* caiu ferido: outra história */
      n.tempo += dt;
      if (S().tempo >= C.ate){
        n.cego = null; n.estado = 'procurando'; n.tempo = 0; n.ultimo = {x:C.de.x, z:C.de.z, t:S().tempo}; n.busca = null; n.suspeita = 60;
        n.balao = {texto:'Tô voltando a enxergar… cadê ele?', t:2.6, meio:'voz'}; continue;
      }
      if (S().tempo >= C.grita){
        C.grita = S().tempo + sorte(...N.grito);
        n.balao = {texto:um(GRITOS), t:2.1, meio:'grito'};
        NPCs.ouvir(S(), {x:n.x, z:n.z}, N.ouvem, null); Combate.barulho(m, n, 13);          /* os outros (e os zumbis) escutam */
      }
      if ((C.muda -= dt) <= 0){ C.muda = sorte(.8, 2.2); C.anda = Math.random() < .6; C.dir = n.rumo + sorte(-1.7, 1.7); if (!C.joelho && Math.random() < .14) C.joelho = sorte(2, 3.4); }
      if (C.joelho > 0){ C.joelho = Math.max(0, C.joelho - dt); n.vel = 0; continue; }
      n.rumo += Math.atan2(Math.sin(C.dir - n.rumo), Math.cos(C.dir - n.rumo)) * Math.min(1, dt * 2.4);
      if (!C.anda){ n.vel = 0; continue; }
      const passo = dt * .55 * (.35 + .65 * Math.abs(Math.sin(C.passos * 5))), x = n.x + Math.sin(n.rumo) * passo, z = n.z + Math.cos(n.rumo) * passo;
      if (NPCCena.livre(x, z)){ n.x = x; n.z = z; C.passos += passo + dt * .08; n.vel = .5; }
      else { C.dir = n.rumo + Math.PI + sorte(-.8, .8); n.vel = 0; if (Math.random() < .3) n.balao = {texto:'AI! Bati em alguma coisa!', t:1.8, meio:'grito'}; }
    }
  }
  const JOELHO = {coxa_d:[-1.5, 0, -.12], canela_d:[1.55], coxa_e:[-.2, 0, .14], canela_e:[1.78], pe_e:[.35]};
  const MAOS_NOS_OLHOS = {braco_d:[-1.08, 0, .34], antebraco_d:[-2.05], braco_e:[-1.08, 0, -.34], antebraco_e:[-2.05]};
  const montar = parcial => NPCCena.em(Animacao.parado('nenhum', {}), parcial, 1);
  function poseCego(n){
    const C = n.cego || {passos:0, joelho:0, anda:false}, t = S().tempo * 1 + n.semente * 7, ciclo = t % 4.6, treme = Math.sin(t * 13) * .05;
    if (C.joelho > 0) return {rot:montar({...JOELHO, ...MAOS_NOS_OLHOS, torax:[.55 + Math.sin(t * 3) * .1, Math.sin(t * 2) * .15], cabeca:[.35, Math.sin(t * 7) * .3]}), jeito:'andando', pressa:10, apoio:'joelho', semArma:true};
    const a = Math.sin(C.passos * 6.5);
    /* três jeitos que se alternam: as duas mãos nos olhos; uma mão tateando à frente; os dois braços procurando */
    const bracos = ciclo < 1.7 ? MAOS_NOS_OLHOS
      : ciclo < 3.3 ? {braco_d:[-1.08, 0, .34], antebraco_d:[-2.05], braco_e:[-1.35 + Math.sin(t * 3.1) * .3, 0, .25 + Math.sin(t * 2.3) * .45], antebraco_e:[-.35]}
      : {braco_d:[-1.3 + Math.sin(t * 3.7) * .35, 0, -.2 + Math.sin(t * 2.1) * .4], antebraco_d:[-.4], braco_e:[-1.4 + Math.sin(t * 3.2 + 2) * .35, 0, .2 - Math.sin(t * 2.6) * .4], antebraco_e:[-.45]};
    return {rot:montar({...bracos, torax:[.2 + Math.sin(t * 1.7) * .16, Math.sin(t * 2.4) * .26, Math.sin(t * 1.3) * .13 + treme], cabeca:[.12 + Math.sin(t * 2.9) * .18, Math.sin(t * 6.1) * .42, treme * 2],
      coxa_d:[-.12 + (C.anda ? a * .42 : 0), 0, -.14], canela_d:[.28 + (C.anda ? Math.max(0, -a) * .5 : 0)], coxa_e:[-.12 - (C.anda ? a * .42 : 0), 0, .14], canela_e:[.28 + (C.anda ? Math.max(0, a) * .5 : 0)]}), jeito:'andando', pressa:9, semArma:true};
  }

  /* ================================================================ AS EXECUÇÕES ====================================
     Cada roteiro: de que lado se chega, a que distância, quanto dura, e os quadros [segundo, você, ele].
     "ele" pode ter joelho:true (ajoelhado) e deita (radianos: positivo cai de bruços, negativo cai de costas).
     golpes = instantes do impacto; fim = quando ele morre. */
  const EM_PE = {coxa_d:[-.1, 0, -.1], canela_d:[.15], coxa_e:[.12, 0, .1], canela_e:[.15]};
  const EXECUCOES = {
    maos:{nome:'mata-leão e queda', lado:'atras', d:.46, dur:2.9, fim:2.15, golpes:[[1.28, .3], [2.1, .5]], quadros:[
      [0, {...EM_PE, torax:[.06], braco_d:[-1.55, 0, .25], antebraco_d:[-.5], braco_e:[-1.55, 0, -.25], antebraco_e:[-.5]}, {...MAOS_NOS_OLHOS, torax:[.15], cabeca:[.1]}],
      [.55, {...EM_PE, torax:[-.16, .1], cabeca:[.1, -.3], braco_d:[-1.72, 0, .78], antebraco_d:[-1.85], braco_e:[-1.5, 0, -.6], antebraco_e:[-1.9]}, {torax:[-.34], cabeca:[-.42], braco_d:[-1.35, 0, .3], antebraco_d:[-1.95], braco_e:[-1.35, 0, -.3], antebraco_e:[-1.95]}],
      [1.3, {torax:[-.05, .14], braco_d:[-1.65, 0, .74], antebraco_d:[-1.85], braco_e:[-1.48, 0, -.6], antebraco_e:[-1.9], coxa_d:[-1.15, 0, -.08], canela_d:[1.35]}, {...JOELHO, joelho:true, torax:[-.42], cabeca:[-.5, .2], braco_d:[-1.1, 0, .2], antebraco_d:[-1.8], braco_e:[-.7, 0, .5], antebraco_e:[-1.2]}],
      [2.1, {torax:[.18, .55], cabeca:[.25, .3], braco_d:[-1.4, 0, .2], antebraco_d:[-1.7], braco_e:[-1.1, 0, -.75], antebraco_e:[-1.5], coxa_d:[-.45], canela_d:[.7], coxa_e:[-.3], canela_e:[.45]}, {...JOELHO, joelho:true, torax:[-.1, -.35], cabeca:[.15, 1.15, .35], braco_d:[.15], braco_e:[.15]}],
      [2.9, {torax:[.2], cabeca:[.35]}, {torax:[.1], cabeca:[.2, .6], braco_d:[-.5, 0, -.5], braco_e:[-.2, 0, .6], deita:1.42}],
    ]},
    faca:{nome:'tapa a boca e crava a faca', lado:'atras', d:.46, dur:2.6, fim:1.82, golpes:[[1.02, .75], [1.76, 1]], quadros:[
      [0, {...EM_PE, torax:[.08], braco_e:[-1.7, 0, -.25], antebraco_e:[-.7], braco_d:[.35, 0, -.28], antebraco_d:[-1.65]}, {...MAOS_NOS_OLHOS}],
      [.6, {...EM_PE, torax:[-.18, -.3], braco_e:[-1.78, 0, -.62], antebraco_e:[-1.45], braco_d:[.62, 0, -.45], antebraco_d:[-1.9]}, {torax:[-.3], cabeca:[-.55, .25], braco_d:[-1.2, 0, .25], antebraco_d:[-1.7], braco_e:[-1.45, 0, -.35], antebraco_e:[-2.0]}],
      [1.02, {...EM_PE, torax:[.16, .34], braco_e:[-1.7, 0, -.6], antebraco_e:[-1.5], braco_d:[-1.28, 0, .5], antebraco_d:[-.75]}, {torax:[-.12, .15], cabeca:[-.3], braco_d:[-.6, 0, .1], antebraco_d:[-1.1], braco_e:[-1.4, 0, -.35], antebraco_e:[-2.0]}],
      [1.45, {...EM_PE, torax:[-.1, -.4], braco_e:[-1.72, 0, -.62], antebraco_e:[-1.5], braco_d:[-.2, 0, -.75], antebraco_d:[-1.85]}, {...JOELHO, joelho:true, torax:[-.2], cabeca:[-.35]}],
      [1.78, {torax:[.45, .25], cabeca:[.4], braco_e:[-1.3, 0, -.4], antebraco_e:[-1.1], braco_d:[-1.55, 0, .62], antebraco_d:[-1.05], coxa_d:[-.8], canela_d:[1.2], coxa_e:[-.5], canela_e:[1.0]}, {...JOELHO, joelho:true, torax:[.25], cabeca:[.5, -.3]}],
      [2.6, {torax:[.3], cabeca:[.45], braco_d:[-.4, 0, -.15], antebraco_d:[-.6]}, {torax:[.15], cabeca:[.3, .5], braco_d:[-.3, 0, -.4], braco_e:[-.3, 0, .4], deita:1.42}],
    ]},
    pancada:{nome:'quebra o joelho e desce com as duas mãos', lado:'frente', d:.86, dur:2.5, fim:1.55, golpes:[[.52, .45], [1.52, 1.15]], quadros:[
      [0, {...EM_PE, torax:[0, -.3], braco_d:[-.9, 0, -.4], antebraco_d:[-1.3], braco_e:[-.8, 0, .2], antebraco_e:[-1.2]}, {...MAOS_NOS_OLHOS}],
      [.52, {torax:[-.25, .25], coxa_d:[-1.28, 0, -.05], canela_d:[.12], pe_d:[-.3], coxa_e:[.14, 0, .12], canela_e:[.2], braco_d:[-.6, 0, -.6], antebraco_d:[-1.1], braco_e:[-.5, 0, .5], antebraco_e:[-1.0]}, {...JOELHO, joelho:true, torax:[.72, .2], cabeca:[.3, -.3], braco_d:[-.5, 0, -.3], antebraco_d:[-.9], braco_e:[-1.0, 0, .2], antebraco_e:[-1.5]}],
      [1.18, {...EM_PE, torax:[-.42], cabeca:[.35], braco_d:[-3.02, 0, .2], antebraco_d:[-.72], braco_e:[-2.95, 0, -.24], antebraco_e:[-.78]}, {...JOELHO, joelho:true, torax:[.1], cabeca:[-.42], ...MAOS_NOS_OLHOS}],
      [1.52, {torax:[.78], cabeca:[.15], braco_d:[-.82, 0, .16], antebraco_d:[-.2], braco_e:[-.88, 0, -.2], antebraco_e:[-.24], coxa_d:[-.9, 0, -.1], canela_d:[1.25], coxa_e:[-.25, 0, .12], canela_e:[.85]}, {torax:[-.5], cabeca:[-.75, .4], braco_d:[-1.9, 0, -.7], antebraco_d:[-.4], braco_e:[-1.7, 0, .8], antebraco_e:[-.5], deita:-.45}],
      [2.5, {torax:[.32], cabeca:[.4], braco_d:[-.5, 0, .05], antebraco_d:[-.5]}, {torax:[-.08], cabeca:[-.2, .6], braco_d:[-.4, 0, -.9], braco_e:[-.3, 0, 1.0], deita:-1.45}],
    ]},
    curta:{nome:'agarra, joelhada e um tiro', lado:'frente', d:.66, dur:2.8, fim:2.02, tiro:2.0, golpes:[[.82, .4], [2.02, 1]], quadros:[
      [0, {...EM_PE, torax:[.08], braco_e:[-1.5, 0, -.05], antebraco_e:[-.45], braco_d:[-.5, 0, -.35], antebraco_d:[-1.5]}, {...MAOS_NOS_OLHOS}],
      [.45, {...EM_PE, torax:[-.18], braco_e:[-1.38, 0, .12], antebraco_e:[-1.2], braco_d:[-.35, 0, -.5], antebraco_d:[-1.65]}, {torax:[.26], cabeca:[.2], braco_d:[-1.15, 0, .15], antebraco_d:[-.9], braco_e:[-1.15, 0, -.15], antebraco_e:[-.9]}],
      [.82, {torax:[-.3], coxa_d:[-1.42, 0, -.04], canela_d:[1.72], coxa_e:[.1, 0, .12], canela_e:[.18], braco_e:[-1.2, 0, .1], antebraco_e:[-1.25], braco_d:[-.5, 0, -.6], antebraco_d:[-1.5]}, {torax:[.95], cabeca:[.45], braco_d:[-.55, 0, .35], antebraco_d:[-1.7], braco_e:[-.55, 0, -.35], antebraco_e:[-1.7], coxa_d:[-.45], canela_d:[.8], coxa_e:[-.45], canela_e:[.8]}],
      [1.45, {...EM_PE, torax:[.2, .18], cabeca:[.42], braco_e:[-.3, 0, .35], antebraco_e:[-.9], braco_d:[-1.22, 0, .06], antebraco_d:[-.14], mao_d:[-.12]}, {...JOELHO, joelho:true, torax:[.12], cabeca:[-.28], braco_d:[-.2, 0, -.2], braco_e:[-.2, 0, .2]}],
      [1.98, {...EM_PE, torax:[.2, .18], cabeca:[.42], braco_e:[-.3, 0, .35], antebraco_e:[-.9], braco_d:[-1.2, 0, .06], antebraco_d:[-.12]}, {...JOELHO, joelho:true, torax:[.08], cabeca:[-.3]}],
      [2.1, {...EM_PE, torax:[.02, .18], cabeca:[.3], braco_e:[-.3, 0, .35], antebraco_e:[-.9], braco_d:[-1.78, 0, .02], antebraco_d:[-.35]}, {...JOELHO, joelho:true, torax:[-.45], cabeca:[-.85, .35], braco_d:[-.6, 0, -.7], braco_e:[-.5, 0, .7], deita:-.4}],
      [2.8, {...EM_PE, torax:[.08], cabeca:[.35], braco_d:[-.55, 0, -.05], antebraco_d:[-.7]}, {cabeca:[-.25, .5], braco_d:[-.3, 0, -.9], braco_e:[-.3, 0, .9], deita:-1.45}],
    ]},
    longa:{nome:'coronhada e tiro de cima', lado:'frente', d:.9, dur:2.8, fim:2.02, tiro:2.0, golpes:[[.62, .85], [2.02, 1]], quadros:[
      [0, {...EM_PE, torax:[0, -.25], braco_d:[-.9, 0, -.35], antebraco_d:[-1.35], braco_e:[-1.25, 0, .35], antebraco_e:[-.85]}, {...MAOS_NOS_OLHOS}],
      [.35, {...EM_PE, torax:[-.12, -.65], braco_d:[-1.35, 0, -.75], antebraco_d:[-1.75], braco_e:[-1.55, 0, .12], antebraco_e:[-1.25]}, {...MAOS_NOS_OLHOS, torax:[.1]}],
      [.62, {torax:[.24, .58], coxa_d:[-.55], canela_d:[.5], coxa_e:[.2], canela_e:[.2], braco_d:[-1.65, 0, .3], antebraco_d:[-.7], braco_e:[-1.5, 0, -.5], antebraco_e:[-.55]}, {torax:[-.52, -.55], cabeca:[-.7, -.6], braco_d:[-1.4, 0, -.8], antebraco_d:[-.5], braco_e:[-.6, 0, .9], antebraco_e:[-.4], coxa_d:[.25], canela_d:[.4]}],
      [1.3, {...EM_PE, torax:[.12], braco_d:[-.7, 0, -.1], antebraco_d:[-1.4], braco_e:[-1.1, 0, .3], antebraco_e:[-.8]}, {...JOELHO, joelho:true, torax:[.5, .2], cabeca:[.3], ...MAOS_NOS_OLHOS}],
      [1.96, {torax:[.34, .1], cabeca:[.42], coxa_e:[-.35, 0, .12], canela_e:[.35], coxa_d:[.2, 0, -.12], canela_d:[.25], braco_d:[-.98, 0, -.05], antebraco_d:[-.72], braco_e:[-1.18, 0, .3], antebraco_e:[-.38]}, {...JOELHO, joelho:true, torax:[.18], cabeca:[-.25]}],
      [2.1, {torax:[.1, .1], cabeca:[.35], braco_d:[-1.25, 0, -.08], antebraco_d:[-1.0], braco_e:[-1.45, 0, .3], antebraco_e:[-.55]}, {...JOELHO, joelho:true, torax:[-.4], cabeca:[-.8, -.3], deita:-.4}],
      [2.8, {...EM_PE, torax:[.1], cabeca:[.35]}, {cabeca:[-.2, -.5], braco_d:[-.3, 0, -.85], braco_e:[-.25, 0, .9], deita:-1.45}],
    ]},
    flecha:{nome:'puxa pelo ombro e crava a flecha', lado:'atras', d:.5, dur:2.4, fim:1.1, golpes:[[1.08, .85]], quadros:[
      [0, {...EM_PE, braco_e:[-1.6, 0, -.15], antebraco_e:[-.5], braco_d:[-.6, 0, -.4], antebraco_d:[-1.4]}, {...MAOS_NOS_OLHOS}],
      [.6, {...EM_PE, torax:[-.3], braco_e:[-1.5, 0, -.45], antebraco_e:[-1.3], braco_d:[-2.92, 0, -.3], antebraco_d:[-.95]}, {torax:[-.4], cabeca:[-.35, -.4], braco_d:[-.9, 0, -.4], antebraco_d:[-1.1], braco_e:[-1.2, 0, .3], antebraco_e:[-1.4]}],
      [1.08, {...EM_PE, torax:[.35, .15], cabeca:[.3], braco_e:[-1.3, 0, -.4], antebraco_e:[-1.1], braco_d:[-1.3, 0, .28], antebraco_d:[-.55]}, {...JOELHO, joelho:true, torax:[.28, .2], cabeca:[.35, .35], braco_d:[-1.7, 0, .5], antebraco_d:[-1.8]}],
      [1.6, {torax:[.2], cabeca:[.35], coxa_d:[-1.1], canela_d:[.35], pe_d:[-.2], braco_e:[-.4, 0, .3], braco_d:[-.5, 0, -.2], antebraco_d:[-.7]}, {torax:[.45], cabeca:[.35], deita:.65}],
      [2.4, {torax:[.15], cabeca:[.4]}, {torax:[.1], cabeca:[.2, .6], braco_d:[-.7, 0, -.5], braco_e:[-.4, 0, .6], deita:1.42}],
    ]},
    haste:{nome:'rasteira e estocada de cima', lado:'frente', d:1.05, dur:2.7, fim:1.82, golpes:[[.55, .4], [1.8, 1.1]], quadros:[
      [0, {...EM_PE, torax:[0, -.5], braco_d:[-1.0, 0, -.55], antebraco_d:[-.9], braco_e:[-1.3, 0, .25], antebraco_e:[-.7]}, {...MAOS_NOS_OLHOS}],
      [.55, {torax:[.55, .72], cabeca:[.15, -.3], coxa_d:[-.9, 0, -.2], canela_d:[1.15], coxa_e:[-.2, 0, .35], canela_e:[.5], braco_d:[-.75, 0, .4], antebraco_d:[-.3], braco_e:[-.85, 0, -.45], antebraco_e:[-.35]}, {torax:[-.3], cabeca:[-.4], braco_d:[-2.1, 0, -.6], braco_e:[-2.1, 0, .6], coxa_d:[-1.0], canela_d:[.4], coxa_e:[-.5], canela_e:[.3], deita:-.75}],
      [1.05, {...EM_PE, torax:[0], braco_d:[-1.2, 0, -.2], antebraco_d:[-1.0], braco_e:[-1.4, 0, .2], antebraco_e:[-.8]}, {braco_d:[-1.5, 0, -.5], antebraco_d:[-.9], braco_e:[-1.5, 0, .5], antebraco_e:[-.9], cabeca:[.35], coxa_d:[-.7], canela_d:[1.0], deita:-1.45}],
      [1.5, {...EM_PE, torax:[-.3], cabeca:[.55], braco_d:[-2.75, 0, .14], antebraco_d:[-.62], braco_e:[-2.35, 0, -.2], antebraco_e:[-.9]}, {braco_d:[-1.7, 0, -.35], antebraco_d:[-1.1], braco_e:[-1.7, 0, .35], antebraco_e:[-1.1], cabeca:[.4], deita:-1.45}],
      [1.8, {torax:[.72], cabeca:[.15], coxa_d:[-.75, 0, -.12], canela_d:[1.05], coxa_e:[-.2, 0, .14], canela_e:[.7], braco_d:[-1.0, 0, .1], antebraco_d:[-.25], braco_e:[-.75, 0, -.14], antebraco_e:[-.4]}, {torax:[.18], braco_d:[-.9, 0, -.7], braco_e:[-.9, 0, .7], cabeca:[.5, .3], deita:-1.42}],
      [2.7, {torax:[.25], cabeca:[.45]}, {cabeca:[-.1, .55], braco_d:[-.3, 0, -.9], braco_e:[-.25, 0, .9], deita:-1.45}],
    ]},
  };
  function classeDe(arma, municao){
    const a = String(arma || 'nenhum');
    if (a === 'nenhum') return 'maos';
    if (/faca|punhal|canivete/.test(a)) return 'faca';
    if (/pistola|revolver/.test(a)) return municao > 0 ? 'curta' : 'maos';
    if (/rifle|fuzil|escopeta|espingarda|carabina|metralhadora|submetralhadora|cano_duplo|gamb_precisao/.test(a)) return municao > 0 ? 'longa' : 'pancada';
    if (/arco|besta|estilingue/.test(a)) return 'flecha';
    if (/lanca|forcado|foice|vara|arpao|cabo_longo|alabarda/.test(a)) return 'haste';
    return 'pancada';
  }

  let EXEC = null;
  /* o quadro no instante t: mistura os dois vizinhos */
  function noInstante(E, t){
    const q = E.R.quadros; let i = 0; while (i + 1 < q.length && q[i + 1][0] <= t) i++;
    const a = q[i], b = q[Math.min(q.length - 1, i + 1)], u = b === a ? 0 : suave((t - a[0]) / (b[0] - a[0]));
    const de = (quem) => ({a:a[quem], b:b[quem]});
    const mistura = quem => { const A = montar(semExtra(a[quem])), B = montar(semExtra(b[quem])); return Animacao.misturar(A, B, u); };
    const deita = (a[2].deita || 0) + ((b[2].deita || 0) - (a[2].deita || 0)) * u;
    return {eu:mistura(1), ele:mistura(2), joelho:(u < .5 ? a[2] : b[2]).joelho, deita};
  }
  const semExtra = o => { const {joelho, deita, ...resto} = o; return resto; };

  function alvoDeExecucao(j){
    let melhor = null, menor = N.alcance;
    for (const n of S().lista){
      if (!n.cego || n.estado !== 'cego') continue;
      const d = dist(n, j), vira = Math.abs(Math.atan2(Math.sin(Math.atan2(n.x - j.x, n.z - j.z) - j.rumo), Math.cos(Math.atan2(n.x - j.x, n.z - j.z) - j.rumo)));
      if (d < menor && (vira < 1.5 || d < .8)){ menor = d; melhor = n; }
    }
    return melhor;
  }
  function executar(n){
    const F = f(), j = F.api.jog, est = F.api.estado(), m = F.mundo(), e = Cena.estado();
    if (EXEC || !n.cego || m.jog.morto || m.jog.agarrado || e && e.modo !== 'chao') return false;
    const classe = classeDe(est.id, est.municao), R = EXECUCOES[classe];
    /* ele vira de frente ou de costas para você; se ali não couber o seu corpo, procura outro ângulo em volta dele */
    const base = Math.atan2(j.x - n.x, j.z - n.z);
    let lugar = null;
    for (const gira of [0, .6, -.6, 1.2, -1.2, 1.8, -1.8, 2.5, -2.5, Math.PI]){
      const a = base + gira, p = {x:n.x + Math.sin(a) * R.d, z:n.z + Math.cos(a) * R.d};
      if (NPCCena.livre(p.x, p.z) && NPCCena.passaReto(n, p)){ lugar = {a, p}; break; }
    }
    if (!lugar){ F.api.aviso('Não há espaço em volta dele', 1.6); return false; }
    const rumoDele = R.lado === 'frente' ? lugar.a : lugar.a + Math.PI, meu = Math.atan2(n.x - lugar.p.x, n.z - lugar.p.z);
    const vim = {x:j.x, z:j.z, rumo:j.rumo, dele:n.rumo};                       /* os dois deslizam até a posição, sem pulo */
    n.estado = 'execucao'; n.vel = 0; n.balao = null;
    Cena.carregar({arrastando:false, semPular:true, soltar(){}}); Cena.limitar('execucao', .001);
    /* a câmera de lado: o lado que estiver livre */
    const meio = {x:(n.x + lugar.p.x) / 2, z:(n.z + lugar.p.z) / 2}, perp = meu + Math.PI / 2;
    const ladoLivre = [1, -1].find(s => NPCCena.ateOnde(meio, 1.1, {x:meio.x + Math.sin(perp) * s * 2.5, z:meio.z + Math.cos(perp) * s * 2.5}, 1.35) >= .97) || 1;
    EXEC = {n, R, classe, t:0, vim, rumoDele, feitos:new Set(), eu:{...lugar.p, rumo:meu}, meio, perp:perp + (ladoLivre < 0 ? Math.PI : 0), antes:null};
    Estande.cameraOverride(() => {
      if (!EXEC) return null;
      const u = EXEC.t / EXEC.R.dur, a = EXEC.perp - .5 + u * .62, raio = 2.55 - Math.sin(Math.min(1, u) * Math.PI) * .45;
      const alvo = [EXEC.meio.x, .82 + (u > .72 ? -(u - .72) * .9 : 0), EXEC.meio.z];
      let olho = [alvo[0] + Math.sin(a) * raio, 1.38 - u * .12, alvo[2] + Math.cos(a) * raio];
      const livre = NPCCena.ateOnde({x:alvo[0], z:alvo[2]}, 1.0, {x:olho[0], z:olho[2]}, olho[1]);
      if (livre < .98) olho = olho.map((v, i) => alvo[i] + (v - alvo[i]) * Math.max(.35, livre - .06));
      const d = olho.map((v, i) => alvo[i] - v), k = Math.hypot(...d) || 1;
      return {olho, dir:d.map(v => v / k)};
    });
    F.api.aviso('Execução: ' + R.nome, 1.4);
    return true;
  }
  function encerrar(){
    if (!EXEC) return;
    EXEC = null; Cena.carregar(null); Cena.limitar('execucao', null); Estande.cameraOverride(null);
  }
  function impacto(E, forte){
    const F = f(), n = E.n, dir = [Math.sin(E.eu.rumo), .15, Math.cos(E.eu.rumo)];
    const onde = n.cabeca || [n.x, 1.35, n.z], peito = n.centro || [n.x, 1.0, n.z];
    const p = forte > .6 ? onde : peito;
    if (typeof Efeitos === 'object') Efeitos.sangue(p, E.R.lado === 'atras' ? [-dir[0], .2, -dir[2]] : dir, forte * .75, 'vivo', .35);
    F.api.tocar('carne', p, {golpe:true, cabeca:forte > .8});
    F.api.tremer?.(forte * .5);
  }
  function passoDaExecucao(dt){
    const E = EXEC; if (!E) return;
    const F = f(), n = E.n, m = F.mundo();
    if (!S().lista.includes(n) || m.jog.morto){ if (NPCs.vivo(n) && n.estado === 'execucao') n.estado = n.cego ? 'cego' : 'procurando'; return encerrar(); }
    E.t += dt;
    if (E.vim){
      const u = suave(E.t / .34), vira = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * u;
      Arena.irPara(E.vim.x + (E.eu.x - E.vim.x) * u, E.vim.z + (E.eu.z - E.vim.z) * u, vira(E.vim.rumo, E.eu.rumo));
      n.rumo = vira(E.vim.dele, E.rumoDele);
      if (u >= 1) E.vim = null;
    }
    for (const [i, [quando, forte]] of E.R.golpes.entries()) if (E.t >= quando && !E.feitos.has(i)){
      E.feitos.add(i);
      if (E.R.tiro && Math.abs(quando - E.R.tiro) < .1){
        const est = F.api.estado(); if (est.municao > 0) est.municao--;
        try { F.api.tocar('tiro', [E.eu.x, 1.3, E.eu.z], {arma:est.id}); } catch (erro){}
        claroes.push({p:[n.x + (E.eu.x - n.x) * .45, 1.05, n.z + (E.eu.z - n.z) * .45], t:0, pequeno:true});
        Combate.barulho(m, E.eu, 30); NPCs.ouvir(S(), E.eu, NPCs.N.ouveTiro || 30, null);
      }
      impacto(E, forte);
    }
    if (E.t >= E.R.fim && NPCs.vivo(n)){
      const dir = [Math.sin(E.eu.rumo), 0, Math.cos(E.eu.rumo)], cai = noInstante(E, E.R.fim + .08).deita;
      n.vida = 0; n.estado = 'morto'; n.tempo = 0; n.sombra.vida = 0; n.sombra.morto = true; n.balao = null; n.cego = null; n.puxado = null; n.mortoPor = 'eu'; n.executado = true;
      /* o corpo fica solto a partir da pose em que está, com um empurrão para o lado em que já caía */
      n.impulso = {dir:E.R.lado === 'atras' ? dir : cai < 0 ? dir : [-dir[0], .1, -dir[2]], forca:.8}; n.baque = null;
    }
    if (E.t >= E.R.dur) encerrar();
  }
  function poseDaVitima(n){
    if (!EXEC || EXEC.n !== n) return null;
    const Q = noInstante(EXEC, EXEC.t);
    return {rot:Q.ele, jeito:'andando', pressa:22, apoio:Q.joelho && Math.abs(Q.deita) < .2 ? 'joelho' : null, deita:Q.deita, semArma:true};
  }
  const poseDoJogador = () => EXEC ? {rot:noInstante(EXEC, EXEC.t).eu, rumo:EXEC.eu.rumo} : null;

  /* a granada de um NPC: sai da mão dele em arco e cai onde ele mirou */
  function lancarDeNPC(n, alvo){
    const de = n.mao ? n.mao.slice() : [n.x, (n.y || 0) + 1.7, n.z], T = .85;
    voando.push({p:de, v:[(alvo.x - de[0]) / T, ((alvo.y || 0) + .25 - de[1] + 4.9 * T * T) / T, (alvo.z - de[2]) / T], t:T + .3, gira:0, dono:n});
    f().api.tocar('material', de, 'ferro');
  }

  /* ---------------------------------------------------------------- um passo e o desenho */
  let botao = null;
  function passo(dt){
    relogioLocal += dt;
    for (let i = voando.length - 1; i >= 0; i--){ const g = voando[i]; voar(g, Math.min(dt, .05)); if ((g.t -= dt) <= 0){ voando.splice(i, 1); estourar(g.p, g.dono || null); } }
    for (let i = claroes.length - 1; i >= 0; i--) if ((claroes[i].t += dt) > (claroes[i].pequeno ? .12 : .55)) claroes.splice(i, 1);
    if (!naSala()){ passoDosCegos(dt); passoDaExecucao(dt); }
    if (branco > 0){ branco = Math.max(0, branco - dt * (branco > .75 ? .22 : .6)); if (tela) tela.style.opacity = Math.min(1, branco * 1.15).toFixed(2); }
  }
  function desenhar(){
    const api = f().api;
    for (const g of voando){
      const q = api.qm(api.qy(g.gira * .7), api.qx(g.gira)), em = (x, y, z) => { const v = api.girar(q, [x, y, z]); return [g.p[0] + v[0], g.p[1] + v[1], g.p[2] + v[2]]; };
      api.cubo(em(0, 0, 0), q, [.085, .14, .085], '#3A3D45', 0); for (const y of [-.035, .035]) api.cubo(em(0, y, 0), q, [.092, .022, .092], '#C9C2AE', 0);
      api.cubo(em(0, .092, 0), q, [.05, .045, .05], '#6C7078', 0); api.cubo(em(.045, .075, 0), q, [.012, .09, .03], '#9AA0A8', 0); api.cubo(em(-.02, .125, 0), q, [.045, .012, .045], '#C9A23A', 0);
    }
    for (const c of claroes){
      const u = c.t / (c.pequeno ? .12 : .55), s = c.pequeno ? .12 : .35 + u * 1.6, apaga = 1 - u;
      api.luz?.([c.p[0], c.p[1] + .4, c.p[2]], [1, .97, .88], c.pequeno ? 5 : 15, (c.pequeno ? 1.6 : 3.4) * apaga);
      if (u < .45) api.cubo(c.p, null, [s * .5 * apaga + .05, s * .5 * apaga + .05, s * .5 * apaga + .05], '#FFFDF0', 1);
      for (let k = 0; k < (c.pequeno ? 5 : 14); k++){ const a = k * 2.4, h = ((k * 37) % 11) / 11 - .35, r = s * (.35 + (k % 3) * .22); api.cubo([c.p[0] + Math.sin(a) * r, c.p[1] + h * r, c.p[2] + Math.cos(a) * r], null, [.07 * apaga + .01, .07 * apaga + .01, .07 * apaga + .01], k % 3 ? '#FFF3B8' : '#FFFFFF', 1); }
    }
    /* o botão na tela: jogar, ou finalizar quem está cego ao lado */
    if (!botao){
      botao = document.createElement('button'); botao.type = 'button'; botao.id = 'granadaLuz';
      botao.style.cssText = 'position:fixed;left:10px;top:150px;z-index:55;background:rgba(20,22,26,.86);color:#fff;border:1px solid rgba(255,255,255,.35);padding:7px 11px;font:800 12px Inter,system-ui,sans-serif;cursor:pointer';
      botao.addEventListener('click', () => { botao.blur(); Arena.liberarJogo(); lancar(); });
      document.body.append(botao);
    }
    const q = quantas(); botao.hidden = !!EXEC || q <= 0; botao.textContent = '💥 Granada de tonteamento (U)' + (criativo() ? '' : ' ×' + q);
  }
  if (typeof addEventListener === 'function') addEventListener('keydown', e => { if (e.code === 'KeyU' && !e.repeat && !/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName || '') && f()?.api) lancar(); });
  Cena.ofertasExtras.push(() => { const j = f()?.api.jog; if (!j || EXEC) return null; const n = alvoDeExecucao(j); return n ? {tipo:'extra', pode:true, texto:'E: finalizar (' + EXECUCOES[classeDe(f().api.estado().id, f().api.estado().municao)].nome + ')', faz:() => executar(n)} : null; });
  NPCCena.gancho.extras.push({passo, desenhar, zerar(){ voando = []; claroes = []; reserva = N.inicial; encerrar(); branco = 0; if (tela) tela.style.opacity = 0; }});

  return {N, EXECUCOES, reservaDe:() => reserva, definirReserva:v => { reserva = Math.max(0, Math.min(20, v | 0)); }, classeDe, lancar, lancarDeNPC, cegar, estourar, executar, quantas, poseCego, poseDaVitima, poseDoJogador, executando:() => EXEC, passo};
})();
