/* Madeira Trail Tales · trail stories.
   One entry per trail, keyed by the trail id used in data/trails.js ('pr-22', 'pr-15'...).
   Trails without an entry keep the plain stop-sticker album. Hand-edited file (data/trails.js
   is generated and must not be edited; this one is not generated).

   Every text a visitor reads is bilingual: { en: '...', pt: '...' } (pt = European Portuguese).
   Facts must come from a named source. Anything that is not confirmed is said so in the text
   (notice, status 'estimate', provisional) instead of being left out.

   HOW TO ADD YOUR TRAIL: copy this template into STORIES under your trail id and fill it in.

   'pr-00': {
     slug: 'my-story',                       // short id for the story itself
     status: 'playable',                     // 'playable' | 'draft' (draft: shown as "coming soon")
     title: { en, pt }, character: { en, pt }, area: { en, pt },
     summary: { en, pt },                    // two or three lines for cards and the trail header
     intro: { en, pt },                      // optional: longer story text
     connection: { en, pt },                 // optional: how the story connects to the place (with sources)
     whyAlternative: { en, pt },             // why this is a quieter alternative
     durationText: { en, pt }, routeNote: { en, pt },
     pointsNote: { en, pt },                 // how reliable the chapter coordinates are
     evidence: { en, pt },                   // optional: what is documented and what is creative
     facts: [{ value: { en, pt }, label: { en, pt } }],
     safety: [{ en, pt }],
     sources: [{ label: { en, pt }, url: 'https://...' | null }],
     chapters: [{
       id: 'pr-00-h1',                       // sticker id: never change it once published (albums store it)
       n: 1,
       title, place, story: { en, pt },
       quote: { en, pt },                    // optional: line shown when the chapter opens
       source: { en, pt },                   // short citation for this chapter's facts
       notice: { en, pt },                   // optional: warning or caveat (closures, provisional spots...)
       artifact: { name: { en, pt }, text: { en, pt } },   // optional: object that sums up the chapter
       filter: { id: 'my-filter', en, pt },  // description for the 2D/3D team; not rendered by the app
       unlock: { type: 'gps', radiusM: 150,  // one or more points; the nearest one counts
                 points: [{ lat, lon, label: { en, pt }, status: 'confirmed' | 'estimate' }] },
            // or { type: 'qr', demoCode: 'MTT-...-DEMO', where: { lat, lon, label, status } }
       tier: 'hidden',                       // quietness rating used for points: busy | quiet | hidden | secret
       km: 1.2,                              // position along the trail, or null when off the trail
       offTrail: false,                      // true for chapters in a village or town off the trail
       image: { src: 'img/x.jpg', concept: true, alt: { en, pt } }   // optional
     }]
   }

   Tier note: like the existing PR 15 chapters, story chapters are rated 'hidden' for now
   (provisional, same rule as the rest of the app). */

