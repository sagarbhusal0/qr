"use client";

import type React from "react";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  QrCode,
  Download,
  LinkIcon,
  Mail,
  Phone,
  MessageSquare,
  Wifi,
  User,
  Calendar,
  MapPin,
  FileText,
} from "lucide-react";
import QRCodeLib from "qrcode";

type QRType =
  | "url"
  | "text"
  | "email"
  | "phone"
  | "sms"
  | "wifi"
  | "vcard"
  | "event"
  | "location";

interface QRTypeOption {
  value: QRType;
  label: string;
  icon: React.ReactNode;
}

const qrTypes: QRTypeOption[] = [
  { value: "url", label: "URL", icon: <LinkIcon className="w-5 h-5" /> },
  { value: "text", label: "Text", icon: <FileText className="w-5 h-5" /> },
  { value: "email", label: "Email", icon: <Mail className="w-5 h-5" /> },
  { value: "phone", label: "Phone", icon: <Phone className="w-5 h-5" /> },
  { value: "sms", label: "SMS", icon: <MessageSquare className="w-5 h-5" /> },
  { value: "wifi", label: "WiFi", icon: <Wifi className="w-5 h-5" /> },
  { value: "vcard", label: "Contact", icon: <User className="w-5 h-5" /> },
  { value: "event", label: "Event", icon: <Calendar className="w-5 h-5" /> },
  {
    value: "location",
    label: "Location",
    icon: <MapPin className="w-5 h-5" />,
  },
];

