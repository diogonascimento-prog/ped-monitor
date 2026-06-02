'use client'

import { useState } from 'react'
import { DocumentoMerged } from '@/lib/types'
import { calcularPorDisciplina } from '@/lib/calculations'
import { usePED } from '@/lib/store'
import { Pencil, Check, X, Target } from 'lucide-react'

interface Props {
  documentos: DocumentoMerged[]
  metas: Record<string, number>
  projectId: string
}

function MetaRow({
  disciplina, avanco, total, aprovados, meta, projectId,
}: {
  disciplina: string; avanco: number; total: number; aprovados: number; meta: number; projectId: string
}) {
  const { updateMeta } = usePED()
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(String(meta))

  function save() {
    const n = parseFloat(value)
    if (!isNaN(n) && n >= 0 && n <= 100) updateMeta(projectId, disciplina, n)
    setEditing(false)
  }

  const diff = avanco - meta
  const statusIcon = diff >= 0 ? '✓' : diff >= -10 ? '⚠' : '✗'
  const statusColor = diff >= 0 ? 'text-emerald-400' : diff >= -10 ? 'text-amber-400' : 'text-red-400'

  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-white/4 last:border-0">
      <span className={`text-sm font-bold w-5 text-center ${statusColor}`}>{statusIcon}</span>
      <span className="text-white/60 text-xs flex-1 font-medium">{disciplina}</span>
      <span className="text-white/30 text-xs tabular-nums w-14 text-right">{aprovados}/{total}</span>
      <span
        className="text-xs font-bold tabular-nums w-10 text-right"
        style={{ color: avanco >= meta ? '#10B981' : '#EF4444' }}
      >
        {avanco.toFixed(0)}%
      </span>

      {editing ? (
        <div className="flex items-center gap-1">
          <input
            className="w-12 bg-white/10 border border-blue-500/40 rounded px-1.5 py-0.5 text-white/80 text-xs outline-none focus:ring-1 focus:ring-blue-500/50 text-center"
            value={value}
            onChange={e => setValue(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false) }}
            autoFocus
          />
          <button onClick={save} className="w-5 h-5 rounded flex items-center justify-center text-emerald-400 hover:bg-emerald-500/15">
            <Check size={10} />
          </button>
          <button onClick={() => setEditing(false)} className="w-5 h-5 rounded flex items-center justify-center text-white/30 hover:bg-white/8">
            <X size={10} />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-1.5 group/meta">
          <span className="text-white/25 text-xs tabular-nums w-8 text-right">
            meta: {meta}%
          </span>
          <button
            onClick={() => setEditing(true)}
            className="w-5 h-5 rounded flex items-center justify-center text-white/20 hover:text-blue-400 hover:bg-blue-500/10 opacity-0 group-hover/meta:opacity-100 transition-all"
          >
            <Pencil size={9} />
          </button>
        </div>
      )}
    </div>
  )
}

export default function MetasDisciplina({ documentos, metas, projectId }: Props) {
  const data = calcularPorDisciplina(documentos)

  return (
    <div className="rounded-xl border border-white/6 bg-[#0a1020] p-5">
      <div className="flex items-center gap-2 mb-4">
        <Target size={14} className="text-white/30" />
        <h3 className="text-white/70 font-semibold text-sm">Metas por Disciplina</h3>
        <p className="text-white/25 text-xs ml-1">· clique no lápis para editar meta</p>
      </div>
      {data.length === 0 ? (
        <p className="text-white/20 text-sm text-center py-6">Sem dados de disciplinas.</p>
      ) : (
        <div>
          {data.map(({ disciplina, avanco, total, aprovados }) => (
            <MetaRow
              key={disciplina}
              disciplina={disciplina}
              avanco={avanco}
              total={total}
              aprovados={aprovados}
              meta={metas[disciplina] ?? 100}
              projectId={projectId}
            />
          ))}
        </div>
      )}
    </div>
  )
}
