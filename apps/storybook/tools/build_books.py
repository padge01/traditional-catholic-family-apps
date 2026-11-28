"""
Builds static/books/<slug>/ from the downloaded sources: the page pictures, book.json (the text of each page, the
time each page begins in the recording, and the time of every word), and audio.mp3 (the story alone, without
LibriVox's spoken intro and outro).

    python -I tools/build_books.py <downloads> <words> <out>

<downloads> holds gut14838/, gut19994/, gut10607/ (Project Gutenberg's HTML folders) and audio/ (the LibriVox mp3s);
<words> holds the word timestamps from tools/transcribe.py; <out> is static/books.

How the timing works: Whisper heard the recording and gave a time for each word it heard. The book's own words are
matched to those (difflib, word by word), words it misheard are placed between their matched neighbours, and each
word's start is moved to where the sound actually begins (Whisper tends to start a word at the end of the pause
before it). A page begins a moment before its first word is spoken.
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

DL, WORDS, OUT = (Path(a) for a in sys.argv[1:4])
RATE = 16000  # audio is read at this rate to find where words begin
LEAD = 0.45  # a page turns this long before its first word, if the pause before allows


# ---------- the texts ----------


def smart(s: str) -> str:
    """Book quotes and dashes: 'x' becomes ‘x’, "x" becomes “x”, -- becomes —."""
    s = html.unescape(s).replace("--", "—")
    s = re.sub(r"(^|[\s(—])'", r"\1‘", s)
    s = s.replace("'", "’")
    s = re.sub(r'(^|[\s(—])"', r"\1“", s)
    return s.replace('"', "”")


def clean(fragment: str) -> str:
    t = re.sub(r"<span class='pagenum'>.*?</span>", "", fragment, flags=re.S)
    t = re.sub(r"<br\s*/?>", "\x00", t)  # only <br> breaks a line; the source's own line wrapping doesn't
    t = re.sub(r"<[^>]+>", "", t)
    t = re.sub(r"\s+", " ", html.unescape(t).replace("\xa0", " "))
    lines = [ln.strip() for ln in t.split("\x00")]
    return smart("\n".join(ln for ln in lines if ln))


def peter():
    src = DL / "gut14838"
    h = (src / "14838-h.htm").read_text(encoding="utf-8", errors="replace")
    body = h[h.index("<hr") : h.index("THE END")]
    body = body[body.index("<p>") :]
    # A picture comes before the words that go with it, except the very first words, which share the first picture.
    items = re.findall(r'<img src="images/(peter\d+\.jpg)"|<p>(.*?)</p>', body, re.S)
    pages, lead = [], []
    for img, p in items:
        if img:
            pages.append({"img": src / "images" / img, "text": lead})
            lead = []
        elif pages:
            pages[-1]["text"].append(clean(p))
        else:
            lead.append(clean(p))
    title = {"img": src / "images" / "cover.jpg", "heading": "The Tale of Peter Rabbit", "text": ["by Beatrix Potter"], "title": True}
    return {
        "slug": "peter-rabbit",
        "title": "The Tale of Peter Rabbit",
        "author": "Beatrix Potter",
        "cover": src / "images" / "cover.jpg",
        "blurb": "Peter squeezes under Mr. McGregor’s gate, and only just gets home again.",
        "audio": DL / "audio" / "collectionofbeatrixpotterstories_01_potter_128kb.mp3",
        "words": WORDS / "collectionofbeatrixpotterstories_01_potter_128kb.words.json",
        "credits": [
            "Text and pictures: The Tale of Peter Rabbit by Beatrix Potter (Frederick Warne, 1902), from Project Gutenberg ebook #14838.",
            "Reading: Isabelle Brasme, for LibriVox (A Collection of Beatrix Potter Stories, chapter 1). Public domain.",
        ],
        "pages": [title] + pages,
    }


def aesop():
    src = DL / "gut19994"
    h = (src / "19994-h.htm").read_text(encoding="utf-8", errors="replace")

    def fable(anchor: str):
        i = h.index(f'id="{anchor}"')
        j = h.index("<hr", i)
        part = h[i:j]
        paras = [clean(p) for p in re.findall(r"<p>(.*?)</p>", part, re.S)]
        moral = [clean(m) for m in re.findall(r'<p class="center">(.*?)</p>', part, re.S)]
        return [p for p in paras if p], [m for m in moral if m]

    tm, tm_moral = fable("THE_TOWN_MOUSE_AND_THE_COUNTRY_MOUSE")
    fg, fg_moral = fable("THE_FOX_AND_THE_GRAPES")
    img = lambda n: src / "images" / n
    cover = img("i010.jpg")
    pages = [
        {"img": cover, "heading": "The Aesop for Children", "text": ["by Aesop"], "note": "Two fables, with pictures by Milo Winter", "title": True},
        {"img": img("i009_th.jpg"), "heading": "The Town Mouse and the Country Mouse", "text": tm[0:1]},
        {"img": img("i009_th.jpg"), "text": tm[1:2]},
        # The banquet is a long paragraph: the cat's mew begins a page of its own.
        {"img": img("i010.jpg"), "text": [tm[2][: tm[2].index(" But just as")]]},
        {"img": img("i010.jpg"), "text": [tm[2][tm[2].index("But just as") :]]},
        {"img": img("i010.jpg"), "text": tm[3:5], "moral": tm_moral[0]},
        {"img": img("i011_th.jpg"), "heading": "The Fox and the Grapes", "text": fg[0:2]},
        {"img": img("i011_th.jpg"), "text": fg[2:5], "moral": fg_moral[0]},
    ]
    assert len(tm) == 5 and len(fg) == 5, (len(tm), len(fg))
    return {
        "slug": "aesop",
        "title": "The Aesop for Children",
        "author": "Aesop",
        "cover": cover,
        "blurb": "The Town Mouse and the Country Mouse, and The Fox and the Grapes.",
        "audio": DL / "audio" / "theaesopforchildren_03_aesop_128kb.mp3",
        "words": WORDS / "theaesopforchildren_03_aesop_128kb.words.json",
        "credits": [
            "Text and pictures: The Aesop for Children, illustrated by Milo Winter (Rand McNally, 1919), from Project Gutenberg ebook #19994.",
            "Reading: Francis Brown, for LibriVox (The Aesop for Children, section 3). Public domain.",
        ],
        "pages": pages,
    }


def mother_goose():
    src = DL / "gut10607"
    h = (src / "10607-h.htm").read_text(encoding="utf-8", errors="replace")

    def rhyme(n: int):
        i = h.index(f'id="a{n}"')
        part = h[i:]
        t0 = part.index('boldtitle">') + len('boldtitle">')
        t1 = part.index("</div>", t0)
        small = {"a", "an", "and", "the", "of", "in", "on", "to", "for"}
        title = re.sub(r"[A-Za-z’]+", lambda m: m[0].lower() if m.start() and m[0].lower() in small else m[0].capitalize(), clean(part[t0:t1]).lower())
        rest = part[t1 + 6 :]
        end = min(k for k in (rest.find('<div class="poem"'), rest.find("</div>")) if k >= 0)
        body = re.sub(r"<a [^>]*>.*?</a>", "", rest[:end], flags=re.S)
        verses = [clean(v) for v in re.split(r"<br\s*/?>\s*<br\s*/?>", body.strip())]
        return title, [v for v in verses if v]

    picks = [(3, "1_1.jpg"), (4, "2_1.jpg"), (11, "4_1.jpg"), (16, "6_1.jpg"), (20, "7_1.jpg"), (23, "9_1.jpg"), (27, "10_1.jpg"), (32, "14_1.jpg"), (40, "19_1.jpg")]
    cover = src / "images" / "001_1.jpg"
    pages = [{"img": cover, "heading": "The Real Mother Goose", "text": [], "note": "Rhymes with pictures by Blanche Fisher Wright", "title": True}]
    for n, img in picks:
        title, verses = rhyme(n)
        pages.append({"img": src / "images" / img, "heading": title, "text": verses, "verse": True})
    return {
        "slug": "mother-goose",
        "title": "The Real Mother Goose",
        "author": "Blanche Fisher Wright, pictures",
        "cover": cover,
        "blurb": "Nine nursery rhymes, from Rain, Rain to Hush-a-Bye.",
        "audio": DL / "audio" / "mothergoose_01_anonymous_64kb.mp3",
        "words": WORDS / "mothergoose_01_anonymous_64kb.words.json",
        "credits": [
            "Text and pictures: The Real Mother Goose, illustrated by Blanche Fisher Wright (Rand McNally, 1916), from Project Gutenberg ebook #10607.",
            "Reading: Allyson Hester, for LibriVox (The Real Mother Goose, part 1). Public domain.",
        ],
        "pages": pages,
    }


# ---------- tokens and matching ----------


def page_tokens(p) -> list[str]:
    """The words of a page in reading order, split exactly as the app splits them (src/lib/words.ts)."""
    parts = ([p["heading"]] if p.get("heading") else []) + p["text"] + ([p["moral"]] if p.get("moral") else [])
    return [w for part in parts for line in part.split("\n") for w in line.split(" ") if w]


def letters(words: list[str]):
    """The words as one run of letters and digits, for matching, with the word each letter came from."""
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
    """Where the sound of a word actually begins (Whisper often starts a word at the end of the pause before it):
    after the last real pause (a fifth of a second or more) inside the word's span, else at its first sound."""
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
    # Matched letter by letter, so 'Pat-a-cake' still finds 'Patty cake' and 'sand-bank' finds 'sandbank'.
    a, a_owner, _ = letters(tokens)
    b, b_owner, b_place = letters([w["w"] for w in heard])
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    start = [None] * len(tokens)
    end = [None] * len(tokens)
    heard_ix = [None] * len(tokens)
    blocks = [blk for blk in sm.get_matching_blocks() if blk.size >= 3]
    # A few letters matched far from everything around them (a 'the' in a fable we left out) are noise.
    jump = lambda x, y: (y.b - (x.b + x.size)) - (y.a - (x.a + x.size)) > 30
    blocks = [blk for k, blk in enumerate(blocks)
              if blk.size > 8 or not ((k == 0 or jump(blocks[k - 1], blk)) and (k == len(blocks) - 1 or jump(blk, blocks[k + 1])))]
    for blk in blocks:
        for k in range(blk.size):
            ti, wi = a_owner[blk.a + k], b_owner[blk.b + k]
            w = heard[wi]
            t = round(w["s"] + b_place[blk.b + k] * (w["e"] - w["s"]), 2)
            if start[ti] is None:
                start[ti], heard_ix[ti] = t, wi
            if wi - heard_ix[ti] <= 3:  # a stray letter matched far on must not stretch the word
                end[ti] = w["e"]
    matched = sum(s is not None for s in start)

    # Words Whisper didn't hear as written sit between their neighbours, spread by length.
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
        elif start[hi] - end[lo] > 0.6 * (hi - lo) + 1:  # a cut-out stretch lies between: stay by the near side
            start[i] = round(end[lo] + 0.3 * (i - lo), 2) if page_of[lo] == page_of[i] else round(start[hi] - 0.3 * (hi - i), 2)
            end[i] = start[i]
        else:
            f = (i - lo) / (hi - lo)
            start[i] = round(end[lo] + f * (start[hi] - end[lo]), 2)
            end[i] = start[i]

    # The pieces of audio to keep: a run of pages read one after another is one piece; whatever the reader says
    # between pages that isn't on them (LibriVox's intro, 'End of …', fables we left out) is cut.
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

    gap = 1.2  # silence between pieces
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
            begin = round(max(prev_end + 0.1, first - LEAD), 2) if clip_of[k] is clip_of[k - 1] else clip_of[k]["at"] - 0.5  # in the quiet gap before a new piece
        result.append({"start": round(begin, 2), "times": times})
    stats = {"tokens": len(tokens), "matched": matched, "firsts_matched": sum(1 for pg in pages if pg["ix"] and heard_ix[pg["ix"][0]] is not None), "pages": len(pages)}
    return result, clips, stats


