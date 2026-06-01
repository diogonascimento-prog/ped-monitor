import { DocumentoBase, DocumentoExport, DocumentoMerged, StatusFinal } from './types'
import { getUltimaRevisao } from './parsers'

export function calcularStatus(doc: DocumentoExport | undefined): StatusFinal {
  if (!doc) return 'Não Emitido'

  const sit = doc.situacao
  const etapa = doc.etapa

  if (sit === 'Conforme') return 'Aprovado'
  if (sit === 'Liberado para execução') return 'Liberado'
  if (sit === 'Conforme com Comentários') return 'Aprovado c/ Coment.'
  if (sit === 'Não conforme' || sit === 'Devolvido') return 'Reprovado'

  if (
    etapa === 'Em análise' ||
    etapa === 'Em análise pela concessionária' ||
    etapa === 'Aguardando envio para análise'
  ) return 'Em Análise'

  if (
    etapa === 'Em revisão' ||
    etapa === 'Em rascunho' ||
    etapa === 'Aguardando nova versão'
  ) return 'Em Revisão'

  if (etapa === 'Cancelado' || sit === 'Cancelado') return 'Cancelado'

  // Default for "Em execução" or "Arquivado" without a clear situation
  if (etapa === 'Em execução' || etapa === 'Arquivado') return 'Em Revisão'

  return 'Não Emitido'
}

export function mergeDocumentos(
  baseFixa: DocumentoBase[],
  exportDocs: DocumentoExport[]
): DocumentoMerged[] {
  const ultimasRevisoes = getUltimaRevisao(exportDocs)
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)

  return baseFixa.map((base) => {
    const exp = ultimasRevisoes.get(base.codigoEngie)
    const statusFinal = calcularStatus(exp)
    const aprovado = statusFinal === 'Aprovado' || statusFinal === 'Liberado' || statusFinal === 'Aprovado c/ Coment.'

    let emAtraso = false
    if (base.dataPrevista && !aprovado) {
      const prevista = new Date(base.dataPrevista)
      emAtraso = prevista < hoje
    }

    return {
      ...base,
      export: exp,
      statusFinal,
      emAtraso,
    }
  })
}

export function calcularKPIs(docs: DocumentoMerged[]) {
  const total = docs.length
  const emitidos = docs.filter(d => d.export !== undefined).length
  const aprovados = docs.filter(d =>
    d.statusFinal === 'Aprovado' ||
    d.statusFinal === 'Liberado' ||
    d.statusFinal === 'Aprovado c/ Coment.'
  ).length
  const emAnalise = docs.filter(d => d.statusFinal === 'Em Análise').length
  const reprovados = docs.filter(d => d.statusFinal === 'Reprovado').length
  const avancoGeral = total > 0 ? (aprovados / total) * 100 : 0

  return { total, emitidos, aprovados, emAnalise, reprovados, avancoGeral }
}

export function calcularPorDisciplina(docs: DocumentoMerged[]) {
  const map = new Map<string, { total: number; aprovados: number; porStatus: Record<string, number> }>()

  for (const doc of docs) {
    if (!map.has(doc.disciplina)) {
      map.set(doc.disciplina, { total: 0, aprovados: 0, porStatus: {} })
    }
    const entry = map.get(doc.disciplina)!
    entry.total++
    if (
      doc.statusFinal === 'Aprovado' ||
      doc.statusFinal === 'Liberado' ||
      doc.statusFinal === 'Aprovado c/ Coment.'
    ) {
      entry.aprovados++
    }
    entry.porStatus[doc.statusFinal] = (entry.porStatus[doc.statusFinal] ?? 0) + 1
  }

  return Array.from(map.entries())
    .map(([disciplina, data]) => ({
      disciplina,
      total: data.total,
      aprovados: data.aprovados,
      avanco: data.total > 0 ? (data.aprovados / data.total) * 100 : 0,
      porStatus: data.porStatus,
    }))
    .sort((a, b) => b.avanco - a.avanco)
}

export function calcularPorStatus(docs: DocumentoMerged[]) {
  const map = new Map<StatusFinal, number>()
  for (const doc of docs) {
    map.set(doc.statusFinal, (map.get(doc.statusFinal) ?? 0) + 1)
  }
  return Array.from(map.entries()).map(([status, count]) => ({ status, count }))
}

export function calcularCurvaS(docs: DocumentoMerged[]) {
  // Group approvals by month using dataAlteracao
  const byMonth = new Map<string, number>()

  for (const doc of docs) {
    if (
      doc.export &&
      (doc.statusFinal === 'Aprovado' || doc.statusFinal === 'Liberado' || doc.statusFinal === 'Aprovado c/ Coment.')
    ) {
      const raw = doc.export.dataAlteracao
      // Format: "DD/MM/YYYY - HH:MM" or "DD/MM/YYYY"
      const match = raw.match(/(\d{2})\/(\d{2})\/(\d{4})/)
      if (match) {
        const key = `${match[3]}-${match[2]}`
        byMonth.set(key, (byMonth.get(key) ?? 0) + 1)
      }
    }
  }

  const sorted = Array.from(byMonth.entries()).sort(([a], [b]) => a.localeCompare(b))
  let acumulado = 0
  return sorted.map(([mes, count]) => {
    acumulado += count
    const [ano, m] = mes.split('-')
    const meses = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
    return { mes: `${meses[parseInt(m) - 1]}/${ano.slice(2)}`, count, acumulado }
  })
}
