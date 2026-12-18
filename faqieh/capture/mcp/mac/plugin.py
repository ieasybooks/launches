"""Hot-reloaded by macbroker.py on every /plugin/<name> call."""
import asyncio, base64, json, time
from pathlib import Path

async def shot_loop(c, sess, out, quality, state, lane=0, lanes=1):
    idx = state.setdefault("idx", open(out / "index.jsonl", "a", buffering=1))
    n = 0
    while not state["stop"]:
        t0 = time.time()
        try:
            d = await c.send("Page.captureScreenshot", {"format": "jpeg", "quality": quality, "optimizeForSpeed": True}, session=sess, timeout=10)
        except Exception as ex:
            idx.write(json.dumps({"error": str(ex), "t": t0}) + "\n"); await asyncio.sleep(0.05); continue
        t1 = time.time()
        name = f"l{lane}_{n:06d}.jpg"
        (out / name).write_bytes(base64.b64decode(d["data"]))
        idx.write(json.dumps({"f": name, "t0": t0, "t1": t1}) + "\n")
        n += 1
    state["frames"] = state.get("frames", 0) + n

async def handle(name, d, ctx):
    c, tasks = ctx["c"], ctx["tasks"]
    if name == "ping":
        return "pong"
    if name == "shotrec_start":
        out = Path(d["dir"]).expanduser(); out.mkdir(parents=True, exist_ok=True)
        state = {"stop": False, "t_start": time.time()}
        lanes = d.get("lanes", 3)
        state["tasks"] = []
        for lane in range(lanes):
            state["tasks"].append(asyncio.create_task(shot_loop(c, d["session"], out, d.get("quality", 92), state, lane, lanes)))
            await asyncio.sleep(0.02)
        tasks[d["session"]] = state
        return {"dir": str(out), "t_start": state["t_start"]}
    if name == "shotrec_stop":
        state = tasks.pop(d["session"]); state["stop"] = True
        await asyncio.gather(*state["tasks"])
        state["idx"].close()
        dt = time.time() - state["t_start"]
        return {"frames": state["frames"], "seconds": round(dt, 2), "fps": round(state["frames"] / dt, 1), "t_stop": time.time()}
    if name == "shot":
        p = Path(d["path"]).expanduser(); p.parent.mkdir(parents=True, exist_ok=True)
        r = await c.send("Page.captureScreenshot", {"format": d.get("format", "png"), **({"quality": d["quality"]} if "quality" in d else {})}, session=d["session"])
        p.write_bytes(base64.b64decode(r["data"]))
        return str(p)
    if name == "now":
        return time.time()
    raise ValueError(f"unknown plugin call {name}")
