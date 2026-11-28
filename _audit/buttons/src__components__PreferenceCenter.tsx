'use client'

import { useState, useEffect } from 'react'
import { updatePreferences } from '@/app/(frontend)/account/actions'

type Props = {
  initialPrefs: any
  isSubscribedToNewsletter: boolean
  forceOpen?: boolean
}

export default function PreferenceCenter({ initialPrefs, isSubscribedToNewsletter, forceOpen = false }: Props) {
  const [isOpen, setIsOpen] = useState(forceOpen)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [prefs, setPrefs] = useState({
    newsletter: isSubscribedToNewsletter,
    events: initialPrefs?.events ?? false,
    quizzes: initialPrefs?.quizzes ?? false,
    polls: initialPrefs?.polls ?? false,
    jobs: initialPrefs?.jobs ?? false,
    matches: initialPrefs?.matches ?? false,
    raises: initialPrefs?.raises ?? false,
    dataUpdates: initialPrefs?.dataUpdates ?? false,
  })

  useEffect(() => {
    if (forceOpen) return
    const hasSeen = localStorage.getItem('ki-prefs-prompt-seen')
    if (!hasSeen) {
      setIsOpen(true)
      localStorage.setItem('ki-prefs-prompt-seen', 'true')
    }
  }, [forceOpen])

  if (!isOpen) return null

  const allChecked = Object.values(prefs).every(Boolean)

  const toggleAll = () => {
    const newVal = !allChecked
    setPrefs({
      newsletter: newVal,
      events: newVal,
      quizzes: newVal,
      polls: newVal,
      jobs: newVal,
      matches: newVal,
      raises: newVal,
      dataUpdates: newVal,
    })
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsSubmitting(true)
    const formData = new FormData(e.currentTarget)
    try {
      await updatePreferences(formData)
      setIsOpen(false)
    } catch (err) {
      console.error(err)
      alert('Failed to save preferences. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const options = [
    { name: 'newsletter', label: 'Weekly Newsletter', desc: 'The best of Kaskazini Intel in your inbox.' },
    { name: 'quizzes', label: 'Quizzes', desc: 'New quizzes, challenges, and group scores.' },
    { name: 'polls', label: 'Polls', desc: 'New community polls and results.' },
    { name: 'events', label: 'Events', desc: 'Upcoming sports and business events.' },
    { name: 'jobs', label: 'Jobs', desc: 'New jobs and career opportunities.' },
    { name: 'raises', label: 'Startup Raises', desc: 'New funding rounds and investor moves.' },
    { name: 'matches', label: 'Match Alerts', desc: 'Results for your followed teams.' },
    { name: 'dataUpdates', label: 'Data Updates', desc: 'New features and platform updates.' },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-bg border border-ink p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        <h2 className="headline text-3xl mb-2">Stay in the loop</h2>
        <p className="text-sm text-text-sub mb-6">Choose what you'd like to hear about. You can change this anytime.</p>

        <form onSubmit={handleSubmit}>
          <div className="flex justify-between items-center border-b border-ink pb-2 mb-4">
            <span className="kicker">Preferences</span>
            <button type="button" onClick={toggleAll} className="text-xs underline hover:text-accent">
              {allChecked ? 'Deselect all' : 'Select all'}
            </button>
          </div>

          <div className="flex flex-col gap-4 mb-8">
            {options.map((opt) => (
              <label key={opt.name} className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  name={opt.name}
                  checked={(prefs as any)[opt.name]}
                  onChange={(e) => setPrefs({ ...prefs, [opt.name]: e.target.checked })}
                  className="mt-1 w-4 h-4 accent-ink"
                />
                <div>
                  <div className="font-bold text-sm group-hover:text-accent transition-colors">{opt.label}</div>
                  <div className="text-xs text-text-sub">{opt.desc}</div>
                </div>
              </label>
            ))}
          </div>

          <div className="flex gap-3 justify-end">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="kicker px-4 py-2 border border-ink hover:bg-ink hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="kicker px-4 py-2 bg-ink text-white hover:bg-accent transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Save preferences'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}