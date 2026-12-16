import type { QualityIssue } from './quality-rules';
import type { Editorial } from '../presentation/dtos/editorial.dto';

type Path = QualityIssue['path'];

function normalized(value: string) {
  return value
    .normalize('NFD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function placeholderLink(url: string) {
  const host = new URL(url).hostname.toLowerCase().replace(/\.$/, '');
  return /(^|\.)(example\.(org|com|net)|invalid|example|localhost|test)$/.test(
    host,
  );
}

function filler(value: string, clean: string, path: Path) {
  const key = typeof path.at(-1) === 'number' ? path.at(-2) : path.at(-1);
  const prose = [
    'title',
    'summary',
    'intro',
    'introduction',
    'paragraphs',
    'text',
    'example',
    'checklist',
    'solution',
    'obstacle',
    'items',
    'answer',
    'question',
  ].includes(String(key));
  if (prose && !clean) return true;
  const chunks = value.trim().split(/\s+/);
  if (
    chunks.length >= 20 &&
    chunks.filter((c) => /[\p{L}\p{N}]/u.test(c)).length < chunks.length / 2
  )
    return true;
  const tokens = clean.split(' ');
  if (tokens.length < 24) return false;
  // Três repetições da mesma sequência de oito palavras num só campo.
  const counts = new Map<string, number>();
  for (let i = 8; i <= tokens.length; i++) {
    const phrase = tokens.slice(i - 8, i).join(' ');
    const count = (counts.get(phrase) ?? 0) + 1;
    if (count === 3) return true;
    counts.set(phrase, count);
  }
  return false;
}

// Percorra também legendas, itens de listas, células de tabelas e blocos aninhados.
export function inspectText(
  document: Editorial['document'],
  issues: QualityIssue[],
) {
  const seen = new Map<string, Path>();
  function visit(value: unknown, path: Path) {
    if (typeof value === 'object' && value !== null) {
      for (const [key, child] of Object.entries(value))
        visit(child, [...path, Array.isArray(value) ? Number(key) : key]);
      return;
    }
    if (typeof value !== 'string') return;
    if (path.at(-1) === 'url') {
      if (!value.startsWith('/media/') && placeholderLink(value))
        issues.push({
          severity: 'error',
          code: 'placeholder_url',
          path,
          message: 'O link usa um domínio reservado para exemplos ou testes.',
          fix: 'Consulte a página original e substitua o endereço pelo link HTTPS da fonte ou destino real.',
        });
      return;
    }
    const clean = normalized(value);
    if (!value) return;
    if (
      /\blorem ipsum\b/.test(clean) ||
      value.trim() === 'TODO' ||
      /^(tbd|preencher|substituir|texto aqui|seu titulo aqui)$/.test(clean)
    )
      issues.push({
        severity: 'error',
        code: 'placeholder_text',
        path,
        message: 'Há texto provisório no documento.',
        fix: 'Substitua o marcador pelo conteúdo definitivo desta parte.',
      });
    if (filler(value, clean, path))
      issues.push({
        severity: 'error',
        code: 'filler_text',
        path,
        message:
          'O trecho contém preenchimento, símbolos sem conteúdo ou repetições excessivas.',
        fix: 'Reescreva com uma orientação concreta, um exemplo ou uma explicação nova.',
      });
    const title = path.at(-1) === 'title';
    const primary = path.length === 2 && path.at(-1) === 'summary';
    const paragraph = path.at(-2) === 'paragraphs' || path.at(-1) === 'text';
    if (!title && !primary && !(paragraph && clean.length >= 40)) return;
    const original = seen.get(clean);
    if (original)
      issues.push({
        severity: 'error',
        code: 'repeated_text',
        path,
        message: 'O texto repete ' + original.join('.') + '.',
        fix: 'Dê a cada título e trecho uma função própria. Remova a repetição ou desenvolva outro ponto.',
      });
    else seen.set(clean, path);
  }
  visit(document, ['document']);
}
