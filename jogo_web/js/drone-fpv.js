/* Drone FPV do jogador: colocacao animada, voo com inercia, mapeamento e projeteis hostis. */
/* os drones do jogador (a chave é o item da mochila; o primeiro que ele tiver nesta ordem é o do botão). Números provisórios:
   bateria em segundos · vel = [normal, turbo] · sinal = [fica fraco, cai] em metros · mapa = raio que ele enxerga ·
   raio e meia = o corpo que bate nas paredes · alvo = quão perto uma pedra precisa passar · chao = altura do meio, pousado */
/* os .vox têm cubinho de meio centímetro (voxel:.005) e saem de modelos/gerar_drones_finos.py; chao = metade da altura.
   farol = acende uma luz forte enquanto voa. Nenhum drone carrega arma. */
const fichaDeDrone = (nome, arquivo, bateria, vel, acel, sinal, mapa, impactos, raio, meia, alvo, alturaCm, mais) =>
  ({nome, vox:'modelos/' + arquivo + '.vox?v=2912v', voxel:.005, bateria, vel, acel, sinal, mapa, impactos, raio, meia, alvo, chao:alturaCm / 200, ...mais});
const MODELOS_DE_DRONE = {
  drone:fichaDeDrone('Drone FPV', 'drone-fpv-fino', 60, [7.5, 10], [11, 18], [45, 60], 52, 4, .24, .14, .48, 13),
  drone_longo:fichaDeDrone('Mini FPV de longo alcance', 'mini-longo-fino', 110, [7, 9], [9, 14], [75, 100], 62, 3, .15, .08, .4, 11.5),
  drone_corrida:fichaDeDrone('Mini FPV de corrida', 'mini-corrida-fino', 35, [10, 15], [16, 26], [40, 55], 45, 2, .13, .07, .36, 9.5),
  drone_whoop:fichaDeDrone('Mini FPV protegido', 'mini-whoop-fino', 40, [5, 7], [10, 14], [28, 38], 35, 3, .1, .07, .34, 7.5),
  drone_sucata:fichaDeDrone('Mini FPV de sucata', 'mini-sucata-fino', 25, [5.5, 7], [8, 12], [22, 32], 28, 2, .12, .07, .38, 9),
  drone_nano:fichaDeDrone('Nano drone de palma', 'drone-nano', 22, [4, 5.5], [9, 13], [18, 26], 22, 1, .06, .04, .24, 6),
  drone_dutos:fichaDeDrone('Mini FPV com dutos', 'drone-dutos', 45, [6, 9], [11, 17], [35, 48], 40, 4, .13, .07, .4, 8.5),
  drone_armacao:fichaDeDrone('Mini FPV de armação nua', 'drone-armacao', 32, [11, 16], [18, 28], [45, 60], 46, 2, .14, .07, .34, 10),
  drone_tres:fichaDeDrone('Drone de três hélices', 'drone-tres', 55, [7, 10], [10, 15], [40, 55], 48, 3, .18, .08, .42, 11.5),
  drone_seis:fichaDeDrone('Drone de seis hélices', 'drone-seis', 75, [6.5, 9], [9, 14], [55, 75], 55, 5, .22, .1, .52, 13),
  drone_oito:fichaDeDrone('Drone de oito hélices', 'drone-oito', 90, [6, 8], [8, 12], [55, 72], 58, 6, .25, .11, .55, 15),
  drone_bolso:fichaDeDrone('Drone dobrável de bolso', 'drone-bolso', 80, [7, 12], [10, 16], [65, 90], 55, 2, .15, .06, .4, 6.5),
  drone_filmagem:fichaDeDrone('Drone de filmagem', 'drone-filmagem', 95, [7, 10], [9, 13], [70, 95], 66, 3, .23, .11, .52, 13),
  drone_termico:fichaDeDrone('Drone com câmera térmica', 'drone-termico', 70, [6.5, 9], [10, 14], [60, 80], 85, 3, .22, .11, .48, 14.5),
  drone_noturno:fichaDeDrone('Drone noturno', 'drone-noturno', 55, [7, 10], [11, 16], [45, 62], 48, 3, .17, .08, .28, 10),
  drone_holofote:fichaDeDrone('Drone com holofote', 'drone-holofote', 45, [6, 8.5], [9, 13], [45, 60], 44, 4, .22, .11, .55, 15, {farol:true}),
  drone_resgate:fichaDeDrone('Drone de resgate', 'drone-resgate', 100, [6, 9], [9, 13], [70, 95], 62, 5, .25, .12, .56, 16.5),
  drone_mapeador:fichaDeDrone('Drone mapeador', 'drone-mapeador', 85, [5.5, 7.5], [8, 11], [75, 100], 110, 3, .24, .12, .54, 17),
  drone_militar:fichaDeDrone('Drone de reconhecimento militar', 'drone-militar', 120, [8, 12], [11, 17], [90, 125], 80, 5, .22, .11, .44, 16.5),
  drone_vigilancia:fichaDeDrone('Drone de vigilância', 'drone-vigilancia', 75, [7.5, 11], [11, 16], [65, 85], 70, 4, .22, .11, .5, 14.5),
  drone_gaiola:fichaDeDrone('Drone em gaiola redonda', 'drone-gaiola', 40, [4.5, 6], [8, 11], [30, 42], 34, 9, .14, .12, .5, 22),
  drone_brinquedo:fichaDeDrone('Drone de brinquedo', 'drone-brinquedo', 20, [3.5, 5], [7, 10], [14, 22], 20, 3, .12, .06, .4, 9.5),
  drone_vassoura:fichaDeDrone('Drone de cabo de vassoura', 'drone-vassoura', 30, [5, 7], [7, 10], [26, 36], 30, 2, .2, .09, .52, 13),
  drone_cano:fichaDeDrone('Drone de cano plástico', 'drone-cano', 40, [5, 7], [7, 11], [30, 42], 34, 4, .22, .11, .55, 16),
  drone_asa:fichaDeDrone('Drone com asas', 'drone-asa', 140, [9, 14], [10, 14], [100, 140], 90, 2, .25, .1, .58, 12.5),
};

