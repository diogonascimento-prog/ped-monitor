'use client'

import { usePED } from '@/lib/store'
import TabelaPED from '@/components/tabela/TabelaPED'
import Link from 'next/link'
import { AlertCircle } from 'lucide-react'

export default function TabelaPage() {
  const { activeProject } = usePED()

  if (!activeProject) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-8">
        <AlertCircle size={32} className="text-white/20" />
        <p className="text-white/40 text-sm">Nenhuma obra selecionada.</p>
        <Link href="/projetos/novo" className="text-blue-400 text-sm hover:underline">Criar obra</Link>
      </div>
    )
  }

  return (
    <div className="p-7 space-y-5">
      <div>
        <div className="text-white/25 text-xs font-medium uppercase tracking-wider mb-1">Obras / {activeProject.name}</div>
        <h1 className="text-white text-2xl font-bold tracking-tight">Documentos</h1>
        <p className="text-white/35 text-sm mt-0.5">{activeProject.documentos.length} documentos na base</p>
      </div>
      <TabelaPED documentos={activeProject.documentos} />
    </div>
  )
}
