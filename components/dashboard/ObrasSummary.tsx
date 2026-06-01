'use client'

import { DocumentoMerged, Obra } from '@/lib/types'
import { calcularPorObra } from '@/lib/calculations'
import { usePED } from '@/lib/store'
import { MapPin } from 'lucide-react'

interface Props {
  documentos: DocumentoMerged[]
  obras: Obra[]
}

export default function ObrasSummary({ documentos, obras }: Props) {
  const { setActiveObraCodigo } = usePED()
  const porObra = calcularPorObra(documentos)

  return (
    <div className="rounded-xl border border-white/6 bg-[#0a1020] p-5">
      <div className="flex items-center gap-2 mb-4">
        <MapPin size={13} className="text-white/30" />
        <h3 className="text-white/70 font-semibold text-sm">Resumo por Obra</h3>
        <span className="text-white/25 text-xs">· clique para filtrar</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3">
        {porObra.map(({ obraCodigo, total, aprovados, emAnalise, avanco }) => {
          const obra = obras.find(o => o.codigo === obraCodigo)
          const nome = obra?.nome !== obra?.codigo ? obra?.nome : obraCodigo
          const color = avanco >= 80 ? '#10B981' : avanco >= 50 ? '#3B82F6' : avanco >= 25 ? '#F59E0B' : '#EF4444'

          return (
            <button
              key={obraCodigo}
              onClick={() => setActiveObraCodigo(obraCodigo)}
              className="rounded-xl border border-white/6 bg-white/2 hover:bg-white/5 hover:border-white/12 p-3.5 text-left transition-all group"
            >
              <div className="flex items-center justify-between mb-2.5">
                <span className="font-mono text-[11px] font-bold text-white/50 bg-white/5 px-1.5 py-0.5 rounded">
                  {obraCodigo}
                </span>
                <span className="text-[11px] font-bold tabular-nums" style={{ color }}>
                  {avanco.toFixed(0)}%
                </span>
              </div>
              {nome && nome !== obraCodigo && (
                <div className="text-white/40 text-[10px] font-medium truncate mb-2">{nome}</div>
              )}
              <div className="h-1 bg-white/5 rounded-full overflow-hidden mb-2.5">
                <div className="h-full rounded-full" style={{ width: `${avanco}%`, background: color }} />
              </div>
              <div className="flex justify-between text-[10px] text-white/25">
                <span>{total} docs</span>
                {emAnalise > 0 && <span className="text-amber-400/60">{emAnalise} análise</span>}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
