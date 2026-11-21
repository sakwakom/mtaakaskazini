'use client'
import { useState } from 'react'
import PreferenceCenter from '@/components/PreferenceCenter'

export default function ManagePreferencesButtonWrapper({ prefs, isSubscribed }: { prefs: any, isSubscribed: boolean }) {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <button onClick={() => setIsOpen(true)} className="kicker border border-ink px-4 py-2 hover:bg-neutral-100">
        Manage all preferences
      </button>
      {isOpen && (
        <PreferenceCenter 
          initialPrefs={prefs} 
          isSubscribedToNewsletter={isSubscribed} 
          forceOpen={true} 
        />
      )}
    </>
  )
}