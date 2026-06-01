'use client'

import { usePED } from '@/lib/store'
import Link from 'next/link'
import { Building2, Plus, Trash2, ExternalLink, Calendar, FileText, TrendingUp } from 'lucide-react'
import { calcularKPIs } from '@/lib/calculations'

export default function ProjetosPage() {
  const { projects, activeProjectId, setActiveProject, deleteProject } = usePED()

  return (
    <div className="p-7 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-white text-2xl font-bold tracking-tight">Obras</h1>
          <p className="text-white/35 text-sm mt-0.5">{projects.length} obra{projects.length !== 1 ? 's' : ''} cadastrada{projects.length !== 1 ? 's' : ''}</p>
        </div>
        <Link
          href="/projetos/novo"
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-colors"
        >
          <Plus size={15} /> Nova Obra
        </Link>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-2xl border border-white/6 bg-[#0a1020] p-16 text-center">
          <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/8 flex items-center justify-center mx-auto mb-4">
            <Building2 size={22} className="text-white/20" />
          </div>
          <p className="text-white/40 text-sm font-medium mb-1">Nenhuma obra cadastrada</p>
          <p className="text-white/20 text-xs mb-6">Crie sua primeira obra para começar o monitoramento</p>
          <Link
            href="/projetos/novo"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-colors"
          >
            <Plus size={15} /> Criar primeira obra
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {projects.map(p => {
            const kpis = calcularKPIs(p.documentos)
            const isActive = p.id === activeProjectId
            return (
              <div
                key={p.id}
                className={`rounded-2xl border bg-[#0a1020] p-5 transition-all hover:border-white/12 group relative ${
                  isActive ? 'border-blue-500/30 glow-blue' : 'border-white/6'
                }`}
              >
                {isActive && (
                  <div className="absolute top-4 right-4">
                    <span className="px-2 py-0.5 rounded-full bg-blue-500/20 border border-blue-500/30 text-blue-300 text-[10px] font-medium">
                      Ativa
                    </span>
                  </div>
                )}

                <div className="flex items-start gap-3 mb-5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500/25 to-indigo-500/25 border border-blue-500/20 flex items-center justify-center shrink-0">
                    <Building2 size={16} className="text-blue-400" />
                  </div>
                  <div className="min-w-0 flex-1 pr-8">
                    <h3 className="text-white/85 font-semibold text-sm truncate">{p.name}</h3>
                    <p className="text-white/35 text-xs truncate">{p.obras.map(o => o.codigo).join(', ') || '—'}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 mb-5">
                  <div className="rounded-lg bg-white/4 border border-white/5 p-2.5 text-center">
                    <div className="text-white/70 text-base font-bold tabular-nums">{kpis.total}</div>
                    <div className="text-white/25 text-[9px] mt-0.5">docs</div>
                  </div>
                  <div className="rounded-lg bg-emerald-500/8 border border-emerald-500/15 p-2.5 text-center">
                    <div className="text-emerald-400 text-base font-bold tabular-nums">{kpis.avancoGeral.toFixed(0)}%</div>
                    <div className="text-emerald-400/40 text-[9px] mt-0.5">avanço</div>
                  </div>
                  <div className="rounded-lg bg-amber-500/8 border border-amber-500/15 p-2.5 text-center">
                    <div className="text-amber-400 text-base font-bold tabular-nums">{kpis.emAnalise}</div>
                    <div className="text-amber-400/40 text-[9px] mt-0.5">análise</div>
                  </div>
                </div>

                <div className="text-white/20 text-[10px] mb-4 flex items-center gap-1.5">
                  <Calendar size={9} />
                  {p.meta?.dataImpressao ? `Export de ${p.meta.dataImpressao}` : 'Sem export carregado'}
                </div>

                <div className="flex gap-2">
                  {!isActive && (
                    <button
                      onClick={() => setActiveProject(p.id)}
                      className="flex-1 px-3 py-2 rounded-lg border border-blue-500/25 bg-blue-500/8 text-blue-300 text-xs font-medium hover:bg-blue-500/15 transition-colors"
                    >
                      Selecionar
                    </button>
                  )}
                  {isActive && (
                    <Link
                      href="/"
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-white/10 bg-white/4 text-white/50 text-xs font-medium hover:bg-white/8 transition-colors"
                    >
                      <ExternalLink size={11} /> Abrir
                    </Link>
                  )}
                  <button
                    onClick={() => { if (confirm(`Remover "${p.name}"?`)) deleteProject(p.id) }}
                    className="w-8 h-8 rounded-lg border border-red-500/20 bg-red-500/8 text-red-400/60 hover:text-red-400 hover:bg-red-500/15 flex items-center justify-center transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
