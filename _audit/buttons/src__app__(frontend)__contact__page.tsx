/**
 * contact/page.tsx
 * /contact: the contact form for general inquiries, press, getting an article featured,
 * advertising, premium options for job, event or poll posts, and other topics.
 */
import { ContactForm } from '@/components/ContactForm'
import { pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: 'Contact us',
  description: 'Get in touch: press, advertising, featuring a story, premium listings and more.',
  path: '/contact',
})

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-xl py-10">
      <p className="kicker">Get in touch</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-5xl">Contact us</h1>
      <p className="mb-6 text-neutral-700">
        Choose a subject and write your message. We will ask for your email and phone number before
        sending.
      </p>
      <ContactForm />
    </div>
  )
}
