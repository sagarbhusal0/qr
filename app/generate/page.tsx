import QRCodeGenerator from "@/components/qr-code-generator"
import { Navigation } from "@/components/navigation"

export default function GeneratePage() {
  return (
    <>
      <Navigation />
      <main className="min-h-screen bg-background">
        <QRCodeGenerator />
      </main>
    </>
  )
}
