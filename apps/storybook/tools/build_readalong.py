"""
Builds read-along picture books (book.json + audio.mp3 + pictures) from Project Gutenberg HTML and LibriVox audio.

    python3 -I tools/build_readalong.py <src> <words> <out> [slug ...]

<src>   holds gutNNNNN/ (Project Gutenberg HTML folders), pb/ (the LibriVox recordings) and vr/plates/ (Velveteen plates
        scanned from the 1922 Heinemann first edition, NYPL copy on archive.org, cropped by hand).
<words> holds <recording>.words.json from Whisper (Jess's speaches; see transcribe_speaches.py).
<out>   is the books folder (one <slug>/ per book; only the slugs built here are replaced).

Pages: each picture goes with the text that follows it in the source (a run of pictures shares out the text after it,
split where the next picture's caption is quoted, else evenly); 'facing' books (Johnny Town-Mouse) give the first of a
pair of pictures the text before it; 'table' books (Two Bad Mice) take each table row as a page. Long pages are split at
sentences (about 75 words a page) and repeat the picture. Word times: as tools/build_books.py (difflib over letters,
onsets moved to where each word's sound begins, LibriVox's intro and outro cut).
"""

import difflib
import html as H
import itertools
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image

SRC, WORDS, OUT = (Path(a) for a in sys.argv[1:4])
ONLY = set(sys.argv[4:])
RATE = 16000
LEAD = 0.45
PAGE_WORDS = 75
MAX_EDGE = 960

# ---------- text ----------


def smart(s: str) -> str:
    s = s.replace("--", "—")
    s = re.sub(r"(^|[\s(—\[])'", r"\1‘", s)
    s = s.replace("'", "’")
    s = re.sub(r'(^|[\s(—\[])"', r"\1“", s)
    return s.replace('"', "”")


def linear(h: str, names: set[str] = frozenset()):
    """HTML -> [('img', src) | ('p', text) | ('row', '')] in reading order. <br> keeps a line break."""
    h = h[h.find("<body") :]
    h = re.sub(r"<span[^>]*class=[\"']pagenum[\"'][^>]*>.*?</span>", " ", h, flags=re.S | re.I)
    h = re.sub(r"<!--.*?-->", " ", h, flags=re.S)
    h = re.sub(r"<(div|p)[^>]*drop-?cap[^>]*>", lambda m: m.group(0) + "\x04", h, flags=re.I)
    # a linked full-size picture beats its thumbnail
    h = re.sub(r"<a[^>]*href=[\"'](?:\./)?(images/[^\"']+\.(?:jpg|png))[\"'][^>]*>\s*<img[^>]*>\s*</a>", lambda m: f"\x02\x01{m.group(1)}\x02", h, flags=re.I)
    h = re.sub(r"<img[^>]*?src=[\"'](?:\./)?([^\"']+)[\"'][^>]*>", lambda m: f"\x02\x01{m.group(1)}\x02", h, flags=re.I)
    h = re.sub(r"</tr>", "\x02\x05\x02", h, flags=re.I)
    h = re.sub(r"<br\s*/?>", "\x03", h, flags=re.I)
    h = re.sub(r"</?(p|div|h\d|td|tr|table|li|blockquote|center)\b[^>]*>", "\x02", h, flags=re.I)
    h = re.sub(r"<[^>]+>", " ", h)
    h = H.unescape(h).replace("\xa0", " ")
    out = []
    for blk in h.split("\x02"):
        if blk.startswith("\x01"):
            out.append(("img", blk[1:].strip()))
            continue
        if blk.strip() == "\x05":
            out.append(("row", ""))
            continue
        drop = "\x04" in blk
        lines = [" ".join(ln.replace("\x04", "").split()) for ln in blk.split("\x03")]
        t = "\n".join(ln for ln in lines if ln)
        if not t or re.fullmatch(r"[\[\]\dPg.\s]*", t):
            continue
        if drop:  # 'TOM THUMB went' / 'HERE was once' -> 'Tom Thumb went'
            ws = t.split(" ")
            for k in range(min(3, len(ws))):
                if len(ws[k]) > 1 and ws[k].isupper():
                    low = ws[k].lower()
                    ws[k] = low.capitalize() if k == 0 or low.capitalize() in names else low
            t = " ".join(ws)
        out.append(("p", smart(t)))
    return out


