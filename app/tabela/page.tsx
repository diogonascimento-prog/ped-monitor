'use client'

import { useMemo } from 'react'
import { usePED } from '@/lib/store'
import TabelaPED from '@/components/tabela/TabelaPED'
import Link from 'next/link'
import { AlertCircle } from 'lucide-react'

export default function TabelaPage() {
  const { activeProject, activeObraCodigo } = usePED()

  const documentos = useMemo(() => {
    if (!activeProject) return []
    if (!activeObraCodigo) return activeProject.documentos
    return activeProject.documentos.filter(d => d.obraCodigo === activeObraCodigo)
  }, [activeProject, activeObraCodigo])

  if (!activeProject) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-8">
        <AlertCircle size={32} className="text-white/20" />
        <p className="text-white/40 text-sm">Nenhum projeto selecionado.</p>
        <Link href="/projetos/novo" className="text-blue-400 text-sm hover:underline">Criar projeto</Link>
      </div>
    )
  }

  const obraAtiva = activeProject.obras.find(o => o.codigo === activeObraCodigo)

  return (
    <div className="p-7 space-y-5">
      <div>
        <div className="text-white/25 text-xs font-medium uppercase tracking-wider mb-1">
          {activeProject.name}{obraAtiva ? ` / ${obraAtiva.nome}` : ''}
        </div>
        <h1 className="text-white text-2xl font-bold tracking-tight">Documentos</h1>
        <p className="text-white/35 text-sm mt-0.5">{documentos.length} documentos</p>
      </div>
      <TabelaPED
        documentos={documentos}
        todasRevisoes={activeProject.todasRevisoes ?? {}}
      />
    </div>
  )
}
