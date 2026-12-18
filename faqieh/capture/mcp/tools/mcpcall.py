"""Call faqieh.com/mcp tools: mcpcall.py <tool> '<json args>' | mcpcall.py --list"""
import json, sys, urllib.request
URL = "https://faqieh.com/mcp"
H = {"Content-Type": "application/json", "Accept": "application/json, text/event-stream", "User-Agent": "faqieh-launch-scout"}
def post(body, sid=None):
    h = dict(H)
    if sid: h["Mcp-Session-Id"] = sid
    r = urllib.request.urlopen(urllib.request.Request(URL, json.dumps(body).encode(), h), timeout=60)
    raw = r.read().decode()
    sid = r.headers.get("Mcp-Session-Id") or sid
    if raw.startswith("event:") or "\ndata:" in raw or raw.startswith("data:"):
        raw = [l[5:] for l in raw.splitlines() if l.startswith("data:")][-1]
    return (json.loads(raw) if raw.strip() else None), sid
init, sid = post({"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "scout", "version": "1"}}})
post({"jsonrpc": "2.0", "method": "notifications/initialized"}, sid)
if sys.argv[1] == "--list":
    r, _ = post({"jsonrpc": "2.0", "id": 2, "method": "tools/list"}, sid)
    for t in r["result"]["tools"]:
        print(t["name"], "|", t.get("title"), "|", json.dumps(t.get("inputSchema", {}).get("properties", {}), ensure_ascii=False)[:300])
else:
    r, _ = post({"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": sys.argv[1], "arguments": json.loads(sys.argv[2])}}, sid)
    print(json.dumps(r, ensure_ascii=False))
