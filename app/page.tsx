'use client'

import { useMemo } from 'react'
import { usePED } from '@/lib/store'
import KPICards from '@/components/dashboard/KPICards'
import StatusDonut from '@/components/dashboard/StatusDonut'
import AvancoDisciplina from '@/components/dashboard/AvancoDisciplina'
import BarrasEmpilhadas from '@/components/dashboard/BarrasEmpilhadas'
import CurvaS from '@/components/dashboard/CurvaS'
import ObrasSummary from '@/components/dashboard/ObrasSummary'
import DocumentosRisco from '@/components/dashboard/DocumentosRisco'
import ComparativoObras from '@/components/dashboard/ComparativoObras'
import Responsaveis from '@/components/dashboard/Responsaveis'
import PrevisaoConclusao from '@/components/dashboard/PrevisaoConclusao'
import MetasDisciplina from '@/components/dashboard/MetasDisciplina'
import AnaliseMatriz from '@/components/dashboard/AnaliseMatriz'
import { CalendarDays, AlertCircle, Plus, MapPin, Monitor } from 'lucide-react'
import Link from 'next/link'

export default function DashboardPage() {
  const { activeProject, activeObraCodigo } = usePED()

  const documentos = useMemo(() => {
    if (!activeProject) return []
    if (!activeObraCodigo) return activeProject.documentos
    return activeProject.documentos.filter(d => d.obraCodigo === activeObraCodigo)
  }, [activeProject, activeObraCodigo])

  if (!activeProject) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-6 p-8">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500/20 to-indigo-500/20 border border-blue-500/20 flex items-center justify-center">
          <AlertCircle size={28} className="text-blue-400" />
        </div>
        <div className="text-center">
          <h2 className="text-white/80 text-xl font-semibold mb-2">Nenhum projeto cadastrado</h2>
          <p className="text-white/35 text-sm max-w-sm">Crie seu primeiro projeto para começar a monitorar os documentos de engenharia.</p>
        </div>
        <Link href="/projetos/novo" className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-colors">
          <Plus size={16} /> Criar primeiro projeto
        </Link>
      </div>
    )
  }

  const { meta, name, obras, baseFixa } = activeProject
  const obraAtiva = obras.find(o => o.codigo === activeObraCodigo)

  return (
    <div className="p-7 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1 text-white/25 text-xs font-medium uppercase tracking-wider">
            {name}
            {obraAtiva && (
              <>
                <span>/</span>
                <span className="flex items-center gap-1 text-blue-400/70">
                  <MapPin size={9} /> {obraAtiva.nome}
                </span>
              </>
            )}
          </div>
          <h1 className="text-white text-2xl font-bold tracking-tight">
            {obraAtiva ? obraAtiva.nome : name}
          </h1>
          <p className="text-white/40 text-sm mt-0.5">
            {obraAtiva
              ? `Obra ${obraAtiva.codigo} · ${documentos.length} documentos`
              : `${obras.length} obra${obras.length !== 1 ? 's' : ''} · ${documentos.length} documentos`}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {meta?.dataImpressao ? (
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/8 text-white/40 text-xs">
              <CalendarDays size={11} /> Exportado em {meta.dataImpressao}
            </span>
          ) : (
            <Link href="/upload" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-medium hover:bg-amber-500/15 transition-colors">
              <AlertCircle size={11} /> Sem export — carregar dados
            </Link>
          )}
          <Link
            href="/apresentacao"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-medium hover:bg-blue-500/15 transition-colors"
          >
            <Monitor size={11} /> Modo Apresentação
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <KPICards documentos={documentos} />

      {/* Resumo de obras (só quando visualizando todas) */}
      {!activeObraCodigo && obras.length > 1 && (
        <ObrasSummary documentos={activeProject.documentos} obras={obras} />
      )}

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-2"><StatusDonut documentos={documentos} /></div>
        <div className="lg:col-span-3">
          <AvancoDisciplina documentos={documentos} metas={activeProject.metas ?? {}} />
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <BarrasEmpilhadas documentos={documentos} />
        <CurvaS documentos={documentos} baseFixa={baseFixa} />
      </div>

      {/* Documentos em Risco */}
      <DocumentosRisco documentos={documentos} />

      {/* Comparativo + Responsáveis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ComparativoObras documentos={documentos} obras={obras} />
        <Responsaveis documentos={documentos} />
      </div>

      {/* Previsão + Metas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <PrevisaoConclusao documentos={documentos} />
        <MetasDisciplina
          documentos={documentos}
          metas={activeProject.metas ?? {}}
          projectId={activeProject.id}
        />
      </div>

      {/* Análise Matricial — Subestação × Disciplina */}
      <AnaliseMatriz documentos={activeProject.documentos} obras={obras} />
    </div>
  )
}
