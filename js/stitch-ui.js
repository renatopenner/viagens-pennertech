/* stitch-ui.js — aplica o comportamento do design Stitch nas páginas existentes.
   Não altera conteúdo: só marca o body, mede o header e alterna o estado "rolou". */
(function () {
  var hero = document.querySelector('.luxe-hero');
  var header = document.querySelector('header');
  if (!hero || !header) return;

  document.body.classList.add('tem-hero');

  function medir() {
    // soma a altura real do header (logo + pills injetadas pelo busca-viva.js)
    var h = header.getBoundingClientRect().height;
    if (h > 40) document.body.style.setProperty('--hhead', Math.round(h) + 'px');
  }

  var rolou = false;
  function aoRolar() {
    var y = window.scrollY || document.documentElement.scrollTop;
    var novo = y > 56;
    if (novo !== rolou) {
      rolou = novo;
      document.body.classList.toggle('rolou', rolou);
    }
  }

  function estatisticas() {
    if (document.querySelector('.luxe-stats')) return;
    var cards = document.querySelectorAll('.hotel-card');
    if (cards.length < 3) return;
    var notas = [];
    document.querySelectorAll('.card-badge-pill').forEach(function (b) {
      var m = b.textContent.match(/[0-9][.,][0-9]/);
      if (m && b.textContent.indexOf('★') > -1) notas.push(parseFloat(m[0].replace(',', '.')));
    });

    var box = document.createElement('div');
    box.className = 'luxe-stats';

    var a = document.createElement('div');
    a.className = 'luxe-stat';
    a.innerHTML = '<b>' + cards.length + '</b><span>opções selecionadas nesta página</span>';
    box.appendChild(a);

    if (notas.length >= 2) {
      var media = notas.reduce(function (x, y) { return x + y; }, 0) / notas.length;
      var b2 = document.createElement('div');
      b2.className = 'luxe-stat';
      b2.innerHTML = '<b>' + media.toFixed(1).replace('.', ',') + '</b><span>nota média dos selos de avaliação</span>';
      box.appendChild(b2);
    }

    var alvo = hero.querySelector('.luxe-sub') || hero.querySelector('.luxe-title');
    if (alvo) alvo.insertAdjacentElement('afterend', box);
  }

  function iniciar() {
    medir();
    estatisticas();
    aoRolar();
    window.addEventListener('scroll', aoRolar, { passive: true });
    window.addEventListener('resize', medir);
    // a barra de busca e as pills entram depois: remede quando isso acontece
    var alvo = document.getElementById('bv-busca') || document.body;
    if (window.ResizeObserver) {
      new ResizeObserver(medir).observe(header);
    }
    setTimeout(medir, 300);
    setTimeout(medir, 1200);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }

  window.copiarCupomRentcars = function (btn) {
    var codigo = 'PENNERVIAGENS';
    var ok = function () {
      if (!btn) return;
      var orig = btn.innerHTML;
      btn.classList.add('copiado');
      btn.innerHTML = '✓ Copiado!';
      setTimeout(function () {
        btn.classList.remove('copiado');
        btn.innerHTML = orig;
      }, 2200);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(codigo).then(ok).catch(function () {
        var ta = document.createElement('textarea');
        ta.value = codigo;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(ta);
        ok();
      });
    } else {
      var ta = document.createElement('textarea');
      ta.value = codigo;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      ok();
    }
  };
})();
