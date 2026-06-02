'use client'

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList,
} from 'recharts'
import { DocumentoMerged, Obra } from '@/lib/types'
import { calcularPorObra } from '@/lib/calculations'

interface Props {
  documentos: DocumentoMerged[]
  obras: Obra[]
}

function getColor(avanco: number) {
  if (avanco >= 80) return '#10B981'
  if (avanco >= 50) return '#3B82F6'
  if (avanco >= 25) return '#F59E0B'
  return '#EF4444'
}

export default function ComparativoObras({ documentos, obras }: Props) {
  const raw = calcularPorObra(documentos)
  const data = raw.map(({ obraCodigo, avanco, total, aprovados }) => {
    const obra = obras.find(o => o.codigo === obraCodigo)
    return {
      name: obra?.nome && obra.nome !== obraCodigo ? obra.nome : obraCodigo,
      codigo: obraCodigo,
      avanco: parseFloat(avanco.toFixed(1)),
      label: `${avanco.toFixed(0)}%`,
      total,
      aprovados,
    }
  }).sort((a, b) => b.avanco - a.avanco)

  return (
    <div className="rounded-xl border border-white/6 bg-[#0a1020] p-5">
      <div className="mb-5">
        <h3 className="text-white/80 font-semibold text-sm">Comparativo de Obras</h3>
        <p className="text-white/30 text-xs mt-0.5">% de avanço por obra</p>
      </div>
      <ResponsiveContainer width="100%" height={Math.max(120, data.length * 40)}>
        <BarChart data={data} layout="vertical" margin={{ right: 60, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
          <XAxis
            type="number"
            domain={[0, 100]}
            tick={{ fill: 'rgba(255,255,255,0.2)', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={v => `${v}%`}
          />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={80}
          />
          <Tooltip
            contentStyle={{ background: '#0d1424', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 12 }}
            itemStyle={{ color: '#94a3b8' }}
            labelStyle={{ color: '#f1f5f9' }}
            formatter={(value, name, props) => [`${value}% (${props.payload.aprovados}/${props.payload.total} docs)`, 'Avanço']}
            cursor={{ fill: 'rgba(255,255,255,0.03)' }}
          />
          <Bar dataKey="avanco" maxBarSize={20} radius={[0, 4, 4, 0]}>
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={getColor(entry.avanco)} />
            ))}
            <LabelList
              dataKey="label"
              position="right"
              style={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
