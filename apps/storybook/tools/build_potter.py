"""
Builds additional Beatrix Potter books from Project Gutenberg illustrated HTML + LibriVox audio into static/books/<slug>/.

    python3 -I tools/build_potter.py <inbox_dir> <out_dir>
"""

import difflib
import html
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image

INBOX, OUT = (Path(a) for a in sys.argv[1:3])
RATE = 16000
LEAD = 0.45


def smart(s: str) -> str:
    s = html.unescape(s).replace("--", "—")
    s = re.sub(r"(^|[\s(—])'", r"\1‘", s)
    s = s.replace("'", "’")
    s = re.sub(r'(^|[\s(—])"', r"\1“", s)
    return s.replace('"', "”")


def clean(fragment: str) -> str:
    t = re.sub(r"<span[^>]*pagenum[^>]*>.*?</span>", "", fragment, flags=re.S | re.I)
    t = re.sub(r"<br\s*/?>", "\x00", t, flags=re.I)
    t = re.sub(r"<[^>]+>", "", t)
    t = re.sub(r"\s+", " ", html.unescape(t).replace("\xa0", " "))
    lines = [ln.strip() for ln in t.split("\x00")]
    return smart("\n".join(ln for ln in lines if ln))


def parse_potter_html(src: Path, eid: str, start_marker: str, end_markers: list[str]):
    h = (src / f"{eid}-h.htm").read_text(encoding="utf-8", errors="replace")
    m_start = re.search(re.escape(start_marker).replace(r"\ ", r"\s+"), h)
    assert m_start, f"start_marker not found in {eid}"
    si = m_start.start()
    pre = h[:si]
    m_pre = list(
        re.finditer(
            r"(?:<a[^>]+href=[\"'](?:\./)?images/[^\"']+\.jpg[\"'][^>]*>\s*)?<img[^>]+>",
            pre,
            re.I,
        )
    )
    img_start = m_pre[-1].start()
    end_idx = len(h)
    for em in end_markers:
        idx = h.find(em, si)
        if idx >= 0:
            end_idx = min(end_idx, idx)
    body = h[img_start:end_idx]

    pat = re.compile(
        r"(?:<a[^>]+href=[\"'](?:\./)?(images/[^\"']+\.jpg)[\"'][^>]*>\s*)?"
        r"<img[^>]+src=[\"'](?:\./)?(images/[^\"']+\.(?:jpg|png))[\"'][^>]*>"
        r"|<p(?:\s+[^>]*)?>((?:(?!<img).)*?)</p>",
        re.S | re.I,
    )
    pages = []
    for m in pat.finditer(body):
        href, src_im, p = m.groups()
        im = href or src_im
        if im:
            p_im = src / im
            if p_im.exists():
                pages.append({"img": p_im, "text": []})
        elif p and pages:
            txt = clean(p)
            if txt and txt.upper() != "THE END":
                pages[-1]["text"].append(txt)
    # Drop any picture-only trailing vignette or empty page
    return [pg for pg in pages if pg["text"]]


