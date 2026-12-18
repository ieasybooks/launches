"""Open ChatGPT's Add custom MCP server dialog on the recording tab and read the Authentication select (no saving)."""
import sys, time, json; sys.path[:0] = ["rec", "."]
import apps, s
lang = sys.argv[1]
t, sess = apps.prepare("chatgpt", dsf=2)
s.send("Emulation.setLocaleOverride", {"locale": "ar" if lang == "ar" else "en-US"}, session=sess)
s.send("Network.enable", session=sess)
s.send("Network.setUserAgentOverride", {"userAgent": s.js(sess, "navigator.userAgent"), "acceptLanguage": "ar" if lang == "ar" else "en-US,en"}, session=sess)
apps.go("chatgpt", "https://chatgpt.com/plugins", wait=6)
print("lang", s.js(sess, "document.documentElement.lang + ' ' + document.documentElement.dir + ' ' + navigator.language"))
for _ in range(60):
    if s.js(sess, "!!(location.pathname.includes('plugins') && [...document.querySelectorAll('button[aria-haspopup=\"menu\"]')].some(b => !b.closest('nav') && b.innerText.trim() && b.getBoundingClientRect().y > 15 && b.getBoundingClientRect().y < 60 && /^(Add|إضافة)$/.test(b.innerText.trim())))"): break
    time.sleep(0.25)
time.sleep(1.0)
add = "[...document.querySelectorAll('button[aria-haspopup=\"menu\"]')].find(b => !b.closest('nav') && b.innerText.trim() && b.getBoundingClientRect().y > 15 && b.getBoundingClientRect().y < 60 && /^(Add|إضافة)$/.test(b.innerText.trim()))"
x, y = s.js(sess, f"(() => {{ const r = {add}.getBoundingClientRect(); return [r.x + r.width/2, r.y + r.height/2]; }})()")
s.click(sess, x, y); time.sleep(0.8)
item = "[...document.querySelectorAll('[role=menuitem]')].filter(e => e.getBoundingClientRect().width > 0).pop()"
x, y = s.js(sess, f"(() => {{ const r = {item}.getBoundingClientRect(); return [r.x + r.width/2, r.y + r.height/2]; }})()")
s.click(sess, x, y)
for _ in range(40):
    if s.js(sess, "!!document.querySelector('[role=dialog] select')"): break
    time.sleep(0.25)
time.sleep(0.8)
info = s.js(sess, """(() => { const el = document.querySelector('[role=dialog] select'); const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
  return {opts: [...el.options].map(o => [o.value, o.text, o.disabled, o.hidden]), value: el.value, rect: [r.x, r.y, r.width, r.height],
    font: cs.fontSize + ' ' + cs.fontFamily, appearance: cs.appearance, dir: cs.direction, label: el.closest('div')?.parentElement?.innerText.slice(0, 60)}; })()""")
print(json.dumps(info, ensure_ascii=False, indent=1))
json.dump(info, open(f"v4/auth-{lang}.json", "w"), ensure_ascii=False, indent=1)
