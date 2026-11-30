/* A EMENDA ENTRE O BAIRRO E A CIDADE: chegando na beirada de uma quadra aparece o botão para seguir adiante (tecla N),
   e o "Mapa da região" deixa escolher qualquer ponto do caminho. O mapa do jogo é carregado por quadras: seguir adiante
   carrega a quadra vizinha, entrando na mesma altura da rua. O que está no inventário continua; o que é da quadra
   (zumbis, NPCs, objetos) recomeça. Precisa de dados-mundo/ruas-cidade.js. Carregado depois de partida.js. */
const Viagem = (() => {
  if (typeof Cena !== 'object' || !Cena.ativa || typeof RUAS_CIDADE !== 'object') return null;
  const REAL = typeof CidadeReal === 'object' && CidadeReal.ativo ? CidadeReal : null;
  const BAIRRO = typeof MapaBairro === 'object' && MapaBairro.ativo ? MapaBairro : null;
  const modo = () => typeof Modo === 'object' && Modo.criativo ? 'criativo' : 'sobrevivencia';
  const urlCidade = (e, n, mais = '') => '?cena&mapa=cidade&real=1&modo=' + modo() + '&e=' + Math.round(e) + '&n=' + Math.round(n) + mais;
  const urlBairro = () => '?cena&mapa=bairro&tamanho=180&modo=' + modo();
  /* onde fica, no mapa (metros a leste e ao norte), um ponto da cena. No bairro, o mundo é (leste, sul) */
  const noMapa = (x, z) => { if (REAL) return REAL.paraMapa(x, z); if (BAIRRO){ const [wx, wz] = BAIRRO.paraMundo(x, z); return [wx, -wz]; } return null; };

  /* ---------------------------------------------------------------- a bagagem: o que é seu vai junto para a outra quadra */
  const BAGAGEM = 'wo-bagagem';
  function guardarBagagem(){
    try {
      const m = NPCCena?.ferramentas?.()?.mundo?.(), arma = document.getElementById('arma')?.value;
      sessionStorage.setItem(BAGAGEM, JSON.stringify({quando:Date.now(), modo:modo(), inv:typeof Inventario === 'object' && Inventario ? Inventario.fotografar() : null,
        vida:m && !m.jog.morto ? m.jog.vida : null, madeira:Cena.mochila?.()?.madeira ?? null, arma, granadas:typeof Atordoamento === 'object' && Atordoamento ? Atordoamento.reservaDe() : null}));
    } catch (e){ console.error(e); }
  }
  const ir = url => { guardarBagagem(); location.search = url; };
  function desfazerBagagem(){
    let b = null;
    try { b = JSON.parse(sessionStorage.getItem(BAGAGEM)); } catch (e){}
    if (!b) return;
    if (Date.now() - b.quando > 180000 || b.modo !== modo()){ sessionStorage.removeItem(BAGAGEM); return; }
    const pronto = () => document.readyState === 'complete' && typeof NPCCena === 'object' && !!NPCCena?.ferramentas?.()?.api && typeof Inventario === 'object' && !!Inventario;
    let voltas = 0;
    const tentar = setInterval(() => {
      if (++voltas > 150){ clearInterval(tentar); return; }
      if (!pronto()) return;
      clearInterval(tentar);
      setTimeout(() => {
        try {
          sessionStorage.removeItem(BAGAGEM);
          if (b.inv) Inventario.restaurar(b.inv);
          const lista = document.getElementById('arma');
          if (lista && b.arma && lista.value !== b.arma && [...lista.options].some(o => o.value === b.arma)){ lista.value = b.arma; Estande.pecas(); Estande.montarArma(); }
          const m = NPCCena.ferramentas().mundo(); if (m && b.vida) m.jog.vida = b.vida;
          if (b.madeira !== null && Cena.mochila?.()) Cena.mochila().madeira = b.madeira;
          if (b.granadas !== null && typeof Atordoamento === 'object' && Atordoamento) Atordoamento.definirReserva(b.granadas);
        } catch (e){ console.error(e); }
      }, 700);
    }, 200);
  }
  if (REAL || BAIRRO) desfazerBagagem();

  /* ---------------------------------------------------------------- na beirada da quadra */
  function adiante(x, z){
    if (REAL){
      const v = REAL.vizinha(x, z); if (!v) return null;
      /* voltando ao bairro, entra-se pelo mesmo ponto da rua */
      const [pe_, pn_] = noMapa(x * .9, z * .9);
      return Math.hypot(v.e, v.n) < 130 ? {url:urlBairro() + '&pe=' + Math.round(pe_) + '&pn=' + Math.round(pn_), texto:'Voltar para o bairro'} : {url:v.url, texto:'Seguir para a próxima quadra'};
    }
    if (BAIRRO){
      const M = BAIRRO.MEIO; if (Math.abs(x) < M - 5 && Math.abs(z) < M - 5) return null;
      const dx = Math.abs(x) >= Math.abs(z) ? Math.sign(x) : 0, dz = dx ? 0 : Math.sign(z);
      const [e, n] = noMapa(dx * (M + 80), dz * (M + 80)), [pe, pn] = noMapa(x + dx * 8, z + dz * 8);          /* a quadra seguinte começa onde o bairro acaba */
      return {url:urlCidade(e, n, '&pe=' + Math.round(pe) + '&pn=' + Math.round(pn)), texto:'Sair do bairro e seguir'};
    }
    return null;
  }
  const el = (tag, css, texto) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (texto !== undefined) e.textContent = texto; return e; };
  const ESTILO_BOTAO = 'background:#f16a32;color:#17171a;border:0;padding:11px 18px;font:800 14px Inter,system-ui,sans-serif;cursor:pointer';
  let botao = null, destino = null;
  function vigiar(){
    const e = Cena.estado?.(); const d = e ? adiante(e.x, e.z) : null;
    destino = d?.url || null;
    if (!d){ if (botao) botao.hidden = true; return; }
    if (!botao){
      botao = el('button', ESTILO_BOTAO + ';position:fixed;left:50%;top:76px;transform:translateX(-50%);z-index:60;box-shadow:0 3px 14px rgba(0,0,0,.45)'); botao.type = 'button'; botao.id = 'seguirAdiante';
      botao.addEventListener('click', () => { if (destino) ir(destino); });
      document.body.append(botao);
    }
    botao.hidden = false; botao.textContent = d.texto + ' ▶ (N)';
  }
  addEventListener('keydown', ev => {
    if (/INPUT|SELECT|TEXTAREA/.test(ev.target?.tagName || '')) return;
    if (ev.code === 'KeyN' && destino) ir(destino);
    /* M abre e fecha o mapa da região (em tela cheia, M é o menu da partida) */
    else if (ev.code === 'KeyM' && !ev.repeat && !document.body.classList.contains('modo-cheia')){ if (janela) fechar(); else abrirMapa(); }
    else if (ev.code === 'Escape' && janela) fechar();
  });
  if (REAL || BAIRRO) setInterval(vigiar, 450);

  /* ---------------------------------------------------------------- o mapa da região */
  const AREA = {oeste:-9100, leste:900, sul:-1900, norte:2300};
  const GROSSAS = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary']);
  let janela = null;
  function fechar(){ janela?.remove(); janela = null; }
  function abrirMapa(){
    fechar(); window.Estande?.soltarMouse?.();
    janela = el('div', 'position:fixed;inset:0;z-index:90;background:rgba(10,11,14,.9);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:12px;color:#eceee8;font:14px Inter,system-ui,sans-serif');
    const largo = Math.min(1180, innerWidth - 24), escala = Math.min(largo / (AREA.leste - AREA.oeste), (innerHeight - 150) / (AREA.norte - AREA.sul));
    const W = Math.round((AREA.leste - AREA.oeste) * escala), H = Math.round((AREA.norte - AREA.sul) * escala), dpr = window.devicePixelRatio || 1;
    const tela = el('canvas', 'width:' + W + 'px;height:' + H + 'px;background:#2f3a26;cursor:crosshair;max-width:100%'); tela.width = W * dpr; tela.height = H * dpr;
    const g = tela.getContext('2d'); g.scale(dpr, dpr);
    const X = e => (e - AREA.oeste) * escala, Y = n => (AREA.norte - n) * escala;
    const linha = (p, cor, grossura) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](X(p[i]), Y(p[i + 1])); g.strokeStyle = cor; g.lineWidth = grossura; g.stroke(); };
    for (const p of RUAS_CIDADE.lagos){ g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](X(p[i]), Y(p[i + 1])); g.fillStyle = '#3f7278'; g.fill(); }
    for (const [tipo, p] of RUAS_CIDADE.rios) linha(p, '#4f93a0', tipo === 'river' ? Math.max(2, 26 * escala) : 1.2);
    for (const [tipo, terra, , p] of RUAS_CIDADE.vias) if (!GROSSAS.has(tipo)) linha(p, terra ? '#8a6e4a' : '#8f9288', .8);
    for (const [tipo, , , p] of RUAS_CIDADE.vias) if (GROSSAS.has(tipo)) linha(p, '#e0d9c4', 1.7);
    const marca = (e, n, texto, cor, acima = true) => { g.beginPath(); g.arc(X(e), Y(n), 5, 0, 6.29); g.fillStyle = cor; g.fill(); g.lineWidth = 2; g.strokeStyle = '#111'; g.stroke(); g.font = '700 12px Inter,system-ui,sans-serif'; g.textAlign = 'center'; const w = g.measureText(texto).width + 8, yy = Y(n) + (acima ? -22 : 10); g.fillStyle = 'rgba(12,13,16,.85)'; g.fillRect(X(e) - w / 2, yy, w, 16); g.fillStyle = '#fff'; g.fillText(texto, X(e), yy + 12); };
    marca(0, 0, 'Bairro de partida', '#f16a32');
    if (RUAS_CIDADE.ref.catedral) marca(...RUAS_CIDADE.ref.catedral, 'Catedral', '#d9a6ff');
    if (RUAS_CIDADE.ref.mercado) marca(...RUAS_CIDADE.ref.mercado, 'Mercadão', '#6f9cff', false);
    const e = Cena.estado?.(), aqui = e ? noMapa(e.x, e.z) : null;
    if (aqui){ const lado = (REAL ? REAL.MEIO : BAIRRO.MEIO) * 2 * escala; if (REAL){ g.strokeStyle = '#ffd23a'; g.lineWidth = 1.5; g.strokeRect(X(REAL.E) - lado / 2, Y(REAL.N) - lado / 2, lado, lado); } marca(aqui[0], aqui[1] - 330, 'Você', '#ffd23a', false); }
    const dica = el('div', 'text-align:center;max-width:760px;line-height:1.4', 'Clique em qualquer ponto para carregar a quadra de lá. Perto do "Bairro de partida" abre o bairro. Norte para cima.');
    const sobre = (ev) => { const r = tela.getBoundingClientRect(); return [AREA.oeste + (ev.clientX - r.left) / r.width * (AREA.leste - AREA.oeste), AREA.norte - (ev.clientY - r.top) / r.height * (AREA.norte - AREA.sul)]; };
    tela.addEventListener('click', ev => { const [pe, pn] = sobre(ev); ir(Math.hypot(pe, pn) < 450 ? urlBairro() : urlCidade(pe, pn)); });
    const linhaDeBotoes = el('div', 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center');
    const novo = (texto, faz) => { const b = el('button', ESTILO_BOTAO, texto); b.type = 'button'; b.addEventListener('click', faz); linhaDeBotoes.append(b); };
    novo('Ir à Catedral e ao Mercadão', () => { const a = RUAS_CIDADE.ref.catedral, b = RUAS_CIDADE.ref.mercado || a; ir(urlCidade((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)); });
    novo('Ir ao bairro', () => ir(urlBairro()));
    novo('Fechar', fechar);
    janela.append(dica, tela, linhaDeBotoes, el('div', 'font-size:11px;opacity:.75', 'Ruas e rios: © colaboradores do OpenStreetMap (ODbL). As construções do jogo são inventadas, menos os pontos de referência.'));
    document.body.append(janela);
  }
  return {abrirMapa, fechar, adiante, noMapa};
})();
