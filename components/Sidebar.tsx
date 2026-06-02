'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { LayoutDashboard, Table2, Upload, ChevronDown, Plus, Building2, Layers, MapPin, Monitor } from 'lucide-react'
import { usePED, SyncStatus } from '@/lib/store'
import { useState } from 'react'

function SyncIndicator() {
  const { syncStatus } = usePED()
  const map: Record<SyncStatus, { dot: string; label: string }> = {
    idle:    { dot: 'bg-white/20', label: 'Local' },
    syncing: { dot: 'bg-amber-400 animate-pulse', label: 'Sincronizando...' },
    ok:      { dot: 'bg-emerald-400', label: 'Salvo na nuvem' },
    error:   { dot: 'bg-red-400', label: 'Erro ao salvar' },
  }
  const { dot, label } = map[syncStatus]
  return (
    <div className="flex items-center gap-2">
      <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot}`} />
      <span className="text-white/25 text-[10px]">{label}</span>
    </div>
  )
}

const nav = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/tabela', label: 'Documentos', icon: Table2 },
  { href: '/upload', label: 'Atualizar Export', icon: Upload },
  { href: '/apresentacao', label: 'Apresentação', icon: Monitor },
]

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { projects, activeProject, activeObraCodigo, setActiveProject, setActiveObraCodigo } = usePED()
  const [projOpen, setProjOpen] = useState(false)

  const obras = activeProject?.obras ?? []

  return (
    <aside className="fixed left-0 top-0 h-screen w-60 bg-[#0a0f1e] border-r border-white/5 flex flex-col z-20 overflow-y-auto">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-white/5 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
            <Layers size={14} className="text-white" />
          </div>
          <div>
            <div className="text-white font-semibold text-sm tracking-tight">PED Monitor</div>
            <div className="text-white/30 text-[10px] tracking-wide uppercase">Engineering Docs</div>
          </div>
        </div>
      </div>

      {/* Project switcher */}
      <div className="px-3 py-3 border-b border-white/5 shrink-0">
        <div className="relative">
          <button
            onClick={() => setProjOpen(v => !v)}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-white/5 hover:bg-white/8 border border-white/8 transition-all text-left"
          >
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-blue-500/40 to-indigo-500/40 border border-blue-500/20 flex items-center justify-center shrink-0">
              <Building2 size={11} className="text-blue-400" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-white/90 text-xs font-medium truncate">
                {activeProject?.name ?? 'Selecionar projeto'}
              </div>
              <div className="text-white/30 text-[10px]">
                {activeProject
                  ? activeProject.meta?.dataImpressao
                    ? `Export: ${activeProject.meta.dataImpressao}`
                    : `${activeProject.obras.length} obra${activeProject.obras.length !== 1 ? 's' : ''}`
                  : ''}
              </div>
            </div>
            <ChevronDown size={12} className={`text-white/30 shrink-0 transition-transform ${projOpen ? 'rotate-180' : ''}`} />
          </button>

          {projOpen && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-[#0d1424] border border-white/10 rounded-xl shadow-2xl shadow-black/50 overflow-hidden z-50">
              {projects.map(p => (
                <button
                  key={p.id}
                  onClick={() => { setActiveProject(p.id); setProjOpen(false) }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-white/5 transition-colors text-left ${p.id === activeProject?.id ? 'bg-blue-500/10' : ''}`}
                >
                  <Building2 size={11} className="text-blue-400 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-white/80 text-xs font-medium truncate">{p.name}</div>
                    <div className="text-white/30 text-[10px]">
                      {p.meta?.dataImpressao ? p.meta.dataImpressao : `${p.obras.length} obras · ${p.documentos.length} docs`}
                    </div>
                  </div>
                  {p.id === activeProject?.id && <div className="w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" />}
                </button>
              ))}
              <div className="border-t border-white/5">
                <button
                  onClick={() => { router.push('/projetos/novo'); setProjOpen(false) }}
                  className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-white/5 text-blue-400 text-xs font-medium transition-colors"
                >
                  <Plus size={12} /> Novo Projeto
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Obras filter (within active project) */}
      {obras.length > 1 && (
        <div className="px-3 pt-3 pb-2 border-b border-white/5 shrink-0">
          <div className="text-white/20 text-[10px] font-medium uppercase tracking-wider px-1 mb-2 flex items-center gap-1.5">
            <MapPin size={9} /> Filtrar por Obra
          </div>
          <div className="space-y-0.5">
            <button
              onClick={() => setActiveObraCodigo(null)}
              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors text-left ${
                activeObraCodigo === null
                  ? 'bg-blue-600/20 text-blue-300 border border-blue-500/20'
                  : 'text-white/35 hover:text-white/60 hover:bg-white/4'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />
              Todas as obras
              <span className="ml-auto text-[10px] opacity-50">{activeProject?.documentos.length}</span>
            </button>
            {obras.map(obra => {
              const count = activeProject?.documentos.filter(d => d.obraCodigo === obra.codigo).length ?? 0
              const isActive = activeObraCodigo === obra.codigo
              return (
                <button
                  key={obra.codigo}
                  onClick={() => setActiveObraCodigo(obra.codigo)}
                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors text-left ${
                    isActive
                      ? 'bg-blue-600/20 text-blue-300 border border-blue-500/20'
                      : 'text-white/35 hover:text-white/60 hover:bg-white/4'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />
                  <span className="flex-1 min-w-0 truncate">{obra.nome !== obra.codigo ? obra.nome : obra.codigo}</span>
                  <span className="ml-auto text-[10px] opacity-50 shrink-0">{count}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 px-3 py-3 space-y-0.5">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = pathname === href
          return (
            <Link key={href} href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                active
                  ? 'bg-blue-600/20 text-blue-300 border border-blue-500/20'
                  : 'text-white/40 hover:text-white/80 hover:bg-white/5'
              }`}
            >
              <Icon size={15} className={active ? 'text-blue-400' : ''} />
              <span className="text-[13px] font-medium">{label}</span>
            </Link>
          )
        })}
        <div className="pt-3 pb-1">
          <div className="text-white/20 text-[10px] font-medium uppercase tracking-wider px-3 mb-1">Gestão</div>
        </div>
        <Link href="/projetos"
          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${
            pathname === '/projetos'
              ? 'bg-blue-600/20 text-blue-300 border border-blue-500/20'
              : 'text-white/40 hover:text-white/80 hover:bg-white/5'
          }`}
        >
          <Building2 size={15} className={pathname === '/projetos' ? 'text-blue-400' : ''} />
          <span className="text-[13px] font-medium">Projetos</span>
        </Link>
      </nav>

      <div className="px-5 py-4 border-t border-white/5 shrink-0 space-y-2">
        <SyncIndicator />
        <div className="text-white/20 text-[10px] font-medium uppercase tracking-wider">ENGIE / ENGETECNICA</div>
      </div>
    </aside>
  )
}
