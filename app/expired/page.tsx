import Link from "next/link"

type ExpiredPageProps = {
  searchParams: Promise<{ reason?: string }>
}

export default async function ExpiredPage({ searchParams }: ExpiredPageProps) {
  const { reason } = await searchParams
  const message =
    reason === "not-found"
      ? "Ce QR code n'existe pas ou n'est plus disponible."
      : "Ce QR code a expire ou a ete desactive."

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-background text-foreground">
      <div className="max-w-md text-center space-y-4">
        <h1 className="text-2xl font-semibold">QR code indisponible</h1>
        <p className="text-muted-foreground">{message}</p>
        <Link href="/" className="underline underline-offset-4">
          Retourner au generateur
        </Link>
      </div>
    </main>
  )
}

