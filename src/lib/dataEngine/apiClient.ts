/* eslint-disable @typescript-eslint/no-explicit-any */

export interface ApiFetchResult<T = any> {
  ok: boolean
  status: number
  data: T | null
  error: string | null
  aborted?: boolean
}

export async function apiFetch<T = any>(
  url: string,
  init: RequestInit = {},
  opts?: { timeoutMs?: number; onBusy?: (busy: boolean) => void },
): Promise<ApiFetchResult<T>> {
  opts?.onBusy?.(true)
  const controller = !init.signal ? new AbortController() : null
  const timer = controller
    ? setTimeout(() => controller.abort(), opts?.timeoutMs ?? 15_000)
    : null

  try {
    const res = await fetch(url, {
      credentials: 'include',
      ...init,
      ...(controller ? { signal: controller.signal } : {}),
    })
    const data = (await res.json().catch(() => null)) as T | null
    if (!res.ok) {
      const msg = (data as any)?.error || `Request failed (${res.status})`
      return { ok: false, status: res.status, data, error: msg }
    }
    return { ok: true, status: res.status, data, error: null }
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      return { ok: false, status: 0, data: null, error: 'Request cancelled', aborted: true }
    }
    return {
      ok: false,
      status: 0,
      data: null,
      error: err?.message || 'Network error. Please retry.',
    }
  } finally {
    if (timer) clearTimeout(timer)
    opts?.onBusy?.(false)
  }
}
