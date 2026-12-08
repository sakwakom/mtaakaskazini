'use client'

import React, { useState } from 'react'
import type { DuplicateCandidate, DuplicateConflictPayload } from '@/lib/importer/types'

type Props = {
  conflict: DuplicateConflictPayload | null
  onUseExisting: (candidate: DuplicateCandidate) => void
  onKeepBoth: (distinctName?: string) => void
  onCancel: () => void
}

export function DuplicateConflictModal({
  conflict,
  onUseExisting,
  onKeepBoth,
  onCancel,
}: Props) {
  const [distinctName, setDistinctName] = useState('')
  const [prevConflict, setPrevConflict] = useState<DuplicateConflictPayload | null>(conflict)

  if (conflict !== prevConflict) {
    setPrevConflict(conflict)
    setDistinctName('')
  }

  if (!conflict) return null

  const defaultSuggested =
    conflict.code === 'DUPLICATE_STADIUM'
      ? `${String(conflict.incoming?.name ?? 'Stadium')} (${String(conflict.incoming?.location || conflict.incoming?.county || 'Distinct')})`
      : ''

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Duplicate comparison"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(15, 23, 42, 0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 780,
          maxHeight: '88vh',
          overflowY: 'auto',
          background: '#ffffff',
          color: '#0f172a',
          borderRadius: 10,
          padding: 20,
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.25)',
          border: '1px solid #e2e8f0',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#b45309' }}>
              {conflict.code.replace(/_/g, ' ')}
            </div>
            <h3 style={{ margin: '4px 0 0', fontSize: 18, fontWeight: 700 }}>{conflict.message}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            style={{
              padding: '6px 10px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              background: '#f8fafc',
              cursor: 'pointer',
            }}
          >
            Close
          </button>
        </div>

        {/* Incoming record summary */}
        <div
          style={{
            marginTop: 14,
            padding: 12,
            borderRadius: 8,
            background: '#f1f5f9',
            border: '1px solid #cbd5e1',
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Incoming Record</div>
          <pre style={{ margin: 0, fontSize: 12, whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
            {JSON.stringify(conflict.incoming, null, 2)}
          </pre>
        </div>

        {/* Existing candidates */}
        <div style={{ marginTop: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
            Existing Records ({conflict.candidates.length})
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            {conflict.candidates.map((cand) => (
              <div
                key={String(cand.id)}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  padding: 12,
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                  background: '#ffffff',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>
                    {cand.title}{' '}
                    <span style={{ fontWeight: 500, fontSize: 12, color: '#64748b' }}>
                      {`(ID #${cand.id} \u2022 ${cand.usageCount} recorded)`}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>{cand.subtitle}</div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                    {Object.entries(cand.metadata ?? {})
                      .filter(([, v]) => v !== null && v !== undefined && v !== '')
                      .map(([k, v]) => `${k}: ${String(v)}`)
                      .join(' \u2022 ')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onUseExisting(cand)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 6,
                    border: 'none',
                    background: '#0f172a',
                    color: '#ffffff',
                    fontWeight: 600,
                    fontSize: 12,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Use Existing
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Keep Both option for distinct venues/entities */}
        {conflict.allowKeepBoth && (
          <div
            style={{
              marginTop: 16,
              padding: 12,
              borderRadius: 8,
              background: '#fffbeb',
              border: '1px solid #fcd34d',
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 700, color: '#92400e', marginBottom: 6 }}>
              Different venue or distinct record? Keep both with a clear name:
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                value={distinctName}
                onChange={(e) => setDistinctName(e.target.value)}
                placeholder={defaultSuggested || 'e.g. Vision Stadium (Ngong)'}
                style={{
                  flex: 1,
                  padding: '7px 10px',
                  borderRadius: 6,
                  border: '1px solid #d97706',
                  fontSize: 13,
                }}
              />
              <button
                type="button"
                onClick={() => onKeepBoth((distinctName || defaultSuggested).trim() || undefined)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 6,
                  border: 'none',
                  background: '#b45309',
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: 12,
                  cursor: 'pointer',
                }}
              >
                Keep Both
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
