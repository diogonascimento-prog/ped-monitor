'use client'

import { useRef, useState } from 'react'
import { usePED } from '@/lib/store'
import { parseExport } from '@/lib/parsers'
import { mergeDocumentos } from '@/lib/calculations'
import { Button } from '@/components/ui/button'
import { Upload, CheckCircle2, AlertCircle, CloudUpload, Info } from 'lucide-react'
import { toast } from 'sonner'
import Link from 'next/link'

type State = 'idle' | 'loading' | 'success' | 'error'

export default function UploadPage() {
  const { activeProject, updateProjectExport } = usePED()
  const inputRef = useRef<HTMLInputElement>(null)
  const [state, setState] = useState<State>('idle')
  const [msg, setMsg] = useState('')
  const [dragOver, setDragOver] = useState(false)

  if (!activeProject) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-8">
        <AlertCircle size={32} className="text-white/20" />
        <p className="text-white/40 text-sm">Nenhuma obra selecionada.</p>
        <Link href="/projetos/novo" className="text-blue-400 text-sm hover:underline">Criar obra</Link>
      </div>
    )
  }

  async function processFile(file: File) {
    if (!file.name.match(/\.(xls|xlsx)$/i)) {
      setState('error'); setMsg('Arquivo inválido. Envie um .xls ou .xlsx'); return
    }
    setState('loading'); setMsg('Processando...')
    const project = activeProject
    if (!project) return
    try {
      const buffer = await file.arrayBuffer()
      const { documentos: exportDocs, meta } = parseExport(buffer)
      if (exportDocs.length === 0) {
        setState('error'); setMsg('Nenhum documento encontrado. Verifique o formato do arquivo (cabeçalho esperado na linha 12).'); return
      }
      const merged = mergeDocumentos(project.baseFixa, exportDocs)
      updateProjectExport(project.id, merged, meta)
      const matches = merged.filter(d => d.export !== undefined).length
      setState('success')
      setMsg(`${exportDocs.length} revisões · ${matches} matches na base fixa · ${merged.length - matches} sem match`)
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
        <div className="text-white/25 text-xs font-medium uppercase tracking-wider mb-1">Obras / {activeProject.name}</div>
        <h1 className="text-white text-2xl font-bold tracking-tight">Atualizar Export do GED</h1>
        <p className="text-white/35 text-sm mt-0.5">
          Carregue o novo export para atualizar os dados de <span className="text-white/60">{activeProject.name}</span>
        </p>
      </div>

      {activeProject.meta && (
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
        <p className="text-white/25 text-xs mt-1.5">Aceita .xls e .xlsx · max 50MB</p>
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
            `Filtre pelo projeto: ${activeProject.obra || activeProject.name}`,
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
          Os dados são salvos localmente no navegador e persistem entre sessões.
        </p>
      </div>
    </div>
  )
}
