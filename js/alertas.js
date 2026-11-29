/* PennerTech Viagens — formulário de alerta de preço
   Posta em https://alertas.pennertech.com.br/alertas (Cloudflare Worker + KV).
   Fluxo com duplo opt-in: o e-mail só começa a ser enviado depois da confirmação. */
(function () {
  'use strict';
  var API = 'https://alertas.pennertech.com.br';

  var CSS = '' +
    '.ptv-alerta{margin:22px 0 6px;background:var(--card,#fff);border:1px solid var(--card-borda,#e5ebf2);' +
    'border-radius:16px;padding:18px 20px;box-shadow:var(--sombra,0 1px 2px rgba(15,23,42,.04))}' +
    '.ptv-alerta-txt b{display:block;color:var(--texto,#0f172a);font-size:1rem;margin-bottom:3px}' +
    '.ptv-alerta-txt span{color:var(--texto-sub,#5b7286);font-size:.8rem;line-height:1.5}' +
    '.ptv-alerta-campos{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}' +
    '.ptv-alerta-campos input{flex:1;min-width:170px;padding:11px 13px;border-radius:10px;' +
    'border:1px solid var(--ghost-borda,#cbd5e1);background:var(--bg,#fff);color:var(--texto,#0f172a);font-size:.88rem}' +
    '.ptv-alerta-campos input:focus{outline:2px solid var(--acento,#0284c7);outline-offset:1px}' +
    '.ptv-alerta-campos button{padding:11px 18px;border:0;border-radius:10px;cursor:pointer;font-weight:700;' +
    'font-size:.88rem;background:var(--btn,#0369a1);color:var(--btn-texto,#fff);white-space:nowrap}' +
    '.ptv-alerta-campos button[disabled]{opacity:.6;cursor:progress}' +
    '.ptv-alerta-msg{font-size:.8rem;line-height:1.5;margin-top:10px;display:none}' +
    '.ptv-alerta-msg.ok{display:block;color:var(--verde,#15803d)}' +
    '.ptv-alerta-msg.erro{display:block;color:#b91c1c}' +
    '.ptv-alerta-fina{font-size:.72rem;color:var(--texto-sub,#5b7286);margin-top:8px;line-height:1.5}';

  function estilo() {
    if (document.getElementById('ptv-alerta-css')) return;
    var st = document.createElement('style');
    st.id = 'ptv-alerta-css';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function montar(form) {
    if (form.dataset.pronto === '1') return;
    form.dataset.pronto = '1';
    var msg = form.querySelector('.ptv-alerta-msg');
    var botao = form.querySelector('button');
    var email = form.querySelector('input[name="email"]');
    var alvo = form.querySelector('input[name="alvo"]');
    if (alvo) {
      alvo.addEventListener('input', function () {
        alvo.value = alvo.value.replace(/[^\d]/g, '');
      });
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      // a data gravada na pagina envelhece: se ja passou (ou esta a menos de 3 dias),
      // usa uma data valida em vez de o Worker recusar o cadastro
      var hoje = new Date();
      hoje.setHours(0, 0, 0, 0);
      var minimo = new Date(hoje.getTime() + 4 * 86400000);
      var ida = form.dataset.ida || '';
      var dtIda = /^\d{4}-\d{2}-\d{2}$/.test(ida) ? new Date(ida + 'T00:00:00') : null;
      if (!dtIda || isNaN(dtIda) || dtIda < minimo) {
        ida = new Date(hoje.getTime() + 30 * 86400000).toISOString().slice(0, 10);
      }
      var volta = form.dataset.volta || '';
      if (volta && !(volta > ida)) volta = '';

      var dados = {
        email: (email.value || '').trim(),
        origem: form.dataset.orig,
        destino: form.dataset.dest,
        ida: ida,
        volta: volta,
        destino_nome: form.dataset.nome || ''
      };
      if (alvo && alvo.value) dados.alvo = Number(alvo.value);

      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(dados.email)) {
        msg.className = 'ptv-alerta-msg erro';
        msg.textContent = 'Confira o e-mail digitado.';
        return;
      }

      botao.disabled = true;
      var textoOriginal = botao.textContent;
      botao.textContent = 'Enviando...';
      msg.className = 'ptv-alerta-msg';
      msg.textContent = '';

      fetch(API + '/alertas', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(dados)
      })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (res.ok && res.j.ok) {
            msg.className = 'ptv-alerta-msg ok';
            msg.textContent = res.j.mensagem || 'Confira seu e-mail para ativar o alerta.';
            form.reset();
            try { if (window.gtag) window.gtag('event', 'alerta_criado', { rota: dados.origem + '-' + dados.destino }); } catch (e) {}
          } else {
            msg.className = 'ptv-alerta-msg erro';
            msg.textContent = (res.j && res.j.erro) || 'Não foi possível criar o alerta agora.';
          }
        })
        .catch(function () {
          msg.className = 'ptv-alerta-msg erro';
          msg.textContent = 'Falha de conexão. Tente novamente em instantes.';
        })
        .then(function () {
          botao.disabled = false;
          botao.textContent = textoOriginal;
        });
    });
  }

  function iniciar() {
    estilo();
    var forms = document.querySelectorAll('form.ptv-alerta');
    for (var i = 0; i < forms.length; i++) montar(forms[i]);
  }

  window.PTVAlerta = { iniciar: iniciar, montar: montar };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
