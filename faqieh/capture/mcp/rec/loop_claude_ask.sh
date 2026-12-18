#!/bin/sh
# usage: loop_claude_ask.sh <lang> <first-n> <max>
cd ~/faqieh-launch-src/mcp
n=$2
while [ $n -le $3 ]; do
  name=claude-ask-$1-$n
  out=$(python3 rec/take_claude_ask.py $name $1 2>&1); echo "$out" | tail -8
  if echo "$out" | grep -q "VERDICT keep"; then echo "KEPT $name"; exit 0; fi
  python3 -c "
import sys; sys.path[:0] = ['rec', '.']
import apps, claude_util
t, sess = apps.session('claude'); print('deleted chat:', claude_util.delete_current_chat(sess))"
  ssh "${FAQIEH_MAC:?set FAQIEH_MAC=user@host of the Mac}" "rm -rf ~/faqieh-mcp-rec/takes/$name"; rm -f takes/$name-end.png
  n=$((n+1))
done
echo "NO KEEPER"
