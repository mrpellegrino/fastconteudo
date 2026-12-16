import { referencedImages } from './editorial-validation';
import { UnprocessableEntityException } from '@nestjs/common';
import type { Editorial } from '../presentation/dtos/editorial.dto';
import type { Post, PostKeyDto } from '../presentation/dtos/post.dto';
import { blockWords } from './block-text';
import { guideWords } from './editorial';
import { inspectText } from './quality-text';
import {
  qualityRules,
  type QualityIssue,
  type QualityReport,
} from './quality-rules';

type Path = QualityIssue['path'];
function countWords(article: Editorial) {
  if (article.format === 'biddinghand-v1') return guideWords(article.document);
  if (article.format === 'pontok-radar-v1') {
    const { summary, quote, solution } = article.document;
    return [summary, quote, solution].join(' ').trim().split(/\s+/).length;
  }
  const { intro, sections, example, checklist, solution } = article.document;
  return [
    intro,
    ...sections.flatMap((s) => [
      ...s.paragraphs,
      ...(s.blocks ?? []).flatMap(blockWords),
    ]),
    example,
    ...checklist,
    solution,
  ]
    .join(' ')
    .trim()
    .split(/\s+/).length;
}
function chars(text: string) {
  return Array.from(text.trim().replace(/\s+/g, ' ')).length;
}

