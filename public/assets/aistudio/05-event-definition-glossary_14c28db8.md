# Cleaned Event Definition Glossary (`src/lib/dataEngine/dictionary.ts`)

Aligned conceptually with Opta event definitions, trimmed to remove redundant tags and fix outcome mismatches.

## 1. Football (`FOOTBALL_EVENTS`)

| **Category** | **`eventType`** | **Definition** | **Allowed `outcomes` / `subTypes`** |
|---|---|---|---|
| **Goal** | `goal` | Ball wholly crosses goal line legally | `scored` · `open-play`, `counter`, `transition`, `corner`, `freekick`, `throw-in`, `penalty`, `penalty-rebound` |
| **Goal** | `own-goal` | Defender puts ball into own net (no assist) | `scored` |
| **Goal** | `penalty` | Foul/handball inside defending box awarding spot-kick | `won`, `conceded` |
| **Goal** | `penalty-missed` | Spot-kick fails to score | `missed`, `saved` |
| **Shot** | `shot-in-box` | Attempt to score from inside the 18-yard box | `on-target`, `off-target`, `blocked` · `open-play`, `counter`, `set-piece`, `header` |
| **Shot** | `shot-out-box` | Attempt to score from outside the 18-yard box | `on-target`, `off-target`, `blocked` · `open-play`, `counter`, `set-piece` |
| **Shot** | `set-piece-chance` | Direct attacking threat from a dead-ball restart | `created` · `corner`, `freekick`, `throw-in` |
| **Cross** | `cross-left` / `cross-right` | Delivery from wide flank into opponent box | `complete`, `incomplete`, `blocked` |
| **Distribution** | `pass` | Intentional pass to a teammate | `complete`, `incomplete` · `short`, `medium`, `long` |
| **Distribution** | `progressive-pass` | Completed pass moving ball `>= 25%` closer to goal or into box | `complete` |
| **Distribution** | `through-pass` | Pass splitting defensive line into space | `complete`, `incomplete` |
| **Distribution** | `key-pass` | Final pass/cross leading directly to a shot | `complete` |
| **Distribution** | `assist` | Final touch/pass creating a teammate's goal | `complete` |
| **Distribution** | `dribble` | Attempted take-on to beat an opponent | `won`, `lost` |
| **Distribution** | `second-ball` | Contest for loose rebound after aerial duel/clearance | `won`, `lost` |
| **Distribution** | `ball-lost` | Unforced possession turnover | `lost` |
| **GK** | `gk-save` | GK stops on-target shot (or logs conceded in dual-entry) | `saved`, `conceded` · `normal`, `penalty` |
| **GK** | `gk-claim` | GK leaves line to catch or punch high ball | `catch`, `punch`, `miss`, `drop` |
| **GK** | `gk-goal-kick` | Restart from 6-yard box | `complete`, `incomplete` · `short`, `long` |
| **GK** | `gk-throw-out` / `gk-kick-out` | In-play GK distribution by hand or foot | `complete`, `incomplete` |
| **GK** | `gk-run-out` | Sweeper-keeper intervention outside box | `successful`, `unsuccessful` |
| **Defense** | `ball-recovery` | Picking up loose ball to regain possession | `won` · `positioning`, `counterpressing` |
| **Defense** | `tackle` | Challenge to dispossess dribbling opponent | `won`, `lost` |
| **Defense** | `interception` | Defender cuts out opponent pass | `won` · `own-half`, `opp-half` |
| **Defense** | `clearance` | Kicking/heading ball away from danger | `complete` |
| **Defense** | `aerial-duel` | Head-to-head airborne challenge | `won`, `lost` |
| **Defense** | `block` | Defender blocks flight path of shot or close cross | `complete` |
| **Other** | `box-touch` / `box-carry` | Touch inside opponent box / dribbling entry into box | — |
| **Other** | `corner` / `throw-in` / `freekick` | Dead-ball restarts | `throw-in`: `complete`, `incomplete` |
| **Other** | `injury` | Play stoppage for medical assessment | `treatment`, `sub-needed` |
| **Discipline** | `foul` | Law infringement awarding free-kick or penalty | `committed`, `won` |
| **Discipline** | `offside` | Attacking player caught offside | — |
| **Discipline** | `yellow-card` / `second-yellow` / `red-card` | Referee cautions and dismissals | — |
| **Sub / Meta** | `sub` / `possession-state` | Player swap / ball-in-play state marker | `possession-state`: `in-play`, `dead` · `own-half`, `opp-half` |

