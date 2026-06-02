import * as XLSX from 'xlsx'
import { DocumentoBase, DocumentoExport, ExportMeta, extrairObraCodigo } from './types'

export function parseBaseFixaXLSX(buffer: ArrayBuffer): DocumentoBase[] {
  const wb = XLSX.read(buffer, { type: 'array', cellDates: true })
  const ws = wb.Sheets[wb.SheetNames[0]]
  const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' })

  return raw.map(row => {
    const vals = Object.values(row)
    const codigo = String(
      row['CÓDIGO ENGIE'] ?? row['CODIGO ENGIE'] ?? row['Código ENGIE'] ?? vals[0] ?? ''
    ).trim()
    const descricao = String(
      row['DESCRIÇÃO'] ?? row['DESCRICAO'] ?? row['Descrição'] ?? vals[1] ?? ''
    ).trim()
    const disciplina = String(
      row['DISCIPLINA'] ?? row['Disciplina'] ?? vals[2] ?? ''
    ).trim()
    const rawDate = row['DATA PREVISTA EMISSÃO'] ?? row['DATA PREVISTA EMISSAO'] ?? vals[3] ?? ''

    let dataPrevista = ''
    if (rawDate instanceof Date) {
      dataPrevista = rawDate.toISOString().slice(0, 10)
    } else if (typeof rawDate === 'number' && rawDate > 0) {
      dataPrevista = new Date((rawDate - 25569) * 86400 * 1000).toISOString().slice(0, 10)
    } else if (typeof rawDate === 'string' && rawDate) {
      dataPrevista = rawDate
    }

    return {
      codigoEngie: codigo,
      obraCodigo: extrairObraCodigo(codigo),
      descricao,
      disciplina,
      dataPrevista,
    }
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
  const projeto = extractProjeto(cell('B3')) || extractProjeto(cell('A3')) || 'N/A'

  const raw = XLSX.utils.sheet_to_json<Record<string, string>>(ws, { range: 11, defval: '' })

  const documentos: DocumentoExport[] = raw.map(row => {
    const get = (...keys: string[]) => {
      for (const k of keys) {
        const val = row[k]
        if (val !== undefined && String(val).trim() !== '') return String(val).trim()
      }
      // fuzzy: normalize accents and try partial match
      const normKeys = keys.map(k => normalize(k))
      for (const [k, v] of Object.entries(row)) {
        const kn = normalize(k)
        if (normKeys.some(nk => kn.includes(nk) || nk.includes(kn))) return String(v).trim()
      }
      return ''
    }
    return {
      codigoDocumento: get('Código Documento', 'Codigo Documento', 'CÓDIGO DOCUMENTO', 'CODIGO DOCUMENTO'),
      versao:          get('Versão', 'Versao', 'VERSÃO', 'Revisão', 'Revisao', 'Versão'),
      titulo:          get('Titulo', 'Título', 'TITULO', 'TÍTULO'),
      emitente:        get('Emitente', 'EMITENTE'),
      especialidade:   get('Especialidade', 'ESPECIALIDADE'),
      etapa:           get('Etapa', 'ETAPA'),
      situacao:        get('Situação', 'Situacao', 'SITUAÇÃO', 'SITUACAO'),
      tarefas:         get('Tarefas', 'TAREFAS'),
      dataAlteracao:   get('Data Alteração', 'Data Alteracao', 'DATA ALTERAÇÃO', 'DATA ALTERACAO'),
      responsavel:     get('Responsável', 'Responsavel', 'RESPONSÁVEL', 'RESPONSAVEL'),
    }
  }).filter(d => d.codigoDocumento.length > 2)

  return { documentos, meta: { dataImpressao, projeto } }
}

/** Returns all revisions per document code, sorted ascending by version */
export function getAllRevisoes(documentos: DocumentoExport[]): Record<string, DocumentoExport[]> {
  const map: Record<string, DocumentoExport[]> = {}
  for (const doc of documentos) {
    if (!map[doc.codigoDocumento]) map[doc.codigoDocumento] = []
    map[doc.codigoDocumento].push(doc)
  }
  for (const key of Object.keys(map)) {
    map[key].sort((a, b) => compareVersao(a.versao, b.versao))
  }
  return map
}

// ─── Versão sort: 0A < 0B < 00 < 01 < 1A < 1B ────────────────────────────────
// Regra: dentro do mesmo nível (dígito inicial), letras (rascunhos) < números (oficiais)
function parseVersaoKey(v: string): [number, number, string] {
  const s = (v ?? '').trim().toUpperCase()
  if (!s) return [9999, 1, '']

  // Primeiro caractere define o nível (deve ser dígito)
  const levelDigit = parseInt(s[0], 10)
  if (isNaN(levelDigit)) {
    // Versão puramente alfabética (ex: "A", "B") — trata como rascunho nível 0
    return [0, 0, s]
  }

  const rest = s.slice(1) // tudo após o primeiro dígito

  // Se rest começa com letra → é rascunho (0), com dígito → é oficial (1)
  const isDraft = rest.length > 0 && /^[A-Z]/.test(rest)

  return [levelDigit, isDraft ? 0 : 1, rest]
}

export function compareVersao(a: string, b: string): number {
  const ka = parseVersaoKey(a)
  const kb = parseVersaoKey(b)
  if (ka[0] !== kb[0]) return ka[0] - kb[0]
  if (ka[1] !== kb[1]) return ka[1] - kb[1]
  return ka[2].localeCompare(kb[2])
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

// ─── Helpers ─────────────────────────────────────────────────────────────────
function normalize(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

function extractDate(text: string): string {
  const match = text.match(/(\d{2}\/\d{2}\/\d{4})/)
  return match ? match[1] : ''
}

function extractProjeto(text: string): string {
  if (!text) return ''
  const match = text.match(/Projeto[:\s]+(.+)/i)
  return match ? match[1].trim() : text.trim()
}
