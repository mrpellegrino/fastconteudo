// Exemplos fictícios e portáteis. O esquema de validação vem da API em execução.
const illustration = {
  url: 'SUBSTITUA_PELA_URL_DO_UPLOAD',
  width: 1200,
  height: 800,
  decorative: false,
  alt: 'Agenda com abertura às 8h30 e entrega às 8h45.',
  caption: 'A equipe reservou quinze minutos para preparar a descarga.',
  sourceName: 'exemplo-abertura-oficina.webp',
};

export const examples = {
  paragraph: {
    type: 'paragraph',
    text: 'A primeira entrega mudou de horário.',
  },
  heading: { type: 'heading', text: 'Quem recebe a entrega?' },
  callout: {
    type: 'callout',
    tone: 'warning',
    title: 'Antes de confirmar',
    text: 'Confira quem terá a chave da oficina no horário combinado.',
  },
  table: {
    type: 'table',
    caption: 'Horários para terça-feira',
    headers: ['Atividade', 'Início'],
    rows: [
      ['Abertura', '8h30'],
      ['Entrega', '8h45'],
    ],
  },
  list: {
    type: 'list',
    ordered: true,
    items: ['Confira a escala.', 'Confirme a entrega com o fornecedor.'],
  },
  quote: {
    type: 'quote',
    text: 'A entrega foi remarcada para as 8h45.',
    author: 'Equipe fictícia da oficina',
    source: {
      label: 'Aviso de demonstração',
      url: 'https://example.org/aviso',
    },
  },
  dialogue: {
    type: 'dialogue',
    lines: [
      ['Fornecedor', 'Posso entregar às 8h45?'],
      ['Recepção', 'Sim, abrimos às 8h30.'],
    ],
  },
  faq: {
    type: 'faq',
    items: [
      {
        question: 'E se a escala mudar?',
        answer: 'Confirme o novo horário com quem abre a oficina.',
      },
    ],
  },
  cta: {
    type: 'cta',
    label: 'Consultar a agenda',
    url: 'https://example.org/agenda',
  },
  image: { type: 'image', image: illustration },
};

export const blockHints = {
  paragraph: 'Um parágrafo na sequência dos blocos.',
  heading: 'Intertítulo H3 dentro da seção.',
  callout:
    'Destaque no texto. Use info para contexto, warning para alerta ou tip para dica.',
  table:
    'De 1 a 16 cabeçalhos e 1 a 100 linhas. Use texto em todas as células, com a mesma largura em cada linha.',
  list: 'Itens de lista. Use ordered para numerar os passos.',
  quote:
    'Citação literal com autoria verificada. A fonte opcional leva rótulo e URL HTTPS.',
  dialogue: 'Conversa em pares de interlocutor e fala, na ordem da leitura.',
  faq: 'Até 20 pares de pergunta e resposta.',
  cta: 'Link de ação com texto claro e destino HTTPS verificado.',
  image:
    'Imagem interna. Copie url, width e height de uma mídia existente para image. Até 12 imagens internas por artigo.',
};

const pkSlug = 'exemplo-conferir-escala-oficina';
const bhSlug = 'exemplo-confirmar-prova-impressao';

