# makefun-token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/Drawoh-eh/makefun-token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/Drawoh-eh/makefun-token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Launch Radar ranks 250 DeFi protocols that record no token by an implied launch value derived from the sealed snapshot's own figures: TVL scaled by a category market-cap multiple with log-space shrinkage toward the global median, adjusted for seven-day momentum and tokenless age. Every row carries a costed farm plan, and the dashboard offers sorting, category, chain, TVL and search filters, a per-protocol model breakdown and a methodology section. Snapshot as of 2026-11-14; all 40 watchlist protocols covered.

## Run it

```sh
mkdir -p out && MAKEFUN_INPUT_DIR=<snapshot-dir> MAKEFUN_OUTPUT_DIR=out node main.ts
python3 -m http.server 8080 -d out
# then open http://localhost:8080/dashboard/ in a browser
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=qaafns20&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
