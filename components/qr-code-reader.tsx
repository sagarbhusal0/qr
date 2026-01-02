"use client";

import type React from "react";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Upload,
  ExternalLink,
  Copy,
  CheckCircle2,
  XCircle,
  History,
  Download,
  Trash2,
  Sparkles,
} from "lucide-react";
import jsQR from "jsqr";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface ParsedQRData {
  type: string;
  rawData: string;
  parsedData?: Record<string, string>;
  icon?: string;
  timestamp?: number;
}

function parseQRData(data: string): ParsedQRData {
  const result: ParsedQRData = {
    type: "Text",
    rawData: data,
    timestamp: Date.now(),
  };

  // URL Detection
  if (data.match(/^https?:\/\//i)) {
    result.type = "URL";
    result.icon = "🌐";
    return result;
  }

  // Email Detection
  if (data.startsWith("mailto:") || data.startsWith("MATMSG:")) {
    result.type = "Email";
    result.icon = "📧";
    if (data.startsWith("MATMSG:")) {
      const email = data.match(/TO:([^;]+)/)?.[1];
      const subject = data.match(/SUB:([^;]+)/)?.[1];
      const body = data.match(/BODY:([^;]+)/)?.[1];
      result.parsedData = {
        email: email || "",
        subject: subject || "",
        body: body || "",
      };
    } else {
      result.parsedData = { email: data.replace("mailto:", "") };
    }
    return result;
  }

  // Phone Detection
  if (data.startsWith("tel:") || data.startsWith("TEL:")) {
    result.type = "Phone Number";
    result.icon = "📞";
    result.parsedData = { phone: data.replace(/^(tel:|TEL:)/i, "") };
    return result;
  }

  // SMS Detection
  if (data.startsWith("sms:") || data.startsWith("SMSTO:")) {
    result.type = "SMS";
    result.icon = "💬";
    const match = data.match(/^(sms:|SMSTO:)([^:?]+)(?::(.+))?/i);
    if (match) {
      result.parsedData = { phone: match[2], message: match[3] || "" };
    }
    return result;
  }

  // WiFi Detection
  if (data.startsWith("WIFI:")) {
    result.type = "WiFi Network";
    result.icon = "📶";
    const ssid = data.match(/S:([^;]+)/)?.[1];
    const password = data.match(/P:([^;]+)/)?.[1];
    const security = data.match(/T:([^;]+)/)?.[1];
    const hidden = data.match(/H:(true|false)/)?.[1];
    result.parsedData = {
      ssid: ssid || "",
      password: password || "",
      security: security || "WPA",
      hidden: hidden || "false",
    };
    return result;
  }

  // vCard Detection
  if (data.startsWith("BEGIN:VCARD")) {
    result.type = "Contact (vCard)";
    result.icon = "👤";
    const name = data.match(/FN:([^\n]+)/)?.[1];
    const phone = data.match(/TEL[^:]*:([^\n]+)/)?.[1];
    const email = data.match(/EMAIL[^:]*:([^\n]+)/)?.[1];
    const org = data.match(/ORG:([^\n]+)/)?.[1];
    const url = data.match(/URL:([^\n]+)/)?.[1];
    result.parsedData = {
      name: name || "",
      phone: phone || "",
      email: email || "",
      organization: org || "",
      website: url || "",
    };
    return result;
  }

  // Calendar Event Detection
  if (data.startsWith("BEGIN:VEVENT")) {
    result.type = "Calendar Event";
    result.icon = "📅";
    const summary = data.match(/SUMMARY:([^\n]+)/)?.[1];
    const location = data.match(/LOCATION:([^\n]+)/)?.[1];
    const dtstart = data.match(/DTSTART:([^\n]+)/)?.[1];
    const dtend = data.match(/DTEND:([^\n]+)/)?.[1];
    result.parsedData = {
      summary: summary || "",
      location: location || "",
      start: dtstart || "",
      end: dtend || "",
    };
    return result;
  }

  // Geo Location Detection
  if (data.startsWith("geo:") || data.match(/^-?\d+\.\d+,-?\d+\.\d+$/)) {
    result.type = "Geographic Location";
    result.icon = "📍";
    const coords = data.replace("geo:", "").split(",");
    if (coords.length >= 2) {
      result.parsedData = {
        latitude: coords[0],
        longitude: coords[1],
        altitude: coords[2] || "",
      };
    }
    return result;
  }

  // Cryptocurrency Address Detection
  if (
    data.match(
      /^(bitcoin:|ethereum:|0x[a-fA-F0-9]{40}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})/,
    )
  ) {
    result.type = "Cryptocurrency Address";
    result.icon = "₿";
    if (data.startsWith("bitcoin:")) {
      result.parsedData = {
        currency: "Bitcoin",
        address: data.replace("bitcoin:", ""),
      };
    } else if (data.startsWith("ethereum:") || data.startsWith("0x")) {
      result.parsedData = {
        currency: "Ethereum",
        address: data.replace("ethereum:", ""),
      };
    }
    return result;
  }

  // WhatsApp Detection
  if (
    data.startsWith("https://wa.me/") ||
    data.startsWith("https://api.whatsapp.com/")
  ) {
    result.type = "WhatsApp";
    result.icon = "💚";
    return result;
  }

  // Social Media Detection
  if (
    data.match(/^https?:\/\/(www\.)?(twitter|x)\.com/i) ||
    data.match(/^https?:\/\/(www\.)?instagram\.com/i) ||
    data.match(/^https?:\/\/(www\.)?facebook\.com/i) ||
    data.match(/^https?:\/\/(www\.)?linkedin\.com/i) ||
    data.match(/^https?:\/\/(www\.)?tiktok\.com/i)
  ) {
    result.type = "Social Media Link";
    result.icon = "📱";
    return result;
  }

  // App Store / Play Store Detection
  if (data.match(/^https?:\/\/(apps\.apple\.com|play\.google\.com)/i)) {
    result.type = "App Store Link";
    result.icon = "📲";
    return result;
  }

  // JSON Detection
  if (data.trim().startsWith("{") || data.trim().startsWith("[")) {
    try {
      JSON.parse(data);
      result.type = "JSON Data";
      result.icon = "📊";
    } catch {
      // Not valid JSON
    }
  }

  // Plain text or unknown format
  result.icon = "📄";
  return result;
}