export default function QRCodeGenerator() {
  const [selectedType, setSelectedType] = useState<QRType>("url");
  const [qrCodeUrl, setQrCodeUrl] = useState<string>("");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Form states for different QR types
  const [urlData, setUrlData] = useState("");
  const [textData, setTextData] = useState("");
  const [emailData, setEmailData] = useState({
    email: "",
    subject: "",
    body: "",
  });
  const [phoneData, setPhoneData] = useState("");
  const [smsData, setSmsData] = useState({ phone: "", message: "" });
  const [wifiData, setWifiData] = useState({
    ssid: "",
    password: "",
    security: "WPA",
  });
  const [vcardData, setVcardData] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    organization: "",
    website: "",
  });
  const [eventData, setEventData] = useState({
    title: "",
    location: "",
    startDate: "",
    startTime: "",
    endDate: "",
    endTime: "",
    description: "",
  });
  const [locationData, setLocationData] = useState({
    latitude: "",
    longitude: "",
  });

  const generateQRData = (): string => {
    switch (selectedType) {
      case "url":
        return urlData;
      case "text":
        return textData;
      case "email":
        return `mailto:${emailData.email}?subject=${encodeURIComponent(emailData.subject)}&body=${encodeURIComponent(emailData.body)}`;
      case "phone":
        return `tel:${phoneData}`;
      case "sms":
        return `sms:${smsData.phone}${smsData.message ? `:${smsData.message}` : ""}`;
      case "wifi":
        return `WIFI:T:${wifiData.security};S:${wifiData.ssid};P:${wifiData.password};;`;
      case "vcard":
        return `BEGIN:VCARD
VERSION:3.0
FN:${vcardData.firstName} ${vcardData.lastName}
N:${vcardData.lastName};${vcardData.firstName};;;
TEL:${vcardData.phone}
EMAIL:${vcardData.email}
ORG:${vcardData.organization}
URL:${vcardData.website}
END:VCARD`;
      case "event":
        const formatDateTime = (date: string, time: string) => {
          if (!date) return "";
          const dateObj = new Date(`${date}T${time || "00:00"}`);
          return dateObj.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
        };
        return `BEGIN:VEVENT
SUMMARY:${eventData.title}
LOCATION:${eventData.location}
DTSTART:${formatDateTime(eventData.startDate, eventData.startTime)}
DTEND:${formatDateTime(eventData.endDate, eventData.endTime)}
DESCRIPTION:${eventData.description}
END:VEVENT`;
      case "location":
        return `geo:${locationData.latitude},${locationData.longitude}`;
      default:
        return "";
    }
  };

  const generateQRCode = async () => {
    const data = generateQRData();
    if (!data || !canvasRef.current) return;

    try {
      await QRCodeLib.toCanvas(canvasRef.current, data, {
        width: 400,
        margin: 2,
        color: {
          dark: "#000000",
          light: "#FFFFFF",
        },
      });

      const url = canvasRef.current.toDataURL("image/png");
      setQrCodeUrl(url);
    } catch (error) {
      console.error("Error generating QR code:", error);
    }
  };

  const downloadQRCode = () => {
    if (!qrCodeUrl) return;

    const link = document.createElement("a");
    link.download = `sorvx-qr-${selectedType}-${Date.now()}.png`;
    link.href = qrCodeUrl;
    link.click();
  };

  useEffect(() => {
    setQrCodeUrl("");
  }, [selectedType]);

  return (
    <div className="container mx-auto px-4 py-8 md:py-16 max-w-6xl">
      <div className="text-center mb-12">
        <h2 className="text-3xl md:text-4xl font-bold text-primary mb-4">
          QR Code Generator
        </h2>
        <p className="text-lg text-foreground/80">
          Create custom QR codes for any purpose
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Left Column - Form */}
        <Card className="border-4 border-primary bg-card p-6 md:p-8">
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-primary mb-4 uppercase tracking-wide">
                Select QR Type
              </h2>
              <div className="grid grid-cols-3 gap-2">
                {qrTypes.map((type) => (
                  <button
                    key={type.value}
                    onClick={() => setSelectedType(type.value)}
                    className={`flex flex-col items-center gap-2 p-3 border-2 transition-colors ${
                      selectedType === type.value
                        ? "border-secondary bg-secondary text-secondary-foreground"
                        : "border-primary bg-background text-foreground hover:bg-muted"
                    }`}
                  >
                    {type.icon}
                    <span className="text-xs font-semibold">{type.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t-2 border-primary pt-6">
              <h3 className="text-xl font-bold text-primary mb-4 uppercase">
                Enter Details
              </h3>

              {selectedType === "url" && (
                <div className="space-y-2">
                  <Label
                    htmlFor="url"
                    className="text-foreground font-semibold"
                  >
                    Website URL
                  </Label>
                  <Input
                    id="url"
                    type="url"
                    placeholder="https://example.com"
                    value={urlData}
                    onChange={(e) => setUrlData(e.target.value)}
                    className="border-2 border-primary"
                  />
                </div>
              )}

              {selectedType === "text" && (
                <div className="space-y-2">
                  <Label
                    htmlFor="text"
                    className="text-foreground font-semibold"
                  >
                    Text Content
                  </Label>
                  <Textarea
                    id="text"
                    placeholder="Enter your text here..."
                    value={textData}
                    onChange={(e) => setTextData(e.target.value)}
                    className="border-2 border-primary min-h-[120px]"
                  />
                </div>
              )}

              {selectedType === "email" && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label
                      htmlFor="email"
                      className="text-foreground font-semibold"
                    >
                      Email Address
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="email@example.com"
                      value={emailData.email}
                      onChange={(e) =>
                        setEmailData({ ...emailData, email: e.target.value })
                      }
                      className="border-2 border-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="subject"
                      className="text-foreground font-semibold"
                    >
                      Subject (Optional)
                    </Label>
                    <Input
                      id="subject"
                      placeholder="Email subject"
                      value={emailData.subject}
                      onChange={(e) =>
                        setEmailData({ ...emailData, subject: e.target.value })
                      }
                      className="border-2 border-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="body"
                      className="text-foreground font-semibold"
                    >
                      Message (Optional)
                    </Label>
                    <Textarea
                      id="body"
                      placeholder="Email message"
                      value={emailData.body}
                      onChange={(e) =>
                        setEmailData({ ...emailData, body: e.target.value })
                      }
                      className="border-2 border-primary"
                    />
                  </div>
                </div>
              )}

              {selectedType === "phone" && (
                <div className="space-y-2">
                  <Label
                    htmlFor="phone"
                    className="text-foreground font-semibold"
                  >
                    Phone Number
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+1234567890"
                    value={phoneData}
                    onChange={(e) => setPhoneData(e.target.value)}
                    className="border-2 border-primary"
                  />
                </div>
              )}

              {selectedType === "sms" && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label
                      htmlFor="sms-phone"
                      className="text-foreground font-semibold"
                    >
                      Phone Number
                    </Label>
                    <Input
                      id="sms-phone"
                      type="tel"
                      placeholder="+1234567890"
                      value={smsData.phone}
                      onChange={(e) =>
                        setSmsData({ ...smsData, phone: e.target.value })
                      }
                      className="border-2 border-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="sms-message"
                      className="text-foreground font-semibold"
                    >
                      Message (Optional)
                    </Label>
                    <Textarea
                      id="sms-message"
                      placeholder="SMS message"
                      value={smsData.message}
                      onChange={(e) =>
                        setSmsData({ ...smsData, message: e.target.value })
                      }
                      className="border-2 border-primary"
                    />
                  </div>
                </div>
              )}

              {selectedType === "wifi" && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label
                      htmlFor="ssid"
                      className="text-foreground font-semibold"
                    >
                      Network Name (SSID)
                    </Label>
                    <Input
                      id="ssid"
                      placeholder="My WiFi Network"
                      value={wifiData.ssid}
                      onChange={(e) =>
                        setWifiData({ ...wifiData, ssid: e.target.value })
                      }
                      className="border-2 border-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="wifi-password"
                      className="text-foreground font-semibold"
                    >
                      Password
                    </Label>
                    <Input
                      id="wifi-password"
                      type="password"
                      placeholder="WiFi password"
                      value={wifiData.password}
                      onChange={(e) =>
                        setWifiData({ ...wifiData, password: e.target.value })
                      }
                      className="border-2 border-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="security"
                      className="text-foreground font-semibold"
                    >
                      Security Type
                    </Label>
                    <select
                      id="security"
                      value={wifiData.security}
                      onChange={(e) =>
                        setWifiData({ ...wifiData, security: e.target.value })
                      }
                      className="w-full border-2 border-primary bg-background text-foreground p-2"
                    >
                      <option value="WPA">WPA/WPA2</option>
                      <option value="WEP">WEP</option>
                      <option value="nopass">None</option>
                    </select>
                  </div>
                </div>
              )}

              {selectedType === "vcard" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label
                        htmlFor="firstName"
                        className="text-foreground font-semibold"
                      >
                        First Name
                      </Label>
                      <Input
                        id="firstName"
                        placeholder="John"
                        value={vcardData.firstName}
                        onChange={(e) =>
                          setVcardData({
                            ...vcardData,
                            firstName: e.target.value,
                          })
                        }
                        className="border-2 border-primary"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label
                        htmlFor="lastName"
                        className="text-foreground font-semibold"
                      >
                        Last Name
                      </Label>
                      <Input
                        id="lastName"
                        placeholder="Doe"
                        value={vcardData.lastName}
                        onChange={(e) =>
                          setVcardData({
                            ...vcardData,
                            lastName: e.target.value,
                          })
                        }
                        className="border-2 border-primary"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="vcard-phone"
                      className="text-foreground font-semibold"
                    >
                      Phone
                    </Label>
                    <Input
                      id="vcard-phone"
                      type="tel"
                      placeholder="+1234567890"
                      value={vcardData.phone}
                      onChange={(e) =>
                        setVcardData({ ...vcardData, phone: e.target.value })
                      }
                      className="border-2 border-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="vcard-email"
                      className="text-foreground font-semibold"
                    >
                      Email
                    </Label>
                    <Input
                      id="vcard-email"
                      type="email"
                      placeholder="john@example.com"
                      value={vcardData.email}
                      onChange={(e) =>
                        setVcardData({ ...vcardData, email: e.target.value })
                      }
                      className="border-2 border-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="organization"
                      className="text-foreground font-semibold"
                    >
                      Organization (Optional)
                    </Label>
                    <Input
                      id="organization"
                      placeholder="Company Name"
                      value={vcardData.organization}
                      onChange={(e) =>
                        setVcardData({
                          ...vcardData,
                          organization: e.target.value,
                        })
                      }
                      className="border-2 border-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="website"
                      className="text-foreground font-semibold"
                    >
                      Website (Optional)
                    </Label>
                    <Input
                      id="website"
                      type="url"
                      placeholder="https://example.com"
                      value={vcardData.website}
                      onChange={(e) =>
                        setVcardData({ ...vcardData, website: e.target.value })
                      }
                      className="border-2 border-primary"
                    />
                  </div>
                </div>
              )}

              {selectedType === "event" && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label
                      htmlFor="event-title"
                      className="text-foreground font-semibold"
                    >
                      Event Title
                    </Label>
                    <Input
                      id="event-title"
                      placeholder="Meeting with Team"
                      value={eventData.title}
                      onChange={(e) =>
                        setEventData({ ...eventData, title: e.target.value })
                      }
                      className="border-2 border-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="event-location"
                      className="text-foreground font-semibold"
                    >
                      Location (Optional)
                    </Label>
                    <Input
                      id="event-location"
                      placeholder="Conference Room A"
                      value={eventData.location}
                      onChange={(e) =>
                        setEventData({ ...eventData, location: e.target.value })
                      }
                      className="border-2 border-primary"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label
                        htmlFor="start-date"
                        className="text-foreground font-semibold"
                      >
                        Start Date
                      </Label>
                      <Input
                        id="start-date"
                        type="date"
                        value={eventData.startDate}
                        onChange={(e) =>
                          setEventData({
                            ...eventData,
                            startDate: e.target.value,
                          })
                        }
                        className="border-2 border-primary"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label
                        htmlFor="start-time"
                        className="text-foreground font-semibold"
                      >
                        Start Time
                      </Label>
                      <Input
                        id="start-time"
                        type="time"
                        value={eventData.startTime}
                        onChange={(e) =>
                          setEventData({
                            ...eventData,
                            startTime: e.target.value,
                          })
                        }
                        className="border-2 border-primary"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label
                        htmlFor="end-date"
                        className="text-foreground font-semibold"
                      >
                        End Date
                      </Label>
                      <Input
                        id="end-date"
                        type="date"
                        value={eventData.endDate}
                        onChange={(e) =>
                          setEventData({
                            ...eventData,
                            endDate: e.target.value,
                          })
                        }
                        className="border-2 border-primary"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label
                        htmlFor="end-time"
                        className="text-foreground font-semibold"
                      >
                        End Time
                      </Label>
                      <Input
                        id="end-time"
                        type="time"
                        value={eventData.endTime}
                        onChange={(e) =>
                          setEventData({
                            ...eventData,
                            endTime: e.target.value,
                          })
                        }
                        className="border-2 border-primary"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="event-description"
                      className="text-foreground font-semibold"
                    >
                      Description (Optional)
                    </Label>
                    <Textarea
                      id="event-description"
                      placeholder="Event details..."
                      value={eventData.description}
                      onChange={(e) =>
                        setEventData({
                          ...eventData,
                          description: e.target.value,
                        })
                      }
                      className="border-2 border-primary"
                    />
                  </div>
                </div>
              )}

              {selectedType === "location" && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label
                      htmlFor="latitude"
                      className="text-foreground font-semibold"
                    >
                      Latitude
                    </Label>
                    <Input
                      id="latitude"
                      type="number"
                      step="any"
                      placeholder="40.7128"
                      value={locationData.latitude}
                      onChange={(e) =>
                        setLocationData({
                          ...locationData,
                          latitude: e.target.value,
                        })
                      }
                      className="border-2 border-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="longitude"
                      className="text-foreground font-semibold"
                    >
                      Longitude
                    </Label>
                    <Input
                      id="longitude"
                      type="number"
                      step="any"
                      placeholder="-74.0060"
                      value={locationData.longitude}
                      onChange={(e) =>
                        setLocationData({
                          ...locationData,
                          longitude: e.target.value,
                        })
                      }
                      className="border-2 border-primary"
                    />
                  </div>
                </div>
              )}
            </div>

            <Button
              onClick={generateQRCode}
              className="w-full bg-secondary hover:bg-secondary/90 text-secondary-foreground font-bold py-6 text-lg"
            >
              Generate QR Code
            </Button>
          </div>
        </Card>

        {/* Right Column - QR Code Display */}
        <Card className="border-4 border-primary bg-card p-6 md:p-8">
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-primary uppercase tracking-wide">
              Your QR Code
            </h2>

            <div className="border-4 border-primary bg-background p-8 flex items-center justify-center min-h-[400px]">
              {qrCodeUrl ? (
                <div className="space-y-4">
                  <canvas ref={canvasRef} className="hidden" />
                  <img
                    src={qrCodeUrl || "/placeholder.svg"}
                    alt="Generated QR Code"
                    className="w-full max-w-[400px]"
                  />
                </div>
              ) : (
                <div className="text-center text-foreground/60">
                  <QrCode className="w-24 h-24 mx-auto mb-4 opacity-30" />
                  <p className="text-lg">Your QR code will appear here</p>
                  <p className="text-sm mt-2">
                    Fill in the details and click Generate
                  </p>
                </div>
              )}
            </div>

            {qrCodeUrl && (
              <Button
                onClick={downloadQRCode}
                className="w-full bg-secondary hover:bg-secondary/90 text-secondary-foreground font-bold py-6 text-lg"
              >
                <Download className="w-5 h-5 mr-2" />
                Download QR Code
              </Button>
            )}

            <canvas ref={canvasRef} className="hidden" />
          </div>
        </Card>
      </div>

      <div className="mt-8 text-center text-sm text-foreground/60">
        <p>
          QR codes are generated locally in your browser. No data is sent to any
          server.
        </p>
      </div>
    </div>
  );
}
