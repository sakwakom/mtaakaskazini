import { Payload } from 'payload'

export type MatrixFilter = {
  field: string
  label: string
  type: 'text' | 'select' | 'date' | 'number' | 'relation'
  options?: { label: string; value: string }[]
  relationTo?: string
}

export type MatrixEntity = {
  description?: string
  slug: string
  name: string
  department: 'sports' | 'tech' | 'admin'
  collection: string
  icon: string
  defaultColumns: string[]
  filters?: MatrixFilter[]
}

export function getMatrixEntities(payload: Payload): MatrixEntity[] {
  const entities: MatrixEntity[] = []
  
  // --- 1. VIRTUAL METRICS (Computed from Match Events) ---
  entities.push({
    slug: 'match-events',
    name: 'Match Events (Goals/Cards)',
    description: 'Query every goal, card, and assist.',
    department: 'sports',
    collection: 'matches',
    icon: 'M13 10V3L4 14h7v7l9-11h-7z',
    defaultColumns: ['matchLabel', 'team', 'player', 'type', 'minute'],
    filters: [
      { field: 'type', label: 'Event Type', type: 'select', options: [
        { label: 'Goal', value: 'goal' },
        { label: 'Yellow Card', value: 'yellow-card' },
        { label: 'Red Card', value: 'red-card' },
        { label: 'Assist', value: 'assist' }
      ]},
      { field: 'team', label: 'Team', type: 'relation', relationTo: 'teams' }
    ]
  })
  
  entities.push({
    slug: 'player-minutes',
    name: 'Minutes Played',
    description: 'Player game time calculated from lineups and subs.',
    department: 'sports',
    collection: 'matches',
    icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
    defaultColumns: ['player', 'team', 'minutesPlayed'],
    filters: [{ field: 'team', label: 'Team', type: 'relation', relationTo: 'teams' }]
  })

  entities.push({
    slug: 'cleansheets',
    name: 'Cleansheets',
    description: 'Matches where a team kept a clean sheet.',
    department: 'sports',
    collection: 'matches',
    icon: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
    defaultColumns: ['kickoff', 'label', 'homeScore', 'awayScore'],
    filters: []
  })

  // --- 2. AUTO-DISCOVER ALL COLLECTIONS ---
  const ignore = ['users', 'payload-preferences', 'payload-migrations', 'search', 'page-views', 'contact-messages', 'subscribers', 'notification-prefs', 'matrix-saved-views']

  payload.config.collections.forEach((coll) => {
    if (ignore.includes(coll.slug)) return

    // Determine department
    let department: 'sports' | 'tech' | 'admin' = 'admin'
    const sportsKeywords = ['team', 'player', 'match', 'competition', 'stadium', 'referee', 'coach', 'lineup', 'call', 'injur', 'sponsor', 'jersey', 'gate', 'ticket', 'stream', 'fetch', 'live', 'visual', 'rugby', 'agent']
    const techKeywords = ['startup', 'raise', 'investor']
    
    if (sportsKeywords.some(k => coll.slug.includes(k))) department = 'sports'
    else if (techKeywords.some(k => coll.slug.includes(k))) department = 'tech'

    const defaultColumns: string[] = []
    const filters: MatrixFilter[] = []

    // Recursively traverse fields to build columns and filters
    const traverse = (fields: any[]) => {
      fields.forEach(f => {
        if (f.type === 'tabs' || f.type === 'row' || f.type === 'group') {
           if (f.fields) traverse(f.fields)
           return
        }
        
        if (f.hidden || f.name === 'id' || f.name === 'createdAt' || f.name === 'updatedAt') return

        const isColumn = (name: string) => defaultColumns.includes(name)

        // Columns (first 4 fields we find)
        if (['text', 'textarea', 'email', 'number', 'date', 'checkbox'].includes(f.type)) {
           if (defaultColumns.length < 4 && !isColumn(f.name)) defaultColumns.push(f.name)
        }
        
        // Relations
        if (f.type === 'relationship' || f.type === 'upload') {
           if (defaultColumns.length < 4 && !isColumn(f.name)) defaultColumns.push(f.name)
           if (f.relationTo && typeof f.relationTo === 'string' && !filters.find(x => x.field === f.name)) {
             filters.push({ field: f.name, label: f.label || f.name, type: 'relation', relationTo: f.relationTo })
           }
        }
        
        // Select Dropdowns
        if (f.type === 'select') {
           if (defaultColumns.length < 4 && !isColumn(f.name)) defaultColumns.push(f.name)
           if (f.options && !filters.find(x => x.field === f.name)) {
             filters.push({
               field: f.name,
               label: f.label || f.name,
               type: 'select',
               options: f.options.map((o: any) => typeof o === 'string' ? { label: o, value: o } : { label: o.label, value: o.value })
             })
           }
        }
      })
    }

    traverse(coll.fields)
    
    // Fallback column
    if (defaultColumns.length === 0) defaultColumns.push('id')

    // Format Name
    const rawName = coll.labels?.plural || coll.slug
    const name = typeof rawName === 'string' ? rawName : coll.slug
    const formattedName = name.charAt(0).toUpperCase() + name.slice(1).replace(/-/g, ' ')

    entities.push({
      slug: coll.slug,
      name: formattedName,
      description: `Query, filter, and export all ${formattedName.toLowerCase()} data.`,
      department,
      collection: coll.slug,
      icon: 'M4 6h16M4 10h16M4 14h16M4 18h16',
      defaultColumns,
      filters
    })
  })

  return entities.sort((a, b) => a.name.localeCompare(b.name))
}
