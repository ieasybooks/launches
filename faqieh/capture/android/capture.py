#!/usr/bin/env python3
"""Captures the Android app for the launch films (Python 3 standard library only).

Copied to the Mac by capture/android/run.sh and run there by remote.sh against the dedicated
emulator. It drives the Debug app with adb (intents, key events, screencap) and reads page state
through the Debug WebView's DevTools socket; nothing is added to the faqieh-android repository.

Environment:
  ANDROID_SERIAL        emulator serial (remote.sh: emulator-5584)
  FAQIEH_PACKAGE        Debug application id
  FAQIEH_DEMO_EMAIL     demo account (only used when the stored session is missing)
  FAQIEH_DEMO_PASSWORD  demo account (never logged)
  FAQIEH_SHOT_DIR       where PNGs are written
  FAQIEH_SHOTS          optional comma-separated shot names to capture

`python3 capture.py eval '<js>'` evaluates JavaScript in the visible WebView, for debugging.
"""

import base64
import hashlib
import json
import shlex
import os
import socket
import struct
import subprocess
import sys
import time
import urllib.parse
import urllib.request

PACKAGE = os.environ.get("FAQIEH_PACKAGE", "com.ieasybooks.baheth.debug")
ACTIVITY = f"{PACKAGE}/com.ieasybooks.faqieh.MainActivity"
ORIGIN = "https://faqieh.com"
SHOT_DIR = os.environ.get("FAQIEH_SHOT_DIR", os.path.expanduser("~/faqieh-launch/android/shots"))
# The film's language for the media shot (FAQIEH_LOCALE, default ar); other languages save as <shot>-<locale>.
LOCALE = os.environ.get("FAQIEH_LOCALE", "ar")
SUFFIX = "" if LOCALE == "ar" else f"-{LOCALE}"
FORWARD_PORT = 9339
QUERY = "بر الوالدين بعد موتهما"
# Bottom-navigation order in MainActivity: home, browse, study (مساحتي), search.
TAB_HOME, TAB_STUDY, TAB_SEARCH = 0, 2, 3


def log(message):
    print(f"[capture] {message}", flush=True)


# --- adb ---------------------------------------------------------------------------------------


def adb(*args, binary=False, check=True):
    result = subprocess.run(["adb", *args], stdin=subprocess.DEVNULL, capture_output=True)
    if check and result.returncode != 0:
        raise RuntimeError(f"adb {' '.join(args)} failed: {result.stderr.decode(errors='replace').strip()}")
    return result.stdout if binary else result.stdout.decode(errors="replace").strip()


def shell(*args, check=True):
    return adb("shell", *args, check=check)


def screen_hash():
    # Raw framebuffer (no PNG encoding) is enough to tell whether anything is still moving.
    return hashlib.sha1(adb("exec-out", "screencap", binary=True)).hexdigest()


def wait_until_still(min_still=1.5, timeout=20):
    """Wait until two framebuffers min_still seconds apart are identical (no animation)."""
    deadline = time.time() + timeout
    previous = screen_hash()
    while time.time() < deadline:
        time.sleep(min_still)
        current = screen_hash()
        if current == previous:
            return True
        previous = current
    log(f"warning: screen still changing after {timeout}s")
    return False


def native_node(texts):
    """Screen bounds [x1, y1, x2, y2] of the first native view whose text is one of `texts` (uiautomator), or None."""
    shell("uiautomator", "dump", "/sdcard/film-ui.xml", check=False)
    xml = shell("cat", "/sdcard/film-ui.xml", check=False)
    for text in texts:
        at = xml.find(f'text="{text}"')
        if at < 0:
            continue
        node = xml[xml.rfind("<node", 0, at):xml.find(">", at)]
        bounds = node.split('bounds="', 1)[1].split('"', 1)[0] if 'bounds="' in node else ""
        nums = [int(n) for n in bounds.replace("][", ",").strip("[]").split(",") if n.strip().lstrip("-").isdigit()]
        if len(nums) == 4:
            return nums
    return None


def native_view_visible(view_id):
    """True when the app's native view (e.g. the startup logo) is in the hierarchy and VISIBLE."""
    for line in shell("dumpsys", "activity", "top").splitlines():
        if line.rstrip().endswith(f"/{view_id}") or line.rstrip().endswith(f":id/{view_id}"):
            flags = line.split("{", 1)[1].split()[1] if "{" in line else ""
            if flags.startswith("V"):
                return True
    return False


def launch(selected_tab=TAB_HOME, url=None):
    """Cold-start the app on a tab (and optionally a deep link), so each shot starts clean."""
    shell("am", "force-stop", PACKAGE)
    args = ["am", "start", "-W", "-n", ACTIVITY, "--ei", "selectedTab", str(selected_tab)]
    if url:
        # quoted: adb runs the command through the device's shell, where an unquoted & would end it at ?t=…
        args += ["-a", "android.intent.action.VIEW", "-d", shlex.quote(url)]
    shell(*args)


# --- DevTools (minimal WebSocket client) -------------------------------------------------------


class WebSocket:
    def __init__(self, url):
        parts = urllib.parse.urlparse(url)
        self.sock = socket.create_connection((parts.hostname, parts.port), timeout=30)
        key = base64.b64encode(os.urandom(16)).decode()
        self.sock.sendall(
            (
                f"GET {parts.path} HTTP/1.1\r\nHost: {parts.hostname}:{parts.port}\r\n"
                "Upgrade: websocket\r\nConnection: Upgrade\r\n"
                f"Sec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n"
            ).encode()
        )
        self.buffer = b""
        while b"\r\n\r\n" not in self.buffer:
            chunk = self.sock.recv(4096)
            if not chunk:
                raise RuntimeError("DevTools closed the WebSocket handshake")
            self.buffer += chunk
        head, self.buffer = self.buffer.split(b"\r\n\r\n", 1)
        if b" 101 " not in head.split(b"\r\n", 1)[0]:
            raise RuntimeError(f"DevTools refused the WebSocket: {head[:80]!r}")

    def _read(self, n):
        while len(self.buffer) < n:
            chunk = self.sock.recv(65536)
            if not chunk:
                raise RuntimeError("DevTools closed the WebSocket")
            self.buffer += chunk
        data, self.buffer = self.buffer[:n], self.buffer[n:]
        return data

    def _send_frame(self, opcode, payload):
        header = bytearray([0x80 | opcode])
        n = len(payload)
        if n < 126:
            header.append(0x80 | n)
        elif n < 65536:
            header += bytes([0x80 | 126]) + struct.pack(">H", n)
        else:
            header += bytes([0x80 | 127]) + struct.pack(">Q", n)
        mask = os.urandom(4)
        header += mask
        self.sock.sendall(bytes(header) + bytes(b ^ mask[i % 4] for i, b in enumerate(payload)))

    def send(self, text):
        self._send_frame(0x1, text.encode())

    def receive(self):
        message = b""
        while True:
            b0, b1 = self._read(2)
            n = b1 & 0x7F
            if n == 126:
                n = struct.unpack(">H", self._read(2))[0]
            elif n == 127:
                n = struct.unpack(">Q", self._read(8))[0]
            payload = self._read(n)
            opcode = b0 & 0x0F
            if opcode == 0x8:
                raise RuntimeError("DevTools closed the WebSocket")
            if opcode == 0x9:
                self._send_frame(0xA, payload)
                continue
            message += payload
            if b0 & 0x80:
                return message.decode()

    def close(self):
        try:
            self._send_frame(0x8, b"")
        finally:
            self.sock.close()


class Page:
    """The WebView the user currently sees (each retained tab has its own WebView)."""

    def __init__(self, timeout=30):
        deadline = time.time() + timeout
        while True:
            try:
                self.ws = WebSocket(self._target()["webSocketDebuggerUrl"])
                break
            except Exception:
                if time.time() > deadline:
                    raise
                time.sleep(1)
        self.next_id = 0

    @staticmethod
    def _target():
        pid = shell("pidof", PACKAGE, check=False).split()
        if not pid:
            raise RuntimeError("app is not running")
        adb("forward", f"tcp:{FORWARD_PORT}", f"localabstract:webview_devtools_remote_{pid[0]}")
        with urllib.request.urlopen(f"http://127.0.0.1:{FORWARD_PORT}/json/list", timeout=5) as response:
            targets = json.load(response)
        for target in targets:
            description = json.loads(target.get("description") or "{}")
            if target.get("type") == "page" and description.get("visible") and description.get("attached"):
                return target
        raise RuntimeError("no visible WebView yet")

    def call(self, method, **params):
        self.next_id += 1
        self.ws.send(json.dumps({"id": self.next_id, "method": method, "params": params}))
        while True:
            message = json.loads(self.ws.receive())
            if message.get("id") == self.next_id:
                if "error" in message:
                    raise RuntimeError(f"{method}: {message['error'].get('message')}")
                return message["result"]

    def eval(self, expression):
        result = self.call("Runtime.evaluate", expression=expression, returnByValue=True, awaitPromise=True)
        if "exceptionDetails" in result:
            # Never echo the expression: the sign-in script contains the password.
            raise RuntimeError(f"page script failed: {result['exceptionDetails'].get('text')}")
        return result["result"].get("value")

    def wait(self, predicate, timeout=45, what=None):
        deadline = time.time() + timeout
        while time.time() < deadline:
            try:
                if self.eval(f"Boolean({predicate})"):
                    return
            except RuntimeError:
                pass
            time.sleep(0.4)
        raise RuntimeError(f"timed out waiting for {what or predicate} on {self.eval('location.href')}")

    def close(self):
        self.ws.close()


# Page is idle: loaded, no Turbo visit or busy frame, fonts ready, and every image that intersects
# the viewport decoded. Off-screen lazy images are not in the shot, so they are not awaited.
PAGE_READY = """(() => {
  if (document.readyState !== 'complete') return false;
  if (document.documentElement.hasAttribute('aria-busy')) return false;
  if (document.querySelector('turbo-frame[busy], turbo-frame[aria-busy="true"]')) return false;
  const bar = document.querySelector('.turbo-progress-bar');
  if (bar && getComputedStyle(bar).opacity !== '0' && bar.isConnected && bar.offsetWidth > 0) return false;
  if (document.fonts && document.fonts.status !== 'loaded') return false;
  for (const img of document.images) {
    const r = img.getBoundingClientRect();
    if (r.width === 0 || r.height === 0 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) continue;
    if (!img.complete || img.naturalWidth === 0) return false;
  }
  return true;
})()"""

AUTHENTICATED = "document.body.getAttribute('data-bridge--app-authenticated-value') === 'true'"


def settle(page, extra=1.0, timeout=45):
    page.wait(PAGE_READY, timeout=timeout, what="page and visible images to load")
    deadline = time.time() + 20
    while (native_view_visible("startup") or native_view_visible("hotwire_progress_container")) and time.time() < deadline:
        time.sleep(0.5)
    time.sleep(extra)
    wait_until_still()


