"""Builds Today's picture for every day: the table the app bundles and the pictures it shows.

    python3 scripts/day-pictures.py            (from apps/oremus)

Reads the family's picture workshop (OREMUS_INBOX, default ~/Developer/oremus-inbox):
    picks/picks-YEAR.json   the picture chosen for each day (pick.py) and the SSPX fast and abstinence days
    library.json            the SSPX Ordo's illuminations: title, caption, artist, book, museum
    notes/all-notes.json    the "Look closely" note written for each picture
    illuminations/ID.jpg    the pictures

Writes:
    src/lib/core/data/dayPictures.json                 the table (in git, bundled with the app)
    OREMUS_MEDIA/art/day/ID.jpg                        the pictures, sized for a TV (media is never in git)

The library names artists, dates, books and museums in French; everything here is put into English,
and the script stops if it meets a name it has no English for, so nothing French reaches the screen.
"""
import json, os, re, sys
from pathlib import Path
from PIL import Image

APP = Path(__file__).resolve().parent.parent
INBOX = Path(os.environ.get('OREMUS_INBOX', Path.home() / 'Developer/oremus-inbox'))
MEDIA = Path(os.environ.get('OREMUS_MEDIA', Path.home() / '.cache/family-tv-media/oremus'))
LONG_SIDE = 1100  # a full-screen picture on a 1080p TV

