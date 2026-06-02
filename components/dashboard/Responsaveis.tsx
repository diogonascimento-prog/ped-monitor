'use client'

import { DocumentoMerged } from '@/lib/types'
import { calcularPorResponsavel } from '@/lib/calculations'
import { Users } from 'lucide-react'

interface Props { documentos: DocumentoMerged[] }

export default function Responsaveis({ documentos }: Props) {
  const data = calcularPorResponsavel(documentos).slice(0, 8)

  return (
    <div className="rounded-xl border border-white/6 bg-[#0a1020] p-5">
      <div className="flex items-center gap-2 mb-4">
        <Users size={14} className="text-white/30" />
        <h3 className="text-white/70 font-semibold text-sm">Responsáveis</h3>
        <p className="text-white/25 text-xs ml-1">· top pendências por responsável</p>
      </div>
      {data.length === 0 ? (
        <p className="text-white/20 text-sm text-center py-6">Sem dados de responsáveis.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {data.map(({ responsavel, pendentes, reprovados }) => (
            <div key={responsavel} className="rounded-lg border border-white/6 bg-white/3 p-3 space-y-1.5">
              <div className="text-white/60 text-xs font-medium truncate" title={responsavel}>
                {responsavel}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/40 text-xs">{pendentes} pend.</span>
                {reprovados > 0 && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-500/15 text-red-400 border border-red-500/20">
                    {reprovados} reprov.
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
