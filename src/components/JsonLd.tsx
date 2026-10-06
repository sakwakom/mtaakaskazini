/**
 * JsonLd.tsx
 * Adds structured data (schema.org) to a page so Google can show jobs and events as rich
 * results. The "<" character is escaped so nothing in the data can close the script tag.
 */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}