BOOKS = {
    "Grandes Heures d'Anne de Bretagne": 'Great Hours of Anne of Brittany',
    "Petites Heures d'Anne de Bretagne": 'Little Hours of Anne of Brittany',
    'Livre de prières du cardinal Albert de Brandebourg': 'Prayer Book of Cardinal Albrecht of Brandenburg',
    'Très Riches Heures du duc de Berry': 'Très Riches Heures of the Duke of Berry',
    'Heures de Catherine de Clèves': 'Hours of Catherine of Cleves',
    "Heures d'Arenberg": 'Arenberg Hours',
    "Livre d'heures Spinola": 'Spinola Hours',
    'Heures Spinola': 'Spinola Hours',
    "Heures de Charles d'Angoulême": 'Hours of Charles of Angoulême',
    "Livre d'heures": 'Book of hours',
    'Livre d’heures': 'Book of hours',
    "Livre d'heures (miniature)": 'Book of hours',
    "Livre d'heures (usage de Paris)": 'Book of hours, use of Paris',
    "Livre d'heures (Getty Ms. 48, avec Georges Trubert)": 'Book of hours',
    "Livre d'heures (Getty Ms. 48, avec Georges Trubert ?)": 'Book of hours',
    "Livre d'heures (Getty Ms. 2)": 'Book of hours',
    "Miniature découpée d'un livre d'heures": 'Leaf from a book of hours',
    'Heures de Katherine': 'Katherine Hours',
    "Heures d'Étienne Chevalier": 'Hours of Étienne Chevalier',
    'Heures Crohin-La Fontaine': 'Crohin-La Fontaine Hours',
    'Livre de prières de Charles le Téméraire': 'Prayer Book of Charles the Bold',
    "Heures dites d'Henri VIII": 'Hours of Henry VIII',
    'Livre de prières Rothschild': 'Rothschild Prayer Book',
    'Heures de Simon de Varie': 'Hours of Simon de Varie',
    'Bréviaire de Charles de Neufchâtel (à l’usage de Besançon)': 'Breviary of Charles de Neufchâtel',
    'Vie et miracles de saint Louis (Guillaume de Saint-Pathus)': 'Life and Miracles of Saint Louis',
    'Heures Llangattock': 'Llangattock Hours',
    'Recueil de messes des grandes fêtes': 'Masses for the great feasts',
    'Heures Poncher': 'Poncher Hours',
    "Triptyque : la Vierge à l'Enfant au jardin entre la Nativité et Jésus parmi les docteurs": 'Triptych of the Virgin and Child',
    'Heures de Louis XII': 'Hours of Louis XII',
    "Livre d'heures de François Ier": 'Hours of Francis I',
    'Heures de Bruxelles (Très Belles Heures du duc de Berry)': 'Brussels Hours of the Duke of Berry',
    'Deux miniatures d’un psautier': 'Two leaves from a psalter',
    'Psautier': 'Psalter',
    'Psautier dit de Wenceslas': 'Wenceslaus Psalter',
    'Heures de Bedford': 'Bedford Hours',
}
PLACES = {
    'Los Angeles, J. Paul Getty Museum': 'Los Angeles, J. Paul Getty Museum',
    'Los Angeles, J. Paul Getty Museum (probable)': 'Los Angeles, J. Paul Getty Museum',
    'Paris, Bibliothèque nationale de France': 'Paris, Bibliothèque nationale de France',
    'Paris, Bibliothèque nationale de France, département des Manuscrits': 'Paris, Bibliothèque nationale de France',
    'Chantilly, musée Condé': 'Chantilly, Musée Condé',
    'New York, The Morgan Library & Museum': 'New York, The Morgan Library and Museum',
    'Collection Kerry Stokes (Australie)': 'Kerry Stokes Collection, Australia',
    'Besançon, Bibliothèque municipale': 'Besançon, Bibliothèque municipale',
    'New York, Metropolitan Museum of Art (The Cloisters)': 'New York, The Cloisters',
    'Bruxelles, Bibliothèque royale de Belgique (KBR)': 'Brussels, Royal Library of Belgium',
    'Londres, British Library': 'London, British Library',
    'Minneapolis, Minneapolis Institute of Art': 'Minneapolis Institute of Art',
}
# The family's own saint paintings (media/art): title and painter.
OWN = {
    'saint-agnes.jpg': ('Saint Agnes', 'Andrea del Sarto'),
    'saint-andrew.jpg': ('Saint Andrew the Apostle', 'Bartolomé Esteban Murillo'),
    'saint-immaculate.jpg': ('The Immaculate Conception', 'Bartolomé Esteban Murillo'),
    'saint-lucy.jpg': ('Saint Lucy', 'Francesco del Cossa'),
    'saint-nicholas.jpg': ('Saint Nicholas of Bari', 'Fra Angelico'),
}
# Artists and dates follow a few patterns; applied in order.
PATTERNS = [
    (r'\s*\([^)]*\)', ''),                                     # bracketed asides: (attribué), (et atelier), (selon le Getty)
    (r",? d'après une gravure d'.*$", ''),
    (r'^Attribué à (.+?) et à son atelier$', r'\1 and workshop'),
    (r'^Attribué à ', ''),
    (r'^Atelier d[ue] ', 'Workshop of '),
    (r' ou son atelier$', ' or workshop'),
    (r'Maître d(?:es|u) ', 'Master of the '),
    (r'Maître de la ', 'Master of the '),
    (r'Maître de l’', 'Master of the '),
    (r"Maître d[e’']\s?", 'Master of '),
    (r'Frères de Limbourg', 'Limbourg Brothers'),
    (r'Enlumineurs ganto-brugeois', 'Ghent and Bruges illuminators'),
    (r'Enlumineur flamand anonyme', 'A Flemish illuminator'),
    (r'Livre de prières de Dresde', 'Dresden Prayer Book'),
    (r'premier livre de prières de Maximilien', 'First Prayer Book of Maximilian'),
    (r'Triomphes de Pétrarque', 'Triumphs of Petrarch'),
    (r"Jacques IV d'Écosse", 'James IV of Scotland'),
    (r'Jacques de Luxembourg', 'James of Luxembourg'),
    (r'Catherine de Clèves', 'Catherine of Cleves'),
    (r'Échevinage de Rouen', 'Échevinage of Rouen'),
    (r'Hannibal de Harvard', 'Harvard Hannibal'),
    (r'Bible de Lübeck', 'Lübeck Bible'),
    (r'Heures Llangattock', 'Llangattock Hours'),
    (r'Chronique scandaleuse', 'Chronique scandaleuse'),
    (r'Gérard David', 'Gerard David'),
    (r'Master of Bedford', 'Bedford Master'),
    (r'Master of Egerton', 'Egerton Master'),
    (r'Master of Dunois', 'Dunois Master'),
    (r'^Workshop of (Bedford Master|Master)', r'Workshop of the \1'),
    (r'^vers ', 'about '),
    (r'^début des années (\d+)$', r'early \1s'),
    (r'^années (\d+)$', r'\1s'),
    (r'^fin du XVe siècle$', 'late 15th century'),
    (r'^milieu du XIIIe siècle$', 'mid 13th century'),
    (r'–', '-'),
]
FRENCH = re.compile(r"\b(de la|du|des|d'|d’|vers|années|siècle|Maître|Atelier|Attribué|Frères|Heures|Livre|ou|et|selon|dit)\b|[àâçéèêîôû]", re.I)
ALLOWED = {'Chronique scandaleuse', 'Échevinage', 'Lübeck', 'Master of Guillaume Lambert', 'Dunois Master', 'Pseudo-Jacquemart de Hesdin', 'Jacquemart de Hesdin'}

def english(text, what):
    t = text or ''
    for a, b in PATTERNS:
        t = re.sub(a, b, t)
    t = t.strip()
    rest = t
    for ok in ALLOWED:
        rest = rest.replace(ok, '')
    if FRENCH.search(rest):
        sys.exit(f'No English for this {what}: {text!r} (got {t!r}). Add it to PATTERNS in {Path(__file__).name}.')
    return t