def open_tab(tab, url=None):
    launch(tab, url)
    page = Page()
    settle(page)
    return page


def dismiss_push_invitation(page):
    clicked = page.eval(
        """(() => {
          const later = [...document.querySelectorAll('button, a')].find(el =>
            ['لاحقًا', 'لاحقاً', 'Later', 'Not now'].includes(el.textContent.trim()) && el.offsetParent !== null);
          if (!later) return false;
          later.click();
          return true;
        })()"""
    )
    if clicked:
        log("dismissed the push-notification invitation")
        time.sleep(1)
        wait_until_still()


def shot(name):
    os.makedirs(SHOT_DIR, exist_ok=True)
    path = os.path.join(SHOT_DIR, f"{name}.png")
    with open(path, "wb") as file:
        file.write(adb("exec-out", "screencap", "-p", binary=True))
    log(f"saved {path}")


def wanted(name):
    shots = os.environ.get("FAQIEH_SHOTS", "")
    return not shots or name in shots.split(",")


# --- flows -------------------------------------------------------------------------------------


def ensure_signed_in():
    page = open_tab(TAB_HOME)
    if page.eval(AUTHENTICATED):
        log("already signed in")
        page.close()
        return
    log("signing in as the demo account")
    email = os.environ["FAQIEH_DEMO_EMAIL"]
    password = os.environ["FAQIEH_DEMO_PASSWORD"]
    page.eval(f"Turbo.visit({json.dumps(ORIGIN + '/ar/users/sign_in')}); true")
    page.close()
    time.sleep(2)
    page = Page()
    page.wait(
        "location.pathname.endsWith('/users/sign_in') && document.querySelector('[data-action~=\"click->auth-steps#showEmailForm\"]')",
        what="the sign-in page",
    )
    page.eval("document.querySelector('[data-action~=\"click->auth-steps#showEmailForm\"]').click(); true")
    page.wait("document.querySelector('#user_email') && document.querySelector('#user_email').offsetParent !== null", what="the email form")
    page.eval(
        f"""(() => {{
          const form = document.querySelector('#new_user');
          form.querySelector('#user_email').value = {json.dumps(email)};
          form.querySelector('#user_password').value = {json.dumps(password)};
          const remember = form.querySelector('#user_remember_me');
          if (remember) remember.checked = true;
          form.requestSubmit();
          return true;
        }})()"""
    )
    page.close()
    deadline = time.time() + 45
    while time.time() < deadline:
        time.sleep(1)
        try:
            page = Page(timeout=5)
            done = page.eval(f"{AUTHENTICATED} && !location.pathname.includes('/users/sign_in')")
            path = page.eval("location.pathname")
            page.close()
        except RuntimeError:
            continue
        if done:
            log(f"signed in (now on {path})")
            # Chromium commits cookies to disk in batches; give it time before the next cold start.
            time.sleep(35)
            return
    raise RuntimeError("sign-in did not complete (wrong credentials or a changed sign-in form?)")


def require_signed_in(page):
    if not page.eval(AUTHENTICATED):
        raise RuntimeError("the app is not signed in")


def capture_home():
    page = open_tab(TAB_HOME)
    require_signed_in(page)
    dismiss_push_invitation(page)
    page.close()
    shot("android-home")


def capture_search():
    page = open_tab(TAB_SEARCH)
    require_signed_in(page)
    dismiss_push_invitation(page)
    page.wait("document.querySelector('#search-page input')", what="the search field")
    # Focus the field and type through DevTools (adb `input text` cannot type Arabic); the emulator's
    # hardware keyboard keeps the soft keyboard hidden. Enter is a real Android key event.
    page.eval("(() => { const f = document.querySelector('#search-page input'); f.focus(); f.select(); return true })()")
    page.call("Input.insertText", text=QUERY)
    shell("input", "keyevent", "KEYCODE_ENTER")
    page.wait(
        "document.querySelector('#search-page a[href*=\"/media/\"]') && document.querySelector('#search-page mark')",
        what="highlighted transcript results",
    )
    page.eval("document.activeElement && document.activeElement.blur(); true")
    settle(page, extra=1.5)
    page.close()
    shot("android-search")


# The devices lesson (سعيد الكملي, «سيرة الحبيب 23»: until 2026-11-14 صالح العصيمي's 52588), studying at 3:58 as on the web; its
# comment preview is rewritten as in src/parts/comments.ts (COMMENTS[0]): a film never shows a real viewer's name or words.
MEDIA_PATH = f"/{LOCALE}/media/1597"
MEDIA_AT = 238
FILM_COMMENT = {"author": "@abu_abdullah", "text": "جزاكم الله خيرًا، شرح واضح ومرتّب، نفع الله به."}


def capture_media():
    # studying, on the transcript at the moment (faqieh-web-app #555: the lesson's own screen, as on the web and the iPhone)
    page = open_tab(TAB_HOME, f"{ORIGIN}{MEDIA_PATH}?t={MEDIA_AT}&panel=transcript")
    page.wait(f"location.pathname === '{MEDIA_PATH}'", what="the media page")
    require_signed_in(page)
    settle(page, extra=3)
    page.eval(
        "(() => { const p = document.querySelector('[data-media-comments-preview]'); if (!p) return false;"
        " const a = [...p.querySelectorAll('span')].find((s) => s.children.length === 0 && s.textContent.trim().startsWith('@'));"
        f" if (a) a.textContent = {json.dumps(FILM_COMMENT['author'])};"
        f" const t = p.querySelector('.line-clamp-1'); if (t) t.textContent = {json.dumps(FILM_COMMENT['text'], ensure_ascii=False)}; return true; }})()"
    )
    page.wait("document.querySelector('[data-media-comments-preview]') !== null", what="the comment preview")
    log(f"player: {page.eval(FACADE)}")
    # the transcript where the web page shows it (pages.mjs media-devices), as the player highlights it while it plays
    page.eval(f"window.dispatchEvent(new CustomEvent('media-player:time-update', {{ detail: {{ currentTime: {MEDIA_AT} }} }})); true")
    time.sleep(2.0)
    wait_until_still()
    page.close()
    shot(f"android-media{SUFFIX}")


# On Android the player has already become YouTube's embed (its title bar, «المشاهدة على YouTube») where the web and the
# iPhone show the page's own cover: the lesson's artwork and a play button. For the film the cover is put back over
# the embed: the page's own markup for it, fetched as the app fetches the page, so it is drawn as the app draws it.
FACADE = """(async () => {
  const box = document.querySelector('#player-video');
  if (!box) return 'no #player-video';
  const shown = box.querySelector('[data-media-player-target="facade"]');
  const embed = box.querySelector('iframe');
  if (shown && shown.offsetParent !== null && !embed) return 'the cover is already shown';
  const html = await (await fetch(location.href, { credentials: 'include' })).text();
  const fresh = new DOMParser().parseFromString(html, 'text/html').querySelector('#player-video [data-media-player-target="facade"]');
  if (!fresh) return 'no cover in the page markup';
  const cover = document.importNode(fresh, true);
  cover.removeAttribute('data-action');
  cover.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:1';
  const frame = (embed && embed.parentElement) || box.querySelector('.aspect-video') || box;
  if (getComputedStyle(frame).position === 'static') frame.style.position = 'relative';
  frame.appendChild(cover);
  const img = cover.querySelector('img');
  if (img) { img.loading = 'eager'; if (!img.complete) await new Promise((r) => { img.onload = img.onerror = r; }); await img.decode().catch(() => null); }
  return `cover put back over ${embed ? 'the YouTube embed' : 'the player'} (in ${frame.tagName.toLowerCase()}.${(frame.className || '').toString().split(' ').slice(0, 3).join('.')})`;
})()"""


def capture_my_space():
    page = open_tab(TAB_STUDY)
    require_signed_in(page)
    dismiss_push_invitation(page)
    settle(page, extra=1)
    page.close()
    shot("android-myspace")


