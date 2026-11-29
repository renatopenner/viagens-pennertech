/* ============================================================
   PennerTech Viagens — motor de busca (modelo v23, "consultor")
   ------------------------------------------------------------
   O que mudou em relação ao v22:
   - Não exibe preço de fonte diferente do botão que ele abre.
     Toda tarifa mostrada tem o link da MESMA oferta (Aviasales).
   - Sem chamada de API no navegador: lê dados/precos.json (coletado
     pelo sistema próprio) e monta os links comissionados na hora.
   - Hotéis, ingressos, eSIM e seguro passam a ser o segundo bloco,
     porque é onde está a maior comissão.
   - Evento GA4 "clique_afiliado" em todo botão, para medir receita.
   - Modo "clássico" continua disponível no toggle (rollback na mão).
   ============================================================ */
(function () {
  'use strict';

  var STORAGE_KEY = 'pennertech_modo_motor_voos'; // 'guiado' | 'classico'
  var AFF = {
    awin: '3169987',
    tripMid: '119147',
    esimMid: '131908',
    seguroMid: '120992',
    marker: '812990',
    pAviasales: '4114',
    pBooking: '4115',
    viatorMid: '10476'
  };

  var PRECOS = null;          // { rotas: { "BEL-FCO": {...} } }
  var PUBLICADAS = null;      // { rotas: [ {o,d,arquivo,menor,...} ] }
  var carregando = false;

  // ---------- utilidades ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function brl(v) {
    if (!v && v !== 0) return '—';
    return 'R$ ' + Number(v).toLocaleString('pt-BR');
  }
  function dataBR(iso) {
    if (!iso || iso.length < 10) return '';
    return iso.slice(8, 10) + '/' + iso.slice(5, 7);
  }
  function ymd(d) {
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function maisDias(n) {
    var d = new Date();
    d.setDate(d.getDate() + n);
    return d;
  }

  // ---------- links de afiliado (espelho de ferramentas/afiliados.py) ----------
  function enc(u) { return encodeURIComponent(u); }

  function linkTrip(o, d, ida, volta) {
    var alvo = 'https://br.trip.com/flights/showfarefirst?dcity=' + o.toLowerCase() +
      '&acity=' + d.toLowerCase() + '&ddate=' + ida +
      (volta ? '&rdate=' + volta + '&triptype=rt' : '&triptype=ow') + '&class=y&quantity=1';
    return 'https://www.awin1.com/cread.php?awinmid=' + AFF.tripMid + '&awinaffid=' + AFF.awin + '&ued=' + enc(alvo);
  }
  function linkAviasalesRota(o, d, ida, volta) {
    var di = ida.slice(8, 10) + ida.slice(5, 7);
    var alvo = volta
      ? 'https://br.aviasales.com/search/' + o + di + d + volta.slice(8, 10) + volta.slice(5, 7) + '1'
      : 'https://br.aviasales.com/search/' + o + di + d + '1';
    return 'https://tp.media/r?marker=' + AFF.marker + '&p=' + AFF.pAviasales + '&u=' + enc(alvo);
  }
  function linkTarifa(linkAviasales) {
    return 'https://tp.media/r?marker=' + AFF.marker + '&p=' + AFF.pAviasales + '&u=' + enc(linkAviasales);
  }
  function linkHotel(nome, checkin, checkout) {
    var alvo = 'https://www.booking.com/searchresults.pt-br.html?ss=' + enc(nome) +
      (checkin ? '&checkin=' + checkin : '') + (checkout ? '&checkout=' + checkout : '') +
      '&group_adults=2&no_rooms=1&group_children=0&label=pennertech-voos';
    return 'https://tp.media/r?marker=' + AFF.marker + '&p=' + AFF.pBooking + '&u=' + enc(alvo);
  }
  function linkAtracoes(nome) {
    return 'https://tp.media/r?marker=' + AFF.marker + '&p=' + AFF.pViator +
      '&ued=' + enc('https://www.viator.com/pt-BR/searchResults/all?text=' + nome);
  }
  function linkEsim() {
    return 'https://www.awin1.com/cread.php?awinmid=' + AFF.esimMid + '&awinaffid=' + AFF.awin +
      '&ued=' + enc('https://esimprime.com/europe');
  }
  function linkSeguro() {
    return 'https://www.awin1.com/cread.php?awinmid=' + AFF.seguroMid + '&awinaffid=' + AFF.awin +
      '&ued=' + enc('https://www.melhorseguro.com.br/');
  }

  // ---------- rastreamento ----------
  function trilha(parceiro, rota, extra) {
    try {
      var dados = { parceiro: parceiro, rota: rota || '', origem_pagina: 'painel_voos' };
      if (extra) for (var k in extra) dados[k] = extra[k];
      if (window.gtag) window.gtag('event', 'clique_afiliado', dados);
      else if (window.dataLayer) window.dataLayer.push({ event: 'clique_afiliado', dados: dados });
    } catch (e) { /* silencioso: nunca quebrar o clique */ }
  }

  // ---------- dados ----------
  function carregarDados(cb) {
    if (PRECOS || carregando) { cb && cb(); return; }
    carregando = true;
    var pend = 2;
    function fim() { pend--; if (pend <= 0) { carregando = false; cb && cb(); } }
    fetch('dados/precos.json?v=20261129_v23')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { PRECOS = j || { rotas: {} }; })
      .catch(function () { PRECOS = { rotas: {} }; })
      .then(fim);
    fetch('dados/rotas_publicadas.json?v=20261129_v23')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { PUBLICADAS = j || { rotas: [] }; })
      .catch(function () { PUBLICADAS = { rotas: [] }; })
      .then(fim);
  }

  function rotaDe(o, d, nome) {
    if (!PRECOS || !PRECOS.rotas) return null;
    var exata = PRECOS.rotas[o + '-' + d];
    if (exata) return exata;
    // o coletor guarda pelo aeroporto (BEL-GRU); a busca pode trazer a cidade (SAO)
    var alvo = String(nome || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    var achou = null;
    for (var k in PRECOS.rotas) {
      var r = PRECOS.rotas[k];
      if (!r || r.o !== o) continue;
      var rn = String(r.nome || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
      if (r.d === d || (alvo && rn === alvo)) {
        if (!achou || (r.ofertas || []).length > (achou.ofertas || []).length) achou = r;
      }
    }
    return achou;
  }
  function paginaDe(o, d) {
    if (!PUBLICADAS || !PUBLICADAS.rotas) return null;
    for (var i = 0; i < PUBLICADAS.rotas.length; i++) {
      var p = PUBLICADAS.rotas[i];
      if (p.o === o && p.d === d) return p;
    }
    return null;
  }

  // ---------- modo ----------
  function getModo() {
    try { return localStorage.getItem(STORAGE_KEY) === 'classico' ? 'classico' : 'guiado'; }
    catch (e) { return 'guiado'; }
  }
  function setModo(m) { try { localStorage.setItem(STORAGE_KEY, m); } catch (e) {} }

  // ---------- UI ----------
  function injetarEstilos() {
    if (document.getElementById('ptv-css-v23')) return;
    var st = document.createElement('style');
    st.id = 'ptv-css-v23';
    st.textContent = [
      '#ptvBoxV23{margin:18px 0 4px;font-family:inherit}',
      '.ptv-barra{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:14px}',
      '.ptv-barra span{font-size:.74rem;text-transform:uppercase;letter-spacing:.08em;color:var(--texto-sub,#5b7286);font-weight:700}',
      '.ptv-botao-modo{cursor:pointer;border:1px solid var(--card-borda,#e5ebf2);background:var(--card,#fff);color:var(--texto-sub,#5b7286);font-size:.78rem;font-weight:700;padding:7px 12px;border-radius:999px;transition:.15s}',
      '.ptv-botao-modo:hover{border-color:var(--acento,#0284c7);color:var(--acento,#0284c7)}',
      '.ptv-botao-modo.ativo{background:var(--chip-on-fundo,#e0f2fe);color:var(--chip-on-texto,#075985);border-color:var(--chip-on-borda,#7dd3fc)}',
      '.ptv-card{background:var(--card,#fff);border:1px solid var(--card-borda,#e5ebf2);border-radius:16px;padding:20px;box-shadow:var(--sombra,0 1px 2px rgba(15,23,42,.04))}',
      '.ptv-rota{font-size:1.16rem;font-weight:800;color:var(--texto,#0f172a);letter-spacing:-.02em}',
      '.ptv-datas{font-size:.86rem;color:var(--texto-sub,#5b7286);margin-top:2px}',
      '.ptv-obs{font-size:.74rem;color:var(--texto-sub,#5b7286);margin-top:10px}',
      '.ptv-mini{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:14px 0 4px}',
      '.ptv-mini b{font-size:1.9rem;font-weight:800;color:var(--verde,#15803d);letter-spacing:-.03em;line-height:1}',
      '.ptv-mini em{font-style:normal;font-size:.84rem;color:var(--texto-corpo,#475569)}',
      '.ptv-acoes{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}',
      '.ptv-a{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 18px;border-radius:11px;font-weight:700;font-size:.9rem;text-decoration:none;border:1px solid transparent}',
      '.ptv-a-prim{background:var(--btn,#0369a1);color:var(--btn-texto,#fff)}',
      '.ptv-a-prim:hover{background:var(--btn-hover,#075985)}',
      '.ptv-a-sec{border-color:var(--ghost-borda,#cbd5e1);color:var(--texto,#0f172a);background:transparent}',
      '.ptv-a-sec:hover{border-color:var(--acento,#0284c7);color:var(--acento,#0284c7)}',
      '.ptv-tab{width:100%;border-collapse:collapse;font-size:.86rem;margin-top:10px}',
      '.ptv-tab td{padding:7px 6px;border-top:1px solid var(--card-borda,#e5ebf2);color:var(--texto-corpo,#475569)}',
      '.ptv-tab tr:first-child td{border-top:0}',
      '.ptv-tab a{color:var(--acento,#0284c7);font-weight:700;text-decoration:none;white-space:nowrap}',
      '.ptv-tab .p{font-weight:800;color:var(--verde,#15803d);white-space:nowrap}',
      '.ptv-servicos{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin-top:10px}',
      '.ptv-serv{display:block;text-decoration:none;background:var(--bg2,#eef3f8);border:1px solid var(--card-borda,#e5ebf2);border-radius:12px;padding:12px 14px}',
      '.ptv-serv:hover{border-color:var(--acento,#0284c7)}',
      '.ptv-serv b{display:block;color:var(--texto,#0f172a);font-size:.88rem;margin-bottom:2px}',
      '.ptv-serv span{color:var(--texto-sub,#5b7286);font-size:.76rem}',
      '.ptv-nota{font-size:.76rem;color:var(--texto-sub,#5b7286);line-height:1.55;margin-top:14px;border-top:1px solid var(--card-borda,#e5ebf2);padding-top:10px}',
      '.ptv-link-rota{display:inline-block;margin-top:10px;font-size:.82rem;font-weight:700;color:var(--acento,#0284c7);text-decoration:none}',
      '.rotas-home-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:10px;margin-top:12px}',
      '.rotas-home-item{display:flex;justify-content:space-between;align-items:center;gap:10px;background:var(--bg2,#eef3f8);border:1px solid var(--card-borda,#e5ebf2);border-radius:12px;padding:11px 14px;text-decoration:none}',
      '.rotas-home-item:hover{border-color:var(--acento,#0284c7)}',
      '.rotas-home-item b{color:var(--texto,#0f172a);font-size:.86rem;font-weight:600}',
      '.rotas-home-item em{font-style:normal;color:var(--verde,#15803d);font-weight:800;font-size:.84rem;white-space:nowrap}'
    ].join('');
    document.head.appendChild(st);
  }

  function container() {
    var host = document.getElementById('boxOpcoesVoos');
    var velho = document.getElementById('ptvBoxV23');
    if (velho) return velho;
    var box = document.createElement('div');
    box.id = 'ptvBoxV23';
    box.innerHTML = '<div class="ptv-barra"><span>Modo de busca</span>' +
      '<button type="button" class="ptv-botao-modo" id="ptvBtnGuiado">Tarifas registradas + parceiros</button>' +
      '<button type="button" class="ptv-botao-modo" id="ptvBtnClassico">Abrir parceiro direto</button></div>' +
      '<div id="ptvResultadosV23"></div>';
    if (host && host.parentNode) host.parentNode.insertBefore(box, host);
    else {
      var alvo = document.getElementById('busca') || document.body;
      alvo.appendChild(box);
    }
    document.getElementById('ptvBtnGuiado').addEventListener('click', function () {
      setModo('guiado'); atualizarModos();
    });
    document.getElementById('ptvBtnClassico').addEventListener('click', function () {
      setModo('classico'); atualizarModos();
    });
    atualizarModos();
    return box;
  }

  function atualizarModos() {
    var m = getModo();
    var a = document.getElementById('ptvBtnGuiado');
    var b = document.getElementById('ptvBtnClassico');
    if (a) a.className = 'ptv-botao-modo' + (m === 'guiado' ? ' ativo' : '');
    if (b) b.className = 'ptv-botao-modo' + (m === 'classico' ? ' ativo' : '');
  }

  function blocoServicos(nomeDestino, ida, volta) {
    return '<div class="ptv-servicos">' +
      '<a class="ptv-serv" href="' + linkHotel(nomeDestino, ida, volta) + '" target="_blank" rel="noopener sponsored" data-parceiro="booking">' +
      '<b>🏨 Hotéis em ' + esc(nomeDestino) + '</b><span>Booking.com · diárias comparadas</span></a>' +
      '<a class="ptv-serv" href="' + linkAtracoes(nomeDestino) + '" target="_blank" rel="noopener sponsored" data-parceiro="viator">' +
      '<b>🎟️ Passeios e ingressos</b><span>Viator · ' + esc(nomeDestino) + '</span></a>' +
      '<a class="ptv-serv" href="' + linkEsim() + '" target="_blank" rel="noopener sponsored" data-parceiro="esim">' +
      '<b>📱 Chip eSIM</b><span>Internet no destino</span></a>' +
      '<a class="ptv-serv" href="' + linkSeguro() + '" target="_blank" rel="noopener sponsored" data-parceiro="seguro">' +
      '<b>🛡️ Seguro viagem</b><span>Cotação em 2 minutos</span></a>' +
      '</div>';
  }

  function renderBusca(orig, dest, destNome, ida, volta) {
    var alvo = document.getElementById('ptvResultadosV23');
    if (!alvo) return;
    var rota = rotaDe(orig, dest, destNome);
    var pagina = paginaDe(orig, dest);
    var titulo = esc(orig) + ' → ' + esc(destNome) + ' (' + esc(dest) + ')';
    var datas = dataBR(ida) + (volta ? ' → ' + dataBR(volta) : ' · só ida');
    var html = '<div class="ptv-card"><div class="ptv-rota">' + titulo + '</div>' +
      '<div class="ptv-datas">' + datas + ' · 1 passageiro · econômica</div>';

    if (rota && rota.ofertas && rota.ofertas.length) {
      // 10 melhores ofertas registradas desta rota, da mais barata para a mais cara
      var melhores = rota.ofertas.filter(function (x) { return x.preco; })
        .sort(function (a, b) { return a.preco - b.preco; }).slice(0, 10);
      var m0 = melhores[0];
      html += '<div class="ptv-mini"><b>' + brl(m0.preco) + '</b>' +
        '<em>menor tarifa registrada · ' + dataBR(m0.ida) + (m0.volta ? ' → ' + dataBR(m0.volta) : '') +
        ' · ' + esc(m0.cia || '') + (m0.escalas === 0 ? ' · direto' : ' · ' + m0.escalas + ' escala(s)') + '</em></div>';
      html += '<div class="ptv-acoes">' +
        '<a class="ptv-a ptv-a-prim" href="' + linkTarifa(m0.link) + '" target="_blank" rel="noopener sponsored" data-parceiro="aviasales">Ver esta tarifa no Aviasales →</a>' +
        '<a class="ptv-a ptv-a-sec" href="' + linkTrip(orig, dest, ida, volta) + '" target="_blank" rel="noopener sponsored" data-parceiro="trip">Mesmas datas na Trip.com</a>' +
        '</div>';
      html += '<div class="ptv-tab-cap">' + (melhores.length > 1
        ? (melhores.length === 10 ? '10 melhores ofertas registradas' : melhores.length + ' ofertas registradas desta rota')
        : 'Oferta registrada') + ' — da mais barata para a mais cara</div>';
      html += '<table class="ptv-tab">';
      melhores.forEach(function (o, idx) {
        html += '<tr' + (idx === 0 ? ' class="ptv-tr-top"' : '') + '><td>' + dataBR(o.ida) + (o.volta ? ' → ' + dataBR(o.volta) : ' <em style="font-style:normal;font-size:.72rem;color:var(--texto-sub)">(só ida)</em>') + '</td>' +
          '<td>' + esc(o.cia || '') + '</td>' +
          '<td>' + (o.escalas === 0 ? 'direto' : o.escalas + ' escala(s)') + '</td>' +
          '<td class="p">' + brl(o.preco) + '</td>' +
          '<td><a href="' + linkTarifa(o.link) + '" target="_blank" rel="noopener sponsored" data-parceiro="aviasales">ver</a></td>' +
          '<td class="al"><button type="button" class="ptv-al" title="Criar alerta para esta data e preço" data-ida="' + o.ida + '" data-volta="' + (o.volta || '') + '" data-preco="' + o.preco + '">📬 alerta</button></td></tr>';
      });
      html += '</table>';
      if (pagina) {
        html += '<a class="ptv-link-rota" href="rotas/' + esc(pagina.arquivo) + '">Ver a página completa desta rota (todas as datas) →</a>';
      }
      var at = rota.atualizado || '';
      html += '<div class="ptv-obs">Tarifas registradas em ' + esc(at.slice(8, 10) + '/' + at.slice(5, 7)) +
        '. Preço por pessoa, taxas incluídas; pode mudar até a compra — confirme no parceiro.</div>';
    } else {
      html += '<div class="ptv-obs" style="margin-top:12px">Ainda não registramos tarifas desta rota. ' +
        'O preço atual está no site do parceiro, com estas mesmas datas já preenchidas:</div>' +
        '<div class="ptv-acoes">' +
        '<a class="ptv-a ptv-a-prim" href="' + linkTrip(orig, dest, ida, volta) + '" target="_blank" rel="noopener sponsored" data-parceiro="trip">Ver preços na Trip.com →</a>' +
        '<a class="ptv-a ptv-a-sec" href="' + linkAviasalesRota(orig, dest, ida, volta) + '" target="_blank" rel="noopener sponsored" data-parceiro="aviasales">Comparar no Aviasales</a>' +
        '</div>';
    }

    html += '<form class="ptv-alerta" data-orig="' + esc(orig) + '" data-dest="' + esc(dest) + '" data-ida="' + ida +
      '" data-volta="' + (volta || '') + '" data-nome="' + esc(destNome) + '">' +
      '<div class="ptv-alerta-txt"><b>📬 Me avise quando o preço cair</b>' +
      '<span>Uma verificação por dia. E-mail só quando houver queda real. Cancele quando quiser.</span></div>' +
      '<div class="ptv-alerta-campos">' +
      '<input type="email" name="email" placeholder="seu@email.com" autocomplete="email" required>' +
      '<input type="text" name="alvo" inputmode="numeric" placeholder="Alvo em R$ (opcional)">' +
      '<button type="submit">Criar alerta</button></div>' +
      '<div class="ptv-alerta-msg" role="status"></div></form>';

    html += '<div class="ptv-mais-tit" style="margin-top:18px;font-size:.8rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--texto-sub,#5b7286)">Complete a viagem</div>';
    html += blocoServicos(destNome, ida, volta);
    html += '<div class="ptv-nota">O PennerTech Viagens recebe comissão dos parceiros quando você reserva por estes links, ' +
      'sem custo extra para você. Não emitimos passagens: a compra é concluída no site do parceiro.</div>';
    html += '</div>';
    alvo.innerHTML = html;

    if (window.PTVAlerta) {
      var forms = alvo.querySelectorAll('form.ptv-alerta');
      for (var f = 0; f < forms.length; f++) window.PTVAlerta.montar(forms[f]);
    }

    var botoes = alvo.querySelectorAll('a[data-parceiro]');
    for (var i = 0; i < botoes.length; i++) {
      (function (a) {
        a.addEventListener('click', function () {
          trilha(a.getAttribute('data-parceiro'), orig + '-' + dest, { destino: destNome, ida: ida, volta: volta || '' });
        });
      })(botoes[i]);
    }
  }

  function renderRotasHome() {
    var box = document.getElementById('secRotasHome');
    var grid = document.getElementById('rotasHomeGrid');
    if (!box || !grid || !PUBLICADAS || !PUBLICADAS.rotas || !PUBLICADAS.rotas.length) return;
    var top = PUBLICADAS.rotas.slice().sort(function (a, b) { return a.menor - b.menor; }).slice(0, 8);
    grid.innerHTML = top.map(function (p) {
      return '<a class="rotas-home-item" href="rotas/' + esc(p.arquivo) + '"><b>' +
        esc(p.nome_o) + ' → ' + esc(p.nome_d) + '</b><em>' + brl(p.menor) + '</em></a>';
    }).join('');
    box.style.display = 'block';
  }

  function inicializar() {
    injetarEstilos();
    container();
    carregarDados(renderRotasHome);

    window.executarBuscaVoosMundial = function (origem, destino, dtIda, dtVolta) {
      var links = (typeof window.construirLinksVoos === 'function')
        ? window.construirLinksVoos(origem, destino, dtIda, dtVolta) : null;
      var orig = (links && links.origIATA) || 'SAO';
      var dest = (links && links.destIATA) || '';

      var lTrip = document.getElementById('linkVooTrip');
      if (lTrip && links && links.urlTrip) lTrip.href = links.urlTrip;
      var lAvia = document.getElementById('linkVooAviasales');
      if (lAvia && links && links.urlAviasales) lAvia.href = links.urlAviasales;
      var lBook = document.getElementById('linkVooBooking');
      var nomeDestino = (destino || '').split('(')[0].split(',')[0].trim();
      if (lBook && dest) lBook.href = linkHotel(nomeDestino, dtIda, dtVolta);

      container();

      if (getModo() === 'classico') {
        if (links && links.urlTrip) window.open(links.urlTrip, '_blank');
        if (typeof window.executarFiltroPorDestino === 'function') {
          window.executarFiltroPorDestino(destino, dtIda, dtVolta, origem);
        }
        return;
      }

      var ida = (dtIda || '').trim();
      var volta = (dtVolta || '').trim();
      if (!ida) {
        ida = ymd(maisDias(45));
        volta = volta || ymd(maisDias(52));
        var vI = document.getElementById('dataIdaVoo'); if (vI) vI.value = ida;
        var vV = document.getElementById('dataVoltaVoo'); if (vV) vV.value = volta;
      }

      if (PRECOS) renderBusca(orig, dest, nomeDestino, ida, volta);
      carregarDados(function () { renderBusca(orig, dest, nomeDestino, ida, volta); });

      var boxR = document.getElementById('ptvBoxV23');
      if (boxR && boxR.scrollIntoView) {
        try { boxR.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { boxR.scrollIntoView(); }
      }

      if (typeof window.executarFiltroPorDestino === 'function') {
        window.executarFiltroPorDestino(destino, dtIda, dtVolta, origem);
      }
      trilha('busca', orig + '-' + dest, { destino: nomeDestino });
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inicializar);
  } else {
    inicializar();
  }
})();
