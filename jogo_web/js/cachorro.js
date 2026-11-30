/* CACHORROS: o seu companheiro, os cães de guarda dos fortes e os vira-latas do bairro.
   Nenhum cachorro morre: o seu, muito machucado, deita até se recuperar; os outros fogem ganindo.
   O desenho vem de cachorro-modelo.js. Números provisórios. Carregado depois de caca.js. */
const Cachorros = (() => {
  if (typeof NPCCena !== 'object' || !NPCCena?.gancho || typeof CachorroModelo !== 'object' || !CachorroModelo) return null;
  const M = CachorroModelo;
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const angulo = a => Math.atan2(Math.sin(a), Math.cos(a));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const entre = (a, b) => a + Math.random() * (b - a);
  const um = l => l[Math.floor(Math.random() * l.length)];
  const rumoAte = (de, para) => Math.atan2(para.x - de.x, para.z - de.z);
  const $ = id => document.getElementById(id);
  const f = () => NPCCena.ferramentas();
  const eu = () => f().api.jog;
  const aviso = (t, d = 2.2) => f().api.aviso(t, d);
  const inventario = () => typeof Inventario === 'object' && Inventario ? Inventario : null;
  const criativo = () => typeof Modo === 'object' && Modo.criativo;

  const N = {
    vida:70, anda:1.25, trote:2.5, corre:5.4, raio:.295, longeDemais:28,
    morde:9, mordeCada:1.1, ataca:5.5, zumbiRevida:.3, danoDoZumbi:10, ajudaNoAgarrao:.12,
    avisaZumbi:13, avisaGente:12, avisaCada:8,
    confianca:3, esperaComida:4, recupera:75,
    ouve:9.5, fareja:4.8, mordidaNoJogador:6, mordeJogadorCada:1.9, paciencia:2.2, voltaGuarda:240,
    viraLatas:{bairro:5, teste:2}, guardas:[1, 1, 2, 2],
  };
  /* o que se dá a um cachorro. Chocolate e doces ficam de fora */
  const COMIDA = ['carne_crua', 'carne_assada', 'carne', 'linguica', 'sardinha', 'ovo', 'queijo', 'pao_queijo', 'pao', 'biscoito'];
  const nomeDaComida = t => ((typeof Itens === 'object' && Itens?.CAT?.[t]?.nome) || t.replace('_', ' ')).toLowerCase();
  const comidaQueTem = () => COMIDA.find(t => (inventario()?.contar(t) || 0) > 0) || null;
  function gastarComida(){
    if (criativo()) return 'um petisco';
    const t = comidaQueTem(); if (!t) return null;
    inventario().gastar(t, 1); return nomeDaComida(t);
  }

  let lista = [], semeado = false, proximo = 1, relogio = 0, salvarEm = 0, avisarEm = 0, pensarAviso = 0, voltam = new Map();
  const rastro = [];                                            /* por onde você passou: o companheiro segue por aqui */
  const jaAvisou = new WeakMap();

  const companheiro = () => lista.find(c => c.papel === 'companheiro') || null;
  const CHAVE = () => typeof Modo === 'object' ? Modo.chave('wo-cachorro') : 'wo-cachorro';
  function salvar(){
    const c = companheiro();
    try { if (c) localStorage.setItem(CHAVE(), JSON.stringify({raca:c.raca, nome:c.nome, vida:Math.round(c.vida), ficar:!!c.ficar, posto:c.posto || null})); else localStorage.removeItem(CHAVE()); } catch (e){}
  }
  function guardado(){ try { const g = JSON.parse(localStorage.getItem(CHAVE())); return g && M.PELAGENS[g.raca] ? g : null; } catch (e){ return null; } }

  function novo(papel, raca, x, z, mais = {}){
    const vida = papel === 'guarda' ? N.vida * 1.2 : N.vida;
    const c = {id:'cao' + proximo++, npc:true, bicho:true, cao:true, papel, raca, nome:M.PELAGENS[raca].nome, t:{nome:'cachorro'}, x, z, y:0, rumo:Math.random() * 6.28,
      vida, vidaMax:vida, escala:papel === 'guarda' ? 1.13 : 1, jeito:'em_pe', vel:0, fase:0, late:0, latiu:0, feliz:0, pisca:0, morde:0, espera:entre(0, 2), quieto:0,
      confianca:0, comeu:0, come:0, foge:0, alerta:0, dentro:0, preso:0, estado:'normal', alvo:null, pose:null, antes:{x, z}, ...mais};
    lista.push(c); return c;
  }
  /* um lugar livre perto de um ponto */
  function lugarLivre(x, z, ate = 6){
    if (NPCCena.livre(x, z)) return {x, z};
    for (let r = .6; r <= ate; r += .6) for (let a = 0; a < 6.28; a += .6){ const q = {x:x + Math.sin(a) * r, z:z + Math.cos(a) * r}; if (NPCCena.livre(q.x, q.z)) return q; }
    return null;
  }
  function pontoDeRua(longeDe, perto = 0, ate = 1e9){
    const ruas = typeof MapaBairro === 'object' && MapaBairro.ativo ? MapaBairro.pontosDeRua : null;
    for (let k = 0; k < 80; k++){
      const q = ruas ? um(ruas) : {x:entre(-Cena.MEIO + 3, Cena.MEIO - 3), z:entre(-Cena.MEIO + 3, Cena.MEIO - 3)};
      const d = dist(q, longeDe); if (d < perto || d > ate || !NPCCena.livre(q.x, q.z)) continue;
      if (typeof FortesPlanta === 'object' && FortesPlanta.dentro(q.x, q.z, 3)) continue;
      return {x:q.x, z:q.z};
    }
    return null;
  }
  const soltarVira = (q, raca = um(['caramelo', 'caramelo', 'pretinho', 'mancha'])) => novo('vira', raca, q.x, q.z, {casa:{x:q.x, z:q.z}});
  function semear(){
    if (Cena.nomeDoMapa === 'laboratorio'){ semeado = true; return; }       /* no laboratório os cachorros vêm pelo menu */
    semeado = true; const j = eu(), bairro = Cena.nomeDoMapa === 'bairro', quantos = N.viraLatas[bairro ? 'bairro' : 'teste'];
    const salvo = guardado();
    if (salvo){
      const q = salvo.ficar && salvo.posto ? salvo.posto : lugarLivre(j.x - Math.sin(j.rumo) * 1.6, j.z - Math.cos(j.rumo) * 1.6) || {x:j.x, z:j.z};
      const c = novo('companheiro', salvo.raca, q.x, q.z, {nome:salvo.nome, ficar:!!salvo.ficar, posto:salvo.posto});
      c.vida = preso(salvo.vida || N.vida, 1, c.vidaMax); if (c.vida < c.vidaMax * .15) c.estado = 'machucado';
    }
    /* o primeiro vira-lata é sempre um caramelo, não muito longe, para você achar */
    const pertoDeVoce = () => { for (let t = 0; t < 60; t++){ const a = Math.random() * 6.28, r = entre(9, 20), q = {x:j.x + Math.sin(a) * r, z:j.z + Math.cos(a) * r}; if (NPCCena.livre(q.x, q.z) && !(typeof FortesPlanta === 'object' && FortesPlanta.dentro(q.x, q.z, 1))) return q; } return null; };
    for (let k = 0; k < quantos; k++){
      const q = (k === 0 && (pontoDeRua(j, 9, 24) || pertoDeVoce())) || pontoDeRua(j, 14) || lugarLivre(j.x + entre(-12, 12), j.z + entre(-12, 12));
      if (q) soltarVira(q, k === 0 ? 'caramelo' : undefined);
    }
  }
  function fazerCompanheiro(c){
    c.papel = 'companheiro'; c.confianca = N.confianca; c.ficar = false; c.posto = null; c.foge = 0; c.feliz = 4; c.estado = 'normal'; rastro.length = 0;
    salvar();
  }

  /* ---------------------------------------------------------------- sons */
  const som = (c, tipo) => f().api.tocar('latido', [c.x, .5, c.z], tipo);
  function latir(c, m, barulho = 0){
    if (relogio - c.latiu < .85) return false;
    c.latiu = relogio + entre(0, .5); c.late = 1; som(c, 'latido');
    if (barulho) Combate.barulho(m, c, barulho);
    return true;
  }

  /* ---------------------------------------------------------------- andar */
  function andar(c, alvo, vel, dt, m){
    const d = dist(c, alvo); if (d < .15){ c.vel = 0; return d; }
    let meta = alvo; const A = Cena.abrigo?.();
    if (A){
      const g = A.guiar({t:{}, x:c.x, z:c.z, pessoa:true, rastejando:false}, alvo, m.tempo, c.id);
      if (g){ if (g.bater){ c.vel = 0; return d; } meta = g.alvo; }                /* porta fechada: cachorro não abre */
    }
    const quer = rumoAte(c, meta), passo = Math.min(vel * dt, d);
    for (const desvio of [0, .55, -.55, 1.15, -1.15, 1.85, -1.85]){
      const r = quer + desvio * (c.lado || 1);
      if (!NPCCena.passaReto(c, {x:c.x + Math.sin(r) * .34, z:c.z + Math.cos(r) * .34})) continue;
      c.rumo = angulo(c.rumo + preso(angulo(r - c.rumo), -11 * dt, 11 * dt));
      c.x += Math.sin(r) * passo; c.z += Math.cos(r) * passo; c.vel = vel;
      f().api.empurrar(c, N.raio);
      return d;
    }
    c.vel = 0; c.lado = -(c.lado || 1); f().api.empurrar(c, N.raio);
    return d;
  }
  const virar = (c, para, dt, quanto = 6) => { c.rumo = angulo(c.rumo + preso(angulo(rumoAte(c, para) - c.rumo), -quanto * dt, quanto * dt)); };
  const zumbiPerto = (c, m, raio) => { let melhor = null, menor = raio; for (const z of m.zumbis) if (Combate.vivo(z)){ const d = dist(c, z); if (d < menor){ menor = d; melhor = z; } } return melhor; };

  /* avança no zumbi e morde. O zumbi às vezes revida */
  function brigar(c, z, dt, m){
    c.jeito = 'alerta';
    /* no agarrão o zumbi fica colado em você (às vezes metido numa parede): dá para morder de um pouco mais longe */
    const agarrando = m.jog.agarrado?.z === z;
    if (dist(c, z) > (agarrando ? 1.5 : .95)){
      if (NPCCena.passaReto(c, z)) andar(c, z, N.corre * .8, dt, m);
      /* sem linha reta, ele não dá a volta pelo muro atrás do zumbi: fica com você */
      else if (c.papel === 'companheiro' && dist(c, eu()) > 1) andar(c, caminhoAteVoce(c), N.corre * .8, dt, m);
      else { c.vel = 0; virar(c, z, dt, 8); }
      return;
    }
    c.vel = 0; virar(c, z, dt, 10);
    if ((c.morde -= dt) <= 0){
      c.morde = N.mordeCada; c.late = .7; som(c, Math.random() < .5 ? 'rosnado' : 'latido');
      NPCCena.acertarZumbi({x:c.x, z:c.z, rumo:c.rumo, arma:'nenhum'}, z, {arma:'nenhum', dano:N.morde, forte:Math.random() < .2, forca:.7});
      /* a própria mordida pode ter derrubado o zumbi e acabado com o agarrão */
      if (agarrando && c.papel === 'companheiro' && m.jog.agarrado?.z === z){ m.jog.agarrado.forca = Math.min(1, m.jog.agarrado.forca + N.ajudaNoAgarrao); aviso('🐕 ' + c.nome + ' puxa o zumbi: está mais fácil se soltar', 1.4); }
    }
    if (Math.random() < dt * N.zumbiRevida) ferir(c, N.danoDoZumbi * (z.t?.bruto ? 1.8 : 1));
  }
  function ferir(c, dano){
    c.vida = Math.max(0, c.vida - dano); c.pisca = .16; som(c, 'ganido');
    if (c.vida > 0) return;
    if (c.papel === 'companheiro'){ c.estado = 'machucado'; c.vida = 1; c.cura = 0; c.vel = 0; aviso(c.nome + ' se machucou e deitou. Dê comida a ele ou fique por perto', 3.4); salvar(); }
    else { c.estado = 'fugindo'; c.foge = 9; c.vida = 1; }
  }
  function fugir(c, de, dt, m){
    c.jeito = 'em_pe';
    const r = rumoAte(de, c);
    andar(c, {x:preso(c.x + Math.sin(r) * 4, -Cena.MEIO + 1, Cena.MEIO - 1), z:preso(c.z + Math.cos(r) * 4, -Cena.MEIO + 1, Cena.MEIO - 1)}, N.corre * .85, dt, m);
  }
  /* parado há um tempo: senta, e depois deita */
  function descansar(c, dt){
    c.vel = 0; c.quieto += dt;
    c.jeito = c.quieto > 24 ? (c.quieto > 55 ? 'dormindo' : 'deitado') : c.quieto > 3.5 ? 'sentado' : 'em_pe';
  }

  /* ---------------------------------------------------------------- o companheiro */
  function lado(rel){ return Math.abs(rel) < .8 ? 'à sua frente' : Math.abs(rel) > 2.35 ? 'atrás de você' : rel < 0 ? 'à sua direita' : 'à sua esquerda'; }
  /* rosna (sem latir, para não chamar mais ninguém) quando há perigo que você não está vendo */
  function vigiar(c, dt, m){
    if ((pensarAviso -= dt) > 0 || relogio < avisarEm) return;
    pensarAviso = .5;
    const j = eu(), S = NPCCena.estado(), perigos = [];
    const escondido = q => Math.abs(angulo(rumoAte(j, q) - j.rumo)) > 1.15 || NPCCena.ateOnde(j, 1.6 + (j.y || 0), q, 1.2) < 1;
    for (const z of m.zumbis) if (Combate.vivo(z) && dist(j, z) < N.avisaZumbi && escondido(z)) perigos.push({q:z, que:'tem zumbi'});
    for (const n of S.lista) if (NPCs.vivo(n) && dist(j, n) < N.avisaGente && (n.alvo === 'eu' || S.relacao[n.fac] === 'hostil') && escondido(n)) perigos.push({q:n, que:'tem gente armada contra você'});
    const p = perigos.filter(p => relogio - (jaAvisou.get(p.q) ?? -99) > 25).sort((a, b) => dist(j, a.q) - dist(j, b.q))[0];
    if (!p) return;
    for (const o of perigos) if (dist(o.q, p.q) < 5) jaAvisou.set(o.q, relogio);
    avisarEm = relogio + N.avisaCada; c.alerta = 2.4; c.alvo = p.q; c.quieto = 0;
    som(c, 'rosnado'); aviso('🐕 ' + c.nome + ' rosnou: ' + p.que + ' ' + lado(angulo(rumoAte(j, p.q) - j.rumo)), 3);
  }
  /* para onde ir para chegar em você: direto, se der; senão entra no seu caminho pelo ponto mais perto que ele
     alcança em linha reta e segue por ele para a frente, cortando o que der para cortar */
  function caminhoAteVoce(c){
    /* conferir linha reta custa caro: recalcula algumas vezes por segundo, não a cada quadro */
    if (!c.rota || relogio >= c.rota.ate || c.rota.alvo !== eu() && dist(c, c.rota.alvo) < .45) c.rota = {alvo:escolherCaminho(c), ate:relogio + .16};
    return c.rota.alvo;
  }
  function escolherCaminho(c){
    const j = eu();
    if (NPCCena.passaReto(c, j)) return j;
    const perto = rastro.map((q, i) => [dist(c, q), i]).sort((a, b) => a[0] - b[0]);
    let k = -1;
    for (let n = 0; n < perto.length && n < 14; n++) if (NPCCena.passaReto(c, rastro[perto[n][1]])){ k = perto[n][1]; break; }
    if (k < 0) return rastro[perto[0]?.[1]] || j;
    let ate = k;
    for (let i = k + 1; i < rastro.length && i < k + 18; i++) if (NPCCena.passaReto(c, rastro[i])) ate = i;
    /* já está em cima do ponto: segue para o próximo */
    while (ate + 1 < rastro.length && dist(c, rastro[ate]) < .45) ate++;
    return rastro[ate];
  }
  function passoDoCompanheiro(c, dt, ctx, m){
    const j = eu(), d = dist(c, j);
    if (c.estado === 'machucado'){
      c.vel = 0; c.jeito = 'machucado';
      if (d < 5) c.cura = (c.cura || 0) + dt;
      if ((c.cura || 0) > N.recupera){ c.estado = 'normal'; c.vida = c.vidaMax * .45; c.quieto = 0; aviso(c.nome + ' levantou. Ainda está dolorido: comida ajuda', 3); salvar(); }
      return;
    }
    vigiar(c, dt, m);
    if (c.come > 0){ c.come -= dt; c.vel = 0; c.jeito = 'comendo'; return; }
    /* zumbi perto de você ou dele: avança, a não ser que sejam muitos */
    let z = zumbiPerto(c, m, N.ataca);
    if (!z && !c.ficar){ const doJogador = zumbiPerto(j, m, 3.2); if (doJogador && dist(c, doJogador) < N.ataca * 1.6) z = doJogador; }
    if (z && c.ficar && dist(c, z) > 2.4) z = null;
    const muitos = z && m.zumbis.filter(q => Combate.vivo(q) && dist(c, q) < 3.2).length >= 3;
    if (z && !muitos && c.vida > c.vidaMax * .28 && (c.ficar || d < 14)){ c.quieto = 0; brigar(c, z, dt, m); return; }
    if (z && (muitos || c.vida <= c.vidaMax * .28)){ c.quieto = 0; if (d > 1.6) andar(c, caminhoAteVoce(c), N.corre, dt, m); else { c.vel = 0; c.jeito = 'alerta'; virar(c, z, dt); } return; }
    if (!z) c.vida = Math.min(c.vidaMax, c.vida + (c.jeito === 'deitado' || c.jeito === 'dormindo' ? .7 : .2) * dt);
    if (c.ficar){
      if (c.posto && dist(c, c.posto) > .8){ andar(c, c.posto, N.trote, dt, m); c.quieto = 0; }
      else if (c.alerta > 0){ c.vel = 0; c.jeito = 'alerta'; if (c.alvo) virar(c, c.alvo, dt); }
      else descansar(c, dt + (c.quieto < 3.5 ? 3.5 : 0));
      return;
    }
    /* seguindo: fica um pouco atrás e ao lado */
    const andando = c.vel > .15, longe = d > (andando ? 1.75 : 2.5);
    if (longe){
      c.quieto = 0;
      const alvo = caminhoAteVoce(c), vel = d > 5.5 || ctx.correndo && d > 2.6 ? N.corre : d > 3.2 ? N.trote : N.anda * 1.25;
      andar(c, alvo, vel, dt, m); c.jeito = 'em_pe';
      /* ficou para trás de vez (porta fechada, muro): reaparece no seu caminho, fora da sua vista */
      c.preso = dist(c, c.antes) < .5 ? c.preso + dt : 0; if (c.preso === 0) c.antes = {x:c.x, z:c.z};
      if (d > N.longeDemais || c.preso > 5 && d > 7){
        const volta = [...rastro].reverse().find(q => dist(q, j) > 3 && dist(q, j) < 9 && Math.abs(angulo(rumoAte(j, q) - j.rumo)) > 1.2) || lugarLivre(j.x - Math.sin(j.rumo) * 3.5, j.z - Math.cos(j.rumo) * 3.5, 3);
        if (volta){ c.x = volta.x; c.z = volta.z; c.antes = {x:c.x, z:c.z}; c.preso = 0; }
      }
      return;
    }
    c.preso = 0;
    if (d < .75){ const r = rumoAte(j, c); andar(c, {x:c.x + Math.sin(r), z:c.z + Math.cos(r)}, N.anda, dt, m); c.jeito = 'em_pe'; return; }       /* sai da frente */
    if (c.alerta > 0){ c.vel = 0; c.jeito = 'alerta'; if (c.alvo) virar(c, c.alvo, dt); return; }
    descansar(c, dt); if (c.jeito === 'em_pe' || c.jeito === 'sentado') virar(c, j, dt, 3);
  }

  /* ---------------------------------------------------------------- o vira-lata */
  function passear(c, dt, m, raio){
    if (c.destino){
      if (andar(c, c.destino, N.anda * (c.apressado ? 1.7 : .85), dt, m) < .5 || (c.andou = (c.andou || 0) + dt) > 14 || c.vel === 0) { c.destino = null; c.espera = entre(3, 9); c.parada = um(['farejando', 'sentado', 'em_pe', 'farejando', 'deitado']); }
      c.jeito = 'em_pe'; return;
    }
    c.vel = 0; c.jeito = c.parada || 'em_pe';
    if ((c.espera -= dt) <= 0){
      for (let k = 0; k < 8; k++){ const a = Math.random() * 6.28, r = entre(2, raio), q = {x:c.casa.x + Math.sin(a) * r, z:c.casa.z + Math.cos(a) * r}; if (NPCCena.livre(q.x, q.z)){ c.destino = q; c.andou = 0; c.apressado = Math.random() < .25; break; } }
      c.espera = 2;
    }
  }
  function passoDoVira(c, dt, ctx, m){
    const j = eu(), d = dist(c, j);
    if (c.estado === 'fugindo'){ fugir(c, j, dt, m); if ((c.foge -= dt) <= 0){ c.estado = 'normal'; c.vida = c.vidaMax * .5; c.confianca = 0; c.casa = {x:c.x, z:c.z}; } return; }
    if (c.come > 0){
      c.come -= dt; c.vel = 0; c.jeito = 'comendo';
      if (c.come <= 0){
        c.feliz = 3;
        if (c.confianca >= N.confianca){
          if (!companheiro()){ fazerCompanheiro(c); aviso('🐕 ' + c.nome + ' agora é seu! Ele segue você e rosna quando há perigo. E, olhando para ele: ficar ou seguir', 5); }
          else aviso('Ele ficou seu amigo, mas ' + companheiro().nome + ' já é o seu companheiro', 3);
        }
      }
      return;
    }
    const z = zumbiPerto(c, m, 5.5);
    if (z){ if (dist(c, z) < 3.4) fugir(c, z, dt, m); else { c.vel = 0; c.jeito = 'alerta'; virar(c, z, dt); } latir(c, m, 11); c.casa = {x:c.x, z:c.z}; c.destino = null; return; }
    if (c.fuga > 0){ c.fuga -= dt; fugir(c, j, dt, m); if (c.fuga <= 0) c.casa = {x:c.x, z:c.z}; return; }
    /* quem chega correndo assusta; devagar, e ainda mais abaixado, ele deixa chegar */
    if (!m.jog.morto && ctx.correndo && d < 5.5 && c.confianca < 2){ c.fuga = 1.8; c.destino = null; som(c, 'ganido'); return; }
    if (d < 4.2 && !m.jog.morto){
      c.destino = null;
      if (c.confianca > 0 && d > 2.2){ andar(c, j, N.anda, dt, m); c.jeito = 'em_pe'; c.feliz = Math.max(c.feliz, .5); }
      else { c.vel = 0; virar(c, j, dt, 4); c.jeito = c.confianca > 0 ? 'sentado' : d < 2 && !ctx.agachado ? 'alerta' : 'em_pe'; c.feliz = Math.max(c.feliz, c.confianca > 0 ? 1 : 0); }
      return;
    }
    passear(c, dt, m, 11);
  }

  /* ---------------------------------------------------------------- o cão de guarda */
  const forteDe = c => typeof FortesPlanta === 'object' && FortesPlanta.fortes.find(F => F.id === c.forte) || null;
  function amigoDoForte(F){
    const S = NPCCena.estado();
    return typeof Fortes === 'object' && !!Fortes?.estado?.().tomados[F.id] || S.relacao[F.fac] === 'amiga' || S.disfarce === F.fac && !S.disfarceQuebrado?.[F.fac];
  }
  const noForte = (F, p, folga = 0) => Math.abs(p.x - F.x) < F.meio - folga && Math.abs(p.z - F.z) < F.meio - folga;
  function passoDoGuarda(c, dt, ctx, m){
    const F = forteDe(c), j = eu(), d = dist(c, j); if (!F) return;
    if (c.estado === 'fugindo'){ fugir(c, j, dt, m); if ((c.foge -= dt) <= 0){ voltam.set(c.forte, relogio + N.voltaGuarda); c.some = true; } return; }
    const z = zumbiPerto(c, m, 6);
    if (z && noForte(F, z, -1.5)){ latir(c, m, 8); if (dist(c, z) < 3 && c.vida > c.vidaMax * .3) brigar(c, z, dt, m); else { c.vel = 0; c.jeito = 'alerta'; virar(c, z, dt); } c.quieto = 0; return; }
    const amigo = amigoDoForte(F), drone = typeof DroneFPV === 'object' && DroneFPV?.ativo?.();
    if (!amigo && !m.jog.morto && !drone){
      const agach = ctx.agachado, sente = d < N.fareja * (agach ? .62 : 1) || d < N.ouve * (agach ? .5 : ctx.andando || ctx.correndo ? 1 : .7) * (ctx.correndo ? 1.25 : 1) && NPCCena.ateOnde(c, .6, j, 1.2) >= 1;
      if (sente){ if (c.alerta <= 0) som(c, 'rosnado'); c.alerta = 5; }
    } else c.alerta = 0;
    if (c.alerta > 0){
      c.quieto = 0;
      const invadiu = noForte(F, j, .3) && (j.y || 0) < 1;
      c.dentro = invadiu ? c.dentro + dt : 0;
      const alvo = {x:preso(j.x, F.x - F.meio + .9, F.x + F.meio - .9), z:preso(j.z, F.z - F.meio + .9, F.z + F.meio - .9)};
      if (invadiu && c.dentro > N.paciencia){
        if (d > 1.05) andar(c, j, N.corre * .8, dt, m);
        else {
          c.vel = 0; virar(c, j, dt, 10);
          if ((c.morde -= dt) <= 0){
            c.morde = N.mordeJogadorCada; c.late = .8; som(c, 'rosnado');
            if (m.jog.esquiva > 0) aviso('Você escapou da mordida do cachorro', 1.2);
            else { m.eventos.length = 0; Combate.ferir(m, N.mordidaNoJogador, c, ctx.p, 'golpe'); f().tratarEventos(m.eventos); aviso('O cão de guarda mordeu você', 1.4); }
          }
        }
        c.jeito = 'alerta';
      } else if (dist(c, alvo) > 1.6 && noForte(F, c, -.5)){ andar(c, alvo, N.trote, dt, m); c.jeito = 'em_pe'; }
      else { c.vel = 0; c.jeito = 'alerta'; virar(c, j, dt, 8); }
      if (latir(c, m) && relogio - (c.chamou ?? -99) > 4){
        c.chamou = relogio; Combate.barulho(m, c, 11);
        NPCs.ouvir(NPCCena.estado(), {x:j.x, z:j.z}, 17, null);
        if (!c.avisado){ c.avisado = true; aviso('🐕 O cão de guarda percebeu você: o latido chama os guardas e os zumbis', 3.4); }
      }
      return;
    }
    c.dentro = 0; c.avisado = c.avisado && d < 20;
    if (c.come > 0){ c.come -= dt; c.vel = 0; c.jeito = 'comendo'; return; }
    if (amigo && d < 3.5){ c.vel = 0; virar(c, j, dt, 4); c.jeito = 'sentado'; c.feliz = Math.max(c.feliz, 1); return; }
    if (!noForte(F, c, .2) || dist(c, c.casa) > 7){ andar(c, c.casa, N.anda, dt, m); c.jeito = 'em_pe'; return; }
    passear(c, dt, m, 4.5);
  }
  /* os fortes perto de você ganham os seus cães; longe, eles somem */
  function cuidarDosGuardas(){
    if (typeof FortesPlanta !== 'object' || !FortesPlanta.ativa) return;
    const j = eu();
    for (const F of FortesPlanta.fortes){
      const d = dist(j, F), tem = lista.filter(c => c.papel === 'guarda' && c.forte === F.id);
      if (d > 85){ for (const c of tem) c.some = true; continue; }
      if (d > 60 || tem.length || relogio < (voltam.get(F.id) || 0)) continue;
      const quantos = N.guardas[F.nivel - 1] || 1;
      for (let k = 0; k < quantos; k++){
        const bx = F.portaoEm.x + (F.x - F.portaoEm.x) * .28, bz = F.portaoEm.z + (F.z - F.portaoEm.z) * .28, ladoX = Math.sign(F.z - F.portaoEm.z) || 0, ladoZ = Math.sign(F.x - F.portaoEm.x) || 0, s = k ? -2.6 : 2.6;
        const q = lugarLivre(bx + ladoX * s, bz + ladoZ * s, 5); if (!q) continue;
        novo('guarda', k % 2 ? 'guarda_escuro' : 'guarda', q.x, q.z, {forte:F.id, casa:{x:q.x, z:q.z}});
      }
    }
  }

  /* ---------------------------------------------------------------- a cada quadro */
  function passo(dt, ctx){
    relogio += dt;
    if (!semeado) semear();
    const j = eu(), m = f().mundo();
    const ultimo = rastro[rastro.length - 1];
    if (!ultimo || dist(ultimo, j) > .55){ if ((j.y || 0) < .6){ rastro.push({x:j.x, z:j.z}); if (rastro.length > 140) rastro.shift(); } }
    cuidarDosGuardas();
    for (const c of lista){
      c.pisca = Math.max(0, c.pisca - dt); c.late = Math.max(0, c.late - dt * 3.2); c.feliz = Math.max(0, c.feliz - dt); c.alerta = Math.max(0, c.alerta - dt); c.comeu = Math.max(0, c.comeu - dt);
      if (c.papel !== 'companheiro' && dist(c, j) > 48){ c.vel = 0; continue; }                      /* longe: parado, para o jogo não pesar */
      if (c.papel === 'companheiro') passoDoCompanheiro(c, dt, ctx, m); else if (c.papel === 'guarda') passoDoGuarda(c, dt, ctx, m); else passoDoVira(c, dt, ctx, m);
      const jeito = c.vel > 3 ? 'correndo' : c.vel > .12 ? 'andando' : c.jeito;
      c.fase += c.vel * dt * (jeito === 'correndo' ? 4.4 : 9.5);
      c.pose = M.misturar(c.pose, M.pose(jeito, c.fase, relogio + c.id.length, c.late, Math.min(1, c.feliz)), 1 - Math.exp(-(c.vel > .12 ? 20 : 9) * dt));
    }
    lista = lista.filter(c => !c.some);
    if (companheiro() && (salvarEm -= dt) <= 0){ salvarEm = 6; salvar(); }
  }

  /* ---------------------------------------------------------------- ser acertado (o seu companheiro não: seu golpe passa por ele) */
  const alvejavel = c => c.papel !== 'companheiro' && c.estado !== 'fugindo';
  const CAIXAS = [['torax', [-.13, .13, .2, .5, -.32, .24]], ['cabeca', [-.11, .11, .4, .72, .2, .5]]];
  function raio(o, d, melhor){
    const api = f().api;
    for (const c of lista){
      if (!alvejavel(c) || Math.hypot(c.x - o[0], c.z - o[2]) > 60) continue;
      const co = Math.cos(c.rumo), s = Math.sin(c.rumo), dx = o[0] - c.x, dz = o[2] - c.z, baixo = c.jeito === 'deitado' || c.jeito === 'dormindo' ? .52 : 1;
      const lo = [dx * co - dz * s, o[1], dx * s + dz * co], ld = [d[0] * co - d[2] * s, d[1], d[0] * s + d[2] * co];
      for (const [peca, [x0, x1, y0, y1, z0, z1]] of CAIXAS){
        const r = api.raioCaixa(lo, ld, [x0 * c.escala, x1 * c.escala, y0 * c.escala * baixo, y1 * c.escala * baixo, z0 * c.escala, z1 * c.escala]);
        if (r && r.t >= 0 && r.t < melhor.t) melhor = {t:r.t, tipo:'zumbi', zumbi:c, peca, n:[r.n[0] * co + r.n[2] * s, r.n[1], r.n[2] * co - r.n[0] * s]};
      }
    }
    return melhor;
  }
  function atingir(c, parte, golpe){
    if (!alvejavel(c)) return null;
    c.confianca = 0; c.come = 0;
    ferir(c, Math.max(6, golpe.dano * (parte === 'cabeca' ? 1.3 : 1)));
    if (c.papel === 'guarda'){ c.alerta = 6; if (c.estado === 'fugindo') NPCs.ouvir(NPCCena.estado(), {x:c.x, z:c.z}, 15, null); }
    else if (c.estado !== 'fugindo') c.fuga = 4;
    return {matou:false, zona:parte, derrubou:false, membro:null, cambaleou:true};
  }

  /* ---------------------------------------------------------------- a tecla E */
  function oferta(e, jogo){
    if (!semeado || NPCCena.gancho.lenha?.carregando()) return null;
    let melhor = null, menor = 1.75;
    for (const c of lista){ const d = dist(e, c), abre = Math.abs(angulo(rumoAte(e, c) - jogo.rumo)); if (d < menor && abre < (c.papel === 'companheiro' ? .75 : 1.1)){ menor = d; melhor = c; } }
    const c = melhor; if (!c) return null;
    const extra = (texto, faz, pode = true) => ({tipo:'extra', pode, texto, faz:faz || (() => {})});
    const comida = criativo() ? 'um petisco' : comidaQueTem() ? nomeDaComida(comidaQueTem()) : null;
    const alimentar = ganho => { const o = gastarComida(); if (!o) return null; c.come = 2.6; c.comeu = N.esperaComida; c.quieto = 0; c.destino = null; c.fuga = 0; virar(c, eu(), 1, 9); ganho(o); return o; };
    if (c.papel === 'companheiro'){
      /* a comida só toma o lugar do ficar/seguir quando ele está mal de verdade */
      const machucado = c.estado === 'machucado' || c.vida < c.vidaMax * .5;
      if (machucado && comida && c.comeu <= 0) return extra('E: dar ' + comida + ' a ' + c.nome + ' (machucado)', () => alimentar(o => { c.estado = 'normal'; c.vida = Math.min(c.vidaMax, c.vida + c.vidaMax * .5); aviso(c.nome + ' comeu ' + o + ' e está melhor', 2.2); salvar(); }));
      if (c.estado === 'machucado') return extra(c.nome + ' está machucado: dê comida (carne, pão, sardinha…) ou fique por perto', null, false);
      return extra(c.ficar ? 'E: chamar ' + c.nome + ' de volta' : 'E: mandar ' + c.nome + ' ficar aqui', () => {
        c.ficar = !c.ficar; c.posto = c.ficar ? {x:c.x, z:c.z} : null; c.quieto = 0; c.feliz = c.ficar ? 0 : 2.5; if (!c.ficar) rastro.length = 0;
        aviso(c.ficar ? c.nome + ' vai esperar aqui' : c.nome + ' vem com você', 1.8); salvar();
      });
    }
    if (c.papel === 'vira'){
      if (c.estado === 'fugindo' || c.comeu > 0) return null;
      if (!comida) return extra('O vira-lata quer comida (carne, pão, sardinha, biscoito…)', null, false);
      if (companheiro() && c.confianca >= N.confianca) return extra('E: fazer carinho', () => { c.feliz = 3; });
      return extra('E: dar ' + comida + ' ao vira-lata (confiança ' + Math.floor(c.confianca) + ' de ' + N.confianca + ')', () => alimentar(o => {
        const calmo = (Cena.estado()?.agacha || 0) > .5;
        c.confianca += 1; if (calmo && c.confianca === N.confianca - 1 && Math.random() < .5) c.confianca += 1;        /* abaixado, às vezes ele confia mais depressa */
        if (c.confianca < N.confianca) aviso('Ele aceitou ' + o + '. Confiança ' + Math.floor(c.confianca) + ' de ' + N.confianca, 2.4);
      }));
    }
    const F = forteDe(c);
    if (F && amigoDoForte(F) && c.estado !== 'fugindo') return extra('E: fazer carinho no cão de guarda', () => { c.feliz = 3.5; c.quieto = 0; });
    return null;
  }

  /* ---------------------------------------------------------------- o desenho */
  const malhas = new Map();
  function malhaDe(peca, raca, coleira){
    const chave = peca + ':' + raca + (peca === 'pescoco' ? ':' + coleira : '');
    if (!malhas.has(chave)) malhas.set(chave, f().api.malha(M.quads(peca, raca, coleira)));
    return malhas.get(chave);
  }
  function desenharCao(c, api){
    const P = c.pose, E = M.ENCAIXE, s = c.escala, tinta = c.pisca > 0 ? [1.6, .8, .75] : [1, 1, 1], tamanho = [s, s, s];
    const coleira = c.papel === 'companheiro' ? 'companheiro' : c.papel === 'guarda' ? 'guarda' : 'nenhuma';
    const em = (o, q, v) => { const r = api.girar(q, [v[0] * s, v[1] * s, v[2] * s]); return [o[0] + r[0], o[1] + r[1], o[2] + r[2]]; };
    const por = (peca, pos, q) => api.desenha(malhaDe(peca, c.raca, coleira), api.matriz(pos, q, tamanho), tinta);
    const base = api.qy(c.rumo), quadril = em([c.x, c.y || 0, c.z], base, [0, P.alt, M.ATRAS]), qt = api.qm(base, api.qx(P.inclina));
    por('tronco', quadril, qt);
    const pescoco = em(quadril, qt, E.pescoco), qc = api.qm(api.qm(qt, api.qy(P.vira)), api.qx(P.cabeca));
    por('pescoco', pescoco, qc);
    por('queixo', em(pescoco, qc, E.queixo), api.qm(qc, api.qx(P.boca)));
    por('rabo', em(quadril, qt, E.rabo), api.qm(api.qm(qt, api.qy(P.rabo)), api.qx(P.raboAlto)));
    for (let i = 0; i < 4; i++){
      const frente = i < 2, b = frente ? E.ombro : E.quadril, pos = em(quadril, qt, [(i % 2 ? 1 : -1) * (b[0] + P.abre), b[1], b[2]]), qx = api.qm(qt, api.qx(P.pernas[i][0]));
      por(frente ? 'coxa_f' : 'coxa_t', pos, qx);
      por('canela', em(pos, qx, E.joelho), api.qm(qx, api.qx(P.pernas[i][1])));
    }
    /* latindo: dois risquinhos em blocos acima da cabeça */
    if (c.late > .15) for (const lado_ of [-1, 1]){ const q = em(pescoco, base, [lado_ * (.13 + (1 - c.late) * .08), .42 + (1 - c.late) * .08, .12]); api.cubo(q, base, [.028, .085, .028], '#FFE27A', 1); }
  }
  function desenhar(){
    const api = f().api, j = eu();
    const olho = typeof DroneFPV === 'object' && DroneFPV?.ativo?.() && DroneFPV.posicao?.() || j;
    for (const c of lista) if (c.pose && Math.hypot(c.x - olho.x, c.z - olho.z) < 55) desenharCao(c, api);
  }

  /* ---------------------------------------------------------------- os botões de teste */
  function ligarBotoes(){
    const botao = (id, faz) => $(id)?.addEventListener('click', ev => { ev.currentTarget.blur(); try { faz(); } catch (e){ console.error(e); } });
    const naFrente = d => { const j = eu(); return lugarLivre(j.x + Math.sin(j.rumo) * d, j.z + Math.cos(j.rumo) * d, 4) || {x:j.x + 1, z:j.z + 1}; };
    botao('caoSoltar', () => { soltarVira(naFrente(2.8)); aviso('Um vira-lata apareceu na sua frente', 1.8); });
    botao('caoAmigo', () => {
      if (companheiro()) return aviso(companheiro().nome + ' já é o seu companheiro', 2);
      const c = soltarVira(naFrente(1.8), 'caramelo'); fazerCompanheiro(c); aviso('🐕 ' + c.nome + ' agora é seu', 2.4);
    });
    botao('caoDispensar', () => { const c = companheiro(); if (!c) return aviso('Você não tem companheiro', 1.6); c.papel = 'vira'; c.confianca = 0; c.ficar = false; c.casa = {x:c.x, z:c.z}; salvar(); aviso(c.nome + ' voltou para a rua', 2); });
  }
  if (typeof addEventListener === 'function') addEventListener('load', ligarBotoes);

  /* entram na mesma porta dos bichos de caça: golpes, tiros e flechas */
  const antes = NPCCena.gancho.caca;
  NPCCena.gancho.caca = {
    raio:(o, d, melhor) => raio(o, d, antes ? antes.raio(o, d, melhor) : melhor),
    atingir:(n, parte, golpe) => n.cao ? atingir(n, parte, golpe) : antes.atingir(n, parte, golpe),
    /* a mira só puxa para o cão de guarda que está atrás de você */
    alvos:() => [...(antes?.alvos() || []), ...lista.filter(c => c.papel === 'guarda' && c.alerta > 0 && alvejavel(c)).map(c => ({bicho:true, x:c.x, z:c.z, altura:.55}))],
  };
  NPCCena.gancho.extras.push({passo, desenhar, zerar(){ lista = []; semeado = false; rastro.length = 0; voltam = new Map(); avisarEm = 0; }});
  Cena.ofertasExtras.push(oferta);
  return {N, COMIDA, lista:() => lista, companheiro, soltarVira, fazerCompanheiro, ferir};
})();
