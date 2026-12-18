"""Per-app recording setup on the owner's Mac Chrome."""
import json, time
from pathlib import Path
import s

# The names and emails to scrub live outside the repository (rec/private-names.json, a JSON list of regex sources).
_PRIVATE = Path(__file__).parent / "private-names.json"
CLEAN = (f"window.__fqPrivate = {_PRIVATE.read_text().strip()};\n" if _PRIVATE.exists() else "") + (Path(__file__).parent / "clean.js").read_text()
TARGETS = Path(__file__).parent.parent / "scout/rec-targets.json"

def session(app):
    t, sess = json.load(open(TARGETS))[app]
    return t, sess

def prepare(app, dsf=2):
    """Viewport 1440x900 at dsf, focus emulation, cleaner on every document and now."""
    t, sess = session(app)
    s.send("Emulation.setFocusEmulationEnabled", {"enabled": True}, session=sess)
    s.viewport(sess, 1440, 900, dsf)
    reg = Path(__file__).parent / "registered.json"
    known = json.loads(reg.read_text()) if reg.exists() else {}
    for ident in known.get(sess, []) + [str(i) for i in range(1, 6)]:
        try: s.send("Page.removeScriptToEvaluateOnNewDocument", {"identifier": ident}, session=sess)
        except Exception: pass
    r = s.send("Page.addScriptToEvaluateOnNewDocument", {"source": f"document.addEventListener('DOMContentLoaded', () => {{ {CLEAN} }});"}, session=sess)
    known[sess] = [r["identifier"]]; reg.write_text(json.dumps(known))
    s.js(sess, CLEAN + "; 1")
    return t, sess

def go(app, url, wait=4):
    t, sess = session(app)
    s.send("Page.navigate", {"url": url}, session=sess)
    time.sleep(wait)
    s.js(sess, CLEAN + "; 1")
