/* Armadilhas e a isca de barulho: objetos de cena em blocos, com regras de jogo (nada aqui ensina a montar coisa alguma).
   A isca é um celular velho arremessado, que toca e atrai os zumbis. As outras ficam no chão e disparam quando um inimigo chega.
   Usa combate.js. Não usa a página. Carregado depois de abrigo.js e antes de cena.js.
   Todos os números são provisórios, para testar. */
const Armadilhas = (() => {
  const TIPOS = {
    isca:{nome:'Isca de barulho (celular velho)', curto:'isca', quantos:3, preparo:0, atraso:1.1, toca:12, raio:24},
    pregos:{nome:'Lata de pregos', curto:'lata de pregos', quantos:2, preparo:2.0, arma:1.5, gatilho:1.15, raio:3.2, dano:230, perna:90, emMim:70, naBarreira:10, barulho:45},
    urso:{nome:'Armadilha de urso', curto:'armadilha de urso', quantos:2, preparo:2.2, arma:.6, gatilho:.4, dano:25, perna:45, prende:9, prendeGrandalhao:3.5},
    tabua:{nome:'Tábua com pregos', curto:'tábua de pregos', quantos:3, preparo:.9, arma:.3, dano:8, perna:20, lento:4, usos:6},
    fio:{nome:'Fio com latas', curto:'fio com latas', quantos:3, preparo:1.8, arma:.5, largura:1.8, queda:2.8, barulho:12},
    /* iscas: arremessadas, fazem barulho (ou luz) e chamam */
    despertador:{nome:'Despertador barulhento', curto:'despertador', como:'isca', quantos:2, preparo:0, atraso:3.5, toca:8, raio:21, som:'campainha', ritmo:1.2},
    radio:{nome:'Radinho de pilha', curto:'radinho', como:'isca', quantos:1, preparo:0, atraso:1.4, toca:26, raio:27, som:'estatica', ritmo:1.7},
    caixinha:{nome:'Caixinha de música', curto:'caixinha de música', como:'isca', quantos:1, preparo:0, atraso:1.0, toca:32, raio:14, som:'musica', ritmo:1.9},
    buzina:{nome:'Buzina travada', curto:'buzina', como:'isca', quantos:1, preparo:0, atraso:.8, toca:5, raio:40, som:'buzina', ritmo:1.1},
    sinalizador:{nome:'Sinalizador de luz', curto:'sinalizador', como:'isca', quantos:2, preparo:0, atraso:.4, toca:18, raio:22, som:'sibilo', ritmo:.9},
    /* as que prendem */
    laco:{nome:'Laço de corda', curto:'laço', como:'urso', quantos:2, preparo:1.4, arma:.4, gatilho:.35, dano:0, perna:0, prende:5.5, prendeGrandalhao:1.8, grito:'AAH! Um laço!'},
    rede:{nome:'Rede no chão', curto:'rede', como:'urso', quantos:1, preparo:2.8, arma:.8, gatilho:.55, dano:0, perna:0, prende:11, prendeGrandalhao:2.2, grito:'Caí na rede!'},
    mandibula:{nome:'Armadilha de dentes grande', curto:'armadilha grande', como:'urso', quantos:1, preparo:3.6, arma:.9, gatilho:.48, dano:45, perna:75, prende:12, prendeGrandalhao:5},
    piche:{nome:'Poça de piche', curto:'piche', como:'urso', quantos:2, preparo:1.6, arma:.3, gatilho:.55, dano:0, perna:0, prende:4, prendeGrandalhao:2.8, grito:'Meu pé grudou!'},
    /* as que machucam o pé e atrasam. largura e fundo = metade da área */
    estrepes:{nome:'Estrepes de ferro', curto:'estrepes', como:'tabua', quantos:2, preparo:.7, arma:.2, dano:6, perna:28, lento:5, usos:8, largura:.55, fundo:.42, grito:'Ai! Meu pé!'},
    cacos:{nome:'Cacos de vidro', curto:'cacos de vidro', como:'tabua', quantos:3, preparo:.6, arma:.2, dano:3, perna:6, lento:2.5, usos:10, barulho:8, largura:.6, fundo:.45, grito:'Vidro!'},
    arame_rolo:{nome:'Rolo de arame farpado', curto:'rolo de arame', como:'tabua', quantos:1, preparo:2.6, arma:.4, dano:4, perna:8, lento:6.5, usos:16, largura:.75, fundo:.34, grito:'Ai! Arame!'},
    ancinho:{nome:'Ancinho virado', curto:'ancinho', como:'tabua', quantos:2, preparo:.6, arma:.2, dano:14, perna:6, lento:1.5, usos:3, tonteia:1.4, largura:.32, fundo:.38, grito:'Ai! Minha cara!'},
    estacas:{nome:'Cavalete de estacas', curto:'cavalete de estacas', como:'tabua', quantos:1, preparo:3.2, arma:.4, dano:30, perna:22, lento:3, usos:3, largura:.68, fundo:.4, grito:'Ai! Estaca!'},
    ratoeiras:{nome:'Ratoeiras espalhadas', curto:'ratoeiras', como:'tabua', quantos:3, preparo:.9, arma:.3, dano:3, perna:9, lento:2, usos:5, barulho:9, largura:.52, fundo:.36, grito:'Ai! Ratoeira!'},
    /* as que derrubam ou avisam. escorrega = basta andar por cima */
    sinos:{nome:'Fio com sininhos (alarme)', curto:'fio com sininhos', como:'fio', quantos:2, preparo:1.6, arma:.5, largura:2.4, queda:0, barulho:22, som:'sininhos', grito:'Os sinos!'},
    panelas:{nome:'Fio com panelas', curto:'fio com panelas', como:'fio', quantos:2, preparo:2.0, arma:.5, largura:1.8, queda:2.4, barulho:24},
    corda_esticada:{nome:'Corda esticada', curto:'corda esticada', como:'fio', quantos:2, preparo:1.5, arma:.4, largura:2.7, queda:2.5, barulho:2, som:'material', grito:'Opa! Uma corda!'},
    bolinhas:{nome:'Bolinhas de gude', curto:'bolinhas de gude', como:'fio', quantos:2, preparo:.6, arma:.3, largura:1.1, fundo:.4, escorrega:true, queda:2.2, barulho:5, som:'material', grito:'Aaah! Escorreguei!'},
    oleo:{nome:'Mancha de óleo', curto:'mancha de óleo', como:'fio', quantos:2, preparo:.9, arma:.3, largura:1.2, fundo:.5, escorrega:true, queda:3.2, barulho:0, som:'material', grito:'Que chão liso!'},
  };
  const familia = tipo => TIPOS[tipo]?.como || tipo;
  const ORDEM = Object.keys(TIPOS);
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const longe = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  const cheio = () => Object.fromEntries(ORDEM.map(k => [k, TIPOS[k].quantos]));
  const criar = () => ({itens:[], estoque:cheio(), tipo:'isca', eventos:[], estilhacos:[], clarao:null, tempo:0});
  function zerar(S){ Object.assign(S, {itens:[], estoque:cheio(), eventos:[], estilhacos:[], clarao:null, tempo:0}); }
  const repor = S => { S.estoque = cheio(); };
  /* com tantas, a troca pula as que acabaram */
  const trocar = (S, sentido = 1) => { const tem = ORDEM.some(t => S.estoque[t] > 0); do S.tipo = ORDEM[(ORDEM.indexOf(S.tipo) + sentido + ORDEM.length) % ORDEM.length]; while (tem && !(S.estoque[S.tipo] > 0)); return S.tipo; };
  const evento = (S, tipo, mais = {}) => S.eventos.push({tipo, ...mais});

  /* há lugar no chão para pôr alguma coisa aqui? */
  const cabeNoChao = (CAIXAS, x, z, y) => !CAIXAS.some(k => k.y1 > y + .08 && k.y0 < y + .3 && x > k.x0 - .28 && x < k.x1 + .28 && z > k.z0 - .28 && z < k.z1 + .28);

  function colocar(S, tipo, x, y, z, rumo){
    const item = {tipo, x, y, z, rumo, t:0, estado:'armando', usos:TIPOS[tipo].usos || 0, passou:new Map(), lado:new Map()};
    S.itens.push(item); S.estoque[tipo]--; return item;
  }
  /* o celular sai da mão: de = [x,y,z], vai = velocidade */
  function arremessar(S, de, vai, tipo = 'isca'){
    const item = {tipo, x:de[0], y:de[1], z:de[2], vx:vai[0], vy:vai[1], vz:vai[2], rumo:Math.atan2(vai[0], vai[2]), giro:0, t:0, estado:'voando', toque:0};
    S.itens.push(item); S.estoque[tipo]--; return item;
  }
  /* o que dá para recolher de perto */
  const recolhivel = i => i.estado !== 'voando' && !(i.preso && i.preso.travado > 0);
  const perto = (S, x, z, alcance = 1.0) => S.itens.filter(i => recolhivel(i) && Math.hypot(i.x - x, i.z - z) < alcance).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0] || null;
  function recolher(S, item){
    S.itens.splice(S.itens.indexOf(item), 1);
    if (item.estado === 'gasta') return false;
    S.estoque[item.tipo]++; return true;
  }

  /* ------------------------------------------------------------ a isca voando e tocando */
  function voar(S, i, dt, w){
    const partes = Math.max(1, Math.ceil(Math.hypot(i.vx, i.vy, i.vz) * dt / .08)), h = dt / partes;
    const dentro = (x, y, z) => w.CAIXAS.some(k => x > k.x0 && x < k.x1 && y > k.y0 && y < k.y1 && z > k.z0 && z < k.z1);
    for (let n = 0; n < partes && i.estado === 'voando'; n++){
      i.vy -= 12 * h; i.giro += h * 14;
      const x = i.x + i.vx * h, z = i.z + i.vz * h;
      /* bateu numa parede: perde o embalo e cai ali mesmo; num vidro inteiro, quebra o vidro */
      if (dentro(x, i.y, z)){ const o = w.abrigo?.acertarVidro([x, i.y, z]); if (o) evento(S, 'vidro', {o}); i.vx *= -.18; i.vz *= -.18; } else { i.x = x; i.z = z; }
      i.y += i.vy * h;
      const chao = w.chao(i.x, i.z, Math.max(i.y, 0) + .2);
      if (i.y <= chao + .02 && i.vy <= 0){
        i.y = chao; evento(S, 'caiu', {i});
        if (i.vy < -3.5){ i.vy = -i.vy * .25; i.vx *= .45; i.vz *= .45; i.y = chao + .03; } else { i.estado = 'caida'; i.t = 0; i.vx = i.vy = i.vz = 0; }
      }
    }
    i.x = preso(i.x, -w.meio + .2, w.meio - .2); i.z = preso(i.z, -w.meio + .2, w.meio - .2);
  }

  /* ------------------------------------------------------------ o estouro */
  function estourar(S, i, w){
    const A = TIPOS.pregos, m = w.m, onde = {x:i.x, z:i.z}, altura = i.y + .5;
    S.itens.splice(S.itens.indexOf(i), 1);
    const alcanca = alvo => longe(onde, alvo) < A.raio && (!w.abrigo || longe(onde, alvo) < .5 || w.abrigo.visao(onde, alvo, altura));
    let pegos = 0, mortos = 0;
    for (const z of m.zumbis){
      if (!Combate.vivo(z) || !alcanca(z)) continue;
      const d = longe(onde, z), f = 1 - d / (A.raio + .5), r = Math.atan2(z.x - i.x, z.z - i.z), dir = [Math.sin(r), .55, Math.cos(r)];
      pegos++; z.vida -= A.dano * f; z.pisca = .15; z.travado = 0;
      evento(S, 'ferido', {z, dir, forca:1.6 * f + .6});
      if (z.vida <= 0){ z.impulso = {dir, forca:3 + 5 * f}; Combate.matar(m, z, false); mortos++; continue; }
      z.pernas -= A.perna * f; if (z.pernas <= 0) z.rastejando = true;
      Combate.derrubar(m, z, 2.8); z.empurrado = {vx:Math.sin(r) * 4 * f, vz:Math.cos(r) * 4 * f, t:.3};
    }
    for (const n of w.npcs?.todos() || []){
      if (!alcanca(n)) continue;
      const d = longe(onde, n), f = 1 - d / (A.raio + .5), r = Math.atan2(n.x - i.x, n.z - i.z), dir = [Math.sin(r), .55, Math.cos(r)];
      pegos++; evento(S, 'ferido', {z:n, dir, forca:1.6 * f + .6});
      if (w.npcs.pegou(n, i, A, f)){ mortos++; n.impulso = {dir, forca:3 + 4 * f}; }
    }
    /* quem pôs a lata também se machuca se estiver perto e sem parede no meio */
    if (alcanca(w.p)){ const f = 1 - longe(onde, w.p) / (A.raio + .5); evento(S, 'meAcertou', {dano:Math.round(A.emMim * f), de:onde}); }
    /* vidros, tábuas e portas em volta */
    for (const o of w.abrigo?.aberturas || []){
      if (Math.hypot(o.x - i.x, o.z - i.z) > A.raio) continue;
      if (o.tabuas > 0){ o.tabuas = Math.max(0, o.tabuas - A.naBarreira); w.abrigo.atualizar(o); }
      else if (o.tipo === 'porta' && !o.aberta && !o.quebrada){ o.vida = Math.max(0, o.vida - A.naBarreira); if (!o.vida){ o.quebrada = true; w.abrigo.atualizar(o); } }
      if (o.vidro > 0){ o.vidro = 0; w.abrigo.atualizar(o); evento(S, 'vidro', {o}); }
    }
    /* outra lata no raio estoura junto, um instante depois */
    for (const outra of S.itens) if (outra.tipo === 'pregos' && outra.estado === 'pronta' && longe(onde, outra) < A.raio){ outra.estado = 'emCadeia'; outra.t = 0; }
    for (let n = 0; n < 46; n++){
      const a = n * 2.399, sobe = .06 + (n % 7) * .09, v = 9 + (n % 5) * 2;
      S.estilhacos.push({p:[i.x, i.y + .2, i.z], v:[Math.sin(a) * v, sobe * v * .55, Math.cos(a) * v], t:.2 + (n % 4) * .05});
    }
    S.clarao = {p:[i.x, i.y + .35, i.z], t:.16};
    Combate.barulho(m, onde, A.barulho);
    evento(S, 'explodiu', {onde, y:i.y, pegos, mortos});
  }

  /* os NPCs inimigos disparam como os zumbis; o que acontece com cada um é decidido por eles (npcs.js) */
  function pegarNPC(S, i, A, w){
    /* armadilha com dono (a que um NPC armou) pega quem não é da facção dele; as suas, quem é seu inimigo */
    for (const n of i.dono ? w.npcs.todos().filter(n => n.fac !== i.dono && !['caido', 'ferido', 'cliente', 'entregue', 'pulando'].includes(n.estado)) : w.npcs.disparam()){
      if (i.y > .6) break;
      const dx = n.x - i.x, dz = n.z - i.z, d = Math.hypot(dx, dz);
      if (i.tipo === 'pregos'){
        if (d < A.gatilho && (!w.abrigo || d < .5 || w.abrigo.visao(i, n, i.y + .5))){ estourar(S, i, w); break; }
      } else if (familia(i.tipo) === 'urso'){
        if (d >= A.gatilho || n.travado > 0) continue;
        i.estado = 'disparada'; i.preso = n; n.x = i.x; n.z = i.z; n.vel = 0;
        w.npcs.pegou(n, i, A); evento(S, 'prendeu', {i, z:n}); break;
      } else {
        const u = dx * Math.cos(i.rumo) - dz * Math.sin(i.rumo), v = dx * Math.sin(i.rumo) + dz * Math.cos(i.rumo);
        if (familia(i.tipo) === 'tabua'){
          if (Math.abs(u) > (A.largura || .55) || Math.abs(v) > (A.fundo || .3) || n.vel < .12 || S.tempo - (i.passou.get(n) ?? -9) < 2.5) continue;
          i.passou.set(n, S.tempo); i.pisada = S.tempo; w.npcs.pegou(n, i, A); if (A.barulho) Combate.barulho(w.m, i, A.barulho); evento(S, 'furou', {i, z:n});
          if (--i.usos <= 0){ i.estado = 'gasta'; evento(S, 'gastou', {i}); break; }
        } else if (familia(i.tipo) === 'fio'){
          const antes = i.lado.get(n); i.lado.set(n, v);
          const cruzou = antes !== undefined && Math.sign(antes) !== Math.sign(v) && Math.abs(antes) < .5;
          if (A.escorrega ? Math.abs(u) > A.largura / 2 || Math.abs(v) > A.fundo || n.vel < .12 : Math.abs(u) > A.largura / 2 || !(cruzou || Math.abs(v) < .1)) continue;
          i.estado = 'disparada'; w.npcs.pegou(n, i, A); Combate.barulho(w.m, i, A.barulho); evento(S, 'tropecou', {i, z:n}); break;
        }
      }
    }
  }

  /* ------------------------------------------------------------ um passo de tempo
     w = {m (a luta), p (o sobrevivente), CAIXAS, abrigo, chao(x,z,y), meio, npcs (os humanos, se houver)} */
  function passo(S, dt, w){
    S.eventos.length = 0; S.tempo += dt;
    const m = w.m;
    if (S.clarao && (S.clarao.t -= dt) <= 0) S.clarao = null;
    for (let n = S.estilhacos.length - 1; n >= 0; n--){ const e = S.estilhacos[n]; e.t -= dt; e.v[1] -= 9 * dt; e.p = [e.p[0] + e.v[0] * dt, Math.max(.02, e.p[1] + e.v[1] * dt), e.p[2] + e.v[2] * dt]; if (e.t <= 0) S.estilhacos.splice(n, 1); }
    for (const i of [...S.itens]){
      if (!S.itens.includes(i)) continue;
      const A = TIPOS[i.tipo]; i.t += dt;
      if (familia(i.tipo) === 'isca'){
        if (i.estado === 'voando') voar(S, i, dt, w);
        else if (i.estado === 'caida' && i.t >= A.atraso){ i.estado = 'tocando'; i.t = 0; i.toque = 0; }
        else if (i.estado === 'tocando'){
          if ((i.toque -= dt) <= 0){ i.toque = A.ritmo || 1.5; evento(S, 'toque', {i}); }
          if (i.t >= A.toca){ i.estado = 'muda'; evento(S, 'acabou', {i}); }
        }
        continue;
      }
      if (i.estado === 'armando'){ if (i.t >= A.arma){ i.estado = 'pronta'; i.t = 0; } continue; }
      if (i.estado === 'emCadeia'){ if (!w.espelho && i.t >= .16) estourar(S, i, w); continue; }
      if (i.estado !== 'pronta' || w.espelho) continue;                 /* no multiplayer, quem dispara é o anfitrião */
      for (const z of m.zumbis){
        if (!Combate.vivo(z) || z.estado === 'pulando' || i.y > .6) continue;
        const dx = z.x - i.x, dz = z.z - i.z, d = Math.hypot(dx, dz);
        if (i.tipo === 'pregos'){
          if (d < A.gatilho && (!w.abrigo || d < .5 || w.abrigo.visao(i, z, i.y + .5))){ estourar(S, i, w); break; }
        } else if (familia(i.tipo) === 'urso'){
          if (d >= A.gatilho || z.travado > 0) continue;
          i.estado = 'disparada'; i.preso = z; z.travado = z.t.bruto ? A.prendeGrandalhao : A.prende; z.x = i.x; z.z = i.z; z.vel = 0;
          z.vida -= A.dano; if (A.dano) z.pisca = .12; z.pernas -= A.perna;
          evento(S, 'prendeu', {i, z});
          if (z.vida <= 0) Combate.matar(m, z, false);
          else if (z.pernas <= 0 && !z.rastejando){ z.rastejando = true; z.agarrao = false; Combate.muda(z, 'caido', 1.1); z.paraFrente = true; }
          else Combate.muda(z, 'cambaleando', .8);
          break;
        } else if (familia(i.tipo) === 'tabua'){
          /* a tábua fica atravessada no caminho: 1 m de largura */
          const u = dx * Math.cos(i.rumo) - dz * Math.sin(i.rumo), v = dx * Math.sin(i.rumo) + dz * Math.cos(i.rumo);
          if (Math.abs(u) > (A.largura || .55) || Math.abs(v) > (A.fundo || .3) || z.vel < .12 || S.tempo - (i.passou.get(z) ?? -9) < 2.5) continue;
          i.passou.set(z, S.tempo); i.pisada = S.tempo; const k = z.t.bruto ? .5 : 1;
          z.vida -= A.dano * k; z.pisca = .12; z.pernas -= A.perna * k; z.lento = A.lento * k;
          if (A.barulho) Combate.barulho(m, i, A.barulho);
          evento(S, 'furou', {i, z});
          if (z.vida <= 0) Combate.matar(m, z, false);
          else if (z.pernas <= 0 && !z.rastejando){ z.rastejando = true; z.agarrao = false; Combate.muda(z, 'caido', 1.1); z.paraFrente = true; }
          else if (A.tonteia && !z.t.bruto && !z.rastejando) Combate.muda(z, 'cambaleando', A.tonteia);
          if (--i.usos <= 0){ i.estado = 'gasta'; evento(S, 'gastou', {i}); break; }
        } else if (familia(i.tipo) === 'fio'){
          const u = dx * Math.cos(i.rumo) - dz * Math.sin(i.rumo), v = dx * Math.sin(i.rumo) + dz * Math.cos(i.rumo), antes = i.lado.get(z);
          i.lado.set(z, v);
          const cruzou = antes !== undefined && Math.sign(antes) !== Math.sign(v) && Math.abs(antes) < .5;
          if (A.escorrega ? Math.abs(u) > A.largura / 2 || Math.abs(v) > A.fundo || z.vel < .12 : Math.abs(u) > A.largura / 2 || !(cruzou || Math.abs(v) < .1)) continue;
          i.estado = 'disparada';
          /* queda 0 é só alarme: ninguém cai */
          if (!A.queda){} else if (z.t.bruto) Combate.muda(z, 'cambaleando', 1.2); else if (!z.rastejando){ Combate.derrubar(m, z, A.queda); z.paraFrente = true; }
          Combate.barulho(m, i, A.barulho); evento(S, 'tropecou', {i, z});
          break;
        }
      }
      if (w.npcs && i.estado === 'pronta' && S.itens.includes(i)) pegarNPC(S, i, A, w);
    }
    /* o combate precisa saber quais iscas estão tocando */
    if (!w.espelho) m.iscas = S.itens.filter(i => familia(i.tipo) === 'isca' && i.estado === 'tocando').map(i => (i.alvo || (i.alvo = {x:i.x, z:i.z, raio:TIPOS[i.tipo].raio, item:i})));
  }

  /* o desenho fica em armadilhas-voxel.js, que troca esta função ao carregar */
  const desenhar = () => {};

  /* o clarão e os pregos voando de um estouro que aconteceu no jogo do anfitrião */
  function mostrarEstouro(S, x, y, z){
    for (let n = 0; n < 46; n++){ const a = n * 2.399, sobe = .06 + (n % 7) * .09, v = 9 + (n % 5) * 2; S.estilhacos.push({p:[x, y + .2, z], v:[Math.sin(a) * v, sobe * v * .55, Math.cos(a) * v], t:.2 + (n % 4) * .05}); }
    S.clarao = {p:[x, y + .35, z], t:.16};
  }

  return {familia, mostrarEstouro, TIPOS, ORDEM, criar, zerar, repor, trocar, colocar, arremessar, perto, recolher, cabeNoChao, passo, desenhar};
})();
