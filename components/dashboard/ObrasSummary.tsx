'use client'

import { useState, useRef, useEffect } from 'react'
import { DocumentoMerged, Obra } from '@/lib/types'
import { calcularPorObra } from '@/lib/calculations'
import { usePED } from '@/lib/store'
import { MapPin, Pencil, Check, X } from 'lucide-react'

interface Props {
  documentos: DocumentoMerged[]
  obras: Obra[]
}

function ObraCard({
  obra, total, aprovados, emAnalise, avanco, projectId,
}: {
  obra: Obra; total: number; aprovados: number; emAnalise: number; avanco: number; projectId: string
}) {
  const { updateObraNome, setActiveObraCodigo } = usePED()
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(obra.nome)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { if (editing) { inputRef.current?.focus(); inputRef.current?.select() } }, [editing])

  function save() {
    const trimmed = value.trim()
    if (trimmed && trimmed !== obra.nome) updateObraNome(projectId, obra.codigo, trimmed)
    else setValue(obra.nome)
    setEditing(false)
  }

  function cancel() { setValue(obra.nome); setEditing(false) }

  const color = avanco >= 80 ? '#10B981' : avanco >= 50 ? '#3B82F6' : avanco >= 25 ? '#F59E0B' : '#EF4444'

  return (
    <div className="rounded-xl border border-white/6 bg-white/2 hover:bg-white/4 p-4 transition-all group relative">
      {/* Header: code + edit */}
      <div className="flex items-center justify-between mb-2.5">
        <span className="font-mono text-[10px] font-bold text-white/40 bg-white/6 px-1.5 py-0.5 rounded border border-white/8">
          {obra.codigo}
        </span>
        <div className="flex items-center gap-1">
          {editing ? (
            <>
              <button onClick={save} className="w-5 h-5 rounded flex items-center justify-center text-emerald-400 hover:bg-emerald-500/15">
                <Check size={11} />
              </button>
              <button onClick={cancel} className="w-5 h-5 rounded flex items-center justify-center text-white/30 hover:bg-white/8">
                <X size={11} />
              </button>
            </>
          ) : (
            <button
              onClick={e => { e.stopPropagation(); setEditing(true) }}
              className="w-5 h-5 rounded flex items-center justify-center text-white/20 hover:text-blue-400 hover:bg-blue-500/10 opacity-0 group-hover:opacity-100 transition-all"
            >
              <Pencil size={10} />
            </button>
          )}
          <span className="text-[11px] font-bold tabular-nums" style={{ color }}>{avanco.toFixed(0)}%</span>
        </div>
      </div>

      {/* Nome editável */}
      {editing ? (
        <input
          ref={inputRef}
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') cancel() }}
          onClick={e => e.stopPropagation()}
          className="w-full bg-white/8 border border-blue-500/40 rounded-md px-2 py-1 text-white/80 text-xs outline-none focus:ring-1 focus:ring-blue-500/50 mb-2"
          placeholder="Nome da obra..."
        />
      ) : (
        <button
          onClick={() => setActiveObraCodigo(obra.codigo)}
          className="w-full text-left mb-2 group/name"
        >
          <div className="text-white/60 text-xs font-medium truncate group-hover/name:text-blue-300 transition-colors">
            {obra.nome !== obra.codigo
              ? obra.nome
              : <span className="text-white/25 italic">clique para filtrar</span>
            }
          </div>
        </button>
      )}

      {/* Progress bar */}
      <div className="h-1 bg-white/5 rounded-full overflow-hidden mb-3">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${avanco}%`, background: color }} />
      </div>

      {/* Stats */}
      <div className="flex justify-between text-[10px] text-white/25">
        <span>{total} docs</span>
        <span>{aprovados} aprov.</span>
        {emAnalise > 0 && <span className="text-amber-400/60">{emAnalise} análise</span>}
      </div>
    </div>
  )
}

export default function ObrasSummary({ documentos, obras }: Props) {
  const { activeProject } = usePED()
  const porObra = calcularPorObra(documentos)

  if (!activeProject) return null

  return (
    <div className="rounded-xl border border-white/6 bg-[#0a1020] p-5">
      <div className="flex items-center gap-2 mb-4">
        <MapPin size={13} className="text-white/30" />
        <h3 className="text-white/70 font-semibold text-sm">Resumo por Obra</h3>
        <span className="text-white/20 text-xs">· passe o mouse em cada card para renomear, clique para filtrar</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3">
        {porObra.map(({ obraCodigo, total, aprovados, emAnalise, avanco }) => {
          const obra = obras.find(o => o.codigo === obraCodigo) ?? { codigo: obraCodigo, nome: obraCodigo }
          return (
            <ObraCard
              key={obraCodigo}
              obra={obra}
              total={total}
              aprovados={aprovados}
              emAnalise={emAnalise}
              avanco={avanco}
              projectId={activeProject.id}
            />
          )
        })}
      </div>
    </div>
  )
}
