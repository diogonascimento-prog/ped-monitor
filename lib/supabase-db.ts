import { supabase } from './supabase'
import { Project } from './types'

// ─── Row shape in Supabase ────────────────────────────────────────────────────
interface ProjectRow {
  id: string
  name: string
  obras: Project['obras']
  metas: Project['metas']
  export_meta: Project['meta']
  export_history: Project['exportHistory']
  base_fixa: Project['baseFixa']
  documentos: Project['documentos']
  todas_revisoes: Project['todasRevisoes']
  created_at: string
  updated_at: string
}

function rowToProject(row: ProjectRow): Project {
  return {
    id: row.id,
    name: row.name,
    obras: row.obras ?? [],
    metas: row.metas ?? {},
    meta: row.export_meta ?? null,
    exportHistory: row.export_history ?? [],
    baseFixa: row.base_fixa ?? [],
    documentos: row.documentos ?? [],
    todasRevisoes: row.todas_revisoes ?? {},
    createdAt: row.created_at,
    lastUpdated: row.updated_at,
  }
}

function projectToRow(p: Project) {
  return {
    id: p.id,
    name: p.name,
    obras: p.obras,
    metas: p.metas ?? {},
    export_meta: p.meta,
    export_history: p.exportHistory ?? [],
    base_fixa: p.baseFixa,
    documentos: p.documentos,
    todas_revisoes: p.todasRevisoes ?? {},
    updated_at: new Date().toISOString(),
  }
}

// ─── CRUD ─────────────────────────────────────────────────────────────────────

export async function dbLoadProjects(): Promise<Project[]> {
  const { data, error } = await supabase
    .from('ped_projects')
    .select('*')
    .order('created_at', { ascending: true })

  if (error) {
    console.error('[Supabase] load error:', error.message)
    return []
  }
  return (data as ProjectRow[]).map(rowToProject)
}

export async function dbUpsertProject(project: Project): Promise<boolean> {
  const { error } = await supabase
    .from('ped_projects')
    .upsert(projectToRow(project), { onConflict: 'id' })

  if (error) {
    console.error('[Supabase] upsert error:', error.message)
    return false
  }
  return true
}

export async function dbDeleteProject(id: string): Promise<boolean> {
  const { error } = await supabase
    .from('ped_projects')
    .delete()
    .eq('id', id)

  if (error) {
    console.error('[Supabase] delete error:', error.message)
    return false
  }
  return true
}
