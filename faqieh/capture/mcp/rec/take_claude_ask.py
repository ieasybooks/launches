import sys, time, json; sys.path[:0] = ["rec", "."]
import apps, s, rec
from act import Actor, by_text
name, lang = sys.argv[1], sys.argv[2]
Q = {
    "ar": "من دروس فقيه: هل في الذهب الملبوس زكاة؟ أريد جوابًا مختصرًا من درس واحد، مع رابط إلى موضعه.",
    "en": "Using Faqieh: is there zakat on gold jewellery that is worn? Give me a short answer from one lesson, with a link to the exact moment.",
}[lang]
t, sess = apps.prepare("claude", dsf=2)
s.send("Target.activateTarget", {"targetId": t})
apps.go("claude", "https://claude.ai/new", wait=4)
take = rec.Take(sess, name)
a = Actor(sess, take); a.calibrate()
time.sleep(1.5)
a.click_el("document.querySelector('[contenteditable=\"true\"]')", "composer"); time.sleep(0.5)
a.type(Q, cps=16 if lang == "en" else 13, label="question")
time.sleep(0.9)
a.key("Enter", "Enter", 13, label="send")
t_send = time.time()
allowed = False
while time.time() - t_send < 240:
    body = s.js(sess, "document.body.innerText")
    if not allowed and "wants to use" in body:
        time.sleep(1.6)
        a.click_el(by_text("button", "Always allow", False), "Always allow")
        allowed = True
    streaming = s.js(sess, "!!document.querySelector('[aria-label*=\"Stop\" i]')")
    if time.time() - t_send > 8 and not streaming and "wants to use" not in s.js(sess, "document.body.innerText"):
        break
    time.sleep(0.4)
take.mark("answer-done")
time.sleep(2.0)
links = s.js(sess, "[...document.querySelectorAll('a[href*=\"faqieh.com\"]')].map(a => [a.href, a.innerText.trim().slice(0, 80)])")
print(json.dumps(links, ensure_ascii=False))
import re, who
verdicts = [who.fresh(re.search(r"/media/(\d+)", h).group(1)) for h, _ in links if re.search(r"/media/(\d+)", h)]
for v in verdicts: print("  ", v)
ok = bool(verdicts) and all(v[0] for v in verdicts)
json.dump({"ok": ok, "links": links, "verdicts": verdicts}, open(f"takes/{name}-links.json", "w"), ensure_ascii=False)
if links:
    a.glide(*a.el(f"document.querySelector('a[href=\"{links[0][0]}\"]')")[:2])
    time.sleep(1.2)
    take.mark("hover-link", href=links[0][0])
print(take.stop())
s.shot(sess, f"takes/{name}-end.png", "jpeg")
print("chat url:", s.js(sess, "location.href"))
print("VERDICT", "keep" if ok else "reject")
