#!/bin/bash
# The 12-12 retakes' last steps on main-pc (copied to ~/faqieh-mcp-render/tut-finish.sh): settings again (its scroll
# had shared the machine with the takes' processing), the accounts signed back in, the takes processed until day two
# is due, the processing paused (SIGSTOP) while day two records at 10:01 UTC in UTC+14 (midnight at 10:00 UTC, so
# day one shows as «أمس»), then resumed; day two processed last. Log: /tmp/tut-rec.status
cd ~/faqieh-mcp-render
ST=/tmp/tut-rec.status
TUT_PROFILE_DIR=$HOME/faqieh-tut-profile bash tut-rec.sh "settings-ar settings-en prep-ar prep-en"
cd faqieh && . ../env.sh
setsid uv run -q --with numpy python scripts/tut/takes.py visit-ar visit-en signup-ar signup-en signin-ar signin-en \
  study-ar study-en tools-ar tools-en series-ar series-en people-ar people-en shorts-ar shorts-en settings-ar \
  settings-en more-ar more-en > /tmp/tut-takes.log 2>&1 &
TP=$!
echo "$(date +%T) takes processing $TP" >> $ST
while [ "$(date -u +%H%M)" -lt 1001 ]; do sleep 5; done
kill -STOP -- -$TP 2>/dev/null
echo "$(date +%T) takes paused for day two" >> $ST
cd ..
TUT_TZ=Etc/GMT-14 TUT_PROFILE_DIR=$HOME/faqieh-tut-profile bash tut-rec.sh "day2-ar day2-en"
kill -CONT -- -$TP 2>/dev/null
echo "$(date +%T) takes resumed" >> $ST
wait $TP
echo "$(date +%T) TAKES DONE $?" >> $ST
cd faqieh && uv run -q --with numpy python scripts/tut/takes.py day2-ar day2-en >> /tmp/tut-takes.log 2>&1
echo "$(date +%T) FINISHED $?" >> $ST
