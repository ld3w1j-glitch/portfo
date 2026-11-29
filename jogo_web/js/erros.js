/* Rede de proteção: qualquer erro do jogo aparece numa faixa vermelha, com o arquivo e a linha, para ser enviado.
   O estande.js usa Erros.mostrar no laço dos quadros: um erro não congela mais o jogo. Carregado antes de tudo. */
const Erros = (() => {
  const vistos = new Set();
  const onde = erro => String(erro?.stack || '').split('\n').map(s => s.trim()).filter(s => /\.js:\d+/.test(s)).slice(0, 3)
    .map(s => s.replace(/(https?|file):\/\/[^\s)]*\/js\//g, '')).join(' | ');
  function mostrar(erro, extra = ''){
    const texto = (erro?.message || String(erro)) + ' @ ' + (onde(erro) || extra || 'lugar desconhecido');
    /* o mesmo erro a cada quadro aparece uma vez só */
    if (vistos.has(texto) || vistos.size >= 6) return;
    vistos.add(texto); console.error(erro);
    let el = document.getElementById('erroDeModulo');
    if (!el){
      el = document.createElement('div'); el.id = 'erroDeModulo';
      el.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:9999;background:#7a1f18;color:#fff;padding:8px 12px;font:700 12px/1.4 monospace;white-space:pre-wrap;cursor:pointer;user-select:text';
      el.addEventListener('dblclick', () => { el.remove(); vistos.clear(); });
      document.body.append(el);
    }
    el.textContent += (el.textContent ? '\n' : 'O jogo achou um erro. Mande um print desta faixa (dois cliques fecham).\n') + texto;
  }
  addEventListener('error', ev => { if (ev.error || ev.message) mostrar(ev.error || {message:ev.message}, String(ev.filename || '').split('/').pop() + ':' + ev.lineno); });
  addEventListener('unhandledrejection', ev => {
    /* o navegador recusa prender o mouse ou tocar som sem clique: isso não é erro do jogo */
    const r = ev.reason; if (r && !/pointer ?lock|user gesture|user activation|fullscreen|play\(\)/i.test(String(r.message || r))) mostrar(r);
  });
  return {mostrar};
})();
