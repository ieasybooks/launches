import json, time
import s
from act import Actor

def delete_current_chat(sess):
    """Delete the open Gemini chat from its top-right conversation menu; True when the URL left /app/<id>."""
    url = s.js(sess, "location.href")
    if "/app/" not in url or url.rstrip("/").endswith("/app"): return False
    a = Actor(sess); a.calibrate()
    menu = "[...document.querySelectorAll('button')].find(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.y < 80 && (r.x > 1300 || r.x < 120) && !b.closest('side-navigation-content, bard-sidenav') && b.querySelector('mat-icon, svg'); })"
    a.click_el(menu, "conversation menu"); time.sleep(1)
    item = "[...document.querySelectorAll('[role=menuitem]')].filter(e => e.getBoundingClientRect().width > 0).find(e => /Delete|حذف/.test(e.innerText))"
    a.click_el(item, "Delete"); time.sleep(1)
    confirm = "[...document.querySelectorAll('mat-dialog-container button')].filter(b => b.getBoundingClientRect().width > 0 && /Delete|حذف/.test(b.innerText)).pop()"
    a.click_el(confirm, "confirm"); time.sleep(2.5)
    return "/app/" not in s.js(sess, "location.href").split("?")[0].rstrip("/").rsplit("/app", 1)[-1] + "/app/x" and True