window.STORIES = {
  /* ------------------------------------------------------------------
     PR 22 · Laurel & Lava — The Forest Guardian
     Ported from the teammate's prototype (prototypes/laurel-lava/js/experiences/laurel-lava.js).
     Source for all content: the mentor's "Chão dos Louros — Trail Briefing" and the
     Laurel & Lava page; chapter citations as given in the prototype.
     Coordinates: only the São Vicente caves are confirmed (Wikipedia). Every other point is a
     planning ESTIMATE from the briefing, not for navigation. Statuses and radii are copied
     unchanged from the prototype. Chapters 4 and 5 are in São Vicente, off the trail.
     ------------------------------------------------------------------ */
  'pr-22': {
    slug: 'laurel-lava',
    status: 'playable',
    title: { en: 'Laurel & Lava', pt: 'Louro & Lava' },
    character: { en: 'The Forest Guardian', pt: 'O Guardião da Floresta' },
    area: { en: 'São Vicente, north coast', pt: 'São Vicente, costa norte' },
    summary: {
      en: 'Walk the laurel forest of Chão dos Louros, follow the valley down to São Vicente’s lava and its chapel on a basalt rock, and finish with espetada grilled on a laurel stick.',
      pt: 'Percorra a floresta de louros do Chão dos Louros, siga o vale até à lava de São Vicente e à sua capela sobre uma rocha de basalto, e termine com uma espetada grelhada em pau de louro.'
    },
    whyAlternative: {
      en: 'An easy, family-friendly alternative to crowded Laurissilva icons such as Fanal or Queimadas. The park is quiet on weekdays and busy with local families at weekends, so timing is the main tool.',
      pt: 'Uma alternativa fácil e boa para famílias aos ícones da Laurissilva mais concorridos, como o Fanal ou as Queimadas. O parque é tranquilo durante a semana e cheio de famílias locais ao fim de semana, por isso escolher o dia é a principal ferramenta.'
    },
    durationText: {
      en: 'Half day: 45 min loop on foot, then a short drive down the ER 228 to São Vicente',
      pt: 'Meio dia: 45 min a pé no percurso circular e depois uma curta viagem de carro pela ER 228 até São Vicente'
    },
    routeNote: {
      en: 'Point sequence, not a track. Replace with the official IFCN GPX.',
      pt: 'Sequência de pontos, não é um traçado. Substituir pelo GPX oficial do IFCN.'
    },
    pointsNote: {
      en: 'The first three points are provisional positions on the OpenStreetMap trail line, not verified stopping places. Only the São Vicente caves position is confirmed; the other village points are estimates.',
      pt: 'Os três primeiros pontos são posições provisórias no traçado do OpenStreetMap, não locais de paragem verificados. Só a posição das Grutas de São Vicente está confirmada; os outros pontos na vila são estimativas.'
    },
    facts: [
      { value: { en: 'Route', pt: 'Percurso' }, label: { en: '1.9 km circular route through the forest park', pt: 'Percurso circular de 1,9 km pelo parque florestal' } },
      { value: { en: 'Duration', pt: 'Duração' }, label: { en: 'About 45 minutes on foot', pt: 'Cerca de 45 minutos a pé' } },
      { value: { en: 'Difficulty', pt: 'Dificuldade' }, label: { en: 'Easy, according to Visit Madeira', pt: 'Fácil, segundo o Visit Madeira' } },
      { value: { en: 'Altitude', pt: 'Altitude' }, label: { en: '830–890 m above sea level', pt: '830–890 m acima do nível do mar' } },
      { value: { en: 'Accessibility', pt: 'Acessibilidade' }, label: { en: 'Not wheelchair accessible: forest track with short steep sections, which can become muddy.', pt: 'Não acessível a cadeiras de rodas: caminho florestal com troços íngremes curtos, que pode ficar lamacento.' } }
    ],
    safety: [
      { en: 'Protected forest (Natura 2000, UNESCO Laurissilva): never pick or cut laurel, never disturb wildlife.',
        pt: 'Floresta protegida (Natura 2000, Laurissilva da UNESCO): nunca apanhe nem corte louro e nunca perturbe os animais.' },
      { en: 'Fog and wet ground make roots and mud slippery on the loop.',
        pt: 'O nevoeiro e o chão molhado tornam as raízes e a lama escorregadias no percurso.' },
      { en: 'Check the São Vicente caves opening status before you go. Chapter 4 also unlocks at the chapel.',
        pt: 'Confirme o estado de abertura das Grutas de São Vicente antes de ir. O capítulo 4 também se desbloqueia na capela.' },
      { en: 'Check current trail access and payment requirements with IFCN before visiting.',
        pt: 'Confirme as condições de acesso e pagamento do percurso junto do IFCN antes da visita.' }
    ],
    sources: [
      { label: { en: 'Chão dos Louros — Trail Briefing (mentor’s briefing; source for all Laurel & Lava content)', pt: 'Chão dos Louros — Trail Briefing (briefing do mentor; fonte de todo o conteúdo de Louro & Lava)' }, url: null },
      { label: { en: 'Elucidário Madeirense — Loureiro, Lauraceae and Capela entries', pt: 'Elucidário Madeirense — entradas Loureiro, Lauraceae e Capela' }, url: null },
      { label: { en: 'Visit Madeira — PR 22 and São Vicente caves', pt: 'Visit Madeira — PR 22 e Grutas de São Vicente' }, url: null },
      { label: { en: 'Wikipedia — São Vicente caves (position of the caves)', pt: 'Wikipédia — Grutas de São Vicente (posição das grutas)' }, url: null },
      { label: { en: 'idealista and Sábado — espetada', pt: 'idealista e Sábado — espetada' }, url: null }
    ],
    chapters: [
      {
        id: 'pr-22-h1', n: 1,
        image: { src: 'img/chaos do lorus/The Plateau of Laures.jpeg' },
        title: { en: 'The Plateau of Laurels', pt: 'O Planalto dos Louros' },
        place: { en: 'Chão dos Louros forest park — start of PR 22', pt: 'Parque florestal do Chão dos Louros — início do PR 22' },
        story: {
          en: 'Laurel berries were once boiled and pressed in cloth bags; the oil was skimmed off and burned to light rural homes. A decree of 14 September 1651 gave the Count of Vimioso, lord of Machico, the sole right to sell and export laurel berries.',
          pt: 'Antigamente, as bagas de louro eram cozidas e espremidas em sacos de pano; o óleo era retirado da superfície e queimado para iluminar as casas rurais. Um decreto de 14 de setembro de 1651 deu ao Conde de Vimioso, senhor de Machico, o direito exclusivo de vender e exportar bagas de louro.'
        },
        source: { en: 'Elucidário Madeirense — Loureiro', pt: 'Elucidário Madeirense — Loureiro' },
        artifact: {
          name: { en: 'Laurel-oil lamp', pt: 'Lamparina de óleo de louro' },
          text: { en: 'Laurel berries were boiled and pressed in cloth bags; the oil lit rural homes.', pt: 'As bagas de louro eram cozidas e espremidas em sacos de pano; o óleo iluminava as casas rurais.' }
        },
        filter: {
          id: 'laurel-lamp',
          en: 'Laurel lamp: warm lamplight tint and vignette, a laurel crown with berries that the visitor drags onto their head and resizes, and a clay oil lamp with a flickering flame.',
          pt: 'Lamparina de louro: tom quente de lamparina com vinheta, uma coroa de louro com bagas que o visitante arrasta para a cabeça e redimensiona, e uma lamparina de barro com chama a tremeluzir.'
        },
        unlock: {
          type: 'gps', radiusM: 150,
          points: [{ lat: 32.76032, lon: -17.01742, label: { en: 'Park entrance (PR 22 start)', pt: 'Entrada do parque (início do PR 22)' }, status: 'estimate' }]
        },
        tier: 'hidden', km: null, offTrail: false,
        image: {
          src: 'img/laurel-lamp.jpg', concept: true,
          alt: { en: 'Concept illustration: a laurel crown and a floating oil lamp in the laurel forest', pt: 'Ilustração conceptual: uma coroa de louro e uma lamparina a flutuar na floresta de louro' }
        }
      },
      {
        id: 'pr-22-h2', n: 2,
        image: { src: 'img/chaos do lorus/Madeira Mahogany.jpeg' },
        title: { en: 'Madeira Mahogany', pt: 'Mogno da Madeira' },
        place: { en: 'The laurel loop, inner forest', pt: 'O percurso dos louros, interior da floresta' },
        story: {
          en: 'Til, vinhático and laurel grow side by side. Vinhático, a laurel-family tree, was exported to England in the 18th century as “Madeira mahogany”. Til heartwood turns black after about 40 years, and old grain chests were made of til.',
          pt: 'O til, o vinhático e o louro crescem lado a lado. O vinhático, uma árvore da família do louro, foi exportado para Inglaterra no século XVIII como «mogno da Madeira». O cerne do til fica negro ao fim de cerca de 40 anos, e as antigas arcas de cereais eram feitas de til.'
        },
        source: { en: 'Elucidário Madeirense — Lauraceae', pt: 'Elucidário Madeirense — Lauraceae' },
        artifact: {
          name: { en: 'Vinhático plank', pt: 'Tábua de vinhático' },
          text: { en: 'Exported to England in the 18th century as “Madeira mahogany”.', pt: 'Exportado para Inglaterra no século XVIII como «mogno da Madeira».' }
        },
        filter: {
          id: 'wood-grain',
          en: 'Wood grain: a wood-grain frame in til, vinhático or laurel (the visitor picks the tree in view) with a name plaque and one fact: til heartwood turns black after about 40 years; vinhático was exported as “Madeira mahogany”; laurel berries once lit rural homes.',
          pt: 'Veio da madeira: moldura com veio de til, vinhático ou louro (o visitante escolhe a árvore que tem à frente) com uma placa com o nome e um facto: o cerne do til fica negro ao fim de cerca de 40 anos; o vinhático foi exportado como «mogno da Madeira»; as bagas de louro iluminavam as casas rurais.'
        },
        unlock: {
          type: 'gps', radiusM: 150,
          points: [{ lat: 32.75864, lon: -17.01549, label: { en: 'Laurel loop', pt: 'Percurso dos louros' }, status: 'estimate' }]
        },
        tier: 'hidden', km: null, offTrail: false,
        image: {
          src: 'img/firecrest.jpg', concept: true,
          alt: { en: 'Concept illustration: a Madeira firecrest on a hiker’s head in a carved wooden frame', pt: 'Ilustração conceptual: um bis-bis na cabeça de uma caminhante, numa moldura de madeira entalhada' }
        }
      },
      {
        id: 'pr-22-h3', n: 3,
        image: { src: 'img/chaos do lorus/Where the Pilgrims Rest.jpeg' },
        title: { en: 'Where the Pilgrims Rest', pt: 'Onde os Romeiros Descansam' },
        place: { en: 'Natural viewpoint over the São Vicente valley', pt: 'Miradouro natural sobre o vale de São Vicente' },
        story: {
          en: 'By tradition, pilgrims coming back from the Senhor Bom Jesus festival in Ponta Delgada gather here on the first Sunday of September.',
          pt: 'Por tradição, os romeiros que regressam da festa do Senhor Bom Jesus, na Ponta Delgada, juntam-se aqui no primeiro domingo de setembro.'
        },
        source: { en: 'Visit Madeira — PR 22', pt: 'Visit Madeira — PR 22' },
        artifact: {
          name: { en: 'Pilgrims’ path', pt: 'Caminho dos romeiros' },
          text: { en: 'Pilgrims back from Senhor Bom Jesus gather here on the first Sunday of September.', pt: 'Os romeiros que regressam do Senhor Bom Jesus juntam-se aqui no primeiro domingo de setembro.' }
        },
        filter: {
          id: 'valley',
          en: 'Valley line: a schematic outline of the valley in the lower part of the frame, so faces stay clear, with the sea and an animated dashed route from Chão dos Louros down to São Vicente and the Atlantic. Schematic, not a map.',
          pt: 'Linha do vale: contorno esquemático do vale na parte de baixo da imagem, para os rostos ficarem livres, com o mar e um percurso tracejado animado do Chão dos Louros até São Vicente e ao Atlântico. Esquemático, não é um mapa.'
        },
        unlock: {
          type: 'gps', radiusM: 150,
          points: [{ lat: 32.75776, lon: -17.01788, label: { en: 'Provisional point on the trail (viewpoint not verified)', pt: 'Ponto provisório no percurso (miradouro não verificado)' }, status: 'estimate' }]
        },
        tier: 'hidden', km: null, offTrail: false,
        image: {
          src: 'img/valley.jpg', concept: true,
          alt: { en: 'Concept illustration: the misty laurel valley down to the Atlantic behind a hiker', pt: 'Ilustração conceptual: o vale de louro com neblina até ao Atlântico atrás de um caminhante' }
        }
      },
      {
        id: 'pr-22-h4', n: 4,
        image: { src: 'img/chaos do lorus/890000Yerars of Lava.jpeg' },
        title: { en: '890,000 Years of Lava', pt: '890 000 Anos de Lava' },
        place: { en: 'São Vicente: caves and the chapel on the rock', pt: 'São Vicente: grutas e a capela sobre a rocha' },
        story: {
          en: 'The caves are lava tubes from an eruption in Paul da Serra; locals revealed them in 1885 and they opened to the public in 1996. Nearby, in 1692, the people built a chapel to São Vicente on a solitary basalt block at the river mouth.',
          pt: 'As grutas são tubos de lava de uma erupção no Paul da Serra; os habitantes deram-nas a conhecer em 1885 e abriram ao público em 1996. Ali perto, em 1692, o povo construiu uma capela a São Vicente num bloco solitário de basalto na foz da ribeira.'
        },
        source: { en: 'Visit Madeira, Wikipedia, Elucidário — Capela', pt: 'Visit Madeira, Wikipédia, Elucidário — Capela' },
        notice: {
          en: 'Check the caves opening status before visiting. This chapter also unlocks at the chapel.',
          pt: 'Confirme o estado de abertura das grutas antes da visita. Este capítulo também se desbloqueia na capela.'
        },
        artifact: {
          name: { en: 'Basalt block, 1692', pt: 'Bloco de basalto, 1692' },
          text: { en: 'The chapel to São Vicente was built on a single basalt block at the river mouth.', pt: 'A capela de São Vicente foi construída sobre um único bloco de basalto na foz da ribeira.' }
        },
        filter: {
          id: 'lava-glow',
          en: 'Lava glow: lava light rising behind the visitor, with an orange tint, glowing pools of light, embers floating upwards and a cracked basalt crust along the bottom edge.',
          pt: 'Brilho de lava: luz de lava a subir atrás do visitante, com um tom alaranjado, focos de luz incandescente, brasas a subir e uma crosta de basalto rachada no fundo da imagem.'
        },
        unlock: {
          type: 'gps', radiusM: 120,
          points: [
            { lat: 32.797722, lon: -17.042556, label: { en: 'Grutas de São Vicente (lava tubes)', pt: 'Grutas de São Vicente (tubos de lava)' }, status: 'confirmed' },
            { lat: 32.8037, lon: -17.0436, label: { en: 'Capela de São Vicente (chapel on the rock)', pt: 'Capela de São Vicente (capela sobre a rocha)' }, status: 'estimate' }
          ]
        },
        tier: 'hidden', km: null, offTrail: true,
        image: {
          src: 'img/lava-glow.jpg', concept: true,
          alt: { en: 'Concept illustration: glowing lava in a basalt cave behind a hiker', pt: 'Ilustração conceptual: lava incandescente numa gruta de basalto atrás de uma caminhante' }
        }
      },
      {
        id: 'pr-22-h5', n: 5,
        image: { src: 'img/chaos do lorus/The laurel table.jpeg' },
        title: { en: 'The Laurel Table', pt: 'A Mesa do Louro' },
        place: { en: 'São Vicente village', pt: 'Vila de São Vicente' },
        story: {
          en: 'Beef cubes with garlic, coarse salt and bay leaves, skewered on laurel sticks and grilled over embers. Beef was expensive, so espetada was mostly a feast-day dish, served with fried maize and bolo do caco with garlic butter. Many places now use metal skewers.',
          pt: 'Cubos de carne de vaca com alho, sal grosso e louro, espetados em paus de louro e grelhados nas brasas. A carne de vaca era cara, por isso a espetada era sobretudo um prato de dias de festa, servido com milho frito e bolo do caco com manteiga de alho. Hoje, muitos sítios usam espetos de metal.'
        },
        source: { en: 'idealista, Sábado, Visit Madeira', pt: 'idealista, Sábado, Visit Madeira' },
        artifact: {
          name: { en: 'Laurel skewer', pt: 'Espeto de louro' },
          text: { en: 'Espetada em pau de louro: beef, garlic, coarse salt and bay, grilled over embers.', pt: 'Espetada em pau de louro: carne de vaca, alho, sal grosso e louro, grelhada nas brasas.' }
        },
        filter: {
          id: 'ember-skewer',
          en: 'Laurel skewer: warm ember light with sparks rising and an espetada on a laurel stick (beef cubes and bay leaves) across the lower third of the frame.',
          pt: 'Espeto de louro: luz quente de brasas com faúlhas a subir e uma espetada em pau de louro (cubos de carne e folhas de louro) no terço inferior da imagem.'
        },
        unlock: {
          type: 'gps', radiusM: 150,
          points: [{ lat: 32.8030, lon: -17.0430, label: { en: 'São Vicente village', pt: 'Vila de São Vicente' }, status: 'estimate' }]
        },
        tier: 'hidden', km: null, offTrail: true,
        image: {
          src: 'img/espetada.jpg', concept: true,
          alt: { en: 'Concept illustration: a hiker biting espetada from a laurel skewer in a tasca', pt: 'Ilustração conceptual: um caminhante a morder espetada num espeto de louro numa tasca' }
        }
      }
    ]
  },

  /* ------------------------------------------------------------------
     PR 15 · Between Witches and Toasts
     Source: team document "PR 15 Story and Filter Experience" (PR15_Story_and_Filters.md)
     and the three sources it cites. The tavern partner is NOT confirmed and is never named.
     Chapter ids pr-15-h1 / pr-15-h2 are the ids already used by the app: keep them, saved
     albums refer to them.
     ------------------------------------------------------------------ */
  'pr-15': {
    slug: 'witches-toasts',
    status: 'playable',
    title: { en: 'Between Witches and Toasts', pt: 'Entre Bruxas e Brindes' },
    character: { en: 'Witches, a werewolf and Bacchus', pt: 'Bruxas, um lobisomem e Baco' },
    area: { en: 'Ribeira da Janela, north-west coast', pt: 'Ribeira da Janela, costa noroeste' },
    summary: {
      en: 'A walk through local folklore that ends with a welcome at a village tasca. Two camera filters connect the walk with a visit to a participating local business.',
      pt: 'Um passeio pelo folclore local que termina com um acolhimento numa tasca da terra. Dois filtros de câmara ligam a caminhada a uma visita a um negócio local participante.'
    },
    intro: {
      en: 'Some paths carry more than footsteps. Alongside the work of carrying wood and wine, communities passed on stories about what might be waiting at a crossroads after midnight. This experience invites visitors into that imaginative world, then back to the warmth of a shared table.',
      pt: 'Há caminhos que guardam mais do que passos. A par do trabalho de carregar lenha e vinho, as comunidades transmitiam histórias sobre o que poderia esperar numa encruzilhada depois da meia-noite. Esta experiência convida os visitantes a entrar nesse mundo imaginário e depois a regressar ao calor de uma mesa partilhada.'
    },
    connection: {
      en: 'The official PR 15 description records the trail’s use for reaching forest resources and for carrying wine barrels on people’s backs towards southern communities. A first-person account of childhood beliefs heard in Ribeira da Janela recalls witches and werewolves gathering at crossroads after midnight. These are the historical and folkloric starting points of the story.',
      pt: 'A descrição oficial do PR 15 regista o uso da vereda para aceder aos recursos da floresta e para transportar barris de vinho às costas em direção às localidades do sul. Um relato na primeira pessoa sobre crenças ouvidas na infância em Ribeira da Janela recorda bruxas e lobisomens que se juntavam nas encruzilhadas depois da meia-noite. São estes os pontos de partida históricos e folclóricos da história.'
    },
    /* First sentence: PR 15 is not one of the app's crowded icon trails (icon: false in
       data/trails.js). Second sentence: from the document ("a tangible reason to stop,
       order and spend time locally"). */
    whyAlternative: {
      en: 'PR 15 is not one of the crowded icon trails. The story ends in the village, so walkers have a reason to stop, order and spend time locally.',
      pt: 'O PR 15 não é um dos percursos-ícone mais concorridos. A história termina na localidade, o que dá a quem caminha um motivo para parar, consumir e passar tempo na terra.'
    },
    durationText: {
      en: 'A daylight walk (2.7 km one way on the OpenStreetMap line) that ends at a tasca in the village',
      pt: 'Uma caminhada de dia (2,7 km só de ida, segundo o traçado do OpenStreetMap) que termina numa tasca da localidade'
    },
    routeNote: {
      en: 'The official trail ends in Casais de Cima, not at the coast: the onward connection to the tasca still has to be checked.',
      pt: 'O percurso oficial termina nos Casais de Cima, não na costa: falta verificar a ligação até à tasca.'
    },
    pointsNote: {
      en: 'The Witches’ Crossroads point is provisional: a safe stopping point still has to be chosen on the ground. The Bacchus chapter has no GPS point: it opens with the tasca’s QR code.',
      pt: 'O ponto da Encruzilhada das Bruxas é provisório: falta escolher no terreno um ponto de paragem seguro. O capítulo de Baco não tem ponto GPS: abre com o código QR da tasca.'
    },
    evidence: {
      en: 'The trail’s working history and the recorded local beliefs inform the story. The supernatural encounter, its exact placement, the Bacchus transformation and the promotional copy are creative proposals. Both images are generated concept illustrations, not photographs of implemented filters or of partner premises.',
      pt: 'A história de trabalho da vereda e as crenças locais registadas inspiram a história. O encontro sobrenatural, o local exato, a transformação em Baco e os textos promocionais são propostas criativas. As duas imagens são ilustrações conceptuais geradas, não fotografias de filtros implementados nem de instalações de parceiros.'
    },
    facts: [
      { value: { en: '2.7 km', pt: '2,7 km' }, label: { en: 'one way (OpenStreetMap)', pt: 'só de ida (OpenStreetMap)' } },
      { value: { en: '2', pt: '2' }, label: { en: 'story chapters', pt: 'capítulos da história' } },
      { value: { en: 'Daylight', pt: 'De dia' }, label: { en: 'experience', pt: 'experiência' } }
    ],
    safety: [
      { en: 'The walk is designed for daylight. The midnight setting is only a visual effect: never walk the trail after dark.',
        pt: 'A caminhada foi pensada para o dia. A meia-noite é só um efeito visual: nunca faça a vereda depois de escurecer.' },
      { en: 'Check the official trail conditions and access requirements before each visit, and never continue onto a closed trail.',
        pt: 'Confirme o estado oficial da vereda e as condições de acesso antes de cada visita e nunca continue por um percurso fechado.' },
      { en: 'Stop in a safe place before opening the camera.',
        pt: 'Pare num sítio seguro antes de abrir a câmara.' },
      { en: 'Wine and an agreed alcohol-free option unlock the same filter: adults choosing wine, people who do not drink alcohol and younger visitors all get the same experience.',
        pt: 'O vinho e uma opção sem álcool combinada desbloqueiam o mesmo filtro: adultos que escolhem vinho, quem não bebe álcool e os visitantes mais novos têm todos a mesma experiência.' }
    ],
    sources: [
      { label: { en: 'Visit Madeira — PR 15 official route description', pt: 'Visit Madeira — descrição oficial do percurso PR 15' },
        url: 'https://visitmadeira.com/pt/o-que-fazer/exploradores-da-natureza/atividades/caminhadas/pr-15-vereda-da-ribeira-da-janela/' },
      { label: { en: 'Madeira4ever — childhood memories of beliefs heard in Ribeira da Janela (4 November 2009)', pt: 'Madeira4ever — memórias de infância de crenças ouvidas em Ribeira da Janela (4 de novembro de 2009)' },
        url: 'https://madeira4evernews.blogspot.com/2009/11/memorias-lendas-e-superticoes-ditos.html' },
      { label: { en: 'Porto Moniz Municipality — PR 15 route description and finish', pt: 'Câmara Municipal do Porto Moniz — descrição do percurso PR 15 e do final' },
        url: 'https://www.portomoniz.pt/pt/visitantes/atividades-e-experiencias/levadas-e-veredas/veredas/pr-15-vereda-da-ribeira-da-janela' }
    ],
    chapters: [
      {
        id: 'pr-15-h1', n: 1,
        title: { en: 'The Witches’ Crossroads', pt: 'A Encruzilhada das Bruxas' },
        place: { en: 'A safe stopping point on PR 15, still to be chosen on the ground', pt: 'Um ponto de paragem seguro no PR 15, ainda por escolher no terreno' },
        quote: {
          en: '“In Ribeira da Janela, people told of crossroads where witches and werewolves gathered after midnight. Look behind you. Who has joined your walk?”',
          pt: '«Em Ribeira da Janela, contava-se que as bruxas e os lobisomens se juntavam nas encruzilhadas depois da meia-noite. Olhe para trás. Quem se juntou à sua caminhada?»'
        },
        story: {
          en: 'In Ribeira da Janela, people once told of crossroads where witches and werewolves gathered after midnight. At this stop the camera brings that belief to life in daylight: mist gathers, a witch appears between the trees and an unexpected shadow follows the walker.',
          pt: 'Em Ribeira da Janela contava-se que as bruxas e os lobisomens se juntavam nas encruzilhadas depois da meia-noite. Nesta paragem, a câmara dá vida a essa crença em pleno dia: a névoa adensa-se, uma bruxa aparece entre as árvores e uma sombra inesperada segue quem caminha.'
        },
        source: {
          en: 'Madeira4ever — childhood memories of beliefs heard in Ribeira da Janela (2009)',
          pt: 'Madeira4ever — memórias de infância de crenças ouvidas em Ribeira da Janela (2009)'
        },
        notice: {
          en: 'Provisional location: a safe stopping point still has to be chosen and assessed on the ground. A creative interpretation of beliefs recalled locally: it does not claim that this spot is a documented supernatural site.',
          pt: 'Localização provisória: falta escolher e avaliar no terreno um ponto de paragem seguro. É uma interpretação criativa de crenças recordadas localmente: não afirma que este local seja um sítio sobrenatural documentado.'
        },
        filter: {
          id: 'witches',
          en: 'Witches’ Crossroads: violet mist gathers on screen, a mischievous witch appears behind the visitor between the trees and a werewolf-shaped shadow follows on the path. The visitor stays recognisable and can take a photo or a short video. The midnight setting is a visual effect: daytime experience.',
          pt: 'Encruzilhada das Bruxas: uma névoa violeta adensa-se no ecrã, uma bruxa travessa aparece atrás do visitante entre as árvores e uma sombra em forma de lobisomem segue-o no caminho. O visitante continua reconhecível e pode tirar uma fotografia ou gravar um vídeo curto. A meia-noite é um efeito visual: a experiência é de dia.'
        },
        /* PROVISIONAL point: the vertex at 45 % of the longest OpenStreetMap line of PR 15
           (index 18 of 40), exactly what app.js computes today, i.e. about km 1.2.
           It is not a chosen or assessed safe stopping point. */
        unlock: {
          type: 'gps', radiusM: 150, provisional: true,
          points: [{ lat: 32.83729, lon: -17.15813, label: { en: 'Provisional point on the trail line', pt: 'Ponto provisório no traçado do percurso' }, status: 'estimate' }]
        },
        tier: 'hidden', km: 1.2, offTrail: false,
        image: {
          src: 'img/brujas.jpg', concept: true,
          alt: { en: 'Concept illustration: violet mist, a witch and a wolf-shaped shadow', pt: 'Ilustração conceptual: névoa violeta, uma bruxa e uma sombra em forma de lobo' }
        }
      },
      {
        id: 'pr-15-h2', n: 2,
        title: { en: 'The Toast of Bacchus', pt: 'O Brinde de Baco' },
        place: { en: 'A participating tasca in Ribeira da Janela (partner to be confirmed)', pt: 'Uma tasca participante em Ribeira da Janela (parceiro por confirmar)' },
        quote: {
          en: '“You have left the witches behind. Raise your glass and claim your crown. The final transformation is waiting at the table.”',
          pt: '«Deixou as bruxas para trás. Erga o copo e reclame a sua coroa. A transformação final está à sua espera à mesa.»'
        },
        story: {
          en: 'This trail was once used to carry wine barrels on people’s backs towards the south. At the end of the walk, a crown of vine leaves and grapes turns you into the god of wine, bringing the experience to a celebratory close. Bacchus is a creative character for this experience, not a figure from a Madeiran legend.',
          pt: 'Esta vereda foi usada para transportar barris de vinho às costas em direção ao sul. No fim da caminhada, uma coroa de folhas de videira e uvas faz de si o deus do vinho e fecha a experiência em festa. Baco é uma personagem criativa desta experiência, não uma figura de uma lenda da Madeira.'
        },
        source: {
          en: 'Visit Madeira — PR 15 official route description (wine barrels). Bacchus is a creative device.',
          pt: 'Visit Madeira — descrição oficial do percurso PR 15 (barris de vinho). Baco é um recurso criativo.'
        },
        notice: {
          en: 'Unlocked with a QR code that the participating tasca gives after the purchase of an agreed drink. Wine or an agreed alcohol-free option (such as grape must or juice, if available) unlock the same filter. No partner is confirmed yet, and no discount or free drink is assumed.',
          pt: 'Desbloqueia-se com um código QR que a tasca participante entrega após a compra de uma bebida combinada. O vinho ou uma opção sem álcool combinada (como mosto ou sumo de uva, se houver) desbloqueiam o mesmo filtro. Ainda não há nenhum parceiro confirmado e não se pressupõe desconto nem bebida grátis.'
        },
        filter: {
          id: 'bacchus',
          en: 'Toast of Bacchus: a crown of vine leaves and grapes on the visitor’s head, a golden drape (Bacchus costume) and animated vine details. Raising a glass could trigger the final animation.',
          pt: 'Brinde de Baco: uma coroa de folhas de videira e uvas na cabeça do visitante, um manto dourado (traje de Baco) e detalhes de videira animados. Erguer o copo poderia ativar a animação final.'
        },
        /* No GPS check: the QR code is the proof of visit. `where` is only for listing and
           distance sorting: the last stop of PR 15 in data/trails.js (km 2.4), not the tasca. */
        unlock: {
          type: 'qr', demoCode: 'MTT-PR15-BACCHUS-DEMO',
          where: { lat: 32.844163, lon: -17.155062, label: { en: 'End of PR 15 on the OpenStreetMap line (the tasca is still to be confirmed)', pt: 'Final do PR 15 no traçado do OpenStreetMap (a tasca ainda está por confirmar)' }, status: 'estimate' }
        },
        tier: 'hidden', km: 2.4, offTrail: false,
        image: {
          src: 'img/baco.jpg', concept: true,
          alt: { en: 'Concept illustration: a crown of vine leaves and grapes and a golden drape', pt: 'Ilustração conceptual: uma coroa de folhas de videira e uvas e um manto dourado' }
        }
      }
    ]
  }
};