## 2. Rugby (`RUGBY_EVENTS`)

| **Category** | **`eventType`** | **Definition** | **Allowed `outcomes` / `subTypes`** |
|---|---|---|---|
| **Score** | `try` | Grounding ball in opponent in-goal (`5 pts`; `penalty-try` = `7 pts`) | `scored` · `lineout`, `scrum`, `turnover`, `opp-kick`, `restart`, `tap-penalty`, `penalty-try` |
| **Score** | `conversion` | Kick at goal after a try (`2 pts`) | `made`, `missed` |
| **Score** | `penalty-goal` / `drop-goal` | Penalty kick (`3 pts`) / open-play drop kick (`3 pts`) | `made`, `missed` |
| **Score** | `held-up` | Carrier crosses try line but prevented from grounding | `goal-line-dropout`, `5m-scrum` · `attacking`, `defending` |
| **Attack** | `ball-carry` | Player carries ball forward in hand | `gain`, `no-gain` · `normal`, `contact`, `kick-return` |
| **Attack** | `tackle-break` / `line-break` | Evades tackler / pierces defensive line into space | `won` |
| **Attack** | `offload` | Pass released while in contact | `complete`, `incomplete` |
| **Attack** | `rugby-pass` / `base-pass` | Open-play pass / pass off base of ruck, scrum, lineout, or maul | `complete`, `incomplete` (`bad-pass`) |
| **Attack** | `rugby-assist` | Final pass/offload/kick creating try or line-break | `complete` · `try-assist`, `line-break-assist`, `kick-pass` |
| **Attack** | `penalty-gain` | Option taken after winning penalty | `gained` · `kick-to-touch`, `tap-and-go`, `scrum`, `points`, `goalable-not-taken` |
| **Attack** | `kick-reception` / `kick-from-hand` | Receiving opponent kick / tactical kick in open play | `retained`, `lost`, `touch` |
| **Attack** | `entry-22` | Attacking entry crossing opponent 22m line | `entered` |
| **Defense** | `tackle` / `assist-tackle` | Primary/secondary defensive stop | `completed`, `missed` · `normal`, `dominant`, `turnover-tackle` |
| **Defense** | `knock-on` / `lost-in-tackle` / `handling-error` | Ball lost forward, stripped in contact, or handling error | `lost` |
| **Defense** | `turnover-won` / `turnover-conceded` | Possession gain or loss outside normal kick/restart | `won` / `lost` |
| **Defense** | `charge-down` | Blocking opponent kick off the boot | `won`, `regathered`, `lost` |
| **Defense** | `step-out` | Carrier steps or is forced into touch | `lost` · `carried-into-touch`, `forced-out` |
| **Play** | `ruck` / `maul` | Breakdown contest / bound standing drive | `won`, `lost` · `ruck`: `under-3s`, `over-3s` |
| **Play** | `advantage-gained` | Referee plays advantage after infringement | `played-on`, `called-back` · `penalty`, `knock-on`, `scrum` |
| **Set Piece** | `lineout` / `lineout-throw` / `lineout-jumper` | Touchline restart, throw accuracy, and jumper contest | `won`, `lost`, `steal` / `accurate`, `not-straight`, `stolen` |
| **Set Piece** | `scrum` / `no8-pickup` | Set-piece scrum outcome & No. 8 base break | `won`, `lost`, `tighthead`, `collapsed`, `penalty-won`, `penalty-conceded`, `free-kick` |
| **Set Piece** | `restart` / `restart-reception` / `restart-retrieval` | Kickoff/50m restart contest, catch, and chaser retrieval | `won`, `lost` |
| **Discipline** | `penalty-conceded` / `free-kick-conceded` | Infringement awarding penalty or free kick | `kick-to-touch`, `kick-at-goal`, `tap`, `scrum`, `penalty-try`, `reversed` |
| **Discipline** | `yellow-card` / `red-card` | 10-min sin-bin or full dismissal | `dangerous-tackle`, `ruck-maul`, `repeated`, `foul-play`, `offside`, `deliberate-knock-on`, `striking` |
| **Sub / Meta** | `sub` / `possession-state` | Player swap / ball-in-play half indicator | `possession-state`: `in-play`, `dead` · `own-half`, `opp-half` |
