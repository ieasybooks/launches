"""Minimal CDP client for the owner's Mac Chrome (through the ssh tunnel on 127.0.0.1:19222)."""
import asyncio, json, itertools, sys
import websockets

WS = "ws://127.0.0.1:19222/devtools/browser/2d534582-3373-457d-825a-52ac8ff87fb9"
HOSTS = ("chatgpt.com", "claude.ai", "gemini.google.com")

class CDP:
    def __init__(self, ws):
        self.ws, self.ids, self.pending, self.events = ws, itertools.count(1), {}, asyncio.Queue()
    @classmethod
    async def connect(cls, url=WS):
        ws = await websockets.connect(url, max_size=2**28, open_timeout=900, ping_interval=None)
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
