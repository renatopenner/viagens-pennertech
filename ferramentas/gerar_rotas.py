# -*- coding: utf-8 -*-
"""
Gerador de páginas de rota — PennerTech Viagens (modelo v23)

Lê dados/precos.json (ofertas reais coletadas) + ferramentas/destinos_populares.json
e gera:
  rotas/<origem>-<destino>.html  — uma página indexável por rota com preço real
  rotas/index.html               — índice das rotas
  dados/rotas_publicadas.json    — mapa usado pelo motor de busca do site
  sitemap.xml                    — atualizado com as páginas novas

Regra de ouro: todo preço exibido vem da MESMA fonte que o botão ao lado abre
(link de tarifa do Aviasales ou busca Trip.com com a mesma data).
"""
import json
import os
import re
import unicodedata
from datetime import datetime, timedelta

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PRECOS = os.path.join(RAIZ, "dados", "precos.json")
SAIDA_DIR = os.path.join(RAIZ, "rotas")
INDICE = os.path.join(SAIDA_DIR, "index.html")
PUBLICADAS = os.path.join(RAIZ, "dados", "rotas_publicadas.json")
SITEMAP = os.path.join(RAIZ, "sitemap.xml")
BASE = "https://viagens.pennertech.com.br"

import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import afiliados as af  # noqa: E402

ORIGENS = {
    "BEL": "Belém", "GRU": "São Paulo", "CGH": "São Paulo", "VCP": "Campinas",
    "GIG": "Rio de Janeiro", "SDU": "Rio de Janeiro", "BSB": "Brasília",
    "SSA": "Salvador", "FOR": "Fortaleza", "REC": "Recife", "MAO": "Manaus",
    "POA": "Porto Alegre", "CWB": "Curitiba", "CNF": "Belo Horizonte",
    "VIX": "Vitória", "NAT": "Natal", "MCZ": "Maceió", "SLZ": "São Luís",
    "THE": "Teresina", "JPA": "João Pessoa", "AJU": "Aracaju", "FLN": "Florianópolis",
}

CIAS = {
    "G3": "GOL", "LA": "LATAM", "AD": "Azul", "TP": "TAP Air Portugal",
    "AF": "Air France", "KL": "KLM", "LH": "Lufthansa", "IB": "Iberia",
    "UX": "Air Europa", "AA": "American Airlines", "UA": "United", "DL": "Delta",
    "AC": "Air Canada", "EK": "Emirates", "QR": "Qatar Airways", "TK": "Turkish",
    "AZ": "ITA Airways", "LX": "SWISS", "BA": "British Airways", "VS": "Virgin Atlantic",
    "CM": "Copa Airlines", "AV": "Avianca", "AR": "Aerolíneas Argentinas",
    "H2": "Sky Airline", "JA": "JetSMART", "ET": "Ethiopian", "SQ": "Singapore Airlines",
    "CA": "Air China", "HZ": "Aurora", "2Z": "Voepass", "G9": "GOL", "P5": "Wingo",
}


def slug(txt):
    s = unicodedata.normalize("NFKD", txt or "").encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def brl(v):
    return "R$ " + format(int(v), ",").replace(",", ".")


def data_br(iso):
    if not iso or len(iso) < 10:
        return ""
    return "%s/%s" % (iso[8:10], iso[5:7])


def data_longa(iso):
    if not iso or len(iso) < 10:
        return ""
    return "%s/%s/%s" % (iso[8:10], iso[5:7], iso[:4])


def escalas_txt(o):
    e = o.get("escalas") or 0
    return "Direto" if e == 0 else ("1 escala" if e == 1 else "%d escalas" % e)


