'use client'

import { useMemo } from 'react'
import { DocumentoMerged } from '@/lib/types'
import { isAprovado } from '@/lib/calculations'
import { AlertTriangle, Clock } from 'lucide-react'

interface Props { documentos: DocumentoMerged[] }

function semaforo(diasAte: number) {
  if (diasAte <= 7) return { label: 'Crítico (≤7 dias)', color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20', dot: 'bg-red-400' }
  if (diasAte <= 15) return { label: 'Atenção (8–15 dias)', color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20', dot: 'bg-amber-400' }
  return { label: 'Aviso (16–30 dias)', color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/20', dot: 'bg-yellow-400' }
}

function DocItem({ doc, diasAte }: { doc: DocumentoMerged; diasAte: number }) {
  const s = semaforo(diasAte)
  return (
    <div className="flex items-center gap-3 py-2 px-3 rounded-lg hover:bg-white/3 transition-colors">
      <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${s.dot}`} />
      <span className="font-mono text-[10px] bg-blue-500/10 text-blue-300/80 px-1.5 py-0.5 rounded border border-blue-500/15 shrink-0">
        {doc.codigoEngie}
      </span>
      <span className="font-mono text-[10px] bg-white/6 text-white/40 px-1.5 py-0.5 rounded border border-white/8 shrink-0">
        {doc.obraCodigo}
      </span>
      <span className="text-white/35 text-xs shrink-0">{doc.disciplina}</span>
      <span className="text-white/25 text-[11px] ml-auto shrink-0 tabular-nums">
        {diasAte <= 0 ? 'Hoje' : `${diasAte}d`}
      </span>
    </div>
  )
}

function Section({
  title, docs, diasFn, color, border, bg,
}: {
  title: string
  docs: DocumentoMerged[]
  diasFn: (d: DocumentoMerged) => number
  color: string
  border: string
  bg: string
}) {
  const shown = docs.slice(0, 5)
  const extra = docs.length - shown.length

  if (docs.length === 0) return null

  return (
    <div className={`rounded-xl border ${border} ${bg} p-4 flex-1 min-w-0`}>
      <div className={`flex items-center gap-2 mb-3 ${color}`}>
        <AlertTriangle size={13} />
        <span className="text-xs font-semibold">{title}</span>
        <span className={`ml-auto text-[10px] font-bold tabular-nums`}>{docs.length}</span>
      </div>
      <div className="space-y-0.5">
        {shown.map(d => <DocItem key={d.codigoEngie} doc={d} diasAte={diasFn(d)} />)}
        {extra > 0 && (
          <div className="text-white/25 text-[11px] px-3 pt-1">+ {extra} mais</div>
        )}
      </div>
    </div>
  )
}

export default function DocumentosRisco({ documentos }: Props) {
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0)

  const { criticos, atencao, aviso } = useMemo(() => {
    const naoPendentes = documentos.filter(d => !isAprovado(d.statusFinal) && d.dataPrevista)
    const criticos: DocumentoMerged[] = []
    const atencao: DocumentoMerged[] = []
    const aviso: DocumentoMerged[] = []

    for (const d of naoPendentes) {
      let dp: Date
      const isoMatch = d.dataPrevista.match(/^(\d{4})-(\d{2})-(\d{2})$/)
      const brMatch = d.dataPrevista.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
      if (isoMatch) dp = new Date(d.dataPrevista)
      else if (brMatch) dp = new Date(`${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`)
      else continue

      dp.setHours(0, 0, 0, 0)
      const diff = Math.ceil((dp.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24))
      if (diff <= 7) criticos.push(d)
      else if (diff <= 15) atencao.push(d)
      else if (diff <= 30) aviso.push(d)
    }
    return { criticos, atencao, aviso }
  }, [documentos, hoje])

  const getDias = (d: DocumentoMerged) => {
    const isoMatch = d.dataPrevista.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    const brMatch = d.dataPrevista.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
    let dp: Date
    if (isoMatch) dp = new Date(d.dataPrevista)
    else if (brMatch) dp = new Date(`${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`)
    else return 0
    dp.setHours(0, 0, 0, 0)
    return Math.ceil((dp.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24))
  }

  const total = criticos.length + atencao.length + aviso.length

  return (
    <div className="rounded-xl border border-white/6 bg-[#0a1020] p-5">
      <div className="flex items-center gap-2 mb-4">
        <Clock size={14} className="text-white/30" />
        <h3 className="text-white/70 font-semibold text-sm">Documentos em Risco</h3>
        <span className="text-white/25 text-xs">· previsão próxima, não aprovados</span>
        {total === 0 && <span className="ml-auto text-emerald-400 text-xs font-medium">Nenhum em risco</span>}
      </div>
      {total === 0 ? (
        <p className="text-white/20 text-sm text-center py-6">Nenhum documento em risco nos próximos 30 dias.</p>
      ) : (
        <div className="flex gap-4 flex-wrap">
          <Section
            title="Crítico (≤7 dias)"
            docs={criticos}
            diasFn={getDias}
            color="text-red-400"
            border="border-red-500/20"
            bg="bg-red-500/5"
          />
          <Section
            title="Atenção (8–15 dias)"
            docs={atencao}
            diasFn={getDias}
            color="text-amber-400"
            border="border-amber-500/20"
            bg="bg-amber-500/5"
          />
          <Section
            title="Aviso (16–30 dias)"
            docs={aviso}
            diasFn={getDias}
            color="text-yellow-400"
            border="border-yellow-500/20"
            bg="bg-yellow-500/5"
          />
        </div>
      )}
    </div>
  )
}
