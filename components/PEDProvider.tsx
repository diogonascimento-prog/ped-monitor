'use client'

import { useState, useEffect, ReactNode, useCallback } from 'react'
import {
  PEDContext, loadProjectsFromStorage, saveProjectsToStorage,
  loadActiveFromStorage, saveActiveToStorage, makeProject,
} from '@/lib/store'
import { Project, DocumentoMerged, ExportMeta, DocumentoBase, detectarObras } from '@/lib/types'
import { mergeDocumentos } from '@/lib/calculations'

export default function PEDProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([])
  const [activeProjectId, setActiveProjectIdState] = useState<string | null>(null)
  const [activeObraCodigo, setActiveObraCodigo] = useState<string | null>(null)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const stored = loadProjectsFromStorage()
    const activeId = loadActiveFromStorage()
    setProjects(stored)
    if (stored.length > 0)
      setActiveProjectIdState(stored.find(p => p.id === activeId) ? activeId : stored[0].id)
    setHydrated(true)
  }, [])

  const activeProject = projects.find(p => p.id === activeProjectId) ?? null

  const createProject = useCallback((name: string, baseFixa: DocumentoBase[]): Project => {
    const project = makeProject(name, baseFixa)
    setProjects(prev => { const next = [...prev, project]; saveProjectsToStorage(next); return next })
    setActiveProjectIdState(project.id)
    saveActiveToStorage(project.id)
    setActiveObraCodigo(null)
    return project
  }, [])

  const updateProjectExport = useCallback((projectId: string, docs: DocumentoMerged[], meta: ExportMeta) => {
    setProjects(prev => {
      const next = prev.map(p => p.id !== projectId ? p : {
        ...p,
        documentos: docs,
        meta,
        lastUpdated: new Date().toISOString(),
        // re-detect obras from merged docs (export may have more obras than base fixa)
        obras: detectarObras(docs),
      })
      saveProjectsToStorage(next)
      return next
    })
  }, [])

  const updateObraNome = useCallback((projectId: string, obraCodigo: string, nome: string) => {
    setProjects(prev => {
      const next = prev.map(p => p.id !== projectId ? p : {
        ...p,
        obras: p.obras.map(o => o.codigo === obraCodigo ? { ...o, nome } : o),
      })
      saveProjectsToStorage(next)
      return next
    })
  }, [])

  const deleteProject = useCallback((projectId: string) => {
    setProjects(prev => {
      const next = prev.filter(p => p.id !== projectId)
      saveProjectsToStorage(next)
      if (activeProjectId === projectId) {
        const newId = next[0]?.id ?? null
        setActiveProjectIdState(newId)
        if (newId) saveActiveToStorage(newId)
        setActiveObraCodigo(null)
      }
      return next
    })
  }, [activeProjectId])

  const setActiveProject = useCallback((id: string) => {
    setActiveProjectIdState(id)
    saveActiveToStorage(id)
    setActiveObraCodigo(null)
  }, [])

  if (!hydrated) return null

  return (
    <PEDContext.Provider value={{
      projects, activeProjectId, activeProject,
      activeObraCodigo, setActiveObraCodigo,
      createProject, updateProjectExport, updateObraNome,
      deleteProject, setActiveProject,
    }}>
      {children}
    </PEDContext.Provider>
  )
}
