'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React from 'react'

type NavItem = {
  type?: 'header' | 'link'
  name: string
  path?: string
  icon?: string
  departments?: string[]
}

const NAV: NavItem[] = [
  { name: 'Overview', path: '/admin-dashboard', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
  
  { type: 'header', name: 'Sports Data', departments: ['sports'] },
  { name: 'Matches', path: '/admin-dashboard/matrix/matches', icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z', departments: ['sports'] },
  { name: 'Match Events', path: '/admin-dashboard/matrix/match-events', icon: 'M13 10V3L4 14h7v7l9-11h-7z', departments: ['sports'] },
  { name: 'Cleansheets', path: '/admin-dashboard/matrix/cleansheets', icon: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z', departments: ['sports'] },
  { name: 'Teams', path: '/admin-dashboard/matrix/teams', icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z', departments: ['sports'] },
  { name: 'Players', path: '/admin-dashboard/matrix/players', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z', departments: ['sports'] },
  { name: 'Competitions', path: '/admin-dashboard/matrix/competitions', icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z', departments: ['sports'] },
  { name: 'Referees', path: '/admin-dashboard/matrix/referees', icon: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z', departments: ['sports'] },
  { name: 'Stadiums', path: '/admin-dashboard/matrix/stadiums', icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4', departments: ['sports'] },
  { name: 'Team Dashboard', path: '/admin-dashboard/team-dashboard', icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z', departments: ['sports'] },
  { name: 'League Dashboard', path: '/admin-dashboard/league', icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z', departments: ['sports'] },

  { type: 'header', name: 'Tech Data', departments: ['tech'] },
  { name: 'Startups', path: '/admin-dashboard/matrix/startups', icon: 'M13 10V3L4 14h7v7l9-11h-7z', departments: ['tech'] },
  { name: 'Startup Raises', path: '/admin-dashboard/matrix/startup-raises', icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z', departments: ['tech'] },

  { type: 'header', name: 'Editorial', departments: ['admin'] },
  { name: 'Articles', path: '/admin-dashboard/matrix/articles', icon: 'M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z', departments: ['admin'] },
  { name: 'Jobs', path: '/admin-dashboard/matrix/jobs', icon: 'M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z', departments: ['admin'] },
]
export default function AdminSidebar({ user }: { user: any }) {
  const pathname = usePathname()

  const isAdminUser = user?.role === 'admin'
  const userDepts: string[] = Array.isArray(user?.departments) ? user.departments : []
  const canSee = (item: { departments?: string[] }) => {
    if (isAdminUser) return true
    if (!item.departments || item.departments.length === 0) return true
    return item.departments.some((d) => userDepts.includes(d))
  }
  const visibleNav = NAV.filter(canSee)

  return (
    <aside className="w-64 bg-[#0d1411] border-r border-[#2a4a3a] flex flex-col hidden md:flex sticky top-0 h-screen">
      <div className="p-6 border-b border-[#2a4a3a]">
        <Link href="/" className="font-display text-xl uppercase tracking-widest text-[#83c68e]">
          Kaskazini <span className="text-white">Admin</span>
        </Link>
      </div>
      <nav className="flex-1 overflow-y-auto py-4">
        <ul className="space-y-1">
          {visibleNav.map((item) => {
            if (item.type === 'header') {
              return (
                <li key={item.name} className="px-6 pt-4 pb-2 text-xs font-mono uppercase tracking-widest text-gray-500">
                  {item.name}
                </li>
              )
            }

            const isActive = pathname === item.path
            return (
              <li key={item.name}>
                <Link
                  href={item.path || '#'}
                  className={`flex items-center gap-3 px-6 py-2 text-sm transition-colors ${
                    isActive ? 'bg-[#1a2e22] text-[#83c68e] border-r-2 border-[#83c68e]' : 'text-gray-400 hover:text-white hover:bg-[#16221b]'
                  }`}
                >
                  <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={item.icon} />
                  </svg>
                  <span className="truncate">{item.name}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
      <div className="p-4 border-t border-[#2a4a3a]">
        <Link href="/admin" className="text-xs text-gray-500 hover:text-white uppercase tracking-widest block text-center">
          Payload Backend &rarr;
        </Link>
      </div>
    </aside>
  )
}