import { NextRequest, NextResponse } from "next/server"
import { generateQrCode } from "@/lib/qr"
import { CreateQrPayload, normalizeDestinationUrl, toExpiresAt } from "@/lib/qr-request"

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as CreateQrPayload
    const destinationUrl = body.destinationUrl

    if (!destinationUrl) {
      return NextResponse.json({ error: "destinationUrl is required." }, { status: 400 })
    }

    normalizeDestinationUrl(destinationUrl)
    const expiresAt = toExpiresAt(body.expiresInHours)
    const code = generateQrCode()
    const origin = new URL(request.url).origin

    return NextResponse.json({
      code,
      shortUrl: `${origin}/q/${code}`,
      expiresAt,
    })
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    return NextResponse.json({ error: "Unexpected error." }, { status: 500 })
  }
}