def duracao_txt(minutos):
    if not minutos:
        return ""
    return "%dh%02d" % (minutos // 60, minutos % 60)


ESTILO = """
.rot-wrap{max-width:1080px;margin:0 auto;padding:0 18px}
.rot-topo{border-bottom:1px solid var(--card-borda);background:var(--header-bg,var(--card));position:sticky;top:0;z-index:9}
.rot-topo .rot-wrap{display:flex;align-items:center;justify-content:space-between;height:62px;gap:14px}
.rot-logo{font-weight:800;font-size:1.05rem;color:var(--texto);text-decoration:none;letter-spacing:-.02em}
.rot-logo span{color:var(--acento)}
.rot-nav{display:flex;gap:16px;font-size:.88rem}
.rot-nav a{color:var(--texto-sub);text-decoration:none}
.rot-nav a:hover{color:var(--acento)}
.rot-main{padding:18px 0 60px}
.rot-faixa{position:relative;height:min(300px,42vw);min-height:190px;border-radius:18px;overflow:hidden;
 background-size:cover;background-position:center;margin-bottom:18px;display:flex;align-items:flex-end;
 box-shadow:0 10px 30px rgba(2,12,27,.18)}
.rot-faixa::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(2,12,27,.05) 0%,rgba(2,12,27,.55) 55%,rgba(2,12,27,.88) 100%)}
.rot-faixa-txt{position:relative;z-index:1;padding:22px 24px;color:#fff}
.rot-faixa-txt h1{color:#fff;margin:0 0 6px;font-size:clamp(1.5rem,3.4vw,2.2rem);letter-spacing:-.03em;line-height:1.15}
.rot-faixa-txt p{color:rgba(255,255,255,.88);margin:0;font-size:.9rem;max-width:60ch}
.rot-miga{font-size:.78rem;color:var(--texto-sub);margin-bottom:14px}
.rot-miga a{color:var(--texto-sub);text-decoration:none}
.rot-h1{font-size:clamp(1.6rem,3.6vw,2.3rem);line-height:1.15;letter-spacing:-.03em;color:var(--texto);margin-bottom:8px}
.rot-lead{color:var(--texto-corpo);font-size:1rem;max-width:70ch;margin-bottom:22px}
.rot-hero{background:var(--card);border:1px solid var(--card-borda);border-radius:18px;padding:22px;box-shadow:var(--sombra);display:grid;grid-template-columns:1.15fr .85fr;gap:22px;margin-bottom:26px}
.rot-preco-label{font-size:.74rem;text-transform:uppercase;letter-spacing:.09em;color:var(--texto-sub);font-weight:700}
.rot-preco{font-size:clamp(2rem,5vw,2.9rem);font-weight:800;color:var(--verde);letter-spacing:-.03em;line-height:1.05;margin:4px 0}
.rot-preco small{font-size:.8rem;font-weight:600;color:var(--texto-sub);letter-spacing:0}
.rot-meta{font-size:.86rem;color:var(--texto-corpo);display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:6px}
.rot-selos{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.rot-selo{font-size:.72rem;font-weight:700;padding:4px 9px;border-radius:999px;background:var(--chip-on-fundo);color:var(--chip-on-texto);border:1px solid var(--chip-on-borda)}
.rot-ctas{display:flex;flex-direction:column;gap:9px;justify-content:center}
.rot-btn{display:flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:0 18px;border-radius:12px;font-weight:700;font-size:.92rem;text-decoration:none;border:1px solid transparent;transition:.15s}
.rot-btn-prim{background:var(--btn);color:var(--btn-texto)}
.rot-btn-prim:hover{background:var(--btn-hover)}
.rot-btn-sec{background:transparent;color:var(--texto);border-color:var(--ghost-borda,var(--card-borda))}
.rot-btn-sec:hover{border-color:var(--acento);color:var(--acento)}
.rot-h2{font-size:1.12rem;letter-spacing:-.01em;color:var(--texto);margin:30px 0 12px;display:flex;align-items:center;gap:8px}
.rot-h2::before{content:"";width:4px;height:17px;border-radius:2px;background:var(--acento)}
.rot-tab{width:100%;border-collapse:separate;border-spacing:0;background:var(--card);border:1px solid var(--card-borda);border-radius:14px;overflow:hidden;font-size:.9rem}
.rot-tab th{text-align:left;font-size:.72rem;text-transform:uppercase;letter-spacing:.07em;color:var(--texto-sub);padding:11px 14px;background:var(--bg2);font-weight:700}
.rot-tab td{padding:11px 14px;border-top:1px solid var(--card-borda);color:var(--texto-corpo);vertical-align:middle}
.rot-tab tr:hover td{background:var(--bg2)}
.rot-tab .tp{font-weight:800;color:var(--verde);white-space:nowrap}
.rot-tab a{color:var(--acento);font-weight:700;text-decoration:none;white-space:nowrap}
.rot-meses{display:grid;grid-template-columns:repeat(auto-fit,minmax(128px,1fr));gap:10px}
.rot-mes{background:var(--card);border:1px solid var(--card-borda);border-radius:12px;padding:12px}
.rot-mes b{display:block;font-size:.74rem;text-transform:uppercase;letter-spacing:.06em;color:var(--texto-sub);margin-bottom:4px}
.rot-mes strong{font-size:1.1rem;color:var(--texto)}
.rot-rede{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px}
.rot-cart{background:var(--card);border:1px solid var(--card-borda);border-radius:14px;padding:16px;text-decoration:none;display:block;transition:.15s}
.rot-cart:hover{border-color:var(--acento);box-shadow:var(--sombra-hover)}
.rot-cart b{display:block;color:var(--texto);font-size:.95rem;margin-bottom:3px}
.rot-cart span{color:var(--texto-sub);font-size:.82rem}
.rot-faq{background:var(--card);border:1px solid var(--card-borda);border-radius:14px;padding:6px 18px}
.rot-faq details{border-bottom:1px solid var(--card-borda);padding:12px 0}
.rot-faq details:last-child{border:0}
.rot-faq summary{cursor:pointer;font-weight:700;color:var(--texto);font-size:.93rem}
.rot-faq p{margin-top:8px;color:var(--texto-corpo);font-size:.9rem;line-height:1.55}
.rot-aviso{margin-top:26px;font-size:.78rem;color:var(--texto-sub);line-height:1.6;border-top:1px solid var(--card-borda);padding-top:16px}
.rot-lista{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}
.rot-item{background:var(--card);border:1px solid var(--card-borda);border-radius:12px;padding:13px 15px;text-decoration:none;display:flex;justify-content:space-between;align-items:center;gap:10px}
.rot-item:hover{border-color:var(--acento)}
.rot-item b{color:var(--texto);font-size:.9rem;font-weight:600}
.rot-item em{color:var(--verde);font-style:normal;font-weight:800;font-size:.88rem;white-space:nowrap}
@media(max-width:760px){.rot-hero{grid-template-columns:1fr}.rot-tab{font-size:.84rem}.rot-tab th:nth-child(3),.rot-tab td:nth-child(3){display:none}}
"""


def pagina(titulo, descricao, url, corpo, jsonld=""):
    return """<!doctype html>
<html lang="pt-BR" data-tema="claro">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>%s</title>
<meta name="description" content="%s">
<link rel="canonical" href="%s">
<meta property="og:type" content="website">
<meta property="og:title" content="%s">
<meta property="og:description" content="%s">
<meta property="og:url" content="%s">
<meta property="og:site_name" content="PennerTech Viagens">
<link rel="stylesheet" href="../css/style.css">
<link rel="stylesheet" href="../css/visual-2026.css?v=2026d">
<link rel="stylesheet" href="../css/stitch-hero.css?v=3">
<style>%s</style>
%s
</head>
<body>
<header class="rot-topo"><div class="rot-wrap">
<a class="rot-logo" href="../index.html">PennerTech <span>Viagens</span></a>
<nav class="rot-nav">
<a href="../index.html">Destinos</a>
<a href="index.html">Rotas</a>
<a href="../index.html#voos">Buscar voos</a>
</nav>
</div></header>
<main class="rot-main"><div class="rot-wrap">
%s
</div></main>
<footer style="border-top:1px solid var(--card-borda);padding:22px 0;margin-top:20px">
<div class="rot-wrap" style="font-size:.78rem;color:var(--texto-sub);line-height:1.7">
<strong>PennerTech Viagens</strong> — participa de programas de afiliados (Awin/Trip.com, Travelpayouts/Aviasales, Booking.com e Viator).
Ao reservar por um link do site, podemos receber comissão, sem custo adicional para você. Os preços são confirmados no site do parceiro no momento da compra.
<a href="../privacidade.html">Privacidade e afiliados</a>.
</div></footer>
<script src="../js/alertas.js?v=20261129_v23"></script>
<script src="../js/consentimento.js?v=20261129_v23"></script>
<script src="../img/fix-imgs.js"></script>
<script src="../js/stitch-ui.js?v=3" defer></script>\n</body></html>""" % (titulo, descricao, url, titulo, descricao, url, ESTILO, jsonld, corpo)


BRASIL = {
    "Balneário Camboriú", "Belo Horizonte", "Brasília", "Campo Grande", "Cuiabá", "Curitiba",
    "Florianópolis", "Fortaleza", "Foz do Iguaçu", "Goiânia", "Ilhéus", "Jericoacoara",
    "João Pessoa", "Macapá", "Maceió", "Manaus", "Marabá", "Natal", "Porto Alegre",
    "Porto Seguro", "Porto Velho", "Recife", "Rio de Janeiro", "Salvador", "Santarém",
    "São Luís", "São Paulo", "Teresina", "Vitória",
}


def cartao_hotel(dest_nome, checkin, checkout):
    return """<div class="rot-rede">
<a class="rot-cart" href="%s" target="_blank" rel="noopener sponsored"><b>🏨 Hotéis em %s</b><span>Compare diárias no Booking.com</span></a>
<a class="rot-cart" href="%s" target="_blank" rel="noopener sponsored"><b>🎟️ Passeios e ingressos</b><span>Atrações em %s no Viator</span></a>
<a class="rot-cart" href="%s" target="_blank" rel="noopener sponsored"><b>📱 Chip eSIM</b><span>Internet no destino sem roaming</span></a>
<a class="rot-cart" href="%s" target="_blank" rel="noopener sponsored"><b>🛡️ Seguro viagem</b><span>Cotação em 2 minutos</span></a>
<a class="rot-cart" href="%s" target="_blank" rel="noopener sponsored"><b>🚗 Aluguel de carros</b><span>%s</span></a>
</div>""" % (
        af.booking_hotel(dest_nome, checkin, checkout), dest_nome,
        af.viator("searchProducts?text=" + dest_nome.replace(" ", "%20")), dest_nome,
        af.esim("europe"), af.seguro(),
        af.unidas() if dest_nome in BRASIL else af.carros(),
        ("Unidas — retirada no aeroporto de %s" % dest_nome) if dest_nome in BRASIL else ("Compare locadoras em %s" % dest_nome))


def cartao_alerta(o, d, nome_d, ida, volta, preco):
    alvo_sugerido = int(round(preco * 0.9 / 10.0) * 10)
    return """<form class="ptv-alerta rot-alerta" data-orig="%s" data-dest="%s" data-ida="%s" data-volta="%s" data-nome="%s">
  <div class="ptv-alerta-txt">
    <b>📬 Me avise quando o preço cair</b>
    <span>Verificamos esta rota uma vez por dia e só enviamos e-mail quando houver queda de verdade (ou quando bater seu alvo).</span>
  </div>
  <div class="ptv-alerta-campos">
    <input type="email" name="email" placeholder="seu@email.com" autocomplete="email" required>
    <input type="text" name="alvo" inputmode="numeric" placeholder="Alvo: R$ %d (opcional)">
    <button type="submit">Criar alerta</button>
  </div>
  <div class="ptv-alerta-msg" role="status"></div>
  <div class="ptv-alerta-fina">Duplo opt-in: você recebe um e-mail de confirmação e só ativa se clicar no link.
    Pode pausar ou cancelar em um clique, a qualquer momento. Seus dados não são vendidos nem compartilhados.</div>
</form>""" % (o, d, ida, volta or "", nome_d, alvo_sugerido)


def gerar_rota(chave, rota, info_dest, fotos=None):
    fotos = fotos or {}
    o, d = rota["o"], rota["d"]
    nome_o = ORIGENS.get(o, o)
    nome_d = info_dest.get("nome") or rota.get("nome") or d
    limite = (datetime.now() + timedelta(days=5)).strftime("%Y-%m-%d")
    ofertas = [x for x in (rota.get("ofertas") or []) if x.get("preco") and x.get("ida", "") >= limite]
    ofertas.sort(key=lambda x: x["preco"])
    if not ofertas:
        return None
    melhor = ofertas[0]
    nome_arq = slug(nome_o) + "-" + slug(nome_d) + ".html"
    url = "%s/rotas/%s" % (BASE, nome_arq)
    ida, volta = melhor["ida"], melhor.get("volta")
    coletado = data_longa((rota.get("atualizado") or "")[:10])

    h1 = "Passagens de %s para %s" % (nome_o, nome_d)
    titulo = "%s — menor preço %s | PennerTech Viagens" % (h1, brl(melhor["preco"]))
    descricao = ("Tarifas reais de voos de %s para %s: menor preço registrado %s (%s). "
                 "Compare no Aviasales e na Trip.com com as datas já preenchidas." % (
                     nome_o, nome_d, brl(melhor["preco"]), data_longa(ida)))

    trecho = "ida e volta" if volta else "só ida"
    linhas = ""
    for of in ofertas[:10]:
        link_av = "https://tp.media/r?marker=%s&p=%s&u=%s" % (af.MARKER, af.P_AVIASALES, of["link"].replace(" ", "%20"))
        trip = af.trip_voos(o, d, of["ida"], of.get("volta"))
        linhas += ("<tr><td><strong>%s</strong>%s</td><td>%s</td><td>%s · %s</td>"
                   "<td class='tp'>%s</td><td><a href=\"%s\" target=\"_blank\" rel=\"noopener sponsored\">ver tarifa →</a></td></tr>") % (
            data_br(of["ida"]) + ("" if of.get("volta") else " <em style='font-style:normal;font-size:.72rem;color:var(--texto-sub)'>(só ida)</em>"),
            (" → " + data_br(of["volta"])) if of.get("volta") else "",
            CIAS.get(of.get("cia"), of.get("cia") or "—"),
            escalas_txt(of), duracao_txt(of.get("duracao")) or "—",
            brl(of["preco"]), link_av)

    meses = ""
    for mes, dados in (rota.get("por_mes") or {}).items():
        try:
            nome_mes = datetime.strptime(mes + "-01", "%Y-%m-%d").strftime("%m/%Y")
        except Exception:
            nome_mes = mes
        meses += "<div class='rot-mes'><b>%s</b><strong>%s</strong><span style='font-size:.74rem;color:var(--texto-sub)'>%d datas</span></div>" % (
            nome_mes, brl(dados["min"]), dados.get("n", 0))

    cias = []
    for of in ofertas:
        c = CIAS.get(of.get("cia"), of.get("cia"))
        if c and c not in cias:
            cias.append(c)
    cias_txt = ", ".join(cias[:6]) if cias else "diversas companhias"

    faq = [
        ("Qual é o preço mais barato de %s para %s?" % (nome_o, nome_d),
         "A menor tarifa que registramos foi %s (%s, %s, %s), coletada em %s. Tarifas aéreas mudam a cada minuto: "
         "clique em “ver tarifa” para confirmar o valor e a disponibilidade no Aviasales." % (
             brl(melhor["preco"]), trecho, CIAS.get(melhor.get("cia"), melhor.get("cia") or ""),
             escalas_txt(melhor), coletado or "hoje")),
        ("Como comprar a passagem de %s para %s?" % (nome_o, nome_d),
         "As tarifas que mostramos vêm do Aviasales (que compara agências e a própria companhia). Você também pode "
         "buscar as mesmas datas na Trip.com, que é a outra parceira do site. A compra é concluída no site do parceiro, "
         "com o mesmo preço que aparece na busca — sem taxa nossa." % ()),
        ("Quantas escalas tem o voo de %s para %s?" % (nome_o, nome_d),
         "Nas tarifas registradas, encontramos voos com %s. O número de escalas aparece em cada linha da tabela acima." % (
             ", ".join(sorted({escalas_txt(x).lower() for x in ofertas[:10]})))),
        ("Os preços incluem bagagem?" % (),
         "Isso depende da tarifa escolhida no site do parceiro. Tarifas promocionais normalmente incluem apenas bagagem "
         "de mão; o valor com bagagem despachada aparece na etapa seguinte da compra."),
    ]
    faq_html = "".join("<details><summary>%s</summary><p>%s</p></details>" % (p, r) for p, r in faq)
    faq_ld = json.dumps({
        "@context": "https://schema.org", "@type": "FAQPage",
        "mainEntity": [{"@type": "Question", "name": p,
                        "acceptedAnswer": {"@type": "Answer", "text": r}} for p, r in faq]
    }, ensure_ascii=False)
    bread = json.dumps({
        "@context": "https://schema.org", "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Início", "item": BASE + "/"},
            {"@type": "ListItem", "position": 2, "name": "Rotas", "item": BASE + "/rotas/"},
            {"@type": "ListItem", "position": 3, "name": h1, "item": url},
        ]
    }, ensure_ascii=False)
    jsonld = '<script type="application/ld+json">%s</script>\n<script type="application/ld+json">%s</script>' % (faq_ld, bread)

    foto_dest = (fotos.get(nome_d) or {}).get("arquivo") or "img/dest/coliseu-roma-italia.jpg"
    corpo = """
<nav class="rot-miga"><a href="../index.html">Início</a> › <a href="index.html">Rotas</a> › <span>%s</span></nav>
<div class="rot-faixa" style="background-image:url(../%s)">
  <div class="rot-faixa-txt">
    <h1>%s</h1>
    <p>Tarifas reais coletadas pelo nosso sistema para esta rota — com a data, a companhia e o botão que abre a mesma oferta no parceiro.</p>
  </div>
</div>

<section class="rot-hero">
  <div>
    <div class="rot-preco-label">Menor tarifa registrada · %s</div>
    <div class="rot-preco">%s <small>por pessoa, taxas incluídas</small></div>
    <div class="rot-meta">
      <span>🗓️ %s%s</span>
      <span>✈️ %s</span>
      <span>🛫 %s</span>
    </div>
    <div class="rot-selos">
      <span class="rot-selo">Coletado em %s</span>
      <span class="rot-selo">%s</span>
      <span class="rot-selo">%s</span>
    </div>
  </div>
  <div class="rot-ctas">
    <a class="rot-btn rot-btn-prim" href="%s" target="_blank" rel="noopener sponsored"
       data-parceiro="aviasales" data-rota="%s">Ver esta tarifa no Aviasales →</a>
    <a class="rot-btn rot-btn-sec" href="%s" target="_blank" rel="noopener sponsored"
       data-parceiro="trip" data-rota="%s">Buscar as mesmas datas na Trip.com</a>
  </div>
</section>

<h2 class="rot-h2">Datas mais baratas registradas</h2>
<table class="rot-tab">
<thead><tr><th>Datas</th><th>Companhia</th><th>Conexões</th><th>Preço</th><th></th></tr></thead>
<tbody>%s</tbody>
</table>

<h2 class="rot-h2">Menor preço por mês</h2>
<div class="rot-meses">%s</div>

<h2 class="rot-h2">Complete a viagem</h2>
%s

%s

<h2 class="rot-h2">Perguntas frequentes</h2>
<div class="rot-faq">%s</div>

<p class="rot-aviso">
<strong>Como funciona:</strong> um sistema próprio consulta a base do Aviasales (via Travelpayouts) e registra as tarifas
encontradas para esta rota. O preço mostrado é o valor gravado na última coleta (%s) e pode ter mudado — por isso cada
tarifa tem o botão que abre a oferta no parceiro. Não emitimos passagens e não cobramos taxa: a compra é feita
diretamente no site do parceiro. Companhias observadas: %s.
</p>
""" % (h1, foto_dest, h1, trecho, brl(melhor["preco"]),
       data_longa(ida), (" → " + data_longa(volta)) if volta else "",
       CIAS.get(melhor.get("cia"), melhor.get("cia") or ""), escalas_txt(melhor),
       coletado or "hoje",
       "%d tarifa%s registrada%s" % (len(ofertas), "" if len(ofertas) == 1 else "s", "" if len(ofertas) == 1 else "s"),
       "%d data%s diferent%s" % (len({x["ida"] for x in ofertas}), "" if len({x["ida"] for x in ofertas}) == 1 else "s", "e" if len({x["ida"] for x in ofertas}) == 1 else "es"),
       "https://tp.media/r?marker=%s&p=%s&u=%s" % (af.MARKER, af.P_AVIASALES, melhor["link"].replace(" ", "%20")),
       "%s-%s" % (o, d),
       af.trip_voos(o, d, ida, volta), "%s-%s" % (o, d),
       linhas, meses, cartao_hotel(nome_d, ida, volta or ida),
       cartao_alerta(o, d, nome_d, ida, volta, melhor["preco"]),
       faq_html, coletado or "hoje", cias_txt)

    html = pagina(titulo, descricao, url, corpo, jsonld)
    with open(os.path.join(SAIDA_DIR, nome_arq), "w", encoding="utf-8") as f:
        f.write(html)
    return {"arquivo": nome_arq, "url": url, "titulo": h1, "nome_o": nome_o, "nome_d": nome_d,
            "o": o, "d": d, "menor": melhor["preco"], "data_menor": ida, "n": len(ofertas)}


