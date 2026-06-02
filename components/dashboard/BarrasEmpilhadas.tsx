'use client'

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { DocumentoMerged, STATUS_COLORS, ALL_STATUS, StatusFinal } from '@/lib/types'
import { calcularPorDisciplina } from '@/lib/calculations'

export default function BarrasEmpilhadas({ documentos }: { documentos: DocumentoMerged[] }) {
  // calcularPorDisciplina already uses groupDisciplina internally
  const raw = calcularPorDisciplina(documentos)
  const data = raw.map(({ disciplina, porStatus }) => ({ disciplina, ...porStatus }))
  const statusPresentes = ALL_STATUS.filter(s =>
    data.some(d => ((d as unknown) as Record<string, number>)[s] > 0)
  )

  return (
    <div className="rounded-xl border border-white/6 bg-[#0a1020] p-5">
      <div className="mb-5">
        <h3 className="text-white/80 font-semibold text-sm">Composição por Disciplina</h3>
        <p className="text-white/30 text-xs mt-0.5">Status empilhados por área técnica</p>
      </div>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={data} margin={{ bottom: 16, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
          <XAxis
            dataKey="disciplina"
            tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            angle={-20}
            textAnchor="end"
            height={40}
          />
          <YAxis
            tick={{ fill: 'rgba(255,255,255,0.2)', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{ background: '#0d1424', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 12 }}
            itemStyle={{ color: '#94a3b8' }}
            labelStyle={{ color: '#f1f5f9', marginBottom: 6 }}
            cursor={{ fill: 'rgba(255,255,255,0.03)' }}
          />
          {statusPresentes.map(status => (
            <Bar
              key={status}
              dataKey={status}
              stackId="a"
              fill={STATUS_COLORS[status as StatusFinal]}
              maxBarSize={36}
              radius={status === statusPresentes[statusPresentes.length - 1] ? [3, 3, 0, 0] : undefined}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
      <div className="flex flex-wrap gap-x-3 gap-y-1.5 mt-2">
        {statusPresentes.map(s => (
          <div key={s} className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-sm" style={{ background: STATUS_COLORS[s as StatusFinal] }} />
            <span className="text-white/30 text-[10px]">{s}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
