/* MODOS DE JOGO, como no Minecraft:
   - Sobrevivência: começa sem arma, sem itens, sem tábuas e sem armadilhas, só com a roupa do corpo. Tudo se acha
     ou se fabrica. Os botões de teste somem e os zumbis aparecem sozinhos de tempos em tempos.
   - Criativo: qualquer arma e qualquer item, sem dano, fome, sede, sono ou peso; fabricar e aprender não custa nada.
   Cada modo guarda o próprio progresso (nível, comunidade e brasões). Carregado logo depois de controles.js. */
const Modo = (() => {
  const procura = typeof location === 'object' ? location.search : '';
  const pedido = (procura.match(/[?&]modo=(sobrevivencia|criativo)\b/) || [])[1];
  let guardado = null;
  try { guardado = localStorage.getItem('wo-modo'); } catch (e){}
  const atual = pedido || (guardado === 'criativo' ? 'criativo' : 'sobrevivencia');
  const criativo = atual === 'criativo', sobrevivencia = !criativo;
  const NOME = {sobrevivencia:'Sobrevivência', criativo:'Criativo'};
  /* o nome com que cada modo guarda o que é seu: a sobrevivência continua com os nomes de antes */
  /* o laboratório de sistemas guarda tudo numa gaveta só dele: o que se faz lá não mexe na sua partida */
  const noLaboratorio = /[?&]mapa=laboratorio\b/.test(procura);
  const chave = nome => (criativo ? nome + '-criativo' : nome) + (noLaboratorio ? '-laboratorio' : '');

  /* trocar de modo recarrega a página, para a partida começar certa */
  function trocar(para){
    if (!NOME[para] || para === atual) return;
    try { localStorage.setItem('wo-modo', para); } catch (e){}
    const p = new URLSearchParams(location.search); p.delete('modo'); p.delete('arma');
    location.search = '?' + [...p].map(([k, v]) => v ? k + '=' + encodeURIComponent(v) : k).join('&');
  }

  /* ---------------------------------------------------------------- zumbis que chegam sozinhos (só na sobrevivência) */
  const N = {primeiro:75, cada:[40, 80], maximo:7, longe:[18, 30]};
  function chegadas(){
    let falta = N.primeiro;
    return {
      passo(dt){
        const f = NPCCena.ferramentas(), m = f.mundo();
        if (m.jog.morto || (typeof Multijogador === 'object' && Multijogador.estado().eu !== null)) return;
        if ((falta -= dt) > 0) return;
        falta = N.cada[0] + Math.random() * (N.cada[1] - N.cada[0]);
        const vivos = m.zumbis.filter(Combate.vivo).length; if (vivos >= N.maximo) return;
        const j = f.api.jog, quantos = Math.min(N.maximo - vivos, 1 + (Math.random() < .35 ? 1 : 0) + (Math.random() < .12 ? 1 : 0));
        for (let k = 0; k < quantos; k++) for (let t = 0; t < 60; t++){
          const a = Math.random() * 6.28, r = N.longe[0] + Math.random() * (N.longe[1] - N.longe[0]), x = j.x + Math.sin(a) * r, z = j.z + Math.cos(a) * r;
          if (!NPCCena.livre(x, z)) continue;
          const s = Math.random();
          m.zumbis.push(Combate.novoZumbi(s < .72 ? 'comum' : s < .94 ? 'arrastado' : 'corredor', x, z, Math.random() * 6.28));
          break;
        }
      },
      zerar(){ falta = N.primeiro; },
    };
  }

  /* botões que só fazem sentido para testar */
  const SO_NO_CRIATIVO = ['soltarUm', 'soltarTres', 'soltarHorda', 'tirarZumbis', 'arrumarObjetos', 'madeiraTeste', 'irAbrigo', 'cercarCasa', 'grandaoNaCasa', 'reporArmadilhas',
    'npcSoltar', 'npcSoltarUm', 'npcRivais', 'npcTirar', 'npcCorpo', 'npcReforco', 'caoSoltar', 'caoAmigo', 'caoDispensar', 'fortIr', 'fortLimpar', 'fortTres', 'fortZerar', 'grdChefe', 'grdNivel', 'evtAgora', 'evtZerar', 'invTeste', 'demo', 'soltar', 'tirar'];
  const ARMA_NO_PAINEL = ['arma', 'peca_mira', 'peca_ponta', 'peca_baixo', 'peca_carregador'];
  function arrumarPagina(){
    const $ = id => document.getElementById(id);
    document.body.classList.add('modo-' + atual);
    if (sobrevivencia){
      const estilo = document.createElement('style');
      estilo.textContent = SO_NO_CRIATIVO.map(id => 'body.modo-sobrevivencia #' + id).join(',') + '{display:none!important}' +
        ARMA_NO_PAINEL.map(id => 'body.modo-sobrevivencia label[for="' + id + '"],body.modo-sobrevivencia #' + id).join(',') + '{display:none!important}';
      document.head.append(estilo);
    }
    const sel = $('modoJogo');
    if (sel){ sel.value = atual; sel.addEventListener('change', () => trocar(sel.value)); }
    const tela = document.querySelector('.tela');
    if (tela){
      const b = document.createElement('button'); b.type = 'button'; b.id = 'seloDoModo'; b.textContent = (criativo ? '🛠 ' : '🧭 ') + NOME[atual];
      b.title = 'Clique para trocar de modo (a partida recomeça)';
      b.style.cssText = 'position:absolute;right:12px;bottom:194px;z-index:4;background:' + (criativo ? 'rgba(46,123,196,.9)' : 'rgba(60,90,50,.9)') + ';color:#fff;border:1px solid rgba(255,255,255,.35);padding:6px 10px;font:800 12px Inter,system-ui,sans-serif;cursor:pointer';
      for (const t of ['pointerdown', 'mousedown']) b.addEventListener(t, e => e.stopPropagation());
      b.addEventListener('click', e => { e.stopPropagation(); b.blur(); const outro = criativo ? 'sobrevivencia' : 'criativo'; if (confirm('Trocar para o modo ' + NOME[outro] + '? A partida recomeça.')) trocar(outro); });
      tela.append(b);
    }
    if (sobrevivencia && typeof NPCCena === 'object' && NPCCena?.gancho.extras) NPCCena.gancho.extras.push(chegadas());
  }
  if (typeof addEventListener === 'function') addEventListener('load', () => { if (!/[?&]cena\b/.test(procura)) return; try { arrumarPagina(); } catch (e){ console.error(e); } });

  return {atual, criativo, sobrevivencia, NOME, chave, trocar, N};
})();
