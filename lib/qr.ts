import { randomBytes, createHash } from "crypto"

const CODE_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz"
const CODE_LENGTH = 8

export function generateQrCode(length = CODE_LENGTH): string {
  const bytes = randomBytes(length)
  let code = ""

  for (let i = 0; i < length; i += 1) {
    code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length]
  }

  return code
}

export function hashIp(ip: string | null): string | null {
  if (!ip) return null
  return createHash("sha256").update(ip).digest("hex")
}

export function extractClientIp(forwardedFor: string | null): string | null {
  if (!forwardedFor) return null
  const first = forwardedFor.split(",")[0]?.trim()
  return first || null
}

