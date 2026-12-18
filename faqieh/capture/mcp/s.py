"""Scouting helpers over the broker (127.0.0.1:18300)."""
import base64, json, sys, time, urllib.request

def send(method, params=None, session=None, timeout=60):
    body = json.dumps({"method": method, "params": params or {}, "session": session, "timeout": timeout}).encode()
    req = urllib.request.Request("http://127.0.0.1:18300/send", body, {"Content-Type": "application/json"})
    d = json.load(urllib.request.urlopen(req, timeout=timeout + 10))
    if not d["ok"]: raise RuntimeError(d["error"])
    return d["result"]

def events():
    return json.load(urllib.request.urlopen("http://127.0.0.1:18300/events"))

def attach(target):
    s = send("Target.attachToTarget", {"targetId": target, "flatten": True})["sessionId"]
    for m in ("Page.enable", "Runtime.enable", "DOM.enable"):
        send(m, session=s)
    return s

def open_window(url, w=1440, h=900, left=0, top=0):
    t = send("Target.createTarget", {"url": url, "newWindow": True})["targetId"]
    win = send("Browser.getWindowForTarget", {"targetId": t})["windowId"]
    send("Browser.setWindowBounds", {"windowId": win, "bounds": {"windowState": "normal"}})
    send("Browser.setWindowBounds", {"windowId": win, "bounds": {"left": left, "top": top, "width": w, "height": h + 87}})
    return t, win

def viewport(s, w=1440, h=900, dsf=0):
    send("Emulation.setDeviceMetricsOverride", {"width": w, "height": h, "deviceScaleFactor": dsf, "mobile": False}, session=s)

def js(s, expr, timeout=60):
    r = send("Runtime.evaluate", {"expression": expr, "returnByValue": True, "awaitPromise": True}, session=s, timeout=timeout)
    if "exceptionDetails" in r: raise RuntimeError(json.dumps(r["exceptionDetails"])[:500])
    return r["result"].get("value")

def shot(s, path, fmt="png", clip=None):
    p = {"format": fmt}
    if clip: p["clip"] = {**clip, "scale": 1}
    d = send("Page.captureScreenshot", p, session=s, timeout=60)
    open(path, "wb").write(base64.b64decode(d["data"]))
    return path

def mouse(s, kind, x, y, button="none", clicks=0):
    send("Input.dispatchMouseEvent", {"type": kind, "x": x, "y": y, "button": button, "clickCount": clicks}, session=s)

def click(s, x, y):
    mouse(s, "mouseMoved", x, y)
    time.sleep(0.05)
    mouse(s, "mousePressed", x, y, "left", 1)
    time.sleep(0.06)
    mouse(s, "mouseReleased", x, y, "left", 1)

def insert(s, text):
    send("Input.insertText", {"text": text}, session=s)

def key(s, k, code=None, vk=None, mods=0):
    base = {"key": k, "code": code or k, "windowsVirtualKeyCode": vk or 0, "modifiers": mods}
    send("Input.dispatchKeyEvent", {"type": "rawKeyDown", **base}, session=s)
    send("Input.dispatchKeyEvent", {"type": "keyUp", **base}, session=s)

FIND = r"""
((q, exact) => {
  const out = [];
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && r.bottom > 0 && r.top < innerHeight; };
  for (const el of document.querySelectorAll('button,a,[role=button],[role=menuitem],[role=tab],[role=option],[role=switch],input,textarea,[contenteditable=true],label,h1,h2,h3,[aria-label]')) {
    const t = ((el.getAttribute('aria-label') || '') + ' | ' + (el.innerText || el.value || el.placeholder || '')).replace(/\s+/g, ' ').trim();
    if (!vis(el)) continue;
    if (q && !(exact ? t.split('|').some(x => x.trim() === q) : t.toLowerCase().includes(q.toLowerCase()))) continue;
    const r = el.getBoundingClientRect();
    out.push({tag: el.tagName, t: t.slice(0, 80), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)});
  }
  return out.slice(0, 60);
})"""

def find(s, q="", exact=False):
    return js(s, f"{FIND}({json.dumps(q)}, {json.dumps(exact)})")

def click_text(s, q, exact=False, i=0):
    hits = find(s, q, exact)
    if not hits: raise RuntimeError(f"not found: {q}")
    hits = sorted(hits, key=lambda h: h["w"] * h["h"])  # the smallest element that matches, never a container
    h = hits[i]
    print("click", h)
    click(s, h["x"] + h["w"] / 2, h["y"] + h["h"] / 2)
    return h

def popup_from(owner_target, url, ctx=None):
    """Open url in a new window of the owner's tab's profile (window.open with a user gesture); returns the new target."""
    before = {x["targetId"] for x in send("Target.getTargets")["targetInfos"]}
    o = attach(owner_target)
    send("Runtime.evaluate", {"expression": f"window.open({json.dumps(url)}, '_blank', 'noopener,popup,width=1440,height=900'); 1", "userGesture": True}, session=o)
    send("Target.detachFromTarget", {"sessionId": o})
    for _ in range(20):
        time.sleep(0.5)
        new = [x for x in send("Target.getTargets")["targetInfos"] if x["targetId"] not in before and x["type"] == "page"]
        if new: break
    t = new[0]["targetId"]
    sess = attach(t)
    send("Emulation.setFocusEmulationEnabled", {"enabled": True}, session=sess)
    return t, sess

def click_el(s_, js_selector_expr):
    """Scroll an element (a JS expression returning it) into view and click its centre."""
    ok = js(s_, f"(() => {{ const e = {js_selector_expr}; if (!e) return false; window.__el = e; e.scrollIntoView({{block: 'center', behavior: 'instant'}}); return true; }})()")
    if not ok: raise RuntimeError("no element: " + js_selector_expr)
    time.sleep(0.6)
    r = js(s_, "(() => { const r = window.__el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()")
    click(s_, r[0] + r[2] / 2, r[1] + r[3] / 2)
    return r

def by_text(tag, text):
    return f"[...document.querySelectorAll({json.dumps(tag)})].find(e => e.innerText.trim() === {json.dumps(text)})"
