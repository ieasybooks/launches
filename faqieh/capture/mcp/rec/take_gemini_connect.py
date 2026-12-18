import sys, time; sys.path[:0] = ["rec", "."]
import apps, s, rec
from act import Actor, by_text
name, lang = sys.argv[1], sys.argv[2]
HL = "?hl=ar" if lang == "ar" else "?hl=en"
L = {"en": {"customize": "Customize", "connectors": "Connectors"}, "ar": {"customize": "تخصيص", "connectors": "التطبيقات المرتبطة"}}[lang]
t, sess = apps.prepare("gemini", dsf=2)
s.send("Target.activateTarget", {"targetId": t})
apps.go("gemini", "https://gemini.google.com/u/1/app" + HL, wait=6)
take = rec.Take(sess, name)
a = Actor(sess, take); a.calibrate()
time.sleep(1.5)
a.click_el(by_text("side-navigation-content a, side-navigation-content button, side-navigation-content [role=link]", L["customize"], False), "Customize")
a.wait_for(by_text("button, a, [role=tab]", L["connectors"]), 15); time.sleep(1.4)
a.click_el(by_text("button, a, [role=tab]", L["connectors"]), "Connectors")
custom = "[...document.querySelectorAll('button')].find(b => { const r = b.getBoundingClientRect(); const x = b.innerText; return r.width > 0 && r.width < 220 && r.y < 200 && (x.includes('Custom') || x.includes('مخصص')); })"
a.wait_for(custom, 15); time.sleep(1.2)
a.click_el(custom, "+ Custom")
a.wait_for("document.querySelector('mat-dialog-container input')", 10); time.sleep(0.9)
a.click_el("document.querySelector('mat-dialog-container input')", "url"); time.sleep(0.3)
a.paste("https://faqieh.com/mcp", "server url"); time.sleep(1.0)
next_btn = "[...document.querySelectorAll('mat-dialog-container button')].filter(b => b.getBoundingClientRect().width > 0 && !b.disabled).pop()"
a.click_el(next_btn, "Next")
a.wait_for("document.querySelector('mat-dialog-container input[type=checkbox], mat-dialog-container mat-checkbox')", 20); time.sleep(2.2)
a.click_el("document.querySelector('mat-dialog-container mat-checkbox, mat-dialog-container input[type=checkbox]')", "I understand"); time.sleep(0.9)
a.click_el(next_btn, "Connect")
a.wait_for("[...document.querySelectorAll('mat-dialog-container')].some(d => d.querySelector('input') && /Faqieh|فقيه/.test([...d.querySelectorAll('input')].map(i => i.value).join(' ')))", 40); time.sleep(2.0)
a.click_el(next_btn, "Connect (save)")
time.sleep(4.0)
print(take.stop())
s.shot(sess, f"takes/{name}-end.png", "jpeg")
