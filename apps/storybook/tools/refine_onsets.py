"""
For a book made elsewhere (word times straight from Whisper): move each word's time to where its sound begins and
re-place each page turn a moment before its first word, as tools/build_books.py does for the books it builds.

    python -I tools/refine_onsets.py static/books/peter-rabbit
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

RATE, HOP, LEAD = 16000, 0.01, 0.45
d = Path(sys.argv[1])
book = json.loads((d / "book.json").read_text())
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(d / book["audio"]), "-ac", "1", "-ar", str(RATE), "-f", "s16le", "-"], capture_output=True, check=True).stdout
pcm = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768
n = int(RATE * HOP)
db = 20 * np.log10(np.sqrt((pcm[: len(pcm) // n * n].reshape(-1, n) ** 2).mean(axis=1)) + 1e-6)
floor, speech = np.percentile(db, 10), np.percentile(db, 70)
thr = floor + 0.3 * (speech - floor)


def onset(t0, t1):
    a, b = int(t0 / HOP), max(int(t0 / HOP) + 1, int(t1 / HOP))
    loud = db[a:b] > thr
    run, after = 0, None
    for k, x in enumerate(loud):
        run = 0 if x else run + 1
        if run >= 20:
            after = k + 1
    if after is not None and np.any(loud[after:]):
        return round((a + after + np.nonzero(loud[after:])[0][0]) * HOP, 2)
    first = np.nonzero(loud)[0]
    return round((a + first[0]) * HOP, 2) if len(first) else t0


flat = [t for p in book["pages"] for t in p["times"]]
nxt = flat[1:] + [book["duration"]]
fixed = [onset(t, min(u, t + 2.5)) if u > t else t for t, u in zip(flat, nxt)]
k = 0
for p in book["pages"]:
    p["times"], k = fixed[k : k + len(p["times"])], k + len(p["times"])
for i, p in enumerate(book["pages"]):
    if i and p["times"]:
        prev = book["pages"][i - 1]["times"]
        p["start"] = round(max((prev[-1] + 0.35) if prev else 0, p["times"][0] - LEAD), 2)
(d / "book.json").write_text(json.dumps(book, ensure_ascii=False, indent="\t"))
print("starts:", [p["start"] for p in book["pages"]])
