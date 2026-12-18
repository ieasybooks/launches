"""Recording helpers: everything runs through the Mac broker (127.0.0.1:18300 → Mac 18301)."""
import json, time, urllib.request
import s

def plugin(name, **d):
    req = urllib.request.Request(f"http://127.0.0.1:18300/plugin/{name}", json.dumps(d).encode(), {"Content-Type": "application/json"})
    r = json.load(urllib.request.urlopen(req, timeout=120))
    if not r["ok"]: raise RuntimeError(r["error"])
    return r["result"]

class Take:
    """A 2x screenshot-loop take on the Mac plus an event log (Mac clock) for the edit."""
    def __init__(self, sess, name, quality=92):
        self.sess, self.name, self.log = sess, name, []
        self.dir = f"~/faqieh-mcp-rec/takes/{name}"
        self.info = plugin("shotrec_start", session=sess, dir=self.dir, quality=quality)
        self.offset = plugin("now") - time.time()  # Mac clock minus local clock
    def mark(self, label, **extra):
        self.log.append({"label": label, "t": time.time() + self.offset, **extra})
    def stop(self):
        r = plugin("shotrec_stop", session=self.sess)
        json.dump({"info": self.info, "stop": r, "marks": self.log}, open(f"takes/{self.name}.json", "w"), indent=1)
        return r
