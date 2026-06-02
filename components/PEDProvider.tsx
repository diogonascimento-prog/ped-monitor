'use client'

import { useState, useEffect, ReactNode, useCallback, useRef } from 'react'
import {
  PEDContext, loadProjectsFromStorage, saveProjectsToStorage,
  loadActiveFromStorage, saveActiveToStorage, makeProject,
} from '@/lib/store'
import { Project, DocumentoMerged, ExportMeta, DocumentoBase, detectarObras, ExportHistoryEntry } from '@/lib/types'
import { mergeDocumentos, calcularKPIs } from '@/lib/calculations'
import { getAllRevisoes } from '@/lib/parsers'
import { dbLoadProjects, dbUpsertProject, dbDeleteProject } from '@/lib/supabase-db'

type SyncStatus = 'idle' | 'syncing' | 'ok' | 'error'

export default function PEDProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([])
  const [activeProjectId, setActiveProjectIdState] = useState<string | null>(null)
  const [activeObraCodigo, setActiveObraCodigo] = useState<string | null>(null)
  const [hydrated, setHydrated] = useState(false)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle')
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── Boot: load from Supabase (fallback: localStorage) ──────────────────────
  useEffect(() => {
    async function boot() {
      setSyncStatus('syncing')
      const remote = await dbLoadProjects()

      let loaded: Project[]
      if (remote.length > 0) {
        // Supabase is source of truth
        loaded = remote.map(p => ({
          ...p,
          todasRevisoes: p.todasRevisoes ?? {},
          exportHistory: p.exportHistory ?? [],
          metas: p.metas ?? {},
        }))
        saveProjectsToStorage(loaded)
        setSyncStatus('ok')
      } else {
        // Fallback: localStorage (first use or offline)
        const stored = loadProjectsFromStorage()
        loaded = stored.map(p => ({
          ...p,
          todasRevisoes: p.todasRevisoes ?? {},
          exportHistory: p.exportHistory ?? [],
          metas: p.metas ?? {},
        }))
        setSyncStatus(stored.length > 0 ? 'ok' : 'idle')
      }

      const activeId = loadActiveFromStorage()
      setProjects(loaded)
      if (loaded.length > 0)
        setActiveProjectIdState(loaded.find(p => p.id === activeId) ? activeId : loaded[0].id)
      setHydrated(true)
    }
    boot()
  }, [])

  // ── Debounced sync to Supabase ─────────────────────────────────────────────
  function scheduleSync(updatedProject: Project) {
    if (syncTimer.current) clearTimeout(syncTimer.current)
    syncTimer.current = setTimeout(async () => {
      setSyncStatus('syncing')
      const ok = await dbUpsertProject(updatedProject)
      setSyncStatus(ok ? 'ok' : 'error')
    }, 800)
  }

  function scheduleSyncAll(allProjects: Project[]) {
    // Used when deleting — just sync all
    if (syncTimer.current) clearTimeout(syncTimer.current)
    syncTimer.current = setTimeout(async () => {
      setSyncStatus('syncing')
      try {
        await Promise.all(allProjects.map(dbUpsertProject))
        setSyncStatus('ok')
      } catch { setSyncStatus('error') }
    }, 800)
  }

  const activeProject = projects.find(p => p.id === activeProjectId) ?? null

  // ── Actions ────────────────────────────────────────────────────────────────
  const createProject = useCallback((name: string, baseFixa: DocumentoBase[]): Project => {
    const project = makeProject(name, baseFixa)
    setProjects(prev => {
      const next = [...prev, project]
      saveProjectsToStorage(next)
      scheduleSync(project)
      return next
    })
    setActiveProjectIdState(project.id)
    saveActiveToStorage(project.id)
    setActiveObraCodigo(null)
    return project
  }, [])

  const updateProjectExport = useCallback((projectId: string, docs: DocumentoMerged[], meta: ExportMeta) => {
    setProjects(prev => {
      const project = prev.find(p => p.id === projectId)
      if (!project) return prev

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

      const updated: Project = {
        ...project,
        documentos: docs,
        meta,
        lastUpdated: new Date().toISOString(),
        obras: detectarObras(docs),
        todasRevisoes,
        exportHistory: [...(project.exportHistory ?? []), historyEntry],
      }

      const next = prev.map(p => p.id !== projectId ? p : updated)
      saveProjectsToStorage(next)
      scheduleSync(updated)
      return next
    })
  }, [])

  const updateObraNome = useCallback((projectId: string, obraCodigo: string, nome: string) => {
    setProjects(prev => {
      const updated = prev.find(p => p.id === projectId)
      if (!updated) return prev
      const upd: Project = {
        ...updated,
        obras: updated.obras.map(o => o.codigo === obraCodigo ? { ...o, nome } : o),
      }
      const next = prev.map(p => p.id !== projectId ? p : upd)
      saveProjectsToStorage(next)
      scheduleSync(upd)
      return next
    })
  }, [])

  const deleteProject = useCallback((projectId: string) => {
    setProjects(prev => {
      const next = prev.filter(p => p.id !== projectId)
      saveProjectsToStorage(next)
      // Delete from Supabase immediately
      dbDeleteProject(projectId)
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
      const updated = prev.find(p => p.id === projectId)
      if (!updated) return prev
      const upd: Project = { ...updated, metas: { ...(updated.metas ?? {}), [disciplina]: meta } }
      const next = prev.map(p => p.id !== projectId ? p : upd)
      saveProjectsToStorage(next)
      scheduleSync(upd)
      return next
    })
  }, [])

  if (!hydrated) return null

  return (
    <PEDContext.Provider value={{
      projects, activeProjectId, activeProject,
      activeObraCodigo, setActiveObraCodigo,
      syncStatus,
      createProject, updateProjectExport, updateObraNome,
      deleteProject, setActiveProject, updateMeta,
    }}>
      {children}
    </PEDContext.Provider>
  )
}