const DroneFPV = (() => {
  if (!(typeof Cena === 'object' && Cena.ativa && typeof Estande === 'object' && typeof Arena === 'object')) return null;

  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const suave = u => u * u * (3 - 2 * u);
  const agora = () => performance.now();
  const multiplicar = (p, o) => [p[3]*o[0] + p[0]*o[3] + p[1]*o[2] - p[2]*o[1], p[3]*o[1] - p[0]*o[2] + p[1]*o[3] + p[2]*o[0],
    p[3]*o[2] + p[0]*o[1] - p[1]*o[0] + p[2]*o[3], p[3]*o[3] - p[0]*o[0] - p[1]*o[1] - p[2]*o[2]];
  const eixo = (n, t) => { const r = [0, 0, 0, Math.cos(t / 2)]; r[n] = Math.sin(t / 2); return r; };
  const giro = (x = 0, y = 0, z = 0) => multiplicar(eixo(1, y), multiplicar(eixo(0, x), eixo(2, z)));
  /* tempo que o mapa continua na tela depois do voo, e a passagem entre posturas */
  const N = {mapa:12, troca:.5};
  const MODELOS = MODELOS_DE_DRONE;
  let tipoAtual = 'drone';
  const M = () => MODELOS[tipoAtual];
  /* uma linha com o que o modelo faz, para o inventário */
  const ficha = tipo => { const m = MODELOS[tipo]; return m ? 'voa ' + m.bateria + ' s · sinal até ' + m.sinal[1] + ' m · até ' + Math.round(m.vel[1] * 3.6) + ' km/h · cai na ' + m.impactos + 'ª batida' + (m.farol ? ' · tem holofote' : '') : ''; };
  /* a passagem de uma postura para outra: de onde vinha, há quanto tempo, e o controle (só quando as mãos já estão nele) */
  const passagem = {grupo:null, de:null, ultima:null, t:1, ctrl:null};
  const soltarPose = () => Object.assign(passagem, {grupo:null, de:null, ultima:null, t:1, ctrl:null});
  const teclas = new Set();
  const marcados = new Map();
  const arremessos = [];
  const drone = {
    x:0, y:.09, z:0, groundY:.09, groundX:0, groundZ:0, alturaVoo:6.5, rumo:0, pitch:-.28, rola:0,
    vx:0, vy:0, vz:0, flightPitch:0, roll:0, tremor:0, impactos:0, noChao:false,
    mensagemPouso:''
  };
  let emprestado = false;                           /* o da lista de teste não sai da mochila nem volta para ela */
  let ligado = false, fase = 'inativo', bateria = 0, mapaResta = 0, tempoFase = 0, antesMouse = null, vidaAntes = 100, proximaMarca = 0;
  const numeroDe = new WeakMap();                    /* os zumbis não têm número próprio: sem isto, só um aparecia no mapa */
  const marcaDe = o => numeroDe.get(o) || (numeroDe.set(o, ++proximaMarca), proximaMarca);
  const sobrevivencia = () => typeof Modo === 'object' && Modo.sobrevivencia;
  const corpoDoJogador = () => Arena.mundo?.()?.jog || null;
  const malhas = {}, carregandoMalhas = {};
  let malhaControle = null, carregandoControle = null;

  const entrada = $('droneFpvInput'), hud = $('droneHud'), botao = $('droneFpv');
  const estadoNPC = () => typeof NPCCena === 'object' && NPCCena?.estado ? NPCCena.estado() : null;
  const inimigoNPC = (n, s) => NPCs.vivo(n) && (n.traidor || (n.relacao || s.relacao?.[n.fac]) !== 'amiga');
  const distancia = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const pertoDoDrone = alcance => distancia(Estande.jog, drone) <= alcance;

  /* O .vox foi criado para ser aberto e editado no MagicaVoxel. */
  function carregarModelo(api, tipo){
    if (malhas[tipo] || carregandoMalhas[tipo] || typeof ControleDrone !== 'object') return;
    carregandoMalhas[tipo] = ControleDrone.carregar(api, MODELOS[tipo].vox, MODELOS[tipo].voxel)
      .then(malha => { malhas[tipo] = malha; })
      .catch(erro => { carregandoMalhas[tipo] = null; console.error(erro); });
  }

  function carregarControle(api){
    if (malhaControle || carregandoControle || typeof ControleDrone !== 'object') return;
    carregandoControle = ControleDrone.carregar(api, 'modelos/controle-drone-fino.vox?v=2912v', .005)
      .then(malha => { malhaControle = malha; })
      .catch(erro => { carregandoControle = null; console.error(erro); });
  }

  function camera(){
    const t = agora() * .001, tremor = drone.tremor;
    const olhar = clamp(drone.pitch + drone.flightPitch * .18 + Math.sin(t * 43) * tremor * .025, -1.15, .6);
    const c = Math.cos(olhar), dir = [Math.sin(drone.rumo) * c, Math.sin(olhar), Math.cos(drone.rumo) * c];
    if (fase === 'decolando'){
      const foco = [Estande.jog.x, (Estande.jog.y || 0) + .88, Estande.jog.z];
      const paraFoco = foco.map((v, i) => v - [drone.x, drone.y, drone.z][i]);
      const n = Math.hypot(...paraFoco) || 1, operador = paraFoco.map(v => v / n);
      return {olho:[drone.x, drone.y, drone.z], dir:operador, rola:drone.roll * .65 + Math.sin(t * 31) * tremor * .025, drone:true};
    }
    return {olho:[drone.x, drone.y, drone.z], dir, rola:drone.roll * .65 + Math.sin(t * 31) * tremor * .025, drone:true};
  }

  function posicao(){ return ligado ? {x:drone.x, y:drone.y, z:drone.z, rumo:drone.rumo, ativo:true} : null; }

  function marcar(id, tipo, nome, x, z, alvo = null){
    const item = marcados.get(id) || {id, tipo, nome, x, z, el:null};
    Object.assign(item, {tipo, nome, x, z, alvo}); marcados.set(id, item);
  }
  /* quem caiu sai do mapa */
  const caiu = item => !!item.alvo && !(item.tipo === 'zumbi' ? Combate.vivo(item.alvo) : NPCs.vivo(item.alvo));

  function limparMarcadores(){
    for (const item of marcados.values()) item.el?.remove();
    marcados.clear();
  }

  function mapear(){
    const limite = M().mapa, s = estadoNPC();
    if (s) for (const n of s.lista || []) if (inimigoNPC(n, s) && distancia(drone, n) <= limite) marcar('npc:' + n.id, 'npc', n.chefao ? NPCs.nomeDaFaccao(n.fac) + ' · CHEFE' : NPCs.nomeDaFaccao(n.fac), n.x, n.z, n);
    const mundo = Arena.mundo?.();
    for (const z of mundo?.zumbis || []) if (Combate.vivo(z) && distancia(drone, z) <= limite) marcar('zumbi:' + marcaDe(z), 'zumbi', 'ZUMBI', z.x, z.z, z);
  }

  const batendo = (x, y, z) => { const m = M(); return (Cena.CAIXAS || []).some(k => y + m.meia > k.y0 && y - m.meia < k.y1 && x > k.x0 - m.raio && x < k.x1 + m.raio && z > k.z0 - m.raio && z < k.z1 + m.raio); };

  function mover(dt){
    /* o teclado vale 1; os analógicos de toque somam, e podem ir devagar */
    const frente = clamp((teclas.has('w') ? 1 : 0) - (teclas.has('s') ? 1 : 0) + analogo.frente, -1, 1);
    const lado = clamp((teclas.has('d') ? 1 : 0) - (teclas.has('a') ? 1 : 0) + analogo.lado, -1, 1);
    const altura = clamp((teclas.has('arrowup') ? 1 : 0) - (teclas.has('arrowdown') ? 1 : 0) + analogo.sobe, -1, 1);
    const virar = clamp((teclas.has('arrowright') || teclas.has('e') ? 1 : 0) - (teclas.has('arrowleft') || teclas.has('q') ? 1 : 0) + analogo.vira, -1, 1);
    const n = Math.max(1, Math.hypot(frente, lado)), turbo = teclas.has('shift') || analogo.turbo ? 1 : 0, aceleracao = M().acel[turbo];
    const s = Math.sin(drone.rumo), c = Math.cos(drone.rumo);
    if (frente || lado){ drone.vx += (s * frente + c * lado) / n * aceleracao * dt; drone.vz += (c * frente - s * lado) / n * aceleracao * dt; }
    const arrasto = Math.exp(-(frente || lado ? 1.8 : 4.4) * dt);
    drone.vx *= arrasto; drone.vz *= arrasto;
    const velocidadeMax = M().vel[turbo], velocidade = Math.hypot(drone.vx, drone.vz);
    if (velocidade > velocidadeMax){ const k = velocidadeMax / velocidade; drone.vx *= k; drone.vz *= k; }
    drone.vy += altura * 12 * dt; drone.vy *= Math.exp(-5.2 * dt);
    const limite = Math.max(8, Cena.MEIO - 1), antes = {x:drone.x, y:drone.y, z:drone.z};
    drone.rumo += virar * 2.25 * dt;
    /* um eixo de cada vez, para deslizar rente à parede; se já nasceu dentro de algo, deixa sair */
    const preso = batendo(antes.x, antes.y, antes.z);
    for (const [e, v] of [['x', 'vx'], ['z', 'vz'], ['y', 'vy']]){
      const era = drone[e];
      drone[e] = clamp(drone[e] + drone[v] * dt, e === 'y' ? 2.2 : -limite, e === 'y' ? 21 : limite);
      if (!preso && batendo(drone.x, drone.y, drone.z)){ if (Math.abs(drone[v]) > 3) drone.tremor = Math.max(drone.tremor, .55); drone[e] = era; drone[v] *= -.25; }
    }
    const frenteVel = drone.vx * s + drone.vz * c, ladoVel = drone.vx * c - drone.vz * s;
    drone.flightPitch = clamp(-frenteVel * .045 - frente * .13, -.45, .45); drone.roll = clamp(ladoVel * .05 - lado * .2, -.5, .5);
    drone.tremor = Math.max(0, drone.tremor - dt * 1.6);
  }

  /* ---------------------------------------------------------------- controles de toque (celular).
     Durante o voo os botões do jogo somem e a camada de arrastar fica por cima: sem estes, no celular só dava para olhar.
     Esquerda: mover. Direita: subir, descer e girar. Arrastar no resto da tela continua virando a câmera */
  const analogo = {frente:0, lado:0, sobe:0, vira:0, turbo:false};
  const deToque = () => document.body.classList.contains('celular') || !!window.matchMedia?.('(pointer: coarse)').matches;
  let controles = null;
  const soltarToque = () => { Object.assign(analogo, {frente:0, lado:0, sobe:0, vira:0, turbo:false}); controles?.querySelectorAll('.dstick i').forEach(p => p.style.transform = ''); controles?.querySelector('#dTurbo')?.classList.remove('ligado'); };
  function manche(el, mexer){
    const pino = el.querySelector('i'); let dedo = null;
    const mover = e => {
      if (e.pointerId !== dedo) return;
      const r = el.getBoundingClientRect(), raio = r.width * .38;
      let x = (e.clientX - r.left - r.width / 2) / raio, y = (e.clientY - r.top - r.height / 2) / raio; const f = Math.hypot(x, y); if (f > 1){ x /= f; y /= f; }
      pino.style.transform = 'translate(' + x * raio + 'px,' + y * raio + 'px)';
      /* um miolo morto, para o dedo parado não fazer o drone andar sozinho */
      const morto = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84;
      mexer(morto(x), morto(y));
    };
    el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (dedo !== null) return; dedo = e.pointerId; try { el.setPointerCapture(e.pointerId); } catch (x){} mover(e); });
    el.addEventListener('pointermove', mover);
    const fim = e => { if (e.pointerId !== dedo) return; dedo = null; pino.style.transform = ''; mexer(0, 0); };
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, fim);
  }
  function montarToque(){
    if (controles) return;
    const estilo = document.createElement('style');
    estilo.textContent = `#droneToque{position:absolute;inset:0;z-index:7;pointer-events:none;display:none;font:800 12px Inter,system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none}
      body.drone-fpv.drone-toque #droneToque{display:block}
      #droneToque .dstick{position:absolute;bottom:max(18px,env(safe-area-inset-bottom));width:clamp(112px,32vmin,160px);aspect-ratio:1;border-radius:50%;background:rgba(5,15,22,.42);border:2px solid rgba(166,235,255,.75);pointer-events:auto;touch-action:none}
      #droneToque .dstick i{position:absolute;left:31%;top:31%;width:38%;height:38%;border-radius:50%;background:rgba(166,235,255,.85);pointer-events:none}
      #droneToque .dstick span{position:absolute;left:50%;bottom:100%;transform:translateX(-50%);white-space:nowrap;background:rgba(5,15,22,.75);padding:2px 7px;margin-bottom:5px;font-size:11px;pointer-events:none}
      #droneToque #dMover{left:16px}#droneToque #dAlt{right:16px}
      #droneToque button{position:absolute;pointer-events:auto;touch-action:manipulation;min-height:44px;padding:8px 14px;background:rgba(5,15,22,.82);color:#fff;border:2px solid rgba(166,235,255,.75);font:800 13px Inter,system-ui,sans-serif}
      #droneToque #dSair{left:12px;top:54px;border-color:#ffb020}#droneToque #dTurbo{right:12px;top:54px}#droneToque #dTurbo.ligado{background:#36b9ff;color:#06121a}
      body.drone-toque.drone-fpv #droneHud .drone-top{right:66px;font-size:10.5px}
      body.drone-toque.drone-fpv #droneHud .drone-bottom{bottom:auto;top:106px;max-width:88%;width:max-content;font-size:11px}
      body.drone-fpv #toque,body.drone-fpv #botoesCobertura,body.drone-fpv #dicaCobertura{display:none!important}
      /* pousado, o aviso sobe: embaixo ficam os botões do celular */
      body.celular:not(.drone-fpv) #droneHud .drone-top{bottom:auto;top:132px;font-size:10px}body.celular:not(.drone-fpv) #droneHud .drone-bottom{bottom:auto;top:166px;font-size:10.5px;max-width:80%;width:max-content}`;
    document.head.append(estilo);
    controles = document.createElement('div'); controles.id = 'droneToque';
    controles.innerHTML = '<button type="button" id="dSair">✕ Pousar</button><button type="button" id="dTurbo">⚡ Turbo</button><div class="dstick" id="dMover"><i></i><span>mover</span></div><div class="dstick" id="dAlt"><i></i><span>↕ subir · ↔ girar</span></div>';
    document.querySelector('.tela').append(controles);
    manche(controles.querySelector('#dMover'), (x, y) => { analogo.lado = x; analogo.frente = -y; });
    manche(controles.querySelector('#dAlt'), (x, y) => { analogo.vira = x; analogo.sobe = -y; });
    for (const t of ['pointerdown', 'mousedown', 'click', 'contextmenu']) controles.addEventListener(t, e => e.stopPropagation());
    controles.querySelector('#dSair').addEventListener('click', e => { e.currentTarget.blur(); ligar(); });
    controles.querySelector('#dTurbo').addEventListener('click', e => { e.currentTarget.blur(); analogo.turbo = !analogo.turbo; e.currentTarget.classList.toggle('ligado', analogo.turbo); });
  }
  /* o botão "Drone" do celular aparece quando há um para lançar */
  const disponivel = () => fase === 'inativo' && !drone.noChao && !!escolher();

  function criarMarcador(item){
    const el = document.createElement('div'); el.className = 'drone-marker ' + item.tipo;
    const icone = document.createElement('i'), texto = document.createElement('span');
    el.append(icone, texto); $('droneMarkers').append(el); item.el = el; return el;
  }

  function desenharHud(){
    const t = agora();
    if (ligado) marcar('operador', 'operador', 'OPERADOR', Estande.jog.x, Estande.jog.z);
    for (const [id, item] of marcados) if (caiu(item)){ item.el?.remove(); marcados.delete(id); }
    if (fase === 'inativo' && mapaResta <= 0){ limparMarcadores(); if (!drone.noChao){ hud.hidden = true; return; } }
    hud.hidden = false; hud.dataset.phase = fase;
    const restante = Math.ceil(Math.max(0, ligado ? bateria : mapaResta)), longe = distancia(Estande.jog, drone);
    const [fraco, perdido] = M().sinal;
    const sinal = ligado && longe > fraco ? 'SINAL FRACO ' + Math.max(0, Math.round((perdido - longe) / (perdido - fraco) * 100)) + '% · ' : '';
    const relogio = String(Math.floor(restante / 60)).padStart(2, '0') + ':' + String(restante % 60).padStart(2, '0');
    const status = fase === 'colocando' ? 'DRONE // PREPARANDO' : fase === 'pegando' ? 'DRONE // RECOLHENDO' : fase === 'decolando' ? 'FPV // DECOLANDO' : fase === 'aterrissando' ? 'FPV // POUSANDO' : drone.noChao ? 'DRONE // NO CHAO' : ligado ? 'FPV // MAPEANDO' : 'MAPA TATICO // SINAL SALVO';
    $('droneTimer').textContent = fase === 'colocando' || fase === 'pegando' ? 'ACAO' : drone.noChao ? 'AGUARDANDO' : sinal + (ligado ? 'LINK ' : 'MAPA ') + relogio;
    $('droneStatus').textContent = status;
    $('droneStatus').classList.toggle('alert', ligado && (restante <= 10 || !!sinal));
    const hint = $('droneHint');
    if (hint) hint.textContent = fase === 'colocando' ? 'WASHINGTON // colocando o drone no chao' : fase === 'pegando' ? 'WASHINGTON // recolhendo o drone' : fase === 'decolando' ? 'DECOLAGEM AUTOMATICA // mantenha o controle' : fase === 'aterrissando' ? 'POUSO AUTOMATICO // jogador protegido' : drone.noChao ? (pertoDoDrone(1.45) ? (deToque() ? 'toque em USAR para pegar o drone' : 'E // pegar drone FPV') : 'Aproxime-se do drone para pega-lo') : deToque() ? 'Esquerda: mover · Direita: subir e girar · arraste a tela para olhar' : 'WASD acelerar | SHIFT turbo | SETAS subir/descer/girar | Q/E yaw | arraste olhar | O sair';
    for (const item of marcados.values()){
      if (!item.el) criarMarcador(item);
      const p = Estande.naTelaDoMundo([item.x, 1.35, item.z]);
      item.el.hidden = !p || p.longe > 65;
      if (!item.el.hidden){ item.el.style.left = p.x + 'px'; item.el.style.top = p.y + 'px'; item.el.querySelector('span').textContent = item.nome; }
    }
  }

  function pontoNoChao(){
    const s = Math.sin(Estande.jog.rumo), c = Math.cos(Estande.jog.rumo);
    return {x:Estande.jog.x + s * .52, y:(Estande.jog.y || 0) + M().chao, z:Estande.jog.z + c * .52};
  }

  function iniciarPouso(mensagem){
    if (fase === 'aterrissando' || fase === 'inativo' || fase === 'pegando') return;
    ligado = false; fase = 'aterrissando'; tempoFase = 0; teclas.clear(); antesMouse = null; soltarToque();
    drone.groundX = drone.x; drone.groundZ = drone.z; drone.groundY = M().chao; drone.vx *= .2; drone.vz *= .2; drone.vy = 0; drone.mensagemPouso = mensagem;
  }

  function finalizarPouso(){
    fase = 'inativo'; drone.noChao = true; drone.x = drone.groundX; drone.y = drone.groundY; drone.z = drone.groundZ; drone.flightPitch = 0; drone.roll = 0;
    Estande.cameraOverride(null); document.body.classList.remove('drone-fpv', 'drone-toque'); soltarToque(); botao?.classList.remove('ativo'); mapaResta = N.mapa;
    if (botao) botao.textContent = '\uD83D\uDE81 Drone no chao (E para pegar)';
    if (drone.mensagemPouso) Arena.avisoNaTela?.(drone.mensagemPouso + (deToque() ? ' - chegue perto e toque em Usar para recolher' : ' - aproxime-se e pressione E para recolher'), 3.2);
    drone.mensagemPouso = '';
  }

  function iniciarDecolagem(){
    ligado = true; fase = 'decolando'; tempoFase = 0; bateria = M().bateria; mapaResta = N.mapa; drone.y = drone.groundY;
    Estande.cameraOverride(camera); document.body.classList.add('drone-fpv');
    if (deToque()){ montarToque(); soltarToque(); document.body.classList.add('drone-toque'); }
    if (botao) botao.textContent = '\u2716 Sair do drone FPV (O)';
    Arena.avisoNaTela?.(M().nome + ' lancado: decolagem automatica, bateria para ' + M().bateria + ' segundos', 2.8);
  }

  /* nos dois modos o drone é um item: sai da mochila ao ser lançado e volta ao ser recolhido */
  const tenho = tipo => !!MODELOS[tipo] && typeof Inventario === 'object' && !!Inventario && Inventario.contar(tipo) > 0;
  const escolher = pedido => [pedido, tipoAtual, ...Object.keys(MODELOS)].find(tenho) || null;
  function motivoParaNaoUsar(teste){
    const j = corpoDoJogador();
    if (typeof Multijogador === 'object' && Multijogador.estado().eu !== null) return 'o drone ainda não funciona no multiplayer';
    if (j?.morto || j?.agarrado || j?.levantando > 0) return 'agora não dá';
    if (Cena.estado() && Cena.estado().modo !== 'chao') return 'fique com os pés no chão';
    if (document.body.classList.contains('mochilaAberta') || document.body.classList.contains('conversando') || NPCCena?.gancho.telaAberta?.()) return 'feche a tela aberta';
    if (NPCCena?.gancho.lenha?.carregando?.()) return 'solte o que está carregando';
    if (typeof Cobertura === 'object' && Cobertura?.estado().atual) return 'saia da cobertura';
    if (!teste && !escolher()) return 'não há drone na mochila. Monte um em Fabricar (K)' + (sobrevivencia() ? '' : ' ou pegue no Catálogo (I)');
    return null;
  }

  function ligar(pedido, teste){
    if (fase === 'voando' || fase === 'decolando'){ iniciarPouso('Drone retornou ao sobrevivente'); return; }
    if (fase === 'aterrissando' || fase === 'colocando' || fase === 'pegando') return;
    if (drone.noChao){ Arena.avisoNaTela?.(pertoDoDrone(1.45) ? 'Pressione E para pegar o drone' : 'O drone esta no chao. Aproxime-se para pega-lo', 1.8); return; }
    const motivo = motivoParaNaoUsar(teste); if (motivo){ Arena.avisoNaTela?.('Drone: ' + motivo, 2.6); return; }
    Arena.liberarJogo?.();
    emprestado = !!teste; tipoAtual = teste ? pedido : escolher(pedido); if (!teste) Inventario.gastar(tipoAtual, 1);            /* sai da mochila enquanto está fora */
    vidaAntes = corpoDoJogador()?.vida ?? 100; mapaResta = 0; limparMarcadores();
    Estande.parar(); teclas.clear(); antesMouse = null;
    Estande.soltarMouse?.();                                                 /* com o mouse preso, arrastar para olhar não funcionava */
    const p = pontoNoChao();
    Object.assign(drone, {x:p.x, y:p.y, groundX:p.x, groundY:p.y, z:p.z, groundZ:p.z, rumo:Estande.jog.rumo, pitch:-.28, rola:0, vx:0, vy:0, vz:0, flightPitch:0, roll:0, tremor:.35, impactos:0, noChao:false});
    tempoFase = 0; ligado = false; fase = 'colocando';
    if (botao){ botao.classList.add('ativo'); botao.textContent = '... Colocando drone no chao'; }
    hud.hidden = false; Arena.avisoNaTela?.('Preparando drone FPV', 1.4);
  }

  function recolher(){
    if (!drone.noChao || !pertoDoDrone(1.45)) return false;
    fase = 'pegando'; tempoFase = 0; ligado = false; drone.noChao = true; teclas.clear();
    if (botao) botao.textContent = '... Pegando drone FPV';
    return true;
  }

  function oferta(e){
    if (!drone.noChao || fase !== 'inativo') return null;
    const d = Math.hypot(e.x - drone.x, e.z - drone.z);
    if (d <= 1.45) return {tipo:'extra', pode:true, texto:'E: pegar drone FPV', faz:recolher};
    if (d <= 3.2) return {tipo:'extra', pode:false, texto:'aproxime-se do drone FPV para pega-lo'};
    return null;
  }

  function receberImpacto(tipo){
    if (!ligado) return;
    drone.impactos++; drone.tremor = tipo === 'tiro' ? 1 : .75; drone.vy += .65; drone.roll += (Math.random() - .5) * .34;
    bateria = Math.max(4, bateria - (tipo === 'tiro' ? 5 : 3));
    Arena.avisoNaTela?.(tipo === 'tiro' ? 'Drone atingido por disparo' : 'Drone atingido por ' + tipo, 1.25);
    if (drone.impactos >= M().impactos) iniciarPouso('Drone derrubado');
    else if (drone.impactos === M().impactos - 1) Arena.avisoNaTela?.('Sinal instavel: mais um impacto derruba o drone', 1.7);
  }

  function receberTiro(){ receberImpacto('tiro'); }

  function arremessar(n, alvo, tipo = 'pedra'){
    if (!ligado || !n || !alvo) return false;
    const p = [n.x, 1.35, n.z], destino = [drone.x, drone.y, drone.z];
    const d = Math.hypot(destino[0] - p[0], destino[2] - p[2]), tempo = clamp(d / 12, .48, 1.2), grav = 9.8;
    arremessos.push({p, v:[(destino[0] - p[0]) / tempo, (destino[1] - p[1] + .5 * grav * tempo * tempo) / tempo, (destino[2] - p[2]) / tempo], tipo, vida:2, giro:Math.random() * 6.28});
    return true;
  }

  function passoArremessos(dt){
    for (let i = arremessos.length - 1; i >= 0; i--){
      const a = arremessos[i]; a.vida -= dt; a.v[1] -= 9.8 * dt;
      a.p[0] += a.v[0] * dt; a.p[1] += a.v[1] * dt; a.p[2] += a.v[2] * dt; a.giro += dt * 10;
      if (ligado && Math.hypot(a.p[0] - drone.x, a.p[1] - drone.y, a.p[2] - drone.z) < M().alvo){ receberImpacto(a.tipo); arremessos.splice(i, 1); continue; }
      if (a.vida <= 0 || a.p[1] < .04) arremessos.splice(i, 1);
    }
  }

  function desenharModelo(api){
    /* A câmera fica no centro do drone durante o voo. Desenhar o próprio casco
       nesse momento coloca os braços e a carcaça na frente da lente. */
    if (['decolando', 'voando', 'aterrissando'].includes(fase)) return;
    carregarModelo(api, tipoAtual);
    const q = api.qm(api.qy(drone.rumo), api.qm(api.qx(-drone.flightPitch), api.qz(drone.roll)));
    if (malhas[tipoAtual]) api.desenha(malhas[tipoAtual], api.matriz([drone.x, drone.y, drone.z], q));
    else {
      api.cubo([drone.x, drone.y, drone.z], q, [.16, .055, .2], '#20262D', 0);
      for (const [sx, sz] of [[-.17,-.17],[.17,-.17],[-.17,.17],[.17,.17]]){
        api.cubo([drone.x + sx, drone.y, drone.z + sz], q, [.07, .025, .07], '#11161B', 0);
        api.cubo([drone.x + sx, drone.y + .08, drone.z + sz], api.qy(performance.now() / 80), [.18, .006, .018], '#303840', 0);
      }
      api.cubo([drone.x, drone.y + .015, drone.z + .2], q, [.06, .045, .07], '#365CE6', 1);
    }
    const sinal = .65 + Math.sin(performance.now() / 170) * .35;
    /* a luz que pisca fica logo acima do drone, e a marca no chão acompanha o tamanho dele */
    const luz = api.girar(q, [0, M().chao + .012, -.02]);
    api.cubo([drone.x + luz[0], drone.y + luz[1], drone.z + luz[2]], q, [.018, .01, .018], '#67D5FF', sinal);
    const marca = Math.max(.16, M().raio * 1.7);
    if (drone.noChao) api.cubo([drone.x, drone.y - M().chao + .004, drone.z], null, [marca, .006, marca], '#365CE6', sinal);
  }

  function desenhar(api){
    if (fase !== 'inativo' || drone.noChao) desenharModelo(api);
    for (const a of arremessos){
      const q = api.qy(Math.atan2(a.v[0], a.v[2]));
      if (a.tipo === 'garrafa'){
        api.cubo(a.p, q, [.055, .13, .055], '#4E9B73', 0);
        api.cubo([a.p[0], a.p[1] + .085, a.p[2]], q, [.026, .045, .026], '#B8D5C3', 0);
      } else api.cubo(a.p, q, [.085, .085, .085], '#7E8288', 0);
    }
  }

  /* O controle fica entre as duas mãos do sobrevivente. O desenho acontece
     depois do corpo para que ele não fique escondido pelos braços. */
  function desenharOperador(api, partes){
    if (!passagem.ctrl) return;
    carregarControle(api);
    ControleDrone.desenhar(api, malhaControle, partes, passagem.ctrl);
  }

  function vigiarOperador(){
    const j = corpoDoJogador(); if (!j) return;
    const atacado = j.morto || !!j.agarrado || j.vida < vidaAntes - .5; vidaAntes = j.vida;
    if (!atacado || fase === 'inativo') return;
    if (fase === 'colocando'){ guardarNaMochila(); fase = 'inativo'; drone.noChao = false; botaoPronto(); Arena.avisoNaTela?.('Voce foi atacado: o drone nem decolou', 2.2); return; }
    if (fase === 'pegando'){ fase = 'inativo'; drone.noChao = true; Arena.avisoNaTela?.('Voce foi atacado: o drone ficou no chao', 2.2); return; }
    /* sem a animação de pouso: o controle volta na hora para você se defender */
    ligado = false; teclas.clear(); antesMouse = null; drone.groundX = drone.x; drone.groundZ = drone.z; drone.groundY = M().chao;
    drone.mensagemPouso = 'Voce foi atacado: o drone pousou'; finalizarPouso();
  }
  function guardarNaMochila(){ if (!emprestado && typeof Itens === 'object' && Itens) Inventario.receber(Itens.novo(tipoAtual, {n:1})); }
  function botaoPronto(){ botao?.classList.remove('ativo'); if (botao) botao.textContent = '\uD83D\uDE81 Operar drone FPV (O)'; }
  function zerar(){
    ligado = false; fase = 'inativo'; drone.noChao = false; tipoAtual = 'drone'; bateria = mapaResta = 0; teclas.clear(); antesMouse = null; arremessos.length = 0; soltarPose();
    Estande.cameraOverride(null); document.body.classList.remove('drone-fpv', 'drone-toque'); soltarToque(); botaoPronto(); limparMarcadores(); if (hud) hud.hidden = true;
  }

  function quadro(dt){
    passagem.t += dt;
    passoArremessos(dt);
    vigiarOperador();
    if (ligado) bateria -= dt; else if (fase === 'inativo' && mapaResta > 0) mapaResta -= dt;
    if (fase === 'colocando'){
      tempoFase += dt;
      if (tempoFase >= 1.15) iniciarDecolagem();
    } else if (fase === 'decolando'){
      tempoFase += dt; const u = suave(clamp(tempoFase / 1.35, 0, 1));
      drone.y = drone.groundY + (drone.alturaVoo - drone.groundY) * u; drone.roll = Math.sin(tempoFase * 24) * (1 - u) * .08;
      if (tempoFase >= 1.35){ fase = 'voando'; tempoFase = 0; }
      mapear();
    } else if (fase === 'voando'){
      if (bateria <= 0) iniciarPouso('Bateria do drone esgotada');
      else if (distancia(Estande.jog, drone) > M().sinal[1]) iniciarPouso('O drone perdeu o sinal');
      else { mover(dt); mapear(); }
    } else if (fase === 'aterrissando'){
      tempoFase += dt; drone.x += (drone.groundX - drone.x) * (1 - Math.exp(-7 * dt)); drone.z += (drone.groundZ - drone.z) * (1 - Math.exp(-7 * dt)); drone.y += (drone.groundY - drone.y) * (1 - Math.exp(-5 * dt)); drone.roll *= Math.exp(-6 * dt);
      if (tempoFase >= .9 || Math.abs(drone.y - drone.groundY) < .015) finalizarPouso();
    } else if (fase === 'pegando'){
      tempoFase += dt;
      if (tempoFase >= .8){ drone.noChao = false; fase = 'inativo'; mapaResta = 0; botaoPronto(); guardarNaMochila(); Arena.avisoNaTela?.('Drone recolhido. Pronto para operar novamente.', 1.5); limparMarcadores(); }
    }
    desenharHud();
  }

  /* Pose compartilhada com a terceira pessoa: o sobrevivente agacha, apoia as mãos e solta o drone. */
  function agachado(rot){
    const t = clamp(tempoFase / (fase === 'pegando' ? .8 : 1.15), 0, 1);
    const alvo = {...rot, ...Parkour.agachado(0, 0)};
    const tremor = Math.sin(tempoFase * 12) * .1, soltando = fase === 'colocando' && t > .72 ? suave((t - .72) / .28) : 0;
    Object.assign(alvo, {
      braco_d:giro(-1.18 + soltando * .7 + tremor), antebraco_d:giro(-.48 + soltando * .45), mao_d:giro(-.08),
      braco_e:giro(-1.18 + soltando * .7 - tremor), antebraco_e:giro(-.48 + soltando * .45), mao_e:giro(-.08)
    });
    return alvo;
  }
  /* três posturas: agachado (colocar e recolher), pilotando, e a normal. Entre elas há sempre uma passagem, nunca um corte */
  function pose(rot){
    const grupo = ['colocando', 'pegando'].includes(fase) ? 'agacha' : ['decolando', 'voando', 'aterrissando'].includes(fase) ? 'opera' : null;
    if (grupo !== passagem.grupo){ passagem.grupo = grupo; passagem.de = passagem.ultima; passagem.t = 0; }
    if (!grupo && (!passagem.de || passagem.t >= N.troca)){ passagem.de = passagem.ultima = passagem.ctrl = null; return null; }
    let alvo = rot, ctrl = null;
    if (grupo === 'agacha') alvo = agachado(rot);
    else if (grupo === 'opera') ({rot:alvo, ctrl} = ControleDrone.pose(rot, {tempo:agora() * .001, rola:drone.roll, inclina:drone.flightPitch}));
    const u = suave(clamp(passagem.t / N.troca, 0, 1)), final = u >= 1 ? alvo : Animacao.misturar(passagem.de || rot, alvo, u);
    passagem.ultima = final;
    passagem.ctrl = ctrl && u > .6 ? ctrl : null;
    return {rot:final, semArma:true, tombo:0};
  }

  botao?.addEventListener('click', () => { botao.blur(); ligar(); });
  /* o inventário já foi montado antes do drone existir: nada aqui depende da ordem */
  if (Cena.ofertasExtras) Cena.ofertasExtras.push(oferta);
  const VOO = ['w','a','s','d','q','e','shift','arrowup','arrowdown','arrowleft','arrowright'];
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (e.target?.matches?.('input[type=text], input[type=number], textarea, [contenteditable=true]')) return;
    if (k === 'o' && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey){ e.preventDefault(); e.stopImmediatePropagation(); ligar(); return; }
    if (!ativo() || e.ctrlKey || e.metaKey || k === 'escape' || /^f\d+$/.test(k)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (VOO.includes(k)) teclas.add(k);
  }, true);
  addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (teclas.has(k)){ e.preventDefault(); teclas.delete(k); } }, true);
  addEventListener('blur', () => teclas.clear());
  entrada?.addEventListener('pointerdown', e => { if (!ativo()) return; antesMouse = [e.clientX, e.clientY]; try { entrada.setPointerCapture?.(e.pointerId); } catch (x){} });
  entrada?.addEventListener('pointermove', e => {
    if (!ligado || !antesMouse) return;
    const dx = e.clientX - antesMouse[0], dy = e.clientY - antesMouse[1]; antesMouse = [e.clientX, e.clientY];
    drone.rumo -= dx * .008; drone.pitch = clamp(drone.pitch - dy * .006, -1.15, .5);
  });
  entrada?.addEventListener('pointerup', () => { antesMouse = null; });
  entrada?.addEventListener('pointercancel', () => { antesMouse = null; });

  function ativo(){ return fase !== 'inativo'; }
  const farol = () => ligado && !!M().farol;

  /* para testar: escolher qualquer um na lista e sair voando */
  const lista = $('escolhaDrone');
  if (lista){
    for (const [tipo, m] of Object.entries(MODELOS)){ const o = document.createElement('option'); o.value = tipo; o.textContent = m.nome; lista.append(o); }
    lista.addEventListener('change', () => { const info = $('fichaDrone'); if (info) info.textContent = ficha(lista.value); lista.blur(); });
    const info = $('fichaDrone'); if (info) info.textContent = ficha(lista.value);
    $('voarDrone')?.addEventListener('click', e => {
      e.currentTarget.blur();
      if (fase !== 'inativo' || drone.noChao){ Arena.avisoNaTela?.('Recolha o drone que está fora antes de pegar outro (O pousa, E recolhe)', 2.6); return; }
      ligar(lista.value, true);
    });
  }
  NPCCena?.gancho.extras.push({zerar});
  return {MODELOS, disponivel, ficha, farol, tipo:() => tipoAtual, ativo, quadro, camera, ligar, recolher, pose, posicao, arremessar, receberTiro, receberImpacto, desenhar, desenharOperador};
})();
