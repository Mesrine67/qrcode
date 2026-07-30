"use client"

import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import { toBlob, toPng } from "html-to-image"
import { Download, Copy, Check, Share2, Image as ImageIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ButtonGroup, ButtonGroupSeparator } from "@/components/ui/button-group"
import { Checkbox } from "@/components/ui/checkbox"
import { Combobox } from "@/components/ui/combobox"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { notify } from "@/lib/notify"

type QrStyleVariant = "corner-icons" | "center-logo"

const QR_BACKGROUND_COLOR = "#fff6dc"
const QR_DOT_COLOR = "#111827"
const CENTER_LOGO = "/images/pikachu-icon.jpg"
const QR_RENDER_SIZE = 240
const QR_MARGIN = 8
const CENTER_LOGO_SIZE = 0.38
const SOCIAL_CENTER_ICON_BASE_SIZE = 0.2
const SOCIAL_ICON_OPTIONS = [
  { value: "facebook", label: "Facebook", image: "https://cdn.simpleicons.org/facebook/1877F2" },
  { value: "instagram", label: "Instagram", image: "https://cdn.simpleicons.org/instagram/E4405F" },
  { value: "x", label: "X (Twitter)", image: "https://cdn.simpleicons.org/x/000000" },
  { value: "tiktok", label: "TikTok", image: "https://cdn.simpleicons.org/tiktok/000000" },
  { value: "youtube", label: "YouTube", image: "https://cdn.simpleicons.org/youtube/FF0000" },
  { value: "linkedin", label: "LinkedIn", image: "https://cdn.simpleicons.org/linkedin/0A66C2" },
  { value: "snapchat", label: "Snapchat", image: "https://cdn.simpleicons.org/snapchat/FFFC00" },
] as const

const SOCIAL_CENTER_ICON_SCALE: Record<(typeof SOCIAL_ICON_OPTIONS)[number]["value"], number> = {
  facebook: 1.04,
  instagram: 0.98,
  x: 1.08,
  tiktok: 1.08,
  youtube: 0.96,
  linkedin: 0.97,
  snapchat: 1.12,
}

type QrPreviewResponse = {
  code?: string
  shortUrl?: string
  expiresAt?: string | null
  error?: string
}

function parseExpiresHours(value: string): number | null {
  if (value.trim() === "") return null
  return Number.parseInt(value, 10)
}

