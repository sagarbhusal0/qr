"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { QrCode, ScanLine, PlusSquare } from "lucide-react"
import { ThemeToggle } from "./theme-toggle"

export function Navigation() {
  const pathname = usePathname()

  return (
    <nav className="border-b-4 border-primary bg-card">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between py-4">
          <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <QrCode className="w-8 h-8 text-primary" />
            <span className="text-2xl font-bold text-primary">Sorvx QR</span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className={`flex items-center gap-2 px-4 py-2 font-semibold transition-colors border-2 ${
                pathname === "/"
                  ? "bg-secondary text-secondary-foreground border-secondary"
                  : "bg-background text-foreground border-primary hover:bg-muted"
              }`}
            >
              <ScanLine className="w-5 h-5" />
              <span className="hidden sm:inline">Read QR</span>
            </Link>

            <Link
              href="/generate"
              className={`flex items-center gap-2 px-4 py-2 font-semibold transition-colors border-2 ${
                pathname === "/generate"
                  ? "bg-secondary text-secondary-foreground border-secondary"
                  : "bg-background text-foreground border-primary hover:bg-muted"
              }`}
            >
              <PlusSquare className="w-5 h-5" />
              <span className="hidden sm:inline">Generate QR</span>
            </Link>

            <div className="ml-2">
              <ThemeToggle />
            </div>
          </div>
        </div>
      </div>
    </nav>
  )
}
