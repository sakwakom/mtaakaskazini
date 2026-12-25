/**
 * ClientErrorBoundary.tsx (client component)
 * Zero-dependency React Error Boundary protecting high-interaction workspaces (PitchCollector,
 * FilmRoom, MatrixTable, editors, etc.).
 * - Reports sanitized error + component stack + safe context to POST /api/logs/client-error
 * - NEVER clears localStorage or IndexedDB offline queues during crash recovery
 * - Renders a calm recovery UI with 1-click Reset and Reload actions
 */
'use client'
import React from 'react'

export interface ClientErrorBoundaryProps {
  workspace: string
  viewMode?: string
  pendingQueueSize?: number
  fallbackTitle?: string
  children: React.ReactNode
}

interface State {
  hasError: boolean
  errorId: string
}

export class ClientErrorBoundary extends React.Component<ClientErrorBoundaryProps, State> {
  state: State = { hasError: false, errorId: '' }

  static getDerivedStateFromError(): Partial<State> {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    const route = typeof window !== 'undefined' ? window.location.pathname : '/'
    const payload = {
      layer: 'client-crash',
      severity: 'error',
      route,
      workspace: this.props.workspace,
      viewMode: this.props.viewMode ?? '',
      pendingQueueSize: this.props.pendingQueueSize ?? null,
      message: error?.message || error?.name || 'Unhandled client render error',
      componentStack: (info?.componentStack || '').slice(0, 2000),
    }

    try {
      void fetch('/api/logs/client-error', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
      })
        .then((res) => res.json().catch(() => null))
        .then((data: { id?: string } | null) => {
          if (data?.id) {
            this.setState({ errorId: data.id })
          }
        })
        .catch(() => {
          // Never throw inside error boundary reporting
        })
    } catch {
      // Ignore network/serialization failures inside crash boundary
    }
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorId: '' })
  }

  private handleReload = (): void => {
    if (typeof window !== 'undefined') {
      window.location.reload()
    }
  }

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div
        role="alert"
        className="mx-auto my-8 max-w-xl border border-ink bg-white p-6 text-center text-ink"
      >
        <p className="kicker text-accent">Workspace recovery</p>
        <h2 className="headline mb-2 text-3xl">
          {this.props.fallbackTitle || 'This view ran into a problem'}
        </h2>
        <p className="mb-4 text-sm text-neutral-700">
          Your unsynced local work and offline queues have been kept safe. Try resetting this view
          or reloading the page.
        </p>
        {this.state.errorId && (
          <p className="kicker mb-4 text-neutral-500">Ref: {this.state.errorId.slice(0, 8)}</p>
        )}
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={this.handleReset}
            className="kicker bg-ink px-5 py-2.5 text-white hover:bg-accent"
          >
            Reset view
          </button>
          <button
            type="button"
            onClick={this.handleReload}
            className="kicker border border-ink px-5 py-2.5 hover:bg-neutral-100"
          >
            Reload page
          </button>
        </div>
      </div>
    )
  }
}
