'use client'

import { useState, useMemo } from 'react'
import { DocumentoMerged, DocumentoExport, StatusFinal, ALL_STATUS, STATUS_BG } from '@/lib/types'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight, Download, AlertTriangle, Search, FileSpreadsheet } from 'lucide-react'
import * as XLSX from 'xlsx'
import DocumentoDrawer from './DocumentoDrawer'

const PAGE_SIZE = 50

interface Props {
  documentos: DocumentoMerged[]
  todasRevisoes?: Record<string, DocumentoExport[]>
}

type SortKey = 'codigoEngie' | 'disciplina' | 'versao' | 'statusFinal' | 'dataPrevista' | 'dataAlteracao'
type SortDir = 'asc' | 'desc'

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

function exportExcel(docs: DocumentoMerged[]) {
  const rows = docs.map(d => ({
    'Código ENGIE': d.codigoEngie,
    'Obra': d.obraCodigo,
    'Título': d.export?.titulo || d.descricao,
    'Disciplina': d.disciplina,
    'Versão': d.export?.versao || '',
    'Status': d.statusFinal,
    'Etapa': d.export?.etapa || '',
    'Situação': d.export?.situacao || '',
    'Data Previsão': d.dataPrevista,
    'Data Alteração': d.export?.dataAlteracao || '',
    'Em Atraso': d.emAtraso ? 'Sim' : 'Não',
  }))
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Documentos')
  XLSX.writeFile(wb, 'ped_documentos.xlsx')
}

function getSemaforoClass(doc: DocumentoMerged): string {
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0)
  if (doc.statusFinal === 'Aprovado' || doc.statusFinal === 'Liberado' || doc.statusFinal === 'Aprovado c/ Coment.') {
    return 'bg-emerald-400'
  }
  if (doc.statusFinal === 'Em Análise') return 'bg-blue-400'
  if (!doc.dataPrevista) return 'bg-gray-600'

  let dp: Date
  const isoMatch = doc.dataPrevista.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  const brMatch = doc.dataPrevista.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  if (isoMatch) dp = new Date(doc.dataPrevista)
  else if (brMatch) dp = new Date(`${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`)
  else return 'bg-gray-600'
  dp.setHours(0, 0, 0, 0)

  const diff = Math.ceil((dp.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24))
  if (diff < 0) return 'bg-red-500'
  if (diff <= 15) return 'bg-amber-400'
  return 'bg-gray-400'
}

const SORT_HEADERS: { key: SortKey; label: string }[] = [
  { key: 'codigoEngie', label: 'Código ENGIE' },
  { key: 'disciplina', label: 'Disciplina' },
  { key: 'versao', label: 'Rev.' },
  { key: 'statusFinal', label: 'Status' },
  { key: 'dataPrevista', label: 'Previsão' },
  { key: 'dataAlteracao', label: 'Alteração' },
]

