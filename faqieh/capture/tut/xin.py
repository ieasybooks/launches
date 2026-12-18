# xin.py: real input on the X display (XTEST), for what the page can't be driven through: Chrome's own tab strip and
# address bar. Reads commands on stdin, one per line, and answers "ok" after each:
#   move <x> <y>          (screen px of the X display)
#   click <x> <y>
#   key <keysym>[+<keysym>…]   e.g. key Control_L+t, key Return
#   type <text>           (Latin letters, digits, . / : -)
import sys
from Xlib import X, XK, display
from Xlib.ext import xtest
d = display.Display()
root = d.screen().root
SHIFTED = {":": "colon", "/": "slash", ".": "period", "-": "minus", "@": "at", "_": "underscore"}
def code(sym):
    ks = XK.string_to_keysym(sym)
    return d.keysym_to_keycode(ks)
def press(syms):
    codes = [code(s) for s in syms]
    for c in codes:
        xtest.fake_input(d, X.KeyPress, c)
    for c in reversed(codes):
        xtest.fake_input(d, X.KeyRelease, c)
    d.sync()
for line in sys.stdin:
    parts = line.rstrip("\n").split(" ", 1)
    cmd, arg = parts[0], parts[1] if len(parts) > 1 else ""
    if cmd in ("move", "click"):
        x, y = map(int, arg.split())
        xtest.fake_input(d, X.MotionNotify, x=x, y=y)
        d.sync()
        if cmd == "click":
            xtest.fake_input(d, X.ButtonPress, 1)
            d.sync()
            xtest.fake_input(d, X.ButtonRelease, 1)
            d.sync()
    elif cmd == "key":
        press(arg.split("+"))
    elif cmd == "type":
        for ch in arg:
            if ch.isupper():
                press(["Shift_L", ch])
            elif ch == "@" or ch == ":" or ch == "_":
                press(["Shift_L", {"@": "2", ":": "semicolon", "_": "minus"}[ch]])
            else:
                press([SHIFTED.get(ch, ch)])
    print("ok", flush=True)
