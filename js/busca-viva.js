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
    + '#bv-busca .bv-col{position:relative}'
    + '#bv-busca .bv-sug{position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:40;background:var(--card,#fff);border:1px solid rgba(15,23,42,.12);border-radius:12px;box-shadow:0 12px 28px rgba(15,23,42,.16);padding:6px;max-height:min(264px,50vh);overflow:auto;-webkit-overflow-scrolling:touch}'
    + '#bv-busca .bv-sug[hidden]{display:none}'
    + '#bv-busca .bv-sug button{display:block;width:100%;text-align:left;padding:11px 12px;border:0;background:none;border-radius:8px;font-family:inherit;font-size:14px;font-weight:600;color:var(--texto,#1c1917);cursor:pointer}'
    + '#bv-busca .bv-sug button:hover,#bv-busca .bv-sug button.sel{background:rgba(2,132,199,.08)}'
    + '#bv-busca .bv-sug button b{font-weight:800;color:var(--acento,#0284c7)}'
    + '#bv-busca .bv-col.bv-o{flex:1.2}#bv-busca .bv-col.bv-d{flex:1.5}#bv-busca .bv-col.bv-dt{flex:.9;min-width:130px}'
    + '#bv-busca label{font-size:11px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--texto-sub,#64748b)}'
    + '#bv-busca input{width:100%;border:1px solid var(--card-borda,#e5ebf2);background:var(--bg2,#f8fafc);color:var(--texto,#0f172a);border-radius:12px;padding:12px 13px;font-size:14px;font-weight:600;font-family:inherit}'
    + '#bv-busca input:focus{outline:2px solid rgba(var(--acento-rgb,2,132,199),.35);border-color:var(--acento,#0284c7)}'
    + '#bv-busca .bv-btn{text-transform:uppercase;letter-spacing:.07em;display:inline-flex;align-items:center;justify-content:center;gap:9px;border:none;cursor:pointer;border-radius:14px;padding:15px 26px;font-size:15px;font-weight:800;font-family:inherit;color:#fff;background:linear-gradient(135deg,#0284c7 0%,#0369a1 100%);box-shadow:0 10px 24px rgba(2,132,199,.32);white-space:nowrap}'
    + '#bv-busca .bv-btn:hover{filter:brightness(1.06)}#bv-busca .bv-btn:disabled{opacity:.6;cursor:progress}'
    + '#bv-busca .bv-hint{margin:10px 4px 0;font-size:12.5px;color:var(--texto-sub,#64748b)}'
    + '#bvResultados{margin-top:20px;display:flex;flex-direction:column;gap:20px}'
    + '.bv-sec{background:var(--card,#fff);border:1px solid var(--card-borda,#e5ebf2);border-radius:18px;padding:18px 20px;box-shadow:0 10px 26px rgba(0,0,0,.05)}'
    + '.bv-sec-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}'
    + '.bv-sec-head h3{margin:0;font-family:\'Newsreader\',serif;font-size:20px;color:var(--texto,#0f172a);display:flex;align-items:center;gap:9px}'
    + '.bv-ver{font-size:12.5px;font-weight:800;color:var(--acento,#0284c7);text-decoration:none;white-space:nowrap}'
    + '.bv-ver:hover{text-decoration:underline}'
    + '.bv-row{display:flex;gap:10px;overflow-x:auto;overflow-y:hidden;padding:2px 2px 8px;scrollbar-width:thin}'
    + '.bv-row>.bv-chip{flex:0 0 245px}'
    + '.bv-row>.bv-hotel{flex:0 0 215px}'
    + '.bv-toggle{margin-top:2px;border:1px dashed var(--card-borda,#cbd5e1);background:none;color:var(--acento,#0284c7);font-weight:800;font-size:12.5px;font-family:inherit;border-radius:10px;padding:8px 14px;cursor:pointer}'
    + '.bv-toggle:hover{border-style:solid;background:rgba(var(--acento-rgb,2,132,199),.06)}'
    + '.bv-sec-head h3 span.bv-num{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:rgba(var(--acento-rgb,2,132,199),.12);color:var(--acento,#0284c7);font-size:13px;font-weight:800;font-family:inherit}'
    + '.bv-sec>p.bv-sub{margin:3px 0 12px;font-size:12.5px;color:var(--texto-sub,#64748b)}'
    + '#bvPassagens .ptv-card{display:block}'
    + '#bvPassagens .ptv-tab-cap{margin:16px 0 6px;font-size:11.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--texto-sub,#64748b)}'
    + '#bvPassagens .ptv-tab{width:100%;border-collapse:collapse;font-size:13px}'
    + '#bvPassagens .ptv-tab td{padding:11px 8px;border-bottom:1px solid var(--card-borda,#eef2f6);color:var(--texto,#0f172a);white-space:nowrap}'
    + '#bvPassagens .ptv-tab tr:hover td{background:rgba(var(--acento-rgb,2,132,199),.05)}'
    + '#bvPassagens .ptv-tab .p{font-weight:800;color:var(--acento,#0284c7);font-size:14px}'
    + '#bvPassagens .ptv-tab a{font-weight:800;color:var(--acento,#0284c7);text-decoration:none}'
    + '#bvPassagens .ptv-tr-top td{background:rgba(21,128,61,.06)}'
    + '#bvPassagens .ptv-tab td.al{text-align:right;padding-right:0}'
    + '#bvPassagens .ptv-alerta{scroll-margin-top:90px}'
    + '#bvPassagens .ptv-al{border:1px solid var(--card-borda,#e5ebf2);background:var(--card,#fff);color:var(--acento,#0284c7);border-radius:9px;padding:6px 10px;font-size:11px;font-weight:800;font-family:inherit;cursor:pointer;white-space:nowrap}'
    + '#bvPassagens .ptv-al:hover{background:rgba(var(--acento-rgb,2,132,199),.08);border-color:var(--acento,#0284c7)}'
    + '#bvPassagens .ptv-tr-top .p{color:var(--verde,#15803d)}'
    + '#bvPassagens .ptv-alerta{display:grid;grid-template-columns:1fr auto;gap:10px 16px;align-items:center;margin:16px 0 0;padding:14px 16px;border:1px solid var(--card-borda,#e5ebf2);border-radius:16px;background:linear-gradient(180deg,rgba(var(--acento-rgb,2,132,199),.05),transparent)}'
    + '#bvPassagens .ptv-alerta-txt b{display:block;font-size:13.5px;color:var(--texto,#0f172a)}'
    + '#bvPassagens .ptv-alerta-txt span{font-size:12px;color:var(--texto-sub,#64748b);line-height:1.4}'
    + '#bvPassagens .ptv-alerta-campos{display:flex;gap:8px;flex-wrap:wrap;grid-column:1/-1}'
    + '#bvPassagens .ptv-alerta-campos input{flex:1 1 150px;min-width:0;border:1px solid var(--card-borda,#e5ebf2);background:var(--card,#fff);color:var(--texto,#0f172a);border-radius:11px;padding:11px 13px;font-size:13px;font-family:inherit}'
    + '#bvPassagens .ptv-alerta-campos button{flex:0 0 auto;border:none;border-radius:11px;padding:11px 22px;background:var(--acento,#0284c7);color:#fff;font-weight:800;font-size:13px;font-family:inherit;cursor:pointer}'
    + '#bvPassagens .ptv-alerta-msg{grid-column:1/-1;font-size:12px;color:var(--texto-sub,#64748b)}'
    + '@media(max-width:620px){#bvPassagens .ptv-alerta{grid-template-columns:1fr}}'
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
    + '#bvPassagens .ptv-mais-tit,#bvPassagens .ptv-servicos{display:none!important}'
    + '#secRotasHome{display:none!important}'
    + 'header,header .wrap.nav{height:auto!important;max-height:none!important}'
    + '.bv-topnav{order:9;flex:0 0 100%;position:relative;z-index:6;background:var(--bg,#fff);box-shadow:0 1px 0 rgba(15,23,42,.04);width:100%;display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:14px;padding:10px 0 2px;border-top:1px solid var(--card-borda,#e5ebf2)}'
    + 'header .dir{order:3!important;margin-left:auto!important;display:flex!important;align-items:center!important;gap:8px!important;position:static!important}'
    + 'header #btn-tema{width:34px;height:34px;padding:0;border-radius:50%;border:1px solid rgba(15,23,42,.12);background:var(--card,#fff);color:inherit;font-size:15px;line-height:1;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 1px 2px rgba(15,23,42,.06)}'
    + 'header #btn-tema:hover{border-color:var(--marca,#b45309)}'
    + '.bv-topnav .bv-cnt{font-style:normal;opacity:.6;font-weight:700}'
    + '.bv-topnav a,.bv-topnav button{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;border:1px solid var(--card-borda,#e5ebf2);background:var(--bg2,#f8fafc);color:var(--texto,#0f172a);border-radius:999px;padding:8px 14px;font-size:13px;font-weight:700;font-family:inherit;text-decoration:none;cursor:pointer;transition:.15s}'
    + '.bv-topnav a:hover,.bv-topnav button:hover{border-color:var(--acento,#0284c7);color:var(--acento,#0284c7)}'
    + '.bv-topnav a.ativo,.bv-topnav a[aria-current=page]{background:var(--acento,#0284c7);border-color:var(--acento,#0284c7);color:#fff}'
    + '.bv-topnav .bv-nav-busca{background:rgba(var(--acento-rgb,2,132,199),.12);border-color:rgba(var(--acento-rgb,2,132,199),.3);color:var(--acento,#0284c7);font-weight:800}'
    + '#bvCalendario.bv-cal{margin:14px auto 8px;max-width:680px;border:1px solid var(--card-borda,#e5ebf2);border-radius:16px;padding:12px 14px;background:var(--bg2,#f8fafc)}'
    + '.bv-cal-top{display:flex;align-items:center;justify-content:space-between;margin:0 auto 8px;max-width:100%}'
    + '.bv-cal-top b{font-size:13px;text-transform:capitalize;color:var(--texto,#0f172a)}'
    + '.bv-cal-nav{border:1px solid var(--card-borda,#e5ebf2);background:var(--card,#fff);border-radius:9px;width:30px;height:30px;cursor:pointer;font-size:16px;line-height:1;color:var(--texto,#0f172a);font-family:inherit}'
    + '.bv-cal-nav:disabled{opacity:.35;cursor:default}'
    + '.bv-cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}'
    + '.bv-cal-grid>span{font-size:10px;font-weight:800;color:var(--texto-sub,#64748b);text-align:center;padding-bottom:6px}'
    + '.bv-cal-grid>i{display:block;height:46px}'
    + '.bv-cal-dia{border:1px solid transparent;background:var(--card,#fff);border-radius:9px;height:46px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;cursor:pointer;font-family:inherit;color:var(--texto,#0f172a);padding:0;transition:.12s}'
    + '.bv-cal-dia span{font-size:12px;font-weight:700;line-height:1.15}'
    + '.bv-cal-dia em{font-style:normal;font-size:10px;font-weight:800;color:var(--verde,#15803d);line-height:1.15}'
    + '.bv-cal-dia.tem:hover{border-color:var(--acento,#0284c7);transform:translateY(-1px)}'
    + '.bv-cal-dia.sem{opacity:.45;cursor:default;background:transparent;border-color:transparent}'
    + '.bv-cal-dia.menor{background:rgba(21,128,61,.1);border-color:rgba(21,128,61,.35)}'
    + '.bv-cal-dia.sel{outline:2px solid var(--acento,#0284c7);outline-offset:1px}'
    + '.bv-cal-pe{margin:8px auto 0;font-size:10.5px;color:var(--texto-sub,#64748b)}'
    + '.bv-cal-vazio{font-size:12px;color:var(--texto-sub,#64748b)}'
    + '@media(max-width:820px){'
    + 'header .wrap.nav{padding:10px 14px!important;flex-wrap:wrap!important;gap:0!important;align-items:center!important}'
    + 'header .logo{order:1!important;flex:1 1 auto!important;min-width:0;flex-direction:column!important;align-items:flex-start!important;gap:3px!important}'
    + 'header .logo img{width:30px!important;height:30px!important}'
    + 'header .logo span{display:block!important;line-height:1!important}'
    + 'header .logo b,header .logo em{font-size:10px!important;letter-spacing:.04em!important}'
    + 'header .logo small{display:none!important}'
    + 'header .dir{order:2!important;flex:0 0 auto!important;gap:6px!important;margin-left:auto!important}'
    + 'header .dir .site-link,header .dir a.link{display:none!important}'
    + 'header #btn-tema{width:36px!important;height:36px!important;font-size:15px!important;border-radius:50%!important;padding:0!important}'
    + 'header .bv-topnav{order:9!important;flex:0 0 100%!important;width:auto!important;margin:10px -14px 0!important;padding:10px 14px 4px!important;gap:6px!important;flex-wrap:nowrap!important;overflow-x:auto!important;overflow-y:hidden!important;scrollbar-width:none!important;box-shadow:none!important;border-top:1px solid var(--linha,#eee7dc)!important;border-radius:0!important}'
    + 'header .bv-topnav::-webkit-scrollbar{display:none!important}'
    + 'header .bv-topnav a{flex:0 0 auto!important;font-size:11.5px!important;padding:6px 11px!important;gap:4px!important;background:var(--card,#fff)!important;background-image:none!important;border:1px solid var(--linha,#e8e2d9)!important;border-radius:999px!important;color:var(--texto,#1c1917)!important;font-weight:700!important;box-shadow:none!important}'
    + 'header .bv-topnav .bv-cnt{display:none!important}'
    + 'header .bv-topnav a.ativo,header .bv-topnav a[aria-current=page]{background:var(--marca,#b45309)!important;background-image:none!important;border-color:transparent!important;color:#fff!important}'
    + 'body .luxe-hero{padding:22px 16px 8px!important}'
    + 'body .luxe-title{font-size:26px!important;line-height:1.25!important;letter-spacing:-.01em!important;margin-bottom:8px!important}'
    + 'body .luxe-title br{display:none!important}'
    + 'body .luxe-title em{display:block!important;font-size:23px!important;margin-top:3px}'
    + 'body .luxe-sub{font-size:12.5px!important;line-height:1.55!important;margin:0 auto!important;max-width:36ch}'
    + '#bv-busca{margin:16px auto 0!important}'
    + '#bv-busca .bv-bar{display:grid!important;grid-template-columns:1fr 1fr!important;gap:10px!important;padding:14px!important;border-radius:18px!important}'
    + '#bv-busca .bv-col{padding:0!important;background:none!important;border:none!important;min-width:0!important}'
    + '#bv-busca .bv-col.bv-o,#bv-busca .bv-col.bv-d{grid-column:1/-1!important;flex:none!important}'
    + '#bv-busca .bv-col.bv-dt{flex:none!important}'
    + '#bv-busca label{font-size:9.5px!important;letter-spacing:.08em!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}'
    + '#bv-busca input{font-size:15px!important;padding:12px!important;min-width:0!important;width:100%!important}'
    + '#bv-busca .bv-col.bv-dt input{font-size:14px!important;padding:12px 9px!important}'
    + '#bv-busca .bv-btn{grid-column:1/-1!important;width:100%!important;padding:15px!important;margin:2px 0 0!important}'
    + '#bv-busca .bv-opc{display:none!important}'
    + '.bv-sec{padding:15px 15px 17px!important;border-radius:16px!important}'
    + '.bv-sec-head h3{font-size:17px!important;gap:7px!important}'
    + '.bv-sec>p.bv-sub{font-size:11.5px!important}'
    + '.bv-ver{font-size:11px!important}'
    + '.bv-row{padding:2px 0 6px!important}'
    + '.bv-row>.bv-chip{flex:0 0 76vw!important}'
    + '.bv-row>.bv-hotel{flex:0 0 62vw!important}'
    + '#bvPassagens .ptv-tab{font-size:12px!important}'
    + '#bvPassagens .ptv-tab td{padding:9px 6px!important}'
    + '#bvPassagens .ptv-tab td:nth-child(3){display:none!important}'
    + '#bvPassagens .ptv-tab .p{font-size:13px!important}'
    + '#bvCalendario.bv-cal{padding:10px 10px 12px!important;border-radius:14px!important}'
    + '.bv-cal-dia{height:42px!important}.bv-cal-dia em{font-size:8.5px!important}'
    + '.bv-cal-grid>i{height:42px!important}'
    + '}';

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
      + secao(1, '✈️', 'Passagens aéreas', 'Menor tarifa registrada agora — o botão abre a mesma oferta.', '<div id="bvPassagens"></div>', '#bvAlerta', '📬 Alerta de preço')
      + secao(2, '🏨', 'Hotéis em ' + d, 'Curadoria própria e Booking com cancelamento grátis.', '<div class="bv-row" id="bvHoteis"></div>', 'hospedagens.html', 'Ver hospedagens')
      + secao(3, '🎟️', 'Atrações em ' + d, 'Ingressos, tours e experiências com guia local.', linha(d, 'atr'), 'atracoes.html', 'Ver atrações')
      + secao(4, '🧳', 'Fechando a viagem', 'Carro, internet e seguro com desconto de parceiro.', linha(d, 'fim'), '', '');
    ligarTracking();
    return d;
  }

  /* uma linha de opções + "ver mais" que expande sem sair da página */
  function linha(d, tipo) {
    var principal = [], extra = '';
    if (tipo === 'atr') {
      principal = [
        chip('🎟️', 'Passeios e ingressos', 'Viator · ' + d, viator(d + ' passeios')),
        chip('🍽️', 'Food tour', 'Gastronomia com guia', viator(d + ' food tour')),
        chip('🎫', 'Sem fila', 'Museus e monumentos', viator(d + ' ingressos sem fila')),
        chip('🏛️', 'City tour', 'Panorâmico de ' + d, viator(d + ' city tour'))
      ];
      extra = '<div class="bv-row bv-mais" hidden id="bvMaisAtr">'
        + chip('🕰️', 'Museus e história', d, viator(d + ' museus'))
        + chip('🚐', 'Transfer do aeroporto', 'Chegada sem táxi', viator(d + ' transfer aeroporto'))
        + chip('🌄', 'Bate-volta', 'Um dia fora da cidade', viator(d + ' day trip'))
        + chip('🚶', 'Walking tour grátis', 'Pague o que quiser', viator(d + ' free walking tour'))
        + '</div><button type="button" class="bv-toggle" data-alvo="bvMaisAtr">＋ ver mais opções</button>';
    } else {
      principal = [
        chip('🚗', 'Aluguel de carros', 'Rentcars · comparador', awin(AFF.rentMid, 'https://www.rentcars.com/pt-br/')),
        chip('📶', 'eSIM 5G', 'Internet em 180+ países', awin(AFF.esimMid, 'https://esimprime.com/')),
        chip('🛡️', 'Seguro viagem', 'Melhor Seguro', awin(AFF.seguroMid, 'https://www.melhorseguro.com.br/'))
      ];
      extra = '<div class="bv-row bv-mais" hidden id="bvMaisFim">'
        + chip('🎒', 'Pacotes de viagem', 'Decolar · aéreo + hotel', awin('102459', 'https://www.decolar.com/pacotes/'))
        + chip('🚙', 'Localiza', 'Retirada no aeroporto', awin('106065', 'https://www.localiza.com/brasil/pt-br'))
        + chip('🚗', 'Unidas', 'Tarifas no Brasil', awin('70066', 'https://www.unidas.com.br/'))
        + chip('📱', 'eSIM Europa', '30 dias de dados', awin(AFF.esimMid, 'https://esimprime.com/'))
        + '</div><button type="button" class="bv-toggle" data-alvo="bvMaisFim">＋ ver mais opções</button>';
    }
    var html = '';
    for (var i = 0; i < principal.length; i++) html += principal[i];
    return html + extra;
  }

  function secao(n, ico, tit, sub, inner, verHref, verTxt) {
    var ver = (verHref && verTxt) ? '<a class="bv-ver" href="' + verHref + '">' + verTxt + ' →</a>' : '';
    return '<div class="bv-sec"><div class="bv-sec-head"><h3><span class="bv-num">' + n + '</span>' + ico + ' ' + tit + '</h3>' + ver + '</div>'
      + '<p class="bv-sub">' + sub + '</p>' + inner + '</div>';
  }
  function chip(ico, tit, sub, href) {
    return '<a class="bv-chip" href="' + href + '" target="_blank" rel="noopener sponsored"><span class="bv-ico">' + ico + '</span><div><b>' + tit + '</b><small>' + sub + '</small></div></a>';
  }
  function ligarTracking() {
    var as = document.querySelectorAll('#bvResultados a[data-bv],#bvResultados .bv-chip,#bvResultados .bv-hotel a');
    for (var i = 0; i < as.length; i++) {
      if (as[i].__bv) continue; as[i].__bv = 1;
      as[i].addEventListener('click', function () { trilha(this.getAttribute('data-bv') || this.textContent.trim()); });
    }
    ligarAlertas();

    var tg = document.querySelectorAll('#bvResultados .bv-toggle');
    for (var k = 0; k < tg.length; k++) {
      if (tg[k].__bv) continue; tg[k].__bv = 1;
      tg[k].addEventListener('click', function () {
        var alvo = document.getElementById(this.getAttribute('data-alvo'));
        if (!alvo) return;
        var aberto = !alvo.hasAttribute('hidden') ? false : true;
        if (aberto) alvo.removeAttribute('hidden'); else alvo.setAttribute('hidden', '');
        this.innerHTML = aberto ? '－ ver menos' : '＋ ver mais opções';
      });
    }
  }


  /* tema claro/escuro (o botão do header não tinha handler nestas páginas) */
  (function tema() {
    var btn = document.getElementById('btn-tema');
    if (!btn) return;
    function ler() {
      var c = document.cookie.match(/(?:^|;\s*)pt_tema=(claro|escuro)/);
      return c ? c[1] : (document.documentElement.getAttribute('data-tema') || 'claro');
    }
    function aplicar(t) {
      document.documentElement.setAttribute('data-tema', t);
      document.cookie = 'pt_tema=' + t + '; path=/; max-age=31536000';
      btn.textContent = t === 'escuro' ? '☀️' : '🌙';
      btn.title = t === 'escuro' ? 'Ativar tema claro' : 'Ativar tema escuro';
    }
    aplicar(ler());
    btn.addEventListener('click', function () {
      aplicar(document.documentElement.getAttribute('data-tema') === 'escuro' ? 'claro' : 'escuro');
    });
  })();

  /* botão de alerta em cada oferta: leva ao formulário já com data e preço-alvo */
  function ligarAlertas() {
    var f0 = document.querySelector('#bvPassagens form.ptv-alerta');
    if (f0 && !f0.id) f0.id = 'bvAlerta';
    var botoes = document.querySelectorAll('#bvPassagens .ptv-al');
    for (var i = 0; i < botoes.length; i++) {
      if (botoes[i].__bv) continue; botoes[i].__bv = 1;
      botoes[i].addEventListener('click', function (ev) {
        ev.preventDefault();
        var f = document.querySelector('#bvPassagens form.ptv-alerta');
        if (!f) return;
        if (!f.id) f.id = 'bvAlerta';
        var ida = this.getAttribute('data-ida'), volta = this.getAttribute('data-volta');
        var preco = parseInt(this.getAttribute('data-preco'), 10) || 0;
        f.setAttribute('data-ida', ida);
        f.setAttribute('data-volta', volta || '');
        var alvo = f.querySelector('input[name=alvo]');
        if (alvo && preco) alvo.value = String(Math.max(50, Math.round(preco * 0.95 / 10) * 10));
        var msg = f.querySelector('.ptv-alerta-msg');
        if (msg && !msg.classList.contains('ok')) {
          msg.className = 'ptv-alerta-msg ok';
          msg.textContent = 'Alerta para ' + dataBR(ida) + (volta ? ' → ' + dataBR(volta) : '') +
            ' abaixo de R$ ' + (alvo ? alvo.value : preco) + '. Confirme o e-mail abaixo.';
        }
        f.scrollIntoView({ behavior: 'smooth', block: 'center' });
        var em = f.querySelector('input[name=email]');
        if (em) setTimeout(function () { em.focus(); }, 350);
      });
    }
  }

  function dataBR(iso) {
    var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? m[3] + '/' + m[2] : (iso || '');
  }

  /* ---------- calendário de preços do mês (estilo Google Voos) ---------- */
  var PRECOS_CACHE = null, PRECOS_PEDIDO = false, CAL_ESTADO = { mes: null, mesas: [], rota: null, idd: '' };

  function carregarPrecos(cb) {
    if (PRECOS_CACHE) { cb(PRECOS_CACHE); return; }
    fetch('dados/precos.json?t=' + Date.now())
      .then(function (r) { return r.json(); })
      .then(function (j) { PRECOS_CACHE = (j && j.rotas) || {}; cb(PRECOS_CACHE); })
      .catch(function () { PRECOS_CACHE = {}; cb(PRECOS_CACHE); });
  }
  function iata(txt) {
    if (!txt) return '';
    if (typeof window.resolverIATA === 'function') return (window.resolverIATA(txt) || '').toUpperCase();
    var m = String(txt).match(/\(([A-Z]{3})\)/);
    return m ? m[1] : '';
  }
  function mmKey(s) { return String(s || '').slice(0, 7); }
  function nomeMes(k) {
    var m = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    var y = k.slice(0, 4), n = parseInt(k.slice(5, 7), 10) - 1;
    return m[n] + ' de ' + y;
  }
  function brlCurto(v) { return v ? 'R$ ' + String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : ''; }

  function semAc(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  }
  /* o coletor guarda a rota pelo aeroporto (BEL-GRU); a busca traz a cidade (SAO).
     então tenta o código exato e cai para o nome do destino. */
  function acharRota(rotas, oi, di, nomeDest) {
    if (!oi) return null;
    var exata = rotas[oi + '-' + di];
    if (exata && exata.ofertas && exata.ofertas.length) return exata;
    var alvo = semAc(nomeDest), achou = null;
    for (var k in rotas) {
      var r = rotas[k];
      if (!r || r.o !== oi || !r.ofertas || !r.ofertas.length) continue;
      if (r.d === di || semAc(r.nome) === alvo) {
        if (!achou || r.ofertas.length > achou.ofertas.length) achou = r;
      }
    }
    return achou || exata || null;
  }

  function precoPorDia(ofertas) {
    var mapa = {};
    for (var i = 0; i < ofertas.length; i++) {
      var o = ofertas[i]; if (!o.preco || !o.ida) continue;
      if (!mapa[o.ida] || o.preco < mapa[o.ida].preco) mapa[o.ida] = o;
    }
    return mapa;
  }

  function montarCalendario(origem, destino, idaAtual) {
    var oi = iata(origem), di = iata(destino);
    var chave = oi + '-' + di;
    carregarPrecos(function (rotas) {
      var rota = acharRota(rotas, oi, di, cidade(destino));
      var alvo = document.querySelector('#bvPassagens .ptv-datas');
      var velho = document.getElementById('bvCalendario');
      if (velho) velho.parentNode.removeChild(velho);
      if (!alvo) return;
      var box = document.createElement('div');
      box.id = 'bvCalendario';
      box.className = 'bv-cal';
      if (!rota || !rota.ofertas || !rota.ofertas.length) {
        box.innerHTML = '<div class="bv-cal-vazio">Ainda não temos preços registrados para ' + oi + ' → ' + di +
          '. Use as datas acima para ver o valor atual no parceiro.</div>';
        alvo.parentNode.insertBefore(box, alvo.nextSibling);
        return;
      }
      var mapa = precoPorDia(rota.ofertas);
      var meses = [];
      for (var k in mapa) { var m = mmKey(k); if (meses.indexOf(m) === -1) meses.push(m); }
      meses.sort();
      CAL_ESTADO.meses = meses; CAL_ESTADO.mapa = mapa; CAL_ESTADO.rota = (rota.o && rota.d) ? rota.o + '-' + rota.d : chave;
      CAL_ESTADO.idd = idaAtual || (meses.length ? meses[0] + '-01' : '');
      if (!CAL_ESTADO.mes || meses.indexOf(CAL_ESTADO.mes) === -1) {
        var mm = mmKey(idaAtual || '');
        CAL_ESTADO.mes = meses.indexOf(mm) !== -1 ? mm : meses[0];
      }
      box.innerHTML = desenharCal(rota);
      alvo.parentNode.insertBefore(box, alvo.nextSibling);
      ligarCal();
    });
  }

  function desenharCal(rota) {
    var mes = CAL_ESTADO.mes, mapa = CAL_ESTADO.mapa, meses = CAL_ESTADO.meses;
    var idx = meses.indexOf(mes);
    var ano = parseInt(mes.slice(0, 4), 10), mnum = parseInt(mes.slice(5, 7), 10);
    var primeiro = new Date(ano, mnum - 1, 1), dias = new Date(ano, mnum, 0).getDate();
    var vazio = primeiro.getDay();
    var html = '<div class="bv-cal-top">'
      + '<button type="button" class="bv-cal-nav" data-dir="-1"' + (idx <= 0 ? ' disabled' : '') + '>‹</button>'
      + '<b>' + nomeMes(mes) + '</b>'
      + '<button type="button" class="bv-cal-nav" data-dir="1"' + (idx >= meses.length - 1 ? ' disabled' : '') + '>›</button>'
      + '</div><div class="bv-cal-grid"><span>D</span><span>S</span><span>T</span><span>Q</span><span>Q</span><span>S</span><span>S</span>';
    for (var v = 0; v < vazio; v++) html += '<i></i>';
    var minMes = null;
    for (var d in mapa) if (mmKey(d) === mes && (minMes === null || mapa[d].preco < minMes)) minMes = mapa[d].preco;
    for (var dia = 1; dia <= dias; dia++) {
      var iso = mes + '-' + (dia < 10 ? '0' + dia : dia);
      var of = mapa[iso];
      var cls = 'bv-cal-dia' + (of ? ' tem' : ' sem') + (of && of.preco === minMes ? ' menor' : '') + (iso === CAL_ESTADO.idd ? ' sel' : '');
      html += '<button type="button" class="' + cls + '" data-dia="' + iso + '"' + (of ? '' : ' disabled') + '>'
        + '<span>' + dia + '</span>' + (of ? '<em>' + brlCurto(of.preco) + '</em>' : '') + '</button>';
    }
    html += '</div>';
    var at = (rota.atualizado || '').slice(0, 10);
    html += '<div class="bv-cal-pe">Preço de ida por pessoa, taxas inclusas · registrado em '
      + (at ? at.slice(8, 10) + '/' + at.slice(5, 7) : '—') + '. Toque em um dia para usar essa data.</div>';
    return html;
  }

  function ligarCal() {
    var box = document.getElementById('bvCalendario'); if (!box) return;
    var navs = box.querySelectorAll('.bv-cal-nav');
    for (var i = 0; i < navs.length; i++) {
      navs[i].addEventListener('click', function () {
        var i2 = CAL_ESTADO.meses.indexOf(CAL_ESTADO.mes) + parseInt(this.getAttribute('data-dir'), 10);
        if (i2 < 0 || i2 >= CAL_ESTADO.meses.length) return;
        CAL_ESTADO.mes = CAL_ESTADO.meses[i2];
        box.innerHTML = desenharCal({ atualizado: (PRECOS_CACHE[CAL_ESTADO.rota] || {}).atualizado });
        ligarCal();
      });
    }
    var dias = box.querySelectorAll('.bv-cal-dia.tem');
    for (var k = 0; k < dias.length; k++) {
      dias[k].addEventListener('click', function () {
        var iso = this.getAttribute('data-dia');
        var of = CAL_ESTADO.mapa[iso]; if (!of) return;
        CAL_ESTADO.idd = iso;
        var i1 = document.getElementById('bvIda'), i2v = document.getElementById('bvVolta');
        var noites = 7;
        if (i1.value && i2v.value) {
          var dd = (new Date(i2v.value) - new Date(i1.value)) / 864e5;
          if (dd > 0) noites = dd;
        }
        i1.value = iso;
        i2v.value = new Date(new Date(iso).getTime() + noites * 864e5).toISOString().slice(0, 10);
        buscar();
      });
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

    if (box && !document.getElementById('bvCalendario')) {
      var oI = document.getElementById('bvOrig'), dI = document.getElementById('bvDest'), idI = document.getElementById('bvIda');
      montarCalendario(oI ? oI.value : '', dI ? dI.value : dest, idI ? idI.value : '');
    }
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
      // sem hotel próprio: três atalhos de hospedagem no Booking (todos comissionados)
      var bk = function (extra) { return tp(AFF.pBooking, 'https://www.booking.com/searchresults.pt-br.html?ss=' + enc(d) + extra + '&label=pennertech-hotel'); };
      grade.innerHTML = chip('🏨', 'Hotéis 4★ e 5★', 'Melhores avaliações em ' + d, bk('&nflt=class%3D4'))
        + chip('🛏️', 'Pousadas e B&B', 'Charme e bom preço', bk('&nflt=ht_id%3D204'))
        + chip('🌴', 'Resorts e all-inclusive', 'Para descansar sem pensar', bk('&nflt=ht_id%3D206'))
        + chip('💎', 'Melhor custo-benefício', 'Ordenado por nota e preço', bk('&order=review_score_and_price'));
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
    { t: '🏨 Hospedagens <i class="bv-cnt">(43)</i>', href: 'hospedagens.html' },
    { t: '🎟️ Atrações & Ingressos <i class="bv-cnt">(32)</i>', href: 'atracoes.html' },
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
        var ativo = (it.href.indexOf('#') === -1 && it.href === atual) ? ' class="ativo" aria-current="page"' : '';
        html += '<a href="' + it.href + '"' + ativo + '>' + it.t + '</a>';
      }
    }
    nav.innerHTML = html;
    var antigo = document.querySelector('.pilares-navegacao-wrap');
    if (antigo && antigo.parentNode) antigo.parentNode.removeChild(antigo);
    var linha = header.querySelector('.wrap') || header;
    linha.appendChild(nav);
    var btn = nav.querySelector('.bv-nav-busca');
    if (btn) btn.addEventListener('click', function () {
      var host = document.getElementById('bv-busca');
      if (host) host.scrollIntoView({ behavior: 'smooth', block: 'center' });
      var d = document.getElementById('bvDest');
      if (d) d.focus();
    });
  }

  /* autocomplete próprio: funciona no celular, onde o <datalist> não abre */
  function ligarSugestoes(idInput, idBox) {
    var inp = document.getElementById(idInput), box = document.getElementById(idBox);
    if (!inp || !box) return;
    var itens = [], sel = -1;
    var norm = function (t) {
      return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    };
    function fechar() { box.hidden = true; box.innerHTML = ''; sel = -1; itens = []; }
    function marcar(i) {
      var bs = box.querySelectorAll('button');
      for (var k = 0; k < bs.length; k++) bs[k].classList.toggle('sel', k === i);
      sel = i;
    }
    function escolher(i) {
      if (!itens[i]) return;
      inp.value = itens[i];
      fechar();
    }
    function abrir() {
      var q = norm(inp.value.trim());
      if (q.length < 2) { fechar(); return; }
      var achados = [];
      for (var i = 0; i < DESTINOS.length && achados.length < 8; i++) {
        var d = DESTINOS[i], pos = norm(d).indexOf(q);
        if (pos > -1) achados.push({ t: d, p: pos, q: q.length });
      }
      // começa pelos que batem no início do nome
      achados.sort(function (a, b) { return (a.p - b.p) || a.t.length - b.t.length; });
      itens = achados.map(function (a) { return a.t; });
      if (!itens.length) { fechar(); return; }
      box.innerHTML = achados.slice(0, 8).map(function (a) {
        var t = a.t, ini = a.p, fim = a.p + a.q;
        return '<button type="button" data-i="' + itens.indexOf(t) + '">' +
          t.slice(0, ini) + '<b>' + t.slice(ini, fim) + '</b>' + t.slice(fim) + '</button>';
      }).join('');
      box.hidden = false;
      sel = -1;
    }
    inp.addEventListener('input', abrir);
    inp.addEventListener('focus', abrir);
    inp.addEventListener('keydown', function (e) {
      if (box.hidden) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); marcar(Math.min(itens.length - 1, sel + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); marcar(Math.max(0, sel - 1)); }
      else if (e.key === 'Enter' && sel > -1) { e.preventDefault(); e.stopPropagation(); escolher(sel); }
      else if (e.key === 'Escape') { fechar(); }
    }, true);
    box.addEventListener('pointerdown', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      e.preventDefault();
      escolher(parseInt(b.getAttribute('data-i'), 10));
    });
    document.addEventListener('click', function (e) {
      if (e.target !== inp && !box.contains(e.target)) fechar();
    });
  }

  function iniciar() {
    montarMenu();
    var host = document.getElementById('bv-busca');
    if (!host) return;
    est();
    host.innerHTML = ''
      + '<div class="bv-bar">'
      + '<div class="bv-col bv-o"><label>Origem</label><input id="bvOrig" placeholder="De onde você sai?" value="Belém (BEL), PA" autocomplete="off" autocapitalize="words" spellcheck="false"><div class="bv-sug" id="bvSugO" hidden></div></div>'
      + '<div class="bv-col bv-d"><label>Destino</label><input id="bvDest" placeholder="Cidade, aeroporto ou país" autocomplete="off" autocapitalize="words" spellcheck="false"><div class="bv-sug" id="bvSugD" hidden></div></div>'
      + '<div class="bv-col bv-dt"><label>Ida</label><input id="bvIda" type="date"></div>'
      + '<div class="bv-col bv-dt"><label>Volta <span class="bv-opc">(opcional)</span></label><input id="bvVolta" type="date"></div>'
      + '<button type="button" class="bv-btn" id="bvBtn">Buscar</button>'
      + '</div>'
      + '<div id="bvResultados" aria-live="polite"></div>';

    ligarSugestoes('bvOrig', 'bvSugO');
    ligarSugestoes('bvDest', 'bvSugD');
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