export default function TabelaPED({ documentos, todasRevisoes = {} }: Props) {
  const [busca, setBusca] = useState('')
  const [disciplinas, setDisciplinas] = useState<string[]>([])
  const [obras, setObras] = useState<string[]>([])
  const [statusFiltro, setStatusFiltro] = useState<StatusFinal[]>([])
  const [pagina, setPagina] = useState(1)
  const [sortKey, setSortKey] = useState<SortKey | null>(null)
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [selectedDoc, setSelectedDoc] = useState<DocumentoMerged | null>(null)

  const disciplinasUnicas = useMemo(() =>
    Array.from(new Set(documentos.map(d => d.disciplina))).sort(), [documentos])

  const obrasUnicas = useMemo(() =>
    Array.from(new Set(documentos.map(d => d.obraCodigo))).filter(Boolean).sort(), [documentos])

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
    setPagina(1)
  }

  const filtrados = useMemo(() => {
    let list = documentos.filter(d => {
      if (disciplinas.length > 0 && !disciplinas.includes(d.disciplina)) return false
      if (obras.length > 0 && !obras.includes(d.obraCodigo)) return false
      if (statusFiltro.length > 0 && !statusFiltro.includes(d.statusFinal)) return false
      if (busca) {
        const q = busca.toLowerCase()
        const titulo = (d.export?.titulo || d.descricao).toLowerCase()
        if (!d.codigoEngie.toLowerCase().includes(q) && !titulo.includes(q) && !d.obraCodigo.toLowerCase().includes(q)) return false
      }
      return true
    })

    if (sortKey) {
      list = [...list].sort((a, b) => {
        let va = '', vb = ''
        if (sortKey === 'codigoEngie') { va = a.codigoEngie; vb = b.codigoEngie }
        else if (sortKey === 'disciplina') { va = a.disciplina; vb = b.disciplina }
        else if (sortKey === 'versao') { va = a.export?.versao ?? ''; vb = b.export?.versao ?? '' }
        else if (sortKey === 'statusFinal') { va = a.statusFinal; vb = b.statusFinal }
        else if (sortKey === 'dataPrevista') { va = a.dataPrevista; vb = b.dataPrevista }
        else if (sortKey === 'dataAlteracao') { va = a.export?.dataAlteracao ?? ''; vb = b.export?.dataAlteracao ?? '' }
        const cmp = va.localeCompare(vb, 'pt-BR')
        return sortDir === 'asc' ? cmp : -cmp
      })
    }

    return list
  }, [documentos, disciplinas, obras, statusFiltro, busca, sortKey, sortDir])

  const totalPaginas = Math.ceil(filtrados.length / PAGE_SIZE)
  const pageDocs = filtrados.slice((pagina - 1) * PAGE_SIZE, pagina * PAGE_SIZE)
  const reset = () => setPagina(1)

  const sortIndicator = (key: SortKey) => {
    if (sortKey !== key) return <span className="text-white/15 text-[8px] ml-0.5">▲▼</span>
    return <span className="text-blue-400 text-[8px] ml-0.5">{sortDir === 'asc' ? '▲' : '▼'}</span>
  }

  const allHeaders = [
    { key: null, label: '●' },
    ...SORT_HEADERS.slice(0, 2), // Código ENGIE, Disciplina
    { key: null, label: 'Obra' },
    { key: null, label: 'Título' },
    ...SORT_HEADERS.slice(2), // Rev., Status, Previsão, Alteração
    { key: null, label: 'Etapa' },
  ]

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
          <Button
            variant="outline" size="sm"
            onClick={() => exportExcel(filtrados)}
            className="h-9 border-white/10 bg-white/4 text-white/50 hover:bg-white/8 hover:text-white/80 gap-2 text-xs"
          >
            <FileSpreadsheet size={13} /> Excel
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
                {/* Semaforo */}
                <th className="px-3 py-3 text-left text-[10px] font-semibold text-white/25 uppercase tracking-wider w-8">●</th>
                {/* Sortable: Código ENGIE */}
                <th
                  className="px-4 py-3 text-left text-[10px] font-semibold text-white/25 uppercase tracking-wider whitespace-nowrap cursor-pointer hover:text-white/50 select-none"
                  onClick={() => handleSort('codigoEngie')}
                >
                  Código ENGIE {sortIndicator('codigoEngie')}
                </th>
                {/* Obra - not sortable */}
                <th className="px-4 py-3 text-left text-[10px] font-semibold text-white/25 uppercase tracking-wider whitespace-nowrap">Obra</th>
                {/* Título - not sortable */}
                <th className="px-4 py-3 text-left text-[10px] font-semibold text-white/25 uppercase tracking-wider">Título</th>
                {/* Sortable: Disciplina */}
                <th
                  className="px-4 py-3 text-left text-[10px] font-semibold text-white/25 uppercase tracking-wider whitespace-nowrap cursor-pointer hover:text-white/50 select-none"
                  onClick={() => handleSort('disciplina')}
                >
                  Disciplina {sortIndicator('disciplina')}
                </th>
                {/* Sortable: Rev */}
                <th
                  className="px-4 py-3 text-left text-[10px] font-semibold text-white/25 uppercase tracking-wider whitespace-nowrap cursor-pointer hover:text-white/50 select-none"
                  onClick={() => handleSort('versao')}
                >
                  Rev. {sortIndicator('versao')}
                </th>
                {/* Sortable: Status */}
                <th
                  className="px-4 py-3 text-left text-[10px] font-semibold text-white/25 uppercase tracking-wider whitespace-nowrap cursor-pointer hover:text-white/50 select-none"
                  onClick={() => handleSort('statusFinal')}
                >
                  Status {sortIndicator('statusFinal')}
                </th>
                {/* Etapa - not sortable */}
                <th className="px-4 py-3 text-left text-[10px] font-semibold text-white/25 uppercase tracking-wider">Etapa</th>
                {/* Sortable: Previsão */}
                <th
                  className="px-4 py-3 text-left text-[10px] font-semibold text-white/25 uppercase tracking-wider whitespace-nowrap cursor-pointer hover:text-white/50 select-none"
                  onClick={() => handleSort('dataPrevista')}
                >
                  Previsão {sortIndicator('dataPrevista')}
                </th>
                {/* Sortable: Alteração */}
                <th
                  className="px-4 py-3 text-left text-[10px] font-semibold text-white/25 uppercase tracking-wider whitespace-nowrap cursor-pointer hover:text-white/50 select-none"
                  onClick={() => handleSort('dataAlteracao')}
                >
                  Alteração {sortIndicator('dataAlteracao')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/4">
              {pageDocs.map(doc => (
                <tr
                  key={doc.codigoEngie}
                  className={`hover:bg-white/3 transition-colors cursor-pointer ${doc.emAtraso ? 'bg-red-500/3' : ''}`}
                  onClick={() => setSelectedDoc(doc)}
                >
                  {/* Semaforo dot */}
                  <td className="px-3 py-3">
                    <div className={`w-2 h-2 rounded-full ${getSemaforoClass(doc)}`} />
                  </td>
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
                  <td colSpan={10} className="px-4 py-12 text-center text-white/25 text-sm">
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

      <DocumentoDrawer
        doc={selectedDoc}
        todasRevisoes={todasRevisoes}
        onClose={() => setSelectedDoc(null)}
      />
    </div>
  )
}
