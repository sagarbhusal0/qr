"use client"

import type React from "react"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Upload, ExternalLink, Copy, CheckCircle2, XCircle } from "lucide-react"
import jsQR from "jsqr"

interface ParsedQRData {
  type: string
  rawData: string
  parsedData?: Record<string, string>
  icon?: string
}

function parseQRData(data: string): ParsedQRData {
  const result: ParsedQRData = {
    type: "Text",
    rawData: data,
  }

  // URL Detection
  if (data.match(/^https?:\/\//i)) {
    result.type = "URL"
    result.icon = "🌐"
    return result
  }

  // Email Detection
  if (data.startsWith("mailto:") || data.startsWith("MATMSG:")) {
    result.type = "Email"
    result.icon = "📧"
    if (data.startsWith("MATMSG:")) {
      const email = data.match(/TO:([^;]+)/)?.[1]
      const subject = data.match(/SUB:([^;]+)/)?.[1]
      const body = data.match(/BODY:([^;]+)/)?.[1]
      result.parsedData = { email: email || "", subject: subject || "", body: body || "" }
    } else {
      result.parsedData = { email: data.replace("mailto:", "") }
    }
    return result
  }

  // Phone Detection
  if (data.startsWith("tel:") || data.startsWith("TEL:")) {
    result.type = "Phone Number"
    result.icon = "📞"
    result.parsedData = { phone: data.replace(/^(tel:|TEL:)/i, "") }
    return result
  }

  // SMS Detection
  if (data.startsWith("sms:") || data.startsWith("SMSTO:")) {
    result.type = "SMS"
    result.icon = "💬"
    const match = data.match(/^(sms:|SMSTO:)([^:?]+)(?::(.+))?/i)
    if (match) {
      result.parsedData = { phone: match[2], message: match[3] || "" }
    }
    return result
  }

  // WiFi Detection
  if (data.startsWith("WIFI:")) {
    result.type = "WiFi Network"
    result.icon = "📶"
    const ssid = data.match(/S:([^;]+)/)?.[1]
    const password = data.match(/P:([^;]+)/)?.[1]
    const security = data.match(/T:([^;]+)/)?.[1]
    const hidden = data.match(/H:(true|false)/)?.[1]
    result.parsedData = {
      ssid: ssid || "",
      password: password || "",
      security: security || "WPA",
      hidden: hidden || "false",
    }
    return result
  }

  // vCard Detection
  if (data.startsWith("BEGIN:VCARD")) {
    result.type = "Contact (vCard)"
    result.icon = "👤"
    const name = data.match(/FN:([^\n]+)/)?.[1]
    const phone = data.match(/TEL[^:]*:([^\n]+)/)?.[1]
    const email = data.match(/EMAIL[^:]*:([^\n]+)/)?.[1]
    const org = data.match(/ORG:([^\n]+)/)?.[1]
    const url = data.match(/URL:([^\n]+)/)?.[1]
    result.parsedData = {
      name: name || "",
      phone: phone || "",
      email: email || "",
      organization: org || "",
      website: url || "",
    }
    return result
  }

  // Calendar Event Detection
  if (data.startsWith("BEGIN:VEVENT")) {
    result.type = "Calendar Event"
    result.icon = "📅"
    const summary = data.match(/SUMMARY:([^\n]+)/)?.[1]
    const location = data.match(/LOCATION:([^\n]+)/)?.[1]
    const dtstart = data.match(/DTSTART:([^\n]+)/)?.[1]
    const dtend = data.match(/DTEND:([^\n]+)/)?.[1]
    result.parsedData = {
      summary: summary || "",
      location: location || "",
      start: dtstart || "",
      end: dtend || "",
    }
    return result
  }

  // Geo Location Detection
  if (data.startsWith("geo:") || data.match(/^-?\d+\.\d+,-?\d+\.\d+$/)) {
    result.type = "Geographic Location"
    result.icon = "📍"
    const coords = data.replace("geo:", "").split(",")
    if (coords.length >= 2) {
      result.parsedData = {
        latitude: coords[0],
        longitude: coords[1],
        altitude: coords[2] || "",
      }
    }
    return result
  }

  // Cryptocurrency Address Detection
  if (data.match(/^(bitcoin:|ethereum:|0x[a-fA-F0-9]{40}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})/)) {
    result.type = "Cryptocurrency Address"
    result.icon = "₿"
    if (data.startsWith("bitcoin:")) {
      result.parsedData = { currency: "Bitcoin", address: data.replace("bitcoin:", "") }
    } else if (data.startsWith("ethereum:") || data.startsWith("0x")) {
      result.parsedData = { currency: "Ethereum", address: data.replace("ethereum:", "") }
    }
    return result
  }

  // WhatsApp Detection
  if (data.startsWith("https://wa.me/") || data.startsWith("https://api.whatsapp.com/")) {
    result.type = "WhatsApp"
    result.icon = "💚"
    return result
  }

  // Social Media Detection
  if (
    data.match(/^https?:\/\/(www\.)?(twitter|x)\.com/i) ||
    data.match(/^https?:\/\/(www\.)?instagram\.com/i) ||
    data.match(/^https?:\/\/(www\.)?facebook\.com/i) ||
    data.match(/^https?:\/\/(www\.)?linkedin\.com/i) ||
    data.match(/^https?:\/\/(www\.)?tiktok\.com/i)
  ) {
    result.type = "Social Media Link"
    result.icon = "📱"
    return result
  }

  // App Store / Play Store Detection
  if (data.match(/^https?:\/\/(apps\.apple\.com|play\.google\.com)/i)) {
    result.type = "App Store Link"
    result.icon = "📲"
    return result
  }

  // Plain text or unknown format
  result.icon = "📄"
  return result
}

