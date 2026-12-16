import type { Editorial } from '../presentation/dtos/editorial.dto';

export interface QualityIssue {
  severity: 'error' | 'warning';
  code: string;
  path: (string | number)[];
  message: string;
  actual?: number | string;
  expected?: number | string;
  fix: string;
}

export interface QualityReport {
  canPublish: boolean;
  metrics: {
    words: number;
    sections: number;
    titleChars: number;
    summaryChars: number;
  };
  issues: QualityIssue[];
}

const common = {
  titleChars: { min: 20, max: 100 },
  summaryChars: { min: 60, max: 240 },
  sources:
    'Use links HTTPS de fontes consultadas. Não use domínios de exemplo.',
  text: 'Escreva títulos de seção distintos. Elimine marcadores provisórios, texto de preenchimento e trechos repetidos.',
  images: {
    minWidth: 320,
    minHeight: 180,
    maxMegapixels: 25,
    maxMiB: 5,
    formats: ['webp', 'png', 'jpg'],
    staticOnly: true,
    altMinChars: 8,
    alt: 'Descreva o conteúdo informativo. Apenas imagens decorativas usam alt vazio.',
  },
  review:
    'Confira fatos, pertinência das fontes, direitos, nitidez, recorte e fidelidade das imagens ao tema. As verificações automáticas não garantem esses aspectos.',
};
const cover = {
  format: 'webp',
  uniqueWithinSite: true,
  ratioTolerancePercent: 1,
};
export const qualityRules = {
  'pontok-v1': {
    ...common,
    words: { min: 300, recommendedMax: 700 },
    sections: { min: 2 },
    wordCount:
      'intro, parágrafos e blocos das seções, example, checklist e solution.',
    cover: {
      ...cover,
      ratio: '3:2',
      minWidth: 756,
      minHeight: 504,
      recommended: '1200×800',
    },
    related:
      'Use 2 ou 3 slugs publicados do mesmo site e formato. Se houver menos de dois outros artigos, use todos os disponíveis, inclusive [] no primeiro.',
    featured: 'Só um artigo pode ocupar o destaque do site.',
  },
  'biddinghand-v1': {
    ...common,
    words: { min: 750, max: 950 },
    sections: { min: 6, max: 8 },
    wordCount:
      'introduction, help.obstacle, help.solution, títulos e conteúdo das seções e blocos. A leitura usa 200 palavras por minuto.',
    cover: {
      ...cover,
      ratio: '16:9',
      minWidth: 832,
      minHeight: 466,
      recommended: '832×468',
    },
    recommended: 'Prefira tabela ou diálogo quando ajudar o leitor.',
    source: 'Informe source com label e url em pelo menos uma seção.',
    example:
      'Inclua pelo menos um exemplo, lista, tabela ou diálogo na seção ou em blocks.',
  },
  'pontok-radar-v1': {
    ...common,
    titleChars: { min: 12, max: 200 },
    summaryChars: { min: 50, max: 500, recommendedMax: 320 },
    solutionChars: { min: 30 },
    cover: { required: false },
    wordCount: 'summary, quote e solution. Sem mínimo de palavras ou seções.',
  },
} satisfies Record<Editorial['format'], unknown>;
