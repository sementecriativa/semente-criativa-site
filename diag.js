/* Diagnóstico de desempenho (só roda com ?diag=1). Mede quantos quadros por segundo o navegador desenha
   na área dos relatos, ligando e desligando partes do site, e mostra o resultado na tela. Não muda nada para quem visita. */
(function () {
  const P = document.createElement('div');
  P.style.cssText = 'position:fixed;left:10px;top:10px;z-index:2147483647;background:#fff;color:#111;font:16px/1.35 monospace;padding:12px 16px;border:3px solid #E5541B;border-radius:10px;max-width:760px;white-space:pre-wrap;box-shadow:0 4px 20px #0006';
  P.textContent = 'Diagnóstico: aguardando o site carregar...';
  const log = s => { P.textContent += '\n' + s; };
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const mede = ms => new Promise(r => {
    const t = []; let last = performance.now(), fim = last + ms;
    const f = now => { t.push(now - last); last = now; if (now < fim) requestAnimationFrame(f); else {
      t.shift(); t.sort((a, b) => a - b);
      const media = t.reduce((a, b) => a + b, 0) / t.length;
      r({ fps: Math.round(1000 / media), p95: Math.round(t[Math.floor(t.length * .95)]), max: Math.round(t[t.length - 1]) });
    } };
    requestAnimationFrame(f);
  });
  const css = (id, txt) => { let s = document.getElementById(id); if (!s) { s = document.createElement('style'); s.id = id; document.head.appendChild(s); } s.textContent = txt; };
  const tira = id => { const s = document.getElementById(id); if (s) s.remove(); };
  const anims = on => document.getAnimations().forEach(a => { try { if (a.effect.getTiming().iterations === Infinity) on ? a.play() : a.pause(); } catch (e) {} });
  const testa = async (nome) => { await espera(800); const r = await mede(3000); log(nome.padEnd(42, '.') + ' ' + String(r.fps).padStart(3) + ' qps  (p95 ' + r.p95 + ' ms, pior ' + r.max + ' ms)'); return r; };

  async function roda() {
    document.body.appendChild(P);
    P.textContent = 'Diagnóstico Semente Criativa — ' + (navigator.userAgent.match(/(Firefox|Chrome)\/[\d.]+/) || [''])[0] + '  tela ' + innerWidth + 'x' + innerHeight + ' dpr ' + devicePixelRatio;
    const rel = document.getElementById('relatos');
    if (rel) rel.scrollIntoView({ block: 'center' });
    await espera(2500);
    log('(quanto mais perto de 60 qps, mais liso)');
    await testa('1. Normal');
    css('dg1', '*,*::before,*::after{filter:none!important}');
    await testa('2. Sem filtros (feltro/sombras)');
    tira('dg1');
    anims(false);
    await testa('3. Sem flutuação (animações paradas)');
    anims(true);
    css('dg2', 'body>*:not(#relatos):not(.rel2):not(header){visibility:hidden!important}');
    await testa('4. Só a seção dos relatos');
    tira('dg2');
    css('dg3', '.rel2 .rq,.rel2 .rq *{filter:none!important;box-shadow:none!important}');
    await testa('5. Cards dos relatos sem sombra/filtro');
    tira('dg3');
    css('dg4', '[data-ffl]{will-change:auto!important}');
    await testa('6. Sem as camadas extras do Firefox');
    tira('dg4');
    css('dg5', '.rel2 .rtrk{will-change:transform}');
    await testa('7. Faixa como camada própria');
    tira('dg5');
    log('\nPronto. Pode me avisar no chat.');
  }
  if (document.readyState === 'complete') setTimeout(roda, 3000); else addEventListener('load', () => setTimeout(roda, 3000));
})();
