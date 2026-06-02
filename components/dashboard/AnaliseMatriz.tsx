'use client'

import { useMemo, useState } from 'react'
import { DocumentoMerged, Obra } from '@/lib/types'
import { calcularMatriz, MatrizRow, MatrizTotais } from '@/lib/calculations'
import { usePED } from '@/lib/store'
import { Download, ChevronDown, ChevronRight } from 'lucide-react'
import * as XLSX from 'xlsx'

interface Props {
  documentos: DocumentoMerged[]
  obras: Obra[]
}

// ─── Column config ────────────────────────────────────────────────────────────
const COLS = [
  { key: 'previsto',       label: 'Previsto',      color: '#94a3b8', bg: 'bg-white/5',            border: 'border-white/10' },
  { key: 'emitido',        label: 'Emitido',        color: '#60a5fa', bg: 'bg-blue-500/8',         border: 'border-blue-500/15' },
  { key: 'emAnalise',      label: 'Em Análise',     color: '#fb923c', bg: 'bg-orange-500/8',       border: 'border-orange-500/15' },
  { key: 'emRevisao',      label: 'Em Revisão',     color: '#a78bfa', bg: 'bg-violet-500/8',       border: 'border-violet-500/15' },
  { key: 'reprovado',      label: 'Reprovado',      color: '#f87171', bg: 'bg-red-500/8',          border: 'border-red-500/15' },
  { key: 'aprovadoComent', label: 'Ap. c/ Coment.', color: '#fbbf24', bg: 'bg-amber-500/8',       border: 'border-amber-500/15' },
  { key: 'aprovado',       label: 'Aprovado',       color: '#34d399', bg: 'bg-emerald-500/8',      border: 'border-emerald-500/15' },
  { key: 'liberado',       label: 'Liberado p/ Obra',color: '#22d3ee', bg: 'bg-cyan-500/8',       border: 'border-cyan-500/15' },
] as const

type ColKey = typeof COLS[number]['key']

function pct(val: number, total: number) {
  return total > 0 ? ((val / total) * 100) : 0
}

function Cell({ value, total, color, bg, border }: {
  value: number; total: number; color: string; bg: string; border: string
}) {
  const p = pct(value, total)
  if (value === 0) return (
    <td className={`px-3 py-0 text-center border-b border-white/4`}>
      <span className="text-white/15 text-xs">—</span>
    </td>
  )
  return (
    <td className={`px-3 py-2.5 text-center border-b border-white/4 group/cell relative`}>
      <div className="flex flex-col items-center gap-0.5">
        <span className="text-sm font-semibold tabular-nums" style={{ color }}>{value}</span>
        {p > 0 && <span className="text-[9px] tabular-nums" style={{ color, opacity: 0.5 }}>{p.toFixed(0)}%</span>}
      </div>
      {/* Mini bar bottom */}
      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/4 overflow-hidden">
        <div className="h-full transition-all" style={{ width: `${p}%`, background: color, opacity: 0.6 }} />
      </div>
    </td>
  )
}

function TotaisRow({ totais }: { totais: MatrizTotais }) {
  return (
    <tr className="bg-gradient-to-r from-blue-500/8 to-indigo-500/8 border-t-2 border-white/10">
      <td className="px-4 py-3 text-white/60 text-xs font-bold uppercase tracking-wider" colSpan={2}>
        TOTAL
      </td>
      {COLS.map(col => {
        const val = totais[col.key as ColKey]
        const p = pct(val, totais.previsto)
        return (
          <td key={col.key} className="px-3 py-3 text-center">
            <div className="flex flex-col items-center gap-0.5">
              <span className="font-bold text-sm tabular-nums" style={{ color: col.color }}>{val}</span>
              {p > 0 && col.key !== 'previsto' && (
                <span className="text-[9px] tabular-nums" style={{ color: col.color, opacity: 0.6 }}>{p.toFixed(1)}%</span>
              )}
            </div>
          </td>
        )
      })}
    </tr>
  )
}

