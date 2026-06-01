'use client'

import { createContext, useContext } from 'react'
import { Project, DocumentoMerged, ExportMeta, DocumentoBase } from './types'
import { mergeDocumentos } from './calculations'

export interface PEDStore {
  projects: Project[]
  activeProjectId: string | null
  activeProject: Project | null
  createProject: (name: string, obra: string, baseFixa: DocumentoBase[]) => Project
  updateProjectExport: (projectId: string, docs: DocumentoMerged[], meta: ExportMeta) => void
  deleteProject: (projectId: string) => void
  setActiveProject: (id: string) => void
}

export const PEDContext = createContext<PEDStore>({
  projects: [],
  activeProjectId: null,
  activeProject: null,
  createProject: () => ({ id: '', name: '', obra: '', createdAt: '', baseFixa: [], documentos: [], meta: null, lastUpdated: null }),
  updateProjectExport: () => {},
  deleteProject: () => {},
  setActiveProject: () => {},
})

export const usePED = () => useContext(PEDContext)

const STORAGE_KEY = 'ped_v2_projects'
const ACTIVE_KEY = 'ped_v2_active'

export function loadProjectsFromStorage(): Project[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    return JSON.parse(raw)
  } catch { return [] }
}

export function saveProjectsToStorage(projects: Project[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects))
  } catch {}
}

export function loadActiveFromStorage(): string | null {
  try { return localStorage.getItem(ACTIVE_KEY) } catch { return null }
}

export function saveActiveToStorage(id: string) {
  try { localStorage.setItem(ACTIVE_KEY, id) } catch {}
}

export function makeProject(name: string, obra: string, baseFixa: DocumentoBase[]): Project {
  const id = `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  const documentos = mergeDocumentos(baseFixa, [])
  return {
    id, name, obra,
    createdAt: new Date().toISOString(),
    baseFixa,
    documentos,
    meta: null,
    lastUpdated: null,
  }
}