export default function QRCodeReader() {
  const [qrData, setQrData] = useState<ParsedQRData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [copied, setCopied] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setIsProcessing(true)
    setError(null)
    setQrData(null)
    setCopied(false)

    // Create preview URL
    const preview = URL.createObjectURL(file)
    setPreviewUrl(preview)

    try {
      const image = new Image()
      image.crossOrigin = "anonymous"

      image.onload = () => {
        const canvas = document.createElement("canvas")
        const context = canvas.getContext("2d")

        if (!context) {
          setError("Failed to create canvas context")
          setIsProcessing(false)
          return
        }

        canvas.width = image.width
        canvas.height = image.height
        context.drawImage(image, 0, 0)

        const imageData = context.getImageData(0, 0, canvas.width, canvas.height)
        const code = jsQR(imageData.data, imageData.width, imageData.height)

        if (code) {
          setQrData(parseQRData(code.data))
          setError(null)
        } else {
          setError("No QR code found in the image. Please try another image.")
        }

        setIsProcessing(false)
      }

      image.onerror = () => {
        setError("Failed to load image. Please try another file.")
        setIsProcessing(false)
      }

      image.src = preview
    } catch (err) {
      setError("An error occurred while processing the image.")
      setIsProcessing(false)
    }
  }

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    const file = event.dataTransfer.files?.[0]
    if (file && file.type.startsWith("image/")) {
      const input = fileInputRef.current
      if (input) {
        const dataTransfer = new DataTransfer()
        dataTransfer.items.add(file)
        input.files = dataTransfer.files
        handleFileUpload({ target: input } as any)
      }
    }
  }

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
  }

  const copyToClipboard = () => {
    if (qrData) {
      navigator.clipboard.writeText(qrData.rawData)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const isUrl = (text: string) => {
    try {
      new URL(text)
      return true
    } catch {
      return false
    }
  }

  return (
    <div className="container mx-auto px-4 py-8 md:py-16 max-w-4xl">
      <div className="text-center mb-12">
        <h2 className="text-3xl md:text-4xl font-bold text-primary mb-4">QR Code Reader</h2>
        <p className="text-lg text-foreground/80">Upload an image containing a QR code to decode its contents</p>
      </div>

      <Card className="border-4 border-primary bg-card p-8 md:p-12">
        <div className="space-y-8">
          {/* Upload Section */}
          <div>
            <h2 className="text-2xl font-bold text-primary mb-4 uppercase tracking-wide">Step 1: Upload Image</h2>
            <p className="text-foreground/80 mb-6">
              Upload an image file containing a QR code. Supported formats: JPG, PNG, GIF, WebP
            </p>

            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              className="border-4 border-primary bg-background p-8 text-center cursor-pointer hover:bg-muted/50 transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-12 h-12 mx-auto mb-4 text-primary" />
              <p className="text-lg font-semibold text-primary mb-2">Click to upload or drag & drop</p>
              <p className="text-sm text-foreground/60">Drag and drop your image here</p>
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
            </div>

            <Button
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessing}
              className="mt-4 bg-secondary hover:bg-secondary/90 text-secondary-foreground font-bold px-8 py-6 text-lg"
            >
              {isProcessing ? "Processing..." : "Select Image"}
            </Button>
          </div>

          {/* Preview Section */}
          {previewUrl && (
            <div className="border-4 border-primary bg-background p-6">
              <h3 className="text-xl font-bold text-primary mb-4 uppercase">Image Preview</h3>
              <div className="flex justify-center">
                <img
                  src={previewUrl || "/placeholder.svg"}
                  alt="Uploaded QR code"
                  className="max-w-full max-h-64 object-contain"
                />
              </div>
            </div>
          )}

          {/* Results Section */}
          {(qrData || error) && (
            <div className="border-4 border-primary bg-background p-6">
              <h2 className="text-2xl font-bold text-primary mb-4 uppercase tracking-wide">Step 2: Results</h2>

              {error && (
                <div className="flex items-start gap-3 p-4 bg-destructive/10 border-2 border-destructive">
                  <XCircle className="w-6 h-6 text-destructive flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-destructive mb-1">Error</p>
                    <p className="text-foreground/80">{error}</p>
                  </div>
                </div>
              )}

              {qrData && (
                <div className="space-y-4">
                  <div className="flex items-start gap-3 p-4 bg-accent/10 border-2 border-accent">
                    <CheckCircle2 className="w-6 h-6 text-accent flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-semibold text-accent mb-1">QR Code Decoded Successfully!</p>
                      <p className="text-sm text-foreground/60">
                        Type: {qrData.icon} {qrData.type}
                      </p>
                    </div>
                  </div>

                  {qrData.parsedData && (
                    <div className="border-2 border-primary p-4 bg-card">
                      <h3 className="font-bold text-primary uppercase text-sm mb-3">Parsed Information:</h3>
                      <div className="space-y-2">
                        {Object.entries(qrData.parsedData).map(
                          ([key, value]) =>
                            value && (
                              <div key={key} className="flex gap-2">
                                <span className="font-semibold text-foreground/80 capitalize min-w-[120px]">
                                  {key}:
                                </span>
                                <span className="text-foreground break-all">{value}</span>
                              </div>
                            ),
                        )}
                      </div>
                    </div>
                  )}

                  <div className="border-2 border-primary p-4 bg-card">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-bold text-primary uppercase text-sm">Raw Content:</h3>
                      <Button
                        onClick={copyToClipboard}
                        variant="outline"
                        size="sm"
                        className="border-2 border-primary bg-transparent"
                      >
                        {copied ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 mr-2" />
                            Copied!
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4 mr-2" />
                            Copy
                          </>
                        )}
                      </Button>
                    </div>
                    <div className="bg-background p-4 border-2 border-primary break-all">
                      <p className="font-mono text-sm text-foreground">{qrData.rawData}</p>
                    </div>
                  </div>

                  {isUrl(qrData.rawData) && (
                    <Button
                      asChild
                      className="w-full bg-secondary hover:bg-secondary/90 text-secondary-foreground font-bold py-6"
                    >
                      <a href={qrData.rawData} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="w-5 h-5 mr-2" />
                        Open Link
                      </a>
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </Card>

      <div className="mt-8 text-center text-sm text-foreground/60">
        <p>Your images are processed locally in your browser. No data is sent to any server.</p>
      </div>
    </div>
  )
}
