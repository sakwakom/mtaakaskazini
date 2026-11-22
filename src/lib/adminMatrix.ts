export type MatrixFilter = {
  field: string
  label: string
  type: 'text' | 'select' | 'date' | 'number' | 'relation'
  options?: { label: string; value: string }[]
  relationTo?: string
}

export type MatrixEntity = {
  slug: string
  name: string
  department: 'sports' | 'tech' | 'admin'
  collection: string
  icon: string
  defaultColumns: string[]
  filters?: MatrixFilter[]
}

export const MATRIX_ENTITIES: MatrixEntity[] = [
  // --- SPORTS ---
  {
    slug: 'matches',
    name: 'Matches',
    department: 'sports',
    collection: 'matches',
    icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
    defaultColumns: ['kickoff', 'label', 'homeScore', 'awayScore', 'status'],
    filters: [
      { field: 'status', label: 'Status', type: 'select', options: [
        { label: 'Scheduled', value: 'scheduled' }, { label: 'Live', value: 'live' }, { label: 'Finished', value: 'finished' }
      ]},
      { field: 'resultType', label: 'Result Type', type: 'select', options: [
        { label: 'Normal', value: 'normal' }, { label: 'Walkover', value: 'walkover' }, { label: 'Abandoned', value: 'abandoned' }
      ]},
      { field: 'kickoff', label: 'Kickoff After', type: 'date' },
      { field: 'homeTeam', label: 'Home Team', type: 'relation', relationTo: 'teams' },
      { field: 'awayTeam', label: 'Away Team', type: 'relation', relationTo: 'teams' },
      { field: 'competition', label: 'Competition', type: 'relation', relationTo: 'competitions' }
    ]
  },
  {
    slug: 'teams',
    name: 'Teams',
    department: 'sports',
    collection: 'teams',
    icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z',
    defaultColumns: ['name', 'gender', 'county', 'active'],
    filters: [
      { field: 'gender', label: 'Gender', type: 'select', options: [
        { label: 'Men', value: 'men' }, { label: 'Women', value: 'women' }, { label: 'Mixed', value: 'mixed' }
      ]}
    ]
  },
  {
    slug: 'players',
    name: 'Players',
    department: 'sports',
    collection: 'squad-players',
    icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
    defaultColumns: ['name', 'position', 'nationality', 'injured'],
    filters: [
      { field: 'injured', label: 'Injured', type: 'select', options: [
        { label: 'Yes', value: 'true' }, { label: 'No', value: 'false' }
      ]}
    ]
  },
  {
    slug: 'competitions',
    name: 'Competitions',
    department: 'sports',
    collection: 'competitions',
    icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
    defaultColumns: ['name', 'season', 'gender', 'tier', 'active'],
    filters: [
      { field: 'active', label: 'Active', type: 'select', options: [
        { label: 'Yes', value: 'true' }, { label: 'No', value: 'false' }
      ]}
    ]
  },
  {
    slug: 'referees',
    name: 'Referees',
    department: 'sports',
    collection: 'referees',
    icon: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
    defaultColumns: ['name', 'country', 'discipline']
  },
  {
    slug: 'stadiums',
    name: 'Stadiums',
    department: 'sports',
    collection: 'stadiums',
    icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4',
    defaultColumns: ['name', 'county', 'capacity', 'hireCost']
  },

  // --- TECH ---
  {
    slug: 'startups',
    name: 'Startups',
    department: 'tech',
    collection: 'startups',
    icon: 'M13 10V3L4 14h7v7l9-11h-7z',
    defaultColumns: ['name', 'stage', 'foundedYear', 'status']
  },
  {
    slug: 'startup-raises',
    name: 'Startup Raises',
    department: 'tech',
    collection: 'startup-raises',
    icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
    defaultColumns: ['amount', 'round', 'date']
  },

  // --- ADMIN / EDITORIAL ---
  {
    slug: 'articles',
    name: 'Articles',
    department: 'admin',
    collection: 'articles',
    icon: 'M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z',
    defaultColumns: ['title', 'status', 'publishedAt'],
    filters: [
      { field: 'status', label: 'Status', type: 'select', options: [
        { label: 'Draft', value: 'draft' }, { label: 'Published', value: 'published' }
      ]}
    ]
  },
  {
    slug: 'jobs',
    name: 'Jobs',
    department: 'admin',
    collection: 'jobs',
    icon: 'M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
    defaultColumns: ['title', 'type', 'paid', 'status'],
    filters: [
      { field: 'paid', label: 'Paid', type: 'select', options: [
        { label: 'Yes', value: 'true' }, { label: 'No', value: 'false' }
      ]}
    ]
  },
  {
    slug: 'match-events',
    name: 'Match Events (Goals/Cards)',
    department: 'sports',
    collection: 'matches',
    icon: 'M13 10V3L4 14h7v7l9-11h-7z',
    defaultColumns: ['matchLabel', 'team', 'player', 'type', 'minute'],
    filters: [
      { field: 'type', label: 'Event Type', type: 'select', options: [
        { label: 'Goal', value: 'goal' },
        { label: 'Try', value: 'try' },
        { label: 'Yellow Card', value: 'yellow-card' },
        { label: 'Red Card', value: 'red-card' },
        { label: 'Assist', value: 'assist' }
      ]},
      { field: 'team', label: 'Team', type: 'relation', relationTo: 'teams' }
    ]
  },
  {
    slug: 'cleansheets',
    name: 'Cleansheets',
    department: 'sports',
    collection: 'matches',
    icon: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
    defaultColumns: ['kickoff', 'label', 'homeScore', 'awayScore'],
    filters: []
  },]