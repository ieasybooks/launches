"""Python mirror of src/lib/timeline.ts (clip start and end times, word cues, edit anchors), for scripts that plan the edit. usage: timeline_py.load("en").at("pipb:button")"""
import json, re, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
DIA = re.compile('[ً-ْٰـ]')
def plan():
    src = (ROOT / 'src/lib/timeline.ts').read_text()
    body = src[src.index('export const PLAN'):]
    body = body[:body.index('];')]
    return [(a, float(b)) for a, b in re.findall(r'\["([a-z0-9]+)",\s*([\d.]+)\]', body)]
def plan_lang(lang):
    src = (ROOT / 'src/lib/timeline.ts').read_text()
    body = src[src.index('export const PLAN_LANG'):]
    body = body[:body.index('};')]
    m = re.search(lang + r':\s*\{([^}]*)\}', body)
    return {a: float(b) for a, b in re.findall(r'([a-z0-9]+):\s*([\d.]+)', m.group(1))} if m else {}
class TL:
    def __init__(s, lang):
        s.vo = json.load(open(ROOT / f'src/data/vo-{lang}.json')); s.clips = {}; cur = 0
        own = plan_lang(lang)
        for cid, gap in plan():
            st = cur + own.get(cid, gap); s.clips[cid] = (st, st + s.vo[cid]['duration']); cur = st + s.vo[cid]['duration']
        s.duration = cur + float(re.search(r'END_HOLD = ([\d.]+)', (ROOT / 'src/lib/timeline.ts').read_text()).group(1))
    def S(s, i): return s.clips[i][0]
    def E(s, i): return s.clips[i][1]
    def cue(s, i, needle):
        c = s.vo[i]; chars = list(c['chars']); plain = ''; mp = []
        for k, ch in enumerate(chars):
            if not DIA.match(ch): plain += ch; mp.append(k)
        at = plain.index(needle)
        return s.S(i) + c['starts'][mp[at]]
    def at(s, a):
        if isinstance(a, (int, float)): return a
        m = re.match(r'^([a-z0-9]+)([:^$])([^+-]*?)([+-][\d.]+)?$', a)
        i, k, n, off = m.groups()
        b = s.S(i) if k == '^' else s.E(i) if k == '$' else s.cue(i, n)
        return b + (float(off) if off else 0)
def load(lang): return TL(lang)