def words(t: str) -> int:
    return len(t.split())


def sentences(p: str) -> list[str]:
    """A paragraph cut after . ! ? (and any closing quote) followed by a capital or opening quote."""
    parts = re.split(r"(?:(?<=[.!?])|(?<=[.!?][”’]))\s+(?=[“‘A-Z])", p)
    return [s for s in parts if s]


def paginate(paras: list[str], limit=PAGE_WORDS) -> list[list[str]]:
    """Paragraphs into pages of about `limit` words; a long paragraph is cut at sentences."""
    units = []
    for p in paras:
        if words(p) <= limit or "\n" in p:
            units.append(p)
            continue
        chunk = []
        for s in sentences(p):
            if chunk and words(" ".join(chunk + [s])) > limit:
                units.append(" ".join(chunk))
                chunk = []
            chunk.append(s)
        if chunk:
            units.append(" ".join(chunk))
    pages, cur = [], []
    for u in units:
        if cur and words(" ".join(cur + [u])) > limit:
            pages.append(cur)
            cur = []
        cur.append(u)
    if cur:
        pages.append(cur)
    # don't leave a tiny last page
    if len(pages) > 1 and words(" ".join(pages[-1])) < 18 and words(" ".join(pages[-2] + pages[-1])) <= limit * 1.35:
        last = pages.pop()
        pages[-1] = pages[-1] + last
    return pages


def norm(s: str) -> str:
    return re.sub(r"[^a-z ]", "", s.lower().replace("—", " ").replace("-", " "))


def share(paras: list[str], imgs: list[tuple[str, str]]) -> list[list[str]]:
    """Share the text after a run of pictures among them: at the sentence quoted by a picture's caption, else evenly."""
    k = len(imgs)
    if k == 1:
        return [paras]
    units = [(s, i) for i, p in enumerate(paras) for s in ([p] if "\n" in p else sentences(p))]
    cuts = []
    for img, alt in imgs[1:]:
        a = norm(alt).split()
        hit = None
        if len(a) >= 3:
            for j, (s, _) in enumerate(units):
                if j > (cuts[-1] if cuts else 0) and norm(s).split()[: min(4, len(a))] == a[: min(4, len(a))]:
                    hit = j
                    break
        cuts.append(hit)
    total = sum(words(s) for s, _ in units)
    acc = np.cumsum([words(s) for s, _ in units])
    for n, c in enumerate(cuts):
        if c is None:
            target = total * (n + 1) / k
            lo = (cuts[n - 1] if n else 0) + 1
            cands = range(lo, len(units))
            # prefer a paragraph boundary near the target
            cuts[n] = min(cands, key=lambda j: abs(acc[j - 1] - target) * (0.6 if units[j][1] != units[j - 1][1] else 1.0)) if cands else len(units)
    bounds = [0] + cuts + [len(units)]
    out = []
    for a, b in zip(bounds, bounds[1:]):
        grp, cur, last = [], [], None
        for s, i in units[a:b]:
            if last is not None and i != last:
                grp.append(" ".join(cur))
                cur = []
            cur.append(s)
            last = i
        if cur:
            grp.append(" ".join(cur))
        out.append(grp)
    return out


def alts(html_text: str) -> dict[str, str]:
    m = {}
    for a in re.finditer(r"<img([^>]*)>", html_text, re.I):
        src = re.search(r"src=[\"'](?:\./)?([^\"']+)", a.group(1))
        alt = re.search(r"alt=[\"']([^\"']*)", a.group(1))
        if src:
            s = src.group(1)
            m[s] = H.unescape(alt.group(1)) if alt else ""
            m[s.replace("-tb.", ".")] = m[s]
    return m


