'use client'

import { useState, useEffect, ReactNode, useCallback } from 'react'
import {
  PEDContext, loadProjectsFromStorage, saveProjectsToStorage,
  loadActiveFromStorage, saveActiveToStorage, makeProject,
} from '@/lib/store'
import { Project, DocumentoMerged, ExportMeta, DocumentoBase, detectarObras, ExportHistoryEntry } from '@/lib/types'
import { mergeDocumentos, calcularKPIs, isAprovado } from '@/lib/calculations'
import { getAllRevisoes } from '@/lib/parsers'

export default function PEDProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([])
  const [activeProjectId, setActiveProjectIdState] = useState<string | null>(null)
  const [activeObraCodigo, setActiveObraCodigo] = useState<string | null>(null)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const stored = loadProjectsFromStorage()
    // Migrate old projects that lack new fields
    const migrated = stored.map(p => ({
      ...p,
      todasRevisoes: p.todasRevisoes ?? {},
      exportHistory: p.exportHistory ?? [],
      metas: p.metas ?? {},
    }))
    const activeId = loadActiveFromStorage()
    setProjects(migrated)
    if (migrated.length > 0)
      setActiveProjectIdState(migrated.find(p => p.id === activeId) ? activeId : migrated[0].id)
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
      const project = prev.find(p => p.id === projectId)
      if (!project) return prev

      // Collect all export docs from merged docs
      const allExportDocs = docs.flatMap(d => d.export ? [d.export] : [])
      const todasRevisoes = getAllRevisoes(allExportDocs)

      const kpis = calcularKPIs(docs)
      const historyEntry: ExportHistoryEntry = {
        id: `hist_${Date.now()}`,
        dataImport: new Date().toISOString(),
        dataImpressao: meta.dataImpressao,
        totalDocs: kpis.total,
        aprovados: kpis.aprovados,
        avanco: kpis.avancoGeral,
      }

      const next = prev.map(p => p.id !== projectId ? p : {
        ...p,
        documentos: docs,
        meta,
        lastUpdated: new Date().toISOString(),
        // re-detect obras from merged docs (export may have more obras than base fixa)
        obras: detectarObras(docs),
        todasRevisoes,
        exportHistory: [...(p.exportHistory ?? []), historyEntry],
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

  const updateMeta = useCallback((projectId: string, disciplina: string, meta: number) => {
    setProjects(prev => {
      const next = prev.map(p => p.id !== projectId ? p : {
        ...p,
        metas: { ...(p.metas ?? {}), [disciplina]: meta },
      })
      saveProjectsToStorage(next)
      return next
    })
  }, [])

  if (!hydrated) return null

  return (
    <PEDContext.Provider value={{
      projects, activeProjectId, activeProject,
      activeObraCodigo, setActiveObraCodigo,
      createProject, updateProjectExport, updateObraNome,
      deleteProject, setActiveProject, updateMeta,
    }}>
      {children}
    </PEDContext.Provider>
  )
}
