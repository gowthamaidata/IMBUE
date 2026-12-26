import { NextRequest, NextResponse } from 'next/server'
import {
  ApiError,
  apiError,
  boundedBody,
  readJson,
  requireAdmin,
  verifyOrigin,
} from '../../../lib/server-auth'
import { deleteProduct, getProducts, saveProduct } from '../../../lib/server'

export async function GET() {
  try {
    return NextResponse.json(
      { products: await getProducts() },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (error) {
    return apiError(error)
  }
}

async function save(req: NextRequest) {
  try {
    verifyOrigin(req)
    const { db } = await requireAdmin(req)
    const body = await boundedBody(req, 4_400_000)
    const form = await body.formData().catch(() => {
      throw new ApiError('Invalid submission.')
    })
    return NextResponse.json({ product: await saveProduct(db, form, req.method === 'POST') })
  } catch (error) {
    return apiError(error)
  }
}
export { save as POST, save as PUT }

export async function DELETE(req: NextRequest) {
  try {
    verifyOrigin(req)
    const { db } = await requireAdmin(req)
    await deleteProduct(db, (await readJson(req)).id)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return apiError(error)
  }
}