def story(sp) -> list[dict]:
    """The story's pages (img + paragraphs), before pagination."""
    d = SRC / f"gut{sp['pg']}" / f"{sp['pg']}-h"
    raw = (d / f"{sp['pg']}-h.htm").read_text(encoding="utf-8", errors="replace")
    alt = alts(raw)
    toks = linear(raw, set(sp.get("names", [])))
    i0 = next(i for i, (k, v) in enumerate(toks) if sp["start"] in v)
    i1 = next(i for i, (k, v) in enumerate(toks) if i > i0 and k == "p" and sp["end"] in v)
    toks = [(k, v) for k, v in toks[i0:i1 + 1] if not (k == "p" and (v.strip() in sp.get("drop", ()) or v.upper() == "THE END"))]
    for a, b in sp.get("fix", {}).items():
        toks = [(k, v.replace(a, b)) for k, v in toks]
    img = lambda v: sp.get("swap", {}).get(v.split("/")[-1], d / v)
    mode = sp.get("mode", "follow")
    pages = []
    if mode == "table":
        cur = {"imgs": [], "text": []}
        for k, v in toks:
            if k == "img":
                cur["imgs"].append(v)
            elif k == "p":
                cur["text"].append(v)
            elif k == "row" and (cur["imgs"] or cur["text"]):
                pages.append({"img": img(cur["imgs"][0]) if cur["imgs"] else None, "text": cur["text"]})
                cur = {"imgs": [], "text": []}
        if cur["imgs"] or cur["text"]:
            pages.append({"img": img(cur["imgs"][0]) if cur["imgs"] else None, "text": cur["text"]})
        for n, p in enumerate(pages):  # a row without a picture keeps the last one
            if p["img"] is None:
                p["img"] = pages[n - 1]["img"]
        return [p for p in pages if p["text"]]
    toks = [(k, v) for k, v in toks if k != "row"]
    # runs: [imgs..., paras...]
    runs, lead = [], []
    for k, v in toks:
        if k == "img":
            if not runs or runs[-1]["paras"]:
                runs.append({"imgs": [], "paras": []})
            runs[-1]["imgs"].append((v, alt.get(v, "")))
        elif runs:
            runs[-1]["paras"].append(v)
        else:
            lead.append(v)
    if lead:
        runs[0]["paras"] = lead + runs[0]["paras"]
    if mode == "facing":
        # Pictures come in pairs with the text between pairs: the text after a pair is shared between the pair's
        # second picture and the next pair's first (each picture faces one page of text).
        text = {}
        for n, r in enumerate(runs):
            owners = [(n, len(r["imgs"]) - 1)]
            if n + 1 < len(runs) and len(runs[n + 1]["imgs"]) >= 2:
                owners.append((n + 1, 0))
            parts = share(r["paras"], [r["imgs"][-1]] + ([runs[n + 1]["imgs"][0]] if len(owners) == 2 else []))
            for o, t in zip(owners, parts):
                text.setdefault(o, []).extend(t)
        for n, r in enumerate(runs):
            pages += [{"img": img(im[0]), "text": text.get((n, k), [])} for k, im in enumerate(r["imgs"])]
    else:
        for r in runs:
            pages += [{"img": img(im[0]), "text": t} for im, t in zip(r["imgs"], share(r["paras"], r["imgs"]))]
    return [p for p in pages if p["text"]]  # a picture left without words of its own is dropped


# ---------- the books ----------

POTTER_CREDIT = "Reading: {r}, for LibriVox (The Tale of Peter Rabbit and Others, section {s}). Public domain."
LV = "pb/potter/peterrabbitandothertales_{:02d}_potter.mp3"


