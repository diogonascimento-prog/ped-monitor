import * as XLSX from 'xlsx'
import { DocumentoBase, DocumentoExport, ExportMeta } from './types'

export function parseBaseFixaXLSX(buffer: ArrayBuffer): DocumentoBase[] {
  const wb = XLSX.read(buffer, { type: 'array', cellDates: true })
  const ws = wb.Sheets[wb.SheetNames[0]]
  const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' })

  return raw.map(row => {
    // Try various column name forms (with/without accents)
    const codigo = String(
      row['CÓDIGO ENGIE'] ?? row['CODIGO ENGIE'] ?? row['CÓDIGO ENGIE'] ?? Object.values(row)[0] ?? ''
    ).trim()
    const descricao = String(
      row['DESCRIÇÃO'] ?? row['DESCRICAO'] ?? row['DESCRIÇÃO'] ?? Object.values(row)[1] ?? ''
    ).trim()
    const disciplina = String(
      row['DISCIPLINA'] ?? Object.values(row)[2] ?? ''
    ).trim()
    const rawDate = row['DATA PREVISTA EMISSÃO'] ?? row['DATA PREVISTA EMISSAO'] ?? Object.values(row)[3] ?? ''

    let dataPrevista = ''
    if (rawDate instanceof Date) {
      dataPrevista = rawDate.toISOString().slice(0, 10)
    } else if (typeof rawDate === 'number' && rawDate > 0) {
      const d = new Date((rawDate - 25569) * 86400 * 1000)
      dataPrevista = d.toISOString().slice(0, 10)
    } else if (typeof rawDate === 'string' && rawDate) {
      dataPrevista = rawDate
    }

    return { codigoEngie: codigo, descricao, disciplina, dataPrevista }
  }).filter(d => d.codigoEngie.length > 2)
}

export function parseExport(buffer: ArrayBuffer): {
  documentos: DocumentoExport[]
  meta: ExportMeta
} {
  const wb = XLSX.read(buffer, { type: 'array' })
  const ws = wb.Sheets[wb.SheetNames[0]]

  const cell = (addr: string) => {
    const c = ws[addr]
    return c ? String(c.v ?? c.w ?? '') : ''
  }

  const dataImpressao = extractDate(cell('A1'))
  const projeto = extractProjeto(cell('B3')) || cell('A3') || 'N/A'

  // Header row at index 11 (row 12 in Excel), data from row 13
  const raw = XLSX.utils.sheet_to_json<Record<string, string>>(ws, {
    range: 11,
    defval: '',
  })

  const documentos: DocumentoExport[] = raw.map(row => {
    // Normalize keys — strip BOM and extra spaces
    const get = (keys: string[]) => {
      for (const k of keys) {
        const val = row[k]
        if (val !== undefined && val !== '') return String(val).trim()
      }
      // Fuzzy match
      for (const [k, v] of Object.entries(row)) {
        const kn = k.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
        for (const key of keys) {
          const kn2 = key.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
          if (kn.includes(kn2) || kn2.includes(kn)) return String(v).trim()
        }
      }
      return ''
    }

    return {
      codigoDocumento: get(['Código Documento', 'Codigo Documento', 'CÓDIGO DOCUMENTO']),
      versao: get(['Versão', 'Versao', 'VERSÃO', 'Revisão', 'Revisao']),
      titulo: get(['Titulo', 'Título', 'TITULO', 'TÍTULO']),
      emitente: get(['Emitente', 'EMITENTE']),
      especialidade: get(['Especialidade', 'ESPECIALIDADE']),
      etapa: get(['Etapa', 'ETAPA']),
      situacao: get(['Situação', 'Situacao', 'SITUAÇÃO']),
      tarefas: get(['Tarefas', 'TAREFAS']),
      dataAlteracao: get(['Data Alteração', 'Data Alteracao', 'DATA ALTERAÇÃO']),
      responsavel: get(['Responsável', 'Responsavel', 'RESPONSÁVEL']),
    }
  }).filter(d => d.codigoDocumento.length > 2)

  return { documentos, meta: { dataImpressao, projeto } }
}

function extractDate(text: string): string {
  const match = text.match(/(\d{2}\/\d{2}\/\d{4})/)
  return match ? match[1] : ''
}

function extractProjeto(text: string): string {
  if (!text) return ''
  // "Projeto: Asa Branca" or just "Asa Branca"
  const match = text.match(/Projeto[:\s]+(.+)/i)
  return match ? match[1].trim() : text.trim()
}

export function compareVersao(a: string, b: string): number {
  return a.padStart(6, '0').toUpperCase().localeCompare(b.padStart(6, '0').toUpperCase())
}

export function getUltimaRevisao(documentos: DocumentoExport[]): Map<string, DocumentoExport> {
  const map = new Map<string, DocumentoExport>()
  for (const doc of documentos) {
    const existing = map.get(doc.codigoDocumento)
    if (!existing || compareVersao(doc.versao, existing.versao) > 0) {
      map.set(doc.codigoDocumento, doc)
    }
  }
  return map
}
