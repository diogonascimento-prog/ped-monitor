'use client'

import { useMemo } from 'react'
import { usePED } from '@/lib/store'
import KPICards from '@/components/dashboard/KPICards'
import StatusDonut from '@/components/dashboard/StatusDonut'
import AvancoDisciplina from '@/components/dashboard/AvancoDisciplina'
import CurvaS from '@/components/dashboard/CurvaS'
import { CalendarDays, X } from 'lucide-react'
import Link from 'next/link'

export default function ApresentacaoPage() {
  const { activeProject, activeObraCodigo } = usePED()

  const documentos = useMemo(() => {
    if (!activeProject) return []
    if (!activeObraCodigo) return activeProject.documentos
    return activeProject.documentos.filter(d => d.obraCodigo === activeObraCodigo)
  }, [activeProject, activeObraCodigo])

  if (!activeProject) {
    return (
      <div className="fixed inset-0 z-50 bg-[#060b18] flex items-center justify-center">
        <p className="text-white/40 text-lg">Nenhum projeto selecionado.</p>
      </div>
    )
  }

  const { meta, name, baseFixa } = activeProject

  return (
    <div className="fixed inset-0 z-50 bg-[#060b18] overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-[#060b18]/95 backdrop-blur border-b border-white/6 px-10 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-white text-xl font-bold tracking-tight">{name}</h1>
          {meta?.dataImpressao && (
            <p className="text-white/35 text-sm flex items-center gap-1.5 mt-0.5">
              <CalendarDays size={12} /> Export de {meta.dataImpressao}
            </p>
          )}
        </div>
        <Link
          href="/"
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-white/10 bg-white/5 text-white/50 text-sm font-medium hover:bg-white/8 hover:text-white/80 transition-colors"
        >
          <X size={15} /> Sair
        </Link>
      </div>

      {/* Content */}
      <div className="px-10 py-8 space-y-8 max-w-[1400px] mx-auto">
        {/* KPIs */}
        <div className="scale-[1.05] origin-top-left w-[95%]">
          <KPICards documentos={documentos} />
        </div>

        {/* Row: StatusDonut + AvancoDisciplina */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-2">
            <StatusDonut documentos={documentos} />
          </div>
          <div className="lg:col-span-3">
            <AvancoDisciplina documentos={documentos} metas={activeProject.metas ?? {}} />
          </div>
        </div>

        {/* CurvaS full width */}
        <CurvaS documentos={documentos} baseFixa={baseFixa} />
      </div>
    </div>
  )
}