def specs():
    return [
        {
            "slug": "tailor-of-gloucester", "title": "The Tailor of Gloucester", "author": "Beatrix Potter", "pg": "14868",
            "cover": "images/cover_final.jpg", "start": "images/4.jpg", "end": "made by little mice", "mode": "follow",
            "drop": ["THE TAILOR OF GLOUCESTER"], "fix": {"small— so": "small—so", "neat— so": "neat—so"},
            "blurb": "A poor old tailor falls ill before Christmas, and the little mice of Gloucester finish the Mayor’s coat.",
            "audio": [LV.format(18)],
            "credits": ["Text and pictures: The Tailor of Gloucester by Beatrix Potter (Frederick Warne, 1903), from Project Gutenberg ebook #14868.",
                        POTTER_CREDIT.format(r="Alan Mapstone", s=18)],
        },
        {
            "slug": "two-bad-mice", "title": "The Tale of Two Bad Mice", "author": "Beatrix Potter", "pg": "45264",
            "cover": "images/cover.jpg", "start": "images/illus19.jpg", "end": "very early every morning", "mode": "table",
            "names": ["Tom", "Thumb", "Hunca", "Munca", "Lucinda", "Jane"], "drop": ["PRINTED BY"],
            "blurb": "Tom Thumb and Hunca Munca find the dolls’ house empty, and the dinner on the table is made of plaster.",
            "audio": [LV.format(8)],
            "credits": ["Text and pictures: The Tale of Two Bad Mice by Beatrix Potter (Frederick Warne, 1904), from Project Gutenberg ebook #45264.",
                        POTTER_CREDIT.format(r="Nan Dodge", s=8)],
        },
        {
            "slug": "mrs-tittlemouse", "title": "The Tale of Mrs. Tittlemouse", "author": "Beatrix Potter", "pg": "17089",
            "cover": "images/cover.jpg", "start": "images/08.jpg", "end": "THE END", "mode": "table",
            "fix": {"Mrs. tittlemouse": "Mrs. Tittlemouse", "Zizz , Wizz": "Zizz, Wizz"},
            "blurb": "Tidy Mrs. Tittlemouse sweeps her house under the hedge, until Mr. Jackson comes to call.",
            "audio": [LV.format(11)],
            "credits": ["Text and pictures: The Tale of Mrs. Tittlemouse by Beatrix Potter (Frederick Warne, 1910), from Project Gutenberg ebook #17089.",
                        POTTER_CREDIT.format(r="Ree Evans", s=11)],
        },
        {
            "slug": "johnny-town-mouse", "title": "The Tale of Johnny Town-Mouse", "author": "Beatrix Potter", "pg": "15284",
            "cover": "images/cover.jpg", "start": "images/town02.jpg", "end": "I prefer to live in the country", "mode": "facing",
            "blurb": "Timmy Willie rides to town by mistake in a hamper, and finds that one place suits one person, another place suits another.",
            "audio": [LV.format(9)],
            "credits": ["Text and pictures: The Tale of Johnny Town-Mouse by Beatrix Potter (Frederick Warne, 1918), from Project Gutenberg ebook #15284.",
                        POTTER_CREDIT.format(r="Adrian Stephens", s=9)],
        },
        {
            "slug": "velveteen-rabbit", "title": "The Velveteen Rabbit", "author": "Margery Williams", "pg": "11757",
            "cover": SRC / "vr/plates/cover.jpg", "start": "HERE was once", "end": "first helped him to be Real", "mode": "follow",
            "fix": {"HERE was once": "There was once", "“ That? “": "“That?”"},
            "drop": ["Christmas Morning", "The Skin Horse Tells His Story", "Spring Time", "Summer Days", "Anxious Times", "The Fairy Flower", "At Last! At Last!"],
            "swap": {n + ".jpg": SRC / f"vr/plates/{p}.jpg" for n, p in
                     [("christmas", "christmas"), ("horse", "horse"), ("spring", "spring"), ("summer", "summer"), ("anxious", "anxious"), ("fairy", "fairy"), ("last", "atlast")]},
            "byline": "by Margery Williams, with pictures by William Nicholson",
            "blurb": "A toy rabbit learns from the old Skin Horse how toys become Real.",
            "audio": ["pb/velveteen/the_velveteen_rabbit_williams.mp3"],
            "credits": ["Text: The Velveteen Rabbit by Margery Williams (1922), from Project Gutenberg ebook #11757. Pictures: William Nicholson, from the 1922 first edition (New York Public Library copy, Internet Archive).",
                        "Reading: Marlo Dianne, for LibriVox. Public domain."],
        },
    ]


