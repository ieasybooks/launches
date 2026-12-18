import time
import s
from act import Actor, by_text

def delete_current_chat(sess, scale=2):
    """Delete the open Claude chat (title menu → Delete → confirm) and check it is gone."""
    url = s.js(sess, "location.href")
    if "/chat/" not in url: return False
    a = Actor(sess, None); a.calibrate()
    # the header's menu, not the (hidden) sidebar row's
    a.click_el("[...document.querySelectorAll('[aria-label^=\"More options for\"]')].find(e => { const r = e.getBoundingClientRect(); return r.x > 290 && r.y < 50 && r.width > 0; })", "chat menu"); time.sleep(0.8)
    a.click_el(by_text("[role=menuitem], button, div", "Delete D", False) + " || " + by_text("[role=menuitem]", "Delete", False), "Delete"); time.sleep(0.8)
    a.click_el(by_text("button", "Delete"), "confirm"); time.sleep(2)
    return "/chat/" not in s.js(sess, "location.href")
