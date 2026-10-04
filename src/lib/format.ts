/**
 * format.ts
 * Small helpers that pull the hero image URL, category title and author name out of an article.
 */
import type { Article } from '@/payload-types'

export const imgOf = (a: Article) =>
  typeof a.heroImage === 'object' && a.heroImage ? (a.heroImage.url ?? null) : null

export const catOf = (a: Article) =>
  typeof a.category === 'object' && a.category ? a.category.title : ''

export const authorOf = (a: Article) =>
  typeof a.author === 'object' && a.author ? a.author.name : ''
