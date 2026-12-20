"""Action timings in frames. All video and contact cues share this clock."""

FPS = 60
CLOCK = 30
DURATION = 12.0
WORD = "mar7aba"
FIRST = tuple(n / CLOCK for n in (10, 18, 25, 35, 46, 54, 62))
MENU = 66 / CLOCK
SPACE_PROMPT = 73 / CLOCK
SPACE = 117 / CLOCK
COMMIT = 120 / CLOCK
LINK = 127 / CLOCK
COPY_PROMPT = 168 / CLOCK
COPY = 209 / CLOCK
TOAST = 212 / CLOCK
CLOSE = 264 / CLOCK
