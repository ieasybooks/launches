"""Record individual pickup lines with the original film's narrator. Keep existing takes by default."""

import argparse
import json

from eleven import ROOT, tts

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("names", nargs="*", help="Only record these lines, e.g. morning-ar-hook")
parser.add_argument("--seed", type=int, help="Use a new seed for an alternate reading")
args = parser.parse_args()
out = ROOT / "audio/stories"
out.mkdir(exist_ok=True)
script = json.loads((ROOT / "data/stories.json").read_text())
takes = {
    f"{film}-{lang}-{line}": (lang, text)
    for film, locales in script.items()
    for lang, lines in locales.items()
    for line, text in lines.items()
}
unknown = set(args.names) - takes.keys()
if unknown:
    parser.error("Unknown line(s) " + ", ".join(sorted(unknown)))

for name, (lang, text) in takes.items():
    path = out / (name + ".mp3")
    if (args.names and name not in args.names) or (not args.names and path.exists()):
        continue
    voice = json.loads((ROOT / f"data/script-{lang}.json").read_text())["voice"]
    seed = args.seed if args.seed is not None else voice["seed"]
    result = tts(
        voice["id"],
        text,
        voice["model"],
        voice["settings"],
        path,
        extra={"seed": seed, "language_code": lang},
    )
    path.with_suffix(".json").write_text(
        json.dumps({"text": text, "seed": seed, "alignment": result["alignment"]}, ensure_ascii=False) + "\n"
    )
    print(name, flush=True)