type Metrics = QualityReport['metrics'];
type Checks = ReturnType<typeof createChecks>;
function createChecks(peers: readonly Post[], metrics: Metrics) {
  const issues: QualityIssue[] = [];
  function error(
    code: string,
    path: Path,
    message: string,
    fix: string,
    actual?: string | number,
    expected?: string | number,
  ) {
    issues.push({
      severity: 'error',
      code,
      path,
      message,
      fix,
      actual,
      expected,
    });
  }
  function range(
    code: string,
    path: Path,
    actual: number,
    limit: { min: number; max?: number },
    name: string,
    expand: string,
    reduce: string,
  ) {
    if (actual < limit.min)
      error(
        code + '_short',
        path,
        name + ' abaixo do mínimo.',
        expand + ' Faltam pelo menos ' + (limit.min - actual) + '.',
        actual,
        limit.min,
      );
    if (limit.max !== undefined && actual > limit.max)
      error(
        code + '_long',
        path,
        name + ' acima do máximo.',
        reduce + ' Retire pelo menos ' + (actual - limit.max) + '.',
        actual,
        limit.max,
      );
  }
  return { issues, error, range, peers, metrics };
}
function checkImage(
  { issues, error, peers }: Checks,
  rules: (typeof qualityRules)[Editorial['format']],
  image: NonNullable<Editorial['media']>['cover'],
  path: Path,
) {
  const { width, height } = image;
  const size = width + '×' + height;
  const cover =
    path[0] === 'media' && path[1] === 'cover' && 'ratio' in rules.cover
      ? rules.cover
      : undefined;
  const limits = cover ?? rules.images;
  if (width < limits.minWidth || height < limits.minHeight)
    error(
      'image_too_small',
      path,
      'A imagem tem resolução insuficiente.',
      'Use um original maior, sem ampliar artificialmente. Envie pelo upload_image e copie url, width e height.',
      size,
      limits.minWidth + '×' + limits.minHeight,
    );
  if (
    !image.decorative &&
    (chars(image.alt) < rules.images.altMinChars ||
      !/[\p{L}\p{N}]/u.test(image.alt) ||
      /^(imagem|foto|capa|thumbnail|alt|image)(\s*\d+)?(\.\w+)?$/i.test(
        image.alt.trim(),
      ))
  )
    error(
      'image_alt',
      [...path, 'alt'],
      'A descrição é genérica ou muito curta.',
      'Descreva a informação relevante da imagem em pelo menos 8 caracteres. Se for apenas decorativa, use decorative=true e alt vazio.',
    );
  if (!cover) return;
  if (!image.url.endsWith('.' + cover.format))
    error(
      'cover_format',
      [...path, 'url'],
      'A capa precisa ser WebP.',
      'Exporte o original em WebP, envie por upload_image e copie os dados do retorno.',
      image.url.split('.').pop(),
      cover.format,
    );
  const [x, y] = cover.ratio.split(':').map(Number);
  if (
    Math.abs((width * y) / (height * x) - 1) >
    cover.ratioTolerancePercent / 100
  )
    error(
      'cover_ratio',
      path,
      'A proporção da capa não corresponde ao blog.',
      'Recorte o original sem distorção para ' +
        cover.recommended +
        ' e envie o WebP novamente.',
      size,
      cover.ratio,
    );
  if (peers.some((p) => p.editorial?.media?.cover.url === image.url))
    error(
      'cover_reused',
      [...path, 'url'],
      'Outro post publicado neste site já usa esta capa.',
      'Prepare uma capa inédita para o tema e atualize os dados após upload_image.',
    );
  if (cover.ratio === '3:2' && width >= cover.minWidth && width < 1200)
    issues.push({
      severity: 'warning',
      code: 'cover_recommended',
      path,
      message: 'A capa está abaixo da resolução recomendada.',
      actual: size,
      expected: cover.recommended,
      fix: 'Se houver uma versão original maior, prefira a de 1200×800.',
    });
}
function checkRadar(
  article: Extract<Editorial, { format: 'pontok-radar-v1' }>,
  { range, issues, metrics }: Checks,
) {
  const radar = qualityRules[article.format];
  range(
    'solution',
    ['document', 'solution'],
    chars(article.document.solution),
    radar.solutionChars,
    'Solução em caracteres',
    'Explique uma ação concreta na rotina do RH.',
    '',
  );
  if (metrics.summaryChars > radar.summaryChars.recommendedMax)
    issues.push({
      severity: 'warning',
      code: 'radar_summary',
      path: ['document', 'summary'],
      message: 'A nota do Radar está extensa.',
      actual: metrics.summaryChars,
      expected: radar.summaryChars.recommendedMax,
      fix: 'Considere resumir a notícia em até 320 caracteres.',
    });
}
function checkGuide(
  article: Exclude<Editorial, { format: 'pontok-radar-v1' }>,
  { range, metrics }: Checks,
) {
  const guide = qualityRules[article.format];
  range(
    'words',
    ['document'],
    metrics.words,
    guide.words,
    'Total de palavras',
    'Aprofunde a explicação com passos, dados de fontes e exemplos úteis.',
    'Enxugue redundâncias preservando as informações essenciais.',
  );
  range(
    'sections',
    ['document', 'sections'],
    metrics.sections,
    guide.sections,
    'Número de seções',
    'Desenvolva etapas distintas com subtítulos próprios.',
    'Agrupe seções que tratam da mesma etapa.',
  );
}
function checkPontoK(
  article: Extract<Editorial, { format: 'pontok-v1' }>,
  { peers, metrics, issues, error }: Checks,
) {
  const p = article.document;
  const available = new Set(
    peers.filter((a) => a.editorial?.format === 'pontok-v1').map((a) => a.slug),
  );
  const related = p.seo.related;
  const missing = related.filter((slug) => !available.has(slug));
  const min = Math.min(2, available.size);
  if (missing.length || related.length < min)
    error(
      'related_unavailable',
      ['document', 'seo', 'related'],
      'Relacionados insuficientes ou sem publicação neste site.',
      min === 0
        ? 'Use [] no primeiro artigo.'
        : 'Consulte list_posts para este site e selecione ' +
            (available.size > 2 ? '2 ou 3' : String(min)) +
            ' outros artigos publicados em pontok-v1.',
      missing.length ? missing.join(', ') : related.length,
      min,
    );
  if (
    p.featured &&
    peers.some(
      (a) =>
        a.editorial?.format === 'pontok-v1' && a.editorial.document.featured,
    )
  )
    error(
      'featured_conflict',
      ['document', 'featured'],
      'Já existe outro destaque neste site.',
      'Use featured=false ou coordene a troca de destaque com o editor.',
    );
  const max = qualityRules[article.format].words.recommendedMax;
  if (metrics.words > max)
    issues.push({
      severity: 'warning',
      code: 'words_recommended',
      path: ['document'],
      message: 'O artigo ultrapassa a extensão habitual do blog.',
      actual: metrics.words,
      expected: max,
      fix: 'Confira se todas as seções são necessárias para responder à pergunta.',
    });
}
function checkBiddingHand(
  article: Extract<Editorial, { format: 'biddinghand-v1' }>,
  { issues, error }: Checks,
) {
  const sections = article.document.sections;
  if (!sections.some((s) => s.source))
    error(
      'source_required',
      ['document', 'sections'],
      'Nenhuma seção informa a fonte.',
      'Adicione source com label e url HTTPS à seção que usa a informação conferida.',
    );
  const visual = sections.some(
    (s) =>
      s.dialogue ||
      s.table ||
      s.blocks?.some((b) => b.type === 'dialogue' || b.type === 'table'),
  );
  if (
    !visual &&
    !sections.some(
      (s) => s.example || s.items || s.blocks?.some((b) => b.type === 'list'),
    )
  )
    error(
      'example_required',
      ['document', 'sections'],
      'Falta um recurso prático.',
      'Inclua example, items, table ou dialogue em uma seção ou use um bloco list, table ou dialogue.',
    );
  else if (!visual)
    issues.push({
      severity: 'warning',
      code: 'visual_recommended',
      path: ['document', 'sections'],
      message: 'O artigo não traz tabela nem diálogo.',
      fix: 'Se ajudar o leitor, ilustre a situação com uma tabela ou conversa.',
    });
}
export function assessQuality(
  key: PostKeyDto,
  article: Editorial,
  posts: readonly Post[],
): QualityReport {
  const rules = qualityRules[article.format];
  const doc = article.document;
  const metrics = {
    words: countWords(article),
    sections: 'sections' in doc ? doc.sections.length : 0,
    titleChars: chars(doc.title),
    summaryChars: chars(doc.summary),
  };
  const peers = posts.filter(
    (p) =>
      p.status === 'published' && p.site === key.site && p.slug !== key.slug,
  );
  const checks = createChecks(peers, metrics);
  const { issues, range } = checks;
  range(
    'title',
    ['document', 'title'],
    metrics.titleChars,
    rules.titleChars,
    'Título em caracteres',
    'Explicite o tema e o benefício para o leitor.',
    'Mantenha a pergunta ou ideia central no título.',
  );
  range(
    'summary',
    ['document', 'summary'],
    metrics.summaryChars,
    rules.summaryChars,
    'Resumo em caracteres',
    'Explique a situação e o que o leitor vai aprender.',
    'Resuma o problema e a orientação em poucas frases.',
  );
  inspectText(doc, issues);
  for (const { image, path } of referencedImages(article))
    checkImage(checks, rules, image, path);
  if (article.format === 'pontok-radar-v1') checkRadar(article, checks);
  else {
    checkGuide(article, checks);
    if (article.format === 'pontok-v1') checkPontoK(article, checks);
    else checkBiddingHand(article, checks);
  }
  return {
    canPublish: !issues.some((i) => i.severity === 'error'),
    issues,
    metrics,
  };
}

export function ensurePublishable(quality: QualityReport) {
  if (!quality.canPublish)
    throw new UnprocessableEntityException({
      message:
        'Corrija os erros indicados em quality.issues e repita validate_post antes de publicar.',
      canPublish: false,
      quality,
      issues: quality.issues,
    });
}
