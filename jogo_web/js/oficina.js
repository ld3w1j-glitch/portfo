/* OFICINA E BASE (pedido do usuário): a tora vira a base.
   - a tora monta paredes e a bancada de trabalho;
   - na bancada se faz a picareta e o cavalete de serra;
   - no cavalete, a tora vira tábuas e a tábua vira gravetos;
   - a fornalha, de pedra, funde minério;
   - pedras e minérios brotam do chão e só saem com a picareta.
   O "outro processo" da tábua e o uso das barras ficam para o usuário decidir. São regras de jogo, sem processo real
   de fabricação. Números PROVISÓRIOS. Carregado depois de progressao.js. */
const Oficina = (() => {
  if (typeof NPCCena !== 'object' || !NPCCena || typeof Inventario !== 'object' || !Inventario) return null;
  const f = () => NPCCena.ferramentas();
  const eu = () => f().api.jog;
  const aviso = (t, d = 2.2) => f().api.aviso(t, d);
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const sorte = (a, b) => a + Math.random() * (b - a);
  const um = l => l[Math.floor(Math.random() * l.length)];
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const noLab = () => typeof Cena === 'object' && Cena.nomeDoMapa === 'laboratorio';
  const criativo = () => typeof Modo === 'object' && Modo.criativo;
  const lenha = () => typeof Lenha === 'object' && Lenha ? Lenha : null;
  const tem = (t, q = 1) => criativo() || Inventario.contar(t) >= q;
  const gastar = (t, q = 1) => { if (!criativo()) Inventario.gastar(t, q); };
  const nomeDoItem = t => (t === 'tabua' ? 'tábua' : (Itens.CAT[t]?.nome || t)).toLowerCase();

  const N = {
    parede:{toras:2, largo:2.0, alto:2.0, grosso:.26, junta:.9},
    bancada:{toras:2},
    fornalha:{pedras:12},
    picareta:{custo:{graveto:2, pedra:3, pano:1}},
    serra:{custo:{sucata:2, pedra:2}, toras:1, tabuasPorMetro:3, serrar:5, graveto:4, cortar:2.5},
    forno:{funde:20, gravetoDa:20, carvaoDa:80, maximo:600, receitas:{ferro:{usa:'minerio_ferro', da:'barra_ferro'}, cobre:{usa:'minerio_cobre', da:'barra_cobre'}}},
    brota:{cada:45, cresce:4, perto:5},
  };
  /* cada pedra: quantas picaretadas aguenta e o que solta */
  const ROCHAS = {
    pedra:{nome:'Pedra', vida:4, solta:[['pedra', 2, 4]], corpo:'#827E76', veio:'#A5A199', peso:5},
    ferro:{nome:'Veio de ferro', vida:6, solta:[['minerio_ferro', 1, 2], ['pedra', 0, 1]], corpo:'#6E6A63', veio:'#B0632E', peso:2},
    cobre:{nome:'Veio de cobre', vida:6, solta:[['minerio_cobre', 1, 2], ['pedra', 0, 1]], corpo:'#6E6A63', veio:'#4FA79C', peso:2},
    carvao:{nome:'Veio de carvão', vida:5, solta:[['carvao', 2, 3]], corpo:'#55524C', veio:'#17151A', peso:2},
  };

  let obras = [], rochas = [], paredes = [], proximaRocha = N.brota.cada, relogio = 0, fazendo = null, caixa = null, escolha = null, avisouPicareta = -9;

  /* ---------------------------------------------------------------- lugares */
  const ocupado = (x, z, folga) => obras.some(o => Math.hypot(o.x - x, o.z - z) < folga) || rochas.some(r => Math.hypot(r.x - x, r.z - z) < folga);
  function naFrente(distancia = 1.25, folga = 1.0){
    const j = eu();
    for (const [d, a] of [[distancia, 0], [distancia, .6], [distancia, -.6], [distancia + .4, 0], [distancia, 1.3], [distancia, -1.3]]){
      const x = j.x + Math.sin(j.rumo + a) * d, z = j.z + Math.cos(j.rumo + a) * d;
      if (NPCCena.livre(x, z) && !ocupado(x, z, folga)) return {x, z, rot:Math.atan2(j.x - x, j.z - z)};
    }
    return null;
  }

  /* ---------------------------------------------------------------- as toras usadas na obra */
  const torasPerto = () => lenha()?.perto(eu().x, eu().z, 3.5) || [];
  const torasQueTenho = () => torasPerto().length;
  function usarToras(q){ if (criativo()) return true; const l = torasPerto(); if (l.length < q) return false; for (const t of l.slice(0, q)) Lenha.consumir(t); return true; }
  const faltaTora = q => 'Precisa de ' + q + (q > 1 ? ' toras' : ' tora') + ' no chão, a até 3,5 m (derrube árvore com a machadinha e traga). Há ' + torasQueTenho();

  /* ---------------------------------------------------------------- paredes de tora */
  /* a caixa entra nas duas listas: a dos NPCs e zumbis (Cena.CAIXAS) e a do jogador e dos tiros (estande) */
  function solidoDe(x, z, deitada){
    const W = N.parede, meioX = deitada ? W.grosso / 2 : W.largo / 2, meioZ = deitada ? W.largo / 2 : W.grosso / 2;
    const k = {x0:x - meioX, x1:x + meioX, y0:0, y1:W.alto, z0:z - meioZ, z1:z + meioZ, material:'madeira', agarra:false, daOficina:true};
    const s = [k.x0, k.x1, k.y0, k.y1, k.z0, k.z1];
    Cena.CAIXAS.push(k); f().api.solidos().push(s);
    return {k, s};
  }
  function tirarSolido(p){
    const a = Cena.CAIXAS.indexOf(p.solido.k); if (a >= 0) Cena.CAIXAS.splice(a, 1);
    const lista = f().api.solidos(), b = lista.indexOf(p.solido.s); if (b >= 0) lista.splice(b, 1);
  }
  function porParede(x, z, deitada, dono = null){
    const p = {x, z, deitada:!!deitada, dono, solido:solidoDe(x, z, !!deitada)}; paredes.push(p); return p;
  }
  function removerParede(p){ const k = paredes.indexOf(p); if (k < 0) return; paredes.splice(k, 1); tirarSolido(p); }
  const ondeDaParede = () => {
    const j = eu(), olhando = Math.round(j.rumo / (Math.PI / 2)), deitada = Math.abs(olhando) % 2 === 1;          /* virada para leste/oeste: a parede corre em z */
    const rumo = olhando * Math.PI / 2;
    let x = j.x + Math.sin(rumo) * 1.35, z = j.z + Math.cos(rumo) * 1.35;
    /* encaixa na ponta de uma parede parecida que esteja quase ali */
    for (const p of paredes){
      if (p.deitada !== deitada) continue;
      for (const s of [-1, 1]){
        const qx = p.x + (deitada ? 0 : s * N.parede.largo), qz = p.z + (deitada ? s * N.parede.largo : 0);
        if (Math.hypot(qx - x, qz - z) < N.parede.junta){ x = qx; z = qz; }
      }
    }
    return {x, z, deitada};
  };
  /* o lugar serve para uma parede? Outra parede encostada na ponta ou no canto pode; em cima dela, não */
  function cabeParede(q){
    const meio = N.parede.largo / 2 - .2, M = Cena.MEIO - .8;
    const pontos = [-meio, 0, meio].map(u => ({x:q.x + (q.deitada ? 0 : u), z:q.z + (q.deitada ? u : 0)}));
    const bate = p => Math.abs(p.x) > M || Math.abs(p.z) > M || Cena.CAIXAS.some(k => !(k.daOficina && k.material === 'madeira') && k.y0 < 1.2 && k.y1 > .45 && p.x > k.x0 - .2 && p.x < k.x1 + .2 && p.z > k.z0 - .2 && p.z < k.z1 + .2);
    return !pontos.some(bate) && !paredes.some(o => o.deitada === q.deitada ? Math.abs(q.deitada ? o.x - q.x : o.z - q.z) < .3 && Math.abs(q.deitada ? o.z - q.z : o.x - q.x) < N.parede.largo - .2 : Math.hypot(o.x - q.x, o.z - q.z) < .9);
  }
  function motivoDaParede(){
    if (!criativo() && torasQueTenho() < N.parede.toras) return faltaTora(N.parede.toras);
    return null;
  }
  function erguerParede(){
    const motivo = motivoDaParede(); if (motivo){ aviso(motivo, 3.4); return false; }
    const q = ondeDaParede(), meio = N.parede.largo / 2 - .2;
    const pontos = [-meio, 0, meio].map(u => ({x:q.x + (q.deitada ? 0 : u), z:q.z + (q.deitada ? u : 0)}));
    const emCima = o => pontos.some(p => Math.hypot(o.x - p.x, o.z - p.z) < .5);
    if (!cabeParede(q) || emCima(eu()) || f().mundo().zumbis.some(a => Combate.vivo(a) && emCima(a)) || NPCCena.estado().lista.some(n => NPCs.vivo(n) && emCima(n))){ aviso('Não há espaço livre para a parede aí', 2); return false; }
    if (!usarToras(N.parede.toras)) return false;
    porParede(q.x, q.z, q.deitada);
    f().api.tocar('material', [q.x, 1, q.z], 'marreta'); Combate.barulho(f().mundo(), q, 12);
    aviso('Parede de toras no lugar. Encoste outra na ponta para continuar', 2.4); return true;
  }

  /* ---------------------------------------------------------------- bancada, cavalete e fornalha */
  function porObra(tipo, x, z, rot, mais = {}){ const o = {tipo, x, z, rot, tanque:0, fila:null, t:0, pronto:{}, ...mais}; obras.push(o); return o; }
  function montarBancada(){
    if (!criativo() && torasQueTenho() < N.bancada.toras){ aviso(faltaTora(N.bancada.toras), 3.4); return false; }
    const q = naFrente(1.35, 1.2); if (!q){ aviso('Não há espaço livre à sua frente'); return false; }
    if (!usarToras(N.bancada.toras)) return false;
    porObra('bancada', q.x, q.z, q.rot); f().api.tocar('material', [q.x, .6, q.z], 'marreta');
    aviso('Bancada de trabalho montada. Aperte E perto dela', 2.6); return true;
  }
  function montarFornalha(){
    if (!tem('pedra', N.fornalha.pedras)){ aviso('Precisa de ' + N.fornalha.pedras + ' pedras (você tem ' + Inventario.contar('pedra') + '). Quebre rochas com a picareta', 3.4); return false; }
    const q = naFrente(1.35, 1.2); if (!q){ aviso('Não há espaço livre à sua frente'); return false; }
    gastar('pedra', N.fornalha.pedras); porObra('fornalha', q.x, q.z, q.rot); f().api.tocar('material', [q.x, .6, q.z], 'marreta');
    aviso('Fornalha de pedra montada. Ponha combustível e minério (E)', 2.8); return true;
  }
  const textoDoCusto = c => Object.entries(c).map(([t, q]) => q + ' ' + nomeDoItem(t)).join(', ');
  const podePagar = c => Object.entries(c).every(([t, q]) => tem(t, q));
  const pagar = c => { for (const [t, q] of Object.entries(c)) gastar(t, q); };
  function fazerPicareta(){
    if (!podePagar(N.picareta.custo)){ aviso('Falta material: ' + textoDoCusto(N.picareta.custo), 3); return; }
    pagar(N.picareta.custo); Inventario.receber({tipo:'arma', arma:'picareta'});
    f().api.tocar('material', [eu().x, 1, eu().z], 'marreta'); aviso('Picareta pronta. Ponha na mão pela mochila (I)', 2.8);
  }
  function montarCavalete(b){
    if (!criativo() && torasQueTenho() < N.serra.toras){ aviso(faltaTora(N.serra.toras), 3.4); return; }
    if (!podePagar(N.serra.custo)){ aviso('Falta material: ' + textoDoCusto(N.serra.custo), 3); return; }
    let q = null;
    for (const a of [1.57, -1.57, 3.14, 0, .8, -.8]){ const x = b.x + Math.sin(b.rot + a) * 1.7, z = b.z + Math.cos(b.rot + a) * 1.7; if (NPCCena.livre(x, z) && !ocupado(x, z, 1.1)){ q = {x, z}; break; } }
    if (!q){ aviso('Não há espaço ao lado da bancada'); return; }
    usarToras(N.serra.toras); pagar(N.serra.custo); porObra('serra', q.x, q.z, b.rot);
    f().api.tocar('material', [q.x, .6, q.z], 'marreta'); aviso('Cavalete de serra montado ao lado', 2.4);
  }
  /* um serviço que leva tempo: sair de perto interrompe */
  function servico(nome, dura, onde, fim){ fazendo = {nome, t:0, dura, onde, fim, bate:0}; fechar(); aviso(nome + '…', dura); }
  function serrarTora(o){
    const perto = lenha()?.perto(o.x, o.z, 2.8) || [];
    if (!criativo() && !perto.length){ aviso('Deixe uma tora no chão ao lado do cavalete (até 2,8 m)', 3); return; }
    const t = perto[0], quantas = Math.max(2, Math.round((t?.comp || 1.6) * N.serra.tabuasPorMetro)) + (typeof Progressao === 'object' && Progressao ? Progressao.bonus('tabuas') : 0);
    servico('Serrando a tora', N.serra.serrar, o, () => {
      if (t && !criativo() && !Lenha.consumir(t)){ aviso('A tora não está mais ali', 2); return; }
      Cena.madeira(quantas); aviso('Da tora saíram ' + quantas + ' tábuas', 2.4);
    });
  }
  function cortarGraveto(o){
    if (!criativo() && Cena.madeira(0) < 1){ aviso('Você não tem tábua', 2); return; }
    servico('Cortando a tábua', N.serra.cortar, o, () => { if (!criativo()){ if (Cena.madeira(0) < 1) return; Cena.madeira(-1); } Inventario.receber({tipo:'graveto', n:N.serra.graveto}); aviso('Uma tábua virou ' + N.serra.graveto + ' gravetos', 2.2); });
  }
  /* fornalha */
  const acesa = o => o.tanque > 0 && !!o.fila;
  function alimentarForno(o, tipo){
    if (!tem(tipo)){ aviso('Você não tem ' + nomeDoItem(tipo), 1.8); return; }
    gastar(tipo); o.tanque = Math.min(N.forno.maximo, o.tanque + (tipo === 'carvao' ? N.forno.carvaoDa : N.forno.gravetoDa));
  }
  function fundir(o, qual){
    const R = N.forno.receitas[qual];
    if (o.fila){ aviso('A fornalha já está fundindo', 1.6); return; }
    if (o.tanque <= 0){ aviso('Ponha combustível primeiro (graveto ou carvão)', 2.2); return; }
    if (!tem(R.usa)){ aviso('Você não tem ' + nomeDoItem(R.usa) + ': use a picareta nas pedras com veio', 3); return; }
    gastar(R.usa); o.fila = R.da; o.t = 0;
  }
  function recolherDoForno(o){
    for (const [tipo, n] of Object.entries(o.pronto)) if (n > 0){ Inventario.receber({tipo, n}); aviso('Pegou ' + n + '× ' + nomeDoItem(tipo), 2); }
    o.pronto = {};
  }

  /* ---------------------------------------------------------------- o menu */
  const NOMES = {bancada:'Bancada de trabalho', serra:'Cavalete de serra', fornalha:'Fornalha de pedra'};
  function opcoesDe(o){
    const l = [];
    if (o.tipo === 'bancada'){
      l.push(['Fazer picareta (' + textoDoCusto(N.picareta.custo) + ')', () => fazerPicareta()]);
      l.push(['Montar o cavalete de serra aqui ao lado (' + N.serra.toras + ' tora, ' + textoDoCusto(N.serra.custo) + ')', () => montarCavalete(o)]);
    } else if (o.tipo === 'serra'){
      l.push(['Serrar uma tora em tábuas (a tora ao lado)', () => serrarTora(o)]);
      l.push(['Cortar 1 tábua em ' + N.serra.graveto + ' gravetos (você tem ' + (criativo() ? '∞' : Cena.madeira(0)) + ' tábuas)', () => cortarGraveto(o)]);
    } else {
      if (Object.values(o.pronto).some(n => n > 0)) l.push(['Pegar o que ficou pronto: ' + Object.entries(o.pronto).filter(p => p[1]).map(([t, n]) => n + '× ' + nomeDoItem(t)).join(', '), () => recolherDoForno(o)]);
      l.push(['Fundir minério de ferro (você tem ' + Inventario.contar('minerio_ferro') + ')', () => fundir(o, 'ferro')]);
      l.push(['Fundir minério de cobre (você tem ' + Inventario.contar('minerio_cobre') + ')', () => fundir(o, 'cobre')]);
      l.push(['Pôr graveto no fogo (você tem ' + Inventario.contar('graveto') + ')', () => alimentarForno(o, 'graveto')]);
      l.push(['Pôr carvão no fogo (você tem ' + Inventario.contar('carvao') + ')', () => alimentarForno(o, 'carvao')]);
    }
    l.push(['Desmontar', () => { const k = obras.indexOf(o); if (k >= 0) obras.splice(k, 1); if (o.tipo === 'fornalha'){ recolherDoForno(o); if (!criativo()) Inventario.receber({tipo:'pedra', n:Math.floor(N.fornalha.pedras / 2)}); } }]);
    return l;
  }
  const titulo = o => NOMES[o.tipo] + (o.tipo === 'fornalha' ? ' · combustível ' + Math.ceil(o.tanque) + ' s' + (o.fila ? ' · fundindo ' + Math.round(o.t / N.forno.funde * 100) + '%' : '') : '');
  function mostrarMenu(t, opcoes, quem){
    escolha = {opcoes, quem}; f().api.parar(); Estande.soltarMouse?.();
    const b = document.createElement('b'); b.textContent = t;
    caixa.replaceChildren(b, ...[...opcoes, ['Fechar', null]].map(([texto], k) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = (k + 1) + '. ' + texto; x.addEventListener('click', () => { x.blur(); escolher(k); }); return x; }));
    caixa.hidden = false;
  }
  const abrir = o => mostrarMenu(titulo(o), opcoesDe(o), o);
  function fechar(){ if (!escolha) return; escolha = null; caixa.hidden = true; if (typeof Partida === 'object' && Partida.cheia() && !f().mundo().jog.morto) Partida.travar(); }
  function escolher(k){
    if (!escolha) return;
    const quem = escolha.quem, o = escolha.opcoes[k]; if (!o){ fechar(); return; }
    o[1]();
    if (escolha && quem && obras.includes(quem)) abrir(quem); else if (escolha) fechar();
  }
  for (const tipo of ['keydown', 'keyup']) addEventListener(tipo, e => {
    if (!escolha || e.target?.matches?.('input[type=text], input[type=number], textarea')) return;
    const k = e.key.toLowerCase();
    if (!/^[1-9]$/.test(k) && k !== 'escape' && k !== 'e') return;
    e.stopImmediatePropagation();
    if (tipo !== 'keydown' || e.repeat) return;
    if (/^[1-9]$/.test(k)) escolher(Number(k) - 1); else fechar();
  }, true);
  function oferta(e, jogo){
    if (NPCCena.gancho.lenha?.carregando()) return null;
    const px = e.x + Math.sin(jogo.rumo) * .7, pz = e.z + Math.cos(jogo.rumo) * .7;
    const o = obras.find(x => Math.hypot(x.x - px, x.z - pz) < 1.15);
    if (o) return {tipo:'extra', pode:true, texto:'E: ' + titulo(o), faz:() => abrir(o)};
    const p = paredes.find(x => !x.dono && Math.hypot(x.x - px, x.z - pz) < .8);
    return p ? {tipo:'extra', pode:true, texto:'E: parede de toras', faz:() => mostrarMenu('Parede de toras', [['Desmontar (recupera 1 tora)', () => { removerParede(p); if (!criativo()) lenha()?.largarTora(eu().x, eu().z); fechar(); }]], null)} : null;
  }

  /* ---------------------------------------------------------------- as pedras que brotam */
  const quantasPedras = () => noLab() ? 0 : Cena.MEIO > 60 ? 34 : 12;
  function sortearTipo(){ let a = Math.random() * Object.values(ROCHAS).reduce((s, r) => s + r.peso, 0); return Object.keys(ROCHAS).find(k => (a -= ROCHAS[k].peso) <= 0) || 'pedra'; }
  function lugarDeRocha(){
    const M = Cena.MEIO - 3, j = eu();
    for (let k = 0; k < 120; k++){
      /* a maioria brota ao alcance de quem anda; o resto, pelo mapa */
      const perto = Math.random() < .6, a = Math.random() * 6.28, r = sorte(N.brota.perto, 28);
      const x = preso(perto ? j.x + Math.sin(a) * r : sorte(-M, M), -M, M), z = preso(perto ? j.z + Math.cos(a) * r : sorte(-M, M), -M, M);
      if (Math.hypot(x - j.x, z - j.z) < N.brota.perto || !NPCCena.livre(x, z) || !NPCCena.livre(x + .8, z) || !NPCCena.livre(x - .8, z) || ocupado(x, z, 2.4) || Cena.casaEm?.(x, z)) continue;
      return {x, z};
    }
    return null;
  }
  /* a pedra é sólida (nas duas listas, como a parede): dá para bater nela, e ninguém atravessa */
  function brotar(tipo, x, z, jaCresceu = false){
    const k = {x0:x - .4, x1:x + .4, y0:0, y1:.68, z0:z - .4, z1:z + .4, material:'concreto', agarra:false, daOficina:true}, s = [k.x0, k.x1, k.y0, k.y1, k.z0, k.z1];
    Cena.CAIXAS.push(k); f().api.solidos().push(s);
    const r = {tipo, x, z, rot:Math.random() * 6.28, vida:ROCHAS[tipo].vida, nasce:jaCresceu ? 1 : 0, treme:0, semente:Math.random(), solido:{k, s}};
    rochas.push(r); return r;
  }
  function removerRocha(r){ const k = rochas.indexOf(r); if (k < 0) return; rochas.splice(k, 1); tirarSolido(r); }
  /* tira um golpe da pedra: solta o que ela tem e, na última, some. quem = null: o jogador */
  function lascar(r, vale = 1){
    r.vida -= vale; r.treme = .22;
    Efeitos.impacto([r.x, .4, r.z], [0, 1, 0], ROCHAS[r.tipo].veio, 1.1);
    if (r.vida > 0) return false;
    removerRocha(r);
    return true;
  }
  /* um golpe do jogador bateu em p. true = era uma pedra */
  function golpe(p){
    const r = rochas.find(a => a.nasce >= 1 && Math.hypot(p[0] - a.x, p[2] - a.z) < .62 && p[1] < 1.35);
    if (!r) return false;
    const api = f().api, est = api.estado();
    if (est.f.tipo === 'tiro') return false;
    if (est.id !== 'picareta'){ if (relogio - avisouPicareta > 4){ avisouPicareta = relogio; aviso(ROCHAS[r.tipo].nome + ': só sai com a picareta (faça na bancada de trabalho)', 2.8); } return true; }
    const forte = !!est.golpe?.forte, acabou = lascar(r, forte ? 2 : 1);
    api.tocar('material', p, 'marreta'); Combate.barulho(f().mundo(), {x:r.x, z:r.z}, 11);
    if (!acabou){ aviso(ROCHAS[r.tipo].nome + ': ' + (ROCHAS[r.tipo].vida - r.vida) + ' de ' + ROCHAS[r.tipo].vida, .9); return true; }
    const veio = [];
    ROCHAS[r.tipo].solta.forEach(([tipo, a, b], i) => { const n = Math.round(sorte(a, b)); if (!n) return; veio.push(n + '× ' + nomeDoItem(tipo)); Itens.largar({tipo, n}, r.x + (i ? .35 : -.2), r.z + (i ? -.25 : .15)); });
    aviso('A pedra se partiu: ' + veio.join(' e ') + ' no chão', 2.6);
    if (typeof Progressao === 'object') Progressao?.ganhar('fabricar');
    return true;
  }

  /* ---------------------------------------------------------------- um passo */
  function passo(dt){
    relogio += dt;
    for (const r of rochas){ if (r.nasce < 1) r.nasce = Math.min(1, r.nasce + dt / N.brota.cresce); if (r.treme > 0) r.treme = Math.max(0, r.treme - dt); }
    if ((proximaRocha -= dt) <= 0){
      proximaRocha = N.brota.cada;
      if (rochas.length < quantasPedras()){ const q = lugarDeRocha(); if (q) brotar(sortearTipo(), q.x, q.z); }
    }
    for (const o of obras){
      if (o.tipo !== 'fornalha' || !o.fila || o.tanque <= 0) continue;
      o.tanque = Math.max(0, o.tanque - dt);
      if ((o.t += dt) >= N.forno.funde){ o.pronto[o.fila] = (o.pronto[o.fila] || 0) + 1; if (dist(o, eu()) < 14) aviso('Fornalha: ficou pronta uma ' + nomeDoItem(o.fila), 2.4); o.fila = null; o.t = 0; }
    }
    if (fazendo){
      const m = f().mundo();
      if (dist(fazendo.onde, eu()) > 2.4 || m.jog.agarrado || m.jog.morto){ aviso('Você parou o serviço', 1.6); fazendo = null; }
      else {
        if ((fazendo.bate -= dt) <= 0){ fazendo.bate = .55; f().api.tocar('material', [fazendo.onde.x, .7, fazendo.onde.z], 'marreta'); Efeitos.impacto([fazendo.onde.x, .85, fazendo.onde.z], [0, 1, 0], '#C9A06A', .7); Combate.barulho(m, fazendo.onde, 8); }
        if ((fazendo.t += dt) >= fazendo.dura){ const x = fazendo; fazendo = null; x.fim(); }
      }
    }
    if (escolha?.quem && dist(escolha.quem, eu()) > 2.6) fechar();
  }

  /* ---------------------------------------------------------------- o desenho, em blocos */
  const malhas = {};
  function malhaDe(chave, desenhar){
    if (!malhas[chave]){ const api = f().api, q = []; desenhar((x0, x1, y0, y1, z0, z1, cor) => api.bloco(q, x0, x1, y0, y1, z0, z1, cor)); malhas[chave] = api.malha(q); }
    return malhas[chave];
  }
  const CASCA = ['#5E442F', '#54382A', '#674B34'], MIOLO = '#B58A55', ANEL = '#8A6136';
  const malhaDaParede = () => malhaDe('parede', b => {
    const W = N.parede, m = W.largo / 2, alt = W.alto / 8;
    for (let i = 0; i < 8; i++){
      const y = i * alt, sobra = i % 2 ? .05 : 0;
      b(-m - sobra, m + sobra - .001 * i, y + .012, y + alt, -.11, .11, CASCA[i % 3]);
      for (const s of [-1, 1]){ const x = s * (m + sobra); b(Math.min(x, x + s * .014), Math.max(x, x + s * .014), y + .04, y + alt - .03, -.08, .08, MIOLO); }
      for (const u of [-.62, .18, .7]) b(u + (i % 3) * .07, u + .24 + (i % 3) * .07, y + .08, y + .13, .11, .118, '#4C3626'), b(u - (i % 2) * .11, u + .2 - (i % 2) * .11, y + .1, y + .16, -.118, -.11, '#4C3626');
    }
    for (const u of [-.78, .78]) b(u - .045, u + .045, 0, W.alto + .06, .12, .17, '#3E2A1A'), b(u - .045, u + .045, 0, W.alto + .06, -.17, -.12, '#3E2A1A');
  });
  const malhaDaBancada = () => malhaDe('bancada', b => {
    for (const [x, z] of [[-.62, -.26], [.62, -.26], [-.62, .26], [.62, .26]]) b(x - .07, x + .07, 0, .76, z - .07, z + .07, '#5E442F');
    for (let i = 0; i < 4; i++) b(-.78, .78, .76 + i * .001, .86 + i * .001, -.36 + i * .182, -.186 + i * .182, i % 2 ? '#A87C4A' : '#B58A55');
    b(-.66, .66, .3, .36, -.3, .3, '#8A6136');
    b(-.55, -.2, .87, .94, -.1, .04, '#6C7078'); b(-.42, -.34, .87, .905, .04, .28, '#5E442F');                /* um martelo */
    b(.15, .6, .87, .9, -.18, -.02, '#9AA0A8'); b(.02, .15, .87, .94, -.2, 0, '#8A6136');                       /* um serrote */
    b(.3, .5, .87, .99, .1, .28, '#4D5661'); b(.34, .46, .99, 1.03, .14, .24, '#26262A');                      /* um torno de bancada */
    for (const x of [-.5, 0, .45]) b(x, x + .16, .37, .45 + (x ? 0 : .04), -.18, .1, '#827E76');
  });
  const malhaDaSerra = () => malhaDe('serra', b => {
    for (const x of [-.6, .6]) for (const [z0, z1] of [[-.34, -.2], [.2, .34]]){ b(x - .06, x + .06, 0, .56, z0, z1, '#5E442F'); b(x - .05, x + .05, .56, .9, z0 * .55, z1 * .55, '#674B34'); }
    for (const x of [-.6, .6]) b(x - .07, x + .07, .5, .58, -.34, .34, '#54382A');
    b(-.9, .9, .9, 1.08, -.1, .1, '#5E442F'); for (const x of [-.902, .888]) b(x, x + .014, .93, 1.05, -.07, .07, MIOLO);
    b(.02, .06, .78, 1.42, -.015, .015, '#9AA0A8'); for (let i = 0; i < 12; i++) b(.06, .078, .8 + i * .05, .825 + i * .05, -.012, .012, '#C4C9D0');
    b(-.02, .1, 1.42, 1.52, -.03, .03, '#8A6136'); b(-.02, .1, .68, .78, -.03, .03, '#8A6136');
    for (let i = 0; i < 4; i++) b(-.3 + i * .004, .55, .02 + i * .052, .062 + i * .052, .42, .62, i % 2 ? '#C9A06A' : '#B58A55');
  });
  const malhaDaFornalha = () => malhaDe('fornalha', b => {
    const P = ['#827E76', '#6E6A63', '#96928A'];
    for (let fi = 0; fi < 5; fi++){
      const y = fi * .17, m = .52 - fi * .035, passoX = (m * 2) / 4;
      for (let i = 0; i < 4; i++){
        const x = -m + i * passoX;
        if (!(fi < 2 && (i === 1 || i === 2))) b(x + .008, x + passoX - .008, y + .008, y + .17, .22, .4 - fi * .02, P[(i + fi) % 3]);           /* a frente, com a boca */
        b(x + .008, x + passoX - .008, y + .008, y + .17, -.4 + fi * .02, -.22, P[(i + fi + 1) % 3]);
      }
      for (const s of [-1, 1]) b(Math.min(s * (m - .18), s * m), Math.max(s * (m - .18), s * m), y + .008, y + .17, -.215, .215, P[(fi + (s > 0 ? 2 : 0)) % 3]);
    }
    b(-.28, .28, 0, .05, -.2, .26, '#26231f');
    for (let i = 0; i < 4; i++) b(-.14 + i * .002, .14 - i * .002, .85 + i * .17, 1.02 + i * .17, -.16 + i * .002, .1 - i * .002, P[i % 3]);           /* a chaminé */
  });
  /* a rocha em voxels pequenos: um bloco irregular, de vários tons, com os veios do minério aparecendo por fora */
  const malhaDaRocha = tipo => malhaDe('rocha_' + tipo, b => {
    const R = ROCHAS[tipo], v = .095, tom = (hex, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
    const sorte = (a, c, d, s = 0) => { let h = (a * 73856093 ^ c * 19349663 ^ d * 83492791 ^ (s + tipo.length) * 2654435761) >>> 0; h ^= h >>> 13; h = Math.imul(h, 1274126177) >>> 0; return ((h ^ h >>> 16) >>> 0) / 4294967296; };
    /* três volumes somados: o corpo, um ombro e uma lasca caída ao lado */
    const BOLAS = [[0, .2, 0, .44, .36, .38], [-.14, .42, .05, .26, .3, .23], [.3, .12, .16, .24, .2, .22], [-.44, .05, -.2, .13, .1, .13], [.46, .03, -.14, .1, .08, .1]];
    const dentro = (i, j, k) => { const x = (i + .5) * v, y = (j + .5) * v, z = (k + .5) * v; if (y < 0) return false; return BOLAS.some(([cx, cy, cz, rx, ry, rz]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 < 1 + (sorte(i >> 1, j >> 1, k >> 1) - .5) * .55); };
    for (let i = -7; i <= 6; i++) for (let j = 0; j <= 8; j++) for (let k = -6; k <= 5; k++){
      if (!dentro(i, j, k)) continue;
      const porFora = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]].some(([a, c, d]) => !dentro(i + a, j + c, k + d));
      if (!porFora) continue;                                                       /* o miolo não se vê */
      const veio = R.veio !== R.corpo && sorte((i + j) >> 1, (k - j) >> 1, j >> 2, 3) < (tipo === 'pedra' ? .12 : .2);
      const cor = veio ? tom(R.veio, .88 + sorte(i, j, k, 5) * .3) : tom(R.corpo, .84 + sorte(i, j, k, 7) * .3 + (!dentro(i, j + 1, k) ? .08 : 0));
      b(i * v, (i + 1) * v, j * v, (j + 1) * v, k * v, (k + 1) * v, cor);
      /* grãos saltados por cima, e as pontas do minério */
      if (!dentro(i, j + 1, k) && sorte(i, j, k, 9) < (veio ? .5 : .16)){ const a = i * v + .015 + sorte(i, j, k, 11) * .03, c = k * v + .015 + sorte(i, j, k, 13) * .03; b(a, a + .045, (j + 1) * v, (j + 1) * v + .02 + (veio && tipo !== 'pedra' ? .035 : 0), c, c + .045, veio ? tom(R.veio, 1.2) : tom(R.corpo, 1.16)); }
    }
    for (let n = 0; n < 12; n++){ const a = n * 2.4, r = .46 + sorte(n, 1, 2, 15) * .2, x = Math.cos(a) * r, z = Math.sin(a) * r * .8, s = .035 + sorte(n, 3, 4, 17) * .04; b(x, x + s * 1.4, 0, s * .8, z, z + s, tom(R.corpo, .8 + sorte(n, 5, 6, 19) * .35)); }
  });
  function desenhar(){
    const api = f().api, j = eu();
    for (const p of paredes) if (Math.hypot(p.x - j.x, p.z - j.z) < 80) api.desenha(malhaDaParede(), api.matriz([p.x, 0, p.z], api.qy(p.deitada ? Math.PI / 2 : 0)));
    for (const o of obras){
      if (Math.hypot(o.x - j.x, o.z - j.z) > 70) continue;
      api.desenha(o.tipo === 'bancada' ? malhaDaBancada() : o.tipo === 'serra' ? malhaDaSerra() : malhaDaFornalha(), api.matriz([o.x, 0, o.z], api.qy(o.rot)));
      if (o.tipo !== 'fornalha' || !(o.tanque > 0)) continue;
      /* o fogo na boca: aceso quando está fundindo; com combustível parado, só a brasa */
      const c = Math.cos(o.rot), s = Math.sin(o.rot), em = (x, y, z) => [o.x + x * c + z * s, y, o.z - x * s + z * c], t = relogio * 9 + o.x, forte = acesa(o);
      for (let i = 0; i < (forte ? 5 : 2); i++){
        const h = forte ? .12 + .07 * Math.sin(t * 1.2 + i * 1.7) : .035;
        api.cubo(em(-.16 + i * .08, .06 + h / 2, .17 + (i % 2) * .03), api.qy(o.rot), [.07, h, .06], ['#FF6A1E', '#FF9A2A', '#FFD23A'][i % 3], 1);
      }
      api.luz?.(em(0, .35, .6), [1, .5, .16], forte ? 6 : 2.6, (forte ? 1.3 : .45) * (.88 + .08 * Math.sin(t) + .04 * Math.sin(t * 2.7)));
    }
    for (const r of rochas){
      if (Math.hypot(r.x - j.x, r.z - j.z) > 70) continue;
      /* brotando: sai do chão devagar; batida, treme */
      const sobe = (1 - r.nasce) * -.7, treme = r.treme > 0 ? Math.sin(r.treme * 90) * .025 : 0, k = .6 + .4 * (r.vida / ROCHAS[r.tipo].vida);
      api.desenha(malhaDaRocha(r.tipo), api.matriz([r.x + treme, sobe, r.z], api.qy(r.rot), [k, k, k]));
      if (r.nasce < 1) for (let i = 0; i < 6; i++){ const a = i * 1.05 + r.semente * 6; api.cubo([r.x + Math.sin(a) * .5, .03 + Math.sin(relogio * 14 + i) * .02, r.z + Math.cos(a) * .5], null, [.09, .05, .09], '#8C8477', 0); }
    }
  }

  function zerar(){
    for (const p of [...paredes]) removerParede(p);
    for (const r of [...rochas]) removerRocha(r);
    obras = []; fazendo = null; proximaRocha = N.brota.cada; fechar();
  }
  /* no começo, as pedras já estão no mundo */
  function semear(){
    for (let k = rochas.length, tentou = 0; k < Math.round(quantasPedras() * .8) && tentou < 60; tentou++){ const q = lugarDeRocha(); if (q){ brotar(sortearTipo(), q.x, q.z, true); k++; } }
  }

  const estilo = document.createElement('style');
  estilo.textContent = `#menuDaOficina{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);width:min(500px,calc(100% - 16px));max-height:70%;overflow:auto;z-index:8;background:rgba(17,17,20,.95);color:#fff;border-top:4px solid #b58a55;padding:9px 12px;font:13px Inter,system-ui,sans-serif}
    #menuDaOficina b{display:block;margin-bottom:5px;line-height:1.35}#menuDaOficina button{display:block;width:100%;text-align:left;margin-top:4px;background:#2a2a30;color:#fff;border:1px solid rgba(255,255,255,.25);padding:6px 10px;font:700 12.5px Inter,system-ui,sans-serif;cursor:pointer}#menuDaOficina button:hover{background:var(--laranja);color:#17171a}#menuDaOficina[hidden]{display:none}`;
  document.head.append(estilo);
  {
    const tela = document.querySelector('.tela');
    caixa = document.createElement('div'); caixa.id = 'menuDaOficina'; caixa.hidden = true;
    for (const t of ['pointerdown', 'mousedown', 'click', 'wheel']) caixa.addEventListener(t, e => e.stopPropagation());
    tela.append(caixa);
  }
  NPCCena.gancho.minas = {golpe};
  let semeado = false;
  NPCCena.gancho.extras.push({passo(dt){ if (!semeado){ semeado = true; semear(); } passo(dt); }, desenhar, zerar(){ zerar(); semeado = false; }});
  Cena.ofertasExtras.push(oferta);

  return {N, ROCHAS, golpe, lascar, brotar, removerRocha, zerar, semear, erguerParede, motivoDaParede, montarBancada, montarFornalha, porParede, removerParede, porObra, torasQueTenho,
    obras:() => obras, rochas:() => rochas, paredes:() => paredes, fazendo:() => fazendo, abrir, escolher, aberto:() => !!escolha};
})();
