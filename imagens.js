/* Imagens do site vindas do Google Drive (fichas no Supabase, tabela "imagens").
   Cada ficha liga o nome da cópia de reserva do site (arquivo_site) ao código do arquivo no Drive (drive_id).
   O site continua escrevendo "assets/nome.webp"; este script troca pelo endereço do Drive
   quando existe ficha conferida. Se o Drive falhar, a imagem volta para a cópia do site. */
(function () {
  var API = 'https://lqmrofasqklhssndxqep.supabase.co/rest/v1/imagens?select=drive_id,arquivo_site,tipo&arquivo_site=not.is.null';
  var CHAVE = 'sb_publishable_en1N_9y9iydcVaFux9LxkA_dl4KlqUw'; // chave pública (só leitura)
  var CACHE = 'sc-imagens-v1';
  var LARG = { capa: 900, capa_celular: 800, produto: 1200, relato_foto: 400, relato_print: 1200, hero: 1600 };
  var mapa = null, ruins = {};

  function endereco(r, wq) {
    var w = wq || LARG[r.tipo];
    return 'https://lh3.googleusercontent.com/d/' + r.drive_id + (w ? '=w' + w : '');
  }
  function nome(v) {
    var m = /(?:^|\/)assets\/([^?#\/\s]+)$/.exec(v || '');
    return m && m[1];
  }
  function volta(el) {
    var pic = el.parentNode && el.parentNode.tagName === 'PICTURE' ? el.parentNode : null;
    var lista = pic ? pic.querySelectorAll('source,img') : [el];
    for (var i = 0; i < lista.length; i++) {
      var e = lista[i], loc = e.getAttribute('data-local');
      if (loc) { ruins[nome(loc)] = 1; e.setAttribute(e.tagName === 'SOURCE' ? 'srcset' : 'src', loc); e.removeAttribute('data-local'); }
    }
  }
  function troca(el) {
    if (!mapa || !el.getAttribute) return;
    var at = el.tagName === 'SOURCE' ? 'srcset' : 'src';
    var v = el.getAttribute(at), n = nome(v), r = n && mapa[n];
    if (!r || ruins[n]) return;
    el.setAttribute('data-local', v);
    el.referrerPolicy = 'no-referrer'; // o Drive recusa pedidos vindos de "localhost"
    if (el.tagName === 'IMG' && !el.__sc) { el.__sc = 1; el.addEventListener('error', function () { volta(el); }); }
    el.setAttribute(at, endereco(r, +el.getAttribute('data-w') || 0));
  }
  function varre(raiz) {
    if (!raiz.querySelectorAll) return;
    if (/^(IMG|SOURCE)$/.test(raiz.tagName)) troca(raiz);
    var l = raiz.querySelectorAll('img[src*="assets/"],source[srcset*="assets/"]');
    for (var i = 0; i < l.length; i++) troca(l[i]);
  }
  /* para pré-carregar: devolve o endereço do Drive (ou a cópia do site) de um arquivo */
  window.__scUrl = function (n, w) { var r = mapa && mapa[n]; return r && !ruins[n] ? endereco(r, w) : 'assets/' + n; };
  window.__scPre = function (n, w) { var i = new Image(); i.referrerPolicy = 'no-referrer'; i.src = window.__scUrl(n, w); return i; };
  function usa(lista) {
    mapa = {};
    for (var i = 0; i < lista.length; i++) mapa[lista[i].arquivo_site] = lista[i];
    varre(document.documentElement);
  }

  new MutationObserver(function (ms) {
    if (!mapa) return;
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      if (m.type === 'attributes') troca(m.target);
      else for (var j = 0; j < m.addedNodes.length; j++) varre(m.addedNodes[j]);
    }
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'srcset'] });

  try { var c = JSON.parse(localStorage.getItem(CACHE) || 'null'); if (c && c.length) usa(c); } catch (e) {}

  var ctl = window.AbortController ? new AbortController() : null;
  var t = setTimeout(function () { ctl && ctl.abort(); }, 8000); // sem resposta em 8 s: fica com as cópias do site
  fetch(API, { headers: { apikey: CHAVE }, signal: ctl && ctl.signal })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (l) {
      clearTimeout(t);
      if (!l) return;
      try { localStorage.setItem(CACHE, JSON.stringify(l)); } catch (e) {}
      usa(l);
    })
    .catch(function () {});
})();
