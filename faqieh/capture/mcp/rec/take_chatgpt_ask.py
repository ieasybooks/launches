import sys, time, json, re; sys.path[:0] = ["rec", "."]
import apps, s, rec, who
from act import Actor
name, lang = sys.argv[1], sys.argv[2]
Q = {
    "ar": "هل في الذهب الملبوس زكاة؟ أريد جوابًا مختصرًا من درس واحد، مع رابط إلى موضعه.",
    "en": "Is there zakat on gold jewellery that is worn? Give me a short answer from one lesson, with a link to the exact moment.",
}[lang]
MENTION = {"ar": "فق", "en": "Faq"}[lang]
t, sess = apps.prepare("chatgpt", dsf=2)
s.send("Target.activateTarget", {"targetId": t})
apps.go("chatgpt", "https://chatgpt.com/?temporary-chat=true", wait=5)
take = rec.Take(sess, name)
a = Actor(sess, take); a.calibrate()
time.sleep(1.5)
a.click_el("[...document.querySelectorAll('#prompt-textarea, [contenteditable=\"true\"]')].find(e => e.getBoundingClientRect().width > 0)", "composer"); time.sleep(0.5)
a.type("@" + MENTION, cps=8, label="mention"); time.sleep(0.9)
item = "[...document.querySelectorAll('button')].find(b => /Faqieh|فقيه/.test(b.innerText) && b.getBoundingClientRect().width > 300)"
a.wait_for(item, 8)
# Clicking the item leaves the typed "@Faq" as text; Enter turns it into the Faqieh chip.
a.glide(*a.el(item)[:2]); time.sleep(0.4)
a.key("Enter", "Enter", 13, label="pick Faqieh"); time.sleep(0.7)
a.type(Q, cps=16 if lang == "en" else 13, label="question"); time.sleep(0.9)
a.key("Enter", "Enter", 13, label="send")
t_send = time.time()
stop = "document.querySelector('[data-testid=\"stop-button\"], button[aria-label*=\"Stop\" i], button[aria-label=\"إيقاف\"]')"
time.sleep(3)
while time.time() - t_send < 420:
    if not s.js(sess, "!!" + stop): break
    time.sleep(0.5)
take.mark("answer-done")
time.sleep(2.0)
links = s.js(sess, "[...document.querySelectorAll('main a[href*=\"faqieh.com\"]')].map(a => [a.href, a.innerText.trim().slice(0, 80)])")
print(json.dumps(links, ensure_ascii=False))
seen, verdicts = set(), []
for h, _ in links:
    m = re.search(r"/media/(\d+)", h)
    if m and m.group(1) not in seen:
        seen.add(m.group(1)); verdicts.append(who.fresh(m.group(1)))
for v in verdicts: print("  ", v)
ok = bool(verdicts) and all(v[0] for v in verdicts)
if links:
    a.glide(*a.el(f"[...document.querySelectorAll('main a')].find(a => a.href === {json.dumps(links[0][0])})")[:2]); time.sleep(1.2)
    take.mark("hover-link", href=links[0][0])
print(take.stop())
json.dump({"ok": ok, "links": links, "verdicts": verdicts}, open(f"takes/{name}-links.json", "w"), ensure_ascii=False)
s.shot(sess, f"takes/{name}-end.png", "jpeg")
print("VERDICT", "keep" if ok else "reject", "after", round(time.time() - t_send), "s")