def capture_my_space_f9():
    """Feature film 9's closing Android screen: مساحتي of the same account, the lesson where the phone left it. The
    current app opens on its home whatever selectedTab says (2026-12-09: android-myspace came out as the home), so
    the tab is tapped."""
    launch(TAB_HOME)
    time.sleep(4)
    tab = None
    for _ in range(10):
        tab = native_node(["مساحتي"])
        if tab:
            break
        time.sleep(1)
    if not tab:
        raise RuntimeError("no مساحتي tab")
    shell("input", "tap", str((tab[0] + tab[2]) // 2), str((tab[1] + tab[3]) // 2))
    time.sleep(3)
    page = Page()
    require_signed_in(page)
    dismiss_push_invitation(page)
    settle(page, extra=2)
    page.close()
    shot("android-myspace-f9")


# The مشايخ film: the lesson the search lands in (عبدالرزاق البدر, «شرح الأدب المفرد» 006), playing as audio, on the lock
# screen. The page's player is switched to its audio source (the app then plays it natively, with the system's media
# controls), played with the media key, and the phone is locked and woken.
LOCK_PATH = f"/{LOCALE}/media/149745"


def capture_lock():
    page = open_tab(TAB_HOME, f"{ORIGIN}{LOCK_PATH}")
    page.wait(f"location.pathname === '{LOCK_PATH}'", what="the media page")
    require_signed_in(page)
    settle(page, extra=2)
    switched = page.eval(
        "(() => { const b = [...document.querySelectorAll('[data-action*=\"media-player#switchSource\"]')]"
        ".find((e) => /صوتيات|Audio/.test(e.textContent)); if (!b) return false; b.click(); return true; })()"
    )
    log(f"switched to audio: {switched}")
    time.sleep(3)
    # a film never shows a real viewer's name or words: the comment preview, as in capture_media
    page.eval(
        "(() => { const p = document.querySelector('[data-media-comments-preview]'); if (!p) return false;"
        " const a = [...p.querySelectorAll('span')].find((s) => s.children.length === 0 && s.textContent.trim().startsWith('@'));"
        f" if (a) a.textContent = {json.dumps(FILM_COMMENT['author'])};"
        f" const t = p.querySelector('.line-clamp-1'); if (t) t.textContent = {json.dumps(FILM_COMMENT['text'], ensure_ascii=False)}; return true; }})()"
    )
    page.close()
    shell("input", "keyevent", "KEYCODE_MEDIA_PLAY")
    time.sleep(4)
    shot(f"android-playing{SUFFIX}")  # the lesson playing as audio, in the app
    # the lock screen: a swipe lock for this shot only (the capture AVD has none), the screen off and on again
    shell("locksettings", "set-disabled", "false", check=False)
    shell("input", "keyevent", "KEYCODE_SLEEP")
    time.sleep(2.5)
    shell("input", "keyevent", "KEYCODE_WAKEUP")
    time.sleep(3)
    shot(f"android-lock{SUFFIX}")
    shell("input", "keyevent", "KEYCODE_MEDIA_PAUSE")
    shell("locksettings", "set-disabled", "true", check=False)
    shell("input", "keyevent", "KEYCODE_MENU")


COMMENT_JS = (
    "(() => { const p = document.querySelector('[data-media-comments-preview]'); if (!p) return false;"
    " const a = [...p.querySelectorAll('span')].find((s) => s.children.length === 0 && s.textContent.trim().startsWith('@'));"
    f" if (a) a.textContent = {json.dumps(FILM_COMMENT['author'])};"
    f" const t = p.querySelector('.line-clamp-1'); if (t) t.textContent = {json.dumps(FILM_COMMENT['text'], ensure_ascii=False)}; return true; }})()"
)
RECT_JS = """((sel) => { const e = typeof sel === 'string' ? document.querySelector(sel) : sel; if (!e) return null;
  const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })"""

# The مشايخ film, draft 2: سعد الخثلان's «(147) التعليق على كتاب لطائف الفوائد» (media 352762), resumed at 2:51 (where
# capture/setup_mashayikh.mjs left it). The page with its cover (the film plays the lesson's footage in the player's box,
# found from a magenta calibration shot); the page's own «صوتيات» switch, the lesson playing as audio, the lock screen;
# then قص الصوت on the sentence the film heard (3:59–4:08) and the system's share sheet the app hands the clip to.
# Every rectangle the film animates (CSS px, with the page's devicePixelRatio) is written to android-m-rects.json.
# A personal film's lesson instead: FAQIEH_M="<tag>,<media>,<resume s>,<clip from s>,<clip to s>" (e.g. "m113,274853,445,256,265"),
# its shots named android-<tag>-… (capture/android/run.sh passes it on).
M_TAG, M_MEDIA, M_RESUME, M_CLIP_FROM, M_CLIP_TO = (os.environ.get("FAQIEH_M") or "m,352762,171,239,248").split(",")
M_PATH = f"/{LOCALE}/media/{M_MEDIA}"


def hms(seconds):
    s = int(round(float(seconds)))
    return f"{s // 3600:02}:{s % 3600 // 60:02}:{s % 60:02}"


def capture_m():
    rects = {}
    # studying, on the transcript (faqieh-web-app #555), as the web page and the iPhone show the lesson
    page = open_tab(TAB_HOME, f"{ORIGIN}{M_PATH}?t={M_RESUME}&panel=transcript")
    page.wait(f"location.pathname === '{M_PATH}'", what="the media page")
    require_signed_in(page)
    dismiss_push_invitation(page)
    settle(page, extra=3)
    page.eval(COMMENT_JS)
    log(f"player: {page.eval(FACADE)}")
    # the transcript where the lesson was left (the 2:42 line), as the player highlights it while it plays
    page.eval(f"window.dispatchEvent(new CustomEvent('media-player:time-update', {{ detail: {{ currentTime: {M_RESUME} }} }})); true")
    time.sleep(2)
    wait_until_still()
    rects["dpr"] = page.eval("window.devicePixelRatio")
    rects["viewport"] = page.eval("({ w: innerWidth, h: innerHeight })")
    rects["player"] = page.eval(f"{RECT_JS}((document.querySelector('#player-video iframe') || {{}}).parentElement || document.querySelector('#player-video .aspect-video') || document.querySelector('#player-video'))")
    rects["audioTab"] = page.eval(
        f"{RECT_JS}([...document.querySelectorAll('[data-action*=\"media-player#switchSource\"]')].find((e) => /صوتيات|Audio/.test(e.textContent)))"
    )
    page.close()
    shot(f"android-{M_TAG}-media{SUFFIX}")
    # calibration: the player's box painted magenta for one shot, to place the footage exactly
    page = Page()
    page.eval(
        "(() => { const r = " + RECT_JS + "((document.querySelector('#player-video iframe') || {}).parentElement || document.querySelector('#player-video .aspect-video') || document.querySelector('#player-video'));"
        " const d = document.createElement('div'); d.id = 'film-calib'; d.style.cssText = `position:fixed;left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;background:#ff00ff;z-index:2147483647`;"
        " document.body.appendChild(d); return true; })()"
    )
    time.sleep(1.5)
    page.close()
    shot(f"android-{M_TAG}-calib{SUFFIX}")
    page = Page()
    page.eval("document.getElementById('film-calib')?.remove(); true")
    # «صوتيات»: the app plays the lesson natively, with the system's media controls
    switched = page.eval(
        "(() => { const b = [...document.querySelectorAll('[data-action*=\"media-player#switchSource\"]')]"
        ".find((e) => /صوتيات|Audio/.test(e.textContent)); if (!b) return false; b.click(); return true; })()"
    )
    log(f"switched to audio: {switched}")
    time.sleep(3)
    page.eval(COMMENT_JS)
    page.close()
    shell("input", "keyevent", "KEYCODE_MEDIA_PLAY")
    time.sleep(4)
    shot(f"android-{M_TAG}-playing{SUFFIX}")
    # the lock screen: a swipe lock for this shot only, no notifications but the player's own controls
    shell("settings", "put", "secure", "lock_screen_show_notifications", "0", check=False)
    shell("locksettings", "set-disabled", "false", check=False)
    shell("input", "keyevent", "KEYCODE_SLEEP")
    time.sleep(2.5)
    shell("input", "keyevent", "KEYCODE_WAKEUP")
    time.sleep(3)
    shot(f"android-{M_TAG}-lock{SUFFIX}")
    shell("input", "keyevent", "KEYCODE_MEDIA_PAUSE")
    shell("locksettings", "set-disabled", "true", check=False)
    shell("settings", "put", "secure", "lock_screen_show_notifications", "1", check=False)
    shell("input", "keyevent", "KEYCODE_MENU")
    time.sleep(2)
    # قص الصوت on the same page: the tab, the sentence's start and end, then «تنزيل الاختيار». The player stays pinned
    # at the top while it plays, so the tabs are scrolled to just below it.
    page = Page()
    page.eval("document.querySelector('#media-tool-tab-audio-clip').click(); true")
    time.sleep(1.5)
    page.eval(
        "(() => { const tab = document.querySelector('#media-tool-tab-audio-clip'); const player = document.querySelector('#player-video')"
        " || document.querySelector('[data-controller~=\"media-player\"]'); const pinned = Math.max(...[...document.querySelectorAll('*')]"
        ".filter((e) => { const s = getComputedStyle(e); return (s.position === 'sticky' || s.position === 'fixed') && e.getBoundingClientRect().top <= 1"
        " && e.getBoundingClientRect().height < innerHeight * 0.6; }).map((e) => e.getBoundingClientRect().bottom), 0);"
        " window.scrollBy(0, tab.getBoundingClientRect().top - pinned - 10); return pinned; })()"
    )
    time.sleep(2)
    page.eval(
        "(() => { const set = (id, v) => { const i = document.getElementById(id); i.value = v;"
        " i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); };"
        f" set('audio-clip-start', '{hms(M_CLIP_FROM)}'); set('audio-clip-end', '{hms(M_CLIP_TO)}'); document.activeElement?.blur(); return true; }})()"
    )
    time.sleep(1.5)
    page.eval(COMMENT_JS)
    wait_until_still()
    for name, sel in [("clipPanel", "#panel-audio-clip"), ("clipStart", "#audio-clip-start"), ("clipEnd", "#audio-clip-end"),
                      ("clipDownload", '[data-audio-clip-target="downloadButton"]'), ("clipTab", "#media-tool-tab-audio-clip")]:
        rects[name] = page.eval(f"{RECT_JS}({json.dumps(sel)})")
    selection = page.eval("document.querySelector('[data-audio-clip-target=selectionDuration]')?.textContent")
    log(f"clip: {selection}")
    page.close()
    shot(f"android-{M_TAG}-clip{SUFFIX}")
    page = Page()
    page.eval("document.querySelector('[data-audio-clip-target=\"downloadButton\"]').click(); true")
    page.close()
    # the clip is encoded in the page and handed to the app, which offers it («الملف جاهز»: save it, or share it)
    share = None
    deadline = time.time() + 150
    while time.time() < deadline and not share:
        share = native_node(["مشاركة", "Share"])
        if not share:
            time.sleep(2)
    if not share:
        raise RuntimeError("the app did not offer the clip")
    time.sleep(1.2)
    wait_until_still()
    shot(f"android-{M_TAG}-ready{SUFFIX}")
    rects["shareButton"] = share
    # «مشاركة»: the system's share sheet
    shell("input", "tap", str((share[0] + share[2]) // 2), str((share[1] + share[3]) // 2))
    deadline = time.time() + 30
    while time.time() < deadline:
        if "ChooserActivity" in shell("dumpsys", "activity", "activities", check=False).split("mResumedActivity", 1)[-1][:400]:
            break
        time.sleep(1)
    else:
        log("warning: no chooser seen")
    time.sleep(2.5)
    wait_until_still()
    shot(f"android-{M_TAG}-share{SUFFIX}")
    shell("input", "keyevent", "KEYCODE_BACK")
    time.sleep(1)
    shell("input", "keyevent", "KEYCODE_BACK")
    time.sleep(1)
    with open(os.path.join(SHOT_DIR, f"android-{M_TAG}-rects{SUFFIX}.json"), "w") as file:
        json.dump(rects, file, ensure_ascii=False, indent=1)
    log(f"rects: {json.dumps(rects)}")


# The lock screen alone, reading 9:41 like every other shot. Its large clock is the phone's real time (demo mode sets
# only the status bar's), and the Play image can't be rooted to set the time, so the phone's time zone is chosen so
# that a real minute :41 reads 9:41: the capture waits for the UTC minute before it, starts the lesson as audio, takes
# the lock screen during that minute, then puts the time zone back. The lesson is never left by BACK (on Android,
# leaving a lesson after «صوتيات» marks it watched: reported to the owner 2026-11-14); the app is force-stopped after,
# and capture/setup_mashayikh.mjs puts the demo account's state back (2:51, not watched).
def capture_m_lock():
    def utc():
        return shell("date", "-u", "+%H:%M:%S").strip()
    deadline = time.time() + 65 * 60
    while True:
        hh, mm, ss = (int(x) for x in utc().split(":"))
        if mm == 40 and ss >= 15:
            break
        if time.time() > deadline:
            raise RuntimeError("no :40 minute within an hour")
        time.sleep(5)
    offset = (9 - hh) % 24  # the coming :41 is in this UTC hour: made 9 o'clock
    offset = offset - 24 if offset > 14 else offset
    zone = "Etc/GMT" + ("-" if offset > 0 else "+") + str(abs(offset)) if offset else "Etc/UTC"  # Etc/GMT-1 is UTC+1
    before = shell("getprop", "persist.sys.timezone").strip()
    auto = shell("settings", "get", "global", "auto_time_zone", check=False).strip()
    log(f"UTC {hh:02}:{mm:02}:{ss:02}; time zone {before} -> {zone}")
    shell("settings", "put", "global", "auto_time_zone", "0", check=False)
    shell("cmd", "alarm", "set-timezone", zone, check=False)
    if shell("getprop", "persist.sys.timezone").strip() != zone:
        shell("service", "call", "alarm", "3", "s16", zone, check=False)
    log(f"phone now {shell('date', '+%H:%M:%S').strip()} ({shell('getprop', 'persist.sys.timezone').strip()})")
    try:
        page = open_tab(TAB_HOME, f"{ORIGIN}{M_PATH}")
        page.wait(f"location.pathname === '{M_PATH}'", what="the media page")
        require_signed_in(page)
        dismiss_push_invitation(page)
        settle(page, extra=2)
        page.eval(COMMENT_JS)
        switched = page.eval(
            "(() => { const b = [...document.querySelectorAll('[data-action*=\"media-player#switchSource\"]')]"
            ".find((e) => /صوتيات|Audio/.test(e.textContent)); if (!b) return false; b.click(); return true; })()"
        )
        log(f"switched to audio: {switched}")
        time.sleep(3)
        page.close()
        shell("input", "keyevent", "KEYCODE_MEDIA_PLAY")
        until = time.time() + 150
        while shell("date", "+%H:%M").strip() != "09:41":
            if time.time() > until:
                raise RuntimeError(f"the phone never read 09:41 (now {shell('date', '+%H:%M').strip()}): the time zone was not taken")
            time.sleep(1)
        shell("settings", "put", "secure", "lock_screen_show_notifications", "0", check=False)
        shell("locksettings", "set-disabled", "false", check=False)
        shell("input", "keyevent", "KEYCODE_SLEEP")
        time.sleep(2.5)
        shell("input", "keyevent", "KEYCODE_WAKEUP")
        time.sleep(3)
        at = shell("date", "+%H:%M").strip()
        shot(f"android-{M_TAG}-lock{SUFFIX}")
        log(f"lock screen taken at {at} (phone time)")
        if at != "09:41":
            raise RuntimeError(f"the lock screen was taken at {at}, not 09:41")
        shell("input", "keyevent", "KEYCODE_MEDIA_PAUSE")
    finally:
        shell("locksettings", "set-disabled", "true", check=False)
        shell("settings", "put", "secure", "lock_screen_show_notifications", "1", check=False)
        shell("cmd", "alarm", "set-timezone", before, check=False)
        if shell("getprop", "persist.sys.timezone").strip() != before:
            shell("service", "call", "alarm", "3", "s16", before, check=False)
        if auto in ("0", "1"):
            shell("settings", "put", "global", "auto_time_zone", auto, check=False)
        log(f"time zone back to {shell('getprop', 'persist.sys.timezone').strip()}")
        shell("input", "keyevent", "KEYCODE_MENU")


# Feature film 4's take (2026-12-06): عثمان الخميس's «كن في الدنيا كأنك غريب» (media 24823) at 8:15 on its video, then
# «صوتيات», the screen off, woken on the lock screen, its pause and play: recorded (adb screenrecord, variable frame rate)
# while the phone's own clock reads 9:41 (the time zone shifted for the take, as capture_m_lock does), every step written
# to android-f4-take-marks.txt (name, the phone's epoch, its box in screen px) for scripts/features/take2.py.
F4_PATH = f"/{LOCALE}/media/24823"


def desc_node(descs):
    """Screen bounds [x1, y1, x2, y2] of the first native view whose content-desc is one of `descs`, or None."""
    shell("uiautomator", "dump", "/sdcard/film-ui.xml", check=False)
    xml = shell("cat", "/sdcard/film-ui.xml", check=False)
    for d in descs:
        at = xml.find(f'content-desc="{d}"')
        if at < 0:
            continue
        node = xml[xml.rfind("<node", 0, at):xml.find(">", at)]
        bounds = node.split('bounds="', 1)[1].split('"', 1)[0] if 'bounds="' in node else ""
        nums = [int(n) for n in bounds.replace("][", ",").strip("[]").split(",") if n.strip().lstrip("-").isdigit()]
        if len(nums) == 4:
            return nums
    return None


def webview_bounds():
    shell("uiautomator", "dump", "/sdcard/film-ui.xml", check=False)
    xml = shell("cat", "/sdcard/film-ui.xml", check=False)
    best = None
    for part in xml.split("<node")[1:]:
        if 'class="android.webkit.WebView"' in part and 'bounds="' in part:
            b = part.split('bounds="', 1)[1].split('"', 1)[0]
            nums = [int(n) for n in b.replace("][", ",").strip("[]").split(",")]
            area = (nums[2] - nums[0]) * (nums[3] - nums[1])
            if best is None or area > best[0]:
                best = (area, nums)
    return best[1] if best else None


def capture_f4():
    os.makedirs(SHOT_DIR, exist_ok=True)
    out = os.path.join(SHOT_DIR, "android-f4-take")
    marks = []
    rects = {}

    def now():
        return float(shell("date", "+%s.%N").strip())

    def mark(name, box=None):
        line = f"{name}\t{now():.3f}"
        if box:
            line += "\t" + " ".join(f"{v:.1f}" for v in box)
        marks.append(line)
        log(f"mark {name} {box or ''}")

    def utc():
        return shell("date", "-u", "+%H:%M:%S").strip()

    deadline = time.time() + 65 * 60
    while True:
        hh, mm, ss = (int(x) for x in utc().split(":"))
        if mm == 40 and ss >= 20:
            break
        if time.time() > deadline:
            raise RuntimeError("no :40 minute within an hour")
        time.sleep(3)
    offset = (9 - hh) % 24
    offset = offset - 24 if offset > 14 else offset
    zone = "Etc/GMT" + ("-" if offset > 0 else "+") + str(abs(offset)) if offset else "Etc/UTC"
    before = shell("getprop", "persist.sys.timezone").strip()
    auto = shell("settings", "get", "global", "auto_time_zone", check=False).strip()
    log(f"UTC {hh:02}:{mm:02}:{ss:02}; time zone {before} -> {zone}")
    shell("settings", "put", "global", "auto_time_zone", "0", check=False)
    shell("cmd", "alarm", "set-timezone", zone, check=False)
    if shell("getprop", "persist.sys.timezone").strip() != zone:
        shell("service", "call", "alarm", "3", "s16", zone, check=False)
    rec = None
    try:
        page = open_tab(TAB_HOME, f"{ORIGIN}{F4_PATH}?t=495")
        page.wait(f"location.pathname === '{F4_PATH}'", what="the media page")
        require_signed_in(page)
        dismiss_push_invitation(page)
        settle(page, extra=2)
        log(f"player: {page.eval(FACADE)}")
        time.sleep(2)
        rects = {"dpr": page.eval("window.devicePixelRatio"), "viewport": page.eval("({ w: innerWidth, h: innerHeight })")}
        rects["player"] = page.eval(f"{RECT_JS}((document.querySelector('#player-video iframe') || {{}}).parentElement || document.querySelector('#player-video .aspect-video') || document.querySelector('#player-video'))")
        audio = page.eval(f"{RECT_JS}([...document.querySelectorAll('[data-action*=\"media-player#switchSource\"]')].find((e) => /صوتيات|Audio/.test(e.textContent)))")
        rects["audioTab"] = audio
        page.close()
        wv = webview_bounds()
        rects["webview"] = wv
        dpr = rects["dpr"]
        log(f"webview {wv}, dpr {dpr}, audio tab {audio}")
        wait_until_still()
        # the take starts once the phone reads 9:41
        until = time.time() + 150
        while shell("date", "+%H:%M").strip() != "09:41":
            if time.time() > until:
                raise RuntimeError("the phone never read 09:41: the time zone was not taken")
            time.sleep(0.5)
        start = now()
        rec = subprocess.Popen(["adb", "shell", "screenrecord", "--bit-rate", "20000000", "/sdcard/f4take.mp4"], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        with open(f"{out}-start.txt", "w") as f:
            f.write(f"{start:.3f}\n")
        time.sleep(2.5)
        mark("open")
        time.sleep(3.5)
        # «صوتيات», touched where the page draws it
        ax, ay = wv[0] + (audio["x"] + audio["w"] / 2) * dpr, wv[1] + (audio["y"] + audio["h"] / 2) * dpr
        mark("audio", [wv[0] + audio["x"] * dpr, wv[1] + audio["y"] * dpr, audio["w"] * dpr, audio["h"] * dpr])
        shell("input", "tap", str(round(ax)), str(round(ay)))
        time.sleep(3.5)
        shell("input", "keyevent", "KEYCODE_MEDIA_PLAY")
        mark("playing")
        time.sleep(4)
        # the screen off (the side button), then woken: the lock screen with the lesson's controls
        shell("settings", "put", "secure", "lock_screen_show_notifications", "0", check=False)
        shell("locksettings", "set-disabled", "false", check=False)
        mark("lock")
        shell("input", "keyevent", "KEYCODE_SLEEP")
        time.sleep(3.5)
        mark("wake")
        shell("input", "keyevent", "KEYCODE_WAKEUP")
        time.sleep(4)
        # the lock screen's own views, kept for the record (the media card's buttons were not found by these labels in
        # the first take): the card's play/pause button where the first take drew it, screen px
        shell("uiautomator", "dump", "/sdcard/film-ui.xml", check=False)
        adb("pull", "/sdcard/film-ui.xml", os.path.join(SHOT_DIR, "android-f4-lock-ui.xml"), check=False)
        for name, descs in [("lock-pause", ["إيقاف مؤقت", "إيقاف مؤقّت", "إيقاف", "Pause"]), ("lock-play", ["تشغيل", "Play"])]:
            b = desc_node(descs) or [102, 732, 256, 840]
            log(f"{name}: {b}")
            mark(name, [b[0], b[1], b[2] - b[0], b[3] - b[1]])
            shell("input", "tap", str((b[0] + b[2]) // 2), str((b[1] + b[3]) // 2))
            time.sleep(3.5)
        shot("android-f4-lock")
        mark("end")
        time.sleep(1.5)
    finally:
        if rec:
            shell("pkill", "-INT", "screenrecord", check=False)
            try:
                rec.wait(timeout=15)
            except Exception:
                rec.kill()
            time.sleep(2)
            adb("pull", "/sdcard/f4take.mp4", f"{out}.mp4", check=False)
            with open(f"{out}-marks.txt", "w") as f:
                f.write("\n".join(marks) + "\n")
            with open(os.path.join(SHOT_DIR, "android-f4-rects.json"), "w") as f:
                json.dump(rects, f)
        shell("input", "keyevent", "KEYCODE_MEDIA_PAUSE", check=False)
        shell("locksettings", "set-disabled", "true", check=False)
        shell("settings", "put", "secure", "lock_screen_show_notifications", "1", check=False)
        shell("cmd", "alarm", "set-timezone", before, check=False)
        if shell("getprop", "persist.sys.timezone").strip() != before:
            shell("service", "call", "alarm", "3", "s16", before, check=False)
        if auto in ("0", "1"):
            shell("settings", "put", "global", "auto_time_zone", auto, check=False)
        log(f"time zone back to {shell('getprop', 'persist.sys.timezone').strip()}")
        shell("input", "keyevent", "KEYCODE_MENU", check=False)


# --- feature films 5 and 6 ----------------------------------------------------------------------

# Visible controls of the page with their labels and rects (CSS px), for exploring a screen.
LIST_JS = """(() => [...document.querySelectorAll('button, a, [role=button], [role=tab], [role=menuitem], summary, input, output, dialog[open], [role=dialog]')]
  .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; })
  .map((e) => { const r = e.getBoundingClientRect(); return { tag: e.tagName.toLowerCase(), id: e.id || undefined,
    text: (e.innerText || e.value || '').trim().replace(/\\s+/g, ' ').slice(0, 80), label: e.getAttribute('aria-label') || undefined,
    href: e.getAttribute('href') || undefined, action: e.getAttribute('data-action') || undefined,
    x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; }))()"""

# The first visible element whose text or label contains `text` (CSS px rect), or null.
FIND_JS = """((text, sel) => { const all = [...document.querySelectorAll(sel || 'button, a, [role=button], [role=tab], [role=menuitem], summary')]
  .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight
    && (((e.innerText || '').trim().includes(text)) || ((e.getAttribute('aria-label') || '').includes(text))); });
  const e = all[0]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })"""


def look_android(name, page=None):
    """A screenshot, the native views (uiautomator) and, when a page is given, its visible controls."""
    shot(name)
    shell("uiautomator", "dump", "/sdcard/film-ui.xml", check=False)
    adb("pull", "/sdcard/film-ui.xml", os.path.join(SHOT_DIR, f"{name}-ui.xml"), check=False)
    if page:
        try:
            controls = page.eval(LIST_JS)
            with open(os.path.join(SHOT_DIR, f"{name}-controls.json"), "w") as f:
                json.dump({"href": page.eval("location.href"), "controls": controls}, f, ensure_ascii=False, indent=1)
        except Exception as error:
            log(f"{name}: no controls ({error})")


def tap_css(page, rect, wv=None, dpr=None):
    """Taps the centre of a CSS-px rect of the visible WebView."""
    wv = wv or webview_bounds()
    dpr = dpr or page.eval("window.devicePixelRatio")
    x, y = wv[0] + (rect["x"] + rect["w"] / 2) * dpr, wv[1] + (rect["y"] + rect["h"] / 2) * dpr
    shell("input", "tap", str(round(x)), str(round(y)))
    return [wv[0] + rect["x"] * dpr, wv[1] + rect["y"] * dpr, rect["w"] * dpr, rect["h"] * dpr]


def tap_text(page, text, sel=None, wait=8):
    deadline = time.time() + wait
    while True:
        rect = page.eval(f"{FIND_JS}({json.dumps(text)}, {json.dumps(sel)})")
        if rect or time.time() > deadline:
            break
        time.sleep(0.5)
    if not rect:
        log(f"not found: {text}")
        return None
    return tap_css(page, rect)


F5_PATH = f"/{LOCALE}/media/279342"


def capture_x56():
    """Exploration for feature films 5 and 6 (nothing written to the account): the clip tool and both shares on
    خالد إسماعيل's lesson (279342), then the shorts rail, the feed, a swipe (recorded) and «افتح صفحة المادة»."""
    os.makedirs(SHOT_DIR, exist_ok=True)
    page = open_tab(TAB_HOME, f"{ORIGIN}{F5_PATH}?t=1120")
    page.wait(f"location.pathname === '{F5_PATH}'", what="the media page")
    require_signed_in(page)
    dismiss_push_invitation(page)
    settle(page, extra=2)
    look_android("ax5-watch", page)
    tap_text(page, "ابدأ الدراسة")
    time.sleep(4)
    look_android("ax5-study", page)
    tap_text(page, "أدوات الدرس")
    time.sleep(2.5)
    look_android("ax5-tools", page)
    tap_text(page, "قص الصوت")
    time.sleep(3)
    look_android("ax5-clip", page)
    # play (the page's own player), then the start and the end from the playing time
    tap_text(page, "تشغيل")
    time.sleep(5)
    look_android("ax5-playing", page)
    tap_text(page, "ضبط البداية هنا")
    time.sleep(6)
    tap_text(page, "ضبط النهاية هنا")
    time.sleep(2)
    look_android("ax5-range", page)
    tap_text(page, "معاينة الاختيار")
    time.sleep(4)
    look_android("ax5-preview", page)
    time.sleep(6)
    tap_text(page, "تنزيل الاختيار")
    rec = subprocess.Popen(["adb", "shell", "screenrecord", "--time-limit", "40", "--bit-rate", "20000000", "/sdcard/ax5dl.mp4"], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.5)
    look_android("ax5-progress", page)
    share = None
    deadline = time.time() + 120
    while time.time() < deadline and not share:
        share = native_node(["مشاركة", "Share"])
        if not share:
            time.sleep(1.5)
    look_android("ax5-ready")
    if share:
        shell("input", "tap", str((share[0] + share[2]) // 2), str((share[1] + share[3]) // 2))
        time.sleep(4)
        look_android("ax5-chooser")
        shell("input", "keyevent", "KEYCODE_BACK")
        time.sleep(2)
    rec.wait(timeout=60)
    adb("pull", "/sdcard/ax5dl.mp4", os.path.join(SHOT_DIR, "ax5-download.mp4"), check=False)
    page.close()
    # the lesson's share button (the app bar's), with the playing time
    page = Page()
    look_android("ax5-before-share", page)
    button = desc_node(["مشاركة", "Share"])
    log(f"share button: {button}")
    if button:
        shell("input", "tap", str((button[0] + button[2]) // 2), str((button[1] + button[3]) // 2))
    else:
        tap_text(page, "مشاركة")
    time.sleep(3)
    look_android("ax5-share-choice")
    choice = None
    shell("uiautomator", "dump", "/sdcard/film-ui.xml", check=False)
    xml = shell("cat", "/sdcard/film-ui.xml", check=False)
    at = xml.find('text="مشاركة من ')
    if at >= 0:
        node = xml[xml.rfind("<node", 0, at):xml.find(">", at)]
        b = node.split('bounds="', 1)[1].split('"', 1)[0]
        choice = [int(n) for n in b.replace("][", ",").strip("[]").split(",")]
    log(f"from-time choice: {choice}")
    if choice:
        shell("input", "tap", str((choice[0] + choice[2]) // 2), str((choice[1] + choice[3]) // 2))
        time.sleep(4)
        look_android("ax5-link-chooser")
        shell("input", "keyevent", "KEYCODE_BACK")
        time.sleep(2)
    page.close()
    shell("input", "keyevent", "KEYCODE_MEDIA_PAUSE", check=False)


def capture_x6():
    """Exploration for feature film 6 (nothing written): the shorts rail on Home, a card, the feed, swipes (recorded),
    «افتح صفحة المادة»."""
    os.makedirs(SHOT_DIR, exist_ok=True)
    # film 6: the shorts rail on Home, a card, the feed
    page = open_tab(TAB_HOME)
    settle(page, extra=1)
    rail = page.eval("""(() => { const links = [...document.querySelectorAll('a[href*="/shorts"]')]; const first = links[0];
      if (first) first.scrollIntoView({ block: 'center' }); return links.map((a) => ({ href: a.getAttribute('href'),
      text: (a.innerText || a.getAttribute('aria-label') || '').trim().replace(/\\s+/g, ' ').slice(0, 140) })); })()""")
    with open(os.path.join(SHOT_DIR, "ax6-rail.json"), "w") as f:
        json.dump(rail, f, ensure_ascii=False, indent=1)
    time.sleep(2)
    wait_until_still()
    look_android("ax6-home", page)
    card = page.eval("""(() => { const a = [...document.querySelectorAll('a[href*="/shorts?"][href*="start="]')].find((e) => { const r = e.getBoundingClientRect();
      return r.width > 0 && r.top > 0 && r.bottom < innerHeight; }); if (!a) return null; const r = a.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height, href: a.getAttribute('href') }; })()""")
    log(f"card: {card}")
    tap_css(page, card)
    page.close()
    time.sleep(6)
    page = Page()
    look_android("ax6-feed", page)
    try:
        with open(os.path.join(SHOT_DIR, "ax6-feed.html"), "w") as f:
            f.write(page.eval("document.querySelector('main')?.outerHTML || document.body.outerHTML"))
    except Exception as error:
        log(f"feed html: {error}")
    rec = subprocess.Popen(["adb", "shell", "screenrecord", "--time-limit", "30", "--bit-rate", "20000000", "/sdcard/ax6swipe.mp4"], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(3)
    for i in range(3):
        shell("input", "swipe", "540", "1700", "540", "700", "220")
        time.sleep(6)
        look_android(f"ax6-swipe{i + 1}", page)
    rec.wait(timeout=60)
    adb("pull", "/sdcard/ax6swipe.mp4", os.path.join(SHOT_DIR, "ax6-swipe.mp4"), check=False)
    tap_text(page, "افتح صفحة المادة")
    time.sleep(6)
    page.close()
    page = Page()
    look_android("ax6-lesson", page)
    page.close()


# The playing time, as the page's player reports it (media-player:time-update), kept in window.__filmTime.
CLOCK_JS = """(() => { if (!window.__filmClock) { window.__filmClock = true; window.__filmTime = -1;
  const keep = (e) => { const t = e.detail && e.detail.currentTime; if (typeof t === 'number') window.__filmTime = t; };
  window.addEventListener('media-player:time-update', keep, true); document.addEventListener('media-player:time-update', keep, true); }
  return window.__filmTime; })()"""

F5_FROM, F5_START, F5_END = 1117.0, 1127.15, 1138.55


def capture_f5():
    """Feature film 5's take (a recorded Android take): خالد إسماعيل's «شرح رياض الصالحين ٢٧١» (279342), studying, on
    its video from 18:37; «أدوات الدرس» → «قص الصوت»; «ضبط البداية هنا» as he begins «إن كنت تحفر بئرًا…» (18:47) and
    «ضبط النهاية هنا» as he ends «…من العلم النافع» (18:58); «معاينة الاختيار»; «تنزيل الاختيار» → «الملف جاهز» →
    «مشاركة» → the share sheet; then the lesson's share button → «مشاركة من 18:47» → the share sheet. Nothing is
    written to the account."""
    os.makedirs(SHOT_DIR, exist_ok=True)
    out = os.path.join(SHOT_DIR, "android-f5-take")
    marks, rects = [], {}

    def now():
        return float(shell("date", "+%s.%N").strip())

    def mark(name, box=None):
        line = f"{name}\t{now():.3f}"
        if box:
            line += "\t" + " ".join(f"{v:.1f}" for v in box)
        marks.append(line)
        log(f"mark {name} {box or ''}")

    def find(page, text, sel=None, wait=10):
        deadline = time.time() + wait
        while time.time() < deadline:
            r = page.eval(f"{FIND_JS}({json.dumps(text)}, {json.dumps(sel)})")
            if r:
                return r
            time.sleep(0.3)
        raise RuntimeError(f"not found: {text}")

    def step(page, name, text, hold, sel=None):
        r = find(page, text, sel)
        box = [wv[0] + r["x"] * dpr, wv[1] + r["y"] * dpr, r["w"] * dpr, r["h"] * dpr]
        mark(name, box)
        shell("input", "tap", str(round(box[0] + box[2] / 2)), str(round(box[1] + box[3] / 2)))
        time.sleep(hold)
        return box

    def clock(page):
        return page.eval(CLOCK_JS)

    def wait_clock(page, at, timeout=40):
        deadline = time.time() + timeout
        while time.time() < deadline:
            t = clock(page)
            if t is not None and t >= at:
                return t
            time.sleep(0.05)
        raise RuntimeError(f"the player never reached {at} (at {clock(page)})")

    def tap_native(name, texts, hold, timeout=90):
        deadline = time.time() + timeout
        while time.time() < deadline:
            b = native_node(texts)
            if b:
                mark(name, [b[0], b[1], b[2] - b[0], b[3] - b[1]])
                shell("input", "tap", str((b[0] + b[2]) // 2), str((b[1] + b[3]) // 2))
                time.sleep(hold)
                return b
            time.sleep(0.5)
        raise RuntimeError(f"no native {texts}")

    def chooser(name, hold):
        deadline = time.time() + 30
        while time.time() < deadline:
            if "ChooserActivity" in shell("dumpsys", "activity", "activities", check=False).split("mResumedActivity", 1)[-1][:400]:
                break
            time.sleep(0.3)
        mark(name)
        time.sleep(hold)
        shell("uiautomator", "dump", "/sdcard/film-ui.xml", check=False)
        adb("pull", "/sdcard/film-ui.xml", os.path.join(SHOT_DIR, f"android-f5-{name}-ui.xml"), check=False)
        shot(f"android-f5-{name}")
        mark(f"{name}-back")
        shell("input", "keyevent", "KEYCODE_BACK")
        time.sleep(2.5)

    rec = None
    try:
        page = open_tab(TAB_HOME, f"{ORIGIN}{F5_PATH}?t={F5_FROM}&panel=transcript")
        page.wait(f"location.pathname === '{F5_PATH}'", what="the media page")
        require_signed_in(page)
        dismiss_push_invitation(page)
        settle(page, extra=2)
        clock(page)
        rects = {"dpr": page.eval("window.devicePixelRatio"), "viewport": page.eval("({ w: innerWidth, h: innerHeight })")}
        rects["player"] = page.eval(f"{RECT_JS}((document.querySelector('#player-video iframe') || {{}}).parentElement || document.querySelector('#player-video .aspect-video') || document.querySelector('#player-video'))")
        wv = webview_bounds()
        dpr = rects["dpr"]
        rects["webview"] = wv
        log(f"webview {wv}, dpr {dpr}, player {rects['player']}")
        start = now()
        rec = subprocess.Popen(["adb", "shell", "screenrecord", "--bit-rate", "20000000", "/sdcard/f5take.mp4"], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        with open(f"{out}-start.txt", "w") as f:
            f.write(f"{start:.3f}\n")
        time.sleep(2.5)
        mark("open")
        # the lesson played: YouTube's own button, in the middle of the player
        pl = rects["player"]
        for attempt in range(3):
            mark("play", [wv[0] + pl["x"] * dpr, wv[1] + pl["y"] * dpr, pl["w"] * dpr, pl["h"] * dpr])
            shell("input", "tap", str(round(wv[0] + (pl["x"] + pl["w"] / 2) * dpr)), str(round(wv[1] + (pl["y"] + pl["h"] / 2) * dpr)))
            try:
                log(f"playing at {wait_clock(page, F5_FROM + 0.5, timeout=12):.2f}")
                break
            except RuntimeError as error:
                log(f"play attempt {attempt + 1}: {error}")
        wait_clock(page, F5_FROM + 3.0)
        step(page, "tools", "أدوات الدرس", 1.6)
        step(page, "clip-tool", "قص الصوت", 1.0)
        rects["clipStart"] = page.eval(f"{RECT_JS}('#audio-clip-start')")
        rects["clipEnd"] = page.eval(f"{RECT_JS}('#audio-clip-end')")
        t = wait_clock(page, F5_START, timeout=30)
        step(page, "set-start", "ضبط البداية هنا", 0.2)
        log(f"start tapped at {t:.2f}")
        t = wait_clock(page, F5_END, timeout=30)
        step(page, "set-end", "ضبط النهاية هنا", 1.5)
        chosen = page.eval("[document.getElementById('audio-clip-start').value, document.getElementById('audio-clip-end').value]")
        log(f"end tapped at {t:.2f}; range {chosen}")
        shot("android-f5-range")
        step(page, "preview", "معاينة الاختيار", 13.5)
        shot("android-f5-previewed")
        log(f"after the preview: {clock(page):.2f}")
        step(page, "download", "تنزيل الاختيار", 0.5)
        # «الملف جاهز»: save it, or share it
        deadline = time.time() + 90
        while time.time() < deadline and not native_node(["الملف جاهز"]):
            time.sleep(0.3)
        mark("ready")
        time.sleep(2.0)
        shot("android-f5-ready")
        tap_native("share-file", ["مشاركة"], 0.5)
        chooser("file-chooser", 4.0)
        page.close()
        page = Page()
        clock(page)
        time.sleep(1.0)
        # the lesson's share button (the app bar's): the lesson, or from the playing time
        b = desc_node(["مشاركة", "Share"])
        mark("share", [b[0], b[1], b[2] - b[0], b[3] - b[1]])
        shell("input", "tap", str((b[0] + b[2]) // 2), str((b[1] + b[3]) // 2))
        time.sleep(2.5)
        shot("android-f5-share-choice")
        shell("uiautomator", "dump", "/sdcard/film-ui.xml", check=False)
        xml = shell("cat", "/sdcard/film-ui.xml", check=False)
        at = xml.find('text="مشاركة من ')
        node = xml[xml.rfind("<node", 0, at):xml.find(">", at)]
        label = node.split('text="', 1)[1].split('"', 1)[0]
        nb = [int(n) for n in node.split('bounds="', 1)[1].split('"', 1)[0].replace("][", ",").strip("[]").split(",")]
        log(f"choice: {label} {nb}")
        rects["shareChoice"] = label
        mark("share-time", [nb[0], nb[1], nb[2] - nb[0], nb[3] - nb[1]])
        shell("input", "tap", str((nb[0] + nb[2]) // 2), str((nb[1] + nb[3]) // 2))
        chooser("link-chooser", 4.5)
        mark("end")
        time.sleep(1.5)
        page.close()
    finally:
        if rec:
            shell("pkill", "-INT", "screenrecord", check=False)
            try:
                rec.wait(timeout=15)
            except Exception:
                rec.kill()
            time.sleep(2)
            adb("pull", "/sdcard/f5take.mp4", f"{out}.mp4", check=False)
            with open(f"{out}-marks.txt", "w") as f:
                f.write("\n".join(marks) + "\n")
            with open(os.path.join(SHOT_DIR, "android-f5-rects.json"), "w") as f:
                json.dump(rects, f, ensure_ascii=False)
        shell("input", "keyevent", "KEYCODE_MEDIA_PAUSE", check=False)


PLAYING_JS = """(() => { const b = document.querySelector('[data-media-player-target="playerBlock"]'); return !!(b && b.hasAttribute('data-media-playing')); })()"""


def wait_js(page, expr, want=True, timeout=15):
    deadline = time.time() + timeout
    while time.time() < deadline:
        if bool(page.eval(expr)) == want:
            return True
        time.sleep(0.1)
    return False


def capture_f4b():
    """Feature film 4's opening, re-recorded (owner 2026-12-07: the «صوتيات» switch shows only while the lesson is
    paused): عثمان الخميس's lesson (24823) from 8:15 on its video, played (YouTube's button); a tap on the video for its
    controls, its pause; the switch back over the player; «صوتيات»; the app's audio card, played. The film keeps the old
    take (capture_f4) from the screen going off. The lesson is never left by BACK (leaving after «صوتيات» marks it
    watched on Android): the app is force-stopped after, and the account's state is checked."""
    os.makedirs(SHOT_DIR, exist_ok=True)
    take = Take("f4b-take")
    rects = {}
    shell("svc", "power", "stayon", "true", check=False)
    try:
        page = open_tab(TAB_HOME, f"{ORIGIN}{F4_PATH}?t=495")
        page.wait(f"location.pathname === '{F4_PATH}'", what="the media page")
        require_signed_in(page)
        dismiss_push_invitation(page)
        settle(page, extra=2)
        page.eval(CLOCK_JS)
        wv, dpr = webview_bounds(), page.eval("window.devicePixelRatio")
        rects = {"dpr": dpr, "webview": wv}
        pl = page.eval(f"{RECT_JS}((document.querySelector('#player-video iframe') || {{}}).parentElement || document.querySelector('#player-video .aspect-video') || document.querySelector('#player-video'))")
        rects["player"] = pl
        pbox = css_box(page, pl, wv, dpr)
        cx, cy = round(pbox[0] + pbox[2] / 2), round(pbox[1] + pbox[3] / 2)
        log(f"webview {wv}, dpr {dpr}, player {pl}")
        wait_until_still()
        take.start()
        time.sleep(2.0)
        take.mark("open")
        time.sleep(2.0)
        for attempt in range(3):
            take.mark("play", pbox)
            shell("input", "tap", str(cx), str(cy))
            if wait_js(page, PLAYING_JS, True, 10):
                break
            log(f"play attempt {attempt + 1}: not playing")
        log(f"playing at {page.eval(CLOCK_JS)}")
        time.sleep(5.0)
        # paused: a first tap shows YouTube's controls; the second, on its pause in the middle, pauses
        take.mark("controls", pbox)
        shell("input", "tap", str(cx), str(cy))
        time.sleep(0.9)
        if page.eval(PLAYING_JS):
            take.mark("pause", [cx - 60, cy - 60, 120, 120])
            shell("input", "tap", str(cx), str(cy))
        if not wait_js(page, PLAYING_JS, False, 8):
            raise RuntimeError("the video did not pause")
        log(f"paused at {page.eval(CLOCK_JS)}")
        time.sleep(2.5)
        audio = page.eval(f"{RECT_JS}([...document.querySelectorAll('[data-action*=\"media-player#switchSource\"]')].find((e) => /صوتيات|Audio/.test(e.textContent)))")
        rects["audioTab"] = audio
        abox = css_box(page, audio, wv, dpr)
        take.mark("audio", abox)
        shell("input", "tap", str(round(abox[0] + abox[2] / 2)), str(round(abox[1] + abox[3] / 2)))
        time.sleep(3.5)
        if not page.eval(PLAYING_JS):
            shell("input", "keyevent", "KEYCODE_MEDIA_PLAY")
        take.mark("playing")
        time.sleep(5.0)
        log(f"audio at {page.eval(CLOCK_JS)}")
        take.mark("end")
        time.sleep(1.0)
        page.close()
    finally:
        take.save()
        with open(os.path.join(SHOT_DIR, "android-f4b-rects.json"), "w") as f:
            json.dump(rects, f)
        shell("input", "keyevent", "KEYCODE_MEDIA_PAUSE", check=False)
        shell("svc", "power", "stayon", "false", check=False)


def capture_f5b():
    """Feature film 5's take, re-recorded (owner 2026-12-07: write the clip's start and end rather than the «ضبط … هنا»
    buttons): خالد إسماعيل's lesson (279342) studying, on its video from 18:37; «أدوات الدرس» → «قص الصوت»; the start field
    tapped and 00:18:47 typed a digit at a time, then the end's 00:18:59; the keyboard put away; «معاينة الاختيار»;
    «تنزيل الاختيار» → «الملف جاهز» → «مشاركة» → the share sheet; the lesson's share button → «مشاركة من …» → the share
    sheet. Nothing is written to the account (the lesson's position aside)."""
    os.makedirs(SHOT_DIR, exist_ok=True)
    take = Take("f5b-take")
    rects = {}

    def find(page, text, sel=None, wait=10):
        deadline = time.time() + wait
        while time.time() < deadline:
            r = page.eval(f"{FIND_JS}({json.dumps(text)}, {json.dumps(sel)})")
            if r:
                return r
            time.sleep(0.3)
        raise RuntimeError(f"not found: {text}")

    def step(page, name, text, hold, sel=None):
        box = css_box(page, find(page, text, sel), wv, dpr)
        take.mark(name, box)
        shell("input", "tap", str(round(box[0] + box[2] / 2)), str(round(box[1] + box[3] / 2)))
        time.sleep(hold)
        return box

    def clock_at(page, at, timeout=40):
        deadline = time.time() + timeout
        while time.time() < deadline:
            t = page.eval(CLOCK_JS)
            if t is not None and t >= at:
                return t
            time.sleep(0.05)
        raise RuntimeError(f"the player never reached {at}")

    def tap_native(name, texts, hold, timeout=90):
        deadline = time.time() + timeout
        while time.time() < deadline:
            b = native_node(texts)
            if b:
                take.mark(name, [b[0], b[1], b[2] - b[0], b[3] - b[1]])
                shell("input", "tap", str((b[0] + b[2]) // 2), str((b[1] + b[3]) // 2))
                time.sleep(hold)
                return b
            time.sleep(0.5)
        raise RuntimeError(f"no native {texts}")

    def chooser(name, hold):
        deadline = time.time() + 30
        while time.time() < deadline:
            if "ChooserActivity" in shell("dumpsys", "activity", "activities", check=False).split("mResumedActivity", 1)[-1][:400]:
                break
            time.sleep(0.3)
        take.mark(name)
        time.sleep(hold)
        shot(f"android-f5b-{name}")
        take.mark(f"{name}-back")
        shell("input", "keyevent", "KEYCODE_BACK")
        time.sleep(2.5)

    def type_time(page, name, sel, digits):
        """The field tapped at its hours (the left of «00:00:00»: the app selects that pair), then each digit typed
        (two digits fill a pair and move on to the next)."""
        r = page.eval(f"{RECT_JS}('{sel}')")
        box = css_box(page, r, wv, dpr)
        x = round(box[0] + 16 * dpr)
        take.mark(f"tap-{name}", [x - 2, box[1], 4, box[3]])
        shell("input", "tap", str(x), str(round(box[1] + box[3] / 2)))
        time.sleep(1.6)
        for i, d in enumerate(digits):
            take.mark(f"type-{name}-k{i}", box)
            shell("input", "text", d)
            time.sleep(0.45)
        take.mark(f"type-{name}-done", box)
        log(f"{name}: {page.eval(f'document.querySelector({json.dumps(sel)}).value')}")
        time.sleep(1.0)

    shell("svc", "power", "stayon", "true", check=False)
    try:
        page = open_tab(TAB_HOME, f"{ORIGIN}{F5_PATH}?t={F5_FROM}&panel=transcript")
        page.wait(f"location.pathname === '{F5_PATH}'", what="the media page")
        require_signed_in(page)
        dismiss_push_invitation(page)
        settle(page, extra=2)
        page.eval(CLOCK_JS)
        wv, dpr = webview_bounds(), page.eval("window.devicePixelRatio")
        rects = {"dpr": dpr, "webview": wv}
        pl = page.eval(f"{RECT_JS}((document.querySelector('#player-video iframe') || {{}}).parentElement || document.querySelector('#player-video .aspect-video') || document.querySelector('#player-video'))")
        rects["player"] = pl
        pbox = css_box(page, pl, wv, dpr)
        wait_until_still()
        take.start()
        time.sleep(2.5)
        take.mark("open")
        for attempt in range(3):
            take.mark("play", pbox)
            shell("input", "tap", str(round(pbox[0] + pbox[2] / 2)), str(round(pbox[1] + pbox[3] / 2)))
            try:
                log(f"playing at {clock_at(page, F5_FROM + 0.5, timeout=12):.2f}")
                break
            except RuntimeError as error:
                log(f"play attempt {attempt + 1}: {error}")
        clock_at(page, F5_FROM + 3.0)
        step(page, "tools", "أدوات الدرس", 2.0)
        step(page, "clip-tool", "قص الصوت", 1.8)
        rects["clipStart"] = page.eval(f"{RECT_JS}('#audio-clip-start')")
        rects["clipEnd"] = page.eval(f"{RECT_JS}('#audio-clip-end')")
        type_time(page, "start", "#audio-clip-start", "001847")
        type_time(page, "end", "#audio-clip-end", "001859")
        shot("android-f5b-typed")
        shell("uiautomator", "dump", "/sdcard/film-ui.xml", check=False)
        adb("pull", "/sdcard/film-ui.xml", os.path.join(SHOT_DIR, "android-f5b-kb-ui.xml"), check=False)
        hide = desc_node(["إخفاء لوحة المفاتيح", "Hide keyboard", "إخفاء"]) or native_node(["إخفاء لوحة المفاتيح", "Hide keyboard"])
        if hide:
            take.mark("kb-hide", [hide[0], hide[1], hide[2] - hide[0], hide[3] - hide[1]])
            shell("input", "tap", str((hide[0] + hide[2]) // 2), str((hide[1] + hide[3]) // 2))
        else:
            take.mark("kb-back")
            shell("input", "keyevent", "KEYCODE_BACK")
        time.sleep(2.0)
        chosen = page.eval("[document.getElementById('audio-clip-start').value, document.getElementById('audio-clip-end').value]")
        log(f"range {chosen}")
        rects["range"] = chosen
        shot("android-f5b-range")
        step(page, "preview", "معاينة الاختيار", 13.5)
        log(f"after the preview: {page.eval(CLOCK_JS)}")
        step(page, "download", "تنزيل الاختيار", 0.5)
        deadline = time.time() + 90
        while time.time() < deadline and not native_node(["الملف جاهز"]):
            time.sleep(0.3)
        take.mark("ready")
        time.sleep(2.0)
        tap_native("share-file", ["مشاركة"], 0.5)
        chooser("file-chooser", 4.0)
        page.close()
        page = Page()
        page.eval(CLOCK_JS)
        time.sleep(1.0)
        b = desc_node(["مشاركة", "Share"])
        take.mark("share", [b[0], b[1], b[2] - b[0], b[3] - b[1]])
        shell("input", "tap", str((b[0] + b[2]) // 2), str((b[1] + b[3]) // 2))
        time.sleep(2.5)
        shell("uiautomator", "dump", "/sdcard/film-ui.xml", check=False)
        xml = shell("cat", "/sdcard/film-ui.xml", check=False)
        at = xml.find('text="مشاركة من ')
        node = xml[xml.rfind("<node", 0, at):xml.find(">", at)]
        label = node.split('text="', 1)[1].split('"', 1)[0]
        nb = [int(n) for n in node.split('bounds="', 1)[1].split('"', 1)[0].replace("][", ",").strip("[]").split(",")]
        log(f"choice: {label} {nb}")
        rects["shareChoice"] = label
        take.mark("share-time", [nb[0], nb[1], nb[2] - nb[0], nb[3] - nb[1]])
        shell("input", "tap", str((nb[0] + nb[2]) // 2), str((nb[1] + nb[3]) // 2))
        chooser("link-chooser", 4.5)
        take.mark("end")
        time.sleep(1.5)
        page.close()
    finally:
        take.save()
        with open(os.path.join(SHOT_DIR, "android-f5b-rects.json"), "w") as f:
            json.dump(rects, f, ensure_ascii=False)
        shell("input", "keyevent", "KEYCODE_MEDIA_PAUSE", check=False)
        shell("svc", "power", "stayon", "false", check=False)


F6_START = os.environ.get("FAQIEH_F6_START", "214043")


class Take:
    """A recorded take: adb screenrecord in chunks (it stops itself at 180 s), the marks on the phone's clock."""

    def __init__(self, name):
        self.name, self.marks, self.parts, self.rec = name, [], [], None
        self.out = os.path.join(SHOT_DIR, f"android-{name}")

    @staticmethod
    def now():
        return float(shell("date", "+%s.%N").strip())

    def mark(self, name, box=None):
        line = f"{name}\t{self.now():.3f}"
        if box:
            line += "\t" + " ".join(f"{v:.1f}" for v in box)
        self.marks.append(line)
        log(f"mark {name} {box or ''}")

    def start(self):
        n = len(self.parts)
        remote = f"/sdcard/{self.name}-{n}.mp4"
        start = self.now()
        self.rec = subprocess.Popen(["adb", "shell", "screenrecord", "--time-limit", "175", "--bit-rate", "20000000", remote], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        self.parts.append((remote, start))
        time.sleep(1.0)

    def stop(self):
        if self.rec:
            shell("pkill", "-INT", "screenrecord", check=False)
            try:
                self.rec.wait(timeout=15)
            except Exception:
                self.rec.kill()
            self.rec = None
            time.sleep(1.5)

    def save(self):
        self.stop()
        for i, (remote, start) in enumerate(self.parts):
            suffix = "" if i == 0 else f"-{i}"
            adb("pull", remote, f"{self.out}{suffix}.mp4", check=False)
            with open(f"{self.out}{suffix}-start.txt", "w") as f:
                f.write(f"{start:.3f}\n")
        with open(f"{self.out}-marks.txt", "w") as f:
            f.write("\n".join(self.marks) + "\n")


def css_box(page, rect, wv, dpr):
    return [wv[0] + rect["x"] * dpr, wv[1] + rect["y"] * dpr, rect["w"] * dpr, rect["h"] * dpr]


def capture_f6a():
    """Feature film 6's first take: Home, the shorts rail with عبدالقادر العثمان's «آية … أقعدت عمر رضي الله عنه شهرا»
    (FAQIEH_F6_START, default 214043) tapped; the feed on it, playing; two swipes; the short's title → its page, dragged
    down to «شاهد أيضًا» (his lessons). Nothing is written to the account."""
    os.makedirs(SHOT_DIR, exist_ok=True)
    take = Take("f6a-take")
    shell("svc", "power", "stayon", "true", check=False)
    try:
        page = open_tab(TAB_HOME)
        settle(page, extra=1)
        wv, dpr = webview_bounds(), page.eval("window.devicePixelRatio")
        sel = f'a[href*="/shorts?"][href*="start={F6_START}"]'
        # the rail brought into view (before the take: the film opens on it)
        found = page.eval(f"""(() => {{ const a = [...document.querySelectorAll('{sel}')]; if (!a.length) return false;
          const rail = a[0].closest('section') || a[0].parentElement; (rail || a[0]).scrollIntoView({{ block: 'center' }}); return true; }})()""")
        if not found:
            raise RuntimeError(f"short {F6_START} is not on the home rail now")
        time.sleep(1.5)
        wait_until_still()
        card_js = f"""(() => {{ const all = [...document.querySelectorAll('{sel}')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0);
          if (!all.length) return null; const big = all.reduce((a, b) => (a.width * a.height >= b.width * b.height ? a : b));
          return {{ x: big.x, y: big.y, w: big.width, h: big.height }}; }})()"""
        take.start()
        time.sleep(2.0)
        take.mark("open")
        time.sleep(2.0)
        card = page.eval(card_js)
        # off screen in the rail: the rail swiped (right to left in an RTL rail brings the later cards in from the left)
        for _ in range(4):
            if card and card["x"] >= 8 and card["x"] + card["w"] <= page.eval("innerWidth") - 8:
                break
            y = round(wv[1] + (card["y"] + card["h"] / 2) * dpr)
            take.mark("rail", [700, y - 2, 4, 4])
            shell("input", "swipe", "300", str(y), "820", str(y), "700")
            time.sleep(2.0)
            card = page.eval(card_js)
        box = css_box(page, card, wv, dpr)
        take.mark("card", box)
        shell("input", "tap", str(round(box[0] + box[2] / 2)), str(round(box[1] + box[3] / 2)))
        page.close()
        time.sleep(3)
        # the feed: until its first short plays
        deadline = time.time() + 40
        page = None
        while time.time() < deadline:
            try:
                page = page or Page()
                if page.eval("(() => { const v = [...document.querySelectorAll('video')].find((v) => !v.paused && v.currentTime > 0.3); return Boolean(v); })()"):
                    break
            except Exception:
                page = None
            time.sleep(0.4)
        take.mark("playing")
        shot("android-f6-feed")
        time.sleep(1.5)
        # it starts muted (the web view's autoplay rule): «اضغط لتشغيل الصوت», the pill over the short
        wv = webview_bounds()
        pill = page.eval("""(() => { const e = [...document.querySelectorAll('button, [role=button], .shorts-pill')].find((b) => {
          const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && /اضغط لتشغيل الصوت/.test(b.textContent || ''); });
          if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()""")
        if not pill:
            pill = page.eval("""(() => { const b = document.querySelector('[aria-label="تشغيل الصوت"]'); if (!b) return null;
              const r = b.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()""")
        log(f"unmute: {pill}")
        if pill:
            box = css_box(page, pill, wv, dpr)
            take.mark("unmute", box)
            shell("input", "tap", str(round(box[0] + box[2] / 2)), str(round(box[1] + box[3] / 2)))
        time.sleep(9)
        shot("android-f6-unmuted")
        # the short's title: its page
        wv = webview_bounds()
        title = page.eval("""(() => { const t = [...document.querySelectorAll('a.shorts-title')].map((a) => ({ a, r: a.getBoundingClientRect() }))
          .find(({ r }) => r.width > 0 && r.top > 0 && r.bottom < innerHeight && r.left >= 0 && r.right <= innerWidth);
          return t ? { x: t.r.x, y: t.r.y, w: t.r.width, h: t.r.height, href: t.a.getAttribute('href') } : null; })()""")
        log(f"title: {title}")
        box = css_box(page, title, wv, dpr)
        take.mark("title", box)
        shell("input", "tap", str(round(box[0] + box[2] / 2)), str(round(box[1] + box[3] / 2)))
        page.close()
        time.sleep(6)
        page = Page()
        settle(page, extra=1)
        take.mark("page")
        shot("android-f6-page")
        # down to «شاهد أيضًا»: slow drags that stop with the finger
        for i in range(4):
            top = page.eval("""(() => { const h = [...document.querySelectorAll('h2')].find((e) => e.textContent.includes('شاهد أيضًا'));
              return h ? h.getBoundingClientRect().top : null; })()""")
            if top is not None and top < 260:
                break
            take.mark(f"drag{i + 1}", [540, 1750, 4, 4])
            shell("input", "swipe", "540", "1750", "540", "850", "1400")
            time.sleep(2.2)
        shot("android-f6-also")
        take.mark("end")
        time.sleep(1.5)
        page.close()
    finally:
        take.save()
        shell("svc", "power", "stayon", "false", check=False)
        shell("input", "keyevent", "KEYCODE_MEDIA_PAUSE", check=False)


def capture_f6b():
    """Feature film 6's second take: a whole Shorts session (20 minutes: the feed's limit). The feed opened from Home's
    «شاهد»; its first reminder (a verse: the feed is reloaded until it is) reached by swiping, recorded with its
    countdown; then the feed left to play, and recorded again from 19 minutes until «حان وقت التوقّف»."""
    os.makedirs(SHOT_DIR, exist_ok=True)
    take = Take("f6b-take")
    shell("svc", "power", "stayon", "true", check=False)
    try:
        for attempt in range(8):
            page = open_tab(TAB_HOME)
            settle(page, extra=1)
            page.eval("""(() => { const a = document.querySelector('a[href*="/shorts?from=home"]:not([href*="start="])'); a.scrollIntoView({ block: 'center' }); return true; })()""")
            time.sleep(1.2)
            wv, dpr = webview_bounds(), page.eval("window.devicePixelRatio")
            watch = page.eval(f"""(() => {{ const r = document.querySelector('a[href*="/shorts?from=home"]:not([href*="start="])').getBoundingClientRect();
              return {{ x: r.x, y: r.y, w: r.width, h: r.height }}; }})()""")
            box = css_box(page, watch, wv, dpr)
            shell("input", "tap", str(round(box[0] + box[2] / 2)), str(round(box[1] + box[3] / 2)))
            page.close()
            time.sleep(4)
            page = Page()
            page.wait("document.querySelector('[data-controller~=\"shorts\"]')", timeout=40, what="the feed")
            first = page.eval("""(() => { const t = document.querySelector('template[data-shorts-target="reminderTemplate"]');
              const a = t && t.content.querySelector('[data-reminder-key]'); return a ? { key: a.dataset.reminderKey, kind: a.querySelector('.shorts-reminder-kind')?.textContent.trim(), length: a.dataset.length } : null; })()""")
            log(f"first reminder: {first}")
            if first and "القرآن" in (first.get("kind") or "") and first.get("length") != "long":
                break
            page.close()
        session = time.time()
        take.mark("feed")
        time.sleep(6)
        # to the first reminder: a swipe every 3 s (the feed's own order), recorded from the sixth short on
        reminder_js = """(() => { const r = [...document.querySelectorAll('.shorts-reminder')].find((e) => { const b = e.getBoundingClientRect();
          return b.width > 0 && Math.abs(b.top) < 40 && b.left > -40 && b.left < 40; }); return Boolean(r); })()"""
        for i in range(14):
            if i == 5:
                take.start()
                time.sleep(1.0)
            if page.eval(reminder_js):
                break
            take.mark(f"next{i + 1}", [540, 1700, 4, 4])
            shell("input", "swipe", "540", "1700", "540", "650", "260")
            time.sleep(3.2)
        take.mark("reminder")
        shot("android-f6-reminder")
        time.sleep(10)
        shot("android-f6-reminder-10")
        time.sleep(14)
        take.mark("reminder-done")
        take.stop()
        # the feed plays on by itself; the end comes at the first boundary after 20 minutes
        while time.time() - session < 19 * 60 + 10:
            time.sleep(10)
        take.start()
        take.mark("late")
        end_js = "Boolean([...document.querySelectorAll('h1, h2')].find((e) => e.textContent.includes('حان وقت التوقّف') && e.getBoundingClientRect().width > 0))"
        deadline = time.time() + 6 * 60
        chunk = time.time()
        while time.time() < deadline:
            try:
                if page.eval(end_js):
                    break
            except Exception:
                page = Page()
            if time.time() - chunk > 165:
                take.stop()
                take.start()
                chunk = time.time()
            time.sleep(0.5)
        take.mark("end-screen")
        time.sleep(7)
        shot("android-f6-end")
        take.mark("end")
        page.close()
    finally:
        take.save()
        shell("svc", "power", "stayon", "false", check=False)
        shell("input", "keyevent", "KEYCODE_MEDIA_PAUSE", check=False)


def main():
    if len(sys.argv) == 3 and sys.argv[1] == "eval":
        page = Page()
        print(json.dumps(page.eval(sys.argv[2]), ensure_ascii=False, indent=1))
        page.close()
        return
    ensure_signed_in()
    for name, capture in [
        ("android-home", capture_home),
        ("android-search", capture_search),
        ("android-media", capture_media),
        ("android-myspace", capture_my_space),
        ("android-myspace-f9", capture_my_space_f9),
        ("android-lock", capture_lock),
        (f"android-{M_TAG}", capture_m),
        (f"android-{M_TAG}-lock", capture_m_lock),
        ("android-f4-take", capture_f4),
        ("android-x56", capture_x56),
        ("android-x6", capture_x6),
        ("android-f5-take", capture_f5),
        ("android-f6a-take", capture_f6a),
        ("android-f6b-take", capture_f6b),
        ("android-f4b-take", capture_f4b),
        ("android-f5b-take", capture_f5b),
    ]:
        if wanted(name):
            log(f"capturing {name}")
            capture()
    shell("am", "force-stop", PACKAGE)


if __name__ == "__main__":
    main()
