'use client'

import { useEffect } from 'react'
import { DocumentoMerged, DocumentoExport, STATUS_BG } from '@/lib/types'
import { X } from 'lucide-react'

interface Props {
  doc: DocumentoMerged | null
  todasRevisoes: Record<string, DocumentoExport[]>
  onClose: () => void
}

function semaforoColor(doc: DocumentoMerged): string {
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0)
  if (doc.statusFinal === 'Aprovado' || doc.statusFinal === 'Liberado' || doc.statusFinal === 'Aprovado c/ Coment.') {
    return 'bg-emerald-400'
  }
  if (doc.statusFinal === 'Em Análise') return 'bg-blue-400'
  if (!doc.dataPrevista) return 'bg-gray-500'

  let dp: Date
  const isoMatch = doc.dataPrevista.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  const brMatch = doc.dataPrevista.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  if (isoMatch) dp = new Date(doc.dataPrevista)
  else if (brMatch) dp = new Date(`${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`)
  else return 'bg-gray-500'

  dp.setHours(0, 0, 0, 0)
  const diff = Math.ceil((dp.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24))
  if (diff < 0) return 'bg-red-500'
  if (diff <= 15) return 'bg-amber-400'
  return 'bg-gray-400'
}

export default function DocumentoDrawer({ doc, todasRevisoes, onClose }: Props) {
  useEffect(() => {
    if (!doc) return
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [doc, onClose])

  if (!doc) return null

  const revisoes = (todasRevisoes[doc.codigoEngie] ?? []).slice().reverse() // most recent first

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-40"
        onClick={onClose}
      />
      {/* Panel */}
      <div className="fixed right-0 top-0 h-screen w-[520px] max-w-full bg-[#0a1020] border-l border-white/8 z-50 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-white/8 shrink-0">
          <span className="font-mono text-[11px] bg-blue-500/10 text-blue-300/80 px-2 py-1 rounded border border-blue-500/15 shrink-0">
            {doc.codigoEngie}
          </span>
          <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${semaforoColor(doc)}`} />
          <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border ${STATUS_BG[doc.statusFinal]}`}>
            {doc.statusFinal}
          </span>
          <button
            onClick={onClose}
            className="ml-auto w-8 h-8 rounded-lg border border-white/10 bg-white/4 text-white/40 hover:text-white/80 hover:bg-white/8 flex items-center justify-center transition-colors"
          >
            <X size={15} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-0.5">
              <div className="text-white/25 text-[10px] uppercase tracking-wider">Obra</div>
              <div className="text-white/70 text-sm font-medium">{doc.obraCodigo}</div>
            </div>
            <div className="space-y-0.5">
              <div className="text-white/25 text-[10px] uppercase tracking-wider">Disciplina</div>
              <div className="text-white/70 text-sm font-medium">{doc.disciplina}</div>
            </div>
            <div className="space-y-0.5">
              <div className="text-white/25 text-[10px] uppercase tracking-wider">Data Prevista</div>
              <div className={`text-sm font-medium ${doc.emAtraso ? 'text-red-400' : 'text-white/70'}`}>
                {doc.dataPrevista || '—'}
              </div>
            </div>
            {doc.export?.versao && (
              <div className="space-y-0.5">
                <div className="text-white/25 text-[10px] uppercase tracking-wider">Revisão</div>
                <div className="text-white/70 text-sm font-mono">{doc.export.versao}</div>
              </div>
            )}
          </div>

          {/* Título / Descrição */}
          <div className="space-y-1">
            <div className="text-white/25 text-[10px] uppercase tracking-wider">Descrição</div>
            <div className="text-white/60 text-sm">{doc.export?.titulo || doc.descricao}</div>
          </div>

          {/* Tarefas */}
          {doc.export?.tarefas && (
            <div className="space-y-2">
              <div className="text-white/25 text-[10px] uppercase tracking-wider">Tarefas</div>
              <div className="bg-white/3 border border-white/6 rounded-lg p-3 max-h-36 overflow-y-auto">
                <pre className="text-white/50 text-xs whitespace-pre-wrap font-sans leading-relaxed">
                  {doc.export.tarefas}
                </pre>
              </div>
            </div>
          )}

          {/* Histórico de Revisões */}
          <div className="space-y-2">
            <div className="text-white/25 text-[10px] uppercase tracking-wider">
              Histórico de Revisões
              {revisoes.length > 0 && <span className="ml-1.5 text-white/20">({revisoes.length})</span>}
            </div>
            {revisoes.length === 0 ? (
              <p className="text-white/20 text-xs py-4 text-center">Sem histórico de revisões.</p>
            ) : (
              <div className="rounded-lg border border-white/6 overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-white/6 bg-white/3">
                      {['Versão', 'Etapa', 'Situação', 'Data Alt.', 'Responsável', 'Tarefas'].map(h => (
                        <th key={h} className="px-3 py-2 text-left text-[10px] text-white/25 font-semibold uppercase tracking-wider">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/4">
                    {revisoes.map((rev, i) => {
                      const isCurrent = rev.versao === doc.export?.versao
                      return (
                        <tr key={i} className={isCurrent ? 'bg-blue-500/10' : 'hover:bg-white/2'}>
                          <td className="px-3 py-2 font-mono text-white/70 font-semibold whitespace-nowrap">{rev.versao}</td>
                          <td className="px-3 py-2 text-white/45 whitespace-nowrap">{rev.etapa || '—'}</td>
                          <td className="px-3 py-2 text-white/45 whitespace-nowrap">{rev.situacao || '—'}</td>
                          <td className="px-3 py-2 text-white/35 whitespace-nowrap">{rev.dataAlteracao?.split(' - ')[0] || '—'}</td>
                          <td className="px-3 py-2 text-white/35 whitespace-nowrap truncate max-w-[80px]" title={rev.responsavel}>{rev.responsavel || '—'}</td>
                          <td className="px-3 py-2 max-w-[180px]">
                            {rev.tarefas ? (
                              <span className="text-white/35 text-[10px] leading-relaxed line-clamp-2" title={rev.tarefas}>
                                {rev.tarefas}
                              </span>
                            ) : <span className="text-white/15">—</span>}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
