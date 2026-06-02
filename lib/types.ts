export type Disciplina = string

export type StatusFinal =
  | 'Aprovado'
  | 'Liberado'
  | 'Aprovado c/ Coment.'
  | 'Reprovado'
  | 'Em Análise'
  | 'Em Revisão'
  | 'Cancelado'
  | 'Não Emitido'

/** Obra detectada automaticamente pelo 2º segmento do código (PROJ-OBRA-...) */
export interface Obra {
  codigo: string   // ex: "MND", "POT"
  nome: string     // ex: "Medeiros" (editável pelo usuário, senão igual ao código)
}

export interface DocumentoBase {
  codigoEngie: string
  obraCodigo: string   // ex: "MND" — extraído do código automaticamente
  descricao: string
  disciplina: Disciplina
  dataPrevista: string
}

export interface DocumentoExport {
  codigoDocumento: string
  versao: string
  titulo: string
  emitente: string
  especialidade: string
  etapa: string
  situacao: string
  tarefas: string
  dataAlteracao: string
  responsavel: string
}

export interface DocumentoMerged extends DocumentoBase {
  export?: DocumentoExport
  statusFinal: StatusFinal
  emAtraso: boolean
}

export interface ExportMeta {
  dataImpressao: string
  projeto: string
}

export interface ExportHistoryEntry {
  id: string
  dataImport: string
  dataImpressao: string
  totalDocs: number
  aprovados: number
  avanco: number
}

export interface Project {
  id: string
  name: string          // nome do conjunto (ex: "SE Assis")
  obras: Obra[]         // obras detectadas automaticamente na base fixa
  createdAt: string
  baseFixa: DocumentoBase[]
  documentos: DocumentoMerged[]
  meta: ExportMeta | null
  lastUpdated: string | null
  todasRevisoes: Record<string, DocumentoExport[]>  // codigoEngie -> all revisions sorted asc by version
  exportHistory: ExportHistoryEntry[]
  metas: Record<string, number>  // groupedDisciplina -> target %
}

export const STATUS_COLORS: Record<StatusFinal, string> = {
  'Aprovado': '#10B981',
  'Liberado': '#3B82F6',
  'Aprovado c/ Coment.': '#F59E0B',
  'Reprovado': '#EF4444',
  'Em Análise': '#F97316',
  'Em Revisão': '#8B5CF6',
  'Cancelado': '#374151',
  'Não Emitido': '#4B5563',
}

export const STATUS_BG: Record<StatusFinal, string> = {
  'Aprovado': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'Liberado': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  'Aprovado c/ Coment.': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'Reprovado': 'bg-red-500/20 text-red-400 border-red-500/30',
  'Em Análise': 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  'Em Revisão': 'bg-violet-500/20 text-violet-400 border-violet-500/30',
  'Cancelado': 'bg-gray-700/50 text-gray-400 border-gray-600/30',
  'Não Emitido': 'bg-gray-600/20 text-gray-500 border-gray-600/30',
}

export const ALL_STATUS: StatusFinal[] = [
  'Aprovado', 'Liberado', 'Aprovado c/ Coment.', 'Reprovado',
  'Em Análise', 'Em Revisão', 'Cancelado', 'Não Emitido',
]

/** Extrai o código de obra do código do documento (2º segmento: PROJ-OBRA-...) */
export function extrairObraCodigo(codigoEngie: string): string {
  const parts = codigoEngie.split('-')
  return parts.length >= 2 ? parts[1].trim().toUpperCase() : 'N/A'
}

/** Detecta obras únicas a partir de uma lista de documentos */
export function detectarObras(docs: DocumentoBase[]): Obra[] {
  const codigos = Array.from(new Set(docs.map(d => d.obraCodigo))).filter(Boolean).sort()
  return codigos.map(codigo => ({ codigo, nome: codigo }))
}
