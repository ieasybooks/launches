"""Holds one CDP connection to the owner's Mac Chrome and serves it on 127.0.0.1:18300.
POST /send {"method","params","session"} -> result JSON. GET /events -> buffered events (cleared)."""
import asyncio, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from aiohttp import web
from cdp import CDP

async def main():
    c = await CDP.connect()
    buf = []
    async def pump():
        while True:
            e = await c.events.get()
            buf.append(e)
            del buf[:-2000]
    asyncio.create_task(pump())
    async def send(req):
        d = await req.json()
        try:
            r = await c.send(d["method"], d.get("params"), d.get("session"), timeout=d.get("timeout", 60))
            return web.json_response({"ok": True, "result": r})
        except Exception as ex:
            return web.json_response({"ok": False, "error": str(ex)})
    async def events(req):
        out = list(buf); buf.clear()
        return web.json_response(out)
    app = web.Application(client_max_size=2**28)
    app.add_routes([web.post("/send", send), web.get("/events", events)])
    r = web.AppRunner(app); await r.setup()
    await web.TCPSite(r, "127.0.0.1", 18300).start()
    print("broker up", flush=True)
    await c.task
asyncio.run(main())
