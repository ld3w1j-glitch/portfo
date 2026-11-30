/* AS TORRETAS DAS FACÇÕES na cena única, no mapa do bairro (a planta está em torretas-planta.js e os desenhos em
   torretas-voxel.js). Regras pedidas pelo usuário:
   - torretas de todas as facções, de sucata e fabricadas, em pontos estratégicos, guardando áreas;
   - o jogador só aproveita a área se desligar o painel, destruir o gerador ou usar um embaralhador de sinal;
   - o embaralhador só engana a torreta da facção cujo CHIP o jogador tem. Sem o chip, ela entra em alerta e atira.
   Decisão minha, a confirmar: o chip sozinho não faz nada (N.chipSozinhoBasta troca isso).
   A torreta só mira no jogador. A sua própria comunidade não atira em você. Números provisórios.
   Carregado depois de energia.js. */
const Torretas = (() => {
  if (typeof NPCCena !== 'object' || !NPCCena || typeof Cena !== 'object' || !Cena.ativa) return null;
  const $ = id => document.getElementById(id);
  const el = (tag, classe, texto) => { const x = document.createElement(tag); if (classe) x.className = classe; if (texto !== undefined) x.textContent = texto; return x; };
  const lab = Cena.nomeDoMapa === 'laboratorio';
  const ativa = typeof TorretasPlanta === 'object' && TorretasPlanta.ativa && (Cena.nomeDoMapa === 'bairro' || lab) && typeof TorretasVoxel === 'object' && !!TorretasVoxel;
  const N = {
    sucata:{alcance:13, detecta:1.5, giro:1.7, rajada:2, cadencia:.18, pausa:1.6, dano:7, acerto:.58, engasga:.14, travada:1.8},
    fab:{alcance:17, detecta:.95, giro:2.7, rajada:4, cadencia:.12, pausa:1.25, dano:8, acerto:.72, engasga:0, travada:0},
    reage:.6,                       /* do alerta ao primeiro tiro */
    perde:3.2, procura:5.5,         /* sem ver: quanto continua em alerta, e quanto procura depois */
    arcoNoAlerta:.5,                /* em alerta ela vira um pouco além do arco de vigia (os pontos cegos continuam atrás) */
    reinicia:1.6,                   /* depois de sair do embaralhador, quanto leva para voltar a enxergar */
    gerador:{vida:260, barulho:16},
    painel:{tempo:4, alcance:1.15, mexeu:.45},
    embaralhador:{carga:25, raio:15},
    chipSozinhoBasta:false,
    /* em quem elas miram. No jogo, só em você; no laboratório o menu muda */
    alvos:{jogador:true, zumbis:false, npcs:false},
  };
  /* quem quiser saber o que as torretas fazem (a explicação do laboratório) */
  const ouvintes = [];
  const contar = (texto, sistema = 'torretas') => { for (const fn of ouvintes) try { fn(texto, sistema); } catch (erro){ console.error(erro); } };
  const FAC = typeof TorretasVoxel === 'object' && TorretasVoxel ? TorretasVoxel.FAC : {};
  const DE = {mandu:'da Guarda do Mandu', tropeiros:'dos Tropeiros', asfalto:'dos Donos do Asfalto', serra:'da Irmandade da Serra', safra:'da Safra Negra', viralatas:'dos Vira-Latas', mantiqueira:'da Força Mantiqueira'};
  const f = () => NPCCena.ferramentas();
  const aviso = (t, d = 2.4) => f().api.aviso(t, d);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const angulo = a => Math.atan2(Math.sin(a), Math.cos(a));
  const rumoAte = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
  const criativo = () => typeof Modo === 'object' && Modo.criativo;
  const tem = t => typeof Inventario === 'object' && !!Inventario && Inventario.contar(t) > 0;
  const temChip = fac => tem('chip_' + fac);

  /* ---------------------------------------------------------------- o painel de teste, ao lado do jogo */
  function painelDeTeste(){
    const antes = $('modoJogo')?.closest('.so-cena'); if (!antes || $('testeDasTorres') || lab) return;
    const caixa = el('div', 'so-cena'); caixa.id = 'testeDasTorres';
    caixa.append(el('span', 'rotulo', 'Torretas das facções (teste)'));
    const lista = el('select'); lista.style.marginBottom = '6px'; lista.setAttribute('aria-label', 'Facção da área de torretas');
    for (const [id, c] of Object.entries(FAC)){ const o = el('option', '', c.nome); o.value = id; lista.append(o); }
    const pedido = (location.search.match(/[?&]torre=([a-z]+)/) || [])[1];
    lista.value = FAC[pedido] ? pedido : 'serra';
    const botao = (texto, faz) => { const b = el('button', 'larga', texto); b.type = 'button'; b.style.marginBottom = '6px'; b.addEventListener('click', () => { b.blur(); faz(lista.value); }); return b; };
    caixa.append(lista);
    if (!ativa){
      caixa.append(botao('Abrir o bairro nesta área (recarrega)', fac => { location.search = '?cena&mapa=bairro&tamanho=180&modo=criativo&torre=' + fac; }),
        el('p', 'nota', 'As áreas com torretas ficam no mapa do bairro.'));
    } else {
      caixa.append(botao('Ir até a área escolhida', irAte),
        botao('Pegar o embaralhador e 4 pilhas', () => { Inventario.receber({tipo:'embaralhador', n:1}); Inventario.receber({tipo:'pilha', n:4}); aviso('Embaralhador e pilhas no inventário (Y liga e desliga)', 3); }),
        botao('Pegar o chip desta facção', fac => { Inventario.receber({tipo:'chip_' + fac, n:1}); aviso('Chip ' + DE[fac] + ' no inventário', 2.4); }),
        botao('Religar todas as áreas', () => { religarTudo(); aviso('Todas as áreas voltaram: painel ligado, gerador inteiro e cofre cheio', 3); }),
        el('p', 'nota', 'Três jeitos de passar: desligar o painel (dentro, atrás dos sacos: vá abaixado), destruir o gerador (fora, nos fundos: chegue rente ao muro) ou o embaralhador (Y), que só engana as torretas da facção cujo chip você leva. Chips: com quem manda (em corpos).'));
    }
    caixa.append(botao('Abrir o laboratório de sistemas (recarrega)', () => { location.search = '?cena&mapa=laboratorio&modo=criativo'; }));
    /* o quarteirão de cidade (cidade-mapa.js): abrir, e ir direto até cada construção */
    caixa.append(el('span', 'rotulo', 'Cidade (teste)'));
    if (typeof RUAS_CIDADE === 'object') caixa.append(botao('🗺 Mapa da região (bairro até o centro)', () => { if (typeof Viagem === 'object' && Viagem) Viagem.abrirMapa(); }));
    if (typeof CidadeMapa === 'object' && CidadeMapa.ativo && !CidadeMapa.nomes.length) caixa.append(el('p', 'nota', 'Nesta quadra não há construção marcada. Use o mapa da região.'));
    else if (typeof CidadeMapa === 'object' && CidadeMapa.ativo){
      const onde = el('select'); onde.style.marginBottom = '6px'; onde.setAttribute('aria-label', 'Construção da cidade');
      CidadeMapa.nomes.forEach((n, i) => { const o = el('option', '', n.nome); o.value = i; onde.append(o); });
      caixa.append(onde, botao('Ir até a construção', () => { const n = CidadeMapa.nomes[Number(onde.value)]; Arena.liberarJogo(); Arena.irPara(n.x, n.z, n.rumo); }));
    } else caixa.append(botao('Abrir o quarteirão de cidade (recarrega)', () => { location.search = '?cena&mapa=cidade&modo=criativo'; }));    antes.before(caixa);
  }
  if (!ativa){ painelDeTeste(); return null; }

  /* ---------------------------------------------------------------- o que fica guardado */
  const CHAVE = typeof Modo === 'object' ? Modo.chave('wo-torretas') : 'wo-torretas';
  const nova = p => ({p, painel:true, vida:N.gerador.vida, cofre:false, hack:null, avisou:-99, torres:null, alvoGerador:null, malha:null, cabos:null, fumaca:0});
  const areas = TorretasPlanta.areas.map(nova);
  for (const A of areas) A.torres = A.p.torretas.map((t, i) => ({t, A, D:TorretasVoxel.TORRETAS[t.chave], R:N[t.tipo], yaw:t.rumo, pitch:0, estado:'vigiando', nivel:0, semVer:0, tempo:0, entre:0, resta:0, cad:0, travada:0, clarao:0, boca:0, interferencia:false, ultimo:null, vendo:false, fase:i * 2.1 + A.p.x, bipe:0, miraEm:-9, miraAte:1,
    alvo:{npc:true, bicho:true, torre:'torreta', ponto:null}}));
  for (const A of areas) A.alvoGerador = {npc:true, bicho:true, torre:'gerador', ponto:null, area:A};
  for (const A of areas) for (const T of A.torres) T.alvo.peca = T;
  if (!lab) try {
    const g = JSON.parse(localStorage.getItem(CHAVE));
    if (g) for (const A of areas){ const v = g[A.p.id]; if (!v) continue; A.painel = v.painel !== false; A.vida = Number.isFinite(v.vida) ? preso(v.vida, 0, N.gerador.vida) : N.gerador.vida; A.cofre = v.cofre === true; }
  } catch (e){}
  const salvar = () => { if (lab) return; try { localStorage.setItem(CHAVE, JSON.stringify(Object.fromEntries(areas.map(A => [A.p.id, {painel:A.painel, vida:A.vida, cofre:A.cofre}])))); } catch (e){} };
  const energia = A => A.vida > 0;
  const ligada = A => energia(A) && A.painel;
  const emAlerta = A => A.torres.some(T => T.estado === 'alerta');
  const amiga = fac => NPCCena.estado().dono?.fac === fac || N.chipSozinhoBasta && temChip(fac);
  function religarTudo(){ for (const A of areas){ A.painel = true; A.vida = N.gerador.vida; A.cofre = false; A.hack = null; for (const T of A.torres) acalmar(T); } salvar(); }
  function trocarFaccao(A, fac, tipos){
    if (!FAC[fac]) return;
    A.p.fac = fac; A.p.cores = {...A.p.cores, c0:FAC[fac].c0, c1:FAC[fac].c1, c2:FAC[fac].c2}; A.cabos = null;
    A.torres.forEach((T, i) => { const tipo = tipos?.[i] || T.t.tipo; T.t.fac = fac; T.t.tipo = tipo; T.t.chave = fac + '_' + tipo; T.D = TorretasVoxel.TORRETAS[T.t.chave]; T.R = N[tipo]; acalmar(T); });
  }
  function ligarPainel(A, ligado){ A.painel = ligado; A.hack = null; for (const T of A.torres) acalmar(T); }
  function porGerador(A, inteiro){ A.vida = inteiro ? N.gerador.vida : 0; A.hack = null; if (inteiro) for (const T of A.torres) acalmar(T); }
  function acalmar(T){ T.mira = null; T.estado = 'vigiando'; T.nivel = 0; T.semVer = 0; T.tempo = 0; T.resta = 0; T.interferencia = false; T.ultimo = null; }

  /* ---------------------------------------------------------------- o embaralhador */
  const emb = {ligado:false, resta:0};
  function alternar(){
    if (emb.ligado){ emb.ligado = false; aviso('Embaralhador desligado (resta ' + Math.ceil(emb.resta) + ' s de pilha)', 2); return true; }
    if (!tem('embaralhador')){ aviso('Você não tem o embaralhador. Fabrique em K → Fabricar', 2.8); return false; }
    if (emb.resta <= 0){
      if (!tem('pilha') && !criativo()){ aviso('O embaralhador precisa de uma pilha', 2.4); return false; }
      if (!criativo()) Inventario.gastar('pilha', 1);
      emb.resta = N.embaralhador.carga;
    }
    emb.ligado = true;
    contar('Embaralhador ligado: só engana a facção cujo chip você leva');
    const j = f().api.jog;
    f().api.tocar('estatica', [j.x, 1.2, j.z]);
    const perto = areas.filter(A => ligada(A) && A.torres.some(T => dist(T.t, j) <= N.embaralhador.raio));
    const semChip = perto.filter(A => !temChip(A.p.fac) && !amiga(A.p.fac));
    aviso(semChip.length ? '📡 Sem o chip ' + DE[semChip[0].p.fac] + ': as torretas deles perceberam a interferência!' : '📡 Embaralhador ligado: ' + Math.ceil(emb.resta) + ' s', 3.2);
    return true;
  }
  const embaralhada = T => emb.ligado && dist(T.t, f().api.jog) <= N.embaralhador.raio && temChip(T.t.fac);
  const interfere = T => emb.ligado && dist(T.t, f().api.jog) <= N.embaralhador.raio && !temChip(T.t.fac);

  /* ---------------------------------------------------------------- a torreta pensa */
  const alturaDoGiro = T => T.D.giro / 100;
  const origemDaVista = (T, rumo) => ({x:T.t.x + Math.sin(rumo) * .56, z:T.t.z + Math.cos(rumo) * .56, alto:alturaDoGiro(T) + .22 - 1.5});
  /* quem pode ser alvo agora. Os NPCs da facção da torreta são amigos dela */
  function candidatos(T, w){
    const lista = [];
    if (N.alvos.jogador && !amiga(T.t.fac) && !w.jogador.morto && w.jogador.ativo) lista.push({tipo:'eu', quem:w.jogador, p:w.jogador});
    if (N.alvos.zumbis) for (const z of w.zumbis) if (w.zumbiVivo(z)) lista.push({tipo:'zumbi', quem:z, p:z});
    if (N.alvos.npcs) for (const n of NPCCena.estado().lista) if (NPCs.vivo(n) && n.fac !== T.t.fac && !n.civil && !n.rendido && n.estado !== 'ferido' && n.estado !== 'caido') lista.push({tipo:'npc', quem:n, p:n});
    return lista;
  }
  /* o alvo mais perto que ela enxerga (o de antes leva vantagem, para não ficar trocando) */
  function olhar(T, w, solta, soVoce){
    const arco = T.t.arco + (T.estado === 'vigiando' ? 0 : N.arcoNoAlerta);
    let melhor = null, menor = 1e9;
    for (const c of candidatos(T, w)){
      if (soVoce && c.tipo !== 'eu') continue;
      const d = dist(T.t, c.p); if (d > T.R.alcance) continue;
      const nota = d - (c.quem === T.mira ? 3 : 0); if (nota >= menor) continue;
      const para = rumoAte(T.t, c.p); if (!solta && Math.abs(angulo(para - T.t.rumo)) > arco) continue;
      const deitado = c.tipo === 'zumbi' && Combate.noChao(c.quem), baixo = !!c.p.agachado;
      const topo = deitado ? .35 : baixo ? .95 : c.tipo === 'zumbi' ? 1.25 : 1.4;
      if (!w.visao(origemDaVista(T, para), c.p, (c.p.y || 0) + topo)) continue;
      menor = nota;
      melhor = {tipo:c.tipo, quem:c.quem, d, x:c.p.x, z:c.p.z, y:c.p.y || 0, altura:deitado ? .28 : baixo ? .75 : 1.15, agachado:baixo, correndo:!!c.p.correndo, andando:c.tipo === 'zumbi' ? false : !!c.p.andando};
    }
    return melhor;
  }
  const nomeDoAlvo = a => a.tipo === 'eu' ? 'você' : a.tipo === 'zumbi' ? 'um zumbi' : 'alguém ' + (DE[a.quem.fac] || 'de outra facção');
  const nomeDaTorre = T => 'Torreta ' + (T.t.tipo === 'fab' ? 'fabricada' : 'de sucata') + ' ' + DE[T.t.fac];
  /* o NPC que leva fogo de torreta vai procurar abrigo e avisa o grupo (a mesma reação de quem leva um susto) */
  const SEM_REAGIR = ['caido', 'resgate', 'susto', 'fugindo', 'abrigado', 'cambaleando', 'preso', 'derrubado', 'levantando', 'ferido', 'cliente', 'pulando'];
  function assustar(n, T){
    if (!NPCs.vivo(n) || SEM_REAGIR.includes(n.estado)) return;
    n.ultimo = {x:T.t.x, z:T.t.z, t:NPCCena.estado().tempo}; n.alvo = 'torre'; n.estado = 'susto'; n.tempo = 0; n.dura = .35; n.medo = true;
    contar(NPCs.nomeDaFaccao(n.fac) + ': um deles levou fogo da torreta e foi procurar abrigo', 'npcs');
  }
  function alarmar(T, j, interferencia = false){
    const era = T.estado;
    T.estado = 'alerta'; T.nivel = 1; T.semVer = 0; T.interferencia = interferencia; T.ultimo = {x:j.x, z:j.z, y:j.y || 0, altura:j.altura ?? 1.15};
    if (era !== 'alerta'){ T.entre = N.reage; T.resta = 0; f().api.tocar('toqueCelular', [T.t.x, 1.3, T.t.z]); }
  }
  /* quando uma dá o alarme, as outras da área ficam procurando (estão no mesmo painel) */
  function avisarArea(A, quem, j){
    let quantas = 0;
    for (const o of A.torres){ if (o === quem || embaralhada(o) || !['vigiando', 'detectando'].includes(o.estado)) continue; o.estado = 'procurando'; o.tempo = 0; o.ultimo = {x:j.x, z:j.z, y:j.y || 0, altura:j.altura ?? 1.15}; o.nivel = .35; quantas++; }
    if (quantas) contar('Alarme compartilhado pelo painel: ' + quantas + (quantas > 1 ? ' outras torretas passaram' : ' outra torreta passou') + ' a procurar');
    /* se o alvo é você, os NPCs por perto também ouvem */
    if (!j.tipo || j.tipo === 'eu') NPCCena.gancho.tiroOuvido?.(f().api.jog, .8);
  }
  function virar(T, quer, ritmo, dt, solta){
    /* sem "solta", ela não passa do arco: é o que deixa os pontos cegos */
    const arco = T.t.arco + (T.estado === 'vigiando' ? 0 : N.arcoNoAlerta);
    let alvo = quer;
    if (!solta) alvo = T.t.rumo + preso(angulo(quer - T.t.rumo), -arco, arco);
    const falta = solta ? angulo(alvo - T.yaw) : angulo(alvo - T.t.rumo) - angulo(T.yaw - T.t.rumo);
    T.yaw = angulo(T.yaw + preso(falta, -ritmo * dt, ritmo * dt));
    return Math.abs(angulo(quer - T.yaw));
  }
  function bocaNoMundo(T, k){
    const api = f().api, [bx, by, bz] = T.D.bocas[k % T.D.bocas.length], q = api.qm(api.qy(T.yaw), api.qx(-T.pitch));
    const v = api.girar(q, [bx / 100, bz / 100, by / 100]);
    return [T.t.x + v[0], alturaDoGiro(T) + v[1], T.t.z + v[2]];
  }
  function atirar(T, w, a){
    const R = T.R, api = f().api, d = a.d;
    const chance = preso(R.acerto - d * .018 - (a.correndo && a.andando ? .22 : 0) - (a.agachado ? .12 : 0), .1, R.acerto);
    const acertou = Math.random() < chance;
    T.boca++; T.clarao = .07;
    const de = bocaNoMundo(T, T.boca), alvoY = a.y + a.altura + .05;
    const ate = acertou ? [a.x, alvoY, a.z] : [a.x + (Math.random() - .5) * 1.5, Math.max(.05, alvoY + (Math.random() - .6) * 1.3), a.z + (Math.random() - .5) * 1.5];
    api.traco(de, ate);
    if (d < 45) api.tocar('tiro', 'pistola', Primeira.ficha('pistola'));
    const dir = [ate[0] - de[0], ate[1] - de[1], ate[2] - de[2]], c = Math.hypot(...dir) || 1;
    Efeitos.fumaca(de, dir.map(v => v / c), .3, .8);
    if (!acertou){ Efeitos.impacto(ate, [-dir[0] / c, .6, -dir[2] / c], '#B8B0A0', .6); if (a.tipo === 'npc') assustar(a.quem, T); return; }
    if (a.tipo === 'eu') w.tiroNoJogador({x:T.t.x, z:T.t.z, rumo:T.yaw}, R.dano);
    else if (a.tipo === 'zumbi'){
      const de_pe = w.zumbiVivo(a.quem);
      w.tiroNoZumbi({rumo:T.yaw, arma:'pistola'}, a.quem);
      if (de_pe && !w.zumbiVivo(a.quem)) contar(nomeDaTorre(T) + ' derrubou um zumbi', 'zumbis');
    } else {
      const fac = a.quem.fac, r = NPCs.ferir(NPCCena.estado(), a.quem, R.dano * 1.6, NPCs.zonaDoTiro(), 'torreta', w, true);
      /* o socorro precisa saber de que lado fica a torreta */
      if (a.quem.baque) a.quem.baque.de = {x:T.t.x, z:T.t.z};
      if (r.caiu){ a.quem.feridoDe = {x:T.t.x, z:T.t.z}; contar(nomeDaTorre(T) + ' deixou um NPC ferido no chão (' + NPCs.nomeDaFaccao(fac) + ')', 'npcs'); }
      if (r.matou){ a.quem.porTorreta = true; contar(nomeDaTorre(T) + ' derrubou um NPC (' + NPCs.nomeDaFaccao(fac) + ')', 'npcs'); } else assustar(a.quem, T);
    }
  }
  function pensar(T, w, dt, relogio){
    const A = T.A, j = w.jogador, R = T.R;
    T.clarao = Math.max(0, T.clarao - dt); T.vendo = false;
    if (!ligada(A)){ T.estado = 'desligada'; T.nivel = 0; T.pitch += (-.34 - T.pitch) * Math.min(1, dt * 2.2); return; }
    if (T.estado === 'desligada') acalmar(T);
    if (embaralhada(T)){
      T.estado = 'embaralhada'; T.nivel = 0; T.interferencia = false;
      T.yaw = angulo(T.yaw + (Math.sin(relogio * 7 + T.fase) * 1.6 + Math.sin(relogio * 19 + T.fase * 3) * 2.4) * dt);
      T.pitch += (Math.sin(relogio * 5.3 + T.fase) * .22 - .08 - T.pitch) * Math.min(1, dt * 5);
      return;
    }
    if (T.estado === 'embaralhada'){ T.estado = 'reiniciando'; T.tempo = 0; }
    if (T.estado === 'reiniciando'){ T.tempo += dt; T.pitch += (0 - T.pitch) * Math.min(1, dt * 3); if (T.tempo >= N.reinicia) acalmar(T); return; }
    if (interfere(T) && !amiga(T.t.fac) && !j.morto && j.ativo){
      /* sem o chip, o sinal embaralhado denuncia: ela entra em alerta e vira para onde for preciso */
      if (T.estado !== 'alerta' || !T.interferencia){
        alarmar(T, j, true);
        if (relogio - A.avisou > 6){ A.avisou = relogio; aviso('⚠ Sem o chip ' + DE[T.t.fac] + ': a torreta percebeu a interferência!', 3); contar('Sem o chip, o embaralhador denunciou você: ' + nomeDaTorre(T) + ' entrou em alerta'); avisarArea(A, T, j); }
      }
      T.ultimo = {x:j.x, z:j.z, y:j.y || 0, altura:1.15};
    }
    const solta = T.interferencia && T.estado === 'alerta';
    const alvo = olhar(T, w, solta, solta);
    T.vendo = !!alvo;
    if (alvo) T.mira = alvo.quem;
    const ponto = a => ({x:a.x, z:a.z, y:a.y, altura:a.altura, tipo:a.tipo});
    const subir = a => { const quer = Math.atan2((a.y || 0) + (a.altura ?? 1.15) - alturaDoGiro(T) - .2, Math.max(1, dist(T.t, a))); T.pitch += (preso(quer, -.5, .4) - T.pitch) * Math.min(1, dt * 5); };
    if (T.estado === 'vigiando' || T.estado === 'detectando'){
      if (alvo){
        T.nivel += dt / R.detecta * (alvo.agachado ? .55 : 1) * (alvo.correndo && alvo.andando ? 1.5 : alvo.andando || alvo.tipo === 'zumbi' ? 1 : .8) * (alvo.d < 5 ? 1.6 : 1);
        if (T.estado === 'vigiando'){ T.estado = 'detectando'; T.bipe = 0; }
        T.ultimo = ponto(alvo);
      } else T.nivel = Math.max(0, T.nivel - dt * .6);
      if (T.nivel >= 1 && T.ultimo){
        const quem = ponto(alvo || T.ultimo); alarmar(T, quem);
        if (quem.tipo === 'eu') aviso('⚠ A torreta ' + DE[T.t.fac] + ' viu você!', 2);
        contar(nomeDaTorre(T) + ' reconheceu ' + (alvo ? nomeDoAlvo(alvo) : 'um alvo') + ' e abriu fogo');
        avisarArea(A, T, quem); return;
      }
      if (T.nivel <= 0) T.estado = 'vigiando';
      if (T.estado === 'detectando'){ virar(T, rumoAte(T.t, T.ultimo), R.giro * .6, dt); subir(T.ultimo); }
      else { virar(T, T.t.rumo + Math.sin(relogio * .5 * (T.t.tipo === 'fab' ? 1.25 : 1) + T.fase) * T.t.arco, R.giro * .4, dt); T.pitch += (-.03 - T.pitch) * Math.min(1, dt * 2); }
      return;
    }
    if (T.estado === 'alerta'){
      if (alvo){ T.semVer = 0; T.ultimo = ponto(alvo); } else T.semVer += dt;
      const falta = virar(T, rumoAte(T.t, T.ultimo), R.giro, dt, solta);
      subir(T.ultimo);
      if (T.travada > 0) T.travada -= dt;
      else if (alvo && falta < .14){
        if (T.resta <= 0){ if ((T.entre -= dt) <= 0){ T.resta = R.rajada; T.cad = 0; Combate.barulho(f().mundo(), T.t, 18); } }
        else if ((T.cad -= dt) <= 0){
          atirar(T, w, alvo); T.cad = R.cadencia;
          if (--T.resta <= 0){ T.entre = R.pausa; if (Math.random() < R.engasga){ T.travada = R.travada; contar(nomeDaTorre(T) + ' engasgou por ' + R.travada.toString().replace('.', ',') + ' s'); f().api.tocar('material', [T.t.x, 1.1, T.t.z], 'marreta'); Efeitos.faisca(bocaNoMundo(T, 0), [0, 1, 0], .7); if (dist(T.t, j) < 20 && !lab) aviso('A torreta de sucata engasgou: agora!', 1.4); } }
        }
      } else if (!T.vendo) T.resta = 0;
      if (T.semVer > N.perde){ T.estado = 'procurando'; T.tempo = 0; T.interferencia = false; T.nivel = .35; contar(nomeDaTorre(T) + ' perdeu o alvo de vista e está procurando'); }
      return;
    }
    /* procurando */
    T.tempo += dt;
    if (alvo){ T.nivel += dt / R.detecta * 2.4; T.ultimo = ponto(alvo); if (T.nivel >= 1){ alarmar(T, ponto(alvo)); contar(nomeDaTorre(T) + ' achou ' + nomeDoAlvo(alvo) + ' e abriu fogo'); return; } }
    virar(T, rumoAte(T.t, T.ultimo) + Math.sin(T.tempo * 2.2 + T.fase) * .4, R.giro * .55, dt);
    subir(T.ultimo);
    if (T.tempo > N.procura) acalmar(T);
  }

  /* ---------------------------------------------------------------- o passo */
  let relogio = 0, chegou = false;
  function irAte(fac){
    const A = areas.find(a => a.p.fac === fac); if (!A){ aviso('Essa área não coube neste tamanho de mapa. Use o bairro de 180 m', 3); return; }
    const j = f().api.jog, c = A.p.chegada, e = Cena.estado();
    j.x = c.x; j.z = c.z; j.rumo = c.rumo; if (e){ e.x = c.x; e.z = c.z; }
    aviso(A.p.nome + ': a entrada está à sua frente', 3);
  }
  function passo(dt, ctx){
    relogio += dt;
    const j = f().api.jog;
    if (!chegou){ chegou = true; const pedido = (location.search.match(/[?&]torre=([a-z]+)/) || [])[1]; if (pedido && FAC[pedido]) irAte(pedido); }
    if (emb.ligado){
      if (!tem('embaralhador')) emb.ligado = false;
      else if ((emb.resta -= dt) <= 0){ emb.resta = 0; emb.ligado = false; aviso('📡 A pilha do embaralhador acabou', 2.4); }
    }
    let w = null;
    for (const A of areas){
      if (Math.hypot(A.p.x - j.x, A.p.z - j.z) > 55){ if (emAlerta(A)) for (const T of A.torres) acalmar(T); continue; }
      w ||= NPCCena.mundoDosNPCs(ctx);
      /* a visão da cobertura confere quem olha; a torreta usa a mesma regra de quem anda */
      for (const T of A.torres) pensar(T, w, dt, relogio);
      for (const T of A.torres) if (T.estado === 'detectando' && (T.bipe -= dt) <= 0){ T.bipe = .6 - T.nivel * .4; if (dist(T.t, j) < 20) f().api.tocar('marcador'); }
      if (A.hack) passoDoPainel(A, dt);
    }
    atualizarFaixa();
  }
  function passoDoPainel(A, dt){
    const h = A.hack, j = f().api.jog, m = f().mundo();
    const parou = Math.hypot(j.x - h.x, j.z - h.z) > N.painel.mexeu ? 'Você se mexeu: o painel voltou ao começo' : m.jog.vida < h.vida - .01 ? 'Você levou dano: o painel voltou ao começo' : emAlerta(A) ? 'Painel travado: as torretas entraram em alerta' : !energia(A) ? 'O painel ficou sem energia' : null;
    if (parou){ A.hack = null; aviso(parou, 2.4); return; }
    h.t += dt;
    if (h.t >= N.painel.tempo){ A.hack = null; A.painel = false; salvar(); contar('Você desligou as torretas pelo painel'); f().api.tocar('material', [A.p.painel.x, 1.1, A.p.painel.z], 'taco_pregos'); aviso('Painel desligado: as torretas ' + DE[A.p.fac] + ' apagaram', 3.2); ganhar(); }
  }
  const ganhar = () => { if (typeof Progressao === 'object') Progressao?.ganhar('fabricar'); };

  /* ---------------------------------------------------------------- bater e atirar no gerador (e nas torretas) */
  function caixaGirada(api, o, d, x, z, rumo, caixa){
    const c = Math.cos(rumo), s = Math.sin(rumo), dx = o[0] - x, dz = o[2] - z;
    const r = api.raioCaixa([dx * c - dz * s, o[1], dx * s + dz * c], [d[0] * c - d[2] * s, d[1], d[0] * s + d[2] * c], caixa);
    return r && r.t >= 0 ? {t:r.t, n:[r.n[0] * c + r.n[2] * s, r.n[1], r.n[2] * c - r.n[0] * s]} : null;
  }
  function raio(o, d, melhor){
    const api = f().api;
    for (const A of areas){
      if (Math.hypot(A.p.x - o[0], A.p.z - o[2]) > 75) continue;
      const testa = (alvo, x, z, rumo, caixa) => {
        const r = caixaGirada(api, o, d, x, z, rumo, caixa);
        /* a folga de 8 cm: a peça fica dentro da caixa sólida, que o raio das paredes acerta antes */
        if (r && r.t - .08 < melhor.t){ alvo.ponto = [o[0] + d[0] * r.t, o[1] + d[1] * r.t, o[2] + d[2] * r.t]; alvo.normal = r.n; melhor = {t:r.t - .08, tipo:'zumbi', zumbi:alvo, peca:'torax', n:r.n}; }
      };
      testa(A.alvoGerador, A.p.gerador.x, A.p.gerador.z, A.p.gerador.rumo, [-.47, .47, 0, .72, -.31, .31]);
      for (const T of A.torres) testa(T.alvo, T.t.x, T.t.z, T.yaw, [-.37, .37, 0, alturaDoGiro(T) + .46, -.37, .37]);
    }
    return melhor;
  }
  let avisouBlindada = -99;
  function atingir(alvo, golpe){
    const api = f().api, m = f().mundo(), p = alvo.ponto || [0, 1, 0];
    Efeitos.faisca(p, alvo.normal || [0, 1, 0], golpe.tiro ? .7 : golpe.forte ? 1 : .6);
    api.tocar('material', p, 'marreta');
    api.acertou(false);
    if (alvo.torre === 'torreta'){
      const T = alvo.peca, j = api.jog;
      if (relogio - avisouBlindada > 5){ avisouBlindada = relogio; aviso('A torreta é blindada: use o painel, o gerador ou o embaralhador', 2.8); }
      if (ligada(T.A) && !amiga(T.t.fac) && !embaralhada(T) && (T.estado === 'vigiando' || T.estado === 'detectando')){ T.estado = 'procurando'; T.tempo = 0; T.nivel = .5; T.ultimo = {x:j.x, z:j.z, y:j.y || 0}; }
      return null;
    }
    const A = alvo.area, G = A.p.gerador;
    if (!energia(A)) return null;
    A.vida = Math.max(0, A.vida - (golpe.tiro ? Math.max(24, golpe.dano) : golpe.dano * (golpe.forte ? 1.35 : 1)));
    Combate.barulho(m, G, N.gerador.barulho);
    NPCCena.gancho.tiroOuvido?.(api.jog, .5);
    if (A.vida <= 0){
      A.hack = null;
      for (let i = 0; i < 3; i++) Efeitos.faisca([G.x + (i - 1) * .22, .6 + i * .06, G.z], [0, 1, 0], 1.4);
      Efeitos.fumaca([G.x, .65, G.z], [0, 1, 0], 2.4, 1.6);
      api.tocar('quebrar'); ganhar(); contar('Gerador destruído: as torretas ficaram sem energia', 'energia');
      aviso('Gerador destruído: as torretas ' + DE[A.p.fac] + ' ficaram sem energia', 3.4);
    } else aviso('Gerador das torretas: ' + Math.ceil(A.vida / N.gerador.vida * 100) + '%', 1.2);
    salvar();
    return null;                                              /* sem retorno: não há sangue nem desgaste de corpo */
  }

  /* ---------------------------------------------------------------- o que dá para fazer com E */
  /* o cofre só abre com a área vencida: sem energia, painel desligado, ou todas as torretas enganadas */
  const vencida = A => !ligada(A) || A.torres.every(T => amiga(T.t.fac) || T.estado === 'embaralhada');
  const SAQUE = () => {
    const um = l => l[Math.floor(Math.random() * l.length)], n = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    return [{tipo:'sucata', n:n(2, 3)}, {tipo:'eletronico', n:n(1, 3)}, {tipo:'pilha', n:n(2, 3)}, {tipo:um(['pregos', 'fita', 'borracha', 'plastico', 'corda']), n:2}, {tipo:um(['kit', 'remedio', 'bandagem']), n:1},
      {tipo:um(['lata', 'carne', 'rapadura', 'doce']), n:1, pct:100}, ...(Math.random() < .6 ? [{tipo:'municao', n:n(2, 4)}] : []), ...(Math.random() < .35 ? [{tipo:'peca', n:1}] : [])];
  };
  function oferta(e, jogo){
    if (NPCCena.gancho.lenha?.carregando()) return null;
    const px = e.x + Math.sin(jogo.rumo) * .6, pz = e.z + Math.cos(jogo.rumo) * .6, perto = (q, r) => Math.hypot(q.x - px, q.z - pz) < r;
    for (const A of areas){
      if (Math.hypot(A.p.x - e.x, A.p.z - e.z) > 14) continue;
      if (perto(A.p.painel, N.painel.alcance)){
        if (!energia(A)) return {tipo:'extra', pode:false, texto:'Painel sem energia', faz:() => {}};
        if (!A.painel) return {tipo:'extra', pode:true, texto:'E: religar as torretas', faz:() => { A.painel = true; for (const T of A.torres) acalmar(T); salvar(); aviso('Torretas religadas', 2); }};
        if (A.hack) return {tipo:'extra', pode:false, texto:'Desligando… fique parado', faz:() => {}};
        if (emAlerta(A)) return {tipo:'extra', pode:false, texto:'Painel travado: torretas em alerta', faz:() => {}};
        return {tipo:'extra', pode:true, texto:'E: desligar as torretas pelo painel (' + N.painel.tempo + ' s parado)', faz:() => { const j = f().api.jog; A.hack = {t:0, x:j.x, z:j.z, vida:f().mundo().jog.vida}; f().api.parar?.(); }};
      }
      if (perto(A.p.gerador, 1.1)) return {tipo:'extra', pode:false, texto:energia(A) ? 'Gerador das torretas (' + Math.ceil(A.vida / N.gerador.vida * 100) + '%): bata ou atire nele' : 'Gerador destruído', faz:() => {}};
      if (perto(A.p.cofre, 1.15)){
        if (A.cofre) return {tipo:'extra', pode:false, texto:'O cofre está vazio', faz:() => {}};
        if (!vencida(A)) return {tipo:'extra', pode:false, texto:'Cofre travado: as torretas da área estão ligadas', faz:() => {}};
        return {tipo:'extra', pode:true, texto:'E: abrir o cofre', faz:() => { if (A.cofre) return; A.cofre = true; salvar(); const itens = SAQUE(); for (const i of itens) Inventario.receber(i); f().api.tocar('material', [A.p.cofre.x, .6, A.p.cofre.z], 'taco_pregos'); ganhar(); aviso('Cofre aberto: ' + itens.map(i => (i.n > 1 ? i.n + '× ' : '') + (Itens.CAT[i.tipo]?.nome || i.tipo).toLowerCase()).join(', '), 4); }};
      }
    }
    return null;
  }

  /* ---------------------------------------------------------------- o desenho */
  const PERTO = lab ? 70 : 30, LONGE = 80;
  const malhas = new Map(), doMuro = new Map(), simples = new Map();
  let porMontar = 1, muroPorMontar = 2;
  function peca(nome){
    if (!malhas.has(nome) && porMontar > 0){ porMontar--; malhas.set(nome, f().api.malha(nome === 'gerador' ? Montados.quads('gerador') : ComidaVoxel.quads(nome))); }
    return malhas.get(nome) || null;
  }
  function pecaDoMuro(nome, fino){
    const chave = nome + (fino ? '|fino' : '');
    if (!doMuro.has(chave)){
      if (muroPorMontar <= 0) return null;
      muroPorMontar--;
      const lista = MuroVoxel.quads(nome, fino);
      doMuro.set(chave, lista.length ? f().api.malha(lista) : false); MuroVoxel.largar(nome, fino);
    }
    return doMuro.get(chave);
  }
  function malhaDeBlocos(blocos){
    const api = f().api, q = [];
    for (const [x0, x1, y0, y1, z0, z1, cor] of blocos) api.bloco(q, x0, x1, y0, y1, z0, z1, cor);
    return api.malha(q);
  }
  /* os fios no chão, com uma marca da cor da facção a cada meio metro */
  function blocosDosCabos(A){
    const q = [];
    A.p.cabos.forEach((pts, c) => {
      for (let i = 0; i + 1 < pts.length; i++){
        const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, comp = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(comp / .16));
        for (let k = 0; k < n; k++){
          const x = a.x + dx * (k + .5) / n, z = a.z + dz * (k + .5) / n, marca = k % 4 === 0, r = marca ? .036 : .028, alto = .045 + c * .0018 + i * .0004 + (k % 2) * .0006;
          q.push([x - r, x + r, .012, alto + (marca ? .007 : 0), z - r, z + r, marca ? A.p.cores.c2 : '#141416']);
        }
      }
    });
    return q;
  }
  /* de longe: poucos blocos na cor da facção */
  function torreSimples(T){
    const C = FAC[T.t.fac], chave = T.t.chave;
    if (!simples.has(chave)) simples.set(chave, {
      base:malhaDeBlocos([[-.28, .28, 0, .12, -.28, .28, C.c1], [-.14, .14, .12, T.D.giro / 100, -.14, .14, T.t.tipo === 'fab' ? C.c0 : '#6E6A60']]),
      cabeca:malhaDeBlocos([[-.2, .2, .04, .34, -.22, .15, C.c0], [-.21, .21, .16, .22, -.23, .16, C.c2], [-.05, .05, .15, .23, .15, .5, '#2E3238']])});
    return simples.get(chave);
  }
  const COR_DA_LUZ = (T, t) => T.estado === 'alerta' ? (Math.sin(t * 16) > 0 ? '#FF3020' : '#7A100A') : T.estado === 'detectando' ? '#FFD23A' : T.estado === 'procurando' ? '#FF8A1E' : T.estado === 'reiniciando' ? (Math.sin(t * 9) > 0 ? '#FFD23A' : '#4A3A10') : T.estado === 'embaralhada' ? (Math.sin(t * 13 + T.fase) > 0 ? '#B060FF' : '#38E0E0') : '#35E06C';
  function desenharTorre(T, d){
    const api = f().api, giro = alturaDoGiro(T), desligada = T.estado === 'desligada';
    const q = api.qm(api.qy(T.yaw), api.qx(-T.pitch)), pivo = [T.t.x, giro, T.t.z];
    const base = d < PERTO ? peca('torre_base_' + T.t.chave) : null, cabeca = d < PERTO ? peca('torre_cab_' + T.t.chave) : null;
    const s = base && cabeca ? null : torreSimples(T);
    const treme = T.estado === 'embaralhada' ? Math.sin(relogio * 47 + T.fase) * .008 : T.clarao > 0 ? -.012 : 0;
    api.desenha(base || s.base, api.matriz([T.t.x, 0, T.t.z], api.qy(T.t.rumo)));
    api.desenha(cabeca || s.cabeca, api.matriz([pivo[0] + Math.sin(T.yaw) * treme, pivo[1], pivo[2] + Math.cos(T.yaw) * treme], q));
    const em = ([x, y, z]) => { const v = api.girar(q, [x / 100, z / 100, y / 100]); return [pivo[0] + v[0], pivo[1] + v[1], pivo[2] + v[2]]; };
    const corDela = desligada ? '#2A2A2E' : COR_DA_LUZ(T, relogio);
    api.cubo(em(T.D.luz), q, [.05, .034, .05], corDela, desligada ? 0 : 1);
    /* a luz de estado dela ilumina de leve em volta, na própria cor */
    if (!desligada && api.luz && /^#[0-9a-f]{6}$/i.test(corDela)) api.luz(em(T.D.luz), [1, 3, 5].map(i => parseInt(corDela.slice(i, i + 2), 16) / 255), 1.3, .32);
    if (desligada) return;
    if (T.clarao > 0){ const b = bocaNoMundo(T, T.boca); api.cubo(b, q, [.09, .09, .14], '#FFD23A', 1); api.cubo(b, q, [.15, .04, .05], '#FFF3B0', 1); api.cubo(b, q, [.04, .15, .04], '#FF8A1E', 1); }
    if (T.estado === 'embaralhada'){
      /* o chiado: cubinhos que pulam em volta da cabeça */
      for (let i = 0; i < 9; i++){ const a = Math.floor(relogio * 11) * 2.399 + i * 1.7 + T.fase, r = .22 + (i % 3) * .08; api.cubo([pivo[0] + Math.sin(a) * r, pivo[1] + .08 + (a * 1.3 % .42), pivo[2] + Math.cos(a) * r], null, [.024, .024, .024], i % 2 ? '#B060FF' : '#38E0E0', 1); }
      return;
    }
    /* a linha de mira: mostra para onde ela está olhando e até onde enxerga */
    if (d < 40 && T.estado !== 'reiniciando'){
      const a = em(T.D.olho), alc = T.R.alcance, fim = {x:T.t.x + Math.sin(T.yaw) * alc, z:T.t.z + Math.cos(T.yaw) * alc}, yFim = preso(a[1] + Math.tan(T.pitch) * alc, .08, 2.2);
      const origem = {x:T.t.x + Math.sin(T.yaw) * .56, z:T.t.z + Math.cos(T.yaw) * .56};
      /* até onde a linha vai: no bairro há muita parede para conferir, então isto é refeito umas 12 vezes por segundo */
      if (!(relogio - T.miraEm < .08)){ T.miraEm = relogio; T.miraAte = NPCCena.ateOnde(origem, a[1], fim, yFim); }
      const k = T.miraAte, b = [origem.x + (fim.x - origem.x) * k, a[1] + (yFim - a[1]) * k, origem.z + (fim.z - origem.z) * k];
      api.risco(a, b, T.estado === 'alerta' ? .012 : .005, T.estado === 'detectando' ? '#FFD23A' : '#FF3020', 1);
      api.cubo(b, null, [.035, .035, .035], T.estado === 'detectando' ? '#FFD23A' : '#FF3020', 1);
    }
  }
  function desenhar(){
    const api = f().api, j = api.jog, parado = api.matriz([0, 0, 0]);
    porMontar = 1; muroPorMontar = 2;
    for (const A of areas){
      const longe = Math.hypot(A.p.x - j.x, A.p.z - j.z); if (longe > LONGE + 14) continue;
      A.malha ||= malhaDeBlocos(A.p.visual); A.cabos ||= malhaDeBlocos(blocosDosCabos(A));
      api.desenha(A.malha, parado);
      if (longe < 45) api.desenha(A.cabos, parado);
      if (typeof MuroVoxel === 'object') for (const p of A.p.muro){
        const d = Math.hypot(p.x - j.x, p.z - j.z); if (d > LONGE) continue;
        const m = d < (lab ? 40 : 17) ? pecaDoMuro(p.nome, true) || pecaDoMuro(p.nome, false) : pecaDoMuro(p.nome, false);
        if (m) api.desenha(m, p.M);
      }
      for (const T of A.torres){ const d = dist(T.t, j); if (d < LONGE) desenharTorre(T, d); }
      if (longe > 45) continue;
      /* o painel e a luz dele: vermelha com as torretas ligadas, verde desligadas */
      const P = A.p.painel, mp = peca('painel_torre_' + A.p.fac);
      const giro = (o, x, y, z) => [o.x + x * Math.cos(o.rumo) + z * Math.sin(o.rumo), y, o.z - x * Math.sin(o.rumo) + z * Math.cos(o.rumo)];
      if (mp) api.desenha(mp, api.matriz([P.x, 0, P.z], api.qy(P.rumo)));
      else api.cubo([P.x, .7, P.z], api.qy(P.rumo), [.4, 1.4, .18], A.p.cores.c1, 0);
      api.cubo(giro(P, .17, 1.4, -.02), api.qy(P.rumo), [.06, .05, .06], !energia(A) ? '#2A2A2E' : !A.painel ? '#35E06C' : emAlerta(A) && Math.sin(relogio * 14) > 0 ? '#7A100A' : '#FF3020', energia(A) ? 1 : 0);
      if (A.hack){ const k = A.hack.t / N.painel.tempo; for (let i = 0; i < 8; i++) api.cubo(giro(P, -.19 + i * .054, 1.56, .04), api.qy(P.rumo), [.044, .044, .02], i / 8 < k ? '#35E06C' : '#2A2A2E', i / 8 < k ? 1 : 0); }
      /* o gerador e a placa */
      const G = A.p.gerador, mg = typeof Montados === 'object' && Montados ? peca('gerador') : null;
      if (mg) api.desenha(mg, api.matriz([G.x, energia(A) ? Math.abs(Math.sin(relogio * 41)) * .0022 : 0, G.z], api.qy(G.rumo)), energia(A) ? [1, 1, 1] : [.42, .38, .36]);
      else api.cubo([G.x, .36, G.z], api.qy(G.rumo), [.9, .66, .55], energia(A) ? '#C9302C' : '#3A2A28', 0);
      if (mg && energia(A)) for (const [x, y, z, w, h, d2, cor, brilha] of Montados.vivos('gerador', {ligado:true}, relogio * 9)) api.cubo(giro(G, x, y + h / 2, z), api.qy(G.rumo), [w, h, d2], cor, brilha);
      if (!energia(A)) for (let i = 0; i < 12; i++){ const v = (relogio * .34 + i / 12) % 1, l = .09 + v * .22; api.cubo(giro(G, -.16 + Math.sin(i * 2.4 + v * 4) * v * .2, .62 + v * 1.5, Math.cos(i * 1.9) * v * .16), null, [l * (1 - v * .4), l * (1 - v * .4), l * (1 - v * .4)], v < .3 ? '#2A2A30' : v < .65 ? '#55555C' : '#86868E', 0); }
      else if (A.vida < N.gerador.vida * .5 && Math.sin(relogio * 5 + A.p.x) > .96) Efeitos.faisca([G.x, .6, G.z], [0, 1, 0], .35);
      const ms = peca('placa_gerador_' + A.p.fac);
      if (ms) api.desenha(ms, api.matriz([A.p.placa.x, 0, A.p.placa.z], api.qy(A.p.placa.rumo)));
      /* a luz do cofre */
      api.cubo(giro(A.p.cofre, 0, .86, 0), api.qy(A.p.cofre.rumo), [.12, .05, .06], A.cofre ? '#3A3A3E' : vencida(A) ? '#35E06C' : '#FF3020', A.cofre ? 0 : 1);
    }
  }

  /* ---------------------------------------------------------------- a faixa na tela e a tecla */
  let faixa = null, ultimaFaixa = '';
  function montarTela(){
    const estilo = el('style');
    estilo.textContent = `#faixaDasTorres{position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:3;width:max-content;max-width:min(430px,calc(100% - 190px));text-align:center;background:rgba(15,15,18,.82);color:#fff;border-bottom:3px solid #ff3020;padding:6px 12px;font:700 12px/1.45 Inter,system-ui,sans-serif;pointer-events:none}
      #faixaDasTorres b{display:block;font-size:13px}#faixaDasTorres.livre{border-color:#35e06c}#faixaDasTorres i{display:block;height:7px;background:rgba(255,255,255,.18);margin-top:4px}#faixaDasTorres i span{display:block;height:100%;background:#35e06c}
      #faixaDasTorres button{pointer-events:auto;margin-top:5px;background:#2a2a30;color:#fff;border:1px solid rgba(255,255,255,.35);padding:4px 10px;font:800 12px Inter,system-ui,sans-serif;cursor:pointer}#faixaDasTorres button.ligado{background:#8a46d6}
      #faixaDasTorres[hidden],#faixaDasTorres i[hidden],#faixaDasTorres button[hidden]{display:none}body.mochilaAberta #faixaDasTorres,body.progressoAberto #faixaDasTorres,body.conversando #faixaDasTorres{display:none}`;
    document.head.append(estilo);
    faixa = el('div'); faixa.id = 'faixaDasTorres'; faixa.hidden = true;
    const titulo = el('b'), linha = el('span'), barra = el('i'), cheio = el('span'), botao = el('button'); barra.append(cheio); botao.type = 'button';
    botao.addEventListener('click', () => { botao.blur(); alternar(); });
    for (const t of ['pointerdown', 'mousedown', 'click']) botao.addEventListener(t, ev => ev.stopPropagation());
    faixa.append(titulo, linha, barra, botao);
    faixa.partes = {titulo, linha, barra, cheio, botao};
    document.querySelector('.tela').append(faixa);
  }
  function atualizarFaixa(){
    if (!faixa) return;
    const j = f().api.jog;
    const A = areas.filter(a => Math.hypot(a.p.x - j.x, a.p.z - j.z) < 24).sort((a, b) => Math.hypot(a.p.x - j.x, a.p.z - j.z) - Math.hypot(b.p.x - j.x, b.p.z - j.z))[0];
    const temEmb = tem('embaralhador');
    if (lab && !A?.hack && !emb.ligado){ if (!faixa.hidden) faixa.hidden = true; ultimaFaixa = ''; return; }
    if (!A && !emb.ligado){ if (!faixa.hidden) faixa.hidden = true; ultimaFaixa = ''; return; }
    const P = faixa.partes, vistas = A ? A.torres.filter(T => T.estado === 'detectando') : [];
    const titulo = A ? A.p.nome : 'Embaralhador de sinal';
    const linha = !A ? 'Ligado: ' + Math.ceil(emb.resta) + ' s de pilha' : (!energia(A) ? 'Gerador destruído: torretas sem energia' : !A.painel ? 'Torretas desligadas pelo painel' : amiga(A.p.fac) ? 'É a sua comunidade: as torretas não atiram' : emAlerta(A) ? '⚠ TORRETAS EM ALERTA' : vistas.length ? 'Uma torreta está vendo alguma coisa…' : A.torres.every(T => T.estado === 'embaralhada') ? 'Torretas embaralhadas' : 'Torretas ligadas') +
      (A && ligada(A) ? ' · chip: ' + (temChip(A.p.fac) ? 'você tem' : 'você não tem') + ' · gerador ' + Math.ceil(A.vida / N.gerador.vida * 100) + '%' : '');
    const barra = A?.hack ? A.hack.t / N.painel.tempo : vistas.length ? Math.max(...vistas.map(T => T.nivel)) : -1;
    const botao = temEmb ? (emb.ligado ? '📡 Desligar o embaralhador (Y) · ' + Math.ceil(emb.resta) + ' s' : '📡 Ligar o embaralhador (Y)') : '';
    const assinatura = [titulo, linha, Math.round(barra * 40), botao].join('|');
    if (assinatura === ultimaFaixa && !faixa.hidden) return;
    ultimaFaixa = assinatura; faixa.hidden = false;
    P.titulo.textContent = titulo; P.linha.textContent = linha; P.barra.hidden = barra < 0; P.cheio.style.width = Math.round(preso(barra, 0, 1) * 100) + '%';
    P.cheio.style.background = A?.hack ? '#35e06c' : '#ffd23a';
    P.botao.hidden = !botao; P.botao.textContent = botao; P.botao.classList.toggle('ligado', emb.ligado);
    faixa.classList.toggle('livre', !!A && vencida(A));
  }
  addEventListener('keydown', e => {
    if (e.key?.toLowerCase() !== 'y' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target?.matches?.('input, textarea, select')) return;
    if (NPCCena.gancho.telaAberta?.() || document.body.classList.contains('mochilaAberta')) return;
    alternar();
  });

  montarTela(); painelDeTeste();
  const antes = NPCCena.gancho.caca;
  NPCCena.gancho.caca = {
    raio:(o, d, melhor) => raio(o, d, antes ? antes.raio(o, d, melhor) : melhor),
    atingir:(n, parte, golpe) => n.torre ? atingir(n, golpe) : antes.atingir(n, parte, golpe),
    alvos:() => antes?.alvos() || [],
  };
  NPCCena.gancho.extras.push({passo, desenhar, zerar(){ emb.ligado = false; emb.resta = 0; chegou = false; for (const A of areas){ A.hack = null; for (const T of A.torres) acalmar(T); } ultimaFaixa = ''; if (faixa) faixa.hidden = true; }});
  Cena.ofertasExtras.unshift(oferta);
  return {N, areas:() => areas, embaralhador:() => emb, alternar, irAte, religarTudo, trocarFaccao, ligarPainel, porGerador, ouvir:fn => ouvintes.push(fn)};
})();
