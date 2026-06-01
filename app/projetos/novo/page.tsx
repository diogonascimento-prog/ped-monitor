'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { usePED } from '@/lib/store'
import { parseBaseFixaXLSX, parseExport } from '@/lib/parsers'
import { mergeDocumentos } from '@/lib/calculations'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { CloudUpload, CheckCircle2, AlertCircle, ArrowRight, FileSpreadsheet } from 'lucide-react'
import { toast } from 'sonner'
import { DocumentoBase, detectarObras } from '@/lib/types'

type Step = 'info' | 'basefixa' | 'export' | 'done'

export default function NovaObraPage() {
  const router = useRouter()
  const { createProject, updateProjectExport } = usePED()

  const [step, setStep] = useState<Step>('info')
  const [name, setName] = useState('')
  const [baseFixa, setBaseFixa] = useState<DocumentoBase[] | null>(null)
  const [baseFixaFile, setBaseFixaFile] = useState('')
  const [projectId, setProjectId] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [obras, setObras] = useState<{ codigo: string; nome: string }[]>([])

  const baseRef = useRef<HTMLInputElement>(null)
  const exportRef = useRef<HTMLInputElement>(null)

  async function handleBaseFixa(file: File) {
    setLoading(true); setError('')
    try {
      const buffer = await file.arrayBuffer()
      const docs = parseBaseFixaXLSX(buffer)
      if (docs.length === 0) throw new Error('Nenhum documento encontrado')
      setBaseFixa(docs)
      setBaseFixaFile(file.name)
      setObras(detectarObras(docs))
      setError('')
    } catch (e) {
      setError(`Erro ao processar base fixa: ${e instanceof Error ? e.message : String(e)}`)
    }
    setLoading(false)
  }

  function handleInfoNext() {
    if (!name.trim()) { setError('Informe o nome do projeto'); return }
    setError(''); setStep('basefixa')
  }

  function handleBaseFixaNext() {
    if (!baseFixa) { setError('Selecione o arquivo de base fixa'); return }
    setError('')
    const proj = createProject(name.trim(), baseFixa)
    setProjectId(proj.id)
    setStep('export')
  }

  async function handleExport(file: File) {
    setLoading(true); setError('')
    try {
      const buffer = await file.arrayBuffer()
      const { documentos: exportDocs, meta } = parseExport(buffer)
      if (exportDocs.length === 0) throw new Error('Nenhum documento encontrado no export')
      const merged = mergeDocumentos(baseFixa!, exportDocs)
      updateProjectExport(projectId, merged, meta)
      toast.success('Projeto criado com sucesso!', {
        description: `${merged.filter(d => d.export).length} documentos com dados do GED`,
      })
      setStep('done')
    } catch (e) {
      setError(`Erro: ${e instanceof Error ? e.message : String(e)}`)
    }
    setLoading(false)
  }

  const steps = [
    { id: 'info', label: 'Informações' },
    { id: 'basefixa', label: 'Base Fixa' },
    { id: 'export', label: 'Export GED' },
  ]
  const currentIdx = steps.findIndex(s => s.id === step)

  return (
    <div className="p-7 max-w-xl space-y-7">
      <div>
        <div className="text-white/25 text-xs font-medium uppercase tracking-wider mb-1">Projetos / Novo</div>
        <h1 className="text-white text-2xl font-bold tracking-tight">Cadastrar Projeto</h1>
        <p className="text-white/35 text-sm mt-0.5">As obras são detectadas automaticamente pelo código dos documentos</p>
      </div>

      {step !== 'done' && (
        <div className="flex items-center gap-2">
          {steps.map((s, i) => (
            <div key={s.id} className="flex items-center gap-2">
              <div className={`flex items-center gap-2 ${i <= currentIdx ? 'text-blue-400' : 'text-white/20'}`}>
                <div className={`w-6 h-6 rounded-full border flex items-center justify-center text-[10px] font-bold transition-all ${
                  i < currentIdx ? 'bg-blue-500/30 border-blue-500/40 text-blue-300' :
                  i === currentIdx ? 'bg-blue-600 border-blue-500 text-white' :
                  'bg-white/4 border-white/10 text-white/25'
                }`}>{i + 1}</div>
                <span className="text-xs font-medium hidden sm:block">{s.label}</span>
              </div>
              {i < steps.length - 1 && <div className={`h-px w-8 ${i < currentIdx ? 'bg-blue-500/40' : 'bg-white/10'}`} />}
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-red-500/8 border border-red-500/20 text-red-300 text-sm">
          <AlertCircle size={15} className="shrink-0" /> {error}
        </div>
      )}

      {/* Step 1 */}
      {step === 'info' && (
        <div className="space-y-5 rounded-2xl border border-white/6 bg-[#0a1020] p-6">
          <div className="space-y-1.5">
            <label className="text-white/50 text-xs font-medium">Nome do Projeto *</label>
            <Input
              value={name} onChange={e => setName(e.target.value)}
              placeholder="ex: SE Assis — ENGIE"
              className="bg-white/5 border-white/10 text-white/80 placeholder:text-white/20 focus-visible:ring-blue-500/50"
              onKeyDown={e => e.key === 'Enter' && handleInfoNext()}
            />
            <p className="text-white/25 text-xs">As obras serão detectadas automaticamente do código dos documentos (ex: ABSE-<strong>MND</strong>-... = obra MND)</p>
          </div>
          <Button onClick={handleInfoNext} className="w-full bg-blue-600 hover:bg-blue-500 text-white gap-2">
            Próximo <ArrowRight size={15} />
          </Button>
        </div>
      )}

      {/* Step 2 */}
      {step === 'basefixa' && (
        <div className="space-y-4 rounded-2xl border border-white/6 bg-[#0a1020] p-6">
          <div>
            <h3 className="text-white/70 font-semibold text-sm mb-1">Upload da Base Fixa</h3>
            <p className="text-white/30 text-xs">Arquivo Excel com a lista oficial de documentos (colunas: Código ENGIE, Descrição, Disciplina, Data Prevista).</p>
          </div>
          <input ref={baseRef} type="file" accept=".xls,.xlsx" className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) handleBaseFixa(f); e.target.value = '' }}
          />
          <div
            onClick={() => baseRef.current?.click()}
            className="rounded-xl border-2 border-dashed border-white/10 hover:border-white/20 bg-white/2 hover:bg-white/3 p-10 text-center cursor-pointer transition-all"
          >
            {baseFixa ? (
              <div className="flex flex-col items-center gap-2">
                <CheckCircle2 size={28} className="text-emerald-400" />
                <div className="text-emerald-300 text-sm font-medium">{baseFixaFile}</div>
                <div className="text-white/30 text-xs">{baseFixa.length} documentos · {obras.length} obras detectadas</div>
                {obras.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 justify-center mt-1">
                    {obras.map(o => (
                      <span key={o.codigo} className="font-mono text-[10px] bg-blue-500/10 text-blue-300/70 px-2 py-0.5 rounded border border-blue-500/15">
                        {o.codigo}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <FileSpreadsheet size={28} className="text-white/20" />
                <div className="text-white/50 text-sm">Clique para selecionar o arquivo</div>
                <div className="text-white/20 text-xs">.xls ou .xlsx</div>
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setStep('info')} className="border-white/10 text-white/40 hover:bg-white/5">
              Voltar
            </Button>
            <Button onClick={handleBaseFixaNext} disabled={!baseFixa || loading} className="flex-1 bg-blue-600 hover:bg-blue-500 text-white gap-2">
              Criar Projeto <ArrowRight size={15} />
            </Button>
          </div>
        </div>
      )}

      {/* Step 3 */}
      {step === 'export' && (
        <div className="space-y-4 rounded-2xl border border-white/6 bg-[#0a1020] p-6">
          <div>
            <h3 className="text-white/70 font-semibold text-sm mb-1">Upload do Export GED <span className="text-white/25 font-normal">(opcional)</span></h3>
            <p className="text-white/30 text-xs">Export do sistema GED com histórico de revisões. Pode adicionar depois.</p>
          </div>
          <input ref={exportRef} type="file" accept=".xls,.xlsx" className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) handleExport(f); e.target.value = '' }}
          />
          <div
            onClick={() => exportRef.current?.click()}
            className="rounded-xl border-2 border-dashed border-white/10 hover:border-blue-500/30 bg-white/2 hover:bg-blue-500/5 p-10 text-center cursor-pointer transition-all"
          >
            <CloudUpload size={28} className="text-white/20 mx-auto mb-2" />
            <div className="text-white/50 text-sm">Clique ou arraste o export</div>
            <div className="text-white/20 text-xs mt-1">Planilha_de_documentos.xls</div>
          </div>
          {loading && <p className="text-blue-300 text-sm text-center">Processando...</p>}
          <Button
            variant="outline"
            onClick={() => { toast.success('Projeto criado!', { description: 'Adicione o export depois em Atualizar Export' }); router.push('/projetos') }}
            className="w-full border-white/10 text-white/40 hover:bg-white/5 text-sm"
          >
            Pular — adicionar export depois
          </Button>
        </div>
      )}

      {/* Done */}
      {step === 'done' && (
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-8 text-center space-y-4">
          <CheckCircle2 size={40} className="text-emerald-400 mx-auto" />
          <div>
            <h3 className="text-white/80 font-semibold text-lg">{name} criado!</h3>
            <p className="text-white/35 text-sm mt-1">
              {obras.length} obra{obras.length !== 1 ? 's' : ''} detectada{obras.length !== 1 ? 's' : ''}: {obras.map(o => o.codigo).join(', ')}
            </p>
          </div>
          <div className="flex gap-2 justify-center">
            <Button onClick={() => router.push('/')} className="bg-blue-600 hover:bg-blue-500 text-white gap-2">
              Ver Dashboard <ArrowRight size={15} />
            </Button>
            <Button variant="outline" onClick={() => router.push('/projetos')} className="border-white/10 text-white/50 hover:bg-white/5">
              Todos os Projetos
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
