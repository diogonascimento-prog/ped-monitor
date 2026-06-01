'use client'

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { DocumentoMerged, STATUS_COLORS, StatusFinal } from '@/lib/types'
import { calcularPorStatus } from '@/lib/calculations'

export default function StatusDonut({ documentos }: { documentos: DocumentoMerged[] }) {
  const data = calcularPorStatus(documentos).filter(d => d.count > 0)
  const total = documentos.length

  return (
    <div className="rounded-xl border border-white/6 bg-[#0a1020] p-5">
      <div className="mb-4">
        <h3 className="text-white/80 font-semibold text-sm">Distribuição por Status</h3>
        <p className="text-white/30 text-xs mt-0.5">{total} documentos totais</p>
      </div>
      <div className="flex gap-6 items-center">
        <div className="relative shrink-0" style={{ width: 140, height: 140 }}>
          <ResponsiveContainer width={140} height={140}>
            <PieChart>
              <Pie data={data} dataKey="count" cx="50%" cy="50%" innerRadius={46} outerRadius={65} paddingAngle={2} strokeWidth={0}>
                {data.map(entry => (
                  <Cell key={entry.status} fill={STATUS_COLORS[entry.status as StatusFinal] ?? '#4B5563'} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ background: '#0d1424', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 12 }}
                itemStyle={{ color: '#94a3b8' }}
                labelStyle={{ color: '#f1f5f9' }}
                formatter={(v) => [v, 'docs']}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="flex-1 space-y-2 min-w-0">
          {data.map(entry => {
            const pct = total > 0 ? ((entry.count / total) * 100).toFixed(0) : '0'
            return (
              <div key={entry.status} className="flex items-center gap-2">
                <div
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ background: STATUS_COLORS[entry.status as StatusFinal] ?? '#4B5563' }}
                />
                <span className="text-white/50 text-[11px] flex-1 truncate">{entry.status}</span>
                <span className="text-white/70 text-[11px] font-medium tabular-nums shrink-0">{entry.count}</span>
                <span className="text-white/25 text-[10px] w-7 text-right shrink-0">{pct}%</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
