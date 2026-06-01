'use client'

import { DocumentoMerged } from '@/lib/types'
import { calcularKPIs } from '@/lib/calculations'
import { FileText, CheckCircle2, Clock4, XCircle, TrendingUp, SendHorizonal } from 'lucide-react'

interface Props { documentos: DocumentoMerged[] }

export default function KPICards({ documentos }: Props) {
  const k = calcularKPIs(documentos)

  const cards = [
    {
      label: 'Total de Documentos',
      value: k.total.toLocaleString('pt-BR'),
      sub: 'base do projeto',
      icon: FileText,
      color: 'text-slate-300',
      iconBg: 'bg-slate-700/50',
      border: 'border-white/6',
    },
    {
      label: 'Emitidos',
      value: k.emitidos.toLocaleString('pt-BR'),
      sub: `${k.total > 0 ? ((k.emitidos / k.total) * 100).toFixed(0) : 0}% do total`,
      icon: SendHorizonal,
      color: 'text-blue-400',
      iconBg: 'bg-blue-500/10',
      border: 'border-blue-500/15',
    },
    {
      label: 'Aprovados / Liberados',
      value: k.aprovados.toLocaleString('pt-BR'),
      sub: `${k.total > 0 ? ((k.aprovados / k.total) * 100).toFixed(0) : 0}% do total`,
      icon: CheckCircle2,
      color: 'text-emerald-400',
      iconBg: 'bg-emerald-500/10',
      border: 'border-emerald-500/15',
    },
    {
      label: '% Avanço Geral',
      value: `${k.avancoGeral.toFixed(1)}%`,
      sub: 'aprovados + liberados',
      icon: TrendingUp,
      color: 'text-indigo-400',
      iconBg: 'bg-indigo-500/10',
      border: 'border-indigo-500/15',
      highlight: true,
    },
    {
      label: 'Em Análise',
      value: k.emAnalise.toLocaleString('pt-BR'),
      sub: 'aguardando resposta',
      icon: Clock4,
      color: 'text-amber-400',
      iconBg: 'bg-amber-500/10',
      border: 'border-amber-500/15',
    },
    {
      label: 'Reprovados',
      value: k.reprovados.toLocaleString('pt-BR'),
      sub: 'requerem ação',
      icon: XCircle,
      color: 'text-red-400',
      iconBg: 'bg-red-500/10',
      border: 'border-red-500/15',
    },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
      {cards.map(({ label, value, sub, icon: Icon, color, iconBg, border, highlight }) => (
        <div
          key={label}
          className={`relative rounded-xl border bg-[#0a1020] p-4 overflow-hidden transition-all hover:border-white/10 ${border} ${highlight ? 'glow-blue' : ''}`}
        >
          {highlight && (
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-indigo-500/5 pointer-events-none" />
          )}
          <div className="flex items-start justify-between mb-3">
            <div className={`p-1.5 rounded-lg ${iconBg}`}>
              <Icon size={14} className={color} />
            </div>
          </div>
          <div className={`text-2xl font-bold tracking-tight mb-0.5 ${color}`}>{value}</div>
          <div className="text-white/30 text-[11px] font-medium">{label}</div>
          <div className="text-white/20 text-[10px] mt-0.5">{sub}</div>
        </div>
      ))}
    </div>
  )
}
