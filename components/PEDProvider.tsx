'use client'

import { useState, useEffect, ReactNode, useCallback } from 'react'
import {
  PEDContext, loadProjectsFromStorage, saveProjectsToStorage,
  loadActiveFromStorage, saveActiveToStorage, makeProject,
} from '@/lib/store'
import { Project, DocumentoMerged, ExportMeta, DocumentoBase } from '@/lib/types'
import { mergeDocumentos } from '@/lib/calculations'

export default function PEDProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([])
  const [activeProjectId, setActiveProjectIdState] = useState<string | null>(null)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const stored = loadProjectsFromStorage()
    const activeId = loadActiveFromStorage()
    setProjects(stored)
    if (stored.length > 0) {
      setActiveProjectIdState(activeId && stored.find(p => p.id === activeId) ? activeId : stored[0].id)
    }
    setHydrated(true)
  }, [])

  const activeProject = projects.find(p => p.id === activeProjectId) ?? null

  const createProject = useCallback((name: string, obra: string, baseFixa: DocumentoBase[]): Project => {
    const project = makeProject(name, obra, baseFixa)
    setProjects(prev => {
      const next = [...prev, project]
      saveProjectsToStorage(next)
      return next
    })
    setActiveProjectIdState(project.id)
    saveActiveToStorage(project.id)
    return project
  }, [])

  const updateProjectExport = useCallback((projectId: string, docs: DocumentoMerged[], meta: ExportMeta) => {
    setProjects(prev => {
      const next = prev.map(p =>
        p.id === projectId
          ? { ...p, documentos: docs, meta, lastUpdated: new Date().toISOString() }
          : p
      )
      saveProjectsToStorage(next)
      return next
    })
  }, [])

  const deleteProject = useCallback((projectId: string) => {
    setProjects(prev => {
      const next = prev.filter(p => p.id !== projectId)
      saveProjectsToStorage(next)
      if (activeProjectId === projectId) {
        const newActive = next[0]?.id ?? null
        setActiveProjectIdState(newActive)
        if (newActive) saveActiveToStorage(newActive)
      }
      return next
    })
  }, [activeProjectId])

  const setActiveProject = useCallback((id: string) => {
    setActiveProjectIdState(id)
    saveActiveToStorage(id)
  }, [])

  if (!hydrated) return null

  return (
    <PEDContext.Provider value={{
      projects, activeProjectId, activeProject,
      createProject, updateProjectExport, deleteProject, setActiveProject,
    }}>
      {children}
    </PEDContext.Provider>
  )
}
