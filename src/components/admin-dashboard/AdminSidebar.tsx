'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React, { useState } from 'react'
import { MatrixEntity } from '@/lib/adminMatrix'

export default function AdminSidebar({ user, entities }: { user: any; entities: MatrixEntity[] }) {
  const pathname = usePathname()
  
  // Collapsible State
  const [openDepts, setOpenDepts] = useState<Record<string, boolean>>({})
  const [openCats, setOpenCats] = useState<Record<string, boolean>>({})

  const toggleDept = (dept: string) => setOpenDepts(prev => ({ ...prev, [dept]: !prev[dept] }))
  const toggleCat = (cat: string) => setOpenCats(prev => ({ ...prev, [cat]: !prev[cat] }))

  // --- RBAC (Role-Based) ---
  const isAdminUser = user?.role === 'admin'
  const isAgentUser = user?.role === 'team-agent' || user?.role === 'super-agent'
  const userDepts: string[] = Array.isArray(user?.departments) ? user.departments : []

  // --- PBAC (Payment-Based Tiers) ---
  const userTier = user?.agentTier || 'free'
  const tierWeights: Record<string, number> = { free: 0, pro: 1, enterprise: 2 }

  const canSeeDept = (dept: string) => {
    if (isAdminUser) return true
    if (isAgentUser && dept === 'sports') return true
    if (dept === 'admin') return false
    return userDepts.includes(dept)
  }

  const canSeeEntity = (entity: MatrixEntity) => {
    if (isAdminUser) return true
    // Future Tier check:
    // const requiredTier = (entity as any).minTier || 'free'
    // if (tierWeights[userTier] < tierWeights[requiredTier]) return false
    return true
  }

  const ChevronDown = () => (
    <svg className="w-3 h-3 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
  )

  const ChevronRight = () => (
    <svg className="w-3 h-3 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </svg>
  )

  const [mobileOpen, setMobileOpen] = useState(false)

  const navContent = (
    <nav className="flex-1 overflow-y-auto py-4 scrollbar-thin scrollbar-thumb-[#2a4a3a] scrollbar-track-transparent">
      <ul className="space-y-1 pb-10">
        <li key="Overview">
          <Link
            href="/admin-dashboard"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-3 px-6 py-2 text-sm transition-colors ${
              pathname === '/admin-dashboard' ? 'bg-[#1a2e22] text-[#83c68e] border-r-2 border-[#83c68e]' : 'text-gray-400 hover:text-white hover:bg-[#16221b]'
            }`}
          >
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            <span className="truncate">Overview</span>
          </Link>
        </li>
        {(isAdminUser || user?.role === 'editor') && (
          <li key="SiteControls">
            <Link
              href="/admin-dashboard/site-controls"
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-6 py-2 text-sm transition-colors ${
                pathname === '/admin-dashboard/site-controls'
                  ? 'bg-[#1a2e22] text-[#83c68e] border-r-2 border-[#83c68e]'
                  : 'text-gray-400 hover:text-white hover:bg-[#16221b]'
              }`}
            >
              <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
              </svg>
              <span className="truncate">Site Controls</span>
            </Link>
          </li>
        )}

        {['sports', 'tech', 'admin'].map(dept => {
          if (!canSeeDept(dept)) return null
          
          const deptEntities = entities.filter(e => e.department === dept && canSeeEntity(e))
          if (deptEntities.length === 0) return null

          // Smart Categorization
          const getCategory = (slug: string) => {
            const s = slug.toLowerCase()
            if (dept === 'tech') return 'Startups & Tech'
            if (dept === 'admin') {
              if (['article', 'categor', 'comment', 'media', 'past-data'].some(k => s.includes(k))) return 'Editorial'
              if (['ads', 'newsletter', 'event', 'offer', 'subscriber', 'contact'].some(k => s.includes(k))) return 'Marketing'
              if (['poll', 'quiz', 'question'].some(k => s.includes(k))) return 'Polls & Quizzes'
              if (['job', 'niche'].some(k => s.includes(k))) return 'Jobs'
              return 'System'
            }
            if (s.includes('agent') || s.includes('ledger') || s.includes('engine')) return 'Data Engine'
            if (s.includes('match') || s.includes('clean') || s.includes('live') || s.includes('fetch') || s.includes('minute')) return 'Matches & Fixtures'
            if (s.includes('team') || s.includes('player') || s.includes('lineup') || s.includes('coach') || s.includes('injur') || s.includes('call')) return 'Teams & Players'
            if (s.includes('compet') || s.includes('gate') || s.includes('ticket')) return 'Competitions & Ticketing'
            if (s.includes('stadium') || s.includes('referee')) return 'Venues & Officials'
            if (s.includes('sponsor') || s.includes('jersey') || s.includes('stream')) return 'Commercial'
            return 'Other Sports'
          }

          // FIXED: Explicitly map the categories based on department
          let categoryOrder: string[] = []
          if (dept === 'tech') categoryOrder = ['Startups & Tech']
          else if (dept === 'admin') categoryOrder = ['Editorial', 'Marketing', 'Polls & Quizzes', 'Jobs', 'System']
          else categoryOrder = ['Data Engine', 'Matches & Fixtures', 'Teams & Players', 'Competitions & Ticketing', 'Venues & Officials', 'Commercial', 'Other Sports']

          const grouped = categoryOrder
            .map(cat => ({ name: cat, items: deptEntities.filter(e => getCategory(e.slug) === cat) }))
            .filter(group => group.items.length > 0)

          const isDeptOpen = openDepts[dept] === true

          return (
            <React.Fragment key={dept}>
              <li className="px-6 pt-6 pb-2">
                <button 
                  type="button"
                  onClick={() => toggleDept(dept)}
                  className="flex items-center gap-2 w-full text-xs font-mono uppercase tracking-widest text-[#83c68e] hover:text-white transition-colors"
                >
                  {isDeptOpen ? <ChevronDown /> : <ChevronRight />}
                  {dept} Data
                </button>
              </li>
              
              {isDeptOpen && grouped.map(group => {
                const isCatOpen = openCats[group.name] === true
                return (
                  <div key={group.name} className="mb-2">
                    <li className="px-8 py-1">
                      <button
                        type="button"
                        onClick={() => toggleCat(group.name)}
                        className="flex items-center gap-2 w-full text-[10px] font-mono uppercase tracking-wider text-gray-500 hover:text-gray-300 transition-colors"
                      >
                        {isCatOpen ? <ChevronDown /> : <ChevronRight />}
                        {group.name}
                      </button>
                    </li>
                    {isCatOpen && group.items.map(e => {
                      const isActive = pathname === `/admin-dashboard/matrix/${e.slug}`
                      return (
                        <li key={e.slug}>
                          <Link
                            href={`/admin-dashboard/matrix/${e.slug}`}
                            onClick={() => setMobileOpen(false)}
                            className={`flex items-center gap-3 pl-12 pr-6 py-1.5 text-sm transition-colors border-l-2 ${
                              isActive 
                                ? 'bg-[#1a2e22] text-[#83c68e] border-[#83c68e]' 
                                : 'text-gray-400 hover:text-white hover:bg-[#16221b] border-transparent'
                            }`}
                          >
                            <svg className="w-4 h-4 shrink-0 opacity-70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={e.icon} />
                            </svg>
                            <span className="truncate">{e.name}</span>
                          </Link>
                        </li>
                      )
                    })}
                  </div>
                )
              })}
            </React.Fragment>
          )
        })}

        {isAdminUser && (
           <li className="px-6 pt-6 pb-2 mt-auto">
              <Link
                href="/Kaskazini"
                onClick={() => setMobileOpen(false)}
                className="text-xs text-[#83c68e] bg-[#1a2e22] hover:bg-[#21402f] border border-[#2a4a3a] px-3 py-2 rounded block text-center font-mono uppercase tracking-widest transition-colors"
              >
                Payload Admin &rarr;
              </Link>
           </li>
        )}
      </ul>
    </nav>
  )

  return (
    <>
      <div className="md:hidden sticky top-0 z-40 flex items-center justify-between gap-3 bg-[#0d1411] border-b border-[#2a4a3a] px-4 py-3">
        <Link href="/admin-dashboard" className="font-display text-lg uppercase tracking-widest text-[#83c68e]">
          Kaskazini <span className="text-white">Data</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(v => !v)}
          aria-expanded={mobileOpen}
          className="rounded border border-[#2a4a3a] bg-[#1a2e22] px-3 py-1.5 font-mono text-xs uppercase tracking-widest text-[#83c68e]"
        >
          {mobileOpen ? 'Close' : 'Menu'}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-[#0d1411] border-b border-[#2a4a3a] max-h-[75vh] overflow-y-auto">
          {navContent}
        </div>
      )}

      <aside className="w-64 bg-[#0d1411] border-r border-[#2a4a3a] flex-col hidden md:flex sticky top-0 h-screen shrink-0">
        <div className="p-6 border-b border-[#2a4a3a]">
          <Link href="/admin-dashboard" className="font-display text-xl uppercase tracking-widest text-[#83c68e]">
            Kaskazini <span className="text-white">Data</span>
          </Link>
        </div>
        {navContent}
      </aside>
    </>
  )
}