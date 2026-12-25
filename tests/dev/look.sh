#!/bin/bash
# Contact sheet of representative views: tests/dev/look.sh <outprefix>
cd "$(dirname "$0")/../.."
V=("430|760|c=nyc&at=40.7408,-73.9896,0,-0.36&y=150&alt=20&az=0.9" "430|760|c=nyc&at=40.7455,-73.9867,0,-0.506&agl=16&alt=45&az=2.6&w=clear" "430|760|c=paris&at=48.8584,2.2945,650,0.8&agl=110&alt=7&az=-1.6" "430|760|c=tokyo&at=35.6595,139.7005,60,0.5&agl=150&alt=-16&w=clear&n=6" "430|760|c=sydney&at=-33.8568,151.2153,520,2.6&agl=60&alt=35&az=1.2" "430|760|c=nyc&at=40.7408,-73.9896,0,-0.36&y=170&alt=25&az=2.2&d=1&orb=2.3&up=.3&near=.1&bt=26" "430|760|c=london&at=51.5033,-0.1196,420,-0.9&agl=70&alt=18&w=rain" "430|760|c=dubai&at=25.1972,55.2744,900,0.4&agl=200&alt=-7&n=8")
[ -n "$2" ] && V=("${V[@]:$2:${3:-1}}")
timeout 60 node tests/dev/shot.mjs "$1" "${V[@]}" | cut -c1-1200