export function QRGenerator() {
  const [destinationUrl, setDestinationUrl] = useState("https://farms-pokemon.vercel.app")
  const [expiresInHours, setExpiresInHours] = useState("")
  const [qrStyleVariant, setQrStyleVariant] = useState<QrStyleVariant>("corner-icons")
  const [useSocialCenterIcon, setUseSocialCenterIcon] = useState(false)
  const [selectedSocialIcon, setSelectedSocialIcon] = useState<string>("facebook")
  const [showTopBannerText, setShowTopBannerText] = useState(true)
  const [topBannerText, setTopBannerText] = useState("Distributeurs \u00E0 carte\nPok\u00E9mon")
  const [showBottomBannerText, setShowBottomBannerText] = useState(true)
  const [bottomBannerText, setBottomBannerText] = useState("Rejoignez-nous")

  const [draftCode, setDraftCode] = useState<string | null>(null)
  const [draftShortUrl, setDraftShortUrl] = useState<string | null>(null)
  const [draftExpiresAt, setDraftExpiresAt] = useState<string | null>(null)

  const [isPreviewing, setIsPreviewing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isSaved, setIsSaved] = useState(false)
  const [copied, setCopied] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [preferShareOnMobile, setPreferShareOnMobile] = useState(false)

  const posterRef = useRef<HTMLDivElement>(null)
  const qrMountRef = useRef<HTMLDivElement>(null)

  const analyticsPagePath = useMemo(() => {
    if (!draftCode || !isSaved) return null
    return `/analytics/${draftCode}`
  }, [draftCode, isSaved])

  useEffect(() => {
    let isMounted = true

    const run = async () => {
      const mount = qrMountRef.current
      if (!mount) return

      const qrData = draftShortUrl || "https://example.com"
      const { default: QRCodeStyling } = await import("qr-code-styling")
      if (!isMounted) return

      const isCenterLogoMode = qrStyleVariant === "center-logo"
      const socialIconUrl = SOCIAL_ICON_OPTIONS.find((option) => option.value === selectedSocialIcon)?.image
      const centerImage = useSocialCenterIcon ? socialIconUrl : isCenterLogoMode ? CENTER_LOGO : undefined
      const socialIconSize =
        SOCIAL_CENTER_ICON_BASE_SIZE * (SOCIAL_CENTER_ICON_SCALE[selectedSocialIcon as keyof typeof SOCIAL_CENTER_ICON_SCALE] ?? 1)
      const centerImageSize = useSocialCenterIcon ? socialIconSize : isCenterLogoMode ? CENTER_LOGO_SIZE : 0.2
      const qr = new QRCodeStyling({
        width: QR_RENDER_SIZE,
        height: QR_RENDER_SIZE,
        type: "svg",
        data: qrData,
        image: centerImage,
        margin: QR_MARGIN,
        qrOptions: { errorCorrectionLevel: "H" },
        imageOptions: {
          crossOrigin: "anonymous",
          hideBackgroundDots: true,
          imageSize: centerImage ? centerImageSize : 0.2,
          margin: centerImage ? 6 : 10,
          saveAsBlob: true,
        },
        backgroundOptions: { color: QR_BACKGROUND_COLOR },
        dotsOptions: {
          color: QR_DOT_COLOR,
          type: "rounded",
          roundSize: false,
        },
        cornersSquareOptions: {
          color: QR_DOT_COLOR,
          type: "extra-rounded",
        },
        cornersDotOptions: {
          color: QR_DOT_COLOR,
          type: "dot",
        },
      })

      mount.innerHTML = ""
      qr.append(mount)
    }

    run()
    return () => {
      isMounted = false
    }
  }, [draftShortUrl, qrStyleVariant, selectedSocialIcon, useSocialCenterIcon])

  useEffect(() => {
    if (typeof window === "undefined") return

    const media = window.matchMedia("(max-width: 768px)")
    const syncMode = () => {
      const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function"
      setPreferShareOnMobile(media.matches && canShare)
    }

    syncMode()
    media.addEventListener("change", syncMode)
    return () => media.removeEventListener("change", syncMode)
  }, [])

  const resetDraft = () => {
    setDraftCode(null)
    setDraftShortUrl(null)
    setDraftExpiresAt(null)
    setIsSaved(false)
    setCopied(false)
    setErrorMessage(null)
  }

  const handleGeneratePreview = async () => {
    setIsPreviewing(true)
    setErrorMessage(null)

    const parsedExpiresInHours = parseExpiresHours(expiresInHours)

    try {
      const response = await fetch("/api/qr/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destinationUrl,
          expiresInHours: parsedExpiresInHours,
        }),
      })

      const json = (await response.json()) as QrPreviewResponse
      if (!response.ok || !json.code || !json.shortUrl) {
        const message = json.error || "Impossible de generer l'apercu du QR."
        setErrorMessage(message)
        notify.error(message)
        return
      }

      setDraftCode(json.code)
      setDraftShortUrl(json.shortUrl)
      setDraftExpiresAt(json.expiresAt || null)
      setIsSaved(false)
      notify.success("Apercu pret. Clique sur Enregistrer pour publier.")
    } catch {
      const message = "Erreur reseau pendant la generation."
      setErrorMessage(message)
      notify.error(message)
    } finally {
      setIsPreviewing(false)
    }
  }

  const handleSaveQr = async () => {
    if (!draftCode) return
    setIsSaving(true)
    setErrorMessage(null)

    try {
      const response = await fetch("/api/qr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destinationUrl,
          expiresInHours: parseExpiresHours(expiresInHours),
          code: draftCode,
        }),
      })

      const json = (await response.json()) as QrPreviewResponse
      if (!response.ok || !json.code || !json.shortUrl) {
        const message = json.error || "Impossible d'enregistrer le QR."
        setErrorMessage(message)
        notify.error(message)
        return
      }

      const codeChanged = json.code !== draftCode
      setDraftCode(json.code)
      setDraftShortUrl(json.shortUrl)
      setDraftExpiresAt(json.expiresAt || null)
      setIsSaved(true)
      notify.success("QR enregistre avec succes.")
      if (codeChanged) {
        notify.info("Le code a ete ajuste pour eviter un doublon.")
      }
    } catch {
      const message = "Erreur reseau pendant l'enregistrement."
      setErrorMessage(message)
      notify.error(message)
    } finally {
      setIsSaving(false)
    }
  }

  const renderPosterAsBlob = async (): Promise<Blob | null> => {
    if (!posterRef.current) return null

    try {
      const exportOptions = {
        cacheBust: true,
        pixelRatio: 3,
        backgroundColor: "#ffdb4d",
        skipFonts: true,
      } as const

      const blob = await toBlob(posterRef.current, exportOptions)
      if (blob) return blob

      const dataUrl = await toPng(posterRef.current, exportOptions)
      const response = await fetch(dataUrl)
      if (!response.ok) return null
      return await response.blob()
    } catch {
      return null
    }
  }

  const canExport = Boolean(draftShortUrl && isSaved)

  const downloadBlobFile = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob)
    try {
      const link = document.createElement("a")
      link.download = filename
      link.href = url
      link.click()
      notify.success("PNG telecharge.")
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  const downloadQR = async () => {
    if (!canExport) return
    const blob = await renderPosterAsBlob()
    if (!blob) {
      notify.error("Impossible de preparer le fichier PNG.")
      return
    }

    const filename = `qrcode-${draftCode || "tracked"}.png`

    if (preferShareOnMobile) {
      const file = new File([blob], filename, { type: "image/png" })
      const canShareFile =
        typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })

      if (canShareFile) {
        try {
          await navigator.share({
            files: [file],
            title: "QR code",
            text: draftShortUrl || undefined,
          })
          notify.success("Ouverture du menu de partage.")
          return
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") {
            return
          }
        }
      }
    }

    downloadBlobFile(blob, filename)
  }

  const copyQR = async () => {
    if (!canExport) return
    const blob = await renderPosterAsBlob()
    if (!blob) {
      notify.error("Impossible de copier l'image.")
      return
    }

    if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
      notify.error("Copie image non supportee sur ce navigateur. Utilise Partager PNG.")
      return
    }

    try {
      const clipboardItem = new ClipboardItem({ "image/png": Promise.resolve(blob) })
      await navigator.clipboard.write([clipboardItem])
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
      notify.success("QR copie dans le presse-papiers.")
    } catch {
      notify.error("Impossible de copier l'image ici. Utilise Partager PNG.")
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">QR Code Generator</h1>
          <p className="text-muted-foreground">Entrez une URL pour preparer un QR, puis enregistrez-le.</p>
        </div>
        <Card className="border-border bg-card">
          <CardContent className="p-6 space-y-6">
            <Input
              type="text"
              placeholder="https://example.com"
              value={destinationUrl}
              onChange={(e) => {
                setDestinationUrl(e.target.value)
                resetDraft()
              }}
              className="bg-secondary border-border text-foreground placeholder:text-muted-foreground"
            />
            <Input
              type="number"
              min={1}
              max={8760}
              placeholder="Expiration (heures) - vide = pas d'expiration"
              value={expiresInHours}
              onChange={(e) => {
                setExpiresInHours(e.target.value)
                resetDraft()
              }}
              className="bg-secondary border-border text-foreground placeholder:text-muted-foreground"
            />
            <Button
              onClick={handleGeneratePreview}
              className="w-full"
              disabled={isPreviewing || !destinationUrl.trim()}
            >
              {isPreviewing ? "Generation..." : "Generer un QR tracke"}
            </Button>
            <div className="space-y-3 rounded-md border border-border p-3">
              <label className="flex items-center gap-3 text-sm font-medium">
                <Checkbox
                  checked={useSocialCenterIcon}
                  onCheckedChange={(checked) => setUseSocialCenterIcon(Boolean(checked))}
                />
                Utiliser une icone reseau social au centre
              </label>
              {useSocialCenterIcon && (
                <Combobox
                  items={SOCIAL_ICON_OPTIONS.map((option) => ({
                    value: option.value,
                    label: option.label,
                  }))}
                  value={selectedSocialIcon}
                  onValueChange={setSelectedSocialIcon}
                  placeholder="Choisir un reseau social"
                  searchPlaceholder="Rechercher un reseau..."
                  emptyText="Aucun reseau trouve."
                />
              )}
            </div>
            <div className="space-y-3 rounded-md border border-border p-3">
              <label className="flex items-center gap-3 text-sm font-medium">
                <Checkbox
                  checked={showTopBannerText}
                  onCheckedChange={(checked) => setShowTopBannerText(Boolean(checked))}
                />
                Afficher le texte du haut
              </label>
              <Input
                type="text"
                value={topBannerText}
                onChange={(e) => setTopBannerText(e.target.value)}
                placeholder="Texte du haut"
                className="bg-secondary border-border text-foreground placeholder:text-muted-foreground"
              />
            </div>
            <div className="space-y-3 rounded-md border border-border p-3">
              <label className="flex items-center gap-3 text-sm font-medium">
                <Checkbox
                  checked={showBottomBannerText}
                  onCheckedChange={(checked) => setShowBottomBannerText(Boolean(checked))}
                />
                Afficher le texte du bas
              </label>
              <Input
                type="text"
                value={bottomBannerText}
                onChange={(e) => setBottomBannerText(e.target.value)}
                placeholder="Texte du bas"
                className="bg-secondary border-border text-foreground placeholder:text-muted-foreground"
              />
            </div>

            <ButtonGroup className="w-full" aria-label="Style du QR code">
              <Button
                type="button"
                variant={qrStyleVariant === "corner-icons" ? "default" : "secondary"}
                className="flex-1"
                onClick={() => setQrStyleVariant("corner-icons")}
              >
                Coins
              </Button>
              <ButtonGroupSeparator />
              <Button
                type="button"
                variant={qrStyleVariant === "center-logo" ? "default" : "secondary"}
                className="flex-1"
                onClick={() => setQrStyleVariant("center-logo")}
              >
                Centre
              </Button>
            </ButtonGroup>

            <div
              ref={posterRef}
              className="relative overflow-hidden rounded-[28px] border-2 border-yellow-200/70 bg-[#ffdb4d] p-5 shadow-[0_10px_40px_rgba(245,158,11,0.35)]"
            >
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-55"
                style={{
                  backgroundImage: "radial-gradient(#111827 1.2px, transparent 1.2px)",
                  backgroundSize: "15px 15px",
                }}
              />
              <div className="relative z-10 grid grid-cols-[58px_minmax(0,1fr)_58px] grid-rows-[58px_282px_58px] items-center gap-y-3 gap-x-3">
                {qrStyleVariant === "corner-icons" ? (
                  <img
                    src="/images/pokeball-icon.jpg"
                    alt=""
                    className="size-[58px] shrink-0 justify-self-start rounded-full border-2 border-black bg-[#fff6dc] p-1 object-contain"
                    crossOrigin="anonymous"
                  />
                ) : (
                  <div aria-hidden="true" />
                )}
                <div className="min-w-0 flex items-center justify-center">
                  {showTopBannerText ? (
                    <p className="w-full rounded-[22px] bg-[#111827] px-4 py-2 text-center text-sm font-bold leading-tight text-yellow-200 sm:text-[15px] whitespace-pre-line">
                      {topBannerText}
                    </p>
                  ) : (
                    <div aria-hidden="true" className="h-[52px] w-full" />
                  )}
                </div>
                {qrStyleVariant === "corner-icons" ? (
                  <img
                    src="/images/pikachu-icon.jpg"
                    alt=""
                    className="size-[58px] shrink-0 justify-self-end rounded-full border-2 border-black bg-[#fff6dc] p-1 object-contain"
                    crossOrigin="anonymous"
                  />
                ) : (
                  <div aria-hidden="true" />
                )}
                <div className="col-span-3 flex size-[282px] items-center justify-center justify-self-center rounded-[30px] border-4 border-black bg-[#fff6dc] p-3">
                  <div ref={qrMountRef} className="size-[240px] shrink-0 rounded-[14px] bg-[#fff6dc]" />
                </div>
                {qrStyleVariant === "corner-icons" ? (
                  <img
                    src="/images/pokeball-icon.jpg"
                    alt=""
                    className="size-[58px] shrink-0 justify-self-start rounded-full border-2 border-black bg-[#fff6dc] p-1 object-contain"
                    crossOrigin="anonymous"
                  />
                ) : (
                  <div aria-hidden="true" />
                )}

                {showBottomBannerText ? (
                  <p className="w-full rounded-[22px] bg-[#111827] px-4 py-2 text-center text-[15px] font-semibold leading-[1.15] text-yellow-200 whitespace-pre-line">
                    {bottomBannerText}
                  </p>
                ) : (
                  <div aria-hidden="true" className="h-[42px] w-full" />
                )}

                {qrStyleVariant === "corner-icons" ? (
                  <img
                    src="/images/pikachu-icon.jpg"
                    alt=""
                    className="size-[58px] shrink-0 justify-self-end rounded-full border-2 border-black bg-[#fff6dc] p-1 object-contain"
                    crossOrigin="anonymous"
                  />
                ) : (
                  <div aria-hidden="true" />
                )}
              </div>
            </div>

            {draftShortUrl && (
              <div className="rounded-md border border-border p-3 text-sm space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium">Statut</p>
                  <Badge variant={isSaved ? "default" : "secondary"}>
                    {isSaved ? "Enregistre" : "Apercu"}
                  </Badge>
                </div>
                <p>
                  <span className="font-medium">Lien court:</span>{" "}
                  <a href={draftShortUrl} target="_blank" rel="noreferrer" className="underline break-all">
                    {draftShortUrl}
                  </a>
                </p>
                {draftExpiresAt && (
                  <p>
                    <span className="font-medium">Expire le:</span>{" "}
                    {new Date(draftExpiresAt).toLocaleString()}
                  </p>
                )}
                {analyticsPagePath && (
                  <p>
                    <span className="font-medium">Analytics:</span>{" "}
                    <Link href={analyticsPagePath} className="underline">
                      {analyticsPagePath}
                    </Link>
                  </p>
                )}
              </div>
            )}

            {errorMessage && <p className="text-sm text-red-500">{errorMessage}</p>}

            <Button
              onClick={handleSaveQr}
              className="w-full"
              disabled={!draftCode || isSaving || isSaved}
            >
              {isSaving ? "Enregistrement..." : isSaved ? "Enregistre" : "Enregistrer"}
            </Button>

            {isSaved && (
              preferShareOnMobile ? (
                <div className="space-y-3">
                  <Button onClick={downloadQR} className="h-12 w-full text-base">
                    <Share2 className="mr-2 h-4 w-4" />
                    Partager PNG
                  </Button>
                  <Button onClick={copyQR} variant="secondary" className="h-11 w-full">
                    {copied ? (
                      <>
                        <Check className="mr-2 h-4 w-4" />
                        Image copiee
                      </>
                    ) : (
                      <>
                        <ImageIcon className="mr-2 h-4 w-4" />
                        Copier image
                      </>
                    )}
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Button onClick={downloadQR} className="h-11 sm:h-10" variant="secondary">
                    <Download className="mr-2 h-4 w-4" />
                    Download PNG
                  </Button>
                  <Button onClick={copyQR} variant="secondary" className="h-11 sm:h-10">
                    {copied ? (
                      <>
                        <Check className="mr-2 h-4 w-4" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="mr-2 h-4 w-4" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
              )
            )}
          </CardContent>
        </Card>
        <p className="text-center text-sm text-muted-foreground">
          Genere un apercu, enregistre-le, puis telecharge le PNG.
        </p>
      </div>
    </div>
  )
}
