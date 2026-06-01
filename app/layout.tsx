import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import Sidebar from '@/components/Sidebar'
import PEDProvider from '@/components/PEDProvider'
import { Toaster } from '@/components/ui/sonner'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: 'PED Monitor — Engenharia de Documentos',
  description: 'Dashboard de monitoramento de documentos de engenharia — ENGIE / ENGETECNICA',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="dark">
      <body className={`${inter.variable} font-sans bg-[#060b18] text-slate-100 min-h-screen`}>
        <PEDProvider>
          <div className="flex min-h-screen">
            <Sidebar />
            <main className="flex-1 ml-60 min-h-screen">
              {children}
            </main>
          </div>
          <Toaster position="bottom-right" theme="dark" richColors />
        </PEDProvider>
      </body>
    </html>
  )
}
