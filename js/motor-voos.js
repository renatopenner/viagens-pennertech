/**
 * PennerTech Motor de Busca de Passagens (Frontend)
 * Conecta o painel #painelVoos ao Cloudflare Worker (https://api.pennertech.com.br/voos/buscar)
 * com alternância em 1 clique para o Modelo Clássico (v21) e fallback automático.
 */
(function () {
  var API_BASE = 'https://api.pennertech.com.br';
  var STORAGE_KEY = 'pennertech_modo_motor_voos'; // 'motor' | 'classico'

  function getModoAtual() {
    try {
      return localStorage.getItem(STORAGE_KEY) || 'motor';
    } catch (e) {
      return 'motor';
    }
  }

  function setModoAtual(modo) {
    try {
      localStorage.setItem(STORAGE_KEY, modo);
    } catch (e) {}
    atualizarToggleUI();
  }

  function formatarBRL(valor) {
    try {
      return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
    } catch (e) {
      return 'R$ ' + valor;
    }
  }

  function formatarDuracao(min) {
    if (!min || min <= 0) return '';
    var h = Math.floor(min / 60);
    var m = min % 60;
    return h + 'h' + (m < 10 ? '0' : '') + m;
  }

  function formatarDataBR(iso) {
    if (!iso || iso.length < 10) return '';
    return iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4);
  }

  function injetarEstilos() {
    if (document.getElementById('pennertech-motor-voos-css')) return;
    var st = document.createElement('style');
    st.id = 'pennertech-motor-voos-css';
    st.textContent = [
      '.ptv-toggle-bar{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin:0 0 14px;padding:10px 14px;background:rgba(2,132,199,0.06);border:1px solid rgba(2,132,199,0.2);border-radius:12px}',
      '.ptv-toggle-info{font-size:13px;color:var(--texto,#1e293b);font-weight:600}',
      '.ptv-toggle-btns{display:flex;gap:6px}',
      '.ptv-tbtn{border:1px solid rgba(2,132,199,0.35);background:#fff;color:#0369a1;padding:6px 12px;border-radius:999px;font-size:12px;font-weight:700;cursor:pointer;transition:.15s}',
      '.ptv-tbtn.ativo{background:#0284c7;color:#fff;border-color:#0284c7}',
      '.ptv-res-wrap{margin-top:16px}',
      '.ptv-loading{padding:24px;text-align:center;color:var(--texto-sub,#475569);font-size:14px;background:var(--card,#fff);border:1px dashed rgba(2,132,199,0.35);border-radius:16px}',
      '.ptv-res-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:12px}',
      '.ptv-res-head h4{margin:0;font-size:17px;color:var(--texto,#0f172a)}',
      '.ptv-badge-fonte{font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;background:rgba(16,185,129,0.12);color:#047857}',
      '.ptv-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px}',
      '.ptv-card{background:var(--card,#fff);border:1px solid var(--card-borda,#e2e8f0);border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:10px;box-shadow:0 6px 18px rgba(15,23,42,0.05)}',
      '.ptv-card-top{display:flex;align-items:center;justify-content:space-between;gap:10px}',
      '.ptv-cia{display:flex;align-items:center;gap:8px;font-weight:700;font-size:14px;color:var(--texto,#0f172a)}',
      '.ptv-cia img{height:22px;max-width:72px;object-fit:contain}',
      '.ptv-preco{font-size:20px;font-weight:800;color:#0284c7;white-space:nowrap}',
      '.ptv-meta{font-size:12px;color:var(--texto-sub,#475569);display:flex;flex-wrap:wrap;gap:8px}',
      '.ptv-pill{background:rgba(15,23,42,0.06);padding:3px 8px;border-radius:999px;font-weight:600}',
      '.ptv-pill-exata{background:rgba(16,185,129,0.12);color:#047857}',
      '.ptv-cta{display:block;text-align:center;background:linear-gradient(135deg,#0284c7,#0369a1);color:#fff!important;text-decoration:none;padding:10px 14px;border-radius:10px;font-weight:700;font-size:13px}',
      '.ptv-cta:hover{filter:brightness(1.06)}',
      '.ptv-outros{display:flex;flex-wrap:wrap;gap:8px;font-size:11px;color:var(--texto-sub,#64748b)}',
      '.ptv-outros a{color:#0369a1;text-decoration:underline;font-weight:600}',
      '.ptv-aviso{padding:14px 16px;border-radius:14px;background:rgba(245,158,11,0.1);border:1px solid rgba(245,158,11,0.3);color:#92400e;font-size:13px;line-height:1.45}',
    ].join('\n');
    document.head.appendChild(st);
  }

  function garantirContainer() {
    var box = document.getElementById('boxOpcoesVoos');
    if (!box) return null;

    if (!document.getElementById('ptvToggleBar')) {
      var bar = document.createElement('div');
      bar.id = 'ptvToggleBar';
      bar.className = 'ptv-toggle-bar';
      bar.innerHTML =
        '<div class="ptv-toggle-info">⚡ Modo de Busca de Passagens:</div>' +
        '<div class="ptv-toggle-btns">' +
        '  <button type="button" id="ptvBtnMotor" class="ptv-tbtn">🔍 Motor na Página (Menor Preço)</button>' +
        '  <button type="button" id="ptvBtnClassico" class="ptv-tbtn">🔗 Modelo Antigo (Abrir Direto)</button>' +
        '</div>';
      box.insertBefore(bar, box.firstChild);

      document.getElementById('ptvBtnMotor').addEventListener('click', function () {
        setModoAtual('motor');
      });
      document.getElementById('ptvBtnClassico').addEventListener('click', function () {
        setModoAtual('classico');
        var res = document.getElementById('ptvResultadosVoos');
        if (res) res.innerHTML = '';
      });
      atualizarToggleUI();
    }

    var resBox = document.getElementById('ptvResultadosVoos');
    if (!resBox) {
      resBox = document.createElement('div');
      resBox.id = 'ptvResultadosVoos';
      resBox.className = 'ptv-res-wrap';
      box.appendChild(resBox);
    }
    return resBox;
  }

  function atualizarToggleUI() {
    var m = getModoAtual();
    var bM = document.getElementById('ptvBtnMotor');
    var bC = document.getElementById('ptvBtnClassico');
    if (bM) bM.classList.toggle('ativo', m === 'motor');
    if (bC) bC.classList.toggle('ativo', m === 'classico');
  }

  function renderOfertas(resBox, dados, fallbackLinks) {
    if (!dados || !dados.ok || !Array.isArray(dados.ofertas) || !dados.ofertas.length) {
      resBox.innerHTML =
        '<div class="ptv-aviso">' +
        '<strong>Nenhuma tarifa em cache para essa combinação exata no momento.</strong><br>' +
        'Use os 3 comparadores oficiais acima (Trip.com, Booking Voos ou Aviasales) — os links já foram preenchidos com a sua rota e datas.' +
        '</div>';
      return;
    }

    var fontesAtivas = [];
    if (dados.fontes && dados.fontes.google_flights && dados.fontes.google_flights.n > 0) fontesAtivas.push('Google Flights');
    if (dados.fontes && dados.fontes.travelpayouts && dados.fontes.travelpayouts.n > 0) fontesAtivas.push('Aviasales/Travelpayouts');

    var html = '<div class="ptv-res-head">';
    html += '<h4>✈️ ' + dados.ofertas.length + ' ofertas encontradas (' + dados.consulta.orig + ' → ' + dados.consulta.dest + ') a partir de ' + formatarBRL(dados.menor_preco) + '</h4>';
    html += '<span class="ptv-badge-fonte">Fontes: ' + (fontesAtivas.join(' + ') || 'Parceiros Oficiais') + (dados.cache ? ' · cache' : '') + '</span>';
    html += '</div><div class="ptv-grid">';

    dados.ofertas.forEach(function (o) {
      var escTexto = o.escalas === 0 ? 'Voo direto' : (o.escalas === 1 ? '1 escala' : (o.escalas ? o.escalas + ' escalas' : 'Consultar escalas'));
      var dur = formatarDuracao(o.duracao_min);
      var datasTxt = formatarDataBR(o.data_ida) + (o.data_volta ? ' → ' + formatarDataBR(o.data_volta) : ' (só ida)');
      var principal = (o.links && o.links[0]) || { rotulo: 'Trip.com', url: fallbackLinks.urlTrip };
      var outros = (o.links || []).slice(1);

      html += '<div class="ptv-card">';
      html += '  <div class="ptv-card-top">';
      html += '    <div class="ptv-cia">' + (o.logo ? '<img src="' + o.logo + '" alt="' + o.companhia + '" loading="lazy">' : '✈️') + '<span>' + o.companhia + (o.voo ? ' <small style="font-weight:500;color:#64748b">(' + o.voo + ')</small>' : '') + '</span></div>';
      html += '    <div class="ptv-preco">' + formatarBRL(o.preco) + '</div>';
      html += '  </div>';
      html += '  <div class="ptv-meta">';
      html += '    <span class="ptv-pill ' + (o.data_exata ? 'ptv-pill-exata' : '') + '">📅 ' + datasTxt + '</span>';
      html += '    <span class="ptv-pill">🛫 ' + (o.orig_aeroporto || o.orig) + ' → ' + (o.dest_aeroporto || o.dest) + '</span>';
      html += '    <span class="ptv-pill">' + escTexto + (dur ? ' · ' + dur : '') + '</span>';
      html += '  </div>';
      html += '  <a class="ptv-cta" href="' + principal.url + '" target="_blank" rel="noopener sponsored">Comprar pelo menor preço no ' + principal.rotulo + ' →</a>';
      if (outros.length) {
        html += '  <div class="ptv-outros">Comparar também em: ' + outros.map(function (l) {
          return '<a href="' + l.url + '" target="_blank" rel="noopener sponsored">' + l.rotulo + '</a>';
        }).join(' · ') + '</div>';
      }
      html += '</div>';
    });

    html += '</div>';
    resBox.innerHTML = html;
  }

  function inicializar() {
    injetarEstilos();
    garantirContainer();

    // Envolve executarBuscaVoosMundial preservando o modelo clássico intacto
    var originalExecutar = window.executarBuscaVoosMundial;
    if (typeof originalExecutar !== 'function') return;

    window.executarBuscaVoosMundial = function (origem, destino, dtIda, dtVolta) {
      var resBox = garantirContainer();

      // Se o usuário escolheu o Modelo Antigo (1 clique), executa o fluxo original v21
      if (getModoAtual() === 'classico' || typeof window.construirLinksVoos !== 'function') {
        return originalExecutar(origem, destino, dtIda, dtVolta);
      }

      // Atualiza os 3 links diretos no box (sempre prontos)
      var links = window.construirLinksVoos(origem, destino, dtIda, dtVolta);
      var lTrip = document.getElementById('linkVooTrip');
      if (lTrip) lTrip.href = links.urlTrip;
      var lBook = document.getElementById('linkVooBooking');
      if (lBook) lBook.href = links.urlBookingFlights;
      var lAvia = document.getElementById('linkVooAviasales');
      if (lAvia) lAvia.href = links.urlAviasales;

      // Renderiza o Hub 360° da página
      if (typeof window.executarFiltroPorDestino === 'function') {
        window.executarFiltroPorDestino(destino, dtIda, dtVolta, origem);
      }

      if (!links.origIATA || !links.destIATA || links.origIATA === links.destIATA) {
        // Destino sem IATA conhecido -> cai para o comportamento clássico
        window.open(links.urlTrip, '_blank');
        return;
      }

      resBox.innerHTML = '<div class="ptv-loading">🔎 Buscando os voos mais baratos de <strong>' + links.origIATA + '</strong> para <strong>' + links.destIATA + '</strong> nos parceiros oficiais...</div>';

      var qs = 'orig=' + encodeURIComponent(links.origIATA) + '&dest=' + encodeURIComponent(links.destIATA);
      if (dtIda) qs += '&ida=' + encodeURIComponent(dtIda);
      if (dtVolta) qs += '&volta=' + encodeURIComponent(dtVolta);

      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 9000) : null;

      fetch(API_BASE + '/voos/buscar?' + qs, ctrl ? { signal: ctrl.signal } : {})
        .then(function (r) {
          if (timer) clearTimeout(timer);
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        })
        .then(function (dados) {
          renderOfertas(resBox, dados, links);
        })
        .catch(function () {
          if (timer) clearTimeout(timer);
          resBox.innerHTML =
            '<div class="ptv-aviso">' +
            '<strong>Motor de busca ao vivo ainda em ativação (ou indisponível agora).</strong><br>' +
            'Os 3 comparadores acima (<strong>Trip.com</strong>, <strong>Booking Voos</strong> e <strong>Aviasales</strong>) já estão atualizados com a sua rota <strong>' + links.origIATA + ' → ' + links.destIATA + '</strong>. ' +
            '<a href="' + links.urlTrip + '" target="_blank" rel="noopener sponsored" style="color:#0369a1;font-weight:700">Abrir voos na Trip.com agora →</a>' +
            '</div>';
        });
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inicializar);
  } else {
    inicializar();
  }
})();
