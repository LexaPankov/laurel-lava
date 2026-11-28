/* Madeira Trail Tales · Social Corner, points and "Give back to the community".
   Hand-edited file. Every value here is a PROPOSAL for the demo, to be agreed with IFCN, the municipalities and the
   partner businesses before launch. No partner business is confirmed: the partners below are examples.

   POINTS IN THE APP
   - Stickers and completed albums keep the existing rules in app.js (TIERS and BONUS).
   - EARN: extra points for behaviours that help the island (quiet times, trail care, buying local, sharing stories).
   - SPEND: rewards at local partners, unlocked by scanning the partner's QR code or tapping its NFC tag.
   - GIVE: points donated to a shared community goal; partners add a match for every point spent with them.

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
  ],
  dailyCap: 30,            // most social points (photo, story, care, local, share) counted in one day
  storyMin: 140,           // characters for the story bonus
  partnerMatch: 0.1,       // partners add 1 point to the community goal for every 10 points spent with them
  voucherMinutes: 15,      // a voucher is valid for 15 minutes after the scan

  // Shared goal fed by donated points and by the partners' match
  goal: { target: 2000,
    title: { en: 'New signposts for a quiet trail', pt: 'Nova sinalética para um trilho calmo' },
    text: { en: 'Points given by walkers and matched by partners pay for signposts on a little-known trail chosen with IFCN.', pt: 'Os pontos dados pelos caminhantes e igualados pelos parceiros pagam sinalética num trilho pouco conhecido, escolhido com o IFCN.' } },

  // EXAMPLE partners (not confirmed)
  partners: [
    { id: 'pdc-rum', area: 'Porto da Cruz', name: { en: 'Rum mill shop (example)', pt: 'Loja do engenho de rum (exemplo)' } },
    { id: 'sv-table', area: 'São Vicente', name: { en: 'Espetada restaurant (example)', pt: 'Restaurante de espetada (exemplo)' } },
    { id: 'ps-bakery', area: 'Porto Santo', name: { en: 'Bolo do caco bakery (example)', pt: 'Padaria de bolo do caco (exemplo)' } },
    { id: 'rj-wine', area: 'Ribeira da Janela', name: { en: 'Verdelho grower (example)', pt: 'Produtor de Verdelho (exemplo)' } },
  ],
  rewards: [
    { id: 'drink', cost: 20, partner: 'any', title: { en: 'Alcohol-free drink or cane honey cake', pt: 'Bebida sem álcool ou bolo de mel' } },
    { id: 'caco', cost: 25, partner: 'ps-bakery', title: { en: 'Bolo do caco with garlic butter', pt: 'Bolo do caco com manteiga de alho' } },
    { id: 'off10', cost: 30, partner: 'any', title: { en: '10% off your bill', pt: '10% de desconto na conta' } },
    { id: 'tasting', cost: 50, partner: 'pdc-rum', title: { en: 'Guided tasting (alcohol-free option)', pt: 'Prova guiada (com opção sem álcool)' } },
    { id: 'product', cost: 60, partner: 'rj-wine', title: { en: 'A local product to take home', pt: 'Um produto local para levar' } },
  ],

  // Example posts so the Social Corner is never empty in the demo
  examples: [
    { trail: 'pr-22', days: 1, name: 'Ana · Lisbon', text: { en: 'Walked the laurel loop on a Tuesday morning and had it almost to ourselves. Heard a firecrest before we saw it. Finished with espetada in São Vicente.', pt: 'Fizemos o circuito do louro numa terça de manhã e estava quase vazio. Ouvimos um bis-bis antes de o ver. Acabámos com espetada em São Vicente.' } },
    { trail: 'ps-pr-2', days: 3, name: 'Tom · Bristol', text: { en: 'Took the ferry to Porto Santo instead of queueing on Madeira. Pico do Castelo at sunset, then the thicker bolo do caco. Worth the trip.', pt: 'Apanhámos o ferry para o Porto Santo em vez de fazer fila na Madeira. Pico do Castelo ao pôr do sol e depois o bolo do caco mais grosso. Valeu a viagem.' } },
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
    'pt.lead': 'Earn points by walking quietly and helping the trail, spend them with local partners, or give them to a shared goal.',
    'pt.balance': 'Available', 'pt.earnedT': 'Earned', 'pt.spentT': 'Spent', 'pt.givenT': 'Given',
    'pt.earn': 'How you earn', 'pt.thAction': 'Action', 'pt.thPts': 'Points', 'pt.thLimit': 'Counts',
    'pt.sticker': 'Collect a sticker', 'pt.stickerPts': '1 to 8', 'pt.stickerLimit': 'Once per stop · quieter is worth more',
    'pt.album': 'Complete a trail album', 'pt.albumLimit': 'Once per trail',
    'lim.perSticker': 'Once per sticker', 'lim.perStop': 'Once per stop', 'lim.perDay': 'Once a day', 'lim.perPartnerDay': 'Once a day per partner', 'lim.threePerDay': 'Up to 3 a day',
    'pt.cap': 'Social points count up to {n} a day.',
    'pt.spend': 'Spend at local partners', 'pt.spendLead': 'Choose a reward, then scan the partner’s QR code or tap its NFC tag at the counter. You get a voucher to show.',
    'pt.anyPartner': 'Any partner', 'pt.redeem': 'Redeem', 'pt.short': 'Not enough points yet',
    'pt.scanBuy': 'Scan a partner when you buy', 'pt.scanBuyText': 'Earn +5 for buying local: scan the partner’s code when you pay.',
    'pt.give': 'Give back to the community', 'pt.giveBtn': 'Give {n}', 'pt.goalSmall': '{a} points from walkers · {b} from partners · goal {g}',
    'pt.match': 'Partners add 1 point to the goal for every 10 points you spend with them (proposal).',
    'pt.history': 'History', 'pt.noHistory': 'Nothing yet.', 'pt.reset': 'Reset points and posts on this device',
    'pt.resetConfirm': 'Delete your Social Corner posts and points history on this device? Your stickers stay.',
    'pt.demo': 'Demo: partners are examples and no business is confirmed. Values are proposals to agree with IFCN and the municipalities.',
    'scan.title': 'Scan the partner', 'scan.text': 'Point the camera at the partner’s QR code, or hold your phone near its NFC tag.',
    'scan.nfc': 'Hold your phone near the NFC tag…', 'scan.noCamera': 'This browser cannot read QR codes or NFC. Use the demo buttons below.',
    'scan.demo': 'Demo: simulate the scan at', 'scan.wrong': 'This reward is not offered by that partner.', 'scan.unknown': 'Not a Trail Tales partner code.',
    'v.title': 'Show this voucher', 'v.valid': 'Valid for {m} minutes · {time}', 'v.spent': '−{n} points', 'v.done': 'Done',
    'buy.ok': 'Thanks for buying local at {p}. +{n} points', 'buy.none': 'Already counted today at {p}.',
    'give.ok': 'Thank you. {n} points given to the community goal.',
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
    'pt.lead': 'Ganha pontos a caminhar com calma e a cuidar do trilho, troca-os nos parceiros locais, ou dá-os a um objetivo comum.',
    'pt.balance': 'Disponíveis', 'pt.earnedT': 'Ganhos', 'pt.spentT': 'Gastos', 'pt.givenT': 'Dados',
    'pt.earn': 'Como ganhas', 'pt.thAction': 'Ação', 'pt.thPts': 'Pontos', 'pt.thLimit': 'Conta',
    'pt.sticker': 'Recolher um cromo', 'pt.stickerPts': '1 a 8', 'pt.stickerLimit': 'Uma vez por paragem · mais calmo vale mais',
    'pt.album': 'Completar um álbum de percurso', 'pt.albumLimit': 'Uma vez por percurso',
    'lim.perSticker': 'Uma vez por cromo', 'lim.perStop': 'Uma vez por paragem', 'lim.perDay': 'Uma vez por dia', 'lim.perPartnerDay': 'Uma vez por dia em cada parceiro', 'lim.threePerDay': 'Até 3 por dia',
    'pt.cap': 'Os pontos sociais contam até {n} por dia.',
    'pt.spend': 'Trocar nos parceiros locais', 'pt.spendLead': 'Escolhe uma recompensa e lê o código QR do parceiro ou aproxima o telemóvel da etiqueta NFC no balcão. Recebes um vale para mostrar.',
    'pt.anyPartner': 'Qualquer parceiro', 'pt.redeem': 'Trocar', 'pt.short': 'Ainda não tens pontos suficientes',
    'pt.scanBuy': 'Ler um parceiro quando compras', 'pt.scanBuyText': 'Ganha +5 por comprar local: lê o código do parceiro quando pagas.',
    'pt.give': 'Devolver à comunidade', 'pt.giveBtn': 'Dar {n}', 'pt.goalSmall': '{a} pontos dos caminhantes · {b} dos parceiros · objetivo {g}',
    'pt.match': 'Os parceiros juntam 1 ponto ao objetivo por cada 10 pontos que gastas com eles (proposta).',
    'pt.history': 'Histórico', 'pt.noHistory': 'Ainda nada.', 'pt.reset': 'Apagar pontos e publicações neste dispositivo',
    'pt.resetConfirm': 'Apagar as tuas publicações do Social Corner e o histórico de pontos neste dispositivo? Os cromos ficam.',
    'pt.demo': 'Demo: os parceiros são exemplos e nenhum negócio está confirmado. Os valores são propostas a acordar com o IFCN e os municípios.',
    'scan.title': 'Ler o parceiro', 'scan.text': 'Aponta a câmara ao código QR do parceiro, ou aproxima o telemóvel da etiqueta NFC.',
    'scan.nfc': 'Aproxima o telemóvel da etiqueta NFC…', 'scan.noCamera': 'Este navegador não lê códigos QR nem NFC. Usa os botões de demo abaixo.',
    'scan.demo': 'Demo: simular a leitura em', 'scan.wrong': 'Este parceiro não oferece esta recompensa.', 'scan.unknown': 'Não é um código de parceiro Trail Tales.',
    'v.title': 'Mostra este vale', 'v.valid': 'Válido durante {m} minutos · {time}', 'v.spent': '−{n} pontos', 'v.done': 'Feito',
    'buy.ok': 'Obrigado por comprares local em {p}. +{n} pontos', 'buy.none': 'Já contou hoje em {p}.',
    'give.ok': 'Obrigado. {n} pontos dados ao objetivo da comunidade.',
    'h.sticker': 'Cromos e álbuns', 'h.quiet': 'Visitas a horas calmas',
  },
};
if (typeof I18N !== 'undefined') for (const l of Object.keys(window.COMMUNITY_I18N)) Object.assign(I18N[l] || (I18N[l] = {}), window.COMMUNITY_I18N[l]);
