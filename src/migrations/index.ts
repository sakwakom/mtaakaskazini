import * as migration_20261019_171125 from './20261019_171125'
import * as migration_20261020_141142_add_gender from './20261020_141142_add_gender'
import * as migration_20261022_061946_add_team_gender from './20261022_061946_add_team_gender'
import * as migration_20261022_113920 from './20261022_113920'
import * as migration_20261022_113952_add_cointy_and_stadium_ownership from './20261022_113952_add_cointy_and_stadium_ownership'
import * as migration_20261024_031733 from './20261024_031733'
import * as migration_20261025_084321 from './20261025_084321'
import * as migration_20261026_024051_add_hire_cost_promos_clicks from './20261026_024051_add_hire_cost_promos_clicks'
import * as migration_20261027_173617_add_coach_licences from './20261027_173617_add_coach_licences'
import * as migration_20261029_034754_add_lineup_complete from './20261029_034754_add_lineup_complete'
import * as migration_20261029_093109_add_competition_organiser from './20261029_093109_add_competition_organiser'
import * as migration_20261029_131833_add_events_organiser from './20261029_131833_add_events_organiser'

export const migrations = [
  {
    up: migration_20261019_171125.up,
    down: migration_20261019_171125.down,
    name: '20261019_171125',
  },
  {
    up: migration_20261020_141142_add_gender.up,
    down: migration_20261020_141142_add_gender.down,
    name: '20261020_141142_add_gender',
  },
  {
    up: migration_20261022_061946_add_team_gender.up,
    down: migration_20261022_061946_add_team_gender.down,
    name: '20261022_061946_add_team_gender',
  },
  {
    up: migration_20261022_113920.up,
    down: migration_20261022_113920.down,
    name: '20261022_113920',
  },
  {
    up: migration_20261022_113952_add_cointy_and_stadium_ownership.up,
    down: migration_20261022_113952_add_cointy_and_stadium_ownership.down,
    name: '20261022_113952_add_cointy_and_stadium_ownership',
  },
  {
    up: migration_20261024_031733.up,
    down: migration_20261024_031733.down,
    name: '20261024_031733',
  },
  {
    up: migration_20261025_084321.up,
    down: migration_20261025_084321.down,
    name: '20261025_084321',
  },
  {
    up: migration_20261026_024051_add_hire_cost_promos_clicks.up,
    down: migration_20261026_024051_add_hire_cost_promos_clicks.down,
    name: '20261026_024051_add_hire_cost_promos_clicks',
  },

  {
    up: migration_20261027_173617_add_coach_licences.up,
    down: migration_20261027_173617_add_coach_licences.down,
    name: '20261027_173617_add_coach_licences',
  },
  {
    up: migration_20261029_034754_add_lineup_complete.up,
    down: migration_20261029_034754_add_lineup_complete.down,
    name: '20261029_034754_add_lineup_complete',
  },
  {
    up: migration_20261029_093109_add_competition_organiser.up,
    down: migration_20261029_093109_add_competition_organiser.down,
    name: '20261029_093109_add_competition_organiser',
  },
  {
    up: migration_20261029_131833_add_events_organiser.up,
    down: migration_20261029_131833_add_events_organiser.down,
    name: '20261029_131833_add_events_organiser',
  },
]