export const templates = {
  'pontok-v1': {
    slug: pkSlug,
    format: 'pontok-v1',
    document: {
      slug: pkSlug,
      title: 'Quem abre a oficina quando dois turnos mudam?',
      summary:
        'A entrega foi antecipada. Veja como conferir se alguém estará na oficina para receber o material.',
      category: 'Escalas',
      scope: 'Produto',
      place: 'Brasil',
      kind: 'Guia',
      date: '2026-05-04',
      published: '2026-05-05',
      reviewed: '2026-05-06',
      cover: 'exemplo-abertura-oficina',
      intro:
        'O fornecedor quer entregar às 8h de terça-feira. Quem abre o portão?',
      sections: [
        {
          title: 'O que mudou na terça-feira?',
          paragraphs: [
            'Depois da troca de turnos, a primeira entrada passou para as 8h30.',
          ],
          blocks: [examples.callout, examples.table],
        },
      ],
      example:
        'A oficina combina a entrega para as 8h45 e ganha quinze minutos para preparar a descarga.',
      checklist: [
        'Confira a escala atual.',
        'Anote o horário confirmado pelo fornecedor.',
      ],
      solution:
        'Consulte a escala da equipe no PontoK antes de combinar o próximo recebimento.',
      sources: [
        {
          label: 'Escala fictícia da oficina',
          url: 'https://example.org/demonstracao/escala-oficina',
        },
      ],
      seo: {
        query: 'Como conferir a abertura após uma troca de turnos?',
        intent: 'aplicar',
        feature: 'escalas',
        related: ['exemplo-revisar-turnos', 'exemplo-organizar-recebimentos'],
      },
    },
    media: { cover: illustration },
  },
  'pontok-radar-v1': {
    slug: 'radar-exemplo-passagem-de-turno',
    format: 'pontok-radar-v1',
    document: {
      outlet: 'Boletim fictício de demonstração',
      author: 'Redação de exemplo',
      date: '2026-05-05',
      url: 'https://example.org/demonstracao/passagem-de-turno',
      title: 'Quem recebe as pendências na troca de turno?',
      summary:
        'Neste exemplo, duas entregas aguardam confirmação. A equipe registra quem acompanhará cada pedido e quando o fornecedor espera uma resposta.',
      feature: 'escalas',
      solution:
        'Confira na escala do PontoK quem estará no próximo turno e combine o repasse das pendências.',
    },
  },
  'biddinghand-v1': {
    slug: bhSlug,
    format: 'biddinghand-v1',
    document: {
      slug: bhSlug,
      title: 'Como confirmar qual arte o cliente quer imprimir?',
      summary:
        'Veja como distinguir duas versões de um convite e obter a aprovação antes de imprimir as 80 cópias.',
      category: 'Aprovação de pedidos',
      topic: 'atendimento',
      publishedAt: '2026-05-05',
      introduction:
        'A gráfica recebeu dois convites com a mesma capa. O endereço da festa mudou no verso.',
      sections: [
        {
          title: 'Mostre o que mudou',
          source: {
            label: 'Arquivos fictícios do pedido',
            url: 'https://example.org/demonstracao/provas-convite',
          },
          blocks: [
            {
              type: 'table',
              headers: ['Arquivo', 'Local'],
              rows: [
                ['convite-v1.pdf', 'Salão Azul'],
                ['convite-v2.pdf', 'Salão Verde'],
              ],
            },
            {
              type: 'dialogue',
              lines: [
                ['Atendente', 'A festa será no Salão Verde?'],
                ['Cliente', 'Sim. Pode imprimir o convite-v2.pdf.'],
              ],
            },
            {
              type: 'callout',
              tone: 'tip',
              title: 'Evite retrabalho',
              text: 'Anexe a aprovação ao arquivo da versão escolhida.',
            },
          ],
        },
      ],
      help: {
        obstacle:
          'Uma aprovação isolada na conversa pode passar despercebida na troca de turno.',
        solution:
          'A BiddingHand ajuda a mapear onde registrar a aprovação e quem confere o arquivo.',
        goal: 'organizar a aprovação dos arquivos antes da impressão',
      },
    },
    media: {
      cover: {
        ...illustration,
        width: 832,
        height: 468,
        alt: 'Dois convites lado a lado com endereços diferentes no verso.',
        caption: 'O nome do salão distingue as versões do convite.',
        sourceName: bhSlug + '.webp',
      },
    },
  },
  markdown: {
    slug: 'primeiro-post',
    title: 'Como organizar a troca de turno?',
    excerpt: 'O que registrar antes de encerrar o expediente.',
    content:
      '## Passagem de turno\n\nRegistre a pendência, o responsável e o prazo.',
    tags: ['equipe', 'rotina'],
  },
};
