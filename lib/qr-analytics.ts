import { getSupabaseClient } from "@/lib/supabase"

export type QrAnalyticsResult = {
  qrCode: {
    code: string
    destinationUrl: string
    createdAt: string
    expiresAt: string | null
    isActive: boolean
  }
  metrics: {
    totalScans: number
    uniqueVisitors: number
    scansLast7Days: number
    scansLast30Days: number
    scansByDay: Record<string, number>
    topUserAgents: Array<{ label: string; count: number }>
    topCountries: Array<{ country: string; count: number }>
    recentScans: Array<{ scannedAt: string; country: string | null; userAgent: string | null }>
  }
}

function toDayKey(date: string) {
  return date.slice(0, 10)
}

export async function getQrAnalytics(code: string): Promise<QrAnalyticsResult | null> {
  const supabase = getSupabaseClient()

  const { data: qrCode, error } = await supabase
    .from("qr_codes")
    .select("id, code, destination_url, created_at, expires_at, is_active")
    .eq("code", code)
    .maybeSingle()

  if (error || !qrCode) {
    return null
  }

  const { data: scans, error: scansError } = await supabase
    .from("qr_scans")
    .select("scanned_at, ip_hash, user_agent, country")
    .eq("qr_code_id", qrCode.id)
    .order("scanned_at", { ascending: false })
    .limit(5000)

  if (scansError) {
    throw new Error(scansError.message)
  }

  const scanRows = scans ?? []
  const now = Date.now()
  const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000
  const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000

  const scansByDay: Record<string, number> = {}
  const userAgentCount: Record<string, number> = {}
  const countryCount: Record<string, number> = {}
  const uniqueVisitors = new Set<string>()
  let scansLast7Days = 0
  let scansLast30Days = 0

  for (const scan of scanRows) {
    const scannedAt = new Date(scan.scanned_at).getTime()
    const dayKey = toDayKey(scan.scanned_at)
    scansByDay[dayKey] = (scansByDay[dayKey] ?? 0) + 1

    if (scan.ip_hash) uniqueVisitors.add(scan.ip_hash)
    if (scannedAt >= sevenDaysAgo) scansLast7Days += 1
    if (scannedAt >= thirtyDaysAgo) scansLast30Days += 1

    const userAgentKey = scan.user_agent?.slice(0, 80) || "unknown"
    userAgentCount[userAgentKey] = (userAgentCount[userAgentKey] ?? 0) + 1

    const countryKey = scan.country || "unknown"
    countryCount[countryKey] = (countryCount[countryKey] ?? 0) + 1
  }

  const topUserAgents = Object.entries(userAgentCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([label, count]) => ({ label, count }))

  const topCountries = Object.entries(countryCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([country, count]) => ({ country, count }))

  const recentScans = scanRows.slice(0, 10).map((scan) => ({
    scannedAt: scan.scanned_at,
    country: scan.country,
    userAgent: scan.user_agent,
  }))

  return {
    qrCode: {
      code: qrCode.code,
      destinationUrl: qrCode.destination_url,
      createdAt: qrCode.created_at,
      expiresAt: qrCode.expires_at,
      isActive: qrCode.is_active,
    },
    metrics: {
      totalScans: scanRows.length,
      uniqueVisitors: uniqueVisitors.size,
      scansLast7Days,
      scansLast30Days,
      scansByDay,
      topUserAgents,
      topCountries,
      recentScans,
    },
  }
}

