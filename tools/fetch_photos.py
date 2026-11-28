"""Fetch one free photo per trail from Wikimedia Commons.

For every trail in data/trails.js it searches Commons (trail name, then the
start/end place, then area fallbacks), keeps only CC0 / Public domain / CC BY /
CC BY-SA files, downloads a ~900 px JPEG into img/trails/<id>.jpg and writes
data/photos.js (window.PHOTOS). Photos that only show the area get area:true.
A photo is reused for at most 2 trails. Prints trails without any photo.
Run from the repo root:  python -I tools/fetch_photos.py
"""
import io, json, os, re, subprocess, time, unicodedata, urllib.parse, urllib.request
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = 'https://commons.wikimedia.org/w/api.php'
UA = {'User-Agent': 'madeira-trail-tales/1.0 (amanda.tobin@inpropia.com)'}
OK_LICENCE = re.compile(r'^(CC0|Public domain|PD\b|CC BY(-SA)? \d(\.\d)?)', re.I)
BAD_TITLE = re.compile(r'\b(map|mapa|logo|flag|bandeira|coat of arms|diagram|plan|sign|panel|poster|stamp|cartaz|church|igreja|capela|chapel|cats?|dogs?|romaria|grupo|restaurant|pico forte|museum|statue|interior|festa|echium|flower|bird|lizard|insect|lichen)\b|tafel|tafel|medi.{1,3}o de|c\. 1[0-9]{3}', re.I)
MAX_USES = 2
# Files checked by eye and rejected (crowds, towns, streets, close-ups of pebbles...).
BLOCK = re.compile(r'Porto Moniz|Casa de Abrigo \(DTM\)|Vereda de Beira Mar|Janela \(Madeira, Portugal\)|Porto Santo 2011 147|Barragem do Pico da Urze|at night', re.I)

def norm(s):
    return unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()

