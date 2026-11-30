"""Write src/data/edit.json: how each take is cut and timed to the narration (see src/film/edit.ts).

Taps are pinned to the words that ask for them, at the moment the screen answered (the "seen" times from
scripts/sync_taps.py). Run it after a new recording (prepare_footage.py, sync_taps.py) or new narration.
usage: gen_edit.py"""
import json, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import timeline_py

ROOT = pathlib.Path(__file__).resolve().parent.parent
taps = json.load(open(ROOT / "src/data/taps.json"))
motion = json.load(open(ROOT / "src/data/motion.json"))

SCROLLS = 2  # each list reaches its end in two strokes; strokes after that only bounce it, and are cut


def cam(at, y, z=1.5, dur=0.6, **kw):
    return {"at": at, "z": z, "x": 540, "y": y, "dur": dur, **kw}


def seen(lang, take, label, nth=0):
    hits = [e for e in taps[lang][take] if e["kind"] == "tap" and e.get("label") == label]
    return round(hits[nth]["seen"], 3)


def scroll(lang, take):
    """The scroll that matters: from the first stroke to where the last moving stroke's motion stops, where the first
    stroke stops and the second starts (the list is still in between), and whether bounce strokes follow (left out)."""
    sw = [e for e in taps[lang][take] if e["kind"] == "swipe"]
    run = lambda t: next(m for m in motion[lang][take] if m[0] <= t + 0.05 <= m[1] + 0.05)
    s0, s2 = sw[0]["seen"], sw[SCROLLS - 1]["seen"]
    return dict(s0=round(s0, 3), e1=round(run(s0)[1], 3), s2=round(run(s2)[0], 3), s1=round(run(s2)[1], 3), bounce=len(sw) > SCROLLS)


def shift(anchor, dt):
    """An anchor ("clip^-0.4", "clip:word", "clip$+0.1") moved by dt seconds."""
    base, off = re.match(r"^(.*?[:^$][^+-]*?)([+-][\d.]+)?$", anchor).groups()
    return f"{base}{float(off or 0) + dt:+.2f}"


def scroll_keys(tl, sc, start, next_tap):
    """The scroll's keys: its strokes at their own speed from `start`, ending before the next tap's lead-in (0.8 s)
    and the 0.25 s after the scroll. When they do not fit, the still pause between the two strokes is shortened (not
    seen), and only then the strokes."""
    room = tl.at(next_tap) - 1.05 - tl.at(start)
    whole = sc["s1"] - sc["s0"]
    keys = [{"src": sc["s0"], "at": start, "pre": 0.2, "post": 0}]
    if whole > room:
        pause = sc["s2"] - sc["e1"]
        cut = min(whole - room, pause - 0.15)
        keys += [{"src": sc["e1"], "at": shift(start, sc["e1"] - sc["s0"]), "pre": 0, "post": 0},
                 {"src": sc["s2"], "at": shift(start, sc["e1"] - sc["s0"] + pause - cut), "pre": 0, "post": 0}]
        whole = min(whole - cut, room)
    return keys + [{"src": sc["s1"], "at": shift(start, whole), "pre": 0, "post": 0.25}]


def settle(lang, take, t, within=2.5):
    """Seconds from a tap at t until what it opened stops changing (a dialog sliding in, its button lighting up, a
    page loading), at least the usual 1.2 and at most 2.6: the take plays at its own speed for that long."""
    ends = [m[1] for m in motion[lang][take] if t - 0.05 <= m[0] <= t + within]
    return round(min(2.6, max(1.2, max(ends, default=t) - t + 0.15)), 2)


def settled(lang, take, keys):
    """Each tap without a "post" of its own plays on until its screen settles."""
    for k in keys:
        if "post" not in k and k.get("pre", 0.8) > 0:
            k["post"] = settle(lang, take, k["src"])
    return keys


# the words that taps and moments land on
W = {
    "en": dict(install="ffb:Install", open="ffopen:open", menu="menu:menu", ext="ext:Extensions", find="findmoreb:Find",
               search="searchb:search", type="searchc:Musicless", result="result:Musicless", addff="addff:Add", add="add:Add", ok="addb:OK",
               turn="turnonb:Turn", mmenu="manage:menu", mext="manageb:Extensions", manage="managec:Manage", plus="ublock:plus", uadd="ublock2:Add",
               uok="ublock2b:OK", vadd="keeps:switch", arrow="yt:arrow", openyt="ytb:Open",
               play="playv:Play", tapplay="playv:Play", full="pip:full", home="pipb:button", off="off:off"),
    "ar": dict(install="ffb:ثبت", open="ffopen:افتحه", menu="menu:القائمة", ext="ext:الامتدادات", find="findmoreb:البحث",
               search="searchb:مربع", type="searchc:بلا", result="result:بلا", addff="addff:آد", add="add:إضافة", ok="addb:حسنا",
               turn="turnonb:تفعيل", mmenu="manage:القائمة", mext="manageb:الامتدادات", manage="managec:أدر", plus="ublock:الزائد", uadd="ublock2:إضافة",
               uok="ublock2b:حسنا", vadd="keeps:انتقلت", arrow="yt:السهم", openyt="ytb:فتح",
               play="playv:وشغل", tapplay="playv$", full="pip:بملء", home="pipb:الرئيسية", off="off:مطفأة"),
}
# the Firefox install take (recorded once): where Install and Open are tapped, where it ends, and the store's home
# page covered behind its sheet
PLAY = {"en": dict(install=2.47, open=13.18, to=14.2), "ar": dict(install=2.53, open=14.9, to=17.4)}
# the YouTube take: where the video is started, made full screen and left with Home
WATCH = {"en": dict(play=1.48, fs0=31.95, fs=33.24, fs1=33.36, fsplay=34.24, h0=37.94, home=38.49, h1=40.15, fsFrame=38.35),
         "ar": dict(play=1.47, fs0=81.55, fs=82.74, fs1=82.86, fsplay=83.89, h0=90.08, home=90.63, h1=92.1, fsFrame=90.5)}
