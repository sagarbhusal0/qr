import QRCodeReader from "@/components/qr-code-reader"
import { Navigation } from "@/components/navigation"

export default function Home() {
  return (
    <>
      <Navigation />
      <main className="min-h-screen bg-background">
        <QRCodeReader />
      </main>
    </>
  )
}
