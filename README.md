# The World in One Day — Thursday 3 December 2026

[![make.fun](https://make.fun/badge/news-image-20261203.svg)](https://make.fun/bounty/news-image-20261203)
[![Rank](https://make.fun/badge/news-image-20261203/mannn7/makefun-news-image-20261203/rank.svg)](https://make.fun/bounty/news-image-20261203)
[![Reward](https://make.fun/badge/news-image-20261203/mannn7/makefun-news-image-20261203/reward.svg)](https://make.fun/bounty/news-image-20261203)

A newspaper front page summing up the world news of **Thursday 3 December 2026**:
44 dated stories across 11 regions — Kyiv counts 25 dead, Kim Keon Hee gets 9 years,
Riyadh tower hit, 4 hurt, Clipper flies by Earth tonight.

Every story is sourced and status-checked (OFFICIAL / CONFIRMED / REPORTED / CLAIM),
and a red DATE CHECK box names the big stories that were *not* today (Buffett 1 Dec,
Mauritania boat 1 Dec, November past 2C 2 Dec, and more).

## How it works

`main.ts` (Node 22, standard library only, no network) draws the whole front page
in code — masthead, three illustrated hero scenes, the numbered story grid, the
dotted world map with numbered pins, the UTC timeline, THE DAY IN NUMBERS, and the
DATE CHECK box — and writes a deterministic 1024×1024 PNG to `/output/entry.png`.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Competition: https://make.fun/bounty/news-image-20261203