function ObraSection({ obraCodigo, obraNome, rows, totais }: {
  obraCodigo: string; obraNome: string; rows: MatrizRow[]; totais: MatrizTotais
}) {
  const [collapsed, setCollapsed] = useState(false)
  const { setActiveObraCodigo } = usePED()

  // Obra subtotals
  const sub = rows.reduce((acc, r) => ({
    previsto:       acc.previsto       + r.previsto,
    emitido:        acc.emitido        + r.emitido,
    emAnalise:      acc.emAnalise      + r.emAnalise,
    emRevisao:      acc.emRevisao      + r.emRevisao,
    reprovado:      acc.reprovado      + r.reprovado,
    aprovadoComent: acc.aprovadoComent + r.aprovadoComent,
    aprovado:       acc.aprovado       + r.aprovado,
    liberado:       acc.liberado       + r.liberado,
    cancelado:      acc.cancelado      + r.cancelado,
  }), { previsto:0, emitido:0, emAnalise:0, emRevisao:0, reprovado:0, aprovadoComent:0, aprovado:0, liberado:0, cancelado:0 })

  const aprovacaoTotal = sub.aprovado + sub.liberado + sub.aprovadoComent
  const avancoObra = pct(aprovacaoTotal, sub.previsto)
  const avancoColor = avancoObra >= 80 ? '#34d399' : avancoObra >= 50 ? '#60a5fa' : avancoObra >= 25 ? '#fbbf24' : '#f87171'

  return (
    <>
      {/* Obra header row */}
      <tr className="bg-white/4 border-t border-white/8 cursor-pointer select-none hover:bg-white/6 transition-colors"
          onClick={() => setCollapsed(v => !v)}>
        <td className="px-4 py-2.5" colSpan={2}>
          <div className="flex items-center gap-2.5">
            {collapsed
              ? <ChevronRight size={13} className="text-white/30 shrink-0" />
              : <ChevronDown size={13} className="text-white/30 shrink-0" />
            }
            <button
              onClick={e => { e.stopPropagation(); setActiveObraCodigo(obraCodigo) }}
              className="flex items-center gap-2 group/link"
            >
              <span className="font-mono text-[10px] bg-blue-500/10 text-blue-300/70 px-1.5 py-0.5 rounded border border-blue-500/15">{obraCodigo}</span>
              <span className="text-white/70 text-xs font-semibold group-hover/link:text-blue-300 transition-colors">{obraNome}</span>
            </button>
            {/* Mini progress pill */}
            <div className="ml-auto flex items-center gap-2">
              <div className="w-20 h-1.5 bg-white/8 rounded-full overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${avancoObra}%`, background: avancoColor }} />
              </div>
              <span className="text-[11px] font-bold tabular-nums" style={{ color: avancoColor }}>{avancoObra.toFixed(0)}%</span>
              <span className="text-white/20 text-[10px]">{sub.previsto} docs</span>
            </div>
          </div>
        </td>
        {COLS.map(col => {
          const val = sub[col.key as keyof typeof sub] ?? 0
          const p = pct(val, sub.previsto)
          return (
            <td key={col.key} className="px-3 py-2.5 text-center">
              {val > 0 ? (
                <span className="text-xs font-semibold tabular-nums" style={{ color: col.color }}>
                  {val}
                  {col.key !== 'previsto' && <span className="text-[9px] ml-0.5 opacity-50">{p.toFixed(0)}%</span>}
                </span>
              ) : <span className="text-white/15 text-xs">—</span>}
            </td>
          )
        })}
      </tr>

      {/* Disciplina rows */}
      {!collapsed && rows.map((row, i) => (
        <tr key={i} className="hover:bg-white/2 transition-colors group">
          <td className="pl-10 pr-3 py-2.5 border-b border-white/4 w-4">
            <div className="w-px h-4 bg-white/10 mx-auto" />
          </td>
          <td className="px-3 py-2.5 border-b border-white/4">
            <span className="text-white/50 text-xs font-medium">{row.disciplina}</span>
          </td>
          {COLS.map(col => (
            <Cell
              key={col.key}
              value={row[col.key as ColKey]}
              total={row.previsto}
              color={col.color}
              bg={col.bg}
              border={col.border}
            />
          ))}
        </tr>
      ))}
    </>
  )
}

