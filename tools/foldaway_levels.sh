#!/bin/sh
# Makes src/foldaway/pages.json, several groups at once.   tools/foldaway_levels.sh [seconds per group] [folder to keep groups in] [group ...]
cd "$(dirname "$0")/.." && S=${1:-60} T=${2:-$(mktemp -d)} && mkdir -p "$T" && [ $# -gt 1 ] && shift; [ $# -gt 0 ] && shift; [ $# -gt 0 ] || set -- a1 a2 a3 a4 b5 b6 b7 b9 c2 c4 c6 c8 d2 d4 d6 d8
printf '%s\n' "$@" | xargs -P "${P:-3}" -I{} node tools/foldaway_levels.mjs "$S" {} "$T"
node -e 'const fs=require("fs"),o={};for(const f of fs.readdirSync(process.argv[1]).sort())Object.assign(o,JSON.parse(fs.readFileSync(process.argv[1]+"/"+f)));fs.writeFileSync("src/foldaway/pages.json",JSON.stringify(o).replaceAll("],","],\n"))' "$T"
