/* Multiplayer, etapa 2: o mundo é um só. Zumbis, portas, janelas, tábuas, montes de madeira e armadilhas.
   O ANFITRIÃO (o jogador mais antigo da sala) calcula os zumbis e as armadilhas e conta para os outros 10 vezes por segundo.
   Cada um continua dono do próprio sobrevivente: quando um zumbi ataca, quem decide defesa e agarrão é o aparelho do atacado.
   Portas, tábuas, madeira e armadilhas colocadas: quem mexe avisa. Carregado depois de multijogador.js. */
const MultiMundo = (() => {
  if (typeof Multijogador !== 'object' || !(typeof Cena === 'object' && Cena.ativa)) return null;
  const POR_SEGUNDO = 10;
  const ESTADOS = ['vagando', 'alerta', 'perseguindo', 'preparando', 'atacando', 'recuperando', 'agarrando', 'cambaleando', 'caido', 'levantando', 'morrendo', 'morto', 'batendo', 'pulando', 'atraido', 'procurando'];
  const sombras = new Map();                     /* anfitrião: o que se sabe do corpo de cada colega */
  let relogio = 0, seqZumbi = 0, seqArm = 0, eraAnfitriao = false, agarrado = null;
  let vaosVistos = [], pilhasVistas = [], armsVistas = new Map();

  const sala = () => Multijogador.estado();
  const naSala = () => sala().eu !== null;
  const anfitriao = () => naSala() ? Math.min(sala().eu, ...sala().colegas.keys()) : null;
  const souAnfitriao = () => naSala() && anfitriao() === sala().eu;
  const mundo = () => Arena.mundo();
  const num = (v, a = -1000, b = 1000) => typeof v === 'number' && isFinite(v) && v >= a && v <= b;
  const r2 = v => Math.round(v * 100) / 100;
  const zumbiDe = rid => mundo().zumbis.find(z => z.rid === rid) || null;
  const avisar = (d, para) => Multijogador.evento(d, para);

  /* ---------------------------------------------------------------- portas, janelas, tábuas e madeira */
  const aberturas = () => Cena.abrigo().aberturas, pilhas = () => Cena.abrigo().pilhas, armas = () => Cena.armadilhas();
  const retratoDoVao = o => [o.aberta ? 1 : 0, o.quebrada ? 1 : 0, o.vida, o.vidro, o.tabuas];
  function porVao(i, v){
    const o = aberturas()[i]; if (!o || !Array.isArray(v) || v.length !== 5 || !v.every(x => num(x, 0, 99))) return;
    if (o.tabuas !== v[4] || o.vida !== v[2]) o.tremeu = .2;
    Object.assign(o, {aberta:!!v[0], quebrada:!!v[1], vida:v[2], vidro:v[3], tabuas:v[4]});
    Cena.abrigo().atualizar(o); vaosVistos[i] = retratoDoVao(o).join();
  }
  function porArmadilha(d){
    if (!d || !Object.hasOwn(Armadilhas.TIPOS, d.tipo) || typeof d.uid !== 'string' || d.uid.length > 16) return;
    if (![d.x, d.y, d.z, d.rumo].every(v => num(v)) || armas().itens.some(i => i.uid === d.uid) || armas().itens.length > 60) return;
    const item = {uid:d.uid, tipo:d.tipo, x:d.x, y:d.y, z:d.z, rumo:d.rumo, t:num(d.t, 0, 99) ? d.t : 0, estado:['armando', 'pronta', 'disparada', 'gasta', 'voando', 'caida', 'tocando', 'muda'].includes(d.estado) ? d.estado : 'armando',
      usos:num(d.usos, 0, 20) ? d.usos : Armadilhas.TIPOS[d.tipo].usos || 0, passou:new Map(), lado:new Map(), vx:num(d.vx, -30, 30) ? d.vx : 0, vy:num(d.vy, -30, 30) ? d.vy : 0, vz:num(d.vz, -30, 30) ? d.vz : 0, giro:0, toque:0};
    armas().itens.push(item); armsVistas.set(item.uid, item.estado + '|' + item.usos);
  }
  const fichaDaArmadilha = i => ({uid:i.uid, tipo:i.tipo, x:r2(i.x), y:r2(i.y), z:r2(i.z), rumo:r2(i.rumo), t:r2(i.t), estado:i.estado, usos:i.usos || 0, vx:r2(i.vx || 0), vy:r2(i.vy || 0), vz:r2(i.vz || 0)});
  /* guarda como está agora, sem avisar ninguém (para só avisar o que mudar daqui em diante) */
  function fotografar(){
    vaosVistos = aberturas().map(o => retratoDoVao(o).join()); pilhasVistas = pilhas().map(p => p.pega);
    armsVistas = new Map(armas().itens.map(i => [i.uid || (i.uid = sala().eu + '-' + (++seqArm)), i.estado + '|' + (i.usos || 0)]));
  }
  function contarMudancas(){
    aberturas().forEach((o, i) => { const agora = retratoDoVao(o).join(); if (agora !== vaosVistos[i]){ vaosVistos[i] = agora; avisar({tipo:'vao', i, v:retratoDoVao(o)}); } });
    pilhas().forEach((p, i) => { if (p.pega !== pilhasVistas[i]){ pilhasVistas[i] = p.pega; avisar({tipo:'pilha', i, pega:p.pega ? 1 : 0}); } });
    const presentes = new Set();
    for (const i of armas().itens){
      if (!i.uid){ i.uid = sala().eu + '-' + (++seqArm); armsVistas.set(i.uid, i.estado + '|' + (i.usos || 0)); avisar({tipo:'armNova', item:fichaDaArmadilha(i)}); }
      presentes.add(i.uid);
      const agora = i.estado + '|' + (i.usos || 0);
      if (armsVistas.get(i.uid) !== agora){ armsVistas.set(i.uid, agora); if (souAnfitriao() && (i.estado === 'disparada' || i.estado === 'gasta' || Armadilhas.familia(i.tipo) === 'tabua')) avisar({tipo:'armEstado', uid:i.uid, estado:i.estado, usos:i.usos || 0}); }
    }
    for (const uid of [...armsVistas.keys()]) if (!presentes.has(uid)){ armsVistas.delete(uid); avisar({tipo:'armFora', uid}); }
  }
  const mundoInteiro = () => ({tipo:'mundo', vaos:aberturas().map(retratoDoVao), pilhas:pilhas().map(p => p.pega ? 1 : 0), arms:armas().itens.slice(0, 40).map(i => (i.uid || (i.uid = sala().eu + '-' + (++seqArm)), fichaDaArmadilha(i)))});

  /* ---------------------------------------------------------------- zumbis: o anfitrião conta, os outros copiam */
  function listaDeZumbis(){
    return mundo().zumbis.slice(0, 24).map(z => {
      if (!z.rid) z.rid = sala().eu * 100000 + (++seqZumbi);
      return [z.rid, z.tipo, z.modelo, r2(z.semente), r2(z.x), r2(z.z), r2(z.rumo), ESTADOS.indexOf(z.estado), r2(z.tempo), r2(z.dura || 0), r2(z.vel), Math.round(z.vida),
        (z.rastejando ? 1 : 0) | (z.semBraco ? 2 : 0) | (z.paraFrente ? 4 : 0) | (z.agarrao ? 8 : 0), r2(z.alto || 0), z.alvo ?? 0, r2(z.travado || 0), r2(z.lento || 0)];
    });
  }
  function copiarZumbis(lista){
    if (!Array.isArray(lista) || lista.length > 24) return;
    const m = mundo(), antigos = new Map(m.zumbis.map(z => [z.rid, z])), novos = [], morreram = [];
    for (const a of lista){
      if (!Array.isArray(a) || a.length !== 17 || !Object.hasOwn(Combate.TIPOS, a[1]) || !ESTADOS[a[7]] || ![a[0], a[3], a[4], a[5], a[6], a[8], a[9], a[10], a[11], a[12], a[13], a[14], a[15], a[16]].every(v => num(v, -1e9, 1e9))) continue;
      const [rid, tipo, modelo, semente, x, zz, rumo, nEstado, tempo, dura, vel, vida, marcas, alto, alvo, travado, lento] = a, estado = ESTADOS[nEstado];
      let z = antigos.get(rid);
      if (!z){ z = Combate.novoZumbi(tipo, x, zz, rumo, Math.max(0, Math.min(.999, semente))); z.rid = rid; z.estado = estado; if (z.t.modelos.includes(modelo)) z.modelo = modelo; z.vida = vida; }
      z.chega = {x, z:zz, rumo};
      const comigo = m.jog.agarrado?.z === z, eraVivo = Combate.vivo(z);
      if (!comigo || estado === 'morrendo' || estado === 'morto'){
        /* o anfitrião ainda acha que ele me segura, mas eu já me soltei: não volta a agarrar */
        const final_ = estado === 'agarrando' && alvo === sala().eu ? 'cambaleando' : estado;
        if (z.estado !== final_){ z.estado = final_; z.tempo = tempo; z.acertou = false; } else if (Math.abs(z.tempo - tempo) > .3) z.tempo = tempo;
        z.dura = dura;
        if (z.estado === 'agarrando' && !z.preso) z.preso = {etapa:2, puxao:0, mordendo:0, noChao:false};
      }
      if (vida < z.vida - .5){ z.pisca = .12; z.reacao.vx -= 2.5; }
      Object.assign(z, {vida, vel, alto, alvo, travado, lento, rastejando:!!(marcas & 1), semBraco:!!(marcas & 2), paraFrente:!!(marcas & 4), agarrao:!!(marcas & 8)});
      if (eraVivo && !Combate.vivo(z)){ m.abatidos++; morreram.push(z); }
      novos.push(z);
    }
    if (m.jog.agarrado && !novos.includes(m.jog.agarrado.z)) m.jog.agarrado = null;
    m.zumbis.splice(0, m.zumbis.length, ...novos);
    if (morreram.length) Arena.contarEventos(morreram.map(z => ({tipo:'morreu', z})));
  }

  /* ---------------------------------------------------------------- a cada quadro */
  function sombra(id){
    let s = sombras.get(id);
    if (!s) sombras.set(id, s = {remoto:id, vida:100, morto:false, agarrado:null, defendendo:false, tDefesa:9, esquiva:0, esquivaPausa:0, levantando:0, atordoado:0, folego:100, folegoMax:100, doenca:0, infectado:false, mordidas:0, agarroes:0, semGasto:9, empurrao:0, ferimentos:[]});
    return s;
  }
  /* antes do passo do combate: quem são os outros sobreviventes e quem calcula os zumbis */
  function antesDoPasso(m, dt){
    if (!naSala()){ if (m.remotos || m.espelho){ m.remotos = null; m.espelho = false; assumir(m); } return; }
    const chefe = souAnfitriao();
    m.eu = sala().eu; m.espelho = !chefe;
    if (chefe && !eraAnfitriao) assumir(m);
    eraAnfitriao = chefe;
    if (!chefe){ m.remotos = null; return; }
    m.remotos = [...sala().colegas.values()].filter(c => c.agora?.pos).map(c => {
      const p = c.agora.pos, s = sombra(c.id);
      s.vida = c.agora.vida; s.morto = c.agora.morto || !p.jogando;
      if (s.agarrado && (!Combate.vivo(s.agarrado.z) || s.morto)) s.agarrado = null;
      if (p.correndo && Math.random() < dt * 2) Combate.barulho(m, {x:p.x, z:p.z}, 9);
      return {id:c.id, p:{x:p.x, z:p.z, y:p.y, alto:p.y > .8, rumo:p.rumo, defendendo:false, correndo:p.correndo, andando:p.andando}, jog:s};
    });
  }
  /* passei a calcular os zumbis (o anfitrião saiu, ou saí da sala): eles continuam de onde estão */
  function assumir(m){
    sombras.clear();
    for (const z of m.zumbis){
      delete z.chega;
      if (z.estado === 'agarrando' && m.jog.agarrado?.z !== z) Combate.muda(z, 'cambaleando', 1);
      if (z.estado === 'batendo' && !z.barreira || z.estado === 'pulando' && !z.salto || z.estado === 'atraido' && !z.isca) Combate.muda(z, 'perseguindo');
    }
  }
  function quadro(dt){
    if (!naSala()){ agarrado = null; return; }
    const m = mundo();
    contarMudancas();
    if (souAnfitriao()){
      relogio -= dt; if (relogio <= 0){ relogio = 1 / POR_SEGUNDO; avisar({tipo:'zumbis', l:listaDeZumbis()}); }
    }
    /* conto ao anfitrião quando um zumbi me agarra e quando me solto */
    const agora = m.jog.agarrado?.z.rid ?? null;
    if (agora !== agarrado){
      if (!souAnfitriao()){
        if (agarrado !== null){ const z = zumbiDe(agarrado); avisar({tipo:'zsolto', z:agarrado, estado:z && z.estado !== 'agarrando' ? z.estado : 'cambaleando', dura:z?.dura || 1.2}, anfitriao()); }
        if (agora !== null) avisar({tipo:'zagarrou', z:agora}, anfitriao());
      }
      agarrado = agora;
    }
  }

  /* ---------------------------------------------------------------- o que os outros contam */
  function doColega(c, d){
    const m = mundo(), doChefe = c.id === anfitriao(), chefe = souAnfitriao();
    switch (d.tipo){
      case 'zumbis': if (doChefe && !chefe) copiarZumbis(d.l); return true;
      case 'mundo':
        if (!doChefe) return true;
        d.vaos?.forEach?.((v, i) => porVao(i, v)); d.pilhas?.forEach?.((p, i) => { if (pilhas()[i]){ pilhas()[i].pega = !!p; pilhasVistas[i] = !!p; } });
        if (Array.isArray(d.arms)) d.arms.slice(0, 40).forEach(porArmadilha);
        return true;
      case 'vao': if (num(d.i, 0, 99)) porVao(d.i, d.v); return true;
      case 'pilha': { const p = pilhas()[d.i]; if (p){ p.pega = !!d.pega; pilhasVistas[d.i] = p.pega; } return true; }
      case 'armNova': porArmadilha(d.item); return true;
      case 'armFora': { const k = armas().itens.findIndex(i => i.uid === d.uid); if (k >= 0) armas().itens.splice(k, 1); armsVistas.delete(d.uid); return true; }
      case 'armEstado': { const i = armas().itens.find(x => x.uid === d.uid); if (i && doChefe && ['pronta', 'disparada', 'gasta', 'armando'].includes(d.estado) && num(d.usos, 0, 20)){ i.estado = d.estado; i.usos = d.usos; armsVistas.set(i.uid, i.estado + '|' + i.usos); } return true; }
      case 'armEv': if (doChefe && d.ev) eventoDeArmadilhaRemoto(d.ev); return true;
      case 'zbarreira': { if (!doChefe) return true; const o = aberturas()[d.i], r = d.res; if (o && r && ['vidro', 'tabuas', 'porta', 'nada'].includes(r.alvo)) Arena.mostrarBarreira(o, {alvo:r.alvo, dano:num(r.dano, 0, 99) ? r.dano : 0, resta:num(r.resta, 0, 99) ? r.resta : 0, caiu:!!r.caiu}); return true; }
      case 'zataque': {
        if (!doChefe || chefe) return true;
        const z = zumbiDe(d.z); if (!z || !Combate.vivo(z)) return true;
        const antes = z.estado; Arena.ataqueDeZumbi(z);
        /* defendi na hora: ele cambaleia também no jogo do anfitrião */
        if (z.estado === 'cambaleando' && antes !== 'cambaleando') avisar({tipo:'zsolto', z:z.rid, estado:'cambaleando', dura:z.dura}, anfitriao());
        return true;
      }
    }
    if (!chefe) return ['zdano', 'zempurra', 'zpisa', 'zagarrou', 'zsolto', 'zpede'].includes(d.tipo);
    /* daqui para baixo, só o anfitrião: pedidos dos colegas sobre os zumbis */
    if (d.tipo === 'zpede'){
      const tipos = Array.isArray(d.tipos) ? d.tipos.filter(t => Object.hasOwn(Combate.TIPOS, t)).slice(0, 8) : [];
      if (d.o === 'tirar') Arena.tirarZumbis(); else if (d.o === 'soltar') Arena.soltar(tipos); else if (d.o === 'casa') Arena.naCasa(tipos);
      return true;
    }
    const s = sombra(c.id), pos = c.agora?.pos;
    if (d.tipo === 'zempurra' || d.tipo === 'zpisa'){
      if (!pos) return true;
      const corpo = {...s, folego:100, empurrao:0, agarrado:null, levantando:0, morto:false};
      Combate.comSobrevivente(m, corpo, () => (d.tipo === 'zempurra' ? Combate.empurrar : Combate.pisar)(m, {x:pos.x, z:pos.z, rumo:pos.rumo}));
      return true;
    }
    if (!['zdano', 'zagarrou', 'zsolto'].includes(d.tipo)) return false;
    const z = zumbiDe(d.z); if (!z) return true;
    if (d.tipo === 'zdano'){
      const g = d.g || {};
      if (!Combate.vivo(z) || typeof d.parte !== 'string' || !Object.hasOwn(ESTRUTURA, d.parte) || !num(g.dano, 0, 400) || !(g.arma === 'nenhum' || Object.hasOwn(ARMAS, g.arma))) return true;
      const res = Combate.comSobrevivente(m, s, () => Combate.acertar(m, z, d.parte, {arma:g.arma, dano:g.dano, forte:!!g.forte, forca:num(g.forca, 0, 2) ? g.forca : 1, derruba:false, deFrente:0, tiro:!!g.tiro}));
      if (res?.matou) z.impulso = {dir:[pos ? Math.sin(pos.rumo) : 0, .15, pos ? Math.cos(pos.rumo) : 1], forca:g.tiro ? 3.4 : 4};
    } else if (d.tipo === 'zagarrou'){
      if (!Combate.vivo(z)) return true;
      s.agarrado = {z, etapa:2, noChao:false, forca:.5}; Combate.muda(z, 'agarrando'); z.alvo = c.id; z.preso = {etapa:2, puxao:0, mordendo:0, noChao:false};
    } else {
      if (s.agarrado?.z === z) s.agarrado = null;
      if (Combate.vivo(z) && ['cambaleando', 'recuperando', 'caido', 'perseguindo'].includes(d.estado)){ Combate.muda(z, d.estado, num(d.dura, 0, 6) ? d.dura : 1.2); z.espera = 1.2; if (d.estado === 'caido') z.paraFrente = false; }
    }
    return true;
  }
  function eventoDeArmadilhaRemoto(ev){
    if (!['explodiu', 'prendeu', 'furou', 'tropecou', 'gastou'].includes(ev.tipo)) return;
    if (ev.tipo === 'explodiu'){ if (Array.isArray(ev.onde) && ev.onde.every(v => num(v))) Cena.estouroDeFora({x:ev.onde[0], z:ev.onde[1]}, num(ev.y, -1, 20) ? ev.y : 0, mundo()); return; }
    const i = armas().itens.find(x => x.uid === ev.uid), z = zumbiDe(ev.z);
    if (i && (z || ev.tipo === 'gastou')) Cena.efeitosDeArmadilha([{tipo:ev.tipo, i, z}], mundo());
  }

  /* ---------------------------------------------------------------- o que o meu jogo avisa */
  const gancho = {
    antesDoPasso, quadro, doColega, naSala, souAnfitriao,
    /* entrei numa sala que já existia: o meu mundo dá lugar ao dela */
    entreiNaSala(criei){
      sombras.clear(); agarrado = null; eraAnfitriao = false;
      if (!criei){ const m = mundo(); m.zumbis.length = 0; m.jog.agarrado = null; Armadilhas.zerar(armas()); Cena.abrigo().zerar(); }
      for (const z of mundo().zumbis) delete z.rid;
      fotografar();
    },
    chegou(id){ if (souAnfitriao()) setTimeout(() => { if (naSala()) avisar(mundoInteiro(), id); }, 150); },
    saiu(id){ sombras.delete(id); for (const z of mundo().zumbis) if (z.alvo === id){ if (z.estado === 'agarrando') Combate.muda(z, 'cambaleando', 1); z.alvo = undefined; } },
    ataqueRemoto(e){ if (e.z.rid) avisar({tipo:'zataque', z:e.z.rid}, e.quem); },
    barreira(e){ if (souAnfitriao()) avisar({tipo:'zbarreira', i:aberturas().indexOf(e.o), res:e.res}); },
    eventosDeArmadilha(lista){
      if (!naSala() || !souAnfitriao()) return;
      for (const ev of lista){
        if (ev.tipo === 'explodiu') avisar({tipo:'armEv', ev:{tipo:'explodiu', onde:[r2(ev.onde.x), r2(ev.onde.z)], y:r2(ev.y || 0)}});
        else if (['prendeu', 'furou', 'tropecou', 'gastou'].includes(ev.tipo)) avisar({tipo:'armEv', ev:{tipo:ev.tipo, uid:ev.i.uid, z:ev.z?.rid}});
      }
    },
    /* quem não é o anfitrião pede: devolve true quando o pedido foi mandado */
    acerteiZumbi(z, parte, g){ if (!naSala() || souAnfitriao() || !z.rid) return false; avisar({tipo:'zdano', z:z.rid, parte, g}, anfitriao()); return true; },
    acao(qual){ if (naSala() && !souAnfitriao()) avisar({tipo:qual}, anfitriao()); },
    pedir(o, tipos){ if (!naSala() || souAnfitriao()) return false; avisar({tipo:'zpede', o, tipos}, anfitriao()); return true; },
  };
  Multijogador.ligarMundo(gancho);
  return gancho;
})();
