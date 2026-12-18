#!/bin/sh
# usage: loop_claude_ask_nozakat.sh <lang> <first-n> <max>
# Like loop_claude_ask.sh, but keeps a take only when its first link is a lesson of الفوزان (the Arabic film's
# answer: no zakat on worn jewellery; owner 2026-12-09: the two films' answers must agree).
cd ~/faqieh-launch-src/mcp
n=$2
while [ $n -le $3 ]; do
  name=claude-ask-$1-$n
  out=$(python3 rec/take_claude_ask.py $name $1 2>&1); echo "$out" | tail -8
  if echo "$out" | grep -q "VERDICT keep" && python3 -c "
import json, sys; d = json.load(open('takes/$name-links.json'))
sys.exit(0 if d['verdicts'] and 'الفوزان' in d['verdicts'][0][1] else 1)"; then echo "KEPT $name"; exit 0; fi
  python3 -c "
import sys; sys.path[:0] = ['rec', '.']
import apps, claude_util
t, sess = apps.session('claude'); print('deleted chat:', claude_util.delete_current_chat(sess))"
  ssh "${FAQIEH_MAC:?set FAQIEH_MAC=user@host of the Mac}" "rm -rf ~/faqieh-mcp-rec/takes/$name" </dev/null; mv -f takes/$name-end.png takes/rejected-$name-end.png 2>/dev/null
  n=$((n+1))
done
echo "NO KEEPER"
