from stage import *


def sample(arr, w=295, nc=4, name="story", full=False):
    h = round(w * (16 / 9 if full else 1.25))
    img = Image.new("RGB", (nc * (w + 4), ceil(len(arr) / nc) * (h + 4)), "#ddd")
    for i, t in enumerate(arr):
        b = topil(snap(frame, t)).convert("RGB")
        if not full:
            b = b.crop((0, 285, 1080, 1635))
        img.paste(
            b.resize((w, h), Image.Resampling.LANCZOS),
            ((i % nc) * (w + 4), (i // nc) * (h + 4)),
        )
    Path("out").mkdir(exist_ok=True)
    img.save("out/" + name + ".png")


if __name__ == "__main__":
    sample(
        [0.0, 1.33, 2.26, 3.92, 4.12, 5.1, 6.37, 6.90, 7.89, 9.35, 10.17, 11.90], w=310
    )
