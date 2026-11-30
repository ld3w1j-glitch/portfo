/* OS FORTES na cena única, no mapa do bairro (a planta está em fortes-planta.js).
   Regras pedidas pelo usuário:
   - três postos e a masmorra do chefão, que só destrava quando os três forem seus;
   - um forte é seu com TODOS os defensores derrubados e a sua bandeira hasteada no mastro;
   - tomando a masmorra, a comunidade é sua e você cria as regras de todos os NPCs da facção:
     área de atuação (demarcada andando), estranhos e rivais, armas e rádio, guarda e patrulha, trabalho e tributo.
   O jogo aguenta poucos NPCs de pé: os defensores só aparecem quando você chega perto; quem caiu continua caído.
   Cada modo (sobrevivência e criativo) guarda os próprios fortes. Números provisórios. Carregado depois de comunidade.js. */
const Fortes = (() => {
  if (typeof NPCCena !== 'object' || !NPCCena || typeof FortesPlanta !== 'object' || typeof Cena !== 'object' || !Cena.ativa) return null;
  const $ = id => document.getElementById(id);
  const el = (tag, classe, texto) => { const x = document.createElement(tag); if (classe) x.className = classe; if (texto !== undefined) x.textContent = texto; return x; };
  const P = FortesPlanta, FAC = P.FAC || 'asfalto';
  const N = {perto:46, longe:66, hastear:2.8, alcance:2.4, teto:14,
    tributo:180, base:12, rendimento:{10:1, 30:.85, 50:.65}};            /* a cada 3 min de jogo; tributo alto = eles produzem menos */
  const f = () => NPCCena.ferramentas();
  const S = () => NPCCena.estado();
  const aviso = (t, d = 2.6) => f().api.aviso(t, d);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  /* ---------------------------------------------------------------- as regras que você pode escolher */
  const RIVAIS = ['serra', 'mandu', 'tropeiros', 'safra', 'viralatas', 'mantiqueira'];
  const COMO_TRATAR = {atacar:'Atacar assim que vir', defender:'Defender a área: avisa e só ataca quem ficar', passar:'Deixar passar'};
  const REGRAS = {
    armas:{perto:'Só armas de perto', padrao:'Pistola só para quem comanda', fogo:'Pistola para todos'},
    radio:{ninguem:'Ninguém tem rádio', chefe:'Só quem comanda', todos:'Todos têm rádio'},
    vigias:{1:'1 por forte', 2:'2 por forte', 3:'3 por forte', 4:'4 por forte'},
    patrulhas:{0:'Sem patrulha', 1:'1 dupla', 2:'2 duplas'},
    producao:{combustivel:'Combustível', comida:'Comida', agua:'Água', material:'Sucata e peças'},
    tributo:{10:'10% para você (eles produzem tudo)', 30:'30% para você (produzem um pouco menos)', 50:'50% para você (produzem bem menos)'},
  };
  const ITEM = {combustivel:'combustivel', comida:'lata', agua:'agua', material:'sucata'};
  const regrasPadrao = () => ({rivais:Object.fromEntries(RIVAIS.map(r => [r, r === 'serra' ? 'atacar' : 'passar'])), armas:'padrao', radio:'chefe', reforco:true, vigias:2, patrulhas:1, drone:true, producao:'combustivel', tributo:30});

  /* ---------------------------------------------------------------- o que fica guardado */
  const CHAVE = typeof Modo === 'object' ? Modo.chave('wo-fortes') : 'wo-fortes';
  const vazio = () => ({mortos:{}, tomados:{}, dono:false, regras:regrasPadrao(), marcos:[], tamanho:0, bau:{}, fracao:0, relogio:0});
  let E = vazio();
  function ler(){
    try {
      const g = JSON.parse(localStorage.getItem(CHAVE)); if (!g || typeof g !== 'object') return;
      for (const F of P.fortes){
        if (Array.isArray(g.mortos?.[F.id])) E.mortos[F.id] = g.mortos[F.id].filter(i => Number.isInteger(i) && i >= 0 && i < F.postos.length);
        if (g.tomados?.[F.id] === true) E.tomados[F.id] = true;
      }
      E.dono = g.dono === true;
      const r = g.regras || {}, base = regrasPadrao();
      for (const k of Object.keys(REGRAS)) if (REGRAS[k][r[k]] !== undefined) base[k] = ['vigias', 'patrulhas', 'tributo'].includes(k) ? Number(r[k]) : r[k];
      for (const k of RIVAIS) if (COMO_TRATAR[r.rivais?.[k]]) base.rivais[k] = r.rivais[k];
      for (const k of ['reforco', 'drone']) if (typeof r[k] === 'boolean') base[k] = r[k];
      E.regras = base;
      const n = v => Number.isFinite(v) ? v : 0;
      if (Array.isArray(g.marcos)) E.marcos = g.marcos.filter(m => Number.isFinite(m?.x) && Number.isFinite(m?.z)).slice(0, 24).map(m => ({x:m.x, z:m.z}));
      E.tamanho = n(g.tamanho); E.fracao = n(g.fracao); E.relogio = n(g.relogio);
      for (const k of Object.values(ITEM)) if (g.bau?.[k] > 0) E.bau[k] = Math.min(999, Math.floor(g.bau[k]));
    } catch (e){}
  }
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(E)); } catch (e){} };
  ler();

  /* ---------------------------------------------------------------- a situação de cada forte */
  const postosDe = () => P.fortes.filter(x => !x.masmorra);
  const quantosPostos = () => postosDe().filter(F => E.tomados[F.id]).length;
  const liberado = F => !F.masmorra || quantosPostos() === postosDe().length;
  const faltam = F => F.postos.map((p, i) => i).filter(i => !E.mortos[F.id]?.includes(i));
  const limpo = F => !E.tomados[F.id] && liberado(F) && faltam(F).length === 0;
  const reduto = () => P.fortes.find(F => F.masmorra);
  function proximoAlvo(){
    const jog = f().api.jog, abertos = P.fortes.filter(F => !E.tomados[F.id] && liberado(F));
    return abertos.sort((a, b) => dist(a, jog) - dist(b, jog))[0] || null;
  }

  /* a área de atuação: os seus marcos (o contorno por fora deles). Sem marcos, o contorno dos quatro fortes */
  function contorno(pontos){
    const p = [...pontos].sort((a, b) => a.x - b.x || a.z - b.z); if (p.length < 3) return p;
    const vira = (o, a, b) => (a.x - o.x) * (b.z - o.z) - (a.z - o.z) * (b.x - o.x);
    const metade = lista => { const s = []; for (const q of lista){ while (s.length > 1 && vira(s[s.length - 2], s[s.length - 1], q) <= 0) s.pop(); s.push(q); } s.pop(); return s; };
    return [...metade(p), ...metade([...p].reverse())];
  }
  let areaGuardada = null;
  function area(){
    if (!areaGuardada){
      const meusMarcos = E.tamanho === (typeof MapaBairro === 'object' ? MapaBairro.MEIO : 0) && E.marcos.length >= 3;
      areaGuardada = contorno(meusMarcos ? E.marcos : P.fortes.flatMap(F => [-1, 1].flatMap(a => [-1, 1].map(b => ({x:F.x + a * (F.meio + 4), z:F.z + b * (F.meio + 4)})))));
    }
    return areaGuardada;
  }

  /* ---------------------------------------------------------------- pôr e tirar os NPCs */
  const guardas = new Map();                     /* id do forte -> Map(posto -> npc) */
  let hasteando = null, demarcando = false, patrulhaEm = 0, abrirRegrasEm = 0, portaoAberto = null, semAntigos = false;
  const doForte = F => { if (!guardas.has(F.id)) guardas.set(F.id, new Map()); return guardas.get(F.id); };
  function lugarLivre(x, z){
    if (NPCCena.livre(x, z)) return {x, z};
    for (let r = .4; r < 3; r += .4) for (let a = 0; a < 6.28; a += .6){ const q = {x:x + Math.sin(a) * r, z:z + Math.cos(a) * r}; if (NPCCena.livre(q.x, q.z)) return q; }
    return {x, z};
  }
  function tirarDaLista(lista){ const fora = new Set(lista); if (fora.size) S().lista = S().lista.filter(n => !fora.has(n)); }
  /* abre vaga: os de longe que não são de forte nem de reforço dão lugar */
  function abrirVaga(quantos){
    const jog = f().api.jog, vivos = S().lista.filter(NPCs.vivo);
    let sobra = vivos.length + quantos - N.teto; if (sobra <= 0) return;
    const longe = vivos.filter(n => !n.forte && !n.apurado && !n.evento && dist(n, jog) > 40).sort((a, b) => dist(b, jog) - dist(a, jog));
    tirarDaLista(longe.slice(0, sobra));
  }
  function novoNPC(posto, extra){
    const q = lugarLivre(posto.x, posto.z);
    const n = NPCs.novo(S(), {fac:FAC, papel:posto.papel, x:q.x, z:q.z, rumo:posto.rumo, armas:extra.armas, radio:extra.radio, grupo:++S().grupo});
    n.posto = {x:q.x, z:q.z, rumo:posto.rumo}; n.quer = {x:q.x, z:q.z};
    Object.assign(n, extra.mais);
    return n;
  }
  function montar(F){
    const G = doForte(F); if (G.size) return;
    if (E.tomados[F.id]){
      if (!E.dono) return;                                          /* tomado, mas a comunidade ainda não é sua: fica vazio */
      const postos = F.postos.filter(p => !p.chefao).slice(0, E.regras.vigias);
      abrirVaga(postos.length);
      postos.forEach((p, i) => G.set(i, novoNPC({...p, papel:i === 0 ? 'chefe' : 'frente'}, {armas:E.regras.armas, radio:E.regras.radio, mais:{forte:F.id, cerca:{x:F.x, z:F.z, meio:F.meio}, daComunidade:true, titulo:i === 0 ? 'responsável pela guarda' : 'vigia', elite:i === 0}})));
      return;
    }
    if (!liberado(F)) return;                                       /* a masmorra trancada está fechada: ninguém sai */
    const vivos = faltam(F);
    abrirVaga(vivos.length);
    for (const i of vivos){
      const p = F.postos[i];
      const n = novoNPC(p, {armas:p.comandante ? 'padrao' : 'perto', radio:'chefe', mais:{forte:F.id, posto_:i, firme:true, cerca:{x:F.x, z:F.z, meio:F.meio}, titulo:p.titulo, elite:!!p.elite, chefao:!!p.chefao}});
      n.vida = n.sombra.vida = n.t.vida = p.vida;
      if (p.chefao){ n.municao = p.balas; n.apurado = true; }
      G.set(i, n);
    }
  }
  function desmontar(F){ const G = doForte(F); tirarDaLista([...G.values()]); G.clear(); }
  const desmontarTudo = () => { for (const F of P.fortes) desmontar(F); };
  const desmontarComunidade = () => { tirarDaLista(S().lista.filter(n => n.daComunidade)); for (const G of guardas.values()) for (const [i, n] of G) if (n.daComunidade) G.delete(i); patrulhaEm = 0; };

  /* quem caiu continua caído */
  function anotarQuedas(){
    for (const F of P.fortes){
      const G = doForte(F);
      for (const [i, n] of G){
        if (!S().lista.includes(n)){ G.delete(i); continue; }
        if (NPCs.vivo(n) || n.contado || n.daComunidade) continue;
        n.contado = true;
        if (n.mortoPor === 'npc') continue;                          /* a conquista é sua: briga entre eles não limpa forte */
        const lista = E.mortos[F.id] || (E.mortos[F.id] = []); if (!lista.includes(n.posto_)) lista.push(n.posto_);
        salvar();
        if (n.chefao) aviso(P.LIDER + ' caiu! ' + (limpo(F) ? 'Hasteie a sua bandeira no mastro (E)' : 'Ainda há defensores no reduto'), 4);
        else if (limpo(F)) aviso(F.nome + ' sem defensores. Vá até o mastro e hasteie a sua bandeira (E)', 4);
      }
    }
  }

  /* ---------------------------------------------------------------- o portão da masmorra */
  function ajustarPortao(){
    const F = reduto(); if (!F?.portao?.solido) return;
    const abre = liberado(F); if (abre === portaoAberto) return;
    portaoAberto = abre;
    const k = F.portao.solido; k.y1 = abre ? 0 : P.MURO;
    for (const c of k.copias || []) c[3] = k.y1;
    Cena.abrigo?.()?.remontar();
  }

  /* ---------------------------------------------------------------- hastear e tomar */
  function tomar(F){
    E.tomados[F.id] = true; salvar();
    if (typeof Progressao === 'object' && Progressao) Progressao.ganhar('forte');
    if (F.masmorra){
      E.dono = true; areaGuardada = null; salvar();
      S().relacao[FAC] = 'amiga';
      /* quem sobrou da facção pelo bairro passa a ser seu: saem as patrulhas antigas e entram as das suas regras */
      tirarDaLista(S().lista.filter(n => n.fac === FAC && NPCs.vivo(n) && !n.evento));
      S().reforcos = S().reforcos.filter(r => r.fac !== FAC); S().drones = S().drones.filter(d => d.fac !== FAC);
      doForte(F).clear(); patrulhaEm = 0;
      aviso('🚩 A comunidade dos ' + NPCs.nomeDaFaccao(FAC) + ' é sua! Agora crie as regras', 4.5);
      abrirRegrasEm = 2.2;
    } else if (liberado(reduto())) aviso(F.nome + ' é seu. Os três postos caíram: o portão do ' + reduto().nome + ' abriu!', 5);
    else aviso(F.nome + ' é seu! Postos tomados: ' + quantosPostos() + ' de ' + postosDe().length, 3.6);
    ajustarPortao(); atualizarTela(true);
  }
  function passoDaBandeira(dt){
    if (!hasteando) return;
    const F = P.fortes.find(x => x.id === hasteando.id), jog = f().api.jog;
    if (dist(jog, F.mastro) > N.alcance + .9){ hasteando = null; aviso('Você largou a corda da bandeira', 1.6); return; }
    hasteando.t += dt;
    if (hasteando.t >= N.hastear){ hasteando = null; tomar(F); }
  }

  /* ---------------------------------------------------------------- as patrulhas da sua comunidade, dentro da área */
  function pontoNaArea(longeDe, minimo){
    const a = area(), xs = a.map(p => p.x), zs = a.map(p => p.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    for (let k = 0; k < 60; k++){
      const q = {x:x0 + Math.random() * (x1 - x0), z:z0 + Math.random() * (z1 - z0)};
      if (NPCs.dentroDaArea(a, q) && NPCCena.livre(q.x, q.z) && !P.dentro(q.x, q.z, 1) && (!longeDe || dist(q, longeDe) > minimo)) return q;
    }
    return null;
  }
  function passoDasPatrulhas(dt){
    if (!E.dono) return;
    const ronda = S().lista.filter(n => n.daComunidade && n.ronda && NPCs.vivo(n));
    for (const n of ronda) if (n.estado === 'rotina' && (n.proximaRonda || 0) <= S().tempo){
      const q = pontoNaArea(n, 6); n.proximaRonda = S().tempo + 14 + Math.random() * 12;
      if (q){ n.posto = {x:q.x, z:q.z, rumo:n.rumo}; n.quer = q; n.espera = 6; }
    }
    if ((patrulhaEm -= dt) > 0) return;
    patrulhaEm = 8;
    if (ronda.length >= E.regras.patrulhas * 2 || S().lista.filter(NPCs.vivo).length > N.teto - 4) return;
    const q = pontoNaArea(f().api.jog, 24); if (!q) return;
    for (let i = 0; i < 2; i++){
      const n = novoNPC({x:q.x + i * 1.4, z:q.z, rumo:Math.random() * 6.28, papel:i === 0 ? 'chefe' : 'frente'}, {armas:E.regras.armas, radio:E.regras.radio, mais:{daComunidade:true, ronda:true, titulo:i === 0 ? 'chefe da ronda' : 'ronda'}});
      n.proximaRonda = 0;
    }
  }

  /* ---------------------------------------------------------------- o tributo */
  const noBau = () => Object.values(E.bau).reduce((s, v) => s + v, 0);
  function passoDoTributo(dt){
    if (!E.dono) return;
    E.relogio += dt;
    if (E.relogio < N.tributo) return;
    E.relogio = 0;
    const t = E.regras.tributo;
    E.fracao += N.base * N.rendimento[t] * t / 100;
    const inteiro = Math.floor(E.fracao); E.fracao -= inteiro;
    if (inteiro){ const item = ITEM[E.regras.producao]; E.bau[item] = Math.min(999, (E.bau[item] || 0) + inteiro); aviso('📦 Chegou o tributo no baú do ' + reduto().nome + ': +' + inteiro + ' ' + REGRAS.producao[E.regras.producao].toLowerCase(), 3.4); }
    salvar();
  }
  function recolher(){
    if (typeof Inventario !== 'object' || !Inventario) return;
    let pegou = 0;
    for (const [tipo, quantos] of Object.entries(E.bau)){
      for (let i = 0; i < quantos; i++){
        const item = Itens.novo(tipo, {n:1});
        if (!Inventario.pode(item)) break;
        Inventario.receber(item); E.bau[tipo]--; pegou++;
      }
      if (!E.bau[tipo]) delete E.bau[tipo];
    }
    salvar();
    aviso(pegou ? 'Recolheu ' + pegou + ' do baú' + (noBau() ? ' (o resto não cabe: libere espaço)' : '') : 'Não cabe nada: libere espaço na mochila ou nos bolsos', 2.6);
  }

  /* ---------------------------------------------------------------- a tecla E */
  const extra = (texto, faz, pode = true) => ({tipo:'extra', pode, texto, faz});
  function oferta(corpo){
    if (!P.ativa) return null;
    if (demarcando) return extra('E: fincar um marco aqui (' + E.marcos.length + ' fincados)', fincar);
    for (const F of P.fortes){
      if (dist(corpo, F.mastro) < N.alcance){
        if (limpo(F)) return hasteando ? extra('Hasteando a bandeira…', () => {}) : extra('E: hastear a sua bandeira', () => { hasteando = {id:F.id, t:0}; aviso('Hasteando a bandeira… fique perto do mastro', N.hastear); });
        if (!E.tomados[F.id] && liberado(F)) return extra('Mastro: ainda há ' + faltam(F).length + ' defensor(es) de pé', () => aviso('Derrube todos os defensores antes de hastear', 2.2), false);
        if (E.tomados[F.id] && E.dono) return extra('E: as regras da sua comunidade', () => abrir(true));
      }
      if (F.bau && E.dono && dist(corpo, F.bau) < 1.5) return noBau() ? extra('E: recolher o tributo do baú (' + noBau() + ')', recolher) : extra('Baú vazio: o próximo tributo está a caminho', () => aviso('O baú ainda está vazio', 1.8), false);
      if (F.portao && !liberado(F) && dist(corpo, F.portaoEm) < 2.6) return extra('Portão trancado: tome os três postos (' + quantosPostos() + ' de 3)', () => aviso('A masmorra só abre quando os três postos forem seus', 2.6), false);
    }
    return null;
  }

  function temAcao(){
    if (!P.ativa) return false;
    const jog = f().api.jog;
    return demarcando || P.fortes.some(F => dist(jog, F.mastro) < N.alcance && (limpo(F) || E.dono && E.tomados[F.id]) || F.bau && E.dono && dist(jog, F.bau) < 1.5);
  }

  /* ---------------------------------------------------------------- demarcar a área andando */
  function demarcar(sim){
    demarcando = sim;
    if (sim){ abrir(false); aviso('Ande pelo bairro e aperte E para fincar cada marco. Com 3 ou mais, o contorno deles vira a sua área', 5); }
    atualizarTela(true);
  }
  function fincar(){
    const jog = f().api.jog, tamanho = typeof MapaBairro === 'object' ? MapaBairro.MEIO : 0;
    if (E.tamanho !== tamanho){ E.marcos = []; E.tamanho = tamanho; }
    if (E.marcos.length >= 24){ aviso('Já são 24 marcos: apague para refazer', 2); return; }
    E.marcos.push({x:jog.x, z:jog.z}); areaGuardada = null; salvar(); atualizarTela(true);
    f().api.tocar('material', [jog.x, .3, jog.z], 'taco_pregos');
  }
  function apagarMarcos(){ E.marcos = []; areaGuardada = null; salvar(); atualizarTela(true); }

  /* ---------------------------------------------------------------- o desenho */
  const malhas = new Map();
  function malhaDe(F, chave, blocos){
    const id = F.id + ':' + chave;
    if (!malhas.has(id)){ const q = [], api = f().api; for (const [x0, x1, y0, y1, z0, z1, cor] of blocos) api.bloco(q, x0, x1, y0, y1, z0, z1, cor); malhas.set(id, api.malha(q)); }
    return malhas.get(id);
  }
  /* o muro: peças em voxel repetidas. De perto, o modelo fino; de longe, o grosso; muito longe, nada.
     Os modelos finos são montados um por quadro, para a tela não travar; enquanto isso aparece o grosso */
  const pecasDoMuro = new Map();
  function pecaDoMuro(nome, fino, podeMontar){
    const chave = nome + (fino ? '+' : '-');
    if (!pecasDoMuro.has(chave)){
      if (fino && !podeMontar.n) return null;
      if (fino) podeMontar.n--;
      const lista = MuroVoxel.quads(nome, fino);
      pecasDoMuro.set(chave, lista.length ? f().api.malha(lista) : false); MuroVoxel.largar(nome, fino);
    }
    return pecasDoMuro.get(chave);
  }
  function desenharMuro(F, api, olho, podeMontar){
    if (typeof MuroVoxel !== 'object') return;
    const deCelular = document.body.classList.contains('celular'), perto = deCelular ? 15 : 32, longe = deCelular ? 70 : 100;
    for (const p of F.muro){
      const d = Math.hypot(p.x - olho.x, p.z - olho.z); if (d > longe) continue;
      const m = d < perto ? pecaDoMuro(p.nome, true, podeMontar) ?? pecaDoMuro(p.nome, false) : pecaDoMuro(p.nome, false);
      if (m) api.desenha(m, p.M);
    }
  }
  const cores = () => FACCOES[FAC]?.cores || ['#17171A', '#3A3D45', '#F2C230'];
  function bandeira(F, tempo){
    const api = f().api, m = F.mastro, rumo = Math.atan2(F.portaoEm.x - F.x, F.portaoEm.z - F.z), q = api.qy(rumo), lado = [Math.cos(rumo), -Math.sin(rumo)];
    let minha = !!E.tomados[F.id], alto = 4.15;
    if (hasteando?.id === F.id){ const u = hasteando.t / N.hastear; if (u < .5) alto = 4.15 - u * 2 * 2.9; else { minha = true; alto = 1.25 + (u - .5) * 2 * 2.9; } }
    const onda = Math.sin(tempo * 4 + F.nivel) * .03;
    const em = (u, y, fora = 0) => [m.x + lado[0] * u + Math.sin(rumo) * fora, y, m.z + lado[1] * u + Math.cos(rumo) * fora];
    api.cubo(em(.68, alto + onda), q, [1.15, .72, .045], minha ? '#F16A32' : cores()[0], 0);
    if (minha) api.cubo(em(.68, alto + onda), q, [.34, .34, .075], '#F5F5EF', 0);
    else for (const y of [-.18, .18]) api.cubo(em(.68, alto + y + onda), q, [1.17, .13, .075], cores()[2], 0);
    api.cubo(em(0, 4.68), q, [.2, .2, .2], minha ? '#F16A32' : cores()[2], 0);
  }
  function desenharArea(){
    if (!E.dono && !demarcando) return;
    const api = f().api, a = area(), jog = api.jog;
    for (let i = 0; i < a.length; i++){
      const p = a[i], q = a[(i + 1) % a.length], comp = dist(p, q), passos = Math.max(1, Math.round(comp / 1.6));
      for (let k = 0; k < passos; k++){
        const u = (k + .15) / passos, v = (k + .65) / passos, x = p.x + (q.x - p.x) * u, z = p.z + (q.z - p.z) * u;
        if (Math.hypot(x - jog.x, z - jog.z) > 55) continue;
        api.risco([x, .06, z], [p.x + (q.x - p.x) * v, .06, p.z + (q.z - p.z) * v], .09, '#F16A32', 1);
      }
    }
    for (const m of E.marcos){ api.risco([m.x, 0, m.z], [m.x, 1.35, m.z], .08, '#8A6136', 0); api.cubo([m.x + .18, 1.22, m.z], null, [.34, .22, .035], '#F16A32', 0); }
  }
  let relogioDoDesenho = 0;
  /* as construções da comunidade. Dentro de uma (visto de fora), o que está acima de você é cortado */
  const malhasDasCasas = new Map();
  function malhaDaCasa(b, camada){
    const chave = b.id + ':' + camada;
    if (!malhasDasCasas.has(chave)){
      const api = f().api, q = [];
      for (const [x0, x1, y0, y1, z0, z1, cor, c] of b.blocos) if (c === camada) api.bloco(q, x0, x1, y0, y1, z0, z1, cor);
      malhasDasCasas.set(chave, q.length ? api.malha(q) : null);
    }
    return malhasDasCasas.get(chave);
  }
  function desenharCasas(F, api, jog){
    const meio = api.matriz([0, 0, 0]);
    const dentro = $('camera')?.value === 'primeira' ? null : P.edificioEm(jog.x, jog.z);
    const por = (b, camada) => { const m = malhaDaCasa(b, camada); if (m) api.desenha(m, meio); };
    for (const b of F.edificios){
      const longe = Math.hypot(b.x - jog.x, b.z - jog.z); if (longe > 85) continue;
      if (b !== dentro){ por(b, 'base'); por(b, 'cima'); por(b, 'teto'); continue; }
      const emCima = (jog.y || 0) > 2;
      Cena.corte((emCima ? 2.78 : 0) + 1.31);
      por(b, 'base'); if (emCima) por(b, 'cima');
      Cena.corte(null);
    }
  }
  function desenhar(){
    if (!P.ativa) return;
    const api = f().api, jog = api.jog, tempo = relogioDoDesenho;
    const olho = typeof DroneFPV === 'object' && DroneFPV?.ativo?.() && DroneFPV.posicao?.() || jog, podeMontar = {n:1};
    for (const F of P.fortes){
      if (dist(F, olho) > 100 + F.meio && dist(F, jog) > 100) continue;
      api.desenha(malhaDe(F, 'forte', F.visual), api.matriz([0, 0, 0]));
      desenharMuro(F, api, olho, podeMontar);
      desenharCasas(F, api, jog);
      if (E.tomados[F.id]) api.desenha(malhaDe(F, 'pintura', F.pintura), api.matriz([0, 0, 0]));
      if (F.portao){
        /* portão de correr: aberto, ele fica encostado ao lado do vão, um pouco para fora do muro */
        const rumo = Math.atan2(F.portaoEm.x - F.x, F.portaoEm.z - F.z), foraX = Math.sin(rumo), foraZ = Math.cos(rumo), abriu = liberado(F) ? 1 : 0;
        const some = [abriu * (foraZ * 3.45 + foraX * .55), 0, abriu * (-foraX * 3.45 + foraZ * .55)], peca = F.portao.peca;
        if (peca){
          const malha = (dist(peca, olho) < 40 ? pecaDoMuro(peca.nome, true, podeMontar) : null) ?? pecaDoMuro(peca.nome, false), M_ = new Float32Array(peca.M);
          M_[12] += some[0]; M_[14] += some[2];
          if (malha) api.desenha(malha, M_);
        } else api.desenha(malhaDe(F, 'portao', F.portao.visual), api.matriz(some));
      }
      bandeira(F, tempo);
      for (const [i, fogo] of F.fogos.entries()) api.luz?.([fogo.x, .62, fogo.z], [1, .52, .17], 7.5, 1.35 * (.87 + .08 * Math.sin(tempo * 9.3 + i * 2) + .05 * Math.sin(tempo * 23.1 + i)));
      for (const [i, fogo] of F.fogos.entries()) for (let k = 0; k < 3; k++){
        const t = tempo * (6 + k) + i * 3 + k * 2, s = .13 - k * .03 + Math.sin(t) * .025;
        api.cubo([fogo.x + Math.sin(t * .7) * .06, .2 + k * .13, fogo.z + Math.cos(t * .9) * .06], null, [s, s * 1.25, s], ['#FF6A1E', '#FF9A2A', '#FFD23A'][k], 1);
      }
    }
    desenharArea();
  }

  /* ---------------------------------------------------------------- o quadro no canto da tela */
  let quadro = null, textoDoQuadro = '';
  function seta(para){
    const jog = f().api.jog, a = Math.atan2(para.x - jog.x, para.z - jog.z) - jog.rumo, g = Math.atan2(Math.sin(a), Math.cos(a));
    /* neste mundo +X fica à esquerda de quem olha para +Z: giro positivo = o alvo está à esquerda */
    return ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗'][(Math.round(g / (Math.PI / 4)) + 8) % 8];
  }
  function linhasDoQuadro(){
    const jog = f().api.jog, linhas = [];
    if (demarcando) return ['📍 Demarcando a área: ' + E.marcos.length + ' marco(s)', E.marcos.length < 3 ? 'Faltam ' + (3 - E.marcos.length) + ' para valer · E finca' : 'E finca mais um'];
    if (E.dono){
      linhas.push('🚩 Comunidade sua: ' + NPCs.nomeDaFaccao(FAC));
      linhas.push('📦 Baú: ' + noBau() + ' · próximo tributo em ' + Math.floor((N.tributo - E.relogio) / 60) + ':' + String(Math.floor((N.tributo - E.relogio) % 60)).padStart(2, '0'));
      return linhas;
    }
    linhas.push('🏴 ' + NPCs.nomeDaFaccao(FAC) + ': postos ' + quantosPostos() + ' de 3' + (liberado(reduto()) ? ' · masmorra ABERTA' : ' · masmorra trancada'));
    const alvo = proximoAlvo();
    if (alvo){
      const d = Math.round(dist(alvo, jog));
      if (d > alvo.meio + 3) linhas.push(seta(alvo.entrada) + ' ' + alvo.nome + ' · ' + d + ' m');
      else linhas.push(limpo(alvo) ? alvo.nome + ': hasteie a bandeira no mastro' : alvo.nome + ': ' + faltam(alvo).length + ' defensor(es) de pé');
    }
    return linhas;
  }
  function atualizarTela(forcar){
    if (!quadro) return;
    quadro.hidden = !P.ativa;
    const linhas = P.ativa ? linhasDoQuadro() : [], texto = linhas.join('\n') + '|' + demarcando + E.dono;
    if (texto === textoDoQuadro && !forcar) return;
    textoDoQuadro = texto;
    const botao = (t, faz) => { const b = el('button', '', t); b.type = 'button'; b.addEventListener('click', () => { b.blur(); faz(); }); return b; };
    const botoes = el('div');
    if (demarcando) botoes.append(botao('Terminar', () => { demarcar(false); if (E.dono) abrir(true); }), botao('Apagar marcos', apagarMarcos));
    else if (E.dono) botoes.append(botao('📜 Regras', () => { Arena.liberarJogo(); abrir(true); }));
    quadro.replaceChildren(...linhas.map(l => el('span', '', l)), botoes);
  }

  /* ---------------------------------------------------------------- a tela das regras */
  let janela = null, aberta = false;
  function abrir(sim){
    if (sim && !E.dono) return;
    aberta = sim; janela.hidden = !sim;
    if (sim){ f().api.parar(); Estande.soltarMouse?.(); montarRegras(); }
    else if (typeof Partida === 'object' && Partida.cheia() && !f().mundo().jog.morto) Partida.travar();
  }
  function mudou(recriarGente){ salvar(); if (recriarGente) desmontarComunidade(); atualizarTela(true); }
  function escolha(rotulo, opcoes, valor, aoMudar){
    const l = el('label', '', rotulo), s = el('select');
    for (const [v, t] of Object.entries(opcoes)){ const o = el('option', '', t); o.value = v; s.append(o); }
    s.value = String(valor); s.addEventListener('change', () => { aoMudar(s.value); s.blur(); });
    l.append(s); return l;
  }
  function marcar(rotulo, valor, aoMudar){
    const l = el('label', 'caixinha'), c = el('input'); c.type = 'checkbox'; c.checked = valor; c.addEventListener('change', () => { aoMudar(c.checked); c.blur(); });
    l.append(c, el('span', '', rotulo)); return l;
  }
  function montarRegras(){
    const R = E.regras, corpo = janela.querySelector('.corpo'), s = (titulo, ...itens) => { const d = el('section'); d.append(el('h4', '', titulo), ...itens); return d; };
    const botao = (t, faz) => { const b = el('button', '', t); b.type = 'button'; b.addEventListener('click', () => { b.blur(); faz(); }); return b; };
    const numero = k => v => { R[k] = Number(v); mudou(k !== 'tributo'); };
    corpo.replaceChildren(
      s('1. Área de atuação',
        el('p', '', E.marcos.length >= 3 ? 'Demarcada por ' + E.marcos.length + ' marcos seus.' : 'Usando a área padrão, em volta dos quatro fortes.'),
        botao('Demarcar andando', () => { E.marcos = []; areaGuardada = null; salvar(); demarcar(true); }), botao('Voltar à área padrão', () => { apagarMarcos(); montarRegras(); })),
      s('2. Estranhos e rivais (o que fazem com cada um)',
        ...RIVAIS.map(r => escolha(NPCs.nomeDaFaccao(r), COMO_TRATAR, R.rivais[r], v => { R.rivais[r] = v; mudou(false); }))),
      s('3. Armas e rádio',
        escolha('Armas', REGRAS.armas, R.armas, v => { R.armas = v; mudou(true); }),
        escolha('Rádio', REGRAS.radio, R.radio, v => { R.radio = v; mudou(true); }),
        marcar('Podem pedir reforço pelo rádio', R.reforco, v => { R.reforco = v; mudou(false); })),
      s('4. Guarda e patrulha',
        escolha('Vigias em cada forte', REGRAS.vigias, R.vigias, numero('vigias')),
        escolha('Patrulhas na área', REGRAS.patrulhas, R.patrulhas, numero('patrulhas')),
        marcar('O reforço da comunidade pode usar drone', R.drone, v => { R.drone = v; mudou(false); })),
      s('5. Trabalho e tributo',
        escolha('O que produzem', REGRAS.producao, R.producao, v => { R.producao = v; mudou(false); }),
        escolha('Quanto vai para você', REGRAS.tributo, R.tributo, numero('tributo')),
        el('p', '', 'O tributo chega a cada 3 minutos de jogo no baú do ' + reduto().nome + '.')),
    );
  }
  function montarTela(){
    const tela = document.querySelector('.tela');
    quadro = el('div'); quadro.id = 'quadroDosFortes'; quadro.hidden = true;
    janela = el('div'); janela.id = 'regrasDosFortes'; janela.hidden = true;
    const cabeca = el('div', 'cabeca'), x = el('button', '', '✕'); x.type = 'button'; x.addEventListener('click', () => abrir(false));
    cabeca.append(el('b', '', '📜 Regras da sua comunidade'), x);
    janela.append(cabeca, el('div', 'corpo'));
    for (const c of [quadro, janela]){ for (const t of ['pointerdown', 'mousedown', 'click', 'wheel']) c.addEventListener(t, ev => ev.stopPropagation()); tela.append(c); }
    const estilo = el('style');
    estilo.textContent = `#quadroDosFortes{position:absolute;right:12px;top:98px;z-index:3;max-width:min(300px,58%);display:flex;flex-direction:column;align-items:flex-end;gap:2px;background:rgba(17,17,20,.86);color:#fff;border-right:4px solid #F2C230;padding:6px 10px;font:700 12px/1.45 Inter,system-ui,sans-serif;text-align:right}
      #quadroDosFortes button{margin:4px 0 0 6px;background:#F16A32;color:#17171a;border:0;padding:5px 10px;font:800 12px Inter,system-ui,sans-serif;cursor:pointer}
      #regrasDosFortes{position:absolute;left:50%;top:6%;bottom:6%;transform:translateX(-50%);width:min(520px,calc(100% - 16px));z-index:20;display:flex;flex-direction:column;background:rgba(14,15,17,.97);color:#eceee8;border-top:4px solid #F16A32;font:13px Inter,system-ui,sans-serif}
      #regrasDosFortes .cabeca{display:flex;justify-content:space-between;align-items:center;padding:8px 12px;font-size:15px}#regrasDosFortes .corpo{overflow:auto;padding:0 12px 12px}
      #regrasDosFortes h4{margin:12px 0 6px;color:#F16A32;font-size:12px;text-transform:uppercase;letter-spacing:.04em}#regrasDosFortes p{margin:4px 0;color:#c6c8c0;font-size:12px}
      #regrasDosFortes label{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:8px;align-items:center;margin-bottom:5px}#regrasDosFortes label.caixinha{display:flex}
      #regrasDosFortes select{margin:0;padding:6px;background:#101114;color:#fff;border:1px solid rgba(255,255,255,.25);font:12px Inter,system-ui,sans-serif}
      #regrasDosFortes button{background:#2a2c31;color:#fff;border:1px solid rgba(255,255,255,.28);padding:6px 11px;margin:2px 6px 2px 0;font:700 12px Inter,system-ui,sans-serif;cursor:pointer}
      #quadroDosFortes[hidden],#regrasDosFortes[hidden]{display:none}body.mochilaAberta #quadroDosFortes,body.conversando #quadroDosFortes{display:none}`;
    document.head.append(estilo);
  }
  /* com a tela das regras aberta, as teclas não mexem no jogo */
  for (const tipo of ['keydown', 'keyup']) addEventListener(tipo, e => {
    if (!aberta) return;
    e.stopImmediatePropagation();
    if (tipo === 'keydown' && ['escape', 'e'].includes(e.key.toLowerCase())) abrir(false);
  }, true);

  /* ---------------------------------------------------------------- a cada quadro */
  let relogioDaTela = 0;
  function passo(dt){
    relogioDoDesenho += dt;
    if (!P.ativa) return;
    if (E.dono) S().relacao[FAC] = 'amiga';
    if (E.dono && !semAntigos){ semAntigos = true; tirarDaLista(S().lista.filter(n => n.fac === FAC && !n.daComunidade && !n.evento)); }
    S().dono = E.dono ? {fac:FAC, regras:E.regras, area:area()} : null;
    ajustarPortao(); anotarQuedas(); passoDaBandeira(dt); passoDasPatrulhas(dt); passoDoTributo(dt);
    const jog = f().api.jog;
    /* um forte de cada vez: o mais perto (medido até o muro) entre os que têm gente para pôr. Posto tomado e vazio ou masmorra trancada não contam */
    const temGente = F => E.tomados[F.id] ? E.dono : liberado(F), ateOMuro = F => dist(F, jog) - F.meio;
    const perto = P.fortes.filter(F => temGente(F) && ateOMuro(F) < N.perto - 6).sort((a, b) => ateOMuro(a) - ateOMuro(b))[0] || null;
    for (const F of P.fortes){
      const G = doForte(F); if (!G.size || F === perto) continue;
      const ocupado = [...G.values()].some(n => NPCs.vivo(n) && NPCs.emAlerta(n) && dist(n, jog) < 30);
      if (dist(F, jog) > N.longe || perto && !ocupado) desmontar(F);
    }
    if (perto) montar(perto);
    for (const n of S().lista) if (n.daComunidade && NPCs.vivo(n) && n.estado === 'rotina' && !n.saudou && dist(n, jog) < 3.2){ n.saudou = true; n.balao = {texto:'E aí, chefe!', t:2.2}; }
    if (abrirRegrasEm > 0 && (abrirRegrasEm -= dt) <= 0) abrir(true);
    if ((relogioDaTela -= dt) <= 0){ relogioDaTela = .3; atualizarTela(false); }
  }
  /* recomeçou a luta: o que foi tomado continua; os NPCs são postos de novo */
  function zerar(){ guardas.clear(); hasteando = null; demarcando = false; patrulhaEm = 0; portaoAberto = null; semAntigos = false; if (aberta) abrir(false); }

  /* ---------------------------------------------------------------- botões de teste */
  function teste(faz){
    if (!P.ativa){ aviso('Os fortes ficam no mapa do bairro: escolha "Bairro, 180 m" no painel', 3.6); return; }
    Arena.liberarJogo(); faz(); atualizarTela(true);
  }
  function irAteLa(){
    const alvo = proximoAlvo() || reduto(), jog = f().api.jog;
    let q = null;
    for (const k of [1, .8, .62, .46]){ const p = {x:alvo.portaoEm.x + (alvo.longe.x - alvo.portaoEm.x) * k, z:alvo.portaoEm.z + (alvo.longe.z - alvo.portaoEm.z) * k}; if (Math.abs(p.x) < Cena.MEIO - 2 && Math.abs(p.z) < Cena.MEIO - 2 && NPCCena.livre(p.x, p.z)){ q = p; break; } }
    q = q || lugarLivre(alvo.entrada.x, alvo.entrada.z);
    Arena.irPara(q.x, q.z, Math.atan2(alvo.portaoEm.x - q.x, alvo.portaoEm.z - q.z));
    aviso(alvo.nome + (E.dono ? '' : ' à frente'), 2);
  }
  function derrubarDefensores(){
    const jog = f().api.jog, F = P.fortes.filter(x => !E.tomados[x.id] && liberado(x) && dist(x, jog) < 75).sort((a, b) => dist(a, jog) - dist(b, jog))[0];
    if (!F){ aviso('Chegue perto de um forte aberto (use "Ir até o próximo forte")', 2.8); return; }
    const G = doForte(F);
    for (const i of faltam(F)){
      const n = G.get(i);
      if (n){ n.vida = 0; n.estado = 'morto'; n.sombra.morto = true; n.balao = null; }
      else (E.mortos[F.id] || (E.mortos[F.id] = [])).push(i);
    }
    salvar(); aviso(F.nome + ': defensores derrubados. Hasteie a bandeira no mastro (E)', 3.4);
  }
  function tomarOsTres(){
    for (const F of postosDe()){ desmontar(F); E.mortos[F.id] = F.postos.map((p, i) => i); E.tomados[F.id] = true; }
    salvar(); ajustarPortao(); aviso('Os três postos são seus: o portão do ' + reduto().nome + ' abriu', 3.4);
  }
  function zerarFortes(){
    desmontarTudo(); desmontarComunidade();
    E = vazio(); areaGuardada = null; hasteando = null; demarcando = false; portaoAberto = null; salvar();
    S().dono = null; S().relacao[FAC] = 'desconfiada'; if (aberta) abrir(false);
    ajustarPortao(); aviso('Fortes zerados: tudo volta a ser dos ' + NPCs.nomeDaFaccao(FAC), 2.8);
  }
  for (const [id, faz] of [['fortIr', irAteLa], ['fortLimpar', derrubarDefensores], ['fortTres', tomarOsTres], ['fortZerar', zerarFortes]]) $(id)?.addEventListener('click', () => { $(id).blur(); teste(faz); });

  montarTela();
  Cena.ofertasExtras.unshift(oferta);
  NPCCena.gancho.extras.push({passo, desenhar, zerar});
  NPCCena.gancho.telas.push(() => aberta);
  return {N, REGRAS, temAcao, estado:() => E, area, abrir, proximoAlvo, quantosPostos, liberado, limpo, faltam, demarcar, fincar, tomar};
})();
