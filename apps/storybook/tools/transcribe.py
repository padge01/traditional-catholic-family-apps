"""Word timestamps for each audio file given: writes <name>.words.json next to the output dir."""
import json
import sys
from pathlib import Path

import mlx_whisper

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
for f in sys.argv[2:]:
    dest = out / (Path(f).stem + ".words.json")
    if dest.exists():
        continue
    r = mlx_whisper.transcribe(
        f,
        path_or_hf_repo="mlx-community/whisper-large-v3-turbo",
        word_timestamps=True,
        language="en",
        condition_on_previous_text=False,
    )
    words = [
        {"w": w["word"].strip(), "s": round(w["start"], 2), "e": round(w["end"], 2), "p": round(w.get("probability", 0), 3)}
        for seg in r["segments"]
        for w in seg.get("words", [])
    ]
    dest.write_text(json.dumps({"text": r["text"], "words": words}, indent=0))
    print("done", dest, len(words), flush=True)
