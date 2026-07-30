import Link from "next/link"
import { notFound } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getQrAnalytics } from "@/lib/qr-analytics"

type AnalyticsPageProps = {
  params: Promise<{ code: string }>
}

function formatDate(value: string | null) {
  if (!value) return "Aucune expiration"
  return new Date(value).toLocaleString()
}

export default async function AnalyticsPage({ params }: AnalyticsPageProps) {
  const { code } = await params
  const analytics = await getQrAnalytics(code)

  if (!analytics) {
    notFound()
  }

  const days = Object.entries(analytics.metrics.scansByDay).sort((a, b) => b[0].localeCompare(a[0]))

  return (
    <main className="min-h-screen bg-background p-4 text-foreground md:p-8">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold">Analytics QR {analytics.qrCode.code}</h1>
            <p className="text-sm text-muted-foreground break-all">{analytics.qrCode.destinationUrl}</p>
          </div>
          <Badge variant={analytics.qrCode.isActive ? "default" : "destructive"}>
            {analytics.qrCode.isActive ? "Actif" : "Inactif"}
          </Badge>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Scans Totaux</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-semibold">{analytics.metrics.totalScans}</CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Visiteurs Uniques</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-semibold">{analytics.metrics.uniqueVisitors}</CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">7 Derniers Jours</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-semibold">{analytics.metrics.scansLast7Days}</CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">30 Derniers Jours</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-semibold">{analytics.metrics.scansLast30Days}</CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Informations QR</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p>Creation: {formatDate(analytics.qrCode.createdAt)}</p>
            <p>Expiration: {formatDate(analytics.qrCode.expiresAt)}</p>
            <p className="break-all">Lien: {analytics.qrCode.destinationUrl}</p>
          </CardContent>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Top Pays</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {analytics.metrics.topCountries.length === 0 ? (
                <p className="text-muted-foreground">Aucune donnee.</p>
              ) : (
                analytics.metrics.topCountries.map((entry) => (
                  <p key={entry.country}>
                    {entry.country}: {entry.count}
                  </p>
                ))
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Scans Par Jour</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {days.length === 0 ? (
                <p className="text-muted-foreground">Aucune donnee.</p>
              ) : (
                days.map(([day, count]) => (
                  <p key={day}>
                    {day}: {count}
                  </p>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Scans Recents</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Pays</TableHead>
                  <TableHead>User Agent</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {analytics.metrics.recentScans.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-muted-foreground">
                      Aucun scan pour le moment.
                    </TableCell>
                  </TableRow>
                ) : (
                  analytics.metrics.recentScans.map((scan) => (
                    <TableRow key={`${scan.scannedAt}-${scan.userAgent ?? "unknown"}`}>
                      <TableCell>{formatDate(scan.scannedAt)}</TableCell>
                      <TableCell>{scan.country || "unknown"}</TableCell>
                      <TableCell className="max-w-[420px] truncate">{scan.userAgent || "unknown"}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="text-sm">
          <Link href="/" className="underline underline-offset-4">
            Retour au generateur
          </Link>
        </div>
      </div>
    </main>
  )
}

