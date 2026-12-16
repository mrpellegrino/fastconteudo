export interface EditorialImage {
  url: string
  width: number
  height: number
  alt: string
  decorative: boolean
  caption?: string
  credit?: string
  sourceName?: string
}

export interface EditorialMedia {
  cover: EditorialImage
  thumbnail?: EditorialImage
  social?: EditorialImage
  original?: EditorialImage
}

interface Headline {
  title: string
  summary: string
}

interface Source {
  label: string
  url: string
}

export type EditorialBlock =
  | { type: 'paragraph' | 'heading'; text: string }
  | { type: 'callout'; tone: 'info' | 'warning' | 'tip'; title: string; text: string }
  | { type: 'table'; headers: string[]; rows: string[][]; caption?: string }
  | { type: 'list'; items: string[]; ordered?: boolean }
  | { type: 'quote'; text: string; author: string; source?: Source }
  | { type: 'dialogue'; lines: [string, string][] }
  | { type: 'faq'; items: { question: string; answer: string }[] }
  | { type: 'cta'; label: string; url: string }
  | { type: 'image'; image: EditorialImage }

export interface Credit {
  name: string
  role: string
  url: string
}

export const features = {
  ponto: { name: 'Ponto digital', slug: 'pontok-ponto-digital' },
  escalas: { name: 'Escalas de trabalho', slug: 'pontok-escalas' },
  'banco-de-horas': { name: 'Banco de horas', slug: 'pontok-banco-de-horas' },
  relatorios: { name: 'Relatórios de ponto', slug: 'pontok-relatorios' },
  'agente-k': { name: 'Agente K', slug: 'pontok-agente-k' },
}

export type Feature = keyof typeof features

export interface PontoKArticle extends Headline {
  slug: string
  category: string
  scope: 'Federal' | 'Estadual' | 'Municipal' | 'Produto'
  place: string
  kind: 'Notícia' | 'Guia'
  date: string
  published?: string
  reviewed: string
  cover: string
  featured?: boolean
  position?: number
  intro: string
  sections: { title: string; paragraphs: string[]; blocks?: EditorialBlock[] }[]
  example: string
  checklist: string[]
  solution: string
  sources: Source[]
  author?: Credit
  legalReviewer?: Credit
  reporting?: { outlet: string; url: string }
  seo: { query: string; feature: Feature; intent: 'entender' | 'calcular' | 'comparar' | 'aplicar'; related: string[] }
}

export interface BiddingHandSection {
  title: string
  paragraphs?: string[]
  source?: Source
  table?: string[][]
  dialogue?: [string, string][]
  items?: string[]
  example?: string
  blocks?: EditorialBlock[]
}

export interface BiddingHandArticle extends Headline {
  slug: string
  category: string
  topic: 'vendas' | 'atendimento' | 'ia-na-operacao'
  publishedAt: string
  introduction: string
  sections: BiddingHandSection[]
  help: { obstacle: string; solution: string; memory?: boolean; goal: string }
}

export interface RadarEntry extends Headline {
  date: string
  outlet: string
  author: string
  url: string
  solution: string
  feature: Feature
  quote?: string
  speaker?: string
}

export type NativeEditorial = { sourceOrder?: number } & (
  | { format: 'pontok-v1'; document: PontoKArticle; media: EditorialMedia }
  | { format: 'biddinghand-v1'; document: BiddingHandArticle; media: EditorialMedia }
  | { format: 'pontok-radar-v1'; document: RadarEntry; media?: EditorialMedia }
)

export function dateLabel(date: string) {
  return new Date(date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })
}
