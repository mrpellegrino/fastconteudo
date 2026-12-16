import type { EditorialMedia, NativeEditorial } from './editorial'

export type Site = 'pontok' | 'biddinghand'
export interface PostInput { title: string; excerpt: string; content: string; tags: string[]; coverImage?: string; editorial?: NativeEditorial }
export interface Post extends PostInput { site: Site; slug: string; status: 'draft' | 'published'; updatedAt: string; publishedAt: string | null }
export type PostSummary = Omit<Post, 'content' | 'editorial'> & {
  format?: NativeEditorial['format'] | 'markdown'
  editorialDate?: string
  readingMinutes?: number
  media?: EditorialMedia
}
export interface PostList { data: PostSummary[]; meta: { total: number; page: number; pageSize: number } }
export const emptyPost = (): PostInput => ({ title: '', excerpt: '', content: '', tags: [] })
