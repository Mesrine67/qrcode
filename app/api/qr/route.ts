import { NextRequest, NextResponse } from "next/server"
import { generateQrCode } from "@/lib/qr"
import { getSupabaseClient } from "@/lib/supabase"
import {
  CreateQrPayload,
  normalizeDestinationUrl,
  normalizeOptionalCode,
  toExpiresAt,
} from "@/lib/qr-request"

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as CreateQrPayload
    const destinationUrl = body.destinationUrl
    if (!destinationUrl) {
      return NextResponse.json({ error: "destinationUrl is required." }, { status: 400 })
    }

    const normalizedUrl = normalizeDestinationUrl(destinationUrl)
    const expiresAt = toExpiresAt(body.expiresInHours)
    const preferredCode = normalizeOptionalCode(body.code)
    const supabase = getSupabaseClient()

    for (let attempt = 0; attempt < 7; attempt += 1) {
      const code = attempt === 0 && preferredCode ? preferredCode : generateQrCode()
      const { error } = await supabase.from("qr_codes").insert({
        code,
        destination_url: normalizedUrl,
        expires_at: expiresAt,
      })

      if (!error) {
        const origin = new URL(request.url).origin
        return NextResponse.json({
          code,
          shortUrl: `${origin}/q/${code}`,
          expiresAt,
        })
      }

      const duplicateCode = error.code === "23505"
      if (!duplicateCode) {
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      if (preferredCode && attempt === 0) {
        continue
      }
    }

    return NextResponse.json({ error: "Unable to generate unique code." }, { status: 500 })
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    return NextResponse.json({ error: "Unexpected error." }, { status: 500 })
  }
}
