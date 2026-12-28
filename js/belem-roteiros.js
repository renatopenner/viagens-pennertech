/* ==========================================================================
   PennerTech Viagens — Lógica Compartilhada: Roteiros de Belém (PT/EN, Mapa,
   Vídeos Penner Viajando, Tema Claro/Escuro e FAQ)
   ========================================================================== */
(function () {
  // ------------------------------------------------------------------------
  // 1. VÍDEOS DO CANAL PENNER VIAJANDO (cole o ID do YouTube quando publicar)
  // Exemplo: se a URL for https://www.youtube.com/watch?v=ABC12345, use "ABC12345"
  // ------------------------------------------------------------------------
  window.VIDEOS_PENNER_VIAJANDO = {
    hub: "",     // Guia geral de Belém
    dia1: "",    // Roteiro 1 dia em Belém
    dia3: "",    // Roteiro 3 dias em Belém + Combu
    dia7: ""     // Roteiro 7 dias Belém + Marajó/Icoaraci/Mosqueiro
  };

  // ------------------------------------------------------------------------
  // 2. PONTOS DO MAPA INTERATIVO (Recomendações de Belenense Nato — Renato Penner)
  // ------------------------------------------------------------------------
  window.PONTOS_BELEM = [
    // --- PONTOS TURÍSTICOS ---
    {
      id: "ver-o-peso",
      nome: "Mercado Ver-o-Peso",
      nomeEn: "Ver-o-Peso Market",
      cat: "atracao",
      dias: [1, 3, 7],
      lat: -1.4524,
      lng: -48.5037,
      desc: "Cartão-postal de Belém às margens da Baía do Guajará. Almoçar dentro do Ver-o-Peso é bom, barato e super tradicional! Dica do Renato: peixe frito com açaí se come alternando — uma colher de açaí e depois um pedaço de peixe, sem misturar.",
      descEn: "Belém's iconic market. Having lunch inside Ver-o-Peso is great, affordable, and authentic! Renato's tip: eat fried fish and açaí separately — a spoonful of açaí, then a bite of fish, never mixed together."
    },
    {
      id: "feliz-lusitania",
      nome: "Complexo Feliz Lusitânia & Forte do Presépio",
      nomeEn: "Feliz Lusitânia & Presépio Fort",
      cat: "atracao",
      dias: [1, 3, 7],
      lat: -1.4547,
      lng: -48.5052,
      desc: "Onde Belém nasceu em 1616: Forte do Presépio, Catedral da Sé e Casa das Onze Janelas na Cidade Velha.",
      descEn: "Birthplace of Belém (1616): Presépio Fort, Metropolitan Cathedral, and Casa das Onze Janelas."
    },
    {
      id: "estacao-docas",
      nome: "Estação das Docas",
      nomeEn: "Estação das Docas Waterfront",
      cat: "atracao",
      dias: [1, 3, 7],
      lat: -1.4488,
      lng: -48.5005,
      desc: "Orla portuária revitalizada com o melhor pôr do sol, Tio Armênio, Marujos (música ao vivo à noite) e Amazon Beer.",
      descEn: "Revitalized port warehouses with sunset views, Tio Armênio, Marujos (live music at night), and Amazon Beer."
    },
    {
      id: "mangal-garcas",
      nome: "Mangal das Garças",
      nomeEn: "Mangal das Garças Eco Park",
      cat: "natureza",
      dias: [1, 3, 7],
      lat: -1.4642,
      lng: -48.5054,
      desc: "Parque ecológico na beira do rio com garças e guarás livres, borboletário e mirante do farol.",
      descEn: "Riverside eco-park with free-roaming herons and scarlet ibis, butterfly house, and lookout tower."
    },
    {
      id: "basilica-nazare",
      nome: "Basílica Santuário de Nazaré",
      nomeEn: "Basilica of Our Lady of Nazareth",
      cat: "atracao",
      dias: [1, 3, 7],
      lat: -1.4526,
      lng: -48.4813,
      desc: "Coração do Círio de Nazaré (outubro). Arquitetura monumental em Nazaré.",
      descEn: "Heart of the Círio de Nazaré pilgrimage (October), with monumental neoclassical architecture."
    },
    {
      id: "theatro-da-paz",
      nome: "Theatro da Paz & Praça da República",
      nomeEn: "Theatro da Paz & República Square",
      cat: "atracao",
      dias: [1, 3, 7],
      lat: -1.4528,
      lng: -48.4939,
      desc: "Joia neoclássica do Ciclo da Borracha (1878). Vale fazer a visita guiada.",
      descEn: "Neoclassical jewel from the Amazon Rubber Boom (1878). Guided tours recommended."
    },
    {
      id: "mercado-sao-bras",
      nome: "Mercado de São Brás",
      nomeEn: "São Brás Historic Market",
      cat: "atracao",
      dias: [3, 7],
      lat: -1.4519,
      lng: -48.4682,
      desc: "Prédio histórico revitalizado com várias opções espetaculares de restaurantes e gastronomia paraense.",
      descEn: "Revitalized historic market building packed with great local restaurants and Amazonian cuisine."
    },
    {
      id: "ilha-combu",
      nome: "Ilha do Combu (Restaurantes Temáticos)",
      nomeEn: "Combu Island (Riverside Restaurants)",
      cat: "natureza",
      dias: [3, 7],
      lat: -1.4975,
      lng: -48.4638,
      desc: "A 15 min de barco da Praça Princesa Isabel. Floresta de várzea e restaurantes temáticos muito bons na beira do rio.",
      descEn: "15-min boat ride from Praça Princesa Isabel. Floodplain forest and themed riverside restaurants."
    },
    {
      id: "parque-utinga",
      nome: "Parque Estadual do Utinga",
      nomeEn: "Utinga State Park",
      cat: "natureza",
      dias: [7],
      lat: -1.4256,
      lng: -48.4366,
      desc: "Trilhas na mata, aluguel de bike e contato com a Amazônia urbana.",
      descEn: "Forest trails, bike rentals, and urban Amazonian nature."
    },
    {
      id: "parque-da-cidade",
      nome: "Parque da Cidade",
      nomeEn: "Parque da Cidade (City Park)",
      cat: "natureza",
      dias: [3, 7],
      lat: -1.4048,
      lng: -48.4632,
      desc: "Legado da COP30 na área do antigo Aeroporto Brigadeiro Protásio: 500 mil m² com ciclovias, pistas de skate, quadras e áreas verdes.",
      descEn: "COP30 legacy built on the former airport: 500,000 m² of green spaces, bike lanes, skate parks, and cultural venues."
    },
    {
      id: "nova-doca",
      nome: "Parque Linear da Nova Doca",
      nomeEn: "Nova Doca Linear Park",
      cat: "atracao",
      dias: [1, 3, 7],
      lat: -1.4450,
      lng: -48.4898,
      desc: "1,2 km de corredor verde requalificado na Av. Visconde de Souza Franco com passarelas, jardins de chuva, quiosques e ciclovia.",
      descEn: "1.2 km revitalized green corridor along Doca Ave with walkways, rain gardens, food kiosks, and bike paths."
    },
    {
      id: "porto-futuro",
      nome: "Porto Futuro & Porto Futuro 2",
      nomeEn: "Porto Futuro & Porto Futuro 2",
      cat: "atracao",
      dias: [1, 3, 7],
      lat: -1.4445,
      lng: -48.4956,
      desc: "Complexo portuário revitalizado com áreas de lazer, Museu das Amazônias, Parque de Bioeconomia, Caixa Cultural e gastronomia.",
      descEn: "Revitalized port complex featuring green leisure areas, Museum of the Amazons, Bioeconomy Park, and dining."
    },
    {
      id: "polo-joalheiro",
      nome: "Polo Joalheiro (Espaço São José Liberto)",
      nomeEn: "Polo Joalheiro (São José Liberto)",
      cat: "atracao",
      dias: [3, 7],
      lat: -1.4593,
      lng: -48.4947,
      desc: "Antigo presídio transformado em centro cultural com Museu de Gemas, joalheria artesanal paraense e loja de artesanato.",
      descEn: "Historic former prison turned cultural center with a Gem Museum, Amazonian jewelry, and local crafts."
    },
    {
      id: "praca-santos-dumont",
      nome: "Praça Santos Dumont (Praça Brasil)",
      nomeEn: "Santos Dumont Square (Praça Brasil)",
      cat: "atracao",
      dias: [3, 7],
      lat: -1.4433,
      lng: -48.4865,
      desc: "Tradicional praça do Umarizal (1935) com o famoso monumento ao Índio Guarani, mangueiras centenárias e cercada pelos melhores bares.",
      descEn: "Traditional Umarizal square (1935) with the Guarani bronze monument, mango trees, and top dining nearby."
    },
    {
      id: "praca-republica",
      nome: "Praça da República (Domingo de Manhã)",
      nomeEn: "República Square (Sunday Morning)",
      cat: "atracao",
      dias: [3, 7],
      lat: -1.4525,
      lng: -48.4946,
      desc: "Aos domingos de manhã ganha vida com feira de artesanato, música, famílias e cafés ao redor do Theatro da Paz.",
      descEn: "Comes alive on Sunday mornings with craft fairs, music, and families around Theatro da Paz."
    },
    {
      id: "praca-batista-campos",
      nome: "Praça Batista Campos",
      nomeEn: "Batista Campos Square",
      cat: "natureza",
      dias: [3, 7],
      lat: -1.4598,
      lng: -48.4892,
      desc: "Uma das praças mais bonitas do Brasil: coretos históricos, pontes, lagos com carpas e túneis de mangueiras.",
      descEn: "One of Brazil's most beautiful squares with historic gazebos, bridges, koi ponds, and mango-tree canopies."
    },
    {
      id: "icoaraci",
      nome: "Orla de Icoaraci (Barracas de Coco & Vento)",
      nomeEn: "Icoaraci Waterfront (Coconut Stalls & Breeze)",
      cat: "natureza",
      dias: [7],
      lat: -1.3016,
      lng: -48.4879,
      desc: "Orla famosa pelo vento constante, barracas de água de coco gelada, restaurantes na beira do rio e oficinas de cerâmica.",
      descEn: "Breezy riverfront famous for cold coconut stalls, riverside restaurants, and pottery workshops."
    },
    {
      id: "mosqueiro",
      nome: "Ilha de Mosqueiro (Praça da Vila, Chapéu Virado, Jurubeba & Canto da Ilha)",
      nomeEn: "Mosqueiro Island (Vila Square, Chapéu Virado, Murubira)",
      cat: "natureza",
      dias: [7],
      lat: -1.1636,
      lng: -48.4728,
      desc: "Praias de rio com ondas (Chapéu Virado, Murubira), Praça da Vila, Jurubeba e o restaurante Canto da Ilha na ponta do Murubira.",
      descEn: "Freshwater beaches with waves (Chapéu Virado, Murubira), Vila Square, Jurubeba, and Canto da Ilha restaurant."
    },
    {
      id: "laqua-bianca",
      nome: "Chácara Laqua Bianca (Caminho de Mosqueiro)",
      nomeEn: "Laqua Bianca Country Park (On the way to Mosqueiro)",
      cat: "natureza",
      dias: [7],
      lat: -1.3268,
      lng: -48.2995,
      desc: "PA-391, km 04 (a caminho de Mosqueiro). Piscinas naturais de água corrente, igarapé, redário e restaurante regional em ambiente estritamente familiar (sem álcool).",
      descEn: "PA-391 km 4 (en route to Mosqueiro). Natural spring-fed pools, forest stream, hammocks, and regional buffet in a family-friendly setting."
    },
    {
      id: "o-japones-frutaria-rural",
      nome: "Restaurante O Japonês (Frutaria Rural)",
      nomeEn: "O Japonês Restaurant (Frutaria Rural)",
      cat: "regional",
      dias: [7],
      lat: -1.3252,
      lng: -48.2975,
      desc: "PA-391, km 04 (Benevides, a caminho de Mosqueiro). Clássico na estrada com comida regional, frutas frescas e parada tradicional de quem vai para a ilha.",
      descEn: "PA-391 km 4 (Benevides, on the way to Mosqueiro). Road-trip classic with regional food and fresh tropical fruits."
    },
    {
      id: "salinas",
      nome: "Salinópolis / Salinas (Resorts, Restô do Atlântico, Casemirão & Kioto Beach)",
      nomeEn: "Salinópolis / Salinas (Resorts & Beach Dining)",
      cat: "natureza",
      dias: [7],
      lat: -0.6136,
      lng: -47.3561,
      desc: "Praia do Atalaia, resorts espetaculares com ótimo custo-benefício, Restô do Atlântico, Casemirão Restaurante, Casemirão Burger e Kioto Beach.",
      descEn: "Atalaia Beach, great-value oceanfront resorts, Restô do Atlântico, Casemirão Restaurante & Burger, and Kioto Beach."
    },
    {
      id: "marajo",
      nome: "Ilha do Marajó (Soure / Salvaterra)",
      nomeEn: "Marajó Island (Soure / Salvaterra)",
      cat: "natureza",
      dias: [7],
      lat: -0.6685,
      lng: -48.4631,
      desc: "Maior ilha fluviomarinha do mundo: búfalos, queijo do Marajó e praias selvagens (balsa/lancha rápida saindo de Belém).",
      descEn: "World's largest fluvial-marine island: water buffaloes, Marajó cheese, and wild beaches."
    },

    // --- TOP RESTAURANTES DO RENATO (ORDEM DE DESTAQUE) ---
    {
      id: "roxy-bar",
      nome: "#1 Roxy Bar (Av. Senador Lemos)",
      nomeEn: "#1 Roxy Bar (Senador Lemos Ave)",
      cat: "favoritos",
      dias: [1, 3, 7],
      lat: -1.4437,
      lng: -48.4877,
      desc: "O nº 1 absoluto do Renato em Belém! Av. Senador Lemos, 231 (Umarizal). Ambiente clássico belenense, excelente gastronomia e atendimento impecável.",
      descEn: "Renato's #1 top pick in Belém! Classic Umarizal spot with outstanding food and atmosphere."
    },
    {
      id: "estilo-bistro",
      nome: "#2 Estilo Bistrô (Umarizal)",
      nomeEn: "#2 Estilo Bistrô (Umarizal)",
      cat: "favoritos",
      dias: [1, 3, 7],
      lat: -1.4449,
      lng: -48.4871,
      desc: "Um dos melhores de Belém (Trav. Alm. Wandenkolk, 593, Umarizal). Imperdível no roteiro noturno.",
      descEn: "One of the very best bistros in Belém (Umarizal). A must-visit for dinner."
    },
    {
      id: "la-traviata",
      nome: "#3 La Traviata",
      nomeEn: "#3 La Traviata",
      cat: "favoritos",
      dias: [1, 3, 7],
      lat: -1.4512,
      lng: -48.4865,
      desc: "Clássico tradicional italiano de Belém — no Top 3 pessoal do Renato.",
      descEn: "Traditional Italian classic in Belém — in Renato's personal Top 3."
    },
    {
      id: "velho-moinho",
      nome: "#4 Velho Moinho",
      nomeEn: "#4 Velho Moinho",
      cat: "favoritos",
      dias: [1, 3, 7],
      lat: -1.4472,
      lng: -48.4895,
      desc: "Referência tradicional em Belém, muito procurado por quem busca sabor e tradição.",
      descEn: "Long-standing Belém favorite for hearty, traditional dining."
    },
    {
      id: "tio-armenio",
      nome: "#5 Tio Armênio (Estação das Docas)",
      nomeEn: "#5 Tio Armênio (Estação das Docas)",
      cat: "favoritos",
      dias: [1, 3, 7],
      lat: -1.4486,
      lng: -48.5008,
      desc: "Dentro da Estação das Docas: praticidade, conforto e pratos muito bem servidos com vista da baía.",
      descEn: "Inside Estação das Docas: great dishes and comfort right on the waterfront."
    },
    {
      id: "ver-o-acai-umarizal",
      nome: "Ver-o-Açaí (Umarizal)",
      nomeEn: "Ver-o-Açaí (Umarizal)",
      cat: "regional",
      dias: [1, 3, 7],
      lat: -1.4418,
      lng: -48.4864,
      desc: "Indicação de belenense nato: deveria estar entre os primeiros da lista! Açaí autêntico acompanhado de peixe frito.",
      descEn: "Local favorite for authentic thick Pará açaí paired with crispy fried fish."
    },
    {
      id: "casa-do-saulo",
      nome: "Casa do Saulo (Onze Janelas)",
      nomeEn: "Casa do Saulo (Onze Janelas)",
      cat: "regional",
      dias: [1, 3, 7],
      lat: -1.4555,
      lng: -48.5058,
      desc: "Cozinha amazônica/tapajônica de alto nível na Cidade Velha com vista panorâmica da Baía do Guajará.",
      descEn: "High-end Amazonian/Tapajonic cuisine in the historic quarter overlooking Guajará Bay."
    },
    {
      id: "tacaca-do-renato",
      nome: "Tacacá do Renato",
      nomeEn: "Tacacá do Renato",
      cat: "regional",
      dias: [1, 3, 7],
      lat: -1.4498,
      lng: -48.4892,
      desc: "Parada obrigatória para provar o verdadeiro tacacá (tucupi, jambu, goma e camarão) recomendado por quem entende.",
      descEn: "Must-stop for authentic hot tacacá (tucupi broth, jambu, tapioca starch, and shrimp)."
    },
    {
      id: "sorveteria-cairu",
      nome: "Sorveteria Cairu (As Melhores do Mundo)",
      nomeEn: "Cairu Ice Cream (World-Famous)",
      cat: "regional",
      dias: [1, 3, 7],
      lat: -1.4490,
      lng: -48.5003,
      desc: "Reconhecida internacionalmente entre as melhores sorveterias do mundo! Sabores amazônicos imperdíveis: bacuri, cupuaçu, taperebá, açaí e castanha-do-pará (Estação das Docas, shoppings e matriz).",
      descEn: "Internationally acclaimed among the world's best ice cream parlors! Must-try Amazonian flavors: bacuri, cupuaçu, taperebá, and açaí."
    },
    {
      id: "sorveteria-blaus",
      nome: "Sorveteria Blaus",
      nomeEn: "Blaus Ice Cream",
      cat: "regional",
      dias: [1, 3, 7],
      lat: -1.4457,
      lng: -48.4832,
      desc: "Clássico histórico de Belém ao lado da Cairu — parada obrigatória para quem busca os melhores sorvetes da cidade.",
      descEn: "Belém classic alongside Cairu — an essential stop for the city's finest regional ice cream."
    },
    {
      id: "sorveteria-santa-clara",
      nome: "Sorveteria Santa Clara (Umarizal)",
      nomeEn: "Santa Clara Ice Cream (Umarizal)",
      cat: "regional",
      dias: [1, 3, 7],
      lat: -1.4444,
      lng: -48.4858,
      desc: "Pertinho do Porpino Burger no Umarizal — excelente opção de sorvetes artesanais e regionais.",
      descEn: "Right near Porpino Burger in Umarizal — great spot for artisanal and regional ice cream."
    },
    {
      id: "amazonia-na-cuia",
      nome: "Amazônia na Cuia",
      nomeEn: "Amazônia na Cuia",
      cat: "regional",
      dias: [1, 3, 7],
      lat: -1.4479,
      lng: -48.4884,
      desc: "Pratos típicos paraenses servidos com capricho e tempero regional autêntico.",
      descEn: "Authentic Pará dishes served with traditional regional seasoning."
    },
    {
      id: "mirakuru",
      nome: "Mirakuru (Joia Escondida)",
      nomeEn: "Mirakuru (Hidden Gem)",
      cat: "favoritos",
      dias: [3, 7],
      lat: -1.4439,
      lng: -48.4841,
      desc: "Trav. Soares Carneiro, 770 (Umarizal). Um dos melhores de Belém e quase nenhum turista conhece!",
      descEn: "One of Belém's best spots that almost no tourist knows about (Umarizal)."
    },
    {
      id: "pizza-do-fabio",
      nome: "Pizza do Fábio",
      nomeEn: "Pizza do Fábio",
      cat: "favoritos",
      dias: [3, 7],
      lat: -1.4465,
      lng: -48.4852,
      desc: "Top 5 do Renato: uma das melhores pizzas de Belém.",
      descEn: "Renato's Top 5: one of the best pizzas in Belém."
    },
    {
      id: "villa-plaza",
      nome: "Restaurante Villa Plaza (Família & Kids)",
      nomeEn: "Villa Plaza Restaurant (Family & Kids)",
      cat: "favoritos",
      dias: [3, 7],
      lat: -1.4503,
      lng: -48.4748,
      desc: "Av. Gov. José Malcher, 2388 (São Brás). Excelente para famílias: comida variada, pizza muito boa e playground infantil (pago à parte).",
      descEn: "São Brás (Av. Gov. José Malcher, 2388). Great for families: great food, delicious pizza, and kids' playground (paid separately)."
    },
    {
      id: "famiglia-ditalia",
      nome: "Famiglia D'Italia (Shopping Boulevard)",
      nomeEn: "Famiglia D'Italia (Boulevard Mall)",
      cat: "favoritos",
      dias: [3, 7],
      lat: -1.4451,
      lng: -48.4893,
      desc: "Massas e gastronomia italiana espetaculares dentro do Shopping Boulevard.",
      descEn: "Spectacular Italian cuisine inside Boulevard Shopping Mall."
    },
    {
      id: "cantina-italiana",
      nome: "Cantina Italiana (Nazaré)",
      nomeEn: "Cantina Italiana (Nazaré)",
      cat: "favoritos",
      dias: [3, 7],
      lat: -1.4521,
      lng: -48.4858,
      desc: "Trav. Benjamin Constant, 1401 (Nazaré). Cantina tradicional belenense com massas e pratos italianos muito bem recomendados.",
      descEn: "Traditional Italian trattoria in Nazaré (Trav. Benjamin Constant, 1401) highly recommended by locals."
    },
    {
      id: "libanes",
      nome: "Restaurante Libanês",
      nomeEn: "Libanês Restaurant",
      cat: "favoritos",
      dias: [3, 7],
      lat: -1.4469,
      lng: -48.4879,
      desc: "Culinária árabe/libanesa espetacular e super tradicional em Belém.",
      descEn: "Spectacular, traditional Lebanese/Middle Eastern cuisine in Belém."
    },
    {
      id: "xicara-da-silva",
      nome: "Xícara da Silva (Doca)",
      nomeEn: "Xícara da Silva (Doca Ave)",
      cat: "favoritos",
      dias: [3, 7],
      lat: -1.4463,
      lng: -48.4902,
      desc: "Av. Visconde de Souza Franco, 978-A. Um dos melhores restaurantes e pizzarias da Doca.",
      descEn: "One of the finest restaurants and pizzerias along Doca Avenue."
    },
    {
      id: "porpino-burger",
      nome: "Porpino Burger",
      nomeEn: "Porpino Burger",
      cat: "favoritos",
      dias: [3, 7],
      lat: -1.4442,
      lng: -48.4855,
      desc: "Um dos melhores hambúrgueres artesanais de Belém.",
      descEn: "One of the best craft burgers in Belém."
    },
    {
      id: "sushi-boulevard",
      nome: "Sushi Boulevard",
      nomeEn: "Sushi Boulevard",
      cat: "favoritos",
      dias: [3, 7],
      lat: -1.4455,
      lng: -48.4890,
      desc: "Excelente opção de culinária japonesa em Belém.",
      descEn: "Great Japanese sushi option in Belém."
    },
    {
      id: "varanda-boi-novo",
      nome: "Varanda Boi Novo",
      nomeEn: "Varanda Boi Novo Steakhouse",
      cat: "favoritos",
      dias: [3, 7],
      lat: -1.4412,
      lng: -48.4820,
      desc: "A melhor churrascaria de Belém segundo o Renato!",
      descEn: "Renato's pick for the best Brazilian steakhouse (churrascaria) in Belém."
    },
    {
      id: "manga-jambu",
      nome: "Manga Jambu (Música ao Vivo)",
      nomeEn: "Manga Jambu (Live Music)",
      cat: "noite",
      dias: [3, 7],
      lat: -1.4426,
      lng: -48.4883,
      desc: "Rua Cônego Jerônimo Pimentel, 373 (Umarizal). Um dos melhores restaurantes com apresentações de banda ao vivo.",
      descEn: "Great gastrobar in Umarizal featuring live band performances."
    },
    {
      id: "pemanet",
      nome: "Pemanet (Umarizal)",
      nomeEn: "Pemanet (Umarizal)",
      cat: "noite",
      dias: [3, 7],
      lat: -1.4428,
      lng: -48.4881,
      desc: "Rua Cônego Jerônimo Pimentel, 303 (em frente ao Manga Jambu). Restaurante contemporâneo e espaço de convivência com gastronomia, drinks e música.",
      descEn: "Across from Manga Jambu in Umarizal: contemporary restaurant and social spot with great food, cocktails, and music."
    },
    {
      id: "porto-ver-o-rio",
      nome: "Porto Ver-o-Rio (Restaurante no Barco)",
      nomeEn: "Porto Ver-o-Rio (Floating Boat Restaurant)",
      cat: "noite",
      dias: [3, 7],
      lat: -1.4415,
      lng: -48.4979,
      desc: "Experiência única: restaurante espetacular dentro de um barco na orla de Belém (Av. Mal. Hermes).",
      descEn: "Unique experience: spectacular restaurant set inside a boat on Belém's riverfront."
    },
    {
      id: "carne-de-sol-picui",
      nome: "Carne de Sol do Picuí (Marco)",
      nomeEn: "Carne de Sol do Picuí",
      cat: "favoritos",
      dias: [7],
      lat: -1.4335,
      lng: -48.4638,
      desc: "Um dos melhores nordestinos em Belém (Trav. Mauriti). Recomendação especial do Renato: peça o Purê de Queijo!",
      descEn: "One of the top Northeastern Brazilian spots in Belém. Special tip: order the famous Cheese Purée!"
    },
    {
      id: "porco-voador",
      nome: "Porco Voador (Música ao Vivo)",
      nomeEn: "Porco Voador (Live Music)",
      cat: "noite",
      dias: [3, 7],
      lat: -1.4461,
      lng: -48.4828,
      desc: "Trav. 14 de Março, 812 (Umarizal). Defumados, cortes suínos e música ao vivo.",
      descEn: "Smoked meats, pork specialties, and live music in Umarizal."
    },
    {
      id: "marujos-docas",
      nome: "Marujos (Estação das Docas)",
      nomeEn: "Marujos (Estação das Docas)",
      cat: "noite",
      dias: [1, 3, 7],
      lat: -1.4484,
      lng: -48.5002,
      desc: "Na Estação das Docas, excelente para curtir música ao vivo à noite na beira da baía.",
      descEn: "At Estação das Docas, great for enjoying live music by the bay at night."
    },
    {
      id: "amazon-beer",
      nome: "Amazon Beer (Cervejaria Artesanal)",
      nomeEn: "Amazon Beer (Craft Brewery)",
      cat: "noite",
      dias: [1, 3, 7],
      lat: -1.4491,
      lng: -48.5009,
      desc: "Produção regional de cerveja artesanal dentro do próprio restaurante na Estação das Docas (prove as cervejas com frutas amazônicas).",
      descEn: "On-site craft brewery inside Estação das Docas featuring Amazonian fruit beers."
    }
  ];

  // ------------------------------------------------------------------------
  // 3. TEMA CLARO / ESCURO
  // ------------------------------------------------------------------------
  function initTema() {
    var btn = document.getElementById("btn-tema");
    if (!btn) return;
    function syncIcon() {
      var escuro = document.documentElement.getAttribute("data-tema") === "escuro";
      btn.textContent = escuro ? "☀️" : "🌙";
      btn.title = escuro ? "Ativar tema claro" : "Ativar tema escuro";
    }
    syncIcon();
    btn.addEventListener("click", function () {
      var atual = document.documentElement.getAttribute("data-tema") === "escuro" ? "claro" : "escuro";
      document.documentElement.setAttribute("data-tema", atual);
      document.cookie = "pt_tema=" + atual + ";path=/;max-age=31536000;SameSite=Lax";
      syncIcon();
    });
  }

  // ------------------------------------------------------------------------
  // 4. TRADUÇÃO PT-BR / EN
  // ------------------------------------------------------------------------
  var currentLang = "pt";
  function applyLang(lang) {
    currentLang = lang === "en" ? "en" : "pt";
    try { localStorage.setItem("pt_belem_lang", currentLang); } catch (e) {}
    document.documentElement.lang = currentLang === "en" ? "en" : "pt-BR";

    document.querySelectorAll(".lang-btn").forEach(function (b) {
      b.classList.toggle("ativo", b.getAttribute("data-lang") === currentLang);
    });

    document.querySelectorAll("[data-pt][data-en]").forEach(function (el) {
      var txt = el.getAttribute("data-" + currentLang);
      if (txt !== null) {
        if (el.hasAttribute("data-html")) el.innerHTML = txt;
        else el.textContent = txt;
      }
    });

    if (window._renderBelemMapMarkers) {
      window._renderBelemMapMarkers();
    }
  }

  function initLang() {
    var saved = "pt";
    try { saved = localStorage.getItem("pt_belem_lang") || "pt"; } catch (e) {}
    document.querySelectorAll(".lang-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyLang(btn.getAttribute("data-lang"));
      });
    });
    if (saved === "en") applyLang("en");
  }

  // ------------------------------------------------------------------------
  // 5. MAPA INTERATIVO LEAFLET
  // ------------------------------------------------------------------------
  function initMapa() {
    var mapEl = document.getElementById("mapaBelem");
    if (!mapEl || typeof L === "undefined") return;

    var diaFiltroPage = parseInt(mapEl.getAttribute("data-dia") || "0", 10);
    var catAtiva = "todos";

    var center = diaFiltroPage === 7 ? [-1.18, -48.47] : [-1.451, -48.490];
    var zoom = diaFiltroPage === 7 ? 9 : 13;

    var map = L.map("mapaBelem", { scrollWheelZoom: false }).setView(center, zoom);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap"
    }).addTo(map);

    var layerGroup = L.layerGroup().addTo(map);
    var cores = {
      "atracao": "#b45309",
      "favoritos": "#dc2626",
      "regional": "#047857",
      "noite": "#7c3aed",
      "natureza": "#0284c7"
    };

    window._renderBelemMapMarkers = function () {
      layerGroup.clearLayers();
      var bounds = [];
      window.PONTOS_BELEM.forEach(function (p) {
        if (diaFiltroPage > 0 && p.dias.indexOf(diaFiltroPage) === -1) return;
        if (catAtiva !== "todos" && p.cat !== catAtiva) return;

        var cor = cores[p.cat] || "#b45309";
        var marker = L.circleMarker([p.lat, p.lng], {
          radius: 9,
          fillColor: cor,
          color: "#ffffff",
          weight: 2.5,
          opacity: 1,
          fillOpacity: 0.92
        });

        var nome = currentLang === "en" ? p.nomeEn : p.nome;
        var desc = currentLang === "en" ? p.descEn : p.desc;
        var gmaps = "https://www.google.com/maps/search/?api=1&query=" + p.lat + "," + p.lng;
        var lblMaps = currentLang === "en" ? "Open in Google Maps ↗" : "Abrir no Google Maps ↗";

        marker.bindPopup(
          '<div style="min-width:210px;font-family:Plus Jakarta Sans,sans-serif">' +
            '<strong style="font-size:14px;color:#1c1917">' + nome + "</strong>" +
            '<p style="margin:6px 0 8px;font-size:12.5px;color:#44403c;line-height:1.45">' + desc + "</p>" +
            '<a href="' + gmaps + '" target="_blank" rel="noopener" style="font-size:12px;font-weight:700;color:#b45309">' + lblMaps + "</a>" +
          "</div>"
        );
        marker.addTo(layerGroup);
        bounds.push([p.lat, p.lng]);
      });

      if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [32, 32], maxZoom: 14 });
      }
    };

    document.querySelectorAll(".mapa-filtro-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll(".mapa-filtro-btn").forEach(function (b) { b.classList.remove("ativo"); });
        btn.classList.add("ativo");
        catAtiva = btn.getAttribute("data-cat") || "todos";
        window._renderBelemMapMarkers();
      });
    });

    window._renderBelemMapMarkers();
  }

  // ------------------------------------------------------------------------
  // 6. EMBED AUTOMÁTICO YOUTUBE PENNER VIAJANDO
  // ------------------------------------------------------------------------
  function initVideoSlot() {
    var container = document.getElementById("pennerViajandoVideoSlot");
    if (!container) return;
    var key = container.getAttribute("data-video-key") || "hub";
    var ytId = (window.VIDEOS_PENNER_VIAJANDO && window.VIDEOS_PENNER_VIAJANDO[key]) || "";
    if (ytId && ytId.trim().length >= 6) {
      container.innerHTML =
        '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(ytId.trim()) +
        '" title="Penner Viajando — Belém do Pará" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>';
    }
  }

  // ------------------------------------------------------------------------
  // 7. FAQ ACORDEÃO
  // ------------------------------------------------------------------------
  function initFaq() {
    document.querySelectorAll(".faq-q").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var item = btn.closest(".faq-item");
        if (!item) return;
        var aberto = item.classList.toggle("aberto");
        var icon = btn.querySelector(".faq-ico");
        if (icon) icon.textContent = aberto ? "−" : "+";
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initTema();
    initLang();
    initMapa();
    initVideoSlot();
    initFaq();
  });
})();
