"""Capture an actual fast input burst in the shipping UI, without a live server."""

from pathlib import Path
from io import BytesIO
from urllib.parse import urlparse
import json
from playwright.sync_api import sync_playwright, expect
from yoomly import Yoomly
from yoomly.serve import Application
from PIL import Image

d = Path("art/site")
d.mkdir(parents=True, exist_ok=True)
with Yoomly() as engine, sync_playwright() as pw, pw.chromium.launch() as browser:
    site = Application(engine)

    def respond(route):
        request = route.request
        body = request.post_data_buffer or b""
        result = {}

        def start(status, heads):
            result.update(status=int(status.split()[0]), headers=dict(heads))

        data = b"".join(
            site(
                dict(
                    REQUEST_METHOD=request.method,
                    PATH_INFO=urlparse(request.url).path,
                    CONTENT_TYPE=request.headers.get("content-type", ""),
                    CONTENT_LENGTH=str(len(body)),
                    **{"wsgi.input": BytesIO(body)},
                ),
                start,
            )
        )
        route.fulfill(body=data, **result)

    for short, words in {"hello": [("mar7aba", "مرحبا")]}.items():
        folder = d / short
        folder.mkdir(exist_ok=True)
        ctx = browser.new_context(
            viewport=dict(width=360, height=370),
            device_scale_factor=6,
            has_touch=False,
            is_mobile=False,
            permissions=["clipboard-read", "clipboard-write"],
            color_scheme="light",
            service_workers="block",
            reduced_motion="reduce",
        )
        ctx.route("**/*", respond)
        page = ctx.new_page()
        page.clock.install()
        page.goto("https://yoom.ly/")
        page.evaluate("document.fonts.ready")
        editor = page.locator("#editor")
        editor.focus()
        events = {}
        props = {}

        def info():
            return {
                k: page.locator(k).first.bounding_box()
                for k in [
                    "#editor",
                    "#suggestion-popup",
                    ".suggestion-option",
                    "#copy",
                    "#toast",
                    "footer",
                ]
                if page.locator(k).count()
            }

        def grab(k):
            events[k] = editor.input_value()
            props[k] = info()
            page.screenshot(path=folder / f"{k}.png", caret="hide")

        grab("init")
        prior = ""
        for n, (token, arabic) in enumerate(words):
            page.clock.pause_at(page.evaluate("Date.now()+260") / 1000)
            for j, ch in enumerate(token):
                editor.press(ch)
                page.clock.run_for(59)
                grab(f"{n}-{j + 1}")
            page.clock.run_for(127)
            page.clock.resume()
            option = page.locator(".suggestion-option").first
            expect(option).to_have_text(arabic)
            grab(f"option{n}")
            editor.press("Space")
            prior += arabic + " "
            assert editor.input_value() == prior
            grab(f"result{n}")
        button = page.locator("#copy")
        button.click()
        expect(page.locator("#toast")).to_have_text("نُسخ")
        grab("copied")
        page.set_viewport_size({"width": 360, "height": 564})
        page.wait_for_timeout(90)
        grab("tall")
        copied = page.evaluate("navigator.clipboard.readText()")
        assert copied.strip() == prior.strip()
        print(short, words, "clipboard", repr(copied), flush=True)
        (folder / "evidence.json").write_text(
            json.dumps(
                dict(copied=copied, events=events, words=words, layout=props),
                ensure_ascii=False,
                indent=2,
            )
        )
        ctx.close()
