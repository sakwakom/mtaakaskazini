/**
 * contact.ts
 * The subject options of the contact form, shared by the form, the server action and the admin.
 */
export const SUBJECTS = [
  { value: 'general', label: 'General inquiry' },
  { value: 'media', label: 'Media and press requests' },
  { value: 'feature', label: 'Get an article featured' },
  { value: 'advertise', label: 'Advertise with us' },
  { value: 'premium', label: 'Get premium options for a job, event or poll post' },
  { value: 'other', label: 'Other' },
] as const

export const subjectLabel = (v: string) => SUBJECTS.find((s) => s.value === v)?.label ?? v
