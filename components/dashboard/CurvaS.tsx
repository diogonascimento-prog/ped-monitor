'use client'

import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { DocumentoMerged } from '@/lib/types'
import { calcularCurvaS } from '@/lib/calculations'

export default function CurvaS({ documentos }: { documentos: DocumentoMerged[] }) {
  const data = calcularCurvaS(documentos)

  if (data.length === 0) {
    return (
      <div className="rounded-xl border border-white/6 bg-[#0a1020] p-5 flex flex-col items-center justify-center h-64 gap-3">
        <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center">
          <span className="text-white/20 text-lg">∿</span>
        </div>
        <p className="text-white/25 text-sm">Sem dados de aprovação disponíveis</p>
        <p className="text-white/15 text-xs">Faça upload do export do GED para visualizar</p>
      </div>
    )
  }

  const maxVal = data[data.length - 1]?.acumulado ?? 0

  return (
    <div className="rounded-xl border border-white/6 bg-[#0a1020] p-5">
      <div className="flex items-start justify-between mb-5">
        <div>
          <h3 className="text-white/80 font-semibold text-sm">Curva S — Aprovações</h3>
          <p className="text-white/30 text-xs mt-0.5">Acumulado de documentos aprovados/mês</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-blue-400 tabular-nums">{maxVal}</div>
          <div className="text-white/25 text-[10px]">total acumulado</div>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={data} margin={{ left: -20 }}>
          <defs>
            <linearGradient id="gradBlue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
          <XAxis
            dataKey="mes"
            tick={{ fill: 'rgba(255,255,255,0.25)', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            tick={{ fill: 'rgba(255,255,255,0.2)', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{ background: '#0d1424', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 12 }}
            itemStyle={{ color: '#94a3b8' }}
            labelStyle={{ color: '#f1f5f9' }}
          />
          <Area
            type="monotone"
            dataKey="acumulado"
            stroke="#3B82F6"
            strokeWidth={2}
            fill="url(#gradBlue)"
            name="Acumulado"
            dot={false}
          />
          <Area
            type="monotone"
            dataKey="count"
            stroke="#10B981"
            strokeWidth={1.5}
            fill="none"
            strokeDasharray="4 2"
            name="No mês"
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
