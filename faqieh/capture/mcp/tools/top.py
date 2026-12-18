import json, subprocess, sys
for q in sys.argv[1:]:
    out = subprocess.run([sys.executable, "-I", "mcpcall.py", "search", json.dumps({"q": q, "types": "transcripts", "locale": "ar"})], capture_output=True, text=True).stdout
    d = json.loads(json.loads(out)["result"]["content"][0]["text"])
    print("==", q)
    for r in d["data"]["transcripts"]["results"][:6]:
        print("  ", r["medium_id"], r["formatted_timestamp"], "|", r["medium_title"][:90])
