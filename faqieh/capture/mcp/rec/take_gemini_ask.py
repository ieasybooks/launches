import sys, time, json, re; sys.path[:0] = ["rec", "."]
import apps, s, rec, who
from act import Actor
name, lang = sys.argv[1], sys.argv[2]
Q = {
    "ar": " هل في الذهب الملبوس زكاة؟ أريد جوابًا مختصرًا من درس واحد، مع رابط إلى موضعه.",
    "en": " Is there zakat on gold jewellery that is worn? Give me a short answer from one lesson, with a link to the exact moment.",
}[lang]
MENTION = {"ar": "Faq", "en": "Faq"}[lang]  # Gemini keeps the server's Latin name
HL = "?hl=ar" if lang == "ar" else "?hl=en"
t, sess = apps.prepare("gemini", dsf=2)
s.send("Target.activateTarget", {"targetId": t})
apps.go("gemini", "https://gemini.google.com/u/1/app" + HL, wait=6)
# Gemini keeps an unsent draft across navigation: empty the composer before the take starts.
s.js(sess, "(() => { const e = [...document.querySelectorAll('[contenteditable=\"true\"]')].find(e => e.getBoundingClientRect().width > 0); e.focus(); document.execCommand('selectAll'); document.execCommand('delete'); return e.innerText.trim().length; })()")
time.sleep(0.8)
take = rec.Take(sess, name)
a = Actor(sess, take); a.calibrate()
time.sleep(1.5)
a.click_el("[...document.querySelectorAll('[contenteditable=\"true\"]')].find(e => e.getBoundingClientRect().width > 0)", "composer"); time.sleep(0.5)
a.type("@" + MENTION, cps=8, label="mention"); time.sleep(1.0)
a.key("Enter", "Enter", 13, label="pick Faqieh"); time.sleep(0.7)
a.type(Q, cps=16 if lang == "en" else 13, label="question"); time.sleep(0.9)
a.key("Enter", "Enter", 13, label="send")
t_send = time.time()
busy = "[...document.querySelectorAll('button')].some(b => /Stop|إيقاف/.test(b.getAttribute('aria-label') || '') && b.getBoundingClientRect().width > 0)"
time.sleep(4)
while time.time() - t_send < 300:
    if not s.js(sess, busy): break
    time.sleep(0.5)
take.mark("answer-done")
time.sleep(2.0)
links = s.js(sess, "[...document.querySelectorAll('model-response a[href*=\"faqieh.com\"], message-content a[href*=\"faqieh.com\"]')].map(a => [a.href, a.innerText.trim().slice(0, 80)])")
print(json.dumps(links, ensure_ascii=False))
seen, verdicts = set(), []
for h, _ in links:
    m = re.search(r"/media/(\d+)", h)
    if m and m.group(1) not in seen:
        seen.add(m.group(1)); verdicts.append(who.fresh(m.group(1)))
for v in verdicts: print("  ", v)
ok = bool(verdicts) and all(v[0] for v in verdicts)
if links:
    a.glide(*a.el(f"[...document.querySelectorAll('a')].find(a => a.href === {json.dumps(links[0][0])})")[:2]); time.sleep(1.2)
    take.mark("hover-link", href=links[0][0])
print(take.stop())
json.dump({"ok": ok, "links": links, "verdicts": verdicts}, open(f"takes/{name}-links.json", "w"), ensure_ascii=False)
s.shot(sess, f"takes/{name}-end.png", "jpeg")
print("chat:", s.js(sess, "location.href"))
print("VERDICT", "keep" if ok else "reject", "after", round(time.time() - t_send), "s")
