'use client'

import { useState, useMemo } from 'react'
import { DocumentoMerged, StatusFinal, ALL_STATUS, STATUS_BG } from '@/lib/types'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight, Download, AlertTriangle, Search } from 'lucide-react'

const PAGE_SIZE = 50

interface Props {
  documentos: DocumentoMerged[]
}

function FilterPill<T extends string>({
  options, selected, onChange, label, getLabel,
}: {
  options: T[]
  selected: T[]
  onChange: (v: T[]) => void
  label: string
  getLabel?: (v: T) => string
}) {
  const toggle = (v: T) =>
    onChange(selected.includes(v) ? selected.filter(x => x !== v) : [...selected, v])
  return (
    <div>
      <div className="text-white/30 text-[10px] font-medium uppercase tracking-wider mb-2">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        <button
          onClick={() => onChange([])}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all ${selected.length === 0 ? 'bg-blue-600/25 border-blue-500/40 text-blue-300' : 'border-white/8 text-white/35 hover:border-white/15 hover:text-white/60'}`}
        >
          Todos
        </button>
        {options.map(opt => (
          <button
            key={opt}
            onClick={() => toggle(opt)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all ${selected.includes(opt) ? 'bg-blue-600/25 border-blue-500/40 text-blue-300' : 'border-white/8 text-white/35 hover:border-white/15 hover:text-white/60'}`}
          >
            {getLabel ? getLabel(opt) : opt}
          </button>
        ))}
      </div>
    </div>
  )
}

