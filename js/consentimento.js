/* Consentimento de cookies + carregamento do GA4 — PennerTech Viagens
   Regra: nada de Google Analytics antes do "Aceitar".
   O GA4 é carregado por window.__ga4Carrega(), definido aqui se ainda não existir. */
(function () {
  'use strict';
  var ID = 'G-T3M72SC18N';

  if (!window.__ga4Carrega) {
    var carregado = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.__ga4Carrega = function () {
      if (carregado) return;
      carregado = true;
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
      document.head.appendChild(s);
      window.gtag('js', new Date());
      window.gtag('consent', 'update', { analytics_storage: 'granted' });
      window.gtag('config', ID, { anonymize_ip: true });
    };
  }

  var estado = null;
  try { estado = localStorage.getItem('consent'); } catch (e) {}
  if (estado === 'ok') { window.__ga4Carrega(); return; }
  if (estado === 'no') { return; }

  function montar() {
    if (document.getElementById('ptvConsent')) return;
    var box = document.createElement('div');
    box.id = 'ptvConsent';
    box.style.cssText = 'position:fixed;left:14px;right:14px;bottom:14px;z-index:9999;max-width:430px;' +
      'background:var(--card,#fff);color:var(--texto-corpo,#475569);border:1px solid var(--card-borda,#e5ebf2);' +
      'border-radius:14px;box-shadow:0 12px 32px rgba(15,23,42,.16);padding:14px 16px;font-size:.82rem;line-height:1.5;' +
      'font-family:inherit';
    box.innerHTML =
      '<p style="margin:0 0 10px">Usamos cookies do Google Analytics para medir audiência (sem dado pessoal). ' +
      'Você aceita? <a href="/privacidade.html" style="color:var(--acento,#0284c7)">Detalhes</a></p>' +
      '<div style="display:flex;gap:8px">' +
      '<button id="ptvConsentOk" type="button" style="flex:1;cursor:pointer;border:0;border-radius:9px;padding:9px 12px;' +
      'font-weight:700;font-size:.82rem;background:var(--btn,#0369a1);color:var(--btn-texto,#fff)">Aceitar</button>' +
      '<button id="ptvConsentNo" type="button" style="flex:1;cursor:pointer;border:1px solid var(--card-borda,#e5ebf2);' +
      'border-radius:9px;padding:9px 12px;font-weight:700;font-size:.82rem;background:transparent;color:var(--texto-sub,#5b7286)">Recusar</button>' +
      '</div>';
    document.body.appendChild(box);
    document.getElementById('ptvConsentOk').addEventListener('click', function () {
      try { localStorage.setItem('consent', 'ok'); } catch (e) {}
      window.__ga4Carrega();
      box.remove();
    });
    document.getElementById('ptvConsentNo').addEventListener('click', function () {
      try { localStorage.setItem('consent', 'no'); } catch (e) {}
      box.remove();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar);
  else montar();
})();
