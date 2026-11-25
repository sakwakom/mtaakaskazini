 

export type ImporterSportFormat =
  | 'football-11'
  | 'football-5'
  | 'rugby-15'
  | 'rugby-7'
  | 'basketball'
  | 'hockey'

export type PlayerRole = 'none' | 'captain' | 'vice-captain'

export type ParsedSheetRow = {
  rowIndex: number
  section: 'starter' | 'substitute'
  rawLine: string
  rawName: string
  normalizedName: string
  shirtNumber: number | null
  role: PlayerRole
  positionHint?: 'GK' | 'RB' | 'CB' | 'LB' | 'MID' | 'LW' | 'RW' | 'S' | null
}

export type PlayerCandidate = {
  playerId: string | number
  name: string
  displayLabel: string
  teamId: string | number
  teamName: string
  shirtNumber: number | null
  position: string | null
  gender: 'male' | 'female' | null
  historicalAppearances: number
  historicalShirtNumbers: number[]
  matchReason:
    | 'exact-with-shirt'
    | 'alias-with-shirt'
    | 'exact-shirt-mismatch'
    | 'alias-shirt-mismatch'
    | 'shirt-only-confirm'
    | 'historical-appearance'
    | 'global-transfer'
    | 'fuzzy-candidate'
  confidence: number
}

export type ResolutionStatus =
  | 'matched'
  | 'shirt-mismatch'
  | 'confirm-identity'
  | 'historical-match'
  | 'transfer-candidate'
  | 'ambiguous'
  | 'new-player'
  | 'rejected'

export type ResolvedRow = ParsedSheetRow & {
  status: ResolutionStatus
  selectedPlayerId: string | number | null
  approvedCreate: boolean
  candidates: PlayerCandidate[]
  warnings: string[]
  errors: string[]
}

export type DuplicateCandidate = {
  id: string | number
  title: string
  subtitle: string
  metadata: Record<string, string | number | boolean | null>
  usageCount: number
  lastUsedAt?: string | null
}

export type DuplicateConflictPayload = {
  code:
    | 'DUPLICATE_STADIUM'
    | 'DUPLICATE_FIXTURE'
    | 'DUPLICATE_PLAYER'
    | 'CONCURRENT_MODIFICATION'
    | 'EXISTING_LINEUP_CONFIRM'
  message: string
  incoming: Record<string, unknown>
  candidates: DuplicateCandidate[]
  allowKeepBoth: boolean
}

export type LedgerEntry = {
  seq: number
  action: 'created' | 'updated' | 'unchanged' | 'rejected'
  entityType: 'squad-player' | 'lineup' | 'match' | 'stadium'
  playerId?: string | number | null
  matchId?: string | number | null
  teamId?: string | number | null
  field: string
  oldValue: unknown
  newValue: unknown
  reason?: string
}

export type BalancedLedger = {
  totalParsed: number
  created: number
  updated: number
  unchanged: number
  rejected: number
  balanced: boolean
  entries: LedgerEntry[]
}