# Area fallbacks: (search text, regex that must match title/description/categories)
AREAS = {
    'rabacal': [('Levada Rabaçal Madeira', 'rabacal'), ('Levada do Alecrim Madeira', 'levada'), ('Levada Madeira walk', 'levada'), ('Paul da Serra Madeira', 'paul da serra')],
    'peaks': [('Pico Ruivo Madeira', 'pico ruivo'), ('Pico do Arieiro Madeira', 'arieiro'), ('Madeira mountain landscape peaks', 'madeira'), ('Achada do Teixeira', 'teixeira')],
    'laurisilva': [('Laurisilva Madeira', 'laurisilva'), ('Fanal Madeira laurisilva trees', 'fanal'), ('Madeira laurel forest', 'laurel')],
    'north': [('Madeira north coast landscape', 'madeira'), ('Ribeira da Janela', 'janela'), ('Seixal Madeira', 'seixal')],
    'south': [('Paul do Mar Madeira', 'paul do mar'), ('Jardim do Mar Madeira', 'jardim do mar'), ('Madeira south coast cliffs', 'madeira'), ('Prazeres Madeira', 'prazeres')],
    'east': [('Ponta de São Lourenço', 'lourenco'), ('Queimadas Madeira', 'queimadas'), ('Caldeirão Verde levada', 'caldeirao verde')],
    'ps': [('Porto Santo beach', 'porto santo'), ('Pico do Castelo Porto Santo', 'porto santo'), ('Porto Santo island landscape', 'porto santo')],
}
# Trail-specific searches: id -> (searches, area key). Search tuples are (text, required regex).
S = {
 'pr-1': ([('Vereda do Areeiro', 'arieiro|areeiro'), ('Pico do Arieiro Pico Ruivo trail', 'arieiro|areeiro')], 'peaks'),
 'pr-1-1': ([('Casa de Abrigo Pico Ruivo', 'pico ruivo|abrigo'), ('Ilha Madeira Pico Ruivo trail', 'pico ruivo')], 'peaks'),
 'pr-1-2': ([('Achada do Teixeira Pico Ruivo', 'teixeira')], 'peaks'),
 'pr-1-3': ([('Encumeada Pico Ruivo trail', 'encumeada'), ('Encumeada Madeira', 'encumeada')], 'peaks'),
 'pr-2': ([('Curral das Freiras', 'curral'), ('Lombo do Urzal', 'urzal')], 'peaks'),
 'pr-3': ([('Vereda do Burro Madeira', 'burro'), ('Ribeira das Cales', 'cales')], 'peaks'),
 'pr-3-1': ([('Caminho Real do Monte', 'caminho real')], 'peaks'),
 'pr-4': ([('Levada do Barreiro Madeira', 'barreiro'), ('Poço da Neve Madeira', 'neve')], 'peaks'),
 'pr-5': ([('Vereda das Funduras', 'funduras'), ('Maroços Madeira', 'maroc')], 'peaks'),
 'pr-6': ([('25 Fontes Madeira', 'fontes'), ('Levada das 25 Fontes', 'fontes')], 'rabacal'),
 'pr-6-1': ([('Levada do Risco Madeira', 'risco'), ('Risco waterfall Madeira', 'risco')], 'rabacal'),
 'pr-6-2': ([('Levada do Alecrim', 'alecrim'), ('Alecrim Madeira Rabaçal', 'alecrim')], 'rabacal'),
 'pr-6-3': ([('Lagoa do Vento Madeira', 'lagoa do vento')], 'rabacal'),
 'pr-6-4': ([('Levada Velha Rabaçal', 'rabacal'), ('Casa do Rabaçal', 'rabacal')], 'rabacal'),
 'pr-6-5': ([('Pico Fernandes Madeira', 'fernandes')], 'rabacal'),
 'pr-6-7': ([('Câmara Carga Rabaçal', 'camara')], 'rabacal'),
 'pr-6-8': ([('Levada do Paul Madeira', 'paul')], 'rabacal'),
 'pr-7': ([('Levada do Moinho Madeira', 'moinho'), ('Ribeira da Cruz Madeira', 'ribeira da cruz')], 'north'),
 'pr-8': ([('Ponta de São Lourenço trail', 'lourenco'), ("Baía d'Abra Madeira", 'abra'), ('Casa do Sardinha', 'sardinha')], 'east'),
 'pr-9': ([('Levada do Caldeirão Verde', 'caldeirao verde'), ('Caldeirão Verde Madeira', 'caldeirao verde')], 'east'),
 'pr-9-1': ([('Queimadas Madeira park', 'queimadas'), ('Pico das Pedras Madeira', 'pico das pedras')], 'east'),
 'pr-10': ([('Levada do Furado', 'furado'), ('Ribeiro Frio Madeira', 'ribeiro frio')], 'laurisilva'),
 'pr-11': ([('Vereda dos Balcões', 'balcoes'), ('Balcões viewpoint Ribeiro Frio', 'balcoes')], 'laurisilva'),
 'pr-12': ([('Caminho Real da Encumeada', 'encumeada'), ('Boca da Corrida viewpoint', 'boca da corrida')], 'peaks'),
 'pr-13': ([('Vereda do Fanal', 'fanal'), ('Fanal Madeira trees', 'fanal')], 'laurisilva'),
 'pr-13-1': ([('Louro da Gota', 'louro')], 'laurisilva'),
 'pr-14': ([('Levada dos Cedros', 'cedros'), ('Fanal Curral Falso', 'fanal|curral falso')], 'laurisilva'),
 'pr-15': ([('Vereda da Ribeira da Janela', 'janela'), ('Ribeira da Janela Madeira', 'janela')], 'north'),
 'pr-16': ([('Levada Fajã do Rodrigues', 'rodrigues'), ('Ginjas Madeira', 'ginjas')], 'north'),
 'pr-17': ([('Pináculo Folhadal Madeira', 'folhadal|pinaculo'), ('Lombo do Mouro Madeira', 'mouro')], 'peaks'),
 'pr-18': ([('Levada do Rei Madeira', 'levada do rei'), ('Quebradas Madeira', 'quebradas')], 'north'),
 'pr-19': ([('Caminho Real do Paúl do Mar', 'paul do mar'), ('Paul do Mar Madeira', 'paul do mar')], 'south'),
 'pr-20': ([('Vereda do Jardim do Mar', 'jardim do mar'), ('Jardim do Mar Madeira', 'jardim do mar')], 'south'),
 'pr-21': ([('Caminho do Norte Madeira', 'caminho do norte'), ('Ribeira Grande Madeira Encumeada', 'ribeira grande')], 'north'),
 'pr-22': ([('Vereda do Chão dos Louros', 'chao dos louros'), ('Chão dos Louros forest park', 'chao dos louros')], 'laurisilva'),
 'pr-23': ([('Levada da Azenha Madeira', 'azenha')], 'south'),
 'pr-27': ([('Glaciar de Planalto Madeira', 'glaciar|planalto'), ('Bica da Cana Madeira', 'bica da cana')], 'rabacal'),
 'pr-28': ([('Levada da Rocha Vermelha', 'rocha vermelha'), ('Lombo do Atouguia', 'atouguia')], 'laurisilva'),
 'ps-pr-1': ([('Pico Branco Porto Santo', 'pico branco'), ('Terra Chã Porto Santo', 'terra cha')], 'ps'),
 'ps-pr-2': ([('Pico do Castelo Porto Santo', 'castelo'), ('Miradouro do Canhão Porto Santo', 'canhao|moledo')], 'ps'),
 'ps-pr-3': ([('Levada Pico do Castelo Porto Santo', 'castelo'), ('Capela da Graça Porto Santo', 'graca')], 'ps'),
}

def api(**p):
    p['format'] = 'json'
    url = API + '?' + urllib.parse.urlencode(p)
    for i in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                return json.load(r)
        except Exception:
            time.sleep(2 + 3 * i)
    return {}

