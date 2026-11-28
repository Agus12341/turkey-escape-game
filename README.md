# turkey-escape-game

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Agus12341/turkey-escape-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Agus12341/turkey-escape-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Pardon Run is a side-scrolling runner where you play a turkey making a run for it on Thanksgiving morning. The farmer is right behind you with a net for 1,600 metres across three stages - the Farmyard, the Kitchen Door and The Kitchen itself - and if you reach the Pardon Gate at the end, you are pardoned and free. Jump the fences and the glowing ovens, duck under the swinging carving knives, grab corn for points, and when he gets close, duck into a tall corn patch and hold still while he searches and loses your trail. He is not a pushover: he chases, he searches, and when the alert meter fills he telegraphs and lunges with the net - but a missed lunge leaves him bent over and tired, and that is your fair window to get away. Three hits and he has his dinner.

## How to play

- **Space / ArrowUp** - jump over fences and ovens
- **ArrowDown** - duck under carving knives; hold it inside tall corn to hide from the farmer
- **P** - pause, **M** - mute
- Click or press **Enter** to start, and again to restart after a run

Score comes from distance, corn pickups (+25), near misses (+50) and a pardon bonus (+500) for escaping.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. The game is plain static files under `game/` and plays fully offline; `main.ts` is the hand-in program that copies `game/` and `screenshots/` to the output directory and writes the dossier.

---

<sub>Entered on [make.fun](https://make.fun/?ref=github) in [Make the best turkey escape game](https://make.fun/bounty/turkey-run-game-01).</sub>
