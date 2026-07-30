const MAX_EXPIRES_HOURS = 24 * 365

export type CreateQrPayload = {
  destinationUrl?: string
  expiresInHours?: number | null
  code?: string
}

export function normalizeDestinationUrl(raw: string): string {
  const value = raw.trim()
  const url = new URL(value)

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Only http and https URLs are allowed.")
  }

  return url.toString()
}

export function toExpiresAt(expiresInHours: number | null | undefined): string | null {
  if (expiresInHours == null) return null
  if (!Number.isFinite(expiresInHours) || expiresInHours <= 0 || expiresInHours > MAX_EXPIRES_HOURS) {
    throw new Error(`expiresInHours must be between 1 and ${MAX_EXPIRES_HOURS}.`)
  }

  const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000)
  return expiresAt.toISOString()
}

export function normalizeOptionalCode(rawCode: string | undefined): string | null {
  if (!rawCode) return null
  const value = rawCode.trim().toLowerCase()
  if (!/^[a-z0-9]{4,32}$/.test(value)) {
    throw new Error("Invalid code format.")
  }
  return value
}