CGV_POEMS = [  # (anchor id in #25609, title, picture)
    ("BED_IN_SUMMER", "Bed in Summer", "illus020.jpg"),
    ("RAIN", "Rain", "img023b_th.png"),
    ("FOREIGN_LANDS", "Foreign Lands", "illus027.jpg"),
    ("WINDY_NIGHTS", "Windy Nights", "img026a_th.png"),
    ("WHERE_GO_THE_BOATS", "Where Go the Boats?", "img034_th.png"),
    ("THE_LAND_OF_COUNTERPANE", "The Land of Counterpane", "illus037.jpg"),
    ("THE_LAND_OF_NOD", "The Land of Nod", "img040_th.png"),
    ("MY_SHADOW", "My Shadow", "illus041.jpg"),
    ("ESCAPE_AT_BEDTIME", "Escape at Bedtime", "img046_th.png"),
    ("THE_COW", "The Cow", "img048a_th.png"),
    ("THE_WIND", "The Wind", "img050_th.png"),
    ("THE_LAMPLIGHTER", "The Lamplighter", "img060_th.png"),
    ("THE_MOON", "The Moon", "img063a_th.png"),
    ("THE_SWING", "The Swing", "img064_th.png"),
    ("TIME_TO_RISE", "Time to Rise", "img065_th.png"),
    ("THE_HAYLOFT", "The Hayloft", "illus073.jpg"),
    ("GOOD_NIGHT", "Good-Night", "illus077.jpg"),
    ("PICTURE-BOOKS_IN_WINTER", "Picture-Books in Winter", "illus093.jpg"),
    ("THE_FLOWERS", "The Flowers", "illus117.jpg"),
]


def cgv():
    d = SRC / "gut25609/25609-h"
    raw = (d / "25609-h.htm").read_text(encoding="utf-8", errors="replace")
    pages = []
    for anchor, title, pic in CGV_POEMS:
        if anchor == "GOOD_NIGHT":
            i = raw.index("<i>1. Good-night</i>")
            j = raw.index("<i>2. ", i)
        else:
            i = raw.index(f'id="{anchor}"')
            j = raw.index("<h2", i)
        # a poem that runs over a page break is in several poem divs: take every stanza up to the next heading
        stanzas = re.findall(r'<div class="stanza">(.*?)</div>', raw[i:j], re.S)
        verses = []
        for st in stanzas:
            lines = [" ".join(H.unescape(re.sub(r"<[^>]+>", "", ln)).split()) for ln in re.split(r"<br\s*/?>", st)]
            verses.append(smart("\n".join(ln for ln in lines if ln)))
        pages.append({"img": d / "images" / pic, "heading": title, "text": [v for v in verses if v], "verse": True})
    return {
        "slug": "childs-garden-of-verses", "title": "A Child’s Garden of Verses", "author": "Robert Louis Stevenson",
        "cover": d / "images/cover.jpg", "byline": "by Robert Louis Stevenson",
        "blurb": "Nineteen best-loved poems, from Bed in Summer to Good-Night, with Jessie Willcox Smith’s pictures.",
        "audio": [f"pb/cgv/childsgardenofverses_{n}_stevenson.mp3" for n in range(1, 8)],
        "credits": ["Text and pictures: A Child’s Garden of Verses by Robert Louis Stevenson, illustrated by Jessie Willcox Smith (Scribner, 1905), from Project Gutenberg ebook #25609.",
                    "Reading: MichaelMaggs, for LibriVox (A Child’s Garden of Verses, version 4). Public domain."],
        "pages": pages,
    }