def specs():
    return [
        {
            "slug": "benjamin-bunny",
            "title": "The Tale of Benjamin Bunny",
            "author": "Beatrix Potter",
            "eid": "14407",
            "cover": "images/04.jpg",
            "blurb": "Peter Rabbit and his cousin Benjamin slip back into Mr. McGregor’s garden for Peter’s clothes.",
            "mp3": "collectionofbeatrixpotterstories_02_potter_128kb.mp3",
            "start_marker": "One morning a little rabbit",
            "end_markers": ["THE END", "*** END OF"],
            "credits": [
                "Text and pictures: The Tale of Benjamin Bunny by Beatrix Potter (Frederick Warne, 1904), from Project Gutenberg ebook #14407.",
                "Reading: LibriVox (A Collection of Beatrix Potter Stories, chapter 2). Public domain.",
            ],
        },
        {
            "slug": "jeremy-fisher",
            "title": "The Tale of Mr. Jeremy Fisher",
            "author": "Beatrix Potter",
            "eid": "15077",
            "cover": "images/jf01.jpg",
            "blurb": "Mr. Jeremy Fisher puts on his macintosh and goes fishing from his lily-pad boat.",
            "mp3": "collectionofbeatrixpotterstories_04_potter_128kb.mp3",
            "start_marker": "Once upon a time there was a frog",
            "end_markers": ["THE END", "*** END OF"],
            "credits": [
                "Text and pictures: The Tale of Mr. Jeremy Fisher by Beatrix Potter (Frederick Warne, 1906), from Project Gutenberg ebook #15077.",
                "Reading: LibriVox (A Collection of Beatrix Potter Stories, chapter 4). Public domain.",
            ],
        },
        {
            "slug": "jemima-puddle-duck",
            "title": "The Tale of Jemima Puddle-Duck",
            "author": "Beatrix Potter",
            "eid": "14814",
            "cover": "images/1.jpg",
            "blurb": "Jemima Puddle-Duck goes looking for a quiet nesting place and meets a whiskered gentleman in the woods.",
            "mp3": "collectionofbeatrixpotterstories_05_potter_128kb.mp3",
            "start_marker": "What a funny sight",
            "end_markers": ["THE END", "*** END OF"],
            "credits": [
                "Text and pictures: The Tale of Jemima Puddle-Duck by Beatrix Potter (Frederick Warne, 1908), from Project Gutenberg ebook #14814.",
                "Reading: LibriVox (A Collection of Beatrix Potter Stories, chapter 5). Public domain.",
            ],
        },
        {
            "slug": "flopsy-bunnies",
            "title": "The Tale of the Flopsy Bunnies",
            "author": "Beatrix Potter",
            "eid": "14220",
            "cover": "images/image031.jpg",
            "blurb": "Benjamin and Flopsy’s six little bunnies fall asleep on Mr. McGregor’s rubbish heap—and Mrs. Tittlemouse lends a hand.",
            "mp3": "collectionofbeatrixpotterstories_06_potter_128kb.mp3",
            "start_marker": "It is said that the effect",
            "end_markers": ["THE END", "*** END OF"],
            "credits": [
                "Text and pictures: The Tale of the Flopsy Bunnies by Beatrix Potter (Frederick Warne, 1909), from Project Gutenberg ebook #14220.",
                "Reading: LibriVox (A Collection of Beatrix Potter Stories, chapter 6). Public domain.",
            ],
        },
    ]


def page_tokens(p) -> list[str]:
    parts = ([p["heading"]] if p.get("heading") else []) + p["text"] + ([p["moral"]] if p.get("moral") else [])
    return [w for part in parts for line in part.split("\n") for w in line.split(" ") if w]


def letters(words: list[str]):
    seq, owner, place = [], [], []
    for i, w in enumerate(words):
        cs = re.sub(r"[^a-z0-9]", "", w.lower())
        for k, c in enumerate(cs):
            seq.append(c)
            owner.append(i)
            place.append(k / len(cs))
    return seq, owner, place


def load_audio(path: Path) -> np.ndarray:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(RATE), "-f", "s16le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768


