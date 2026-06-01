'use client'

import { usePED } from '@/lib/store'
import KPICards from '@/components/dashboard/KPICards'
import StatusDonut from '@/components/dashboard/StatusDonut'
import AvancoDisciplina from '@/components/dashboard/AvancoDisciplina'
import BarrasEmpilhadas from '@/components/dashboard/BarrasEmpilhadas'
import CurvaS from '@/components/dashboard/CurvaS'
import { CalendarDays, AlertCircle, Plus } from 'lucide-react'
import Link from 'next/link'

export default function DashboardPage() {
  const { activeProject } = usePED()

  if (!activeProject) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-6 p-8">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500/20 to-indigo-500/20 border border-blue-500/20 flex items-center justify-center">
          <AlertCircle size={28} className="text-blue-400" />
        </div>
        <div className="text-center">
          <h2 className="text-white/80 text-xl font-semibold mb-2">Nenhuma obra cadastrada</h2>
          <p className="text-white/35 text-sm max-w-sm">
            Crie sua primeira obra para começar a monitorar os documentos de engenharia.
          </p>
        </div>
        <Link
          href="/projetos/novo"
          className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-colors"
        >
          <Plus size={16} /> Criar primeira obra
        </Link>
      </div>
    )
  }

  const { documentos, meta, name, obra } = activeProject

  return (
    <div className="p-7 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-white/25 text-xs font-medium uppercase tracking-wider">Obras / {name}</span>
          </div>
          <h1 className="text-white text-2xl font-bold tracking-tight">{name}</h1>
          <p className="text-white/40 text-sm mt-0.5">Planilha de Engenharia de Documentos</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          {obra && (
            <span className="px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs font-medium">
              {obra}
            </span>
          )}
          {meta?.dataImpressao ? (
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/8 text-white/40 text-xs">
              <CalendarDays size={11} />
              Exportado em {meta.dataImpressao}
            </span>
          ) : (
            <Link
              href="/upload"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-medium hover:bg-amber-500/15 transition-colors"
            >
              <AlertCircle size={11} />
              Sem export — carregar dados
            </Link>
          )}
        </div>
      </div>

      {/* KPIs */}
      <KPICards documentos={documentos} />

      {/* Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-2">
          <StatusDonut documentos={documentos} />
        </div>
        <div className="lg:col-span-3">
          <AvancoDisciplina documentos={documentos} />
        </div>
      </div>

      {/* Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <BarrasEmpilhadas documentos={documentos} />
        <CurvaS documentos={documentos} />
      </div>
    </div>
  )
}