# ---------- timing (as tools/build_books.py) ----------


def page_tokens(p) -> list[str]:
    parts = ([p["heading"]] if p.get("heading") else []) + p["text"] + ([p["moral"]] if p.get("moral") else [])
    return [w for part in parts for line in part.split("\n") for w in line.split(" ") if w]


def letters(ws: list[str]):
    seq, owner, place = [], [], []
    for i, w in enumerate(ws):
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


def speech_before(t: float, env) -> float:
    """End of the last sound before the silence that precedes time t (0 if none)."""
    db, thr, hop = env
    i, stop = int(t / hop) - 1, max(0, int((t - 0.15) / hop))
    while i > stop and db[i] > thr:  # step back over the word's own attack if t landed a little late
        i -= 1
    while i > 0 and db[i] <= thr:
        i -= 1
    return (i + 1) * hop if i > 0 else 0.0


def speech_after(t: float, env) -> float:
    """Start of the next sound after the silence that follows time t (the word ending near t is let finish, up to 0.4s)."""
    db, thr, hop = env
    i, stop = int(t / hop), min(len(db), int((t + 0.4) / hop))
    while i < stop and db[i] > thr:
        i += 1
    while i < len(db) and db[i] <= thr:
        i += 1
    return i * hop


def align(book, audio: Path, heard):
    env = loudness(load_audio(audio))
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
    start, end, heard_ix = [None] * len(tokens), [None] * len(tokens), [None] * len(tokens)
    blocks = [blk for blk in sm.get_matching_blocks() if blk.size >= 3]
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
            if wi - heard_ix[ti] <= 3:
                end[ti] = w["e"]
    # A short heading can latch onto similar words in an unrelated poem read just before it ("The Wind" -> "The world is
    # so full..."): if it sits well before its own page's text, match it again in the few seconds just before that text.
    first_tok = 0
    for p in book["pages"]:
        n_head, n_all = len(p["heading"].split()) if p.get("heading") else 0, len(page_tokens(p))
        hs, b0 = list(range(first_tok, first_tok + n_head)), first_tok + n_head
        first_tok += n_all
        if not hs or b0 >= first_tok or start[b0] is None or all(start[i] is None for i in hs):
            continue
        if start[b0] - max(start[i] for i in hs if start[i] is not None) <= 5:
            continue
        for i in hs:
            start[i] = end[i] = heard_ix[i] = None
        near = [wi for wi, w in enumerate(heard) if start[b0] - 8 <= w["s"] < start[b0]]
        if not near:
            continue
        ha, ha_owner, _ = letters([tokens[i] for i in hs])
        hb, hb_owner, hb_place = letters([heard[wi]["w"] for wi in near])
        for blk in difflib.SequenceMatcher(None, ha, hb, autojunk=False).get_matching_blocks():
            if blk.size < 3:
                continue
            for q in range(blk.size):
                ti, wi = hs[ha_owner[blk.a + q]], near[hb_owner[blk.b + q]]
                w = heard[wi]
                if start[ti] is None:
                    start[ti], heard_ix[ti] = round(w["s"] + hb_place[blk.b + q] * (w["e"] - w["s"]), 2), wi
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
        # Whisper leaves LibriVox's spoken boilerplate untranscribed, so a long silence in the heard words can hide it: never join across one
        joined = (k > 0 and pages[k - 1]["last"] is not None and pg["first"] is not None and pg["first"] - pages[k - 1]["last"] <= 2
                  and heard[pg["first"]]["s"] - heard[pages[k - 1]["last"]]["e"] <= 3.0)
        if not joined:
            clips.append({"pages": []})
        clips[-1]["pages"].append(k)
    for c in clips:
        first_i = pages[c["pages"][0]]["ix"][0]
        last_i = pages[c["pages"][-1]]["ix"][-1]
        fw, lw = pages[c["pages"][0]]["first"], pages[c["pages"][-1]]["last"]
        before = heard[fw - 1]["e"] if fw else 0
        after = heard[lw + 1]["s"] if lw is not None and lw + 1 < len(heard) else end[last_i] + 2
        c["from"] = round(max(start[first_i] - 0.35, before + 0.05, speech_before(start[first_i], env) + 0.05), 2)
        c["to"] = round(min(end[last_i] + 1.0, after - 0.1, speech_after(end[last_i], env) - 0.08), 2)
    gap, at = 1.2, 0.0
    for c in clips:
        c["at"] = round(at, 2)
        at += c["to"] - c["from"] + gap
    clip_of = {k: c for c in clips for k in c["pages"]}
    out = lambda t, k: round(max(0, clip_of[k]["at"] + t - clip_of[k]["from"]), 2)
    result = []
    for k, pg in enumerate(pages):
        times = list(itertools.accumulate((out(start[i], k) for i in pg["ix"]), max))
        if k == 0:
            begin = 0.0
        else:
            prev_end = out(end[pages[k - 1]["ix"][-1]], k - 1) if pages[k - 1]["ix"] else result[-1]["start"]
            first = times[0] if times else clip_of[k]["at"]
            begin = round(max(prev_end + 0.1, first - LEAD), 2) if clip_of[k] is clip_of[k - 1] else round(clip_of[k]["at"] - 0.5, 2)
        begin = max(0.0, begin)
        result.append({"start": begin, "times": [max(x, begin) for x in times]})
    stats = {"tokens": len(tokens), "matched": matched, "firsts": sum(1 for pg in pages if pg["ix"] and heard_ix[pg["ix"][0]] is not None), "pages": len(pages)}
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
        joined = Path(tmp) / "all.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", str(joined)], check=True)
        # one steady gain for the whole book (no compression, so word times don't move): about -20 LUFS
        m = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(joined), "-af", "loudnorm=I=-20:TP=-2:print_format=json", "-f", "null", "-"],
                           capture_output=True, text=True).stderr
        meas = json.loads(m[m.rindex("{") : m.rindex("}") + 1])
        gain = max(-12.0, min(12.0, -20 - float(meas["input_i"])))
        gain = min(gain, -1.5 - float(meas["input_tp"]))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(joined), "-af", f"volume={gain:.2f}dB", "-c:a", "libmp3lame", "-b:a", "64k", "-ac", "1", str(dest)], check=True)
    dur = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(dest)], capture_output=True, text=True).stdout
    return round(float(dur), 2)


