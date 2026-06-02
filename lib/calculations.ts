import { DocumentoBase, DocumentoExport, DocumentoMerged, StatusFinal } from './types'
import { getUltimaRevisao } from './parsers'
import { groupDisciplina } from './disciplinas'

export function calcularStatus(doc: DocumentoExport | undefined): StatusFinal {
  if (!doc) return 'Não Emitido'

  const sit = doc.situacao
  const etapa = doc.etapa

  if (sit === 'Conforme') return 'Aprovado'
  if (sit === 'Liberado para execução') return 'Liberado'
  if (sit === 'Conforme com Comentários') return 'Aprovado c/ Coment.'
  if (sit === 'Não conforme' || sit === 'Devolvido') return 'Reprovado'

  if (['Em análise', 'Em análise pela concessionária', 'Aguardando envio para análise'].includes(etapa))
    return 'Em Análise'

  if (['Em revisão', 'Em rascunho', 'Aguardando nova versão'].includes(etapa))
    return 'Em Revisão'

  if (etapa === 'Cancelado' || sit === 'Cancelado') return 'Cancelado'
  if (etapa === 'Em execução' || etapa === 'Arquivado') return 'Em Revisão'

  return 'Não Emitido'
}

export function isAprovado(status: StatusFinal): boolean {
  return status === 'Aprovado' || status === 'Liberado' || status === 'Aprovado c/ Coment.'
}

export function mergeDocumentos(
  baseFixa: DocumentoBase[],
  exportDocs: DocumentoExport[]
): DocumentoMerged[] {
  const ultimasRevisoes = getUltimaRevisao(exportDocs)
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)

  return baseFixa.map(base => {
    const exp = ultimasRevisoes.get(base.codigoEngie)
    const statusFinal = calcularStatus(exp)
    const emAtraso = !isAprovado(statusFinal) && !!base.dataPrevista && new Date(base.dataPrevista) < hoje
    return { ...base, export: exp, statusFinal, emAtraso }
  })
}

export function calcularKPIs(docs: DocumentoMerged[]) {
  const total = docs.length
  const emitidos = docs.filter(d => d.export !== undefined).length
  const aprovados = docs.filter(d => isAprovado(d.statusFinal)).length
  const emAnalise = docs.filter(d => d.statusFinal === 'Em Análise').length
  const reprovados = docs.filter(d => d.statusFinal === 'Reprovado').length
  const avancoGeral = total > 0 ? (aprovados / total) * 100 : 0
  return { total, emitidos, aprovados, emAnalise, reprovados, avancoGeral }
}

