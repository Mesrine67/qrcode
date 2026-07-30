import { NextRequest, NextResponse } from "next/server"
import { getQrAnalytics } from "@/lib/qr-analytics"

type Params = { params: Promise<{ code: string }> }

export async function GET(_request: NextRequest, { params }: Params) {
  const { code } = await params
  const analytics = await getQrAnalytics(code)

  if (!analytics) {
    return NextResponse.json({ error: "QR code not found." }, { status: 404 })
  }

  return NextResponse.json(analytics)
}
