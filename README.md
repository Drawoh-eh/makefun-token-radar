# makefun-token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/Drawoh-eh/makefun-token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/Drawoh-eh/makefun-token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Launch Radar ranks all 342 DeFi protocols that record no token in the sealed snapshot by an implied launch value derived from the snapshot's own figures: TVL scaled by a category market-cap multiple with log-space shrinkage toward the global median (128-token sample, median 0.214x), adjusted for seven-day momentum and tokenless age. The default farm-target view headlines 243 launch-research candidates and sets aside 99 exchanges, bridges and wrapped/staked assets in their own group; a Live token tab lists the 416 token-record protocols by recorded market cap. Every pre-token row carries a costed farm plan and a per-protocol model breakdown, and the dashboard adds a model sandbox with live re-ranking, compare/pin for up to four protocols, CSV export and a command palette. Snapshot as of 2026-11-14; all 40 watchlist protocols covered.

## Run it

```sh
mkdir -p out && MAKEFUN_INPUT_DIR=<snapshot-dir> MAKEFUN_OUTPUT_DIR=out node main.ts
python3 -m http.server 8080 -d out
# then open http://localhost:8080/dashboard/ in a browser
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=qaafns20&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
