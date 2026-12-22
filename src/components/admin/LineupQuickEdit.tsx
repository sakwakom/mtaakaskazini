'use client'
/* eslint-disable @typescript-eslint/no-explicit-any */
/**
- LineupQuickEdit.tsx (admin)
- A panel at the top of a line-up. Click a starting player to: move them to the subs (optionally
- swapping with a bench player, who then starts), or drop them from the match squad. A bench player
- can be dropped too. The goalkeeper works the same way (a bench player can only take the goalkeeper
- place if they are a goalkeeper or have no position; outfield places never take a goalkeeper).
- Also hosts QuickLineupImporter when a match is chosen so staff can paste team sheets directly.
- Changes are made in the form and are saved with the normal Save button (or committed atomically via importer).
 */
import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAllFormFields, useAuth, useDocumentInfo, useForm } from '@payloadcms/ui'
import { QuickLineupImporter } from './QuickLineupImporter'

type Who = { id: string; name: string; position?: string }
type Row = {
  arr: 'starting' | 'startingMore' | 'substitutes'
  i: number
  id: string
  typed: string
}
const pid = (v: any) => (v && typeof v === 'object' ? (v.id ?? v.value) : v)

const box: React.CSSProperties = {
  border: '1px solid var(--theme-elevation-150, #2a4a3a)',
  borderRadius: 8,
  padding: 12,
  margin: '12px 0',
}
const btn: React.CSSProperties = {
  border: '1px solid var(--theme-elevation-200, #3a5a4a)',
  borderRadius: 6,
  padding: '4px 10px',
  fontSize: 12,
  cursor: 'pointer',
  background: 'transparent',
  color: 'inherit',
}
const head: React.CSSProperties = {
  fontSize: 11,
  textTransform: 'uppercase',
  letterSpacing: 1,
  opacity: 0.7,
  margin: '8px 0 4px',
}

function Picker({
  choices,
  pick,
  onPickChange,
  onGo,
  goLabel,
  nameOf,
}: {
  choices: Row[]
  pick: string
  onPickChange: (val: string) => void
  onGo: () => void
  goLabel: string
  nameOf: (id: string, typed?: string) => string
}) {
  return (
    <span
      style={{
        display: 'inline-flex',
        gap: 6,
        alignItems: 'center',
        marginLeft: 8,
        flexWrap: 'wrap',
      }}
    >
      
      <select
        value={pick}
        onChange={(e) => onPickChange(e.target.value)}
        style={{ fontSize: 12, padding: 4 }}
      >
        <option value="">Nobody replaces them</option>
        {choices.map((b) => (
          <option key={b.i} value={String(b.i)}>
            {nameOf(b.id)} (from the bench) starts
          </option>
        ))}
      </select>
      <button type="button" style={btn} onClick={onGo}>
        {goLabel}
      </button>
    </span>
  )
}

