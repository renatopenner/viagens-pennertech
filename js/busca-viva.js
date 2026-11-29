/* ============================================================
   PennerTech Viagens — Busca Viva (um botão, tudo na tela)
   Substitui os 3 modos antigos (Super 360 / Voos / Categoria).
   Ordem do resultado: 1) passagens  2) hotéis no destino
   3) atrações, gastronomia, carros, eSIM, seguro.
   Todos os links saem comissionados (Awin / Travelpayouts).
   ============================================================ */
(function () {
  'use strict';

  var AFF = { awin: '3169987', marker: '812990', pAvia: '4114', pBooking: '4115', viatorMid: '10476', rentMid: '114348', esimMid: '131908', seguroMid: '120992' };

  var DESTINOS = [
    'Belém (BEL), PA', 'São Paulo (SAO), SP', 'Rio de Janeiro (RIO), RJ', 'Brasília (BSB), DF',
    'Manaus (MAO), AM', 'Santarém (STM), PA', 'Macapá (MCP), AP', 'Salvador (SSA), BA',
    'Recife (REC), PE', 'Fortaleza (FOR), CE', 'Natal (NAT), RN', 'Maceió (MCZ), AL',
    'João Pessoa (JPA), PB', 'São Luís (SLZ), MA', 'Teresina (THE), PI', 'Palmas (PMW), TO',
    'Curitiba (CWB), PR', 'Florianópolis (FLN), SC', 'Porto Alegre (POA), RS', 'Gramado, RS',
    'Foz do Iguaçu (IGU), PR', 'Belo Horizonte (CNF), MG', 'Goiânia (GYN), GO', 'Cuiabá (CGB), MT',
    'Campo Grande (CGR), MS', 'Vitória (VIX), ES', 'Porto Seguro (BPS), BA', 'Arraial d\'Ajuda, BA',
    'Jericoacoara, CE', 'Bonito, MS', 'Chapada dos Veadeiros, GO', 'Monte Verde, MG',
    'Roma (FCO), Itália', 'Paris (PAR), França', 'Lisboa (LIS), Portugal', 'Madrid (MAD), Espanha',
    'Londres (LON), Inglaterra', 'Nova York (NYC), EUA', 'Miami (MIA), EUA', 'Orlando (ORL), EUA',
    'Buenos Aires (BUE), Argentina', 'Santiago (SCL), Chile', 'Lima (LIM), Peru',
    'Cancún (CUN), México', 'Punta Cana (PUJ), Rep. Dominicana', 'Tóquio (TYO), Japão',
    'Dubai (DXB), Emirados', 'Cidade do Cabo (CPT), África do Sul'
  ];

  var css = ''
    + '#bv-busca{margin:22px auto 0;max-width:1180px;text-align:left}'
    + '#bv-busca .bv-bar{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;background:var(--card,#fff);border:1px solid var(--card-borda,#e5ebf2);border-radius:18px;padding:14px 16px;box-shadow:0 12px 30px rgba(0,0,0,.06)}'
    + '#bv-busca .bv-col{display:flex;flex-direction:column;gap:5px;min-width:150px;flex:1}'
    + '#bv-busca .bv-col.bv-o{flex:1.2}#bv-busca .bv-col.bv-d{flex:1.6}#bv-busca .bv-col.bv-dt{flex:.9;min-width:130px}'
    + '#bv-busca label{font-size:11px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--texto-sub,#64748b)}'
    + '#bv-busca input{width:100%;border:1px solid var(--card-borda,#e5ebf2);background:var(--bg2,#f8fafc);color:var(--texto,#0f172a);border-radius:12px;padding:12px 13px;font-size:14px;font-weight:600;font-family:inherit}'
    + '#bv-busca input:focus{outline:2px solid rgba(var(--acento-rgb,2,132,199),.35);border-color:var(--acento,#0284c7)}'
    + '#bv-busca .bv-btn{text-transform:uppercase;letter-spacing:.07em;display:inline-flex;align-items:center;justify-content:center;gap:9px;border:none;cursor:pointer;border-radius:14px;padding:15px 26px;font-size:15px;font-weight:800;font-family:inherit;color:#fff;background:linear-gradient(135deg,#0284c7 0%,#0369a1 100%);box-shadow:0 10px 24px rgba(2,132,199,.32);white-space:nowrap}'
    + '#bv-busca .bv-btn:hover{filter:brightness(1.06)}#bv-busca .bv-btn:disabled{opacity:.6;cursor:progress}'
    + '#bv-busca .bv-hint{margin:10px 4px 0;font-size:12.5px;color:var(--texto-sub,#64748b)}'
    + '#bvResultados{margin-top:20px;display:flex;flex-direction:column;gap:20px}'
    + '.bv-sec{background:var(--card,#fff);border:1px solid var(--card-borda,#e5ebf2);border-radius:18px;padding:18px 20px;box-shadow:0 10px 26px rgba(0,0,0,.05)}'
    + '.bv-sec>h3{margin:0 0 4px;font-family:\'Newsreader\',serif;font-size:20px;color:var(--texto,#0f172a);display:flex;align-items:center;gap:9px}'
    + '.bv-sec>h3 span.bv-num{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:rgba(var(--acento-rgb,2,132,199),.12);color:var(--acento,#0284c7);font-size:13px;font-weight:800;font-family:inherit}'
    + '.bv-sec>p.bv-sub{margin:2px 0 14px;font-size:13px;color:var(--texto-sub,#64748b)}'
    + '.bv-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}'
    + '.bv-chip{display:flex;align-items:center;gap:12px;background:var(--bg2,#f8fafc);border:1px solid var(--card-borda,#e5ebf2);border-radius:14px;padding:13px 15px;text-decoration:none;transition:.15s}'
    + '.bv-chip:hover{border-color:var(--acento,#0284c7);transform:translateY(-1px)}'
    + '.bv-chip .bv-ico{font-size:20px;line-height:1}.bv-chip b{display:block;font-size:13.5px;color:var(--texto,#0f172a)}'
    + '.bv-chip small{font-size:11.5px;color:var(--texto-sub,#64748b)}'
    + '.bv-hotel{border:1px solid var(--card-borda,#e5ebf2);border-radius:14px;overflow:hidden;background:var(--card,#fff);display:flex;flex-direction:column}'
    + '.bv-hotel img{width:100%;height:120px;object-fit:cover;display:block}'
    + '.bv-hotel .bv-hb{padding:10px 12px 12px;display:flex;flex-direction:column;gap:4px;flex:1}'
    + '.bv-hotel b{font-size:13px;color:var(--texto,#0f172a);line-height:1.25}'
    + '.bv-hotel small{font-size:11px;color:var(--texto-sub,#64748b)}'
    + '.bv-hotel a{margin-top:auto;font-size:12px;font-weight:800;color:var(--acento,#0284c7);text-decoration:none}'
    + '.bv-cta{display:inline-flex;align-items:center;gap:8px;margin-top:14px;border-radius:12px;padding:11px 18px;background:rgba(var(--acento-rgb,2,132,199),.1);color:var(--acento,#0284c7);font-size:13px;font-weight:800;text-decoration:none}'
    + '.bv-vazio{font-size:13px;color:var(--texto-sub,#64748b)}'
    + '.botoes-modos-box,#painelSuper,#painelVoos,#painelCat{display:none!important}'
    + '#bvPassagens .ptv-barra,#bvPassagens .ptv-servicos{display:none!important}'
    + '#bvPassagens .ptv-card{margin-top:0}'
    + '.bv-topnav{order:9;width:100%;display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:12px;padding:9px 2px 2px;border-top:1px solid var(--card-borda,#e5ebf2)}'
    + '.bv-topnav a,.bv-topnav button{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;border:1px solid var(--card-borda,#e5ebf2);background:var(--bg2,#f8fafc);color:var(--texto,#0f172a);border-radius:999px;padding:8px 14px;font-size:13px;font-weight:700;font-family:inherit;text-decoration:none;cursor:pointer;transition:.15s}'
    + '.bv-topnav a:hover,.bv-topnav button:hover{border-color:var(--acento,#0284c7);color:var(--acento,#0284c7)}'
    + '.bv-topnav a.ativo,.bv-topnav a[aria-current=page]{background:var(--acento,#0284c7);border-color:var(--acento,#0284c7);color:#fff}'
    + '.bv-topnav .bv-nav-busca{background:rgba(var(--acento-rgb,2,132,199),.12);border-color:rgba(var(--acento-rgb,2,132,199),.3);color:var(--acento,#0284c7);font-weight:800}'
    + '@media(max-width:760px){#bv-busca .bv-btn{width:100%}#bv-busca .bv-col.bv-dt{min-width:0;flex:1}'
    + '.bv-topnav{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none}'
    + '.bv-topnav::-webkit-scrollbar{display:none}.bv-topnav a,.bv-topnav button{font-size:12.5px;padding:7px 12px}}';

  function est() {
    var s = document.createElement('style'); s.id = 'bv-style'; s.textContent = css;
    document.head.appendChild(s);
  }
  function enc(s) { return encodeURIComponent(s); }
  function cidade(dest) {
    return String(dest || '').replace(/\(([A-Z]{3})\)/g, '').replace(/,\s*[A-Z]{2}\s*$/g, '').split(',')[0].trim();
  }
  function awin(mid, url) {
    return 'https://www.awin1.com/cread.php?awinmid=' + mid + '&awinaffid=' + AFF.awin + '&ued=' + enc(url);
  }
  function tp(p, url) { return 'https://tp.media/r?marker=' + AFF.marker + '&p=' + p + '&u=' + enc(url); }
  function viator(texto) { return awin(AFF.viatorMid, 'https://www.viator.com/pt-BR/searchResults/all?text=' + texto); }
  function booking(cid) { return tp(AFF.pBooking, 'https://www.booking.com/searchresults.pt-br.html?ss=' + cid + '&label=pennertech-busca'); }
  function aviasales(o, d, ida, volta) {
    var oi = (window.resolverIATA ? window.resolverIATA(o) : '') || 'SAO';
    var di = (window.resolverIATA ? window.resolverIATA(d) : '') || '';
    if (!di) return 'https://br.aviasales.com/';
    var dd = function (x) { return x ? (x.slice(8, 10) + x.slice(5, 7)) : ''; };
    var raw = di ? 'https://br.aviasales.com/search/' + oi + dd(ida) + di + (volta ? dd(volta) : '') + '1' : 'https://br.aviasales.com/';
    return tp(AFF.pAvia, raw);
  }
  function trilha(nome, extra) {
    try {
      var dados = { item_name: nome, affiliate: 'pennertech' };
      if (window.gtag) window.gtag('event', 'clique_afiliado', dados);
      else if (window.dataLayer) window.dataLayer.push({ event: 'clique_afiliado', dados: dados, extra: extra || null });
    } catch (e) { }
  }

  function montar(dest) {
    var d = cidade(dest);
    document.getElementById('bvResultados').innerHTML = ''
      + secao(1, '✈️', 'Passagens aéreas', 'Menores tarifas registradas agora — a mesma oferta que o botão abre.', '<div id="bvPassagens" class="bv-grid" style="grid-template-columns:1fr"></div>')
      + secao(2, '🏨', 'Hotéis em destaque em ' + d, 'Curadoria própria com tarifa do Booking e cancelamento grátis.', '<div id="bvHoteis" class="bv-grid"></div><a class="bv-cta" data-bv="booking" href="' + booking(d) + '" target="_blank" rel="noopener sponsored">Ver todos os hotéis em ' + d + ' no Booking →</a>')
      + secao(3, '🎟️', 'Atrações e gastronomia', 'Ingressos, tours e experiências com guia local no destino.', '<div class="bv-grid">'
        + chip('🎟️', 'Passeios e ingressos', 'Viator · ' + d, viator(d + ' atrações'))
        + chip('🍽️', 'Food tour e gastronomia', 'Guia local · ' + d, viator(d + ' food tour gastronomia'))
        + chip('🎫', 'Ingressos sem fila', 'Museus e pontos turísticos', viator(d + ' ingressos'))
        + '</div>')
      + secao(4, '🧳', 'Fechando a viagem', 'Carro, internet e seguro — tudo com desconto de parceiro.', '<div class="bv-grid">'
        + chip('🚗', 'Aluguel de carros', 'Rentcars · Localiza, Movida, Unidas', awin(AFF.rentMid, 'https://www.rentcars.com/pt-br/'))
        + chip('📶', 'Chip virtual eSIM 5G', 'Internet em 180+ países', awin(AFF.esimMid, 'https://esimprime.com/'))
        + chip('🛡️', 'Seguro viagem', 'Melhor Seguro · até 20% OFF', awin(AFF.seguroMid, 'https://www.melhorseguro.com.br/'))
        + '</div>');
    ligarTracking();
    return d;
  }
  function secao(n, ico, tit, sub, inner) {
    return '<div class="bv-sec"><h3><span class="bv-num">' + n + '</span>' + ico + ' ' + tit + '</h3><p class="bv-sub">' + sub + '</p>' + inner + '</div>';
  }
  function chip(ico, tit, sub, href) {
    return '<a class="bv-chip" href="' + href + '" target="_blank" rel="noopener sponsored"><span class="bv-ico">' + ico + '</span><div><b>' + tit + '</b><small>' + sub + '</small></div></a>';
  }
  function ligarTracking() {
    var as = document.querySelectorAll('#bvResultados a[data-bv],#bvResultados .bv-chip');
    for (var i = 0; i < as.length; i++) {
      if (as[i].__bv) continue; as[i].__bv = 1;
      as[i].addEventListener('click', function () { trilha(this.getAttribute('data-bv') || this.textContent.trim()); });
    }
  }

  /* move o motor de voos para a seção 1 e clona os hotéis do destino para a seção 2 */
  function encaixar(dest) {
    var box = document.getElementById('ptvBoxV23');
    var alvo = document.getElementById('bvPassagens');
    if (box && alvo && !alvo.contains(box)) { box.style.margin = '0'; alvo.appendChild(box); }
    // tira os blocos do motor que agora vivem nas minhas seções 3 e 4
    if (box) {
      var res = document.getElementById('ptvResultadosV23');
      if (res) {
        for (var j = 0; j < res.children.length; j++) {
          var el = res.children[j], txt = (el.textContent || '').trim();
          if (el.className === 'ptv-servicos' || /^Complete a viagem/i.test(txt)) el.style.display = 'none';
        }
      }
    }
    var rotas = document.getElementById('secRotasHome');
    if (rotas && alvo && !alvo.contains(rotas)) { rotas.style.display = 'block'; alvo.appendChild(rotas); }

    var grade = document.getElementById('bvHoteis');
    if (!grade || grade.getAttribute('data-pronto')) return;
    var d = cidade(dest), dn = d.toLowerCase();
    var achados = [], cards = document.querySelectorAll('.hotel-card');
    for (var i = 0; i < cards.length && achados.length < 4; i++) {
      var c = cards[i];
      var cidadeCard = (c.getAttribute('data-cidade') || '').toLowerCase();
      if (!cidadeCard) continue;
      if (cidadeCard.indexOf(dn) === -1 && dn.indexOf(cidadeCard) === -1) continue;
      if (c.querySelector('.card-badge-pill') && /viator|localiza/i.test(c.querySelector('.card-badge-pill').textContent)) continue;
      achados.push(c);
    }
    if (!achados.length) {
      grade.style.gridTemplateColumns = '1fr';
      grade.innerHTML = '<p class="bv-vazio">Ainda não temos hotel próprio cadastrado em ' + d + '. A busca abaixo já abre o Booking com as suas datas.</p>';
    } else {
      var html = '';
      for (var k = 0; k < achados.length; k++) {
        var img = achados[k].querySelector('img');
        var tit = achados[k].querySelector('.hotel-title-luxe');
        var loc = achados[k].querySelector('.hotel-loc-line');
        var pr = achados[k].querySelector('.hotel-price-luxe');
        var a = achados[k].querySelector('.hotel-action-link');
        html += '<div class="bv-hotel">' + (img ? '<img src="' + img.getAttribute('src') + '" alt="" loading="lazy">' : '')
          + '<div class="bv-hb"><b>' + (tit ? tit.textContent : '') + '</b>'
          + '<small>' + (loc ? loc.textContent.trim() : '') + '</small>'
          + '<small>' + (pr ? pr.textContent.trim() : '') + '</small>'
          + '<a href="' + (a ? a.getAttribute('href') : booking(d)) + '" target="_blank" rel="noopener sponsored">Ver tarifa →</a></div></div>';
      }
      grade.innerHTML = html;
    }
    grade.setAttribute('data-pronto', '1');
    ligarTracking();
  }

  function buscar() {
    var o = document.getElementById('bvOrig').value.trim();
    var d = document.getElementById('bvDest').value.trim();
    var ida = document.getElementById('bvIda').value;
    var volta = document.getElementById('bvVolta').value;
    if (!d) { document.getElementById('bvDest').focus(); return; }
    if (volta && ida && volta <= ida) volta = '';

    var b = document.getElementById('bvBtn');
    b.disabled = true; b.innerHTML = 'Buscando…';
    montar(d);

    // espelha nos campos antigos (o motor e o filtro de destino leem deles)
    var m = [['origemVooInput', o], ['destVooInput', d], ['dataIdaVoo', ida], ['dataVoltaVoo', volta],
    ['origemSuperInput', o], ['destSuperInput', d], ['dataCheckinSuper', ida], ['dataCheckoutSuper', volta]];
    for (var i = 0; i < m.length; i++) { var el = document.getElementById(m[i][0]); if (el) el.value = m[i][1]; }

    try {
      if (typeof window.executarBuscaVoosMundial === 'function') window.executarBuscaVoosMundial(o, d, ida, volta);
      else if (typeof window.executarFiltroPorDestino === 'function') window.executarFiltroPorDestino(d, ida, volta, o);
    } catch (e) { console.warn('busca:', e); }

    // o motor renderiza async: encaixa agora e observa até aparecer
    encaixar(d);
    var tent = 0;
    var timer = setInterval(function () {
      encaixar(d);
      if (++tent > 20 || document.getElementById('ptvBoxV23')) { /* segue observando mais um pouco */ }
      if (tent > 25) clearInterval(timer);
      b.disabled = false; b.innerHTML = 'Buscar';
    }, 400);
    setTimeout(function () { b.disabled = false; b.innerHTML = 'Buscar'; }, 2500);

    document.getElementById('bvResultados').scrollIntoView({ behavior: 'smooth', block: 'start' });
    trilha('busca_viva', d);
  }

  var MENU = [
    { t: '✈️ Passagens Aéreas', href: '#busca', busca: true },
    { t: '🏠 Início', href: 'index.html' },
    { t: '🏨 Hospedagens (43)', href: 'hospedagens.html' },
    { t: '🎟️ Atrações & Ingressos (32)', href: 'atracoes.html' },
    { t: '🍽️ Gastronomia & Experiências', href: 'gastronomia.html' },
    { t: '🚗 Aluguel de Carros', href: 'index.html#secaoCarros' }
  ];

  function paginaAtual() {
    var p = (location.pathname || '').toLowerCase();
    if (p.indexOf('hospedagens') !== -1) return 'hospedagens.html';
    if (p.indexOf('atracoes') !== -1) return 'atracoes.html';
    if (p.indexOf('gastronomia') !== -1) return 'gastronomia.html';
    if (p === '/' || p.indexOf('index') !== -1 || p === '') return 'index.html';
    return '';
  }

  function montarMenu() {
    var header = document.querySelector('header');
    if (!header) return;
    var atual = paginaAtual();
    var nav = document.createElement('nav');
    nav.className = 'bv-topnav';
    nav.setAttribute('aria-label', 'Menu principal');
    var html = '';
    for (var i = 0; i < MENU.length; i++) {
      var it = MENU[i];
      if (it.busca) {
        html += '<button type="button" class="bv-nav-busca">' + it.t + '</button>';
      } else {
        var alvo = it.href.split('#')[0];
        var ativo = alvo && alvo === atual ? ' class="ativo" aria-current="page"' : '';
        html += '<a href="' + it.href + '"' + ativo + '>' + it.t + '</a>';
      }
    }
    nav.innerHTML = html;
    var antigo = document.querySelector('.pilares-navegacao-wrap');
    if (antigo && antigo.parentNode) antigo.parentNode.removeChild(antigo);
    header.appendChild(nav);
    var btn = nav.querySelector('.bv-nav-busca');
    if (btn) btn.addEventListener('click', function () {
      var host = document.getElementById('bv-busca');
      if (host) host.scrollIntoView({ behavior: 'smooth', block: 'center' });
      var d = document.getElementById('bvDest');
      if (d) d.focus();
    });
  }

  function iniciar() {
    montarMenu();
    var host = document.getElementById('bv-busca');
    if (!host) return;
    est();
    var dl = '<datalist id="bvDestinos">' + DESTINOS.map(function (x) { return '<option value="' + x + '">'; }).join('') + '</datalist>';
    host.innerHTML = dl
      + '<div class="bv-bar">'
      + '<div class="bv-col bv-o"><label>Origem</label><input id="bvOrig" list="bvDestinos" placeholder="De onde você sai?" value="Belém (BEL), PA"></div>'
      + '<div class="bv-col bv-d"><label>Destino</label><input id="bvDest" list="bvDestinos" placeholder="Para onde você vai? (Roma, Gramado, Salvador...)" autocomplete="off"></div>'
      + '<div class="bv-col bv-dt"><label>Ida</label><input id="bvIda" type="date"></div>'
      + '<div class="bv-col bv-dt"><label>Volta (opcional)</label><input id="bvVolta" type="date"></div>'
      + '<button type="button" class="bv-btn" id="bvBtn">Buscar</button>'
      + '</div>'
      + '<div id="bvResultados" aria-live="polite"></div>';

    document.getElementById('bvBtn').addEventListener('click', buscar);
    var campos = ['bvOrig', 'bvDest', 'bvIda', 'bvVolta'];
    for (var i = 0; i < campos.length; i++) {
      document.getElementById(campos[i]).addEventListener('keydown', function (e) { if (e.key === 'Enter') buscar(); });
    }
    // datas padrão: ida em 30 dias, volta em 37
    var hoje = new Date();
    var f = function (n) { var x = new Date(hoje.getTime() + n * 864e5); return x.toISOString().slice(0, 10); };
    document.getElementById('bvIda').value = f(30);
    document.getElementById('bvVolta').value = f(37);

    // compatibilidade: qualquer botão antigo que chamava alternarModo cai aqui
    window.alternarModo = function (modo) {
      var d = document.getElementById('bvDest');
      if (modo === 'voos' && document.getElementById('destVooInput') && document.getElementById('destVooInput').value) {
        d.value = document.getElementById('destVooInput').value;
      }
      host.scrollIntoView({ behavior: 'smooth', block: 'center' });
      d.focus();
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