def lookup(table, text, what):
    if not text:
        return ''
    if text not in table:
        sys.exit(f'No English for this {what}: {text!r}. Add it to the table in {Path(__file__).name}.')
    return table[text]

# The library's captions end with a sentence naming the artist, book and date ("Miniature by Simon Bening,
# Prayer Book of ..., Bruges, about 1525-1530."); the lines under the picture's title say that already.
CREDIT = re.compile(r'(?:(?<=[.!?])|(?<=[.!?][”"’]))\s+(?=[A-Z])(?=(?:\S+\s+){0,3}?(?:[Mm]iniature|[Ii]llumination|[Ii]lluminated|[Ii]lluminator|[Ll]eaf|[Ii]nitial|[Pp]ainting|[Ee]ngraving|[Pp]anel|[Ff]olio|[Cc]utting|book of hours|Book of Hours|Hours|Psalter|[Pp]age|Breviary|Prayer Book)\b).*$', re.S)

def scene(caption):
    """What the picture shows: the caption without its closing credit."""
    text = CREDIT.sub('', caption or '').strip()
    if re.search(r'\b1[2-6]\d\d\b|\bMs\.', text):
        sys.exit(f'A caption still names a date or shelfmark after its credit was cut: {text!r}')
    return text

library = {e['id']: e for e in json.loads((INBOX / 'library.json').read_text())['images']}
notes = {n['id']: n['note'] for n in json.loads((INBOX / 'notes/all-notes.json').read_text())}
out_dir = MEDIA / 'art/day'
out_dir.mkdir(parents=True, exist_ok=True)

days, pictures = {}, {}
for path in sorted((INBOX / 'picks').glob('picks-*.json')):
    for p in json.loads(path.read_text()):
        pid = p['picture']
        days[p['date']] = [str(pid), (1 if p['abstinence'] else 0) + (2 if p['fast'] else 0)]
        if str(pid) in pictures:
            continue
        if pid not in notes:
            sys.exit(f'No "Look closely" note for picture {pid!r} ({p["date"]}).')
        if not isinstance(pid, int):
            # One of the family's own saint paintings, already in media/art.
            if pid not in OWN:
                sys.exit(f'No title and painter for {pid!r}. Add it to OWN in {Path(__file__).name}.')
            w, h = Image.open(MEDIA / 'art' / pid).size
            pictures[pid] = {'file': pid, 'title': OWN[pid][0], 'by': OWN[pid][1], 'kept': '', 'caption': '', 'note': notes[pid], 'w': w, 'h': h}
            continue
        e = library[pid]
        out = out_dir / f'{pid}.jpg'
        if not out.exists():
            im = Image.open(INBOX / 'illuminations' / f'{pid}.jpg').convert('RGB')
            im.thumbnail((LONG_SIDE, LONG_SIDE), Image.LANCZOS)
            im.save(out, quality=84, optimize=True, progressive=True)
        w, h = Image.open(out).size
        pictures[str(pid)] = {
            'file': f'day/{pid}.jpg',
            'title': e['title'],
            'by': ', '.join(x for x in [english(e.get('artist'), 'artist'), english(e.get('date'), 'date')] if x),
            'kept': '. '.join(x for x in [lookup(BOOKS, e.get('work'), 'book'), lookup(PLACES, e.get('institution'), 'museum')] if x),
            'caption': scene(e.get('caption')),
            'note': notes[pid],
            'w': w, 'h': h,
        }

table = APP / 'src/lib/core/data/dayPictures.json'
table.write_text(json.dumps({'pictures': pictures, 'days': days}, ensure_ascii=False, separators=(',', ':')) + '\n')
wanted = {p['file'].split('/')[-1] for p in pictures.values() if p['file'].startswith('day/')}
for f in out_dir.iterdir():
    if f.name not in wanted:
        f.unlink()
size = sum(f.stat().st_size for f in out_dir.iterdir())
print(f'{len(days)} days ({min(days)} to {max(days)}), {len(pictures)} pictures, {size // 2**20} MB in {out_dir}, table {table.stat().st_size // 1024} KB')
print('no scene caption:', [p['title'] for p in pictures.values() if not p['caption']])
print('longest note:', max(len(p['note']) for p in pictures.values()), '| longest caption:', max(len(p.get('caption', '')) for p in pictures.values()))
for label, key in [('by', 'by'), ('kept', 'kept')]:
    print(label + ':', sorted({p[key] for p in pictures.values() if p.get(key)}))