export default function LineupQuickEdit() {
  const [fields] = useAllFormFields()
  const router = useRouter()
  const { id: docId } = useDocumentInfo()
  const { user } = useAuth()
  const userIsAdmin =
    Boolean(user) &&
    ((user as any)?.role === 'admin' ||
      (Array.isArray((user as any)?.roles) && (user as any).roles.includes('admin')))
  const { dispatchFields, addFieldRow, removeFieldRow, setModified } = useForm() as any
  const [people, setPeople] = useState<Record<string, Who>>({})
  const [open, setOpen] = useState<string | null>(null)
  const [pick, setPick] = useState('')
  const [showImporter, setShowImporter] = useState(false)
  const f: any = fields

  const matchRaw = pid(f?.match?.value)
  const matchId = matchRaw ? String(matchRaw) : ''
  // QuickEventsImporter mounted below where matchId is in scope
  const sideVal = f?.side?.value === 'away' ? 'away' : 'home'

  const rowsOf = (arr: Row['arr']): Row[] => {
    const n = Array.isArray(f?.[arr]?.rows) ? f[arr].rows.length : Number(f?.[arr]?.value) || 0
    return Array.from({ length: n }, (_, i) => {
      const v = pid(f?.[`${arr}.${i}.player`]?.value)
      return {
        arr,
        i,
        id: v ? String(v) : '',
        typed: String(f?.[`${arr}.${i}.newName`]?.value ?? ''),
      }
    })
  }
  const gkRaw = pid(f?.goalkeeper?.value)
  const gk = gkRaw ? String(gkRaw) : ''
  const starters = [...rowsOf('starting'), ...rowsOf('startingMore')]
  const bench = rowsOf('substitutes')
  const wanted = [gk, ...starters.map((r) => r.id), ...bench.map((r) => r.id)].filter(Boolean)
  const wantedKey = wanted.join(',')

  useEffect(() => {
    const need = wanted.filter((id) => !people[id])
    if (!need.length) return
    let off = false
    fetch(`/api/squad-players?where[id][in]=${need.join(',')}&limit=200&depth=0`, {
      credentials: 'include',
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (off || !d) return
        const next = { ...people }
        for (const p of d.docs ?? [])
          next[String(p.id)] = {
            id: String(p.id),
            name: String(p.name),
            position: p.position ?? undefined,
          }
        setPeople(next)
      })
      .catch(() => {})
    return () => {
      off = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantedKey])

  const nameOf = (id: string, typed = '') =>
    id ? (people[id]?.name ?? `Player ${id}`) : typed ? `${typed} (new)` : '(empty)'
  const touch = () => setModified?.(true)
  const setVal = (path: string, value: any) => {
    dispatchFields({ type: 'UPDATE', path, value, valid: true })
    touch()
  }
  const dropRow = (arr: Row['arr'], i: number) => {
    removeFieldRow({ path: arr, rowIndex: i })
    touch()
    setOpen(null)
  }
  const toBench = (id: string) => {
    addFieldRow({
      path: 'substitutes',
      schemaPath: 'substitutes',
      subFieldState: { player: { value: id, initialValue: id, valid: true } },
    })
    touch()
  }
  const close = () => {
    setOpen(null)
    setPick('')
  }

  const moveStarter = (s: Row) => {
    if (pick !== '') {
      const b = bench.find((x) => x.i === Number(pick))
      if (!b || !b.id) return
      setVal(`${s.arr}.${s.i}.player`, b.id)
      setVal(`substitutes.${b.i}.player`, s.id)
    } else {
      dropRow(s.arr, s.i)
      toBench(s.id)
    }
    close()
  }
  const moveGk = () => {
    if (pick !== '') {
      const b = bench.find((x) => x.i === Number(pick))
      if (!b || !b.id) return
      setVal('goalkeeper', b.id)
      setVal(`substitutes.${b.i}.player`, gk)
    } else {
      setVal('goalkeeper', null)
      toBench(gk)
    }
    close()
  }

  const outfieldChoices = bench.filter((b) => b.id && people[b.id]?.position !== 'GK')
  const gkChoices = bench.filter(
    (b) => b.id && (!people[b.id]?.position || people[b.id]?.position === 'GK'),
  )

  return (
    <>
      <div style={box}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 12, opacity: 0.85 }}>
            {matchId
              ? 'Paste a raw team sheet to match squad players and commit atomically.'
              : 'Select a Match above to unlock the Quick Team Sheet Importer.'}
          </span>
          {matchId ? (
            <button type="button" style={btn} onClick={() => setShowImporter((v) => !v)}>
              {showImporter ? 'Hide Team Sheet Importer' : 'Paste Team Sheet'}
            </button>
          ) : null}
        </div>
        {matchId && showImporter ? (
          <div style={{ marginTop: 10 }}>
            <QuickLineupImporter
              matchId={matchId}
              defaultSide={sideVal}
              isAdmin={userIsAdmin}
              onApplied={(result) => {
                if (result?.lineupId && String(docId) !== String(result.lineupId)) {
                  router.push(`/Kaskazini/collections/lineups/${result.lineupId}`)
                } else {
                  window.location.reload()
                }
              }}
            />
          </div>
        ) : null}
      </div>

      {(gk || starters.length > 0 || bench.length > 0) && (
        <div style={box}>
          <div style={{ fontSize: 12, opacity: 0.8 }}>
            Quick edit: click a starting player to move them to the subs or drop them from this
            match squad. Press Save to keep the changes.
          </div>

          <div style={head}>Starting</div>
          {gk ? (
            <div style={{ marginBottom: 4 }}>
              <button
                type="button"
                style={btn}
                onClick={() => (open === 'gk' ? close() : (setOpen('gk'), setPick('')))}
              >
                GK: {nameOf(gk)}
              </button>
              {open === 'gk' && (
                <>
                  <Picker
                    choices={gkChoices}
                    pick={pick}
                    onPickChange={setPick}
                    onGo={moveGk}
                    goLabel={pick !== '' ? 'Move to subs and swap' : 'Move to subs'}
                    nameOf={nameOf}
                  />
                  <button
                    type="button"
                    style={{ ...btn, marginLeft: 6 }}
                    onClick={() => (setVal('goalkeeper', null), close())}
                  >
                    Drop from squad
                  </button>
                </>
              )}
            </div>
          ) : null}
          {starters.map((s) => {
            const k = `${s.arr}.${s.i}`
            return (
              <div key={k} style={{ marginBottom: 4 }}>
      
                <button
                  type="button"
                  style={btn}
                  onClick={() => (open === k ? close() : (setOpen(k), setPick('')))}
                >
                  {nameOf(s.id, s.typed)}
                </button>
                {open === k && (
                  <>
                    {s.id ? (
                      <Picker
                        choices={outfieldChoices}
                        pick={pick}
                        onPickChange={setPick}
                        onGo={() => moveStarter(s)}
                        goLabel={pick !== '' ? 'Move to subs and swap' : 'Move to subs'}
                        nameOf={nameOf}
                      />
                    ) : null}
                    <button
                      type="button"
                      style={{ ...btn, marginLeft: 6 }}
                      onClick={() => dropRow(s.arr, s.i)}
                    >
                      Drop from squad
                    </button>
                  </>
                )}
              </div>
            )
          })}

          <div style={head}>Bench</div>
          {bench.length === 0 ? (
            <div style={{ fontSize: 12, opacity: 0.6 }}>No substitutes yet.</div>
          ) : null}
          {bench.map((b) => (
            <div
              key={`b${b.i}`}
              style={{ marginBottom: 4, display: 'flex', gap: 8, alignItems: 'center' }}
            >
              <span style={{ fontSize: 13 }}>{nameOf(b.id, b.typed)}</span>
              <button type="button" style={btn} onClick={() => dropRow('substitutes', b.i)}>
                Drop from squad
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

