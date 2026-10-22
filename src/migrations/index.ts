import * as migration_20261019_171125 from './20261019_171125';
import * as migration_20261020_141142_add_gender from './20261020_141142_add_gender';
import * as migration_20261022_061946_add_team_gender from './20261022_061946_add_team_gender';
import * as migration_20261022_113920 from './20261022_113920';
import * as migration_20261022_113952_add_cointy_and_stadium_ownership from './20261022_113952_add_cointy_and_stadium_ownership';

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
    name: '20261022_113952_add_cointy_and_stadium_ownership'
  },
];
