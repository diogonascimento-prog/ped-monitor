'use client'

import { usePED } from '@/lib/store'
import Link from 'next/link'
import {
  Building2, Plus, Trash2, ExternalLink, Calendar,
  Pencil, Check, X, ChevronDown, MapPin,
} from 'lucide-react'
import { calcularKPIs, calcularPorObra } from '@/lib/calculations'
import { useState, useRef, useEffect } from 'react'
import { Obra } from '@/lib/types'

// ─── Inline obra name editor ─────────────────────────────────────────────────
function ObraRow({
  projectId,
  obra,
  docCount,
  avanco,
}: {
  projectId: string
  obra: Obra
  docCount: number
  avanco: number
}) {
  const { updateObraNome } = usePED()
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(obra.nome)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { if (editing) inputRef.current?.focus() }, [editing])

  function save() {
    const trimmed = value.trim()
    if (trimmed && trimmed !== obra.nome) updateObraNome(projectId, obra.codigo, trimmed)
    else setValue(obra.nome)
    setEditing(false)
  }

  function cancel() { setValue(obra.nome); setEditing(false) }

  const color = avanco >= 80 ? '#10B981' : avanco >= 50 ? '#3B82F6' : avanco >= 25 ? '#F59E0B' : '#EF4444'

  return (
    <div className="flex items-center gap-3 py-2 group/row">
      {/* Code badge */}
      <span className="font-mono text-[10px] bg-white/6 text-white/40 px-1.5 py-0.5 rounded border border-white/8 shrink-0 w-12 text-center">
        {obra.codigo}
      </span>

      {/* Name (editable) */}
      <div className="flex-1 min-w-0">
        {editing ? (
          <input
            ref={inputRef}
            value={value}
            onChange={e => setValue(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') cancel() }}
            className="w-full bg-white/8 border border-blue-500/40 rounded-md px-2 py-0.5 text-white/80 text-xs outline-none focus:ring-1 focus:ring-blue-500/50"
          />
        ) : (
          <span className="text-white/60 text-xs truncate block">
            {obra.nome !== obra.codigo ? obra.nome : <span className="text-white/25 italic">sem nome — clique para editar</span>}
          </span>
        )}
      </div>

      {/* Progress */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="w-16 h-1 bg-white/5 rounded-full overflow-hidden">
          <div className="h-full rounded-full" style={{ width: `${avanco}%`, background: color }} />
        </div>
        <span className="text-[11px] font-semibold tabular-nums w-8 text-right" style={{ color }}>
          {avanco.toFixed(0)}%
        </span>
        <span className="text-white/20 text-[10px] w-12 text-right">{docCount} docs</span>
      </div>

      {/* Actions */}
      <div className="shrink-0 w-12 flex items-center justify-end gap-1">
        {editing ? (
          <>
            <button onClick={save} className="w-5 h-5 rounded flex items-center justify-center text-emerald-400 hover:bg-emerald-500/15 transition-colors">
              <Check size={11} />
            </button>
            <button onClick={cancel} className="w-5 h-5 rounded flex items-center justify-center text-white/30 hover:bg-white/8 transition-colors">
              <X size={11} />
            </button>
          </>
        ) : (
          <button
            onClick={() => setEditing(true)}
            className="w-5 h-5 rounded flex items-center justify-center text-white/20 hover:text-blue-400 hover:bg-blue-500/10 transition-colors opacity-0 group-hover/row:opacity-100"
          >
            <Pencil size={10} />
          </button>
        )}
      </div>
    </div>
  )
}

// ─── Project card ─────────────────────────────────────────────────────────────
function ProjectCard({ projectId }: { projectId: string }) {
  const { projects, activeProjectId, setActiveProject, deleteProject } = usePED()
  const [obrasOpen, setObrasOpen] = useState(false)

  const p = projects.find(x => x.id === projectId)
  if (!p) return null

  const kpis = calcularKPIs(p.documentos)
  const isActive = p.id === activeProjectId
  const porObra = calcularPorObra(p.documentos)

  return (
    <div className={`rounded-2xl border bg-[#0a1020] transition-all ${isActive ? 'border-blue-500/30 glow-blue' : 'border-white/6 hover:border-white/10'}`}>
      {/* Header */}
      <div className="p-5">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500/25 to-indigo-500/25 border border-blue-500/20 flex items-center justify-center shrink-0">
            <Building2 size={16} className="text-blue-400" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="text-white/85 font-semibold text-sm truncate">{p.name}</h3>
              {isActive && (
                <span className="px-1.5 py-0.5 rounded-full bg-blue-500/20 border border-blue-500/30 text-blue-300 text-[9px] font-medium shrink-0">
                  Ativo
                </span>
              )}
            </div>
            <p className="text-white/30 text-xs mt-0.5 flex items-center gap-1">
              <MapPin size={9} /> {p.obras.length} obra{p.obras.length !== 1 ? 's' : ''} · {kpis.total} docs
            </p>
          </div>
        </div>

        {/* KPI mini */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="rounded-lg bg-white/4 border border-white/5 p-2.5 text-center">
            <div className="text-white/70 text-sm font-bold tabular-nums">{kpis.total}</div>
            <div className="text-white/25 text-[9px] mt-0.5">docs</div>
          </div>
          <div className="rounded-lg bg-emerald-500/8 border border-emerald-500/15 p-2.5 text-center">
            <div className="text-emerald-400 text-sm font-bold tabular-nums">{kpis.avancoGeral.toFixed(0)}%</div>
            <div className="text-emerald-400/40 text-[9px] mt-0.5">avanço</div>
          </div>
          <div className="rounded-lg bg-amber-500/8 border border-amber-500/15 p-2.5 text-center">
            <div className="text-amber-400 text-sm font-bold tabular-nums">{kpis.emAnalise}</div>
            <div className="text-amber-400/40 text-[9px] mt-0.5">análise</div>
          </div>
        </div>

        <div className="text-white/20 text-[10px] mb-4 flex items-center gap-1.5">
          <Calendar size={9} />
          {p.meta?.dataImpressao ? `Export de ${p.meta.dataImpressao}` : 'Sem export carregado'}
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          {!isActive ? (
            <button
              onClick={() => setActiveProject(p.id)}
              className="flex-1 px-3 py-2 rounded-lg border border-blue-500/25 bg-blue-500/8 text-blue-300 text-xs font-medium hover:bg-blue-500/15 transition-colors"
            >
              Selecionar
            </button>
          ) : (
            <Link
              href="/"
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-white/10 bg-white/4 text-white/50 text-xs font-medium hover:bg-white/8 transition-colors"
            >
              <ExternalLink size={11} /> Abrir Dashboard
            </Link>
          )}
          <button
            onClick={() => setObrasOpen(v => !v)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
              obrasOpen
                ? 'border-blue-500/30 bg-blue-500/10 text-blue-300'
                : 'border-white/10 bg-white/4 text-white/40 hover:bg-white/8'
            }`}
          >
            <Pencil size={11} />
            Obras
            <ChevronDown size={10} className={`transition-transform ${obrasOpen ? 'rotate-180' : ''}`} />
          </button>
          <button
            onClick={() => { if (confirm(`Remover "${p.name}" e todos os dados?`)) deleteProject(p.id) }}
            className="w-8 h-8 rounded-lg border border-red-500/20 bg-red-500/8 text-red-400/60 hover:text-red-400 hover:bg-red-500/15 flex items-center justify-center transition-colors"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* Obras panel */}
      {obrasOpen && (
        <div className="border-t border-white/6 px-5 py-4">
          <div className="text-white/30 text-[10px] font-medium uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <MapPin size={9} /> Obras detectadas · passe o mouse e clique no lápis para renomear
          </div>
          {p.obras.length === 0 ? (
            <p className="text-white/20 text-xs py-2">Nenhuma obra detectada.</p>
          ) : (
            <div className="divide-y divide-white/4">
              {p.obras.map(obra => {
                const obraData = porObra.find(x => x.obraCodigo === obra.codigo)
                return (
                  <ObraRow
                    key={obra.codigo}
                    projectId={p.id}
                    obra={obra}
                    docCount={obraData?.total ?? 0}
                    avanco={obraData?.avanco ?? 0}
                  />
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function ProjetosPage() {
  const { projects } = usePED()

  return (
    <div className="p-7 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-white text-2xl font-bold tracking-tight">Projetos</h1>
          <p className="text-white/35 text-sm mt-0.5">
            {projects.length} projeto{projects.length !== 1 ? 's' : ''} cadastrado{projects.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Link
          href="/projetos/novo"
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-colors"
        >
          <Plus size={15} /> Novo Projeto
        </Link>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-2xl border border-white/6 bg-[#0a1020] p-16 text-center">
          <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/8 flex items-center justify-center mx-auto mb-4">
            <Building2 size={22} className="text-white/20" />
          </div>
          <p className="text-white/40 text-sm font-medium mb-1">Nenhum projeto cadastrado</p>
          <p className="text-white/20 text-xs mb-6">Crie o primeiro para começar o monitoramento</p>
          <Link
            href="/projetos/novo"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-colors"
          >
            <Plus size={15} /> Criar projeto
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {projects.map(p => <ProjectCard key={p.id} projectId={p.id} />)}
        </div>
      )}
    </div>
  )
}
