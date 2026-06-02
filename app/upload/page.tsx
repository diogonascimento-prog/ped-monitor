'use client'

import { useRef, useState } from 'react'
import { usePED } from '@/lib/store'
import { parseExport, parseBaseFixaXLSX } from '@/lib/parsers'
import { mergeDocumentos } from '@/lib/calculations'
import { Button } from '@/components/ui/button'
import { Upload, CheckCircle2, AlertCircle, CloudUpload, Info, History } from 'lucide-react'
import { toast } from 'sonner'
import Link from 'next/link'
import * as XLSX from 'xlsx'

type State = 'idle' | 'loading' | 'success' | 'error'

function detectFileType(buffer: ArrayBuffer): 'export' | 'base' | 'unknown' {
  try {
    const wb = XLSX.read(buffer, { type: 'array' })
    const ws = wb.Sheets[wb.SheetNames[0]]
    // peek at header row
    const raw = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }) as unknown[][]
    const firstRows = raw.slice(0, 13).map(r => r.map(c => String(c).toLowerCase()))
    const allText = firstRows.flat().join(' ')

    if (allText.includes('código documento') || allText.includes('situação') || allText.includes('situacao') || allText.includes('etapa')) {
      return 'export'
    }
    if (allText.includes('código engie') || allText.includes('codigo engie') || allText.includes('data prevista')) {
      return 'base'
    }
    return 'unknown'
  } catch {
    return 'unknown'
  }
}

