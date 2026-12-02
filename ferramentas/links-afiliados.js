// links-afiliados.js — PennerTech Viagens
// Cole este arquivo no seu projeto do Google AI Studio e importe as funções.
// Todos os links saem codificados e com rastreio (marker Travelpayouts / awinaffid Awin).

const MARKER = "812990";        // Travelpayouts (Booking 4115, Aviasales 4114)
const AWIN_AFFID = "3169987";   // Awin publisher
const enc = (s) => encodeURIComponent(s);

/** Busca de hotéis no Booking para um destino. */
export function bookingBusca(destino, checkin, checkout, adultos = 2, quartos = 1) {
  const alvo =
    "https://www.booking.com/searchresults.pt-br.html" +
    `?ss=${encodeURIComponent(destino)}` +
    `&checkin=${checkin}&checkout=${checkout}` +
    `&group_adults=${adultos}&no_rooms=${quartos}&group_children=0`;
  return `https://tp.media/r?marker=${MARKER}&p=4115&u=${enc(alvo)}`;
}

/** Ficha do hotel (converte 2-3x mais que a busca). */
export function bookingHotel(urlHotel, checkin, checkout, adultos = 2) {
  const sep = urlHotel.includes("?") ? "&" : "?";
  const alvo = `${urlHotel}${sep}checkin=${checkin}&checkout=${checkout}&group_adults=${adultos}`;
  return `https://tp.media/r?marker=${MARKER}&p=4115&u=${enc(alvo)}`;
}

/** Página de cidade do Booking (bom para rota/SEO): slug ex. "gramado", "canela". */
export function bookingCidade(pais, slug, checkin, checkout, adultos = 2) {
  return bookingHotel(
    `https://www.booking.com/city/${pais}/${slug}.pt-br.html`,
    checkin, checkout, adultos
  );
}

export function aviasales() {
  return `https://tp.media/r?marker=${MARKER}&p=4114&u=${enc("https://www.aviasales.com/")}`;
}

const awin = (mid, url) =>
  `https://www.awin1.com/cread.php?awinmid=${mid}&awinaffid=${AWIN_AFFID}&ued=${enc(url)}`;

export const linksFixos = {
  trip: awin("119147", "https://br.trip.com/flights/"),
  rentcars: awin("114348", "https://www.rentcars.com/pt-br/"),
  unidas: "https://www.awin1.com/cread.php?awinmid=70066&awinaffid=3169987",
  esim: "https://www.awin1.com/cread.php?awinmid=131908&awinaffid=3169987",
  esimTravelBds: "https://www.parceirospromo.com.br/partners/affiliate/travel-bds?page=https://travelbds.com&utm_medium=afiliado&pcrid=15876&utm_source=site-blog",
  seguro: "https://www.segurospromo.com.br/?utm_medium=afiliado&pcrid=15876&utm_source=site-blog",
  vaiDePromo: "https://www.vaidepromo.com.br/passagens-aereas/?utm_medium=afiliado&pcrid=15876&utm_source=site-blog",
  fluencypass: "https://www.parceirospromo.com.br/partners/affiliate/fluencypass?page=https://fluencypass.com/plans&utm_medium=afiliado&pcrid=15876&utm_source=site-blog",
  viator: awin("10476", "https://www.viator.com/pt-BR/"),
  localiza: awin("106065", "https://www.localiza.com/brasil/pt-br"),
};

/** Todos os links de um destino, prontos para renderizar em cards. */
export function linksDoDestino(destino, checkin, checkout, adultos = 2, urlHotel = null) {
  return [
    { nome: "Hotéis no Booking", href: bookingBusca(destino, checkin, checkout, adultos), ativo: true },
    ...(urlHotel
      ? [{ nome: "Ficha do hotel", href: bookingHotel(urlHotel, checkin, checkout, adultos), ativo: true }]
      : []),
    { nome: "Passagens Aviasales", href: aviasales(), ativo: true },
    { nome: "Passagens Vai de Promo", href: linksFixos.vaiDePromo, ativo: true },
    { nome: "Passagens Trip.com", href: linksFixos.trip, ativo: false },
    { nome: "Aluguel de carro Unidas", href: linksFixos.unidas, ativo: true },
    { nome: "Aluguel de carro Rentcars", href: linksFixos.rentcars, ativo: false },
    { nome: "Chip internacional eSIM Prime", href: linksFixos.esim, ativo: true },
    { nome: "Chip internacional e-SIM Travel BDS", href: linksFixos.esimTravelBds, ativo: true },
    { nome: "Seguro viagem Seguros Promo", href: linksFixos.seguro, ativo: true },
    { nome: "Inglês para viagem FluencyPass", href: linksFixos.fluencypass, ativo: true },
    { nome: "Passeios Viator", href: linksFixos.viator, ativo: false },
  ];
}