function isMarkdown(text: string): boolean {
  const markdownPatterns = [
    /^#{1,6}\s/m, // Headers
    /\*\*.*\*\*/, // Bold
    /\*.*\*/, // Italic
    /\[.*\]\(.*\)/, // Links
    /^[-*+]\s/m, // Lists
    /^>\s/m, // Blockquotes
    /`[^`]+`/, // Code
    /^```/m, // Code blocks
    /^\d+\.\s/m, // Numbered lists
  ];
  return markdownPatterns.some((pattern) => pattern.test(text));
}

export default function QRCodeReader() {
  const [qrData, setQrData] = useState<ParsedQRData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [history, setHistory] = useState<ParsedQRData[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [readabilityMode, setReadabilityMode] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Load history from localStorage
    const savedHistory = localStorage.getItem("qr-history");
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Failed to load history:", e);
      }
    }
  }, []);

  useEffect(() => {
    // Save history to localStorage
    if (history.length > 0) {
      localStorage.setItem("qr-history", JSON.stringify(history.slice(0, 50))); // Keep last 50
    }
  }, [history]);

  const addToHistory = (data: ParsedQRData) => {
    setHistory((prev) => {
      const filtered = prev.filter((item) => item.rawData !== data.rawData);
      return [data, ...filtered];
    });
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem("qr-history");
  };

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setError(null);
    setQrData(null);
    setCopied(false);

    // Create preview URL
    const preview = URL.createObjectURL(file);
    setPreviewUrl(preview);

    try {
      const image = new Image();
      image.crossOrigin = "anonymous";

      image.onload = () => {
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        if (!context) {
          setError("Failed to create canvas context");
          setIsProcessing(false);
          return;
        }

        canvas.width = image.width;
        canvas.height = image.height;
        context.drawImage(image, 0, 0);

        const imageData = context.getImageData(
          0,
          0,
          canvas.width,
          canvas.height,
        );
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: "dontInvert",
        });

        if (code) {
          const parsed = parseQRData(code.data);
          setQrData(parsed);
          addToHistory(parsed);
          setError(null);
        } else {
          setError(
            "No QR code found in the image. Please try another image or adjust the image quality.",
          );
        }

        setIsProcessing(false);
      };

      image.onerror = () => {
        setError("Failed to load image. Please try another file.");
        setIsProcessing(false);
      };

      image.src = preview;
    } catch (err) {
      setError("An error occurred while processing the image.");
      setIsProcessing(false);
    }
  };

  const downloadAsText = () => {
    if (qrData) {
      const blob = new Blob([qrData.rawData], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `qr-content-${Date.now()}.txt`;
      link.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      const input = fileInputRef.current;
      if (input) {
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(file);
        input.files = dataTransfer.files;
        handleFileUpload({ target: input } as any);
      }
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const copyToClipboard = () => {
    if (qrData) {
      navigator.clipboard.writeText(qrData.rawData);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const isUrl = (text: string) => {
    try {
      new URL(text);
      return true;
    } catch {
      return false;
    }
  };

  const shouldRenderAsMarkdown = (text: string) => {
    return readabilityMode && isMarkdown(text);
  };

  return (
    <div className="container mx-auto px-4 py-8 md:py-16 max-w-6xl">
      <div className="text-center mb-12">
        <div className="inline-flex items-center gap-2 mb-4 px-4 py-2 bg-primary/10 rounded-full">
          <Sparkles className="w-5 h-5 text-primary" />
          <span className="text-sm font-semibold text-primary">
            Enhanced QR Reader
          </span>
        </div>
        <h2 className="text-4xl md:text-5xl font-bold bg-gradient-professional bg-clip-text text-transparent mb-4">
          QR Code Reader
        </h2>
        <p className="text-lg text-foreground/80">
          Upload an image to decode QR codes with advanced features
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mb-8">
        <Card className="border-2 border-primary/50 bg-card/50 backdrop-blur p-6 hover:border-primary transition-colors">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
              <Upload className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-bold text-primary mb-1">
                Multi-Format Support
              </h3>
              <p className="text-sm text-foreground/70">
                Read QR codes from images or drag & drop files
              </p>
            </div>
          </div>
        </Card>

        <Card className="border-2 border-primary/50 bg-card/50 backdrop-blur p-6 hover:border-primary transition-colors">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-secondary/20 flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-5 h-5 text-secondary" />
            </div>
            <div>
              <h3 className="font-bold text-secondary mb-1">Smart Detection</h3>
              <p className="text-sm text-foreground/70">
                Auto-detect URLs, WiFi, contacts, and more
              </p>
            </div>
          </div>
        </Card>

        <Card className="border-2 border-primary/50 bg-card/50 backdrop-blur p-6 hover:border-primary transition-colors">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
              <History className="w-5 h-5 text-accent" />
            </div>
            <div>
              <h3 className="font-bold text-accent mb-1">History Tracking</h3>
              <p className="text-sm text-foreground/70">
                Keep track of all your scanned QR codes
              </p>
            </div>
          </div>
        </Card>
      </div>

      <Card className="border-4 border-primary bg-card p-8 md:p-12 shadow-xl">
        <div className="space-y-8">
          {/* Upload Section */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-primary uppercase tracking-wide">
                Scan QR Code
              </h2>
              <Button
                onClick={() => setShowHistory(!showHistory)}
                variant="outline"
                size="sm"
                className="border-2 border-primary"
              >
                <History className="w-4 h-4 mr-2" />
                History ({history.length})
              </Button>
            </div>

            <p className="text-foreground/80 mb-6">
              Choose your preferred scanning method: upload an image or use your
              device camera
            </p>

            <div className="mb-4">
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                className="border-4 border-dashed border-primary/50 bg-background p-8 text-center cursor-pointer hover:bg-muted/50 hover:border-primary transition-all duration-300"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="w-12 h-12 mx-auto mb-4 text-primary" />
                <p className="text-lg font-semibold text-primary mb-2">
                  Upload Image
                </p>
                <p className="text-sm text-foreground/60">
                  Click or drag & drop
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>
            </div>

            {isProcessing && (
              <div className="flex items-center justify-center gap-3 p-4 bg-muted/50 border-2 border-primary rounded-lg">
                <div className="w-5 h-5 border-3 border-primary border-t-transparent rounded-full animate-spin" />
                <span className="font-semibold text-primary">
                  Processing image...
                </span>
              </div>
            )}
          </div>

          {/* Preview Section */}
          {previewUrl && (
            <div className="border-4 border-primary bg-background p-6">
              <h3 className="text-xl font-bold text-primary mb-4 uppercase">
                Image Preview
              </h3>
              <div className="flex justify-center">
                <img
                  src={previewUrl || "/placeholder.svg"}
                  alt="Uploaded QR code"
                  className="max-w-full max-h-64 object-contain rounded-lg shadow-lg"
                />
              </div>
            </div>
          )}

          {/* History Section */}
          {showHistory && history.length > 0 && (
            <div className="border-4 border-accent bg-background p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-accent uppercase">
                  Scan History
                </h3>
                <Button
                  onClick={clearHistory}
                  variant="destructive"
                  size="sm"
                  className="border-2"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Clear All
                </Button>
              </div>
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {history.map((item, index) => (
                  <div
                    key={index}
                    className="p-4 bg-card border-2 border-accent/30 hover:border-accent cursor-pointer transition-colors"
                    onClick={() => setQrData(item)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xl">{item.icon}</span>
                          <span className="font-semibold text-sm text-foreground">
                            {item.type}
                          </span>
                        </div>
                        <p className="text-sm text-foreground/70 truncate">
                          {item.rawData}
                        </p>
                        {item.timestamp && (
                          <p className="text-xs text-foreground/50 mt-1">
                            {new Date(item.timestamp).toLocaleString()}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Results Section */}
          {(qrData || error) && (
            <div className="border-4 border-primary bg-background p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold text-primary uppercase tracking-wide">
                  Results
                </h2>
                {qrData && (
                  <div className="flex items-center gap-2">
                    <Button
                      onClick={() => setReadabilityMode(!readabilityMode)}
                      variant="outline"
                      size="sm"
                      className="border-2 border-accent"
                    >
                      <Sparkles className="w-4 h-4 mr-2" />
                      {readabilityMode ? "Raw View" : "Enhanced View"}
                    </Button>
                  </div>
                )}
              </div>

              {error && (
                <div className="flex items-start gap-3 p-4 bg-destructive/10 border-2 border-destructive rounded-lg">
                  <XCircle className="w-6 h-6 text-destructive flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-destructive mb-1">Error</p>
                    <p className="text-foreground/80">{error}</p>
                  </div>
                </div>
              )}

              {qrData && (
                <div className="space-y-4">
                  <div className="flex items-start gap-3 p-4 bg-accent/10 border-2 border-accent rounded-lg">
                    <CheckCircle2 className="w-6 h-6 text-accent flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-semibold text-accent mb-1">
                        QR Code Decoded Successfully!
                      </p>
                      <p className="text-sm text-foreground/60">
                        Type: {qrData.icon} {qrData.type}
                      </p>
                      {qrData.timestamp && (
                        <p className="text-xs text-foreground/50 mt-1">
                          Scanned: {new Date(qrData.timestamp).toLocaleString()}
                        </p>
                      )}
                    </div>
                  </div>

                  {qrData.parsedData && (
                    <div className="border-2 border-primary p-4 bg-card rounded-lg">
                      <h3 className="font-bold text-primary uppercase text-sm mb-3 flex items-center gap-2">
                        <Sparkles className="w-4 h-4" />
                        Parsed Information
                      </h3>
                      <div className="space-y-2">
                        {Object.entries(qrData.parsedData).map(
                          ([key, value]) =>
                            value && (
                              <div
                                key={key}
                                className="flex gap-2 p-2 bg-background rounded"
                              >
                                <span className="font-semibold text-foreground/80 capitalize min-w-[120px]">
                                  {key}:
                                </span>
                                <span className="text-foreground break-all">
                                  {value}
                                </span>
                              </div>
                            ),
                        )}
                      </div>
                    </div>
                  )}

                  <div className="border-2 border-primary p-4 bg-card rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-bold text-primary uppercase text-sm">
                        Content:
                      </h3>
                      <div className="flex gap-2">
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
                        <Button
                          onClick={downloadAsText}
                          variant="outline"
                          size="sm"
                          className="border-2 border-secondary bg-transparent"
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Download
                        </Button>
                      </div>
                    </div>
                    <div className="bg-background p-4 border-2 border-primary rounded break-all">
                      {shouldRenderAsMarkdown(qrData.rawData) ? (
                        <div className="prose prose-sm dark:prose-invert max-w-none prose-headings:text-primary prose-a:text-secondary prose-code:text-accent">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {qrData.rawData}
                          </ReactMarkdown>
                        </div>
                      ) : qrData.type === "JSON Data" ? (
                        <pre className="font-mono text-sm text-foreground overflow-x-auto">
                          {JSON.stringify(JSON.parse(qrData.rawData), null, 2)}
                        </pre>
                      ) : (
                        <p className="font-mono text-sm text-foreground whitespace-pre-wrap">
                          {qrData.rawData}
                        </p>
                      )}
                    </div>
                  </div>

                  {isUrl(qrData.rawData) && (
                    <Button
                      asChild
                      className="w-full bg-secondary hover:bg-secondary/90 text-secondary-foreground font-bold py-6"
                    >
                      <a
                        href={qrData.rawData}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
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
        <p>
          🔒 Your images are processed locally in your browser. No data is sent
          to any server.
        </p>
      </div>
    </div>
  );
}