def picture(src: Path, dest: Path):
    im = Image.open(src)
    if im.mode in ("P", "LA", "RGBA"):
        bg = Image.new("RGB", im.size, "white")
        rgba = im.convert("RGBA")
        bg.paste(rgba, mask=rgba.split()[-1])
        im = bg
    im = im.convert("RGB")
    if max(im.size) > MAX_EDGE:
        s = MAX_EDGE / max(im.size)
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    im.save(dest, "JPEG", quality=85, optimize=True, progressive=False)
    return im.size


def source_audio(book, tmp: Path):
    """One recording (several are joined end to end) and its heard words on the same clock."""
    files = [SRC / a for a in book["audio"]]
    heard, offset, parts = [], 0.0, []
    for n, f in enumerate(files):
        ws = json.loads((WORDS / (f.stem + ".words.json")).read_text())["words"]
        dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)], capture_output=True, text=True).stdout)
        # <stem>.edges.json (from the LibriVox edge scan) gives where the reading proper starts and ends: the spoken
        # "This is a LibriVox recording..." intro and "End of ... / Recording by ..." outro are cut before aligning
        # ("spans" keeps several pieces, e.g. a title the reader speaks before the boilerplate)
        edges = WORDS / (f.stem + ".edges.json")
        e = json.loads(edges.read_text()) if edges.exists() else {}
        spans = e.get("spans") or [[e.get("start", 0.0), e.get("end", dur)]]
        for m, (a, b) in enumerate(spans):
            part = tmp / f"src{n}_{m}.wav"
            pad = 0.5 if len(spans) > 1 else 0.0
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-t", f"{b - a:.3f}", "-i", str(f), "-ac", "1", "-ar", "44100",
                            "-af", f"apad=pad_dur={pad}", str(part)], check=True)
            parts.append(part)
            heard += [{**w, "s": round(w["s"] - a + offset, 2), "e": round(min(w["e"], b) - a + offset, 2)} for w in ws if w["s"] >= a - 0.05 and w["s"] < b]
            offset += b - a + pad
    joined = tmp / "joined.wav"
    lst = tmp / "src.txt"
    lst.write_text("".join(f"file '{p}'\n" for p in parts))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", str(joined)], check=True)
    return joined, heard