def loudness(pcm: np.ndarray, hop=0.01):
    n = int(RATE * hop)
    frames = pcm[: len(pcm) // n * n].reshape(-1, n)
    db = 20 * np.log10(np.sqrt((frames**2).mean(axis=1)) + 1e-6)
    floor, speech = np.percentile(db, 10), np.percentile(db, 70)
    return db, floor + 0.3 * (speech - floor), hop


def onset(t0: float, t1: float, env) -> float:
    db, thr, hop = env
    a, b = int(t0 / hop), max(int(t0 / hop) + 1, int(t1 / hop))
    loud = db[a:b] > thr
    run, after = 0, None
    for k, x in enumerate(loud):
        run = 0 if x else run + 1
        if run >= 20:
            after = k + 1
    if after is not None:
        rest = np.nonzero(loud[after:])[0]
        if len(rest):
            return round((a + after + rest[0]) * hop, 2)
    first = np.nonzero(loud)[0]
    return round((a + first[0]) * hop, 2) if len(first) else t0


def align(book):
    heard = json.loads(Path(book["words"]).read_text())["words"]
    env = loudness(load_audio(book["audio"]))
    for w in heard:
        w["s"] = onset(w["s"], min(w["e"], w["s"] + 2.5), env)

    tokens, page_of = [], []
    for k, p in enumerate(book["pages"]):
        t = page_tokens(p)
        tokens += t
        page_of += [k] * len(t)
    a, a_owner, _ = letters(tokens)
    b, b_owner, b_place = letters([w["w"] for w in heard])
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    start = [None] * len(tokens)
    end = [None] * len(tokens)
    heard_ix = [None] * len(tokens)
    blocks = [blk for blk in sm.get_matching_blocks() if blk.size >= 3]
    jump = lambda x, y: (y.b - (x.b + x.size)) - (y.a - (x.a + x.size)) > 30
    blocks = [
        blk
        for k, blk in enumerate(blocks)
        if blk.size > 8 or not ((k == 0 or jump(blocks[k - 1], blk)) and (k == len(blocks) - 1 or jump(blk, blocks[k + 1])))
    ]
    for blk in blocks:
        for k in range(blk.size):
            ti, wi = a_owner[blk.a + k], b_owner[blk.b + k]
            w = heard[wi]
            t = round(w["s"] + b_place[blk.b + k] * (w["e"] - w["s"]), 2)
            if start[ti] is None:
                start[ti], heard_ix[ti] = t, wi
            if wi - heard_ix[ti] <= 3:
                end[ti] = w["e"]
    matched = sum(s is not None for s in start)

    known = [i for i, s in enumerate(start) if s is not None]
    for i in range(len(tokens)):
        if start[i] is not None:
            continue
        lo = max((k for k in known if k < i), default=None)
        hi = min((k for k in known if k > i), default=None)
        if lo is None:
            start[i] = end[i] = start[hi]
        elif hi is None:
            start[i] = end[i] = end[lo]
        elif start[hi] - end[lo] > 0.6 * (hi - lo) + 1:
            start[i] = round(end[lo] + 0.3 * (i - lo), 2) if page_of[lo] == page_of[i] else round(start[hi] - 0.3 * (hi - i), 2)
            end[i] = start[i]
        else:
            f = (i - lo) / (hi - lo)
            start[i] = round(end[lo] + f * (start[hi] - end[lo]), 2)
            end[i] = start[i]

    pages = []
    for k in range(len(book["pages"])):
        ix = [i for i, pg in enumerate(page_of) if pg == k]
        hx = [heard_ix[i] for i in ix if heard_ix[i] is not None]
        pages.append({"ix": ix, "first": min(hx) if hx else None, "last": max(hx) if hx else None})
    clips = []
    for k, pg in enumerate(pages):
        joined = k > 0 and pages[k - 1]["last"] is not None and pg["first"] is not None and pg["first"] - pages[k - 1]["last"] <= 2
        if not joined:
            clips.append({"pages": []})
        clips[-1]["pages"].append(k)
    for c in clips:
        first_i = pages[c["pages"][0]]["ix"][0]
        last_i = pages[c["pages"][-1]]["ix"][-1]
        fw, lw = pages[c["pages"][0]]["first"], pages[c["pages"][-1]]["last"]
        before = heard[fw - 1]["e"] if fw else 0
        after = heard[lw + 1]["s"] if lw is not None and lw + 1 < len(heard) else end[last_i] + 2
        c["from"] = round(max(start[first_i] - 0.35, before + 0.05), 2)
        c["to"] = round(min(end[last_i] + 1.0, after - 0.1), 2)

    gap = 1.2
    at = 0.0
    for c in clips:
        c["at"] = round(at, 2)
        at += c["to"] - c["from"] + gap
    clip_of = {k: c for c in clips for k in c["pages"]}
    out = lambda t, k: round(max(0, clip_of[k]["at"] + t - clip_of[k]["from"]), 2)

    result = []
    for k, (p, pg) in enumerate(zip(book["pages"], pages)):
        ix = pg["ix"]
        times = [out(start[i], k) for i in ix]
        if k == 0:
            begin = 0.0
        else:
            prev_end = out(end[pages[k - 1]["ix"][-1]], k - 1) if pages[k - 1]["ix"] else result[-1]["start"]
            first = times[0] if times else clip_of[k]["at"]
            begin = round(max(prev_end + 0.1, first - LEAD), 2) if clip_of[k] is clip_of[k - 1] else clip_of[k]["at"] - 0.5
        result.append({"start": round(begin, 2), "times": times})
    stats = {"tokens": len(tokens), "matched": matched, "firsts_matched": sum(1 for pg in pages if pg["ix"] and heard_ix[pg["ix"][0]] is not None), "pages": len(pages)}
    return result, clips, stats


def cut_audio(src: Path, clips, dest: Path):
    with tempfile.TemporaryDirectory() as tmp:
        parts = []
        for n, c in enumerate(clips):
            part = Path(tmp) / f"{n}.wav"
            d = c["to"] - c["from"]
            subprocess.run(
                [
                    "ffmpeg", "-v", "error", "-y", "-ss", str(c["from"]), "-t", str(d), "-i", str(src),
                    "-ac", "1", "-ar", "44100",
                    "-af", f"afade=t=in:d=0.04,afade=t=out:st={max(0, d - 0.25)}:d=0.25,apad=pad_dur=1.2",
                    str(part),
                ],
                check=True,
            )
            parts.append(part)
        lst = Path(tmp) / "list.txt"
        lst.write_text("".join(f"file '{p}'\n" for p in parts))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-c:a", "libmp3lame", "-b:a", "64k", "-ac", "1", str(dest)], check=True)
    dur = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(dest)], capture_output=True, text=True).stdout
    return round(float(dur), 2)


