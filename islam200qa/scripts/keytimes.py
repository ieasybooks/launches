"""Times of the film's key moments (from out/dbg/director-ar.json), for stills: keytimes.py"""
import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
T = json.loads((ROOT / "out/dbg/director-ar.json").read_text())["T"]
keys = [0.0, T["firstApp"] + 0.5, T["nameWord"] + 1.0, T["sheikh"] + 1.0, T["thousand"] + 0.6, T["always"] + 0.5, T["postEnd"] + 1.2,
        T["many"] + 0.6, T["today"] + 1.4, T["answer"] + 0.6, T["changed"] + 0.4, T["watch"] + 0.4, T["sheikhStart"] + 2.0,
        T["clearer"] + 0.6, T["nightEnd"], T["download"] + 1.0, T["save"] + 0.5, T["questions"] + 0.8, T["stopped"] + 0.3,
        T["account"] + 0.4, T["cta"] + 0.4, T["gallery"] + 0.4, T["filmEnd"] - 0.4]
print(" ".join(f"{k:.2f}" for k in keys))