def gerar_indice(publicadas):
    grupos = {}
    for p in publicadas:
        grupos.setdefault(p["nome_o"], []).append(p)
    blocos = ""
    for origem in sorted(grupos, key=lambda k: -len(grupos[k])):
        itens = sorted(grupos[origem], key=lambda x: x["menor"])
        blocos += "<h2 class='rot-h2'>Saindo de %s</h2><div class='rot-lista'>%s</div>" % (
            origem, "".join(
                "<a class='rot-item' href='%s'><b>%s</b><em>%s</em></a>" % (
                    p["arquivo"], p["nome_d"], brl(p["menor"])) for p in itens))
    corpo = """
<nav class="rot-miga"><a href="../index.html">Início</a> › <span>Rotas</span></nav>
<h1 class="rot-h1">Rotas com tarifas registradas</h1>
<p class="rot-lead">Cada página mostra as tarifas reais que o nosso sistema registrou para a rota — com a data, a
companhia, o número de conexões e o botão que abre a mesma oferta no parceiro.</p>
%s
""" % blocos
    html = pagina("Rotas e tarifas registradas | PennerTech Viagens",
                  "Lista de rotas com tarifas de voo registradas pelo sistema, saindo de Belém, São Paulo, Rio, Brasília e outras capitais.",
                  BASE + "/rotas/", corpo)
    with open(INDICE, "w", encoding="utf-8") as f:
        f.write(html)


