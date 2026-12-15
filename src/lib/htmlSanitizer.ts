import sanitizeHtml from 'sanitize-html'

export function sanitizeNewsletterHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      'table',
      'thead',
      'tbody',
      'tr',
      'td',
      'th',
      'div',
      'span',
      'p',
      'br',
      'a',
      'img',
      'ul',
      'ol',
      'li',
      'strong',
      'em',
      'b',
      'i',
      'h1',
      'h2',
      'h3',
    ],
    allowedAttributes: {
      '*': ['style', 'align', 'valign', 'width', 'height', 'cellpadding', 'cellspacing', 'border'],
      a: ['href', 'target', 'rel', 'style'],
      img: ['src', 'alt', 'width', 'height', 'style', 'border'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: {
      img: ['http', 'https'],
      a: ['http', 'https', 'mailto'],
    },
    allowProtocolRelative: false,
  })
}
