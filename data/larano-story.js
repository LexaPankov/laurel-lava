/* From Cliff to Glass: the supplied story pack. Locations after Larano are provisional. */
window.STORIES.larano = {
  slug: 'cliff-to-glass', status: 'playable',
  title: { en: 'From Cliff to Glass', pt: 'Da Falésia ao Copo' },
  character: { en: 'Mestre Cândido', pt: 'Mestre Cândido' },
  summary: { en: 'In July 1856, seek work at a cane mill in Porto da Cruz. Mestre Cândido guides you from the cliffs to the still, through five stories and five keepsakes.', pt: 'Em julho de 1856, procure trabalho num engenho de cana no Porto da Cruz. Mestre Cândido guia-o das falésias ao alambique, através de cinco histórias e cinco lembranças.' },
  connection: { en: 'The vine disease and cholera epidemic frame a fictional journey through the history of Madeira’s wine and sugar cane.', pt: 'A doença das vinhas e a epidemia de cólera enquadram uma viagem fictícia pela história do vinho e da cana-de-açúcar da Madeira.' },
  evidence: { en: 'Cândido, the winegrower, their dialogue and the objects are fictional. A mill in Porto da Cruz in 1856 is plausible but not documented. The last three locations are provisional and lie beyond the mapped section.', pt: 'Cândido, o viticultor, os diálogos e os objetos são fictícios. Um engenho no Porto da Cruz em 1856 é plausível, mas não está documentado. Os três últimos locais são provisórios e ficam além do troço cartografado.' },
  facts: [
    { value: { en: 'Route', pt: 'Percurso' }, label: { en: '4.6 km mapped between Boca do Risco and Larano', pt: '4,6 km cartografados entre a Boca do Risco e o Larano' } },
    { value: { en: 'Longer walk', pt: 'Percurso completo' }, label: { en: 'About 9.3 km and 4 hours from Machico to Porto da Cruz', pt: 'Cerca de 9,3 km e 4 horas de Machico ao Porto da Cruz' } },
    { value: { en: 'Terrain', pt: 'Terreno' }, label: { en: 'Exposed, narrow path that can be slippery', pt: 'Caminho exposto e estreito que pode ser escorregadio' } },
    { value: { en: 'Accessibility', pt: 'Acessibilidade' }, label: { en: 'Wheelchair accessibility not verified; the path is narrow and exposed.', pt: 'Acessibilidade em cadeira de rodas não verificada; o caminho é estreito e exposto.' } }
  ],
  safety: [
    { en: 'Check the latest local advice and weather before visiting. The exposed path is narrow and can be slippery; do not enter a closed or unsafe trail.', pt: 'Consulte os avisos locais e a meteorologia antes da visita. O caminho é exposto, estreito e pode ser escorregadio; não entre num percurso fechado ou inseguro.' },
    { en: 'Stop somewhere safe before using your phone. No sticker is placed on the exposed cliffs.', pt: 'Pare num local seguro antes de usar o telemóvel. Não há cromos nas falésias expostas.' },
    { en: 'The proposed tasting is for adults aged 18 and over and includes an alcohol-free option; a partner is not confirmed.', pt: 'A prova proposta destina-se a adultos a partir dos 18 anos e inclui uma opção sem álcool; o parceiro não está confirmado.' }
  ],
  chapters: [
    {
      id: 'larano-h1', n: 1, title: { en: 'The mouth of risk', pt: 'A boca do risco' },
      place: { en: 'Boca do Risco', pt: 'Boca do Risco' },
      story: { en: 'Cândido asks you to look back towards Machico, where cholera arrived the day before, and then out to sea. He recalls the French corsairs who sacked Funchal and gives you a spyglass for watching the coast.', pt: 'Cândido pede-lhe que olhe para Machico, onde a cólera chegou no dia anterior, e depois para o mar. Recorda os corsários franceses que saquearam o Funchal e entrega-lhe uma luneta para vigiar a costa.' },
      notice: { en: 'The spyglass is a fictional prop; no lookout post at Boca do Risco is claimed.', pt: 'A luneta é um objeto fictício; não se afirma que existisse aqui um posto de vigia.' },
      source: { en: 'Elucidário Madeirense: “Saque dos Franceses” and “Cholera-Morbus em 1856”.', pt: 'Elucidário Madeirense: «Saque dos Franceses» e «Cholera-Morbus em 1856».' },
      unlock: { type: 'gps', radiusM: 150, points: [{ lat: 32.75535, lon: -16.77236, label: { en: 'Boca do Risco', pt: 'Boca do Risco' }, status: 'confirmed' }] },
      tier: 'hidden', km: 0, image: { src: 'img/larano/spyglass.webp' }
    },
    {
      id: 'larano-h2', n: 2, title: { en: 'Where men turn back', pt: 'Onde os homens voltam para trás' },
      place: { en: 'Larano, after the cliff section', pt: 'Larano, depois do troço de falésia' },
      story: { en: 'Beyond the cliffs, Cândido hands you a cane knife, the first tool for the work ahead. Cane is cut by hand, low to the ground.', pt: 'Depois das falésias, Cândido entrega-lhe uma faca de cana, a primeira ferramenta para o trabalho que o espera. A cana é cortada à mão, junto ao chão.' },
      notice: { en: 'Estimated position; choose a safe stopping place on the ground.', pt: 'Posição estimada; escolha no terreno um local seguro para parar.' },
      source: { en: 'Engenhos do Norte interview, Spirits Selection; Elucidário Madeirense: “Companhia Fabril de Açúcar Madeirense”.', pt: 'Entrevista aos Engenhos do Norte, Spirits Selection; Elucidário Madeirense: «Companhia Fabril de Açúcar Madeirense».' },
      unlock: { type: 'gps', radiusM: 150, points: [{ lat: 32.76147, lon: -16.80457, label: { en: 'Larano, estimated point', pt: 'Larano, ponto estimado' }, status: 'estimate' }] },
      tier: 'hidden', km: 4.6, image: { src: 'img/larano/knife.webp' }
    },
    {
      id: 'larano-h3', n: 3, title: { en: 'The white dust', pt: 'O pó branco' },
      place: { en: 'Maiata, on the way to Porto da Cruz', pt: 'Maiata, a caminho do Porto da Cruz' },
      story: { en: 'An old winegrower remembers leaves turning white and grapes splitting as oidium devastated the vines. He kept a few American Isabella vines and offers you a bunch.', pt: 'Um velho viticultor recorda as folhas que ficaram brancas e as uvas que rebentaram quando o oídio devastou as vinhas. Guardou algumas videiras americanas Isabella e oferece-lhe um cacho.' },
      notice: { en: 'Provisional parish-centre coordinate, not a verified point in Maiata; beyond the mapped section.', pt: 'Coordenada provisória no centro da freguesia, não um ponto verificado na Maiata; fica além do troço cartografado.' },
      source: { en: 'Elucidário Madeirense: “Mangra da Vinha”, “Vinhas” and “Companhia Fabril”.', pt: 'Elucidário Madeirense: «Mangra da Vinha», «Vinhas» e «Companhia Fabril».' },
      unlock: { type: 'gps', radiusM: 150, points: [{ lat: 32.77222, lon: -16.82889, label: { en: 'Porto da Cruz parish centre, provisional', pt: 'Centro da freguesia do Porto da Cruz, provisório' }, status: 'estimate' }] },
      tier: 'hidden', km: null, outsideMappedSection: true, image: { src: 'img/larano/grape.webp' }
    },
    {
      id: 'larano-h4', n: 4, title: { en: 'What drips from the still', pt: 'O que pinga do alambique' },
      place: { en: 'The cane mill, Porto da Cruz', pt: 'O engenho de cana, Porto da Cruz' },
      story: { en: 'Cândido shows you cane being crushed and juice going to the still. He gives you a copper cup to save until the working day is over.', pt: 'Cândido mostra-lhe a cana a ser esmagada e o caldo a seguir para o alambique. Dá-lhe um copo de cobre para guardar até ao fim do dia de trabalho.' },
      notice: { en: 'The Engenhos do Norte point is provisional. The present factory opened in 1927; a mill here in 1856 is not documented. A tasting partnership remains to be confirmed.', pt: 'O ponto dos Engenhos do Norte é provisório. A fábrica atual abriu em 1927; um engenho aqui em 1856 não está documentado. A parceria para a prova está por confirmar.' },
      source: { en: 'Elucidário Madeirense: “Açúcar”; Rum da Madeira, history of Madeira rum.', pt: 'Elucidário Madeirense: «Açúcar»; Rum da Madeira, história do rum da Madeira.' },
      unlock: { type: 'gps', radiusM: 150, points: [{ lat: 32.77418, lon: -16.82802, label: { en: 'Engenhos do Norte, provisional', pt: 'Engenhos do Norte, provisório' }, status: 'estimate' }] },
      tier: 'hidden', km: null, outsideMappedSection: true, image: { src: 'img/larano/cup.webp' }
    },
    {
      id: 'larano-h5', n: 5, title: { en: 'Pay day', pt: 'Dia de pagamento' },
      place: { en: 'Praça do Engenho, Porto da Cruz', pt: 'Praça do Engenho, Porto da Cruz' },
      story: { en: 'Under Penha d’Águia, Cândido pays your day’s wage and finally asks your name. He mentions a cask nobody has opened since his father died: another story awaits.', pt: 'Sob a Penha d’Águia, Cândido paga-lhe a jornada e finalmente pergunta o seu nome. Fala-lhe de um barril que ninguém abriu desde a morte do pai: há outra história à espera.' },
      notice: { en: 'The parish-centre coordinate is provisional and is not a verified position for Praça do Engenho. The pay token is fictional.', pt: 'A coordenada no centro da freguesia é provisória e não é uma posição verificada da Praça do Engenho. A ficha de pagamento é fictícia.' },
      source: { en: 'Elucidário Madeirense and Wikipedia: Penha d’Águia.', pt: 'Elucidário Madeirense e Wikipédia: Penha d’Águia.' },
      unlock: { type: 'gps', radiusM: 150, points: [{ lat: 32.77222, lon: -16.82889, label: { en: 'Porto da Cruz parish centre, provisional', pt: 'Centro da freguesia do Porto da Cruz, provisório' }, status: 'estimate' }] },
      tier: 'hidden', km: null, outsideMappedSection: true, image: { src: 'img/larano/coin.webp' }
    }
  ]
};
