
import Link from 'next/link'
import type { Article } from '@/payload-types'

type Variant = 'lead' | 'standard' | 'compact'

export function ArticleCard({ article, variant = 'standard' }: { article: Article; variant?: Variant }) {
  const img = typeof article.heroImage === 'object' && article.heroImage ? article.heroImage.url : null
  const cat = typeof article.category === 'object' && article.category ? article.category.title : ''
  const author = typeof article.author === 'object' && article.author ? article.author.name : ''
  const href = `/article/${article.slug}`

  if (variant === 'compact') {
    return (
      <article className="border-b border-rule py-3 last:border-0">
        <p className="kicker text-neutral-500">{cat}</p>
        <Link href={href} className="headline block text-xl hover:underline">
          {article.title}
        </Link>
      </article>
    )
  }

  return (
    <article className={variant === 'lead' ? 'pb-6' : 'border-t border-rule py-5'}>
      {img && (
        <Link href={href}>
          <img src={img} alt={article.title} className="mb-3 aspect-[16/9] w-full object-cover" />
        </Link>
      )}
      <p className="kicker">{cat}</p>
      <Link href={href}>
        <h2 className={`headline hover:underline ${variant === 'lead' ? 'text-4xl md:text-6xl' : 'text-2xl'}`}>
          {article.title}
        </h2>
      </Link>
      {article.excerpt && (
        <p className={`mt-2 text-neutral-700 ${variant === 'lead' ? 'text-lg' : 'text-base'}`}>{article.excerpt}</p>
      )}
      {author && <p className="kicker mt-2 text-neutral-500">By {author}</p>}
    </article>
  )
}