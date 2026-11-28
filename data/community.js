/* Madeira Trail Tales · Social Corner, points and "Give back to the community".
   Hand-edited file. Every value here is a PROPOSAL for the demo, to be agreed with IFCN, the municipalities and the
   partner businesses before launch. No partner business is confirmed: the partners below are examples.

   POINTS IN THE APP
   - Stickers and completed albums keep the existing rules in app.js (TIERS and BONUS).
   - EARN: extra points for behaviours that help the island (quiet times, trail care, buying local, sharing stories).
   - SPEND: rewards at local partners, unlocked by scanning the partner's QR code or tapping its NFC tag.
   - GIVE: points donated to the goal of one of the team's four trails; partners add a match for every point spent with them.
   Everything is organised by the four trails (packs): partners, rewards, goals and the Social Corner filter.

   Partner code (printed as a QR code and written to an NFC tag at the counter): MTT1:P:<partner id>
   A real launch needs a server-side check (rotating codes, one-time vouchers). The demo checks on the device only. */

window.COMMUNITY = {
  // Earning rules. pts = points per action; limit = how often it counts.
  earn: [
    { id: 'quiet-time', pts: 2, limit: 'perSticker', icon: 'clock',
      title: { en: 'Visit at a quiet time', pt: 'Visitar a uma hora calma' },
      how: { en: 'A sticker collected Monday to Friday, or before 10:00 or after 16:00.', pt: 'Um cromo recolhido de segunda a sexta, ou antes das 10:00 ou depois das 16:00.' } },
    { id: 'photo', pts: 2, limit: 'perStop', icon: 'camera',
      title: { en: 'Post a photo in the Social Corner', pt: 'Publicar uma foto no Social Corner' },
      how: { en: 'Your own photo of a stop where you collected the sticker.', pt: 'Uma foto tua de uma paragem onde recolheste o cromo.' } },
    { id: 'story', pts: 5, limit: 'perStop', icon: 'book',
      title: { en: 'Tell the story of your visit', pt: 'Contar a história da tua visita' },
      how: { en: 'A post of at least 140 characters: what you saw, tasted, learned or who you met.', pt: 'Uma publicação com pelo menos 140 caracteres: o que viste, provaste, aprendeste ou quem conheceste.' } },
    { id: 'care', pts: 5, limit: 'perDay', icon: 'leaf',
      title: { en: 'Report for trail care', pt: 'Reportar para cuidar do trilho' },
      how: { en: 'A photo of litter you carried out, erosion or a damaged sign. Reports go to the trail team.', pt: 'Uma foto de lixo que trouxeste, erosão ou uma placa danificada. Os reportes vão para a equipa do trilho.' } },
    { id: 'local', pts: 5, limit: 'perPartnerDay', icon: 'shop',
      title: { en: 'Buy local at a partner', pt: 'Comprar local num parceiro' },
      how: { en: 'Scan the partner’s QR code or tap its NFC tag when you pay.', pt: 'Lê o código QR do parceiro ou aproxima o telemóvel da etiqueta NFC quando pagas.' } },
    { id: 'share', pts: 1, limit: 'threePerDay', icon: 'share',
      title: { en: 'Share a post outside the app', pt: 'Partilhar uma publicação fora da app' },
      how: { en: 'Share one of your posts on WhatsApp, Instagram or any app.', pt: 'Partilha uma das tuas publicações no WhatsApp, Instagram ou noutra app.' } },
    { id: 'tip', pts: 3, limit: 'perPlace', icon: 'tip',
      title: { en: 'Recommend a place on the trail', pt: 'Recomendar um sítio no percurso' },
      how: { en: 'A recommendation of at least 40 characters for a partner, café or stop on a trail where you have a sticker.', pt: 'Uma recomendação com pelo menos 40 caracteres de um parceiro, café ou paragem num percurso onde tens um cromo.' } },
    { id: 'comment', pts: 1, limit: 'threePerDay', icon: 'comment',
      title: { en: 'Comment on a story', pt: 'Comentar uma história' },
      how: { en: 'A useful comment or answer of at least 20 characters on someone’s post.', pt: 'Um comentário ou resposta útil com pelo menos 20 caracteres numa publicação.' } },
  ],
  dailyCap: 30,            // most social points (photo, story, care, local, share) counted in one day
  storyMin: 140,
  tipMin: 40, commentMin: 20,   // characters for the recommendation and comment points
  tableHours: 2,               // a table (place chat) is open to people who checked in there in the last 2 hours           // characters for the story bonus
  partnerMatch: 0.1,       // partners add 1 point to their trail's goal for every 10 points spent with them
  voucherMinutes: 15,      // a voucher is valid for 15 minutes after the scan

  // THE FOUR TRAILS OF THE TEAM (the "Recommended" filter in the app). Each trail has its own
  // partners, its own reward and its own community goal: points spent or given there stay there.
  packs: [
    { id: 'larano', tag: 'CliffToGlass', trails: ['larano'], area: 'Machico · Porto da Cruz',
      title: { en: 'From Cliff to Glass', pt: 'Da Falésia ao Copo' },
      goal: { target: 500,
        title: { en: 'Safer cliff path to Boca do Risco', pt: 'Caminho da falésia mais seguro até à Boca do Risco' },
        text: { en: 'Pays for warning signs and rope handrails where the Vereda do Larano has had rockfalls, agreed with Machico council.', pt: 'Paga sinais de aviso e corrimãos de corda onde a Vereda do Larano teve derrocadas, a acordar com a Câmara de Machico.' } } },
    { id: 'laurel', tag: 'LaurelAndLava', trails: ['pr-22'], area: 'Chão dos Louros · São Vicente',
      title: { en: 'Laurel & Lava', pt: 'Louro e Lava' },
      goal: { target: 500,
        title: { en: '500 native laurel seedlings', pt: '500 plantas de louro indígena' },
        text: { en: 'One point plants one laurel or til seedling with IFCN volunteers in the Laurisilva near Chão dos Louros.', pt: 'Um ponto planta uma muda de louro ou til com os voluntários do IFCN na Laurissilva junto ao Chão dos Louros.' } } },
    { id: 'ps', tag: 'TheOtherIsland', trails: ['ps-pr-1', 'ps-pr-2', 'ps-pr-3'], area: 'Porto Santo',
      title: { en: 'The Other Island', pt: 'A Outra Ilha' },
      goal: { target: 500,
        title: { en: 'Native plants for Pico do Castelo', pt: 'Plantas nativas para o Pico do Castelo' },
        text: { en: 'Helps replace invasive species on the Pico do Castelo and Pico Branco slopes with native island plants.', pt: 'Ajuda a trocar espécies invasoras nas encostas do Pico do Castelo e do Pico Branco por plantas nativas da ilha.' } } },
    { id: 'janela', tag: 'ThroughTheWindow', trails: ['pr-15'], area: 'Ribeira da Janela · Porto Moniz',
      title: { en: 'Through the Window', pt: 'Pela Janela' },
      goal: { target: 500,
        title: { en: 'Clean levada and a safe tunnel', pt: 'Levada limpa e túnel seguro' },
        text: { en: 'Pays for a levada clean-up day and lighting checks in the Ribeira da Lage tunnel with the levadeiros of Ribeira da Janela.', pt: 'Paga um dia de limpeza da levada e a verificação da iluminação no túnel da Ribeira da Lage com os levadeiros da Ribeira da Janela.' } } },
  ],

  // SOCIAL MEDIA (proposal): the Social Corner links out to the networks. Accounts are still to be created,
  // so they have no url yet; add the url and the link appears. Posts get the main hashtag, the trail's
  // hashtag and the destination hashtags.
  social: {
    hashtag: 'MadeiraTrailTales',
    extraTags: ['VisitMadeira', 'Madeira'],
    accounts: [
      { net: 'instagram', label: 'Instagram', handle: '@madeiratrailtales', url: '' },
      { net: 'tiktok', label: 'TikTok', handle: '@madeiratrailtales', url: '' },
      { net: 'facebook', label: 'Facebook', handle: 'Madeira Trail Tales', url: '' },
    ],
    // Where a post can go. {u} = link, {t} = text with hashtags. Instagram and TikTok have no web share
    // link: the image card goes through the phone's share sheet, or is downloaded with the caption copied.
    targets: [
      { net: 'whatsapp', label: 'WhatsApp', url: 'https://wa.me/?text={t}%20{u}' },
      { net: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/sharer/sharer.php?u={u}' },
      { net: 'x', label: 'X', url: 'https://twitter.com/intent/tweet?text={t}&url={u}' },
      { net: 'telegram', label: 'Telegram', url: 'https://t.me/share/url?url={u}&text={t}' },
      { net: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/sharing/share-offsite/?url={u}' },
      { net: 'email', label: 'Email', url: 'mailto:?subject=Madeira%20Trail%20Tales&body={t}%20{u}' },
    ],
  },

  // EXAMPLE partners, two per trail (not confirmed). Code at the counter: MTT1:P:<id>
  partners: [
    { id: 'pdc-rum', pack: 'larano', area: 'Porto da Cruz', name: { en: 'Rum mill shop (example)', pt: 'Loja do engenho de rum (exemplo)' } },
    { id: 'mc-fish', pack: 'larano', area: 'Machico', name: { en: 'Fish tavern by the bay (example)', pt: 'Tasca de peixe da baía (exemplo)' } },
    { id: 'sv-table', pack: 'laurel', area: 'São Vicente', name: { en: 'Espetada restaurant (example)', pt: 'Restaurante de espetada (exemplo)' } },
    { id: 'enc-cafe', pack: 'laurel', area: 'Encumeada', name: { en: 'Mountain café at Encumeada (example)', pt: 'Café de montanha na Encumeada (exemplo)' } },
    { id: 'ps-bakery', pack: 'ps', area: 'Porto Santo', name: { en: 'Bolo do caco bakery (example)', pt: 'Padaria de bolo do caco (exemplo)' } },
    { id: 'ps-wine', pack: 'ps', area: 'Camacha, Porto Santo', name: { en: 'Caracol grape winery (example)', pt: 'Adega da uva Caracol (exemplo)' } },
    { id: 'rj-wine', pack: 'janela', area: 'Seixal', name: { en: 'Verdelho grower (example)', pt: 'Produtor de Verdelho (exemplo)' } },
    { id: 'rj-cafe', pack: 'janela', area: 'Ribeira da Janela', name: { en: 'Village café at the trail end (example)', pt: 'Café da aldeia no fim do trilho (exemplo)' } },
  ],
  // Rewards: two at any partner, then one typical of each trail
  rewards: [
    { id: 'drink', cost: 20, partner: 'any', title: { en: 'Alcohol-free drink or cane honey cake', pt: 'Bebida sem álcool ou bolo de mel' } },
    { id: 'off10', cost: 30, partner: 'any', title: { en: '10% off your bill', pt: '10% de desconto na conta' } },
    { id: 'tasting', cost: 50, partner: 'pdc-rum', title: { en: 'Guided rum-mill tasting (alcohol-free option)', pt: 'Prova guiada no engenho (com opção sem álcool)' } },
    { id: 'espetada', cost: 40, partner: 'sv-table', title: { en: 'Espetada on a laurel skewer for two', pt: 'Espetada em pau de louro para dois' } },
    { id: 'caco', cost: 25, partner: 'ps-bakery', title: { en: 'Bolo do caco with garlic butter', pt: 'Bolo do caco com manteiga de alho' } },
    { id: 'product', cost: 60, partner: 'rj-wine', title: { en: 'A bottle of local Verdelho to take home', pt: 'Uma garrafa de Verdelho local para levar' } },
  ],

  // Example recommendations (posts of kind 'tip') and example messages for the tables (place chat)
  tips: [
    { trail: 'pr-22', place: 'p:sv-table', days: 2, name: 'Jonas · Berlin', text: { en: 'Ask for the espetada on the laurel stick and the fried maize. They are happy to explain how the skewer is cut.', pt: 'Peçam a espetada em pau de louro e o milho frito. Explicam com gosto como se corta o espeto.' } },
    { trail: 'larano', place: 'p:pdc-rum', days: 5, name: 'Marta · Funchal', text: { en: 'Go to the rum mill after the walk, not before. The alcohol-free cane juice is the best thing after the cliff path.', pt: 'Vão ao engenho depois da caminhada, não antes. O sumo de cana sem álcool é o melhor depois do caminho da falésia.' } },
    { trail: 'pr-15', place: 'p:rj-cafe', days: 3, name: 'Lena · Hamburg', text: { en: 'The café at the end has a bus timetable on the wall and they will call a taxi back to Curral Falso for you.', pt: 'O café no fim tem o horário do autocarro na parede e chamam-vos um táxi de volta ao Curral Falso.' } },
  ],
  tables: [
    { name: 'Tom · Bristol', mins: 42, text: { en: 'Just arrived, table by the window. Anyone walking back to the start later?', pt: 'Acabei de chegar, mesa junto à janela. Alguém volta a pé para o início mais logo?' } },
    { name: 'Ana · Lisbon', mins: 31, text: { en: 'We are two, leaving in half an hour. We can share a taxi.', pt: 'Somos dois, saímos daqui a meia hora. Podemos dividir um táxi.' } },
    { name: 'Lena · Hamburg', mins: 12, text: { en: 'Tip: the path was muddy after the second viewpoint, go slowly.', pt: 'Dica: o caminho estava enlameado depois do segundo miradouro, vão devagar.' } },
  ],
  tableDemo: 'p:sv-table',   // place opened by the demo button

  // Example posts, one or more per trail, so the Social Corner is never empty in the demo
  examples: [
    { trail: 'pr-22', days: 1, name: 'Ana · Lisbon', text: { en: 'Walked the laurel loop on a Tuesday morning and had it almost to ourselves. Heard a firecrest before we saw it. Finished with espetada in São Vicente.', pt: 'Fizemos o circuito do louro numa terça de manhã e estava quase vazio. Ouvimos um bis-bis antes de o ver. Acabámos com espetada em São Vicente.' },
      comments: [
        { name: 'Jonas · Berlin', hours: 20, text: { en: 'Is the loop fine with children? We are four, the youngest is six.', pt: 'O circuito dá para crianças? Somos quatro, o mais novo tem seis anos.' } },
        { name: 'Ana · Lisbon', hours: 19, text: { en: 'Yes, it is short and flat. Take a jacket: it is damp under the trees.', pt: 'Sim, é curto e plano. Leva um casaco: debaixo das árvores é húmido.' } } ] },
    { trail: 'ps-pr-2', days: 3, name: 'Tom · Bristol', text: { en: 'Took the ferry to Porto Santo instead of queueing on Madeira. Pico do Castelo at sunset, then the thicker bolo do caco. Worth the trip.', pt: 'Apanhámos o ferry para o Porto Santo em vez de fazer fila na Madeira. Pico do Castelo ao pôr do sol e depois o bolo do caco mais grosso. Valeu a viagem.' },
      comments: [ { name: 'Rita · Porto', hours: 30, text: { en: 'Which ferry did you take back? We only have one day.', pt: 'Que ferry apanharam para voltar? Só temos um dia.' } } ] },
    { trail: 'pr-15', days: 4, name: 'Lena · Hamburg', text: { en: 'Took a torch for the Ribeira da Lage tunnel and met nobody until the end. The levadeiro in the village told us how the water is shared between the fields.', pt: 'Levámos lanterna para o túnel da Ribeira da Lage e não encontrámos ninguém até ao fim. O levadeiro da aldeia contou-nos como a água é repartida pelos poios.' } },
    { trail: 'larano', days: 6, name: 'Marta · Funchal', text: { en: 'Carried out two bags of litter from Boca do Risco and reported a loose sign. The view over São Lourenço without the crowds is the real prize.', pt: 'Trouxe dois sacos de lixo da Boca do Risco e reportei uma placa solta. A vista sobre São Lourenço sem multidões é o verdadeiro prémio.' } },
  ],
};

// Interface texts for these features (merged into I18N; same keys in en and pt)
window.COMMUNITY_I18N = {
  en: {
    'nav.social': 'Social Corner', 'tab.social': 'Social', 'nav.points': 'Points',
    'sc.eyebrow': 'Social Corner', 'sc.title': 'Stories from the trail',
    'sc.lead': 'Share a photo and the story of your visit. Good stories earn points, and points go back to the villages.',
    'sc.new': 'Tell your story', 'sc.example': 'Example', 'sc.you': 'You', 'sc.empty': 'Collect a sticker first: posts are about places you have been.',
    'sc.share': 'Share', 'sc.like': 'Useful', 'sc.care': 'Trail care',
    'sc.local': 'Your posts stay on this device in the demo. The real Social Corner needs moderation and a server.',
    'sc.form.title': 'Tell your story', 'sc.form.kind': 'What are you posting?', 'sc.form.post': 'A visit to a stop', 'sc.form.careOpt': 'A trail-care report',
    'sc.form.stop': 'Stop (from your stickers)', 'sc.form.photo': 'Photo', 'sc.form.usePhoto': 'Use my sticker photo', 'sc.form.pick': 'Choose another photo',
    'sc.form.text': 'Your story', 'sc.form.hint': '{n} / {min} characters for the story bonus', 'sc.form.careHint': 'What did you find, and where exactly?',
    'sc.form.earn': 'This post earns', 'sc.form.publish': 'Publish', 'sc.form.cancel': 'Cancel', 'sc.form.needPhoto': 'Add a photo for a trail-care report.',
    'sc.posted': 'Posted. +{n} points', 'sc.postedNone': 'Posted. No new points: this stop already earned them, or you reached today’s limit.',
    'sc.shared': 'Shared. +{n} point', 'sc.copied': 'Link copied to share.',
    'pt.eyebrow': 'Points', 'pt.title': 'Your points, and where they go',
    'pt.lead': 'Earn points by walking quietly and helping the trail, spend them with local partners, or give them to the trail you walked.',
    'pt.balance': 'Available', 'pt.earnedT': 'Earned', 'pt.spentT': 'Spent', 'pt.givenT': 'Given',
    'pt.earn': 'How you earn', 'pt.thAction': 'Action', 'pt.thPts': 'Points', 'pt.thLimit': 'Counts',
    'pt.sticker': 'Collect a sticker', 'pt.stickerPts': '1 to 8', 'pt.stickerLimit': 'Once per stop · quieter is worth more',
    'pt.album': 'Complete a trail album', 'pt.albumLimit': 'Once per trail',
    'lim.perSticker': 'Once per sticker', 'lim.perStop': 'Once per stop', 'lim.perDay': 'Once a day', 'lim.perPartnerDay': 'Once a day per partner', 'lim.threePerDay': 'Up to 3 a day', 'lim.perPlace': 'Once per place',
    'pt.cap': 'Social points count up to {n} a day.',
    'pt.spend': 'Spend at local partners', 'pt.spendLead': 'Choose a reward, then scan the partner’s QR code or tap its NFC tag at the counter. You get a voucher to show.',
    'pt.anyPartner': 'Any partner', 'pt.redeem': 'Redeem', 'pt.short': 'Not enough points yet',
    'pt.scanBuy': 'Scan a partner when you buy', 'pt.scanBuyText': 'Earn +5 for buying local: scan the partner’s code when you pay.',
    'pt.give': 'Give back to the community', 'pt.giveBtn': 'Give {n}', 'pt.goalSmall': '{a} points from walkers · {b} from partners · goal {g}',
    'pt.match': 'Partners add 1 point to their trail’s goal for every 10 points you spend with them (proposal).',
    'pt.history': 'History', 'pt.noHistory': 'Nothing yet.', 'pt.reset': 'Reset points and posts on this device',
    'pt.resetConfirm': 'Delete your Social Corner posts and points history on this device? Your stickers stay.',
    'pt.demo': 'Demo: partners are examples and no business is confirmed. Values are proposals to agree with IFCN and the municipalities.',
    'scan.title': 'Scan the partner', 'scan.text': 'Point the camera at the partner’s QR code, or hold your phone near its NFC tag.',
    'scan.nfc': 'Hold your phone near the NFC tag…', 'scan.noCamera': 'This browser cannot read QR codes or NFC. Use the demo buttons below.',
    'scan.demo': 'Demo: simulate the scan at', 'scan.wrong': 'This reward is not offered by that partner.', 'scan.unknown': 'Not a Trail Tales partner code.',
    'v.title': 'Show this voucher', 'v.valid': 'Valid for {m} minutes · {time}', 'v.spent': '−{n} points', 'v.done': 'Done',
    'buy.ok': 'Thanks for buying local at {p}. +{n} points', 'buy.none': 'Already counted today at {p}.',
    'so.eyebrow': 'Social media', 'so.title': 'Take your story to your networks',
    'so.lead': 'Every post becomes an image card for Instagram, TikTok, WhatsApp or Facebook, with the trail’s hashtag. Tag {h} and the best stories can be featured here.',
    'so.follow': 'Follow', 'so.soon': 'account to create', 'so.tags': 'Hashtags (tap to copy)', 'so.tagCopied': 'Copied {h}',
    'so.share': 'Share your story', 'so.card': 'Image card for stories and posts', 'so.caption': 'Caption with hashtags',
    'so.shareImg': 'Share image (Instagram, TikTok…)', 'so.download': 'Download image', 'so.copy': 'Copy caption', 'so.copied': 'Caption copied. Paste it in your post.',
    'so.links': 'Or send the link', 'so.igTip': 'Instagram and TikTok: share or download the image, then paste the caption.',
    'so.points': 'Sharing your own post earns +{n} (up to 3 a day).', 'so.wall': 'Planned: a moderated wall of public posts tagged {h} (needs the Instagram and TikTok APIs and the owners’ consent).',
    'so.sticker': 'Sticker art and filters by Alexis',
    'cmt.btn': 'Comments', 'cmt.place': 'Write a comment or answer…', 'cmt.send': 'Send', 'cmt.none': 'No comments yet. Ask something or add a tip.',
    'cmt.sent': 'Comment added. +{n} point', 'cmt.sentNone': 'Comment added.', 'cmt.report': 'Report',  'cmt.reported': 'Thank you. In the real app this goes to the moderators.',
    'tip.tag': 'Recommendation', 'tip.at': 'Recommends', 'sc.form.tipOpt': 'A recommendation of a place', 'sc.form.place': 'Place on this trail', 'sc.form.tipHint': 'What should people order, see or ask for? {n} / {min} characters',
    'sc.form.needTip': 'Write a few words about the place.',
    'kind.all': 'Everything', 'kind.post': 'Stories', 'kind.tip': 'Recommendations', 'kind.care': 'Trail care',
    'tb.eyebrow': 'Who is here?', 'tb.title': 'Talk at the place',
    'tb.lead': 'When you collect a sticker at a stop or scan a partner, its table opens for {h} hours: talk with the walkers who are there now, share a taxi, pass on a tip.',
    'tb.join': 'Join the table', 'tb.none': 'No table open yet: collect a sticker or scan a partner today.', 'tb.demo': 'Demo: sit at {p}',
    'tb.at': 'Table at {p}', 'tb.place': 'Say something to the table…', 'tb.here': '{n} walkers here now (example)',
    'tb.note': 'Demo: example messages, and yours stay on this device. The real tables need a server, check-in at the place, a report button and moderation. No private messages.',
    'pk.tips': 'Recommended by walkers: {n}',
    'pk.eyebrow': 'Our four trails', 'pk.title': 'Points stay on the trail you walked',
    'pk.lead': 'Each trail has its own local partners and its own goal. Spend or give your points where you walked.',
    'pk.partners': 'Partners', 'pk.rewards': 'Rewards here', 'pk.open': 'See the trail', 'pk.yours': 'Your stickers: {n}/{m}',
    'pk.goalSmall': '{a} from walkers · {b} from partners · goal {g}', 'pk.total': 'All four goals together: {a} of {g} points',
    'sc.all': 'All trails', 'sc.other': 'Other trails',
    'give.ok': 'Thank you. {n} points given to “{g}”.',
    'h.sticker': 'Stickers and albums', 'h.quiet': 'Quiet-time visits',
  },
  pt: {
    'nav.social': 'Social Corner', 'tab.social': 'Social', 'nav.points': 'Pontos',
    'sc.eyebrow': 'Social Corner', 'sc.title': 'Histórias do trilho',
    'sc.lead': 'Partilha uma foto e a história da tua visita. As boas histórias ganham pontos, e os pontos voltam para as aldeias.',
    'sc.new': 'Conta a tua história', 'sc.example': 'Exemplo', 'sc.you': 'Tu', 'sc.empty': 'Recolhe primeiro um cromo: as publicações são sobre sítios onde estiveste.',
    'sc.share': 'Partilhar', 'sc.like': 'Útil', 'sc.care': 'Cuidar do trilho',
    'sc.local': 'Na demo, as tuas publicações ficam neste dispositivo. O Social Corner real precisa de moderação e de um servidor.',
    'sc.form.title': 'Conta a tua história', 'sc.form.kind': 'O que vais publicar?', 'sc.form.post': 'Uma visita a uma paragem', 'sc.form.careOpt': 'Um reporte para cuidar do trilho',
    'sc.form.stop': 'Paragem (dos teus cromos)', 'sc.form.photo': 'Foto', 'sc.form.usePhoto': 'Usar a foto do cromo', 'sc.form.pick': 'Escolher outra foto',
    'sc.form.text': 'A tua história', 'sc.form.hint': '{n} / {min} caracteres para o bónus da história', 'sc.form.careHint': 'O que encontraste, e onde exatamente?',
    'sc.form.earn': 'Esta publicação ganha', 'sc.form.publish': 'Publicar', 'sc.form.cancel': 'Cancelar', 'sc.form.needPhoto': 'Junta uma foto ao reporte.',
    'sc.posted': 'Publicado. +{n} pontos', 'sc.postedNone': 'Publicado. Sem pontos novos: esta paragem já os ganhou, ou chegaste ao limite de hoje.',
    'sc.shared': 'Partilhado. +{n} ponto', 'sc.copied': 'Ligação copiada para partilhar.',
    'pt.eyebrow': 'Pontos', 'pt.title': 'Os teus pontos, e para onde vão',
    'pt.lead': 'Ganha pontos a caminhar com calma e a cuidar do trilho, troca-os nos parceiros locais, ou dá-os ao percurso que fizeste.',
    'pt.balance': 'Disponíveis', 'pt.earnedT': 'Ganhos', 'pt.spentT': 'Gastos', 'pt.givenT': 'Dados',
    'pt.earn': 'Como ganhas', 'pt.thAction': 'Ação', 'pt.thPts': 'Pontos', 'pt.thLimit': 'Conta',
    'pt.sticker': 'Recolher um cromo', 'pt.stickerPts': '1 a 8', 'pt.stickerLimit': 'Uma vez por paragem · mais calmo vale mais',
    'pt.album': 'Completar um álbum de percurso', 'pt.albumLimit': 'Uma vez por percurso',
    'lim.perSticker': 'Uma vez por cromo', 'lim.perStop': 'Uma vez por paragem', 'lim.perDay': 'Uma vez por dia', 'lim.perPartnerDay': 'Uma vez por dia em cada parceiro', 'lim.threePerDay': 'Até 3 por dia', 'lim.perPlace': 'Uma vez por sítio',
    'pt.cap': 'Os pontos sociais contam até {n} por dia.',
    'pt.spend': 'Trocar nos parceiros locais', 'pt.spendLead': 'Escolhe uma recompensa e lê o código QR do parceiro ou aproxima o telemóvel da etiqueta NFC no balcão. Recebes um vale para mostrar.',
    'pt.anyPartner': 'Qualquer parceiro', 'pt.redeem': 'Trocar', 'pt.short': 'Ainda não tens pontos suficientes',
    'pt.scanBuy': 'Ler um parceiro quando compras', 'pt.scanBuyText': 'Ganha +5 por comprar local: lê o código do parceiro quando pagas.',
    'pt.give': 'Devolver à comunidade', 'pt.giveBtn': 'Dar {n}', 'pt.goalSmall': '{a} pontos dos caminhantes · {b} dos parceiros · objetivo {g}',
    'pt.match': 'Os parceiros juntam 1 ponto ao objetivo do seu percurso por cada 10 pontos que gastas com eles (proposta).',
    'pt.history': 'Histórico', 'pt.noHistory': 'Ainda nada.', 'pt.reset': 'Apagar pontos e publicações neste dispositivo',
    'pt.resetConfirm': 'Apagar as tuas publicações do Social Corner e o histórico de pontos neste dispositivo? Os cromos ficam.',
    'pt.demo': 'Demo: os parceiros são exemplos e nenhum negócio está confirmado. Os valores são propostas a acordar com o IFCN e os municípios.',
    'scan.title': 'Ler o parceiro', 'scan.text': 'Aponta a câmara ao código QR do parceiro, ou aproxima o telemóvel da etiqueta NFC.',
    'scan.nfc': 'Aproxima o telemóvel da etiqueta NFC…', 'scan.noCamera': 'Este navegador não lê códigos QR nem NFC. Usa os botões de demo abaixo.',
    'scan.demo': 'Demo: simular a leitura em', 'scan.wrong': 'Este parceiro não oferece esta recompensa.', 'scan.unknown': 'Não é um código de parceiro Trail Tales.',
    'v.title': 'Mostra este vale', 'v.valid': 'Válido durante {m} minutos · {time}', 'v.spent': '−{n} pontos', 'v.done': 'Feito',
    'buy.ok': 'Obrigado por comprares local em {p}. +{n} pontos', 'buy.none': 'Já contou hoje em {p}.',
    'so.eyebrow': 'Redes sociais', 'so.title': 'Leva a tua história para as tuas redes',
    'so.lead': 'Cada publicação vira um cartão de imagem para o Instagram, TikTok, WhatsApp ou Facebook, com o hashtag do percurso. Usa {h} e as melhores histórias podem aparecer aqui.',
    'so.follow': 'Segue', 'so.soon': 'conta a criar', 'so.tags': 'Hashtags (toca para copiar)', 'so.tagCopied': 'Copiado {h}',
    'so.share': 'Partilha a tua história', 'so.card': 'Cartão de imagem para stories e posts', 'so.caption': 'Legenda com hashtags',
    'so.shareImg': 'Partilhar imagem (Instagram, TikTok…)', 'so.download': 'Descarregar imagem', 'so.copy': 'Copiar legenda', 'so.copied': 'Legenda copiada. Cola-a na tua publicação.',
    'so.links': 'Ou envia a ligação', 'so.igTip': 'Instagram e TikTok: partilha ou descarrega a imagem e depois cola a legenda.',
    'so.points': 'Partilhar uma publicação tua dá +{n} (até 3 por dia).', 'so.wall': 'Previsto: um mural moderado de publicações públicas com {h} (precisa das APIs do Instagram e do TikTok e do consentimento dos autores).',
    'so.sticker': 'Arte dos stickers e filtros pelo Alexis',
    'cmt.btn': 'Comentários', 'cmt.place': 'Escreve um comentário ou resposta…', 'cmt.send': 'Enviar', 'cmt.none': 'Ainda sem comentários. Pergunta algo ou deixa uma dica.',
    'cmt.sent': 'Comentário publicado. +{n} ponto', 'cmt.sentNone': 'Comentário publicado.', 'cmt.report': 'Denunciar', 'cmt.reported': 'Obrigado. Na app real isto segue para os moderadores.',
    'tip.tag': 'Recomendação', 'tip.at': 'Recomenda', 'sc.form.tipOpt': 'Uma recomendação de um sítio', 'sc.form.place': 'Sítio neste percurso', 'sc.form.tipHint': 'O que se deve pedir, ver ou perguntar? {n} / {min} caracteres',
    'sc.form.needTip': 'Escreve umas palavras sobre o sítio.',
    'kind.all': 'Tudo', 'kind.post': 'Histórias', 'kind.tip': 'Recomendações', 'kind.care': 'Cuidar do trilho',
    'tb.eyebrow': 'Quem está aqui?', 'tb.title': 'Falar no sítio',
    'tb.lead': 'Quando recolhes um cromo numa paragem ou lês um parceiro, a mesa desse sítio abre durante {h} horas: fala com os caminhantes que lá estão agora, divide um táxi, passa uma dica.',
    'tb.join': 'Entrar na mesa', 'tb.none': 'Ainda sem mesa aberta: recolhe um cromo ou lê um parceiro hoje.', 'tb.demo': 'Demo: sentar em {p}',
    'tb.at': 'Mesa em {p}', 'tb.place': 'Diz algo à mesa…', 'tb.here': '{n} caminhantes aqui agora (exemplo)',
    'tb.note': 'Demo: mensagens de exemplo, e as tuas ficam neste dispositivo. As mesas reais precisam de servidor, check-in no sítio, botão de denúncia e moderação. Sem mensagens privadas.',
    'pk.tips': 'Recomendado por caminhantes: {n}',
    'pk.eyebrow': 'Os nossos quatro percursos', 'pk.title': 'Os pontos ficam no percurso que fizeste',
    'pk.lead': 'Cada percurso tem os seus parceiros locais e o seu objetivo. Troca ou dá os teus pontos onde caminhaste.',
    'pk.partners': 'Parceiros', 'pk.rewards': 'Recompensas aqui', 'pk.open': 'Ver o percurso', 'pk.yours': 'Os teus cromos: {n}/{m}',
    'pk.goalSmall': '{a} dos caminhantes · {b} dos parceiros · objetivo {g}', 'pk.total': 'Os quatro objetivos juntos: {a} de {g} pontos',
    'sc.all': 'Todos os percursos', 'sc.other': 'Outros percursos',
    'give.ok': 'Obrigado. {n} pontos dados a “{g}”.',
    'h.sticker': 'Cromos e álbuns', 'h.quiet': 'Visitas a horas calmas',
  },
};
if (typeof I18N !== 'undefined') for (const l of Object.keys(window.COMMUNITY_I18N)) Object.assign(I18N[l] || (I18N[l] = {}), window.COMMUNITY_I18N[l]);
