'use client'

import { createContext, useContext } from 'react'
import { Project, DocumentoMerged, ExportMeta, DocumentoBase, Obra, detectarObras } from './types'
import { mergeDocumentos } from './calculations'

export type SyncStatus = 'idle' | 'syncing' | 'ok' | 'error'

export interface PEDStore {
  projects: Project[]
  activeProjectId: string | null
  activeProject: Project | null
  activeObraCodigo: string | null
  syncStatus: SyncStatus
  setActiveObraCodigo: (code: string | null) => void
  createProject: (name: string, baseFixa: DocumentoBase[]) => Project
  updateProjectExport: (projectId: string, docs: DocumentoMerged[], meta: ExportMeta) => void
  updateObraNome: (projectId: string, obraCodigo: string, nome: string) => void
  deleteProject: (projectId: string) => void
  setActiveProject: (id: string) => void
  updateMeta: (projectId: string, disciplina: string, meta: number) => void
}

export const PEDContext = createContext<PEDStore>({
  projects: [],
  activeProjectId: null,
  activeProject: null,
  activeObraCodigo: null,
  syncStatus: 'idle',
  setActiveObraCodigo: () => {},
  createProject: () => ({} as Project),
  updateProjectExport: () => {},
  updateObraNome: () => {},
  deleteProject: () => {},
  setActiveProject: () => {},
  updateMeta: () => {},
})

export const usePED = () => useContext(PEDContext)

const STORAGE_KEY = 'ped_v3_projects'
const ACTIVE_KEY  = 'ped_v3_active'

export function loadProjectsFromStorage(): Project[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') } catch { return [] }
}
export function saveProjectsToStorage(p: Project[]) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(p)) } catch {}
}
export function loadActiveFromStorage(): string | null {
  try { return localStorage.getItem(ACTIVE_KEY) } catch { return null }
}
export function saveActiveToStorage(id: string) {
  try { localStorage.setItem(ACTIVE_KEY, id) } catch {}
}

export function makeProject(name: string, baseFixa: DocumentoBase[]): Project {
  const id = `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
  const obras = detectarObras(baseFixa)
  const documentos = mergeDocumentos(baseFixa, [])
  return {
    id, name, obras, createdAt: new Date().toISOString(),
    baseFixa, documentos, meta: null, lastUpdated: null,
    todasRevisoes: {}, exportHistory: [], metas: {},
  }
}
