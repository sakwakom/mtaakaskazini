'use client'
import { useActionState } from 'react'
import { importFixtures } from '@/app/(frontend)/import-fixtures/actions'

export type ImportState = {
  message?: string
  errors?: string[]
}

const initialState: ImportState = {}

export function ImportFixturesForm() {
  const [state, action, pending] = useActionState(
    importFixtures as unknown as (prevState: ImportState, formData: FormData) => Promise<ImportState> | ImportState,
    initialState,
  )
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
          {state.errors.map((e: string) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
    </form>
  )
}