def atualizar_sitemap(publicadas):
    fixas = [
        ("", "1.0", "weekly"), ("rotas/", "0.9", "daily"),
    ]
    itens = "".join(
        "  <url><loc>%s/%s</loc><changefreq>%s</changefreq><priority>%s</priority></url>\n" % (BASE, u, c, p)
        for u, p, c in fixas)
    itens += "".join(
        "  <url><loc>%s</loc><changefreq>daily</changefreq><priority>0.8</priority></url>\n" % p["url"]
        for p in sorted(publicadas, key=lambda x: x["menor"]))
    conteudo = ('<?xml version="1.0" encoding="UTF-8"?>\n'
                '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n%s</urlset>\n' % itens)
    with open(SITEMAP, "w", encoding="utf-8") as f:
        f.write(conteudo)


def main():
    os.makedirs(SAIDA_DIR, exist_ok=True)
    if not os.path.exists(PRECOS):
        raise SystemExit("Sem dados/precos.json — rode o coletor primeiro.")
    dados = json.load(open(PRECOS, encoding="utf-8"))
    populares = json.load(open(os.path.join(RAIZ, "ferramentas", "destinos_populares.json"), encoding="utf-8"))
    info = {d["iata"]: d for d in populares}
    try:
        fotos = json.load(open(os.path.join(RAIZ, "dados", "fotos_destinos.json"), encoding="utf-8"))
    except Exception:
        fotos = {}

    publicadas = []
    for chave, rota in sorted(dados.get("rotas", {}).items()):
        if not rota.get("ofertas"):
            continue
        try:
            r = gerar_rota(chave, rota, info.get(rota["d"], {}), fotos)
        except Exception as e:
            print("  [erro] %s: %s" % (chave, e))
            continue
        if r:
            publicadas.append(r)

    gerar_indice(publicadas)
    atualizar_sitemap(publicadas)
    json.dump({"gerado_em": datetime.now().strftime("%Y-%m-%dT%H:%M"), "rotas": publicadas},
              open(PUBLICADAS, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("OK: %d paginas de rota geradas | indice | sitemap | %s" % (len(publicadas), PUBLICADAS))


if __name__ == "__main__":
    main()
