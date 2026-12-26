import { localPhoto } from '../../../../lib/server'

export async function GET(_: Request, { params }: { params: Promise<{ filename: string }> }) {
  const bytes = await localPhoto((await params).filename)
  if (!bytes) return new Response(null, { status: 404 })
  return new Response(new Uint8Array(bytes), {
    headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable' },
  })
}