# single frames Firefox draws zoomed while the keyboard opens or closes, and the white page YouTube flashes for a
# moment as it opens (found frame by frame), per take
GLITCH = {("en", "mless"): [[65.655, 65.675], [105.92, 105.94]], ("ar", "extras"): [[130.425, 130.53]]}

out = {}
for l in ("en", "ar"):
    tl = timeline_py.load(l)
    w, p, v = W[l], PLAY[l], WATCH[l]
    m = lambda label, n=0: seen(l, "mless", label, n)
    x = lambda label, n=0: seen(l, "extras", label, n)
    ms, xs = scroll(l, "mless"), scroll(l, "extras")
    # the typing: "adb input text" (English) lands at once; keys tapped on the keyboard (Arabic) take "ms", and the
    # take plays at its own speed until the last letter is in
    typed = next(e for e in taps[l]["mless"] if e["kind"] == "text")
    text_t = typed.get("seen", typed["t"] - 0.22)
    type_post = round(typed["ms"] / 1000 + 0.25, 2) if typed.get("keys") else 0.9
    shots = []
    shots.append({"take": "play", "masks": [{"src": [0, p["install"]], "rect": [0, 92, 1080, 999]}, {"src": [p["install"], 30], "rect": [0, 92, 1080, 212]}],
                  "from": {"src": 0.3, "at": "ff^-1.05"},
                  "keys": [{"src": p["install"], "at": w["install"]}, {"src": p["open"], "at": w["open"], "post": 1.0}],
                  "to": {"src": p["to"], "at": "ffopen$+1.0"},
                  "cam": [cam("ff^-0.35", 1350, dur=0.8), cam(w["install"] + "+0.3", 900), cam(w["open"] + "+0.25", 1200)]})
    # Musicless: the menu, Extensions, the scroll, the add-ons site, the search, the add-on's page, Add, OK, Turn on.
    # The English take lost its last seconds, so its Turn on comes from the start of the extras take.
    whole = any(e.get("label") == "turnon" for e in taps[l]["mless"]) and l == "ar"
    keys = [{"src": m("menu"), "at": w["menu"]}, {"src": m("extensions"), "at": w["ext"]},
            *scroll_keys(tl, ms, "findmore^-0.4", w["find"]),
            {"src": m("findmore"), "at": w["find"]}, {"src": m("search"), "at": w["search"]}, {"src": round(text_t, 3), "at": w["type"], "pre": 0.4, "post": type_post},
            {"src": m("suggestion"), "at": w["result"]}, {"src": m("addtofirefox"), "at": w["addff"]}, {"src": m("add"), "at": w["add"]}, {"src": m("ok"), "at": w["ok"]}]
    skip = list(GLITCH.get((l, "mless"), []))
    if ms["bounce"]:
        skip.append([round(ms["s1"] + 0.25, 3), round(m("findmore") - 1.1, 3)])
    mcam = [cam("ffopen$+0.9", 850, dur=0.5), cam(w["ext"] + "+0.4", 1100), cam("findmore^+0.2", 1650), cam(w["find"] + "+0.5", 750),
            cam(w["result"] + "+0.6", 1250), cam(w["addff"] + "+0.5", 1500), cam(w["ok"] + "+0.5", 1150)]
    if whole:
        keys.append({"src": m("turnon"), "at": w["turn"]})
        mcam.append(cam(w["turn"] + "+0.5", 1300))
        mless_to = {"src": round(m("turnon") + 1.7, 2), "at": "on$"}
    else:
        mless_to = {"src": round(m("turnon") - 0.45, 2), "at": "turnon$+0.2"}
    shots.append({"take": "mless", "from": {"src": round(m("menu") - 1.2, 2), "at": "ffopen$+1.0"}, "keys": settled(l, "mless", keys), "to": mless_to,
                  "skip": sorted(skip), "cam": mcam})
    if whole:
        x_from, xkeys = {"src": round(x("menu") - 1.2, 2), "at": "on$"}, []
    else:
        x_from, xkeys = {"src": round(x("turnon") - 0.8, 2), "at": "turnon$+0.2"}, [{"src": x("turnon"), "at": w["turn"]}]
    # after Open YouTube the take shows YouTube loading; it is cut before its home feed (the owner's recommendations)
    # and, in English, before the page flashes white (the press plays at its own speed, then the page holds)
    yt_end = {"en": 0.52, "ar": 1.0}[l]
    # the two extras: Manage extensions, uBlock Origin's plus, Add, OK; the scroll; Video Background Play Fix's
    # plus, Add, OK; back, Open YouTube
    xkeys += [{"src": x("menu"), "at": w["mmenu"]}, {"src": x("extensions"), "at": w["mext"]}, {"src": x("manage"), "at": w["manage"]},
              {"src": x("plus_ublock"), "at": w["plus"]}, {"src": x("add", 0), "at": w["uadd"]}, {"src": x("ok", 0), "at": w["uok"]},
              *scroll_keys(tl, xs, "vbpf^-0.5", "vbpf$+0.1"),
              {"src": x("plus_vbpf"), "at": "vbpf$+0.1"}, {"src": x("add", 1), "at": w["vadd"]}, {"src": x("ok", 1), "at": "keeps$+0.4"},
              {"src": x("back"), "at": w["arrow"]}, {"src": x("openyt"), "at": w["openyt"], "post": min(0.6, yt_end - 0.07)}]
    xcam = ([cam(w["turn"] + "+0.5", 1300)] if not whole else []) + [
        cam("manage^-0.3", 900), cam("manageb^-0.1", 1200), cam(w["manage"] + "+0.5", 1000), cam(w["plus"] + "+0.5", 1500), cam("vbpf^-0.2", 1300),
        cam("vbpf$+0.35", 1500), cam("yt^-0.3", 850), cam(w["arrow"] + "+0.5", 1350)]
    xskip = list(GLITCH.get((l, "extras"), [])) + ([[round(xs["s1"] + 0.25, 3), round(x("plus_vbpf") - 1.1, 3)]] if xs["bounce"] else [])
    shots.append({"take": "extras", "from": x_from, "keys": settled(l, "extras", xkeys), "to": {"src": round(x("openyt") + yt_end, 2), "at": w["play"] + "-0.45"},
                  "skip": xskip, "cam": xcam})
    # YouTube: the video plays at its own speed from the tap (its sound with it: the music goes after a few seconds,
    # on "remove" in English; the Arabic lines are longer, so its tap comes at the end of "play any video" and the
    # music goes in the pause after "no ads", src/lib/timeline.ts PLAN_LANG); then full screen, Home, the small
    # window, the screen off
    shots.append({"take": "watch", "sound": True,
                  "anchors": [{"src": 1.0, "at": w["play"] + "-0.45"}, {"src": v["play"], "at": w["tapplay"]}, {"src": "run", "at": w["full"] + "-1.2"}],
                  "cam": [cam(w["play"] + "-0.2", 713, dur=0.8, fy=900)]})
    shots.append({"take": "watch", "sound": True,
                  "anchors": [{"src": v["fs0"], "at": w["full"] + "-1.2"}, {"src": v["fs"], "at": w["full"]}, {"src": v["fs1"], "at": w["full"] + "+0.12"},
                              {"src": v["fsplay"], "at": w["full"] + "+0.12"}, {"src": "run", "at": w["home"] + "-0.55"}, {"src": v["h0"], "at": w["home"] + "-0.55"},
                              {"src": v["home"], "at": w["home"]}, {"src": v["h1"], "at": w["home"] + "+0.55"}, {"src": "run", "at": "cta^+0.3"}],
                  "pip": {"at": w["home"], "fsFrame": v["fsFrame"]},
                  # the whole phone while it goes full screen and Home is pressed (its bottom edge in view), then
                  # in on the small window
                  "cam": [cam(w["full"] + "+0.3", 1200, z=1, dur=0.8), cam(w["home"] + "+0.9", 1720, dur=0.9), cam(w["off"] + "-0.25", 1200, z=1, dur=0.7)]})
    out[l] = {"shots": shots, "dim": [w["off"] + "-0.1", "cta^+6"]}

(ROOT / "src/data/edit.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))

# report: every sped-up or slowed piece, so a take played too slow (or a word too early) shows
for l in out:
    tl = timeline_py.load(l)
    for s in out[l]["shots"]:
        if "anchors" not in s:
            continue
        prev = None
        for a in s["anchors"]:
            f = tl.at(a["at"])
            src = prev[0] + (f - prev[1]) if a["src"] == "run" else a["src"]
            if prev and f - prev[1] > 1e-6:
                rate = (src - prev[0]) / (f - prev[1])
                flag = "  <- slowed" if rate < 0.95 else ""
                print(f"{l} {s['take']:6s} {a['at']:24s} film {prev[1]:7.2f}→{f:7.2f} take {prev[0]:6.2f}→{src:6.2f} ×{rate:.2f}{flag}")
            if prev and f - prev[1] <= 1e-6 and src < prev[0]:
                print(f"{l} {s['take']} {a['at']}: the take runs past {src} before the cut (jumps back)")
            prev = (src, f)
print("wrote src/data/edit.json")