function exportExcel(rows: MatrizRow[], totais: MatrizTotais) {
  const data = rows.map(r => ({
    'Subestação': r.obraNome,
    'Disciplina': r.disciplina,
    'Previsto': r.previsto,
    'Emitido': r.emitido,
    'Em Análise': r.emAnalise,
    'Em Revisão': r.emRevisao,
    'Reprovado': r.reprovado,
    'Ap. c/ Coment.': r.aprovadoComent,
    'Aprovado': r.aprovado,
    'Liberado p/ Obra': r.liberado,
  }))
  data.push({
    'Subestação': 'TOTAL',
    'Disciplina': '',
    'Previsto': totais.previsto,
    'Emitido': totais.emitido,
    'Em Análise': totais.emAnalise,
    'Em Revisão': totais.emRevisao,
    'Reprovado': totais.reprovado,
    'Ap. c/ Coment.': totais.aprovadoComent,
    'Aprovado': totais.aprovado,
    'Liberado p/ Obra': totais.liberado,
  })
  const ws = XLSX.utils.json_to_sheet(data)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Análise Matricial')
  XLSX.writeFile(wb, 'analise_matricial.xlsx')
}

export default function AnaliseMatriz({ documentos, obras }: Props) {
  const obraNomes = useMemo(() =>
    Object.fromEntries(obras.map(o => [o.codigo, o.nome])),
    [obras]
  )

  const { rows, totais } = useMemo(
    () => calcularMatriz(documentos, obraNomes),
    [documentos, obraNomes]
  )

  // Group rows by obra
  const byObra = useMemo(() => {
    const map = new Map<string, MatrizRow[]>()
    for (const row of rows) {
      if (!map.has(row.obraCodigo)) map.set(row.obraCodigo, [])
      map.get(row.obraCodigo)!.push(row)
    }
    return map
  }, [rows])

  const aprovacaoGeral = pct(totais.aprovado + totais.liberado + totais.aprovadoComent, totais.previsto)

  return (
    <div className="rounded-xl border border-white/6 bg-[#0a1020] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/6">
        <div>
          <h3 className="text-white/80 font-semibold text-sm">Análise Matricial</h3>
          <p className="text-white/30 text-xs mt-0.5">
            Subestação × Disciplina — {totais.previsto} documentos · {aprovacaoGeral.toFixed(1)}% concluído
          </p>
        </div>
        <button
          onClick={() => exportExcel(rows, totais)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/10 bg-white/4 text-white/40 hover:bg-white/8 hover:text-white/70 text-xs font-medium transition-all"
        >
          <Download size={12} /> Excel
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/8">
              <th className="px-4 py-3 text-left text-[10px] font-semibold text-white/25 uppercase tracking-wider whitespace-nowrap w-10" />
              <th className="px-3 py-3 text-left text-[10px] font-semibold text-white/25 uppercase tracking-wider whitespace-nowrap">
                Disciplina
              </th>
              {COLS.map(col => (
                <th key={col.key} className={`px-3 py-3 text-center text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap border-l border-white/4`}
                    style={{ color: col.color }}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from(byObra.entries()).map(([obraCodigo, obraRows]) => (
              <ObraSection
                key={obraCodigo}
                obraCodigo={obraCodigo}
                obraNome={obraNomes[obraCodigo] ?? obraCodigo}
                rows={obraRows}
                totais={totais}
              />
            ))}
            <TotaisRow totais={totais} />
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 px-5 py-3 border-t border-white/5">
        {COLS.map(col => (
          <div key={col.key} className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full" style={{ background: col.color }} />
            <span className="text-white/25 text-[10px]">{col.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
