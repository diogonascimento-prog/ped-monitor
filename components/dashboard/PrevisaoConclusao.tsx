'use client'

import { DocumentoMerged } from '@/lib/types'
import { calcularPrevisaoConclusao } from '@/lib/calculations'
import { TrendingUp } from 'lucide-react'

interface Props { documentos: DocumentoMerged[] }

export default function PrevisaoConclusao({ documentos }: Props) {
  const { velocidade, diasRestantes, dataEstimada, aprovados, total } = calcularPrevisaoConclusao(documentos)
  const restam = total - aprovados
  const pct = total > 0 ? (aprovados / total) * 100 : 0

  return (
    <div className="rounded-xl border border-white/6 bg-[#0a1020] p-5">
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp size={14} className="text-white/30" />
        <h3 className="text-white/70 font-semibold text-sm">Previsão de Conclusão</h3>
      </div>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-white/4 border border-white/6 p-3 text-center">
            <div className="text-blue-400 text-xl font-bold tabular-nums">
              {velocidade > 0 ? velocidade.toFixed(1) : '0'}
            </div>
            <div className="text-white/30 text-[11px] mt-0.5">docs/dia</div>
            <div className="text-white/20 text-[10px]">velocidade atual</div>
          </div>
          <div className="rounded-lg bg-white/4 border border-white/6 p-3 text-center">
            <div className="text-amber-400 text-xl font-bold tabular-nums">{restam}</div>
            <div className="text-white/30 text-[11px] mt-0.5">restantes</div>
            <div className="text-white/20 text-[10px]">para aprovar</div>
          </div>
        </div>

        <div className="rounded-lg bg-white/3 border border-white/6 p-3 text-center">
          <div className="text-white/40 text-[11px] mb-1">Previsão de conclusão</div>
          {dataEstimada ? (
            <>
              <div className="text-emerald-400 text-lg font-bold">{dataEstimada}</div>
              {diasRestantes !== null && (
                <div className="text-white/25 text-xs mt-0.5">{diasRestantes} dias restantes</div>
              )}
            </>
          ) : (
            <div className="text-white/30 text-sm font-medium">
              {restam === 0 ? 'Concluído!' : 'Velocidade insuficiente'}
            </div>
          )}
        </div>

        {/* Linear progress */}
        <div>
          <div className="flex justify-between text-[11px] text-white/30 mb-1.5">
            <span>{aprovados} aprovados</span>
            <span>{pct.toFixed(0)}%</span>
          </div>
          <div className="h-2 bg-white/5 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${pct}%`,
                background: pct >= 80 ? '#10B981' : pct >= 50 ? '#3B82F6' : pct >= 25 ? '#F59E0B' : '#EF4444',
              }}
            />
          </div>
          <div className="text-white/20 text-[10px] mt-1">baseado nos últimos 30 dias</div>
        </div>
      </div>
    </div>
  )
}
