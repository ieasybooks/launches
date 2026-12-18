"""IPA phonemes of speech (wav2vec2 XLSR-53 espeak phoneme CTC), to hear the narration's short vowels and tanween.
usage: .venv/bin/python phones.py <wav>…"""
import os, sys, subprocess, numpy as np, torch, warnings
warnings.filterwarnings("ignore")
from transformers import Wav2Vec2Processor, Wav2Vec2ForCTC
name = "facebook/wav2vec2-xlsr-53-espeak-cv-ft"
proc = Wav2Vec2Processor.from_pretrained(name)
DEV = os.environ.get("PHONES_DEVICE", "cuda")  # cpu when the GPU is taken by other work
model = Wav2Vec2ForCTC.from_pretrained(name).eval().to(DEV)
for f in sys.argv[1:]:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.float32)
    inp = proc(x, sampling_rate=16000, return_tensors="pt").input_values.to(DEV)
    with torch.no_grad():
        ids = model(inp).logits.argmax(-1)
    print(f.split("/")[-3] + "/" + f.split("/")[-1], "|", proc.batch_decode(ids)[0])
