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
    pViator: '3249',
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
      '&u=' + enc('https://www.viator.com/pt-BR/searchResults/all?text=' + nome);
  }
  function linkEsim() {
    return 'https://www.awin1.com/cread.php?awinmid=' + AFF.esimMid + '&awinaffid=' + AFF.awin +
      '&ued=' + enc('https://esimprime.com/europe');
  }
  function linkSeguro() {
    return 'https://www.segurospromo.com.br/?utm_medium=afiliado&pcrid=15876&utm_source=site-blog';
  }
  function linkVaiDePromo() {
    return 'https://www.vaidepromo.com.br/passagens-aereas/?utm_medium=afiliado&pcrid=15876&utm_source=site-blog';
  }
  function linkEsimTravelBds() {
    return 'https://www.parceirospromo.com.br/partners/affiliate/travel-bds?page=https://travelbds.com&utm_medium=afiliado&pcrid=15876&utm_source=site-blog';
  }
  function linkFluencyPass() {
    return 'https://www.parceirospromo.com.br/partners/affiliate/fluencypass?page=https://fluencypass.com/plans&utm_medium=afiliado&pcrid=15876&utm_source=site-blog';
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
      '.ptv-tr-top td{background:rgba(21,128,61,.06)}',
      '.ptv-dia-tit{margin:16px 0 2px;font-size:.9rem;font-weight:800;color:var(--texto,#0f172a)}',
      '.ptv-dia-tit span{display:block;font-size:.74rem;font-weight:600;color:var(--texto-sub,#5b7286);margin-top:2px}',
      '.ptv-dia-obs{font-size:.74rem;color:var(--texto-sub,#5b7286);margin-top:4px}',
      '.ptv-oida{font-style:normal;font-size:.72rem;color:var(--texto-sub,#5b7286)}',
      '@media(max-width:820px){#bvPassagens .ptv-tab.ptv-tab-dia td:nth-child(3){display:table-cell!important}#bvPassagens .ptv-tab.ptv-tab-dia td:nth-child(2){display:none!important}}',
      '.ptv-link-dia{display:inline-block;margin-top:10px;font-size:.8rem;font-weight:700;color:var(--acento,#0284c7);text-decoration:none}',
      '.ptv-toggle-dia{margin-top:8px;cursor:pointer;border:1px solid var(--card-borda,#e5ebf2);background:var(--card,#fff);color:var(--acento,#0284c7);font-weight:700;font-size:.8rem;padding:9px 14px;border-radius:10px;font-family:inherit}',
      '.ptv-toggle-dia:hover{border-color:var(--acento,#0284c7)}',
      '.ptv-aviso{background:rgba(2,132,199,.06);border:1px solid rgba(2,132,199,.25);border-radius:12px;padding:12px 14px;margin-top:12px}',
      '.ptv-aviso b{display:block;font-size:.9rem;color:var(--texto,#0f172a);margin-bottom:3px}',
      '.ptv-aviso span{font-size:.78rem;color:var(--texto-sub,#5b7286)}',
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
      '<b>📱 Chip eSIM Prime</b><span>Internet no destino</span></a>' +
      '<a class="ptv-serv" href="' + linkEsimTravelBds() + '" target="_blank" rel="noopener sponsored" data-parceiro="esim_travelbds">' +
      '<b>📶 e-SIM Travel BDS</b><span>Chip internacional</span></a>' +
      '<a class="ptv-serv" href="' + linkSeguro() + '" target="_blank" rel="noopener sponsored" data-parceiro="seguro">' +
      '<b>🛡️ Seguros Promo</b><span>Cotação em 2 minutos</span></a>' +
      '<a class="ptv-serv" href="' + linkVaiDePromo() + '" target="_blank" rel="noopener sponsored" data-parceiro="vaidepromo">' +
      '<b>✈️ Vai de Promo</b><span>Passagens em promoção</span></a>' +
      '<a class="ptv-serv" href="' + linkFluencyPass() + '" target="_blank" rel="noopener sponsored" data-parceiro="fluencypass">' +
      '<b>🗣️ FluencyPass</b><span>Inglês para viagem</span></a>' +
      '</div>';
  }

  function durTxt(min) {
    if (!min) return '';
    var h = Math.floor(min / 60), m = min % 60;
    return h + 'h' + (m ? ('0' + m).slice(-2) : '');
  }
  function difDias(iso, alvo) {
    var a = new Date(iso + 'T00:00:00'), b = new Date(alvo + 'T00:00:00');
    return Math.abs(Math.round((a - b) / 864e5));
  }
  function linhaVoo(o, destaque, mostraData, voltaBusca) {
    var e = (o.escalas === 0) ? 'direto' : (o.escalas || 0) + ' escala' + ((o.escalas || 0) > 1 ? 's' : '');
    var dur = durTxt(o.duracao);
    return '<tr' + (destaque ? ' class="ptv-tr-top"' : '') + '>' +
      (mostraData ? '<td>' + dataBR(o.ida) + (o.volta ? ' → ' + dataBR(o.volta) : ' <em class="ptv-oida">só ida</em>') + '</td>' : '') +
      '<td>' + esc(o.cia || '—') + (o.voo ? ' ' + esc(o.voo) : '') + ' <em class="ptv-oida">· ' + e +
        (voltaBusca && o.volta && o.volta !== voltaBusca ? ' · volta ' + dataBR(o.volta) : '') + '</em></td>' +
      '<td>' + (dur || '—') + '</td>' +
      '<td class="p">' + brl(o.preco) + '</td>' +
      '<td class="al"><a href="' + linkTarifa(o.link) + '" target="_blank" rel="noopener sponsored" data-parceiro="aviasales">ver</a>' +
      ' <button type="button" class="ptv-al" title="Criar alerta para esta data e preço" data-ida="' + o.ida +
      '" data-volta="' + (o.volta || '') + '" data-preco="' + o.preco + '">📬</button></td></tr>';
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

    /* voos da data buscada em destaque; outras datas ficam recolhidas */
    var vistas = {}, unicas = [];
    (rota && rota.ofertas ? rota.ofertas : []).forEach(function (x) {
      if (!x.preco) return;
      var k = [x.ida, x.volta, x.cia, x.voo || (x.escalas + '-' + x.duracao)].join('|');
      var ja = vistas[k];
      if (ja) { if (x.preco < ja.preco) ja.preco = x.preco, ja.link = x.link, ja.duracao = x.duracao; return; }
      vistas[k] = x; unicas.push(x);
    });
    var todas = unicas.sort(function (a, b) { return a.preco - b.preco; });
    var doDia = todas.filter(function (x) { return x.ida === ida; });
    var daVolta = volta ? doDia.filter(function (x) { return x.volta === volta; }) : [];
    var lista = daVolta.length ? daVolta : doDia;
    var outras = todas.filter(function (x) { return x.ida !== ida; });
    var topo = lista.length ? lista[0] : null;
    var i0, i1, i2, i3;

    if (topo) {
      if (volta && !daVolta.length) {
        html += '<div class="ptv-aviso"><b>Nenhuma tarifa registrada exatamente para ' + dataBR(ida) + ' → ' + dataBR(volta) + '.</b>' +
          '<span>Abaixo estão os vôos de ' + dataBR(ida) + ' com as datas de volta disponíveis; para as suas datas exatas, veja ao vivo:</span></div>' +
          '<div class="ptv-acoes">' +
          '<a class="ptv-a ptv-a-prim" href="' + linkAviasalesRota(orig, dest, ida, volta) + '" target="_blank" rel="noopener sponsored" data-parceiro="aviasales">Ver ' + dataBR(ida) + ' → ' + dataBR(volta) + ' ao vivo →</a>' +
          '<a class="ptv-a ptv-a-sec" href="' + linkTrip(orig, dest, ida, volta) + '" target="_blank" rel="noopener sponsored" data-parceiro="trip">Trip.com com estas datas</a>' +
          '</div>';
      } else {
        html += '<div class="ptv-mini"><b>' + brl(topo.preco) + '</b><em>menor tarifa de ' + dataBR(ida) +
          (topo.volta ? ' a ' + dataBR(topo.volta) : ' (só ida)') + ' · ' + esc(topo.cia || '') +
          (topo.escalas === 0 ? ' · direto' : ' · ' + (topo.escalas || 0) + ' escala' + ((topo.escalas || 0) > 1 ? 's' : '')) +
          (topo.duracao ? ' · ' + durTxt(topo.duracao) : '') + '</em></div>';
        html += '<div class="ptv-acoes">' +
          '<a class="ptv-a ptv-a-prim" href="' + linkTarifa(topo.link) + '" target="_blank" rel="noopener sponsored" data-parceiro="aviasales">Ver esta tarifa no Aviasales →</a>' +
          '<a class="ptv-a ptv-a-sec" href="' + linkTrip(orig, dest, ida, volta) + '" target="_blank" rel="noopener sponsored" data-parceiro="trip">Mesmas datas na Trip.com</a>' +
          '</div>';
      }
      html += '<div class="ptv-dia-tit">✈️ Vôos para ' + dataBR(ida) + (volta ? ' → ' + dataBR(volta) : '') +
        ' <span>' + (lista.length === 1 ? '1 vôo registrado nesta data' : lista.length + ' vôos registrados nesta data') +
        (lista.length < 5 ? ' · o parceiro mostra todos os horários' : '') + '</span></div>';
      if (volta && !daVolta.length) {
        html += '<div class="ptv-dia-obs">A data de volta de cada tarifa aparece ao lado do vôo.</div>';
      } else if (volta && daVolta.length < doDia.length) {
        html += '<div class="ptv-dia-obs">Parte das tarifas abaixo tem outra data de volta — o valor muda.</div>';
      }
      html += '<table class="ptv-tab ptv-tab-dia"><tbody>';
      for (i0 = 0; i0 < Math.min(5, lista.length); i0++) html += linhaVoo(lista[i0], i0 === 0, false, volta);
      html += '</tbody>';
      if (lista.length > 5) {
        html += '<tbody id="ptvMaisDia" hidden>';
        for (i1 = 5; i1 < lista.length; i1++) html += linhaVoo(lista[i1], false, false, volta);
        html += '</tbody>';
      }
      html += '</table>';
      if (lista.length < 5) {
        html += '<a class="ptv-link-dia" href="' + linkAviasalesRota(orig, dest, ida, volta) +
          '" target="_blank" rel="noopener sponsored" data-parceiro="aviasales">Ver todos os horários de ' +
          dataBR(ida) + ' no Aviasales →</a>';
      }
      if (lista.length > 5) {
        var restN = lista.length - 5;
        html += '<button type="button" class="ptv-toggle-dia" data-alvo="ptvMaisDia" data-rotulo="＋ ver mais ' +
          restN + (restN === 1 ? ' vôo' : ' vôos') + ' desta data">＋ ver mais ' +
          restN + (restN === 1 ? ' vôo' : ' vôos') + ' desta data</button>';
      }
    } else {
      html += '<div class="ptv-aviso"><b>🔍 Pesquisa em tempo real para ' + dataBR(ida) + '</b>' +
        '<span>Abrimos a consulta ao vivo na Trip.com com suas datas já preenchidas (ou clique abaixo se o bloqueador de pop-up impediu a abertura):</span></div>' +
        '<div class="ptv-acoes">' +
        '<a class="ptv-a ptv-a-prim" href="' + linkTrip(orig, dest, ida, volta) + '" target="_blank" rel="noopener sponsored" data-parceiro="trip">Ver vôos de ' + dataBR(ida) + ' ao vivo na Trip.com →</a>' +
        '<a class="ptv-a ptv-a-sec" href="' + linkAviasalesRota(orig, dest, ida, volta) + '" target="_blank" rel="noopener sponsored" data-parceiro="aviasales">Aviasales com estas datas</a>' +
        '</div>';
      if (outras.length) {
        var prox = outras.slice().sort(function (a, b) {
          var d1 = difDias(a.ida, ida), d2 = difDias(b.ida, ida);
          return d1 !== d2 ? d1 - d2 : a.preco - b.preco;
        }).slice(0, 5);
        html += '<div class="ptv-dia-tit">Datas próximas com preço registrado <span>as mais baratas perto de ' + dataBR(ida) + '</span></div>' +
          '<table class="ptv-tab"><tbody>';
        for (i2 = 0; i2 < prox.length; i2++) html += linhaVoo(prox[i2], i2 === 0, true);
        html += '</tbody></table>';
      }
    }

    if (topo && outras.length) {
      var out10 = outras.slice(0, 10);
      html += '<div class="ptv-dia-tit ptv-dia-outras">Outras datas registradas <span>da mais barata para a mais cara</span></div>' +
        '<table class="ptv-tab"><tbody>';
      for (i3 = 0; i3 < Math.min(5, out10.length); i3++) html += linhaVoo(out10[i3], false, true);
      html += '</tbody>';
      if (out10.length > 5) {
        html += '<tbody id="ptvMaisDatas" hidden>';
        for (i3 = 5; i3 < out10.length; i3++) html += linhaVoo(out10[i3], false, true);
        html += '</tbody>';
      }
      html += '</table>';
      if (out10.length > 5) {
        html += '<button type="button" class="ptv-toggle-dia" data-alvo="ptvMaisDatas" data-rotulo="＋ ver mais ' +
          (out10.length - 5) + ' datas">＋ ver mais ' + (out10.length - 5) + ' datas</button>';
      }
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

    var tgs = alvo.querySelectorAll('.ptv-toggle-dia');
    for (var t = 0; t < tgs.length; t++) {
      (function (b) {
        b.addEventListener('click', function () {
          var alvoB = document.getElementById(b.getAttribute('data-alvo'));
          if (!alvoB) return;
          var abrir = alvoB.hasAttribute('hidden');
          if (abrir) alvoB.removeAttribute('hidden'); else alvoB.setAttribute('hidden', '');
          b.textContent = abrir ? '－ ver menos' : (b.getAttribute('data-rotulo') || '＋ ver mais');
        });
      })(tgs[t]);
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

      if (PRECOS) {
        var rInfo = PRECOS.rotas && PRECOS.rotas[orig + '-' + dest];
        var temData = rInfo && rInfo.ofertas && rInfo.ofertas.some(function (o) { return o.ida === ida; });
        if (!temData && dest) {
          window.open(linkTrip(orig, dest, ida, volta), '_blank', 'noopener,noreferrer');
        }
        renderBusca(orig, dest, nomeDestino, ida, volta);
      } else if (dest) {
        window.open(linkTrip(orig, dest, ida, volta), '_blank', 'noopener,noreferrer');
      }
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
