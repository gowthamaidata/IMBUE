import type { Product } from '../../lib/types'

export type Session = {
  authenticated: boolean
  email?: string
  mode: 'local' | 'supabase' | 'disabled'
}

export class RequestError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

export function message(error: unknown) {
  return error instanceof RequestError ? error.message : 'Check your connection and try again.'
}

async function request<T>(url: string, method = 'GET', payload?: object): Promise<T> {
  const multipart = payload instanceof FormData
  const response = await fetch(url, {
    method,
    cache: 'no-store',
    credentials: 'same-origin',
    headers: payload && !multipart ? { 'Content-Type': 'application/json' } : undefined,
    body: multipart ? payload : JSON.stringify(payload),
  })
  const result = await response.json().catch(() => null)
  if (!response.ok || !result) {
    const fallback =
      response.status === 413 ? 'Choose smaller images and try again.' : 'The request failed. Try again.'
    throw new RequestError(response.status, result?.error || fallback)
  }
  return result
}

export const session = () => request<Session>('/api/admin/session')
export const signIn = (email: string, password: string) =>
  request<Session>('/api/admin/session', 'POST', { email, password })
export const signOut = () => request<Session>('/api/admin/session', 'DELETE')
export const listProducts = () => request<{ products: Product[] }>('/api/products')
export const saveProduct = (body: FormData, existing: boolean) =>
  request<{ product: Product }>('/api/products', existing ? 'PUT' : 'POST', body)
export const deleteProduct = (id: string) => request<{ ok: boolean }>('/api/products', 'DELETE', { id })
