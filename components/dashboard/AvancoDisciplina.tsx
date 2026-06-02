'use client'

import { DocumentoMerged } from '@/lib/types'
import { calcularPorDisciplina } from '@/lib/calculations'

interface Props {
  documentos: DocumentoMerged[]
  metas?: Record<string, number>
}

export default function AvancoDisciplina({ documentos, metas = {} }: Props) {
  const data = calcularPorDisciplina(documentos)

  return (
    <div className="rounded-xl border border-white/6 bg-[#0a1020] p-5">
      <div className="mb-5">
        <h3 className="text-white/80 font-semibold text-sm">Avanço por Disciplina</h3>
        <p className="text-white/30 text-xs mt-0.5">% aprovados + liberados por área</p>
      </div>
      <div className="space-y-3">
        {data.map(({ disciplina, avanco, total, aprovados }) => {
          const pct = avanco
          const color =
            pct >= 80 ? '#10B981' :
            pct >= 50 ? '#3B82F6' :
            pct >= 25 ? '#F59E0B' : '#EF4444'
          const meta = metas[disciplina]

          return (
            <div key={disciplina}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-white/60 text-[12px] font-medium">{disciplina}</span>
                <div className="flex items-center gap-2">
                  <span className="text-white/30 text-[11px]">{aprovados}/{total} docs</span>
                  <span className="text-[12px] font-semibold tabular-nums" style={{ color }}>
                    {pct.toFixed(0)}%
                  </span>
                  {meta !== undefined && (
                    <span className="text-white/20 text-[10px]">meta: {meta}%</span>
                  )}
                </div>
              </div>
              <div className="relative h-1.5 bg-white/5 rounded-full overflow-visible">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${pct}%`, background: color }}
                />
                {/* Goal marker */}
                {meta !== undefined && meta > 0 && meta <= 100 && (
                  <div
                    className="absolute top-1/2 -translate-y-1/2 w-0.5 h-3 bg-white/40 rounded-full"
                    style={{ left: `${meta}%` }}
                    title={`Meta: ${meta}%`}
                  />
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
