# Phoneme check

`phones.py` prints the IPA phonemes heard in a narration line (wav2vec2 XLSR-53 espeak, `facebook/wav2vec2-xlsr-53-espeak-cv-ft`),
so a short vowel or tanween read wrongly shows before a take is kept. `scripts/try_take.py`, `scripts/patch_line.py` and
`scripts/patch_tail.py` run it from `scripts/asr/.venv`:

```sh
uv venv scripts/asr/.venv --python 3.12
uv pip install --python scripts/asr/.venv/bin/python torch transformers numpy
scripts/asr/.venv/bin/python scripts/asr/phones.py public/audio/vo/f1/ar/hook.wav
```

It runs on CUDA by default; set `PHONES_DEVICE=cpu` without a GPU. ffmpeg must be on the PATH.
