import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

const projectUrl = process.env.SUPABASE_URL
const publicKey = process.env.SUPABASE_PUBLISHABLE_KEY
const localEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
const password = process.env.ADMIN_PASSWORD
const cookieName = 'imbue-admin'
const lifetime = 3600
export const mode =
  projectUrl && publicKey
    ? 'supabase'
    : !projectUrl && !publicKey && !process.env.VERCEL && localEmail && password && password.length >= 12
      ? 'local'
      : 'disabled'

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message)
  }
}
export function apiError(error: unknown) {
  if (error instanceof ApiError)
    return NextResponse.json({ error: error.message }, { status: error.status })
  console.error(
    'IMBUE request failed',
    error instanceof Error ? error.name : 'Database or storage error',
  )
  return NextResponse.json(
    { error: 'Unable to complete your request. Please try again.' },
    { status: 500 },
  )
}

export function verifyOrigin(req: NextRequest) {
  const host = req.headers.get('host')
  const origin = req.headers.get('origin')
  if (
    !host ||
    !origin ||
    !['https://' + host, 'http://' + host].includes(origin) ||
    req.headers.get('sec-fetch-site') === 'cross-site'
  ) {
    throw new ApiError('Please use the admin page on this site.', 403)
  }
}

// Use the same cap even when a proxy forwards the request without Content-Length.
export async function boundedBody(req: NextRequest, limit: number) {
  const tooLarge = new ApiError('Request too large. Upload up to 4 MB of photos at once.', 413)
  if (Number(req.headers.get('content-length')) > limit) throw tooLarge
  const reader = req.body?.getReader()
  if (!reader) throw new ApiError('Empty request.')
  let size = 0
  const chunks: Buffer[] = []
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > limit) {
      await reader.cancel()
      throw tooLarge
    }
    chunks.push(Buffer.from(value))
  }
  return new Response(Buffer.concat(chunks), {
    headers: { 'Content-Type': req.headers.get('content-type') || '' },
  })
}

export async function readJson(req: NextRequest) {
  if (!req.headers.get('content-type')?.startsWith('application/json'))
    throw new ApiError('Invalid request.')
  const request = await boundedBody(req, 8192)
  try {
    const body = await request.json()
    if (!body || typeof body !== 'object') throw new Error()
    return body
  } catch {
    throw new ApiError('Invalid JSON.')
  }
}

// The public key is deliberately used even for writes. Supabase RLS decides permissions.
export function database(token?: string) {
  if (!projectUrl || !publicKey) throw new Error('Missing Supabase configuration')
  return createClient(projectUrl, publicKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      headers: token ? { Authorization: 'Bearer ' + token } : {},
      fetch: (url, opts) => fetch(url, { ...opts, cache: 'no-store' }),
    },
  })
}

type Admin = { db: SupabaseClient | null; email: string }
const invalidSession = () => new ApiError('Please sign in again.', 401)
function equal(left: string, right: string) {
  const digest = (value: string) => createHash('sha256').update(value).digest()
  return timingSafeEqual(digest(left), digest(right))
}
function signLocal(value: string) {
  return createHmac('sha256', password!)
    .update(localEmail + ':' + value)
    .digest('hex')
}

export async function requireAdmin(req: NextRequest): Promise<Admin> {
  const token = req.cookies.get(cookieName)?.value
  if (!token) throw invalidSession()
  if (mode === 'local') {
    const [expiry, nonce, signature] = token.split('.')
    if (Number(expiry) > Date.now() && signature && equal(signature, signLocal(expiry + '.' + nonce))) {
      return { db: null, email: localEmail! }
    }
  }
  if (mode === 'supabase') {
    const db = database(token)
    const {
      data: { user },
    } = await db.auth.getUser(token)
    if (!user?.email) throw invalidSession()
    await allowlisted(db, user.id)
    return { db, email: user.email }
  }
  throw invalidSession()
}
async function allowlisted(db: SupabaseClient, id: string) {
  const { data, error } = await db.from('imbue_admins').select('user_id').eq('user_id', id).maybeSingle()
  if (error) throw error
  if (!data) throw new ApiError('This account cannot manage the catalogue.', 403)
}

function sessionResponse(req: NextRequest, token: string, maxAge: number, email?: string) {
  const response = NextResponse.json({ authenticated: !!token, mode, email })
  response.cookies.set(cookieName, token, {
    path: '/api',
    httpOnly: true,
    sameSite: 'strict',
    maxAge,
    secure:
      !!process.env.VERCEL ||
      req.nextUrl.protocol === 'https:' ||
      req.headers.get('x-forwarded-proto') === 'https',
  })
  return response
}

let failedAttempts = 0
let resetAt = 0
export async function signIn(req: NextRequest) {
  verifyOrigin(req)
  if (mode === 'disabled') throw new ApiError('Administration is not configured.', 503)
  const { email, password: supplied } = await readJson(req)
  const invalid = new ApiError('Check your email and password.', 401)
  if (typeof email !== 'string' || typeof supplied !== 'string' || !supplied) throw invalid
  if (mode === 'supabase') {
    const { data, error } = await database().auth.signInWithPassword({
      email: email.trim(),
      password: supplied,
    })
    if (error?.status === 429) throw new ApiError('Too many attempts. Try again later.', 429)
    if (!data.session) throw invalid
    const { access_token, user, expires_in } = data.session
    await allowlisted(database(access_token), user.id)
    return sessionResponse(req, access_token, Math.min(lifetime, expires_in), user.email)
  }
  if (Date.now() >= resetAt) {
    resetAt = Date.now() + 60000
    failedAttempts = 0
  }
  if (failedAttempts >= 8) throw new ApiError('Too many attempts. Try again in a minute.', 429)
  if (!equal(supplied, password!) || !equal(email.trim().toLowerCase(), localEmail!)) {
    failedAttempts++
    throw invalid
  }
  failedAttempts = 0
  const value = [Date.now() + lifetime * 1000, randomUUID()].join('.')
  return sessionResponse(req, value + '.' + signLocal(value), lifetime, localEmail)
}

export async function signOut(req: NextRequest) {
  verifyOrigin(req)
  const token = req.cookies.get(cookieName)?.value
  if (mode === 'supabase' && token) {
    // No refresh token is ever sent to the browser. Clear its cookie even during an outage.
    await database()
      .auth.admin.signOut(token, 'local')
      .catch(() => {})
  }
  return sessionResponse(req, '', 0)
}
