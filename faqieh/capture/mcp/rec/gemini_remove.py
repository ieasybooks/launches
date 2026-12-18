import sys, time; sys.path[:0] = ["rec", "."]
import apps, s
from act import Actor
t, sess = apps.prepare("gemini", dsf=1)
apps.go("gemini", "https://gemini.google.com/u/1/customize/connectors?hl=en", wait=6)
card = "[...document.querySelectorAll('customize-card')].find(c => /Faqieh|فقيه/.test(c.textContent))"
if not s.js(sess, "!!" + card):
    print("no Faqieh card"); sys.exit()
s.js(sess, card + ".scrollIntoView({block: 'center', behavior: 'instant'}); 1"); time.sleep(0.8)
a = Actor(sess); a.calibrate()
a.click_el(card + ".querySelector('button[aria-label=\"More options\"]')", "More options"); time.sleep(1)
a.click_el("[...document.querySelectorAll('[role=menuitem]')].filter(e => e.getBoundingClientRect().width > 0).pop()", "Delete"); time.sleep(1.2)
a.click_el("[...document.querySelectorAll('mat-dialog-container button')].filter(b => b.getBoundingClientRect().width > 0).pop()", "Remove"); time.sleep(3)
apps.go("gemini", "https://gemini.google.com/u/1/customize/connectors?hl=en", wait=6)
print("faqieh still there:", s.js(sess, "!!" + card))