def cut_audio(src: Path, clips, dest: Path):
    with tempfile.TemporaryDirectory() as tmp:
        parts = []
        for n, c in enumerate(clips):
            part = Path(tmp) / f"{n}.wav"
            d = c["to"] - c["from"]
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(c["from"]), "-t", str(d), "-i", str(src), "-ac", "1", "-ar", "44100",
                            "-af", f"afade=t=in:d=0.04,afade=t=out:st={max(0, d - 0.25)}:d=0.25,apad=pad_dur=1.2", str(part)], check=True)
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


def build(book):
    # Only the three books built here are ever replaced. Other folders in static/books (added separately) are untouched.
    # elsewhere from the family's own copy) are never touched.
    assert book["slug"] in BUILT, book["slug"]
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
        src = p["img"]
        if src not in names:
            names[src] = f"p{len(names) + 1:02d}.jpg"
            size = picture(src, d / names[src])
        w, h = Image.open(d / names[src]).size
        page = {"img": names[src], "w": w, "h": h, "start": t["start"], "times": t["times"]}
        for key in ("heading", "text", "moral", "note", "title", "verse"):
            if p.get(key):
                page[key] = p[key]
        page.setdefault("text", [])
        pages.append(page)
    meta = {k: book[k] for k in ("slug", "title", "author", "blurb", "credits")}
    meta.update({"cover": "cover.jpg", "coverW": cw, "coverH": ch, "audio": "audio.mp3", "duration": duration, "pages": pages})
    (d / "book.json").write_text(json.dumps(meta, ensure_ascii=False, indent="\t"))
    print(f"{book['slug']}: {len(pages)} pages, {duration:.0f}s of audio in {len(clips)} piece(s); "
          f"{stats['matched']}/{stats['tokens']} words heard as written, {stats['firsts_matched']}/{stats['pages']} page openings")


BUILT = {"peter-rabbit", "aesop", "mother-goose"}
for b in (peter(), aesop(), mother_goose()):
    build(b)