function exportCSV(docs: DocumentoMerged[]) {
  const headers = ['Código ENGIE', 'Obra', 'Título', 'Disciplina', 'Versão', 'Status', 'Etapa', 'Situação', 'Data Previsão', 'Data Alteração', 'Em Atraso']
  const rows = docs.map(d => [
    d.codigoEngie, d.obraCodigo,
    d.export?.titulo || d.descricao,
    d.disciplina, d.export?.versao || '',
    d.statusFinal, d.export?.etapa || '',
    d.export?.situacao || '',
    d.dataPrevista, d.export?.dataAlteracao || '',
    d.emAtraso ? 'Sim' : 'Não',
  ])
  const csv = [headers, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = 'ped.csv'; a.click()
  URL.revokeObjectURL(url)
}

export default function TabelaPED({ documentos }: Props) {
  const [busca, setBusca] = useState('')
  const [disciplinas, setDisciplinas] = useState<string[]>([])
  const [obras, setObras] = useState<string[]>([])
  const [statusFiltro, setStatusFiltro] = useState<StatusFinal[]>([])
  const [pagina, setPagina] = useState(1)

  const disciplinasUnicas = useMemo(() =>
    Array.from(new Set(documentos.map(d => d.disciplina))).sort(), [documentos])

  const obrasUnicas = useMemo(() =>
    Array.from(new Set(documentos.map(d => d.obraCodigo))).filter(Boolean).sort(), [documentos])

  const filtrados = useMemo(() => documentos.filter(d => {
    if (disciplinas.length > 0 && !disciplinas.includes(d.disciplina)) return false
    if (obras.length > 0 && !obras.includes(d.obraCodigo)) return false
    if (statusFiltro.length > 0 && !statusFiltro.includes(d.statusFinal)) return false
    if (busca) {
      const q = busca.toLowerCase()
      const titulo = (d.export?.titulo || d.descricao).toLowerCase()
      if (!d.codigoEngie.toLowerCase().includes(q) && !titulo.includes(q) && !d.obraCodigo.toLowerCase().includes(q)) return false
    }
    return true
  }), [documentos, disciplinas, obras, statusFiltro, busca])

  const totalPaginas = Math.ceil(filtrados.length / PAGE_SIZE)
  const pageDocs = filtrados.slice((pagina - 1) * PAGE_SIZE, pagina * PAGE_SIZE)
  const reset = () => setPagina(1)

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="rounded-xl border border-white/6 bg-[#0a1020] p-4 space-y-4">
        <div className="flex gap-3 items-center flex-wrap">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/25" />
            <Input
              placeholder="Código, título ou obra..."
              value={busca}
              onChange={e => { setBusca(e.target.value); reset() }}
              className="pl-9 bg-white/5 border-white/8 text-white/80 placeholder:text-white/25 text-sm h-9 focus-visible:ring-blue-500/50"
            />
          </div>
          <Button
            variant="outline" size="sm"
            onClick={() => exportCSV(filtrados)}
            className="h-9 border-white/10 bg-white/4 text-white/50 hover:bg-white/8 hover:text-white/80 gap-2 text-xs"
          >
            <Download size={13} /> CSV ({filtrados.length})
          </Button>
        </div>

        {/* Obra filter (só se há mais de uma) */}
        {obrasUnicas.length > 1 && (
          <FilterPill
            options={obrasUnicas}
            selected={obras}
            onChange={v => { setObras(v); reset() }}
            label="Obra"
          />
        )}

        <FilterPill options={disciplinasUnicas} selected={disciplinas} onChange={v => { setDisciplinas(v); reset() }} label="Disciplina" />
        <FilterPill options={ALL_STATUS} selected={statusFiltro} onChange={v => { setStatusFiltro(v as StatusFinal[]); reset() }} label="Status" />
      </div>

      {/* Table */}
      <div className="rounded-xl border border-white/6 bg-[#0a1020] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/6">
                {['Código ENGIE', 'Obra', 'Título', 'Disciplina', 'Rev.', 'Status', 'Etapa', 'Previsão', 'Alteração'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-white/25 uppercase tracking-wider whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/4">
              {pageDocs.map(doc => (
                <tr key={doc.codigoEngie} className={`hover:bg-white/2 transition-colors ${doc.emAtraso ? 'bg-red-500/3' : ''}`}>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="font-mono text-[11px] bg-blue-500/10 text-blue-300/80 px-2 py-1 rounded-md border border-blue-500/15">
                      {doc.codigoEngie}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="font-mono text-[10px] bg-white/6 text-white/45 px-1.5 py-0.5 rounded border border-white/8">
                      {doc.obraCodigo}
                    </span>
                  </td>
                  <td className="px-4 py-3 max-w-[240px]">
                    <div className="flex items-center gap-1.5">
                      {doc.emAtraso && <AlertTriangle size={11} className="text-red-400 shrink-0" />}
                      <span className="text-white/60 text-xs truncate" title={doc.export?.titulo || doc.descricao}>
                        {doc.export?.titulo || doc.descricao}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="text-white/35 text-xs">{doc.disciplina}</span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="text-white/40 text-xs font-mono">{doc.export?.versao || '—'}</span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border ${STATUS_BG[doc.statusFinal]}`}>
                      {doc.statusFinal}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="text-white/30 text-xs">{doc.export?.etapa || '—'}</span>
                  </td>
                  <td className={`px-4 py-3 whitespace-nowrap text-xs ${doc.emAtraso ? 'text-red-400 font-medium' : 'text-white/30'}`}>
                    {doc.dataPrevista || '—'}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-white/25 text-xs">
                    {doc.export?.dataAlteracao?.split(' - ')[0] || '—'}
                  </td>
                </tr>
              ))}
              {pageDocs.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-white/25 text-sm">
                    Nenhum documento encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-4 py-3 border-t border-white/5">
          <span className="text-white/25 text-xs">
            {filtrados.length} resultado{filtrados.length !== 1 ? 's' : ''} · página {pagina} de {Math.max(1, totalPaginas)}
          </span>
          <div className="flex gap-1.5">
            <button onClick={() => setPagina(p => Math.max(1, p - 1))} disabled={pagina === 1}
              className="w-7 h-7 rounded-lg border border-white/8 text-white/35 hover:bg-white/5 disabled:opacity-30 flex items-center justify-center transition-all">
              <ChevronLeft size={13} />
            </button>
            <button onClick={() => setPagina(p => Math.min(totalPaginas, p + 1))} disabled={pagina >= totalPaginas}
              className="w-7 h-7 rounded-lg border border-white/8 text-white/35 hover:bg-white/5 disabled:opacity-30 flex items-center justify-center transition-all">
              <ChevronRight size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
