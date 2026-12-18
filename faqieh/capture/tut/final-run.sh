#!/bin/bash
# The 12-12 retakes after the sign-ups, run on main-pc from ~/faqieh-mcp-render (copied there as tut-final.sh).
# Each step waits while the cohere benchmark runs (owner 12-12: "wait for the benchmark"). Log: /tmp/tut-final.status
cd ~/faqieh-mcp-render
ST=/tmp/tut-final.status
gate() {
  local waited=0
  while pgrep -f "benchmarks/issue65-[0-9]*/repeat[.]py" >/dev/null || pgrep -x words-gpu-cli >/dev/null; do
    [ $waited = 0 ] && echo "$(date +%T) waiting for the benchmark ($1)" >> $ST
    waited=1
    sleep 30
  done
  echo "$(date +%T) go $1" >> $ST
}
acct() { gate "$1"; TUT_PROFILE_DIR=$HOME/faqieh-tut-profile bash tut-rec.sh "$1"; }
visitor() { gate "$1"; bash tut-rec.sh "$1"; }

gate signin
bash tut-signin.sh "ar en"
for t in study tools series people shorts prep; do acct "$t-ar $t-en"; done
T1=$(date +%s)
echo "$(date +%T) day one ends $T1" >> $ST

# the visitor retakes while the clock passes a whole UTC hour (day two's midnight, in the zone chosen below)
visitor "visit-ar visit-en more-ar more-en"
H=$(( (T1 / 3600 + 1) * 3600 ))
while [ "$(date +%s)" -lt $((H + 60)) ]; do sleep 20; done
TZ_=$(python3 - "$H" <<'PY'
import sys
h = (int(sys.argv[1]) // 3600) % 24
k = (24 - h) % 24          # the zone whose midnight is that UTC hour
k = k - 24 if k > 14 else k
print("Etc/GMT" + ("" if k == 0 else ("-%d" % k if k > 0 else "+%d" % -k)))
PY
)
echo "$(date +%T) day two in $TZ_ (midnight at UTC hour $(( (H / 3600) % 24 )))" >> $ST
gate day2
TUT_TZ=$TZ_ TUT_PROFILE_DIR=$HOME/faqieh-tut-profile bash tut-rec.sh "day2-ar day2-en"
acct "settings-ar settings-en"

gate takes
cd faqieh && . ../env.sh
uv run -q --with numpy python scripts/tut/takes.py visit-ar visit-en signup-ar signup-en signin-ar signin-en study-ar study-en \
  tools-ar tools-en series-ar series-en people-ar people-en shorts-ar shorts-en day2-ar day2-en settings-ar settings-en \
  more-ar more-en > /tmp/tut-takes.log 2>&1
echo "$(date +%T) ALLDONE takes $?" >> $ST
