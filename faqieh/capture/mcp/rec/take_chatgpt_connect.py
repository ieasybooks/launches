import sys, time; sys.path[:0] = ["rec", "."]
import apps, s, rec
from act import Actor, by_text
name, lang = sys.argv[1], sys.argv[2]
L = {
    "en": {"plugins": "Plugins", "add": "Add", "custom": "Add custom MCP server", "name": "Faqieh", "desc": "Search lessons and transcripts", "create": "Create as a plugin", "connect": "Connect Faqieh"},
    "ar": {"plugins": "الإضافات", "add": "إضافة", "custom": None, "name": "فقيه", "desc": "البحث في الدروس والتفريغات", "create": None, "connect": None},
}[lang]
t, sess = apps.prepare("chatgpt", dsf=2)
s.send("Target.activateTarget", {"targetId": t})
apps.go("chatgpt", "https://chatgpt.com/", wait=5)
take = rec.Take(sess, name)
a = Actor(sess, take); a.calibrate()
time.sleep(1.5)
a.click_el("[...document.querySelectorAll('nav a[href*=\"plugins\"]')].find(e => e.getBoundingClientRect().width > 0)", "Plugins")
a.wait_for("location.pathname.includes('plugins') && [...document.querySelectorAll('button[aria-haspopup=\"menu\"]')].some(b => !b.closest('nav') && b.innerText.trim() && b.getBoundingClientRect().y > 40 && b.getBoundingClientRect().y < 120)", 15); time.sleep(1.4)
# the page's Add button (right in LTR, left in RTL): a labelled menu button below the top bar, outside the sidebar
add = "[...document.querySelectorAll('button[aria-haspopup=\"menu\"]')].find(b => !b.closest('nav') && b.innerText.trim() && b.getBoundingClientRect().y > 40 && b.getBoundingClientRect().y < 120)"
a.click_el(add, "Add"); time.sleep(0.8)
# the open Add menu's last item (Add custom MCP server), in any UI language; hidden sidebar menus have no size
a.wait_for("[...document.querySelectorAll('[role=menuitem]')].filter(e => e.getBoundingClientRect().width > 0).length >= 2", 8); time.sleep(0.5)
a.click_el("[...document.querySelectorAll('[role=menuitem]')].filter(e => e.getBoundingClientRect().width > 0).pop()", "Add custom MCP server")
a.wait_for("document.querySelector('[role=dialog] input:not([type])')", 10); time.sleep(1.0)
a.click_el("document.querySelector('[role=dialog] input:not([type])')", "name"); time.sleep(0.3)
a.type(L["name"], cps=10, label="name"); time.sleep(0.5)
a.click_el("document.querySelector('[role=dialog] textarea')", "description"); time.sleep(0.3)
a.type(L["desc"], cps=18, label="description"); time.sleep(0.5)
a.click_el("document.querySelector('[role=dialog] input[type=url]')", "url"); time.sleep(0.3)
a.paste("https://faqieh.com/mcp", "server url"); time.sleep(0.9)
# Authentication: the native <select> popup is drawn by macOS, not the page, so it is changed by type-ahead.
sel = "document.querySelector('[role=dialog] select')"
a.glide(*a.el(sel)[:2]); time.sleep(0.3)
a.mark("select", what="No authentication")
s.js(sess, "(() => { const el = " + sel + "; el.focus(); const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(el, 'NONE'); el.dispatchEvent(new Event('input', {bubbles: true})); el.dispatchEvent(new Event('change', {bubbles: true})); return el.value; })()"); time.sleep(0.4)
print("auth:", s.js(sess, sel + ".value"))
time.sleep(0.8)
a.click_el("document.querySelector('[role=dialog] input[type=checkbox]')", "I understand"); time.sleep(0.9)
a.click_el("document.querySelector('[role=dialog] button[type=submit]')", "Create as a plugin")
a.wait_for("[...document.querySelectorAll('button')].some(b => /Faqieh|فقيه/.test(b.innerText) && b.getBoundingClientRect().width > 150)", 40); time.sleep(1.5)
a.click_el("[...document.querySelectorAll('button')].find(b => /Faqieh|فقيه/.test(b.innerText) && b.getBoundingClientRect().width > 150)", "Connect Faqieh")
time.sleep(4.0)
print(take.stop())
print("labels:", s.js(sess, "document.body.innerText.slice(0, 0)"))
s.shot(sess, f"takes/{name}-end.png", "jpeg")
