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

  const KR = {};
  const regra = n => { if (n in KR) return KR[n]; KR[n] = null; for (const s of document.styleSheets) { let rs; try { rs = s.cssRules } catch (e) { continue } for (const r of rs) { if (r.type === 7 && r.name === n) KR[n] = r; else if (r.cssRules) for (const q of r.cssRules) if (q.type === 7 && q.name === n) KR[n] = q } } return KR[n] };
  const ehVar = a => { if (a.__ff) return true; if (!a.animationName) return false; const R = regra(a.animationName); if (!R) return false; for (const k of R.cssRules) for (let i = 0; i < k.style.length; i++) if (k.style[i].startsWith('--')) return true; return false };
  const inf = a => { try { return a.effect.getTiming().iterations === Infinity } catch (e) { return false } };
  const naTela = a => { const e = a.effect && a.effect.target; if (!e || !e.getBoundingClientRect) return true; const r = e.getBoundingClientRect(); return r.bottom > -50 && r.top < innerHeight + 50 };
  let parados = [];
  const para = f => { document.getAnimations().forEach(a => { if (inf(a) && a.playState === 'running' && f(a)) { a.pause(); parados.push(a) } }) };
  const volta = () => { parados.forEach(a => { try { a.play() } catch (e) {} }); parados = [] };
  const vaiRel = () => { const r = document.querySelector('.rel2') || document.getElementById('relatos'); if (r) scrollTo(0, r.getBoundingClientRect().top + scrollY - 80) };
  const conta = () => { const A = document.getAnimations().filter(inf); return A.length + ' infinitas (' + A.filter(ehVar).length + ' de --x/--y/--r, ' + A.filter(a => !naTela(a)).length + ' fora da tela)' };

  const alvo = a => a.effect && a.effect.target;
  const doCard = a => { const e = alvo(a); return !!(e && e.closest && e.closest('.rel2 .rq')) };
  const giro = a => { try { return a.effect.getKeyframes().some(k => 'rotate' in k || 'scale' in k) } catch (e) { return false } };
  const estrela = a => { const e = alvo(a); return !!(e && e.classList && e.classList.contains('spk')) };
  async function roda() {
    document.body.appendChild(P);
    P.textContent = 'Diagnóstico 5 — ' + (navigator.userAgent.match(/(Firefox|Chrome)\/[\d.]+/) || [''])[0] + '  tela ' + innerWidth + 'x' + innerHeight;
    vaiRel(); await espera(2500); vaiRel(); await espera(1500); vaiRel();
    log('Aquecendo 6 s...'); await espera(6000); vaiRel();
    await testa('1. Normal');
    window.__relHold = () => true; vaiRel(); await testa('2. Faixa parada'); window.__relHold = null;
    css('d5a', '.rel2 .rv{-webkit-mask-image:none!important;mask-image:none!important}'); vaiRel(); await testa('3. Faixa sem o esmaecido nas pontas'); tira('d5a');
    css('d5b', '.rel2 .rtw,.rel2 .rel-div{visibility:hidden!important}'); vaiRel(); await testa('4. Sem a capa de feltro do buraco'); tira('d5b');
    para(doCard); vaiRel(); await testa('5. Cards sem flutuar'); volta();
    css('d5a', '.rel2 .rv{-webkit-mask-image:none!important;mask-image:none!important}'); para(doCard); vaiRel(); await testa('6. Sem esmaecido + cards parados'); volta(); tira('d5a');
    vaiRel(); await testa('7. Normal de novo');
    log('\nPronto. Pode me avisar no chat.');
  }
  if (document.readyState === 'complete') setTimeout(roda, 3000); else addEventListener('load', () => setTimeout(roda, 3000));
})();
