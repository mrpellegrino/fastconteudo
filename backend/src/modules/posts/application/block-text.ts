import type { EditorialBlock } from '../presentation/dtos/editorial.dto';

export function blockWords(block: EditorialBlock): string[] {
  switch (block.type) {
    case 'paragraph':
    case 'heading':
      return [block.text];
    case 'callout':
      return [block.title, block.text];
    case 'table':
      return [block.caption ?? '', ...block.headers, ...block.rows.flat()];
    case 'list':
      return block.items;
    case 'quote':
      return [block.text, block.author, block.source?.label ?? ''];
    case 'dialogue':
      return block.lines.flat();
    case 'faq':
      return block.items.flatMap((item) => [item.question, item.answer]);
    case 'cta':
      return [block.label];
    case 'image':
      return [block.image.caption ?? '', block.image.credit ?? ''];
  }
}

export function tableText([head, ...rows]: string[][]): string {
  return [head, head.map(() => '---'), ...rows]
    .map(
      (row) =>
        '| ' +
        row
          .map((cell) => cell.replaceAll('|', '\\|').replaceAll(/\r?\n/g, ' '))
          .join(' | ') +
        ' |',
    )
    .join('\n');
}

export function blockText(block: EditorialBlock): string[] {
  switch (block.type) {
    case 'paragraph':
      return [block.text];
    case 'heading':
      return ['### ' + block.text];
    case 'callout':
      return ['> **' + block.title + '**\n> ' + block.text];
    case 'table':
      return [
        ...(block.caption ? [block.caption] : []),
        tableText([block.headers, ...block.rows]),
      ];
    case 'list':
      return [
        block.items
          .map((v, i) => (block.ordered ? String(i + 1) + '. ' : '- ') + v)
          .join('\n'),
      ];
    case 'quote':
      return [
        '> ' + block.text + ' — ' + block.author,
        ...(block.source
          ? ['[' + block.source.label + '](' + block.source.url + ')']
          : []),
      ];
    case 'dialogue':
      return block.lines.map(([name, line]) => '**' + name + '** ' + line);
    case 'faq':
      return block.items.map(
        (item) => '**' + item.question + '**\n\n' + item.answer,
      );
    case 'cta':
      return ['[' + block.label + '](' + block.url + ')'];
    case 'image':
      return [
        '![' + block.image.alt + '](' + block.image.url + ')',
        ...blockWords(block).filter(Boolean),
      ];
  }
}