export function calcularPorDisciplina(docs: DocumentoMerged[]) {
  const map = new Map<string, { total: number; aprovados: number; porStatus: Record<string, number> }>()

  for (const doc of docs) {
    const disc = groupDisciplina(doc.disciplina)
    if (!map.has(disc)) map.set(disc, { total: 0, aprovados: 0, porStatus: {} })
    const entry = map.get(disc)!
    entry.total++
    if (isAprovado(doc.statusFinal)) entry.aprovados++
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

export function calcularPorObra(docs: DocumentoMerged[]) {
  const map = new Map<string, { total: number; aprovados: number; emAnalise: number; reprovados: number }>()

  for (const doc of docs) {
    const k = doc.obraCodigo || 'N/A'
    if (!map.has(k)) map.set(k, { total: 0, aprovados: 0, emAnalise: 0, reprovados: 0 })
    const e = map.get(k)!
    e.total++
    if (isAprovado(doc.statusFinal)) e.aprovados++
    if (doc.statusFinal === 'Em Análise') e.emAnalise++
    if (doc.statusFinal === 'Reprovado') e.reprovados++
  }

  return Array.from(map.entries())
    .map(([obraCodigo, data]) => ({
      obraCodigo,
      ...data,
      avanco: data.total > 0 ? (data.aprovados / data.total) * 100 : 0,
    }))
    .sort((a, b) => b.avanco - a.avanco)
}

export function calcularPorStatus(docs: DocumentoMerged[]) {
  const map = new Map<StatusFinal, number>()
  for (const doc of docs) map.set(doc.statusFinal, (map.get(doc.statusFinal) ?? 0) + 1)
  return Array.from(map.entries()).map(([status, count]) => ({ status, count }))
}

export function calcularCurvaS(docs: DocumentoMerged[]) {
  const byMonth = new Map<string, number>()
  for (const doc of docs) {
    if (doc.export && isAprovado(doc.statusFinal)) {
      const match = doc.export.dataAlteracao.match(/(\d{2})\/(\d{2})\/(\d{4})/)
      if (match) {
        const key = `${match[3]}-${match[2]}`
        byMonth.set(key, (byMonth.get(key) ?? 0) + 1)
      }
    }
  }
  const meses = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
  let acumulado = 0
  return Array.from(byMonth.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([mes, count]) => {
      acumulado += count
      const [ano, m] = mes.split('-')
      return { mes: `${meses[parseInt(m) - 1]}/${ano.slice(2)}`, mesKey: mes, count, acumulado }
    })
}

export function calcularCurvaSPlanejada(baseFixa: DocumentoBase[]) {
  const byMonth = new Map<string, number>()
  for (const doc of baseFixa) {
    if (!doc.dataPrevista) continue
    // dataPrevista can be YYYY-MM-DD or DD/MM/YYYY
    let key = ''
    const isoMatch = doc.dataPrevista.match(/^(\d{4})-(\d{2})-\d{2}$/)
    const brMatch = doc.dataPrevista.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
    if (isoMatch) {
      key = `${isoMatch[1]}-${isoMatch[2]}`
    } else if (brMatch) {
      key = `${brMatch[3]}-${brMatch[2]}`
    }
    if (key) byMonth.set(key, (byMonth.get(key) ?? 0) + 1)
  }
  const meses = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
  let acumulado = 0
  return Array.from(byMonth.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([mes, count]) => {
      acumulado += count
      const [ano, m] = mes.split('-')
      return { mes: `${meses[parseInt(m) - 1]}/${ano.slice(2)}`, mesKey: mes, count, acumulado }
    })
}

export function calcularVelocidade(docs: DocumentoMerged[]): number {
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - 30)
  let count = 0
  for (const doc of docs) {
    if (!doc.export || !isAprovado(doc.statusFinal)) continue
    const match = doc.export.dataAlteracao.match(/(\d{2})\/(\d{2})\/(\d{4})/)
    if (!match) continue
    const d = new Date(`${match[3]}-${match[2]}-${match[1]}`)
    if (d >= cutoff) count++
  }
  return count / 30
}

export function calcularPrevisaoConclusao(docs: DocumentoMerged[]): {
  velocidade: number
  diasRestantes: number | null
  dataEstimada: string | null
  aprovados: number
  total: number
} {
  const aprovados = docs.filter(d => isAprovado(d.statusFinal)).length
  const total = docs.length
  const restam = total - aprovados
  const velocidade = calcularVelocidade(docs)

  if (velocidade <= 0 || restam <= 0) {
    return { velocidade, diasRestantes: null, dataEstimada: null, aprovados, total }
  }

  const diasRestantes = Math.ceil(restam / velocidade)
  const dataEst = new Date()
  dataEst.setDate(dataEst.getDate() + diasRestantes)
  const dataEstimada = dataEst.toLocaleDateString('pt-BR')

  return { velocidade, diasRestantes, dataEstimada, aprovados, total }
}

// ─── Análise Matricial (Subestação × Disciplina × Status) ────────────────────

export interface MatrizRow {
  obraCodigo: string
  obraNome: string
  disciplina: string        // agrupada
  previsto: number
  emitido: number
  emAnalise: number
  emRevisao: number
  reprovado: number
  aprovadoComent: number
  aprovado: number
  liberado: number
  cancelado: number
}

export interface MatrizTotais {
  previsto: number
  emitido: number
  emAnalise: number
  emRevisao: number
  reprovado: number
  aprovadoComent: number
  aprovado: number
  liberado: number
  cancelado: number
}

export function calcularMatriz(
  docs: DocumentoMerged[],
  obraNomes: Record<string, string> = {}
): { rows: MatrizRow[]; totais: MatrizTotais } {
  const map = new Map<string, MatrizRow>()

  for (const doc of docs) {
    const obra = doc.obraCodigo || 'N/A'
    const disc = groupDisciplina(doc.disciplina)
    const key = `${obra}||${disc}`

    if (!map.has(key)) {
      map.set(key, {
        obraCodigo: obra,
        obraNome: obraNomes[obra] ?? obra,
        disciplina: disc,
        previsto: 0, emitido: 0, emAnalise: 0, emRevisao: 0,
        reprovado: 0, aprovadoComent: 0, aprovado: 0, liberado: 0, cancelado: 0,
      })
    }

    const row = map.get(key)!
    row.previsto++
    if (doc.export) row.emitido++

    switch (doc.statusFinal) {
      case 'Em Análise':          row.emAnalise++;     break
      case 'Em Revisão':          row.emRevisao++;     break
      case 'Reprovado':           row.reprovado++;     break
      case 'Aprovado c/ Coment.': row.aprovadoComent++;break
      case 'Aprovado':            row.aprovado++;      break
      case 'Liberado':            row.liberado++;      break
      case 'Cancelado':           row.cancelado++;     break
    }
  }

  const rows = Array.from(map.values())
    .sort((a, b) => a.obraCodigo.localeCompare(b.obraCodigo) || a.disciplina.localeCompare(b.disciplina))

  const totais: MatrizTotais = rows.reduce((acc, r) => ({
    previsto:       acc.previsto       + r.previsto,
    emitido:        acc.emitido        + r.emitido,
    emAnalise:      acc.emAnalise      + r.emAnalise,
    emRevisao:      acc.emRevisao      + r.emRevisao,
    reprovado:      acc.reprovado      + r.reprovado,
    aprovadoComent: acc.aprovadoComent + r.aprovadoComent,
    aprovado:       acc.aprovado       + r.aprovado,
    liberado:       acc.liberado       + r.liberado,
    cancelado:      acc.cancelado      + r.cancelado,
  }), { previsto:0, emitido:0, emAnalise:0, emRevisao:0, reprovado:0, aprovadoComent:0, aprovado:0, liberado:0, cancelado:0 })

  return { rows, totais }
}

export function calcularPorResponsavel(docs: DocumentoMerged[]) {
  const map = new Map<string, { pendentes: number; reprovados: number }>()
  for (const doc of docs) {
    const resp = doc.export?.responsavel || 'Sem responsável'
    if (!map.has(resp)) map.set(resp, { pendentes: 0, reprovados: 0 })
    const e = map.get(resp)!
    if (!isAprovado(doc.statusFinal)) e.pendentes++
    if (doc.statusFinal === 'Reprovado') e.reprovados++
  }
  return Array.from(map.entries())
    .map(([responsavel, data]) => ({ responsavel, ...data }))
    .filter(r => r.pendentes > 0)
    .sort((a, b) => b.pendentes - a.pendentes)
}