def strip_html(s):
    s = re.sub(r'<[^>]+>', '', s or '')
    s = re.sub(r'\s+', ' ', s)
    return s.replace('&amp;', '&').replace('&quot;', '"').replace('&#039;', "'").replace('&lt;', '<').replace('&gt;', '>').strip()

def candidates(text, need):
    r = api(action='query', list='search', srnamespace=6, srsearch=text, srlimit=20)
    titles = [x['title'] for x in r.get('query', {}).get('search', [])]
    titles = [t for t in titles if not BAD_TITLE.search(t) and not BLOCK.search(t) and re.search(r'\.jpe?g$', t, re.I)]
    if not titles:
        return []
    r = api(action='query', titles='|'.join(titles[:20]), prop='imageinfo', iiprop='url|extmetadata|size|mime', iiurlwidth=900)
    by = {p['title']: p for p in r.get('query', {}).get('pages', {}).values()}
    out = []
    for t in titles:
        p = by.get(t)
        if not p or 'imageinfo' not in p:
            continue
        ii = p['imageinfo'][0]
        md = ii.get('extmetadata', {})
        lic = strip_html(md.get('LicenseShortName', {}).get('value', ''))
        if not OK_LICENCE.match(lic) or re.search(r'\b(NC|ND)\b', lic):
            continue
        if ii['width'] < 900 or ii['width'] < ii['height'] * 1.2:
            continue
        cats = strip_html(md.get('Categories', {}).get('value', ''))
        hay = norm(t + ' ' + strip_html(md.get('ImageDescription', {}).get('value', '')) + ' ' + cats)
        if not re.search(need, norm(t + ' ' + cats)):
            continue
        if not re.search(r'madeira|porto santo|levada|laurisilva', hay):
            continue
        author = strip_html(md.get('Artist', {}).get('value', '')) or 'Unknown'
        out.append(dict(title=t, thumb=ii['thumburl'], source=ii['descriptionurl'], author=author[:80],
                        license=lic, licenseUrl=strip_html(md.get('LicenseUrl', {}).get('value', ''))))
    return out

def download(url, dest):
    raw = None
    for i in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                raw = r.read()
            break
        except Exception:
            time.sleep(3 + 4 * i)
    if raw is None:
        return False
    im = Image.open(io.BytesIO(raw)).convert('RGB')
    if im.width > 900:
        im = im.resize((900, round(im.height * 900 / im.width)), Image.LANCZOS)
    for q, w in ((80, 900), (74, 900), (68, 860), (62, 820), (55, 760)):
        if im.width > w:
            im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, 'JPEG', quality=q, optimize=True, progressive=True)
        if buf.tell() < 150_000:
            break
    with open(dest, 'wb') as f:
        f.write(buf.getvalue())
    return True

def main():
    js = "global.window={};require('./data/trails.js');console.log(JSON.stringify(window.TRAILS.map(t=>t.id)))"
    ids = json.loads(subprocess.run(['node', '-e', js], cwd=ROOT, capture_output=True, text=True).stdout)
    os.makedirs(os.path.join(ROOT, 'img', 'trails'), exist_ok=True)
    used, photos, missing = {}, {}, []
    for tid in ids:
        specific, area = S.get(tid, ([], 'peaks'))
        chosen = None
        for is_area, queries in ((False, specific), (True, AREAS[area])):
            for text, need in queries:
                cs = candidates(text, need)
                pick = None
                for limit in range(MAX_USES):
                    pick = next((c for c in cs if used.get(c['title'], 0) <= limit), None)
                    if pick:
                        break
                if pick:
                    chosen = (pick, is_area)
                    break
            if chosen:
                break
        if not chosen:
            missing.append(tid)
            print(tid, 'NO PHOTO')
            continue
        c, is_area = chosen
        if not download(c['thumb'], os.path.join(ROOT, 'img', 'trails', tid + '.jpg')):
            missing.append(tid)
            print(tid, 'DOWNLOAD FAILED')
            continue
        used[c['title']] = used.get(c['title'], 0) + 1
        photos[tid] = dict(file='img/trails/%s.jpg' % tid, author=c['author'], license=c['license'],
                           licenseUrl=c['licenseUrl'], source=c['source'], area=is_area)
        print(tid, 'AREA' if is_area else 'trail', c['title'], '|', c['license'])
    with open(os.path.join(ROOT, 'data', 'photos.js'), 'w', encoding='utf-8') as f:
        f.write('// Photos from Wikimedia Commons (free licences only). Written by tools/fetch_photos.py.\nwindow.PHOTOS = {\n')
        for tid, p in photos.items():
            f.write('  %s: %s,\n' % (json.dumps(tid), json.dumps(p, ensure_ascii=False)))
        f.write('};\n')
    print('\nNo photo:', ', '.join(missing) or 'none')

if __name__ == '__main__':
    main()
