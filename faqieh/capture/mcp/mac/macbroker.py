"""Runs on the owner's Mac. Holds one CDP connection to Chrome (127.0.0.1:9222) and serves it on 127.0.0.1:18301.
POST /send {"method","params","session","timeout"} -> {"ok","result"|"error"}; GET /events -> buffered events (cleared).
POST /rec/start {"session","dir","quality","maxWidth","maxHeight"} records Page.screencastFrame JPEGs to dir (acked here, on the Mac).
POST /rec/stop {"session"} -> {"frames": n}. Frames never go through /events."""
import asyncio, base64, importlib, itertools, json, os, sys, time
from pathlib import Path
import websockets
from aiohttp import web

PORT_FILE = Path.home() / "Library/Application Support/Google/Chrome/DevToolsActivePort"

class CDP:
    def __init__(self, ws):
        self.ws, self.ids, self.pending, self.events = ws, itertools.count(1), {}, asyncio.Queue()
    @classmethod
    async def connect(cls):
        port, path = PORT_FILE.read_text().split()[:2]
        ws = await websockets.connect(f"ws://127.0.0.1:{port}{path}", max_size=2**28, open_timeout=900, ping_interval=None)
        c = cls(ws); c.task = asyncio.create_task(c._read()); return c
    async def _read(self):
        async for m in self.ws:
            d = json.loads(m)
            if "id" in d and d["id"] in self.pending:
                fut = self.pending.pop(d["id"])
                if not fut.done():  # a timed-out request's late reply must not kill the reader
                    fut.set_result(d)
            else:
                await self.events.put(d)
    async def send(self, method, params=None, session=None, timeout=60):
        i = next(self.ids); fut = asyncio.get_running_loop().create_future(); self.pending[i] = fut
        msg = {"id": i, "method": method, "params": params or {}}
        if session: msg["sessionId"] = session
        await self.ws.send(json.dumps(msg))
        try:
            d = await asyncio.wait_for(fut, timeout)
        except asyncio.TimeoutError:
            self.pending.pop(i, None)
            raise RuntimeError(f"{method}: timed out after {timeout}s")
        if "error" in d: raise RuntimeError(f"{method}: {d['error']}")
        return d.get("result", {})

async def main():
    c = await CDP.connect()
    buf, recs = [], {}
    async def pump():
        while True:
            e = await c.events.get()
            sess = e.get("sessionId")
            if e.get("method") == "Page.screencastFrame" and sess in recs:
                r = recs[sess]; p = e["params"]
                asyncio.create_task(c.send("Page.screencastFrameAck", {"sessionId": p["sessionId"]}, session=sess))
                n = r["n"]; r["n"] += 1
                (r["dir"] / f"f{n:06d}.jpg").write_bytes(base64.b64decode(p["data"]))
                r["index"].write(json.dumps({"n": n, "t": p["metadata"].get("timestamp"), "recv": time.time(), **{k: p["metadata"].get(k) for k in ("deviceWidth", "deviceHeight", "offsetTop", "scrollOffsetY")}}) + "\n")
                continue
            if e.get("method") == "Page.screencastFrame":
                continue
            buf.append(e); del buf[:-2000]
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
    async def rec_start(req):
        d = await req.json(); sess = d["session"]
        out = Path(d["dir"]).expanduser(); out.mkdir(parents=True, exist_ok=True)
        recs[sess] = {"dir": out, "n": 0, "index": open(out / "index.jsonl", "a", buffering=1)}
        await c.send("Page.startScreencast", {"format": "jpeg", "quality": d.get("quality", 92), "maxWidth": d.get("maxWidth", 2880), "maxHeight": d.get("maxHeight", 1800), "everyNthFrame": 1}, session=sess)
        return web.json_response({"ok": True})
    async def rec_stop(req):
        d = await req.json(); sess = d["session"]
        try: await c.send("Page.stopScreencast", session=sess)
        except Exception: pass
        await asyncio.sleep(0.3)
        r = recs.pop(sess, None)
        if r: r["index"].close()
        return web.json_response({"ok": True, "frames": r["n"] if r else 0})
    ctx = {"c": c, "recs": recs, "buf": buf, "tasks": {}}
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    async def plugin(req):
        """Hot-reloaded handlers in plugin.py: changes need no new CDP connection (and no new Allow)."""
        d = await req.json() if req.can_read_body else {}
        try:
            import plugin as p
            p = importlib.reload(p)
            return web.json_response({"ok": True, "result": await p.handle(req.match_info["name"], d, ctx)})
        except Exception as ex:
            import traceback
            return web.json_response({"ok": False, "error": traceback.format_exc()[-2000:]})
    app = web.Application(client_max_size=2**28)
    app.add_routes([web.post("/send", send), web.get("/events", events), web.post("/rec/start", rec_start), web.post("/rec/stop", rec_stop), web.post("/plugin/{name}", plugin)])
    r = web.AppRunner(app); await r.setup()
    await web.TCPSite(r, "127.0.0.1", 18301).start()
    print("mac broker up", flush=True)
    await c.task
asyncio.run(main())
