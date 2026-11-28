/**
 * ImportRaisesForm.tsx (client component)
 * The upload form on /import-raises: choose a CSV, tick "Dry run" to check it without
 * saving, and read the summary and any problem rows.
 */
'use client'
import { useActionState } from 'react'
import { importRaises } from '@/app/(frontend)/import-raises/actions'

export function ImportRaisesForm() {
  const [state, action, pending] = useActionState(importRaises, {})
  return (
    <form action={action}>
      <input
        type="file"
        name="file"
        accept=".csv,text/csv"
        required
        className="mb-3 block w-full border border-ink p-2"
      />
      <label className="kicker mb-4 flex items-center gap-2">
        <input type="checkbox" name="dryRun" defaultChecked /> Dry run (check the file without
        saving)
      </label>
      <button
        disabled={pending}
        className="kicker bg-ink px-4 py-3 text-white hover:bg-accent disabled:opacity-50"
      >
        {pending ? 'Working...' : 'Import'}
      </button>
      {state.message && <p className="kicker mt-4">{state.message}</p>}
      {state.errors && state.errors.length > 0 && (
        <ul className="mt-3 list-disc pl-5 text-sm text-red-700">
          {state.errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
    </form>
  )
}
