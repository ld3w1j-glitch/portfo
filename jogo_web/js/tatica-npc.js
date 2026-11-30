/* COMO OS NPCs BRIGAM (pedido do usuário). npcs.js chama estas regras de dentro do estado de luta:
   - quem está armado procura cobertura: abaixa atrás dela e se levanta só para atirar;
   - nas brigas entre facções, os de corpo a corpo atacam um de cada vez; os outros fazem roda e esperam a vez;
   - quem tem granada de luz usa (e avisa os dele para fechar o olho); inimigo cego pode ser executado, você também;
   - no meio da briga eles armam armadilha, que fere qualquer um, você também;
   - quem vê que está perdendo corre para longe e chama reforço.
   Todos os números são PROVISÓRIOS. Carregado antes de npc-cena.js. */
const TaticaNPC = (() => {
  const N = {
    cobertura:{raios:[1.4, 2.8, 4.2, 5.8, 7.5, 9.5], perto:4, longe:17, ideal:9, refaz:1.6, abaixado:[.5, 1.3], espia:1.5, correr:4.3},
    vez:{dura:[4, 6], golpes:2, roda:3.3, descansa:2},
    granada:{de:4, ate:13, aliadoLonge:4.2, pausa:[14, 22], prepara:.7, solta:.4, primeira:[.7, 3.5]},
    armar:{pausa:[22, 34], prepara:1.2, de:4.5, ate:13, naFrente:1.9},
    perde:{raio:17, vida:55, quaseMorto:34, espera:55, longeComRadio:12, longeSemRadio:19, maximo:8, reforco:22},
    executar:{vista:9, chega:1.05, dura:2.15, golpe:1.5, emVoce:{dura:2, golpe:1.45, dano:65, foge:1.55}},
    cegoEu:4.5,
  };
  const ESTADOS = ['lancando', 'armando', 'recuando', 'executando'];
  const DE_LUTA = ['combate', 'preparando', 'atacando', 'recuperando', 'mirando'];
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const rumoAte = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
  const entre = ([a, b]) => a + Math.random() * (b - a);
  const um = l => l[Math.floor(Math.random() * l.length)];
  const porId = (S, id) => S.lista.find(n => n.id === id);
  const evento = (S, tipo, mais = {}) => S.eventos.push({tipo, ...mais});
  const dePe = o => NPCs.vivo(o) && !['caido', 'ferido', 'cliente', 'cego', 'execucao', 'entregue', 'morto'].includes(o.estado) && !o.rendido;
  const armado = n => n.arma === 'pistola' && n.municao > 0;
  const alturaDe = a => (a.y || 0) + (a.deitado ? .32 : a.agachado ? .95 : 1.25);
  /* você está cego por uma granada deles até quando (no relógio dos NPCs) */
  let euCego = -1;
  const cegarVoce = (S, dura = N.cegoEu) => { euCego = S.tempo + dura; };
  const voceCego = S => S.tempo < euCego;

  /* o que cada um traz para a briga */
  function equipar(n){
    n.granadas = n.papel === 'chefe' ? 1 : n.papel === 'frente' && n.semente > .5 ? 1 : 0;
    n.minasDeBriga = n.papel === 'olheiro' || n.semente < .3 ? 1 : 0;
  }

  /* ---------------------------------------------------------------- quem está ganhando */
  function placar(S, n, w){
    const aliados = S.lista.filter(o => o.fac === n.fac && dePe(o) && o.estado !== 'recuando' && dist(o, n) < N.perde.raio).length;
    const gente = S.lista.filter(o => dePe(o) && NPCs.inimigos(S, n, o) && dist(o, n) < N.perde.raio);
    const j = w.jogador, voce = !j.morto && j.ativo && !NPCs.enganado(S, n) && NPCs.relacaoDe(S, n) === 'hostil' && n.alvo === 'eu' && dist(j, n) < N.perde.raio;
    return {aliados, inimigos:gente.length + (voce ? 1 : 0), onde:gente[0] || (voce ? j : null)};
  }
  function tentarRecuar(S, n, a, w){
    if (n.firme || n.jaRecuou || a.zumbi || a.drone || S.tempo < (S.reforcoDeBriga?.[n.fac] || 0)) return false;
    const P = placar(S, n, w), caidos = S.lista.filter(o => o.fac === n.fac && (!NPCs.vivo(o) || o.estado === 'caido') && dist(o, n) < N.perde.raio).length;
    const perdendo = P.inimigos > 0 && (n.vida < N.perde.quaseMorto || n.vida < N.perde.vida && P.inimigos > P.aliados || caidos >= 2 && P.inimigos > P.aliados || caidos >= 1 && P.aliados === 1 && P.inimigos >= 2);
    if (!perdendo) return false;
    const perigo = P.onde || a, foge = rumoAte(perigo, n), precisa = n.radio ? N.perde.longeComRadio : N.perde.longeSemRadio;
    let destino = null, nota = -1e9;
    for (const r of [precisa + 8, precisa + 3, precisa, 9]) for (let g = 0; g < 2.6; g += .42) for (const s of [1, -1]){
      const q = {x:n.x + Math.sin(foge + g * s) * r, z:n.z + Math.cos(foge + g * s) * r};
      if (!w.livre(q.x, q.z)) continue;
      const v = dist(q, perigo) - g * 3 + (w.visao(perigo, q, 1.1) ? 0 : 8);
      if (v > nota){ nota = v; destino = q; }
    }
    if (!destino) return false;
    NPCs.muda(n, 'recuando'); if (n.estado !== 'recuando') return false;
    n.jaRecuou = true; n.cobre = null;
    n.recuada = {destino, perigo:{x:perigo.x, z:perigo.z, y:perigo.y || 0}, rival:a.chave, longe:precisa};
    (S.reforcoDeBriga ||= {})[n.fac] = S.tempo + N.perde.espera;
    NPCs.fala(S, n, um(['Tamo perdendo! Vou buscar reforço!', 'Segura aí que eu vou chamar mais gente!', 'Não dá! Preciso de reforço!']), 2.4, 'grito');
    return true;
  }
  function chamar(S, n, w){
    const R = n.recuada;
    NPCs.fala(S, n, n.radio ? '📻 Estamos perdendo aqui! Manda reforço!' : 'AQUI! PRECISO DE GENTE, AGORA!', 3, n.radio ? 'radio' : 'grito');
    if (!n.radio) w.barulho(n, 20);
    S.reforcos.push({fac:n.fac, onde:R.perigo, quando:S.tempo + N.perde.reforco, briga:true, rival:R.rival});
    evento(S, 'reforcoDeBriga', {n, fac:n.fac, seg:N.perde.reforco});
  }

  /* ---------------------------------------------------------------- a cobertura de quem atira */
  /* um ponto que esconde quem está abaixado e deixa ver o alvo de quem se levanta */
  function acharCobertura(S, n, a, w){
    const C = N.cobertura; let melhor = null, custo = 1e9;
    for (const r of C.raios) for (let k = 0; k < 14; k++){
      const g = k / 14 * 6.283 + n.id, q = {x:n.x + Math.sin(g) * r, z:n.z + Math.cos(g) * r, y:0};
      const d = dist(q, a); if (d < C.perto || d > C.longe) continue;
      const v = r + Math.abs(d - C.ideal) * .35; if (v >= custo || !w.livre(q.x, q.z)) continue;
      if (S.lista.some(o => o !== n && o.cobre && NPCs.vivo(o) && Math.hypot(o.cobre.x - q.x, o.cobre.z - q.z) < 1.1)) continue;    /* um por lugar */
      if (w.visao(a, q, .88) || !w.visao(q, a, alturaDe(a))) continue;
      custo = v; melhor = q;
    }
    return melhor;
  }
  function atirarDeCobertura(S, n, a, d, enxerga, dt, w){
    const C = N.cobertura; let c = n.cobre;
    if (c){
      /* flanquearam (te veem abaixado) ou chegaram em cima: sai e procura outra */
      if ((c.conferir = (c.conferir || 0) - dt) <= 0){ c.conferir = .5; if (d < 3.4 || c.fase !== 'ir' && c.fase !== 'espiar' && w.visao(a, n, .88)) c.fase = 'velha'; }
      if (c.fase === 'velha' || d > C.longe + 5){ n.cobre = c = null; }
    }
    if (!c){
      if (S.tempo < (n.procuraCobertura || 0)) return false;
      n.procuraCobertura = S.tempo + C.refaz;
      const q = acharCobertura(S, n, a, w); if (!q) return false;
      c = n.cobre = {x:q.x, z:q.z, fase:'ir', t:0, conferir:.4};
      if (!n.balao && Math.random() < .5) NPCs.fala(S, n, um(['Vou pra cobertura!', 'Me cubram!', 'Atiro daqui!']), 1.4, 'voz');
    }
    const para = rumoAte(n, a);
    if (c.fase === 'ir'){
      if (dist(n, c) < .35){ c.fase = 'abaixado'; c.t = entre(C.abaixado); }
      else { n.correndo = true; NPCs.andar(S, n, c, C.correr, dt, w); if ((c.t += dt) > 6) n.cobre = null; }
      return true;
    }
    NPCs.girar(n, para, 5, dt);
    if (c.fase === 'abaixado'){
      n.agachado = true;
      if ((c.t -= dt) <= 0){ c.fase = 'espiar'; c.t = C.espia; }
      return true;
    }
    /* de pé, procurando o tiro */
    if (n.descanso <= 0 && enxerga && Math.abs(Math.atan2(Math.sin(para - n.rumo), Math.cos(para - n.rumo))) < .25){
      c.fase = 'abaixado'; c.t = entre(C.abaixado) + .3; NPCs.muda(n, 'mirando', NPCs.N.mira * .85); return true;
    }
    if ((c.t -= dt) <= 0){ if (!enxerga) n.cobre = null; else { c.fase = 'abaixado'; c.t = .6; } }
    return true;
  }

  /* ---------------------------------------------------------------- um de cada vez */
  function temVez(S, n, a){
    const chave = n.fac + '>' + a.npc.fac, V = (S.vez ||= {}), v = V[chave], h = v && porId(S, v.id);
    /* quem já está no meio do golpe termina antes de passar a vez */
    const batendo = h && ['preparando', 'atacando'].includes(h.estado);
    const vale = h && dePe(h) && DE_LUTA.includes(h.estado) && (batendo || S.tempo < v.ate) && h.alvo && !armado(h) && dist(h, n) < 20;
    if (vale) return h === n;
    const fila = S.lista.filter(o => o.fac === n.fac && dePe(o) && DE_LUTA.includes(o.estado) && !armado(o) && S.tempo >= (o.semVezAte || 0) && porId(S, +String(o.alvo).slice(1))?.fac === a.npc.fac);
    if (h && fila.length > 1) h.semVezAte = S.tempo + N.vez.descansa;
    const quem = fila.filter(o => o !== h || fila.length === 1).sort((x, y) => dist(x, porId(S, +String(x.alvo).slice(1)) || a) - dist(y, porId(S, +String(y.alvo).slice(1)) || a))[0] || n;
    V[chave] = {id:quem.id, ate:S.tempo + entre(N.vez.dura), golpes:0};
    if (quem !== h && !quem.balao && Math.random() < .55) NPCs.fala(S, quem, um(['Deixa comigo!', 'Agora sou eu!', 'Minha vez!']), 1.2, 'voz');
    return quem === n;
  }
  /* outro do grupo já está com a vez contra o mesmo lado? (quem se defende de quem veio para cima não conta) */
  function foraDaVez(S, n, a){
    const v = S.vez?.[n.fac + '>' + a.npc.fac], h = v && porId(S, v.id);
    return !!h && h !== n && ['preparando', 'atacando'].includes(h.estado) && !(a.npc.alvo === 'n' + n.id && dist(n, a) < 1.2);
  }
  /* cada golpe conta; depois de dois ele recua e passa a vez */
  function golpeou(S, n){
    for (const v of Object.values(S.vez || {})) if (v.id === n.id && ++v.golpes >= N.vez.golpes) v.ate = S.tempo + .5;
  }
  /* esperando a vez: roda em volta, de guarda, encarando */
  function esperarVez(S, n, a, d, dt, w){
    const quem = a.npc;
    if (d < 1.15 && quem.alvo === 'n' + n.id && ['preparando', 'atacando'].includes(quem.estado)) return false;     /* vieram para cima dele: se defende */
    const base = ((n.id * 2.4) % 6.283) + Math.sin(S.tempo * .35 + n.id) * .5, r = N.vez.roda;
    const q = {x:a.x + Math.sin(base) * r, z:a.z + Math.cos(base) * r, y:a.y || 0}, para = rumoAte(n, a);
    if (dist(n, q) > .45 && w.livre(q.x, q.z)) NPCs.andar(S, n, q, d > r + 2 ? NPCs.N.correr * .8 : NPCs.N.andar * .75, dt, w, d < r + 1.5 ? para : undefined);
    else NPCs.girar(n, para, 5, dt);
    return true;
  }

  /* ---------------------------------------------------------------- granada de luz e armadilha */
  function tentarGranada(S, n, a, d, enxerga){
    const G = N.granada;
    if (!n.granadas || a.zumbi || a.drone || !enxerga || d < G.de || d > G.ate) return false;
    if (n.granadaEm === undefined){ n.granadaEm = S.tempo + entre(G.primeira); return false; }
    if (S.tempo < n.granadaEm || a.chave === 'eu' && voceCego(S)) return false;
    if (S.lista.some(o => o !== n && NPCs.vivo(o) && o.fac === n.fac && dist(o, a) < G.aliadoLonge)) return false;        /* tem dos dele perto do alvo */
    if (S.lista.some(o => o.estado === 'lancando' && o.fac === n.fac)) return false;
    NPCs.muda(n, 'lancando', G.prepara); if (n.estado !== 'lancando') return false;
    n.lance = {x:a.x, z:a.z, y:a.y || 0, solto:false}; n.granadaEm = S.tempo + entre(G.pausa);
    NPCs.fala(S, n, um(['Granada! Fecha o olho!', 'Luz neles!', 'Cuidado com o clarão!']), 1.8, 'grito');
    return true;
  }
  function tentarArmadilha(S, n, a, d, w){
    const A = N.armar;
    if (!w.porArmadilha || !(n.minas || n.minasDeBriga) || a.zumbi || a.drone || d < A.de || d > A.ate) return false;
    if (n.armaEm === undefined){ n.armaEm = S.tempo + 1 + Math.random() * 4; return false; }
    if (S.tempo < n.armaEm) return false;
    n.armaEm = S.tempo + entre(A.pausa);
    const g = rumoAte(n, a), q = {x:n.x + Math.sin(g) * A.naFrente, z:n.z + Math.cos(g) * A.naFrente, y:n.y || 0, rumo:g};
    if ((n.y || 0) > .6 || !w.livre(q.x, q.z) || w.passaReto && !w.passaReto(n, q)) return false;
    NPCs.muda(n, 'armando', A.prepara); if (n.estado !== 'armando') return false;
    n.arapuca = q; NPCs.fala(S, n, um(['Vou plantar uma aqui!', 'Segura que eu armo uma!']), 1.6, 'voz');
    return true;
  }

  /* ---------------------------------------------------------------- executar quem está cego */
  const jaPegaram = (S, chave, n) => S.lista.some(o => o !== n && NPCs.vivo(o) && o.execucao?.chave === chave && (o.estado === 'executando' || o.estado === 'combate'));
  function alvoCego(S, n, w){
    const X = N.executar;
    const o = S.lista.filter(o => o.estado === 'cego' && NPCs.vivo(o) && NPCs.inimigos(S, n, {...o, rendido:false}) && dist(o, n) < X.vista && Math.abs((o.y || 0) - (n.y || 0)) < .8 && !jaPegaram(S, 'n' + o.id, n)).sort((a, b) => dist(a, n) - dist(b, n))[0];
    if (o) return {chave:'n' + o.id, o};
    const j = w.jogador;
    if (voceCego(S) && !j.morto && j.ativo && NPCs.relacaoDe(S, n) === 'hostil' && !NPCs.enganado(S, n) && dist(j, n) < X.vista && !jaPegaram(S, 'eu', n)) return {chave:'eu', o:j};
    return null;
  }
  function irExecutar(S, n, dt, w){
    const c = alvoCego(S, n, w);
    if (!c){ n.execucao = null; return false; }
    if (!n.execucao && !n.balao) NPCs.fala(S, n, um(['Tá cego! É agora!', 'Não tá vendo nada. Deixa comigo!']), 1.6, 'voz');
    n.execucao = {chave:c.chave, feito:false};
    const d = dist(n, c.o);
    if (d > N.executar.chega){ n.correndo = d > 3; NPCs.andar(S, n, c.o, d > 3 ? NPCs.N.correr * .8 : NPCs.N.andar, dt, w); return true; }
    if (Math.abs(Math.atan2(Math.sin(rumoAte(n, c.o) - n.rumo), Math.cos(rumoAte(n, c.o) - n.rumo))) > .5){ NPCs.girar(n, rumoAte(n, c.o), 7, dt); return true; }
    const emVoce = c.chave === 'eu';
    NPCs.muda(n, 'executando', emVoce ? N.executar.emVoce.dura : N.executar.dura); if (n.estado !== 'executando') return false;
    n.execucao = {chave:c.chave, feito:false, comArma:armado(n)};
    if (!emVoce){
      const v = c.o;
      v.estado = 'execucao'; v.tempo = 0; v.vel = 0; v.balao = null; v.vitimaDe = n.id; v.cego = v.cego || null; v.rumo = rumoAte(v, n);
    } else evento(S, 'vaoTeExecutar', {n});
    return true;
  }
  function soltarVitima(S, n){
    const v = S.lista.find(o => o.vitimaDe === n.id);
    if (!v) return;
    v.vitimaDe = null;
    if (NPCs.vivo(v) && v.estado === 'execucao'){ v.estado = v.cego ? 'cego' : 'combate'; v.tempo = 0; }
  }
  /* quem estava sendo segurado por alguém que caiu ou apanhou fica livre */
  function conferirVitimas(S){
    for (const v of S.lista) if (v.vitimaDe){
      const n = porId(S, v.vitimaDe);
      if (!n || !NPCs.vivo(n) || n.estado !== 'executando') soltarVitima(S, {id:v.vitimaDe});
    }
  }

  /* ---------------------------------------------------------------- a decisão dentro da luta. true = já resolveu o quadro */
  function combate(S, n, a, d, enxerga, dt, w){
    if (tentarRecuar(S, n, a, w)) return true;
    if (!n.contraZumbi && irExecutar(S, n, dt, w)) return true;
    if (a.zumbi || a.drone) return false;
    if (tentarGranada(S, n, a, d, enxerga)) return true;
    if (armado(n)){
      if (n.cobre?.fase === 'abaixado' && tentarArmadilha(S, n, a, d, w)) return true;
      return atirarDeCobertura(S, n, a, d, enxerga, dt, w);
    }
    n.cobre = null;
    if (a.npc && !temVez(S, n, a)){
      if (tentarArmadilha(S, n, a, d, w)) return true;
      return esperarVez(S, n, a, d, dt, w);
    }
    if (d > 6 && tentarArmadilha(S, n, a, d, w)) return true;
    return false;
  }

  /* os estados novos */
  function pensar(S, n, dt, w){
    if (n.estado === 'lancando'){
      const L = n.lance; if (!L){ NPCs.muda(n, 'combate'); return; }
      NPCs.girar(n, rumoAte(n, L), 8, dt);
      if (!L.solto && n.tempo >= N.granada.solta){ L.solto = true; n.granadas = Math.max(0, n.granadas - 1); w.lancarGranada?.(n, L); }
      if (n.tempo >= n.dura){ n.lance = null; NPCs.muda(n, 'combate'); n.descanso = .9; }
      return;
    }
    if (n.estado === 'armando'){
      const q = n.arapuca; if (!q){ NPCs.muda(n, 'combate'); return; }
      NPCs.girar(n, q.rumo, 8, dt); n.agachado = true;
      if (n.tempo >= n.dura){ w.porArmadilha?.(n, q); if (n.minasDeBriga > 0) n.minasDeBriga--; n.arapuca = null; NPCs.muda(n, 'combate'); }
      return;
    }
    if (n.estado === 'recuando'){
      const R = n.recuada; if (!R){ NPCs.muda(n, 'combate'); return; }
      n.correndo = true;
      const d = NPCs.andar(S, n, R.destino, NPCs.N.correr, dt, w), seguro = dist(n, R.perigo) >= R.longe && !S.lista.some(o => dePe(o) && NPCs.inimigos(S, n, o) && dist(o, n) < 6);
      if (n.tempo > 1.4 && (seguro || d < .6 || n.tempo > N.perde.maximo)){
        chamar(S, n, w); n.recuada = null; n.abrigo = {x:n.x, z:n.z}; n.ultimo = {...R.perigo, t:S.tempo}; n.alvo = R.rival;
        NPCs.muda(n, 'abrigado');
      }
      return;
    }
    if (n.estado === 'executando'){
      const X = n.execucao; if (!X){ soltarVitima(S, n); NPCs.muda(n, 'combate'); return; }
      const emVoce = X.chave === 'eu', E = emVoce ? N.executar.emVoce : N.executar;
      if (emVoce){
        const j = w.jogador; NPCs.girar(n, rumoAte(n, j), 6, dt);
        /* dá para escapar: saindo de perto, esquivando ou acertando ele antes do golpe */
        if (!X.feito && (dist(n, j) > E.foge || w.voceEsquivou?.() || j.morto)){ n.execucao = null; NPCs.fala(S, n, 'Volta aqui!', 1.2, 'voz'); NPCs.muda(n, 'combate'); n.descanso = .7; return; }
        if (!X.feito && n.tempo >= E.golpe){ X.feito = true; euCego = -1; evento(S, 'golpeFinal', {n, arma:X.comArma ? 'tiro' : 'corpo'}); w.executarVoce?.(n, E.dano); }
      } else {
        const v = porId(S, +X.chave.slice(1));
        if (!v || v.vitimaDe !== n.id){ n.execucao = null; NPCs.muda(n, 'combate'); return; }
        NPCs.girar(n, rumoAte(n, v), 8, dt); v.rumo = rumoAte(v, n); v.tempo = n.tempo;
        const q = {x:v.x - Math.sin(rumoAte(n, v)) * .72, z:v.z - Math.cos(rumoAte(n, v)) * .72};
        if (w.livre(q.x, q.z)){ n.x += (q.x - n.x) * Math.min(1, dt * 7); n.z += (q.z - n.z) * Math.min(1, dt * 7); }
        n.vel = 0;
        if (!X.feito && n.tempo >= E.golpe){
          X.feito = true; v.vitimaDe = null; v.cego = null; v.estado = 'combate';
          evento(S, 'golpeFinal', {n, alvo:v, arma:X.comArma ? 'tiro' : 'corpo'});
          if (X.comArma){ n.municao = Math.max(0, n.municao - 1); w.barulho(n, NPCs.N.ouveTiro); }
          v.impulso = {dir:[Math.sin(n.rumo), -.05, Math.cos(n.rumo)], forca:1.6};
          NPCs.ferir(S, v, 999, 'cabeca', n, w);
        }
      }
      if (n.tempo >= n.dura){ soltarVitima(S, n); n.execucao = null; NPCs.muda(n, 'combate'); n.descanso = .8; }
    }
  }

  /* ---------------------------------------------------------------- as animações. b = {rot, parado, mexe, em, suave} */
  function pose(n, b){
    const e = n.estado, t = n.tempo;
    if (e === 'lancando'){
      /* recua o braço para trás do ombro e arremessa por cima, o corpo girando junto */
      const solta = N.granada.solta, arma = b.suave(t / (solta * .85)) * (1 - b.suave((t - solta + .06) / .14)), vai = b.suave((t - solta + .06) / .14) * (1 - b.suave((t - solta - .14) / .25));
      let rot = b.em(b.rot, {torax:[-.14, -.55, 0], cabeca:[-.06, .4], braco_d:[-2.35, 0, -.75], antebraco_d:[-1.7], braco_e:[-1.35, 0, .3], antebraco_e:[-.3], coxa_e:[-.45], canela_e:[.35], coxa_d:[.3], canela_d:[.35]}, arma);
      rot = b.em(rot, {torax:[.42, .5, 0], cabeca:[-.2, -.2], braco_d:[-1.45, 0, .18], antebraco_d:[-.12], braco_e:[-.2, 0, .5], antebraco_e:[-.8], coxa_e:[-.6], canela_e:[.65], coxa_d:[.42], canela_d:[.2]}, vai);
      return {rot, jeito:'andando', pressa:26, semArma:true};
    }
    if (e === 'armando'){
      const k = b.suave(t / .3) * (1 - b.suave((t - n.dura + .25) / .25)), a = Math.sin(t * 9);
      return {rot:b.em(b.parado, {torax:[.66, 0], cabeca:[.06, Math.sin(t * 2.1) * .35], coxa_d:[-1.35, 0, -.12], canela_d:[1.95], coxa_e:[-.72, 0, .12], canela_e:[1.82], braco_d:[-1.08 + a * .2, 0, .1], antebraco_d:[-.52], braco_e:[-1.08 - a * .2, 0, -.1], antebraco_e:[-.52]}, k), jeito:'andando', pressa:12, semArma:true};
    }
    if (e === 'recuando'){
      /* correndo, olhando para trás de vez em quando */
      const olha = Math.max(0, Math.sin(t * 2.6)) ** 3;
      return {rot:b.em(b.rot, {torax:[.24, olha * .45], cabeca:[-.1, olha * 1.05]}, b.suave(t / .3)), jeito:'andando', pressa:16};
    }
    if (e === 'executando'){
      const X = n.execucao || {}, golpe = X.chave === 'eu' ? N.executar.emVoce.golpe : N.executar.golpe, u = b.suave(t / .45);
      const ergue = b.suave((t - .5) / (golpe - .62)), bate = b.suave((t - golpe + .12) / .12), volta = b.suave((t - golpe - .2) / .35);
      let rot = b.em(b.rot, {torax:[.2, -.2], cabeca:[.22, .1], braco_e:[-1.42, 0, .12], antebraco_e:[-.35], mao_e:[-.4], coxa_e:[-.4], canela_e:[.4], coxa_d:[.28], canela_d:[.32]}, u * (1 - volta));
      rot = X.comArma
        ? b.em(rot, {torax:[.14, -.3], braco_d:[-1.32 - bate * -.14, 0, .08], antebraco_d:[-.06], cabeca:[.2, .2]}, ergue * (1 - volta))
        : b.em(b.em(rot, {torax:[-.1, -.5], braco_d:[-2.65, 0, -.45], antebraco_d:[-1.55]}, ergue * (1 - bate)), {torax:[.55, .3], cabeca:[.2, -.1], braco_d:[-1.15, 0, .2], antebraco_d:[-.18]}, bate * (1 - volta));
      return {rot, jeito:'andando', pressa:24, semArma:t < .35 && !X.comArma};
    }
    if (e === 'execucao' && n.vitimaDe){
      /* de joelhos, as mãos tentando segurar o braço de quem o agarrou; no golpe, o corpo amolece */
      const treme = Math.sin(t * 15) * .06, k = b.suave(t / .55);
      return {rot:b.em(b.parado, {torax:[-.12 + treme, treme * 2, treme], cabeca:[-.42, treme * 3], braco_d:[-1.55, 0, .3 + treme], antebraco_d:[-1.35], braco_e:[-1.4, 0, -.3 - treme], antebraco_e:[-1.5],
        coxa_d:[-1.45 * k, 0, -.14], canela_d:[1.6 * k], coxa_e:[-.25 * k, 0, .14], canela_e:[1.75 * k]}, 1), jeito:'andando', pressa:11, apoio:t > .3 ? 'joelho' : undefined, semArma:true};
    }
    if (e === 'combate' && n.agachado){
      /* atrás da cobertura: abaixado, a cabeça atenta */
      return {rot:b.em(b.rot, {torax:[.56, Math.sin(t * 1.7) * .12], cabeca:[-.46, Math.sin(t * 2.4) * .32], coxa_d:[-1.35, 0, -.12], canela_d:[1.95], coxa_e:[-.75, 0, .12], canela_e:[1.85], ...(n.arma === 'pistola' ? {braco_d:[-.95, 0, .05], antebraco_d:[-1.55], braco_e:[-.9, 0, -.25], antebraco_e:[-1.6]} : {})}, 1), jeito:'andando', pressa:13};
    }
    return null;
  }

  return {N, ESTADOS, equipar, combate, executar:irExecutar, foraDaVez, pensar, pose, golpeou, conferirVitimas, cegarVoce, voceCego, placar, acharCobertura, zerar(){ euCego = -1; }};
})();
