import json, time
import s, apps
from act import Actor, by_text

def delete_plugin(sess, query="Faqieh"):
    """Search the plugin directory, open the plugin's editor and Delete plugin (Uninstall alone leaves the app,
    whose name then blocks a new one). Language-agnostic: works through URLs and positions."""
    apps.go("chatgpt", "https://chatgpt.com/plugins", wait=4)
    a = Actor(sess); a.calibrate()
    box = "[...document.querySelectorAll('input')].find(e => { const r = e.getBoundingClientRect(); return r.width > 100 && r.y < 140; })"
    a.wait_for(box, 20)
    a.click_el(box, "search"); time.sleep(0.4)
    s.insert(sess, query); time.sleep(3)
    href = s.js(sess, "[...document.querySelectorAll('a[href*=\"/plugins/plugin_\"]')].map(a => a.getAttribute('href'))[0] || null")
    if not href:
        return "not found"
    apps.go("chatgpt", "https://chatgpt.com" + href.split("?")[0] + "/edit", wait=4)
    a = Actor(sess); a.calibrate()
    # the editor's toolbar is not inside <main>; More actions is its rightmost button
    more = "[...document.querySelectorAll('button')].filter(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.y < 120 && r.x > 1000; }).sort((x, y) => y.getBoundingClientRect().x - x.getBoundingClientRect().x)[0]"
    a.wait_for(more, 20); time.sleep(0.5)
    item = "[...document.querySelectorAll('[role=menuitem]')].filter(e => e.getBoundingClientRect().width > 0).pop()"
    for _ in range(4):  # the first click after a load is sometimes swallowed
        a.click_el(more, "More actions"); time.sleep(1.2)
        if s.js(sess, "!!(" + item + ")"): break
    label = s.js(sess, item + ".innerText.trim()")
    a.click_el(item, "Delete plugin"); time.sleep(1.0)
    # the confirm button repeats the menu item's words ("Delete plugin" in any UI language)
    a.click_el(f"[...document.querySelectorAll('[role=dialog] button, [role=alertdialog] button')].find(b => b.innerText.trim() === {json.dumps(label)})", "confirm"); time.sleep(3)
    apps.go("chatgpt", "https://chatgpt.com" + href.split("?")[0], wait=5)
    gone = "Faqieh" not in (s.js(sess, "document.querySelector('main')?.innerText || ''") or "") and "فقيه" not in (s.js(sess, "document.querySelector('main')?.innerText || ''") or "")
    return ("deleted " if gone else "STILL THERE ") + href
