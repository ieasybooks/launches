#!/bin/sh
# usage: loop_claude_ask_media.sh <lang> <first-n> <max> <media-id>
# Retakes until the first link is <media-id>. Takes whose first link is another الفوزان lesson are kept (fallbacks,
# chat left in place to delete later); the rest are deleted with their chats.
cd ~/faqieh-launch-src/mcp
n=$2
while [ $n -le $3 ]; do
  name=claude-ask-$1-$n
  out=$(python3 rec/take_claude_ask.py $name $1 2>&1); echo "$out" | tail -6
  v=$(python3 -c "
import json, re; d = json.load(open('takes/$name-links.json'))
m = re.search(r'/media/(\d+)', d['links'][0][0]).group(1) if d['links'] else ''
print('hit' if m == '$4' else 'fawzan' if d['verdicts'] and 'الفوزان' in d['verdicts'][0][1] else 'no')" 2>/dev/null || echo no)
  echo "== $name: $v"
  if [ "$v" = hit ]; then echo "KEPT $name"; exit 0; fi
  if [ "$v" = no ]; then
    python3 -c "
import sys; sys.path[:0] = ['rec', '.']
import apps, claude_util
t, sess = apps.session('claude'); print('deleted chat:', claude_util.delete_current_chat(sess))"
    ssh "${FAQIEH_MAC:?set FAQIEH_MAC=user@host of the Mac}" "rm -rf ~/faqieh-mcp-rec/takes/$name" </dev/null; mv -f takes/$name-end.png takes/rejected-$name-end.png 2>/dev/null
  fi
  n=$((n+1))
done
echo "NO HIT"
