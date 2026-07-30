# Supabase setup

1. Copy `.env.example` to `.env.local`.
2. Set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. In Supabase SQL Editor, run `supabase/schema.sql`.
4. Start app: `pnpm dev`.

## API added

- `POST /api/qr`
  - body: `{ "destinationUrl": "https://example.com", "expiresInHours": 24 }`
  - `expiresInHours` is optional (`null` or omitted means no expiry).
- `GET /q/:code`
  - Redirects to destination and logs scan event.
- `GET /api/qr/:code/analytics`
  - Returns metrics JSON for the QR code.

## UI flow

On the home page:

- Enter destination URL.
- Optional expiration in hours.
- Generate tracked QR.
- Download/copy QR image.
- Open analytics JSON endpoint for the generated code.

