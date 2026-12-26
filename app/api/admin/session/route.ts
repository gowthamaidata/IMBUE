import { NextRequest, NextResponse } from 'next/server'
import { ApiError, apiError, mode, requireAdmin, signIn, signOut } from '../../../../lib/server-auth'

export async function GET(req: NextRequest) {
  try {
    const { email } = await requireAdmin(req)
    return NextResponse.json({ authenticated: true, mode, email })
  } catch (error) {
    if (error instanceof ApiError && [401, 403].includes(error.status)) {
      return NextResponse.json({ authenticated: false, mode })
    }
    return apiError(error)
  }
}
export async function POST(req: NextRequest) {
  try {
    return await signIn(req)
  } catch (error) {
    return apiError(error)
  }
}
export async function DELETE(req: NextRequest) {
  try {
    return await signOut(req)
  } catch (error) {
    return apiError(error)
  }
}
