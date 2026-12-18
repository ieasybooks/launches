"""Speaker(s) of a Faqieh media id, via the public MCP endpoint; and whether they were used in earlier films."""
import json, re, subprocess, sys
from pathlib import Path
# Scholars already in the series, the main film or the generic مشايخ film (الخثلان); matched in media titles,
# since get_medium carries no speaker list.
USED_NAMES = ("البدر", "الشنقيطي", "الكملي", "الصقير", "الخميس", "خالد إسماعيل", "خالد اسماعيل", "العثمان", "لبيب", "الفحل", "النقيب", "مشهور", "الجاسر", "المصلح", "الخثلان")

def who(mid):
    out = subprocess.run([sys.executable, str(Path(__file__).parent.parent / "tools/mcpcall.py"), "get_medium", json.dumps({"id": int(mid)})], capture_output=True, text=True).stdout
    d = json.loads(json.loads(out)["result"]["content"][0]["text"])["data"]
    return d.get("title", ""), d.get("duration")

def fresh(mid):
    title, dur = who(mid)
    return not any(n in title for n in USED_NAMES), title, dur

if __name__ == "__main__":
    for m in sys.argv[1:]: print(m, fresh(m))
