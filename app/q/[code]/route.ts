import { NextRequest, NextResponse } from "next/server"
import { extractClientIp, hashIp } from "@/lib/qr"
import { getSupabaseClient } from "@/lib/supabase"

type Params = {
  params: Promise<{ code: string }>
}

export async function GET(request: NextRequest, { params }: Params) {
  const { code } = await params
  const supabase = getSupabaseClient()

  const { data: qrCode, error } = await supabase
    .from("qr_codes")
    .select("id, destination_url, is_active, expires_at")
    .eq("code", code)
    .maybeSingle()

  if (error || !qrCode) {
    return NextResponse.redirect(new URL("/expired?reason=not-found", request.url), { status: 302 })
  }

  const now = Date.now()
  const expiresAt = qrCode.expires_at ? new Date(qrCode.expires_at).getTime() : null
  const isExpired = expiresAt !== null && expiresAt <= now

  if (!qrCode.is_active || isExpired) {
    return NextResponse.redirect(new URL("/expired?reason=expired", request.url), { status: 302 })
  }

  const forwardedFor = request.headers.get("x-forwarded-for")
  const ip = extractClientIp(forwardedFor)
  const userAgent = request.headers.get("user-agent")
  const referer = request.headers.get("referer")
  const country =
    request.headers.get("x-vercel-ip-country") ??
    request.headers.get("cf-ipcountry") ??
    request.headers.get("x-country-code")

  await supabase.from("qr_scans").insert({
    qr_code_id: qrCode.id,
    ip_hash: hashIp(ip),
    user_agent: userAgent,
    referer,
    country,
  })

  return NextResponse.redirect(qrCode.destination_url, { status: 302 })
}

