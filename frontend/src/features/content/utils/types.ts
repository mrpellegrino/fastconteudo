import type { EditorialMedia, NativeEditorial } from './editorial'

export interface PostInput { title: string; excerpt: string; content: string; tags: string[]; coverImage?: string; editorial?: NativeEditorial }
export interface Post extends PostInput { site: string; slug: string; status: 'draft' | 'published'; updatedAt: string; publishedAt: string | null }
export type PostSummary = Omit<Post, 'content' | 'editorial'> & {
  format?: NativeEditorial['format'] | 'markdown'
  editorialDate?: string
  readingMinutes?: number
  media?: EditorialMedia
}
export interface PostList { data: PostSummary[]; meta: { total: number; page: number; pageSize: number } }
export interface EditorialQuality {
  canPublish: boolean
  metrics: { words: number; sections: number; titleChars: number; summaryChars: number }
  issues: {
    severity: 'error' | 'warning'
    code: string
    path: (string | number)[]
    message: string
    actual?: number | string
    expected?: number | string
    fix: string
  }[]
}

export const emptyPost = (): PostInput => ({ title: '', excerpt: '', content: '', tags: [] })
