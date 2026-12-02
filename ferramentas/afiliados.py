# -*- coding: utf-8 -*-
"""
Construtor de links de afiliado — PennerTech Viagens (modelo v23)
Todos os links saem com o identificador do Renato:
  - Awin (Trip.com voos, eSIM, seguro): awinaffid=3169987
  - Travelpayouts (Booking, Aviasales, Viator): marker=812990
Regra do modelo v23: só publicamos preço que veio da MESMA fonte que o botão abre.
"""
from urllib.parse import quote

AWIN_AFFID = "3169987"
AWIN_TRIP = "119147"
AWIN_ESIM = "131908"
AWIN_SEGURO = "120992"
AWIN_VIATOR = "10476"     # Viator ES & LATAM — o p=3249 do Travelpayouts esta morto (404)
AWIN_RENTCARS = "114348"
AWIN_LOCALIZA = "106065"
AWIN_UNIDAS = "70066"
PCRID = "15876"
SEGUROS_PROMO = "https://www.segurospromo.com.br/?utm_medium=afiliado&pcrid=15876&utm_source=site-blog"
VAI_DE_PROMO = "https://www.vaidepromo.com.br/passagens-aereas/?utm_medium=afiliado&pcrid=15876&utm_source=site-blog"
TRAVEL_BDS = "https://www.parceirospromo.com.br/partners/affiliate/travel-bds?page=https://travelbds.com&utm_medium=afiliado&pcrid=15876&utm_source=site-blog"
FLUENCY_PASS = "https://www.parceirospromo.com.br/partners/affiliate/fluencypass?page=https://fluencypass.com/plans&utm_medium=afiliado&pcrid=15876&utm_source=site-blog"
MARKER = "812990"
P_BOOKING = "4115"
P_AVIASALES = "4114"


def _awin(mid, target):
    return "https://www.awin1.com/cread.php?awinmid=%s&awinaffid=%s&ued=%s" % (
        mid, AWIN_AFFID, quote(target, safe=""))


def _tp(p, target):
    return "https://tp.media/r?marker=%s&p=%s&u=%s" % (MARKER, p, quote(target, safe=""))


def trip_voos(orig, dest, ida, volta=None, classe="y"):
    """Busca de voos na Trip.com com rota e datas preenchidas (Awin)."""
    u = ("https://br.trip.com/flights/showfarefirst?dcity=%s&acity=%s&ddate=%s"
         % (orig.lower(), dest.lower(), ida))
    u += "&rdate=%s&triptype=rt" % volta if volta else "&triptype=ow"
    u += "&class=%s&quantity=1" % classe
    return _awin(AWIN_TRIP, u)


def aviasales(orig, dest, ida, volta=None):
    """Busca no Aviasales com rota e datas (formato path: ORIG+DDMM+DEST+DDMM+PAX)."""
    ddmm_ida = ida[8:10] + ida[5:7]
    if volta:
        raw = "https://br.aviasales.com/search/%s%s%s%s1" % (
            orig, ddmm_ida, dest, volta[8:10] + volta[5:7])
    else:
        raw = "https://br.aviasales.com/search/%s%s%s1" % (orig, ddmm_ida, dest)
    return _tp(P_AVIASALES, raw)


def booking_hotel(destino_nome, checkin=None, checkout=None, adultos=2, quartos=1):
    """Busca de hospedagem no Booking (Travelpayouts p=4115)."""
    raw = ("https://www.booking.com/searchresults.pt-br.html?ss=%s&label=pennertech-voos"
           % quote(destino_nome, safe=""))
    if checkin:
        raw += "&checkin=%s" % checkin
    if checkout:
        raw += "&checkout=%s" % checkout
    raw += "&group_adults=%d&no_rooms=%d&group_children=0" % (adultos, quartos)
    return _tp(P_BOOKING, raw)


def viator(caminho=""):
    """Atrações/ingressos no Viator (Awin 10476).
    caminho ex.: 'pt-BR/Rome/d511-ttd' ou 'pt-BR/searchResults/all?text=food+tour'."""
    alvo = "https://www.viator.com/" + caminho.lstrip("/") if caminho else "https://www.viator.com/pt-BR/"
    return _awin(AWIN_VIATOR, alvo)


def esim(regiao="europe"):
    return _awin(AWIN_ESIM, "https://esimprime.com/" + regiao.lstrip("/"))


def seguro():
    """Seguro viagem na Seguros Promo (Parceiros Promo pcrid=15876 - ativo)."""
    return SEGUROS_PROMO


def vai_de_promo():
    """Passagens aereas no Vai de Promo (Parceiros Promo pcrid=15876 - ativo)."""
    return VAI_DE_PROMO


def esim_travelbds():
    """Chip internacional e-SIM Travel BDS (Parceiros Promo pcrid=15876 - ativo)."""
    return TRAVEL_BDS


def fluencypass():
    """Ingles para viagem / intercambio FluencyPass (Parceiros Promo pcrid=15876 - ativo)."""
    return FLUENCY_PASS


def carros(caminho=""):
    """Aluguel de carros: comparador Rentcars (Awin 114348)."""
    alvo = "https://www.rentcars.com/pt-br/" + caminho.lstrip("/")
    return _awin(AWIN_RENTCARS, alvo)


def localiza():
    return _awin(AWIN_LOCALIZA, "https://www.localiza.com/brasil/pt-br")


def unidas():
    return _awin(AWIN_UNIDAS, "https://www.unidas.com.br/")


if __name__ == "__main__":
    print("Trip  :", trip_voos("BEL", "FCO", "2026-12-15", "2026-12-22")[:120], "...")
    print("Avia  :", aviasales("BEL", "FCO", "2026-12-15", "2026-12-22")[:120], "...")
    print("Hotel :", booking_hotel("Roma, Itália", "2026-12-15", "2026-12-22")[:120], "...")