def picture(src: Path, dest: Path):
    im = Image.open(src)
    if src.suffix.lower() == ".jpg" and im.mode == "RGB":
        shutil.copyfile(src, dest)
    else:
        im.convert("RGB").save(dest, quality=90)
    return im.size


for sp in specs():
    src = INBOX / f"gut{sp['eid']}"
    cover = src / sp["cover"]
    story_pages = parse_potter_html(src, sp["eid"], sp["start_marker"], sp["end_markers"])
    title = {"img": cover, "heading": sp["title"], "text": ["by Beatrix Potter"], "title": True}
    book = {
        "slug": sp["slug"],
        "title": sp["title"],
        "author": sp["author"],
        "cover": cover,
        "blurb": sp["blurb"],
        "audio": INBOX / "audio" / sp["mp3"],
        "words": INBOX / "words" / (Path(sp["mp3"]).stem + ".words.json"),
        "credits": sp["credits"],
        "pages": [title] + story_pages,
    }
    d = OUT / book["slug"]
    if d.exists():
        shutil.rmtree(d)
    d.mkdir(parents=True)
    timing, clips, stats = align(book)
    duration = cut_audio(book["audio"], clips, d / "audio.mp3")
    names = {}
    cw, ch = picture(book["cover"], d / "cover.jpg")
    pages = []
    for k, (p, t) in enumerate(zip(book["pages"], timing)):
        psrc = p["img"]
        if psrc not in names:
            names[psrc] = f"p{len(names) + 1:02d}.jpg"
            picture(psrc, d / names[psrc])
        w, h = Image.open(d / names[psrc]).size
        page = {"img": names[psrc], "w": w, "h": h, "start": t["start"], "times": t["times"]}
        for key in ("heading", "text", "moral", "note", "title", "verse"):
            if p.get(key):
                page[key] = p[key]
        page.setdefault("text", [])
        pages.append(page)
    meta = {k: book[k] for k in ("slug", "title", "author", "blurb", "credits")}
    meta.update({"cover": "cover.jpg", "coverW": cw, "coverH": ch, "audio": "audio.mp3", "duration": duration, "pages": pages})
    (d / "book.json").write_text(json.dumps(meta, ensure_ascii=False, indent="\t"))
    print(
        f"{book['slug']}: {len(pages)} pages, {duration:.0f}s in {len(clips)} piece(s); "
        f"{stats['matched']}/{stats['tokens']} words matched, {stats['firsts_matched']}/{stats['pages']} openings"
    )