export default function UploadPage() {
  const { activeProject, updateProjectExport, createProject } = usePED()
  const inputRef = useRef<HTMLInputElement>(null)
  const [state, setState] = useState<State>('idle')
  const [msg, setMsg] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [validation, setValidation] = useState<{ noMatch: number; semBase: number } | null>(null)

  async function processFile(file: File) {
    if (!file.name.match(/\.(xls|xlsx)$/i)) {
      setState('error'); setMsg('Arquivo inválido. Envie um .xls ou .xlsx'); return
    }
    setState('loading'); setMsg('Processando...')
    setValidation(null)

    try {
      const buffer = await file.arrayBuffer()
      const fileType = detectFileType(buffer)

      if (fileType === 'base') {
        // Base fixa upload
        const docs = parseBaseFixaXLSX(buffer)
        if (docs.length === 0) {
          setState('error'); setMsg('Nenhum documento encontrado na base fixa.'); return
        }
        if (!activeProject) {
          // No project: show inline project name prompt handled below
          setState('error')
          setMsg('Nenhum projeto ativo. Crie um projeto primeiro em /projetos/novo, ou acesse Projetos → Novo Projeto.')
          return
        }
        // Project exists → update base fixa + re-merge
        const merged = mergeDocumentos(docs, activeProject.documentos.flatMap(d => d.export ? [d.export] : []))
        if (activeProject.meta) {
          updateProjectExport(activeProject.id, merged, activeProject.meta)
        }
        setState('success')
        setMsg(`Base fixa atualizada: ${docs.length} documentos carregados`)
        toast.success('Base fixa atualizada!', { description: `${docs.length} documentos` })
        return
      }

      // Export file
      const project = activeProject
      if (!project) {
        setState('error'); setMsg('Nenhum projeto selecionado.'); return
      }

      const { documentos: exportDocs, meta } = parseExport(buffer)
      if (exportDocs.length === 0) {
        setState('error'); setMsg('Nenhum documento encontrado. Verifique o formato do arquivo (cabeçalho esperado na linha 12).'); return
      }
      const merged = mergeDocumentos(project.baseFixa, exportDocs)
      updateProjectExport(project.id, merged, meta)

      const matches = merged.filter(d => d.export !== undefined).length
      const noMatch = merged.length - matches
      const semBase = exportDocs.filter(e => !merged.find(m => m.codigoEngie === e.codigoDocumento)).length

      setValidation({ noMatch, semBase })
      setState('success')
      setMsg(`${exportDocs.length} revisões · ${matches} matches na base fixa`)
      toast.success('Export carregado com sucesso', {
        description: `${matches} de ${merged.length} documentos com dados do GED`
      })
    } catch (e) {
      setState('error'); setMsg(`Erro: ${e instanceof Error ? e.message : String(e)}`)
    }
  }

  return (
    <div className="p-7 space-y-6 max-w-2xl">
      <div>
        <div className="text-white/25 text-xs font-medium uppercase tracking-wider mb-1">
          {activeProject ? `Obras / ${activeProject.name}` : 'Upload'}
        </div>
        <h1 className="text-white text-2xl font-bold tracking-tight">Atualizar Export do GED</h1>
        <p className="text-white/35 text-sm mt-0.5">
          {activeProject
            ? <>Carregue o novo export para atualizar os dados de <span className="text-white/60">{activeProject.name}</span></>
            : 'Selecione um projeto primeiro.'}
        </p>
      </div>

      {!activeProject && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-amber-500/8 border border-amber-500/20">
          <AlertCircle size={16} className="text-amber-400 shrink-0" />
          <div>
            <div className="text-amber-300 text-sm font-medium">Nenhum projeto selecionado</div>
            <div className="text-amber-400/50 text-xs">
              <Link href="/projetos/novo" className="underline">Crie um projeto</Link> primeiro para importar dados.
            </div>
          </div>
        </div>
      )}

      {activeProject?.meta && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-emerald-500/8 border border-emerald-500/20">
          <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
          <div>
            <div className="text-emerald-300 text-sm font-medium">Export atual carregado</div>
            <div className="text-emerald-400/50 text-xs">Exportado em {activeProject.meta.dataImpressao} · {activeProject.documentos.filter(d => d.export).length} documentos</div>
          </div>
        </div>
      )}

      {/* Drop zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files?.[0]; if (f) processFile(f) }}
        onClick={() => inputRef.current?.click()}
        className={`relative rounded-2xl border-2 border-dashed p-14 text-center cursor-pointer transition-all ${
          dragOver
            ? 'border-blue-500/60 bg-blue-500/8'
            : 'border-white/10 hover:border-white/20 bg-white/2 hover:bg-white/3'
        }`}
      >
        {dragOver && <div className="absolute inset-0 rounded-2xl bg-blue-500/5 pointer-events-none" />}
        <input ref={inputRef} type="file" accept=".xls,.xlsx" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) processFile(f); e.target.value = '' }} />
        <CloudUpload size={36} className={`mx-auto mb-4 transition-colors ${dragOver ? 'text-blue-400' : 'text-white/20'}`} />
        <p className="text-white/60 font-medium text-sm">Solte o arquivo aqui ou clique para selecionar</p>
        <p className="text-white/25 text-xs mt-1.5">Aceita .xls e .xlsx · Export GED ou Base Fixa</p>
      </div>

      {/* Status message */}
      {state !== 'idle' && (
        <div className={`flex items-start gap-3 px-4 py-3.5 rounded-xl border text-sm ${
          state === 'loading' ? 'bg-blue-500/8 border-blue-500/20 text-blue-300' :
          state === 'success' ? 'bg-emerald-500/8 border-emerald-500/20 text-emerald-300' :
          'bg-red-500/8 border-red-500/20 text-red-300'
        }`}>
          {state === 'loading' && <Upload size={16} className="shrink-0 mt-0.5 animate-pulse" />}
          {state === 'success' && <CheckCircle2 size={16} className="shrink-0 mt-0.5" />}
          {state === 'error' && <AlertCircle size={16} className="shrink-0 mt-0.5" />}
          <span>{msg}</span>
        </div>
      )}

      {/* Validation results */}
      {validation && (
        <div className="rounded-xl border border-white/6 bg-[#0a1020] p-4 space-y-2">
          <div className="text-white/40 text-xs font-medium uppercase tracking-wider mb-2">Validação</div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-white/50">Docs sem match no export (só na base):</span>
            <span className={`font-semibold tabular-nums ${validation.noMatch > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
              {validation.noMatch}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-white/50">Docs no export sem match na base:</span>
            <span className={`font-semibold tabular-nums ${validation.semBase > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
              {validation.semBase}
            </span>
          </div>
        </div>
      )}

      {/* Export History */}
      {activeProject && (activeProject.exportHistory ?? []).length > 0 && (
        <div className="rounded-xl border border-white/6 bg-[#0a1020] p-5">
          <div className="flex items-center gap-2 mb-4">
            <History size={14} className="text-white/30" />
            <h3 className="text-white/60 text-sm font-medium">Histórico de Importações</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-white/6">
                  {['Data Import', 'Data Export', 'Docs', 'Aprovados', '%'].map(h => (
                    <th key={h} className="px-3 py-2 text-left text-[10px] text-white/25 font-semibold uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/4">
                {[...(activeProject.exportHistory ?? [])].reverse().map(entry => (
                  <tr key={entry.id} className="hover:bg-white/2">
                    <td className="px-3 py-2 text-white/40">
                      {new Date(entry.dataImport).toLocaleDateString('pt-BR')} {new Date(entry.dataImport).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="px-3 py-2 text-white/50">{entry.dataImpressao || '—'}</td>
                    <td className="px-3 py-2 text-white/60 tabular-nums">{entry.totalDocs}</td>
                    <td className="px-3 py-2 text-emerald-400/70 tabular-nums">{entry.aprovados}</td>
                    <td className="px-3 py-2 font-semibold tabular-nums" style={{ color: entry.avanco >= 80 ? '#10B981' : entry.avanco >= 50 ? '#3B82F6' : '#F59E0B' }}>
                      {entry.avanco.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Instructions */}
      <div className="rounded-xl border border-white/6 bg-[#0a1020] p-5">
        <div className="flex items-center gap-2 mb-4">
          <Info size={14} className="text-white/30" />
          <h3 className="text-white/60 text-sm font-medium">Como exportar do GED</h3>
        </div>
        <ol className="space-y-2.5">
          {[
            'Acesse o sistema GED do projeto',
            'Vá em Relatórios → Planilha de Documentos',
            `Filtre pelo projeto: ${activeProject?.name ?? '(projeto)'}`,
            'Exporte em formato .xls ou .xlsx',
            'Faça o upload acima',
          ].map((step, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-white/6 border border-white/10 text-white/30 text-[10px] font-semibold flex items-center justify-center shrink-0 mt-0.5">{i + 1}</span>
              <span className="text-white/40 text-sm">{step}</span>
            </li>
          ))}
        </ol>
        <p className="text-white/20 text-xs mt-4 pt-4 border-t border-white/5">
          O sistema detecta automaticamente se o arquivo é um Export GED ou uma Base Fixa pelo conteúdo das colunas.
        </p>
      </div>
    </div>
  )
}
