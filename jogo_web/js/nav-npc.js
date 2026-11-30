/* O caminho dos NPCs em três dimensões (pedido do usuário: subir escada, sair de dentro de casas e lugares,
   perceber que está travado e mudar a rota). Só regras: trabalha em cima das caixas de colisão, sem usar a página.
   - o chão de cada ponto é o topo da caixa que está embaixo; degrau de até 34 cm é só andar, descer até 70 cm também;
   - um lugar serve se o corpo cabe ali (nada entre o joelho e a cabeça);
   - porta fechada sem tábuas conta como passagem: ele abre quando chega nela;
   - a busca (A*) é local e tem limite. Se não alcança o alvo, devolve o caminho até o ponto mais perto dele, o que
     já tira o NPC de um quarto ou de um canto.
   Carregado antes de npc-cena.js. */
const NavNPC = (() => {
  const N = {celula:.2, raio:.255, pisa:.05, sobe:.345, desce:.72, corpoDe:.35, corpoAte:1.42, balde:1.25, maxNos:3200, maxNosAndar:7000, longe:20};
  function criar(CAIXAS){
    let baldes = null, quantas = -1;
    const chaveB = (i, j) => i * 4096 + j, celulas = new Map();
    function montar(){
      baldes = new Map(); quantas = CAIXAS.length; celulas.clear();
      for (const k of CAIXAS){
        for (let i = Math.floor((k.x0 - .4) / N.balde); i <= Math.floor((k.x1 + .4) / N.balde); i++)
          for (let j = Math.floor((k.z0 - .4) / N.balde); j <= Math.floor((k.z1 + .4) / N.balde); j++){
            const c = chaveB(i, j); let l = baldes.get(c); if (!l) baldes.set(c, l = []); l.push(k);
          }
      }
    }
    const perto = (x, z) => { if (quantas !== CAIXAS.length) montar(); return baldes.get(chaveB(Math.floor(x / N.balde), Math.floor(z / N.balde))) || VAZIO; };
    const VAZIO = [];
    /* para cada ponto da grade, só as caixas que chegam até ele: a busca fica várias vezes mais rápida */
    function daCelula(i, j){
      if (quantas !== CAIXAS.length) montar();
      const c = (i + 5000) * 10000 + j + 5000;
      let l = celulas.get(c);
      if (!l){ const x = i * N.celula, z = j * N.celula, r = N.raio + .02; l = perto(x, z).filter(k => x > k.x0 - r && x < k.x1 + r && z > k.z0 - r && z < k.z1 + r); celulas.set(c, l); }
      return l;
    }
    /* o corpo (um círculo, do joelho à cabeça) esbarra em alguma coisa em pé na altura h? Devolve a porta, se for só ela */
    function batida(x, z, h, portas, lista = perto(x, z)){
      let porta = null;
      for (const k of lista){
        if (k.y1 <= k.y0 + .005 || k.y0 >= h + N.corpoAte || k.y1 <= h + N.corpoDe) continue;
        const dx = x - (x < k.x0 ? k.x0 : x > k.x1 ? k.x1 : x), dz = z - (z < k.z0 ? k.z0 : z > k.z1 ? k.z1 : z);
        if (dx * dx + dz * dz >= N.raio * N.raio) continue;
        const o = portas?.get(k);
        if (o){ porta = o; continue; }
        return true;
      }
      return porta || false;
    }
    /* ---- as escadas: cada lance vira uma passagem pronta, do pé ao alto. Assim ele sobe mesmo quando o primeiro
       degrau está encostado na parede e só dá para entrar pelo lado ---- */
    let lances = null;
    function acharLances(){
      if (lances && lances.de === CAIXAS.length) return lances.lista;
      const degraus = CAIXAS.filter(k => k.motivo === 'é a escada' || k.degrau).sort((a, b) => a.y1 - b.y1), usado = new Set(), lista = [];
      const encosta = (a, b) => Math.max(a.x0 - b.x1, b.x0 - a.x1) < .05 && Math.max(a.z0 - b.z1, b.z0 - a.z1) < .05;
      for (const primeiro of degraus){
        if (usado.has(primeiro)) continue;
        const fila_ = [primeiro]; usado.add(primeiro);
        for (let atual = primeiro;;){
          const prox = degraus.find(k => !usado.has(k) && k.y1 - atual.y1 > .18 && k.y1 - atual.y1 < .345 && encosta(atual, k));
          if (!prox) break;
          usado.add(prox); fila_.push(prox); atual = prox;
        }
        if (fila_.length < 3) continue;
        const meio = k => ({x:(k.x0 + k.x1) / 2, z:(k.z0 + k.z1) / 2, y:k.y1});
        const passos = fila_.map(meio), a = passos[0], b = passos[1], z_ = passos[passos.length - 1], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / L, dz = (b.z - a.z) / L;
        const alturaDoPe = a.y - (b.y - a.y);
        /* a ponta de entrada: de frente; não dando, por um dos lados */
        const ponta = (de, sentido, h) => {
          for (const [f, l] of [[.5 * sentido, 0], [.65 * sentido, 0], [0, .78], [0, -.78], [.3 * sentido, .78], [.3 * sentido, -.78]]){
            const q = {x:de.x + dx * f - dz * l, z:de.z + dz * f + dx * l};
            const piso = chao(q.x, q.z, h + .12);
            if (Math.abs(piso - Math.max(0, h)) < .12 && batida(q.x, q.z, piso, null) !== true) return {x:q.x, z:q.z, y:piso};
          }
          return null;
        };
        const pe = ponta(a, -1, alturaDoPe), alto = ponta(z_, 1, z_.y);
        if (pe && alto) lista.push({pe, alto, passos});
      }
      lances = {de:CAIXAS.length, lista};
      return lista;
    }
    /* o chão de quem está na altura y: o topo mais alto debaixo dele que dá para pisar sem pular */
    function chao(x, z, y, lista = perto(x, z)){
      let melhor = 0;
      for (const k of lista){
        if (k.y1 <= melhor || k.y1 > y + N.sobe || k.y1 <= k.y0 + .005 || k.folha) continue;
        if (x > k.x0 - N.pisa && x < k.x1 + N.pisa && z > k.z0 - N.pisa && z < k.z1 + N.pisa) melhor = k.y1;
      }
      return melhor;
    }
    /* as alturas em que dá para ficar de pé num ponto, alcançáveis a partir de h */
    function alturas(i, j, h, portas, saida){
      saida.length = 0;
      const x = i * N.celula, z = j * N.celula, aqui_ = daCelula(i, j), topo = chao(x, z, h, aqui_);      /* o chão para quem chega andando */
      if (topo >= h - N.desce){ const b = batida(x, z, topo, portas, aqui_); if (b !== true) saida.push({h:topo, porta:b || null}); }
      return saida;
    }
    /* outro andar: escolhe o lance que leva na direção certa e procura só o caminho até a ponta dele, no andar de onde
       está. É muito mais barato do que vasculhar o andar inteiro atrás da escada */
    function pelaEscada(de, para, op){
      const y0 = de.y || 0, yFim = para.y || 0, opcoes = [];
      for (const E of acharLances()) for (const [a, b, passos] of [[E.pe, E.alto, E.passos], [E.alto, E.pe, [...E.passos].reverse()]]){
        if (Math.abs(a.y - y0) > .3 || Math.abs(b.y - yFim) > Math.abs(y0 - yFim) - .5) continue;
        opcoes.push({a, b, passos, custo:Math.hypot(a.x - de.x, a.z - de.z) + Math.hypot(b.x - para.x, b.z - para.z) * .5 + Math.abs(b.y - yFim) * 2});
      }
      for (const o of opcoes.sort((x, y) => x.custo - y.custo).slice(0, 2)){
        const escada = [o.a, ...o.passos, o.b].map((p, k) => ({x:p.x, z:p.z, y:p.y, porta:null, escada:k > 0}));
        if (Math.hypot(o.a.x - de.x, o.a.z - de.z) < .32) return {pontos:escada, chega:false, abertos:0};
        const ate = achar(de, o.a, {...op, semEscada:true});
        if (ate?.chega) return {pontos:[...ate.pontos, ...escada], chega:false, abertos:ate.abertos};
      }
      return null;
    }
    /* de = {x, z, y}; para = {x, z, y}. Devolve {pontos:[{x, z, y, porta}], chega} ou null */
    function achar(de, para, op = {}){
      const {portas = null, evitar = null, agora = 0, semEscada = false} = op;
      if (!semEscada && Math.abs((para.y || 0) - (de.y || 0)) > .75){ const r = pelaEscada(de, para, op); if (r) return r; }
      const C = N.celula, y0 = de.y || 0, yFim = para.y || 0;
      const ci = v => Math.round(v / C);
      const nos = new Map(), fila = [];
      const chave = (i, j, h) => (i + 5000) * 10000000 + (j + 5000) * 200 + Math.round(h * 10);
      const falta = (x, z, h) => Math.hypot(para.x - x, para.z - z) + Math.abs(yFim - h) * 2.2;
      const por = no => { fila.push(no); let k = fila.length - 1; while (k){ const p = (k - 1) >> 1; if (fila[p].f <= no.f) break; fila[k] = fila[p]; k = p; } fila[k] = no; };
      const tirar = () => {
        const r = fila[0], u = fila.pop();
        if (fila.length){ let k = 0; for (;;){ let m = k * 2 + 1; if (m >= fila.length) break; if (m + 1 < fila.length && fila[m + 1].f < fila[m].f) m++; if (fila[m].f >= u.f) break; fila[k] = fila[m]; k = m; } fila[k] = u; }
        return r;
      };
      const inicio = {i:ci(de.x), j:ci(de.z), x:de.x, z:de.z, h:y0, g:0, f:falta(de.x, de.z, y0), pai:null, porta:null};
      nos.set(chave(inicio.i, inicio.j, inicio.h), inicio); por(inicio);
      let melhor = inicio, resta = falta(de.x, de.z, y0), abertos = 0, chegou = null;
      const lista = [], vistos = new Map();
      /* a mesma conferência é pedida várias vezes por busca: guarda a resposta */
      const bate = (i, j, h) => { const c = chave(i, j, h); let r = vistos.get(c); if (r === undefined) vistos.set(c, r = batida(i * C, j * C, h, portas, daCelula(i, j))); return r; };
      const passagens = Math.abs(yFim - y0) > .75 || y0 > .5 ? acharLances() : [];
      const juntar = (a, x, z, h, custo, porta, via) => {
        const i = ci(x), j = ci(z), c = chave(i, j, h), g = a.g + custo, ja = nos.get(c);
        if (ja && ja.g <= g) return;
        const no = {i, j, x, z, h, g, f:g + falta(x, z, h), pai:a, porta, via}; nos.set(c, no); por(no);
      };
      const limite = Math.abs(yFim - y0) > .75 ? N.maxNosAndar : N.maxNos;
      while (fila.length && abertos < limite){
        const a = tirar(); if (a.fechado) continue; a.fechado = true; abertos++;
        const r = falta(a.x, a.z, a.h);
        if (r < resta){ resta = r; melhor = a; }
        if (Math.hypot(para.x - a.x, para.z - a.z) < .45 && Math.abs(yFim - a.h) < .6){ chegou = a; break; }
        /* o pé ou o alto de uma escada: dá para ir direto à outra ponta, passando pelos degraus */
        for (const E of passagens){
          for (const [aqui_, la, caminho] of [[E.pe, E.alto, E.passos], [E.alto, E.pe, [...E.passos].reverse()]]){
            if (Math.abs(a.h - aqui_.y) < .15 && Math.hypot(a.x - aqui_.x, a.z - aqui_.z) < .3) juntar(a, la.x, la.z, la.y, Math.hypot(la.x - aqui_.x, la.z - aqui_.z) + .6, null, [aqui_, ...caminho, la]);
          }
        }
        for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++){
          if (!di && !dj) continue;
          const i = a.i + di, j = a.j + dj, x = i * C, z = j * C;
          if (Math.abs(x - de.x) > N.longe || Math.abs(z - de.z) > N.longe) continue;
          /* quem está enfiado numa caixa (travado) pode sair por qualquer lado nos primeiros passos */
          let aqui = alturas(i, j, a.h, portas, lista);
          if (!aqui.length){
            if (a.g > .6 || !batida(a.x, a.z, a.h, portas)) continue;
            aqui = [{h:chao(x, z, a.h), porta:null, apertado:true}];
          }
          /* na diagonal não se corta quina */
          if (di && dj && (bate(a.i + di, a.j, a.h) === true || bate(a.i, a.j + dj, a.h) === true) && a.g > .6) continue;
          for (const v of aqui){
            let custo = C * (di && dj ? 1.414 : 1) + Math.abs(v.h - a.h) * .8 + (v.porta && !a.porta ? 1.2 : 0) + (v.apertado ? 1.5 : 0);
            /* onde ele já travou, o caminho sai mais caro: a rota nova passa por outro lugar */
            if (evitar) for (const e of evitar) if (e.ate > agora && Math.abs(e.x - x) < .45 && Math.abs(e.z - z) < .45) custo += 2.5;
            const c = chave(i, j, v.h), g = a.g + custo, ja = nos.get(c);
            if (ja && ja.g <= g) continue;
            const no = {i, j, x, z, h:v.h, g, f:g + falta(x, z, v.h), pai:a, porta:v.porta};
            nos.set(c, no); por(no);
          }
        }
      }
      const fim = chegou || melhor;
      if (fim === inicio) return null;
      const pontos = [];
      for (let a = fim; a && a !== inicio; a = a.pai){
        if (a.via) for (let k = a.via.length - 1; k >= 0; k--) pontos.push({x:a.via[k].x, z:a.via[k].z, y:a.via[k].y, porta:null, escada:k > 0});
        else pontos.push({x:a.x, z:a.z, y:a.h, porta:a.porta});
      }
      pontos.reverse();
      if (chegou) pontos.push({x:para.x, z:para.z, y:fim.h, porta:null});
      return {pontos:enxugar(pontos), chega:!!chegou, abertos};
    }
    /* tira os pontos do meio de um trecho reto e plano: ele anda direito, sem ziguezague */
    function enxugar(P){
      const r = [];
      for (let i = 0; i < P.length; i++){
        const a = r[r.length - 1], p = P[i], q = P[i + 1];
        if (a && q && !p.porta && !q.porta && !p.escada && !q.escada && Math.abs(a.y - q.y) < .05 && Math.abs(p.y - a.y) < .05 && Math.hypot(q.x - a.x, q.z - a.z) < 1.3){
          const dx = q.x - a.x, dz = q.z - a.z, L = Math.hypot(dx, dz) || 1;
          if (Math.abs((p.x - a.x) * dz - (p.z - a.z) * dx) / L < .02) continue;
        }
        r.push(p);
      }
      return r;
    }
    return {achar, chao, lances:acharLances, cabe:(x, z, h, portas) => batida(x, z, h || 0, portas) !== true};
  }
  return {N, criar};
})();