def build(book):
    d = OUT / book["slug"]
    stage = OUT / f".{book['slug']}.tmp"
    if stage.exists():
        shutil.rmtree(stage)
    stage.mkdir(parents=True)
    with tempfile.TemporaryDirectory() as tmp:
        audio, heard = source_audio(book, Path(tmp))
        timing, clips, stats = align(book, audio, heard)
        duration = cut_audio(audio, clips, stage / "audio.mp3")
    names = {}
    cw, ch = picture(book["cover"], stage / "cover.jpg")
    pages = []
    for p, t in zip(book["pages"], timing):
        src = p["img"]
        if src not in names:
            names[src] = f"p{len(names) + 1:02d}.jpg"
            picture(src, stage / names[src])
        w, h = Image.open(stage / names[src]).size
        page = {"img": names[src], "w": w, "h": h, "start": t["start"], "times": t["times"]}
        for key in ("heading", "text", "moral", "note", "title", "verse"):
            if p.get(key):
                page[key] = p[key]
        page.setdefault("text", [])
        pages.append(page)
    meta = {k: book[k] for k in ("slug", "title", "author", "blurb", "credits")}
    meta.update({"cover": "cover.jpg", "coverW": cw, "coverH": ch, "audio": "audio.mp3", "duration": duration, "pages": pages})
    (stage / "book.json").write_text(json.dumps(meta, ensure_ascii=False, indent="\t"))
    if d.exists():
        shutil.rmtree(d)
    stage.rename(d)
    print(f"{book['slug']}: {len(pages)} pages, {duration:.0f}s in {len(clips)} piece(s); "
          f"{stats['matched']}/{stats['tokens']} words matched, {stats['firsts']}/{stats['pages']} page openings", flush=True)


def potter_book(sp):
    d = SRC / f"gut{sp['pg']}" / f"{sp['pg']}-h"
    cover = sp["cover"] if isinstance(sp["cover"], Path) else d / sp["cover"]
    pages = []
    for p in story(sp):
        for chunk in paginate(p["text"]):
            pages.append({"img": p["img"], "text": chunk})
    title = {"img": cover, "heading": sp["title"], "text": [sp.get("byline", f"by {sp['author']}")], "title": True}
    return {**{k: sp[k] for k in ("slug", "title", "author", "blurb", "credits", "audio")}, "cover": cover, "pages": [title] + pages}


if __name__ == "__main__":
    DRY = "--dry" in ONLY  # print the pages, build nothing
    ONLY.discard("--dry")
    books = [potter_book(sp) for sp in specs() if not ONLY or sp["slug"] in ONLY]
    if not ONLY or "childs-garden-of-verses" in ONLY:
        c = cgv()
        c["pages"] = [{"img": c["cover"], "heading": c["title"], "text": [c["byline"]], "title": True}] + c["pages"]
        books.append(c)
    for b in books:
        if DRY:
            print(f"===== {b['slug']}: {len(b['pages'])} pages")
            for p in b["pages"]:
                t = " / ".join(p["text"]).replace("\n", " | ")
                print(f"  {Path(p['img']).name:16s} {len(page_tokens(p)):3d}w  {p.get('heading', '')[:24]:24s} {t[:80]} … {t[-50:]}")
        else:
            build(b)
